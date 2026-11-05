# FreeTitan Custom OS Plan

Status: **PLAN** (2026-10-30). This is the working plan for a local-first,
debloated, no-telemetry Titan OS. It supersedes the archived
`custom-os-blueprint.md` and `titanos_custom_firmware_blueprint.md` wherever
they conflict with what is now verified on the TV.

The short version:

> Keep the panel, tuner, HDMI, picture/audio pipeline, Ambilight, Widevine L1,
> and VPU. Replace the cloud home with a FreeTitan local UI. Remove the
> ad/ACR/telemetry and cloud-store machinery from startup, not just DNS-block
> it. Make the TV's outbound policy default-deny, with a tested per-app
> allowlist for the few services that genuinely need the internet. The only
> install surface is a local app manager; the stock cloud store is removed.

## Update 2026-10-31 — Track A+ verified

The runtime app copy works through the vendor `/swdl` seam, not `apdat`:

- `com.tpv.opera` is copied to `/swdl/com.tpv.opera`; the stock
  `run_custom_impl.sh` mounts it over the live app at boot.
- Label scheme: directories `idtv_data_t`, regular files `default_t`,
  executables `tpvopera_exec_t`, symlinks `default_t`. The `/mtd_rwarea`
  overlay is dead because `run.sh` runs `restorecon -RF /mtd_rwarea` after
  `customer_env.sh`.
- The FreeTitan dashboard is in the offline-launcher slot. A one-shot boot
  trigger (`freetitan_boot.sh`, `0x74` to `/brctl_mq`) opens it after
  `browser.out` starts. The dashboard is visible and the remote moves focus.
- The action bridge is the stock offline-launcher native API
  (`loadLocalUI`, `GotoOpenInternet`, `GotoNetflix`, `GotoYoutube`,
  `GotoDisney`, `GotoAIV`, `loadApp`), not the unproven `28001` WebSocket.
  Settings, Netflix, and Watch TV were tested.
- The local Pi-hole denies `app.titanos.tv` and `eu.app.titanos.tv`; the cloud
  home is blocked. Boot shows FreeTitan, and Home spins/loads then falls back
  to FreeTitan. The blocked `ui/page` shell is blank and briefly visible when
  Settings closes the offline launcher; Settings still opens.
- Debloat (verified): `/swdl/data` custom `nvt.app.ini` over the live data dir;
  the appmgr binary mount is denied by SELinux. Disabled `det`, `cul`, `xtv`,
  `poss`, `sambatv`, `apvr`, HbbTV/opapp, `cpumonitor`, `dabservice`,
  `dialserver`, `p2pmgr`, `wfdapp`, `uhttpd`, `youtubekids`,
  `upgrade_airserver`. Voice supervisor; `autorun.*`/`NetUpdate_DB` handled.
- Home still shows a ~2-minute cloud retry before FreeTitan; the Pi-hole
  NXDOMAIN/fast-fail mode is the next fix.
- Keyboard (open): the main `com.tpv.opera` has no IME; the `nbrowser` IME
  assets are not triggered by page input, `start-ime`, `loadLocalUI('osk')`,
  `--enable-virtual-keyboard`, `--ime-mode`, or `IME_VIRTUAL_KEYBOARD`. The
  `/swdl/com.nvt.opera` flag test broke Settings and was rolled back. A native
  webview app or the IME/`omi_platform` protocol is next.
- SELinux stays Enforcing.

---

## Update 2026-11-05: full custom rootfs

The runtime NFSB bypass makes a full custom userland practical without a
boot-chain write. `tools/build_custom_rootfs.py` builds the stock rootfs +
FreeTitan overlay + `design/variants` dashboard as an LZO SquashFS, with a
separate 64 MiB ext4 data image for writable `/etc`, `/var`, `/home`,
`/root`, `/opt`, and `/usr/local`. The boot hook mounts both under `/tmp`,
binds the stock labeled `/bin`/`/lib`/`/sbin`/`/usr`, seeds the dashboard and
init into the writable data `/etc`, and runs `freetitan-init`; the stock
kernel, PID 1, drivers, DRM, and recovery layer remain. **Verified on
hardware 2026-11-05** (root chroot, dashboard server, cinema page, persistent
`/etc` writes). See [10-custom-rootfs.md](research/10-custom-rootfs.md).

