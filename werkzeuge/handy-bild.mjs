// Handy-Ansicht: node werkzeuge/handy-bild.mjs [de|en] [breite] [hoehe] → werkzeuge/bilder/handy-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", breite = Number(process.argv[3] || 390), hoehe = Number(process.argv[4] || 844);
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte({ sprache, breite, hoehe, handy: true });
const name = n => `werkzeuge/bilder/handy-${sprache}-${breite}x${hoehe}-${n}.png`;
await schlaf(600); await bild(name("1-start"));
// mittendrin: mehrere Helden, Wächter, Blüten
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.stufen = S.stufen.map((x, i) => i < 7 ? 40 - i * 4 : 0); S.gold = 123456; S.blueten = 42; S.stat.bluetenGesamt = 42; S.rekord = S.hoechste = 35; wechsleZone(35); ui.alles(); true`);
await schlaf(900); await bild(name("2-spiel"));
if (breite < hoehe) {
  await ev(`sternenbaum.oeffnen(); true`); await schlaf(500); await bild(name("3-baum"));
  await ev(`ui.fensterZu(); album.oeffnen(); true`); await schlaf(500); await bild(name("4-album"));
  await ev(`ui.fensterZu(); buch.oeffnen(); true`); await schlaf(500); await bild(name("5-buch"));
  await ev(`ui.fensterZu(); einfuehrung.neuStarten(); true`); await schlaf(600); await bild(name("6-einf"));
}
const breiter = await ev(`document.documentElement.scrollWidth > innerWidth + 1`);
console.log(breiter ? "❌ Seite breiter als der Bildschirm" : "✓ nichts ragt seitlich heraus");
console.log(fehler.length ? "❌ " + fehler.join(" | ") : "✓ keine JS-Fehler");
await ende();
