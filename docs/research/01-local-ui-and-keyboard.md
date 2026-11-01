# Local UI and keyboard

Status: **VERIFIED (static)** for the components; **OPEN** for which UI path can
become the primary home. This is the Phase 0 spike.

**Update 2026-11-01 (root cause):** the keyboard assets are local, but the stock home/search and input
bootstrap are cloud-gated. Blocking `titanos.tv` in Pi-hole removes both the
home search and browser keyboard; unblocking restores them. A stock A/B boot confirmed this
independent of FreeTitan, seloff, and USB. The FreeTitan dashboard's D-pad
keyboard is local, but dashboard-only. The historical native-IME investigation
below is unchanged.

## What is already local

The TV is not a blank Chromium kiosk. It ships three relevant UI/keyboard paths.

### 1. Native `idtv` UI (`mframework/webui/PHI/page`)

`/mtd_apexe/board/mframework/tvfw/core/framework-daemon` is the `idtv` app. The
native web UI is at:

```text
/mtd_apexe/board/mframework/webui/PHI/page/
├── index.html
├── main.js
├── main.css
├── pages/main/launcher.js      native launcher page
├── pages/oskb/oskb.js          native on-screen keyboard
├── pages/oskb/oskb_number.js   numeric OSK
└── pages/...                   settings, sources, TV guide, etc.
```

`run.sh` also manages a writable UI selection symlink:

```sh
/mtd_apdat/ui/page -> /mtd_apexe/board/mframework/webui/PHI/page
```

If `/mtd_apdat/ui/page` already exists as a symlink, `run.sh` leaves it alone
(it only resets a non-symlink). That makes it a candidate seam for a local UI
page.

### 2. Opera browser local keyboard (`apext0`)

`apext0` contains `com.nvt.opera` and `com.tpv.opera`:

```text
com.nvt.opera/browser_dir/virtual_keyboard_v2.pak   local keyboard assets
com.nvt.opera/browser_dir/browser_ui/imeui.html     local IME UI
com.nvt.opera/browser_dir/userjs/keyboard_event_key.user.js
com.nvt.opera/browser_dir/jsplugins/liblocalui.so
com.nvt.opera/browser_dir/jsplugins/liblauncher.so
com.nvt.opera/browser_dir/jsplugins/libbrowser_ipc_plugin2.so
```

The browser binary (`com.nvt.opera/bin/nbrowser`) logs handling for
`_handle_virtual_keyboard_input`, `hide_oskb_by_pressEnterButton`, and
`open offline launcher` when `b_is_network_connect = false`.

### 3. Opera offline launcher (`apext0`)

`com.tpv.opera/browser_dir/pages/offlinelauncher/index.html` is a local home UI
with Home, TV Guide, Sources, Settings, and app tiles. It is used when the
network/browser home is unavailable. It includes a local `browser_ipc` object.

## Vendor seams

`run_custom_impl.sh` runs early and bind-mounts `/swdl` payloads over the
read-only application partition:

```sh
/swdl/UI/page          -> mframework/webui/PHI/page
/swdl/com.tpv.opera    -> com.tpv.opera
/swdl/com.nvt.opera    -> com.nvt.opera
/swdl/framework-daemon -> mframework/tvfw/core/framework-daemon
/swdl/rpc_plugins      -> mframework/tvfw/rpc_plugins
```

`/swdl` is a writable ext4 partition. It is the vendor-supported, non-DNS
injection point. `customer_env.sh` is sourced earlier and can add a small bind
mount (for example a custom `nvt.app.ini` or a UI page) before `appmgr` starts.


## E1 results (2026-10-30)

Read-only capture from the TV root shell:

| Observation | Result |
| :--- | :--- |
| `/mtd_apdat/ui/page` | symlink to `/mtd_apexe/board/mframework/webui/PHI/page` |
| `/mtd_apdat/ui/zeasn.static.page` | symlink to `/mtd_apexe/board/com.zeasn.framework/PHI/zeasn.static.page` |
| `/swdl` | 1.7 GB, 876 MB used, **726 MB free**; contains `autorun.upg` (917 MB), `autorun_size.txt`, `autorun_version.txt`, `rdl/` |
| `/mtd_rwarea` | 1.8 GB, 63 MB used, **1.6 GB free** |
| Processes | `idtv` (PID 539), `appmgr` (511), `weston` (971), `nbrowser` (984), `omi_worker` (1152/1155) |
| Mounts | `mtd_apexe` and `apexe_ext` ro; `sw_dl` and `apdat` rw |
| `:2323` | listener present (persistent hook) |

