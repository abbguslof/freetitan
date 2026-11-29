<p align="center">
  <img src="design/home.png" alt="FreeTitan home: a full-screen scene with a clock, app row, input row, and dock" width="100%">
</p>

<h1 align="center">FreeTitan</h1>

<p align="center"><strong>A local home, remote, and HomeKit bridge for rooted Philips Titan OS TVs.</strong></p>

<p align="center">
  <a href="https://github.com/abbguslof/freetitan/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/abbguslof/freetitan/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-yellow.svg"></a>
  <a href="docs/COMPATIBILITY.md"><img alt="Lab unit: 55PUS8000/12, TPN256E" src="https://img.shields.io/badge/lab%20unit-55PUS8000%2F12%20%C2%B7%20TPN256E-orange.svg"></a>
  <a href="docs/server.md"><img alt="Server: FreeTitan" src="https://img.shields.io/badge/server-FreeTitan-3a7d44.svg"></a>
</p>

> [!WARNING]
> **FreeTitan does not root your TV.** It starts after the
> [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
> gives you a root shell and persistent root. Keep the USB autoroot stick. It
> is the recovery path.

FreeTitan keeps the stock tuner, HDMI, picture, audio, Ambilight, DRM, and
Novatek VPU. It adds a chroot with a writable data image, a first-party server,
a new home, a phone remote, and a HomeKit bridge.

The server in `daemon/` began as a fork of
[Cactarium](https://github.com/PedramTeymoori/cactarium) by Pedram Teymoori,
which draws on [Glasshouse](https://github.com/rorygallagher2024/glasshouse) by
Rory Gallagher. FreeTitan owns the fork. Both MIT notices travel with the
daemon.

## Why FreeTitan

Your TV has a panel, a tuner, and a certified media stack. FreeTitan leaves
those alone and replaces the parts you touch: the home screen, the remote, the
settings, and the integrations.

You get a local home that reads live TV state, a remote that runs on any phone,
a HomeKit Television, and tiles for Jellyfin, Plex, Stremio, and Home Assistant.
The stock UI stays one key away, and the USB recovery stick still works.

## Start here

| I want to... | Go to |
| :--- | :--- |
| Root the TV first | [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools) |
| Install FreeTitan | [Install](docs/guides/install.md) |
| Understand the custom rootfs | [Custom rootfs](docs/custom-rootfs.md) |
| Check my model | [Compatibility](docs/COMPATIBILITY.md) |
| Pair the dashboard and Home Assistant | [FreeTitan server](docs/server.md) |
| Undo a change | [Recovery](docs/guides/recovery.md) |
| Fix a broken page or server | [Troubleshooting](docs/guides/troubleshooting.md) |
| Build from source | [Dev setup](docs/guides/dev-setup.md) |
| See the current hardware status | [State](docs/STATE.md) |

## What this is

| This repo is | This repo is not |
| :--- | :--- |
| A local home, remote, and server for a TV you rooted. | A jailbreak, exploit, or root path. The toolkit owns that. |
| A chroot on the stock kernel that keeps the certified media stack. | A modified NFSB image, bootloader, kernel, or eMMC boot-area write. |
| A local server for JointSpace, telemetry, MQTT, Home Assistant, and HomeKit. | A cloud service, ad platform, or vendor firmware mirror. |
| A reversible install with a kill switch and hook backups. | A no-risk modification. Read the recovery guide first. |

## Features

- **New home.** `/` shows a full-screen scene, live clock, app row, input row,
  and a remote-first dock. The app row comes from the catalog and the active
  integrations.
- **Classic Cinema.** The original photo-led Cinema stays at `/cinema.html`.
- **First-run wizard.** `/setup/` sets the name, network name, accent, apps,
  sound, and look. Run it again from Settings.
- **Phone remote.** `/remote/` runs on iPhone, Android, and desktop. D-pad,
  keys, volume, power, app launch, and a keyboard (experimental).
- **HomeKit.** The server advertises a HomeKit Television with power, volume,
  mute, and TV/HDMI inputs. The setup code appears in the wizard and the remote.
- **Integrations.** Jellyfin, Plex, Stremio, and Home Assistant tiles. Add a URL
  from the phone remote.
- **Streaming apps.** Netflix, YouTube, Prime Video, and Disney+ launch by deep
  link through the Home hook.
- **AirPlay and Cast.** The stock receivers stay. Mirror or cast from your
  phone without an app.
- **Home hook.** Home opens FreeTitan. A second Home press opens the stock
  TitanOS home.
- **Writable data.** A 64 MiB ext4 image over `/etc`, `/var`, `/home`, `/root`,
  `/opt`, and `/usr/local`.
- **Reversible install.** A kill switch, hook backups, and the toolkit's USB
  stick.

## Requirements

- A rooted Philips Titan OS TV. The lab unit is `55PUS8000/12`
  (`TPA256E` / `TPN256E`, firmware `TPA256E_V056.002.236.191`).
- The toolkit's static BusyBox at `/mtd_rwarea/apdat/busybox`.
- A workstation with Python 3.9+, Go 1.22+, Node 20+ with npm,
  `mksquashfs`, `mkfs.ext4`, and `gzip`. `mise.toml` pins Go 1.22.
- The matching stock rootfs and app assets, extracted locally. FreeTitan does
  not ship vendor firmware.

## Quick start

1. **Root the TV.** Follow the toolkit's
   [USB autoroot](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/usb-autoroot.md)
   and
   [persistent root](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/persistent-root.md).
2. **Build FreeTitan.**

   ```sh
   python3 tools/build_custom_rootfs.py --check
   python3 tools/build_custom_rootfs.py
   python3 tools/build_usb_deploy.py
   ```

3. **Install from USB.**

   ```sh
   mkdir -p /tmp/usb
   mount -t vfat /dev/sda1 /tmp/usb
   sh /tmp/usb/freetitan-deploy/install.sh
   reboot -f
   ```

4. **Open it.** The new home is at `http://<TV_IP>:8088/`. The classic Cinema
   is at `/cinema.html`, the setup wizard at `/setup/`, the phone remote at
   `/remote/`, and the admin page at `/admin/`.

The full procedure, including the Home hook and verification steps, is in
[Install](docs/guides/install.md).

## How it fits together

```text
rooted TV (toolkit)
  -> customer_env.sh boot hook
     -> /swdl/freetitan/rootfs.sqsh at /tmp/freetitan-root
     -> /swdl/freetitan/data.img at /tmp/freetitan-data
     -> stock labeled /bin /lib /lib32 /sbin /usr binds
     -> seed the home, init, and server into the writable /etc
     -> chroot + freetitan-init
     -> FreeTitan server on :8088
     -> home, classic Cinema, setup, remote, admin, API
     -> HomeKit on :51826
  -> optional Home hook in the native PHI page
stock UI continues
```

Root, SELinux, the boot chain, and the recovery stick stay with the toolkit.
FreeTitan writes only its images under `/swdl/freetitan` and its hook and
backups under `/mtd_rwarea/apdat`.

## Status

The lab unit waits for a replacement mainboard after a toolkit A/B test left it
in the XBoot loop. Before the board failed, the unit ran the custom rootfs,
data image, classic Cinema, persistence, and boot hook. Host tests cover the new
home, setup wizard, phone remote, HomeKit bridge, integrations, and server
APIs. Hardware checks resume when the board returns.

FreeTitan has not tested other models. A shared chassis name does not guarantee
the same partition layout, policy, or signatures. See
[Compatibility](docs/COMPATIBILITY.md) and the toolkit's model table.

## Recovery

```sh
touch /mtd_rwarea/apdat/no_custom_rootfs   # disable FreeTitan, then cold boot
```

The installer backs up `customer_env.sh` before it edits the file. Remove
`/swdl/freetitan/rootfs.sqsh` and `data.img` to drop the images. For root
persistence, NVM, and the USB path, use the toolkit's
[restore to stock](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/restore-to-stock.md)
guide.

## Documentation

- [Install](docs/guides/install.md)
- [Custom rootfs](docs/custom-rootfs.md)
- [Architecture](docs/architecture.md)
- [FreeTitan server](docs/server.md)
- [Compatibility](docs/COMPATIBILITY.md)
- [Recovery](docs/guides/recovery.md)
- [Troubleshooting](docs/guides/troubleshooting.md)
- [Dev setup](docs/guides/dev-setup.md)
- [Titan OS control surfaces](docs/reference/titan-os-control.md)
- [State](docs/STATE.md) and [roadmap](docs/roadmap.md)
- [Documentation index](docs/README.md)

## Tests

```bash
python3 -m unittest discover tests
(cd daemon && go test ./...)
(cd ui/tv && npm ci && npm run typecheck && npm run build)
```

The suite covers the rootfs build, USB bundle, boot hook, web apps, server
contract, integrations, path safety, and the TV shell client. Hardware steps
live in [State](docs/STATE.md); the host tests do not emulate the TV.

## Credits

- [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
  by Gustav Löfqvist: root, persistence, recovery, firmware and hardware
  research, and the static BusyBox.
- [Cactarium](https://github.com/PedramTeymoori/cactarium) by Pedram Teymoori:
  the upstream server that FreeTitan's daemon forked from. The MIT notice
  remains.
- [Glasshouse](https://github.com/rorygallagher2024/glasshouse) by Rory
  Gallagher: the local-server and dashboard design that Cactarium draws on.
- [brutella/hap](https://github.com/brutella/hap) by Matthias Hochgatterer: the
  HomeKit accessory server (Apache-2.0).
- [couch-tv](https://github.com/Seagey/couch-tv) by Joshua Seage: the scene-led
  home and glass-clock direction behind the idle screen.
- [CleanYourTV](https://github.com/gathin23/cleanyourtv) by Gathin: the drifting
  clock that spares OLED panels.
- [daCream87/uc-philips-titanos](https://github.com/daCream87/uc-philips-titanos)
  and
  [bedirhanyildirim/philips-titan-os-55pml9019-remote](https://github.com/bedirhanyildirim/philips-titan-os-55pml9019-remote):
  reported Titan OS control surfaces and firmware limits.

See [CREDITS.md](CREDITS.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Security

FreeTitan runs as root on the TV, serves the LAN, and changes the boot hook.
The server has no access token by default. Set one in
`/var/lib/freetitan/server.json` before you expose it beyond a trusted network.
Do not port-forward it. See [SECURITY.md](SECURITY.md).

## License

MIT. Cactarium, Glasshouse, and brutella/hap keep their own licences. Vendor
firmware stays out of this repository.
