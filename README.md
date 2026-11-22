<p align="center">
  <img src="design/variants/screenshots/cinema-home.png" alt="FreeTitan Cinema home: a photo-led dashboard with a title, dock, clock, and remote focus" width="100%">
</p>

<h1 align="center">FreeTitan</h1>

<p align="center"><strong>A local userspace, dashboard, and Home Assistant bridge for rooted Philips Titan OS TVs.</strong></p>

<p align="center">
  <a href="https://github.com/abbguslof/freetitan/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/abbguslof/freetitan/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-yellow.svg"></a>
  <a href="docs/COMPATIBILITY.md"><img alt="Tested on 55PUS8000/12, TPN256E" src="https://img.shields.io/badge/tested%20on-55PUS8000%2F12%20%C2%B7%20TPN256E-orange.svg"></a>
  <a href="docs/cactarium-integration.md"><img alt="Cactarium server" src="https://img.shields.io/badge/server-Cactarium-3a7d44.svg"></a>
</p>

> [!WARNING]
> **FreeTitan does not root your TV.** It starts from a TV that is already
> rooted. Follow the
> [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
> to get a root shell and persistent root, then come back here. Keep the USB
> autoroot stick: it is the recovery path.

FreeTitan keeps the stock panel, tuner, HDMI, picture and audio pipeline,
Ambilight, the certified DRM path (Widevine or Nagra, by model), and the
Novatek VPU. It adds a custom rootfs in a chroot, a
writable data image, a local server, and the Cinema dashboard.

The local server is [Cactarium](https://github.com/PedramTeymoori/cactarium),
which is modelled on [Glasshouse](https://github.com/rorygallagher2024/glasshouse).
FreeTitan vendors the server engine under `third_party/cactarium/` and keeps
the upstream MIT notices.

## Start here

| I want to... | Go to |
| :--- | :--- |
| Root the TV first | [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools) |
| Install FreeTitan | [Install](docs/guides/install.md) |
| Understand the custom rootfs | [Custom rootfs](docs/custom-rootfs.md) |
| Check my model | [Compatibility](docs/COMPATIBILITY.md) |
| Pair the dashboard and Home Assistant | [Cactarium integration](docs/cactarium-integration.md) |
| Undo a change | [Recovery](docs/guides/recovery.md) |
| Fix a broken page or server | [Troubleshooting](docs/guides/troubleshooting.md) |
| Build from source | [Dev setup](docs/guides/dev-setup.md) |
| See the current hardware status | [State](docs/STATE.md) |

## What this is

| This repo is | This repo is not |
| :--- | :--- |
| A local userspace and dashboard for a TV you already rooted. | A jailbreak, exploit, or root path. The toolkit owns that. |
| A chroot on the stock kernel that keeps the certified media stack. | A modified NFSB image, bootloader, kernel, or eMMC boot-area write. |
| A local server for JointSpace, telemetry, MQTT, and Home Assistant. | A cloud service, ad platform, or vendor firmware mirror. |
| A reversible install with a kill switch and hook backups. | A no-risk modification. Read the recovery guide first. |

## Features

- **Full custom rootfs.** Stock userland plus the FreeTitan overlay, packed as
  SquashFS with a writable ext4 data image over `/etc`, `/var`, `/home`,
  `/root`, `/opt`, and `/usr/local`.
- **Cinema home.** A photo-led dashboard with a remote-first dock, app grid,
  input panel, Ambilight sheet, and 50 generated scenes.
- **[Cactarium](https://github.com/PedramTeymoori/cactarium) server.** One static
  Go binary for JointSpace control, pairing, telemetry, MQTT/Home Assistant,
  the PHI bridge, and the `/admin/` setup page.
- **Optional Home hook.** Home opens Cinema; Home twice opens the stock TitanOS
  home.
- **USB and network deploy.** SHA-256 verification, atomic image writes,
  resumable transfer, and preservation of the previous data image.
- **Recovery first.** Kill switch, hook backups, and the toolkit's USB stick.

## Requirements

- A rooted Philips Titan OS TV. The tested lab unit is `55PUS8000/12`
  (`TPA256E` / `TPN256E`, firmware `TPA256E_V056.002.236.191`).
- The toolkit's static BusyBox at `/mtd_rwarea/apdat/busybox`.
- A workstation with Python 3.9+, Go 1.22+, `mksquashfs`, `mkfs.ext4`, and
  `gzip`.
- The matching stock rootfs and app assets, extracted locally. FreeTitan does
  not redistribute vendor firmware.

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
   # copy dist/freetitan-usb/freetitan-deploy/ to a FAT32 stick
   mkdir -p /tmp/usb
   mount -t vfat /dev/sda1 /tmp/usb
   sh /tmp/usb/freetitan-deploy/install.sh
   reboot -f
   ```

4. **Open it.** Cinema is at `http://<TV_IP>:8088/`; pairing, MQTT, and server
   settings are at `/admin/`.

The full procedure, including the Home hook and verification steps, is in
[Install](docs/guides/install.md).

## How it fits together

```text
rooted TV (toolkit)
  -> customer_env.sh boot hook
     -> /swdl/freetitan/rootfs.sqsh at /tmp/freetitan-root
     -> /swdl/freetitan/data.img at /tmp/freetitan-data
     -> stock labeled /bin /lib /lib32 /sbin /usr binds
     -> seed dashboard, init, and server into the writable /etc
     -> chroot + freetitan-init
     -> Cactarium server on :8088
     -> Cinema, /admin, MQTT, Home Assistant
  -> optional Home hook in the native PHI page
stock UI continues
```

Root, SELinux, the boot chain, and the recovery stick stay with the toolkit.
FreeTitan only writes its own images under `/swdl/freetitan` and its hook and
backups under `/mtd_rwarea/apdat`.

## Compatibility

The lab unit is verified: custom rootfs, data image, Cinema page, persistent
writes, and boot hook. The Cactarium server, live Cinema actions, and Home hook
are built and host-tested; the Home hook has not yet run on the lab unit.

Other models and firmware are untested. See
[Compatibility](docs/COMPATIBILITY.md) and the toolkit's model table. A shared
chassis name does not guarantee the same partition layout, policy, or
signatures.

## Recovery

```sh
touch /mtd_rwarea/apdat/no_custom_rootfs   # disable FreeTitan, then cold boot
```

The installer backs up `customer_env.sh` before editing it. Remove
`/swdl/freetitan/rootfs.sqsh` and `data.img` to drop the images. For root
persistence, NVM, and the USB path, use the toolkit's
[restore to stock](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/guides/restore-to-stock.md)
guide.

## Documentation

- [Install](docs/guides/install.md)
- [Custom rootfs](docs/custom-rootfs.md)
- [Architecture](docs/architecture.md)
- [Cactarium integration](docs/cactarium-integration.md)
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
(cd third_party/cactarium && go test ./...)
```

The suite covers the rootfs build, USB bundle, boot hook, dashboard, vendored
server contract, path safety, and the TV shell client. Hardware steps are
documented in [State](docs/STATE.md); the host tests do not emulate the TV.

## Credits

- [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
  by Gustav Löfqvist: root, persistence, recovery, firmware and hardware
  research, and the static BusyBox.
- [Cactarium](https://github.com/PedramTeymoori/cactarium) by Pedram Teymoori:
  the local server engine, JointSpace, MQTT, PHI bridge, and Home hook.
- [Glasshouse](https://github.com/rorygallagher2024/glasshouse) by Rory
  Gallagher: the local-server design and dashboard that Cactarium is modelled
  on.
- [couch-tv](https://github.com/Seagey/couch-tv) by Joshua Seage: the
  scene-led home and glass-clock direction that informed the Cinema idle screen.
- [daCream87/uc-philips-titanos](https://github.com/daCream87/uc-philips-titanos)
  and
  [bedirhanyildirim/philips-titan-os-55pml9019-remote](https://github.com/bedirhanyildirim/philips-titan-os-55pml9019-remote):
  reported Titan OS control surfaces and firmware limits.

See [CREDITS.md](CREDITS.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Security

FreeTitan runs as root on the TV, opens a server on the LAN, and changes the
boot hook. The server has no access token by default; set one in
`/var/lib/freetitan/server.json` before exposing it beyond a trusted network.
Do not port-forward it. See [SECURITY.md](SECURITY.md).

## License

MIT. Cactarium and Glasshouse keep their own MIT notices. Vendor firmware is
not included.
