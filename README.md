# FreeTitan

[![Private](https://img.shields.io/badge/repo-private-black.svg)](#)
[![Custom rootfs](https://img.shields.io/badge/rootfs-custom%20chroot-blue.svg)](docs/research/10-custom-rootfs.md)
[![Tests](https://img.shields.io/badge/tests-26-brightgreen.svg)](tests/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**A local-first custom userspace layer for Philips Titan OS televisions.**

FreeTitan keeps the panel, tuner, HDMI, picture/audio pipeline, Ambilight
hardware, Widevine L1, and the Novatek VPU. It adds a full custom rootfs, a
writable data image, a local dashboard, and a boot hook that runs before
`appmgr` and `idtv`.

> **Private project.** This repo is the build space for an owned
> `55PUS8000/12` (chassis `TPA256E`/`TPN256E`, Novatek `NT72690`, firmware
> `TPA256E_V056.002.236.191`). The public jailbreak research and root path live in
> [philips-titanos-tools](https://github.com/abbguslof/philips-titanos-tools).
> This repo covers the work after root.

**Start here:** [State and handoff](docs/STATE.md) · [Full custom rootfs](docs/research/10-custom-rootfs.md) · [Runtime NFSB bypass](docs/research/09-runtime-squashfs-bypass.md) · [Full-control report](docs/FULL-CONTROL-REPORT.md) · [Custom OS plan](docs/custom-os-plan.md) · [Design](design/README.md) · [Recovery](docs/guides/recovery.md)

---

## Current state

The TV is on the full custom rootfs as of 2026-11-05. The stock Titan OS UI
still runs. The custom rootfs runs in a chroot. The boot chain remains stock.

| Item | State |
| :--- | :--- |
| Stock UI and media stack | Running. The stock `com.tpv.opera` app is active; the FreeTitan overlay is preserved at `/swdl/com.tpv.opera.off`. |
| Custom rootfs | `/swdl/freetitan/rootfs.sqsh` (46.8 MB) mounted at `/tmp/freetitan-root`. |
| Writable data | `/swdl/freetitan/data.img` (64 MiB ext4) over `/etc`, `/var`, `/home`, `/root`, `/opt`, `/usr/local`. |
| Custom init | `/etc/freetitan/freetitan-init` in the data image; the hook runs it through the stock `/bin/sh`. |
| Dashboard | Cinema variant at `/etc/freetitan/dashboard`; httpd on `http://127.0.0.1:8088/`. |
| Stock executables | Stock labeled `/bin`, `/lib`, `/sbin`, `/usr` bind-mounted into the chroot. |
| SELinux | Permissive v33 policy plus the persistent seloff carrier. The stock exec binds avoid missing xattrs on the host-built image. |
| Root shell | TCP `:2323`; the custom root is reachable with `chroot /tmp/freetitan-root /bin/sh`. |
| Boot chain | Stock and signed. No eMMC, XBoot, ATF, kernel, or NFSB writes. |
| Track B | Blocked. A modified NFSB image still cannot boot or flash. |

The host build loses the stock SELinux xattrs, and this kernel rejects
`mount -o context=...` on SquashFS. The hook binds the stock labeled
`/bin`, `/lib`, `/sbin`, `/usr` and seeds the dashboard plus init into the
writable data `/etc`. The custom `/usr` files in the image are the seed source.

Verified after a cold reboot:

```sh
chroot /tmp/freetitan-root /bin/sh
chroot /tmp/freetitan-root /bin/sh /etc/freetitan/freetitan-init check
```

`check` reports `httpd: listening`. `wget http://127.0.0.1:8088/` returns the
`FreeTitan — Cinema` page. `/etc/freetitan/test` keeps writes across reboots.

---

## Boot flow

```text
stock kernel -> stock NFSB rootfs -> customer_env.sh
  -> /swdl/freetitan/rootfs.sqsh at /tmp/freetitan-root
  -> /swdl/freetitan/data.img at /tmp/freetitan-data
  -> stock /bin /lib /sbin /usr binds
  -> seed /etc/freetitan/dashboard + freetitan-init into the data /etc
  -> data binds over /etc /var /home /root /opt /usr/local
  -> bind /proc /sys /dev /run /tmp /mtd_apexe /mtd_rwarea /swdl
  -> apply /etc/freetitan/bind-mounts
  -> chroot /bin/sh /etc/freetitan/freetitan-init boot
  -> local httpd on :8088
stock UI continues
```

The hook runs inside `customer_env.sh`, after the permissive policy and before
`appmgr`/`idtv`. The root shell starts earlier in the same file, so a bad custom
layer stays recoverable without the USB stick.

---

## Build and install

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
`/swdl/freetitan`, and installs the boot hook with a backup. The network deploy
exists (`python3 tools/deploy_custom_rootfs.py`) and resumes partial transfers,
but the TV network is slow. Use USB for the rootfs.

---

## Dashboard

The `design/variants` directory holds the approved Cinema reference. The build
copies it into the image, and the hook seeds it into `/etc/freetitan/dashboard`
in the writable data image. The local httpd serves `index.html`
(`cinema.html`).

The dashboard is local. Integrating it with the stock visible UI is the next
step: add a line to `/etc/freetitan/bind-mounts` and reboot. Example target:

```text
/etc/freetitan/dashboard/cinema.html:/mtd_apexe/board/com.tpv.opera/browser_dir/pages/offlinelauncher/index.html
```

Confirm the stock target before enabling the line. The hook skips missing
targets.

---

## Repository layout

```text
.
├── docs/                 state, architecture, research, guides, decisions
├── design/variants/      Cinema, gallery, split references; wallpapers; shots
├── rootfs-overlay/       custom init/config copied into the image
├── src/dashboard/        older static dashboard prototype
├── tools/                build, USB deploy, network deploy, recovery, CDP
│   └── research/         copies of the public research tools
├── payloads/             autoroot/persistence payloads
├── samples/              small NVM/channel-map fixtures
├── tests/                26 unit tests
├── assets/               gitignored: firmware, extracted rootfs, raw evidence
└── dist/                 gitignored: built rootfs/data images and USB bundle
```

---

## Safety

- Private repo. `assets/` holds vendor firmware and raw evidence and is
  gitignored. Do not publish it.
- The custom rootfs installs under `/swdl/freetitan` and writes the data image.
  The hook writes its backup and dashboard URL under `/mtd_rwarea/apdat`. No
  rootfs, bootloader, or eMMC writes.
- Kill switch: `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold boot.
- Keep the USB autoroot stick and the pristine NVM/EDID backups.
- The data image seeds the dashboard (about 26 MB), so the default 64 MB size
  leaves roughly 30 MB free. Rebuild with `--data-size 128M` for more space.
- Read [SECURITY.md](SECURITY.md) and [recovery](docs/guides/recovery.md) first.

---

## Tests

```bash
python3 -m pip install -r requirements.txt
python3 -m unittest discover tests
```

The suite covers dashboard config, the `/swdl` bundle builder, the CDP helper,
the custom rootfs build checks, the USB bundle, the boot hook syntax, and the TV
shell client. Hardware steps are documented, not faked.

---

## History

The project started as a local UI and keyboard spike on stock Titan OS. Track A+
replaced the `com.tpv.opera` app through `/swdl` and opened the offline launcher
with a `0x74` trigger. SELinux work produced the permissive v33 policy and the
seloff carrier. The runtime NFSB bypass made a full custom rootfs practical
without a boot-chain write. The details and dead ends are in
[STATE.md](docs/STATE.md), [FULL-CONTROL-REPORT.md](docs/FULL-CONTROL-REPORT.md),
and [research/08-full-access-options.md](docs/research/08-full-access-options.md).

The public repo documents the jailbreak and root path. This repo documents the
custom OS layer and the modifications after root.
