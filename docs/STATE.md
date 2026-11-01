# State and handoff — 2026-11-01

**Consolidated report:** [FULL-CONTROL-REPORT.md](FULL-CONTROL-REPORT.md) covers firmware, cloud TitanOS, keyboard, SELinux, kernel control, limits, and cloud-free options.

Current TV: **stock A/B test**, FreeTitan overlay off, persistent root shell,
permissive v33 SELinux policy, and persistent seloff kernel payload. No signed
image was modified, no partition was flashed, and the boot chain is untouched.

- The stock `com.tpv.opera` app is active. The FreeTitan overlay is preserved at
  `/swdl/com.tpv.opera.off`; `/swdl/data` is not mounted.
- SELinux control is active: `ndp_logo` seloff carrier loaded; `/proc/modules`
  shows it; permissive v33 policy loaded.
- **Keyboard root cause found:** the keyboard assets are local
  (`virtual_keyboard_v2.pak`, `imeui.html`, `mframework/pages/oskb`), but the
  stock home/search and input bootstrap are cloud-gated. With `titanos.tv`
  blocked in Pi-hole, the bootstrap never runs: the stock offline launcher has
  no search and the Browser app has no keyboard. Unblocking `titanos.tv`
  restores both. FreeTitan and seloff were not the cause.
- The browser VK flags and nbrowser bind mount are removed in this stock test;
  the stock browser now has its default keyboard with `titanos.tv` unblocked.
- The FreeTitan dashboard has its own D-pad keyboard; it remains in the `.off`
  overlay and is not active now.
- Restore FreeTitan: rename `/swdl/com.tpv.opera.off` to
  `/swdl/com.tpv.opera`, add the `freetitan-boot.sh` line, and cold boot. Use
  the pre-FreeTitan backup for a clean boot hook if needed.

## TV state

- Stock Titan OS is running; the persistent root shell on TCP `:2323` works.
  The shell starts as `system_u:system_r:initrc_t`.
- FreeTitan is re-enabled through `/swdl/com.tpv.opera`; the vendor
  `run_custom_impl.sh` mounts it over stock `com.tpv.opera`. `/swdl/data` is
  present but **not** mounted over `/mtd_apexe/board/data`, so stock appmgr data
  and Settings remain. The FreeTitan boot trigger is called by
  `customer_env.sh`.
- SELinux: `getenforce` still says `Enforcing` and `enforcing=1`. All 1120
  types are **permissive** in the loaded v33 policy, and a persistent carrier
  clears `selinux_state.initialized` at boot. `setenforce 0` and
  `/sys/fs/selinux/disable` still return `EINVAL`; the policy is loaded from
  `/mtd_rwarea/apdat/policy.33.perm.bin` by `customer_env.sh`. `mounton` over an
  `appmgr_t` target succeeds. Dmesg logs `security_sid_to_context_core` errors.
  Details: `philips-titan-tools/docs/research/15-selinux-runtime-control.md`
  and `16-kernel-and-hardware-control.md`.
- Settings/native menus: **working** (user report 2026-11-01) with the overlay
  re-enabled and stock appmgr data active. The only known gap is the intentional
  Pi-hole block on `app.titanos.tv`/`eu.app.titanos.tv`; cloud TitanOS services
  are unreachable by design until those entries are removed.
- Firmware: TV is `TPA256E_V056.002.236.191`; the extracted package is the same
  version and is not an update path.
- Reboot: use `reboot -f`; plain `reboot` did not reboot this build.
- Autoroot USB: currently the SAM/PHILIPS stick; the verified autoroot backup
  and restore script are on the host. Restore is pending.

The 2026-10-31 sections below are historical. They describe the earlier
overlay, debloat, keyboard, and pre-permissive SELinux work. The current TV has
the overlay re-enabled, stock appmgr data, permissive policy, and the persistent
seloff payload.

## Kernel and hardware control (2026-11-01)

- `/mtd_apexe/board/modules` contains the matching vendor `.ko` files.
  `/proc/sys/kernel/modules_disabled` is `0`; `insmod`/`rmmod` work; the
  modules are unsigned and carry `modversions aarch64` for
  `6.1.124-gd063554eebf5-ab6`. `ndp_nvtmem.ko` was loaded and unloaded cleanly.
