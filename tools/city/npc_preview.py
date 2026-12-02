"""Verify the nine private character derivatives before registering loopback routes."""
import json
import re
import subprocess

from detailed_city_review import safe_read
from mesh_candidates import inspect_glb

NPC_IDS = (
    "naruto", "gojo", "goku", "all-might", "sailor-moon",
    "doraemon", "totoro", "jotaro", "ryuk",
)
MODEL_LIMIT = 8 * 1024**2
TOTAL_LIMIT = 18 * 1024**2
ALLOWED_REQUIRED = {
    "EXT_meshopt_compression", "KHR_mesh_quantization", "KHR_materials_unlit",
    "KHR_materials_specular", "KHR_materials_ior",
}


def verified_models(directory):
    document = json.loads(safe_read(directory / "manifest.json", 32 * 1024))
    entries = document.get("models", [])
    if (document.get("version") != 1 or document.get("review_only") is not True
            or len(entries) != len(NPC_IDS) or {entry["id"] for entry in entries} != set(NPC_IDS)):
        raise ValueError("Expected all nine private review NPCs exactly once")
    routes = {}
    for entry in entries:
        identity = entry["id"]
        filename = identity + ".glb"
        size = entry["bytes"]
        if (entry["file"] != filename or type(size) is not int or not 0 < size <= MODEL_LIMIT
                or not re.fullmatch(r"[0-9a-f]{64}", entry["sha256"])
                or not re.fullmatch(r"[0-9a-f]{64}", entry["source_sha256"])):
            raise ValueError(f"Invalid NPC metadata for {identity}")
        body = safe_read(directory / filename, MODEL_LIMIT)
        info = inspect_glb(body)
        if (info["sha256"] != entry["sha256"] or info["bytes"] != size
                or not set(info["extensions_required"]) <= ALLOWED_REQUIRED):
            raise ValueError(f"NPC integrity or compatibility check failed for {identity}")
        routes[f"/npc/{filename}"] = body
    if sum(map(len, routes.values())) > TOTAL_LIMIT:
        raise ValueError("Private NPC pack exceeds the review budget")
    return routes


def npc_review_routes(root):
    directory = root / "private-assets/day3-assets/npc-runtime"
    manifest = directory / "manifest.json"
    models = {}
    if manifest.exists() or manifest.is_symlink():
        if (manifest.resolve() != manifest or subprocess.run(
                ["git", "check-ignore", "-q", "--", str(manifest)], cwd=root).returncode):
            raise ValueError("Unsafe private NPC review manifest")
        models = verified_models(directory)
    entries = [{"id": identity, "path": f"/npc/{identity}.glb"} for identity in NPC_IDS] if models else []
    return {"/npc/index.json": json.dumps({"models": entries}).encode(), **models}
