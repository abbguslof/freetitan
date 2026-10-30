# Tools

| Tool | Runs on | Purpose |
| :--- | :--- | :--- |
| `autoroot_usb.py` + `../payloads/` | workstation | Build the USB root shell (from the public repo). |
| `deploy_swdl.py` | workstation | Build/inspect a local UI/config bundle. Does not touch the TV. |
| `backup_restore.sh` | TV (root) | Back up the small `apdat`/UI state; reset the UI symlink. |
| `capture_evidence.sh` | TV (root) | Capture a redacted state snapshot for an experiment. |
| `cdp_probe.py` | workstation | List/control the TV browser's CDP `:7788` discovery endpoints. `open`/`activate`/`close` require `--yes`. |
| `research/` | workstation | Copies of the public repo's research tools (JointSpace, Ambilight, NVM, EDID, channel maps, staging). |

## Root recovery

`autoroot_usb.py` expects `payloads/` at the repo root. It is the same known-good
tool from the public repo. Use it before any TV-side experiment.

## `/swdl` staging

`deploy_swdl.py` only builds a bundle and prints a staging command. It refuses
destinations outside `/swdl/` or `/mtd_rwarea/apdat/`, refuses symlinks, and
records SHA-256 for every file. Do not extract a bundle over the live UI until
the marker/PoC stage is understood.

## Evidence

`capture_evidence.sh` writes to `/mtd_rwarea/apdat/evidence-<timestamp>.txt`.
Copy it to `assets/evidence/` on the workstation; `assets/` is gitignored.
