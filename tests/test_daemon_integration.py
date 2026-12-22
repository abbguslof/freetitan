#!/usr/bin/env python3
import json
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
OVERLAY = REPO_ROOT / "rootfs-overlay"
TOOLS = REPO_ROOT / "tools"
DAEMON = REPO_ROOT / "daemon"

sys.path.insert(0, str(TOOLS))
import install_home_hook  # noqa: E402


class TestDaemonIntegration(unittest.TestCase):
    def test_server_config_defaults(self):
        config = json.loads(
            (OVERLAY / "etc" / "freetitan" / "server.json").read_text(encoding="utf-8")
        )
        self.assertEqual(config["listen"], ":8088")
        self.assertEqual(config["jointspace"]["host"], "127.0.0.1")
        self.assertTrue(config["launcher"]["enabled"])
        self.assertEqual(config["launcher"]["layer"], "page")
        self.assertFalse(config["mqtt"]["enabled"])
        self.assertTrue(config["launcher"]["block_titanos"])

    def test_init_starts_server_before_httpd_fallback(self):
        text = (OVERLAY / "usr" / "bin" / "freetitan-init").read_text(encoding="utf-8")
        for token in (
            "freetitan-server",
            "freetitan-nam",
            "/var/lib/freetitan/server.json",
            "-dashboard",
            "-custom-ui",
            "/swdl/freetitan/custom-ui",
            "custom ui:",
            "-catalog",
            "-caps",
            "catalog.json",
            "caps.json",
            "start_server",
            "start_httpd",
            "server did not listen",
            "iptables",
        ):
            self.assertIn(token, text)
        self.assertIn(
            "PATH=/etc/freetitan/bin:/sbin:/bin:/usr/sbin:/usr/bin",
            text,
        )
        self.assertLess(text.index("start_server()"), text.index("start_httpd()"))

    def test_boot_hook_seeds_server_and_dashboard(self):
        text = (TOOLS / "custom_rootfs_boot.sh").read_text(encoding="utf-8")
        for token in (
            "dashboard.version",
            "freetitan-server",
            "freetitan-nam",
            "server.json",
            "catalog.json",
            "caps.json",
            "/var/lib/freetitan",
            "BEGIN FREETITAN CUSTOM ROOTFS",
            "END FREETITAN CUSTOM ROOTFS",
        ):
            self.assertIn(token, text)

    def test_daemon_tree(self):
        self.assertTrue((DAEMON / "go.mod").is_file())
        self.assertTrue((DAEMON / "main.go").is_file())
        self.assertTrue((DAEMON / "assets" / "phi-hook.js").is_file())
        self.assertTrue((REPO_ROOT / "tools" / "freetitan-nam.c").is_file())
        main = (DAEMON / "main.go").read_text(encoding="utf-8")
        self.assertIn('"dashboard"', main)
        routes = (DAEMON / "lib" / "routes" / "server.go").read_text(
            encoding="utf-8"
        )
        self.assertIn("DashboardDir", routes)
        self.assertIn("CustomUIDir", routes)
        self.assertIn("/admin/", routes)
        self.assertIn("withCORS", routes)
        self.assertIn("WebLauncher", routes)

    def test_catalog_seed_has_actions_and_streaming(self):
        catalog = json.loads(
            (OVERLAY / "etc" / "freetitan" / "catalog.json").read_text(encoding="utf-8")
        )
        ids = {app["id"] for app in catalog["apps"]}
        for want in (
            "tv",
            "inputs",
            "ambilight",
            "netflix",
            "youtube",
            "prime",
            "disney",
            "spotify",
            "appletv",
            "rakuten",
            "crunchyroll",
            "redbull",
            "plex_tv",
            "jellyfin_tv",
            "hbomax",
            "paramount",
            "twitch",
            "deezer",
            "tidal",
            "youtube_music",
            "settings",
            "server",
        ):
            self.assertIn(want, ids)

    def test_catalog_entries_carry_hero_metadata(self):
        catalog = json.loads(
            (OVERLAY / "etc" / "freetitan" / "catalog.json").read_text(encoding="utf-8")
        )
        by_id = {app["id"]: app for app in catalog["apps"]}
        netflix = by_id["netflix"]
        self.assertIn("featured", netflix)
        self.assertTrue(netflix["featured"][0]["title"])
        self.assertTrue(netflix["featured"][0]["meta"])
        spotify = by_id["spotify"]
        self.assertEqual(spotify["web"], "https://open.spotify.com/")
        self.assertTrue(spotify["tagline"])
        self.assertTrue(spotify["accent"])

    def test_hook_installer_contract(self):
        text = (TOOLS / "install_home_hook.py").read_text(encoding="utf-8")
        for token in (
            "/mtd_apexe/board/mframework/webui/PHI/page",
            "/swdl/UI",
            "phi-hook.js",
            "index.html.orig",
            "chcon -R -t default_t",
            "cold boot",
            "built-in default Home",
        ):
            self.assertIn(token, text)
        self.assertEqual(
            install_home_hook.shquote("a'b"),
            "'a'\"'\"'b'",
        )

    def test_hook_double_home_opens_builtin_default(self):
        hook = (DAEMON / "assets" / "phi-hook.js").read_text(encoding="utf-8")
        self.assertIn("function defaultHome", hook)
        self.assertIn("&default=1", hook)
        self.assertIn("defaultHome('double-home')", hook)
        self.assertIn("defaultHome('double-home-iframe')", hook)
        self.assertIn("show-default-home", hook)
        self.assertNotIn("if (r === 'stock')", hook)

    @unittest.skipUnless(shutil.which("go"), "go not installed")
    def test_daemon_tests(self):
        result = subprocess.run(
            ["go", "test", "./..."],
            cwd=str(DAEMON),
            capture_output=True,
            text=True,
            timeout=300,
        )
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
