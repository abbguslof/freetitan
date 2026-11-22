# Dev setup

## Prerequisites

- Python 3.9+ on the workstation.
- Go 1.22+ to build the vendored Cactarium server. Use `--server-binary` for a
  prebuilt ARM binary or `--skip-server` for the static fallback.
- `mksquashfs`, `mkfs.ext4`, and `gzip`.
- A rooted TV with the toolkit's BusyBox at `/mtd_rwarea/apdat/busybox`.
- The matching stock rootfs and app assets, extracted locally.
- `git` and a full backup.

## Set up

```bash
python3 -m venv .venv
. .venv/bin/activate
python3 -m unittest discover tests
(cd third_party/cactarium && go test ./...)
```

The suite covers the custom rootfs build, the USB bundle, the boot hook, the
Cinema dashboard, the vendored server contract, path safety, and the TV shell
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
`--server-binary` or `--skip-server`. `mkfs.ext4` may need privilege on some
hosts; pass `--allow-sudo` to allow an explicit `sudo -n` retry.

## Vendored Cactarium

The server lives in `third_party/cactarium/`. Local changes and the upstream
commit are recorded in
[`third_party/cactarium/VENDOR.md`](../../third_party/cactarium/VENDOR.md). When
updating, replace the upstream tree and re-apply the local changes, then run
`go test ./...`.

## Design assets

`design/variants/` is the source for the dashboard. `design/README.md` covers
the variants and `design/PROVENANCE.md` covers the wallpaper and screenshot
licences. The build copies the whole tree into the image; keep unused files out.
