# Tools

| Tool | Runs on | Purpose |
| :--- | :--- | :--- |
| `autoroot_usb.py` + `../payloads/` | workstation | Build the USB root shell (from the public repo). |
| `build_custom_rootfs.py` | workstation | Build the full custom rootfs (`rootfs.sqsh`) and the 64 MiB `data.img` from the stock rootfs, the overlay, and `design/variants`. |
| `build_usb_deploy.py` | workstation | Build the TV-side USB installer bundle with checksums. |
| `deploy_custom_rootfs.py` | workstation -> TV | Push the images over the root shell with resume and progress. The TV network is slow; use USB. |
| `tv_shell.py` | workstation | Minimal root-shell client for `:2323`. |
| `custom_rootfs_boot.sh` | TV boot hook | Mount the rootfs/data, bind the stock executables, seed the dashboard/init, and run the custom init. |
| `deploy_swdl.py` | workstation | Build/inspect a local UI/config bundle. Does not touch the TV. |
| `backup_restore.sh` | TV (root) | Back up the small `apdat`/UI state; reset the UI symlink. |
| `capture_evidence.sh` | TV (root) | Capture a redacted state snapshot for an experiment. |
| `opera_overlay.sh` | TV (root) | Stage/label/verify the `/swdl/com.tpv.opera` runtime copy; install the FreeTitan page; trigger the offline launcher. |
| `freetitan_boot.sh` | TV (root, boot) | One-shot boot trigger: opens the offline launcher after `browser.out` starts. |
| `freetitan_supervisor.sh` | TV (root, boot) | Stops the Alexa/Google/iot voice children the idtv starts outside appmgr. |
| `freetitan_home.sh` | TV (root, boot) | Watches the browser log for webui focus and sends `0x74`; Home-loading prototype. |
| `appmgr_wrapper.S` | workstation/build | Dead-end static ARM appmgr wrapper; SELinux denies the binary mount. Kept as a record. |
| `open_offline_launcher.c` | TV (preload) | Sends `BTCTL_CMD_OPEN_OFFLINELAUNCHER` (`0x74`) to `/brctl_mq`; open the stock offline launcher without a network block or Pi-hole. |
| `cdp_probe.py` | workstation | List/control the TV browser's CDP `:7788` endpoints. `navigate` drives an existing target over WebSocket and `screenshot` captures its viewport; `open`/`activate`/`close`/`navigate` require `--yes`. |
| `research/` | workstation | Copies of the public repo's research tools (JointSpace, Ambilight, NVM, EDID, channel maps, staging). |

## Custom rootfs

```sh
python3 tools/build_custom_rootfs.py --check
python3 tools/build_custom_rootfs.py
python3 tools/build_usb_deploy.py
# copy dist/freetitan-usb/freetitan-deploy/ to a FAT32 USB stick
```

On the TV root shell:

```sh
mkdir -p /tmp/usb
mount -t vfat /dev/sda1 /tmp/usb
sh /tmp/usb/freetitan-deploy/install.sh
reboot -f
```

The installer verifies SHA-256, copies `rootfs.sqsh` and `data.img` to
`/swdl/freetitan`, and installs the boot hook with a backup.

Verify after reboot:

```sh
chroot /tmp/freetitan-root /bin/sh
chroot /tmp/freetitan-root /bin/sh /etc/freetitan/freetitan-init check
cat /mtd_rwarea/apdat/freetitan-dashboard-url
```

The hook mounts the SquashFS at `/tmp/freetitan-root` and the data at
`/tmp/freetitan-data`. It binds the stock labeled `/bin`, `/lib`, `/sbin`,
`/usr`, seeds the dashboard and init into the data `/etc`, applies
`/etc/freetitan/bind-mounts`, and runs the custom init. The stock UI continues.

Kill switch: `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold boot. Hook
backups: `/mtd_rwarea/apdat/customer_env.sh.bak-before-clean-hook-*` and
`bak-before-custom-rootfs-*`. The full design is in
[research/10](../docs/research/10-custom-rootfs.md).

## Root recovery

`autoroot_usb.py` expects `payloads/` at the repo root. It is the same known-good
tool from the public repo. Use it before any TV-side experiment.

## Offline-launcher trigger

`open_offline_launcher.c` is an ARM hard-float shared object. It sends a
7668-byte, zero-filled `0x74` message to `/brctl_mq`; this is the on-device
offline-launcher trigger. Build it with an ARM-capable `ld.lld` on `PATH`:

```bash
clang --target=armv7-linux-gnueabihf -march=armv7-a -mfloat-abi=hard \
  -mfpu=neon -fPIC -shared -nostdlib -fuse-ld=lld -O2 \
  -o /tmp/libfreetitan-open-offline.so tools/open_offline_launcher.c

