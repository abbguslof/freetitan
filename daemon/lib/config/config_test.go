package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestOpenDefaultsAndPersist(t *testing.T) {
	p := filepath.Join(t.TempDir(), "config.json")
	s, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	c := s.Get()
	if c.Name != "Philips TV" || c.Listen != ":8090" || c.JointSpace.Host != "127.0.0.1" ||
		c.MQTT.Port != 1883 || c.MQTT.Prefix != "freetitan" || c.MQTT.DiscoveryPrefix != "homeassistant" || c.MQTT.Interval != 10 {
		t.Fatalf("bad defaults: %+v", c)
	}
	if !c.Launcher.On() || c.Launcher.Layer != "page" {
		t.Fatalf("launcher default: %+v", c.Launcher)
	}
	if k := c.Launcher.Catalog; k.Market != "NL" || k.Locale != "nl" || k.Model != "" || k.Firmware != "" || len(c.Launcher.Apps) != 0 {
		t.Fatalf("catalog default: %+v", c.Launcher)
	}
	if len(c.DeviceID) != 8 {
		t.Fatalf("device id %q", c.DeviceID)
	}
	st, err := os.Stat(p)
	if err != nil {
		t.Fatal(err)
	}
	if st.Mode().Perm() != 0o600 {
		t.Fatalf("mode %v", st.Mode())
	}
	if err := s.Update(func(c *Config) { c.Token = "x"; c.MQTT.Enabled = true }); err != nil {
		t.Fatal(err)
	}
	s2, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	c2 := s2.Get()
	if c2.Token != "x" || !c2.MQTT.Enabled || c2.DeviceID != c.DeviceID {
		t.Fatalf("not persisted: %+v", c2)
	}
	ents, _ := os.ReadDir(filepath.Dir(p))
	if len(ents) != 1 {
		t.Fatalf("temp files left: %v", ents)
	}
}

func TestUpdateFailureRollsBack(t *testing.T) {
	dir := t.TempDir()
	s, err := Open(filepath.Join(dir, "c.json"))
	if err != nil {
		t.Fatal(err)
	}
	os.RemoveAll(dir)
	if err := s.Update(func(c *Config) { c.Name = "nope" }); err == nil {
		t.Fatal("expected error")
	}
	if s.Get().Name != "Philips TV" {
		t.Fatal("not rolled back")
	}
}

func TestLauncherEnabledPersistsFalse(t *testing.T) {
	p := filepath.Join(t.TempDir(), "config.json")
	s, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	if err := s.Update(func(c *Config) { c.Launcher.SetEnabled(false) }); err != nil {
		t.Fatal(err)
	}
	s2, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	if s2.Get().Launcher.On() {
		t.Fatal("false was lost on reload (defaulted back to true)")
	}
	// An old config without a launcher block gets the default.
	if err := os.WriteFile(p, []byte(`{"name":"x"}`), 0o600); err != nil {
		t.Fatal(err)
	}
	s3, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	if !s3.Get().Launcher.On() {
		t.Fatal("missing launcher block should default to enabled")
	}
}

func TestBackgroundDefaultsAndNormalise(t *testing.T) {
	c := Defaults()
	b := c.Launcher.Background
	if b.Kind != "none" || b.Pictures != "landscape" || b.Animation != "waves" || b.Colours != "time" ||
		b.DarkeningValue() != 100 || b.OwnColours.Background != "#0a1f5c" || b.OwnColours.Light != "#4f8dff" {
		t.Fatalf("defaults: %+v", b)
	}
	// A hand-edited config with bad values falls back; darkening 0 is kept.
	bad := Config{}
	bad.Launcher.Background = Background{Kind: "movie", Pictures: "x", Animation: "y", Colours: "z",
		OwnColours: OwnColours{Background: "red", Light: "#ABCDEF"}}
	bad.Launcher.Background.SetDarkening(250)
	bad.applyDefaults()
	got := bad.Launcher.Background
	if got.Kind != "none" || got.Pictures != "landscape" || got.Animation != "waves" || got.Colours != "time" ||
		got.DarkeningValue() != 100 || got.OwnColours.Background != "#0a1f5c" || got.OwnColours.Light != "#abcdef" {
		t.Fatalf("normalised: %+v", got)
	}
	zero := Config{}
	zero.Launcher.Background.SetDarkening(0)
	zero.applyDefaults()
	if zero.Launcher.Background.DarkeningValue() != 0 {
		t.Fatal("darkening 0 (Off) was reset")
	}
}

