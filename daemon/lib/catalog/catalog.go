// Package catalog is FreeTitan's app catalog: the manifest library that the
// dashboard, the phone remote and the first-run wizard build their rows from.
//
// An entry is one launchable tile. Kind native launches an installed TV app or
// input, kind web opens a URL, and kind action runs a daemon/UI action such as
// settings or Ambilight. Caps lists capability flags a tile needs; the UI hides
// or disables it when the daemon does not report them, so a stock TV still gets
// a working dashboard.
package catalog

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"regexp"
	"sort"
	"strings"
)

// Kind is how a tile launches.
type Kind string

const (
	Native Kind = "native" // launch an installed TV app or input by code
	Web    Kind = "web"    // open a URL in the TV browser
	Action Kind = "action" // run a daemon/UI action
)

// Kinds is every valid Kind.
var Kinds = []Kind{Native, Web, Action}

// appIDRE is what an app id may look like. It is also the stable key the UI and
// settings store use, so keep it URL- and JSON-safe.
var appIDRE = regexp.MustCompile(`^[a-z0-9][a-z0-9._-]{0,63}$`)

// App is one catalog entry.
type App struct {
	ID     string   `json:"id"`
	Label  string   `json:"label"`
	Icon   string   `json:"icon,omitempty"`
	Kind   Kind     `json:"kind"`
	Target string   `json:"target,omitempty"`
	Args   []string `json:"args,omitempty"`
	// Rows names the rows a tile belongs to (for example "home" or "apps").
	Rows []string `json:"rows,omitempty"`
	// Caps lists capability flags the tile needs; empty means always available.
	Caps []string `json:"caps,omitempty"`
	// Order is the intended position; ties sort by ID.
	Order int `json:"order,omitempty"`
	// Hidden keeps an entry in the catalog but out of normal rows.
	Hidden bool `json:"hidden,omitempty"`
}

// ValidID reports whether s can be an app id. The settings layer uses it to
// validate a profile's chosen ids before they reach the catalog.
func ValidID(s string) bool { return appIDRE.MatchString(s) }

// Validate reports the first problem with the entry.
func (a App) Validate() error {
	if !ValidID(a.ID) {
		return fmt.Errorf("app %q: id must match %s", a.ID, appIDRE.String())
	}
	if strings.TrimSpace(a.Label) == "" {
		return fmt.Errorf("app %q: label required", a.ID)
	}
	if !validKind(a.Kind) {
		return fmt.Errorf("app %q: kind %q is not native, web or action", a.ID, a.Kind)
	}
	if strings.TrimSpace(a.Target) == "" {
		return fmt.Errorf("app %q: target required for kind %s", a.ID, a.Kind)
	}
	return nil
}

func validKind(k Kind) bool {
	for _, x := range Kinds {
		if k == x {
			return true
		}
	}
	return false
}

// Catalog is a list of entries.
type Catalog struct {
	Apps []App `json:"apps"`
}

// Validate reports duplicate ids and the first invalid entry.
func (c *Catalog) Validate() error {
	seen := make(map[string]bool, len(c.Apps))
	for i := range c.Apps {
		a := c.Apps[i]
		if err := a.Validate(); err != nil {
			return err
		}
		if seen[a.ID] {
			return fmt.Errorf("duplicate app id %q", a.ID)
		}
		seen[a.ID] = true
	}
	return nil
}

// Sorted returns a copy ordered by Order then ID. The result is never nil so
// JSON encodes an empty list, not null.
func (c *Catalog) Sorted() []App {
	out := append([]App{}, c.Apps...)
	sort.SliceStable(out, func(i, j int) bool {
		if out[i].Order != out[j].Order {
			return out[i].Order < out[j].Order
		}
		return out[i].ID < out[j].ID
	})
	return out
}

// Lookup returns the entry with id.
func (c *Catalog) Lookup(id string) (App, bool) {
	for _, a := range c.Apps {
		if a.ID == id {
			return a, true
		}
	}
	return App{}, false
}

// Load reads a catalog. A missing file or empty path is an empty catalog, not an
// error; a malformed or invalid file is an error so a bad seed is noticed.
func Load(path string) (*Catalog, error) {
	c := &Catalog{}
	if path == "" {
		return c, nil
	}
	data, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		return c, nil
	}
	if err != nil {
		return nil, err
	}
	if err := json.Unmarshal(data, c); err != nil {
		return nil, fmt.Errorf("%s: %w", path, err)
	}
	if err := c.Validate(); err != nil {
		return nil, fmt.Errorf("%s: %w", path, err)
	}
	return c, nil
}
