// Einführung durchspielen: node werkzeuge/einfuehrung-test.mjs [de|en]  → Bilder in werkzeuge/bilder/<sprache>-einf-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de";
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, klickBei, ende } = await starte({ sprache });
let ok = true;
const pruefe = (name, wahr, info = "") => { console.log((wahr ? "✓ " : "✗ ") + name + (info ? "  " + info : "")); if (!wahr) ok = false; };
const schritt = () => ev(`$("sprechblase").classList.contains("an") ? $("sprechblase").querySelector(".blaseText").textContent : ""`);
const ring = () => ev(`$("hinweisRing").classList.contains("an")`);
let n = 0;
const foto = async name => { await schlaf(450); await bild(`werkzeuge/bilder/${sprache}-einf-${++n}-${name}.png`); };

await schlaf(400);
pruefe("1 Monster antippen", (await schritt()).length > 5 && !(await ring()), await schritt());
await foto("klick");
const box = await ev(`(() => { const r = $("monsterFlaeche").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
for (let i = 0; i < 40 && !(await ev(`S.gold >= heldKosten(HELDEN[0], 0)`)); i++) { await klickBei(box[0], box[1]); await schlaf(90); }
await ev(`S.gold = Math.max(S.gold, 8); true`); await schlaf(700);
pruefe("2 Pippa kaufen", await ev(`EINFUEHRUNG.find(s => s.id === "pippa") && $("sprechblase").querySelector(".blaseText").textContent === T(EINFUEHRUNG[1].de, EINFUEHRUNG[1].en)`) && await ring(), await schritt());
await foto("pippa");
await ev(`document.querySelector("#held0 .kaufKnopf").click(); true`);
await schlaf(700);
pruefe("Nach dem Kauf ist die Blase weg", !(await schritt()));
await ev(`S.gold = 60; true`); await schlaf(700);
pruefe("3 Rostbart", (await schritt()) === await ev(`T(EINFUEHRUNG[2].de, EINFUEHRUNG[2].en)`), await schritt());
await foto("rostbart");
await ev(`document.querySelector("#held1 .kaufKnopf").click(); true`);
// Wächter
await ev(`S.hoechste = 5; wechsleZone(5); true`); await schlaf(400);
pruefe("4 Wächter", (await schritt()) === await ev(`T(EINFUEHRUNG[3].de, EINFUEHRUNG[3].en)`), await schritt());
await foto("waechter");
await ev(`$("sprechblase").querySelector(".blaseZu").click(); true`); await schlaf(250);
pruefe("Haken schließt den Schritt", await ev(`S.einf.waechter === true`) && !(await schritt()));
// Verbesserung
await ev(`S.stufen[0] = 10; S.gold = 5000; ui.alleHelden(); true`); await schlaf(400);
pruefe("5 Verbesserung", (await schritt()) === await ev(`T(EINFUEHRUNG[4].de, EINFUEHRUNG[4].en)`), await schritt());
await foto("verbesserung");
await ev(`document.querySelector(".upKnopf.kaufbar").click(); S.gold = 0; true`); await schlaf(700);
pruefe("6 Fähigkeit", (await schritt()) === await ev(`T(EINFUEHRUNG[5].de, EINFUEHRUNG[5].en)`), await schritt());
await foto("faehigkeit");
await ev(`faehigNutzen("hagel"); true`); await schlaf(700);
await ev(`S.stufen[1] = 5; true`); await schlaf(700);
pruefe("7 Next", (await schritt()) === await ev(`T(EINFUEHRUNG[6].de, EINFUEHRUNG[6].en)`), await schritt());
await foto("next");
await ev(`document.querySelector('#kaufMenge [data-n="next"]').click(); true`); await schlaf(700);
pruefe("Einführung fertig", !(await schritt()) && await ev(`EINFUEHRUNG.every(s => S.einf[s.id])`));
await ev(`speichern(); location.reload(); true`); await schlaf(1500);
pruefe("Bleibt nach Neuladen fertig", !(await schritt()));
await ev(`einfuehrung.neuStarten(); true`); await schlaf(700);
pruefe("Neu starten zeigt wieder Hinweise", (await schritt()) === await ev(`T(EINFUEHRUNG[0].de, EINFUEHRUNG[0].en)`), await schritt());
for (let i = 0; i < 30; i++) { await klickBei(box[0], box[1]); await schlaf(60); }
await schlaf(700);
pruefe("Nach 3 neuen Siegen weiter", await ev(`S.einf.klick === true`));
pruefe("Keine JS-Fehler", fehler.length === 0, fehler.join(" | "));
console.log(ok ? "✅ ALLES OK" : "❌ FEHLER");
await ende();
process.exit(ok ? 0 : 1);
