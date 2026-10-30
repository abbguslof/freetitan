# Use a local-first enhancement shim, not a full distro

The TV's value is its panel, Ambilight, tuner, and certified media pipeline. A full Linux replacement would lose Widevine L1, the Novatek VPU, and the picture/audio processing. We will keep the stock kernel, rootfs, and vendor media stack, and add a local-first layer through writable vendor seams (`/mtd_rwarea/apdat`, `/swdl`).

**Status:** accepted

**Consequences:** Features are constrained to userspace/components that can be overlaid or launched from the stock system. A future full replacement is a separate, higher-risk research track.
