package config

import "testing"

func TestProfileClockAndBackgroundDefaults(t *testing.T) {
	c := Defaults()
	if c.Profile.TimeFormat != "24h" || c.Profile.DateFormat != "long" {
		t.Fatalf("clock defaults: %q %q", c.Profile.TimeFormat, c.Profile.DateFormat)
	}
	if c.Profile.Background.Mode != "builtin" || c.Profile.Background.Interval != 300 ||
		len(c.Profile.Background.Pictures) != 0 {
		t.Fatalf("background defaults: %+v", c.Profile.Background)
	}
}

func TestProfileBackgroundNormalise(t *testing.T) {
	id := "0123456789abcdef0123456789abcdef"
	b := ProfileBackground{Mode: "order", Pictures: []string{id, id, "nope"}, Interval: 7}
	if !b.normalise() {
		t.Fatal("normalise reported no change")
	}
	if b.Mode != "order" || b.Interval != 300 || len(b.Pictures) != 1 || b.Pictures[0] != id {
		t.Fatalf("got %+v", b)
	}

	b = ProfileBackground{Mode: "static", Interval: 60}
	b.normalise()
	if b.Mode != "builtin" {
		t.Fatalf("empty static stayed %q", b.Mode)
	}

	if !ValidPictureID(id) || ValidPictureID("xyz") || ValidPictureID("0123456789abcdef0123456789abcdeZ") {
		t.Fatal("picture id validation")
	}
}
