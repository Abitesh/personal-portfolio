#!/usr/bin/env python3
"""Acquire bounded public PLATEAU building tiles and create a private LOD1 OBJ study.
No uploads, dependencies, Git operations or publication. No textures/LOD2 reconstruction.
"""
import argparse
import hashlib
import json
import math
import re
import sys
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

BBOX = (139.629, 35.453, 139.636, 35.459)  # proposed review crop, W,S,E,N
ORIGIN = (139.6325, 35.456)
CATALOG = 'https://api.plateauview.mlit.go.jp/datacatalog/citygml/r:' + ','.join(map(str, BBOX)) + '?types=bldg'
DATASET = 'https://www.geospatial.jp/ckan/dataset/plateau-14100-yokohama-shi-2024'
HOSTS = {'api.plateauview.mlit.go.jp', 'assets.cms.plateau.reearth.io'}
FILE_LIMIT = 80 * 1024**2
TOTAL_LIMIT = 240 * 1024**2
GML = '{http://www.opengis.net/gml}'
BLDG = '{http://www.opengis.net/citygml/building/2.0}'

def allowed(url):
    u = urlsplit(url)
    if u.scheme != 'https' or u.hostname not in HOSTS or u.username or u.password or u.port not in (None,443):
        raise ValueError('Unexpected source host; stop rather than follow an unreviewed URL')
    return url

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        allowed(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

OPENER = urllib.request.build_opener(SafeRedirect())

def fetch(url, limit):
    with OPENER.open(urllib.request.Request(allowed(url), headers={'User-Agent':'The-World-Within asset preparation/1.0'}), timeout=60) as r:
        allowed(r.geturl())
        size = r.headers.get('Content-Length')
        if size and int(size)>limit:
            raise ValueError('Download exceeds budget')
        data = r.read(limit+1)
        if len(data)>limit:
            raise ValueError('Download exceeds budget')
        return data

def select_tiles(payload):
    # The server returns CityGMLFilesResponse (cities + featureTypes),
    # despite the REST reference describing the individual city record.
    if isinstance(payload, dict) and 'cities' in payload:
        rows = payload['cities']
        if rows is None:
            rows = []
    elif isinstance(payload, list):
        rows = payload
    elif isinstance(payload, dict) and 'cityCode' in payload and 'files' in payload:
        rows = [payload]
    else:
        keys = sorted(payload) if isinstance(payload, dict) else []
        raise ValueError(f'Unexpected catalog response structure; top-level keys: {keys}')
    if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
        raise ValueError('Invalid catalog cities collection')
    available = sorted({(str(row.get('cityCode', '?')), str(row.get('year', '?'))) for row in rows})
    found = {}
    for row in rows:
        if str(row.get('cityCode')) != '14100' or str(row.get('year')) != '2024':
            continue
        for tile in row.get('files',{}).get('bldg',[]):
            code = str(tile.get('code',''))
            if not re.fullmatch(r'\d{6,10}',code) or int(tile.get('maxLod',0))<1:
                continue
            url = allowed(tile['url'])
            if not urlsplit(url).path.lower().endswith('.gml'):
                raise ValueError('Unexpected building file type')
            found[url] = {'code':code,'url':url,'fileSize':tile.get('fileSize')}
    tiles = sorted(found.values(),key=lambda x:(x['code'],x['url']))
    if not tiles or len(tiles)>8:
        raise ValueError(f'Expected 1–8 building tiles for Yokohama 2024; found {len(tiles)}. Catalog cities: {len(rows)}; city/year pairs: {available[:20]}. No fallback to another year.')
    known = [x['fileSize'] for x in tiles if isinstance(x['fileSize'],int)]
    if any(x>FILE_LIMIT for x in known) or sum(known)>TOTAL_LIMIT:
        raise ValueError('Catalog size exceeds budget; use a narrower reviewed crop')
    return tiles

def xyz(lat, lon, h):
    return ((lon-ORIGIN[0])*111320*math.cos(math.radians(ORIGIN[1])), h, -(lat-ORIGIN[1])*111320)

def read_polygons(data):
    # EPSG:6697 uses latitude, longitude, ellipsoidal/vertical height ordering in PLATEAU.
    if b'<!DOCTYPE' in data.upper() or b'<!ENTITY' in data.upper():
        raise ValueError('DTD/entities are not supported')
    root = ET.fromstring(data)
    env = root.find('.//'+GML+'Envelope')
    if env is None or not re.search(r'(?:[:/])6697$',env.get('srsName','')):
        raise ValueError('Only documented EPSG:6697 GML is supported; do not guess axis ordering')
    if env.get('srsDimension','3')!='3':
        raise ValueError('Expected a 3D envelope')
    stats={'buildings':0,'polygons':0,'skipped_polygons':0}; result=[]
    for building in root.iter(BLDG+'Building'):
        solid=building.find(BLDG+'lod1Solid')
        if solid is None: continue
        rings=[]
        for poly in solid.iter(GML+'Polygon'):
            if poly.find(GML+'interior') is not None:
                stats['skipped_polygons']+=1;continue
            ring=poly.find(GML+'exterior/'+GML+'LinearRing/'+GML+'posList')
            if ring is None or not ring.text or ring.get('srsDimension','3')!='3':
                stats['skipped_polygons']+=1;continue
            vals=list(map(float,ring.text.split()))
            if len(vals)%3 or not all(math.isfinite(v) for v in vals):
                raise ValueError('Malformed coordinates')
            pts=list(zip(vals[::3],vals[1::3],vals[2::3]))
            if pts and pts[0]==pts[-1]:pts.pop()
            if len(set(pts))<3: continue
            if any(not (34<lat<37 and 138<lon<141 and -100<h<1000) for lat,lon,h in pts):
                raise ValueError('Coordinate order/range unexpected')
            rings.append(pts)
        if not rings: continue
        pts=[p for ring in rings for p in ring]; lat=sum(p[0] for p in pts)/len(pts);lon=sum(p[1] for p in pts)/len(pts)
        if not (BBOX[0]<=lon<=BBOX[2] and BBOX[1]<=lat<=BBOX[3]):continue
        stats['buildings']+=1;stats['polygons']+=len(rings)
        result.extend([[xyz(*p) for p in ring] for ring in rings])
    return result,stats

def write_obj(path, polygons):
    if not polygons: raise ValueError('No supported LOD1 polygons in crop; no empty model written')
    with path.open('x',encoding='utf-8') as f:
        f.write('# Private PLATEAU Yokohama 2024 derivative, untextured LOD1 review only\n# Source: '+DATASET+'\n# Coordinates: local approximate metres, X east Y up Z south; source heights retained.\n')
        offset=1
        for ring in polygons:
            for x,y,z in ring:f.write(f'v {x:.4f} {y:.4f} {z:.4f}\n')
            f.write('f '+' '.join(map(str,range(offset,offset+len(ring))))+'\n');offset+=len(ring)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--download',action='store_true',help='Download selected public GML tiles and create private review OBJ')
    args=parser.parse_args()
    root=Path(__file__).resolve().parents[2]
    private=root/'private-assets'; cache=private/'raw-3d-models'/'sakura-dori-2024'
    if private.resolve()!=private or cache.resolve()!=cache:
        raise ValueError('Private cache path must not contain symlinks')
    import subprocess
    if subprocess.check_output(['git','ls-files','--','private-assets/'],cwd=root,text=True).strip():
        raise ValueError('Private paths tracked; stop')
    if subprocess.run(['git','check-ignore','-q','private-assets/raw-3d-models/sakura-dori-2024/model.obj'],cwd=root).returncode:
        raise ValueError('Private cache is not ignored; stop')
    payload=json.loads(fetch(CATALOG,4*1024**2));tiles=select_tiles(payload)
    print(json.dumps(tiles,indent=2,ensure_ascii=False))
    if not args.download:
        print('Catalog only; use --download to prepare private OBJ. No asset files written.');return
    if cache.exists(): raise ValueError(f'Cache already exists: {cache}. Preserve it; inspect before rerunning.')
    cache.mkdir(parents=True)
    total=0; all_polys=[]; reports=[]
    for i,tile in enumerate(tiles):
        data=fetch(tile['url'],min(FILE_LIMIT,TOTAL_LIMIT-total));total+=len(data)
        path=cache/f'{tile["code"]}-{i}.gml';path.write_bytes(data)
        polygons,stats=read_polygons(data);all_polys.extend(polygons)
        reports.append({**tile,'file':path.name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),**stats})
    write_obj(cache/'model.obj',all_polys)
    (cache/'provenance.json').write_text(json.dumps({'dataset':DATASET,'catalog':CATALOG,'bbox':BBOX,'origin':ORIGIN,'review_only':True,'license_status':'Exact dataset terms and source textures not independently retrieved; confirm before publishing. No textures exported.','files':reports},indent=2)+'\n')
    print(f'Prepared {len(all_polys)} LOD1 polygons in {cache}/model.obj; review only. No website/public asset modified.')

if __name__=='__main__':
    try: main()
    except (ValueError,OSError,ET.ParseError,KeyError,TypeError) as exc:
        print(f'Asset preparation stopped: {exc}',file=sys.stderr);sys.exit(1)
