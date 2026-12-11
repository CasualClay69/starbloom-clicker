"use strict";
// =====================================================
//  STARBLOOM CLICKER – Tageszeiten
//
//  Worum geht es?
//    Über der Landschaft vergeht langsam ein Tag: erst Tag, dann ein rosa-oranger Abend,
//    eine Nacht mit Sternen, Mond und Glühwürmchen und danach ein heller Morgen.
//    Das ist nur zum Anschauen – es ändert nichts am Spiel.
//
//  Die Uhr läuft nach SPIELZEIT (S.stat.spielzeit), nicht nach der echten Uhrzeit:
//    Ein ganzer Tag dauert TAG_MINUTEN Minuten Spielzeit.
//
//  Höhle (Kristallhöhle) und Mondgarten sind schon dunkel – dort gibt es keine Tageszeiten.
// =====================================================
const TAG_MINUTEN = 20;

// Wie stark die Tageszeit in einer Landschaft wirkt (Standard 1)
const TAGESZEIT_STAERKE = { kristall: 0, stern: 0, koralle: 0.6 };

// Weicher Übergang von 0 (bei a) nach 1 (bei b)
function weich(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Die Tageszeit an Stelle p (0 bis 1 eines Tages):
//   nacht  – 0 (Tag) bis 1 (tiefe Nacht)
//   abend  – Abendrot / Morgenrot (0 bis 1)
//   sonne  – wie tief die Sonne steht (0 = oben, 1 = untergegangen)
function tageszeitBei(p) {
  const nacht = weich(0.56, 0.68, p) * (1 - weich(0.86, 0.96, p));
  const abend = weich(0.48, 0.58, p) * (1 - weich(0.6, 0.7, p)) + 0.7 * weich(0.85, 0.92, p) * (1 - weich(0.94, 1, p));
  const sonne = weich(0.5, 0.64, p) * (1 - weich(0.88, 0.99, p));
  return { nacht, abend, sonne };
}

const tageszeit = (() => {
  let ebene = null;

  // Die Ebene über dem Hintergrund (unter Monster, Texten und Knöpfen)
  function bauen() {
    ebene = el("div", "", "");
    ebene.id = "tageszeit";
    ebene.setAttribute("aria-hidden", "true");

    // Sterne (fest verteilt) und Glühwürmchen
    let sterne = "";
    for (let i = 0; i < 46; i++) {
      const x = (i * 211 + 37) % 1000, y = (i * 97 + 13) % 300, g = 0.8 + (i % 4) * 0.5;
      sterne += `<circle cx="${x}" cy="${y}" r="${g}" fill="#fff" class="${i % 3 ? "" : "tzBlinken"}" style="animation-delay:${(i % 7) * 0.4}s"/>`;
    }
    let gluehen = "";
    for (let i = 0; i < 9; i++) {
      gluehen += `<i style="left:${8 + i * 10.5}%;top:${58 + (i * 37) % 30}%;animation-delay:-${(i * 1.3).toFixed(1)}s"></i>`;
    }
    ebene.innerHTML = `<div class="tzAbend"></div><div class="tzNacht"></div>
      <svg class="tzSterne" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMin slice">${sterne}</svg>
      <svg class="tzMond" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#fff6d6" opacity=".25"/><circle cx="32" cy="32" r="20" fill="#fff6d6"/><circle cx="25" cy="27" r="4" fill="#f0e2b8"/><circle cx="38" cy="38" r="3" fill="#f0e2b8"/><circle cx="37" cy="24" r="2" fill="#f0e2b8"/></svg>
      <div class="tzGluehen">${gluehen}</div>`;
    $("hintergrund").after(ebene);
  }

  function auffrischen() {
    if (!S || !ebene) return;
    const p = ((S.stat.spielzeit || 0) / (TAG_MINUTEN * 60)) % 1;
    const deko = LANDSCHAFTEN[landschaftVon(S.zone) % LANDSCHAFTEN.length].deko;
    const staerke = TAGESZEIT_STAERKE[deko] ?? 1;
    const { nacht, abend, sonne } = tageszeitBei(p);

    ebene.querySelector(".tzNacht").style.opacity = (nacht * staerke).toFixed(3);
    ebene.querySelector(".tzAbend").style.opacity = (abend * staerke).toFixed(3);
    ebene.querySelector(".tzSterne").style.opacity = (nacht * staerke).toFixed(3);
    ebene.querySelector(".tzGluehen").style.opacity = (nacht * staerke).toFixed(3);
    const mond = ebene.querySelector(".tzMond");
    mond.style.opacity = (nacht * staerke).toFixed(3);
    mond.style.transform = `translateY(${((1 - nacht) * 40).toFixed(1)}px)`;

    // Die Sonne der Landschaft geht unter und wieder auf
    const sonnen = $("hintergrund").querySelectorAll(".sonne");
    sonnen.forEach(s => {
      s.style.transform = `translateY(${(sonne * staerke * 300).toFixed(1)}px)`;
      s.style.opacity = (1 - sonne * staerke * 0.6).toFixed(3);
    });
    ebene.dataset.zeit = nacht > 0.5 ? "nacht" : abend > 0.3 ? "abend" : "tag";   // für Tests
  }

  function aufbauen() {
    bauen();
    auffrischen();
    setInterval(auffrischen, 1000);
  }

  return { aufbauen, auffrischen };
})();
