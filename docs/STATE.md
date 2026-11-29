# State

Updated: 2026-11-29. Lab unit: `55PUS8000/12`, chassis `TPA256E`/`TPN256E`,
firmware `TPA256E_V056.002.236.191`.

The lab unit waits for a replacement mainboard. A toolkit A/B test left it in
the XBoot loop, and recovery needs an eMMC programmer. The hardware results
below come from runs before that failure. Host tests pass.

FreeTitan starts from a rooted TV. Root, persistence, and the recovery stick
come from the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
This page records the FreeTitan layer.

## Verified before the board failure

| Area | State | Evidence |
| :--- | :--- | :--- |
| Custom rootfs | Chroot runs as `uid=0` from `/tmp/freetitan-root`. | [Custom rootfs](custom-rootfs.md) |
| Writable data | 64 MiB ext4 image over `/etc`, `/var`, `/home`, `/root`, `/opt`, `/usr/local`; writes survive a reboot. | [Custom rootfs](custom-rootfs.md) |
| Custom init | `freetitan-init check` reports the listener and server state. | [Custom rootfs](custom-rootfs.md) |
| Stock UI | The stock `com.tpv.opera` app continues to run. | [Custom rootfs](custom-rootfs.md) |
| Boot chain | No writes to eMMC boot areas, XBoot, ATF, kernel, or NFSB images. | [Architecture](architecture.md) |

## Built and host-tested

| Area | State | Notes |
| :--- | :--- | :--- |
| FreeTitan server | Static armv7 binary, first-party daemon derived from Cactarium. | JointSpace, telemetry, MQTT/Home Assistant, PHI bridge, catalog, capability contract, integrations, HomeKit, `/admin/`. |
| Home | Vite+TS app at `/`. | Catalog-driven, with the access code, privacy, and Home install. |
| Access code | Session cookie on the TV; header on the phone. | Host tests cover the claim. |
| Home install | One-click native Home hook. | Host tests; hardware pending. |
| Privacy | Cloud home block on by default for new installs. | Host tests cover the setting. |
| Setup and remote | Vite+TS at `/setup/` and `/remote/`. | First-run wizard and a phone remote for any phone. |
| HomeKit | HAP Television. | Pairing needs a phone; the hardware check is pending. |
| Integrations | Jellyfin, Plex, Stremio, Home Assistant. | URL config through `/api/settings`; web launch through the Home hook. |
| Home hook | Installs `phi-hook.js` into the native PHI page. | Not run on the lab unit. |

## Open checks

- Replace the mainboard, then re-run the root and FreeTitan install.
- Pair HomeKit with an iPhone and record the result.
- Confirm AirPlay and Cast on the replacement board.
- Install the Home hook from the wizard and confirm the restart.
- Enter the access code on a phone and pair HomeKit.
- Check web integration launch (`loadApp`).

## Field reports

External control-surface reports cover `55PML9019/12` (`TPN248E`) and
`77OLED759/12`. They are not root reports and were not reproduced here. See
[Titan OS control surfaces](reference/titan-os-control.md) and the toolkit
research note.

## Recovery

- Kill switch: `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold boot.
- Hook backups: `customer_env.sh.bak-before-custom-rootfs-*`.
- The toolkit's USB autoroot stick remains the first-class recovery path.

See [recovery](guides/recovery.md).
