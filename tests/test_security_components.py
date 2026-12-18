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
