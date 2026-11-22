# Troubleshooting

Start with the root shell. If it does not answer, use the USB autoroot stick
from [philips-titanos-tools](https://github.com/abbguslof/philips-titanos-tools)
and read [recovery](recovery.md).

## The stock UI is black or Home is blank

The Home hook replaces the native PHI page. A copy with a broken loader or a
missing page breaks Home.

```sh
python3 tools/install_home_hook.py --host <TV_IP> --remove
```

The remove command moves `/swdl/UI` to `/swdl/UI.off-*` so the vendor stops
mounting it. Unplug the TV from AC for 10 seconds, then delete `/swdl/UI.off-*`.
If that is not possible, create the kill switch and cold boot:

```sh
touch /mtd_rwarea/apdat/no_custom_rootfs
```

The custom rootfs stays off until you remove the file.

## `freetitan-init check` says `listener: not-running`

Check the server log and the seeded files:

```sh
chroot /tmp/freetitan-root /bin/sh
cat /var/log/freetitan/server.log
ls -l /etc/freetitan/bin/freetitan-server /etc/freetitan/dashboard/index.html
/etc/freetitan/freetitan-init start
```

If the server is missing, the init starts BusyBox httpd and serves the static
page without the API. Rebuild with Go 1.22+ or pass a prebuilt ARM binary.

## The server runs but pairing or controls fail

Open `http://<TV_IP>:8088/admin/`, Server tab. Pair with the JointSpace app
secret; FreeTitan does not ship it. Check that the TV is reachable from the
workstation and that port 8088 is open in the TV firewall.

## The data image is full

The default 64 MiB image holds the dashboard, its stock font and icons, and the
server. Rebuild with a larger image after backing up the old one:

```sh
python3 tools/build_custom_rootfs.py --data-size 128M
```

Both installers keep the previous data as `data.img.bak-*`. Pass `--keep-data`
to the network deploy to skip the data push entirely.

## The hook edit fails with `HOOK_MARKERS_UNBALANCED`

A previous edit left a `BEGIN` without an `END`. Do not let the installer
truncate the file. Restore the newest backup and retry:

```sh
ls -l /mtd_rwarea/apdat/customer_env.sh.bak-*
cp /mtd_rwarea/apdat/customer_env.sh.bak-before-custom-rootfs-<ts> \
   /mtd_rwarea/apdat/customer_env.sh
```

## The build refuses to overwrite a directory

`--force` refuses the filesystem root, the repository, the current directory,
the home directory, and their ancestors. Point `--out` at a dedicated
directory such as `dist/custom-rootfs`.

## The network deploy cannot connect

Use USB for the rootfs. The network path needs the TV root shell on `:2323`,
`/mtd_rwarea/apdat/busybox`, and a `--host` or `FREETITAN_TV_HOST` value. The
push listener only accepts the resolved TV address.
