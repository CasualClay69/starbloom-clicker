"use strict";
// =====================================================
//  STARBLOOM CLICKER – gezeichnete Icons (ein Stil: gefüllt, 2-px-Kontur in Tinte, Lichtkante oben links)
//  ICON(name) → SVG-Text. Größe bestimmt das CSS (.ic { width: 1em; height: 1em }).
//
//  Aufbau:
//    ICONS    – Liste aller Bilder. Jedes ist eine kleine Funktion, die eine Nummer (id) bekommt,
//               damit Farbverläufe von zwei gleichen Icons auf einer Seite sich nicht stören.
//    ICON()   – baut aus einem Namen das fertige <svg> mit Rahmen 32×32
//    FLAGGEN  – Landesfahnen für die Sprachwahl
//  Ein neues Icon: in ICONS einen Eintrag ergänzen (Zeichenfläche 0–32, Kontur in ICON_TINTE).
// =====================================================
const ICON_TINTE = "#3b2340";
let iconNr = 0;
const ICONS = {
  muenze: id => `<defs><radialGradient id="${id}a" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff6b8"/><stop offset=".45" stop-color="#ffd23d"/><stop offset="1" stop-color="#e59a12"/></radialGradient></defs>
    <circle cx="16" cy="16" r="13" fill="url(#${id}a)" stroke="${ICON_TINTE}" stroke-width="2"/>
    <circle cx="16" cy="16" r="9" fill="none" stroke="#c97c0a" stroke-width="1.6" opacity=".8"/>
    <path d="M16 10.2l1.7 3.5 3.8.5-2.8 2.6.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.6 3.8-.5z" fill="#fff3a6" stroke="#c97c0a" stroke-width="1" stroke-linejoin="round"/>`,
  bluete: id => `<defs><radialGradient id="${id}a" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#fff0f7"/><stop offset=".55" stop-color="#ff9fcf"/><stop offset="1" stop-color="#e2509a"/></radialGradient></defs>
    <g stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round" fill="url(#${id}a)">${[0, 72, 144, 216, 288].map(w => `<ellipse cx="16" cy="8.5" rx="5" ry="7" transform="rotate(${w} 16 16)"/>`).join("")}</g>
    <path d="M16 11.5l1.4 2.9 3.2.4-2.3 2.2.6 3.1-2.9-1.5-2.9 1.5.6-3.1-2.3-2.2 3.2-.4z" fill="#ffe14d" stroke="${ICON_TINTE}" stroke-width="1.4" stroke-linejoin="round"/>`,
  schwert: id => `<path d="M23.5 4.5l4 0 0 4L14 22l-4-4z" fill="#e8eef8" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M24.5 6.5L12.5 18.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
    <path d="M7 15.5l9.5 9.5" stroke="${ICON_TINTE}" stroke-width="6.5" stroke-linecap="round"/><path d="M7 15.5l9.5 9.5" stroke="#ffc93d" stroke-width="3" stroke-linecap="round"/>
    <path d="M6 26l3.5-3.5" stroke="${ICON_TINTE}" stroke-width="6" stroke-linecap="round"/><path d="M6 26l3.5-3.5" stroke="#b9734a" stroke-width="2.6" stroke-linecap="round"/>`,
  faust: id => `<defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0c2"/><stop offset="1" stop-color="#f2a97a"/></linearGradient></defs>
    <path d="M8 13.5c0-2.6 1.8-4 3.8-4h9.6c2.6 0 4.6 2 4.6 4.6v5.4c0 4.6-3.6 8-8.2 8h-2.3C11.3 27.5 8 24.4 8 20.3z" fill="url(#${id}a)" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M12.2 9.6v5.2M16.4 9.6v5.2M20.6 9.6v5.2" stroke="${ICON_TINTE}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M8 16.5c2.5-.5 5 .3 6 2.4" fill="none" stroke="${ICON_TINTE}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M4 7l2.5 2.5M8.5 3.5l.8 3.3M2.5 12.5l3.2.4" stroke="#ff9f1a" stroke-width="2" stroke-linecap="round"/>`,
  zahnrad: id => `<path d="M14 3h4l.8 3.4 2.6 1.1 3-1.8 2.9 2.9-1.8 3 1.1 2.6L30 14v4l-3.4.8-1.1 2.6 1.8 3-2.9 2.9-3-1.8-2.6 1.1L18 30h-4l-.8-3.4-2.6-1.1-3 1.8-2.9-2.9 1.8-3-1.1-2.6L2 18v-4l3.4-.8 1.1-2.6-1.8-3 2.9-2.9 3 1.8 2.6-1.1z" fill="#b8c7e8" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="16" cy="16" r="4.5" fill="#fff8ef" stroke="${ICON_TINTE}" stroke-width="2"/><path d="M9 10.5a8 8 0 0 1 5-3" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none"/>`,
  formel: id => `<rect x="5" y="4" width="22" height="24" rx="4" fill="#fff8ef" stroke="${ICON_TINTE}" stroke-width="2"/>
    <path d="M5 9h22" stroke="${ICON_TINTE}" stroke-width="2"/><rect x="5" y="4" width="22" height="5" rx="2" fill="#ff9fcf" stroke="${ICON_TINTE}" stroke-width="2"/>
    <path d="M9 23l4-5 3.5 2.5L23 13" fill="none" stroke="#5aa9ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="23" cy="13" r="2" fill="#ffd23d" stroke="${ICON_TINTE}" stroke-width="1.4"/>`,
  links: id => `<path d="M20 7L11 16l9 9" fill="none" stroke="${ICON_TINTE}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  rechts: id => `<path d="M12 7l9 9-9 9" fill="none" stroke="${ICON_TINTE}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  vor: id => `<path d="M6 8l9 8-9 8zM16 8l9 8-9 8z" fill="#fff" stroke="${ICON_TINTE}" stroke-width="2.2" stroke-linejoin="round"/>`,
  pause: id => `<rect x="8" y="7" width="5.5" height="18" rx="2" fill="#fff" stroke="${ICON_TINTE}" stroke-width="2.2"/><rect x="18.5" y="7" width="5.5" height="18" rx="2" fill="#fff" stroke="${ICON_TINTE}" stroke-width="2.2"/>`,
  krone: id => `<defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a0"/><stop offset="1" stop-color="#f0a818"/></linearGradient></defs>
    <path d="M5 24l-1.5-13 6.5 5L16 6l6 10 6.5-5L27 24z" fill="url(#${id}a)" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M5 24h22v3H5z" fill="#f0a818" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="19" r="2.3" fill="#ff5d8f" stroke="${ICON_TINTE}" stroke-width="1.4"/>`,
  schild: id => `<defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a8d8ff"/><stop offset="1" stop-color="#4f86e8"/></linearGradient></defs>
    <path d="M16 3.5l10 3.5v8c0 6.5-4.4 11.2-10 13.5C10.4 26.2 6 21.5 6 15V7z" fill="url(#${id}a)" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M16 7.5l6.5 2.3v5.4c0 4.2-2.7 7.4-6.5 9.2" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/>
    <path d="M16 11.5l1.4 2.9 3.2.4-2.3 2.2.6 3.1-2.9-1.5-2.9 1.5.6-3.1-2.3-2.2 3.2-.4z" fill="#ffe14d" stroke="${ICON_TINTE}" stroke-width="1.3" stroke-linejoin="round"/>`,
  klee: id => `<g fill="#6fd16a" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round">${[0, 90, 180, 270].map(w => `<path d="M16 15c-1-4.5-7-6.5-8-2.5S11 17 16 15z" transform="rotate(${w + 45} 16 15)"/>`).join("")}</g>
    <path d="M16 15c1 5 2 9 5 12" fill="none" stroke="${ICON_TINTE}" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="15" r="1.8" fill="#c7f5a8"/>`,
  geldsack: id => `<defs><radialGradient id="${id}a" cx="40%" cy="40%" r="70%"><stop offset="0" stop-color="#f4cf96"/><stop offset="1" stop-color="#c98a45"/></radialGradient></defs>
    <path d="M12 9c-5 3-7.5 8-7.5 12 0 4.5 4.6 7 11.5 7s11.5-2.5 11.5-7c0-4-2.5-9-7.5-12z" fill="url(#${id}a)" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M11 4.5c2 1.5 8 1.5 10 0l-2 4.5h-6z" fill="#c98a45" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/><path d="M11.5 9h9" stroke="#e85d7a" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="16" cy="19.5" r="4.6" fill="#ffd23d" stroke="${ICON_TINTE}" stroke-width="1.6"/><path d="M16 17v5" stroke="#c97c0a" stroke-width="1.6" stroke-linecap="round"/>`,
  sternschnuppe: id => `<path d="M3 26L14 15M6 29l9-9M2 21l8-8" stroke="#ffb3e6" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M20 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="#ffe14d" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M18.5 9.5l1.2-2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`,
  gruppe: id => `<circle cx="11" cy="12" r="5" fill="#ffd9b8" stroke="${ICON_TINTE}" stroke-width="2"/><circle cx="21.5" cy="12" r="5" fill="#ffd9b8" stroke="${ICON_TINTE}" stroke-width="2"/>
    <path d="M3 27c0-5 3.5-8 8-8s8 3 8 8z" fill="#7ec8ff" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/><path d="M13.5 27c0-5 3.5-8 8-8s8 3 8 8z" fill="#ff9fcf" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>`,
  krit: id => `<path d="M16 2l3 8.5 8.5-3.5-4 8.2 6.5 4.3-8.5 1.5.5 8.8L16 24l-6 6.3.5-8.8L2 20l6.5-4.3-4-8.2L13 10.5z" fill="#ffd23d" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M16 9l1.6 4.7 4.6-1.9-2.2 4.4 3.5 2.3-4.6.8.3 4.8-3.2-3.4-3.2 3.4.3-4.8-4.6-.8 3.5-2.3-2.2-4.4 4.6 1.9z" fill="#ff6b3d"/>`,
  funkel: id => `<path d="M16 3c1.2 7 3 8.8 10 10-7 1.2-8.8 3-10 10-1.2-7-3-8.8-10-10 7-1.2 8.8-3 10-10z" fill="#fff3a0" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M25 20c.5 3 1.3 3.8 4 4.3-2.7.5-3.5 1.3-4 4.2-.5-2.9-1.3-3.7-4-4.2 2.7-.5 3.5-1.3 4-4.3z" fill="#ff9fcf" stroke="${ICON_TINTE}" stroke-width="1.5" stroke-linejoin="round"/>`,
  reise: id => `<path d="M16 2.5l3.6 7.4 8.1 1.2-5.9 5.7 1.4 8.1L16 21l-7.2 3.9 1.4-8.1-5.9-5.7 8.1-1.2z" fill="#fff3a0" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M16 8.5l1.7 3.4 3.8.6-2.7 2.6.6 3.8-3.4-1.8-3.4 1.8.6-3.8-2.7-2.6 3.8-.6z" fill="#ffc93d"/><circle cx="6" cy="26" r="1.6" fill="#b49cff"/><circle cx="26.5" cy="27" r="2" fill="#ff9fcf"/>`,
  ton: id => `<path d="M5 12h5l7-6v20l-7-6H5z" fill="#fff8ef" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/><path d="M21 11.5c1.8 2.5 1.8 6.5 0 9M24.5 8c3.6 4.5 3.6 11.5 0 16" fill="none" stroke="${ICON_TINTE}" stroke-width="2.2" stroke-linecap="round"/>`,
  stumm: id => `<path d="M5 12h5l7-6v20l-7-6H5z" fill="#fff8ef" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/><path d="M21 12l7 8M28 12l-7 8" stroke="#e8505f" stroke-width="2.6" stroke-linecap="round"/>`,
  haken: id => `<circle cx="16" cy="16" r="12.5" fill="#6fd16a" stroke="${ICON_TINTE}" stroke-width="2"/><path d="M10 16.5l4 4 8-8.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  schloss: id => `<path d="M10.5 14v-3a5.5 5.5 0 0 1 11 0v3" fill="none" stroke="${ICON_TINTE}" stroke-width="2.4"/><rect x="7" y="14" width="18" height="14" rx="3.5" fill="#c9b8e0" stroke="${ICON_TINTE}" stroke-width="2"/><circle cx="16" cy="20.5" r="2" fill="${ICON_TINTE}"/>`,
  uhr: id => `<circle cx="16" cy="16" r="12.5" fill="#fff8ef" stroke="${ICON_TINTE}" stroke-width="2"/><path d="M16 9v7.5l5 3" fill="none" stroke="${ICON_TINTE}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  album: id => `<path d="M6 5.5c0-1.4 1.1-2.5 2.5-2.5H26v23H8.5C7.1 26 6 27.1 6 28.5z" fill="#ff9fcf" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M6 28.5C6 27.1 7.1 26 8.5 26H26v3H8.5C7.1 29 6 28.5 6 28.5z" fill="#fff8ef" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="16.5" cy="14" r="6.5" fill="#fff3a0" stroke="${ICON_TINTE}" stroke-width="1.8"/>
    <path d="M16.5 9.8l1.3 2.6 2.8.4-2 2 .5 2.8-2.6-1.4-2.6 1.4.5-2.8-2-2 2.8-.4z" fill="#ffc93d" stroke="${ICON_TINTE}" stroke-width="1" stroke-linejoin="round"/>
    <path d="M9 6v18" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`,
  flagge: id => `<path d="M8 29V4" stroke="${ICON_TINTE}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M9 5.5c4-2 7 1.5 11 0s5-1 6-.5v11c-1-.5-2-1-6 .5s-7-2-11 0z" fill="#74d66c" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M14 8.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z" fill="#fff3a0"/><circle cx="8" cy="4" r="2" fill="#ffd23d" stroke="${ICON_TINTE}" stroke-width="1.5"/>`,
  buch: id => `<path d="M16 8c-3-2.4-7.5-3-12-2v19c4.5-1 9-.4 12 2z" fill="#9fe08a" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M16 8c3-2.4 7.5-3 12-2v19c-4.5-1-9-.4-12 2z" fill="#c3f0b3" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="22" cy="17" rx="2.6" ry="2.2" fill="${ICON_TINTE}"/><circle cx="19.4" cy="13.3" r="1.2" fill="${ICON_TINTE}"/><circle cx="21.8" cy="12.2" r="1.2" fill="${ICON_TINTE}"/><circle cx="24.4" cy="13" r="1.2" fill="${ICON_TINTE}"/>
    <path d="M7 10.5c2-.3 4.4 0 6 .8M7 14.5c2-.3 4.4 0 6 .8M7 18.5c2-.3 4.4 0 6 .8" stroke="#4f9a55" stroke-width="1.5" stroke-linecap="round"/>`,
};
// Sternenbaum: kleiner Baum mit Blüten-Krone
ICONS.baum = id => `<path d="M14 30v-9.5c0-1 .5-1.8 1.2-2.4L16 17l.8 1.1c.7.6 1.2 1.4 1.2 2.4V30z" fill="#c98a55" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M16 3.5c3.4 0 5.6 2.3 5.8 4.6 2.8.4 4.7 2.8 4.4 5.6-.3 2.7-2.7 4.5-5.3 4.3-1 1.6-3 2.5-4.9 2.5s-3.9-.9-4.9-2.5c-2.6.2-5-1.6-5.3-4.3-.3-2.8 1.6-5.2 4.4-5.6.2-2.3 2.4-4.6 5.8-4.6z" fill="#b6eaa3" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="11" cy="12" r="2.1" fill="#ff9fcf" stroke="${ICON_TINTE}" stroke-width="1.3"/><circle cx="20.5" cy="9.5" r="2.1" fill="#fff3a0" stroke="${ICON_TINTE}" stroke-width="1.3"/><circle cx="21" cy="15.5" r="2.1" fill="#ff9fcf" stroke="${ICON_TINTE}" stroke-width="1.3"/><circle cx="15" cy="15.5" r="1.6" fill="#fff" stroke="${ICON_TINTE}" stroke-width="1.2"/>`;
// Pfote (Begleiter) und Ei
ICONS.pfote = id => `<ellipse cx="16" cy="21" rx="7.5" ry="6.5" fill="#ffb3c7" stroke="${ICON_TINTE}" stroke-width="2"/>
    <ellipse cx="8" cy="13.5" rx="3" ry="3.6" fill="#ffb3c7" stroke="${ICON_TINTE}" stroke-width="1.8"/><ellipse cx="13" cy="8.5" rx="3" ry="3.6" fill="#ffb3c7" stroke="${ICON_TINTE}" stroke-width="1.8"/>
    <ellipse cx="19" cy="8.5" rx="3" ry="3.6" fill="#ffb3c7" stroke="${ICON_TINTE}" stroke-width="1.8"/><ellipse cx="24" cy="13.5" rx="3" ry="3.6" fill="#ffb3c7" stroke="${ICON_TINTE}" stroke-width="1.8"/>
    <ellipse cx="14" cy="19" rx="2.6" ry="1.6" fill="#fff" opacity=".7"/>`;
