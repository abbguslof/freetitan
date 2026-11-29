package routes

import (
	"net/http"
	"strings"

	"freetitan/lib/config"
)

const sessionCookie = "freetitan_session"

// handleClaim sets the access code and a same-site session cookie.
//
// The route sits behind authed(). While no code exists, the first-run wizard
// may claim it. Once a code exists, a caller must present the current code,
// either in the header or in the TV browser's session cookie.
func (s *Server) handleClaim(w http.ResponseWriter, r *http.Request) {
	var b struct {
		Token string `json:"token"`
	}
	if !decode(w, r, &b) {
		return
	}
	token := strings.TrimSpace(b.Token)
	if len(token) < 4 || len(token) > 64 {
		fail(w, errBad("access code must be 4 to 64 characters"))
		return
	}
	if err := s.store.Update(func(c *config.Config) { c.Token = token }); err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookie,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
		MaxAge:   60 * 60 * 24 * 365,
	})
	s.done(w)
}
