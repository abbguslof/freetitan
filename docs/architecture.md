# Architecture

FreeTitan is a runtime userspace layer. Root and persistence come from the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
FreeTitan adds a chroot, a writable data image, a local server, and a dashboard.

## Stock stack

```text
XBoot -> ATF (a64m) -> Linux 6.1 (arm64) -> armv7l userspace
  ├── rootfs (squashfs, ro)          /etc, /bin, /sbin
  ├── ap0 (NFSB/SquashFS, ro)        /mtd_apexe/board
  │     ├── idtv / framework-daemon  native TV UI
  │     ├── nbrowser                 Opera/Chromium browser
  │     └── run.sh / run_custom*     startup and vendor hooks
  ├── apext0 (NFSB/SquashFS, ro)     com.nvt.opera / com.tpv.opera
  └── apdat (ext4, rw)               /mtd_rwarea/apdat
        └── customer_env.sh           sourced by run.sh as root
```

## FreeTitan layer

```text
stock kernel -> stock NFSB rootfs -> customer_env.sh
  -> /swdl/freetitan/rootfs.sqsh at /tmp/freetitan-root (ro)
  -> /swdl/freetitan/data.img at /tmp/freetitan-data (rw)
  -> stock labeled /bin /lib /lib32 /sbin /usr binds
  -> seed dashboard + init + server into the data /etc
  -> data binds over /etc /var /home /root /opt /usr/local
  -> bind /proc /sys /dev /run /tmp /mtd_apexe /mtd_rwarea /swdl
  -> apply /etc/freetitan/bind-mounts
  -> chroot /bin/sh /etc/freetitan/freetitan-init boot
  -> local server on :8088 (home, /setup, /remote, /admin, API)
  -> optional HomeKit HAP server on :51826
  -> optional Home hook in the native PHI page
stock UI continues
```

## Repository map

| Path | What it is |
| :--- | :--- |
| `daemon/` | First-party Go daemon (Cactarium-inspired): JointSpace, telemetry, MQTT/HA, PHI bridge, catalog, caps, integrations, HomeKit, netblock, uinput keyboard, and the `/api`. |
| `ui/setup/` | Vite+TS first-run wizard, served at `/setup/`. |
| `ui/remote/` | Vite+TS phone remote, keyboard PWA, and background/weather editor, served at `/remote/`. |
| `ui/tv/` | Vite+TS home with the clock, weather, app logos, and backgrounds, served at `/`. |
| `design/` | Product screenshots and the built-in home wallpaper. The stock app logos come from the TV firmware. |
| `rootfs-overlay/` | Init and seeds (`server.json`, `catalog.json`, `caps.json`, version, bind mounts). |
| `tools/` | Image build, USB/network deploy, UI build, Home hook, safety. |
| `levels/` | Reserved for the level-3.5 capability layer. |

The daemon serves the home at `/`, the wizard at `/setup/`, and the phone remote
at `/remote/`. HomeKit advertises on
`_hap._tcp`; the stock AirPlay and Cast receivers are left untouched.

The boot hook is a block in `customer_env.sh`. It runs after the toolkit's root
hook and before `appmgr`/`idtv`. The root shell starts before the hook, so a bad
FreeTitan image cannot remove the recovery path.

The custom rootfs is a chroot on the stock kernel. The stock kernel, PID 1,
drivers, DRM path, VPU, tuner, HDMI, CEC, and Ambilight stack remain in
use. The signed boot chain and NFSB images are untouched.

The host build loses the stock `security.selinux` xattrs and the kernel rejects
`mount -o context=...` on SquashFS. The hook binds the stock labeled
`/bin`, `/lib`, `/lib32`, `/sbin`, and `/usr`, and seeds FreeTitan files into the
writable data `/etc`.

## Components

| Component | Role |
| :--- | :--- |
| `tools/build_custom_rootfs.py` | Build `rootfs.sqsh`, `data.img`, and a manifest. |
| `tools/build_usb_deploy.py` | Build the TV-side USB installer with checksums. |
| `tools/deploy_custom_rootfs.py` | Push the images over the root shell with resume. |
| `tools/custom_rootfs_boot.sh` | The `customer_env.sh` boot hook. |
| `tools/install_home_hook.py` | Install or remove the Home hook. |
| `rootfs-overlay/usr/bin/freetitan-init` | Start and supervise the local server. |
| `daemon/` | JointSpace, telemetry, MQTT, PHI bridge, admin UI, netblock, and the uinput keyboard. |
| `design/` | Product screenshots and the home wallpaper. |

See [custom rootfs](custom-rootfs.md) for the detailed layout and
[recovery](guides/recovery.md) for the way back.
