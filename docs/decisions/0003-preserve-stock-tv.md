# Preserve the stock TV path and DRM

Phase 1 will not modify the rootfs, bootloader, eMMC boot partitions, or the `NFSB` secure filesystem. It will not disable SELinux or replace the vendor media libraries. All changes live on `apdat` or `/swdl` and are reversible from the USB root shell.

**Status:** accepted

**Consequences:** Deeper changes (overlayfs, custom rootfs, boot logo replacement) are deferred until there is a proven unbrick path. The stock TV remains usable throughout Phase 1.
