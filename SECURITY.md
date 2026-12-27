# Security and safety

FreeTitan runs on a TV you own and have already rooted with the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
Use it for local control and repair of that device. Do not use it against
devices you do not own.

## Supported scope

- **Tested:** Philips `55PUS8000/12`, chassis `TPA256E` / `TPN256E`, firmware
  `TPA256E_V056.002.236.191`, and the replacement board on
  `TPN256E_V056.002.236.191`.
- **Not claimed:** that every other Philips model or firmware uses the same
  hooks, partitions, or browser behaviour. Verify each model before use.
- **Welcome:** reports and pull requests for other models and firmware
  versions.
- **Not claimed:** remote exploitation, bypassing Widevine or other DRM, or
  defeating hardware secure boot.

## What FreeTitan changes

- It writes `/swdl/freetitan/rootfs.sqsh` and `data.img`.
- It appends a hook to `/mtd_rwarea/apdat/customer_env.sh` and writes backups
  and a dashboard URL under `/mtd_rwarea/apdat`.
- It starts a local server on `:8088` and sets an access code at first run.
- It blocks Titan OS telemetry, ACR, and known ad-bidding hosts by default.
  `app.titanos.tv` stays reachable so stock NetTV sign-up and Wi-Fi setup work.
- The optional Home hook copies the native PHI page under `/swdl/UI` and adds
  a loader. It removes the cloud home from the screen.
- The optional HomeKit bridge listens on `:51826`.

It does not write the signed rootfs, bootloader, eMMC boot areas, kernel, or
NFSB images.

## Exposure

- **Home and API.** The first-run wizard sets an access code. The TV keeps a
  same-site session; the phone enters the code once. LAN API requests need the
  code in `X-Cactarium-Token`, a `token` query parameter, or the
  `freetitan_session` cookie. Requests from loopback are trusted so the TV's
  own browser can load Home inside the `file://` PHI page. The API refuses
  cross-origin writes. The init opens port `8088`. Set a stronger code in
  Settings if the LAN is not trusted, and do not port-forward the server.
- **Runtime config.** `/var/lib/freetitan/server.json` stores the access code,
  JointSpace app secret and pairing credentials, MQTT password, HomeKit setup
  code, and device id at mode `0600`. Never share the file. Use the sanitised
  profile format in [Share your setup](docs/guides/share.md).
- **Home backgrounds.** Uploaded pictures are served at
  `/backgrounds/<content-hash>.<ext>` without the access token because the TV
  and phone cannot send a header from an `<img>` tag. The content hash is the
  only protection; anyone on the LAN who knows the URL can view that picture.
  The list, upload, and remove routes stay authenticated.
- **Telemetry block.** The first run blocks known Titan OS telemetry, ACR, and
  ad-bidding hosts. `app.titanos.tv` stays reachable for NetTV sign-up and
  Wi-Fi setup. The stock TV may still contact other vendor endpoints. Turn the
  block off in Settings if the cloud keyboard is needed.
- **HomeKit.** The server advertises a HAP accessory on `:51826` after pairing.
  The init opens that port too. The setup code appears in the wizard, TV
  Settings, and `/remote/`. Do not port-forward `51826`.
- **Root shell.** The toolkit's autoroot shell on `:2323` has no
  authentication. It is reachable from the LAN while it runs. Use it on a
  trusted network and remove the USB stick when you are done.
- **CDP.** The TV's Chrome DevTools port (`:7788`) is a local debug surface.
  It is not part of the FreeTitan path and should not be exposed to the
  internet.
- **Admin page.** `/admin/` exposes TV controls, metrics, MQTT, and pairing.
  Treat it like the API: keep it on a trusted LAN and protect the access code.
- **Home hook.** It changes the native Home surface. Restore the stock Home in
  Settings, or run `tools/install_home_hook.py --remove`, then cold boot.
- **Custom UI.** Files in `/swdl/freetitan/custom-ui/` are served by the
  server at `/` and `/launcher` and can call the same API as the built Home.
  The TV browser is trusted over loopback; a LAN browser still needs the
  access code. Treat a custom UI from someone else as code that can control
  your TV: read it before deploying it. Keep tokens and pairing data out of
  the files you share. Remove `index.html` or run
  `tools/deploy_custom_ui.py --remove` to restore the built Home.

## Recovery

- Kill switch: `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold boot.
- Hook backups: `customer_env.sh.bak-before-custom-rootfs-*`.
- The toolkit's USB autoroot stick and restore guide are the first-class
  recovery path.

See [Recovery](docs/guides/recovery.md).

## Secrets and redaction

The public tree and any shared profile, issue, or Discussion must not contain:

- real TV serial numbers, MAC addresses, SSIDs or BSSIDs, access codes,
  pairing PINs, pairing credentials, HomeKit codes, or
  `.jointspace_credentials.json`;
- real home or public IP addresses or workstation usernames;
- private keys or generated TLS certificates;
- raw packet captures or logs with device identifiers;
- vendor firmware packages or extracted vendor filesystems.

Examples use documentation addresses (`192.0.2.0/24`), documentation MACs
(`02:00:00:00:00:00`), and placeholder serials.

## Reporting

Use GitHub's private security advisory form:
https://github.com/abbguslof/freetitan/security/advisories/new

Do not open a public issue or Discussion for an unfixed vulnerability. Do not
paste real serials, MACs, SSIDs, IPs, access codes, pairing data, or vendor
firmware into public places. If the advisory form is unavailable, open an
issue that says only that you have a security report to share, with no exploit
details.

Please report:

- accidentally committed credentials or real device identifiers;
- a hook, installer, or server change that can damage hardware outside the
  documented restore path;
- a documentation error that could make a reader brick a device;
- a security issue in the tooling, server, or API (for example, a path
  traversal, a cross-origin write bypass, or an unsafe deploy target).

Include:

- the repository version or commit;
- the affected file, route, or path;
- reproduction steps and impact;
- the closest [CWE](https://cwe.mitre.org/). GitHub requires a CWE on the
  private report. Pick the nearest match; if none fits, choose the closest
  general class and explain why in the description. Do not delay the report
  over the classification;
- the model, chassis, and firmware if the issue is device-specific. Redact
  serials, MACs, SSIDs, access codes, pairing credentials, and private IPs
  unless they are necessary for the private report.

This is a volunteer project. Triage happens through the private advisory.
Security fixes target the current `main` branch and the latest release; older
tags are not backported by default.

## Safe use

- Use this only on hardware you own or are authorised to modify.
- Keep the USB autoroot stick and a full eMMC backup before boot-area work.
- Do not deploy this against third-party devices, rental units, or shared
  displays.
- Do not use the tooling to bypass content protection.
- Read the toolkit's safety and recovery notes before a firmware update.
