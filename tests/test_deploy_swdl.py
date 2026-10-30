#!/usr/bin/env python3
import json
import tarfile
import tempfile
import unittest
from pathlib import Path

from tools.deploy_swdl import (
    BundleError,
    build_bundle,
    inspect_bundle,
    validate_dest,
)


class TestDeploySwdl(unittest.TestCase):
    def make_source(self, root: Path) -> Path:
        src = root / "ui"
        src.mkdir()
        (src / "index.html").write_text("<html>local</html>", encoding="utf-8")
        (src / "config.json").write_text('{"name":"local"}', encoding="utf-8")
        return src

    def test_build_and_inspect(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            src = self.make_source(root)
            out = root / "bundle.tar.gz"
            manifest = build_bundle(src, out, "/swdl/UI/page.poc", "test-ui")
            self.assertEqual(manifest["dest"], "/swdl/UI/page.poc")
            self.assertEqual(len(manifest["files"]), 2)
            self.assertTrue(out.is_file())
            inspected = inspect_bundle(out)
            self.assertEqual(inspected["name"], "test-ui")
            self.assertEqual(len(inspected["files"]), 2)
            with tarfile.open(out, "r:gz") as tar:
                self.assertIn("index.html", tar.getnames())
                self.assertIn("manifest.json", tar.getnames())

    def test_dest_must_be_under_allowed_prefix(self):
        with self.assertRaises(BundleError):
            validate_dest("/etc/init.d")
        with self.assertRaises(BundleError):
            validate_dest("relative/path")
        with self.assertRaises(BundleError):
            validate_dest("/swdl/../etc")

    def test_symlink_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            src = self.make_source(root)
            (src / "link").symlink_to("/etc/passwd")
            with self.assertRaises(BundleError):
                build_bundle(src, root / "bundle.tar.gz", "/swdl/UI/page.poc", "test-ui")

    def test_manifest_collision_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            src = self.make_source(root)
            (src / "manifest.json").write_text("{}", encoding="utf-8")
            with self.assertRaises(BundleError):
                build_bundle(src, root / "bundle.tar.gz", "/swdl/UI/page.poc", "test-ui")


if __name__ == "__main__":
    unittest.main()
