# Roadmap

FreeTitan is the product layer for a rooted Philips Titan OS TV. The
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
owns root, persistence, recovery, and model research. This repo owns the local
server, Home, phone remote, setup wizard, integrations, and the community
setup format. The two repos stay separate.

## Direction

Build a local-first TV that its owner can shape. FreeTitan Home is the screen,
the FreeTitan server runs on the TV, and the vendor cloud dashboard and forced
NetTV sign-up stay out of the way. The TV keeps its tuner, HDMI, picture,
audio, Ambilight, certified DRM, and hardware decode.

Owners should be able to change the look, apps, and behaviour without a fork,
edit the source when they want more, and share a safe profile or theme with
other owners.

## Shipped in 0.4.x

- Custom rootfs, writable data image, USB and network deploy, and SHA-256
  verification.
- FreeTitan server: JointSpace, telemetry, MQTT and Home Assistant, PHI
  bridge, catalog, capability contract, integrations, HomeKit, and admin page.
- Local Home at `/`, setup wizard at `/setup/`, phone remote at `/remote/`.
- Home hook install, native PHI mount, loopback sign-in for the TV iframe, and
  ready/alive heartbeat from Home.
- TV remote input in setup: Enter/OK, Back, focus movement, and checkbox
  toggles.
- Telemetry, ACR, and ad-host block with legacy rule cleanup.
- Accent colours, 12/24-hour clocks, five date formats, custom backgrounds with
  static, shuffle, and ordered rotation, optional weather, app selection, and
  integration URLs.
- Full custom UI override: HTML, CSS, JS, and assets in
  `/swdl/freetitan/custom-ui/` replace Home at `/` and `/launcher` without a
  rebuild, with the Home hook helper, an example, and a deploy tool.
- Host tests, Go tests, UI builds, CI, and docs.

## Next

### 1. Make Home hold

- Confirm on the TV that the Home key keeps FreeTitan visible. Home now sends
  `ready` and a 2 second `alive` heartbeat; verify the PHI overlay on hardware.
- Keep one deliberate escape: double Home opens the stock UI, single Home
  returns to FreeTitan.
- Replace the fallback path. If the daemon is down, show a local retry or
  settings screen instead of the vendor dashboard.
- Remove timing assumptions in `phi-hook.js` as hardware testing finds them.

### 2. Remove the vendor web path

- Replace stock handoffs for Home, Apps, Inputs, Settings, Sources, TV Guide,
  and Media with local screens.
- Add local Wi-Fi and network setup so stock NetTV sign-up is not needed to
  connect the TV.
- Decide the `app.titanos.tv` policy. Keep it reachable only where stock Wi-Fi
  or settings need it, then test blocking it and record the failure modes.
- Trim vendor boot services and browser preloads that the local layer covers.
- Keep vendor apps that need certified DRM and launch them from FreeTitan.

### 3. Reach local Home parity

- Settings for network, inputs, picture and audio presets where the TV exposes
  them, time and locale, apps, Ambilight, power, and updates.
- App manager for native apps, web apps, launch and return flow, and the NAM
  browser fallback.
- Streaming apps: Netflix, YouTube, Prime Video, Disney+ through their native
  apps; Stremio, Jellyfin, Plex, and Home Assistant through web or native
  handoffs. Test sign-in, playback, and return to Home.
- Phone remote: full keyboard, text entry, navigation, and pairing.
- Offline behavior when the LAN or WAN drops.

### 4. Make it yours and share it

- Add built-in export and import for a sanitised Home profile: accent, clock,
  date, app ids, background mode and interval, and optional wallpaper bundle.
  Keep credentials, tokens, integration URLs, and weather coordinates out by
  default. The format is defined in
  [Share your setup](guides/share.md) and
  [decision 0008](decisions/0008-share-sanitised-profiles.md).
- Add a profile preview and reset in TV Settings and the phone remote.
- Add a gallery of owner profiles and themes in the repository or Discussions,
  with a licence and credit field for each entry.
- Add a community wallpaper pack flow and document which image licences are
  accepted.
- Document a catalog contribution flow with tested target names for each model.
- Keep the daemon free of a hosted service and third-party analytics. Sharing
  stays in GitHub Discussions and pull requests until the format has real use.

### 5. Improve UX and motion

- One focus model across setup, Home, remote, and admin. Make focus visible for
  remote and pointer input.
- Add motion tokens and transitions. Respect reduced motion across all apps.
- Add screensaver and burn-in protection: idle clock, dimming, and pixel shift.
  Never leave bright static bars on screen.
- Add pointer hover and click states for phone and browser. Keep controls
  consistent across screens.
- Polish typography, spacing, icons, errors, empty states, and loading states.
- Check contrast, labels, focus order, and hidden actions. Track the open items
  in [ACCESSIBILITY.md](https://github.com/abbguslof/freetitan/blob/main/ACCESSIBILITY.md).

### 6. Ship and recover

- Reproducible builds, install and upgrade flow, rollback, backups, and a
  hardware test matrix.
- Keep docs, state, screenshots, docs site, and release notes current.

## Later: deeper custom OS

The current runtime is a chroot on top of stock userspace. A true PID 1,
kernel, or boot-chain replacement needs signed and encrypted boot-chain access
plus a proven recovery path. Do not start boot-area work until the toolkit
documents recovery. Preserve the certified DRM, tuner, HDMI, and Ambilight
stack.

## Guardrails

- No eMMC, boot-area, or NFSB writes without the toolkit recovery gate.
- No vendor firmware, secrets, real device identifiers, or credentials in the
  repo or in shared profiles.
- No forced cloud account, dashboard, or ad feed.
- No hosted FreeTitan account or telemetry for community features.
- Keep repo scope separate from the toolkit. Link across, do not merge.
