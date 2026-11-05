#!/usr/bin/env python3
"""Minimal root-shell client for the Titan TV (BusyBox telnetd on :2323).

The TV's telnetd negotiates IAC and echoes input. This client answers the
negotiation and wraps commands with a marker so callers get clean output.
"""

from __future__ import annotations

import socket
import time

IAC, DONT, DO, WONT, WILL, SB, SE = 255, 254, 253, 252, 251, 250, 240
END_MARKER = "__TVSHELL_END__"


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
            payload = command + "\r\necho " + END_MARKER + "\r\n"
            sock.sendall(payload.encode("utf-8", "replace"))
            out = bytearray()
            deadline = time.time() + timeout
            marker = END_MARKER.encode()
            while time.time() < deadline:
                try:
                    chunk = sock.recv(65536)
                except socket.timeout:
                    continue
                if not chunk:
                    break
                out += chunk
                if marker in out:
                    break
            clean = strip_iac(bytes(out)).decode("utf-8", "replace")
            if END_MARKER in clean:
                return clean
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
        if "COMMAND_FAILED" in out:
            raise TVShellError(out)
        return out


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("command", nargs="+")
    parser.add_argument("--host", default="192.168.0.49")
    parser.add_argument("--port", type=int, default=2323)
    parser.add_argument("--timeout", type=float, default=60.0)
    args = parser.parse_args()
    shell = TVShell(args.host, args.port)
    print(shell.run(" ".join(args.command), timeout=args.timeout))
