from __future__ import annotations
import hashlib
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from developer_environment import IDS, INTERIOR_IDS, INTERIOR_REL, REL, SPATIAL_REL, developer_routes

class PrivateEnvironmentTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name)
        subprocess.run(['git','init','-q',str(self.root)],check=True)
        (self.root/'.gitignore').write_text('private-assets/\n')
        self.pack=self.root/REL;self.pack.mkdir(parents=True)
        self.body=b'RIFF\x08\x00\x00\x00WEBPtest'
        entries={}
        for id in IDS:
            name=id+'.webp';(self.pack/name).write_bytes(self.body);entries[id]={'filename':name,'bytes':len(self.body),'sha256':hashlib.sha256(self.body).hexdigest()}
        self.data={'version':1,'correctedStonesConfirmed':True,'canvas':[1600,900],**{k:[.1,.1,.5,.5] for k in ('gate','house','gardenCharacter','interiorCharacter')},'assets':entries};self.save()
    def tearDown(self):self.temp.cleanup()
    def save(self):(self.pack/'manifest.json').write_text(json.dumps(self.data))
    def test_allowlist(self):
        routes=developer_routes(self.root);self.assertEqual(len(routes),len(IDS)+1);self.assertNotIn('/developer/manifest.json',routes)
    def test_tamper(self):
        (self.pack/'stones.webp').write_bytes(b'wrong');self.assertRaises(ValueError,developer_routes,self.root)
    def test_unconfirmed(self):
        self.data['correctedStonesConfirmed']=False;self.save();self.assertRaises(ValueError,developer_routes,self.root)
    def test_path_traversal(self):
        self.data['assets']['stones']['filename']='../stones.webp';self.save();self.assertRaises(ValueError,developer_routes,self.root)
    def test_symlink(self):
        p=self.pack/'stones.webp';p.unlink();p.symlink_to(self.pack/'garden.webp');self.assertRaises(ValueError,developer_routes,self.root)
    def test_tracked(self):
        subprocess.run(['git','-C',str(self.root),'add','-f',str(REL/'stones.webp')],check=True);self.assertRaises(ValueError,developer_routes,self.root)

    def test_spatial_pack_is_preferred_and_fails_closed_when_tampered(self):
        from shutil import copytree
        spatial = self.root / SPATIAL_REL
        copytree(self.pack, spatial)
        refined = {**self.data, 'version': 2, 'gate': [.3, .4, .4, .6]}
        (spatial / 'manifest.json').write_text(json.dumps(refined))
        data = json.loads(developer_routes(self.root)['/developer/index.json'])
        self.assertEqual(data['version'], 2)
        self.assertEqual(data['gate'], refined['gate'])
        (spatial / 'gate-left.webp').write_bytes(b'wrong')
        with self.assertRaises(ValueError):
            developer_routes(self.root)

    def test_genkan_layer_is_hash_checked_and_only_serves_the_declared_derivatives(self):
        from shutil import copytree
        spatial = self.root / SPATIAL_REL
        copytree(self.pack, spatial)
        (spatial / 'manifest.json').write_text(json.dumps({**self.data,'version':2}))
        overlay = self.root / INTERIOR_REL
        overlay.mkdir()
        entries = {}
        for key in INTERIOR_IDS:
            filename = f'{key}.webp'
            (overlay / filename).write_bytes(self.body)
            entries[key] = {'filename':filename,'bytes':len(self.body),'sha256':hashlib.sha256(self.body).hexdigest()}
        (overlay / 'manifest.json').write_text(json.dumps({'version':1,'assets':entries}))
        routes = developer_routes(self.root)
        index = json.loads(routes['/developer/index.json'])
        self.assertEqual(index['version'],3)
        self.assertEqual(index['assets'],list(IDS+INTERIOR_IDS))
        self.assertEqual(len(routes),len(index['assets'])+1)
        self.assertNotIn('/developer/Bonsai.png',routes)
        (overlay / 'slippers-ash.webp').write_bytes(self.body + b'changed')
        with self.assertRaisesRegex(ValueError,'slippers-ash'):
            developer_routes(self.root)

class RegistrationTests(unittest.TestCase):
    def test_narrow_stones_are_ground_aligned_without_stretch(self):
        from PIL import Image
        from prepare_developer_environment import registration
        image=Image.new('RGBA',(120,240),(220,210,190,255))
        result,method,region=registration(image,(1600,900),key='stones')
        left,top,right,bottom=result.getbbox()
        self.assertEqual(bottom,900)
        self.assertAlmostEqual((right-left)/(bottom-top),.5,delta=.005)
        self.assertGreaterEqual(top,405)
        self.assertAlmostEqual((left+right)/2,800,delta=1)
        self.assertIn('provisional',method)
        self.assertAlmostEqual(region[1]+region[3],1)
    def test_wide_mismatched_architecture_keeps_proportions(self):
        from PIL import Image
        from prepare_developer_environment import registration
        result,method,_=registration(Image.new('RGBA',(1200,800),(120,80,50,255)),(1600,900),key='house')
        left,top,right,bottom=result.getbbox()
        self.assertEqual((right-left,bottom-top),(1350,900))
        self.assertEqual(left,125)
        self.assertIn('containment',method)
    def test_foreground_side_and_explicit_override(self):
        from PIL import Image
        from prepare_developer_environment import registration
        image=Image.new('RGBA',(100,400),(20,120,40,255))
        left,_,_=registration(image,(1600,900),key='maple-left')
        right,_,_=registration(image,(1600,900),key='maple-right')
        self.assertEqual(left.getbbox()[0],0)
        self.assertEqual(right.getbbox()[2],1600)
        actual,mode,_=registration(image,(1600,900),[.25,.25,.25,.5],key='maple-left')
        self.assertEqual(actual.getbbox(),(400,225,800,675))
        self.assertEqual(mode,'explicit calibration rectangle')
    def test_interior_remains_full_bleed(self):
        from PIL import Image
        from prepare_developer_environment import registration
        result,method,_=registration(Image.new('RGBA',(1200,800),(120,80,50,255)),(1600,900),key='interior')
        self.assertEqual(result.getbbox(),(0,0,1600,900))
        self.assertIn('no stretching',method)
    def test_explicit_missing_stones_names_actual_file(self):
        from prepare_developer_environment import locate
        with tempfile.TemporaryDirectory() as directory:
            source=Path(directory);garden=source/'garden';garden.mkdir()
            (garden/'05-stepping-stones.png').touch()
            with self.assertRaisesRegex(ValueError,'05-stepping-stones.png'):
                locate(source,'stones',garden/'05-stepping-stones.webp')

if __name__=='__main__':unittest.main()
