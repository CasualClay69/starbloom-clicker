"use strict";
// =====================================================
//  STARBLOOM CLICKER – Begleiter (Tiere zum Ausbrüten)
//
//  Worum geht es?
//    Wächter lassen manchmal ein Ei fallen. Es liegt dann im Nest neben dem Monster.
//    Nach 60 besiegten Monstern schlüpft ein Tier. Es gibt 12 Tiere.
//    Ein Tier kann man "mitnehmen": Es sitzt auf der Bühne, haut einmal pro Sekunde mit der Pfote
//    mit zu (so stark wie ein Klick) und hat einen eigenen Bonus (z. B. +15 % Gold).
//    Jedes gesammelte Tier gibt außerdem +3 % Schaden für alle (Sammelbonus).
//    Begleiter bleiben bei der Sternenreise erhalten.
//
//  Gespeichert in S.begleiter = {
//    tiere:  { hummel: Zeitpunkt, ... }   → welche Tiere man hat
//    aktiv:  "hummel"                     → welches Tier mitkommt
//    ei:     { li: Landschaft, noch: 42 } → Ei im Nest (oder null)
//    ohneEi: 7                            → so viele Wächter seit dem letzten Ei
//  }
// =====================================================
const EI_SCHLUEPFEN = 60;      // so viele Monster bis zum Schlüpfen
const EI_CHANCE_WACHE = 0.02;  // Chance auf ein Ei bei einem Wächter (2 %)
const EI_CHANCE_OBER = 0.04;   // ... bei einem Oberwächter (4 %)
const EI_SPAETESTENS = 40;     // spätestens nach so vielen Wächtern ohne Ei gibt es sicher eins
const BEGLEITER_SAMMEL = 0.03; // + Schaden je gesammeltem Tier

// Die 12 Tiere
//   li            – Landschaft, in der das Tier zu Hause ist (ein Ei von dort enthält zuerst dieses Tier)
//   farbe, bauch  – Farben für die Zeichnung
//   ohren, hinten, vorne, fuesse – welche Teile gezeichnet werden (siehe begleiterSvg)
//   bonus         – [Art, Wert], z. B. ["gold", 0.15] = +15 % Gold
//   textDe/textEn – der Bonus als Text
const BEGLEITER = [
  { id: "hummel", li: 0, de: "Hummelchen", en: "Bumble Bun", farbe: "#ffd23d", bauch: "#fff3b0", hinten: ["fluegelInsekt"], vorne: ["streifen", "fuehler"],
    bonus: ["gold", 0.15], textDe: "+15 % Gold", textEn: "+15% gold" },
  { id: "igel", li: 1, de: "Moosigel", en: "Mossy Hedgehog", farbe: "#c79a6b", bauch: "#f6e2c8", ohren: "rund", hinten: ["stacheln"], vorne: ["pilzhut"],
    bonus: ["held", 0.15], textDe: "+15 % Heldenschaden", textEn: "+15% hero damage" },
  { id: "lamm", li: 2, de: "Wattelamm", en: "Candyfloss Lamb", farbe: "#ffd0e6", bauch: "#fff6fb", ohren: "haengend", hinten: ["wolle"], vorne: ["locke"],
    bonus: ["klick", 0.25], textDe: "+25 % Klickschaden", textEn: "+25% click damage" },
  { id: "flatter", li: 3, de: "Funkelflatter", en: "Sparkle Bat", farbe: "#b48cff", bauch: "#e6dbff", ohren: "fledermaus", hinten: ["fluegelFledermaus"], vorne: ["kristall"],
    bonus: ["krit", 0.05], textDe: "+5 % Chance auf kritische Klicks", textEn: "+5% critical click chance" },
  { id: "krabbe", li: 4, de: "Krabbelkrabbe", en: "Pinchy Crab", farbe: "#ff8f6b", bauch: "#ffd9c8", vorne: ["scheren"],
    bonus: ["schatz", 0.01], textDe: "+1 % Chance auf Schatzwichtel", textEn: "+1% treasure sprite chance" },
  { id: "frosch", li: 5, de: "Quakmolch", en: "Bog Frog", farbe: "#8fd67a", bauch: "#e8f7c8", ohren: "froschaugen", vorne: ["breitmaul"],
    bonus: ["abklingen", 0.15], textDe: "Fähigkeiten laden 15 % schneller", textEn: "Skills recharge 15% faster" },
  { id: "katze", li: 6, de: "Wolkenkätzchen", en: "Cloud Kitty", farbe: "#ffffff", bauch: "#e3eeff", ohren: "spitz", hinten: ["fluegelFeder"], vorne: ["schnurrhaare"],
    bonus: ["bossZeit", 4], textDe: "+4 s Zeit gegen Wächter", textEn: "+4 s against guardians" },
  { id: "drache", li: 7, de: "Funki", en: "Sparky", farbe: "#ff6b5a", bauch: "#ffd27a", hinten: ["fluegelDrache", "schwanzDrache"], vorne: ["hoerner"],
    bonus: ["pfote", 3], textDe: "Pfotenhieb dreimal so stark", textEn: "Paw swipe three times as strong" },
  { id: "pinguin", li: 8, de: "Pinguin Pieps", en: "Peep the Penguin", farbe: "#5a6fa8", bauch: "#ffffff", vorne: ["schnabel", "muetze"],
    bonus: ["waechterGold", 0.5], textDe: "+50 % Gold von Wächtern", textEn: "+50% gold from guardians" },
  { id: "mondhase", li: 9, de: "Mondhase", en: "Moon Bunny", farbe: "#cfe4ff", bauch: "#ffffff", ohren: "lang", vorne: ["stern"],
    bonus: ["ernte", 0.1], textDe: "+10 % Sternblüten bei der Sternenreise", textEn: "+10% Starblooms per star journey" },
  { id: "baer", li: 10, de: "Brummel", en: "Bumble Bear", farbe: "#e0a050", bauch: "#ffe0a8", ohren: "rund", vorne: ["schnauze"],
    bonus: ["alle", 0.1], textDe: "+10 % Schaden für alle", textEn: "+10% damage for everyone" },
  { id: "krake", li: 12, de: "Tupf", en: "Dotty", farbe: "#ff9fcf", bauch: "#ffd6ea", fuesse: "tentakel", vorne: ["punkte"],
    bonus: ["tempo", 2], textDe: "Haut doppelt so oft zu", textEn: "Swipes twice as often" },
];

