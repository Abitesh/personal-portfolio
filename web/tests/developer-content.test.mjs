import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { exhibitions, interests } from '../src/components/developer/developer-content.ts';
import { loadDeveloperContent, serveDeveloperContent } from '../src/components/developer/developer-private.ts';

test('four active projects, three studies per active entry, reserved slots and public links',()=>{
  assert.deepEqual(exhibitions.map(x=>x.id),['sneak-peek','linkship','geospatial-dispatch','sneak-peek-web','reserved-5','reserved-6']);
  assert.deepEqual(exhibitions.map(x=>x.side),['left','right','left','right','left','right']);
  assert.deepEqual(exhibitions.map(x=>x.entry?.architecture.length??0),[3,3,3,3,0,0]);
  assert.equal(exhibitions[0].entry.project.repo,undefined);
  assert.equal(exhibitions[3].entry.project.repo,undefined);
  assert.equal(exhibitions[1].entry.project.repo,'https://github.com/Abitesh/Linkship');
  assert.equal(exhibitions[2].entry.project.repo,'https://github.com/Abitesh/geospatial-dispatch');
  assert.match(exhibitions[1].entry.architecture[1].description,/calls the task directly/);
  assert.match(exhibitions[2].entry.credit,/Teammates/);
});
test('technical interests preserve the required order and unique concise card titles',()=>{
  assert.deepEqual(interests.map(x=>x.title),['Backend Engineering','Large Language Models','Retrieval-Augmented Generation','System Design & Architecture','API Engineering','Database Engineering','Caching & Asynchronous Processing','Real-Time Systems','Authentication & Security','Cloud & Deployment']);
  assert.equal(new Set(interests.map(x=>x.card)).size,10);
  assert.ok(interests.every(x=>x.description.startsWith('I ')));
});
test('private content route requires both flags, exact inventory, same origin, hash and regular files',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'developer-content-test-'));
  const original=process.cwd();
  const flags=['DEVELOPER_CONTENT_REVIEW','NEXT_PUBLIC_DEVELOPER_CONTENT_REVIEW'];
  const values=flags.map(x=>process.env[x]);
  try {
    const web=path.join(dir,'web'), runtime=path.join(dir,'private-assets/developer/content-runtime');
    await mkdir(web,{recursive:true});await mkdir(runtime,{recursive:true});process.chdir(web);
    const names=[...Array.from({length:4},(_,i)=>`project-0${i+1}.webp`),...Array.from({length:10},(_,i)=>`interest-${String(i+1).padStart(2,'0')}.webp`)];
    // Minimal real WebP encoded in advance; the route verifies type signature and exact hash.
    const body=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==','base64');
    const item={width:1,height:1,bytes:body.length,sha256:createHash('sha256').update(body).digest('hex')};
    const entries=Object.fromEntries(names.map(n=>[n,item]));
    const manifest=async(assets=entries)=>writeFile(path.join(runtime,'manifest.json'),JSON.stringify({version:1,assets}));
    await manifest();for(const name of names)await writeFile(path.join(runtime,name),body);
    const request=(headers={})=>new Request('http://127.0.0.1:3200/developer-media/project-01.webp',{headers:{host:'127.0.0.1:3200',...headers}});
    delete process.env[flags[0]];delete process.env[flags[1]];
    assert.equal((await serveDeveloperContent(request(),names[0])).status,404);
    process.env[flags[0]]='1';assert.deepEqual(await loadDeveloperContent(),{});
    process.env[flags[1]]='1';assert.equal(Object.keys(await loadDeveloperContent()).length,14);
    const response=await serveDeveloperContent(request(),names[0]);
    assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/webp');
    assert.equal(response.headers.get('cross-origin-resource-policy'),'same-origin');
    for(const headers of [{host:'example.com'},{origin:'https://example.com'},{'sec-fetch-site':'cross-site'}])assert.equal((await serveDeveloperContent(request(headers),names[0])).status,404);
    for(const name of ['../manifest.json','manifest.json','project-05.webp'])assert.equal((await serveDeveloperContent(request(),name)).status,404);
    await manifest({...entries,'unapproved.webp':item});assert.deepEqual(await loadDeveloperContent(),{});
    await manifest();const first=path.join(runtime,names[0]);await writeFile(first,'changed');assert.equal((await serveDeveloperContent(request(),names[0])).status,404);
    await rm(first);await symlink(path.join(runtime,names[1]),first);assert.equal((await serveDeveloperContent(request(),names[0])).status,404);
  } finally {
    process.chdir(original);flags.forEach((flag,i)=>{if(values[i]===undefined)delete process.env[flag];else process.env[flag]=values[i];});await rm(dir,{recursive:true,force:true});
  }
});
