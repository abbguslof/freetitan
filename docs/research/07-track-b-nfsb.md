# Track B audit: NFSB and `apext0`

Status: **TESTED-READ-ONLY / BLOCKED** (2026-10-30). No partition was written.

## Slots and backups

`apexe_ext` has two 550 MiB NFSB slots:

| Slot | Device | Role |
| :--- | :--- | :--- |
| `apexe_ext0` | `mmcblk0p33` | backup |
| `apexe_ext1` | `mmcblk0p35` | active (`/dev/mapper/apexe_ext`) |

Both raw slots are byte-identical on this unit (md5
`34b52ce1acb81be72ca54435f1a29ba6`, 550 MiB each). Full read-only backups are
on the TV:

```text
/mtd_rwarea/apdat/apexe_ext0.backup
/mtd_rwarea/apdat/apexe_ext1.backup
```

## NFSB header

At offset 0 of each slot:

- magic `NFSB`, version `0x0301`;
- hash type `sha256`;
- a 64-character root hash (`3d6359a1...` on this unit);
- an RSA-2048 signature region starting around `0xb0`.

The inner SquashFS (`apext0.sqsh`, 447 MB) has SHA-256
`dff45ffe...`, which is not the NFSB root hash. The NFSB layer is a
verity/hash-tree wrapper with an RSA signature, not a plain SHA-256 of the
SquashFS file.

## Runtime note (2026-11-05)

The NFSB verifier guards the `nfsb` mount. The inner SquashFS mounts directly
with the `squashfs` driver at runtime. This is a read-only userspace path; it
does not make a modified NFSB image bootable or flashable. The boot-time
RSA/verity, the signed chain, and the `NVHC` checks stay. See
[09](09-runtime-squashfs-bypass.md) and [10](10-custom-rootfs.md).

## Kernel verification

The running kernel exposes:

```text
nvt_dm_setup_nfsb, nvt_dm_check_nfsb, nfsb_create_dev, nfsb_verify,
nfsb_hash_type, nfsb_fs_offset, nfsb_verity_salt, nfsb_verity_hash,
dm_mount_nfsb, dm_check_nfsb, dm_setup_nfsb
```

The kernel images `ker0`/`ker1` (`p17`/`p18`) are byte-identical (md5
`755db59f...`). Their U-Boot headers are uncompressed (`ih_comp=0`,
`ih_load=0x02800000`, payload `0x0138e008`), but the payload at the running
`nfsb_verify` offset does not disassemble as expected and has no `nfsb`/`rsa`
strings. The kernel image is obfuscated/encrypted in the stored image; the
verification code is present in the running kernel, not trivially patchable
from the partition dump.

## Conclusion

A modified `apext0` inner filesystem cannot be re-signed without the vendor
RSA key. The NFSB RSA/verity layer is the secure-boot boundary. The A/B slots
provide a restore copy only if Linux still boots far enough to reach the root
shell; a bootloader/verifier rejection could happen before that.

**Do not flash a modified NFSB image.** Track B is blocked unless a signing
key or a proven secure-boot bypass appears. The viable paths are Track A
(stock offline launcher + curated app list), a native/NAM-based app, or the
runtime raw SquashFS mount (09). The runtime mount is a userspace layer; the
NFSB flash and boot stay blocked.

The backups remain on `apdat`; copy them to a USB stick or the PC before
freeing that space.
