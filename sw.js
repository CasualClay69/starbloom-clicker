"use strict";
// =====================================================
//  SERVICE WORKER – macht Starbloom offline spielbar
//  Strategie „stale-while-revalidate“: sofort aus dem Speicher, im Hintergrund die neueste Datei holen.
//  Neue oder umbenannte Dateien hier in DATEIEN eintragen und js/version.js hochzählen.
// =====================================================
importScripts("js/version.js");   // liefert APP_VERSION
const CACHE = "starbloom-clicker-v" + APP_VERSION;

const DATEIEN = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/stil.css",
  "assets/fonts/fredoka-latin.woff2",
  "assets/fonts/fredoka-latin-ext.woff2",
  "assets/fonts/nunito-cyrillic.woff2",
  "js/sprache-zh.js",
  "js/sprache-ru.js",
  "js/sprache-es.js",
  "js/sprache-pt.js",
  "js/version.js",
  "js/basis.js",
  "js/formeln.js",
  "js/daten.js",
  "js/icons.js",
  "js/grafik.js",
  "js/ton.js",
  "js/spiel.js",
  "js/ui.js",
  "js/einfuehrung.js",
  "js/sticker.js",
  "js/buch.js",
  "js/begleiter.js",
  "js/baum.js",
  "js/ende.js",
  "js/auftraege.js",
  "js/kleider.js",
  "js/fortschritt.js",
  "js/dev.js",
  "js/editor.js",
  "js/main.js",
  "js/app.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

// nur eigene alte Caches löschen – andere Spiele auf derselben Adresse nicht anfassen
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(namen => Promise.all(namen.filter(n => n.startsWith("starbloom-clicker") && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const anfrage = e.request, adresse = new URL(anfrage.url);
  if (anfrage.method !== "GET" || adresse.origin !== self.location.origin) return;
  if (adresse.searchParams.has("frisch")) return;   // Versions-Check: immer direkt vom Server
  const ausDemNetz = fetch(anfrage.url, { cache: "no-cache", credentials: "same-origin" }).then(antwort => {
    if (antwort.ok && antwort.type === "basic") { const kopie = antwort.clone(); caches.open(CACHE).then(c => c.put(anfrage, kopie)); }
    return antwort;
  });
  e.waitUntil(ausDemNetz.catch(() => {}));
  e.respondWith(caches.match(anfrage, { ignoreSearch: true }).then(c => c || ausDemNetz));
});
