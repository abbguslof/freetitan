# Roadmap

FreeTitan ships the custom userspace, the local server, and the Cinema
dashboard. The root path and recovery stay in the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).

## Shipped

- Full custom rootfs and writable data image.
- Boot hook with a kill switch and hook backups.
- USB and network deploy with SHA-256 verification and data preservation.
- Cinema dashboard, 50 generated scenes, and the `/admin/` setup page.
- Vendored Cactarium engine: JointSpace, telemetry, MQTT/Home Assistant, PHI
  bridge.
- Optional Home hook.
- Host tests, Go tests, CI, and release documentation.

## Next

- Verify the Home hook and live Cinema actions on the lab unit.
- Add local packages under `/usr/local` and extend `freetitan-init`.
- Run the live server on a second model and record the result.
- Keep the boot chain stock. A custom kernel or PID-1 rootfs replacement needs
  a proven recovery path first.

## Not planned

- A jailbreak or root path. Use the toolkit.
- A modified NFSB, bootloader, or eMMC boot-area write.
- A full Debian/Arch replacement that loses the certified DRM, VPU, or tuner
  stack.