## 1. Goals

1. **Local-first UX.** Boot to the local dashboard or the last input. The Home
   key opens the FreeTitan dashboard, not `app.titanos.tv`.
2. **Keep normal TV functions.** Tuner, HDMI 1-4, sources, settings, picture
   modes, audio, volume, Ambilight, remote, CEC, standby, and DRM playback.
3. **Keep the certified media stack.** Widevine L1, the Novatek VPU, hardware
   decode, and the native Netflix/YouTube/Prime/Disney paths stay intact.
4. **Remove bloat, don't just block it.** Ads, ACR, telemetry, the stock cloud
   store, recommendations, voice-assistant tests, unused HbbTV/opapp shortcuts,
   and demo apps are removed from startup and, where practical, from the
   manifest. The TV UI is ad-free; the only install surface is a local app
   manager.
5. **FreeTitan identity.** The dashboard is branded FreeTitan, shows the current date
   and time, and carries a small "created by gulo" credit. It stays simple,
   intuitive, and free of external assets.
6. **No unsolicited egress.** Default-deny outbound traffic. Allow only the
   local LAN, local DNS/NTP, and tested per-app destinations. No analytics,
   ad auctions, ACR, OTA checks, or cloud accounts unless the user explicitly
   opens an app that needs them.
7. **Reversible.** No rootfs, bootloader, or eMMC writes in the safe track.
   The root hook, USB autoroot, and `customer_env.sh` are the recovery path.
8. **Local control.** A local dashboard, local keyboard, local app manager, and
   later local companions (AirPlay/HomeKit, Moonlight, Stremio, Hue/WLED) are
   the features worth adding.

## 2. Non-goals

- Replacing the whole OS with Debian/Arch. That loses the certified DRM/VPU
  and the picture pipeline.
- A DNS/TLS hijack of `app.titanos.tv`. The public research already documented
  `DP_203` and TLS pinning; breaking the origin breaks the UI.
- A remote exploit or a cloud bypass for a TV you do not own.
- `init=`/bootloader experiments without a proven unbrick path.

## 3. Ground truth that shapes the plan

These are verified on this TV and must be respected:

- The visible home is `com.tpv.opera/bin/browser.out` (Chromium 122, a child of
  `idtv`) loading `app.titanos.tv`.
- `nbrowser` (Chrome 124, CDP `:7788`) is the separate Internet-browser app. A
  local page loads and displays on the panel in `nbrowser`, but remote input
  does not reach it yet.
- The native `mframework/webui/PHI/page`, `/mtd_apdat/ui/page`, and
  `/swdl/UI/page` are **not** the visible home. Replacing them did not change
  the cloud home.
- A full `com.tpv.opera` overlay broke the UI. Overlayfs is unavailable
  (`mount -t overlay` -> `No such device`). File bind mounts are denied by
  SELinux; directory bind mounts work.
- `nvt.app.ini` is the app manifest. `appmgr` starts apps from it and supports
  `--applist`, per-app INI, and shortcuts.
- `/swdl` is the vendor-supported directory overlay for specific components.
  `customer_env.sh` is sourced as root before `appmgr`.
- Streaming apps need Widevine, CDN/auth traffic, and time. An allowlist must be
  per app and tested, not guessed.
- The persistent root shell on `:2323` works; the current `customer_env.sh` is
  root-hook-only.

## 4. Target architecture

