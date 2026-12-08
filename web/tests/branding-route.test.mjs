import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, rm, symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {GET} from '../src/app/branding/[asset]/route.ts';

test('branding route is opt-in, same-origin, exact-name and hash-validated', async()=>{
  const temp=await mkdtemp(path.join(tmpdir(),'brand-route-'));
  const root=path.join(temp,'private-assets/branding/runtime'),web=path.join(temp,'web');
  const old=process.cwd(), flags=[process.env.BRANDING_PRIVATE_REVIEW,process.env.NEXT_PUBLIC_BRANDING_REVIEW];
  const body=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0H1V1Z"/></svg>');
  const asset='clover-primary.svg';
  const manifest={version:1,assets:{[asset]:{bytes:body.length,sha256:createHash('sha256').update(body).digest('hex')}}};
  const request=(name=asset,headers={})=>GET(new Request('http://127.0.0.1:3200/branding/'+name,{headers:{host:'127.0.0.1:3200',...headers}}),{params:Promise.resolve({asset:name})});
  try{
    await mkdir(root,{recursive:true});await mkdir(web);await writeFile(path.join(root,asset),body);await writeFile(path.join(root,'manifest.json'),JSON.stringify(manifest));process.chdir(web);
    delete process.env.BRANDING_PRIVATE_REVIEW;delete process.env.NEXT_PUBLIC_BRANDING_REVIEW;
    assert.equal((await request()).status,404);
    process.env.BRANDING_PRIVATE_REVIEW='1';process.env.NEXT_PUBLIC_BRANDING_REVIEW='1';
    const response=await request();assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/svg+xml');assert.equal(response.headers.get('cross-origin-resource-policy'),'same-origin');assert.deepEqual(Buffer.from(await response.arrayBuffer()),body);
    for(const headers of [{host:'evil.example'},{origin:'https://evil.example'},{'sec-fetch-site':'cross-site'},{host:'127.0.0.1:9999'}])assert.equal((await request(asset,headers)).status,404);
    for(const name of ['../manifest.json','manifest.json','logo-primary.svg','unknown.svg','%2e%2e'])assert.equal((await request(name)).status,404);
    await writeFile(path.join(root,asset),Buffer.from('tampered'));assert.equal((await request()).status,404);
    await rm(path.join(root,asset));await writeFile(path.join(temp,'outside.svg'),body);await symlink(path.join(temp,'outside.svg'),path.join(root,asset));assert.equal((await request()).status,404);
  }finally{process.chdir(old);for(const [i,key] of ['BRANDING_PRIVATE_REVIEW','NEXT_PUBLIC_BRANDING_REVIEW'].entries()){if(flags[i]===undefined)delete process.env[key];else process.env[key]=flags[i];}await rm(temp,{recursive:true,force:true});}
});
