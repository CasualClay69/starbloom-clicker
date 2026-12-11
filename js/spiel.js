"use strict";
// =====================================================
//  STARBLOOM CLICKER – Spielstand und Spiellogik
//
//  Hier passiert das eigentliche Spiel:
//    - der Spielstand S (alles, was gespeichert wird) und das aktuelle Monster M
//    - Schaden ausrechnen (Helden, Klicks, Verbesserungen, Sticker, Begleiter, Sternenbaum)
//    - Monster erscheinen lassen, besiegen, Gold bekommen, Gebiete freischalten
//    - Helden und Verbesserungen kaufen, Fähigkeiten benutzen
//    - Sternenreise (Neustart mit Sternblüten)
//    - der Spieltakt (20× pro Sekunde), Speichern, Laden, Offline-Fortschritt
//
//  Die reinen Formeln (Monsterleben, Preise, ...) stehen in formeln.js,
//  die Anzeige steht in ui.js.
// =====================================================
const SPEICHER = "starbloom-spielstand";   // unter diesem Namen liegt der Spielstand im Browser


// =====================================================
//  1. Der Spielstand
// =====================================================
//  Ein neuer Spielstand. Bei einer Sternenreise wird "alt" mitgegeben:
//  dann bleibt alles Dauerhafte erhalten (Sternblüten, Baum, Begleiter, Sticker, ...),
//  und nur Gold, Gebiete und Helden fangen von vorne an.
function neuerStand(alt) {
  const bleibt = (name, sonst) => alt ? alt[name] : sonst;
  return {
    version: 2,
    gold: 0,
    blueten: bleibt("blueten", 0),            // Sternblüten, werden im Sternenbaum ausgegeben
    baum: bleibt("baum", {}),                 // Sternenbaum: id → Stufe
    begleiter: bleibt("begleiter", { tiere: {}, aktiv: null, ei: null, ohneEi: 0 }),
    zone: 1,                                  // Gebiet, in dem man gerade kämpft
    hoechste: 1,                              // höchstes freie Gebiet in diesem Durchlauf
    kills: 0,                                 // besiegte Monster im höchsten Gebiet (8 → nächstes Gebiet)
    rekord: bleibt("rekord", 1),              // höchstes Gebiet überhaupt
    vorwaerts: true,                          // nach dem Freischalten automatisch ins nächste Gebiet?
    stufen: HELDEN.map(() => 0),              // Stufe jedes Helden
    ups: {},                                  // gekaufte Verbesserungen: "Held-Nr" → true
    faehig: bleibt("faehig", {}),             // Fähigkeiten: id → { aktivBis, bereitAb } (Zeit in ms)
    kaufMenge: bleibt("kaufMenge", 1),        // ×1, ×10, ×25, "next" oder "max"
    name: bleibt("name", ""),                 // Name für die Urkunde
    kleider: bleibt("kleider", null),         // Pippas Kleiderschrank
    auftraege: bleibt("auftraege", null),     // Pippas Aufträge
    ton: bleibt("ton", true),                 // Töne an/aus
    einf: bleibt("einf", {}),                 // erledigte Schritte der Einführung
    einfBasis: bleibt("einfBasis", {}),       // Zählerstände beim Neustart der Einführung
    sternbilder: bleibt("sternbilder", {}),   // Sternbilder: id → Zeitpunkt (bleiben für immer)
    werkstatt: bleibt("werkstatt", {}),       // Wichtelwerkstatt: id → Stufe (werkstatt.js)
    werkstattAus: bleibt("werkstattAus", {}), // Wichtel, die gerade Pause machen
    sticker: bleibt("sticker", {}),           // Sticker-Album: id → Zeitpunkt
    stickerNeu: bleibt("stickerNeu", 0),      // noch nicht angeschaute neue Sticker
    stat: bleibt("stat", { klicks: 0, kills: 0, gold: 0, reisen: 0, bosse: 0, schaetze: 0, start: Date.now() }),   // Statistik (zählt immer weiter)
    zeit: Date.now(),                         // wann zuletzt gespeichert wurde (für Offline-Fortschritt)
  };
}

let S = neuerStand();   // der Spielstand
let M = null;           // das Monster, gegen das man gerade kämpft


// =====================================================
//  2. Schaden und Boni ausrechnen
// =====================================================

// Hat man Verbesserung Nr. upNr von Held Nr. heldNr gekauft?
function upAktiv(heldNr, upNr) {
  return !!S.ups[heldNr + "-" + upNr];
}

