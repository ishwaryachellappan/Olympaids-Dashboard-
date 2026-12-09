import { pgTable, index, foreignKey, unique, uuid, varchar, text, boolean, timestamp, check, smallint, date, jsonb, uniqueIndex, char, pgView, integer } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const teams = pgTable("teams", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	championshipId: uuid("championship_id").notNull(),
	name: varchar({ length: 50 }).notNull(),
	color: varchar({ length: 20 }).notNull(),
	logoUrl: text("logo_url"),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("idx_teams_championship").using("btree", table.championshipId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.championshipId],
			foreignColumns: [championships.id],
			name: "teams_championship_id_fkey"
		}),
	unique("teams_championship_id_name_key").on(table.name, table.championshipId),
]);

export const championships = pgTable("championships", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: varchar({ length: 100 }).notNull(),
	year: smallint().notNull(),
	description: text(),
	startDate: date("start_date"),
	endDate: date("end_date"),
	status: varchar({ length: 20 }).default('Draft').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("championships_name_year_key").on(table.year, table.name),
	check("championships_status_check", sql`(status)::text = ANY ((ARRAY['Draft'::character varying, 'Published'::character varying, 'Archived'::character varying])::text[])`),
]);

export const games = pgTable("games", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	championshipId: uuid("championship_id").notNull(),
	sportId: uuid("sport_id").notNull(),
	name: varchar({ length: 100 }).notNull(),
	description: text(),
	participationMode: varchar("participation_mode", { length: 20 }).notNull(),
	format: varchar({ length: 20 }).notNull(),
	winPoints: smallint("win_points").default(2).notNull(),
	drawPoints: smallint("draw_points").default(1).notNull(),
	lossPoints: smallint("loss_points").default(0).notNull(),
	status: varchar({ length: 20 }).default('Draft').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("idx_games_championship").using("btree", table.championshipId.asc().nullsLast().op("text_ops"), table.status.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.championshipId],
			foreignColumns: [championships.id],
			name: "games_championship_id_fkey"
		}),
	foreignKey({
			columns: [table.sportId],
			foreignColumns: [sports.id],
			name: "games_sport_id_fkey"
		}),
	unique("games_championship_id_name_key").on(table.name, table.championshipId),
	check("games_participation_mode_check", sql`(participation_mode)::text = ANY ((ARRAY['Team'::character varying, 'Individual'::character varying, 'Pairs'::character varying])::text[])`),
	check("games_format_check", sql`(format)::text = ANY ((ARRAY['RoundRobin'::character varying, 'Knockout'::character varying, 'GroupStage'::character varying, 'Manual'::character varying])::text[])`),
	check("games_status_check", sql`(status)::text = ANY ((ARRAY['Draft'::character varying, 'Published'::character varying, 'Archived'::character varying])::text[])`),
]);

export const sports = pgTable("sports", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: varchar({ length: 50 }).notNull(),
	iconKey: varchar("icon_key", { length: 50 }),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("sports_name_key").on(table.name),
]);

export const events = pgTable("events", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	gameId: uuid("game_id").notNull(),
	name: varchar({ length: 100 }).notNull(),
	entryType: varchar("entry_type", { length: 20 }).notNull(),
	scoringConfig: jsonb("scoring_config"),
	sortOrder: smallint("sort_order").default(0).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("idx_events_game").using("btree", table.gameId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.gameId],
			foreignColumns: [games.id],
			name: "events_game_id_fkey"
		}).onDelete("cascade"),
	unique("events_game_id_name_key").on(table.name, table.gameId),
	check("events_entry_type_check", sql`(entry_type)::text = ANY ((ARRAY['Team'::character varying, 'Individual'::character varying, 'Pair'::character varying])::text[])`),
]);

export const teamMembers = pgTable("team_members", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	championshipId: uuid("championship_id").notNull(),
	teamId: uuid("team_id").notNull(),
	playerId: uuid("player_id").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("idx_team_members_player").using("btree", table.playerId.asc().nullsLast().op("uuid_ops")),
	index("idx_team_members_team").using("btree", table.teamId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.championshipId],
			foreignColumns: [championships.id],
			name: "team_members_championship_id_fkey"
		}),
	foreignKey({
			columns: [table.teamId],
			foreignColumns: [teams.id],
			name: "team_members_team_id_fkey"
		}),
	foreignKey({
			columns: [table.playerId],
			foreignColumns: [players.id],
			name: "team_members_player_id_fkey"
		}),
	unique("team_members_team_id_player_id_key").on(table.teamId, table.playerId),
	unique("team_members_championship_id_player_id_key").on(table.playerId, table.championshipId),
]);

