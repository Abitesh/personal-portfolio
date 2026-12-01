"""Private fictional lakeside composition on the verified PLATEAU review geometry."""
from __future__ import annotations
import json
import math
import subprocess
from pathlib import Path
from review_camera import GROUND, clearance, contains, point_segment, parse_plan
from review_environment import environment
from review_two_streets import street_point, flat, segment_triangle, road_contains, car_corners, F, L

PATH_CENTER = 18.0
PATH_WIDTH = 3.6
TREE_ROWS = (-9., 15., 21.)


def layout():
    u = lambda s, o=8, h=0: street_point('urban', s, o, h)
    b = lambda s, o=PATH_CENTER, h=0: street_point('sakura', s, o, h)
    def key(at, p, t): return dict(at=at, position=p, target=t)
    # Local aerial framing above the actual first-road approach, not a long aerial detour.
    keys = [
        key(0, u(-42,8,165), u(0,8,14)),
        key(.10,u(-42,8,105), u(0,8,10)),
        key(.19,u(-42,8,36), u(-9,8,3)),
        key(.29,u(-42,8,.65), u(-9,8,.65)),
        key(.345,u(-14,8,.65), u(5,8,.65)),
        key(.37,u(-7,8,.65), b(15,3,.65)),
        key(.40,b(15,3,.65), b(30,3,.65)),
        key(.425,b(22,3,.65), b(30,3,.65)),
        key(.45,b(25,12,.65), b(32,18,.65)),
        key(.47,b(30,16.5,.65), b(34,18,.50)),
        key(.49,b(36,16.5,.65), b(36,18,.48)),
        key(.51,b(37.4,16.7,.65), b(36,18,.48)),
        key(.53,b(38,18,.65), b(36,18,.48)),
        key(.58,b(37.1,18,1.59), b(36,18,1.59)),
    ]
    walk = [b(30),b(36)]
    trees = [b(s,o) for o in TREE_ROWS for s in (24,32,38,44,50)]
    colors = [[.27,.33,.38],[.67,.55,.49],[.45,.54,.43],[.46,.39,.54],[.79,.76,.68]]
    people = []
    for street,fn,specs in [('urban',u,[(-39,-1,9),(-28,21,9),(-20,-1,-8),(-18,21,-7)]),
                            ('sakura',b,[(27,-6,8),(42,-6,8),(44,17,6),(46,19,-5)])]:
        for s,o,d in specs:
            i=len(people);people.append(dict(street=street,start=fn(s,o),end=fn(s+d,o),phase=i*.83,color=colors[i%len(colors)]))
    cars=[]
    for street,fn,heading,specs in [('urban',u,F,[(-36,2,'taxi'),(-24,17,'sport'),(-14,2,'taxi')]),
                                    ('sakura',b,L,[(30,9,'taxi'),(43,9,'sport'),(49,-3,'taxi')])]:
        for s,o,kind in specs:cars.append(dict(street=street,position=fn(s,o),heading=[heading[0],0,heading[1]],kind=kind))
    def strip(s0,s1,o0,o1,h):return [b(s,o,h) for s,o in [(s0,o0),(s1,o0),(s1,o1),(s0,o1)]]
    path=strip(24,53,PATH_CENTER-PATH_WIDTH/2,PATH_CENTER+PATH_WIDTH/2,.055)
    # Grass overlaps the edge of the broad LOD1 vehicle polygon: deliberate art-direction, not surveyed land use.
    verges=[strip(24,53,13.2,16.2,.035),strip(24,53,19.8,26,.035)]
    water=strip(24,53,26,75,.012)
    strips=[[u(s,o,.04) for s,o in [(s0,o0),(s1,o0),(s1,o1),(s0,o1)]] for s0,s1,o0,o1 in [(-46,-12,-2,0),(-46,-12,21,23)]]
    strips.append(strip(24,53,-10,-6,.04))
    # Paved entrance connects the vehicle road to the narrow footpath through the tree belt.
    strips.append([b(s,o,.065) for s,o in [(23,12),(26,12),(31,16.2),(27.5,16.2)]])
    return keys,walk,trees,people,cars,path,verges,water,strips


def clear_quad(quad,buildings):
    ring=[flat(p) for p in quad]
    return min(clearance(a,b,buildings) for a,b in zip(ring,ring[1:]+ring[:1]))>0 and not any(contains(p,ring) for r in buildings for p in r)


