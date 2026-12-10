"use strict";
// =====================================================
//  STARBLOOM CLICKER – das Ende der großen Reise
//
//  Worum geht es?
//    Wenn man Nimmerbunt (den Oberwächter im Regenbogenland, Gebiet 150) zum ersten Mal besiegt,
//    kommt ein kurzer Abspann mit drei Bildern:
//      1. Nimmerbunt wird von grau zu bunt
//      2. eine kleine Geschichte, warum er die Farben genommen hat
//      3. Dank an alle Helden und Begleiter (wie ein Film-Abspann)
//    Danach gibt es die Urkunde "Starbloom-Held" mit Name, Spielzeit und Datum.
//    Das Spiel geht danach ganz normal weiter.
//
//  Die Spielzeit und das Datum stehen in S.stat.ende (wird in spiel.js beim Sieg gespeichert).
// =====================================================
const ende = (() => {
  let bildNr = 0;   // welches Abspann-Bild gerade zu sehen ist


  // ----- Die drei Bilder des Abspanns -----
  function szenen() {
    return [
      {
        klasse: "abVerwandlung",
        bild: `<div class="abWolke"><div class="abGrau">${nimmerbuntSvg(false)}</div><div class="abBunt">${nimmerbuntSvg(true)}</div></div>`,
        text: T("<h2>Geschafft!</h2><p>Nimmerbunt ist besiegt!</p>", "<h2>You did it!</h2><p>Nevercolor is defeated!</p>"),
      },
      {
        klasse: "abGeschichte",
        bild: `<div class="abWolke"><div class="abBunt da">${nimmerbuntSvg(true)}</div></div>`,
        text: T("<p>Nimmerbunt hatte alle Farben gemopst, weil ihm so langweilig war.</p><p>Jetzt gibt er sie zurück – und möchte am liebsten mitspielen!</p>",
          "<p>Nevercolor took all the colors because he was so bored.</p><p>Now he gives them back – and would love to play along!</p>"),
      },
      {
        klasse: "abDank",
        bild: dankRolle(),
        text: "",
      },
    ];
  }

  // Das dritte Bild: alle Helden, die man angeheuert hat, und alle Begleiter
  function dankRolle() {
    // Pippa ist immer dabei, die anderen Helden nur, wenn man sie angeheuert hat
    const helden = HELDEN.filter((held, nr) => nr === 0 || S.stufen[nr] > 0);
    const heldenBilder = helden.map(held =>
      `<figure><div>${heldSvg(held)}</div><figcaption>${N(held).split(" ")[0]}</figcaption></figure>`   // nur der Vorname
    ).join("");

    const tiere = BEGLEITER.filter(tier => begleiterStand().tiere[tier.id]);
    let tierTeil = "";
    if (tiere.length) {
      const tierBilder = tiere.map(tier =>
        `<figure><div>${begleiterSvg(tier, false)}</div><figcaption>${N(tier)}</figcaption></figure>`
      ).join("");
      tierTeil = `<h3>${T("… und an deine Begleiter", "… and your companions")}</h3>
          <div class="abHelden">${tierBilder}</div>`;
    }

    return `<div class="abRolle"><div class="abRolleInnen">
          <h3>${T("Danke an alle Helden", "Thanks to all the heroes")}</h3>
          <div class="abHelden">${heldenBilder}</div>
          ${tierTeil}
          <h3>${T("Ein Spiel von", "A game by")}</h3><p class="abName">Stefan R.</p>
          <p class="abName klein">${T("Danke fürs Spielen!", "Thanks for playing!")}</p>
        </div></div>`;
  }


  // ----- Abspann starten (wird aus spiel.js aufgerufen) -----
  function abspann() {
    if ($("abspann")) return;   // läuft schon
    ui.fensterZu();
    bildNr = 0;

    const abspannEl = el("div", "abspann");
    abspannEl.id = "abspann";
    abspannEl.innerHTML = `<div class="abBuehne"></div><button class="knopf haupt abWeiter"></button>`;
    abspannEl.querySelector(".abWeiter").onclick = weiter;
    document.body.appendChild(abspannEl);

    ton.frei();
    bildZeigen();
  }

  // Das aktuelle Bild auf die Bühne bringen
  function bildZeigen() {
    const abspannEl = $("abspann");
    const alleSzenen = szenen();
    const szene = alleSzenen[bildNr];

    const buehne = abspannEl.querySelector(".abBuehne");
    buehne.className = "abBuehne " + szene.klasse;
    buehne.innerHTML = szene.bild + (szene.text ? `<div class="abText">${szene.text}</div>` : "");

    // Beim letzten Bild heißt der Knopf "Zur Urkunde"
    const istLetztes = bildNr >= alleSzenen.length - 1;
    abspannEl.querySelector(".abWeiter").textContent = istLetztes ? T("Zur Urkunde", "To the certificate") : T("Weiter", "Next");
  }

  // Klick auf "Weiter": nächstes Bild – oder nach dem letzten Bild die Urkunde
  function weiter() {
    if (bildNr < szenen().length - 1) {
      bildNr++;
      bildZeigen();
      ton.kauf();
      return;
    }
    const abspannEl = $("abspann");
    if (abspannEl) abspannEl.remove();
    urkunde();
  }


  // ----- Die Urkunde (auch später über die Optionen erreichbar) -----
  function urkunde() {
    const sieg = S.stat.ende;
    if (!sieg) return;   // Nimmerbunt noch nicht besiegt

    const inhalt = `<div class="urkunde">
        <div class="urkInnen">
          <span class="urkOben">${T("Urkunde", "Certificate")}</span>
          <h3>${T("Starbloom-Held", "Starbloom Hero")}</h3>
          <input class="urkName" id="urkName" maxlength="24" autocomplete="off" placeholder="${T("Hier deinen Namen eintragen", "Write your name here")}" aria-label="${T("Name", "Name")}">
          <p>${T("hat Nimmerbunt besiegt und dem Regenbogenland alle Farben zurückgebracht.", "defeated Nevercolor and brought all the colors back to Rainbow Land.")}</p>
          <div class="urkBild">${nimmerbuntSvg(true)}</div>
          <div class="urkZeilen"><span>${T("Spielzeit", "Play time")}</span><b>${dauer(sieg.zeit)}</b>
            <span>${T("Datum", "Date")}</span><b>${new Date(sieg.datum).toLocaleDateString(ORT())}</b></div>
          <span class="urkUnten">Starbloom Clicker · ${T("ein Spiel von Stefan R.", "a game by Stefan R.")}</span>
        </div></div>
      <p class="hinweis">${T("Das Abenteuer geht weiter: Hinter Gebiet 150 warten noch stärkere Monster, Sticker und Begleiter.",
        "The adventure goes on: beyond zone 150 there are even stronger monsters, stickers and companions.")}</p>`;

    const knoepfe = [
      [T("Drucken", "Print"), () => window.print()],
      [T("Weiter spielen", "Keep playing"), ui.fensterZu, "haupt"],
    ];
    const fenster = ui.fenster(`${ICON("regenbogen")} ${T("Deine Urkunde", "Your certificate")}`, inhalt, knoepfe);
    fenster.classList.add("urkundeFenster");

    // Das Namensfeld: was man eintippt, wird sofort gespeichert
    const namensFeld = fenster.querySelector("#urkName");
    namensFeld.value = S.name || "";
    namensFeld.oninput = () => {
      S.name = namensFeld.value.slice(0, 24);
      speichern();
    };
  }

  return { abspann, urkunde };
})();
