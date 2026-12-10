"use strict";
// =====================================================
//  STARBLOOM CLICKER – Studio-Logo "10 Hour Games"
//
//  Das Logo ist ein kleiner Wecker mit Gesicht: zwei Glöckchen (rosa und blau),
//  die Zeiger stehen auf 10 Uhr. Darunter der Schriftzug "10 HOUR / GAMES".
//  Beim Spielstart erscheint es kurz als Splash-Screen (#studioBild), danach das Starbloom-Startbild.
//  studioLogo() liefert nur den Wecker als SVG – der Schriftzug ist HTML (Schrift Fredoka).
// =====================================================

function studioLogo() {
  const tinte = "#3b2340";
  // 12 Striche auf dem Zifferblatt (die bei 12, 3, 6, 9 etwas dicker)
  const striche = Array.from({ length: 12 }, (_, i) => {
    const dick = i % 3 === 0;
    return `<line x1="100" y1="${dick ? 62 : 64}" x2="100" y2="70" stroke="${tinte}" stroke-width="${dick ? 4 : 2.6}" stroke-linecap="round" transform="rotate(${i * 30} 100 118)" opacity="${dick ? 1 : 0.55}"/>`;
  }).join("");

  return `<svg class="studioWecker" viewBox="0 0 200 220" aria-hidden="true">
    <defs>
      <radialGradient id="stKoerper" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#fff2a8"/><stop offset="0.6" stop-color="#ffd23d"/><stop offset="1" stop-color="#f0a92a"/></radialGradient>
      <radialGradient id="stGesicht" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#fff1d6"/></radialGradient>
      <radialGradient id="stRosa" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffd0e6"/><stop offset="1" stop-color="#ff7eb6"/></radialGradient>
      <radialGradient id="stBlau" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#d4ecff"/><stop offset="1" stop-color="#5fb0ff"/></radialGradient>
    </defs>
    <!-- Bodenschatten -->
    <ellipse cx="100" cy="208" rx="62" ry="8" fill="${tinte}" opacity="0.14"/>
    <!-- Füßchen -->
    <path d="M58 182l-14 22h22l8-16z" fill="#f0a92a" stroke="${tinte}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M142 182l14 22h-22l-8-16z" fill="#f0a92a" stroke="${tinte}" stroke-width="5" stroke-linejoin="round"/>
    <!-- Bügel und Glöckchen -->
    <path d="M70 30c18-14 42-14 60 0" fill="none" stroke="${tinte}" stroke-width="5" stroke-linecap="round"/>
    <g class="studioGlocke links"><path d="M30 64c-6-22 8-42 30-44 6 0 10 4 9 9L42 70c-5 2-10-1-12-6z" fill="url(#stRosa)" stroke="${tinte}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M40 38c4-7 10-10 16-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.8"/></g>
    <g class="studioGlocke rechts"><path d="M170 64c6-22-8-42-30-44-6 0-10 4-9 9l27 41c5 2 10-1 12-6z" fill="url(#stBlau)" stroke="${tinte}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M150 30c6 1 11 4 14 9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.8"/></g>
    <circle cx="100" cy="30" r="7" fill="#ffd23d" stroke="${tinte}" stroke-width="4.5"/>
    <!-- Körper -->
    <circle cx="100" cy="118" r="76" fill="url(#stKoerper)" stroke="${tinte}" stroke-width="6"/>
    <path d="M52 78c10-14 26-24 44-26" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="0.75"/>
    <!-- Zifferblatt -->
    <circle cx="100" cy="118" r="58" fill="url(#stGesicht)" stroke="${tinte}" stroke-width="5"/>
    ${striche}
    <!-- Gesicht -->
    <ellipse cx="64" cy="138" rx="10" ry="6" fill="#ff9fcf" opacity="0.6"/>
    <ellipse cx="136" cy="138" rx="10" ry="6" fill="#ff9fcf" opacity="0.6"/>
    <g class="studioAugen"><ellipse cx="80" cy="128" rx="6.5" ry="8.5" fill="${tinte}"/><ellipse cx="120" cy="128" rx="6.5" ry="8.5" fill="${tinte}"/>
      <circle cx="82.5" cy="124.5" r="2.6" fill="#fff"/><circle cx="122.5" cy="124.5" r="2.6" fill="#fff"/></g>
    <path d="M90 148c6 7 14 7 20 0" fill="none" stroke="${tinte}" stroke-width="4.5" stroke-linecap="round"/>
    <!-- Zeiger: 10 Uhr (kleiner Zeiger auf 10, großer auf 12) -->
    <g class="studioZeiger">
      <line x1="100" y1="118" x2="100" y2="74" stroke="${tinte}" stroke-width="6" stroke-linecap="round"/>
      <line x1="100" y1="118" x2="72" y2="102" stroke="#e85d7a" stroke-width="7" stroke-linecap="round"/>
      <circle cx="100" cy="118" r="7" fill="#ffd23d" stroke="${tinte}" stroke-width="4"/>
    </g>
    <!-- Funkel -->
    <path class="studioFunkel" d="M178 112l3.5 8 8 3.5-8 3.5-3.5 8-3.5-8-8-3.5 8-3.5z" fill="#fff" stroke="${tinte}" stroke-width="3" stroke-linejoin="round"/>
    <path class="studioFunkel zwei" d="M22 132l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z" fill="#fff" stroke="${tinte}" stroke-width="2.6" stroke-linejoin="round"/>
  </svg>`;
}

// Komplettes Logo (Wecker + Schriftzug) als HTML
function studioLogoHtml() {
  return `<div class="studioLogo">${studioLogo()}<div class="studioSchrift"><b><span class="studioZehn">10</span> HOUR</b><small>${[..."GAMES"].map(b => `<i>${b}</i>`).join("")}</small></div></div>`;
}
