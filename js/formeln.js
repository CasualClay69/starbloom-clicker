"use strict";
// =====================================================
//  STARBLOOM CLICKER – alle Spielformeln an einem Ort (eigenes Zahlenmodell).
//  Jede Zahl steht in REGEL und lässt sich im Formel-Editor (F8) ändern.
//  Läuft im Browser und in Node (Balancing-Simulation).
// =====================================================

// Beschreibung aller einstellbaren Werte: [Schlüssel, Standard, Gruppe, Text, Schrittweite, Text englisch]
const REGEL_LISTE = [
  // Monster
  ["lebenBasis",       10,    "Monster", "Lebenskraft in Gebiet 1", 1, "Health in zone 1"],
  ["lebenLinear",      1,     "Monster", "+ Lebenskraft pro Gebiet (linearer Anteil)", 1, "+ health per zone (linear part)"],
  ["wachstumFrueh",    1.08,  "Monster", "Wachstum der Lebenskraft pro Gebiet (früh)", 0.01, "Health growth per zone (early)"],
  ["wachstumGrenze",   100,   "Monster", "Ab diesem Gebiet gilt das späte Wachstum", 1, "Late growth starts at this zone"],
  ["wachstumSpaet",    1.04,  "Monster", "Wachstum der Lebenskraft pro Gebiet (spät)", 0.01, "Health growth per zone (late)"],
  ["monsterProGebiet", 8,     "Monster", "Monster pro Gebiet", 1, "Monsters per zone"],
  // Wächter (Boss)
  ["bossAlle",         5,     "Wächter", "Jedes n-te Gebiet hat einen Wächter", 1, "Every n-th zone has a guardian"],
  ["bossZeit",         25,    "Wächter", "Zeit für den Wächter (Sekunden)", 1, "Time for the guardian (seconds)"],
  ["bossLeben",        3,     "Wächter", "Wächter-Lebenskraft (× normal)", 0.5, "Guardian health (× normal)"],
  ["bossGold",         2,     "Wächter", "Wächter-Gold (× normal)", 0.5, "Guardian gold (× normal)"],
  // Gold
  ["goldTeiler",       15,    "Gold", "Gold-Drop = Lebenskraft ÷ diesen Wert", 0.5, "Gold drop = health ÷ this value"],
  ["goldProGebiet",    0,     "Gold", "+ Gold pro Gebiet (fester Anteil)", 1, "+ gold per zone (fixed part)"],
  ["goldFaktor",       1,     "Gold", "Gold-Drop insgesamt (×)", 0.1, "All gold drops (×)"],
  ["schatzChance",     0.015, "Gold", "Chance auf einen Schatzwichtel", 0.005, "Chance of a treasure sprite"],
  ["schatzGold",       8,     "Gold", "Schatzwichtel-Gold (× normal)", 1, "Treasure sprite gold (× normal)"],
  ["glitzerChance",    0.0033, "Gold", "Chance auf ein Glitzer-Monster", 0.001, "Chance of a glitter monster"],
  ["glitzerGold",      10,    "Gold", "Glitzer-Monster-Gold (× normal)", 1, "Glitter monster gold (× normal)"],
  // Helden
  ["klickKostenAnfang",   5,  "Helden", "Pippa bis zur Grenze: (dieser Wert + Stufe) × Wachstum^(Stufe − 1)", 1, "Pippa up to the limit: (this value + level) × growth^(level − 1)"],
  ["klickKostenGrenze",  15,  "Helden", "Pippa: Grenze (Stufe), danach fester Grundwert", 1, "Pippa: limit (level), then a fixed base"],
  ["klickKostenSpaet",   20,  "Helden", "Pippa nach der Grenze: dieser Wert × Wachstum^(Stufe − 1)", 1, "Pippa after the limit: this value × growth^(level − 1)"],
  ["klickKostenWachstum", 1.07, "Helden", "Pippa: Wachstum der Kosten pro Stufe", 0.005, "Pippa: cost growth per level"],
  ["kostenWachstum",   1.1,   "Helden", "Kosten pro Heldenstufe (× je Stufe)", 0.005, "Cost per hero level (× per level)"],
  ["kostenFaktor",     1,     "Helden", "Alle Heldenkosten (×)", 0.1, "All hero costs (×)"],
  ["schadenFaktor",    1,     "Helden", "Aller Heldenschaden (×)", 0.1, "All hero damage (×)"],
  ["meilenstein1Alle", 25,    "Helden", "Meilenstein A: alle n Stufen …", 1, "Milestone A: every n levels …"],
  ["meilenstein1Mal",  1.25,  "Helden", "… Schaden × diesen Wert", 0.05, "… damage × this value"],
  ["meilenstein2Alle", 100,   "Helden", "Meilenstein B: alle n Stufen …", 1, "Milestone B: every n levels …"],
  ["meilenstein2Mal",  1.25,  "Helden", "… zusätzlich Schaden × diesen Wert", 0.05, "… additionally damage × this value"],
  ["upgradeKosten",    10,    "Helden", "Verbesserung kostet × Heldenpreis auf ihrer Stufe", 1, "Upgrade costs × hero price at its level"],
  // Klicken
  ["klickBasis",       1,     "Klicken", "Grundschaden eines Klicks", 1, "Base click damage"],
  ["klickProStufe",    1,     "Klicken", "Klickschaden pro Stufe von Pippa", 0.5, "Click damage per Pippa level"],
  ["kritChance",       0,     "Klicken", "Grund-Chance auf kritischen Klick", 0.01, "Base critical click chance"],
  ["kritMal",          8,     "Klicken", "Kritischer Klick (× Schaden)", 1, "Critical click (× damage)"],
  ["maxKlicksProSek",  20,    "Klicken", "Höchstens so viele Klicks pro Sekunde zählen", 1, "Max clicks counted per second"],
  // Sternenreise (Neustart)
  ["staubAb",          60,    "Sternenreise", "Funkelstaub ab dem Gebiet danach", 1, "Starblooms from the zone after this"],
  ["staubExponent",    1.6,   "Sternenreise", "Funkelstaub = (Gebiet − Grenze) ^ Exponent …", 0.05, "Starblooms = (zone − limit) ^ exponent …"],
  ["staubTeiler",      20,     "Sternenreise", "… ÷ diesen Wert", 0.5, "… ÷ this value"],
  // Sonstiges
  ["stickerBonus",     0.01,  "Sonstiges", "Schaden pro Sticker im Album (+ Anteil)", 0.005, "Damage per album sticker (+ share)"],
  ["offlineMaxStd",    12,    "Sonstiges", "Offline-Fortschritt höchstens (Stunden)", 1, "Offline progress at most (hours)"],
  ["offlineAnteil",    1,     "Sonstiges", "Offline-Gold (Anteil)", 0.1, "Offline gold (share)"],
];
const REGEL_STANDARD = Object.fromEntries(REGEL_LISTE.map(r => [r[0], r[1]]));
const REGEL = { ...REGEL_STANDARD };

