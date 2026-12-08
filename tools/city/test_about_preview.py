"""Private media tests, using synthetic images only."""
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from about_preview import about_routes, REL
from prepare_about_media import prepare

class AboutMediaTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        subprocess.run(['git','init','-q',str(self.root)],check=True)
        (self.root/'.gitignore').write_text('/private-assets/\n')
        self.source = self.root/'private-assets/about/photo.png'
        self.source.parent.mkdir(parents=True)
        Image.new('RGBA',(20,30),(12,43,89,200)).save(self.source)
    def pack(self):
        return prepare(self.root, {'photo.webp':'photo.png'})
    def test_missing(self):
        self.assertEqual(about_routes(self.root),{})
    def test_prepare_preserves_original(self):
        before = self.source.read_bytes()
        self.assertEqual(self.pack()[0],1)
        self.assertEqual(self.source.read_bytes(),before)
        self.assertEqual(set(about_routes(self.root)),{'/about-media/photo.webp'})
        with self.assertRaises(ValueError): self.pack()
    def test_mood_derivative_is_small_and_source_stays_intact(self):
        Image.new('RGB', (530, 330), (182, 128, 88)).save(self.source)
        before = self.source.read_bytes()
        prepare(self.root, {'cover.webp': 'photo.png', 'cover-mood.webp': 'photo.png'})
        with Image.open(self.root / REL / 'cover-mood.webp') as mood:
            self.assertEqual(mood.size, (128, 80))
        with Image.open(self.root / REL / 'cover.webp') as photo:
            self.assertEqual(photo.size, (530, 330))
        self.assertEqual(self.source.read_bytes(), before)

    def test_tamper(self):
        self.pack(); (self.root/REL/'photo.webp').write_bytes(b'bad')
        with self.assertRaises(ValueError): about_routes(self.root)
    def test_traversal(self):
        with self.assertRaises(ValueError): prepare(self.root,{'../photo.webp':'photo.png'})
        with self.assertRaises(ValueError): prepare(self.root,{'photo.webp':'../photo.png'})
    def test_symlink(self):
        self.pack(); path = self.root/REL/'photo.webp'; path.unlink(); path.symlink_to(self.source)
        with self.assertRaises(ValueError): about_routes(self.root)
    def test_tracked(self):
        self.pack(); subprocess.run(['git','-C',str(self.root),'add','-f',str(REL/'photo.webp')],check=True)
        with self.assertRaises(ValueError): about_routes(self.root)
    def test_invalid_inventory(self):
        self.pack(); path=self.root/REL/'manifest.json'; data=json.loads(path.read_text()); data['assets']['x.html']=data['assets']['photo.webp']; path.write_text(json.dumps(data))
        with self.assertRaises(ValueError): about_routes(self.root)

if __name__=='__main__': unittest.main()
