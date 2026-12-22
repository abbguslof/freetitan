# Recovery

FreeTitan runs as a chroot. The stock UI, the toolkit's root shell, and the USB
autoroot stick start before the FreeTitan hook, so a bad image does not remove
the recovery path.

## Disable FreeTitan for the next boot

```sh
touch /mtd_rwarea/apdat/no_custom_rootfs
```

Cold boot. The stock UI returns and the custom root is not mounted. Remove the
file when you want FreeTitan back.

## Restore the boot hook

The installer backs up `customer_env.sh` before editing it:

```sh
ls -l /mtd_rwarea/apdat/customer_env.sh.bak-before-custom-rootfs-*
cp /mtd_rwarea/apdat/customer_env.sh.bak-before-custom-rootfs-<ts> \
   /mtd_rwarea/apdat/customer_env.sh
```

Cold boot.

## Remove the images

```sh
rm -f /swdl/freetitan/rootfs.sqsh /swdl/freetitan/data.img
```

Cold boot. The hook finds no image and does nothing.

## Reset the built-in Home

Press Home twice on the TV remote, or choose **Go to default Home** in TV
Settings or the phone remote, to load the built-in default Home once without
changing settings. To reset the Home defaults and disable a custom UI, choose
**Reset default Home** and confirm the warning. Both TV Settings and the phone
remote call `POST /api/home/reset`, restore the default Home appearance and
dock order, and move `/swdl/freetitan/custom-ui/` to
`custom-ui.removed-<timestamp>`.

If neither page is reachable, run this from a workstation:

```sh
python3 tools/deploy_custom_ui.py --host <TV_IP> --remove
```

Reload Home. The built-in Home returns at `/` and `/launcher`.

## Remove the Home hook

```sh
python3 tools/install_home_hook.py --host <TV_IP> --remove
```

The tool moves `/swdl/UI` to `/swdl/UI.off-*` and removes the staging
directory. Cold boot, then delete `/swdl/UI.off-*`.

## Return to stock root

Root persistence and the USB root path belong to the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
Use its
[restore to stock](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/restore-to-stock.md)
guide for the root hook, NVM, and the USB path.

## Last resort

- Toolkit USB autoroot stick.
- A full eMMC backup and the toolkit's recovery gate before any boot-area work.
- Do not flash a modified rootfs or `init=` without a proven recovery path.
