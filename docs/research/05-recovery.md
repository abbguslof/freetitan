# Recovery

Status: **VERIFIED** in the public repo.

## Tier 1: Ephemeral root

The USB autoroot stick gives a root shell on `:2323` from a cold boot. Remove the
stick and cold boot to restore.

```bash
sudo ./tools/autoroot_usb.py --device /dev/sdX --host <TV_IP>
```

## Tier 2: Persistent hook

The hook is `/mtd_rwarea/apdat/customer_env.sh` plus
`/mtd_rwarea/apdat/root_boot.sh`. Remove the hook line and reboot:

```sh
sed -i '/root_boot.sh/d' /mtd_rwarea/apdat/customer_env.sh
rm -f /mtd_rwarea/apdat/root_boot.sh /mtd_rwarea/apdat/busybox \
      /mtd_rwarea/apdat/root_boot.log /mtd_rwarea/apdat/root_boot.ready \
      /mtd_rwarea/apdat/root_boot.ready.failed
```

## Tier 3: `/swdl` / UI experiment

Before any `/swdl` or UI-page change:

```sh
# on the TV
cp -a /swdl /mtd_rwarea/apdat/swdl-backup-$(date +%s) 2>/dev/null || true
ls -l /mtd_apdat/ui
readlink -f /mtd_apdat/ui/page
```

To restore a UI symlink:

```sh
rm -f /mtd_apdat/ui/page
ln -s /mtd_apexe/board/mframework/webui/PHI/page /mtd_apdat/ui/page
```

To restore `nvt.app.ini` from a bind-mount experiment, remove the bind-mount
line from `customer_env.sh` and cold boot.

## Tier 4: SAM NVM/EDID

Use the public repo's SAM guide and your own pristine backup. Do not flash a
modified rootfs or `init=`.

## Rule

If a change can break the UI before the recovery shell starts, do not deploy it
without a cold-boot/USB path. Capture evidence before and after every change.
