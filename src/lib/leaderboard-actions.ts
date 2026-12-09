"use server";

import { isUuid } from "@/lib/queries";
import { withTx, audit, UserError, type ActionResult } from "@/lib/tx";

function pts(v: unknown, label: string) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 10) {
    throw new UserError(`${label} points must be a whole number from 0 to 10`);
  }
  return n;
}

export async function updateGamePoints(
  gameId: string, win: number, draw: number, loss: number
): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    if (typeof gameId !== "string" || !isUuid(gameId)) throw new UserError("Invalid game");
    const w = pts(win, "Win"), d = pts(draw, "Draw"), l = pts(loss, "Loss");
    if (w < d || d < l) throw new UserError("Win points must be at least draw points, and draw at least loss");

    const g = await c.query(
      "SELECT name, win_points, draw_points, loss_points FROM games WHERE id = $1 FOR UPDATE", [gameId]
    );
    if (!g.rows.length) throw new UserError("Game not found");
    const old = g.rows[0];
    if (old.win_points === w && old.draw_points === d && old.loss_points === l) {
      throw new UserError("Those are already the current points");
    }

    await c.query(
      "UPDATE games SET win_points = $2, draw_points = $3, loss_points = $4 WHERE id = $1",
      [gameId, w, d, l]
    );
    await audit(c, adminId, "game.points", "game", gameId,
      { win: old.win_points, draw: old.draw_points, loss: old.loss_points },
      { win: w, draw: d, loss: l });
    return `Points updated for ${old.name}. Standings now use the new values.`;
  });
}