# rootfs-overlay

Files copied over the stock rootfs when `tools/build_custom_rootfs.py` builds
the full FreeTitan custom rootfs.

- `usr/bin/freetitan-init` — the custom-root service entrypoint.
- `usr/bin/freetitan-busybox` — copied from `payloads/busybox-armhf` by the
  build script (not stored here).
- `usr/share/freetitan/dashboard/` — populated from `design/variants/` by the
  build script.
- `etc/freetitan/` — version, bind-mount manifest, and future config.
- `etc/issue`, `etc/motd` — branding for the custom root.

The image is read-only; writable state comes from the separate data image
mounted over `/etc`, `/var`, `/home`, `/root`, `/opt`, and `/usr/local`.
