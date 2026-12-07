"""Prepare only ignored derivatives. Requires Pillow; originals are never changed.
Registration is normalized to the common garden canvas. Preview and tune the
calibration with the owner artwork, not with guessed pixel coordinates.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import shutil
import tempfile
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps
from developer_environment import IDS, REL, developer_routes, rect
import subprocess

ROOT=Path(__file__).resolve().parents[2]
SOURCES={'gate-frame':'gate/01-gate-frame','gate':'gate/02-gate','garden':'garden/04-garden-background','stones':'garden/05-stepping-stones','lantern':'garden/13-stone-lantern','maple-left':'foliage/10-maple-left','maple-right':'foliage/11-maple-right','grass':'foliage/12-grass-moss','house':'house/06-house-exterior','house-door':'house/07-house-door','interior':'interior/09-house-interior','garden-character':'characters/garden-character','interior-character':'characters/interior-character','asanoha':'orb-patterns/17-pattern-asanoha','seigaiha':'orb-patterns/18-pattern-seigaiha','shippo':'orb-patterns/19-pattern-shippo','kikko':'orb-patterns/20-pattern-kikko','sayagata':'orb-patterns/21-pattern-sayagata','kagome':'orb-patterns/22-pattern-kagome','ground':'textures/14-ground-texture','washi':'textures/15-washi-paper','cedar':'textures/16-cedar-wood'}
DEFAULT={'gate':[.24,.19,.52,.72],'house':[.435,.39,.13,.36],'gardenCharacter':[.43,.45,.13,.47],'interiorCharacter':[.43,.38,.14,.54], 'gateSeam':.5,'houseSeam':.5,'gateCrop':None,'houseCrop':None,'placements':{}}

def clean(im):
    # Defringe only low-alpha edge pixels, borrowing colors from the opaque interior.
    # Keep the original alpha and every fully opaque pixel unchanged.
    alpha=im.getchannel('A'); rgb=im.convert('RGB'); blurred=rgb.filter(ImageFilter.MedianFilter(3)); mask=alpha.point(lambda a: 130 if 0<a<160 else 0); out=Image.composite(blurred,rgb,mask).convert('RGBA');out.putalpha(alpha);return out

def locate(source,key,stones):
    if key=='stones' and stones is not None:
        if not stones.is_file():
            found=sorted(p.name for p in (source/'garden').glob('*stepping*') if p.is_file())
            raise ValueError(f'Explicit stepping-stone source does not exist: {stones}. Available garden files: {found}')
        return stones
    target=source/SOURCES[key]; candidates=[p for p in target.parent.iterdir() if p.is_file() and p.stem.strip()==target.name and p.suffix.lower() in ('.png','.webp','.jpg','.jpeg')]
    if len(candidates)!=1:raise ValueError(f'{key}: expected one source, found {candidates}; use --stones to resolve corrected version')
    return candidates[0]

def registration(im, size, placement=None, *, key):
    """Register the original proportions on one canvas; never guess a final fit.

    Explicit owner rectangles take precedence. Automatic placements only address
    incompatible source aspect ratios and are recorded as provisional in the manifest.
    """
    if placement is not None:
        x,y,w,h=rect(placement)
        box=(round(x*size[0]),round(y*size[1]),max(1,round(w*size[0])),max(1,round(h*size[1])))
        mode='explicit calibration rectangle'
    elif abs(im.width/im.height-size[0]/size[1])<=.025:
        return im.resize(size,Image.Resampling.LANCZOS), 'matching canvas', [0,0,1,1]
    elif key=='interior':
        # The next room is a full-bleed background, not a foreground cutout.
        return ImageOps.fit(im,size,Image.Resampling.LANCZOS), 'provisional centered background crop (no stretching)', [0,0,1,1]
    else:
        # Wide source canvases may already include significant transparent space.
        # Keep the whole image in that case. Only narrower foreground cutouts
        # receive an initial smaller envelope instead of filling the whole scene.
        narrow=im.width/im.height < .8*size[0]/size[1]
        region=(0,0,1,1)
        align=(.5,.5)
        if key=='stones':
            region=(0,.45,1,.55) if narrow else region;align=(.5,1)
        elif key=='lantern':
            region=(.08,.45,.22,.45) if narrow else region;align=(0,1) if narrow else (.5,1)
        elif key=='maple-left':
            region=(0,0,.52,.8) if narrow else region;align=(0,0)
        elif key=='maple-right':
            region=(.48,0,.52,.8) if narrow else region;align=(1,0)
        elif key=='grass':
            region=(0,.72,1,.28) if narrow else region;align=(.5,1)
        x,y,w,h=region
        left,top=round(x*size[0]),round(y*size[1])
        maxw,maxh=max(1,round(w*size[0])),max(1,round(h*size[1]))
        scale=min(maxw/im.width,maxh/im.height)
        iw,ih=max(1,round(im.width*scale)),max(1,round(im.height*scale))
        box=(left+round((maxw-iw)*align[0]),top+round((maxh-ih)*align[1]),iw,ih)
        mode='provisional aspect-preserving containment'
    out=Image.new('RGBA',size)
    out.alpha_composite(im.resize(box[2:],Image.Resampling.LANCZOS),box[:2])
    normalized=[box[0]/size[0],box[1]/size[1],box[2]/size[0],box[3]/size[1]]
    return out,mode,normalized

def crop_doors(im,seam,crop=None):
    if crop is not None:
        x,y,w,h=rect(crop);im=im.crop((round(x*im.width),round(y*im.height),round((x+w)*im.width),round((y+h)*im.height)))
    if im.getchannel('A').getextrema()[0]<255:
        bounds=im.getchannel('A').getbbox()
        if bounds:im=im.crop(bounds)
    split=round(im.width*seam)
    if not 0<split<im.width:raise ValueError('invalid door seam')
    return im.crop((0,0,split,im.height)),im.crop((split,0,im.width,im.height))

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--repo',type=Path,default=ROOT);parser.add_argument('--calibration',type=Path);parser.add_argument('--write-calibration',type=Path);parser.add_argument('--stones',type=Path);parser.add_argument('--confirm-corrected-stones',action='store_true');args=parser.parse_args()
    if args.write_calibration:
        with args.write_calibration.open('x') as f:json.dump(DEFAULT,f,indent=2)
        return
    if not args.confirm_corrected_stones:parser.error('Inspect your corrected stepping-stone file and explicitly use --confirm-corrected-stones.')
    root=args.repo.resolve();src=root/'private-assets/developer/environment';out=root/REL
    if out.exists() or out.is_symlink():raise ValueError('Runtime directory already exists; preserve or move it before preparing another version.')
    if not out.parent.is_dir() or any(p.is_symlink() for p in (root/'private-assets',root/'private-assets/developer',src,out.parent)):raise ValueError('invalid private source directory')
    if subprocess.run(['git','-C',str(root),'check-ignore','-q','--',str(REL/'manifest.json')]).returncode!=0:raise ValueError('Runtime must be ignored')
    cfg={**DEFAULT,**(json.loads(args.calibration.read_text()) if args.calibration else {})}
    for key in ('gate','house','gardenCharacter','interiorCharacter'):rect(cfg[key])
    loaded={};meta={}
    for key in SOURCES:
        p=locate(src,key,args.stones)
        if p.is_symlink() or not p.resolve().is_relative_to(src.resolve()):raise ValueError(f'source must be inside environment: {p}')
        p=p.resolve()
        with Image.open(p) as raw:
            if raw.format not in ('PNG','WEBP','JPEG'):raise ValueError(f'unexpected image signature {p}')
            raw.load();im=ImageOps.exif_transpose(raw).convert('RGBA');meta[key]={'source':str(p.relative_to(root)),'sourceSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'sourceFormat':raw.format,'sourceDimensions':list(im.size)}
        loaded[key]=clean(im)
    # Common aspect from garden; preserve high-resolution up to 2560 pixels.
    garden=loaded['garden'];factor=min(1,2560/max(garden.size));size=tuple(round(x*factor) for x in garden.size)
    runtime={};operations={}
    for key in ('garden','stones','lantern','maple-left','maple-right','grass','gate-frame','house','interior'):
        runtime[key],method,placement=registration(loaded[key],size,cfg['placements'].get(key),key=key)
        operations[key]=['alpha-aware edge treatment','common canvas registration',method]
        meta[key]['registration']={'method':method,'rectangle':placement}
        print(f'{key}: {loaded[key].width}x{loaded[key].height} -> {size[0]}x{size[1]}; {method}; rectangle={[round(v,4) for v in placement]}',flush=True)
    for kind,source in [('gate','gate'),('house','house-door')]:
        left,right=crop_doors(loaded[source],cfg[kind+'Seam'],cfg[kind+'Crop']);runtime[kind+'-left']=left;runtime[kind+'-right']=right
        operations[kind+'-left']=operations[kind+'-right']=['alpha-bounds crop','split at configured seam'];meta[kind+'-left']=meta[kind+'-right']=meta[source]
        r=cfg[kind];bounds=(round(r[0]*size[0]),round(r[1]*size[1]),round((r[0]+r[2])*size[0])-1,round((r[1]+r[3])*size[1])-1)
        frame='gate-frame' if kind=='gate' else 'house';
        if kind=='gate':
            # Unintended transparent regions outside the gate must not reveal the garden.
            backing=loaded['cedar'].convert('RGB').resize(size,Image.Resampling.LANCZOS).convert('RGBA');backing.alpha_composite(runtime[frame]);runtime[frame]=backing;operations[frame].append('cedar backing behind non-aperture transparent pixels')
        alpha=runtime[frame].getchannel('A');ImageDraw.Draw(alpha).rectangle(bounds,fill=0);runtime[frame].putalpha(alpha);operations[frame].append('configured rectangular doorway aperture')
    for key in ('garden-character','interior-character','asanoha','seigaiha','shippo','kikko','sayagata','kagome','ground','washi','cedar'):
        im=loaded[key];im.thumbnail((1800,1800),Image.Resampling.LANCZOS)
        if key=='sayagata':
            # Cream background extraction via luminance, retaining the darker motif.
            ink=ImageOps.grayscale(im).point(lambda v:max(0,min(255,round((225-v)*2.3))));im.putalpha(ImageChops.multiply(im.getchannel('A'),ink))
        runtime[key]=im;operations[key]=['alpha-aware edge treatment','bounded resolution']+(['cream luminance mask'] if key=='sayagata' else [])
    assert set(runtime)==set(IDS)
    print('Review provisional placements and aperture alignment against the original artwork before acceptance.',flush=True)
    temp=Path(tempfile.mkdtemp(prefix='.environment-',dir=out.parent));entries={}
    try:
        for key,im in runtime.items():
            path=temp/(key+'.webp');im.save(path,'WEBP',quality=94,method=5,exact=True);body=path.read_bytes();entries[key]={**meta[key],'filename':path.name,'dimensions':list(im.size),'format':'WEBP','bytes':len(body),'alphaExtrema':list(im.getchannel('A').getextrema()),'sha256':hashlib.sha256(body).hexdigest(),'operations':operations[key],'rights':'Private owner review only; publication rights pending'}
        manifest={'version':1,'correctedStonesConfirmed':True,'canvas':list(size),**{k:cfg[k] for k in ('gate','house','gardenCharacter','interiorCharacter')},'assets':entries}
        (temp/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');temp.rename(out)
        routes=developer_routes(root);print(f'PASS {len(entries)} exact private images, {sum(len(v) for v in routes.values())/1024**2:.1f} MiB. Review doorway registration and stone perspective locally.')
    finally:
        if temp.exists():shutil.rmtree(temp)
if __name__=='__main__':main()
