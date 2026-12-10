// Sammelbuch und Wächter testen: node werkzeuge/buch-test.mjs [de|en] → Bilder werkzeuge/bilder/<sprache>-buch-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de";
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte({ sprache });
let ok = true;
const pruefe = (name, wahr, info = "") => { console.log((wahr ? "✓ " : "✗ ") + name + (info ? "  " + info : "")); if (!wahr) ok = false; };
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); true`);
// gleiche Art = gleiches Bild
const a = await ev(`(() => { const z = []; for (let i = 0; i < 30; i++) { neuesMonster(); if (!M.schatz && !M.winter) z.push(M.art + ":" + M.bild); } return [...new Set(z)].length; })()`);
pruefe("Arten haben feste Bilder (höchstens 6 Varianten)", a <= 6, a + " Varianten");
// Wache (5) und Oberwächter (10)
await ev(`S.hoechste = 12; S.stufen[0] = 1; wechsleZone(5); true`); await schlaf(500);
pruefe("Gebiet 5: Wache", await ev(`M.boss && !M.ober && M.art === "wache" && M.name === N({de: LANDSCHAFTEN[0].wache[0], en: LANDSCHAFTEN[0].wache[1]})`), await ev(`M.name`));
await ev(`M.bossEnde = Date.now() + 60000; ui.fensterZu(); true`); await schlaf(400);
await bild(`werkzeuge/bilder/${sprache}-buch-1-wache.png`);
await ev(`wechsleZone(10); M.bossEnde = Date.now() + 60000; true`); await schlaf(600);
pruefe("Gebiet 10: Oberwächter", await ev(`M.ober && M.art === "boss" && $("monster").classList.contains("ober")`), await ev(`M.name`));
await bild(`werkzeuge/bilder/${sprache}-buch-2-ober.png`);
// Besiegen zählt im Buch
await ev(`schaden(M.leben + 1); true`); await schlaf(400);
pruefe("Oberwächter im Buch gezählt", await ev(`S.stat.buch["0-boss"] === 1`));
await ev(`S.stat.buch = Object.assign(S.stat.buch, {"0-0": 12, "0-1": 3, "0-3": 40, "0-wache": 2, "1-2": 5}); S.rekord = 15; wechsleZone(3); true`); await schlaf(300);
await ev(`$("knopfBuch").click(); true`); await schlaf(700);
pruefe("Buch offen, Seite 1", await ev(`!!document.querySelector(".buchFenster") && document.querySelectorAll(".buchKarte").length === 8 && document.querySelectorAll(".buchKarte.unbekannt").length === 3`), await ev(`document.querySelectorAll(".buchKarte.unbekannt").length + " unbekannt"`));
await bild(`werkzeuge/bilder/${sprache}-buch-3-seite1.png`);
await ev(`$("buchVor").click(); true`); await schlaf(400);
pruefe("Seite 2 offen, Seite 3 gesperrt", await ev(`document.querySelector(".buchSeite b").textContent === N(LANDSCHAFTEN[1]) && $("buchVor").disabled`));
pruefe("Keine JS-Fehler", fehler.length === 0, fehler.join(" | "));
console.log(ok ? "✅ ALLES OK" : "❌ FEHLER");
await ende(); process.exit(ok ? 0 : 1);
