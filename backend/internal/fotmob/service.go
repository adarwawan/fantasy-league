package fotmob

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"slices"
	"time"

	"fantasy-league/internal/setpiece"
	"fantasy-league/internal/shotzone"
)

// Config holds the tunables for the FotMob module (FM_* env / yaml `fotmob:`).
type Config struct {
	Enabled         bool
	Season          string // starting year, e.g. "2026"
	SPWindowMatches int
	SZWindowMatches int
	RecencyHalfLife time.Duration
	// RequestDelay spaces match fetches; FotMob is unofficial, so stay polite.
	RequestDelay time.Duration
}

// Service runs one sync: finished matches -> fetch new -> parse -> store ->
// recompute both boards. Each match is fetched once for both features.
type Service struct {
	cfg    Config
	source Source
	sp     *setpiece.Store // NewStoreV2
	sz     *shotzone.Store // NewStoreV2
}

func NewService(cfg Config, source Source, sp *setpiece.Store, sz *shotzone.Store) *Service {
	return &Service{cfg: cfg, source: source, sp: sp, sz: sz}
}

func (s *Service) Sync(ctx context.Context) error {
	if !s.cfg.Enabled {
		slog.Debug("fotmob sync disabled")
		return nil
	}
	season := s.cfg.Season
	slog.Info("fotmob sync start", "provider", s.source.Name(), "season", season)

	refs, err := s.source.FinishedMatches(ctx, season)
	if err != nil {
		return fmt.Errorf("FinishedMatches: %w", err)
	}
	// Every processed match has open-play shots, so sz2_events is the marker.
	// Set-piece events are written first: if the sz write fails the match is
	// retried and the idempotent upsert makes the repeat harmless.
	existing, err := s.sz.ExistingMatchIDs(ctx, season)
	if err != nil {
		return fmt.Errorf("ExistingMatchIDs: %w", err)
	}

	var known, fetched, pending, failed int
	for _, ref := range refs {
		id := ref.ID
		if existing[id] {
			known++
			continue
		}
		if ctx.Err() != nil {
			return ctx.Err()
		}
		m, err := s.source.Match(ctx, ref)
		if errors.Is(err, errNoShots) {
			slog.Info("fotmob: shot data not published yet", "match", id)
			pending++
			continue
		}
		if err != nil {
			slog.Warn("fotmob: fetch match failed", "match", id, "err", err)
			failed++
			continue
		}
		spEvents, szEvents := Parse(id, season, m)
		if err := s.sp.UpsertEvents(ctx, spEvents); err != nil {
			slog.Warn("fotmob: upsert setpiece events failed", "match", id, "err", err)
			failed++
			continue
		}
		if err := s.sz.UpsertEvents(ctx, szEvents); err != nil {
			slog.Warn("fotmob: upsert shotzone events failed", "match", id, "err", err)
			failed++
			continue
		}
		fetched++
		time.Sleep(s.cfg.RequestDelay)
	}
	slog.Info("fotmob matches processed", "fetched", fetched, "pending", pending, "failed", failed, "known", known)
	if err := checkCoverage(len(refs), known, fetched, failed); err != nil {
		return err
	}

	szAll, err := s.sz.ReadEvents(ctx, season)
	if err != nil {
		return fmt.Errorf("ReadEvents shotzone: %w", err)
	}
	szAll = slices.DeleteFunc(szAll, func(e shotzone.Event) bool { return !s.source.Owns(e.MatchID) })
	if len(szAll) == 0 {
		slog.Warn("fotmob: no shot events, leaving boards intact", "season", season)
		return nil
	}
	spAll, err := s.sp.ReadEvents(ctx, season)
	if err != nil {
		return fmt.Errorf("ReadEvents setpiece: %w", err)
	}
	spAll = slices.DeleteFunc(spAll, func(e setpiece.Event) bool { return !s.source.Owns(e.MatchID) })
	if len(spAll) > 0 {
		board := setpiece.Aggregate(spAll, setpiece.AggregateConfig{
			WindowMatches: s.cfg.SPWindowMatches, RecencyHalfLife: s.cfg.RecencyHalfLife,
			// Real per-team match lists (every match has open-play shots for both
			// sides), so a match with no set-piece shots still counts toward the window.
			TeamMatches: shotzone.TeamWindows(szAll, s.cfg.SPWindowMatches),
		})
		if err := s.sp.ReplaceBoard(ctx, board); err != nil {
			return fmt.Errorf("ReplaceBoard: %w", err)
		}
	}

	if err := s.sz.ReplaceTakenBoard(ctx, shotzone.AggregateTaken(szAll, s.cfg.SZWindowMatches)); err != nil {
		return fmt.Errorf("ReplaceTakenBoard: %w", err)
	}
	if err := s.sz.ReplaceConcededBoard(ctx, shotzone.AggregateConceded(szAll, s.cfg.SZWindowMatches)); err != nil {
		return fmt.Errorf("ReplaceConcededBoard: %w", err)
	}
	slog.Info("fotmob sync complete", "setpiece_events", len(spAll), "shot_events", len(szAll))
	return nil
}

// checkCoverage decides whether a run may rebuild the boards. Rebuilding stamps
// updated_at, so a run that learned nothing because the provider refused it must
// fail instead: otherwise frozen data looks fresh to /health/sync and the UI. The
// 90% floor keeps a half-finished backfill (new season, or a provider switch) from
// replacing a full board with a partial one.
func checkCoverage(finished, known, fetched, failed int) error {
	if failed > 0 && fetched == 0 {
		return fmt.Errorf("all %d new matches failed, leaving boards intact", failed)
	}
	if failed > 0 && (known+fetched)*10 < finished*9 {
		return fmt.Errorf("only %d of %d finished matches stored, leaving boards intact", known+fetched, finished)
	}
	return nil
}
