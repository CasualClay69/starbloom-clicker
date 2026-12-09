// PWA prüfen (braucht einen Webserver): node werkzeuge/pwa-test.mjs [adresse]
//   z. B. erst: python -m http.server 8765   dann: node werkzeuge/pwa-test.mjs http://localhost:8765/
import { starte, schlaf } from "./browser.mjs";
const adresse = process.argv[2] || "http://localhost:8765/";
const { ev, fehler, ende } = await starte({ adresse });
let ok = true;
const pruefe = (name, wahr, info = "") => { console.log((wahr ? "✓ " : "✗ ") + name + (info ? "  " + info : "")); if (!wahr) ok = false; };
await schlaf(3000);
const sw = await ev(`navigator.serviceWorker.getRegistration().then(r => r && r.active ? r.active.state : "keiner")`);
pruefe("Service Worker aktiv", sw === "activated", sw);
const cache = await ev(`caches.keys().then(async k => { const c = await caches.open(k.find(n => n.startsWith("starbloom-clicker"))); return [k.join(","), (await c.keys()).length]; })`);
pruefe("Cache mit allen Dateien", cache && cache[1] >= 25, JSON.stringify(cache));
const man = await ev(`fetch("manifest.webmanifest").then(r => r.json()).then(m => m.icons.length + " Icons, " + m.orientation)`);
pruefe("Manifest lesbar", /3 Icons, portrait/.test(man || ""), man);
const fehlt = await ev(`Promise.all(["icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/apple-touch-icon.png"].map(u => fetch(u).then(r => r.ok ? "" : u))).then(x => x.filter(Boolean).join(","))`);
pruefe("Icons erreichbar", !fehlt, fehlt);
// Update-Hinweis: der Server „meldet“ eine höhere Version
await ev(`(() => { const f = window.fetch; window.fetch = (u, o) => String(u).includes("frisch") ? Promise.resolve(new Response('const APP_VERSION = "9.9"; const APP_NEU = "Testneuheit"; const APP_NEU_EN = "Test news";')) : f(u, o); return true; })()`);
await ev(`app.updatePruefen().then(() => true)`); await schlaf(500);
pruefe("Update-Fenster erscheint", await ev(`!!document.querySelector(".fenster") && document.querySelector(".fenster").textContent.includes("9.9")`));
// Beim Start (automatisch = true) wird ohne Nachfrage aktualisiert – einmal pro Version und Sitzung
await ev(`ui.fensterZu(); new MutationObserver(() => { if ($("updateBild")) sessionStorage.setItem("test-ladebild", "ja"); }).observe(document.body, { childList: true }); app.updatePruefen(true); true`);
await schlaf(5000);
pruefe("Auto-Update zeigte Ladebild", await ev(`sessionStorage.getItem("test-ladebild") === "ja"`));
pruefe("Seite nach Auto-Update neu geladen", await ev(`typeof S === "object" && !$("updateBild") && sessionStorage.getItem("starbloom-auto-update") === "9.9"`));
await ev(`(() => { const f = window.fetch; window.fetch = (u, o) => String(u).includes("frisch") ? Promise.resolve(new Response('const APP_VERSION = "9.9"; const APP_NEU = "Testneuheit"; const APP_NEU_EN = "Test news";')) : f(u, o); return true; })()`);
await schlaf(2500); await ev(`ui.fensterZu(); app.updatePruefen(true).then(() => true)`); await schlaf(600);
pruefe("Zweiter Versuch: Fenster statt Endlos-Neuladen", await ev(`!$("updateBild") && !!document.querySelector(".fenster") && document.querySelector(".fenster").textContent.includes("9.9")`));
// Neuigkeiten nach einem Update (Spieler hatte zuletzt 1.5 gesehen)
await ev(`ui.fensterZu(); localStorage.setItem("starbloom-neuigkeiten", "1.5"); S.stat.kills = 100; speichern(); location.reload(); true`);
await schlaf(4500);
const neu = await ev(`(() => { const f = document.querySelector(".neuFenster"); return f ? [...f.querySelectorAll(".versionEintrag h3")].map(h => h.textContent).join(" | ") : "kein Fenster"; })()`);
pruefe("Neuigkeiten seit 1.5 erscheinen", /1\.7/.test(neu) && /1\.6/.test(neu) && !/1\.5/.test(neu), neu);
pruefe("Neuigkeiten als gesehen gemerkt", await ev(`localStorage.getItem("starbloom-neuigkeiten") === APP_VERSION`));
await ev(`ui.fensterZu(); app.neuigkeiten(); true`); await schlaf(300);
pruefe("Alle Neuigkeiten (Optionen)", await ev(`document.querySelectorAll(".neuFenster .versionEintrag").length === VERSIONEN.length`));
pruefe("kein Dev-Knopf für Spieler", await ev(`!$("knopfDev")`));
pruefe("Keine JS-Fehler", fehler.length === 0, fehler.join(" | "));
console.log(ok ? "✅ ALLES OK" : "❌ FEHLER");
await ende(); process.exit(ok ? 0 : 1);
