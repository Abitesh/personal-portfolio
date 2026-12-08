export function resolveSource(source:string|undefined,local:boolean){
 if(!source)return undefined;
 if(source.startsWith('private:')){
  const name=source.slice(8);
  return local&&/^[a-z0-9][a-z0-9-]{0,79}\.(webp|mp3|ogg|wav)$/.test(name)?`http://127.0.0.1:3310/about-media/${name}`:undefined;
 }
 // Public-safe, owner-approved same-origin derivatives only.
 return source.startsWith('/')&&!source.startsWith('//')&&!source.includes('..')&&!source.includes('\\')?source:undefined;
}
