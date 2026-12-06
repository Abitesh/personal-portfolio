"""Private candidate acquisition and local-only GLB quality review, not scene integration."""
import argparse
import hashlib
import json
import mimetypes
from pathlib import Path
import re
import struct
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, unquote
from urllib.request import Request, build_opener, HTTPRedirectHandler
import webbrowser

ROOT = Path(__file__).resolve().parents[2]
PRIVATE = ROOT / "private-assets/raw-3d-models/sakura-dori-2024/mesh-candidates"
LIMIT = 24 * 1024**2
TOTAL = 80 * 1024**2
DECODE_LIMIT = 128 * 1024**2
TEVY = "https://tevy.dev"
ASSETS = (
    ("sakura", "Cherry blossom tree", "cherry-blossom-tree", 1, 0),
    ("sakura-medium", "Cherry blossom tree (LOD1)", "cherry-blossom-tree", 1, 1),
    ("supercar", "Mid-engine supercar", "supercar", 2, 0),
    ("supercar-medium", "Mid-engine supercar (LOD1)", "supercar", 2, 1),
)
TAXI_URL = "https://3d-api.freegameui.net/files/models/tokyo-taxi-sedan-kit/5a1736689e4a/glb.glb?dl=1"
TAXI_PAGE = "https://3d.freegameui.net/en/models/tokyo-taxi-sedan-kit"
ALLOWED_HOSTS = {"tevy.dev", "3d-api.freegameui.net"}

def checked_url(url):
    u = urlsplit(url)
    if u.scheme != "https" or u.netloc not in ALLOWED_HOSTS or u.fragment:
        raise ValueError("Unexpected download URL: " + url)
    return url

class SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        checked_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def fetch(url, limit):
    req = Request(checked_url(url), headers={"User-Agent":"TheWorldWithin-private-asset-review/1.0"})
    with build_opener(SafeRedirect()).open(req, timeout=45) as res:
        checked_url(res.geturl())
        data = res.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Download exceeds byte budget")
    return data

def select(meta, slug, version, lod):
    if meta.get("slug") != slug or meta.get("license") != "CC0-1.0":
        raise ValueError("Unexpected metadata identity/license: " + slug)
    records = [v for v in meta.get("versions", []) if v.get("version") == version]
    if not records and meta.get("version") == version:
        records = [meta]
    if len(records) != 1:
        raise ValueError("Pinned version unavailable: " + slug)
    path = f"/models/{slug}/v{version}/lod{lod}.glb"
    files = [f for f in records[0].get("files", []) if f.get("path") == path and f.get("lod") == lod]
    if len(files) != 1:
        raise ValueError("Pinned GLB missing: " + path)
    entry = files[0]
    if not isinstance(entry.get("bytes"), int) or not 0 < entry["bytes"] <= LIMIT:
        raise ValueError("Invalid asset size")
    if not re.fullmatch(r"[0-9a-f]{64}", str(entry.get("sha256", ""))):
        raise ValueError("Missing SHA256")
    return {"url": TEVY + path, "bytes": entry["bytes"], "expected_sha256": entry["sha256"]}

