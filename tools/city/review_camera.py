"""Private offline camera review using the verified Yokohama LOD1 model and plan."""
from __future__ import annotations
import base64
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

from convert_review import parse_obj, triangulate, SOURCE_SHA
from prepare import xyz, BBOX

SVG_SHA = '0a727fc1846615ce17937afc28f809fbf6d0da0fddddc17c5f672cb393d4a911'
REPORT_SHA = '9a4fec30b41fd04a06dd92f2e3f31eb483b1a93a5d3dc0a236cf1b2a9a5b3eeb'
GROUND = 3.45  # Review reference plane ONLY, not surveyed road/sidewalk height.
NS = '{http://www.w3.org/2000/svg}'
WEST, _, SOUTH = xyz(BBOX[1], BBOX[0], 0)
EAST, _, NORTH = xyz(BBOX[3], BBOX[2], 0)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def plan_to_local(p, y):
    return [p[0] + WEST, y, p[1] + NORTH]


def add(a, b, scale):
    return [a[i] + scale * b[i] for i in range(2)]


def camera_keys():
    f = [3 / math.sqrt(13), -2 / math.sqrt(13)]
    n = [-2 / math.sqrt(13), -3 / math.sqrt(13)]
    center = [450., 360.]
    anchor = add(center, n, 9)
    walk = add(anchor, f, -8)
    rows = [(0, add(center, f, 120), 330, [230., 380.], 70),
            (.10, add(center, f, 98), 220, [270., 405.], 45),
            (.23, add(center, f, 65), 100, [370., 410.], 14),
            (.37, add(anchor, f, 16), 18, walk, 1),
            (.47, add(anchor, f, 4), .65, anchor, .4),
            (.58, add(anchor, f, 2.7), 1.68, anchor, 1.68)]
    return ([{'at': t, 'position': plan_to_local(p, GROUND+h),
              'target': plan_to_local(q, GROUND+look)} for t,p,h,q,look in rows],
            [plan_to_local(walk, GROUND), plan_to_local(anchor, GROUND)])


def cross(a, b, c):
    return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])


def point_segment(p, a, b):
    d = [b[i]-a[i] for i in range(2)]
    den = sum(x*x for x in d)
    t = max(0., min(1., sum((p[i]-a[i])*d[i] for i in range(2))/den)) if den else 0.
    return math.hypot(*(p[i]-a[i]-t*d[i] for i in range(2)))


def contains(p, ring):
    inside = False
    for a,b in zip(ring, ring[1:]+ring[:1]):
        if point_segment(p,a,b) < 1e-8:
            return True
        if (a[1]>p[1]) != (b[1]>p[1]) and p[0] < a[0]+(p[1]-a[1])*(b[0]-a[0])/(b[1]-a[1]):
            inside = not inside
    return inside


def segment_distance(a,b,c,d):
    # Proper crossings; endpoint-to-segment distances also cover collinear/touching cases.
    if cross(a,b,c)*cross(a,b,d)<0 and cross(c,d,a)*cross(c,d,b)<0:
        return 0.
    return min(point_segment(a,c,d),point_segment(b,c,d),point_segment(c,a,b),point_segment(d,a,b))


def clearance(a,b,rings):
    best = math.inf
    for ring in rings:
        if contains(a,ring) or contains(b,ring):
            return 0.
        for c,d in zip(ring,ring[1:]+ring[:1]):
            best = min(best,segment_distance(a,b,c,d))
    return best


def parse_plan(data):
    # Only use the pinned, locally generated SVG; interpret numeric path geometry, never scripts.
    root = ET.fromstring(data)
    groups = root.findall(NS+'g')
    if len(groups) != 2:
        raise ValueError('Unexpected alignment plan groups')
    def rings(path):
        result = []
        for segment in re.findall(r'M([^Z]+)Z', path):
            coords = list(map(float, re.findall(r'-?\d+(?:\.\d+)?', segment)))
            if len(coords)<6 or len(coords)%2:
                raise ValueError('Invalid plan ring')
            result.append([(coords[i]+WEST, coords[i+1]+NORTH) for i in range(0,len(coords),2)])
        if not result:
            raise ValueError('Missing plan rings')
        return result
    road = [rings(p.attrib['d']) for p in groups[0].findall(NS+'path')]
    buildings = [r for p in groups[1].findall(NS+'path') for r in rings(p.attrib['d'])]
    return road, buildings


