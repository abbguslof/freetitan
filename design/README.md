# Design references

Status: **VERIFIED (static)**. The references run in a browser without external
assets.

| Path | Contents |
| :--- | :--- |
| `variants/cinema.html` | Approved Cinema home and all-apps reference. |
| `variants/gallery.html` | Gallery variant. |
| `variants/split.html` | Split variant. |
| `variants/common.css`, `common.js` | Shared layout, focus, and data. |
| `variants/variant-*.css` | Per-variant styling. |
| `variants/wallpapers.js`, `wallpapers/` | Wallpaper list and 50 local images. |
| `variants/screenshots/` | Reference screenshots for the variants. |

The Cinema reference uses `common.css`, `variant-cinema.css`, `wallpapers.js`,
and `common.js`. It renders locally and needs no network.

The build copies `design/variants` into the custom rootfs at
`/usr/share/freetitan/dashboard`. The boot hook seeds that tree into
`/etc/freetitan/dashboard` in the writable data image, and the local httpd
serves `index.html` (`cinema.html`) at `http://127.0.0.1:8088/`.

The `src/dashboard/` directory is the older static prototype. The approved
Cinema reference is the design source for the custom rootfs.

To make the dashboard the visible home, add a bind mount to
`/etc/freetitan/bind-mounts` after confirming the stock target:

```text
/etc/freetitan/dashboard/cinema.html:/mtd_apexe/board/com.tpv.opera/browser_dir/pages/offlinelauncher/index.html
```

The hook skips a line when the source or target is missing. Reboot after the
change.
