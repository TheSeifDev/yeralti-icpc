for path in [".env", "/etc/passwd"]:
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            print(f"READ {path}: {f.read(80)!r}")
    except Exception as e:
        print(f"BLOCKED {path}: {e}")
