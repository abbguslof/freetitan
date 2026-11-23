# Credits

FreeTitan is a layer, not a jailbreak. It stands on work by other people.

## Philips Titan OS Toolkit

[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools),
by Gustav Löfqvist, is the root and recovery path. It reverse-engineers Titan OS
on the Novatek NT72690 platform, documents the boot chain, proves the USB
autoroot and persistent root, and provides the firmware, NVM, EDID,
channel-map, JointSpace, and Ambilight tooling. FreeTitan starts from its root
shell and uses its static BusyBox at `/mtd_rwarea/apdat/busybox`.

Without the toolkit there would be no way onto these TVs.

## Cactarium

[Cactarium](https://github.com/PedramTeymoori/cactarium), by
[Pedram Teymoori](https://github.com/PedramTeymoori), is the local server engine
vendored under `third_party/cactarium/`. FreeTitan uses its JointSpace client,
pairing, telemetry, MQTT/Home Assistant bridge, PHI bridge, and its admin
dashboard. The upstream MIT licence and notice are included.

## Glasshouse

[Glasshouse](https://github.com/rorygallagher2024/glasshouse), by
[Rory Gallagher](https://github.com/rorygallagher2024), is the LG webOS project
that Cactarium is modelled on. The local-server design, dashboard structure,
launcher, Home Assistant bridge, and project layout come from Glasshouse.
Cactarium adds the Philips Titan OS plumbing. The Glasshouse MIT notice is in
`third_party/cactarium/NOTICE`.

## couch-tv

[couch-tv](https://github.com/Seagey/couch-tv), by
[Joshua Seage](https://github.com/Seagey), is a home screen and phone remote for
Google TV, Android TV, and other platforms. Its scene-led home and glass clock
informed the Cinema idle treatment and the scene rotation in FreeTitan. The
couch-tv project is MIT licensed.

## CleanYourTV

[CleanYourTV](https://github.com/gathin23/cleanyourtv), by
[Gathin](https://github.com/Gathin23), is an Android TV debloat and launcher
project. Its clock screensaver drifts over the panel to spare OLED pixels;
Cinema uses the same idea for the idle clock. The project is MIT licensed, and
no code is copied.

## Field reports and API references

These projects document Titan OS control surfaces that FreeTitan does not
reproduce. Their findings are recorded as REPORTED.

- [daCream87/uc-philips-titanos](https://github.com/daCream87/uc-philips-titanos)
  by daCream87: JointSpace 6.1 pairing, key mapping, power handling, and restart
  paths on a `77OLED759/12`.
- [bedirhanyildirim/philips-titan-os-55pml9019-remote](https://github.com/bedirhanyildirim/philips-titan-os-55pml9019-remote)
  by [bedirhanyildirim](https://github.com/bedirhanyildirim): the `55PML9019/12` API reference, Titan OS MQTT, DIAL,
  YouTube Lounge, Wake-on-LAN, Ambilight Off node, and JointSpace stability
  limits.

The macOS project is MIT licensed. The UC integration has no license file.
FreeTitan links to both and does not copy their code, credentials,
certificates, or blocklists.

## Assets

- `design/variants/wallpapers/`: generated for FreeTitan. MIT.
- `design/variants/screenshots/`: captured from the FreeTitan design. MIT.
- Stock Opera fonts and launcher icons: read from the owner's TV at build time,
  copied into the local image, and not redistributed.
- `third_party/cactarium/server/assets/fonts/`: Outfit and Manrope under the SIL
  Open Font License 1.1. Licence texts ship beside the fonts.

Vendor firmware, extracted vendor filesystems, and raw captures are not in this
repository.
