const V = "lampara-app-v10"; const BLOBS = "lampara-blobs"; const FONTS = "lampara-fonts";
const FILES = ["./", "index.html", "manifest.json", "rv1909.json", "pdfjs/pdf.min.js", "pdfjs/pdf.worker.min.js", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => Promise.all(FILES.map(f => fetch(new Request(f, {cache:"reload"})).then(r => { if (r.ok) return c.put(f, r); })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("lampara-app-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
function withTimeout(p, ms){ return new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("timeout")), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); }); }
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.origin === location.origin && u.pathname.startsWith("/_blob/")){
    e.respondWith(caches.open(BLOBS).then(c => c.match(location.origin + u.pathname)).then(r => r || new Response("", {status:404}))); return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.open(FONTS).then(async c => { const hit = await c.match(e.request); if (hit) return hit; try{ const r = await fetch(e.request); c.put(e.request, r.clone()); return r; }catch(_){ return new Response("", {status:503}); } })); return;
  }
  if (u.origin !== location.origin) return;
  if (e.request.mode === "navigate"){
    // Con señal: la versión más nueva (así las mejoras llegan al abrir la app). Sin señal: la guardada.
    e.respondWith((async () => {
      const c = await caches.open(V);
      try{ const r = await withTimeout(fetch("index.html", {cache:"no-cache"}), 4000); if (r.ok){ c.put("index.html", r.clone()); return r; } }catch(_){}
      return (await c.match("index.html")) || (await caches.match("index.html")) || fetch(e.request);
    })());
    return;
  }
  e.respondWith(caches.match(e.request, {ignoreSearch:true}).then(r => r || fetch(e.request).then(res => { if (res.ok){ const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return res; })));
});
