"use strict";
// =====================================================
//  STARBLOOM CLICKER – Pippas Kleiderschrank (Etappe 5: Kosmetik)
//  12 Outfits (Hut + Kleidfarbe) für Pippa. Sie werden durch Spielziele freigeschaltet und ändern nur das Aussehen.
//  Pippas Bild (heldSvg) nimmt überall das angezogene Outfit: Heldenliste, Sprechblasen, Auftragsbrett, Abspann.
//  Gespeichert in S.kleider = { frei: { id: Zeitpunkt }, an: id } – bleibt bei der Sternenreise.
//  Geöffnet über Pippas Bild in der Heldenliste (Kleiderbügel) oder im Fortschritt-Fenster.
// =====================================================
// bed: { reihe: Sticker-Reihe, ziel } – nutzt deren Zähler und Text. Oder eigener Zähler (wert/textDe/textEn).
const KLEIDER = [
  { id: "koch", hut: "koch", farbe: "#ffb3c7", de: "Bäckerin", en: "Baker" },
  { id: "blumen", hut: "blumen", farbe: "#c8eeb2", de: "Blumenkranz", en: "Flower Crown", bed: { reihe: "gebiet", ziel: 10 } },
  { id: "pilzhut", hut: "pilzhut", farbe: "#ffe3c4", de: "Fliegenpilz-Mütze", en: "Toadstool Cap",
    bed: { wert: () => buch.gesamt().hat, ziel: 15, textDe: n => `Entdecke ${n} Monster im Sammelbuch`, textEn: n => E`Discover ${n} monsters in the book` } },
  { id: "zucker", hut: "zucker", farbe: "#ffd0ea", de: "Zuckerwatte-Haube", en: "Candyfloss Bonnet", bed: { reihe: "gebiet", ziel: 30 } },
  { id: "piratin", hut: "piratin", farbe: "#ff8a8a", de: "Piratenhut", en: "Pirate Hat", bed: { reihe: "waechter", ziel: 25 } },
  { id: "hase", hut: "hase", farbe: "#e9e4ff", de: "Hasenohren", en: "Bunny Ears",
    bed: { wert: () => begleiterAnzahl(), ziel: 3, textDe: n => `Sammle ${n} Begleiter`, textEn: n => E`Collect ${n} companions` } },
  { id: "zauber", hut: "zauber", farbe: "#b9a2ff", de: "Zauberhut", en: "Wizard Hat", bed: { reihe: "faehig", ziel: 50 } },
  { id: "biene", hut: "biene", farbe: "#ffe27a", de: "Bienen-Fühler", en: "Bee Antennae", bed: { reihe: "auftraege", ziel: 10 } },
  { id: "sternreif", hut: "sternreif", farbe: "#a9c8ff", de: "Sternen-Haarreif", en: "Star Headband", bed: { reihe: "reise", ziel: 1 } },
  { id: "schleife", hut: "schleife", farbe: "#ffc7e6", de: "Glitzerschleife", en: "Glitter Bow", bed: { reihe: "glitzer", ziel: 5 } },
  { id: "krone", hut: "kroenchen", farbe: "#ffcf8a", de: "Krönchen", en: "Little Crown", bed: { reihe: "gebiet", ziel: 100 } },
  { id: "regenbogen", hut: "regenbogen", farbe: "#bdf0d8", de: "Regenbogen-Mütze", en: "Rainbow Beanie", bed: { reihe: "ende", ziel: 1 } },
];
function kleiderStand() {
  if (!S.kleider) S.kleider = { frei: { koch: 1 }, an: "koch" };
  if (!S.kleider.frei) S.kleider.frei = { koch: 1 };
  S.kleider.frei.koch = S.kleider.frei.koch || 1;
  return S.kleider;
}
// Freigeschaltete Outfits ohne das Start-Outfit (für Sticker und Fortschritt)
function kleiderAnzahl() { const k = kleiderStand(); return KLEIDER.filter(x => x.bed && k.frei[x.id]).length; }
// Pippas Bild-Daten mit Outfit (für heldSvg). id: bestimmtes Outfit (Vorschau), sonst das angezogene
function pippaBild(basis, id) {
  const k = typeof S !== "undefined" && S ? kleiderStand() : null;
  const x = KLEIDER.find(o => o.id === (id || (k && k.an))) || KLEIDER[0];
  return { ...basis, hut: x.hut, farbe: x.farbe };
}

