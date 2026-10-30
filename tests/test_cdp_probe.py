#!/usr/bin/env python3
import unittest

from tools.cdp_probe import endpoint, validate_host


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


if __name__ == "__main__":
    unittest.main()
