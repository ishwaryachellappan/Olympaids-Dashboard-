"use server";

import { isUuid } from "@/lib/queries";
import { withTx, audit, UserError, type ActionResult } from "@/lib/tx";

function id(v: unknown, label: string) {
  if (typeof v !== "string" || !isUuid(v)) throw new UserError(`Invalid ${label}`);
  return v;
}

export async function deletePlayer(playerId: string): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    const pid = id(playerId, "player");
    const p = await c.query(
      "SELECT name, employee_id FROM players WHERE id = $1 FOR UPDATE", [pid]);
    if (!p.rows.length) throw new UserError("Player not found");

    const m = await c.query(
      `SELECT COUNT(*)::int AS n FROM matches
       WHERE $1 IN (side_a_player1_id, side_a_player2_id, side_b_player1_id, side_b_player2_id)`, [pid]);
    if (m.rows[0].n > 0) {
      throw new UserError(
        `${p.rows[0].name} is in ${m.rows[0].n} matches, so deleting would damage match history. Deactivate the player instead`);
    }
    const e = await c.query(
      "SELECT COUNT(*)::int AS n FROM entries WHERE player1_id = $1 OR player2_id = $1", [pid]);
    if (e.rows[0].n > 0) {
      throw new UserError(`${p.rows[0].name} is registered in ${e.rows[0].n} game entries. Deactivate the player instead`);
    }

    await c.query("DELETE FROM team_members WHERE player_id = $1", [pid]);
    await c.query("DELETE FROM players WHERE id = $1", [pid]);
    await audit(c, adminId, "player.delete", "player", pid, p.rows[0], null);
    return `${p.rows[0].name} deleted.`;
  });
}

export async function deleteTeam(teamId: string): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    const tid = id(teamId, "team");
    const t = await c.query("SELECT name, color FROM teams WHERE id = $1 FOR UPDATE", [tid]);
    if (!t.rows.length) throw new UserError("Team not found");
    const name = t.rows[0].name as string;

    const fx = await c.query(
      `SELECT COUNT(*)::int AS n FROM fixtures f
       JOIN entries e ON e.id IN (f.entry_a_id, f.entry_b_id) WHERE e.team_id = $1`, [tid]);
    if (fx.rows[0].n > 0) {
      throw new UserError(`${name} appears in ${fx.rows[0].n} fixtures. Deactivate the team instead so results stay intact`);
    }
    const pl = await c.query("SELECT COUNT(*)::int AS n FROM team_members WHERE team_id = $1", [tid]);
    if (pl.rows[0].n > 0) {
      throw new UserError(`${name} still has ${pl.rows[0].n} players. Move or delete them first`);
    }
    const en = await c.query("SELECT COUNT(*)::int AS n FROM entries WHERE team_id = $1", [tid]);
    if (en.rows[0].n > 0) {
      throw new UserError(`${name} is registered in ${en.rows[0].n} games. Deactivate the team instead`);
    }

    await c.query("DELETE FROM teams WHERE id = $1", [tid]);
    await audit(c, adminId, "team.delete", "team", tid, t.rows[0], null);
    return `${name} deleted.`;
  });
}

export async function deleteGame(gameId: string): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    const gid = id(gameId, "game");
    const g = await c.query("SELECT name, status FROM games WHERE id = $1 FOR UPDATE", [gid]);
    if (!g.rows.length) throw new UserError("Game not found");
    const name = g.rows[0].name as string;

    const locked = await c.query(
      "SELECT COUNT(*)::int AS n FROM fixtures WHERE game_id = $1 AND status IN ('Live', 'Completed')", [gid]);
    if (locked.rows[0].n > 0) {
      throw new UserError(
        `${name} has ${locked.rows[0].n} live or completed fixtures. Results are protected, so archive the game instead`);
    }

    const fx = await c.query("SELECT COUNT(*)::int AS n FROM fixtures WHERE game_id = $1", [gid]);
    // matches, fixtures, entries and events are removed with the game
    await c.query(
      "DELETE FROM matches WHERE fixture_id IN (SELECT id FROM fixtures WHERE game_id = $1)", [gid]);
    await c.query("DELETE FROM fixtures WHERE game_id = $1", [gid]);
    await c.query("DELETE FROM entries WHERE game_id = $1", [gid]);
    await c.query("DELETE FROM events WHERE game_id = $1", [gid]);
    await c.query("DELETE FROM games WHERE id = $1", [gid]);
    await audit(c, adminId, "game.delete", "game", gid,
      { name, status: g.rows[0].status, fixtures_removed: fx.rows[0].n }, null);
    return `${name} deleted${fx.rows[0].n ? ` along with ${fx.rows[0].n} scheduled fixtures` : ""}.`;
  });
}