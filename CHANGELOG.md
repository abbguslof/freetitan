# Changelog

## Unreleased

- Add an optional NAM browser fallback for web app launches. The server tries
  the PHI hook first; when it cannot answer, the ARMHF `freetitan-nam` helper
  opens the URL through the TV's `libnam` `generic` shortcut. Build it with
  `arm-linux-gnueabihf-gcc` (or pass `--nam-helper`); without either the build
  warns and keeps the PHI path. Host tests cover the Go wrapper and the C
  helper against a fake `libnam.so`.
- Update the state docs for the replacement mainboard: it is set up on
  `TPN256E_V056.002.236.191`, USB-rooted, backed up read-only, and persistently
  rooted; the boot chain is stock. The original board remains in the XBoot loop.

## 0.4.0

- Block TitanOS telemetry, ACR, and the known ad-bidding hosts, not only the
  cloud home. The rule set is derived from the public smart-TV blocklist in
  `philips-titan-tools`.
- Replace the Online pill and the dot beside the wordmark with the clock, an
  optional weather line, and the TV's own app logos.
- Add 12/24-hour clocks, five date formats, custom backgrounds with one,
  shuffle, or ordered rotation (15 seconds to a day), and an optional weather
  badge.
- Type from the phone remote through a uinput virtual keyboard, so the
  keyboard works with the cloud UI blocked. Accented characters and emoji
  still use the TV's keyboard.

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
