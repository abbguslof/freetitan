# Contributing

Solo/private research repo. Keep changes small, reversible, and documented.

## Setup

```bash
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 -m unittest discover tests
```

## Rules

- No secrets, real device identifiers, vendor firmware, or raw captures in git.
  Use `assets/` (gitignored) for local firmware/evidence.
- Phase 1 must not write to the rootfs, bootloader, or eMMC.
- Every TV-side change needs a recovery note and a rollback command.
- Prefer the vendor seams: `customer_env.sh`, `/swdl`, `/mtd_apdat/ui/page`.
- Use documentation placeholders (`<TV_IP>`, `192.0.2.0/24`,
  `02:00:00:00:00:00`) in docs.
- Add a test for bundling, config parsing, or path safety.

## Hardware test note

Record the model/firmware, the exact change, the observed result, and the
rollback. Keep redacted logs in `assets/evidence/` (not tracked).
