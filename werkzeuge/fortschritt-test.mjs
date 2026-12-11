// Weg zu 100 %: Knopf, Fenster, Prozent bei neuem/mittlerem/vollem Stand, kein DEV-Knopf ohne ?dev.
//   node werkzeuge/fortschritt-test.mjs [sprache]  → Bilder in werkzeuge/bilder/fortschritt-*.png
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de";
let ok = true; const pruef = (b, t) => { console.log((b ? "✓ " : "✗ ") + t); if (!b) ok = false; };
const MITTE = `(() => { S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.rekord = 64; S.hoechste = 64; S.blueten = 300;
  S.begleiter.tiere = { hummel: 1, igel: 1, lamm: 1 }; S.begleiter.ei = { li: 4, noch: 22 }; S.baum.herz = 4; S.baum.held = 3; baumAuffrischen();
  S.stat.buch = { "0-0": 3, "0-1": 2, "0-2": 1, "0-wache": 1, "1-0": 4, "2-3": 1 }; Object.assign(S.stat, { kills: 900, klicks: 3000, bosse: 14 }); album.pruefen();
  document.querySelectorAll("#meldungen > *").forEach(m => m.remove()); return true; })()`;
const VOLL = `(() => { S.rekord = 150; S.hoechste = 150; S.stat.ende = { zeit: 1, datum: 1 };
  STICKER.forEach(s => S.sticker[s.id] = 1); BEGLEITER.forEach(t => S.begleiter.tiere[t.id] = 1); STERNENBAUM.forEach(k => S.baum[k.id] = k.max); baumAuffrischen(); KLEIDER.forEach(x => kleiderStand().frei[x.id] = 1); STERNBILDER.forEach(b => S.sternbilder[b.id] = 1); WERKSTATT.forEach(k => S.werkstatt[k.id] = k.kosten.length);
  LANDSCHAFTEN.forEach((L, li) => [...L.monster.map((_, a) => a), "wache", "boss"].forEach(a => S.stat.buch[buchSchluessel(li, a)] = 1)); return true; })()`;

for (const [breite, hoehe] of [[1600, 900], [390, 844]]) {
  const { ev, bild, ende, fehler } = await starte({ breite, hoehe, sprache, handy: breite < 700 });
  pruef(await ev(`!$("knopfDev")`), "kein DEV-Knopf ohne ?dev");
  const neu = await ev("fortschritt.prozent()");
  pruef(neu >= 0 && neu < 3, `neuer Spielstand: ${neu.toFixed(2)} %`);
  await ev(MITTE); await ev(`fortschritt.aufbauen(); true`);
  const mitte = await ev("fortschritt.prozent()");
  pruef(mitte > neu && mitte < 60, `mittlerer Stand: ${mitte.toFixed(1)} %`);
  pruef(await ev(`$("knopfFortschritt").textContent.includes("%")`), "Knopf zeigt Prozent: " + await ev(`$("knopfFortschritt").textContent`));
  await bild(`werkzeuge/bilder/fortschritt-kopf-${breite}.png`);
  await ev(`$("knopfFortschritt").click(); true`); await schlaf(400);
  const anzahl = await ev(`document.querySelectorAll(".fortschrittFenster .fsBereich").length`);
  pruef(anzahl === 9, `Fenster mit ${anzahl} Bereichen`);
  pruef(await ev(`document.querySelectorAll(".fortschrittFenster .fsFehlt li").length >= 6`), "Hinweise, was fehlt");
  await bild(`werkzeuge/bilder/fortschritt-${breite}.png`);
  await ev(`document.querySelector('.fortschrittFenster [data-oeffnen="sticker"]').click(); true`); await schlaf(300);
  pruef(await ev(`!!document.querySelector(".albumFenster")`), "„Ansehen“ öffnet das Album");
  await ev(VOLL);
  const voll = await ev("fortschritt.prozent()");
  pruef(voll === 100, `alles gesammelt: ${voll} %`);
  await ev(`fortschritt.oeffnen(); true`); await schlaf(300);
  pruef(await ev(`document.querySelectorAll(".fortschrittFenster .fsBereich.fertig").length === 9`), "alle Bereiche „Geschafft!“");
  if (breite > 700) await bild(`werkzeuge/bilder/fortschritt-voll.png`);
  pruef(!fehler.length, "keine JS-Fehler " + (fehler.length ? JSON.stringify(fehler) : ""));
  await ende();
}
// Dev-Menü geht noch mit ?dev
{
  const { ev, ende } = await starte({ breite: 1600, hoehe: 900, adresse: (await import("./browser.mjs")).SEITE + "?dev" });
  pruef(await ev(`!!$("knopfDev")`), "mit ?dev: DEV-Knopf da");
  await ende();
}
console.log(ok ? "ALLES OK" : "FEHLER"); process.exit(ok ? 0 : 1);
