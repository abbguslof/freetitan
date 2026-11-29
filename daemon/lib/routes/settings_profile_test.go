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

// The first-run wizard posts one profile block. It must round-trip through
// /api/settings with the values normalised, and reject bad choices with 400.
func TestSettingsProfilePatch(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", "")})
	h := srv.Handler()

	body := `{"profile":{"onboarded":true,"hostname":"living-room","accent":"#FF8800","theme":"cinema","audio":"hdmi"}}`
	req := httptest.NewRequest(http.MethodPost, "/api/settings", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("post: code=%d body=%s", rec.Code, rec.Body.String())
	}
	var view struct {
		Profile struct {
			Onboarded bool   `json:"onboarded"`
			Hostname  string `json:"hostname"`
			Accent    string `json:"accent"`
			Theme     string `json:"theme"`
			Audio     string `json:"audio"`
		} `json:"profile"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &view); err != nil {
		t.Fatal(err)
	}
	if !view.Profile.Onboarded || view.Profile.Hostname != "living-room" ||
		view.Profile.Accent != "#ff8800" || view.Profile.Theme != "cinema" || view.Profile.Audio != "hdmi" {
		t.Fatalf("%+v", view.Profile)
	}

	for name, bad := range map[string]string{
		"accent":   `{"profile":{"accent":"red"}}`,
		"theme":    `{"profile":{"theme":"neon"}}`,
		"audio":    `{"profile":{"audio":"cassette"}}`,
		"hostname": `{"profile":{"hostname":"living room"}}`,
	} {
		req := httptest.NewRequest(http.MethodPost, "/api/settings", strings.NewReader(bad))
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != http.StatusBadRequest {
			t.Errorf("%s: code=%d body=%s", name, rec.Code, rec.Body.String())
		}
	}
}
