"""Extract the selected About landscape layers locally, then build the private media pack."""
from __future__ import annotations

from io import BytesIO
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

from developer_environment import safe_file
from prepare_about_media import ROOT, SOURCE, prepare
from about_preview import REL

ORIGINALS = Path('private-assets/My journey')
LAYERS = 'environment/countryside-layers'


def source(name):
    return Image.open(BytesIO(safe_file(ROOT, ORIGINALS / name, 64 * 1024**2))).convert('RGBA')


def white_cutout(image, *, clear_holes=False):
    """Remove only the light backdrop connected to the perimeter; keep white details."""
    rgb = image.convert('RGB')
    red, green, blue = rgb.split()
    low = ImageChops.darker(ImageChops.darker(red, green), blue)
    high = ImageChops.lighter(ImageChops.lighter(red, green), blue)
    neutral = ImageChops.subtract(high, low).point(lambda value: 255 if value < 22 else 0)
    light = ImageChops.multiply(low.point(lambda value: 255 if value >= 173 else 0), neutral)
    exterior = ImageOps.expand(light, border=1, fill=255)
    ImageDraw.floodfill(exterior, (0, 0), 127)
    exterior = exterior.crop((1, 1, image.width + 1, image.height + 1))
    alpha = exterior.point(lambda value: 0 if value == 127 else 255)
    if clear_holes:
        alpha = ImageChops.subtract(alpha, light)
    alpha = alpha.filter(ImageFilter.MinFilter(3))
    image.putalpha(alpha.filter(ImageFilter.GaussianBlur(.48)))
    return image.crop(alpha.getbbox())


def traced(image, points, whiskers=()):
    """Preserve the supplied paint within a hand measured contour."""
    mask = Image.new('L', image.size)
    draw = ImageDraw.Draw(mask)
    draw.polygon(points, fill=255)
    for line in whiskers:
        draw.line(line, fill=230, width=3)
    image.putalpha(mask.filter(ImageFilter.GaussianBlur(.65)))
    return image.crop(mask.getbbox())


def graded(image, start, end, bottom=False):
    """Blend selected panorama bands into independent planes."""
    alpha = image.getchannel('A')
    mask = Image.new('L', (1, image.height))
    mask.putdata([round(255 * (1 - p if bottom else p)) for y in range(image.height)
                  for p in [min(1, max(0, (y - start) / (end - start)))]])
    image.putalpha(ImageChops.multiply(alpha, mask.resize(image.size)))
    return image


