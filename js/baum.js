"use strict";
// =====================================================
//  STARBLOOM CLICKER – Sternenbaum
//
//  Worum geht es?
//    Bei der Sternenreise bekommt man Sternblüten. Die gibt man hier im Sternenbaum aus.
//    Der Baum besteht aus Knoten (Kreisen). Jeder Knoten hat mehrere Stufen und macht etwas
//    stärker, z. B. "+10 % Gold" oder "Fähigkeiten laden schneller".
//    Ein Knoten geht erst auf, wenn der Knoten davor (k.vor) mindestens Stufe 1 hat.
//    Der Baum bleibt bei jeder Sternenreise erhalten.
//
//  Die Knoten selbst (Name, Preis, Wirkung, Position) stehen in STERNENBAUM (daten.js/formeln.js).
//  Hier ist nur das Fenster zum Anschauen und Lernen.
// =====================================================
const sternenbaum = (() => {
  let gewaehlt = "herz";   // welcher Knoten gerade angeklickt ist (unten steht seine Beschreibung)
  let fensterEl = null;    // das offene Baum-Fenster

  // Jeder Ast des Baums hat seine eigene Farbe
  const AST_FARBE = { herz: "#ff9fcf", kraft: "#ffb3a8", zauber: "#c9b8ff", gold: "#ffe27a" };

  // Bei diesen Knoten-Arten ist der Wert ein Anteil (0,1 = 10 %) und wird als Prozent gezeigt
  const PROZENT_ARTEN = ["alle", "krit", "schatz", "abklingen", "ernte"];


  // ----- Texte für einen Knoten -----

  // Die Zahl, die im Text steht, wenn der Knoten Stufe "stufe" hat
  function anzeigeWert(knoten, stufe) {
    const schoen = x => x.toLocaleString(ORT(), { maximumFractionDigits: 2 });

    if (knoten.art === "kosten") {
      // "Helden kosten X % weniger": jede Stufe macht billiger (z. B. 0,97 × 0,97 × ...)
      return Math.round((1 - Math.pow(knoten.wert, stufe)) * 100);
    }
    if (knoten.rechnung === "mal") {
      // Malnehmen: z. B. "×1,5" pro Stufe
      return schoen(Math.pow(knoten.wert, stufe));
    }
    if (PROZENT_ARTEN.includes(knoten.art)) {
      return schoen(Math.round(Math.abs(knoten.wert) * stufe * 1000) / 10);
    }
    return schoen(knoten.wert * stufe);
  }

  // Der ganze Text in der richtigen Sprache, z. B. "Alle Helden +20 % stärker"
  function text(knoten, stufe) {
    const wert = anzeigeWert(knoten, stufe);
    return T(knoten.textDe(wert), knoten.textEn(wert));
  }


  // ----- Zustand eines Knotens -----
  //   "zu"      – der Knoten davor ist noch nicht gelernt
  //   "voll"    – höchste Stufe erreicht
  //   "kaufbar" – genug Sternblüten für die nächste Stufe
  //   "offen"   – offen, aber noch nicht genug Sternblüten
  function zustand(knoten) {
    if (!baumOffen(knoten)) return "zu";
    if (baumStufe(knoten.id) >= knoten.max) return "voll";
    if (S.blueten >= baumPreis(knoten)) return "kaufbar";
    return "offen";
  }

  // Alle gelernten Stufen zusammen
  function gesamtStufen() {
    let summe = 0;
    for (const knoten of STERNENBAUM) summe += baumStufe(knoten.id);
    return summe;
  }

  // Alle Stufen, die es überhaupt gibt
  function maxStufen() {
    let summe = 0;
    for (const knoten of STERNENBAUM) summe += knoten.max;
    return summe;
  }

  // Kann man gerade irgendetwas lernen? (Dann hüpft der Knopf oben.)
  function etwasKaufbar() {
    return STERNENBAUM.some(knoten => zustand(knoten) === "kaufbar");
  }

  function knotenMitId(id) {
    return STERNENBAUM.find(knoten => knoten.id === id);
  }


  // ----- Das Fenster zeichnen -----

  // Die Linien zwischen den Knoten (leuchten, wenn der vordere Knoten gelernt ist)
  function linienZeichnen() {
    let svg = "";
    for (const knoten of STERNENBAUM) {
      if (!knoten.vor) continue;
      const davor = knotenMitId(knoten.vor);
      const leuchtet = baumStufe(davor.id) > 0;
      svg += `<line x1="${davor.x}" y1="${davor.y}" x2="${knoten.x}" y2="${knoten.y}" class="${leuchtet ? "an" : ""}"/>`;
    }
    return svg;
  }

  // Die runden Knöpfe für alle Knoten
  function knotenZeichnen() {
    let html = "";
    for (const knoten of STERNENBAUM) {
      const z = zustand(knoten);
      const istGewaehlt = knoten.id === gewaehlt;
      const symbol = z === "zu" ? "schloss" : knoten.icon;
      html += `<button class="baumKnoten ${z}${istGewaehlt ? " gewaehlt" : ""}" data-id="${knoten.id}" style="left:${knoten.x}%;top:${knoten.y}%;--f:${AST_FARBE[knoten.ast]}" aria-label="${N(knoten)}">
        ${ICON(symbol)}<span class="baumStufe">${baumStufe(knoten.id)}/${knoten.max}</span></button>`;
    }
    return html;
  }

  // Der Kasten unten: Beschreibung des gewählten Knotens und der "Lernen"-Knopf
  function infoZeichnen(knoten) {
    const stufe = baumStufe(knoten.id);
    const z = zustand(knoten);

    const jetzt = stufe > 0
      ? `${T("Jetzt", "Now")}: <b>${text(knoten, stufe)}</b>`
      : T("Noch nicht gelernt.", "Not learned yet.");

    const naechste = stufe < knoten.max
      ? `<br>${T("Nächste Stufe", "Next level")}: <b>${text(knoten, stufe + 1)}</b>`
      : `<br><b>${T("Ganz ausgebaut!", "Fully grown!")}</b>`;

    // Unten: Hinweis (wenn zu), Lernen-Knopf (wenn noch nicht voll) oder nichts
    let unten = "";
    if (z === "zu") {
      const davor = knotenMitId(knoten.vor);
      unten = `<p class="baumHinweis">${ICON("schloss")} ${T(`Lerne zuerst „${N(davor)}“.`, E`Learn “${N(davor)}” first.`)}</p>`;
    } else if (stufe < knoten.max) {
      unten = `<button class="knopf haupt" id="baumKauf" ${z === "kaufbar" ? "" : "disabled"}>${T("Lernen für", "Learn for")} ${ICON("bluete")} ${zahl(baumPreis(knoten))}</button>`;
    }

    return `<div class="baumInfo" style="--f:${AST_FARBE[knoten.ast]}">
        <div class="baumInfoKopf">${ICON(knoten.icon)}<b>${N(knoten)}</b><span>${T("Stufe", "Level")} ${stufe} / ${knoten.max}</span></div>
        <p>${jetzt}
          ${naechste}</p>
        ${unten}
      </div>`;
  }

  function zeichnen() {
    const fenster = fensterEl;
    if (!fenster || !fenster.isConnected) return;   // Fenster ist schon zu

    const knoten = knotenMitId(gewaehlt);
    const inhalt = fenster.querySelector(".fensterInhalt");
    inhalt.innerHTML = `<div class="baumKopf"><span>${ICON("bluete")} <b>${zahl(S.blueten)}</b> ${T("Sternblüten", "Starblooms")}</span>
        <span>${T("Baum", "Tree")}: ${gesamtStufen()} / ${maxStufen()}</span></div>
      <div class="baumFlaeche"><svg class="baumLinien" viewBox="0 0 100 100" preserveAspectRatio="none">${linienZeichnen()}</svg>${knotenZeichnen()}</div>${infoZeichnen(knoten)}`;

    // Klick auf einen Knoten → auswählen
    inhalt.querySelectorAll(".baumKnoten").forEach(knopf => {
      knopf.onclick = () => { gewaehlt = knopf.dataset.id; zeichnen(); };
    });

    // Klick auf "Lernen"
    const kaufKnopf = inhalt.querySelector("#baumKauf");
    if (kaufKnopf) kaufKnopf.onclick = () => lernen(knoten, inhalt);
  }

  function lernen(knoten, inhalt) {
    if (!baumKaufen(knoten.id)) return;   // nicht genug Sternblüten
    ton.frei();
    ui.alles();
    zeichnen();
    // kleiner Leucht-Effekt am gerade gelernten Knoten
    const neuerKnopf = inhalt.querySelector(`.baumKnoten[data-id="${knoten.id}"]`);
    if (neuerKnopf) neuerKnopf.classList.add("gelernt");
  }


  // ----- Öffnen -----
  function oeffnen() {
    S.stat.baumOffen = (S.stat.baumOffen || 0) + 1;   // für die Einführung/Tipps
    fensterEl = ui.fenster(`${ICON("baum")} ${T("Sternenbaum", "Star Tree")}`, "");
    fensterEl.classList.add("baumFenster");
    zeichnen();
  }

  // Der Knopf oben: erst sichtbar, wenn man Sternblüten hat (oder hatte).
  // Er hüpft, wenn man etwas lernen kann.
  function knopfAuffrischen() {
    const knopf = $("knopfBaum");
    const sichtbar = S.blueten > 0 || gesamtStufen() > 0;
    knopf.classList.toggle("versteckt", !sichtbar);
    knopf.classList.toggle("bereit", etwasKaufbar());
  }

  // Beim Spielstart
  function aufbauen() {
    const knopf = $("knopfBaum");
    knopf.innerHTML = ICON("baum");
    knopf.title = T("Sternenbaum", "Star Tree");
    knopf.onclick = oeffnen;
    knopfAuffrischen();
    setInterval(knopfAuffrischen, 500);   // zweimal pro Sekunde nachschauen
  }

  return { aufbauen, oeffnen, zeichnen, etwasKaufbar };
})();
