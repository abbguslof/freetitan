package namlaunch

import (
	"context"
	"errors"
	"fmt"
	"net/url"
	"os"
	"os/exec"
	"strings"
	"time"
)

const (
	DefaultHelper     = "/etc/freetitan/bin/freetitan-nam"
	DefaultTimeout    = 15 * time.Second
	maxURLLength      = 4096
	libnamLibraryPath = "/mtd_apexe/board/lib/nlib:/mtd_apexe/board/lib"
)

type Launcher struct {
	Path    string
	Timeout time.Duration
}

func New(path string) *Launcher {
	if path == "" {
		path = DefaultHelper
	}
	return &Launcher{Path: path, Timeout: DefaultTimeout}
}

func (l *Launcher) Available() bool {
	if l == nil || l.Path == "" {
		return false
	}
	st, err := os.Stat(l.Path)
	return err == nil && st.Mode().IsRegular() && st.Mode()&0o111 != 0
}

func validateTarget(target string) error {
	if target == "" || len(target) > maxURLLength {
		return errors.New("invalid launch URL")
	}
	u, err := url.Parse(target)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
		return errors.New("launch URL must be http(s) with a host")
	}
	for _, r := range target {
		if r < 0x20 || r == 0x7f {
			return errors.New("launch URL contains control characters")
		}
	}
	return nil
}

func (l *Launcher) Open(target string) error {
	if !l.Available() {
		return errors.New("NAM launcher helper is not installed")
	}
	if err := validateTarget(target); err != nil {
		return err
	}
	timeout := l.Timeout
	if timeout <= 0 {
		timeout = DefaultTimeout
	}
	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()
	cmd := exec.CommandContext(ctx, l.Path, "launch")
	cmd.Stdin = strings.NewReader(target + "\n")
	cmd.Env = withLibraryPath(os.Environ())
	out, err := cmd.CombinedOutput()
	if err != nil {
		if ctx.Err() != nil {
			return fmt.Errorf("NAM launch timed out: %w", ctx.Err())
		}
		detail := strings.TrimSpace(string(out))
		if len(detail) > 256 {
			detail = detail[:256]
		}
		if detail == "" {
			return fmt.Errorf("NAM launch failed: %w", err)
		}
		return fmt.Errorf("NAM launch failed: %w: %s", err, detail)
	}
	return nil
}

func withLibraryPath(env []string) []string {
	prefix := "LD_LIBRARY_PATH="
	out := make([]string, 0, len(env)+1)
	var existing string
	for _, item := range env {
		if strings.HasPrefix(item, prefix) {
			existing = strings.TrimPrefix(item, prefix)
			continue
		}
		out = append(out, item)
	}
	value := libnamLibraryPath
	if existing != "" {
		value += ":" + existing
	}
	return append(out, prefix+value)
}
