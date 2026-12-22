# Tools

| Tool | Runs on | Purpose |
| :--- | :--- | :--- |
| `build_custom_rootfs.py` | workstation | Build `rootfs.sqsh`, the 64 MiB `data.img`, and a manifest from the stock rootfs, the overlay, the web apps, and `design/wallpapers`. |
| `build_ui.sh` | workstation | Install dependencies, typecheck, and build `ui/setup`, `ui/remote`, and `ui/tv` into `ui/*/dist`. |
| `build_usb_deploy.py` | workstation | Build the TV-side USB installer with SHA-256 checksums and a backed-up hook. |
| `deploy_custom_rootfs.py` | workstation to TV | Push the images over the toolkit root shell with resume and checksums. |
| `custom_rootfs_boot.sh` | TV boot hook | Mount the images, bind the stock executables, seed the data `/etc`, and start `freetitan-init`. |
| `freetitan-nam.c` | TV (ARMHF) | Optional helper for the NAM `generic` browser launch fallback. |
| `install_home_hook.py` | workstation to TV | Install, inspect, or remove the FreeTitan Home hook. |
| `deploy_custom_ui.py` | workstation to TV | Pack, upload, inspect, or remove a custom Home UI under `/swdl/freetitan/custom-ui`. |
| `tv_shell.py` | workstation | Minimal root-shell client for `:2323`. |
| `safety.py` | workstation | Shared output-path and TV install-path guards. |

## Build and install

```sh
python3 tools/build_custom_rootfs.py --check
python3 tools/build_custom_rootfs.py
python3 tools/build_usb_deploy.py
```

Copy `dist/freetitan-usb/freetitan-deploy/` to a FAT32 USB stick. On the TV root
shell:

```sh
mkdir -p /tmp/usb
mount -t vfat /dev/sda1 /tmp/usb
sh /tmp/usb/freetitan-deploy/install.sh
reboot -f
```

The installer verifies SHA-256, writes the images atomically, keeps the
previous data image as `data.img.bak-*`, and backs up `customer_env.sh` before
appending the hook.

## Verify

```sh
chroot /tmp/freetitan-root /bin/sh
chroot /tmp/freetitan-root /bin/sh /etc/freetitan/freetitan-init check
cat /mtd_rwarea/apdat/freetitan-dashboard-url
```

Kill switch: `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold boot.

The full procedure is in [install](../docs/guides/install.md). Root and the
static BusyBox come from the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
Customisation options are in
[customise FreeTitan](../docs/guides/customize.md), and the full UI
replacement workflow is in [full custom UI](../docs/guides/custom-ui.md).