// =====================================================
//  Zeichnung
// =====================================================
//  Alle Tiere haben denselben runden Körper (100 × 100). Was sie unterscheidet, sind die Teile:
//    hinten – wird VOR dem Körper gezeichnet (liegt also dahinter): Flügel, Stacheln, Wolle, Schwanz
//    ohren  – eine Ohrenform
//    vorne  – wird NACH dem Gesicht gezeichnet (liegt obendrauf): Fühler, Mütze, Schnabel, ...
//  t = das Tier, schatten = Schatten unter den Füßen zeichnen
function begleiterSvg(t, schatten = true) {
  const K = "#3b2340", f = t.farbe, b = t.bauch, w = 'stroke="' + K + '" stroke-width="3" stroke-linejoin="round"';
  const dunkel = "rgba(59,35,64,.18)";
  // Alle Teile, die ein Tier haben kann
  const teile = {
    // ----- hinten -----
    fluegelInsekt: `<g class="fluegel l"><ellipse cx="26" cy="44" rx="17" ry="10" transform="rotate(-28 26 44)" fill="#e6f7ff" fill-opacity=".9" ${w}/></g><g class="fluegel r"><ellipse cx="74" cy="44" rx="17" ry="10" transform="rotate(28 74 44)" fill="#e6f7ff" fill-opacity=".9" ${w}/></g>`,
    fluegelFeder: `<g class="fluegel l"><path d="M28 58c-14-2-22-14-20-26 6 4 10 3 14 6-2-6 1-10 4-13 3 6 7 10 10 16z" fill="#fff" ${w}/></g><g class="fluegel r"><path d="M72 58c14-2 22-14 20-26-6 4-10 3-14 6 2-6-1-10-4-13-3 6-7 10-10 16z" fill="#fff" ${w}/></g>`,
    fluegelDrache: `<g class="fluegel l"><path d="M30 56c-12-4-20-16-18-30 5 5 9 6 13 5-1 6 2 9 6 10z" fill="#ff9a6b" ${w}/></g><g class="fluegel r"><path d="M70 56c12-4 20-16 18-30-5 5-9 6-13 5 1 6-2 9-6 10z" fill="#ff9a6b" ${w}/></g>`,
    fluegelFledermaus: `<g class="fluegel l"><path d="M28 56c-10 2-20-4-24-14 5 1 7-2 9-5 2 4 6 4 8 2 0 5 3 9 9 10z" fill="#8a64e0" ${w}/></g><g class="fluegel r"><path d="M72 56c10 2 20-4 24-14-5 1-7-2-9-5-2 4-6 4-8 2 0 5-3 9-9 10z" fill="#8a64e0" ${w}/></g>`,
    schwanzDrache: `<path d="M74 78c10 2 16-2 18-10l5 4-3-9c-4 10-12 12-20 9z" fill="${f}" ${w}/>`,
    stacheln: `<path transform="translate(50 60) scale(1.2) translate(-50 -60)" d="M22 60l-6-10 9 1-4-11 10 5 0-12 9 8 4-11 6 10 6-10 4 11 9-8 0 12 10-5-4 11 9-1-6 10z" fill="#8a5f3c" ${w}/>`,
    wolle: [[24, 56, 11], [30, 42, 12], [44, 35, 12], [58, 35, 12], [71, 42, 12], [77, 56, 11], [74, 72, 11], [26, 72, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${b}" ${w}/>`).join(""),
    // ----- vorne -----
    streifen: `<path d="M30 70c13 4 27 4 40 0M33 80c11 3 23 3 34 0" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
    fuehler: `<path d="M42 38c-3-10-8-14-12-16M58 38c3-10 8-14 12-16" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/><circle cx="30" cy="22" r="4.5" fill="${f}" ${w}/><circle cx="70" cy="22" r="4.5" fill="${f}" ${w}/>`,
    pilzhut: `<path d="M26 42c0-14 11-22 24-22s24 8 24 22c-8-3-16-4-24-4s-16 1-24 4z" fill="#ff6b6b" ${w}/><circle cx="40" cy="30" r="3.5" fill="#fff"/><circle cx="56" cy="27" r="3" fill="#fff"/><circle cx="64" cy="35" r="2.5" fill="#fff"/>`,
    locke: `<path d="M42 38c-2-8 6-12 9-7 3-6 11-3 9 4" fill="${b}" ${w}/>`,
    kristall: `<path d="M50 18l7 10-7 12-7-12z" fill="#8fe8ff" ${w}/><path d="M50 18v22" stroke="#fff" stroke-width="2" opacity=".7"/>`,
    scheren: `<path d="M22 66c-10-2-16-10-14-18 4 4 8 4 11 2-3-4-2-9 2-11 4 8 6 16 5 24z" fill="${f}" ${w}/><path d="M78 66c10-2 16-10 14-18-4 4-8 4-11 2 3-4 2-9-2-11-4 8-6 16-5 24z" fill="${f}" ${w}/>`,
    breitmaul: "",
    schnurrhaare: `<path d="M30 64l-10-2M30 68l-10 2M70 64l10-2M70 68l10 2" stroke="${K}" stroke-width="2" stroke-linecap="round"/>`,
    hoerner: `<path d="M38 40l-4-12 9 8zM62 40l4-12-9 8z" fill="#fff3a0" ${w}/>`,
    schnabel: `<path d="M44 64l6 6 6-6z" fill="#ffb347" ${w}/>`,
    muetze: `<path d="M30 40c2-12 10-18 20-18s18 6 20 18c-12-4-28-4-40 0z" fill="#ff6b8a" ${w}/><path d="M28 41c14-5 30-5 44 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="20" r="5" fill="#fff" ${w}/>`,
    stern: `<path d="M50 34l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="#fff3a0" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`,
    schnauze: `<ellipse cx="50" cy="67" rx="9" ry="6.5" fill="${b}" ${w}/><ellipse cx="50" cy="64" rx="3.5" ry="2.5" fill="${K}"/>`,
    punkte: `<circle cx="34" cy="50" r="3" fill="#fff" opacity=".7"/><circle cx="68" cy="46" r="4" fill="#fff" opacity=".7"/><circle cx="62" cy="38" r="2.5" fill="#fff" opacity=".7"/>`,
  };
  // Die Ohrenformen
  const ohren = {
    spitz: `<path d="M30 48l-4-24 18 14z" fill="${f}" ${w}/><path d="M70 48l4-24-18 14z" fill="${f}" ${w}/><path d="M31 42l-2-12 8 7z" fill="#ffc6e0"/><path d="M69 42l2-12-8 7z" fill="#ffc6e0"/>`,
    rund: `<circle cx="30" cy="40" r="10" fill="${f}" ${w}/><circle cx="70" cy="40" r="10" fill="${f}" ${w}/><circle cx="30" cy="40" r="5" fill="${b}"/><circle cx="70" cy="40" r="5" fill="${b}"/>`,
    lang: `<ellipse cx="38" cy="22" rx="7" ry="20" transform="rotate(-10 38 22)" fill="${f}" ${w}/><ellipse cx="62" cy="22" rx="7" ry="20" transform="rotate(10 62 22)" fill="${f}" ${w}/><ellipse cx="38" cy="24" rx="3" ry="13" transform="rotate(-10 38 24)" fill="#ffc6e0"/><ellipse cx="62" cy="24" rx="3" ry="13" transform="rotate(10 62 24)" fill="#ffc6e0"/>`,
    haengend: `<ellipse cx="24" cy="52" rx="7" ry="12" transform="rotate(30 24 52)" fill="${f}" ${w}/><ellipse cx="76" cy="52" rx="7" ry="12" transform="rotate(-30 76 52)" fill="${f}" ${w}/>`,
    fledermaus: `<path d="M32 46l-8-26 20 16z" fill="${f}" ${w}/><path d="M68 46l8-26-20 16z" fill="${f}" ${w}/>`,
    froschaugen: `<circle cx="36" cy="40" r="11" fill="${f}" ${w}/><circle cx="64" cy="40" r="11" fill="${f}" ${w}/>`,
  };

  // Augen: beim Frosch oben auf dem Kopf und weiter auseinander
  const froschAugen = t.ohren === "froschaugen";
  const ay = froschAugen ? 40 : 55;   // Höhe der Augen
  const ax = froschAugen ? 14 : 10;   // Abstand von der Mitte
  const augen = `<ellipse cx="${50 - ax}" cy="${ay}" rx="6" ry="7" fill="#fff" stroke="${K}" stroke-width="2.4"/><ellipse cx="${50 + ax}" cy="${ay}" rx="6" ry="7" fill="#fff" stroke="${K}" stroke-width="2.4"/>
    <g class="auge"><circle cx="${50 - ax + 0.6}" cy="${ay + 1}" r="3.6" fill="${K}"/><circle cx="${50 + ax + 0.6}" cy="${ay + 1}" r="3.6" fill="${K}"/>
    <circle cx="${50 - ax + 1.8}" cy="${ay - 0.6}" r="1.3" fill="#fff"/><circle cx="${50 + ax + 1.8}" cy="${ay - 0.6}" r="1.3" fill="#fff"/></g>`;

  // Mund: kein Mund beim Schnabel, breites Lächeln beim Frosch, sonst ein kleines Lächeln
  const vorne = t.vorne || [];
  let mund = `<path d="M45 64c2.5 3 7.5 3 10 0" fill="none" stroke="${K}" stroke-width="2.6" stroke-linecap="round"/>`;
  if (vorne.includes("breitmaul")) mund = `<path d="M36 64c8 7 20 7 28 0" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`;
  if (vorne.includes("schnabel")) mund = "";

  // Füße: vier Tentakel (Krake) oder zwei runde Füße
  let fuesse;
  if (t.fuesse === "tentakel") {
    fuesse = [26, 40, 60, 74].map((x, nr) => {
      const richtung = nr < 2 ? -1 : 1;   // linke Tentakel nach links, rechte nach rechts
      const weg = `M${x} 78c${6 * richtung} 6 ${2 * richtung} 12 ${8 * richtung} 14`;
      return `<path d="${weg}" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="${weg}" fill="none" stroke="${f}" stroke-width="4.5" stroke-linecap="round"/>`;
    }).join("");
  } else {
    fuesse = `<ellipse cx="38" cy="88" rx="9" ry="5.5" fill="${f}" ${w}/><ellipse cx="62" cy="88" rx="9" ry="5.5" fill="${f}" ${w}/>`;
  }

  // Alles in der richtigen Reihenfolge übereinander: Schatten, hinten, Ohren, Füße, Körper, Bauch, Glanz, Gesicht, vorne
  return `<svg viewBox="0 0 100 100" class="begleiterSvg" aria-hidden="true">
    ${schatten ? `<ellipse cx="50" cy="94" rx="30" ry="5" fill="${dunkel}"/>` : ""}
    ${(t.hinten || []).map(teil => teile[teil] || "").join("")}
    ${t.ohren ? ohren[t.ohren] : ""}
    ${fuesse}
    <ellipse cx="50" cy="62" rx="29" ry="27" fill="${f}" ${w}/>
    <ellipse cx="50" cy="72" rx="17" ry="13" fill="${b}"/>
    <ellipse cx="40" cy="46" rx="8" ry="4" fill="#fff" opacity=".55" transform="rotate(-20 40 46)"/>
    ${augen}
    <ellipse cx="33" cy="64" rx="5" ry="3" fill="#ff8fb8" opacity=".55"/><ellipse cx="67" cy="64" rx="5" ry="3" fill="#ff8fb8" opacity=".55"/>
    ${mund}
    ${vorne.map(teil => teile[teil] || "").join("")}
  </svg>`;
}

// Ein Ei mit Tupfen in den Farben seiner Landschaft
function eiSvg(li) {
  const L = LANDSCHAFTEN[(li || 0) % LANDSCHAFTEN.length], [a, b, c] = L.farben;
  return `<svg viewBox="0 0 100 100" class="eiSvg" aria-hidden="true">
    <ellipse cx="50" cy="93" rx="26" ry="5" fill="rgba(59,35,64,.18)"/>
    <path d="M50 8c16 0 30 26 30 47 0 19-13 34-30 34S20 74 20 55C20 34 34 8 50 8z" fill="#fff8ea" stroke="#3b2340" stroke-width="3.5"/>
    <circle cx="38" cy="50" r="7" fill="${a}"/><circle cx="62" cy="66" r="8" fill="${b}"/><circle cx="58" cy="34" r="5" fill="${c}"/><circle cx="40" cy="74" r="4" fill="${c}"/>
    <ellipse cx="38" cy="30" rx="5" ry="9" transform="rotate(25 38 30)" fill="#fff" opacity=".8"/>
  </svg>`;
}


// =====================================================
//  Hilfen, die auch andere Dateien benutzen
// =====================================================

// Die Begleiter aus dem Spielstand (bei Bedarf anlegen)
function begleiterStand() {
  S.begleiter = S.begleiter || {};
  const stand = S.begleiter;
  stand.tiere = stand.tiere || {};
  stand.ohneEi = stand.ohneEi || 0;
  return stand;
}

// Wie viele Tiere man hat
function begleiterAnzahl() {
  return Object.keys(begleiterStand().tiere).filter(id => BEGLEITER.some(tier => tier.id === id)).length;
}

// Das mitgenommene Tier (oder null)
function begleiterAktiv() {
  const stand = begleiterStand();
  if (!stand.aktiv || !stand.tiere[stand.aktiv]) return null;
  return BEGLEITER.find(tier => tier.id === stand.aktiv);
}

// Bonus des mitgenommenen Tiers, wenn er diese Art hat – sonst 0.
// Beispiel: begleiterBonus("gold") → 0.15 beim Hummelchen
function begleiterBonus(art) {
  const tier = begleiterAktiv();
  return tier && tier.bonus[0] === art ? tier.bonus[1] : 0;
}

// Sammelbonus: +3 % Schaden pro Tier
function begleiterSammelFaktor() {
  return 1 + begleiterAnzahl() * BEGLEITER_SAMMEL;
}


const begleiter = (() => {
  let hiebRest = 0;              // angesammelte Zeit bis zum nächsten Pfotenhieb
  let letzterTakt = Date.now();


  // =====================================================
  //  Ei und Schlüpfen
  // =====================================================

  // Ein Ei ins Nest legen (li = Landschaft, aus der es kommt)
  function eiGeben(li) {
    const stand = begleiterStand();
    stand.ei = { li, noch: EI_SCHLUEPFEN };
    stand.ohneEi = 0;
    S.stat.eier = (S.stat.eier || 0) + 1;
    ui.meldung(`${ICON("ei")}<span>${T(`<b>Ein Ei!</b> Es schlüpft nach ${EI_SCHLUEPFEN} Monstern.`, E`<b>An egg!</b> It hatches after ${EI_SCHLUEPFEN} monsters.`)}</span>`, "gut stickerMeldung");
    ton.frei();
    zeigen();
  }

  // Nach jedem besiegten Monster (wird aus besiegt() in spiel.js aufgerufen)
  function besiegt(monster) {
    const stand = begleiterStand();

    // Liegt ein Ei im Nest? Dann einen Schritt näher ans Schlüpfen.
    if (stand.ei) {
      stand.ei.noch--;
      if (stand.ei.noch <= 0) schluepfen();
      else zeigen();
      return;
    }

    // Sonst: nur Wächter können ein Ei fallen lassen (und nur, solange noch Tiere fehlen)
    const alleDa = begleiterAnzahl() >= BEGLEITER.length;
    if (!monster.boss || alleDa) return;

    stand.ohneEi++;
    const erstesEi = !begleiterAnzahl() && !S.stat.eier && monster.ober;   // beim ersten Oberwächter gibt es sicher ein Ei
    const zuLangeNichts = stand.ohneEi >= EI_SPAETESTENS;
    const glueck = Math.random() < (monster.ober ? EI_CHANCE_OBER : EI_CHANCE_WACHE);
    if (erstesEi || zuLangeNichts || glueck) eiGeben(monster.li);
  }

  function schluepfen() {
    const stand = begleiterStand();
    const herkunft = stand.ei ? stand.ei.li : 0;
    const fehlen = BEGLEITER.filter(tier => !stand.tiere[tier.id]);
    stand.ei = null;
    if (!fehlen.length) return zeigen();

    // Zuerst das Tier aus der Landschaft des Eis, sonst ein zufälliges fehlendes
    const tier = fehlen.find(x => x.li === herkunft % LANDSCHAFTEN.length) || fehlen[Math.floor(Math.random() * fehlen.length)];
    stand.tiere[tier.id] = Date.now();
    if (!stand.aktiv) stand.aktiv = tier.id;   // das erste Tier kommt gleich mit
    S.stat.geschluepft = (S.stat.geschluepft || 0) + 1;

    speichern();
    zeigen();
    ton.frei();
    ui.alles();

    // Fenster "Geschlüpft!" (nicht, wenn gerade ein anderes Fenster offen ist)
    if ($("overlay")) return;
    const knoepfe = stand.aktiv === tier.id
      ? undefined   // kommt sowieso schon mit
      : [[T("Später", "Later"), ui.fensterZu], [T("Mitnehmen!", "Take along!"), () => { waehlen(tier.id); ui.fensterZu(); }, "haupt"]];
    ui.fenster(`${ICON("ei")} ${T("Geschlüpft!", "Hatched!")}`,
      `<div class="schluepfBild">${begleiterSvg(tier)}</div>
         <p class="schluepfText">${T(`Juhu! <b>${N(tier)}</b> ist geschlüpft!`, E`Hooray! <b>${N(tier)}</b> has hatched!`)}</p>
         <p class="schluepfBonus">${ICON("pfote")} ${T(tier.textDe, tier.textEn)} · ${T("haut mit der Pfote mit zu", "joins in with paw swipes")}</p>`,
      knoepfe);
  }

  // Ein Tier mitnehmen
  function waehlen(id) {
    const stand = begleiterStand();
    if (!stand.tiere[id]) return;
    stand.aktiv = id;
    speichern();
    zeigen();
    ui.alles();
  }


  // =====================================================
  //  Pfotenhieb (läuft 10× pro Sekunde)
  // =====================================================
  //  Das mitgenommene Tier haut einmal pro Sekunde zu (Tupf: zweimal), so stark wie ein Klick.
  function takt() {
    const jetzt = Date.now();
    const sekunden = Math.min(1, (jetzt - letzterTakt) / 1000);
    letzterTakt = jetzt;

    const tier = begleiterAktiv();
    if (!tier || !M || M.tot || $("overlay")) { hiebRest = 0; return; }

    hiebRest += sekunden * (begleiterBonus("tempo") || 1);
    while (hiebRest >= 1 && M && !M.tot) {
      hiebRest--;
      pfotenhieb();
    }
  }

  function pfotenhieb() {
    const krit = Math.random() < kritChance();
    const schadenWert = klickSchaden() * (begleiterBonus("pfote") || 1) * (krit ? REGEL.kritMal : 1);

    // Schadenszahl irgendwo auf dem Monster erscheinen lassen
    const buehne = $("buehne").getBoundingClientRect();
    const monster = $("monster").getBoundingClientRect();
    const x = monster.left - buehne.left + monster.width * (0.3 + Math.random() * 0.4);
    const y = monster.top - buehne.top + monster.height * (0.35 + Math.random() * 0.3);
    ui.trefferZahl(schadenWert, krit, x, y);
    schaden(schadenWert, "pfote");

    // Hieb-Animation neu starten (Klasse weg, kurz warten, Klasse wieder dran)
    const tierEl = $("begleiterTier");
    if (tierEl) {
      tierEl.classList.remove("hieb");
      void tierEl.offsetWidth;
      tierEl.classList.add("hieb");
    }
  }


  // =====================================================
  //  Anzeige auf der Bühne: Tier und Nest
  // =====================================================
  function zeigen() {
    tierZeigen();
    nestZeigen();
    knopfAuffrischen();
  }

  // Tier oder Nest auf der Bühne – nur zum Anschauen. Antippen geht durch aufs Monster
  // (wie ein normaler Treffer); das Begleiter-Fenster öffnet der Pfoten-Knopf oben.
  function buehnenBild(id) {
    const bild = el("div", "", "");
    bild.id = id;
    bild.setAttribute("aria-hidden", "true");
    $("monsterFlaeche").appendChild(bild);
    return bild;
  }

  function tierZeigen() {
    const tier = begleiterAktiv();
    let tierEl = $("begleiterTier");
    if (!tier) {
      if (tierEl) tierEl.remove();
      return;
    }
    if (!tierEl) tierEl = buehnenBild("begleiterTier");
    if (tierEl.dataset.id !== tier.id) {   // nur neu zeichnen, wenn ein anderes Tier dran ist
      tierEl.dataset.id = tier.id;
      tierEl.innerHTML = begleiterSvg(tier);
    }
    tierEl.title = N(tier) + " · " + T(tier.textDe, tier.textEn);
    tierEl.setAttribute("aria-label", N(tier));
  }

  function nestZeigen() {
    const ei = begleiterStand().ei;
    let nest = $("nest");
    if (!ei) {
      if (nest) nest.remove();
      return;
    }
    if (!nest) nest = buehnenBild("nest");
    if (nest.dataset.li !== String(ei.li)) {
      nest.dataset.li = ei.li;
      nest.innerHTML = eiSvg(ei.li) + `<span class="nestZahl"></span>`;
    }
    nest.querySelector(".nestZahl").textContent = ei.noch;
    nest.style.setProperty("--anteil", 1 - ei.noch / EI_SCHLUEPFEN);   // für die Fortschritts-Anzeige im CSS
    nest.classList.toggle("wackelt", ei.noch <= 10);                    // kurz vorm Schlüpfen wackelt es
    nest.title = T(`Noch ${ei.noch} Monster bis zum Schlüpfen`, E`${ei.noch} more monsters until it hatches`);
    nest.setAttribute("aria-label", nest.title);
  }

  // Der Knopf oben: erst sichtbar, wenn es ein Ei oder ein Tier gibt
  function knopfAuffrischen() {
    const stand = begleiterStand();
    $("knopfBegleiter").classList.toggle("versteckt", !stand.ei && !begleiterAnzahl());
  }


  // =====================================================
  //  Das Fenster
  // =====================================================

  // Oben im Fenster: das Nest (mit Ei und Balken) oder ein Hinweis
  function nestKasten(stand, anzahl) {
    if (stand.ei) {
      const anteil = (1 - stand.ei.noch / EI_SCHLUEPFEN) * 100;
      return `<div class="nestBox"><div class="nestBild">${eiSvg(stand.ei.li)}</div><div><b>${T("Ein Ei im Nest!", "An egg in the nest!")}</b><br>${T(`Noch <b>${stand.ei.noch}</b> Monster, dann schlüpft es.`, E`<b>${stand.ei.noch}</b> more monsters, then it hatches.`)}
          <div class="nestBalken"><span style="width:${anteil}%"></span></div></div></div>`;
    }
    const text = anzahl >= BEGLEITER.length
      ? T("Du hast alle Begleiter gefunden!", "You found all companions!")
      : T("Kein Ei im Nest. Wächter lassen manchmal eins fallen.", "No egg in the nest. Guardians sometimes drop one.");
    return `<div class="nestBox leer"><div class="nestBild">${ICON("ei")}</div><div>${text}</div></div>`;
  }

  // Eine Karte pro Tier
  function karte(tier, stand) {
    const hat = !!stand.tiere[tier.id];
    const dabei = stand.aktiv === tier.id;

    const text = hat ? T(tier.textDe, tier.textEn) : T(`Zu Hause: ${N(LANDSCHAFTEN[tier.li])}`, E`Home: ${N(LANDSCHAFTEN[tier.li])}`);
    let unten = "";
    if (hat && dabei) unten = `<span class="dabeiMarke">${ICON("haken")} ${T("Dabei!", "With you!")}</span>`;
    if (hat && !dabei) unten = `<button class="knopf klein" data-id="${tier.id}">${T("Mitnehmen", "Take along")}</button>`;

    return `<div class="begleiterKarte${hat ? "" : " unbekannt"}${dabei ? " dabei" : ""}">
        <div class="begleiterBild">${begleiterSvg(tier)}</div>
        <b>${hat ? N(tier) : "???"}</b>
        <small>${text}</small>
        ${unten}
      </div>`;
  }

  function oeffnen() {
    const stand = begleiterStand();
    const anzahl = begleiterAnzahl();
    const karten = BEGLEITER.map(tier => karte(tier, stand)).join("");

    const fenster = ui.fenster(`${ICON("pfote")} ${T("Begleiter", "Companions")}`,
      `${nestKasten(stand, anzahl)}<p class="begleiterKopf"><b>${anzahl} / ${BEGLEITER.length}</b> ${T("gefunden", "found")} · ${T("jeder Begleiter", "each companion")} <b>+${Math.round(BEGLEITER_SAMMEL * 100)}&nbsp;%</b> ${T("Schaden", "damage")} · ${T("der mitgenommene haut mit zu", "the one you take along swipes too")}</p>
       <div class="begleiterRaster">${karten}</div>`);
    fenster.classList.add("begleiterFenster");

    // "Mitnehmen" → Tier wählen und Fenster neu aufbauen
    fenster.querySelectorAll("[data-id]").forEach(knopf => {
      knopf.onclick = () => { waehlen(knopf.dataset.id); oeffnen(); };
    });
    S.stat.begleiterOffen = (S.stat.begleiterOffen || 0) + 1;
  }


  // ----- Beim Spielstart -----
  function aufbauen() {
    const knopf = $("knopfBegleiter");
    knopf.innerHTML = ICON("pfote");
    knopf.title = T("Begleiter", "Companions");
    knopf.setAttribute("aria-label", T("Begleiter", "Companions"));
    knopf.onclick = oeffnen;
    begleiterStand();
    zeigen();
    setInterval(takt, 100);
  }

  return { aufbauen, besiegt, zeigen, oeffnen, eiGeben, schluepfen, waehlen };
})();
