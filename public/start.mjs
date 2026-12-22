// Phones in a browser get the landscape stage; the apps, the stage itself and computers get the site.
import { needsStage, mountStage, phonePage } from './phone.mjs';
if (needsStage()) mountStage();
else { if (phonePage()) document.documentElement.classList.add('ph'); import('./app.js'); }
