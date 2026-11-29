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

## Fonts

The server's admin dashboard bundles Outfit and Manrope under the SIL Open Font
License 1.1. The licence texts are in `daemon/assets/fonts/`.

## Stock assets

The stock Opera font and launcher icons come from the owner's TV at build time
and go into the local image. FreeTitan does not redistribute them.

## Vendor firmware

Vendor firmware, extracted vendor filesystems, and raw captures stay out of this
repository. `assets/` is gitignored for local research only.
