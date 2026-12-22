# Compatibility

The replacement mainboard is installed, set up, persistently rooted, and has
FreeTitan 0.4.0 running on `TPN256E_V056.002.236.191`. The verified row records
the original-board custom rootfs results; the replacement board has verified
the rootfs, read-write data, server, telemetry block, and HTTP APIs. Setup
usability fixes and the Home heartbeat are deployed; on-TV overlay and Wi-Fi
sign-up confirmation are pending. Host tests pass. See
[State](https://github.com/abbguslof/freetitan/blob/main/STATE.md) for the
latest hardware record.

FreeTitan runs after root. The toolkit's
[model support](https://github.com/abbguslof/philips-titanos-tools#model-support)
covers which TVs can be rooted. This page covers the FreeTitan layer.

## Verified on the original mainboard

| Model | Chassis | Firmware | Scope |
| :--- | :--- | :--- | :--- |
| `55PUS8000/12` | `TPA256E` / `TPN256E` | `TPA256E_V056.002.236.191` | Custom rootfs, data image, home, persistent writes, boot hook. Lab unit. |

## Reported

External results on the FreeTitan server, the launcher, or the local control
surface. The FreeTitan maintainer has not reproduced them.

| Model | Chassis | Firmware | Result |
| :--- | :--- | :--- | :--- |
| `77OLED760/12` | `TPN258E` | `058.010.032.001` | The FreeTitan launcher installs with the API token enabled after [upstream PR #2](https://github.com/PedramTeymoori/cactarium/pull/2); report in [PR #1](https://github.com/PedramTeymoori/cactarium/pull/1). |
| `55PML9019/12` | `TPN248E` | `248.010.000.121` | Control-surface report only: JointSpace 6.1, Titan OS MQTT, DIAL, Wake-on-LAN, Nagra DRM. Root untested. |
| `77OLED759/12` | not reported | not reported | Control-surface report only: JointSpace 6.1.0, HTTPS/Digest pairing, direct keys. Root untested. |

## Untested

Every other model and firmware. A shared chassis name does not guarantee the
same partition layout, SELinux policy, boot hooks, or signatures. Do not apply a
boot-area or kernel change from one model to another.

## What to report

Open a hardware report with the model, chassis, firmware, FreeTitan revision,
commands, observed result, and recovery path. Follow
[CONTRIBUTING.md](https://github.com/abbguslof/freetitan/blob/main/CONTRIBUTING.md).
Do not include serials, MACs, SSIDs, IPs, tokens, pairing data, or vendor
firmware.