Both the native stack (`idtv`/`framework-daemon`) and the Opera/Chromium stack
(`nbrowser`/`omi_worker`) are running. The UI symlink currently points at the
native `mframework` page, while a second symlink points at the Zeasn page. The
next question is which window is actually foreground and whether the Zeasn page
exists on the live `ap0`.

### E1b (read-only follow-up)

```sh
ls -la /mtd_apexe/board/com.zeasn.framework 2>&1
readlink -f /mtd_apdat/ui/zeasn.static.page
ls -la /mtd_apexe/board/com.zeasn.framework/PHI/zeasn.static.page 2>&1
ls -la /mtd_apexe/board/mframework/webui/PHI/page/pages/oskb
cat /proc/539/cmdline | tr '\0' ' '; echo
cat /proc/984/cmdline | tr '\0' ' '; echo
```

Do not delete `/swdl/autorun.upg`; it is a vendor update payload. Use
`/mtd_rwarea` for the local page and keep `/swdl` for small overlays.


## E1b results (2026-10-30)

- `/mtd_apexe/board/com.zeasn.framework` **does not exist** on the live TV. The
  `zeasn.static.page` symlink is dangling; the native `mframework` page is the
  real UI page.
- Native OSK files exist: `pages/oskb/oskb.js` (143,970 bytes) and
  `oskb_number.js` (53,544 bytes).
- `idtv` command line is just `idtv`; `nbrowser` runs with
  `--remote-debugging-port=7788` and
  `--browser_home=/mtd_rwarea/browser_home`.
- `/mtd_rwarea/browser_home/config.json` contains a `DeviceToken` and
  `ProductInstanceId`; **redact them** in any log. Do not commit that file.
- `browser.log` is absent; the browser log path is not `/tmp/browser.log` on
  this boot.
- Weston: 3840x2160 panel, current 1920x1080, `nvt_shell.so`, and no input
  devices (`--continue-without-input`).

### CDP on `:7788`

The browser's DevTools endpoint is reachable from the LAN:

```text
GET http://<TV_IP>:7788/json/version
  Browser: Chrome/124.0.6367.119
  OMI: 4.25.0.64.Tango7.129
GET http://<TV_IP>:7788/json/list
  target: page_blank.html
  url: file:///mtd_apexe/board/com.nvt.opera/browser_dir/pages/misc/page_blank.html
```

Only a blank browser page target was present while the native `idtv` UI was
running. This suggests the native UI may be the actual foreground and the cloud
browser is idle/background. Confirm on screen, then test CDP navigation.

```
# read-only
python3 tools/cdp_probe.py --host <TV_IP> version
python3 tools/cdp_probe.py --host <TV_IP> list

# controlled UI test (changes TV state; use --yes)
python3 tools/cdp_probe.py --host <TV_IP> open \
  --url 'data:text/html,<h1>FreeTitan local UI test</h1>' --yes
# then activate the new target id from the JSON response
python3 tools/cdp_probe.py --host <TV_IP> activate --id <target-id> --yes
# close it afterwards
python3 tools/cdp_probe.py --host <TV_IP> close --id <target-id> --yes
```

If the page is visible, the browser can render a local page and the local IME
can be tested. That is a non-persistent proof; the persistent path is still
`/swdl` or `/mtd_apdat/ui/page`.

## E1c results (2026-10-30): controlled local-page test

The `/json/new` endpoint is closed on this build:

- `open` with a `data:` URL returned HTTP 500.
- `open` with the allowed
  `file:///mtd_rwarea/titanos/mqttv/freetitan/index.html` URL also returned
  HTTP 500.

The fallback works. Driving the existing `page_blank.html` target over WebSocket
CDP with `Page.navigate` produced `Page.frameNavigated`,
`Page.domContentEventFired`, and `Page.loadEventFired`. The dashboard was staged
at `/mtd_rwarea/titanos/mqttv/freetitan/` and rendered at 1920x1080:

