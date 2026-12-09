// Begleiter testen: node werkzeuge/begleiter-test.mjs [de|en] [handy] → Bilder werkzeuge/bilder/<sprache>-begl-*.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const sprache = process.argv[2] || "de", handy = process.argv[3] === "handy";
fs.mkdirSync("werkzeuge/bilder", { recursive: true });
const { ev, fehler, bild, ende } = await starte(handy ? { sprache, breite: 390, hoehe: 844, handy: true } : { sprache });
let ok = true, n = 0;
const pruefe = (name, wahr, info = "") => { console.log((wahr ? "✓ " : "✗ ") + name + (info ? "  " + info : "")); if (!wahr) ok = false; };
const foto = async name => { await schlaf(450); await bild(`werkzeuge/bilder/${sprache}${handy ? "-handy" : ""}-begl-${++n}-${name}.png`); };
await ev(`S.einf = Object.fromEntries(EINFUEHRUNG.filter(s => s.id !== "ei").map(s => [s.id, true])); true`);
pruefe("Begleiter-Knopf am Anfang versteckt", await ev(`$("knopfBegleiter").classList.contains("versteckt")`));
// Erster Oberwächter gibt sicher ein Ei
await ev(`S.stufen[0] = 30; S.stufen[1] = 20; S.hoechste = 10; S.rekord = 10; wechsleZone(10); true`); await schlaf(400);
await ev(`schaden(M.leben + 1); true`); await schlaf(600);
pruefe("Erster Oberwächter gibt ein Ei", await ev(`!!S.begleiter.ei && S.begleiter.ei.noch === EI_SCHLUEPFEN && !!$("nest")`));
pruefe("Einführung zeigt aufs Ei", await ev(`$("sprechblase").classList.contains("an") && $("sprechblase").textContent.includes(T("Ei", "egg"))`));
await foto("ei");
// 60 Monster → schlüpft (Gebiet 0 hat das Hummelchen zu Hause)
await ev(`wechsleZone(3); for (let i = 0; i < EI_SCHLUEPFEN; i++) { neuesMonster(); schaden(M.leben + 1); } true`); await schlaf(600);
pruefe("Ei geschlüpft: Hummelchen", await ev(`!S.begleiter.ei && !!S.begleiter.tiere.hummel && S.begleiter.aktiv === "hummel"`), await ev(`JSON.stringify(S.begleiter)`));
pruefe("Schlüpf-Fenster offen", await ev(`!!document.querySelector(".schluepfBild")`));
await foto("geschluepft");
await ev(`ui.fensterZu(); true`); await schlaf(300);
pruefe("Begleiter auf der Bühne", await ev(`!!$("begleiterTier") && $("begleiterTier").dataset.id === "hummel"`));
pruefe("Sticker „Schlüpfhelfer“", await ev(`!!S.sticker["begleiter-1"]`));
pruefe("Bonus wirkt: Gold +15 % und Sammelbonus +3 %", await ev(`Math.abs(begleiterBonus("gold") - 0.15) < 1e-9 && Math.abs(begleiterSammelFaktor() - 1.03) < 1e-9`));
// Pfotenhieb macht Schaden ohne Klick
await ev(`wechsleZone(3); M.leben = M.max = 1e9; true`);
const vorher = await ev(`M.leben`), klicks = await ev(`S.stat.klicks`);
await schlaf(2300);
pruefe("Pfotenhieb macht Schaden (zählt nicht als Klick)", await ev(`M.leben`) < vorher && await ev(`S.stat.klicks`) === klicks);
await foto("buehne");
// Alle Begleiter und Fenster
await ev(`const st = begleiterStand(); BEGLEITER.forEach(t => st.tiere[t.id] = 1); st.ei = { li: 4, noch: 7 }; begleiter.zeigen(); begleiter.oeffnen(); true`); await schlaf(500);
pruefe("Fenster zeigt 12 Begleiter", await ev(`document.querySelectorAll(".begleiterKarte").length === 12 && !document.querySelector(".begleiterKarte.unbekannt")`));
await foto("alle");
await ev(`document.querySelector('.begleiterKarte [data-id="krake"]').click(); true`); await schlaf(300);
pruefe("Mitnehmen wechselt den Begleiter", await ev(`S.begleiter.aktiv === "krake" && $("begleiterTier").dataset.id === "krake"`));
await ev(`ui.fensterZu(); album.pruefen(); true`);
pruefe("Sticker „Alle Begleiter!“", await ev(`!!S.sticker["begleiter-12"]`));
// bleibt bei Sternenreise und Neuladen
await ev(`S.hoechste = 90; sternenreise(); ui.fensterZu(); speichern(); location.reload(); true`); await schlaf(1600);
pruefe("Begleiter bleiben nach Reise und Neuladen", await ev(`Object.keys(S.begleiter.tiere).length === 12 && S.begleiter.aktiv === "krake" && !!$("begleiterTier")`));
pruefe("Keine JS-Fehler", fehler.length === 0, fehler.join(" | "));
console.log(ok ? "✅ ALLES OK" : "❌ FEHLER");
await ende();
process.exit(ok ? 0 : 1);