def inspect_glb(data, animated=False, *, max_bytes=LIMIT):
    if len(data) < 20 or len(data) > max_bytes:
        raise ValueError("Invalid GLB size")
    magic, ver, length = struct.unpack_from("<4sII", data)
    if magic != b"glTF" or ver != 2 or length != len(data):
        raise ValueError("Invalid GLB header")
    offset = 12
    chunks = []
    while offset < length:
        if offset + 8 > length:
            raise ValueError("Truncated chunk")
        n, typ = struct.unpack_from("<I4s", data, offset)
        offset += 8
        if n % 4 or offset + n > length:
            raise ValueError("Invalid chunk length")
        chunks.append((typ, data[offset:offset+n]))
        offset += n
    if [x[0] for x in chunks] != [b"JSON", b"BIN\x00"]:
        raise ValueError("Expected self-contained JSON and BIN chunks")
    doc = json.loads(chunks[0][1].decode("utf-8"))
    if doc.get("asset",{}).get("version") != "2.0" or not doc.get("meshes"):
        raise ValueError("Not a glTF 2 mesh")
    for key in ("buffers", "images"):
        if any("uri" in item for item in doc.get(key, [])):
            raise ValueError("External or embedded URI not permitted")
    buffers = doc.get("buffers", [])
    views = doc.get("bufferViews", [])
    ext = "EXT_meshopt_compression"
    required = doc.get("extensionsRequired", [])
    def integer(value, minimum=0):
        return type(value) is int and value >= minimum
    if not buffers or any(not integer(buf.get("byteLength"), 1) for buf in buffers):
        raise ValueError("Invalid binary buffer declarations")
    physical = buffers[0]["byteLength"]
    if not physical <= len(chunks[1][1]) <= physical + 3:
        raise ValueError("Binary buffer length mismatch")
    if sum(buf["byteLength"] for buf in buffers) > DECODE_LIMIT:
        raise ValueError("Decoded buffer budget exceeded")
    # Only buffer zero is backed by the GLB BIN chunk. Extra URI-less
    # buffers may be explicit meshopt fallback placeholders, never sources.
    for buf in buffers[1:]:
        if ext not in required or buf.get("extensions", {}).get(ext, {}).get("fallback") is not True:
            raise ValueError("Unexpected additional binary buffer")
    decoded = 0
    for view in views:
        index = view.get("buffer")
        start = view.get("byteOffset", 0)
        size = view.get("byteLength")
        if not integer(index) or index >= len(buffers) or not integer(start) or not integer(size, 1):
            raise ValueError("Invalid buffer view")
        if start + size > buffers[index]["byteLength"]:
            raise ValueError("Buffer view outside declared buffer")
        compressed = view.get("extensions", {}).get(ext)
        if index != 0 and compressed is None:
            raise ValueError("Uncompressed view of fallback buffer")
        if compressed is not None:
            offset = compressed.get("byteOffset", 0)
            length = compressed.get("byteLength")
            count = compressed.get("count")
            stride = compressed.get("byteStride")
            if (type(compressed.get("buffer")) is not int or compressed["buffer"] != 0
                or not integer(offset) or not integer(length, 1)
                or offset + length > physical or not integer(count, 1)
                or not integer(stride, 1) or stride > 256 or count * stride != size
                or compressed.get("mode") not in ("ATTRIBUTES", "TRIANGLES", "INDICES")):
                raise ValueError("Invalid compressed buffer view")
            decoded += size
            if decoded > DECODE_LIMIT:
                raise ValueError("Decoded view budget exceeded")
    for image in doc.get("images", []):
        index = image.get("bufferView")
        if not integer(index) or index >= len(views) or views[index]["buffer"] != 0 or ext in views[index].get("extensions", {}):
            raise ValueError("Image must use a physical binary buffer view")
    clips = [str(a.get("name","")) for a in doc.get("animations",[])]
    if animated and (not doc.get("skins") or not any("walk" in a.lower() for a in clips)):
        raise ValueError("Walker lacks expected rig or walk clip")
    return {"meshes": len(doc["meshes"]), "materials": len(doc.get("materials",[])),
            "images": len(doc.get("images",[])), "animations": clips,
            "extensions_required": doc.get("extensionsRequired",[]),
            "sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data)}

def catalog():
    metadata = {}
    rows = []
    for key, title, slug, version, lod in ASSETS:
        if slug not in metadata:
            metadata[slug] = json.loads(fetch(f"{TEVY}/models/{slug}.json", 1024**2))
        rows.append({"id":key,"title":title,"source":f"{TEVY}/models/{slug}",
                     "license":"CC0-1.0", **select(metadata[slug],slug,version,lod)})
    rows.append({"id":"taxi","title":"Tokyo taxi sedan","source":TAXI_PAGE,"license":"CC0-1.0",
                 "url":TAXI_URL,"bytes":None,"expected_sha256":None})
    if sum(row["bytes"] or LIMIT for row in rows) > TOTAL:
        raise ValueError("Catalog exceeds total download budget")
    return rows

def acquire(rows):
    if PRIVATE.resolve() != PRIVATE:
        raise ValueError("Unsafe candidate directory")
    PRIVATE.mkdir(parents=True, exist_ok=True)
    report = []
    total = 0
    for row in rows:
        dest = PRIVATE / (row["id"] + ".glb")
        if dest.is_symlink():
            raise ValueError("Unsafe cached asset")
        if dest.exists():
            if not dest.is_file() or dest.stat().st_size > LIMIT:
                raise ValueError("Unsafe or oversized cached asset")
            data = dest.read_bytes()
        else:
            data = fetch(row["url"], min(LIMIT, TOTAL-total))
        try:
            info = inspect_glb(data)
        except (ValueError, TypeError, KeyError, AttributeError, struct.error) as exc:
            raise ValueError(f'{row["id"]}: {exc}') from exc
        if row["bytes"] is not None and info["bytes"] != row["bytes"]:
            raise ValueError("Catalog byte mismatch: " + row["id"])
        if row["expected_sha256"] and info["sha256"] != row["expected_sha256"]:
            raise ValueError("Catalog SHA256 mismatch: " + row["id"])
        total += len(data)
        if total > TOTAL:
            raise ValueError("Total byte budget exceeded")
        if not dest.exists():
            with dest.open("xb") as f:
                f.write(data)
        report.append({**row, **info, "file": dest.name})
    manifest = PRIVATE / "manifest.json"
    if manifest.is_symlink():
        raise ValueError("Unsafe manifest")
    manifest.write_text(json.dumps({"review_only":True,"assets":report},indent=2)+"\n")
    print("Private candidates validated:", len(report), "files;", total, "bytes")
    print("No website or approved camera changes.")

def review_file(path):
    """Return only explicit review resources; never expose the repository root."""
    route = unquote(urlsplit(path).path)
    if route == "/":
        return ROOT / "tools/city/mesh_candidate_viewer.html"
    if route == "/manifest.json":
        p = PRIVATE / "manifest.json"
        return p if p.resolve() == p else None
    names = {a[0]+".glb" for a in ASSETS} | {"taxi.glb"}
    if route.startswith("/assets/") and route[8:] in names:
        p = PRIVATE / route[8:]
        return p if p.resolve() == p else None
    if route.startswith("/three/"):
        rel = route[7:]
        if not (rel.startswith("build/") or rel.startswith("examples/jsm/")):
            return None
        base = (ROOT / "web/node_modules/three").resolve()
        p = (base / rel).resolve()
        if p.is_relative_to(base) and p.suffix in {".js",".wasm",".mjs"}:
            return p
    return None

def serve():
    if not (PRIVATE/"manifest.json").is_file():
        raise ValueError("Run --download first")
    if not (ROOT/"web/node_modules/three/build/three.module.js").is_file():
        raise ValueError("Existing web npm dependencies are required")
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            p = review_file(self.path)
            if p is None or not p.is_file():
                self.send_error(404)
                return
            mime = {".glb":"model/gltf-binary",".wasm":"application/wasm",".js":"text/javascript",".mjs":"text/javascript"}.get(p.suffix,mimetypes.guess_type(p.name)[0] or "application/octet-stream")
            data = p.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(data)
    with ThreadingHTTPServer(("127.0.0.1",0), Handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print("Private asset review:", url, "\nPress Ctrl+C to stop.",flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    modes = ap.add_mutually_exclusive_group()
    modes.add_argument("--download",action="store_true")
    modes.add_argument("--preview",action="store_true")
    args = ap.parse_args()
    if args.preview:
        serve()
        return
    rows = catalog()
    print(json.dumps(rows,indent=2))
    if args.download:
        acquire(rows)

if __name__ == "__main__":
    try:
        main()
    except (OSError,ValueError,KeyError,TypeError) as exc:
        raise SystemExit("Candidate preparation stopped: "+str(exc))
