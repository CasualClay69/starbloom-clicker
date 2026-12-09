"use strict";
// =====================================================
//  STARBLOOM CLICKER – Sticker-Album (Erfolge)
//  100 Sticker in 17 Reihen, jede Reihe mit mehreren Stufen. Jeder Sticker gibt dauerhaft +REGEL.stickerBonus Schaden
//  und bleibt bei der Sternenreise erhalten.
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
      [5000, "Tastenzauber", "Tap Wizard"], [10000, "Blitzfinger", "Lightning Finger"], [50000, "Fingerweltmeister", "Finger Champion"]] },
  { id: "waechter", icon: "krone", farbe: "#fff0a0", wert: () => S.stat.bosse,
    de: "Wächter-Bezwinger", en: "Guardian Breaker", textDe: n => `Besiege ${zahl(n)} Wächter`, textEn: n => E`Defeat ${zahl(n)} guardians`,
    stufen: [[1, "Krone ab!", "Crown Off!"], [5, "Kronensammler", "Crown Collector"], [10, "Königsjäger", "Royal Hunter"], [25, "Schlossstürmer", "Castle Raider"],
      [150, "Kaiserbezwinger", "Emperor Tamer"], [300, "Wächterschreck", "Guardian's Nightmare"]] },
  { id: "gebiet", icon: "flagge", farbe: "#c9f2c0", wert: () => S.rekord,
    de: "Weltenbummler", en: "Globetrotter", textDe: n => `Erreiche Gebiet ${n}`, textEn: n => E`Reach zone ${n}`,
    stufen: [[10, "Wanderschuhe", "Walking Boots"], [20, "Rucksack gepackt", "Backpack Ready"], [30, "Pfadfinder", "Pathfinder"],
      [50, "Entdecker", "Explorer"], [60, "Gipfelstürmer", "Peak Climber"], [80, "Sternengucker", "Stargazer"],
      [90, "Weit, weit weg", "Far, Far Away"], [100, "Weltreise", "World Tour"], [200, "Ans Ende der Welt", "World's End"],
      [300, "Hinter dem Horizont", "Beyond the Horizon"], [450, "Wanderkönig", "King of the Road"]] },
  { id: "schatz", icon: "klee", farbe: "#d6f7cc", wert: () => S.stat.schaetze,
    de: "Glückspilz", en: "Lucky Duck", textDe: n => `Fange ${zahl(n)} Schatzwichtel`, textEn: n => E`Catch ${zahl(n)} treasure sprites`,
    stufen: [[1, "Glitzerfund", "Glitter Find"], [5, "Kleeblatt", "Four-Leaf Clover"], [25, "Glitzernase", "Sparkle Nose"],
      [100, "Wichtelfänger", "Sprite Catcher"], [400, "Glückskind", "Child of Fortune"]] },
  { id: "glitzer", icon: "funkel", farbe: "#e0f4ff", wert: () => S.stat.glitzer || 0,
    de: "Glitzerjagd", en: "Glitter Hunt", textDe: n => n === 1 ? "Fange ein Glitzer-Monster" : `Fange ${n} Glitzer-Monster`, textEn: n => n === 1 ? tr("Catch a glitter monster") : E`Catch ${n} glitter monsters`,
    stufen: [[1, "Funkelfund", "Sparkle Find"], [5, "Glitzerauge", "Glitter Eye"], [20, "Schimmerjäger", "Shimmer Hunter"], [40, "Diamantblick", "Diamond Gaze"]] },
  { id: "helden", icon: "gruppe", farbe: "#d6e8ff", wert: () => S.stufen.filter(x => x > 0).length,
    de: "Heldentruppe", en: "Hero Squad", textDe: n => `Habe ${n} Helden gleichzeitig`, textEn: n => E`Have ${n} heroes at once`,
    stufen: [[2, "Zu zweit", "Team of Two"], [3, "Kleine Bande", "Little Gang"], [5, "Fünferbande", "High Five"], [7, "Große Truppe", "Big Squad"],
      [10, "Heldenparade", "Hero Parade"], [12, "Fast komplett", "Almost Complete"], [14, "Alle zusammen!", "All Together!"]] },
  { id: "stufe", icon: "schild", farbe: "#e6dcff", wert: () => Math.max(...S.stufen),
    de: "Training", en: "Training", textDe: n => `Bringe einen Helden auf Stufe ${n}`, textEn: n => E`Get a hero to level ${n}`,
    stufen: [[10, "Erste Übung", "First Practice"], [25, "Aufgewärmt", "Warmed Up"], [50, "Muskelkater", "Sore Muscles"],
      [100, "Meisterklasse", "Master Class"], [150, "Profi", "Pro"], [200, "Superstar", "Superstar"], [250, "Heldenlegende", "Hero Legend"]] },
  { id: "ups", icon: "funkel", farbe: "#fff3c4", wert: () => S.stat.upsGekauft || 0,
    de: "Tüftelei", en: "Tinkering", textDe: n => `Kaufe insgesamt ${zahl(n)} Verbesserungen`, textEn: n => E`Buy ${zahl(n)} upgrades in total`,
    stufen: [[1, "Erste Idee", "First Idea"], [5, "Bastelkiste", "Craft Box"], [10, "Schraubendreher", "Screwdriver"], [25, "Erfindergeist", "Inventor"],
      [60, "Werkstattmeister", "Workshop Master"], [125, "Genie", "Genius"]] },
  { id: "faehig", icon: "sternschnuppe", farbe: "#ffe0f0", wert: () => S.stat.faehigGenutzt || 0,
    de: "Zauberkunst", en: "Magic Tricks", textDe: n => `Setze ${zahl(n)}-mal Fähigkeiten ein`, textEn: n => E`Use skills ${zahl(n)} times`,
    stufen: [[1, "Simsalabim", "Abracadabra"], [10, "Funkelfinger", "Sparkle Fingers"], [25, "Zauberlehrling", "Apprentice"], [50, "Zaubermeister", "Spellmaster"],
      [75, "Großmeister", "Grandmaster"], [100, "Erzmagier", "Archmage"]] },
  { id: "begleiter", icon: "pfote", farbe: "#ffe6c9", wert: () => begleiterAnzahl(),
    de: "Tierfreunde", en: "Animal Friends", textDe: n => n === 1 ? "Brüte deinen ersten Begleiter aus" : `Sammle ${n} Begleiter`, textEn: n => n === 1 ? tr("Hatch your first companion") : E`Collect ${n} companions`,
    stufen: [[1, "Schlüpfhelfer", "Hatch Helper"], [3, "Tierfreund", "Animal Friend"], [6, "Streichelzoo", "Petting Zoo"], [9, "Tierflüsterer", "Animal Whisperer"], [12, "Alle Begleiter!", "All Companions!"]] },
  { id: "gold", icon: "muenze", farbe: "#ffe9a8", wert: () => S.stat.gold,
    de: "Sparschwein", en: "Piggy Bank", textDe: n => `Sammle insgesamt ${zahl(n)} Gold`, textEn: n => E`Collect ${zahl(n)} gold in total`,
    stufen: [[1000, "Taschengeld", "Pocket Money"], [1000000, "Goldtopf", "Pot of Gold"], [100000000, "Schatztruhe", "Treasure Chest"],
      [1000000000, "Drachenhort", "Dragon Hoard"], [100000000000, "Goldmeer", "Sea of Gold"]] },
  { id: "reise", icon: "reise", farbe: "#f3d6ff", wert: () => S.stat.reisen,
    de: "Sternenreisende", en: "Star Traveller", textDe: n => `Mache ${zahl(n)} Sternenreise${n > 1 ? "n" : ""}`, textEn: n => n === 1 ? tr("Go on a star journey") : E`Go on ${zahl(n)} star journeys`,
    stufen: [[1, "Abflug!", "Lift-off!"], [2, "Mondspaziergang", "Moonwalk"], [3, "Sternenstaub", "Stardust"], [4, "Raumfahrer", "Spacefarer"],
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
    stufen: [[10, "Reingeschnuppert", "Just Peeking"], [60, "Stündchen", "One Hour"], [180, "Dranbleiber", "Sticking With It"], [360, "Ausdauerprofi", "Marathon Player"], [600, "Starbloom-Fan", "Starbloom Fan"]] },
];
// flache Liste. Die ID „Reihe-Ziel“ (z. B. monster-100) bleibt fest: Spielstände und später die Steam-Erfolge hängen daran.
const STICKER = STICKER_REIHEN.flatMap(r => r.stufen.map(([ziel, de, en], i) => ({ id: r.id + "-" + ziel, reihe: r, stufe: i, ziel, de, en })));

