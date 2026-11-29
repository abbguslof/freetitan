package routes

import (
	"testing"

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
