import {createHash} from 'node:crypto';
import {readFile,realpath,lstat} from 'node:fs/promises';
import path from 'node:path';
import type {NextRequest} from 'next/server';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const names=new Set([
  ...['clover','signature'].flatMap(mark=>['primary','black','white'].map(variant=>`${mark}-${variant}.svg`)),
  ...['designer','editor','developer','volleyball'].map(role=>`leaf-${role}.svg`),
  'clover-motion.webp','signature-motion.webp','favicon.svg','favicon.ico','favicon-16.png','favicon-32.png','favicon-48.png','favicon-180.png','favicon-512.png',
]);
const types:Record<string,string>={'.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon'};
const missing=()=>new Response(null,{status:404});

// Favicon requests have no CORS Origin, so use a separate same-origin, explicit
// local review gate. The existing Day 3 server and its allowlists stay untouched.
export async function GET(request:NextRequest,{params}:{params:Promise<{asset:string}>}) {
  if(process.env.BRANDING_PRIVATE_REVIEW!=='1'||process.env.NEXT_PUBLIC_BRANDING_REVIEW!=='1')return missing();
  if(!/^127\.0\.0\.1:(3000|3100|3200)$/.test(request.headers.get('host')??''))return missing();
  const fetchSite=request.headers.get('sec-fetch-site');
  if(fetchSite&&fetchSite!=='same-origin'&&fetchSite!=='none')return missing();
  const origin=request.headers.get('origin');
  if(origin&&origin!==`http://${request.headers.get('host')}`)return missing();
  const {asset}=await params;
  if(!names.has(asset))return missing();
  try{
    const root=path.resolve(process.cwd(),'../private-assets/branding/runtime');
    if(await realpath(root)!==root)return missing();
    async function checked(name:string,max:number){
      const file=path.join(root,name),stat=await lstat(file);
      if(!stat.isFile()||stat.isSymbolicLink()||stat.size>max||await realpath(file)!==file)throw new Error('invalid branding asset');
      return readFile(file);
    }
    const manifest=JSON.parse((await checked('manifest.json',64*1024)).toString('utf8'));
    const entry=manifest.assets?.[asset];
    if(manifest.version!==1||!entry)return missing();
    const body=await checked(asset,8*1024*1024);
    if(body.length!==entry.bytes||createHash('sha256').update(body).digest('hex')!==entry.sha256)return missing();
    return new Response(new Uint8Array(body),{headers:{'Content-Type':types[path.extname(asset)],'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; sandbox",'Cross-Origin-Resource-Policy':'same-origin'}});
  }catch{return missing();}
}
