import {WORLD_ENABLED,worldLockedCard} from '../public/world-availability.mjs';
import React, {useState,useEffect} from 'react';
import { createRoot } from 'react-dom/client';
import { WorldApp } from '@/components/game/world/world-app';
import { CrashGuard } from '@/components/game/world/crash-guard';
import { DEFAULT_AVATAR } from '@/game/core/cosmetics';
import { STARTER_LAYOUT, HOMES } from '@/game/core/homes';
import { KP2_LONDON_BRANCH } from '@/game/core/affiliation';
import { PartyApp } from '@/components/game/party/party-app';
import { scopedStorage } from './bridge/storage.mjs';
import {worldAppearance} from '../public/grace-avatar.mjs';

const element=document.getElementById('world-root')!;
let mounted=false;
let originalStorage:Storage|null=null;try{originalStorage=window.localStorage;}catch{}
function mount(profile:{id:string;name:string;appearance?:unknown}){
  if(!WORLD_ENABLED){element.innerHTML=worldLockedCard();return;}
  if(mounted)return;mounted=true;
  // The iframe has its own storage view, scoped to the selected KairosHub player.
  const prefix=`kairos-world:${profile.id}:`;
  // Online quick play uses the player's own world data. Offline Kairos Life gives every
  // life its own, separate storage: a new character starts with a new phone, contacts,
  // money, home and progress, and nothing in a life is linked back to the online profile.
  const root=scopedStorage(originalStorage,prefix);
  const asked=new URLSearchParams(location.search).get('mode');
  if(asked==='offline'||asked==='online')root.setItem('life-mode',asked);
  const mode=root.getItem('life-mode');
  let lifeId:string|null=null;try{lifeId=JSON.parse(root.getItem('life-current')||'null')?.id??null;}catch{}
  const offline=mode==='offline'&&!!lifeId;
  const storage=offline?scopedStorage(originalStorage,`${prefix}life:${lifeId}:`):root;
  if(offline&&root.getItem('life-fresh')){
    // A brand-new life: every needs bar starts full.
    const now=Date.now();storage.setItem('illuminated:needs',JSON.stringify({energy:100,focus:100,mood:100,hunger:100,social:100,hygiene:100,at:now}));
    root.removeItem('life-fresh');
  }
  (window as any).__kairosRoot=root;(window as any).__kairosOffline=mode==='offline';
  Object.defineProperty(window,'localStorage',{value:storage,configurable:true});
  function Game(){
  const [,update]=useState(0);useEffect(()=>{const refresh=()=>update(n=>n+1);window.addEventListener('kairos-world:refresh',refresh);return()=>window.removeEventListener('kairos-world:refresh',refresh);},[]);
  let economy={xp:0,spent:0,cars:['sedan']};try{economy={...economy,...JSON.parse(storage.getItem('world-economy')||'{}')};}catch{}
  let home={claimed:true,owned:['studio'],current:'studio',layout:STARTER_LAYOUT,furniture:{},style:0};try{home={...home,...JSON.parse(storage.getItem('world-home')||'{}')};home.style=HOMES.find(h=>h.id===home.current)?.style??0;}catch{}
  return <WorldApp me={{id:profile.id,username:profile.name,avatar:{...DEFAULT_AVATAR,...worldAppearance(profile.appearance)},org:null,badge:null,pass:null,publicKey:null,affiliation:KP2_LONDON_BRANCH}} initialMap={new URLSearchParams(location.search).get('map')||'city'} initialServer="lse-1" home={home} clout={-economy.spent} xp={economy.xp} cars={economy.cars} quests={[
    {id:'kharis',title:'Visit Kharis Church',tag:'Explore'},
    {id:'bible',title:'Read a chapter of Scripture',tag:'Bible',href:'/bible'},
    {id:'outreach',title:'Start a kind conversation',tag:'Outreach'},
    {id:'stories',title:'Travel to LTBS and enter a Bible story',tag:'Story'},
  ]}/>;}
  // Party games are a place of their own: no world is loaded underneath.
  const party=new URLSearchParams(location.search).get('party');
  if(party!==null){
    createRoot(element).render(<CrashGuard name="party"><PartyApp name={profile.name} avatar={{...DEFAULT_AVATAR,...worldAppearance(profile.appearance)}} start={party} onLeave={()=>location.replace('/world/index.html?map=grand-lobby')}/></CrashGuard>);
    parent.postMessage({type:'kairos-world:mounted'},location.origin);parent.postMessage({type:'kairos-world:panel',open:true},location.origin);return;
  }
  createRoot(element).render(<CrashGuard name="world"><Game/></CrashGuard>);
  parent.postMessage({type:'kairos-world:mounted'},location.origin);
}
window.addEventListener('message',event=>{if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='kairos-world:profile')return;const p=event.data.profile;if(!p||typeof p.id!=='string'||typeof p.name!=='string')return;mount({id:p.id.slice(0,100),name:p.name.slice(0,30),appearance:event.data.appearance});});
parent.postMessage({type:'kairos-world:ready'},location.origin);
if(parent===window)location.replace('/#world');
