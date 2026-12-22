# Changelog

## Unreleased

- Add rectangular typographic banner icons for every seed app in
  `ui/tv/public/icons/banner/` and point catalog entries at them, so the
  pinned dock and app library show coloured app banners instead of letter
  marks. The build still stages the four stock firmware logos under `/icons/`
  for catalog entries that want them.
- Raise the first Home screen by 100px so the app library header and the top
  edge of its first row peek in at the bottom. Stack the top-right clock over
  the date in the corner and drop the old pill.
- Make the Home layout closer to tvOS and Hume: the first screen is a
  full-bleed banner with the focused app's featured title and one meta line
  at bottom-left, and the six-app glass dock at the bottom with icon-only
  cards and a 1.12x focus lift. The top bar now carries only the brand,
  optional weather, and a compact clock and date capsule. Pressing Down
  scrolls to the app library, where Search, Inputs, and More sit in the
  library header. Focused library rows scroll with margin so outlines are not
  clipped.
- Rework the Home around the Hume Launcher and Apple TV model: a focused app
  banner with rotating featured titles, a translucent pinned dock for the first
  six apps in `profile.apps`, and the full app library below. Add Search,
  Inputs, and More action buttons to the top-right cluster. Search filters the
  library by name, genre, tagline, and featured title. More holds hidden apps
  and TV tools. Inputs opens the TV input picker next to Search.
- Extend the app catalog with hero metadata and more services: `tagline`,
  `genre`, `accent`, `background`, `featured`, and an optional `web` fallback
  for native apps. Seed Netflix, YouTube, Prime Video, Disney+, Spotify, Apple
  TV, Rakuten TV, Crunchyroll, Red Bull TV, Plex, Jellyfin, HBO Max,
  Paramount+, Twitch, Deezer, Tidal, YouTube Music, and Kodi, and let
  `launch.go` open the web fallback through the NAM browser helper when the
  native launch fails.
- Polish the Home layout toward the Hume Launcher reference: the title sits
  above the glass dock, six large 5:3 app cards fill the dock with a 1.2x
  focus lift, the clock and weather share one small status capsule, the dock
  navigation is quieter, and the scrolling strips have room so focus rings are
  no longer clipped. Update the Home and Settings screenshots.
- Add a root-first row and tip to the README and docs index that point to the
  Philips Titan OS Toolkit when the TV is not rooted yet. Add a Support
  section to the end of the README and docs project links, matching the
  toolkit.
- Redesign the TV Home with a full-screen dusk scene and glass shelf. Apps use
  larger tiles (up to eight across), inputs use a compact secondary row, focus
  lifts with a white ring, and the dock is a quiet text bar. Outfit sets the
  display type and Manrope sets the interface type. The Settings dialog is now
  a two-column sheet with segmented controls, a grouped details panel, colour
  swatch labels, a dialog role, a live toast region, and reduced-motion rules.
  The built-in wallpaper `design/wallpapers/05.jpg` is replaced with a new
  generated dusk landscape.
- Redesign the setup wizard on a black canvas with progress bars, list-style
  choice rows, a two-column final step, white primary buttons, concise copy,
  and a `?mock` preview mode for docs and screenshots.
- Redesign the phone remote with a compact finger-sized D-pad, circular white
  OK control, segmented media row, cleaner volume control, collapsed detail
  cards, new accessible labels, and a fix for the `.app` wrapper style that
  stretched app buttons past the viewport. Update the remote PWA icon to the
  ring-and-dot mark.
- Update the README and docs screenshots, the repository banner, and the
  social preview to match the new Home, setup, remote, and settings screens.
  Add screenshot capture notes to `design/README.md`.
