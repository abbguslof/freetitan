# Security and safety (private repo)

This is a private, owned-device research project. The TV is a personal device;
the work is about local control, privacy, and right-to-repair, not remote
attacks on third parties.

## Threat model

- Physical access to the TV and its USB port is assumed for the root path.
- The persistent hook is installed from a root shell you already control.
- The custom rootfs installs under `/swdl/freetitan` and writes the data image;
  the hook writes its backup and dashboard URL under `/mtd_rwarea/apdat`. The
  read-only rootfs, bootloader, eMMC, and signed NFSB images stay untouched.
- The custom rootfs runs as a chroot on the stock kernel. The stock UI
  continues; the kill switch is `no_custom_rootfs`.
- The local dashboard httpd listens on `:8088`. Restrict it at the firewall if
  you do not want LAN access.

## Rules

- Keep `assets/`, `dist/`, `.env`, pairing credentials, certificates, private
  keys, and the raw `live-recon/` captures out of git.
- Do not publish vendor firmware, extracted vendor filesystems, or the built
  rootfs/data images.
- Keep the USB autoroot stick and a pristine NVM/EDID backup.
- Test one change at a time; capture evidence before and after.
- If a change can break the UI before the recovery shell starts, do not deploy
  it without a cold-boot/USB recovery path.

## Recovery first

The public repo's USB autoroot stick is the recovery path. The persistence hook
is removable from `/mtd_rwarea/apdat/customer_env.sh`. The custom rootfs has a
kill switch (`no_custom_rootfs`) and hook backups
(`customer_env.sh.bak-before-clean-hook-*` and
`bak-before-custom-rootfs-*`). See
[docs/guides/recovery.md](docs/guides/recovery.md).

## Reporting

This is a private repo. Open an issue or note the finding in
`docs/research/06-open-questions.md`; do not paste real serials, MACs, SSIDs,
IPs, or pairing data into public places.
