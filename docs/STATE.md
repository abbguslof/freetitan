# State and handoff: 2026-11-05

**Consolidated report:** [FULL-CONTROL-REPORT.md](FULL-CONTROL-REPORT.md) covers firmware, cloud TitanOS, keyboard, SELinux, kernel control, limits, and cloud-free options.

Current TV: full custom rootfs (chroot) on stock Titan OS. The stock UI runs.
The persistent root shell on TCP `:2323`, the permissive v33 SELinux policy, and
the seloff carrier are active. The custom rootfs is mounted at
`/tmp/freetitan-root` with the 64 MiB data image at `/tmp/freetitan-data`. No
signed image was modified, no partition was flashed, and the boot chain is
untouched.

- The stock `com.tpv.opera` app is active. The FreeTitan overlay is preserved at
  `/swdl/com.tpv.opera.off`; `/swdl/data` is not mounted; stock appmgr data is
  active; Settings works.
- The custom rootfs is installed at `/swdl/freetitan/rootfs.sqsh` and
  `data.img`. The hook in `customer_env.sh` mounts them, binds the stock labeled
  `/bin`, `/lib`, `/sbin`, `/usr`, seeds the dashboard and init into the data
  `/etc`, and runs the custom init. The stock UI continues.
- The cinema dashboard is served at `http://127.0.0.1:8088/`. The custom root
  shell is `chroot /tmp/freetitan-root /bin/sh`. The data `/etc` keeps writes
  across reboots.
- The stock keyboard assets remain cloud-gated. The stock UI uses the Titan
  cloud path when `titanos.tv` is allowed; the custom dashboard has its own local
  UI and does not depend on it. The Pi-hole state from the last stock test is
  unchanged; verify it before changing the network.
- SELinux: the `ndp_logo` seloff carrier is loaded and the permissive v33 policy
  is active. The stock exec binds avoid the missing xattrs on the host-built
  image.
- Restore the FreeTitan overlay: rename `/swdl/com.tpv.opera.off` to
  `/swdl/com.tpv.opera`, add the `freetitan-boot.sh` line, and cold boot. The
  custom rootfs is separate. Kill it with `no_custom_rootfs`.

## Cactarium engine and Cinema actions (BUILT 2026-11-12)

The custom rootfs now carries the local Cactarium server engine, vendored under
`third_party/cactarium` and built static for `linux/arm` (GOARM=7). The boot
hook seeds the binary, init, config template and Cinema dashboard into the
writable data image and updates them when `dashboard.version` changes. The
server listens on `:8088`, serves Cinema at `/` and `/launcher`, and keeps the
Cactarium dashboard at `/admin/` for pairing, MQTT and settings.

Cinema now reads live telemetry, controls Ambilight through the server, lists
and switches inputs through the PHI bridge, and launches apps through the PHI
bridge when the native bridge is absent. The System panel is read-only. The
approved visual design is unchanged.

The optional Home hook is Cactarium's `phi-hook.js`, installed by
`tools/install_home_hook.py` into a relabelled copy of the native PHI page under
`/swdl/UI/page`. Home opens Cinema; Home twice opens the stock TitanOS home. It
needs a cold boot after install. The older offline-launcher bind mount remains
a fallback and must not be enabled at the same time.

This is host/unit tested, not yet run on this TV. The full notes, usage,
obstacles and recovery are in [cactarium-integration.md](cactarium-integration.md).

## Runtime NFSB bypass and full custom rootfs (VERIFIED 2026-11-05)

The NFSB verifier only guards the `nfsb` mount. The inner SquashFS at offset
`0x1000` mounts directly with the stock `squashfs` driver, with no NFSB header,
RSA check, or dm-verity. The public research is
`philips-titan-tools/docs/research/17-runtime-nfsb-squashfs.md`.

The product uses the raw mount to run a full custom rootfs (see below and
[10-custom-rootfs.md](research/10-custom-rootfs.md)). The earlier small
`/tmp/custom` layer and `/mtd_rwarea/apdat/custom.sqsh` are historical. The
current kill switch is `/mtd_rwarea/apdat/no_custom_rootfs`; the old
`no_custom_squash` name is not used.

The raw mount is a runtime read-only path. It does not make a modified NFSB
image flashable or bootable and does not replace the kernel, ATF, or XBoot.
Details: [09-runtime-squashfs-bypass.md](research/09-runtime-squashfs-bypass.md).

