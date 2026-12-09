"use strict";
// =====================================================
//  STARBLOOM CLICKER – Anzeige
// =====================================================
const ui = (() => {
  let letzteAnzeige = 0, letzteLandschaft = -1;

  // ---------- Grundgerüst ----------
  function aufbauen() {
    $("titelLogo").innerHTML = `${ICON("bluete", "logoBluete")}<span class="logoText">Starbloom<b>Clicker</b></span>`;
    $("goldSymbol").innerHTML = ICON("muenze"); $("bluetenSymbol").innerHTML = ICON("bluete");
    $("knopfEditor").innerHTML = ICON("formel"); $("knopfOptionen").innerHTML = ICON("zahnrad");
    $("zoneZurueck").innerHTML = ICON("links"); $("zoneVor").innerHTML = ICON("rechts");
    $("goldName").textContent = T("Gold", "Gold");
    $("bluetenName").textContent = T("Sternblüten", "Starblooms");
    $("heldenTitel").textContent = T("Helden", "Heroes");
    $("drehBluete").innerHTML = ICON("bluete");
    $("drehText").textContent = T("Bitte dreh dein Handy", "Please turn your phone");
    $("drehText2").textContent = T("Starbloom spielst du hochkant.", "Starbloom is played upright.");
    $("knopfReise").innerHTML = `${ICON("reise")}<span>${T("Sternenreise", "Star Journey")}</span>`;
    $("knopfOptionen").title = T("Optionen", "Options");
    $("knopfEditor").title = T("Formel-Editor (F8)", "Formula editor (F8)");
    $("vorwaerts").title = T("Automatisch weiterziehen", "Advance automatically");
    document.querySelectorAll("#kaufMenge button").forEach(b => {
      b.textContent = b.dataset.n === "max" ? T("Max", "Max") : b.dataset.n === "next" ? T("Next", "Next") : "×" + b.dataset.n;
      b.onclick = () => { if (b.dataset.n === "next") S.stat.nextGewaehlt = (S.stat.nextGewaehlt || 0) + 1; S.kaufMenge = ["max", "next"].includes(b.dataset.n) ? b.dataset.n : Number(b.dataset.n); kaufMengeZeigen(); alleHelden(); };
      if (b.dataset.n === "next") { b.onmouseenter = () => tipp(b, T(`<b>Next</b><br>Levelt den Helden bis zum nächsten Ziel: Verbesserung, Fähigkeit oder Schadens-Meilenstein (×${REGEL.meilenstein1Mal} alle ${REGEL.meilenstein1Alle} Stufen).`, E`<b>Next</b><br>Levels the hero up to the next goal: upgrade, skill or damage milestone (×${REGEL.meilenstein1Mal} every ${REGEL.meilenstein1Alle} levels).`)); b.onmouseleave = () => tipp(null); }
    });
    $("monsterFlaeche").addEventListener("pointerdown", e => {
      const r = $("buehne").getBoundingClientRect();
      klick(e.clientX - r.left, e.clientY - r.top);
      funken(e.clientX - r.left, e.clientY - r.top);
      ton.klick();
      const m = $("monster"); m.classList.remove("treffer"); void m.offsetWidth; m.classList.add("treffer");
    });
    $("zoneZurueck").onclick = () => wechsleZone(S.zone - 1);
    $("zoneVor").onclick = () => wechsleZone(S.zone + 1);
    $("vorwaerts").onclick = () => { S.vorwaerts = !S.vorwaerts; zonen(); if (S.vorwaerts && S.zone < S.hoechste && M && !M.boss) wechsleZone(S.hoechste); };
    $("knopfReise").onclick = reiseFenster;
    let breitAlt = innerWidth < 640;
    addEventListener("resize", () => { if ((innerWidth < 640) !== breitAlt) { breitAlt = !breitAlt; zonen(); } });
    $("knopfOptionen").onclick = optionen;
    if (typeof editor === "undefined") $("knopfEditor").remove(); else $("knopfEditor").onclick = () => editor.oeffnen();
    document.addEventListener("keydown", e => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      const n = Number(e.key);
      if (n >= 1 && n <= FAEHIGKEITEN.length) faehigNutzen(FAEHIGKEITEN[n - 1].id);
      if (e.key === "a" || e.key === "A") $("vorwaerts").click();
      if (e.key === "ArrowLeft") wechsleZone(S.zone - 1);
      if (e.key === "ArrowRight") wechsleZone(S.zone + 1);
      if (e.key === "F8" && typeof editor !== "undefined") { e.preventDefault(); editor.oeffnen(); }
      if (e.key === "Escape") fensterZu();
    });
    // Heldenliste
    const liste = $("heldenListe"); liste.innerHTML = "";
    HELDEN.forEach((h, i) => {
      const k = el("div", "heldKarte"); k.id = "held" + i;
      k.innerHTML = `<div class="heldPortrait">${heldSvg(h)}</div>
        <div class="heldInfo"><b class="heldName">${N(h)}</b><small class="heldRolle">${T(h.rolleDe, h.rolleEn)}</small>
          <div class="heldWerte"></div><div class="heldUps"></div></div>
        <button class="kaufKnopf"><span class="kaufText"></span><span class="kaufPreis"></span></button>
        <span class="tippMarke">${ICON("krit")}${T("Tipp!", "Tip!")}</span>`;
      k.querySelector(".kaufKnopf").onclick = () => heldKaufen(i);
      const ups = k.querySelector(".heldUps");
      h.ups.forEach((u, j) => {
        const b = el("button", "upKnopf", upSymbol(u[1]));
        b.onclick = () => upKaufen(i, j);
        b.onmouseenter = e => tipp(b, upTipp(i, j)); b.onmouseleave = () => tipp(null);
        ups.appendChild(b);
      });
      liste.appendChild(k);
    });
    // Fähigkeiten
    const fl = $("faehigLeiste"); fl.innerHTML = "";
    FAEHIGKEITEN.forEach((f, n) => {
      const b = el("button", "faehigKnopf", `<span class="fRing"></span><span class="fSymbol">${ICON(f.symbol)}</span><span class="fTaste">${n + 1}</span><span class="fUhr"></span>`);
      b.id = "f-" + f.id;
      b.onclick = () => faehigNutzen(f.id);
      b.onmouseenter = () => tipp(b, `<b>${N(f)}</b><br>${T(f.textDe, f.textEn)}<br><small>${faehigFrei(f) ? T("Abklingzeit", "Cooldown") + ": " + dauer(faehigAbklingen(f)) : T(`Freischalten: ${N(HELDEN[f.held])} Stufe ${f.stufe}`, E`Unlock: ${N(HELDEN[f.held])} level ${f.stufe}`)}</small>`);
      b.onmouseleave = () => tipp(null);
      fl.appendChild(b);
    });
    kaufMengeZeigen();
  }
  function upSymbol(art) { return ICON({ held: "schwert", alle: "gruppe", klick: "faust", klickDps: "funkel", krit: "krit", gold: "muenze" }[art] || "funkel"); }
  function upTipp(i, j) {
    const [s] = HELDEN[i].ups[j], preis = upgradePreis(HELDEN[i], s);
    const status = upAktiv(i, j) ? ICON("haken") + T(" gekauft", " bought") : S.stufen[i] < s ? T(`ab Stufe ${s}`, E`from level ${s}`) : `${ICON("muenze")} ${zahl(preis)}`;
    return `<b>${upText(i, j)}</b><br><small>${status}</small>`;
  }
  function tipp(ziel, html) {
    const t = $("tipp");
    if (!ziel) { t.classList.remove("an"); return; }
    t.innerHTML = html; t.classList.add("an");
    const r = ziel.getBoundingClientRect();
    t.style.left = Math.min(innerWidth - t.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - t.offsetWidth / 2)) + "px";
    t.style.top = Math.max(8, r.top - t.offsetHeight - 8) + "px";
  }
  function kaufMengeZeigen() { document.querySelectorAll("#kaufMenge button").forEach(b => b.classList.toggle("aktiv", String(S.kaufMenge) === b.dataset.n)); }

  // ---------- Helden ----------
  function sichtbarBis() {   // Helden bis zum ersten, den man noch nicht hat, plus einen Ausblick
    let n = 0;
    while (n < HELDEN.length && S.stufen[n] > 0) n++;
    return Math.min(HELDEN.length - 1, n + 1);
  }
  function held(i) {
    const h = HELDEN[i], k = $("held" + i), L = S.stufen[i], bis = sichtbarBis();
    k.classList.toggle("versteckt", i > bis);
    k.classList.toggle("ausblick", i === bis && L === 0 && i > 0 && S.stufen[i - 1] === 0);
    const werte = h.klick
      ? `${T("Stufe", "Lvl")} <b>${L}</b> · ${ICON("faust")} ${zahl(klickSchaden())} ${T("pro Klick", "per click")}`
      : `${T("Stufe", "Lvl")} <b>${L}</b> · ${ICON("schwert")} ${zahl(heldDps(i))} ${T("pro Sek.", "DPS")}`;
    k.querySelector(".heldWerte").innerHTML = werte;
    const n = kaufAnzahl(i), preis = heldKostenN(h, L, n);
    k.querySelector(".kaufText").textContent = S.kaufMenge === "next" ? T(`bis Stufe ${L + n}`, E`to level ${L + n}`) : L === 0 ? T("Anheuern", "Hire") : (n === 1 ? T("+1 Stufe", "+1 level") : T(`+${n} Stufen`, E`+${n} levels`));
    k.querySelector(".kaufPreis").innerHTML = ICON("muenze") + " " + zahl(preis);
    const knopf = k.querySelector(".kaufKnopf");
    knopf.classList.toggle("zuTeuer", preis > S.gold);
    knopf.style.setProperty("--anteil", Math.min(100, S.gold / Math.max(1, preis) * 100).toFixed(1) + "%");   // Sparbalken
    k.querySelectorAll(".upKnopf").forEach((b, j) => {
      const [s] = h.ups[j];
      b.classList.toggle("gekauft", upAktiv(i, j));
      b.classList.toggle("gesperrt", !upAktiv(i, j) && L < s);
      b.classList.toggle("kaufbar", !upAktiv(i, j) && L >= s && upgradePreis(h, s) <= S.gold);
    });
  }
  function alleHelden() { for (let i = 0; i < HELDEN.length; i++) held(i); tippMarke(); listenHinweis(); werte(); }

  // Welcher Kauf bringt gerade am meisten Schaden pro Gold? (Klicks zählen mit, angenommen 4 pro Sekunde)
  const KLICKS_ANNAHME = 4;
  function besterKauf() {
    const staerke = () => gesamtDps() + KLICKS_ANNAHME * klickSchaden();
    const basis = staerke(); let best = -1, wert = 0;
    for (let i = 0; i <= sichtbarBis(); i++) {
      const n = kaufAnzahl(i), k = heldKostenN(HELDEN[i], S.stufen[i], n);
      if (n <= 0 || k > S.gold) continue;
      S.stufen[i] += n; const w = (staerke() - basis) / k; S.stufen[i] -= n;
      if (w > wert) { wert = w; best = i; }
    }
    return best;
  }
  function tippMarke() {
    const best = besterKauf();
    HELDEN.forEach((h, i) => $("held" + i).classList.toggle("bester", i === best));
  }
  // Kaufbare Helden außerhalb des sichtbaren Bereichs: Knopf unten (oder oben) in der Liste
  function listenHinweis() {
    const liste = $("heldenListe"), r = liste.getBoundingClientRect(), h = $("listenHinweis");
    const kaufbar = [...liste.querySelectorAll(".heldKarte:not(.versteckt)")].filter(k => !k.querySelector(".kaufKnopf").classList.contains("zuTeuer"));
    const unten = kaufbar.filter(k => k.getBoundingClientRect().top > r.bottom - 40);
    const oben = kaufbar.filter(k => k.getBoundingClientRect().bottom < r.top + 40);
    const ziel = unten[0] || oben[oben.length - 1], n = unten.length || oben.length;
    h.classList.toggle("an", !!ziel);
    h.classList.toggle("oben", !unten.length && !!oben.length);
    if (!ziel) return;
    const text = `${unten.length ? "▼" : "▲"} ${n} ${T(n === 1 ? "Held kaufbar" : "Helden kaufbar", n === 1 ? tr("hero to buy") : tr("heroes to buy"))}`;
    if (h.textContent !== text) h.textContent = text;
    h.onclick = () => ziel.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // ---------- Zonen ----------
  function zonen() {
    const leiste = $("zonenLeiste"); leiste.innerHTML = "";
    const n = innerWidth < 640 ? 5 : 8;   // am Handy weniger Gebietsknöpfe
    const von = Math.max(1, Math.min(S.zone - Math.floor((n - 1) / 2), S.hoechste - n + 2)), bis = von + n - 1;
    for (let z = von; z <= bis; z++) {
      const b = el("button", "zoneKnopf" + (z === S.zone ? " aktiv" : "") + (z > S.hoechste ? " zu" : "") + (istBoss(z) ? " boss" : ""), istBoss(z) ? `${ICON("krone")}<small>${z}</small>` : String(z));
      b.onclick = () => wechsleZone(z);
      leiste.appendChild(b);
    }
    $("zoneZurueck").disabled = S.zone <= 1;
    $("zoneVor").disabled = S.zone >= S.hoechste;
    $("vorwaerts").classList.toggle("an", S.vorwaerts);
    $("vorwaerts").innerHTML = ICON(S.vorwaerts ? "vor" : "pause");
    $("gebietName").textContent = `${N(LANDSCHAFTEN[landschaftVon(S.zone) % LANDSCHAFTEN.length])} · ${T("Gebiet", "Zone")} ${S.zone}`;
  }
  function landschaft() {
    const l = landschaftVon(S.zone);
    if (l === letzteLandschaft) return;
    letzteLandschaft = l;
    $("hintergrund").innerHTML = landschaftSvg(l);
    teilchen(TEILCHEN[LANDSCHAFTEN[l % LANDSCHAFTEN.length].deko]);
  }

  // ---------- Monster ----------
  function monsterNeu() {
    const m = $("monster");
    m.className = "monster kommt" + (M.boss ? " boss" : "") + (M.ober ? " ober" : "") + (M.schatz ? " schatz" : "") + (M.glitzer ? " glitzer" : "");
    m.innerHTML = monsterSvg(M.bild, M.li, M.ober ? "boss" : M.boss ? "wache" : M.schatz ? "schatz" : "normal") + (M.glitzer ? glitzerFunken() : "");
    $("monsterName").textContent = M.name;
    $("monsterName").className = M.boss ? "boss" : M.schatz ? "schatz" : M.glitzer ? "glitzer" : "";
    if (M.glitzer) { meldung(ICON("funkel") + T(" Ein Glitzer-Monster! Schnapp es dir!", " A glitter monster! Catch it!"), "gut"); ton.frei(); }
    $("bossUhr").classList.toggle("an", M.boss);
    landschaft(); lebenZeigen(); fortschritt();
  }
  function lebenZeigen() {
    const anteil = Math.max(0, M.leben / M.max);
    $("lebenBalken").style.width = (anteil * 100).toFixed(1) + "%";
    $("lebenText").textContent = `${zahl(Math.max(0, Math.ceil(M.leben)))} / ${zahl(M.max)}`;
  }
  function fortschritt() {
    const p = $("fortschritt");
    if (S.zone < S.hoechste) p.innerHTML = ICON("haken") + T(" Gebiet geschafft", " Zone cleared");
    else if (istBoss(S.zone)) p.textContent = M && M.ober && LANDSCHAFTEN[M.li].finale ? T("Hol die Farben zurück!", "Bring back the colors!") : T("Besiege den Wächter!", "Defeat the guardian!");
    else p.textContent = `${S.kills} / ${REGEL.monsterProGebiet} ${T("Monster", "monsters")}`;
  }
  function monsterBesiegt(gold) {
    const m = $("monster"); m.classList.add("weg");
    if (M.glitzer) meldung(`${ICON("funkel")}<span>${T(`<b>Glitzer gefangen!</b> +${zahl(gold)} Gold · neuer Stempel im Sammelbuch`, E`<b>Glitter caught!</b> +${zahl(gold)} gold · new stamp in your book`)}</span>`, "gut stickerMeldung");
    wolke();
    ton.besiegt();
    muenzen(gold, M.schatz || M.boss ? 10 : 4);
    lebenZeigen(); fortschritt();
  }
  function gebietFrei() {
    ton.frei(); zonen();
    if (istBoss(S.hoechste - 1)) meldung(ICON("krone") + T(" Wächter besiegt!", " Guardian defeated!"), "gut");
  }

  // ---------- Effekte ----------
  function funken(x, y) {
    const b = $("buehne"), f = el("div", "funken");
    f.style.left = x + "px"; f.style.top = y + "px";
    f.innerHTML = `<svg viewBox="-50 -50 100 100">${[...Array(7)].map((_, i) => { const w = i / 7 * 360 + Math.random() * 30; return `<path d="M0,-14 L3,-34 L0,-40 L-3,-34Z" fill="${i % 2 ? "#fff3a0" : "#fff"}" transform="rotate(${w.toFixed(0)})"/>`; }).join("")}<circle r="11" fill="#fff" opacity=".9"/></svg>`;
    b.appendChild(f); setTimeout(() => f.remove(), 380);
  }
  function wolke() {
    const b = $("buehne"), r = $("monster").getBoundingClientRect(), br = b.getBoundingClientRect();
    const w = el("div", "staubwolke");
    w.style.left = (r.left - br.left + r.width / 2) + "px"; w.style.top = (r.top - br.top + r.height * 0.62) + "px";
    w.innerHTML = [...Array(9)].map((_, i) => { const a = i / 9 * Math.PI * 2; return `<span style="--x:${(Math.cos(a) * 90).toFixed(0)}px;--y:${(Math.sin(a) * 50 - 10).toFixed(0)}px;--g:${(0.7 + Math.random() * 0.6).toFixed(2)}"></span>`; }).join("");
    b.appendChild(w); setTimeout(() => w.remove(), 650);
  }
  function teilchen(art) {
    const t = $("teilchen"); t.className = art; t.innerHTML = "";
    for (let i = 0; i < 22; i++) {
      const s = el("span");
      s.style.left = (Math.random() * 100).toFixed(1) + "%";
      s.style.top = (Math.random() * 100).toFixed(1) + "%";
      s.style.animationDelay = (-Math.random() * 14).toFixed(2) + "s";
      s.style.animationDuration = (9 + Math.random() * 9).toFixed(2) + "s";
      s.style.setProperty("--g", (0.6 + Math.random() * 0.9).toFixed(2));
      t.appendChild(s);
    }
  }

  function trefferZahl(d, krit, x, y) {
    const b = $("buehne"), r = b.getBoundingClientRect();
    if (x === undefined) { x = r.width / 2 + (Math.random() - 0.5) * 120; y = r.height * 0.45 + (Math.random() - 0.5) * 80; }
    const z = el("div", "trefferZahl" + (krit ? " krit" : ""), zahl(d));
    z.style.left = x + "px"; z.style.top = y + "px";
    b.appendChild(z); setTimeout(() => z.remove(), 900);
    if (krit) ton.krit();
  }
  function muenzen(gold, anzahl) {
    const b = $("buehne"), r = b.getBoundingClientRect(), ziel = $("goldAnzeige").getBoundingClientRect();
    for (let i = 0; i < anzahl; i++) {
      const m = el("div", "muenze", ICON("muenze"));
      const sx = r.left + r.width / 2 + (Math.random() - 0.5) * 120, sy = r.top + r.height * 0.55;
      m.style.left = sx + "px"; m.style.top = sy + "px";
      document.body.appendChild(m);
      const hx = (Math.random() - 0.5) * 160, hy = -60 - Math.random() * 60;
      m.animate([
        { transform: "translate(0,0) scale(0.6)" },
        { transform: `translate(${hx}px,${hy}px) scale(1.1)`, offset: 0.35 },
        { transform: `translate(${ziel.left + 20 - sx}px,${ziel.top + 10 - sy}px) scale(0.5)` },
      ], { duration: 750 + i * 40, easing: "ease-in-out" }).onfinish = () => { m.remove(); if (i === 0) { ton.muenze(); $("goldAnzeige").classList.remove("plopp"); void $("goldAnzeige").offsetWidth; $("goldAnzeige").classList.add("plopp"); } };
    }
    const t = el("div", "goldPlus", "+" + ICON("muenze") + " " + zahl(gold));
    t.style.left = r.width / 2 + "px"; t.style.top = r.height * 0.3 + "px";
    b.appendChild(t); setTimeout(() => t.remove(), 1100);
  }
  function meldung(text, art) {
    const m = el("div", "meldung " + (art || ""), text);
    $("meldungen").appendChild(m); setTimeout(() => m.remove(), 3200);
  }

  // ---------- Werte oben und Fähigkeiten ----------
  function werte() {
    $("goldWert").textContent = zahl(S.gold);
    $("bluetenWert").textContent = zahl(S.blueten);
    $("bluetenBox").title = T("Sternblüten: Lerne damit neue Kräfte im Sternenbaum", "Starblooms: learn new powers in the Star Tree");
    $("dpsWert").innerHTML = `${ICON("schwert")} ${zahl(gesamtDps())} ${T("pro Sek.", "DPS")} · ${ICON("faust")} ${zahl(klickSchaden())} ${T("pro Klick", "per click")}`;
    const neu = reiseBlueten();
    $("knopfReise").classList.toggle("bereit", neu > 0);
    $("knopfReise").classList.toggle("versteckt", S.rekord <= REGEL.staubAb && S.blueten === 0 && neu === 0);
  }
  function faehigkeiten() {
    const jetzt = Date.now();
    FAEHIGKEITEN.forEach(f => {
      const b = $("f-" + f.id), st = S.faehig[f.id] || {}, frei = faehigFrei(f);
      const aktiv = st.aktivBis > jetzt, wartet = st.bereitAb > jetzt;
      b.classList.toggle("gesperrt", !frei); b.classList.toggle("aktiv", aktiv); b.classList.toggle("wartet", wartet && !aktiv);
      b.style.setProperty("--anteil", aktiv ? (st.aktivBis - jetzt) / (faehigDauer(f) * 1000) : wartet ? (st.bereitAb - jetzt) / (faehigAbklingen(f) * 1000) : 0);
      b.querySelector(".fUhr").textContent = aktiv ? dauer((st.aktivBis - jetzt) / 1000) : wartet ? dauer((st.bereitAb - jetzt) / 1000) : "";
    });
  }
  function tick() {
    if (M) {
      lebenZeigen();
      if (M.boss && !M.tot) {
        const rest = Math.max(0, (M.bossEnde - Date.now()) / 1000);
        $("bossUhrText").textContent = rest.toFixed(1) + " s";
        $("bossUhrBalken").style.width = (rest / bossZeit() * 100) + "%";
      }
    }
    const jetzt = performance.now();
    if (jetzt - letzteAnzeige > 150) { letzteAnzeige = jetzt; alleHelden(); faehigkeiten(); }
  }

  // ---------- Fenster ----------
  function fenster(titel, inhalt, knoepfe) {
    fensterZu();
    const o = el("div", "overlay"); o.id = "overlay";
    const f = el("div", "fenster", `<h2>${titel}</h2><div class="fensterInhalt"></div><div class="fensterKnoepfe"></div>`);
    const fi = f.querySelector(".fensterInhalt");
    if (typeof inhalt === "string") fi.innerHTML = inhalt; else fi.appendChild(inhalt);
    (knoepfe || [[T("Schließen", "Close"), fensterZu]]).forEach(([t, fn, klasse]) => {
      const b = el("button", "knopf " + (klasse || ""), t); b.onclick = fn; f.querySelector(".fensterKnoepfe").appendChild(b);
    });
    o.appendChild(f); o.onclick = e => { if (e.target === o) fensterZu(); };
    document.body.appendChild(o);
    return f;
  }
  function fensterZu() { const o = $("overlay"); if (o) o.remove(); }
  function reiseFenster() {
    const neu = reiseBlueten();
    const text = neu > 0
      ? T(`<p>Deine Helden reisen zu den Sternen und beginnen ganz von vorn – mit <b>${zahl(neu)} neuen Sternblüten</b>.</p>
          <p>Mit Sternblüten lernst du im <b>Sternenbaum</b> neue Kräfte, die für immer bleiben. Gold, Heldenstufen und Verbesserungen gehen verloren.</p>`,
          E`<p>Your heroes travel to the stars and start over – with <b>${zahl(neu)} new Starblooms</b>.</p><p>Use Starblooms in the <b>Star Tree</b> to learn new powers that last forever. Gold, hero levels and upgrades are lost.</p>`)
      : T(`<p>Erreiche Gebiet ${REGEL.staubAb + 1}, um Sternblüten zu sammeln.</p>`, E`<p>Reach zone ${REGEL.staubAb + 1} to collect Starblooms.</p>`);
    fenster(`${ICON("reise")} ${T("Sternenreise", "Star Journey")}`, text, neu > 0
      ? [[T("Abbrechen", "Cancel"), fensterZu], [T("Zu den Sternen!", "To the stars!"), () => { fensterZu(); sternenreise(); }, "haupt"]]
      : undefined);
  }
  function optionen() {
    const s = S.stat;
    const inhalt = `<div class="optSprache"><span>${T("Sprache", "Language")}</span>
        <div class="sprachWahl" role="group" aria-label="Language / Sprache / 语言 / Язык / Idioma">${SPRACHEN.map(sp =>
          `<button type="button" class="flagge${sp === ZIELSPRACHE ? " aktiv" : ""}" aria-pressed="${sp === ZIELSPRACHE}" title="${SPRACH_NAMEN[sp]}" onclick="setzeSprache('${sp}')">${FLAGGEN[sp]}<span>${SPRACH_NAMEN[sp]}</span></button>`).join("")}</div></div>
      <div class="optZeile"><span>${T("Töne", "Sound")}</span><button class="knopf klein rund" id="tonKnopf">${ICON(S.ton ? "ton" : "stumm")}</button></div>
      <div class="optZeile"><span>${T("Einführung", "Tutorial")}</span><button class="knopf klein" id="einfKnopf">${T("Neu starten", "Restart")}</button></div>
      ${S.stat.ende ? `<div class="optZeile"><span>${T("Urkunde", "Certificate")}</span><button class="knopf klein" id="urkKnopf">${ICON("regenbogen")} ${T("Ansehen", "View")}</button></div>` : ""}
      <div class="optZeile"><span>${T("Neuigkeiten", "News")}</span><button class="knopf klein" onclick="app.neuigkeiten()">${ICON("funkel")} ${T("Was ist neu?", "What's new?")}</button></div>
      ${DESKTOP ? `<div class="optZeile"><span>${T("Vollbild", "Fullscreen")}</span><button class="knopf klein" onclick="window.desktop.vollbild()">${T("An / Aus (F11)", "On / Off (F11)")}</button></div>` : ""}
      <div class="optZeile"><span>${T("Version", "Version")}</span><span>${APP_VERSION}${DESKTOP ? "" : ` <button class="knopf klein" onclick="app.updatePruefen('hand')">${T("Nach Update suchen", "Check for update")}</button>`}</span></div>
      <h3>${T("Statistik", "Statistics")}</h3>
      <div class="statListe">
        <span>${T("Klicks", "Clicks")}</span><b>${zahl(s.klicks)}</b>
        <span>${T("Besiegte Monster", "Monsters defeated")}</span><b>${zahl(s.kills)}</b>
        <span>${T("Besiegte Wächter", "Guardians defeated")}</span><b>${zahl(s.bosse)}</b>
        <span>${T("Schatzwichtel", "Treasure sprites")}</span><b>${zahl(s.schaetze)}</b>
        <span>${T("Gold insgesamt", "Total gold")}</span><b>${zahl(s.gold)}</b>
        <span>${T("Höchstes Gebiet", "Highest zone")}</span><b>${zahl(S.rekord)}</b>
        <span>${T("Sternenreisen", "Star journeys")}</span><b>${zahl(s.reisen)}</b>
      </div>
      <p class="hinweis">${typeof editor === "undefined" ? T("Tasten: 1–5 Fähigkeiten · A automatisch weiter · ← → Gebiet", "Keys: 1–5 skills · A auto-advance · ← → zone") : T("Tasten: 1–5 Fähigkeiten · A automatisch weiter · ← → Gebiet · F8 Formel-Editor", "Keys: 1–5 skills · A auto-advance · ← → zone · F8 formula editor")}${DESKTOP ? " · F11 " + T("Vollbild", "Fullscreen") : ""}</p>`;
    const fo = fenster(`${ICON("zahnrad")} ${T("Optionen", "Options")}`, inhalt, [
      [T("Spielstand löschen", "Delete save"), () => { if (confirm(T("Wirklich alles löschen?", "Really delete everything?"))) { spielstandLoeschen(); geloescht = true; location.reload(); } }, "gefahr"],
      ...(DESKTOP ? [[T("Spiel beenden", "Quit game"), () => { speichern(); window.desktop.beenden(); }]] : []),
      [T("Schließen", "Close"), fensterZu, "haupt"],
    ]);
    if (S.stat.ende) fo.querySelector("#urkKnopf").onclick = () => ende.urkunde();
    fo.querySelector("#einfKnopf").onclick = () => { fensterZu(); einfuehrung.neuStarten(); };
    fo.querySelector("#tonKnopf").onclick = e => { S.ton = !S.ton; e.currentTarget.innerHTML = ICON(S.ton ? "ton" : "stumm"); };
  }
  function willkommen(sek, kills, gold) {
    fenster(T("Willkommen zurück!", "Welcome back!"),
      T(`<p>Deine Helden haben in ${dauer(sek)} <b>${zahl(kills)} Monster</b> besiegt und <b>${ICON("muenze")} ${zahl(gold)}</b> gesammelt.</p>`,
        E`<p>In ${dauer(sek)} your heroes defeated <b>${zahl(kills)} monsters</b> and collected <b>${ICON("muenze")} ${zahl(gold)}</b>.</p>`),
      [[T("Super!", "Great!"), fensterZu, "haupt"]]);
  }

  function alles() { landschaft(); zonen(); alleHelden(); faehigkeiten(); kaufMengeZeigen(); }
  return { aufbauen, alles, alleHelden, held, zonen, landschaft, monsterNeu, monsterBesiegt, gebietFrei, trefferZahl, meldung, faehigkeiten, tick, willkommen, fenster, fensterZu, tipp, werte };
})();
