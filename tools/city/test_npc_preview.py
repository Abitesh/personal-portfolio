import hashlib
import json
from pathlib import Path
import tempfile
import unittest

from npc_preview import NPC_IDS, npc_review_routes, verified_models
from test_mesh_candidates import glb


class TestNpcPreview(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        self.folder = self.root / "npc-runtime"
        self.folder.mkdir()
        self.body = glb({
            "asset": {"version": "2.0"}, "meshes": [{"primitives": []}],
            "buffers": [{"byteLength": 12}],
        })
        self.rows = []
        for identity in NPC_IDS:
            filename = identity + ".glb"
            (self.folder / filename).write_bytes(self.body)
            self.rows.append({
                "id": identity, "file": filename, "bytes": len(self.body),
                "sha256": hashlib.sha256(self.body).hexdigest(), "source_sha256": "a" * 64,
            })
        self.manifest()

    def manifest(self):
        (self.folder / "manifest.json").write_text(json.dumps({
            "version": 1, "review_only": True, "models": self.rows,
        }))

    def test_exactly_nine_named_routes(self):
        self.assertEqual(set(verified_models(self.folder)), {f"/npc/{identity}.glb" for identity in NPC_IDS})
        self.rows.pop()
        self.manifest()
        with self.assertRaises(ValueError):
            verified_models(self.folder)

    def test_different_bytes_and_missing_file_fail_closed(self):
        model = self.folder / self.rows[0]["file"]
        model.write_bytes(self.body[:-1])
        with self.assertRaises(ValueError):
            verified_models(self.folder)
        model.unlink()
        with self.assertRaises(ValueError):
            verified_models(self.folder)

    def test_symlink_and_unlisted_file_fail_closed(self):
        model = self.folder / self.rows[0]["file"]
        model.unlink()
        model.symlink_to(self.folder / self.rows[1]["file"])
        with self.assertRaises(ValueError):
            verified_models(self.folder)
        self.rows[0]["file"] = "../arbitrary.glb"
        self.manifest()
        with self.assertRaises(ValueError):
            verified_models(self.folder)

    def test_no_pack_leaves_empty_index(self):
        self.assertEqual(npc_review_routes(self.root), {"/npc/index.json": b'{"models": []}'})
