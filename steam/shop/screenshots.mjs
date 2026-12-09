// Steam-Screenshots (1920×1080) aus dem echten Spiel mit Beispiel-Spielstand.
//   node steam/shop/screenshots.mjs            → alle Sprachen
//   node steam/shop/screenshots.mjs de en      → nur diese
// Ergebnis: steam/shop/screenshots/<sprache>/01-kampf.png …
import { fileURLToPath } from "node:url";
import fs from "node:fs"; import path from "node:path";
import { starte, schlaf } from "../../werkzeuge/browser.mjs";
import { BEISPIEL } from "./beispiel.mjs";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const SPRACHEN = process.argv.slice(2).length ? process.argv.slice(2) : ["en", "de", "zh", "ru", "es", "pt"];



const SZENEN = [
  ["01-kampf", `wechsleZone(62); begleiter.zeigen(); auftraege.takt(); true`],
  ["02-glitzer", `REGEL.glitzerChance = 1; wechsleZone(44); REGEL.glitzerChance = 0; true`],
  ["03-album", `album.oeffnen(); true`],
  ["04-buch", `buch.oeffnen(); true`],
  ["05-sternenbaum", `sternenbaum.oeffnen(); true`],
  ["06-begleiter", `begleiter.oeffnen(); true`],
  ["07-auftraege", `auftraege.oeffnen(); true`],
  ["08-finale", `S.hoechste = 150; S.rekord = 150; wechsleZone(150); true`],
];

for (const sp of SPRACHEN) {
  const ordner = path.join(HIER, "screenshots", sp);
  fs.rmSync(ordner, { recursive: true, force: true }); fs.mkdirSync(ordner, { recursive: true });
  for (const [name, js] of SZENEN) {
    const { ev, bild, ende, klickBei } = await starte({ breite: 1920, hoehe: 1080, sprache: sp });
    await ev(BEISPIEL); await schlaf(300);
    // Zeit anhalten: die Helden besiegen das Monster sonst sofort (Animationen laufen weiter)
    await ev(`(() => { const t = Date.now(); Date.now = () => t; return true; })()`);
    await ev(js); await schlaf(500);
    // ein paar Klicks fürs Leben auf der Bühne (Schadenszahlen, Funken)
    if (name === "01-kampf") {
      const r = JSON.parse(await ev(`JSON.stringify($("monsterFlaeche").getBoundingClientRect())`));
      for (let i = 0; i < 3; i++) { await klickBei(r.x + r.width * (.4 + Math.random() * .2), r.y + r.height * (.4 + Math.random() * .2)); await schlaf(90); }
    }
    await schlaf(250);
    await ev(`document.querySelectorAll("#knopfDev, .devKnopf, #devKnopf, #meldungen .stickerMeldung").forEach(e => e.remove()); true`);
    await bild(path.join(ordner, name + ".png"));
    await ende();
  }
  console.log("✓", sp);
}
