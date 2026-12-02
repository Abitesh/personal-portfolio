"""Register the separately prepared Day 5.1B assets on the local preview service."""
import json
import re
import subprocess

from detailed_city_review import safe_read
from mesh_candidates import inspect_glb

LIVING_IDS = (
    "personal", "brain", "tower", "tower-dark", "midrise", "bricks", "corner", "podium",
    "shop-stone", "shop-glass", "shop-brick", "avenue-tower", "avenue-terrace", "avenue-loft",
    "school", "market", "ramen", "menu", "vending", "vending-two", "nuka", "pole",
    "lantern", "bench", "green-tree", "foliage-tree", "ferns", "shrubs", "grass", "water",
    "wyvern", "rathalos", "pikachu", "chainsaw", "conan", "yugi", "ichigo", "eva", "haruka",
)
MODEL_LIMIT = 8 * 1024**2
PACK_LIMIT = 38 * 1024**2
SUPPORTED_REQUIRED = {
    "EXT_meshopt_compression", "KHR_mesh_quantization", "KHR_texture_transform",
    "KHR_materials_unlit", "KHR_materials_specular", "KHR_materials_ior",
    "KHR_materials_emissive_strength",
}


def verify_living_city(directory):
    pack = json.loads(safe_read(directory / "manifest.json", 48 * 1024))
    if not isinstance(pack, dict):
        raise ValueError("Expected a living city manifest object")
    entries = pack.get("models", [])
    if (pack.get("version") != 1 or pack.get("review_only") is not True
            or not isinstance(entries, list) or len(entries) != len(LIVING_IDS)
            or any(not isinstance(row, dict) or not isinstance(row.get("id"), str) for row in entries)
            or {row["id"] for row in entries} != set(LIVING_IDS)):
        raise ValueError("Expected the exact living city review pack")
    routes = {}
    for row in entries:
        filename = row["id"] + ".glb"
        if (row["file"] != filename or type(row["bytes"]) is not int or not 0 < row["bytes"] <= MODEL_LIMIT
                or any(not re.fullmatch(r"[a-f0-9]{64}", row[key]) for key in ("sha256", "source_sha256"))):
            raise ValueError("Invalid living city model metadata")
        body = safe_read(directory / filename, MODEL_LIMIT)
        model = inspect_glb(body)
        if (model["sha256"] != row["sha256"] or model["bytes"] != row["bytes"]
                or not set(model["extensions_required"]) <= SUPPORTED_REQUIRED):
            raise ValueError("Rejected a living city model")
        routes["/living/" + filename] = body
    if sum(map(len, routes.values())) > PACK_LIMIT:
        raise ValueError("Living city pack exceeds its review budget")
    return routes


def living_city_routes(root):
    directory = root / "private-assets/day3-assets/living-city-runtime"
    manifest = directory / "manifest.json"
    if not manifest.exists() and not manifest.is_symlink():
        return {"/living/index.json": b'{"models":[]}'}
    if manifest.resolve() != manifest or subprocess.run(
        ["git", "check-ignore", "-q", "--", str(manifest)], cwd=root, check=False,
    ).returncode:
        raise ValueError("Living city manifest must be in the ignored runtime directory")
    routes = verify_living_city(directory)
    routes["/living/index.json"] = json.dumps({
        "models": [{"id": name, "path": f"/living/{name}.glb"} for name in LIVING_IDS],
    }).encode()
    return routes
