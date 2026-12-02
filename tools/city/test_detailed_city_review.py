import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from detailed_city_review import validate_meshes, scene_data, MODEL_IDS
from test_mesh_candidates import glb

class TestDetailedCity(unittest.TestCase):
    def test_model_set_integrity_and_symlink(self):
        body=glb({"asset":{"version":"2.0"},"meshes":[{"primitives":[]}],"buffers":[{"byteLength":12}]})
        sha=hashlib.sha256(body).hexdigest()
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp).resolve()
            rows=[{"id":k,"file":k+".glb","license":"CC0-1.0","sha256":sha,"bytes":len(body)} for k in sorted(MODEL_IDS)]
            for row in rows:(p/row["file"]).write_bytes(body)
            manifest=p/"manifest.json"
            manifest.write_text(json.dumps({"review_only":True,"assets":rows}))
            with patch("detailed_city_review.PINNED",{k:sha for k in MODEL_IDS-{"taxi"}}):
                self.assertEqual(len(validate_meshes(p)),5)
                rows[0]["sha256"]="0"*64
                manifest.write_text(json.dumps({"review_only":True,"assets":rows}))
                with self.assertRaises(ValueError):validate_meshes(p)
                rows[0]["sha256"]=sha
                manifest.write_text(json.dumps({"review_only":True,"assets":rows}))
                f=p/"taxi.glb";f.unlink();f.symlink_to(p/"sakura.glb")
                with self.assertRaises(ValueError):validate_meshes(p)

    def test_scene_data_preserves_approved_payload(self):
        data={"keys":[{"at":i} for i in range(16)],"trees":[[0,0,0]]*15,"cars":[{}]*6,"walk":[[0,0,0],[1,0,0]]}
        with patch("detailed_city_review.prepare",return_value=("const D="+json.dumps(data)+";",{"camera_keys":data["keys"]})):
            self.assertEqual(scene_data(b"",b"",b"",""),data)
        with patch("detailed_city_review.prepare",return_value=("const D="+json.dumps(data)+";",{"camera_keys":[]})):
            with self.assertRaises(ValueError):scene_data(b"",b"",b"","")

if __name__=="__main__":unittest.main()
