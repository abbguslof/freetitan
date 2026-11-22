# Run FreeTitan as a runtime chroot

**Status:** accepted, 2026-11-05.

## Context

The toolkit provides root and leaves the signed boot chain, kernel, and NFSB
images untouched. FreeTitan needs a full userland without those writes. The
kernel lacks overlayfs, so a classic overlay root is not available.

## Decision

Run the custom userspace as a chroot on the stock kernel:

- a read-only SquashFS at `/swdl/freetitan/rootfs.sqsh`;
- a writable ext4 data image at `/swdl/freetitan/data.img` over `/etc`, `/var`,
  `/home`, `/root`, `/opt`, and `/usr/local`;
- a boot hook in `customer_env.sh` that mounts both under `/tmp`, binds the
  stock labeled `/bin`, `/lib`, `/lib32`, `/sbin`, and `/usr`, seeds the
  FreeTitan files into the data `/etc`, and runs
  `chroot /bin/sh /etc/freetitan/freetitan-init boot`;
- the stock UI and media stack continue to run.

The stock exec bind is required because the host-built image loses the stock
`security.selinux` xattrs and the kernel rejects `mount -o context=...` on
SquashFS.

## Consequences

- FreeTitan gets a writable userspace while the stock kernel, drivers, DRM,
  VPU, tuner, HDMI, and Ambilight stack stay in use.
- The boot chain, eMMC boot areas, kernel, and NFSB images stay untouched.
- A bad hook or image cannot stop the root shell; the shell starts before the
  hook. The kill switch is `no_custom_rootfs`.
- A custom kernel or PID-1 rootfs replacement is out of scope; that needs
  boot-chain control and a proven recovery path.

## Alternatives considered

- **Modified NFSB image.** Blocked by the signed chain and verity, and owned by
  the toolkit's research.
- **Overlayfs root.** The kernel lacks overlayfs.
- **Small `/swdl` UI overlay only.** Useful for pages, not a full userland.