// Alle gekauften Verbesserungen einer Art zusammen.
// Bei "klick", "gold", "alle" wird malgenommen (Start 1), bei den anderen zusammengezählt (Start 0).
function upSumme(art) {
  const malnehmen = art === "klick" || art === "gold" || art === "alle";
  let wert = malnehmen ? 1 : 0;
  HELDEN.forEach((held, heldNr) => {
    held.ups.forEach(([, upArt, x], upNr) => {
      if (upArt === art && upAktiv(heldNr, upNr)) wert = malnehmen ? wert * x : wert + x;
    });
  });
  return wert;
}

// Verbesserungen, die nur diesen einen Helden stärker machen
function heldFaktor(heldNr) {
  let faktor = 1;
  HELDEN[heldNr].ups.forEach(([, art, x], upNr) => {
    if (art === "held" && upAktiv(heldNr, upNr)) faktor *= x;
  });
  return faktor;
}

// ----- Sternenbaum -----
// BAUM enthält alle Wirkungen des Sternenbaums (z. B. BAUM.gold = 1.3).
// Wenn sich der Baum ändert, mit baumAuffrischen() neu rechnen.
let BAUM = baumWerte({}, STERNENBAUM);
function baumAuffrischen() {
  BAUM = baumWerte(S.baum, STERNENBAUM);
  setzeKostenMal(BAUM.kosten);   // Rabatt auf Heldenpreise
}
// Wie viele Monster man in einem Gebiet besiegen muss (8, mit Siebenmeilenstiefeln weniger, mindestens 1)
function gebietsMonster() {
  return Math.max(1, REGEL.monsterProGebiet - BAUM.monster);
}
function baumStufe(id) {
  return (S.baum && S.baum[id]) || 0;
}
// Darf man den Knoten lernen? (Der Knoten davor braucht mindestens Stufe 1.)
function baumOffen(knoten) {
  return !knoten.vor || baumStufe(knoten.vor) > 0;
}
// Preis der nächsten Stufe
function baumPreis(knoten) {
  return baumKosten(knoten, baumStufe(knoten.id));
}
// Eine Stufe lernen. Gibt false zurück, wenn es nicht geht.
function baumKaufen(id) {
  const knoten = STERNENBAUM.find(k => k.id === id);
  if (!knoten || !baumOffen(knoten) || baumStufe(id) >= knoten.max || S.blueten < baumPreis(knoten)) return false;
  S.blueten -= baumPreis(knoten);
  S.baum[id] = baumStufe(id) + 1;
  S.stat.baumGekauft = (S.stat.baumGekauft || 0) + 1;
  baumAuffrischen();
  speichern();
  return true;
}

// ----- Zeiten -----
// Sekunden gegen einen Wächter (Grundzeit + Sternenbaum + Wolkenkätzchen)
function bossZeit() {
  return REGEL.bossZeit + BAUM.bossZeit + begleiterBonus("bossZeit");
}
// Wie lange eine Fähigkeit wirkt (Sekunden)
function faehigDauer(faehigkeit) {
  return faehigkeit.dauer ? faehigkeit.dauer + BAUM.dauer : 0;
}
// Wie lange man auf eine Fähigkeit warten muss (Sekunden)
function faehigAbklingen(faehigkeit) {
  return Math.round(faehigkeit.abklingen * BAUM.abklingen * (1 - begleiterBonus("abklingen")));
}
// Wirkt die Fähigkeit gerade?
function faehigAktiv(id) {
  const stand = S.faehig[id];
  return stand && stand.aktivBis > Date.now();
}

// ----- Schaden -----
// Faktor, der für ALLE Helden gilt (Verbesserungen, Baum, Sticker, Begleiter, Sternbilder, Fähigkeit "Mut")
function alleFaktor() {
  return upSumme("alle") * BAUM.alle * stickerFaktor() * begleiterSammelFaktor() * (1 + begleiterBonus("alle")) * sternbildBonus("alle") * (faehigAktiv("mut") ? 2 : 1);
}

// Schaden pro Sekunde eines Helden (Pippa macht keinen, sie macht Klickschaden)
function heldDps(heldNr) {
  const held = HELDEN[heldNr];
  if (held.klick) return 0;
  return heldSchaden(held, S.stufen[heldNr]) * heldFaktor(heldNr) * BAUM.held * (1 + begleiterBonus("held")) * alleFaktor();
}

