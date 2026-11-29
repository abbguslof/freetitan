// Package caps is the capability contract between the TV's jailbreak level and
// the rest of FreeTitan. The daemon reads it and serves it; the UI gates
// features on it. It is derived at boot and lives in tmpfs so a stale file can
// never outlive the kernel state it describes.
package caps

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
)

// The Philips Titan ladder, as reported by the toolkit.
const (
	Stock   = 0.0
	Root    = 1.0
	Persist = 2.0 // permissive SELinux + custom chroot userspace
	Kernel  = 3.0 // unsigned module carrier
	Runtime = 3.5 // reusable kernel read/write/call primitives
	Boot    = 4.0 // boot-chain control
	Secure  = 5.0 // secure world / DRM keys
)

// Known lists every capability flag and whether it is safe (no kernel writes).
// Safe flags may be enabled at Persist or later; gated flags need Runtime and
// are never enabled implicitly. Unknown flags are rejected so a typo cannot
// silently grant a feature.
var Known = map[string]bool{
	// Safe: runtime userspace or device ioctls, reversible on reboot.
	"custom_nfsb_mount": true,
	"hw_backlight":      true,
	"hw_ambilight":      true,
	"hw_hdmi":           true,
	"hw_tuner":          true,
	// Gated: kernel writes. Off unless an operator opts in at Runtime.
	"kernel_rw":      false,
	"verifier_patch": false,
}

// Caps is the boot-derived capability state.
type Caps struct {
	Level float64         `json:"level"`
	Flags map[string]bool `json:"flags,omitempty"`
}

// Has reports whether flag is enabled. Unknown flags are false.
func (c Caps) Has(flag string) bool { return c.Flags[flag] }

// Safe reports whether the runtime-userspace tier is present.
func (c Caps) Safe() bool { return c.Level >= Persist }

// Valid reports whether the level is in range and every flag is known.
func (c Caps) Valid() error {
	if c.Level < Stock || c.Level > Secure {
		return fmt.Errorf("level %v out of range %v..%v", c.Level, Stock, Secure)
	}
	for f := range c.Flags {
		if _, ok := Known[f]; !ok {
			return fmt.Errorf("unknown capability %q", f)
		}
	}
	return nil
}

// normalize makes the flag map non-nil so JSON encodes {} not null.
func (c *Caps) normalize() {
	if c.Flags == nil {
		c.Flags = map[string]bool{}
	}
}

// Load reads the contract. A missing file or empty path means stock (level 0,
// no flags); a malformed or invalid file is an error, and the caller keeps the
// stock value.
func Load(path string) (Caps, error) {
	c := Caps{}
	c.normalize()
	if path == "" {
		return c, nil
	}
	data, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		return c, nil
	}
	if err != nil {
		return c, err
	}
	if err := json.Unmarshal(data, &c); err != nil {
		return Caps{}, fmt.Errorf("%s: %w", path, err)
	}
	c.normalize()
	if err := c.Valid(); err != nil {
		return Caps{}, fmt.Errorf("%s: %w", path, err)
	}
	return c, nil
}
