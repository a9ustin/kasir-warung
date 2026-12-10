// Service worker minimal: syarat agar Chrome Android mau "Install app".
// Sengaja TIDAK meng-cache apa pun supaya data kasir (Supabase) & update deploy selalu fresh.
const OFFLINE_HTML = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title>
<style>body{font-family:sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#FAF9F6;color:#171717;text-align:center;padding:24px}
h1{font-size:20px;margin:0 0 8px}p{margin:0;color:#6b7280}</style></head>
<body><div><h1>Tidak ada koneksi internet</h1><p>Kasir butuh internet untuk sinkron ke Supabase. Coba lagi setelah online.</p></div></body></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return;
  event.respondWith(
    fetch(req).catch(
      () => new Response(OFFLINE_HTML, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
    )
  );
});
