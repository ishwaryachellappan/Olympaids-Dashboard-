import { db } from "@/db";
import { sql } from "drizzle-orm";
import { isUuid } from "@/lib/queries";

async function rows<T>(q: ReturnType<typeof sql>): Promise<T[]> {
  const r = await db.execute(q);
  return (r as any).rows as T[];
}

export async function getAdminChampionship() {
  const r = await rows<{ id: string; name: string; status: string }>(sql`
    SELECT id, name, status FROM championships ORDER BY year DESC, created_at DESC LIMIT 1`);
  return r[0] ?? null;
}

export async function getSummary(cid: string) {
  const r = await rows<{
    games: number; live: number; upcoming: number; completed: number; teams: number; players: number;
  }>(sql`
    SELECT
      (SELECT COUNT(*) FROM games WHERE championship_id = ${cid})::int AS games,
      (SELECT COUNT(*) FROM matches m JOIN fixtures f ON f.id = m.fixture_id
         JOIN games g ON g.id = f.game_id
         WHERE g.championship_id = ${cid} AND m.status = 'Live')::int AS live,
      (SELECT COUNT(*) FROM fixtures f JOIN games g ON g.id = f.game_id
         WHERE g.championship_id = ${cid} AND f.status = 'Scheduled')::int AS upcoming,
      (SELECT COUNT(*) FROM matches m JOIN fixtures f ON f.id = m.fixture_id
         JOIN games g ON g.id = f.game_id
         WHERE g.championship_id = ${cid} AND m.status = 'Completed')::int AS completed,
      (SELECT COUNT(*) FROM teams WHERE championship_id = ${cid} AND is_active)::int AS teams,
      (SELECT COUNT(*) FROM team_members WHERE championship_id = ${cid})::int AS players`);
  return r[0];
}

export type AwaitingRow = {
  id: string; game: string; a: string; b: string;
  status: string; overdue: boolean; when_label: string | null;
};

// Live fixtures, plus scheduled fixtures whose start time has passed
export async function getAwaiting(cid: string) {
  return rows<AwaitingRow>(sql`
    SELECT f.id, g.name AS game, ea.display_name AS a, eb.display_name AS b,
      f.status, (f.status = 'Scheduled' AND f.scheduled_at < now()) AS overdue,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon · HH12:MI AM') AS when_label
    FROM fixtures f
    JOIN games g ON g.id = f.game_id
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    WHERE g.championship_id = ${cid}
      AND (f.status = 'Live' OR (f.status = 'Scheduled' AND f.scheduled_at < now()))
    ORDER BY (f.status = 'Live') DESC, f.scheduled_at
    LIMIT 8`);
}

export type RecentMatch = {
  id: string; fixture_id: string; a: string; b: string;
  event: string | null; status: string; age_s: number;
};

export async function getRecentMatches(cid: string) {
  return rows<RecentMatch>(sql`
    SELECT m.id, m.fixture_id, ea.display_name AS a, eb.display_name AS b,
      ev.name AS event, m.status,
      EXTRACT(EPOCH FROM (now() - m.updated_at))::int AS age_s
    FROM matches m
    JOIN fixtures f ON f.id = m.fixture_id
    JOIN games g ON g.id = f.game_id
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    LEFT JOIN events ev ON ev.id = m.event_id
    WHERE g.championship_id = ${cid}
    ORDER BY m.updated_at DESC
    LIMIT 4`);
}

export type Activity = {
  id: string; action: string; entity_type: string;
  reason: string | null; admin: string; age_s: number;
};

export async function getActivity() {
  return rows<Activity>(sql`
    SELECT a.id, a.action, a.entity_type, a.reason, u.username AS admin,
      EXTRACT(EPOCH FROM (now() - a.created_at))::int AS age_s
    FROM audit_logs a JOIN admin_users u ON u.id = a.admin_user_id
    ORDER BY a.created_at DESC LIMIT 6`);
}

export async function getNotices(cid: string) {
  return rows<{ id: string; title: string; is_published: boolean; date_label: string }>(sql`
    SELECT id, title, is_published,
      to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY') AS date_label
    FROM announcements WHERE championship_id = ${cid}
    ORDER BY created_at DESC LIMIT 3`);
}

