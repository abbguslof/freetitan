#!/usr/bin/env python3
"""Build a TV-side USB installer bundle for the FreeTitan custom rootfs.

The bundle is copied to the root of a FAT32 USB stick. From the TV root shell:

  mkdir -p /tmp/usb
  mount -t vfat /dev/sda1 /tmp/usb
  sh /tmp/usb/freetitan-deploy/install.sh
  reboot -f

The installer verifies checksums, copies rootfs.sqsh/data.img locally to
/swdl/freetitan, installs the boot hook, and prints the recovery notes.
"""

from __future__ import annotations

import argparse
import hashlib
import shutil
import sys
from pathlib import Path

from safety import SafetyError, clean_output_dir, validate_install_dir

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DIST = REPO_ROOT / "dist" / "custom-rootfs"
DEFAULT_OUT = REPO_ROOT / "dist" / "freetitan-usb" / "freetitan-deploy"
DEFAULT_HOOK = REPO_ROOT / "tools" / "custom_rootfs_boot.sh"

INSTALL_SH = """#!/bin/sh
set -e
SRC=$(cd "$(dirname "$0")" && pwd)
DST=__INSTALL_DIR__
BB=/mtd_rwarea/apdat/busybox
ENV_FILE=/mtd_rwarea/apdat/customer_env.sh
[ -x "$BB" ] || { echo "missing $BB (boot the USB autoroot stick first)"; exit 1; }
cd "$SRC"

install_file() {
    src=$1
    dst=$2
    tmp="$dst.part"
    rm -f "$tmp"
    cp "$src" "$tmp"
    chmod 644 "$tmp"
    sync
    mv -f "$tmp" "$dst"
}

echo "== verifying bundle =="
$BB sha256sum -c SHA256SUMS
echo "== installing to $DST =="
mkdir -p "$DST"
install_file "$SRC/rootfs.sqsh" "$DST/rootfs.sqsh"
if [ -f "$DST/data.img" ]; then
    backup="$DST/data.img.bak-$(date +%Y%m%dT%H%M%SZ)"
    echo "keeping the current writable data at $backup"
    cp -a "$DST/data.img" "$backup"
fi
install_file "$SRC/data.img" "$DST/data.img"

echo "== installing boot hook =="
cat "$ENV_FILE" >/dev/null 2>&1 || { echo "missing $ENV_FILE"; exit 1; }
cp "$ENV_FILE" "$ENV_FILE.bak-before-custom-rootfs-$(date +%Y%m%dT%H%M%SZ)"
if grep -q '^# FreeTitan custom SquashFS layer' "$ENV_FILE" 2>/dev/null &&
   [ -f /mtd_rwarea/apdat/customer_env.sh.bak-before-custom-squash-20261105 ]; then
    cp /mtd_rwarea/apdat/customer_env.sh.bak-before-custom-squash-20261105 "$ENV_FILE"
fi
begin=$(grep -c '^# BEGIN FREETITAN CUSTOM ROOTFS' "$ENV_FILE" 2>/dev/null || true)
end=$(grep -c '^# END FREETITAN CUSTOM ROOTFS' "$ENV_FILE" 2>/dev/null || true)
begin=${begin:-0}
end=${end:-0}
if [ "$begin" != "$end" ]; then
    echo "HOOK_MARKERS_UNBALANCED (BEGIN=$begin END=$end); refusing to edit $ENV_FILE"
    exit 1
fi
sed -i '/^# BEGIN FREETITAN CUSTOM ROOTFS/,/^# END FREETITAN CUSTOM ROOTFS/d' "$ENV_FILE"
cat "$SRC/boot-hook.sh" >> "$ENV_FILE"
sync
echo "== installed =="
ls -l "$DST"
tail -n 40 "$ENV_FILE"
echo "reboot -f"
"""

README = """FreeTitan USB deploy
====================

1. Copy this whole freetitan-deploy directory to the root of a FAT32 USB stick.
2. Plug the stick into the TV.
3. From the TV root shell (nc TV_IP 2323):

     mkdir -p /tmp/usb
     mount -t vfat /dev/sda1 /tmp/usb
     sh /tmp/usb/freetitan-deploy/install.sh
     reboot -f

4. After reboot:

     chroot /tmp/freetitan-root /usr/bin/freetitan-init check
     cat /mtd_rwarea/apdat/freetitan-dashboard-url

Kill switch: create /mtd_rwarea/apdat/no_custom_rootfs and cold boot.
Backup: /mtd_rwarea/apdat/customer_env.sh.bak-before-custom-rootfs-<ts>
Writable data: the previous data.img is kept as data.img.bak-<ts>.
"""


class BundleError(RuntimeError):
    pass


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def build(dist: Path, out: Path, hook: Path, install_dir: str, force: bool):
    rootfs = dist / "rootfs.sqsh"
    data = dist / "data.img"
    manifest = dist / "manifest.json"
    for path in (rootfs, data, manifest, hook):
        if not path.is_file():
            raise BundleError(f"missing: {path}")
    install_dir = validate_install_dir(install_dir)
    out = clean_output_dir(out, force)
    shutil.copy2(rootfs, out / "rootfs.sqsh")
    shutil.copy2(data, out / "data.img")
    shutil.copy2(manifest, out / "manifest.json")
    hook_text = hook.read_text(encoding="utf-8")
    hook_text = hook_text.replace("INSTALL=/swdl/freetitan", f"INSTALL={install_dir}")
    (out / "boot-hook.sh").write_text(hook_text, encoding="utf-8")
    (out / "install.sh").write_text(
        INSTALL_SH.replace("__INSTALL_DIR__", install_dir), encoding="utf-8"
    )
    (out / "README.txt").write_text(README, encoding="utf-8")
    (out / "install.sh").chmod(0o755)
    lines = []
    for name in ("rootfs.sqsh", "data.img", "boot-hook.sh"):
        lines.append(f"{sha256_file(out / name)}  {name}")
    (out / "SHA256SUMS").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return out


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", default=str(DEFAULT_DIST))
    parser.add_argument("--out", default=str(DEFAULT_OUT))
    parser.add_argument("--hook", default=str(DEFAULT_HOOK))
    parser.add_argument("--install-dir", default="/swdl/freetitan")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args(argv)
    try:
        out = build(
            Path(args.dist).resolve(),
            Path(args.out).resolve(),
            Path(args.hook).resolve(),
            args.install_dir,
            args.force,
        )
    except (BundleError, SafetyError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    print(f"bundle: {out}")
    for path in sorted(out.iterdir()):
        print(f"  {path.name} ({path.stat().st_size} bytes)")
    print("copy the freetitan-deploy directory to the USB stick root")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
