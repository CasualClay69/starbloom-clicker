"use strict";
// =====================================================
//  STARBLOOM CLICKER – Sternenbaum
//  Sternblüten aus der Sternenreise werden hier ausgegeben. Jeder Knoten hat mehrere Stufen und
//  öffnet sich, sobald der Knoten davor (vor) mindestens Stufe 1 hat. Der Baum bleibt bei jeder Reise.
// =====================================================
const sternenbaum = (() => {
  let gewaehlt = "herz", fensterEl = null;
  const AST_FARBE = { herz: "#ff9fcf", kraft: "#ffb3a8", zauber: "#c9b8ff", gold: "#ffe27a" };
  const PROZENT = ["alle", "krit", "schatz", "abklingen", "ernte"];

  // Wert für die Anzeige bei Stufe L (schon passend für textDe/textEn)
  function anzeigeWert(k, L) {
    const f = x => x.toLocaleString(ORT(), { maximumFractionDigits: 2 });
    if (k.art === "kosten") return Math.round((1 - Math.pow(k.wert, L)) * 100);
    if (k.rechnung === "mal") return f(Math.pow(k.wert, L));
    if (PROZENT.includes(k.art)) return f(Math.round(Math.abs(k.wert) * L * 1000) / 10);
    return f(k.wert * L);
  }
  const text = (k, L) => T(k.textDe(anzeigeWert(k, L)), k.textEn(anzeigeWert(k, L)));
  function zustand(k) {
    if (!baumOffen(k)) return "zu";
    if (baumStufe(k.id) >= k.max) return "voll";
    return S.blueten >= baumPreis(k) ? "kaufbar" : "offen";
  }
  function gesamtStufen() { return STERNENBAUM.reduce((s, k) => s + baumStufe(k.id), 0); }
  function maxStufen() { return STERNENBAUM.reduce((s, k) => s + k.max, 0); }
  function etwasKaufbar() { return STERNENBAUM.some(k => zustand(k) === "kaufbar"); }

  function zeichnen() {
    const f = fensterEl; if (!f || !f.isConnected) return;
    const inhalt = f.querySelector(".fensterInhalt");
    const linien = STERNENBAUM.filter(k => k.vor).map(k => {
      const v = STERNENBAUM.find(x => x.id === k.vor);
      return `<line x1="${v.x}" y1="${v.y}" x2="${k.x}" y2="${k.y}" class="${baumStufe(v.id) > 0 ? "an" : ""}"/>`;
    }).join("");
    const knoten = STERNENBAUM.map(k => {
      const z = zustand(k);
      return `<button class="baumKnoten ${z}${k.id === gewaehlt ? " gewaehlt" : ""}" data-id="${k.id}" style="left:${k.x}%;top:${k.y}%;--f:${AST_FARBE[k.ast]}" aria-label="${N(k)}">
        ${ICON(z === "zu" ? "schloss" : k.icon)}<span class="baumStufe">${baumStufe(k.id)}/${k.max}</span></button>`;
    }).join("");
    const k = STERNENBAUM.find(x => x.id === gewaehlt), L = baumStufe(k.id), z = zustand(k);
    const vor = k.vor && STERNENBAUM.find(x => x.id === k.vor);
    const info = `<div class="baumInfo" style="--f:${AST_FARBE[k.ast]}">
        <div class="baumInfoKopf">${ICON(k.icon)}<b>${N(k)}</b><span>${T("Stufe", "Level")} ${L} / ${k.max}</span></div>
        <p>${L > 0 ? `${T("Jetzt", "Now")}: <b>${text(k, L)}</b>` : T("Noch nicht gelernt.", "Not learned yet.")}
          ${L < k.max ? `<br>${T("Nächste Stufe", "Next level")}: <b>${text(k, L + 1)}</b>` : `<br><b>${T("Ganz ausgebaut!", "Fully grown!")}</b>`}</p>
        ${z === "zu" ? `<p class="baumHinweis">${ICON("schloss")} ${T(`Lerne zuerst „${N(vor)}“.`, E`Learn “${N(vor)}” first.`)}</p>`
          : L < k.max ? `<button class="knopf haupt" id="baumKauf" ${z === "kaufbar" ? "" : "disabled"}>${T("Lernen für", "Learn for")} ${ICON("bluete")} ${zahl(baumPreis(k))}</button>` : ""}
      </div>`;
    inhalt.innerHTML = `<div class="baumKopf"><span>${ICON("bluete")} <b>${zahl(S.blueten)}</b> ${T("Sternblüten", "Starblooms")}</span>
        <span>${T("Baum", "Tree")}: ${gesamtStufen()} / ${maxStufen()}</span></div>
      <div class="baumFlaeche"><svg class="baumLinien" viewBox="0 0 100 100" preserveAspectRatio="none">${linien}</svg>${knoten}</div>${info}`;
    inhalt.querySelectorAll(".baumKnoten").forEach(b => b.onclick = () => { gewaehlt = b.dataset.id; zeichnen(); });
    const kauf = inhalt.querySelector("#baumKauf");
    if (kauf) kauf.onclick = () => {
      if (baumKaufen(k.id)) { ton.frei(); ui.alles(); zeichnen(); const n = inhalt.querySelector(`.baumKnoten[data-id="${k.id}"]`); if (n) n.classList.add("gelernt"); }
    };
  }
  function oeffnen() {
    S.stat.baumOffen = (S.stat.baumOffen || 0) + 1;
    fensterEl = ui.fenster(`${ICON("baum")} ${T("Sternenbaum", "Star Tree")}`, "");
    fensterEl.classList.add("baumFenster");
    zeichnen();
  }
  // Knopf oben: sichtbar, sobald es Sternblüten gibt oder gab; hüpft, wenn etwas lernbar ist
  function knopf() {
    const k = $("knopfBaum");
    k.classList.toggle("versteckt", !(S.blueten > 0 || gesamtStufen() > 0));
    k.classList.toggle("bereit", etwasKaufbar());
  }
  function aufbauen() {
    const k = $("knopfBaum");
    k.innerHTML = ICON("baum"); k.title = T("Sternenbaum", "Star Tree");
    k.onclick = oeffnen;
    knopf(); setInterval(knopf, 500);
  }
  return { aufbauen, oeffnen, zeichnen, etwasKaufbar };
})();
