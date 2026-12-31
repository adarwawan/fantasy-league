package config

import (
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
	"gopkg.in/yaml.v3"
)

type Config struct {
	DatabaseURL string
	RedisURL    string
	Port        string

	FPLSyncEnabled bool
	FPLSyncOnce    bool
	FPLLeagueID    int

	WCFSyncEnabled bool
	WCFAuthToken   string

	FormGWWindow int

	// PicksWorkers is the number of managers whose picks are fetched in
	// parallel during a sync.
	PicksWorkers int

	// SyncFreshnessMaxAge is how old a game's last successful sync may be
	// before GET /health/sync reports it unhealthy.
	SyncFreshnessMaxAge time.Duration

	// MustHave holds per-game must-have thresholds, keyed by game ID.
	MustHave map[string]MustHaveConfig
	// Watchlist holds per-game differential ownership bands, keyed by game ID.
	// Form and fixture rules come from the game's MustHave config.
	Watchlist map[string]WatchlistConfig

	OddsAPIKey     string
	OddsCacheTTL   time.Duration
	WCFOddsEnabled bool
	FPLOddsEnabled bool

	SyncEndpointSecret string
	CORSAllowedOrigins []string

	// Set-piece detector (isolated Understat module).
	SPEnabled         bool
	SPSeason          string
	SPWindowMatches   int
	SPRecencyHalfLife time.Duration
	SPSyncCron        string

	// Shot-zone detector (isolated Understat module, open-play companion to
	// the set-piece board).
	SZEnabled       bool
	SZSeason        string
	SZWindowMatches int
	SZSyncCron      string

	// FotMob v2 of the set-piece / shot-zone feeds (internal/fotmob).
	FMEnabled         bool
	FMProvider        string // "fotmob" | "pitchapi"
	PitchAPIKey       string // secret, env only
	FMServeV2         bool   // serve /api/setpiece and /api/shot-zones from v2
	FMSeason          string
	FMSPWindowMatches int
	FMSZWindowMatches int
	FMRecencyHalfLife time.Duration
	FMSyncCron        string
}

type coldConfig struct {
	Server struct {
		Port int `yaml:"port"`
	} `yaml:"server"`
	FPL struct {
		SyncEnabled bool            `yaml:"sync_enabled"`
		SyncOnce    bool            `yaml:"sync_once"`
		LeagueID    int             `yaml:"league_id"`
		OddsEnabled bool            `yaml:"odds_enabled"`
		MustHave    MustHaveConfig  `yaml:"must_have"`
		Watchlist   WatchlistConfig `yaml:"watchlist"`
	} `yaml:"fpl"`
	WCF struct {
		SyncEnabled bool            `yaml:"sync_enabled"`
		OddsEnabled bool            `yaml:"odds_enabled"`
		MustHave    MustHaveConfig  `yaml:"must_have"`
		Watchlist   WatchlistConfig `yaml:"watchlist"`
	} `yaml:"wcf"`
	Odds struct {
		CacheTTL string `yaml:"cache_ttl"`
	} `yaml:"odds"`
	Form struct {
		GWWindow int `yaml:"gw_window"`
	} `yaml:"form"`
	Sync struct {
		PicksWorkers    int    `yaml:"picks_workers"`
		FreshnessMaxAge string `yaml:"freshness_max_age"`
	} `yaml:"sync"`
	SetPiece struct {
		Enabled         bool   `yaml:"enabled"`
		Season          string `yaml:"season"`
		WindowMatches   int    `yaml:"window_matches"`
		RecencyHalfLife string `yaml:"recency_halflife"`
		SyncCron        string `yaml:"sync_cron"`
	} `yaml:"setpiece"`
	ShotZone struct {
		Enabled       bool   `yaml:"enabled"`
		Season        string `yaml:"season"`
		WindowMatches int    `yaml:"window_matches"`
		SyncCron      string `yaml:"sync_cron"`
	} `yaml:"shotzone"`
	FotMob struct {
		Provider        string `yaml:"provider"`
		Enabled         bool   `yaml:"enabled"`
		ServeV2         bool   `yaml:"serve_v2"`
		Season          string `yaml:"season"`
		SPWindowMatches int    `yaml:"setpiece_window_matches"`
		SZWindowMatches int    `yaml:"shotzone_window_matches"`
		RecencyHalfLife string `yaml:"recency_halflife"`
		SyncCron        string `yaml:"sync_cron"`
	} `yaml:"fotmob"`
}

