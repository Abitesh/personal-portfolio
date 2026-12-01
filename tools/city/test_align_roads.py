import unittest
from align_roads import road_tiles, read_road_plan, plan_svg, GML, TRAN


def fixture(crs='6697', dim=3, points='35.455 139.632 0 35.455 139.633 0 35.456 139.633 0 35.456 139.632 0 35.455 139.632 0'):
    return f'''<root xmlns:gml="{GML[1:-1]}" xmlns:tran="{TRAN[1:-1]}"><gml:boundedBy><gml:Envelope srsName="http://www.opengis.net/def/crs/EPSG/0/{crs}" srsDimension="{dim}"/></gml:boundedBy><tran:Road><gml:name>さくら通り</gml:name><tran:lod1MultiSurface><gml:MultiSurface><gml:surfaceMember><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>{points}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></gml:surfaceMember></gml:MultiSurface></tran:lod1MultiSurface></tran:Road></root>'''.encode()


class TestRoadAlignment(unittest.TestCase):
    def test_pinned_catalog(self):
        tile={'code':'53391540','url':'https://assets.cms.plateau.reearth.io/assets/test/udx/tran/53391540_tran_6697_op.gml','fileSize':None}
        row={'cityCode':'14100','year':2024,'files':{'tran':[tile]}}
        self.assertEqual(road_tiles({'cities':[row]}),[tile])
        with self.assertRaises(ValueError):road_tiles({'cities':[{**row,'year':2025}]})
        with self.assertRaises(ValueError):road_tiles({'cities':[{**row,'files':{'tran':[{**tile,'url':'https://example.com/udx/tran/test.gml'}]}}]})
    def test_plan_projection_and_svg(self):
        roads,stats=read_road_plan(fixture());self.assertEqual(stats['polygons'],1);self.assertEqual(stats['named_features'],['さくら通り'])
        self.assertAlmostEqual(roads[0][0][0][0],-45.34,delta=1);self.assertAlmostEqual(roads[0][0][0][1],111.32,delta=.01)
        svg=plan_svg([(0,0,0),(1,0,0),(1,0,1)],[[0,1,2]],roads)
        self.assertIn('Pink: LOD1 road surfaces',svg);self.assertIn('clip-path',svg)
    def test_2d_and_invalid_crs(self):
        roads,_=read_road_plan(fixture('6668',2,'35.455 139.632 35.455 139.633 35.456 139.633 35.455 139.632'));self.assertEqual(len(roads),1)
        with self.assertRaises(ValueError):read_road_plan(fixture('4326'))
        with self.assertRaises(ValueError):read_road_plan(b'<!DOCTYPE root>'+fixture())
    def test_outside_crop(self):
        roads,stats=read_road_plan(fixture(points='35.44 139.62 0 35.44 139.621 0 35.441 139.621 0 35.44 139.62 0'));self.assertEqual(roads,[]);self.assertEqual(stats['outside_crop'],1)

if __name__=='__main__':unittest.main()
