#!/usr/bin/env python3
"""Build the FreeTitan full custom rootfs and writable data image.

The rootfs is the stock Titan OS userland plus the FreeTitan overlay and the
cinema dashboard. It is packed read-only with SquashFS (LZO, matching the stock
rootfs) and paired with a small ext4 data image for writable state.

This tool does not touch the TV. Use tools/deploy_custom_rootfs.py to install
the images and the boot hook.

Examples:
  python3 tools/build_custom_rootfs.py --check
  python3 tools/build_custom_rootfs.py
  python3 tools/build_custom_rootfs.py --rootfs ../live-recon/rootfs-live
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_ROOTFS = REPO_ROOT / "assets" / "firmware" / "fw" / "rootfs"
DEFAULT_DESIGN = REPO_ROOT / "design" / "variants"
DEFAULT_OVERLAY = REPO_ROOT / "rootfs-overlay"
DEFAULT_OUT = REPO_ROOT / "dist" / "custom-rootfs"
PAYLOAD_BUSYBOX = REPO_ROOT / "payloads" / "busybox-armhf"
BIND_DIRS = ("etc", "var", "home", "root", "opt", "usr/local")
MOUNT_DIRS = ("proc", "sys", "dev", "run", "tmp", "mtd_apexe", "mtd_rwarea", "swdl")


class BuildError(RuntimeError):
    pass


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def md5_file(path: Path) -> str:
    digest = hashlib.md5()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def run(cmd, check=True):
    result = subprocess.run(
        [str(part) for part in cmd],
        capture_output=True,
        text=True,
    )
    if check and result.returncode != 0:
        raise BuildError(
            f"command failed ({result.returncode}): {' '.join(str(c) for c in cmd)}\n"
            f"{result.stderr.strip()}"
        )
    return result


def which(name: str) -> str | None:
    return shutil.which(name)


def validate_inputs(rootfs: Path, design: Path, overlay: Path):
    if not rootfs.is_dir():
        raise BuildError(f"rootfs directory not found: {rootfs}")
    for rel in ("bin", "etc", "lib", "usr"):
        if not (rootfs / rel).exists():
            raise BuildError(f"rootfs is missing /{rel}: {rootfs}")
    if not (design / "cinema.html").is_file():
        raise BuildError(f"cinema dashboard not found: {design / 'cinema.html'}")
    for name in ("common.css", "common.js", "variant-cinema.css", "wallpapers.js"):
        if not (design / name).is_file():
            raise BuildError(f"cinema asset missing: {design / name}")
    init = overlay / "usr" / "bin" / "freetitan-init"
    if not init.is_file():
        raise BuildError(f"overlay init not found: {init}")
    if not PAYLOAD_BUSYBOX.is_file():
        raise BuildError(f"static busybox not found: {PAYLOAD_BUSYBOX}")


def check_tools():
    tools = {
        "mksquashfs": which("mksquashfs"),
        "mkfs.ext4": which("mkfs.ext4") or which("mke2fs"),
        "gzip": which("gzip"),
        "cp": which("cp"),
    }
    missing = [name for name, path in tools.items() if not path]
    return tools, missing


def ensure_dir(path: Path):
    if path.is_symlink():
        path.unlink()
    path.mkdir(parents=True, exist_ok=True)


def prepare_stage(
    rootfs: Path,
    design: Path,
    overlay: Path,
    stage: Path,
):
    stage.mkdir(parents=True, exist_ok=True)
    run(["cp", "-a", f"{rootfs}/.", str(stage)])
    run(["cp", "-a", f"{overlay}/.", str(stage)])

    busybox_dst = stage / "usr" / "bin" / "freetitan-busybox"
    ensure_dir(busybox_dst.parent)
    shutil.copy2(PAYLOAD_BUSYBOX, busybox_dst)
    busybox_dst.chmod(0o755)

    init_dst = stage / "usr" / "bin" / "freetitan-init"
    init_dst.chmod(0o755)

    dashboard = stage / "usr" / "share" / "freetitan" / "dashboard"
    ensure_dir(dashboard)
    run(["cp", "-a", f"{design}/.", str(dashboard)])

    index = dashboard / "index.html"
    if index.exists() or index.is_symlink():
        index.unlink()
    os.symlink("cinema.html", index)

    for rel in BIND_DIRS:
        ensure_dir(stage / rel)
    for rel in MOUNT_DIRS:
        ensure_dir(stage / rel)
    ensure_dir(stage / "var" / "log" / "freetitan")
    ensure_dir(stage / "run")

    version = (stage / "etc" / "freetitan" / "version").read_text(
        encoding="utf-8", errors="replace"
    ).strip()
    commit = "unknown"
    git = which("git")
    if git:
        result = run([git, "rev-parse", "--short", "HEAD"], check=False)
        if result.returncode == 0 and result.stdout.strip():
            commit = result.stdout.strip()
    built = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    (stage / "etc" / "freetitan" / "build").write_text(
        f"version={version}\ncommit={commit}\nbuilt_at={built}\n",
        encoding="utf-8",
    )


def build_data_image(
    data_img: Path,
    seed: Path,
    size: str,
    tools,
):
    for rel in BIND_DIRS:
        (seed / rel).mkdir(parents=True, exist_ok=True)
    if data_img.exists():
        data_img.unlink()
    with data_img.open("wb") as handle:
        handle.truncate(parse_size(size))
    mkfs = tools.get("mkfs.ext4")
    if not mkfs:
        raise BuildError("mkfs.ext4/mke2fs not found")
    cmd = [mkfs, "-F", "-L", "freetitan-data", "-d", str(seed), str(data_img)]
    result = run(cmd, check=False)
    if result.returncode != 0 and "root" in (result.stderr or "").lower():
        result = run(["sudo", "-n"] + cmd, check=True)
    elif result.returncode != 0:
        raise BuildError(result.stderr.strip() or "mkfs.ext4 failed")


def parse_size(value: str) -> int:
    value = value.strip().upper()
    if value.isdigit():
        return int(value)
    suffixes = {"K": 1024, "M": 1024**2, "G": 1024**3}
    if value[-1:] in suffixes and value[:-1].isdigit():
        return int(value[:-1]) * suffixes[value[-1]]
    raise BuildError(f"invalid size: {value!r} (use bytes, K, M, or G)")


def build(args) -> int:
    rootfs = Path(args.rootfs).resolve()
    design = Path(args.design).resolve()
    overlay = Path(args.overlay).resolve()
    out = Path(args.out).resolve()

    validate_inputs(rootfs, design, overlay)
    tools, missing = check_tools()
    if missing:
        raise BuildError(
            "missing build tools: "
            + ", ".join(missing)
            + " (install squashfs-tools and e2fsprogs)"
        )
    if out.exists():
        if not args.force:
            raise BuildError(f"output exists: {out} (use --force)")
        shutil.rmtree(out)
    out.mkdir(parents=True)
    data_gz = out / "data.img.gz"

    stage_parent = Path(
        tempfile.mkdtemp(prefix="freetitan-rootfs-", dir=str(out.parent))
    )
    stage = stage_parent / "stage"
    version = "unknown"
    try:
        prepare_stage(rootfs, design, overlay, stage)
        version = (stage / "etc" / "freetitan" / "version").read_text(
            encoding="utf-8", errors="replace"
        ).strip()
        rootfs_img = out / "rootfs.sqsh"
        run(
            [
                tools["mksquashfs"],
                str(stage),
                str(rootfs_img),
                "-comp",
                "lzo",
                "-noappend",
                "-all-root",
                "-no-progress",
            ]
        )
        data_img = None
        if not args.no_data:
            seed = stage_parent / "data-seed"
            data_img = out / "data.img"
            build_data_image(data_img, seed, args.data_size, tools)
            with data_gz.open("wb") as handle:
                result = subprocess.run(
                    [tools["gzip"], "-9", "-c", str(data_img)],
                    stdout=handle,
                )
                if result.returncode != 0:
                    raise BuildError("gzip failed")
    finally:
        if args.keep_stage:
            print(f"stage kept: {stage}")
        else:
            shutil.rmtree(stage_parent, ignore_errors=True)

    manifest = {
        "name": "freetitan-custom-rootfs",
        "version": version,
        "built_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "rootfs_source": str(rootfs),
        "design_source": str(design),
        "rootfs": {
            "file": "rootfs.sqsh",
            "size": (out / "rootfs.sqsh").stat().st_size,
            "sha256": sha256_file(out / "rootfs.sqsh"),
            "md5": md5_file(out / "rootfs.sqsh"),
        },
    }
    if not args.no_data:
        manifest["data"] = {
            "file": "data.img",
            "size": (out / "data.img").stat().st_size,
            "sha256": sha256_file(out / "data.img"),
            "md5": md5_file(out / "data.img"),
        }
        manifest["data_gz"] = {
            "file": "data.img.gz",
            "size": data_gz.stat().st_size,
            "sha256": sha256_file(data_gz),
            "md5": md5_file(data_gz),
        }
    (out / "manifest.json").write_text(
        json.dumps(manifest, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )

    print(f"rootfs: {out / 'rootfs.sqsh'} ({manifest['rootfs']['size']} bytes)")
    if not args.no_data:
        print(f"data:   {out / 'data.img'} ({manifest['data']['size']} bytes)")
        print(f"data.gz:{data_gz} ({manifest['data_gz']['size']} bytes)")
    print(f"manifest: {out / 'manifest.json'}")
    print("next: python3 tools/deploy_custom_rootfs.py")
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rootfs", default=str(DEFAULT_ROOTFS))
    parser.add_argument("--design", default=str(DEFAULT_DESIGN))
    parser.add_argument("--overlay", default=str(DEFAULT_OVERLAY))
    parser.add_argument("--out", default=str(DEFAULT_OUT))
    parser.add_argument("--data-size", default="64M")
    parser.add_argument("--no-data", action="store_true")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--keep-stage", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args(argv)

    rootfs = Path(args.rootfs).resolve()
    design = Path(args.design).resolve()
    overlay = Path(args.overlay).resolve()
    try:
        validate_inputs(rootfs, design, overlay)
        tools, missing = check_tools()
        if args.check:
            print(f"rootfs:  {rootfs}")
            print(f"design:  {design}")
            print(f"overlay: {overlay}")
            print(f"out:     {Path(args.out).resolve()}")
            for name, path in tools.items():
                print(f"tool {name}: {path or 'MISSING'}")
            for name in missing:
                print(f"warning: missing tool: {name}", file=sys.stderr)
            return 0
        return build(args)
    except BuildError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
