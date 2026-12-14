# Dev setup

## Prerequisites

- Python 3.9+ on the workstation.
- Go 1.22+ to build the FreeTitan daemon. Use `--server-binary` for a
  prebuilt ARM binary or `--skip-server` for the static fallback.
- `mksquashfs`, `mkfs.ext4`, and `gzip`.
- Optional: `arm-linux-gnueabihf-gcc` (or `--nam-cc` / `--nam-helper`) to build
  the NAM browser fallback helper. Without it the build omits the fallback.
- A rooted TV with the toolkit's BusyBox at `/mtd_rwarea/apdat/busybox`.
- The matching stock rootfs and app assets, extracted locally.
- `git` and a full backup.

## Set up

```bash
python3 -m venv .venv
. .venv/bin/activate
python3 -m unittest discover tests
(cd daemon && go test ./...)
```

The suite covers the custom rootfs build, the USB bundle, the boot hook, the
home, the daemon contract, path safety, and the TV shell
client. Hardware steps are documented, not emulated.

## Local assets

`assets/` is gitignored. The build expects:

```text
assets/firmware/fw/rootfs/                  extracted stock rootfs
assets/firmware/apext0/root/com.tpv.opera/  stock font and launcher icons
```

The firmware package, the extracted vendor filesystem, and raw captures stay
out of git. Use the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
to obtain and extract the package for your own model.

## Build

```bash
python3 tools/build_custom_rootfs.py --check
python3 tools/build_custom_rootfs.py
python3 tools/build_usb_deploy.py
```

`dist/` is gitignored. The rootfs build needs Go unless you pass
`--server-binary` or `--skip-server`. The NAM helper is optional; pass
`--nam-helper <binary>` to stage a prebuilt ARMHF binary. `mkfs.ext4` may need
privilege on some hosts; pass `--allow-sudo` to allow an explicit `sudo -n`
retry.

## FreeTitan server

The server lives in `daemon/`. It began as a Cactarium fork and is now the
first-party FreeTitan server. `daemon/PROVENANCE.md` records the upstream commit
and the local changes. Run `go test ./...` from `daemon/`.

## Design assets

`design/wallpapers/` holds the home wallpaper. The home is `ui/tv`. The build
copies only `DASHBOARD_FILES` from `design/`. `design/README.md` covers the
screenshots and `design/PROVENANCE.md` covers the asset licences.