- Add full custom UI support. The server accepts `-custom-ui <dir>` and
  `freetitan-init` points it at `/swdl/freetitan/custom-ui`. When the
  directory has `index.html`, it replaces the built Home at `/` and
  `/launcher`, and its files win over same-path files in the built dashboard,
  with automatic fallback when a file is absent. Server routes stay intact.
  The server checks the directory on each request, so no reboot or rebuild is
  needed to switch. Add `/custom-ui.js` with the Home hook handshake, parent
  events, and API auth helper; add `examples/custom-ui/` and
  `tools/deploy_custom_ui.py`; and document the hook contract in
  `docs/guides/custom-ui.md`.
- Fix the docs workflow on repositories without GitHub Pages enabled. The
  build job checks the Pages API and skips configure and deploy steps until
  Pages is turned on, so `mkdocs build --strict` still runs on every push and
  pull request.
- Add a MkDocs Material documentation site, a Pages workflow, and a strict
  docs build with a new index, community page, FAQ, testing guide,
  configuration reference, and customisation and sharing guides.
- Add public-repo readiness files: a funding file, YAML issue forms, a full PR
  template, a publication audit, an accessibility record, and a Discussions
  setup guide.
- Add FreeTitan branding art: a repository banner, logo, and social preview in
  `assets/`.
- Make the first-run app selection fill the Home and All apps views in the
  chosen order. The wizard now lists only launchable apps.
- Fix stale docs and labels: remove a personal TV name from the state page,
  align the privacy wording with the telemetry-only block, and remove old
  references to Cactarium paths, `design/variants`, and the unused `levels/`
  path.
- Add an optional NAM browser fallback for web app launches. The server tries
  the PHI hook first; when it cannot answer, the ARMHF `freetitan-nam` helper
  opens the URL through the TV's `libnam` `generic` shortcut. Build it with
  `arm-linux-gnueabihf-gcc` (or pass `--nam-helper`); without either the build
  warns and keeps the PHI path. Host tests cover the Go wrapper and the C
  helper against a fake `libnam.so`.
- Update the state docs for the replacement mainboard: it is set up on
  `TPN256E_V056.002.236.191`, USB-rooted, backed up read-only, and persistently
  rooted; the boot chain is stock. The original board remains in the XBoot loop.
- Fix custom-rootfs boot on the stock enforcing policy: use the toolkit BusyBox
  `losetup` so the data image mounts read-write, and copy the stock
  `iptables`/`ip6tables` binaries into the data bin so firewall and telemetry
  rules apply inside the chroot.
- Fix network deploy stalls: keep the TV-side `nc` off the telnet PTY so it no
  longer consumes the shell marker line or truncates the SHA-256-verified push.
- Record FreeTitan 0.4.0 running on the replacement mainboard: rootfs, writable
  data, `:8088` server, `:51826` HomeKit listener, telemetry block, and web/API
  routes verified.
- Fix the first-run wizard with the TV remote: Enter/OK activates the focused
  button, Back/Escape returns, clicks move the focus ring, and the privacy/Home
  checkboxes are reachable and toggleable. The TV server trusts loopback API
  requests so the Home-hook iframe is signed in after a phone setup even though
  a `SameSite` cookie is not sent from the `file://` PHI page; LAN clients keep
  requiring the access code.
- Stop blocking the whole `titanos.tv` suffix: `app.titanos.tv` stays reachable
  so NetTV sign-up and Wi-Fi setup finish. Telemetry/ACR/ad hosts stay blocked;
  old suffix rules are removed on start, and the Home hook keeps the cloud home
  off screen.
- Keep the Home hook open: the TV dashboard now sends the `ready` and 2 second
  `alive` messages that `phi-hook.js` requires. Without them the hook timed out
  after 3.5 seconds and bounced back to the TitanOS dashboard. Verified in the
  TV browser with an iframe wrapper: `ready` and two `alive` messages arrived.
- Document the local-first direction and the next phases in the roadmap:
  remove the vendor web path, add local Wi-Fi and settings, reach dashboard
  parity, and add UX work including pointer states, motion, and a burn-in safe
  screensaver.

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
