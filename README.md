# Titan OS Local-First Custom OS (private)

Private research repo for a **local-first enhancement layer** on the Philips
`55PUS8000/12` (chassis `TPA256E`/`TPN256E`, Novatek `NT72690`, firmware
`TPA256E_V056.002.236.191`).

The goal is to keep the TV's normal functions and certified media pipeline
(tuner, HDMI, picture/audio processing, Widevine L1, hardware decode), while
removing bloat, adding local features, and making the TV private and fast.

This is **not** a full Linux replacement. The stock rootfs is a read-only
SquashFS inside an RSA/SHA-256 `NFSB` wrapper; replacing it would risk the DRM
and VPU path. The project uses the writable, vendor-supported seams instead:
`/mtd_rwarea/apdat/customer_env.sh`, `/swdl`, and the existing local
`idtv`/Opera UI and keyboard assets.

## Status

Phase 0: **local UI and keyboard research.** No custom UI is deployed yet. The
first milestone is a reversible proof that the native local UI and on-screen
keyboard can replace the cloud launcher without DNS tricks.

The public research repo is
[`philips-titan-tools`](https://github.com/abbguslof/philips-titan-tools). It
contains the root path, firmware format, JointSpace/SAM notes, and the verified
findings. This repo builds on top of it and does not duplicate the vendor
firmware.

## Project goals

- **Normal TV still works:** tuner, HDMI, picture modes, audio, Ambilight,
  remote, CEC, Widevine L1, and native streaming apps.
- **Local-first:** no TitanOS cloud dependency for the home UI, keyboard, or
  basic control.
- **Debloat:** remove telemetry, ad auctions, and unnecessary background work.
- **Features:** local dashboard, input remap, Stremio/Moonlight/AirPlay/HomeKit
  candidates, Ambilight/Hue tools.
- **Fast:** small TV-side footprint; no Electron/Go/Node unless necessary.
- **Private/secure:** block telemetry, keep credentials local, no remote
  listeners beyond what you explicitly start.
- **Reversible:** every experiment has a cold-boot/USB recovery path.

## Documentation

| Read this | Why |
| :--- | :--- |
| [Docs index](docs/README.md) | All docs and status labels |
| [Vision](docs/vision.md) | Goals, non-goals, success criteria |
| [Architecture](docs/architecture.md) | Stock layers, seams, Phase 1 approach |
| [Local UI and keyboard](docs/research/01-local-ui-and-keyboard.md) | The current research spike |
| [App framework](docs/research/02-app-framework.md) | `nvt.app.ini`, `idtv`, `nbrowser`, `/swdl` |
| [Input path](docs/research/03-input-path.md) | Remote keys, native OSK, browser IME |
| [Recovery](docs/guides/recovery.md) | USB root, persistence removal, `/swdl` restore |
| [Roadmap](docs/roadmap.md) | Phase 0 -> Phase 3 |
| [Decisions](docs/decisions/) | Why local-first, why `/swdl`, why no rootfs writes |

## Repository layout

```text
.
├── docs/                 vision, architecture, research, guides, decisions
├── src/
│   ├── dashboard/        local static dashboard prototype
│   └── services/         small TV-side services
├── tools/                deploy/bundle, recovery, capture, root tooling
│   └── research/         copies of the public research tools
├── payloads/             autoroot/persistence payloads (from the public repo)
├── samples/              small NVM/channel-map test fixtures
├── tests/                unit tests
├── assets/               gitignored: firmware, rootfs, apext0, raw evidence
└── .github/workflows/    CI
```

## Safety

- This repo is private and contains vendor firmware references only under
  `assets/` (gitignored). Do not publish `assets/`.
- Phase 1 does not write to the rootfs, bootloader, or eMMC.
- Keep the USB autoroot stick and a known-good NVM/EDID backup.
- Read [SECURITY.md](SECURITY.md) and [recovery](docs/guides/recovery.md) before
  changing anything on the TV.

## Tests

```bash
python3 -m pip install -r requirements.txt
python3 -m unittest discover tests
```
