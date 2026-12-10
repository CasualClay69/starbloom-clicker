// Handy: Heldenmenü + Kaufleiste. node werkzeuge/schnellkauf-test.mjs [de|en] → Bilder in werkzeuge/bilder/schnell-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de";
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
let ok = true;
const pruefe = (name, wert) => { console.log((wert ? "✓ " : "✗ ") + name); if (!wert) ok = false; };

// --- Handy ---
{
  const { ev, fehler, bild, ende } = await starte({ sprache, breite: 390, hoehe: 844, handy: true });
  await schlaf(600);
  pruefe("Kaufleiste sichtbar", await ev(`ui.handyAnsicht()`));
  pruefe("Heldenmenü zu", await ev(`!ui.heldenSichtbar()`));
  pruefe("Bühne groß (> 55 % der Höhe)", await ev(`$("buehne").getBoundingClientRect().height > innerHeight * 0.55`));
  await bild("werkzeuge/bilder/schnell-1-start.png");
  // Einführung zeigt auf den Kaufknopf, sobald Gold da ist
  await ev(`S.gold = 50; ui.alleHelden(); true`); await schlaf(800);
  await bild("werkzeuge/bilder/schnell-2-einf.png");
  // Held kaufen über die Kaufleiste
  const vorher = await ev(`S.stufen[0]`);
  await ev(`$("schnellHeld").click(); true`); await schlaf(300);
  pruefe("Kaufknopf kauft eine Stufe", await ev(`S.stufen[0]`) === vorher + 1);
  // mittendrin: viele Helden, Menge ×10
  await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.stufen = S.stufen.map((x, i) => i < 7 ? 40 - i * 4 : 0); S.gold = 123456; S.rekord = S.hoechste = 35; wechsleZone(35); ui.alles(); true`);
  await ev(`document.querySelector('#kaufMengeSchnell [data-n="10"]').click(); true`); await schlaf(400);
  pruefe("Menge ×10 gewählt (beide Leisten)", await ev(`S.kaufMenge === 10 && document.querySelector('#kaufMenge [data-n="10"]').classList.contains("aktiv")`));
  const nr = await ev(`ui.schnellHeld()`), stufe = await ev(`S.stufen[ui.schnellHeld()]`);
  pruefe("Kaufknopf zeigt +10", (await ev(`$("schnellHeld").querySelector(".kaufText").textContent`)).includes("10"));
  await bild("werkzeuge/bilder/schnell-3-mitte.png");
  await ev(`$("schnellHeld").click(); true`); await schlaf(300);
  pruefe("Kauf ×10 über Kaufleiste", await ev(`S.stufen[${nr}]`) === stufe + 10);
  // Verbesserung
  const ups = await ev(`Object.keys(S.ups).length`);
  const upFrei = await ev(`!$("schnellUp").classList.contains("leer")`);
  pruefe("Verbesserungs-Knopf hat ein Angebot", upFrei);
  await ev(`S.gold = 1e12; ui.alleHelden(); $("schnellUp").click(); true`); await schlaf(300);
  pruefe("Verbesserung gekauft", await ev(`Object.keys(S.ups).length`) === ups + 1);
  // Menü auf / zu
  await ev(`$("knopfHelden").click(); true`); await schlaf(500);
  pruefe("Menü offen", await ev(`ui.heldenSichtbar() && $("heldenFeld").getBoundingClientRect().top < innerHeight * 0.5`));
  await bild("werkzeuge/bilder/schnell-4-menue.png");
  await ev(`$("heldenSchleier").click(); true`); await schlaf(500);
  pruefe("Menü wieder zu (Schleier)", await ev(`!ui.heldenSichtbar()`));
  await ev(`$("knopfHelden").click(); true`); await schlaf(400);
  await ev(`$("heldenZu").click(); true`); await schlaf(400);
  pruefe("Menü zu (✕)", await ev(`!ui.heldenSichtbar() && $("heldenFeld").getBoundingClientRect().top >= innerHeight`));
  pruefe("nichts ragt seitlich heraus", !(await ev(`document.documentElement.scrollWidth > innerWidth + 1`)));
  pruefe("keine JS-Fehler " + fehler.join(" | "), !fehler.length);
  await ende();
}
// --- PC: alles wie vorher ---
{
  const { ev, fehler, ende } = await starte({ sprache });
  await schlaf(500);
  pruefe("PC: keine Kaufleiste", !(await ev(`ui.handyAnsicht()`)));
  pruefe("PC: Heldenliste sichtbar", await ev(`ui.heldenSichtbar() && $("held0").getBoundingClientRect().width > 0`));
  pruefe("PC: keine JS-Fehler " + fehler.join(" | "), !fehler.length);
  await ende();
}
console.log(ok ? "ALLES OK" : "FEHLER");
