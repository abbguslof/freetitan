// Package config loads and atomically saves Cactarium's JSON config.
package config

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sync"
)

type Config struct {
	Name         string       `json:"name"`
	Listen       string       `json:"listen"`
	Token        string       `json:"token,omitempty"`
	DeviceID     string       `json:"device_id"`
	JointSpace   JointSpace   `json:"jointspace"`
	MQTT         MQTT         `json:"mqtt"`
	Launcher     Launcher     `json:"launcher"`
	Profile      Profile      `json:"profile"`
	HomeKit      HomeKit      `json:"homekit"`
	Integrations Integrations `json:"integrations"`
}

// Integration is one web-app integration: a base URL and an on/off switch.
// Setting a URL activates it unless Enabled is explicitly false.
type Integration struct {
	Enabled *bool  `json:"enabled,omitempty"`
	URL     string `json:"url,omitempty"`
}

// Set reports whether the integration is configured and not disabled.
func (i Integration) Set() bool { return i.URL != "" && (i.Enabled == nil || *i.Enabled) }

// Integrations are the web apps FreeTitan can launch on the TV. Streaming
// services with native TitanOS apps are catalog entries, not web integrations.
type Integrations struct {
	Jellyfin      Integration `json:"jellyfin"`
	Plex          Integration `json:"plex"`
	Stremio       Integration `json:"stremio"`
	HomeAssistant Integration `json:"homeassistant"`
}

// ValidIntegrationURL reports whether s is an absolute http(s) URL with a host.
func ValidIntegrationURL(s string) bool {
	u, err := url.Parse(s)
	if err != nil || u.Host == "" {
		return false
	}
	return u.Scheme == "http" || u.Scheme == "https"
}

// HomeKit is the HomeKit (HAP) bridge. Enabled defaults to true so the TV can
// be added in Apple Home; the setup PIN is generated once and kept in the
// config. The port is what the HAP server binds and the firewall opens.
type HomeKit struct {
	Enabled *bool  `json:"enabled,omitempty"`
	Pin     string `json:"pin,omitempty"`
	Port    int    `json:"port,omitempty"`
}

// On reports whether the HomeKit bridge should run.
func (h HomeKit) On() bool { return h.Enabled == nil || *h.Enabled }

// SetEnabled stores v in a fresh pointer.
func (h *HomeKit) SetEnabled(v bool) { h.Enabled = &v }

// Profile is the owner's first-run setup and personalisation. It lives with the
// rest of the config so the daemon, the dashboard and the phone remote read one
// source of truth; the wizard writes it once and Settings can change it later.
type Profile struct {
	// Onboarded is false until the first-run wizard finishes or is skipped.
	Onboarded bool   `json:"onboarded"`
	Hostname  string `json:"hostname,omitempty"`
	// Accent is the favourite colour the UI tints itself with, as #rrggbb.
	Accent string `json:"accent"`
	// Theme is the appearance preset; see ProfileThemes.
	Theme string `json:"theme"`
	// Audio is the preferred output; see AudioOutputs. The daemon applies the
	// outputs the TV exposes and stores the rest as a preference.
	Audio string `json:"audio"`
	// Apps is the ordered list of catalog ids the owner wants on Home. Empty
	// means "use the catalog's own rows"; it is not the native launcher's
	// TitanOS codes, which stay in Launcher.Apps.
	Apps []string `json:"apps,omitempty"`
	// TimeFormat is "24h" or "12h"; DateFormat picks the date layout.
	TimeFormat string `json:"time_format,omitempty"`
	DateFormat string `json:"date_format,omitempty"`
	// Background is the picture behind Home: the built-in one, one upload,
	// a shuffled upload, or an ordered rotation.
	Background ProfileBackground `json:"background"`
}

// ProfileBackground is the owner's Home picture preference. Pictures are
// ids returned by POST /api/backgrounds, in display order.
type ProfileBackground struct {
	Mode     string   `json:"mode,omitempty"`
	Pictures []string `json:"pictures,omitempty"`
	Interval int      `json:"interval,omitempty"`
}

