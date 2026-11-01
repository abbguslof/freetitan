# FreeTitan

[![Private](https://img.shields.io/badge/repo-private-black.svg)](#)
[![Phase](https://img.shields.io/badge/phase-0%20local%20UI%2Fkeyboard-blue.svg)](docs/roadmap.md)
[![Tests](https://img.shields.io/badge/tests-16-brightgreen.svg)](tests/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**A local-first custom OS layer for Philips Titan OS televisions.**

FreeTitan keeps the TV's best parts — the panel, tuner, HDMI, picture/audio
pipeline, Ambilight hardware, Widevine L1, and the Novatek VPU — and replaces
the cloud-dependent parts with a local UI, a local keyboard, local services, and
a privacy-first network posture.

> **Private project.** This repo is a personal research/build space for an owned
> `55PUS8000/12` (chassis `TPA256E`/`TPN256E`, Novatek `NT72690`, firmware
> `TPA256E_V056.002.236.191`). The public research and root path live in
> [philips-titanos-tools](https://github.com/abbguslof/philips-titanos-tools).

| What this is | What this is not |
| :--- | :--- |
| A local-first enhancement layer on **stock Titan OS**: local home UI, local keyboard, telemetry sink, input remap, and small services. | A full Debian/Arch replacement. That would lose the certified DRM/VPU and picture pipeline. |
| A reversible userspace project. Changes live on `apdat` and `/swdl`; the USB root shell is the recovery path. | A bootloader/eMMC experiment. No rootfs or boot-partition writes in Phase 1. |
| A place to build the features I actually want: fast local UI, Stremio/Moonlight/AirPlay/HomeKit candidates, Ambilight/Hue, and full local control. | A DNS/TLS hijack of `eu.app.titanos.tv`. The goal is a real local UI, not a brittle interception. |

**Start here:** [Full-control report](docs/FULL-CONTROL-REPORT.md) · [State and handoff](docs/STATE.md) · [Custom OS plan](docs/custom-os-plan.md) · [Full-access options](docs/research/08-full-access-options.md) · [Vision](docs/vision.md) · [Dashboard design](docs/dashboard-design.md) · [Local UI/keyboard spike](docs/research/01-local-ui-and-keyboard.md) · [Recovery](docs/guides/recovery.md) · [Roadmap](docs/roadmap.md)

---

## Why this is possible

The TV is not a sealed black box. It already ships most of what a local UI needs:

```text
XBoot -> ATF -> Linux 6.1 (arm64) -> armv7l userspace
  ├── rootfs (squashfs, ro)
  ├── ap0  (ro)  idtv / framework-daemon, appmgr, run.sh, mframework UI
  ├── apext0 (ro) Opera/Chromium, local virtual keyboard, offline launcher
  └── apdat (rw)  customer_env.sh, persistent root hook
       └── /swdl (rw) vendor overlay for UI/browser/framework updates
```

The stock software already contains:

- a native `idtv` launcher and on-screen keyboard (`mframework/webui/PHI/page`);
- a local browser keyboard (`virtual_keyboard_v2.pak`, `imeui.html`);
- a local offline launcher (`browser_dir/pages/offlinelauncher`);
- a writable `/swdl` overlay that `run_custom_impl.sh` bind-mounts at boot;
- a root persistence hook in `/mtd_rwarea/apdat/customer_env.sh`.

So the job is not “write a keyboard.” It is “make the local UI and local
keyboard the primary path, keep the stock media stack, and remove the cloud
dependencies.”

---

## Current status

**Current TV (2026-11-01):** stock A/B test; FreeTitan overlay is preserved at
`/swdl/com.tpv.opera.off`. A permissive v33 SELinux policy plus the persistent
seloff carrier are active. `titanos.tv` is unblocked in Pi-hole, which restores
the stock home search and the browser on-screen keyboard. Blocking
`titanos.tv` removes both; that was the keyboard root cause, not FreeTitan or
SELinux.

| Area | Status | Notes |
| :--- | :--- | :--- |
| Public research + USB root path | **Verified** | [philips-titanos-tools](https://github.com/abbguslof/philips-titanos-tools) |
| Persistent root | **Verified** | `customer_env.sh` hook, cold boot without USB |
| Local UI/keyboard inventory | **Verified (static)** | Native OSK, browser IME, offline launcher, `/swdl` overlay |
| E1 live state capture | **Verified** | `idtv`, `appmgr`, `weston`, `nbrowser`, `omi_worker` running; `/swdl` ~419 MB free after the app copy/data |
| Local UI as primary home | **VERIFIED** | FreeTitan opens at boot; the Pi-hole blocks the cloud home. Home still shows a ~2-minute cloud retry before FreeTitan; the `freetitan_home.sh` watcher is a prototype. |
| Local keyboard in a custom page | **CLOUD-DEPENDENT; dashboard local** | Keyboard assets are local (`virtual_keyboard_v2.pak`, `imeui.html`, `mframework/pages/oskb`), but the home/input bootstrap is cloud-gated. Blocking `titanos.tv`/`app.titanos.tv` removes the home search and browser keyboard. The FreeTitan dashboard has its own D-pad keyboard but is currently off in the A/B state. |
| Dashboard | **Installed prototype** | `src/dashboard` version 0.1.9 (static, `file://` safe); branding/date/credit/tiles; native bridge via the stock offline-launcher APIs. |
| Debloat / update prompt | **ROLLED BACK (historical)** | `/swdl/data` custom `nvt.app.ini` was mounted over `/mtd_apexe/board/data`; it is no longer mounted. Stock data is active. The manifest and overlay are preserved for a later retry. |
| Native Settings | **WORKING** | User report 2026-11-01: Settings/menus work with stock data; `titanos.tv` is currently unblocked for the keyboard. |
| SELinux runtime | **Permissive v33 + persistent seloff** | A v33 policy with all 1120 types permissive is loaded at boot, then a signed-inert vendor carrier clears `selinux_state.initialized`. `getenforce` still says `Enforcing`; dmesg logs `security_sid_to_context_core` errors. Create `no_kernel_module` and cold boot to skip. No boot-chain write. |
| Deploy/recovery tooling | **Prototype** | `tools/opera_overlay.sh`, `tools/freetitan_boot.sh`, `tools/freetitan_supervisor.sh`, `tools/freetitan_home.sh`, `tools/deploy_swdl.py`, `tools/capture_evidence.sh`, `tools/cdp_probe.py`, `tools/open_offline_launcher.c` |
| Browser CDP debug port | **Verified** | `:7788` reachable; Chrome 124; native UI + blank browser page target |
| Local page on panel | **VERIFIED** | The FreeTitan dashboard is visible in the offline launcher; the remote moves focus and opens tiles. |
| Stock offline launcher + trigger | **VERIFIED** | `0x74` to `/brctl_mq`; `freetitan_boot.sh` opens it after `browser.out` starts. |
| FreeTitan page | **VERIFIED (Track A+)** | Installed in the `/swdl/com.tpv.opera` offline-launcher slot; cloud home blocked at the Pi-hole; Home fallback works. Settings, Netflix, and Watch TV tested. |
| Track B (modified NFSB image) | **BLOCKED** | NFSB SHA-256/verity + RSA-2048; kernel `nfsb_verify`; do not flash. |

**Track A+ is verified (2026-10-31).** The working path is a full copy of
`com.tpv.opera` at `/swdl/com.tpv.opera`, mounted by the stock
`run_custom_impl.sh`. The FreeTitan page is installed in the offline-launcher
slot and opened by `freetitan_boot.sh` (`0x74`), so the dashboard appears after
boot and remote input works. The Pi-hole denies `app.titanos.tv` and
`eu.app.titanos.tv`; the cloud home is blocked. Boot shows FreeTitan; Home still
shows a ~2-minute cloud retry before the fallback. The blocked `ui/page` shell
is blank.

The debloat uses the appmgr data seam, not the appmgr binary: `/swdl/data` is
mounted over `/mtd_apexe/board/data`, and the stock appmgr reads the custom
`nvt.app.ini`. `det`, `cul`, `xtv`, `poss`, `sambatv`, `apvr`, HbbTV, and the
other bloat are disabled; the voice supervisor stops the Alexa/Google children;
`autorun.*` is renamed `.bak` and `NetUpdate_DB` is removed at boot.

The local keyboard is implemented and verified in the dashboard itself.
Native IME, `start-ime`, `loadLocalUI('osk')`, `--enable-virtual-keyboard`,
`--ime-mode`, and `IME_VIRTUAL_KEYBOARD` are bypassed there. Open Search, use
arrows to move over the on-screen keys, OK to type, and BACK to close. The search
button does not run a search yet. Native apps such as the browser still lack an
on-screen keyboard; a system-wide input path is the next integration task.

The `/mtd_rwarea` app overlay is dead because `run.sh` runs
`restorecon -RF /mtd_rwarea` after `customer_env.sh`. The appmgr binary mount was
previously denied by SELinux (`appmgr_t` mounton); a v33 policy with every type
permissive now loads at boot and allows that `mounton`. `getenforce` still says
`Enforcing` and `setenforce`/disable are `EINVAL`; the policy, not the global
switch, is permissive. The stock policy remains for rollback, and the eMMC
boot0/policy copies are read-only evidence (`/swdl/boot0.bin`,
`/swdl/policy33.bin`). No boot-chain write. See
`philips-titan-tools/docs/research/15-selinux-runtime-control.md`.

---

## Phase 0: local UI and keyboard first

The first milestone is deliberately small:

1. Determine whether the native `idtv` UI or the browser’s local offline launcher
   can be the primary home without the cloud app.
2. Prove the native OSK or browser IME works in a local page.
3. Keep the stock TV, DRM, and recovery path intact.
4. Only then build the dashboard and block telemetry.

The experiment plan is in
[`docs/research/01-local-ui-and-keyboard.md`](docs/research/01-local-ui-and-keyboard.md),
with the live findings. Current state is in [`docs/STATE.md`](docs/STATE.md);
the next options, effort/risk/time estimates and recommended sequence are in
[`docs/research/08-full-access-options.md`](docs/research/08-full-access-options.md).

---

## Repository layout

```text
.
├── docs/                 vision, architecture, research, guides, decisions
├── design/               approved Cinema reference, wallpapers, screenshots
├── src/
│   ├── dashboard/        local static dashboard prototype
│   └── services/         small TV-side services
├── tools/                deploy/bundle, recovery, capture, root tooling
│   └── research/         copies of the public research tools
├── payloads/             autoroot/persistence payloads
├── samples/              small NVM/channel-map fixtures
├── tests/                unit tests
├── assets/               gitignored: firmware, rootfs, apext0, raw evidence
└── .github/workflows/    CI
```

---

## Safety

- Private repo. `assets/` contains vendor firmware and raw evidence and is
  gitignored; do not publish it.
- Phase 1 does not write to the rootfs, bootloader, or eMMC.
- Keep the USB autoroot stick and a pristine NVM/EDID backup.
- Every experiment needs a one-line rollback and a cold-boot recovery.
- Read [SECURITY.md](SECURITY.md) and [recovery](docs/guides/recovery.md) first.

---

## Tests

```bash
python3 -m pip install -r requirements.txt
python3 -m unittest discover tests
```

The tests cover dashboard config safety, the `/swdl` bundle builder, and the CDP helper. Hardware
steps are documented, not faked.
