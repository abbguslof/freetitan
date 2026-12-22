<div align="center">
  <img src="assets/banner.svg" alt="FreeTitan: your TV, without the ad feed" width="100%" />

  <h1>FreeTitan</h1>

  <p><strong>A local home, phone remote, and Apple Home for a rooted Philips Titan OS TV.</strong></p>

  [![CI](https://github.com/abbguslof/freetitan/actions/workflows/ci.yml/badge.svg)](https://github.com/abbguslof/freetitan/actions/workflows/ci.yml)
  [![Docs](https://img.shields.io/badge/docs-GitHub%20Pages-blue.svg)](https://abbguslof.github.io/freetitan/)
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
  [![Release](https://img.shields.io/badge/release-0.4.0-brightgreen.svg)](CHANGELOG.md)
  [![Tested on](https://img.shields.io/badge/tested%20on-55PUS8000%2F12%20%C2%B7%20TPN256E-orange.svg)](docs/COMPATIBILITY.md)
  [![Discussions](https://img.shields.io/badge/discussions-open-blue.svg)](https://github.com/abbguslof/freetitan/discussions)
</div>

> [!WARNING]
> **Root is required.** FreeTitan starts after the
> [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
> unlocks your TV. Keep the USB stick. It restores the stock TV.

> [!TIP]
> **Not rooted yet?** Start with the
> [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
> It covers USB autoroot, persistent root, and the restore path.

> [!IMPORTANT]
> **Experimental work in progress.** FreeTitan is early and unfinished. Much
> of it will not work properly yet, and the layout, catalog, and API will
> change. Custom app support and correct banner artwork are still being worked
> on; the icons in this repo are placeholder typographic tiles. Keep the
> toolkit's USB stick and a recovery path.

FreeTitan replaces the parts of the TV you see and touch. The tuner, HDMI,
picture, sound, Ambilight, DRM, and hardware decoder keep working. You get a
calm local home, a real keyboard on every phone, Apple Home, and a TV that
replaces the cloud home and stops sending telemetry and ad requests.

## Start here

| I want to... | Go to |
| :--- | :--- |
| Root my TV first (not rooted yet?) | [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools) |
| Install FreeTitan after rooting the TV | [Install](docs/guides/install.md) |
| Change the look, apps, backgrounds, and server settings | [Customise FreeTitan](docs/guides/customize.md) |
| Replace the whole Home UI with your own HTML, CSS, and JS | [Full custom UI](docs/guides/custom-ui.md) |
| Share a theme, profile, or setup with others | [Share your setup](docs/guides/share.md) |
| Ask a question or show your TV | [Discussions](https://github.com/abbguslof/freetitan/discussions) |
| Report a bug or request a feature | [Issues](https://github.com/abbguslof/freetitan/issues/new/choose) |
| Check whether my model is supported | [Compatibility](docs/COMPATIBILITY.md) |
| See what works on hardware today | [State](STATE.md) |
| Undo a change or return to stock | [Recovery](docs/guides/recovery.md) |
| Read the searchable docs | [GitHub Pages](https://abbguslof.github.io/freetitan/) |
| See release notes | [CHANGELOG.md](CHANGELOG.md) |

## What this is

FreeTitan is the product layer for a rooted Philips Titan OS TV. It builds a
small custom rootfs from the stock userland, runs a Go server and three web
apps on the TV, and connects your phone and Apple Home to the same local home.

It is built for owners who want to control the screen in their living room,
customise how it behaves, and share their setup with other owners.

| This repo is | This repo is not |
| :--- | :--- |
| A local Home, phone remote, first-run wizard, HomeKit bridge, app catalog, and settings API for a rooted Titan OS TV. | A jailbreak or root path. The [toolkit](https://github.com/abbguslof/philips-titanos-tools) owns root, persistence, and recovery. |
| A custom userspace layer: a chroot, writable data image, and boot hook on the stock kernel. | A DRM bypass. Certified apps keep the TV's own playback and protection path. |
| A customisable launcher with editable source, CSS, catalog entries, wallpapers, and settings. | A vendor firmware mirror. FreeTitan ships no firmware or vendor files. |
| A product that keeps the signed boot chain, kernel, tuner, HDMI, and Ambilight stack untouched. | A replacement kernel, bootloader, or full custom OS. |

## What you get

| Benefit | What it means |
| :--- | :--- |
| **A home you own** | A full-screen app banner with rotating featured info, a translucent pinned dock of six apps at the bottom, and the full app library below with Search, Inputs, and More controls. |
| **Your phone is the remote** | Open `/remote/` on iPhone, Android, or a laptop. D-pad, volume, power, apps, and a keyboard that types into any focused field on the TV. |
| **Pictures and layout** | Upload your own backgrounds and show one, shuffle them, or rotate them every 15 seconds to a day. Pick an accent colour, clock format, and pinned apps. |
| **Apple Home** | Add the TV in the Home app. Power, volume, mute, TV, and HDMI inputs. |
| **Your apps in one place** | Netflix, YouTube, Prime Video, Disney+, Spotify, Apple TV, Rakuten TV, Crunchyroll, Red Bull TV, Plex, Jellyfin, HBO Max, Paramount+, Twitch, Deezer, Tidal, and more. Native TitanOS apps launch first, with an optional web fallback per app. Banner icons are placeholders while custom apps and official artwork are in progress. |
| **A calm setup** | A short first-run wizard sets the name, colour, up to six dock apps with a live preview, sound, access code, privacy, and Home screen. Every choice can be changed later. |
| **A server you can reach** | The FreeTitan server on `:8088` exposes the local API, `/admin/` for pairing and deep controls, MQTT and Home Assistant, and a NAM browser fallback for web apps. |

| | |
| :---: | :---: |
| ![Home](design/home.png) | ![First-run setup](design/setup.png) |
| ![Phone remote](design/remote.png) | ![Settings and Apple Home](design/settings.png) |

## Customise it

Open Settings on the TV or `/remote/` on your phone to change the accent,
clock, backgrounds, connections, weather location, privacy block, and Home
hook. The `server.json` profile stores those choices in one place.

For deeper changes, edit the source in this repo:

- `ui/tv`, `ui/remote`, and `ui/setup` hold the Vite and TypeScript web apps.
- `ui/tv/src/style.css` holds the colour, glass, type, spacing, and motion
  variables.
- `daemon/lib/config/config.go` defines the config model and defaults.
- `rootfs-overlay/etc/freetitan/catalog.json` defines the app tiles, banner
  metadata, featured items, and optional web fallbacks. The **Pick your dock**
  step sets up to six pinned app ids in `profile.apps`; hidden apps appear in
  More.
- `rootfs-overlay/etc/freetitan/bind-mounts` overlays files from the custom
  root onto stock paths.
- `design/wallpapers/` holds the built-in home wallpaper.

### Replace the whole Home

For full control of the UI, put your own `index.html`, CSS, JS, and assets in
`/swdl/freetitan/custom-ui/`. The server serves that directory at `/` and
`/launcher` before the built dashboard, checks it on every request, and keeps
the API, setup wizard, phone remote, admin page, and Home hook available.
Deploy it from a workstation:

```sh
cp -R examples/custom-ui my-ui
python3 tools/deploy_custom_ui.py --host <TV_IP> my-ui
```

The [custom UI guide](docs/guides/custom-ui.md) covers the hook protocol,
events, API helper, and rollback.

Read [Customise FreeTitan](docs/guides/customize.md) for every option and
[Share your setup](docs/guides/share.md) for a safe profile file you can post
in [Discussions](https://github.com/abbguslof/freetitan/discussions). Share
screenshots, CSS, catalog entries, or a sanitised profile. Never share your
TV's `server.json`, access code, pairing data, or device identifiers.

## Private, secure, fast, and quiet

- **Private.** The home runs on the TV. FreeTitan sends no usage data to a
  FreeTitan service. Your streaming logins stay with the apps. The first run
  blocks TitanOS telemetry, ACR, and the known ad-bidding hosts by default.
  `app.titanos.tv` stays reachable so stock NetTV sign-up and Wi-Fi setup keep
  working, and the Home hook keeps the cloud home off screen. The home's only
  third-party call is the optional weather badge, and it stays off until you
  set a location. The phone remote looks up a city name at Open-Meteo when you
  ask it to; the TV only receives the coordinates.
- **Secure.** The wizard sets an access code. The TV keeps a same-site session,
  and the phone enters the code once. The API refuses cross-origin writes, and
  the init opens only the home and Apple Home ports. The runtime config stays
  at mode `0600`.
- **Fast.** The home loads from the TV, not the cloud. The daemon is one 9 MB
  binary capped at 48 MiB, and the image is about 24 MB.
- **Debloated.** FreeTitan replaces the cloud home with a local screen. The
  vendor apps, tuner, DRM, and picture pipeline stay.

## Limits

- **Experimental.** FreeTitan is a work in progress. Expect incomplete
  features, rough edges, and breaking changes. Custom app support and correct
  app banners are not finished.
- The lab unit is a `55PUS8000/12`. Other models are untested.
- The uinput keyboard types ASCII; accented characters and emoji use the TV's
  own keyboard.
- The optional weather badge reads Open-Meteo with the location you enter, and
  nothing else leaves the TV for it.
- Certified apps such as Netflix keep the TV's own playback and DRM path.

## Requirements

- A rooted Philips Titan OS TV. The lab unit is `55PUS8000/12`
  (`TPA256E` / `TPN256E`).
- The toolkit's static BusyBox at `/mtd_rwarea/apdat/busybox`.
- A computer for the first install with Python 3.9+, Go 1.22+, Node 20+ with
  npm, `mksquashfs`, `mkfs.ext4`, and `gzip`. `mise.toml` pins Go 1.22.
- The matching stock firmware and app assets, extracted locally. FreeTitan does
  not ship vendor firmware. The build stages the four stock app logos from the
  TV's offline-launcher assets when they are present. The seed catalog ships
  placeholder banner icons, so the UI builds without those vendor assets.

## Install

1. **Unlock the TV.** Follow the toolkit's
   [USB autoroot](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/usb-autoroot.md)
   and
   [persistent root](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/persistent-root.md).
   Keep the USB stick.
2. **Build FreeTitan on the computer.**

   ```sh
   python3 tools/build_custom_rootfs.py --check
   python3 tools/build_custom_rootfs.py
   python3 tools/build_usb_deploy.py
   ```

3. **Install from the USB stick.** Copy `dist/freetitan-usb/freetitan-deploy/`
   to a FAT32 stick. On the TV root shell:

   ```sh
   sh /tmp/usb/freetitan-deploy/install.sh
   reboot -f
   ```

4. **Open the wizard.** `http://<TV_IP>:8088/setup/` on the TV or a phone.
5. **Follow the wizard.** Choose the name, colour, apps, sound, access code,
   privacy, and Home screen. The TV restarts with FreeTitan as Home.
6. **Use it.**
   - Home: `http://<TV_IP>:8088/`
   - Phone remote: `http://<TV_IP>:8088/remote/`. Enter the access code once.
   - Apple Home: use the code in Settings.
   - Pairing, MQTT, and deep controls: `http://<TV_IP>:8088/admin/`.

The detailed guide is in [Install](docs/guides/install.md). The source tree and
build options are in [Dev setup](docs/guides/dev-setup.md).

## Undo

- **Keep telemetry and ads.** Turn the privacy toggle off in Settings.
- **Restore the stock Home.** Settings, Home screen, Restore stock Home, then
  restart.
- **Disable FreeTitan.** `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold
  boot. The stock UI and root shell remain.
- **Return to stock.** Use the toolkit's
  [restore guide](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/restore-to-stock.md).

## Status

FreeTitan is an experimental work in progress. The notes below record what has
been tested on the lab unit and what is still open; they are not a stability
promise.

The replacement mainboard is installed, set up, persistently rooted, and has
FreeTitan 0.4.0 running on `TPN256E_V056.002.236.191`; its read-only backup is
verified and the boot chain is stock. The original board is in the XBoot loop
after a toolkit A/B test. Before that failure, the unit ran the custom rootfs,
data image, persistence, and boot hook.

On the replacement board the custom rootfs, read-write data image, server
listener, telemetry block rules, and HTTP APIs are verified. First-run
onboarding and Home hook install are done. The FreeTitan launcher rendered in
the TV's browser, and its `ready` and `alive` heartbeat keeps `phi-hook.js`
from bouncing back to TitanOS. Open checks cover the on-TV overlay, Wi-Fi
setup, HomeKit pairing, and web launch. Host tests cover the Home, wizard,
remote, access code, Home install, HomeKit bridge, integrations, backgrounds,
telemetry block rules, keyboard injection selection, and server APIs.

FreeTitan has not tested other models. A shared chassis name does not guarantee
the same partition layout, policy, or signatures. See
[Compatibility](docs/COMPATIBILITY.md) and [State](STATE.md) for the detailed
record.

## Documentation

| Read this | Why |
| :--- | :--- |
| [Documentation index](docs/index.md) | The full map with status labels. |
| [Install](docs/guides/install.md) | Root with the toolkit, build, deploy, and first boot. |
| [Customise FreeTitan](docs/guides/customize.md) | Home options, source edits, catalog entries, and custom launchers. |
| [Full custom UI](docs/guides/custom-ui.md) | Replace Home with your own HTML, CSS, and JavaScript. |
| [Share your setup](docs/guides/share.md) | A sanitised profile format and community posting guide. |
| [Configuration reference](docs/reference/configuration.md) | Config fields, catalog entries, runtime paths, and API routes. |
| [FreeTitan server](docs/server.md) | The daemon, PHI bridge, NAM fallback, MQTT, and security model. |
| [Architecture](docs/architecture.md) | Stock layers, the chroot, and the repository map. |
| [Custom rootfs](docs/custom-rootfs.md) | Image layout, data image, bind mounts, and recovery. |
| [Compatibility](docs/COMPATIBILITY.md) | Tested models, chassis, firmware, and scope. |
| [Recovery](docs/guides/recovery.md) | Kill switch, hook backups, and return to stock. |
| [Troubleshooting](docs/guides/troubleshooting.md) | Page, server, hook, and deploy failures. |
| [Dev setup](docs/guides/dev-setup.md) | Building and testing on a workstation. |
| [Testing](docs/guides/testing.md) | Host checks and the hardware matrix. |
| [Titan OS control surfaces](docs/reference/titan-os-control.md) | Reported JointSpace, MQTT, DIAL, Ambilight, and NAM limits. |
| [State](STATE.md), [roadmap](docs/roadmap.md), and [vision](docs/vision.md) | What works today and what comes next. |
| [Community](docs/community.md) | Discussions, issues, show and tell, and support boundaries. |
| [Decisions](docs/decisions/index.md) | The architecture records behind the design. |

## Tests

```bash
python3 -m unittest discover tests
(cd daemon && go test ./...)
(cd ui/tv && npm ci && npm run typecheck && npm run build)
python3 tests/check_docs_links.py
python3 -m pip install -r requirements-docs.txt
mkdocs build --strict
```

The suite covers the rootfs build, USB bundle, boot hook, web apps, server
contract, access code, Home install, integrations, path safety, docs, and the
TV shell client. Hardware steps live in [State](STATE.md); the host tests do
not emulate the TV.

## Contributing and security

- [CONTRIBUTING.md](CONTRIBUTING.md) for dev setup, tests, redaction rules, and the PR checklist.
- [Discussions](https://github.com/abbguslof/freetitan/discussions) for questions, show and tell, and ideas.
- [Issues](https://github.com/abbguslof/freetitan/issues/new/choose) for reproducible bugs, hardware reports, and feature requests.
- [SECURITY.md](SECURITY.md) for the threat model, disclosure, and what not to report publicly.
- [ACCESSIBILITY.md](ACCESSIBILITY.md) for the UI and docs scope, known gaps, and reporting.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for the community rules.
- [docs/decisions](docs/decisions/index.md) for the architecture decisions behind the repo.
- [PUBLICATION_AUDIT.md](PUBLICATION_AUDIT.md) for the public-release checks and owner settings checklist.

## Credits

- [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
  by Gustav Löfqvist: root, persistence, recovery, firmware and hardware
  research, and the static BusyBox.
- [Cactarium](https://github.com/PedramTeymoori/cactarium) by Pedram Teymoori:
  the upstream server that FreeTitan's daemon forked from. The MIT notice
  remains.
- [Glasshouse](https://github.com/rorygallagher2024/glasshouse) by Rory
  Gallagher: the local-server and dashboard design that Cactarium draws on.
- [brutella/hap](https://github.com/brutella/hap) by Matthias Hochgatterer: the
  HomeKit accessory server (Apache-2.0).
- [couch-tv](https://github.com/Seagey/couch-tv) by Joshua Seage: the scene-led
  home and glass-clock direction behind the idle screen.
- [CleanYourTV](https://github.com/gathin23/cleanyourtv) by Gathin: the drifting
  clock that spares OLED panels.
- [daCream87/uc-philips-titanos](https://github.com/daCream87/uc-philips-titanos)
  and
  [bedirhanyildirim/philips-titan-os-55pml9019-remote](https://github.com/bedirhanyildirim/philips-titan-os-55pml9019-remote):
  reported Titan OS control surfaces and firmware limits.

See [CREDITS.md](CREDITS.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Support

This is student-run, unfunded work. [GitHub Sponsors](https://github.com/sponsors/abbguslof)
is optional and never required; it buys project time, not features or priority.

## License

MIT. Cactarium, Glasshouse, and brutella/hap keep their own licences. Vendor
firmware stays out of this repository.

This project is independent work and is not affiliated with or endorsed by
Philips, TP Vision, Novatek, or WhaleTV. Trademarks remain the property of
their owners.

## Keywords

FreeTitan, Philips Titan OS, rooted Philips TV, Titan OS custom launcher, local
home screen, phone remote, Apple Home, HomeKit, debloat, telemetry block,
Novatek NT72690, TPA256E, TPN256E, 55PUS8000/12, right to repair, custom TV
launcher, config sharing, community themes.