```text
+-----------------------------------------------------------------------+
| Native hardware + media stack (untouched)                            |
| panel/TCON | tuner | HDMI | CEC | picture/audio | Ambilight          |
| Widevine L1 | Novatek VPU | hardware decode                           |
+-----------------------------------------------------------------------+
| Minimal native services                                              |
| idtv/framework-daemon  -> settings, sources, picture, audio, OSD     |
| wayland/weston         -> display server                             |
| appmgr                 -> custom minimal app list                    |
| netcmdd                -> network control (keep until proven unused) |
| bluetoothd             -> only if Bluetooth is used                  |
| AirPlay/mDNS stack     -> only if AirPlay is wanted                  |
+-----------------------------------------------------------------------+
| FreeTitan local shell                                                   |
| local dashboard/home | local keyboard/remote | action bridge         |
| local app manager    | supervisor            | network policy        |
| tv-cli               |                       |                       |
+-----------------------------------------------------------------------+
| Optional companions                                                  |
| AirPlay/HomeKit | Moonlight | Stremio | Hue/WLED | phone remote       |
+-----------------------------------------------------------------------+
```

### Boot and Home behavior

- Boot target is configurable: last input or the FreeTitan dashboard.
- Home opens the FreeTitan dashboard.
- Back from the dashboard returns to the last input.
- The cloud home (`browser.out` / `app.titanos.tv`) is not started.
- Native Settings, Sources, picture, audio, and OSD remain available.

### Input path

**Primary: use the built-in offline launcher inside `browser.out`.** It is
already the focused surface, so input works. Stage a full copy of
`com.tpv.opera` on `/swdl`; the vendor `run_custom_impl.sh` mounts it at boot.
Replace the FreeTitan page in the copy's `offlinelauncher` slot. Keep the
`offlinelauncher` URL/origin and the stock `browser_ipc` object so page
privileges and input stay intact. A narrow page bind mount is denied by
SELinux; the full `/mtd_rwarea` overlay is reset by the boot restorecon. Use
`/swdl`.

The verified trigger is `BTCTL_CMD_OPEN_OFFLINELAUNCHER` (`0x74` to
`/brctl_mq`), run by `freetitan_boot.sh` after `browser.out` starts. The
**cloud-home block** (`app.titanos.tv` / `eu.app.titanos.tv`) at the local
DNS/firewall is still the path to make the offline launcher the only home;
test it with the USB recovery stick. Do not hijack TLS.

Implementation facts:

- The URL cache files (`default_titanlauncher_url.txt`,
  `titanlauncher_dau.txt`) are **outputs**, not the initial home source. Setting
  both to the local dashboard and making them immutable still booted the stock
  cloud home.
- A narrow directory bind mount over only `pages/offlinelauncher` is denied by
  SELinux (`tpvopera_t` mounton).
- A full `com.tpv.opera` copy under `/mtd_rwarea` **black-screens** because
  `run.sh` runs `restorecon -RF /mtd_rwarea` after `customer_env.sh` and resets
  the copy's labels. The same copy under `/swdl/com.tpv.opera` works; `/swdl`
  is not relabeled by that restorecon.
- The native RPC at 28001 accepts the native UI but returns HTTP 400 to a raw
  proxy and `ws-error` from `nbrowser`; it is not a general browser action
  bridge on this build. The dashboard uses the stock offline-launcher native
  API instead (see section 7).
- The stock offline launcher works: the preload helper sends `0x74` to
  `/brctl_mq`, the launcher opens, is focused, and accepts remote input. The
  FreeTitan page is installed in that slot and the boot trigger opens it.

### Current Track A+ home (verified 2026-10-31)

The working local home is the **stock offline launcher** with the FreeTitan page
installed in the `/swdl/com.tpv.opera` copy, opened by the one-shot boot trigger
or `0x74`. It is local, focused, and input works. The dashboard's tile actions
use the stock native bridge; Settings, Netflix, and Watch TV were tested. The
visible cloud `browser.out` surface remains behind it, and Home returns to the
cloud home.

Next, either test a direct local URL in the copy's `run_browser.sh` (one reboot,
rollback to the stock script) or block the cloud home at the network layer
(test with the USB stick) so `browser.out` falls back to the local launcher. The
stock store is a bookmark front; Stremio is not an installed app. The stock
offline launcher's app list JSON can still be used to remove bloat.

The next options, effort/risk/time estimates, and the recommended sequence are
in [full-access options](research/08-full-access-options.md). Current TV and
staged-file state is in [STATE](STATE.md).

