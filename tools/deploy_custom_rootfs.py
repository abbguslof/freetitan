#!/usr/bin/env python3
"""Push the FreeTitan custom rootfs/data images and install the boot hook.

The TV must already be reachable on its root shell (TCP :2323) and have the
static busybox at /mtd_rwarea/apdat/busybox (the USB autoroot payload).

Examples:
  python3 tools/deploy_custom_rootfs.py --check
  python3 tools/deploy_custom_rootfs.py
  python3 tools/deploy_custom_rootfs.py --reboot
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shlex
import socket
import sys
import threading
import time
from datetime import datetime, timezone
from pathlib import Path

from tv_shell import TVShell, TVShellError

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DIST = REPO_ROOT / "dist" / "custom-rootfs"
DEFAULT_HOOK = REPO_ROOT / "tools" / "custom_rootfs_boot.sh"
ALLOWED_INSTALL_PREFIXES = ("/swdl/", "/mtd_rwarea/apdat/")
BUSYBOX = "/mtd_rwarea/apdat/busybox"
CUSTOMER_ENV = "/mtd_rwarea/apdat/customer_env.sh"
OLD_SMALL_LAYER_BACKUP = (
    "/mtd_rwarea/apdat/customer_env.sh.bak-before-custom-squash-20261105"
)


class DeployError(RuntimeError):
    pass


def md5_file(path: Path) -> str:
    digest = hashlib.md5()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def local_ip(host: str, port: int) -> str:
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect((host, port))
        return sock.getsockname()[0]
    finally:
        sock.close()


def push_file(
    shell: TVShell,
    source: Path,
    dest: str,
    host_ip: str,
    expected_md5: str,
    decompress: bool,
    timeout: float,
    resume: bool = True,
) -> str:
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(("0.0.0.0", 0))
    server.listen(1)
    server.settimeout(60)
    port = server.getsockname()[1]
    dest_q = shlex.quote(dest)
    part = dest + ".part"
    part_q = shlex.quote(part)
    source_size = source.stat().st_size
    offset = 0
    if resume and not decompress:
        size_out = shell.run(
            f"stat -c %s {part_q} 2>/dev/null || echo 0", timeout=15
        )
        sizes = re.findall(r"^\s*(\d+)\s*$", size_out, re.MULTILINE)
        part_size = int(sizes[-1]) if sizes else 0
        if 0 < part_size < source_size:
            offset = part_size
            print(
                f"resuming {dest} at {offset}/{source_size} bytes", flush=True
            )
    if offset == 0:
        shell.run(f"rm -f {part_q}", timeout=15)
    if decompress:
        pipeline = (
            f"{BUSYBOX} nc {host_ip} {port} | {BUSYBOX} gunzip -c > {part_q}"
        )
    elif offset:
        pipeline = f"{BUSYBOX} nc {host_ip} {port} >> {part_q}"
    else:
        pipeline = f"{BUSYBOX} nc {host_ip} {port} > {part_q}"
    command = (
        f"{pipeline}; echo PUSH_RC=$?; ls -l {part_q}; md5sum {part_q}"
    )
    result = {}

    def worker():
        try:
            result["out"] = shell.run(command, timeout=timeout)
        except Exception as exc:  # noqa: BLE001 - reported to caller
            result["err"] = exc

    thread = threading.Thread(target=worker, daemon=True)
    thread.start()
    try:
        conn, _ = server.accept()
    except socket.timeout as exc:
        thread.join(timeout=5)
        server.close()
        raise DeployError(
            f"TV did not connect for {dest}; check {BUSYBOX} and the TV IP"
        ) from exc
    try:
        conn.settimeout(600)
        with source.open("rb") as handle:
            handle.seek(offset)
            sent = offset
            last_report = offset
            while True:
                chunk = handle.read(1024 * 1024)
                if not chunk:
                    break
                conn.sendall(chunk)
                sent += len(chunk)
                if sent - last_report >= 8 * 1024 * 1024 or sent == source_size:
                    last_report = sent
                    print(
                        f"  {dest}: {sent}/{source_size} "
                        f"({sent * 100 // source_size}%)",
                        flush=True,
                    )
        try:
            conn.shutdown(socket.SHUT_WR)
        except OSError:
            pass
    finally:
        conn.close()
        server.close()
    thread.join(timeout=timeout + 120)
    if thread.is_alive():
        raise DeployError(f"push timed out: {dest}")
    if "err" in result:
        raise DeployError(f"push failed: {result['err']}")
    out = result.get("out", "")
    matches = re.findall(r"\b([0-9a-fA-F]{32})\b", out)
    if not matches:
        raise DeployError(f"no md5 in TV output for {dest}:\n{out[-2000:]}")
    observed = matches[-1].lower()
    if observed != expected_md5.lower():
        raise DeployError(
            f"md5 mismatch for {dest}: expected {expected_md5}, got {observed}"
        )
    shell.run(f"mv -f {part_q} {dest_q}", timeout=30)
    return out


def install_hook(shell: TVShell, hook_path: Path, install_dir: str):
    body = hook_path.read_text(encoding="utf-8")
    if body.startswith("#!"):
        body = body.split("\n", 1)[1]
    body = body.replace("INSTALL=/swdl/freetitan", f"INSTALL={install_dir}")
    if "FREETITAN_HOOK_EOF" in body:
        raise DeployError("hook file contains the heredoc delimiter")
    backup = (
        "/mtd_rwarea/apdat/customer_env.sh.bak-before-custom-rootfs-"
        + datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    )
    script = f"""set -e
