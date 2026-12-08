// Ruhige Screenshots: node werkzeuge/bilder.mjs [de|en]  → werkzeuge/bilder/<sprache>-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de";
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte({ sprache });
const stand = (zone, stufen) => ev(`(() => {
  S.stufen = ${JSON.stringify(stufen)}.concat(HELDEN.map(() => 0)).slice(0, HELDEN.length);
  S.gold = 1234; S.hoechste = ${zone}; S.rekord = ${zone}; S.vorwaerts = false; S.ups = { "0-0": true, "0-1": true, "1-0": true, "1-1": true, "2-0": true };
  S.faehig = { hagel: { aktivBis: 0, bereitAb: Date.now() + 200000 } };
  wechsleZone(${zone}); M.leben = M.max * 0.62; ui.alles(); return true; })()`);
const reihe = [[23, [20, 12, 5]], [35, [30, 18, 8, 1]], [45, [40, 24, 12, 3]], [65, [60, 34, 22, 9]], [93, [75, 44, 32, 20, 9]]];
let n = 0;
for (const [z, st] of reihe) {
  await stand(z, st); await ev(`M.bossEnde = Date.now() + 18000; true`);
  // Monster-Erzeugung anhalten, damit nichts stirbt
  await ev(`window.__dps = gesamtDps; gesamtDps = () => 0; true`);
  await schlaf(900);
  await bild(`werkzeuge/bilder/${sprache}-${++n}-gebiet${z}.png`);
  await ev(`gesamtDps = window.__dps; true`);
}
await ev(`editor.oeffnen(); true`); await schlaf(700);
await bild(`werkzeuge/bilder/${sprache}-editor.png`);
await ev(`ui.fensterZu(); $("knopfOptionen").click(); true`); await schlaf(700);
await bild(`werkzeuge/bilder/${sprache}-optionen.png`);
console.log("Fehler:", fehler);
await ende();
