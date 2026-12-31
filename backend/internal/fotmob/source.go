package fotmob

import (
	"context"
	"errors"
	"fmt"
	"time"
)

// Provider names, as used by `fotmob.provider` / FM_PROVIDER.
const (
	ProviderFotMob   = "fotmob"
	ProviderPitchAPI = "pitchapi"
)

// errNoShots means the match has no shot data published yet. It is an ordinary
// wait, not a provider failure: the match stays unprocessed and is retried.
var errNoShots = errors.New("no shot data yet")

// matchRef identifies a finished match. FotMob only needs the ID; PitchAPI's shots
// carry team ids alone, so names and date come from its match list.
type matchRef struct {
	ID   string
	Date time.Time
	Home team
	Away team
}

// Source is where match shots come from. Both providers use metres on 105x68
// attacking x=105 and the same `situation` values, so Parse is shared.
type Source interface {
	Name() string
	FinishedMatches(ctx context.Context, season string) ([]matchRef, error)
	Match(ctx context.Context, ref matchRef) (matchData, error)
	// Owns reports whether a stored match id came from this provider. Both share
	// the sp2_*/sz2_* tables but give the same match different ids, so mixing them
	// in one board would count every shot twice.
	Owns(matchID string) bool
}

// NewSource builds the configured provider.
func NewSource(provider, pitchAPIKey string, cacheTTL time.Duration, cache Cache) (Source, error) {
	switch provider {
	case ProviderFotMob:
		return NewClient(cacheTTL, cache), nil
	case ProviderPitchAPI:
		return NewPitchAPIClient(pitchAPIKey, cacheTTL, cache), nil
	}
	return nil, fmt.Errorf("unknown fotmob provider %q (want %q or %q)", provider, ProviderFotMob, ProviderPitchAPI)
}
