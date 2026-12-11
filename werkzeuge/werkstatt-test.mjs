// Wichtelwerkstatt + Tageszeiten: node werkzeuge/werkstatt-test.mjs [de|en] [handy] → Bilder werkzeuge/bilder/werkstatt-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", handy = process.argv.includes("handy");
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte(handy ? { sprache, breite: 390, hoehe: 844, handy: true } : { sprache });
const name = n => `werkzeuge/bilder/werkstatt-${sprache}${handy ? "-handy" : ""}-${n}.png`;
let ok = true;
const pruefe = (text, wert) => { console.log((wert ? "✓ " : "✗ ") + text); if (!wert) ok = false; };
await schlaf(500);
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.stufen[1] = 10; document.querySelectorAll("#meldungen > *").forEach(m => m.remove()); true`);

// ----- Zahnräder aus Klicks -----
pruefe("am Anfang kein Knopf, 0 Zahnräder", await ev(`!$("werkstattKnopf") && zahnraederVerdient() === 0`));
pruefe("Zahnrad 1 bei 17, 80 bei ~12.000 Klicks", await ev(`zahnradKlicks(1) === 17 && zahnradKlicks(80) > 11500 && zahnradKlicks(80) < 12500`));
pruefe("Werkstatt kostet 80 Zahnräder, 21 Stufen", await ev(`WERKSTATT.reduce((s, k) => s + k.kosten.reduce((a, b) => a + b, 0), 0) === 80 && werkstattStufenMax() === 21`));
await ev(`S.stat.klicks = 16; true`);
pruefe("16 Klicks → 0", await ev(`zahnraederVerdient() === 0`));
await ev(`S.stat.klicks = 17; werkstatt.takt(); true`); await schlaf(1200);
pruefe("17 Klicks → 1 Zahnrad, Knopf da und leuchtet", await ev(`zahnraederVerdient() === 1 && !!$("werkstattKnopf") && $("werkstattKnopf").classList.contains("bereit")`));
pruefe("Meldung +1 Zahnrad", await ev(`[...document.querySelectorAll("#meldungen > *")].some(m => m.textContent.includes("+1"))`));
await bild(name("1-knopf"));

// ----- Fenster und Lernen -----
await ev(`$("werkstattKnopf").click(); true`); await schlaf(400);
pruefe("Fenster offen mit 9 Knoten", await ev(`document.querySelectorAll(".werkstattFenster .baumKnoten").length === 9`));
await ev(`document.querySelector("#wsKauf").click(); true`); await schlaf(200);
pruefe("Klopfwichtel Stufe 1, 0 Zahnräder übrig", await ev(`werkstattStufe("klick") === 1 && zahnraeder() === 0`));
pruefe("Sticker werkstatt-1", await ev(`!!S.sticker["werkstatt-1"]`));
await bild(name("2-fenster"));
// Klopfwichtel klickt von selbst, zählt aber nicht als eigener Klick
await ev(`ui.fensterZu(); true`);
const klicks0 = await ev(`S.stat.klicks`), leben0 = await ev(`M.leben`), monster0 = await ev(`S.stat.kills`);
await schlaf(2600);
pruefe("Klopfwichtel macht Schaden", await ev(`M.leben < ${leben0} || S.stat.kills > ${monster0}`));
pruefe("Wichtel-Klicks zählen nicht", await ev(`S.stat.klicks === ${klicks0}`));
// Pause-Schalter
await ev(`werkstatt.oeffnen(); true`); await schlaf(300);
await ev(`document.querySelector("#wsSchalter").click(); true`); await schlaf(100);
pruefe("Pause: werkstattAn false", await ev(`!werkstattAn("klick") && S.werkstattAus.klick === true`));
await ev(`document.querySelector("#wsSchalter").click(); ui.fensterZu(); true`);
pruefe("wieder an", await ev(`werkstattAn("klick")`));

// ----- Die anderen Wichtel -----
await ev(`S.stat.zahnradExtra = 80; ["klick","zauber","held","ups","regen","auftrag","weg","baum","reise"].forEach(id => { while (werkstattKaufen(id)); }); true`);
pruefe("alles gelernt, Sticker werkstatt-21", await ev(`werkstattStufenGesamt() === 21 && (album.pruefen(), !!S.sticker["werkstatt-21"])`));
pruefe("Geschenk-Hut frei", await ev(`(kleider.pruefen(), !!kleiderStand().frei.paket)`));
// Kaufwichtel + Bastelwichtel
await ev(`S.gold = 1e6; true`); await schlaf(2200);
pruefe("Kaufwichtel kauft Helden", await ev(`S.stufen.reduce((a, b) => a + b, 0) > 11 && S.gold < 1e6`));
pruefe("Bastelwichtel kauft Verbesserungen", await ev(`Object.keys(S.ups).length > 0`));
// Zauberwichtel
pruefe("Zauberwichtel nutzt Funkelhagel", await ev(`(S.stat.faehigGenutzt || 0) > 0 && !!S.faehig.hagel`));
// Botenwichtel
await ev(`S.rekord = Math.max(S.rekord, 40); auftraege.takt(); for (const a of auftragStand().liste) if (a && !a.pause) a.start = auftragArt(a).wert() - a.n; true`);
const erledigt0 = await ev(`S.stat.auftraege || 0`);
await schlaf(1500);
pruefe("Botenwichtel holt Aufträge ab", await ev(`(S.stat.auftraege || 0) > ${erledigt0}`));
// Gärtnerwichtel
await ev(`S.blueten = 5; true`); await schlaf(1500);
pruefe("Gärtnerwichtel lernt im Sternenbaum", await ev(`Object.values(S.baum).reduce((a, b) => a + b, 0) > 0`));
// Fängerwichtel
const regen0 = await ev(`S.stat.regen || 0`);
await ev(`bluetenregen.starten(); true`); await schlaf(12000);
pruefe("Fängerwichtel fängt den Blütenregen", await ev(`(S.stat.regen || 0) - ${regen0} === 12`));
// Wegweiser
await ev(`S.vorwaerts = false; wegVerlorenAb = (S.stat.spielzeit || 0) - 20; true`); await schlaf(1500);
pruefe("Wegweiser (Stufe 3: 15 s) schaltet vorwärts an", await ev(`S.vorwaerts === true && wegVerlorenAb === 0`));
await ev(`werkstatt.oeffnen(); true`); await schlaf(400);
await bild(name("3-voll"));
await ev(`ui.fensterZu(); true`);

// ----- Tageszeiten -----
const tz = async p => { await ev(`S.stat.spielzeit = ${p} * TAG_MINUTEN * 60; tageszeit.auffrischen(); true`); await schlaf(1400); return ev(`$("tageszeit").dataset.zeit`); };
await ev(`S.vorwaerts = false; S.hoechste = 32; wechsleZone(1); true`);
console.log("  Zone", await ev(`S.zone + " " + document.querySelectorAll("#hintergrund .sonne").length`));
pruefe("Tag", await tz(0.2) === "tag");
await bild(name("4-tag"));
pruefe("Abend", await tz(0.57) === "abend");
await bild(name("5-abend"));
pruefe("Nacht", await tz(0.76) === "nacht");
console.log("  Sonne", await ev(`document.querySelector("#hintergrund .sonne").getAttribute("style") + " / " + getComputedStyle(document.querySelector("#hintergrund .sonne")).opacity`));
pruefe("Sonne untergegangen", await ev(`parseFloat(document.querySelector("#hintergrund .sonne").style.opacity) < 0.5`));
await bild(name("6-nacht"));
pruefe("Morgen ist wieder Tag", await tz(0.999) === "tag");
await ev(`wechsleZone(31); true`);
await tz(0.76);
pruefe("Kristallhöhle: keine Nacht-Ebene", await ev(`parseFloat(document.querySelector(".tzNacht").style.opacity) === 0`));

pruefe("keine JS-Fehler " + (fehler.length ? JSON.stringify(fehler) : ""), !fehler.length);
await ende();
console.log(ok ? "ALLES OK" : "FEHLER"); process.exit(ok ? 0 : 1);
