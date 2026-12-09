// Pippas Aufträge testen: node werkzeuge/auftraege-test.mjs [de|en] [handy] → Bilder werkzeuge/bilder/<sprache>-auftrag-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", handy = process.argv[3] === "handy";
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte(handy ? { sprache, breite: 390, hoehe: 844, handy: true } : { sprache });
let ok = true, n = 0;
const pruefe = (name, wahr, info = "") => { console.log((wahr ? "✓ " : "✗ ") + name + (info ? "  " + info : "")); if (!wahr) ok = false; };
const foto = async (name, warte = 450) => { await schlaf(warte); await bild(`werkzeuge/bilder/${sprache}${handy ? "-handy" : ""}-auftrag-${++n}-${name}.png`); };
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.filter(s => s.id !== "auftrag").map(s => [s.id, true])); true`);
await schlaf(1200);
pruefe("Brett am Anfang versteckt", await ev(`!$("auftragBrett")`));
await ev(`S.stufen[0] = 40; S.stufen[1] = 40; S.stufen[2] = 20; S.hoechste = 12; S.rekord = 12; wechsleZone(11); true`);
await schlaf(1300);
pruefe("Brett erscheint ab Gebiet 12", await ev(`!!$("auftragBrett")`));
pruefe("Drei Aufträge, alle verschieden", await ev(`const l = S.auftraege.liste; l.length === 3 && l.every(a => a && a.art) && new Set(l.map(a => a.art)).size === 3`), await ev(`JSON.stringify(S.auftraege.liste)`));
pruefe("Vor Gebiet 61 keine Blüten-Belohnung", await ev(`S.auftraege.liste.every(a => a.lohn !== "blueten")`));
pruefe("Einführung zeigt aufs Brett", await ev(`$("sprechblase").classList.contains("an") && $("sprechblase").textContent.includes(T("Auftragsbrett", "task board"))`));
await foto("brett");
// Fenster öffnen
await ev(`$("auftragBrett").click(); true`); await schlaf(400);
pruefe("Fenster offen mit 3 Karten", await ev(`document.querySelectorAll(".auftragFenster .auftragKarte").length === 3`));
pruefe("Einführungsschritt erledigt", await ev(`!!S.einf.auftrag`));
await foto("fenster");
// Ersten Auftrag auf Kills setzen und erfüllen
await ev(`S.auftraege.liste[0] = { art: "kills", n: 5, start: S.stat.kills, lohn: "gold" }; true`);
await ev(`ui.fensterZu(); for (let i = 0; i < 5; i++) { neuesMonster(); schaden(M.leben + 1); } true`); await schlaf(1400);
pruefe("Auftrag geschafft gemeldet", await ev(`S.auftraege.liste[0].gemeldet === true && $("auftragBrett").classList.contains("fertig")`));
pruefe("Zahl am Brett = 1", await ev(`$("auftragBrett").querySelector(".brettZahl").textContent === "1"`));
await foto("geschafft");
const gold = await ev(`S.gold`);
await ev(`$("auftragBrett").click(); true`); await schlaf(400);
await foto("abholen");
await ev(`document.querySelector("[data-abholen='0']").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 })); true`); await schlaf(400);
pruefe("Gold gutgeschrieben", await ev(`S.gold`) > gold, `${gold} → ${await ev(`S.gold`)}`);
pruefe("Platz macht Pause, Zähler +1", await ev(`!!S.auftraege.liste[0].pause && S.auftraege.erledigt === 1 && S.stat.auftraege === 1`));
await schlaf(1200);
pruefe("Sticker „Gern geschehen!“", await ev(`!!S.sticker["auftraege-1"]`));
pruefe("Pause-Karte zeigt Uhr", await ev(`!!document.querySelector(".auftragKarte.wartet .auftragUhr")`));
await foto("pause");
// Tauschen
const alt = await ev(`S.auftraege.liste[1].art`);
await ev(`document.querySelector("[data-tauschen='1']").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 })); true`); await schlaf(300);
pruefe("Tauschen → Pause", await ev(`!!S.auftraege.liste[1].pause`));
await ev(`S.auftraege.liste.forEach(a => { if (a.pause) a.pause = 1; }); auftraege.takt(); true`); await schlaf(300);
pruefe("Nach der Pause neue Aufträge", await ev(`S.auftraege.liste.every(a => a && a.art)`));
pruefe("Getauschter Auftrag kommt nicht gleich wieder", await ev(`S.auftraege.liste[1].art !== ${JSON.stringify(alt)}`));
// Blüten-Belohnung ab Gebiet 61 und Ei wärmen
await ev(`ui.fensterZu(); S.rekord = 120; S.hoechste = 120; S.auftraege.liste[2] = { art: "klicks", n: 1, start: S.stat.klicks - 1, lohn: "blueten" }; auftraege.takt(); true`);
const bl = await ev(`S.blueten`);
await ev(`auftraege.abholen(2); true`);
pruefe("Sternblüten-Belohnung", await ev(`S.blueten`) > bl, `${bl} → ${await ev(`S.blueten`)}`);
await ev(`begleiter.eiGeben(0); S.auftraege.liste[1] = { art: "klicks", n: 1, start: S.stat.klicks - 1, lohn: "ei" }; true`);
await ev(`auftraege.abholen(1); true`);
pruefe("Ei wärmen: 20 Monster weniger", await ev(`S.begleiter.ei.noch === EI_SCHLUEPFEN - 20`), await ev(`JSON.stringify(S.begleiter.ei)`));
// Sternenreise behält die Aufträge
await ev(`S.hoechste = 120; sternenreise(); true`); await schlaf(1300);
pruefe("Aufträge bleiben nach der Sternenreise", await ev(`S.auftraege && S.auftraege.erledigt === 3 && !!$("auftragBrett")`));
pruefe("Sticker insgesamt 100", await ev(`STICKER.length === 100`));
pruefe("keine JS-Fehler", !fehler.length, fehler.join(" | "));
await ende();
console.log(ok ? "ALLES OK" : "FEHLER");
process.exit(ok ? 0 : 1);