**Fallback: `nbrowser` focus via NAM.** `nbrowser` is the separate Internet
browser; it is visible over a stopped `browser.out` but not focused. The
appmgr wire command is `0x106`, the payload is `0x2038` bytes, the app name is
at `+0x00`, the optional switch-on parameter at `+0x28`, and the control value
`2` (foreground) at `+0x2028`. Use a one-shot ARM helper calling
`LIBNAM_APP_SendCommand(0x106, buf)`; a preload constructor is less certain
because registration/timing are unproven.

**Do not** use the kill-loop watchdog as the home. It was only a proof and left
`idtv`/`browser.out` lifecycle broken.

## 5. Debloat strategy: remove, don't block

### 5.1 Principle

Blocking a domain at DNS leaves the app running and can break the UI. The plan
is to stop starting the bloat, not to black-hole its traffic. Network blocking is
a second layer for leftovers and for apps that cannot be removed.

The browser is a **user-requested tool, not bloat**. The stock cloud store is
removed; the local app manager is the install path. "Bloat" means ads, ACR,
telemetry, recommendations, preloaded ad surfaces, the cloud store, and unused
background apps — not the browser or the local installer.

### 5.2 Remove at the app-manager layer (verified via the data dir)

The appmgr binary bind mount is denied by SELinux (`appmgr_t` mounton), even
from `/swdl` with an `unlabeled_t` root. The working seam is the data
directory:

1. Copy `/mtd_apexe/board/data` (1.6 MB) to `/swdl/data`.
2. Edit `/swdl/data/nvt.app.ini`; set the bloat flags to `n`.
3. Mount `/swdl/data` over `/mtd_apexe/board/data` from `customer_env.sh` before
   appmgr.
4. The stock appmgr reads the custom manifest; no wrapper or binary mount.

This removes the appmgr bloat without touching the read-only image. It is
reversible: remove the mount line and `/swdl/data`, then cold boot.

### 5.3 Startup supervisor

For daemons that are started outside `appmgr` by `run.sh`, `customer_env.sh`
starts a small supervisor that:

- starts the local UI, the action bridge, and the network policy;
- stops unwanted daemons and prevents duplicate starts;
- never uses an unconditional firewall flush or `pkill` of unrelated services;
- logs to `apdat` for evidence.

The supervisor is a bridge. A true removal of binaries from `ap0`/rootfs is
Track B (modified image), not the safe track.

### 5.4 Track B: modified image (aggressive, later)

Once recovery is proven, build a modified `ap0`/rootfs image (or a full
directory overlay) with unwanted binaries/scripts removed. This is the only way
to truly remove code from the device, but it is a separate, higher-risk track.
It requires a tested unbrick path and is not part of the first phases.

## 6. Keep / remove / on-demand matrix

Starting point from the stock `nvt.app.ini` (73 sections). Treat `verify` as
"keep until a dependency test proves it is safe to remove".

### Keep always

| App | Why |
| :--- | :--- |
| `idtv` | Native settings, sources, picture/audio, OSD, tuner UI. |
| `wayland` | Display server; required by the UI. |
| `appmgr` | App lifecycle and the custom manifest. |
| `netcmdd` | Network control; verify dependencies before removing. |
| `cmd_daemon` | System command daemon; verify before removing. |
| `bluetoothd` | Only if Bluetooth remote/audio is used. |
| `mdnsd` / AirPlay stack | Only if AirPlay/HomeKit is wanted. |
| `nbrowser` | Local dashboard host (or the offline launcher alternative). |

### Keep on demand (never preload in the background)

| App | Notes |
| :--- | :--- |
| `netflix` | Essential streaming; start only when opened. |
| `primevideo` | Essential streaming; start only when opened. |
| `disneyplus` | If used; start only when opened. |
| `youtube` | If used; start only when opened. |
| `spotify` | If installed; start only when opened. |
| `browser` / `generic` | User-requested browser shortcuts; on demand only. The local app manager may use one of these to launch web apps. |
| `airserver` / `airplaydaemon` / `airplayapp` | If AirPlay is wanted; LAN-only, remove the auto-upgrade shortcut. |
| `apvr` | Verify what it is; remove if unused. |

