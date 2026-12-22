package routes

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"freetitan/lib/config"
	"freetitan/lib/jointspace"
)

func TestHomeResetRestoresDefaultsAndMovesCustomUI(t *testing.T) {
	dashboard := t.TempDir()
	if err := os.WriteFile(filepath.Join(dashboard, "index.html"), []byte("built-home"), 0o644); err != nil {
		t.Fatal(err)
	}
	custom := filepath.Join(t.TempDir(), "custom-ui")
	if err := os.MkdirAll(custom, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(custom, "index.html"), []byte("custom-home"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(custom, "app.js"), []byte("// custom"), 0o644); err != nil {
		t.Fatal(err)
	}

	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	if err := store.Update(func(c *config.Config) {
		c.Name = "Living Room"
		c.Profile.Onboarded = true
		c.Profile.Hostname = "living-room"
		c.Profile.Accent = "#ff6b6b"
		c.Profile.Audio = "hdmi"
		c.Profile.Apps = []string{"netflix", "youtube"}
		c.Profile.TimeFormat = "12h"
		c.Profile.DateFormat = "iso"
		c.Profile.Background = config.ProfileBackground{Mode: "order", Pictures: []string{strings.Repeat("a", 32)}, Interval: 15}
		lat, lon := 52.37, 4.9
		c.Launcher.Weather = config.Weather{Latitude: &lat, Longitude: &lon}
		c.Launcher.BlockTitanOS = true
	}); err != nil {
		t.Fatal(err)
	}
	srv := New(Options{
		Store:         store,
		JS:            jointspace.New("127.0.0.1", "", ""),
		Version:       "test",
		DashboardDir:  dashboard,
		CustomUIDir:   custom,
		AllowLoopback: true,
	})
	h := srv.Handler()

	if code, body := serve(h, "GET", "/"); code != http.StatusOK || body != "custom-home" {
		t.Fatalf("before reset: code=%d body=%q", code, body)
	}
	req := httptest.NewRequest(http.MethodPost, "/api/home/reset", strings.NewReader("{}"))
	req.RemoteAddr = "127.0.0.1:1234"
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("reset: code=%d body=%s", rec.Code, rec.Body.String())
	}
	body := rec.Body.String()
	if !strings.Contains(body, `"ok":true`) || !strings.Contains(body, `"custom_ui_removed":"custom-ui.removed-`) {
		t.Fatalf("reset body: %s", body)
	}

	if _, err := os.Stat(custom); !os.IsNotExist(err) {
		t.Fatalf("custom UI dir still at original path: %v", err)
	}
	matches, err := filepath.Glob(custom + ".removed-*")
	if err != nil || len(matches) != 1 {
		t.Fatalf("custom UI backup missing: %v %v", matches, err)
	}
	if b, err := os.ReadFile(filepath.Join(matches[0], "index.html")); err != nil || string(b) != "custom-home" {
		t.Fatalf("custom UI backup content: %q %v", b, err)
	}
	if code, body := serve(h, "GET", "/"); code != http.StatusOK || body != "built-home" {
		t.Fatalf("after reset: code=%d body=%q", code, body)
	}

	c := store.Get()
	if c.Profile.Accent != config.DefaultProfile().Accent || c.Profile.TimeFormat != "24h" || c.Profile.DateFormat != "long" {
		t.Fatalf("profile appearance not reset: %+v", c.Profile)
	}
	if len(c.Profile.Apps) != 0 || c.Profile.Background.Mode != "builtin" || c.Profile.Background.Interval != 300 {
		t.Fatalf("home layout not reset: %+v", c.Profile)
	}
	if c.Launcher.Weather.Set() {
		t.Fatalf("weather not cleared: %+v", c.Launcher.Weather)
	}
	if c.Name != "Living Room" || c.Profile.Hostname != "living-room" || c.Profile.Audio != "hdmi" || !c.Profile.Onboarded || !c.Launcher.BlockTitanOS {
		t.Fatalf("unrelated settings changed: name=%q profile=%+v block=%v", c.Name, c.Profile, c.Launcher.BlockTitanOS)
	}
}

func TestHomeShowDefaultThroughPhi(t *testing.T) {
	srv, api, _ := setup(t, "s3cret", true)
	done := make(chan struct{})
	go func() {
		defer close(done)
		hookOnce(t, srv.Handler(), func(j map[string]any) string {
			if j["method"] != "show-default-home" {
				t.Errorf("method %v", j["method"])
			}
			return `{"id":` + itoa(int(j["id"].(float64))) + `,"ok":true,"result":{"shown":true}}`
		})
	}()
	code, body := call(t, "POST", api.URL+"/api/home/default", `{}`, "s3cret")
	if code != http.StatusOK || body["ok"] != true {
		t.Fatalf("default: %d %v", code, body)
	}
	<-done
}

func TestHomeResetWithoutCustomUI(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	if err := store.Update(func(c *config.Config) { c.Profile.Apps = []string{"netflix"} }); err != nil {
		t.Fatal(err)
	}
	srv := New(Options{
		Store:         store,
		JS:            jointspace.New("127.0.0.1", "", ""),
		Version:       "test",
		AllowLoopback: true,
	})
	req := httptest.NewRequest(http.MethodPost, "/api/home/reset", strings.NewReader("{}"))
	req.RemoteAddr = "127.0.0.1:1234"
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	srv.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `"custom_ui_removed":""`) {
		t.Fatalf("reset: code=%d body=%s", rec.Code, rec.Body.String())
	}
	if len(store.Get().Profile.Apps) != 0 {
		t.Fatalf("apps not reset: %v", store.Get().Profile.Apps)
	}
}

func serve(h http.Handler, method, path string) (int, string) {
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(method, path, nil))
	return rec.Code, rec.Body.String()
}
