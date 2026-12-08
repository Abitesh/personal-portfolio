"""Prepare exact owner branding and transparent motion for an opted-in local review.

Requires ffmpeg and Pillow (already used in the private asset workflow).
Does not modify source files or publish assets.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from xml.etree import ElementTree as ET
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[2]
REL = Path('private-assets/branding')
NS = '{http://www.w3.org/2000/svg}'
ET.register_namespace('', NS[1:-1])
SOURCE = {
    'logos/four-worlds/logo-primary.svg': '3ddf431326d68da30ba27dd236a4d9c63e855dcb8d1f15b3acbfade05cb892db',
    'logos/signature-a/logo-primary.svg': '1a9d69895245111df254afc5f794cb49d34dec1f0fa1bfd3e2de05fe979e7575',
    'videos/Abitesh_Logo-main.mp4': '86f373484fe4730bb556e3a21a15e801a720aecf98f09dd29d677fbbc0f456e2',
    'videos/Abitesh_Signature_logo.mp4': '3f760629ac847d27ed291ec3aef205c9fb0b110854e8fe3e4f1c414b98b4eee6',
}
RUNTIME_NAMES = {*(f'{m}-{v}.svg' for m in ('clover','signature') for v in ('primary','black','white')),
                 *(f'leaf-{r}.svg' for r in ('designer','editor','developer','volleyball')),
                 'clover-motion.webp','signature-motion.webp','favicon.svg','favicon.ico',
                 *(f'favicon-{n}.png' for n in (16,32,48,180,512))}
SIZE=384
FPS=30


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def checked(base: Path, name: str) -> Path:
    file=base/name
    if not file.is_file() or file.is_symlink() or file.resolve()!=file.absolute():
        raise ValueError(f'Invalid/missing original: {file}')
    return file


def vector(file: Path) -> ET.Element:
    data=file.read_bytes()
    if len(data)>128*1024 or b'<!' in data:
        raise ValueError(f'Invalid SVG: {file.name}')
    root=ET.fromstring(data)
    allowed={'svg','title','desc','defs','linearGradient','stop','g','path','rect','circle','ellipse','line','polyline','polygon'}
    for el in root.iter():
        if el.tag.removeprefix(NS) not in allowed:
            raise ValueError(f'Unexpected SVG element: {el.tag}')
        for key,value in el.attrib.items():
            if key.lower().startswith('on') or key.endswith('href') or ('url(' in value and not re.fullmatch(r'url\(#[\w-]+\)',value)):
                raise ValueError(f'Unsafe SVG attribute: {key}')
    return root


def geometry(root: ET.Element) -> list[str]:
    return [el.attrib['d'] for el in root.iter(NS+'path')]


def exact_variants(base: Path, folder: str, mark: str, out: Path):
    source=checked(base,f'logos/{folder}/logo-primary.svg')
    primary=vector(source)
    for variant in ('primary','black','white'):
        file=checked(base,f'logos/{folder}/logo-{variant}.svg')
        candidate=vector(file)
        if geometry(candidate)!=geometry(primary) or candidate.get('viewBox')!=primary.get('viewBox'):
            raise ValueError(f'{folder}/{variant} differs from the approved geometry')
        shutil.copyfile(file,out/f'{mark}-{variant}.svg')
    if mark!='clover':return
    for role in ('designer','editor','developer','volleyball'):
        original=vector(source)
        leaf=next((el for el in original if el.get('id')==f'world-{role}'),None)
        if leaf is None:raise ValueError(f'Missing world-{role}')
        for el in list(original):
            if el is not leaf and el.tag not in (NS+'defs',NS+'title'):
                original.remove(el)
        # Tight square viewBox around the original path control points; no redraw.
        coords=[float(x) for x in re.findall(r'-?\d+(?:\.\d+)?',geometry(leaf)[0])]
        xs,ys=coords[::2],coords[1::2]
        size=max(max(xs)-min(xs),max(ys)-min(ys))*1.08
        original.set('viewBox',f'{(min(xs)+max(xs)-size)/2:g} {(min(ys)+max(ys)-size)/2:g} {size:g} {size:g}')
        ET.ElementTree(original).write(out/f'leaf-{role}.svg',encoding='utf-8')


def icons(base: Path, out: Path):
    folder='logos/four-worlds/'
    for name in ('favicon.svg','favicon.ico',*(f'favicon-{n}.png' for n in (16,32,48,180,512))):
        file=checked(base,folder+name)
        if name.endswith('.svg'):vector(file)
        else:
            with Image.open(file) as image:
                image.verify()
            if name.endswith('.png'):
                expected=int(name.split('-')[1].split('.')[0])
                with Image.open(file) as image:
                    if image.size!=(expected,expected):raise ValueError(f'Wrong icon size: {name}')
        shutil.copyfile(file,out/name)


def matte(frame: Image.Image, white: bool) -> Image.Image:
    # Source flat background sampled from actual video corner pixels (243,242,235).
    # A small dead zone rejects codec noise. Retain original RGB for the Clover;
    # white signature uses the actual progressive film silhouette on alpha.
    background=Image.new('RGB',frame.size,(243,242,235))
    r,g,b=ImageChops.difference(frame,background).split()
    delta=ImageChops.lighter(ImageChops.lighter(r,g),b)
    alpha=delta.point(lambda x: max(0,min(255,round((x-6)*255/54))))
    rgba=(Image.new('RGB',frame.size,'white') if white else frame).convert('RGBA')
    rgba.putalpha(alpha)
    return rgba


def film(file: Path, destination: Path, white: bool):
    cmd=['ffmpeg','-v','error','-threads','2','-i',str(file),'-an','-vf',f'fps={FPS},scale={SIZE}:{SIZE}:flags=lanczos','-frames:v','180','-f','rawvideo','-pix_fmt','rgb24','-']
    frames=[]
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as proc:
        assert proc.stdout is not None
        while True:
            raw=proc.stdout.read(SIZE*SIZE*3)
            if not raw:break
            if len(raw)!=SIZE*SIZE*3:raise ValueError('Truncated video frame')
            frames.append(matte(Image.frombytes('RGB',(SIZE,SIZE),raw),white))
        if proc.wait()!=0:raise ValueError(f'ffmpeg failed: {file.name}')
    if len(frames)!=180:raise ValueError(f'Unexpected frame count: {len(frames)}')
    if frames[0].getchannel('A').getbbox() is not None:raise ValueError('Opening is not blank')
    if frames[-1].getchannel('A').getbbox() is None:raise ValueError('Final mark is empty')
    duration=[round((i+1)*1000/FPS)-round(i*1000/FPS) for i in range(len(frames))]
    frames[0].save(destination,format='WEBP',save_all=True,append_images=frames[1:],duration=duration,loop=1,lossless=white,quality=92,method=4)
    with Image.open(destination) as animation:
        animation.seek(animation.n_frames-1)
        if animation.convert('RGBA').getpixel((0,0))[3]!=0:raise ValueError('Nontransparent animation corner')
    if destination.stat().st_size>8*1024*1024:raise ValueError('Animation exceeds private runtime budget')
    print(f'{destination.name}: {destination.stat().st_size:,} bytes; {len(frames)} source samples; final alpha bounds {frames[-1].getchannel("A").getbbox()}')


def input_hashes(base: Path) -> dict[str,str]:
    names=set(SOURCE)
    names.update(f'logos/{folder}/logo-{v}.svg' for folder in ('four-worlds','signature-a') for v in ('black','white'))
    names.update('logos/four-worlds/'+name for name in ('favicon.svg','favicon.ico',*(f'favicon-{n}.png' for n in (16,32,48,180,512))))
    result={name:sha(checked(base,name).read_bytes()) for name in sorted(names)}
    for name,digest in SOURCE.items():
        if result[name]!=digest:raise ValueError(f'Source differs from the uploaded reference: {name}')
    return result


def verify_runtime(base: Path, out: Path, sources: dict[str,str]):
    manifest=json.loads(checked(out,'manifest.json').read_text())
    if manifest.get('version')!=1 or manifest.get('sources')!=sources or set(manifest.get('assets',{}))!=RUNTIME_NAMES:
        raise ValueError('Existing runtime manifest differs; preserve it and review the mismatch before regenerating')
    for name,entry in manifest['assets'].items():
        body=checked(out,name).read_bytes()
        if len(body)!=entry['bytes'] or len(body)>8*1024**2 or sha(body)!=entry['sha256']:
            raise ValueError(f'Existing branding derivative differs: {name}')


def build(base: Path, out: Path):
    sources=input_hashes(base)
    if out.exists() or out.is_symlink():
        verify_runtime(base,out,sources)
        print(f'Existing branding runtime verified: {out}')
        return
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='branding-',dir=out.parent) as temp:
        stage=Path(temp)/'runtime';stage.mkdir()
        exact_variants(base,'four-worlds','clover',stage)
        exact_variants(base,'signature-a','signature',stage)
        icons(base,stage)
        film(checked(base,'videos/Abitesh_Logo-main.mp4'),stage/'clover-motion.webp',False)
        film(checked(base,'videos/Abitesh_Signature_logo.mp4'),stage/'signature-motion.webp',True)
        assets={p.name:{'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())} for p in sorted(stage.iterdir())}
        (stage/'manifest.json').write_text(json.dumps({'version':1,'sources':sources,'assets':assets},indent=2)+'\n')
        stage.rename(out)
    verify_runtime(base,out,sources)
    print(f'Prepared {len(assets)} private branding derivatives in {out}')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=ROOT)
    args=parser.parse_args();root=args.root.resolve();base=root/REL;out=base/'runtime'
    if base.resolve()!=base or subprocess.run(['git','-C',str(root),'check-ignore','-q',str(REL/'runtime/manifest.json')]).returncode:
        raise SystemExit('Branding must be in the ignored private directory')
    if subprocess.check_output(['git','-C',str(root),'ls-files','--',str(REL)]).strip():
        raise SystemExit('Tracked private branding files are not allowed')
    build(base,out)

if __name__=='__main__':
    main()
