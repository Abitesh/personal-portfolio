import contextlib
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from PIL import Image
from prepare_developer_content import BASE, SOURCE, RUNTIME, PROJECTS, STEMS, prepare, decode, MAX_PROJECT_PIXELS, MAX_INTEREST_PIXELS


class DeveloperContentTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        subprocess.run(['git','init','-q',str(self.root)],check=True)
        (self.root/'.gitignore').write_text('private-assets/\n')
        for i, directory in enumerate(PROJECTS):
            folder = self.root/SOURCE/'projects'/directory
            folder.mkdir(parents=True)
            Image.new('RGB',(350+i*19,220+i*13),(40+i*20,90,140)).save(folder/f'Original diagram {i}.png')
        interests = self.root/SOURCE/'technical-interests'
        interests.mkdir()
        for i, stem in enumerate(STEMS):
            Image.new('RGBA',(100,100),(70,80,90+i,128)).save(interests/(stem+'.png'))

    def run_prepare(self, **kwargs):
        with contextlib.redirect_stdout(io.StringIO()):
            prepare(self.root,**kwargs)

    def test_exact_mapping_and_preserved_dimensions(self):
        self.run_prepare(inspect=True)
        self.assertFalse((self.root/RUNTIME).exists())
        self.run_prepare()
        data=json.loads((self.root/RUNTIME/'manifest.json').read_text())['assets']
        self.assertEqual(len(data),14)
        self.assertEqual(data['project-04.webp']['source'],'projects/04-project/Original diagram 3.png')
        self.assertEqual((data['project-04.webp']['width'],data['project-04.webp']['height']),(407,259))
        self.assertEqual(data['interest-07.webp']['source'],'technical-interests/Caching and Queued Processing Diagram.png')
        self.assertEqual(data['interest-10.webp']['width'],100)
        with Image.open(self.root/RUNTIME/'interest-01.webp') as image:
            self.assertEqual(image.mode,'RGBA')
            self.assertEqual(image.getpixel((0,0))[3],128)
        self.run_prepare(check=True)
        self.run_prepare()

    def test_ambiguous_project_and_extension(self):
        folder=self.root/SOURCE/'projects'/PROJECTS[0]
        Image.new('RGB',(10,10)).save(folder/'another.png')
        with self.assertRaisesRegex(ValueError,'exactly one image'):
            self.run_prepare()
        self.assertFalse((self.root/RUNTIME).exists())

    def test_duplicate_interest_stem(self):
        Image.new('RGB',(10,10)).save(self.root/SOURCE/'technical-interests'/(STEMS[0]+'.jpg'))
        with self.assertRaisesRegex(ValueError,'exactly one image'):
            self.run_prepare()

    def test_non_square_and_symlink(self):
        file=self.root/SOURCE/'technical-interests'/(STEMS[0]+'.png')
        Image.new('RGB',(10,20)).save(file)
        with self.assertRaisesRegex(ValueError,'must be square'):
            self.run_prepare()
        file.unlink()
        other=self.root/'outside.png'
        Image.new('RGB',(20,20)).save(other)
        file.symlink_to(other)
        with self.assertRaisesRegex(ValueError,'Linked path rejected'):
            self.run_prepare()
        self.assertFalse((self.root/RUNTIME).exists())

    def test_tampering_and_no_overwrite(self):
        self.run_prepare()
        file=self.root/RUNTIME/'project-01.webp'
        file.write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError,'Derivative changed'):
            self.run_prepare(check=True)
        self.assertEqual(file.read_bytes(),b'changed')

    def test_project_pixel_budget_is_bounded_and_distinct(self):
        self.assertEqual(MAX_PROJECT_PIXELS, 100_000_000)
        self.assertEqual(MAX_INTEREST_PIXELS, 60_000_000)
        self.assertEqual(Image.MAX_IMAGE_PIXELS, MAX_PROJECT_PIXELS)
        data=io.BytesIO()
        Image.new('RGB',(10,10)).save(data,format='PNG')
        with patch('prepare_developer_content.MAX_PROJECT_PIXELS', 120), patch('prepare_developer_content.MAX_INTEREST_PIXELS', 90):
            image, _, _ = decode(data.getvalue(),False)
            self.assertEqual(image.size,(10,10))
            with self.assertRaisesRegex(ValueError,'100 pixels; maximum 90'):
                decode(data.getvalue(),True)
        with patch('prepare_developer_content.MAX_PROJECT_PIXELS', 90):
            with self.assertRaisesRegex(ValueError,'project-01.webp: projects/01-sneak-peek/Original diagram 0.png: Source pixel count exceeds bound'):
                self.run_prepare(inspect=True)
            self.assertFalse((self.root/RUNTIME).exists())

    def test_tracked_private_file_rejected(self):
        relative=SOURCE/'projects'/PROJECTS[0]/'Original diagram 0.png'
        subprocess.run(['git','-C',str(self.root),'add','-f',str(relative)],check=True)
        with self.assertRaisesRegex(ValueError,'tracked'):
            self.run_prepare()

if __name__=='__main__':
    unittest.main()
