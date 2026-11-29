#!/usr/bin/env python3
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
TOOLS = REPO_ROOT / "tools"
sys.path.insert(0, str(TOOLS))
import build_custom_rootfs  # noqa: E402


class TestDashboardShipping(unittest.TestCase):
    def test_only_canonical_cinema_ships(self):
        names = set(build_custom_rootfs.DASHBOARD_FILES)
        for want in (
            "cinema.html",
            "common.css",
            "common.js",
            "variant-cinema.css",
            "wallpapers.js",
            "wallpapers",
        ):
            self.assertIn(want, names)
        for bad in (
            "gallery.html",
            "split.html",
            "variant-gallery.css",
            "variant-split.css",
            "screenshots",
            "README.md",
        ):
            self.assertNotIn(bad, names)


if __name__ == "__main__":
    unittest.main()
