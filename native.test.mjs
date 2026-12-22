import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
const source = (await fs.readFile('native/native.js', 'utf8')).replace('__SITE__', 'https://live.test');
function phone(native = true) {
  const asked = [], web = [], listeners = {};
  const window = { fetch: async (u) => { web.push(u); return new Response('local'); }, Capacitor: { isNativePlatform: () => native, getPlatform: () => 'ios', Plugins: { CapacitorHttp: { request: async (r) => { asked.push(r); return { status: r.url.includes('missing') ? 404 : 200, data: '{"ok":true}', headers: { 'Content-Type': 'application/json' } }; } }, App: { addListener: (k, f) => { listeners[k] = f; }, exitApp: () => { window.left = true; } } } } };
  window.top = window; const location = { origin: 'https://localhost', href: 'https://localhost/', hash: '' };
  vm.runInNewContext(source, { window, location, document: { documentElement: { classList: { add() {} } }, readyState: 'complete', querySelector: () => null, querySelectorAll: () => [] }, URL, Headers, Response, Promise, JSON, setTimeout: () => 0, addEventListener() {} });
  return { window, asked, web, listeners, location };
}
test('in the app, API calls reach the live site and game files stay local', async () => {
  const p = phone(), r = await p.window.fetch('/api/family/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"email":"a@b.c"}' });
  assert.equal((await r.json()).ok, true); assert.equal(p.asked[0].url, 'https://live.test/api/family/login'); assert.equal(p.asked[0].headers.Origin, 'https://live.test'); assert.equal(p.asked[0].data.email, 'a@b.c');
  assert.equal((await p.window.fetch('/api/missing?x=1')).status, 404); assert.equal(p.asked[1].url, 'https://live.test/api/missing?x=1');
  await p.window.fetch('/world3d/bus.glb'); await p.window.fetch('https://elsewhere.test/api/x'); assert.equal(p.web.length, 2); assert.equal(p.window.KAIROS_NATIVE, 'ios');
});
test('on the website the bridge does nothing', () => { const p = phone(false); assert.equal(p.window.KAIROS_NATIVE, undefined); assert.deepEqual(p.listeners, {}); });
test('the back button steps back through the app before leaving it', () => { const p = phone(); p.location.hash = '#kids/noah'; p.listeners.backButton(); assert.equal(p.location.hash, '#kids'); p.listeners.backButton(); assert.equal(p.location.hash, '#landing'); p.listeners.backButton(); assert.equal(p.window.left, true); });
test('both stores get the same app id, and no signing secret is in the project', async () => {
  const { appId } = JSON.parse(await fs.readFile('capacitor.config.json', 'utf8')), gradle = await fs.readFile('android/app/build.gradle', 'utf8'), xcode = await fs.readFile('ios/App/App.xcodeproj/project.pbxproj', 'utf8');
  assert.ok(gradle.includes(`applicationId "${appId}"`)); assert.ok(xcode.includes(`PRODUCT_BUNDLE_IDENTIFIER = ${appId};`)); assert.doesNotMatch(gradle, /storePassword\s+["']/); await fs.access('public/privacy.html');
});
test('fonts ship with the site instead of being fetched from another company', async () => { for (const f of ['styles.css', 'audience.css', 'theme.css']) { const css = await fs.readFile('public/' + f, 'utf8'); assert.doesNotMatch(css, /googleapis/); for (const [, u] of css.matchAll(/url\("(\/fonts\/[^"]+)"\)/g)) await fs.access('public' + u); } });

test('the iOS shell only overrides what Capacitor leaves open',async()=>{
 const {readFileSync}=await import('node:fs');
 assert.doesNotMatch(readFileSync('ios/App/App/CapacitorView.swift','utf8'),/override var prefersHomeIndicatorAutoHidden/);
 assert.match(readFileSync('native/native.js','utf8'),/SystemBars\.hide\(\{ bar: 'NavigationBar' \}\)/);
});
