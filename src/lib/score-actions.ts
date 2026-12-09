"use server";

import { revalidatePath } from "next/cache";
import { pool } from "@/db/pool";
import { requireAdmin } from "@/lib/session";
import { isUuid } from "@/lib/queries";
import { evaluateMatch, isGameComplete } from "@/lib/badminton";

class UserError extends Error { }

export type ScoreResult = { ok: true; message: string } | { ok: false; error: string };

type StoredGame = { a: number; b: number };

async function apply(
  adminId: string, matchId: string, idx: number,
  a: number, b: number, reason: string | null
): Promise<string> {
  const correction = reason !== null;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Lock the fixture first, then the match, so two scorers cannot collide
    const mf = await client.query("SELECT fixture_id FROM matches WHERE id = $1", [matchId]);
    if (!mf.rows.length) throw new UserError("Match not found");
    const fixtureId = mf.rows[0].fixture_id as string;

    const fx = await client.query(
      "SELECT id, status, entry_a_id, entry_b_id FROM fixtures WHERE id = $1 FOR UPDATE",
      [fixtureId]
    );
    const fixture = fx.rows[0];
    const sp = await client.query(
      `SELECT s.name FROM fixtures f
   JOIN games g ON g.id = f.game_id
   JOIN sports s ON s.id = g.sport_id WHERE f.id = $1`,
      [fixtureId]
    );
    if (sp.rows[0]?.name !== "Badminton") {
      throw new UserError("Score entry for this sport is not built yet. Only Badminton rules are supported");
    }
    if (["Cancelled", "Postponed"].includes(fixture.status)) {
      throw new UserError(`This fixture is ${fixture.status.toLowerCase()}. Scores cannot be entered`);
    }

    const mr = await client.query(
      "SELECT id, status, score_data FROM matches WHERE id = $1 FOR UPDATE",
      [matchId]
    );
    const match = mr.rows[0];
    const existing: StoredGame[] = (match.score_data?.games ?? []).map(
      (g: StoredGame) => ({ a: g.a, b: g.b })
    );

    const games = [...existing];
    if (correction) {
      if (idx >= existing.length) throw new UserError("That game has no recorded score to correct");
      if (!reason || reason.trim().length < 5) {
        throw new UserError("A reason of at least 5 characters is required for a correction");
      }
      games[idx] = { a, b };
    } else {
      if (match.status === "Completed") {
        throw new UserError("This match is completed. Use Correct score to change it");
      }
      const currentIdx = existing.filter((g) => isGameComplete(g.a, g.b)).length;
      if (idx !== currentIdx) {
        throw new UserError("Only the current game can be scored. Use Correct score for earlier games");
      }
      games[idx] = { a, b };
    }

    const ev = evaluateMatch(games);
    if (ev.error) throw new UserError(ev.error);

    const newStatus = ev.winner ? "Completed" : "Live";
    await client.query(
      `UPDATE matches SET
         score_data = $2::jsonb,
         winner_side = $3::char(1),
         status = $4::varchar,
         started_at = COALESCE(started_at, now()),
         completed_at = CASE WHEN $4::varchar = 'Completed' THEN COALESCE(completed_at, now()) ELSE NULL END,
         updated_at = now()
       WHERE id = $1`,
      [matchId, JSON.stringify({ games: ev.games }), ev.winner, newStatus]
    );

    // Recalculate the fixture from its matches (never trust the browser)
    const agg = await client.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE status = 'Completed')::int AS done,
              COUNT(*) FILTER (WHERE winner_side = 'A')::int AS wa,
              COUNT(*) FILTER (WHERE winner_side = 'B')::int AS wb,
              COUNT(*) FILTER (WHERE status IN ('Live','Completed'))::int AS started
       FROM matches WHERE fixture_id = $1`,
      [fixtureId]
    );
    const s = agg.rows[0];
    const fixtureDone = s.total > 0 && s.done === s.total;
    const fixtureStatus = fixtureDone ? "Completed" : s.started > 0 ? "Live" : fixture.status;
    const winnerEntry = !fixtureDone ? null
      : s.wa > s.wb ? fixture.entry_a_id
        : s.wb > s.wa ? fixture.entry_b_id
          : null; // equal matches won = draw

    await client.query(
      `UPDATE fixtures SET status = $2::varchar, matches_won_a = $3, matches_won_b = $4,
         winner_entry_id = $5::uuid, updated_at = now()
       WHERE id = $1`,
      [fixtureId, fixtureStatus, s.wa, s.wb, winnerEntry]
    );

    await client.query(
      `INSERT INTO audit_logs
         (admin_user_id, action, entity_type, entity_id, old_value, new_value, reason)
       VALUES ($1, $2, 'match', $3, $4::jsonb, $5::jsonb, $6)`,
      [
        adminId,
        correction ? "score.correct" : "score.update",
        matchId,
        JSON.stringify({ status: match.status, games: existing }),
        JSON.stringify({ status: newStatus, games }),
        reason?.trim() ?? null,
      ]
    );

    await client.query("COMMIT");

    if (fixtureDone) return "Saved. The fixture is complete and the standings are updated.";
    if (ev.winner) return "Saved. The match is complete.";
    if (isGameComplete(a, b)) return "Saved. That game is complete. Score the next game.";
    return "Score saved.";
  } catch (e) {
    await client.query("ROLLBACK").catch(() => { });
    throw e;
  } finally {
    client.release();
  }
}

function clean(matchId: unknown, idx: unknown, a: unknown, b: unknown) {
  if (typeof matchId !== "string" || !isUuid(matchId)) throw new UserError("Invalid match");
  if (typeof idx !== "number" || !Number.isInteger(idx) || idx < 0 || idx > 2) throw new UserError("Invalid game");
  if (typeof a !== "number" || typeof b !== "number") throw new UserError("Invalid score");
  return { matchId, idx, a, b };
}

async function run(fn: (adminId: string) => Promise<string>): Promise<ScoreResult> {
  const admin = await requireAdmin(); // always first
  try {
    const message = await fn(admin.id);
    revalidatePath("/", "layout");
    return { ok: true, message };
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Something went wrong. The score was not saved." };
  }
}

export async function saveGameScore(
  matchId: string, gameIndex: number, a: number, b: number
): Promise<ScoreResult> {
  return run(async (adminId) => {
    const v = clean(matchId, gameIndex, a, b);
    return apply(adminId, v.matchId, v.idx, v.a, v.b, null);
  });
}

export async function correctGameScore(
  matchId: string, gameIndex: number, a: number, b: number, reason: string
): Promise<ScoreResult> {
  return run(async (adminId) => {
    const v = clean(matchId, gameIndex, a, b);
    if (typeof reason !== "string") throw new UserError("A reason is required");
    return apply(adminId, v.matchId, v.idx, v.a, v.b, reason.slice(0, 500));
  });
}