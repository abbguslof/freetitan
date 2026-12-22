package routes

import (
	"errors"
	"strings"
	"testing"
	"time"

	"freetitan/lib/catalog"
)

func TestLaunchPlan(t *testing.T) {
	method, params, err := launchPlan(catalog.App{Kind: catalog.Native, Target: "tv"})
	if err != nil || method != "source" || params["typeId"] != 6 {
		t.Fatalf("tv: %s %v %v", method, params, err)
	}

	method, params, err = launchPlan(catalog.App{Kind: catalog.Native, Target: "Netflix"})
	if err != nil || method != "launch" || params["name"] != "Netflix" {
		t.Fatalf("native: %s %v %v", method, params, err)
	}

	method, params, err = launchPlan(catalog.App{Kind: catalog.Web, Label: "Jellyfin", Target: "http://jellyfin.lan:8096/"})
	if err != nil || method != "launch" || params["url"] != "http://jellyfin.lan:8096/" || params["appType"] != "web" {
		t.Fatalf("web: %s %v %v", method, params, err)
	}

	if _, _, err := launchPlan(catalog.App{Kind: catalog.Action, Target: "settings"}); err == nil {
		t.Fatal("action should not be launchable")
	}
}

type fakeWebLauncher struct {
	got []string
	err error
}

func (f *fakeWebLauncher) Open(target string) error {
	f.got = append(f.got, target)
	return f.err
}

func TestWebLaunchURL(t *testing.T) {
	srv, _, _ := setup(t, "", true)
	srv.listen = "127.0.0.1:8088"
	if got, err := srv.webLaunchURL("/admin/"); err != nil || got != "http://127.0.0.1:8088/admin/" {
		t.Fatalf("relative: %q %v", got, err)
	}
	if got, err := srv.webLaunchURL("https://example.com/app"); err != nil || got != "https://example.com/app" {
		t.Fatalf("absolute: %q %v", got, err)
	}
	for _, bad := range []string{"", "admin/", "file:///etc/passwd", "http://"} {
		if _, err := srv.webLaunchURL(bad); err == nil {
			t.Errorf("accepted %q", bad)
		}
	}
}

func TestLaunchFallsBackToNAMForWebApps(t *testing.T) {
	srv, _, _ := setup(t, "", true)
	srv.listen = "127.0.0.1:8088"
	srv.phi.answer = 20 * time.Millisecond
	nam := &fakeWebLauncher{}
	srv.webLauncher = nam
	srv.appCatalog = &catalog.Catalog{Apps: []catalog.App{
		{ID: "media", Label: "Media", Kind: catalog.Web, Target: "/admin/"},
		{ID: "remote", Label: "Remote", Kind: catalog.Web, Target: "https://example.com/watch"},
	}}
	if err := srv.Launch("media"); err != nil {
		t.Fatal(err)
	}
	if err := srv.Launch("remote"); err != nil {
		t.Fatal(err)
	}
	if len(nam.got) != 2 || nam.got[0] != "http://127.0.0.1:8088/admin/" || nam.got[1] != "https://example.com/watch" {
		t.Fatalf("urls=%v", nam.got)
	}
}

func TestLaunchReportsBothBackendFailures(t *testing.T) {
	srv, _, _ := setup(t, "", true)
	srv.phi.answer = 20 * time.Millisecond
	srv.webLauncher = &fakeWebLauncher{err: errors.New("state 0")}
	srv.appCatalog = &catalog.Catalog{Apps: []catalog.App{
		{ID: "media", Label: "Media", Kind: catalog.Web, Target: "/admin/"},
	}}
	err := srv.Launch("media")
	if err == nil || !strings.Contains(err.Error(), "state 0") || !strings.Contains(err.Error(), "PHI launch failed") {
		t.Fatalf("error=%v", err)
	}
}

func TestNativeLaunchUsesWebFallback(t *testing.T) {
	srv, _, _ := setup(t, "", true)
	srv.phi.answer = 20 * time.Millisecond
	nam := &fakeWebLauncher{}
	srv.webLauncher = nam
	srv.appCatalog = &catalog.Catalog{Apps: []catalog.App{
		{ID: "spotify", Label: "Spotify", Kind: catalog.Native, Target: "Spotify", Web: "https://open.spotify.com/"},
	}}
	if err := srv.Launch("spotify"); err != nil {
		t.Fatal(err)
	}
	if len(nam.got) != 1 || nam.got[0] != "https://open.spotify.com/" {
		t.Fatalf("urls=%v", nam.got)
	}
}

func TestNativeLaunchDoesNotUseNAM(t *testing.T) {
	srv, _, _ := setup(t, "", true)
	srv.phi.answer = 20 * time.Millisecond
	nam := &fakeWebLauncher{}
	srv.webLauncher = nam
	srv.appCatalog = &catalog.Catalog{Apps: []catalog.App{
		{ID: "netflix", Label: "Netflix", Kind: catalog.Native, Target: "Netflix"},
	}}
	if err := srv.Launch("netflix"); err == nil || len(nam.got) != 0 {
		t.Fatalf("err=%v got=%v", err, nam.got)
	}
}
