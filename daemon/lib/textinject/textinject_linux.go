//go:build linux

// Package textinject types on the TV through a Linux uinput virtual keyboard.
// It does not use the TitanOS cloud UI, so it keeps working after the cloud
// shell is blocked. Only ASCII is mapped; callers can fall back to the
// firmware's own text endpoint for anything else.
package textinject

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"sync"
	"time"
	"unsafe"

	"golang.org/x/sys/unix"
)

var (
	// ErrUnsupported means the string contains a character this keyboard
	// cannot type. Nothing is typed in that case.
	ErrUnsupported = errors.New("textinject: unsupported character")
	// ErrUnavailable means no uinput device could be created.
	ErrUnavailable = errors.New("textinject: uinput is unavailable")
)

const (
	evSyn = 0
	evKey = 1

	keyLeftShift = 42
	keyEnter     = 28
	keyTab       = 15
	keySpace     = 57

	uiSetEvBit   = 0x40045564
	uiSetKeyBit  = 0x40045565
	uiDevCreate  = 0x5501
	uiDevDestroy = 0x5502
	uiDevSetup   = 0x405c5503

	busUSB = 0x03
)

type inputID struct {
	BusType, Vendor, Product, Version uint16
}

type uinputSetup struct {
	ID           inputID
	Name         [80]byte
	FFEffectsMax uint32
}

// inputEvent matches struct input_event on both 32-bit arm and 64-bit amd64;
// unix.Timeval follows the architecture, so unsafe.Sizeof is the kernel's size.
type inputEvent struct {
	Time  unix.Timeval
	Type  uint16
	Code  uint16
	Value int32
}

type key struct {
	code  uint16
	shift bool
}

// keyMap is the US ASCII layout. Shifted punctuation reuses the unshifted key
// with Shift held, exactly like a physical keyboard.
var keyMap = func() map[rune]key {
	m := map[rune]key{
		'\n': {keyEnter, false}, '\r': {keyEnter, false}, '\t': {keyTab, false}, ' ': {keySpace, false},
		'a': {30, false}, 'b': {48, false}, 'c': {46, false}, 'd': {32, false}, 'e': {18, false},
		'f': {33, false}, 'g': {34, false}, 'h': {35, false}, 'i': {23, false}, 'j': {36, false},
		'k': {37, false}, 'l': {38, false}, 'm': {50, false}, 'n': {49, false}, 'o': {24, false},
		'p': {25, false}, 'q': {16, false}, 'r': {19, false}, 's': {31, false}, 't': {20, false},
		'u': {22, false}, 'v': {47, false}, 'w': {17, false}, 'x': {45, false}, 'y': {21, false},
		'z': {44, false},
		'1': {2, false}, '2': {3, false}, '3': {4, false}, '4': {5, false}, '5': {6, false},
		'6': {7, false}, '7': {8, false}, '8': {9, false}, '9': {10, false}, '0': {11, false},
		'-': {12, false}, '=': {13, false}, '[': {26, false}, ']': {27, false},
		';': {39, false}, '\'': {40, false}, '`': {41, false}, '\\': {43, false},
		',': {51, false}, '.': {52, false}, '/': {53, false},
		'!': {2, true}, '@': {3, true}, '#': {4, true}, '$': {5, true}, '%': {6, true},
		'^': {7, true}, '&': {8, true}, '*': {9, true}, '(': {10, true}, ')': {11, true},
		'_': {12, true}, '+': {13, true}, '{': {26, true}, '}': {27, true},
		':': {39, true}, '"': {40, true}, '~': {41, true}, '|': {43, true},
		'<': {51, true}, '>': {52, true}, '?': {53, true},
	}
	for r := 'a'; r <= 'z'; r++ {
		k := m[r]
		m[r-32] = key{k.code, true}
	}
	return m
}()

// Injector owns the uinput device.
type Injector struct {
	f  *os.File
	mu sync.Mutex
}

func openUinput() (*os.File, error) {
	return os.OpenFile("/dev/uinput", os.O_WRONLY|unix.O_NONBLOCK, 0)
}

