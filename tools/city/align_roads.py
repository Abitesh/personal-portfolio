#!/usr/bin/env python3
"""Private road/building plan overlay. No public writes, terrain or final camera placement."""
from __future__ import annotations
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit

from prepare import BBOX, CATALOG, GML, ORIGIN, allowed, fetch, xyz
from convert_review import SOURCE_SHA, PROVENANCE_SHA, parse_obj

TRAN = '{http://www.opengis.net/citygml/transportation/2.0}'
ROAD_CATALOG = CATALOG.replace('?types=bldg', '?types=tran')
LIMIT = 80 * 1024**2
TOTAL = 160 * 1024**2
GLB_SHA = '684e7632f6e42f6aab12282d421a0549f9e7066fb2424b991d4a904b3f12c52f'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def road_tiles(payload):
    rows = payload.get('cities') if isinstance(payload, dict) and 'cities' in payload else payload
    if isinstance(rows, dict) and 'cityCode' in rows:
        rows = [rows]
    if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
        raise ValueError('Unexpected road catalog envelope')
    found = {}
    for row in rows:
        if str(row.get('cityCode')) != '14100' or str(row.get('year')) != '2024':
            continue
        for tile in (row.get('files') or {}).get('tran', []) or []:
            code = str(tile.get('code', ''))
            url = allowed(tile['url'])
            if not re.fullmatch(r'\d{6,10}', code) or '/udx/tran/' not in urlsplit(url).path or not urlsplit(url).path.lower().endswith('.gml'):
                raise ValueError('Unexpected road tile identity/type')
            size = tile.get('fileSize')
            if isinstance(size, int) and not 0 <= size <= LIMIT:
                raise ValueError('Road tile exceeds budget')
            found[url] = {'code': code, 'url': url, 'fileSize': size}
    tiles = sorted(found.values(), key=lambda t: (t['code'], t['url']))
    if not 1 <= len(tiles) <= 8:
        pairs = sorted({(str(row.get('cityCode')), str(row.get('year'))) for row in rows})
        raise ValueError(f'Expected 1–8 Yokohama 2024 road tiles, found {len(tiles)}; catalog city/year: {pairs[:20]}')
    if sum(t['fileSize'] for t in tiles if isinstance(t['fileSize'], int)) > TOTAL:
        raise ValueError('Road catalog exceeds total budget')
    return tiles


def area(ring):
    return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(ring,ring[1:]+ring[:1])))/2


def read_road_plan(data):
    if b'<!DOCTYPE' in data.upper() or b'<!ENTITY' in data.upper():
        raise ValueError('DTD/entities are not supported')
    root = ET.fromstring(data)
    env = root.find('.//'+GML+'Envelope')
    if env is None:
        raise ValueError('No road coordinate envelope')
    crs = env.get('srsName','')
    if not re.search(r'(?:[:/])(?:6697|6668)$',crs):
        raise ValueError(f'Unsupported road CRS: {crs}')
    default_dim = int(env.get('srsDimension','3' if crs.endswith('6697') else '2'))
    if default_dim not in (2,3) or (crs.endswith('6668') and default_dim != 2):
        raise ValueError('Unsupported road coordinate dimension')
    def parse_ring(node):
        pos = node.find(GML+'LinearRing/'+GML+'posList') if node is not None else None
        if pos is None or not pos.text:
            raise ValueError('Unsupported road ring encoding')
        dim = int(pos.get('srsDimension',str(default_dim)))
        if dim not in (2,3) or (crs.endswith('6668') and dim != 2):
            raise ValueError('Unsupported road ring dimension')
        vals = list(map(float,pos.text.split()))
        if len(vals)%dim or not all(map(math.isfinite,vals)):
            raise ValueError('Malformed road coordinates')
        coords=[]
        for i in range(0,len(vals),dim):
            lat,lon=vals[i:i+2]
            if not (34<lat<37 and 138<lon<141):
                raise ValueError('Unexpected road coordinate order/range')
            x,_,z=xyz(lat,lon,0)
            coords.append((x,z))
        if coords and coords[0]==coords[-1]:coords.pop()
        if len(set(coords))<3 or area(coords)<.001:
            raise ValueError('Degenerate road ring')
        return coords
    lo=xyz(BBOX[1],BBOX[0],0); hi=xyz(BBOX[3],BBOX[2],0)
    records=[]; stats={'road_features':0,'polygons':0,'skipped':0,'outside_crop':0,'named_features':[]}
    for feature in root.iter(TRAN+'Road'):
        surface=feature.find(TRAN+'lod1MultiSurface')
        if surface is None:continue
        stats['road_features']+=1
        names=[n.text.strip() for n in feature.findall(GML+'name') if n.text and n.text.strip()]
        selected=False
        for poly in surface.iter(GML+'Polygon'):
            # Skip unhandled encodings only; malformed CRS/order fails closed.
            exterior=poly.find(GML+'exterior')
            all_rings=[exterior,*poly.findall(GML+'interior')]
            if any(n is None or n.find(GML+'LinearRing/'+GML+'posList') is None for n in all_rings):
                stats['skipped']+=1;continue
            rings=[parse_ring(n) for n in all_rings]
            xs,zs=zip(*rings[0])
            if max(xs)<lo[0] or min(xs)>hi[0] or max(zs)<hi[2] or min(zs)>lo[2]:
                stats['outside_crop']+=1;continue
            records.append(rings);stats['polygons']+=1;selected=True
        if selected:stats['named_features'].extend(names)
    stats['named_features']=sorted(set(stats['named_features']))
    return records,stats


