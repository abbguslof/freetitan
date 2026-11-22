# Changelog

## 0.1.0

First public release.

- Custom rootfs build from the stock userland, the FreeTitan overlay, and the
  Cinema dashboard.
- Writable ext4 data image over `/etc`, `/var`, `/home`, `/root`, `/opt`, and
  `/usr/local`.
- Boot hook with a kill switch, hook backups, and stock exec binds.
- USB installer with SHA-256 verification, atomic writes, and data-image
  preservation.
- Network deploy with resumable transfer, SHA-256 verification, and a
  TV-only push listener.
- `freetitan-init` service control, server supervision, and the BusyBox httpd
  fallback.
- Vendored Cactarium server: JointSpace, telemetry, MQTT/Home Assistant, the
  TitanOS cloud-launcher block, and the PHI bridge.
- Optional Home hook and installer.
- Cinema dashboard, 50 generated scenes, and refreshed screenshots.
- Host tests, Go tests, CI, and release documentation.
