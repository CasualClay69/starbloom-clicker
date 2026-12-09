"use strict";
// =====================================================
//  STARBLOOM CLICKER – Spielstand und Spiellogik
// =====================================================
const SPEICHER = "starbloom-spielstand";

function neuerStand(alt) {
  return {
    version: 2,
    gold: 0,
    blueten: alt ? alt.blueten : 0,          // Sternblüten (Neustart-Währung), werden im Sternenbaum ausgegeben
    baum: alt ? alt.baum : {},                // Sternenbaum: id → Stufe (bleibt bei der Sternenreise)
    begleiter: alt ? alt.begleiter : { tiere: {}, aktiv: null, ei: null, ohneEi: 0 },   // Begleiter (bleiben)
    zone: 1, hoechste: 1, kills: 0,          // hoechste = höchstes freies Gebiet in diesem Durchlauf
    rekord: alt ? alt.rekord : 1,            // höchstes Gebiet überhaupt
    vorwaerts: true,
    stufen: HELDEN.map(() => 0),
    ups: {},
    faehig: alt ? alt.faehig : {},           // id → {aktivBis, bereitAb} (Zeit in ms)
    kaufMenge: alt ? alt.kaufMenge : 1,
    name: alt ? alt.name : "",
    kleider: alt ? alt.kleider : null,        // Pippas Kleiderschrank (bleibt)
    auftraege: alt ? alt.auftraege : null,    // Pippas Aufträge (bleiben bei der Sternenreise)               // Name für die Urkunde
    ton: alt ? alt.ton : true,
    einf: alt ? alt.einf : {},                // erledigte Schritte der Einführung
    einfBasis: alt ? alt.einfBasis : {},      // Zählerstände beim Neustart der Einführung
    sticker: alt ? alt.sticker : {},          // Sticker-Album: id → Zeitpunkt
    stickerNeu: alt ? alt.stickerNeu : 0,
    stat: alt ? alt.stat : { klicks: 0, kills: 0, gold: 0, reisen: 0, bosse: 0, schaetze: 0, start: Date.now() },
    zeit: Date.now(),
  };
}
let S = neuerStand();
let M = null;   // aktuelles Monster

// ---------- Werte ----------
function upAktiv(i, j) { return !!S.ups[i + "-" + j]; }
function upSumme(art) {
  const mal = art === "klick" || art === "gold" || art === "alle";
  let w = mal ? 1 : 0;
  HELDEN.forEach((h, i) => h.ups.forEach(([s, a, x], j) => { if (a === art && upAktiv(i, j)) w = mal ? w * x : w + x; }));
  return w;
}
function heldFaktor(i) { let m = 1; HELDEN[i].ups.forEach(([s, a, x], j) => { if (a === "held" && upAktiv(i, j)) m *= x; }); return m; }
// Sternenbaum-Wirkungen (neu rechnen mit baumAuffrischen, wenn sich der Baum ändert)
let BAUM = baumWerte({}, STERNENBAUM);
function baumAuffrischen() { BAUM = baumWerte(S.baum, STERNENBAUM); setzeKostenMal(BAUM.kosten); }
function baumStufe(id) { return (S.baum && S.baum[id]) || 0; }
function baumOffen(k) { return !k.vor || baumStufe(k.vor) > 0; }
function baumPreis(k) { return baumKosten(k, baumStufe(k.id)); }
function baumKaufen(id) {
  const k = STERNENBAUM.find(x => x.id === id);
  if (!k || !baumOffen(k) || baumStufe(id) >= k.max || S.blueten < baumPreis(k)) return false;
  S.blueten -= baumPreis(k); S.baum[id] = baumStufe(id) + 1;
  S.stat.baumGekauft = (S.stat.baumGekauft || 0) + 1;
  baumAuffrischen(); speichern();
  return true;
}
function bossZeit() { return REGEL.bossZeit + BAUM.bossZeit + begleiterBonus("bossZeit"); }
function faehigDauer(f) { return f.dauer ? f.dauer + BAUM.dauer : 0; }
function faehigAbklingen(f) { return Math.round(f.abklingen * BAUM.abklingen * (1 - begleiterBonus("abklingen"))); }
function faehigAktiv(id) { const f = S.faehig[id]; return f && f.aktivBis > Date.now(); }
function alleFaktor() { return upSumme("alle") * BAUM.alle * stickerFaktor() * begleiterSammelFaktor() * (1 + begleiterBonus("alle")) * (faehigAktiv("mut") ? 2 : 1); }
function heldDps(i) { const h = HELDEN[i]; return h.klick ? 0 : heldSchaden(h, S.stufen[i]) * heldFaktor(i) * BAUM.held * (1 + begleiterBonus("held")) * alleFaktor(); }
function gesamtDps() { let s = 0; for (let i = 0; i < HELDEN.length; i++) s += heldDps(i); return s; }
function klickSchaden() {
  const L = S.stufen[0];
  return (REGEL.klickBasis + REGEL.klickProStufe * L * meilensteinFaktor(L)) * upSumme("klick") * BAUM.klick * (1 + begleiterBonus("klick")) * BAUM.alle * stickerFaktor() * begleiterSammelFaktor() + gesamtDps() * upSumme("klickDps");
}
function kritChance() { return Math.min(1, REGEL.kritChance + upSumme("krit") + BAUM.krit + begleiterBonus("krit") + (faehigAktiv("glueck") ? 0.5 : 0)); }
function goldFaktor() { return upSumme("gold") * BAUM.gold * (1 + begleiterBonus("gold")) * (faehigAktiv("gold") ? 2 : 1); }

