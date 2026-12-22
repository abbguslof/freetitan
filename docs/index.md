# FreeTitan

**A local home, phone remote, and Apple Home for a rooted Philips Titan OS TV.**

![FreeTitan](assets/banner.svg)

[Install FreeTitan](guides/install.md){ .md-button .md-button--primary }
[Customise it](guides/customize.md){ .md-button }
[Share your setup](guides/share.md){ .md-button }

**Tested on `55PUS8000/12` · release `0.4.0` · MIT**

!!! warning "Work in progress"
    FreeTitan is experimental and unfinished. Much of the repo will not work
    properly yet, and the layout, catalog, and API will change. Custom app
    support and correct banner artwork are still being worked on; the icons in
    this repo are placeholder typographic tiles. Keep the toolkit's USB stick
    and a recovery path.

!!! warning "Scope"
    FreeTitan starts from a rooted TV. Root, persistence, recovery, and the USB
    autoroot stick come from the
    [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
    FreeTitan runs on the stock kernel and keeps the stock boot chain, DRM, and
    media stack. Read [SECURITY.md](https://github.com/abbguslof/freetitan/blob/main/SECURITY.md)
    before you start.

!!! tip "Not rooted yet?"
    Start with the
    [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
    It covers USB autoroot, persistent root, and the restore path.

## Start by goal

| I want to... | Go to |
| :--- | :--- |
| Root my TV first (not rooted yet?) | [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools) |
| Install FreeTitan on a rooted TV | [Install](guides/install.md) |
| Change the look, apps, backgrounds, and server settings | [Customise FreeTitan](guides/customize.md) |
| Replace Home with your own HTML, CSS, and JavaScript | [Full custom UI](guides/custom-ui.md) |
| Share a theme, profile, or setup | [Share your setup](guides/share.md) |
| Look up a config field or API route | [Configuration reference](reference/configuration.md) |
| Check whether my model is supported | [Compatibility](COMPATIBILITY.md) |
| Undo a change or return to stock | [Recovery](guides/recovery.md) |
| Read common questions | [FAQ](guides/faq.md) |
| See what works on hardware today | [State](https://github.com/abbguslof/freetitan/blob/main/STATE.md) |
| Browse the source tree | [Architecture](architecture.md) |
| Ask a question or show your TV | [Discussions](https://github.com/abbguslof/freetitan/discussions) |
| Report a bug or request a feature | [Issues](https://github.com/abbguslof/freetitan/issues/new/choose) |

## What you get

![FreeTitan Home: a focused app banner, a pinned app dock, and the first row of the app library peeking in over a dusk scene](design/home.png)

| | |
| :---: | :---: |
| ![First-run setup with app selection and a live dock preview](design/setup.png) | ![Phone remote](design/remote.png) |
| ![Settings and Apple Home](design/settings.png) | ![Built-in dusk wallpaper](design/wallpapers/05.jpg) |

- **A home you own.** A full-screen app banner with rotating featured info, a
  translucent pinned dock of six apps at the bottom, and the full app library
  below with Search, Inputs, and More controls.
- **Your phone is the remote.** D-pad, volume, power, apps, and a keyboard that
  types into any focused field on the TV.
- **Pictures and layout.** Upload backgrounds, choose one, shuffle them, or
  rotate them every 15 seconds to a day. Pick an accent colour, clock format,
  and pinned apps.
- **Your apps in one place.** Native TitanOS apps launch first, with optional
  web fallbacks per app. The seed catalog covers the major streaming, music,
  and media services, and you can edit it. Banner icons are placeholders while
  custom apps and official artwork are in progress.
- **Apple Home.** Add the TV in the Home app. Power, volume, mute, TV, and HDMI
  inputs.
- **A calm setup.** The first-run wizard sets the name, colour, up to six dock
  apps with a live preview, sound, access code, privacy, and Home screen. You
  can change every choice later.

## Privacy, security, and recovery

FreeTitan blocks TitanOS telemetry, ACR, and the known ad-bidding hosts by
default. `app.titanos.tv` stays reachable so stock NetTV sign-up and Wi-Fi
setup keep working, and the Home hook keeps the cloud home off screen. The
home's only third-party call is the optional weather badge, and it stays off
until you set a location. The phone remote geocodes a city name at Open-Meteo
when you ask it to; the TV only receives the coordinates.

The first-run wizard sets an access code. The TV keeps a same-site session,
and the phone enters the code once. The API refuses cross-origin writes, the
runtime config stays at mode `0600`, and the init opens only ports `8088` and
`51826`. Do not port-forward the server.

Recovery stays simple:

- `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold boot to disable FreeTitan.
- Restore the stock Home from Settings or run `tools/install_home_hook.py --remove`.
- Use the toolkit's USB autoroot stick and restore guide to return the TV to
  stock.

See [Recovery](guides/recovery.md) and [SECURITY.md](https://github.com/abbguslof/freetitan/blob/main/SECURITY.md).

## Customise and share

Change the look and connections later from TV Settings, the phone remote at
`/remote/`, or the admin page at `/admin/`. Reopen `/setup/` to edit the name,
network name, colour, app selection, or sound preference.

![Settings overlay on the TV](design/settings.png)

For deeper changes, edit the source:

- `ui/tv`, `ui/remote`, and `ui/setup` hold the Vite and TypeScript web apps.
- `ui/tv/src/style.css` holds the colour, glass, type, spacing, and motion variables.
- `daemon/lib/config/config.go` defines the settings model and defaults.
- `rootfs-overlay/etc/freetitan/catalog.json` defines the app tiles.
- `rootfs-overlay/etc/freetitan/bind-mounts` overlays files onto stock paths.
- `design/wallpapers/` holds the built-in Home wallpaper.

For full control of the screen, drop your own `index.html`, CSS, JS, and
assets in `/swdl/freetitan/custom-ui/`. The server serves that directory at
`/` and `/launcher` before the built dashboard and keeps the API, setup
wizard, phone remote, admin page, and Home hook available. Deploy the example
with `python3 tools/deploy_custom_ui.py --host <TV_IP> examples/custom-ui`.
See [Full custom UI](guides/custom-ui.md).

Read [Customise FreeTitan](guides/customize.md) for the full guide. If you want
to share your result, follow [Share your setup](guides/share.md) and post it in
[Discussions](https://github.com/abbguslof/freetitan/discussions). Share
screenshots, CSS, catalog entries, and sanitised profiles. Never share your
TV's `server.json`, access code, pairing data, or device identifiers.

## How FreeTitan relates to the toolkit

The [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
and FreeTitan are sister projects. The toolkit owns root, persistence,
recovery, firmware research, and the WPE and `titan-shell` launcher building
blocks. FreeTitan owns the product layer: the server, local Home, setup wizard,
phone remote, Apple Home bridge, app catalog, and community setup format. Each
repo stands on its own; changes to root or recovery go to the toolkit.

## Project

| Page | Use it for |
| :--- | :--- |
| [Project](project.md) | Release, repository layout, and maintainership. |
| [State](https://github.com/abbguslof/freetitan/blob/main/STATE.md) | Hardware verification and open checks. |
| [Roadmap](roadmap.md) | Shipped work and the local-first and community phases. |
| [Vision](vision.md) | Goals, non-goals, and acceptance checks. |
| [Community](community.md) | Discussions, issues, show and tell, and support boundaries. |
| [Changelog](https://github.com/abbguslof/freetitan/blob/main/CHANGELOG.md) | Release notes. |
| [Contributing](https://github.com/abbguslof/freetitan/blob/main/CONTRIBUTING.md) | Dev setup, tests, and PR rules. |
| [Security](https://github.com/abbguslof/freetitan/blob/main/SECURITY.md) | Threat model, disclosure, and redaction. |
| [Accessibility](https://github.com/abbguslof/freetitan/blob/main/ACCESSIBILITY.md) | UI and docs scope, known gaps, and reporting. |
| [Credits](https://github.com/abbguslof/freetitan/blob/main/CREDITS.md) | People and projects FreeTitan builds on. |
| [Support](https://github.com/sponsors/abbguslof) | Optional GitHub Sponsors; it buys project time, not features or priority. |
| [Licence](https://github.com/abbguslof/freetitan/blob/main/LICENSE) | MIT. |

## Credits

FreeTitan builds on the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools),
[Cactarium](https://github.com/PedramTeymoori/cactarium),
[Glasshouse](https://github.com/rorygallagher2024/glasshouse), and
[brutella/hap](https://github.com/brutella/hap). See
[CREDITS.md](https://github.com/abbguslof/freetitan/blob/main/CREDITS.md).