def make_review(model, plan, report, template):
    if sha(model)!=SOURCE_SHA or sha(plan)!=SVG_SHA or sha(report)!=REPORT_SHA:
        raise ValueError('Source hash mismatch; do not use stale alignment')
    meta = json.loads(report)
    if meta['source_model_sha256']!=SOURCE_SHA or meta['road_polygons']!=54 or not meta['review_only']:
        raise ValueError('Unexpected road provenance')
    vertices, faces = parse_obj(model)
    roads, buildings = parse_plan(plan)
    keys, walk = camera_keys()
    flat = lambda p: (p[0],p[2])
    mins = [clearance(flat(a['position']),flat(b['position']),buildings) for a,b in zip(keys,keys[1:])]
    walk_min = clearance(flat(walk[0]),flat(walk[1]),buildings)
    if min(mins+[walk_min])<2:
        raise ValueError('Projected building clearance below review threshold')
    # Conservative exact segment tests on the rounded plan, not a 3D collision proof.
    data = {'keys':keys,'walk':walk,'ground':GROUND,'bounds':[WEST,EAST,NORTH,SOUTH],
            'clearance':min(mins),'walkClearance':walk_min,'plan':base64.b64encode(plan).decode(),
            'vertices':[], 'normals':[], 'roadLines':[]}
    for face in faces:
        points = [vertices[i] for i in face]
        triangles, normal = triangulate(points)
        for tri in triangles:
            for i in tri:
                data['vertices'].extend(points[i])
                data['normals'].extend(normal)
    for road in roads:
        for ring in road:
            for a,b in zip(ring,ring[1:]+ring[:1]):
                data['roadLines'].extend([a[0],GROUND+.025,a[1],b[0],GROUND+.025,b[1]])
    report_out = {'review_only':True,'source_model_sha256':SOURCE_SHA,'source_plan_sha256':SVG_SHA,
                  'triangles':len(data['vertices'])//9,'road_polygons':len(roads),
                  'projected_building_polygons':len(buildings),
                  'min_camera_clearance_m':round(min(mins),3),'min_walk_clearance_m':round(walk_min,3),
                  'segment_clearance_m':[round(x,3) for x in mins],
                  'ground_reference_m':GROUND,'camera_keys':keys,'walk_endpoints':walk,
                  'limitations':['Provisional corridor in unnamed road map; no verified sidewalk.',
                                 'Horizontal clearance only, from rounded projected surfaces, not full 3D collisions.',
                                 'Assumed flat ground; no terrain, trees, vehicles, or final character.',
                                 'Private review, not deployment or final asset approval.']}
    if template.count('/*__REVIEW_DATA__*/')!=1:
        raise ValueError('Unexpected template')
    return template.replace('/*__REVIEW_DATA__*/',json.dumps(data,separators=(',',':'))), report_out


def main():
    root = Path(__file__).resolve().parents[2]
    cache = root/'private-assets/raw-3d-models/sakura-dori-2024'
    out = cache/'camera-review'
    if cache.resolve()!=cache or out.resolve()!=out:
        raise SystemExit('Unexpected symlink')
    if subprocess.check_output(['git','ls-files','-z','--','private-assets/'],cwd=root):
        raise SystemExit('Private assets tracked')
    if subprocess.run(['git','check-ignore','-q',str(out/'camera-review.html')],cwd=root).returncode:
        raise SystemExit('Private output not ignored')
    inputs = [cache/'model.obj',cache/'road-alignment/road-alignment.svg',cache/'road-alignment/road-alignment.json']
    if any(p.resolve()!=p or not p.is_file() for p in inputs):
        raise SystemExit('Missing or unexpected private input')
    template = Path(__file__).with_name('camera_review.html').read_text()
    html, report = make_review(*(p.read_bytes() for p in inputs),template)
    outputs = {'camera-review.html':html.encode(), 'camera-review.json':(json.dumps(report,indent=2)+'\n').encode()}
    out.mkdir(exist_ok=True)
    for name,body in outputs.items():
        p = out/name
        if p.is_symlink() or (p.exists() and p.read_bytes()!=body):
            raise SystemExit('Different review output exists; preserve it')
    for name,body in outputs.items():
        p = out/name
        if not p.exists():
            with p.open('xb') as file:
                file.write(body)
    print(json.dumps(report,indent=2))
    print('Private browser study:',out/'camera-review.html')


if __name__=='__main__':
    main()