ICONS.ei = id => `<path d="M16 3.5c5.2 0 9.5 8.2 9.5 14.8 0 5.6-4.3 10.2-9.5 10.2S6.5 23.9 6.5 18.3C6.5 11.7 10.8 3.5 16 3.5z" fill="#fff6e0" stroke="${ICON_TINTE}" stroke-width="2"/>
    <circle cx="12.5" cy="15" r="2.2" fill="#ff9fcf"/><circle cx="19.5" cy="20" r="2.6" fill="#8fe0ff"/><circle cx="18" cy="11" r="1.6" fill="#b6f27a"/>
    <ellipse cx="12" cy="10.5" rx="1.6" ry="2.6" fill="#fff" transform="rotate(25 12 10.5)"/>`;
ICONS.regenbogen = id => `${["#ff6b6b", "#ffd23d", "#69db7c", "#4dabf7"].map((f, i) => `<path d="M${4 + i * 3} 24 A${12 - i * 3} ${12 - i * 3} 0 0 1 ${28 - i * 3} 24" fill="none" stroke="${f}" stroke-width="3"/>`).join("")}
    <path d="M2.5 24 A13.5 13.5 0 0 1 29.5 24" fill="none" stroke="${ICON_TINTE}" stroke-width="1.6"/>
    <path d="M3 27.5c-1.8 0-2.6-2.6-.6-3.6.2-2.2 3-3 4.2-1.4 1.4-1.4 4-.6 4 1.6 1.8.2 1.8 3.4-.2 3.4z" fill="#fff" stroke="${ICON_TINTE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M21.6 27.5c-1.8 0-2.6-2.6-.6-3.6.2-2.2 3-3 4.2-1.4 1.4-1.4 4-.6 4 1.6 1.8.2 1.8 3.4-.2 3.4z" fill="#fff" stroke="${ICON_TINTE}" stroke-width="1.6" stroke-linejoin="round"/>`;