### Remove from the manifest/startup

| App | Reason |
| :--- | :--- |
| `sambatv` | Samba TV ACR audio fingerprinting. |
| `cul` | Logging/telemetry path. |
| `xtv` | Analytics/telemetry helper. |
| `poss` | App-store/payment helper; verify. |
| `det` | Diagnostics/event tracker; verify and remove if unused. |
| `ntts` | Text-to-speech/voice support; remove if unused. |
| `dabservice` | DAB radio; not a core TV function here. |
| `cpumonitor` | Background CPU monitor; not user-facing. |
| `dialserver` | DIAL discovery; remove unless casting needs it. |
| `p2pmgr`, `wfdapp` | P2P/Wi-Fi Display; remove unless used. |
| `demo1`, `demo2` | Demo apps. |
| `avs_test`, `ga_test`, `nvc_test`, `voiceApp` | Voice-assistant tests/apps. |
| `uhttpd` | Unused local web server; run a dedicated local service if needed. |
| `webui` | Cloud home shortcut; replace with the local dashboard. |
| `tvstore` | Stock cloud store; replaced by the local app manager. |
| `dvbi`, `hbbtv*`, `opapp*` | HbbTV/opapp shortcuts; not core for a normal TV. |
| `youtubekids` | Remove unless used. |
| `airserver_browser` | Keep only if AirPlay uses it; otherwise remove. |
| `upgrade_airserver` | Auto-upgrade shortcut; remove. |
| `avahi` | Remove if `mdnsd` covers AirPlay; verify. |
| `youtube_test`, `demo*` | Test/demo entries. |

Do not remove `idtv`/`wayland`/`appmgr` in a first pass. Test the TV after each
group of removals: boot, Home, Settings, Sources, HDMI, tuner, volume, picture,
Ambilight, standby, and each streaming app.

## 7. Local UI and action bridge

The dashboard is branded **FreeTitan**. Its top bar shows the FreeTitan wordmark, the
current date and time, and a small "created by gulo" credit. It uses only local
CSS and system fonts; no external assets.

The dashboard already has these actions in `src/dashboard/config.js`:

`input.tv`, `input.hdmi1`-`input.hdmi4`, `ui.sources`, `ui.settings`,
`ui.apps`, `ui.ambilight`, `ui.system`.

The dashboard now uses the **stock offline-launcher native bridge**, verified
from the page:

- `window.loadLocalUI('tv'|'epg'|'sources'|'setting'|...)` for TV, guide,
  sources, settings, and other local pages.
- `window.GotoOpenInternet()` for the browser.
- `window.GotoNetflix(...)`, `GotoYoutube(...)`, `GotoDisney(...)`,
  `GotoAIV(...)` for the installed streaming apps.
- `window.loadApp(...)` for other manifest apps.
- `browser_ipc` for language/country/error/time queries.

The bridge must not reintroduce the cloud home. It is a local control surface
over the native functions. Settings, Netflix, and Watch TV were tested.

The native framework RPC at `ws://127.0.0.1:28001/jsonrpc` is **not** the
working page bridge on this build: a raw/proxied WebSocket gets HTTP 400 and
`nbrowser` gets `ws-error`. Do not use it from a page. Browser CDP `:7788`
remains a URL-only fallback. Do not use the MQTT `deeplink` topic from a page:
anonymous clients only have pairing ACLs.

### 7.1 App installation and custom apps

The stock app store is **not a package manager**, and it is removed. `tvstore`
is a shortcut to `nbrowser` with a URI; the store is a route inside the cloud
TitanOS web app (`2k23saphiportal/#/store`). It is network-dependent and
contains promotions/ads. The replacement is a local app manager.

There is no Android runtime, no APK support, and no general package installer.
Apps are either:

- **native ARM programs/scripts** registered in the app manifest, or
- **web apps** opened in `nbrowser`/`browser.out`.

No signing or checksum requirement was found for appmgr entries. The practical
custom-app paths are:

