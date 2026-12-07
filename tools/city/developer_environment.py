"""Exact-name, hash-checked private Developer review resources. No arbitrary path serving."""
from __future__ import annotations
import hashlib
import json
import subprocess
from pathlib import Path

IDS = ('gate-frame','gate-left','gate-right','garden','stones','lantern','maple-left','maple-right','grass','house','house-left','house-right','interior','garden-character','interior-character','asanoha','seigaiha','shippo','kikko','sayagata','kagome','ground','washi','cedar')
REL = Path('private-assets/developer/environment-runtime')
SPATIAL_REL = Path('private-assets/developer/environment-spatial')
INTERIOR_REL = Path('private-assets/developer/environment-interior')
INTERIOR_IDS = ('genkan-plate', 'getabako', 'bonsai', 'paper-lantern',
                'slippers-ash', 'slippers-sage', 'slippers-clay')

def safe_file(root: Path, relative: Path, limit: int) -> bytes:
    if relative.is_absolute() or '..' in relative.parts:
        raise ValueError('invalid path')
    p = root
    for part in relative.parts:
        p = p / part
        if p.is_symlink():
            raise ValueError('symlink rejected')
    if not p.is_file() or p.stat().st_size > limit:
        raise ValueError(f'missing or oversized resource: {relative}')
    if subprocess.run(['git','-C',str(root),'check-ignore','-q','--',str(relative)],check=False).returncode != 0:
        raise ValueError(f'private file must be ignored: {relative}')
    return p.read_bytes()

def rect(value):
    if not isinstance(value,list) or len(value)!=4 or any(type(v) not in (int,float) or not 0<=v<=1 for v in value) or min(value[2:])<=0 or value[0]+value[2]>1.001 or value[1]+value[3]>1.001:
        raise ValueError('invalid registration rectangle')
    return value

def image_routes(root, relative, entries, ids):
    if not isinstance(entries,dict) or set(entries)!=set(ids):
        raise ValueError('invalid asset inventory')
    routes={}
    for id in ids:
        item=entries[id]; name=id+'.webp'
        if item['filename']!=name: raise ValueError('invalid asset name')
        body=safe_file(root,relative/name,32*1024**2)
        if len(body)<16 or body[:4]!=b'RIFF' or body[8:12]!=b'WEBP' or len(body)!=item['bytes'] or hashlib.sha256(body).hexdigest()!=item['sha256']:
            raise ValueError(f'invalid WebP or checksum: {id}')
        routes['/developer/'+name]=body
    return routes


def developer_routes(root: Path, relative: Path | None = None) -> dict[str, bytes]:
    relative = relative or (SPATIAL_REL if (root / SPATIAL_REL).exists() else REL)
    data=json.loads(safe_file(root,relative/'manifest.json',1024**2))
    version = 2 if relative == SPATIAL_REL else 1
    if data.get('version')!=version or data.get('correctedStonesConfirmed') is not True:
        raise ValueError('unconfirmed stepping stone version')
    cfg={k:rect(data[k]) for k in ('gate','house','gardenCharacter','interiorCharacter')}
    canvas=data['canvas']
    if not isinstance(canvas,list) or len(canvas)!=2 or any(type(v) is not int or not 1<=v<=8192 for v in canvas):
        raise ValueError('invalid common canvas')
    routes=image_routes(root,relative,data['assets'],IDS)
    ids=IDS
    overlay = root / INTERIOR_REL
    if version == 2 and (overlay.exists() or overlay.is_symlink()):
        interior=json.loads(safe_file(root,INTERIOR_REL/'manifest.json',1024**2))
        if interior.get('version') != 1:
            raise ValueError('invalid Developer interior version')
        routes.update(image_routes(root,INTERIOR_REL,interior['assets'],INTERIOR_IDS))
        version = 3
        ids = IDS + INTERIOR_IDS
    routes['/developer/index.json']=json.dumps({**cfg,'canvas':canvas,'assets':list(ids),'version':version},separators=(',',':')).encode()
    return routes
