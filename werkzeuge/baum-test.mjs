// Sternenbaum und Dev-Menü testen: node werkzeuge/baum-test.mjs [de|en] → Bilder werkzeuge/bilder/<sprache>-baum-*.png
import fs from "node:fs";
import { starte, schlaf, SEITE } from "./browser.mjs";
const sprache = process.argv[2] || "de";
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte({ sprache, adresse: SEITE + "?dev" });   // ?dev: Dev-Menü ist für Spieler aus
let ok = true;
const pruefe = (name, wahr, info = "") => { console.log((wahr ? "✓ " : "✗ ") + name + (info ? "  " + info : "")); if (!wahr) ok = false; };
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.filter(s => s.id !== "baum").map(s => [s.id, true])); true`);
await schlaf(700);
pruefe("Baum-Knopf am Anfang versteckt", await ev(`$("knopfBaum").classList.contains("versteckt")`));
// Sternenreise bringt Blüten, Baum-Knopf erscheint, Einführung zeigt drauf
await ev(`S.stufen[0] = 50; S.hoechste = 81; S.rekord = 81; true`);
const neu = await ev(`reiseBlueten()`);
await ev(`sternenreise(); ui.fensterZu(); true`); await schlaf(900);
pruefe("Reise gibt Blüten (gesamt mitgezählt)", await ev(`S.blueten === ${neu} && S.stat.bluetenGesamt === ${neu}`), neu + " Blüten");
pruefe("Baum-Knopf sichtbar und hüpft", await ev(`!$("knopfBaum").classList.contains("versteckt") && $("knopfBaum").classList.contains("bereit")`));
pruefe("Einführung zeigt auf den Baum", await ev(`$("sprechblase").classList.contains("an") && $("sprechblase").textContent.includes(T("Sternenbaum", "Star Tree"))`));
await bild(`werkzeuge/bilder/${sprache}-baum-1-hinweis.png`);
// Kein Schaden mehr direkt aus Blüten
const dps0 = await ev(`S.stufen[1] = 10; gesamtDps() / stickerFaktor()`);
await ev(`S.blueten += 1000; true`);
pruefe("Blüten allein geben keinen Schaden", await ev(`gesamtDps() / stickerFaktor()`) === dps0);
await ev(`S.blueten -= 1000; true`);
// Baum öffnen und kaufen
await ev(`$("knopfBaum").click(); true`); await schlaf(600);
pruefe("Fenster mit allen Knoten", await ev(`document.querySelectorAll(".baumKnoten").length === STERNENBAUM.length`));
pruefe("Nur Sternenherz offen", await ev(`document.querySelectorAll(".baumKnoten.zu").length === STERNENBAUM.length - 1`));
await bild(`werkzeuge/bilder/${sprache}-baum-2-leer.png`);
await ev(`$("baumKauf").click(); true`); await schlaf(500);
pruefe("Sternenherz Stufe 1, Blüten abgezogen", await ev(`baumStufe("herz") === 1 && S.blueten === ${neu} - 1`));
pruefe("Schaden ×1,5", Math.abs(await ev(`gesamtDps() / stickerFaktor()`) / dps0 - 1.5) < 0.001);
pruefe("Nachfolger jetzt offen", await ev(`document.querySelectorAll(".baumKnoten.zu").length === STERNENBAUM.filter(k => k.id !== "herz" && k.vor !== "herz").length`));
pruefe("Einführungsschritt erledigt", await ev(`S.einf.baum === true`));
// Rabatt wirkt auf Preise
const p0 = await ev(`heldKosten(HELDEN[1], 0)`);
await ev(`S.baum.goldsegen = 1; S.baum.rabatt = 6; baumAuffrischen(); true`);
pruefe("Schnäppchen senkt Heldenpreise", await ev(`heldKosten(HELDEN[1], 0)`) < p0, p0 + " → " + await ev(`heldKosten(HELDEN[1], 0)`));
// Viele Blüten: hübsches Bild
await ev(`S.blueten = 400; S.baum = { herz: 4, held: 6, klick: 3, sanduhr: 2, zauberuhr: 1, goldsegen: 5, rabatt: 2, wichtel: 1 }; baumAuffrischen(); sternenbaum.oeffnen(); true`); await schlaf(500);
await ev(`document.querySelector('.baumKnoten[data-id="held"]').click(); true`); await schlaf(300);
await bild(`werkzeuge/bilder/${sprache}-baum-3-voll.png`);
// Baum bleibt bei der Reise
await ev(`ui.fensterZu(); S.hoechste = 90; sternenreise(); ui.fensterZu(); true`); await schlaf(400);
pruefe("Baum bleibt nach der Reise", await ev(`baumStufe("held") === 6 && BAUM.held > 2`));
await ev(`speichern(); location.reload(); true`); await schlaf(1500);
pruefe("Baum bleibt nach Neuladen", await ev(`baumStufe("held") === 6 && Math.abs(BAUM.held - Math.pow(1.2, 6)) < 1e-9`));
// Dev-Menü
await ev(`dispatchEvent(new KeyboardEvent("keydown", { key: "F9" })); true`); await schlaf(500);
pruefe("Dev-Menü öffnet mit F9", await ev(`!!document.querySelector(".devFenster") && $("devInfo").textContent.includes("Gebiet")`));
await bild(`werkzeuge/bilder/${sprache}-baum-4-dev.png`);
const g0 = await ev(`S.gold`);
await ev(`[...document.querySelectorAll(".devFenster [data-i]")].find(b => b.textContent.includes("Gold für 10")).click(); true`);
pruefe("Dev: Gold dazu", await ev(`S.gold`) > g0);
await ev(`$("devZone").value = 42; $("devSprung").click(); true`); await schlaf(300);
pruefe("Dev: Gebiet springen", await ev(`S.zone === 42 && S.hoechste >= 42`));
await ev(`[...document.querySelectorAll(".devFenster [data-i]")].find(b => b.textContent.includes("Baum zurücksetzen")).click(); true`);
pruefe("Dev: Baum zurücksetzen erstattet Blüten", await ev(`Object.keys(S.baum).length === 0 && S.blueten > 0`));
await ev(`[...document.querySelectorAll(".devFenster [data-i]")].find(b => b.textContent.includes("Alle Sticker")).click(); true`);
pruefe("Dev: alle Sticker", await ev(`stickerAnzahl() === 100`));
await ev(`document.querySelector(".devSchalter").click(); true`);
pruefe("Dev: Tempo-Schalter", await ev(`DEV.tempo === 5`));
pruefe("Keine JS-Fehler", fehler.length === 0, fehler.join(" | "));
console.log(ok ? "✅ ALLES OK" : "❌ FEHLER");
await ende();
process.exit(ok ? 0 : 1);
