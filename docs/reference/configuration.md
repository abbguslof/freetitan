# Configuration reference

Status: **BUILT**. The model in `daemon/lib/config/config.go` and the routes in
`daemon/lib/routes/` define these fields. The API is internal to the web apps
and can change between releases.

## Runtime paths

| Path | Purpose | Written by |
| :--- | :--- | :--- |
| `/var/lib/freetitan/server.json` | Runtime config, mode `0600`. | First boot seed, `/api/settings`, pairing, and token claim. |
| `/var/lib/freetitan/var/home-backgrounds/` | Uploaded Home pictures, named by content hash. | `POST /api/backgrounds`. |
| `/var/lib/freetitan/var/home-wallpapers/` | Glasshouse-derived wallpaper sets and time-of-day pictures. | `/api/launcher/wallpapers/*`. |
| `/var/lib/freetitan/var/titan-catalog.json` | Cached Titan OS app catalog. | The server. |
| `/etc/freetitan/catalog.json` | App tile manifest. | Seeded from `rootfs-overlay/`. |
| `/run/freetitan/caps.json` | Capability contract. | Seeded from the image or a level layer. |
| `/etc/freetitan/dashboard/` | Built `tv`, `setup`, and `remote` apps plus wallpapers and icons. | The boot hook when `dashboard.version` changes. |
| `/etc/freetitan/bin/freetitan-server` | Static ARM server binary. | The boot hook when the image binary changes. |
| `/etc/freetitan/bind-mounts` | Overlay map from custom root to stock paths. | The image. |
| `/swdl/freetitan/custom-ui/` | Optional owner-supplied UI. When `index.html` exists it is served at `/` and `/launcher` before the built dashboard. | `tools/deploy_custom_ui.py` or the TV root shell. |
| `/swdl/UI/page/` | Copy of the native PHI page with the Home loader. | `tools/install_home_hook.py` or TV Settings. |
| `/mtd_rwarea/apdat/customer_env.sh` | Boot hook that mounts the rootfs and starts the init. | The installer, with a backup beside it. |
| `/mtd_rwarea/apdat/no_custom_rootfs` | Kill switch file. | You. |

## Config file

`server.json` is one JSON object. A missing file loads defaults. The server
fills missing or invalid values with defaults and saves the result.

### Top level

| Field | Default | Meaning |
| :--- | :--- | :--- |
| `name` | `"FreeTitan"` in the seed | TV name shown on Home and to Home Assistant. |
| `listen` | `":8088"` in the seed | HTTP listen address. Port 8080 is used by another TV service. |
| `token` | absent until the wizard | Access code for LAN API requests. |
| `device_id` | random hex | Stable id for Home Assistant and discovery. |
| `jointspace` | host `127.0.0.1` | Pairing and control credentials for the TV. |
| `mqtt` | disabled | MQTT bridge to Home Assistant and other MQTT smart homes. |
| `launcher` | enabled | Home hook, privacy block, and embedded launcher settings. |
| `profile` | defaults | Personalisation shared by the web apps. |
| `homekit` | enabled | HAP Television bridge. |
| `integrations` | empty URLs | Jellyfin, Plex, Stremio, and Home Assistant tiles. |

Treat `server.json` as private. It holds the access code, JointSpace
credentials and app secret, MQTT password, HomeKit setup code, and device id.

### `profile`

| Field | Values | Meaning |
| :--- | :--- | :--- |
| `onboarded` | boolean | False until the wizard finishes or skips. |
| `hostname` | DNS label or empty | Single label for the network name, no spaces. |
| `accent` | `#rrggbb` | UI accent colour. The UI offers eight presets. |
| `theme` | `cinema` | Appearance preset id. The build ships one preset and drives the rest from the accent and background. |
| `audio` | `auto`, `tv`, `hdmi`, `optical`, `bluetooth` | Stored preference; applied where the TV exposes an output. |
| `apps` | catalog ids | Ordered app ids. The first six form the pinned dock and the rest move to the front of the app library. Empty uses the catalog order. |
| `time_format` | `24h`, `12h` | Clock format. |
| `date_format` | `long`, `short`, `iso`, `eu`, `us` | Date layout. |
| `background.mode` | `builtin`, `static`, `random`, `order` | Home background behaviour. |
| `background.pictures` | picture ids | 32 hex digit content ids, in display order. |
| `background.interval` | 15 to 86400 | Rotation interval in seconds. |

