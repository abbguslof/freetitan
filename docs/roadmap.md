# Roadmap

FreeTitan is the product layer for a rooted Philips Titan OS TV. The [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools) owns root, persistence, recovery, and model research. This repo owns the local server, dashboard, phone remote, and integrations. The two repos stay separate.

## Direction

Build a local-first TV. FreeTitan Home is the screen, the FreeTitan server runs on the TV, and the vendor cloud dashboard and forced NetTV sign-up stay out of the way. The TV keeps its tuner, HDMI, picture, audio, Ambilight, certified DRM, and hardware decode.

## Shipped in 0.4.x

- Custom rootfs, writable data image, USB and network deploy, and SHA-256 verification.
- FreeTitan server: JointSpace, telemetry, MQTT and Home Assistant, PHI bridge, catalog, capability contract, integrations, HomeKit, and admin page.
- Local dashboard at `/`, setup wizard at `/setup/`, phone remote at `/remote/`.
- Home hook install, native PHI mount, loopback sign-in for the TV iframe, and ready/alive heartbeat from the dashboard.
- TV remote input in setup: Enter/OK, Back, focus movement, and checkbox toggles.
- Telemetry, ACR, and ad-host block with legacy rule cleanup.
- Host tests, Go tests, UI builds, CI, and docs.

## Next

### 1. Make Home hold

- Confirm on the TV that the Home key keeps FreeTitan visible. The dashboard iframe now sends `ready` and a 2 second `alive` heartbeat; verify the PHI overlay on hardware.
- Keep one deliberate escape: double Home opens the stock UI, single Home returns to FreeTitan.
- Replace the fallback path. If the daemon is down, show a local retry or settings screen instead of the vendor dashboard.
- Remove timing assumptions in `phi-hook.js` as hardware testing finds them.

### 2. Remove the vendor web path

- Replace stock handoffs for Home, Apps, Inputs, Settings, Sources, TV Guide, and Media with local screens.
- Add local Wi-Fi and network setup so stock NetTV sign-up is not needed to connect the TV.
- Decide the `app.titanos.tv` policy. Keep it reachable only where stock Wi-Fi or settings need it, then test blocking it and record the failure modes.
- Trim vendor boot services and browser preloads that the local layer covers.
- Keep vendor apps that need certified DRM and launch them from FreeTitan.

### 3. Reach local dashboard parity

- Settings for network, inputs, picture and audio presets where the TV exposes them, time and locale, apps, Ambilight, power, and updates.
- App manager for native apps, web apps, launch and return flow, and the NAM browser fallback.
- Streaming apps: Netflix, YouTube, Prime Video, Disney+ through their native apps; Stremio, Jellyfin, Plex, and Home Assistant through web or native handoffs. Test sign-in, playback, and return to Home.
- Phone remote: full keyboard, text entry, navigation, and pairing.
- Offline behavior when the LAN or WAN drops.

### 4. Improve UX and motion

- One focus model across setup, Home, remote, and admin. Make focus visible for remote and pointer input.
- Add motion tokens and transitions. Respect reduced motion.
- Add screensaver and burn-in protection: idle clock, dimming, and pixel shift. Never leave bright static bars on screen.
- Add pointer hover and click states for phone and browser. Keep controls consistent across screens.
- Polish typography, spacing, icons, errors, empty states, and loading states.
- Check contrast, labels, focus order, and hidden actions.

### 5. Ship and recover

- Reproducible builds, install and upgrade flow, rollback, backups, and a hardware test matrix.
- Keep docs, state, screenshots, and release notes current.

## Later: deeper custom OS

The current runtime is a chroot on top of stock userspace. A true PID 1, kernel, or boot-chain replacement needs signed and encrypted boot-chain access plus a proven recovery path. Do not start boot-area work until the toolkit documents recovery. Preserve the certified DRM, tuner, HDMI, and Ambilight stack.

## Guardrails

- No eMMC, boot-area, or NFSB writes without the toolkit recovery gate.
- No vendor firmware or secrets in the repo.
- No forced cloud account, dashboard, or ad feed.
- Keep repo scope separate from the toolkit. Link across, do not merge.
