# Cactarium integration

Status: **BUILT (host/unit)**. The Go server, the boot seeding, the Cinema API
actions and the Home hook installer are implemented and tested on the host.
The Home hook and the live TV actions have not been run on this unit yet.
The launcher preflight uses the public `/api/launcher/enabled` endpoint, so an
API token can stay enabled during installation (upstream PR #2).

Cactarium is a local server for Philips TitanOS TVs by
[Pedram Teymoori](https://github.com/PedramTeymoori/cactarium), modelled on
[Glasshouse](https://github.com/rorygallagher2024/glasshouse) by
[Rory Gallagher](https://github.com/rorygallagher2024). FreeTitan vendors its server engine
and keeps the Cinema design. The vendored tree and the local changes are in
`third_party/cactarium/`; the upstream licence and notice travel with it.

## What came across

| Cactarium solution | Where it lives in FreeTitan |
| :--- | :--- |
| Local Go server, one static binary | `third_party/cactarium/server`, built into the rootfs as `/etc/freetitan/bin/freetitan-server` in the writable data image |
| JointSpace client, Digest auth, pairing | `/api/pair/*`, `/api/key`, `/api/volume`, `/api/power`, `/api/ambilight` |
| State cache and telemetry | `/api/state`, `/api/stats`, the Cinema System panel |
| Home Assistant over MQTT | `/admin/` MQTT tab; defaults to `mqtt.prefix: "freetitan"` |
| TitanOS cloud-launcher block | `launcher.block_titanos` config, `netblock` at start and on settings change |
| PHI bridge (native settings, sources, app launch) | the Home hook and `POST /api/tv/phi`, used by Cinema |
| Home-button hook | `tools/install_home_hook.py` installs the Cactarium `phi-hook.js` loader into `/swdl/UI/page` |
| Dashboard for setup | served at `/admin/`; Cinema remains the home design |
| Input source enumeration | Cinema Inputs panel through `POST /api/tv/phi {"method":"sources"}` |

## Obstacles carried over

- **The TV userland is 32-bit.** The build uses
  `CGO_ENABLED=0 GOOS=linux GOARCH=arm GOARM=7`; the binary is static and has
  no TV-side runtime dependency.
- **Port 8080 is taken** by another process on this firmware. FreeTitan keeps
  its existing `:8088`, and the server config uses `:8088`.
- **Inbound traffic is dropped by the boot firewall.** The init adds an
  `INPUT` accept rule for the port at every start, like `cactariumctl` did. The
  rule is not persistent by design.
- **The stock `/usr` bind hides the image `/usr`.** The boot hook seeds the
  server binary, the init and the dashboard into the writable data `/etc`
  before the stock `/usr` bind, and updates them when
  `etc/freetitan/dashboard.version` changes.
- **The host-built image loses SELinux xattrs.** The existing stock `/bin`,
  `/lib`, `/sbin`, `/usr` binds remain; the server and dashboard only need
  ordinary data files. The Home hook's page copy is relabelled `default_t`, the
  label the browser may read.
- **Home needs an early local surface.** The Cactarium hook intercepts Home in
  the native PHI page, shows Cinema in a full-screen iframe, and leaves the
  stock home on a double press. It replaces the older hard-float preload
  trigger and its cold-boot timing.
- **Suspend is suspend-to-RAM.** The server treats a reachable TV as `On`
  unless `/6/powerstate` gives a real value; `screenstate: "Off"` is not used
  as a power signal.
- **Plain `reboot` does not work.** The vendored restart path uses
  `sync; reboot -f`, as the toolkit research requires.
- **Ambilight writes differ by firmware.** The server exposes both
  `/6/ambilight/currentconfiguration` (styles) and `/6/ambilight/mode`
  (`internal`, `expert`, `lounge`). Cinema uses the style calls for Follow
  video and Music, and `lounge` for Lounge. If a write is rejected, the sheet
  says so inline and reloads the real state.
- **No fake controls.** Cinema still hands native Settings, TV Guide and Media
  to the TV. The server backs only values it can actually read or write.

## Firmware differences

Two external projects report Titan OS firmware where the control surface differs
from the lab unit. Treat these as REPORTED, not verified here. See
[Titan OS control surfaces](reference/titan-os-control.md) and the toolkit note
for the full payloads.

- **App and source endpoints can be closed.** `/6/applications`, `/6/apps`,
  `/6/sources`, and `/6/favoritelist` returned 403 on a `55PML9019/12`;
  `/6/activities/launch` returned 405. Keep the PHI bridge and native handoff.
- **JointSpace dislikes bursts.** The same report measured wedging under rapid
  calls and large list dumps. Space calls, reuse the Digest challenge, and do
  not poll routine state when another surface can answer.
- **`powerstate` can report `On` in quick standby.** Use reachability or
  `channels/state`.
- **Ambilight Off is ignored by the direct calls.** The working path sets menu
  node 300 to child 310. Cinema's style and mode calls are not enough on that
  firmware.
- **There is no source API.** The reported fallback is a Sources-drawer macro
  over MQTT. Do not confirm Screen mirroring.
- **DRM is model-specific.** The reported `55PML9019/12` uses Nagra, not
  Widevine.

Titan OS MQTT on 8883 is a reported fallback for app launch, keys, keyboard, and
home state. FreeTitan does not ship an MQTT client; Cactarium keeps its
JointSpace and PHI paths.

## Build

```sh
python3 tools/build_custom_rootfs.py --check
python3 tools/build_custom_rootfs.py
```

The build needs Go 1.22 or later to compile the vendored server. Use
`--server-binary <path>` for an already built ARM binary or `--skip-server` to
build the static-only fallback; without the server the init starts BusyBox
httpd and the Cinema page has no live API.

The rootfs build stages the stock font and offline-launcher icons next to the
Cinema page, so the design keeps its type and app icons. The assets are
gitignored and are copied only on a machine that has
`assets/firmware/apext0/`. See [install](guides/install.md).

Install the resulting images and boot hook exactly as before. The first boot
seeds `/var/lib/freetitan/server.json` (mode 0600) and the dashboard into the
writable data image. The runtime config is not overwritten on later boots.

## Use

- **Cinema:** `http://<TV_IP>:8088/`. The same page is served at `/launcher`
  for the Home hook.
- **Pairing and settings:** `http://<TV_IP>:8088/admin/`, Server tab. Paste the
  JointSpace app secret, start pairing, enter the PIN the TV shows, finish.
  The app secret is not shipped with FreeTitan. The admin page also keeps the
  Cactarium Home/Apps/launcher-background tabs; Cinema does not use those
  launcher settings, so the Server, MQTT and advanced tabs are the useful ones.
- **Home hook:**

  ```sh
  python3 tools/install_home_hook.py --host <TV_IP> --install
  # unplug the TV from AC for 10 seconds
  ```

  `--status` reports the copy, the loader line and the mount. `--remove` moves
  `/swdl/UI` to `/swdl/UI.off-*`; cold boot restores the stock page. The hook only enables
  itself after `GET /api/launcher/enabled` answers; if the server is down,
  Home stays stock. `launcher.enabled: false` (the admin Home tab's TitanOS
  Home choice) also turns it off without a reboot. If Cactarium's own
  `phi-hook.js` was installed on this TV before, remove that Home hook and
  cold boot first; the installer refuses to put a second Home hook on the
  page.
- **Settings:** the Cinema Settings tile and topbar gear remain the native
  handoff (`loadLocalUI('setting')` or the JointSpace `Settings` key). Server
  pairing, MQTT and the advanced TV settings are in `/admin/`.
- **Home Assistant:** MQTT tab in `/admin/`; the topic prefix is `freetitan`.
- **Cloud-launcher block:** set `"block_titanos": true` under `launcher` in
  `/var/lib/freetitan/server.json` and restart the server, or use the settings
  API. The firewall rules are re-applied at start and do not survive a reboot.
- **Server control:** from the root shell,
  `chroot /tmp/freetitan-root /bin/sh /etc/freetitan/freetitan-init check`
  (also `start` and `stop`).

## Recovery

- Remove the Home hook: `--remove` moves `/swdl/UI` to `/swdl/UI.off-*` and
  removes the staging directory, then cold boot. `/swdl/UI` is absent, so the
  vendor no longer mounts the copy. Delete `/swdl/UI.off-*` after the reboot.
  The stock PHI page is read-only and was never modified.
- If the hook or server misbehaves, create
  `/mtd_rwarea/apdat/no_custom_rootfs` and cold boot. The stock UI and the
  root shell remain.
- The Home hook's own kill switch is the server: stop it (or rename
  `freetitan-server`) and Home is stock after the hook's next check.

## Security

The server has no access token by default, exactly as upstream. It listens on
`:8088` on the LAN and the init opens that port. Do not port-forward it. Set a
token in `config.json` if the LAN is not trusted; `/admin/` accepts it as a
`?token=` once and stores it. The runtime config lives in the writable data
image at `/var/lib/freetitan/server.json` (mode 0600), not under the
world-writable `/mtd_apdat` tree. The JointSpace app secret, pairing
credentials and MQTT password are in that file.

Unlike upstream, the vendored server also refuses cross-origin control writes:
a write must come from the same origin or a loopback/file origin, and a
body-carrying control write must be `application/json`. This blocks the
simple-request CSRF a browser page could otherwise use against the TV's
unauthenticated API. The admin page, the Cinema page and the upstream scripts
already send JSON. Exempt: the hook's `text/plain` PHI result and diagnostics,
the loopback/secret debug channel, the no-body restart and forget routes, and
the JPEG wallpaper upload.
