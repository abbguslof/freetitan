# Security and safety

FreeTitan runs on a TV you own and have already rooted with the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
Use it for local control and repair of that device. Do not use it against
devices you do not own.

## What FreeTitan changes

- It writes `/swdl/freetitan/rootfs.sqsh` and `data.img`.
- It appends a hook to `/mtd_rwarea/apdat/customer_env.sh` and writes backups
  and a dashboard URL under `/mtd_rwarea/apdat`.
- It starts a local server on `:8088`.
- The optional Home hook copies the native PHI page under `/swdl/UI` and adds a
  loader.

It does not write the signed rootfs, bootloader, eMMC boot areas, kernel, or
NFSB images.

## Exposure

- **Home and API.** The server has no access token by default, listens on the
  LAN, and the init opens port 8088 in the boot firewall. Set a token in
  `/var/lib/freetitan/server.json` before exposing it beyond a trusted network.
  Do not port-forward it.
- **HomeKit.** The server advertises a HAP accessory on `:51826` after pairing.
  The init opens that port too. The setup code appears in `/setup/` and
  `/remote/`. Do not port-forward 51826.
- **Root shell.** The toolkit's autoroot shell on `:2323` has no
  authentication. It is reachable from the LAN while it runs. Use it on a
  trusted network and remove the USB stick when you are done.
- **CDP.** The TV's Chrome DevTools port (`:7788`) is a local debug surface.
  It is not part of the FreeTitan path and should not be exposed to the
  internet.
- **Home hook.** It changes the native Home surface. Remove it with
  `tools/install_home_hook.py --remove` and a cold boot if it misbehaves.

## Recovery

- Kill switch: `touch /mtd_rwarea/apdat/no_custom_rootfs` and cold boot.
- Hook backups: `customer_env.sh.bak-before-custom-rootfs-*`.
- The toolkit's USB autoroot stick and restore guide are the first-class
  recovery path.

See [Recovery](docs/guides/recovery.md).

## Reporting

Use GitHub's private security advisory form:
https://github.com/abbguslof/freetitan/security/advisories/new

Do not open a public issue for an unfixed vulnerability. Do not paste real
serials, MACs, SSIDs, IPs, pairing data, or vendor firmware into public places.
If the advisory form is unavailable, open an issue that says only that you have
a security report to share, with no exploit details.
