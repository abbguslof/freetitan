# Run the custom OS as a runtime chroot

**Status:** accepted, 2026-11-05.

## Context

The TV gives root through the USB autoroot path. The stock rootfs and the
application images are NFSB-wrapped with SHA-256/verity and RSA-2048. A modified
NFSB image cannot be re-signed without the vendor key. The boot chain is signed
and has no proven unbrick path. The kernel lacks overlayfs, so a classic
overlay rootfs is not available. The `apol`/`fsol` overlay branch is absent on
this model.

The NFSB verifier runs for the `nfsb` mount. The inner SquashFS starts at offset
`0x1000` and mounts directly with the stock `squashfs` driver. This gives a
read-only stock filesystem without the verifier. The public research is
`philips-titanos-tools/docs/research/17-runtime-nfsb-squashfs.md`.

## Decision

Run a full custom rootfs as a chroot on the stock kernel:

- a full custom SquashFS at `/swdl/freetitan/rootfs.sqsh`;
- a 64 MiB ext4 data image at `/swdl/freetitan/data.img` over `/etc`, `/var`,
  `/home`, `/root`, `/opt`, and `/usr/local`;
- a boot hook in `customer_env.sh` that mounts both under `/tmp`, binds the
  stock labeled `/bin`, `/lib`, `/sbin`, `/usr`, seeds the dashboard and init
  into the data `/etc`, applies `/etc/freetitan/bind-mounts`, and runs
  `chroot /bin/sh /etc/freetitan/freetitan-init boot`;
- the stock UI and media stack continue to run.

The stock exec bind is required because the host-built image loses the stock
`security.selinux` xattrs and the kernel rejects `mount -o context=...` on
SquashFS. The custom dashboard and init live in the writable data `/etc`.

## Consequences

- The device gets a full, writable userspace on the stock kernel, drivers, DRM,
  VPU, tuner, HDMI, and Ambilight stack.
- The stock `/usr` stays read-only. Install custom packages under `/usr/local`
  or rebuild the image.
- The 64 MiB data image holds the dashboard seed (about 26 MB), `/etc`, and
  logs. Resize it for more space.
- A bad hook or image cannot stop the root shell; the shell starts before the
  hook. The kill switch is `no_custom_rootfs`.
- The boot chain, eMMC, XBoot, ATF, kernel, and NFSB images stay untouched.
- A custom kernel or PID-1 rootfs replacement still needs boot-chain control.

## Alternatives considered

- **Flash a modified NFSB image (Track B).** Blocked by RSA/verity and the
  signed chain.
- **Overlayfs root.** The kernel lacks overlayfs; `apol`/`fsol` are absent.
- **Small `/swdl` overlay only.** Useful for UI pages but not a full userland.
- **Custom kernel or ATF.** Blocked by the signed and encrypted boot images and
  the `NVHC` checks.
