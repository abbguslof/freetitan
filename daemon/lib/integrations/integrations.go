// Package integrations turns the configured web-app integrations into catalog
// entries. Keeping this out of the catalog loader means the catalog stays a
// plain manifest and the integration URLs always reflect the live settings.
package integrations

import (
	"freetitan/lib/catalog"
	"freetitan/lib/config"
)

// Apps returns the base catalog plus one web tile per active integration. A
// base entry with the same id wins, so the owner can override a tile.
func Apps(base *catalog.Catalog, c config.Integrations) []catalog.App {
	out := []catalog.App{}
	seen := map[string]bool{}
	if base != nil {
		out = base.Sorted()
		for _, a := range out {
			seen[a.ID] = true
		}
	}
	add := func(id, label, target string, order int, active bool) {
		if !active || seen[id] || target == "" {
			return
		}
		out = append(out, catalog.App{
			ID:     id,
			Label:  label,
			Kind:   catalog.Web,
			Target: target,
			Rows:   []string{"apps"},
			Order:  order,
		})
		seen[id] = true
	}
	add("jellyfin", "Jellyfin", c.Jellyfin.URL, 40, c.Jellyfin.Set())
	add("plex", "Plex", c.Plex.URL, 41, c.Plex.Set())
	add("stremio", "Stremio", c.Stremio.URL, 42, c.Stremio.Set())
	add("homeassistant", "Home Assistant", c.HomeAssistant.URL, 43, c.HomeAssistant.Set())
	return (&catalog.Catalog{Apps: out}).Sorted()
}
