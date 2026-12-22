# Third-party notices

## Philips Titan OS Toolkit

FreeTitan depends on the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
for root, persistence, recovery, and the static BusyBox at
`/mtd_rwarea/apdat/busybox`. The toolkit is MIT licensed. Its BusyBox is a
GPLv2 Debian build and stays with the toolkit; FreeTitan does not redistribute
it.

## Cactarium and Glasshouse

The FreeTitan server in `daemon/` derives from Cactarium (MIT), a local server
for Philips Titan OS TVs by Pedram Teymoori. Cactarium derives from Glasshouse
(MIT, Copyright (c) 2026 Rory Gallagher). The daemon keeps the upstream MIT
licence and notice. See `daemon/LICENSE`, `daemon/NOTICE`, and
`daemon/PROVENANCE.md`.

## HomeKit bridge

The HomeKit (HAP) bridge in `daemon/` uses
[github.com/brutella/hap](https://github.com/brutella/hap) v0.0.35 (Apache
License 2.0) and its transitive modules listed in `daemon/go.mod`
(Apache-2.0, BSD and MIT). The bridge code is FreeTitan's; the Apache-2.0 text
is included at `daemon/THIRD_PARTY_LICENSES/brutella-hap-LICENSE`.

## couch-tv

The idle treatment and scene rotation take cues from
[couch-tv](https://github.com/Seagey/couch-tv) (MIT). See
[CREDITS.md](CREDITS.md).

## Reference projects

`docs/reference/titan-os-control.md` cites
[daCream87/uc-philips-titanos](https://github.com/daCream87/uc-philips-titanos)
and
[bedirhanyildirim/philips-titan-os-55pml9019-remote](https://github.com/bedirhanyildirim/philips-titan-os-55pml9019-remote).
The macOS project is MIT licensed. The UC integration has no license file.
FreeTitan records their findings and does not copy their code, credentials,
certificates, or blocklists.

## Fonts and branding

The server's admin dashboard and the web apps bundle Outfit and Manrope under
the SIL Open Font License 1.1. The licence texts are in `daemon/assets/fonts/`.
The repository banner and social preview use those fonts as rendered artwork;
the social preview also uses a system bold fallback for its headline. The
FreeTitan logo, banner, and social preview are original work under the repo's
MIT licence. The product screenshots show the TV's stock app logos, which are
read from the owner's firmware at build time and are trademarks of their
owners.

## Vendor firmware

Vendor firmware, extracted vendor filesystems, and raw captures stay out of this
repository. `assets/` is gitignored for local research only.
