# Customise FreeTitan

FreeTitan keeps the look and behaviour in a small settings profile and the
source of the web apps, server, and overlay in this repository. You can change
the daily experience on the TV or phone, edit a file, rebuild with your own
markup and styles, or replace the whole Home UI with HTML, CSS, and JavaScript
in `/swdl/freetitan/custom-ui/`.

## Where each surface lives

| Surface | Address or path | Edit it with |
| :--- | :--- | :--- |
| TV Home | `http://<TV_IP>:8088/` | TV Settings overlay, phone remote, `ui/tv`, or a [full custom UI](custom-ui.md) |
| Phone remote | `http://<TV_IP>:8088/remote/` | `ui/remote` |
| First-run wizard | `http://<TV_IP>:8088/setup/` | `ui/setup`; reopen to change the profile |
| Admin page | `http://<TV_IP>:8088/admin/` | Embedded page in `daemon/assets/` |
| Settings API | `/api/settings` | Web apps or `curl` |
| App catalog | `/etc/freetitan/catalog.json` | Seed in `rootfs-overlay/etc/freetitan/catalog.json` |
| Runtime config | `/var/lib/freetitan/server.json` | First run, settings API, or a deliberate hand edit |
| Wallpapers | `/var/lib/freetitan/var/home-backgrounds/` | Phone remote upload or the build |
| Custom UI | `/swdl/freetitan/custom-ui/` | `tools/deploy_custom_ui.py` or the TV root shell |
| Home hook | `/swdl/UI/page/` | TV Settings or `tools/install_home_hook.py` |

## Change the daily experience

Open **Settings** on the TV home, or open `/remote/` on a phone.

### Colour and clock

The accent colour marks the FreeTitan brand mark, selected controls, the
current input dot, and the access codes. The TV and wizard offer eight presets:
blue, coral, amber, teal, violet, pink, lime, and white. The settings API
accepts any `#rrggbb` value.

The clock supports 24-hour and 12-hour formats. The date supports `long`,
`short`, `iso`, `dd/mm/yyyy`, and `mm/dd/yyyy`. Change both in TV Settings,
under **Clock**.

### Backgrounds

The Home background has four modes:

| Mode | Behaviour |
| :--- | :--- |
| `builtin` | The built-in wallpaper at `design/wallpapers/05.jpg`. |
| `static` | One uploaded picture. |
| `random` | A random uploaded picture on each interval. |
| `order` | Uploaded pictures in the order you set on the phone remote. |

Rotation intervals are 15 seconds, 30 seconds, 1 minute, 3 minutes, 5 minutes,
30 minutes, and 1 day. Upload pictures on the phone remote under
**Background**. The browser resizes a picture to fit 1920 by 1080 and sends a
JPEG or PNG up to 8 MB. The server checks the dimensions again and stores the
file under `/var/lib/freetitan/var/home-backgrounds/` with a content-hash name.

To replace the built-in wallpaper in a custom build, put a new `05.jpg` in
`design/wallpapers/` and rebuild the rootfs. The build stages only the
`wallpapers/` directory from `design/`.

### Apps, pinned dock, and connections

The Home layout has three layers and scrolls down:

1. **App banner.** The focused app fills the screen with its name and rotating
   `featured` items (title, short meta line, and one-line summary). An app can
   set `background` to override the Home wallpaper while it is focused. The
   top bar keeps only the brand, optional weather, and a compact clock in the
   corner with the date beside it.
2. **Pinned dock.** The first six ids in `profile.apps` sit in the translucent
   glass dock at the bottom of the first screen. Set the order in the wizard,
   `/setup/` or the settings API. The **Pick your dock** step in `/setup/`
   lets you choose up to six apps, shows a live dock preview, and marks each
   docked app with its position. The first screen stops just above the app
   library so the header and top of the first row peek in.
3. **App library.** Press Down from the dock to scroll to the full app grid
   below. The **Search** button filters the library by name, genre, tagline, or
   featured title. The **Inputs** button switches ports next to Search. The
   **More** button holds hidden apps (`hidden: true` in the catalog) and TV
   tools.

