# Do not flash modified NFSB app images

`apext0`/`apexe_ext` are NFSB-wrapped filesystems: SHA-256/verity root hash plus
an RSA-2048 signature. The running kernel exposes `nfsb_verify` and
`nvt_dm_check_nfsb`; the stored kernel image is obfuscated. A modified inner
SquashFS cannot be re-signed without the vendor key. The two A/B slots are
byte-identical, and a bootloader/verifier rejection could occur before the root
shell is available.

We will not flash a modified NFSB image for Track B. Track B stays blocked
until a signing key or a proven secure-boot bypass exists. FreeTitan page work
must use Track A (stock offline launcher + curated app list) or a native/NAM
app that does not modify the signed image.

**Status:** proposed

**Consequences:** The FreeTitan page cannot be placed in `apext0` by image
modification. The raw slot backups stay on `apdat` for recovery only.
