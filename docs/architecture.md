# Architecture

FreeTitan is a runtime userspace layer. Root and persistence come from the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
FreeTitan adds a chroot, a writable data image, a local server, and three web
apps.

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
| `daemon/` | First-party Go server: JointSpace, telemetry, MQTT/HA, PHI bridge, catalog, caps, integrations, HomeKit, netblock, uinput keyboard, and the `/api`. |
| `daemon/assets/` | Embedded `/admin/` page, the `phi-hook.js` Home hook, the TV app page, fonts, and the Glasshouse-derived launcher fallback. |
| `ui/setup/` | Vite and TypeScript first-run wizard, served at `/setup/`. |
| `ui/remote/` | Vite and TypeScript phone remote, keyboard PWA, and background, weather, and connections editor, served at `/remote/`. |
| `ui/tv/` | Vite and TypeScript Home with the app banner, dock, app library, clock, weather, inputs, overlays, and backgrounds, served at `/`. |
| `design/` | Product screenshots, the built-in Home wallpaper, and asset provenance. |
| `examples/` | Working examples, including `examples/custom-ui/` for the full custom Home. |
| `assets/` | Repository banner, logo, and social preview. Local firmware and raw captures stay under the gitignored `assets/firmware/` and `assets/` paths. |
| `rootfs-overlay/` | Init and seeds: `server.json`, `catalog.json`, `caps.json`, version, and bind mounts. |
| `tools/` | Image build, USB/network deploy, UI build, Home hook installer, NAM helper, safety, and TV shell client. |
| `tests/` | Host tests and the docs link check. |
| `docs/` | Documentation site, guides, reference pages, and architecture decisions. |

The server serves Home at `/`, the wizard at `/setup/`, the phone remote at
`/remote/`, and the embedded admin page at `/admin/`. HomeKit advertises on
`_hap._tcp`; the stock AirPlay and Cast receivers stay untouched.

The boot hook is a block in `customer_env.sh`. It runs after the toolkit's root
hook and before `appmgr`/`idtv`. The root shell starts before the hook, so a bad
FreeTitan image cannot remove the recovery path.

The custom rootfs is a chroot on the stock kernel. The stock kernel, PID 1,
drivers, DRM path, VPU, tuner, HDMI, CEC, and Ambilight stack remain in use.
The signed boot chain and NFSB images stay untouched.

The host build loses the stock `security.selinux` xattrs, and the kernel rejects
`mount -o context=...` on SquashFS. The hook binds the stock labeled `/bin`,
`/lib`, `/lib32`, `/sbin`, and `/usr`, and seeds FreeTitan files into the
writable data `/etc`.

## Customisation surfaces

FreeTitan keeps its customisation in five layers:

1. **Profile settings.** The first-run wizard, TV Settings, phone remote, and
   `/api/settings` read and write `profile` and `launcher` blocks in
   `/var/lib/freetitan/server.json`.
2. **Static seeds.** `rootfs-overlay/etc/freetitan/catalog.json` defines the
   app tiles. `rootfs-overlay/etc/freetitan/bind-mounts` overlays files onto
   stock paths. `design/wallpapers/` holds the built-in picture set.
3. **Web app source.** `ui/tv`, `ui/remote`, and `ui/setup` contain the markup,
   CSS tokens, and UI logic. `daemon/assets/` contains the admin page and the
   PHI hook.
4. **Custom UI files.** `/swdl/freetitan/custom-ui/` holds optional
   owner-supplied HTML, CSS, JS, and assets. When `index.html` exists, the
   server serves it at `/` and `/launcher` and serves custom files before
   same-path files in the built dashboard. The directory sits on `/swdl` and
   survives image rebuilds. See [Full custom UI](guides/custom-ui.md).
5. **Server source.** `daemon/lib/config/config.go` owns defaults and
   validation. `daemon/lib/routes/` owns the HTTP contracts.

The server checks the custom UI directory on each request.
`daemon/assets/custom-ui.js` is the optional helper that implements the Home
hook handshake, parent events, and API auth for custom pages. `-custom-ui`
overrides the path; `freetitan-init` passes `/swdl/freetitan/custom-ui`.

The [customisation guide](guides/customize.md) explains each layer. The
[configuration reference](reference/configuration.md) lists every field and
route.

## Components

| Component | Role |
| :--- | :--- |
| `tools/build_custom_rootfs.py` | Build `rootfs.sqsh`, `data.img`, and a manifest. |
| `tools/build_ui.sh` | Build the three Vite apps into `ui/*/dist`. |
| `tools/build_usb_deploy.py` | Build the TV-side USB installer with checksums. |
| `tools/deploy_custom_rootfs.py` | Push the images over the root shell with resume. |
| `tools/custom_rootfs_boot.sh` | The `customer_env.sh` boot hook. |
| `tools/install_home_hook.py` | Install, inspect, or remove the Home hook. |
| `tools/deploy_custom_ui.py` | Upload, inspect, or remove a custom UI directory on the TV. |
| `tools/freetitan-nam.c` | Optional ARMHF helper for the NAM browser fallback. |
| `rootfs-overlay/usr/bin/freetitan-init` | Start and supervise the local server. |
| `daemon/` | JointSpace, telemetry, MQTT, PHI bridge, admin page, netblock, HomeKit, and the uinput keyboard. |

See [custom rootfs](custom-rootfs.md) for the detailed layout and
[recovery](guides/recovery.md) for the way back.
