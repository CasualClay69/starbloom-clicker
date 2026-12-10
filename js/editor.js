"use strict";
// =====================================================
//  STARBLOOM CLICKER – Formel-Editor (Taste F8, nur zum Ausprobieren)
//
//  Worum geht es?
//    Ein Fenster, in dem man alle Zahlen aus REGEL_LISTE (formeln.js) ändern kann,
//    dazu Startkosten und Grundschaden jedes Helden. Rechts sieht man sofort,
//    was dabei herauskommt (Tabellen für Monster, Gold, Helden, Sternblüten).
//
//  Gespeichert wird im Browser unter "starbloom-regeln", und zwar nur was vom Standard abweicht:
//    { regel: { bossZeit: 30 }, helden: { rostbart: { kosten: 40 } } }
//  Genau dieses JSON versteht auch die Simulation: node werkzeuge/simulation.js 4 0 regeln.json
//
//  In der Steam-Fassung fehlt diese Datei.
// =====================================================
const SPEICHER_REGELN = "starbloom-regeln";

// Die ursprünglichen Heldenwerte merken (zum Zurücksetzen und Vergleichen)
const HELDEN_STANDARD = HELDEN.map(held => ({ kosten: held.kosten, schaden: held.schaden }));

// Gespeicherte Änderungen auf REGEL und HELDEN anwenden (vorher alles auf Standard zurück)
function regelnAnwenden(daten) {
  Object.assign(REGEL, REGEL_STANDARD);
  HELDEN.forEach((held, nr) => Object.assign(held, HELDEN_STANDARD[nr]));
  if (!daten) return;

  for (const [name, wert] of Object.entries(daten.regel || {})) {
    if (name in REGEL && isFinite(Number(wert))) REGEL[name] = Number(wert);
  }
  for (const [id, werte] of Object.entries(daten.helden || {})) {
    const held = HELDEN.find(h => h.id === id);
    if (!held) continue;
    if (isFinite(Number(werte.kosten))) held.kosten = Number(werte.kosten);
    if (isFinite(Number(werte.schaden))) held.schaden = Number(werte.schaden);
  }
}

// Nur die Werte, die vom Standard abweichen (zum Speichern und Kopieren)
function regelnAktuell() {
  const regel = {}, helden = {};
  for (const name of Object.keys(REGEL_STANDARD)) {
    if (REGEL[name] !== REGEL_STANDARD[name]) regel[name] = REGEL[name];
  }
  HELDEN.forEach((held, nr) => {
    const standard = HELDEN_STANDARD[nr];
    const anders = {};
    if (held.kosten !== standard.kosten) anders.kosten = held.kosten;
    if (held.schaden !== standard.schaden) anders.schaden = held.schaden;
    if (Object.keys(anders).length) helden[held.id] = anders;
  });
  return { regel, helden };
}

// Beim Laden der Seite: gespeicherte Regeln übernehmen
try {
  regelnAnwenden(JSON.parse(localStorage.getItem(SPEICHER_REGELN) || "null"));
} catch (e) {
  console.warn(e);
}


