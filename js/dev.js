"use strict";
// =====================================================
//  STARBLOOM CLICKER – Dev-Menü zum Testen (F9, am Handy: Adresse mit ?dev öffnen)
//  Alles hier greift direkt in den Spielstand ein. Vorher am besten „Stand sichern“ drücken.
// =====================================================
// Knopf oben einblenden (zum Testen). Vor der richtigen Veröffentlichung auf false stellen –
// dann geht das Menü nur noch über die Adresse mit ?dev (dort auch F9).
const DEV_KNOPF = false;
const dev = (() => {
  const SICHERUNG = "starbloom-dev-sicherung";
  let fensterEl = null;
  const fertig = (text) => { speichern(); ui.alles(); ui.zonen(); if (text) ui.meldung("DEV: " + text, "gut"); info(); };

  // Gold für etwa n Minuten Spielen im aktuellen Gebiet
  function goldMinuten(n) { const k = Math.max(1, Math.min(n * 60 * 3.8, n * 60 * gesamtDps() / monsterLeben(S.zone))); return k * monsterGold(S.zone) * goldFaktor(); }
  function gebiet(z) {
    z = Math.max(1, Math.min(9999, Math.floor(z) || 1));
    S.hoechste = Math.max(S.hoechste, z); S.rekord = Math.max(S.rekord, S.hoechste);
    wechsleZone(z);
  }
  function heldenPlus(n) { S.stufen = S.stufen.map((x, i) => i === 0 || x > 0 || n >= 100 ? x + n : x); }
  function alleUps() {
    HELDEN.forEach((h, i) => h.ups.forEach(([s], j) => {
      if (!upAktiv(i, j) && S.stufen[i] >= s) { S.ups[i + "-" + j] = true; S.stat.upsGekauft = (S.stat.upsGekauft || 0) + 1; }
    }));
  }
  function baumZurueck() {
    let zurueck = 0;
    STERNENBAUM.forEach(k => { for (let L = 0; L < baumStufe(k.id); L++) zurueck += baumKosten(k, L); });
    S.blueten += zurueck; S.baum = {}; baumAuffrischen(); return zurueck;
  }
  function baumVoll() { STERNENBAUM.forEach(k => { S.baum[k.id] = k.max; }); baumAuffrischen(); }
  function buchVoll() {
    S.stat.buch = S.stat.buch || {};
    LANDSCHAFTEN.forEach((L, li) => [...L.monster.map((_, i) => i), "wache", "boss"].forEach(a => { const s = buchSchluessel(li, a); S.stat.buch[s] = Math.max(1, S.stat.buch[s] || 0); }));
    S.hoechste = Math.max(S.hoechste, LANDSCHAFTEN.length * 10); S.rekord = Math.max(S.rekord, S.hoechste);
  }

  // Aktionen: [Gruppe, Text, Funktion]
  const AKTIONEN = [
    ["Gold & Blüten", "+ Gold für 10 Min.", () => { const g = goldMinuten(10); S.gold += g; S.stat.gold += g; return "+" + zahl(g) + " Gold"; }],
    ["Gold & Blüten", "+ Gold für 1 Std.", () => { const g = goldMinuten(60); S.gold += g; S.stat.gold += g; return "+" + zahl(g) + " Gold"; }],
    ["Gold & Blüten", "Gold × 10", () => { S.stat.gold += S.gold * 9; S.gold *= 10; }],
    ["Gold & Blüten", "Gold auf 0", () => { S.gold = 0; }],
    ["Gold & Blüten", "+ 10 Sternblüten", () => { S.blueten += 10; S.stat.bluetenGesamt = (S.stat.bluetenGesamt || 0) + 10; }],
    ["Gold & Blüten", "+ 100 Sternblüten", () => { S.blueten += 100; S.stat.bluetenGesamt = (S.stat.bluetenGesamt || 0) + 100; }],
    ["Gold & Blüten", "+ 1000 Sternblüten", () => { S.blueten += 1000; S.stat.bluetenGesamt = (S.stat.bluetenGesamt || 0) + 1000; }],
    ["Gebiet", "+ 1 Gebiet", () => gebiet(S.hoechste + 1)],
    ["Gebiet", "+ 10 Gebiete", () => gebiet(S.hoechste + 10)],
    ["Gebiet", "Nächster Wächter", () => gebiet(Math.ceil((S.zone + 1) / REGEL.bossAlle) * REGEL.bossAlle)],
    ["Gebiet", "Monster besiegen", () => { if (M && !M.tot) { M.leben = 0; besiegt(); } }],
    ["Gebiet", "Schatzwichtel holen", () => { neuesMonster(); M.schatz = true; M.name = T("Schatzwichtel", "Treasure Sprite"); ui.monsterNeu(); }],
    ["Gebiet", "Glitzer-Monster holen", () => { neuesMonster(); if (M.boss) return "Hier steht ein Wächter – erst ein anderes Gebiet wählen"; M.glitzer = true; M.schatz = false; M.name = "✦ " + N(LANDSCHAFTEN[M.li].monster[M.art] ? { de: LANDSCHAFTEN[M.li].monster[M.art][0], en: LANDSCHAFTEN[M.li].monster[M.art][1] } : { de: "?", en: "?" }); M.bild = artBild(M.li, M.art); ui.monsterNeu(); }],
    ["Gebiet", "Sternenreise jetzt", () => { if (reiseBlueten() > 0) sternenreise(); else return "Noch keine Blüten (erst ab Gebiet " + (REGEL.staubAb + 1) + ")"; }],
    ["Helden", "Alle Helden + 10", () => heldenPlus(10)],
    ["Helden", "Alle Helden + 100", () => heldenPlus(100)],
    ["Helden", "Alle Verbesserungen", () => alleUps()],
    ["Helden", "Helden zurücksetzen", () => { S.stufen = HELDEN.map(() => 0); S.ups = {}; }],
    ["Helden", "Fähigkeiten bereit", () => { S.faehig = {}; ui.faehigkeiten(); }],
    ["Kleider", "Alle Outfits frei", () => { KLEIDER.forEach(x => { kleiderStand().frei[x.id] = kleiderStand().frei[x.id] || Date.now(); }); kleider.oeffnen(); }],
    ["Kleider", "Outfits zurücksetzen", () => { S.kleider = null; kleiderStand(); kleider.anziehen("koch"); }],
    ["Begleiter", "Ei bekommen", () => { if (begleiterStand().ei) return "Es liegt schon ein Ei im Nest"; begleiter.eiGeben(landschaftVon(S.zone) % LANDSCHAFTEN.length); }],
    ["Begleiter", "Ei sofort schlüpfen", () => { if (!begleiterStand().ei) return "Kein Ei im Nest"; ui.fensterZu(); begleiter.schluepfen(); }],
    ["Begleiter", "Alle Begleiter", () => { const st = begleiterStand(); BEGLEITER.forEach(t => { st.tiere[t.id] = st.tiere[t.id] || Date.now(); }); st.aktiv = st.aktiv || BEGLEITER[0].id; st.ei = null; begleiter.zeigen(); }],
    ["Begleiter", "Begleiter löschen", () => { S.begleiter = { tiere: {}, aktiv: null, ei: null, ohneEi: 0 }; begleiter.zeigen(); }],
    ["Aufträge", "Aufträge fertig", () => { const st = auftragStand(); st.liste.forEach(a => { if (a && !a.pause) a.start = auftragArt(a).wert() - a.n; }); auftraege.takt(); }],
    ["Aufträge", "Neue Aufträge", () => { auftragStand().liste = [null, null, null]; auftraege.takt(); }],
    ["Aufträge", "Pause überspringen", () => { auftragStand().liste.forEach(a => { if (a && a.pause) a.pause = 1; }); auftraege.takt(); }],
    ["Ende", "Zum Endboss (Gebiet 150)", () => gebiet(150)],
    ["Ende", "Abspann zeigen", () => { if (!S.stat.ende) S.stat.ende = { zeit: S.stat.spielzeit || 0, datum: Date.now() }; ende.abspann(); }],
    ["Ende", "Urkunde zeigen", () => { if (!S.stat.ende) S.stat.ende = { zeit: S.stat.spielzeit || 0, datum: Date.now() }; ende.urkunde(); }],
    ["Ende", "Ende zurücksetzen", () => { delete S.stat.ende; S.stat.nimmerbunt = 0; }],
    ["Sternenbaum", "Baum zurücksetzen (Blüten zurück)", () => "+" + zahl(baumZurueck()) + " Blüten zurück"],
    ["Sternenbaum", "Baum ganz ausbauen", () => baumVoll()],
    ["Sammeln", "Alle Sticker", () => { STICKER.forEach(st => { S.sticker[st.id] = S.sticker[st.id] || Date.now(); }); }],
    ["Sammeln", "Sticker löschen", () => { S.sticker = {}; S.stickerNeu = 0; album.pruefen(); }],
    ["Sammeln", "Sammelbuch komplett", () => buchVoll()],
    ["Sammeln", "+ 1 Std. Spielzeit", () => { S.stat.spielzeit = (S.stat.spielzeit || 0) + 3600; }],
    ["Sammeln", "1 Std. offline", () => { pauseNachrechnen(3600); }],
    ["Einführung", "Einführung fertig", () => { S.einf = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, true])); }],
    ["Einführung", "Einführung neu", () => { einfuehrung.neuStarten(); }],
    ["Spielstand", "Stand sichern", () => { speichern(); localStorage.setItem(SICHERUNG, JSON.stringify(S)); return "gesichert"; }],
    ["Spielstand", "Sicherung laden", () => { const x = localStorage.getItem(SICHERUNG); if (!x) return "keine Sicherung"; localStorage.setItem(SPEICHER, x); geloescht = true; location.reload(); }],
    ["Spielstand", "Stand kopieren", () => { navigator.clipboard?.writeText(JSON.stringify(S)); return "in die Zwischenablage kopiert"; }],
    ["Spielstand", "Stand einfügen", () => { const x = prompt("Spielstand (JSON) einfügen:"); if (!x) return; try { JSON.parse(x); localStorage.setItem(SPEICHER, x); geloescht = true; location.reload(); } catch (e) { return "kein gültiger Stand"; } }],
  ];
  // Schalter: [Text, lesen, umschalten]
  const SCHALTER = [
    ["Helden-Tempo", () => "×" + DEV.tempo, () => { DEV.tempo = { 1: 5, 5: 20, 20: 100, 100: 1 }[DEV.tempo] || 1; }],
    ["Auto-Klicker", () => DEV.autoKlick ? DEV.autoKlick + "/s" : "aus", () => { DEV.autoKlick = { 0: 4, 4: 10, 10: 20, 20: 0 }[DEV.autoKlick] ?? 0; }],
    ["Wächter-Uhr anhalten", () => DEV.unverwundbar ? "an" : "aus", () => { DEV.unverwundbar = !DEV.unverwundbar; }],
  ];

  function info() {
    const f = fensterEl; if (!f || !f.isConnected) return;
    const leben = M ? monsterLeben(M.z) : 0, dps = gesamtDps(), kl = klickSchaden();
    f.querySelector("#devInfo").innerHTML = `
      <span>Gebiet</span><b>${S.zone} (höchstes ${S.hoechste}, Rekord ${S.rekord})</b>
      <span>Monster-Leben</span><b>${zahl(leben)} · ${dps > 0 ? (leben / dps).toFixed(1) + " s nur Helden" : "–"} · ${(leben / (dps + 4 * kl)).toFixed(1)} s bei 4 Klicks/s</b>
      <span>Schaden</span><b>${zahl(dps)}/s · Klick ${zahl(kl)} · Krit ${Math.round(kritChance() * 100)} %</b>
      <span>Gold</span><b>${zahl(S.gold)} · Faktor ×${goldFaktor().toFixed(2)}</b>
      <span>Sternblüten</span><b>${zahl(S.blueten)} (gesamt ${zahl(S.stat.bluetenGesamt || 0)}) · Reise gibt ${zahl(reiseBlueten())}</b>
      <span>Sternenbaum</span><b>Schaden ×${(BAUM.alle * BAUM.held).toFixed(2)} · Klick ×${BAUM.klick.toFixed(2)} · Gold ×${BAUM.gold.toFixed(2)} · Preise ×${BAUM.kosten.toFixed(2)} · Wächter +${BAUM.bossZeit} s</b>
      <span>Sticker</span><b>${stickerAnzahl()} / ${STICKER.length} (×${stickerFaktor().toFixed(2)}) · Buch ${buch.gesamt().hat} / ${buch.gesamt().alle}</b>
      <span>Begleiter</span><b>${begleiterAnzahl()} / ${BEGLEITER.length} · aktiv ${begleiterAktiv() ? N(begleiterAktiv()) : "–"} · Ei ${begleiterStand().ei ? "noch " + begleiterStand().ei.noch : "–"} · Wächter ohne Ei ${begleiterStand().ohneEi}</b>
      <span>Spielzeit</span><b>${dauer(S.stat.spielzeit || 0)} · Reisen ${S.stat.reisen}</b>`;
    f.querySelectorAll(".devSchalter").forEach((b, i) => { b.querySelector("b").textContent = SCHALTER[i][1](); });
  }
  function oeffnen() {
    const gruppen = [...new Set(AKTIONEN.map(a => a[0]))];
    const inhalt = `<div class="statListe" id="devInfo"></div>
      <h3>Schalter</h3><div class="devReihe">${SCHALTER.map(s => `<button class="knopf klein devSchalter">${s[0]}: <b></b></button>`).join("")}</div>
      <h3>Gebiet springen</h3><div class="devReihe"><input id="devZone" type="number" min="1" max="9999" value="${S.hoechste}"><button class="knopf klein" id="devSprung">Hin!</button></div>
      ${gruppen.map(g => `<h3>${g}</h3><div class="devReihe">${AKTIONEN.map((a, i) => a[0] === g ? `<button class="knopf klein" data-i="${i}">${a[1]}</button>` : "").join("")}</div>`).join("")}`;
    fensterEl = ui.fenster(`${ICON("formel")} Dev-Menü`, inhalt);
    fensterEl.classList.add("devFenster");
    fensterEl.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { const r = AKTIONEN[b.dataset.i][2](); fertig(typeof r === "string" ? r : AKTIONEN[b.dataset.i][1]); });
    fensterEl.querySelectorAll(".devSchalter").forEach((b, i) => b.onclick = () => { SCHALTER[i][2](); info(); });
    fensterEl.querySelector("#devSprung").onclick = () => { gebiet(Number(fensterEl.querySelector("#devZone").value)); fertig("Gebiet " + S.zone); };
    info();
  }
  function aufbauen() {
    // Für Spieler unsichtbar: nur mit ?dev in der Adresse (dann auch F9) – oder DEV_KNOPF = true
    if (!DEV_KNOPF && !/[?&]dev\b/.test(location.search)) return;
    addEventListener("keydown", e => { if (e.key === "F9") { e.preventDefault(); oeffnen(); } });
    if (DEV_KNOPF || /[?&]dev\b/.test(location.search)) {
      const k = el("button", "knopf rund", "<b>DEV</b>"); k.id = "knopfDev"; k.title = "Dev-Menü (F9)"; k.setAttribute("aria-label", "Dev-Menü"); k.onclick = oeffnen;
      document.querySelector(".kopfKnoepfe").appendChild(k);
    }
    setInterval(info, 500);
  }
  return { aufbauen, oeffnen };
})();
