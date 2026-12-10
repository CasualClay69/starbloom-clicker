// Pippas Kleiderschrank: Freischalten über Spielziele, Anziehen, Bild ändert sich, Sticker-Reihe, Bilder.
//   node werkzeuge/kleider-test.mjs [sprache]  → Bilder in werkzeuge/bilder/kleider-*.png
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de";
let ok = true; const pruef = (b, t) => { console.log((b ? "✓ " : "✗ ") + t); if (!b) ok = false; };
const RUHE = `S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); document.querySelectorAll("#meldungen > *").forEach(m => m.remove());`;

for (const [breite, hoehe] of [[1600, 900], [390, 844]]) {
  const { ev, bild, ende, fehler } = await starte({ breite, hoehe, sprache, handy: breite < 700 });
  await ev(`(() => { ${RUHE} return true; })()`);
  pruef(await ev(`kleiderAnzahl() === 0 && S.kleider.an === "koch"`), "neuer Spielstand: nur die Bäckerin");
  pruef(await ev(`!!document.querySelector("#held0 .heldPortrait .kleidMarke")`), "Kleiderbügel an Pippas Bild");
  const vorher = await ev(`document.querySelector("#held0 .heldPortrait svg").outerHTML.length`);
  // Gebiet 30 + 3 Begleiter → Blumenkranz, Zuckerwatte, Hasenohren
  await ev(`(() => { S.rekord = 30; S.hoechste = 30; S.begleiter.tiere = { hummel: 1, igel: 1, lamm: 1 }; kleider.pruefen(); return true; })()`);
  pruef(await ev(`kleiderAnzahl()`) === 3, "3 Outfits frei: " + await ev(`Object.keys(S.kleider.frei).join(", ")`));
  pruef(await ev(`!!document.querySelector(".meldung.kleidMeldung")`), "Meldung „Neues Outfit“");
  pruef(await ev(`document.querySelector("#held0 .kleidMarke").classList.contains("neu")`), "Marke zeigt Neues");
  await ev(`album.pruefen(); true`);
  pruef(await ev(`!!S.sticker["kleider-1"]`), "Sticker „Neuer Look“");
  await bild(`werkzeuge/bilder/kleider-meldung-${breite}.png`);
  await ev(`document.querySelector("#held0 .heldPortrait").click(); true`); await schlaf(400);
  pruef(await ev(`document.querySelectorAll(".kleidFenster .kleidKarte").length === KLEIDER.length`), "Klick auf Pippa öffnet den Kleiderschrank");
  pruef(await ev(`!document.querySelector("#held0 .kleidMarke").classList.contains("neu")`), "Marke nach dem Öffnen ruhig");
  await ev(`document.querySelector('.kleidFenster [data-an="hase"]').click(); true`); await schlaf(300);
  pruef(await ev(`S.kleider.an === "hase"`), "Hasenohren angezogen");
  pruef(await ev(`document.querySelector("#held0 .heldPortrait svg").outerHTML.length`) !== vorher, "Pippas Bild hat sich geändert");
  await bild(`werkzeuge/bilder/kleider-${breite}.png`);
  // alle frei: Vorschau aller Hüte
  await ev(`(() => { KLEIDER.forEach(x => kleiderStand().frei[x.id] = 1); ${RUHE} kleider.oeffnen(); return true; })()`); await schlaf(300);
  pruef(await ev(`document.querySelectorAll(".kleidFenster .kleidKarte.zu").length === 0`), "alle frei");
  await bild(`werkzeuge/bilder/kleider-alle-${breite}.png`);
  // bleibt nach Sternenreise und Neuladen
  await ev(`(() => { S.kleider.an = "krone"; speichern(); return true; })()`);
  await ev(`location.reload(); true`); await schlaf(1500);
  pruef(await ev(`S.kleider.an === "krone" && kleiderAnzahl() === KLEIDER.length - 1`), "nach Neuladen noch angezogen");
  pruef(!fehler.length, "keine JS-Fehler " + (fehler.length ? JSON.stringify(fehler) : ""));
  await ende();
}
console.log(ok ? "ALLES OK" : "FEHLER"); process.exit(ok ? 0 : 1);
