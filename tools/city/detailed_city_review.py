"""Local-only Three.js review of the approved city and five validated mesh candidates."""
from __future__ import annotations
import hashlib
import json
import mimetypes
import subprocess
import webbrowser
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

from mesh_candidates import inspect_glb, review_file, LIMIT, TOTAL, PRIVATE
from material_assets import material_payload, cache_dir
from vegetation_assets import vegetation_dir
from review_city_opening import prepare

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
MODEL_IDS = {"sakura", "sakura-medium", "supercar", "supercar-medium", "taxi"}
# Pinned catalog values from owner-validated 05C1 acquisition. Taxi is manifest-hashed.
PINNED = {
    "sakura": "47ca17561d08a92bb61777dcd524657ef94b85be1d0a29980c2dceeae1815482",
    "sakura-medium": "02bffd00e029da46e51c26ba92bff3d97046ea4a02419a9fc68130335e006225",
    "supercar": "60b2270427220e045af1fa8368b9107021c473178045eb8fa2395698b4e183ab",
    "supercar-medium": "7c43eb11cbd921c9c23b6767c0b0d94f7084dff76680479bec94c7cb0bde5dd9",
}

def safe_read(path, limit):
    if path.resolve() != path or not path.is_file() or path.stat().st_size > limit:
        raise ValueError("Missing, unsafe or oversized input: " + path.name)
    return path.read_bytes()

def validate_meshes(directory):
    manifest = json.loads(safe_read(directory/"manifest.json", 1024**2))
    rows = manifest["assets"]
    if manifest.get("review_only") is not True or len(rows) != 5 or {r["id"] for r in rows} != MODEL_IDS:
        raise ValueError("Expected exactly five approved review models")
    blobs = {}
    for row in rows:
        key = row["id"]
        if row["file"] != key+".glb" or row["license"] != "CC0-1.0":
            raise ValueError("Unexpected asset metadata: "+key)
        body = safe_read(directory/row["file"], LIMIT)
        info = inspect_glb(body)
        if row["sha256"] != info["sha256"] or row["bytes"] != len(body) or (
            key in PINNED and info["sha256"] != PINNED[key]
        ):
            raise ValueError("Model integrity mismatch: "+key)
        blobs["/assets/"+row["file"]] = body
    if sum(map(len, blobs.values())) > TOTAL:
        raise ValueError("Model budget exceeded")
    return blobs

def scene_data(model, plan, report, template):
    html, meta = prepare(model, plan, report, template)
    marker = "const D="
    if html.count(marker) != 1:
        raise ValueError("Approved scene template changed")
    data, _ = json.JSONDecoder().raw_decode(html.split(marker,1)[1])
    if len(data["keys"]) != 16 or len(data["trees"]) != 15 or len(data["cars"]) != 6 or data["keys"] != meta["camera_keys"]:
        raise ValueError("Approved scene differs")
    return data

def prepare_routes():
    if subprocess.check_output(["git","ls-files","-z","--","private-assets/"],cwd=ROOT):
        raise ValueError("Private assets tracked")
    base = cache_dir(ROOT)
    veg = vegetation_dir(ROOT)
    cache = base.parent
    if PRIVATE.parent != cache or PRIVATE.resolve() != PRIVATE or subprocess.run(
        ["git","check-ignore","-q",str(PRIVATE/"manifest.json")],cwd=ROOT).returncode:
        raise ValueError("Unsafe candidate cache")
    routes = validate_meshes(PRIVATE)
    data = scene_data(safe_read(cache/"model.obj",16*1024**2),
                      safe_read(cache/"road-alignment/road-alignment.svg",8*1024**2),
                      safe_read(cache/"road-alignment/road-alignment.json",2*1024**2),
                      (HERE/"environment_review.html").read_text())
    # Reuse existing validation of every texture, including original HDR decode.
    material_payload(base)
    material_payload(veg,("bark","grass"),include_sky=False)
    texture_routes = {}
    for folder in (base,veg):
        for row in json.loads(safe_read(folder/"manifest.json",1024**2))["files"]:
            name = row["name"]
            blob = safe_read(folder/name,12*1024**2)
            if hashlib.sha256(blob).hexdigest()!=row["sha256"]:
                raise ValueError("Material changed: "+name)
            texture_routes[name.rsplit(".",1)[0]] = "/materials/"+name
            routes["/materials/"+name] = blob
    data["materialURLs"] = texture_routes
    routes["/scene.json"] = json.dumps(data,separators=(",",":")).encode()
    routes["/"] = (HERE/"detailed_city_viewer.html").read_bytes()
    routes["/detailed_city.js"] = (HERE/"detailed_city.js").read_bytes()
    return routes

def serve():
    routes = prepare_routes()
    if not (ROOT/"web/node_modules/three/build/three.module.js").is_file():
        raise ValueError("Existing npm dependencies required")
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            # Exact allowlist; no arbitrary access to project/private directory.
            path = urlsplit(self.path).path
            body = routes.get(path)
            if body is None and path.startswith("/three/"):
                file = review_file(path)
                if file is not None and file.is_file():
                    body = file.read_bytes()
            if body is None:
                self.send_error(404); return
            mime = "text/html; charset=utf-8" if path=="/" else {
                ".js":"text/javascript", ".mjs":"text/javascript", ".wasm":"application/wasm",
                ".glb":"model/gltf-binary", ".hdr":"application/octet-stream",
                ".json":"application/json"
            }.get(Path(path).suffix,mimetypes.guess_type(path)[0] or "application/octet-stream")
            self.send_response(200)
            self.send_header("Content-Type",mime)
            self.send_header("Content-Length",str(len(body)))
            self.send_header("Cache-Control","no-store")
            self.send_header("X-Content-Type-Options","nosniff")
            self.end_headers()
            self.wfile.write(body)
    with ThreadingHTTPServer(("127.0.0.1",0),Handler) as server:
        url=f"http://127.0.0.1:{server.server_port}/"
        print("Private detailed city:",url,"\nPress Ctrl+C to stop.",flush=True)
        webbrowser.open(url)
        try: server.serve_forever()
        except KeyboardInterrupt: pass

if __name__=="__main__":
    try: serve()
    except (OSError,ValueError,KeyError,TypeError) as exc:
        raise SystemExit("Detailed city review stopped: "+str(exc))
