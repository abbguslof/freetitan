package routes

import (
	"net/http"

	"freetitan/lib/homehook"
)

func homeHookPayload() map[string]any {
	p := homehook.Default()
	return map[string]any{"status": p.Status(), "installed": p.Installed()}
}

func (s *Server) handleHomeHookStatus(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, homeHookPayload())
}

// POST /api/setup/home-hook {"action":"install"|"remove"|"status"}
func (s *Server) handleHomeHook(w http.ResponseWriter, r *http.Request) {
	var b struct {
		Action string `json:"action"`
	}
	if !decode(w, r, &b) {
		return
	}
	p := homehook.Default()
	switch b.Action {
	case "install":
		if err := p.Install(); err != nil {
			fail(w, err)
			return
		}
	case "remove":
		if err := p.Remove(); err != nil {
			fail(w, err)
			return
		}
	case "status":
	default:
		fail(w, errBad(`action must be "install", "remove" or "status"`))
		return
	}
	writeJSON(w, http.StatusOK, homeHookPayload())
}
