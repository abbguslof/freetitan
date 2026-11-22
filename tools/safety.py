#!/usr/bin/env python3
"""Shared guards for local build output and TV-side install paths."""

from __future__ import annotations

import posixpath
import re
import shutil
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
ALLOWED_INSTALL_PREFIXES = ("/swdl/", "/mtd_rwarea/apdat/")
_SAFE_TV_PATH = re.compile(r"^/[A-Za-z0-9._/-]+$")


class SafetyError(RuntimeError):
    pass


def validate_install_dir(value: str) -> str:
    """Return a normalized TV install path or raise SafetyError.

    The value is interpolated into shell scripts that run as root on the TV, so
    only a plain absolute path under a known prefix is accepted.
    """
    if not value or not isinstance(value, str):
        raise SafetyError("install directory must be a non-empty string")
    if not value.startswith("/"):
        raise SafetyError(f"install directory must be absolute: {value!r}")
    if ".." in value.split("/"):
        raise SafetyError(f"install directory must not contain '..': {value!r}")
    if not _SAFE_TV_PATH.match(value):
        raise SafetyError(
            f"install directory contains unsupported characters: {value!r}"
        )
    normalized = posixpath.normpath(value).rstrip("/")
    if normalized != value.rstrip("/"):
        raise SafetyError(
            f"install directory is not normalized: {value!r} (use {normalized!r})"
        )
    if not normalized.startswith(ALLOWED_INSTALL_PREFIXES):
        raise SafetyError(
            "install directory must be under /swdl/ or /mtd_rwarea/apdat/; "
            f"got {value!r}"
        )
    return normalized


def clean_output_dir(path: Path, force: bool, label: str = "output") -> Path:
    """Create an output directory, refusing to erase protected locations.

    ``--force`` may replace an existing directory, but never the filesystem
    root, the repository, the current directory, the user's home directory, or
    any ancestor of those.
    """
    if path.is_symlink():
        raise SafetyError(f"refusing to replace a symlink: {path}")
    target = path.resolve()
    protected = {
        Path("/").resolve(),
        REPO_ROOT.resolve(),
        Path.cwd().resolve(),
        Path.home().resolve(),
    }
    if target in protected or target in Path.cwd().resolve().parents:
        raise SafetyError(f"refusing to use protected {label} path: {target}")
    if len(target.parts) < 3:
        raise SafetyError(
            f"refusing to use a top-level {label} path: {target} "
            "(use a dedicated subdirectory)"
        )
    if target.exists():
        if not target.is_dir():
            raise SafetyError(f"{label} exists and is not a directory: {target}")
        if not force:
            raise SafetyError(f"{label} exists: {target} (use --force)")
        shutil.rmtree(target)
    target.mkdir(parents=True)
    return target
