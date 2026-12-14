<p align="center">
  <img src="design/home.png" alt="FreeTitan home: a full-screen scene with the clock, weather, app logos, input row, and a remote-first dock" width="100%">
</p>

<h1 align="center">FreeTitan</h1>

<p align="center"><strong>Your TV, without the ad feed. A local home, a phone remote, and Apple Home for a rooted Philips Titan OS TV.</strong></p>

<p align="center">
  <a href="https://github.com/abbguslof/freetitan/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/abbguslof/freetitan/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-yellow.svg"></a>
  <a href="docs/server.md"><img alt="Server: FreeTitan" src="https://img.shields.io/badge/server-FreeTitan-3a7d44.svg"></a>
</p>

> [!WARNING]
> **Root is required.** FreeTitan starts after the
> [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
> unlocks your TV. Keep the USB stick. It restores the stock TV.

FreeTitan replaces the parts of the TV you see and touch. The tuner, HDMI,
picture, sound, Ambilight, DRM, and hardware decoder keep working. You get a
calm local home, a real keyboard on every phone, Apple Home, and a TV that
replaces the cloud home and stops sending telemetry and ad requests.

## What you get

| Benefit | What it means |
| :--- | :--- |
| **A home you own** | The TV opens on your scene, your clock and date, your weather, your apps, and your inputs. No cloud feed, no sponsored rows. |
| **Your phone is the remote** | Open `/remote/` on iPhone, Android, or a laptop. D-pad, volume, power, apps, and a keyboard that types into any focused field on the TV. |
| **Your pictures** | Upload your own backgrounds and show one, shuffle them, or rotate them every 15 seconds to a day. |
| **Apple Home** | Add the TV in the Home app. Power, volume, mute, TV, and HDMI inputs. |
| **Your apps in one place** | Netflix, YouTube, Prime Video, Disney+, Jellyfin, Plex, Stremio, and Home Assistant, with the TV's own app logos. |
| **A calm setup** | A short first-run wizard sets the name, colour, apps, sound, access code, privacy, and Home screen. |

| | |
| :---: | :---: |
| ![Home](design/home.png) | ![First-run setup](design/setup.png) |
| ![Phone remote](design/remote.png) | ![Settings and Apple Home](design/settings.png) |

## Private, secure, fast, debloated

- **Private.** The home runs on the TV. FreeTitan sends no usage data to a
  FreeTitan service. Your streaming logins stay with the apps. The first run
  blocks TitanOS telemetry, ACR, and the known ad-bidding hosts by default;
  `app.titanos.tv` stays reachable so stock NetTV sign-up and Wi-Fi setup keep
  working, and the Home hook keeps the cloud home off screen. The home's only
  third-party call is the optional weather badge, and it is off until you set a
  location. The phone remote looks up a city name at Open-Meteo when you ask it
  to; the TV only receives the coordinates.
- **Secure.** The wizard sets an access code. The TV keeps a same-site session,
  and the phone enters the code once. The API refuses cross-origin writes, and
  the firewall opens only the home and Apple Home ports.
- **Fast.** The home loads from the TV, not the cloud. The daemon is one 9 MB
  binary capped at 48 MiB, and the image is about 24 MB.
- **Debloated.** FreeTitan replaces the cloud home with a local screen. The
  vendor apps, tuner, DRM, and picture pipeline stay.

## What it is not

- A jailbreak or root path. The toolkit owns that.
- A DRM bypass. Netflix and other certified apps keep their stock path.
- A replacement for the TV hardware. The panel, tuner, and decoder stay.
- Tested on every model. The lab unit is a `55PUS8000/12`.
- A full Unicode keyboard. The uinput keyboard types ASCII; accented
  characters and emoji use the TV's own keyboard.
- A weather service of its own. The optional badge reads Open-Meteo with the
  location you enter, and nothing else leaves the TV for it.

## Requirements

- A rooted Philips Titan OS TV. The lab unit is `55PUS8000/12`
  (`TPA256E` / `TPN256E`).
- The toolkit's static BusyBox at `/mtd_rwarea/apdat/busybox`.
- A computer for the first install with Python 3.9+, Go 1.22+, Node 20+ with
  npm, `mksquashfs`, `mkfs.ext4`, and `gzip`. `mise.toml` pins Go 1.22.
- The matching stock firmware and app assets, extracted locally. FreeTitan does
  not ship vendor firmware. The build reads the four stock app logos from the
  TV's offline-launcher assets; without them the tiles use letters.

## Install

1. **Unlock the TV.** Follow the toolkit's
   [USB autoroot](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/usb-autoroot.md)
   and
   [persistent root](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/persistent-root.md).
   Keep the USB stick.
2. **Build FreeTitan on the computer.**

   ```sh
   python3 tools/build_custom_rootfs.py --check
   python3 tools/build_custom_rootfs.py
   python3 tools/build_usb_deploy.py
   ```

3. **Install from the USB stick.** Copy `dist/freetitan-usb/freetitan-deploy/`
   to a FAT32 stick. On the TV root shell:

   ```sh
   sh /tmp/usb/freetitan-deploy/install.sh
   reboot -f
   ```

4. **Open the wizard.** `http://<TV_IP>:8088/setup/` on the TV or a phone.
5. **Follow the wizard.** Choose the name, colour, apps, sound, access code,
   privacy, and Home screen. The TV restarts with FreeTitan as Home.
6. **Use it.**
   - Home: `http://<TV_IP>:8088/`
   - Phone remote: `http://<TV_IP>:8088/remote/`. Enter the access code once.
   - Apple Home: use the code in Settings.
   - Pairing, MQTT, and Home Assistant: `/admin/`.

The detailed guide is in [Install](docs/guides/install.md).

## Undo

- **Keep telemetry and ads.** Turn the privacy toggle off in Settings.
- **Restore the stock Home.** Settings, Home screen, Restore stock Home, then
  restart.
- **Disable FreeTitan.** `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold
  boot. The stock UI and root shell remain.
- **Return to stock.** Use the toolkit's
  [restore guide](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/restore-to-stock.md).

## Status

The replacement mainboard is installed, set up, persistently rooted, and has
FreeTitan 0.4.0 running on `TPN256E_V056.002.236.191`; its read-only backup is
verified and the boot chain is stock. The original board is in the XBoot loop
after a toolkit A/B test. Before that failure, the unit ran the custom rootfs,
data image, persistence, and boot hook. Host tests cover the home, wizard,
remote, access code, Home install, HomeKit bridge, integrations, backgrounds,
telemetry block rules, keyboard injection selection, and server APIs. On the
replacement board the custom rootfs, read-write data image, server listener,
telemetry block rules, and HTTP APIs are verified. First-run onboarding and
Home hook install are done. The FreeTitan launcher rendered in the TV's
browser, and its `ready` and `alive` heartbeat now keeps `phi-hook.js` from
bouncing back to TitanOS. Confirm the overlay on the TV, then check Wi-Fi setup,
HomeKit pairing, and web launch. See the [roadmap](docs/roadmap.md) for the
local-first direction and the work after this fix.

FreeTitan has not tested other models. A shared chassis name does not guarantee
the same partition layout, policy, or signatures. See
[Compatibility](docs/COMPATIBILITY.md).

## Documentation

- [Install](docs/guides/install.md)
- [FreeTitan server](docs/server.md)
- [Architecture](docs/architecture.md)
- [Custom rootfs](docs/custom-rootfs.md)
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
contract, access code, Home install, integrations, path safety, and the TV
shell client. Hardware steps live in [State](docs/STATE.md); the host tests do
not emulate the TV.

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
The first-run wizard sets an access code. Set a stronger code in Settings if the
LAN is not trusted, and do not port-forward the server. See
[SECURITY.md](SECURITY.md).

## License

MIT. Cactarium, Glasshouse, and brutella/hap keep their own licences. Vendor
firmware stays out of this repository.
