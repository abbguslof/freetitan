#!/usr/bin/env python3
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
TOOLS = REPO_ROOT / "tools"
sys.path.insert(0, str(TOOLS))
import build_custom_rootfs  # noqa: E402


class TestDashboardShipping(unittest.TestCase):
    def test_only_wallpapers_ship(self):
        self.assertEqual(set(build_custom_rootfs.DASHBOARD_FILES), {"wallpapers"})
        self.assertTrue((REPO_ROOT / "design" / "wallpapers" / "05.jpg").is_file())
        self.assertFalse((REPO_ROOT / "design" / "variants").exists())

    def test_app_icons_come_from_the_tv_firmware(self):
        self.assertEqual(set(build_custom_rootfs.APP_ICONS), {"netflix", "youtube", "prime", "disney"})
        self.assertFalse((REPO_ROOT / "design" / "icons").exists())


if __name__ == "__main__":
    unittest.main()
