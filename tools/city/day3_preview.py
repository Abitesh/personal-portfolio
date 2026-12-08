"""Serve validated Day 3 assets to the opt-in local Next.js review only."""
from __future__ import annotations

import json
import mimetypes
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from detailed_city_review import ROOT, prepare_routes, safe_read
from npc_preview import npc_review_routes
from living_city_preview import living_city_routes
from miniature_preview import miniature_routes
from developer_environment import developer_routes
from about_preview import about_routes

HOST = "127.0.0.1:3310"
ORIGINS = {"http://127.0.0.1:3000", "http://127.0.0.1:3100", "http://127.0.0.1:3200"}
DECODERS = {
    "basis": ("basis_transcoder.js", "basis_transcoder.wasm"),
    "draco/gltf": ("draco_decoder.js", "draco_decoder.wasm", "draco_wasm_wrapper.js"),
}


def review_routes():
    validated = prepare_routes()
    routes = {path: body for path, body in validated.items()
              if path.startswith(("/assets/", "/materials/"))}
    scene = json.loads(validated["/scene.json"])
    # The city renderer needs geometry and anchors; the private plan is for the standalone viewer.
    keys = ("keys", "walk", "ground", "bounds", "vertices", "normals", "trees", "people",
            "roadTriangles", "cars", "sidewalks", "grass", "water", "walkStart", "walkEnd",
            "materialURLs")
    routes["/scene.json"] = json.dumps({key: scene[key] for key in keys},
                                      separators=(",", ":")).encode()
    base = ROOT / "web/node_modules/three/examples/jsm/libs"
    for folder, names in DECODERS.items():
        for name in names:
            routes[f"/decoders/{folder}/{name}"] = safe_read(base / folder / name, 4 * 1024**2)
    try:
        routes.update(npc_review_routes(ROOT))
    except (OSError, ValueError, KeyError, TypeError):
        print("Private NPC pack rejected. The city preview can continue with its legacy background.", file=sys.stderr)
        routes["/npc/index.json"] = b'{"models":[]}'
    try:
        routes.update(living_city_routes(ROOT))
    except (OSError, ValueError, KeyError, TypeError):
        print("Living city review pack rejected. Using the Day 5.1 city.", file=sys.stderr)
        routes["/living/index.json"] = b'{"models":[]}'
    try:
        routes.update(miniature_routes(ROOT))
    except (OSError, ValueError, KeyError, TypeError):
        print("Private miniature pack rejected. Using the original hub figures.", file=sys.stderr)
        routes["/miniatures/index.json"] = b'{"models":[]}'
    try:
        routes.update(developer_routes(ROOT))
    except (OSError, ValueError, KeyError, TypeError):
        print("Private Developer environment unavailable. Using the HTML-first project exhibition.", file=sys.stderr)
    try:
        routes.update(about_routes(ROOT))
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        print("Private About media unavailable. Retaining labeled memory placeholders.", file=sys.stderr)
    return routes


def handler_for(routes):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            origin = self.headers.get("Origin")
            body = routes.get(self.path)
            if self.headers.get("Host") != HOST or origin not in ORIGINS or body is None:
                self.send_error(404)
                return
            suffix = Path(self.path).suffix
            mime = {
                ".js": "text/javascript",
                ".wasm": "application/wasm",
                ".glb": "model/gltf-binary",
                ".hdr": "application/octet-stream",
            }.get(suffix, mimetypes.guess_type(self.path)[0] or "application/octet-stream")
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)

    return Handler


def main():
    routes = review_routes()
    with ThreadingHTTPServer(("127.0.0.1", 3310), handler_for(routes)) as server:
        print(f"Day 3 asset preview ready at http://{HOST}. "
              f"{len(routes)} validated resources. Stop with Ctrl+C.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError) as exc:
        raise SystemExit(f"Day 3 asset preview stopped: {exc}")