def plan_svg(vertices,faces,roads):
    # Horizontal projection only, deliberately no terrain/elevation claims.
    west,_,south=xyz(BBOX[1],BBOX[0],0);east,_,north=xyz(BBOX[3],BBOX[2],0)
    width=east-west; height=south-north
    pad=35
    def path(rings):
        return ' '.join('M'+' L'.join(f'{x-west:.2f} {z-north:.2f}' for x,z in ring)+' Z' for ring in rings)
    parts=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad-35} {width+2*pad:.2f} {height+2*pad+70:.2f}">',
        '<title>Yokohama 2024 road/building overlay — private plan review</title>',
        f'<rect x="{-pad}" y="{-pad-35}" width="{width+2*pad:.2f}" height="{height+2*pad+70:.2f}" fill="#faf9f6"/>',
        '<text x="0" y="-44" font-size="17" font-family="sans-serif" font-weight="bold">YOKOHAMA 2024 · PLAN REVIEW</text>',
        '<text x="0" y="-23" font-size="10" font-family="sans-serif">North up · local approximate metres · no verified sidewalk or elevation</text>',
        f'<defs><clipPath id="crop"><rect width="{width:.3f}" height="{height:.3f}"/></clipPath></defs>',
        f'<rect width="{width:.3f}" height="{height:.3f}" fill="#eceff1" stroke="#8d969c"/>',
        '<g clip-path="url(#crop)" fill="#d9b0bf" stroke="#a76f88" stroke-width=".45" fill-rule="evenodd">']
    parts.extend(f'<path d="{path(rings)}"/>' for rings in roads)
    parts.append('</g><g clip-path="url(#crop)" fill="#819cac" stroke="#526e7f" stroke-width=".25">')
    for face in faces:
        ring=[(vertices[i][0],vertices[i][2]) for i in face]
        if area(ring)>.001:parts.append(f'<path d="{path([ring])}"/>')
    parts.extend(['</g>',f'<path d="M 0 {height+15:.2f} h 50" stroke="#20242d" stroke-width="2"/>',
        f'<text x="55" y="{height+18:.2f}" font-family="sans-serif" font-size="10">50 m</text>',
        f'<text x="0" y="{height+35:.2f}" font-family="sans-serif" font-size="10" fill="#526e7f">Blue: building projection · Pink: LOD1 road surfaces</text>',
        f'<text x="0" y="{height+51:.2f}" font-family="sans-serif" font-size="9">Source: Project PLATEAU, Yokohama 2024; processed; private review only.</text>','</svg>'])
    return '\n'.join(parts)+'\n'


def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--download',action='store_true');args=ap.parse_args()
    root=Path(__file__).resolve().parents[2]; cache=root/'private-assets/raw-3d-models/sakura-dori-2024';out=cache/'road-alignment'
    if cache.resolve()!=cache or out.resolve()!=out:raise ValueError('Unexpected symlink')
    if subprocess.check_output(['git','ls-files','-z','--','private-assets/'],cwd=root):raise ValueError('Private assets tracked')
    if subprocess.run(['git','check-ignore','-q',str(out/'road-alignment.svg')],cwd=root).returncode:raise ValueError('Private output not ignored')
    for filename,expected in [('model.obj',SOURCE_SHA),('provenance.json',PROVENANCE_SHA),('model-review.glb',GLB_SHA)]:
        p=cache/filename
        if p.is_symlink() or sha(p.read_bytes())!=expected:raise ValueError(f'Unexpected source: {filename}')
    tiles=road_tiles(json.loads(fetch(ROAD_CATALOG,4*1024**2)))
    print(json.dumps(tiles,indent=2))
    if not args.download:print('Catalog only. No files written.');return
    if out.exists():raise ValueError('Road-alignment output already exists; preserve it for review')
    # Stage only private files; publish the complete review folder, never a partial output.
    work=Path(tempfile.mkdtemp(prefix='.road-alignment-',dir=cache));total=0;roads=[];reports=[]
    try:
        for i,tile in enumerate(tiles):
            if total>=TOTAL:raise ValueError('Total road download budget exhausted')
            data=fetch(tile['url'],min(LIMIT,TOTAL-total));total+=len(data)
            name=f'{tile["code"]}-{i}.gml';(work/name).write_bytes(data)
            polys,stats=read_road_plan(data);roads.extend(polys)
            reports.append({**tile,'file':name,'bytes':len(data),'sha256':sha(data),**stats})
        if not roads:raise ValueError('No supported LOD1 road polygons in crop')
        vertices,faces=parse_obj((cache/'model.obj').read_bytes())
        (work/'road-alignment.svg').write_text(plan_svg(vertices,faces,roads),encoding='utf-8')
        report={'review_only':True,'source_model_sha256':SOURCE_SHA,'origin':ORIGIN,'bbox':BBOX,'road_polygons':len(roads),'download_bytes':total,'files':reports,'limitations':['Road projection is 2D; ground elevation and exact sidewalk boundaries not established.','No verified camera corridor yet; missing roads/holes/XLinks possible.','No website or public asset modified.']}
        (work/'road-alignment.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
        if out.exists():raise ValueError('Output appeared during preparation; stop')
        work.rename(out)
        print(json.dumps(report,indent=2,ensure_ascii=False));print(f'Private plan: {out}/road-alignment.svg')
    finally:
        if work.exists():shutil.rmtree(work)


if __name__=='__main__':
    try:main()
    except (ValueError,OSError,KeyError,TypeError,ET.ParseError) as exc:raise SystemExit(f'Road alignment stopped: {exc}')
