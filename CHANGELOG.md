# Changelog

## Unreleased

- Fix D-pad navigation in the Home overlays. All five tools in **More** are
  reachable. In **Settings**, Up and Down stay in one column, and Left and Right
  cross between columns. Hidden controls no longer take focus. Down from the
  search field moves to the first result.
- **Server settings** and **Phone remote** no longer replace the Home on the TV.
  The TV shows the address to open on a phone or computer. A desktop browser
  opens a new tab.
- Block telemetry and ad hosts when the network adds a search suffix to DNS
  names (`host.domain.home`). An upgrade removes the 0.4 DNS rules.
- Surface the existing MQTT and Home Assistant bridge across the product. The
  setup wizard has a **Smart home** step for an optional MQTT broker, the phone
  remote has a **Home Assistant & MQTT** card, TV Settings shows the bridge
  state, and `/admin/` keeps the detailed MQTT form. Add a smart home guide that
  covers HomeKit, Home Assistant discovery, the entity list, and raw MQTT topics
  for openHAB, Homey, Node-RED, and other platforms.
- Load the built-in default Home on a double Home press at
  `/launcher?default=1`, even when a custom UI is installed. This bypasses a
  custom UI without resetting settings or moving it away.
- Split the Default Home controls into two actions. **Go to default Home** in
  TV Settings and the phone remote loads the built-in Home once, backed by
  `POST /api/home/default`. **Reset default Home** asks for confirmation, then
  restores the default accent, clock, dock order, wallpaper, and weather and
  moves a custom UI directory to `custom-ui.removed-<timestamp>` through
  `POST /api/home/reset`. A reset keeps the TV name, network name, audio
  preference, privacy block, integrations, access code, and HomeKit settings.
- Rewrite the README and docs front pages for a uniform voice with the
  toolkit: the benefits are a readable list instead of a cramped table, the
  phone remote is described as an addition to the TV remote, and both repos
  use the same sister-project badge, relationship section, and report routing.
- Rewrite `STATE.md` and the README status around what works, what is
  experimental, and what is still open. Remove the board-swap history and the
  stale replacement-board references across the docs.
- Rewrite the roadmap around five concrete milestones: finish the built-in
  Home, check the daily flow on the TV, remove the vendor web path, make
  sharing useful, and harden for release.
- Widen the docs site content area so tables and long sections read better,
  and fix stale wording in the architecture, compatibility, server, and
  troubleshooting pages.
- Mark the repository as an experimental work in progress in the README, docs
  site, state page, contributing guide, setup wizard, and community docs. Note
  that custom app support and correct banner artwork are still being worked on,
  and that the shipped app icons are placeholders.
- Reshape the Home toward Apple TV and Hume Launcher: the first screen is a
  full-bleed focused app banner with a rotating featured title, one meta line,
  one summary line, and indicator dots. A translucent glass dock holds the
  first six ids in `profile.apps` as 5:3 banner cards at the bottom of the
  screen with a 1.12x focus lift. The top bar keeps only the brand, optional
  weather, and a right-aligned clock with the date to its left, a subtle
  divider, and centered alignment.
- Let the first Home screen stop 100px above the app library so the library
  header and the top edge of its first row peek in. Pressing Down from the
  dock scrolls to the library, where Search, Inputs, and More sit in the header
  with scroll margin so focused rows are not clipped. Search filters by label,
  genre, tagline, and featured title; More holds hidden apps and TV tools.
- Add 24 placeholder banner icons in `ui/tv/public/icons/banner/`: 600x360
  typographic app names in Outfit on each app's accent colour. Seed catalog and
  mock entries point at `/icons/banner/<id>.jpg`, and the dock, app library,
  search results, More sheet, setup chips, and setup dock preview use them. The
  build still stages the four stock firmware logos under `/icons/` for entries
  that point at them; apps without an icon fall back to an accent-tinted letter
  mark.
- Extend the seed catalog and Go validation with `tagline`, `genre`, `accent`,
  `background`, `featured`, `icon`, and an optional `web` fallback URL. Seed
  Netflix, YouTube, Prime Video, Disney+, Spotify, Apple TV, Rakuten TV,
  Crunchyroll, Red Bull TV, Plex, Jellyfin, HBO Max, Paramount+, Twitch, Deezer,
  Tidal, YouTube Music, Kodi, and the web integrations. Native launches try
  PHI first; when that fails, `launch.go` opens the `web` URL through the NAM
  browser helper. Add an optional NAM helper build path and host tests for the
  Go wrapper and C helper against a fake `libnam.so`.
