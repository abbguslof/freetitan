#!/usr/bin/env python3
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
UI = REPO_ROOT / "ui" / "remote"


class TestRemoteUI(unittest.TestCase):
    def test_sources_exist(self):
        for name in (
            "package.json",
            "package-lock.json",
            "index.html",
            "vite.config.ts",
            "tsconfig.json",
            "public/manifest.webmanifest",
            "src/main.ts",
            "src/api.ts",
            "src/style.css",
        ):
            self.assertTrue((UI / name).is_file(), name)

    def test_remote_uses_the_daemon_api(self):
        source = (UI / "src" / "api.ts").read_text(encoding="utf-8")
        for token in (
            "/api/state",
            "/api/key",
            "/api/volume",
            "/api/power",
            "/api/text",
            "/api/launch",
            "/api/catalog",
            "/api/settings",
            "/api/backgrounds",
            "/api/home/reset",
            "/api/home/default",
        ):
            self.assertIn(token, source)
        self.assertIn("X-Cactarium-Token", source)
        self.assertIn("uploadBackground", source)
        self.assertIn("saveWeather", source)
        main = (UI / "src" / "main.ts").read_text(encoding="utf-8")
        self.assertIn("Block TitanOS telemetry and ads", main)
        self.assertIn('aria-label", "Volume down"', main)
        self.assertIn("resetHome", main)
        self.assertIn("showDefaultHome", main)
        self.assertIn("saveMqtt", main)
        self.assertIn("Home Assistant & MQTT", main)
        self.assertIn("MQTT broker address", main)
        self.assertIn("Go to default Home", main)
        style = (UI / "src" / "style.css").read_text(encoding="utf-8")
        self.assertIn("Manrope", style)
        self.assertNotIn("\n.app {", style)

    def test_build_stages_both_apps(self):
        build = (REPO_ROOT / "tools" / "build_custom_rootfs.py").read_text(encoding="utf-8")
        for token in ("stage_ui_app", "stage_setup_app", "stage_remote_app", "remote_ui"):
            self.assertIn(token, build)
        routes = (REPO_ROOT / "daemon" / "lib" / "routes" / "server.go").read_text(encoding="utf-8")
        self.assertIn("/api/text", routes)


if __name__ == "__main__":
    unittest.main()
