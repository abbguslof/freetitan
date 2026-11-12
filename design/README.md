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
`/etc/freetitan/dashboard` in the writable data image, and the local server
serves `index.html` (`cinema.html`) at `http://127.0.0.1:8088/` and at
`/launcher` for the Home hook. The build also copies the stock font and
offline-launcher icons into the page's `assets/` path; the design's existing
`../../assets/...` references resolve there without changing the look.

The `src/dashboard/` directory is the older static prototype. The approved
Cinema reference is the design source for the custom rootfs. `common.js` now
includes the server-backed actions and the optional Cactarium Home-hook
client; the visual contract is unchanged. The Inputs and System panels follow
the full-screen panel contract in
[dashboard-design.md](../docs/dashboard-design.md).

To make Cinema the visible home, install the Cactarium Home hook and cold boot:

```sh
python3 tools/install_home_hook.py --host <TV_IP> --install
```

Home opens Cinema; Home twice opens the stock TitanOS home. The older
offline-launcher bind mount remains a fallback; do not enable both. The hook
skips a bind-mount line when the source or target is missing.
