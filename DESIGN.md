# Olympiads Design System

## Colours (flat, no gradients anywhere)
- Page background: #F5F7FB
- Card background: #FFFFFF
- Primary navy: #0B1530
- Primary text: #172033
- Secondary text: #64748B
- Border: #E5E7EB
- Live: #DC2626 (badge bg #FEE2E2)
- Scheduled: #2563EB (badge bg #DBEAFE)
- Completed: #16A34A (badge bg #DCFCE7)
- Awaiting/Postponed: #D97706 (badge bg #FEF3C7)
- Cancelled/Draft: #64748B (badge bg #F1F5F9)

## Rules
- Every background and button is a flat solid colour. No gradients, glows or purple/lavender tints.
- Navy is used only for header accents, hero banners, table headers, sidebar and footer.
- No photographs. Use icons only (sport icon on a navy tile).
- Team colours appear only on team logos, labels and score indicators.

## Typography
- Font: Inter (via next/font)
- Scores and standings use tabular numbers (tabular-nums)
- Page titles bold, 32px; section titles semibold, 20px; body 14-16px

## Shape
- Card radius 12px, button radius 8px, badge radius 999px
- Card shadow: subtle (0 1px 3px rgba(0,0,0,0.08))
- Spacing: 8px grid; sections separated by 32-48px

## Components
- Header: logo, championship selector, nav (Home, Games, Teams, Fixtures, Results, Leaderboard), search. No login button.
- Status badge: Live (red, pulsing dot), Scheduled (blue), Completed (green)
- Game card: navy icon tile, sport label, game name, status badge, next fixture, View Details
- Score card, standings table (navy header, rank 1 highlighted), team logo tile
- Admin: navy sidebar grouped (Overview, Competition, Matches, Content, System)

## Rules for data
- Public pages read only Published championships and games
- Standings come from the game_standings and overall_team_standings views
- Public site is read-only: no edit controls anywhere