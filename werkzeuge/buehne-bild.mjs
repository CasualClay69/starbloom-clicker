// Bühne mit Brett, Begleiter und Nest: node werkzeuge/buehne-bild.mjs [breite] [hoehe] → werkzeuge/bilder/buehne-<breite>x<hoehe>.png
import { starte, schlaf } from "./browser.mjs";
const breite = +(process.argv[2] || 390), hoehe = +(process.argv[3] || 844);
const { ev, bild, ende } = await starte({ breite, hoehe, handy: breite < 700 });
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.hoechste = 40; S.rekord = 40; S.stufen[0] = 30; S.stufen[1] = 30;
  S.begleiter.tiere = { drache: 1 }; S.begleiter.aktiv = "drache"; S.begleiter.ei = { li: 2, noch: 33 }; wechsleZone(33); begleiter.zeigen(); auftraege.takt(); true`);
await schlaf(800);
const r = await ev(`JSON.stringify(["auftragBrett", "begleiterTier", "nest", "monster"].map(id => { const e = $(id); if (!e) return id + ": –"; const b = e.getBoundingClientRect(); return id + ": " + [b.left, b.top, b.right, b.bottom].map(Math.round).join(","); }))`);
console.log(r);
await bild(`werkzeuge/bilder/buehne-${breite}x${hoehe}.png`); await ende();
