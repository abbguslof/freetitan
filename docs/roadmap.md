# Roadmap

FreeTitan ships the local layer after root: custom userspace, server, new home,
phone remote, HomeKit, and integrations. The root path and recovery stay in the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).

## Shipped

- Full custom rootfs and writable data image.
- Boot hook with a kill switch and hook backups.
- USB and network deploy with SHA-256 verification and data preservation.
- Cactarium-inspired FreeTitan server: JointSpace, telemetry, MQTT/Home
  Assistant, PHI bridge, catalog, capability contract, and integrations.
- Catalog-driven home at `/`, with an access code, cloud-home block, and one-click Home install.
- First-run wizard at `/setup/` and phone remote at `/remote/`.
- HomeKit bridge.
- Optional Home hook.
- Host tests, Go tests, web app builds, CI, and release docs.

## Next

- Install FreeTitan on the rooted replacement mainboard, then re-run the hardware checks.
- Pair HomeKit and confirm AirPlay and Cast on the new board.
- Run the Home hook and web integration launch on the TV.
- Use the level-3.5 runtime capabilities for hardware control through the
  capability contract.
- Keep the boot chain stock. A custom kernel or PID-1 rootfs replacement needs
  a proven recovery path first.

## Not planned

- A jailbreak or root path. Use the toolkit.
- A modified NFSB, bootloader, or eMMC boot-area write.
- A full Debian/Arch replacement that loses the certified DRM, VPU, or tuner
  stack.
