package integrations

import (
	"testing"

	"freetitan/lib/catalog"
	"freetitan/lib/config"
)

func TestAppsAddsActiveIntegrations(t *testing.T) {
	base := &catalog.Catalog{Apps: []catalog.App{
		{ID: "tv", Label: "TV", Kind: catalog.Native, Target: "tv", Order: 0},
	}}
	enabled := true
	apps := Apps(base, config.Integrations{
		Jellyfin:      config.Integration{URL: "http://jellyfin.lan:8096/"},
		Plex:          config.Integration{URL: "https://app.plex.tv/", Enabled: &enabled},
		Stremio:       config.Integration{URL: "https://web.stremio.com/", Enabled: boolPtr(false)},
		HomeAssistant: config.Integration{},
	})
	ids := map[string]catalog.App{}
	for _, a := range apps {
		ids[a.ID] = a
	}
	if _, ok := ids["jellyfin"]; !ok {
		t.Fatal("jellyfin missing")
	}
	if ids["jellyfin"].Kind != catalog.Web || ids["jellyfin"].Target != "http://jellyfin.lan:8096/" {
		t.Fatalf("jellyfin: %+v", ids["jellyfin"])
	}
	if _, ok := ids["plex"]; !ok {
		t.Fatal("plex missing")
	}
	if _, ok := ids["stremio"]; ok {
		t.Fatal("disabled stremio should be absent")
	}
	if _, ok := ids["homeassistant"]; ok {
		t.Fatal("unconfigured homeassistant should be absent")
	}
	// Sorted: tv (0) before the integration tiles (40+).
	if apps[0].ID != "tv" {
		t.Fatalf("order: %+v", apps)
	}
}

func TestBaseEntryWins(t *testing.T) {
	base := &catalog.Catalog{Apps: []catalog.App{
		{ID: "jellyfin", Label: "My Jellyfin", Kind: catalog.Web, Target: "http://custom/", Order: 1},
	}}
	apps := Apps(base, config.Integrations{Jellyfin: config.Integration{URL: "http://other/"}})
	if len(apps) != 1 || apps[0].Label != "My Jellyfin" {
		t.Fatalf("%+v", apps)
	}
}

func boolPtr(v bool) *bool { return &v }
