# Credits

FreeTitan is a layer, not a jailbreak. It stands on work by other people.

## Philips Titan OS Toolkit

[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools),
by Gustav Löfqvist, is the root and recovery path. It reverse-engineers Titan OS
on the Novatek NT72690 platform, documents the boot chain, proves the USB
autoroot and persistent root, and provides the firmware, NVM, EDID,
channel-map, JointSpace, and Ambilight tooling. FreeTitan starts from its root
shell and uses its static BusyBox at `/mtd_rwarea/apdat/busybox`.

## Cactarium

[Cactarium](https://github.com/PedramTeymoori/cactarium), by
[Pedram Teymoori](https://github.com/PedramTeymoori), is the upstream project
the FreeTitan server began as. FreeTitan absorbed the code into `daemon/` and
owns the fork. The upstream MIT licence and notice remain in `daemon/LICENSE`
and `daemon/NOTICE`.

## HomeKit

[brutella/hap](https://github.com/brutella/hap), by Matthias Hochgatterer,
provides the HomeKit (HAP) accessory server used by the daemon's bridge
(Apache-2.0).

## Glasshouse

[Glasshouse](https://github.com/rorygallagher2024/glasshouse), by
[Rory Gallagher](https://github.com/rorygallagher2024), is the LG webOS project
behind Cactarium. The local-server design, dashboard structure, launcher, Home
Assistant bridge, and project layout come from Glasshouse. Cactarium added the
Philips Titan OS plumbing, and the FreeTitan server and home inherit that design
line. The Glasshouse MIT notice is in `daemon/NOTICE`.

## couch-tv

[couch-tv](https://github.com/Seagey/couch-tv), by
[Joshua Seage](https://github.com/Seagey), is a home screen and phone remote for
Google TV, Android TV, and other platforms. Its scene-led home and glass clock
shaped the home idle treatment. The project is MIT licensed.

## CleanYourTV

[CleanYourTV](https://github.com/gathin23/cleanyourtv), by
[Gathin](https://github.com/Gathin23), is an Android TV debloat and launcher
project. Its clock screensaver drifts over the panel to spare OLED pixels;
FreeTitan uses the same idea for the idle clock. The project is MIT licensed,
and FreeTitan copies no code.

## Field reports and API references

These projects document Titan OS control surfaces that FreeTitan does not
reproduce. The findings appear here as REPORTED.

- [daCream87/uc-philips-titanos](https://github.com/daCream87/uc-philips-titanos)
  by daCream87: JointSpace 6.1 pairing, key mapping, power handling, and restart
  paths on a `77OLED759/12`.
- [bedirhanyildirim/philips-titan-os-55pml9019-remote](https://github.com/bedirhanyildirim/philips-titan-os-55pml9019-remote)
  by [bedirhanyildirim](https://github.com/bedirhanyildirim): the `55PML9019/12`
  API reference, Titan OS MQTT, DIAL, YouTube Lounge, Wake-on-LAN, the Ambilight
  Off node, and JointSpace stability limits.

The macOS project is MIT licensed. The UC integration has no license file.
FreeTitan links to both and copies no code, credentials, certificates, or
blocklists.

## Assets

- `design/home.png`, `design/setup.png`, `design/remote.png`, and
  `design/settings.png`: captured from FreeTitan. MIT.
- `design/wallpapers/05.jpg`: generated for FreeTitan. MIT.
- `ui/tv/public/icons/banner/`: original typographic app banner icons for
  FreeTitan, set in Outfit on accent backgrounds. MIT. They are not official
  logos; app names remain trademarks of their owners.
- `assets/banner.svg`, `assets/freetitan.svg`, `assets/social-preview.png`,
  and `docs/logo/freetitan.svg`: original FreeTitan branding art. MIT. The
  social preview renders wording in the Outfit and Manrope fonts and the
  system bold fallback.
- `daemon/assets/fonts/`: Outfit and Manrope under the SIL Open Font License
  1.1. Licence texts ship beside the fonts.

Vendor firmware, extracted vendor filesystems, and raw captures stay out of this
repository.
