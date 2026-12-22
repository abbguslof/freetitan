# Install

FreeTitan starts after root. It does not root the TV and does not replace the
jailbreak.

## 1. Root the TV

Follow the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools):

- [USB autoroot](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/usb-autoroot.md)
- [Persistent root](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/persistent-root.md)
- [Restore to stock](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/restore-to-stock.md)

You need a root shell and the toolkit's static BusyBox at
`/mtd_rwarea/apdat/busybox`. The boot hook uses it to enter the chroot. Keep the
USB autoroot stick: it is the recovery path.

## 2. Prepare the stock images

FreeTitan needs a copy of the matching stock rootfs and the stock Opera font
and launcher icons. Both are gitignored and are not redistributed.

```text
assets/firmware/fw/rootfs/                 extracted stock rootfs
assets/firmware/apext0/root/com.tpv.opera/ stock font and launcher icons
```

Use the toolkit's firmware extraction guide for your own package. See
[dev setup](dev-setup.md) for the exact paths.

## 3. Build

Prerequisites on the workstation:

- Python 3.9+
- Go 1.22+ to build the FreeTitan daemon
- Node 20+ with npm to build the web apps
- `mksquashfs`, `mkfs.ext4`, `gzip`
- Optional: `arm-linux-gnueabihf-gcc` for the NAM browser fallback

```sh
python3 tools/build_custom_rootfs.py --check
python3 tools/build_custom_rootfs.py
python3 tools/build_usb_deploy.py
```

The build outputs `dist/custom-rootfs/` and
`dist/freetitan-usb/freetitan-deploy/`. The build runs `npm ci` and
`npm run build` for a web app when its `dist/` directory is missing. Use
`--skip-server` for the static fallback, `--server-binary` for a prebuilt ARM
binary, `--skip-ui` to omit the web apps, or `--tv-ui <path>` to build a
different home source. See [Dev setup](dev-setup.md) for all options.

## 4. Install from USB

Copy `dist/freetitan-usb/freetitan-deploy/` to the root of a FAT32 USB stick.
On the TV root shell:

```sh
mkdir -p /tmp/usb
mount -t vfat /dev/sda1 /tmp/usb
sh /tmp/usb/freetitan-deploy/install.sh
reboot -f
```

The installer verifies SHA-256, writes the images atomically, backs up the
current `customer_env.sh`, keeps the previous writable data as
`data.img.bak-*`, and appends the boot hook.

## 5. Verify

After the reboot:

```sh
# Interactive shell (exit when you are done):
chroot /tmp/freetitan-root /bin/sh

# Run these from the stock shell, not inside the chroot:
chroot /tmp/freetitan-root /bin/sh /etc/freetitan/freetitan-init check
cat /mtd_rwarea/apdat/freetitan-dashboard-url
```

`check` reports `listener: listening` and `server: present`. Open
`http://<TV_IP>:8088/` for the home, `/setup/` for the wizard, `/remote/` for
the phone remote, and `/admin/` for pairing and deep controls. To change the
look or edit the source, read [Customise FreeTitan](customize.md).

The setup wizard sets the name, colour, dock apps, sound, MQTT broker, access
code, privacy, and Home screen. It can install the Home hook and restart the
TV. Apple Home uses the code shown on the last step. To install the hook from a
workstation instead:

```sh
python3 tools/install_home_hook.py --host <TV_IP> --install
```

Cold boot after the install. Press Home twice to open the built-in default
FreeTitan Home. Use Settings to restore the stock Home.

## 6. Keep a way back

- Kill switch: `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold boot.
- Hook backup: `/mtd_rwarea/apdat/customer_env.sh.bak-before-custom-rootfs-*`.
- Remove the images: delete `/swdl/freetitan/rootfs.sqsh` and `data.img`.
- The toolkit's USB autoroot stick remains the first-class recovery path.

See [recovery](recovery.md) for the full procedure.
