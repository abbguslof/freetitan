# Vision

FreeTitan gives a rooted Philips Titan OS TV a local home, server, phone remote, and integrations. The root path and recovery stay in the [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools); this repo owns the product layer.

## Goals

1. Keep the TV hardware working: tuner, HDMI, picture, audio, Ambilight, remote, CEC, certified DRM, and hardware decode.
2. Make FreeTitan Home the screen for normal use. The vendor cloud dashboard stays out of the way.
3. Run the dashboard and server on the TV, with phone control and HomeKit as extras.
4. Make setup and daily use work without a forced vendor account, cloud sign-up, or ad feed.
5. Keep changes reversible with backups, a kill switch, and USB recovery.
6. Keep the signed boot chain, kernel, and NFSB images untouched.

## Non-goals

- Rooting or jailbreaking another TV. The toolkit owns that path.
- Flashing a modified NFSB image or boot area.
- Replacing the stock kernel, DRM, or media pipeline.
- A remote exploit or a cloud bypass for a TV you do not own.
- Shipping vendor firmware or secrets in this repo.

## Acceptance

- Pressing Home keeps FreeTitan on screen. Double Home opens the stock UI on purpose.
- The TV boots, tunes, plays DRM content, and switches HDMI through the stock media stack.
- Setup, Wi-Fi, apps, inputs, and settings work from the TV and the phone remote without the vendor cloud dashboard.
- The custom rootfs and data image survive a cold boot.
- HomeKit shows the TV after pairing.
- The kill switch and hook backup restore the stock UI.