// BackgroundModes are the Home background behaviours the UI offers.
var BackgroundModes = []string{"builtin", "static", "random", "order"}

// BackgroundIntervals are the allowed rotation intervals in seconds.
var BackgroundIntervals = []int{15, 30, 60, 180, 300, 1800, 86400}

// TimeFormats and DateFormats are the clock choices both UIs render.
var (
	TimeFormats = []string{"24h", "12h"}
	DateFormats = []string{"long", "short", "iso", "eu", "us"}
)

// The longest a rotation interval may be, in seconds (one day).
const MaxBackgroundInterval = 86400

// ProfileThemes are the appearance presets the dashboard ships.
var ProfileThemes = []string{"cinema"}

// AudioOutputs are the output preferences the wizard offers.
var AudioOutputs = []string{"auto", "tv", "hdmi", "optical", "bluetooth"}

// DefaultProfile is what a missing profile block becomes.
func DefaultProfile() Profile {
	return Profile{
		Accent: "#4f8dff", Theme: "cinema", Audio: "auto",
		TimeFormat: "24h", DateFormat: "long",
		Background: ProfileBackground{Mode: "builtin", Interval: 300},
	}
}

// ValidBackgroundInterval reports whether n is one the UI offers.
func ValidBackgroundInterval(n int) bool {
	for _, v := range BackgroundIntervals {
		if v == n {
			return true
		}
	}
	return false
}

// ValidPictureID reports whether s is a background picture id: 32 lowercase
// hex digits, the first half of the file's SHA-256.
func ValidPictureID(s string) bool {
	if len(s) != 32 {
		return false
	}
	for _, c := range s {
		if !(c >= '0' && c <= '9' || c >= 'a' && c <= 'f') {
			return false
		}
	}
	return true
}

// normalise replaces a missing or invalid background preference with defaults
// and reports whether it changed.
func (b *ProfileBackground) normalise() bool {
	changed := false
	if !OneOf(b.Mode, BackgroundModes) {
		b.Mode, changed = "builtin", true
	}
	if b.Interval == 0 {
		b.Interval, changed = 300, true
	}
	if !ValidBackgroundInterval(b.Interval) {
		b.Interval, changed = 300, true
	}
	// Build a fresh slice: Config copies are shallow, and a failed save must
	// not have mutated the previous store's backing array.
	out := make([]string, 0, len(b.Pictures))
	seen := make(map[string]bool, len(b.Pictures))
	for _, id := range b.Pictures {
		switch {
		case !ValidPictureID(id):
			changed = true
		case seen[id]:
			changed = true
		default:
			seen[id] = true
			out = append(out, id)
		}
	}
	b.Pictures = out
	if b.Mode != "builtin" && len(b.Pictures) == 0 {
		b.Mode, changed = "builtin", true
	}
	return changed
}

var hostnameRE = regexp.MustCompile(`^[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?$`)

// ValidHostname reports whether s is a single DNS label suitable for a network
// name. It deliberately rejects spaces; the display name is Config.Name.
func ValidHostname(s string) bool { return hostnameRE.MatchString(s) }

