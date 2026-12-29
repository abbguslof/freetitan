#!/usr/bin/env python3
import json
import shutil
import subprocess
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
UI = REPO_ROOT / "ui" / "tv"


class TestTVUI(unittest.TestCase):
    def test_sources_exist(self):
        for name in (
            "package.json",
            "package-lock.json",
            "index.html",
            "vite.config.ts",
            "tsconfig.json",
            "src/main.ts",
            "src/api.ts",
            "src/style.css",
        ):
            self.assertTrue((UI / name).is_file(), name)

    def test_focus_grid(self):
        if not shutil.which("npm") or not (UI / "node_modules").is_dir():
            self.skipTest("build ui/tv first")
        result = subprocess.run(["npm", "test"], cwd=UI, capture_output=True, text=True, timeout=60)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_consumes_catalog_and_control_api(self):
        source = (UI / "src" / "api.ts").read_text(encoding="utf-8")
        for token in (
            "/api/catalog",
            "/api/caps",
            "/api/state",
            "/api/settings",
            "/api/launch",
            "/api/source",
            "/api/ambilight",
            "/api/launcher/weather",
            "/api/backgrounds",
            "/api/home/reset",
        ):
            self.assertIn(token, source)

    def test_catalog_banner_icons_exist(self):
        catalog = json.loads(
            (REPO_ROOT / "rootfs-overlay" / "etc" / "freetitan" / "catalog.json").read_text(encoding="utf-8")
        )
        for app in catalog["apps"]:
            if app.get("kind") == "action":
                continue
            icon = app.get("icon", "")
            self.assertTrue(icon.startswith("/icons/banner/"), app["id"])
            self.assertTrue((UI / "public" / icon.lstrip("/")).is_file(), icon)

    def test_build_stages_tv(self):
        build = (REPO_ROOT / "tools" / "build_custom_rootfs.py").read_text(encoding="utf-8")
        for token in ("stage_tv_app", "tv_ui", "DEFAULT_TV_UI", "stage_app_icons", "APP_ICONS"):
            self.assertIn(token, build)

    def test_home_has_no_online_pill(self):
        main = (UI / "src" / "main.ts").read_text(encoding="utf-8")
        style = (UI / "src" / "style.css").read_text(encoding="utf-8")
        self.assertNotIn("Online", main)
        self.assertNotIn("#status", main)
        self.assertNotIn(".status", style)
        self.assertNotIn(".mark", style)
        self.assertIn("appIcon", main)
        self.assertIn("time_format", main)
        self.assertIn("applyBackground", main)
        self.assertIn("paintWeather", main)
        self.assertIn("postHook", main)
        self.assertIn('type: "ready"', main)
        self.assertIn('type: "alive"', main)
        self.assertIn("orderedApps", main)
        self.assertIn("profile.apps", main)
        self.assertIn("pinnedApps", main)
        self.assertIn("libraryApps", main)
        self.assertIn("renderHero", main)
        self.assertIn("openSearch", main)
        self.assertIn("openMore", main)
        self.assertIn("resetHome", main)
        self.assertIn("Go to default Home", main)
        self.assertIn("Reset default Home", main)
        self.assertIn("Home Assistant & MQTT", main)
        self.assertIn("confirm-box", main)
        self.assertIn("syncOverlayFocus", main)
        api = (UI / "src" / "api.ts").read_text(encoding="utf-8")
        self.assertIn("mqtt?:", api)
        for token in ("featured", "web", "tagline", "accent"):
            self.assertIn(token, api)
        self.assertIn("Manrope", style)
        self.assertIn("prefers-reduced-motion", style)
        self.assertIn('role", "dialog"', main)
        self.assertIn('aria-live", "polite"', main)
        self.assertIn(".pinned-tile", style)
        self.assertIn(".library-tile", style)
        self.assertIn(".tool-btn", style)
        self.assertIn(".hero-screen", style)
        self.assertIn("clock.append(date, time)", main)
        self.assertIn("aspect-ratio: 5 / 3", style)
        self.assertIn("border-right", style)


if __name__ == "__main__":
    unittest.main()
