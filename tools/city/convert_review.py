"""Deterministic, offline LOD1 OBJ -> GLB inspection derivative. No public writes."""
from __future__ import annotations
import argparse
import hashlib
import json
import math
from pathlib import Path
import struct

SOURCE_SHA = 'a8730c6521fb1df2701f88692826df4f4f3c7cf5e534a3e026ab02e6921ef74d'
PROVENANCE_SHA = '2658e613febaa90014bc86fffdc13116eda5ed5a8ea10951d9fdd5a7a39f865f'
DATASET = 'https://www.geospatial.jp/ckan/dataset/plateau-14100-yokohama-shi-2024'
POLICY = 'https://www.mlit.go.jp/plateau/site-policy/'
EPS = 1e-8


def parse_obj(data):
    vertices, faces = [], []
    for line in data.decode('utf-8').splitlines():
        row = line.split()
        if not row or row[0].startswith('#'):
            continue
        if row[0] == 'v' and len(row) == 4:
            point = tuple(map(float, row[1:]))
            if not all(map(math.isfinite, point)):
                raise ValueError('Nonfinite vertex')
            vertices.append(point)
        elif row[0] == 'f' and len(row) >= 4:
            face = [int(i) - 1 for i in row[1:]]
            if any(i < 0 or i >= len(vertices) for i in face) or len(set(face)) != len(face):
                raise ValueError('Invalid face indices')
            faces.append(face)
        else:
            raise ValueError(f'Unsupported OBJ directive: {row[0]}')
    if not vertices or not faces:
        raise ValueError('Empty model')
    return vertices, faces


def cross(a,b,c):
    return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])


def triangulate(points):
    # Newell normal and dominant-axis projection preserve planar face winding.
    n = [0.,0.,0.]
    for a,b in zip(points, points[1:]+points[:1]):
        n[0] += a[1]*b[2]-a[2]*b[1]
        n[1] += a[2]*b[0]-a[0]*b[2]
        n[2] += a[0]*b[1]-a[1]*b[0]
    length = math.sqrt(sum(x*x for x in n))
    if length <= EPS:
        raise ValueError('Degenerate polygon')
    normal = tuple(x/length for x in n)
    if max(abs(sum((p[i]-points[0][i])*normal[i] for i in range(3))) for p in points) > .005:
        raise ValueError('Nonplanar polygon (over 5 mm)')
    drop = max(range(3),key=lambda i:abs(n[i]))
    q = [tuple(p[i] for i in range(3) if i != drop) for p in points]
    order = list(range(len(q)))
    # Remove straight-line intermediate vertices, never reproject or move points.
    changed = True
    while changed and len(order)>3:
        changed=False
        for k,i in enumerate(order):
            a,b,c = q[order[k-1]],q[i],q[order[(k+1)%len(order)]]
            if abs(cross(a,b,c)) <= EPS and sum((b[j]-a[j])*(b[j]-c[j]) for j in range(2)) <= EPS:
                order.pop(k); changed=True; break
    area = sum(q[a][0]*q[b][1]-q[b][0]*q[a][1] for a,b in zip(order,order[1:]+order[:1]))/2
    sign = 1 if area>0 else -1
    if abs(area)<=EPS: raise ValueError('Zero projected area')
    triangles=[]
    while len(order)>3:
        for k,b in enumerate(order):
            a,c=order[k-1],order[(k+1)%len(order)]
            if sign*cross(q[a],q[b],q[c])<=EPS: continue
            if any(all(sign*cross(q[u],q[v],q[j])>=-EPS for u,v in ((a,b),(b,c),(c,a))) for j in order if j not in (a,b,c)):
                continue
            triangles.append((a,b,c)); order.pop(k); break
        else: raise ValueError('Cannot triangulate polygon safely')
    triangles.append(tuple(order))
    areas=[sign*cross(q[a],q[b],q[c])/2 for a,b,c in triangles]
    if min(areas)<=EPS or not math.isclose(sum(areas),abs(area),rel_tol=1e-8,abs_tol=1e-7):
        raise ValueError('Triangulation failed area/winding check')
    return triangles,normal


