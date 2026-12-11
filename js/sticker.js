"use strict";
// =====================================================
//  STARBLOOM CLICKER – Sticker-Album (Erfolge)
//
//  Worum geht es?
//    Es gibt 100 Sticker. Sie sind in Reihen sortiert (z. B. "Monsterjagd"), jede Reihe hat mehrere Stufen
//    (10 Monster, 100 Monster, 500 Monster, ...).
//    Jeder Sticker macht alle Helden dauerhaft stärker (+REGEL.stickerBonus Schaden, steht in formeln.js)
//    und bleibt bei der Sternenreise erhalten.
//    In der Steam-Fassung ist jeder Sticker auch ein Steam-Erfolg.
//
//  So ist eine Reihe aufgebaut:
//    id            – kurzer Name (Teil der Sticker-ID, z. B. "monster-100")
//    icon, farbe   – Aussehen des Stickers
//    wert()        – der Zähler, der geprüft wird (z. B. wie viele Monster besiegt)
//    de, en        – Name der Reihe
//    textDe/textEn – die Aufgabe als Text, z. B. "Besiege 100 Monster"
//    stufen        – Liste aus [Ziel, deutscher Name, englischer Name]
//
//  Gesammelte Sticker stehen in S.sticker = { "monster-10": Zeitpunkt, ... }.
//  WICHTIG: Die Summe aller Stufen muss genau 100 bleiben (Prüfen: node werkzeuge/sticker-liste.js).
// =====================================================
const STICKER_REIHEN = [
  { id: "monster", icon: "schwert", farbe: "#ffb3c7", wert: () => S.stat.kills,
    de: "Monsterjagd", en: "Monster Hunt", textDe: n => `Besiege ${zahl(n)} Monster`, textEn: n => E`Defeat ${zahl(n)} monsters`,
    stufen: [[10, "Erster Pieks", "First Poke"], [100, "Monsterschreck", "Monster Scarer"],
      [500, "Wirbelwind", "Whirlwind"], [1000, "Tausendsassa", "Jack of All Trades"],
      [10000, "Legende", "Legend"]] },
  { id: "klicks", icon: "faust", farbe: "#ffd9b8", wert: () => S.stat.klicks,
    de: "Fleißige Finger", en: "Busy Fingers", textDe: n => `Tippe ${zahl(n)}-mal`, textEn: n => E`Tap ${zahl(n)} times`,
    stufen: [[100, "Tipp-Tapp", "Tip-Tap"], [1000, "Trommelwirbel", "Drumroll"],
      [5000, "Blitzfinger", "Lightning Finger"], [12000, "Fingerweltmeister", "Finger Champion"]] },
  { id: "waechter", icon: "krone", farbe: "#fff0a0", wert: () => S.stat.bosse,
    de: "Wächter-Bezwinger", en: "Guardian Breaker", textDe: n => `Besiege ${zahl(n)} Wächter`, textEn: n => E`Defeat ${zahl(n)} guardians`,
    stufen: [[1, "Krone ab!", "Crown Off!"], [10, "Königsjäger", "Royal Hunter"], [25, "Schlossstürmer", "Castle Raider"],
      [150, "Kaiserbezwinger", "Emperor Tamer"], [300, "Wächterschreck", "Guardian's Nightmare"]] },
  { id: "gebiet", icon: "flagge", farbe: "#c9f2c0", wert: () => S.rekord,
    de: "Weltenbummler", en: "Globetrotter", textDe: n => `Erreiche Gebiet ${n}`, textEn: n => E`Reach zone ${n}`,
    stufen: [[10, "Wanderschuhe", "Walking Boots"], [30, "Pfadfinder", "Pathfinder"],
      [50, "Entdecker", "Explorer"], [80, "Sternengucker", "Stargazer"],
      [100, "Weltreise", "World Tour"], [200, "Ans Ende der Welt", "World's End"],
      [300, "Hinter dem Horizont", "Beyond the Horizon"], [450, "Wanderkönig", "King of the Road"]] },
  { id: "schatz", icon: "klee", farbe: "#d6f7cc", wert: () => S.stat.schaetze,
    de: "Glückspilz", en: "Lucky Duck", textDe: n => `Fange ${zahl(n)} Schatzwichtel`, textEn: n => E`Catch ${zahl(n)} treasure sprites`,
    stufen: [[1, "Glitzerfund", "Glitter Find"], [5, "Kleeblatt", "Four-Leaf Clover"], [25, "Glitzernase", "Sparkle Nose"],
      [100, "Wichtelfänger", "Sprite Catcher"], [400, "Glückskind", "Child of Fortune"]] },
  { id: "glitzer", icon: "funkel", farbe: "#e0f4ff", wert: () => S.stat.glitzer || 0,
    de: "Glitzerjagd", en: "Glitter Hunt", textDe: n => n === 1 ? "Fange ein Glitzer-Monster" : `Fange ${n} Glitzer-Monster`, textEn: n => n === 1 ? tr("Catch a glitter monster") : E`Catch ${n} glitter monsters`,
    stufen: [[1, "Funkelfund", "Sparkle Find"], [5, "Glitzerauge", "Glitter Eye"], [20, "Schimmerjäger", "Shimmer Hunter"], [40, "Diamantblick", "Diamond Gaze"]] },
  { id: "werkstatt", icon: "zahnrad", farbe: "#ffe9c4", wert: () => werkstattStufenGesamt(),
    de: "Wichtelwerkstatt", en: "Sprite Workshop", textDe: n => n === 1 ? "Hole einen Wichtel in die Werkstatt" : `Lerne ${n} Stufen in der Wichtelwerkstatt`, textEn: n => n === 1 ? tr("Get a sprite for the workshop") : E`Learn ${n} levels in the Sprite Workshop`,
    stufen: [[1, "Erster Wichtel", "First Sprite"], [6, "Wichtelbande", "Sprite Gang"], [12, "Werkstattchefin", "Workshop Boss"], [21, "Läuft von selbst", "Runs by Itself"]] },
  { id: "sternbild", icon: "sternschnuppe", farbe: "#dcd6ff", wert: () => sternbilderAnzahl(),
    de: "Sternenhimmel", en: "Night Sky", textDe: n => n === 1 ? "Zeichne ein Sternbild" : `Zeichne ${n} Sternbilder`, textEn: n => n === 1 ? tr("Draw a constellation") : E`Draw ${n} constellations`,
    stufen: [[1, "Sternenfunke", "Star Spark"], [6, "Himmelsmaler", "Sky Painter"], [12, "Sternenkarte", "Star Map"]] },
  { id: "regen", icon: "bluete", farbe: "#ffe0f0", wert: () => S.stat.regen || 0,
    de: "Blütenregen", en: "Bloom Shower", textDe: n => `Fange ${zahl(n)} Blüten und Münzen im Blütenregen`, textEn: n => E`Catch ${zahl(n)} blooms and coins in the bloom shower`,
    stufen: [[10, "Blütenfänger", "Bloom Catcher"], [100, "Schirm verkehrt herum", "Upside-Down Umbrella"], [400, "Blütenkorb", "Bloom Basket"], [800, "Blütensturm", "Bloom Storm"]] },
  { id: "helden", icon: "gruppe", farbe: "#d6e8ff", wert: () => S.stufen.filter(x => x > 0).length,
    de: "Heldentruppe", en: "Hero Squad", textDe: n => `Habe ${n} Helden gleichzeitig`, textEn: n => E`Have ${n} heroes at once`,
    stufen: [[2, "Zu zweit", "Team of Two"], [5, "Fünferbande", "High Five"], [7, "Große Truppe", "Big Squad"],
      [10, "Heldenparade", "Hero Parade"], [14, "Alle zusammen!", "All Together!"]] },
  { id: "stufe", icon: "schild", farbe: "#e6dcff", wert: () => Math.max(...S.stufen),
    de: "Training", en: "Training", textDe: n => `Bringe einen Helden auf Stufe ${n}`, textEn: n => E`Get a hero to level ${n}`,
    stufen: [[10, "Erste Übung", "First Practice"], [25, "Aufgewärmt", "Warmed Up"], [50, "Muskelkater", "Sore Muscles"],
      [100, "Meisterklasse", "Master Class"], [200, "Superstar", "Superstar"], [250, "Heldenlegende", "Hero Legend"]] },
  { id: "ups", icon: "funkel", farbe: "#fff3c4", wert: () => S.stat.upsGekauft || 0,
    de: "Tüftelei", en: "Tinkering", textDe: n => `Kaufe insgesamt ${zahl(n)} Verbesserungen`, textEn: n => E`Buy ${zahl(n)} upgrades in total`,
    stufen: [[1, "Erste Idee", "First Idea"], [5, "Bastelkiste", "Craft Box"], [10, "Schraubendreher", "Screwdriver"], [25, "Erfindergeist", "Inventor"],
      [60, "Werkstattmeister", "Workshop Master"], [125, "Genie", "Genius"]] },
  { id: "faehig", icon: "sternschnuppe", farbe: "#ffe0f0", wert: () => S.stat.faehigGenutzt || 0,
    de: "Zauberkunst", en: "Magic Tricks", textDe: n => `Setze ${zahl(n)}-mal Fähigkeiten ein`, textEn: n => E`Use skills ${zahl(n)} times`,
    stufen: [[1, "Simsalabim", "Abracadabra"], [10, "Funkelfinger", "Sparkle Fingers"], [25, "Zauberlehrling", "Apprentice"], [50, "Zaubermeister", "Spellmaster"],
      [100, "Erzmagier", "Archmage"]] },
  { id: "begleiter", icon: "pfote", farbe: "#ffe6c9", wert: () => begleiterAnzahl(),
    de: "Tierfreunde", en: "Animal Friends", textDe: n => n === 1 ? "Brüte deinen ersten Begleiter aus" : `Sammle ${n} Begleiter`, textEn: n => n === 1 ? tr("Hatch your first companion") : E`Collect ${n} companions`,
    stufen: [[1, "Schlüpfhelfer", "Hatch Helper"], [3, "Tierfreund", "Animal Friend"], [6, "Streichelzoo", "Petting Zoo"], [9, "Tierflüsterer", "Animal Whisperer"], [12, "Alle Begleiter!", "All Companions!"]] },
  { id: "gold", icon: "muenze", farbe: "#ffe9a8", wert: () => S.stat.gold,
    de: "Sparschwein", en: "Piggy Bank", textDe: n => `Sammle insgesamt ${zahl(n)} Gold`, textEn: n => E`Collect ${zahl(n)} gold in total`,
    stufen: [[1000, "Taschengeld", "Pocket Money"], [1000000, "Goldtopf", "Pot of Gold"], [100000000, "Schatztruhe", "Treasure Chest"],
      [1000000000, "Drachenhort", "Dragon Hoard"], [100000000000, "Goldmeer", "Sea of Gold"]] },
  { id: "reise", icon: "reise", farbe: "#f3d6ff", wert: () => S.stat.reisen,
    de: "Sternenreisende", en: "Star Traveller", textDe: n => `Mache ${zahl(n)} Sternenreise${n > 1 ? "n" : ""}`, textEn: n => n === 1 ? tr("Go on a star journey") : E`Go on ${zahl(n)} star journeys`,
    stufen: [[1, "Abflug!", "Lift-off!"], [3, "Sternenstaub", "Stardust"], [4, "Raumfahrer", "Spacefarer"],
      [5, "Kometenschweif", "Comet Tail"], [6, "Milchstraße", "Milky Way"]] },
  { id: "blueten", icon: "bluete", farbe: "#ffd6ea", wert: () => S.stat.bluetenGesamt || 0,
    de: "Blütengarten", en: "Bloom Garden", textDe: n => `Sammle insgesamt ${zahl(n)} Sternblüten`, textEn: n => E`Collect ${zahl(n)} Starblooms in total`,
    stufen: [[10, "Knospe", "Bud"], [50, "Blumenstrauß", "Bouquet"], [250, "Blütenbeet", "Flower Bed"], [1000, "Blütenmeer", "Sea of Blooms"], [2500, "Sternengarten", "Star Garden"]] },
  { id: "auftraege", icon: "auftrag", farbe: "#fff0d0", wert: () => S.stat.auftraege || 0,
    de: "Pippas Helfer", en: "Pippa's Helper", textDe: n => n === 1 ? "Erledige einen Auftrag für Pippa" : `Erledige ${zahl(n)} Aufträge für Pippa`, textEn: n => n === 1 ? tr("Finish a task for Pippa") : E`Finish ${zahl(n)} tasks for Pippa`,
    stufen: [[1, "Gern geschehen!", "You're Welcome!"], [10, "Hilfsbereit", "Helping Hand"], [40, "Botengänger", "Errand Runner"], [100, "Pippas Bester", "Pippa's Best"]] },
  { id: "kleider", icon: "buegel", farbe: "#ffd6ec", wert: () => kleiderAnzahl(),
    de: "Modenschau", en: "Fashion Show", textDe: n => n === 1 ? "Schalte ein Outfit für Pippa frei" : `Schalte ${n} Outfits für Pippa frei`, textEn: n => n === 1 ? tr("Unlock an outfit for Pippa") : E`Unlock ${n} outfits for Pippa`,
    stufen: [[1, "Neuer Look", "New Look"], [4, "Hutständer", "Hat Rack"], [8, "Laufsteg", "Catwalk"], [11, "Stilikone", "Style Icon"]] },
  { id: "ende", icon: "regenbogen", farbe: "#e6d8ff", wert: () => S.stat.nimmerbunt || 0,
    de: "Farbenretter", en: "Color Rescue", textDe: n => n === 1 ? "Besiege Nimmerbunt in Gebiet 150" : `Besiege Nimmerbunt ${n}-mal`, textEn: n => n === 1 ? tr("Defeat Nevercolor in zone 150") : E`Defeat Nevercolor ${n} times`,
    stufen: [[1, "Starbloom-Held", "Starbloom Hero"], [3, "Farbenbringer", "Color Bringer"], [6, "Regenbogenfreund", "Rainbow Friend"], [9, "Wolkenkumpel", "Cloud Buddy"]] },
  { id: "zeit", icon: "uhr", farbe: "#e2f0d9", wert: () => Math.floor((S.stat.spielzeit || 0) / 60),
    de: "Ausdauer", en: "Stamina", textDe: n => n < 60 ? `Spiele ${n} Minuten` : `Spiele ${n / 60} Stunde${n > 60 ? "n" : ""}`, textEn: n => n < 60 ? E`Play for ${n} minutes` : n === 60 ? tr("Play for 1 hour") : E`Play for ${n / 60} hours`,
    stufen: [[10, "Reingeschnuppert", "Just Peeking"], [60, "Stündchen", "One Hour"], [360, "Ausdauerprofi", "Marathon Player"], [600, "Starbloom-Fan", "Starbloom Fan"]] },
];
// Alle Sticker als eine lange Liste: { id, reihe, stufe, ziel, de, en }
// Die ID "Reihe-Ziel" (z. B. monster-100) darf sich nie ändern: Spielstände und Steam-Erfolge hängen daran.
const STICKER = [];
for (const reihe of STICKER_REIHEN) {
  reihe.stufen.forEach(([ziel, de, en], stufe) => {
    STICKER.push({ id: reihe.id + "-" + ziel, reihe, stufe, ziel, de, en });
  });
}
const STICKER_IDS = new Set(STICKER.map(sticker => sticker.id));

