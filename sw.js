const CACHE_NAME = "zmax-global-v35";

const APP_FILES = [
  "./",
  "./index.html",
  "./alerts.html",
  "./feature-page.js",
  "./feature-page.css",
  "./economic-calendar.html",
  "./backtest-lab.html",
  "./market-intelligence.html",
  "./currency-strength.html",
  "./market-sentiment.html",
  "./economic-calendar.js",
  "./assets/economic-calendar-cover.svg",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./journal.html",
  "./journal.css",
  "./journal.js",
  "./admin.html",
  "./admin.css",
  "./admin.js",
  "./academy.html",
  "./academy.css",
  "./assets/gann-course-banner.svg",
  "./assets/course-gann.svg",
  "./assets/course-utofx.svg",
  "./assets/course-golshahian.svg",
  "./assets/course-khakestar.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_FILES);
    })
  );

  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );

  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();

          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, copy);
          });
        }

        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);

        if (cached) return cached;

        if (event.request.mode === "navigate") {
          return caches.match("./index.html");
        }

        return new Response("Offline", {
          status: 503,
          statusText: "Offline"
        });
      })
  );
});
