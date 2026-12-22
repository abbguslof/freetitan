package routes

import (
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"freetitan/lib/config"
)

// handleHomeReset restores the built-in Home defaults: accent, theme, dock
// order, clock, background, and weather. It keeps the TV name, network name,
// audio preference, privacy block, integrations, access code, and HomeKit
// settings. A custom UI directory is moved aside so the built-in Home returns
// without a restart.
func (s *Server) handleHomeReset(w http.ResponseWriter, r *http.Request) {
	if err := s.store.Update(func(c *config.Config) {
		def := config.DefaultProfile()
		c.Profile.Accent = def.Accent
		c.Profile.Theme = def.Theme
		c.Profile.Apps = nil
		c.Profile.TimeFormat = def.TimeFormat
		c.Profile.DateFormat = def.DateFormat
		c.Profile.Background = def.Background
		c.Launcher.Weather = config.Weather{}
	}); err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}

	removed := ""
	if s.customUI != "" {
		if st, err := os.Stat(s.customUI); err == nil && st.IsDir() {
			dst := homeResetBackupPath(s.customUI)
			if err := os.Rename(s.customUI, dst); err != nil {
				writeErr(w, http.StatusInternalServerError, "settings reset, but the custom UI could not be moved: "+err.Error())
				return
			}
			removed = filepath.Base(dst)
		}
	}
	if s.onSettings != nil {
		s.onSettings()
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "custom_ui_removed": removed})
}

// handleHomeShowDefault asks the Home hook to load the built-in default Home
// once, without changing settings or moving a custom UI.
func (s *Server) handleHomeShowDefault(w http.ResponseWriter, r *http.Request) {
	o, err := s.phi.call("show-default-home", nil, dur(s.phi.answer, phiAnswerWait))
	if err != nil {
		writeErr(w, http.StatusGatewayTimeout, err.Error())
		return
	}
	if !o.OK {
		writeErr(w, http.StatusBadGateway, o.Error)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func homeResetBackupPath(dir string) string {
	base := dir + ".removed-" + time.Now().UTC().Format("20060102-150405")
	candidate := base
	for i := 2; ; i++ {
		if _, err := os.Lstat(candidate); err != nil {
			return candidate
		}
		candidate = fmt.Sprintf("%s-%d", base, i)
	}
}
