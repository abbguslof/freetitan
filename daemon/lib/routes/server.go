// Package server serves the dashboard and the JSON API, and keeps a cache of
// the TV's state. It deliberately knows nothing about MQTT or Home Assistant;
// main adapts the exported command methods to the HA bridge.
package routes

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"freetitan/assets"
	"freetitan/lib/caps"
	"freetitan/lib/catalog"
	"freetitan/lib/config"
	"freetitan/lib/jointspace"
	"freetitan/lib/telemetry"
	"freetitan/lib/titancat"
)

// Options configures New. Store and JS are required.
type Options struct {
	Store   *config.Store
	JS      *jointspace.Client
	Sampler *telemetry.Sampler
	Version string
	// Listen overrides config.listen when non-empty (the -listen flag).
	Listen string
	// MQTTStatus reports the HA bridge status for /api/state.
	MQTTStatus func() (enabled, connected bool, err string)
	// OnSettingsChanged is called after POST /api/settings saved the config.
	OnSettingsChanged func()
	// OnCommand is called after every TV command (HTTP or HA), so main can
	// republish the HA state.
	OnCommand func()
	// NetSync applies launcher.block_titanos (netblock.Sync).
	NetSync func(on bool) error
	// Catalog is the TitanOS app catalog behind /api/launcher/apps; may be nil.
	Catalog *titancat.Catalog
	// DashboardDir, when set, is served at "/" and "/launcher" instead of the
	// embedded Cactarium dashboard. FreeTitan uses this for its Home page so
	// the Home hook and a normal browser both show the local design. The
	// embedded Cactarium dashboard stays available at "/admin/" for pairing,
	// MQTT and the full remote/telemetry tabs.
	DashboardDir string
	// CustomUIDir is an optional owner-supplied UI directory. When it contains
	// index.html, its index replaces the built Home at "/" and "/launcher", and
	// any file it contains is served before a same-path file in DashboardDir.
	// Server routes (API, admin, hooks, uploads) keep their own handlers. On the
	// TV this is /swdl/freetitan/custom-ui, outside the image, so a rebuild
	// leaves it alone. Removing index.html restores the built Home.
	CustomUIDir string
	// AppCatalog is FreeTitan's app catalog served at /api/catalog. Nil is an
	// empty catalog.
	AppCatalog *catalog.Catalog
	// Caps is the capability contract served at /api/caps.
	Caps caps.Caps
	// HomeKitStatus reports the HAP bridge for /api/settings; nil is "off".
	HomeKitStatus func() (running, paired bool, err string)
	// TextInjector types on the TV without the TitanOS cloud UI (uinput).
	// Nil falls back to JointSpace's /6/input/text.
	TextInjector TextInjector
	WebLauncher  WebLauncher
	// AllowLoopback trusts the TV's own browser over 127.0.0.1/::1, so the
	// Home-hook iframe is signed in even when setup was finished on a phone.
	AllowLoopback bool
}

// TextInjector is the small surface the server needs from a virtual keyboard.
type TextInjector interface {
	Type(string) error
}

type WebLauncher interface {
	Open(string) error
}

type Server struct {
	store      *config.Store
	js         *jointspace.Client
	sampler    *telemetry.Sampler
	version    string
	listen     string
	mqttStatus func() (bool, bool, string)
	onSettings func()
	onCommand  func()

	cache   cache
	pollMu  sync.Mutex
	refresh chan struct{}

	mu      sync.Mutex // guards pending and ambilight static caches
	pending *pendingPair
	styles  map[string]any
	topo    map[string]any

	diag diagRing

	// launcher extras (launcher_*.go); the zero values are production defaults
	phi        phiBridge
	phiInfo    phiInfoCache
	wx         weatherCache
	weatherURL string
	now        func() time.Time
	iconRoots  []string
	iconBases  []string
	reboot     func() error
	dbg        debugQueue
	netSync    func(on bool) error // applies launcher.block_titanos; nil in tests
	catalog    *titancat.Catalog
	wall       wallState
	wallBase   string                                                      // overrides the wallpaper sets' URL; tests only
	wallSets   map[string]wallSet                                          // overrides the pinned sets; tests only
	wallClient *http.Client                                                // nil = http.DefaultClient
	iconGet    func(ctx context.Context, u string) ([]byte, string, error) // titan-icon download; nil = HTTPS
	dashboard  string
	customUI   string

	// FreeTitan domain: the app catalog and the capability contract.
	appCatalog    *catalog.Catalog
	capabilities  caps.Caps
	homeKitStatus func() (running, paired bool, err string)
	injector      TextInjector
	webLauncher   WebLauncher
	allowLoopback bool
}

