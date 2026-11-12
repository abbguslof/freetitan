# Dev setup

## Prerequisites

- Python 3.9+ on the workstation.
- Go 1.22+ to build the vendored Cactarium server (or pass
  `--server-binary`/`--skip-server` to the rootfs build).
- The public `philips-titanos-tools` repo for the root/USB recovery path.
- A USB autoroot stick and a known-good NVM/EDID backup.
- The TV's LAN address.

## Setup

```bash
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 -m unittest discover tests
```

The suite has 34 tests. It covers dashboard config, `/swdl` bundles, CDP, the
custom rootfs build checks, the USB bundle, the boot hook, the TV shell, and the
Cactarium integration (server config, seeding, Cinema actions, the Home hook
installer, and the vendored Go tests when Go is installed).

## Local assets

`assets/` is gitignored and holds the vendor firmware and extracted partitions
for research:

```text
assets/firmware/TPN256E_056.002.236.191_upgrade.zip
assets/firmware/PH_2K25_ALL_EU_NT72690_TPN256E_V056.002.236.191_upgrade.pkg
assets/firmware/fw/                     extracted rootfs / ap0
assets/firmware/apext0/                 extracted browser/UI partition
assets/evidence/                        usbdump/networkdump raw captures
assets/research-archive/                old repo docs/tools/git bundle
```

Do not commit `assets/`.

## Useful commands

```bash
python3 tools/firmware/parse_timg.py assets/firmware/PH_...pkg
python3 tools/firmware/parse_timg.py assets/firmware/PH_...pkg --extract fs0 -o assets/firmware/out
python3 tools/autoroot_usb.py --stage /tmp/autoroot-stick
python3 tools/build_custom_rootfs.py --check
python3 tools/build_custom_rootfs.py
python3 tools/build_usb_deploy.py
(cd third_party/cactarium && go test ./...)
```

`dist/` is gitignored and holds the built rootfs/data images and the USB
bundle. The custom rootfs is in
[research/10](../research/10-custom-rootfs.md).

The research tools are in `tools/research/`; they are copies of the public
repo's sanitized tools. The root recovery tool is `tools/autoroot_usb.py` with
`payloads/`.
