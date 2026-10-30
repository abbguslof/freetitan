# Tools

| Tool | Runs on | Purpose |
| :--- | :--- | :--- |
| `autoroot_usb.py` + `../payloads/` | workstation | Build the USB root shell (from the public repo). |
| `deploy_swdl.py` | workstation | Build/inspect a local UI/config bundle. Does not touch the TV. |
| `backup_restore.sh` | TV (root) | Back up the small `apdat`/UI state; reset the UI symlink. |
| `capture_evidence.sh` | TV (root) | Capture a redacted state snapshot for an experiment. |
| `open_offline_launcher.c` | TV (preload) | Sends `BTCTL_CMD_OPEN_OFFLINELAUNCHER` (`0x74`) to `/brctl_mq`; open the stock offline launcher without a network block or Pi-hole. |
| `cdp_probe.py` | workstation | List/control the TV browser's CDP `:7788` endpoints. `navigate` drives an existing target over WebSocket and `screenshot` captures its viewport; `open`/`activate`/`close`/`navigate` require `--yes`. |
| `research/` | workstation | Copies of the public repo's research tools (JointSpace, Ambilight, NVM, EDID, channel maps, staging). |

## Root recovery

`autoroot_usb.py` expects `payloads/` at the repo root. It is the same known-good
tool from the public repo. Use it before any TV-side experiment.

## Offline-launcher trigger

`open_offline_launcher.c` is an ARM hard-float shared object. It sends a
7668-byte, zero-filled `0x74` message to `/brctl_mq`; this is the on-device
offline-launcher trigger. Build it with an ARM-capable `ld.lld` on `PATH`:

```bash
clang --target=armv7-linux-gnueabihf -march=armv7-a -mfloat-abi=hard \
  -mfpu=neon -fPIC -shared -nostdlib -fuse-ld=lld -O2 \
  -o /tmp/libfreetitan-open-offline.so tools/open_offline_launcher.c

# On the TV, after staging the .so:
LD_PRELOAD=/mtd_rwarea/apdat/libfreetitan-open-offline.so /usr/bin/id
```

The constructor writes `/mtd_rwarea/apdat/open-offline.log` (`sent`,
`send-failed`, or `queue-not-found`). It is a trigger, not a page replacement;
the stock offline launcher must exist. Do not use it to replace the browser app.

## `/swdl` staging

`deploy_swdl.py` only builds a bundle and prints a staging command. It refuses
destinations outside `/swdl/` or `/mtd_rwarea/apdat/`, refuses symlinks, and
records SHA-256 for every file. Do not extract a bundle over the live UI until
the marker/PoC stage is understood.

## Evidence

`capture_evidence.sh` writes to `/mtd_rwarea/apdat/evidence-<timestamp>.txt`.
Copy it to `assets/evidence/` on the workstation; `assets/` is gitignored.
