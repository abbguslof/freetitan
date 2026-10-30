# Local UI PoC

Status: **PLANNED / not yet run.** Do not deploy until you have the USB recovery
stick and a backup.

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
python3 tools/cdp_probe.py --host <TV_IP> open --url 'data:text/html,<h1>FreeTitan test</h1>' --yes
```

Activate the returned target, look at the TV, then close it. If it renders, the
browser is a viable local-page host; the next step is the local IME test and a
persistent `/swdl` or `/mtd_apdat/ui/page` path.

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

If E2 shows the native UI path:

```sh
# on the TV
cp -a /mtd_rwarea/apdat/ui /mtd_rwarea/apdat/ui.bak 2>/dev/null || true
ls -l /mtd_apdat/ui
```

Start with a **marker** page, not a full replacement. If the native UI loads it,
expand to a copy of the stock `mframework/webui/PHI/page` with one custom tile.
Keep the stock page available at the original symlink target for rollback.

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
