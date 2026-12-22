import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { stageBox } from './public/phone.mjs'; import { loadShare } from './public/kairos-world.mjs';
const read = (p) => fs.readFileSync(new URL('./' + p, import.meta.url), 'utf8');
test('a phone held upright still gets a landscape stage, with the notch on the right edge', () => {
  const up = stageBox(390, 844, { top: 47, right: 0, bottom: 34, left: 0 }); assert.equal(up.turned, true); assert.ok(up.width > up.height); assert.deepEqual([up.width, up.height], [844, 390]); assert.equal(up.inset.left, 47); assert.equal(up.inset.right, 34);
  const flat = stageBox(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }); assert.equal(flat.turned, false); assert.equal(flat.transform, 'none'); assert.equal(flat.inset.left, 47);
});
test('the apps never turn upright', () => { assert.ok(!/Portrait/.test(read('ios/App/App/Info.plist'))); assert.match(read('android/app/src/main/AndroidManifest.xml'), /screenOrientation="sensorLandscape"/); assert.equal(JSON.parse(read('public/manifest.webmanifest')).orientation, 'landscape'); });
test('phones have their own start screen with no scrolling; computers keep the site', () => { const css = read('public/phone.css'); assert.match(css, /\.ps \{ position: fixed; inset: 0; overflow: hidden/); assert.match(read('public/start.mjs'), /import\('\.\/app\.js'\)/); assert.match(read('public/app.js'), /phonePage\(\)\?mountPhoneStart/); });
test('the loading bar follows real files and never claims to be done early', () => { assert.equal(loadShare(0, 60), 2); assert.equal(loadShare(30, 60), 48); assert.equal(loadShare(500, 60), 96); });