const editor = (() => {
  // Der Entwurf: was im Fenster gerade eingetippt ist (erst "Übernehmen" macht es echt)
  let entwurf = null;
  let vorschauHeld = 1;   // welcher Held rechts in der Tabelle gezeigt wird


  // =====================================================
  //  Fenster öffnen
  // =====================================================
  function oeffnen() {
    entwurf = {
      regel: { ...REGEL },
      helden: HELDEN.map(held => ({ id: held.id, kosten: held.kosten, schaden: held.schaden })),
    };

    const inhalt = el("div", "editor");
    inhalt.innerHTML = linkeSpalte() + rechteSpalte();

    // Bei jeder Eingabe: Entwurf ändern und Vorschau neu rechnen
    inhalt.addEventListener("input", e => {
      const feld = e.target;
      if (feld.dataset.regel) {
        entwurf.regel[feld.dataset.regel] = Number(feld.value);
        const geaendert = Number(feld.value) !== REGEL_STANDARD[feld.dataset.regel];
        feld.closest(".edZeile").classList.toggle("geaendert", geaendert);
      }
      if (feld.dataset.held) entwurf.helden[feld.dataset.held][feld.dataset.feld] = Number(feld.value);
      if (feld.id === "edHeldWahl") vorschauHeld = Number(feld.value);
      vorschau();
    });

    const fenster = ui.fenster(`${ICON("formel")} ${T("Formel-Editor", "Formula editor")}`, inhalt, [
      [T("Standard", "Defaults"), standard, "gefahr"],
      [T("JSON einfügen", "Paste JSON"), einfuegen],
      [T("JSON kopieren", "Copy JSON"), kopieren],
      [T("Abbrechen", "Cancel"), ui.fensterZu],
      [T("Übernehmen", "Apply"), uebernehmen, "haupt"],
    ]);
    fenster.classList.add("breit");
    inhalt.querySelector("#edHeldWahl").addEventListener("change", e => {
      vorschauHeld = Number(e.target.value);
      vorschau();
    });
    vorschau();
  }

  // Links: alle Eingabefelder, nach Gruppen sortiert, und die Helden-Tabelle
  function linkeSpalte() {
    let html = `<div class="edSpalte">`;

    const gruppen = [...new Set(REGEL_LISTE.map(zeile => zeile[2]))];
    for (const gruppe of gruppen) {
      html += `<h3>${gruppenName(gruppe)}</h3>`;
      for (const [name, standardWert, , textDe, schritt, textEn] of REGEL_LISTE.filter(zeile => zeile[2] === gruppe)) {
        const geaendert = entwurf.regel[name] !== standardWert;
        html += `<label class="edZeile${geaendert ? " geaendert" : ""}"><span>${T(textDe, textEn)}<small>${name} · ${T("Standard", "default")} ${standardWert}</small></span>
          <input type="number" step="${schritt}" data-regel="${name}" value="${entwurf.regel[name]}"></label>`;
      }
    }

    html += `<h3>${T("Helden: Startkosten und Grundschaden", "Heroes: base cost and base damage")}</h3><table class="edHelden"><tr><th></th><th>${T("Kosten Stufe 1", "Cost level 1")}</th><th>${T("Schaden pro Stufe", "Damage per level")}</th></tr>`;
    HELDEN.forEach((held, nr) => {
      // Pippa hat eine eigene Formel – dort keine Eingabefelder
      const kosten = held.klick
        ? `<small>${T("eigene Formel (oben)", "own formula (above)")}</small>`
        : `<input type="number" data-held="${nr}" data-feld="kosten" value="${held.kosten}">`;
      const schaden = held.klick
        ? `<small>${T("Klick-Heldin", "click hero")}</small>`
        : `<input type="number" data-held="${nr}" data-feld="schaden" value="${held.schaden}">`;
      html += `<tr><td>${N(held)}</td><td>${kosten}</td>
        <td>${schaden}</td></tr>`;
    });
    html += `</table></div>`;
    return html;
  }

  // Rechts: Platz für die Vorschau (wird von vorschau() gefüllt)
  function rechteSpalte() {
    const heldAuswahl = HELDEN.map((held, nr) => `<option value="${nr}" ${nr === vorschauHeld ? "selected" : ""}>${N(held)}</option>`).join("");
    return `<div class="edSpalte edVorschau">
      <h3>${T("Vorschau", "Preview")}</h3>
      <div class="formelText" id="edFormeln"></div>
      <div id="edZonen"></div>
      <h3>${T("Held", "Hero")} <select id="edHeldWahl">${heldAuswahl}</select></h3>
      <div id="edHeld"></div>
      <h3>${T("Sternblüten bei Sternenreise", "Starblooms on star journey")}</h3>
      <div id="edBlueten"></div>
      <p class="hinweis">${T("Tipp: „JSON kopieren“ in eine Datei speichern und mit <code>node werkzeuge/simulation.js 4 0 datei.json</code> durchrechnen lassen.", "Tip: save “Copy JSON” to a file and run <code>node werkzeuge/simulation.js 4 0 file.json</code>.")}</p>
    </div>`;
  }

  // Gruppennamen aus formeln.js auf Englisch
  function gruppenName(gruppe) {
    const englisch = { Monster: "Monsters", "Wächter": "Guardians", Gold: "Gold", Helden: "Heroes", Klicken: "Clicking", Sternenreise: "Star journey", Sonstiges: "Other" };
    return T(gruppe, englisch[gruppe] || gruppe);
  }


  // =====================================================
  //  Vorschau
  // =====================================================

  // Eine Rechnung mit den Entwurfswerten ausführen.
  // Dafür werden REGEL und HELDEN kurz ausgetauscht und danach (immer!) zurückgesetzt.
  function mitEntwurf(rechnung) {
    const alteRegel = { ...REGEL };
    const alteHelden = HELDEN.map(held => ({ kosten: held.kosten, schaden: held.schaden }));
    Object.assign(REGEL, entwurf.regel);
    HELDEN.forEach((held, nr) => {
      held.kosten = entwurf.helden[nr].kosten;
      held.schaden = entwurf.helden[nr].schaden;
    });
    try {
      return rechnung();
    } finally {
      Object.assign(REGEL, alteRegel);
      HELDEN.forEach((held, nr) => Object.assign(held, alteHelden[nr]));
    }
  }

  function vorschau() {
    mitEntwurf(() => {
      $("edFormeln").innerHTML = formelnText();
      $("edZonen").innerHTML = gebietTabelle();
      $("edHeld").innerHTML = heldTabelle(HELDEN[vorschauHeld]);
      $("edBlueten").innerHTML = bluetenTabelle();
    });
  }

  // Die Formeln als Text mit den aktuellen Zahlen darin
  function formelnText() {
    const R = REGEL;
    return `
        <div><b>${T("Lebenskraft", "Health")}(z)</b> = ${R.lebenBasis} × ${R.wachstumFrueh}<sup>min(z, ${R.wachstumGrenze}) − 1</sup> × ${R.wachstumSpaet}<sup>max(0, z − ${R.wachstumGrenze})</sup> + ${R.lebenLinear} × (z − 1)</div>
        <div><b>${T("Wächter", "Guardian")}</b> = ${T("Lebenskraft", "Health")} × ${R.bossLeben} · ${T("alle", "every")} ${R.bossAlle} ${T("Gebiete", "zones")} · ${R.bossZeit} s</div>
        <div><b>Gold(z)</b> = (${T("Lebenskraft", "Health")} ÷ ${R.goldTeiler} + ${R.goldProGebiet} × z) × ${R.goldFaktor}${R.bossGold !== 1 ? ` · ${T("Wächter", "guardian")} ×${R.bossGold}` : ""}</div>
        <div><b>${T("Preis Pippa", "Pippa cost")}(L)</b> = ⌊(${R.klickKostenAnfang} + L) × ${R.klickKostenWachstum}<sup>L − 1</sup>⌋ ${T("bis Stufe", "up to level")} ${R.klickKostenGrenze}, ${T("danach", "then")} ⌊${R.klickKostenSpaet} × ${R.klickKostenWachstum}<sup>L − 1</sup>⌋${R.kostenFaktor !== 1 ? " × " + R.kostenFaktor : ""}</div>
        <div><b>${T("Heldenpreis", "Hero cost")}(L)</b> = ${T("Startkosten", "base cost")} × ${R.kostenFaktor} × ${R.kostenWachstum}<sup>L</sup></div>
        <div><b>${T("Heldenschaden", "Hero damage")}(L)</b> = ${T("Grundschaden", "base damage")} × L × ${R.meilenstein1Mal}<sup>⌊L/${R.meilenstein1Alle}⌋</sup> × ${R.meilenstein2Mal}<sup>⌊L/${R.meilenstein2Alle}⌋</sup> × ${R.schadenFaktor}</div>
        <div><b>${T("Sternblüten", "Starblooms")}</b> = ⌊(${T("Gebiet", "zone")} − ${R.staubAb})<sup>${R.staubExponent}</sup> ÷ ${R.staubTeiler}⌋ + 1 · ${T("werden im Sternenbaum ausgegeben", "spent in the Star Tree")}</div>`;
  }

  // Tabelle: Lebenskraft und Gold in ausgewählten Gebieten
  function gebietTabelle() {
    const R = REGEL;
    const gebiete = [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 150, 200];
    const zeilen = gebiete.map(z =>
      `<tr><td>${z}</td><td>${zahl(lebenskraft(z))}</td><td>${zahl(lebenskraft(z) * R.bossLeben)}</td><td>${zahl(goldNormal(z))}</td><td>${zahl(Math.ceil(goldNormal(z) * R.bossGold))}</td><td>${zahl(goldNormal(z) * R.monsterProGebiet)}</td></tr>`
    ).join("");
    return `<table class="edTabelle"><tr><th>${T("Gebiet", "Zone")}</th><th>${T("Lebenskraft", "Health")}</th><th>${T("Wächter", "Guardian")}</th><th>Gold</th><th>${T("Wächter-Gold", "Guardian gold")}</th><th>${T("Gold pro Gebiet", "Gold per zone")}</th></tr>
        ${zeilen}</table>`;
  }

  // Tabelle: Preis und Schaden eines Helden auf verschiedenen Stufen
  function heldTabelle(held) {
    const R = REGEL;
    const stufen = [1, 10, 25, 50, 75, 100, 150, 200, 300];
    const zeilen = stufen.map(L => {
      const schaden = held.klick ? R.klickBasis + R.klickProStufe * L * meilensteinFaktor(L) : heldSchaden(held, L);
      return `<tr><td>${L}</td><td>${zahl(heldKosten(held, L))}</td><td>${zahl(heldKostenN(held, 0, L))}</td><td>${zahl(schaden)}</td></tr>`;
    }).join("");
    return `<table class="edTabelle"><tr><th>${T("Stufe", "Level")}</th><th>${T("Preis nächste Stufe", "Next level cost")}</th><th>${T("Summe bis hier", "Total so far")}</th><th>${held.klick ? T("Klickschaden", "Click damage") : T("Schaden/Sek.", "DPS")}</th></tr>
        ${zeilen}</table>`;
  }

  // Tabelle: wie viele Sternblüten eine Reise ab Gebiet ... bringt
  function bluetenTabelle() {
    const gebiete = [70, 80, 90, 100, 120, 150, 200];
    const kopf = gebiete.map(z => `<th>${z}</th>`).join("");
    const werte = gebiete.map(z => `<td>${zahl(sternenstaubFuer(z))}</td>`).join("");
    return `<table class="edTabelle"><tr>${kopf}</tr><tr>${werte}</tr></table>`;
  }


  // =====================================================
  //  Die Knöpfe unten
  // =====================================================

  // Felder im Fenster mit den Entwurfswerten füllen
  function felderFuellen() {
    document.querySelectorAll(".editor [data-regel]").forEach(feld => {
      const name = feld.dataset.regel;
      feld.value = entwurf.regel[name];
      feld.closest(".edZeile").classList.toggle("geaendert", entwurf.regel[name] !== REGEL_STANDARD[name]);
    });
    document.querySelectorAll(".editor [data-held]").forEach(feld => {
      feld.value = entwurf.helden[feld.dataset.held][feld.dataset.feld];
    });
  }

  // "Übernehmen": Entwurf wird echt und gespeichert
  function uebernehmen() {
    Object.assign(REGEL, entwurf.regel);
    HELDEN.forEach((held, nr) => {
      held.kosten = entwurf.helden[nr].kosten;
      held.schaden = entwurf.helden[nr].schaden;
    });
    localStorage.setItem(SPEICHER_REGELN, JSON.stringify(regelnAktuell()));
    ui.fensterZu();
    ui.alles();
    neuesMonster();
    ui.meldung(T("Formeln übernommen", "Formulas applied"), "gut");
  }

  // "Standard": alle Felder auf die ursprünglichen Werte (erst "Übernehmen" speichert)
  function standard() {
    entwurf = {
      regel: { ...REGEL_STANDARD },
      helden: HELDEN_STANDARD.map((werte, nr) => ({ id: HELDEN[nr].id, ...werte })),
    };
    felderFuellen();
    vorschau();
  }

  // "JSON kopieren": Abweichungen vom Standard in die Zwischenablage
  function kopieren() {
    const text = JSON.stringify(mitEntwurf(() => regelnAktuell()), null, 2);
    navigator.clipboard?.writeText(text).then(
      () => ui.meldung(T("JSON kopiert", "JSON copied"), "gut"),
      () => prompt("JSON", text)   // falls Kopieren nicht erlaubt ist: zum Abschreiben zeigen
    );
  }

  // "JSON einfügen": Werte aus einem kopierten JSON in den Entwurf übernehmen
  function einfuegen() {
    const text = prompt(T("JSON hier einfügen:", "Paste JSON here:"));
    if (!text) return;
    try {
      const daten = JSON.parse(text);
      for (const [name, wert] of Object.entries(daten.regel || {})) {
        if (name in entwurf.regel) entwurf.regel[name] = Number(wert);
      }
      for (const [id, werte] of Object.entries(daten.helden || {})) {
        const held = entwurf.helden.find(h => h.id === id);
        if (held) Object.assign(held, werte);
      }
      felderFuellen();
      vorschau();
    } catch (e) {
      alert(T("Das ist kein gültiges JSON.", "That is not valid JSON."));
    }
  }

  return { oeffnen };
})();