// Lebenskraft eines normalen Monsters im Gebiet z
function lebenskraft(z) {
  const g = REGEL.wachstumGrenze;
  const frueh = Math.min(z, g) - 1, spaet = Math.max(0, z - g);
  return Math.ceil(REGEL.lebenBasis * Math.pow(REGEL.wachstumFrueh, frueh) * Math.pow(REGEL.wachstumSpaet, spaet) + REGEL.lebenLinear * (z - 1));
}
function istBoss(z) { return REGEL.bossAlle > 0 && z % REGEL.bossAlle === 0; }
function monsterLeben(z) { return Math.ceil(lebenskraft(z) * (istBoss(z) ? REGEL.bossLeben : 1)); }
function goldNormal(z) { return Math.max(1, Math.ceil((lebenskraft(z) / REGEL.goldTeiler + REGEL.goldProGebiet * z) * REGEL.goldFaktor)); }
function monsterGold(z, schatz) {
  let g = (lebenskraft(z) / REGEL.goldTeiler + REGEL.goldProGebiet * z) * REGEL.goldFaktor;
  if (istBoss(z)) g *= REGEL.bossGold;
  if (schatz) g *= REGEL.schatzGold;
  return Math.max(1, Math.ceil(g));
}

// Pippa (Klick-Heldin) hat eine eigene Kostenformel. Stufe = die Stufe, die man kauft:
//   bis Stufe klickKostenGrenze: floor((klickKostenAnfang + Stufe) × klickKostenWachstum^(Stufe − 1))
//   danach:                      floor(klickKostenSpaet × klickKostenWachstum^(Stufe − 1))
function klickHeldinKosten(stufe) {
  const basis = stufe <= REGEL.klickKostenGrenze ? REGEL.klickKostenAnfang + stufe : REGEL.klickKostenSpaet;
  return Math.floor(basis * Math.pow(REGEL.klickKostenWachstum, stufe - 1) * REGEL.kostenFaktor * kostenMal);
}
// Heldenkosten: Stufe L → L+1
function heldKosten(held, L) {
  if (held.klick) return klickHeldinKosten(L + 1);
  return Math.ceil(held.kosten * REGEL.kostenFaktor * kostenMal * Math.pow(REGEL.kostenWachstum, L));
}
// Kosten für n Stufen ab Stufe L (geometrische Summe)
function heldKostenN(held, L, n) {
  if (held.klick) { let s = 0; for (let i = 0; i < n; i++) s += klickHeldinKosten(L + 1 + i); return s; }
  const r = REGEL.kostenWachstum, a = held.kosten * REGEL.kostenFaktor * kostenMal * Math.pow(r, L);
  if (r === 1) return Math.ceil(a * n);
  return Math.ceil(a * (Math.pow(r, n) - 1) / (r - 1));
}
// Wie viele Stufen kann man sich mit gold leisten?
function heldMaxKaufbar(held, L, gold) {
  if (held.klick) {
    let n = 0, summe = 0;
    while (n < 1e5) { const k = klickHeldinKosten(L + 1 + n); if (summe + k > gold) break; summe += k; n++; }
    return n;
  }
  const r = REGEL.kostenWachstum, a = held.kosten * REGEL.kostenFaktor * kostenMal * Math.pow(r, L);
  if (gold < a) return 0;
  let n = r === 1 ? Math.floor(gold / a) : Math.floor(Math.log(gold * (r - 1) / a + 1) / Math.log(r));
  while (n > 0 && heldKostenN(held, L, n) > gold) n--;
  return n;
}
// Nächste Stufe mit einem Meilenstein (A oder B) oberhalb von L
function naechsterMeilenstein(L) {
  const kandidaten = [REGEL.meilenstein1Alle, REGEL.meilenstein2Alle].filter(m => m > 0).map(m => (Math.floor(L / m) + 1) * m);
  return kandidaten.length ? Math.min(...kandidaten) : L + 1;
}
// Meilensteine
function meilensteinFaktor(L) {
  const a = REGEL.meilenstein1Alle > 0 ? Math.floor(L / REGEL.meilenstein1Alle) : 0;
  const b = REGEL.meilenstein2Alle > 0 ? Math.floor(L / REGEL.meilenstein2Alle) : 0;
  return Math.pow(REGEL.meilenstein1Mal, a) * Math.pow(REGEL.meilenstein2Mal, b);
}
// Grundschaden eines Helden auf Stufe L (ohne Verbesserungen und Funkelstaub)
function heldSchaden(held, L) { return held.schaden * L * meilensteinFaktor(L) * REGEL.schadenFaktor; }
function upgradePreis(held, stufe) { return Math.ceil(heldKosten(held, stufe) * REGEL.upgradeKosten); }
function sternenstaubFuer(hoechstesGebiet) {
  if (hoechstesGebiet <= REGEL.staubAb) return 0;
  return Math.floor(Math.pow(hoechstesGebiet - REGEL.staubAb, REGEL.staubExponent) / REGEL.staubTeiler) + 1;
}