export const players = pgTable("players", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	employeeId: varchar("employee_id", { length: 30 }).notNull(),
	name: varchar({ length: 100 }).notNull(),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("players_employee_id_key").on(table.employeeId),
]);

export const entries = pgTable("entries", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	gameId: uuid("game_id").notNull(),
	eventId: uuid("event_id"),
	entryType: varchar("entry_type", { length: 20 }).notNull(),
	teamId: uuid("team_id"),
	player1Id: uuid("player1_id"),
	player2Id: uuid("player2_id"),
	displayName: varchar("display_name", { length: 150 }).notNull(),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("idx_entries_game").using("btree", table.gameId.asc().nullsLast().op("uuid_ops")),
	uniqueIndex("uq_entries_individual").using("btree", table.eventId.asc().nullsLast().op("uuid_ops"), table.player1Id.asc().nullsLast().op("uuid_ops")).where(sql`((entry_type)::text = 'Individual'::text)`),
	uniqueIndex("uq_entries_pair").using("btree", sql`event_id`, sql`LEAST(player1_id, player2_id)`, sql`GREATEST(player1_id, player2_id)`).where(sql`((entry_type)::text = 'Pair'::text)`),
	uniqueIndex("uq_entries_team").using("btree", table.gameId.asc().nullsLast().op("uuid_ops"), table.teamId.asc().nullsLast().op("uuid_ops")).where(sql`((entry_type)::text = 'Team'::text)`),
	foreignKey({
			columns: [table.gameId],
			foreignColumns: [games.id],
			name: "entries_game_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.eventId],
			foreignColumns: [events.id],
			name: "entries_event_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.teamId],
			foreignColumns: [teams.id],
			name: "entries_team_id_fkey"
		}),
	foreignKey({
			columns: [table.player1Id],
			foreignColumns: [players.id],
			name: "entries_player1_id_fkey"
		}),
	foreignKey({
			columns: [table.player2Id],
			foreignColumns: [players.id],
			name: "entries_player2_id_fkey"
		}),
	check("entries_entry_type_check", sql`(entry_type)::text = ANY ((ARRAY['Team'::character varying, 'Individual'::character varying, 'Pair'::character varying])::text[])`),
	check("entries_check", sql`(((entry_type)::text = 'Team'::text) AND (team_id IS NOT NULL) AND (player1_id IS NULL) AND (player2_id IS NULL)) OR (((entry_type)::text = 'Individual'::text) AND (player1_id IS NOT NULL) AND (player2_id IS NULL) AND (event_id IS NOT NULL)) OR (((entry_type)::text = 'Pair'::text) AND (player1_id IS NOT NULL) AND (player2_id IS NOT NULL) AND (player1_id <> player2_id) AND (event_id IS NOT NULL))`),
]);