- `index.html`, `app.js`, `styles.css`, `config.js`
- `config.js` is a classic script setting `window.FREETITAN_CONFIG`; it replaced
  `config.json` because `fetch()` of a sibling file is CORS-blocked under
  `file://`.
- The initial `hidden` search panel needed
  `.search-panel[hidden] { display: none; }`; without it, the author
  `display: flex` overrode the HTML `hidden` attribute.

A CDP screenshot showed the full tile grid and status `local`. `/json/activate`
reported `Target activated`, and `Page.bringToFront` returned `{}`, but a human
check confirmed that the panel still shows the normal TitanOS home. The visible
home is the cloud `app.titanos.tv` webview, not the `nbrowser` target: on this
build the `page_blank.html` target belongs to the separate **Internet browser**
app (`nbrowser`), which is not foreground until that app is launched. The
dashboard is fine; it is simply in the wrong app/window.

The next test is path B: launch the Internet browser app from the home, then
navigate its `nbrowser` target to the local page over CDP.

Repeatable commands:

```bash
python3 tools/cdp_probe.py --host <TV_IP> list
python3 tools/cdp_probe.py --host <TV_IP> navigate \
  --id <target-id> --url 'file:///mtd_rwarea/titanos/mqttv/freetitan/index.html' --yes
python3 tools/cdp_probe.py --host <TV_IP> screenshot \
  --id <target-id> --output /tmp/freetitan.png
```

Next: confirm the page on the physical panel. If the browser is backgrounded,
try `Page.bringToFront` or the browser's own home/launcher path before moving to
the E4 local-keyboard test.

## E3 results (2026-10-30): `/mtd_apdat/ui/page` symlink is not the native seam

The marker page was staged at `/mtd_rwarea/apdat/ui/page-poc/index.html` and
`/mtd_apdat/ui/page` was repointed at it. The symlink survived the cold boot and
the persistent root shell came back. The panel, however, still loaded the stock
native UI after a long loading state.

This is **TESTED-NEGATIVE** for the `/mtd_apdat/ui/page` symlink on this build.
`libsocmw.so` contains hardcoded `/mtd_apexe/board/mframework/webui/PHI/page/...`
paths (and the separate `zeasn.static.page` path), not a lookup through
`/mtd_apdat/ui/page`. The symlink is not the visible-home selector here.

The symlink was restored to
`/mtd_apexe/board/mframework/webui/PHI/page`.

## E3b/E3c results (2026-10-30): `/swdl/UI/page` is not the visible home

The vendor-supported overlay was tested twice:

- **E3b:** a minimal marker at `/swdl/UI/page/index.html` was staged. After a
  cold boot the bind mount existed (`mount` showed `/swdl/UI/page` over
  `/mtd_apexe/board/mframework/webui/PHI/page`, and the marker was the
  `index.html` at that path), but the panel still showed the normal TitanOS
  home.
- **E3c:** the full stock `mframework/webui/PHI/page` (152 MB, 2,723 files) was
  copied to `/swdl/UI/page` and given a fixed cyan banner. The bind mount was
  active and the banner was in the file, but the panel still showed the normal
  TitanOS home without the banner.

Conclusion: `/swdl/UI/page` replaces the native `mframework` page, but that page
is **not the visible home** on this build. The visible home is the cloud
`app.titanos.tv` webview, separate from the `nbrowser` Internet-browser target.
The full-page overlay also broke Home/settings/AirPlay navigation during the
test, so the native page is still used by other components even when it is not
the visible home. The overlay was unmounted and removed, and the panel returned
to normal after a cold boot.

If the native page must be touched again, use a narrow, single-file overlay and
verify AirPlay/Home/settings afterward. The more promising local-UI path is the
Internet browser app (`nbrowser`) or the cloud webview itself, not the
`mframework` page.

Keep the USB autoroot stick for rollback and do not delete `/swdl/autorun.upg`.

## E3d results (2026-10-30): the visible home is `com.tpv.opera/bin/browser.out`

Process and mount inspection resolved the earlier ambiguity:

