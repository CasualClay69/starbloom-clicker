"use strict";
// =====================================================
//  STARBLOOM CLICKER – Weg zu 100 %
//
//  Worum geht es?
//    Oben rechts ist ein runder Knopf mit einem Ring. Der Ring zeigt, wie viel Prozent vom Spiel man geschafft hat.
//    Tippt man darauf, öffnet sich eine Übersicht: für jeden Bereich ein Balken und kurze Hinweise,
//    was als Nächstes fehlt.
//
//  Was zählt?
//    Nur was dauerhaft bleibt (die Sternenreise setzt es nicht zurück). Jeder Bereich hat ein Gewicht:
//      Sticker 20 · Monsterbuch 20 · Begleiter 15 · Sternenbaum 10 · Wichtelwerkstatt 5 · Sternbilder 5 · Pippas Outfits 5 · Gebiete bis 150 15 · Finale 5
//    Beispiel: Hat man die Hälfte aller Sticker, bringt das 25 × 0,5 = 12,5 Prozentpunkte.
//
//  Neuer dauerhafter Inhalt? Dann hier als Bereich ergänzen.
// =====================================================
const fortschritt = (() => {
  const ZIEL_GEBIET = 150;   // bis hierhin zählen die Gebiete (dort wartet Nimmerbunt)

  // In welcher Landschaft liegt ein Gebiet? (10 Gebiete pro Landschaft)
  function landschaftVonGebiet(gebiet) {
    return Math.floor((gebiet - 1) / 10) % LANDSCHAFTEN.length;
  }


  // =====================================================
  //  Die Bereiche
  // =====================================================
  //  Jeder Bereich: id, icon, gewicht, hat (geschafft), alle (insgesamt), name,
  //                 oeffnen (Fenster zum "Ansehen", optional), fehlt (Hinweise, was noch fehlt)
  function bereiche() {
    const buchZahlen = buch.gesamt();
    const tiere = begleiterStand().tiere;
    const rekord = Math.min(S.rekord || 1, ZIEL_GEBIET);

    // Sternenbaum: alle gelernten Stufen / alle Stufen
    let baumHat = 0, baumMax = 0;
    for (const knoten of STERNENBAUM) {
      baumHat += Math.min(knoten.max, baumStufe(knoten.id));
      baumMax += knoten.max;
    }

    return [
      { id: "sticker", icon: "album", gewicht: 20, hat: stickerAnzahl(), alle: STICKER.length,
        name: T("Sticker-Album", "Sticker Album"), oeffnen: () => album.oeffnen(), fehlt: stickerFehlt },

      { id: "buch", icon: "buch", gewicht: 20, hat: buchZahlen.hat, alle: buchZahlen.alle,
        name: T("Monster-Sammelbuch", "Monster Book"), oeffnen: () => buch.oeffnen(), fehlt: buchFehlt },

      { id: "begleiter", icon: "pfote", gewicht: 15, hat: BEGLEITER.filter(tier => tiere[tier.id]).length, alle: BEGLEITER.length,
        name: T("Begleiter", "Companions"), oeffnen: () => begleiter.oeffnen(), fehlt: begleiterFehlt },

      { id: "baum", icon: "bluete", gewicht: 10, hat: baumHat, alle: baumMax,
        name: T("Sternenbaum", "Star Tree"), oeffnen: () => sternenbaum.oeffnen(), fehlt: baumFehlt },

      { id: "werkstatt", icon: "zahnrad", gewicht: 5, hat: werkstattStufenGesamt(), alle: werkstattStufenMax(),
        name: T("Wichtelwerkstatt", "Sprite Workshop"), oeffnen: () => werkstatt.oeffnen(), fehlt: werkstattFehlt },

      { id: "sternbilder", icon: "sternschnuppe", gewicht: 5, hat: sternbilderAnzahl(), alle: STERNBILDER.length,
        name: T("Sternbilder", "Constellations"), oeffnen: () => sternbilder.sammlung(), fehlt: sternbildFehlt },

      { id: "kleider", icon: "buegel", gewicht: 5, hat: kleiderAnzahl() + 1, alle: KLEIDER.length,   // +1 = Start-Outfit
        name: T("Pippas Kleiderschrank", "Pippa's Wardrobe"), oeffnen: () => kleider.oeffnen(), fehlt: kleiderFehlt },

      { id: "gebiet", icon: "flagge", gewicht: 15, hat: rekord, alle: ZIEL_GEBIET,
        name: T("Gebiete", "Zones"), fehlt: () => gebietFehlt(rekord) },

      { id: "finale", icon: "regenbogen", gewicht: 5, hat: S.stat.ende ? 1 : 0, alle: 1,
        name: T("Finale", "Finale"),
        fehlt: () => [T("Besiege Nimmerbunt in Gebiet 150 und bring die Farben zurück.", "Defeat Nevercolor in zone 150 and bring back the colors.")] },
    ];
  }

  // Gesamtprozent: jeder Bereich zählt nach seinem Gewicht
  function prozent() {
    let summeGewichte = 0, summePunkte = 0;
    for (const bereich of bereiche()) {
      const anteil = Math.min(1, bereich.hat / bereich.alle);   // 0 bis 1
      summeGewichte += bereich.gewicht;
      summePunkte += bereich.gewicht * anteil;
    }
    const p = summePunkte / summeGewichte * 100;
    // 100 % erst, wenn wirklich alles da ist (sonst würde 99,96 % schon als "100 %" angezeigt)
    return p >= 100 ? 100 : Math.min(99.9, p);
  }

  // Prozent als Text: "7,5 %" (unter 10 mit Kommastelle), "42 %", "100 %"
  function prozentText(p) {
    let text;
    if (p >= 100) text = "100";
    else if (p < 10) text = p.toFixed(1);
    else text = String(Math.floor(p));
    return text.replace(".", T(",", ".")) + " %";
  }


  // =====================================================
  //  Was fehlt noch? (kurze Hinweise, das Nächste zuerst)
  // =====================================================

  // Die 4 Sticker, bei denen man am weitesten ist
  function stickerFehlt() {
    const offen = STICKER
      .filter(sticker => !S.sticker[sticker.id])
      .map(sticker => ({ sticker, anteil: Math.min(1, sticker.reihe.wert() / sticker.ziel) }))
      .sort((a, b) => b.anteil - a.anteil);   // am weitesten zuerst

    return offen.slice(0, 4).map(({ sticker, anteil }) => {
      const reihe = sticker.reihe;
      const aufgabe = T(reihe.textDe(sticker.ziel), reihe.textEn(sticker.ziel));
      const stand = `${zahl(Math.min(reihe.wert(), sticker.ziel))} / ${zahl(sticker.ziel)} · ${Math.floor(anteil * 100)}&nbsp;%`;
      return `${aufgabe} <small>${stand}</small>`;
    });
  }

  // Pro Landschaft: wie viele Monster fehlen noch im Buch
  function buchFehlt() {
    const zaehler = S.stat.buch || {};
    const bisLandschaft = landschaftVonGebiet(Math.min(S.rekord || 1, ZIEL_GEBIET));
    const zeilen = [];

    LANDSCHAFTEN.forEach((land, nr) => {
      const arten = [...land.monster.map((_, artNr) => artNr), "wache", "boss"];
      const fehlen = arten.filter(art => !(zaehler[buchSchluessel(nr, art)] > 0)).length;
      if (!fehlen) return;

      if (nr <= bisLandschaft) {
        zeilen.push(T(`${N(land)}: noch ${fehlen} Monster`, E`${N(land)}: ${fehlen} monsters to go`));
      } else {
        zeilen.push(T(`${N(land)}: noch nicht entdeckt (ab Gebiet ${nr * 10 + 1})`, E`${N(land)}: not discovered yet (from zone ${nr * 10 + 1})`));
      }
    });

    // Höchstens 4 Zeilen, dann "… und 7 weitere Länder"
    const ergebnis = zeilen.slice(0, 4);
    if (zeilen.length > 4) {
      const rest = zeilen.length - 4;
      ergebnis.push(T(`… und ${rest} weitere Länder`, E`… and ${rest} more lands`));
    }
    return ergebnis;
  }

  // Ei im Nest? Und wo verstecken sich die fehlenden Tiere?
  function begleiterFehlt() {
    const stand = begleiterStand();
    const fehlen = BEGLEITER.filter(tier => !stand.tiere[tier.id]);
    const zeilen = [];

    if (stand.ei) {
      zeilen.push(T(`Ein Ei im Nest: noch ${stand.ei.noch} Monster bis zum Schlüpfen.`, E`An egg in the nest: ${stand.ei.noch} more monsters until it hatches.`));
    } else if (fehlen.length) {
      zeilen.push(T("Besiege Wächter – manchmal lassen sie ein Ei fallen.", "Defeat guardians – sometimes they drop an egg."));
    }

    if (fehlen.length) {
      const orte = fehlen.map(tier => N(LANDSCHAFTEN[tier.li])).join(", ");
      zeilen.push(T(`Noch versteckt in: ${orte}`, E`Still hiding in: ${orte}`));
    }
    return zeilen;
  }

  // Wie viele Sternblüten fehlen für den ganzen Baum, und was ist am günstigsten?
  function werkstattFehlt() {
    let kosten = 0;
    for (const knoten of WERKSTATT) {
      for (let stufe = werkstattStufe(knoten.id); stufe < knoten.kosten.length; stufe++) kosten += knoten.kosten[stufe];
    }
    if (!kosten) return [];
    const fehlen = Math.max(0, kosten - zahnraeder());
    const zeilen = [T(`Für die ganze Werkstatt fehlen noch ${zahl(kosten)} Zahnräder (du hast ${zahl(zahnraeder())}).`, E`The whole workshop still needs ${zahl(kosten)} gears (you have ${zahl(zahnraeder())}).`)];
    if (fehlen > 0) {
      const ziel = zahnradKlicks(zahnraederVerdient() + fehlen);
      zeilen.push(T(`Das schaffst du mit etwa ${zahl(Math.max(0, ziel - (S.stat.klicks || 0)))} weiteren Klicks.`, E`You can get there with about ${zahl(Math.max(0, ziel - (S.stat.klicks || 0)))} more taps.`));
    }
    return zeilen;
  }

  function baumFehlt() {
    const offen = STERNENBAUM.filter(knoten => baumStufe(knoten.id) < knoten.max);
    if (!offen.length) return [];

    // Preis aller noch fehlenden Stufen zusammenrechnen
    let kosten = 0;
    for (const knoten of offen) {
      for (let stufe = baumStufe(knoten.id); stufe < knoten.max; stufe++) kosten += baumKosten(knoten, stufe);
    }

    // Der günstigste Knoten, den man schon lernen darf
    const lernbar = offen.filter(knoten => !knoten.vor || baumStufe(knoten.vor) > 0);
    const guenstigster = lernbar.sort((a, b) => baumPreis(a) - baumPreis(b))[0];

    const zeilen = [T(`Für den ganzen Baum fehlen noch ${zahl(kosten)} Sternblüten (du hast ${zahl(S.blueten)}).`, E`The whole tree still needs ${zahl(kosten)} Starblooms (you have ${zahl(S.blueten)}).`)];
    if (guenstigster) {
      zeilen.push(T(`Am günstigsten: ${N(guenstigster)} für ${zahl(baumPreis(guenstigster))} Sternblüten`, E`Cheapest next: ${N(guenstigster)} for ${zahl(baumPreis(guenstigster))} Starblooms`));
    }
    if (!S.stat.reisen) {
      zeilen.push(T(`Sternblüten gibt es bei der Sternenreise (ab Gebiet ${REGEL.staubAb + 1}).`, E`You get Starblooms on a star journey (from zone ${REGEL.staubAb + 1}).`));
    }
    return zeilen;
  }

  // Die nächsten 3 Outfits, die noch zu sind
  function kleiderFehlt() {
    const schrank = kleiderStand();
    const zu = KLEIDER.filter(outfit => outfit.bed && !schrank.frei[outfit.id]);
    return zu.slice(0, 3).map(outfit => {
      const ziel = outfit.bed.ziel;
      const stand = Math.min(kleider.wert(outfit), ziel);
      return `${kleider.bedingungText(outfit)} <small>${zahl(stand)} / ${zahl(ziel)}</small>`;
    });
  }

  function sternbildFehlt() {
    if (sternbilderAnzahl() >= STERNBILDER.length) return [];
    if (sternbilder.naechstes()) return [T("Ein neues Sternbild wartet: tippe auf die Sternschnuppe!", "A new constellation is waiting: tap the shooting star!")];
    const gebiet = (sternbilderErlaubt() + 1) * 10;
    return [T(`Besiege den Oberwächter in Gebiet ${gebiet} für das nächste Sternbild.`, E`Defeat the head guardian in zone ${gebiet} for the next constellation.`)];
  }

  function gebietFehlt(rekord) {
    if (rekord >= ZIEL_GEBIET) return [];
    const land = LANDSCHAFTEN[landschaftVonGebiet(rekord)];
    const noch = ZIEL_GEBIET - rekord;
    return [T(`Du bist in Gebiet ${rekord} (${N(land)}) – noch ${noch} Gebiete bis zum Regenbogenland-Ende.`, E`You are in zone ${rekord} (${N(land)}) – ${noch} more zones to the end of Rainbow Land.`)];
  }


  // =====================================================
  //  Das Fenster
  // =====================================================

  // Ein Kasten pro Bereich: Symbol, Name, Zahl, "Ansehen"-Knopf, Balken und Hinweise
  function bereichKasten(bereich) {
    const anteil = Math.min(1, bereich.hat / bereich.alle);
    const fertig = anteil >= 1;

    const knopf = bereich.oeffnen ? `<button class="knopf klein" data-oeffnen="${bereich.id}">${T("Ansehen", "View")}</button>` : "";

    const hinweise = fertig ? [] : bereich.fehlt();
    const unten = hinweise.length
      ? `<ul class="fsFehlt">${hinweise.map(h => `<li>${h}</li>`).join("")}</ul>`
      : `<p class="fsGeschafft">${T("Geschafft!", "Done!")}</p>`;

    return `<div class="fsBereich${fertig ? " fertig" : ""}">
        <div class="fsKopf"><span class="fsIcon">${ICON(bereich.icon)}</span><b>${bereich.name}</b>
          <span class="fsZahl">${fertig ? ICON("haken") : ""}${zahl(bereich.hat)} / ${zahl(bereich.alle)}</span>
          ${knopf}</div>
        <div class="fsBalken"><i style="width:${(anteil * 100).toFixed(1)}%"></i></div>
        ${unten}</div>`;
  }

  function oeffnen() {
    const liste = bereiche();
    const p = prozent();

    const ueberschrift = p >= 100
      ? T("Alles geschafft – du bist ein echter Starbloom-Held!", "All done – you are a true Starbloom hero!")
      : T("Dein Weg zu 100 %", "Your path to 100 %");
    const erklaerung = T("Zählt nur, was bei der Sternenreise bleibt: Sticker, Monsterbuch, Begleiter, Sternenbaum, Pippas Outfits, Gebiete und das Finale.", "Only things that stay after a star journey count: stickers, monster book, companions, Star Tree, Pippa's outfits, zones and the finale.");
    const kopf = `<div class="fsGesamt">${ring(p, 92)}<div><b>${ueberschrift}</b>
      <small>${erklaerung}</small></div></div>`;

    const fenster = ui.fenster(`${ICON("flagge")} ${T("Fortschritt", "Progress")}`, kopf + liste.map(bereichKasten).join(""));
    fenster.classList.add("fortschrittFenster");

    // "Ansehen" öffnet das passende Fenster (Album, Buch, ...)
    fenster.querySelectorAll("[data-oeffnen]").forEach(knopf => {
      knopf.onclick = () => liste.find(bereich => bereich.id === knopf.dataset.oeffnen).oeffnen();
    });
  }

  // Der Fortschrittsring als Bild. p = Prozent, groesse = Breite in Pixeln
  function ring(p, groesse) {
    const radius = 15;
    const umfang = 2 * Math.PI * radius;
    const farbe = p >= 100 ? "#74d66c" : "var(--rosa)";   // grün wenn fertig, sonst rosa (bzw. blau in der Blau-Version)
    // Der Trick: ein gestrichelter Kreis, dessen erster Strich genau p Prozent vom Umfang lang ist
    const strich = (umfang * p / 100).toFixed(2);

    return `<span class="fsRing" style="width:${groesse}px;height:${groesse}px"><svg viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="${radius}" fill="#fff" stroke="#f1e3ee" stroke-width="5"/>
      <circle cx="18" cy="18" r="${radius}" fill="none" style="stroke:${farbe}" stroke-width="5" stroke-linecap="round"
        stroke-dasharray="${strich} ${umfang.toFixed(2)}" transform="rotate(-90 18 18)"/></svg><b>${prozentText(p)}</b></span>`;
  }


  // =====================================================
  //  Der Knopf oben
  // =====================================================
  let letzterText = "";

  // Alle 2 Sekunden auffrischen – aber nur neu zeichnen, wenn sich die Zahl geändert hat
  function knopfAuffrischen() {
    const knopf = $("knopfFortschritt");
    const p = prozent();
    const text = prozentText(p);
    if (text === letzterText) return;
    letzterText = text;

    knopf.innerHTML = ring(p, 40);
    knopf.title = T(`Fortschritt: ${text}`, E`Progress: ${text}`);
    knopf.setAttribute("aria-label", knopf.title);
  }

  function aufbauen() {
    $("knopfFortschritt").onclick = oeffnen;
    knopfAuffrischen();
    setInterval(knopfAuffrischen, 2000);
  }

  return { aufbauen, oeffnen, prozent, bereiche };
})();