def prepare(model,plan,report,template):
    raw,meta=environment(model,plan,report,'/*__REVIEW_DATA__*/')
    data=json.loads(raw);roads,buildings=parse_plan(plan)
    keys,walk,trees,people,cars,path,verges,water,strips=layout()
    street=keys[3:]
    mins=[clearance(flat(a['position']),flat(b['position']),buildings) for a,b in zip(street,street[1:])]
    walk_min=clearance(flat(walk[0]),flat(walk[1]),buildings)
    if min(mins+[walk_min])<2:raise ValueError('Projected street clearance too small')
    for a,b in zip(street,street[1:]):
        for j in range(101):
            p=[a['position'][i]+(b['position'][i]-a['position'][i])*j/100 for i in range(3)]
            if not road_contains(p,roads):raise ValueError('Camera outside mapped road review surface')
    for q in [path,*verges,water]:
        if not clear_quad(q,buildings):raise ValueError('Scenic overlay overlaps mapped building projection')
    if not clear_quad(water,[r[0] for r in roads]):raise ValueError('Proposed water overlaps mapped road')
    for t in trees:
        if clearance(flat(t),flat(t),buildings)<3:raise ValueError('Tree near building')
        if min(point_segment(flat(t),flat(a['position']),flat(b['position'])) for a,b in zip(street,street[1:]))<.6:raise ValueError('Camera near tree trunk')
    for person in people:
        if clearance(flat(person['start']),flat(person['end']),buildings)<1:raise ValueError('Pedestrian near building')
    for car in cars:
        if not all(road_contains(q,roads) and clearance(flat(q),flat(q),buildings)>1 for q in car_corners(car)):raise ValueError('Car outside usable road')
        if min(point_segment(flat(car['position']),flat(a['position']),flat(b['position'])) for a,b in zip(street,street[1:]))<3:raise ValueError('Car near camera')
        if point_segment(flat(car['position']),flat(walk[0]),flat(walk[1]))<3:raise ValueError('Car near walker')
    v=data['vertices'];tris=[[v[i+j:i+j+3] for j in (0,3,6)] for i in range(0,len(v),9)]
    hits=sum(segment_triangle(a['position'],b['position'],*tri) for a,b in zip(keys,keys[1:]) for tri in tris)
    if hits:raise ValueError(f'Camera hits {hits} model triangles')
    data.update(keys=keys,walk=walk,trees=trees,people=people,cars=cars,sidewalks=strips+[path],grass=verges,water=water,footpath=path,walkStart=.45,walkEnd=.49,walkClearance=walk_min,clearance=min(mins),lakeside=True,
        labels=['Formation framing','Aerial city','Descend over first road','Urban road at leg height','Forward along first road','Left turn','Second vehicle road','Continue forward','Right toward footpath','Enter narrow sakura path','At shoes','Rotate to front','Front at leg height','Rise to face'])
    from review_two_streets import layout as old_layout
    old=old_layout()[0][4:]
    travel=lambda ks:sum(math.dist(flat(a['position']),flat(b['position'])) for a,b in zip(ks,ks[1:]))
    old_street_distance=travel(old)
    meta.update(camera_keys=keys,walk_endpoints=walk,min_camera_clearance_m=round(min(mins),3),min_walk_clearance_m=round(walk_min,3),segment_clearance_m=[round(x,3) for x in mins],camera_model_triangle_intersections=hits,footpath_width_m=PATH_WIDTH,tree_rows=list(TREE_ROWS),tree_count=len(trees),parked_vehicles=len(cars),background_pedestrians=len(people),street_travel_m=round(travel(street),3),previous_street_travel_m=round(old_street_distance,3),lake_is_art_directed=True,
        limitations=['Art-directed footpath, tree belts and fictional lakeside overlay, not a surveyed Sakura-dori waterfront.', 'Underlying LOD1 road polygon stays intact; part of its right edge is reallocated visually to the footpath.', 'Flat assumed ground; centerline and projected building checks only, not swept-volume or dynamic obstacle proof.', 'Stylized original proxies and procedural materials; final photorealism, particle formation, brain reveal, app integration and publication pending.'])
    if template.count('/*__REVIEW_DATA__*/')!=1:raise ValueError('Unexpected template')
    return template.replace('/*__REVIEW_DATA__*/',json.dumps(data,separators=(',',':'))),meta


def main():
    root=Path(__file__).resolve().parents[2];cache=root/'private-assets/raw-3d-models/sakura-dori-2024';out=cache/'lakeside-review'
    if cache.resolve()!=cache or out.resolve()!=out:raise SystemExit('Unexpected symlink')
    if subprocess.check_output(['git','ls-files','-z','--','private-assets/'],cwd=root):raise SystemExit('Private assets tracked')
    if subprocess.run(['git','check-ignore','-q',str(out/'lakeside-review.html')],cwd=root).returncode:raise SystemExit('Output not ignored')
    inputs=[cache/'model.obj',cache/'road-alignment/road-alignment.svg',cache/'road-alignment/road-alignment.json']
    if any(not p.is_file() or p.resolve()!=p for p in inputs):raise SystemExit('Missing private input or symlink')
    html,meta=prepare(*(p.read_bytes() for p in inputs),Path(__file__).with_name('environment_review.html').read_text())
    outputs={'lakeside-review.html':html.encode(),'lakeside-review.json':(json.dumps(meta,indent=2)+'\n').encode()}
    for name,body in outputs.items():
        p=out/name
        if p.is_symlink() or (p.exists() and p.read_bytes()!=body):raise SystemExit('Different output exists; preserve it: '+name)
    out.mkdir(exist_ok=True)
    for name,body in outputs.items():
        if not (out/name).exists():
            with (out/name).open('xb') as f:f.write(body)
    print(json.dumps(meta,indent=2));print('Private lakeside study:',out/'lakeside-review.html')

if __name__=='__main__':main()
