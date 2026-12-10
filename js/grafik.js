"use strict";
// =====================================================
//  STARBLOOM CLICKER – Cartoon-Grafik
//
//  Alles im Spiel ist selbst gezeichnet – als SVG (Vektorgrafik), es gibt keine Bilddateien.
//  Jede Funktion hier gibt ein Stück SVG-Text zurück, der dann in die Seite gesetzt wird.
//
//  Inhalt:
//    1. Hilfen: Farben mischen, weiche Kurven, Sterne
//    2. Monster      – monsterSvg(startwert, landschaft, art)
//                      Körper mit Licht und Schatten, Muster, Glanzaugen, Merkmale je Landschaft.
//                      Der Startwert sorgt dafür, dass dieselbe Monsterart immer gleich aussieht.
//    3. Nimmerbunt   – der Endgegner (eine grummelige Gewitterwolke)
//    4. Helden       – heldSvg(held): Brustbilder mit Frisur, Kleidung und Hut/Zubehör
//    5. Landschaften – landschaftSvg(nr): Himmel, Ferne, Mitte, Vordergrund in Schichten
//
//  SVG-Kurzwissen: Ein Bild ist 100 × 100 groß (Monster/Helden) bzw. 1000 × 600 (Landschaft).
//    <path d="M x,y L x,y C ...">  – eine Linie/Fläche: M = hinspringen, L = gerade Linie, C = Kurve, Z = schließen
//    <circle cx cy r>, <ellipse cx cy rx ry>, <rect x y width height> – Grundformen
//    fill = Füllfarbe, stroke = Umrissfarbe
// =====================================================


// =====================================================
//  1. Hilfen
// =====================================================

// Zwei Farben mischen: farbeMisch("#ff0000", "#ffffff", 0.5) → Rosa (halb Rot, halb Weiß)
function farbeMisch(hex, ziel, anteil) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(ziel.slice(1), 16);
  const k = i => Math.round(((a >> i) & 255) * (1 - anteil) + ((b >> i) & 255) * anteil);
  return "#" + ((k(16) << 16) | (k(8) << 8) | k(0)).toString(16).padStart(6, "0");
}
const TINTE = "#3b2340";   // die dunkle Umrissfarbe ("Tinte") für alles
// Eine Farbe dunkler oder heller machen (x = wie stark, 0 bis 1)
const dunkler = (h, x = 0.45) => farbeMisch(h, "#2a1838", x);
const heller = (h, x = 0.45) => farbeMisch(h, "#ffffff", x);
// Zähler für eindeutige Namen (Farbverläufe in einem Bild brauchen eine id, die es nur einmal gibt)
let grafikNr = 0;

// Eine geschlossene, weiche Kurve durch eine Liste von Punkten [[x, y], ...].
// (Rechenweg: Catmull-Rom-Kurve, umgerechnet in Bézier-Kurven, die SVG versteht)
function weichePfad(p) {
  const n = p.length; let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}
// Ein fünfzackiger Stern mit Mitte x, y und Radius r (innen = wie tief die Zacken sind)
const stern5 = (x, y, r, innen = 0.45) => {
  let d = "";
  for (let i = 0; i < 10; i++) { const w = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * innen : r; d += (i ? "L" : "M") + (x + Math.cos(w) * rr).toFixed(1) + "," + (y + Math.sin(w) * rr).toFixed(1); }
  return d + "Z";
};

