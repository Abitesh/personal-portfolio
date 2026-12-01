import json
import tempfile
import unittest
from unittest.mock import patch
from pathlib import Path
from material_assets import acquire, API, material_payload
from review_city_opening import adapt_template
from material_review import enhance
from vegetation_assets import VEGETATION
from vegetation_review import vegetation_enhance
import test_material_assets


class TestVegetationReview(unittest.TestCase):
    def test_live_shape_six_file_plan(self):
        catalog=json.dumps(test_material_assets.TestMaterialAssets.texture_catalog()).encode()
        with tempfile.TemporaryDirectory() as temp:
            dest=Path(temp)/'vegetation'
            with patch('material_assets.fetch',return_value=catalog) as fetch, patch('builtins.print') as output:
                acquire(dest,assets=VEGETATION)
            self.assertEqual([c.args[0] for c in fetch.call_args_list],[API+x for x in VEGETATION.values()])
            rows=json.loads(output.call_args.args[0]);self.assertEqual(len(rows),6)
            self.assertEqual({x['name'] for x in rows},{f'{k}-{r}.jpg' for k in VEGETATION for r in ('base','normal','rough')})
            self.assertFalse(dest.exists())

    def test_cache_set_and_integrity(self):
        import hashlib
        with tempfile.TemporaryDirectory() as temp:
            p=Path(temp).resolve();rows=[]  # macOS /var may alias /private/var.
            for kind in VEGETATION:
                for role in ('base','normal','rough'):
                    name=f'{kind}-{role}.jpg';data=b'\xff\xd8\xff'+name.encode();(p/name).write_bytes(data)
                    rows.append({'name':name,'sha256':hashlib.sha256(data).hexdigest()})
            (p/'manifest.json').write_text(json.dumps({'files':rows}))
            self.assertEqual(len(material_payload(p,('bark','grass'),False)),6)
            with self.assertRaises(ValueError): material_payload(p)
            (p/'bark-base.jpg').write_bytes(b'wrong')
            with self.assertRaises(ValueError): material_payload(p,('bark','grass'),False)

    def test_material_cache_rejects_symlinks(self):
        with tempfile.TemporaryDirectory() as temp:
            p=Path(temp).resolve()
            cache=p/'cache';cache.mkdir()
            manifest=cache/'manifest.json'
            external=p/'external.json';external.write_text(json.dumps({'files':[]}))
            manifest.symlink_to(external)
            with self.assertRaisesRegex(ValueError,'Unsafe manifest'):
                material_payload(cache,('bark','grass'),False)
            manifest.unlink()
            manifest.write_text(json.dumps({'files':[{'name':'bark-base.jpg'}]}))
            target=p/'external.jpg';target.write_bytes(b'\xff\xd8\xff')
            (cache/'bark-base.jpg').symlink_to(target)
            with self.assertRaisesRegex(ValueError,'Unsafe material file'):
                material_payload(cache,('bark','grass'),False)

    def test_preserves_camera_and_ambient_controls(self):
        raw=adapt_template(Path(__file__).with_name('environment_review.html').read_text())
        maps={'sky-hdri':{}, **{f'{k}-{r}':'fixture' for k in ('asphalt','pavement','bark','grass') for r in ('base','normal','rough')}}
        original=enhance(raw,maps);result=vegetation_enhance(raw,maps)
        def section(text,a,b):return text[text.index(a):text.index(b)]
        self.assertEqual(section(original,'function frame(t){','const svg='),section(result,'function frame(t){','const svg='))
        self.assertEqual(section(original,'function tick(now)','</script>'),section(result,'function tick(now)','</script>'))
        self.assertIn('const D=/*__REVIEW_DATA__*/;',result)
        self.assertIn('min="-150" max="580" value="-150"',result)
        self.assertIn('quad(water,...D.water)',result)
        self.assertIn('for(let t=0;t<D.trees.length;t++)',result)
        self.assertIn('waterColor(view,sun)',result)
        self.assertNotIn('ellipsoid(flower[i%3]',result)
        with self.assertRaises(ValueError): vegetation_enhance(raw,{})