def build_layers():
    cloud_source = source('02-Clouds/Cluds.jpeg')
    sky = cloud_source.crop((220, 0, 516, 33)).resize((1200, 360), Image.Resampling.BICUBIC)
    sky = Image.blend(sky, Image.new('RGBA', sky.size, '#8abec4'), .62)
    clouds = cloud_source.crop((0, 35, 736, 329))
    # This plate has cool teal sky behind pale warm clouds. Preserve soft cloud edges.
    pixels = clouds.get_flattened_data() if hasattr(clouds, 'get_flattened_data') else list(clouds.getdata())
    clouds.putalpha(Image.frombytes('L', clouds.size, bytes(
        round(255 * max(0, min(1, (r - b + 12) / 44))) for r, g, b, a in pixels
    )))
    mountain = source('03-Distant-Mountains/Layered Misty Mountain Panorama.png')
    hills = graded(mountain.crop((0, 360, 2172, 724)), 36, 140)
    mountain = graded(mountain.crop((0, 8, 2172, 590)), 392, 580, bottom=True)
    ground = source('06-Grassy-Terrain/Grassy terrain-2.jpeg').crop((4, 226, 733, 343))
    forest = graded(source('05-Distant-Forest/Distant forest.jpeg').crop((0, 68, 735, 319)), 18, 117)
    path = source('07-Countryside-Pathway/Painterly Ghibli Meadow Path.png')
    border = source('Hand-Painted Meadow Wildflower Border.png')
    canopy = source('Painterly Green Canopy Frame.png')
    memory = source('Majestic Enchanted Memory Tree.png')
    yield from {
        'sky': sky, 'clouds': clouds, 'mountains': mountain, 'hills': hills,
        'forest': forest, 'ground': ground, 'path': path, 'wildflower-border': border,
        'canopy': canopy, 'memory-tree': memory,
        'oak': white_cutout(source('Individual trees-3.jpeg'), clear_holes=True),
        'cedar': white_cutout(source('Individual trees-4.jpeg'), clear_holes=True),
        'shrub': white_cutout(source('Bushes and shrubs.jpeg')),
        'flowers': white_cutout(source('Wildflowers-1.jpeg')),
        'birds': white_cutout(source('Birds-5.jpeg')),
        'rocks': white_cutout(source('Rocks and stones-1.jpeg').crop((10, 320, 429, 593))),
        'totoro-small': white_cutout(source('Small Totoro.jpeg')),
        'totoro-white': traced(source('Small Totoro -3.jpeg'), [
            (151,309),(158,304),(168,295),(171,279),(178,261),(184,252),
            (183,235),(180,215),(191,226),(208,242),(205,226),(201,212),
            (213,226),(222,242),(229,254),(236,267),(240,283),(240,306),
            (235,322),(230,330),(221,334),(196,335),(180,332),(167,325),
            (163,318),(151,312),
        ]),
        'totoro-path': traced(source('Small Totoro -3.jpeg'), [
            (245,258),(270,255),(290,250),(304,243),(279,232),(272,217),(273,191),(286,172),
            (303,163),(329,163),(344,150),(344,99),(351,75),(370,110),(370,76),(389,121),
            (390,139),(415,150),(428,166),(429,191),(436,204),(445,246),(439,280),(429,298),
            (418,316),(419,335),(394,340),(369,331),(320,336),(307,329),(292,337),(279,326),
            (283,294),(262,285),(248,273),
        ]),
        'totoro-sit': traced(source('Medium totoro.jpeg'), [
            (154,465),(163,426),(186,380),(212,348),(242,299),(250,249),(268,222),(281,195),
            (263,182),(262,151),(272,106),(279,95),(289,105),(307,152),(308,171),(302,190),
            (318,195),(321,178),(340,172),(360,173),(362,160),(371,162),(373,173),(395,171),
            (406,181),(411,186),(414,173),(408,155),(412,135),(424,107),(433,94),(442,97),
            (449,124),(453,160),(448,177),(436,187),(443,196),(461,220),(479,251),(500,298),
            (513,334),(534,379),(550,413),(558,457),(555,494),(542,519),(534,540),(545,550),
            (555,561),(549,587),(538,612),(523,626),(472,624),(458,609),(423,616),(387,625),
            (350,616),(319,632),(298,650),(272,646),(245,627),(231,600),(218,588),(181,588),
            (158,575),(156,553),(173,532),(164,521),(154,497),
        ], [((187,260),(277,283)),((185,293),(279,295)),((201,320),(285,304)),
            ((470,281),(537,251)),((474,290),(548,279)),((473,300),(549,307))]),

    }.items()


def main():
    base = ROOT / SOURCE
    mapping_file = base / 'media-map.json'
    for path in (ROOT / 'private-assets', base, base / 'environment', base / LAYERS, mapping_file):
        if path.is_symlink():
            raise ValueError(f'Symlink refused: {path.name}')
    if (ROOT / REL).exists() or (ROOT / REL).is_symlink():
        raise ValueError('Runtime already exists. Keep the active pack or move it aside before rebuilding.')
    mapping = json.loads(mapping_file.read_text()) if mapping_file.exists() else {}
    if not isinstance(mapping, dict):
        raise ValueError('Media map must contain an object')
    if mapping.get('journey-trunk.webp') == f'{LAYERS}/trunk.png':
        del mapping['journey-trunk.webp']
    destination = base / LAYERS
    destination.mkdir(parents=True, exist_ok=True)
    for name, image in build_layers():
        file = destination / f'{name}.png'
        if file.is_symlink():
            raise ValueError(f'Symlink refused: {file.name}')
        if not file.exists():
            with file.open('xb') as stream:
                image.save(stream, 'PNG')
        mapping.setdefault(f'journey-{name}.webp', f'{LAYERS}/{file.name}')
    mapping_file.write_text(json.dumps(mapping, indent=2) + '\n')
    count, size = prepare(ROOT, mapping)
    print(f'Validated {count} About assets ({size / 1024**2:.2f} MiB)')


if __name__ == '__main__':
    main()
