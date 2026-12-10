"""Prepare the owner's explicit Designer artwork pack without modifying originals."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

from PIL import Image, ImageCms, ImageOps

BASE = Path('private-assets/designer')
ARTWORK = BASE / 'artwork'
RUNTIME = BASE / 'runtime'
MAX_SOURCE = 120 * 1024**2
MAX_PIXELS = 60_000_000
MAX_DERIVATIVE = 8 * 1024**2
MAX_TOTAL = 40 * 1024**2
Image.MAX_IMAGE_PIXELS = MAX_PIXELS
SRGB = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB'))

# The attached seven WebP previews are not the owner's original PNG bytes.
# Their dimensions and luminance fingerprints provide a cross-format sanity
# check; the exact installed source SHA-256 is recorded in the local manifest.
POSTERS = {
    'book.webp': ('01-book-cover/The Designer.png', (1447, 2048), '825a9638cca4e4e4c694be82b920b832bc32b822bd06bd459e879fc1ff43fe63'),
    'intro.webp': ('03-posters/Poster - 01.png', (1446, 2048), '67091612169003301b0032c4be523e72ae32bc923e11bc12fe52d948f1200692'),
    'poster-01.webp': ('03-posters/Poster-02.png', (1446, 2048), '92536f1b97149654ca4cd6129708b79caf9ce32cd264f6c8e4ea95229cb1864c'),
    'poster-02.webp': ('03-posters/Poster-03.png', (2047, 1865), 'aa13e0eca0ece7e0e872ae33ae19da6dda5c3b562cf398bd112ea136e396e222'),
    'poster-03.webp': ('03-posters/Poster-04.png', (1537, 2047), '4d2a4d6a4f398e952d8e0c620df903e817dc6c9c6f986dda4d5a0c8e3e271a0d'),
    'poster-04.webp': ('03-posters/Poster-05.png', (1446, 2048), '4da56da5273506352c75217360736479a474653b624b64cb692b4b69ad93492d'),
    'poster-05.webp': ('03-posters/Poster-06.png', (1446, 2048), '8cc26a2c5332554255425d530cb680b199e159ecd32e6336a88f2c0c43935693'),
}
APPAREL_SHA256 = (
    'dffb344e25ee9c4b298b7a452e8eb4045ced537e382ae984feac8bbb4b2b41af',
    'd8803289e2e3a5c8667284adc47fb520d2fe87ec2a705d35dcc69175c88bcb7e',
    '71dedba45a5d7ee107bfa85d71e04d171dbc4ce2e3b9206cfb11971a79477c91',
    '3a0000f86793177f029ffc5f388db44763444f353d40b6bff35486a4b4522228',
    '88d8068b53304882786c8793b71f4913e58a219d094b2c83b3fadda96d20367c',
    '2d1e5c2a302c3de5f4c0aa3fecad1bd75e8e79770fdf1f3c36c9c1c112f68fa8',
    'f5900f12bf5250e689ad9a3d5bbcf9391805e5e746f80f62db70da8788facf07',
    'fbea6a13c20a13a6b3e87fd3130453fe5f65db1d73ccd9620df217d7303df74b',
    '27aa38da09bb7ba6093d822ec44bb147b3e4269bddd8bb5d1e8d995898504276',
)
APPAREL = {
    f'apparel-{i:02}.webp': (f'06-branding/{i}.{ "png" if i <= 5 else "jpeg"}', digest)
    for i, digest in enumerate(APPAREL_SHA256, 1)
}
# Owner's latest correction: the pair lives in Creative Process, not Leadership.
PROCESS = {'process-before.webp': '08-creative-process/1.png', 'process-after.webp': '08-creative-process/2.png'}
MAPPING = {**{key: value[0] for key, value in POSTERS.items()}, **{key: value[0] for key, value in APPAREL.items()}, **PROCESS}


def sha(body: bytes) -> str:
    return hashlib.sha256(body).hexdigest()


def safe_path(root: Path, relative: Path) -> Path:
    if relative.is_absolute() or '..' in relative.parts:
        raise ValueError('invalid relative path')
    file = root / relative
    if file.resolve(strict=True) != file or file.is_symlink():
        raise ValueError(f'linked path rejected: {relative}')
    return file


def checked_bytes(root: Path, relative: Path, limit: int) -> bytes:
    file = safe_path(root, relative)
    if not file.is_file() or not 0 < file.stat().st_size <= limit:
        raise ValueError(f'not a bounded regular file: {relative}')
    body = file.read_bytes()
    if not 0 < len(body) <= limit:
        raise ValueError(f'file changed or exceeded limit: {relative}')
    return body


def repository_check(root: Path) -> None:
    def git(*args):
        return subprocess.check_output(['git', '-C', str(root), *args])
    if Path(git('rev-parse', '--show-toplevel').decode().strip()).resolve() != root:
        raise ValueError('run against the repository root')
    if git('ls-files', '--', str(BASE)):
        raise ValueError('private Designer files are tracked; stop for owner review')
    for relative in (ARTWORK / '01-book-cover/The Designer.png', RUNTIME / 'manifest.json'):
        if subprocess.run(['git', '-C', str(root), 'check-ignore', '-q', '--', str(relative)]).returncode != 0:
            raise ValueError(f'private path is not ignored: {relative}')


def fingerprint(image: Image.Image) -> int:
    values = list(image.convert('L').resize((17, 16), Image.Resampling.LANCZOS).getdata())
    value = 0
    for y in range(16):
        for x in range(16):
            value = (value << 1) | int(values[y * 17 + x] > values[y * 17 + x + 1])
    return value


def open_source(body: bytes, expected_format: str) -> tuple[Image.Image, dict]:
    with Image.open(io.BytesIO(body)) as raw:
        if raw.format != expected_format or getattr(raw, 'n_frames', 1) != 1 or raw.width * raw.height > MAX_PIXELS:
            raise ValueError('unexpected source format, frame count or dimensions')
        raw.load()
        image = ImageOps.exif_transpose(raw)
        image.load()
        profile = image.info.get('icc_profile')
        alpha = image.convert('RGBA').getchannel('A') if 'A' in image.getbands() or 'transparency' in image.info else None
        has_alpha = alpha is not None and alpha.getextrema()[0] < 255
        mode = image.mode
        # Preserve the displayed color appearance, including tagged JPEGs.
        color = image if mode in ('RGB', 'CMYK', 'L', 'LAB') else image.convert('RGB')
        if profile:
            color = ImageCms.profileToProfile(color, ImageCms.ImageCmsProfile(io.BytesIO(profile)), SRGB, outputMode='RGB')
        elif mode in ('CMYK', 'LAB'):
            raise ValueError('untagged non-RGB artwork needs owner color review')
        else:
            color = color.convert('RGB')
        if has_alpha:
            color.putalpha(alpha)
        return color, {
            'source_width': image.width, 'source_height': image.height,
            'source_mode': mode, 'source_icc': sha(profile) if profile else None,
            'alpha': has_alpha, 'source_bytes': len(body), 'source_sha256': sha(body),
        }


def validate_source(name: str, image: Image.Image, info: dict) -> None:
    if name in POSTERS:
        _, (width, height), digest = POSTERS[name]
        if abs((image.width / image.height) / (width / height) - 1) > .015 or (fingerprint(image) ^ int(digest, 16)).bit_count() > 48:
            raise ValueError(f'artwork does not match the supplied preview composition: {name}')
    if name in APPAREL:
        if info['source_sha256'] != APPAREL[name][1]:
            raise ValueError(f'apparel source differs from supplied ZIP: {name}')
        if info['alpha'] != (int(name[8:10]) <= 5):
            raise ValueError(f'apparel alpha differs from supplied original: {name}')


def pair_size(before: Image.Image, after: Image.Image) -> tuple[int, int]:
    if before.width * after.height != after.width * before.height:
        raise ValueError('Creative Process before/after aspect ratios differ; align the original exports without cropping')
    # Same canvas ratio, same target pixels, no enlargement or crop.
    image = before if before.width <= after.width else after
    scale = min(1, 2048 / max(image.size))
    return max(1, round(image.width * scale)), max(1, round(image.height * scale))


def validate_runtime(root: Path) -> dict:
    runtime = safe_path(root, RUNTIME)
    if not runtime.is_dir() or {p.name for p in runtime.iterdir()} != set(MAPPING) | {'manifest.json'}:
        raise ValueError('existing Designer runtime inventory differs; preserve it and review locally')
    manifest = json.loads(checked_bytes(root, RUNTIME / 'manifest.json', 64 * 1024))
    if not isinstance(manifest, dict) or manifest.get('version') != 1 or not isinstance(manifest.get('assets'), dict) or set(manifest['assets']) != set(MAPPING):
        raise ValueError('invalid Designer runtime manifest')
    total = 0
    for name, source in MAPPING.items():
        info = manifest['assets'][name]
        if not isinstance(info, dict) or info.get('source') != source:
            raise ValueError(f'invalid source mapping: {name}')
        original = checked_bytes(root, ARTWORK / source, MAX_SOURCE)
        if sha(original) != info.get('source_sha256') or len(original) != info.get('source_bytes'):
            raise ValueError(f'original changed: {source}; preserve both versions for review')
        if name in APPAREL and sha(original) != APPAREL[name][1]:
            raise ValueError(f'apparel source hash mismatch: {source}')
        body = checked_bytes(root, RUNTIME / name, MAX_DERIVATIVE)
        if sha(body) != info.get('sha256') or len(body) != info.get('bytes'):
            raise ValueError(f'invalid derivative: {name}')
        with Image.open(io.BytesIO(body)) as image:
            image.load()
            if image.format != 'WEBP' or image.size != (info.get('width'), info.get('height')) or max(image.size) > 2048 or getattr(image, 'n_frames', 1) != 1:
                raise ValueError(f'invalid WebP dimensions: {name}')
            has_alpha = 'A' in image.getbands() and image.getchannel('A').getextrema()[0] < 255
            if has_alpha != info.get('alpha'):
                raise ValueError(f'invalid alpha: {name}')
        total += len(body)
    a, b = (manifest['assets'][name] for name in PROCESS)
    if (a['width'], a['height']) != (b['width'], b['height']) or total > MAX_TOTAL:
        raise ValueError('mismatched Creative Process runtime registration or total size exceeded')
    return manifest


def prepare(root: Path, verify_only: bool = False) -> dict:
    root = root.resolve()
    repository_check(root)
    runtime = root / RUNTIME
    if runtime.exists() or runtime.is_symlink() or verify_only:
        manifest = validate_runtime(root)
        print(f'Existing Designer runtime verified: {len(manifest["assets"])} assets')
        return manifest
    base = safe_path(root, BASE)
    safe_path(root, ARTWORK)
    stage = Path(tempfile.mkdtemp(prefix='.designer-runtime-', dir=base))
    manifest = {'version': 1, 'assets': {}}
    total = 0
    try:
        # Inspect the coordinated process pair first; it has one fixed registration.
        process_images = {}
        for name, source in PROCESS.items():
            body = checked_bytes(root, ARTWORK / source, MAX_SOURCE)
            process_images[name] = open_source(body, 'PNG')
        registered = pair_size(*(process_images[name][0] for name in PROCESS))
        for name, source in MAPPING.items():
            if name in PROCESS:
                image, info = process_images[name]
                if image.size != registered:
                    image = image.resize(registered, Image.Resampling.LANCZOS)
            else:
                body = checked_bytes(root, ARTWORK / source, MAX_SOURCE)
                image, info = open_source(body, 'JPEG' if source.endswith('.jpeg') else 'PNG')
                validate_source(name, image, info)
                cap = 1600 if name in APPAREL else 2048
                image.thumbnail((cap, cap), Image.Resampling.LANCZOS)
            target = stage / name
            image.save(target, format='WEBP', quality=92 if name in APPAREL else 94, method=6, icc_profile=SRGB.tobytes())
            data = target.read_bytes()
            if not 0 < len(data) <= MAX_DERIVATIVE:
                raise ValueError(f'derivative exceeds bound: {name}')
            with Image.open(io.BytesIO(data)) as result:
                result.load()
                if result.size != image.size or (('A' in result.getbands() and result.getchannel('A').getextrema()[0] < 255) != info['alpha']):
                    raise ValueError(f'derivative geometry or alpha mismatch: {name}')
            total += len(data)
            if total > MAX_TOTAL:
                raise ValueError('Designer runtime exceeds total budget')
            manifest['assets'][name] = {**info, 'source': source, 'width': image.width, 'height': image.height, 'bytes': len(data), 'sha256': sha(data)}
            print(f'{name}: {info["source_width"]}x{info["source_height"]} -> {image.width}x{image.height}; {len(data):,} bytes; alpha={info["alpha"]}')
        (stage / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
        if runtime.exists() or runtime.is_symlink():
            raise ValueError('runtime appeared during preparation; refusing overwrite')
        stage.rename(runtime)
        print(f'Prepared {len(MAPPING)} private Designer derivatives ({total:,} bytes)')
        return validate_runtime(root)
    finally:
        if stage.exists():
            shutil.rmtree(stage)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path.cwd())
    parser.add_argument('--check', action='store_true', help='verify existing runtime without generating or overwriting')
    args = parser.parse_args()
    try:
        prepare(args.root, args.check)
    except (OSError, ValueError, TypeError, KeyError, ImageCms.PyCMSError, Image.DecompressionBombError, subprocess.CalledProcessError) as error:
        raise SystemExit(f'Designer preparation stopped: {error}') from error


if __name__ == '__main__':
    main()
