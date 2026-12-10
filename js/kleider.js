"use strict";
// =====================================================
//  STARBLOOM CLICKER – Pippas Kleiderschrank
//
//  Worum geht es?
//    Pippa kann 12 verschiedene Outfits tragen (immer ein Hut + eine Kleidfarbe).
//    Am Anfang hat sie nur die Bäckerin-Kleidung. Die anderen Outfits bekommt man,
//    wenn man im Spiel bestimmte Ziele schafft (zum Beispiel "Erreiche Gebiet 30").
//    Outfits sind nur zum Anschauen – sie machen Pippa nicht stärker.
//
//  Wo wird es gespeichert?
//    Im Spielstand unter S.kleider:
//      S.kleider.frei = { koch: 1, blumen: 1733800000000, ... }   → welche Outfits schon frei sind
//      S.kleider.an   = "blumen"                                → welches Outfit Pippa gerade trägt
//      S.kleider.neu  = 2                                       → wie viele neue Outfits noch keiner angeschaut hat
//    Bei der Sternenreise bleibt das alles erhalten.
//
//  Wie öffnet man den Kleiderschrank?
//    Auf Pippas Bild in der Heldenliste tippen (dort hängt ein kleiner Kleiderbügel)
//    oder im Fortschritt-Fenster auf "Ansehen".
// =====================================================


// -----------------------------------------------------
//  1. Die Liste aller Outfits
// -----------------------------------------------------
//  Jedes Outfit hat:
//    id     – kurzer Name für den Spielstand
//    hut    – welcher Hut gezeichnet wird (die Zeichnungen stehen in grafik.js)
//    farbe  – Farbe von Pippas Kleid
//    de/en  – Name auf Deutsch und Englisch
//    bed    – Bedingung zum Freischalten ("bed" = Bedingung). Fehlt sie, ist das Outfit von Anfang an frei.
//    bonus  – true: Extra-Outfit (Winterfest). Zählt nicht zu den 12, nicht zu Stickern und nicht zu 100 %.
//             Solange es zu ist, sieht man es nur während des Festes.
//
//  Eine Bedingung gibt es in zwei Sorten:
//    a) { reihe: "gebiet", ziel: 30 }
//       Nutzt den Zähler einer Sticker-Reihe aus sticker.js (hier: höchstes Gebiet).
//       Der Text ("Erreiche Gebiet 30") kommt dann auch von dort.
//    b) { wert: () => ..., ziel: 15, textDe: ..., textEn: ... }
//       Eigener Zähler mit eigenem Text – für Ziele, für die es keine Sticker-Reihe gibt.
const KLEIDER = [
  { id: "koch", hut: "koch", farbe: "#ffb3c7", de: "Bäckerin", en: "Baker" },

  { id: "blumen", hut: "blumen", farbe: "#c8eeb2", de: "Blumenkranz", en: "Flower Crown",
    bed: { reihe: "gebiet", ziel: 10 } },

  { id: "pilzhut", hut: "pilzhut", farbe: "#ffe3c4", de: "Fliegenpilz-Mütze", en: "Toadstool Cap",
    bed: {
      wert: () => buch.gesamt().hat,
      ziel: 15,
      textDe: n => `Entdecke ${n} Monster im Sammelbuch`,
      textEn: n => E`Discover ${n} monsters in the book`,
    } },

  { id: "zucker", hut: "zucker", farbe: "#ffd0ea", de: "Zuckerwatte-Haube", en: "Candyfloss Bonnet",
    bed: { reihe: "gebiet", ziel: 30 } },

  { id: "piratin", hut: "piratin", farbe: "#ff8a8a", de: "Piratenhut", en: "Pirate Hat",
    bed: { reihe: "waechter", ziel: 25 } },

  { id: "hase", hut: "hase", farbe: "#e9e4ff", de: "Hasenohren", en: "Bunny Ears",
    bed: {
      wert: () => begleiterAnzahl(),
      ziel: 3,
      textDe: n => `Sammle ${n} Begleiter`,
      textEn: n => E`Collect ${n} companions`,
    } },

  { id: "zauber", hut: "zauber", farbe: "#b9a2ff", de: "Zauberhut", en: "Wizard Hat",
    bed: { reihe: "faehig", ziel: 50 } },

  { id: "biene", hut: "biene", farbe: "#ffe27a", de: "Bienen-Fühler", en: "Bee Antennae",
    bed: { reihe: "auftraege", ziel: 10 } },

  { id: "sternreif", hut: "sternreif", farbe: "#a9c8ff", de: "Sternen-Haarreif", en: "Star Headband",
    bed: { reihe: "reise", ziel: 1 } },

  { id: "schleife", hut: "schleife", farbe: "#ffc7e6", de: "Glitzerschleife", en: "Glitter Bow",
    bed: { reihe: "glitzer", ziel: 5 } },

  { id: "krone", hut: "kroenchen", farbe: "#ffcf8a", de: "Krönchen", en: "Little Crown",
    bed: { reihe: "gebiet", ziel: 100 } },

  { id: "regenbogen", hut: "regenbogen", farbe: "#bdf0d8", de: "Regenbogen-Mütze", en: "Rainbow Beanie",
    bed: { reihe: "ende", ziel: 1 } },

  // Bonus vom Winterfest (js/winter.js)
  { id: "winter", hut: "winter", farbe: "#cfe3ff", de: "Winter-Bommelmütze", en: "Winter Bobble Hat", bonus: true,
    bed: {
      wert: () => winterGeschenke(),
      ziel: WINTER_ZIEL,
      textDe: n => `Sammle ${n} Geschenke beim Winterfest`,
      textEn: n => E`Collect ${n} presents at the Winter Festival`,
    } },
];

