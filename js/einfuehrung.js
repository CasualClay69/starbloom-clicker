"use strict";
// =====================================================
//  STARBLOOM CLICKER – Einführung
//
//  Worum geht es?
//    Pippa erklärt neuen Spielern mit Sprechblasen, was sie als Nächstes tun können.
//    Um das Ding, das gemeint ist (z. B. den Kaufknopf), leuchtet ein Ring.
//
//  Wie funktioniert ein Schritt?
//    wann  – erst wenn das stimmt, erscheint die Sprechblase (z. B. "genug Gold für Pippa")
//    ziel  – auf welches Element auf der Seite die Blase zeigt
//    z, n  – der Schritt ist erledigt, sobald der Zähler z() um n gestiegen ist
//            (gezählt ab Spielstart bzw. ab "Einführung neu starten" in den Optionen)
//    seite – wo die Blase neben dem Ziel steht: "links", "rechts" oder "unten"
//    ohneRing – kein Leuchtring (z. B. beim Monster, das sowieso auffällt)
//    ruhig    – das Ziel wackelt oder hüpft; die Blase soll trotzdem stillstehen
//
//  Erledigte Schritte stehen in S.einf = { klick: true, pippa: true, ... }.
//  Man kann eine Blase auch mit dem Haken wegklicken – dann gilt der Schritt als erledigt.
// =====================================================
// Am Handy ist die Heldenliste ein Menü. Ist es zu, zeigt Pippa auf den Kaufknopf unter
// der Bühne (wenn er gerade diesen Helden kauft) oder sonst auf den Knopf "Helden".
function heldenZiel(heldNr) {
  if (ui.heldenSichtbar()) return $("held" + heldNr).querySelector(".kaufKnopf");
  return ui.schnellHeld() === heldNr ? $("schnellHeld") : $("knopfHelden");
}

const EINFUEHRUNG = [
  { id: "klick", seite: "links", ohneRing: true, ruhig: true,
    ziel: () => $("monster"),
    wann: () => true,
    z: () => S.stat.kills, n: 3,
    de: "Tippe auf das Monster! Jeder Treffer macht Schaden.", en: "Tap the monster! Every hit deals damage." },

  { id: "pippa", seite: "rechts",
    ziel: () => heldenZiel(0),
    wann: () => S.gold >= heldKosten(HELDEN[0], S.stufen[0]),
    z: () => S.stufen[0], n: 1,
    de: "Du hast Gold! Kauf mir eine Stufe – dann schlägst du fester zu.", en: "You have gold! Buy me a level – then you hit harder." },

  { id: "rostbart", seite: "rechts",
    ziel: () => heldenZiel(1),
    wann: () => S.gold >= heldKosten(HELDEN[1], S.stufen[1]),
    z: () => S.stufen[1], n: 1,
    de: "Hol Opa Rostbart! Er kämpft für dich, auch wenn du gerade nicht tippst.", en: "Hire Grandpa Rustbeard! He fights for you even when you're not tapping." },

  { id: "waechter", seite: "links",
    ziel: () => $("bossUhr"),
    wann: () => M && M.boss && !M.tot,
    z: () => S.stat.bosse, n: 1,
    de: "Ein Wächter! Besiege ihn, bevor die Zeit abläuft. Zu stark? Mach erst deine Helden stärker!", en: "A guardian! Beat it before time runs out. Too strong? Make your heroes stronger first!" },

  { id: "verbesserung", seite: "rechts",
    ziel: () => ui.heldenSichtbar() ? document.querySelector(".upKnopf.kaufbar") : $("schnellUp"),
    wann: () => !!document.querySelector(".upKnopf.kaufbar"),
    z: () => S.stat.upsGekauft || 0, n: 1,
    de: "Ein runder Knopf leuchtet: eine Verbesserung! Sie macht deinen Helden stärker.", en: "A round button is glowing: an upgrade! It makes your hero stronger." },

  { id: "faehig", seite: "links",
    ziel: () => $("f-hagel"),
    wann: () => faehigFrei(FAEHIGKEITEN[0]),
    z: () => S.stat.faehigGenutzt || 0, n: 1,
    de: "Neue Fähigkeit! Tippe darauf (oder drück die Taste 1) und schau, was passiert.", en: "New skill! Tap it (or press key 1) and see what happens." },

  { id: "album", seite: "links",
    ziel: () => $("knopfAlbum"),
    wann: () => stickerAnzahl() > 0,
    z: () => S.stat.albumOffen || 0, n: 1,
    de: "Juhu, dein erster Sticker! Schau ihn dir im Album an. Jeder Sticker macht deine Helden stärker.", en: "Yay, your first sticker! Take a look in the album. Every sticker makes your heroes stronger." },

  { id: "ei", seite: "links", ruhig: true,
    ziel: () => $("nest"),
    wann: () => !!(S.begleiter && S.begleiter.ei) && begleiterAnzahl() === 0,
    z: () => S.stat.geschluepft || 0, n: 1,
    de: "Ein Ei! Besiege weiter Monster – dann schlüpft dein erster Begleiter.", en: "An egg! Keep defeating monsters – then your first companion hatches." },

  { id: "auftrag", seite: "rechts", ruhig: true,
    ziel: () => $("auftragBrett"),
    wann: () => !!$("auftragBrett"),
    z: () => S.stat.auftragOffen || 0, n: 1,
    de: "Mein Auftragsbrett! Erledige kleine Aufträge für mich – dafür gibt es Belohnungen.", en: "My task board! Do little tasks for me – you get rewards for them." },

  { id: "baum", seite: "links",
    ziel: () => $("knopfBaum"),
    wann: () => S.blueten > 0 && sternenbaum.etwasKaufbar(),
    z: () => S.stat.baumGekauft || 0, n: 1,
    de: "Sternblüten! Damit lernst du im Sternenbaum neue Kräfte – und die bleiben für immer.", en: "Starblooms! Use them in the Star Tree to learn new powers – and they stay forever." },

  { id: "next", seite: "unten",
    ziel: () => document.querySelector((ui.heldenSichtbar() ? "#kaufMenge" : "#kaufMengeSchnell") + ' [data-n="next"]'),
    wann: () => S.stufen[1] >= 5,
    z: () => S.stat.nextGewaehlt || 0, n: 1,
    de: "Tipp: Mit „Next“ kaufst du gleich so viele Stufen, bis dein Held das nächste Ziel erreicht.", en: "Tip: “Next” buys just enough levels for your hero to reach the next goal." },
];


