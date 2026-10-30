# FreeTitan

[![Private](https://img.shields.io/badge/repo-private-black.svg)](#)
[![Phase](https://img.shields.io/badge/phase-0%20local%20UI%2Fkeyboard-blue.svg)](docs/roadmap.md)
[![Tests](https://img.shields.io/badge/tests-11-brightgreen.svg)](tests/)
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

**Start here:** [State and handoff](docs/STATE.md) · [Custom OS plan](docs/custom-os-plan.md) · [Full-access options](docs/research/08-full-access-options.md) · [Vision](docs/vision.md) · [Local UI/keyboard spike](docs/research/01-local-ui-and-keyboard.md) · [Recovery](docs/guides/recovery.md) · [Roadmap](docs/roadmap.md)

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

| Area | Status | Notes |
| :--- | :--- | :--- |
| Public research + USB root path | **Verified** | [philips-titanos-tools](https://github.com/abbguslof/philips-titanos-tools) |
| Persistent root | **Verified** | `customer_env.sh` hook, cold boot without USB |
| Local UI/keyboard inventory | **Verified (static)** | Native OSK, browser IME, offline launcher, `/swdl` overlay |
| E1 live state capture | **Verified** | `idtv`, `appmgr`, `weston`, `nbrowser`, `omi_worker` running; `/swdl` 726 MB free |
| Local UI as primary home | **OPEN** | The stock offline launcher works and is focused. The FreeTitan page is not yet the visible home; next is a relabeled runtime overlay (Track A+) or a NAM shortcut. Track B is blocked by NFSB RSA. |
| Local keyboard in a custom page | **OPEN** | The stock offline launcher accepts remote input; a custom page needs Track A+/NAM. |
| Dashboard | **Prototype** | `src/dashboard` (static, no external deps, `file://` safe); branding/date/credit/app tiles implemented. |
| Deploy/recovery tooling | **Prototype** | `tools/deploy_swdl.py`, `tools/capture_evidence.sh`, `tools/cdp_probe.py`, `tools/open_offline_launcher.c` |
| Browser CDP debug port | **Verified** | `:7788` reachable; Chrome 124; native UI + blank browser page target |
| Local page on panel | **Verified (temporary)** | The dashboard is visible when `nbrowser` is loaded over CDP and the cloud `browser.out` is stopped; remote input does not reach it. |
| Stock offline launcher + trigger | **Verified** | `0x74` to `/brctl_mq` opens it; local, focused, input works; no Pi-hole needed. |
| FreeTitan page | **OPEN** | Requires Track A+ relabeled overlay, NAM shortcut, or a native app. |
| Track B (modified NFSB image) | **BLOCKED** | NFSB SHA-256/verity + RSA-2048; kernel `nfsb_verify`; do not flash. |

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
