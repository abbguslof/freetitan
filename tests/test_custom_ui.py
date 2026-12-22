#!/usr/bin/env python3
import io
import subprocess
import sys
import tarfile
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
TOOLS = REPO_ROOT / "tools"
EXAMPLE = REPO_ROOT / "examples" / "custom-ui"
ASSETS = REPO_ROOT / "daemon" / "assets"

sys.path.insert(0, str(TOOLS))
import deploy_custom_ui  # noqa: E402


class TestCustomUI(unittest.TestCase):
    def test_example_layout_and_contract(self):
        for name in ("index.html", "style.css", "app.js", "README.md"):
            self.assertTrue((EXAMPLE / name).is_file(), name)
        html = (EXAMPLE / "index.html").read_text(encoding="utf-8")
        self.assertIn('src="/custom-ui.js"', html)
        self.assertIn('href="/style.css"', html)
        self.assertIn('src="/app.js"', html)
        app = (EXAMPLE / "app.js").read_text(encoding="utf-8")
        for token in ("/api/settings", "/api/catalog", "/api/state", "/api/caps", "/api/launch", "/api/source"):
            self.assertIn(token, app)
        self.assertIn("FT.sendKey", app)
        self.assertIn("window.FreeTitan", app)

    def test_helper_handshake_and_api(self):
        helper = (ASSETS / "custom-ui.js").read_text(encoding="utf-8")
        for token in ("type: 'ready'", "type: 'alive'", "cactarium-launcher", "cactarium-hook", "X-Cactarium-Token"):
            self.assertIn(token, helper)
        routes = (REPO_ROOT / "daemon" / "lib" / "routes" / "server.go").read_text(encoding="utf-8")
        self.assertIn("CustomUIDir", routes)
        self.assertIn("customIndex", routes)
        self.assertIn("custom-ui.js", routes)
        main = (REPO_ROOT / "daemon" / "main.go").read_text(encoding="utf-8")
        self.assertIn('"custom-ui"', main)
        init = (REPO_ROOT / "rootfs-overlay" / "usr" / "bin" / "freetitan-init").read_text(encoding="utf-8")
        self.assertIn("-custom-ui", init)
        self.assertIn("/swdl/freetitan/custom-ui", init)

    def test_validate_and_archive(self):
        files = deploy_custom_ui.validate_source(EXAMPLE)
        archive = deploy_custom_ui.build_archive(EXAMPLE, files)
        self.assertEqual(archive, deploy_custom_ui.build_archive(EXAMPLE, files))
        names = []
        with tarfile.open(fileobj=io.BytesIO(archive), mode="r:gz") as tar:
            for member in tar.getmembers():
                names.append(member.name)
                self.assertNotIn("..", Path(member.name).parts)
        for name in ("index.html", "style.css", "app.js", "README.md"):
            self.assertIn(name, names)

    def test_validate_rejects_bad_sources(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with self.assertRaises(deploy_custom_ui.CustomUIError):
                deploy_custom_ui.validate_source(root)
            (root / "index.html").write_text("ok", encoding="utf-8")
            (root / "link.css").symlink_to(root / "index.html")
            with self.assertRaises(deploy_custom_ui.CustomUIError):
                deploy_custom_ui.validate_source(root)

    def test_swap_script_uses_busybox_and_atomic_swap(self):
        script = deploy_custom_ui.remote_swap_script("/swdl/freetitan/custom-ui")
        for token in (
            "custom-ui.new",
            "custom-ui.prev",
            "gunzip -c",
            "tar -xf -",
            "test -f",
            "mv",
        ):
            self.assertIn(token, script)

    def test_cli_help(self):
        result = subprocess.run(
            [sys.executable, str(TOOLS / "deploy_custom_ui.py"), "--help"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("--remove", result.stdout)
        self.assertIn("--status", result.stdout)


if __name__ == "__main__":
    unittest.main()
