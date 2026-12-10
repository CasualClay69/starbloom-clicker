"use strict";
// =====================================================
//  TÖNE – kleine Klänge, direkt im Browser erzeugt (keine Sound-Dateien)
//
//  So funktioniert ein Ton:
//    Ein "Oszillator" summt in einer Tonhöhe (Frequenz in Hertz, z. B. 440 = Kammerton A).
//    Ein "Lautstärkeregler" (Gain) macht ihn am Anfang laut und lässt ihn schnell leiser werden.
//    Wahlweise rutscht die Tonhöhe während des Tons zu einer zweiten Frequenz (bisFrequenz).
//
//  Benutzen:  ton.klick()  ton.krit()  ton.muenze()  ton.kauf()  ton.besiegt()  ton.faehig()  ton.frei()
//  Ist der Ton in den Optionen aus (S.ton), passiert einfach nichts.
// =====================================================
const ton = (() => {
  // Der "Tonmischer" des Browsers. Wird erst beim ersten Ton erzeugt,
  // weil Browser Klänge erst nach einer Berührung/einem Klick erlauben.
  let tonMischer = null;

  // Spielt einen einzelnen Ton.
  // frequenz    – Tonhöhe am Anfang (Hertz)
  // dauer       – wie lange der Ton klingt (Sekunden)
  // klangArt    – "sine" (weich), "triangle" (hell), "square" (piepsig), "sawtooth" (schnarrend)
  // lautstaerke – Startlautstärke (0 bis 1, hier immer sehr leise)
  // bisFrequenz – wenn angegeben, gleitet die Tonhöhe bis dorthin
  function spiel(frequenz, dauer, klangArt = "sine", lautstaerke = 0.08, bisFrequenz) {
    if (!S.ton) return;   // Ton ist ausgeschaltet
    try {
      tonMischer = tonMischer || new (window.AudioContext || window.webkitAudioContext)();
      const summer = tonMischer.createOscillator();
      const regler = tonMischer.createGain();
      const jetzt = tonMischer.currentTime;

      // Tonhöhe
      summer.type = klangArt;
      summer.frequency.setValueAtTime(frequenz, jetzt);
      if (bisFrequenz) summer.frequency.exponentialRampToValueAtTime(bisFrequenz, jetzt + dauer);

      // Lautstärke: sofort laut, dann bis zum Ende fast auf null
      regler.gain.setValueAtTime(lautstaerke, jetzt);
      regler.gain.exponentialRampToValueAtTime(0.0001, jetzt + dauer);

      // Verbinden: Summer → Regler → Lautsprecher, dann starten und rechtzeitig stoppen
      summer.connect(regler).connect(tonMischer.destination);
      summer.start(jetzt);
      summer.stop(jetzt + dauer);
    } catch (e) {
      // Kein Ton möglich (z. B. alter Browser) – das Spiel läuft einfach ohne weiter.
    }
  }

  return {
    // Monster antippen: kurzer, leicht zufälliger "Plopp" nach unten
    klick: () => spiel(260 + Math.random() * 60, 0.07, "triangle", 0.05, 140),
    // Kritischer Treffer: heller Piepser nach oben
    krit: () => spiel(520, 0.15, "square", 0.04, 980),
    // Münze eingesammelt: hohes "Pling"
    muenze: () => spiel(1320, 0.09, "sine", 0.04, 1760),
    // Etwas gekauft: zwei Töne kurz nacheinander
    kauf: () => {
      spiel(660, 0.08, "triangle", 0.05);
      setTimeout(() => spiel(990, 0.1, "triangle", 0.05), 60);
    },
    // Monster besiegt: Ton rutscht nach unten
    besiegt: () => spiel(400, 0.25, "sine", 0.06, 90),
    // Fähigkeit benutzt: schnarrender Ton nach oben
    faehig: () => { spiel(500, 0.2, "sawtooth", 0.03, 1200); },
    // Etwas freigeschaltet: kleiner Dreiklang (C – E – G)
    frei: () => [523, 659, 784].forEach((frequenz, i) => setTimeout(() => spiel(frequenz, 0.14, "triangle", 0.05), i * 90)),
  };
})();
