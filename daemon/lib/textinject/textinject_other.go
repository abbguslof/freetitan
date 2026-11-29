//go:build !linux

// Package textinject has no implementation outside Linux; the TV is Linux.
package textinject

import "errors"

var (
	ErrUnsupported = errors.New("textinject: unsupported character")
	ErrUnavailable = errors.New("textinject: uinput is unavailable")
)

type Injector struct{}

func Open() (*Injector, error) { return nil, ErrUnavailable }

func (i *Injector) Type(string) error { return ErrUnavailable }

func (i *Injector) Close() error { return nil }