func New(o Options) *Server {
	appCatalog := o.AppCatalog
	if appCatalog == nil {
		appCatalog = &catalog.Catalog{}
	}
	capabilities := o.Caps
	if capabilities.Flags == nil {
		capabilities.Flags = map[string]bool{}
	}
	return &Server{
		store: o.Store, js: o.JS, sampler: o.Sampler, version: o.Version,
		listen: o.Listen, mqttStatus: o.MQTTStatus, onSettings: o.OnSettingsChanged, onCommand: o.OnCommand,
		refresh: make(chan struct{}, 1), netSync: o.NetSync, catalog: o.Catalog,
		dashboard: o.DashboardDir, customUI: o.CustomUIDir, appCatalog: appCatalog, capabilities: capabilities,
		homeKitStatus: o.HomeKitStatus, injector: o.TextInjector, webLauncher: o.WebLauncher,
		allowLoopback: o.AllowLoopback,
	}
}

// customIndex returns the path to the owner-supplied custom Home, or "".
func (s *Server) customIndex() string {
	if s.customUI == "" {
		return ""
	}
	index := filepath.Join(s.customUI, "index.html")
	if st, err := os.Stat(index); err == nil && st.Mode().IsRegular() {
		return index
	}
	return ""
}

// hasCustomPath reports whether the custom UI directory contains urlPath.
// http.Dir.Open cleans the path and rejects traversal outside the directory.
func (s *Server) hasCustomPath(urlPath string) bool {
	if s.customIndex() == "" {
		return false
	}
	f, err := http.Dir(s.customUI).Open(urlPath)
	if err != nil {
		return false
	}
	_ = f.Close()
	return true
}