// MustHaveConfig holds the thresholds for must-have player detection.
// Each game configures its own set under its yaml section.
type MustHaveConfig struct {
	FormWindow    int     `yaml:"form_window"`
	FormPointsMin int     `yaml:"form_points_min"`
	FormRatio     float64 `yaml:"form_ratio"`
	MaxNextFDR    int     `yaml:"max_next_fdr"`
	MinXG         float64 `yaml:"min_xg"`
	MinCSPct      float64 `yaml:"min_cs_pct"`
	TopGK         int     `yaml:"top_gk"`
	TopDEF        int     `yaml:"top_def"`
	TopMID        int     `yaml:"top_mid"`
	TopFWD        int     `yaml:"top_fwd"`
}

// WatchlistConfig is the global-ownership band (percent) for differential
// players: MinOwnership <= ownership < MaxOwnership.
type WatchlistConfig struct {
	MinOwnership float64 `yaml:"min_ownership"`
	MaxOwnership float64 `yaml:"max_ownership"`
}

func defaultWatchlist() WatchlistConfig {
	return WatchlistConfig{MinOwnership: 2, MaxOwnership: 10}
}

func defaultMustHave() MustHaveConfig {
	return MustHaveConfig{
		FormWindow:    5,
		FormPointsMin: 6,
		FormRatio:     0.5,
		MaxNextFDR:    3,
		MinXG:         2.0,
		MinCSPct:      50,
		TopGK:         4,
		TopDEF:        8,
		TopMID:        8,
		TopFWD:        5,
	}
}

func loadColdConfig() coldConfig {
	// defaults — used when config.yaml is missing or a field is absent
	cc := coldConfig{}
	cc.Server.Port = 8080
	cc.FPL.SyncEnabled = true
	cc.FPL.SyncOnce = true
	cc.FPL.LeagueID = 314
	cc.FPL.OddsEnabled = false
	cc.WCF.SyncEnabled = true
	cc.WCF.OddsEnabled = true
	cc.Odds.CacheTTL = "15m"
	cc.Form.GWWindow = 3
	cc.Sync.PicksWorkers = 10
	cc.Sync.FreshnessMaxAge = "26h"
	cc.SetPiece.Enabled = false
	cc.SetPiece.Season = "2026"
	cc.SetPiece.WindowMatches = 6
	cc.SetPiece.RecencyHalfLife = "1080h" // ~45 days
	cc.SetPiece.SyncCron = "0 6 * * *"
	cc.ShotZone.Enabled = false
	cc.ShotZone.Season = "2026"
	cc.ShotZone.WindowMatches = 6
	cc.ShotZone.SyncCron = "30 6 * * *"
	cc.FotMob.Enabled = false
	cc.FotMob.Provider = "fotmob"
	cc.FotMob.Season = "2026"
	cc.FotMob.SPWindowMatches = 6
	cc.FotMob.SZWindowMatches = 6
	cc.FotMob.RecencyHalfLife = "1080h"
	cc.FotMob.SyncCron = "45 6 * * *"
	cc.FPL.MustHave = defaultMustHave()
	cc.WCF.MustHave = defaultMustHave()
	cc.FPL.Watchlist = defaultWatchlist()
	cc.WCF.Watchlist = defaultWatchlist()

	path := os.Getenv("CONFIG_PATH")
	if path == "" {
		path = "config.yaml"
	}
	f, err := os.Open(path)
	if err != nil {
		return cc
	}
	defer f.Close()
	_ = yaml.NewDecoder(f).Decode(&cc)
	return cc
}

