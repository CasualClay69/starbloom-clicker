// Bilder von Landschaften: node werkzeuge/landschaften-bild.mjs [de|en] [von] [bis] → werkzeuge/bilder/welt-<nr>-<art>.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", von = Number(process.argv[3] ?? 10), bis = Number(process.argv[4] ?? 14);
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte({ sprache });
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.hoechste = 200; S.rekord = 200; S.vorwaerts = false; window.__dps = gesamtDps; gesamtDps = () => 0; true`);
for (let li = von; li <= bis; li++) {
  for (const [z, art] of [[li * 10 + 3, "monster"], [li * 10 + 5, "wache"], [li * 10 + 10, "ober"]]) {
    await ev(`wechsleZone(${z}); M.bossEnde = Date.now() + 1e6; ui.fensterZu(); true`); await schlaf(900);
    await bild(`werkzeuge/bilder/welt-${li}-${art}.png`);
  }
}
console.log("Fehler:", fehler);
await ende(); process.exit(0);