// Handler returns the full HTTP handler (static files + API).
func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	if s.dashboard != "" {
		// FreeTitan: the built home is the visible Home. A custom UI index
		// with files in the owner's UI directory replaces it at "/" and
		// "/launcher", and its files win over same-path files in the built
		// dashboard. The Cactarium dashboard keeps its own /admin/ surface.
		index := filepath.Join(s.dashboard, "index.html")
		builtFS := noCache(http.FileServer(http.Dir(s.dashboard)))
		customFS := noCache(http.FileServer(http.Dir(s.customUI)))
		serveHome := func(w http.ResponseWriter, r *http.Request) {
			if s.needsSetup() {
				http.Redirect(w, r, "/setup/", http.StatusFound)
				return
			}
			w.Header().Set("Cache-Control", "no-store")
			if r.URL.Query().Get("default") != "1" {
				if custom := s.customIndex(); custom != "" {
					http.ServeFile(w, r, custom)
					return
				}
			}
			http.ServeFile(w, r, index)
		}
		mux.HandleFunc("GET /{$}", serveHome)
		mux.HandleFunc("GET /launcher", serveHome)
		mux.Handle("GET /", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if s.hasCustomPath(r.URL.Path) {
				customFS.ServeHTTP(w, r)
				return
			}
			builtFS.ServeHTTP(w, r)
		}))
	} else {
		mux.Handle("GET /", noCache(http.FileServerFS(assets.FS)))
		mux.Handle("GET /{$}", noCache(serveEmbedded("ui.html", "text/html; charset=utf-8")))
		mux.HandleFunc("GET /launcher", serveEmbedded("launcher/index.html", "text/html; charset=utf-8"))
	}
	// The full Cactarium dashboard, for pairing, MQTT and the settings tabs.
	// Its page uses absolute /ui/ and /api/ paths, so the embedded UI assets
	// stay at the server root.
	mux.HandleFunc("GET /admin", func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, "/admin/", http.StatusFound)
	})
	mux.HandleFunc("GET /admin/{$}", serveEmbedded("ui.html", "text/html; charset=utf-8"))
	mux.Handle("GET /ui/", noCache(http.FileServerFS(assets.FS)))
	mux.Handle("GET /fonts/", noCache(http.FileServerFS(assets.FS)))

	mux.HandleFunc("POST /api/home/diag", s.handleHomeDiagPost)

	// Home-button hook: no token (see launcher.go).
	mux.HandleFunc("GET /phi-hook.js", serveEmbedded("phi-hook.js", "application/javascript; charset=utf-8"))
	// Helper for owner-supplied custom UIs: handshake, parent events, and API auth.
	mux.HandleFunc("GET /custom-ui.js", serveEmbedded("custom-ui.js", "application/javascript; charset=utf-8"))
	// The TV app behind the launcher's Cactarium tile: the page carries the access
	// token, so it is served to the TV itself only (tvapp.go).
	mux.HandleFunc("GET /tvapp", s.handleTVAppPage)
	mux.HandleFunc("GET /api/tvapp", s.handleTVApp)
	mux.HandleFunc("GET /api/launcher/enabled", s.handleLauncherEnabled)
	mux.HandleFunc("GET /launcher/icon", s.handleLauncherIcon)
	mux.HandleFunc("GET /api/launcher/apps", s.handleLauncherApps)
	mux.HandleFunc("GET /launcher/titan-icon", s.handleTitanIcon)
	mux.HandleFunc("GET /api/launcher/weather", s.handleWeather)
	mux.HandleFunc("GET /api/launcher/background", s.handleLauncherBackground)
	mux.HandleFunc("GET /launcher/wallpaper", s.handleLauncherWallpaper)
	mux.HandleFunc("GET /backgrounds/", s.handleBackgroundImage)
	// The hook's side of the PHI bridge: loopback only (see phi_bridge.go).
	mux.HandleFunc("GET /api/tv/phi/next", s.handlePhiNext)
	mux.HandleFunc("POST /api/tv/phi/result", s.handlePhiResult)
	mux.HandleFunc("GET /api/launcher/debug", s.handleDebugGet)
	mux.HandleFunc("POST /api/launcher/debug", s.handleDebugPost)

	api := func(pattern string, h http.HandlerFunc) {
		mux.Handle(pattern, s.authed(h))
	}
	api("GET /api/state", s.handleState)
	api("GET /api/stats", func(w http.ResponseWriter, r *http.Request) {
		var st telemetry.Stats
		if s.sampler != nil {
			st = s.sampler.Snapshot()
		}
		writeJSON(w, 200, st)
	})
	api("GET /api/processes", s.handleProcesses)
	api("GET /api/cpu", s.handleCPUProcesses)
	api("POST /api/key", s.handleKey)
	api("POST /api/text", s.handleText)
	api("POST /api/launch", s.handleLaunch)
	api("POST /api/source", s.handleSource)
	api("POST /api/volume", s.handleVolume)
	api("POST /api/power", s.handlePower)
	api("GET /api/ambilight", s.handleAmbilight)
	api("GET /api/ambilight/live", s.handleAmbilightLive)
	api("POST /api/ambilight", s.handleAmbilightSet)
	api("POST /api/pair/start", s.handlePairStart)
	api("POST /api/pair/finish", s.handlePairFinish)
	api("POST /api/pair/forget", s.handlePairForget)
	api("GET /api/settings", s.handleSettingsGet)
	api("POST /api/settings", s.handleSettingsSet)
	api("POST /api/home/reset", s.handleHomeReset)
	api("POST /api/home/default", s.handleHomeShowDefault)
	api("POST /api/setup/claim", s.handleClaim)
	api("GET /api/setup/home-hook", s.handleHomeHookStatus)
	api("POST /api/setup/home-hook", s.handleHomeHook)
	api("GET /api/catalog", s.handleAppCatalog)
	api("GET /api/caps", s.handleCaps)
	api("GET /api/home/diag", s.handleHomeDiagGet)
	api("POST /api/tv/phi", s.handlePhiCall)
	api("POST /api/tv/reboot", s.handleTVReboot)
	api("GET /api/titan/catalog", s.handleTitanCatalog)
	api("GET /api/launcher/wallpapers", s.handleWallpapersGet)
	api("POST /api/launcher/wallpapers/upload", s.handleWallpaperUpload)
	api("POST /api/launcher/wallpapers/remove", s.handleWallpaperRemove)
	api("POST /api/launcher/wallpapers/set", s.handleWallpaperSet)
	api("GET /api/backgrounds", s.handleBackgroundsGet)
	api("POST /api/backgrounds", s.handleBackgroundUpload)
	api("POST /api/backgrounds/remove", s.handleBackgroundRemove)
	return withCORS(mux)
}

// Run starts the TV poller and serves HTTP until ctx is cancelled.
func (s *Server) Run(ctx context.Context) error {
	addr := s.listen
	if addr == "" {
		addr = s.store.Get().Listen
	}
	hs := &http.Server{Addr: addr, Handler: s.Handler(), ReadHeaderTimeout: 10 * time.Second}
	s.removeLegacyRecent()
	go s.pollLoop(ctx)
	go s.phiInfoLoop(ctx)
	errc := make(chan error, 1)
	go func() { errc <- hs.ListenAndServe() }()
	select {
	case err := <-errc:
		return err
	case <-ctx.Done():
		sctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
		defer cancel()
		_ = hs.Shutdown(sctx)
		return nil
	}
}

// needsSetup reports whether first-run should take over before the dashboard.
// It needs an un-onboarded profile *and* a built setup page, so a missing or
// skipped wizard never leaves the TV with a dead Home.
func (s *Server) needsSetup() bool {
	if s.store == nil || s.dashboard == "" {
		return false
	}
	if s.store.Get().Profile.Onboarded {
		return false
	}
	_, err := os.Stat(filepath.Join(s.dashboard, "setup", "index.html"))
	return err == nil
}

