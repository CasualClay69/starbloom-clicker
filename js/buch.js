"use strict";
// =====================================================
//  STARBLOOM CLICKER – Monster-Sammelbuch
//  Eine Seite je Landschaft: alle Monsterarten, Wache und Oberwächter. Wer schon besiegt wurde, ist bunt
//  und zeigt, wie oft. Unbekannte Monster sind nur als Schatten zu sehen.
// =====================================================
const buch = (() => {
  let seite = 0;
  const zahlen = () => S.stat.buch || {};
  function eintraege(li) {
    const L = LANDSCHAFTEN[li];
    return [...L.monster.map((n, i) => ({ art: i, de: n[0], en: n[1] })),
      { art: "wache", de: L.wache[0], en: L.wache[1] }, { art: "boss", de: L.boss[0], en: L.boss[1] }];
  }
  function glitzerZahl(li) { return eintraege(li).filter(e => zahlen()[buchSchluessel(li, e.art) + "-g"] > 0).length; }
  function entdeckt(li) { return eintraege(li).filter(e => zahlen()[buchSchluessel(li, e.art)] > 0).length; }
  function gesamt() {
    let hat = 0, alle = 0;
    LANDSCHAFTEN.forEach((L, li) => { hat += entdeckt(li); alle += eintraege(li).length; });
    return { hat, alle };
  }
  // höchste Landschaft, die man schon betreten hat (weitere Seiten bleiben zu)
  function offeneSeiten() { return Math.min(LANDSCHAFTEN.length, landschaftVon(Math.max(S.rekord, S.hoechste)) + 1); }

  function karte(li, e) {
    const n = zahlen()[buchSchluessel(li, e.art)] || 0, art = e.art === "boss" ? "boss" : e.art === "wache" ? "wache" : "normal";
    const titel = e.art === "boss" ? T("Oberwächter", "Head Guardian") : e.art === "wache" ? T("Wächter", "Guardian") : "";
    const g = typeof e.art === "number" ? zahlen()[buchSchluessel(li, e.art) + "-g"] || 0 : 0;   // Glitzer-Variante gefangen?
    const stempel = g ? `<div class="glitzerStempel" title="${T(`Glitzer-Variante ${g}× gefangen`, E`Glitter variant caught ${g}×`)}"><div class="glitzerMini">${monsterSvg(artBild(li, e.art), li, "normal")}</div>${ICON("funkel")}</div>` : "";
    return `<div class="buchKarte${n ? "" : " unbekannt"}${e.art === "boss" ? " ober" : ""}">
      <div class="buchBild">${monsterSvg(artBild(li, e.art), li, art)}</div>${stempel}
      ${titel ? `<span class="buchTitel">${titel}</span>` : ""}
      <b>${n ? N(e) : "???"}</b>
      <small>${n ? T(`${zahl(n)}× besiegt`, E`defeated ${zahl(n)}×`) : T("noch nicht getroffen", "not met yet")}</small></div>`;
  }
  function zeichnen(f) {
    const offen = offeneSeiten(), li = Math.min(seite, offen - 1), L = LANDSCHAFTEN[li], g = gesamt();
    const inhalt = f.querySelector(".fensterInhalt");
    inhalt.innerHTML = `<div class="buchKopf">
        <button class="knopf klein rund" id="buchZurueck" ${li <= 0 ? "disabled" : ""}>${ICON("links")}</button>
        <div class="buchSeite" style="--h1:${L.himmel[0]};--h2:${L.huegel[0]}"><b>${N(L)}</b><small>${T("Gebiet", "Zones")} ${li * 10 + 1}–${li * 10 + 10} · ${entdeckt(li)} / ${eintraege(li).length} ${T("entdeckt", "found")}${glitzerZahl(li) ? ` · ${ICON("funkel")} ${glitzerZahl(li)} ${T("Glitzer", "glitter")}` : ""}</small></div>
        <button class="knopf klein rund" id="buchVor" ${li >= offen - 1 ? "disabled" : ""} title="${li >= offen - 1 && li < LANDSCHAFTEN.length - 1 ? T("Nächste Landschaft noch nicht entdeckt", "Next land not discovered yet") : ""}">${ICON("rechts")}</button>
      </div>
      <div class="buchRaster">${eintraege(li).map(e => karte(li, e)).join("")}</div>
      <p class="buchFuss">${T("Insgesamt", "In total")} <b>${g.hat} / ${g.alle}</b> ${T("Monster entdeckt", "monsters found")} · ${T("Seite", "Page")} ${li + 1} / ${LANDSCHAFTEN.length}</p>`;
    inhalt.querySelector("#buchZurueck").onclick = () => { seite = li - 1; zeichnen(f); };
    inhalt.querySelector("#buchVor").onclick = () => { seite = li + 1; zeichnen(f); };
  }
  function oeffnen() {
    seite = M ? M.li : 0;
    const f = ui.fenster(`${ICON("buch")} ${T("Monster-Sammelbuch", "Monster Book")}`, "");
    f.classList.add("buchFenster");
    zeichnen(f);
  }
  function aufbauen() {
    const k = $("knopfBuch");
    k.innerHTML = ICON("buch"); k.title = T("Monster-Sammelbuch", "Monster Book");
    k.onclick = oeffnen;
  }
  return { aufbauen, oeffnen, gesamt };
})();
