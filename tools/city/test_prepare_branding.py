from __future__ import annotations
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from prepare_branding import matte, vector, geometry, checked

class BrandingPreparationTests(unittest.TestCase):
    def test_background_is_transparent_and_white_motion_uses_source_mask(self):
        image=Image.new('RGB',(4,4),(243,242,235));image.putpixel((1,1),(41,43,48))
        colored=matte(image,False);white=matte(image,True)
        self.assertEqual(colored.getpixel((0,0))[3],0)
        self.assertEqual(colored.getpixel((1,1)),(41,43,48,255))
        self.assertEqual(white.getpixel((1,1)),(255,255,255,255))
        self.assertEqual(white.getpixel((0,0))[3],0)

    def test_vector_paths_retained_and_scripts_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp).resolve();p=root/'a.svg'
            p.write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0H1V1Z" fill="#fff"/></svg>')
            self.assertEqual(geometry(vector(p)),['M0 0H1V1Z'])
            p.write_text('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')
            with self.assertRaises(ValueError):vector(p)
            p.write_text('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0" fill="url(https://evil.example)"/></svg>')
            with self.assertRaises(ValueError):vector(p)

    def test_source_symlink_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp).resolve();original=root/'a';original.write_text('source');(root/'link').symlink_to(original)
            self.assertEqual(checked(root,'a'),original)
            with self.assertRaises(ValueError):checked(root,'link')

if __name__=='__main__':unittest.main()
