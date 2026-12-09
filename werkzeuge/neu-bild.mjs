// Neuigkeiten-Fenster: node werkzeuge/neu-bild.mjs [breite] [hoehe] → werkzeuge/bilder/neu-<breite>.png
import { starte, schlaf } from "./browser.mjs";
const breite = +(process.argv[2] || 390), hoehe = +(process.argv[3] || 844);
const { ev, bild, ende } = await starte({ breite, hoehe, handy: breite < 700 });
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); app.neuigkeiten("1.5"); true`);
await schlaf(600); await bild(`werkzeuge/bilder/neu-${breite}.png`); await ende();
