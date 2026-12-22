#!/usr/bin/env python3
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
UI = REPO_ROOT / "ui" / "setup"


class TestSetupUI(unittest.TestCase):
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

    def test_wizard_uses_the_daemon_api(self):
        source = (UI / "src" / "api.ts").read_text(encoding="utf-8")
        for token in ("/api/settings", "/api/catalog", "/api/caps"):
            self.assertIn(token, source)
        self.assertIn("saveSettings", (UI / "src" / "main.ts").read_text(encoding="utf-8"))

    def test_build_and_first_run_are_wired(self):
        build = (REPO_ROOT / "tools" / "build_custom_rootfs.py").read_text(encoding="utf-8")
        self.assertIn("stage_setup_app", build)
        self.assertIn("setup_ui", build)
        routes = (REPO_ROOT / "daemon" / "lib" / "routes" / "server.go").read_text(encoding="utf-8")
        self.assertIn("needsSetup", routes)
        self.assertIn("/setup/", routes)
        main = (UI / "src" / "main.ts").read_text(encoding="utf-8")
        self.assertIn('focusables[focusIndex]?.click()', main)
        self.assertIn('input.dataset.nav = "1"', main)
        self.assertIn("appChoices", main)
        self.assertIn("const MOCK", main)
        self.assertIn("mockState", main)
        style = (UI / "src" / "style.css").read_text(encoding="utf-8")
        self.assertIn("Manrope", style)
        self.assertIn("prefers-reduced-motion", style)


if __name__ == "__main__":
    unittest.main()
