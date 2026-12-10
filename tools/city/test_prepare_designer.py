"""Designer intake checks, using only disposable synthetic fixtures."""
import io
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image, ImageDraw
import prepare_designer as prep


def png(mode='RGB', size=(120, 160)):
    image = Image.new(mode, size, (240, 240, 230, 0) if mode == 'RGBA' else (240, 240, 230))
    ImageDraw.Draw(image).rectangle((5, 5, size[0] // 2, size[1] // 2), fill=(34, 77, 95, 255) if mode == 'RGBA' else (34, 77, 95))
    output = io.BytesIO()
    image.save(output, 'PNG', icc_profile=prep.SRGB.tobytes())
    return output.getvalue()


class DesignerPreparationTests(unittest.TestCase):
    def test_alpha_and_profile(self):
        image, info = prep.open_source(png('RGBA'), 'PNG')
        self.assertEqual(image.size, (120, 160))
        self.assertTrue(info['alpha'])
        self.assertIsNotNone(info['source_icc'])
        self.assertEqual(image.getchannel('A').getextrema(), (0, 255))
        with self.assertRaises(ValueError):
            prep.open_source(png(), 'JPEG')

    def test_process_registration(self):
        a = Image.new('RGB', (300, 200))
        b = Image.new('RGB', (600, 400))
        self.assertEqual(prep.pair_size(a, b), (300, 200))
        self.assertEqual(prep.pair_size(b, a), (300, 200))
        with self.assertRaises(ValueError):
            prep.pair_size(a, Image.new('RGB', (300, 199)))

    def test_linked_and_traversal_paths_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            (root / 'real').mkdir()
            (root / 'real/file.png').write_bytes(png())
            (root / 'linked').symlink_to(root / 'real', target_is_directory=True)
            with self.assertRaises(ValueError):
                prep.checked_bytes(root, Path('linked/file.png'), 1024**2)
            with self.assertRaises(ValueError):
                prep.checked_bytes(root, Path('../file.png'), 1024**2)

    def test_pack_reuse_hash_tamper_and_source_changes(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            subprocess.run(['git', 'init', '-q', str(root)], check=True)
            (root / '.gitignore').write_text('/private-assets/\n')
            poster = png()
            apparel = png('RGBA')
            image, _ = prep.open_source(poster, 'PNG')
            posters = {'book.webp': ('01-book-cover/The Designer.png', image.size, f'{prep.fingerprint(image):064x}')}
            apparel_map = {'apparel-01.webp': ('06-branding/1.png', prep.sha(apparel))}
            mapping = {**{key: val[0] for key, val in posters.items()}, **{key: val[0] for key, val in apparel_map.items()}, **prep.PROCESS}
            sources = {'book.webp': poster, 'apparel-01.webp': apparel, 'process-before.webp': png(size=(160, 100)), 'process-after.webp': png(size=(320, 200))}
            for name, relative in mapping.items():
                file = root / prep.ARTWORK / relative
                file.parent.mkdir(parents=True, exist_ok=True)
                file.write_bytes(sources[name])
            with patch.dict(prep.POSTERS, posters, clear=True), patch.dict(prep.APPAREL, apparel_map, clear=True), patch.dict(prep.MAPPING, mapping, clear=True):
                manifest = prep.prepare(root)
                self.assertEqual(set(manifest['assets']), set(mapping))
                self.assertEqual(manifest['assets']['process-before.webp']['width'], manifest['assets']['process-after.webp']['width'])
                self.assertEqual(prep.prepare(root, True), manifest)
                runtime = root / prep.RUNTIME
                derivative = runtime / 'book.webp'
                original = derivative.read_bytes()
                derivative.write_bytes(b'tampered')
                with self.assertRaises(ValueError):
                    prep.validate_runtime(root)
                derivative.write_bytes(original)
                (root / prep.ARTWORK / mapping['book.webp']).write_bytes(b'changed')
                with self.assertRaises(ValueError):
                    prep.validate_runtime(root)

    def test_preview_aspect_mismatch_rejected(self):
        image, info = prep.open_source(png(size=(160, 100)), 'PNG')
        with self.assertRaises(ValueError):
            prep.validate_source('book.webp', image, info)


if __name__ == '__main__':
    unittest.main()
