#!/usr/bin/env python3
"""
Build a small, verifiable bundle for a local UI or config payload.

This tool does not connect to the TV and does not write to /swdl by itself. It
creates a tar.gz plus a manifest that you can copy to the TV and inspect before
extracting. The default destination is a staging directory, not the live UI.

Example:
  python3 tools/deploy_swdl.py build --source src/dashboard --output dist/local-ui.tar.gz
  python3 tools/deploy_swdl.py inspect dist/local-ui.tar.gz
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import sys
import tarfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List

ALLOWED_DEST_PREFIXES = ("/swdl/", "/mtd_rwarea/apdat/")
MANIFEST_NAME = "manifest.json"
MAX_FILE_BYTES = 50 * 1024 * 1024


class BundleError(RuntimeError):
    pass


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def validate_dest(dest: str) -> str:
    if not dest.startswith("/"):
        raise BundleError("destination must be an absolute TV path")
    if ".." in Path(dest).parts:
        raise BundleError("destination must not contain '..'")
    if not any(dest.startswith(prefix) for prefix in ALLOWED_DEST_PREFIXES):
        raise BundleError(
            "destination must be under /swdl/ or /mtd_rwarea/apdat/; "
            f"got {dest!r}"
        )
    return dest.rstrip("/")


def collect_files(source: Path) -> List[Path]:
    source = source.resolve()
    if not source.is_dir():
        raise BundleError(f"source is not a directory: {source}")
    files: List[Path] = []
    for path in sorted(source.rglob("*")):
        if path.is_symlink():
            target = path.resolve()
            try:
                target.relative_to(source)
            except ValueError as exc:
                raise BundleError(f"symlink escapes source: {path} -> {target}") from exc
            raise BundleError(f"symlinks are not allowed in a UI bundle: {path}")
        if path.is_dir():
            continue
        if not path.is_file():
            raise BundleError(f"not a regular file: {path}")
        if path.stat().st_size > MAX_FILE_BYTES:
            raise BundleError(f"file too large for a UI bundle: {path}")
        files.append(path)
    if not files:
        raise BundleError(f"source is empty: {source}")
    return files


def build_manifest(source: Path, dest: str, files: List[Path], name: str) -> Dict:
    entries = []
    for path in files:
        entries.append(
            {
                "path": str(path.relative_to(source)),
                "size": path.stat().st_size,
                "sha256": sha256_file(path),
            }
        )
    return {
        "name": name,
        "created_utc": datetime.now(timezone.utc).isoformat(),
        "source": str(source),
        "dest": dest,
        "files": entries,
    }


def build_bundle(source: Path, output: Path, dest: str, name: str, overwrite: bool = False) -> Dict:
    source = source.resolve()
    dest = validate_dest(dest)
    files = collect_files(source)
    if any(path.name == MANIFEST_NAME for path in files):
        raise BundleError(f"source already contains {MANIFEST_NAME}")
    manifest = build_manifest(source, dest, files, name)

    output = output.resolve()
    if output.exists() and not overwrite:
        raise BundleError(f"output exists: {output} (use --overwrite)")
    output.parent.mkdir(parents=True, exist_ok=True)

    with tarfile.open(output, "w:gz") as tar:
        for path in files:
            tar.add(path, arcname=str(path.relative_to(source)))
        data = json.dumps(manifest, indent=2, sort_keys=True).encode("utf-8")
        info = tarfile.TarInfo(MANIFEST_NAME)
        info.size = len(data)
        info.mtime = 0
        tar.addfile(info, io.BytesIO(data))
    return manifest


def inspect_bundle(path: Path) -> Dict:
    path = path.resolve()
    if not path.is_file():
        raise BundleError(f"bundle not found: {path}")
    with tarfile.open(path, "r:gz") as tar:
        names = tar.getnames()
        if MANIFEST_NAME not in names:
            raise BundleError(f"bundle has no {MANIFEST_NAME}")
        member = tar.extractfile(MANIFEST_NAME)
        if member is None:
            raise BundleError(f"cannot read {MANIFEST_NAME}")
        manifest = json.loads(member.read().decode("utf-8"))
    manifest["_bundle"] = str(path)
    manifest["_members"] = len(names)
    return manifest


def cmd_build(args) -> int:
    try:
        manifest = build_bundle(
            Path(args.source), Path(args.output), args.dest, args.name, args.overwrite
        )
    except BundleError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    print(f"bundle: {args.output}")
    print(f"name:   {manifest['name']}")
    print(f"dest:   {manifest['dest']}")
    print(f"files:  {len(manifest['files'])}")
    for entry in manifest["files"]:
        print(f"  {entry['sha256']}  {entry['size']:>8}  {entry['path']}")
    print("\nStage on the TV (do not extract over the live UI):")
    print(f"  mkdir -p {manifest['dest']}")
    print(f"  tar -xzf /tmp/{Path(args.output).name} -C {manifest['dest']}")
    print(f"  ls -l {manifest['dest']}")
    return 0


def cmd_inspect(args) -> int:
    try:
        manifest = inspect_bundle(Path(args.bundle))
    except BundleError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(manifest, indent=2, sort_keys=True))
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Build/inspect a local UI or config bundle.")
    sub = parser.add_subparsers(dest="command", required=True)

    build = sub.add_parser("build", help="build a tar.gz plus manifest")
    build.add_argument("--source", required=True, help="local directory, e.g. src/dashboard")
    build.add_argument("--output", required=True, help="output .tar.gz path")
    build.add_argument(
        "--dest",
        default="/swdl/UI/page.poc",
        help="TV staging destination (default: /swdl/UI/page.poc)",
    )
    build.add_argument("--name", default="local-ui", help="bundle name")
    build.add_argument("--overwrite", action="store_true", help="overwrite an existing bundle")
    build.set_defaults(func=cmd_build)

    inspect = sub.add_parser("inspect", help="print a bundle manifest")
    inspect.add_argument("bundle")
    inspect.set_defaults(func=cmd_inspect)

    args = parser.parse_args()
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
