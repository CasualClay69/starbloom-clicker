// Blütenregen: node werkzeuge/regen-test.mjs [de|en] [handy] → Bilder werkzeuge/bilder/regen-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", handy = process.argv.includes("handy");
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte(handy ? { sprache, breite: 390, hoehe: 844, handy: true } : { sprache });
const name = n => `werkzeuge/bilder/regen-${sprache}${handy ? "-handy" : ""}-${n}.png`;
let ok = true;
const pruefe = (text, wert) => { console.log((wert ? "✓ " : "✗ ") + text); if (!wert) ok = false; };
await schlaf(500);
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.hoechste = S.rekord = 20; wechsleZone(20); true`);
pruefe("kein Regen gleich am Anfang", await ev(`!$("regenFeld")`));
// Regen 1: alles fangen
await ev(`bluetenregen.starten(); true`); await schlaf(2600);
await bild(name("1-regen"));
pruefe("12 Teile, 3 Münzen", await ev(`document.querySelectorAll(".regenTeil").length === 12 && document.querySelectorAll(".regenTeil.muenze").length === 3`));
const gold0 = await ev(`S.gold`);
// echte Klicks auf die Teile (über die Bildschirm-Mitte des Teils), damit der Klick-Weg getestet ist
for (let runde = 0; runde < 30; runde++) {
  await ev(`(() => { for (const t of document.querySelectorAll(".regenTeil:not(.weg)")) { const r = t.getBoundingClientRect(); if (r.top > 0 && r.top < innerHeight) t.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); } return true; })()`);
  await schlaf(300);
  if (!(await ev(`!!$("regenFeld")`))) break;
}
pruefe("alle gefangen → Regen vorbei", await ev(`!$("regenFeld")`));
pruefe("Zähler 12", await ev(`S.stat.regen`) === 12);
pruefe("einmal perfekt", await ev(`S.stat.regenPerfekt`) === 1);
const gold1 = await ev(`S.gold`), proMonster = await ev(`monsterGold(S.hoechste, false) * goldFaktor()`);
pruefe("Gold passt (9×2 + 3×5 + 10 = 43 Monster)", Math.abs((gold1 - gold0) / proMonster - 43) < 0.01);
pruefe("Monster nicht getroffen", await ev(`M.leben === M.max`));
pruefe("Sticker 'Blütenregen 10'", await ev(`(album.pruefen(), !!S.sticker["regen-10"])`));
// Regen 2: nichts fangen
await ev(`bluetenregen.starten(); true`);
for (let i = 0; i < 40 && await ev(`!!$("regenFeld")`); i++) await schlaf(500);   // höchstens 20 s warten
pruefe("ohne Fangen endet er auch", await ev(`!$("regenFeld")`));
pruefe("kein zweites Perfekt", await ev(`S.stat.regenPerfekt`) === 1);
// Reise behält Zähler
await ev(`sternenreise(); true`); await schlaf(300);
pruefe("Zähler bleibt nach der Reise", await ev(`S.stat.regen`) === 12);
pruefe("Sticker-Summe 100", await ev(`STICKER.length`) === 100);
pruefe("keine JS-Fehler " + fehler.join(" | "), !fehler.length);
console.log(ok ? "ALLES OK" : "FEHLER");
await ende();