// Launcher controls the Home-button hook that /phi-hook.js installs in the
// TV's native UI. Enabled is a pointer so "missing" can default to true.
type Launcher struct {
	Enabled *bool `json:"enabled"`
	// Layer picks how the hook brings the web UI in front of an app:
	// "page" (default: opens PHI's blank page so Scheduler's stack has a
	// window for the launcher, and closing Settings comes back to it) or
	// "state" (no PHI page; only sets the UI state, and PHI hands the screen
	// back to the app whenever one of its pages closes). See
	// docs/launcher.md.
	Layer string `json:"layer,omitempty"`
	// Weather enables the launcher's weather badge (Open-Meteo, no key).
	Weather Weather `json:"weather"`
	// BlockTitanOS keeps the TV from loading the TitanOS cloud launcher
	// (server/lib/netblock); the TV then uses its local offline launcher.
	BlockTitanOS bool `json:"block_titanos,omitempty"`
	// Debug turns on the hook's debug channel (server/launcher_debug.go).
	Debug bool `json:"debug,omitempty"`
	// Apps is the Apps row: TitanOS catalog codes in order, plus "tv" for the
	// TV input tile. Empty keeps the row from PHI's own app list.
	Apps []string `json:"apps,omitempty"`
	// Catalog selects which TitanOS app catalog Apps is looked up in.
	Catalog CatalogConfig `json:"catalog"`
	// Background is what the launcher draws behind the clock and rows.
	Background Background `json:"background"`
}

// What Background may hold. The dashboard, the TV app and the launcher all
// code against these exact strings.
var (
	BackgroundKinds      = []string{"none", "pictures", "animated"}
	BackgroundPictures   = []string{"landscape", "abstract", "own"}
	BackgroundAnimations = []string{"waves", "particles", "aquarium", "aurora", "glow", "constellations", "ripples"}
	BackgroundColours    = []string{"time", "night_blue", "sunset", "emerald", "ember", "silver", "own"}
)

// Background is the launcher's background (Glasshouse Home's Background
// section). Kind none is pure black; pictures shows one picture for each part
// of the day from a downloaded set or the owner's uploads; animated draws one
// of the canvas animations. Darkening is a percentage of the launcher's own
// scrim; it is a pointer so that 0 ("Off") is not mistaken for "missing".
type Background struct {
	Kind       string     `json:"kind"`
	Pictures   string     `json:"pictures"`
	Animation  string     `json:"animation"`
	Colours    string     `json:"colours"`
	OwnColours OwnColours `json:"own_colours"`
	Darkening  *int       `json:"darkening"`
}

// OwnColours are the water/sky and light colours behind colours "own", as #rrggbb.
type OwnColours struct {
	Background string `json:"background"`
	Light      string `json:"light"`
}

// DarkeningValue is the darkening, 100 when unset.
func (b Background) DarkeningValue() int {
	if b.Darkening == nil {
		return 100
	}
	return *b.Darkening
}

// SetDarkening stores v in a fresh pointer (Get hands out shallow copies).
func (b *Background) SetDarkening(v int) { b.Darkening = &v }

// ValidHexColour reports whether s is #rrggbb.
func ValidHexColour(s string) bool {
	if len(s) != 7 || s[0] != '#' {
		return false
	}
	for _, c := range s[1:] {
		if !(c >= '0' && c <= '9' || c >= 'a' && c <= 'f' || c >= 'A' && c <= 'F') {
			return false
		}
	}
	return true
}

// OneOf reports whether v is in list.
func OneOf(v string, list []string) bool {
	for _, x := range list {
		if v == x {
			return true
		}
	}
	return false
}

// normalise replaces anything missing or invalid (a hand-edited config) with
// its default and reports whether it changed.
func (b *Background) normalise() bool {
	changed := false
	fix := func(p *string, list []string, def string) {
		if !OneOf(*p, list) {
			*p, changed = def, true
		}
	}
	fix(&b.Kind, BackgroundKinds, "none")
	fix(&b.Pictures, BackgroundPictures, "landscape")
	fix(&b.Animation, BackgroundAnimations, "waves")
	fix(&b.Colours, BackgroundColours, "time")
	if !ValidHexColour(b.OwnColours.Background) {
		b.OwnColours.Background, changed = "#0a1f5c", true
	}
	if !ValidHexColour(b.OwnColours.Light) {
		b.OwnColours.Light, changed = "#4f8dff", true
	}
	if b.Darkening == nil || *b.Darkening < 0 || *b.Darkening > 100 {
		b.SetDarkening(100)
		changed = true
	}
	b.OwnColours.Background = lower(b.OwnColours.Background)
	b.OwnColours.Light = lower(b.OwnColours.Light)
	return changed
}