// ---------- Monster ----------
function landschaftVon(z) { return Math.floor((z - 1) / 10); }
// Jede Monsterart sieht immer gleich aus (fester Bild-Startwert) – so kann man sie im Sammelbuch wiedererkennen.
// art: Zahl = Monsterart der Landschaft, "wache" = Wächter (jedes 5. Gebiet), "boss" = Oberwächter (jedes 10. Gebiet)
function istOberwaechter(z) { return istBoss(z) && z % (REGEL.bossAlle * 2) === 0; }
function artBild(li, art) { return li * 37 + (typeof art === "number" ? art * 11 + 5 : art === "boss" ? 29 : 31); }
function buchSchluessel(li, art) { return li + "-" + art; }
function neuesMonster() {
  const z = S.zone, boss = istBoss(z), ober = boss && istOberwaechter(z), li = landschaftVon(z) % LANDSCHAFTEN.length, L = LANDSCHAFTEN[li];
  const schatz = !boss && Math.random() < REGEL.schatzChance + BAUM.schatz + begleiterBonus("schatz");
  const art = ober ? "boss" : boss ? "wache" : Math.floor(Math.random() * L.monster.length);
  const glitzer = !boss && !schatz && Math.random() < REGEL.glitzerChance;   // seltene funkelnde Farbvariante
  let name = schatz ? T("Schatzwichtel", "Treasure Sprite") : N(art === "boss" ? { de: L.boss[0], en: L.boss[1] } : art === "wache" ? { de: L.wache[0], en: L.wache[1] } : { de: L.monster[art][0], en: L.monster[art][1] });
  if (glitzer) name = T(`Glitzer-${name}`, E`Glitter ${name}`);
  const bild = schatz ? Math.floor(Math.random() * 1e9) : artBild(li, art);
  const leben = monsterLeben(z);
  M = { z, boss, ober, schatz, glitzer, li, art, bild, name, leben, max: leben, bossEnde: boss ? Date.now() + bossZeit() * 1000 : 0, tot: false };
  ui.monsterNeu();
}
function schaden(menge, quelle) {   // quelle: "klick" | "dps" | "stern"
  if (!M || M.tot) return;
  M.leben -= menge;
  if (M.leben <= 0) besiegt();
}
function besiegt() {
  M.tot = true;
  const g = monsterGold(M.z, M.schatz) * goldFaktor() * (M.boss ? 1 + begleiterBonus("waechterGold") : 1) * (M.glitzer ? REGEL.glitzerGold : 1);
  S.gold += g; S.stat.gold += g; S.stat.kills++;
  if (M.boss) S.stat.bosse++;
  if (M.schatz) S.stat.schaetze++;
  const sb = M.schatz ? "schatz" : buchSchluessel(M.li, M.art);   // Sammelbuch
  S.stat.buch = S.stat.buch || {}; S.stat.buch[sb] = (S.stat.buch[sb] || 0) + 1;
  if (M.glitzer) { S.stat.glitzer = (S.stat.glitzer || 0) + 1; S.stat.buch[sb + "-g"] = (S.stat.buch[sb + "-g"] || 0) + 1; }
  ui.monsterBesiegt(g);
  begleiter.besiegt(M);
  if (M.ober && LANDSCHAFTEN[M.li].finale) {   // Nimmerbunt, der Endgegner (Gebiet 150, 300, …)
    S.stat.nimmerbunt = (S.stat.nimmerbunt || 0) + 1;
    if (!S.stat.ende) { S.stat.ende = { zeit: S.stat.spielzeit || 0, datum: Date.now() }; speichern(); setTimeout(() => ende.abspann(), 900); }
  }
  if (S.zone === S.hoechste) {
    S.kills = M.boss ? REGEL.monsterProGebiet : S.kills + 1;
    if (S.kills >= REGEL.monsterProGebiet) {
      S.hoechste++; S.rekord = Math.max(S.rekord, S.hoechste); S.stat.gebieteFrei = (S.stat.gebieteFrei || 0) + 1;
      ui.gebietFrei();
    }
  }
  const dieses = M;
  setTimeout(() => {
    if (M !== dieses) return;   // inzwischen anderes Gebiet gewählt
    if (S.vorwaerts && S.zone < S.hoechste) wechsleZone(S.zone + 1);
    else neuesMonster();
  }, 260);
}
function bossVerloren() {
  ui.meldung(T("Zu langsam! Der Wächter ist noch zu stark.", "Too slow! The guardian is still too strong."), "schlecht");
  S.vorwaerts = false;
  wechsleZone(Math.max(1, S.zone - 1));
}
function wechsleZone(z) {
  if (z < 1 || z > S.hoechste) return;
  const andereLandschaft = landschaftVon(z) !== landschaftVon(S.zone);
  S.zone = z;
  S.kills = z < S.hoechste ? REGEL.monsterProGebiet : 0;
  if (andereLandschaft) ui.landschaft();
  neuesMonster(); ui.zonen();
}

