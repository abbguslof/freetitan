# Full-access options and next steps

Status: **ASSESSMENT / PLAN** (updated 2026-10-31). No signed image was
modified.

## Verified update 2026-10-31

Track A+ is **verified**. The working path is a copy of `com.tpv.opera` at
`/swdl/com.tpv.opera`; the vendor `run_custom_impl.sh` mounts it at boot.
Labels: directories `idtv_data_t`, regular files `default_t`, executables
`tpvopera_exec_t`, symlinks `default_t`. The `/mtd_rwarea` overlay fails because
`run.sh` runs `restorecon -RF /mtd_rwarea` after `customer_env.sh`.

The FreeTitan page is installed in the offline-launcher slot and opened by a
one-shot boot trigger (`freetitan_boot.sh`, `0x74`). The dashboard is visible,
remote input works, and Settings/Netflix/Watch TV were tested through the stock
native bridge. The local Pi-hole denies `app.titanos.tv` and
`eu.app.titanos.tv`; boot shows FreeTitan, and Home falls back to it after a
brief load. The blocked `ui/page` shell is blank. Next: local keyboard/search,
the blank-shell polish, and the local app manager. SELinux stays Enforcing.

## Debloat and keyboard update (2026-10-31, evening)

- The appmgr binary bind mount is denied by SELinux (`appmgr_t` mounton), even
  from `/swdl` with an `unlabeled_t` root. The working debloat seam is a data
  directory bind mount: `/swdl/data` over `/mtd_apexe/board/data`; the stock
  appmgr reads the custom `nvt.app.ini`. Disabled `det`, `cul`, `xtv`, `poss`,
  `sambatv`, `apvr`, HbbTV/opapp, `cpumonitor`, `dabservice`, `dialserver`,
  `p2pmgr`, `wfdapp`, `uhttpd`, `youtubekids`, `upgrade_airserver`. The voice
  supervisor stops the Alexa/Google/iot children.
- Update prompt: `/swdl/autorun.*` renamed `.bak`; `NetUpdate_DB` removed at
  boot; `poss`/`upgrade_airserver` disabled.
- Home: the Pi-hole blocks the cloud home; `freetitan_home.sh` watches the
  webui focus, but Home still shows a ~2-minute cloud retry. The next fix is
  the Pi-hole NXDOMAIN/fast-fail mode or a loading-window watcher.
- Keyboard: the main `com.tpv.opera` has no IME; `com.nvt.opera` has
  `browser_ui/imeui.html` + `virtual_keyboard_v2.pak`; FreeTitan renders in
  `nbrowser` over CDP, but page input, `start-ime`, `loadLocalUI('osk')`,
  `--enable-virtual-keyboard`, `--ime-mode`, and `IME_VIRTUAL_KEYBOARD` did not
  open the native IME. The `/swdl/com.nvt.opera` flag test also broke Settings
  and was rolled back. The next path is a native webview app or the
  IME/`omi_platform` protocol.
- SELinux stays Enforcing.

## Runtime NFSB bypass and full custom rootfs (VERIFIED 2026-11-05)

The NFSB verifier is only exercised by the `nfsb` mount. The inner SquashFS at
offset `0x1000` mounts directly with the normal `squashfs` driver. Verified on
the live TV with `fs1` (p20): copy the raw SquashFS, `losetup`, and
`mount -t squashfs`, with no NFSB/RSA/dm-verity.

The product runs a full custom rootfs from `/swdl/freetitan/rootfs.sqsh` and
`data.img`. The hook binds the stock labeled `/bin`, `/lib`, `/sbin`, `/usr`,
seeds the cinema dashboard and init into the data `/etc`, and starts the custom
init. The stock UI continues. This is the practical full-userspace path on the
stock kernel, and it does **not** make a modified NFSB image
flashable/bootable. See [09](09-runtime-squashfs-bypass.md) and
[10](10-custom-rootfs.md).

## Goal

A full FreeTitan experience: local dashboard/home, local apps and keyboard, no
cloud home/ads/ACR/telemetry, preserved DRM/VPU/picture pipeline, and as much
filesystem control as possible. The page/input host is now solved; the
cloud-home removal and app manager remain.

## What is already known

- We have root and a persistent root shell; read access to the whole running
  filesystem.
- The visible home is `com.tpv.opera/bin/browser.out`; the Pi-hole blocks the
  cloud `app.titanos.tv`, so the browser shows the `ui/page` blank/loading shell
  and the `0x74` offline launcher supplies FreeTitan.
- `nbrowser` is a separate browser; its CDP target renders the FreeTitan page
  (screenshot verified), but page input/`start-ime`/`loadLocalUI('osk')` do not
  open its local IME.
- The stock offline launcher is local, focused, and accepts remote input. A
  small ARM preload helper sends `0x74` to `/brctl_mq` and opens it without
  Pi-hole or a network block.
