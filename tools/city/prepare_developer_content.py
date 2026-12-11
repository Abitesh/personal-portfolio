"""Prepare an explicit 14-image Developer content pack, separate from scene assets."""
from __future__ import annotations
import argparse
import hashlib
import io
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unicodedata
from PIL import Image, ImageCms, ImageOps

BASE = Path('private-assets/developer')
SOURCE = BASE / 'content'
RUNTIME = BASE / 'content-runtime'
PROJECTS = ('01-sneak-peek', '02-linkship', '03-geospatial-dispatch', '04-project')
STEMS = ('Vintage Isometric Server Rack Network', 'Vintage Neural Network Diagram',
         'Vintage Document Processing Pipeline', 'Isometric Orchestrator Architecture Diagram',
         'Vintage Isometric Gateway Architecture', 'Vintage Isometric Database Architecture Infographic',
         'Caching and Queued Processing Diagram', 'Real-Time Network Hub Illustration',
         'Isometric Identity Verification Gateway', 'Isometric Cloud Deployment Blueprint')
SUFFIXES = {'.png', '.jpg', '.jpeg', '.webp'}
MAX_SOURCE = 120 * 1024**2
MAX_DERIVATIVE = 16 * 1024**2
MAX_TOTAL = 80 * 1024**2
MAX_PROJECT_PIXELS = 100_000_000
MAX_INTEREST_PIXELS = 60_000_000
# Keep Pillow protection enabled; enforce the stricter field-study cap below.
Image.MAX_IMAGE_PIXELS = MAX_PROJECT_PIXELS
SRGB = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB'))


def sha(body):
    return hashlib.sha256(body).hexdigest()


def safe_path(root, relative):
    if relative.is_absolute() or '..' in relative.parts:
        raise ValueError('Invalid relative path')
    file = root / relative
    if file.resolve(strict=True) != file or file.is_symlink():
        raise ValueError(f'Linked path rejected: {relative}')
    return file


def read_bounded(root, relative, limit):
    file = safe_path(root, relative)
    if not file.is_file() or not 0 < file.stat().st_size <= limit:
        raise ValueError(f'Invalid bounded file: {relative}')
    body = file.read_bytes()
    if not 0 < len(body) <= limit:
        raise ValueError(f'Invalid byte count: {relative}')
    return body


def git(root, *args):
    return subprocess.run(['git', '-C', str(root), *args], capture_output=True, check=False)


def repo_check(root):
    result = git(root, 'rev-parse', '--show-toplevel')
    if result.returncode or Path(result.stdout.decode().strip()).resolve() != root:
        raise ValueError('Use the portfolio Git repository root')
    tracked = git(root, 'ls-files', '--', 'private-assets/')
    if tracked.returncode or tracked.stdout:
        raise ValueError('Private assets are tracked or Git unavailable')
    for p in (SOURCE/'projects'/PROJECTS[0]/'diagram.png', RUNTIME/'manifest.json'):
        if git(root, 'check-ignore', '-q', '--', str(p)).returncode:
            raise ValueError(f'Private path must be ignored: {p}')
    safe_path(root, SOURCE)
    if not safe_path(root, BASE).is_dir():
        raise ValueError('Developer base is not a directory')


def discover(root):
    """One image per approved project directory; exact normalized interest stems.

    Never pick the first of multiple candidates or guess numbered filenames.
    """
    def candidates(folder):
        path = safe_path(root, SOURCE/folder)
        if not path.is_dir():
            raise ValueError(f'Expected directory: {folder}')
        return sorted((p for p in path.iterdir() if p.suffix.lower() in SUFFIXES), key=lambda p:p.name)

    def unique(matches, label):
        if len(matches) != 1:
            raise ValueError(f'{label}: expected exactly one image, found {[p.name for p in matches]}')
        path = matches[0]
        relative = path.relative_to(root)
        safe_path(root, relative)
        return relative

    mapping = {}
    for i, folder in enumerate(PROJECTS, 1):
        mapping[f'project-{i:02}.webp'] = unique(candidates(Path('projects')/folder), folder)
    images = candidates(Path('technical-interests'))
    normalize = lambda s: unicodedata.normalize('NFC', s).casefold()
    for i, stem in enumerate(STEMS, 1):
        mapping[f'interest-{i:02}.webp'] = unique([p for p in images if normalize(p.stem)==normalize(stem)], stem)
    if len(set(mapping.values())) != 14:
        raise ValueError('Duplicate source paths')
    return mapping


def decode(body, square):
    with Image.open(io.BytesIO(body)) as original:
        if original.format not in ('PNG','JPEG','WEBP') or getattr(original, 'n_frames', 1) != 1:
            raise ValueError('Expected one static PNG, JPEG or WebP image')
        limit = MAX_INTEREST_PIXELS if square else MAX_PROJECT_PIXELS
        if original.width * original.height > limit:
            raise ValueError(f'Source pixel count exceeds bound: {original.width}x{original.height} ({original.width * original.height:,} pixels; maximum {limit:,})')
        img = ImageOps.exif_transpose(original)
        img.load()
        if square and img.width != img.height:
            raise ValueError(f'Field study must be square, found {img.size}')
        alpha = img.convert('RGBA').getchannel('A') if ('A' in img.getbands() or 'transparency' in img.info) else None
        icc = img.info.get('icc_profile')
        if icc:
            color = img if img.mode in ('RGB','CMYK','L') else img.convert('RGB')
            img = ImageCms.profileToProfile(color, ImageCms.ImageCmsProfile(io.BytesIO(icc)), SRGB, outputMode='RGB')
        else:
            img = img.convert('RGB')
        if alpha is not None:
            img.putalpha(alpha)
        return img, original.format, bool(icc)