export const fixtures = pgTable("fixtures", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	gameId: uuid("game_id").notNull(),
	stage: varchar({ length: 20 }).default('RoundRobin').notNull(),
	roundNumber: smallint("round_number").notNull(),
	fixtureNumber: smallint("fixture_number").notNull(),
	entryAId: uuid("entry_a_id").notNull(),
	entryBId: uuid("entry_b_id").notNull(),
	scheduledAt: timestamp("scheduled_at", { withTimezone: true, mode: 'string' }),
	venue: varchar({ length: 100 }),
	status: varchar({ length: 20 }).default('Scheduled').notNull(),
	matchesWonA: smallint("matches_won_a").default(0).notNull(),
	matchesWonB: smallint("matches_won_b").default(0).notNull(),
	winnerEntryId: uuid("winner_entry_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("idx_fixtures_entry_a").using("btree", table.entryAId.asc().nullsLast().op("uuid_ops")),
	index("idx_fixtures_entry_b").using("btree", table.entryBId.asc().nullsLast().op("uuid_ops")),
	index("idx_fixtures_game_round").using("btree", table.gameId.asc().nullsLast().op("int2_ops"), table.roundNumber.asc().nullsLast().op("int2_ops")),
	index("idx_fixtures_status_date").using("btree", table.status.asc().nullsLast().op("timestamptz_ops"), table.scheduledAt.asc().nullsLast().op("text_ops")),
	uniqueIndex("uq_fixtures_round_robin_pair").using("btree", sql`game_id`, sql`LEAST(entry_a_id, entry_b_id)`, sql`GREATEST(entry_a_id, entry_b_id)`).where(sql`((stage)::text = 'RoundRobin'::text)`),
	foreignKey({
			columns: [table.gameId],
			foreignColumns: [games.id],
			name: "fixtures_game_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.entryAId],
			foreignColumns: [entries.id],
			name: "fixtures_entry_a_id_fkey"
		}),
	foreignKey({
			columns: [table.entryBId],
			foreignColumns: [entries.id],
			name: "fixtures_entry_b_id_fkey"
		}),
	foreignKey({
			columns: [table.winnerEntryId],
			foreignColumns: [entries.id],
			name: "fixtures_winner_entry_id_fkey"
		}),
	unique("fixtures_game_id_fixture_number_key").on(table.gameId, table.fixtureNumber),
	check("fixtures_check", sql`entry_a_id <> entry_b_id`),
	check("fixtures_stage_check", sql`(stage)::text = ANY ((ARRAY['RoundRobin'::character varying, 'Group'::character varying, 'Knockout'::character varying, 'Manual'::character varying])::text[])`),
	check("fixtures_round_number_check", sql`round_number > 0`),
	check("fixtures_fixture_number_check", sql`fixture_number > 0`),
	check("fixtures_status_check", sql`(status)::text = ANY ((ARRAY['Scheduled'::character varying, 'Live'::character varying, 'Completed'::character varying, 'Postponed'::character varying, 'Cancelled'::character varying])::text[])`),
	check("fixtures_check1", sql`(winner_entry_id IS NULL) OR ((winner_entry_id = entry_a_id) OR (winner_entry_id = entry_b_id))`),
]);

export const matches = pgTable("matches", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	fixtureId: uuid("fixture_id").notNull(),
	eventId: uuid("event_id"),
	matchNumber: smallint("match_number").notNull(),
	sideAPlayer1Id: uuid("side_a_player1_id"),
	sideAPlayer2Id: uuid("side_a_player2_id"),
	sideBPlayer1Id: uuid("side_b_player1_id"),
	sideBPlayer2Id: uuid("side_b_player2_id"),
	scoreData: jsonb("score_data"),
	winnerSide: char("winner_side", { length: 1 }),
	status: varchar({ length: 20 }).default('Scheduled').notNull(),
	startedAt: timestamp("started_at", { withTimezone: true, mode: 'string' }),
	completedAt: timestamp("completed_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("idx_matches_fixture").using("btree", table.fixtureId.asc().nullsLast().op("uuid_ops")),
	index("idx_matches_status").using("btree", table.status.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.fixtureId],
			foreignColumns: [fixtures.id],
			name: "matches_fixture_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.eventId],
			foreignColumns: [events.id],
			name: "matches_event_id_fkey"
		}),
	foreignKey({
			columns: [table.sideAPlayer1Id],
			foreignColumns: [players.id],
			name: "matches_side_a_player1_id_fkey"
		}),
	foreignKey({
			columns: [table.sideAPlayer2Id],
			foreignColumns: [players.id],
			name: "matches_side_a_player2_id_fkey"
		}),
	foreignKey({
			columns: [table.sideBPlayer1Id],
			foreignColumns: [players.id],
			name: "matches_side_b_player1_id_fkey"
		}),
	foreignKey({
			columns: [table.sideBPlayer2Id],
			foreignColumns: [players.id],
			name: "matches_side_b_player2_id_fkey"
		}),
	unique("matches_fixture_id_match_number_key").on(table.matchNumber, table.fixtureId),
	check("matches_match_number_check", sql`match_number > 0`),
	check("matches_winner_side_check", sql`winner_side = ANY (ARRAY['A'::bpchar, 'B'::bpchar])`),
	check("matches_status_check", sql`(status)::text = ANY ((ARRAY['Scheduled'::character varying, 'Live'::character varying, 'Completed'::character varying])::text[])`),
]);

