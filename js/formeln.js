"use strict";
// =====================================================
//  STARBLOOM CLICKER – alle Spielformeln an einem Ort
//
//  Hier wird gerechnet: Wie viel Leben hat ein Monster? Wie viel Gold gibt es?
//  Was kostet die nächste Heldenstufe? Wie viele Sternblüten bringt eine Sternenreise?
//
//  Alle Stellschrauben stehen in REGEL (z. B. REGEL.bossZeit = 25 Sekunden).
//  Man kann sie im Formel-Editor (Taste F8, nur mit ?dev) ausprobieren.
//
//  Diese Datei läuft im Browser UND in Node – die Balancing-Simulation (werkzeuge/reise-sim.js)
//  benutzt dieselben Formeln. Deshalb darf hier nichts von der Seite (document, $, ...) stehen.
//
//  Hinweis: "Funkelstaub" ist der alte Name für Sternblüten.
// =====================================================

// Alle einstellbaren Werte. Jede Zeile:
//   [Name, Standardwert, Gruppe im Editor, Erklärung, Schrittweite im Editor, Erklärung englisch]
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
// Die Standardwerte als Objekt { lebenBasis: 10, ... } und eine veränderbare Kopie davon
const REGEL_STANDARD = Object.fromEntries(REGEL_LISTE.map(zeile => [zeile[0], zeile[1]]));
const REGEL = { ...REGEL_STANDARD };


// =====================================================
//  Monster
// =====================================================

// Lebenskraft eines normalen Monsters im Gebiet z.
// Sie wächst jedes Gebiet um einen festen Faktor (früh 8 %, ab Gebiet 100 nur noch 4 %)
// plus ein kleines bisschen fest dazu.
function lebenskraft(z) {
  const grenze = REGEL.wachstumGrenze;
  const fruehGebiete = Math.min(z, grenze) - 1;    // Gebiete mit frühem Wachstum
  const spaetGebiete = Math.max(0, z - grenze);    // Gebiete mit spätem Wachstum
  const wachstum = Math.pow(REGEL.wachstumFrueh, fruehGebiete) * Math.pow(REGEL.wachstumSpaet, spaetGebiete);
  return Math.ceil(REGEL.lebenBasis * wachstum + REGEL.lebenLinear * (z - 1));
}

// Hat Gebiet z einen Wächter? (jedes 5. Gebiet)
function istBoss(z) {
  return REGEL.bossAlle > 0 && z % REGEL.bossAlle === 0;
}

// Lebenskraft mit Wächter-Aufschlag
function monsterLeben(z) {
  const mal = istBoss(z) ? REGEL.bossLeben : 1;
  return Math.ceil(lebenskraft(z) * mal);
}

// Gold eines normalen Monsters (ohne Wächter- oder Schatz-Aufschlag)
function goldNormal(z) {
  const gold = (lebenskraft(z) / REGEL.goldTeiler + REGEL.goldProGebiet * z) * REGEL.goldFaktor;
  return Math.max(1, Math.ceil(gold));
}

// Gold eines Monsters – Wächter und Schatzwichtel geben mehr
function monsterGold(z, schatz) {
  let gold = (lebenskraft(z) / REGEL.goldTeiler + REGEL.goldProGebiet * z) * REGEL.goldFaktor;
  if (istBoss(z)) gold *= REGEL.bossGold;
  if (schatz) gold *= REGEL.schatzGold;
  return Math.max(1, Math.ceil(gold));
}


// =====================================================
//  Heldenkosten
// =====================================================

// Pippa (die Klick-Heldin) hat eine eigene Kostenformel. "stufe" ist die Stufe, die man kauft.
//   bis Stufe klickKostenGrenze: (klickKostenAnfang + Stufe) × Wachstum^(Stufe − 1)
//   danach:                      klickKostenSpaet × Wachstum^(Stufe − 1)
function klickHeldinKosten(stufe) {
  const basis = stufe <= REGEL.klickKostenGrenze ? REGEL.klickKostenAnfang + stufe : REGEL.klickKostenSpaet;
  return Math.floor(basis * Math.pow(REGEL.klickKostenWachstum, stufe - 1) * REGEL.kostenFaktor * kostenMal);
}

// Preis der ersten Stufe ab Stufe L für die anderen Helden (jede Stufe wird ×1,1 teurer)
function grundpreis(held, L) {
  return held.kosten * REGEL.kostenFaktor * kostenMal * Math.pow(REGEL.kostenWachstum, L);
}

// Was kostet eine Stufe: von Stufe L auf L + 1?
function heldKosten(held, L) {
  if (held.klick) return klickHeldinKosten(L + 1);
  return Math.ceil(grundpreis(held, L));
}

// Was kosten n Stufen auf einmal, ab Stufe L?
function heldKostenN(held, L, n) {
  if (held.klick) {
    // Pippa: einfach alle Stufen zusammenzählen
    let summe = 0;
    for (let i = 0; i < n; i++) summe += klickHeldinKosten(L + 1 + i);
    return summe;
  }
  // Andere Helden: Summenformel (geometrische Reihe) – viel schneller als zusammenzählen
  //   a + a·r + a·r² + ... + a·r^(n−1) = a × (r^n − 1) / (r − 1)
  const r = REGEL.kostenWachstum;
  const a = grundpreis(held, L);
  if (r === 1) return Math.ceil(a * n);
  return Math.ceil(a * (Math.pow(r, n) - 1) / (r - 1));
}