- No `/lib/modules`, `/proc/config.gz`, BTF, or `Module.symvers`; a custom module
  needs vendor source/config or a patched vendor `.ko` carrier.
- `/dev/mem`/`/dev/kmem` mknod but open with `ENODEV`; `/proc/kcore`, `kexec`,
  `/sys/fs/selinux/disable`, and `/proc/config.gz` are unavailable.
- Root has `/dev/ntkmem`, `/dev/ndp_hwmem`, `/dev/ntgpio`, `/dev/ntkiic0`,
  `/dev/i2c-*`, `/dev/ntk*`, `/dev/uinput`, `/dev/uhid`, `/dev/fusion*`,
  `/dev/dri/*`, and `/dev/fb*`. These are the next hardware-control surface.
- A patched `ndp_logo.ko` carrier loaded/unloaded cleanly, proving unsigned
  kernel code execution. A corrected relocation-safe payload read
  `selinux_state` (`offset 0 = 0x01010100`) and wrote `initialized=0`
  (`0x01010000`), proving arbitrary kernel read/write. That state causes SELinux
  audit/context errors; it was restored and the TV cold-rebooted clean.
- A no-op carrier was first persisted and cold-boot tested at
  `/mtd_rwarea/apdat/ndp_logo_boot.ko`.
- The no-op was then replaced by a persistent seloff payload:
  `/mtd_rwarea/apdat/ndp_logo_seloff_boot.ko` (sha256
  `cacfcd82...88047e`), loaded from `customer_env.sh` after the permissive
  policy. It clears `selinux_state.initialized`; two cold boots verified the TV,
  `appmgr`, `idtv`, and browsers start. `getenforce` still says `Enforcing`;
  dmesg logs `security_sid_to_context_core` errors.
- Skip it by creating `/mtd_rwarea/apdat/no_kernel_module` and cold booting.
  Backup: `customer_env.sh.bak-before-seloff-persist-20261101`.
- Full notes: `philips-titan-tools/docs/research/16-kernel-and-hardware-control.md`.

## Update 2026-10-31 (evening) — debloat and keyboard attempt

- **Debloat (verified):** `/swdl/data` is a copy of the stock
  `/mtd_apexe/board/data`; `customer_env.sh` bind-mounts it over the live data
  dir. The stock appmgr reads `/mtd_apexe/board/data/nvt.app.ini` and now sees
  the custom manifest. Disabled: `det`, `cul`, `xtv`, `poss`, `sambatv`,
  `apvr`, HbbTV/opapp, `cpumonitor`, `dabservice`, `dialserver`, `p2pmgr`,
  `wfdapp`, `uhttpd`, `youtubekids`, `upgrade_airserver`. The appmgr children
  are gone from `ps`.
- **Why not the appmgr binary copy:** SELinux denies the bind mount over
  `/mtd_apexe/board/com.nvt.appmgr` (`appmgr_t` mounton), even from `/swdl`
  with an `unlabeled_t` root. The data-dir mount is the working seam. The
  `tools/appmgr_wrapper.S` attempt is kept only as a dead-end record.
- **Voice:** `freetitan_supervisor.sh` kills the Alexa/Google/iot voice
  children every 5 s; the idtv restarts them, so the supervisor loops.
- **Update prompt:** `/swdl/autorun.upg`, `autorun_size.txt`, and
  `autorun_version.txt` are renamed `.bak` (preserved); `NetUpdate_DB` is
  removed at boot; `poss` and `upgrade_airserver` are disabled. The TV
  recreated `NetUpdate_DB` again at 15:41 despite the boot-time removal; whether
  the prompt is actually gone is unconfirmed. A delayed removal after the
  update checker, or the Pi-hole deny, is the next step.
- **Home:** `freetitan_home.sh` watches the browser log for webui focus and
  sends `0x74`. In practice Home still shows a blank/loading surface for roughly
  two minutes before FreeTitan; the watcher did not match the loading window.
  The Pi-hole blocking mode (NXDOMAIN/fast-fail) or a loading-window watcher is
  the next fix.
- **Keyboard (historical, solved by local UI):** the native IME paths
  (`start-ime`, `loadLocalUI('osk')`, `--enable-virtual-keyboard`, etc.) did not
  open in the FreeTitan page. The `/swdl/com.nvt.opera` flag overlay broke
  Settings and was removed. The dashboard now renders its own D-pad keyboard;
  native IME is bypassed. Remote verification is pending.
