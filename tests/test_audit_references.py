"""Offline regression coverage for the optional reference report."""
import unittest

from tools.audit_references import Links, approved, classify


class ReferenceTests(unittest.TestCase):
    def test_failures_and_review_cases_are_distinct(self):
        self.assertEqual(classify(404, "Error"), "missing")
        self.assertEqual(classify(410, "Gone"), "missing")
        self.assertEqual(classify(200, "Release Retirement Notice"), "retired")
        self.assertEqual(classify(429, ""), "throttled")
        self.assertEqual(classify(503, ""), "temporary")
        self.assertEqual(classify(403, ""), "access-check")
        self.assertEqual(classify(200, "Page not found"), "title-review")
        self.assertEqual(classify(200, "IEEE SA - IEEE SA - The IEEE Standards Association"), "title-review")
        self.assertEqual(classify(200, "Configuration guide"), "ok")

    def test_scope_and_allowlist(self):
        html = Links()
        html.feed('<nav><a href="https://www.cisco.com/">home</a></nav>'
                  '<main><a href="https://www.rfc-editor.org/rfc/rfc5424#section-6">RFC</a></main>')
        self.assertEqual(html.links, {"https://www.rfc-editor.org/rfc/rfc5424"})
        self.assertTrue(approved(next(iter(html.links))))
        for url in ("http://www.cisco.com/", "https://www.cisco.com@example.test/",
                    "https://www.cisco.com.example.test/", "https://127.0.0.1/", "https://www.cisco.com:8443/"):
            self.assertFalse(approved(url))
