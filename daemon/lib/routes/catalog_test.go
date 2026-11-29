package routes

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"freetitan/lib/caps"
	"freetitan/lib/catalog"
	"freetitan/lib/config"
	"freetitan/lib/jointspace"
)

func TestCatalogAndCapsRoutes(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	cat := &catalog.Catalog{Apps: []catalog.App{
		{ID: "settings", Label: "Settings", Kind: catalog.Action, Target: "settings", Order: 90},
		{ID: "tv", Label: "TV", Kind: catalog.Native, Target: "tv", Order: 0},
	}}
	srv := New(Options{
		Store:      store,
		JS:         jointspace.New("127.0.0.1", "", ""),
		AppCatalog: cat,
		Caps:       caps.Caps{Level: caps.Runtime, Flags: map[string]bool{"custom_nfsb_mount": true}},
	})
	h := srv.Handler()

	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/catalog", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("catalog: code=%d body=%s", rec.Code, rec.Body.String())
	}
	var got struct {
		Apps []catalog.App `json:"apps"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if len(got.Apps) != 2 || got.Apps[0].ID != "tv" || got.Apps[1].ID != "settings" {
		t.Fatalf("apps=%+v", got.Apps)
	}

	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/caps", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("caps: code=%d body=%s", rec.Code, rec.Body.String())
	}
	var cc struct {
		Level float64         `json:"level"`
		Safe  bool            `json:"safe"`
		Flags map[string]bool `json:"flags"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &cc); err != nil {
		t.Fatal(err)
	}
	if cc.Level != caps.Runtime || !cc.Safe || !cc.Flags["custom_nfsb_mount"] {
		t.Fatalf("%+v", cc)
	}
}

func TestCapsDefaultsToStock(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", "")})
	rec := httptest.NewRecorder()
	srv.Handler().ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/caps", nil))
	var cc struct {
		Level float64         `json:"level"`
		Safe  bool            `json:"safe"`
		Flags map[string]bool `json:"flags"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &cc); err != nil {
		t.Fatal(err)
	}
	if cc.Level != caps.Stock || cc.Safe || len(cc.Flags) != 0 {
		t.Fatalf("%+v", cc)
	}
}