## Full custom rootfs (VERIFIED 2026-11-05)

A full custom rootfs build/deploy path now exists and is installed on the TV:

- `tools/build_custom_rootfs.py` builds `dist/custom-rootfs/rootfs.sqsh`
  (stock rootfs + `rootfs-overlay/` + `design/variants` dashboard, LZO) and a
  64 MiB `data.img` writable ext4 image.
- `tools/build_usb_deploy.py` creates a TV-side USB bundle with checksums and
  an installer.
- `tools/deploy_custom_rootfs.py` pushes over the root shell with resume and
  progress (the TV's network is slow; USB is preferred).
- `tools/custom_rootfs_boot.sh` is the `customer_env.sh` hook: mounts
  `/swdl/freetitan/rootfs.sqsh` + `data.img` at `/tmp/freetitan-root` and
  `/tmp/freetitan-data`, binds the stock labeled `/bin`/`/lib`/`/sbin`/`/usr`,
  seeds the dashboard and init into the writable data `/etc`, binds the data
  and pseudo/stock mounts, applies `/etc/freetitan/bind-mounts`, then runs
  `chroot /bin/sh /etc/freetitan/freetitan-init boot`.
- `rootfs-overlay/usr/bin/freetitan-init` is the seed source; the live init
  starts the local dashboard server (`http://127.0.0.1:8088/`) and writes
  `/mtd_rwarea/apdat/freetitan-dashboard-url`.

Verified after reboot: `chroot /tmp/freetitan-root /bin/sh` runs as `uid=0`;
`freetitan-init check` reports `httpd: listening`; the served page is
`FreeTitan — Cinema`; `/etc/freetitan/test` keeps writes across reboots. The
stock UI remains intact. The stock `/usr` bind is needed because the
host-built image lost the stock SELinux xattrs; see the SELinux note in the
research doc.

The stock kernel and PID 1 remain the base/recovery layer; this is a chroot
full userland, not a boot-chain replacement. Recovery: kill switch
`/mtd_rwarea/apdat/no_custom_rootfs`, hook backups
`customer_env.sh.bak-before-custom-rootfs-*`, and the root shell starts before
the hook. Details: [10-custom-rootfs.md](research/10-custom-rootfs.md).

## TV state (2026-11-05)

- Stock Titan OS is running; the persistent root shell on TCP `:2323` works.
  The shell starts as `system_u:system_r:initrc_t`.
- The stock `com.tpv.opera` app is active. The FreeTitan overlay is preserved at
  `/swdl/com.tpv.opera.off`; `/swdl/data` is not mounted; stock appmgr data is
  active; Settings works.
- The custom rootfs is mounted at `/tmp/freetitan-root` from
  `/swdl/freetitan/rootfs.sqsh`; the data is at `/tmp/freetitan-data` from
  `/swdl/freetitan/data.img`; the stock `/bin`, `/lib`, `/sbin`, `/usr` are
  bound into it. The dashboard is at `/etc/freetitan/dashboard` and the httpd
  listens on `:8088`.
- SELinux: `getenforce` still says `Enforcing` and `enforcing=1`. All 1120
  types are **permissive** in the loaded v33 policy, and a persistent carrier
  clears `selinux_state.initialized` at boot. `setenforce 0` and
  `/sys/fs/selinux/disable` still return `EINVAL`; the policy is loaded from
  `/mtd_rwarea/apdat/policy.33.perm.bin` by `customer_env.sh`. `mounton` over an
  `appmgr_t` target succeeds. Dmesg logs `security_sid_to_context_core` errors.
  Details: `philips-titan-tools/docs/research/15-selinux-runtime-control.md`
  and `16-kernel-and-hardware-control.md`.
- Cloud and keyboard: the stock UI uses the Titan cloud path when `titanos.tv`
  is allowed. The Pi-hole state from the last stock test is unchanged. The local
  cinema dashboard does not depend on the cloud.
- Firmware: TV is `TPA256E_V056.002.236.191`; the extracted package is the same
  version and is not an update path.
- Reboot: use `reboot -f`; plain `reboot` did not reboot this build.
- USB: the install used the autoroot stick. Its `autoscript.txt` is renamed
  `autoscript.txt.freetitan-bak`. The custom rootfs lives on `/swdl`; the stick
  is not required at boot. Restore the autoscript name for the autoroot path,
  and keep the stick for recovery.

The 2026-10-31 and 2026-11-01 sections below record the earlier overlay,
debloat, keyboard, and SELinux work. The current TV has the overlay `.off`, the
custom rootfs, stock appmgr data, the permissive policy, and the seloff payload.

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
  `kexec`/`/dev/mem`/`/proc/kcore`/`/lib/modules` remain absent; the NVM area
  (`nvm_dat`/p11 and the SAM wrapper) has no `bootargs`; `mmcblk0boot0` was read
  to `/swdl/boot0.bin`. The raw
  `wget --post-file` truncates at the first NUL; base64 text uploads work.

## customer_env.sh (root hook)

The current file is the clean pre-hook base plus the full custom-rootfs hook.

```sh
rm -f /mtd_rwarea/apdat/NetUpdate_DB
[ -f /mtd_rwarea/apdat/root_boot.sh ] && /bin/sh /mtd_rwarea/apdat/root_boot.sh &

setsebool allow_mount_anyfile=1 allow_execmem=1 allow_execstack=1 allow_execmod=1 allow_ptrace=1 allow_raw_memory_access=1 2>/dev/null || true

# Load permissive SELinux policy (v33) early.
[ -f /mtd_rwarea/apdat/policy.33.perm.bin ] && /bin/dd if=/mtd_rwarea/apdat/policy.33.perm.bin of=/sys/fs/selinux/load bs=1048576 count=1 2>/dev/null || true

# Persistent seloff carrier; create no_kernel_module to skip.
if [ ! -f /mtd_rwarea/apdat/no_kernel_module ]; then
  /sbin/insmod /mtd_rwarea/apdat/ndp_logo_seloff_boot.ko 2>/dev/null || true
fi
```

The full hook is `tools/custom_rootfs_boot.sh`. It mounts
`/swdl/freetitan/rootfs.sqsh` and `data.img`, binds the stock labeled `/bin`,
`/lib`, `/sbin`, `/usr`, seeds the dashboard and init into the data `/etc`,
binds the data and pseudo mounts, applies `/etc/freetitan/bind-mounts`, and runs
`chroot /bin/sh /etc/freetitan/freetitan-init boot`. The stock UI continues.

Backups: `customer_env.root-only`, `customer_env.pre-overlay`,
`customer_env.pre-boot`, `customer_env.pre-data`, `customer_env.pre-supervisor`,
`customer_env.sh.bak-20261101` (pre-permissive-policy),
`customer_env.sh.bak-before-clean-hook-*`, and
`customer_env.sh.bak-before-custom-rootfs-*`. Kill switch:
`/mtd_rwarea/apdat/no_custom_rootfs`.

## Historical overlay findings (2026-10-31)

### Historical: Track A+ runtime overlay through `/swdl`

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

### Historical: FreeTitan page and input

- The page is installed in the copy's offline-launcher slot.
- The boot trigger opens the stock offline launcher with FreeTitan.
- The dashboard (wordmark, date/time, "created by gulo", 17 tiles) is visible
  and the remote moves the tile focus. A human confirmed the dashboard was
  visible and working.

### Historical: cloud-home block and Home fallback

- The TV's DNS is the local Pi-hole (`<PIHOLE_IP>`). `app.titanos.tv` and
  `eu.app.titanos.tv` are denied there.
- Boot shows FreeTitan; Home spins/loads and then returns to FreeTitan.
- The blocked `ui/page` shell is blank; Settings opens after a brief blank.
- Rollback: remove the two Pi-hole denies, reload DNS, and cold boot.

### Historical: action bridge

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

### Historical: keyboard finding (2026-10-31)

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

## Historical: why the `/mtd_rwarea` overlay failed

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
/swdl/freetitan/rootfs.sqsh        46.8 MB custom rootfs
/swdl/freetitan/data.img           64 MB writable ext4
/swdl/com.tpv.opera.off            307 MB preserved FreeTitan overlay
/swdl/autorun.upg                  vendor update payload; do not delete
/mtd_rwarea/apdat/custom.sqsh      earlier small-layer image (4 KB, historical)
/mtd_rwarea/apdat/customer_env.sh  clean base + full rootfs hook
/mtd_rwarea/apdat/freetitan-dashboard-url
/mtd_rwarea/apdat/apexe_ext0.backup / apexe_ext1.backup  raw app backups
/mtd_rwarea/apdat/ui-page.stock.tar  stock UI backup
```

`/swdl` free is about 297 MB; `/mtd_rwarea` free is about 317 MB. The data image
uses 64 MB, the dashboard seed about 26 MB, and `/etc` about 5 MB. The two raw
`apexe_ext` backups (550 MB each) and `ui-page.stock.tar` remain on
`/mtd_rwarea`.

## Repo state

- Custom rootfs: `tools/build_custom_rootfs.py`, `tools/build_usb_deploy.py`,
  `tools/deploy_custom_rootfs.py`, `tools/custom_rootfs_boot.sh`,
  `rootfs-overlay/`, and `design/variants/`; docs `research/09` and
  `research/10`.
- Dashboard: the approved Cinema reference is `design/variants/`; the older
  `src/dashboard/` 0.1.9 prototype remains. The live dashboard is seeded to
  `/etc/freetitan/dashboard`.
- Older overlay tools: `tools/opera_overlay.sh`, `freetitan_boot.sh`,
  `freetitan_supervisor.sh`, `freetitan_home.sh`, `appmgr_wrapper.S`, and
  `open_offline_launcher.c`. The overlay is at `/swdl/com.tpv.opera.off`.
- Debloat: historical; `/swdl/data` is not mounted.
- Tests: `python3 -m unittest discover tests`; 26 tests.
- Docs: this file, `research/09`, `research/10`, `custom-os-plan.md`, and
  `research/08`.

## Next actions (2026-11-05)

1. Integrate the cinema dashboard into the visible UI. Add one line to
   `/etc/freetitan/bind-mounts` for the stock offline-launcher page, confirm the
   target exists, and reboot. The source is
   `/etc/freetitan/dashboard/cinema.html`.
2. Resize the data image if needed. The default 64 MB leaves about 30 MB after
   the dashboard seed. Build a larger image or resize the ext4 image on the TV.
3. Add local packages under `/usr/local` (data image) and extend
   `/etc/freetitan/freetitan-init` with the services you want.
4. Keep the boot chain stock. Custom kernel/ATF/XBoot work remains blocked by
   the signed chain, the encrypted images, and the `NVHC` checks.

Historical overlay actions (2026-10-31): Settings debloat bisect, Home loading,
the native IME path, and the local app manager. These applied to the FreeTitan
`/swdl` overlay, which is now `.off`.

## Recovery quick reference

- **Disable the custom rootfs:** `touch /mtd_rwarea/apdat/no_custom_rootfs` and
  cold boot. The stock UI and the overlay `.off` remain.
- **Restore the hook:** copy a
  `/mtd_rwarea/apdat/customer_env.sh.bak-before-clean-hook-*` or
  `bak-before-custom-rootfs-*` backup over `customer_env.sh`, then cold boot.
- **Remove the custom images:** remove `/swdl/freetitan/rootfs.sqsh` and
  `data.img`; cold boot.
- **Return to the stock UI:** the stock `com.tpv.opera` is already active; the
  FreeTitan overlay is `.off`. To remove the overlay, delete
  `/swdl/com.tpv.opera.off`; cold boot.
- **Undo the debloat:** historical; `/swdl/data` is not mounted. Remove the mount
  line if it returns and cold boot.
- **Restore the vendor update:** historical; rename the `.bak` files back and
  remove the `NetUpdate_DB` removal line if it returns.
- **Unblock the cloud home:** remove `app.titanos.tv`/`eu.app.titanos.tv` from
  the Pi-hole deny list, reload DNS, cold boot.
- **App slot recovery:** `dd if=/mtd_rwarea/apdat/apexe_ext1.backup of=/dev/mmcblk0p35 bs=1M`
  and the p33 pair for the backup slot.
- **USB autoroot:** restore the stick's `autoscript.txt.freetitan-bak` name.
  The stick remains the first-class recovery path.

## Do not commit

- `assets/firmware/`, `assets/evidence/`, `assets/research-archive/`, raw NFSB
  backups, the built `dist/` rootfs/data/USB images, `browser_home/config.json`,
  device tokens, or any real serial/MAC/IP.
- The local `live-recon/` captures outside both repos. They are raw device data.
