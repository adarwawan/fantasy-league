# 005 — Shot zone rankings (open-play, Understat)

Shipped in #67, #70, #72. Open-play companion to the set-piece board.

**Spec**
- **Zones (box-first, 4 exclusive buckets):** `x < 0.83` is one bucket at any width (`outside`); `x >= 0.83` is split by `y` at 0.40 / 0.60 into `left` / `center` / `right`. These are backend keys; see *Zone naming* for what the UI calls them.
- **Filter:** keep `situation == "OpenPlay"` only. Exclude Penalty, SetPiece, DirectFreekick, FromCorner, and `result == "OwnGoal"`.
- **Window:** rolling last 6 matches, no season toggle (see 001).
- **UI:** single-team focused view. A team dropdown selects one team (~20 teams; never show all at once). The pitch diagram *is* the zone filter: it shows the selected team's shots/goals/xG per zone and clicking a zone filters the panel; an "Overall" chip resets. Do not add a separate tab row or revert to an all-teams grid. Default sort Shots, top 5 players.
- **Taken vs conceded:** top-level toggle. Taken = per-player leaderboard. Conceded = team aggregate only (Shots/Goals/xG/xG-per-shot/G−xG conceded) per zone, worst defense first, to spot a weak team to target. No fixture-list tie-in yet (deferred).

**Zone naming (UI)**
- The `x >= 0.83` strips are not "inside the box": `left`/`right` run out to the touchlines, so they include the ground beside the real penalty area (real box is about y 0.20-0.80, and 0.83 is slightly deeper than the true 16.5m line, about 0.843). The UI therefore labels by distance from goal: **Close left / Close center / Close right / Further out**, with the dashed line captioned "about 18m from the goal line". Do not call them flank or inside/outside box.
- **Mirrored:** backend `y < 0.40` (`left`) is the **attacker's right**. Evidence: a right winger (Madueke, Arsenal) leads the backend `left` zone. The pitch faces goal, so the UI draws `left` on the right, labelled "Close right", and `right` on the left. API, DB and `Zone` keys keep the backend names; the mapping lives in `ZONE_BOXES` (`frontend/src/components/shotzone/ZoneDiagram.tsx`) and `zoneLabel` (`ShotZonePage.tsx`). Based on one player: re-check with another known winger before relying on it elsewhere.
- **Conceded uses the same frame.** Conceded rows are the opponents' shots with the same zone, no flip (`parse.go`, `AggregateConceded`), so "Close right" conceded = the attackers' right = the **defending team's left side**. The UI says so in the conceded subtitle. Checked on all 20 teams: right-sided wingers/full-backs (Madueke, Amad, Estêvão, Kudus, Bogle) lead backend `left`; left-sided ones (Doku, Okafor, Anthony, Barnes) lead `right`.
- **Pitch shading follows xG** (relative to the highest-xG zone), not shot count: counts overweight low-value long shots. The big number in each zone stays the shot count.

**Implementation:** `backend/internal/shotzone/` with its own small client that shares the Redis key `setpiece:match:{id}`; migration `013_shot_zone` (`012` skipped); `SZ_*` config; routes `/api/shot-zones`; page `/:game/shot-zones`. Verified against live data: 50 matches, 1047 open-play events, 100 conceded rows (20 teams × 5 zones incl. overall).

**Bugs found (still relevant)**
- chi `URLParam` returns the percent-encoded segment when a path mixes escaped/unescaped characters (`Nott'm Forest`). Shotzone decodes with `url.PathUnescape`. **Unfixed in `/api/setpiece/teams/{understat_team}`** — open follow-up.
- Local Postgres can lose its host port if another container grabs 5432; use 5433 (see root `CLAUDE.md`).

**Data reality, not a bug:** the Understat 2026 team set includes a few non-PL teams (Coventry, Hull, Ipswich), shared with `sp_events` (23 distinct teams, not 20).
