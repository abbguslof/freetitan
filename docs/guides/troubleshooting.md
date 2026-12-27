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

## Home shows my old customisation after a rebuild

The boot hook replaces the dashboard copy only when `dashboard.version`
changes. A new build writes a fresh version with the build timestamp. If the
TV still shows an old page, check the seed step in
`/var/log/freetitan/boot.log`, confirm `/etc/freetitan/dashboard/index.html`
matches the image, and cold boot after the deploy.

## A custom UI broke Home or the remote

Press Home twice on the TV remote to load the built-in default Home once. To
reset the Home preferences and move the custom UI aside, open `/remote/`, expand
**Default Home**, choose **Reset default Home**, and confirm. The server moves
`/swdl/freetitan/custom-ui/` to `custom-ui.removed-<timestamp>`. If the custom
UI also overrides `/remote/`, run this from a workstation:

```sh
python3 tools/deploy_custom_ui.py --host <TV_IP> --remove
```

Reload Home. See [Full custom UI](custom-ui.md).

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

## Wi-Fi setup spins on "signing up" or the TV shows `DP_201`

`libnettvp` uses `app.titanos.tv` for NetTV sign-on. Blocking the whole
`titanos.tv` suffix breaks sign-on and leaves the stock launcher on the offline
error. Current builds block only telemetry, ACR, and ad hosts and remove the old
suffix rules on server start; the Home hook hides the cloud home. Restart the
server after upgrading, and check that `app.titanos.tv` resolves on the TV.

## Home shows FreeTitan briefly then returns to Titan OS

`phi-hook.js` expects the launcher iframe to send `ready` and an `alive`
message every 2 seconds. The FreeTitan dashboard now sends both. Rebuild the UI
with `sh tools/build_ui.sh` and deploy the updated rootfs. Check the browser
console if the overlay still drops; a missing heartbeat makes the hook fall
back after 3.5 seconds.

## Setup buttons do nothing with the TV remote

The setup wizard binds the remote's arrow keys, Enter/OK, and Back to the
focused button and checkbox. Rebuild the UI with `sh tools/build_ui.sh` and deploy
the updated rootfs. The TV server trusts loopback API requests, so finishing
setup on a phone leaves the TV Home iframe signed in; return to the TV Home
screen once after restarting.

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

## JointSpace stops answering

Some Titan OS firmware wedges the JointSpace HTTPS server under bursts of
requests or large list dumps. It can also answer 404 to every path while MQTT
and DIAL keep working. The reported recovery is a power cut; remote power and
Wake-on-LAN did not restore it.

FreeTitan does not poll JointSpace for routine state. If you are adding a
polling loop, space calls out and reuse the Digest challenge. See
[Titan OS control surfaces](../reference/titan-os-control.md).

## Ambilight Off does nothing

On some firmware, `POST /6/ambilight/power {"power":"Off"}` and
`styleName: "OFF"` return success but leave the lights on. Set the settings
tree instead: menu node 300 to child 310. The payload and node map are in the
[Titan OS control reference](../reference/titan-os-control.md).

## A shared profile is rejected

`POST /api/settings` returns a 400 error when a field is invalid. Check the
colour is `#rrggbb`, the time and date formats are from the allowed lists, the
app ids exist in `/api/catalog`, and the interval is one of 15, 30, 60, 180,
300, 1800, or 86400. See
[Configuration reference](../reference/configuration.md) and
[Share your setup](share.md).

## App launch or input switching fails

Titan OS may block `/6/applications`, `/6/apps`, `/6/sources`, and
`/6/favoritelist` with 403, and `/6/activities/launch` with 405. Keep the
native handoff or the PHI bridge. A reported fallback is Titan OS MQTT on 8883
and a Sources-drawer macro; FreeTitan does not ship that client.
