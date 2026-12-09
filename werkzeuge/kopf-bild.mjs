// Kopfleiste mit allen Knöpfen: node werkzeuge/kopf-bild.mjs [breite] → werkzeuge/bilder/kopf-<breite>.png
import { starte, schlaf } from "./browser.mjs";
const breite = +(process.argv[2] || 390);
const { ev, bild, ende } = await starte({ breite, hoehe: 844, handy: breite < 700 });
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.blueten = 50; S.hoechste = 80; S.rekord = 80; S.begleiter.tiere = { hummel: 1 }; S.begleiter.aktiv = "hummel"; ui.alles(); begleiter.zeigen(); document.querySelectorAll(".kopfKnoepfe .versteckt").forEach(k => k.classList.remove("versteckt")); true`);
await schlaf(600); await bild(`werkzeuge/bilder/kopf-${breite}.png`); await ende();
