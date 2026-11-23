#!/usr/bin/env python3
import re
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DESIGN = REPO_ROOT / "design" / "variants"


class TestDashboardConfig(unittest.TestCase):
    def test_entry_points_exist(self):
        for name in (
            "cinema.html",
            "gallery.html",
            "split.html",
            "common.css",
            "common.js",
            "variant-cinema.css",
            "wallpapers.js",
        ):
            self.assertTrue((DESIGN / name).is_file(), name)

    def test_cinema_has_no_external_runtime_dependencies(self):
        html = (DESIGN / "cinema.html").read_text(encoding="utf-8")
        for match in re.finditer(r'(?:src|href)="([^"]+)"', html):
            self.assertFalse(match.group(1).startswith(("http://", "https://")))

        css = (DESIGN / "common.css").read_text(encoding="utf-8")
        self.assertNotIn("url(http", css)
        self.assertNotIn("@import", css)

        js = (DESIGN / "common.js").read_text(encoding="utf-8")
        self.assertNotIn('fetch("http', js)
        self.assertNotIn("fetch('http", js)
        self.assertNotIn("XMLHttpRequest", js)

    def test_wallpaper_list_matches_files(self):
        js = (DESIGN / "wallpapers.js").read_text(encoding="utf-8")
        names = re.findall(r'"wallpapers/([^"]+)"', js)
        self.assertEqual(len(names), 50)
        for name in names:
            self.assertTrue((DESIGN / "wallpapers" / name).is_file(), name)

    def test_keyboard_and_search_are_present(self):
        js = (DESIGN / "common.js").read_text(encoding="utf-8")
        for token in ("search-input", "KeyboardEvent", "activate", "openAllApps"):
            self.assertIn(token, js)

    def test_design_documents_credit_assets(self):
        provenance = (REPO_ROOT / "design" / "PROVENANCE.md").read_text(
            encoding="utf-8"
        )
        self.assertIn("MIT", provenance)
        self.assertIn("EXIF", provenance)

    def test_idle_clock_drifts_for_oled_panels(self):
        js = (DESIGN / "common.js").read_text(encoding="utf-8")
        css = (DESIGN / "common.css").read_text(encoding="utf-8")
        for token in ("IDLE_DRIFT_MS", "startIdleDrift", "stopIdleDrift"):
            self.assertIn(token, js)
        self.assertIn("--idle-shift-x", js)
        self.assertIn("--idle-shift-y", js)
        self.assertIn("--idle-shift-x", css)
        self.assertIn("--idle-shift-y", css)


if __name__ == "__main__":
    unittest.main()
