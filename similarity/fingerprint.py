#!/usr/bin/env python3
"""Normalize source, fingerprint token k-grams, and compare them using Jaccard."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from typing import Any

# Remove comments before strings so comment markers inside quoted strings survive.
_COMMENT_OR_STRING = re.compile(
    r'("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|//[^\n]*|/\*[\s\S]*?\*/|#[^\n]*)'
)
_TOKEN = re.compile(
    r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|[A-Za-z_$][\w$]*|'
    r'\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|==|!=|<=|>=|->|::|&&|\|\||\S',
    re.UNICODE,
)
_BOILERPLATE = re.compile(
    r'^\s*(?:#\s*include\s*[<"].*[>"]|import\s+[^;]+;?|using\s+namespace\s+std\s*;?)\s*$',
    re.MULTILINE,
)


def normalize(source: str) -> list[str]:
    """Strip comments and common includes, canonicalize identifiers/literals."""
    source = _BOILERPLATE.sub(" ", source)

    def strip_comment(match: re.Match[str]) -> str:
        text = match.group(0)
        if text.startswith(("//", "/*", "#")):
            return " " if text.startswith("/*") else "\n"
        return text

    source = _COMMENT_OR_STRING.sub(strip_comment, source)
    tokens = _TOKEN.findall(source)
    names: dict[str, str] = {}
    result: list[str] = []
    for token in tokens:
        if token.startswith(("\"", "'")):
            result.append("STR")
        elif re.fullmatch(r"\d+(?:\.\d+)?(?:[eE][+-]?\d+)?", token):
            result.append("NUM")
        elif re.fullmatch(r"[A-Za-z_$][\w$]*", token):
            # Preserve language keywords/built-ins; rename ordinary identifiers by first appearance.
            if token in _KEYWORDS:
                result.append(token)
            else:
                if token not in names:
                    names[token] = f"ID{len(names)}"
                result.append(names[token])
        else:
            result.append(token)
    return result


_KEYWORDS = set((
    "if else for while do switch case default break continue return void int long short float double "
    "char bool auto const static unsigned signed size_t string vector map set pair struct class public "
    "private protected new delete try catch throw true false null nullptr void main def pass import from "
    "as lambda print input range len str list dict set tuple and or not in is None True False async await "
    "function let var const export default return console log typeof instanceof"
).split())


def gram_hashes(tokens: list[str], k: int = 5) -> set[str]:
    if k < 1:
        raise ValueError("k must be >= 1")
    if len(tokens) < k:
        return set()
    return {
        hashlib.blake2b("\x1f".join(tokens[i:i + k]).encode("utf-8"), digest_size=16).hexdigest()
        for i in range(len(tokens) - k + 1)
    }


def compare(left: str, right: str, *, k: int = 5, min_tokens: int = 20) -> dict[str, Any]:
    a_tokens, b_tokens = normalize(left), normalize(right)
    eligible = len(a_tokens) >= min_tokens and len(b_tokens) >= min_tokens
    a, b = gram_hashes(a_tokens, k), gram_hashes(b_tokens, k)
    union = a | b
    score = (len(a & b) / len(union)) if eligible and union else (1.0 if eligible else 0.0)
    return {
        "eligible": eligible,
        "reason": None if eligible else f"both submissions require at least {min_tokens} normalized tokens",
        "similarity": round(score, 6) if eligible else None,
        "metric": "jaccard_blake2b_kgram",
        "k": k,
        "min_tokens": min_tokens,
        "token_counts": {"left": len(a_tokens), "right": len(b_tokens)},
        "fingerprint_counts": {"left": len(a), "right": len(b)},
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("left", help="first source file")
    parser.add_argument("right", help="second source file")
    parser.add_argument("--k", type=int, default=5)
    parser.add_argument("--min-tokens", type=int, default=20)
    args = parser.parse_args()
    if args.k < 1 or args.min_tokens < 1:
        parser.error("--k and --min-tokens must be positive")
    try:
        with open(args.left, encoding="utf-8", errors="replace") as f:
            left = f.read()
        with open(args.right, encoding="utf-8", errors="replace") as f:
            right = f.read()
        print(json.dumps(compare(left, right, k=args.k, min_tokens=args.min_tokens), ensure_ascii=False))
    except OSError as exc:
        print(json.dumps({"error": str(exc)}), file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
