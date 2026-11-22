# rootfs-overlay

Files copied over the stock rootfs when `tools/build_custom_rootfs.py` builds
the full FreeTitan custom rootfs.

- `usr/bin/freetitan-init` - the custom-root service entrypoint.
- `usr/share/freetitan/dashboard/` - populated from `design/variants/` by the
  build script.
- `etc/freetitan/` - version, bind-mount manifest, and server template.
- `etc/issue`, `etc/motd` - branding for the custom root.

The image is read-only; writable state comes from the separate data image
mounted over `/etc`, `/var`, `/home`, `/root`, `/opt`, and `/usr/local`.
