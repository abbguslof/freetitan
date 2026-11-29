package caps

import (
	"os"
	"path/filepath"
	"testing"
)

func write(t *testing.T, body string) string {
	t.Helper()
	path := filepath.Join(t.TempDir(), "caps.json")
	if err := os.WriteFile(path, []byte(body), 0o644); err != nil {
		t.Fatal(err)
	}
	return path
}

func TestLoadMissingIsStock(t *testing.T) {
	c, err := Load(filepath.Join(t.TempDir(), "none.json"))
	if err != nil {
		t.Fatal(err)
	}
	if c.Level != Stock || c.Safe() || c.Has("kernel_rw") {
		t.Fatalf("%+v", c)
	}
	if c.Flags == nil {
		t.Fatal("Flags should be normalized to an empty map")
	}
}

func TestLoadRuntimeAndGate(t *testing.T) {
	c, err := Load(write(t, `{"level":3.5,"flags":{"custom_nfsb_mount":true,"kernel_rw":false}}`))
	if err != nil {
		t.Fatal(err)
	}
	if c.Level != Runtime || !c.Safe() {
		t.Fatalf("%+v", c)
	}
	if !c.Has("custom_nfsb_mount") || c.Has("kernel_rw") {
		t.Fatalf("flags=%v", c.Flags)
	}
}

func TestValidateRejects(t *testing.T) {
	for name, body := range map[string]string{
		"level above range": `{"level":6}`,
		"level below range": `{"level":-1}`,
		"unknown flag":      `{"level":3,"flags":{"nope":true}}`,
		"malformed json":    `{"level":`,
	} {
		if _, err := Load(write(t, body)); err == nil {
			t.Errorf("%s: expected an error", name)
		}
	}
}
