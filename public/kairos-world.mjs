// #life asks for offline Kairos Life, #quickplay for online; the world reads ?mode once.
function worldModeParam(){try{const m=localStorage.getItem('kairos-world-mode-request');localStorage.removeItem('kairos-world-mode-request');return m==='offline'||m==='online'?`&mode=${m}`:'';}catch{return '';}}
import {WORLD_ENABLED,worldLockedCard} from './world-availability.mjs';
import {mountGraceBrowser} from './grace-browser.mjs';
import {createAvatarStore} from './avatar.mjs';
import {phonePage} from './phone.mjs';
import {graceRoute} from './grace-catalog.mjs';
export function worldProfile(profile){return {id:String(profile.id).slice(0,100),name:String(profile.name).slice(0,30)};}
export function readWorldProgress(id,storage){
 const read=key=>{try{return JSON.parse((storage||window.localStorage).getItem(`kairos-world:${id}:${key}`)||'{}');}catch{return {};}};
 const story=read('kairos-ltbs-progress-v1'),economy=read('world-economy'),activities=read('activity-summary');
 return {grace:Math.max(0,Number(story.grace)||0),chapters:Object.keys(story.completed||{}).filter(key=>/^(david|ruth|esther|daniel)[:\-]/.test(key)).length,activities:Object.values(activities).reduce((n,value)=>n+(Math.max(0,Number(value))||0),0),xp:Math.max(0,Number(economy.xp)||0)};
}
export function worldJourney(profile){const p=readWorldProgress(profile.id);return `<section class="journal-section"><h2>Kairos World journey</h2><p>Progress for this player on this device.</p><div class="stat-grid"><article><b>${p.grace}</b><span>Grace earned</span></article><article><b>${p.chapters}<small>/24</small></b><span>story chapters completed</span></article><article><b>${p.activities}</b><span>Scripture & outreach activities</span></article><article><b>${p.xp}</b><span>exploration XP</span></article></div>${WORLD_ENABLED?'<a class="kg-btn kg-btn-gold" href="#world">Return to Kairos World</a>':'<p class="bible-small">Kairos World is locked for now · Coming soon.</p>'}</section>`;}
export function worldMessage(event,origin,source){
 if(event.origin!==origin||event.source!==source)return null;
 return ['ready','mounted','navigate','activity','grace','location'].find(type=>event.data?.type===`kairos-world:${type}`)||null;
}
export function worldInstructions(){return `<dialog class="world-guide" aria-labelledby="world-guide-title"><form method="dialog" class="world-guide-top"><span class="eyebrow">YOUR ADVENTURE STARTS HERE</span><button class="secondary" aria-label="Close how to play">Close ×</button></form><h1 id="world-guide-title">How to play Kairos World</h1><p class="world-guide-intro">Explore London, share a kind word and step into stories from the Bible.</p><div class="world-guide-grid"><section><h2>Move & explore</h2><dl><div><dt>Walk</dt><dd><kbd>WASD</kbd> or arrow keys</dd></div><div><dt>Jump</dt><dd><kbd>Space</kbd></dd></div><div><dt>Interact</dt><dd><kbd>E</kbd> or <kbd>Enter</kbd> when a prompt appears</dd></div><div><dt>Zoom</dt><dd>Mouse wheel or the on-screen − / + controls</dd></div></dl><p>Click inside the world first so it receives your keyboard controls.</p></section><section><h2>Playing on a phone?</h2><p>Drag the on-screen joystick to walk. Tap <strong>Jump</strong> to jump, and tap nearby interaction prompts to enter doors or use objects.</p><p>Use the − / + buttons to adjust your view. Open the game phone for the Bible, wardrobe and map.</p></section><section><h2>Find your next destination</h2><p>Tap the minimap or open the map from your game phone. The islands are separate places connected by train.</p><p>Go to a train station, follow its boarding prompt and choose your destination. Travel to Kharis Forest and follow the woodland trail to the church.</p></section><section><h2>Talk to your neighbours</h2><p>Walk near a resident and select <strong>Preach / talk</strong> or press <kbd>F</kbd> when the prompt appears.</p><p>Listen to their situation, choose thoughtful responses and complete follow-up conversations when available.</p></section><section><h2>Enter a Bible story</h2><p>Open <strong>LTBS · Stories & games</strong>. Choose David, Ruth, Esther or Daniel, then enter a story chapter.</p><p>Watch the scene, explore the story world, find the discoveries and answer the decision prompt. Finish chapters to continue the journey and earn <strong>Grace</strong>.</p></section><section><h2>Make it your journey</h2><p>Use the game phone to read Scripture or change your character. Try the Scripture challenges in LTBS and check <strong>My journey</strong> for your progress.</p><p>Your saves belong to the selected player on this device. Open this guide again any time with <strong>How to play</strong>.</p></section></div><form method="dialog" class="world-guide-bottom"><button class="primary">Back to the world →</button></form></dialog>`;}
const TIPS={touch:['Left thumb walks. Right thumb looks around.','Stand near somebody and tap the gold button to talk.','Your phone has the Bible, prayer and your map.','Lay out the buttons your way in Settings, Controls.'],keys:['WASD walks, and the mouse looks around.','Press E near somebody to talk.','Press Tab for your phone: the Bible, prayer and your map.','A controller works too. Just press a button on it.']};
/** Real progress: how many of the world's files have arrived, against how many it took last time. */
export function loadShare(got,expected){return Math.max(2,Math.min(96,Math.round(got/Math.max(1,expected)*96)));}
function loadingBar(box,frame){
 const KEY='kairos-world-files',bar=box.querySelector('.wl-bar'),tip=box.querySelector('.wl-tip'),pct=box.querySelector('.wl-pct'),tips=TIPS[matchMedia('(pointer: coarse)').matches?'touch':'keys'];let best=2,n=Math.floor(Math.random()*tips.length),expected=60;try{expected=Number(localStorage.getItem(KEY))||60;}catch{}
 const count=()=>{try{return frame.contentWindow.performance.getEntriesByType('resource').length;}catch{return 0;}},show=v=>{best=Math.max(best,v);bar.firstElementChild.style.transform=`scaleX(${best/100})`;pct.textContent=`${best}%`;bar.setAttribute('aria-valuenow',String(best));};
 tip.textContent=tips[n];show(2);const a=setInterval(()=>show(loadShare(count(),expected)),200),b=setInterval(()=>{tip.textContent=tips[++n%tips.length];},4200),stop=()=>{clearInterval(a);clearInterval(b);};
 return {stop,done(){stop();show(100);const c=count();if(c>5)try{localStorage.setItem(KEY,String(c));}catch{}}};
}
export function mountKairosWorld(root,profile,{initialRoute=null,party=null}={}){
 if(!WORLD_ENABLED){root.innerHTML=worldLockedCard();return {dispose(){}};}

 const wanted=worldModeParam(); // A phone has already chosen on its start screen, so it goes straight in.
 root.innerHTML=`<section class="kairos-world-shell" aria-label="Kairos World"><div class="world-stage"><iframe title="Kairos World — explore and enter Bible stories" allow="autoplay; fullscreen; gamepad; microphone" src="/world/index.html?${party!==null?`party=${party}`:`map=${wanted.includes("offline")?"city":"grand-lobby"}${wanted.includes("offline")?wanted:""}`}"></iframe><div class="world-loading" role="status"><div class="wl-panel"><div><h1>Entering Kairos World</h1><p class="wl-tip"></p></div><span class="wl-pct" aria-hidden="true">0%</span><div class="wl-bar" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100"><i></i></div><button class="world-retry" hidden>Try again</button></div></div></div><nav class="world-dock" aria-label="World apps"><button class="open-grace" data-grace="home"><b class="grace-mark" aria-hidden="true">g</b> Grace</button><button data-grace="atlas">World map</button><button data-grace="social">Social</button><button class="world-help" data-optional>How to play</button><button class="world-fullscreen" aria-label="Toggle browser fullscreen">⛶</button></nav><span class="world-location">London Square · Kairos World</span><dialog class="grace-window" aria-label="Grace in-game browser"></dialog>${worldInstructions()}</section>`;
 const frame=root.querySelector('iframe'),loading=root.querySelector('.world-loading'),retry=root.querySelector('.world-retry');
 addEventListener('message',e=>{if(e.origin===location.origin&&e.data?.type==='kairos-world:menu')root.querySelector('.kairos-world-shell')?.classList.toggle('menu-open',!!e.data.open);});
 addEventListener('message',e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='kairos-world:panel')root.querySelector('.kairos-world-shell')?.classList.toggle('panel-open',!!e.data.open);});
 const guide=root.querySelector('.world-guide');
 root.querySelector('.world-help').onclick=()=>{const f=root.querySelector('iframe');try{f.contentWindow.postMessage({type:'kairos-world:replay-training'},location.origin);f.focus();}catch{grace.open('help');}};
 guide.addEventListener('close',()=>{frame.inert=false;frame.focus();});
 const appearance=()=>createAvatarStore(profile.id).get();
 const sendMessage=message=>frame.contentWindow?.postMessage(message,location.origin);
 const grace=mountGraceBrowser(root.querySelector('.grace-window'),{world:frame,profile,appearance,send:sendMessage});
 root.querySelectorAll('[data-grace]').forEach(button=>button.onclick=()=>grace.open(button.dataset.grace));
 const send=()=>sendMessage({type:'kairos-world:profile',profile:worldProfile(profile),appearance:appearance()});
 const listener=event=>{
  const type=worldMessage(event,location.origin,frame.contentWindow);
  if(type==='ready')send();
  if(type==='mounted'){progress.done();loading.hidden=true;clearTimeout(timer);if(initialRoute){grace.open(initialRoute);initialRoute=null;}else if(!guide.open)frame.focus();}
  if(type==='navigate')grace.open(event.data.route==='multiplayer'?'social':graceRoute(event.data.route));
  if(type==='grace')grace.open(graceRoute(event.data.route));
  if(type==='location'){root.querySelector('.world-location').textContent=`${String(event.data.name||'Kairos World').slice(0,60)} · ${event.data.world==='ltbs'?'LTBS World':'Kairos World'}`;root.querySelector('.grace-window').dataset.island=String(event.data.mapId||'city');}
 };
 // Phones tell only the outer page where the notch and home bar are: pass that on to the game inside.
 const probe=document.createElement('i');probe.className='safe-probe';root.append(probe);
 const edges=()=>{try{const s=getComputedStyle(probe),d=frame.contentDocument?.documentElement;if(d)for(const [k,v]of [['--sat',s.paddingTop],['--sar',s.paddingRight],['--sab',s.paddingBottom],['--sal',s.paddingLeft]])d.style.setProperty(k,v);}catch{}};
 const progress=loadingBar(loading,frame);frame.addEventListener('load',edges);addEventListener('kairos:edges',edges);addEventListener('resize',edges);const turned=()=>setTimeout(edges,250);screen.orientation?.addEventListener?.('change',turned);
 const timer=setTimeout(()=>{if(!loading.hidden){progress.stop();loading.querySelector('p').textContent='The world is taking longer to load. Try again if it does not appear.';retry.hidden=false;}},45000);
 window.addEventListener('message',listener);frame.addEventListener('load',send);
 retry.onclick=()=>{retry.hidden=true;frame.src='/world/index.html?map=grand-lobby';};
 root.querySelector('.world-fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.querySelector('.kairos-world-shell').requestFullscreen();}catch{}};
 return {dispose(){progress.stop();removeEventListener('kairos:edges',edges);grace.dispose();clearTimeout(timer);window.removeEventListener('message',listener);frame.removeEventListener('load',send);removeEventListener('resize',edges);screen.orientation?.removeEventListener?.('change',turned);frame.remove();document.documentElement.classList.remove('world-playing');}};
}
