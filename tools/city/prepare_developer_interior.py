"""Extract the supplied genkan layers into a separate local runtime pack."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import tempfile

from PIL import Image, ImageChops, ImageDraw

from developer_environment import INTERIOR_IDS, INTERIOR_REL, developer_routes, image_routes, safe_file
from prepare_developer_environment import ROOT

SOURCE = Path('private-assets/developer/environment/interior')
ART = {
    'genkan-plate': ('traditional Japanese genkan entrance.png', (1672, 941), None, 1672),
    'getabako': ('Getabako.png', (1448, 1086), (165, 78, 1304, 1031), 1040),
    'bonsai': ('Bonsai.png', (1536, 1024), (75, 115, 551, 633), 520),
    'paper-lantern': ('Paper Lantern.png', (1086, 1448), (204, 121, 877, 1267), 850),
}
# The ash and sage pairs touch in the source. Trace the contours through that
# contact and preserve the supplied alpha, shoes and soft edges elsewhere.
PAIRS = {
    'slippers-ash': ((346,120),(1024,115),(1016,431),(949,453),(865,493),(810,544),
                     (747,573),(632,573),(594,542),(569,502),(477,492),(388,489),(350,472)),
    'slippers-sage': ((14,620),(138,492),(228,445),(369,444),(387,484),(463,503),
                      (552,486),(632,568),(643,881),(568,957),(260,954),(15,880)),
    'slippers-clay': ((701,675),(788,558),(880,505),(952,441),(1043,423),(1127,463),
                      (1158,519),(1277,480),(1384,513),(1404,633),(1394,971),(705,980)),
}


def extract(image, key, box, cap):
    if key == 'genkan-plate':
        return image.convert('RGB')
    cutout = image.convert('RGBA')
    if key in PAIRS:
        mask = Image.new('L', cutout.size)
        ImageDraw.Draw(mask).polygon(PAIRS[key], fill=255)
        cutout.putalpha(ImageChops.multiply(cutout.getchannel('A'), mask))
        cutout = cutout.rotate(16, resample=Image.Resampling.BICUBIC, expand=True)
    elif box:
        cutout = cutout.crop(box)
    bounds = cutout.getchannel('A').point(lambda n: 255 if n >= 27 else 0).getbbox()
    if not bounds:
        raise ValueError(f'Empty illustration: {key}')
    left, top, right, bottom = bounds
    cutout = cutout.crop((left-3, top-3, right+3, bottom+3))
    cutout.thumbnail((cap, cap), Image.Resampling.LANCZOS)
    return cutout


def build(root: Path):
    import io
    output = root / INTERIOR_REL
    if output.exists() or output.is_symlink():
        raise ValueError('Interior pack already exists. Preserve it before rebuilding.')
    developer_routes(root)
    entries = {}
    with tempfile.TemporaryDirectory(prefix='.genkan-', dir=output.parent) as temp:
        staging = Path(temp) / 'pack'
        staging.mkdir()
        for key in INTERIOR_IDS:
            name, size, box, cap = ART.get(key, ('Slippers.png', (1448, 1086), None, 480))
            original = safe_file(root, SOURCE / name, 12 * 1024**2)
            with Image.open(io.BytesIO(original)) as image:
                if image.size != size:
                    raise ValueError(f'{name} dimensions changed. Re-measure the artwork.')
                derivative = extract(image, key, box, cap)
            file = staging / f'{key}.webp'
            derivative.save(file, 'WEBP', lossless=key != 'genkan-plate', quality=95, method=5)
            body = file.read_bytes()
            entries[key] = {
                'filename': file.name, 'bytes': len(body), 'sha256': hashlib.sha256(body).hexdigest(),
                'dimensions': list(derivative.size), 'source': name,
                'sourceSha256': hashlib.sha256(original).hexdigest(), 'rights': 'Private local review only',
            }
        relative_staging = staging.relative_to(root)
        image_routes(root, relative_staging, entries, INTERIOR_IDS)
        (staging / 'manifest.json').write_text(json.dumps({'version': 1, 'assets': entries}, indent=2) + '\n')
        staging.rename(output)
    print(f'Validated {len(entries)} interior WebPs ({sum(item["bytes"] for item in entries.values()) / 1024**2:.2f} MiB).')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', type=Path, default=ROOT)
    build(parser.parse_args().repo.resolve())
