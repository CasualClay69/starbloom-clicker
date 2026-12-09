"use strict";
// =====================================================
//  STARBLOOM CLICKER – Begleiter
//  Wächter lassen manchmal ein Ei fallen. Nach einigen besiegten Monstern schlüpft ein Tier.
//  Der aktive Begleiter sitzt auf der Bühne, haut mit der Pfote mit zu und hat einen eigenen Bonus.
//  Jedes gesammelte Tier gibt zusätzlich etwas Schaden (Sammelbonus). Bleibt bei der Sternenreise.
// =====================================================
const EI_SCHLUEPFEN = 60;           // so viele Monster bis zum Schlüpfen
const EI_CHANCE_WACHE = 0.02, EI_CHANCE_OBER = 0.04, EI_SPAETESTENS = 40;   // spätestens nach so vielen Wächtern ohne Ei
const BEGLEITER_SAMMEL = 0.03;      // + Schaden je gesammeltem Tier

// bonus: art, wert. li = Landschaft, in der das Tier zu Hause ist (Eier von dort enthalten zuerst dieses Tier)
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

// ---------- Zeichnung (100 × 100, Chibi-Körper mit Tier-Merkmalen) ----------
function begleiterSvg(t, schatten = true) {
  const K = "#3b2340", f = t.farbe, b = t.bauch, w = 'stroke="' + K + '" stroke-width="3" stroke-linejoin="round"';
  const dunkel = "rgba(59,35,64,.18)";
  const teile = {
    // hinten (vor dem Körper gezeichnet)
    fluegelInsekt: `<g class="fluegel l"><ellipse cx="26" cy="44" rx="17" ry="10" transform="rotate(-28 26 44)" fill="#e6f7ff" fill-opacity=".9" ${w}/></g><g class="fluegel r"><ellipse cx="74" cy="44" rx="17" ry="10" transform="rotate(28 74 44)" fill="#e6f7ff" fill-opacity=".9" ${w}/></g>`,
    fluegelFeder: `<g class="fluegel l"><path d="M28 58c-14-2-22-14-20-26 6 4 10 3 14 6-2-6 1-10 4-13 3 6 7 10 10 16z" fill="#fff" ${w}/></g><g class="fluegel r"><path d="M72 58c14-2 22-14 20-26-6 4-10 3-14 6 2-6-1-10-4-13-3 6-7 10-10 16z" fill="#fff" ${w}/></g>`,
    fluegelDrache: `<g class="fluegel l"><path d="M30 56c-12-4-20-16-18-30 5 5 9 6 13 5-1 6 2 9 6 10z" fill="#ff9a6b" ${w}/></g><g class="fluegel r"><path d="M70 56c12-4 20-16 18-30-5 5-9 6-13 5 1 6-2 9-6 10z" fill="#ff9a6b" ${w}/></g>`,
    fluegelFledermaus: `<g class="fluegel l"><path d="M28 56c-10 2-20-4-24-14 5 1 7-2 9-5 2 4 6 4 8 2 0 5 3 9 9 10z" fill="#8a64e0" ${w}/></g><g class="fluegel r"><path d="M72 56c10 2 20-4 24-14-5 1-7-2-9-5-2 4-6 4-8 2 0 5-3 9-9 10z" fill="#8a64e0" ${w}/></g>`,
    schwanzDrache: `<path d="M74 78c10 2 16-2 18-10l5 4-3-9c-4 10-12 12-20 9z" fill="${f}" ${w}/>`,
    stacheln: `<path transform="translate(50 60) scale(1.2) translate(-50 -60)" d="M22 60l-6-10 9 1-4-11 10 5 0-12 9 8 4-11 6 10 6-10 4 11 9-8 0 12 10-5-4 11 9-1-6 10z" fill="#8a5f3c" ${w}/>`,
    wolle: [[24, 56, 11], [30, 42, 12], [44, 35, 12], [58, 35, 12], [71, 42, 12], [77, 56, 11], [74, 72, 11], [26, 72, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${b}" ${w}/>`).join(""),
    // vorne (nach dem Gesicht)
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
  const ohren = {
    spitz: `<path d="M30 48l-4-24 18 14z" fill="${f}" ${w}/><path d="M70 48l4-24-18 14z" fill="${f}" ${w}/><path d="M31 42l-2-12 8 7z" fill="#ffc6e0"/><path d="M69 42l2-12-8 7z" fill="#ffc6e0"/>`,
    rund: `<circle cx="30" cy="40" r="10" fill="${f}" ${w}/><circle cx="70" cy="40" r="10" fill="${f}" ${w}/><circle cx="30" cy="40" r="5" fill="${b}"/><circle cx="70" cy="40" r="5" fill="${b}"/>`,
    lang: `<ellipse cx="38" cy="22" rx="7" ry="20" transform="rotate(-10 38 22)" fill="${f}" ${w}/><ellipse cx="62" cy="22" rx="7" ry="20" transform="rotate(10 62 22)" fill="${f}" ${w}/><ellipse cx="38" cy="24" rx="3" ry="13" transform="rotate(-10 38 24)" fill="#ffc6e0"/><ellipse cx="62" cy="24" rx="3" ry="13" transform="rotate(10 62 24)" fill="#ffc6e0"/>`,
    haengend: `<ellipse cx="24" cy="52" rx="7" ry="12" transform="rotate(30 24 52)" fill="${f}" ${w}/><ellipse cx="76" cy="52" rx="7" ry="12" transform="rotate(-30 76 52)" fill="${f}" ${w}/>`,
    fledermaus: `<path d="M32 46l-8-26 20 16z" fill="${f}" ${w}/><path d="M68 46l8-26-20 16z" fill="${f}" ${w}/>`,
    froschaugen: `<circle cx="36" cy="40" r="11" fill="${f}" ${w}/><circle cx="64" cy="40" r="11" fill="${f}" ${w}/>`,
  };
  const froschAugen = t.ohren === "froschaugen";
  const ay = froschAugen ? 40 : 55, ax = froschAugen ? 14 : 10;
  const augen = `<ellipse cx="${50 - ax}" cy="${ay}" rx="6" ry="7" fill="#fff" stroke="${K}" stroke-width="2.4"/><ellipse cx="${50 + ax}" cy="${ay}" rx="6" ry="7" fill="#fff" stroke="${K}" stroke-width="2.4"/>
    <g class="auge"><circle cx="${50 - ax + 0.6}" cy="${ay + 1}" r="3.6" fill="${K}"/><circle cx="${50 + ax + 0.6}" cy="${ay + 1}" r="3.6" fill="${K}"/>
    <circle cx="${50 - ax + 1.8}" cy="${ay - 0.6}" r="1.3" fill="#fff"/><circle cx="${50 + ax + 1.8}" cy="${ay - 0.6}" r="1.3" fill="#fff"/></g>`;
  const mund = t.vorne?.includes("schnabel") ? "" : t.vorne?.includes("breitmaul")
    ? `<path d="M36 64c8 7 20 7 28 0" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`
    : `<path d="M45 64c2.5 3 7.5 3 10 0" fill="none" stroke="${K}" stroke-width="2.6" stroke-linecap="round"/>`;
  const fuesse = t.fuesse === "tentakel"
    ? [26, 40, 60, 74].map((x, i) => `<path d="M${x} 78c${i < 2 ? -6 : 6} 6 ${i < 2 ? -2 : 2} 12 ${i < 2 ? -8 : 8} 14" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M${x} 78c${i < 2 ? -6 : 6} 6 ${i < 2 ? -2 : 2} 12 ${i < 2 ? -8 : 8} 14" fill="none" stroke="${f}" stroke-width="4.5" stroke-linecap="round"/>`).join("")
    : `<ellipse cx="38" cy="88" rx="9" ry="5.5" fill="${f}" ${w}/><ellipse cx="62" cy="88" rx="9" ry="5.5" fill="${f}" ${w}/>`;
  return `<svg viewBox="0 0 100 100" class="begleiterSvg" aria-hidden="true">
    ${schatten ? `<ellipse cx="50" cy="94" rx="30" ry="5" fill="${dunkel}"/>` : ""}
    ${(t.hinten || []).map(x => teile[x] || "").join("")}
    ${t.ohren ? ohren[t.ohren] : ""}
    ${fuesse}
    <ellipse cx="50" cy="62" rx="29" ry="27" fill="${f}" ${w}/>
    <ellipse cx="50" cy="72" rx="17" ry="13" fill="${b}"/>
    <ellipse cx="40" cy="46" rx="8" ry="4" fill="#fff" opacity=".55" transform="rotate(-20 40 46)"/>
    ${augen}
    <ellipse cx="33" cy="64" rx="5" ry="3" fill="#ff8fb8" opacity=".55"/><ellipse cx="67" cy="64" rx="5" ry="3" fill="#ff8fb8" opacity=".55"/>
    ${mund}
    ${(t.vorne || []).map(x => teile[x] || "").join("")}
  </svg>`;
}
function eiSvg(li) {
  const L = LANDSCHAFTEN[(li || 0) % LANDSCHAFTEN.length], [a, b, c] = L.farben;
  return `<svg viewBox="0 0 100 100" class="eiSvg" aria-hidden="true">
    <ellipse cx="50" cy="93" rx="26" ry="5" fill="rgba(59,35,64,.18)"/>
    <path d="M50 8c16 0 30 26 30 47 0 19-13 34-30 34S20 74 20 55C20 34 34 8 50 8z" fill="#fff8ea" stroke="#3b2340" stroke-width="3.5"/>
    <circle cx="38" cy="50" r="7" fill="${a}"/><circle cx="62" cy="66" r="8" fill="${b}"/><circle cx="58" cy="34" r="5" fill="${c}"/><circle cx="40" cy="74" r="4" fill="${c}"/>
    <ellipse cx="38" cy="30" rx="5" ry="9" transform="rotate(25 38 30)" fill="#fff" opacity=".8"/>
  </svg>`;
}

// ---------- Werte ----------
function begleiterStand() {
  S.begleiter = S.begleiter || {};
  const st = S.begleiter; st.tiere = st.tiere || {}; st.ohneEi = st.ohneEi || 0;
  return st;
}
function begleiterAnzahl() { return Object.keys(begleiterStand().tiere).filter(id => BEGLEITER.some(t => t.id === id)).length; }
function begleiterAktiv() { const st = begleiterStand(); return st.aktiv && st.tiere[st.aktiv] ? BEGLEITER.find(t => t.id === st.aktiv) : null; }
// Bonus des aktiven Begleiters dieser Art (sonst 0)
function begleiterBonus(art) { const t = begleiterAktiv(); return t && t.bonus[0] === art ? t.bonus[1] : 0; }
function begleiterSammelFaktor() { return 1 + begleiterAnzahl() * BEGLEITER_SAMMEL; }

const begleiter = (() => {
  let rest = 0, letzt = Date.now();

  // ---------- Ei und Schlüpfen ----------
  function eiGeben(li) {
    const st = begleiterStand();
    st.ei = { li, noch: EI_SCHLUEPFEN }; st.ohneEi = 0;
    S.stat.eier = (S.stat.eier || 0) + 1;
    ui.meldung(`${ICON("ei")}<span>${T(`<b>Ein Ei!</b> Es schlüpft nach ${EI_SCHLUEPFEN} Monstern.`, E`<b>An egg!</b> It hatches after ${EI_SCHLUEPFEN} monsters.`)}</span>`, "gut stickerMeldung");
    ton.frei(); zeigen();
  }
  // nach jedem besiegten Monster (aus besiegt() in spiel.js)
  function besiegt(m) {
    const st = begleiterStand(), alleDa = begleiterAnzahl() >= BEGLEITER.length;
    if (st.ei) {
      st.ei.noch--;
      if (st.ei.noch <= 0) schluepfen(); else zeigen();
      return;
    }
    if (!m.boss || alleDa) return;
    st.ohneEi++;
    const erstes = !begleiterAnzahl() && !S.stat.eier && m.ober;   // erstes Ei beim ersten Oberwächter sicher
    if (erstes || st.ohneEi >= EI_SPAETESTENS || Math.random() < (m.ober ? EI_CHANCE_OBER : EI_CHANCE_WACHE)) eiGeben(m.li);
  }
  function schluepfen() {
    const st = begleiterStand(), li = st.ei ? st.ei.li : 0;
    const fehlt = BEGLEITER.filter(t => !st.tiere[t.id]);
    st.ei = null;
    if (!fehlt.length) return zeigen();
    const t = fehlt.find(x => x.li === li % LANDSCHAFTEN.length) || fehlt[Math.floor(Math.random() * fehlt.length)];
    st.tiere[t.id] = Date.now();
    if (!st.aktiv) st.aktiv = t.id;
    S.stat.geschluepft = (S.stat.geschluepft || 0) + 1;
    speichern(); zeigen(); ton.frei(); ui.alles();
    if (!$("overlay")) {
      ui.fenster(`${ICON("ei")} ${T("Geschlüpft!", "Hatched!")}`,
        `<div class="schluepfBild">${begleiterSvg(t)}</div>
         <p class="schluepfText">${T(`Juhu! <b>${N(t)}</b> ist geschlüpft!`, E`Hooray! <b>${N(t)}</b> has hatched!`)}</p>
         <p class="schluepfBonus">${ICON("pfote")} ${T(t.textDe, t.textEn)} · ${T("haut mit der Pfote mit zu", "joins in with paw swipes")}</p>`,
        st.aktiv === t.id ? undefined : [[T("Später", "Later"), ui.fensterZu], [T("Mitnehmen!", "Take along!"), () => { waehlen(t.id); ui.fensterZu(); }, "haupt"]]);
    }
  }
  function waehlen(id) { const st = begleiterStand(); if (!st.tiere[id]) return; st.aktiv = id; speichern(); zeigen(); ui.alles(); }

  // ---------- Pfotenhieb: der aktive Begleiter haut mit zu ----------
  function takt() {
    const jetzt = Date.now(), dt = Math.min(1, (jetzt - letzt) / 1000); letzt = jetzt;
    const t = begleiterAktiv();
    if (!t || !M || M.tot || $("overlay")) { rest = 0; return; }
    rest += dt * (begleiterBonus("tempo") || 1);   // 1 Hieb pro Sekunde, Tupf: 2
    while (rest >= 1 && M && !M.tot) {
      rest--;
      const krit = Math.random() < kritChance();
      const d = klickSchaden() * (begleiterBonus("pfote") || 1) * (krit ? REGEL.kritMal : 1);
      const b = $("buehne").getBoundingClientRect(), r = $("monster").getBoundingClientRect();
      ui.trefferZahl(d, krit, r.left - b.left + r.width * (0.3 + Math.random() * 0.4), r.top - b.top + r.height * (0.35 + Math.random() * 0.3));
      schaden(d, "pfote");
      const k = $("begleiterTier"); if (k) { k.classList.remove("hieb"); void k.offsetWidth; k.classList.add("hieb"); }
    }
  }

  // ---------- Anzeige auf der Bühne ----------
  function zeigen() {
    const st = begleiterStand(), t = begleiterAktiv(), f = $("monsterFlaeche");
    let tier = $("begleiterTier"), nest = $("nest");
    if (t) {
      if (!tier) { tier = el("button", "", ""); tier.id = "begleiterTier"; f.appendChild(tier); tier.onpointerdown = e => e.stopPropagation(); tier.onclick = oeffnen; }
      if (tier.dataset.id !== t.id) { tier.dataset.id = t.id; tier.innerHTML = begleiterSvg(t); }
      tier.title = N(t) + " · " + T(t.textDe, t.textEn); tier.setAttribute("aria-label", N(t));
    } else if (tier) tier.remove();
    if (st.ei) {
      if (!nest) { nest = el("button", "", ""); nest.id = "nest"; f.appendChild(nest); nest.onpointerdown = e => e.stopPropagation(); nest.onclick = oeffnen; }
      if (nest.dataset.li !== String(st.ei.li)) { nest.dataset.li = st.ei.li; nest.innerHTML = eiSvg(st.ei.li) + `<span class="nestZahl"></span>`; }
      nest.querySelector(".nestZahl").textContent = st.ei.noch;
      nest.style.setProperty("--anteil", 1 - st.ei.noch / EI_SCHLUEPFEN);
      nest.classList.toggle("wackelt", st.ei.noch <= 10);
      nest.title = T(`Noch ${st.ei.noch} Monster bis zum Schlüpfen`, E`${st.ei.noch} more monsters until it hatches`);
      nest.setAttribute("aria-label", nest.title);
    } else if (nest) nest.remove();
    knopf();
  }
  function knopf() {
    const k = $("knopfBegleiter"), st = begleiterStand();
    k.classList.toggle("versteckt", !st.ei && !begleiterAnzahl());
  }

  // ---------- Fenster ----------
  function oeffnen() {
    const st = begleiterStand(), n = begleiterAnzahl();
    const nest = st.ei
      ? `<div class="nestBox"><div class="nestBild">${eiSvg(st.ei.li)}</div><div><b>${T("Ein Ei im Nest!", "An egg in the nest!")}</b><br>${T(`Noch <b>${st.ei.noch}</b> Monster, dann schlüpft es.`, E`<b>${st.ei.noch}</b> more monsters, then it hatches.`)}
          <div class="nestBalken"><span style="width:${(1 - st.ei.noch / EI_SCHLUEPFEN) * 100}%"></span></div></div></div>`
      : `<div class="nestBox leer"><div class="nestBild">${ICON("ei")}</div><div>${n >= BEGLEITER.length ? T("Du hast alle Begleiter gefunden!", "You found all companions!") : T("Kein Ei im Nest. Wächter lassen manchmal eins fallen.", "No egg in the nest. Guardians sometimes drop one.")}</div></div>`;
    const karten = BEGLEITER.map(t => {
      const hat = !!st.tiere[t.id], dabei = st.aktiv === t.id;
      return `<div class="begleiterKarte${hat ? "" : " unbekannt"}${dabei ? " dabei" : ""}">
        <div class="begleiterBild">${begleiterSvg(t)}</div>
        <b>${hat ? N(t) : "???"}</b>
        <small>${hat ? T(t.textDe, t.textEn) : T(`Zu Hause: ${N(LANDSCHAFTEN[t.li])}`, E`Home: ${N(LANDSCHAFTEN[t.li])}`)}</small>
        ${hat ? (dabei ? `<span class="dabeiMarke">${ICON("haken")} ${T("Dabei!", "With you!")}</span>` : `<button class="knopf klein" data-id="${t.id}">${T("Mitnehmen", "Take along")}</button>`) : ""}
      </div>`;
    }).join("");
    const f = ui.fenster(`${ICON("pfote")} ${T("Begleiter", "Companions")}`,
      `${nest}<p class="begleiterKopf"><b>${n} / ${BEGLEITER.length}</b> ${T("gefunden", "found")} · ${T("jeder Begleiter", "each companion")} <b>+${Math.round(BEGLEITER_SAMMEL * 100)}&nbsp;%</b> ${T("Schaden", "damage")} · ${T("der mitgenommene haut mit zu", "the one you take along swipes too")}</p>
       <div class="begleiterRaster">${karten}</div>`);
    f.classList.add("begleiterFenster");
    f.querySelectorAll("[data-id]").forEach(b => b.onclick = () => { waehlen(b.dataset.id); oeffnen(); });
    S.stat.begleiterOffen = (S.stat.begleiterOffen || 0) + 1;
  }
  function aufbauen() {
    const k = $("knopfBegleiter");
    k.innerHTML = ICON("pfote"); k.title = T("Begleiter", "Companions"); k.setAttribute("aria-label", T("Begleiter", "Companions"));
    k.onclick = oeffnen;
    begleiterStand(); zeigen();
    setInterval(takt, 100);
  }
  return { aufbauen, besiegt, zeigen, oeffnen, eiGeben, schluepfen, waehlen };
})();