The app tiles come from `/etc/freetitan/catalog.json` plus the four web
integrations in the settings profile. The seed catalog covers Netflix,
YouTube, Prime Video, Disney+, Spotify, Apple TV, Rakuten TV, Crunchyroll, Red
Bull TV, Plex, Jellyfin, HBO Max, Paramount+, Twitch, Deezer, Tidal, YouTube
Music, Kodi, and the TV tools.

Native apps launch through the PHI bridge first and keep the TV's own playback
path. Each native entry can set `"web": "https://..."` as a fallback: when the
native launch fails, the server opens that URL through the NAM browser helper.
The fallback needs the optional `freetitan-nam` helper or a working PHI web
launch path. Add your own entry to the catalog to add another app:

```json
{
  "id": "myapp",
  "label": "My app",
  "kind": "native",
  "target": "My App Name",
  "web": "https://example.com/",
  "tagline": "Short line for the banner.",
  "genre": "Streaming",
  "accent": "#4f8dff",
  "background": "/backgrounds/optional-picture.jpg",
  "featured": [
    { "title": "Featured title", "meta": "Series · Drama", "summary": "One line." }
  ],
  "order": 60
}
```

Set `"hidden": true` to keep an app out of the library and show it in More.
Use `"kind": "web"` with an `http(s)` or local path `target` for a pure web
app. The banner metadata is local catalog content, not a live feed from the
streaming app; edit it in the catalog file.

On the phone remote, open **Connections** to set URLs for Jellyfin, Plex,
Stremio, and Home Assistant. A connection needs an `http://` or `https://`
URL with a host to become active. The server adds one web tile per active
connection to `/api/catalog`.

Banner icons ship in `ui/tv/public/icons/banner/` and the seed catalog points
each app at `/icons/banner/<id>.jpg`. They are simple typographic placeholders
in each app's accent colour, not official logos, while custom apps and correct
banner artwork are being worked on. Set `icon` to any local image path or URL
to replace one. The build also stages the four stock app logos
from the TV firmware under `/icons/` (`/icons/netflix.png`,
`/icons/youtube.png`, `/icons/prime.png`, `/icons/disney.png`); point a
catalog entry at one of those paths to use it instead. Apps without an icon
fall back to an accent-tinted letter mark.

### Weather

The weather badge is optional. Search for a city in the phone remote under
**Weather**, or enter decimal coordinates. The phone browser calls the
Open-Meteo geocoder, then the TV fetches the forecast for those coordinates.
Leave the location empty to hide the badge.

### Privacy, Home hook, and smart home

- **Privacy.** The first-run wizard enables the telemetry, ACR, and ad-host
  block. TV Settings and the phone remote can turn the block on or off. The
  block keeps `app.titanos.tv` reachable so NetTV sign-up and Wi-Fi setup work.
- **Home screen.** The wizard can install the Home hook in one click. TV
  Settings can restore the stock Home or install the hook again. A restart
  applies the change.
- **Apple Home.** The setup code appears in TV Settings, the wizard, and the
  phone remote. You can turn the bridge off in `server.json` if you do not use
  HomeKit.
- **Home Assistant and MQTT.** Set the broker in the setup wizard, the phone
  remote under **Home Assistant & MQTT**, or the **MQTT** tab on `/admin/`.
  TV Settings shows the connection state. Home Assistant discovers the TV
  automatically; other MQTT smart homes use the same topics. See
  [Smart home integrations](smart-home.md).

### Default Home and reset

Press Home twice on the TV remote to open the built-in default Home once. This
bypasses a custom UI without resetting settings or moving the custom UI away.
TV Settings and the phone remote under **Default Home** have the same action as
**Go to default Home**.

**Reset default Home** is the permanent reset. It asks for confirmation first.
After you confirm, it restores the default accent colour, clock format, dock
order, built-in wallpaper, and clears the weather location. It keeps the TV
name, network name, audio preference, privacy block, integrations, access
code, and HomeKit settings.

