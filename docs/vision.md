# Vision

FreeTitan gives a rooted Philips Titan OS TV a local home, server, phone
remote, and integrations. The root path and recovery stay in the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools);
this repo owns the product layer.

## Goals

1. Keep the TV hardware working: tuner, HDMI, picture, audio, Ambilight,
   remote, CEC, certified DRM, and hardware decode.
2. Make FreeTitan Home the screen for normal use. The vendor cloud dashboard
   stays out of the way.
3. Run the home and server on the TV, with phone control and Apple Home as
   extras.
4. Make setup and daily use work without a forced vendor account, cloud
   sign-up, or ad feed.
5. Let owners change the look, app set, backgrounds, and behaviour from the TV
   or phone, edit the source when they want more, and replace the whole Home
   with their own HTML, CSS, and JavaScript.
6. Let owners share a safe profile, theme, or catalog entry without leaking
   credentials or device data.
7. Keep changes reversible with backups, a kill switch, and USB recovery.
8. Keep the signed boot chain, kernel, and NFSB images untouched.

## Non-goals

- Rooting or jailbreaking another TV. The toolkit owns that path.
- Flashing a modified NFSB image or boot area.
- Replacing the stock kernel, DRM, or media pipeline.
- A remote exploit or a cloud bypass for a TV you do not own.
- A hosted account, analytics service, or ad network for community features.
- Shipping vendor firmware or secrets in this repo.

## Acceptance

- Pressing Home keeps FreeTitan on screen. Double Home opens the built-in
  default FreeTitan Home, even when a custom UI is installed.
- The TV boots, tunes, plays DRM content, and switches HDMI through the stock
  media stack.
- Setup, Wi-Fi, apps, inputs, and settings work from the TV and the phone
  remote without the vendor cloud dashboard.
- A user can change the accent, clock, backgrounds, app set, weather, and
  connections from the TV or phone, rebuild the UI from source, or replace
  Home with a custom HTML, CSS, and JavaScript directory without rebuilding.
- A shared profile carries UI preferences and no credentials, tokens, or
  device identifiers.
- The custom rootfs and data image survive a cold boot.
- HomeKit shows the TV after pairing.
- **Go to default Home** opens the built-in Home once. **Reset default Home**
  restores the defaults and moves a custom UI to a backup folder after a
  confirmation warning.
- The kill switch and hook backup restore the stock UI.
