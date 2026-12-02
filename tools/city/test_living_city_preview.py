import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from living_city_preview import LIVING_IDS, living_city_routes, verify_living_city
from test_mesh_candidates import glb


class TestLivingCityPreview(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        self.folder = self.root / "private-assets/day3-assets/living-city-runtime"
        self.folder.mkdir(parents=True)
        self.body = glb({
            "asset": {"version": "2.0"}, "meshes": [{"primitives": []}],
            "buffers": [{"byteLength": 12}],
        })
        self.rows = [{
            "id": name, "file": name + ".glb", "bytes": len(self.body),
            "sha256": hashlib.sha256(self.body).hexdigest(), "source_sha256": "a" * 64,
        } for name in LIVING_IDS]
        for row in self.rows:
            (self.folder / row["file"]).write_bytes(self.body)
        self.manifest()

    def manifest(self):
        (self.folder / "manifest.json").write_text(json.dumps({
            "version": 1, "review_only": True, "models": self.rows,
        }))

    def test_only_exact_complete_allowlist(self):
        (self.folder / "extra.glb").write_bytes(self.body)
        self.assertEqual(set(verify_living_city(self.folder)), {f"/living/{name}.glb" for name in LIVING_IDS})
        self.rows[-1] = self.rows[0]
        self.manifest()
        with self.assertRaises(ValueError):
            verify_living_city(self.folder)

    def test_manifest_requires_an_object(self):
        (self.folder / "manifest.json").write_text("[]")
        with self.assertRaises(ValueError):
            verify_living_city(self.folder)

    def test_checksum_symlink_and_budget(self):
        file = self.folder / self.rows[0]["file"]
        self.rows[0]["sha256"] = "b" * 64
        self.manifest()
        with self.assertRaises(ValueError):
            verify_living_city(self.folder)
        self.rows[0]["sha256"] = hashlib.sha256(self.body).hexdigest()
        self.manifest()
        with patch("living_city_preview.PACK_LIMIT", len(self.body)):
            with self.assertRaises(ValueError):
                verify_living_city(self.folder)
        file.unlink()
        file.symlink_to(self.folder / self.rows[1]["file"])
        with self.assertRaises(ValueError):
            verify_living_city(self.folder)

    def test_missing_pack_selects_the_legacy_city(self):
        (self.folder / "manifest.json").unlink()
        self.assertEqual(living_city_routes(self.root), {"/living/index.json": b'{"models":[]}'})