If `/swdl/freetitan/custom-ui/` exists, the reset moves it to
`/swdl/freetitan/custom-ui.removed-<timestamp>` and serves the built Home
again. Use `tools/deploy_custom_ui.py --host <TV_IP> --remove` when the TV is
unreachable or a custom UI overrides the remote page.

### Admin page

The `/admin/` page is the server dashboard derived from Cactarium and
Glasshouse. It carries the deeper controls that do not fit the TV overlay:

| Tab | Use it for |
| :--- | :--- |
| Control | Remote keys, panel power, input switching, volume, playback, and picture presets. |
| Metrics | CPU, memory, process, and network telemetry from the TV. |
| Apps | Launch entries from the Titan OS catalog and the app row configuration. |
| Home | Home hook switch, telemetry block, weather coordinates, and the embedded launcher settings. |
| Picture, Audio, Game, Ambilight | TV controls exposed through the PHI bridge and JointSpace. |
| System | TV name, timers, HDMI-CEC, and system information. |
| MQTT | Broker connection, Home Assistant discovery, and generic MQTT topics. See [Smart home integrations](smart-home.md). |
| Server | JointSpace pairing, device id, and the access token. |

The FreeTitan Home at `/` reads the profile settings described above. The
Home tab on `/admin/` belongs to the Glasshouse-derived embedded launcher; use
TV Settings or the phone remote to change the FreeTitan Home.

## Edit the source

### Web apps

The three apps are plain Vite and TypeScript projects. Each has `npm run
typecheck` and `npm run build`.

| App | Entry point | Notes |
| :--- | :--- | :--- |
| `ui/tv` | `src/main.ts` | Renders Home, the overlays, the idle screen, and the remote key grid. |
| `ui/remote` | `src/main.ts` | Renders the remote, keyboard, connections, weather, and backgrounds. |
| `ui/setup` | `src/main.ts` | Renders the six-step first-run wizard. |

`ui/tv/src/style.css` defines the visual tokens at the top of the file:

```css
:root {
  --accent: #4f8dff;
  --bg: #05060a;
  --ink: #f5f7fb;
  --muted: rgba(245, 247, 251, 0.62);
  --line: rgba(255, 255, 255, 0.12);
  --glass: rgba(13, 15, 22, 0.52);
  --display: "Outfit", ui-sans-serif, system-ui, sans-serif;
  --text: "Manrope", ui-sans-serif, system-ui, sans-serif;
}
```

Outfit sets the display type (clock, TV name, titles) and Manrope sets the
interface text. Change the radii, spacing, glass, scrims, or type scale there.
Keep the `data-focus` attributes and the focus grid in `main.ts` if you want
the TV remote to keep working. Add `@media (prefers-reduced-motion: reduce)`
rules when you add motion.

The server serves the built `dist/` directories from `/`, `/setup/`, and
`/remote/`. Build them with `sh tools/build_ui.sh` or let
`tools/build_custom_rootfs.py` run `npm ci` and `npm run build` when a `dist/`
directory is missing.

### Server config model

`daemon/lib/config/config.go` defines every setting and default. The profile
block holds the daily customisation:

```json
{
  "profile": {
    "onboarded": true,
    "hostname": "living-room",
    "accent": "#4f8dff",
    "theme": "cinema",
    "audio": "auto",
    "apps": ["netflix", "youtube"],
    "time_format": "24h",
    "date_format": "long",
    "background": {
      "mode": "order",
      "pictures": [],
      "interval": 300
    }
  }
}
```

The full field list is in the
[configuration reference](../reference/configuration.md). The runtime copy
lives at `/var/lib/freetitan/server.json` with mode `0600`. The image seeds it
once and never overwrites it, so a rebuild keeps your settings.

### App catalog

`rootfs-overlay/etc/freetitan/catalog.json` is the seed catalog. Each entry
names a tile:

```json
{
  "id": "netflix",
  "label": "Netflix",
  "kind": "native",
  "target": "Netflix",
  "rows": ["apps"],
  "order": 30,
  "icon": "/icons/netflix.png"
}
```

