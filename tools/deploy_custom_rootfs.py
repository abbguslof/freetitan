#!/usr/bin/env python3
"""Push the FreeTitan custom rootfs/data images and install the boot hook.

The TV must already be reachable on its root shell (TCP :2323) and have the
static BusyBox at /mtd_rwarea/apdat/busybox (from the toolkit root).

Examples:
  python3 tools/deploy_custom_rootfs.py --check
  python3 tools/deploy_custom_rootfs.py --host <TV_IP>
  python3 tools/deploy_custom_rootfs.py --host <TV_IP> --keep-data --reboot
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shlex
import socket
import sys
import threading
from datetime import datetime, timezone
from pathlib import Path

from safety import SafetyError, validate_install_dir
from tv_shell import TVShell, TVShellError

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DIST = REPO_ROOT / "dist" / "custom-rootfs"
DEFAULT_HOOK = REPO_ROOT / "tools" / "custom_rootfs_boot.sh"
BUSYBOX = "/mtd_rwarea/apdat/busybox"
CUSTOMER_ENV = "/mtd_rwarea/apdat/customer_env.sh"
OLD_SMALL_LAYER_BACKUP = (
    "/mtd_rwarea/apdat/customer_env.sh.bak-before-custom-squash-20261105"
)


class DeployError(RuntimeError):
    pass


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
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
    expected_sha256: str,
    decompress: bool,
    timeout: float,
    peer_host: str,
    resume: bool = True,
) -> str:
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind((host_ip, 0))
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
    # Keep nc off the telnet PTY: otherwise it consumes the queued shell
    # marker line, sends it back to the push socket, and stalls the transfer.
    if decompress:
        pipeline = (
            f"{BUSYBOX} nc {host_ip} {port} < /dev/null | "
            f"{BUSYBOX} gunzip -c > {part_q}"
        )
    elif offset:
        pipeline = f"{BUSYBOX} nc {host_ip} {port} < /dev/null >> {part_q}"
    else:
        pipeline = f"{BUSYBOX} nc {host_ip} {port} < /dev/null > {part_q}"
    command = (
        f"{pipeline}; echo PUSH_RC=$?; ls -l {part_q}; "
        f"{BUSYBOX} sha256sum {part_q}"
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
        conn, addr = server.accept()
    except socket.timeout as exc:
        thread.join(timeout=5)
        server.close()
        raise DeployError(
            f"TV did not connect for {dest}; check {BUSYBOX} and the TV IP"
        ) from exc
    if addr[0] != peer_host:
        conn.close()
        server.close()
        thread.join(timeout=5)
        raise DeployError(
            f"unexpected push peer {addr[0]} (expected {peer_host}); refusing"
        )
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
    matches = re.findall(r"\b([0-9a-fA-F]{64})\b", out)
    if not matches:
        raise DeployError(f"no sha256 in TV output for {dest}:\n{out[-2000:]}")
    observed = matches[-1].lower()
    if observed != expected_sha256.lower():
        raise DeployError(
            f"sha256 mismatch for {dest}: expected {expected_sha256}, got {observed}"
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
    env_q = shlex.quote(CUSTOMER_ENV)
    script = f"""set -e
cp {env_q} {shlex.quote(backup)}
if grep -q '^# FreeTitan custom SquashFS layer' {env_q} 2>/dev/null && [ -f {shlex.quote(OLD_SMALL_LAYER_BACKUP)} ]; then
  cp {shlex.quote(OLD_SMALL_LAYER_BACKUP)} {env_q}
fi
begin=$(grep -c '^# BEGIN FREETITAN CUSTOM ROOTFS' {env_q} 2>/dev/null || true)
end=$(grep -c '^# END FREETITAN CUSTOM ROOTFS' {env_q} 2>/dev/null || true)
begin=${{begin:-0}}
end=${{end:-0}}
if [ "$begin" != "$end" ]; then
  echo "HOOK_MARKERS_UNBALANCED begin=$begin end=$end"
  exit 1
