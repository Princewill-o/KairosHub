import {assetUrl} from './asset-url.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';
// Pictures, models, voices and the Bible: they never change inside one version, so once a
// device has one it is used straight away. Everything else asks for news first.
const HEAVY=['world','world3d','voice','scripture','characters','campaign','brand'];
export async function writeOffline(){
 const files=[],all=[],hash=createHash('sha256'),heavy=createHash('sha256');
 async function walk(dir,big=false){for(const f of await fs.readdir(dir,{withFileTypes:true})){
  if(f.name.startsWith('.')||['sw.js','files.json'].includes(f.name)||(path.resolve(dir)===path.resolve('public/playmessages')&&['art','transcripts'].includes(f.name))||f.name.endsWith('.mp4'))continue;
  const p=path.join(dir,f.name),h=big||(dir==='public'&&HEAVY.includes(f.name));
  if(f.isDirectory())await walk(p,h);else{const url=assetUrl(path.relative('public',p)),data=await fs.readFile(p);all.push(url);heavy.update(url).update(data);if(!h){files.push(url);hash.update(data);}}}}
 await walk('public');files.push('/');const version=hash.digest('hex').slice(0,12),cache=`kairos-files-${heavy.digest('hex').slice(0,12)}`;
 await fs.writeFile('public/files.json',JSON.stringify({cache,files:[...all,'/']}));
 await fs.writeFile('public/sw.js',`const CACHE='kairos-arcade-${version}',KEPT='${cache}';
const FILES=${JSON.stringify(files)};
const STILL=/^\\/(?:world\\/chunks|world3d|voice|scripture|characters|campaign|brand|assets|skins|kids|menu|lessons|studio|fonts)\\//;
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^kairos-(?:arcade|files)-/.test(k)&&k!==CACHE&&k!==KEPT).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const keep=(name,q,r)=>{if(r.ok&&r.status===200){const copy=r.clone();caches.open(name).then(c=>c.put(q,copy)).catch(()=>{});}return r;};
const gone=()=>new Response('Offline: this page is not cached yet.',{status:503});
// A slow connection shouldn't hold the game up: after four seconds the copy on the device is used.
const news=async q=>{const kept=()=>caches.match(q,{ignoreSearch:q.mode==='navigate'});try{return await Promise.race([fetch(q).then(r=>keep(CACHE,q,r)),new Promise((ok,no)=>setTimeout(async()=>{const c=await kept();if(c)ok(c);},4000))]);}catch{return await kept()||gone();}};
const still=async q=>{const c=await caches.match(q);if(c)return c;try{return keep(KEPT,q,await fetch(q));}catch{return gone();}};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/unity-build/')||u.pathname.startsWith('/api/')||u.pathname.startsWith('/signin-')||u.pathname.startsWith('/signout-')||u.pathname==='/relay-info'||u.pathname==='/files.json'||u.pathname.endsWith('.mp4')||e.request.headers.has('range'))return;e.respondWith(STILL.test(u.pathname)?still(e.request):news(e.request));});
`);}
