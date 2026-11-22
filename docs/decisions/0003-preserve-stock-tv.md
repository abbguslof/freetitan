# Preserve the stock TV and DRM path

FreeTitan will not modify the signed rootfs, bootloader, eMMC boot partitions,
or the NFSB images. It will not disable SELinux or replace the vendor media
libraries. The custom userspace runs as a chroot on the stock kernel, and the
stock UI keeps running.

**Status:** accepted

**Consequences:** FreeTitan cannot replace the kernel, PID 1, or the certified
media stack. A deeper change needs a proven recovery path first.
