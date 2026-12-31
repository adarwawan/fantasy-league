package fotmob

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
)

// Synthetic payloads in PitchAPI's documented shape.
func pitchServer(t *testing.T, season, shots string) *PitchAPIClient {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("X-API-KEY") != "k" {
			w.WriteHeader(http.StatusUnauthorized)
			w.Write([]byte(`{"error":{"code":"UNAUTHORIZED"}}`))
			return
		}
		if r.URL.Path == "/v1/leagues/"+pitchAPIPremierLeague+"/matches" {
			if got := r.URL.Query().Get("season"); got != "2026/2027" {
				t.Errorf("season = %q", got)
			}
			w.Write([]byte(`{"data":{"league":{"season":"` + season + `"},"matches":[
				{"id":"m_a","time_utc":"2026-12-30T20:15:00Z","status":"finished","home_team":{"id":"t_1","name":"Manchester United"},"away_team":{"id":"t_2","name":"Sunderland"}},
				{"id":"m_b","time_utc":"2026-12-30T20:15:00Z","status":"started","home_team":{"id":"t_3","name":"Fulham"},"away_team":{"id":"t_4","name":"Arsenal"}}]}}`))
			return
		}
		w.Write([]byte(`{"data":{"match_id":"m_a","periods":[` + shots + `]}}`))
	}))
	t.Cleanup(srv.Close)
	c := NewPitchAPIClient("k", 0, nil)
	c.baseURL = srv.URL
	return c
}

func TestPitchAPIMatch(t *testing.T) {
	c := pitchServer(t, "2026/2027", `
		{"period":"FirstHalf","shots":[{"id":"s_1","player":{"id":"p_1","name":"A"},"team_id":"t_2","x":100,"y":34,"expected_goals":0.4,"event_type":"Goal","situation":"RegularPlay","shot_type":"Header","minute":12}]},
		{"period":"SecondHalf","shots":[{"id":"s_2","player":{"id":"p_2","name":"B"},"team_id":"t_1","x":94,"y":34,"expected_goals":0.79,"event_type":"Miss","situation":"Penalty","minute":80}]}`)
	refs, err := c.FinishedMatches(context.Background(), "2026")
	if err != nil {
		t.Fatal(err)
	}
	if len(refs) != 1 || refs[0].ID != "m_a" {
		t.Fatalf("refs = %+v, want only the finished match", refs)
	}
	m, err := c.Match(context.Background(), refs[0])
	if err != nil {
		t.Fatal(err)
	}
	sp, sz := Parse("m_a", "2026", m)
	if len(sz) != 1 || sz[0].ShotID != "s_1" || sz[0].PlayerID != "p_1" || sz[0].TeamFor != "Sunderland" ||
		sz[0].TeamAgainst != "Man Utd" || !sz[0].IsGoal || sz[0].XG != 0.4 || sz[0].Minute != 12 ||
		sz[0].MatchDate.Format("2006-01-02") != "2026-12-30" {
		t.Errorf("open play: %+v", sz)
	}
	if len(sp) != 1 || sp[0].UnderstatTeam != "Man Utd" || sp[0].IsGoal {
		t.Errorf("penalty: %+v", sp)
	}
}

func TestPitchAPIErrors(t *testing.T) {
	ctx, ref := context.Background(), matchRef{ID: "m_a", Home: team{ID: "t_1"}, Away: team{ID: "t_2"}}

	if _, err := pitchServer(t, "2025/2026", "").FinishedMatches(ctx, "2026"); err == nil {
		t.Error("another season's matches must be rejected")
	}
	if _, err := pitchServer(t, "2026/2027", "").Match(ctx, ref); !errors.Is(err, errNoShots) {
		t.Errorf("no shots: err = %v, want errNoShots", err)
	}
	unknown := pitchServer(t, "2026/2027", `{"shots":[{"id":"s_1","team_id":"t_9","situation":"RegularPlay"}]}`)
	if _, err := unknown.Match(ctx, ref); err == nil {
		t.Error("a shot by neither team must be rejected")
	}
	bad := pitchServer(t, "2026/2027", "")
	bad.key = "wrong"
	if _, err := bad.Match(ctx, ref); err == nil || errors.Is(err, errNoShots) {
		t.Errorf("a refused request must be a failure, got %v", err)
	}
	if _, err := NewPitchAPIClient("", 0, nil).FinishedMatches(ctx, "2026"); err == nil {
		t.Error("missing key must fail")
	}
}

func TestOwnsSeparatesProviders(t *testing.T) {
	fm, pa := NewClient(0, nil), NewPitchAPIClient("k", 0, nil)
	if !fm.Owns("5795512") || fm.Owns("m_a") || pa.Owns("5795512") || !pa.Owns("m_a") {
		t.Error("each stored match must belong to exactly one provider")
	}
}

func TestCheckCoverage(t *testing.T) {
	cases := []struct {
		name                             string
		finished, known, fetched, failed int
		wantErr                          bool
	}{
		{"nothing new", 180, 180, 0, 0, false},
		{"new matches stored", 180, 170, 10, 0, false},
		{"one of ten fails", 180, 170, 9, 1, false},
		{"every new match refused", 180, 170, 0, 10, true},
		{"backfill cut short", 180, 0, 90, 90, true},
		{"shots not published yet", 180, 179, 0, 0, false},
	}
	for _, c := range cases {
		if err := checkCoverage(c.finished, c.known, c.fetched, c.failed); (err != nil) != c.wantErr {
			t.Errorf("%s: err = %v, wantErr %v", c.name, err, c.wantErr)
		}
	}
}
