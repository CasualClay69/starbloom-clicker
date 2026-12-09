"use strict";
// =====================================================
//  STARBLOOM CLICKER – Weg zu 100 %
//  Ein Knopf oben (Ring zeigt den Gesamtfortschritt) öffnet eine Übersicht: wo man steht und was noch fehlt.
//  Es zählt nur, was dauerhaft bleibt (Sternenreisen setzen es nicht zurück):
//  Sticker, Monsterbuch, Begleiter, Sternenbaum, Pippas Outfits, höchstes Gebiet und das Finale.
// =====================================================
const fortschritt = (() => {
  const ZIEL_GEBIET = 150;
  const liVonGebiet = z => Math.floor((z - 1) / 10) % LANDSCHAFTEN.length;

  // ----- die einzelnen Bereiche -----
  function bereiche() {
    const buchZahlen = S.stat.buch || {};
    const buchArten = li => [...LANDSCHAFTEN[li].monster.map((_, a) => a), "wache", "boss"];
    const st = begleiterStand();
    const baumMax = STERNENBAUM.reduce((s, k) => s + k.max, 0), baumHat = STERNENBAUM.reduce((s, k) => s + Math.min(k.max, baumStufe(k.id)), 0);
    const b = buch.gesamt();
    const rekord = Math.min(S.rekord || 1, ZIEL_GEBIET);
    return [
      { id: "sticker", icon: "album", gewicht: 25, hat: stickerAnzahl(), alle: STICKER.length,
        name: T("Sticker-Album", "Sticker Album"), oeffnen: () => album.oeffnen(), fehlt: stickerFehlt },
      { id: "buch", icon: "buch", gewicht: 20, hat: b.hat, alle: b.alle,
        name: T("Monster-Sammelbuch", "Monster Book"), oeffnen: () => buch.oeffnen(), fehlt: () => buchFehlt(buchZahlen, buchArten) },
      { id: "begleiter", icon: "pfote", gewicht: 15, hat: BEGLEITER.filter(t => st.tiere[t.id]).length, alle: BEGLEITER.length,
        name: T("Begleiter", "Companions"), oeffnen: () => begleiter.oeffnen(), fehlt: () => begleiterFehlt(st) },
      { id: "baum", icon: "bluete", gewicht: 15, hat: baumHat, alle: baumMax,
        name: T("Sternenbaum", "Star Tree"), oeffnen: () => sternenbaum.oeffnen(), fehlt: baumFehlt },
      { id: "kleider", icon: "buegel", gewicht: 5, hat: kleiderAnzahl() + 1, alle: KLEIDER.length,
        name: T("Pippas Kleiderschrank", "Pippa's Wardrobe"), oeffnen: () => kleider.oeffnen(), fehlt: kleiderFehlt },
      { id: "gebiet", icon: "flagge", gewicht: 15, hat: rekord, alle: ZIEL_GEBIET,
        name: T("Gebiete", "Zones"), fehlt: () => gebietFehlt(rekord) },
      { id: "finale", icon: "regenbogen", gewicht: 5, hat: S.stat.ende ? 1 : 0, alle: 1,
        name: T("Finale", "Finale"), fehlt: () => [T("Besiege Nimmerbunt in Gebiet 150 und bring die Farben zurück.", "Defeat Nevercolor in zone 150 and bring back the colors.")] },
    ];
  }
  function prozent() {
    const liste = bereiche(), summe = liste.reduce((s, x) => s + x.gewicht, 0);
    const p = liste.reduce((s, x) => s + x.gewicht * Math.min(1, x.hat / x.alle), 0) / summe * 100;
    return p >= 100 ? 100 : Math.min(99.9, p);   // 100 % erst, wenn wirklich alles da ist
  }
  const pText = p => (p >= 100 ? "100" : p < 10 ? p.toFixed(1) : Math.floor(p)).toString().replace(".", T(",", ".")) + " %";

  // ----- was fehlt noch? (kurze Hinweise, das Nächste zuerst) -----
  function stickerFehlt() {
    const offen = STICKER.filter(s => !S.sticker[s.id]).map(s => ({ s, anteil: Math.min(1, s.reihe.wert() / s.ziel) })).sort((a, b) => b.anteil - a.anteil);
    return offen.slice(0, 4).map(({ s, anteil }) => `${T(s.reihe.textDe(s.ziel), s.reihe.textEn(s.ziel))} <small>${zahl(Math.min(s.reihe.wert(), s.ziel))} / ${zahl(s.ziel)} · ${Math.floor(anteil * 100)}&nbsp;%</small>`);
  }
  function buchFehlt(zahlen, arten) {
    const bis = liVonGebiet(Math.min(S.rekord || 1, ZIEL_GEBIET));
    const zeilen = [];
    LANDSCHAFTEN.forEach((L, li) => {
      const fehlen = arten(li).filter(a => !(zahlen[buchSchluessel(li, a)] > 0)).length;
      if (!fehlen) return;
      zeilen.push(li <= bis
        ? T(`${N(L)}: noch ${fehlen} Monster`, E`${N(L)}: ${fehlen} monsters to go`)
        : T(`${N(L)}: noch nicht entdeckt (ab Gebiet ${li * 10 + 1})`, E`${N(L)}: not discovered yet (from zone ${li * 10 + 1})`));
    });
    return zeilen.slice(0, 4).concat(zeilen.length > 4 ? [T(`… und ${zeilen.length - 4} weitere Länder`, E`… and ${zeilen.length - 4} more lands`)] : []);
  }
  function begleiterFehlt(st) {
    const zeilen = [];
    if (st.ei) zeilen.push(T(`Ein Ei im Nest: noch ${st.ei.noch} Monster bis zum Schlüpfen.`, E`An egg in the nest: ${st.ei.noch} more monsters until it hatches.`));
    else if (BEGLEITER.some(t => !st.tiere[t.id])) zeilen.push(T("Besiege Wächter – manchmal lassen sie ein Ei fallen.", "Defeat guardians – sometimes they drop an egg."));
    const fehlen = BEGLEITER.filter(t => !st.tiere[t.id]);
    if (fehlen.length) zeilen.push(T(`Noch versteckt in: ${fehlen.map(t => N(LANDSCHAFTEN[t.li])).join(", ")}`, E`Still hiding in: ${fehlen.map(t => N(LANDSCHAFTEN[t.li])).join(", ")}`));
    return zeilen;
  }
  function baumFehlt() {
    const offen = STERNENBAUM.filter(k => baumStufe(k.id) < k.max);
    if (!offen.length) return [];
    const kosten = offen.reduce((s, k) => { let x = 0; for (let L = baumStufe(k.id); L < k.max; L++) x += baumKosten(k, L); return s + x; }, 0);
    const naechst = offen.filter(k => !k.vor || baumStufe(k.vor) > 0).sort((a, b) => baumPreis(a) - baumPreis(b))[0];
    const zeilen = [T(`Für den ganzen Baum fehlen noch ${zahl(kosten)} Sternblüten (du hast ${zahl(S.blueten)}).`, E`The whole tree still needs ${zahl(kosten)} Starblooms (you have ${zahl(S.blueten)}).`)];
    if (naechst) zeilen.push(T(`Am günstigsten: ${N(naechst)} für ${zahl(baumPreis(naechst))} Sternblüten`, E`Cheapest next: ${N(naechst)} for ${zahl(baumPreis(naechst))} Starblooms`));
    if (!S.stat.reisen) zeilen.push(T(`Sternblüten gibt es bei der Sternenreise (ab Gebiet ${REGEL.staubAb + 1}).`, E`You get Starblooms on a star journey (from zone ${REGEL.staubAb + 1}).`));
    return zeilen;
  }
  function kleiderFehlt() {
    const k = kleiderStand();
    return KLEIDER.filter(x => x.bed && !k.frei[x.id]).slice(0, 3).map(x => {
      const r = x.bed.reihe && STICKER_REIHEN.find(y => y.id === x.bed.reihe);
      const w = Math.min(r ? r.wert() : x.bed.wert(), x.bed.ziel);
      return `${r ? T(r.textDe(x.bed.ziel), r.textEn(x.bed.ziel)) : T(x.bed.textDe(x.bed.ziel), x.bed.textEn(x.bed.ziel))} <small>${zahl(w)} / ${zahl(x.bed.ziel)}</small>`;
    });
  }
  function gebietFehlt(rekord) {
    if (rekord >= ZIEL_GEBIET) return [];
    const L = LANDSCHAFTEN[liVonGebiet(rekord)];
    return [T(`Du bist in Gebiet ${rekord} (${N(L)}) – noch ${ZIEL_GEBIET - rekord} Gebiete bis zum Regenbogenland-Ende.`, E`You are in zone ${rekord} (${N(L)}) – ${ZIEL_GEBIET - rekord} more zones to the end of Rainbow Land.`)];
  }

  // ----- Fenster -----
  function oeffnen() {
    const liste = bereiche(), p = prozent();
    const zeilen = liste.map(x => {
      const anteil = Math.min(1, x.hat / x.alle), fertig = anteil >= 1;
      const hinweise = fertig ? [] : x.fehlt();
      return `<div class="fsBereich${fertig ? " fertig" : ""}">
        <div class="fsKopf"><span class="fsIcon">${ICON(x.icon)}</span><b>${x.name}</b>
          <span class="fsZahl">${fertig ? ICON("haken") : ""}${zahl(x.hat)} / ${zahl(x.alle)}</span>
          ${x.oeffnen ? `<button class="knopf klein" data-oeffnen="${x.id}">${T("Ansehen", "View")}</button>` : ""}</div>
        <div class="fsBalken"><i style="width:${(anteil * 100).toFixed(1)}%"></i></div>
        ${hinweise.length ? `<ul class="fsFehlt">${hinweise.map(h => `<li>${h}</li>`).join("")}</ul>` : `<p class="fsGeschafft">${T("Geschafft!", "Done!")}</p>`}</div>`;
    }).join("");
    const kopf = `<div class="fsGesamt">${ring(p, 92)}<div><b>${p >= 100 ? T("Alles geschafft – du bist ein echter Starbloom-Held!", "All done – you are a true Starbloom hero!") : T("Dein Weg zu 100 %", "Your path to 100 %")}</b>
      <small>${T("Zählt nur, was bei der Sternenreise bleibt: Sticker, Monsterbuch, Begleiter, Sternenbaum, Pippas Outfits, Gebiete und das Finale.", "Only things that stay after a star journey count: stickers, monster book, companions, Star Tree, Pippa's outfits, zones and the finale.")}</small></div></div>`;
    const f = ui.fenster(`${ICON("flagge")} ${T("Fortschritt", "Progress")}`, kopf + zeilen);
    f.classList.add("fortschrittFenster");
    f.querySelectorAll("[data-oeffnen]").forEach(k => k.onclick = () => liste.find(x => x.id === k.dataset.oeffnen).oeffnen());
  }
  // Fortschrittsring als SVG (Größe in px)
  function ring(p, g) {
    const r = 15, u = 2 * Math.PI * r;
    return `<span class="fsRing" style="width:${g}px;height:${g}px"><svg viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="${r}" fill="#fff" stroke="#f1e3ee" stroke-width="5"/>
      <circle cx="18" cy="18" r="${r}" fill="none" stroke="${p >= 100 ? "#74d66c" : "#ff7eb6"}" stroke-width="5" stroke-linecap="round"
        stroke-dasharray="${(u * p / 100).toFixed(2)} ${u.toFixed(2)}" transform="rotate(-90 18 18)"/></svg><b>${pText(p)}</b></span>`;
  }
  let zuletzt = "";
  function knopf() {
    const k = $("knopfFortschritt"), p = prozent(), text = pText(p);
    if (text === zuletzt) return;
    zuletzt = text;
    k.innerHTML = ring(p, 40);
    k.title = T(`Fortschritt: ${text}`, E`Progress: ${text}`);
    k.setAttribute("aria-label", k.title);
  }
  function aufbauen() {
    $("knopfFortschritt").onclick = oeffnen;
    knopf();
    setInterval(knopf, 2000);
  }
  return { aufbauen, oeffnen, prozent };
})();
