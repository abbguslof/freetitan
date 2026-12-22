# State

Updated: 2026-12-22 for docs. Last hardware run: 2026-12-15. Lab unit: `55PUS8000/12`, chassis `TPA256E`/`TPN256E`,
original firmware `TPA256E_V056.002.236.191`.

FreeTitan is an experimental work in progress. Most of the repo is early, and
much of it will not work properly yet. Custom app support and correct banner
artwork are still being worked on. The notes below record what has been tested
on the lab unit and what is still open; they are not a stability promise.

The original board is in the XBoot loop after a toolkit A/B test; recovery
needs an eMMC programmer. A replacement mainboard is installed, set up, and
persistently rooted on `TPN256E_V056.002.236.191`; its read-only backup is
verified and the boot chain is stock. FreeTitan 0.4.0 is installed on the
replacement board and its server is listening. Original-board hardware results
are kept below; the replacement board has not yet re-run every media and
control check. Host tests pass.

FreeTitan starts from a rooted TV. Root, persistence, and the recovery stick
come from the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
This page records the FreeTitan layer.

## Replacement mainboard (2026-12-14)

- Root: USB autoroot and the persistent `customer_env.sh` hook verified after a
  USB-less cold boot on `TPN256E_V056.002.236.191`.
- Backup: full read-only eMMC and boot-area backup captured and verified.
- Boot chain stock; the original board remains in the XBoot loop.
- FreeTitan: 24 MB `rootfs.sqsh` and 64 MB `data.img` in `/swdl/freetitan`,
  with the custom rootfs hook installed. The data image mounts read-write at
  `/tmp/freetitan-data`; the chroot mounts read-only at `/tmp/freetitan-root`.
- Server: `freetitan-server` is the listener on `:8088`; the HomeKit bridge
  listens on `:51826`. `/setup/`, `/remote/`, `/admin/`, `/api/state`,
  `/api/settings`, `/api/catalog`, and `/api/caps` respond.
- Privacy: the enforcing-policy iptables copies in
  `/etc/freetitan/bin/{iptables,ip6tables}` load, and 42 telemetry/ACR/ad
  OUTPUT rules are installed; the old whole-`titanos.tv` rules are removed.
  `app.titanos.tv` resolves so stock NetTV sign-on can work.
- Firewall: IPv4 INPUT accepts 8088, 51826, 2222, and 2323. The first-run
  wizard is complete (TV name and access code set) and the Home hook is
  installed and mounted over the native PHI page.
- Fixes from the first setup run: setup buttons and checkboxes activate from
  the TV remote; the TV's own browser is trusted over loopback (so the Home
  hook iframe is signed in when setup was finished on a phone, while LAN
  clients still need the access code); `app.titanos.tv` is no longer blocked
  so NetTV sign-up and Wi-Fi setup can finish.
- SELinux is back on the stock enforcing policy. A v33 permissive policy was
  tried during diagnosis and reverted from `/mtd_rwarea/apdat/customer_env.sh`;
  no permissive policy or policy file remains.
- The launcher (`http://localhost:8088/launcher`) rendered the FreeTitan home
  in the TV's browser without the fatal page. The dashboard now sends the
  `ready` and 2 second `alive` heartbeat that `phi-hook.js` needs; a TV-browser
  iframe test received `ready` and two `alive` messages. This fixes the 3.5
  second timeout that bounced Home back to the TitanOS dashboard.
- Local direction and the next phases are in [roadmap](docs/roadmap.md) and
  [vision](docs/vision.md).
- Hardware fixes verified here:
  - the hook uses the toolkit's BusyBox `losetup` so `data.img` is writable;
  - the stock `iptables`/`ip6tables` binaries are copied into the data bin so
    they run under the stock SELinux enforcing policy inside the chroot;
  - the network deploy's `nc` receiver does not consume the telnet shell's
    marker line, so transfers complete and verify.
- Next: confirm the TV Home key keeps the FreeTitan overlay and that Wi-Fi
  setup finishes without the spinner; then continue the remaining hardware
  checks.

## Verified on the original mainboard

| Area | State | Evidence |
| :--- | :--- | :--- |
| Custom rootfs | Chroot runs as `uid=0` from `/tmp/freetitan-root`. | [Custom rootfs](docs/custom-rootfs.md) |
| Writable data | 64 MiB ext4 image over `/etc`, `/var`, `/home`, `/root`, `/opt`, `/usr/local`; writes survive a reboot. | [Custom rootfs](docs/custom-rootfs.md) |
| Custom init | `freetitan-init check` reports the listener and server state. | [Custom rootfs](docs/custom-rootfs.md) |
| Stock UI | The stock `com.tpv.opera` app continues to run. | [Custom rootfs](docs/custom-rootfs.md) |
| Boot chain | No writes to eMMC boot areas, XBoot, ATF, kernel, or NFSB images. | [Architecture](docs/architecture.md) |

## Built and host-tested

| Area | State | Notes |
| :--- | :--- | :--- |
| FreeTitan server | Static armv7 binary, first-party daemon derived from Cactarium. | JointSpace, telemetry, MQTT/Home Assistant, PHI bridge, catalog, capability contract, integrations, HomeKit, `/admin/`. |
| Home | Vite+TS app at `/`. | Catalog-driven, with the access code, privacy, and Home install. |
| Access code | Header on LAN clients; loopback trust for the TV's own browser. | Host tests cover both paths. |
| Home install | One-click native Home hook. | Installed and mounted on the replacement board. Dashboard iframe sends `ready` and `alive`; on-TV overlay confirmation pending. |
| Privacy | Telemetry/ACR/ad block on by default; NetTV sign-up stays reachable. | Host tests cover the setting; the replacement board installed 42 OUTPUT rules and removed the old suffix rules. |
| Setup and remote | Vite+TS at `/setup/` and `/remote/`. | Wizard completed; remote/Enter activation and checkbox navigation fixed and headless-tested. |
| HomeKit | HAP Television. | Pairing needs a phone; the hardware check is pending. |
| Integrations | Jellyfin, Plex, Stremio, Home Assistant. | URL config through `/api/settings`; web launch through the Home hook. |
| Home hook | Installs `phi-hook.js` into the native PHI page. | Installed on the replacement board; heartbeat handshake verified in the TV browser. |

## Open checks

- Confirm the TV Home key keeps FreeTitan on screen after the heartbeat fix.
- Confirm Wi-Fi setup finishes without the "signing up" spinner.
- Confirm the phone remote with the access code and the restart flow.
- Start the roadmap phase that removes the vendor web dashboard path and adds
  local Wi-Fi and settings.
- Pair HomeKit with an iPhone and record the result.
- Confirm AirPlay and Cast on the replacement board.
- Check web integration launch (`loadApp`) and the NAM browser fallback helper
  (`freetitan-nam`) on the replacement board; PHI launch remains the first
  path.
- Re-run the original-board media, Ambilight, and native video checks on the
  replacement board if a firmware/panel difference is suspected.
- Keep the boot chain stock and do not write the original board's p9 image or
  backup.

## Field reports

External control-surface reports cover `55PML9019/12` (`TPN248E`) and
`77OLED759/12`. They are not root reports and were not reproduced here. See
[Titan OS control surfaces](docs/reference/titan-os-control.md) and the toolkit
research note.

## Recovery

- Kill switch: `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold boot.
- Hook backups: `customer_env.sh.bak-before-custom-rootfs-*`.
- The toolkit's USB autoroot stick remains the first-class recovery path.

See [recovery](docs/guides/recovery.md).
