# Full-access options and next steps

Status: **ASSESSMENT / PLAN** (2026-10-30). No signed image was modified.

## Goal

A full FreeTitan experience: local dashboard/home, local apps and keyboard, no
cloud home/ads/ACR/telemetry, preserved DRM/VPU/picture pipeline, and as much
filesystem control as possible. The short answer: this is achievable without
cracking secure boot, but the page/input host is still unsolved.

## What is already known

- We have root and a persistent root shell; read access to the whole running
  filesystem.
- The visible home is `com.tpv.opera/bin/browser.out` (cloud
  `app.titanos.tv`), not the native `mframework` page.
- `nbrowser` is a separate browser; its CDP target can render FreeTitan, but the
  visible browser page and CDP target do not match (blank page).
- The stock offline launcher is local, focused, and accepts remote input. A
  small ARM preload helper sends `0x74` to `/brctl_mq` and opens it without
  Pi-hole or a network block.
- The FreeTitan dashboard code is implemented and tested; it is staged on the
  TV but not visible.
- The native URL cache files are outputs; a narrow offline-launcher bind mount
  is denied by SELinux; a full `com.tpv.opera` overlay with the stock
  `run_browser.sh` and only the page changed black-screens.
- The native RPC at `28001` returns HTTP 400 to a raw/proxied WebSocket and
  `ws-error` from `nbrowser`.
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

### Track A+ — relabeled runtime overlay (recommended first)

- **Why:** the previous full-app overlay black-screened while the app files in
  the copy were `idtv_data_t` and the live app uses `tpvopera_t` /
  `tpvopera_exec_t`. The failure may be SELinux labels, not the overlay itself.
- **How:** copy the stock `com.tpv.opera` app to `apdat`; relabel the copy with
  `chcon --reference` from the live app, per file; bind-mount the directory over
  `/mtd_apexe/board/com.tpv.opera`; cold boot with **no page change** first. If
  the stock UI works, replace only the offline-launcher page with FreeTitan and
  use the `0x74` trigger.
- **Effort:** 2-5 days to prove/reject; 1-2 additional days for the page;
  1-2 weeks to stabilize the local home/action bridge.
- **Risk:** medium (black screen; recoverable via cold boot/root shell; no
  signed image writes).
- **Outcome:** FreeTitan page without secure-boot changes; signed `apext0`
  stays untouched; DRM/VPU preserved.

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

## Recommended sequence

1. **Track A+ relabeled stock overlay.** Copy stock app, relabel to the live
   `tpvopera_t`/`tpvopera_exec_t` contexts, bind-mount, cold boot stock-copy
   test. This answers whether the black screen was labels.
2. If the stock copy works, put FreeTitan in the copied offline-launcher page
   and use `0x74`; test remote input.
3. If Track A+ fails, build the **NAM shortcut helper** to launch `nbrowser`
   with a URL and foreground it.
4. If both fail, ship **Track A** (stock offline launcher + curated app list)
   while continuing the native-app/overlay research.
5. Only then build the full experience: local home, action bridge, app manager,
   network policy, companions, and Stremio.

Estimated full experience: **3-6 weeks** via Track A+ / NAM, preserving DRM.
Track B/kernel cracking is not on the critical path and may never be needed.

## Open questions

- Can `chcon --reference` relabel an `apdat` copy to `tpvopera_t` /
  `tpvopera_exec_t` under enforcing SELinux?
- Was the full-app overlay black screen caused by labels, ownership, or the
  copy itself?
- Can the appmgr/Nam shortcut launch `nbrowser` with a URI and give it focus?
- Can the native RPC at `28001` be reached by a native UI process only?
- Exact Stremio store URL; whether the store bookmark can be extracted.
- Whether the inactive `p33` NFSB verifier can be tested through `dmsetup`
  without a boot change.
- Native webview/DFB SDK availability for a first-class FreeTitan app.
