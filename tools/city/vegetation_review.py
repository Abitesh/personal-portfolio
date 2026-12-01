"""Extend the frozen 04H private material study with detailed original vegetation.
No external tree model or public asset publication is performed.
"""
import json
import subprocess
from pathlib import Path
from material_assets import cache_dir, material_payload
from material_review import enhance as material_enhance
from review_city_opening import prepare
from vegetation_assets import vegetation_dir

HERE = Path(__file__).resolve().parent

VEG_SHADER = r'''
uniform sampler2D barkBase,barkNormal,barkRough,grassBase,grassNormal,grassRough;
vec3 vegetationNormal(vec3 normal,vec3 encoded,vec3 axis){
 vec3 tangent=axis-normal*dot(normal,axis);
 if(length(tangent)<.001)return normal;
 tangent=normalize(tangent);vec3 bitangent=cross(normal,tangent);
 vec3 nm=encoded*2.-1.;return normalize(tangent*nm.x+bitangent*nm.y+normal*max(.18,nm.z));
}
vec3 waterColor(vec3 v,vec3 light){
 // Animated multi-frequency normal, Fresnel and HDR sky reflection.
 // This is not a planar reflection of buildings or shoreline geometry.
 float a=dot(P.xz,vec2(.65,1.05))+time*.95,b=dot(P.xz,vec2(1.8,-1.3))-time*1.3,c=dot(P.xz,vec2(4.4,2.1))+time*1.7;
 vec3 n=normalize(vec3(.045*cos(a)+.022*cos(b)+.012*cos(c),1.,.07*cos(a)-.016*cos(b)+.006*cos(c)));
 float nv=max(dot(n,v),0.),f=.02+.98*pow(1.-nv,5.);
 vec3 env=min(skyRadiance(reflect(-v,n)),vec3(5.));
 vec3 deep=vec3(.045,.15,.19);float spec=pow(max(dot(reflect(-light,n),v),0.),100.)*.45;
 return mix(deep,env*.60,f)+vec3(spec);
}
'''
VEG_SURFACE = r'''
 if(kind==7){vec3 axis=abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);vec2 uv=vec2(dot(P,axis),P.y)/1.6;
 base=linearRGB(texture(barkBase,uv).rgb);rough=texture(barkRough,uv).r;n=vegetationNormal(n,texture(barkNormal,uv).rgb,axis);}
 if(kind==6){vec2 uv=P.xz/2.;base=linearRGB(texture(grassBase,uv).rgb);rough=texture(grassRough,uv).r;n=vegetationNormal(n,texture(grassNormal,uv).rgb,vec3(1.,0.,0.));}
 if(kind==8){rough=.66;metal=0.;base*=1.08;}
 if(kind==9){rough=.87;metal=0.;}
 if(kind==5){color=vec4(mix(tone(waterColor(view,sun)),vec3(.86,.93,.98),smoothstep(180.,950.,depth)),1.);return;}
'''

def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError('Unexpected approved template: ' + old[:80])
    return text.replace(old, new)


def replace_section(text, start, end, new):
    if text.count(start) != 1 or text.count(end) != 1:
        raise ValueError('Unexpected approved section: ' + start)
    a = text.index(start)
    b = text.index(end, a)
    return text[:a] + new + '\n' + text[b:]


def vegetation_enhance(html, materials):
    expected = {'sky-hdri'} | {f'{k}-{r}' for k in ('asphalt','pavement','bark','grass') for r in ('base','normal','rough')}
    if set(materials) != expected:
        raise ValueError('Expected original seven maps plus six vegetation maps')
    html = material_enhance(html, materials)
    html = replace_section(html, 'for(let t=0;t<D.trees.length;t++){', '// Original unbranded parked-car proxies;', (HERE/'vegetation_geometry.js').read_text())
    html = replace_section(html, 'if(D.lakeside){const grass=batch(6,', 'const staticCount=groups.length;', (HERE/'vegetation_ground.js').read_text())
    html = replace_section(html, 'for(let i=0;i<(D.cars?240:120);i++){', ' return groups.slice(staticCount);', (HERE/'vegetation_motion.js').read_text())
    edits = [
        ('petal=batch(0,[1,.72,.82])','petal=batch(8,[.99,.83,.89])'),
        ('if(kind>=2)n=vec3(0.,1.,0.);','if(kind>=2&&kind<=6)n=vec3(0.,1.,0.);'),
        ('float hash(vec2 p)',VEG_SHADER+'\n float hash(vec2 p)'),
        ('if(kind==5){rough=.12;metal=.08;}', VEG_SURFACE),
        ("'pavementRough','skyMap'];", "'pavementRough','skyMap','barkBase','barkNormal','barkRough','grassBase','grassNormal','grassRough'];"),
        ("Promise.all(['asphalt-base','asphalt-normal','asphalt-rough','pavement-base','pavement-normal','pavement-rough'].map(imageTexture))", "Promise.all([...['asphalt-base','asphalt-normal','asphalt-rough','pavement-base','pavement-normal','pavement-rough'].map(imageTexture),...['bark-base','bark-normal','bark-rough','grass-base','grass-normal','grass-rough'].map((key,i)=>imageTexture(key,7+i))])"),
        ('7 maps loaded · HDR reflection sampling · approximate lighting', '13 maps loaded · bark and grass textures · HDR sky reflections'),
        ('Private PBR surface study using the approved 04H scene. Geometry and timing unchanged; approximate HDR reflections, directional light and proxy assets. No cast shadows yet.', 'Private vegetation study on the approved 04H camera. Original tapered trees and blossom meshes, textured grass, animated petals and approximate HDR water. No final photorealism, cast shadows or scene reflections.'),
        ("let seconds=0,playing=false", "document.querySelector('h1').textContent='Sakura-dori · vegetation and water study';\nlet seconds=0,playing=false"),
    ]
    for old,new in edits:
        html=replace_once(html,old,new)
    return html


def main():
    root=HERE.parents[1];base=cache_dir(root);target=vegetation_dir(root)
    cache=base.parent
    inputs=[cache/'model.obj',cache/'road-alignment/road-alignment.svg',cache/'road-alignment/road-alignment.json']
    if any(not p.is_file() or p.resolve()!=p for p in inputs):
        raise ValueError('Missing private source or symlink')
    html,meta=prepare(*(p.read_bytes() for p in inputs), (HERE/'environment_review.html').read_text())
    maps=material_payload(base)|material_payload(target,('bark','grass'),include_sky=False)
    html=vegetation_enhance(html,maps)
    dest=target/'vegetation-review.html';body=html.encode()
    if subprocess.run(['git','check-ignore','-q',str(dest)],cwd=root).returncode:
        raise ValueError('Preview destination is not ignored')
    if dest.is_symlink() or (dest.exists() and dest.read_bytes()!=body):
        raise ValueError('Different review exists; preserve it')
    if not dest.exists():
        with dest.open('xb') as stream: stream.write(body)
    print('Private vegetation preview:',dest)
    print('Camera preserved:',len(meta['camera_keys']),'keys; original tree anchors, paths and lake retained.')
    print('Review only: shader, geometry, frame-time and visual approval required on owner device.')


if __name__=='__main__':
    try: main()
    except (OSError,ValueError,KeyError) as exc: raise SystemExit('Vegetation review stopped: '+str(exc))