// ---------- Klicken ----------
let klickZeiten = [];
function klick(x, y, auto) {
  if (!M || M.tot) return;
  const jetzt = performance.now();
  if (!auto) {
    klickZeiten = klickZeiten.filter(t => jetzt - t < 1000);
    if (klickZeiten.length >= REGEL.maxKlicksProSek) return;
    klickZeiten.push(jetzt);
    S.stat.klicks++;
  }
  const krit = Math.random() < kritChance();
  const d = klickSchaden() * (krit ? REGEL.kritMal : 1);
  ui.trefferZahl(d, krit, x, y);
  schaden(d, "klick");
}

// ---------- Helden kaufen ----------
// Nächste Zielstufe für „Next“: Schadens-Meilenstein, Verbesserung oder Fähigkeit dieses Helden
function naechstesZiel(i) {
  const L = S.stufen[i];
  const ziele = [naechsterMeilenstein(L), ...HELDEN[i].ups.map(u => u[0]), ...FAEHIGKEITEN.filter(f => f.held === i).map(f => f.stufe)].filter(z => z > L);
  return Math.min(...ziele);
}
function kaufAnzahl(i) {
  const h = HELDEN[i], L = S.stufen[i];
  if (S.kaufMenge === "max") return Math.max(1, heldMaxKaufbar(h, L, S.gold));
  if (S.kaufMenge === "next") return naechstesZiel(i) - L;
  return S.kaufMenge;
}
function heldKaufen(i) {
  const h = HELDEN[i], n = kaufAnzahl(i), k = heldKostenN(h, S.stufen[i], n);
  if (k > S.gold) return false;
  S.gold -= k; S.stufen[i] += n; S.stat.stufenGekauft = (S.stat.stufenGekauft || 0) + n;
  ton.kauf();
  ui.held(i); ui.faehigkeiten();
  return true;
}
function upKaufen(i, j) {
  const h = HELDEN[i], [s] = h.ups[j], k = upgradePreis(h, s);
  if (upAktiv(i, j) || S.stufen[i] < s || k > S.gold) return false;
  S.gold -= k; S.ups[i + "-" + j] = true; S.stat.upsGekauft = (S.stat.upsGekauft || 0) + 1;
  ton.kauf(); ui.alleHelden();
  return true;
}
function upText(i, j) {
  const [s, art, w] = HELDEN[i].ups[j], name = N(HELDEN[i]).split(" ")[0];
  switch (art) {
    case "held": return T(`${name}: Schaden +${Math.round((w - 1) * 100)} %`, E`${name}: damage +${Math.round((w - 1) * 100)}%`);
    case "alle": return T(`Alle Helden: Schaden +${Math.round((w - 1) * 100)} %`, E`All heroes: damage +${Math.round((w - 1) * 100)}%`);
    case "klick": return T(`Klickschaden +${Math.round((w - 1) * 100)} %`, E`Click damage +${Math.round((w - 1) * 100)}%`);
    case "klickDps": return T(`Klicks: +${w * 100} % des Heldenschadens`, E`Clicks: +${w * 100}% of hero damage`);
    case "krit": return T(`+${Math.round(w * 100)} % Chance auf kritische Klicks`, E`+${Math.round(w * 100)}% critical click chance`);
    case "gold": return T(`Gold +${Math.round((w - 1) * 100)} %`, E`Gold +${Math.round((w - 1) * 100)}%`);
  }
}