// Open creates the virtual keyboard. It needs /dev/uinput and permission to
// use it; the daemon runs as root on the TV. On a stock boot the uinput module
// and its devtmpfs node may not exist yet, so try to bring them up once.
func Open() (*Injector, error) {
	f, err := openUinput()
	if err != nil && errors.Is(err, os.ErrNotExist) {
		_ = exec.Command("modprobe", "uinput").Run()
		time.Sleep(150 * time.Millisecond)
		if _, statErr := os.Stat("/dev/uinput"); statErr != nil {
			// The standard misc device: 10:223.
			_ = unix.Mknod("/dev/uinput", unix.S_IFCHR|0o600, int(unix.Mkdev(10, 223)))
		}
		f, err = openUinput()
	}
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrUnavailable, err)
	}
	fd := f.Fd()
	for _, v := range []int{evSyn, evKey} {
		if err := unix.IoctlSetInt(int(fd), uiSetEvBit, v); err != nil {
			f.Close()
			return nil, fmt.Errorf("%w: enable event type: %v", ErrUnavailable, err)
		}
	}
	seen := map[uint16]bool{}
	for _, k := range keyMap {
		if seen[k.code] {
			continue
		}
		seen[k.code] = true
		if err := unix.IoctlSetInt(int(fd), uiSetKeyBit, int(k.code)); err != nil {
			f.Close()
			return nil, fmt.Errorf("%w: enable key: %v", ErrUnavailable, err)
		}
	}
	if !seen[keyLeftShift] {
		if err := unix.IoctlSetInt(int(fd), uiSetKeyBit, keyLeftShift); err != nil {
			f.Close()
			return nil, fmt.Errorf("%w: enable shift: %v", ErrUnavailable, err)
		}
	}
	setup := uinputSetup{ID: inputID{BusType: busUSB, Vendor: 1, Product: 1, Version: 1}}
	copy(setup.Name[:], "FreeTitan keyboard")
	// UI_DEV_SETUP is new enough for the TV's 6.1 kernel; if an older kernel
	// rejects it, creating the device without a name is still useful.
	_ = ioctl(fd, uiDevSetup, unsafe.Pointer(&setup))
	if err := ioctl(fd, uiDevCreate, nil); err != nil {
		f.Close()
		return nil, fmt.Errorf("%w: create device: %v", ErrUnavailable, err)
	}
	return &Injector{f: f}, nil
}

func ioctl(fd uintptr, req uint, arg unsafe.Pointer) error {
	_, _, errno := unix.Syscall(unix.SYS_IOCTL, fd, uintptr(req), uintptr(arg))
	if errno != 0 {
		return errno
	}
	return nil
}

// Type types s. It validates the whole string first so an unsupported rune
// never leaves half of the text on screen.
func (i *Injector) Type(s string) error {
	for _, r := range s {
		if _, ok := keyMap[r]; !ok {
			return fmt.Errorf("%w: %q", ErrUnsupported, r)
		}
	}
	i.mu.Lock()
	defer i.mu.Unlock()
	for _, r := range s {
		k := keyMap[r]
		if k.shift {
			if err := i.emit(keyLeftShift, 1); err != nil {
				return err
			}
		}
		if err := i.emit(k.code, 1); err != nil {
			return err
		}
		if err := i.emit(k.code, 0); err != nil {
			return err
		}
		if k.shift {
			if err := i.emit(keyLeftShift, 0); err != nil {
				return err
			}
		}
		if err := i.emit(evSyn, 0); err != nil {
			return err
		}
	}
	return nil
}

func (i *Injector) emit(code uint16, value int32) error {
	ev := inputEvent{Type: evKey, Code: code, Value: value}
	if code == evSyn {
		ev.Type = evSyn
	}
	buf := (*[unsafe.Sizeof(ev)]byte)(unsafe.Pointer(&ev))
	_, err := i.f.Write(buf[:])
	return err
}

// Close destroys the virtual device.
func (i *Injector) Close() error {
	i.mu.Lock()
	defer i.mu.Unlock()
	if i.f == nil {
		return nil
	}
	_ = ioctl(i.f.Fd(), uiDevDestroy, nil)
	err := i.f.Close()
	i.f = nil
	return err
}
