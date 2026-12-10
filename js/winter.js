"use strict";
// =====================================================
//  STARBLOOM CLICKER – Winterfest (Bonus im Dezember und Januar)
//
//  Worum geht es?
//    Im Dezember und Januar schneit es auf der Bühne. Manchmal kommt statt eines
//    normalen Monsters ein Schneemännchen. Wer es besiegt, bekommt ein Geschenk.
//    Bei 24 Geschenken bekommt Pippa ihr Winter-Outfit (Bommelmütze und Schal).
//
//  Wichtig: Das Winterfest ist ein BONUS. Es zählt nicht zu den 100 Stickern und
//  nicht zum "Weg zu 100 %" – wer im Sommer spielt, verpasst also nichts Wichtiges.
//
//  Im Spielstand:  S.winter = { geschenke: 7 }
//  Zum Testen (Dev-Menü): S.winterTest = true / false erzwingt das Fest an oder aus.
// =====================================================

const WINTER_CHANCE = 1 / 12;     // wie oft statt eines normalen Monsters ein Schneemännchen kommt
const WINTER_ZIEL = 24;           // so viele Geschenke braucht Pippas Winter-Outfit
const SCHNEEFLOCKEN = 28;         // wie viele Flocken gleichzeitig fallen


// -----------------------------------------------------
//  1. Kleine Hilfen (auch für spiel.js, kleider.js, ui.js)
// -----------------------------------------------------

// Ist gerade Winterfest? (Dezember oder Januar – oder im Dev-Menü erzwungen)
function winterfestAktiv() {
  if (typeof S !== "undefined" && S && typeof S.winterTest === "boolean") return S.winterTest;
  const monat = new Date().getMonth();   // 0 = Januar, 11 = Dezember
  return monat === 11 || monat === 0;
}

// Wie viele Geschenke man schon hat
function winterGeschenke() {
  return (S.winter && S.winter.geschenke) || 0;
}

// Soll das nächste Monster ein Schneemännchen sein? (nie bei Wächtern)
function winterMonsterWuerfeln(istWaechter) {
  return !istWaechter && winterfestAktiv() && Math.random() < WINTER_CHANCE;
}


// -----------------------------------------------------
//  2. Das Schneemännchen (Zeichnung)
//     Gleiche Zeichenfläche wie die Monster in grafik.js (viewBox -30 -40 260 260).
//     startwert – sorgt für Abwechslung bei Schal-Farbe und Hut
// -----------------------------------------------------
function schneemannSvg(startwert) {
  const r = zufall(startwert * 7 + 3);
  const id = "w" + (++grafikNr);
  const st = `stroke="${TINTE}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

  const SCHALFARBEN = ["#ff5d6e", "#5aa8ff", "#7ad65a", "#b98aff", "#ffb02e"];
  const schal = SCHALFARBEN[Math.floor(r() * SCHALFARBEN.length)];
  const mitZylinder = r() < 0.5;   // Zylinder oder Bommelmütze

  const defs = `<radialGradient id="${id}s" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d6e6ff"/></radialGradient>`;

  // Stock-Arme hinter dem Körper
  const arme = `<path d="M52,120 L8,92 M22,101 L10,82 M148,120 L192,92 M178,101 L190,82" stroke="#8a5a3c" stroke-width="7" stroke-linecap="round" fill="none"/>`;

  // Bauch und Kopf
  const koerper = `<circle cx="100" cy="150" r="56" fill="url(#${id}s)" ${st}/>
    <circle cx="100" cy="135" r="5" fill="${TINTE}"/><circle cx="100" cy="158" r="5" fill="${TINTE}"/><circle cx="100" cy="181" r="5" fill="${TINTE}"/>
    <circle cx="100" cy="72" r="42" fill="url(#${id}s)" ${st}/>`;

  // Schal um den Hals, ein Ende hängt herunter
  const schalBild = `<path d="M62,100 Q100,118 138,100 L136,112 Q100,130 64,112Z" fill="${schal}" ${st}/>
    <path d="M118,112 L126,146 L110,148 L106,116Z" fill="${schal}" ${st}/>
    <path d="M110,140 l2,8 M118,139 l2,8" stroke="${TINTE}" stroke-width="3"/>`;

  // Gesicht: große Kulleraugen, Karottennase, Lächeln, rote Bäckchen
  const gesicht = `<ellipse cx="84" cy="66" rx="9" ry="11" fill="${TINTE}"/><ellipse cx="116" cy="66" rx="9" ry="11" fill="${TINTE}"/>
    <circle cx="87" cy="62" r="3.5" fill="#fff"/><circle cx="119" cy="62" r="3.5" fill="#fff"/>
    <path d="M100,76 L132,84 L100,86Z" fill="#ff8a2e" ${st} stroke-width="3"/>
    <path d="M86,94 Q100,102 114,94" stroke="${TINTE}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="72" cy="84" rx="8" ry="5" fill="#ff9fbf" opacity=".7"/><ellipse cx="128" cy="84" rx="8" ry="5" fill="#ff9fbf" opacity=".7"/>`;

  // Hut
  const hut = mitZylinder
    ? `<rect x="66" y="30" width="68" height="10" rx="4" fill="#3d3f52" ${st}/><rect x="76" y="-4" width="48" height="38" rx="4" fill="#3d3f52" ${st}/>
       <rect x="76" y="20" width="48" height="8" fill="${schal}"/>`
    : `<path d="M62,46 C62,12 138,12 138,46Z" fill="${schal}" ${st}/><rect x="58" y="40" width="84" height="14" rx="7" fill="#fff" ${st}/>
       <circle cx="100" cy="10" r="11" fill="#fff" ${st}/>`;

  return `<svg viewBox="-30 -40 260 260" class="monsterBild"><defs>${defs}</defs>${arme}${koerper}${schalBild}${gesicht}${hut}</svg>`;
}

