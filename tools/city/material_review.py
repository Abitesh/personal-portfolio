"""Private physically based surface study on the approved 04H camera, not app integration."""
import json
from pathlib import Path
from material_assets import cache_dir, material_payload
from review_city_opening import prepare

# Use the existing renderer and data; do not replace any camera or environment values.
SHADER = r'''
uniform sampler2D asphaltBase,asphaltNormal,asphaltRough,pavementBase,pavementNormal,pavementRough,skyMap;
uniform bool materialsReady;
vec3 linearRGB(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
vec3 skyRadiance(vec3 v){vec2 uv=vec2(atan(v.z,v.x)/6.2831853+.5,acos(clamp(v.y,-1.,1.))/3.14159265);vec4 rgbe=texture(skyMap,uv);return rgbe.a==0.?vec3(0.):rgbe.rgb*255./256.*exp2(rgbe.a*255.-128.);}
vec3 fresnel(vec3 f0,float vh){return f0+(1.-f0)*pow(1.-vh,5.);}
vec3 pbr(vec3 albedo,vec3 n,vec3 v,vec3 l,float rough,float metal){
 vec3 h=normalize(v+l);float nl=max(dot(n,l),0.),nv=max(dot(n,v),.001),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
 float a=rough*rough,a2=a*a,d=a2/(3.14159265*pow(nh*nh*(a2-1.)+1.,2.));float k=pow(rough+1.,2.)/8.;float g=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);
 vec3 f0=mix(vec3(.04),albedo,metal),f=fresnel(f0,vh);vec3 diffuse=(1.-f)*(1.-metal)*albedo/3.14159265;
 vec3 indirect=albedo*(1.-metal)*vec3(.30,.36,.43);vec3 env=min(skyRadiance(reflect(-v,n)),vec3(6.));
 vec3 spec=fresnel(f0,nv)*mix(env,vec3(.35,.42,.52),rough*rough)*.35;
 return (diffuse+f*d*g/max(4.*nv*nl,.001))*nl*2.6+indirect+spec;
}
vec3 tone(vec3 x){return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
'''
LOAD = r'''
 let materialsReady=false;
 const imageTexture=(key,unit)=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{try{if(img.width>2048||img.height>2048||!img.width||!img.height)throw Error('Texture dimensions outside budget');gl.activeTexture(gl.TEXTURE0+unit);const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);resolve();}catch(e){reject(e)}};img.onerror=()=>reject(Error('Cannot decode '+key));img.src=M[key]});
 const names=['asphaltBase','asphaltNormal','asphaltRough','pavementBase','pavementNormal','pavementRough','skyMap'];
 names.forEach((name,i)=>gl.uniform1i(gl.getUniformLocation(prog,name),i));
 const ready=gl.getUniformLocation(prog,'materialsReady');
 const sky=M['sky-hdri'];gl.activeTexture(gl.TEXTURE6);const hdr=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,hdr);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sky.width,sky.height,0,gl.RGBA,gl.UNSIGNED_BYTE,Uint8Array.from(atob(sky.rgbe),c=>c.charCodeAt(0)));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 Promise.all(['asphalt-base','asphalt-normal','asphalt-rough','pavement-base','pavement-normal','pavement-rough'].map(imageTexture)).then(()=>{materialsReady=true;document.getElementById('materials').textContent='7 maps loaded · HDR reflection sampling · approximate lighting';render()}).catch(e=>{document.getElementById('materials').textContent='Material load failed; procedural fallback: '+e.message});
'''
SURFACE = r'''
 if(materialsReady){vec3 base=linearRGB(c);float rough=.73,metal=0.;vec3 view=normalize(eye-P);
 if(kind==3||kind==4){vec2 uv=P.xz/(kind==3?3.:1.8);vec3 nm; if(kind==3){base=linearRGB(texture(asphaltBase,uv).rgb);nm=texture(asphaltNormal,uv).rgb;rough=texture(asphaltRough,uv).r;}else{base=linearRGB(texture(pavementBase,uv).rgb);nm=texture(pavementNormal,uv).rgb;rough=texture(pavementRough,uv).r;}nm=nm*2.-1.;n=normalize(vec3(nm.x,max(.1,nm.z),-nm.y));}
 if(kind==1&&abs(n.y)<.6){rough=.26;metal=.12;}
 if(kind==5){rough=.12;metal=.08;}
 vec3 lit=pbr(base,n,view,sun,clamp(rough,.08,1.),metal);color=vec4(mix(tone(lit),vec3(.86,.93,.98),smoothstep(180.,950.,depth)),1.);return;}
'''

def enhance(html, materials):
    replacements=[('const labels=D.labels;', 'const labels=D.labels;\nconst M='+json.dumps(materials,separators=(',',':'))+';'),
        ('<p id="error" role="alert"></p>', '<p id="materials" role="status">Waiting for WebGL material initialization…</p><p id="error" role="alert"></p>'),
        ('Private review only. No final likeness, asset publication, texture or terrain approval.', 'Powered by <a href="https://polyhaven.com/">Poly Haven</a> (CC0). Private material study; no publication, final terrain or photorealism approval.'),
        ('float hash(vec2 p)', SHADER+'\n float hash(vec2 p)'),
        ('float fog=smoothstep(180.,950.,depth);', SURFACE+'\n float fog=smoothstep(180.,950.,depth);'),
        ('const stat=groups.map(b=>mesh(b)),dyn=[];', LOAD+'\n const stat=groups.map(b=>mesh(b)),dyn=[];'),
        ('gl.uniform1f(u.time,seconds);stat.forEach(paint);','gl.uniform1f(u.time,seconds);gl.uniform1i(ready,materialsReady?1:0);stat.forEach(paint);'),
        ('software=true;drawScene=softwareRenderer();','software=true;document.getElementById("materials").textContent="Software fallback: no PBR textures or HDR lighting";drawScene=softwareRenderer();'),
        ('let seconds=0,playing=false', 'document.querySelector("header p").textContent="Private PBR surface study using the approved 04H scene. Geometry and timing unchanged; approximate HDR reflections, directional light and proxy assets. No cast shadows yet.";\nlet seconds=0,playing=false')]
    for old,new in replacements:
        if html.count(old)!=1: raise ValueError('Unexpected approved template: '+old[:60])
        html=html.replace(old,new)
    return html

def main():
    root=Path(__file__).resolve().parents[2];p=cache_dir(root);cache=p.parent
    inputs=[cache/'model.obj',cache/'road-alignment/road-alignment.svg',cache/'road-alignment/road-alignment.json']
    if any(not x.is_file() or x.resolve()!=x for x in inputs): raise ValueError('Missing private source')
    html,meta=prepare(*(x.read_bytes() for x in inputs),Path(__file__).with_name('environment_review.html').read_text())
    materials=material_payload(p);html=enhance(html,materials)
    output=p/'material-review.html';body=html.encode()
    if output.is_symlink() or (output.exists() and output.read_bytes()!=body): raise ValueError('Different review exists; preserve it')
    if not output.exists():
        with output.open('xb') as f:f.write(body)
    print('Private material preview:',output)
    print('Camera preserved:',len(meta['camera_keys']),'keys; publication and cast-shadow pass pending.')

if __name__=='__main__':
    try:main()
    except (OSError,ValueError,KeyError) as e:raise SystemExit('Material review stopped: '+str(e))
