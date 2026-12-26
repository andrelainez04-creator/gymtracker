/* TRACKLAINEZ · sw.js (OPCIONAL)
   Súbelo en la MISMA carpeta que tracklainez.html y la app abrirá sin
   internet. El navegador exige que este código sea un archivo aparte.
   Solo guarda la app y sus librerías; nunca toca tus datos. */
const CACHE = "tracklainez-1";
const CDN = "https://cdn.jsdelivr.net/";
const LIBS = [
  "npm/@tailwindcss/browser@4.3.5/dist/index.global.js",
  "npm/chart.js@4.6.4/dist/chart.umd.min.js",
  "npm/@fontsource-variable/archivo@6.0.0/files/archivo-latin-standard-normal.woff2"
].map(r => CDN + r);

// Al instalar: guarda las librerías y la página que ya está abierta
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  const abiertas = await self.clients.matchAll({ includeUncontrolled: true, type: "window" });
  await Promise.all([...LIBS, ...abiertas.map(p => p.url.split("#")[0])].map(u => c.add(u)));
  await self.skipWaiting();
})()));

// Al activar: borra versiones viejas de ESTA app
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith("tracklainez-") && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  // Librerías: primero lo guardado (tienen versión fija, no cambian)
  if (LIBS.includes(r.url)) e.respondWith(caches.match(r.url).then(g => g || fetch(r)));
  // La página: primero internet, para recibir tus cambios; si falla, lo guardado
  else if (r.mode === "navigate") e.respondWith((async () => {
    const c = await caches.open(CACHE), url = r.url.split("#")[0];
    try {
      const red = await fetch(r, { signal: AbortSignal.timeout(4000) });
      if (red.ok) await c.put(url, red.clone());
      return red;
    } catch { return (await c.match(url, { ignoreSearch: true })) || Response.error(); }
  })());
});
