// Rundumtest: node werkzeuge/test.mjs [de|en] [bilder]
// Spielt im unsichtbaren Browser: klicken, Helden kaufen, Gebiete, Wächter, Fähigkeiten, Sternenreise, Speichern/Laden, Editor.
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", bilder = process.argv[3] === "bilder";
const { ev, fehler, bild, klickBei, ende } = await starte({ sprache });
let ok = true;
const pruefe = (name, wahr, info = "") => { console.log((wahr ? "✓ " : "✗ ") + name + (info ? "  " + info : "")); if (!wahr) ok = false; };

// 1) Start
pruefe("Monster da", await ev(`!!M && M.leben > 0 && document.querySelector("#monster svg") !== null`));
pruefe("Helden sichtbar (Pippa + Ausblick)", await ev(`[...document.querySelectorAll(".heldKarte:not(.versteckt)")].length`) === 2);

// 2) echte Mausklicks aufs Monster
const box = await ev(`(() => { const r = $("monsterFlaeche").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
for (let i = 0; i < 12; i++) { await klickBei(box[0], box[1]); await schlaf(70); }
pruefe("Klicks zählen und Gold kommt", await ev(`S.stat.klicks >= 10 && S.gold > 0`), await ev(`"Klicks " + S.stat.klicks + ", Gold " + S.gold`));

// 2b) HUD bleibt beim Klicken stehen
const hudPos = () => ev(`JSON.stringify(["zonenKopf","gebietName","monsterName","lebenLeiste","fortschritt","dpsWert","faehigLeiste","heldenListe","kopf"].map(id => { const r = $(id).getBoundingClientRect(); return [id, Math.round(r.top), Math.round(r.height)]; }))`);
const hudVorher = await hudPos();
let hudWackelt = "";
for (let i = 0; i < 20; i++) { await klickBei(box[0] + (i % 5) * 20 - 40, box[1] + (i % 3) * 20 - 20); if (i % 4 === 3) { const p = await hudPos(); if (p !== hudVorher && !hudWackelt) hudWackelt = p; } await schlaf(40); }
pruefe("HUD bewegt sich beim Klicken nicht", !hudWackelt, hudWackelt ? hudVorher + " → " + hudWackelt : "");

// 3) Heldin kaufen
await ev(`S.gold = 1000; true`);
await ev(`document.querySelector("#held0 .kaufKnopf").click(); true`);
pruefe("Pippa angeheuert", await ev(`S.stufen[0] === 1 && S.gold < 1000`));
await ev(`S.kaufMenge = "max"; S.gold = 1e6; heldKaufen(1); heldKaufen(0); true`);
pruefe("Max-Kauf", await ev(`S.stufen[1] > 20 && S.stufen[0] > 20`), await ev(`S.stufen.slice(0,3).join("/") + " Gold " + Math.round(S.gold)`));
await ev(`S.stufen[2] = 7; S.gold = 1e9; document.querySelector("#kaufMenge [data-n=next]").click(); document.querySelector("#held2 .kaufKnopf").click(); true`);
pruefe("Next levelt bis zur ersten Verbesserung (10)", await ev(`S.stufen[2] === 10`), await ev(`"Mimi Stufe " + S.stufen[2]`));
await ev(`document.querySelector("#held2 .kaufKnopf").click(); true`);
pruefe("Next dann bis 25", await ev(`S.stufen[2] === 25`));
await ev(`document.querySelector("#held2 .kaufKnopf").click(); true`);
pruefe("Next danach bis 50", await ev(`S.stufen[2] === 50 && $("held2").querySelector(".kaufText").textContent.includes("75")`));
await ev(`S.kaufMenge = 1; true`);
pruefe("Heldenschaden > 0", await ev(`gesamtDps() > 0`));
await ev(`upKaufen(0, 0); upKaufen(1, 0); true`);
pruefe("Verbesserungen gekauft", await ev(`S.ups["0-0"] && S.ups["1-0"]`));

// 4) Gebiete: viel Schaden, dann vorwärts bis zum Wächter
await ev(`S.stufen[1] = 400; true`);
await schlaf(16000);
pruefe("Gebiete gehen weiter", await ev(`S.hoechste > 5`), await ev(`"Gebiet " + S.zone + " / frei " + S.hoechste`));
pruefe("Wächter wurden besiegt", await ev(`S.stat.bosse >= 1`));
if (bilder) await bild(`werkzeuge/bild-${sprache}-spiel.png`);

// 5) Wächter verlieren → zurück
await ev(`S.stufen = HELDEN.map(() => 0); S.stufen[0] = 1; S.ups = {}; S.hoechste = 25; S.vorwaerts = true; wechsleZone(25); M.bossEnde = Date.now() + 300; true`);
await schlaf(900);
pruefe("Wächter verloren → Gebiet 24, nicht mehr vorwärts", await ev(`S.zone === 24 && !S.vorwaerts`), await ev(`JSON.stringify({z: S.zone, boss: M.boss, tot: M.tot, rest: M.bossEnde - Date.now(), vor: S.vorwaerts, dps: gesamtDps(), h: S.hoechste})`));

// 6) Fähigkeiten
await ev(`S.stufen[0] = 10; S.stufen[1] = 25; faehigNutzen("hagel"); faehigNutzen("mut"); true`);
const k0 = await ev(`S.stat.klicks`);
await schlaf(1200);
pruefe("Funkelhagel aktiv", await ev(`faehigAktiv("hagel") && faehigAktiv("mut")`));
pruefe("Gesperrte Fähigkeit geht nicht", await ev(`faehigNutzen("stern"); !S.faehig.stern`));

// 7) Sternenreise
await ev(`S.hoechste = 81; S.rekord = 81; ui.werte(); true`);
const erwartet = await ev(`reiseBlueten()`);
pruefe("Sternenreise-Knopf sichtbar und bereit", await ev(`!$("knopfReise").classList.contains("versteckt") && $("knopfReise").classList.contains("bereit")`));
await ev(`$("knopfReise").click(); true`); await schlaf(200);
if (bilder) await bild(`werkzeuge/bild-${sprache}-reise.png`);
await ev(`[...document.querySelectorAll(".fensterKnoepfe .haupt")].pop().click(); true`); await schlaf(300);
pruefe("Sternblüten erhalten, Neustart", await ev(`S.blueten === ${erwartet} && S.zone === 1 && S.stufen.every(x => x === 0) && S.rekord === 81`), `${erwartet} Sternblüten`);

// 8) Speichern + Offline
await ev(`S.stufen[1] = 50; S.gold = 0; S.zeit = Date.now() - 3600 * 1000; localStorage.setItem(SPEICHER, JSON.stringify(S)); geloescht = true; location.reload(); true`);
await schlaf(1500);
pruefe("Laden nach Neustart", await ev(`S.stufen[1] === 50 && S.blueten === ${erwartet}`));
pruefe("Offline-Gold + Willkommensfenster", await ev(`S.gold > 0 && !!$("overlay")`), await ev(`"Gold " + zahl(S.gold)`));
if (bilder) await bild(`werkzeuge/bild-${sprache}-willkommen.png`);
await ev(`ui.fensterZu(); true`);

// 9) Formel-Editor
await ev(`editor.oeffnen(); true`); await schlaf(300);
pruefe("Editor offen mit allen Werten", await ev(`document.querySelectorAll(".editor [data-regel]").length === REGEL_LISTE.length`));
await ev(`(() => { const i = document.querySelector('[data-regel="goldTeiler"]'); i.value = 6; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
if (bilder) await bild(`werkzeuge/bild-${sprache}-editor.png`);
await ev(`[...document.querySelectorAll(".fensterKnoepfe .haupt")].pop().click(); true`);
pruefe("Editor übernimmt und speichert", await ev(`REGEL.goldTeiler === 6 && JSON.parse(localStorage.getItem("starbloom-regeln")).regel.goldTeiler === 6`));
await ev(`location.reload(); true`); await schlaf(1500);
pruefe("Regel bleibt nach Neuladen", await ev(`REGEL.goldTeiler === 6`));
await ev(`editor.oeffnen(); [...document.querySelectorAll(".fensterKnoepfe .gefahr")][0].click(); [...document.querySelectorAll(".fensterKnoepfe .haupt")].pop().click(); true`);
pruefe("Standard wiederhergestellt", await ev(`REGEL.goldTeiler === REGEL_STANDARD.goldTeiler && localStorage.getItem("starbloom-regeln") === '{"regel":{},"helden":{}}'`));

// 10) Optionen, alle Landschaften zeichnen
await ev(`ui.fensterZu(); $("knopfOptionen").click(); true`);
pruefe("Optionen offen", await ev(`!!$("overlay")`));
await ev(`ui.fensterZu(); true`);
pruefe("Alle Landschaften und Monster zeichnen", await ev(`(() => { for (let l = 0; l < LANDSCHAFTEN.length; l++) { landschaftSvg(l); for (let s = 0; s < 20; s++) monsterSvg(s, l, ["normal","wache","boss","schatz"][s % 3]); } return true; })()`));
pruefe("Keine undefined/NaN im Text", await ev(`!/undefined|NaN/.test(document.body.innerText)`));

pruefe("Keine JS-Fehler", fehler.length === 0, fehler.join(" | "));
await ende();
console.log(ok ? "✅ ALLES OK" : "❌ FEHLER");
process.exit(ok ? 0 : 1);
