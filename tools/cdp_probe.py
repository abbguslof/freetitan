#!/usr/bin/env python3
"""
Small CDP helper for the TV's Opera/Chromium debug port (default :7788).

Read-only commands:
  python3 tools/cdp_probe.py --host <TV_IP> version
  python3 tools/cdp_probe.py --host <TV_IP> list
  python3 tools/cdp_probe.py --host <TV_IP> screenshot --id <target-id> --output shot.png

Mutating commands (require --yes):
  python3 tools/cdp_probe.py --host <TV_IP> open --url 'data:text/html,<h1>Hi</h1>' --yes
  python3 tools/cdp_probe.py --host <TV_IP> activate --id <target-id> --yes
  python3 tools/cdp_probe.py --host <TV_IP> close --id <target-id> --yes
  python3 tools/cdp_probe.py --host <TV_IP> navigate --id <target-id> --url <url> --yes

`open` uses the browser's HTTP discovery endpoint. Some builds reject `/json/new`
with HTTP 500; use `navigate` to drive the existing target over WebSocket instead.
This tool does not evaluate JavaScript and does not start a shell. The TV's debug
port is a local debug surface; do not expose it to the internet.
"""

from __future__ import annotations

import argparse
import base64
import json
import sys
import time
from pathlib import Path
from urllib.parse import quote, urlparse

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


def select_target(targets, target_id: str):
    matches = [target for target in targets if target.get("id") == target_id]
    if not matches:
        raise ValueError(f"target not found: {target_id}")
    if len(matches) > 1:
        raise ValueError(f"target id is ambiguous: {target_id}")
    return matches[0]


def get_target(host: str, port: int, target_id: str):
    return select_target(get_json(host, port, "/json/list"), target_id)


def validate_ws_url(url: str) -> str:
    parsed = urlparse(url)
    if parsed.scheme != "ws" or not parsed.path.startswith("/devtools/"):
        raise ValueError("target websocket URL must be a ws://.../devtools/... URL")
    return url


def open_target(ws_url: str):
    try:
        from websockets.sync.client import connect
    except ImportError as exc:
        raise RuntimeError(
            "navigate/screenshot require the 'websockets' package; "
            "install it with: python3 -m pip install -r requirements.txt"
        ) from exc
    return connect(ws_url, open_timeout=5, close_timeout=2)


def cdp_send(ws, request_id: int, method: str, params=None, timeout: float = 5.0):
    ws.send(json.dumps({"id": request_id, "method": method, "params": params or {}}))
    while True:
        message = json.loads(ws.recv(timeout=timeout))
        if message.get("id") == request_id:
            return message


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


def cmd_navigate(args) -> int:
    if not args.yes:
        print("refusing to change TV state without --yes", file=sys.stderr)
        return 1
    if urlparse(args.url).scheme == "javascript":
        raise ValueError("javascript: URLs are not allowed")
    target = get_target(args.host, args.port, args.id)
    ws_url = validate_ws_url(target.get("webSocketDebuggerUrl") or "")
    with open_target(ws_url) as ws:
        enabled = cdp_send(ws, 1, "Page.enable")
        if "error" in enabled:
            print(json.dumps(enabled, indent=2, sort_keys=True))
            return 1
        response = cdp_send(ws, 2, "Page.navigate", {"url": args.url})
        print(json.dumps(response, indent=2, sort_keys=True))
        if "error" in response:
            return 1
        if args.wait > 0:
            deadline = time.monotonic() + args.wait
            while True:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    break
                try:
                    message = json.loads(ws.recv(timeout=remaining))
                except TimeoutError:
                    break
                if message.get("method") == "Page.loadEventFired":
                    print(json.dumps(message, indent=2, sort_keys=True))
                    break
    return 0


def cmd_screenshot(args) -> int:
    target = get_target(args.host, args.port, args.id)
    ws_url = validate_ws_url(target.get("webSocketDebuggerUrl") or "")
    with open_target(ws_url) as ws:
        response = cdp_send(ws, 1, "Page.captureScreenshot", {"format": "png"})
        if "error" in response:
            print(json.dumps(response, indent=2, sort_keys=True))
            return 1
        data = base64.b64decode(response["result"]["data"])
        output = Path(args.output)
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_bytes(data)
        print(
            json.dumps(
                {"path": str(output.resolve()), "bytes": len(data)},
                indent=2,
                sort_keys=True,
            )
        )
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

    nav = sub.add_parser("navigate", help="navigate an existing target over WebSocket")
    nav.add_argument("--id", required=True)
    nav.add_argument("--url", required=True)
    nav.add_argument(
        "--wait",
        type=float,
        default=3.0,
        help="seconds to wait for Page.loadEventFired (default: 3)",
    )
    nav.add_argument("--yes", action="store_true")
    nav.set_defaults(func=cmd_navigate)

    shot = sub.add_parser("screenshot", help="capture the target viewport to a PNG")
    shot.add_argument("--id", required=True)
    shot.add_argument("--output", required=True)
    shot.set_defaults(func=cmd_screenshot)

    args = parser.parse_args()
    try:
        return args.func(args)
    except (requests.RequestException, ValueError, RuntimeError, OSError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