const STICKER_IDS = new Set(STICKER.map(st => st.id));
function stickerAnzahl() { return Object.keys(S.sticker || {}).filter(id => STICKER_IDS.has(id)).length; }
function stickerFaktor() { return 1 + stickerAnzahl() * REGEL.stickerBonus; }

const album = (() => {
  let kette = 0;   // Sticker in der aktuellen Meldungs-Welle
  // Ein Sticker als SVG-Kreis mit Zackenrand, Icon in der Mitte und Stufennummer
  function bild(st, hat) {
    const r = st.reihe, punkte = st.stufe + 1;
    const zacken = [...Array(24)].map((_, i) => { const w = i / 24 * Math.PI * 2, a = i % 2 ? 44 : 47; return `${(50 + Math.cos(w) * a).toFixed(1)},${(50 + Math.sin(w) * a).toFixed(1)}`; }).join(" ");
    return `<div class="sticker${hat ? "" : " fehlt"}" style="--f:${r.farbe}">
      <svg viewBox="0 0 100 100" class="stickerRand"><polygon points="${zacken}"/><circle cx="50" cy="50" r="38"/></svg>
      <span class="stickerIcon">${hat ? ICON(r.icon) : ICON("schloss")}</span>
      <span class="stickerNr">${punkte}</span></div>`;
  }
  function pruefen() {
    S.sticker = S.sticker || {};
    for (const id in S.sticker) if (!STICKER_IDS.has(id)) delete S.sticker[id];   // alte Ziele aus früheren Versionen
    const neu = STICKER.filter(st => !S.sticker[st.id] && st.reihe.wert() >= st.ziel);
    if (!neu.length) return;
    neu.forEach(st => { S.sticker[st.id] = Date.now(); });
    if (DESKTOP) try { window.desktop.erfolge(neu.map(st => st.id)); } catch (e) { /* egal */ }
    S.stickerNeu = (S.stickerNeu || 0) + neu.length;
    // Höchstens drei Sticker-Meldungen gleichzeitig, sonst eine Sammelmeldung (sie würden das Monster verdecken)
    const da = document.querySelectorAll("#meldungen .stickerMeldung");
    if (!da.length) kette = 0;
    kette += neu.length;
    if (kette <= 3) neu.forEach(st => ui.meldung(`${bild(st, true)}<span>${T("Neuer Sticker", "New sticker")}: <b>${N(st)}</b></span>`, "stickerMeldung"));
    else { da.forEach(m => m.remove()); ui.meldung(`${ICON("album")}<span>${T(`<b>${kette} neue Sticker!</b> Schau ins Album.`, E`<b>${kette} new stickers!</b> Check your album.`)}</span>`, "stickerMeldung"); }
    ton.frei(); zaehler(); ui.alleHelden();
  }
  function zaehler() {
    const z = S.stickerNeu || 0, k = $("albumNeu");
    k.textContent = z; k.classList.toggle("an", z > 0);
  }
  function oeffnen() {
    S.stickerNeu = 0; zaehler(); S.stat.albumOffen = (S.stat.albumOffen || 0) + 1;
    const anzahl = stickerAnzahl();
    const reihen = STICKER_REIHEN.map(r => {
      const liste = STICKER.filter(st => st.reihe === r).map(st => {
        const hat = !!S.sticker[st.id], w = r.wert();
        const fortschritt = hat ? ICON("haken") : `${zahl(Math.min(w, st.ziel))} / ${zahl(st.ziel)}`;
        return `<div class="stickerFeld" title="${T(r.textDe(st.ziel), r.textEn(st.ziel))}">${bild(st, hat)}
          <b>${hat ? N(st) : "???"}</b><small>${T(r.textDe(st.ziel), r.textEn(st.ziel))}</small><small class="stickerStand">${fortschritt}</small></div>`;
      }).join("");
      return `<h3>${ICON(r.icon)} ${N(r)}</h3><div class="stickerReihe">${liste}</div>`;
    }).join("");
    const kopf = `<p class="albumKopf"><b>${anzahl} / ${STICKER.length}</b> ${T("Sticker gesammelt", "stickers collected")} · ${T("jeder Sticker", "each sticker")} <b>+${Math.round(REGEL.stickerBonus * 100)}&nbsp;%</b> ${T("Schaden", "damage")} · ${T("zusammen", "total")} <b>+${Math.round(anzahl * REGEL.stickerBonus * 100)}&nbsp;%</b></p>`;
    const f = ui.fenster(`${ICON("album")} ${T("Sticker-Album", "Sticker Album")}`, kopf + reihen);
    f.classList.add("albumFenster");
  }
  function aufbauen() {
    const k = $("knopfAlbum");
    k.innerHTML = ICON("album") + `<span id="albumNeu" class="neuZahl"></span>`;
    k.title = T("Sticker-Album", "Sticker Album");
    k.onclick = oeffnen;
    zaehler();
    // Steam: beim Start alle schon gesammelten Sticker melden (Erfolge, die später in Steamworks dazukommen, gibt es so nachträglich)
    if (DESKTOP) try { window.desktop.erfolge(Object.keys(S.sticker || {}).filter(id => STICKER_IDS.has(id))); } catch (e) { /* egal */ }
    setInterval(pruefen, 500);
  }
  return { aufbauen, oeffnen, pruefen, bild };
})();
