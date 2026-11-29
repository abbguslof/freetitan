//go:build linux

package textinject

import (
	"errors"
	"testing"
	"unsafe"
)

func TestKeyMapLayout(t *testing.T) {
	for r, want := range map[rune]key{
		'a': {30, false}, 'z': {44, false}, 'A': {30, true}, 'Z': {44, true},
		'1': {2, false}, '!': {2, true}, '/': {53, false}, '?': {53, true},
		'\n': {keyEnter, false}, ' ': {keySpace, false},
	} {
		got, ok := keyMap[r]
		if !ok || got != want {
			t.Errorf("%q: got %v, want %v", r, got, want)
		}
	}
	if _, ok := keyMap['é']; ok {
		t.Fatal("accented character should not be mapped")
	}
}

func TestTypeRejectsUnsupportedBeforeTyping(t *testing.T) {
	// A zero Injector has no device; Type must refuse before touching it.
	if err := (&Injector{}).Type("café"); !errors.Is(err, ErrUnsupported) {
		t.Fatalf("err = %v", err)
	}
}

func TestInputEventSize(t *testing.T) {
	if size := unsafe.Sizeof(inputEvent{}); size != 16 && size != 24 {
		t.Fatalf("input_event is %d bytes, want 16 (32-bit) or 24 (64-bit)", size)
	}
}
