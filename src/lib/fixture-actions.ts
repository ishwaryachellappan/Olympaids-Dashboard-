"use server";

import { revalidatePath } from "next/cache";
import type { PoolClient } from "@neondatabase/serverless";
import { pool } from "@/db/pool";
import { requireAdmin } from "@/lib/session";
import { isUuid } from "@/lib/queries";
import { roundRobin, buildSchedule } from "@/lib/roundrobin";

class UserError extends Error {}

export type GenInput = {
  gameId: string; teamIds: string[];
  startDate: string; startTime: string;
  minutes: number; gap: number; courts: number; venue: string;
};
export type PreviewItem = { round: number; a: string; b: string; date: string; time: string; venue: string };
export type PreviewResult =
  | { ok: true; rounds: number; items: PreviewItem[] }
  | { ok: false; error: string };
export type ActionResult = { ok: true; message: string } | { ok: false; error: string };

// ---------- validation ----------

function checkDate(v: unknown) {
  const s = String(v ?? "");
  const d = new Date(s + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(+d) || d.toISOString().slice(0, 10) !== s) {
    throw new UserError("Enter a valid date");
  }
  return s;
}
function checkTime(v: unknown) {
  const s = String(v ?? "");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) throw new UserError("Enter a valid time");
  return s;
}
function checkVenue(v: unknown) {
  const s = String(v ?? "").trim();
  if (!s || s.length > 100) throw new UserError("Enter a venue (up to 100 characters)");
  return s;
}
function checkReason(v: unknown) {
  const s = String(v ?? "").trim();
  if (s.length < 5) throw new UserError("A reason of at least 5 characters is required");
  return s.slice(0, 500);
}
function checkInt(v: unknown, lo: number, hi: number, label: string) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < lo || n > hi) {
    throw new UserError(`${label} must be a whole number from ${lo} to ${hi}`);
  }
  return n;
}

function parseGen(raw: unknown) {
  const i = (raw ?? {}) as Record<string, unknown>;
  if (typeof i.gameId !== "string" || !isUuid(i.gameId)) throw new UserError("Invalid game");
  if (!Array.isArray(i.teamIds) || i.teamIds.some((x) => typeof x !== "string" || !isUuid(x))) {
    throw new UserError("Invalid team selection");
  }
  const teamIds = [...new Set(i.teamIds as string[])];
  if (teamIds.length < 2) throw new UserError("Select at least 2 teams");
  if (teamIds.length > 32) throw new UserError("A round robin supports up to 32 teams");
  return {
    gameId: i.gameId, teamIds,
    startDate: checkDate(i.startDate), startTime: checkTime(i.startTime),
    minutes: checkInt(i.minutes, 10, 240, "Match length"),
    gap: checkInt(i.gap, 0, 120, "Rest gap"),
    courts: checkInt(i.courts, 1, 10, "Courts"),
    venue: checkVenue(i.venue),
  };
}
type Parsed = ReturnType<typeof parseGen>;

// ---------- shared plan (used by preview AND generate) ----------

async function makePlan(client: PoolClient, v: Parsed, lock: boolean) {
  const g = await client.query(
    `SELECT id, championship_id, participation_mode FROM games WHERE id = $1${lock ? " FOR UPDATE" : ""}`,
    [v.gameId]
  );
  if (!g.rows.length) throw new UserError("Game not found");
  if (g.rows[0].participation_mode !== "Team") {
    throw new UserError("Fixture generation is available for team games. Individual and pair games come later");
  }

  const ex = await client.query("SELECT COUNT(*)::int AS n FROM fixtures WHERE game_id = $1", [v.gameId]);
  if (ex.rows[0].n > 0) {
    throw new UserError(
      `This game already has ${ex.rows[0].n} fixtures. Generating again is blocked so nothing is duplicated or overwritten`
    );
  }

  const t = await client.query(
    `SELECT id, name FROM teams
     WHERE id = ANY($1::uuid[]) AND championship_id = $2 AND is_active ORDER BY name`,
    [v.teamIds, g.rows[0].championship_id]
  );
  if (t.rows.length !== v.teamIds.length) {
    throw new UserError("One or more selected teams are not active teams of this championship");
  }
  const teams = t.rows as { id: string; name: string }[];

  let plan;
  try {
    plan = buildSchedule(roundRobin(teams.length), v);
  } catch (e) {
    throw new UserError(e instanceof Error ? e.message : "Could not build the schedule");
  }
  return { teams, plan };
}

// ---------- preview (writes nothing) ----------

export async function previewFixtures(input: GenInput): Promise<PreviewResult> {
  await requireAdmin();
  const client = await pool.connect();
  try {
    const v = parseGen(input);
    const { teams, plan } = await makePlan(client, v, false);
    return {
      ok: true,
      rounds: Math.max(...plan.map((p) => p.round)),
      items: plan.map((p) => ({
        round: p.round, a: teams[p.a].name, b: teams[p.b].name,
        date: p.date, time: p.time, venue: p.venue,
      })),
    };
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Something went wrong. Nothing was changed." };
  } finally {
    client.release();
  }
}

// ---------- transaction wrapper ----------

async function tx(fn: (c: PoolClient, adminId: string) => Promise<string>): Promise<ActionResult> {
  const admin = await requireAdmin(); // always first
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const message = await fn(client, admin.id);
    await client.query("COMMIT");
    revalidatePath("/", "layout");
    return { ok: true, message };
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    if (e instanceof UserError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Something went wrong. Nothing was changed." };
  } finally {
    client.release();
  }
}

// ---------- generate ----------