// Ein kleines Geschenk (für den Zähler auf der Bühne)
function geschenkSvg() {
  const st = `stroke="${TINTE}" stroke-width="3" stroke-linejoin="round"`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <rect x="8" y="26" width="48" height="32" rx="4" fill="#ff5d8f" ${st}/>
    <rect x="5" y="17" width="54" height="12" rx="4" fill="#ff7aa6" ${st}/>
    <rect x="28" y="17" width="8" height="41" fill="#ffe14d" ${st}/>
    <path d="M32,17 C22,2 8,10 18,17Z M32,17 C42,2 56,10 46,17Z" fill="#ffe14d" ${st}/>
  </svg>`;
}


// -----------------------------------------------------
//  3. Das Winterfest selbst
// -----------------------------------------------------
const winterfest = (() => {
  let warAktiv = null;   // damit Schnee nur beim Wechsel neu gebaut wird

  function stand() {
    S.winter = S.winter || { geschenke: 0 };
    return S.winter;
  }

  // ----- Schnee auf der Bühne -----
  function schneeBauen() {
    const buehne = $("buehne");
    let fall = $("schneeFall");
    if (!fall) {
      fall = el("div", "", "");
      fall.id = "schneeFall";
      fall.setAttribute("aria-hidden", "true");
      // Jede Flocke bekommt eigene Größe, Position, Geschwindigkeit und Startzeit
      for (let i = 0; i < SCHNEEFLOCKEN; i++) {
        const flocke = el("i", "", "");
        const groesse = 4 + Math.random() * 7;
        flocke.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;width:${groesse.toFixed(1)}px;height:${groesse.toFixed(1)}px;` +
          `animation-duration:${(6 + Math.random() * 7).toFixed(1)}s;animation-delay:-${(Math.random() * 12).toFixed(1)}s;opacity:${(0.55 + Math.random() * 0.45).toFixed(2)}`;
        fall.appendChild(flocke);
      }
      buehne.insertBefore(fall, $("teilchen"));
    }
    if (!$("schneeBoden")) {
      const boden = el("div", "", `<svg viewBox="0 0 400 40" preserveAspectRatio="none"><path d="M0,40 L0,18 Q30,4 60,16 T120,14 T190,16 T260,12 T330,17 T400,13 L400,40Z" fill="#fbfdff"/><path d="M0,18 Q30,4 60,16 T120,14 T190,16 T260,12 T330,17 T400,13" fill="none" stroke="#d6e6ff" stroke-width="3"/></svg>`);
      boden.id = "schneeBoden";
      boden.setAttribute("aria-hidden", "true");
      buehne.insertBefore(boden, $("teilchen"));
    }
  }

  function schneeWeg() {
    for (const id of ["schneeFall", "schneeBoden"]) if ($(id)) $(id).remove();
  }

  // ----- Geschenk-Zähler oben rechts auf der Bühne -----
  function zaehlerZeigen() {
    let knopf = $("winterZaehler");
    if (!knopf) {
      knopf = el("button", "", "");
      knopf.id = "winterZaehler";
      knopf.onpointerdown = e => e.stopPropagation();   // kein Treffer aufs Monster dahinter
      knopf.onclick = oeffnen;
      $("buehne").appendChild(knopf);
    }
    const anzahl = winterGeschenke();
    const fertig = anzahl >= WINTER_ZIEL;
    knopf.classList.toggle("fertig", fertig);
    knopf.title = T("Winterfest", "Winter Festival");
    knopf.innerHTML = geschenkSvg() + `<b>${fertig ? ICON("haken") : zahl(anzahl) + "/" + WINTER_ZIEL}</b>`;
  }

  // ----- Fenster mit Erklärung -----
  function oeffnen() {
    const anzahl = winterGeschenke();
    const prozent = Math.min(100, anzahl / WINTER_ZIEL * 100).toFixed(1);
    const fertig = anzahl >= WINTER_ZIEL;
    const titel = T("Winterfest", "Winter Festival");
    const text = T(
      `<p>Im Dezember und Januar schneit es in Starbloom! Ab und zu kommt ein <b>Schneemännchen</b>. Besiege es und du bekommst ein Geschenk.</p>`,
      `<p>In December and January it snows in Starbloom! Now and then a <b>Little Snowman</b> shows up. Defeat it and you get a present.</p>`);
    const ziel = fertig
      ? T(`<p><b>Geschafft!</b> Pippa hat ihr Winter-Outfit. Du findest es in ihrem Kleiderschrank.</p>`,
          `<p><b>Done!</b> Pippa got her winter outfit. You'll find it in her wardrobe.</p>`)
      : T(`<p>Bei <b>${WINTER_ZIEL} Geschenken</b> bekommt Pippa ihr Winter-Outfit.</p>`,
          E`<p>With <b>${WINTER_ZIEL} presents</b> Pippa gets her winter outfit.</p>`);
    const balken = `<div class="winterBalken"><i style="width:${prozent}%"></i><span>${zahl(anzahl)} / ${WINTER_ZIEL}</span></div>`;
    const bonus = `<p class="winterBonus">${T("Das Winterfest ist ein Extra und zählt nicht zu den 100 %.", "The Winter Festival is a bonus and doesn't count towards 100%.")}</p>`;
    const fenster = ui.fenster(`${geschenkSvg()} ${titel}`, `<div class="winterBild">${schneemannSvg(7)}${heldSvg(HELDEN[0], false, "winter")}</div>${text}${ziel}${balken}${bonus}`);
    fenster.classList.add("winterFenster");
  }

  // ----- Ein Schneemännchen wurde besiegt -----
  function besiegt() {
    const s = stand();
    s.geschenke = (s.geschenke || 0) + 1;
    ui.meldung(geschenkSvg() + T(" +1 Geschenk!", " +1 present!"), "gut");
    zaehlerZeigen();
  }

  // ----- Jede Sekunde: Fest an- oder ausschalten (z. B. am 1. Dezember um Mitternacht) -----
  function takt() {
    const aktiv = winterfestAktiv();
    if (aktiv === warAktiv) return;
    warAktiv = aktiv;
    if (aktiv) {
      schneeBauen();
      zaehlerZeigen();
    } else {
      schneeWeg();
      if ($("winterZaehler")) $("winterZaehler").remove();
    }
  }

  function aufbauen() {
    stand();
    takt();
    setInterval(takt, 1000);
  }

  return { aufbauen, besiegt, oeffnen, takt, zaehlerZeigen };
})();
