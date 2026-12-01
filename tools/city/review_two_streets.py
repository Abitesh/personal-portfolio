"""Private two-street camera/ambient blocking revision; no external assets or network."""
from __future__ import annotations
import json
import math
import subprocess
from pathlib import Path
from review_camera import (make_review, parse_plan, camera_keys, clearance, contains,
                           plan_to_local, add, GROUND)
from review_environment import environment

F = (2 / math.sqrt(13), 3 / math.sqrt(13))
L = (3 / math.sqrt(13), -2 / math.sqrt(13))
JUNCTION = (357., 218.)


def street_point(street, distance, offset=0, height=0):
    forward, sideways = (F, L) if street == 'urban' else (L, F)
    return plan_to_local(add(add(JUNCTION, forward, distance), sideways, offset), GROUND + height)


def layout():
    u = lambda s, o=8, h=0: street_point('urban', s, o, h)
    b = lambda s, o=3, h=0: street_point('sakura', s, o, h)
    original, _ = camera_keys()
    def key(at, position, target):
        return dict(at=at, position=position, target=target)
    # Separate overhead traverse from vertical descent, then travel along first road.
    keys = original[:2] + [
        key(.17, u(-100,8,210), u(-70,8,5)),
        key(.23, u(-100,8,110), u(-70,8,5)),
        key(.29, u(-100,8,.65), u(-65,8,.65)),
        key(.355, u(-22,8,.65), u(5,8,.65)),
        key(.375, u(-7,8,.65), b(18,3,.65)),
        key(.405, b(18,3,.65), b(50,3,.65)),
        key(.455, b(48,0,.65), b(55,3,.52)),
        key(.48, b(58,0,.65), b(58,3,.48)),
        key(.50, b(60.2,.8,.65), b(58,3,.48)),
        key(.52, b(60.5,3,.65), b(58,3,.48)),
        key(.58, b(59.15,3,1.59), b(58,3,1.59)),
    ]
    walk = [b(50), b(58)]
    trees = [b(s,o) for o in (-9,21) for s in (26,36,46,56,66,76)]
    colors = [[.27,.33,.38],[.67,.55,.49],[.45,.54,.43],[.46,.39,.54],[.79,.76,.68]]
    people=[]
    for street, fn, specs in [('urban',u,[(-92,-1,10),(-70,21,10),(-45,-1,-9),(-30,21,9)]),
                               ('sakura',b,[(28,-6,10),(39,23,10),(65,-6,8),(69,23,10)])]:
        for s,o,d in specs:
            i=len(people);people.append(dict(street=street,start=fn(s,o),end=fn(s+d,o),phase=i*.83,color=colors[i%len(colors)]))
    cars=[]
    for street, fn, heading, specs in [('urban',u,F,[(-82,2,'taxi'),(-57,17,'sport'),(-30,2,'taxi')]),
                                       ('sakura',b,L,[(32,14,'taxi'),(67,14,'sport'),(78,-3,'taxi')])]:
        for s,o,kind in specs:
            cars.append(dict(street=street,position=fn(s,o),heading=[heading[0],0,heading[1]],kind=kind))
    return keys,walk,trees,people,cars


def flat(p): return (p[0],p[2])


def road_contains(p, roads):
    return any(contains(flat(p),r[0]) and not any(contains(flat(p),hole) for hole in r[1:]) for r in roads)


def car_corners(car):
    p=car['position']; f=car['heading']; side=(f[2],0,-f[0])
    return [[p[i]+a*f[i]+b*side[i] for i in range(3)] for a in (-2.3,2.3) for b in (-1,1)]


def segment_triangle(a,b,v0,v1,v2):
    # Moller–Trumbore finite segment test; review collision against actual triangles.
    sub=lambda x,y:[x[i]-y[i] for i in range(3)]
    dot=lambda x,y:sum(x[i]*y[i] for i in range(3))
    cross=lambda x,y:[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]
    d=sub(b,a);e1=sub(v1,v0);e2=sub(v2,v0);h=cross(d,e2);det=dot(e1,h)
    if abs(det)<1e-9:return False
    s=sub(a,v0);u=dot(s,h)/det;q=cross(s,e1);v=dot(d,q)/det;t=dot(e2,q)/det
    return 0<=u<=1 and 0<=v and u+v<=1 and 0<=t<=1


