#!/usr/bin/env python3
"""Upload a custom FreeTitan Home UI to the TV's writable /swdl directory.

The server serves /swdl/freetitan/custom-ui/index.html at "/" and "/launcher"
in place of the built-in Home when that file exists. Any other file in the
directory is served before a same-path file in the built dashboard, so you
can replace or add CSS, JS, fonts, and images too. The server checks the
directory on every request: no reboot or rebuild is needed.

Examples:
  python3 tools/deploy_custom_ui.py --host <TV_IP> examples/custom-ui
  python3 tools/deploy_custom_ui.py --host <TV_IP> --remove
  python3 tools/deploy_custom_ui.py --host <TV_IP> --status

The TV must be reachable on its root shell (TCP :2323) with FreeTitan already
installed. Keep the USB stick and the toolkit restore path nearby.
"""

from __future__ import annotations

import argparse
import gzip
import hashlib
import io
import os
import shlex
import socket
import sys
import tarfile
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from deploy_custom_rootfs import BUSYBOX, DeployError, local_ip, push_file  # noqa: E402
from safety import SafetyError, validate_install_dir  # noqa: E402
from tv_shell import TVShell, TVShellError  # noqa: E402

DEFAULT_DIR = "/swdl/freetitan/custom-ui"


class CustomUIError(RuntimeError):
    pass


def validate_source(source: Path) -> list[Path]:
    """Return regular files under source, or raise on a bad UI directory."""
    if not source.is_dir():
        raise CustomUIError(f"UI directory not found: {source}")
    index = source / "index.html"
    if not index.is_file() or index.is_symlink():
        raise CustomUIError(f"UI directory needs a regular index.html: {source}")
    files: list[Path] = []
    for path in sorted(source.rglob("*")):
        if path.is_symlink():
            raise CustomUIError(f"symlinks are not supported in a custom UI: {path}")
        if path.is_dir():
            continue
        if not path.is_file():
            raise CustomUIError(f"unsupported file type: {path}")
        files.append(path)
    if len(files) > 500:
        raise CustomUIError("custom UI has more than 500 files")
    total = sum(path.stat().st_size for path in files)
    if total > 50 * 1024 * 1024:
        raise CustomUIError("custom UI is larger than 50 MiB")
    return files


def build_archive(source: Path, files: list[Path] | None = None) -> bytes:
    """Pack a custom UI directory into a reproducible tar.gz."""
    files = files if files is not None else validate_source(source)
    raw = io.BytesIO()
    with tarfile.open(fileobj=raw, mode="w") as tar:
        for path in files:
            data = path.read_bytes()
            info = tarfile.TarInfo(path.relative_to(source).as_posix())
            info.size = len(data)
            info.mode = 0o644
            info.mtime = 0
            tar.addfile(info, io.BytesIO(data))
    out = io.BytesIO()
    with gzip.GzipFile(fileobj=out, mode="wb", mtime=0) as gz:
        gz.write(raw.getvalue())
    return out.getvalue()


def remote_swap_script(target: str) -> str:
    t = shlex.quote(target)
    return (
        "set -e\n"
        f"rm -rf {t}.new {t}.prev\n"
        f"mkdir -p {t}.new\n"
        f"{BUSYBOX} gunzip -c {t}.tar.gz | {BUSYBOX} tar -xf - -C {t}.new\n"
        f"test -f {t}.new/index.html\n"
        f"[ -d {t} ] && mv {t} {t}.prev || true\n"
        f"mv {t}.new {t}\n"
        f"rm -f {t}.tar.gz\n"
        f"ls -l {t}/index.html\n"
    )


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", help="local directory with index.html")
    parser.add_argument("--host", default=None, help="TV address (default: $FREETITAN_TV_HOST)")
    parser.add_argument("--port", type=int, default=2323)
    parser.add_argument("--install-dir", default=DEFAULT_DIR)
    parser.add_argument("--host-ip", default=None)
    parser.add_argument("--timeout", type=float, default=120.0)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--remove", action="store_true", help="move the custom UI out of the way")
    group.add_argument("--status", action="store_true", help="report whether a custom UI is active")
    args = parser.parse_args(argv)
    if args.host is None:
        args.host = os.environ.get("FREETITAN_TV_HOST")

    try:
        target = validate_install_dir(args.install_dir)
        if not args.remove and not args.status and not args.source:
            raise CustomUIError("source directory is required unless --remove or --status is used")
        files = []
        archive = b""
        if args.source and not args.remove and not args.status:
            source = Path(args.source).resolve()
            files = validate_source(source)
            archive = build_archive(source, files)
        if not args.host:
            raise CustomUIError("--host or FREETITAN_TV_HOST is required")
        try:
            peer_host = socket.gethostbyname(args.host)
        except OSError as exc:
            raise CustomUIError(f"cannot resolve TV host {args.host}: {exc}") from exc

        shell = TVShell(args.host, args.port)
        ident = shell.run("id", timeout=20)
        if "uid=0(root)" not in ident:
            raise CustomUIError(f"not a root shell:\n{ident[-2000:]}")
        try:
            shell.run_ok(f"test -x {BUSYBOX}", timeout=15)
        except TVShellError as exc:
            raise CustomUIError(f"{BUSYBOX} missing; boot the USB autoroot stick first") from exc

        tq = shlex.quote(target)
        if args.status:
            out = shell.run(
                f"if [ -f {tq}/index.html ]; then echo present; else echo absent; fi; "
                f"ls -ld {tq} 2>/dev/null || true",
                timeout=20,
            )
            print(out.strip())
            return 0

        if args.remove:
            stamp = "$(date +%Y%m%dT%H%M%SZ)"
            shell.run_ok(
                f"if [ -d {tq} ]; then mv {tq} {tq}.removed-{stamp}; fi; "
                f"rm -rf {tq}.new {tq}.prev {tq}.tar.gz",
                timeout=30,
            )
            print("custom UI removed; reload Home on the TV")
            return 0

        shell.run_ok(f"mkdir -p {shlex.quote(str(Path(target).parent))}", timeout=20)
        host_ip = args.host_ip or local_ip(args.host, args.port)
        digest = hashlib.sha256(archive).hexdigest()
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "custom-ui.tar.gz"
            bundle.write_bytes(archive)
            push_file(
                shell,
                bundle,
                f"{target}.tar.gz",
                host_ip,
                digest,
                decompress=False,
                timeout=args.timeout,
                peer_host=peer_host,
                resume=False,
            )
        shell.run_ok(remote_swap_script(target), timeout=60)
        print(f"custom UI installed: {target} ({len(files)} files, {len(archive)} bytes)")
        print("open Home on the TV or reload http://<TV_IP>:8088/ ; no reboot needed")
        return 0
    except (CustomUIError, DeployError, SafetyError, TVShellError, OSError, ValueError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