fi
sed -i '/^# BEGIN FREETITAN CUSTOM ROOTFS/,/^# END FREETITAN CUSTOM ROOTFS/d' {env_q}
cat >> {env_q} <<'FREETITAN_HOOK_EOF'
{body}
FREETITAN_HOOK_EOF
sync
echo HOOK_INSTALLED
tail -n 50 {env_q}
"""
    out = shell.run_ok(script, timeout=60)
    shell.run("grep -q '^# BEGIN FREETITAN CUSTOM ROOTFS' " + env_q, timeout=15)
    if shell.last_exit_code != 0:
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
    parser.add_argument(
        "--host",
        default=None,
        help="TV address (default: $FREETITAN_TV_HOST; required unless --check)",
    )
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
    parser.add_argument(
        "--keep-data",
        action="store_true",
        help="keep the TV's writable data image (do not push data.img)",
    )
    parser.add_argument("--reboot", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args(argv)
    if args.host is None:
        args.host = os.environ.get("FREETITAN_TV_HOST")

    dist = Path(args.dist).resolve()
    manifest_path = Path(args.manifest) if args.manifest else dist / "manifest.json"
    manifest = {}
    try:
        if manifest_path.is_file():
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        rootfs = Path(args.rootfs) if args.rootfs else dist / "rootfs.sqsh"
        data = None if args.keep_data else resolve_data(dist, manifest, args.data)
        hook = Path(args.hook).resolve()
        manifest = check_local(rootfs, data, manifest_path, hook)
        install_dir = validate_install_dir(args.install_dir)
        if args.check:
            return 0
        if not args.host:
            raise DeployError("--host or FREETITAN_TV_HOST is required")
        try:
            peer_host = socket.gethostbyname(args.host)
        except OSError as exc:
            raise DeployError(f"cannot resolve TV host {args.host}: {exc}") from exc

        shell = TVShell(args.host, args.port)
        ident = shell.run("id; uname -a", timeout=20)
        if "uid=0(root)" not in ident:
            raise DeployError(f"not a root shell:\n{ident[-2000:]}")
        try:
            shell.run_ok(f"test -x {BUSYBOX}", timeout=15)
        except TVShellError as exc:
            raise DeployError(
                f"{BUSYBOX} missing; boot the USB autoroot stick first"
            ) from exc
        shell.run(f"mkdir -p {shlex.quote(install_dir)}", timeout=20)

        rootfs_size = rootfs.stat().st_size
        data_size = 0
        if data is not None:
            if manifest.get("data") and data.name.endswith(".gz"):
                data_size = int(manifest["data"]["size"])
            else:
                data_size = data.stat().st_size
        need_kb = (rootfs_size + data_size) // 1024 + 65536
        avail = free_kb(shell, install_dir)
        if avail is not None and avail < need_kb:
            raise DeployError(
                f"not enough space in {install_dir}: need ~{need_kb} KiB, "
                f"have {avail} KiB"
            )

        host_ip = args.host_ip or local_ip(args.host, args.port)
        rootfs_dest = f"{install_dir}/rootfs.sqsh"
        rootfs_sha256 = (
            manifest.get("rootfs", {}).get("sha256") or sha256_file(rootfs)
        )
        print(f"pushing rootfs -> {rootfs_dest} ({rootfs_size} bytes)")
        push_file(
            shell,
            rootfs,
            rootfs_dest,
            host_ip,
            rootfs_sha256,
            decompress=False,
            timeout=args.timeout,
            peer_host=peer_host,
        )
        print("rootfs ok")

        if data is not None:
            data_dest = f"{install_dir}/data.img"
            decompress = data.name.endswith(".gz")
            data_sha256 = manifest.get("data", {}).get("sha256")
            if not data_sha256:
                raw = dist / "data.img"
                if decompress:
                    if not raw.is_file():
                        raise DeployError(
                            "cannot verify compressed data: data.img missing"
                        )
                    data_sha256 = sha256_file(raw)
                else:
                    data_sha256 = sha256_file(data)
            shell.run(
                f"if [ -f {shlex.quote(data_dest)} ]; then "
                f"cp -a {shlex.quote(data_dest)} "
                f"{shlex.quote(data_dest)}.bak-$(date +%Y%m%dT%H%M%SZ); fi",
                timeout=300,
            )
            print(f"pushing data -> {data_dest} (decompress={decompress})")
            push_file(
                shell,
                data,
                data_dest,
                host_ip,
                data_sha256,
                decompress=decompress,
                timeout=args.timeout,
                peer_host=peer_host,
            )
            print("data ok")
        elif args.keep_data:
            print("keeping the existing data image (--keep-data)")

        if not args.no_hook:
            backup = install_hook(shell, hook, install_dir)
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
    except (DeployError, SafetyError, TVShellError, OSError, ValueError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
