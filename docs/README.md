# Documentation

FreeTitan adds a local home, server, phone remote, and HomeKit bridge to a
Philips Titan OS TV that you rooted. Rooting is a separate step: follow
[philips-titanos-tools](https://github.com/abbguslof/philips-titanos-tools)
first, then return here.

The lab unit waits for a replacement mainboard. Hardware labels refer to runs
before the board failed. Host tests pass.

Status labels:

- **VERIFIED**: observed on the target hardware.
- **BUILT**: implemented and covered by host tests.
- **REPORTED**: a contributor's result, not reproduced here.
- **OPEN**: unresolved.
- **PLANNED**: design only.

## Start here

| Document | Status | Contents |
| :--- | :--- | :--- |
| [Toolkit](https://github.com/abbguslof/philips-titanos-tools) | external | Root, persistence, recovery, and model support. |
| [Install](guides/install.md) | **VERIFIED** | Root with the toolkit, build, deploy, and first boot. |
| [Custom rootfs](custom-rootfs.md) | **VERIFIED** | Architecture, build, data image, bind mounts, recovery. |
| [Compatibility](COMPATIBILITY.md) | **VERIFIED / REPORTED** | Tested models, chassis, firmware, and scope. |
| [Architecture](architecture.md) | **VERIFIED** | Stock layers, the chroot, and what stays stock. |
| [State](STATE.md) | **PAUSED** | Lab state before the board failure and the open checks. |
| [Troubleshooting](guides/troubleshooting.md) | - | Page, server, hook, and deploy failures. |
| [Recovery](guides/recovery.md) | **VERIFIED** | Kill switch, hook backups, and return to stock. |
| [Roadmap](roadmap.md) | - | What ships and what is next. |
| [Vision](vision.md) | - | Goals, non-goals, and acceptance criteria. |

## Components

| Document | Status | Contents |
| :--- | :--- | :--- |
| [FreeTitan server](server.md) | **BUILT** | Cactarium-inspired daemon, API, catalog, HomeKit, integrations, Home hook, MQTT/Home Assistant. |
| [Dashboard design](dashboard-design.md) | **VERIFIED (static)** | Cinema layout, tokens, panels, and interaction rules. |
| [Titan OS control surfaces](reference/titan-os-control.md) | **REPORTED** | External JointSpace, MQTT, DIAL, Ambilight, and stability findings. |
| [Design references](../design/README.md) | **VERIFIED (static)** | Variants, scenes, screenshots, and asset provenance. |

## Guides

| Guide | Use it when |
| :--- | :--- |
| [Install](guides/install.md) | Setting up FreeTitan after the toolkit root. |
| [Dev setup](guides/dev-setup.md) | Building and testing on a workstation. |
| [Recovery](guides/recovery.md) | Something broke; get back to stock. |
| [Troubleshooting](guides/troubleshooting.md) | The page, server, hook, or deploy misbehaves. |

## Decisions

- [0003: preserve the stock TV and DRM path](decisions/0003-preserve-stock-tv.md)
- [0007: runtime custom rootfs with stock exec binds](decisions/0007-runtime-custom-rootfs.md)

## Credits

FreeTitan builds on the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools),
[Cactarium](https://github.com/PedramTeymoori/cactarium),
[Glasshouse](https://github.com/rorygallagher2024/glasshouse), and
[brutella/hap](https://github.com/brutella/hap). See
[CREDITS.md](../CREDITS.md).