// Schaden pro Sekunde aller Helden zusammen
function gesamtDps() {
  let summe = 0;
  for (let nr = 0; nr < HELDEN.length; nr++) summe += heldDps(nr);
  return summe;
}

// Schaden eines Klicks: Pippas Stufe mal alle Klick-Boni, dazu ein Anteil vom Heldenschaden ("klickDps")
function klickSchaden() {
  const L = S.stufen[0];
  const grund = REGEL.klickBasis + REGEL.klickProStufe * L * meilensteinFaktor(L);
  const boni = upSumme("klick") * BAUM.klick * (1 + begleiterBonus("klick")) * BAUM.alle * stickerFaktor() * begleiterSammelFaktor() * sternbildBonus("klick") * sternbildBonus("alle");
  return grund * boni + gesamtDps() * upSumme("klickDps");
}

// Chance auf einen kritischen Klick (0 bis 1). Fähigkeit "Glück" gibt +50 %.
function kritChance() {
  const chance = REGEL.kritChance + upSumme("krit") + BAUM.krit + begleiterBonus("krit") + (faehigAktiv("glueck") ? 0.5 : 0);
  return Math.min(1, chance);
}

// Gold-Faktor (Verbesserungen, Baum, Hummelchen, Fähigkeit "Goldregen")
function goldFaktor() {
  return upSumme("gold") * BAUM.gold * (1 + begleiterBonus("gold")) * sternbildBonus("gold") * (faehigAktiv("gold") ? 2 : 1);
}


// =====================================================
//  3. Monster
// =====================================================

// In welcher Landschaft liegt Gebiet z? (0 = erste, 10 Gebiete pro Landschaft)
function landschaftVon(z) {
  return Math.floor((z - 1) / 10);
}

// Jedes 10. Gebiet hat einen Oberwächter (statt eines normalen Wächters)
function istOberwaechter(z) {
  return istBoss(z) && z % (REGEL.bossAlle * 2) === 0;
}

// Startwert für die Zeichnung: jede Monsterart sieht immer gleich aus (so erkennt man sie im Sammelbuch wieder).
// art: Zahl = Monsterart der Landschaft, "wache" = Wächter, "boss" = Oberwächter
function artBild(li, art) {
  let extra;
  if (typeof art === "number") extra = art * 11 + 5;
  else if (art === "boss") extra = 29;
  else extra = 31;
  return li * 37 + extra;
}

// Schlüssel fürs Sammelbuch, z. B. "3-wache"
function buchSchluessel(li, art) {
  return li + "-" + art;
}

// Ein neues Monster im aktuellen Gebiet erscheinen lassen
function neuesMonster() {
  const z = S.zone;
  const boss = istBoss(z);
  const ober = boss && istOberwaechter(z);
  const li = landschaftVon(z) % LANDSCHAFTEN.length;   // nach der letzten Landschaft geht es von vorne los
  const land = LANDSCHAFTEN[li];

  // Seltene Sorten (nie bei Wächtern): Schatzwichtel (viel Gold) und Glitzer-Monster (funkelnde Variante)
  const schatz = !boss && Math.random() < REGEL.schatzChance + BAUM.schatz + begleiterBonus("schatz");
  const art = ober ? "boss" : boss ? "wache" : Math.floor(Math.random() * land.monster.length);
  const glitzer = !boss && !schatz && Math.random() < REGEL.glitzerChance;

  // Name
  let name;
  if (schatz) name = T("Schatzwichtel", "Treasure Sprite");
  else if (art === "boss") name = N({ de: land.boss[0], en: land.boss[1] });
  else if (art === "wache") name = N({ de: land.wache[0], en: land.wache[1] });
  else name = N({ de: land.monster[art][0], en: land.monster[art][1] });
  if (glitzer) name = T(`Glitzer-${name}`, E`Glitter ${name}`);

  // Der Schatzwichtel sieht jedes Mal anders aus
  const bild = schatz ? Math.floor(Math.random() * 1e9) : artBild(li, art);
  const leben = monsterLeben(z);

  M = {
    z, boss, ober, schatz, glitzer, li, art, bild, name,
    leben, max: leben,
    bossEnde: boss ? Date.now() + bossZeit() * 1000 : 0,   // bis wann man den Wächter besiegen muss
    tot: false,
  };
  ui.monsterNeu();
}

