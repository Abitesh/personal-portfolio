import json
import math
import struct
import unittest
from convert_review import convert, parse_obj, triangulate


class TestReviewConversion(unittest.TestCase):
    def test_concave_roof_preserves_area(self):
        points=[(0,2,0),(4,2,0),(4,2,4),(2,2,2),(0,2,4)]
        for order in (points,points[::-1]):
            tris,n=triangulate(order)
            self.assertEqual(len(tris),3)
            self.assertAlmostEqual(abs(n[1]),1)
            self.assertAlmostEqual(sum(abs((order[b][0]-order[a][0])*(order[c][2]-order[a][2])-(order[b][2]-order[a][2])*(order[c][0]-order[a][0]))/2 for a,b,c in tris),12)

    def test_collinear_and_bad_faces(self):
        tris,_=triangulate([(0,0,0),(1,0,0),(2,0,0),(2,0,2),(0,0,2)])
        self.assertEqual(len(tris),2)
        for points in ([(0,0,0),(1,0,0),(2,0,0)],[(0,0,0),(1,0,0),(1,1,1),(0,0,1)]):
            with self.assertRaises(ValueError): triangulate(points)
        for data in (b'v nan 0 0\nf 1 2 3',b'v 0 0 0\nf 1 2 3',b'mtllib unknown.mtl'):
            with self.assertRaises(ValueError): parse_obj(data)

    def test_glb_structure_and_metric_bounds(self):
        data=b'v -4 2 0\nv 4 2 0\nv 4 2 5\nv -4 2 5\nf 1 2 3 4\n'
        glb,report=convert(data)
        self.assertEqual(glb,convert(data)[0])
        self.assertEqual(report['triangles'],2)
        self.assertEqual(report['bounds_min_m'],[-4,2,0])
        self.assertEqual(report['bounds_max_m'],[4,2,5])
        self.assertEqual(struct.unpack_from('<4sII',glb),(b'glTF',2,len(glb)))
        size,kind=struct.unpack_from('<I4s',glb,12);self.assertEqual(kind,b'JSON')
        meta=json.loads(glb[20:20+size]);bsize,kind=struct.unpack_from('<I4s',glb,20+size);self.assertEqual(kind,b'BIN\0'); self.assertEqual(bsize,meta['buffers'][0]['byteLength']);self.assertEqual(len(glb),28+size+bsize)
        self.assertEqual(meta['accessors'][2]['count'],6)
        for view in meta['bufferViews']:
            self.assertEqual(view['byteOffset']%4,0)
            self.assertLessEqual(view['byteOffset']+view['byteLength'],bsize)
        self.assertTrue(meta['extras']['reviewOnly'])

if __name__=='__main__': unittest.main()
