package routes

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"freetitan/lib/config"
	"freetitan/lib/jointspace"
)

func TestSettingsHomeKit(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	srv := New(Options{
		Store: store,
		JS:    jointspace.New("127.0.0.1", "", ""),
		HomeKitStatus: func() (bool, bool, string) {
			return true, true, ""
		},
	})
	rec := httptest.NewRecorder()
	srv.Handler().ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/settings", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("code=%d", rec.Code)
	}
	var view struct {
		HomeKit struct {
			Enabled bool   `json:"enabled"`
			Pin     string `json:"pin"`
			Port    int    `json:"port"`
			Running bool   `json:"running"`
			Paired  bool   `json:"paired"`
		} `json:"homekit"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &view); err != nil {
		t.Fatal(err)
	}
	hk := view.HomeKit
	if !hk.Enabled || len(hk.Pin) != 8 || hk.Port != 51826 || !hk.Running || !hk.Paired {
		t.Fatalf("%+v", hk)
	}
}
