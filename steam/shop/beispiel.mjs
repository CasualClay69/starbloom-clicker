// Beispiel-Spielstand für Screenshots und GIFs (wird im Spiel per ev() ausgeführt)
// Ein Spielstand nach ein paar Stunden: viele Helden, Begleiter, Sticker, Sternenbaum, Monsterbuch
export const BEISPIEL = `(() => {
  S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true]));
  S.hoechste = 96; S.rekord = 96; S.gold = 4.2e15; S.blueten = 2400;
  S.stufen = S.stufen.map((x, i) => i < 9 ? Math.max(12, 48 - i * 4) : 0); REGEL.glitzerChance = 0; REGEL.schatzChance = -1;
  S.ups = S.ups || {}; HELDEN.forEach((h, i) => h.ups.forEach((u, j) => { if (S.stufen[i] >= u[0] && j < 3) { S.ups[i + "-" + j] = 1; } }));
  Object.assign(S.stat, { kills: 8200, klicks: 26000, bosse: 160, schaetze: 31, reisen: 4, gold: 6e15, bluetenGesamt: 2600, glitzer: 7, auftraege: 38, stufenGekauft: 1800, faehig: 140, upgrades: 40 });
  S.begleiter.tiere = { hummel: 1, igel: 1, lamm: 1, fledermaus: 1, krabbe: 1, frosch: 1 }; S.begleiter.aktiv = Object.keys(S.begleiter.tiere)[3];
  S.begleiter.ei = { li: 6, noch: 14 };
  STERNENBAUM.forEach((k, i) => { S.baum[k.id] = i < 9 ? Math.ceil(k.max * (i < 4 ? 1 : .5)) : 0; }); baumAuffrischen();
  S.stat.buch = {}; LANDSCHAFTEN.forEach((L, li) => { if (li > 9) return; for (let a = 0; a < L.monster.length; a++) if ((li * 7 + a) % 5) S.stat.buch[buchSchluessel(li, a)] = 3 + (a * 11 + li) % 40;
    S.stat.buch[buchSchluessel(li, "wache")] = 4; if (li < 8) S.stat.buch[buchSchluessel(li, "boss")] = 2; if (li % 3 === 0) S.stat.buch[buchSchluessel(li, 1) + "-g"] = 1; });
  album.pruefen(); S.stickerNeu = 0; document.querySelectorAll("#meldungen > *").forEach(m => m.remove());
  return true; })()`;