// =====================================================
//  2. Monster
// =====================================================
// Ein Sechseck (für Waben-Muster)
const sechseck = (x, y, g) => `M${x},${y - g} L${x + g * 0.87},${y - g / 2} L${x + g * 0.87},${y + g / 2} L${x},${y + g} L${x - g * 0.87},${y + g / 2} L${x - g * 0.87},${y - g / 2}Z`;
// Mögliche Augenfarben der Monster
const AUGENFARBEN = ["#5aa9ff", "#6fd16a", "#b07aff", "#ff8a3d", "#ff5d8f", "#2fc4b2"];
// seed       – Startwert für den Zufall (gleicher Wert = gleiches Monster)
// landschaft – Nummer der Landschaft (bestimmt Farben und Merkmale, z. B. Pilzhut im Pilzwald)
// art        – "normal", "wache" (Wächter), "boss" (Oberwächter) oder "schatz" (Schatzwichtel)
function monsterSvg(seed, landschaft, art) {
  if (art === "boss" && LANDSCHAFTEN[landschaft % LANDSCHAFTEN.length].finale) return nimmerbuntSvg(false);
  const r = zufall(seed * 7919 + 17), id = "m" + (++grafikNr);
  const li = landschaft % LANDSCHAFTEN.length, L = LANDSCHAFTEN[li];
  let farbe = L.farben[Math.floor(r() * L.farben.length)];
  if (art === "schatz") farbe = "#ffcf3a";
  const kontur = dunkler(farbe, 0.62), licht = heller(farbe, 0.55), schatten = dunkler(farbe, 0.22);
  const strich = `stroke="${kontur}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  const strichD = `stroke="${kontur}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

  // Körperform
  const form = Math.floor(r() * 4);   // 0 rund, 1 Birne, 2 breit, 3 Tropfen
  const breit = [1, 0.92, 1.12, 0.9][form] * (0.92 + r() * 0.12), hoch = [1, 1.08, 0.86, 1.12][form] * (0.92 + r() * 0.12);
  const cx = 100, cy = 120, rx = 62 * breit, ry = 58 * hoch;
  const punkte = [];
  for (let i = 0; i < 12; i++) {
    const w = (i / 12) * Math.PI * 2 - Math.PI / 2, s = Math.sin(w);
    let rr = 1 + (r() - 0.5) * 0.1;
    if (form === 1) rr *= 1 + s * 0.12;          // Birne: unten breiter
    if (form === 3) rr *= 1 - Math.max(0, -s) * 0.18 * (Math.abs(Math.cos(w)) > 0.2 ? 1 : 0);
    const unten = s > 0.45 ? 0.93 : 1;
    punkte.push([cx + Math.cos(w) * rx * rr, cy + Math.sin(w) * ry * rr * unten]);
  }
  if (form === 3) punkte[0] = [cx, cy - ry * 1.22];   // Tropfenspitze
  const koerper = weichePfad(punkte);
  const oben = cy - ry * (form === 3 ? 1.1 : 1), unten = cy + ry * 0.93;

  let defs = `<radialGradient id="${id}k" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${licht}"/><stop offset=".45" stop-color="${farbe}"/><stop offset="1" stop-color="${schatten}"/></radialGradient>
    <radialGradient id="${id}w" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e8e2f2"/></radialGradient>
    <radialGradient id="${id}b" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff6f9f" stop-opacity=".75"/><stop offset="1" stop-color="#ff6f9f" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="${id}c"><path d="${koerper}"/></clipPath>`;
  let hinten = "", s = "", vorne = "";

  // Aura für Wächter und Schatz
  if (art === "wache") { defs += `<radialGradient id="${id}a"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".7"/><stop offset="1" stop-color="#dfe8ff" stop-opacity="0"/></radialGradient>`; hinten += `<circle cx="${cx}" cy="${cy - 6}" r="105" fill="url(#${id}a)" class="aura"/>`; }
  if (art === "boss") { defs += `<radialGradient id="${id}a"><stop offset="0" stop-color="#ffe680" stop-opacity=".75"/><stop offset=".6" stop-color="#ff9fcf" stop-opacity=".25"/><stop offset="1" stop-color="#ff9fcf" stop-opacity="0"/></radialGradient>`; hinten += `<circle cx="${cx}" cy="${cy - 6}" r="118" fill="url(#${id}a)" class="aura"/>`; }
  if (art === "schatz") { defs += `<radialGradient id="${id}a"><stop offset="0" stop-color="#fff6b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff6b0" stop-opacity="0"/></radialGradient>`; hinten += `<circle cx="${cx}" cy="${cy}" r="110" fill="url(#${id}a)" class="aura"/>`; }

  // Oberwächter: Königsumhang hinter dem Körper (von den Schultern bis knapp über den Boden) mit Goldkante
  if (art === "boss") {
    const um = `M${cx - rx * 0.55},${cy - ry * 0.7} C${cx - rx * 1.1},${cy - ry * 0.2} ${cx - rx * 1.4},${cy + ry * 0.5} ${cx - rx * 1.32},${unten - 2} Q${cx},${unten + 12} ${cx + rx * 1.32},${unten - 2} C${cx + rx * 1.4},${cy + ry * 0.5} ${cx + rx * 1.1},${cy - ry * 0.2} ${cx + rx * 0.55},${cy - ry * 0.7}Z`;
    hinten += `<path d="${um}" fill="#a8327a" stroke="#ffd23d" stroke-width="10" stroke-linejoin="round"/><path d="${um}" fill="none" ${strichD}/>
      <path d="M${cx - rx * 1.12},${cy - ry * 0.05} C${cx - rx * 1.3},${cy + ry * 0.4} ${cx - rx * 1.28},${unten - 14} ${cx - rx * 1.18},${unten - 6}" fill="none" stroke="#d65aa0" stroke-width="5" stroke-linecap="round"/>`;
  }
  // ---- Merkmale hinter dem Körper ----
  const merk = Math.floor(r() * 5);   // allgemeines Merkmal
  const horn = heller("#fff1cf", 0.1);
  if (merk === 0) {
    for (const sx of [-1, 1]) hinten += `<path d="M${cx + sx * 30},${oben + 26} C${cx + sx * 52},${oben - 2} ${cx + sx * 50},${oben - 30} ${cx + sx * 36},${oben - 34} C${cx + sx * 38},${oben - 12} ${cx + sx * 26},${oben + 2} ${cx + sx * 14},${oben + 14}Z" fill="${horn}" ${strichD}/><path d="M${cx + sx * 40},${oben - 18} q${sx * 4},8 ${-sx * 2},16" fill="none" stroke="${dunkler(horn, 0.2)}" stroke-width="3"/>`;
  } else if (merk === 1) {
    for (const sx of [-1, 1]) hinten += `<path d="M${cx + sx * 14},${oben + 12} Q${cx + sx * 22},${oben - 22} ${cx + sx * 38},${oben - 30}" fill="none" ${strichD}/><circle cx="${cx + sx * 40}" cy="${oben - 32}" r="9" fill="${heller(farbe, 0.3)}" ${strichD}/><circle cx="${cx + sx * 37}" cy="${oben - 35}" r="3" fill="#fff" opacity=".9"/>`;
  } else if (merk === 2) {
    for (const sx of [-1, 1]) hinten += `<path d="M${cx + sx * 50},${oben + 40} C${cx + sx * 66},${oben + 6} ${cx + sx * 60},${oben - 18} ${cx + sx * 48},${oben - 22} C${cx + sx * 38},${oben - 8} ${cx + sx * 28},${oben + 6} ${cx + sx * 20},${oben + 16}Z" fill="${farbe}" ${strichD}/><path d="M${cx + sx * 48},${oben - 10} C${cx + sx * 50},${oben + 6} ${cx + sx * 44},${oben + 20} ${cx + sx * 34},${oben + 22}" fill="none" stroke="#ff9fbf" stroke-width="6" stroke-linecap="round"/>`;
  } else if (merk === 3) {
    hinten += `<path d="M${cx + rx * 0.7},${cy + ry * 0.55} C${cx + rx * 1.35},${cy + ry * 0.7} ${cx + rx * 1.45},${cy + ry * 0.05} ${cx + rx * 1.18},${cy - ry * 0.12}" fill="none" stroke="${kontur}" stroke-width="14" stroke-linecap="round"/><path d="M${cx + rx * 0.7},${cy + ry * 0.55} C${cx + rx * 1.35},${cy + ry * 0.7} ${cx + rx * 1.45},${cy + ry * 0.05} ${cx + rx * 1.18},${cy - ry * 0.12}" fill="none" stroke="${farbe}" stroke-width="7" stroke-linecap="round"/><circle cx="${cx + rx * 1.18}" cy="${cy - ry * 0.14}" r="8" fill="${heller(farbe, 0.25)}" ${strichD}/>`;
  }

  // ---- Merkmale je Landschaft (hinten) ----
  const deko = L.deko;
  if (deko === "turm" || (deko === "stern" && r() < 0.5)) {   // Flügel
    const fl = deko === "turm" ? "#ffffff" : "#d9d2ff";
    for (const sx of [-1, 1]) hinten += `<path d="M${cx + sx * rx * 0.7},${cy - 8} C${cx + sx * (rx + 40)},${cy - 60} ${cx + sx * (rx + 62)},${cy - 20} ${cx + sx * (rx + 50)},${cy + 4} C${cx + sx * (rx + 40)},${cy - 2} ${cx + sx * (rx + 36)},${cy + 12} ${cx + sx * (rx + 26)},${cy + 14} C${cx + sx * (rx + 16)},${cy + 6} ${cx + sx * (rx + 8)},${cy + 18} ${cx + sx * rx * 0.75},${cy + 14}Z" fill="${fl}" ${strichD} class="fluegel ${sx < 0 ? "l" : "r"}"/>`;
  }
  if (deko === "kristall") {
    const kr = ["#9ff0ff", "#d7a8ff", "#a8ffd8"][Math.floor(r() * 3)];
    [[-34, 24, -18], [-10, 34, -4], [16, 28, 10], [36, 20, 24]].forEach(([dx, h, rot]) => {
      const x = cx + dx, y = oben + 18 + Math.abs(dx) * 0.25;
      hinten += `<g transform="rotate(${rot} ${x} ${y})"><path d="M${x - 9},${y} L${x - 6},${y - h} L${x},${y - h - 10} L${x + 6},${y - h} L${x + 9},${y}Z" fill="${kr}" ${strichD}/><path d="M${x},${y - h - 10} L${x},${y} L${x + 9},${y} L${x + 6},${y - h}Z" fill="${dunkler(kr, 0.18)}"/><path d="M${x - 3},${y - h + 2} L${x - 3},${y - 6}" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".85"/></g>`;
    });
  }
  if (deko === "lava") {   // Flammenhaar
    hinten += `<g class="flamme"><path d="M${cx - 40},${oben + 24} C${cx - 52},${oben - 6} ${cx - 30},${oben - 18} ${cx - 26},${oben - 40} C${cx - 14},${oben - 20} ${cx - 10},${oben - 30} ${cx - 2},${oben - 56} C${cx + 10},${oben - 30} ${cx + 18},${oben - 26} ${cx + 28},${oben - 42} C${cx + 34},${oben - 14} ${cx + 52},${oben - 4} ${cx + 40},${oben + 24}Z" fill="#ff8a2a" ${strichD}/>
      <path d="M${cx - 24},${oben + 22} C${cx - 28},${oben} ${cx - 12},${oben - 6} ${cx - 4},${oben - 28} C${cx + 6},${oben - 6} ${cx + 22},${oben - 2} ${cx + 22},${oben + 22}Z" fill="#ffd23d"/></g>`;
  }

  if (deko === "wabe") for (const sx of [-1, 1]) hinten += `<ellipse cx="${cx + sx * (rx * 0.55)}" cy="${oben + 6}" rx="22" ry="30" fill="#ffffff" fill-opacity=".75" ${strichD} transform="rotate(${sx * 35} ${cx + sx * (rx * 0.55)} ${oben + 6})" class="fluegel ${sx < 0 ? "l" : "r"}"/>`;
  if (deko === "klotz") hinten += `<g transform="translate(${cx + rx * 0.62} ${cy - ry * 0.55}) rotate(-30)"><rect x="-4" y="-30" width="8" height="30" fill="#c9cdd8" ${strichD}/><path d="M0,-30 C-22,-50 -24,-24 0,-34 C24,-24 22,-50 0,-30Z" fill="#ffd23d" ${strichD}/></g>`;
  if (deko === "koralle") for (const sx of [-1, 1]) hinten += `<path d="M${cx + sx * rx * 0.85},${cy - 10} C${cx + sx * (rx + 38)},${cy - 30} ${cx + sx * (rx + 44)},${cy + 14} ${cx + sx * (rx + 30)},${cy + 26} C${cx + sx * (rx + 20)},${cy + 16} ${cx + sx * rx},${cy + 18} ${cx + sx * rx * 0.85},${cy + 14}Z" fill="${heller(farbe, 0.3)}" ${strichD}/>`;
  if (deko === "regenbogen") ["#ff8fa3", "#ffe27a", "#8fc4ff"].forEach((c, i) => { hinten += `<path d="M${cx - rx * (0.95 - i * 0.12)},${cy - ry * 0.2} A${rx * (0.95 - i * 0.12)},${ry * (1.25 - i * 0.12)} 0 0 1 ${cx + rx * (0.95 - i * 0.12)},${cy - ry * 0.2}" fill="none" stroke="${kontur}" stroke-width="15"/><path d="M${cx - rx * (0.95 - i * 0.12)},${cy - ry * 0.2} A${rx * (0.95 - i * 0.12)},${ry * (1.25 - i * 0.12)} 0 0 1 ${cx + rx * (0.95 - i * 0.12)},${cy - ry * 0.2}" fill="none" stroke="${c}" stroke-width="10"/>`; });

  // ---- Füße und Arme ----
  const fussFarbe = dunkler(farbe, 0.12);
  for (const sx of [-1, 1]) {
    s += `<g><ellipse cx="${cx + sx * 27}" cy="${unten + 2}" rx="19" ry="12" fill="${fussFarbe}" ${strichD}/>
      <path d="M${cx + sx * 27 - 8},${unten + 6} v5 M${cx + sx * 27},${unten + 7} v5 M${cx + sx * 27 + 8},${unten + 6} v5" stroke="${kontur}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/></g>`;
  }
  const armeHoch = r() < 0.4;
  for (const sx of [-1, 1]) {
    const ax = cx + sx * (rx + 2), ay = cy + (armeHoch ? -14 : 12), rot = armeHoch ? sx * -35 : sx * 28;
    s += `<g class="arm ${sx < 0 ? "l" : "r"}"><ellipse cx="${ax}" cy="${ay}" rx="12" ry="19" fill="${farbe}" ${strichD} transform="rotate(${rot} ${ax} ${ay})"/><ellipse cx="${ax - sx * 3}" cy="${ay - 6}" rx="4" ry="7" fill="${licht}" opacity=".7" transform="rotate(${rot} ${ax} ${ay})"/></g>`;
  }

  // ---- Körper mit Licht, Muster, Schatten ----
  s += `<path d="${koerper}" fill="url(#${id}k)" ${strich}/>`;
  let innen = "";
  const muster = deko === "lolli" ? 4 : Math.floor(r() * 5);
  if (muster === 0) innen += `<ellipse cx="${cx}" cy="${cy + ry * 0.45}" rx="${rx * 0.62}" ry="${ry * 0.5}" fill="${heller(farbe, 0.6)}" opacity=".85"/>`;
  else if (muster === 1) for (let i = 0; i < 6; i++) innen += `<circle cx="${(cx + (r() - 0.5) * rx * 1.7).toFixed(0)}" cy="${(cy + (r() - 0.35) * ry * 1.5).toFixed(0)}" r="${(4 + r() * 8).toFixed(1)}" fill="${dunkler(farbe, 0.14)}" opacity=".75"/>`;
  else if (muster === 2) for (let i = 0; i < 3; i++) { const y = cy - ry * 0.75 + i * 18; innen += `<path d="M${cx - rx * 1.1},${y + 10} Q${cx},${y - 8} ${cx + rx * 1.1},${y + 10}" fill="none" stroke="${dunkler(farbe, 0.12)}" stroke-width="7" opacity=".7"/>`; }
  else if (muster === 3) { innen += `<ellipse cx="${cx}" cy="${cy + ry * 0.5}" rx="${rx * 0.5}" ry="${ry * 0.42}" fill="${heller(farbe, 0.55)}"/>`; for (let i = 0; i < 3; i++) innen += `<path d="M${cx - rx * 0.35},${cy + ry * (0.3 + i * 0.17)} Q${cx},${cy + ry * (0.38 + i * 0.17)} ${cx + rx * 0.35},${cy + ry * (0.3 + i * 0.17)}" fill="none" stroke="${heller(farbe, 0.2)}" stroke-width="3"/>`; }
  else if (muster === 4) { const bunt = ["#ff5d8f", "#5aa9ff", "#ffd23d", "#6fd16a", "#fff"]; for (let i = 0; i < 16; i++) { const x = cx + (r() - 0.5) * rx * 1.8, y = cy + (r() - 0.5) * ry * 1.7, w = r() * 180; innen += `<rect x="${(x - 5).toFixed(0)}" y="${(y - 1.6).toFixed(0)}" width="10" height="3.2" rx="1.6" fill="${bunt[i % bunt.length]}" transform="rotate(${w.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; } }
  if (deko === "lava") for (let i = 0; i < 3; i++) { const x = cx + (r() - 0.5) * rx * 1.2, y = cy + (r() - 0.2) * ry; innen += `<path d="M${x.toFixed(0)},${y.toFixed(0)} l6,-8 l2,7 l7,-5" fill="none" stroke="#ffb347" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="gluehen"/>`; }
  if (deko === "wabe") for (let i = 0; i < 2; i++) innen += `<path d="M${cx - rx * 1.2},${cy + ry * (0.05 + i * 0.42)} Q${cx},${cy + ry * (0.18 + i * 0.42)} ${cx + rx * 1.2},${cy + ry * (0.05 + i * 0.42)}" fill="none" stroke="#6e4520" stroke-width="13" opacity=".75"/>`;
  if (deko === "tanne") innen += `<path d="M${cx - rx * 1.2},${oben + 26} Q${cx - rx * 0.6},${oben + 38} ${cx - rx * 0.3},${oben + 26} Q${cx},${oben + 40} ${cx + rx * 0.3},${oben + 26} Q${cx + rx * 0.6},${oben + 38} ${cx + rx * 1.2},${oben + 26} L${cx + rx * 1.2},${oben - 20} L${cx - rx * 1.2},${oben - 20}Z" fill="#fff" opacity=".95"/>`;
  if (deko === "schilf") innen += `<path d="M${cx - rx},${oben + 10} q10,22 18,4 q8,26 20,2 q10,24 20,0 q10,22 22,4 q8,20 20,-2 L${cx + rx},${oben - 30} L${cx - rx},${oben - 30}Z" fill="#6f9a5a" opacity=".9"/>`;
  // Unterseite dunkler, Glanz oben links
  innen += `<ellipse cx="${cx}" cy="${unten + 6}" rx="${rx * 1.1}" ry="${ry * 0.38}" fill="${dunkler(farbe, 0.5)}" opacity=".22"/>`;
  innen += `<ellipse cx="${cx - rx * 0.42}" cy="${cy - ry * 0.55}" rx="${rx * 0.26}" ry="${ry * 0.14}" fill="url(#${id}s)" transform="rotate(-32 ${cx - rx * 0.42} ${cy - ry * 0.55})"/>`;
  innen += `<circle cx="${cx - rx * 0.12}" cy="${cy - ry * 0.74}" r="4" fill="#fff" opacity=".75"/>`;
  s += `<g clip-path="url(#${id}c)">${innen}</g>`;

  // ---- Gesicht ----
  const augen = r() < 0.14 ? 1 : r() < 0.88 ? 2 : 3, ay = cy - ry * 0.16, ar = 14 + r() * 5;
  const iris = AUGENFARBEN[Math.floor(r() * AUGENFARBEN.length)], blickX = (r() - 0.5) * 5;
  const lid = art === "boss" || art === "wache" ? "boese" : deko === "schilf" ? "muede" : r() < 0.2 ? "muede" : "offen";
  const wimpern = r() < 0.35;
  const auge = (x, y, rr, links) => {
    let a = `<g class="auge"><ellipse cx="${x}" cy="${y}" rx="${rr}" ry="${rr * 1.08}" fill="url(#${id}w)" ${strichD}/>
      <circle cx="${x + blickX}" cy="${y + rr * 0.12}" r="${rr * 0.62}" fill="${iris}"/><circle cx="${x + blickX}" cy="${y + rr * 0.12}" r="${rr * 0.62}" fill="none" stroke="${dunkler(iris, 0.35)}" stroke-width="2"/>
      <circle cx="${x + blickX}" cy="${y + rr * 0.16}" r="${rr * 0.34}" fill="#24132e"/>
      <circle cx="${x + blickX - rr * 0.26}" cy="${y - rr * 0.14}" r="${rr * 0.2}" fill="#fff"/><circle cx="${x + blickX + rr * 0.22}" cy="${y + rr * 0.36}" r="${rr * 0.09}" fill="#fff"/>`;
    if (lid === "muede") a += `<path d="M${x - rr - 1},${y - 1} Q${x},${y - rr * 1.45} ${x + rr + 1},${y - 1} Q${x},${y - rr * 0.35} ${x - rr - 1},${y - 1}Z" fill="${dunkler(farbe, 0.08)}" ${strichD}/>`;
    if (lid === "boese") a += `<path d="M${x - rr - 2},${y - rr * (links ? 1.3 : 0.55)} L${x + rr + 2},${y - rr * (links ? 0.55 : 1.3)} L${x + rr + 2},${y - rr * 1.6} L${x - rr - 2},${y - rr * 1.6}Z" fill="${farbe}"/><path d="M${x - rr - 2},${y - rr * (links ? 1.3 : 0.55)} L${x + rr + 2},${y - rr * (links ? 0.55 : 1.3)}" ${strich}/>`;
    if (wimpern && lid === "offen") a += `<path d="M${x - rr * 0.9},${y - rr * 0.75} l-6,-6 M${x - rr * 0.35},${y - rr * 1.05} l-2,-8 M${x + rr * 0.3},${y - rr * 1.05} l2,-8" stroke="${kontur}" stroke-width="3" stroke-linecap="round"/>`;
    return a + "</g>";
  };
  if (augen === 1) s += auge(cx, ay, ar * 1.45, true);
  else if (augen === 2) s += auge(cx - 23, ay, ar, true) + auge(cx + 23, ay, ar, false);
  else s += auge(cx - 30, ay + 5, ar * 0.82, true) + auge(cx, ay - 9, ar * 0.82, true) + auge(cx + 30, ay + 5, ar * 0.82, false);
  s += `<ellipse cx="${cx - 40}" cy="${ay + 24}" rx="12" ry="8" fill="url(#${id}b)"/><ellipse cx="${cx + 40}" cy="${ay + 24}" rx="12" ry="8" fill="url(#${id}b)"/>`;
  const my = ay + 31, mund = Math.floor(r() * 5);
  if (mund === 0) s += `<path d="M${cx - 15},${my} Q${cx},${my + 15} ${cx + 15},${my}" fill="none" ${strich}/>`;
  else if (mund === 1) s += `<path d="M${cx - 15},${my - 3} Q${cx},${my + 24} ${cx + 15},${my - 3}Z" fill="#6b1d3f" ${strichD}/><path d="M${cx - 8},${my + 10} Q${cx},${my + 3} ${cx + 8},${my + 10} Q${cx},${my + 17} ${cx - 8},${my + 10}Z" fill="#ff7f9f"/>`;
  else if (mund === 2) s += `<path d="M${cx - 18},${my} Q${cx},${my + 13} ${cx + 18},${my}" fill="none" ${strich}/><path d="M${cx - 10},${my + 4} l3.5,8 l3.5,-7Z" fill="#fff" stroke="${kontur}" stroke-width="2" stroke-linejoin="round"/>`;
  else if (mund === 3) s += `<ellipse cx="${cx}" cy="${my + 4}" rx="7" ry="8" fill="#6b1d3f" ${strichD}/><ellipse cx="${cx}" cy="${my + 8}" rx="4" ry="3" fill="#ff7f9f"/>`;
  else s += `<path d="M${cx - 20},${my - 2} Q${cx},${my + 20} ${cx + 20},${my - 2}Z" fill="#6b1d3f" ${strichD}/><path d="M${cx - 15},${my} h30 v5 q-15,4 -30,0Z" fill="#fff"/><path d="M${cx - 5},${my} v5 M${cx + 5},${my} v5" stroke="#d8d0e6" stroke-width="1.5"/>`;

  // ---- Merkmale je Landschaft (vorne) ----
  if (deko === "blume") vorne += `<g transform="translate(${cx + 22} ${oben + 4}) rotate(14)"><path d="M0,6 Q-2,-6 0,-14" stroke="#4fa64a" stroke-width="4" fill="none" stroke-linecap="round"/>${[0, 60, 120, 180, 240, 300].map(w => `<ellipse cx="0" cy="-24" rx="5.5" ry="9" fill="#fff" stroke="${kontur}" stroke-width="2" transform="rotate(${w} 0 -14)"/>`).join("")}<circle cy="-14" r="6" fill="#ffd23d" stroke="${kontur}" stroke-width="2"/></g>`;
  if (deko === "pilz") vorne += `<g transform="translate(${cx - 6} ${oben + 8}) rotate(-8)"><path d="M-36,4 C-38,-30 36,-30 36,4 Q0,12 -36,4Z" fill="#ff5d5d" ${strichD}/><circle cx="-16" cy="-10" r="6" fill="#fff"/><circle cx="8" cy="-16" r="5" fill="#fff"/><circle cx="22" cy="-4" r="4" fill="#fff"/><path d="M-26,-12 Q-20,-22 -8,-24" stroke="#fff" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/></g>`;
  if (deko === "lolli" && r() < 0.6) vorne += `<g transform="translate(${cx + 30} ${oben + 2}) rotate(18)"><path d="M0,10 V-18" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M0,10 V-18" stroke="${kontur}" stroke-width="1.5" opacity=".4"/><circle cy="-28" r="13" fill="#ff7eb6" ${strichD}/><path d="M0,-28 m-7,0 a7,7 0 1,1 7,7 a4,4 0 1,1 -3,-5" fill="none" stroke="#fff" stroke-width="3"/></g>`;
  if (deko === "muschel") vorne += `<g transform="translate(${cx} ${oben + 6})"><path d="M-14,4 C-16,-22 16,-22 14,4 Q0,8 -14,4Z" fill="#ffb3c7" ${strichD}/><path d="M-6,3 L-3,-14 M0,4 V-17 M6,3 L3,-14" stroke="${kontur}" stroke-width="2" opacity=".6"/></g>`;
  if (deko === "tanne") vorne += `<g transform="translate(${cx} ${oben + 6})">${[-24, -8, 8, 24].map((x, i) => `<path d="M${x - 6},2 L${x},${-16 - (i % 2) * 8} L${x + 6},2Z" fill="#c8f0ff" ${strichD}/>`).join("")}</g>`;
  if (deko === "laub") vorne += `<g transform="translate(${cx} ${oben + 12})"><path d="M-40,4 C-40,-30 40,-30 40,4Z" fill="#a8683a" ${strichD}/><path d="M-34,-6 L34,-6 M-28,-16 L28,-16" stroke="${dunkler("#a8683a", 0.25)}" stroke-width="3"/><path d="M0,-24 C-2,-36 6,-42 12,-44" stroke="${kontur}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
  if (deko === "stern") vorne += `<g transform="translate(${cx} ${oben - 2})"><path d="M0,6 Q-4,-10 -14,-22" stroke="${kontur}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="${stern5(-16, -28, 11)}" fill="#fff3a0" ${strichD} class="leucht"/></g>`;

  // ---- Wächter: Krone, Schatz: Sack und Funkeln ----
  if (art === "boss") vorne += `<g transform="translate(${cx} ${oben - 2})"><path d="M-30,6 L-36,-26 L-16,-10 L0,-34 L16,-10 L36,-26 L30,6Z" fill="#ffd23d" ${strichD}/><path d="M-30,6 L30,6 L30,0 L-30,0Z" fill="#f0a818"/><path d="M-26,-8 L-30,-20" stroke="#fff6c0" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="-6" r="5.5" fill="#ff5d8f" stroke="${kontur}" stroke-width="2"/><circle cx="-18" cy="-2" r="3.5" fill="#5aa9ff" stroke="${kontur}" stroke-width="1.5"/><circle cx="18" cy="-2" r="3.5" fill="#6fd16a" stroke="${kontur}" stroke-width="1.5"/></g>`;
  if (art === "boss") {   // Zepter
    const zx = cx + rx + 6, zy = cy + 18;
    vorne += `<g transform="rotate(14 ${zx} ${zy})"><rect x="${zx - 4}" y="${zy - 66}" width="8" height="84" rx="4" fill="#ffd23d" ${strichD}/><circle cx="${zx}" cy="${zy - 74}" r="12" fill="#ff5d8f" ${strichD}/><circle cx="${zx - 4}" cy="${zy - 78}" r="3.5" fill="#fff" opacity=".9"/><path d="M${zx - 12},${zy - 60} h24" stroke="${kontur}" stroke-width="3.5" stroke-linecap="round"/><path d="M${zx - 11},${zy - 60} h22" stroke="#f0a818" stroke-width="2"/></g>`;
  }
  if (art === "wache") {   // Ritterhelm mit Federbusch
    const hb = Math.max(38, rx * 0.72);
    vorne += `<g transform="translate(${cx} ${oben + 12})"><path d="M${-hb * 0.15},${-hb * 0.7} C${-hb * 0.25},${-hb * 1.25} ${hb * 0.35},${-hb * 1.5} ${hb * 0.75},${-hb * 1.3} C${hb * 0.45},${-hb * 1.15} ${hb * 0.3},${-hb * 0.95} ${hb * 0.2},${-hb * 0.7}Z" fill="#ff5d6c" ${strichD}/>
      <path d="M${-hb},8 C${-hb},${-hb * 0.95} ${hb},${-hb * 0.95} ${hb},8Z" fill="#d5dfee" ${strichD}/><path d="M${-hb * 1.08},6 H${hb * 1.08} V16 H${-hb * 1.08}Z" fill="#a9b8cf" ${strichD}/>
      <path d="M0,${-hb * 0.68} V8" stroke="#a9b8cf" stroke-width="6"/><path d="M${-hb * 0.62},${-hb * 0.2} Q${-hb * 0.5},${-hb * 0.55} ${-hb * 0.18},${-hb * 0.66}" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>
      ${[-0.7, -0.35, 0.35, 0.7].map(x => `<circle cx="${hb * x}" cy="11" r="2.5" fill="#fff" opacity=".8"/>`).join("")}</g>`;
  }
  if (art === "schatz") {
    vorne += `<g transform="translate(${cx + rx + 4} ${cy + 26}) rotate(12)"><path d="M-14,-6 C-26,4 -24,24 0,24 C24,24 26,4 14,-6Z" fill="#d79b52" ${strichD}/><path d="M-10,-14 Q0,-8 10,-14 L8,-6 L-8,-6Z" fill="#c4863f" ${strichD}/><circle cx="0" cy="10" r="7" fill="#ffd23d" stroke="${kontur}" stroke-width="2"/></g>`;
    for (let i = 0; i < 5; i++) vorne += `<path class="funkel" style="animation-delay:${(i * 0.23).toFixed(2)}s" d="M0,-10 C1,-3 3,-1 10,0 C3,1 1,3 0,10 C-1,3 -3,1 -10,0 C-3,-1 -1,-3 0,-10Z" fill="#fffbd0" transform="translate(${(20 + r() * 160).toFixed(0)} ${(20 + r() * 90).toFixed(0)}) scale(${(0.7 + r() * 0.6).toFixed(2)})"/>`;
  }
  return `<svg viewBox="-30 -40 260 260" class="monsterBild"><defs>${defs}</defs>${hinten}${s}${vorne}</svg>`;
}

// Funkeln über einem Glitzer-Monster (liegt als eigenes SVG über dem Monsterbild)
function glitzerFunken() {
  const orte = [[30, 30, 1.2], [165, 22, 0.9], [190, 120, 1.1], [12, 140, 0.8], [100, -6, 1], [150, 190, 0.7], [50, 195, 0.9]];
  return `<svg viewBox="-30 -40 260 260" class="glitzerFunken" aria-hidden="true">${orte.map(([x, y, g], i) =>
    `<path style="animation-delay:${(i * 0.31).toFixed(2)}s" d="M0,-12 C1.2,-3.5 3.5,-1.2 12,0 C3.5,1.2 1.2,3.5 0,12 C-1.2,3.5 -3.5,1.2 -12,0 C-3.5,-1.2 -1.2,-3.5 0,-12Z" fill="#fffbd0" stroke="#3b2340" stroke-width="1.4" transform="translate(${x} ${y}) scale(${g})"/>`).join("")}</svg>`;
}

// =====================================================
//  3. NIMMERBUNT – der Endgegner im Regenbogenland (Gebiet 150).
//  Eine grummelige Gewitterwolke, die alle Farben gemopst hat. bunt = true: nach dem Sieg, fröhlich und farbig.
// =====================================================
function nimmerbuntSvg(bunt) {
  const id = "n" + (++grafikNr), kontur = bunt ? TINTE : "#3d3f52";
  const puffs = [[100, 128, 60], [50, 140, 38], [150, 140, 38], [64, 100, 36], [136, 96, 40], [100, 74, 40], [30, 114, 24], [170, 114, 24]];
  let defs = bunt
    ? `<linearGradient id="${id}k" gradientUnits="userSpaceOnUse" x1="10" y1="30" x2="190" y2="190"><stop offset="0" stop-color="#ffb3d9"/><stop offset=".3" stop-color="#ffe38a"/><stop offset=".55" stop-color="#b4f0b0"/><stop offset=".8" stop-color="#9fd8ff"/><stop offset="1" stop-color="#d4b8ff"/></linearGradient>
       <radialGradient id="${id}a"><stop offset="0" stop-color="#fff6b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff6b0" stop-opacity="0"/></radialGradient>`
    : `<radialGradient id="${id}k" gradientUnits="userSpaceOnUse" cx="86" cy="62" r="150"><stop offset="0" stop-color="#e2e5ee"/><stop offset=".5" stop-color="#9ea5b8"/><stop offset="1" stop-color="#6b7287"/></radialGradient>
       <radialGradient id="${id}a"><stop offset="0" stop-color="#8f7fd1" stop-opacity=".7"/><stop offset=".65" stop-color="#5b4f8f" stop-opacity=".25"/><stop offset="1" stop-color="#5b4f8f" stop-opacity="0"/></radialGradient>`;
  defs += `<radialGradient id="${id}l" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
  let hinten = `<circle cx="100" cy="112" r="122" fill="url(#${id}a)" class="aura"/>`, s = "", vorne = "";
  const st = w => `stroke="${kontur}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

  if (bunt) {   // Regenbogen hinter der Wolke
    ["#ff6b6b", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#b197fc"].forEach((f, i) => {
      const r = 128 - i * 12;
      hinten += `<path d="M${100 - r},170 A${r},${r} 0 0 1 ${100 + r},170" fill="none" stroke="${f}" stroke-width="12"/>`;
    });
    hinten += `<path d="M-28,170 A128,128 0 0 1 228,170 M38,170 A62,62 0 0 1 162,170" fill="none" ${st(4)} opacity=".35"/>`;
  } else {      // Blitze unter der Wolke
    [[58, 168, -8], [142, 172, 10]].forEach(([x, y, w]) => {
      hinten += `<path class="blitz" d="M0,0 L-9,20 L1,20 L-7,40 L13,12 L3,12 L9,0Z" transform="translate(${x} ${y}) rotate(${w})" fill="#ffe066" ${st(3.5)}/>`;
    });
  }

  // Arme (kleine Wolkenbälle) und – solange grau – der Sack mit den gemopsten Farben
  const arme = bunt ? [[22, 78, 15], [178, 78, 15]] : [[34, 156, 14], [182, 150, 14]];
  if (!bunt) {
    s += `<g transform="translate(196 160) rotate(12) scale(.85)">
      ${["#ff6b6b", "#ffe066", "#69db7c", "#4dabf7", "#b197fc"].map((f, i) => `<path d="M${-14 + i * 7},-14 Q${-18 + i * 8},-34 ${-8 + i * 7},-38" stroke="${f}" stroke-width="7" fill="none" stroke-linecap="round"/>`).join("")}
      <path d="M-20,-10 C-36,6 -30,34 0,34 C30,34 34,6 18,-10Z" fill="#b98a5a" ${st(4)}/>
      <path d="M-18,-12 Q0,-4 18,-12" stroke="${kontur}" stroke-width="4" fill="none"/>
      <path d="M-10,4 Q-14,18 -6,26" stroke="#fff" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/></g>`;
  }
  // Körper: erst dicke Umrisse aller Wolkenbälle, dann die Füllung darüber (ergibt eine gemeinsame Kontur)
  const alle = [...puffs, ...arme];
  s += alle.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${kontur}" stroke="${kontur}" stroke-width="10"/>`).join("");
  s += alle.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}k)"/>`).join("");
  s += `<ellipse cx="86" cy="62" rx="22" ry="12" fill="url(#${id}l)"/><ellipse cx="128" cy="80" rx="14" ry="8" fill="url(#${id}l)" opacity=".7"/>`;
  s += `<path d="M30,150 Q48,168 70,160 M120,166 Q146,170 164,152" stroke="${kontur}" stroke-width="3" fill="none" opacity=".25" stroke-linecap="round"/>`;

  // Gesicht
  if (bunt) {
    vorne += `<path d="M68,114 Q80,100 92,114 M108,114 Q120,100 132,114" ${st(5.5)} fill="none"/>
      <path d="M80,130 Q100,160 120,130Z" fill="#7a2a4a" ${st(4.5)}/><path d="M90,143 Q100,138 110,143 Q106,152 100,152 Q94,152 90,143Z" fill="#ff8fb8"/>
      <circle cx="64" cy="128" r="10" fill="#ff8fb8" opacity=".65"/><circle cx="136" cy="128" r="10" fill="#ff8fb8" opacity=".65"/>`;
    for (let i = 0; i < 6; i++) {
      const x = [6, 196, 40, 168, 100, 14][i], y = [40, 36, -4, 2, -24, 150][i];
      vorne += `<path class="funkel" style="animation-delay:${(i * 0.21).toFixed(2)}s" d="M0,-10 C1,-3 3,-1 10,0 C3,1 1,3 0,10 C-1,3 -3,1 -10,0 C-3,-1 -1,-3 0,-10Z" fill="#fffbd0" stroke="${kontur}" stroke-width="1.2" transform="translate(${x} ${y})"/>`;
    }
  } else {
    vorne += `${[[80, 114], [120, 114]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="14" fill="#fff" ${st(4)}/><circle cx="${x + (i ? -3 : 3)}" cy="${y + 4}" r="6.5" fill="#2a2438"/><circle cx="${x + (i ? -5 : 1)}" cy="${y + 1}" r="2.2" fill="#fff"/>`).join("")}
      <path d="M66,112 Q80,96 94,110 L94,96 L66,96Z M106,110 Q120,96 134,112 L134,96 L106,96Z" fill="#a9afc0"/>
      <path d="M66,111 Q80,99 94,109 M106,109 Q120,99 134,111" ${st(4)} fill="none"/>
      <path d="M62,92 L94,102 M138,92 L106,102" ${st(7)}/>
      <path d="M84,146 Q100,134 116,146" ${st(5.5)} fill="none"/><path d="M110,142 l3,-6" ${st(3)}/>`;
  }
  // Krone: grau und schief – bunt und gerade
  vorne += `<g transform="translate(${bunt ? 100 : 108} 38) rotate(${bunt ? 0 : 14}) scale(.8)"><path d="M-30,6 L-36,-26 L-16,-10 L0,-34 L16,-10 L36,-26 L30,6Z" fill="${bunt ? "#ffd23d" : "#c9b984"}" ${st(4.5)}/>
    <path d="M-30,6 L30,6 L30,0 L-30,0Z" fill="${bunt ? "#f0a818" : "#a8986a"}"/><circle cx="0" cy="-6" r="5.5" fill="${bunt ? "#ff5d8f" : "#8a8f9f"}" ${st(2)}/>
    <circle cx="-18" cy="-2" r="3.5" fill="${bunt ? "#5aa9ff" : "#8a8f9f"}" ${st(1.5)}/><circle cx="18" cy="-2" r="3.5" fill="${bunt ? "#6fd16a" : "#8a8f9f"}" ${st(1.5)}/></g>`;
  return `<svg viewBox="-30 -40 260 260" class="monsterBild${bunt ? " nimmerbunt bunt" : " nimmerbunt"}"><defs>${defs}</defs>${hinten}${s}${vorne}</svg>`;
}

