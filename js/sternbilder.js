"use strict";
// =====================================================
//  STARBLOOM CLICKER – Sternbilder
//
//  Worum geht es?
//    Jeder Oberwächter (Gebiet 10, 20, 30 … 120) schenkt dir beim ersten Sieg ein Sternbild.
//    Auf der Bühne erscheint dann eine Sternschnuppe. Tippe darauf und verbinde die
//    Sterne der Reihe nach (1 → 2 → 3 …). Fertig ist das Sternbild – und es macht dich
//    für immer ein bisschen stärker (bleibt auch bei der Sternenreise).
//
//  Wie viele Sternbilder man zeichnen darf, hängt nur am Rekord-Gebiet:
//    Rekord 11 (Oberwächter 10 besiegt) → 1, Rekord 21 → 2, … höchstens 12.
//
//  Im Spielstand:  S.sternbilder = { herz: Zeitpunkt, stern: Zeitpunkt, ... }
//  Gesammelt werden sie im Fenster "Weg zu 100 %" (Bereich "Sternbilder").
// =====================================================

// Die 12 Sternbilder in der Reihenfolge, in der man sie bekommt.
//   punkte – die Sterne (x, y von 0 bis 100) in der Reihenfolge, in der man sie verbindet
//   bonus  – was es dauerhaft bringt: "alle" (+5 % Schaden), "gold" (+10 % Gold), "klick" (+10 % Klickschaden)
const STERNBILDER = [
  { id: "herz", de: "Das Herz", en: "The Heart", bonus: "alle",
    punkte: [[50, 82], [20, 52], [22, 28], [38, 20], [50, 34], [62, 20], [78, 28], [80, 52], [50, 82]] },
  { id: "stern", de: "Der Stern", en: "The Star", bonus: "alle",
    punkte: [[50, 10], [74, 84], [12, 38], [88, 38], [26, 84], [50, 10]] },
  { id: "fisch", de: "Der Fisch", en: "The Fish", bonus: "gold",
    punkte: [[12, 50], [34, 32], [60, 30], [78, 50], [92, 32], [92, 68], [78, 50], [60, 70], [34, 68], [12, 50]] },
  { id: "krone", de: "Die Krone", en: "The Crown", bonus: "gold",
    punkte: [[15, 76], [15, 34], [32, 56], [50, 22], [68, 56], [85, 34], [85, 76], [15, 76]] },
  { id: "pilz", de: "Der Pilz", en: "The Mushroom", bonus: "klick",
    punkte: [[20, 52], [30, 28], [50, 16], [70, 28], [80, 52], [58, 52], [60, 84], [40, 84], [42, 52], [20, 52]] },
  { id: "katze", de: "Die Katze", en: "The Cat", bonus: "alle",
    punkte: [[26, 82], [18, 46], [22, 14], [40, 32], [60, 32], [78, 14], [82, 46], [74, 82], [26, 82]] },
  { id: "hase", de: "Der Hase", en: "The Bunny", bonus: "klick",
    punkte: [[35, 86], [30, 60], [38, 44], [32, 8], [46, 40], [55, 40], [68, 8], [62, 44], [70, 60], [65, 86], [35, 86]] },
  { id: "schiff", de: "Das Schiff", en: "The Ship", bonus: "gold",
    punkte: [[10, 58], [25, 82], [75, 82], [90, 58], [50, 58], [50, 12], [82, 50], [50, 50]] },
  { id: "eule", de: "Die Eule", en: "The Owl", bonus: "alle",
    punkte: [[30, 86], [22, 50], [28, 16], [40, 30], [50, 24], [60, 30], [72, 16], [78, 50], [70, 86], [30, 86]] },
  { id: "schmetterling", de: "Der Schmetterling", en: "The Butterfly", bonus: "klick",
    punkte: [[50, 26], [26, 8], [10, 34], [50, 50], [90, 34], [74, 8], [50, 26], [50, 78], [24, 92], [14, 66], [50, 50], [86, 66], [76, 92], [50, 78]] },
  { id: "drache", de: "Der Drache", en: "The Dragon", bonus: "alle",
    punkte: [[8, 72], [24, 56], [40, 66], [56, 46], [72, 56], [82, 32], [94, 24], [88, 42], [82, 32]] },
  { id: "mond", de: "Der Mond", en: "The Moon", bonus: "alle",
    punkte: [[62, 10], [36, 22], [24, 50], [36, 78], [62, 90], [46, 70], [42, 50], [46, 30], [62, 10]] },
];

// Wie viel ein Sternbild bringt (pro Sternbild)
const STERNBILD_WERT = { alle: 0.05, gold: 0.1, klick: 0.1 };


