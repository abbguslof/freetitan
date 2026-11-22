# State

Updated: 2026-11-21. Lab unit: `55PUS8000/12`, chassis `TPA256E`/`TPN256E`,
firmware `TPA256E_V056.002.236.191`.

FreeTitan starts from a rooted TV. Root, persistence, and the recovery stick
come from the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
This page records the FreeTitan layer only.

## Verified on hardware

| Area | State | Evidence |
| :--- | :--- | :--- |
| Custom rootfs | Chroot runs as `uid=0` from `/tmp/freetitan-root`. | [Custom rootfs](custom-rootfs.md) |
| Writable data | 64 MiB ext4 image over `/etc`, `/var`, `/home`, `/root`, `/opt`, `/usr/local`; writes survive a reboot. | [Custom rootfs](custom-rootfs.md) |
| Dashboard | Cinema is served at `http://127.0.0.1:8088/`. | [Custom rootfs](custom-rootfs.md) |
| Custom init | `freetitan-init check` reports the listener and server state. | [Custom rootfs](custom-rootfs.md) |
| Stock UI | The stock `com.tpv.opera` app continues to run. | [Custom rootfs](custom-rootfs.md) |
| Boot chain | No writes to eMMC boot areas, XBoot, ATF, kernel, or NFSB images. | [Architecture](architecture.md) |

## Built and host-tested

| Area | State | Notes |
| :--- | :--- | :--- |
| Cactarium server | Static armv7 binary, vendored. | JointSpace, telemetry, MQTT/Home Assistant, PHI bridge, `/admin/`. |
| Cinema live actions | Uses the server for telemetry, Ambilight, inputs, and app launch. | Host tests cover the contract. |
| Home hook | Installs Cactarium's `phi-hook.js` into the native PHI page. | Not yet run on the lab unit. |

## Open checks

- Run the Home hook and the live Cinema actions on the lab unit.
- Resize the data image if more writable space is needed.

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