func noCache(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		h.ServeHTTP(w, r)
	})
}

// withCORS lets a page loaded from the TV's own file:// UI (Origin "null") and
// loopback pages read the API. The FreeTitan Home page is normally served by
// this server, so it needs nothing; the allowance keeps the offline-launcher
// fallback working and never opens the API to a non-loopback web origin.
func withCORS(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if origin := r.Header.Get("Origin"); allowedOrigin(origin) {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, X-Cactarium-Token")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		}
		if r.Method == http.MethodOptions {
			if allowedOrigin(r.Header.Get("Origin")) {
				w.WriteHeader(http.StatusNoContent)
				return
			}
			http.Error(w, "origin not allowed", http.StatusForbidden)
			return
		}
		if isWrite(r.Method) && guardedWrite(r.URL.Path) {
			origin := r.Header.Get("Origin")
			if origin != "" && !sameOrigin(r, origin) && !allowedOrigin(origin) {
				writeErr(w, http.StatusForbidden, "cross-origin write refused")
				return
			}
			if requiresJSON(r.URL.Path) &&
				!strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
				writeErr(w, http.StatusUnsupportedMediaType, "application/json required")
				return
			}
		}
		h.ServeHTTP(w, r)
	})
}

func isWrite(method string) bool {
	switch method {
	case http.MethodGet, http.MethodHead, http.MethodOptions:
		return false
	}
	return true
}

// guardedWrite excludes the routes that legitimately take a non-JSON body or
// no body: the hook's text/plain diagnostics and PHI result, the debug channel
// (loopback plus secret), the rebroadcast, and the JPEG wallpaper upload.
func guardedWrite(path string) bool {
	switch path {
	case "/api/tv/phi/result", "/api/launcher/debug":
		return false
	}
	return true
}

func requiresJSON(path string) bool {
	return path != "/api/home/diag" && path != "/api/tv/reboot" &&
		path != "/api/pair/forget" && path != "/api/launcher/wallpapers/upload" &&
		path != "/api/backgrounds"
}

func sameOrigin(r *http.Request, origin string) bool {
	u, err := url.Parse(origin)
	if err != nil {
		return false
	}
	scheme := "http"
	if r.TLS != nil {
		scheme = "https"
	}
	return u.Scheme == scheme && u.Host == r.Host
}

func allowedOrigin(origin string) bool {
	if origin == "" {
		return false
	}
	if origin == "null" { // file:// page, as the TV's own UI loads
		return true
	}
	u, err := url.Parse(origin)
	if err != nil {
		return false
	}
	switch u.Hostname() {
	case "localhost", "127.0.0.1", "::1":
		return true
	}
	return false
}

// isLoopback reports whether the request came from this TV.
func isLoopback(r *http.Request) bool {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		host = r.RemoteAddr
	}
	ip := net.ParseIP(host)
	return ip != nil && ip.IsLoopback()
}

// authed enforces config.token on API routes. Hashing first makes the
// constant-time compare independent of the token length.
func (s *Server) authed(h http.HandlerFunc) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if s.allowLoopback && isLoopback(r) {
			h(w, r)
			return
		}
		if tok := s.store.Get().Token; tok != "" {
			got := r.Header.Get("X-Cactarium-Token")
			if got == "" {
				got = r.URL.Query().Get("token")
			}
			if got == "" {
				if c, err := r.Cookie(sessionCookie); err == nil {
					got = c.Value
				}
			}
			a, b := sha256.Sum256([]byte(got)), sha256.Sum256([]byte(tok))
			if subtle.ConstantTimeCompare(a[:], b[:]) != 1 {
				writeErr(w, http.StatusUnauthorized, "invalid or missing token")
				return
			}
		}
		h(w, r)
	})
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func writeErr(w http.ResponseWriter, code int, msg string) {
	writeJSON(w, code, map[string]string{"error": msg})
}

// fail maps an error to a status: validation 400, unpaired 409, else 502.
func fail(w http.ResponseWriter, err error) {
	var br badRequest
	switch {
	case errors.As(err, &br):
		writeErr(w, http.StatusBadRequest, err.Error())
	case errors.Is(err, errNotPaired):
		writeErr(w, http.StatusConflict, err.Error())
	default:
		writeErr(w, http.StatusBadGateway, err.Error())
	}
}

// decode reads a small JSON body; an empty body leaves v untouched.
func decode(w http.ResponseWriter, r *http.Request, v any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 64<<10)
	if err := json.NewDecoder(r.Body).Decode(v); err != nil && !errors.Is(err, io.EOF) {
		writeErr(w, http.StatusBadRequest, "invalid JSON body")
		return false
	}
	return true
}
