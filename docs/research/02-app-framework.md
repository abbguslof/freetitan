# App framework

Status: **VERIFIED (static)** from `ap0` (`data/nvt.app.ini`) and `run.sh`.

## `nvt.app.ini` roles

| App | Program | Role |
| :--- | :--- | :--- |
| `idtv` | `mframework/tvfw/core/framework-daemon` | Native TV framework; default app, foreground. |
| `nbrowser` | `com.nvt.opera/nvt_opera_wayland.sh` | Opera/Chromium browser; cloud TitanOS UI. |
| `webui` | shortcut to `nbrowser` | Web UI shortcut. |
| `browser` | shortcut to `nbrowser` | URL browser shortcut. |
| `tvstore` | shortcut to `nbrowser` | Store URL shortcut. |
| `generic` | shortcut to `nbrowser` | Generic URL shortcut. |
| `youtube` | `com.nvt.cobalt/run.sh` | YouTube/Cobalt. |
| `netflix` | `com.nvt.netflix/run.sh` | Netflix. |
| `primevideo` | `com.nvt.amazon/run.sh` | Prime Video. |

`default-app=idtv`, `welcome=n`, `delay_launch=6`. The `webui` app is currently
`n` in the manifest; the browser is `nbrowser=y`.

## Startup order

`run.sh`:

1. sets the environment and starts background daemons;
2. calls `run_n22070_vewd()` -> `run_custom.sh` -> `run_custom_impl.sh`;
3. starts `appmgr` with `--applist=/mtd_apexe/board/data/nvt.app.ini`;
4. `appmgr` starts `idtv` (foreground) and the background apps.

`run_custom_impl.sh` is the vendor customization hook:

```sh
/swdl/UI/page          -> mframework/webui/PHI/page
/swdl/com.tpv.opera    -> com.tpv.opera
/swdl/com.nvt.opera    -> com.nvt.opera
/swdl/framework-daemon -> mframework/tvfw/core/framework-daemon
/swdl/rpc_plugins      -> mframework/tvfw/rpc_plugins
/swdl/libnettvp.so     -> lib/nettv/libnettvp.so
/swdl/telnet/telnetd   -> started if present
```

## UI page selection

`run.sh` creates `/mtd_apdat/ui/page` as a symlink to the stock
`mframework/webui/PHI/page` if it is missing or is not a symlink. If it is
already a symlink, `run.sh` leaves it. This is a candidate seam for a custom
page.

## What to inspect next

- Which component reads `/mtd_apdat/ui/page` (`libsocmw.so` / `framework-daemon`).
- Whether `appmgr` can be pointed at a modified `nvt.app.ini` via a bind mount.
- Whether disabling `nbrowser`/`webui` reveals the native `idtv` home.
- Whether `idtv` launches the cloud app itself or `appmgr` does.

The public repo has the full startup/UI research:
`docs/research/13-webview-launcher-ipc.md` and
`docs/research/14-app-framework.md`.