### `launcher`

| Field | Values | Meaning |
| :--- | :--- | :--- |
| `enabled` | boolean, default true | Whether the Home hook replaces the stock Home. |
| `layer` | `page`, `state` | How `phi-hook.js` brings the page in front of an app. |
| `block_titanos` | boolean | Enable the telemetry, ACR, and ad-host block at start and on change. |
| `weather.latitude`, `longitude` | decimal numbers or absent | Optional weather location. Both must be set. |
| `debug` | boolean | Enable the hook debug channel. Keep it off in normal use. |
| `apps` | Titan OS catalog codes | Ordered row for the embedded Glasshouse-derived launcher. |
| `catalog.market`, `locale` | strings, defaults `NL`, `nl` | Query for the public Titan OS catalog. |
| `catalog.model`, `firmware` | strings, empty | The catalog does not fetch until both are set. |
| `background.kind` | `none`, `pictures`, `animated` | Background for the embedded launcher. |
| `background.pictures` | `landscape`, `abstract`, `own` | Picture set for `kind: pictures`. |
| `background.animation` | `waves`, `particles`, `aquarium`, `aurora`, `glow`, `constellations`, `ripples` | Scene for `kind: animated`. |
| `background.colours` | `time`, `night_blue`, `sunset`, `emerald`, `ember`, `silver`, `own` | Palette for animated scenes. |
| `background.own_colours.background`, `light` | `#rrggbb` | Custom palette for `colours: own`. |
| `background.darkening` | 0 to 100 | Scrim strength. 100 is unset. |

### `homekit`

| Field | Default | Meaning |
| :--- | :--- | :--- |
| `enabled` | true | Start the HAP bridge on `:51826`. |
| `pin` | generated once | Eight-digit HomeKit setup code. |
| `port` | 51826 | HAP listen port. |

### `integrations`

Each entry is `{ "enabled": boolean, "url": "http(s)://host..." }`. An
integration is active when the URL is non-empty and `enabled` is not false.
The ids are `jellyfin`, `plex`, `stremio`, and `homeassistant`.

### `mqtt`

| Field | Default | Meaning |
| :--- | :--- | :--- |
| `enabled` | false | Connect to the broker and publish discovery. |
| `host`, `port` | empty, 1883 | Broker address. |
| `user`, `pass` | empty | Broker credentials. An empty saved pass keeps the old password. |
| `prefix` | `freetitan` | State topic prefix. Use `cactarium` to keep old topics. |
| `discovery_prefix` | `homeassistant` | Home Assistant discovery prefix. Other MQTT tools can ignore it. |
| `interval` | 10 | Publish interval in seconds. |

### `jointspace`

`host` defaults to `127.0.0.1`. `user` and `pass` store pairing credentials.
`app_secret` stores the vendor app secret a user pastes into `/admin/`.
FreeTitan does not ship that secret.

## Catalog entries

`catalog.json` is `{ "apps": [ ... ] }`. Each entry has:

| Field | Required | Meaning |
| :--- | :--- | :--- |
| `id` | yes | Lowercase id matching `^[a-z0-9][a-z0-9._-]{0,63}$`. |
| `label` | yes | Text shown on the tile. |
| `kind` | yes | `native`, `web`, or `action`. |
| `target` | yes | App name, URL, or action name. |
| `icon` | no | Path such as `/icons/banner/netflix.jpg`, or `/icons/netflix.png` for the stock logo staged from firmware. Apps without an icon use an accent-tinted letter mark. |
| `web` | no | Optional `http(s)` fallback URL for a native app. The server tries the native launch first, then opens this URL through the browser helper. |
| `tagline` | no | Short banner line under the app name. |
| `genre` | no | Short category shown in the banner and searched by Search. |
| `accent` | no | `#rrggbb` colour used to tint the fallback monogram and banner accents. |
| `background` | no | Optional image path or URL shown behind Home while the app is focused. |
| `featured` | no | Array of `{ "title", "meta", "summary" }` items shown in the banner. The Home cycles through them every 6 seconds. |
| `rows` | no | Row names, for example `home` or `apps`. |
| `order` | no | Sort position. Ties sort by `id`. |
| `hidden` | no | Keep in catalog but hide from the app library. Hidden apps appear in the More sheet. |
| `caps` | no | Capability flags a tile needs. |
| `args` | no | Extra arguments stored with the tile. |