- **Settings (historical):** after the debloat rollback, installed apps opened
  but Settings did not. The `ui.settings` action calls `loadLocalUI('setting')`
  (native `idtv`/mframework), not SELinux. The current TV has stock appmgr data
  (the `/swdl/data` mount is gone) and a permissive policy; Settings status is
  unconfirmed. Test before re-applying any debloat.
- **SELinux (historical, superseded 2026-11-01):** `runcon -t unconfined_t` is
  allowed from `initrc_t` and gives broad file/eMMC access. The earlier
  `mounton` denial and the "policy load `EINVAL`" were worked around by the
  permissive v33 policy. The load failure was `cat` chunking the policy
  (`ebitmap: truncated map`), not a version mismatch. The current permissive
  policy is loaded at boot; see the top of this file and titan-tools doc 15.
  `kexec`/`/dev/mem`/`/proc/kcore`/`/lib/modules` remain absent; NVM p9 has no
  `bootargs`; `mmcblk0boot0` was read to `/swdl/boot0.bin`. The raw
  `wget --post-file` truncates at the first NUL; base64 text uploads work.

## customer_env.sh (root hook)

```sh
rm -f /mtd_rwarea/apdat/NetUpdate_DB
[ -f /mtd_rwarea/apdat/root_boot.sh ] && /bin/sh /mtd_rwarea/apdat/root_boot.sh &

setsebool allow_mount_anyfile=1 allow_execmem=1 allow_execstack=1 allow_execmod=1 allow_ptrace=1 allow_raw_memory_access=1 2>/dev/null || true

# Load permissive SELinux policy (v33) early.
[ -f /mtd_rwarea/apdat/policy.33.perm.bin ] && /bin/dd if=/mtd_rwarea/apdat/policy.33.perm.bin of=/sys/fs/selinux/load bs=1048576 count=1 2>/dev/null || true
```

Backups: `customer_env.root-only`, `customer_env.pre-overlay`,
`customer_env.pre-boot`, `customer_env.pre-data`, `customer_env.pre-supervisor`,
`customer_env.sh.bak-20261101` (pre-permissive-policy).

## Verified findings

### Track A+ runtime overlay works through `/swdl`

- Copy `/mtd_apexe/board/com.tpv.opera` to `/swdl/com.tpv.opera` (307 MB).
- Label exactly:
  - directories `idtv_data_t`
  - regular files `default_t`
  - executables (`bin/browser.out`, `browser_env.sh`, `run_browser.sh`,
    `setup_fontconfig.sh`, `setup_sandbox.sh`) `tpvopera_exec_t`
  - symlinks `default_t`
- The stock `run_custom_impl.sh` mounts `/swdl/com.tpv.opera` over
  `/mtd_apexe/board/com.tpv.opera` at boot.
- `browser.out` runs as `tpvopera_t`; the stock web UI loads.
- The copy is byte-identical to the live app (1211 files, hash verified).

### FreeTitan page and input

- The page is installed in the copy's offline-launcher slot.
- The boot trigger opens the stock offline launcher with FreeTitan.
- The dashboard (wordmark, date/time, "created by gulo", 17 tiles) is visible
  and the remote moves the tile focus. A human confirmed the dashboard was
  visible and working.

### Cloud-home block and Home fallback (verified)

- The TV's DNS is the local Pi-hole (`<PIHOLE_IP>`). `app.titanos.tv` and
  `eu.app.titanos.tv` are denied there.
- Boot shows FreeTitan; Home spins/loads and then returns to FreeTitan.
- The blocked `ui/page` shell is blank; Settings opens after a brief blank.
- Rollback: remove the two Pi-hole denies, reload DNS, and cold boot.

### Action bridge works

The stock offline launcher exposes the native bridge, and the dashboard now
uses it instead of the unproven WebSocket RPC:

- `window.loadLocalUI('tv'|'epg'|'sources'|'setting'|'media'|...)`
- `window.GotoOpenInternet()`
- `window.GotoNetflix(...)`, `GotoYoutube(...)`, `GotoDisney(...)`,
  `GotoAIV(...)`
