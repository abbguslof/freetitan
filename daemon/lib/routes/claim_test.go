package routes

import (
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"freetitan/lib/config"
	"freetitan/lib/jointspace"
)

func TestClaimSetsCodeAndSessionCookie(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", "")})
	h := srv.Handler()

	// No code yet: the API is open on the trusted first-run network.
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/settings", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("before claim: code=%d", rec.Code)
	}

	req := httptest.NewRequest(http.MethodPost, "/api/setup/claim", strings.NewReader(`{"token":"4321"}`))
	req.Header.Set("Content-Type", "application/json")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("claim: code=%d body=%s", rec.Code, rec.Body.String())
	}
	var cookie *http.Cookie
	for _, c := range rec.Result().Cookies() {
		if c.Name == sessionCookie {
			cookie = c
		}
	}
	if cookie == nil || cookie.Value != "4321" || !cookie.HttpOnly {
		t.Fatalf("cookie=%+v", cookie)
	}

	// The cookie authenticates the TV browser.
	req = httptest.NewRequest(http.MethodGet, "/api/settings", nil)
	req.AddCookie(cookie)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("with cookie: code=%d", rec.Code)
	}

	// Without the cookie the API is closed.
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/settings", nil))
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("without cookie: code=%d", rec.Code)
	}

	// Changing the code requires the current one.
	req = httptest.NewRequest(http.MethodPost, "/api/setup/claim", strings.NewReader(`{"token":"9999"}`))
	req.Header.Set("Content-Type", "application/json")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("change without cookie: code=%d", rec.Code)
	}
	req = httptest.NewRequest(http.MethodPost, "/api/setup/claim", strings.NewReader(`{"token":"9999"}`))
	req.Header.Set("Content-Type", "application/json")
	req.AddCookie(cookie)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("change with cookie: code=%d body=%s", rec.Code, rec.Body.String())
	}
}

func TestLoopbackAuthIsOptIn(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatal(err)
	}
	if err := store.Update(func(c *config.Config) { c.Token = "4321" }); err != nil {
		t.Fatal(err)
	}
	h := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", "")}).Handler()
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/settings", nil))
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("default loopback without code: code=%d", rec.Code)
	}

	h = New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", ""), AllowLoopback: true}).Handler()
	for _, addr := range []string{"127.0.0.1:1234", "[::1]:1234"} {
		req := httptest.NewRequest(http.MethodGet, "/api/settings", nil)
		req.RemoteAddr = addr
		rec = httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("trusted loopback %s: code=%d", addr, rec.Code)
		}
	}
	req := httptest.NewRequest(http.MethodGet, "/api/settings", nil)
	req.RemoteAddr = "192.168.0.50:1234"
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("LAN without code: code=%d", rec.Code)
	}
}