// Dem Monster Schaden machen. quelle: "klick", "dps", "stern" oder "pfote"
function schaden(menge, quelle) {
  if (!M || M.tot) return;
  M.leben -= menge;
  if (M.leben <= 0) besiegt();
}

// Das Monster ist besiegt
function besiegt() {
  M.tot = true;

  // Gold (Wächter mit Pinguin +50 %, Glitzer-Monster ×10)
  const gold = monsterGold(M.z, M.schatz) * goldFaktor() * (M.boss ? 1 + begleiterBonus("waechterGold") : 1) * (M.glitzer ? REGEL.glitzerGold : 1);
  S.gold += gold;
  S.stat.gold += gold;

  // Statistik
  S.stat.kills++;
  if (M.boss) S.stat.bosse++;
  if (M.schatz) S.stat.schaetze++;

  // Sammelbuch
  const schluessel = M.schatz ? "schatz" : buchSchluessel(M.li, M.art);
  S.stat.buch = S.stat.buch || {};
  S.stat.buch[schluessel] = (S.stat.buch[schluessel] || 0) + 1;
  if (M.glitzer) {
    S.stat.glitzer = (S.stat.glitzer || 0) + 1;
    S.stat.buch[schluessel + "-g"] = (S.stat.buch[schluessel + "-g"] || 0) + 1;
  }

  ui.monsterBesiegt(gold);
  begleiter.besiegt(M);

  // Nimmerbunt, der Endgegner (Gebiet 150, 300, ...): beim ersten Mal kommt der Abspann
  if (M.ober && LANDSCHAFTEN[M.li].finale) {
    S.stat.nimmerbunt = (S.stat.nimmerbunt || 0) + 1;
    if (!S.stat.ende) {
      S.stat.ende = { zeit: S.stat.spielzeit || 0, datum: Date.now() };
      speichern();
      setTimeout(() => ende.abspann(), 900);
    }
  }

  // Im höchsten Gebiet zählen die Monster: nach 8 (oder einem Wächter) geht das nächste Gebiet auf
  if (S.zone === S.hoechste) {
    S.kills = M.boss ? gebietsMonster() : S.kills + 1;
    if (S.kills >= gebietsMonster()) {
      S.hoechste++;
      S.rekord = Math.max(S.rekord, S.hoechste);
      S.stat.gebieteFrei = (S.stat.gebieteFrei || 0) + 1;
      ui.gebietFrei();
    }
  }

  // Kurz warten (Besiegt-Animation), dann weiter: ins nächste Gebiet oder ein neues Monster
  const diesesMonster = M;
  setTimeout(() => {
    if (M !== diesesMonster) return;   // inzwischen hat man ein anderes Gebiet gewählt
    if (S.vorwaerts && S.zone < S.hoechste) wechsleZone(S.zone + 1);
    else neuesMonster();
  }, 260);
}

// Die Zeit gegen den Wächter ist abgelaufen: ein Gebiet zurück, nicht mehr automatisch vorwärts
let wegVerlorenAb = 0;   // Spielzeit der letzten Niederlage (für den Wegweiser-Wichtel), 0 = keine
function bossVerloren() {
  ui.meldung(T("Zu langsam! Der Wächter ist noch zu stark.", "Too slow! The guardian is still too strong."), "schlecht");
  S.vorwaerts = false;
  wegVerlorenAb = S.stat.spielzeit || 1;
  wechsleZone(Math.max(1, S.zone - 1));
}

// In ein anderes (schon freies) Gebiet wechseln
function wechsleZone(z) {
  if (z < 1 || z > S.hoechste) return;
  const andereLandschaft = landschaftVon(z) !== landschaftVon(S.zone);
  S.zone = z;
  S.kills = z < S.hoechste ? gebietsMonster() : 0;   // alte Gebiete gelten als geschafft
  if (andereLandschaft) ui.landschaft();
  neuesMonster();
  ui.zonen();
}


// =====================================================
//  4. Klicken
// =====================================================
let klickZeiten = [];   // Zeitpunkte der Klicks in der letzten Sekunde

