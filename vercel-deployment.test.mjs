import test from 'node:test';
import assert from 'node:assert/strict';
import {handleVercelApi} from './server/vercel-api.mjs';
test('Vercel forwards room requests without trusting client identity headers',async()=>{
 const response=await handleVercelApi(new Request('https://kairos.vercel.app/api/rooms',{method:'POST',headers:{Origin:'https://kairos.vercel.app','Content-Type':'application/json','oai-authenticated-user-id':'forged'},body:'{"name":"Guest"}'}),async(url,init)=>{
 assert.equal(String(url),'https://kairos-story-games.packzpackz50.chatgpt.site/api/rooms');
 assert.equal(new Headers(init.headers).get('oai-authenticated-user-id'),null);
 assert.equal(new Headers(init.headers).get('origin'),'https://kairos-story-games.packzpackz50.chatgpt.site');
 return Response.json({room:{code:'ABCDEF'}},{status:201});
 });assert.equal(response.status,201);
});
test('Vercel rejects foreign origins and unsupported proxy paths',async()=>{
 const fail=()=>{throw Error('should not fetch');};
 assert.equal((await handleVercelApi(new Request('https://kairos.vercel.app/api/rooms',{method:'POST',headers:{Origin:'https://evil.test'}}),fail)).status,403);
 assert.equal((await handleVercelApi(new Request('https://kairos.vercel.app/api/arbitrary'),fail)).status,404);
 assert.equal((await handleVercelApi(new Request('https://kairos.vercel.app/api/profile',{headers:{'oai-authenticated-user-id':'forged'}}),fail)).status,401);
});

test('family proxy forwards only its session cookie, relays secure cookies and rejects foreign origins', async()=>{
 let seen;
 const fetcher=async(url,options)=>{seen={url,options};return new Response(JSON.stringify({parent:{name:'Kofi'}}),{status:200,headers:{'Content-Type':'application/json','Set-Cookie':'kairos_family=abc; Path=/; HttpOnly; SameSite=Strict; Secure'}});};
 const r=await handleVercelApi(new Request('https://kairos.vercel.app/api/family/login',{method:'POST',headers:{Origin:'https://kairos.vercel.app',Cookie:'kairos_family=abc; other=secret','oai-authenticated-user-id':'spoofed'},body:JSON.stringify({email:'k@example.com',password:'a long password'})}),fetcher);
 assert.equal(r.status,200);assert.match(r.headers.get('set-cookie'),/HttpOnly/);assert.equal(seen.options.headers.get('cookie'),'kairos_family=abc');assert.equal(seen.options.headers.has('oai-authenticated-user-id'),false);
 assert.equal((await handleVercelApi(new Request('https://kairos.vercel.app/api/family/login',{method:'POST',headers:{Origin:'https://elsewhere.test'},body:'{}'}),fetcher)).status,403);
});

test('every account route the game uses gets through the gateway, and nothing else does', async()=>{
 const asked=[],fetcher=async url=>{asked.push(String(url));return new Response('{}',{status:200,headers:{'Content-Type':'application/json'}});};
 const call=(p,method='POST')=>handleVercelApi(new Request('https://kairos.vercel.app/api/family'+p,{method,headers:{Origin:'https://kairos.vercel.app'},body:method==='POST'?'{}':undefined}),fetcher);
 for(const p of ['/signup','/login','/logout','/verify','/resend','/delete','/children','/play','/kharis/member','/kharis/activity'])assert.equal((await call(p)).status,200,p);
 assert.equal((await call('/kharis','GET')).status,200);
 const n=asked.length;for(const p of ['/admin','/delete/all','/kharis/other'])assert.equal((await call(p)).status,404,p);assert.equal(asked.length,n);
});