// Sternenbaum: aus den gekauften Stufen (baum: id → Stufe) alle Wirkungen ausrechnen
const BAUM_MAL = ["alle", "held", "klick", "gold", "kosten", "abklingen", "ernte"];
function baumWerte(baum, liste) {
  const w = { alle: 1, held: 1, klick: 1, gold: 1, kosten: 1, abklingen: 1, ernte: 1, krit: 0, schatz: 0, bossZeit: 0, dauer: 0 };
  for (const k of liste) {
    const L = (baum && baum[k.id]) || 0; if (!L) continue;
    if (BAUM_MAL.includes(k.art)) w[k.art] *= k.rechnung === "mal" ? Math.pow(k.wert, L) : 1 + k.wert * L;
    else w[k.art] += k.wert * L;
  }
  return w;
}
function baumKosten(knoten, L) { return Math.ceil(knoten.basis * Math.pow(knoten.wachstum, L)); }
// Rabatt aus dem Sternenbaum (im Browser gesetzt, in der Simulation über setzeKostenMal)
let kostenMal = 1;
function setzeKostenMal(x) { kostenMal = x; }

if (typeof module === "object") module.exports = { baumWerte, baumKosten, setzeKostenMal, naechsterMeilenstein, goldNormal, REGEL, REGEL_LISTE, REGEL_STANDARD, lebenskraft, istBoss, monsterLeben, monsterGold, heldKosten, heldKostenN, heldMaxKaufbar, meilensteinFaktor, heldSchaden, upgradePreis, sternenstaubFuer };
