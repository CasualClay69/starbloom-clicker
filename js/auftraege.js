"use strict";
// =====================================================
//  STARBLOOM CLICKER – Pippas Aufträge
//  Auf Pippas Brett (links neben dem Gebietsnamen) hängen drei kleine Aufträge. Geschafft → abholen → Belohnung:
//  Gold, Sternblüten (ab Gebiet staubAb + 1) oder „Ei wärmen“ (das Ei im Nest schlüpft früher).
//  Danach überlegt sich Pippa ein paar Minuten lang einen neuen Auftrag.
//  Balancing: reise-sim.js rechnet mit etwa 12 Aufträgen pro Stunde (AUFTRAG_ANTEIL muss dort gleich sein).
// =====================================================
const AUFTRAG_FREI_AB = 12;      // Brett erscheint ab diesem Rekord-Gebiet
const AUFTRAG_PAUSE = 180;       // Sekunden, bis an einem freien Platz ein neuer Auftrag hängt
const AUFTRAG_ANTEIL = 0.015;    // Sternblüten-Belohnung = dieser Anteil einer Sternenreise auf Rekordhöhe
const AUFTRAG_GOLD_MIN = 2;      // Gold-Belohnung = so viele Minuten Gold im höchsten Gebiet
const AUFTRAG_EI = 20;           // „Ei wärmen“: so viele Monster weniger bis zum Schlüpfen

// wert: Zähler, der steigen soll · n: Grundmenge (wächst mit der Zahl erledigter Aufträge) · geht: nur anbieten, wenn möglich
const AUFTRAG_ARTEN = [
  { id: "kills", icon: "schwert", n: 40, wert: () => S.stat.kills, de: n => `Besiege ${zahl(n)} Monster`, en: n => E`Defeat ${zahl(n)} monsters` },
  { id: "klicks", icon: "faust", n: 150, wert: () => S.stat.klicks, de: n => `Tippe ${zahl(n)}-mal aufs Monster`, en: n => E`Tap the monster ${zahl(n)} times` },
  { id: "waechter", icon: "krone", n: 2, max: 4, wert: () => S.stat.bosse, de: n => `Besiege ${n} Wächter`, en: n => E`Defeat ${n} guardians` },
  { id: "schatz", icon: "klee", n: 1, max: 2, wert: () => S.stat.schaetze,
    de: n => n === 1 ? "Fange einen Schatzwichtel" : `Fange ${n} Schatzwichtel`, en: n => n === 1 ? tr("Catch a treasure sprite") : E`Catch ${n} treasure sprites` },
  { id: "faehig", icon: "sternschnuppe", n: 2, max: 4, wert: () => S.stat.faehigGenutzt || 0, geht: () => FAEHIGKEITEN.some(faehigFrei),
    de: n => `Setze ${n}-mal eine Fähigkeit ein`, en: n => E`Use a skill ${n} times` },
  { id: "stufen", icon: "schild", n: 20, wert: () => S.stat.stufenGekauft || 0, de: n => `Kaufe ${zahl(n)} Heldenstufen`, en: n => E`Buy ${zahl(n)} hero levels` },
  { id: "ups", icon: "funkel", n: 2, max: 3, wert: () => S.stat.upsGekauft || 0, geht: () => HELDEN.some((h, i) => h.ups.some((u, j) => !upAktiv(i, j))),
    de: n => `Kaufe ${n} Verbesserungen`, en: n => E`Buy ${n} upgrades` },
  { id: "gebiete", icon: "flagge", n: 4, max: 8, wert: () => S.stat.gebieteFrei || 0, de: n => `Schalte ${n} neue Gebiete frei`, en: n => E`Unlock ${n} new zones` },
];

function auftragStand() {
  if (!S.auftraege) S.auftraege = { liste: [null, null, null], erledigt: 0 };
  return S.auftraege;
}
function auftragArt(a) { return AUFTRAG_ARTEN.find(x => x.id === a.art); }
function auftragGeschafft(a) { return !!a && !a.pause && auftragArt(a).wert() - a.start >= a.n; }
function auftraegeFertig() { return auftragStand().liste.filter(auftragGeschafft).length; }

