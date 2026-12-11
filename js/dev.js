"use strict";
// =====================================================
//  STARBLOOM CLICKER – Dev-Menü (nur zum Testen)
//
//  Worum geht es?
//    Ein Fenster mit vielen Knöpfen, um schnell etwas auszuprobieren:
//    Gold dazu, zu einem Gebiet springen, alle Sticker, Abspann zeigen, ...
//
//  Wie öffnet man es?
//    Nur wenn die Adresse ?dev enthält (z. B. .../starbloom-clicker/?dev).
//    Dann gibt es oben einen DEV-Knopf, am PC auch die Taste F9.
//    Normale Spieler sehen nichts davon. In der Steam-Fassung fehlt die Datei ganz.
//
//  Vorsicht: Alles hier ändert direkt den Spielstand. Vorher am besten "Stand sichern" drücken.
// =====================================================

// true = DEV-Knopf auch ohne ?dev zeigen (nur beim Entwickeln; vor dem Hochladen wieder false!)
const DEV_KNOPF = false;

const dev = (() => {
  const SICHERUNG = "starbloom-dev-sicherung";   // hier merkt sich "Stand sichern" den Spielstand
  let fensterEl = null;

  // Nach jeder Aktion: speichern, Anzeige auffrischen und kurz melden, was passiert ist
  function fertig(text) {
    speichern();
    ui.alles();
    ui.zonen();
    if (text) ui.meldung("DEV: " + text, "gut");
    info();
  }


  // =====================================================
  //  Hilfen für die Aktionen
  // =====================================================

  // Wie viel Gold man in etwa n Minuten Spielen im aktuellen Gebiet bekommt
  function goldMinuten(n) {
    const sekunden = n * 60;
    const nurHelden = sekunden * gesamtDps() / monsterLeben(S.zone);   // so viele Monster schaffen die Helden
    const hoechstens = sekunden * 3.8;                                  // mehr als ~3,8 Monster pro Sekunde gehen nicht
    const monster = Math.max(1, Math.min(hoechstens, nurHelden));
    return monster * monsterGold(S.zone) * goldFaktor();
  }

  function goldDazu(menge) {
    S.gold += menge;
    S.stat.gold += menge;
    return "+" + zahl(menge) + " Gold";
  }

  function bluetenDazu(menge) {
    S.blueten += menge;
    S.stat.bluetenGesamt = (S.stat.bluetenGesamt || 0) + menge;
  }

  // Zu Gebiet z springen (und es als erreicht zählen)
  function gebiet(z) {
    z = Math.max(1, Math.min(9999, Math.floor(z) || 1));
    S.hoechste = Math.max(S.hoechste, z);
    S.rekord = Math.max(S.rekord, S.hoechste);
    wechsleZone(z);
  }

  // Alle Helden n Stufen höher. Noch nicht angeheuerte Helden nur bei +100.
  function heldenPlus(n) {
    S.stufen = S.stufen.map((stufe, nr) => {
      const zaehlt = nr === 0 || stufe > 0 || n >= 100;
      return zaehlt ? stufe + n : stufe;
    });
  }

  // Alle Verbesserungen kaufen, die man mit der Heldenstufe schon haben dürfte
  function alleUps() {
    HELDEN.forEach((held, heldNr) => {
      held.ups.forEach(([abStufe], upNr) => {
        if (!upAktiv(heldNr, upNr) && S.stufen[heldNr] >= abStufe) {
          S.ups[heldNr + "-" + upNr] = true;
          S.stat.upsGekauft = (S.stat.upsGekauft || 0) + 1;
        }
      });
    });
  }

  // Sternenbaum leeren und die ausgegebenen Sternblüten zurückgeben
  function baumZurueck() {
    let zurueck = 0;
    for (const knoten of STERNENBAUM) {
      for (let stufe = 0; stufe < baumStufe(knoten.id); stufe++) zurueck += baumKosten(knoten, stufe);
    }
    S.blueten += zurueck;
    S.baum = {};
    baumAuffrischen();
    return zurueck;
  }

  function baumVoll() {
    for (const knoten of STERNENBAUM) S.baum[knoten.id] = knoten.max;
    baumAuffrischen();
  }

  // Jedes Monster im Buch mindestens einmal besiegt
  function buchVoll() {
    S.stat.buch = S.stat.buch || {};
    LANDSCHAFTEN.forEach((land, nr) => {
      const arten = [...land.monster.map((_, artNr) => artNr), "wache", "boss"];
      for (const art of arten) {
        const schluessel = buchSchluessel(nr, art);
        S.stat.buch[schluessel] = Math.max(1, S.stat.buch[schluessel] || 0);
      }
    });
    S.hoechste = Math.max(S.hoechste, LANDSCHAFTEN.length * 10);
    S.rekord = Math.max(S.rekord, S.hoechste);
  }

  // Ein Glitzer-Monster erscheinen lassen
  function glitzerHolen() {
    neuesMonster();
    if (M.boss) return "Hier steht ein Wächter – erst ein anderes Gebiet wählen";
    const namen = LANDSCHAFTEN[M.li].monster[M.art];
    const name = namen ? { de: namen[0], en: namen[1] } : { de: "?", en: "?" };
    M.glitzer = true;
    M.schatz = false;
    M.name = "✦ " + N(name);
    M.bild = artBild(M.li, M.art);
    ui.monsterNeu();
  }

  // Für Abspann und Urkunde: so tun, als hätte man Nimmerbunt gerade besiegt
  function endeMerken() {
    if (!S.stat.ende) S.stat.ende = { zeit: S.stat.spielzeit || 0, datum: Date.now() };
  }

  // Einen Spielstand (Text) speichern und das Spiel neu laden
  function standLaden(text) {
    localStorage.setItem(SPEICHER, text);
    geloescht = true;   // verhindert, dass beim Neuladen der alte Stand drübergespeichert wird
    location.reload();
  }


  // =====================================================
  //  Die Knöpfe: [Gruppe, Beschriftung, was passiert]
  //  Gibt die Funktion einen Text zurück, wird er als Meldung gezeigt.
  // =====================================================
  const AKTIONEN = [
    ["Gold & Blüten", "+ Gold für 10 Min.", () => goldDazu(goldMinuten(10))],
    ["Gold & Blüten", "+ Gold für 1 Std.", () => goldDazu(goldMinuten(60))],
    ["Gold & Blüten", "Gold × 10", () => { S.stat.gold += S.gold * 9; S.gold *= 10; }],
    ["Gold & Blüten", "Gold auf 0", () => { S.gold = 0; }],
    ["Gold & Blüten", "+ 10 Sternblüten", () => bluetenDazu(10)],
    ["Gold & Blüten", "+ 100 Sternblüten", () => bluetenDazu(100)],
    ["Gold & Blüten", "+ 1000 Sternblüten", () => bluetenDazu(1000)],

    ["Gebiet", "+ 1 Gebiet", () => gebiet(S.hoechste + 1)],
    ["Gebiet", "+ 10 Gebiete", () => gebiet(S.hoechste + 10)],
    ["Gebiet", "Nächster Wächter", () => gebiet(Math.ceil((S.zone + 1) / REGEL.bossAlle) * REGEL.bossAlle)],
    ["Gebiet", "Monster besiegen", () => { if (M && !M.tot) { M.leben = 0; besiegt(); } }],
    ["Gebiet", "Schatzwichtel holen", () => { neuesMonster(); M.schatz = true; M.name = T("Schatzwichtel", "Treasure Sprite"); ui.monsterNeu(); }],
    ["Gebiet", "Glitzer-Monster holen", () => glitzerHolen()],
    ["Gebiet", "Sternenreise jetzt", () => {
      if (reiseBlueten() > 0) sternenreise();
      else return "Noch keine Blüten (erst ab Gebiet " + (REGEL.staubAb + 1) + ")";
    }],

    ["Helden", "Alle Helden + 10", () => heldenPlus(10)],
    ["Helden", "Alle Helden + 100", () => heldenPlus(100)],
    ["Helden", "Alle Verbesserungen", () => alleUps()],
    ["Helden", "Helden zurücksetzen", () => { S.stufen = HELDEN.map(() => 0); S.ups = {}; }],
    ["Helden", "Fähigkeiten bereit", () => { S.faehig = {}; ui.faehigkeiten(); }],

    ["Kleider", "Alle Outfits frei", () => {
      const schrank = kleiderStand();
      for (const outfit of KLEIDER) schrank.frei[outfit.id] = schrank.frei[outfit.id] || Date.now();
      kleider.oeffnen();
    }],
    ["Kleider", "Outfits zurücksetzen", () => { S.kleider = null; kleiderStand(); kleider.anziehen("koch"); }],

    ["Begleiter", "Ei bekommen", () => {
      if (begleiterStand().ei) return "Es liegt schon ein Ei im Nest";
      begleiter.eiGeben(landschaftVon(S.zone) % LANDSCHAFTEN.length);
    }],
    ["Begleiter", "Ei sofort schlüpfen", () => {
      if (!begleiterStand().ei) return "Kein Ei im Nest";
      ui.fensterZu();
      begleiter.schluepfen();
    }],
    ["Begleiter", "Alle Begleiter", () => {
      const stand = begleiterStand();
      for (const tier of BEGLEITER) stand.tiere[tier.id] = stand.tiere[tier.id] || Date.now();
      stand.aktiv = stand.aktiv || BEGLEITER[0].id;
      stand.ei = null;
      begleiter.zeigen();
    }],
    ["Werkstatt", "+10 Zahnräder", () => { S.stat.zahnradExtra = (S.stat.zahnradExtra || 0) + 10; werkstatt.knopfZeigen(); }],
    ["Werkstatt", "Ganze Werkstatt", () => { WERKSTATT.forEach(k => { S.werkstatt[k.id] = k.kosten.length; }); werkstatt.knopfZeigen(); album.pruefen(); kleider.pruefen(); }],
    ["Sternbilder", "Nächstes Sternbild erlauben", () => { S.rekord = Math.max(S.rekord, (sternbilderAnzahl() + 1) * 10 + 1); sternbilder.knopfZeigen(); }],
    ["Sternbilder", "Alle Sternbilder fertig", () => { STERNBILDER.forEach(b => { S.sternbilder[b.id] = S.sternbilder[b.id] || Date.now(); }); sternbilder.knopfZeigen(); ui.alleHelden(); }],
    ["Sternbilder", "Sternbilder zurücksetzen", () => { S.sternbilder = {}; sternbilder.knopfZeigen(); ui.alleHelden(); }],
    ["Werkstatt", "Werkstatt zurücksetzen", () => { S.werkstatt = {}; S.werkstattAus = {}; S.stat.zahnradExtra = 0; werkstatt.knopfZeigen(); }],
    ["Blütenregen", "Blütenregen jetzt", () => { ui.fensterZu(); bluetenregen.starten(); }],
    ["Begleiter", "Begleiter löschen", () => { S.begleiter = { tiere: {}, aktiv: null, ei: null, ohneEi: 0 }; begleiter.zeigen(); }],

    ["Aufträge", "Aufträge fertig", () => {
      // Startwert so zurücksetzen, dass das Ziel genau erreicht ist
      for (const auftrag of auftragStand().liste) {
        if (auftrag && !auftrag.pause) auftrag.start = auftragArt(auftrag).wert() - auftrag.n;
      }
      auftraege.takt();
    }],
    ["Aufträge", "Neue Aufträge", () => { auftragStand().liste = [null, null, null]; auftraege.takt(); }],
    ["Aufträge", "Pause überspringen", () => {
      for (const auftrag of auftragStand().liste) if (auftrag && auftrag.pause) auftrag.pause = 1;
      auftraege.takt();
    }],

    ["Ende", "Zum Endboss (Gebiet 150)", () => gebiet(150)],
    ["Ende", "Abspann zeigen", () => { endeMerken(); ende.abspann(); }],
    ["Ende", "Urkunde zeigen", () => { endeMerken(); ende.urkunde(); }],
    ["Ende", "Ende zurücksetzen", () => { delete S.stat.ende; S.stat.nimmerbunt = 0; }],

    ["Sternenbaum", "Baum zurücksetzen (Blüten zurück)", () => "+" + zahl(baumZurueck()) + " Blüten zurück"],
    ["Sternenbaum", "Baum ganz ausbauen", () => baumVoll()],

    ["Sammeln", "Alle Sticker", () => { for (const sticker of STICKER) S.sticker[sticker.id] = S.sticker[sticker.id] || Date.now(); }],
    ["Sammeln", "Sticker löschen", () => { S.sticker = {}; S.stickerNeu = 0; album.pruefen(); }],
    ["Sammeln", "Sammelbuch komplett", () => buchVoll()],
    ["Sammeln", "+ 1 Std. Spielzeit", () => { S.stat.spielzeit = (S.stat.spielzeit || 0) + 3600; }],
    ["Sammeln", "1 Std. offline", () => { pauseNachrechnen(3600); }],

    ["Einführung", "Einführung fertig", () => { S.einf = Object.fromEntries(EINFUEHRUNG.map(schritt => [schritt.id, true])); }],
    ["Einführung", "Einführung neu", () => { einfuehrung.neuStarten(); }],

    ["Spielstand", "Stand sichern", () => {
      speichern();
      localStorage.setItem(SICHERUNG, JSON.stringify(S));
      return "gesichert";
    }],
    ["Spielstand", "Sicherung laden", () => {
      const gesichert = localStorage.getItem(SICHERUNG);
      if (!gesichert) return "keine Sicherung";
      standLaden(gesichert);
    }],
    ["Spielstand", "Stand kopieren", () => {
      navigator.clipboard?.writeText(JSON.stringify(S));
      return "in die Zwischenablage kopiert";
    }],
    ["Spielstand", "Stand einfügen", () => {
      const text = prompt("Spielstand (JSON) einfügen:");
      if (!text) return;
      try {
        JSON.parse(text);   // nur prüfen, ob es gültig ist
        standLaden(text);
      } catch (e) {
        return "kein gültiger Stand";
      }
    }],
  ];

  // Schalter (Knöpfe, die durch Werte durchschalten): [Text, aktueller Wert, umschalten]
  const SCHALTER = [
    ["Helden-Tempo", () => "×" + DEV.tempo, () => {
      DEV.tempo = { 1: 5, 5: 20, 20: 100, 100: 1 }[DEV.tempo] || 1;          // 1 → 5 → 20 → 100 → 1
    }],
    ["Auto-Klicker", () => DEV.autoKlick ? DEV.autoKlick + "/s" : "aus", () => {
      DEV.autoKlick = { 0: 4, 4: 10, 10: 20, 20: 0 }[DEV.autoKlick] ?? 0;     // aus → 4 → 10 → 20 → aus
    }],
    ["Wächter-Uhr anhalten", () => DEV.unverwundbar ? "an" : "aus", () => {
      DEV.unverwundbar = !DEV.unverwundbar;
    }],
  ];


  // =====================================================
  //  Das Fenster
  // =====================================================

  // Die Zahlen oben im Fenster (alle halbe Sekunde neu)
  function info() {
    const fenster = fensterEl;
    if (!fenster || !fenster.isConnected) return;

    const leben = M ? monsterLeben(M.z) : 0;
    const dps = gesamtDps();
    const klick = klickSchaden();
    const nurHelden = dps > 0 ? (leben / dps).toFixed(1) + " s nur Helden" : "–";
    const mitKlicks = (leben / (dps + 4 * klick)).toFixed(1) + " s bei 4 Klicks/s";
    const stand = begleiterStand();
    const aktiv = begleiterAktiv();

    fenster.querySelector("#devInfo").innerHTML = `
      <span>Gebiet</span><b>${S.zone} (höchstes ${S.hoechste}, Rekord ${S.rekord})</b>
      <span>Monster-Leben</span><b>${zahl(leben)} · ${nurHelden} · ${mitKlicks}</b>
      <span>Schaden</span><b>${zahl(dps)}/s · Klick ${zahl(klick)} · Krit ${Math.round(kritChance() * 100)} %</b>
      <span>Gold</span><b>${zahl(S.gold)} · Faktor ×${goldFaktor().toFixed(2)}</b>
      <span>Sternblüten</span><b>${zahl(S.blueten)} (gesamt ${zahl(S.stat.bluetenGesamt || 0)}) · Reise gibt ${zahl(reiseBlueten())}</b>
      <span>Sternenbaum</span><b>Schaden ×${(BAUM.alle * BAUM.held).toFixed(2)} · Klick ×${BAUM.klick.toFixed(2)} · Gold ×${BAUM.gold.toFixed(2)} · Preise ×${BAUM.kosten.toFixed(2)} · Wächter +${BAUM.bossZeit} s</b>
      <span>Sticker</span><b>${stickerAnzahl()} / ${STICKER.length} (×${stickerFaktor().toFixed(2)}) · Buch ${buch.gesamt().hat} / ${buch.gesamt().alle}</b>
      <span>Begleiter</span><b>${begleiterAnzahl()} / ${BEGLEITER.length} · aktiv ${aktiv ? N(aktiv) : "–"} · Ei ${stand.ei ? "noch " + stand.ei.noch : "–"} · Wächter ohne Ei ${stand.ohneEi}</b>
      <span>Spielzeit</span><b>${dauer(S.stat.spielzeit || 0)} · Reisen ${S.stat.reisen}</b>`;

    fenster.querySelectorAll(".devSchalter").forEach((knopf, nr) => {
      knopf.querySelector("b").textContent = SCHALTER[nr][1]();
    });
  }

  function oeffnen() {
    // Eine Überschrift pro Gruppe, darunter ihre Knöpfe
    const gruppen = [...new Set(AKTIONEN.map(aktion => aktion[0]))];
    let knoepfe = "";
    for (const gruppe of gruppen) {
      let reihe = "";
      AKTIONEN.forEach((aktion, nr) => {
        if (aktion[0] === gruppe) reihe += `<button class="knopf klein" data-i="${nr}">${aktion[1]}</button>`;
      });
      knoepfe += `<h3>${gruppe}</h3><div class="devReihe">${reihe}</div>`;
    }

    const schalter = SCHALTER.map(s => `<button class="knopf klein devSchalter">${s[0]}: <b></b></button>`).join("");
    const inhalt = `<div class="statListe" id="devInfo"></div>
      <h3>Schalter</h3><div class="devReihe">${schalter}</div>
      <h3>Gebiet springen</h3><div class="devReihe"><input id="devZone" type="number" min="1" max="9999" value="${S.hoechste}"><button class="knopf klein" id="devSprung">Hin!</button></div>
      ${knoepfe}`;

    fensterEl = ui.fenster(`${ICON("formel")} Dev-Menü`, inhalt);
    fensterEl.classList.add("devFenster");

    fensterEl.querySelectorAll("[data-i]").forEach(knopf => {
      knopf.onclick = () => {
        const aktion = AKTIONEN[knopf.dataset.i];
        const antwort = aktion[2]();
        fertig(typeof antwort === "string" ? antwort : aktion[1]);
      };
    });
    fensterEl.querySelectorAll(".devSchalter").forEach((knopf, nr) => {
      knopf.onclick = () => { SCHALTER[nr][2](); info(); };
    });
    fensterEl.querySelector("#devSprung").onclick = () => {
      gebiet(Number(fensterEl.querySelector("#devZone").value));
      fertig("Gebiet " + S.zone);
    };
    info();
  }


  // ----- Beim Spielstart -----
  function aufbauen() {
    const mitDevAdresse = /[?&]dev\b/.test(location.search);
    if (!DEV_KNOPF && !mitDevAdresse) return;   // normale Spieler: nichts tun

    // Taste F9
    addEventListener("keydown", e => {
      if (e.key === "F9") { e.preventDefault(); oeffnen(); }
    });

    // DEV-Knopf oben
    const knopf = el("button", "knopf rund", "<b>DEV</b>");
    knopf.id = "knopfDev";
    knopf.title = "Dev-Menü (F9)";
    knopf.setAttribute("aria-label", "Dev-Menü");
    knopf.onclick = oeffnen;
    document.querySelector(".kopfKnoepfe").appendChild(knopf);

    setInterval(info, 500);
  }

  return { aufbauen, oeffnen };
})();