def prepare(root, inspect=False, check=False):
    root = root.resolve()
    repo_check(root)
    mapping = discover(root)
    for relative in mapping.values():
        if git(root, 'check-ignore', '-q', '--', str(relative)).returncode:
            raise ValueError(f'Source must be ignored: {relative}')
    output = root/RUNTIME
    if output.is_symlink() or output.resolve() != output:
        raise ValueError('Linked runtime rejected')
    existing = output.exists()
    if check and not existing:
        raise ValueError('Runtime missing; run preparation first')
    prior = None
    if existing and not inspect:
        prior = json.loads(read_bounded(root, RUNTIME/'manifest.json', 64*1024))
        if prior.get('version') != 1 or set(prior.get('assets', {})) != set(mapping):
            raise ValueError('Existing runtime inventory differs; preserve it and review before rebuilding')
    # Do not overwrite an installed pack. Stage all derivatives first, then rename.
    stage = Path(tempfile.mkdtemp(prefix='.content-stage-', dir=root/BASE)) if not inspect and not existing else None
    try:
        records = {}; total = 0
        for name, source in mapping.items():
            body = read_bounded(root, source, MAX_SOURCE)
            digest = sha(body)
            try:
                image, fmt, tagged = decode(body, name.startswith('interest-'))
            except (OSError, ValueError, Image.DecompressionBombError, ImageCms.PyCMSError) as exc:
                raise ValueError(f'{name}: {source.relative_to(SOURCE)}: {exc}') from exc
            width, height = image.size
            alpha = image.mode == 'RGBA'
            print(f'{name}: {source.relative_to(SOURCE)} | {width}x{height} {fmt} | {len(body):,} bytes | ICC={tagged} alpha={alpha} | sha256={digest}')
            if inspect:
                del image
                continue
            record = {'source':str(source.relative_to(SOURCE)), 'source_sha256':digest,
                      'source_width':width, 'source_height':height}
            if prior is not None:
                old = prior['assets'][name]
                if any(old.get(key)!=value for key,value in record.items()):
                    raise ValueError(f'Original changed: {name}')
                derivative = read_bounded(root, RUNTIME/name, MAX_DERIVATIVE)
                if old.get('sha256') != sha(derivative) or old.get('bytes') != len(derivative):
                    raise ValueError(f'Derivative changed: {name}')
                with Image.open(io.BytesIO(derivative)) as decoded:
                    decoded.load()
                    if decoded.format!='WEBP' or decoded.size!=(old.get('width'),old.get('height')) or max(decoded.size)>4096:
                        raise ValueError(f'Derivative metadata differs: {name}')
                records[name]=old
            else:
                diagram = name.startswith('project-')
                image.thumbnail((4096,4096) if diagram else (768,768), Image.Resampling.LANCZOS)
                # Diagrams prioritize crisp labels; field studies retain grain.
                image.save(stage/name, 'WEBP', lossless=diagram, quality=94, method=6)
                derivative = (stage/name).read_bytes()
                if not 0 < len(derivative) <= MAX_DERIVATIVE:
                    raise ValueError(f'Derivative exceeds size bound: {name}')
                records[name]={**record,'width':image.width,'height':image.height,'bytes':len(derivative),'sha256':sha(derivative)}
                print(f'  -> {image.width}x{image.height}; {len(derivative):,} bytes')
            del image
            total += len(derivative)
            if total > MAX_TOTAL:
                raise ValueError('Runtime pack exceeds aggregate byte limit')
        if inspect:
            print('Inspected 14 source files; no derivatives written')
            return
        if stage is not None:
            (stage/'manifest.json').write_text(json.dumps({'version':1,'assets':records},indent=2)+'\n')
            if output.exists() or output.is_symlink():
                raise ValueError('Runtime appeared during preparation; refusing overwrite')
            stage.rename(output)
            stage=None
        print(f'{"Existing runtime verified" if existing else "Prepared"}: 14 Developer content assets ({total:,} bytes)')
    finally:
        if stage is not None:
            shutil.rmtree(stage)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=Path.cwd())
    modes=parser.add_mutually_exclusive_group()
    modes.add_argument('--inspect',action='store_true')
    modes.add_argument('--check',action='store_true')
    args=parser.parse_args()
    try:
        prepare(args.root,args.inspect,args.check)
    except (OSError,ValueError,KeyError,TypeError,ImageCms.PyCMSError) as exc:
        parser.exit(1,f'FAIL: {exc}\n')


if __name__=='__main__':
    main()
