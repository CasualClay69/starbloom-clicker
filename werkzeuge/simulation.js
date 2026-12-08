// Balancing-Simulation: node werkzeuge/simulation.js [klicksProSek] [schadensfaktor] [regeln.json]
// Spielt einen Durchlauf mit gierigem Einkauf und meldet, wann welche Gebiete erreicht werden.
const fs = require("fs");
const F = require("../js/formeln.js");
const { HELDEN } = require("../js/daten.js");
const klicks = Number(process.argv[2] ?? 4), staub = Number(process.argv[3] ?? 1);   // 2. Wert: Schadensfaktor (z. B. aus dem Sternenbaum)
if (process.argv[4]) {   // JSON aus dem Formel-Editor ({regel, helden}) oder nur Regelwerte
  const d = JSON.parse(fs.readFileSync(process.argv[4], "utf8"));
  Object.assign(F.REGEL, d.regel || (d.helden ? {} : d));
  for (const [id, w] of Object.entries(d.helden || {})) Object.assign(HELDEN.find(h => h.id === id) || {}, w);
}
const R = F.REGEL;

const stufen = HELDEN.map(() => 0), ups = new Set();
let gold = 0, zone = 1, hoechste = 1, kills = 0, t = 0;
function mult(i) { let m = 1; HELDEN[i].ups.forEach(([s, art, w], j) => { if (ups.has(i + "-" + j) && art === "held") m *= w; }); return m; }
function alle() { let m = staub; HELDEN.forEach((h, i) => h.ups.forEach(([s, art, w], j) => { if (ups.has(i + "-" + j) && art === "alle") m *= w; })); return m; }
function wert(art) { let m = art === "klick" || art === "gold" ? 1 : 0; HELDEN.forEach((h, i) => h.ups.forEach(([s, a, w], j) => { if (ups.has(i + "-" + j) && a === art) m = art === "klick" || art === "gold" ? m * w : m + w; })); return m; }
function dps() { let s = 0; HELDEN.forEach((h, i) => { if (!h.klick) s += F.heldSchaden(h, stufen[i]) * mult(i); }); return s * alle(); }
function klickSchaden() {
  const L = stufen[0];
  const basis = (R.klickBasis + R.klickProStufe * L * F.meilensteinFaktor(L)) * wert("klick") * (staub);
  const krit = Math.min(1, R.kritChance + wert("krit"));
  return (basis + dps() * wert("klickDps")) * (1 + krit * (R.kritMal - 1));
}
function schaden() { return dps() + Math.min(klicks, R.maxKlicksProSek) * klickSchaden(); }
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
        if (!best || g > best.g) best = { g, tu: () => { gold -= k2; ups.add(id); } };
      });
    });
    if (!best) break; best.tu();
  }
}
const marken = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 140, 160];
const zeit = s => s < 3600 ? (s / 60).toFixed(0) + " min" : (s / 3600).toFixed(1) + " h";
const stunden = [0.5, 1, 2, 4, 8, 24];
let mi = 0, si = 0;
while (t < 24 * 3600) {
  const dt = 1, d = schaden();
  if (F.istBoss(zone)) {
    if (F.monsterLeben(zone) / d <= R.bossZeit) { gold += F.monsterGold(zone); zone++; kills = 0; hoechste = Math.max(hoechste, zone); t += F.monsterLeben(zone - 1) / d; kaufen(); continue; }
    zone--; // zurück zum Farmen
  }
  const k = d * dt / F.monsterLeben(zone);
  kills += k; gold += k * F.monsterGold(zone) * (1 + R.schatzChance * (R.schatzGold - 1)) * wert("gold");
  if (kills >= R.monsterProGebiet && zone + 1 <= 9999) {
    const z2 = zone + 1;
    if (!F.istBoss(z2) || F.monsterLeben(z2) / schaden() <= R.bossZeit) { zone = z2; kills = 0; hoechste = Math.max(hoechste, zone); }
  }
  t += dt; kaufen();
  while (mi < marken.length && hoechste >= marken[mi]) { console.log(`Gebiet ${marken[mi]} nach ${zeit(t)}`); mi++; }
  while (si < stunden.length && t >= stunden[si] * 3600) { console.log(`  nach ${stunden[si]} h: Gebiet ${hoechste}, Sternblüten bei Reise: ${F.sternenstaubFuer(hoechste)}, Stufen ${stufen.filter(x => x).map(x => x).join("/")}`); si++; }
}
