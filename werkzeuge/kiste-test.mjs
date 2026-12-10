// Geschenkkiste: node werkzeuge/kiste-test.mjs [de|en] [handy] → Bilder werkzeuge/bilder/kiste-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", handy = process.argv.includes("handy");
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte(handy ? { sprache, breite: 390, hoehe: 844, handy: true } : { sprache });
const name = n => `werkzeuge/bilder/kiste-${sprache}${handy ? "-handy" : ""}-${n}.png`;
let ok = true;
const pruefe = (text, wert) => { console.log((wert ? "✓ " : "✗ ") + text); if (!wert) ok = false; };
await schlaf(500);
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.hoechste = S.rekord = 12; wechsleZone(12); true`);
pruefe("am Anfang nicht bereit", await ev(`!kiste.istBereit() && !kiste.oeffnen()`));
await ev(`kiste.fensterZeigen(); true`); await schlaf(400); await bild(name("1-wartet")); await ev(`ui.fensterZu(); true`);
// 30 Minuten Spielzeit → Kiste 1
await ev(`S.stat.spielzeit = 30 * 60; kiste.knopfZeigen(); true`);
pruefe("nach 30 min bereit", await ev(`kiste.istBereit() && $("kisteKnopf").classList.contains("bereit")`));
await ev(`kiste.fensterZeigen(); true`); await schlaf(400); await bild(name("2-bereit"));
const gold0 = await ev(`S.gold`), proMonster = await ev(`monsterGold(S.hoechste, false) * goldFaktor()`);
await ev(`document.querySelector(".fensterKnoepfe .knopf.haupt").click(); true`); await schlaf(300);
pruefe("Kiste 1: Gold wie 30 Monster", Math.abs((await ev(`S.gold`) - gold0) / proMonster - 30) < 0.01);
pruefe("danach wartet Kiste 2", await ev(`kistenGeoeffnet() === 1 && !kiste.istBereit()`));
// Kisten 2–7 (Spielzeit hochsetzen)
await ev(`ui.fensterZu(); S.stat.spielzeit = 7 * 30 * 60; true`);
pruefe("Kiste 2 öffnen", await ev(`kiste.oeffnen()`));
pruefe("Kiste 3: Ei im Nest", await ev(`kiste.oeffnen() && !!begleiterStand().ei`));
await ev(`kiste.oeffnen(); true`);
const b0 = await ev(`S.blueten`);
pruefe("Kiste 5: 5 Sternblüten", await ev(`kiste.oeffnen()`) && await ev(`S.blueten`) === b0 + 5);
await ev(`S.faehig.hagel = { aktivBis: 0, bereitAb: Date.now() + 1e6 }; true`);
pruefe("Kiste 6: Fähigkeiten bereit", await ev(`kiste.oeffnen() && S.faehig.hagel.bereitAb === 0`));
pruefe("Kiste 7: Geschenk-Hut frei", await ev(`kiste.oeffnen() && !!kleiderStand().frei.paket`));
pruefe("keine 8. Kiste vor 4 Std.", await ev(`!kiste.istBereit()`));
await ev(`ui.fensterZu(); kiste.fensterZeigen(); true`); await schlaf(400); await bild(name("3-voll"));
await ev(`ui.fensterZu(); kleider.anziehen("paket"); kleider.oeffnen(); true`); await schlaf(400); await bild(name("4-hut")); await ev(`ui.fensterZu(); true`);
// Sticker
await ev(`album.pruefen(); true`);
pruefe("Sticker kiste-1/4/7", await ev(`!!(S.sticker["kiste-1"] && S.sticker["kiste-4"] && S.sticker["kiste-7"])`));
// Reise behält Zähler
await ev(`sternenreise(); true`); await schlaf(300);
pruefe("Zähler bleibt nach der Reise", await ev(`kistenGeoeffnet()`) === 7);
pruefe("Sticker-Summe 100", await ev(`STICKER.length`) === 100);
pruefe("keine JS-Fehler " + fehler.join(" | "), !fehler.length);
console.log(ok ? "ALLES OK" : "FEHLER");
await ende();
