#!/usr/bin/env python3
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
SOURCE = REPO_ROOT / "tools" / "freetitan-nam.c"

FAKE_LIB = r'''
#include <stdint.h>
#include <stdio.h>
#include <string.h>

struct app_callbacks {
    int (*get_parameter)(unsigned int, void *);
    int (*set_parameter)(unsigned int, void *);
    int (*send_command)(unsigned int, void *, int);
};

struct process_control {
    char app[40];
    char argument[8192];
    uint32_t operation;
    uint32_t reserved[3];
};

static int state = FAKE_STATE_INIT;

const char *LIBNAM_GetVersion(void) { return "v-test"; }

int LIBNAM_APP_Register(const char *name, struct app_callbacks cb) {
    (void)cb;
    printf("FAKE_REGISTER %s\n", name);
    return 0;
}

void LIBNAM_APP_Unregister(void) { printf("FAKE_UNREGISTER\n"); }

int LIBNAM_APP_ProbeProcess(const char *name, void *out) {
    uint32_t *r = (uint32_t *)out;
    r[0] = strcmp(name, "generic") == 0 ? 991 : 0;
    r[1] = state;
    r[2] = 0;
    r[3] = 0;
    return 0;
}

int LIBNAM_APP_SendCommand(unsigned int cmd, void *data) {
    struct process_control *p = (struct process_control *)data;
    printf("FAKE_SEND cmd=0x%x op=%u app=%s arg=%s\n", cmd, p->operation, p->app, p->argument);
    fflush(stdout);
    if (FAKE_SEND_FAIL) return -1;
    if (p->operation == 2) state = FAKE_LAUNCH_TO;
    if (p->operation == 1) state = FAKE_CLOSE_TO;
    return 0;
}
'''


@unittest.skipUnless(shutil.which("gcc"), "gcc not installed")
class TestNamLauncherHelper(unittest.TestCase):
    def build(self, tmp, **defines):
        tmp = Path(tmp)
        lib = tmp / "libnam.so"
        lib_src = tmp / "fake.c"
        lib_src.write_text(FAKE_LIB, encoding="utf-8")
        common = [
            "-O2", "-Wall", "-Wextra", "-Werror",
            "-DFAKE_STATE_INIT=1", "-DFAKE_LAUNCH_TO=3",
            "-DFAKE_CLOSE_TO=1", "-DFAKE_SEND_FAIL=0",
        ]
        if "state_init" in defines:
            common[4] = f"-DFAKE_STATE_INIT={defines['state_init']}"
        if "launch_to" in defines:
            common[5] = f"-DFAKE_LAUNCH_TO={defines['launch_to']}"
        if "send_fail" in defines:
            common[7] = f"-DFAKE_SEND_FAIL={defines['send_fail']}"
        subprocess.run(
            ["gcc", *common, "-fPIC", "-shared", "-o", str(lib), str(lib_src)],
            check=True, capture_output=True, text=True,
        )
        helper = tmp / "freetitan-nam"
        subprocess.run(
            [
                "gcc", "-O2", "-Wall", "-Wextra", "-Werror",
                f'-DNAM_LIB_PATH="{lib}"', "-o", str(helper), str(SOURCE), "-ldl",
            ],
            check=True, capture_output=True, text=True,
        )
        return helper

    def run_helper(self, helper, *args, stdin=""):
        return subprocess.run(
            [str(helper), *args], input=stdin, capture_output=True, text=True,
        )

    def test_launch_from_background(self):
        with tempfile.TemporaryDirectory() as tmp:
            helper = self.build(tmp)
            url = "http://127.0.0.1:8088/admin/?x=1"
            result = self.run_helper(helper, "launch", stdin=url + "\n")
            self.assertEqual(result.returncode, 0, result.stderr + result.stdout)
            self.assertIn("NAM version: v-test", result.stdout)
            self.assertIn("FAKE_REGISTER FREETITAN.NAM.", result.stdout)
            self.assertIn(f"FAKE_SEND cmd=0x106 op=2 app=generic arg={url}", result.stdout)
            self.assertIn("FAKE_UNREGISTER", result.stdout)

    def test_launch_closes_foreground_generic_first(self):
        with tempfile.TemporaryDirectory() as tmp:
            helper = self.build(tmp, state_init=3)
            result = self.run_helper(helper, "launch", stdin="https://example.com/\n")
            self.assertEqual(result.returncode, 0, result.stderr + result.stdout)
            self.assertIn("FAKE_SEND cmd=0x106 op=1 app=generic arg=", result.stdout)
            self.assertIn("FAKE_SEND cmd=0x106 op=2 app=generic arg=https://example.com/", result.stdout)
            self.assertLess(result.stdout.index("op=1"), result.stdout.index("op=2"))

    def test_launch_failure_is_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            helper = self.build(tmp, send_fail=1)
            result = self.run_helper(helper, "launch", stdin="http://127.0.0.1:8088/\n")
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("generic shortcut launch failed", result.stderr)
            self.assertIn("FAKE_UNREGISTER", result.stdout)

    def test_launch_rejects_invalid_stdin(self):
        with tempfile.TemporaryDirectory() as tmp:
            helper = self.build(tmp)
            result = self.run_helper(helper, "launch", stdin="file:///etc/passwd\n")
            self.assertEqual(result.returncode, 2)
            self.assertIn("invalid URL", result.stderr)
            self.assertNotIn("FAKE_REGISTER", result.stdout)

    def test_probe_does_not_launch(self):
        with tempfile.TemporaryDirectory() as tmp:
            helper = self.build(tmp, state_init=2)
            result = self.run_helper(helper, "probe")
            self.assertEqual(result.returncode, 0, result.stderr + result.stdout)
            self.assertIn("generic pid=991 state=2", result.stdout)
            self.assertNotIn("FAKE_SEND", result.stdout)


if __name__ == "__main__":
    unittest.main()
