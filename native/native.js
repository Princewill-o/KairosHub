// Runs first in every page of the iOS and Android apps (added by scripts/build-native.mjs).
// The game itself is inside the app; accounts, Scripture and family progress still
// come from the live site, through the phone's own network stack and cookie store.
(() => {
  let host = window;
  try { if (window.top && window.top.Capacitor) host = window.top; } catch { /* not ours */ }
  const cap = host.Capacitor;
  if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
  const SITE = "__SITE__";
  window.KAIROS_NATIVE = cap.getPlatform();
  window.KAIROS_WORLD_SERVER = window.KAIROS_WORLD_SERVER || SITE.replace(/^http/, "ws");
  const http = cap.Plugins && cap.Plugins.CapacitorHttp, web = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const raw = typeof input === "string" ? input : input && input.url, url = new URL(raw, location.href);
    if (!http || url.origin !== location.origin || !url.pathname.startsWith("/api/")) return web(input, init);
    if (init.signal && init.signal.aborted) throw init.signal.reason;
    const headers = { Accept: "application/json", Origin: SITE };
    new Headers(init.headers || (typeof input === "object" ? input.headers : undefined)).forEach((v, k) => { headers[k.replace(/(^|-)[a-z]/g, (c) => c.toUpperCase())] = v; });
    let data = init.body; if (typeof data === "string" && /json/i.test(headers["Content-Type"] || "")) { try { data = JSON.parse(data); } catch { /* sent as text */ } }
    const asked = http.request({ url: SITE + url.pathname + url.search, method: (init.method || "GET").toUpperCase(), headers, data, responseType: "text", connectTimeout: 15000, readTimeout: 20000 });
    const stopped = init.signal && new Promise((_, no) => init.signal.addEventListener("abort", () => no(init.signal.reason), { once: true }));
    const r = await (stopped ? Promise.race([asked, stopped]) : asked);
    const body = typeof r.data === "string" ? r.data : JSON.stringify(r.data);
    return new Response([204, 304].includes(r.status) ? null : body, { status: r.status, headers: { "Content-Type": (r.headers && (r.headers["Content-Type"] || r.headers["content-type"])) || "application/json" } });
  };
  if (window !== host) return;
  document.documentElement.classList.add("native-app", "native-" + window.KAIROS_NATIVE);
  const P = cap.Plugins || {};
  // The phone's back button: close what is open, then go back, then leave.
  P.App && P.App.addListener("backButton", () => {
    const h = location.hash;
    if (!h || h === "#landing") P.App.exitApp();
    else if (h.startsWith("#kids/")) location.hash = h.startsWith("#kids/teach/") ? "#kids/teach" : "#kids";
    else if (h === "#world") { const f = document.querySelector("iframe"); const w = f && f.contentWindow; if (w) { w.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); } }
    else location.hash = "#landing";
  });
  // Pause sound and motion while the app is in the background.
  P.App && P.App.addListener("appStateChange", ({ isActive }) => { document.querySelectorAll("audio,video").forEach((m) => { if (!isActive) m.pause(); }); if (!isActive && window.speechSynthesis) speechSynthesis.cancel(); });
  // iOS: let the home bar fade while you play. Android does its own full screen in MainActivity.
  try { if (window.Capacitor.getPlatform() === 'ios' && P.SystemBars) P.SystemBars.hide({ bar: 'NavigationBar' }); } catch { /* cosmetic only */ }
  const ready = () => setTimeout(() => P.SplashScreen && P.SplashScreen.hide({ fadeOutDuration: 300 }), 250);
  document.readyState === "complete" ? ready() : addEventListener("load", ready);
  setTimeout(ready, 6000);
})();
