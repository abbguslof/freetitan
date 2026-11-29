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

from safety import SafetyError, clean_output_dir

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_ROOTFS = REPO_ROOT / "assets" / "firmware" / "fw" / "rootfs"
DEFAULT_DESIGN = REPO_ROOT / "design" / "variants"
DEFAULT_OVERLAY = REPO_ROOT / "rootfs-overlay"
DEFAULT_OUT = REPO_ROOT / "dist" / "custom-rootfs"
DEFAULT_DAEMON = REPO_ROOT / "daemon"
DEFAULT_UI = REPO_ROOT / "ui" / "setup"
DEFAULT_REMOTE_UI = REPO_ROOT / "ui" / "remote"
DEFAULT_TV_UI = REPO_ROOT / "ui" / "tv"
ASSET_ROOT = REPO_ROOT / "assets" / "firmware" / "apext0" / "root" / "com.tpv.opera"
BIND_DIRS = ("etc", "var", "home", "root", "opt", "usr/local")
MOUNT_DIRS = ("proc", "sys", "dev", "run", "tmp", "mtd_apexe", "mtd_rwarea", "swdl")
# Only the canonical Cinema page ships. Gallery/Split, their CSS and the review
# screenshots stay in design/ as sources but are not part of the product.
DASHBOARD_FILES = (
    "cinema.html",
    "common.css",
    "common.js",
    "variant-cinema.css",
    "wallpapers.js",
    "wallpapers",
)


class BuildError(RuntimeError):
    pass


def display_path(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(REPO_ROOT))
    except ValueError:
        return str(path)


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
    if not (overlay / "etc" / "freetitan" / "server.json").is_file():
        raise BuildError(f"server config template not found: {overlay}/etc/freetitan/server.json")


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

    init_dst = stage / "usr" / "bin" / "freetitan-init"
    init_dst.chmod(0o755)

    dashboard = stage / "usr" / "share" / "freetitan" / "dashboard"
    ensure_dir(dashboard)
    for name in DASHBOARD_FILES:
        src = design / name
        if not src.exists():
            raise BuildError(f"dashboard source missing: {src}")
        dst = dashboard / name
        if src.is_dir():
            dst.mkdir(parents=True, exist_ok=True)
            run(["cp", "-a", f"{src}/.", str(dst)])
        else:
            shutil.copy2(src, dst)

    # The Cinema v2 build owns index.html. If it is skipped, the daemon falls
    # back to cinema.html for / and /launcher.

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
    # The boot hook reseeds the writable dashboard only when this changes.
    (stage / "etc" / "freetitan" / "dashboard.version").write_text(
        f"{version}+{commit}+{built}\n", encoding="utf-8"
    )


def build_server(stage: Path, args) -> dict:
    """Build the FreeTitan daemon for the TV's 32-bit userland."""
    dst = stage / "usr" / "bin" / "freetitan-server"
    if args.server_binary:
        source = Path(args.server_binary).resolve()
        if not source.is_file():
            raise BuildError(f"server binary not found: {source}")
        shutil.copy2(source, dst)
        dst.chmod(0o755)
        return {
            "mode": "prebuilt",
            "source": display_path(source),
            "size": dst.stat().st_size,
            "sha256": sha256_file(dst),
        }
    if args.skip_server:
        print("warning: --skip-server; the init will use the static httpd fallback")
        return {"mode": "skipped"}

    daemon = Path(args.daemon).resolve()
    if not (daemon / "go.mod").is_file() or not (daemon / "main.go").is_file():
        raise BuildError(f"FreeTitan daemon not found: {daemon}")
    go = which("go")
    if not go:
        raise BuildError(
            "go not found; install Go 1.22+ or pass --server-binary/--skip-server"
        )
    version = (stage / "etc" / "freetitan" / "version").read_text(
        encoding="utf-8", errors="replace"
    ).strip()
    env = os.environ.copy()
    env.update({"CGO_ENABLED": "0", "GOOS": "linux", "GOARCH": "arm", "GOARM": "7"})
    cmd = [
        go,
        "build",
        "-trimpath",
        "-ldflags",
        f"-s -w -X main.version=freetitan-{version}",
        "-o",
        str(dst),
        ".",
    ]
    result = subprocess.run(
        cmd, cwd=str(daemon), env=env, capture_output=True, text=True
    )
    if result.returncode != 0:
        raise BuildError(
            "FreeTitan daemon build failed:\n" + (result.stderr or result.stdout).strip()
        )
    dst.chmod(0o755)
    return {
        "mode": "built",
        "arch": "linux/arm (GOARM=7)",
        "version": f"freetitan-{version}",
        "size": dst.stat().st_size,
        "sha256": sha256_file(dst),
    }


