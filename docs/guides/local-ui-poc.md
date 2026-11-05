# Local UI PoC

Status: **HISTORICAL / CURRENT ROOTFS.** The approved Cinema reference is in
`design/variants`; the full custom rootfs serves it locally at
`http://127.0.0.1:8088/` (see [research/10](../research/10-custom-rootfs.md)).
This page records the earlier local page and keyboard experiments.

The CDP local-page test (E1c) is verified in the renderer; E2-E5 have not been
run. Do not deploy persistent changes until you have the USB recovery stick and
a backup.

## Goal

Prove one of these paths:

- **A:** `idtv` native launcher + native OSK becomes the home.
- **B:** the browser's local `offlinelauncher` + local IME is the home.
- **C:** a small local page on `apdat` loads in the native UI with the native OSK.



## E1b + CDP result

- `com.zeasn.framework` is missing; the Zeasn symlink is dangling. Ignore it.
- The native OSK exists (`oskb.js`, `oskb_number.js`).
- `nbrowser` has a blank page target and CDP on `:7788`; the native `idtv` UI is
  likely the foreground.
- `browser_home/config.json` contains a device token; do not copy it.

Use `tools/cdp_probe.py` for a controlled browser test:

```bash
python3 tools/cdp_probe.py --host <TV_IP> version
python3 tools/cdp_probe.py --host <TV_IP> list
python3 tools/cdp_probe.py --host <TV_IP> navigate \
  --id <target-id> --url 'file:///mtd_rwarea/titanos/mqttv/freetitan/index.html' --yes
python3 tools/cdp_probe.py --host <TV_IP> screenshot \
  --id <target-id> --output /tmp/freetitan.png
```

`open` via `/json/new` returns HTTP 500 on this build, even for allowed URLs.
Use `navigate` on the existing `page_blank` target. The dashboard uses
`config.js` (a classic script) instead of `fetch()`, so it works from `file://`
without CORS. The page renders in the browser, but the browser stays on DirectFB
layer 1 in `BG` state, so the native `idtv` UI remains visible. The next step is
to foreground `nbrowser` through the app manager (or test the native UI page
seam in E3), then run the local IME test.

## E1 result

E1 was run on 2026-10-30. Both `idtv`/`framework-daemon` and
`nbrowser`/`omi_worker` are running. `/mtd_apdat/ui/page` points at the native
`mframework` page; `/mtd_apdat/ui/zeasn.static.page` points at the Zeasn page.
`/swdl` has 726 MB free and a 917 MB `autorun.upg` that must not be deleted.
`/mtd_rwarea` has 1.6 GB free; prefer it for a local page.

Run E1b (read-only) before E2:

```sh
ls -la /mtd_apexe/board/com.zeasn.framework 2>&1
readlink -f /mtd_apdat/ui/zeasn.static.page
ls -la /mtd_apexe/board/com.zeasn.framework/PHI/zeasn.static.page 2>&1
ls -la /mtd_apexe/board/mframework/webui/PHI/page/pages/oskb
cat /proc/539/cmdline | tr '\0' ' '; echo
cat /proc/984/cmdline | tr '\0' ' '; echo
```

## Before you start

```sh
# on the TV
mkdir -p /mtd_rwarea/apdat/poc
cp -a /mtd_rwarea/apdat/customer_env.sh /mtd_rwarea/apdat/poc/customer_env.sh.bak 2>/dev/null || true
readlink -f /mtd_apdat/ui/page
df -h /swdl /mtd_rwarea
ls -la /swdl
ps w
```

Capture the output with `tools/capture_evidence.sh`.

## E2: disable the cloud browser shortcuts

On the workstation:

```bash
# copy the stock manifest out of the extracted ap0
cp assets/firmware/fw/extracted_ap0/board/data/nvt.app.ini /tmp/nvt.app.ini
# edit the copy: set nbrowser=n, webui=n, browser=n, tvstore=n, generic=n
```

