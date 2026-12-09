// Spielende testen: node werkzeuge/ende-test.mjs [de|en] [handy] → Bilder werkzeuge/bilder/<sprache>-ende-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", handy = process.argv[3] === "handy";
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte(handy ? { sprache, breite: 390, hoehe: 844, handy: true } : { sprache });
let ok = true, n = 0;
const pruefe = (name, wahr, info = "") => { console.log((wahr ? "✓ " : "✗ ") + name + (info ? "  " + info : "")); if (!wahr) ok = false; };
const foto = async (name, warte = 450) => { await schlaf(warte); await bild(`werkzeuge/bilder/${sprache}${handy ? "-handy" : ""}-ende-${++n}-${name}.png`); };
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.begleiter.tiere = { hummel: 1, igel: 1, drache: 1 }; S.begleiter.aktiv = "igel"; S.stufen = S.stufen.map((x, i) => i < 9 ? 50 : 0); true`);
// Gebiet 149 ist kein Endboss, 150 schon
await ev(`S.hoechste = 150; S.rekord = 150; wechsleZone(140); true`); await schlaf(300);
pruefe("Gebiet 140 (Herbstwald) normal", await ev(`M.ober && !LANDSCHAFTEN[M.li].finale && !document.querySelector("#monster .nimmerbunt")`));
await ev(`wechsleZone(150); true`); await schlaf(500);
pruefe("Gebiet 150: Nimmerbunt", await ev(`M.ober && M.name === T("Nimmerbunt", "Nevercolor") && !!document.querySelector("#monster .nimmerbunt")`));
await foto("boss");
await ev(`DEV.unverwundbar = true; schaden(M.leben + 1); true`);
await schlaf(1400);
pruefe("Abspann erscheint", await ev(`!!$("abspann")`));
pruefe("Ende gespeichert", await ev(`!!S.stat.ende && S.stat.nimmerbunt === 1`));
await foto("abspann1", 3200);
await ev(`document.querySelector(".abWeiter").click(); true`); await foto("abspann2", 600);
await ev(`document.querySelector(".abWeiter").click(); true`); await foto("abspann3", 3800);
await ev(`document.querySelector(".abWeiter").click(); true`); await schlaf(400);
pruefe("Urkunde offen", await ev(`!!document.querySelector(".urkundeFenster #urkName")`));
await ev(`const i = $("urkName"); i.value = "Marie"; i.dispatchEvent(new Event("input")); true`);
pruefe("Name gespeichert", await ev(`S.name === "Marie" && JSON.parse(localStorage.getItem(SPEICHER)).name === "Marie"`));
await foto("urkunde");
await schlaf(1200);
pruefe("Sticker „Starbloom-Held“", await ev(`!!S.sticker["ende-1"]`));
pruefe("Sticker insgesamt 100", await ev(`STICKER.length === 100`));
// zweiter Sieg: kein Abspann mehr
await ev(`ui.fensterZu(); wechsleZone(150); true`); await schlaf(300);
await ev(`schaden(M.leben + 1); true`); await schlaf(1400);
pruefe("Zweiter Sieg ohne Abspann", await ev(`!$("abspann") && S.stat.nimmerbunt === 2`));
pruefe("Spiel geht weiter (Gebiet 151 frei)", await ev(`S.hoechste >= 151`));
// Optionen zeigen die Urkunde wieder
await ev(`$("knopfOptionen").click(); true`); await schlaf(300);
pruefe("Urkunde in den Optionen", await ev(`!!$("urkKnopf")`));
await ev(`$("urkKnopf").click(); true`); await schlaf(300);
pruefe("Urkunde wieder offen mit Name", await ev(`$("urkName").value === "Marie"`));
// Sammelbuch zeigt Nimmerbunt
await ev(`ui.fensterZu(); $("knopfBuch").click(); true`); await schlaf(300);
await ev(`for (let i = 0; i < 20; i++) { const b = $("buchVor"); if (!b || b.disabled) break; b.click(); } true`); await schlaf(300);
pruefe("Sammelbuch: Nimmerbunt", await ev(`!!document.querySelector(".buchKarte.ober .nimmerbunt")`));
await foto("buch");
const f = fehler;
pruefe("keine JS-Fehler", !f.length, f.join(" | "));
await ende();
console.log(ok ? "ALLES OK" : "FEHLER");
process.exit(ok ? 0 : 1);