def stage_dashboard_assets(stage: Path, asset_root: Path):
    """Copy the stock font and offline-launcher icons next to the Cinema page.

    The approved design refers to them as ../../assets/firmware/... from a
    page at the server root, which resolves to /assets/...; the same path works
    for the repository prototype under design/variants/.
    """
    dashboard = stage / "usr" / "share" / "freetitan" / "dashboard"
    img_src = asset_root / "browser_dir" / "pages" / "offlinelauncher" / "img"
    font_src = asset_root / "fonts" / "NeueFrutigerWorld-Book.ttf"
    img_dst = (
        dashboard
        / "assets"
        / "firmware"
        / "apext0"
        / "root"
        / "com.tpv.opera"
        / "browser_dir"
        / "pages"
        / "offlinelauncher"
        / "img"
    )
    font_dst = (
        dashboard
        / "assets"
        / "firmware"
        / "apext0"
        / "root"
        / "com.tpv.opera"
        / "fonts"
        / "NeueFrutigerWorld-Book.ttf"
    )
    copied = 0
    if img_src.is_dir():
        shutil.copytree(img_src, img_dst, dirs_exist_ok=True)
        copied += sum(1 for p in img_dst.rglob("*") if p.is_file())
    else:
        print(f"warning: stock launcher icons not found: {img_src}")
    if font_src.is_file():
        font_dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(font_src, font_dst)
        copied += 1
    else:
        print(f"warning: stock font not found: {font_src}")
    return copied


