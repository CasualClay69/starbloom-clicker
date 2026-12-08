// Album-Screenshots mit Beispielstand: node werkzeuge/album-bild.mjs [de|en] → werkzeuge/bilder/album-*.png
import { starte, schlaf } from "./browser.mjs";
const { ev, fehler, bild, ende } = await starte({ sprache: process.argv[2] || "de" });
await ev(`Object.assign(S.stat, { kills: 1300, klicks: 2700, bosse: 12, schaetze: 6, gold: 250000, upsGekauft: 14, faehigGenutzt: 30, faehigArten: {hagel:1, mut:1}, spielzeit: 4000, reisen: 1 }); S.rekord = 64; S.blueten = 13; S.stufen = [80, 52, 40, 30, 20, 8]; S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); true`);
await schlaf(1500);
await ev(`ui.fensterZu(); album.oeffnen(); true`); await schlaf(600);
await bild("werkzeuge/bilder/album-1.png");
await ev(`document.querySelector(".fensterInhalt").scrollTop = 1400; true`); await schlaf(300);
await bild("werkzeuge/bilder/album-2.png");
console.log(await ev(`stickerAnzahl() + " Sticker, Faktor " + stickerFaktor().toFixed(2)`), fehler);
await ende(); process.exit(0);
