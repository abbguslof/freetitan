#!/usr/bin/env python3
"""Install the FreeTitan Home hook into the TV's native UI page.

The Cactarium engine serves `phi-hook.js`. The vendor boot script bind-mounts
`/swdl/UI/page` over the read-only native PHI page when `/swdl/UI` exists. This
tool copies that page, relabels it, adds a one-line loader, and leaves the
stock page as `index.html.orig` inside the copy.

The hook makes Home open the Cinema page immediately (Home twice opens the
stock TitanOS home) and bridges the native functions Cinema needs. It is the
Cactarium solution to the same problem the older offline-launcher trigger
solved, without the ARM hard-float preload object.

Run over the TV root shell on :2323:

  python3 tools/install_home_hook.py --host <TV_IP> --install
  python3 tools/install_home_hook.py --host <TV_IP> --status
  python3 tools/install_home_hook.py --host <TV_IP> --remove

Cold boot (unplug AC for 10 seconds) is required after install and remove.
The kill switch for the whole custom rootfs stays
`/mtd_rwarea/apdat/no_custom_rootfs`; the hook itself is disabled if the
server does not answer `/api/launcher/enabled`.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tv_shell import TVShell, TVShellError  # noqa: E402

STOCK_PAGE = "/mtd_apexe/board/mframework/webui/PHI/page"
SWDL_UI = "/swdl/UI"
SWDL_TMP = "/swdl/UI.tmp"
HOOK_URL = "http://localhost:8088/phi-hook.js"

LOADER = (
    "(function(){var n=0;function go(){if(n++>60)return;"
    "var s=document.createElement('script');"
    "s.src='" + HOOK_URL + "?_='+Date.now();s.async=true;"
    "s.onerror=function(){setTimeout(go,5000)};"
    "document.head.appendChild(s);}go();})();"
)


class HookError(RuntimeError):
    pass


def shquote(value: str) -> str:
    return "'" + value.replace("'", "'\"'\"'") + "'"


def run(shell: TVShell, command: str, timeout: float = 600.0) -> str:
    return shell.run(command, timeout=timeout)


def checked(shell: TVShell, command: str, timeout: float = 600.0) -> str:
    out = run(shell, command + " || echo COMMAND_FAILED", timeout=timeout)
    if "COMMAND_FAILED" in out:
        raise HookError(out.strip())
    return out


def status(shell: TVShell) -> int:
    copy = run(
        shell,
        "if [ -f " + SWDL_UI + "/page/index.html ]; then echo yes; else echo no; fi",
        timeout=20,
    )
    loader = run(
        shell,
        "if grep -q 'freetitan-hook.js' " + SWDL_UI + "/page/index.html 2>/dev/null; "
        "then echo yes; else echo no; fi",
        timeout=20,
    )
    mounted = run(
        shell,
        "if grep -q ' " + STOCK_PAGE + " ' /proc/mounts 2>/dev/null; then echo yes; else echo no; fi",
        timeout=20,
    )
    print("page copy: " + ("present" if "yes" in copy else "absent"))
    print("hook line: " + ("present" if "yes" in loader else "absent"))
    print("PHI mount: " + ("yes" if "yes" in mounted else "no"))
    if "yes" in loader:
        print("hook url:  " + HOOK_URL)
    return 0


def install(shell: TVShell) -> int:
    if "yes" in run(
        shell,
        "if [ -d " + SWDL_UI + "/page ]; then echo yes; else echo no; fi",
        timeout=20,
    ):
        # Already installed. Replace only the hook line and loader file in place;
        # the vendor bind mount of /swdl/UI/page is live, so no copy is needed.
        print("updating the existing page copy")
        if "yes" not in run(
            shell,
            "if [ -f " + SWDL_UI + "/page/index.html.orig ]; then echo yes; else echo no; fi",
            timeout=20,
        ):
            checked(shell, "cp -a " + SWDL_UI + "/page/index.html " + SWDL_UI + "/page/index.html.orig")
    else:
        print("copying the stock PHI page (about 150 MB on the TV)")
        checked(shell, "rm -rf " + SWDL_TMP)
        checked(shell, "mkdir -p " + SWDL_TMP)
        checked(shell, "cp -a " + STOCK_PAGE + " " + SWDL_TMP + "/page")
        checked(shell, "cp -a " + SWDL_TMP + "/page/index.html " + SWDL_TMP + "/page/index.html.orig")
        checked(shell, "chcon -R -t default_t " + SWDL_TMP + "/page 2>/dev/null || true")
        checked(shell, "rm -rf " + SWDL_UI)
        checked(shell, "mv " + SWDL_TMP + " " + SWDL_UI)

    page = SWDL_UI + "/page"
    if "yes" in run(
        shell,
        "grep -q 'phi-hook.js' " + page + "/index.html 2>/dev/null && echo yes || echo no",
        timeout=20,
    ):
        raise HookError(
            "the page already carries Cactarium's phi-hook.js; remove that Home hook "
            "first (or use its deploy.sh --remove-home) and cold boot"
        )
    print("installing the loader")
    checked(shell, "printf '%s' " + shquote(LOADER) + " > " + page + "/freetitan-hook.js")
    if "yes" not in run(
        shell,
        "grep -q 'freetitan-hook.js' " + page + "/index.html 2>/dev/null && echo yes || echo no",
        timeout=20,
    ):
        count = run(
            shell,
            "n=$(grep -c '</body>' " + page + "/index.html 2>/dev/null); "
            "if [ \"$n\" = 1 ]; then echo ONE; else echo BAD; fi",
            timeout=20,
        )
        if "ONE" not in count:
            raise HookError(
                "expected exactly one </body> in " + page + "/index.html; "
                "the copy was left in place, remove it with --remove and retry"
            )
        checked(
            shell,
            "sed -i 's#</body>#<script src=\"freetitan-hook.js\"></script></body>#' "
            + page
            + "/index.html",
        )
    checked(shell, "chcon -R -t default_t " + page + " 2>/dev/null || true")
    print(status(shell))
    print("cold boot required: unplug the TV from AC for 10 seconds.")
    return 0


def remove(shell: TVShell) -> int:
    print("removing the page copy")
    checked(shell, "rm -rf " + SWDL_UI)
    print("cold boot required: unplug the TV from AC for 10 seconds.")
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", required=True)
    parser.add_argument("--port", type=int, default=2323)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--install", action="store_true")
    group.add_argument("--remove", action="store_true")
    group.add_argument("--status", action="store_true")
    args = parser.parse_args(argv)
    shell = TVShell(args.host, port=args.port)
    try:
        if args.install:
            return install(shell)
        if args.remove:
            return remove(shell)
        return status(shell)
    except (TVShellError, HookError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
