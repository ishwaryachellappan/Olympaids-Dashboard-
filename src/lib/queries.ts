import { db } from "@/db";
import { sql } from "drizzle-orm";

async function rows<T>(q: ReturnType<typeof sql>): Promise<T[]> {
  const r = await db.execute(q);
  return (r as any).rows as T[];
}

export type Championship = { id: string; name: string; year: number };

export type FixtureRow = {
  id: string; sport: string; game: string;
  a: string; b: string; a_color: string | null; b_color: string | null;
  score_a: number; score_b: number; venue: string | null;
  date_label: string | null; time_label: string | null;
  a_won: boolean | null; b_won: boolean | null;
};

export type TeamRow = {
  id: string; name: string; color: string;
  played: number; wins: number; points: number;
};

export async function getChampionship(): Promise<Championship | null> {
  const r = await rows<Championship>(sql`
    SELECT id, name, year FROM championships
    WHERE status = 'Published' ORDER BY year DESC LIMIT 1`);
  return r[0] ?? null;
}

export async function getStats(cid: string) {
  const r = await rows<{ sports: number; games: number; teams: number; participants: number }>(sql`
    SELECT
      (SELECT COUNT(DISTINCT sport_id) FROM games WHERE championship_id = ${cid} AND status = 'Published')::int AS sports,
      (SELECT COUNT(*) FROM games WHERE championship_id = ${cid} AND status = 'Published')::int AS games,
      (SELECT COUNT(*) FROM teams WHERE championship_id = ${cid} AND is_active)::int AS teams,
      (SELECT COUNT(*) FROM team_members WHERE championship_id = ${cid})::int AS participants`);
  return r[0];
}

export async function getFixtures(
  cid: string,
  status: "Live" | "Scheduled" | "Completed",
  dir: "ASC" | "DESC",
  limit: number
) {
  return rows<FixtureRow>(sql`
    SELECT f.id, s.name AS sport, g.name AS game,
      ea.display_name AS a, eb.display_name AS b,
      ta.color AS a_color, tb.color AS b_color,
      f.matches_won_a AS score_a, f.matches_won_b AS score_b, f.venue,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon') AS date_label,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'HH12:MI AM') AS time_label,
      (f.winner_entry_id = f.entry_a_id) AS a_won,
      (f.winner_entry_id = f.entry_b_id) AS b_won
    FROM fixtures f
    JOIN games g ON g.id = f.game_id
    JOIN sports s ON s.id = g.sport_id
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    LEFT JOIN teams ta ON ta.id = ea.team_id
    LEFT JOIN teams tb ON tb.id = eb.team_id
    WHERE g.championship_id = ${cid} AND g.status = 'Published' AND f.status = ${status}
    ORDER BY f.scheduled_at ${sql.raw(dir)}
    LIMIT ${limit}`);
}

export async function getLeaderboard(cid: string, limit: number) {
  return rows<TeamRow>(sql`
    SELECT t.id, t.name, t.color,
      COALESCE(o.played, 0) AS played,
      COALESCE(o.wins, 0) AS wins,
      COALESCE(o.points, 0) AS points
    FROM teams t
    LEFT JOIN overall_team_standings o
      ON o.team_id = t.id AND o.championship_id = t.championship_id
    WHERE t.championship_id = ${cid} AND t.is_active
    ORDER BY points DESC, wins DESC, t.name
    LIMIT ${limit}`);
}

export async function getSports(cid: string) {
  return rows<{ name: string; games: number }>(sql`
    SELECT s.name, COUNT(g.id)::int AS games
    FROM sports s
    JOIN games g ON g.sport_id = s.id
      AND g.status = 'Published' AND g.championship_id = ${cid}
    WHERE s.is_active
    GROUP BY s.id, s.name
    ORDER BY s.name`);
}

export async function getAnnouncements(cid: string) {
  return rows<{ id: string; title: string; body: string; date_label: string }>(sql`
    SELECT id, title, body, to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY') AS date_label
    FROM announcements
    WHERE championship_id = ${cid} AND is_published
      AND (publish_at IS NULL OR publish_at <= now())
      AND (expires_at IS NULL OR expires_at > now())
    ORDER BY created_at DESC LIMIT 3`);
}

export type GameRow = {
  id: string;
  name: string;
  sport: string;
  mode: string;
  entries: number;
  status: "Live" | "Upcoming" | "Completed";
  fx_status: string | null;
  fx_a: string | null;
  fx_b: string | null;
  score_a: number | null;
  score_b: number | null;
  date_label: string | null;
  time_label: string | null;
  venue: string | null;
};

