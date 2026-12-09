"use server";

import { pool } from "@/db/pool";
import { isUuid } from "@/lib/queries";
import { withTx, audit, cleanText, UserError, type ActionResult } from "@/lib/tx";

void pool; // pool is used inside withTx

function cleanColor(v: unknown) {
  const s = String(v ?? "");
  if (!/^#[0-9A-Fa-f]{6}$/.test(s)) throw new UserError("Pick a valid colour");
  return s.toUpperCase();
}
function cleanId(v: unknown, label: string) {
  if (typeof v !== "string" || !isUuid(v)) throw new UserError(`Invalid ${label}`);
  return v;
}
function cleanEmp(v: unknown) {
  const s = String(v ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9_-]{1,30}$/.test(s)) {
    throw new UserError("Employee ID can use letters, numbers, - and _ (up to 30 characters)");
  }
  return s;
}

const IN_MATCH = `($1 IN (side_a_player1_id, side_a_player2_id, side_b_player1_id, side_b_player2_id))`;

// ---------- teams ----------

export async function createTeam(name: string, color: string): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    const n = cleanText(name, 50, "Team name");
    const col = cleanColor(color);
    const ch = await c.query("SELECT id FROM championships ORDER BY year DESC, created_at DESC LIMIT 1");
    if (!ch.rows.length) throw new UserError("Create a championship first");
    const r = await c.query(
      "INSERT INTO teams (championship_id, name, color) VALUES ($1, $2, $3) RETURNING id",
      [ch.rows[0].id, n, col]
    );
    await audit(c, adminId, "team.create", "team", r.rows[0].id, null, { name: n, color: col });
    return `Team ${n} created.`;
  });
}

export async function updateTeam(
  id: string, name: string, color: string, active: boolean
): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    const teamId = cleanId(id, "team");
    const n = cleanText(name, 50, "Team name");
    const col = cleanColor(color);
    const t = await c.query("SELECT name, color, is_active FROM teams WHERE id = $1 FOR UPDATE", [teamId]);
    if (!t.rows.length) throw new UserError("Team not found");
    const old = t.rows[0];

    if (old.is_active && !active) {
      const f = await c.query(
        `SELECT COUNT(*)::int AS n FROM fixtures f
         JOIN entries e ON e.id IN (f.entry_a_id, f.entry_b_id)
         WHERE e.team_id = $1 AND f.status IN ('Scheduled', 'Live', 'Postponed')`,
        [teamId]
      );
      if (f.rows[0].n > 0) {
        throw new UserError(
          `${old.name} has ${f.rows[0].n} upcoming or live fixtures. Cancel or finish them before deactivating the team`
        );
      }
    }
    await c.query("UPDATE teams SET name = $2, color = $3, is_active = $4 WHERE id = $1", [teamId, n, col, !!active]);
    await audit(c, adminId, "team.update", "team", teamId, old, { name: n, color: col, is_active: !!active });
    return "Team saved.";
  });
}

// ---------- players ----------

export async function createPlayer(
  name: string, employeeId: string, teamId: string | null
): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    const n = cleanText(name, 100, "Player name");
    const emp = cleanEmp(employeeId);
    let team: { id: string; championship_id: string } | null = null;
    if (teamId) {
      const t = await c.query(
        "SELECT id, championship_id FROM teams WHERE id = $1 AND is_active", [cleanId(teamId, "team")]
      );
      if (!t.rows.length) throw new UserError("Choose an active team");
      team = t.rows[0];
    }
    const p = await c.query(
      "INSERT INTO players (employee_id, name) VALUES ($1, $2) RETURNING id", [emp, n]
    );
    if (team) {
      await c.query(
        "INSERT INTO team_members (championship_id, team_id, player_id) VALUES ($1, $2, $3)",
        [team.championship_id, team.id, p.rows[0].id]
      );
    }
    await audit(c, adminId, "player.create", "player", p.rows[0].id, null,
      { name: n, employee_id: emp, team_id: team?.id ?? null });
    return `${n} registered.`;
  });
}

export async function updatePlayer(
  id: string, name: string, active: boolean, teamId: string | null // teamId null = leave team unchanged
): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    const playerId = cleanId(id, "player");
    const n = cleanText(name, 100, "Player name");
    const p = await c.query("SELECT name, employee_id, is_active FROM players WHERE id = $1 FOR UPDATE", [playerId]);
    if (!p.rows.length) throw new UserError("Player not found");
    const old = p.rows[0];

    if (old.is_active && !active) {
      const m = await c.query(
        `SELECT COUNT(*)::int AS n FROM matches WHERE status <> 'Completed' AND ${IN_MATCH}`, [playerId]
      );
      if (m.rows[0].n > 0) {
        throw new UserError(`${old.name} is in ${m.rows[0].n} unfinished matches. Remove them from those line-ups first`);
      }
    }

    let teamNote: string | null = null;
    if (teamId) {
      const t = await c.query(
        "SELECT id, name, championship_id FROM teams WHERE id = $1 AND is_active", [cleanId(teamId, "team")]
      );
      if (!t.rows.length) throw new UserError("Choose an active team");
      const team = t.rows[0];
      const cur = await c.query(
        "SELECT id, team_id FROM team_members WHERE player_id = $1 AND championship_id = $2 FOR UPDATE",
        [playerId, team.championship_id]
      );
      if (!cur.rows.length) {
        await c.query(
          "INSERT INTO team_members (championship_id, team_id, player_id) VALUES ($1, $2, $3)",
          [team.championship_id, team.id, playerId]
        );
        teamNote = team.name;
      } else if (cur.rows[0].team_id !== team.id) {
        const m = await c.query(`SELECT COUNT(*)::int AS n FROM matches WHERE ${IN_MATCH}`, [playerId]);
        if (m.rows[0].n > 0) {
          throw new UserError(
            `${old.name} is already in ${m.rows[0].n} matches, so their team cannot change without rewriting match history`
          );
        }
        await c.query("UPDATE team_members SET team_id = $2 WHERE id = $1", [cur.rows[0].id, team.id]);
        teamNote = team.name;
      }
    }

    await c.query("UPDATE players SET name = $2, is_active = $3 WHERE id = $1", [playerId, n, !!active]);
    await audit(c, adminId, "player.update", "player", playerId, old,
      { name: n, is_active: !!active, team: teamNote });
    return "Player saved.";
  });
}