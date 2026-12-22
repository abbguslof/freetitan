package routes

import (
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"strings"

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

// Launch starts a catalog app on the TV through the PHI hook. Web apps fall
// back to the NAM generic shortcut helper when the hook cannot answer.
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
	outcome, phiErr := s.phi.call(method, raw, phiInfoWait)
	if phiErr == nil && outcome.OK {
		return nil
	}
	if phiErr == nil {
		if outcome.Error == "" {
			phiErr = errors.New("PHI launch failed")
		} else {
			phiErr = errors.New(outcome.Error)
		}
	}
	// Web apps launch through the browser helper. A native app can name a web
	// fallback so one tile works on models where the native app is missing.
	fallback := ""
	if app.Kind == catalog.Web {
		fallback = app.Target
	} else if app.Kind == catalog.Native {
		fallback = app.Web
	}
	if fallback == "" || s.webLauncher == nil {
		return phiErr
	}
	target, err := s.webLaunchURL(fallback)
	if err != nil {
		return fmt.Errorf("PHI launch failed: %v; %w", phiErr, err)
	}
	if err := s.webLauncher.Open(target); err != nil {
		return fmt.Errorf("PHI launch failed: %v; %v", phiErr, err)
	}
	return nil
}

func (s *Server) webLaunchURL(target string) (string, error) {
	if target == "" {
		return "", errBad("web app has no URL")
	}
	u, err := url.Parse(target)
	if err != nil {
		return "", errBad("web app URL is invalid")
	}
	if u.IsAbs() {
		if (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			return "", errBad("web app URL must be http(s) with a host")
		}
		return target, nil
	}
	if !strings.HasPrefix(target, "/") {
		return "", errBad("relative web app URL must start with /")
	}
	return "http://127.0.0.1:" + s.listenPort() + target, nil
}

func (s *Server) listenPort() string {
	addr := s.listen
	if addr == "" && s.store != nil {
		addr = s.store.Get().Listen
	}
	if _, port, err := net.SplitHostPort(addr); err == nil && port != "" {
		return port
	}
	if port := strings.TrimPrefix(addr, ":"); port != "" && !strings.Contains(port, ":") {
		return port
	}
	return "8088"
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
