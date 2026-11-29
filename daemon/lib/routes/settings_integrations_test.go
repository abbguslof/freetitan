package routes

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"freetitan/lib/config"
	"freetitan/lib/jointspace"
)

type integrationsView struct {
	Integrations map[string]struct {
		Enabled bool   `json:"enabled"`
		URL     string `json:"url"`
		Active  bool   `json:"active"`
	} `json:"integrations"`
}

func settingsPost(t *testing.T, h http.Handler, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/api/settings", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestSettingsIntegrations(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", "")})
	h := srv.Handler()

	rec := settingsPost(t, h, `{"integrations":{"jellyfin":{"url":"http://jellyfin.lan:8096/"},"plex":{"url":"https://app.plex.tv/"}}}`)
	if rec.Code != http.StatusOK {
		t.Fatalf("post: code=%d body=%s", rec.Code, rec.Body.String())
	}
	var view integrationsView
	if err := json.Unmarshal(rec.Body.Bytes(), &view); err != nil {
		t.Fatal(err)
	}
	if !view.Integrations["jellyfin"].Active || view.Integrations["jellyfin"].URL != "http://jellyfin.lan:8096/" {
		t.Fatalf("jellyfin: %+v", view.Integrations["jellyfin"])
	}
	if !view.Integrations["plex"].Active {
		t.Fatalf("plex: %+v", view.Integrations["plex"])
	}
	if view.Integrations["homeassistant"].Active {
		t.Fatalf("homeassistant should be inactive: %+v", view.Integrations["homeassistant"])
	}

	if rec := settingsPost(t, h, `{"integrations":{"plex":{"url":"ftp://nope"}}}`); rec.Code != http.StatusBadRequest {
		t.Fatalf("bad url: code=%d", rec.Code)
	}

	rec = settingsPost(t, h, `{"integrations":{"jellyfin":{"url":""}}}`)
	if rec.Code != http.StatusOK {
		t.Fatalf("clear: code=%d body=%s", rec.Code, rec.Body.String())
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &view); err != nil {
		t.Fatal(err)
	}
	if view.Integrations["jellyfin"].Active || view.Integrations["jellyfin"].URL != "" {
		t.Fatalf("clear jellyfin: %+v", view.Integrations["jellyfin"])
	}
}