// Die normalen Outfits (ohne Bonus) – nur diese zählen für Sticker und "Weg zu 100 %"
const KLEIDER_NORMAL = KLEIDER.filter(outfit => !outfit.bonus);

// Das Outfit, das jeder am Anfang hat
const START_OUTFIT = "koch";


// -----------------------------------------------------
//  2. Kleine Hilfen, die auch andere Dateien benutzen
// -----------------------------------------------------

// Gibt den Kleiderschrank aus dem Spielstand zurück.
// Bei einem neuen (oder alten) Spielstand wird er zuerst angelegt.
function kleiderStand() {
  if (!S.kleider) {
    S.kleider = { frei: {}, an: START_OUTFIT };
  }
  if (!S.kleider.frei) {
    S.kleider.frei = {};
  }
  // Das Start-Outfit ist immer frei
  if (!S.kleider.frei[START_OUTFIT]) {
    S.kleider.frei[START_OUTFIT] = 1;
  }
  return S.kleider;
}

// Wie viele Outfits schon freigeschaltet sind – OHNE das Start-Outfit.
// (Wird für die Sticker-Reihe "Modenschau" und das Fortschritt-Fenster gebraucht.)
function kleiderAnzahl() {
  const schrank = kleiderStand();
  let anzahl = 0;
  for (const outfit of KLEIDER_NORMAL) {
    const hatBedingung = !!outfit.bed;
    const istFrei = !!schrank.frei[outfit.id];
    if (hatBedingung && istFrei) anzahl++;
  }
  return anzahl;
}

// Pippas Aussehen mit Outfit – das braucht heldSvg() in grafik.js zum Zeichnen.
//   basis      – Pippas normale Bild-Daten (Haut, Haare, ...)
//   outfitId   – ein bestimmtes Outfit (für die Vorschau im Kleiderschrank).
//                Ohne outfitId nimmt sie das Outfit, das sie gerade trägt.
function pippaBild(basis, outfitId) {
  // Auf der Steam-Kapsel (kapsel.html) gibt es keinen Spielstand – dann einfach das Start-Outfit
  const gibtSpielstand = typeof S !== "undefined" && S;
  const angezogen = gibtSpielstand ? kleiderStand().an : START_OUTFIT;

  const gesucht = outfitId || angezogen;
  const outfit = KLEIDER.find(o => o.id === gesucht) || KLEIDER[0];

  // Kopie von Pippas Bild, nur Hut und Kleidfarbe werden ausgetauscht
  return { ...basis, hut: outfit.hut, farbe: outfit.farbe };
}


