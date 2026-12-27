# FreeTitan full custom rootfs

Status: **VERIFIED on hardware** (2026-11-05): the custom root chroots as
root, the dashboard server is listening, the home page is served, and the
writable data image persists `/etc` changes across reboot.

This is the full-userspace cornerstone: a complete, writable FreeTitan rootfs
built from the stock Titan OS userland, packed read-only with SquashFS, paired
with a persistent ext4 data image, and activated by a boot hook on the stock
kernel. It does not modify XBoot/ATF/kernel/NFSB images. Root the TV with
[philips-titanos-tools](https://github.com/abbguslof/philips-titanos-tools)
first; FreeTitan starts from that root shell.

## Architecture

```text
stock kernel / drivers (unchanged)
  -> stock NFSB rootfs at / (unchanged, recovery base)
     -> customer_env.sh boot hook
        -> /swdl/freetitan/rootfs.sqsh   (custom SquashFS, read-only)
        -> /swdl/freetitan/data.img      (ext4 writable state)
        -> mount at /tmp/freetitan-root + /tmp/freetitan-data
        -> bind stock /bin /lib /lib32 /sbin /usr (labeled executables)
        -> seed dashboard + freetitan-init + freetitan-server into the data /etc
        -> bind data over /etc /var /home /root /opt /usr/local
        -> bind /proc /sys /dev /run /tmp /mtd_apexe /mtd_rwarea /swdl
        -> apply /etc/freetitan/bind-mounts
        -> chroot /bin/sh /etc/freetitan/freetitan-init boot
        -> local server on :8088 (static BusyBox httpd fallback via the toolkit)
```

The toolkit's static BusyBox at `/mtd_rwarea/apdat/busybox` enters the chroot
and runs the httpd fallback. The stock `/bin`, `/lib`, `/sbin`, and `/usr` are
bind-mounted from the live rootfs because the host-built image lost the stock
SELinux xattrs; this keeps
the complete stock userland executable. The custom dashboard and init are
seeded into the writable data `/etc` before the stock `/usr` bind hides the
image `/usr`.

The image contains the stock rootfs (libs, tools, vendor compatibility) plus:

- `usr/bin/freetitan-init`: custom service entrypoint (seed source).
- `usr/bin/freetitan-server`: the FreeTitan daemon, static armv7
  (seed source for `/etc/freetitan/bin/freetitan-server`).
- `usr/share/freetitan/dashboard/`: the home build (`index.html` and `static/`),
  the setup wizard, the phone remote, and the wallpaper set (seed source).
- `etc/freetitan/`: version, build metadata, the server config template, and
  the bind-mount manifest.
- `etc/issue`, `etc/motd`: custom-root branding.

On first boot the hook copies the dashboard to
`/etc/freetitan/dashboard`, the init to `/etc/freetitan/freetitan-init`
(rewriting `BASE` and `BB`), and the server to
`/etc/freetitan/bin/freetitan-server` in the writable data image. It reseeds
the dashboard when `etc/freetitan/dashboard.version` changes and copies a
changed server binary. The stock `/usr` bind then hides the image `/usr`.

The stock kernel and PID 1 remain the base/recovery layer. The custom root is
a chroot/namespace userland, so a bad image cannot prevent the root shell from
starting. True PID-1/rootfs replacement still needs boot-chain control.

## Build

```sh
cd freetitan
python3 tools/build_custom_rootfs.py --check
python3 tools/build_custom_rootfs.py
```

Outputs in `dist/custom-rootfs/`:

- `rootfs.sqsh`: full custom rootfs (LZO, matches the stock kernel).
- `data.img`: 64 MiB ext4 writable data image.
- `data.img.gz`: compressed data image for the network deploy.
- `manifest.json`: sizes and SHA-256/MD5.

The build script copies `assets/firmware/fw/rootfs` (or `--rootfs`), the
`rootfs-overlay/`, and `design/wallpapers/`. The stock firmware image is not in
git; see [dev setup](guides/dev-setup.md). Output goes to `dist/`, which is
ignored by git (`dist/`, `*.sqsh`, `*.img`).

## Install

### USB (fast, recommended)

```sh
python3 tools/build_usb_deploy.py
# copy dist/freetitan-usb/freetitan-deploy/ to the USB stick root
```

On the TV root shell:

```sh
mkdir -p /tmp/usb
mount -t vfat /dev/sda1 /tmp/usb
sh /tmp/usb/freetitan-deploy/install.sh
# unplug the stick, then:
reboot -f
```

The installer verifies SHA-256, writes the images atomically, keeps the
previous data image as `data.img.bak-*`, installs the boot hook, and backs up
`customer_env.sh`.

### Network

```sh
python3 tools/deploy_custom_rootfs.py --host <TV_IP> --timeout 3500
```

The deploy resumes a partial `.part` file, verifies SHA-256 on the TV, and
prints transfer progress. It backs up the current data image; pass
`--keep-data` to skip the data push. The TV's USB-over-Ethernet path has been
very slow (tens of KB/s) on this unit; prefer USB for the rootfs.

## Boot and use

The hook mounts the images and starts the custom init before `appmgr`/`idtv`.
The custom init starts a local dashboard server:

```text
http://127.0.0.1:8088/
```

The URL is written to `/mtd_rwarea/apdat/freetitan-dashboard-url` and
`/run/freetitan/dashboard-url`. The stock UI continues normally; the custom
root is additive.

Useful commands from the TV root shell:

```sh
chroot /tmp/freetitan-root /bin/sh /etc/freetitan/freetitan-init check
chroot /tmp/freetitan-root /bin/sh
cat /mtd_rwarea/apdat/freetitan-dashboard-url
```

The 2026-11-05 verification reported `httpd: listening`, `/bin/sh` as `uid=0`,
`http://127.0.0.1:8088/` as the `FreeTitan home` page, and persistent
`/etc/freetitan/test` writes. The init now starts the daemon first and
reports `listener`; BusyBox httpd is the fallback when the server is absent.

## Writable state

The data image is mounted over `/etc`, `/var`, `/home`, `/root`, `/opt`, and
`/usr/local`. On first boot, `/etc` is initialised from the image; after that
the data copy wins. To reset it, unmount and clear the data image (or
`rm -rf /tmp/freetitan-data/etc` and reboot).

The read-only base is immutable; update it by replacing `rootfs.sqsh` and
rebooting (data persists). The dashboard and init seed live in the data `/etc`;
the boot hook reseeds the dashboard when `etc/freetitan/dashboard.version`
changes and copies a changed `freetitan-server` binary; the runtime server
config in `/var/lib/freetitan/server.json` is never overwritten. Delete the
data copies to force a reseed.

## Bind-mount manifest

`/etc/freetitan/bind-mounts` is read by the stock hook after the data binds,
before the custom init. Format:

```text
<source-inside-custom-root>:<target-in-stock-root>
```

Blank lines and `#` comments are ignored. This is the seam for replacing
stock files (for example the offline-launcher page) with custom-root files
without touching the signed NFSB image. Example:

```text
/etc/freetitan/dashboard/index.html:/mtd_apexe/board/com.tpv.opera/browser_dir/pages/offlinelauncher/index.html
```

Confirm the stock target exists before enabling a line; missing targets are
skipped.

## Dashboard

The data `/etc/freetitan/dashboard` holds the home (`index.html` and `static/`),
the setup wizard (`setup/`), the phone remote (`remote/`), the built-in
wallpaper (`wallpapers/`), and the four stock app logos (`icons/`). The build
copies the logos from the TV firmware's offline-launcher directory; with
`--assets` unset it uses the usual `assets/firmware/apext0/...` path and warns
when the files are missing. The server serves the home at `:8088/` and
`/launcher`, and the admin page at `/admin/`. BusyBox httpd is the static
fallback. The Home hook opens the home ([server](server.md)).

The image seeds the web apps and the 9 MB server binary, so the default 64 MiB
data image leaves room for `/var`, `/home`, `/opt`, and `/usr/local`.
Rebuild with `--data-size 128M` if more writable space is needed.

## SELinux note

The image was built on the host, which does not carry the stock
`security.selinux` xattrs; `mount -o context=...` is rejected by this
SquashFS. The hook therefore bind-mounts the stock labeled `/bin`, `/lib`,
`/lib32`, `/sbin`, and `/usr`, and seeds the custom files into the writable
data `/etc`. A future image built with the live xattrs could drop the binds;
the runtime result is the same full userland.

Two firmware details affect the enforcing-policy boot:

- The hook creates both loop devices with `/mtd_rwarea/apdat/busybox losetup`.
  The system BusyBox 1.36 `losetup` marks files on `/swdl` read-only; that
  leaves the ext4 data image mounted read-only and the seed step fails.
- The stock `iptables` and `ip6tables` labels transition to the iptables domain,
  which cannot traverse the unlabeled chroot root. The hook copies the same
  binaries into `/etc/freetitan/bin` so the init and server can install the
  INPUT and OUTPUT rules.

## Recovery

- Kill switch: create `/mtd_rwarea/apdat/no_custom_rootfs`, cold boot.
- Hook backup: `/mtd_rwarea/apdat/customer_env.sh.bak-before-custom-rootfs-*`.
- The old small-layer hook is disabled by restoring
  `customer_env.sh.bak-before-custom-squash-20261105` during install.
- The root shell starts before the hook; the toolkit's USB autoroot remains
  available.
- Remove `/swdl/freetitan/rootfs.sqsh` to disable the full layer.

## Limits

- This is a runtime chroot layer, not a bootloader or kernel replacement.
- The stock kernel, ATF, XBoot, NFSB rootfs, and the media/DRM stack remain.
- A full PID-1 rootfs replacement or custom kernel still needs boot-chain
  control (signed/encrypted images, `NVHC`, no proven unbrick).
