import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {ACTIONS,PAD_ACTIONS,DEFAULTS,normalizeControls,bindKey,bindPad,keyOf,padOf,translateKey,keyLabel,padKind,padLabel,deadzone,stickFrom,nextInDirection,readControls} from './public/controls.mjs';

test('every action has its own key and its own controller button',()=>{
 const keys=ACTIONS.map(a=>keyOf(DEFAULTS,a.id)),pads=PAD_ACTIONS.map(a=>padOf(DEFAULTS,a.id));
 assert.equal(new Set(keys).size,keys.length);assert.equal(new Set(pads).size,pads.length);
});
test('rebinding to a key in use swaps the two, so nothing is left without a key',()=>{
 const was=keyOf(DEFAULTS,'jump'),next=bindKey(normalizeControls({}),'jump',keyOf(DEFAULTS,'phone'));
 assert.equal(keyOf(next,'jump'),keyOf(DEFAULTS,'phone'));assert.equal(keyOf(next,'phone'),was);
 const all=ACTIONS.map(a=>keyOf(next,a.id));assert.equal(new Set(all).size,all.length);
});
test('Esc always means back and cannot be taken',()=>{const s=normalizeControls({});assert.equal(bindKey(s,'jump','Escape'),s);});
test('a remapped key does its new job and the old key goes quiet',()=>{
 const s=bindKey(normalizeControls({}),'forward','i');
 assert.equal(translateKey(s,'i'),translateKey(DEFAULTS,'w'));assert.notEqual(translateKey(s,'w'),translateKey(DEFAULTS,'w'));
});
test('controller buttons swap too',()=>{const [a,b]=PAD_ACTIONS,s=bindPad(normalizeControls({}),a.id,padOf(DEFAULTS,b.id));assert.equal(padOf(s,b.id),padOf(DEFAULTS,a.id));});
test('buttons are named as they are printed on the controller',()=>{
 assert.notEqual(padLabel(padKind('DualSense Wireless Controller'),0),padLabel(padKind('Xbox Wireless Controller'),0));assert.ok(keyLabel(' ').length>1);
});
test('damaged or blocked storage falls back to the defaults',()=>{
 for(const bad of [null,'x',{keys:5,pad:[],touch:'no'},{keys:{forward:{}}}])assert.equal(keyOf(normalizeControls(bad),'forward'),keyOf(DEFAULTS,'forward'));
 assert.equal(keyOf(readControls({getItem(){throw new Error('blocked');}}),'jump'),keyOf(DEFAULTS,'jump'));
 assert.equal(keyOf(readControls({getItem:()=>'{oops'}),'jump'),keyOf(DEFAULTS,'jump'));
});
test('a resting stick does not drift, and only a full push runs',()=>{
 const rest=deadzone(.05,-.05);assert.equal(rest.x,0);assert.equal(rest.y,0);
 const half=stickFrom(20,0,50),full=stickFrom(80,0,50);assert.equal(half.run,false);assert.equal(full.run,true);assert.ok(Math.hypot(full.x,full.y)<=1.001);
});
test('the D-pad picks the nearest thing in that direction',()=>{
 const r=(x,y)=>({x,y,w:10,h:10});
 const list=[r(0,0),r(50,0),r(100,0),r(0,50)];
 assert.equal(nextInDirection(list[0],list,'right'),1);assert.equal(nextInDirection(list[0],list,'down'),3);
});
test('the site bar steps aside for the Controls panel',()=>{
 assert.match(readFileSync('public/kairos-world.mjs','utf8'),/kairos-world:panel/);assert.match(readFileSync('public/kairos-world.css','utf8'),/panel-open \.world-dock/);
});

test('touch brake assist stops the car before the road runs out, and leaves open road alone',async()=>{
 const out=await build({entryPoints:['world-runtime/source/game/core/driving.ts'],bundle:true,write:false,format:'esm',platform:'node',logLevel:'silent',tsconfigRaw:{}});
 const {driveStep,shouldAssistBrake}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
 const cols=30,rows=6,map={id:'t',cols,rows,width:cols*32,height:rows*32,tiles:Array.from({length:rows},()=>'='.repeat(cols)),structures:[],portals:[]};
 let s={x:100,y:96,heading:0,speed:0},hit=0,top=0;
 assert.equal(shouldAssistBrake(map,{...s,speed:200}),false);
 for(let i=0;i<400;i++){s=driveStep(map,s,{throttle:1,steer:0,brake:shouldAssistBrake(map,s),maxSpeed:290},.05,[],c=>{hit=Math.max(hit,c.speed);});top=Math.max(top,s.speed);}
 assert.ok(top>200,'still quick on open road');assert.ok(hit<=60,`met the end at ${hit}`);assert.ok(s.x>800,'gets to the end of the road');
});