| Target | Practical path | Confidence |
| :--- | :--- | :--- |
| Local web dashboard/app | Static page under `apdat`/`swdl`, opened in the browser. | High |
| Native helper/app | ARM hard-float glibc script/binary registered in the custom app manifest. | Medium |
| Stremio | The stock store lists it as a bookmark/web link; it is not an installed app. Add it as a URL entry, preferably `https://web.stremio.com/` or the exact store URL. Use an on-TV Node streaming server if playback requires one. | Medium |
| Moonlight | Native ARM port; needs input/audio/decode work. | Medium-low |
| Steam Link | No practical native/web client; use Moonlight + Sunshine on a host, or an external device. | High (no simple path) |

The local app manager is the only install surface. In v1 it is a
`tv-cli app install`/USB workflow, not a dashboard “Add app” UI: the dashboard
lists the installed apps, and the launcher opens them through the action
bridge. It manages web apps first (local folders and URLs) and native ARM apps
later. It has no ads, no cloud store, no recommendations, and no auto-updates.

The stock store is removed. It is a bookmark web front, not a package manager;
Stremio is a web link/favorite, not an installed app. The local app manager adds
Stremio as a URL entry. Store domains are denied.

Suggested v1 layout:

```text
/mtd_rwarea/apdat/apps/<id>/
  manifest.json      # id, name, icon, start_url, type: web
  index.html         # optional local web app
  assets/            # optional
```

`tv-cli app install <path-or-url>` copies/registers the app and updates the
dashboard list; `tv-cli app remove <id>` removes it. Native ARM apps come later
through the custom app manifest.

## 8. Network and privacy policy

### 8.1 Target policy

- Default-deny outbound traffic from the TV.
- Allow loopback and the local LAN (AirPlay, HomeKit, SSH/remote, Moonlight,
  Steam Link, local media).
- Allow DNS only to the local resolver (Pi-hole/unbound), and NTP only from the
  router/Pi-hole. The TV never needs external DNS or NTP.
- **User-initiated exception:** the browser, Stremio, streaming apps, and
  user-installed web apps may reach their required destinations only while the
  user has explicitly opened them. No background traffic from those apps. The
  stock store is removed; its domains are denied.
- Allow per-app destinations only after a measured test (auth, CDN, DRM).
- Deny ads, ACR, analytics, recommendations, the cloud store, the cloud
  home/launcher (`app.titanos.tv`, `eu.app.titanos.tv`), and OTA checks by
  default. The TV UI is ad-free; browser/site ads are blocked at the local DNS
  where possible.
- Block DoH/DoT/QUIC unless a tested app requires them, so apps cannot bypass
  the local DNS policy.
- No cloud DNS. No raw telemetry uploads.
- AirPlay stays LAN-only; remove the `upgrade_airserver` auto-updater and do not
  allow its external update domains.

### 8.2 Rollout

1. **Remove the sources.** Debloat the app manifest and stop telemetry/ad/ACR
   services first.
2. **Safety net.** Add the known telemetry/ad/ACR domains to the local DNS
   sinkhole, but do not treat this as removal.
3. **Learning mode.** Log DNS and connections while opening each essential app
   (Netflix, Prime, Disney, YouTube, Spotify, AirPlay). Build a per-app
   allowlist.
4. **Enforce.** Apply a dedicated TV firewall chain (not an unconditional
   flush) with the allowlist; verify playback and DRM after each app.
5. **Lock updates.** No automatic OTA. Manual update only, with a temporary,
   explicit window and a restore point.

### 8.3 Starting allowlist

The public whitelist is a starting point, not a complete streaming allowlist:

- `secure.netflix.com`, `api-global.netflix.com`, `appboot.netflix.com`
- `api-tv.spotify.com`
- per-app CDN/auth domains discovered during the learning phase
- local LAN, local DNS, trusted NTP

Do not whitelist `clients3.google.com`/`www.google.com`/`www.yahoo.com` by
default. The local UI removes the need for captive-portal checks; add them only
if a tested app fails without them.

Do not use a DNS/TLS hijack of `app.titanos.tv`; remove the cloud home instead.

