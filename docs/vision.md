# Vision

FreeTitan gives a rooted Philips Titan OS TV a local layer you control: a home,
a server, a remote, and integrations.

## Goals

1. Keep the stock TV working: tuner, HDMI, picture, audio, Ambilight, remote,
   CEC, the certified DRM path, and hardware decode.
2. Replace the cloud home with a local home and a local server.
3. Put control on any phone and in HomeKit.
4. Keep the install reversible: the stock UI, root shell, and USB recovery
   stay.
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
- The new home and classic Cinema open from the TV and the LAN and read live
  state.
- The phone remote controls the TV from iPhone, Android, and desktop.
- HomeKit shows the TV after pairing.
- The local server starts before `appmgr` and falls back cleanly.
- The kill switch and hook backup restore the stock UI.
