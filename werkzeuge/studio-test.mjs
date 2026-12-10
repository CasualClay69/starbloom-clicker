// Studio-Splash "10 Hour Games": node werkzeuge/studio-test.mjs [handy] → Bilder werkzeuge/bilder/studio-*.png
import fs from "node:fs";
import { starte, schlaf, SEITE } from "./browser.mjs";
const handy = process.argv.includes("handy");
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { cdp, ev, fehler, bild, klickBei, ende } = await starte(handy ? { breite: 390, hoehe: 844, handy: true } : { breite: 1280, hoehe: 720 });
const name = n => `werkzeuge/bilder/studio${handy ? "-handy" : ""}-${n}.png`;
let ok = true;
const pruefe = (text, wert) => { console.log((wert ? "✓ " : "✗ ") + text); if (!wert) ok = false; };
// Seite neu laden, damit Studio- und Startbild wieder da sind
await cdp("Page.navigate", { url: SEITE }); await schlaf(1300);
pruefe("Studio-Logo zuerst", await ev(`!!$("studioBild") && !$("studioBild").classList.contains("weg") && !!document.querySelector(".studioWecker")`));
pruefe("Schriftzug 10 HOUR GAMES", await ev(`document.querySelector(".studioSchrift").textContent.replace(/\\s+/g, "") === "10HOURGAMES"`));
await bild(name("1-logo"));
await schlaf(1500);
pruefe("danach das Starbloom-Startbild", await ev(`!$("studioBild") && !!$("startBild") && !$("startBild").classList.contains("weg")`));
await bild(name("2-starbloom"));
await schlaf(2200);
pruefe("dann das Spiel", await ev(`!$("studioBild") && !$("startBild")`));
// Antippen überspringt
await cdp("Page.navigate", { url: SEITE }); await schlaf(900);
await klickBei(200, 200); await schlaf(150);
pruefe("Tippen überspringt das Logo", await ev(`!$("studioBild") || $("studioBild").classList.contains("weg")`));
await klickBei(200, 200); await schlaf(700);
pruefe("zweites Tippen überspringt das Startbild", await ev(`!$("startBild")`));
pruefe("keine JS-Fehler " + fehler.join(" | "), !fehler.length);
console.log(ok ? "ALLES OK" : "FEHLER");
await ende();
