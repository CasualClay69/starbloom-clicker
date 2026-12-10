"use strict";
// =====================================================
//  STARBLOOM CLICKER – Pippas Aufträge
//
//  Worum geht es?
//    Ab Gebiet 12 steht links neben dem Gebietsnamen Pippas Brett. Daran hängen drei kleine Aufträge,
//    z. B. "Besiege 40 Monster". Geschafft → im Fenster "Abholen" → Belohnung:
//      - Gold (so viel wie ein paar Minuten Spielen)
//      - Sternblüten (erst wenn man schon Sternblüten bekommen kann)
//      - "Ei wärmen" (nur wenn ein Ei im Nest liegt: es schlüpft früher)
//    Danach überlegt sich Pippa 3 Minuten lang einen neuen Auftrag.
//    Gefällt einem ein Auftrag nicht, kann man ihn "tauschen" (auch dann wartet man 3 Minuten).
//
//  Gespeichert in S.auftraege = { liste: [Auftrag, Auftrag, Auftrag], erledigt: Anzahl }
//    Ein Auftrag:      { art: "kills", n: 40, start: Zählerstand beim Annehmen, lohn: "gold" }
//    Ein leerer Platz: { pause: Zeitpunkt, an dem der neue Auftrag kommt, ohne: Art, die nicht wiederkommen soll }
//
//  Balancing: reise-sim.js rechnet mit etwa 12 Aufträgen pro Stunde (AUFTRAG_ANTEIL muss dort gleich sein).
// =====================================================
const AUFTRAG_FREI_AB = 12;      // das Brett erscheint ab diesem Rekord-Gebiet
const AUFTRAG_PAUSE = 180;       // Sekunden, bis an einem freien Platz ein neuer Auftrag hängt
const AUFTRAG_ANTEIL = 0.015;    // Sternblüten-Belohnung = dieser Anteil einer Sternenreise auf Rekordhöhe
const AUFTRAG_GOLD_MIN = 2;      // Gold-Belohnung = so viele Minuten Gold im höchsten Gebiet
const AUFTRAG_EI = 20;           // "Ei wärmen": so viele Monster weniger bis zum Schlüpfen

// Die Arten von Aufträgen
//   wert() – der Zähler, der steigen soll
//   n      – wie viel (wächst mit der Zahl erledigter Aufträge), max – höchstens so viel
//   geht() – nur anbieten, wenn das gerade möglich ist (z. B. erst, wenn man eine Fähigkeit hat)
//   de/en  – der Text, n = die Menge
const AUFTRAG_ARTEN = [
  { id: "kills", icon: "schwert", n: 40, wert: () => S.stat.kills,
    de: n => `Besiege ${zahl(n)} Monster`, en: n => E`Defeat ${zahl(n)} monsters` },
  { id: "klicks", icon: "faust", n: 150, wert: () => S.stat.klicks,
    de: n => `Tippe ${zahl(n)}-mal aufs Monster`, en: n => E`Tap the monster ${zahl(n)} times` },
  { id: "waechter", icon: "krone", n: 2, max: 4, wert: () => S.stat.bosse,
    de: n => `Besiege ${n} Wächter`, en: n => E`Defeat ${n} guardians` },
  { id: "schatz", icon: "klee", n: 1, max: 2, wert: () => S.stat.schaetze,
    de: n => n === 1 ? "Fange einen Schatzwichtel" : `Fange ${n} Schatzwichtel`,
    en: n => n === 1 ? tr("Catch a treasure sprite") : E`Catch ${n} treasure sprites` },
  { id: "faehig", icon: "sternschnuppe", n: 2, max: 4, wert: () => S.stat.faehigGenutzt || 0,
    geht: () => FAEHIGKEITEN.some(faehigFrei),
    de: n => `Setze ${n}-mal eine Fähigkeit ein`, en: n => E`Use a skill ${n} times` },
  { id: "stufen", icon: "schild", n: 20, wert: () => S.stat.stufenGekauft || 0,
    de: n => `Kaufe ${zahl(n)} Heldenstufen`, en: n => E`Buy ${zahl(n)} hero levels` },
  { id: "ups", icon: "funkel", n: 2, max: 3, wert: () => S.stat.upsGekauft || 0,
    geht: () => HELDEN.some((held, heldNr) => held.ups.some((_, upNr) => !upAktiv(heldNr, upNr))),   // noch nicht alle gekauft
    de: n => `Kaufe ${n} Verbesserungen`, en: n => E`Buy ${n} upgrades` },
  { id: "gebiete", icon: "flagge", n: 4, max: 8, wert: () => S.stat.gebieteFrei || 0,
    de: n => `Schalte ${n} neue Gebiete frei`, en: n => E`Unlock ${n} new zones` },
];