// -----------------------------------------------------
//  Kleine Hilfen (auch für spiel.js und fortschritt.js)
// -----------------------------------------------------

function sternbilderStand() {
  S.sternbilder = S.sternbilder || {};
  return S.sternbilder;
}

// Wie viele Sternbilder schon gezeichnet sind
function sternbilderAnzahl() {
  const stand = (typeof S !== "undefined" && S && S.sternbilder) || {};
  return STERNBILDER.filter(bild => stand[bild.id]).length;
}

// Wie viele man laut Rekord zeichnen DARF (ein Oberwächter alle 10 Gebiete)
function sternbilderErlaubt() {
  return Math.min(STERNBILDER.length, Math.floor((S.rekord - 1) / 10));
}

// Bonus-Faktor einer Art, z. B. sternbildBonus("alle") = 1,15 bei drei Schaden-Sternbildern
function sternbildBonus(art) {
  const stand = (typeof S !== "undefined" && S && S.sternbilder) || {};
  let summe = 0;
  for (const bild of STERNBILDER) if (stand[bild.id] && bild.bonus === art) summe += STERNBILD_WERT[art];
  return 1 + summe;
}


const sternbilder = (() => {

  // Das nächste Sternbild, das man zeichnen darf (oder null)
  function naechstes() {
    if (sternbilderAnzahl() >= sternbilderErlaubt()) return null;
    return STERNBILDER.find(bild => !sternbilderStand()[bild.id]) || null;
  }

  // Text zum Bonus, z. B. "+5 % Schaden für alle"
  function bonusText(bild) {
    const prozent = Math.round(STERNBILD_WERT[bild.bonus] * 100);
    if (bild.bonus === "gold") return T(`+${prozent} % Gold`, E`+${prozent}% gold`);
    if (bild.bonus === "klick") return T(`+${prozent} % Klickschaden`, E`+${prozent}% click damage`);
    return T(`+${prozent} % Schaden für alle`, E`+${prozent}% damage for everyone`);
  }

  // Linien eines Sternbilds als SVG-Pfad (bis zum Stern Nr. "bis")
  function linienPfad(bild, bis = bild.punkte.length) {
    return bild.punkte.slice(0, bis).map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  }

  // Kleines fertiges Sternbild (für die Sammlung). gefunden = false → nur ein paar blasse Punkte
  function miniBild(bild, gefunden) {
    const sterne = bild.punkte.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${gefunden ? 3.2 : 2.4}"/>`).join("");
    const linien = gefunden ? `<path d="${linienPfad(bild)}" class="sbLinie"/>` : "";
    return `<svg viewBox="-6 -6 112 112" class="sbMini${gefunden ? " gefunden" : ""}" aria-hidden="true">${linien}<g class="sbSterne">${sterne}</g></svg>`;
  }


  // ----- Das Zeichen-Spiel -----
  function zeichnen() {
    const bild = naechstes();
    if (!bild) return sammlung();
    let geschafft = 0;   // so viele Sterne sind schon verbunden

    // Doppelte Punkte (Anfang = Ende) nur einmal als Stern zeichnen, aber jeder Schritt zählt
    const sterne = bild.punkte.map(([x, y], i) =>
      `<g class="sbStern" data-i="${i}" transform="translate(${x} ${y})"><circle r="9" class="sbFlaeche"/><circle r="4.2" class="sbPunkt"/><text y="-8">${i + 1}</text></g>`).join("");
    const inhalt = `<p class="sbAnleitung">${T("Verbinde die Sterne der Reihe nach: 1, 2, 3 …", "Connect the stars in order: 1, 2, 3 …")}</p>
      <div class="sbHimmel"><svg viewBox="-8 -12 116 120"><path class="sbLinie" d=""/><g>${sterne}</g></svg></div>
      <p class="sbFertig"></p>`;
    const fenster = ui.fenster(`${ICON("sternschnuppe")} ${T("Ein neues Sternbild!", "A new constellation!")}`, inhalt);
    fenster.classList.add("sbFenster");

    const linie = fenster.querySelector(".sbHimmel .sbLinie");
    const sternEls = [...fenster.querySelectorAll(".sbStern")];

    // Der nächste Stern leuchtet; Sterne mit gleicher Position (Ende = Anfang) teilen sich das Leuchten
    function markieren() {
      sternEls.forEach((s, i) => {
        s.classList.toggle("erledigt", i < geschafft);
        s.classList.toggle("naechster", i === geschafft);
        // Ein Endpunkt, der auf dem Start liegt, wird erst sichtbar, wenn er dran ist
        const doppelt = bild.punkte.findIndex(p => p[0] === bild.punkte[i][0] && p[1] === bild.punkte[i][1]) !== i;
        s.classList.toggle("versteckt", doppelt && i !== geschafft);
      });
      linie.setAttribute("d", geschafft > 0 ? linienPfad(bild, geschafft) : "");
    }

    sternEls.forEach((s, i) => {
      s.addEventListener("pointerdown", e => {
        e.preventDefault();
        if (i !== geschafft) return;   // falscher Stern: einfach nichts
        geschafft++;
        ton.muenze();
        markieren();
        if (geschafft === bild.punkte.length) fertig();
      });
    });

    function fertig() {
      sternbilderStand()[bild.id] = Date.now();
      fenster.classList.add("geschafft");
      fenster.querySelector(".sbFertig").innerHTML = `<b>${N(bild)}</b> · ${bonusText(bild)}`;
      ui.meldung(ICON("sternschnuppe") + T(` Sternbild: ${N(bild)}!`, E` Constellation: ${N(bild)}!`), "gut");
      ton.frei();
      ui.alleHelden();
      knopfZeigen();
      // Knöpfe: noch eins (falls erlaubt) oder zur Sammlung
      const knoepfe = fenster.querySelector(".fensterKnoepfe");
      knoepfe.innerHTML = "";
      const weiter = naechstes()
        ? el("button", "knopf haupt", T("Nächstes Sternbild", "Next constellation"))
        : el("button", "knopf haupt", T("Zur Sammlung", "To the collection"));
      weiter.onclick = () => (naechstes() ? zeichnen() : sammlung());
      knoepfe.appendChild(weiter);
    }

    markieren();
  }


  // ----- Die Sammlung (Sternenhimmel) -----
  function sammlung() {
    const stand = sternbilderStand();
    const karten = STERNBILDER.map(bild => {
      const gefunden = !!stand[bild.id];
      return `<div class="sbKarte${gefunden ? " gefunden" : ""}">${miniBild(bild, gefunden)}
        <b>${gefunden ? N(bild) : "???"}</b><small>${gefunden ? bonusText(bild) : ""}</small></div>`;
    }).join("");

    const naechsterOber = (sternbilderErlaubt() + 1) * 10;
    let hinweis;
    if (naechstes()) hinweis = T("Ein neues Sternbild wartet auf dich!", "A new constellation is waiting for you!");
    else if (sternbilderAnzahl() >= STERNBILDER.length) hinweis = T("Du hast alle Sternbilder gefunden!", "You found all constellations!");
    else hinweis = T(`Das nächste Sternbild bekommst du vom Oberwächter in Gebiet ${naechsterOber}.`, E`You get the next constellation from the head guardian in zone ${naechsterOber}.`);

    const knoepfe = naechstes()
      ? [[T("Jetzt zeichnen!", "Draw it now!"), zeichnen, "haupt"], [T("Schließen", "Close"), ui.fensterZu]]
      : [[T("Schließen", "Close"), ui.fensterZu, "haupt"]];
    const fenster = ui.fenster(`${ICON("sternschnuppe")} ${T("Sternbilder", "Constellations")}`,
      `<p class="sbKopf"><b>${sternbilderAnzahl()} / ${STERNBILDER.length}</b> ${hinweis}</p><div class="sbListe">${karten}</div>`, knoepfe);
    fenster.classList.add("sbSammlung");
  }


  // ----- Sternschnuppe auf der Bühne (nur wenn ein Sternbild wartet) -----
  function knopfZeigen() {
    let knopf = $("sternbildKnopf");
    const wartet = sternbilderErlaubt() - sternbilderAnzahl();
    if (wartet <= 0) {
      if (knopf) knopf.remove();
      return;
    }
    if (!knopf) {
      knopf = el("button", "", "");
      knopf.id = "sternbildKnopf";
      knopf.onpointerdown = e => e.stopPropagation();   // kein Treffer aufs Monster dahinter
      knopf.onclick = zeichnen;
      knopf.title = T("Ein neues Sternbild!", "A new constellation!");
      $("buehne").appendChild(knopf);
    }
    const neu = ICON("sternschnuppe") + (wartet > 1 ? `<b>${wartet}</b>` : "");
    if (knopf.innerHTML !== neu) knopf.innerHTML = neu;
  }

  function aufbauen() {
    sternbilderStand();
    knopfZeigen();
    setInterval(knopfZeigen, 1000);
  }

  return { aufbauen, zeichnen, sammlung, knopfZeigen, naechstes, bonusText };
})();
