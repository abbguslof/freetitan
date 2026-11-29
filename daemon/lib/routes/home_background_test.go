package routes

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"testing"
)

type uploaded struct {
	ID  string `json:"id"`
	URL string `json:"url"`
}

func TestHomeBackgroundLifecycle(t *testing.T) {
	_, api, _ := setup(t, "s3cret", true)
	jpg := testJPEG(t, 16, 10, 90)

	code, body := post(t, api.URL+"/api/backgrounds", "image/jpeg", jpg, "")
	if code != http.StatusUnauthorized {
		t.Fatalf("upload without token: %d", code)
	}
	code, body = post(t, api.URL+"/api/backgrounds", "image/jpeg", jpg, "s3cret")
	if code != 200 {
		t.Fatalf("upload: %d %s", code, body)
	}
	var pic uploaded
	if err := json.Unmarshal([]byte(body), &pic); err != nil || len(pic.ID) != 32 {
		t.Fatalf("upload body: %q (%v)", body, err)
	}
	if pic.URL != "/backgrounds/"+pic.ID+".jpg" {
		t.Fatalf("url: %s", pic.URL)
	}

	// The picture is public to the LAN: an <img> cannot send the token.
	resp, err := http.Get(api.URL + pic.URL)
	if err != nil {
		t.Fatal(err)
	}
	got, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != 200 || len(got) != len(jpg) {
		t.Fatalf("serve: %d, %d bytes", resp.StatusCode, len(got))
	}

	code, m := call(t, "GET", api.URL+"/api/backgrounds", "", "s3cret")
	pics, _ := m["pictures"].([]any)
	if code != 200 || len(pics) != 1 {
		t.Fatalf("list: %d %v", code, m)
	}

	// Profile defaults and a valid background merge.
	_, m = call(t, "GET", api.URL+"/api/settings", "", "s3cret")
	profile := m["profile"].(map[string]any)
	if profile["time_format"] != "24h" || profile["date_format"] != "long" {
		t.Fatalf("clock defaults: %v", profile)
	}
	body = `{"profile":{"time_format":"12h","date_format":"iso","background":{"mode":"static","pictures":["` + pic.ID + `"],"interval":60}}}`
	code, m = call(t, "POST", api.URL+"/api/settings", body, "s3cret")
	if code != 200 {
		t.Fatalf("save: %d %v", code, m)
	}
	bg := m["profile"].(map[string]any)["background"].(map[string]any)
	if bg["mode"] != "static" || bg["interval"].(float64) != 60 {
		t.Fatalf("background: %v", bg)
	}

	for _, bad := range []string{
		`{"mode":"order","pictures":["00000000000000000000000000000000"],"interval":60}`,
		`{"mode":"random","pictures":[],"interval":60}`,
		`{"mode":"video","pictures":["` + pic.ID + `"],"interval":60}`,
		`{"mode":"static","pictures":["` + pic.ID + `"],"interval":7}`,
	} {
		code, _ = call(t, "POST", api.URL+"/api/settings", `{"profile":{"background":`+bad+`}}`, "s3cret")
		if code != 400 {
			t.Errorf("%s: status %d, want 400", bad, code)
		}
	}

	code, m = call(t, "POST", api.URL+"/api/backgrounds/remove", `{"id":"`+pic.ID+`"}`, "s3cret")
	if code != 200 {
		t.Fatalf("remove: %d %v", code, m)
	}
	code, m = call(t, "GET", api.URL+"/api/settings", "", "s3cret")
	bg = m["profile"].(map[string]any)["background"].(map[string]any)
	if code != 200 || bg["mode"] != "builtin" || len(bg["pictures"].([]any)) != 0 {
		t.Fatalf("after remove: %d %v", code, bg)
	}
	resp, err = http.Get(api.URL + pic.URL)
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if resp.StatusCode != 404 {
		t.Fatalf("deleted picture: %d", resp.StatusCode)
	}
}

func TestHomeBackgroundRejectsNonImage(t *testing.T) {
	_, api, _ := setup(t, "", true)
	code, body := post(t, api.URL+"/api/backgrounds", "text/plain", []byte(strings.Repeat("x", 100)), "")
	if code != 400 || !strings.Contains(body, "JPEG") {
		t.Fatalf("non-image: %d %s", code, body)
	}
}

func TestHomeBackgroundRejectsHugePicture(t *testing.T) {
	_, api, _ := setup(t, "", true)
	code, body := post(t, api.URL+"/api/backgrounds", "image/jpeg", testJPEG(t, 1921, 1, 10), "")
	if code != 400 || !strings.Contains(body, "1920") {
		t.Fatalf("huge picture: %d %s", code, body)
	}
}
