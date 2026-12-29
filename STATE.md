# State

Updated: 2026-12-22. Lab unit: `55PUS8000/12`, chassis `TPA256E` / `TPN256E`,
firmware `TPN256E_V056.002.236.191`.

FreeTitan is an experimental work in progress. This page records what works,
what is still experimental, and what needs a check on the TV. It is not a
stability promise.

FreeTitan starts from a rooted TV. Root, persistence, and the recovery stick
come from the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
This page records the FreeTitan layer.

## What works

These results come from the lab TV and the host test suite.

| Area | State | Evidence |
| :--- | :--- | :--- |
| Custom rootfs | The chroot, writable data image, and boot hook start on the stock kernel. | [Custom rootfs](docs/custom-rootfs.md) |
| Writable data | `data.img` mounts read-write and keeps `/etc`, `/var`, `/home`, `/root`, `/opt`, and `/usr/local` across reboots. | [Custom rootfs](docs/custom-rootfs.md) |
| Server | `freetitan-server` listens on `:8088`; `/setup/`, `/remote/`, `/admin/`, and the main API routes answer. | [Server](docs/server.md) |
| Privacy | The enforcing-policy `iptables` copies load and install 42 telemetry, ACR, and ad-host rules. `app.titanos.tv` stays reachable for NetTV sign-up and Wi-Fi setup. | [SECURITY.md](SECURITY.md) |
| First-run setup | The wizard runs from the TV remote and saves the profile and access code. The TV's own browser is trusted over loopback, so the Home iframe stays signed in. | [Testing](docs/guides/testing.md) |
| Home hook | The hook is installed over the native PHI page. Home sends `ready` and a 2 second `alive` heartbeat, and the TV browser receives both. | [Server](docs/server.md) |
| Boot chain | FreeTitan keeps the signed boot chain, stock kernel, and NFSB images untouched. | [Architecture](docs/architecture.md) |
| Other models | Only the `55PUS8000/12` has been tested by the maintainer. One owner reported a run on the `55PUS8500/62`. | [Compatibility](docs/COMPATIBILITY.md) |

## Host-tested

These parts pass the host suite and still need a full check on the TV.

| Area | Notes |
| :--- | :--- |
| FreeTitan server | Static armv7 binary, first-party daemon derived from Cactarium: JointSpace, telemetry, MQTT and Home Assistant, PHI bridge, catalog, capability contract, integrations, HomeKit, and `/admin/`. |
| Home | Vite and TypeScript app at `/`. Catalog-driven, with the access code, privacy tools, and Home reset. |
| Access code | Required for LAN clients; loopback is trusted for the TV's own browser. |
| Home install | One-click native Home hook. Installed and mounted on the lab TV; on-TV overlay confirmation is open. |
| Privacy | Telemetry, ACR, and ad-host block on by default. NetTV sign-up stays reachable. |
| Setup and remote | Vite and TypeScript at `/setup/` and `/remote/`. Wizard controls work from the TV remote in headless tests. |
| HomeKit | HAP Television bridge. Pairing needs a phone. |
| Home Assistant and MQTT | MQTT discovery, state, availability, and commands in the setup wizard, phone remote, admin page, and TV status. A live broker check on the TV is open. |
| Integrations | Jellyfin, Plex, Stremio, and Home Assistant URLs through `/api/settings`; web launch through the Home hook. |
| NAM browser fallback | Built and host-tested against a fake `libnam.so`; a live TV launch is open. |
| Custom UI | `/swdl/freetitan/custom-ui/` overrides Home at `/` and `/launcher`. **Go to default Home** loads the built Home once. **Reset default Home** moves the custom UI to a backup folder after confirmation. |

## Experimental or unfinished

- Custom app support: adding local apps, icon upload, and per-model launch
  targets.
- Correct banner artwork: the shipped icons are placeholder typographic tiles.
- Home UI polish, phone remote polish, and the setup flow. Layout and API
  changes are still expected.
- On-TV overlay, Wi-Fi setup without the NetTV spinner, HomeKit pairing,
  AirPlay and Cast, and live web or NAM launch.
- A compatibility matrix beyond the lab unit.

## Open checks

- Confirm the TV Home key keeps FreeTitan on screen after the heartbeat fix and
  double Home opens the built-in default Home.
- Confirm Wi-Fi setup finishes without the "signing up" spinner.
- Confirm the phone remote on iPhone and Android, including the access code,
  keyboard, and restart flow.
- Pair HomeKit with an iPhone and record the result.
- Connect the MQTT bridge to a real broker and confirm the TV appears in Home
  Assistant with working entities.
- Confirm AirPlay and Cast on the lab TV.
- Check web integration launch (`loadApp`) and the NAM helper
  (`freetitan-nam`) on the lab TV. PHI launch remains the first path.
- Verify **Go to default Home** and **Reset default Home** on the TV with a
  broken custom UI. Confirm the reset warning and the backup folder.
- Re-run native app, media, and Ambilight checks when firmware or panel changes.
- Keep the boot chain stock. Do not write boot areas or NFSB images.

## Field reports

External control-surface reports cover `55PML9019/12` (`TPN248E`) and
`77OLED759/12`. They are not root reports and were not reproduced here. See
[Titan OS control surfaces](docs/reference/titan-os-control.md) and the toolkit
research note.

**REPORTED:** the built-in Home runs on a rooted `55PUS8500/62`
(`TPN256E_V056.010.035.001`). The wizard and the Home hook work. This firmware
does not source `customer_env.sh`, so the custom rootfs starts from the
`/swdl/telnet/telnetd` hook. The maintainer has not reproduced this result.

## Recovery

- Kill switch: `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold boot.
- Hook backups: `customer_env.sh.bak-before-custom-rootfs-*`.
- A custom UI is moved to `custom-ui.removed-<timestamp>` by **Reset default
  Home** or `tools/deploy_custom_ui.py --remove`.
- The toolkit's USB autoroot stick remains the first-class recovery path.

See [Recovery](docs/guides/recovery.md).