- The visible TitanOS home (`app.titanos.tv`) is rendered by
  `/mtd_apexe/board/com.tpv.opera/bin/browser.out` (Chromium 122), a child of
  `idtv`. It is not the native `mframework/webui/PHI/page`, and it is not the
  `nbrowser` Internet-browser app.
- `nbrowser` (Chrome 124, CDP `:7788`) is the separate **Internet browser** app.
  Its only page target is `page_blank.html` until that app is launched.
- `com.tpv.opera/run_browser.sh` defines an `OPTIONS` string containing
  `--remote-debugging-port=7001`, but never passes `$OPTIONS` to `browser.out`.
  Port 7001 is therefore closed.

A full `com.tpv.opera` overlay was attempted: copy the 305 MB app to
`/mtd_rwarea/apdat/ui/opera-app`, add
`--remote-debugging-port=7001 --remote-debugging-address=0.0.0.0` to
`run_browser.sh`, and bind-mount the directory over the app path via
`customer_env.sh`. The directory bind mount itself worked, and the home loaded
once, but the TV then went black and the remote did nothing. The overlay was
unmounted, `customer_env.sh` was restored to the root-hook-only line, and the
UI recovered without a reboot.

Do **not** repeat the full-app overlay. It is too coarse for this UI. A safer
next test is an overlayfs with a small upperdir containing only the modified
`run_browser.sh` (lowerdir = the stock `com.tpv.opera`), or app-manager
foreground control for `nbrowser`. File-level bind mounts are denied by SELinux
(`mounton`); directory bind mounts work.

Do not use a DNS/TLS hijack of `app.titanos.tv`; the public research documented
`DP_203` and TLS pinning.

## E4a results (2026-10-30): local page on the panel, input still broken

The local dashboard was loaded in `nbrowser` over CDP and the cloud home was
removed with a temporary watchdog:

```sh
while true; do
  for p in $(pgrep -x browser.out); do kill -9 "$p"; done
  sleep 0.3
done
```

Result: the FreeTitan dashboard was visible on the TV. This is the first real
UX change. Two blockers remain:

- **Input:** remote keys do not reach `nbrowser`; they still go to `idtv`/the
  old home. The dashboard is visible but not focused.
- **Lifecycle:** when the watchdog stopped, `browser.out` was left as a zombie
  and `idtv` did not relaunch the stock home; a cold boot was required.

The watchdog is a proof only, not a product path. The next step is to make
`nbrowser` the foreground/focused app through the app manager (NAM
`CONTROL_PROCESS` / `COM_SwitchOnProcess`), or to load the local page inside the
existing `browser.out` surface (offline launcher / debug port). A narrow
overlayfs was tested and is unavailable (`mount -t overlay` returns `No such
device`). File bind mounts are denied; the full-app overlay is too coarse.

Do not persist the watchdog. Keep `customer_env.sh` root-hook-only until the
app-manager path is proven.

## E4b results (2026-10-30): URL cache is not the home source

Both `/mtd_rwarea/browser/default_titanlauncher_url.txt` and
`titanlauncher_dau.txt` were set to
`file:///mtd_rwarea/titanos/mqttv/freetitan/index.html`, marked immutable with
`chattr +i`, and the TV was cold booted. The stock cloud home still appeared.
The files are written at boot (and were restored from backups). They are
outputs/caches, not the initial home URL source.

A narrow directory bind mount over only
`browser_dir/pages/offlinelauncher` failed with `Permission denied`; the target
is `tpvopera_t`, while a directory mount over the whole `com.tpv.opera` root
was previously allowed. The next implementation is a full `com.tpv.opera`
overlay using the stock `run_browser.sh` and only the offline-launcher page
changed, then a trigger (cloud-home block or `BTCTL_CMD_OPEN_OFFLINELAUNCHER`).

The FreeTitan dashboard itself is implemented: wordmark, date/time,
"created by gulo", 17 tiles, app launch RPC stub, and `browser_ipc` object for
the offline launcher. Unit tests pass.

## E4c results (2026-10-30): stock offline launcher works; page replacement is blocked

A small ARM preload helper (`tools/open_offline_launcher.c`) sends
`BTCTL_CMD_OPEN_OFFLINELAUNCHER` (`0x74`) as a 7668-byte message to
`/brctl_mq`. It opened the **stock offline launcher** on the panel, with no
Pi-hole or network block. The launcher is local, focused, and accepts remote
input; it shows the stock app list (TV, Netflix, Prime, Disney+, YouTube,
Browser, Alexa, Files).

