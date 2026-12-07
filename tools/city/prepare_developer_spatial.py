"""Build a native-resolution spatial pack from the inspected Developer originals."""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageOps

from developer_environment import IDS, SPATIAL_REL, developer_routes
from prepare_developer_environment import ROOT, SOURCES, locate

# Interior faces of the actual painted jambs, slightly inset under opaque pixels.
OPENINGS = {
    'gate': (499, 378, 1173, 941, 1672, 941),
    'house': (725, 456, 1049, 775, 1774, 887),
}
PANELS = {
    'gate': ((260, 26, 850, 858), (923, 26, 1513, 858)),
    'house-door': ((196, 26, 748, 997), (788, 26, 1337, 997)),
}


def normalized_opening(values):
    left, top, right, bottom, width, height = values
    return [left / width, top / height, (right - left) / width, (bottom - top) / height]


def stone_atlas(source):
    """Extract the nearest complete stone, then recover its plan-view footprint."""
    reference = (650, 366)
    crop = (188, 285, 476, 365)
    box = tuple(round(v * source.size[i % 2] / reference[i % 2]) for i, v in enumerate(crop))
    stone = source.crop(box)
    # The source's leading edge was painted over its neighbour. Clip the few
    # pixels from that neighbour and retain the irregular silhouette elsewhere.
    alpha = stone.getchannel('A')
    from PIL import ImageDraw
    ImageDraw.Draw(alpha).polygon([(0, 0), (.36 * stone.width, 0), (0, .34 * stone.height)], fill=0)
    stone.putalpha(alpha)
    return stone


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--repo', type=Path, default=ROOT)
    parser.add_argument('--confirm-corrected-stones', action='store_true', required=True)
    args = parser.parse_args()
    root = args.repo.resolve()
    sources = root / 'private-assets/developer/environment'
    output = root / SPATIAL_REL
    if output.exists() or output.is_symlink():
        raise ValueError('Spatial pack already exists. Preserve it before rebuilding.')
    if any(path.is_symlink() for path in (root / 'private-assets', sources.parent, sources)):
        raise ValueError('Expected a local, non-symlink asset directory.')
    if subprocess.run(['git', '-C', str(root), 'check-ignore', '-q', '--', str(SPATIAL_REL / 'manifest.json')]).returncode:
        raise ValueError('Spatial pack must be ignored.')

    images = {}
    provenance = {}
    for key in SOURCES:
        path = locate(sources, key, None)
        if path.is_symlink() or not path.resolve().is_relative_to(sources.resolve()):
            raise ValueError(f'Invalid source for {key}')
        with Image.open(path) as raw:
            images[key] = ImageOps.exif_transpose(raw).convert('RGBA')
        provenance[key] = {
            'source': str(path.relative_to(root)),
            'sourceSha256': hashlib.sha256(path.read_bytes()).hexdigest(),
            'sourceDimensions': list(images[key].size),
        }
    for key, frame in [('gate', 'gate-frame'), ('house', 'house')]:
        if images[frame].size != OPENINGS[key][-2:]:
            raise ValueError(f'{frame} dimensions changed. Re-measure the painted opening.')

    manifest = {
        'version': 2, 'correctedStonesConfirmed': args.confirm_corrected_stones,
        'canvas': list(images['garden'].size),
        **{name: normalized_opening(box) for name, box in OPENINGS.items()},
        'gardenCharacter': [0, 0, 1, 1], 'interiorCharacter': [0, 0, 1, 1], 'assets': {},
    }
    # Use the original alpha doorway on the facade, without adding a new mask.
    with tempfile.TemporaryDirectory(prefix='.spatial-', dir=output.parent) as temp:
        staging = Path(temp) / 'pack'
        staging.mkdir()
        for key in IDS:
            source = key
            operation = 'native pixels'
            if key in ('gate-left', 'gate-right', 'house-left', 'house-right'):
                source = 'gate' if key.startswith('gate') else 'house-door'
                image = images[source].crop(PANELS[source][int(key.endswith('right'))])
                operation = 'individual panel crop, excluding image padding and gap'
            elif key == 'stones':
                image = stone_atlas(images[key])
                operation = 'individual stone silhouette crop'
            elif key == 'grass':
                source_image = images[key]
                image = source_image.crop((source_image.width // 2, 0, source_image.width, source_image.height // 2))
                operation = 'one shrub extracted from four-piece sheet'
            else:
                image = images[key]
            file = staging / f'{key}.webp'
            image.save(file, 'WEBP', lossless=True, method=4, exact=True)
            body = file.read_bytes()
            manifest['assets'][key] = {
                **provenance[source], 'filename': file.name, 'bytes': len(body),
                'dimensions': list(image.size), 'sha256': hashlib.sha256(body).hexdigest(),
                'operations': [operation, 'lossless WebP'], 'rights': 'Private local review only',
            }
        (staging / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
        staging.rename(output)
    routes = developer_routes(root, SPATIAL_REL)
    print(f'Validated {len(IDS)} private WebPs ({sum(map(len, routes.values())) / 1024**2:.2f} MiB).')


if __name__ == '__main__':
    main()
