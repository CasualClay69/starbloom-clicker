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
  "js/studio.js",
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
  "js/bluetenregen.js",
  "js/werkstatt.js",
  "js/tageszeit.js",
  "js/sternbilder.js",
  "js/kleider.js",
  "js/fortschritt.js",
  "js/dev.js",
  "js/main.js",
  "js/app.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
];

// 1. INSTALLIEREN – alle Spieldateien frisch vom Server holen und in den Speicher legen.
//    skipWaiting: die neue Version übernimmt sofort, statt zu warten, bis alle Tabs zu sind.
self.addEventListener("install", ereignis => {
  ereignis.waitUntil(
    caches.open(CACHE)
      .then(speicher => speicher.addAll(DATEIEN.map(datei => new Request(datei, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

// 2. AKTIVIEREN – alte Starbloom-Speicher löschen.
//    Nur eigene: andere Spiele auf derselben Adresse (github.io) nicht anfassen!
self.addEventListener("activate", ereignis => {
  ereignis.waitUntil(
    caches.keys()
      .then(namen => {
        const alteSpeicher = namen.filter(name => name.startsWith("starbloom-clicker") && name !== CACHE);
        return Promise.all(alteSpeicher.map(name => caches.delete(name)));
      })
      .then(() => self.clients.claim())
  );
});

// 3. ABRUFEN – jede Anfrage des Spiels läuft hier durch.
self.addEventListener("fetch", ereignis => {
  const anfrage = ereignis.request;
  const adresse = new URL(anfrage.url);

  // Nur Lesen (GET) von der eigenen Seite – alles andere geht ganz normal ins Netz.
  if (anfrage.method !== "GET" || adresse.origin !== self.location.origin) return;
  // Versions-Check (?frisch=...): immer direkt vom Server, nie aus dem Speicher.
  if (adresse.searchParams.has("frisch")) return;

  // Im Hintergrund die neueste Fassung holen und im Speicher ablegen.
  const ausDemNetz = fetch(anfrage.url, { cache: "no-cache", credentials: "same-origin" }).then(antwort => {
    if (antwort.ok && antwort.type === "basic") {
      const kopie = antwort.clone();   // eine Antwort kann nur einmal gelesen werden → Kopie für den Speicher
      caches.open(CACHE).then(speicher => speicher.put(anfrage, kopie));
    }
    return antwort;
  });
  ereignis.waitUntil(ausDemNetz.catch(() => {}));   // offline: Fehler einfach schlucken

  // Sofort antworten: aus dem Speicher, wenn vorhanden – sonst auf das Netz warten.
  ereignis.respondWith(
    caches.match(anfrage, { ignoreSearch: true }).then(gespeichert => gespeichert || ausDemNetz)
  );
});
