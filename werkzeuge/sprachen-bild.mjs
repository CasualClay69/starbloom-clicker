// Spielbildschirm + Optionen in jeder Sprache: node werkzeuge/sprachen-bild.mjs [breite] [hoehe] → werkzeuge/bilder/sprache-<code>-<breite>.png
import { starte, schlaf } from "./browser.mjs";
const breite = +(process.argv[2] || 1600), hoehe = +(process.argv[3] || 900);
for (const sprache of ["de", "en", "zh", "ru", "es", "pt"]) {
  const { ev, bild, ende } = await starte({ breite, hoehe, sprache, handy: breite < 700 });
  await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.hoechste = 40; S.rekord = 40; S.gold = 1e9;
    S.stufen = S.stufen.map((x, i) => i < 6 ? 45 : 0); S.begleiter.tiere = { drache: 1 }; S.begleiter.aktiv = "drache";
    wechsleZone(33); begleiter.zeigen(); auftraege.takt(); true`);
  await schlaf(900);
  // Texte, die über ihren Kasten hinausragen
  const zuBreit = await ev(`JSON.stringify([...document.querySelectorAll("button, .heldName, .heldRolle, .heldWerte, .kaufText, #gebietName, .tippMarke")].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 2).map(e => (e.id || e.className) + ": " + e.textContent.trim().slice(0, 40)).slice(0, 12))`);
  console.log(sprache, "zu breit:", zuBreit);
  await bild(`werkzeuge/bilder/sprache-${sprache}-${breite}.png`);
  await ev(`$("knopfOptionen").click(); true`); await schlaf(500);
  await bild(`werkzeuge/bilder/sprache-${sprache}-${breite}-optionen.png`);
  await ende();
}
