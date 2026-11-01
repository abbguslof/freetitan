#!/usr/bin/env python3
import subprocess
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
TOOLS = REPO_ROOT / "tools"
DASHBOARD = REPO_ROOT / "src" / "dashboard"


class TestToolsScripts(unittest.TestCase):
    def test_shell_syntax(self):
        for name in (
            "opera_overlay.sh",
            "freetitan_boot.sh",
            "freetitan_supervisor.sh",
            "freetitan_home.sh",
            "backup_restore.sh",
            "capture_evidence.sh",
        ):
            path = TOOLS / name
            self.assertTrue(path.is_file(), name)
            result = subprocess.run(
                ["sh", "-n", str(path)],
                capture_output=True,
                text=True,
            )
            self.assertEqual(result.returncode, 0, f"{name}: {result.stderr}")

    def test_swdl_overlay_contract(self):
        text = (TOOLS / "opera_overlay.sh").read_text(encoding="utf-8")
        self.assertIn("DST=/swdl/com.tpv.opera", text)
        self.assertIn("idtv_data_t", text)
        self.assertIn("default_t", text)
        self.assertIn("tpvopera_exec_t", text)
        self.assertNotIn("DST=$BASE/ui/opera-app", text)

    def test_boot_trigger_contract(self):
        text = (TOOLS / "freetitan_boot.sh").read_text(encoding="utf-8")
        self.assertIn("freetitan-boot.on", text)
        self.assertIn("libfreetitan-open-offline.so", text)
        self.assertIn("pgrep -x browser.out", text)

    def test_debloat_scripts_contract(self):
        supervisor = (TOOLS / "freetitan_supervisor.sh").read_text(encoding="utf-8")
        self.assertIn("WWAlexa", supervisor)
        self.assertIn("TpvGAApp", supervisor)
        self.assertIn("iotapp", supervisor)

        home = (TOOLS / "freetitan_home.sh").read_text(encoding="utf-8")
        self.assertIn("focus_win_id=26", home)
        self.assertIn("libfreetitan-open-offline.so", home)

        wrapper = (TOOLS / "appmgr_wrapper.S").read_text(encoding="utf-8")
        self.assertIn("/mtd_rwarea/apdat/nvt.app.ini", wrapper)
        self.assertIn("com.nvt.appmgr.real", wrapper)

    def test_dashboard_uses_native_bridge(self):
        app = (DASHBOARD / "app.js").read_text(encoding="utf-8")
        self.assertIn("loadLocalUI", app)
        self.assertIn("GotoOpenInternet", app)
        self.assertIn("loadApp", app)
        self.assertNotIn("ws://", app)
        self.assertNotIn("WebSocket", app)

        config = (DASHBOARD / "config.js").read_text(encoding="utf-8")
        self.assertIn('"local": "GotoOpenInternet"', config)
        self.assertIn('"local": "GotoNetflix"', config)
        self.assertIn('"action": "ui.epg"', config)


if __name__ == "__main__":
    unittest.main()