// Ein Klick aufs Monster (x, y = wo die Schadenszahl erscheint).
// auto = true: Klick von einer Fähigkeit oder vom Auto-Klicker (zählt nicht und hat kein Limit)
function klick(x, y, auto) {
  if (!M || M.tot) return;
  const jetzt = performance.now();

  if (!auto) {
    // Höchstens 20 Klicks pro Sekunde zählen (gegen Klick-Programme)
    klickZeiten = klickZeiten.filter(zeit => jetzt - zeit < 1000);
    if (klickZeiten.length >= REGEL.maxKlicksProSek) return;
    klickZeiten.push(jetzt);
    S.stat.klicks++;
  }

  const krit = Math.random() < kritChance();
  const schadenWert = klickSchaden() * (krit ? REGEL.kritMal : 1);
  ui.trefferZahl(schadenWert, krit, x, y);
  schaden(schadenWert, "klick");
}


// =====================================================
//  5. Helden und Verbesserungen kaufen
// =====================================================

// Nächstes Ziel für den "Next"-Knopf: die nächste Stufe mit Meilenstein, Verbesserung oder Fähigkeit
function naechstesZiel(heldNr) {
  const L = S.stufen[heldNr];
  const ziele = [
    naechsterMeilenstein(L),
    ...HELDEN[heldNr].ups.map(up => up[0]),
    ...FAEHIGKEITEN.filter(f => f.held === heldNr).map(f => f.stufe),
  ].filter(stufe => stufe > L);
  return Math.min(...ziele);
}

// Wie viele Stufen ein Klick auf "Kaufen" kauft (je nach ×1 / ×10 / ×25 / Next / Max)
function kaufAnzahl(heldNr) {
  const held = HELDEN[heldNr];
  const L = S.stufen[heldNr];
  if (S.kaufMenge === "max") return Math.max(1, heldMaxKaufbar(held, L, S.gold));
  if (S.kaufMenge === "next") return naechstesZiel(heldNr) - L;
  return S.kaufMenge;
}

function heldKaufen(heldNr) {
  const held = HELDEN[heldNr];
  const anzahl = kaufAnzahl(heldNr);
  const preis = heldKostenN(held, S.stufen[heldNr], anzahl);
  if (preis > S.gold) return false;

  S.gold -= preis;
  S.stufen[heldNr] += anzahl;
  S.stat.stufenGekauft = (S.stat.stufenGekauft || 0) + anzahl;
  ton.kauf();
  ui.held(heldNr);
  ui.faehigkeiten();
  return true;
}

function upKaufen(heldNr, upNr) {
  const held = HELDEN[heldNr];
  const [abStufe] = held.ups[upNr];
  const preis = upgradePreis(held, abStufe);
  if (upAktiv(heldNr, upNr) || S.stufen[heldNr] < abStufe || preis > S.gold) return false;

  S.gold -= preis;
  S.ups[heldNr + "-" + upNr] = true;
  S.stat.upsGekauft = (S.stat.upsGekauft || 0) + 1;
  ton.kauf();
  ui.alleHelden();
  return true;
}

// Beschreibung einer Verbesserung, z. B. "Rostbart: Schaden +25 %"
function upText(heldNr, upNr) {
  const [, art, w] = HELDEN[heldNr].ups[upNr];
  const vorname = N(HELDEN[heldNr]).split(" ")[0];
  const prozent = Math.round((w - 1) * 100);   // 1.25 → 25
  switch (art) {
    case "held": return T(`${vorname}: Schaden +${prozent} %`, E`${vorname}: damage +${prozent}%`);
    case "alle": return T(`Alle Helden: Schaden +${prozent} %`, E`All heroes: damage +${prozent}%`);
    case "klick": return T(`Klickschaden +${prozent} %`, E`Click damage +${prozent}%`);
    case "klickDps": return T(`Klicks: +${w * 100} % des Heldenschadens`, E`Clicks: +${w * 100}% of hero damage`);
    case "krit": return T(`+${Math.round(w * 100)} % Chance auf kritische Klicks`, E`+${Math.round(w * 100)}% critical click chance`);
    case "gold": return T(`Gold +${prozent} %`, E`Gold +${prozent}%`);
  }
}


// =====================================================
//  6. Fähigkeiten
// =====================================================

// Hat der Held die Stufe für diese Fähigkeit schon?
function faehigFrei(faehigkeit) {
  return S.stufen[faehigkeit.held] >= faehigkeit.stufe;
}

