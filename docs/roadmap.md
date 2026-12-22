# Roadmap

FreeTitan is an experimental preview. The
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
owns root, persistence, recovery, and model research. This repo owns the local
server, Home, phone remote, setup wizard, integrations, and the community
setup format.

## Done in 0.4.x

- Custom rootfs, writable data image, USB and network deploy, and SHA-256
  verification.
- FreeTitan server: JointSpace, telemetry, MQTT and Home Assistant discovery,
  PHI bridge, catalog, capability contract, integrations, HomeKit, and admin
  page.
- Smart home setup: HomeKit code plus optional MQTT broker fields in the setup
  wizard, phone remote, TV Settings status, and admin page. Home Assistant
  discovers the TV; other MQTT smart homes can use the same topics.
- Local Home at `/`, setup wizard at `/setup/`, phone remote at `/remote/`.
- Home hook install, native PHI mount, loopback sign-in for the TV iframe, and
  the `ready`/`alive` heartbeat.
- TV remote input in setup: Enter/OK, Back, focus movement, and checkbox and
  chip activation.
- Telemetry, ACR, and ad-host block with legacy rule cleanup.
- Accent colours, 12/24-hour clocks, five date formats, custom backgrounds,
  optional weather, dock selection, and integration URLs.
- Full custom UI override in `/swdl/freetitan/custom-ui/`, with `/custom-ui.js`,
  an example, a deploy tool, and **Go to default Home** and **Reset default
  Home** in TV Settings and the phone remote.
- Host tests, Go tests, UI builds, CI, and docs.

## Next

### 1. Finish the built-in Home

- [x] Split the Home escape into two actions: **Go to default Home** opens the
  built-in Home once, and **Reset default Home** restores the default look,
  dock order, background, and weather and moves a custom UI directory to a
  backup folder after a confirmation warning.
- [x] Make a double Home press load the built-in default Home at
  `/launcher?default=1`, bypassing a custom UI without resetting settings.
- [ ] Verify Go to default Home and Reset default Home on the TV with a broken
  custom UI and confirm the backup folder appears.
- [ ] Confirm the Home hook keeps FreeTitan on screen and double Home opens the
  built-in default Home on the TV.
- [ ] Replace the vendor dashboard fallback with a local retry page when the
  daemon is down.
- [ ] Remove the remaining timing assumptions in `phi-hook.js` as TV testing
  finds them.
- [ ] Replace placeholder banner icons with correct artwork.
- [ ] Finish custom app support: add local apps, upload icons, and test launch
  targets per model.

### 2. Check the daily flow on the TV

- [ ] Confirm Wi-Fi setup finishes without the "signing up" spinner.
- [ ] Test the phone remote on iPhone and Android, including the access code,
  keyboard, launch, and restart.
- [ ] Pair HomeKit with an iPhone and verify power, volume, mute, TV, and HDMI
  inputs.
- [ ] Connect the MQTT bridge to a real broker and verify Home Assistant
  discovery, entities, and commands on the TV.
- [ ] Verify web launch through the PHI bridge and the NAM fallback.
- [ ] Check AirPlay, Cast, native app launch, and return to Home.
- [ ] Record results in [State](https://github.com/abbguslof/freetitan/blob/main/STATE.md)
  and [Compatibility](COMPATIBILITY.md).

### 3. Remove the vendor web path

- [ ] Replace stock handoffs for Home, Apps, Inputs, Settings, Sources, TV
  Guide, and Media with local screens.
- [ ] Add local network settings so stock NetTV sign-up is optional.
- [ ] Test the `app.titanos.tv` block policy and record each failure mode.
- [ ] Trim vendor boot services and browser preloads that the local layer
  covers.
- [ ] Keep vendor apps that need certified DRM and launch them from FreeTitan.

### 4. Make sharing useful

- [ ] Add profile export and import to TV Settings and the phone remote.
- [ ] Add a profile preview and a reset action for shared profiles.
- [ ] Open a gallery of owner profiles and themes in Discussions, with fields
  for licence and credit.
- [ ] Define a wallpaper pack flow and document the accepted image licences.
- [ ] Document a catalog contribution flow with tested target names for each
  model.
- [ ] Keep sharing in GitHub Discussions and pull requests. Do not add a hosted
  account or analytics service.

### 5. Harden and ship

- [ ] Reproducible builds, an upgrade path, rollback, and data backups.
- [ ] Add a hardware test matrix to the release checklist.
- [ ] Keep docs, state, screenshots, the docs site, and release notes current.

## Later: deeper custom OS

The current runtime is a chroot on top of stock userspace. A PID 1, kernel, or
boot-chain replacement needs signed boot-chain access and a proven recovery
path. Do not start boot-area work until the toolkit documents recovery. Keep
the certified DRM, tuner, HDMI, and Ambilight stack.

## Guardrails

- No eMMC, boot-area, or NFSB writes without the toolkit recovery gate.
- No vendor firmware, secrets, real device identifiers, or credentials in the
  repo or in shared profiles.
- No forced cloud account, dashboard, or ad feed.
- No hosted FreeTitan account or telemetry for community features.
- Keep the repo scope separate from the toolkit. Link across; do not merge.
