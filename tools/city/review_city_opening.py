"""Add a private wide-city lead-in without changing the approved lakeside timeline."""
from __future__ import annotations
import json
import math
import subprocess
from pathlib import Path
from review_camera import GROUND
from review_lakeside import prepare as lakeside_prepare
from review_two_streets import segment_triangle

# Approximate coordinate read from the owner's annotated plan, not a surveyed location.
OPENING_POSITION = [-128.0, GROUND + 365.0, -312.0]
OPENING_TARGET = [0.0, 45.0, 0.0]
START = -.15
GLIDE = -.10
WIDE_FOCAL = math.sqrt(3)
ORIGINAL_FOCAL = 2.605089


def extend(data):
    original = data['keys']
    if not original or original[0]['at'] != 0 or original[-1]['at'] != .58:
        raise ValueError('Unexpected approved camera timeline')
    if len(data['labels']) != len(original):
        raise ValueError('Camera labels do not match keys')
    lead = [dict(at=t, position=OPENING_POSITION[:], target=OPENING_TARGET[:])
            for t in (START, GLIDE)]
    v = data['vertices']
    if len(v) % 9:
        raise ValueError('Invalid model triangles')
    hits = sum(segment_triangle(lead[-1]['position'], original[0]['position'],
                                *[v[i+j:i+j+3] for j in (0,3,6)])
               for i in range(0,len(v),9))
    if hits:
        raise ValueError(f'Opening glide intersects {hits} building triangles')
    return dict(data, keys=lead+original,
                labels=['Wide city / formation framing','Begin diagonal glide']+
                       ['Original approach start']+data['labels'][1:]), hits


def adapt_template(template):
    replacements = [
        ('Scrub opening camera (0–58% of cinematic)',
         'Scrub wide opening lead-in and approved camera (0–58%)'),
        ('min="0" max="580" value="0"', 'min="-150" max="580" value="-150"'),
        ('const labels=D.labels;', 'const labels=D.labels;\nconst focal=t=>t>=0?2.605089:1.7320508075688772+(2.605089-1.7320508075688772)*smooth((t+.10)/.10);'),
        ('zoom=h*2.605089/2', 'zoom=h*focal(t)/2'),
        ('uniform float aspect;out vec3 P,N;', 'uniform float aspect,focalLength;out vec3 P,N;'),
        ('float f=2.605089,n=.05', 'float f=focalLength,n=.05'),
        ("'aspect','tint','kind','time'", "'aspect','focalLength','tint','kind','time'"),
        ('gl.uniform1f(u.aspect,w/h);', 'gl.uniform1f(u.aspect,w/h);gl.uniform1f(u.focalLength,focal(t));'),
        ('${(t*100).toFixed(1)}% · Camera', '${t<0?`Opening lead-in ${Math.round((t+.15)/.15*100)}%`:`${(t*100).toFixed(1)}%`} · Camera'),
        ('if(Number(slider.value)>=580)slider.value=0;', 'if(Number(slider.value)>=580)slider.value=slider.min;'),
    ]
    for old,new in replacements:
        if template.count(old)!=1:
            raise ValueError('Unexpected review template: '+old)
        template=template.replace(old,new)
    return template


def prepare(model,plan,report,template):
    raw,meta=lakeside_prepare(model,plan,report,'/*__REVIEW_DATA__*/')
    original=json.loads(raw)
    data,hits=extend(original)
    result=adapt_template(template)
    if result.count('/*__REVIEW_DATA__*/')!=1:
        raise ValueError('Unexpected review template data placeholder')
    meta.update(camera_keys=data['keys'], opening_position_m=OPENING_POSITION,
                opening_target_m=OPENING_TARGET, opening_height_above_assumed_ground_m=365,
                opening_fov_degrees=60, opening_glide_horizontal_m=round(math.dist(
                    [OPENING_POSITION[0],OPENING_POSITION[2]],
                    [original['keys'][0]['position'][0],original['keys'][0]['position'][2]]),3),
                opening_glide_triangle_intersections=hits, approved_keyframes_unchanged=True,
                opening_lead_in_note='Review-only negative time preserves the approved 0–58% timeline. Static formation framing only; reveal shader pending.')
    return result.replace('/*__REVIEW_DATA__*/',json.dumps(data,separators=(',',':'))),meta


def main():
    root=Path(__file__).resolve().parents[2]
    cache=root/'private-assets/raw-3d-models/sakura-dori-2024'
    out=cache/'wide-opening-review'
    if cache.resolve()!=cache or out.resolve()!=out:
        raise SystemExit('Unexpected symlink')
    if subprocess.check_output(['git','ls-files','-z','--','private-assets/'],cwd=root):
        raise SystemExit('Private assets tracked')
    if subprocess.run(['git','check-ignore','-q',str(out/'wide-opening-review.html')],cwd=root).returncode:
        raise SystemExit('Output not ignored')
    inputs=[cache/'model.obj',cache/'road-alignment/road-alignment.svg',cache/'road-alignment/road-alignment.json']
    if any(not p.is_file() or p.resolve()!=p for p in inputs):
        raise SystemExit('Missing private input or symlink')
    html,meta=prepare(*(p.read_bytes() for p in inputs),Path(__file__).with_name('environment_review.html').read_text())
    outputs={'wide-opening-review.html':html.encode(),
             'wide-opening-review.json':(json.dumps(meta,indent=2)+'\n').encode()}
    for name,body in outputs.items():
        dest=out/name
        if dest.is_symlink() or (dest.exists() and dest.read_bytes()!=body):
            raise SystemExit('Different output exists; preserve it: '+name)
    out.mkdir(exist_ok=True)
    for name,body in outputs.items():
        if not (out/name).exists():
            with (out/name).open('xb') as f:
                f.write(body)
    print(json.dumps(meta,indent=2))
    print('Private wide opening study:',out/'wide-opening-review.html')


if __name__=='__main__':
    main()