The following page-replacement attempts failed:

- Narrow directory bind mount over only `pages/offlinelauncher`: `Permission
  denied` (`tpvopera_t` mounton).
- Full `com.tpv.opera` directory overlay with the stock `run_browser.sh` and
  only the offline-launcher page replaced: black screen; rolled back.
- URL cache files set to the local page + `chattr +i`: stock cloud home still
  booted; the files are outputs.
- Native RPC `ws://127.0.0.1:28001/jsonrpc`: raw/proxied handshake returns HTTP
  400 from WebSocket++ 0.8.2; the `nbrowser` page gets `ws-error`. It is not a
  general browser action bridge.
- The offline launcher's Browser tile opens `nbrowser` as a blank page; CDP
  navigation to FreeTitan changes the target but the panel stays blank.

Conclusion: the stock offline launcher is the viable Track A local home. The
FreeTitan page needs Track B (modified image / native webview app). The stock
store is the only known Stremio bookmark path.

## Hypotheses

1. The cloud TitanOS home is loaded by `nbrowser`/`webui`, while `idtv` is the
   native TV UI. If `nbrowser`/`webui` is not launched, the native launcher and
   native OSK may be the home.
2. The native UI page can be redirected by pointing `/mtd_apdat/ui/page` at a
   custom page on `apdat` (or a copied stock page with a custom tile).
3. If the native UI path is not enough, the browser's `offlinelauncher` plus
   `virtual_keyboard_v2.pak` can serve as a local home with a local keyboard.
4. A small local page can be bind-mounted over a target directory at boot via
   `customer_env.sh` without touching the rootfs.

## Experiment order

Each experiment is one change, one reboot, one evidence capture, one rollback.

### E1 — Observe the stock UI selection

- Capture `ps w`, `mount`, `ls -l /mtd_apdat/ui`, `readlink /mtd_apdat/ui/page`,
  `df -h /swdl /mtd_rwarea`, and `ls -la /swdl`.
- Confirm whether the cloud home is `nbrowser` and whether `idtv` is running.
- No changes.

### E2 — Boot to the native `idtv` UI

- Copy `nvt.app.ini` to `/mtd_rwarea/apdat/nvt.app.ini`.
- Disable the cloud browser shortcuts (`nbrowser`, `webui`, `browser`,
  `tvstore`, `generic`) in the copy; keep `idtv=y`.
- Add a `customer_env.sh` bind mount of the copy over
  `/mtd_apexe/board/data/nvt.app.ini` before appmgr starts.
- Cold boot. Observe: native launcher/OSK, black screen, or cloud UI?
- Rollback: remove the bind-mount line and reboot.

### E3 — Point the native UI page at a copy

- Copy the stock `mframework/webui/PHI/page` to
  `/mtd_rwarea/apdat/ui/page` (or a small custom page first).
- Repoint `/mtd_apdat/ui/page` to it.
- Add a visible marker to prove the page loaded.
- Rollback: repoint to the stock page.

### E4 — Local keyboard test

- Load a local page with a text input.
- Trigger the native OSK or the browser IME.
- Confirm key events reach the input and the page can read them.
- If the native OSK is only available to `idtv` pages, use the browser's local
  IME for the custom page.

### E5 — `/swdl` overlay

- Only after E1-E4: stage `/swdl/UI/page` or `/swdl/com.tpv.opera` and verify the
  vendor overlay loads it.
- Prefer the smallest overlay (one page/config) over replacing the whole app.

## Evidence to capture

Use `tools/capture_evidence.sh` on the TV. Keep the output under
`assets/evidence/` (gitignored). Redact the TV IP/MAC/serial before sharing.

## What would change the plan

- If the native `idtv` UI is the home but the cloud app is launched by a
  setting, the fix may be a setting/config change rather than a bind mount.
- If `nbrowser` is required for HbbTV/streaming apps, disable only the home
  shortcut, not the browser binary.
- If `liblocalui.so`/`liblauncher.so` requires a signed/origin-locked page, the
  local page path may be blocked; fall back to the native `idtv` page.