# On the TV, after staging the .so:
LD_PRELOAD=/mtd_rwarea/apdat/libfreetitan-open-offline.so /usr/bin/id
```

The constructor writes `/mtd_rwarea/apdat/open-offline.log` (`sent`,
`send-failed`, or `queue-not-found`). It is a trigger, not a page replacement;
the stock offline launcher must exist. Do not use it to replace the browser app.

## Runtime app copy and FreeTitan page (Track A+)

The verified path is a copy of `com.tpv.opera` under `/swdl/com.tpv.opera`.
The stock `run_custom_impl.sh` bind-mounts it over the live app at boot, before
`appmgr`. Do not use `/mtd_rwarea`: `run.sh` runs `restorecon -RF /mtd_rwarea`
after `customer_env.sh` and resets the copy to `idtv_data_t`.

Label scheme (matches the live app):

- directories: `idtv_data_t`
- regular files: `default_t`
- executables (`bin/browser.out`, `browser_env.sh`, `run_browser.sh`,
  `setup_fontconfig.sh`, `setup_sandbox.sh`): `tpvopera_exec_t`
- symlinks: `default_t`

On the TV as root:

```sh
# Stage the copy (the /swdl copy must not be mounted yet), label it, and
# record the manifest/executable list:
sh tools/opera_overlay.sh stage

# Install the FreeTitan page into the offline-launcher slot:
sh tools/opera_overlay.sh page /mtd_rwarea/apdat/ui/freetitan-page

# Verify the app copy against the recorded manifest:
sh tools/opera_overlay.sh verify

# Open it now (after browser.out is running):
sh tools/opera_overlay.sh trigger
```

The page lives at `browser_dir/pages/offlinelauncher/index.html` in the copy.
The stock page is backed up to
`/mtd_rwarea/apdat/offlinelauncher.stock.tar`.

`freetitan_boot.sh` is the one-shot boot trigger. Install it as
`/mtd_rwarea/apdat/freetitan-boot.sh`, create
`/mtd_rwarea/apdat/freetitan-boot.on`, and add this line to
`customer_env.sh` (after the root hook):

```sh
[ -f /mtd_rwarea/apdat/freetitan-boot.sh ] && /bin/sh /mtd_rwarea/apdat/freetitan-boot.sh &
```

Recovery: `rm -rf /swdl/com.tpv.opera`, remove
`/mtd_rwarea/apdat/freetitan-boot.on`, and cold boot. The USB root stick and
the root shell remain the recovery path. The dashboard action bridge uses the
stock offline-launcher APIs (`loadLocalUI`, `GotoOpenInternet`, `GotoNetflix`,
`GotoYoutube`, `GotoDisney`, `GotoAIV`, `loadApp`), not a WebSocket RPC.

## Debloat (data-dir manifest)

SELinux denies the appmgr binary bind mount (`appmgr_t` mounton), even with an
`unlabeled_t` `/swdl` source. The working seam is the data directory:

- `/swdl/data` is a copy of `/mtd_apexe/board/data` (1.6 MB).
- `customer_env.sh` mounts it over `/mtd_apexe/board/data` before appmgr.
- Edit `/swdl/data/nvt.app.ini`; the stock appmgr reads it.
- The appmgr binary stays stock; no wrapper.
- Disabled in this build: `det`, `cul`, `xtv`, `poss`, `sambatv`, `apvr`,
  HbbTV/opapp, `cpumonitor`, `dabservice`, `dialserver`, `p2pmgr`, `wfdapp`,
  `uhttpd`, `youtubekids`, `upgrade_airserver`.
- Rollback: remove the mount line and `/swdl/data`, cold boot.

`freetitan_supervisor.sh` stops the voice children the idtv starts outside
appmgr. `freetitan_home.sh` watches the browser log and sends `0x74` when the
webui gets focus; in practice Home still shows the ~2-minute cloud retry, so
this is a prototype. The update prompt is addressed by renaming
`/swdl/autorun.*` to `.bak` and removing `NetUpdate_DB` at boot.

## `/swdl` staging

`deploy_swdl.py` only builds a bundle and prints a staging command. It refuses
destinations outside `/swdl/` or `/mtd_rwarea/apdat/`, refuses symlinks, and
records SHA-256 for every file. Do not extract a bundle over the live UI until
the marker/PoC stage is understood.

## Evidence

`capture_evidence.sh` writes to `/mtd_rwarea/apdat/evidence-<timestamp>.txt`.
Copy it to `assets/evidence/` on the workstation; `assets/` is gitignored.

The custom rootfs tests cover `build_custom_rootfs.py --check`, the USB bundle,
the boot hook syntax, and the TV shell client. Run
`python3 -m unittest discover tests`; 26 tests.
