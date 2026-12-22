package catalog

import (
	"os"
	"path/filepath"
	"testing"
)

func write(t *testing.T, body string) string {
	t.Helper()
	path := filepath.Join(t.TempDir(), "catalog.json")
	if err := os.WriteFile(path, []byte(body), 0o644); err != nil {
		t.Fatal(err)
	}
	return path
}

func TestLoadMissingIsEmpty(t *testing.T) {
	c, err := Load(filepath.Join(t.TempDir(), "none.json"))
	if err != nil {
		t.Fatal(err)
	}
	if len(c.Apps) != 0 {
		t.Fatalf("apps=%v", c.Apps)
	}
	if got := c.Sorted(); got == nil || len(got) != 0 {
		t.Fatalf("Sorted()=%v, want empty non-nil", got)
	}
}

func TestLoadSortsAndLooksUp(t *testing.T) {
	c, err := Load(write(t, `{"apps":[
		{"id":"settings","label":"Settings","kind":"action","target":"settings","order":90},
		{"id":"tv","label":"TV","kind":"native","target":"tv","order":0}
	]}`))
	if err != nil {
		t.Fatal(err)
	}
	got := c.Sorted()
	if len(got) != 2 || got[0].ID != "tv" || got[1].ID != "settings" {
		t.Fatalf("Sorted()=%+v", got)
	}
	if a, ok := c.Lookup("settings"); !ok || a.Kind != Action {
		t.Fatalf("Lookup(settings)=%+v ok=%v", a, ok)
	}
	if _, ok := c.Lookup("nope"); ok {
		t.Fatal("Lookup(nope) unexpectedly found")
	}
}

func TestValidateRejects(t *testing.T) {
	for name, body := range map[string]string{
		"duplicate id":     `{"apps":[{"id":"x","label":"X","kind":"native","target":"y"},{"id":"x","label":"X","kind":"native","target":"y"}]}`,
		"bad id":           `{"apps":[{"id":"Has Space","label":"X","kind":"native","target":"y"}]}`,
		"bad kind":         `{"apps":[{"id":"x","label":"X","kind":"bogus","target":"y"}]}`,
		"empty label":      `{"apps":[{"id":"x","label":"","kind":"native","target":"y"}]}`,
		"empty target":     `{"apps":[{"id":"x","label":"X","kind":"native","target":""}]}`,
		"bad web target":   `{"apps":[{"id":"x","label":"X","kind":"web","target":"file:///etc/passwd"}]}`,
		"bad web fallback": `{"apps":[{"id":"x","label":"X","kind":"native","target":"X","web":"javascript:alert(1)"}]}`,
		"bad accent":       `{"apps":[{"id":"x","label":"X","kind":"native","target":"X","accent":"red"}]}`,
		"empty featured":   `{"apps":[{"id":"x","label":"X","kind":"native","target":"X","featured":[{"title":""}]}]}`,
		"malformed json":   `{"apps":`,
	} {
		if _, err := Load(write(t, body)); err == nil {
			t.Errorf("%s: expected an error", name)
		}
	}
}
