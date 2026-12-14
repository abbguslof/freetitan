package namlaunch

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func writeScript(t *testing.T, body string) (string, string) {
	t.Helper()
	dir := t.TempDir()
	path := filepath.Join(dir, "freetitan-nam")
	capture := filepath.Join(dir, "captured")
	script := strings.ReplaceAll(body, "@CAPTURE@", capture)
	if err := os.WriteFile(path, []byte("#!/bin/sh\n"+script+"\n"), 0o755); err != nil {
		t.Fatal(err)
	}
	return path, capture
}

func TestOpenPassesURLOnStdin(t *testing.T) {
	path, capture := writeScript(t, `cat > @CAPTURE@`)
	l := New(path)
	if !l.Available() {
		t.Fatal("helper must be available")
	}
	if err := l.Open("http://127.0.0.1:8088/admin/"); err != nil {
		t.Fatal(err)
	}
	got, err := os.ReadFile(capture)
	if err != nil {
		t.Fatal(err)
	}
	if string(got) != "http://127.0.0.1:8088/admin/\n" {
		t.Fatalf("stdin=%q", got)
	}
}

func TestOpenRejectsInvalidURLs(t *testing.T) {
	path, capture := writeScript(t, `cat > @CAPTURE@`)
	l := New(path)
	for _, target := range []string{
		"",
		"/admin/",
		"file:///etc/passwd",
		"http://",
		"http://example.com/\nnext",
		"ftp://example.com/",
		"http://example.com/" + strings.Repeat("a", maxURLLength),
	} {
		if err := l.Open(target); err == nil {
			t.Errorf("accepted %q", target)
		}
	}
	if _, err := os.Stat(capture); !os.IsNotExist(err) {
		t.Fatal("helper ran for an invalid URL")
	}
}

func TestOpenReportsHelperFailure(t *testing.T) {
	path, _ := writeScript(t, `echo "generic shortcut is not ready (state 0)" >&2; exit 1`)
	l := New(path)
	err := l.Open("http://127.0.0.1:8088/")
	if err == nil || !strings.Contains(err.Error(), "state 0") {
		t.Fatalf("error=%v", err)
	}
}

func TestOpenMissingHelper(t *testing.T) {
	l := New(filepath.Join(t.TempDir(), "missing"))
	if l.Available() {
		t.Fatal("missing helper reported available")
	}
	if err := l.Open("http://127.0.0.1:8088/"); err == nil || !strings.Contains(err.Error(), "not installed") {
		t.Fatalf("error=%v", err)
	}
}

func TestOpenTimeout(t *testing.T) {
	path, _ := writeScript(t, `sleep 2`)
	l := New(path)
	l.Timeout = 50 * time.Millisecond
	if err := l.Open("http://127.0.0.1:8088/"); err == nil || !strings.Contains(err.Error(), "timed out") {
		t.Fatalf("error=%v", err)
	}
}

func TestLibraryPathIsPrepended(t *testing.T) {
	env := withLibraryPath([]string{"HOME=/tmp", "LD_LIBRARY_PATH=/x"})
	last := env[len(env)-1]
	if last != "LD_LIBRARY_PATH="+libnamLibraryPath+":/x" {
		t.Fatalf("env=%v", env)
	}
}