// Wie viele Sticker man hat (nur die, die es in dieser Version noch gibt)
function stickerAnzahl() {
  return Object.keys(S.sticker || {}).filter(id => STICKER_IDS.has(id)).length;
}

// Um wie viel die Sticker alle Helden stärker machen (1,5 = +50 %)
function stickerFaktor() {
  return 1 + stickerAnzahl() * REGEL.stickerBonus;
}


const album = (() => {
  // Wie viele Sticker in der aktuellen "Welle" schon gemeldet wurden.
  // Kommen viele auf einmal, gibt es statt vieler Meldungen eine Sammelmeldung.
  let kette = 0;


  // ----- Ein Sticker als Bild -----
  // Ein Kreis mit Zackenrand, in der Mitte das Symbol (oder ein Schloss), unten die Stufennummer
  function bild(sticker, hat) {
    const reihe = sticker.reihe;

    // 24 Ecken für den Zackenrand: abwechselnd innen (44) und außen (47)
    const ecken = [];
    for (let i = 0; i < 24; i++) {
      const winkel = i / 24 * Math.PI * 2;
      const abstand = i % 2 ? 44 : 47;
      ecken.push(`${(50 + Math.cos(winkel) * abstand).toFixed(1)},${(50 + Math.sin(winkel) * abstand).toFixed(1)}`);
    }

    return `<div class="sticker${hat ? "" : " fehlt"}" style="--f:${reihe.farbe}">
      <svg viewBox="0 0 100 100" class="stickerRand"><polygon points="${ecken.join(" ")}"/><circle cx="50" cy="50" r="38"/></svg>
      <span class="stickerIcon">${hat ? ICON(reihe.icon) : ICON("schloss")}</span>
      <span class="stickerNr">${sticker.stufe + 1}</span></div>`;
  }


  // ----- Neue Sticker vergeben (läuft zweimal pro Sekunde) -----
  function pruefen() {
    S.sticker = S.sticker || {};

    // Sticker aus früheren Versionen, die es nicht mehr gibt, entfernen
    for (const id in S.sticker) {
      if (!STICKER_IDS.has(id)) delete S.sticker[id];
    }

    // Alle Sticker, die man noch nicht hat, deren Ziel man aber erreicht hat
    const neue = STICKER.filter(sticker => !S.sticker[sticker.id] && sticker.reihe.wert() >= sticker.ziel);
    if (!neue.length) return;

    for (const sticker of neue) S.sticker[sticker.id] = Date.now();

    // Steam-Fassung: als Steam-Erfolge melden
    if (DESKTOP) {
      try { window.desktop.erfolge(neue.map(sticker => sticker.id)); } catch (e) { /* egal */ }
    }

    S.stickerNeu = (S.stickerNeu || 0) + neue.length;   // Zahl am Album-Knopf
    meldungZeigen(neue);
    ton.frei();
    zaehler();
    ui.alleHelden();   // Helden-Werte neu anzeigen (sie sind ja stärker geworden)
  }

  // Höchstens drei Sticker-Meldungen gleichzeitig – sonst eine Sammelmeldung (sie würden das Monster verdecken)
  function meldungZeigen(neue) {
    const schonDa = document.querySelectorAll("#meldungen .stickerMeldung");
    if (!schonDa.length) kette = 0;   // keine Meldung mehr zu sehen → neue Welle
    kette += neue.length;

    if (kette <= 3) {
      for (const sticker of neue) {
        ui.meldung(`${bild(sticker, true)}<span>${T("Neuer Sticker", "New sticker")}: <b>${N(sticker)}</b></span>`, "stickerMeldung");
      }
    } else {
      schonDa.forEach(meldung => meldung.remove());
      ui.meldung(`${ICON("album")}<span>${T(`<b>${kette} neue Sticker!</b> Schau ins Album.`, E`<b>${kette} new stickers!</b> Check your album.`)}</span>`, "stickerMeldung");
    }
  }

  // Die rote Zahl am Album-Knopf (neue Sticker, die man noch nicht angeschaut hat)
  function zaehler() {
    const anzahl = S.stickerNeu || 0;
    const zahlEl = $("albumNeu");
    zahlEl.textContent = anzahl;
    zahlEl.classList.toggle("an", anzahl > 0);
  }


  // ----- Das Album-Fenster -----

  // Ein Feld im Album: Sticker-Bild, Name (oder ???), Aufgabe und Stand
  function feld(sticker) {
    const reihe = sticker.reihe;
    const hat = !!S.sticker[sticker.id];
    const aufgabe = T(reihe.textDe(sticker.ziel), reihe.textEn(sticker.ziel));
    const stand = hat
      ? ICON("haken")
      : `${zahl(Math.min(reihe.wert(), sticker.ziel))} / ${zahl(sticker.ziel)}`;

    return `<div class="stickerFeld" title="${aufgabe}">${bild(sticker, hat)}
          <b>${hat ? N(sticker) : "???"}</b><small>${aufgabe}</small><small class="stickerStand">${stand}</small></div>`;
  }

  function oeffnen() {
    S.stickerNeu = 0;
    zaehler();
    S.stat.albumOffen = (S.stat.albumOffen || 0) + 1;   // für die Einführung

    // Jede Reihe mit Überschrift und ihren Stickern
    let reihen = "";
    for (const reihe of STICKER_REIHEN) {
      const felder = STICKER.filter(sticker => sticker.reihe === reihe).map(feld).join("");
      reihen += `<h3>${ICON(reihe.icon)} ${N(reihe)}</h3><div class="stickerReihe">${felder}</div>`;
    }

    // Oben: "34 / 100 Sticker gesammelt · jeder Sticker +2 % Schaden · zusammen +68 %"
    const anzahl = stickerAnzahl();
    const proSticker = Math.round(REGEL.stickerBonus * 100);
    const zusammen = Math.round(anzahl * REGEL.stickerBonus * 100);
    const kopf = `<p class="albumKopf"><b>${anzahl} / ${STICKER.length}</b> ${T("Sticker gesammelt", "stickers collected")} · ${T("jeder Sticker", "each sticker")} <b>+${proSticker}&nbsp;%</b> ${T("Schaden", "damage")} · ${T("zusammen", "total")} <b>+${zusammen}&nbsp;%</b></p>`;

    const fenster = ui.fenster(`${ICON("album")} ${T("Sticker-Album", "Sticker Album")}`, kopf + reihen);
    fenster.classList.add("albumFenster");
  }


  // ----- Beim Spielstart -----
  function aufbauen() {
    const knopf = $("knopfAlbum");
    knopf.innerHTML = ICON("album") + `<span id="albumNeu" class="neuZahl"></span>`;
    knopf.title = T("Sticker-Album", "Sticker Album");
    knopf.onclick = oeffnen;
    zaehler();

    // Steam: beim Start alle schon gesammelten Sticker melden.
    // So bekommt man auch Erfolge, die erst später in Steam eingetragen wurden.
    if (DESKTOP) {
      try { window.desktop.erfolge(Object.keys(S.sticker || {}).filter(id => STICKER_IDS.has(id))); } catch (e) { /* egal */ }
    }

    setInterval(pruefen, 500);
  }

  return { aufbauen, oeffnen, pruefen, bild };
})();
