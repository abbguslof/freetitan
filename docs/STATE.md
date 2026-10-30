# State and handoff — 2026-10-30

This is the working state after the local-home and Track B experiments. The
target TV is stock and recoverable. No signed image was modified, and no
partition was flashed.

## TV state

- Stock Titan UI is what the panel shows after a cold boot.
- Persistent root shell on TCP `:2323` works; the root hook is intact.
- `/mtd_rwarea/apdat/customer_env.sh` contains only:
  `[ -f /mtd_rwarea/apdat/root_boot.sh ] && /bin/sh /mtd_rwarea/apdat/root_boot.sh &`
- No `/swdl` overlay, `com.tpv.opera` bind mount, URL-cache override, proxy, or
  extra firewall rule is active.
- `apext0`/`apexe_ext` was read only; the raw slots are untouched.

If the panel is left on the blank browser or offline launcher, cold boot it.

## Backups on the TV

`apdat` holds full raw NFSB slot backups:

```text
/mtd_rwarea/apdat/apexe_ext0.backup   550 MiB
/mtd_rwarea/apdat/apexe_ext1.backup   550 MiB
```

Both have md5 `34b52ce1acb81be72ca54435f1a29ba6`. `apexe_ext1` (`p35`) is the
active slot; `apexe_ext0` (`p33`) is the identical backup. `apdat` has about
489 MB free. The backups are local recovery data; they are gitignored and must
not be published. Copy them to USB/PC if space is needed.

## Staged FreeTitan files on the TV (inert)

```text
/mtd_rwarea/titanos/mqttv/freetitan/        FreeTitan dashboard files
/mtd_rwarea/apdat/libfreetitan-open-offline.so
/mtd_rwarea/apdat/freetitan-open-offline.sh
```

The helper opens the stock offline launcher with `0x74` to `/brctl_mq`; the
script waits for `browser.out` and sends it. No boot hook currently starts it.

## Verified findings

- Visible home: `com.tpv.opera/bin/browser.out` loading `app.titanos.tv`; the
  native `mframework` page is not the visible home.
- `nbrowser` (Chrome 124, CDP `:7788`) is a separate browser; the CDP target can
  render FreeTitan, but the visible browser page and CDP target do not match
  (blank page).
- The stock offline launcher is local, focused, and accepts remote input.
- The on-device `0x74` trigger opens it without Pi-hole/network changes.
- FreeTitan dashboard code is implemented and tested: wordmark, date/time,
  "created by gulo", 17 tiles, app-launch RPC stub, `browser_ipc`, keyCode
  fallbacks.
- URL cache files (`default_titanlauncher_url.txt`, `titanlauncher_dau.txt`) are
  outputs; setting them local and immutable still booted the stock home.
- Narrow bind mount over `browser_dir/pages/offlinelauncher` is denied by
  SELinux (`tpvopera_t` mounton).
- Full `com.tpv.opera` overlay with stock `run_browser.sh` and only the
  offline-launcher page changed black-screens.
- Native RPC `ws://127.0.0.1:28001/jsonrpc` returns HTTP 400 to a raw/proxied
  handshake and `ws-error` from `nbrowser`; it is not a general browser bridge.
- The app store is a cloud bookmark/front end, not a package manager; Stremio is
  a bookmark, not an installed app. There is no APK runtime.
- Track B is blocked: NFSB SHA-256/verity + RSA-2048; kernel
  `nfsb_verify`/`nvt_dm_check_nfsb`; stored kernel image obfuscated. See
  [Track B audit](research/07-track-b-nfsb.md) and
  [ADR 0006](decisions/0006-track-b-nfsb-blocked.md).

## Repo state

- FreeTitan dashboard: `src/dashboard/` (`config.js`, no `config.json`).
- CDP tool: `tools/cdp_probe.py` now supports `navigate` and `screenshot`.
- Offline-launcher helper source: `tools/open_offline_launcher.c`.
- Plan: [custom-os-plan.md](custom-os-plan.md).
- Options/next steps: [research/08-full-access-options.md](research/08-full-access-options.md).
- Tests: 11 pass (`python3 -m unittest discover tests`).

## Next actions (recommended)

1. **Track A+ relabeled stock overlay:** copy the stock `com.tpv.opera` app to
   `apdat`, `chcon --reference` each file to match the live app, bind-mount it
   over the app root, and cold boot with **no page change**. This tests whether
   the black screen was SELinux labels.
2. If the stock copy works, replace only the offline-launcher page in the copy
   with FreeTitan, trigger `0x74`, and test remote input.
3. If that fails, build the NAM/appmgr shortcut helper to launch `nbrowser` with
   a URL and foreground it.
4. If both fail, ship Track A (stock offline launcher + curated app list) while
   continuing the overlay/native-app research.
5. Keep Track B blocked. Do not flash. A kernel/secure-boot bypass is a
   months-long hardware/RE project with no guarantee.

See [full-access options](research/08-full-access-options.md) for effort, risk,
and time estimates.

## Recovery quick reference

- Cold boot returns the stock home.
- Remove the persistent hook:
  `sed -i '/root_boot.sh/d' /mtd_rwarea/apdat/customer_env.sh` and remove
  `/mtd_rwarea/apdat/root_boot.sh`, or restore a known `customer_env` copy.
- Restore an app slot if ever needed:
  `dd if=/mtd_rwarea/apdat/apexe_ext1.backup of=/dev/mmcblk0p35 bs=1M`
  (and the `p33`/`apexe_ext0.backup` pair for the backup slot).
- USB autoroot remains the first-class recovery path.
- Keep the NVM/EDID backups and the USB stick.

## Do not commit

- `assets/firmware/`, `assets/evidence/`, raw NFSB backups, device tokens,
  `browser_home/config.json`, or any real serial/MAC/IP.
