# Runtime NFSB bypass (product view)

Status: **VERIFIED on hardware**, 2026-11-05.

The public jailbreak research is
`philips-titan-tools/docs/research/17-runtime-nfsb-squashfs.md`. This page
records how the product uses the finding. The full rootfs is in
[10-custom-rootfs.md](10-custom-rootfs.md).

## Finding

The NFSB verifier runs when the kernel mounts an image through the `nfsb`
filesystem. The inner SquashFS starts at offset `0x1000`. A copy of the
partition from that offset mounts read-only with the stock `squashfs` driver,
without the NFSB header, RSA check, or dm-verity.

The boot-time NFSB mount, the signed boot chain, and the flash path do not
change.

## Product use

The product mounts a full custom rootfs and a writable data image:

```text
/swdl/freetitan/rootfs.sqsh -> /tmp/freetitan-root (squashfs, ro)
/swdl/freetitan/data.img    -> /tmp/freetitan-data (ext4, rw)
```

The boot hook runs before `appmgr` and `idtv`. It binds the stock labeled
`/bin`, `/lib`, `/sbin`, and `/usr`, seeds the dashboard and init into the data
`/etc`, binds the data directories, and runs the custom init through the stock
`/bin/sh`.

The stock executable bind is required because the host-built image lost the
stock `security.selinux` xattrs, and this kernel rejects
`mount -o context=...` on SquashFS. The data `/etc` carries the custom
dashboard and init. The stock `/usr` remains the complete labeled userland.

Verified after a cold reboot:

```sh
chroot /tmp/freetitan-root /bin/sh
chroot /tmp/freetitan-root /bin/sh /etc/freetitan/freetitan-init check
```

`check` reports `httpd: listening`. The local dashboard serves
`FreeTitan — Cinema` at `http://127.0.0.1:8088/`.

## What this does not do

- It does not make a modified NFSB image bootable or flashable.
- It does not re-sign the NFSB header or change the RSA root.
- It does not bypass XBoot, ATF, the encrypted kernel, the FDT, or the `NVHC`
  slot checks.
- It does not replace the stock kernel, drivers, DRM, VPU, tuner, or HDMI
  stack.

The stock kernel and the chroot stay separate. The boot chain remains stock.

## Recovery

- Disable the layer: `touch /mtd_rwarea/apdat/no_custom_rootfs`, then cold boot.
- Restore a hook backup:
  `/mtd_rwarea/apdat/customer_env.sh.bak-before-clean-hook-*` or
  `bak-before-custom-rootfs-*`.
- Remove `/swdl/freetitan/rootfs.sqsh` and `data.img` to disable the layer.
- The root shell starts before the hook. The USB autoroot stick remains the
  first-class recovery path.

The earlier `/tmp/custom` small-layer experiment and `custom.sqsh` are
historical. The current product is the full rootfs in `10`.

## Relation to Track B

Track B flashes a modified NFSB image. The boot-time NFSB verifier and the
`NVHC` checks still block that path. The runtime raw mount is a separate
read-only userspace path. Do not flash a modified image.
