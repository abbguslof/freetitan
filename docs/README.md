# Documentation Index

Status labels:

- **VERIFIED** — observed on the target hardware or checked against the shipped artifact.
- **INFERRED** — follows from evidence but not directly observed.
- **OPEN** — unresolved.
- **PLANNED** — design only; not implemented.

## Core

| Document | Status | Contents |
| :--- | :--- | :--- |
| [Vision](vision.md) | — | Goals, non-goals, acceptance criteria. |
| [Architecture](architecture.md) | — | Stock layers, seams, Phase 1 approach. |
| [Roadmap](roadmap.md) | — | Phase 0 -> Phase 3. |

## Research

| # | Document | Status | Contents |
| :-- | :--- | :--- | :--- |
| 01 | [Local UI and keyboard](research/01-local-ui-and-keyboard.md) | VERIFIED / OPEN | Native OSK, browser keyboard assets, offline launcher, `/swdl`, `/mtd_apdat/ui/page`. |
| 02 | [App framework](research/02-app-framework.md) | VERIFIED | `nvt.app.ini`, `idtv`, `nbrowser`, `webui`, browser shortcuts. |
| 03 | [Input path](research/03-input-path.md) | OPEN | Remote keys, native OSK, browser IME, focus/event flow. |
| 04 | [Telemetry and privacy](research/04-telemetry-and-privacy.md) | VERIFIED (from public repo) | What to block and what not to block. |
| 05 | [Recovery](research/05-recovery.md) | VERIFIED | USB root, persistence removal, `/swdl` restore. |
| 06 | [Open questions](research/06-open-questions.md) | OPEN | The experiments that decide the architecture. |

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