- `window.loadApp(...)`
- `browser_ipc` object

Verified by the browser log:
`FreeTitan bridge {"loadLocalUI":"function",...}`.

- Settings opens (the launcher closes first; the blocked `ui/page` shell is
  briefly blank).
- Netflix and Watch TV open.
- The physical Settings button does nothing while the offline launcher is
  focused; this is key routing, not SELinux.

### Keyboard finding (2026-10-31)

- The offline-launcher `browser_ipc` plugin (`libbrowser_ipc.so`) exposes only
  getters (`get_lang`, `get_country`, `get_time`, `get_option_code`). Probing
  `IME*`/`keyboard`/`show*` found nothing.
- The main `com.tpv.opera` app does not ship the local IME assets. The local
  IME files (`virtual_keyboard_v2.pak`, `browser_ui/imeui.html`) are in
  `com.nvt.opera` (`nbrowser`); `keyboard_event_key.user.js` does not exist.
- The FreeTitan page renders in `nbrowser` over CDP (screenshot verified), but
  page input, `omi_platform` `start-ime`, and `loadLocalUI('osk')` do not open
  the native IME.
- A `/swdl/com.nvt.opera` copy was tested with `--enable-virtual-keyboard`,
  `--ime-mode`, and `--enable-features=...,IME_VIRTUAL_KEYBOARD` in
  `nvt_opera_wayland.sh`; the live `nbrowser` command line carried the flags,
  but the keyboard still did not appear. That overlay also broke Settings/native
  apps, so it was removed and the stock `com.nvt.opera` was restored. `/swdl`
  is back to 416 MB free.
- The native `ui/page` shell is the read-only `mframework/webui/PHI/page`, not
  the cloud home; a direct page replacement failed. `/swdl/UI/page` is the
  native-page seam, not the cloud-home surface.
- Settings: the FreeTitan `ui.settings` action calls `loadLocalUI('setting')`,
  the native `idtv`/mframework page. If Settings still fails after the
  `com.nvt.opera` rollback, debug the native path, not SELinux.
- Next keyboard paths: a native webview app, or reverse-engineering the native
  IME/`omi_platform` protocol. This is not a quick page fix. The Search tile is
  a placeholder until one works.

## Why the `/mtd_rwarea` overlay failed

`run.sh` sources `customer_env.sh` at line 461, then runs
`restorecon -RF /mtd_rwarea` at line 515. The `restorecon` resets the copy's
labels to `idtv_data_t`, so `browser.out` is executed without the
`tpvopera_exec_t` entrypoint transition and the UI fails. The `/swdl` source is
not scanned by that `restorecon`, so its labels persist.

Other dead ends remain: narrow offline-launcher page bind mounts are denied by
SELinux; URL cache files are outputs; the native RPC `28001` is not
browser-reachable; Track B (modified NFSB image) is blocked by SHA-256/verity +
RSA-2048. Do not flash.

## Files and space on the TV

```text
/swdl/com.tpv.opera/                         307 MB app copy + FreeTitan page
/mtd_rwarea/apdat/freetitan-boot.sh          one-shot boot trigger
/mtd_rwarea/apdat/freetitan-boot.on          enable flag
/mtd_rwarea/apdat/freetitan-boot.log         boot trigger log
/mtd_rwarea/apdat/open-offline.log           helper result ("sent")
/mtd_rwarea/apdat/libfreetitan-open-offline.so
/mtd_rwarea/apdat/offlinelauncher.stock.tar  stock page backup
/mtd_rwarea/apdat/offlinelauncher.stock/     extracted stock page (working copy)
/mtd_rwarea/apdat/ui/freetitan-page/         page staging directory
/mtd_rwarea/apdat/opera-exec.list            executable-path list
/mtd_rwarea/apdat/opera-app.md5              app-copy manifest
```

`/swdl` has about 419 MB free; `apdat` about 481 MB free after removing the
obsolete `apdat` app copy. The two raw `apexe_ext` backups (550 MB each) remain
on `apdat`.

## Repo state

- Dashboard: `src/dashboard/` version 0.1.9; local bridge in `app.js`;
  `config.js` has the tile/app map. The `nbrowser` page also carries 0.1.9.
