import unittest
from unittest.mock import patch
import json
import tempfile
from material_assets import select, decode_hdr, allowed, acquire, API, ASSETS
from material_review import enhance
from review_city_opening import adapt_template
from pathlib import Path

class TestMaterialAssets(unittest.TestCase):
    @staticmethod
    def texture_catalog():
        def row(name):
            return {'1k': {'jpg': {'url': f'https://dl.polyhaven.org/{name}.jpg', 'size': 5}}}
        # Names and extra unrelated maps observed in the owner's live response.
        return {name: row(name) for name in ('Diffuse', 'nor_dx', 'nor_gl', 'blend',
                    'gltf', 'rough_ao', 'arm', 'AO', 'Displacement', 'Rough', 'mtlx')}

    def test_catalog_exact_maps_and_host(self):
        for kind in ('asphalt', 'pavement'):
            rows = select(kind, self.texture_catalog())
            self.assertEqual([r['name'] for r in rows],
                             [f'{kind}-base.jpg', f'{kind}-normal.jpg', f'{kind}-rough.jpg'])
            self.assertEqual([r['url'].rsplit('/', 1)[-1] for r in rows],
                             ['Diffuse.jpg', 'nor_gl.jpg', 'Rough.jpg'])
        sky={'hdri':{'1k':{'hdr':{'url':'https://dl.polyhaven.org/test.hdr'}}}}
        self.assertEqual(select('sky',sky)[0]['name'],'sky-hdri.hdr')
        with self.assertRaises(ValueError): allowed('https://dl.polyhaven.org.evil.example/test.jpg')

    def test_catalog_legacy_aliases_and_canonical_precedence(self):
        data = self.texture_catalog()
        legacy = {'diff': data['Diffuse'], 'nor_gl': data['nor_gl'], 'rough': data['Rough']}
        self.assertEqual(len(select('asphalt', legacy)), 3)
        data.update(diff=data['AO'], rough=data['arm'])
        self.assertTrue(select('asphalt', data)[0]['url'].endswith('/Diffuse.jpg'))
        self.assertTrue(select('asphalt', data)[2]['url'].endswith('/Rough.jpg'))

    def test_catalog_rejects_wrong_normal_or_packed_roughness(self):
        for missing in ('Diffuse', 'nor_gl', 'Rough'):
            data = self.texture_catalog()
            del data[missing]
            with self.assertRaisesRegex(ValueError, 'Missing asphalt/'):
                select('asphalt', data)

    def test_catalog_full_seven_file_plan_no_writes(self):
        sky = {'hdri': {'1k': {'hdr': {'url': 'https://dl.polyhaven.org/test.hdr'}}}}
        payloads = {API + asset: json.dumps(sky if kind == 'sky' else self.texture_catalog()).encode()
                    for kind, asset in ASSETS.items()}
        with tempfile.TemporaryDirectory() as temp:
            target = Path(temp) / 'materials'
            with patch('material_assets.fetch', side_effect=lambda url, limit: payloads[url]) as fetch, \
                    patch('builtins.print') as output:
                acquire(target)
            self.assertEqual(fetch.call_count, 3)
            self.assertEqual(len(json.loads(output.call_args.args[0])), 7)
            self.assertFalse(target.exists())
    def test_hdr_rle_and_truncation(self):
        header=b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 8\n'
        data=header+bytes([2,2,0,8,136,100,136,150,136,200,136,129]);w,h,p=decode_hdr(data)
        self.assertEqual((w,h,p),(8,1,bytes([100,150,200,129])*8))
        with self.assertRaises(ValueError): decode_hdr(data[:-1])
    def test_material_layer_preserves_camera_code(self):
        h=adapt_template(Path(__file__).with_name('environment_review.html').read_text())
        x=enhance(h,{})
        self.assertIn('min="-150" max="580" value="-150"',x)
        self.assertIn('const D=/*__REVIEW_DATA__*/;',x)
        self.assertIn('Powered by',x)
        self.assertIn('materialsReady',x)
        with self.assertRaises(ValueError): enhance(x,{})
