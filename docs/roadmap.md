# Roadmap

The detailed working plan — debloat matrix, local home/input path, network
policy, and phases — is in [custom-os-plan.md](custom-os-plan.md). This file is
the short phase summary.

## Phase 0 — Local UI and keyboard proof (current)

- Map the `idtv`/`nbrowser`/`webui` startup and home selection.
- Prove the native OSK or the browser's local IME in a local page.
- Decide between the native `idtv` launcher, the browser `offlinelauncher`, and
  a small local page.
- Build a deploy/restore script for `/swdl` and `customer_env.sh`.
- Exit criteria: local UI + local keyboard on screen, no DNS/TitanOS hijack,
  recovery verified.

## Phase 1 — Stable local TV

- Local dashboard/home with Watch TV, HDMI, Sources, Settings, Apps.
- Telemetry/ad sink that does not break the local UI.
- Input remap for sponsored keys.
- Service supervisor and boot log.
- Persistent root and recovery drill.
- Exit: acceptance criteria in [vision](vision.md).

## Phase 2 — Media and companions

- Local media/streaming path (Stremio or equivalent) with hardware decode.
- Moonlight/Arch game streaming with input and picture-mode switching.
- AirPlay/HomeKit bridge, if the local UI/keyboard path is stable.
- Ambilight/Hue/WLED forwarding.

## Phase 3 — Deeper integration

- Overlayfs/read-write rootfs only if a feature genuinely needs it.
- Custom boot/UI replacement that preserves DRM/VPU.
- Performance and power tuning.
- Anything that touches the boot chain requires a proven unbrick story first.