export type ScoringFixture = {
  id: string; game_id: string; game: string; round_number: number; status: string;
  a: string; b: string; score_a: number; score_b: number;
  venue: string | null; when_label: string | null;
};

export async function getScoringFixture(id: string) {
  const r = await rows<ScoringFixture>(sql`
    SELECT f.id, g.id AS game_id, g.name AS game, f.round_number, f.status,
      ea.display_name AS a, eb.display_name AS b,
      f.matches_won_a AS score_a, f.matches_won_b AS score_b, f.venue,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY · HH12:MI AM') AS when_label
    FROM fixtures f
    JOIN games g ON g.id = f.game_id
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    WHERE f.id = ${id}`);
  return r[0] ?? null;
}

export type ScoringMatch = {
  id: string; match_number: number; event: string | null; status: string;
  winner_side: string | null; score_data: { games?: { a: number; b: number; live?: boolean }[] } | null;
  a1: string | null; a2: string | null; b1: string | null; b2: string | null;
};

export async function getScoringMatches(fixtureId: string) {
  return rows<ScoringMatch>(sql`
    SELECT m.id, m.match_number, ev.name AS event, m.status, m.winner_side, m.score_data,
      pa1.name AS a1, pa2.name AS a2, pb1.name AS b1, pb2.name AS b2
    FROM matches m
    LEFT JOIN events ev ON ev.id = m.event_id
    LEFT JOIN players pa1 ON pa1.id = m.side_a_player1_id
    LEFT JOIN players pa2 ON pa2.id = m.side_a_player2_id
    LEFT JOIN players pb1 ON pb1.id = m.side_b_player1_id
    LEFT JOIN players pb2 ON pb2.id = m.side_b_player2_id
    WHERE m.fixture_id = ${fixtureId}
    ORDER BY m.match_number`);
}

export type HistoryRow = {
  id: string; action: string; reason: string | null; admin: string;
  match_number: number; when_label: string;
  old_value: { games?: { a: number; b: number }[] } | null;
  new_value: { games?: { a: number; b: number }[] } | null;
};

export async function getScoreHistory(fixtureId: string) {
  return rows<HistoryRow>(sql`
    SELECT a.id, a.action, a.reason, u.username AS admin, m.match_number,
      to_char(a.created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon · HH12:MI:SS AM') AS when_label,
      a.old_value, a.new_value
    FROM audit_logs a
    JOIN matches m ON m.id = a.entity_id
    JOIN admin_users u ON u.id = a.admin_user_id
    WHERE a.entity_type = 'match' AND m.fixture_id = ${fixtureId}
    ORDER BY a.created_at DESC LIMIT 10`);
}

export type ScoringListRow = {
  id: string; game: string; a: string; b: string; status: string;
  score_a: number; score_b: number; when_label: string | null;
};

export async function getScoringList(cid: string) {
  return rows<ScoringListRow>(sql`
    SELECT f.id, g.name AS game, ea.display_name AS a, eb.display_name AS b, f.status,
      f.matches_won_a AS score_a, f.matches_won_b AS score_b,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon · HH12:MI AM') AS when_label
    FROM fixtures f
    JOIN games g ON g.id = f.game_id
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    WHERE g.championship_id = ${cid}
    ORDER BY CASE f.status WHEN 'Live' THEN 0 WHEN 'Scheduled' THEN 1 WHEN 'Completed' THEN 2 ELSE 3 END,
      f.scheduled_at`);
}

export type AdminGame = {
  id: string; name: string; sport: string; mode: string; format: string;
  status: string; fixtures: number;
};

export async function getAdminGames(cid: string) {
  return rows<AdminGame>(sql`
    SELECT g.id, g.name, s.name AS sport, g.participation_mode AS mode, g.format, g.status,
      (SELECT COUNT(*) FROM fixtures f WHERE f.game_id = g.id)::int AS fixtures
    FROM games g JOIN sports s ON s.id = g.sport_id
    WHERE g.championship_id = ${cid}
    ORDER BY s.name, g.name`);
}

export async function getAdminTeams(cid: string) {
  return rows<{ id: string; name: string }>(sql`
    SELECT id, name FROM teams WHERE championship_id = ${cid} AND is_active ORDER BY name`);
}