export const announcements = pgTable("announcements", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	championshipId: uuid("championship_id").notNull(),
	title: varchar({ length: 200 }).notNull(),
	body: text().notNull(),
	category: varchar({ length: 30 }).default('Notice').notNull(),
	isPublished: boolean("is_published").default(false).notNull(),
	publishAt: timestamp("publish_at", { withTimezone: true, mode: 'string' }),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("idx_announcements_published").using("btree", table.championshipId.asc().nullsLast().op("bool_ops"), table.isPublished.asc().nullsLast().op("bool_ops")),
	foreignKey({
			columns: [table.championshipId],
			foreignColumns: [championships.id],
			name: "announcements_championship_id_fkey"
		}),
]);

export const adminUsers = pgTable("admin_users", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	username: varchar({ length: 50 }).notNull(),
	passwordHash: text("password_hash").notNull(),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("admin_users_username_key").on(table.username),
]);

export const auditLogs = pgTable("audit_logs", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	adminUserId: uuid("admin_user_id").notNull(),
	action: varchar({ length: 50 }).notNull(),
	entityType: varchar("entity_type", { length: 50 }).notNull(),
	entityId: uuid("entity_id"),
	oldValue: jsonb("old_value"),
	newValue: jsonb("new_value"),
	reason: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("idx_audit_created").using("btree", table.createdAt.desc().nullsFirst().op("timestamptz_ops")),
	index("idx_audit_entity").using("btree", table.entityType.asc().nullsLast().op("text_ops"), table.entityId.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.adminUserId],
			foreignColumns: [adminUsers.id],
			name: "audit_logs_admin_user_id_fkey"
		}),
]);
export const gameStandings = pgView("game_standings", {	gameId: uuid("game_id"),
	entryId: uuid("entry_id"),
	played: integer(),
	wins: integer(),
	draws: integer(),
	losses: integer(),
	points: integer(),
}).as(sql`WITH sides AS ( SELECT fixtures.game_id, fixtures.entry_a_id AS entry_id, fixtures.winner_entry_id FROM fixtures WHERE fixtures.status::text = 'Completed'::text UNION ALL SELECT fixtures.game_id, fixtures.entry_b_id AS entry_id, fixtures.winner_entry_id FROM fixtures WHERE fixtures.status::text = 'Completed'::text ) SELECT s.game_id, s.entry_id, count(*)::integer AS played, count(*) FILTER (WHERE s.winner_entry_id = s.entry_id)::integer AS wins, count(*) FILTER (WHERE s.winner_entry_id IS NULL)::integer AS draws, count(*) FILTER (WHERE s.winner_entry_id IS NOT NULL AND s.winner_entry_id <> s.entry_id)::integer AS losses, (count(*) FILTER (WHERE s.winner_entry_id = s.entry_id) * g.win_points + count(*) FILTER (WHERE s.winner_entry_id IS NULL) * g.draw_points + count(*) FILTER (WHERE s.winner_entry_id IS NOT NULL AND s.winner_entry_id <> s.entry_id) * g.loss_points)::integer AS points FROM sides s JOIN games g ON g.id = s.game_id GROUP BY s.game_id, s.entry_id, g.win_points, g.draw_points, g.loss_points`);

export const overallTeamStandings = pgView("overall_team_standings", {	championshipId: uuid("championship_id"),
	teamId: uuid("team_id"),
	played: integer(),
	wins: integer(),
	draws: integer(),
	losses: integer(),
	points: integer(),
}).as(sql`SELECT g.championship_id, e.team_id, sum(gs.played)::integer AS played, sum(gs.wins)::integer AS wins, sum(gs.draws)::integer AS draws, sum(gs.losses)::integer AS losses, sum(gs.points)::integer AS points FROM game_standings gs JOIN entries e ON e.id = gs.entry_id AND e.entry_type::text = 'Team'::text JOIN games g ON g.id = gs.game_id AND g.status::text = 'Published'::text GROUP BY g.championship_id, e.team_id`);