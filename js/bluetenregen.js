"use strict";
// =====================================================
//  STARBLOOM CLICKER – Blütenregen (kleines Minispiel)
//
//  Worum geht es?
//    Alle paar Minuten regnet es Blüten (und ein paar goldene Münzen) über der Bühne.
//    Wer sie antippt, bevor sie unten ankommen, bekommt Gold.
//    Alle gefangen? Dann gibt es noch einen Extra-Bonus.
//
//  Wie viel Gold?
//    Eine Blüte bringt so viel wie 2 Monster im höchsten Gebiet, eine Münze so viel wie 5.
//    Alle gefangen: noch einmal so viel wie 10 Monster dazu.
//
//  Im Spielstand (Statistik, bleibt bei der Sternenreise):
//    S.stat.regen        – wie viele Blüten und Münzen schon gefangen wurden (Sticker-Reihe "Blütenregen")
//    S.stat.regenPerfekt – wie oft alles gefangen wurde
// =====================================================

const REGEN_ABSTAND = [240, 300];   // so viele Sekunden zwischen zwei Regen (zufällig dazwischen)
const REGEN_ERSTER = 120;           // der erste Regen kommt nach 2 Minuten Spielzeit
const REGEN_TEILE = 12;             // so viele Teile fallen pro Regen
const REGEN_MUENZEN = 3;            // davon sind so viele goldene Münzen
const REGEN_DAUER = 7;              // über so viele Sekunden verteilt fallen sie los
const REGEN_GOLD = { bluete: 2, muenze: 5, alle: 10 };   // Gold wie bei so vielen Monstern

const bluetenregen = (() => {
  let naechster = Date.now() + REGEN_ERSTER * 1000;   // wann der nächste Regen kommt
  let laeuft = false;                                // regnet es gerade?
  let gefangen = 0, verpasst = 0;                    // Zähler für den laufenden Regen

  // Gold für "so viele Monster" im höchsten Gebiet (mit allen Gold-Boni)
  function goldFuer(monster) {
    return monsterGold(S.hoechste, false) * goldFaktor() * monster;
  }

  // Kurze "+Gold"-Anzeige an der Stelle, wo man getippt hat
  function goldZeigen(gold, x, y) {
    const plus = el("div", "goldPlus", "+" + ICON("muenze") + " " + zahl(gold));
    plus.style.left = x + "px";
    plus.style.top = y + "px";
    $("buehne").appendChild(plus);
    setTimeout(() => plus.remove(), 1100);
  }

  // ----- Ein Teil wurde angetippt -----
  function fangen(teil, e) {
    if (e) {
      e.stopPropagation();   // kein Treffer aufs Monster dahinter
      e.preventDefault();
    }
    if (teil.classList.contains("weg")) return;
    teil.classList.add("weg");

    const istMuenze = teil.dataset.art === "muenze";
    const gold = goldFuer(istMuenze ? REGEN_GOLD.muenze : REGEN_GOLD.bluete);
    S.gold += gold;
    S.stat.gold += gold;
    S.stat.regen = (S.stat.regen || 0) + 1;
    gefangen++;

    const buehne = $("buehne").getBoundingClientRect();
    const rahmen = teil.getBoundingClientRect();
    goldZeigen(gold, rahmen.left + rahmen.width / 2 - buehne.left, rahmen.top - buehne.top);
    ton.muenze();
    teil.remove();
    vielleichtFertig();
  }

  // ----- Ein Teil ist unten angekommen, ohne gefangen zu werden -----
  function verpassen(teil) {
    if (teil.classList.contains("weg")) return;
    teil.classList.add("weg");
    verpasst++;
    teil.remove();
    vielleichtFertig();
  }

  // ----- Sind alle Teile weg? Dann ist der Regen vorbei -----
  function vielleichtFertig() {
    if (gefangen + verpasst < REGEN_TEILE) return;
    laeuft = false;
    if (verpasst === 0) {
      const bonus = goldFuer(REGEN_GOLD.alle);
      S.gold += bonus;
      S.stat.gold += bonus;
      S.stat.regenPerfekt = (S.stat.regenPerfekt || 0) + 1;
      ui.meldung(ICON("bluete") + T(` Alle gefangen! Bonus: ${zahl(bonus)} Gold`, E` Caught them all! Bonus: ${zahl(bonus)} gold`), "gut");
      ton.frei();
    }
    if ($("regenFeld")) $("regenFeld").remove();
  }

  // ----- Den Regen starten -----
  function starten() {
    if (laeuft) return;
    laeuft = true;
    gefangen = 0;
    verpasst = 0;

    const feld = el("div", "", "");
    feld.id = "regenFeld";
    feld.style.setProperty("--buehneHoehe", $("buehne").clientHeight + "px");   // wie weit die Teile fallen
    $("buehne").appendChild(feld);

    // Welche Teile Münzen sind: zufällige Plätze
    const plaetze = [...Array(REGEN_TEILE).keys()].sort(() => Math.random() - 0.5);
    const muenzen = new Set(plaetze.slice(0, REGEN_MUENZEN));

    for (let i = 0; i < REGEN_TEILE; i++) {
      const art = muenzen.has(i) ? "muenze" : "bluete";
      const teil = el("button", "regenTeil " + art, ICON(art));
      teil.dataset.art = art;
      teil.setAttribute("aria-label", art === "muenze" ? T("Münze", "Coin") : T("Blüte", "Bloom"));
      const fallzeit = 3.6 + Math.random() * 1.6;                                 // Sekunden bis unten
      const start = i / REGEN_TEILE * REGEN_DAUER + Math.random() * 0.4;          // Sekunden bis es losfällt
      teil.style.left = (6 + Math.random() * 82).toFixed(1) + "%";
      teil.style.animationDuration = fallzeit.toFixed(2) + "s";
      teil.style.animationDelay = start.toFixed(2) + "s";
      teil.onpointerdown = e => fangen(teil, e);
      teil.onanimationend = () => verpassen(teil);
      // Sicherheitsnetz: Pausiert der Browser die Animation (z. B. Tab gewechselt),
      // gilt das Teil nach seiner Fallzeit trotzdem als verpasst – der Regen hängt nie.
      setTimeout(() => verpassen(teil), (start + fallzeit + 0.3) * 1000);
      // Fängerwichtel (Wichtelwerkstatt): fängt jedes Teil irgendwo im oberen Teil des Falls
      if (werkstattAn("regen")) setTimeout(() => fangen(teil), (start + fallzeit * (0.25 + Math.random() * 0.35)) * 1000);
      feld.appendChild(teil);
    }

    ui.meldung(ICON("bluete") + T(" Blütenregen! Tippe die Blüten an!", " Bloom shower! Tap the blooms!"), "gut");
    ton.frei();
  }

  // ----- Jede Sekunde: Ist es Zeit für den nächsten Regen? -----
  function takt() {
    if (laeuft || document.hidden) return;
    const fensterOffen = !!document.querySelector(".overlay");
    if (Date.now() < naechster) return;
    if (fensterOffen) return;   // warten, bis das Fenster zu ist
    const [von, bis] = REGEN_ABSTAND;
    naechster = Date.now() + (von + Math.random() * (bis - von)) * 1000;
    starten();
  }

  function aufbauen() {
    setInterval(takt, 1000);
  }

  return { aufbauen, starten, takt };
})();
