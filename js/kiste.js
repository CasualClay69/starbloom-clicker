"use strict";
// =====================================================
//  STARBLOOM CLICKER – Pippas Geschenkkiste
//
//  Worum geht es?
//    Alle 30 Minuten SPIELZEIT steht oben rechts auf der Bühne eine Geschenkkiste bereit.
//    (Nur Zeit, in der wirklich gespielt wird – nicht das Datum, nicht die Zeit offline.)
//    Die ersten 7 Kisten sind eine Reihe, jede ist ein bisschen besser.
//    In der 7. Kiste liegt ein Hut für Pippa. Danach gibt es jede halbe Stunde weiter Gold.
//
//  Im Spielstand (Statistik, bleibt bei der Sternenreise):
//    S.stat.kisten – wie viele Kisten schon geöffnet wurden
//
//  Kiste Nr. n (1, 2, 3, ...) ist bereit, sobald die Spielzeit n × 30 Minuten erreicht hat.
//  Wer länger nicht aufmacht, verpasst nichts: dann sind mehrere Kisten nacheinander bereit.
// =====================================================

const KISTE_MINUTEN = 30;   // so viel Spielzeit pro Kiste
const KISTE_REIHE = 7;      // so viele Kisten hat die Reihe mit besonderen Geschenken

// Was in den Kisten 1 bis 7 liegt (danach immer "gold60")
//   art   – was es gibt
//   menge – bei Gold: so viel wie so viele Monster im höchsten Gebiet; bei Blüten: Anzahl
const KISTE_INHALT = [
  { art: "gold", menge: 30 },
  { art: "gold", menge: 60 },
  { art: "ei" },                       // ein Begleiter-Ei (liegt schon eins im Nest: Gold)
  { art: "gold", menge: 120 },
  { art: "blueten", menge: 5 },
  { art: "zauber", menge: 150 },       // alle Fähigkeiten sofort bereit + Gold
  { art: "hut", menge: 200 },          // Pippas Geschenk-Hut + Gold
];
const KISTE_DANACH = { art: "gold", menge: 60 };

// Wie viele Kisten man schon geöffnet hat
function kistenGeoeffnet() {
  return (S.stat && S.stat.kisten) || 0;
}


