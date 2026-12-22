# FreeTitan server

Status: **Verified on the lab TV for runtime and API**; host and unit tests
pass. First-run onboarding and Home hook install are done. HomeKit pairing and
web launch checks remain open. See
[State](https://github.com/abbguslof/freetitan/blob/main/STATE.md).

The FreeTitan server is the local daemon in `daemon/`. One static Go binary
provides JointSpace control, pairing, telemetry, MQTT and Home Assistant, the
PHI bridge, the app catalog, the capability contract, web integrations, and the
HomeKit bridge. It writes its runtime config to `/var/lib/freetitan/server.json`
with mode 0600.

## Provenance

The daemon began as a fork of
[Cactarium](https://github.com/PedramTeymoori/cactarium) by Pedram Teymoori
(MIT). Cactarium draws on
[Glasshouse](https://github.com/rorygallagher2024/glasshouse) by Rory Gallagher
(MIT). FreeTitan absorbed that code into the first-party `daemon/` module and
keeps both upstream notices.

The product name in this repo is the FreeTitan server. A few upstream
identifiers remain in the code, including the pairing app id `app.cactarium`
and the `X-Cactarium-Token` header, because the TV and the embedded admin page
use them.

## What the server does

| Area | Where it lives |
| :--- | :--- |
| Local API | `/api/*` on `:8088`: state, keys, volume, power, source, launch, catalog, caps, settings, Ambilight, PHI |
| JointSpace | `lib/jointspace`: discovery, Digest auth, pairing, keys, volume, power, Ambilight |
| Telemetry | `lib/telemetry`: `/proc` and `/sys` sampling for `/api/stats` |
| Home Assistant | `lib/mqtt`, `lib/ha`: MQTT discovery and entities. The default topic prefix is `freetitan`. See [Smart home integrations](guides/smart-home.md) |
| PHI bridge | `lib/routes/phi_*` and `assets/phi-hook.js`: native settings, sources, app launch |
| NAM browser fallback | `lib/namlaunch` and `tools/freetitan-nam.c`: `libnam` generic shortcut launch |
| App catalog | `lib/catalog`: manifest model for native, web, and action tiles |
| Capability contract | `lib/caps`: the level and flags the jailbreak layer reports |
| Integrations | `lib/integrations`: Jellyfin, Plex, Stremio, Home Assistant tiles |
| HomeKit | `homekit.go`: HAP Television with power, volume, mute, and inputs |
| Admin page | `/admin/`: the embedded Cactarium and Glasshouse-derived admin page for control, metrics, apps, picture, audio, game, Ambilight, system, MQTT, and server pairing |
| Home and clients | `ui/tv` at `/`, `ui/setup` at `/setup/`, `ui/remote` at `/remote/` |

The admin page also carries the Home tab from the Glasshouse-derived embedded
launcher. FreeTitan Home at `/` reads the `profile` block that TV Settings,
the wizard, and the phone remote write. The
[customisation guide](guides/customize.md) maps each surface to its settings.

The server accepts `-custom-ui <dir>`; `freetitan-init` passes
`/swdl/freetitan/custom-ui`. When that directory has `index.html`, the server
serves it at `/` and `/launcher` and serves custom files before same-path
files in the built dashboard. Server routes keep their own handlers. The
directory is checked on each request, so removing `index.html` restores the
built Home without a restart. `GET /` and `GET /launcher` with `?default=1`
always serve the built Home, which is how the Home hook handles a double Home
press and the **Go to default Home** action. See
[Full custom UI](guides/custom-ui.md).

## Runtime paths

- `:8088` serves the home at `/`, the setup wizard at `/setup/`, the phone
  remote at `/remote/`, the admin page at `/admin/`, and the API.
- `:51826` serves HomeKit. `freetitan-init` opens both TCP ports at boot.
- `/var/lib/freetitan/server.json` holds the runtime config. The image seeds it
  once and never overwrites it.
- `/run/freetitan/caps.json` holds the capability contract. A level layer can
  replace it before the chroot starts.
- `/etc/freetitan/catalog.json` holds the app catalog. The boot hook seeds it
  once.
- `/etc/freetitan/bin/freetitan-nam` is the optional ARMHF helper for the NAM
  browser fallback. The boot hook copies it from the image.
- `/swdl/freetitan/custom-ui/` is the optional owner UI directory. It lives
  outside the images and survives a rebuild. When `index.html` exists, the
  server serves it before the built Home.

## NAM browser fallback

Web app launches go through the PHI hook first. Native catalog apps can set a
`web` fallback URL; when the native launch fails, they use the same browser
path. If the hook cannot answer or refuses the launch, the server tries the
optional ARMHF helper `/etc/freetitan/bin/freetitan-nam`. The helper registers a temporary client
with the TV's `libnam.so`, probes the AppManager `generic` shortcut, closes it
when it is already active, and asks it to open the URL. The request is the
`0x106` shortcut command with operation `2` and the 8 KiB argument field.

The helper is built from `tools/freetitan-nam.c` when
`arm-linux-gnueabihf-gcc` (or `--nam-cc`) is available, or copied with
`--nam-helper`. Without either the build warns and omits the fallback; the PHI
path is unchanged. The URL is passed on stdin, validated as `http(s)`, and never
goes through a shell. `LD_LIBRARY_PATH` adds the stock
`/mtd_apexe/board/lib/nlib:/mtd_apexe/board/lib` paths for `libnam.so` and its
dependencies. No firmware file, SELinux policy, or persistent system file is
changed. The `generic` window is declared at 1280×720.

The NAM path is built and host-tested. Prometheus exercised the same shortcut
on a `TPN258E`/`NT72676` `058.010.032.001` unit, and the extracted
`TPN256E`/`NT72690` `056.002.236.191` `ap0` contains the matching NAM exports
and `generic=y` shortcut. FreeTitan is installed on the lab TV and the helper is
present; a live NAM launch remains an open hardware check. If `generic` stays
open or the helper is missing, the launch fails with both backend errors.

## Constraints

- The TV userland is 32-bit. The build uses
  `CGO_ENABLED=0 GOOS=linux GOARCH=arm GOARM=7`. The binary is static.
- Another process holds port 8080 on this firmware. The server uses 8088.
- The boot firewall drops inbound traffic. `freetitan-init` adds an INPUT
  accept rule for 8088 and 51826 at each start. The rule does not survive a
  reboot.
- The stock `/usr` bind hides the image `/usr`. The boot hook seeds the server
  binary, the init, and the web apps into the writable `/etc` before the bind.
- The host-built image loses SELinux xattrs. The stock `/bin`, `/lib`, `/sbin`,
  and `/usr` binds stay. The hook copies the stock `iptables` and `ip6tables`
  binaries into `/etc/freetitan/bin` so they run without the `iptables_exec_t`
  domain transition, which cannot traverse the chroot root under the stock
  enforcing policy.
- The hook uses `/mtd_rwarea/apdat/busybox losetup` for both loop images. The
  system BusyBox 1.36 `losetup` attaches `/swdl` images read-only on this
  firmware, which leaves the data image unusable.
- Do not block the whole `titanos.tv` suffix. `libnettvp` uses
  `app.titanos.tv` for NetTV sign-on; blocking it hangs Wi-Fi setup on
  "signing up" and leaves the TV on the `DP_201` offline error.
- The Home hook loads `/launcher` from `http://localhost:8088` in a `file://`
  PHI page, so a `SameSite=Strict` cookie is not sent in that iframe. The TV
  server runs with `AllowLoopback`: requests from 127.0.0.1/::1 are trusted,
  which signs in the TV's own browser even after a phone setup. LAN API clients
  still need the access code.
- The launcher iframe must send `{src:"cactarium-launcher", type:"ready"}` and
  `{src:"cactarium-launcher", type:"alive"}` every 2 seconds. `phi-hook.js`
  falls back to the stock dashboard when `ready` misses its 3.5 second deadline
  or `alive` misses its 9 second window.
- Standby is suspend-to-RAM. The server treats a reachable TV as `On` unless
  `/6/powerstate` returns a real value.
- Ambilight writes differ by firmware. The server exposes styles and the
  `internal`, `expert`, and `lounge` modes. A rejected write returns an error
  the UI shows.
- The server backs only controls it can read or write. It hands native
  Settings, TV Guide, and Media to the TV.

## Firmware variance

External reports cover `55PML9019/12` and `77OLED759/12`. Treat these as
REPORTED, not verified here. See
[Titan OS control surfaces](reference/titan-os-control.md).

- Some firmware returns 403 for `/6/applications`, `/6/apps`, `/6/sources`, and
  `/6/favoritelist`. Keep the PHI bridge for launch and sources.
- JointSpace can wedge under bursts. Space calls, reuse the Digest challenge,
  and avoid polling when another surface answers.
- `powerstate` can report `On` during quick standby. Use reachability or
  `channels/state`.
- Ambilight Off can be ignored by direct calls on some firmware. The reported
  path sets menu node 300 to child 310.
- Some models use Nagra instead of Widevine.

Titan OS MQTT on 8883 is a reported fallback for app launch, keys, keyboard,
and home state. The FreeTitan server uses JointSpace and the PHI bridge.

## Build

```sh
python3 tools/build_custom_rootfs.py --check
python3 tools/build_custom_rootfs.py
```

The build needs Go 1.22 or later. Use `--server-binary <path>` for an existing
ARM binary, or `--skip-server` for the BusyBox httpd fallback. Without the
server, the page has no live API.

The first boot seeds `/var/lib/freetitan/server.json` (mode 0600) and the web
apps into the writable data image.

## Use

- Home: `http://<TV_IP>:8088/`.
- Setup: `/setup/`. Phone remote: `/remote/`. Admin: `/admin/`.
- Customisation: [Customise FreeTitan](guides/customize.md). Full UI
  replacement: [Full custom UI](guides/custom-ui.md). Shareable profiles:
  [Share your setup](guides/share.md).
- Access code: the wizard sets it. The phone enters it once; the TV keeps a
  same-site session.
- Privacy: the first run blocks TitanOS telemetry, ACR, and the known
  ad-bidding hosts. `app.titanos.tv` stays reachable for NetTV sign-up and
  Wi-Fi setup; the Home hook hides the cloud home. Change it in Settings or in
  `/api/settings`.
- Keyboard: the phone remote's text field types through `/dev/uinput` when the
  daemon can create a virtual keyboard; the TV's own `/6/input/text` is the
  fallback. ASCII only.
- Backgrounds: upload JPEG or PNG pictures from the phone remote, then choose
  built-in, one picture, shuffle, or rotation in Settings. Pictures live under
  `/var/lib/freetitan/var/home-backgrounds/` and are served at `/backgrounds/`.
- Weather: optional. Search a city in the phone remote or enter decimal
  coordinates; the phone browser does the Open-Meteo geocoding lookup and the
  TV's badge reads Open-Meteo's forecast. Nothing else on the TV uses the
  location.
- Home screen: the wizard can install the Home hook. Settings can restore the
  stock Home.
- Pairing: open `/admin/`, Server tab. Paste the JointSpace app secret, start
  pairing, and enter the PIN the TV shows. FreeTitan does not ship the app
  secret.
- Home Assistant or another MQTT smart home: set the broker in the setup
  wizard, the phone remote under **Home Assistant & MQTT**, or the MQTT tab in
  `/admin/`. The topic prefix is `freetitan` by default. Installs that used the
  earlier `cactarium` prefix should update the broker and Home Assistant
  config, or set the prefix back in `server.json`. See
  [Smart home integrations](guides/smart-home.md) for the entity list and raw
  topic reference.
- Home hook:

  ```sh
  python3 tools/install_home_hook.py --host <TV_IP> --install
  ```

  Unplug the TV for 10 seconds after install. `--status` reports the copy, the
  loader line, and the mount. `--remove` moves `/swdl/UI` to `/swdl/UI.off-*`;
  a cold boot restores the stock page.
- Server control:

  ```sh
  chroot /tmp/freetitan-root /bin/sh /etc/freetitan/freetitan-init check
  ```

  `start` and `stop` also work.

## Recovery

- Remove the Home hook with `python3 tools/install_home_hook.py --remove`, then
  cold boot. Delete `/swdl/UI.off-*` after the reboot.
- Create `/mtd_rwarea/apdat/no_custom_rootfs` and cold boot to disable the
  custom rootfs. The stock UI and the root shell remain.
- Stop the server or rename `freetitan-server` to make Home stock at the hook's
  next check.
- Create `/mtd_rwarea/apdat/no_custom_rootfs` and cold boot to disable the whole
  custom rootfs.

## Security

The first-run wizard sets an access code through `/api/setup/claim`. LAN
clients send it in `X-Cactarium-Token`, a `token` query parameter, or the
same-site `freetitan_session` cookie that the TV browser keeps. Requests from
loopback are trusted so the TV's own browser can load Home inside the `file://`
PHI page. Set a stronger code in Settings if the LAN is not trusted, and do
not port-forward the server.

The runtime config holds the access code, JointSpace app secret and pairing
credentials, MQTT password, and HomeKit setup code at mode `0600`. Treat
`/var/lib/freetitan/server.json` as private and never share it.

Uploaded Home background pictures are served at
`/backgrounds/<sha256-prefix>.<ext>` without the access token, because an
`<img>` cannot send one. The name is a content hash, and the list, upload, and
remove routes stay authenticated. Anyone on the LAN who knows a picture URL can
view that picture. The Glasshouse-derived wallpaper sets use the same pattern
at `/launcher/wallpaper`.

The daemon refuses cross-origin control writes. A write must come from the same
origin, a loopback origin, or a file origin, and a body write must be
`application/json`. Exempt routes: the hook's `text/plain` PHI result and
diagnostics, the loopback/secret debug channel, the no-body restart and forget
routes, and the JPEG/PNG uploads for wallpapers and Home backgrounds.

Home and remote keys stay on the trusted LAN. The root shell on `:2323` has no
authentication while it runs; keep the USB stick and use the root shell on a
trusted network. See [SECURITY.md](https://github.com/abbguslof/freetitan/blob/main/SECURITY.md)
for the full exposure list.