def prepare(model,plan,report,template):
    # Original 04E source hash gates and road triangulation, preserving the original preview.
    raw,meta=environment(model,plan,report,'/*__REVIEW_DATA__*/')
    data=json.loads(raw); roads,buildings=parse_plan(plan)
    keys,walk,trees,people,cars=layout()
    street_keys=keys[4:]
    mins=[clearance(flat(a['position']),flat(b['position']),buildings) for a,b in zip(street_keys,street_keys[1:])]
    walk_min=clearance(flat(walk[0]),flat(walk[1]),buildings)
    if min(mins+[walk_min])<2:raise ValueError('Street clearance below threshold')
    # Full centerline samples on mapped roads, including the turn and orbit; not a terrain survey.
    for a,b in zip(street_keys,street_keys[1:]):
        for j in range(101):
            q=[a['position'][i]+(b['position'][i]-a['position'][i])*j/100 for i in range(3)]
            if not road_contains(q,roads):raise ValueError('Street path outside mapped road')
    for t in trees:
        if clearance(flat(t),flat(t),buildings)<3:raise ValueError('Tree too close to building')
    for person in people:
        if clearance(flat(person['start']),flat(person['end']),buildings)<1:raise ValueError('Pedestrian near building')
    for car in cars:
        corners=car_corners(car)
        if not all(road_contains(q,roads) and clearance(flat(q),flat(q),buildings)>1 for q in corners):raise ValueError('Vehicle outside usable road')
        # Conservative bounding circle in plan; avoids vehicle/camera and vehicle/main actor overlap.
        from review_camera import point_segment
        if min(point_segment(flat(car['position']),flat(a['position']),flat(b['position'])) for a,b in zip(street_keys,street_keys[1:]))<3:raise ValueError('Vehicle near camera')
        if point_segment(flat(car['position']),flat(walk[0]),flat(walk[1]))<3:raise ValueError('Vehicle near avatar')
    vertices=data['vertices']; tris=[[vertices[i+j:i+j+3] for j in (0,3,6)] for i in range(0,len(vertices),9)]
    hits=sum(segment_triangle(a['position'],b['position'],*tri) for a,b in zip(keys,keys[1:]) for tri in tris)
    if hits:raise ValueError(f'Camera centerline intersects {hits} model triangles')
    # Tree-lined street strips and first-road edge strips: conceptual overlays, not surveyed sidewalks.
    strips=[]
    for street,s0,s1,o0,o1 in [('urban',-105,-12,-2,0),('urban',-105,-12,21,23),('sakura',25,81,-10,-6),('sakura',25,81,20,24)]:
        strips.append([street_point(street,s,o,.04) for s,o in [(s0,o0),(s1,o0),(s1,o1),(s0,o1)]])
    data.update(keys=keys,walk=walk,walkClearance=walk_min,clearance=min(mins),trees=trees,people=people,cars=cars,sidewalks=strips,walkStart=.405,walkEnd=.48,
                labels=['Formation framing','Aerial city','Above first road','Descent between buildings','Leg-level urban road','Forward along urban road','Left turn','Enter sakura avenue','Approach from side','At shoes','Rotate toward front','Front at leg height','Rise to face'])
    meta.update(camera_keys=keys,walk_endpoints=walk,min_camera_clearance_m=round(min(mins),3),min_walk_clearance_m=round(walk_min,3),segment_clearance_m=[round(v,3) for v in mins],
                camera_model_triangle_intersections=hits,tree_count=len(trees),background_pedestrians=len(people),parked_vehicles=len(cars),
                limitations=['Proposed separate streets on verified projected road surfaces; not verified named Sakura-dori or surveyed sidewalk/parking/terrain.', 'Centerline triangle intersections only; not full 3D swept camera/prop clearance.', 'Original low-detail vehicles, humans, trees and procedural materials; not final photorealistic assets.', 'Opening particle formation and brain transition not part of this private camera review. No app integration or publication.'])
    if template.count('/*__REVIEW_DATA__*/')!=1:raise ValueError('Unexpected template')
    return template.replace('/*__REVIEW_DATA__*/',json.dumps(data,separators=(',',':'))),meta


def main():
    root=Path(__file__).resolve().parents[2];cache=root/'private-assets/raw-3d-models/sakura-dori-2024';out=cache/'two-street-review'
    if cache.resolve()!=cache or out.resolve()!=out:raise SystemExit('Unexpected symlink')
    if subprocess.check_output(['git','ls-files','-z','--','private-assets/'],cwd=root):raise SystemExit('Private assets tracked')
    if subprocess.run(['git','check-ignore','-q',str(out/'two-street-review.html')],cwd=root).returncode:raise SystemExit('Output not ignored')
    paths=[cache/'model.obj',cache/'road-alignment/road-alignment.svg',cache/'road-alignment/road-alignment.json']
    if any(not p.is_file() or p.resolve()!=p for p in paths):raise SystemExit('Missing private input or symlink')
    html,meta=prepare(*(p.read_bytes() for p in paths),Path(__file__).with_name('environment_review.html').read_text())
    outputs={'two-street-review.html':html.encode(),'two-street-review.json':(json.dumps(meta,indent=2)+'\n').encode()}
    for name,body in outputs.items():
        p=out/name
        if p.is_symlink() or (p.exists() and p.read_bytes()!=body):raise SystemExit('Different output exists; preserve it: '+name)
    out.mkdir(exist_ok=True)
    for name,body in outputs.items():
        if not (out/name).exists():
            with (out/name).open('xb') as f:f.write(body)
    print(json.dumps(meta,indent=2));print('Private two-street study:',out/'two-street-review.html')

if __name__=='__main__':main()
