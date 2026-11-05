# Recovery

The USB autoroot stick is the first-class recovery path. Keep it inserted only
when you are testing; remove it and cold boot for the ephemeral path.

## 0. Custom rootfs

The custom rootfs runs in a chroot. The stock UI and the root shell start
before the hook, so a broken layer does not remove the recovery path.

```sh
# disable the layer for the next boot
touch /mtd_rwarea/apdat/no_custom_rootfs

# or restore a known-good hook
cp /mtd_rwarea/apdat/customer_env.sh.bak-before-clean-hook-<ts> \
   /mtd_rwarea/apdat/customer_env.sh
```

Cold boot after either change. To remove the images, delete
`/swdl/freetitan/rootfs.sqsh` and `/swdl/freetitan/data.img` and cold boot. The
full design is in [research/10](../research/10-custom-rootfs.md).

## 1. Regain root

```bash
cd /path/to/philips-titanos-tools
sudo ./tools/autoroot_usb.py --device /dev/sdX --host <TV_IP>
```

Cold boot, wait ~45 s, then:

```bash
nc <TV_IP> 2323
id
```

## 2. Remove the persistent hook

```sh
sed -i '/root_boot.sh/d' /mtd_rwarea/apdat/customer_env.sh
rm -f /mtd_rwarea/apdat/root_boot.sh /mtd_rwarea/apdat/busybox \
      /mtd_rwarea/apdat/root_boot.log /mtd_rwarea/apdat/root_boot.ready \
      /mtd_rwarea/apdat/root_boot.ready.failed
```

## 3. Roll back a UI experiment

```sh
# remove the bind-mount line you added
sed -i '/nvt.app.ini.poc/d' /mtd_rwarea/apdat/customer_env.sh

# restore the native UI symlink
rm -f /mtd_apdat/ui/page
ln -s /mtd_apexe/board/mframework/webui/PHI/page /mtd_apdat/ui/page

# remove a staged /swdl page
rm -rf /swdl/UI/page.poc
```

Cold boot. If the UI is still broken, boot with the USB stick and repeat.

## 4. Last resort

- SAM `Download from USB` with your pristine NVM/EDID.
- `Dealer Options -> Set Virgin Mode` for a factory data reset.
- Do not flash a modified rootfs or `init=` without a proven unbind path.