- A full `com.tpv.opera` copy on `/swdl` is bind-mounted by the vendor
  `run_custom_impl.sh` and works with the directory/file/executable labels
  above. The FreeTitan page is installed in the offline-launcher slot and is
  visible with working remote input.
- The FreeTitan dashboard uses the stock native bridge (`loadLocalUI`,
  `GotoOpenInternet`, `GotoNetflix`, `GotoYoutube`, `GotoDisney`, `GotoAIV`,
  `loadApp`); Settings, Netflix, and Watch TV were tested.
- Debloat uses `/swdl/data` over `/mtd_apexe/board/data`; the stock appmgr
  reads the custom `nvt.app.ini`; the appmgr binary mount is denied by SELinux.
- The appmgr children `det`/`cul`/`xtv`/`poss`/`sambatv`/`apvr`/HbbTV/etc. are
  gone; the voice supervisor stops Alexa/Google/iot; `autorun.*`/
  `NetUpdate_DB` are renamed/removed.
- Home still shows a ~2-minute cloud retry; the Home watcher is a prototype;
  Pi-hole NXDOMAIN/fast-fail is the next fix.
- The native URL cache files are outputs; a narrow offline-launcher bind mount
  is denied by SELinux; a full copy under `/mtd_rwarea` is reset by the boot
  `restorecon -RF /mtd_rwarea`. Use `/swdl`.
- The native RPC at `28001` returns HTTP 400 to a raw/proxied WebSocket and
  `ws-error` from `nbrowser`; it is not the page bridge.
- Track B (modified `apext0`/`apexe_ext`) is blocked by NFSB SHA-256/verity +
  RSA-2048. The active slot is `p35`; `p33` is an identical backup; both raw
  slots are backed up on `apdat`. The stored kernel image is obfuscated and the
  running kernel has `nfsb_verify` / `nvt_dm_check_nfsb`.

See [local UI research](01-local-ui-and-keyboard.md),
[Track B audit](07-track-b-nfsb.md), and [ADR 0006](../decisions/0006-track-b-nfsb-blocked.md).

## Options

Effort is an engineering estimate, not a promise. Every experiment should keep
the USB stick, the root hook, and the raw `apexe_ext` backups available.

### Track A — stock offline launcher + curated app list

- **How:** boot trigger (`0x74`) opens the stock offline launcher; edit
  `/mtd_rwarea/browser/offlinepage/app/json/offlineAppDefaultSettings.json` to
  remove Alexa/Files/UK apps and keep the apps you use. No FreeTitan page.
- **Effort:** 1-3 days.
- **Risk:** low.
- **Outcome:** real local home, input works, but stock launcher UI and stock app
  tiles. Stremio remains a store bookmark.

### Track A+ — `/swdl` runtime overlay (VERIFIED 2026-10-31)

- **Status: verified.** Copy `com.tpv.opera` to `/swdl/com.tpv.opera`; the
  vendor boot script mounts it. Label dirs `idtv_data_t`, files `default_t`,
  execs `tpvopera_exec_t`, symlinks `default_t`. Do not use `/mtd_rwarea`
  because `run.sh` runs `restorecon -RF /mtd_rwarea` after `customer_env.sh`.
- **How:** `tools/opera_overlay.sh stage` (while not mounted), `page`, `verify`;
  the boot trigger `freetitan_boot.sh` sends `0x74`;
  `tools/opera_overlay.sh trigger` opens it manually.
- **Outcome:** stock UI loads with `browser.out` as `tpvopera_t`; the FreeTitan
  offline launcher is visible, input works, and the native action bridge works.
  The Pi-hole blocks the cloud home; Home falls back to FreeTitan after a brief
  load. The blocked `ui/page` shell is blank.
- **Next:** local keyboard/search and the blank-shell polish, then the local
  app manager.

### Track A++ — NAM/appmgr shortcut helper

- **Why:** the appmgr/Nam layer can launch an app with a URI and switch it
  foreground/focused; that is the missing link for `nbrowser` and Stremio.
- **How:** build an ARM preload `.so` linked against the TV's `libnam.so` /
  `libappmgr.so`; send the shortcut/control command to launch `nbrowser` with a
  URL and foreground it. No image writes.
- **Effort:** 3-7 days; more if the shortcut enum/struct need full RE.
- **Risk:** medium; input routing is unproven.
- **Outcome:** launch FreeTitan/Stremio in a visible, focused browser; may solve
  the browser blank/focus problem.

### Native webview / launcher app

- **How:** a native ARM app using the vendor webview/DFB/Wayland stack,
  registered in a custom app manifest and launched from the stock offline
  launcher. Full control of the UI, but a real native app project.
