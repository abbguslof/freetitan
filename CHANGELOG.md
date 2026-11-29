# Changelog

## 0.3.0

Privacy, security, and a real Home.

- Remove the old Cinema design and its review assets.
- Add a first-run access code with a same-site session on the TV.
- Add one-click install and restore for the native Home hook.
- Block the TitanOS cloud home by default for new installs.
- Add privacy and Home controls to the TV settings and the phone remote.
- Rewrite the README around plain-language benefits and current screenshots.
- Cut the image to about 23 MB.

## 0.2.0

The standalone release.

- New catalog-driven home at `/`, with the classic Cinema kept at
  `/cinema.html`.
- First-run wizard at `/setup/`.
- Phone remote at `/remote/`, a PWA for any phone.
- HomeKit bridge with a HAP Television.
- App catalog, capability contract, and web integrations for Jellyfin, Plex,
  Stremio, and Home Assistant.
- Cactarium-inspired FreeTitan server in `daemon/`, with the upstream MIT
  notice and a FreeTitan MQTT identity. The default MQTT prefix and Home
  Assistant identifiers now use `freetitan`; set `mqtt.prefix` to `cactarium`
  to keep old topics.
- Web apps built with Vite and TypeScript.
- Tests, CI, and docs updated.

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
- Cactarium-inspired server: JointSpace, telemetry, MQTT/Home Assistant, the
  TitanOS cloud-launcher block, and the PHI bridge.
- Optional Home hook and installer.
- Cinema dashboard, 50 generated scenes, and refreshed screenshots.
- Host tests, Go tests, CI, and release documentation.
