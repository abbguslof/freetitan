package routes

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"freetitan/lib/config"
)

// Owner-uploaded Home backgrounds. Pictures are content-addressed under
// <config dir>/var/home-backgrounds/<sha256[:16]>.jpg|png and served at
// /backgrounds/<name> without a token: an <img> on the TV and the phone
// cannot send an auth header, and the name is unguessable. The API that
// lists and changes them stays authenticated.

const (
	backgroundMaxBytes  = 8 << 20
	backgroundMaxWidth  = 1920
	backgroundMaxHeight = 1080
)

var backgroundNameRE = regexp.MustCompile(`^[a-f0-9]{32}\.(jpg|png)$`)

type backgroundPicture struct {
	ID  string `json:"id"`
	URL string `json:"url"`
}

func (s *Server) backgroundRoot() string {
	return filepath.Join(filepath.Dir(s.store.Path()), "var", "home-backgrounds")
}

func (s *Server) backgroundExists(id string) bool {
	for _, ext := range []string{"jpg", "png"} {
		if st, err := os.Stat(filepath.Join(s.backgroundRoot(), id+"."+ext)); err == nil && st.Mode().IsRegular() {
			return true
		}
	}
	return false
}

func (s *Server) backgroundPictures() ([]backgroundPicture, error) {
	entries, err := os.ReadDir(s.backgroundRoot())
	if errors.Is(err, os.ErrNotExist) {
		return []backgroundPicture{}, nil
	}
	if err != nil {
		return nil, err
	}
	pics := make([]backgroundPicture, 0, len(entries))
	for _, e := range entries {
		name := e.Name()
		if !backgroundNameRE.MatchString(name) || !e.Type().IsRegular() {
			continue
		}
		pics = append(pics, backgroundPicture{ID: strings.TrimSuffix(name, filepath.Ext(name)), URL: "/backgrounds/" + name})
	}
	sort.Slice(pics, func(i, j int) bool { return pics[i].ID < pics[j].ID })
	return pics, nil
}

func (s *Server) handleBackgroundsGet(w http.ResponseWriter, r *http.Request) {
	pics, err := s.backgroundPictures()
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"pictures": pics})
}

func (s *Server) handleBackgroundUpload(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, backgroundMaxBytes)
	data, err := io.ReadAll(r.Body)
	if err != nil {
		var mbe *http.MaxBytesError
		if errors.As(err, &mbe) {
			writeErr(w, http.StatusRequestEntityTooLarge, "the picture must be at most 8 MB")
		} else {
			writeErr(w, http.StatusBadRequest, "the upload did not complete")
		}
		return
	}
	cfg, format, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || cfg.Width < 1 || cfg.Height < 1 {
		writeErr(w, http.StatusBadRequest, "choose a JPEG or PNG picture")
		return
	}
	if cfg.Width > backgroundMaxWidth || cfg.Height > backgroundMaxHeight {
		writeErr(w, http.StatusBadRequest, "the picture must be at most 1920 x 1080 pixels")
		return
	}
	ext := ""
	switch format {
	case "jpeg":
		ext = "jpg"
	case "png":
		ext = "png"
	default:
		writeErr(w, http.StatusBadRequest, "choose a JPEG or PNG picture")
		return
	}
	// Full decode only after the size check: it catches a truncated file, and
	// the daemon's 48 MiB heap can afford a 1920x1080 picture but not a huge one.
	if _, _, err := image.Decode(bytes.NewReader(data)); err != nil {
		writeErr(w, http.StatusBadRequest, "choose a JPEG or PNG picture")
		return
	}
	sum := sha256.Sum256(data)
	id := hex.EncodeToString(sum[:16])
	dir := s.backgroundRoot()
	if err := os.MkdirAll(dir, 0o700); err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	name := id + "." + ext
	path := filepath.Join(dir, name)
	if st, err := os.Stat(path); err != nil || !st.Mode().IsRegular() {
		if err := writeFileAtomic(path, data); err != nil {
			writeErr(w, http.StatusInternalServerError, err.Error())
			return
		}
	}
	writeJSON(w, http.StatusOK, backgroundPicture{ID: id, URL: "/backgrounds/" + name})
}

func (s *Server) handleBackgroundRemove(w http.ResponseWriter, r *http.Request) {
	var b struct {
		ID string `json:"id"`
	}
	if !decode(w, r, &b) {
		return
	}
	if !config.ValidPictureID(b.ID) {
		fail(w, errBad("unknown background picture"))
		return
	}
	for _, ext := range []string{"jpg", "png"} {
		if err := os.Remove(filepath.Join(s.backgroundRoot(), b.ID+"."+ext)); err != nil && !errors.Is(err, os.ErrNotExist) {
			writeErr(w, http.StatusInternalServerError, err.Error())
			return
		}
	}
	// Forget it from the rotation too.
	if err := s.store.Update(func(c *config.Config) {
		kept := make([]string, 0, len(c.Profile.Background.Pictures))
		for _, id := range c.Profile.Background.Pictures {
			if id != b.ID {
				kept = append(kept, id)
			}
		}
		c.Profile.Background.Pictures = kept
	}); err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	pics, err := s.backgroundPictures()
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"pictures": pics})
}

// handleBackgroundImage serves one uploaded picture. The name is a content
// hash plus a known extension, so it can be served without the token.
func (s *Server) handleBackgroundImage(w http.ResponseWriter, r *http.Request) {
	name := strings.TrimPrefix(r.URL.Path, "/backgrounds/")
	if !backgroundNameRE.MatchString(name) {
		http.NotFound(w, r)
		return
	}
	path := filepath.Join(s.backgroundRoot(), name)
	if st, err := os.Stat(path); err != nil || !st.Mode().IsRegular() {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	http.ServeFile(w, r, path)
}

// validateProfileBackground checks a merged background preference, including
// that every chosen picture is still on disk.
func (s *Server) validateProfileBackground(b config.ProfileBackground) error {
	if !config.OneOf(b.Mode, config.BackgroundModes) {
		return errBad("background mode must be builtin, static, random or order")
	}
	if !config.ValidBackgroundInterval(b.Interval) {
		return errBad("background interval must be one of 15, 30, 60, 180, 300, 1800 or 86400 seconds")
	}
	if len(b.Pictures) > 100 {
		return errBad("background pictures: at most 100")
	}
	for _, id := range b.Pictures {
		if !config.ValidPictureID(id) {
			return errBad("background picture id is invalid")
		}
		if !s.backgroundExists(id) {
			return errBad("background picture " + id + " is missing")
		}
	}
	if b.Mode != "builtin" && len(b.Pictures) == 0 {
		return errBad("choose at least one background picture for this mode")
	}
	return nil
}