function faehigNutzen(id) {
  const faehigkeit = FAEHIGKEITEN.find(f => f.id === id);
  const jetzt = Date.now();
  const stand = S.faehig[id] || {};
  if (!faehigFrei(faehigkeit) || (stand.bereitAb && stand.bereitAb > jetzt)) return;   // noch nicht frei oder lädt noch

  S.stat.faehigGenutzt = (S.stat.faehigGenutzt || 0) + 1;
  S.stat.faehigArten = Object.assign(S.stat.faehigArten || {}, { [id]: true });
  S.faehig[id] = {
    aktivBis: jetzt + faehigDauer(faehigkeit) * 1000,
    bereitAb: jetzt + faehigAbklingen(faehigkeit) * 1000,
  };

  // "Sternenschlag" wirkt sofort: so viel Schaden wie die Helden in einer Minute machen
  if (id === "stern") {
    const schadenWert = gesamtDps() * 60;
    ui.trefferZahl(schadenWert, true);
    schaden(schadenWert, "stern");
  }
  ton.faehig();
  ui.faehigkeiten();
}


// =====================================================
//  7. Sternenreise (Neustart mit Sternblüten)
// =====================================================

// Wie viele Sternblüten eine Reise jetzt bringen würde
function reiseBlueten() {
  return Math.floor(sternenstaubFuer(S.hoechste - 1) * BAUM.ernte * (1 + begleiterBonus("ernte")));
}

function sternenreise() {
  const neu = reiseBlueten();
  if (neu <= 0) return;

  const alt = S;
  alt.blueten += neu;
  alt.stat.reisen++;
  alt.stat.bluetenGesamt = (alt.stat.bluetenGesamt || 0) + neu;

  S = neuerStand(alt);   // Gold, Gebiete und Helden von vorne – Dauerhaftes bleibt
  S.faehig = {};         // Fähigkeiten sofort wieder bereit

  speichern();
  ui.alles();
  neuesMonster();
  ui.meldung(T(`Sternenreise! +${zahl(neu)} Sternblüten`, E`Star journey! +${zahl(neu)} Starblooms`), "gut");
}


// =====================================================
//  8. Der Spieltakt
// =====================================================
//  Die Logik läuft 20× pro Sekunde (auch im Hintergrund-Tab),
//  die Anzeige so oft der Bildschirm neu zeichnet (requestAnimationFrame).

let letzteLogik = Date.now();
let hagelRest = 0;   // angesammelte Klicks der Fähigkeit "Funkelhagel"
let autoRest = 0;    // angesammelte Klicks des Auto-Klickers (Dev-Menü)
let wichtelRest = 0; // angesammelte Klicks des Klopfwichtels (werkstatt.js)

// Nur für das Dev-Menü: Helden schneller, automatisch klicken, Wächter-Uhr anhalten
const DEV = { tempo: 1, autoKlick: 0, unverwundbar: false };

function logik() {
  const jetzt = Date.now();
  const sekunden = (jetzt - letzteLogik) / 1000;
  letzteLogik = jetzt;

  // Mehr als 5 Sekunden Pause (Rechner schlief o. Ä.)? Dann wie offline behandeln.
  if (sekunden > 5) {
    pauseNachrechnen(sekunden);
    return;
  }

  S.stat.spielzeit = (S.stat.spielzeit || 0) + sekunden;
  if (!M || M.tot) return;

  // Dev-Menü: Auto-Klicker und Wächter-Uhr
  if (DEV.autoKlick) {
    autoRest += DEV.autoKlick * sekunden;
    while (autoRest >= 1 && M && !M.tot) { autoRest--; klick(undefined, undefined, true); }
  }
  // Klopfwichtel: n Klicks pro Sekunde von selbst (zählen nicht als eigene Klicks)
  if (werkstattAn("klick")) {
    wichtelRest += werkstattStufe("klick") * sekunden;
    while (wichtelRest >= 1 && M && !M.tot) { wichtelRest--; klick(undefined, undefined, true); }
  }
  if (DEV.unverwundbar && M && M.boss) M.bossEnde = Date.now() + bossZeit() * 1000;

  // Schaden der Helden
  const heldenSchaden = gesamtDps() * sekunden * DEV.tempo;
  if (heldenSchaden > 0) schaden(heldenSchaden, "dps");

  // Fähigkeit "Funkelhagel": 10 Klicks pro Sekunde von selbst
  if (faehigAktiv("hagel")) {
    hagelRest += 10 * sekunden;
    while (hagelRest >= 1 && M && !M.tot) { hagelRest--; klick(undefined, undefined, true); }
  }

  // Zeit gegen den Wächter abgelaufen?
  if (M && M.boss && !M.tot && jetzt > M.bossEnde) bossVerloren();
}

