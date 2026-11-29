package routes

import (
	"errors"
	"path/filepath"
	"testing"

	"freetitan/lib/config"
	"freetitan/lib/jointspace"
)

type fakeInjector struct {
	typed string
	err   error
}

func (f *fakeInjector) Type(s string) error {
	if f.err != nil {
		return f.err
	}
	f.typed = s
	return nil
}

func TestTextUsesInjectorWithoutPairing(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "c.json"))
	if err != nil {
		t.Fatal(err)
	}
	inj := &fakeInjector{}
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", ""), TextInjector: inj, Version: "test"})
	if err := srv.Text("Hello TV"); err != nil {
		t.Fatal(err)
	}
	if inj.typed != "Hello TV" {
		t.Fatalf("typed %q", inj.typed)
	}
}

func TestTextFallsBackWhenInjectorFails(t *testing.T) {
	store, err := config.Open(filepath.Join(t.TempDir(), "c.json"))
	if err != nil {
		t.Fatal(err)
	}
	inj := &fakeInjector{err: errors.New("no device")}
	srv := New(Options{Store: store, JS: jointspace.New("127.0.0.1", "", ""), TextInjector: inj, Version: "test"})
	if err := srv.Text("hi"); !errors.Is(err, errNotPaired) {
		t.Fatalf("fallback error: %v", err)
	}
}
