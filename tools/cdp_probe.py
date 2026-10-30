#!/usr/bin/env python3
"""
Small CDP helper for the TV's Opera/Chromium debug port (default :7788).

Read-only commands:
  python3 tools/cdp_probe.py --host <TV_IP> version
  python3 tools/cdp_probe.py --host <TV_IP> list

Mutating commands (require --yes):
  python3 tools/cdp_probe.py --host <TV_IP> open --url 'data:text/html,<h1>Hi</h1>' --yes
  python3 tools/cdp_probe.py --host <TV_IP> activate --id <target-id> --yes
  python3 tools/cdp_probe.py --host <TV_IP> close --id <target-id> --yes

This does not evaluate JavaScript and does not start a shell. It uses the
browser's HTTP discovery endpoints only. The TV's debug port is a local debug
surface; do not expose it to the internet.
"""

from __future__ import annotations

import argparse
import json
import sys
from urllib.parse import quote

import requests

DEFAULT_PORT = 7788


def validate_host(host: str) -> str:
    host = host.strip()
    if not host or any(ch in host for ch in "/\\ \t\r\n:"):
        raise ValueError("host must be a plain IP or hostname")
    return host


def endpoint(host: str, port: int, path: str) -> str:
    return f"http://{validate_host(host)}:{port}{path}"


def get_json(host: str, port: int, path: str, timeout: float = 5.0):
    response = requests.get(endpoint(host, port, path), timeout=timeout)
    response.raise_for_status()
    return response.json()


def cmd_version(args) -> int:
    data = get_json(args.host, args.port, "/json/version")
    print(json.dumps(data, indent=2, sort_keys=True))
    return 0


def cmd_list(args) -> int:
    data = get_json(args.host, args.port, "/json/list")
    for target in data:
        print(
            f"{target.get('id')}  {target.get('type')}  "
            f"{target.get('title')!r}  {target.get('url')}"
        )
    return 0


def cmd_open(args) -> int:
    if not args.yes:
        print("refusing to change TV state without --yes", file=sys.stderr)
        return 1
    response = requests.put(
        endpoint(args.host, args.port, "/json/new?" + quote(args.url, safe="")),
        timeout=10,
    )
    response.raise_for_status()
    print(response.text)
    return 0


def cmd_activate(args) -> int:
    if not args.yes:
        print("refusing to change TV state without --yes", file=sys.stderr)
        return 1
    response = requests.get(
        endpoint(args.host, args.port, f"/json/activate/{quote(args.id, safe='')}"),
        timeout=10,
    )
    response.raise_for_status()
    print(response.text)
    return 0


def cmd_close(args) -> int:
    if not args.yes:
        print("refusing to change TV state without --yes", file=sys.stderr)
        return 1
    response = requests.get(
        endpoint(args.host, args.port, f"/json/close/{quote(args.id, safe='')}"),
        timeout=10,
    )
    response.raise_for_status()
    print(response.text)
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Read/control the TV Chromium CDP discovery endpoints.")
    parser.add_argument("--host", required=True, help="TV IP or hostname")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help=f"CDP port (default {DEFAULT_PORT})")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("version").set_defaults(func=cmd_version)
    sub.add_parser("list").set_defaults(func=cmd_list)

    open_p = sub.add_parser("open", help="open a new page target")
    open_p.add_argument("--url", required=True)
    open_p.add_argument("--yes", action="store_true")
    open_p.set_defaults(func=cmd_open)

    act = sub.add_parser("activate", help="bring a target to the front")
    act.add_argument("--id", required=True)
    act.add_argument("--yes", action="store_true")
    act.set_defaults(func=cmd_activate)

    close = sub.add_parser("close", help="close a target")
    close.add_argument("--id", required=True)
    close.add_argument("--yes", action="store_true")
    close.set_defaults(func=cmd_close)

    args = parser.parse_args()
    try:
        return args.func(args)
    except (requests.RequestException, ValueError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