ICONS.auftrag = id => `<path d="M8 5h13l4 4v18H8z" fill="#fffaf0" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M21 5v4h4" fill="#f3e6d0" stroke="${ICON_TINTE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M11.5 13h9M11.5 17h7" stroke="#9a7aa8" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M12 22l2.6 2.6L20.5 19" fill="none" stroke="#3fae4a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="16.5" cy="5" r="2.6" fill="#ff5d8f" stroke="${ICON_TINTE}" stroke-width="1.5"/>`;
// Geschenk (Pippas Geschenkkiste)
ICONS.geschenk = id => `<rect x="5" y="13" width="22" height="16" rx="2.5" fill="#ff7aa6" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
  <rect x="3.5" y="9" width="25" height="6" rx="2" fill="#ff9fbf" stroke="${ICON_TINTE}" stroke-width="2" stroke-linejoin="round"/>
  <rect x="14" y="9" width="4" height="20" fill="#ffe14d" stroke="${ICON_TINTE}" stroke-width="1.6"/>
  <path d="M16 9c-5-7-11-3-6 0zM16 9c5-7 11-3 6 0z" fill="#ffe14d" stroke="${ICON_TINTE}" stroke-width="1.6" stroke-linejoin="round"/>`;
// Kleiderbügel (Pippas Kleiderschrank)
ICONS.buegel = id => `<path d="M16 9.5c0-2.6 4-2.6 4-5.2C20 2.4 18.2 1 16 1s-3.6 1.2-3.8 3" fill="none" stroke="${ICON_TINTE}" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M16 10 L3 22.5c-1.2 1.2-.4 3 1.2 3h23.6c1.6 0 2.4-1.8 1.2-3Z" fill="#ffb3c7" stroke="${ICON_TINTE}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M8 21.5h16" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".75"/>`;
// Fertiges Icon als SVG-Text. Unbekannter Name → leerer Text.
// klasse – zusätzliche CSS-Klasse (z. B. für eine andere Größe)
function ICON(name, klasse = "") {
  const zeichnen = ICONS[name];
  if (!zeichnen) return "";
  const eigeneNummer = "ic" + (++iconNr);   // für eindeutige Farbverlauf-Namen
  return `<svg class="ic ${klasse}" viewBox="0 0 32 32" aria-hidden="true">${zeichnen(eigeneNummer)}</svg>`;
}

