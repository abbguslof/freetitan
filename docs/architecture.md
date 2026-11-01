# Architecture

## Stock stack

```text
XBoot -> ATF (a64m) -> Linux 6.1 (arm64) -> armv7l userspace
  ├── rootfs (squashfs, ro)          /etc, /bin, /sbin
  ├── ap0 (NFSB/SquashFS, ro)        /mtd_apexe/board
  │     ├── idtv / framework-daemon  native TV UI (mframework/webui/PHI/page)
  │     ├── nbrowser                 Opera/Chromium browser (cloud TitanOS app)
  │     ├── appmgr                   app manifest (data/nvt.app.ini)
  │     └── run.sh / run_custom*     startup and vendor customization hooks
  ├── apext0 (NFSB/SquashFS, ro)     com.nvt.opera / com.tpv.opera
  │     ├── bin/nbrowser             browser binary
  │     ├── virtual_keyboard_v2.pak  local virtual keyboard
  │     ├── browser_ui/imeui.html    local IME UI
  │     ├── pages/offlinelauncher/   local offline launcher
  │     └── jsplugins/               localui, launcher, browser IPC
  └── apdat (ext4, rw)               /mtd_rwarea/apdat
        └── customer_env.sh           sourced by run.sh as root
```

## The seams

| Seam | Persistence | Risk | Use |
| :--- | :--- | :--- | :--- |
| `/mtd_rwarea/apdat/customer_env.sh` | rw ext4 | Low | Root hook, bind mounts, environment. |
| `/mtd_rwarea/apdat/ui/page` symlink | rw ext4 | Low/Medium | Native UI page selection. |
| `/swdl` | rw ext4 | Medium | Vendor update overlay for `UI/page`, browsers, libs, framework-daemon. |
| `customer_env.sh` bind mounts | tmpfs/overlay | Low | Mount a custom file/dir over a read-only target at boot. |
| `apol`/`fsol` overlayfs | devicetree-gated | High | Read-write rootfs; later research only. |

The `/swdl` overlay is vendor-supported: `run_custom_impl.sh` bind-mounts
`/swdl/UI/page`, `/swdl/com.tpv.opera`, `/swdl/com.nvt.opera`,
`/swdl/framework-daemon`, `/swdl/rpc_plugins`, and several libraries over the
read-only application partition. `customer_env.sh` is sourced even earlier and
can add a small bind mount before `appmgr` starts.

## Verified runtime overlay (2026-10-31)

A full copy of `com.tpv.opera` at `/swdl/com.tpv.opera` is bind-mounted over the
live app by `run_custom_impl.sh` at boot. The copy's label scheme is:

- directories `idtv_data_t`
- regular files `default_t`
- executables `tpvopera_exec_t` (`bin/browser.out`, `browser_env.sh`,
  `run_browser.sh`, `setup_fontconfig.sh`, `setup_sandbox.sh`)
- symlinks `default_t`

`/mtd_rwarea` cannot host this copy: `run.sh` runs `restorecon -RF /mtd_rwarea`
after `customer_env.sh`, which resets the labels. `/swdl` is not relabeled.

The FreeTitan page is installed in the copy's
`browser_dir/pages/offlinelauncher` slot. `freetitan_boot.sh` sends `0x74` to
`/brctl_mq` after `browser.out` starts, opening the local dashboard. The
dashboard uses the stock offline-launcher native bridge; the visible cloud
`browser.out` surface remains behind it.

## Phase 1 approach

1. **Prove the local UI/keyboard path.**
   - Determine whether `idtv` can be the primary home without the cloud
     `nbrowser`/`webui` app.
   - If yes, use the native launcher and OSK.
   - If not, use the browser's local `offlinelauncher` and local keyboard, or a
     small local page served from `/mtd_rwarea/apdat`.
2. **Keep the stock TV path intact.** No rootfs/bootloader writes. All changes
   live on `apdat` or `/swdl`, with a bind mount or vendor overlay.
3. **Add the dashboard** only after the keyboard/home path is proven.
4. **Block telemetry** after the local UI works. Do not block the cloud UI
   first; that is what breaks input.
5. **Add services** (input remap, media, companions) one at a time, each with a
   recovery note.

## What stays stock

- The Novatek kernel, display/TCON, picture/audio pipeline, Ambilight hardware
  path, tuner, HDMI, CEC, and Widevine/VPU stack.
- The native `idtv` framework and the Opera browser binary; we customize their
  pages/config through the seams, not by replacing the media stack.