const kiste = (() => {

  // ----- Rechnen -----

  // Welche Kiste als Nächstes kommt (1, 2, 3, ...)
  function naechsteNr() {
    return kistenGeoeffnet() + 1;
  }

  // Ab welcher Spielzeit (Sekunden) die nächste Kiste bereit ist
  function bereitAb() {
    return naechsteNr() * KISTE_MINUTEN * 60;
  }

  function istBereit() {
    return (S.stat.spielzeit || 0) >= bereitAb();
  }

  // Noch so viele Sekunden Spielzeit bis zur nächsten Kiste
  function restSekunden() {
    return Math.max(0, bereitAb() - (S.stat.spielzeit || 0));
  }

  // Was in Kiste Nr. "nr" liegt
  function inhalt(nr) {
    return KISTE_INHALT[nr - 1] || KISTE_DANACH;
  }

  // Gold wie bei so vielen Monstern im höchsten Gebiet (mit allen Gold-Boni)
  function goldFuer(monster) {
    return monsterGold(S.hoechste, false) * goldFaktor() * monster;
  }

  // Bekommt man bei "ei" wirklich ein Ei? (Nicht, wenn schon eins im Nest liegt oder man alle Tiere hat)
  function eiMoeglich() {
    const stand = begleiterStand();
    return !stand.ei && begleiterAnzahl() < BEGLEITER.length;
  }

  // Kurzer Text, was in der Kiste ist
  function inhaltText(nr) {
    const k = inhalt(nr);
    if (k.art === "ei") return eiMoeglich() ? T("Ein Begleiter-Ei", "A companion egg") : T("Ein Sack Gold", "A bag of gold");
    if (k.art === "blueten") return T(`${k.menge} Sternblüten`, E`${k.menge} Starblooms`);
    if (k.art === "zauber") return T("Alle Fähigkeiten sofort bereit + Gold", "All skills ready at once + gold");
    if (k.art === "hut") return T("Ein Hut für Pippa + Gold", "A hat for Pippa + gold");
    return T("Ein Sack Gold", "A bag of gold");
  }


  // ----- Öffnen -----
  function oeffnen() {
    if (!istBereit()) return false;
    const nr = naechsteNr();
    const k = inhalt(nr);
    S.stat.kisten = nr;

    let gold = 0;
    if (k.art === "ei") {
      if (eiMoeglich()) begleiter.eiGeben(landschaftVon(S.zone) % LANDSCHAFTEN.length);
      else gold = goldFuer(90);
    } else if (k.art === "blueten") {
      S.blueten += k.menge;
      S.stat.bluetenGesamt = (S.stat.bluetenGesamt || 0) + k.menge;
    } else if (k.art === "zauber") {
      for (const id in S.faehig) if (S.faehig[id]) S.faehig[id].bereitAb = 0;
      gold = goldFuer(k.menge);
    } else {
      gold = goldFuer(k.menge);   // "gold" und "hut" (der Hut wird im Kleiderschrank freigeschaltet)
    }
    if (gold > 0) {
      S.gold += gold;
      S.stat.gold += gold;
    }

    const goldText = gold > 0 ? ` +${zahl(gold)} ${T("Gold", "Gold")}` : "";
    ui.meldung(geschenkBild() + `<span>${T(`<b>Kiste ${nr}:</b> ${inhaltText(nr)}`, E`<b>Box ${nr}:</b> ${inhaltText(nr)}`)}${goldText}</span>`, "gut stickerMeldung");
    ton.frei();
    if (k.art === "hut") kleider.pruefen();
    ui.alleHelden();
    knopfZeigen();
    fensterZeigen();
    return true;
  }


  // ----- Zeichnung: eine kleine Geschenkkiste -----
  function geschenkBild(zu = false) {
    const st = `stroke="${TINTE}" stroke-width="3" stroke-linejoin="round"`;
    const farbe = zu ? "#d8cfe0" : "#ff7aa6";
    const band = zu ? "#bfb3c9" : "#ffe14d";
    return `<svg viewBox="0 0 64 64" class="kisteBild" aria-hidden="true">
      <rect x="8" y="26" width="48" height="32" rx="4" fill="${farbe}" ${st}/>
      <rect x="5" y="17" width="54" height="12" rx="4" fill="${farbe}" ${st}/>
      <rect x="28" y="17" width="8" height="41" fill="${band}" ${st}/>
      <path d="M32,17 C22,2 8,10 18,17Z M32,17 C42,2 56,10 46,17Z" fill="${band}" ${st}/>
    </svg>`;
  }


  // ----- Knopf oben rechts auf der Bühne -----
  function knopfZeigen() {
    let knopf = $("kisteKnopf");
    if (!knopf) {
      knopf = el("button", "", "");
      knopf.id = "kisteKnopf";
      knopf.onpointerdown = e => e.stopPropagation();   // kein Treffer aufs Monster dahinter
      knopf.onclick = fensterZeigen;
      knopf.title = T("Pippas Geschenkkiste", "Pippa's Gift Box");
      $("buehne").appendChild(knopf);
    }
    const bereit = istBereit();
    knopf.classList.toggle("bereit", bereit);
    const schild = bereit ? "!" : Math.ceil(restSekunden() / 60) + " min";
    const neu = geschenkBild(!bereit) + `<b>${schild}</b>`;
    if (knopf.innerHTML !== neu) knopf.innerHTML = neu;
  }


  // ----- Fenster mit der Kisten-Reihe -----
  function fensterZeigen() {
    const nr = naechsteNr();
    const bereit = istBereit();

    // Die Reihe 1–7: geöffnet (Haken), jetzt dran (leuchtet), später (grau)
    let reihe = "";
    for (let i = 1; i <= KISTE_REIHE; i++) {
      const offen = i < nr;
      const jetzt = i === nr;
      const klasse = offen ? "offen" : jetzt ? (bereit ? "jetzt bereit" : "jetzt") : "spaeter";
      reihe += `<div class="kisteFeld ${klasse}">${geschenkBild(!offen && !jetzt)}<small>${offen ? ICON("haken") : i}</small></div>`;
    }

    const was = `<p class="kisteWas">${T(`<b>Kiste ${nr}:</b> ${inhaltText(nr)}`, E`<b>Box ${nr}:</b> ${inhaltText(nr)}`)}</p>`;
    const wann = bereit
      ? ""
      : `<p>${T(`Noch <b>${dauer(restSekunden())}</b> spielen, dann ist sie bereit.`, E`Play <b>${dauer(restSekunden())}</b> more and it's ready.`)}</p>`;
    const erklaerung = `<p class="kisteErklaerung">${T(`Alle ${KISTE_MINUTEN} Minuten Spielzeit wartet eine neue Kiste. In Kiste ${KISTE_REIHE} liegt ein Hut für Pippa.`, E`Every ${KISTE_MINUTEN} minutes of play a new box is waiting. Box ${KISTE_REIHE} holds a hat for Pippa.`)}</p>`;

    const knoepfe = bereit
      ? [[T("Öffnen!", "Open!"), oeffnen, "haupt"], [T("Schließen", "Close"), ui.fensterZu]]
      : [[T("Schließen", "Close"), ui.fensterZu, "haupt"]];
    const fenster = ui.fenster(`${geschenkBild()} ${T("Pippas Geschenkkiste", "Pippa's Gift Box")}`,
      `<div class="kisteReihe">${reihe}</div>${was}${wann}${erklaerung}`, knoepfe);
    fenster.classList.add("kisteFenster");
  }


  function aufbauen() {
    knopfZeigen();
    setInterval(knopfZeigen, 1000);
  }

  return { aufbauen, oeffnen, fensterZeigen, knopfZeigen, istBereit };
})();