const einfuehrung = (() => {
  let blase = null;        // die Sprechblase (mit Pippas Bild, Text und Haken-Knopf)
  let ring = null;         // der Leuchtring um das Ziel
  let schrittAlt = null;   // welcher Schritt gerade gezeigt wird


  // ----- Schritte abhaken -----

  function erledigt(id) {
    return !!(S.einf && S.einf[id]);
  }

  function abhaken(id) {
    S.einf = S.einf || {};
    S.einf[id] = true;
  }

  // Hat der Spieler den Schritt geschafft? (Zähler ist seit dem Start um n gestiegen)
  function geschafft(schritt) {
    const startWert = (S.einfBasis || {})[schritt.id] || 0;
    return schritt.z() - startWert >= schritt.n;
  }

  // Ist das Ziel gerade auf dem Bildschirm zu sehen?
  function sichtbar(ziel) {
    return ziel && ziel.offsetParent !== null && !ziel.closest(".versteckt");
  }


  // ----- Beim Spielstart -----
  function aufbauen() {
    blase = el("div", "", `<div class="blasePippa">${heldSvg(HELDEN[0])}</div><p class="blaseText"></p>
      <button class="blaseZu" title="${T("Verstanden", "Got it")}">${ICON("haken")}</button>`);
    blase.id = "sprechblase";
    // Haken-Knopf: Schritt als erledigt markieren
    blase.querySelector(".blaseZu").onclick = () => {
      if (schrittAlt) abhaken(schrittAlt.id);
      aktualisieren();
    };

    ring = el("div");
    ring.id = "hinweisRing";

    document.body.append(ring, blase);
    setInterval(aktualisieren, 200);   // 5× pro Sekunde nachschauen (eigener Takt, unabhängig vom Spiel)
  }


  // ----- Der Leuchtring -----
  // Ein eigenes Element, das über das Ziel gelegt wird (so stört es dessen eigene Animationen nicht)
  function ringSetzen(ziel) {
    if (!ziel) {
      ring.classList.remove("an");
      return;
    }
    const rahmen = ziel.getBoundingClientRect();
    ring.style.left = rahmen.left + "px";
    ring.style.top = rahmen.top + "px";
    ring.style.width = rahmen.width + "px";
    ring.style.height = rahmen.height + "px";
    ring.style.borderRadius = getComputedStyle(ziel).borderRadius;   // gleiche Rundung wie das Ziel
    ring.classList.add("an");
  }

  function verstecken() {
    blase.classList.remove("an");
    ringSetzen(null);
    schrittAlt = null;
  }


  // ----- Alle 200 ms: welcher Schritt ist dran? -----
  function aktualisieren() {
    if (!blase) return;

    // Geschaffte Schritte abhaken (auch die, die gerade nicht zu sehen sind)
    for (const schritt of EINFUEHRUNG) {
      if (!erledigt(schritt.id) && geschafft(schritt)) abhaken(schritt.id);
    }

    // Ist ein Fenster offen? Dann keine Blase.
    if ($("overlay")) return verstecken();

    // Der erste Schritt, der noch offen ist, gerade passt und dessen Ziel man sieht
    const schritt = EINFUEHRUNG.find(s => !erledigt(s.id) && s.wann() && sichtbar(s.ziel()));
    if (!schritt) return verstecken();

    const ziel = schritt.ziel();
    const seite = seiteFuer(ziel, schritt);

    // Text nur neu setzen, wenn sich etwas geändert hat
    if (schritt !== schrittAlt || blase.dataset.seite !== seite) {
      schrittAlt = schritt;
      blase.dataset.seite = seite;
      blase.querySelector(".blaseText").textContent = T(schritt.de, schritt.en);
      blase.className = "an " + seite;
    }

    ringSetzen(schritt.ohneRing ? null : ziel);
    platzieren(ziel, seite, schritt.ruhig);
  }


  // ----- Wo steht die Blase? -----

  // Rahmen des Ziels OHNE seine Wackel-/Hüpf-Animation.
  // Sonst würde die Blase bei einem wackelnden Monster ständig mitwandern.
  function ruhigerRahmen(ziel) {
    const eltern = ziel.offsetParent;
    if (!eltern) return ziel.getBoundingClientRect();
    const elternRahmen = eltern.getBoundingClientRect();
    const left = elternRahmen.left + eltern.clientLeft + ziel.offsetLeft;
    const top = elternRahmen.top + eltern.clientTop + ziel.offsetTop;
    return {
      left, top,
      width: ziel.offsetWidth, height: ziel.offsetHeight,
      right: left + ziel.offsetWidth, bottom: top + ziel.offsetHeight,
    };
  }

  function rahmenVon(ziel, ruhig) {
    return ruhig ? ruhigerRahmen(ziel) : ziel.getBoundingClientRect();
  }

  // Auf dem schmalen Handy ist neben dem Ziel kein Platz.
  // Dann steht die Blase darüber – oder darunter, wenn oben zu wenig Platz ist.
  function seiteFuer(ziel, schritt) {
    const istSeitlich = schritt.seite === "links" || schritt.seite === "rechts";
    const istBreit = innerWidth >= 640;
    if (istBreit || !istSeitlich) return schritt.seite;

    const rahmen = rahmenVon(ziel, schritt.ruhig);
    return rahmen.top > 150 ? "oben" : "unten";
  }

  // Die Blase neben das Ziel schieben (und im Bildschirm halten)
  function platzieren(ziel, seite, ruhig) {
    const r = rahmenVon(ziel, ruhig);
    const b = blase.getBoundingClientRect();
    const abstand = 16;
    let x, y;

    if (seite === "rechts") {
      x = r.right + abstand;
      y = r.top + r.height / 2 - b.height / 2;
    } else if (seite === "links") {
      x = r.left - b.width - abstand;
      y = r.top + r.height / 2 - b.height / 2;
    } else if (seite === "oben") {
      x = r.left + r.width / 2 - b.width / 2;
      y = r.top - b.height - abstand;
    } else {   // unten
      x = r.left + r.width / 2 - b.width / 2;
      y = r.bottom + abstand;
    }

    // Nicht aus dem Bildschirm rutschen (8 Pixel Rand)
    x = Math.max(8, Math.min(innerWidth - b.width - 8, x));
    y = Math.max(8, Math.min(innerHeight - b.height - 8, y));
    blase.style.left = x.toFixed(0) + "px";
    blase.style.top = y.toFixed(0) + "px";

    // Die Spitze der Blase zeigt auf die Mitte des Ziels – auch wenn die Blase am Rand verschoben wurde
    const seitlich = seite === "rechts" || seite === "links";
    const spitze = seitlich ? r.top + r.height / 2 - y : r.left + r.width / 2 - x;
    const blasenLaenge = seitlich ? b.height : b.width;
    const spitzeImRahmen = Math.max(22, Math.min(blasenLaenge - 22, spitze));
    blase.style.setProperty("--spitze", spitzeImRahmen.toFixed(0) + "px");
  }


  // ----- "Einführung neu starten" (Optionen) -----
  // Alle Schritte wieder offen; die Zähler zählen ab jetzt neu.
  function neuStarten() {
    S.einf = {};
    S.einfBasis = {};
    for (const schritt of EINFUEHRUNG) S.einfBasis[schritt.id] = schritt.z();
    schrittAlt = null;
    aktualisieren();
  }

  return { aufbauen, aktualisieren, neuStarten };
})();
