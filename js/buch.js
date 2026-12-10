"use strict";
// =====================================================
//  STARBLOOM CLICKER – Monster-Sammelbuch
//
//  Worum geht es?
//    Für jede Landschaft gibt es eine Buchseite. Darauf stehen alle Monsterarten dieser
//    Landschaft, dazu der Wächter und der Oberwächter.
//    Wen man schon besiegt hat, sieht man bunt (mit "5× besiegt").
//    Wen man noch nicht getroffen hat, sieht man nur als dunklen Schatten mit "???".
//    Hat man die seltene Glitzer-Variante gefangen, gibt es einen kleinen Stempel.
//
//  Wo wird gezählt?
//    In S.stat.buch. Der Schlüssel kommt von buchSchluessel(landschaft, art), z. B.
//      "0-2"      → Landschaft 0, Monsterart 2: so oft besiegt
//      "0-2-g"    → davon so oft als Glitzer-Monster
//      "0-wache"  → Wächter von Landschaft 0
//      "0-boss"   → Oberwächter von Landschaft 0
// =====================================================
const buch = (() => {
  let seite = 0;   // welche Landschaft gerade aufgeschlagen ist (0 = erste)

  // Alle Besiegt-Zähler (oder ein leeres Objekt bei einem neuen Spielstand)
  function zaehler() {
    return S.stat.buch || {};
  }

  // Alle Einträge einer Buchseite: erst die normalen Monster, dann Wächter und Oberwächter.
  // Jeder Eintrag: { art, de, en } – art ist eine Zahl (Monsterart) oder "wache" / "boss".
  function eintraege(landschaftNr) {
    const land = LANDSCHAFTEN[landschaftNr];
    const liste = [];
    land.monster.forEach((name, artNr) => {
      liste.push({ art: artNr, de: name[0], en: name[1] });
    });
    liste.push({ art: "wache", de: land.wache[0], en: land.wache[1] });
    liste.push({ art: "boss", de: land.boss[0], en: land.boss[1] });
    return liste;
  }

  // Wie oft wurde dieser Eintrag besiegt?
  function besiegtZahl(landschaftNr, art) {
    return zaehler()[buchSchluessel(landschaftNr, art)] || 0;
  }

  // Wie oft wurde die Glitzer-Variante gefangen? (Nur normale Monster können glitzern.)
  function glitzerFang(landschaftNr, art) {
    if (typeof art !== "number") return 0;
    return zaehler()[buchSchluessel(landschaftNr, art) + "-g"] || 0;
  }

  // Wie viele Einträge einer Seite schon entdeckt sind
  function entdeckt(landschaftNr) {
    return eintraege(landschaftNr).filter(e => besiegtZahl(landschaftNr, e.art) > 0).length;
  }

  // Wie viele Glitzer-Stempel eine Seite hat
  function glitzerZahl(landschaftNr) {
    return eintraege(landschaftNr).filter(e => glitzerFang(landschaftNr, e.art) > 0).length;
  }

  // Zahlen für das ganze Buch: { hat: entdeckt, alle: alle Einträge }
  // (wird auch vom Fortschritt-Fenster und von der Kleider-Bedingung benutzt)
  function gesamt() {
    let hat = 0, alle = 0;
    LANDSCHAFTEN.forEach((land, nr) => {
      hat += entdeckt(nr);
      alle += eintraege(nr).length;
    });
    return { hat, alle };
  }

  // Wie viele Seiten man aufschlagen darf: bis zur weitesten Landschaft, die man schon betreten hat.
  // Spätere Seiten bleiben zu, damit nichts verraten wird.
  function offeneSeiten() {
    const weitestesGebiet = Math.max(S.rekord, S.hoechste);
    return Math.min(LANDSCHAFTEN.length, landschaftVon(weitestesGebiet) + 1);
  }


  // ----- Eine Karte für einen Eintrag -----
  function karte(landschaftNr, eintrag) {
    const besiegt = besiegtZahl(landschaftNr, eintrag.art);
    const glitzer = glitzerFang(landschaftNr, eintrag.art);

    // Sorte für die Zeichnung (Wächter und Oberwächter sehen größer aus)
    let sorte = "normal";
    if (eintrag.art === "wache") sorte = "wache";
    if (eintrag.art === "boss") sorte = "boss";

    // Kleine Überschrift über dem Namen
    let titel = "";
    if (eintrag.art === "wache") titel = T("Wächter", "Guardian");
    if (eintrag.art === "boss") titel = T("Oberwächter", "Head Guardian");

    const bild = artBild(landschaftNr, eintrag.art);

    // Glitzer-Stempel (nur wenn schon gefangen)
    let stempel = "";
    if (glitzer) {
      const tipp = T(`Glitzer-Variante ${glitzer}× gefangen`, E`Glitter variant caught ${glitzer}×`);
      stempel = `<div class="glitzerStempel" title="${tipp}">
          <div class="glitzerMini">${monsterSvg(bild, landschaftNr, "normal")}</div>${ICON("funkel")}
        </div>`;
    }

    const name = besiegt ? N(eintrag) : "???";
    const unterzeile = besiegt
      ? T(`${zahl(besiegt)}× besiegt`, E`defeated ${zahl(besiegt)}×`)
      : T("noch nicht getroffen", "not met yet");

    let klassen = "buchKarte";
    if (!besiegt) klassen += " unbekannt";
    if (eintrag.art === "boss") klassen += " ober";

    return `<div class="${klassen}">
      <div class="buchBild">${monsterSvg(bild, landschaftNr, sorte)}</div>${stempel}
      ${titel ? `<span class="buchTitel">${titel}</span>` : ""}
      <b>${name}</b>
      <small>${unterzeile}</small></div>`;
  }


  // ----- Eine Buchseite zeichnen -----
  function zeichnen(fenster) {
    const offen = offeneSeiten();
    const nr = Math.min(seite, offen - 1);   // nie über die letzte offene Seite hinaus
    const land = LANDSCHAFTEN[nr];
    const buchGesamt = gesamt();

    const istErsteSeite = nr <= 0;
    const istLetzteOffene = nr >= offen - 1;
    const gibtNochMehrLaender = nr < LANDSCHAFTEN.length - 1;
    const vorTipp = istLetzteOffene && gibtNochMehrLaender ? T("Nächste Landschaft noch nicht entdeckt", "Next land not discovered yet") : "";

    // Zeile unter dem Landschaftsnamen: "Gebiet 11–20 · 4 / 9 entdeckt · ✦ 1 Glitzer"
    let infoZeile = `${T("Gebiet", "Zones")} ${nr * 10 + 1}–${nr * 10 + 10} · ${entdeckt(nr)} / ${eintraege(nr).length} ${T("entdeckt", "found")}`;
    if (glitzerZahl(nr)) infoZeile += ` · ${ICON("funkel")} ${glitzerZahl(nr)} ${T("Glitzer", "glitter")}`;

    const karten = eintraege(nr).map(e => karte(nr, e)).join("");

    const inhalt = fenster.querySelector(".fensterInhalt");
    inhalt.innerHTML = `<div class="buchKopf">
        <button class="knopf klein rund" id="buchZurueck" ${istErsteSeite ? "disabled" : ""}>${ICON("links")}</button>
        <div class="buchSeite" style="--h1:${land.himmel[0]};--h2:${land.huegel[0]}"><b>${N(land)}</b><small>${infoZeile}</small></div>
        <button class="knopf klein rund" id="buchVor" ${istLetzteOffene ? "disabled" : ""} title="${vorTipp}">${ICON("rechts")}</button>
      </div>
      <div class="buchRaster">${karten}</div>
      <p class="buchFuss">${T("Insgesamt", "In total")} <b>${buchGesamt.hat} / ${buchGesamt.alle}</b> ${T("Monster entdeckt", "monsters found")} · ${T("Seite", "Page")} ${nr + 1} / ${LANDSCHAFTEN.length}</p>`;

    // Blättern
    inhalt.querySelector("#buchZurueck").onclick = () => { seite = nr - 1; zeichnen(fenster); };
    inhalt.querySelector("#buchVor").onclick = () => { seite = nr + 1; zeichnen(fenster); };
  }


  // ----- Öffnen: immer auf der Seite der Landschaft, in der man gerade kämpft -----
  function oeffnen() {
    seite = M ? M.li : 0;
    const fenster = ui.fenster(`${ICON("buch")} ${T("Monster-Sammelbuch", "Monster Book")}`, "");
    fenster.classList.add("buchFenster");
    zeichnen(fenster);
  }

  // Beim Spielstart: Knopf oben rechts einrichten
  function aufbauen() {
    const knopf = $("knopfBuch");
    knopf.innerHTML = ICON("buch");
    knopf.title = T("Monster-Sammelbuch", "Monster Book");
    knopf.onclick = oeffnen;
  }

  return { aufbauen, oeffnen, gesamt };
})();