// ----- Hilfen, die auch andere Dateien benutzen -----

// Die Aufträge aus dem Spielstand (bei Bedarf neu anlegen)
function auftragStand() {
  if (!S.auftraege) S.auftraege = { liste: [null, null, null], erledigt: 0 };
  return S.auftraege;
}

// Die Art eines Auftrags (aus AUFTRAG_ARTEN)
function auftragArt(auftrag) {
  return AUFTRAG_ARTEN.find(art => art.id === auftrag.art);
}

// Ist der Auftrag geschafft? (Zähler ist seit dem Annehmen um n gestiegen)
function auftragGeschafft(auftrag) {
  if (!auftrag || auftrag.pause) return false;
  return auftragArt(auftrag).wert() - auftrag.start >= auftrag.n;
}

// Wie viele Aufträge gerade abgeholt werden können (Zahl am Brett)
function auftraegeFertig() {
  return auftragStand().liste.filter(auftragGeschafft).length;
}


const auftraege = (() => {
  let offen = false;   // ist das Auftrags-Fenster gerade offen?

  function frei() {
    return S.rekord >= AUFTRAG_FREI_AB;
  }

  function neuePause(ohneArt) {
    return { pause: Date.now() + AUFTRAG_PAUSE * 1000, ohne: ohneArt };
  }


  // =====================================================
  //  Belohnungen
  // =====================================================

  // Sternblüten: ein kleiner Teil von dem, was eine Sternenreise gerade bringen würde
  function bluetenLohn() {
    return Math.max(1, Math.floor(sternenstaubFuer(S.rekord - 1) * BAUM.ernte * AUFTRAG_ANTEIL));
  }

  // Gold: so viel, wie man in ein paar Minuten im höchsten Gebiet bekommt
  function goldLohn() {
    const gebiet = Math.max(1, S.hoechste - (istBoss(S.hoechste) ? 1 : 0));   // nicht das Wächter-Gebiet
    const sekunden = AUFTRAG_GOLD_MIN * 60;
    const monster = Math.max(1, Math.min(sekunden * 3, sekunden * gesamtDps() / monsterLeben(gebiet)));
    return Math.max(10, monster * monsterGold(gebiet) * goldFaktor());
  }

  function lohnText(auftrag) {
    if (auftrag.lohn === "blueten") return `${ICON("bluete")} <b>+${zahl(bluetenLohn())}</b>`;
    if (auftrag.lohn === "ei") return `${ICON("ei")} <b>${T("Ei wärmen", "Warm the egg")}</b>`;
    return `${ICON("muenze")} <b>+${zahl(goldLohn())}</b>`;
  }

  // Eine Belohnungsart auslosen. Jede hat ein Gewicht: Gold 45, Sternblüten 38, Ei 25.
  function lohnAuslosen() {
    const moeglich = [["gold", 45]];
    if (S.rekord > REGEL.staubAb) moeglich.push(["blueten", 38]);
    if (begleiterStand().ei) moeglich.push(["ei", 25]);

    const summe = moeglich.reduce((s, [, gewicht]) => s + gewicht, 0);
    let zufallsWert = Math.random() * summe;
    for (const [lohn, gewicht] of moeglich) {
      zufallsWert -= gewicht;
      if (zufallsWert < 0) return lohn;
    }
    return "gold";
  }


  // =====================================================
  //  Neuer Auftrag
  // =====================================================
  //  ohneArt: diese Art nicht nehmen (nach dem Tauschen soll nicht derselbe Auftrag wiederkommen)
  function neuerAuftrag(ohneArt) {
    const stand = auftragStand();
    const schonDa = stand.liste.filter(a => a && !a.pause).map(a => a.art);

    // Eine Art auslosen, die noch nicht am Brett hängt und gerade möglich ist
    const moeglich = AUFTRAG_ARTEN.filter(art =>
      !schonDa.includes(art.id) && art.id !== ohneArt && (!art.geht || art.geht())
    );
    const art = moeglich[Math.floor(Math.random() * moeglich.length)] || AUFTRAG_ARTEN[0];

    // Die Menge wird langsam mehr: alle 12 erledigten Aufträge +50 %, höchstens ×3
    const mal = 1 + Math.min(2, Math.floor(stand.erledigt / 12) * 0.5);
    const n = Math.min(art.max || Infinity, Math.round(art.n * mal));

    return { art: art.id, n, start: art.wert(), lohn: lohnAuslosen() };
  }


  // =====================================================
  //  Jede Sekunde
  // =====================================================
  function takt() {
    if (!frei()) { knopf(); return; }

    const stand = auftragStand();
    const jetzt = Date.now();

    // Platz für Platz (damit neuerAuftrag die schon vergebenen Arten sieht)
    stand.liste.forEach((auftrag, platz) => {
      // Leerer Platz oder Pause vorbei → neuer Auftrag
      if (!auftrag || (auftrag.pause && auftrag.pause <= jetzt)) {
        stand.liste[platz] = neuerAuftrag(auftrag && auftrag.ohne);
        return;
      }
      // Belohnung "Ei wärmen", aber das Ei ist schon geschlüpft → stattdessen Gold
      if (auftrag.lohn === "ei" && !begleiterStand().ei && !auftragGeschafft(auftrag)) auftrag.lohn = "gold";

      // Gerade geschafft → einmal melden
      if (auftragGeschafft(auftrag) && !auftrag.gemeldet) {
        auftrag.gemeldet = true;
        ui.meldung(`${ICON("auftrag")}<span>${T("<b>Auftrag geschafft!</b> Ab zu Pippas Brett.", "<b>Task done!</b> Off to Pippa's board.")}</span>`, "gut stickerMeldung");
        ton.frei();
      }
    });

    knopf();
    if (offen && document.querySelector(".auftragFenster")) zeichnen();
    else offen = false;
  }


  // =====================================================
  //  Abholen und Tauschen
  // =====================================================
  function abholen(platz) {
    const stand = auftragStand();
    const auftrag = stand.liste[platz];
    if (!auftragGeschafft(auftrag)) return;

    let text;
    if (auftrag.lohn === "blueten") {
      const blueten = bluetenLohn();
      S.blueten += blueten;
      S.stat.bluetenGesamt = (S.stat.bluetenGesamt || 0) + blueten;
      text = T(`+${zahl(blueten)} Sternblüten`, E`+${zahl(blueten)} Starblooms`);
    } else if (auftrag.lohn === "ei" && begleiterStand().ei) {
      const ei = begleiterStand().ei;
      ei.noch = Math.max(1, ei.noch - AUFTRAG_EI);
      begleiter.zeigen();
      text = T(`Das Ei ist schön warm – noch ${ei.noch} Monster!`, E`The egg is nice and warm – ${ei.noch} more monsters!`);
    } else {
      const gold = goldLohn();
      S.gold += gold;
      S.stat.gold += gold;
      text = T(`+${zahl(gold)} Gold`, E`+${zahl(gold)} gold`);
    }

    stand.erledigt++;
    S.stat.auftraege = (S.stat.auftraege || 0) + 1;
    stand.liste[platz] = neuePause();

    ton.kauf();
    speichern();
    ui.meldung(`${ICON("auftrag")}<span>${T("Danke!", "Thanks!")} <b>${text}</b></span>`, "gut stickerMeldung");
    zeichnen();
    knopf();
  }

  function tauschen(platz) {
    const stand = auftragStand();
    const auftrag = stand.liste[platz];
    if (!auftrag || auftrag.pause || auftragGeschafft(auftrag)) return;
    stand.liste[platz] = neuePause(auftrag.art);
    zeichnen();
    knopf();
  }


  // =====================================================
  //  Das Fenster
  // =====================================================

  // Restzeit eines leeren Platzes in Sekunden
  function restZeit(auftrag) {
    return auftrag ? Math.max(0, (auftrag.pause - Date.now()) / 1000) : 0;
  }

  // Eine Karte: entweder "Pippa denkt sich etwas aus" (Pause) oder ein Auftrag mit Balken
  function karte(auftrag, platz) {
    if (!auftrag || auftrag.pause) {
      return `<div class="auftragKarte wartet"><div class="auftragIcon">${ICON("uhr")}</div>
        <div class="auftragText"><b>${T("Pippa denkt sich etwas aus …", "Pippa is thinking of something …")}</b><small>${T("Neuer Auftrag in", "New task in")} <span class="auftragUhr">${dauer(restZeit(auftrag))}</span></small></div></div>`;
    }

    const art = auftragArt(auftrag);
    const stand = Math.min(auftrag.n, art.wert() - auftrag.start);
    const fertig = stand >= auftrag.n;
    const knopfHtml = fertig
      ? `<button class="knopf haupt" data-abholen="${platz}">${T("Abholen", "Collect")}</button>`
      : `<button class="knopf klein" data-tauschen="${platz}" title="${T("Anderen Auftrag holen (Pippa braucht dann kurz)", "Get a different task (Pippa needs a moment)")}">${T("Tauschen", "Swap")}</button>`;

    return `<div class="auftragKarte${fertig ? " fertig" : ""}"><div class="auftragIcon">${ICON(art.icon)}</div>
      <div class="auftragText"><b>${T(art.de(auftrag.n), art.en(auftrag.n))}</b>
        <div class="auftragBalken"><span style="width:${(stand / auftrag.n * 100).toFixed(1)}%"></span><em>${zahl(Math.max(0, stand))} / ${zahl(auftrag.n)}</em></div>
        <span class="auftragLohn">${T("Belohnung", "Reward")}: ${lohnText(auftrag)}</span></div>
      ${knopfHtml}</div>`;
  }

  // Das Fenster nur neu zeichnen, wenn sich wirklich etwas geändert hat –
  // sonst würde ein Tippen auf "Abholen" manchmal verloren gehen. Die Uhren laufen extra weiter.
  let letzterStempel = "";
  function zeichnen() {
    const fenster = document.querySelector(".auftragFenster");
    if (!fenster) return;
    const stand = auftragStand();

    // Ein "Stempel" aus allem, was man sieht. Gleicher Stempel = nichts Neues.
    const sichtbar = stand.liste.map(a => !a || a.pause ? "p" : [a.art, a.lohn, Math.min(a.n, auftragArt(a).wert() - a.start)]);
    const stempel = SPRACHE + stand.erledigt + JSON.stringify(sichtbar);

    if (stempel === letzterStempel && fenster.querySelector(".auftragListe")) {
      // Nur die Uhren der wartenden Plätze weiterzählen
      const wartende = stand.liste.filter(a => !a || a.pause);
      fenster.querySelectorAll(".auftragUhr").forEach((uhr, nr) => {
        uhr.textContent = dauer(restZeit(wartende[nr]));
      });
      return;
    }
    letzterStempel = stempel;

    const schonErledigt = stand.erledigt === 1
      ? T("Schon 1 Auftrag erledigt.", "1 task done so far.")
      : T(`Schon ${zahl(stand.erledigt)} Aufträge erledigt.`, E`${zahl(stand.erledigt)} tasks done so far.`);

    fenster.querySelector(".fensterInhalt").innerHTML = `<div class="auftragKopf"><div class="auftragPippa">${heldSvg(HELDEN[0])}</div>
        <p>${T("Hilfst du mir? Für jeden Auftrag gibt es eine Belohnung!", "Will you help me? Every task has a reward!")}</p></div>
      <div class="auftragListe">${stand.liste.map(karte).join("")}</div>
      <p class="hinweis">${schonErledigt}</p>`;
  }

  // Klick auf "Abholen" oder "Tauschen"
  function tippen(e) {
    const knopf = e.target.closest("[data-abholen], [data-tauschen]");
    if (!knopf) return;
    if (knopf.dataset.abholen !== undefined) abholen(+knopf.dataset.abholen);
    else tauschen(+knopf.dataset.tauschen);
  }

  function oeffnen() {
    takt();
    const fenster = ui.fenster(`${ICON("auftrag")} ${T("Pippas Aufträge", "Pippa's Tasks")}`, "");
    fenster.classList.add("auftragFenster");

    const inhalt = fenster.querySelector(".fensterInhalt");
    // Schon beim Drücken reagieren (nicht erst beim Loslassen) – das Fenster zeichnet sich ab und zu neu
    inhalt.onpointerdown = e => { if (e.button === 0) tippen(e); };
    // Tastatur (Enter/Leertaste) löst nur "click" aus
    inhalt.onclick = e => { if (e.detail === 0) tippen(e); };

    letzterStempel = "";
    offen = true;
    S.stat.auftragOffen = (S.stat.auftragOffen || 0) + 1;   // für die Einführung
    zeichnen();
  }


  // =====================================================
  //  Das Brett auf der Bühne
  // =====================================================
  //  Links neben dem Gebietsnamen, mit der Zahl der fertigen Aufträge
  function knopf() {
    let brett = $("auftragBrett");
    if (!frei()) {
      if (brett) brett.remove();
      return;
    }
    if (!brett) {
      brett = el("button", "", brettSvg() + `<span class="brettZahl"></span>`);
      brett.id = "auftragBrett";
      brett.title = T("Pippas Aufträge", "Pippa's Tasks");
      brett.setAttribute("aria-label", brett.title);
      brett.onpointerdown = e => e.stopPropagation();   // kein Klick aufs Monster dahinter
      brett.onclick = oeffnen;
      $("buehne").appendChild(brett);
    }
    // Auf Höhe des Gebietsnamens (so verdeckt es weder Begleiter noch Monster)
    brett.style.top = $("gebietName").offsetTop + "px";

    const anzahl = auftraegeFertig();
    brett.querySelector(".brettZahl").textContent = anzahl;
    brett.classList.toggle("fertig", anzahl > 0);
  }

  // Das Brett als Bild: Holzschild mit drei Zetteln und Pinnnadeln
  function brettSvg() {
    const tinte = "#3b2340";
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <rect x="45" y="60" width="10" height="36" rx="3" fill="#a86f45" stroke="${tinte}" stroke-width="3"/>
      <rect x="8" y="10" width="84" height="58" rx="10" fill="#d99a5f" stroke="${tinte}" stroke-width="3.5"/>
      <path d="M12 30 H88 M12 49 H88" stroke="#b97b45" stroke-width="2.5"/>
      <rect x="16" y="18" width="22" height="26" rx="3" fill="#fffaf0" stroke="${tinte}" stroke-width="2.5" transform="rotate(-6 27 31)"/>
      <rect x="40" y="16" width="22" height="28" rx="3" fill="#fff3a6" stroke="${tinte}" stroke-width="2.5" transform="rotate(4 51 30)"/>
      <rect x="64" y="20" width="21" height="25" rx="3" fill="#ffd3e7" stroke="${tinte}" stroke-width="2.5" transform="rotate(-3 74 32)"/>
      <path d="M21 28 H33 M21 34 H31 M45 26 H57 M45 32 H55 M45 38 H56 M68 29 H80 M68 35 H77" stroke="#9a7aa8" stroke-width="2" stroke-linecap="round"/>
      <circle cx="27" cy="19" r="3" fill="#ff5d8f" stroke="${tinte}" stroke-width="1.5"/><circle cx="51" cy="17" r="3" fill="#5aa9ff" stroke="${tinte}" stroke-width="1.5"/><circle cx="74" cy="21" r="3" fill="#6fd16a" stroke="${tinte}" stroke-width="1.5"/>
      <path d="M18 54 L22 62 L82 62 L86 54" fill="none" stroke="#b97b45" stroke-width="2" opacity=".6"/>
    </svg>`;
  }

  // Beim Spielstart
  function aufbauen() {
    setInterval(takt, 1000);
    takt();
  }

  return { aufbauen, oeffnen, abholen, tauschen, takt, neuerAuftrag };
})();