export type AdminFixture = {
  id: string; round_number: number; fixture_number: number; status: string;
  a: string; b: string; score_a: number; score_b: number; venue: string | null;
  when_label: string | null; date_iso: string | null; time_iso: string | null;
};

export async function getAdminFixtures(gameId: string) {
  return rows<AdminFixture>(sql`
    SELECT f.id, f.round_number, f.fixture_number, f.status,
      ea.display_name AS a, eb.display_name AS b,
      f.matches_won_a AS score_a, f.matches_won_b AS score_b, f.venue,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY · HH12:MI AM') AS when_label,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS date_iso,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'HH24:MI') AS time_iso
    FROM fixtures f
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    WHERE f.game_id = ${gameId}
    ORDER BY f.fixture_number`);
}

export type AdminTeamRow = {
  id: string; name: string; color: string; is_active: boolean; players: number; games: number;
};

export async function getAdminTeamList(cid: string) {
  return rows<AdminTeamRow>(sql`
    SELECT t.id, t.name, t.color, t.is_active,
      (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id)::int AS players,
      (SELECT COUNT(*) FROM entries e WHERE e.team_id = t.id AND e.is_active)::int AS games
    FROM teams t WHERE t.championship_id = ${cid} ORDER BY t.name`);
}

export type AdminPlayerRow = {
  id: string; name: string; employee_id: string; is_active: boolean;
  team_id: string | null; team: string | null; matches: number;
};

export async function getAdminPlayers(cid: string) {
  return rows<AdminPlayerRow>(sql`
    SELECT p.id, p.name, p.employee_id, p.is_active, tm.team_id, t.name AS team,
      (SELECT COUNT(*) FROM matches m WHERE p.id IN
        (m.side_a_player1_id, m.side_a_player2_id, m.side_b_player1_id, m.side_b_player2_id))::int AS matches
    FROM players p
    LEFT JOIN team_members tm ON tm.player_id = p.id AND tm.championship_id = ${cid}
    LEFT JOIN teams t ON t.id = tm.team_id
    ORDER BY p.name`);
}

export type ResultFixture = {
  id: string; game: string; a: string; b: string; score_a: number; score_b: number;
  a_won: boolean; b_won: boolean; when_label: string | null; corrections: number;
};

export async function getResultFixtures(cid: string) {
  return rows<ResultFixture>(sql`
    SELECT f.id, g.name AS game, ea.display_name AS a, eb.display_name AS b,
      f.matches_won_a AS score_a, f.matches_won_b AS score_b,
      (f.winner_entry_id = f.entry_a_id) AS a_won, (f.winner_entry_id = f.entry_b_id) AS b_won,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY · HH12:MI AM') AS when_label,
      (SELECT COUNT(*) FROM audit_logs al JOIN matches m ON m.id = al.entity_id
        WHERE al.action = 'score.correct' AND m.fixture_id = f.id)::int AS corrections
    FROM fixtures f
    JOIN games g ON g.id = f.game_id
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    WHERE g.championship_id = ${cid} AND f.status = 'Completed'
    ORDER BY f.scheduled_at DESC`);
}

export type ResultMatch = {
  fixture_id: string; match_number: number; event: string | null;
  winner_side: string | null; score_data: { games?: { a: number; b: number }[] } | null;
};

export async function getResultMatches(cid: string) {
  return rows<ResultMatch>(sql`
    SELECT m.fixture_id, m.match_number, ev.name AS event, m.winner_side, m.score_data
    FROM matches m
    JOIN fixtures f ON f.id = m.fixture_id
    JOIN games g ON g.id = f.game_id
    LEFT JOIN events ev ON ev.id = m.event_id
    WHERE g.championship_id = ${cid} AND f.status = 'Completed'
    ORDER BY m.fixture_id, m.match_number`);
}

export type RecentCorrection = {
  id: string; fixture_id: string; fixture: string; match_number: number;
  reason: string | null; admin: string; when_label: string;
};

