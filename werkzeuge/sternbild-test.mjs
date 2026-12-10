// Sternbilder: node werkzeuge/sternbild-test.mjs [de|en] [handy] → Bilder werkzeuge/bilder/sternbild-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", handy = process.argv.includes("handy");
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte(handy ? { sprache, breite: 390, hoehe: 844, handy: true } : { sprache });
const name = n => `werkzeuge/bilder/sternbild-${sprache}${handy ? "-handy" : ""}-${n}.png`;
let ok = true;
const pruefe = (text, wert) => { console.log((wert ? "✓ " : "✗ ") + text); if (!wert) ok = false; };
const tippe = i => ev(`(() => { const s = document.querySelectorAll(".sbStern")[${i}]; s.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); return true; })()`);
await schlaf(500);
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.hoechste = S.rekord = 5; S.stufen[1] = 10; wechsleZone(5); true`);
pruefe("am Anfang keine Sternschnuppe", await ev(`!$("sternbildKnopf") && sternbilderErlaubt() === 0`));
// Oberwächter 10 besiegt → Rekord 11
await ev(`S.hoechste = S.rekord = 11; wechsleZone(11); sternbilder.knopfZeigen(); true`);
pruefe("Sternschnuppe erscheint", await ev(`!!$("sternbildKnopf")`));
await bild(name("1-knopf"));
const dps0 = await ev(`gesamtDps() / stickerFaktor()`), klick0 = await ev(`klickSchaden() / stickerFaktor()`);
await ev(`$("sternbildKnopf").click(); true`); await schlaf(400);
pruefe("Zeichenfenster offen", await ev(`!!document.querySelector(".sbFenster .sbHimmel")`));
const anzahl = await ev(`STERNBILDER[0].punkte.length`);
await tippe(2);
pruefe("falscher Stern zählt nicht", await ev(`document.querySelectorAll(".sbStern.erledigt").length === 0`));
for (let i = 0; i < 4; i++) await tippe(i);
await schlaf(200); await bild(name("2-halb"));
for (let i = 4; i < anzahl; i++) await tippe(i);
await schlaf(400); await bild(name("3-fertig"));
pruefe("Herz gezeichnet", await ev(`!!S.sternbilder.herz && sternbilderAnzahl() === 1`));
pruefe("Heldenschaden +5 %", Math.abs(await ev(`gesamtDps() / stickerFaktor()`) / dps0 - 1.05) < 1e-6);
pruefe("Klickschaden +5 %", Math.abs(await ev(`klickSchaden() / stickerFaktor()`) / klick0 - 1.05) < 1e-6);
pruefe("Sternschnuppe weg", await ev(`!$("sternbildKnopf")`));
pruefe("nicht mehr als erlaubt", await ev(`sternbilder.naechstes() === null`));
// Alle 12 (Rekord 121) per Zeichnen
await ev(`ui.fensterZu(); S.hoechste = S.rekord = 121; sternbilder.knopfZeigen(); true`);
pruefe("Schnuppe zeigt 11 wartende", await ev(`$("sternbildKnopf").textContent.trim() === "11"`));
for (let n = 1; n < 12; n++) {
  await ev(`sternbilder.zeichnen(); true`);
  const p = await ev(`STERNBILDER[${n}].punkte.length`);
  for (let i = 0; i < p; i++) await tippe(i);
}
pruefe("alle 12 gezeichnet", await ev(`sternbilderAnzahl() === 12`));
pruefe("Gold-Bonus +30 %", Math.abs(await ev(`sternbildBonus("gold")`) - 1.3) < 1e-9);
pruefe("Klick-Bonus +30 %", Math.abs(await ev(`sternbildBonus("klick")`) - 1.3) < 1e-9);
pruefe("Schaden-Bonus +30 %", Math.abs(await ev(`sternbildBonus("alle")`) - 1.3) < 1e-9);
await ev(`sternbilder.sammlung(); true`); await schlaf(400); await bild(name("4-sammlung"));
await ev(`album.pruefen(); true`);
pruefe("Sticker sternbild-1/6/12", await ev(`!!(S.sticker["sternbild-1"] && S.sticker["sternbild-6"] && S.sticker["sternbild-12"])`));
pruefe("Weg zu 100 % kennt Sternbilder", await ev(`fortschritt.bereiche().some(b => b.id === "sternbilder" && b.hat === 12)`));
await ev(`ui.fensterZu(); sternenreise(); true`); await schlaf(300);
pruefe("bleiben nach der Reise", await ev(`sternbilderAnzahl()`) === 12);
pruefe("Sticker-Summe 100", await ev(`STICKER.length`) === 100);
pruefe("keine JS-Fehler " + fehler.join(" | "), !fehler.length);
console.log(ok ? "ALLES OK" : "FEHLER");
await ende();
