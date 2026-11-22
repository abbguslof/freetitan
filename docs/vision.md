# Vision

FreeTitan gives a rooted Philips Titan OS TV a local userspace and a home
screen the owner controls.

## Goals

1. Keep the stock TV working: tuner, HDMI, picture, audio, Ambilight, remote,
   CEC, the certified DRM path, and hardware decode.
2. Replace the cloud home with a local dashboard.
3. Run a small local server for control, telemetry, and Home Assistant.
4. Keep the install reversible: the stock UI, root shell, and USB recovery
   remain.
5. Keep the signed boot chain, kernel, and NFSB images untouched.
6. Keep credentials local and avoid unnecessary outbound traffic.

## Non-goals

- Rooting or jailbreaking the TV. The toolkit owns that path.
- Flashing a modified NFSB image or boot area.
- Replacing the stock kernel, DRM, or media pipeline.
- A remote exploit or a cloud bypass for a device you do not own.

## Acceptance

- The stock TV still boots, tunes, plays DRM content, and switches HDMI.
- The custom rootfs and data image survive a cold boot.
- Cinema opens from the TV or the LAN and reads live state.
- The local server starts before `appmgr` and falls back cleanly.
- The kill switch and hook backup restore the stock UI.
