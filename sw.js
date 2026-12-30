// Օֆլայն աշխատանք. առաջին բացումից հետո խաղը բացվում է նաև առանց ինտերնետի։
// Ցանցն առաջնային է, ուստի թարմացումները երևում են միանգամից։
const CACHE = "kladovka-2";
const IDS = ["hayko", "davos", "gor", "hoso", "davod", "gev", "grig", "ero"];
const FILES = ["./", "css/style.css", "manifest.webmanifest", "assets/icon-192.png",
  "js/qrcode.js", ...["config", "fighters", "rigs", "media", "engine", "bot", "rooms", "sound", "rig", "arena", "stage", "scenes", "app"].map(f => `js/${f}.js`),
  ...["display-armenian", "display-latin", "text-armenian", "text-latin"].map(f => `assets/fonts/${f}.woff2`),
  ...IDS.flatMap(i => ["front", "quarter", "parts"].map(v => `assets/fighters/${i}-${v}.webp`)),
  ...IDS.flatMap(i => ["intro", "special", "hit", "win"].map(m => `assets/voice/${i}-${m}.mp3`))];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try { const r = await fetch(e.request); if (r.status === 200) c.put(e.request, r.clone()); return r; }
    catch (err) { const r = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === "navigate" && await c.match("./")); if (r) return r; throw err; }
  })());
});
