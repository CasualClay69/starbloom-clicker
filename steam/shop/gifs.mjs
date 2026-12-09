// Bewegte GIFs für die Steam-Beschreibung (616 px breit = volle Breite im Shop), aus dem echten Spiel aufgenommen.
//   node steam/shop/gifs.mjs            → alle Sprachen
//   node steam/shop/gifs.mjs de en      → nur diese
// Ergebnis: steam/shop/gifs/<sprache>/<name>.gif  (Bilder werden mit Python/Pillow zu GIFs zusammengesetzt)
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os";
import { starte, schlaf } from "../../werkzeuge/browser.mjs";
import { BEISPIEL } from "./beispiel.mjs";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const SPRACHEN = process.argv.slice(2).length ? process.argv.slice(2) : ["en", "de", "zh", "ru", "es", "pt"];
const BREITE = 616;

// Szenen: vorher (JS), Bereich (Element-ID), Dauer, und was währenddessen passiert
const FRIER = `const t0 = Date.now(); Date.now = () => t0; S.vorwaerts = false;`;   // Zeit anhalten: Helden besiegen sonst alles sofort
const SZENEN = [
  { name: "1-klicken", bereich: "buehne", sek: 4.5, klicks: true,
    // Pippa so stark, dass ein Monster etwa 5 Tipper braucht
    vorher: `REGEL.schatzChance = -1; S.vorwaerts = true; S.stufen = S.stufen.map(() => 0); S.baum = {}; S.ups = {}; baumAuffrischen(); S.hoechste = 24; wechsleZone(24);
      for (let L = 1; L < 400; L++) { S.stufen[0] = L; if (klickSchaden() * 5 >= M.max) break; } ui.alles(); true` },
  { name: "2-helden", bereich: "heldenFeld", hoch: 1.05, sek: 3.6, vorher: `S.stufen = S.stufen.map((x, i) => i < 4 ? 20 - i * 4 : 0); S.gold = 5e7; S.kaufMenge = 1; ui.alles(); true`, kaufen: true },
  { name: "3-glitzer", bereich: "buehne", sek: 3.2, vorher: `${FRIER} REGEL.glitzerChance = 1; wechsleZone(43); REGEL.glitzerChance = 0; true` },
  { name: "4-begleiter", bereich: { x: 290, y: 40, width: 700, height: 525 }, sek: 3.6, vorher: `${FRIER} S.begleiter.tiere = { hummel: 1 }; S.begleiter.ei = { li: 9, noch: 1 }; wechsleZone(92); true`,
    waehrend: `begleiter.schluepfen(); true` },
  { name: "5-finale", bereich: { x: 290, y: 60, width: 700, height: 525 }, sek: 5.5, vorher: `S.hoechste = 150; wechsleZone(150); ende.abspann(); true` },
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "starbloom-gif-"));
for (const sp of SPRACHEN) {
  const ordner = path.join(HIER, "gifs", sp);
  fs.mkdirSync(ordner, { recursive: true });
  for (const sz of SZENEN) {
    const { ev, cdp, ende, klickBei } = await starte({ breite: 1280, hoehe: 720, sprache: sp });
    await ev(BEISPIEL); await ev(sz.vorher); await schlaf(700);
    const r = typeof sz.bereich === "object" ? sz.bereich : JSON.parse(await ev(`JSON.stringify($("${sz.bereich}").getBoundingClientRect())`));
    const clip = { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, r.width * (sz.hoch || 0.75)), scale: BREITE / r.width };
    const bilder = path.join(tmp, sp + sz.name); fs.rmSync(bilder, { recursive: true, force: true }); fs.mkdirSync(bilder);
    await ev(`document.querySelectorAll("#meldungen .stickerMeldung").forEach(e => e.remove()); true`);
    const start = Date.now(); let n = 0, aktion = 0;
    const zeiten = [];
    while (Date.now() - start < sz.sek * 1000) {
      const t = Date.now() - start;
      if (sz.klicks && t > aktion) { const m = JSON.parse(await ev(`JSON.stringify($("monsterFlaeche").getBoundingClientRect())`)); await klickBei(m.x + m.width * (.42 + Math.random() * .16), m.y + m.height * (.42 + Math.random() * .16)); aktion = t + 160; }
      if (sz.kaufen && t > aktion) { await ev(`(() => { const i = Math.floor(Math.random() * 3); heldKaufen(i); return true; })()`); aktion = t + 450; }
      if (sz.waehrend && t > 700 && !aktion) { await ev(sz.waehrend); aktion = 1; }
      await ev(`document.querySelectorAll("#meldungen .stickerMeldung").forEach(e => e.remove()); true`);
      const b = await cdp("Page.captureScreenshot", { format: "png", clip });
      fs.writeFileSync(path.join(bilder, String(n++).padStart(4, "0") + ".png"), Buffer.from(b.result.data, "base64"));
      zeiten.push(Date.now() - start);
      if (sz.name === "5-finale" && t > 2600 && aktion < 2) { await ev(`document.querySelector(".abWeiter")?.click(); true`); aktion = 2; }
    }
    await ende();
    // Zeiten zwischen den Bildern = Anzeigedauer im GIF
    fs.writeFileSync(path.join(bilder, "zeiten.json"), JSON.stringify(zeiten.map((z, i) => Math.max(40, (zeiten[i + 1] ?? z + 100) - z))));
    const ziel = path.join(ordner, sz.name + ".gif");
    const py = spawnSync("python", ["-I", path.join(HIER, "gif-bauen.py"), bilder, ziel], { encoding: "utf8" });
    if (py.status) { console.log(py.stderr); process.exit(1); }
    console.log("✓", sp, sz.name, py.stdout.trim());
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
