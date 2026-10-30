#!/usr/bin/env python3
import unittest

from tools.cdp_probe import endpoint, select_target, validate_host, validate_ws_url


class TestCdpProbe(unittest.TestCase):
    def test_validate_host(self):
        self.assertEqual(validate_host("192.0.2.10"), "192.0.2.10")
        self.assertEqual(validate_host("tv.local"), "tv.local")
        with self.assertRaises(ValueError):
            validate_host("http://192.0.2.10/")
        with self.assertRaises(ValueError):
            validate_host("192.0.2.10:7788")

    def test_endpoint(self):
        self.assertEqual(
            endpoint("192.0.2.10", 7788, "/json/list"),
            "http://192.0.2.10:7788/json/list",
        )

    def test_select_target(self):
        targets = [
            {"id": "a", "type": "page"},
            {"id": "b", "type": "page"},
        ]
        self.assertEqual(select_target(targets, "b")["id"], "b")
        with self.assertRaises(ValueError):
            select_target(targets, "missing")
        with self.assertRaises(ValueError):
            select_target([{"id": "a"}, {"id": "a"}], "a")

    def test_validate_ws_url(self):
        self.assertEqual(
            validate_ws_url("ws://192.0.2.10:7788/devtools/page/abc"),
            "ws://192.0.2.10:7788/devtools/page/abc",
        )
        for url in (
            "http://192.0.2.10:7788/json/list",
            "ws://192.0.2.10:7788/json/list",
            "wss://192.0.2.10:7788/devtools/page/abc",
        ):
            with self.assertRaises(ValueError):
                validate_ws_url(url)


if __name__ == "__main__":
    unittest.main()
