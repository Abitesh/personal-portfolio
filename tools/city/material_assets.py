"""Bounded CC0 material acquisition for private review; no external uploads."""
import base64
import hashlib
import json
import re
import subprocess
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit

ASSETS = {'asphalt': 'asphalt_02', 'pavement': 'concrete_pavement_02', 'sky': 'kloofendal_48d_partly_cloudy_puresky'}
API = 'https://api.polyhaven.com/files/'
HOSTS = {'api.polyhaven.com', 'dl.polyhaven.org', 'dl.polyhaven.com'}
LIMIT = 12 * 1024**2
TOTAL = 48 * 1024**2

def allowed(url):
    u = urlsplit(url)
    if u.scheme != 'https' or u.hostname not in HOSTS or u.username or u.password or u.port not in (None, 443):
        raise ValueError('Unexpected Poly Haven URL')
    return url

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        allowed(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

OPENER = urllib.request.build_opener(SafeRedirect())

def fetch(url, limit):
    with OPENER.open(urllib.request.Request(allowed(url), headers={'User-Agent':'The-World-Within material-review/1.0'}), timeout=60) as r:
        allowed(r.geturl())
        if int(r.headers.get('Content-Length', '0')) > limit:
            raise ValueError('File exceeds download budget')
        data = r.read(limit + 1)
    if len(data) > limit:
        raise ValueError('File exceeds download budget')
    return data

def select(kind, payload, asset_id=None):
    # API map keys are not texture filename suffixes. Prefer the published
    # catalog names, while retaining the earlier exact aliases for cached fixtures.
    maps = {'hdri': ('hdri',)} if kind == 'sky' else {
        'base': ('Diffuse', 'diff'), 'normal': ('nor_gl',), 'rough': ('Rough', 'rough'),
    }
    result = []
    for name, keys in maps.items():
        try:
            key = next(key for key in keys if key in payload)
            choices = payload[key]['1k']
            fmt = 'hdr' if kind == 'sky' else next(x for x in ('jpg','png') if x in choices)
            record = choices[fmt]
            url = allowed(record['url'])
            size = record.get('size')
            if size is not None and (not isinstance(size,int) or size < 1 or size > LIMIT):
                raise ValueError('Unexpected asset size')
            result.append({'name': f'{kind}-{name}.{fmt}', 'url':url, 'size':size, 'md5':record.get('md5'), 'asset':asset_id if asset_id is not None else ASSETS[kind]})
        except (KeyError,StopIteration,TypeError) as e:
            raise ValueError(f'Missing {kind}/{name} 1k asset; expected keys: {keys}; available maps: {list(payload)}') from e
    return result

def sha(data):
    return hashlib.sha256(data).hexdigest()

def image_valid(data, suffix):
    return data.startswith(b'\xff\xd8\xff') if suffix=='jpg' else data.startswith(b'\x89PNG\r\n\x1a\n') if suffix=='png' else data.startswith((b'#?RADIANCE',b'#?RGBE'))

def decode_hdr(data):
    """Decode standard Radiance scanline RLE into RGBE bytes, preserving HDR range."""
    split=data.find(b'\n\n')
    if split<0 or b'FORMAT=32-bit_rle_rgbe' not in data[:split]: raise ValueError('Unsupported HDR header')
    end=data.find(b'\n',split+2); match=re.fullmatch(rb'-Y (\d+) \+X (\d+)',data[split+2:end])
    if not match: raise ValueError('Unsupported HDR orientation')
    h,w=map(int,match.groups())
    if not (8<=w<=2048 and 1<=h<=1024): raise ValueError('HDR dimensions outside review budget')
    off=end+1; out=bytearray()
    for _ in range(h):
        if data[off:off+4]!=bytes([2,2,w>>8,w&255]): raise ValueError('Unsupported HDR scanline')
        off+=4; channels=[]
        for _ in range(4):
            channel=bytearray()
            while len(channel)<w:
                if off>=len(data): raise ValueError('Truncated HDR')
                count=data[off];off+=1
                if count>128:
                    count-=128
                    if off>=len(data): raise ValueError('Truncated HDR run')
                    channel.extend(bytes([data[off]])*count);off+=1
                elif count:
                    if off+count>len(data): raise ValueError('Truncated HDR literal')
                    channel.extend(data[off:off+count]);off+=count
                else: raise ValueError('Zero HDR run')
                if len(channel)>w: raise ValueError('Oversized HDR run')
            channels.append(channel)
        out.extend(bytes(v for pixel in zip(*channels) for v in pixel))
    return w,h,bytes(out)

def cache_dir(root):
    p=root/'private-assets/raw-3d-models/sakura-dori-2024/materials-review'
    if p.resolve()!=p or subprocess.check_output(['git','ls-files','-z','--','private-assets/'],cwd=root): raise ValueError('Private path unsafe')
    if subprocess.run(['git','check-ignore','-q',str(p/'manifest.json')],cwd=root).returncode: raise ValueError('Private directory not ignored')
    return p

def acquire(p, download=False, assets=None):
    assets = ASSETS if assets is None else assets
    records=[r for kind,asset in assets.items() for r in select(kind,json.loads(fetch(API+asset,1024**2)),asset)]
    print(json.dumps(records,indent=2))
    if not download: return
    if sum(r['size'] or 0 for r in records)>TOTAL: raise ValueError('Catalog exceeds total budget')
    p.mkdir(parents=True,exist_ok=True); total=0
    for r in records:
        dst=p/r['name']
        if dst.is_symlink() or (dst.exists() and (not dst.is_file() or dst.stat().st_size>LIMIT)): raise ValueError('Unsafe or oversized cached asset')
        data=dst.read_bytes() if dst.exists() else fetch(r['url'],min(LIMIT,TOTAL-total))
        total+=len(data)
        if len(data)>LIMIT or total>TOTAL or not image_valid(data,dst.suffix[1:]): raise ValueError('Invalid or oversized asset')
        if r['size'] is not None and r['size']!=len(data): raise ValueError('Asset size mismatch')
        if r['md5'] and hashlib.md5(data).hexdigest()!=r['md5']: raise ValueError('Asset checksum mismatch')
        if not dst.exists():
            with dst.open('xb') as f: f.write(data)
        r.update(sha256=sha(data),bytes=len(data))
    body=(json.dumps({'source':'Poly Haven','license':'CC0','files':records},indent=2)+'\n').encode()
    dst=p/'manifest.json'
    if dst.is_symlink() or (dst.exists() and dst.read_bytes()!=body): raise ValueError('Different manifest exists; preserve it')
    if not dst.exists():
        with dst.open('xb') as f:f.write(body)
    print('Private materials verified:',len(records),'files;',total,'bytes')

def material_payload(p, kinds=('asphalt','pavement'), include_sky=True):
    manifest=p/'manifest.json'
    if manifest.resolve()!=manifest: raise ValueError('Unsafe manifest')
    rows=json.loads(manifest.read_text())['files']; result={}; total=0
    for r in rows:
        name=r['name']; match=re.fullmatch(r'(asphalt|pavement|grass|bark)-(base|normal|rough)\.(jpg|png)|sky-hdri\.hdr',name)
        if not match: raise ValueError('Unexpected material filename')
        dst=p/name
        if dst.resolve()!=dst or dst.stat().st_size>LIMIT: raise ValueError('Unsafe material file')
        data=dst.read_bytes();total+=len(data)
        if total>TOTAL or sha(data)!=r['sha256'] or not image_valid(data,dst.suffix[1:]): raise ValueError('Material hash/type mismatch')
        key=dst.stem
        if key in result: raise ValueError('Duplicate material')
        if key=='sky-hdri':
            w,h,rgba=decode_hdr(data);result[key]={'width':w,'height':h,'rgbe':base64.b64encode(rgba).decode()}
        else:
            mime='jpeg' if dst.suffix=='.jpg' else 'png';result[key]='data:image/'+mime+';base64,'+base64.b64encode(data).decode()
    expected={f'{kind}-{role}' for kind in kinds for role in ('base','normal','rough')}
    if include_sky: expected.add('sky-hdri')
    if set(result)!=expected: raise ValueError('Incomplete or unexpected material set')
    return result

if __name__=='__main__':
    import argparse
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--download',action='store_true')
    try: acquire(cache_dir(Path(__file__).resolve().parents[2]),a.parse_args().download)
    except (OSError,ValueError,KeyError) as e: raise SystemExit('Material acquisition stopped: '+str(e))
