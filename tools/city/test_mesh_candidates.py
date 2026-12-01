import json
import struct
import unittest
from mesh_candidates import select, inspect_glb, review_file, checked_url

def glb(doc):
    j=json.dumps(doc).encode()
    j+=b" "*(-len(j)%4)
    bin_data=b"\0"*12
    chunks=struct.pack("<I4s",len(j),b"JSON")+j+struct.pack("<I4s",len(bin_data),b"BIN\0")+bin_data
    return struct.pack("<4sII",b"glTF",2,12+len(chunks))+chunks

class TestMeshCandidates(unittest.TestCase):
    def test_pinned_metadata(self):
        f={"lod":0,"path":"/models/test/v1/lod0.glb","bytes":100,"sha256":"a"*64}
        m={"slug":"test","license":"CC0-1.0","version":2,"versions":[{"version":1,"files":[f]}]}
        self.assertEqual(select(m,"test",1,0)["url"],"https://tevy.dev/models/test/v1/lod0.glb")
        with self.assertRaises(ValueError): select(m,"test",2,0)
        m["license"]="unknown"
        with self.assertRaises(ValueError): select(m,"test",1,0)
    def test_structural_glb(self):
        doc={"asset":{"version":"2.0"},"meshes":[{"primitives":[]}],"buffers":[{"byteLength":12}]}
        data=glb(doc)
        self.assertEqual(inspect_glb(data)["meshes"],1)
        with self.assertRaises(ValueError): inspect_glb(data[:-1])
        with self.assertRaises(ValueError): inspect_glb(data,True)
        doc["skins"]=[{}];doc["animations"]=[{"name":"walk"}]
        self.assertEqual(inspect_glb(glb(doc),True)["animations"],["walk"])
        doc["images"]=[{"uri":"https://example.com/image.png"}]
        with self.assertRaises(ValueError): inspect_glb(glb(doc))
    def test_meshopt_placeholder(self):
        doc={"asset":{"version":"2.0"},"meshes":[{"primitives":[]}],
             "extensionsRequired":["EXT_meshopt_compression"],
             "buffers":[{"byteLength":12},{"byteLength":24,"extensions":{"EXT_meshopt_compression":{"fallback":True}}}],
             "bufferViews":[{"buffer":1,"byteLength":24,"extensions":{"EXT_meshopt_compression":
                 {"buffer":0,"byteOffset":0,"byteLength":12,"byteStride":4,"count":6,"mode":"ATTRIBUTES"}}}]}
        self.assertEqual(inspect_glb(glb(doc))["meshes"],1)
        doc["extensionsRequired"]=[]
        with self.assertRaises(ValueError): inspect_glb(glb(doc))
        doc["extensionsRequired"]=["EXT_meshopt_compression"]
        view=doc["bufferViews"][0]
        compressed=view["extensions"].pop("EXT_meshopt_compression")
        with self.assertRaises(ValueError): inspect_glb(glb(doc))
        view["extensions"]["EXT_meshopt_compression"]=compressed
        compressed["buffer"]=1
        with self.assertRaises(ValueError): inspect_glb(glb(doc))
        compressed["buffer"]=0; compressed["byteOffset"]=4
        with self.assertRaises(ValueError): inspect_glb(glb(doc))
        compressed["byteOffset"]=0; compressed["count"]=7
        with self.assertRaises(ValueError): inspect_glb(glb(doc))
        compressed["count"]=6
        doc["images"]=[{"bufferView":0,"mimeType":"image/ktx2"}]
        with self.assertRaises(ValueError): inspect_glb(glb(doc))
        doc.pop("images")
        doc["buffers"][1]["byteLength"]=129*1024**2
        with self.assertRaises(ValueError): inspect_glb(glb(doc))

    def test_approved_candidates_only(self):
        from mesh_candidates import ASSETS
        self.assertEqual({row[0] for row in ASSETS},
                         {"sakura","sakura-medium","supercar","supercar-medium"})
        self.assertIsNone(review_file("/assets/walker.glb"))

    def test_allowlisted_routes(self):
        self.assertIsNotNone(review_file("/assets/sakura.glb"))
        self.assertIsNone(review_file("/assets/../model.obj"))
        self.assertIsNone(review_file("/three/examples/jsm/../../../../private-assets/photo.jpg"))
        self.assertIsNone(review_file("/private-assets/photo.jpg"))
        with self.assertRaises(ValueError): checked_url("https://tevy.dev.evil.invalid/model")
        with self.assertRaises(ValueError): checked_url("http://tevy.dev/model")