## 9. Phased roadmap

### Phase 1 — Local home and input (mostly verified)

- [VERIFIED] Use the offline launcher inside `browser.out` via the `/swdl`
  app copy; the boot trigger opens FreeTitan and remote input works.
- [VERIFIED] Dashboard tiles use the stock native bridge; Settings, Netflix,
  and Watch TV were tested.
- [VERIFIED] The Pi-hole denies `app.titanos.tv` and `eu.app.titanos.tv`; boot
  shows FreeTitan and Home falls back to it after a brief load. The blocked
  `ui/page` shell is blank.
- [OPEN] Local keyboard/search and the blank-shell polish.
- Keep native Settings/Sources/HDMI/tuner/picture/audio/Ambilight.
- Ship the FreeTitan dashboard: wordmark, current date/time, "created by gulo".
- Keep the browser and the local app manager reachable on demand; no stock
  store, background ads, or recommendations.
- The cloud home is blocked at the Pi-hole; the broader default-deny allowlist
  is Phase 3.

Exit: the dashboard is the stable home, Home reopens it, and the remote works.

### Phase 2 — Manifest debloat

- Custom appmgr wrapper + custom `nvt.app.ini`.
- Remove telemetry/ad/ACR/voice/HbbTV/demo entries in small groups.
- Remove the stock cloud store; keep the browser.
- Build the local app manager: web apps first, native ARM apps later.
- Keep essential streaming apps on demand.
- Establish the custom-app path; use the Titan OS Stremio app if available,
  otherwise on-TV Stremio Web. Moonlight native later; Steam Link external or
  Moonlight+Sunshine.
- Measure boot time, RAM, CPU, and DNS before/after.

Exit: no unwanted apps start; all normal TV functions, chosen apps, and the
local install path work.

### Phase 3 — Network lockdown

- Local DNS/learning mode; per-app allowlist; default-deny egress.
- Block DoH/DoT/QUIC unless an app needs them.
- Disable automatic OTA; manual-only update path.
- Verify Netflix/Prime/Disney/YouTube/DRM and AirPlay.

Exit: no ads/ACR/telemetry traffic; only the allowlist is reachable.

### Phase 4 — Local media and companions

- Stremio, Moonlight, Steam Link, AirPlay/HomeKit, Hue/WLED, phone
  remote/keyboard.
- Input remap and direct-to-input boot.
- QoL: night audio, volume cap, screen-off audio, ALLM/game mode.

Exit: the features the user actually wants work locally.

### Phase 5a — Runtime full rootfs (VERIFIED)

- A full custom SquashFS and writable data image run as a chroot on the stock
  kernel. The hook binds the stock labeled `/bin`, `/lib`, `/sbin`, `/usr`,
  seeds the dashboard and init into the data `/etc`, and starts the custom init.
- The stock UI continues. The boot chain stays stock.
- See [10-custom-rootfs.md](research/10-custom-rootfs.md) and
  [ADR 0007](decisions/0007-runtime-custom-rootfs.md).

### Phase 5 — Aggressive image (BLOCKED)

- Modified `ap0`/rootfs or full overlay with unwanted binaries removed.
- **Blocked by NFSB SHA-256 + RSA-2048 verification** (`nfsb_verify` /
  `nvt_dm_check_nfsb`). The stored kernel image is obfuscated; a modified inner
  SquashFS cannot be re-signed. Do not flash.
- Raw `apexe_ext0/1` backups are on `apdat` for recovery only. See
  [Track B audit](research/07-track-b-nfsb.md) and ADR 0006.
- A future signing key or proven secure-boot bypass is the only gate.

## 10. Recovery and safety

- Keep the persistent root hook and the USB autoroot stick.
- Keep pristine NVM/EDID backups.
- No rootfs/bootloader/eMMC writes in Phases 1-3.
- One change per reboot; capture evidence; every change has a one-line rollback.
- Remove the appmgr wrapper/line to restore stock; cold boot.
- Use a dedicated firewall chain and remove it for rollback; never flush the
  whole firewall blindly.
