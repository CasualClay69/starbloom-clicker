"use strict";
// =====================================================
//  STARBLOOM CLICKER – Wichtelwerkstatt (Automatik-Baum)
//
//  Worum geht es?
//    Mit jedem eigenen Klick kommt man dem nächsten Zahnrad näher. Zahnräder gibt man in der
//    Wichtelwerkstatt aus (Knopf oben rechts auf der Bühne). Jeder Knoten ist ein kleiner Wichtel,
//    der eine Aufgabe übernimmt: klopfen, Fähigkeiten zaubern, Helden kaufen, Blütenregen fangen …
//    Ist die Werkstatt voll, läuft alles von selbst.
//
//  Zahnräder:
//    Zahnrad Nr. n gibt es ab zahnradKlicks(n) eigenen Klicks (S.stat.klicks).
//    Klicks von Wichteln und Fähigkeiten zählen nicht mit (siehe klick() in spiel.js).
//    Die Zahnräder werden nicht gespeichert, sondern immer ausgerechnet:
//      verdient (aus den Klicks) − ausgegeben (alle gelernten Stufen)
//
//  Im Spielstand (bleibt bei der Sternenreise):
//    S.werkstatt    – id → gelernte Stufe
//    S.werkstattAus – id → true, wenn der Wichtel gerade Pause macht (vom Spieler ausgeschaltet)
//
//  Die Knoten (Name, Preise, Position) stehen in WERKSTATT (daten.js).
// =====================================================

const WERKSTATT_KLICKS = 17;       // Zahnrad n gibt es ab 17 × n^1,5 Klicks
const REISE_WARTEN = 180;          // Reisewichtel: so viele Sekunden ohne neues Gebiet
const HELD_KAEUFE_MAX = 25;        // Kaufwichtel: höchstens so viele Stufen auf einmal


// ----- Hilfen, die auch andere Dateien benutzen -----

// Ab wie vielen Klicks es Zahnrad Nr. n gibt
function zahnradKlicks(n) {
  return Math.round(WERKSTATT_KLICKS * Math.pow(n, 1.5));
}

// Wie viele Zahnräder man mit seinen Klicks schon verdient hat
function zahnraederVerdient() {
  const klicks = (S.stat && S.stat.klicks) || 0;
  let n = Math.max(0, Math.floor(Math.pow(klicks / WERKSTATT_KLICKS, 2 / 3)) - 1);
  while (zahnradKlicks(n + 1) <= klicks) n++;
  return n + ((S.stat && S.stat.zahnradExtra) || 0);   // zahnradExtra: nur Dev-Menü
}

function werkstattStufe(id) {
  return (S.werkstatt && S.werkstatt[id]) || 0;
}

function werkstattMax(knoten) {
  return knoten.kosten.length;
}

// Alle schon ausgegebenen Zahnräder
function zahnraederAusgegeben() {
  let summe = 0;
  for (const knoten of WERKSTATT) {
    for (let i = 0; i < werkstattStufe(knoten.id); i++) summe += knoten.kosten[i];
  }
  return summe;
}

// Zahnräder, die man gerade ausgeben kann
function zahnraeder() {
  return Math.max(0, zahnraederVerdient() - zahnraederAusgegeben());
}

// Alle gelernten Stufen (für Sticker, Kleiderschrank und "Weg zu 100 %")
function werkstattStufenGesamt() {
  return WERKSTATT.reduce((summe, knoten) => summe + Math.min(werkstattMax(knoten), werkstattStufe(knoten.id)), 0);
}

function werkstattStufenMax() {
  return WERKSTATT.reduce((summe, knoten) => summe + werkstattMax(knoten), 0);
}

// Darf man den Knoten lernen? (Der Knoten davor braucht mindestens Stufe 1.)
function werkstattOffen(knoten) {
  return !knoten.vor || werkstattStufe(knoten.vor) > 0;
}

// Preis der nächsten Stufe (Infinity, wenn schon voll)
function werkstattPreis(knoten) {
  const stufe = werkstattStufe(knoten.id);
  return stufe < werkstattMax(knoten) ? knoten.kosten[stufe] : Infinity;
}

// Eine Stufe lernen. Gibt false zurück, wenn es nicht geht.
function werkstattKaufen(id) {
  const knoten = WERKSTATT.find(k => k.id === id);
  if (!knoten || !werkstattOffen(knoten) || werkstattStufe(id) >= werkstattMax(knoten) || zahnraeder() < werkstattPreis(knoten)) return false;
  S.werkstatt = S.werkstatt || {};
  S.werkstatt[id] = werkstattStufe(id) + 1;
  speichern();
  return true;
}

