#!/usr/bin/env python3
"""Minimal root-shell client for the Titan TV (BusyBox telnetd on :2323).

The TV's telnetd negotiates IAC and echoes input. This client answers the
negotiation and wraps commands with a marker so callers get clean output.
"""

from __future__ import annotations

import os
import re
import secrets
import socket
import time

IAC, DONT, DO, WONT, WILL, SB, SE = 255, 254, 253, 252, 251, 250, 240


class TVShellError(RuntimeError):
    pass


def strip_iac(data: bytes) -> bytes:
    out = bytearray()
    i = 0
    while i < len(data):
        if data[i] == IAC:
            if i + 1 < len(data) and data[i + 1] in (DO, DONT, WILL, WONT):
                i += 3
                continue
            if i + 1 < len(data) and data[i + 1] == SB:
                j = data.find(bytes([IAC, SE]), i + 2)
                i = (j + 2) if j != -1 else len(data)
                continue
            if i + 1 < len(data) and data[i + 1] == IAC:
                out.append(IAC)
                i += 2
                continue
            i += 2
            continue
        out.append(data[i])
        i += 1
    return bytes(out)


def answer_iac(data: bytes) -> bytes:
    out = bytearray()
    i = 0
    while i + 2 < len(data):
        if data[i] == IAC and data[i + 1] in (DO, WILL):
            opt = data[i + 2]
            out += bytes([IAC, WONT if data[i + 1] == DO else DONT, opt])
            i += 3
        else:
            i += 1
    return bytes(out)


def make_marker() -> str:
    return "__TVSHELL_" + secrets.token_hex(8) + "__"


def split_marker(text: str, marker: str) -> tuple[str, int] | None:
    """Return (output, exit_code) if the marker line is present."""
    pattern = re.compile(r"^" + re.escape(marker) + r" (-?\d+)\s*$", re.MULTILINE)
    matches = list(pattern.finditer(text))
    if not matches:
        return None
    last = matches[-1]
    code = int(last.group(1))
    output = text[: last.start()] + text[last.end() :]
    return output, code


class TVShell:
    def __init__(self, host: str, port: int = 2323, connect_timeout: float = 5.0):
        self.host = host
        self.port = port
        self.connect_timeout = connect_timeout

    def run(self, command: str, timeout: float = 60.0) -> str:
        try:
            sock = socket.create_connection(
                (self.host, self.port), timeout=self.connect_timeout
            )
        except OSError as exc:
            raise TVShellError(f"connect failed: {exc}") from exc
        self.last_exit_code: int | None = None
        try:
            sock.settimeout(0.5)
            banner = b""
            deadline = time.time() + 1.5
            while time.time() < deadline:
                try:
                    chunk = sock.recv(4096)
                except socket.timeout:
                    break
                if not chunk:
                    break
                banner += chunk
            reply = answer_iac(banner)
            if reply:
                sock.sendall(reply)
            marker = make_marker()
            payload = (
                command
                + "\r\nprintf '\\n%s %s\\n' "
                + marker
                + ' "$?"\r\n'
            )
            sock.sendall(payload.encode("utf-8", "replace"))
            out = bytearray()
            deadline = time.time() + timeout
            needle = marker.encode()
            while time.time() < deadline:
                try:
                    chunk = sock.recv(65536)
                except socket.timeout:
                    continue
                if not chunk:
                    break
                out += chunk
                if needle in out and re.search(
                    rb"^" + re.escape(needle) + rb" -?\d+\s*$", out, re.MULTILINE
                ):
                    break
            clean = strip_iac(bytes(out)).decode("utf-8", "replace")
            parsed = split_marker(clean, marker)
            if parsed is not None:
                output, code = parsed
                self.last_exit_code = code
                return output
            raise TVShellError(
                f"command timed out or shell closed after {timeout}s: "
                f"{command.splitlines()[0][:80]!r}\n{clean[-2000:]}"
            )
        finally:
            try:
                sock.close()
            except OSError:
                pass

    def run_ok(self, command: str, timeout: float = 60.0) -> str:
        out = self.run(command, timeout=timeout)
        if self.last_exit_code not in (0, None):
            raise TVShellError(f"command exited {self.last_exit_code}:\n{out}")
        return out


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("command", nargs="+")
    parser.add_argument(
        "--host",
        default=os.environ.get("FREETITAN_TV_HOST"),
        required=False,
    )
    parser.add_argument("--port", type=int, default=2323)
    parser.add_argument("--timeout", type=float, default=60.0)
    args = parser.parse_args()
    if not args.host:
        parser.error("--host or FREETITAN_TV_HOST is required")
    shell = TVShell(args.host, args.port)
    print(shell.run(" ".join(args.command), timeout=args.timeout))