export async function getGames(cid: string) {
  return rows<GameRow>(sql`
    SELECT g.id, g.name, s.name AS sport, g.participation_mode AS mode,
      (SELECT COUNT(*) FROM entries e WHERE e.game_id = g.id AND e.is_active)::int AS entries,
      CASE
        WHEN EXISTS (SELECT 1 FROM fixtures x WHERE x.game_id = g.id AND x.status = 'Live') THEN 'Live'
        WHEN EXISTS (SELECT 1 FROM fixtures x WHERE x.game_id = g.id AND x.status = 'Scheduled') THEN 'Upcoming'
        WHEN EXISTS (SELECT 1 FROM fixtures x WHERE x.game_id = g.id AND x.status = 'Completed') THEN 'Completed'
        ELSE 'Upcoming'
      END AS status,
      nf.status AS fx_status, ea.display_name AS fx_a, eb.display_name AS fx_b,
      nf.matches_won_a AS score_a, nf.matches_won_b AS score_b, nf.venue,
      to_char(nf.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY') AS date_label,
      to_char(nf.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'HH12:MI AM') AS time_label
    FROM games g
    JOIN sports s ON s.id = g.sport_id
    LEFT JOIN LATERAL (
      SELECT * FROM fixtures f
      WHERE f.game_id = g.id AND f.status IN ('Live', 'Scheduled', 'Completed')
      ORDER BY
        CASE f.status WHEN 'Live' THEN 0 WHEN 'Scheduled' THEN 1 ELSE 2 END,
        CASE WHEN f.status = 'Completed'
             THEN -EXTRACT(EPOCH FROM f.scheduled_at)
             ELSE EXTRACT(EPOCH FROM f.scheduled_at) END
      LIMIT 1
    ) nf ON TRUE
    LEFT JOIN entries ea ON ea.id = nf.entry_a_id
    LEFT JOIN entries eb ON eb.id = nf.entry_b_id
    WHERE g.championship_id = ${cid} AND g.status = 'Published'
    ORDER BY s.name, g.name`);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID.test(s);

export type GameDetail = {
  id: string; name: string; description: string | null;
  format: string; mode: string; sport: string;
  status: "Live" | "Upcoming" | "Completed";
  entries: number; total_fixtures: number; done_fixtures: number;
};

export async function getGame(id: string) {
  const r = await rows<GameDetail>(sql`
    SELECT g.id, g.name, g.description, g.format, g.participation_mode AS mode,
      s.name AS sport,
      CASE
        WHEN EXISTS (SELECT 1 FROM fixtures x WHERE x.game_id = g.id AND x.status = 'Live') THEN 'Live'
        WHEN EXISTS (SELECT 1 FROM fixtures x WHERE x.game_id = g.id AND x.status = 'Scheduled') THEN 'Upcoming'
        WHEN EXISTS (SELECT 1 FROM fixtures x WHERE x.game_id = g.id AND x.status = 'Completed') THEN 'Completed'
        ELSE 'Upcoming'
      END AS status,
      (SELECT COUNT(*) FROM entries e WHERE e.game_id = g.id AND e.is_active)::int AS entries,
      (SELECT COUNT(*) FROM fixtures f WHERE f.game_id = g.id)::int AS total_fixtures,
      (SELECT COUNT(*) FROM fixtures f WHERE f.game_id = g.id AND f.status = 'Completed')::int AS done_fixtures
    FROM games g JOIN sports s ON s.id = g.sport_id
    WHERE g.id = ${id} AND g.status = 'Published'`);
  return r[0] ?? null;
}

export type GameFixture = {
  id: string; round_number: number; status: string;
  a: string; b: string; a_color: string | null; b_color: string | null;
  score_a: number; score_b: number; venue: string | null;
  date_label: string | null; time_label: string | null;
  a_won: boolean | null; b_won: boolean | null;
};

export async function getGameFixtures(gameId: string) {
  return rows<GameFixture>(sql`
    SELECT f.id, f.round_number, f.status,
      ea.display_name AS a, eb.display_name AS b,
      ta.color AS a_color, tb.color AS b_color,
      f.matches_won_a AS score_a, f.matches_won_b AS score_b, f.venue,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon') AS date_label,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'HH12:MI AM') AS time_label,
      (f.winner_entry_id = f.entry_a_id) AS a_won,
      (f.winner_entry_id = f.entry_b_id) AS b_won
    FROM fixtures f
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    LEFT JOIN teams ta ON ta.id = ea.team_id
    LEFT JOIN teams tb ON tb.id = eb.team_id
    WHERE f.game_id = ${gameId}
    ORDER BY f.round_number, f.fixture_number`);
}

export type StandingRow = {
  id: string; name: string; color: string | null;
  played: number; wins: number; draws: number; losses: number; points: number;
};

export async function getGameStandings(gameId: string) {
  return rows<StandingRow>(sql`
    SELECT e.id, e.display_name AS name, t.color,
      COALESCE(gs.played, 0) AS played, COALESCE(gs.wins, 0) AS wins,
      COALESCE(gs.draws, 0) AS draws, COALESCE(gs.losses, 0) AS losses,
      COALESCE(gs.points, 0) AS points
    FROM entries e
    LEFT JOIN teams t ON t.id = e.team_id
    LEFT JOIN game_standings gs ON gs.entry_id = e.id AND gs.game_id = e.game_id
    WHERE e.game_id = ${gameId} AND e.is_active
    ORDER BY points DESC, wins DESC, e.display_name`);
}

export async function getGameEvents(gameId: string) {
  return rows<{ id: string; name: string; entry_type: string; best_of: number | null }>(sql`
    SELECT id, name, entry_type, (scoring_config->>'bestOf')::int AS best_of
    FROM events WHERE game_id = ${gameId} ORDER BY sort_order`);
}

export type FixtureDetail = {
  id: string; game_id: string; game: string; sport: string;
  round_number: number; status: string;
  a: string; b: string; a_color: string | null; b_color: string | null;
  score_a: number; score_b: number; venue: string | null;
  date_label: string | null; time_label: string | null;
  a_won: boolean | null; b_won: boolean | null; win_points: number;
};

export async function getFixture(id: string) {
  const r = await rows<FixtureDetail>(sql`
    SELECT f.id, g.id AS game_id, g.name AS game, s.name AS sport,
      f.round_number, f.status,
      ea.display_name AS a, eb.display_name AS b,
      ta.color AS a_color, tb.color AS b_color,
      f.matches_won_a AS score_a, f.matches_won_b AS score_b, f.venue,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY') AS date_label,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'HH12:MI AM') AS time_label,
      (f.winner_entry_id = f.entry_a_id) AS a_won,
      (f.winner_entry_id = f.entry_b_id) AS b_won,
      g.win_points
    FROM fixtures f
    JOIN games g ON g.id = f.game_id
    JOIN sports s ON s.id = g.sport_id
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    LEFT JOIN teams ta ON ta.id = ea.team_id
    LEFT JOIN teams tb ON tb.id = eb.team_id
    WHERE f.id = ${id} AND g.status = 'Published'`);
  return r[0] ?? null;
}

export type MatchScore = { games?: { a: number; b: number; live?: boolean }[] };

export type MatchRow = {
  id: string; match_number: number; event: string | null; status: string;
  winner_side: string | null; score_data: MatchScore | null;
  a1: string | null; a2: string | null; b1: string | null; b2: string | null;
};

export async function getFixtureMatches(fixtureId: string) {
  return rows<MatchRow>(sql`
    SELECT m.id, m.match_number, ev.name AS event, m.status,
      m.winner_side, m.score_data,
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

export async function getRoundFixtures(gameId: string, round: number, excludeId: string) {
  return rows<GameFixture>(sql`
    SELECT f.id, f.round_number, f.status,
      ea.display_name AS a, eb.display_name AS b,
      ta.color AS a_color, tb.color AS b_color,
      f.matches_won_a AS score_a, f.matches_won_b AS score_b, f.venue,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon') AS date_label,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'HH12:MI AM') AS time_label,
      (f.winner_entry_id = f.entry_a_id) AS a_won,
      (f.winner_entry_id = f.entry_b_id) AS b_won
    FROM fixtures f
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    LEFT JOIN teams ta ON ta.id = ea.team_id
    LEFT JOIN teams tb ON tb.id = eb.team_id
    WHERE f.game_id = ${gameId} AND f.round_number = ${round} AND f.id <> ${excludeId}
    ORDER BY f.fixture_number LIMIT 3`);
}

export type FixtureListRow = GameFixture & {
  game: string; sport: string; game_id: string;
};

export async function getAllFixtures(cid: string) {
  return rows<FixtureListRow>(sql`
    SELECT f.id, f.round_number, f.status,
      g.id AS game_id, g.name AS game, s.name AS sport,
      ea.display_name AS a, eb.display_name AS b,
      ta.color AS a_color, tb.color AS b_color,
      f.matches_won_a AS score_a, f.matches_won_b AS score_b, f.venue,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon') AS date_label,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'HH12:MI AM') AS time_label,
      (f.winner_entry_id = f.entry_a_id) AS a_won,
      (f.winner_entry_id = f.entry_b_id) AS b_won
    FROM fixtures f
    JOIN games g ON g.id = f.game_id
    JOIN sports s ON s.id = g.sport_id
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    LEFT JOIN teams ta ON ta.id = ea.team_id
    LEFT JOIN teams tb ON tb.id = eb.team_id
    WHERE g.championship_id = ${cid} AND g.status = 'Published'
    ORDER BY f.scheduled_at NULLS LAST, f.fixture_number`);
}

export async function getOverallStandings(cid: string) {
  return rows<StandingRow>(sql`
    SELECT t.id, t.name, t.color,
      COALESCE(o.played, 0)::int AS played, COALESCE(o.wins, 0)::int AS wins,
      COALESCE(o.draws, 0)::int AS draws, COALESCE(o.losses, 0)::int AS losses,
      COALESCE(o.points, 0)::int AS points
    FROM teams t
    LEFT JOIN overall_team_standings o
      ON o.team_id = t.id AND o.championship_id = t.championship_id
    WHERE t.championship_id = ${cid} AND t.is_active
    ORDER BY points DESC, wins DESC, t.name`);
}


export type TeamCard = {
  id: string; name: string; color: string;
  players: number; games: number;
  played: number; wins: number; points: number;
};

export async function getTeams(cid: string) {
  return rows<TeamCard>(sql`
    SELECT t.id, t.name, t.color,
      (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id)::int AS players,
      (SELECT COUNT(*) FROM entries e WHERE e.team_id = t.id AND e.is_active)::int AS games,
      COALESCE(o.played, 0)::int AS played,
      COALESCE(o.wins, 0)::int AS wins,
      COALESCE(o.points, 0)::int AS points
    FROM teams t
    LEFT JOIN overall_team_standings o
      ON o.team_id = t.id AND o.championship_id = t.championship_id
    WHERE t.championship_id = ${cid} AND t.is_active
    ORDER BY t.name`);
}

export async function getTeam(id: string) {
  const r = await rows<{ id: string; name: string; color: string; championship_id: string }>(sql`
    SELECT t.id, t.name, t.color, t.championship_id
    FROM teams t
    JOIN championships c ON c.id = t.championship_id
    WHERE t.id = ${id} AND t.is_active AND c.status = 'Published'`);
  return r[0] ?? null;
}

export async function getTeamPlayers(teamId: string) {
  return rows<{ id: string; name: string; employee_id: string }>(sql`
    SELECT p.id, p.name, p.employee_id
    FROM team_members tm JOIN players p ON p.id = tm.player_id
    WHERE tm.team_id = ${teamId} AND p.is_active
    ORDER BY p.name`);
}

export async function getTeamFixtures(teamId: string) {
  return rows<FixtureListRow>(sql`
    SELECT f.id, f.round_number, f.status,
      g.id AS game_id, g.name AS game, s.name AS sport,
      ea.display_name AS a, eb.display_name AS b,
      ta.color AS a_color, tb.color AS b_color,
      f.matches_won_a AS score_a, f.matches_won_b AS score_b, f.venue,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon') AS date_label,
      to_char(f.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'HH12:MI AM') AS time_label,
      (f.winner_entry_id = f.entry_a_id) AS a_won,
      (f.winner_entry_id = f.entry_b_id) AS b_won
    FROM fixtures f
    JOIN games g ON g.id = f.game_id AND g.status = 'Published'
    JOIN sports s ON s.id = g.sport_id
    JOIN entries ea ON ea.id = f.entry_a_id
    JOIN entries eb ON eb.id = f.entry_b_id
    LEFT JOIN teams ta ON ta.id = ea.team_id
    LEFT JOIN teams tb ON tb.id = eb.team_id
    WHERE ea.team_id = ${teamId} OR eb.team_id = ${teamId}
    ORDER BY f.scheduled_at NULLS LAST, f.fixture_number`);
}

export async function getTeamGames(teamId: string) {
  return rows<{ id: string; name: string; sport: string; played: number; wins: number; points: number }>(sql`
    SELECT g.id, g.name, s.name AS sport,
      COALESCE(gs.played, 0)::int AS played,
      COALESCE(gs.wins, 0)::int AS wins,
      COALESCE(gs.points, 0)::int AS points
    FROM entries e
    JOIN games g ON g.id = e.game_id AND g.status = 'Published'
    JOIN sports s ON s.id = g.sport_id
    LEFT JOIN game_standings gs ON gs.entry_id = e.id AND gs.game_id = e.game_id
    WHERE e.team_id = ${teamId} AND e.is_active
    ORDER BY s.name, g.name`);
}