Transfer the modified file to the TV (for example with `nc`/`wget` from a local
HTTP server), then prepare a bind-mount hook:

```sh
# on the TV, from the root shell
BASE=/mtd_rwarea/apdat
cp /tmp/nvt.app.ini "$BASE/nvt.app.ini"
# append a bind mount before appmgr: customer_env.sh is sourced earlier
grep -q 'nvt.app.ini.poc' "$BASE/customer_env.sh" 2>/dev/null || \
  printf '\n[ -f /mtd_rwarea/apdat/nvt.app.ini ] && mount --bind /mtd_rwarea/apdat/nvt.app.ini /mtd_apexe/board/data/nvt.app.ini # nvt.app.ini.poc\n' >> "$BASE/customer_env.sh"
```

Cold boot. Observe:

- native `idtv` launcher/OSK -> path A works;
- black/broken UI -> remove the line, reboot, try E3;
- cloud UI still appears -> `idtv` launches it elsewhere; capture logs and try
  E3/E4.

Rollback:

```sh
sed -i '/nvt.app.ini.poc/d' /mtd_rwarea/apdat/customer_env.sh
# or restore the backup
```

## E3: custom UI page

**TESTED-NEGATIVE (2026-10-30).** Both UI-page seams were tried:

- `/mtd_apdat/ui/page` repointed at a marker: survived cold boot, no change.
- `/swdl/UI/page` with a minimal marker: the bind mount appeared in `mount`,
  but no change on the panel.
- `/swdl/UI/page` with the full stock page plus a cyan banner: bind mount
  active, banner present in the file, still no banner on the panel. The overlay
  also broke Home/settings/AirPlay navigation, so it was rolled back.

The visible home is `com.tpv.opera/bin/browser.out` (Chromium 122), a child of
`idtv`, loading `app.titanos.tv`. It is not the native `mframework` page and not
the `nbrowser` Internet-browser target.

A full `com.tpv.opera` overlay (copied app + modified `run_browser.sh` adding
`--remote-debugging-port=7001`, bind-mounted via `customer_env.sh`) loaded the
home once and then went black; the remote did nothing. It was rolled back and
the UI recovered. Do not repeat that full-app overlay. Safer options:

- an overlayfs with a small upperdir containing only the modified
  `run_browser.sh` (lowerdir = stock `com.tpv.opera`);
- app-manager foreground control for `nbrowser` (the Internet browser app);
- a documented `idtv`/webview URL/config seam for the home.

File-level bind mounts are denied by SELinux; directory bind mounts work.

## E4: keyboard

Load a page with `<input>` and test:

- native OSK (if the page is in the native UI),
- browser IME (if the page is in `nbrowser`).

Capture the browser/app logs and `dmesg`.

## E5: `/swdl`

Only after E1-E4. Stage the smallest payload:

```text
/swdl/UI/page/index.html   (or a copied stock page with a marker)
```

Reboot and verify the vendor overlay in `run_custom_impl.sh` loads it. If
`/swdl` is too small or the overlay is ignored, use a `customer_env.sh` bind
mount instead.

## Evidence

Use `tools/capture_evidence.sh` and keep the output in `assets/evidence/`.
Record the exact manifest diff, the symlink target, and the observed UI.

## 2026-10-30 status update

The stock offline launcher is reachable with the on-device `0x74` trigger and
accepts remote input. The FreeTitan page is not yet visible: the URL cache is
output-only, the narrow offline-launcher mount is denied by SELinux, a full
`com.tpv.opera` overlay black-screens, the native RPC is not browser-reachable,
and the offline-launcher Browser tile opens a blank `nbrowser`.

Next: Track A+ relabeled overlay, NAM shortcut helper, or native app. Track B is
blocked by NFSB RSA/verity. See [STATE](../STATE.md),
[full-access options](../research/08-full-access-options.md), and
[Track B audit](../research/07-track-b-nfsb.md).
