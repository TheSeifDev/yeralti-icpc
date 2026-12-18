import os
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from similarity.fingerprint import compare, normalize, gram_hashes
from apis.external_apis import check_all


class FingerprintTests(unittest.TestCase):
    def test_comments_names_and_literals_normalize(self):
        left = 'int solve(int x) { // note\n return x + 42; }'
        right = 'int solve(int value) { /* other */ return value + 9; }'
        self.assertEqual(normalize(left), normalize(right))

    def test_short_submissions_ineligible(self):
        result = compare("int x;", "int y;", min_tokens=8)
        self.assertFalse(result["eligible"])
        self.assertIsNone(result["similarity"])

    def test_equal_sources_have_full_similarity(self):
        source = "int main(){ int x=1; x=x+2; return x; }"
        result = compare(source, source, k=3, min_tokens=1)
        self.assertTrue(result["eligible"])
        self.assertEqual(result["similarity"], 1.0)

    def test_k_must_be_positive(self):
        with self.assertRaises(ValueError):
            gram_hashes(["a"], 0)


class ApiSafetyTests(unittest.TestCase):
    def test_missing_keys_fail_closed_without_network(self):
        old_a = os.environ.pop("ABLITERATOR_API_KEY", None)
        old_s = os.environ.pop("SERPAPI_API_KEY", None)
        try:
            results = check_all()
            self.assertEqual([x["reason"] for x in results], ["missing_key", "missing_key"])
            self.assertNotIn("super-secret-test-value", str(results))
        finally:
            if old_a is not None:
                os.environ["ABLITERATOR_API_KEY"] = old_a
            if old_s is not None:
                os.environ["SERPAPI_API_KEY"] = old_s


if __name__ == "__main__":
    unittest.main()


class F4SecurityControlsTests(unittest.TestCase):
    def test_csv_injection_sanitization(self):
        from security_f4 import build_safe_csv, sanitize_csv_cell

        self.assertEqual(sanitize_csv_cell("=cmd|'/C calc'!A0"), "'=cmd|'/C calc'!A0")
        self.assertEqual(sanitize_csv_cell("+1+1"), "'+1+1")
        self.assertEqual(sanitize_csv_cell("-2+3"), "'-2+3")
        self.assertEqual(sanitize_csv_cell("@SUM(A1:A2)"), "'@SUM(A1:A2)")
        self.assertEqual(sanitize_csv_cell("team_alpha"), "team_alpha")

        csv_out = build_safe_csv(["team", "formula"], [["=1+1", "ok"]])
        self.assertIn("'=1+1,ok", csv_out)

    def test_hmac_signature_and_id_only_payload(self):
        from security_f4 import (
            build_signed_n8n_request,
            extract_id_only_payload,
            verify_webhook_signature,
        )

        cleaned = extract_id_only_payload({
            "chat_id": "chat-42",
            "submission_id": "sub-99",
            "last_reply": "secret code or exploit payload",
        })
        self.assertEqual(cleaned, {"chat_id": "chat-42", "submission_id": "sub-99"})
        self.assertNotIn("last_reply", cleaned)

        body_str, headers = build_signed_n8n_request(cleaned, secret="super-secret-hmac-key")
        ok, _ = verify_webhook_signature(
            body_str.encode("utf-8"),
            "super-secret-hmac-key",
            headers["X-Yeralti-Timestamp"],
            headers["X-Yeralti-Signature"],
        )
        self.assertTrue(ok)

        bad_ok, _ = verify_webhook_signature(
            body_str.encode("utf-8"),
            "wrong-secret",
            headers["X-Yeralti-Timestamp"],
            headers["X-Yeralti-Signature"],
        )
        self.assertFalse(bad_ok)

    def test_security_headers_applied(self):
        from security_f4 import apply_security_headers
        import app as yeralti_app

        with yeralti_app.app.test_request_context("/api/status"):
            resp = yeralti_app.app.make_response(("ok", 200))
            resp = apply_security_headers(resp)
            self.assertEqual(resp.headers.get("X-Content-Type-Options"), "nosniff")
            self.assertEqual(resp.headers.get("X-Frame-Options"), "DENY")
            self.assertIn("frame-ancestors 'none'", resp.headers.get("Content-Security-Policy", ""))


class F2AndF3SecurityTests(unittest.TestCase):
    def test_verify_credentials_and_role_check(self):
        from security_f2 import verify_credentials

        admin = verify_credentials("admin", "admin123")
        self.assertIsNotNone(admin)
        self.assertEqual(admin["role"], "admin")
        self.assertIsNone(verify_credentials("admin", "wrong-password"))

    def test_zip_validator_blocks_zip_slip_and_accepts_valid_package(self):
        import io
        import tempfile
        import zipfile
        from zip_validator_f3 import validate_zip_and_reference

        evil_buf = io.BytesIO()
        with zipfile.ZipFile(evil_buf, "w") as zf:
            zf.writestr("../evil.txt", "pwn")
        with tempfile.TemporaryDirectory() as tmpdir:
            bad = validate_zip_and_reference(evil_buf.getvalue(), tmpdir)
            self.assertFalse(bad["ok"])
            self.assertEqual(bad["code"], "ZIP_SLIP")

        good_buf = io.BytesIO()
        with zipfile.ZipFile(good_buf, "w") as zf:
            zf.writestr("solution.py", "print(1 + 2)\n")
        with tempfile.TemporaryDirectory() as tmpdir:
            good = validate_zip_and_reference(good_buf.getvalue(), tmpdir)
            self.assertTrue(good["ok"])
            self.assertEqual(good["reference_solution"], "solution.py")


class F5ReadinessAndCsrfTests(unittest.TestCase):
    def test_csrf_origin_validation_and_production_flag(self):
        from security_f5 import is_safe_same_origin, validate_production_flags

        self.assertTrue(is_safe_same_origin("http://localhost:5000", None, "http://localhost:5000/api/test"))
        self.assertFalse(is_safe_same_origin("https://evil.example", None, "http://localhost:5000/api/test"))

        old_fake = os.environ.get("FAKE_SANDBOX")
        try:
            os.environ["FAKE_SANDBOX"] = "1"
            ok_prod, issues = validate_production_flags(True)
            self.assertFalse(ok_prod)
            self.assertTrue(any("FAKE_SANDBOX" in x for x in issues))
        finally:
            if old_fake is None:
                os.environ.pop("FAKE_SANDBOX", None)
            else:
                os.environ["FAKE_SANDBOX"] = old_fake
