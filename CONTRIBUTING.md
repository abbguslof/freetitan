# Contributing

FreeTitan is the custom userspace after root. The jailbreak, persistence, and
recovery path live in the
[Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools).
Please send root-path changes there.

## Setup

```bash
python3 -m venv .venv
. .venv/bin/activate
python3 -m unittest discover tests
(cd third_party/cactarium && go test ./...)
python3 tests/check_docs_links.py
```

## Rules

- No secrets, real device identifiers, vendor firmware, or raw captures in git.
  Use `assets/` (gitignored) for local firmware and evidence.
- FreeTitan writes only `/swdl/freetitan` and its hook/backups under
  `/mtd_rwarea/apdat`. Do not add rootfs, bootloader, eMMC boot-area, kernel,
  or NFSB writes.
- Every TV-side change needs a recovery note and a rollback command.
- Prefer the existing seams: `customer_env.sh`, `/swdl/freetitan`,
  `/etc/freetitan/bind-mounts`, and the Home hook.
- Use placeholders (`<TV_IP>`, `192.0.2.0/24`, `02:00:00:00:00:00`) in docs.
- Add a test for bundling, config parsing, path safety, or the rootfs helpers.
  Do not hard-code the test count in prose.

## Hardware reports

Include the model, chassis, firmware, FreeTitan revision, commands, observed
result, and recovery path. Redact serials, MACs, SSIDs, IPs, tokens, pairing
data, and vendor firmware.

## Pull requests

- Keep generated images, firmware, and credentials out of the diff.
- Update the matching doc when behavior changes.
- Run the tests, the Go tests, the docs link check, and `sh -n` on changed
  shell files before opening a PR.