// Arbeitet der Wichtel gerade? (gelernt und nicht in Pause)
function werkstattAn(id) {
  return werkstattStufe(id) > 0 && !(S.werkstattAus && S.werkstattAus[id]);
}


const werkstatt = (() => {
  let gewaehlt = "klick";     // welcher Knoten im Fenster angeklickt ist
  let fensterEl = null;
  let letzteVerdient = null;  // um "+1 Zahnrad" zu melden
  let heldUhr = 0;            // Kaufwichtel: Sekunden seit dem letzten Einkauf
  let sekundenUhr = 0;        // für Dinge, die nur einmal pro Sekunde passieren
  let letzteHoechste = 0, seitFortschritt = 0;   // Reisewichtel: wann zuletzt ein neues Gebiet aufging

  const AST_FARBE = { kampf: "#ffb3a8", kauf: "#ffe27a", helfer: "#b9f0c8" };
  const TAKT = 0.25;          // Sekunden zwischen zwei Takten

  function knotenMitId(id) {
    return WERKSTATT.find(knoten => knoten.id === id);
  }

  // Beschreibung bei Stufe "stufe"
  function text(knoten, stufe) {
    const wert = knoten.werte ? knoten.werte[stufe - 1] : stufe;
    return T(knoten.textDe(wert), knoten.textEn(wert));
  }

  //   "zu" – Knoten davor fehlt · "voll" · "kaufbar" · "offen" (zu wenig Zahnräder)
  function zustand(knoten) {
    if (!werkstattOffen(knoten)) return "zu";
    if (werkstattStufe(knoten.id) >= werkstattMax(knoten)) return "voll";
    if (zahnraeder() >= werkstattPreis(knoten)) return "kaufbar";
    return "offen";
  }

  function etwasKaufbar() {
    return WERKSTATT.some(knoten => zustand(knoten) === "kaufbar");
  }


  // =====================================================
  //  Die Wichtel bei der Arbeit
  // =====================================================

  // Zauberwichtel: die ersten n Fähigkeiten benutzen, sobald sie bereit sind
  function zaubern() {
    if (!werkstattAn("zauber") || !M || M.tot) return;
    const jetzt = Date.now();
    FAEHIGKEITEN.slice(0, werkstattStufe("zauber")).forEach(faehigkeit => {
      const stand = S.faehig[faehigkeit.id] || {};
      if (faehigFrei(faehigkeit) && !(stand.bereitAb > jetzt)) faehigNutzen(faehigkeit.id);
    });
  }

  // Wegweiser: nach einer Niederlage gegen einen Wächter wieder vorwärts
  function wegweisen() {
    if (!werkstattAn("weg") || S.vorwaerts || !wegVerlorenAb) return;
    const warten = knotenMitId("weg").werte[werkstattStufe("weg") - 1];
    if ((S.stat.spielzeit || 0) - wegVerlorenAb < warten) return;
    wegVerlorenAb = 0;
    S.vorwaerts = true;
    if (S.zone < S.hoechste && M && !M.boss) wechsleZone(S.hoechste);
    ui.zonen();
    ui.meldung(`${ICON("flagge")}<span>${T("Der Wegweiser-Wichtel versucht es noch einmal!", "The Pathfinder Sprite gives it another try!")}</span>`, "gut");
  }

  // Bis zu welchem Helden man kaufen kann: alle, die man hat, plus der nächste
  function heldenBis() {
    let anzahl = 0;
    while (anzahl < HELDEN.length && S.stufen[anzahl] > 0) anzahl++;
    return Math.min(HELDEN.length - 1, anzahl);
  }

  // Kaufwichtel: immer die Heldenstufe kaufen, die am meisten Schaden pro Gold bringt
  function heldenKaufen() {
    if (!werkstattAn("held")) return;
    heldUhr += TAKT;
    const abstand = knotenMitId("held").werte[werkstattStufe("held") - 1];
    if (heldUhr < abstand) return;
    heldUhr = 0;

    const staerke = () => gesamtDps() + 4 * klickSchaden();
    const gekauft = new Set();
    for (let runde = 0; runde < HELD_KAEUFE_MAX; runde++) {
      const vorher = staerke();
      let bester = -1, besterWert = 0;
      for (let nr = 0; nr <= heldenBis(); nr++) {
        const preis = heldKostenN(HELDEN[nr], S.stufen[nr], 1);
        if (preis > S.gold) continue;
        S.stufen[nr]++;                                   // ausprobieren ...
        const wert = (staerke() - vorher) / preis || 1e-30;   // Helden ohne Schaden (noch) trotzdem kaufen
        S.stufen[nr]--;                                   // ... und zurücknehmen
        if (wert > besterWert) { besterWert = wert; bester = nr; }
      }
      if (bester < 0) break;
      S.gold -= heldKostenN(HELDEN[bester], S.stufen[bester], 1);
      S.stufen[bester]++;
      S.stat.stufenGekauft = (S.stat.stufenGekauft || 0) + 1;
      gekauft.add(bester);
    }
    if (gekauft.size) {
      gekauft.forEach(nr => ui.held(nr));
      ui.alleHelden();
      ui.faehigkeiten();
    }
  }

  // Bastelwichtel: die günstigste Verbesserung kaufen, sobald das Gold reicht
  function verbesserungKaufen() {
    if (!werkstattAn("ups")) return;
    let wahl = null, wahlPreis = Infinity;
    HELDEN.forEach((held, heldNr) => {
      held.ups.forEach(([abStufe], upNr) => {
        if (upAktiv(heldNr, upNr) || S.stufen[heldNr] < abStufe) return;
        const preis = upgradePreis(held, abStufe);
        if (preis < wahlPreis) { wahl = [heldNr, upNr]; wahlPreis = preis; }
      });
    });
    if (wahl && wahlPreis <= S.gold) upKaufen(wahl[0], wahl[1]);
  }

  // Botenwichtel: geschaffte Aufträge abholen
  function auftraegeAbholen() {
    if (!werkstattAn("auftrag")) return;
    auftragStand().liste.forEach((auftrag, platz) => {
      if (auftragGeschafft(auftrag)) auftraege.abholen(platz);
    });
  }

  // Gärtnerwichtel: die günstigste Stufe im Sternenbaum lernen
  function baumLernen() {
    if (!werkstattAn("baum")) return;
    const frei = STERNENBAUM
      .filter(knoten => baumOffen(knoten) && baumStufe(knoten.id) < knoten.max && baumPreis(knoten) <= S.blueten)
      .sort((a, b) => baumPreis(a) - baumPreis(b));
    if (!frei.length) return;
    baumKaufen(frei[0].id);
    ui.alleHelden();
    sternenbaum.zeichnen();
  }

  // Reisewichtel: Sternenreise, wenn es lange nicht weitergeht und sie sich lohnt
  function reisen() {
    const zeit = S.stat.spielzeit || 0;
    if (S.hoechste !== letzteHoechste) { letzteHoechste = S.hoechste; seitFortschritt = zeit; }
    if (!werkstattAn("reise") || zeit - seitFortschritt < REISE_WARTEN) return;
    if (document.querySelector(".overlay")) return;   // nicht mitten in einem Fenster
    const neu = reiseBlueten();
    if (neu <= 0 || neu < Math.max(1, (S.stat.bluetenGesamt || 0) * 0.25)) return;
    seitFortschritt = zeit;
    sternenreise();
    ui.meldung(`${ICON("reise")}<span>${T("Der Reisewichtel hat eine Sternenreise gestartet!", "The Travel Sprite started a Star Journey!")}</span>`, "gut");
  }

  // Neue Zahnräder melden
  function zahnraederMelden() {
    const verdient = zahnraederVerdient();
    if (letzteVerdient !== null && verdient > letzteVerdient) {
      const neu = verdient - letzteVerdient;
      ui.meldung(`${ICON("zahnrad")}<span>${T(`<b>+${neu} Zahnrad</b> für deine Klicks! Ab in die Wichtelwerkstatt.`, E`<b>+${neu} gear</b> for your taps! Off to the Sprite Workshop.`)}</span>`, "gut stickerMeldung");
    }
    letzteVerdient = verdient;
  }

  function takt() {
    knopfZeigen();
    if (!S) return;
    zaubern();
    heldenKaufen();
    sekundenUhr += TAKT;
    if (sekundenUhr >= 1) {
      sekundenUhr = 0;
      zahnraederMelden();
      wegweisen();
      verbesserungKaufen();
      auftraegeAbholen();
      baumLernen();
      reisen();
      if (fensterEl && fensterEl.isConnected) zeichnen();
    }
  }


  // =====================================================
  //  Das Fenster
  // =====================================================
  function linienZeichnen() {
    let svg = "";
    for (const knoten of WERKSTATT) {
      if (!knoten.vor) continue;
      const davor = knotenMitId(knoten.vor);
      svg += `<line x1="${davor.x}" y1="${davor.y}" x2="${knoten.x}" y2="${knoten.y}" class="${werkstattStufe(davor.id) > 0 ? "an" : ""}"/>`;
    }
    return svg;
  }

  function knotenZeichnen() {
    let html = "";
    for (const knoten of WERKSTATT) {
      const z = zustand(knoten);
      const pause = werkstattStufe(knoten.id) > 0 && !werkstattAn(knoten.id);
      html += `<button class="baumKnoten ${z}${knoten.id === gewaehlt ? " gewaehlt" : ""}${pause ? " pause" : ""}" data-id="${knoten.id}" style="left:${knoten.x}%;top:${knoten.y}%;--f:${AST_FARBE[knoten.ast]}" aria-label="${N(knoten)}">
        ${ICON(z === "zu" ? "schloss" : knoten.icon)}<span class="baumStufe">${werkstattStufe(knoten.id)}/${werkstattMax(knoten)}</span></button>`;
    }
    return html;
  }

  function infoZeichnen(knoten) {
    const stufe = werkstattStufe(knoten.id);
    const z = zustand(knoten);
    const an = werkstattAn(knoten.id);

    const jetzt = stufe > 0
      ? `${T("Jetzt", "Now")}: <b>${text(knoten, stufe)}</b><br><span class="wsStatus ${an ? "an" : "aus"}">${an ? T("Arbeitet gerade", "Working") : T("Macht Pause", "Taking a break")}</span>`
      : T("Noch nicht in der Werkstatt.", "Not in the workshop yet.");
    const naechste = stufe < werkstattMax(knoten)
      ? `<br>${stufe > 0 ? T("Nächste Stufe", "Next level") : T("Kann dann", "Will be able to")}: <b>${text(knoten, stufe + 1)}</b>`
      : `<br><b>${T("Ganz ausgebaut!", "Fully upgraded!")}</b>`;

    let unten = "";
    if (z === "zu") {
      unten = `<p class="baumHinweis">${ICON("schloss")} ${T(`Hole zuerst „${N(knotenMitId(knoten.vor))}“.`, E`Get “${N(knotenMitId(knoten.vor))}” first.`)}</p>`;
    } else if (stufe < werkstattMax(knoten)) {
      unten = `<button class="knopf haupt" id="wsKauf" ${z === "kaufbar" ? "" : "disabled"}>${stufe > 0 ? T("Verbessern für", "Upgrade for") : T("Holen für", "Get for")} ${ICON("zahnrad")} ${werkstattPreis(knoten)}</button>`;
    }
    if (stufe > 0) {
      unten += ` <button class="knopf" id="wsSchalter">${an ? T("Pause machen", "Take a break") : T("Wieder an", "Turn back on")}</button>`;
    }

    return `<div class="baumInfo" style="--f:${AST_FARBE[knoten.ast]}">
        <div class="baumInfoKopf">${ICON(knoten.icon)}<b>${N(knoten)}</b><span>${T("Stufe", "Level")} ${stufe} / ${werkstattMax(knoten)}</span></div>
        <p>${jetzt}${naechste}</p>
        <div class="wsKnoepfe">${unten}</div>
      </div>`;
  }

  function zeichnen() {
    if (!fensterEl || !fensterEl.isConnected) return;
    const knoten = knotenMitId(gewaehlt);
    const verdient = zahnraederVerdient() - ((S.stat && S.stat.zahnradExtra) || 0);
    const klicks = S.stat.klicks || 0;
    const naechstesAb = zahnradKlicks(verdient + 1);
    const vorigesAb = verdient > 0 ? zahnradKlicks(verdient) : 0;
    const anteil = Math.min(1, (klicks - vorigesAb) / (naechstesAb - vorigesAb));

    const inhalt = fensterEl.querySelector(".fensterInhalt");
    // Scrollstand merken (das Fenster wird jede Sekunde neu gezeichnet)
    const scroll = inhalt.scrollTop;
    inhalt.innerHTML = `<div class="baumKopf"><span>${ICON("zahnrad")} ${T("Zahnräder", "Gears")}: <b>${zahl(zahnraeder())}</b></span>
        <span>${T("Werkstatt", "Workshop")}: ${werkstattStufenGesamt()} / ${werkstattStufenMax()}</span></div>
      <div class="wsKlicks"><span>${T("Nächstes Zahnrad", "Next gear")}: ${zahl(klicks)} / ${zahl(naechstesAb)} ${T("Klicks", "taps")}</span>
        <div class="wsBalken"><i style="width:${(anteil * 100).toFixed(1)}%"></i></div>
        <small>${T("Zahnräder verdienst du mit deinen eigenen Klicks.", "You earn gears with your own taps.")}</small></div>
      <div class="baumFlaeche"><svg class="baumLinien" viewBox="0 0 100 100" preserveAspectRatio="none">${linienZeichnen()}</svg>${knotenZeichnen()}</div>${infoZeichnen(knoten)}`;
    inhalt.scrollTop = scroll;

    inhalt.querySelectorAll(".baumKnoten").forEach(knopf => {
      knopf.onclick = () => { gewaehlt = knopf.dataset.id; zeichnen(); };
    });
    const kauf = inhalt.querySelector("#wsKauf");
    if (kauf) kauf.onclick = () => lernen(knoten);
    const schalter = inhalt.querySelector("#wsSchalter");
    if (schalter) schalter.onclick = () => umschalten(knoten);
  }

  function lernen(knoten) {
    if (!werkstattKaufen(knoten.id)) return;
    ton.frei();
    album.pruefen();
    kleider.pruefen();
    zeichnen();
    knopfZeigen();
    const knopf = fensterEl && fensterEl.querySelector(`.baumKnoten[data-id="${knoten.id}"]`);
    if (knopf) knopf.classList.add("gelernt");
  }

  function umschalten(knoten) {
    S.werkstattAus = S.werkstattAus || {};
    if (S.werkstattAus[knoten.id]) delete S.werkstattAus[knoten.id];
    else S.werkstattAus[knoten.id] = true;
    speichern();
    zeichnen();
  }

  function oeffnen() {
    fensterEl = ui.fenster(`${ICON("zahnrad")} ${T("Wichtelwerkstatt", "Sprite Workshop")}`, "");
    fensterEl.classList.add("baumFenster", "werkstattFenster");
    zeichnen();
  }


  // =====================================================
  //  Knopf oben rechts auf der Bühne
  // =====================================================
  function werkstattBild() {
    const st = `stroke="${TINTE}" stroke-width="3" stroke-linejoin="round"`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8,30 L32,10 L56,30Z" fill="#ff8f8f" ${st}/>
      <rect x="12" y="29" width="40" height="29" rx="3" fill="#ffe1b0" ${st}/>
      <rect x="20" y="40" width="11" height="18" rx="5" fill="#c98a55" ${st}/>
      <circle cx="44" cy="44" r="9" fill="#ffd23d" ${st}/>
      <circle cx="44" cy="44" r="3" fill="#fff6c2" ${st}/>
      <path d="M44,31v4 M44,53v4 M31,44h4 M53,44h4 M35,35l3,3 M50,50l3,3 M53,35l-3,3 M38,50l-3,3" stroke="${TINTE}" stroke-width="3" stroke-linecap="round"/>
      <path d="M27,12 v-6 h6 v9" fill="#c9b8e0" ${st}/>
    </svg>`;
  }

  function knopfZeigen() {
    let knopf = $("werkstattKnopf");
    const sichtbar = zahnraederVerdient() > 0 || werkstattStufenGesamt() > 0;
    if (!sichtbar) { if (knopf) knopf.remove(); return; }
    if (!knopf) {
      knopf = el("button", "", "");
      knopf.id = "werkstattKnopf";
      knopf.onpointerdown = e => e.stopPropagation();   // kein Treffer aufs Monster dahinter
      knopf.onclick = oeffnen;
      knopf.title = T("Wichtelwerkstatt", "Sprite Workshop");
      $("buehne").appendChild(knopf);
    }
    const bereit = etwasKaufbar();
    knopf.classList.toggle("bereit", bereit);
    const schild = `${ICON("zahnrad")}${zahl(zahnraeder())}`;
    const neu = werkstattBild() + `<b>${schild}</b>`;
    if (knopf.innerHTML !== neu) knopf.innerHTML = neu;
  }

  function aufbauen() {
    S.werkstatt = S.werkstatt || {};
    S.werkstattAus = S.werkstattAus || {};
    letzteVerdient = zahnraederVerdient();
    letzteHoechste = S.hoechste;
    seitFortschritt = S.stat.spielzeit || 0;
    knopfZeigen();
    setInterval(takt, TAKT * 1000);
  }

  return { aufbauen, oeffnen, zeichnen, knopfZeigen, takt, etwasKaufbar };
})();
