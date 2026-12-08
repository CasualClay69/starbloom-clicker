"use strict";
// =====================================================
//  STARBLOOM CLICKER – Formel-Editor (F8)
//  Alle Werte aus REGEL_LISTE plus Startkosten und Grundschaden der Helden.
//  Gespeichert in localStorage "starbloom-regeln" als { regel: {...}, helden: { id: {kosten, schaden} } }.
//  Dasselbe JSON versteht die Simulation: node werkzeuge/simulation.js 4 0 regeln.json
// =====================================================
const SPEICHER_REGELN = "starbloom-regeln";
const HELDEN_STANDARD = HELDEN.map(h => ({ kosten: h.kosten, schaden: h.schaden }));

function regelnAnwenden(daten) {
  Object.assign(REGEL, REGEL_STANDARD);
  HELDEN.forEach((h, i) => Object.assign(h, HELDEN_STANDARD[i]));
  if (!daten) return;
  for (const [k, v] of Object.entries(daten.regel || {})) if (k in REGEL && isFinite(Number(v))) REGEL[k] = Number(v);
  for (const [id, w] of Object.entries(daten.helden || {})) {
    const h = HELDEN.find(x => x.id === id); if (!h) continue;
    if (isFinite(Number(w.kosten))) h.kosten = Number(w.kosten);
    if (isFinite(Number(w.schaden))) h.schaden = Number(w.schaden);
  }
}
function regelnAktuell() {   // nur Abweichungen vom Standard
  const regel = {}, helden = {};
  for (const k of Object.keys(REGEL_STANDARD)) if (REGEL[k] !== REGEL_STANDARD[k]) regel[k] = REGEL[k];
  HELDEN.forEach((h, i) => {
    const s = HELDEN_STANDARD[i], d = {};
    if (h.kosten !== s.kosten) d.kosten = h.kosten;
    if (h.schaden !== s.schaden) d.schaden = h.schaden;
    if (Object.keys(d).length) helden[h.id] = d;
  });
  return { regel, helden };
}
// beim Start: gespeicherte Regeln laden
try { regelnAnwenden(JSON.parse(localStorage.getItem(SPEICHER_REGELN) || "null")); } catch (e) { console.warn(e); }

