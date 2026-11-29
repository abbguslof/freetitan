// Package homehook installs the FreeTitan loader into the TV's native Home page.
//
// The vendor boot script mounts /swdl/UI/page over the read-only PHI page when
// /swdl/UI exists. The installer copies that page, adds a loader, and labels
// the copy. The stock page stays as index.html.orig inside the copy.
package homehook

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

const defaultHookURL = "http://localhost:8088/phi-hook.js"

const loaderTemplate = `(function(){var n=0;function go(){if(n++>60)return;var s=document.createElement('script');s.src='HOOK_URL?_='+Date.now();s.async=true;s.onerror=function(){setTimeout(go,5000)};document.head.appendChild(s);}go();})();`

// Paths holds the native page and the writable overlay location.
type Paths struct {
	StockPage string
	UI        string
	Tmp       string
	HookURL   string
}

// Default returns the paths used on the TV.
func Default() Paths {
	return Paths{
		StockPage: "/mtd_apexe/board/mframework/webui/PHI/page",
		UI:        "/swdl/UI",
		Tmp:       "/swdl/UI.tmp",
		HookURL:   defaultHookURL,
	}
}

// Status reports the files the loader depends on.
type Status struct {
	PageCopy bool `json:"page_copy"`
	Loader   bool `json:"loader"`
	HookLine bool `json:"hook_line"`
}

// Installed reports whether the page copy carries the FreeTitan loader.
func (p Paths) Installed() bool {
	s := p.Status()
	return s.PageCopy && s.Loader && s.HookLine
}

// Status inspects the current page copy.
func (p Paths) Status() Status {
	page := p.page()
	_, indexErr := os.Stat(filepath.Join(page, "index.html"))
	_, loaderErr := os.Stat(filepath.Join(page, "freetitan-hook.js"))
	st := Status{PageCopy: indexErr == nil, Loader: loaderErr == nil}
	if st.PageCopy {
		if b, err := os.ReadFile(filepath.Join(page, "index.html")); err == nil {
			st.HookLine = strings.Contains(string(b), "freetitan-hook.js")
		}
	}
	return st
}

func (p Paths) page() string {
	return filepath.Join(p.UI, "page")
}

func (p Paths) hasStockPage() bool {
	st, err := os.Stat(filepath.Join(p.StockPage, "index.html"))
	return err == nil && !st.IsDir()
}

func run(name string, args ...string) error {
	out, err := exec.Command(name, args...).CombinedOutput()
	if err != nil {
		return fmt.Errorf("%s %s: %v: %s", name, strings.Join(args, " "), err, strings.TrimSpace(string(out)))
	}
	return nil
}

// Install copies the native page on the first run, then writes the loader and
// the script tag. It is idempotent.
func (p Paths) Install() error {
	page := p.page()
	if _, err := os.Stat(page); err != nil {
		if !p.hasStockPage() {
			return fmt.Errorf("stock Home page not found at %s", p.StockPage)
		}
		if err := run("rm", "-rf", p.Tmp); err != nil {
			return err
		}
		if err := run("mkdir", "-p", p.Tmp); err != nil {
			return err
		}
		if err := run("cp", "-a", p.StockPage, filepath.Join(p.Tmp, "page")); err != nil {
			return err
		}
		if err := run("cp", "-a", filepath.Join(p.Tmp, "page", "index.html"), filepath.Join(p.Tmp, "page", "index.html.orig")); err != nil {
			return err
		}
		_ = run("chcon", "-R", "-t", "default_t", filepath.Join(p.Tmp, "page"))
		if err := run("rm", "-rf", p.UI); err != nil {
			return err
		}
		if err := run("mv", p.Tmp, p.UI); err != nil {
			return err
		}
	} else if _, err := os.Stat(filepath.Join(page, "index.html.orig")); err != nil {
		if err := run("cp", "-a", filepath.Join(page, "index.html"), filepath.Join(page, "index.html.orig")); err != nil {
			return err
		}
	}

	indexPath := filepath.Join(page, "index.html")
	body, err := os.ReadFile(indexPath)
	if err != nil {
		return err
	}
	if strings.Contains(string(body), "phi-hook.js") {
		return errors.New("the Home page already carries a phi-hook.js hook; remove it first")
	}
	if err := os.WriteFile(filepath.Join(page, "freetitan-hook.js"), []byte(p.loader()), 0o644); err != nil {
		return err
	}
	if !strings.Contains(string(body), "freetitan-hook.js") {
		if strings.Count(string(body), "</body>") != 1 {
			return errors.New("expected exactly one </body> in the Home page")
		}
		body = []byte(strings.Replace(string(body), "</body>", `<script src="freetitan-hook.js"></script></body>`, 1))
		if err := os.WriteFile(indexPath, body, 0o644); err != nil {
			return err
		}
	}
	_ = run("chcon", "-R", "-t", "default_t", page)
	return nil
}

// Remove moves the page copy out of the vendor path. A cold boot restores the
// stock page.
func (p Paths) Remove() error {
	if _, err := os.Stat(p.UI); err == nil {
		stamp := time.Now().UTC().Format("20060102T150405Z")
		if err := run("mv", p.UI, p.UI+".off-"+stamp); err != nil {
			return err
		}
	}
	return run("rm", "-rf", p.Tmp)
}

func (p Paths) loader() string {
	url := p.HookURL
	if url == "" {
		url = defaultHookURL
	}
	return strings.ReplaceAll(loaderTemplate, "HOOK_URL", url)
}