cp {CUSTOMER_ENV} {backup}
if grep -q '^# FreeTitan custom SquashFS layer' {CUSTOMER_ENV} 2>/dev/null && [ -f {OLD_SMALL_LAYER_BACKUP} ]; then
  cp {OLD_SMALL_LAYER_BACKUP} {CUSTOMER_ENV}
fi
sed -i '/# BEGIN FREETITAN CUSTOM ROOTFS/,/# END FREETITAN CUSTOM ROOTFS/d' {CUSTOMER_ENV}
cat >> {CUSTOMER_ENV} <<'FREETITAN_HOOK_EOF'
{body}
FREETITAN_HOOK_EOF
sync
echo HOOK_INSTALLED
tail -n 50 {CUSTOMER_ENV}
"""
    out = shell.run(script, timeout=60)
    if "HOOK_INSTALLED" not in out:
        raise DeployError(f"hook install failed:\n{out[-3000:]}")
    if "# BEGIN FREETITAN CUSTOM ROOTFS" not in out:
        raise DeployError(f"hook not visible after install:\n{out[-3000:]}")
    return backup


def check_local(rootfs: Path, data: Path | None, manifest_path: Path, hook: Path):
    if not rootfs.is_file():
        raise DeployError(f"rootfs image not found: {rootfs}")
    if data is not None and not data.is_file():
        raise DeployError(f"data image not found: {data}")
    if not hook.is_file():
        raise DeployError(f"hook not found: {hook}")
    manifest = {}
    if manifest_path.is_file():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    print(f"rootfs: {rootfs} ({rootfs.stat().st_size} bytes)")
    if data is not None:
        print(f"data:   {data} ({data.stat().st_size} bytes)")
    print(f"hook:   {hook}")
    if manifest:
        print(f"version: {manifest.get('version')}")
        print(f"built:   {manifest.get('built_at')}")
    return manifest


def resolve_data(dist: Path, manifest: dict, explicit: str | None) -> Path | None:
    if explicit:
        return Path(explicit)
    if manifest.get("data_gz") and (dist / manifest["data_gz"]["file"]).is_file():
        return dist / manifest["data_gz"]["file"]
    if manifest.get("data") and (dist / manifest["data"]["file"]).is_file():
        return dist / manifest["data"]["file"]
    return None


def free_kb(shell: TVShell, install_dir: str) -> int | None:
    out = shell.run(f"df -k {shlex.quote(install_dir)} 2>/dev/null || df -k /swdl", timeout=20)
    for line in out.splitlines():
        match = re.search(r"\s(\d+)\s+(\d+)\s+(\d+)\s+(\d+)%\s", line)
        if match:
            return int(match.group(3))
    return None


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="192.168.0.49")
    parser.add_argument("--port", type=int, default=2323)
    parser.add_argument("--dist", default=str(DEFAULT_DIST))
    parser.add_argument("--rootfs", default=None)
    parser.add_argument("--data", default=None)
    parser.add_argument("--manifest", default=None)
    parser.add_argument("--hook", default=str(DEFAULT_HOOK))
    parser.add_argument("--install-dir", default="/swdl/freetitan")
    parser.add_argument("--host-ip", default=None)
    parser.add_argument("--timeout", type=float, default=900.0)
    parser.add_argument("--no-hook", action="store_true")
    parser.add_argument("--reboot", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args(argv)

    dist = Path(args.dist).resolve()
    manifest_path = Path(args.manifest) if args.manifest else dist / "manifest.json"
    manifest = {}
    try:
        if manifest_path.is_file():
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        rootfs = Path(args.rootfs) if args.rootfs else dist / "rootfs.sqsh"
        data = resolve_data(dist, manifest, args.data)
        hook = Path(args.hook).resolve()
        manifest = check_local(rootfs, data, manifest_path, hook)
        if not args.install_dir.startswith(ALLOWED_INSTALL_PREFIXES):
            raise DeployError(
                f"install dir must be under /swdl/ or /mtd_rwarea/apdat/: "
                f"{args.install_dir}"
            )
        if args.check:
            return 0

        shell = TVShell(args.host, args.port)
        ident = shell.run("id; uname -a", timeout=20)
        if "uid=0(root)" not in ident:
            raise DeployError(f"not a root shell:\n{ident[-2000:]}")
        bb = shell.run(f"test -x {BUSYBOX} && echo BUSYBOX_OK", timeout=15)
        if "BUSYBOX_OK" not in bb:
            raise DeployError(
                f"{BUSYBOX} missing; boot the USB autoroot stick first"
            )
        shell.run(f"mkdir -p {shlex.quote(args.install_dir)}", timeout=20)

        rootfs_size = rootfs.stat().st_size
        data_size = 0
        if data is not None:
            if manifest.get("data") and data.name.endswith(".gz"):
                data_size = int(manifest["data"]["size"])
            else:
                data_size = data.stat().st_size
        need_kb = (rootfs_size + data_size) // 1024 + 65536
        avail = free_kb(shell, args.install_dir)
        if avail is not None and avail < need_kb:
            raise DeployError(
                f"not enough space in {args.install_dir}: need ~{need_kb} KiB, "
                f"have {avail} KiB"
            )

        host_ip = args.host_ip or local_ip(args.host, args.port)
        rootfs_dest = f"{args.install_dir}/rootfs.sqsh"
        rootfs_md5 = (
            manifest.get("rootfs", {}).get("md5") or md5_file(rootfs)
        )
        print(f"pushing rootfs -> {rootfs_dest} ({rootfs_size} bytes)")
        push_file(
            shell,
            rootfs,
            rootfs_dest,
            host_ip,
            rootfs_md5,
            decompress=False,
            timeout=args.timeout,
        )
        print("rootfs ok")

        if data is not None:
            data_dest = f"{args.install_dir}/data.img"
            decompress = data.name.endswith(".gz")
            if decompress:
                data_md5 = manifest.get("data", {}).get("md5")
                if not data_md5:
                    raw = dist / "data.img"
                    if not raw.is_file():
                        raise DeployError(
                            "cannot verify compressed data: data.img missing"
                        )
                    data_md5 = md5_file(raw)
            else:
                data_md5 = manifest.get("data", {}).get("md5") or md5_file(data)
            print(f"pushing data -> {data_dest} (decompress={decompress})")
            push_file(
                shell,
                data,
                data_dest,
                host_ip,
                data_md5,
                decompress=decompress,
                timeout=args.timeout,
            )
            print("data ok")

        if not args.no_hook:
            backup = install_hook(shell, hook, args.install_dir)
            print(f"hook installed; backup: {backup}")

        print("")
        print("next:")
        print("  reboot -f")
        print("  chroot /tmp/freetitan-root /usr/bin/freetitan-init check")
        print("  cat /mtd_rwarea/apdat/freetitan-dashboard-url")
        if args.reboot:
            print("rebooting...")
            try:
                shell.run("reboot -f", timeout=10)
            except TVShellError:
                pass
        return 0
    except (DeployError, TVShellError, OSError, ValueError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