- Tools: `tools/opera_overlay.sh` (stage/label/verify/page/trigger),
  `tools/freetitan_boot.sh` (boot trigger),
  `tools/freetitan_supervisor.sh` (voice bloat),
  `tools/freetitan_home.sh` (Home watcher),
  `tools/appmgr_wrapper.S` (dead-end appmgr binary wrapper),
  `tools/open_offline_launcher.c`.
- Debloat: `/swdl/data` custom app manifest mounted over the live data dir;
  `/swdl/autorun.*.bak`; `NetUpdate_DB.bak`.
- Tests: run `python3 -m unittest discover tests`.
- Docs: this file, `custom-os-plan.md`, `research/08-full-access-options.md`.

## Next actions

1. **Fix Settings first.** Re-enable `det`, `cul`, `xtv`, `poss`, `sambatv`,
   `apvr`, and HbbTV in small groups in `/swdl/data/nvt.app.ini`, rebooting
   after each, until Settings works. The installed apps still open, so this is
   likely a debloat dependency, not SELinux. Also check the native
   `loadLocalUI('setting')`/`idtv` path.
2. **Home loading.** Set the Pi-hole blocking mode to NXDOMAIN/fast-fail, or
   extend `freetitan_home.sh` to the loading window so the blank/~2-minute
   cloud retry does not appear before FreeTitan.
3. **Local keyboard.** Page input, `start-ime`, `loadLocalUI('osk')`,
   `--enable-virtual-keyboard`, `--ime-mode`, and `IME_VIRTUAL_KEYBOARD` did
   not open the native IME; the `/swdl/com.nvt.opera` flag test broke Settings
   and was rolled back. Next: a native webview app or reverse-engineering the
   `omi_platform`/`browser_ipc` IME protocol.
4. **Settings UI cleanup.** Only after Settings opens: customize the native
   `mframework/webui/PHI/page` via `/swdl/UI/page` and remove junk entries.
5. Build the local app manager and the remaining action bridge (local web apps,
   Stremio URL, native ARM apps). Extend the network policy. Keep Track B
   blocked. Do not flash. Do not attempt SELinux boot-chain changes without a
   proven unbrick path.

## Recovery quick reference

- **Return to stock UI:** remove `/swdl/com.tpv.opera` and
  `/mtd_rwarea/apdat/freetitan-boot.on`, then cold boot.
- **Undo the debloat:** remove the `/swdl/data` mount line from
  `customer_env.sh` (or restore `customer_env.pre-data`), remove `/swdl/data`,
  and cold boot. The stock appmgr/data and bloat return.
- **Stop voice/Home helpers:** remove `/mtd_rwarea/apdat/freetitan-supervisor.on`
  and `/mtd_rwarea/apdat/freetitan-home.on`, or restore
  `customer_env.pre-supervisor`/`pre-data`/`root-only` as needed; cold boot.
- **Restore the vendor update:** rename `/swdl/autorun.upg.bak`,
  `/swdl/autorun_size.txt.bak`, `/swdl/autorun_version.txt.bak`, and
  `/mtd_rwarea/apdat/NetUpdate_DB.bak` back, and remove the `rm -f
  NetUpdate_DB` line from `customer_env.sh`.
- **Unblock the cloud home:** remove `app.titanos.tv` and
  `eu.app.titanos.tv` from the Pi-hole deny list, reload DNS, and cold boot.
- **Remove the boot trigger hook:** restore
  `/mtd_rwarea/apdat/customer_env.root-only` to `customer_env.sh`, or remove the
  `freetitan-boot.sh` line.
- **Restore the stock offline launcher page:** extract
  `/mtd_rwarea/apdat/offlinelauncher.stock.tar` into
  `/swdl/com.tpv.opera/browser_dir/pages/offlinelauncher` (or remove the /swdl
  copy and cold boot).
- **App slot recovery (if ever needed):**
  `dd if=/mtd_rwarea/apdat/apexe_ext1.backup of=/dev/mmcblk0p35 bs=1M`
  (and the `p33`/`apexe_ext0.backup` pair for the backup slot).
- USB autoroot remains the first-class recovery path.

## Do not commit

- `assets/firmware/`, `assets/evidence/`, raw NFSB backups, device tokens,
  `browser_home/config.json`, or any real serial/MAC/IP.
