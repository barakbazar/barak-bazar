const CACHE_NAME = "barak-bazar-v14";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./png%20192.png",
  "./png%20512.png"
];

// নতুন Service Worker ইনস্টল ও কোর ফাইল ক্যাশ করা
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((url) => cache.add(url).catch(() => {}))
      )
    )
  );
});

// পুরনো ক্যাশ মুছে ফেলে সাথে সাথে নতুন Service Worker চালু করা
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// রিকোয়েস্ট হ্যান্ডেল করা (Network-First, অফলাইন হলে ক্যাশ থেকে দেখাবে)
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Firebase বা বাইরের লিংক এবং sw.js নিজে বাদ রাখা
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(req)
            .then((cached) => cached || caches.match("./index.html"))
            .then((cached) => cached || caches.match("./"))
            .then((cached) => cached || new Response("Offline", { status: 503 }))
        )
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((response) => {
        if (response && response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(req).then((cached) => cached || Response.error())
      )
  );
});
