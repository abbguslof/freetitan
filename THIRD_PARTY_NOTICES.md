# Third-party notices

## Philips Titan OS Toolkit

FreeTitan depends on the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools)
for root, persistence, recovery, and the static BusyBox at
`/mtd_rwarea/apdat/busybox`. The toolkit is MIT licensed. Its BusyBox is a
GPLv2 Debian build and stays with the toolkit; FreeTitan does not redistribute
it.

## Cactarium and Glasshouse

`third_party/cactarium/` is Cactarium (MIT), a local server for Philips Titan OS
TVs by Pedram Teymoori. Cactarium derives from Glasshouse (MIT, Copyright (c)
2026 Rory Gallagher). See `third_party/cactarium/LICENSE`,
`third_party/cactarium/NOTICE`, and `third_party/cactarium/VENDOR.md`.

## couch-tv

The Cinema idle treatment and scene rotation were informed by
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

The vendored Cactarium dashboard bundles Outfit and Manrope under the SIL Open
Font License 1.1. The licence texts are in
`third_party/cactarium/server/assets/fonts/`.

## Stock assets

The stock Opera font and launcher icons are read from the owner's TV at build
time and copied into the local image. They are not redistributed.

## Vendor firmware

Vendor firmware, extracted vendor filesystems, and raw captures are not in this
repository. `assets/` is gitignored for local research only.
