# 007 — Switchable shot-data provider (FotMob / PitchAPI)

On 1-2 Dec 2026 FotMob put a bot check in front of `/api/data/*` (403 `TURNSTILE_SILENT`), which froze the set-piece and shot-zone boards. Understat has been down since early November.

**Decision**
- `fotmob.provider` (`FM_PROVIDER`) picks the source: `fotmob` or `pitchapi` (needs the `PITCHAPI_KEY` secret). FotMob stays in the code in case they grant access.
- Don't get past FotMob's check with a headless browser, a reused cookie or page scraping. It is a deliberate block.
- Both providers write to `sp2_*` / `sz2_*`. Match and player ids differ (`m_…` vs plain numbers), so each sync builds its boards only from its own provider's rows (`Source.Owns`). Without that filter every shot counts twice.
- A run where every new match fails, or a backfill below 90%, returns an error and leaves the boards alone. Rebuilding stamps `updated_at`, which would make frozen data look fresh to `/health/sync` and the stale-data notice.

**PitchAPI caveats**
- Terms (section 5) ban use in connection with betting or daily fantasy. We also show odds-derived numbers, so get this confirmed by them before production use.
- They don't disclose their source. Its fields match FotMob's exactly, so it may fail for the same reason.
- xG comes rounded to 2 decimals. Checked against 114 FotMob matches: goals identical, 2306 of 2331 shots paired, no left/right mirroring.