- Keep a manual update/restore path.

## 11. Open decisions

1. Offline-launcher page replacement + force open is **verified** via the
   `/swdl` app copy and the 0x74 boot trigger. NAM helper is fallback. Next:
   a direct local `run_browser.sh` URL or a cloud-home block so Home reopens
   FreeTitan.
2. How `idtv` launches `browser.out`, and how to stop that without breaking
   native Settings/Sources.
3. Custom appmgr wrapper viability and the exact minimal app set.
4. App manager scope is settled for v1: no dashboard “Add app” UI; fixed
   launcher + `tv-cli`/USB install/remove. The UI can come later.
5. Stremio URL: the store lists it as a bookmark/web link, not an installed
   app. Start with `https://web.stremio.com/`, or capture the exact store
   bookmark URL, and test it.
6. Stremio streaming server: run it on the TV with the bundled Node 18 if
   playback requires it. If the on-TV server is not feasible, a LAN host is a
   fallback only with explicit approval; everything-on-TV is the preference.
7. `tv-cli`/USB install details: bundle layout, web-app manifest, remove flow,
   dashboard refresh.
8. Native app policy is settled as staged: web-app path first, unsigned ARM
   scripts/binaries later via the custom manifest.
9. Branding is settled for now: FreeTitan, cyan dark theme, current date/time,
   "created by gulo"; a nicer design comes later.
10. Action bridge is **settled and verified** as the stock offline-launcher
    native API (`loadLocalUI`, `GotoOpenInternet`, `GotoNetflix`, `GotoYoutube`,
    `GotoDisney`, `GotoAIV`, `loadApp`). The `28001` WebSocket is not
    page-reachable on this build; CDP `:7788` remains a URL-only fallback.
11. Which of `cmd_daemon`, `det`, `ntts`, `apvr`, `dialserver`, `bluetoothd`,
    AirPlay, and `avs_test` are actually needed.
12. Per-app allowlists, measured rather than guessed.
13. Track B is **blocked** by NFSB RSA/verity; do not flash. See
    [Track B audit](research/07-track-b-nfsb.md).
14. Track A+ is **verified** via `/swdl/com.tpv.opera`. Next is a direct local
    `run_browser.sh` URL test or a cloud-home block, then the local app manager.
    Track B is blocked.
15. Stremio: keep a hidden stock-store bookmark link, capture the exact Stremio
    URL, or leave Stremio unavailable until a browser/app path works.
16. NFSB verifier test on the inactive `p33` slot through the `nfsb` mapper,
    only if Track A+/NAM fail; do not flash the active slot.
17. Kernel/secure-boot cracking: months-long, uncertain, high risk; not
    recommended. See [full-access options](research/08-full-access-options.md).
18. Runtime full rootfs is **verified**. It runs as a chroot on the stock
    kernel with a writable data image and the stock exec binds. The boot chain
    remains stock. See [10-custom-rootfs.md](research/10-custom-rootfs.md).

## 12. Success criteria

- Boot to the local dashboard or last input; no cloud home.
- Home/Back/remote/local keyboard work.
- Settings, Sources, HDMI, tuner, volume, picture, audio, Ambilight, standby,
  CEC, and DRM playback work.
- Netflix/YouTube/Prime/Disney hardware decode and Widevine still work.
- Track A+: the FreeTitan dashboard is the boot-opened local home (focused,
  input works); the tile actions use the stock native bridge. The cloud home is
  blocked at the Pi-hole; Home falls back to FreeTitan after a brief load. The
  blocked `ui/page` shell is blank.
- The dashboard shows the wordmark, current date/time, and "created by gulo";
  it is simple, intuitive, and ad-free.
- The browser and the local app manager work on demand; the stock store is gone
  and missing apps can be added locally.
- No ads, ACR, telemetry, recommendations, or automatic OTA.
- Outbound traffic is default-deny with a tested allowlist; user-initiated apps
  work only while open, and no telemetry leaks.
- The full custom rootfs is installed; the cinema dashboard is served locally;
  the stock labeled executables and the writable data image are in use.
- Recovery works after any change.