func Load() Config {
	_ = godotenv.Load()
	cc := loadColdConfig()

	port := strconv.Itoa(cc.Server.Port)
	if v := os.Getenv("PORT"); v != "" {
		port = v
	}

	oddsCacheTTL, _ := time.ParseDuration(cc.Odds.CacheTTL)
	if oddsCacheTTL == 0 {
		oddsCacheTTL = 15 * time.Minute
	}

	freshnessMaxAge := envDurationOr("SYNC_FRESHNESS_MAX_AGE", cc.Sync.FreshnessMaxAge, 26*time.Hour)

	return Config{
		DatabaseURL: os.Getenv("DATABASE_URL"),
		RedisURL:    os.Getenv("REDIS_URL"),
		Port:        port,

		FPLSyncEnabled: envBoolOr("FPL_SYNC_ENABLED", cc.FPL.SyncEnabled),
		FPLSyncOnce:    envBoolOr("FPL_SYNC_ONCE", cc.FPL.SyncOnce),
		FPLLeagueID:    envIntOr("FPL_LEAGUE_ID", cc.FPL.LeagueID),

		WCFSyncEnabled: envBoolOr("WCF_SYNC_ENABLED", cc.WCF.SyncEnabled),
		WCFAuthToken:   os.Getenv("WCF_AUTH_TOKEN"),

		FormGWWindow: envIntOr("FORM_GW_WINDOW", cc.Form.GWWindow),

		PicksWorkers:        envIntOr("PICKS_WORKERS", cc.Sync.PicksWorkers),
		SyncFreshnessMaxAge: freshnessMaxAge,

		MustHave: map[string]MustHaveConfig{
			"fpl": cc.FPL.MustHave,
			"wcf": cc.WCF.MustHave,
		},
		Watchlist: map[string]WatchlistConfig{
			"fpl": cc.FPL.Watchlist,
			"wcf": cc.WCF.Watchlist,
		},

		OddsAPIKey:     os.Getenv("ODDS_API_KEY"),
		OddsCacheTTL:   oddsCacheTTL,
		WCFOddsEnabled: envBoolOr("WCF_ODDS_ENABLED", cc.WCF.OddsEnabled),
		FPLOddsEnabled: envBoolOr("FPL_ODDS_ENABLED", cc.FPL.OddsEnabled),

		SyncEndpointSecret: os.Getenv("SYNC_ENDPOINT_SECRET"),
		CORSAllowedOrigins: corsOrigins(),

		SPEnabled:         envBoolOr("SP_ENABLED", cc.SetPiece.Enabled),
		SPSeason:          envStringOr("SP_SEASON", cc.SetPiece.Season),
		SPWindowMatches:   envIntOr("SP_WINDOW_MATCHES", cc.SetPiece.WindowMatches),
		SPRecencyHalfLife: envDurationOr("SP_RECENCY_HALFLIFE", cc.SetPiece.RecencyHalfLife, 1080*time.Hour),
		SPSyncCron:        envStringOr("SP_SYNC_CRON", cc.SetPiece.SyncCron),

		SZEnabled:       envBoolOr("SZ_ENABLED", cc.ShotZone.Enabled),
		SZSeason:        envStringOr("SZ_SEASON", cc.ShotZone.Season),
		SZWindowMatches: envIntOr("SZ_WINDOW_MATCHES", cc.ShotZone.WindowMatches),
		SZSyncCron:      envStringOr("SZ_SYNC_CRON", cc.ShotZone.SyncCron),

		FMEnabled:         envBoolOr("FM_ENABLED", cc.FotMob.Enabled),
		FMProvider:        envStringOr("FM_PROVIDER", cc.FotMob.Provider),
		PitchAPIKey:       os.Getenv("PITCHAPI_KEY"),
		FMServeV2:         envBoolOr("FM_SERVE_V2", cc.FotMob.ServeV2),
		FMSeason:          envStringOr("FM_SEASON", cc.FotMob.Season),
		FMSPWindowMatches: envIntOr("FM_SP_WINDOW_MATCHES", cc.FotMob.SPWindowMatches),
		FMSZWindowMatches: envIntOr("FM_SZ_WINDOW_MATCHES", cc.FotMob.SZWindowMatches),
		FMRecencyHalfLife: envDurationOr("FM_RECENCY_HALFLIFE", cc.FotMob.RecencyHalfLife, 1080*time.Hour),
		FMSyncCron:        envStringOr("FM_SYNC_CRON", cc.FotMob.SyncCron),
	}
}

func envStringOr(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

func envBoolOr(key string, def bool) bool {
	v := os.Getenv(key)
	if v == "" {
		return def
	}
	b, err := strconv.ParseBool(v)
	if err != nil {
		return def
	}
	return b
}

func envIntOr(key string, def int) int {
	v := os.Getenv(key)
	if v == "" {
		return def
	}
	i, err := strconv.Atoi(v)
	if err != nil {
		return def
	}
	return i
}

// envDurationOr resolves a duration from an env var, then a config string,
// falling back to def when neither is set or parseable.
func envDurationOr(key, cfgVal string, def time.Duration) time.Duration {
	if v := os.Getenv(key); v != "" {
		if d, err := time.ParseDuration(v); err == nil {
			return d
		}
	}
	if cfgVal != "" {
		if d, err := time.ParseDuration(cfgVal); err == nil {
			return d
		}
	}
	return def
}

func corsOrigins() []string {
	v := os.Getenv("CORS_ALLOWED_ORIGINS")
	if v != "" {
		return strings.Split(v, ",")
	}
	return []string{"http://localhost:5173"}
}