export async function getRecentCorrections(cid: string) {
  return rows<RecentCorrection>(sql`
    SELECT al.id, f.id AS fixture_id, ea.display_name || ' vs ' || eb.display_name AS fixture,
      m.match_number, al.reason, u.username AS admin,
      to_char(al.created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon · HH12:MI AM') AS when_label
    FROM audit_logs al
    JOIN matches m ON m.id = al.entity_id
    JOIN fixtures f ON f.id = m.fixture_id
    JOIN games g ON g.id = f.game_id
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    JOIN admin_users u ON u.id = al.admin_user_id
    WHERE al.action = 'score.correct' AND g.championship_id = ${cid}
    ORDER BY al.created_at DESC LIMIT 5`);
}

export type GamePoints = {
  id: string; name: string; mode: string;
  win_points: number; draw_points: number; loss_points: number;
};

export async function getGamePoints(cid: string) {
  return rows<GamePoints>(sql`
    SELECT id, name, participation_mode AS mode, win_points, draw_points, loss_points
    FROM games WHERE championship_id = ${cid} ORDER BY name`);
}

export type GameAdminRow = {
  id: string; name: string; description: string | null; sport: string;
  mode: string; format: string; status: string;
  win_points: number; draw_points: number; loss_points: number;
  fixtures: number; events: string[];
};

export async function getGameAdminList(cid: string) {
  return rows<GameAdminRow>(sql`
    SELECT g.id, g.name, g.description, s.name AS sport,
      g.participation_mode AS mode, g.format, g.status,
      g.win_points, g.draw_points, g.loss_points,
      (SELECT COUNT(*) FROM fixtures f WHERE f.game_id = g.id)::int AS fixtures,
      COALESCE((SELECT array_agg(e.name ORDER BY e.sort_order) FROM events e WHERE e.game_id = g.id), '{}') AS events
    FROM games g JOIN sports s ON s.id = g.sport_id
    WHERE g.championship_id = ${cid}
    ORDER BY s.name, g.name`);
}

export async function getActiveSports() {
  return rows<{ id: string; name: string }>(sql`SELECT id, name FROM sports WHERE is_active ORDER BY name`);
}

export type AuditRow = {
  id: string; action: string; entity_type: string; entity_id: string | null;
  admin: string; reason: string | null; when_label: string;
  old_value: unknown; new_value: unknown;
};

export const AUDIT_PAGE = 25;

export async function getAuditLogs(entity: string, page: number) {
  const where = entity === "All" ? sql`TRUE` : sql`a.entity_type = ${entity}`;
  const list = await rows<AuditRow>(sql`
    SELECT a.id, a.action, a.entity_type, a.entity_id, u.username AS admin, a.reason,
      to_char(a.created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY · HH12:MI:SS AM') AS when_label,
      a.old_value, a.new_value
    FROM audit_logs a JOIN admin_users u ON u.id = a.admin_user_id
    WHERE ${where}
    ORDER BY a.created_at DESC
    LIMIT ${AUDIT_PAGE} OFFSET ${(page - 1) * AUDIT_PAGE}`);
  const t = await rows<{ n: number }>(sql`SELECT COUNT(*)::int AS n FROM audit_logs a WHERE ${where}`);
  return { list, total: t[0].n };
}

export async function getAuditEntities() {
  return rows<{ entity_type: string }>(sql`SELECT DISTINCT entity_type FROM audit_logs ORDER BY 1`);
}

export type AdminNotice = {
  id: string; title: string; body: string; category: string; is_published: boolean;
  publish_at: string | null; expires_at: string | null;
  created_label: string; state: "Draft" | "Scheduled" | "Live" | "Expired";
};

export async function getAdminNotices(cid: string) {
  return rows<AdminNotice>(sql`
    SELECT id, title, body, category, is_published,
      to_char(publish_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD"T"HH24:MI') AS publish_at,
      to_char(expires_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD"T"HH24:MI') AS expires_at,
      to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY') AS created_label,
      CASE
        WHEN NOT is_published THEN 'Draft'
        WHEN expires_at IS NOT NULL AND expires_at <= now() THEN 'Expired'
        WHEN publish_at IS NOT NULL AND publish_at > now() THEN 'Scheduled'
        ELSE 'Live'
      END AS state
    FROM announcements WHERE championship_id = ${cid}
    ORDER BY created_at DESC`);
}