// Langzeit-Simulation mit Sternenreisen: node werkzeuge/reise-sim.js [klicksProSek] [stunden] [regeln.json]
// Spielt wie ein Kind: kauft gierig, reist, wenn es nicht mehr weitergeht, und zählt alle Sticker-Werte mit.
const fs = require("fs");
const F = require("../js/formeln.js");
const { HELDEN, STERNENBAUM, WERKSTATT, FAEHIGKEITEN } = require("../js/daten.js");
const klicks = Number(process.argv[2] ?? 4), stundenMax = Number(process.argv[3] ?? 10);
if (process.argv[4]) {
  const d = JSON.parse(fs.readFileSync(process.argv[4], "utf8"));
  Object.assign(F.REGEL, d.regel || (d.helden ? {} : d));
  for (const [id, w] of Object.entries(d.helden || {})) Object.assign(HELDEN.find(h => h.id === id) || {}, w);
}
const R = F.REGEL;
const STILL = Number(process.env.STILL || 180);   // so viele Sekunden ohne neues Gebiet → Sternenreise

const AUFTRAEGE = Number(process.env.AUFTRAEGE ?? 12), AUFTRAG_ANTEIL = 0.015;   // erledigte Aufträge pro Stunde, Blüten-Anteil einer Reise
let auftragBlueten = 0;
let blueten = 0, gesamt = 0, rekord = 1, reisen = 0, t = 0;
const baum = {}; let B = F.baumWerte(baum, STERNENBAUM);
// Kind-Strategie: immer den günstigsten freien Knoten kaufen
function baumKaufen() {
  for (;;) {
    const frei = STERNENBAUM.filter(k => (baum[k.id] || 0) < k.max && (!k.vor || baum[k.vor] > 0)).map(k => ({ k, p: F.baumKosten(k, baum[k.id] || 0) })).sort((a, b) => a.p - b.p);
    if (!frei.length || frei[0].p > blueten) break;
    blueten -= frei[0].p; baum[frei[0].k.id] = (baum[frei[0].k.id] || 0) + 1;
  }
  B = F.baumWerte(baum, STERNENBAUM); F.setzeKostenMal(B.kosten);
}
const st = { nimmerbunt: 0, kills: 0, bosse: 0, gold: 0, ups: 0, maxStufe: 0, maxHelden: 0, klicks: 0 };
let stufen, ups, gold, zone, hoechste, kills, letzterFortschritt;
function neu() { stufen = HELDEN.map(() => 0); ups = new Set(); gold = 0; zone = 1; hoechste = 1; kills = 0; letzterFortschritt = t; }
neu();
function mult(i) { let m = 1; HELDEN[i].ups.forEach(([s, art, w], j) => { if (ups.has(i + "-" + j) && art === "held") m *= w; }); return m; }
function wert(art) { let m = art === "klick" || art === "gold" || art === "alle" ? 1 : 0; HELDEN.forEach((h, i) => h.ups.forEach(([s, a, w], j) => { if (ups.has(i + "-" + j) && a === art) m = art === "klick" || art === "gold" || art === "alle" ? m * w : m + w; })); return m; }
function stickerZahl() { return 0; }   // vorsichtig: Sticker-Bonus nicht mitgerechnet
// Begleiter (wie js/begleiter.js): Eier von Wächtern, Schlüpfen nach 60 Monstern, Pfotenhieb 1/s, +3 % je Tier
let tiere = 0, ei = null, ohneEi = 0, eier = 0, alleTiereZeit = 0;
function wächterBesiegt(z) {
  if (ei || tiere >= 12) return;
  ohneEi++;
  const ober = z % 10 === 0;
  if ((ober && !eier) || ohneEi >= 40 || Math.random() < (ober ? 0.04 : 0.02)) { ei = 60; ohneEi = 0; eier++; }
}
function monsterBesiegt(k) { if (ei === null) return; ei -= k; if (ei <= 0) { ei = null; tiere++; if (tiere === 12) alleTiereZeit = t; } }
// Sternbilder (wie js/sternbilder.js): eins pro Oberwächter-Rekord, Reihenfolge herz, stern, fisch, krone, pilz, katze, hase, schiff, eule, schmetterling, drache, mond
const SB_ARTEN = ["alle", "alle", "gold", "gold", "klick", "alle", "klick", "gold", "alle", "klick", "alle", "alle"], SB_WERT = { alle: 0.05, gold: 0.1, klick: 0.1 };
function sb(art) { const n = Math.min(12, Math.floor((rekord - 1) / 10)); let s = 1; for (let i = 0; i < n; i++) if (SB_ARTEN[i] === art) s += SB_WERT[art]; return s; }
// Wichtelwerkstatt (wie js/werkstatt.js): Zahnrad n ab 17·n^1,5 eigenen Klicks, Kind kauft immer den günstigsten Knoten.
// Wirkung in der Sim: Klopfwichtel = +n Klicks/s, Zauberwichtel ≥1 = Funkelhagel (10 Klicks/s, 30 s je Abklingzeit), ≥2 = Heldenmut (×2 für 30 s)
const ws = {}; let wsZeit = 0, wsAusgegeben = 0;
function wsKaufen() {
  const verdient = Math.floor(Math.pow(st.klicks / 17, 2 / 3) + 1e-9);
  for (;;) {
    const frei = WERKSTATT.filter(k => (ws[k.id] || 0) < k.kosten.length && (!k.vor || ws[k.vor] > 0)).sort((a, b) => a.kosten[ws[a.id] || 0] - b.kosten[ws[b.id] || 0]);
    if (!frei.length) { if (!wsZeit) wsZeit = t; break; }
    const k = frei[0], preis = k.kosten[ws[k.id] || 0];
    if (verdient - wsAusgegeben < preis) break;
    wsAusgegeben += preis; ws[k.id] = (ws[k.id] || 0) + 1;
  }
}
function wsKlicks() { const abkl = 600 * B.abklingen; return (ws.klick || 0) + (ws.zauber >= 1 ? 10 * (30 + B.dauer) / abkl : 0); }
function wsMut() { return ws.zauber >= 2 ? 1 + (30 + B.dauer) / (600 * B.abklingen) : 1; }
function faktor() { return B.alle * (1 + stickerZahl() * R.stickerBonus) * (1 + 0.03 * tiere) * sb("alle"); }
function dps() { let s = 0; HELDEN.forEach((h, i) => { if (!h.klick) s += F.heldSchaden(h, stufen[i]) * mult(i); }); return s * wert("alle") * faktor() * B.held; }
function klickSchaden() {
  const L = stufen[0];
  const basis = (R.klickBasis + R.klickProStufe * L * F.meilensteinFaktor(L)) * wert("klick") * faktor() * B.klick * sb("klick");
  const krit = Math.min(1, R.kritChance + wert("krit") + B.krit);
  return (basis + dps() * wert("klickDps")) * (1 + krit * (R.kritMal - 1));
}
function schaden() { return dps() * wsMut() + (Math.min(klicks, R.maxKlicksProSek) + (tiere ? 1 : 0) + wsKlicks()) * klickSchaden(); }
function kaufen() {
  for (let runde = 0; runde < 200; runde++) {
    const vorher = schaden(); let best = null;
    HELDEN.forEach((h, i) => {
      const k = F.heldKosten(h, stufen[i]);
      if (k <= gold) { stufen[i]++; const g = (schaden() - vorher) / k; stufen[i]--; if (!best || g > best.g) best = { g, tu: () => { gold -= k; stufen[i]++; } }; }
      h.ups.forEach(([s], j) => {
        const id = i + "-" + j; if (ups.has(id) || stufen[i] < s) return;
        const k2 = F.upgradePreis(h, s); if (k2 > gold) return;
        ups.add(id); const g = (schaden() - vorher) / k2; ups.delete(id);
        if (!best || g > best.g) best = { g, tu: () => { gold -= k2; ups.add(id); st.ups++; } };
      });
    });
    if (!best) break; best.tu();
  }
  st.maxStufe = Math.max(st.maxStufe, ...stufen); st.maxHelden = Math.max(st.maxHelden, stufen.filter(x => x).length);
}
function weiter(z) { zone = z; kills = 0; if (z > hoechste) { hoechste = z; letzterFortschritt = t; } rekord = Math.max(rekord, hoechste); }
const zeit = s => s < 3600 ? (s / 60).toFixed(0) + " min" : (s / 3600).toFixed(1) + " h";
const marken = [50, 100, 125, 150, 175, 200], gemeldet = new Set();
let naechsteStunde = 1;
function bericht(titel) {
  console.log(`${titel}: Rekord ${rekord}, Reisen ${reisen}, Blüten ges. ${gesamt}, Baum ${STERNENBAUM.map(k => baum[k.id] || 0).join("/")}, Monster ${Math.round(st.kills)}, Wächter ${st.bosse}, Gold ${st.gold.toExponential(1)}, ` +
    `Werkstatt ${WERKSTATT.map(k => ws[k.id] || 0).join("/")}${wsZeit ? " (voll nach " + zeit(wsZeit) + ")" : ""}, Ups ${st.ups}, max. Stufe ${st.maxStufe}, Helden ${st.maxHelden}, Begleiter ${tiere}${alleTiereZeit ? " (alle nach " + zeit(alleTiereZeit) + ")" : ""}, Nimmerbunt ${st.nimmerbunt}, Klicks ${Math.round(st.klicks)}, Schätze ~${Math.round(st.kills * (R.schatzChance + B.schatz))}, Glitzer ~${Math.round((st.kills - st.bosse) * R.glitzerChance)}`);
}
while (t < stundenMax * 3600) {
  const d = schaden();
  if (F.istBoss(zone)) {
    if (F.monsterLeben(zone) / d <= R.bossZeit + B.bossZeit) {
      const g = F.monsterGold(zone) * B.gold; gold += g; st.gold += g; st.bosse++; st.kills++; if (zone % 150 === 0) st.nimmerbunt++; wächterBesiegt(zone); monsterBesiegt(1);
      t += F.monsterLeben(zone) / d + 0.26; weiter(zone + 1); kaufen(); continue;
    }
    zone--;
  }
  const k = 1 / (F.monsterLeben(zone) / d + 0.26), g = k * F.monsterGold(zone) * (1 + (R.schatzChance + B.schatz) * (R.schatzGold - 1)) * wert("gold") * B.gold * sb("gold");
  kills += k; st.kills += k; monsterBesiegt(k); gold += g; st.gold += g; st.klicks += klicks;
  if (kills >= R.monsterProGebiet - B.monster) { const z2 = zone + 1; if (!F.istBoss(z2) || F.monsterLeben(z2) / schaden() <= R.bossZeit + B.bossZeit) weiter(z2); }
  t += 1; kaufen(); wsKaufen();
  // Pippas Aufträge: etwa AUFTRAEGE pro Stunde, gut ein Drittel davon bringt Sternblüten (Anteil wie in js/auftraege.js)
  if (rekord > R.staubAb && Math.floor(t / 3600 * AUFTRAEGE * 0.38) > auftragBlueten) {
    auftragBlueten++; const b = Math.max(1, Math.floor(F.sternenstaubFuer(rekord - 1) * B.ernte * AUFTRAG_ANTEIL)); blueten += b; gesamt += b; baumKaufen();
  }
  // Sternenreise, wenn es länger nicht weitergeht und sie sich lohnt
  const bekommt = Math.floor(F.sternenstaubFuer(hoechste - 1) * B.ernte);
  if (t - letzterFortschritt > STILL && bekommt > 0 && bekommt >= Math.max(1, gesamt * 0.25)) { blueten += bekommt; gesamt += bekommt; reisen++; baumKaufen(); neu(); }
  for (const m of marken) if (rekord >= m && !gemeldet.has(m)) { gemeldet.add(m); console.log(`Gebiet ${m} nach ${zeit(t)} (Reise ${reisen})`); }
  if (t >= naechsteStunde * 3600) { bericht(`nach ${naechsteStunde} h`); naechsteStunde++; }
}