- **Effort:** 2-6 weeks.
- **Risk:** medium-high (input, SELinux, audio/video integration).
- **Outcome:** the most "custom OS" path; no signed-image changes.

### Track B — modified `apext0`/`apexe_ext` image

- **Status: blocked.** NFSB has SHA-256/verity plus RSA-2048; the kernel has
  `nfsb_verify` / `nvt_dm_check_nfsb`; the stored kernel is obfuscated. A
  modified inner filesystem cannot be re-signed.
- **Runtime correction (VERIFIED 2026-11-05):** the verifier only guards the
  `nfsb` mount. The inner SquashFS mounts directly with the normal `squashfs`
  driver. This is a runtime overlay path, not a flash/boot path; do not
  confuse the two.
- **What could still be tested:** map the **inactive** `p33` slot through the
  `nfsb` device-mapper target and see whether the verifier rejects a changed
  hash tree, or only the RSA. This is 1-2 days and does not touch the active
  slot. If only the hash tree is checked, a modified NFSB plus an A/B boot
  experiment might be possible in 1-2 weeks; if RSA is checked, it is dead.
- **Do not flash before that test and a proven fallback.**

### Kernel / secure-boot cracking

| Path | Feasibility | Time | Risk |
| :--- | :--- | :--- | :--- |
| Re-sign NFSB / factor RSA-2048 | Not feasible (private key required; factoring is impractical) | — | — |
| Extract keys from XBoot/ATF/SoC fuses | Hardware side-channel/fault injection | Months; no guarantee | Very high; can brick |
| Deobfuscate the stored kernel/loader | Possible research, but not enough without the signing key | Weeks to months | High |
| Find a boot-chain/NFSB vulnerability | Unknown; requires deep RE/fuzzing | Weeks to months, uncertain | High |
| Kexec a custom kernel | May be possible from root | 1-3 days to try | Loses Novatek drivers, DRM/VPU, picture pipeline; not a usable TV OS |

Pure software "cracking" is not a shortcut. The fastest route to full userspace
control is the runtime overlay/native-app path, not modifying the signed image.

### Store-hidden Stremio

- **How:** keep the stock store only as a Stremio bookmark launcher; no cloud
  home, no background ads; network only while the store is open.
- **Effort:** 1 day.
- **Risk:** low.
- **Outcome:** Stremio available, but the no-store/ad-free goal is compromised.
  Capture the exact Stremio URL if possible.

## Recommended sequence (updated)

0. [DONE] Runtime NFSB bypass + full custom rootfs (2026-11-05): the raw
   SquashFS and the 64 MiB data image are installed at `/swdl/freetitan` and
   mounted by `customer_env.sh`; the stock exec binds and the cinema dashboard
   are verified after a cold boot. This is the primary full-userspace path.
   See [10](10-custom-rootfs.md).
1. [DONE] Track A+ via `/swdl/com.tpv.opera`: stock UI works, FreeTitan page
   visible, input works, boot trigger opens it.
2. [DONE] Action bridge via the stock offline-launcher native API; Settings,
   Netflix, and Watch TV tested.
3. [DONE] Cloud home blocked at the Pi-hole (`app.titanos.tv` and
   `eu.app.titanos.tv`); boot shows FreeTitan, Home falls back to it after a
   brief load. The blocked `ui/page` shell is blank.
4. [DONE] Debloat via the appmgr data seam (`/swdl/data` custom
   `nvt.app.ini`); voice supervisor; update payload/DB renamed or removed.
5. [NEXT] Fix the ~2-minute Home cloud retry (Pi-hole NXDOMAIN/fast-fail);
   pursue the native keyboard (`nbrowser` IME/native webview); customize
   Settings via `/swdl/UI/page`; then the local app manager and broader network
   policy. Stremio is a web app/bookmark until a local app path exists.
6. Keep Track B blocked. Do not flash. Do not disable SELinux.

Estimated full experience: **3-6 weeks** via Track A+ / NAM, preserving DRM.
Track B/kernel cracking is not on the critical path and may never be needed.

## Open questions

- **Answered:** `chcon` to `tpvopera_t` on directories is denied, and
  `restorecon -RF /mtd_rwarea` resets an `apdat` copy. The working `/swdl`
  scheme uses `idtv_data_t` directories, `default_t` files, and
  `tpvopera_exec_t` executables.
- **Answered:** the earlier black screen was the label reset (especially the
  executable entrypoint), not ownership or file content.
- Can the appmgr/Nam shortcut launch `nbrowser` with a URI and give it focus?
- Can the native RPC at `28001` be reached by a native UI process only?
- Exact Stremio store URL; whether the store bookmark can be extracted.
- Whether the inactive `p33` NFSB verifier can be tested through `dmsetup`
  without a boot change.
- Native webview/DFB SDK availability for a first-class FreeTitan app.
