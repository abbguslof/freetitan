# Roadmap

The detailed working plan — debloat matrix, local home/input path, network
policy, and phases — is in [custom-os-plan.md](custom-os-plan.md). This file is
the short phase summary.

## Phase 0 — Local UI and keyboard proof (verified 2026-10-31)

- [DONE] Mapped `idtv`/`nbrowser`/`webui` startup and home selection.
- [DONE] Local UI: FreeTitan in the stock offline launcher via the `/swdl`
  app copy; boot trigger; remote input works.
- [OPEN] Local keyboard/OSK in a local text field.
- [DONE] Deploy/restore tooling: `tools/opera_overlay.sh`,
  `tools/freetitan_boot.sh`.
- Exit criteria: local UI works; keyboard and the cloud-home removal remain.

## Phase 1 — Stable local TV

- [DONE] Cloud home blocked at the Pi-hole; FreeTitan opens at boot.
- [OPEN] Home still shows the ~2-minute cloud retry before FreeTitan. Set the
  Pi-hole blocking mode to NXDOMAIN/fast-fail or extend the loading watcher.
- [DONE] Local dashboard/home with Watch TV, HDMI/Sources, Settings, Apps, and
  streaming apps; the native bridge was tested.
- [DONE] Debloat via the appmgr data seam (`/swdl/data` custom `nvt.app.ini`);
  voice supervisor; update payload/DB renamed or removed.
- [OPEN] Local keyboard (the `nbrowser` IME assets are not triggered; native
  app/IME protocol next) and the local app manager.
- [DONE] Telemetry/ACR/voice app flags disabled through the custom manifest.
- [OPEN] Input remap for sponsored keys; Settings page cleanup.
- [DONE] Service supervisor/boot log and persistent root.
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
