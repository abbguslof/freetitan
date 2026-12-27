# FAQ

## Is FreeTitan ready for daily use?

Not yet. FreeTitan is an experimental work in progress, and most features are
early. Parts may not work or may change without notice. Keep the toolkit's USB
stick and a recovery path, and treat the repo as a preview. Custom app support
and correct banner artwork are still being worked on.

## Why do the app tiles use simple text banners?

The banner icons in `ui/tv/public/icons/banner/` are placeholders: app names set
in Outfit on each app's accent colour. They are not official logos. Correct
artwork and a custom app flow are in progress, and you can point any catalog
entry at your own `icon` path or URL today.

## Is FreeTitan a jailbreak or root tool?

No. The [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
roots the TV and keeps root across reboots. FreeTitan starts from that root
shell and runs a custom userspace layer on the stock kernel. Send root-path
reports to the toolkit.

## Which TVs does FreeTitan support?

The lab unit is a `55PUS8000/12` (`TPA256E` / `TPN256E`) running
`TPN256E_V056.002.236.191`. Other models are untested. A shared chassis name
does not guarantee the same partition layout, SELinux policy, or boot hooks.
See [Compatibility](../COMPATIBILITY.md).

## Will it break the tuner, HDMI, DRM, or Ambilight?

FreeTitan leaves the stock kernel, drivers, boot chain, certified DRM path,
and media pipeline in place. The tuner, HDMI inputs, picture, sound, and
Ambilight keep using the TV's own stack. Certified apps such as Netflix keep
their stock playback path.

## Does FreeTitan send data anywhere?

The home and server run on the TV. FreeTitan has no cloud service of its own.
The optional weather badge sends your chosen coordinates to Open-Meteo when the
badge refreshes. The phone remote sends a city name to Open-Meteo's geocoder
when you search it. The server talks to the public Titan OS catalog when you set
a market, model, and firmware. Home Assistant, Jellyfin, Plex, Stremio, and
your MQTT broker are reached only if you configure them.

## Does it block the cloud home and ads?

The first run blocks Titan OS telemetry, ACR, and the known ad-bidding hosts.
It keeps `app.titanos.tv` reachable so stock NetTV sign-up and Wi-Fi setup keep
working. The Home hook keeps the cloud home off screen. You can turn the block
off in Settings if you need the stock keyboard or sign-up. See
[SECURITY.md](https://github.com/abbguslof/freetitan/blob/main/SECURITY.md).

## Does it work with Home Assistant or other smart homes?

Yes. FreeTitan has a HomeKit bridge for Apple Home and an MQTT bridge for Home
Assistant and other MQTT platforms. Enter your broker in the setup wizard, the
phone remote under **Home Assistant & MQTT**, or `/admin/`. Home Assistant
discovers the TV automatically. openHAB, Homey, Node-RED, ioBroker, and custom
scripts can use the state and command topics directly. See
[Smart home integrations](smart-home.md).

Matter, Alexa, and Google Home are not built in. You can bridge entities
through Home Assistant when you need those ecosystems.

## Does it block TV firmware updates?

FreeTitan does not modify the update path. Read the toolkit's research notes
before you install a firmware update; update packages can change the boot
hooks, SELinux policy, or browser behaviour the root and Home paths rely on.

## How do I customise the home screen?

Open **Settings** on the TV home or `/remote/` on a phone to change the accent
colour, clock, backgrounds, connections, weather, privacy block, and Home
hook. For source edits and catalog entries, read
[Customise FreeTitan](customize.md). For a completely different launcher page,
put HTML, CSS, and JavaScript in `/swdl/freetitan/custom-ui/` and read
[Full custom UI](custom-ui.md).

## How do I reset the Home to default?

Press Home twice on the TV remote, or choose **Go to default Home** in Settings
or the phone remote, to open the built-in default Home once without resetting
settings. To reset the defaults and disable a custom UI, choose **Reset default
Home** and confirm the warning. This restores the default accent colour, clock
format, dock order, built-in wallpaper, and weather location. It keeps your TV
name, network name, audio preference, privacy block, integrations, access
code, and HomeKit settings. If you installed a custom UI, the server moves
`/swdl/freetitan/custom-ui/` to a backup folder and serves the built Home
again. From a workstation, `python3 tools/deploy_custom_ui.py --host <TV_IP>
--remove` also restores the built Home.

## Can I share my setup or theme?

Yes. Post screenshots, CSS, catalog entries, and a sanitised profile JSON in
[Discussions](https://github.com/abbguslof/freetitan/discussions). Use the
format in [Share your setup](share.md). Never post `server.json`, access codes,
pairing data, or device identifiers.

## Do I need a phone to use FreeTitan?

No. The home works with the TV remote, and the TV's own browser renders the
page. The phone remote adds a keyboard and easier setup. Apple Home,
Home Assistant, and the web integrations are optional.

## What is the difference between FreeTitan and `titan-shell`?

The toolkit's `titan-shell` and WPE recipes are building blocks for a custom
web launcher running in a separate WPE WebKit runtime. FreeTitan is a
ready-made product layer: it uses the stock browser and a Home hook, ships a
local home, setup wizard, phone remote, server, and Apple Home bridge, and
keeps the same root and recovery path. You can also fork FreeTitan's home or
replace its UI.

## Can I add more apps?

Yes. Edit `/etc/freetitan/catalog.json` inside the chroot or the seed in
`rootfs-overlay/etc/freetitan/catalog.json`. Each entry can name a native
Titan OS app, a web URL, or an action. A native entry can also carry a `web`
fallback URL that the server opens through the NAM browser helper when the
native launch fails. See [Customise FreeTitan](customize.md) and the
[configuration reference](../reference/configuration.md).

## Where do the banner recommendations come from?

They come from the local `featured` list in the catalog, not from the
streaming app or a cloud service. FreeTitan cycles through the configured
titles while an app is focused. Edit the catalog to change them.

## Why does the first run ask for an access code?

The server listens on the LAN and can control the TV. The wizard sets a code,
the TV keeps a same-site session, and a phone enters the code once. The API
refuses cross-origin writes, and the init opens only ports `8088` and `51826`.
Set a stronger code if your LAN is not trusted, and do not port-forward the
server.

## How do I undo an install or a change?

- Restore the stock Home from TV Settings, **Home screen**, **Restore stock
  Home**, then restart.
- Disable the custom rootfs with `touch /mtd_rwarea/apdat/no_custom_rootfs`
  and a cold boot.
- Return root and persistence to stock with the toolkit's
  [restore guide](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/restore-to-stock.md).
- See [Recovery](recovery.md) for the full procedure.

## Where are the logs?

Inside the chroot:

- `/var/log/freetitan/server.log`
- `/var/log/freetitan/boot.log`

Run `chroot /tmp/freetitan-root /bin/sh /etc/freetitan/freetitan-init check`
from the stock root shell to see the server, listener, Home hook, and NAM
helper state. See [Troubleshooting](troubleshooting.md).

## Why is port 8088 used instead of 8080?

Another TV service holds port `8080` on the tested firmware. The server uses
`8088` so it can bind on all interfaces.

## Which browser does Home use?

The TV's stock browser. The Home hook loads the local page in an iframe inside
the native PHI page and forwards remote keys. The hook expects the dashboard to
send `ready` and an `alive` message every 2 seconds; FreeTitan's home does.
