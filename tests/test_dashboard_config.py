#!/usr/bin/env python3
import json
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DASHBOARD = REPO_ROOT / "src" / "dashboard"


class TestDashboardConfig(unittest.TestCase):
    def setUp(self):
        self.config = json.loads((DASHBOARD / "config.json").read_text(encoding="utf-8"))

    def test_tiles_are_unique_and_actionable(self):
        tiles = self.config["tiles"]
        self.assertGreaterEqual(len(tiles), 8)
        ids = [tile["id"] for tile in tiles]
        self.assertEqual(len(ids), len(set(ids)))
        for tile in tiles:
            self.assertTrue(tile["label"])
            self.assertRegex(tile["action"], r"^(input|ui)\.")

    def test_static_page_has_keyboard_test_input(self):
        html = (DASHBOARD / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="search-input"', html)
        self.assertIn("app.js", html)
        self.assertIn("styles.css", html)

    def test_no_external_runtime_dependencies(self):
        for path in DASHBOARD.iterdir():
            if path.suffix in {".html", ".js", ".css", ".json"}:
                text = path.read_text(encoding="utf-8")
                self.assertNotIn("http://", text)
                self.assertNotIn("https://", text)


if __name__ == "__main__":
    unittest.main()
