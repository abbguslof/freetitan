# Documentation Index

Status labels:

- **VERIFIED** — observed on the target hardware or checked against the shipped artifact.
- **INFERRED** — follows from evidence but not directly observed.
- **OPEN** — unresolved.
- **PLANNED** — design only; not implemented.

## Core

| Document | Status | Contents |
| :--- | :--- | :--- |
| [Full-control report](FULL-CONTROL-REPORT.md) | **HANDOFF** | Firmware, boot, cloud TitanOS, keyboard, SELinux, kernel, limits, and cloud-free options. |
| [State and handoff](STATE.md) | **HANDOFF** | Current TV/repo state, backups, findings, next actions, recovery. |
| [Custom OS plan](custom-os-plan.md) | **PLAN** | Debloat/removal strategy, local home, input path, network allowlist, phased roadmap. |
| [Vision](vision.md) | — | Goals, non-goals, acceptance criteria. |
| [Architecture](architecture.md) | — | Stock layers, seams, Phase 1 approach. |
| [Roadmap](roadmap.md) | — | Phase 0 -> Phase 3. |

## Design

| Document | Status | Contents |
| :--- | :--- | :--- |
| [Dashboard design](dashboard-design.md) | **PLANNED** | Approved Cinema look, design tokens, screen anatomy, panel patterns, Settings blueprint. |

## Research

| # | Document | Status | Contents |
| :-- | :--- | :--- | :--- |
| 01 | [Local UI and keyboard](research/01-local-ui-and-keyboard.md) | VERIFIED / OPEN | Native OSK, browser keyboard assets, offline launcher, `/swdl`, `/mtd_apdat/ui/page`. |
| 02 | [App framework](research/02-app-framework.md) | VERIFIED | `nvt.app.ini`, `idtv`, `nbrowser`, `webui`, browser shortcuts. |
| 03 | [Input path](research/03-input-path.md) | OPEN | Remote keys, native OSK, browser IME, focus/event flow. |
| 04 | [Telemetry and privacy](research/04-telemetry-and-privacy.md) | VERIFIED (from public repo) | What to block and what not to block. |
| 05 | [Recovery](research/05-recovery.md) | VERIFIED | USB root, persistence removal, `/swdl` restore. |
| 06 | [Open questions](research/06-open-questions.md) | OPEN | The experiments that decide the architecture. |
| 07 | [Track B audit: NFSB](research/07-track-b-nfsb.md) | BLOCKED | NFSB RSA/verity, A/B slots, raw backups; do not flash a modified image. |
| 08 | [Full-access options](research/08-full-access-options.md) | ASSESSMENT | Track A/A+/A++/native/Track B/kernel options, time estimates, recommended sequence. |

## Guides

| Guide | Use it when |
| :--- | :--- |
| [Dev setup](guides/dev-setup.md) | First clone, tests, tools. |
| [Local UI PoC](guides/local-ui-poc.md) | You are testing the local UI/keyboard hypothesis. |
| [Deploy to `/swdl`](guides/deploy-to-swdl.md) | You are staging a UI/browser payload safely. |
| [Recovery](guides/recovery.md) | Something broke; get back to stock. |

## Decisions

- [0001: local-first shim, not a full distro](decisions/0001-local-first-shim.md)
- [0002: `/swdl` and `customer_env.sh` are the seams](decisions/0002-swdl-and-customer-env.md)
- [0003: preserve the stock TV and DRM path](decisions/0003-preserve-stock-tv.md)
- [0004: solve the local keyboard/input path first](decisions/0004-local-keyboard-first.md)
- [0005: use the stock offline launcher, not a browser directory overlay](decisions/0005-stock-offline-launcher.md)
- [0006: do not flash modified NFSB app images](decisions/0006-track-b-nfsb-blocked.md)
