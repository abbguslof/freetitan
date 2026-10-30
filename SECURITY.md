# Security and safety (private repo)

This is a private, owned-device research project. The TV is a personal device;
the work is about local control, privacy, and right-to-repair, not remote
attacks on third parties.

## Threat model

- Physical access to the TV and its USB port is assumed for the root path.
- The persistent hook is installed from a root shell you already control.
- Phase 1 does not modify the read-only rootfs, bootloader, or eMMC.
- No remote listener is started except the recovery shell you explicitly run.

## Rules

- Keep `assets/`, `.env`, pairing credentials, certificates, and private keys
  out of git.
- Do not publish vendor firmware or extracted vendor filesystems.
- Keep the USB autoroot stick and a pristine NVM/EDID backup.
- Test one change at a time; capture evidence before and after.
- If a change can break the UI before the recovery shell starts, do not deploy
  it without a cold-boot/USB recovery path.

## Recovery first

The public repo's USB autoroot stick is the recovery path. The persistence hook
is removable from `/mtd_rwarea/apdat/customer_env.sh`. See
[docs/guides/recovery.md](docs/guides/recovery.md).

## Reporting

This is a private repo. Open an issue or note the finding in
`docs/research/06-open-questions.md`; do not paste real serials, MACs, SSIDs,
IPs, or pairing data into public places.
