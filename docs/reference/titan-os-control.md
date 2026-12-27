# Titan OS control surfaces

Status: **REPORTED**. Two external projects document local control on Titan OS
firmware that the FreeTitan lab unit does not run. The maintainer has not
reproduced these results. The full report, with links and protocol detail, is
in the toolkit:

- [Titan OS control field reports](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/research/47-titanos-control-field-reports-2026-11-22.md)

Sources:

- [daCream87/uc-philips-titanos](https://github.com/daCream87/uc-philips-titanos):
  Unfolded Circle Remote 3 integration for `77OLED759/12`, JointSpace 6.1.0.
- [bedirhanyildirim/philips-titan-os-55pml9019-remote](https://github.com/bedirhanyildirim/philips-titan-os-55pml9019-remote):
  macOS remote and API reference for `55PML9019/12` (`TPN248E`,
  `248.010.000.121`), Titan OS MQTT, DIAL, and Wake-on-LAN.

The macOS project is MIT licensed. The UC integration has no license file. No
code, credentials, certificates, or blocklists were copied into FreeTitan.

## Reported endpoints

| Surface | Port | Use |
| :--- | :--- | :--- |
| JointSpace v6 | 1926 HTTPS, 1925 HTTP | Pairing, keys, power, Ambilight, pointer. |
| Titan OS MQTT | 8883 MQTT v5 over TLS | App launch, keys, keyboard, installed apps, home state. |
| DIAL | 56789 HTTP, 56790 description | YouTube, YouTube Kids, Netflix, Amazon Instant Video. |
| Wake-on-LAN | UDP 9 | Power on from deep standby. |

Ports and services vary by firmware.

## Firmware differences that affect the home

- **App and source endpoints can be blocked.** `/6/applications`, `/6/apps`,
  `/6/sources`, and `/6/favoritelist` returned 403 on the reported
  `55PML9019/12`; `/6/activities/launch` returned 405. The FreeTitan PHI bridge
  and native handoff are the safer path.
- **JointSpace is fragile.** The `55PML9019/12` report found that bursts and
  large list dumps can wedge JointSpace, and that a second failure mode
  answers 404 to every path until the TV is unplugged. Space calls out, reuse
  the Digest challenge, and do not poll routine state if MQTT can provide it.
- **`powerstate` can lie.** It can report `On` in quick standby. Use
  reachability, `channels/state`, or Wake-on-LAN.
- **Ambilight Off needs the settings tree.** `POST /6/ambilight/power
  {"power":"Off"}` and `styleName: "OFF"` were accepted but ignored. The
  working path sets menu node 300 to child 310. See the toolkit note for the
  payload and node map.
- **There is no source API.** The reported workaround is a Sources-drawer macro
  over MQTT `rc` keys. Do not confirm Screen mirroring: the TV leaves the
  network.
- **DRM is model-specific.** The `55PML9019/12` uses Nagra, not Widevine. Do not
  assume Widevine for every Titan OS model.

## Titan OS MQTT

The reported MQTT channel uses MQTT v5 over TLS with PIN pairing. It carries
app launch (`deeplink`), remote keys (`rc`), keyboard input (`keyboard`), the
installed-app list (`proxy`), and home state (`channels/state`). The toolkit
note lists the payloads and Linux keycodes.

This is the vendor control channel, a fallback for firmware where JointSpace app
launch is blocked. FreeTitan does not consume it; the FreeTitan server controls
the TV over JointSpace and the PHI bridge. FreeTitan's own MQTT support is a
separate Home Assistant bridge and does not use this channel.

## NAM/libnam generic shortcut (REPORTED / BUILT)

Prometheus (GPL-3.0-or-later) demonstrated a local launch path on a
`77OLED760`-class `TPN258E` (`NT72676`, firmware `058.010.032.001`) unit. An
ARMHF process registers a temporary client with
`/mtd_apexe/board/lib/nlib/libnam.so` (`LIBNAM_APP_Register`), probes the
`generic` shortcut (`LIBNAM_APP_ProbeProcess`), and sends operation `2` to
command `0x106` (`LIBNAM_APP_SendCommand`) with the URL in the 8 KiB argument
field. The resident `nbrowser` PID stayed the same, `generic` moved from state
`1` to `3`, and the local HTTP server received the page request. Operation `1`
closes the shortcut. The request struct places `operation` at offset `0x2028`
and is `0x2038` bytes; the target manifest declares `generic=y` as a shortcut to
`nbrowser` with `${PARAM}`, a 1280×720 surface, and `xhr-origin-check:true`.

The FreeTitan lab firmware `056.002.236.191` extracted `ap0` has
`libnam.so` reporting `v1.2.22 [20241029]`, the same exported functions, and
the same `generic` manifest shortcut. FreeTitan is installed on the lab TV,
but a live NAM launch is still an open hardware check.
Prometheus released this path under GPL-3.0-or-later;
FreeTitan's helper is an independent MIT implementation from the observed ABI
and behaviour, not a copy of Prometheus code.

See the toolkit's
[NAM research note](https://github.com/abbguslof/philips-titanos-tools/blob/main/docs/research/60-nam-generic-shortcut-local-launch-2026-12-14.md)
for the full evidence and limits.

## What this does not establish

- Root, persistence, boot-chain access, or recovery on either model.
- A universal endpoint set or a source/app API.
- That a write accepted by JointSpace has any effect. Check the resulting state.
