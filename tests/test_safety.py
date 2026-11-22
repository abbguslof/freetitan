#!/usr/bin/env python3
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "tools"))

from safety import SafetyError, clean_output_dir, validate_install_dir  # noqa: E402


class TestValidateInstallDir(unittest.TestCase):
    def test_accepts_expected_paths(self):
        self.assertEqual(validate_install_dir("/swdl/freetitan"), "/swdl/freetitan")
        self.assertEqual(
            validate_install_dir("/mtd_rwarea/apdat/freetitan"),
            "/mtd_rwarea/apdat/freetitan",
        )

    def test_rejects_traversal_and_injection(self):
        for value in (
            "/swdl/../../etc",
            "/swdl/freetitan; reboot",
            "/swdl/freetitan\nreboot",
            "swdl/freetitan",
            "/etc/passwd",
            "/swdl/",
            "/swdl/./freetitan",
        ):
            with self.assertRaises(SafetyError, msg=value):
                validate_install_dir(value)


class TestCleanOutputDir(unittest.TestCase):
    def test_refuses_protected_paths(self):
        for path in (Path("/"), Path("/tmp"), REPO_ROOT, Path.cwd(), Path.home()):
            with self.assertRaises(SafetyError, msg=str(path)):
                clean_output_dir(path, force=True)

    def test_refuses_symlink(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "target"
            target.mkdir()
            link = Path(tmp) / "link"
            link.symlink_to(target)
            with self.assertRaises(SafetyError):
                clean_output_dir(link, force=True)

    def test_requires_force_for_existing_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "out"
            out.mkdir()
            (out / "old").write_text("x", encoding="utf-8")
            with self.assertRaises(SafetyError):
                clean_output_dir(out, force=False)
            clean_output_dir(out, force=True)
            self.assertFalse((out / "old").exists())


if __name__ == "__main__":
    unittest.main()