// Landesfahnen für die Sprachwahl (gezeichnet, weil Windows keine Flaggen-Emojis kann)
const FLAGGEN = {
  de: `<svg viewBox="0 0 5 3" aria-hidden="true"><path d="M0 0h5v1H0z" fill="#000"/><path d="M0 1h5v1H0z" fill="#DD0000"/><path d="M0 2h5v1H0z" fill="#FFCE00"/></svg>`,
  en: `<svg viewBox="0 0 60 30" aria-hidden="true"><clipPath id="fUk"><path d="M0 0v30h60V0z"/></clipPath><clipPath id="fUk2"><path d="M30 15h30v15zv15H0zH0V0zV0h30z"/></clipPath>
    <g clip-path="url(#fUk)"><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/>
    <path d="M0 0l60 30m0-30L0 30" clip-path="url(#fUk2)" stroke="#C8102E" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/>
    <path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/></g></svg>`,
  zh: `<svg viewBox="0 0 30 20" aria-hidden="true"><path d="M0 0h30v20H0z" fill="#EE1C25"/><path fill="#FFFF00" d="M5.00 2.00L5.67 4.07L7.85 4.07L6.09 5.35L6.76 7.43L5.00 6.15L3.24 7.43L3.91 5.35L2.15 4.07L4.33 4.07ZM9.14 2.51L9.62 1.97L9.25 1.34L9.91 1.63L10.39 1.08L10.33 1.80L11.00 2.09L10.29 2.25L10.22 2.97L9.85 2.35ZM11.01 4.14L11.66 3.82L11.56 3.10L12.07 3.62L12.72 3.30L12.38 3.95L12.88 4.47L12.17 4.34L11.83 4.99L11.73 4.27ZM11.04 6.73L11.76 6.70L11.96 6.00L12.21 6.68L12.94 6.66L12.37 7.10L12.62 7.79L12.01 7.38L11.44 7.83L11.64 7.13ZM9.22 8.38L9.90 8.63L10.35 8.06L10.32 8.79L11.00 9.05L10.30 9.24L10.26 9.96L9.87 9.36L9.16 9.55L9.62 8.98Z"/></svg>`,
  ru: `<svg viewBox="0 0 3 2" aria-hidden="true"><path d="M0 0h3v2H0z" fill="#fff"/><path d="M0 .667h3v1.333H0z" fill="#0039A6"/><path d="M0 1.333h3V2H0z" fill="#D52B1E"/></svg>`,
  es: `<svg viewBox="0 0 3 2" aria-hidden="true"><path d="M0 0h3v2H0z" fill="#AA151B"/><path d="M0 .5h3v1H0z" fill="#F1BF00"/></svg>`,
  pt: `<svg viewBox="0 0 100 70" aria-hidden="true"><path d="M0 0h100v70H0z" fill="#009C3B"/><path d="M50 7L92 35L50 63L8 35z" fill="#FFDF00"/><circle cx="50" cy="35" r="17.5" fill="#002776"/>
    <path d="M33.2 31.5c11-2.6 23.6-.6 33.4 5.6l-.6 2.8c-9.6-6-21.6-8-32.6-5.4z" fill="#fff"/></svg>`,
};