// ---------- Fähigkeiten ----------
function faehigFrei(f) { return S.stufen[f.held] >= f.stufe; }
function faehigNutzen(id) {
  const f = FAEHIGKEITEN.find(x => x.id === id), jetzt = Date.now(), st = S.faehig[id] || {};
  if (!faehigFrei(f) || (st.bereitAb && st.bereitAb > jetzt)) return;
  S.stat.faehigGenutzt = (S.stat.faehigGenutzt || 0) + 1;
  S.stat.faehigArten = Object.assign(S.stat.faehigArten || {}, { [id]: true });
  S.faehig[id] = { aktivBis: jetzt + faehigDauer(f) * 1000, bereitAb: jetzt + faehigAbklingen(f) * 1000 };
  if (id === "stern") { const d = gesamtDps() * 60; ui.trefferZahl(d, true); schaden(d, "stern"); }
  ton.faehig(); ui.faehigkeiten();
}

// ---------- Sternenreise (Neustart) ----------
function reiseBlueten() { return Math.floor(sternenstaubFuer(S.hoechste - 1) * BAUM.ernte * (1 + begleiterBonus("ernte"))); }
function sternenreise() {
  const neu = reiseBlueten();
  if (neu <= 0) return;
  const alt = S;
  alt.blueten += neu; alt.stat.reisen++; alt.stat.bluetenGesamt = (alt.stat.bluetenGesamt || 0) + neu;
  S = neuerStand(alt);
  S.faehig = {};
  speichern(); ui.alles(); neuesMonster();
  ui.meldung(T(`Sternenreise! +${zahl(neu)} Sternblüten`, E`Star journey! +${zahl(neu)} Starblooms`), "gut");
}

