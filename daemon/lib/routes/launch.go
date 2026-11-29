package routes

import (
	"encoding/json"
	"net/http"

	"freetitan/lib/catalog"
	"freetitan/lib/integrations"
)

// launchPlan maps a catalog app to the PHI call that starts it. It is kept
// separate from Launch so the mapping is testable without a TV.
func launchPlan(app catalog.App) (method string, params map[string]any, err error) {
	switch app.Kind {
	case catalog.Native:
		if app.Target == "tv" {
			return "source", map[string]any{"typeId": 6}, nil
		}
		return "launch", map[string]any{"name": app.Target}, nil
	case catalog.Web:
		// The hook calls TitanOS's window.loadApp(url, name, type, resolution).
		return "launch", map[string]any{
			"name":       app.Label,
			"url":        app.Target,
			"appType":    "web",
			"resolution": "1080p",
		}, nil
	default:
		return "", nil, errBad("app is not launchable")
	}
}

// Launch starts a catalog app on the TV through the PHI hook. It is the single
// launch path the dashboard and the phone remote use.
func (s *Server) Launch(id string) error {
	apps := integrations.Apps(s.appCatalog, s.store.Get().Integrations)
	app, ok := (&catalog.Catalog{Apps: apps}).Lookup(id)
	if !ok {
		return errBad("unknown app")
	}
	method, params, err := launchPlan(app)
	if err != nil {
		return err
	}
	raw, err := json.Marshal(params)
	if err != nil {
		return err
	}
	_, err = s.phi.call(method, raw, phiInfoWait)
	return err
}

func (s *Server) handleLaunch(w http.ResponseWriter, r *http.Request) {
	var b struct {
		ID string `json:"id"`
	}
	if !decode(w, r, &b) {
		return
	}
	if b.ID == "" {
		fail(w, errBad("id is required"))
		return
	}
	if err := s.Launch(b.ID); err != nil {
		fail(w, err)
		return
	}
	s.done(w)
}
