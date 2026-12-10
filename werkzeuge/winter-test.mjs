// Winterfest: node werkzeuge/winter-test.mjs [de|en] [handy] → Bilder werkzeuge/bilder/winter-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", handy = process.argv.includes("handy");
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte(handy ? { sprache, breite: 390, hoehe: 844, handy: true } : { sprache });
const name = n => `werkzeuge/bilder/winter-${sprache}${handy ? "-handy" : ""}-${n}.png`;
let ok = true;
const pruefe = (text, wert) => { console.log((wert ? "✓ " : "✗ ") + text); if (!wert) ok = false; };
await schlaf(500);
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.winterTest = true; winterfest.takt(); true`); await schlaf(400);
pruefe("Schnee und Zähler da", await ev(`!!$("schneeFall") && !!$("schneeBoden") && !!$("winterZaehler")`));
// Schneemännchen erscheinen ungefähr mit WINTER_CHANCE
const anteil = await ev(`(() => { let n = 0; for (let i = 0; i < 3000; i++) if (winterMonsterWuerfeln(false)) n++; return n / 3000; })()`);
pruefe("Schneemännchen-Chance etwa 1/12 (" + anteil.toFixed(3) + ")", anteil > 0.06 && anteil < 0.11);
pruefe("nie bei Wächtern", await ev(`(() => { for (let i = 0; i < 500; i++) if (winterMonsterWuerfeln(true)) return false; return true; })()`));
// Ein Schneemännchen besiegen → Geschenk, kein Buch-Eintrag
await ev(`neuesMonster(); M.winter = true; M.schatz = M.glitzer = false; M.bild = 12345; M.name = "x"; ui.monsterNeu(); true`); await schlaf(600);
await bild(name("1-schneemann"));
const buchVorher = await ev(`JSON.stringify(S.stat.buch || {})`);
await ev(`schaden(1e30, "klick"); true`); await schlaf(500);
pruefe("Geschenk bekommen", await ev(`winterGeschenke()`) === 1);
pruefe("kein Buch-Eintrag", await ev(`JSON.stringify(S.stat.buch || {})`) === buchVorher);
pruefe("Zähler zeigt 1/24", (await ev(`$("winterZaehler").textContent`)).includes("1/24"));
// Fenster
await ev(`winterfest.oeffnen(); true`); await schlaf(400); await bild(name("2-fenster")); await ev(`ui.fensterZu(); true`);
// Outfit: Bonus zählt nicht
const vorher = await ev(`[kleiderAnzahl(), stickerAnzahl()]`);
await ev(`S.winter.geschenke = 24; kleider.pruefen(); true`); await schlaf(400);
pruefe("Winter-Outfit frei", await ev(`!!kleiderStand().frei.winter`));
pruefe("zählt nicht für Sticker/Kleider-Zahl", JSON.stringify(await ev(`[kleiderAnzahl(), stickerAnzahl()]`)) === JSON.stringify(vorher));
pruefe("Kleiderschrank weiter x / 12", await ev(`KLEIDER_NORMAL.length === 12`));
await ev(`kleider.anziehen("winter"); kleider.oeffnen(); true`); await schlaf(500); await bild(name("3-schrank")); await ev(`ui.fensterZu(); true`);
// Reise behält Geschenke
await ev(`sternenreise(); true`); await schlaf(400);
pruefe("Geschenke bleiben nach der Reise", await ev(`winterGeschenke()`) === 24);
// Fest aus → alles weg, zugesperrtes Bonus-Outfit unsichtbar
await ev(`S.winterTest = false; winterfest.takt(); true`); await schlaf(300);
pruefe("Fest aus: kein Schnee", await ev(`!$("schneeFall") && !$("winterZaehler")`));
await ev(`S.winter.geschenke = 0; delete kleiderStand().frei.winter; kleider.oeffnen(); true`); await schlaf(300);
pruefe("Fest aus: Bonus-Outfit versteckt", await ev(`!document.querySelector(".kleidKarte.bonus")`));
pruefe("keine JS-Fehler " + fehler.join(" | "), !fehler.length);
console.log(ok ? "ALLES OK" : "FEHLER");
await ende();