export async function generateFixtures(input: GenInput): Promise<ActionResult> {
  return tx(async (client, adminId) => {
    const v = parseGen(input);
    const { teams, plan } = await makePlan(client, v, true); // locks the game row

    for (const t of teams) {
      await client.query(
        `INSERT INTO entries (game_id, entry_type, team_id, display_name)
         VALUES ($1, 'Team', $2, $3) ON CONFLICT DO NOTHING`,
        [v.gameId, t.id, t.name]
      );
    }
    const er = await client.query(
      `SELECT id, team_id FROM entries
       WHERE game_id = $1 AND entry_type = 'Team' AND is_active AND team_id = ANY($2::uuid[])`,
      [v.gameId, teams.map((t) => t.id)]
    );
    if (er.rows.length !== teams.length) {
      throw new UserError("A selected team has an inactive registration in this game");
    }
    const entryOf = new Map<string, string>(er.rows.map((r: any) => [r.team_id, r.id]));

    let number = 0;
    for (const p of plan) {
      number++;
      const f = await client.query(
        `INSERT INTO fixtures
           (game_id, stage, round_number, fixture_number, entry_a_id, entry_b_id,
            scheduled_at, venue, status)
         VALUES ($1, 'RoundRobin', $2, $3, $4, $5,
            ($6::timestamp AT TIME ZONE 'Asia/Kolkata'), $7, 'Scheduled')
         RETURNING id`,
        [v.gameId, p.round, number, entryOf.get(teams[p.a].id), entryOf.get(teams[p.b].id),
         `${p.date} ${p.time}`, p.venue]
      );
      // One match per event of the game (for badminton: Singles, then Doubles)
      await client.query(
        `INSERT INTO matches (fixture_id, event_id, match_number)
         SELECT $1::uuid, e.id, (ROW_NUMBER() OVER (ORDER BY e.sort_order, e.name))::smallint
         FROM events e WHERE e.game_id = $2`,
        [f.rows[0].id, v.gameId]
      );
    }

    const rounds = Math.max(...plan.map((p) => p.round));
    await client.query(
      `INSERT INTO audit_logs (admin_user_id, action, entity_type, entity_id, old_value, new_value, reason)
       VALUES ($1, 'fixtures.generate', 'game', $2, NULL, $3::jsonb, NULL)`,
      [adminId, v.gameId, JSON.stringify({ fixtures: plan.length, rounds, teams: teams.length })]
    );
    return `Created ${plan.length} fixtures across ${rounds} rounds.`;
  });
}

// ---------- reschedule / postpone / cancel ----------

async function lockFixture(client: PoolClient, id: unknown) {
  if (typeof id !== "string" || !isUuid(id)) throw new UserError("Invalid fixture");
  const r = await client.query(
    `SELECT id, status, venue,
       to_char(scheduled_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI') AS at
     FROM fixtures WHERE id = $1 FOR UPDATE`,
    [id]
  );
  if (!r.rows.length) throw new UserError("Fixture not found");
  const f = r.rows[0] as { id: string; status: string; venue: string | null; at: string | null };
  if (f.status === "Live" || f.status === "Completed") {
    throw new UserError("Result is protected: live and completed fixtures cannot be changed here");
  }
  if (f.status === "Cancelled") throw new UserError("A cancelled fixture cannot be changed");
  const started = await client.query(
    "SELECT COUNT(*)::int AS n FROM matches WHERE fixture_id = $1 AND status <> 'Scheduled'",
    [id]
  );
  if (started.rows[0].n > 0) throw new UserError("This fixture already has scored matches");
  return f;
}

export async function rescheduleFixture(
  fixtureId: string, date: string, time: string, venue: string, reason: string
): Promise<ActionResult> {
  return tx(async (client, adminId) => {
    const d = checkDate(date);
    const t = checkTime(time);
    const vn = checkVenue(venue);
    const why = checkReason(reason);
    const f = await lockFixture(client, fixtureId);

    await client.query(
      `UPDATE fixtures SET scheduled_at = ($2::timestamp AT TIME ZONE 'Asia/Kolkata'),
         venue = $3, status = 'Scheduled', updated_at = now() WHERE id = $1`,
      [f.id, `${d} ${t}`, vn]
    );
    await client.query(
      `INSERT INTO audit_logs (admin_user_id, action, entity_type, entity_id, old_value, new_value, reason)
       VALUES ($1, 'fixture.reschedule', 'fixture', $2, $3::jsonb, $4::jsonb, $5)`,
      [adminId, f.id,
       JSON.stringify({ status: f.status, at: f.at, venue: f.venue }),
       JSON.stringify({ status: "Scheduled", at: `${d} ${t}`, venue: vn }), why]
    );
    return "Fixture rescheduled.";
  });
}

export async function changeFixtureStatus(
  fixtureId: string, status: "Postponed" | "Cancelled", reason: string
): Promise<ActionResult> {
  return tx(async (client, adminId) => {
    if (status !== "Postponed" && status !== "Cancelled") throw new UserError("Invalid status");
    const why = checkReason(reason);
    const f = await lockFixture(client, fixtureId);
    if (status === "Postponed" && f.status === "Postponed") throw new UserError("Already postponed");

    await client.query("UPDATE fixtures SET status = $2, updated_at = now() WHERE id = $1", [f.id, status]);
    await client.query(
      `INSERT INTO audit_logs (admin_user_id, action, entity_type, entity_id, old_value, new_value, reason)
       VALUES ($1, $2, 'fixture', $3, $4::jsonb, $5::jsonb, $6)`,
      [adminId, status === "Postponed" ? "fixture.postpone" : "fixture.cancel", f.id,
       JSON.stringify({ status: f.status, at: f.at }), JSON.stringify({ status }), why]
    );
    return status === "Postponed" ? "Fixture postponed." : "Fixture cancelled.";
  });
}