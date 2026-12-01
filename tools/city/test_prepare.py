import tempfile
import unittest
from pathlib import Path
from prepare import read_polygons, select_tiles, write_obj

GML = b'''<core:CityModel xmlns:core="http://www.opengis.net/citygml/2.0" xmlns:gml="http://www.opengis.net/gml" xmlns:bldg="http://www.opengis.net/citygml/building/2.0"><gml:boundedBy><gml:Envelope srsName="http://www.opengis.net/def/crs/EPSG/0/6697" srsDimension="3"/></gml:boundedBy><core:cityObjectMember><bldg:Building><bldg:lod1Solid><gml:Solid><gml:exterior><gml:CompositeSurface><gml:surfaceMember><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>35.456 139.6325 0 35.456 139.6326 0 35.456 139.6326 10 35.456 139.6325 0</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></gml:surfaceMember></gml:CompositeSurface></gml:exterior></gml:Solid></bldg:lod1Solid></bldg:Building></core:cityObjectMember></core:CityModel>'''
class TestPreparation(unittest.TestCase):
    def test_catalog_pins_year_and_host(self):
        row={'cityCode':'14100','year':2024,'files':{'bldg':[{'code':'53394512','maxLod':2,'url':'https://assets.cms.plateau.reearth.io/assets/fixture.gml','fileSize':100}]}}
        self.assertEqual(len(select_tiles(row)),1)
        with self.assertRaises(ValueError):select_tiles({**row,'year':2025})
        row['files']['bldg'][0]['url']='https://example.com/fixture.gml'
        with self.assertRaises(ValueError):select_tiles(row)
    def test_catalog_server_envelope(self):
        tile={'code':'53391540','maxLod':2,'url':'https://assets.cms.plateau.reearth.io/assets/fixture.gml','fileSize':100}
        row={'cityCode':'14100','year':2024,'files':{'bldg':[tile]}}
        envelope={'cities':[{**row,'year':2025}, {**row,'cityCode':'14101'}, row], 'featureTypes':{'bldg':{'name':'Buildings'}}}
        self.assertEqual(select_tiles(envelope), select_tiles(row))
        self.assertEqual(select_tiles([row]), select_tiles(row))
    def test_empty_or_unknown_catalog_is_diagnostic(self):
        for payload in ({'cities':[]}, {'cities':None}, {'cities':[{'cityCode':'14100','year':2025,'files':{'bldg':[]}}]}):
            with self.assertRaisesRegex(ValueError, 'city/year pairs'):
                select_tiles(payload)
        for payload in ({'error':'example'}, {'cities':{}}, {'cities':[None]}):
            with self.assertRaisesRegex(ValueError, 'catalog'):
                select_tiles(payload)
    def test_geometry_and_obj(self):
        p,s=read_polygons(GML);self.assertEqual(s['buildings'],1);self.assertEqual(len(p[0]),3);self.assertAlmostEqual(p[0][0][0],0);self.assertEqual(p[0][2][1],10)
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/'model.obj';write_obj(out,p);self.assertIn('f 1 2 3',out.read_text())
            with self.assertRaises(FileExistsError):write_obj(out,p)
    def test_reject_unsupported_crs_and_entities(self):
        for invalid in [GML.replace(b'6697',b'4326'),b'<!DOCTYPE x>'+GML]:
            with self.assertRaises(ValueError):read_polygons(invalid)
    def test_outside_crop(self):
        p,_=read_polygons(GML.replace(b'35.456',b'35.49'));self.assertFalse(p)
if __name__=='__main__':unittest.main()
