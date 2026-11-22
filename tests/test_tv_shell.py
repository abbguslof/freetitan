#!/usr/bin/env python3
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "tools"))

import tv_shell  # noqa: E402


class TestMarkerParsing(unittest.TestCase):
    def test_marker_is_unique(self):
        self.assertNotEqual(tv_shell.make_marker(), tv_shell.make_marker())

    def test_split_marker_uses_the_last_line(self):
        marker = "__TVSHELL_test__"
        text = (
            "output\n"
            + marker
            + " 0\n"
            + "more output\n"
            + marker
            + " 1\n"
        )
        output, code = tv_shell.split_marker(text, marker)
        self.assertEqual(code, 1)
        self.assertNotIn(marker + " 1", output)

    def test_split_marker_ignores_echoed_command(self):
        marker = "__TVSHELL_test__"
        text = "printf '\\n%s %s\\n' " + marker + ' "$?"\r\n' + marker + " 0\r\n"
        output, code = tv_shell.split_marker(text, marker)
        self.assertEqual(code, 0)
        self.assertIn("printf", output)

    def test_split_marker_absent(self):
        self.assertIsNone(tv_shell.split_marker("no marker here\n", "__TVSHELL_x__"))


class TestRunOk(unittest.TestCase):
    def test_run_ok_uses_exit_status(self):
        class Fake(tv_shell.TVShell):
            def __init__(self, code):
                self.code = code
                self.last_exit_code = None

            def run(self, command, timeout=60.0):
                self.last_exit_code = self.code
                return "output\n"

        self.assertEqual(Fake(0).run_ok("x"), "output\n")
        with self.assertRaises(tv_shell.TVShellError):
            Fake(1).run_ok("x")


class TestIAC(unittest.TestCase):
    def test_strip_iac(self):
        data = bytes([tv_shell.IAC, tv_shell.DO, 1]) + b"abc"
        self.assertEqual(tv_shell.strip_iac(data), b"abc")

    def test_strip_iac_escaped_255(self):
        data = bytes([tv_shell.IAC, tv_shell.IAC]) + b"x"
        self.assertEqual(tv_shell.strip_iac(data), bytes([255]) + b"x")

    def test_answer_iac(self):
        data = bytes([tv_shell.IAC, tv_shell.DO, 1, tv_shell.IAC, tv_shell.WILL, 3])
        reply = tv_shell.answer_iac(data)
        self.assertIn(bytes([tv_shell.IAC, tv_shell.WONT, 1]), reply)
        self.assertIn(bytes([tv_shell.IAC, tv_shell.DONT, 3]), reply)


if __name__ == "__main__":
    unittest.main()
