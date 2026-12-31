# 003 — Minutes security (rotation risk)

Shipped: FPL `starts` captured per GW (migration 011, `player_gw_stats.starts`); `recent_minutes`, `start_rate`, `avg_minutes` on the players payload; a chip in `PlayerDrawer` and in `TeamFormTable` team-expand rows. The flat players list was deliberately left unchanged (scan vs decide).

**Decisions**
- Window: last 5 finished GWs (matches `recentPointsWindow`).
- Chip: `status` override first (injured → Out, doubt → Doubt), else `start_rate` ≥ 80% Nailed, ≥ 50% Rotation, else Bench risk.
- The chip is derived on the **frontend** (`utils/minutes.ts`); the backend stays raw.
- **Everything is fixture-level.** `start_rate` and `avg_minutes` divide by fixtures the club played in the window: a blank GW drops out of the denominator, a double counts twice.

**Gotcha:** average minutes must be per *fixture*, not per GW, or a double GW (178' in one GW) reads as a 112' average.

**Known gap (deferred, low priority):** FPL has current `status`/`news` but no per-GW historical availability, so past suspensions/injuries still dilute the rate. Closing it needs a `player_status_history(player_id, gw, status)` table snapshotted each sync.

**Verification lesson:** seeded-data runs caught an ambiguous `gw` in the `club_fixtures` CTE (SQLSTATE 42702) that built and passed unit tests but returned empty minutes. Seed by marking GWs finished in `fixtures`, inserting `player_gw_stats`, and flushing Redis.

## Minutes down label

A fit player who was a regular and has stopped playing full matches gets a **Minutes down** chip. The name states what happened, not why, because the data can't tell dropped from just back.

- **Rule:** 60+ minutes in at most 1 of his last 3 matches, after 60+ in at least two thirds of the 6 before (3 needed to judge).
- **Order:** status (Out, Doubt) → Minutes down → start rate. It outranks the start rate because a five-GW average is slow to notice a recent drop.
- **Where:** everywhere `MinutesChip` shows. In the planner: a clock badge on the pitch and in the add list, and a strip above the pitch naming the players with their recent minutes. The Players list still leaves it to the drawer.
- **Look:** amber, not red. Red means out or a hard fixture; about half of these players still play. No text row on pitch tokens, since it pushes fixtures out of line across a row.
- **Data:** `earlier_minutes` on the players payload holds the 4 GWs before `recent_minutes`. `start_rate` and `avg_minutes` still use the last 5 only.
- **Why:** replayed over GW7-16 of 2026/27, players owned by 2%+ who met the rule played 60+ minutes in about 47% of their next matches, against 88% for regulars who had not dropped. The cut-offs were picked on that same season.
- **Doubles:** only the GW's total minutes are stored, so full matches are inferred from starts and total, and counted as the newest, to avoid false alarms.
- **Limits:** the availability gap above applies, so a player just back from injury or a ban can carry the label. A mid-season transfer's old-club minutes are matched to his new club's fixtures.
