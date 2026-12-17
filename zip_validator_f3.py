import io
import os
import zipfile
from typing import Dict, Any, List

MAX_ZIP_BYTES = 10 * 1024 * 1024
MAX_EXTRACTED_BYTES = 25 * 1024 * 1024
MAX_FILES = 100
REFERENCE_CANDIDATES = (
    "solution.cpp",
    "solution.py",
    "solution.c",
    "solution.java",
    "main.cpp",
    "main.py",
    "main.c",
    "main.java",
)


def _is_unsafe_member_name(name: str) -> bool:
    if not name or name.startswith("/") or name.startswith("\\"):
        return True
    norm = os.path.normpath(name.replace("\\", "/"))
    parts = [p for p in norm.split("/") if p and p != "."]
    if not parts or any(p == ".." for p in parts):
        return True
    return False


def _is_symlink_info(info: zipfile.ZipInfo) -> bool:
    unix_mode = (info.external_attr >> 16) & 0o170000
    return unix_mode == 0o120000


def validate_zip_and_reference(zip_bytes: bytes, dest_dir: str) -> Dict[str, Any]:
    if not isinstance(zip_bytes, (bytes, bytearray)) or len(zip_bytes) == 0:
        return {"ok": False, "error": "Empty or invalid ZIP payload", "code": "EMPTY_ZIP"}

    if len(zip_bytes) > MAX_ZIP_BYTES:
        return {"ok": False, "error": "ZIP file exceeds size limit", "code": "ZIP_TOO_LARGE"}

    try:
        zf = zipfile.ZipFile(io.BytesIO(zip_bytes), mode="r")
    except zipfile.BadZipFile:
        return {"ok": False, "error": "Corrupted or invalid ZIP archive", "code": "BAD_ZIP"}

    with zf:
        infos = zf.infolist()
        if not infos:
            return {"ok": False, "error": "ZIP archive has no entries", "code": "EMPTY_ARCHIVE"}

        file_infos = [i for i in infos if not i.is_dir()]
        if len(file_infos) > MAX_FILES:
            return {"ok": False, "error": "Too many files inside ZIP", "code": "TOO_MANY_FILES"}

        total_uncompressed = 0
        extracted_files: List[str] = []
        reference_found: str | None = None

        os.makedirs(dest_dir, exist_ok=True)
        abs_dest = os.path.abspath(dest_dir)

        for info in infos:
            if _is_unsafe_member_name(info.filename):
                return {"ok": False, "error": f"Unsafe path in ZIP: {info.filename}", "code": "ZIP_SLIP"}

            if _is_symlink_info(info):
                return {"ok": False, "error": f"Symlink not allowed in ZIP: {info.filename}", "code": "SYMLINK_FORBIDDEN"}

            if info.is_dir():
                continue

            total_uncompressed += info.file_size
            if info.file_size > MAX_ZIP_BYTES or total_uncompressed > MAX_EXTRACTED_BYTES:
                return {"ok": False, "error": "Extracted size exceeds safety limits", "code": "ZIP_BOMB"}

        for info in file_infos:
            base = os.path.basename(info.filename).lower()
            if base in REFERENCE_CANDIDATES:
                content = zf.read(info.filename)
                if content.strip():
                    reference_found = info.filename
                    break

        if not reference_found:
            return {
                "ok": False,
                "error": "Missing or empty reference solution (e.g. solution.cpp / solution.py)",
                "code": "MISSING_REFERENCE_SOLUTION",
            }

        for info in file_infos:
            target_path = os.path.abspath(os.path.join(abs_dest, info.filename))
            if os.path.commonpath([abs_dest, target_path]) != abs_dest:
                return {"ok": False, "error": "Path traversal detected during extraction", "code": "ZIP_SLIP"}
            os.makedirs(os.path.dirname(target_path), exist_ok=True)
            data = zf.read(info.filename)
            with open(target_path, "wb") as out:
                out.write(data)
            extracted_files.append(info.filename)

        return {
            "ok": True,
            "extracted_dir": abs_dest,
            "files": extracted_files,
            "reference_solution": reference_found,
        }