func lower(s string) string {
	out := []byte(s)
	for i, c := range out {
		if c >= 'A' && c <= 'Z' {
			out[i] = c + 32
		}
	}
	return string(out)
}

// CatalogConfig holds the query for TitanOS's public app catalog
// (server/lib/titancat). Model and Firmware have no default: the catalog is not
// fetched until both are set (the API answers 400 without a firmware).
type CatalogConfig struct {
	Market   string `json:"market"`
	Locale   string `json:"locale"`
	Model    string `json:"model"`
	Firmware string `json:"firmware"`
}

// Weather holds the location for the weather badge. Both must be set.
type Weather struct {
	Latitude  *float64 `json:"latitude,omitempty"`
	Longitude *float64 `json:"longitude,omitempty"`
}

// Set reports whether a usable location is configured.
func (w Weather) Set() bool {
	return w.Latitude != nil && w.Longitude != nil &&
		*w.Latitude >= -90 && *w.Latitude <= 90 && *w.Longitude >= -180 && *w.Longitude <= 180
}

// On reports whether the Cactarium launcher should replace the Home screen.
func (l Launcher) On() bool { return l.Enabled == nil || *l.Enabled }

// SetEnabled stores v in a fresh pointer (Get hands out shallow copies).
func (l *Launcher) SetEnabled(v bool) { l.Enabled = &v }

type JointSpace struct {
	Host      string `json:"host"`
	User      string `json:"user,omitempty"`
	Pass      string `json:"pass,omitempty"`
	AppSecret string `json:"app_secret,omitempty"`
}

type MQTT struct {
	Enabled         bool   `json:"enabled"`
	Host            string `json:"host"`
	Port            int    `json:"port"`
	User            string `json:"user,omitempty"`
	Pass            string `json:"pass,omitempty"`
	Prefix          string `json:"prefix"`
	DiscoveryPrefix string `json:"discovery_prefix"`
	Interval        int    `json:"interval"`
}

// Defaults returns a config with every default applied (no device id).
func Defaults() Config {
	c := Config{}
	c.applyDefaults()
	return c
}

// applyDefaults fills empty fields; it reports whether anything changed.
func (c *Config) applyDefaults() bool {
	changed := false
	def := DefaultProfile()
	setS := func(p *string, v string) {
		if *p == "" {
			*p, changed = v, true
		}
	}
	setS(&c.Name, "Philips TV")
	// Not 8080: Samba TV's cidclient holds 127.0.0.1:8080 on TPN256E firmware,
	// which blocks a wildcard bind on the same port.
	setS(&c.Listen, ":8090")
	setS(&c.JointSpace.Host, "127.0.0.1")
	setS(&c.MQTT.Prefix, "freetitan")
	setS(&c.MQTT.DiscoveryPrefix, "homeassistant")
	setS(&c.Launcher.Catalog.Market, "NL")
	setS(&c.Launcher.Catalog.Locale, "nl")
	setS(&c.Profile.Accent, def.Accent)
	setS(&c.Profile.Theme, def.Theme)
	setS(&c.Profile.Audio, def.Audio)
	setS(&c.Profile.TimeFormat, def.TimeFormat)
	setS(&c.Profile.DateFormat, def.DateFormat)
	if !OneOf(c.Profile.TimeFormat, TimeFormats) {
		c.Profile.TimeFormat, changed = def.TimeFormat, true
	}
	if !OneOf(c.Profile.DateFormat, DateFormats) {
		c.Profile.DateFormat, changed = def.DateFormat, true
	}
	if c.Profile.Background.normalise() {
		changed = true
	}
	if !ValidHexColour(c.Profile.Accent) {
		c.Profile.Accent, changed = def.Accent, true
	}
	if !OneOf(c.Profile.Theme, ProfileThemes) {
		c.Profile.Theme, changed = def.Theme, true
	}
	if !OneOf(c.Profile.Audio, AudioOutputs) {
		c.Profile.Audio, changed = def.Audio, true
	}
	c.Profile.Accent = lower(c.Profile.Accent)
	if c.Launcher.Enabled == nil {
		c.Launcher.SetEnabled(true)
		changed = true
	}
	if c.Launcher.Layer != "state" && c.Launcher.Layer != "page" {
		c.Launcher.Layer, changed = "page", true
	}
	if c.Launcher.Background.normalise() {
		changed = true
	}
	if c.MQTT.Port == 0 {
		c.MQTT.Port, changed = 1883, true
	}
	if c.MQTT.Interval <= 0 {
		c.MQTT.Interval, changed = 10, true
	}
	if c.HomeKit.Port == 0 {
		c.HomeKit.Port, changed = 51826, true
	}
	return changed
}