function anzeige() {
  ui.tick();
  requestAnimationFrame(anzeige);
}

function starteAblauf() {
  letzteLogik = Date.now();
  setInterval(logik, 50);
  requestAnimationFrame(anzeige);
}


// =====================================================
//  9. Speichern und Laden
// =====================================================
function speichern() {
  S.zeit = Date.now();
  const text = JSON.stringify(S);
  localStorage.setItem(SPEICHER, text);
  // Steam-Fassung: zusätzlich als Datei (für Steam Cloud)
  if (DESKTOP) {
    try { window.desktop.speichereSpielstand(text); } catch (e) { /* egal */ }
  }
}

// Den Spielstand als Text holen.
// Steam-Fassung: Es gibt zwei Stände (Datei und Browser-Speicher) – der neuere gewinnt.
function spielstandText() {
  const lokal = localStorage.getItem(SPEICHER);
  if (!DESKTOP) return lokal;

  let datei = null;
  try { datei = window.desktop.ladeSpielstand(); } catch (e) { /* egal */ }
  if (!datei) return lokal;
  if (!lokal) return datei;

  const zeitVon = text => {
    try { return JSON.parse(text).zeit || 0; } catch (e) { return 0; }
  };
  return zeitVon(datei) >= zeitVon(lokal) ? datei : lokal;
}

function spielstandLoeschen() {
  localStorage.removeItem(SPEICHER);
  if (DESKTOP) {
    try { window.desktop.loescheSpielstand(); } catch (e) { /* egal */ }
  }
}

// Gespeicherten Stand laden. Gibt false zurück, wenn es keinen (passenden) gibt.
function laden() {
  try {
    const gespeichert = JSON.parse(spielstandText());
    if (!gespeichert || gespeichert.version !== 2) return false;   // Version 1 (alte große Zahlen) wird verworfen

    // Mit einem neuen Stand mischen: so bekommen alte Spielstände auch neue Felder
    S = Object.assign(neuerStand(), gespeichert);
    while (S.stufen.length < HELDEN.length) S.stufen.push(0);   // neue Helden dazugekommen
    S.baum = S.baum || {};
    S.werkstatt = S.werkstatt || {};
    S.werkstattAus = S.werkstattAus || {};
    S.begleiter = S.begleiter || { tiere: {}, aktiv: null, ei: null, ohneEi: 0 };

    // Spielstände aus älteren Versionen nachrüsten
    if (S.stat.nimmerbunt === undefined) S.stat.nimmerbunt = (S.stat.buch && S.stat.buch["14-boss"]) || 0;   // vor Version 1.5
    if (S.stat.bluetenGesamt === undefined) S.stat.bluetenGesamt = S.blueten;
    delete S.winter;       // Winterfest (nur in Version 2.3) gibt es nicht mehr
    delete S.winterTest;
    if (S.kleider && S.kleider.an === "winter") S.kleider.an = "koch";   // Winter-Outfit → zurück zur Bäckerin

    baumAuffrischen();
    return true;
  } catch (e) {
    console.warn(e);
  }
  return false;
}


// =====================================================
//  10. Offline-Fortschritt
// =====================================================

// Beim Start: die Zeit seit dem letzten Speichern nachrechnen
function offlineFortschritt() {
  pauseNachrechnen((Date.now() - S.zeit) / 1000);
}

// Was die Helden in einer Pause geschafft hätten (höchstens 12 Stunden).
// Sie kämpfen dabei im aktuellen Gebiet (bei einem Wächter-Gebiet eins davor).
function pauseNachrechnen(sekunden) {
  const zeit = Math.min(sekunden, REGEL.offlineMaxStd * 3600);
  const dps = gesamtDps();
  if (zeit < 5 || dps <= 0) return;

  const gebiet = istBoss(S.zone) ? Math.max(1, S.zone - 1) : S.zone;
  const monster = Math.floor(dps * zeit / monsterLeben(gebiet));
  const gold = monster * monsterGold(gebiet) * upSumme("gold") * BAUM.gold * REGEL.offlineAnteil;
  if (gold <= 0) return;

  S.gold += gold;
  S.stat.gold += gold;
  S.stat.kills += monster;
  if (zeit >= 60) ui.willkommen(zeit, monster, gold);   // "Willkommen zurück"-Fenster
}
