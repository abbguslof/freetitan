#!/usr/bin/env python3
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
TOOLS = REPO_ROOT / "tools"
OVERLAY = REPO_ROOT / "rootfs-overlay"
DESIGN = REPO_ROOT / "design"

sys.path.insert(0, str(TOOLS))
import tv_shell  # noqa: E402


class TestCustomRootfs(unittest.TestCase):
    def test_overlay_init_syntax(self):
        path = OVERLAY / "usr" / "bin" / "freetitan-init"
        self.assertTrue(path.is_file(), path)
        result = subprocess.run(
            ["sh", "-n", str(path)], capture_output=True, text=True
        )
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_boot_hook_syntax(self):
        path = TOOLS / "custom_rootfs_boot.sh"
        self.assertTrue(path.is_file(), path)
        result = subprocess.run(
            ["sh", "-n", str(path)], capture_output=True, text=True
        )
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_build_check_with_fake_rootfs(self):
        with tempfile.TemporaryDirectory() as tmp:
            rootfs = Path(tmp) / "rootfs"
            for rel in ("bin", "etc", "lib", "usr"):
                (rootfs / rel).mkdir(parents=True, exist_ok=True)
            (rootfs / "bin" / "sh").write_text("#!/bin/sh\n", encoding="utf-8")
            result = subprocess.run(
                [
                    sys.executable,
                    str(TOOLS / "build_custom_rootfs.py"),
                    "--check",
                    "--rootfs",
                    str(rootfs),
                    "--design",
                    str(DESIGN),
                    "--overlay",
                    str(OVERLAY),
                    "--out",
                    str(Path(tmp) / "out"),
                ],
                capture_output=True,
                text=True,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("rootfs:", result.stdout)

    def test_build_check_rejects_missing_rootfs(self):
        result = subprocess.run(
            [
                sys.executable,
                str(TOOLS / "build_custom_rootfs.py"),
                "--check",
                "--rootfs",
                "/nonexistent/rootfs",
            ],
            capture_output=True,
            text=True,
        )
        self.assertNotEqual(result.returncode, 0)

    def test_dashboard_asset_exists(self):
        self.assertTrue((DESIGN / "wallpapers" / "05.jpg").is_file())

    def test_boot_hook_contract(self):
        text = (TOOLS / "custom_rootfs_boot.sh").read_text(encoding="utf-8")
        for token in (
            "BEGIN FREETITAN CUSTOM ROOTFS",
            "END FREETITAN CUSTOM ROOTFS",
            "no_custom_rootfs",
            "rootfs.sqsh",
            "data.img",
            "freetitan-init",
            "bind-mounts",
            "$BB losetup /dev/loop5",
            "$BB losetup /dev/loop6",
            "for tool in iptables ip6tables",
        ):
            self.assertIn(token, text)

    def test_deploy_nc_uses_dev_null(self):
        text = (TOOLS / "deploy_custom_rootfs.py").read_text(encoding="utf-8")
        self.assertNotIn("nc {host_ip} {port} >", text)
        self.assertNotIn("nc {host_ip} {port} >>", text)
        self.assertIn("nc {host_ip} {port} < /dev/null", text)

    def test_deploy_help(self):
        result = subprocess.run(
            [sys.executable, str(TOOLS / "deploy_custom_rootfs.py"), "--help"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_usb_bundle_from_fake_dist(self):
        with tempfile.TemporaryDirectory() as tmp:
            dist = Path(tmp) / "dist"
            dist.mkdir()
            (dist / "rootfs.sqsh").write_bytes(b"rootfs-image")
            (dist / "data.img").write_bytes(b"data-image")
            (dist / "manifest.json").write_text("{}", encoding="utf-8")
            out = Path(tmp) / "usb"
            result = subprocess.run(
                [
                    sys.executable,
                    str(TOOLS / "build_usb_deploy.py"),
                    "--dist",
                    str(dist),
                    "--out",
                    str(out),
                    "--hook",
                    str(TOOLS / "custom_rootfs_boot.sh"),
                    "--force",
                ],
                capture_output=True,
                text=True,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            for name in (
                "rootfs.sqsh",
                "data.img",
                "boot-hook.sh",
                "install.sh",
                "SHA256SUMS",
                "README.txt",
            ):
                self.assertTrue((out / name).is_file(), name)
            install = out / "install.sh"
            install_text = install.read_text(encoding="utf-8")
            self.assertIn("sha256sum -c SHA256SUMS", install_text)
            self.assertIn(".part", install_text)
            self.assertIn("data.img.bak-", install_text)
            self.assertIn("HOOK_MARKERS_UNBALANCED", install_text)
            syntax = subprocess.run(
                ["sh", "-n", str(install)], capture_output=True, text=True
            )
            self.assertEqual(syntax.returncode, 0, syntax.stderr)
            checks = subprocess.run(
                ["sha256sum", "-c", "SHA256SUMS"],
                cwd=out,
                capture_output=True,
                text=True,
            )
            self.assertEqual(checks.returncode, 0, checks.stderr)

    def test_usb_bundle_rejects_unsafe_install_dir(self):
        with tempfile.TemporaryDirectory() as tmp:
            dist = Path(tmp) / "dist"
            dist.mkdir()
            (dist / "rootfs.sqsh").write_bytes(b"rootfs-image")
            (dist / "data.img").write_bytes(b"data-image")
            (dist / "manifest.json").write_text("{}", encoding="utf-8")
            result = subprocess.run(
                [
                    sys.executable,
                    str(TOOLS / "build_usb_deploy.py"),
                    "--dist",
                    str(dist),
                    "--out",
                    str(Path(tmp) / "usb"),
                    "--hook",
                    str(TOOLS / "custom_rootfs_boot.sh"),
                    "--install-dir",
                    "/swdl/x; reboot",
                    "--force",
                ],
                capture_output=True,
                text=True,
            )
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("unsupported characters", result.stderr)

    def test_tv_shell_iac(self):
        data = bytes([tv_shell.IAC, tv_shell.DO, 1]) + b"abc"
        self.assertEqual(tv_shell.strip_iac(data), b"abc")
        reply = tv_shell.answer_iac(bytes([tv_shell.IAC, tv_shell.DO, 1]))
        self.assertEqual(reply, bytes([tv_shell.IAC, tv_shell.WONT, 1]))
        reply = tv_shell.answer_iac(bytes([tv_shell.IAC, tv_shell.WILL, 3]))
        self.assertEqual(reply, bytes([tv_shell.IAC, tv_shell.DONT, 3]))


if __name__ == "__main__":
    unittest.main()