// -----------------------------------------------------
//  3. Der Kleiderschrank selbst
// -----------------------------------------------------
const kleider = (() => {

  // ----- Bedingungen lesen -----

  // Holt die Sticker-Reihe mit diesem Namen aus sticker.js
  function stickerReihe(name) {
    return STICKER_REIHEN.find(reihe => reihe.id === name);
  }

  // Wie weit ist man bei der Bedingung eines Outfits? (z. B. höchstes Gebiet = 27)
  function aktuellerWert(outfit) {
    const bed = outfit.bed;
    if (bed.reihe) return stickerReihe(bed.reihe).wert();
    return bed.wert();
  }

  // Der Text der Bedingung in der richtigen Sprache, z. B. "Erreiche Gebiet 30"
  function bedingungText(outfit) {
    const bed = outfit.bed;
    if (bed.reihe) {
      const reihe = stickerReihe(bed.reihe);
      return T(reihe.textDe(bed.ziel), reihe.textEn(bed.ziel));
    }
    return T(bed.textDe(bed.ziel), bed.textEn(bed.ziel));
  }

  // Ist die Bedingung geschafft?
  function istGeschafft(outfit) {
    return aktuellerWert(outfit) >= outfit.bed.ziel;
  }


  // ----- Neue Outfits freischalten (läuft jede Sekunde) -----
  function pruefen() {
    const schrank = kleiderStand();

    // Alle Outfits suchen, die noch zu sind, deren Ziel man aber schon geschafft hat
    const neueOutfits = KLEIDER.filter(outfit =>
      outfit.bed && !schrank.frei[outfit.id] && istGeschafft(outfit)
    );
    if (neueOutfits.length === 0) return;

    // Freischalten (gespeichert wird der Zeitpunkt)
    for (const outfit of neueOutfits) {
      schrank.frei[outfit.id] = Date.now();
    }
    schrank.neu = (schrank.neu || 0) + neueOutfits.length;

    // Meldung zeigen – höchstens 2 auf einmal, damit der Bildschirm nicht voll wird
    for (const outfit of neueOutfits.slice(0, 2)) {
      zeigeMeldung(outfit);
    }
    ton.frei();
    buegelZeichnen();
  }

  function zeigeMeldung(outfit) {
    const bild = heldSvg(HELDEN[0], false, outfit.id);
    const titel = T("Neues Outfit für Pippa", "New outfit for Pippa");
    const tipp = T("Tippe auf Pippas Bild", "Tap Pippa's picture");
    ui.meldung(
      `<span class="kleidMeldungBild">${bild}</span>` +
      `<span>${titel}: <b>${N(outfit)}</b><br><small>${tipp}</small></span>`,
      "kleidMeldung"
    );
  }


  // ----- Pippas Bild in der Heldenliste -----

  // Das Bild-Feld von Pippa (die erste Karte in der Heldenliste)
  function pippasPortrait() {
    return document.querySelector("#held0 .heldPortrait");
  }

  // Der kleine Kleiderbügel unten am Bild. Gibt es neue Outfits, steht die Zahl dabei und er hüpft.
  function buegelZeichnen() {
    const portrait = pippasPortrait();
    if (!portrait) return;

    let buegel = portrait.querySelector(".kleidMarke");
    if (!buegel) {
      buegel = el("span", "kleidMarke");
      portrait.appendChild(buegel);
    }

    const anzahlNeu = kleiderStand().neu || 0;
    buegel.innerHTML = ICON("buegel") + (anzahlNeu > 0 ? `<b>${anzahlNeu}</b>` : "");
    buegel.classList.toggle("neu", anzahlNeu > 0);
  }

  // Pippas Bild neu zeichnen (nach dem Umziehen).
  // Andere Stellen im Spiel (Sprechblasen, Auftragsbrett, Abspann) zeichnen Pippa beim Öffnen sowieso neu.
  function bildAuffrischen() {
    const portrait = pippasPortrait();
    if (!portrait) return;
    portrait.innerHTML = heldSvg(HELDEN[0]);
    buegelZeichnen();
  }


  // ----- Umziehen -----
  function anziehen(outfitId) {
    const schrank = kleiderStand();
    if (!schrank.frei[outfitId]) return;   // noch nicht frei → nichts tun

    schrank.an = outfitId;
    speichern();
    ton.kauf();
    bildAuffrischen();
    oeffnen();   // Fenster neu aufbauen, damit "Angezogen" an der richtigen Karte steht
  }


  // ----- Das Fenster "Pippas Kleiderschrank" -----

  // Kleines Schild "Winterfest" auf Bonus-Karten
  function bonusMarke(outfit) {
    return outfit.bonus ? `<span class="kleidBonus">${T("Winterfest", "Winter Festival")}</span>` : "";
  }

  // Eine Karte für ein Outfit, das schon frei ist
  function karteFrei(outfit, angezogen) {
    const knopfOderHaken = angezogen
      ? `<span class="kleidAn">${ICON("haken")} ${T("Angezogen", "Wearing")}</span>`
      : `<button class="knopf klein" data-an="${outfit.id}">${T("Anziehen", "Wear")}</button>`;

    return `<div class="kleidKarte${angezogen ? " an" : ""}${outfit.bonus ? " bonus" : ""}">
        ${bonusMarke(outfit)}<div class="kleidBild">${heldSvg(HELDEN[0], false, outfit.id)}</div>
        <b>${N(outfit)}</b>
        ${knopfOderHaken}
      </div>`;
  }

  // Eine Karte für ein Outfit, das noch zu ist: dunkle Silhouette, Schloss, Bedingung und Balken
  function karteZu(outfit) {
    const ziel = outfit.bed.ziel;
    const stand = Math.min(aktuellerWert(outfit), ziel);
    const prozent = (stand / ziel * 100).toFixed(1);

    return `<div class="kleidKarte zu${outfit.bonus ? " bonus" : ""}">
        ${bonusMarke(outfit)}<div class="kleidBild">
          <span class="kleidSchatten">${heldSvg(HELDEN[0], false, outfit.id)}</span>
          <span class="kleidSchloss">${ICON("schloss")}</span>
        </div>
        <b>???</b>
        <small>${bedingungText(outfit)}</small>
        <div class="kleidBalken"><i style="width:${prozent}%"></i></div>
        <small class="kleidStand">${zahl(stand)} / ${zahl(ziel)}</small>
      </div>`;
  }

  function oeffnen() {
    const schrank = kleiderStand();

    // Wer den Schrank öffnet, hat die neuen Outfits gesehen → Zahl am Bügel weg
    schrank.neu = 0;
    buegelZeichnen();

    let karten = "";
    for (const outfit of KLEIDER) {
      // Bonus-Outfit, das noch zu ist: nur während des Winterfests zeigen
      if (outfit.bonus && !schrank.frei[outfit.id] && !winterfestAktiv()) continue;
      if (schrank.frei[outfit.id]) karten += karteFrei(outfit, schrank.an === outfit.id);
      else karten += karteZu(outfit);
    }

    const titel = `${ICON("buegel")} ${T("Pippas Kleiderschrank", "Pippa's Wardrobe")}`;
    const anzahl = `<b>${kleiderAnzahl() + 1} / ${KLEIDER_NORMAL.length}</b>`;   // +1 = das Start-Outfit
    const hinweis = T("Outfits – nur zum Schicksein, sie ändern nichts am Kampf.", "outfits – just for looking cute, they don't change the fight.");
    const inhalt = `<p class="kleidKopf">${anzahl} ${hinweis}</p><div class="kleidListe">${karten}</div>`;

    const fenster = ui.fenster(titel, inhalt);
    fenster.classList.add("kleidFenster");

    // Jeder "Anziehen"-Knopf zieht sein Outfit an
    fenster.querySelectorAll("[data-an]").forEach(knopf => {
      knopf.onclick = () => anziehen(knopf.dataset.an);
    });
  }


  // ----- Beim Spielstart (aus main.js) -----
  function aufbauen() {
    kleiderStand();   // Kleiderschrank im Spielstand anlegen, falls er fehlt

    // Pippas Bild anklickbar machen
    const portrait = pippasPortrait();
    if (portrait) {
      portrait.classList.add("kleidOeffner");
      portrait.title = T("Pippas Kleiderschrank", "Pippa's Wardrobe");
      portrait.onclick = oeffnen;
    }

    bildAuffrischen();            // Pippa gleich im richtigen Outfit zeigen
    setInterval(pruefen, 1000);   // jede Sekunde schauen, ob ein neues Outfit frei ist
  }

  // Diese Funktionen dürfen andere Dateien benutzen (wert und bedingungText braucht das Fortschritt-Fenster)
  return { aufbauen, oeffnen, pruefen, anziehen, wert: aktuellerWert, bedingungText };
})();