func TestProfileDefaultsAndNormalise(t *testing.T) {
	c := Defaults()
	if c.Profile.Onboarded || c.Profile.Accent != "#4f8dff" || c.Profile.Theme != "cinema" || c.Profile.Audio != "auto" {
		t.Fatalf("defaults: %+v", c.Profile)
	}
	bad := Config{}
	bad.Profile = Profile{Accent: "red", Theme: "bogus", Audio: "nope"}
	bad.applyDefaults()
	if bad.Profile.Accent != "#4f8dff" || bad.Profile.Theme != "cinema" || bad.Profile.Audio != "auto" {
		t.Fatalf("normalised: %+v", bad.Profile)
	}
	if !ValidHostname("living-room") || ValidHostname("living room") || ValidHostname("-bad") {
		t.Fatal("hostname validation")
	}
}

func TestValidIntegrationURL(t *testing.T) {
	for _, s := range []string{
		"http://jellyfin.lan:8096/",
		"https://app.plex.tv/",
		"http://homeassistant.local:8123/lovelace/0",
	} {
		if !ValidIntegrationURL(s) {
			t.Errorf("expected valid: %q", s)
		}
	}
	for _, s := range []string{
		"", "jellyfin.lan", "ftp://x", "javascript:alert(1)", "http://", "file:///etc/passwd",
	} {
		if ValidIntegrationURL(s) {
			t.Errorf("expected invalid: %q", s)
		}
	}
}

func TestHomeKitDefaultsAndPin(t *testing.T) {
	c := Defaults()
	if !c.HomeKit.On() || c.HomeKit.Port != 51826 {
		t.Fatalf("homekit defaults: %+v", c.HomeKit)
	}
	p := filepath.Join(t.TempDir(), "config.json")
	s, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	pin := s.Get().HomeKit.Pin
	if len(pin) != 8 {
		t.Fatalf("pin %q", pin)
	}
	for _, r := range pin {
		if r < '0' || r > '9' {
			t.Fatalf("pin %q is not eight digits", pin)
		}
	}
	s2, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	if s2.Get().HomeKit.Pin != pin {
		t.Fatalf("pin not persisted: %q != %q", s2.Get().HomeKit.Pin, pin)
	}
	if err := s.Update(func(c *Config) { c.HomeKit.SetEnabled(false) }); err != nil {
		t.Fatal(err)
	}
	s3, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	if s3.Get().HomeKit.On() {
		t.Fatal("a disabled HomeKit bridge came back on")
	}
}

func TestProfilePersists(t *testing.T) {
	p := filepath.Join(t.TempDir(), "config.json")
	s, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	if err := s.Update(func(c *Config) {
		c.Profile.Onboarded = true
		c.Profile.Hostname = "living-room"
		c.Profile.Accent = "#FF8800"
	}); err != nil {
		t.Fatal(err)
	}
	s2, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	got := s2.Get().Profile
	if !got.Onboarded || got.Hostname != "living-room" || got.Accent != "#ff8800" {
		t.Fatalf("persisted: %+v", got)
	}
	// A config without a profile block gets the defaults.
	if err := os.WriteFile(p, []byte(`{"name":"x"}`), 0o600); err != nil {
		t.Fatal(err)
	}
	s3, err := Open(p)
	if err != nil {
		t.Fatal(err)
	}
	if got := s3.Get().Profile; got.Onboarded || got.Accent != "#4f8dff" || got.Theme != "cinema" || got.Audio != "auto" {
		t.Fatalf("old config: %+v", got)
	}
}
