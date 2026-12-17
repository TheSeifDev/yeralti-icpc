#!/usr/bin/env python3
"""Run low-noise provider connectivity checks; output never includes API keys."""
import json
from external_apis import check_all

if __name__ == "__main__":
    print(json.dumps(check_all(), ensure_ascii=False))
