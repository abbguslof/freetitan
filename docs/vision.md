# Vision

## What I want

A TV that behaves like a normal, high-quality Philips TV, but without the
cloud/surveillance layer and with the features I choose.

1. **Normal TV functions stay.** Tuner, HDMI inputs, picture modes, audio,
   Ambilight, remote, CEC, Widevine L1, Netflix/YouTube/Prime hardware decode.
2. **No TitanOS cloud dependency** for the home screen, keyboard, or basic
   local control.
3. **Debloat.** No ad auctions, ACR, telemetry, or background app store work I
   did not ask for.
4. **New features.** A local dashboard, input remapping, local media/streaming,
   Ambilight/Hue, Apple/Arch companion services, and a real local remote.
5. **Full control.** Root, a local shell, a service supervisor, and the ability
   to inspect or replace any userspace component.
6. **Fast.** Small TV-side footprint; no Electron/Go/Node unless a feature
   actually requires it.
7. **Private and secure.** Local credentials only, minimal listeners, no
   unnecessary outbound traffic.
8. **Reversible.** Every change has a cold-boot/USB recovery path.

## What this is not

- Not a full Debian/Arch replacement on the TV. That loses the certified
  Widevine path, hardware decode, and the Novatek picture pipeline.
- Not a remote exploit or a cloud bypass for third-party devices.
- Not a DNS/TLS hijack of `eu.app.titanos.tv`. The goal is a real local UI, not
  a brittle interception.
- Not a reason to modify the bootloader or eMMC boot partitions.

## Acceptance criteria for Phase 1

- Stock TV still boots, tunes, plays DRM content, and switches HDMI.
- Persistent root works after a cold boot without the USB stick.
- A local dashboard/home opens from the remote.
- The local on-screen keyboard works in a local text field.
- Telemetry/ad domains are blocked without breaking the local UI.
- A remapped key performs a local action.
- The recovery USB restores stock.
- No rootfs, bootloader, or eMMC writes.
