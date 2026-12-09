"use strict";
// =====================================================
//  STARBLOOM CLICKER – das Ende der großen Reise
//  Nimmerbunt (Oberwächter im Regenbogenland, Gebiet 150) wird zum ersten Mal besiegt:
//  kurzer Abspann in drei Bildern, danach die Urkunde „Starbloom-Held“ mit Name und Spielzeit.
//  Das Spiel geht danach ganz normal endlos weiter.
// =====================================================
const ende = (() => {
  let bild = 0;

  function szenen() {
    const tiere = BEGLEITER.filter(t => begleiterStand().tiere[t.id]);
    return [
      { klasse: "abVerwandlung",
        bild: `<div class="abWolke"><div class="abGrau">${nimmerbuntSvg(false)}</div><div class="abBunt">${nimmerbuntSvg(true)}</div></div>`,
        text: T("<h2>Geschafft!</h2><p>Nimmerbunt ist besiegt!</p>", "<h2>You did it!</h2><p>Nevercolor is defeated!</p>") },
      { klasse: "abGeschichte",
        bild: `<div class="abWolke"><div class="abBunt da">${nimmerbuntSvg(true)}</div></div>`,
        text: T("<p>Nimmerbunt hatte alle Farben gemopst, weil ihm so langweilig war.</p><p>Jetzt gibt er sie zurück – und möchte am liebsten mitspielen!</p>",
          "<p>Nevercolor took all the colors because he was so bored.</p><p>Now he gives them back – and would love to play along!</p>") },
      { klasse: "abDank",
        bild: `<div class="abRolle"><div class="abRolleInnen">
          <h3>${T("Danke an alle Helden", "Thanks to all the heroes")}</h3>
          <div class="abHelden">${HELDEN.filter((h, i) => S.stufen[i] > 0 || i === 0).map(h => `<figure><div>${heldSvg(h)}</div><figcaption>${N(h).split(" ")[0]}</figcaption></figure>`).join("")}</div>
          ${tiere.length ? `<h3>${T("… und an deine Begleiter", "… and your companions")}</h3>
          <div class="abHelden">${tiere.map(t => `<figure><div>${begleiterSvg(t, false)}</div><figcaption>${N(t)}</figcaption></figure>`).join("")}</div>` : ""}
          <h3>${T("Ein Spiel von", "A game by")}</h3><p class="abName">Stefan R.</p>
          <p class="abName klein">${T("Danke fürs Spielen!", "Thanks for playing!")}</p>
        </div></div>`,
        text: "" },
    ];
  }

  function abspann() {
    if ($("abspann")) return;
    ui.fensterZu();
    bild = 0;
    const a = el("div", "abspann"); a.id = "abspann";
    a.innerHTML = `<div class="abBuehne"></div><button class="knopf haupt abWeiter"></button>`;
    a.querySelector(".abWeiter").onclick = weiter;
    document.body.appendChild(a);
    ton.frei();
    zeigen();
  }
  function zeigen() {
    const a = $("abspann"), sz = szenen(), s = sz[bild];
    const b = a.querySelector(".abBuehne");
    b.className = "abBuehne " + s.klasse;
    b.innerHTML = `${s.bild}${s.text ? `<div class="abText">${s.text}</div>` : ""}`;
    a.querySelector(".abWeiter").textContent = bild < sz.length - 1 ? T("Weiter", "Next") : T("Zur Urkunde", "To the certificate");
  }
  function weiter() {
    if (bild < szenen().length - 1) { bild++; zeigen(); ton.kauf(); return; }
    const a = $("abspann"); if (a) a.remove();
    urkunde();
  }

  function urkunde() {
    const e = S.stat.ende; if (!e) return;
    const inhalt = `<div class="urkunde">
        <div class="urkInnen">
          <span class="urkOben">${T("Urkunde", "Certificate")}</span>
          <h3>${T("Starbloom-Held", "Starbloom Hero")}</h3>
          <input class="urkName" id="urkName" maxlength="24" autocomplete="off" placeholder="${T("Hier deinen Namen eintragen", "Write your name here")}" aria-label="${T("Name", "Name")}">
          <p>${T("hat Nimmerbunt besiegt und dem Regenbogenland alle Farben zurückgebracht.", "defeated Nevercolor and brought all the colors back to Rainbow Land.")}</p>
          <div class="urkBild">${nimmerbuntSvg(true)}</div>
          <div class="urkZeilen"><span>${T("Spielzeit", "Play time")}</span><b>${dauer(e.zeit)}</b>
            <span>${T("Datum", "Date")}</span><b>${new Date(e.datum).toLocaleDateString(ORT())}</b></div>
          <span class="urkUnten">Starbloom Clicker · ${T("ein Spiel von Stefan R.", "a game by Stefan R.")}</span>
        </div></div>
      <p class="hinweis">${T("Das Abenteuer geht weiter: Hinter Gebiet 150 warten noch stärkere Monster, Sticker und Begleiter.",
        "The adventure goes on: beyond zone 150 there are even stronger monsters, stickers and companions.")}</p>`;
    const f = ui.fenster(`${ICON("regenbogen")} ${T("Deine Urkunde", "Your certificate")}`, inhalt, [
      [T("Drucken", "Print"), () => window.print()],
      [T("Weiter spielen", "Keep playing"), ui.fensterZu, "haupt"],
    ]);
    f.classList.add("urkundeFenster");
    const n = f.querySelector("#urkName");
    n.value = S.name || "";
    n.oninput = () => { S.name = n.value.slice(0, 24); speichern(); };
  }

  return { abspann, urkunde };
})();
