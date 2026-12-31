package fotmob

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

const (
	pitchAPIBase = "https://api.pitchapi.dev"
	// Opaque but documented as stable. Several leagues are named "Premier League",
	// so pin England's id rather than search by name.
	pitchAPIPremierLeague = "l_4WFCIZ"
	pitchAPIMatchPrefix   = "m_"
	pitchAPICacheKey      = "pitchapi:match:"
)

// PitchAPIClient reads pitchapi.dev, the alternative provider for when FotMob
// refuses automated requests (docs/decisions/007).
type PitchAPIClient struct {
	baseURL  string
	key      string
	cacheTTL time.Duration
	cache    Cache
	http     *http.Client
}

func NewPitchAPIClient(key string, cacheTTL time.Duration, cache Cache) *PitchAPIClient {
	return &PitchAPIClient{baseURL: pitchAPIBase, key: key, cacheTTL: cacheTTL, cache: cache, http: &http.Client{Timeout: 30 * time.Second}}
}

type pitchMatches struct {
	League struct {
		Season string `json:"season"`
	} `json:"league"`
	Matches []struct {
		ID      string    `json:"id"`
		TimeUTC time.Time `json:"time_utc"`
		Status  string    `json:"status"`
		Home    team      `json:"home_team"`
		Away    team      `json:"away_team"`
	} `json:"matches"`
}

type pitchShots struct {
	Periods []struct {
		Shots []struct {
			ID     flexID `json:"id"`
			Player struct {
				ID   flexID `json:"id"`
				Name string `json:"name"`
			} `json:"player"`
			TeamID    flexID  `json:"team_id"`
			X         float64 `json:"x"`
			Y         float64 `json:"y"`
			XG        float64 `json:"expected_goals"`
			EventType string  `json:"event_type"`
			Situation string  `json:"situation"`
			ShotType  string  `json:"shot_type"`
			Minute    int     `json:"minute"`
			IsOwnGoal bool    `json:"is_own_goal"`
		} `json:"shots"`
	} `json:"periods"`
}

func (c *PitchAPIClient) Name() string { return ProviderPitchAPI }

func (c *PitchAPIClient) Owns(matchID string) bool {
	return strings.HasPrefix(matchID, pitchAPIMatchPrefix)
}

func (c *PitchAPIClient) FinishedMatches(ctx context.Context, season string) ([]matchRef, error) {
	label, err := seasonLabel(season)
	if err != nil {
		return nil, err
	}
	var p pitchMatches
	if err := c.get(ctx, "/v1/leagues/"+pitchAPIPremierLeague+"/matches?season="+url.QueryEscape(label), &p); err != nil {
		return nil, fmt.Errorf("league matches: %w", err)
	}
	// Omitting or misreading season falls back to the current one, which would
	// silently store another season's matches under ours.
	if p.League.Season != label {
		return nil, fmt.Errorf("league matches: got season %q, want %q", p.League.Season, label)
	}
	var refs []matchRef
	for _, m := range p.Matches {
		if m.Status == "finished" { // settled results only (docs/decisions/002)
			refs = append(refs, matchRef{ID: m.ID, Date: m.TimeUTC, Home: m.Home, Away: m.Away})
		}
	}
	return refs, nil
}

func (c *PitchAPIClient) Match(ctx context.Context, ref matchRef) (matchData, error) {
	if m, ok := cachedMatch(ctx, c.cache, pitchAPICacheKey+ref.ID); ok {
		return m, nil
	}
	var p pitchShots
	if err := c.get(ctx, "/v1/matches/"+url.PathEscape(ref.ID)+"/shots", &p); err != nil {
		return matchData{}, fmt.Errorf("shots %s: %w", ref.ID, err)
	}
	m := matchData{Date: ref.Date, Home: ref.Home, Away: ref.Away}
	for _, period := range p.Periods {
		for _, s := range period.Shots {
			// Parse treats "not away" as home, so an unknown team must not get through.
			if s.TeamID != ref.Home.ID && s.TeamID != ref.Away.ID {
				return matchData{}, fmt.Errorf("shots %s: unknown team %q", ref.ID, s.TeamID)
			}
			m.Shots = append(m.Shots, shot{
				ID: s.ID, EventType: s.EventType, TeamID: s.TeamID, PlayerID: s.Player.ID, Name: s.Player.Name,
				X: s.X, Y: s.Y, Min: s.Minute, XG: s.XG, ShotType: s.ShotType, Situation: s.Situation, IsOwnGoal: s.IsOwnGoal,
			})
		}
	}
	if len(m.Shots) == 0 {
		return matchData{}, fmt.Errorf("match %s: %w", ref.ID, errNoShots)
	}
	cacheMatch(ctx, c.cache, pitchAPICacheKey+ref.ID, m, c.cacheTTL)
	return m, nil
}

// get decodes the `data` half of PitchAPI's envelope into out.
func (c *PitchAPIClient) get(ctx context.Context, path string, out any) error {
	if c.key == "" {
		return errors.New("PITCHAPI_KEY is not set")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.baseURL+path, nil)
	if err != nil {
		return err
	}
	req.Header.Set("X-API-KEY", c.key)
	req.Header.Set("Accept", "application/json")
	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return err
	}
	var env struct {
		Data  json.RawMessage `json:"data"`
		Error struct {
			Code string `json:"code"`
		} `json:"error"`
	}
	decodeErr := json.Unmarshal(body, &env)
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("status %d %s", resp.StatusCode, env.Error.Code)
	}
	if decodeErr != nil {
		return fmt.Errorf("decode: %w", decodeErr)
	}
	if err := json.Unmarshal(env.Data, out); err != nil {
		return fmt.Errorf("decode data: %w", err)
	}
	return nil
}
