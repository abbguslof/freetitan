# rootfs-overlay

Files copied over the stock rootfs when `tools/build_custom_rootfs.py` builds
the full FreeTitan custom rootfs.

- `usr/bin/freetitan-init` - the custom-root service entrypoint.
- `etc/freetitan/` - version, bind-mount manifest, server template, catalog,
  and capability seed.
- `etc/issue`, `etc/motd` - branding for the custom root.

The web apps, icons, and wallpapers are staged under
`usr/share/freetitan/dashboard/` by the build script from `ui/`, the TV
firmware assets, and `design/`. The image is read-only; writable state comes
from the separate data image mounted over `/etc`, `/var`, `/home`, `/root`,
`/opt`, and `/usr/local`.