const kleider = (() => {
  const reiheVon = id => STICKER_REIHEN.find(r => r.id === id);
  const wert = x => x.bed.reihe ? reiheVon(x.bed.reihe).wert() : x.bed.wert();
  const text = x => x.bed.reihe ? T(reiheVon(x.bed.reihe).textDe(x.bed.ziel), reiheVon(x.bed.reihe).textEn(x.bed.ziel)) : T(x.bed.textDe(x.bed.ziel), x.bed.textEn(x.bed.ziel));

  function pruefen() {
    const k = kleiderStand();
    const neu = KLEIDER.filter(x => x.bed && !k.frei[x.id] && wert(x) >= x.bed.ziel);
    if (!neu.length) return;
    neu.forEach(x => { k.frei[x.id] = Date.now(); });
    k.neu = (k.neu || 0) + neu.length;
    neu.slice(0, 2).forEach(x => ui.meldung(`<span class="kleidMeldungBild">${heldSvg(HELDEN[0], false, x.id)}</span><span>${T("Neues Outfit für Pippa", "New outfit for Pippa")}: <b>${N(x)}</b><br><small>${T("Tippe auf Pippas Bild", "Tap Pippa's picture")}</small></span>`, "kleidMeldung"));
    ton.frei();
    marke();
  }
  // Kleiderbügel-Marke an Pippas Bild (mit Zahl, wenn es Neues gibt)
  function marke() {
    const p = document.querySelector("#held0 .heldPortrait");
    if (!p) return;
    let m = p.querySelector(".kleidMarke");
    if (!m) { m = el("span", "kleidMarke"); p.appendChild(m); }
    const n = kleiderStand().neu || 0;
    m.innerHTML = ICON("buegel") + (n ? `<b>${n}</b>` : "");
    m.classList.toggle("neu", n > 0);
  }
  function anziehen(id) {
    const k = kleiderStand();
    if (!k.frei[id]) return;
    k.an = id;
    speichern(); ton.kauf();
    bildAuffrischen();
    oeffnen();
  }
  // Pippas Bild in der Heldenliste neu zeichnen (die anderen Stellen bauen es beim Öffnen selbst)
  function bildAuffrischen() {
    const p = document.querySelector("#held0 .heldPortrait");
    if (p) { p.innerHTML = heldSvg(HELDEN[0]); marke(); }
  }
  function oeffnen() {
    const k = kleiderStand();
    k.neu = 0; marke();
    const karten = KLEIDER.map(x => {
      const frei = !!k.frei[x.id], an = k.an === x.id;
      const w = x.bed ? Math.min(wert(x), x.bed.ziel) : 0;
      return `<div class="kleidKarte${frei ? "" : " zu"}${an ? " an" : ""}">
        <div class="kleidBild">${frei ? heldSvg(HELDEN[0], false, x.id) : `<span class="kleidSchatten">${heldSvg(HELDEN[0], false, x.id)}</span><span class="kleidSchloss">${ICON("schloss")}</span>`}</div>
        <b>${frei ? N(x) : "???"}</b>
        ${frei ? (an ? `<span class="kleidAn">${ICON("haken")} ${T("Angezogen", "Wearing")}</span>` : `<button class="knopf klein" data-an="${x.id}">${T("Anziehen", "Wear")}</button>`)
          : `<small>${text(x)}</small><div class="kleidBalken"><i style="width:${(w / x.bed.ziel * 100).toFixed(1)}%"></i></div><small class="kleidStand">${zahl(w)} / ${zahl(x.bed.ziel)}</small>`}
      </div>`;
    }).join("");
    const f = ui.fenster(`${ICON("buegel")} ${T("Pippas Kleiderschrank", "Pippa's Wardrobe")}`,
      `<p class="kleidKopf"><b>${kleiderAnzahl() + 1} / ${KLEIDER.length}</b> ${T("Outfits – nur zum Schicksein, sie ändern nichts am Kampf.", "outfits – just for looking cute, they don't change the fight.")}</p><div class="kleidListe">${karten}</div>`);
    f.classList.add("kleidFenster");
    f.querySelectorAll("[data-an]").forEach(b => b.onclick = () => anziehen(b.dataset.an));
  }
  function aufbauen() {
    kleiderStand();
    const p = document.querySelector("#held0 .heldPortrait");
    if (p) { p.classList.add("kleidOeffner"); p.title = T("Pippas Kleiderschrank", "Pippa's Wardrobe"); p.onclick = oeffnen; }
    bildAuffrischen();
    setInterval(pruefen, 1000);
  }
  return { aufbauen, oeffnen, pruefen, anziehen };
})();