const auftraege = (() => {
  let offen = false;

  function frei() { return S.rekord >= AUFTRAG_FREI_AB; }
  function bluetenLohn() { return Math.max(1, Math.floor(sternenstaubFuer(S.rekord - 1) * BAUM.ernte * AUFTRAG_ANTEIL)); }
  function goldLohn() {   // Gold für ein paar Minuten im höchsten freien Gebiet
    const z = Math.max(1, S.hoechste - (istBoss(S.hoechste) ? 1 : 0));
    const kills = Math.max(1, Math.min(AUFTRAG_GOLD_MIN * 60 * 3, AUFTRAG_GOLD_MIN * 60 * gesamtDps() / monsterLeben(z)));
    return Math.max(10, kills * monsterGold(z) * goldFaktor());
  }

  function neuerAuftrag(ohne) {
    const st = auftragStand(), da = st.liste.filter(a => a && !a.pause).map(a => a.art);
    const arten = AUFTRAG_ARTEN.filter(x => !da.includes(x.id) && x.id !== ohne && (!x.geht || x.geht()));
    const art = arten[Math.floor(Math.random() * arten.length)] || AUFTRAG_ARTEN[0];
    const mal = 1 + Math.min(2, Math.floor(st.erledigt / 12) * 0.5);   // wird langsam etwas mehr
    const n = Math.min(art.max || Infinity, Math.round(art.n * mal));
    const lohnArten = [["gold", 45]];
    if (S.rekord > REGEL.staubAb) lohnArten.push(["blueten", 38]);
    if (begleiterStand().ei) lohnArten.push(["ei", 25]);
    let w = Math.random() * lohnArten.reduce((s, l) => s + l[1], 0), lohn = "gold";
    for (const [l, g] of lohnArten) { if ((w -= g) < 0) { lohn = l; break; } }
    return { art: art.id, n, start: art.wert(), lohn };
  }
  function lohnText(a) {
    if (a.lohn === "blueten") return `${ICON("bluete")} <b>+${zahl(bluetenLohn())}</b>`;
    if (a.lohn === "ei") return `${ICON("ei")} <b>${T("Ei wärmen", "Warm the egg")}</b>`;
    return `${ICON("muenze")} <b>+${zahl(goldLohn())}</b>`;
  }

  // ---------- Ablauf ----------
  function takt() {
    if (!frei()) { knopf(); return; }
    const st = auftragStand(), jetzt = Date.now();
    st.liste.forEach((a, i) => {   // Platz für Platz, damit neuerAuftrag die schon vergebenen Arten sieht
      if (!a || (a.pause && a.pause <= jetzt)) { st.liste[i] = neuerAuftrag(a && a.ohne); return; }
      if (a.lohn === "ei" && !begleiterStand().ei && !auftragGeschafft(a)) a.lohn = "gold";   // Ei ist schon geschlüpft
      if (auftragGeschafft(a) && !a.gemeldet) {
        a.gemeldet = true;
        ui.meldung(`${ICON("auftrag")}<span>${T("<b>Auftrag geschafft!</b> Ab zu Pippas Brett.", "<b>Task done!</b> Off to Pippa's board.")}</span>`, "gut stickerMeldung");
        ton.frei();
      }
    });
    knopf();
    if (offen && document.querySelector(".auftragFenster")) zeichnen(); else offen = false;
  }
  function abholen(i) {
    const st = auftragStand(), a = st.liste[i];
    if (!auftragGeschafft(a)) return;
    let text;
    if (a.lohn === "blueten") {
      const b = bluetenLohn(); S.blueten += b; S.stat.bluetenGesamt = (S.stat.bluetenGesamt || 0) + b;
      text = T(`+${zahl(b)} Sternblüten`, E`+${zahl(b)} Starblooms`);
    } else if (a.lohn === "ei" && begleiterStand().ei) {
      const ei = begleiterStand().ei; ei.noch = Math.max(1, ei.noch - AUFTRAG_EI); begleiter.zeigen();
      text = T(`Das Ei ist schön warm – noch ${ei.noch} Monster!`, E`The egg is nice and warm – ${ei.noch} more monsters!`);
    } else {
      const g = goldLohn(); S.gold += g; S.stat.gold += g;
      text = T(`+${zahl(g)} Gold`, E`+${zahl(g)} gold`);
    }
    st.erledigt++; S.stat.auftraege = (S.stat.auftraege || 0) + 1;
    st.liste[i] = { pause: Date.now() + AUFTRAG_PAUSE * 1000 };
    ton.kauf(); speichern();
    ui.meldung(`${ICON("auftrag")}<span>${T("Danke!", "Thanks!")} <b>${text}</b></span>`, "gut stickerMeldung");
    zeichnen(); knopf();
  }
  function tauschen(i) {
    const st = auftragStand(), a = st.liste[i];
    if (!a || a.pause || auftragGeschafft(a)) return;
    st.liste[i] = { pause: Date.now() + AUFTRAG_PAUSE * 1000, ohne: a.art };
    zeichnen(); knopf();
  }

  // ---------- Anzeige ----------
  function karte(a, i) {
    if (!a || a.pause) {
      const rest = a ? Math.max(0, (a.pause - Date.now()) / 1000) : 0;
      return `<div class="auftragKarte wartet"><div class="auftragIcon">${ICON("uhr")}</div>
        <div class="auftragText"><b>${T("Pippa denkt sich etwas aus …", "Pippa is thinking of something …")}</b><small>${T("Neuer Auftrag in", "New task in")} <span class="auftragUhr">${dauer(rest)}</span></small></div></div>`;
    }
    const art = auftragArt(a), stand = Math.min(a.n, art.wert() - a.start), fertig = stand >= a.n;
    return `<div class="auftragKarte${fertig ? " fertig" : ""}"><div class="auftragIcon">${ICON(art.icon)}</div>
      <div class="auftragText"><b>${T(art.de(a.n), art.en(a.n))}</b>
        <div class="auftragBalken"><span style="width:${(stand / a.n * 100).toFixed(1)}%"></span><em>${zahl(Math.max(0, stand))} / ${zahl(a.n)}</em></div>
        <span class="auftragLohn">${T("Belohnung", "Reward")}: ${lohnText(a)}</span></div>
      ${fertig ? `<button class="knopf haupt" data-abholen="${i}">${T("Abholen", "Collect")}</button>`
        : `<button class="knopf klein" data-tauschen="${i}" title="${T("Anderen Auftrag holen (Pippa braucht dann kurz)", "Get a different task (Pippa needs a moment)")}">${T("Tauschen", "Swap")}</button>`}</div>`;
  }
  // Nur neu zeichnen, wenn sich wirklich etwas geändert hat (sonst gehen Taps verloren); die Uhr läuft extra.
  let zuletzt = "";
  function zeichnen() {
    const f = document.querySelector(".auftragFenster"); if (!f) return;
    const st = auftragStand();
    const stempel = SPRACHE + st.erledigt + JSON.stringify(st.liste.map(a => !a || a.pause ? "p" : [a.art, a.lohn, Math.min(a.n, auftragArt(a).wert() - a.start)]));
    if (stempel === zuletzt && f.querySelector(".auftragListe")) {
      f.querySelectorAll(".auftragUhr").forEach((u, k) => { const a = st.liste.filter(x => !x || x.pause)[k]; u.textContent = dauer(a ? Math.max(0, (a.pause - Date.now()) / 1000) : 0); });
      return;
    }
    zuletzt = stempel;
    f.querySelector(".fensterInhalt").innerHTML = `<div class="auftragKopf"><div class="auftragPippa">${heldSvg(HELDEN[0])}</div>
        <p>${T("Hilfst du mir? Für jeden Auftrag gibt es eine Belohnung!", "Will you help me? Every task has a reward!")}</p></div>
      <div class="auftragListe">${st.liste.map(karte).join("")}</div>
      <p class="hinweis">${st.erledigt === 1 ? T("Schon 1 Auftrag erledigt.", "1 task done so far.") : T(`Schon ${zahl(st.erledigt)} Aufträge erledigt.`, E`${zahl(st.erledigt)} tasks done so far.`)}</p>`;
  }
  function tippen(e) {
    const b = e.target.closest("[data-abholen], [data-tauschen]"); if (!b) return;
    if (b.dataset.abholen !== undefined) abholen(+b.dataset.abholen); else tauschen(+b.dataset.tauschen);
  }
  function oeffnen() {
    takt();
    const f = ui.fenster(`${ICON("auftrag")} ${T("Pippas Aufträge", "Pippa's Tasks")}`, "");
    f.classList.add("auftragFenster");
    const inhalt = f.querySelector(".fensterInhalt");
    inhalt.onpointerdown = e => { if (e.button === 0) tippen(e); };   // sofort beim Drücken: das Fenster zeichnet sich ab und zu neu
    inhalt.onclick = e => { if (e.detail === 0) tippen(e); };         // Tastatur (Enter/Leertaste)
    zuletzt = ""; offen = true; S.stat.auftragOffen = (S.stat.auftragOffen || 0) + 1;
    zeichnen();
  }
  // Brett auf der Bühne (links neben dem Gebietsnamen), mit Zahl der fertigen Aufträge
  function knopf() {
    let k = $("auftragBrett");
    if (!frei()) { if (k) k.remove(); return; }
    if (!k) {
      k = el("button", "", brettSvg() + `<span class="brettZahl"></span>`); k.id = "auftragBrett";
      k.title = T("Pippas Aufträge", "Pippa's Tasks"); k.setAttribute("aria-label", k.title);
      k.onpointerdown = e => e.stopPropagation(); k.onclick = oeffnen;
      $("buehne").appendChild(k);
    }
    k.style.top = $("gebietName").offsetTop + "px";   // neben dem Gebietsnamen, nicht über Begleiter und Monster
    const n = auftraegeFertig();
    k.querySelector(".brettZahl").textContent = n;
    k.classList.toggle("fertig", n > 0);
  }
  function brettSvg() {
    const t = "#3b2340";
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <rect x="45" y="60" width="10" height="36" rx="3" fill="#a86f45" stroke="${t}" stroke-width="3"/>
      <rect x="8" y="10" width="84" height="58" rx="10" fill="#d99a5f" stroke="${t}" stroke-width="3.5"/>
      <path d="M12 30 H88 M12 49 H88" stroke="#b97b45" stroke-width="2.5"/>
      <rect x="16" y="18" width="22" height="26" rx="3" fill="#fffaf0" stroke="${t}" stroke-width="2.5" transform="rotate(-6 27 31)"/>
      <rect x="40" y="16" width="22" height="28" rx="3" fill="#fff3a6" stroke="${t}" stroke-width="2.5" transform="rotate(4 51 30)"/>
      <rect x="64" y="20" width="21" height="25" rx="3" fill="#ffd3e7" stroke="${t}" stroke-width="2.5" transform="rotate(-3 74 32)"/>
      <path d="M21 28 H33 M21 34 H31 M45 26 H57 M45 32 H55 M45 38 H56 M68 29 H80 M68 35 H77" stroke="#9a7aa8" stroke-width="2" stroke-linecap="round"/>
      <circle cx="27" cy="19" r="3" fill="#ff5d8f" stroke="${t}" stroke-width="1.5"/><circle cx="51" cy="17" r="3" fill="#5aa9ff" stroke="${t}" stroke-width="1.5"/><circle cx="74" cy="21" r="3" fill="#6fd16a" stroke="${t}" stroke-width="1.5"/>
      <path d="M18 54 L22 62 L82 62 L86 54" fill="none" stroke="#b97b45" stroke-width="2" opacity=".6"/>
    </svg>`;
  }
  function aufbauen() { setInterval(takt, 1000); takt(); }
  return { aufbauen, oeffnen, abholen, tauschen, takt, neuerAuftrag };
})();
