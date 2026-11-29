package homehook

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func testPaths(t *testing.T) Paths {
	t.Helper()
	root := t.TempDir()
	stock := filepath.Join(root, "stock")
	if err := os.MkdirAll(stock, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(stock, "index.html"), []byte("<html><body>stock</body></html>"), 0o644); err != nil {
		t.Fatal(err)
	}
	return Paths{
		StockPage: stock,
		UI:        filepath.Join(root, "swdl", "UI"),
		Tmp:       filepath.Join(root, "swdl", "UI.tmp"),
		HookURL:   "http://localhost:8088/phi-hook.js",
	}
}

func TestInstallUpdateRemove(t *testing.T) {
	p := testPaths(t)
	if p.Installed() {
		t.Fatal("fresh paths must not report installed")
	}
	if err := p.Install(); err != nil {
		t.Fatal(err)
	}
	if !p.Installed() {
		t.Fatalf("not installed: %+v", p.Status())
	}
	page := filepath.Join(p.UI, "page")
	body, err := os.ReadFile(filepath.Join(page, "index.html"))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(body), `<script src="freetitan-hook.js"></script>`) {
		t.Fatalf("loader not injected: %s", body)
	}
	if _, err := os.Stat(filepath.Join(page, "index.html.orig")); err != nil {
		t.Fatal("backup missing")
	}
	loader, err := os.ReadFile(filepath.Join(page, "freetitan-hook.js"))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(loader), "http://localhost:8088/phi-hook.js") {
		t.Fatalf("loader URL: %s", loader)
	}
	// Idempotent.
	if err := p.Install(); err != nil {
		t.Fatal(err)
	}
	if err := p.Remove(); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(p.UI); !os.IsNotExist(err) {
		t.Fatal("page copy still present after remove")
	}
}