def build_data_image(
    data_img: Path,
    seed: Path,
    size: str,
    tools,
    allow_sudo: bool = False,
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
    if result.returncode == 0:
        return
    detail = (result.stderr or result.stdout or "").strip()
    if allow_sudo and "root" in detail.lower():
        print("mkfs.ext4 failed; retrying with sudo -n (--allow-sudo)")
        run(["sudo", "-n"] + cmd, check=True)
        return
    msg = detail or "mkfs.ext4 failed"
    if "root" in msg.lower() and not allow_sudo:
        msg += "\nmke2fs needs privilege on this host; rerun with --allow-sudo"
    raise BuildError(msg)


def parse_size(value: str) -> int:
    value = value.strip().upper()
    if value.isdigit():
        return int(value)
    suffixes = {"K": 1024, "M": 1024**2, "G": 1024**3}
    if value[-1:] in suffixes and value[:-1].isdigit():
        return int(value[:-1]) * suffixes[value[-1]]
    raise BuildError(f"invalid size: {value!r} (use bytes, K, M, or G)")


def ui_dist(name: str, src: str, skip: bool):
    """Build (or reuse) one web app's dist directory.

    Returns (dist, status). status is "skipped" or "missing" and dist is None
    when the app is not available. A real build failure raises.
    """
    if skip:
        print(f"warning: --skip-ui; the {name} app will not be served")
        return None, "skipped"
    source = Path(src).resolve()
    dist = source / "dist"
    if not (dist / "index.html").is_file():
        npm = which("npm")
        if (source / "package.json").is_file() and npm:
            for cmd in (["ci"], ["run", "build"]):
                result = subprocess.run(
                    [npm, *cmd], cwd=str(source), capture_output=True, text=True
                )
                if result.returncode != 0:
                    raise BuildError(
                        f"{name} UI build failed:\n"
                        + (result.stderr or result.stdout).strip()
                    )
        else:
            print(
                f"warning: {name} UI not built (run tools/build_ui.sh); "
                "it will not be served"
            )
            return None, "missing"
    if not (dist / "index.html").is_file():
        raise BuildError(f"{name} UI build produced no index.html in {dist}")
    return dist, "staged"


def stage_ui_app(stage: Path, name: str, src: str, skip: bool) -> dict:
    """Stage one web app under the dashboard at /<name>/."""
    dist, status = ui_dist(name, src, skip)
    if dist is None:
        return {"mode": status}
    dst = stage / "usr" / "share" / "freetitan" / "dashboard" / name
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(dist, dst)
    files = sum(1 for p in dst.rglob("*") if p.is_file())
    return {
        "mode": "staged",
        "files": files,
        "source": display_path(Path(src).resolve()),
    }


def stage_setup_app(stage: Path, args) -> dict:
    return stage_ui_app(stage, "setup", args.ui, args.skip_ui)


def stage_remote_app(stage: Path, args) -> dict:
    return stage_ui_app(stage, "remote", args.remote_ui, args.skip_ui)


def stage_tv_app(stage: Path, args) -> dict:
    """Merge the Cinema v2 build into the dashboard root.

    The TV app is the home at `/`; the classic Cinema stays at /cinema.html.
    Its Vite assets go to static/ so they do not collide with the stock
    assets/firmware/ tree that stage_dashboard_assets adds.
    """
    dist, status = ui_dist("tv", args.tv_ui, args.skip_ui)
    if dist is None:
        return {"mode": status}
    dst = stage / "usr" / "share" / "freetitan" / "dashboard"
    for item in dist.iterdir():
        target = dst / item.name
        if item.is_dir():
            if target.exists():
                shutil.rmtree(target)
            shutil.copytree(item, target)
        else:
            shutil.copy2(item, target)
    files = sum(1 for p in dist.rglob("*") if p.is_file())
    return {
        "mode": "staged",
        "files": files,
        "source": display_path(Path(args.tv_ui).resolve()),
    }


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
    out = clean_output_dir(out, args.force)
    data_gz = out / "data.img.gz"

    stage_parent = Path(
        tempfile.mkdtemp(prefix="freetitan-rootfs-", dir=str(out.parent))
    )
    stage = stage_parent / "stage"
    version = "unknown"
    dashboard_version = "unknown"
    server = {"mode": "skipped"}
    setup = {"mode": "skipped"}
    remote = {"mode": "skipped"}
    tv = {"mode": "skipped"}
    assets = 0
    try:
        prepare_stage(rootfs, design, overlay, stage)
        version = (stage / "etc" / "freetitan" / "version").read_text(
            encoding="utf-8", errors="replace"
        ).strip()
        dashboard_version = (
            stage / "etc" / "freetitan" / "dashboard.version"
        ).read_text(encoding="utf-8").strip()
        server = build_server(stage, args)
        assets = stage_dashboard_assets(stage, Path(args.assets).resolve())
        setup = stage_setup_app(stage, args)
        remote = stage_remote_app(stage, args)
        tv = stage_tv_app(stage, args)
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
            build_data_image(
                data_img, seed, args.data_size, tools, allow_sudo=args.allow_sudo
            )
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
        "rootfs_source": display_path(rootfs),
        "design_source": display_path(design),
        "server": server,
        "setup_ui": setup,
        "remote_ui": remote,
        "tv_ui": tv,
        "dashboard_assets": assets,
        "dashboard_version": dashboard_version,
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
    parser.add_argument("--daemon", default=str(DEFAULT_DAEMON))
    parser.add_argument("--ui", default=str(DEFAULT_UI), help="first-run setup app source")
    parser.add_argument("--remote-ui", default=str(DEFAULT_REMOTE_UI), help="phone remote app source")
    parser.add_argument("--tv-ui", default=str(DEFAULT_TV_UI), help="Cinema v2 TV app source")
    parser.add_argument("--skip-ui", action="store_true", help="omit the web apps (setup and remote)")
    parser.add_argument("--server-binary", default="", help="use an already built server binary")
    parser.add_argument("--skip-server", action="store_true", help="omit the server (static httpd fallback)")
    parser.add_argument("--assets", default=str(ASSET_ROOT), help="stock font and icon source")
    parser.add_argument("--force", action="store_true")
    parser.add_argument(
        "--allow-sudo",
        action="store_true",
        help="retry mkfs.ext4 with sudo -n when the filesystem needs privilege",
    )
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
            daemon = Path(args.daemon).resolve()
            assets = Path(args.assets).resolve()
            print(f"rootfs:  {rootfs}")
            print(f"design:  {design}")
            print(f"overlay: {overlay}")
            print(f"out:     {Path(args.out).resolve()}")
            print(f"daemon:  {daemon} ({'found' if (daemon / 'main.go').is_file() else 'MISSING'})")
            for label, path in (("ui", args.ui), ("remote", args.remote_ui), ("tv", args.tv_ui)):
                ui = Path(path).resolve()
                built = "built" if (ui / "dist" / "index.html").is_file() else "not built"
                print(f"{label + ':':8} {ui} ({built})")
            print(f"assets:  {assets} ({'found' if assets.is_dir() else 'MISSING'})")
            for name, path in tools.items():
                print(f"tool {name}: {path or 'MISSING'}")
            print(f"tool go: {which('go') or 'MISSING'}")
            for name in missing:
                print(f"warning: missing tool: {name}", file=sys.stderr)
            return 0
        return build(args)
    except (BuildError, SafetyError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