const editor = (() => {
  let entwurf = null, vorschauHeld = 1;

  function oeffnen() {
    entwurf = { regel: { ...REGEL }, helden: HELDEN.map(h => ({ id: h.id, kosten: h.kosten, schaden: h.schaden })) };
    const inhalt = el("div", "editor");
    const gruppen = [...new Set(REGEL_LISTE.map(r => r[2]))];
    let links = `<div class="edSpalte">`;
    for (const g of gruppen) {
      links += `<h3>${gruppenName(g)}</h3>`;
      for (const [k, std, gg, textDe, schritt, textEn] of REGEL_LISTE.filter(r => r[2] === g)) {
        const text = T(textDe, textEn);
        links += `<label class="edZeile${entwurf.regel[k] !== std ? " geaendert" : ""}"><span>${text}<small>${k} · ${T("Standard", "default")} ${std}</small></span>
          <input type="number" step="${schritt}" data-regel="${k}" value="${entwurf.regel[k]}"></label>`;
      }
    }
    links += `<h3>${T("Helden: Startkosten und Grundschaden", "Heroes: base cost and base damage")}</h3><table class="edHelden"><tr><th></th><th>${T("Kosten Stufe 1", "Cost level 1")}</th><th>${T("Schaden pro Stufe", "Damage per level")}</th></tr>`;
    HELDEN.forEach((h, i) => {
      links += `<tr><td>${N(h)}</td><td>${h.klick ? `<small>${T("eigene Formel (oben)", "own formula (above)")}</small>` : `<input type="number" data-held="${i}" data-feld="kosten" value="${h.kosten}">`}</td>
        <td>${h.klick ? `<small>${T("Klick-Heldin", "click hero")}</small>` : `<input type="number" data-held="${i}" data-feld="schaden" value="${h.schaden}">`}</td></tr>`;
    });
    links += `</table></div>`;
    inhalt.innerHTML = `${links}<div class="edSpalte edVorschau">
      <h3>${T("Vorschau", "Preview")}</h3>
      <div class="formelText" id="edFormeln"></div>
      <div id="edZonen"></div>
      <h3>${T("Held", "Hero")} <select id="edHeldWahl">${HELDEN.map((h, i) => `<option value="${i}" ${i === vorschauHeld ? "selected" : ""}>${N(h)}</option>`).join("")}</select></h3>
      <div id="edHeld"></div>
      <h3>${T("Sternblüten bei Sternenreise", "Starblooms on star journey")}</h3>
      <div id="edBlueten"></div>
      <p class="hinweis">${T("Tipp: „JSON kopieren“ in eine Datei speichern und mit <code>node werkzeuge/simulation.js 4 0 datei.json</code> durchrechnen lassen.", "Tip: save “Copy JSON” to a file and run <code>node werkzeuge/simulation.js 4 0 file.json</code>.")}</p>
    </div>`;
    inhalt.addEventListener("input", e => {
      const t = e.target;
      if (t.dataset.regel) { entwurf.regel[t.dataset.regel] = Number(t.value); t.closest(".edZeile").classList.toggle("geaendert", Number(t.value) !== REGEL_STANDARD[t.dataset.regel]); }
      if (t.dataset.held) entwurf.helden[t.dataset.held][t.dataset.feld] = Number(t.value);
      if (t.id === "edHeldWahl") vorschauHeld = Number(t.value);
      vorschau();
    });
    const f = ui.fenster(`${ICON("formel")} ${T("Formel-Editor", "Formula editor")}`, inhalt, [
      [T("Standard", "Defaults"), standard, "gefahr"],
      [T("JSON einfügen", "Paste JSON"), einfuegen],
      [T("JSON kopieren", "Copy JSON"), kopieren],
      [T("Abbrechen", "Cancel"), ui.fensterZu],
      [T("Übernehmen", "Apply"), uebernehmen, "haupt"],
    ]);
    f.classList.add("breit");
    inhalt.querySelector("#edHeldWahl").addEventListener("change", e => { vorschauHeld = Number(e.target.value); vorschau(); });
    vorschau();
  }
  function gruppenName(g) {
    const en = { Monster: "Monsters", "Wächter": "Guardians", Gold: "Gold", Helden: "Heroes", Klicken: "Clicking", Sternenreise: "Star journey", Sonstiges: "Other" };
    return T(g, en[g] || g);
  }
  // Formeln mit Entwurfswerten berechnen (REGEL kurz austauschen)
  function mitEntwurf(fn) {
    const altR = { ...REGEL }, altH = HELDEN.map(h => ({ kosten: h.kosten, schaden: h.schaden }));
    Object.assign(REGEL, entwurf.regel);
    HELDEN.forEach((h, i) => { h.kosten = entwurf.helden[i].kosten; h.schaden = entwurf.helden[i].schaden; });
    try { return fn(); } finally { Object.assign(REGEL, altR); HELDEN.forEach((h, i) => Object.assign(h, altH[i])); }
  }
  function vorschau() {
    mitEntwurf(() => {
      const R = REGEL;
      $("edFormeln").innerHTML = `
        <div><b>${T("Lebenskraft", "Health")}(z)</b> = ${R.lebenBasis} × ${R.wachstumFrueh}<sup>min(z, ${R.wachstumGrenze}) − 1</sup> × ${R.wachstumSpaet}<sup>max(0, z − ${R.wachstumGrenze})</sup> + ${R.lebenLinear} × (z − 1)</div>
        <div><b>${T("Wächter", "Guardian")}</b> = ${T("Lebenskraft", "Health")} × ${R.bossLeben} · ${T("alle", "every")} ${R.bossAlle} ${T("Gebiete", "zones")} · ${R.bossZeit} s</div>
        <div><b>Gold(z)</b> = (${T("Lebenskraft", "Health")} ÷ ${R.goldTeiler} + ${R.goldProGebiet} × z) × ${R.goldFaktor}${R.bossGold !== 1 ? ` · ${T("Wächter", "guardian")} ×${R.bossGold}` : ""}</div>
        <div><b>${T("Preis Pippa", "Pippa cost")}(L)</b> = ⌊(${R.klickKostenAnfang} + L) × ${R.klickKostenWachstum}<sup>L − 1</sup>⌋ ${T("bis Stufe", "up to level")} ${R.klickKostenGrenze}, ${T("danach", "then")} ⌊${R.klickKostenSpaet} × ${R.klickKostenWachstum}<sup>L − 1</sup>⌋${R.kostenFaktor !== 1 ? " × " + R.kostenFaktor : ""}</div>
        <div><b>${T("Heldenpreis", "Hero cost")}(L)</b> = ${T("Startkosten", "base cost")} × ${R.kostenFaktor} × ${R.kostenWachstum}<sup>L</sup></div>
        <div><b>${T("Heldenschaden", "Hero damage")}(L)</b> = ${T("Grundschaden", "base damage")} × L × ${R.meilenstein1Mal}<sup>⌊L/${R.meilenstein1Alle}⌋</sup> × ${R.meilenstein2Mal}<sup>⌊L/${R.meilenstein2Alle}⌋</sup> × ${R.schadenFaktor}</div>
        <div><b>${T("Sternblüten", "Starblooms")}</b> = ⌊(${T("Gebiet", "zone")} − ${R.staubAb})<sup>${R.staubExponent}</sup> ÷ ${R.staubTeiler}⌋ + 1 · ${T("werden im Sternenbaum ausgegeben", "spent in the Star Tree")}</div>`;
      const zonen = [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 150, 200];
      $("edZonen").innerHTML = `<table class="edTabelle"><tr><th>${T("Gebiet", "Zone")}</th><th>${T("Lebenskraft", "Health")}</th><th>${T("Wächter", "Guardian")}</th><th>Gold</th><th>${T("Wächter-Gold", "Guardian gold")}</th><th>${T("Gold pro Gebiet", "Gold per zone")}</th></tr>
        ${zonen.map(z => `<tr><td>${z}</td><td>${zahl(lebenskraft(z))}</td><td>${zahl(lebenskraft(z) * R.bossLeben)}</td><td>${zahl(goldNormal(z))}</td><td>${zahl(Math.ceil(goldNormal(z) * R.bossGold))}</td><td>${zahl(goldNormal(z) * R.monsterProGebiet)}</td></tr>`).join("")}</table>`;
      const h = HELDEN[vorschauHeld], stufen = [1, 10, 25, 50, 75, 100, 150, 200, 300];
      $("edHeld").innerHTML = `<table class="edTabelle"><tr><th>${T("Stufe", "Level")}</th><th>${T("Preis nächste Stufe", "Next level cost")}</th><th>${T("Summe bis hier", "Total so far")}</th><th>${h.klick ? T("Klickschaden", "Click damage") : T("Schaden/Sek.", "DPS")}</th></tr>
        ${stufen.map(L => `<tr><td>${L}</td><td>${zahl(heldKosten(h, L))}</td><td>${zahl(heldKostenN(h, 0, L))}</td><td>${zahl(h.klick ? (R.klickBasis + R.klickProStufe * L * meilensteinFaktor(L)) : heldSchaden(h, L))}</td></tr>`).join("")}</table>`;
      $("edBlueten").innerHTML = `<table class="edTabelle"><tr>${[70, 80, 90, 100, 120, 150, 200].map(z => `<th>${z}</th>`).join("")}</tr><tr>${[70, 80, 90, 100, 120, 150, 200].map(z => `<td>${zahl(sternenstaubFuer(z))}</td>`).join("")}</tr></table>`;
    });
  }
  function uebernehmen() {
    Object.assign(REGEL, entwurf.regel);
    HELDEN.forEach((h, i) => { h.kosten = entwurf.helden[i].kosten; h.schaden = entwurf.helden[i].schaden; });
    localStorage.setItem(SPEICHER_REGELN, JSON.stringify(regelnAktuell()));
    ui.fensterZu(); ui.alles(); neuesMonster();
    ui.meldung(T("Formeln übernommen", "Formulas applied"), "gut");
  }
  function standard() {
    entwurf = { regel: { ...REGEL_STANDARD }, helden: HELDEN_STANDARD.map((s, i) => ({ id: HELDEN[i].id, ...s })) };
    document.querySelectorAll(".editor [data-regel]").forEach(i => { i.value = entwurf.regel[i.dataset.regel]; i.closest(".edZeile").classList.remove("geaendert"); });
    document.querySelectorAll(".editor [data-held]").forEach(i => { i.value = entwurf.helden[i.dataset.held][i.dataset.feld]; });
    vorschau();
  }
  function kopieren() {
    const alt = mitEntwurf(() => regelnAktuell());
    const text = JSON.stringify(alt, null, 2);
    navigator.clipboard?.writeText(text).then(() => ui.meldung(T("JSON kopiert", "JSON copied"), "gut"), () => prompt("JSON", text));
  }
  function einfuegen() {
    const text = prompt(T("JSON hier einfügen:", "Paste JSON here:"));
    if (!text) return;
    try {
      const d = JSON.parse(text);
      for (const [k, v] of Object.entries(d.regel || {})) if (k in entwurf.regel) entwurf.regel[k] = Number(v);
      for (const [id, w] of Object.entries(d.helden || {})) { const e = entwurf.helden.find(x => x.id === id); if (e) Object.assign(e, w); }
      document.querySelectorAll(".editor [data-regel]").forEach(i => { i.value = entwurf.regel[i.dataset.regel]; i.closest(".edZeile").classList.toggle("geaendert", entwurf.regel[i.dataset.regel] !== REGEL_STANDARD[i.dataset.regel]); });
      document.querySelectorAll(".editor [data-held]").forEach(i => { i.value = entwurf.helden[i.dataset.held][i.dataset.feld]; });
      vorschau();
    } catch (e) { alert(T("Das ist kein gültiges JSON.", "That is not valid JSON.")); }
  }
  return { oeffnen };
})();