The seed catalog in `rootfs-overlay/etc/freetitan/catalog.json` carries the
pinned order through `profile.apps`, banner metadata, optional web fallbacks,
and several streaming, music, and media services. A malformed entry or a bad
`web`, `accent`, or `featured` field fails catalog validation and the server
logs the error while keeping controls available.

## API routes

The API listens on `:8088`. Requests from loopback are trusted so the TV's own
browser can load Home inside the `file://` PHI page. LAN requests need the
access code in `X-Cactarium-Token`, `?token=`, or the `freetitan_session`
cookie. The legacy header name remains from Cactarium.

Writes must come from the same origin, a loopback origin, or a `file://`
origin. JSON routes require `Content-Type: application/json`.

### Read routes

| Route | Auth | Returns |
| :--- | :--- | :--- |
| `/api/state` | LAN | TV state, version, name, stats, MQTT status. |
| `/api/settings` | LAN | Settings view. |
| `/api/catalog` | LAN | App catalog plus active integrations. |
| `/api/caps` | LAN | Capability level and flags. |
| `/api/backgrounds` | LAN | Uploaded Home picture list. |
| `/backgrounds/<hash>.<ext>` | none | One uploaded picture. The content hash is the address. |
| `/custom-ui.js` | none | Optional helper for a custom UI: handshake, events, and API auth. |
| `/setup/`, `/remote/`, static dashboard files | LAN | Built dashboard files; a custom UI file at the same path wins. |
| `/?default=1`, `/launcher?default=1` | LAN | The built Home, even when a custom UI exists. |
| `/api/launcher/enabled` | none | Home hook kill switch and layer for the PHI page. |
| `/api/launcher/background` | none | Embedded launcher background view. |
| `/api/launcher/wallpaper?slot=<name>` | none | One time-of-day wallpaper picture. |
| `/api/launcher/apps` | none | Embedded launcher app row. |
| `/api/launcher/weather` | none | Optional weather badge data. |
| `/api/titan/catalog` | LAN | Cached Titan OS app catalog. |
| `/api/setup/home-hook` | LAN | Home hook status. |
| `/api/tv/phi/next` | loopback | PHI job long poll for the hook. |
| `/phi-hook.js` | none | The Home hook script. |

### Write routes

| Route | Auth | Action |
| :--- | :--- | :--- |
| `POST /api/settings` | LAN | Patch `name`, `profile`, `launcher`, `integrations`, `mqtt`. |
| `POST /api/home/default` | LAN | Ask the Home hook to load the built-in default Home once. Settings stay unchanged. |
| `POST /api/home/reset` | LAN | Reset the Home accent, clock, dock order, background, and weather. Move a custom UI directory to a backup folder. |
| `POST /api/setup/claim` | LAN | Set the access code and a same-site session cookie. |
| `POST /api/setup/home-hook` | LAN | `install`, `remove`, or `status`. |
| `POST /api/backgrounds` | LAN | Upload a JPEG or PNG, maximum 8 MB and 1920 by 1080. |
| `POST /api/backgrounds/remove` | LAN | Remove a picture by id. |
| `POST /api/key`, `/api/text`, `/api/launch`, `/api/source`, `/api/volume`, `/api/power` | LAN | TV controls. |
| `POST /api/ambilight` | LAN | Set Ambilight power or mode. |
| `POST /api/pair/start`, `/api/pair/finish`, `/api/pair/forget` | LAN | JointSpace pairing. |
| `POST /api/tv/phi` | LAN | Call an allowlisted PHI method. |
| `POST /api/tv/reboot` | LAN | Restart the TV. |
| `POST /api/launcher/wallpapers/upload`, `/remove`, `/set` | LAN | Manage the embedded launcher wallpaper sets. |

The MQTT bridge uses plain MQTT 3.1.1 on port `1883` by default. It does not
support TLS. See [Smart home integrations](../guides/smart-home.md) for the
Home Assistant entity list and raw MQTT topics.

`POST /api/settings` accepts partial objects. Omitted fields keep their values.
Passing an invalid color, app id, interval, URL, or theme returns a 400 error
and leaves the stored config unchanged.