// newPin returns an 8-digit HomeKit setup code, avoiding the obvious weak
// codes HomeKit rejects.
func newPin() string {
	for {
		var b [4]byte
		if _, err := rand.Read(b[:]); err != nil {
			return "31415926"
		}
		n := (int(b[0])<<24 | int(b[1])<<16 | int(b[2])<<8 | int(b[3])) & 0x7fffffff
		pin := fmt.Sprintf("%08d", n%100000000)
		if pin == "12345678" {
			continue
		}
		same := true
		for i := 1; i < len(pin); i++ {
			if pin[i] != pin[0] {
				same = false
				break
			}
		}
		if !same {
			return pin
		}
	}
}

// Store holds the current config and persists changes.
type Store struct {
	path string
	mu   sync.Mutex
	cur  Config
}

// Open loads path. A missing file yields defaults (with a fresh device id),
// which are saved immediately.
func Open(path string) (*Store, error) {
	s := &Store{path: path}
	data, err := os.ReadFile(path)
	missing := errors.Is(err, os.ErrNotExist)
	if err != nil && !missing {
		return nil, err
	}
	if !missing {
		if err := json.Unmarshal(data, &s.cur); err != nil {
			return nil, err
		}
	}
	changed := s.cur.applyDefaults()
	if s.cur.DeviceID == "" {
		b := make([]byte, 4)
		if _, err := rand.Read(b); err != nil {
			return nil, err
		}
		s.cur.DeviceID, changed = hex.EncodeToString(b), true
	}
	if s.cur.HomeKit.Pin == "" {
		s.cur.HomeKit.Pin = newPin()
		changed = true
	}
	if missing || changed {
		if err := s.save(); err != nil {
			return nil, err
		}
	}
	return s, nil
}

// Path returns the file the store writes to.
func (s *Store) Path() string { return s.path }

// Get returns a copy of the current config.
func (s *Store) Get() Config {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.cur
}

// Update applies fn to a copy and saves; on save failure the change is dropped.
func (s *Store) Update(fn func(*Config)) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	next := s.cur
	fn(&next)
	next.applyDefaults()
	old := s.cur
	s.cur = next
	if err := s.save(); err != nil {
		s.cur = old
		return err
	}
	return nil
}

// save writes tmp + rename so a power cut never leaves a torn file.
func (s *Store) save() error {
	data, err := json.MarshalIndent(s.cur, "", "  ")
	if err != nil {
		return err
	}
	dir := filepath.Dir(s.path)
	tmp, err := os.CreateTemp(dir, ".config-*.tmp")
	if err != nil {
		return err
	}
	name := tmp.Name()
	defer os.Remove(name)
	if err := tmp.Chmod(0o600); err != nil {
		tmp.Close()
		return err
	}
	if _, err := tmp.Write(append(data, '\n')); err != nil {
		tmp.Close()
		return err
	}
	if err := tmp.Sync(); err != nil {
		tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	return os.Rename(name, s.path)
}