- `kind: native` launches an installed TV app by its Titan OS target name.
- `kind: web` opens a URL in the TV browser.
- `kind: action` runs a UI or server action such as `inputs`, `settings`, or
  `ambilight`.
- `order` sets the tile position; ties sort by `id`.
- `hidden` keeps an entry in the catalog but out of normal rows.

The seed file is copied to `/etc/freetitan/catalog.json` on first boot. To
change a catalog on a running TV, edit the file inside the chroot and restart
the server:

```sh
chroot /tmp/freetitan-root /bin/sh
vi /etc/freetitan/catalog.json
/etc/freetitan/freetitan-init stop
/etc/freetitan/freetitan-init start
```

A malformed catalog is logged and ignored, so the TV keeps its controls. Check
the result in `/var/log/freetitan/server.log`.

### Bind mounts

`rootfs-overlay/etc/freetitan/bind-mounts` maps a file from the custom root
onto a path in the stock root:

```text
<source-inside-custom-root>:<target-in-stock-root>
```

Blank lines and `#` comments are ignored. The hook checks that both paths
exist and skips a line otherwise. Use this to replace a stock page or config
without touching the signed NFSB image. Back up the stock target and keep the
USB recovery stick before you enable a line.

### Fonts and art

The web apps load Outfit and Manrope from `daemon/assets/fonts/`. Both ship
under the SIL Open Font License with their licence files beside them. The
screenshots and built-in wallpaper live in `design/`. The repository banner,
logo, and social preview live in `assets/`. See
[design/PROVENANCE.md](https://github.com/abbguslof/freetitan/blob/main/design/PROVENANCE.md).

## Build and deploy a variant

1. Edit the files you want to change.
2. Run the checks:

   ```sh
   sh tools/build_ui.sh
   python3 -m unittest discover tests
   python3 tests/check_docs_links.py
   ```

3. Build and deploy:

   ```sh
   python3 tools/build_custom_rootfs.py --check
   python3 tools/build_custom_rootfs.py
   python3 tools/build_usb_deploy.py
   ```

The build writes a new `dashboard.version` with the build timestamp. The boot
hook reseeds the dashboard from the image when that value changes, while the
data image keeps `/var/lib/freetitan/server.json` and your uploads.

To use a different home source without editing this repo, pass `--tv-ui
<path>` to `tools/build_custom_rootfs.py`. The path needs a Vite project or a
prebuilt `dist/index.html`.

## Replace the whole Home UI

For full control of the TV screen, drop your own HTML, CSS, and JavaScript in
`/swdl/freetitan/custom-ui/` with an `index.html` at the top. The server
serves that directory at `/` and `/launcher` before the built dashboard, and
checks it on every request. No rebuild or reboot is needed. The built
`/setup/`, `/remote/`, `/admin/`, and `/api/` routes stay available.

```sh
cp -R examples/custom-ui my-ui
$EDITOR my-ui/index.html my-ui/style.css my-ui/app.js
python3 tools/deploy_custom_ui.py --host <TV_IP> my-ui
```

The page can call every `/api/*` route, render its own layout and focus
model, and include `/custom-ui.js` to handle the Home hook heartbeat and
access code. Delete `custom-ui/index.html` or run the deploy tool with
`--remove` to restore the built Home.

Read [Full custom UI](custom-ui.md) for the file layout, hook protocol,
events, API helper, deploy commands, and recovery.

### Other launcher options

- **Fork the built Home.** Keep the server, Home hook, and API, and replace
  `ui/tv` in the repository. Rebuild the rootfs to ship it in the image.
- **Use the toolkit's WPE path.** The
  [Make your own launcher](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/custom-launcher.md)
  guide in the toolkit covers `titan-render`, its page messages, background
  video, and TV settings. That path uses a full WPE WebKit runtime instead of
  the stock browser.

All paths keep the stock tuner, HDMI, DRM, and media stack. Test a new page
in a desktop browser first and keep the USB autoroot stick nearby.

## Share what you make

To share a theme, profile, or catalog entry, follow
[Share your setup](share.md). Keep secrets out of any file you post.