// =====================================================
//  4. Helden
// =====================================================
//  Jeder Held ist ein Brustbild im Kreis: Körper/Kleidung, Kopf, Gesicht, Haare und ein Hut bzw. Zubehör.
//  Was gezeichnet wird, hängt an held.bild.hut (siehe HELDEN in daten.js).
//  Pippa kann umgezogen werden (kleider.js) – dann kommen Hut und Kleidfarbe von ihrem Outfit.
// Pippas Zöpfe (wie unter der Kochmütze) für alle ihre Outfits
const pippaZoepfe = (haar, st) => `<path d="M26,52 C20,62 22,74 30,78 L34,58Z" fill="${haar}" ${st}/><path d="M74,52 C80,62 78,74 70,78 L66,58Z" fill="${haar}" ${st}/>`;
// held   – Eintrag aus HELDEN
// gross  – (wird nicht mehr gebraucht, steht nur noch für ältere Aufrufe da)
// outfit – nur bei Pippa: ein bestimmtes Outfit zeigen (Vorschau im Kleiderschrank); sonst das angezogene
function heldSvg(held, gross, outfit) {
  const b = held.id === "pippa" && typeof pippaBild === "function" ? pippaBild(held.bild, outfit) : held.bild, id = "h" + (++grafikNr), st = `stroke="${TINTE}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
  const haut = b.haut, haar = b.haar, kleid = b.farbe;
  const defs = `<radialGradient id="${id}g" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${heller(kleid, 0.65)}"/><stop offset="1" stop-color="${kleid}"/></radialGradient>
    <radialGradient id="${id}h" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="${heller(haut, 0.35)}"/><stop offset="1" stop-color="${dunkler(haut, 0.08)}"/></radialGradient>
    <linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${heller(kleid, 0.15)}"/><stop offset="1" stop-color="${dunkler(kleid, 0.2)}"/></linearGradient>
    <clipPath id="${id}c"><circle cx="50" cy="50" r="46"/></clipPath>`;
  let hinten = "", koerper = "", kopfDeko = "", gesichtExtra = "";
  // Schultern / Kleidung
  koerper = `<path d="M16,104 C16,80 30,72 50,72 C70,72 84,80 84,104Z" fill="url(#${id}k)" ${st}/>`;
  const augenFarbe = TINTE;
  switch (b.hut) {
    case "koch":   // Pippa: Kochmütze (Bäckerin)
      koerper += `<path d="M40,74 L50,90 L60,74" fill="#fff" ${st}/><circle cx="50" cy="84" r="2" fill="${TINTE}"/>`;
      kopfDeko = `<path d="M30,34 C22,30 22,16 34,16 C34,6 48,4 52,12 C58,4 72,8 68,18 C80,18 80,32 70,34Z" fill="#fff" ${st}/><rect x="30" y="30" width="40" height="9" rx="3" fill="#f4eef8" ${st}/><path d="M36,20 Q40,14 46,15" stroke="#e8e0f0" stroke-width="3" fill="none"/>`;
      hinten = `<path d="M26,52 C20,62 22,74 30,78 L34,58Z" fill="${haar}" ${st}/><path d="M74,52 C80,62 78,74 70,78 L66,58Z" fill="${haar}" ${st}/>`;
      break;
    // ----- Pippas Outfits (js/kleider.js): Zöpfe wie bei der Kochmütze, Hut über den Haaren -----
    case "blumen":   // Pippa-Outfit: Blumenkranz
      hinten = pippaZoepfe(haar, st);
      kopfDeko = [[28, 37, "#ff8fb8"], [38, 29, "#fff"], [50, 26, "#ffd23d"], [62, 29, "#b9a2ff"], [72, 37, "#ff8fb8"]].map(([x, y, f], i) =>
        `<path d="M${x - 7},${y + 3} q3,-6 7,-2" fill="#6fd16a" stroke="${TINTE}" stroke-width="1.8"/>` +
        [0, 72, 144, 216, 288].map(w => `<circle cx="${(x + Math.cos((w + i * 20) * Math.PI / 180) * 4.2).toFixed(1)}" cy="${(y + Math.sin((w + i * 20) * Math.PI / 180) * 4.2).toFixed(1)}" r="3.4" fill="${f}" stroke="${TINTE}" stroke-width="1.6"/>`).join("") +
        `<circle cx="${x}" cy="${y}" r="2.6" fill="#ffb02e" stroke="${TINTE}" stroke-width="1.4"/>`).join("");
      break;
    case "pilzhut":   // Pippa-Outfit: Fliegenpilz-Mütze
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<path d="M16,40 C14,10 86,10 84,40 Q50,48 16,40Z" fill="#ff5d5d" ${st}/><circle cx="32" cy="27" r="6" fill="#fff"/><circle cx="54" cy="18" r="7" fill="#fff"/><circle cx="72" cy="30" r="5" fill="#fff"/><circle cx="44" cy="34" r="3" fill="#fff"/><path d="M24,30 Q28,18 40,14" stroke="#fff" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>`;
      break;
    case "zucker":   // Pippa-Outfit: Zuckerwatte-Haube
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<g fill="#ffc2e0" ${st}><circle cx="30" cy="33" r="10"/><circle cx="70" cy="33" r="10"/><circle cx="40" cy="24" r="12"/><circle cx="60" cy="24" r="12"/><circle cx="50" cy="18" r="11"/></g>
        <path d="M34,24 Q38,16 46,15" stroke="#fff" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/><circle cx="52" cy="7" r="5" fill="#ff5d6e" ${st} stroke-width="2"/><path d="M52,2 q3,-4 7,-3" stroke="${TINTE}" stroke-width="2" fill="none"/>`;
      break;
    case "piratin":   // Pippa-Outfit: Piratenhut
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<path d="M14,38 C30,10 70,10 86,38 C70,30 30,30 14,38Z" fill="#3b2a4a" ${st}/><path d="M30,28 C40,16 60,16 70,28" fill="#3b2a4a"/><circle cx="50" cy="23" r="4.5" fill="#fff"/><path d="M47,28 h6" stroke="#fff" stroke-width="2"/>
        <path d="M14,38 Q50,32 86,38" stroke="#ffd23d" stroke-width="2.5" fill="none"/><path d="M70,22 C80,8 92,10 94,14 C86,14 80,18 74,26Z" fill="#ff7eb6" ${st} stroke-width="2"/>`;
      koerper += `<path d="M26,86 Q50,78 74,86 M22,96 Q50,88 78,96" stroke="#fff" stroke-width="3" fill="none"/>`;
      break;
    case "hase":   // Pippa-Outfit: Hasenohren
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<ellipse cx="38" cy="16" rx="7" ry="17" transform="rotate(-12 38 16)" fill="#fff" ${st}/><ellipse cx="62" cy="16" rx="7" ry="17" transform="rotate(12 62 16)" fill="#fff" ${st}/>
        <ellipse cx="38" cy="17" rx="3.2" ry="11" transform="rotate(-12 38 17)" fill="#ffb3c7"/><ellipse cx="62" cy="17" rx="3.2" ry="11" transform="rotate(12 62 17)" fill="#ffb3c7"/>
        <path d="M27,36 Q50,26 73,36" stroke="#b9a2ff" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      break;
    case "zauber":   // Pippa-Outfit: Zauberhut
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<path d="M14,38 C30,30 70,30 86,38 C70,44 30,44 14,38Z" fill="#7a5cd6" ${st}/><path d="M30,36 C34,22 42,8 64,0 C58,12 62,24 70,36Z" fill="#7a5cd6" ${st}/><path d="M32,30 Q50,26 68,30" stroke="#ffe14d" stroke-width="4" fill="none"/>
        <path d="${stern5(54, 16, 4)}" fill="#ffe14d"/><path d="${stern5(44, 24, 2.6)}" fill="#fff6c0"/>`;
      break;
    case "biene":   // Pippa-Outfit: Bienen-Fühler
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<path d="M40,30 Q36,14 30,8 M60,30 Q64,14 70,8" stroke="${TINTE}" stroke-width="2.5" fill="none"/><circle cx="30" cy="8" r="5" fill="#ffd23d" ${st} stroke-width="2"/><circle cx="70" cy="8" r="5" fill="#ffd23d" ${st} stroke-width="2"/>
        <path d="M26,38 Q50,24 74,38" stroke="${TINTE}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M26,38 Q50,24 74,38" stroke="#ffd23d" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="6 5"/>`;
      koerper += `<path d="M24,88 Q50,80 76,88 M20,98 Q50,90 80,98" stroke="${TINTE}" stroke-width="4" fill="none"/>`;
      break;
    case "sternreif":   // Pippa-Outfit: Sternen-Haarreif
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<path d="M27,38 Q50,24 73,38" stroke="${TINTE}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M27,38 Q50,24 74,38" stroke="#fff3a0" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="${stern5(50, 24, 9)}" fill="#ffe14d" ${st} stroke-width="2" class="leucht"/><path d="${stern5(34, 31, 3.5)}" fill="#fff3a0" ${st} stroke-width="1.4"/><path d="${stern5(66, 31, 3.5)}" fill="#fff3a0" ${st} stroke-width="1.4"/>`;
      koerper += `<path d="${stern5(32, 92, 3)}" fill="#fff3a0"/><path d="${stern5(68, 88, 3.5)}" fill="#fff3a0"/>`;
      break;
    case "schleife":   // Pippa-Outfit: Glitzerschleife
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<path d="M58,26 L44,12 C40,20 40,30 46,34Z" fill="#ff7eb6" ${st}/><path d="M58,26 L76,16 C80,24 78,34 70,36Z" fill="#ff7eb6" ${st}/><circle cx="58" cy="28" r="5.5" fill="#ff4f9a" ${st} stroke-width="2"/>
        <path d="M48,18 L50,24 M72,22 L70,28" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/><path d="${stern5(38, 12, 3.4)}" fill="#fff3a0" class="leucht"/><path d="${stern5(82, 12, 2.8)}" fill="#fff3a0" class="leucht"/>`;
      break;
    case "kroenchen":   // Pippa-Outfit: Krönchen
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<path d="M36,32 L34,16 L42,24 L50,10 L58,24 L66,16 L64,32Z" fill="#ffd23d" ${st}/><circle cx="50" cy="24" r="3" fill="#ff5d8f"/><circle cx="40" cy="28" r="2" fill="#7fd3f0"/><circle cx="60" cy="28" r="2" fill="#7fd3f0"/><path d="M38,20 L39,26" stroke="#fff6c0" stroke-width="2" stroke-linecap="round"/>`;
      break;
    case "regenbogen":   // Pippa-Outfit: Regenbogen-Mütze
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<clipPath id="${id}r"><path d="M22,40 C20,8 80,8 78,40Z"/></clipPath>
        <g clip-path="url(#${id}r)">${["#ff6b6b", "#ffb347", "#ffe14d", "#74d66c", "#6fb7ff", "#b9a2ff"].map((f, i) => `<rect x="10" y="${6 + i * 6}" width="80" height="6.5" fill="${f}"/>`).join("")}</g>
        <path d="M22,40 C20,8 80,8 78,40Z" fill="none" ${st}/><rect x="20" y="35" width="60" height="8" rx="4" fill="#fff" ${st}/><circle cx="50" cy="8" r="6" fill="#fff" ${st}/>`;
      break;
    case "winter":   // Pippa-Outfit: Winter-Bommelmütze mit Schal (Bonus vom Winterfest, js/winter.js)
      hinten = pippaZoepfe(haar, st);
      kopfDeko = `<path d="M22,40 C20,8 80,8 78,40Z" fill="#ff5d6e" ${st}/>
        <path d="M30,30 l5,-8 l5,8 M45,26 l5,-8 l5,8 M60,30 l5,-8 l5,8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="18" y="34" width="64" height="10" rx="5" fill="#fff" ${st}/><circle cx="50" cy="7" r="8" fill="#fff" ${st}/>`;
      koerper += `<path d="M30,76 Q50,88 70,76 L70,84 Q50,96 30,84Z" fill="#ff5d6e" ${st}/><path d="M58,86 L62,104 L52,104 L50,90Z" fill="#ff5d6e" ${st}/>
        <path d="M54,98 h6" stroke="#fff" stroke-width="2.5"/>`;
      break;
    case "helm":   // Opa Rostbart: Ritterhelm
      koerper = `<path d="M14,104 C14,80 30,72 50,72 C70,72 86,80 86,104Z" fill="#c9d2e0" ${st}/><path d="M24,86 Q50,78 76,86" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`;
      kopfDeko = `<path d="M24,48 C24,22 38,14 50,14 C62,14 76,22 76,48 L70,48 C70,30 60,24 50,24 C40,24 30,30 30,48Z" fill="#c9d2e0" ${st}/><path d="M50,14 C50,8 58,2 66,6 C60,8 56,12 54,16" fill="#ff6b6b" ${st}/><path d="M32,30 Q38,22 46,20" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/>`;
      gesichtExtra = `<path d="M30,62 C28,84 42,92 50,92 C58,92 72,84 70,62 C64,70 56,72 50,70 C44,72 36,70 30,62Z" fill="${haar}" ${st}/><path d="M40,66 Q50,62 60,66" fill="none" stroke="${TINTE}" stroke-width="2.5"/><path d="M38,49 L46,47 M54,47 L62,49" stroke="${haar}" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case "katze":   // Mimi Mauzauber: Katzenohren
      kopfDeko = `<path d="M24,42 L26,12 L44,28Z" fill="${haar}" ${st}/><path d="M76,42 L74,12 L56,28Z" fill="${haar}" ${st}/><path d="M29,34 L30,20 L39,28Z M71,34 L70,20 L61,28Z" fill="#ffb3c7"/>
        <path d="M34,28 L44,4 L56,6 L62,26Z" fill="#7a5cd6" ${st}/><path d="M28,28 Q50,20 72,28" stroke="${TINTE}" stroke-width="2.5" fill="#7a5cd6"/><path d="${stern5(48, 14, 4.5)}" fill="#ffe14d"/>`;
      gesichtExtra = `<path d="M30,60 L18,58 M30,64 L18,66 M70,60 L82,58 M70,64 L82,66" stroke="${TINTE}" stroke-width="2" stroke-linecap="round"/><path d="M47,60 L53,60 L50,63Z" fill="#ff7f9f" ${st} stroke-width="1.5"/>`;
      koerper = `<path d="M16,104 C16,80 30,72 50,72 C70,72 84,80 84,104Z" fill="#7a5cd6" ${st}/><path d="${stern5(36, 90, 4)}" fill="#ffe14d"/><path d="${stern5(62, 86, 3)}" fill="#ffe14d"/>`;
      break;
    case "blatt":   // Bruno Borkenbart: Blätter
      kopfDeko = `<path d="M26,36 C14,30 16,14 30,16 C30,26 30,30 26,36Z" fill="#5cc46a" ${st}/><path d="M42,24 C40,8 54,4 58,14 C52,18 48,20 42,24Z" fill="#7ad65a" ${st}/><path d="M62,30 C70,16 84,20 80,32 C72,32 68,32 62,30Z" fill="#5cc46a" ${st}/>`;
      gesichtExtra = `<ellipse cx="50" cy="62" rx="7" ry="5" fill="${dunkler(haut, 0.15)}" ${st} stroke-width="2"/><path d="M44,70 l2,6 l3,-5 M51,71 l3,5 l2,-6" fill="#fff" stroke="${TINTE}" stroke-width="1.5"/>`;
      koerper = `<path d="M14,104 C14,80 30,72 50,72 C70,72 86,80 86,104Z" fill="#8a6a46" ${st}/><path d="M30,80 L36,104 M70,80 L64,104" stroke="#6b4b2a" stroke-width="3"/>`;
      break;
    case "pirat":   // Käpt'n Kiki: Piratenhut
      kopfDeko = `<path d="M14,36 C30,8 70,8 86,36 C70,28 30,28 14,36Z" fill="#3b2a4a" ${st}/><path d="M30,26 C40,14 60,14 70,26" fill="#3b2a4a"/><circle cx="50" cy="22" r="4.5" fill="#fff"/><path d="M47,27 h6" stroke="#fff" stroke-width="2"/><path d="M14,36 Q50,30 86,36" stroke="#ffd23d" stroke-width="2.5" fill="none"/>`;
      gesichtExtra = `<path d="M44,56 Q50,52 56,56 L50,68Z" fill="#ffb02e" ${st}/><path d="M56,46 L66,44" stroke="${TINTE}" stroke-width="2.5"/><ellipse cx="60" cy="50" rx="7" ry="6" fill="${TINTE}"/>`;
      koerper = `<path d="M16,104 C16,80 30,72 50,72 C70,72 84,80 84,104Z" fill="#ff5d5d" ${st}/><path d="M22,96 Q50,86 78,96" stroke="#fff" stroke-width="3" fill="none"/><path d="M26,84 Q50,76 74,84" stroke="#fff" stroke-width="3" fill="none"/>`;
      break;
    case "fluegel":   // Lotte Laterne: Flügel
      hinten = `<g opacity=".92"><path d="M30,60 C4,30 2,62 18,74 C6,82 18,96 34,80Z" fill="#fffbe0" ${st}/><path d="M70,60 C96,30 98,62 82,74 C94,82 82,96 66,80Z" fill="#fffbe0" ${st}/></g>`;
      kopfDeko = `<path d="M42,26 Q36,12 28,8 M58,26 Q64,12 72,8" stroke="${TINTE}" stroke-width="2.5" fill="none"/><circle cx="28" cy="8" r="5" fill="#ffe14d" ${st} stroke-width="2" class="leucht"/><circle cx="72" cy="8" r="5" fill="#ffe14d" ${st} stroke-width="2" class="leucht"/>
        <path d="M26,50 C24,28 40,20 50,20 C60,20 76,28 74,50 C68,38 60,34 50,34 C40,34 32,38 26,50Z" fill="${haar}" ${st}/>`;
      break;
    case "haus":   // Sir Schleimsalot: Schneckenhaus
      hinten = `<circle cx="74" cy="60" r="26" fill="#e8a868" ${st}/><path d="M74,60 m-15,0 a15,15 0 1,1 15,15 a9,9 0 1,1 -8,-10 a4,4 0 1,1 4,4" fill="none" stroke="${TINTE}" stroke-width="2.5"/>`;
      kopfDeko = `<path d="M40,28 Q36,12 32,8 M58,28 Q62,12 66,8" stroke="${TINTE}" stroke-width="2.5" fill="none"/><circle cx="32" cy="8" r="4.5" fill="${haut}" ${st} stroke-width="2"/><circle cx="66" cy="8" r="4.5" fill="${haut}" ${st} stroke-width="2"/>
        <path d="M34,30 L50,22 L66,30 L60,34 L40,34Z" fill="#ffd23d" ${st}/>`;
      gesichtExtra = `<path d="M38,68 Q44,74 52,70 Q60,74 64,66" fill="none" stroke="#8a5a3a" stroke-width="3" stroke-linecap="round"/>`;
      break;
    case "hexe":   // Hagelhilde: Hexenhut
      kopfDeko = `<path d="M12,40 C30,32 70,32 88,40 C70,46 30,46 12,40Z" fill="#4a5ad0" ${st}/><path d="M30,38 C34,24 42,10 62,2 C58,14 62,26 70,38Z" fill="#4a5ad0" ${st}/><path d="M32,32 Q50,28 68,32" stroke="#ffe14d" stroke-width="4" fill="none"/><path d="${stern5(56, 18, 4)}" fill="#ffe14d"/>`;
      hinten = `<path d="M26,44 C16,60 18,82 28,86 L34,52Z" fill="${haar}" ${st}/><path d="M74,44 C84,60 82,82 72,86 L66,52Z" fill="${haar}" ${st}/>`;
      break;
    case "pilz":   // Professor Pilzhut: Pilzhut
      kopfDeko = `<path d="M14,40 C12,10 88,10 86,40 Q50,50 14,40Z" fill="#ff5d5d" ${st}/><circle cx="32" cy="26" r="6" fill="#fff"/><circle cx="54" cy="18" r="7" fill="#fff"/><circle cx="72" cy="30" r="5" fill="#fff"/><path d="M24,30 Q28,18 40,14" stroke="#fff" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>`;
      gesichtExtra = `<circle cx="40" cy="54" r="9" fill="none" stroke="${TINTE}" stroke-width="2.5"/><circle cx="60" cy="54" r="9" fill="none" stroke="${TINTE}" stroke-width="2.5"/><path d="M49,54 h2" stroke="${TINTE}" stroke-width="2.5"/>
        <path d="M34,68 C36,80 64,80 66,68 C60,72 40,72 34,68Z" fill="#fff" ${st}/>`;
      break;
    case "hoerner":   // Donna Donnerziege: Hörner
      kopfDeko = `<path d="M30,34 C8,32 8,8 22,6 C18,18 26,24 36,26Z" fill="#d8c8a0" ${st}/><path d="M70,34 C92,32 92,8 78,6 C82,18 74,24 64,26Z" fill="#d8c8a0" ${st}/><path d="M42,22 L48,10 L50,18 L56,8 L54,22" fill="#ffe14d" ${st} stroke-width="2"/>
        <path d="M22,48 L30,44 L28,52Z M78,48 L70,44 L72,52Z" fill="${haut}" ${st}/>`;
      gesichtExtra = `<path d="M44,76 Q50,86 56,76" fill="${haar}" ${st} stroke-width="2"/>`;
      break;
    case "krone":   // Prinz Pudding: Krone
      kopfDeko = `<path d="M28,28 C26,12 74,12 72,28" fill="${haar}" ${st}/><path d="M32,30 L30,10 L40,20 L50,4 L60,20 L70,10 L68,30Z" fill="#ffd23d" ${st}/><circle cx="50" cy="20" r="3.5" fill="#ff5d8f"/><path d="M34,16 L36,24" stroke="#fff6c0" stroke-width="2.5" stroke-linecap="round"/>`;
      koerper = `<path d="M16,104 C16,80 30,72 50,72 C70,72 84,80 84,104Z" fill="#ffb06b" ${st}/><path d="M16,104 C20,90 30,86 34,104" fill="#e85d7a" ${st}/><path d="M84,104 C80,90 70,86 66,104" fill="#e85d7a" ${st}/>`;
      gesichtExtra = `<ellipse cx="50" cy="44" rx="20" ry="3" fill="#fff" opacity=".35"/>`;
      break;
    case "wolke":   // Die Wolkenwichtel: Wolke
      hinten = `<g fill="#fff" stroke="${TINTE}" stroke-width="2.5"><circle cx="18" cy="70" r="13"/><circle cx="82" cy="70" r="13"/></g>`;
      kopfDeko = `<g fill="#fff" ${st}><circle cx="30" cy="34" r="11"/><circle cx="44" cy="26" r="12"/><circle cx="60" cy="27" r="12"/><circle cx="72" cy="36" r="10"/></g><path d="M38,22 Q42,18 48,19" stroke="#dbeeff" stroke-width="3" fill="none"/>`;
      koerper = `<path d="M16,104 C16,80 30,72 50,72 C70,72 84,80 84,104Z" fill="#bfe3ff" ${st}/>`;
      break;
    case "raum":   // Kapitänin Kometa: Raumhelm
      koerper = `<path d="M14,104 C14,80 30,72 50,72 C70,72 86,80 86,104Z" fill="#f2f4ff" ${st}/><rect x="40" y="84" width="20" height="12" rx="3" fill="#8f9bff" ${st} stroke-width="2"/><circle cx="45" cy="90" r="2" fill="#ffe14d"/><circle cx="55" cy="90" r="2" fill="#ff5d8f"/>`;
      kopfDeko = `<path d="M28,40 C26,22 74,22 72,40 C66,30 34,30 28,40Z" fill="${haar}" ${st}/>`;
      gesichtExtra = `<circle cx="50" cy="52" r="34" fill="#bfe6ff" opacity=".28" stroke="${TINTE}" stroke-width="2.5"/><path d="M28,38 Q34,26 46,22" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>`;
      break;
    case "diadem":   // Sternkönigin Sela: Diadem
      hinten = `<path d="M24,46 C14,70 18,92 30,96 L36,52Z" fill="${haar}" ${st}/><path d="M76,46 C86,70 82,92 70,96 L64,52Z" fill="${haar}" ${st}/>`;
      kopfDeko = `<path d="M26,48 C24,26 40,18 50,18 C60,18 76,26 74,48 C66,36 58,32 50,32 C42,32 34,36 26,48Z" fill="${haar}" ${st}/><path d="M32,32 Q50,24 68,32" stroke="#fff3a0" stroke-width="4" fill="none"/><path d="${stern5(50, 20, 8)}" fill="#fff3a0" ${st} stroke-width="2" class="leucht"/>`;
      koerper = `<path d="M16,104 C16,80 30,72 50,72 C70,72 84,80 84,104Z" fill="#b49cff" ${st}/><path d="M50,74 L46,104 M50,74 L54,104" stroke="#fff3a0" stroke-width="2"/><path d="${stern5(30, 92, 3)}" fill="#fff3a0"/><path d="${stern5(70, 88, 3.5)}" fill="#fff3a0"/>`;
      break;
  }
  const haare = ["katze", "helm", "pirat", "fluegel", "pilz", "hexe", "krone", "raum", "diadem"].includes(b.hut) ? "" :
    `<path d="M24,54 C22,30 36,24 50,24 C64,24 78,30 76,54 C70,40 60,36 50,38 C40,36 30,40 24,54Z" fill="${haar}" ${st}/>`;
  const kopf = `<ellipse cx="50" cy="54" rx="26" ry="25" fill="url(#${id}h)" ${st}/>
    <ellipse cx="24" cy="56" rx="4" ry="6" fill="url(#${id}h)" ${st} stroke-width="2"/><ellipse cx="76" cy="56" rx="4" ry="6" fill="url(#${id}h)" ${st} stroke-width="2"/>`;
  const gesicht = `<ellipse cx="41" cy="54" rx="4.2" ry="5" fill="${augenFarbe}"/><ellipse cx="59" cy="54" rx="4.2" ry="5" fill="${augenFarbe}"/>
    <circle cx="42.3" cy="52.4" r="1.7" fill="#fff"/><circle cx="60.3" cy="52.4" r="1.7" fill="#fff"/>
    <ellipse cx="33" cy="63" rx="5.5" ry="3.2" fill="#ff8fb0" opacity=".55"/><ellipse cx="67" cy="63" rx="5.5" ry="3.2" fill="#ff8fb0" opacity=".55"/>
    <path d="M43,65 Q50,72 57,65" fill="none" stroke="${TINTE}" stroke-width="2.8" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 100 100" class="heldBild"><defs>${defs}</defs>
    <circle cx="50" cy="50" r="47" fill="url(#${id}g)"/>
    <g clip-path="url(#${id}c)"><circle cx="30" cy="22" r="26" fill="#fff" opacity=".18"/>${hinten}${koerper}${kopf}${haare}${gesicht}${gesichtExtra}${kopfDeko}</g>
    <circle cx="50" cy="50" r="46.5" fill="none" stroke="${TINTE}" stroke-width="3"/></svg>`;
}

// =====================================================
//  5. Landschaften
// =====================================================
//  Eine Landschaft besteht aus Schichten, von hinten nach vorn:
//    Himmel mit Licht (Sonne/Mond) → Wolken → Ferne (blass) → Mitte → Dunst → Vordergrund-Boden mit Deko
//  Je weiter hinten, desto blasser und bläulicher (so wirkt es tief – "Luftperspektive").
//
// Für jede Landschaft: welche Art Ferne, Mitte und Boden sie hat und wie das Licht ist
const SZENE = {
  blume:    { ferne: "#b9e3c8", mitte: "#8fdc78", boden: ["#7ccf5e", "#5bb648"], licht: "sonne", wolken: true },
  pilz:     { ferne: "#9ccbb0", mitte: "#5fae68", boden: ["#4f9a55", "#3c8045"], licht: "strahlen", wolken: false },
  lolli:    { ferne: "#ffd3ea", mitte: "#ffaad4", boden: ["#ff97c8", "#f57ab5"], licht: "sonne", wolken: true },
  kristall: { ferne: "#7b6fb8", mitte: "#5e529e", boden: ["#4c4285", "#3b336b"], licht: "hoehle", wolken: false },
  muschel:  { ferne: "#7fd3f0", mitte: "#ffe7b0", boden: ["#ffe0a0", "#f2c879"], licht: "sonne", wolken: true },
  schilf:   { ferne: "#b6c4cf", mitte: "#87a08e", boden: ["#6e8c78", "#56725f"], licht: "nebel", wolken: false },
  turm:     { ferne: "#d8ecff", mitte: "#ffffff", boden: ["#f4f9ff", "#dcebfb"], licht: "sonne", wolken: true },
  lava:     { ferne: "#c9705a", mitte: "#9a4c40", boden: ["#7a3f38", "#5e2f2b"], licht: "glut", wolken: false },
  tanne:    { ferne: "#e2f3ff", mitte: "#f6fbff", boden: ["#f0f8ff", "#d4e9f6"], licht: "sonne", wolken: true },
  stern:    { ferne: "#4d4a99", mitte: "#3f418a", boden: ["#35387a", "#272a5e"], licht: "mond", wolken: false },
  wabe:     { ferne: "#f5d98a", mitte: "#f2c94c", boden: ["#e8b93a", "#d49a26"], licht: "sonne", wolken: true },
  klotz:    { ferne: "#bfe0ff", mitte: "#ffd6e8", boden: ["#8fd0ff", "#6fbcf2"], licht: "sonne", wolken: true },
  koralle:  { ferne: "#2f9cc0", mitte: "#f0d08a", boden: ["#f5d58f", "#e3bb6f"], licht: "strahlen", wolken: false },
  laub:     { ferne: "#f0b77a", mitte: "#e2954a", boden: ["#d9863d", "#bf6c2c"], licht: "sonne", wolken: true },
  regenbogen: { ferne: "#e6d8ff", mitte: "#c6f5dc", boden: ["#a8f0c8", "#86e0b4"], licht: "sonne", wolken: true },
};
// Die ganze Landschaft Nr. index als SVG
function landschaftSvg(index) {
  const L = LANDSCHAFTEN[index % LANDSCHAFTEN.length], Z = SZENE[L.deko], r = zufall(index * 131 + 7), id = "l" + (++grafikNr);
  const H = L.himmel;
  let s = `<defs>
    <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${H[0]}"/><stop offset=".7" stop-color="${H[1]}"/><stop offset="1" stop-color="${heller(H[1], 0.3)}"/></linearGradient>
    <radialGradient id="${id}g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset=".35" stop-color="#fff3b0" stop-opacity=".45"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${Z.ferne}"/><stop offset="1" stop-color="${farbeMisch(Z.ferne, H[1], 0.35)}"/></linearGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${Z.mitte}"/><stop offset="1" stop-color="${dunkler(Z.mitte, 0.12)}"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${Z.boden[0]}"/><stop offset="1" stop-color="${Z.boden[1]}"/></linearGradient>
    <radialGradient id="${id}p" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${H[1]}" stop-opacity="0"/><stop offset="1" stop-color="${H[1]}" stop-opacity=".55"/></linearGradient>
  </defs>
  <rect width="1000" height="560" fill="url(#${id}h)"/>`;
  // Licht
  if (Z.licht === "sonne") s += `<circle cx="820" cy="120" r="170" fill="url(#${id}g)"/><circle cx="820" cy="120" r="48" fill="#fff6c2"/><circle cx="820" cy="120" r="40" fill="#fffbe6"/>`;
  if (Z.licht === "mond") { s += `<circle cx="800" cy="120" r="160" fill="url(#${id}g)" opacity=".5"/><circle cx="800" cy="120" r="56" fill="#fff6d6"/><circle cx="782" cy="108" r="10" fill="#f0e2b8" opacity=".7"/><circle cx="820" cy="140" r="7" fill="#f0e2b8" opacity=".7"/><circle cx="812" cy="98" r="5" fill="#f0e2b8" opacity=".7"/>`; }
  if (Z.licht === "glut") s += `<circle cx="500" cy="560" r="520" fill="url(#${id}g)" opacity=".55"/>`;
  if (Z.licht === "strahlen") for (let i = 0; i < 5; i++) s += `<path d="M${640 + i * 70},0 L${520 + i * 90},560 L${560 + i * 90},560 L${680 + i * 70},0Z" fill="#fffbe0" opacity=".12"/>`;
  if (Z.licht === "nebel") s += `<circle cx="760" cy="130" r="44" fill="#fffdf0" opacity=".7"/>`;
  if (Z.licht === "mond" || Z.licht === "hoehle") for (let i = 0; i < 60; i++) { const x = r() * 1000, y = r() * 320, g = 0.8 + r() * 2.2; s += i % 7 === 0 ? `<path d="${stern5(x, y, g * 2.6, 0.4)}" fill="#fff8d6" class="blinken" style="animation-delay:${(r() * 3).toFixed(2)}s"/>` : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(g * 0.7).toFixed(1)}" fill="#fff" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`; }
  // Wolken (zwei Töne)
  if (Z.wolken) for (let i = 0; i < 5; i++) {
    const x = r() * 1000, y = 50 + r() * 150, g = 0.6 + r() * 0.7;
    s += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${g.toFixed(2)})" class="wolke" style="animation-duration:${(60 + r() * 60).toFixed(0)}s"><path d="M-70,20 C-80,0 -56,-14 -40,-6 C-36,-30 0,-36 12,-14 C24,-30 56,-24 56,-2 C76,-4 82,20 64,24Z" fill="#fff"/><path d="M-70,20 C-60,12 -40,16 -30,22 C-10,14 20,16 30,22 C44,14 60,16 64,24Z" fill="${farbeMisch("#ffffff", H[0], 0.35)}"/></g>`;
  }
  // Ferne
  s += fernSchicht(L.deko, id, r);
  // Mitte
  s += `<path d="M0,370 C120,330 220,350 330,340 C460,326 560,356 690,344 C800,334 900,350 1000,336 V560 H0Z" fill="url(#${id}m)"/>`;
  for (let i = 0; i < 7; i++) s += deko(L.deko, 30 + i * 150 + r() * 60, 360 + r() * 18, 0.55 + r() * 0.25, r, 0.35);
  // Dunst zwischen Mitte und Vordergrund (Luftperspektive)
  s += `<rect y="300" width="1000" height="110" fill="url(#${id}d)"/>`;
  // Vordergrund-Boden mit Bühnenlicht in der Mitte
  s += `<path d="M0,420 C200,392 360,404 500,404 C660,404 820,390 1000,412 V560 H0Z" fill="url(#${id}b)"/>`;
  s += `<path d="M0,420 C200,392 360,404 500,404 C660,404 820,390 1000,412" fill="none" stroke="${heller(Z.boden[0], 0.35)}" stroke-width="5" opacity=".8"/>`;
  s += `<ellipse cx="500" cy="470" rx="260" ry="46" fill="url(#${id}p)"/>`;
  s += bodenDetails(L.deko, r);
  for (const x of [190 + r() * 60, 750 + r() * 60]) s += deko(L.deko, x, 470 + r() * 30, 1.1 + r() * 0.3, r, 0);
  return `<svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMax slice">${s}</svg>`;
}
// Die blasse Schicht ganz hinten (Berge, Türme, Korallen, ...). r = Zufall mit festem Startwert
function fernSchicht(art, id, r) {
  const f = `fill="url(#${id}f)"`;
  switch (art) {
    case "blume": case "muschel": case "tanne": {
      if (art === "muschel") return `<rect y="300" width="1000" height="80" fill="#5ec3ea"/><path d="M0,300 H1000" stroke="#c9f1ff" stroke-width="3"/>${[...Array(8)].map((_, i) => `<path d="M${i * 130 + 20},${322 + (i % 3) * 14} q14,-8 28,0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`).join("")}<g opacity=".8"><path d="M690,300 C700,286 740,284 760,300Z" fill="#c9a77a"/><path d="M722,290 C716,270 724,252 734,240 M734,240 c-12,-2 -22,4 -26,10 M734,240 c10,-4 22,0 26,8 M734,240 c-4,-10 -14,-14 -22,-12" stroke="#4f9a55" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
      const spitz = art === "tanne";
      let p = `<path d="M0,330 ${spitz ? "L90,210 L170,300 L270,170 L380,300 L470,220 L560,310 L660,180 L780,300 L870,230 L1000,320" : "C120,250 220,260 320,300 C420,230 560,240 650,300 C760,250 880,250 1000,300"} V560 H0Z" ${f}/>`;
      if (spitz) p += [[90, 210], [270, 170], [660, 180], [870, 230]].map(([x, y]) => `<path d="M${x - 26},${y + 34} L${x},${y} L${x + 26},${y + 34} L${x + 12},${y + 28} L${x},${y + 38} L${x - 12},${y + 28}Z" fill="#fff"/>`).join("");
      else p += [...Array(9)].map((_, i) => { const x = 60 + i * 110 + r() * 40, y = 290 + r() * 20; return `<g opacity=".75"><rect x="${x - 3}" y="${y}" width="6" height="22" fill="${dunkler("#b9e3c8", 0.25)}"/><circle cx="${x}" cy="${y - 6}" r="${12 + r() * 6}" fill="${dunkler("#b9e3c8", 0.12)}"/></g>`; }).join("");
      return p;
    }
    case "pilz": return `<path d="M0,330 C150,300 300,320 500,300 C700,290 850,320 1000,300 V560 H0Z" ${f}/>` + [[120, 190, 70], [340, 230, 50], [690, 170, 90], [900, 240, 50]].map(([x, y, g]) => `<g opacity=".55"><rect x="${x - g * 0.18}" y="${y}" width="${g * 0.36}" height="${330 - y}" fill="#d9eadf"/><path d="M${x - g},${y + 8} C${x - g},${y - g * 0.8} ${x + g},${y - g * 0.8} ${x + g},${y + 8}Z" fill="#e88a8a"/></g>`).join("");
    case "lolli": return `<path d="M0,330 C80,220 180,220 250,300 C320,200 450,200 520,300 C600,230 700,220 760,290 C840,210 940,220 1000,300 V560 H0Z" ${f}/>`;
    case "kristall": return `<path d="M0,0 H1000 V90 L940,60 L900,130 L850,70 L780,150 L720,60 L640,110 L560,50 L500,140 L430,60 L360,120 L280,50 L220,140 L150,70 L80,120 L0,60Z" fill="#3b336b"/>` +
      `<path d="M0,340 C150,300 300,330 500,310 C700,300 850,330 1000,310 V560 H0Z" ${f}/>` + [[150, 300], [420, 280], [760, 290]].map(([x, y]) => `<g opacity=".7"><path d="M${x - 30},${y + 30} L${x - 14},${y - 60} L${x},${y - 80} L${x + 10},${y - 50} L${x + 26},${y + 30}Z" fill="#b48fff"/><path d="M${x},${y - 80} L${x + 10},${y - 50} L${x + 26},${y + 30} L${x},${y + 30}Z" fill="#8f6fd8"/></g>`).join("");
    case "schilf": return `<path d="M0,330 C200,310 400,320 600,310 C800,300 900,320 1000,310 V560 H0Z" ${f}/>` + [[140, 230], [520, 250], [860, 220]].map(([x, y]) => `<path d="M${x},330 V${y} M${x},${y + 30} l-30,-24 M${x},${y + 40} l26,-30 M${x - 24},${y + 8} l-10,-12" stroke="#93a39a" stroke-width="7" stroke-linecap="round" fill="none" opacity=".75"/>`).join("") +
      [...Array(3)].map((_, i) => `<rect y="${280 + i * 40}" width="1000" height="22" rx="11" fill="#fff" opacity=".28" class="nebelband" style="animation-delay:-${i * 7}s"/>`).join("");
    case "turm": return `<g opacity=".9"><path d="M300,330 C300,290 360,280 380,300 C400,260 470,260 490,300 C520,280 580,290 580,330Z" fill="#fff"/><rect x="380" y="180" width="40" height="120" fill="#e9f1ff"/><path d="M372,180 L400,120 L428,180Z" fill="#8fb8ff"/><rect x="440" y="150" width="54" height="150" fill="#f4f8ff"/><path d="M432,150 L467,80 L502,150Z" fill="#ff9fcf"/><rect x="510" y="200" width="36" height="100" fill="#e9f1ff"/><path d="M502,200 L528,150 L554,200Z" fill="#8fb8ff"/><rect x="458" y="190" width="18" height="26" rx="9" fill="#8fb8ff"/></g>` +
      `<path d="M0,340 C100,300 200,330 300,320 C450,300 600,330 760,310 C860,300 940,320 1000,310 V560 H0Z" ${f}/>`;
    case "lava": return `<path d="M0,330 L200,320 L360,170 L420,150 L480,170 L640,320 L1000,330 V560 H0Z" ${f}/><path d="M392,158 L420,150 L448,158 L430,190 L438,230 L420,210 L404,240 L410,196Z" fill="#ff8a3d"/>` +
      [...Array(4)].map((_, i) => `<circle cx="${420 + (i - 1.5) * 18}" cy="${120 - i * 26}" r="${16 + i * 7}" fill="#8f6f70" opacity="${0.5 - i * 0.08}" class="rauch" style="animation-delay:-${i * 1.5}s"/>`).join("");
    case "wabe": return `<path d="M0,330 C140,270 260,280 380,310 C500,260 640,262 760,306 C860,270 940,276 1000,300 V560 H0Z" ${f}/>` +
      [[150, 250], [520, 232], [860, 256]].map(([x, y]) => `<g opacity=".7"><path d="M${x - 44},${y + 60} C${x - 50},${y + 10} ${x - 30},${y - 34} ${x},${y - 36} C${x + 30},${y - 34} ${x + 50},${y + 10} ${x + 44},${y + 60}Z" fill="#f7c95a"/>${[0, 1, 2, 3].map(i => `<path d="M${x - 46 + i * 4},${y + 46 - i * 20} H${x + 46 - i * 4}" stroke="#d99a2a" stroke-width="5"/>`).join("")}<ellipse cx="${x}" cy="${y + 40}" rx="10" ry="8" fill="#8a5a2a"/></g>`).join("") +
      [...Array(14)].map((_, i) => { const x = 40 + i * 72, y = 60 + (i % 3) * 52; return `<path d="${sechseck(x, y, 22)}" fill="none" stroke="#fff4c4" stroke-width="4" opacity=".55"/>`; }).join("");
    case "klotz": return `<rect y="180" width="1000" height="160" fill="#ffe3ef"/>${[...Array(22)].map((_, i) => `<circle cx="${(i % 11) * 95 + 30 + (i > 10 ? 47 : 0)}" cy="${215 + (i > 10 ? 60 : 0)}" r="9" fill="#ffc4dc"/>`).join("")}<path d="M0,180 H1000" stroke="#ffb3d1" stroke-width="6"/>` +
      [[150, 3], [480, 2], [800, 4]].map(([x, n]) => [...Array(n)].map((_, i) => { const c = ["#ff8f8f", "#8fc4ff", "#ffe27a", "#9be38a"][(i + x) % 4]; return `<g opacity=".85"><rect x="${x - 30 + (i % 2) * 8}" y="${300 - (i + 1) * 56}" width="60" height="56" rx="6" fill="${c}"/><rect x="${x - 18 + (i % 2) * 8}" y="${300 - (i + 1) * 56 + 12}" width="36" height="32" rx="4" fill="#fff" opacity=".55"/></g>`; }).join("")).join("") +
      `<path d="M0,340 C200,320 400,330 600,318 C800,308 900,330 1000,320 V560 H0Z" ${f}/>`;
    case "koralle": return `<path d="M0,0 H1000 V40 C800,60 600,30 400,52 C250,68 120,40 0,56Z" fill="#7fd6ee" opacity=".55"/>` +
      [...Array(6)].map((_, i) => `<path d="M${i * 180 + 30},70 q20,-14 40,0 q20,14 40,0" stroke="#d8f6ff" stroke-width="3" fill="none" opacity=".6"/>`).join("") +
      `<path d="M0,320 L80,240 L160,300 L260,200 L360,290 L470,240 L560,300 L680,220 L780,300 L880,230 L1000,300 V560 H0Z" ${f}/>` +
      [[120, 3], [430, 4], [740, 3], [930, 2]].map(([x, n]) => [...Array(n)].map((_, i) => `<path d="M${x + i * 16},320 C${x + i * 16 - 14},${270 - i * 6} ${x + i * 16 + 14},${240 - i * 8} ${x + i * 16},${200 - i * 10}" stroke="#3f9a7a" stroke-width="7" fill="none" stroke-linecap="round" opacity=".55" class="seegras"/>`).join("")).join("");
    case "laub": return `<path d="M0,330 C150,280 300,290 450,312 C600,276 760,280 1000,306 V560 H0Z" ${f}/>` +
      [...Array(9)].map((_, i) => { const x = 50 + i * 115 + r() * 30, y = 270 + r() * 30, g = 34 + r() * 18, c = ["#e8743a", "#f2a23d", "#d9503d", "#f5c04a"][i % 4]; return `<g opacity=".7"><rect x="${x - 4}" y="${y}" width="8" height="${330 - y}" fill="#a0603a"/><circle cx="${x}" cy="${y - g * 0.4}" r="${g}" fill="${c}"/><circle cx="${x - g * 0.6}" cy="${y}" r="${g * 0.6}" fill="${c}"/><circle cx="${x + g * 0.6}" cy="${y + 2}" r="${g * 0.62}" fill="${c}"/></g>`; }).join("");
    case "regenbogen": return [["#ff8fa3", 0], ["#ffb36b", 1], ["#ffe27a", 2], ["#9be38a", 3], ["#8fc4ff", 4], ["#c79bff", 5]].map(([c, i]) => `<path d="M${120 + i * 22},360 A${380 - i * 22},${300 - i * 22} 0 0 1 ${880 - i * 22},360" fill="none" stroke="${c}" stroke-width="22" opacity=".8"/>`).join("") +
      [[120, 340], [880, 340]].map(([x, y]) => `<g fill="#fff"><circle cx="${x - 40}" cy="${y}" r="34"/><circle cx="${x}" cy="${y - 22}" r="42"/><circle cx="${x + 42}" cy="${y}" r="32"/></g>`).join("") +
      `<path d="M0,350 C150,320 300,336 500,326 C700,316 850,336 1000,326 V560 H0Z" ${f}/>`;
    case "stern": return `<path d="M0,340 C150,320 300,330 500,320 C700,310 850,330 1000,320 V560 H0Z" ${f}/>` + [[170, 250, 56], [600, 236, 64]].map(([x, y, g]) => `<g class="schweben"><path d="M${x - g},${y} C${x - g},${y - 14} ${x + g},${y - 14} ${x + g},${y} C${x + g * 0.5},${y + g * 0.9} ${x - g * 0.5},${y + g * 0.9} ${x - g},${y}Z" fill="#5a5aa8"/><path d="M${x - g},${y} C${x - g},${y - 14} ${x + g},${y - 14} ${x + g},${y}" fill="#6fc28a"/><path d="${stern5(x, y - 24, 9)}" fill="#fff3a0"/></g>`).join("");
  }
  return "";
}
// Kleinigkeiten auf dem Vordergrund-Boden (Steine, Gras, ...)
function bodenDetails(art, r) {
  let s = "";
  const farbe = { blume: "#4fa64a", pilz: "#3f8a4a", lolli: "#ff7eb6", kristall: "#7a6fc8", muschel: "#e6b867", schilf: "#5d7a46", turm: "#cfe2f8", lava: "#ff8a3d", tanne: "#c6dff0", stern: "#7f86e0", wabe: "#b9801f", klotz: "#ffffff", koralle: "#ffb3c7", laub: "#e8743a", regenbogen: "#ffffff" }[art];
  for (let i = 0; i < 26; i++) {
    const x = r() * 1000, y = 430 + r() * 120;
    if (art === "lava") s += `<path d="M${x.toFixed(0)},${y.toFixed(0)} q12,-4 24,2" stroke="${farbe}" stroke-width="3" fill="none" opacity=".7" class="gluehen"/>`;
    else if (art === "laub") { const c = ["#e8743a", "#f5c04a", "#d9503d"][i % 3]; s += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="7" ry="4" fill="${c}" opacity=".9" transform="rotate(${(r() * 180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; }
    else if (art === "klotz") s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3.5" fill="#fff" opacity=".6"/>`;
    else if (art === "wabe") s += `<path d="${sechseck(0, 0, 7)}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})" fill="none" stroke="${farbe}" stroke-width="2" opacity=".55"/>`;
    else if (art === "koralle" || art === "regenbogen") s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5 + r() * 2.5).toFixed(1)}" fill="${art === "koralle" ? ["#ffb3c7", "#fff", "#ffd38f"][i % 3] : ["#ff9fcf", "#9fd6ff", "#fff3a0"][i % 3]}" opacity=".8"/>`;
    else if (art === "tanne" || art === "turm") s += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(8 + r() * 10).toFixed(0)}" ry="3" fill="${farbe}" opacity=".7"/>`;
    else if (art === "stern" || art === "kristall") s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5 + r() * 2).toFixed(1)}" fill="#fff8d6" opacity=".7"/>`;
    else if (art === "muschel") s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5 + r() * 2).toFixed(1)}" fill="${farbe}" opacity=".7"/>`;
    else s += `<path d="M${x.toFixed(0)},${y.toFixed(0)} l-4,-10 M${x.toFixed(0)},${y.toFixed(0)} l1,-13 M${x.toFixed(0)},${y.toFixed(0)} l6,-9" stroke="${farbe}" stroke-width="3" stroke-linecap="round" opacity=".85"/>`;
  }
  return s;
}
// Ein Deko-Ding (Blume, Pilz, Lolli, Kristall, ...) an Stelle x, y in Größe g. dunst = blasser (weiter hinten)
function deko(art, x, y, g, r, dunst) {
  const t = `transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${g.toFixed(2)})"`, k = `stroke="${TINTE}" stroke-width="${dunst ? 0 : 2.5}" stroke-linejoin="round"`;
  const op = dunst ? `opacity="${(1 - dunst).toFixed(2)}"` : "";
  switch (art) {
    case "blume": { const fb = ["#ffd84d", "#ff9fce", "#ffffff", "#c9a7ff"][Math.floor(r() * 4)]; return `<g ${t} ${op}><path d="M0,0 Q-3,-20 0,-38" stroke="#3f9a3f" stroke-width="4" fill="none"/><path d="M0,-16 q-14,-6 -18,4 q12,4 18,-4Z" fill="#5cc46a" ${k}/>${[0, 72, 144, 216, 288].map(w => `<ellipse cx="0" cy="-48" rx="7" ry="10" fill="${fb}" ${k} transform="rotate(${w} 0 -38)"/>`).join("")}<circle cy="-38" r="6.5" fill="#ff9f43" ${k}/></g>`; }
    case "pilz": return `<g ${t} ${op}><path d="M-8,0 C-10,-14 -6,-30 -6,-34 L6,-34 C6,-30 10,-14 8,0Z" fill="#fff3e0" ${k}/><path d="M-30,-30 C-30,-62 30,-62 30,-30 Q0,-22 -30,-30Z" fill="#ff5d5d" ${k}/><circle cx="-12" cy="-44" r="5" fill="#fff"/><circle cx="10" cy="-48" r="4" fill="#fff"/><circle cx="18" cy="-36" r="3" fill="#fff"/></g>`;
    case "lolli": return `<g ${t} ${op}><rect x="-2.5" y="-52" width="5" height="52" fill="#fff" ${k} stroke-width="${dunst ? 0 : 1.5}"/><circle cy="-62" r="20" fill="${["#ff7eb6", "#7ec8ff", "#b47eff"][Math.floor(r() * 3)]}" ${k}/><path d="M0,-62 m-12,0 a12,12 0 1,1 12,12 a7,7 0 1,1 -5,-9" stroke="#fff" stroke-width="4" fill="none"/></g>`;
    case "kristall": { const c = ["#9ff0ff", "#d7a8ff", "#a8ffd8"][Math.floor(r() * 3)]; return `<g ${t} ${op}><path d="M-16,0 L-10,-50 L0,-66 L10,-50 L16,0Z" fill="${c}" ${k}/><path d="M0,-66 L10,-50 L16,0 L0,0Z" fill="${dunkler(c, 0.2)}"/><path d="M8,0 L16,-32 L24,-38 L28,0Z" fill="${heller(c, 0.2)}" ${k}/><path d="M-6,-46 L-6,-8" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>`; }
    case "muschel": return `<g ${t} ${op}><path d="M-20,0 C-22,-34 22,-34 20,0 Q0,6 -20,0Z" fill="${["#ffb3c7", "#ffd9a8", "#fff"][Math.floor(r() * 3)]}" ${k}/><path d="M-10,0 L-5,-26 M0,1 V-29 M10,0 L5,-26" stroke="${TINTE}" stroke-width="2" opacity=".5"/></g>`;
    case "schilf": return `<g ${t} ${op}><path d="M0,0 Q-2,-40 0,-64 M-10,0 Q-14,-30 -12,-48 M10,0 Q12,-34 12,-54" stroke="#5d7a46" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="-5" y="-80" width="10" height="22" rx="5" fill="#8a5a3a" ${k}/><rect x="7" y="-70" width="9" height="18" rx="4.5" fill="#8a5a3a" ${k}/></g>`;
    case "turm": return `<g ${t} ${op}><g fill="#fff" ${k}><circle cx="-20" cy="-8" r="16"/><circle cx="0" cy="-18" r="20"/><circle cx="22" cy="-8" r="15"/></g><path d="M-34,0 H36" stroke="#fff" stroke-width="8"/></g>`;
    case "lava": return `<g ${t} ${op}><path d="M-26,0 L-14,-34 L-2,-40 L12,-30 L24,0Z" fill="#6e3a35" ${k}/><path d="M-6,-38 q4,14 -2,24 q10,-8 8,-22" fill="#ff8a3d" class="gluehen"/></g>`;
    case "tanne": return `<g ${t} ${op}><rect x="-5" y="-14" width="10" height="14" fill="#8a5a3a" ${k}/><path d="M-30,-14 L0,-60 L30,-14Z" fill="#3f8a6a" ${k}/><path d="M-22,-40 L0,-82 L22,-40Z" fill="#4f9a7a" ${k}/><path d="M-12,-64 L0,-82 L12,-64 L4,-66 L0,-60 L-4,-66Z" fill="#fff"/><path d="M-26,-16 L-14,-24 L-6,-16 L4,-24 L14,-16 L26,-18" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
    case "wabe": return `<g ${t} ${op}><path d="M-26,0 C-30,-30 -18,-52 0,-54 C18,-52 30,-30 26,0Z" fill="#f7c95a" ${k}/>${[0, 1, 2].map(i => `<path d="M${-26 + i * 2},${-14 - i * 13} H${26 - i * 2}" stroke="#c98a1f" stroke-width="3"/>`).join("")}<ellipse cx="0" cy="-8" rx="6" ry="5" fill="#6e4520"/><g transform="translate(20 -50)"><ellipse rx="7" ry="5.5" fill="#ffd23d" ${k} stroke-width="${dunst ? 0 : 1.5}"/><path d="M-2,-5 v10 M2,-5 v10" stroke="${TINTE}" stroke-width="2"/><ellipse cx="-2" cy="-7" rx="4" ry="3" fill="#fff" opacity=".85"/></g></g>`;
    case "klotz": { const c = ["#ff8f8f", "#8fc4ff", "#ffe27a", "#9be38a"], a = Math.floor(r() * 4), bu = "ABCSTAR"[Math.floor(r() * 7)]; return `<g ${t} ${op}><rect x="-22" y="-40" width="40" height="40" rx="5" fill="${c[a]}" ${k}/><text x="-2" y="-12" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="24" fill="#fff" stroke="${TINTE}" stroke-width="${dunst ? 0 : 1.5}">${bu}</text><rect x="-10" y="-72" width="32" height="32" rx="4" fill="${c[(a + 1) % 4]}" ${k}/><path d="M6,-64 L12,-50 H0Z" fill="#fff" opacity=".8"/></g>`; }
    case "koralle": {   // verzweigte Koralle mit runden Spitzen, daneben Seegras
      const c = ["#ff8fa3", "#ffb36b", "#c79bff"][Math.floor(r() * 3)];
      const aeste = "M0,0 C-2,-16 -4,-24 -12,-34 M-12,-34 C-20,-42 -26,-48 -28,-62 M-12,-34 C-8,-46 -10,-56 -6,-68 M0,-8 C8,-20 14,-26 16,-40 M16,-40 C24,-48 28,-56 28,-70 M16,-40 C12,-50 12,-60 14,-74";
      const spitzen = [[-28, -62], [-6, -68], [28, -70], [14, -74]];
      return `<g ${t} ${op}><path d="M30,0 C24,-20 40,-34 32,-56 M38,0 C36,-14 48,-24 44,-40" stroke="#3f9a7a" stroke-width="5" fill="none" stroke-linecap="round" class="seegras"/>
        ${dunst ? "" : `<path d="${aeste}" stroke="${TINTE}" stroke-width="13" fill="none" stroke-linecap="round"/>${spitzen.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${TINTE}"/>`).join("")}`}
        <path d="${aeste}" stroke="${c}" stroke-width="8" fill="none" stroke-linecap="round"/>${spitzen.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${heller(c, 0.35)}"/>`).join("")}
        <path d="M-9,-30 C-15,-38 -20,-44 -22,-54" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".6"/></g>`;
    }
    case "laub": {   // Herbstbaum: Stamm mit drei Laubkugeln
      const c = ["#e8743a", "#f2a23d", "#d9503d", "#f5c04a"][Math.floor(r() * 4)], c2 = dunkler(c, 0.12);
      return `<g ${t} ${op}><path d="M-4,-36 L-16,-50 M4,-36 L16,-52" stroke="${dunst ? "#8a5a3a" : TINTE}" stroke-width="${dunst ? 5 : 8}" stroke-linecap="round"/><path d="M-4,-36 L-16,-50 M4,-36 L16,-52" stroke="#8a5a3a" stroke-width="4.5" stroke-linecap="round"/><path d="M-8,0 C-6,-14 -6,-28 -5,-40 L5,-40 C6,-28 6,-14 8,0Z" fill="#8a5a3a" ${k}/>
        <circle cx="-22" cy="-50" r="20" fill="${c2}" ${k}/><circle cx="22" cy="-52" r="21" fill="${c2}" ${k}/><circle cx="0" cy="-70" r="26" fill="${c}" ${k}/>
        <path d="M-14,-80 Q-6,-90 6,-88" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/><circle cx="-24" cy="-54" r="3" fill="#fff" opacity=".35"/></g>`;
    }
    case "regenbogen": return `<g ${t} ${op}>${["#ff8fa3", "#ffe27a", "#8fc4ff"].map((c, i) => `<path d="M${-26 + i * 7},-14 A${26 - i * 7},${26 - i * 7} 0 0 1 ${26 - i * 7},-14" fill="none" stroke="${c}" stroke-width="7"/>`).join("")}<g fill="#fff" ${k}><circle cx="-26" cy="-12" r="11"/><circle cx="26" cy="-12" r="11"/></g><path d="M-36,-4 H36" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>`;
    case "stern": return `<g ${t} ${op}><path d="M0,0 Q-2,-24 0,-44" stroke="#8f86d6" stroke-width="4" fill="none"/><path d="M0,-22 q-12,-4 -14,4 q8,2 14,-4Z" fill="#7f86e0"/><path d="${stern5(0, -56, 14)}" fill="#fff3a0" ${k} class="leucht"/></g>`;
  }
  return "";
}

// Teilchen-Art je Landschaft (für die schwebende Ebene über der Landschaft)
const TEILCHEN = { wabe: "pollen", klotz: "konfetti", koralle: "blasen", laub: "blaetter", regenbogen: "glitzer", blume: "pollen", pilz: "sporen", lolli: "glitzer", kristall: "glitzer", muschel: "blasen", schilf: "gluehwurm", turm: "federn", lava: "funken", tanne: "schnee", stern: "glitzer" };
