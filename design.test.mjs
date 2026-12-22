import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {build} from 'esbuild';
const load=async file=>{const o=await build({entryPoints:[file],bundle:true,write:false,format:'esm',platform:'node',logLevel:'silent',alias:{'@':'./world-runtime/source'},tsconfigRaw:{}});return import('data:text/javascript;base64,'+Buffer.from(o.outputFiles[0].text).toString('base64'));};
const S='world-runtime/source/';
const {lowNeeds,nextGoal}=await load(S+'game/core/hud-rules.ts');
test('needs stay off screen until low, lowest first, three at most',()=>{
 assert.deepEqual(lowNeeds({energy:35,mood:80}),[]);
 const l=lowNeeds({energy:30,mood:5,hunger:20,social:34,at:1766400000000});
 assert.deepEqual(l.map(n=>n.id),['mood','hunger','energy']);assert.equal(l[0].urgent,true);assert.equal(l[1].urgent,false);
 assert.deepEqual(lowNeeds({energy:NaN}),[]);
});
test('one goal at a time, counting ones finished on this device',()=>{
 const q=[{id:'a',done:true},{id:'b'},{id:'c'}];
 assert.equal(nextGoal(q).quest.id,'b');assert.equal(nextGoal(q,{b:true}).quest.id,'c');assert.equal(nextGoal(q,{b:true}).done,2);
 assert.equal(nextGoal(q,{b:true,c:true}).quest,null);assert.equal(nextGoal([]),null);
});
test('every prop has an editable project and a small model without textures',()=>{
 const dir='public/world3d/props',glbs=readdirSync(dir).filter(f=>f.endsWith('.glb'));assert.ok(glbs.length>=16);let total=0;
 const ids=readFileSync(S+'components/game/world/props3d.ts','utf8').match(/PropId = ([^;]+)/)[1].match(/[a-z-]+(?=")/g).filter(Boolean);
 assert.deepEqual([...ids].sort(),glbs.map(f=>f.slice(0,-4)).sort());
 for(const f of glbs){const b=readFileSync(`${dir}/${f}`);total+=b.length;const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  assert.equal(b.readUInt32LE(8),b.length,f);assert.ok(!j.images,f);assert.ok(j.meshes.every(m=>'COLOR_0'in m.primitives[0].attributes),f);
  const tris=j.meshes.reduce((n,m)=>n+j.accessors[m.primitives[0].indices].count/3,0);assert.ok(tris>=150&&tris<=2500,`${f} ${tris}`);
  assert.ok(statSync(`assets-src/blockbench/${f.replace('.glb','.bbmodel')}`).size>1000);}
 assert.ok(total<300_000,`${total}`);
});
test('props face outwards, so light falls on top and not underneath',()=>{
 for(const id of ['lion','sofa','postbox','sheep','bench']){const b=readFileSync(`public/world3d/props/${id}.glb`),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);let vol=0;
  for(const m of j.meshes){const p=m.primitives[0],P=j.accessors[p.attributes.POSITION],I=j.accessors[p.indices],pv=j.bufferViews[P.bufferView].byteOffset,iv=j.bufferViews[I.bufferView].byteOffset,at=i=>[0,1,2].map(a=>bin.readFloatLE(pv+bin.readUInt16LE(iv+i*2)*12+a*4));
   for(let i=0;i<I.count;i+=3){const [A,B,C]=[at(i),at(i+1),at(i+2)];vol+=A[0]*(B[1]*C[2]-B[2]*C[1])-A[1]*(B[0]*C[2]-B[2]*C[0])+A[2]*(B[0]*C[1]-B[1]*C[0]);}}
  assert.ok(vol>0,id);}
});
test('each time of day has its own light, and night stays bright enough to play',async()=>{
 const {LIGHT,SUN_OFFSET,toonFragment}=await load(S+'game/core/world-light.ts');
 assert.equal(new Set(Object.values(LIGHT).map(l=>l.sky)).size,4);assert.ok(LIGHT.night.ambient>=1.5);
 const [x,y,z]=SUN_OFFSET,height=Math.atan2(y,Math.hypot(x,z))*180/Math.PI;assert.ok(height>35&&height<55);
 const out=toonFragment('#include <common>\n#include <opaque_fragment>');assert.match(out,/uRim/);assert.match(out,/#include <opaque_fragment>/);
});
test('every workplace can be built',async()=>{
 const w=await load(S+'game/core/world.ts');const make=w.workplaceMap??w.buildWorkplace??w.workplaceInterior;assert.ok(make,'find the builder');
 const {WORKPLACES}=await load(S+'game/core/careers.ts');
 for(const id of WORKPLACES.map(x=>x.id))assert.equal(make(id).id,`workplace-${id}`);
});
test('one HUD on every screen, with its own font',()=>{
 const slots=readFileSync(S+'components/game/world/hud-slots.tsx','utf8');assert.doesNotMatch(slots,/if \(!touch\) return/);
 assert.match(readFileSync('world-runtime/kairos-ui.css','utf8'),/font-family: Nunito; font-weight: 800/);
 assert.match(readFileSync('public/kairos-world.css','utf8'),/\n\.kairos-world-shell \.world-dock/);
});
