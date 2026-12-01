"""Private, original procedural material and street-motion study on the real LOD1 model."""
from __future__ import annotations
import json, math, subprocess
from pathlib import Path
from review_camera import (make_review, parse_plan, camera_keys, clearance, contains,
                           plan_to_local, add, GROUND, WEST, NORTH)
from convert_review import triangulate


def street_layout():
    f = [3 / math.sqrt(13), -2 / math.sqrt(13)]
    n = [-2 / math.sqrt(13), -3 / math.sqrt(13)]
    center = [450., 360.]
    def p(s, offset, h=0):
        return plan_to_local(add(add(center, f, s), n, offset), GROUND+h)
    old, walk = camera_keys()
    # Preserve first three approved views. Reach road height before turning toward the pedestrian side.
    keys = old[:3] + [
        {'at':.33,'position':p(40,0,8),'target':p(15,0,1.4)},
        {'at':.39,'position':p(22,0,1.6),'target':p(0,0,1.45)},
        {'at':.435,'position':p(12,0,1.6),'target':p(0,7,1.25)},
        {'at':.47,'position':p(4,9,.65),'target':p(0,9,.4)}, old[-1]]
    trees = [p(s,12.5) for s in (-6,1,8,15)]
    people = [{'start':p(s,o),'end':p(s+d,o),'phase':i*.83,'color':c}
              for i,(s,o,d,c) in enumerate([(-8,10,5,[.29,.34,.39]),(5,11,9,[.67,.55,.49]),(19,11,-7,[.45,.54,.43]),(10,7,-5,[.46,.39,.54]),(-5,7,8,[.79,.76,.68])])]
    return keys, walk, trees, people, p


def environment(model, plan, report, template):
    # Reuse the exact verified source gate and geometry conversion, not generated proxy buildings.
    raw, meta = make_review(model,plan,report,'/*__REVIEW_DATA__*/')
    data = json.loads(raw); roads, buildings = parse_plan(plan)
    keys, walk, trees, people, p = street_layout()
    flat = lambda q: (q[0],q[2])
    mins = [clearance(flat(a['position']),flat(b['position']),buildings) for a,b in zip(keys,keys[1:])]
    if min(mins) < 2: raise ValueError('Camera corridor clearance below 2 m')
    # Road containment is a projected check, not a traffic/sidewalk or terrain survey.
    for q in (keys[4]['position'],keys[5]['position']):
        if not any(contains(flat(q),r[0]) and not any(contains(flat(q),hole) for hole in r[1:]) for r in roads):
            raise ValueError('Road-level key outside road polygon')
    for q in trees:
        if clearance(flat(q),flat(q),buildings)<2: raise ValueError('Tree center intersects building envelope')
    for person in people:
        if clearance(flat(person['start']),flat(person['end']),buildings)<1: raise ValueError('Pedestrian route intersects building envelope')
    roadverts=[]; skipped=0
    for r in roads:
        # Do not fill road holes: leave outlines only for these surfaces in this study.
        if len(r)!=1: skipped+=1; continue
        pts=[(x,GROUND+.015,z) for x,z in r[0]]
        if pts[0]==pts[-1]: pts.pop()
        try: tris,_=triangulate(pts)
        except ValueError: skipped+=1; continue
        for t in tris:
            for i in t: roadverts.extend(pts[i])
    if not roadverts: raise ValueError('No usable road surfaces')
    data.update(keys=keys,walk=walk,clearance=min(mins),trees=trees,people=people,
                roadTriangles=roadverts,sidewalk=[p(s,o,.035) for s,o in [(-10,6),(22,6),(22,15),(-10,15)]],
                labels=['Formation framing','Aerial city','Descent','Down the road','Street level','Turn toward sakura','Shoes','Face framing'])
    meta.update(camera_keys=keys,segment_clearance_m=[round(x,3) for x in mins],min_camera_clearance_m=round(min(mins),3),
                road_triangles=len(roadverts)//9,road_surfaces_outline_only=skipped,tree_count=len(trees),background_pedestrians=len(people),
                limitations=['Original procedural facade patterns and approximate sky reflections; not surveyed textures or photorealism.',
                             'Road surfaces projected on assumed flat ground; sidewalk, tree and pedestrian placements are provisional.',
                             'Projected building clearance only; no full 3D collision or terrain proof.',
                             'Private review only; no app integration or publication.'])
    if template.count('/*__REVIEW_DATA__*/')!=1: raise ValueError('Unexpected template')
    return template.replace('/*__REVIEW_DATA__*/',json.dumps(data,separators=(',',':'))),meta


def main():
    root=Path(__file__).resolve().parents[2]; cache=root/'private-assets/raw-3d-models/sakura-dori-2024'; out=cache/'environment-review'
    if cache.resolve()!=cache or out.resolve()!=out: raise SystemExit('Unexpected symlink')
    if subprocess.check_output(['git','ls-files','-z','--','private-assets/'],cwd=root): raise SystemExit('Private assets tracked')
    if subprocess.run(['git','check-ignore','-q',str(out/'environment-review.html')],cwd=root).returncode: raise SystemExit('Output not ignored')
    paths=[cache/'model.obj',cache/'road-alignment/road-alignment.svg',cache/'road-alignment/road-alignment.json']
    if any(not p.is_file() or p.resolve()!=p for p in paths): raise SystemExit('Missing private input or symlink')
    html,meta=environment(*(p.read_bytes() for p in paths),Path(__file__).with_name('environment_review.html').read_text())
    outputs={'environment-review.html':html.encode(),'environment-review.json':(json.dumps(meta,indent=2)+'\n').encode()}
    for name,body in outputs.items():
        path=out/name
        if path.is_symlink() or (path.exists() and path.read_bytes()!=body): raise SystemExit('Different output exists; preserve it: '+name)
    out.mkdir(exist_ok=True)
    for name,body in outputs.items():
        if not (out/name).exists():
            with (out/name).open('xb') as f: f.write(body)
    print(json.dumps(meta,indent=2));print('Private environment study:',out/'environment-review.html')

if __name__=='__main__': main()
