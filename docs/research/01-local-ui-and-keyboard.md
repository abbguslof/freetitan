# Local UI and keyboard

Status: **VERIFIED (static)** for the components; **OPEN** for which UI path can
become the primary home. This is the Phase 0 spike.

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
