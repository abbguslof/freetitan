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

// FreeTitan serves its Cinema page at / and /launcher, and keeps the Cactarium
// dashboard at /admin/ for pairing and MQTT. The embedded dashboard must stay
// the default when no directory is given.
func TestDashboardDir(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("cinema-page"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "common.js"), []byte("// cinema"), 0o644); err != nil {
		t.Fatal(err)
	}
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	srv := New(Options{
		Store:        store,
		JS:           jointspace.New("127.0.0.1", "", ""),
		Version:      "test",
		DashboardDir: dir,
	})

	for _, path := range []string{"/", "/launcher"} {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		rec := httptest.NewRecorder()
		srv.Handler().ServeHTTP(rec, req)
		if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "cinema-page") {
			t.Fatalf("%s: code=%d body=%q", path, rec.Code, rec.Body.String())
		}
	}

	req := httptest.NewRequest(http.MethodGet, "/common.js", nil)
	rec := httptest.NewRecorder()
	srv.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || rec.Body.String() != "// cinema" {
		t.Fatalf("static: code=%d body=%q", rec.Code, rec.Body.String())
	}

	req = httptest.NewRequest(http.MethodGet, "/admin/", nil)
	rec = httptest.NewRecorder()
	srv.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "FreeTitan") {
		t.Fatalf("admin: code=%d", rec.Code)
	}
}

func TestCustomUIOverrideAndFallback(t *testing.T) {
	dashboard := t.TempDir()
	custom := t.TempDir()
	write := func(dir, rel, body string) {
		t.Helper()
		path := filepath.Join(dir, rel)
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(body), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	write(dashboard, "index.html", "built-home")
	write(dashboard, "style.css", "/* built */")
	write(dashboard, "setup/index.html", "built-setup")
	write(dashboard, "remote/index.html", "built-remote")
	write(custom, "index.html", "custom-home")
	write(custom, "style.css", "/* custom */")
	write(custom, "app.js", "// custom")

	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	if err := store.Update(func(c *config.Config) { c.Profile.Onboarded = true }); err != nil {
		t.Fatal(err)
	}
	srv := New(Options{
		Store:        store,
		JS:           jointspace.New("127.0.0.1", "", ""),
		Version:      "test",
		DashboardDir: dashboard,
		CustomUIDir:  custom,
	})
	handler := srv.Handler()
	get := func(path string) (int, string) {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, req)
		return rec.Code, rec.Body.String()
	}

	for _, path := range []string{"/", "/launcher"} {
		if code, body := get(path); code != http.StatusOK || body != "custom-home" {
			t.Fatalf("%s: code=%d body=%q", path, code, body)
		}
	}
	if code, body := get("/app.js"); code != http.StatusOK || body != "// custom" {
		t.Fatalf("custom file: code=%d body=%q", code, body)
	}
	if code, body := get("/style.css"); code != http.StatusOK || body != "/* custom */" {
		t.Fatalf("custom override: code=%d body=%q", code, body)
	}
	for path, want := range map[string]string{
		"/setup/":  "built-setup",
		"/remote/": "built-remote",
	} {
		if code, body := get(path); code != http.StatusOK || body != want {
			t.Fatalf("%s fallback: code=%d body=%q", path, code, body)
		}
	}
	if code, body := get("/custom-ui.js"); code != http.StatusOK || !strings.Contains(body, "FreeTitan") {
		t.Fatalf("helper: code=%d len=%d", code, len(body))
	}
	// Double Home loads the built-in default Home even with a custom UI.
	for _, path := range []string{"/launcher?default=1", "/?default=1"} {
		if code, body := get(path); code != http.StatusOK || body != "built-home" {
			t.Fatalf("%s default fallback: code=%d body=%q", path, code, body)
		}
	}

	if err := os.Remove(filepath.Join(custom, "index.html")); err != nil {
		t.Fatal(err)
	}
	if code, body := get("/"); code != http.StatusOK || body != "built-home" {
		t.Fatalf("removed custom index: code=%d body=%q", code, body)
	}
	if code, body := get("/style.css"); code != http.StatusOK || body != "/* built */" {
		t.Fatalf("removed custom override: code=%d body=%q", code, body)
	}
}

func TestDashboardDefaultIsEmbedded(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", ""), Version: "test"})
	req := httptest.NewRequest(http.MethodGet, "/", nil)
	rec := httptest.NewRecorder()
	srv.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "FreeTitan") {
		t.Fatalf("default dashboard: code=%d", rec.Code)
	}
}

func TestWriteGuard(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", ""), Version: "test"})
	handler := srv.Handler()

	// A cross-origin browser write is refused even with a JSON body.
	req := httptest.NewRequest(http.MethodPost, "/api/key", strings.NewReader(`{"key":"Home"}`))
	req.Header.Set("Origin", "https://example.com")
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("cross-origin write: code=%d", rec.Code)
	}

	// A simple text/plain write with no Origin is refused.
	req = httptest.NewRequest(http.MethodPost, "/api/key", strings.NewReader(`{"key":"Home"}`))
	req.Header.Set("Content-Type", "text/plain")
	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnsupportedMediaType {
		t.Fatalf("text/plain write: code=%d", rec.Code)
	}

	// A same-origin JSON write passes the guard (the TV is unpaired, so the
	// command itself answers 409 rather than 403/415).
	req = httptest.NewRequest(http.MethodPost, "/api/key", strings.NewReader(`{"key":"Home"}`))
	req.Header.Set("Origin", "http://example.com")
	req.Header.Set("Content-Type", "application/json")
	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code == http.StatusForbidden || rec.Code == http.StatusUnsupportedMediaType {
		t.Fatalf("same-origin write: code=%d", rec.Code)
	}

	// A no-body control write is not required to carry JSON.
	req = httptest.NewRequest(http.MethodPost, "/api/pair/forget", nil)
	req.Header.Set("Origin", "http://example.com")
	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code == http.StatusUnsupportedMediaType || rec.Code == http.StatusForbidden {
		t.Fatalf("no-body write: code=%d", rec.Code)
	}
}

func TestCORSForLoopbackAndFileOrigins(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", ""), Version: "test"})

	for _, origin := range []string{"null", "http://localhost:8088", "http://127.0.0.1:8088"} {
		req := httptest.NewRequest(http.MethodOptions, "/api/state", nil)
		req.Header.Set("Origin", origin)
		rec := httptest.NewRecorder()
		srv.Handler().ServeHTTP(rec, req)
		if rec.Code != http.StatusNoContent {
			t.Fatalf("%s: preflight code=%d", origin, rec.Code)
		}
		if got := rec.Header().Get("Access-Control-Allow-Origin"); got != origin {
			t.Fatalf("%s: ACAO=%q", origin, got)
		}
	}

	req := httptest.NewRequest(http.MethodOptions, "/api/state", nil)
	req.Header.Set("Origin", "https://example.com")
	rec := httptest.NewRecorder()
	srv.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("remote origin: code=%d", rec.Code)
	}
}
