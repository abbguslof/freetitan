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

func newDashboard(t *testing.T, withSetup bool) (string, *config.Store) {
	t.Helper()
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("cinema"), 0o644); err != nil {
		t.Fatal(err)
	}
	if withSetup {
		if err := os.MkdirAll(filepath.Join(dir, "setup"), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(filepath.Join(dir, "setup", "index.html"), []byte("wizard"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	return dir, store
}

// An un-onboarded profile with a built wizard redirects Home and the Home hook
// to /setup/. Finishing setup returns Home to the Cinema page.
func TestSetupRedirectBeforeOnboarding(t *testing.T) {
	dir, store := newDashboard(t, true)
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", ""), DashboardDir: dir})
	h := srv.Handler()

	for _, path := range []string{"/", "/launcher"} {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, path, nil))
		if rec.Code != http.StatusFound || rec.Header().Get("Location") != "/setup/" {
			t.Fatalf("%s: code=%d location=%q", path, rec.Code, rec.Header().Get("Location"))
		}
	}

	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/setup/", nil))
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "wizard") {
		t.Fatalf("setup page: code=%d body=%q", rec.Code, rec.Body.String())
	}

	if err := store.Update(func(c *config.Config) { c.Profile.Onboarded = true }); err != nil {
		t.Fatal(err)
	}
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/", nil))
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "cinema") {
		t.Fatalf("after onboarding: code=%d body=%q", rec.Code, rec.Body.String())
	}
}

// A missing wizard must never redirect to a dead page.
func TestNoSetupPageNoRedirect(t *testing.T) {
	dir, store := newDashboard(t, false)
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", ""), DashboardDir: dir})
	rec := httptest.NewRecorder()
	srv.Handler().ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/", nil))
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "cinema") {
		t.Fatalf("code=%d body=%q", rec.Code, rec.Body.String())
	}
}