// Wie viele Stufen kann man sich mit "gold" leisten?
function heldMaxKaufbar(held, L, gold) {
  if (held.klick) {
    // Pippa: Stufe für Stufe dazunehmen, bis das Gold nicht mehr reicht
    let anzahl = 0, summe = 0;
    while (anzahl < 1e5) {
      const preis = klickHeldinKosten(L + 1 + anzahl);
      if (summe + preis > gold) break;
      summe += preis;
      anzahl++;
    }
    return anzahl;
  }
  // Andere Helden: die Summenformel umgedreht (mit Logarithmus) ergibt die Anzahl direkt
  const r = REGEL.kostenWachstum;
  const a = grundpreis(held, L);
  if (gold < a) return 0;
  let anzahl = r === 1
    ? Math.floor(gold / a)
    : Math.floor(Math.log(gold * (r - 1) / a + 1) / Math.log(r));
  // Wegen Rundung sicherheitshalber nachprüfen
  while (anzahl > 0 && heldKostenN(held, L, anzahl) > gold) anzahl--;
  return anzahl;
}

// Was kostet eine Verbesserung (runder Knopf), die ab Heldenstufe "stufe" freigeschaltet wird?
function upgradePreis(held, stufe) {
  return Math.ceil(heldKosten(held, stufe) * REGEL.upgradeKosten);
}


// =====================================================
//  Heldenschaden und Meilensteine
// =====================================================
//  Meilenstein A: alle 25 Stufen macht ein Held ×1,25 Schaden.
//  Meilenstein B: alle 100 Stufen noch einmal ×1,25 obendrauf.

// Die nächste Stufe über L, bei der ein Meilenstein kommt (für den "Next"-Knopf)
function naechsterMeilenstein(L) {
  const abstaende = [REGEL.meilenstein1Alle, REGEL.meilenstein2Alle].filter(m => m > 0);
  if (!abstaende.length) return L + 1;
  const naechste = abstaende.map(m => (Math.floor(L / m) + 1) * m);
  return Math.min(...naechste);
}

// Schaden-Faktor aus allen Meilensteinen bis Stufe L
function meilensteinFaktor(L) {
  const anzahlA = REGEL.meilenstein1Alle > 0 ? Math.floor(L / REGEL.meilenstein1Alle) : 0;
  const anzahlB = REGEL.meilenstein2Alle > 0 ? Math.floor(L / REGEL.meilenstein2Alle) : 0;
  return Math.pow(REGEL.meilenstein1Mal, anzahlA) * Math.pow(REGEL.meilenstein2Mal, anzahlB);
}

// Grundschaden eines Helden auf Stufe L (ohne Verbesserungen, Sticker, Sternenbaum, ...)
function heldSchaden(held, L) {
  return held.schaden * L * meilensteinFaktor(L) * REGEL.schadenFaktor;
}


// =====================================================
//  Sternenreise und Sternenbaum
// =====================================================

// Wie viele Sternblüten bringt eine Sternenreise, wenn man bis "hoechstesGebiet" gekommen ist?
// Erst ab Gebiet 61; danach wächst es immer schneller (Hochzahl 1,6).
function sternenstaubFuer(hoechstesGebiet) {
  if (hoechstesGebiet <= REGEL.staubAb) return 0;
  return Math.floor(Math.pow(hoechstesGebiet - REGEL.staubAb, REGEL.staubExponent) / REGEL.staubTeiler) + 1;
}

// Diese Arten von Sternenbaum-Knoten werden malgenommen, alle anderen zusammengezählt
const BAUM_MAL = ["alle", "held", "klick", "gold", "kosten", "abklingen", "ernte"];

// Aus den gelernten Stufen (baum = { herz: 3, ... }) alle Wirkungen des Sternenbaums ausrechnen.
// Ergebnis z. B. { gold: 1.3, krit: 0.05, ... } – 1 bzw. 0 heißt "keine Wirkung".
function baumWerte(baum, liste) {
  const werte = { alle: 1, held: 1, klick: 1, gold: 1, kosten: 1, abklingen: 1, ernte: 1, krit: 0, schatz: 0, bossZeit: 0, dauer: 0, monster: 0 };
  for (const knoten of liste) {
    const stufe = (baum && baum[knoten.id]) || 0;
    if (!stufe) continue;
    if (BAUM_MAL.includes(knoten.art)) {
      // "mal": z. B. 0,97 pro Stufe → 0,97^Stufe. Sonst: 1 + 10 % × Stufe
      werte[knoten.art] *= knoten.rechnung === "mal" ? Math.pow(knoten.wert, stufe) : 1 + knoten.wert * stufe;
    } else {
      werte[knoten.art] += knoten.wert * stufe;
    }
  }
  return werte;
}

// Was kostet Stufe L → L + 1 eines Sternenbaum-Knotens?
function baumKosten(knoten, L) {
  return Math.ceil(knoten.basis * Math.pow(knoten.wachstum, L));
}

// Rabatt auf Heldenkosten aus dem Sternenbaum.
// Im Browser setzt spiel.js ihn, in der Simulation setzeKostenMal().
let kostenMal = 1;
function setzeKostenMal(x) { kostenMal = x; }


// Für Node (Simulation): diese Funktionen bereitstellen
if (typeof module === "object") module.exports = { baumWerte, baumKosten, setzeKostenMal, naechsterMeilenstein, goldNormal, REGEL, REGEL_LISTE, REGEL_STANDARD, lebenskraft, istBoss, monsterLeben, monsterGold, heldKosten, heldKostenN, heldMaxKaufbar, meilensteinFaktor, heldSchaden, upgradePreis, sternenstaubFuer };
