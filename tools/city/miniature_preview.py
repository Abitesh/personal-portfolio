"""Private, exact-name miniature runtime pack; never expose intake originals."""
import json
import re
import struct
import subprocess

from detailed_city_review import safe_read
from mesh_candidates import inspect_glb

SOURCES = {
    "editor-spiderman-seated": "editor/black_suited_spider_man.glb",
    "editor-workstation": "editor/editing_table_design.glb",
    "editor-chair": "editor/leather_lounge_chair_lowpoly.glb",
    "designer-midoriya": "designer/midoriya_rigged_hatchxr.glb",
    "developer-mech": "developer/pelter_-_artillery_mech.glb",
    "developer-robot": "developer/kawaii__cute_flying_robot.glb",
    "volleyball-oikawa-posed": "volleyball/toru_oikawa_haikyuu.glb",
}
MODEL_LIMIT = 36 * 1024**2  # Original lounge chair is 32.9 MB; no decimation for this review.
PACK_LIMIT = 96 * 1024**2
SUPPORTED_REQUIRED = {"KHR_materials_unlit", "KHR_materials_specular", "KHR_materials_ior",
                      "KHR_materials_emissive_strength", "KHR_texture_transform"}
EMPTY = b'{"models":[]}'


def verify_miniatures(directory):
    pack = json.loads(safe_read(directory / "manifest.json", 64 * 1024))
    if not isinstance(pack, dict) or pack.get("version") != 1 or pack.get("review_only") is not True:
        raise ValueError("Invalid miniature manifest")
    rows = pack.get("models")
    if (not isinstance(rows, list) or len(rows) != len(SOURCES)
            or any(not isinstance(row, dict) or not isinstance(row.get("id"), str) for row in rows)
            or {row["id"] for row in rows} != set(SOURCES)):
        raise ValueError("Expected exactly seven miniature models")
    total = 0
    for row in rows:
        ident = row["id"]
        if (row.get("file") != ident + ".glb" or row.get("source") != SOURCES[ident]
                or type(row.get("bytes")) is not int or not 0 < row["bytes"] <= MODEL_LIMIT
                or any(not isinstance(row.get(key), str) or not re.fullmatch(r"[a-f0-9]{64}", row[key])
                       for key in ("sha256", "source_sha256"))):
            raise ValueError("Invalid miniature metadata: " + ident)
        total += row["bytes"]
    if total > PACK_LIMIT:
        raise ValueError("Miniature pack exceeds its local review budget")
    routes = {}
    for row in rows:
        body = safe_read(directory / row["file"], MODEL_LIMIT)
        try:
            info = inspect_glb(body, max_bytes=MODEL_LIMIT)
        except (AttributeError, KeyError, TypeError, struct.error) as exc:
            raise ValueError("Malformed miniature GLB") from exc
        if (info["bytes"] != row["bytes"] or info["sha256"] != row["sha256"]
                or not set(info["extensions_required"]) <= SUPPORTED_REQUIRED):
            raise ValueError("Rejected miniature: " + row["id"])
        routes["/miniatures/" + row["file"]] = body
    return routes


def miniature_routes(root):
    directory = root / "private-assets/day3-assets/miniature-runtime"
    manifest = directory / "manifest.json"
    if not manifest.exists() and not manifest.is_symlink():
        return {"/miniatures/index.json": EMPTY}
    if directory.resolve() != directory:
        raise ValueError("Unsafe miniature directory")
    # An ignored manifest alone is not enough: reject tracked or symlinked runtime files too.
    for name in ("manifest.json", *(ident + ".glb" for ident in SOURCES)):
        path = directory / name
        if path.resolve() != path or subprocess.run(
            ["git", "check-ignore", "-q", "--", str(path)], cwd=root, check=False,
        ).returncode:
            raise ValueError("Miniature assets must remain in the ignored private runtime directory")
    routes = verify_miniatures(directory)
    routes["/miniatures/index.json"] = json.dumps({"models": [
        {"id": ident, "path": f"/miniatures/{ident}.glb"} for ident in SOURCES
    ]}, separators=(",", ":")).encode()
    return routes
