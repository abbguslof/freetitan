// Command freetitan serves the TV dashboard and bridges the TV to Home
// Assistant. See docs/IMPLEMENTATION.md.
package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"os"
	"os/signal"
	"path/filepath"
	"runtime/debug"
	"syscall"
	"time"

	"freetitan/lib/caps"
	"freetitan/lib/catalog"
	"freetitan/lib/config"
	"freetitan/lib/jointspace"
	"freetitan/lib/namlaunch"
	"freetitan/lib/netblock"
	"freetitan/lib/routes"
	"freetitan/lib/telemetry"
	"freetitan/lib/textinject"
	"freetitan/lib/titancat"
)

// version is set with -ldflags "-X main.version=...".
var version = "dev"

const tvConfigDir = "/var/lib/freetitan"

func defaultConfigPath() string {
	if st, err := os.Stat(tvConfigDir); err == nil && st.IsDir() {
		return tvConfigDir + "/config.json"
	}
	return "config.json"
}

// tvCAFile is the TV's root certificate bundle. Go's default list of bundle
// paths does not include it, so without this every HTTPS request (TitanOS
// catalog, weather) fails with "certificate signed by unknown authority".
const tvCAFile = "/etc/ssl/cacert.pem"

func main() {
	if os.Getenv("SSL_CERT_FILE") == "" {
		if _, err := os.Stat(tvCAFile); err == nil {
			os.Setenv("SSL_CERT_FILE", tvCAFile)
		}
	}
	cfgPath := flag.String("config", defaultConfigPath(), "config file path")
	listen := flag.String("listen", "", "listen address (overrides config.listen)")
	tv := flag.String("tv", "", "TV host (overrides config.jointspace.host)")
	dashboard := flag.String("dashboard", "", "serve this directory at / and /launcher instead of the embedded dashboard")
	customUI := flag.String("custom-ui", "", "serve this directory at / and /launcher when it has an index.html (default: <config dir>/ui)")
	catalogPath := flag.String("catalog", "/etc/freetitan/catalog.json", "app catalog JSON path")
	capsPath := flag.String("caps", "/run/freetitan/caps.json", "capability contract JSON path")
	showVersion := flag.Bool("version", false, "print version and exit")
	flag.Parse()
	if *showVersion {
		fmt.Println(version)
		return
	}

	// The TV has little RAM; make the GC work harder before we grow past this.
	debug.SetMemoryLimit(48 << 20)
	log.SetFlags(log.LstdFlags | log.Lmsgprefix)
	log.SetPrefix("freetitan-server: ")

	store, err := config.Open(*cfgPath)
	if err != nil {
		log.Fatalf("config %s: %v", *cfgPath, err)
	}
	uiDir := *customUI
	if uiDir == "" {
		uiDir = filepath.Join(filepath.Dir(*cfgPath), "ui")
	}
	cfg := store.Get()
	host := cfg.JointSpace.Host
	if *tv != "" {
		host = *tv
	}
	js := jointspace.New(host, cfg.JointSpace.User, cfg.JointSpace.Pass)
	sampler := telemetry.NewSampler(2 * time.Second)

	// A bad catalog or caps file is logged and degraded, never fatal: the TV
	// must keep its controls even if an admin edits a JSON file badly.
	appCatalog, err := catalog.Load(*catalogPath)
	if err != nil {
		log.Printf("catalog %s: %v", *catalogPath, err)
	}
	capabilities, err := caps.Load(*capsPath)
	if err != nil {
		log.Printf("caps %s: %v", *capsPath, err)
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	cat := titancat.New(filepath.Join(filepath.Dir(*cfgPath), "var", "titan-catalog.json"), nil, "")
	// The phone remote's keyboard types through uinput, independent of the
	// TitanOS cloud UI. A missing /dev/uinput is not fatal: /api/text falls
	// back to the firmware endpoint.
	var keyboard routes.TextInjector
	if inj, err := textinject.Open(); err != nil {
		log.Printf("keyboard: %v (falling back to the TV's text endpoint)", err)
	} else {
		keyboard = inj
		defer inj.Close()
	}
	var ha *haRunner // set below; closures only run after it exists
	var hk *homeKitBridge
	var hkErr error
	srv := routes.New(routes.Options{
		Store: store, JS: js, Sampler: sampler, Version: version, Listen: *listen,
		MQTTStatus:        func() (bool, bool, string) { return ha.status() },
		OnSettingsChanged: func() { ha.restart() },
		OnCommand:         func() { ha.publishSoon() },
		NetSync:           netblock.Sync,
		Catalog:           cat,
		DashboardDir:      *dashboard,
		CustomUIDir:       uiDir,
		AppCatalog:        appCatalog,
		Caps:              capabilities,
		TextInjector:      keyboard,
		WebLauncher:       namlaunch.New(namlaunch.DefaultHelper),
		AllowLoopback:     true,
		HomeKitStatus: func() (bool, bool, string) {
			if hk == nil {
				if hkErr != nil {
					return false, false, hkErr.Error()
				}
				return false, false, ""
			}
			return hk.running.Load(), hk.server.IsPaired(), hk.errorText()
		},
	})
	ha = newHARunner(ctx, store, srv)
	if cfg.HomeKit.On() {
		hk, hkErr = startHomeKit(ctx, store, srv, version)
		if hkErr != nil {
			log.Printf("homekit: %v", hkErr)
		}
	}

	go sampler.Start(ctx)
	go cat.Run(ctx, func() titancat.Query {
		k := store.Get().Launcher.Catalog
		return titancat.Query{Market: k.Market, Locale: k.Locale, Model: k.Model, Firmware: k.Firmware}
	})
	// every start: add or remove the TitanOS launcher block (rules do not survive a reboot)
	if err := netblock.Sync(cfg.Launcher.BlockTitanOS); err != nil {
		log.Printf("%v", err)
	} else if cfg.Launcher.BlockTitanOS {
		log.Printf("netblock: TitanOS telemetry and cloud launcher blocked")
	}
	ha.restart()

	log.Printf("version %s, config %s, tv %s", version, *cfgPath, host)
	if err := srv.Run(ctx); err != nil {
		log.Printf("server: %v", err)
		stop()
		ha.stop()
		os.Exit(1)
	}
	ha.stop() // publishes "offline" before exit
	log.Print("bye")
}
