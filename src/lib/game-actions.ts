"use server";

import { isUuid } from "@/lib/queries";
import { withTx, audit, cleanText, UserError, type ActionResult } from "@/lib/tx";

const MODES = ["Team", "Individual", "Pairs"] as const;
const FORMATS = ["RoundRobin", "Knockout", "GroupStage", "Manual"] as const;
const STATUSES = ["Draft", "Published", "Archived"] as const;
const ENTRY: Record<string, string> = { Team: "Team", Individual: "Individual", Pairs: "Pair" };

export type GameInput = {
  sportId: string; name: string; description: string;
  mode: string; format: string; events: string[];
  win: number; draw: number; loss: number; status: string;
};

function pts(v: unknown, label: string) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 10) throw new UserError(`${label} points must be 0 to 10`);
  return n;
}
function checkPoints(w: unknown, d: unknown, l: unknown) {
  const win = pts(w, "Win"), draw = pts(d, "Draw"), loss = pts(l, "Loss");
  if (win < draw || draw < loss) throw new UserError("Win points must be at least draw points, and draw at least loss");
  return { win, draw, loss };
}
function oneOf<T extends readonly string[]>(v: unknown, list: T, label: string): T[number] {
  if (typeof v !== "string" || !list.includes(v)) throw new UserError(`Invalid ${label}`);
  return v;
}
function cleanDesc(v: unknown) {
  const s = String(v ?? "").trim();
  if (s.length > 500) throw new UserError("Description must be 500 characters or fewer");
  return s || null;
}

export async function createGame(input: GameInput): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    const i = (input ?? {}) as GameInput;
    if (typeof i.sportId !== "string" || !isUuid(i.sportId)) throw new UserError("Choose a sport");
    const name = cleanText(i.name, 100, "Game name");
    const description = cleanDesc(i.description);
    const mode = oneOf(i.mode, MODES, "participation mode");
    const format = oneOf(i.format, FORMATS, "format");
    const status = oneOf(i.status, ["Draft", "Published"] as const, "status");
    const { win, draw, loss } = checkPoints(i.win, i.draw, i.loss);

    const names = (Array.isArray(i.events) ? i.events : [])
      .map((e) => String(e ?? "").trim().replace(/\s+/g, " ")).filter(Boolean);
    if (!names.length) throw new UserError("Add at least one event (for example Singles)");
    if (names.length > 10) throw new UserError("A game can have up to 10 events");
    if (names.some((n) => n.length > 100)) throw new UserError("Event names must be 100 characters or fewer");
    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) throw new UserError("Event names must be different");

    const sp = await c.query("SELECT id, name FROM sports WHERE id = $1 AND is_active", [i.sportId]);
    if (!sp.rows.length) throw new UserError("That sport is not available");
    const ch = await c.query("SELECT id FROM championships ORDER BY year DESC, created_at DESC LIMIT 1");
    if (!ch.rows.length) throw new UserError("Create a championship first");

    const dup = await c.query("SELECT 1 FROM games WHERE championship_id = $1 AND lower(name) = lower($2)", [ch.rows[0].id, name]);
    if (dup.rows.length) throw new UserError(`A game called "${name}" already exists in this championship`);

    const g = await c.query(
      `INSERT INTO games (championship_id, sport_id, name, description, participation_mode, format,
                          win_points, draw_points, loss_points, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [ch.rows[0].id, i.sportId, name, description, mode, format, win, draw, loss, status]
    );
    const config = sp.rows[0].name === "Badminton"
      ? JSON.stringify({ bestOf: 3, pointsToWin: 21, winBy: 2, maxPoints: 30 }) : null;
    for (let k = 0; k < names.length; k++) {
      await c.query(
        `INSERT INTO events (game_id, name, entry_type, scoring_config, sort_order)
         VALUES ($1,$2,$3,$4::jsonb,$5)`,
        [g.rows[0].id, names[k], ENTRY[mode], config, k]
      );
    }
    await audit(c, adminId, "game.create", "game", g.rows[0].id, null,
      { name, sport: sp.rows[0].name, mode, format, status, events: names });
    return `${name} created${status === "Draft" ? " as a draft. It is not visible to the public yet" : " and published"}.`;
  });
}

export async function updateGame(
  id: string, name: string, description: string, status: string,
  win: number, draw: number, loss: number
): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    if (typeof id !== "string" || !isUuid(id)) throw new UserError("Invalid game");
    const n = cleanText(name, 100, "Game name");
    const desc = cleanDesc(description);
    const st = oneOf(status, STATUSES, "status");
    const p = checkPoints(win, draw, loss);

    const g = await c.query(
      `SELECT championship_id, name, description, status, win_points, draw_points, loss_points
       FROM games WHERE id = $1 FOR UPDATE`, [id]);
    if (!g.rows.length) throw new UserError("Game not found");
    const old = g.rows[0];

    if (st !== "Published" && old.status === "Published") {
      const live = await c.query("SELECT COUNT(*)::int AS n FROM fixtures WHERE game_id = $1 AND status = 'Live'", [id]);
      if (live.rows[0].n > 0) throw new UserError("This game has a live fixture. Finish it before unpublishing or archiving");
    }
    const dup = await c.query(
      "SELECT 1 FROM games WHERE championship_id = $1 AND lower(name) = lower($2) AND id <> $3",
      [old.championship_id, n, id]);
    if (dup.rows.length) throw new UserError(`A game called "${n}" already exists`);

    await c.query(
      `UPDATE games SET name=$2, description=$3, status=$4, win_points=$5, draw_points=$6, loss_points=$7 WHERE id=$1`,
      [id, n, desc, st, p.win, p.draw, p.loss]
    );
    await audit(c, adminId, "game.update", "game", id,
      { name: old.name, description: old.description, status: old.status,
        win: old.win_points, draw: old.draw_points, loss: old.loss_points },
      { name: n, description: desc, status: st, win: p.win, draw: p.draw, loss: p.loss });
    return "Game saved.";
  });
}

export async function createSport(name: string): Promise<ActionResult> {
  return withTx(async (c, adminId) => {
    const n = cleanText(name, 50, "Sport name");
    const dup = await c.query("SELECT 1 FROM sports WHERE lower(name) = lower($1)", [n]);
    if (dup.rows.length) throw new UserError(`${n} already exists`);
    const r = await c.query("INSERT INTO sports (name) VALUES ($1) RETURNING id", [n]);
    await audit(c, adminId, "sport.create", "sport", r.rows[0].id, null, { name: n });
    return `${n} added. It will use a 🏅 icon until we add a picker.`;
  });
}