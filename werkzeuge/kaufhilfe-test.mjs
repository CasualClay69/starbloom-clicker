// Kaufhilfen testen: node werkzeuge/kaufhilfe-test.mjs [de|en]  → Bilder werkzeuge/bilder/<sprache>-kauf-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de";
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte({ sprache });
let ok = true;
const pruefe = (name, wahr, info = "") => { console.log((wahr ? "✓ " : "✗ ") + name + (info ? "  " + info : "")); if (!wahr) ok = false; };
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); S.stufen = [12, 10, 5].concat(HELDEN.map(() => 0)).slice(0, HELDEN.length); S.gold = 400; ui.alleHelden(); true`); await schlaf(500);
const bester = () => ev(`[...document.querySelectorAll(".heldKarte.bester")].map(k => k.id).join(",")`);
pruefe("Genau ein Tipp", (await bester()).split(",").filter(Boolean).length === 1, await bester());
pruefe("Sparbalken bei zu teurem Helden", await ev(`(() => { const k = $("held3").querySelector(".kaufKnopf"); return k.classList.contains("zuTeuer") && parseFloat(k.style.getPropertyValue("--anteil")) > 50; })()`), await ev(`$("held3").querySelector(".kaufKnopf").style.getPropertyValue("--anteil")`));
await bild(`werkzeuge/bilder/${sprache}-kauf-1-tipp.png`);
await ev(`S.gold = 0; ui.alleHelden(); true`); await schlaf(300);
pruefe("Ohne Gold kein Tipp", (await bester()) === "");
// viele Helden, Liste ganz oben: kaufbare unten außer Sicht
await ev(`S.stufen = [40, 35, 30, 25, 20, 15, 10, 5, 1].concat(HELDEN.map(() => 0)).slice(0, HELDEN.length); S.gold = 2000000; $("heldenListe").scrollTop = 0; ui.alleHelden(); true`); await schlaf(400);
pruefe("Hinweis unten sichtbar", await ev(`$("listenHinweis").classList.contains("an") && $("listenHinweis").textContent.startsWith("▼")`), await ev(`$("listenHinweis").textContent`));
await bild(`werkzeuge/bilder/${sprache}-kauf-2-hinweis.png`);
await ev(`$("listenHinweis").click(); true`); await schlaf(900);
pruefe("Klick scrollt nach unten", await ev(`$("heldenListe").scrollTop > 100`));
pruefe("Keine JS-Fehler", fehler.length === 0, fehler.join(" | "));
console.log(ok ? "✅ ALLES OK" : "❌ FEHLER");
await ende(); process.exit(ok ? 0 : 1);
