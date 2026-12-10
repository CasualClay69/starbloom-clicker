// Glitzer-Monster testen: node werkzeuge/glitzer-test.mjs [de|en] [handy] → Bilder werkzeuge/bilder/<sprache>-glitzer-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", handy = process.argv[3] === "handy";
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte(handy ? { sprache, breite: 390, hoehe: 844, handy: true } : { sprache });
let ok = true, n = 0;
const pruefe = (name, wahr, info = "") => { console.log((wahr ? "✓ " : "✗ ") + name + (info ? "  " + info : "")); if (!wahr) ok = false; };
const foto = async (name, warte = 450) => { await schlaf(warte); await bild(`werkzeuge/bilder/${sprache}${handy ? "-handy" : ""}-glitzer-${++n}-${name}.png`); };
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.hoechste = 26; S.rekord = 26; wechsleZone(22); true`); await schlaf(300);
// Zufall: bei Chance 1 immer Glitzer (nie bei Wächtern)
await ev(`REGEL.glitzerChance = 1; REGEL.schatzChance = -1; neuesMonster(); true`); await schlaf(300);
pruefe("Glitzer-Monster erscheint", await ev(`M.glitzer && $("monster").classList.contains("glitzer") && !!document.querySelector("#monster .glitzerFunken")`));
pruefe("Name mit Glitzer", await ev(`M.name.startsWith(T("Glitzer-", "Glitter "))`), await ev(`M.name`));
await foto("monster", 900);
const schl = await ev(`buchSchluessel(M.li, M.art) + "-g"`);
const g0 = await ev(`S.gold`), normal = await ev(`monsterGold(M.z) * goldFaktor()`);
await ev(`schaden(M.leben + 1); true`); await schlaf(300);
const plus = await ev(`S.gold`) - g0;
pruefe("Zehnfaches Gold", Math.abs(plus / normal - 10) < 0.01, `${plus} / ${normal}`);
pruefe("Zähler und Buch-Stempel", await ev(`S.stat.glitzer === 1 && S.stat.buch["${schl}"] === 1`), await ev(`JSON.stringify([S.stat.glitzer, S.stat.buch["${schl}"], M.z, M.glitzer, S.zone])`));
await schlaf(800);
pruefe("Sticker „Funkelfund“", await ev(`!!S.sticker["glitzer-1"]`));
await ev(`REGEL.glitzerChance = 1; wechsleZone(25); true`); await schlaf(200);
pruefe("Wächter wird nie Glitzer", await ev(`M.boss && !M.glitzer`));
await ev(`REGEL.glitzerChance = REGEL_STANDARD.glitzerChance; REGEL.schatzChance = REGEL_STANDARD.schatzChance; wechsleZone(22); true`);
// Sammelbuch zeigt Stempel
await ev(`$("knopfBuch").click(); true`); await schlaf(400);
pruefe("Sammelbuch: Glitzer-Stempel", await ev(`document.querySelectorAll(".buchKarte .glitzerStempel").length === 1`));
await foto("buch");
pruefe("Sticker insgesamt 100", await ev(`STICKER.length === 100`));
pruefe("keine JS-Fehler", !fehler.length, fehler.join(" | "));
await ende();
console.log(ok ? "ALLES OK" : "FEHLER");
process.exit(ok ? 0 : 1);
