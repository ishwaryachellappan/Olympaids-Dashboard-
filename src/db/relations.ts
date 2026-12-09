import { relations } from "drizzle-orm/relations";
import { championships, teams, games, sports, events, teamMembers, players, entries, fixtures, matches, announcements, adminUsers, auditLogs } from "./schema";

export const teamsRelations = relations(teams, ({one, many}) => ({
    championship: one(championships, {
        fields: [teams.championshipId],
        references: [championships.id]
    }),
    teamMembers: many(teamMembers),
    entries: many(entries),
}));

export const championshipsRelations = relations(championships, ({many}) => ({
    teams: many(teams),
    games: many(games),
    teamMembers: many(teamMembers),
    announcements: many(announcements),
}));

export const gamesRelations = relations(games, ({one, many}) => ({
    championship: one(championships, {
        fields: [games.championshipId],
        references: [championships.id]
    }),
    sport: one(sports, {
        fields: [games.sportId],
        references: [sports.id]
    }),
    events: many(events),
    entries: many(entries),
    fixtures: many(fixtures),
}));

export const sportsRelations = relations(sports, ({many}) => ({
    games: many(games),
}));

export const eventsRelations = relations(events, ({one, many}) => ({
    game: one(games, {
        fields: [events.gameId],
        references: [games.id]
    }),
    entries: many(entries),
    matches: many(matches),
}));

export const teamMembersRelations = relations(teamMembers, ({one}) => ({
    championship: one(championships, {
        fields: [teamMembers.championshipId],
        references: [championships.id]
    }),
    team: one(teams, {
        fields: [teamMembers.teamId],
        references: [teams.id]
    }),
    player: one(players, {
        fields: [teamMembers.playerId],
        references: [players.id]
    }),
}));

export const playersRelations = relations(players, ({many}) => ({
    teamMembers: many(teamMembers),
    entries_player1Id: many(entries, {
        relationName: "entries_player1Id_players_id"
    }),
    entries_player2Id: many(entries, {
        relationName: "entries_player2Id_players_id"
    }),
    matches_sideAPlayer1Id: many(matches, {
        relationName: "matches_sideAPlayer1Id_players_id"
    }),
    matches_sideAPlayer2Id: many(matches, {
        relationName: "matches_sideAPlayer2Id_players_id"
    }),
    matches_sideBPlayer1Id: many(matches, {
        relationName: "matches_sideBPlayer1Id_players_id"
    }),
    matches_sideBPlayer2Id: many(matches, {
        relationName: "matches_sideBPlayer2Id_players_id"
    }),
}));

export const entriesRelations = relations(entries, ({one, many}) => ({
    game: one(games, {
        fields: [entries.gameId],
        references: [games.id]
    }),
    event: one(events, {
        fields: [entries.eventId],
        references: [events.id]
    }),
    team: one(teams, {
        fields: [entries.teamId],
        references: [teams.id]
    }),
    player_player1Id: one(players, {
        fields: [entries.player1Id],
        references: [players.id],
        relationName: "entries_player1Id_players_id"
    }),
    player_player2Id: one(players, {
        fields: [entries.player2Id],
        references: [players.id],
        relationName: "entries_player2Id_players_id"
    }),
    fixtures_entryAId: many(fixtures, {
        relationName: "fixtures_entryAId_entries_id"
    }),
    fixtures_entryBId: many(fixtures, {
        relationName: "fixtures_entryBId_entries_id"
    }),
    fixtures_winnerEntryId: many(fixtures, {
        relationName: "fixtures_winnerEntryId_entries_id"
    }),
}));

export const fixturesRelations = relations(fixtures, ({one, many}) => ({
    game: one(games, {
        fields: [fixtures.gameId],
        references: [games.id]
    }),
    entry_entryAId: one(entries, {
        fields: [fixtures.entryAId],
        references: [entries.id],
        relationName: "fixtures_entryAId_entries_id"
    }),
    entry_entryBId: one(entries, {
        fields: [fixtures.entryBId],
        references: [entries.id],
        relationName: "fixtures_entryBId_entries_id"
    }),
    entry_winnerEntryId: one(entries, {
        fields: [fixtures.winnerEntryId],
        references: [entries.id],
        relationName: "fixtures_winnerEntryId_entries_id"
    }),
    matches: many(matches),
}));

export const matchesRelations = relations(matches, ({one}) => ({
    fixture: one(fixtures, {
        fields: [matches.fixtureId],
        references: [fixtures.id]
    }),
    event: one(events, {
        fields: [matches.eventId],
        references: [events.id]
    }),
    player_sideAPlayer1Id: one(players, {
        fields: [matches.sideAPlayer1Id],
        references: [players.id],
        relationName: "matches_sideAPlayer1Id_players_id"
    }),
    player_sideAPlayer2Id: one(players, {
        fields: [matches.sideAPlayer2Id],
        references: [players.id],
        relationName: "matches_sideAPlayer2Id_players_id"
    }),
    player_sideBPlayer1Id: one(players, {
        fields: [matches.sideBPlayer1Id],
        references: [players.id],
        relationName: "matches_sideBPlayer1Id_players_id"
    }),
    player_sideBPlayer2Id: one(players, {
        fields: [matches.sideBPlayer2Id],
        references: [players.id],
        relationName: "matches_sideBPlayer2Id_players_id"
    }),
}));

export const announcementsRelations = relations(announcements, ({one}) => ({
    championship: one(championships, {
        fields: [announcements.championshipId],
        references: [championships.id]
    }),
}));

export const auditLogsRelations = relations(auditLogs, ({one}) => ({
    adminUser: one(adminUsers, {
        fields: [auditLogs.adminUserId],
        references: [adminUsers.id]
    }),
}));

export const adminUsersRelations = relations(adminUsers, ({many}) => ({
    auditLogs: many(auditLogs),
}));