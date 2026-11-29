package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"sync"
	"sync/atomic"
	"time"

	"github.com/brutella/hap"
	"github.com/brutella/hap/accessory"
	"github.com/brutella/hap/characteristic"
	"github.com/brutella/hap/service"

	"freetitan/lib/config"
	"freetitan/lib/routes"
)

// homeKitBridge owns the HAP server and its running state so /api/settings can
// report the truth after a bind failure.
type homeKitBridge struct {
	server  *hap.Server
	running atomic.Bool

	mu  sync.Mutex
	err string
}

func (b *homeKitBridge) setErr(err error) {
	if err == nil {
		return
	}
	b.mu.Lock()
	b.err = err.Error()
	b.mu.Unlock()
}

func (b *homeKitBridge) errorText() string {
	b.mu.Lock()
	defer b.mu.Unlock()
	return b.err
}

// startHomeKit advertises the TV as a HomeKit Television: power, mute, volume
// and the tuner/HDMI inputs. It never touches the boot chain or DRM; it is a
// local control surface over the same JointSpace commands the dashboard uses.
func startHomeKit(ctx context.Context, store *config.Store, tv *routes.Server, version string) (*homeKitBridge, error) {
	cfg := store.Get()
	if !cfg.HomeKit.On() {
		return nil, nil
	}
	a := accessory.NewTelevision(accessory.Info{
		Name:         cfg.Name,
		SerialNumber: cfg.DeviceID,
		Manufacturer: "FreeTitan",
		Model:        "Titan OS TV",
		Firmware:     version,
	})
	if cfg.Name != "" {
		a.Television.ConfiguredName.SetValue(cfg.Name)
	}
	a.Television.Active.SetValue(characteristic.ActiveActive)
	a.Television.ActiveIdentifier.SetMinValue(1)
	a.Television.ActiveIdentifier.SetMaxValue(5)
	a.Television.ActiveIdentifier.SetValue(1)

	inputs := []struct {
		hapID  int
		typeID int
		name   string
		typ    int
	}{
		{1, 6, "TV", characteristic.InputSourceTypeTuner},
		{2, 2, "HDMI 1", characteristic.InputSourceTypeHdmi},
		{3, 3, "HDMI 2", characteristic.InputSourceTypeHdmi},
		{4, 4, "HDMI 3", characteristic.InputSourceTypeHdmi},
		{5, 5, "HDMI 4", characteristic.InputSourceTypeHdmi},
	}
	typeByHap := make(map[int]int, len(inputs))
	for _, in := range inputs {
		src := service.NewInputSource()
		src.ConfiguredName.SetValue(in.name)
		src.InputSourceType.SetValue(in.typ)
		src.IsConfigured.SetValue(characteristic.IsConfiguredConfigured)
		src.CurrentVisibilityState.SetValue(characteristic.CurrentVisibilityStateShown)
		id := characteristic.NewIdentifier()
		id.SetValue(in.hapID)
		src.AddC(id.C)
		a.AddS(src.S)
		a.Television.AddS(src.S)
		typeByHap[in.hapID] = in.typeID
	}

	a.Television.Active.OnValueRemoteUpdate(func(v int) {
		_ = tv.SetPower(v == characteristic.ActiveActive)
	})
	a.Television.ActiveIdentifier.OnValueRemoteUpdate(func(id int) {
		if typeID, ok := typeByHap[id]; ok {
			_ = tv.SetSource(typeID)
		}
	})

	volume := characteristic.NewVolume()
	volume.SetMinValue(0)
	volume.SetMaxValue(100)
	volume.SetValue(50)
	a.Speaker.AddC(volume.C)
	a.Speaker.Mute.OnValueRemoteUpdate(func(muted bool) {
		_ = tv.SetMuted(muted)
	})
	volume.OnValueRemoteUpdate(func(percent int) {
		max := tv.State().TV.Volume.Max
		if max <= 0 {
			max = 60
		}
		_ = tv.SetVolume(percent * max / 100)
	})

	dir := filepath.Join(filepath.Dir(store.Path()), "homekit")
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return nil, err
	}
	server, err := hap.NewServer(hap.NewFsStore(dir), a.A)
	if err != nil {
		return nil, err
	}
	server.Pin = cfg.HomeKit.Pin
	server.Addr = fmt.Sprintf(":%d", cfg.HomeKit.Port)

	bridge := &homeKitBridge{server: server}
	bridge.running.Store(true)
	go func() {
		err := server.ListenAndServe(ctx)
		bridge.running.Store(false)
		if err != nil && ctx.Err() == nil {
			bridge.setErr(err)
			log.Printf("homekit: %v", err)
		}
	}()
	go syncHomeKit(ctx, tv, a, volume, typeByHap)
	return bridge, nil
}

// syncHomeKit mirrors the daemon's polled TV state into the accessory so the
// Home app shows changes made with the physical remote.
func syncHomeKit(ctx context.Context, tv *routes.Server, a *accessory.Television, volume *characteristic.Volume, typeByHap map[int]int) {
	reverse := make(map[int]int, len(typeByHap))
	for hapID, typeID := range typeByHap {
		reverse[typeID] = hapID
	}
	ticker := time.NewTicker(5 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			st := tv.State()
			if st.TV.Power == "On" || st.TV.Power == "" {
				a.Television.Active.SetValue(characteristic.ActiveActive)
			} else {
				a.Television.Active.SetValue(characteristic.ActiveInactive)
			}
			if max := st.TV.Volume.Max; max > 0 {
				volume.SetValue(st.TV.Volume.Current * 100 / max)
			}
			a.Speaker.Mute.SetValue(st.TV.Volume.Muted)
			if st.TV.Source != nil {
				if hapID, ok := reverse[st.TV.Source.TypeID]; ok {
					a.Television.ActiveIdentifier.SetValue(hapID)
				}
			}
		}
	}
}
