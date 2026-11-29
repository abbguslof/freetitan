package routes

import (
	"net/http"

	"freetitan/lib/integrations"
)

// handleAppCatalog serves FreeTitan's app catalog plus the active web-app
// integrations. The dashboard, the phone remote and the first-run wizard build
// their rows from this, so the response is already ordered and never null.
func (s *Server) handleAppCatalog(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"apps": integrations.Apps(s.appCatalog, s.store.Get().Integrations)})
}

// handleCaps serves the capability contract. The UI uses it to hide or disable
// features the TV cannot support; it never claims a capability the jailbreak
// level did not report.
func (s *Server) handleCaps(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"level": s.capabilities.Level,
		"flags": s.capabilities.Flags,
		"safe":  s.capabilities.Safe(),
	})
}
