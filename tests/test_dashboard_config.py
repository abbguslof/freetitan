#!/usr/bin/env python3
import json
import re
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DASHBOARD = REPO_ROOT / "src" / "dashboard"


class TestDashboardConfig(unittest.TestCase):
    def setUp(self):
        raw = (DASHBOARD / "config.js").read_text(encoding="utf-8")
        prefix = "window.FREETITAN_CONFIG = "
        self.assertIn(prefix, raw)
        payload = raw.split(prefix, 1)[1].strip()
        if payload.endswith(";"):
            payload = payload[:-1].strip()
        self.config = json.loads(payload)

    def test_tiles_are_unique_and_actionable(self):
        tiles = self.config["tiles"]
        self.assertGreaterEqual(len(tiles), 8)
        ids = [tile["id"] for tile in tiles]
        self.assertEqual(len(ids), len(set(ids)))
        for tile in tiles:
            self.assertTrue(tile["label"])
            self.assertRegex(tile["action"], r"^(input|ui|app)\.")

        app_actions = [tile["action"] for tile in tiles if tile["action"].startswith("app.")]
        self.assertTrue(app_actions)
        for action in app_actions:
            self.assertIn(action, self.config["apps"])

    def test_static_page_has_keyboard_test_input(self):
        html = (DASHBOARD / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="search-input"', html)
        self.assertIn('id="date"', html)
        self.assertIn('id="clock"', html)
        self.assertIn('id="browser_ipc"', html)
        self.assertIn("FreeTitan", html)
        self.assertIn("created by gulo", html)
        self.assertIn("config.js", html)
        self.assertIn("app.js", html)
        self.assertIn("styles.css", html)

    def test_local_keyboard_is_present(self):
        html = (DASHBOARD / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="keyboard"', html)
        self.assertIn('data-key="backspace"', html)
        self.assertIn('data-key="space"', html)
        self.assertIn('data-key="close"', html)

        app = (DASHBOARD / "app.js").read_text(encoding="utf-8")
        self.assertIn("activateKey", app)
        self.assertIn("moveKey", app)
        self.assertNotIn("start-ime", app)

    def test_no_external_runtime_dependencies(self):
        html = (DASHBOARD / "index.html").read_text(encoding="utf-8")
        for match in re.finditer(r'(?:src|href)="([^"]+)"', html):
            self.assertFalse(match.group(1).startswith(("http://", "https://")))

        css = (DASHBOARD / "styles.css").read_text(encoding="utf-8")
        self.assertNotIn("url(http", css)
        self.assertNotIn("@import", css)

        app = (DASHBOARD / "app.js").read_text(encoding="utf-8")
        self.assertNotIn('fetch("http', app)
        self.assertNotIn("fetch('http", app)
        self.assertNotIn("XMLHttpRequest", app)


if __name__ == "__main__":
    unittest.main()