- Rework the setup wizard on a black canvas with progress marks, list-style
  choices, a two-column final step, white primary buttons, and `?mock` preview
  mode. Replace the open-ended app picker with a focused **Pick your dock**
  step: choose up to six apps, see them in a live six-slot dock preview, get
  numbered dock order badges, and see a notice when the dock is full. Every
  app stays in All apps, placeholder banner icons appear on each row, and only
  the dock selection is saved to `profile.apps`. The finish summary lists the
  dock apps and library count. The colour preview matches the Home clock with
  the date left of the time and a subtle divider, and welcome and finish show
  an experimental notice.
- Redesign the phone remote with a compact finger-sized D-pad, circular white
  OK control, segmented media row, cleaner volume control, collapsed detail
  cards, new accessible labels, an updated PWA icon, and a fix for the `.app`
  wrapper that stretched app buttons past the viewport.
- Redesign the Home and Settings on a new generated dusk wallpaper
  (`design/wallpapers/05.jpg`), Outfit display type, Manrope interface type,
  glass surfaces, white focus rings, and reduced-motion rules. The Settings
  dialog is a two-column sheet with segmented controls, grouped details,
  colour swatch labels, a dialog role, and a live toast region.
- Add full custom UI support. The server accepts `-custom-ui <dir>` and
  `freetitan-init` points it at `/swdl/freetitan/custom-ui`. When the directory
  has `index.html`, it replaces the built Home at `/` and `/launcher`, and its
  files win over same-path dashboard files, with fallback when a file is
  absent. Server routes stay intact and the directory is checked per request.
  Add `/custom-ui.js` with the Home hook handshake, parent events, and API auth
  helper; add `examples/custom-ui/` and `tools/deploy_custom_ui.py`; document
  the hook contract in `docs/guides/custom-ui.md`.
- Add community files and templates: YAML issue forms for bugs, hardware
  reports, and feature requests; Discussions templates for Q&A, Show and tell,
  and Ideas; a chooser config with a toolkit link for root and recovery reports
  and a private vulnerability link; a full PR template; funding, code of
  conduct, security, accessibility, and publication audit pages; and a
  community guide with categories and support boundaries.
- Add a MkDocs Material docs site at `https://abbguslof.github.io/freetitan/`
  with a strict build, a Pages workflow that skips deploy until Pages is
  enabled, and guides for install, customisation, custom UI, sharing, FAQ,
  testing, configuration, and recovery.
- Add FreeTitan branding art and refresh screenshots. `assets/banner.svg` and
  `assets/social-preview.png` show the current Home with the app banner,
  bottom dock, and library peek. Update `design/home.png`,
  `design/setup.png`, and `design/settings.png`; document the exact capture
  viewports and mock URLs in `design/README.md` and asset provenance in
  `design/PROVENANCE.md`.
- Add root-first README and docs index links that point to the Philips Titan OS
  Toolkit when the TV is not rooted yet, and add a Support section matching the
  toolkit.
- Fix the first-run app selection so the Home and All apps views honour the
  chosen ids and order, and run the wizard's app list from the live catalog.
- Fix wizard controls for the TV remote: Enter/OK activates the focused control,
  Back/Escape returns, clicks move the focus ring, and the privacy and Home
  checkboxes are reachable and toggleable.
- Update the state docs for the replacement mainboard on
  `TPN256E_V056.002.236.191`: USB-rooted, backed up read-only, persistently
  rooted, with the boot chain stock. Record the first-run setup fixes, loopback
  trust for the TV Home iframe, `app.titanos.tv` reachability for Wi-Fi setup,
  and the `ready`/`alive` heartbeat that keeps `phi-hook.js` from bouncing back
  to Titan OS.
- Fix custom-rootfs boot on the stock enforcing policy: use the toolkit BusyBox
  `losetup` so the data image mounts read-write, and copy the stock
  `iptables`/`ip6tables` binaries into the data bin so firewall and telemetry
  rules apply inside the chroot.
- Fix network deploy stalls: keep the TV-side `nc` off the telnet PTY so it no
  longer consumes the shell marker line or truncates the SHA-256-verified push.
- Remove stale docs and labels: a personal TV name in the state page, old
  references to Cactarium paths, `design/variants`, and the unused `levels/`
  path.

## 0.4.0

- Block Titan OS telemetry, ACR, and the known ad-bidding hosts, not only the
  cloud home. The rule set is derived from the public smart-TV blocklist in
  `philips-titanos-tools`.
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
- Block the Titan OS cloud home by default for new installs.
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
  Titan OS cloud-launcher block, and the PHI bridge.
- Optional Home hook and installer.
- Cinema dashboard, 50 generated scenes, and refreshed screenshots.
- Host tests, Go tests, CI, and release documentation.