// ---------- Ablauf ----------
// Logik auf eigenem Takt (läuft auch im Hintergrund-Tab weiter), Anzeige über requestAnimationFrame.
let letzteLogik = Date.now(), hagelRest = 0;
const DEV = { tempo: 1, autoKlick: 0, unverwundbar: false };   // nur für das Dev-Menü (F9)
let autoRest = 0;
function logik() {
  const jetzt = Date.now(), dt = (jetzt - letzteLogik) / 1000; letzteLogik = jetzt;
  if (dt > 5) { pauseNachrechnen(dt); return; }   // Rechner schlief o. Ä.: wie offline behandeln
  S.stat.spielzeit = (S.stat.spielzeit || 0) + dt;
  if (M && !M.tot) {
    const d = gesamtDps() * dt * DEV.tempo;
    if (DEV.autoKlick) { autoRest += DEV.autoKlick * dt; while (autoRest >= 1 && M && !M.tot) { autoRest--; klick(undefined, undefined, true); } }
    if (DEV.unverwundbar && M && M.boss) M.bossEnde = Date.now() + bossZeit() * 1000;
    if (d > 0) schaden(d, "dps");
    if (faehigAktiv("hagel")) {
      hagelRest += 10 * dt;
      while (hagelRest >= 1 && M && !M.tot) { hagelRest--; klick(undefined, undefined, true); }
    }
    if (M && M.boss && !M.tot && jetzt > M.bossEnde) bossVerloren();
  }
}
function anzeige() { ui.tick(); requestAnimationFrame(anzeige); }
function starteAblauf() { letzteLogik = Date.now(); setInterval(logik, 50); requestAnimationFrame(anzeige); }

// ---------- Speichern ----------
function speichern() {
  S.zeit = Date.now();
  const text = JSON.stringify(S);
  localStorage.setItem(SPEICHER, text);
  if (DESKTOP) try { window.desktop.speichereSpielstand(text); } catch (e) { /* egal */ }   // Datei für Steam Cloud
}
// Desktop: der Stand aus der Datei (Steam Cloud) gewinnt, wenn er neuer ist als der im Browser-Speicher
function spielstandText() {
  const lokal = localStorage.getItem(SPEICHER);
  if (!DESKTOP) return lokal;
  let datei = null; try { datei = window.desktop.ladeSpielstand(); } catch (e) { /* egal */ }
  if (!datei) return lokal;
  if (!lokal) return datei;
  const zeit = t => { try { return JSON.parse(t).zeit || 0; } catch (e) { return 0; } };
  return zeit(datei) >= zeit(lokal) ? datei : lokal;
}
function spielstandLoeschen() {
  localStorage.removeItem(SPEICHER);
  if (DESKTOP) try { window.desktop.loescheSpielstand(); } catch (e) { /* egal */ }
}
function laden() {
  try {
    const x = JSON.parse(spielstandText());
    if (x && x.version === 2) {   // Version 1 = alte große Zahlen, wird verworfen
      S = Object.assign(neuerStand(), x);
      while (S.stufen.length < HELDEN.length) S.stufen.push(0);
      S.baum = S.baum || {};
      S.begleiter = S.begleiter || { tiere: {}, aktiv: null, ei: null, ohneEi: 0 };
      if (S.stat.nimmerbunt === undefined) S.stat.nimmerbunt = (S.stat.buch && S.stat.buch["14-boss"]) || 0;   // vor Version 1.5
      if (S.stat.bluetenGesamt === undefined) S.stat.bluetenGesamt = S.blueten;   // ältere Stände
      baumAuffrischen();
      return true;
    }
  } catch (e) { console.warn(e); }
  return false;
}
function offlineFortschritt() { pauseNachrechnen((Date.now() - S.zeit) / 1000); }
function pauseNachrechnen(sekunden) {
  const sek = Math.min(sekunden, REGEL.offlineMaxStd * 3600);
  const dps = gesamtDps();
  if (sek < 5 || dps <= 0) return;
  const z = istBoss(S.zone) ? Math.max(1, S.zone - 1) : S.zone;
  const kills = Math.floor(dps * sek / monsterLeben(z));
  const g = kills * monsterGold(z) * upSumme("gold") * BAUM.gold * REGEL.offlineAnteil;
  if (g <= 0) return;
  S.gold += g; S.stat.gold += g; S.stat.kills += kills;
  if (sek >= 60) ui.willkommen(sek, kills, g);
}