def convert(data):
    vertices,faces=parse_obj(data)
    positions=[]; normals=[]; indices=[]
    # Keep hard edges between polygons; use flat normals and indexed triangles within each face.
    for number,face in enumerate(faces,1):
        points=[vertices[i] for i in face]
        try: triangles,normal=triangulate(points)
        except ValueError as exc: raise ValueError(f'Face {number}: {exc}') from exc
        offset=len(positions)
        positions.extend(points); normals.extend([normal]*len(points))
        indices.extend(offset+i for tri in triangles for i in tri)
    lo=[min(p[i] for p in positions) for i in range(3)]
    hi=[max(p[i] for p in positions) for i in range(3)]
    raw=[struct.pack('<'+'f'*(len(positions)*3),*(x for p in positions for x in p)),struct.pack('<'+'f'*(len(normals)*3),*(x for p in normals for x in p)),struct.pack('<'+'I'*len(indices),*indices)]
    offsets=[0,len(raw[0]),len(raw[0])+len(raw[1])]
    binary=b''.join(raw)
    meta={'asset':{'version':'2.0','generator':'The World Within / offline LOD1 review converter','copyright':'Source: Project PLATEAU, Yokohama 2024; converted and triangulated; review only.'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':'Yokohama LOD1 — review only'}],'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1},'indices':2,'material':0}]}],'materials':[{'name':'Neutral review material','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[.74,.78,.80,1],'metallicFactor':0,'roughnessFactor':.85}}],'buffers':[{'byteLength':len(binary)}],'bufferViews':[{'buffer':0,'byteOffset':o,'byteLength':len(r),'target':34963 if i==2 else 34962} for i,(o,r) in enumerate(zip(offsets,raw))],'accessors':[{'bufferView':0,'componentType':5126,'count':len(positions),'type':'VEC3','min':lo,'max':hi},{'bufferView':1,'componentType':5126,'count':len(normals),'type':'VEC3'},{'bufferView':2,'componentType':5125,'count':len(indices),'type':'SCALAR','min':[min(indices)],'max':[max(indices)]}],'extras':{'reviewOnly':True,'source':DATASET,'policy':POLICY,'coordinates':'metres, X east Y up Z south; elevations unchanged'}}
    js=json.dumps(meta,separators=(',',':'),ensure_ascii=True).encode(); js+=b' '*(-len(js)%4)
    glb=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(binary))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    report={'source_sha256':hashlib.sha256(data).hexdigest(),'glb_sha256':hashlib.sha256(glb).hexdigest(),'source_polygons':len(faces),'source_vertices':len(vertices),'unique_source_positions':len(set(vertices)),'triangles':len(indices)//3,'bounds_min_m':lo,'bounds_max_m':hi,'glb_bytes':len(glb),'review_only':True,'source':DATASET,'policy':POLICY,'limitations':['Untextured LOD1; no road, terrain, vegetation or building IDs in OBJ.','Six source polygons skipped upstream.','Original face orientation retained; double-sided review material.','Dataset-specific rights and cinematic placement not approved.']}
    return glb,report


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[2]); args=parser.parse_args()
    root=args.repo.resolve(); folder=root/'private-assets/raw-3d-models/sakura-dori-2024'
    if folder.resolve()!=folder or any((folder/n).is_symlink() for n in ('model.obj','provenance.json','model-review.glb','geometry-review.json')): raise SystemExit('Unexpected symlink; stop')
    data=(folder/'model.obj').read_bytes(); provenance_bytes=(folder/'provenance.json').read_bytes(); provenance=json.loads(provenance_bytes)
    if hashlib.sha256(data).hexdigest()!=SOURCE_SHA or hashlib.sha256(provenance_bytes).hexdigest()!=PROVENANCE_SHA or provenance.get('dataset')!=DATASET or provenance.get('review_only') is not True: raise SystemExit('Unexpected source model or provenance; stop')
    glb,report=convert(data)
    report['source_building_records']=sum(f['buildings'] for f in provenance['files']); report['upstream_skipped_polygons']=sum(f['skipped_polygons'] for f in provenance['files'])
    outputs={'model-review.glb':glb,'geometry-review.json':(json.dumps(report,indent=2)+'\n').encode()}
    for name,body in outputs.items():
        p=folder/name
        if p.exists() and p.read_bytes()!=body: raise SystemExit(f'Existing different output: {name}; stop')
    for name,body in outputs.items():
        p=folder/name
        if not p.exists():
            with p.open('xb') as file: file.write(body)
    print(json.dumps(report,indent=2)); print('Private review outputs only; no website asset changed.')

if __name__=='__main__': main()
