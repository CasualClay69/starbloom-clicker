"use strict";
// =====================================================
//  STARBLOOM CLICKER – Anzeige
//
//  Alles, was man sieht und antippt:
//    1. Aufbau beim Start (Knöpfe, Heldenliste, Fähigkeiten, Tasten)
//    2. Heldenliste (Stufe, Preis, Verbesserungen, "Tipp!"-Marke)
//    3. Gebietsleiste und Landschaft
//    4. Monster, Lebensbalken, Fortschritt im Gebiet
//    5. Effekte (Funken, Staubwolke, Schadenszahlen, fliegende Münzen, Meldungen)
//    6. Werte oben und Fähigkeiten-Knöpfe, Bild-Takt
//    7. Fenster (allgemein, Sternenreise, Optionen, Willkommen zurück)
//    8. Nur am Handy: Heldenmenü und Kaufleiste unter der Bühne
//
//  Gerechnet wird in spiel.js – hier wird nur angezeigt.
// =====================================================
const ui = (() => {
  let letzteAnzeige = 0;        // wann die Heldenliste zuletzt aufgefrischt wurde
  let letzteLandschaft = -1;    // welche Landschaft gerade im Hintergrund ist


  // =====================================================
  //  1. Aufbau beim Start
  // =====================================================
  function aufbauen() {
    symboleUndTexte();
    kaufMengeKnoepfe();
    monsterKlicken();
    steuerung();
    heldenListeBauen();
    faehigkeitenBauen();
    heldenMenueBauen();
    kaufMengeZeigen();
  }

  // Symbole und Beschriftungen in die festen Elemente aus index.html einsetzen
  function symboleUndTexte() {
    $("titelLogo").innerHTML = `${ICON("bluete", "logoBluete")}<span class="logoText">Starbloom<b>Clicker</b></span>`;
    $("goldSymbol").innerHTML = ICON("muenze");
    $("bluetenSymbol").innerHTML = ICON("bluete");
    $("knopfEditor").innerHTML = ICON("formel");
    $("knopfOptionen").innerHTML = ICON("zahnrad");
    $("zoneZurueck").innerHTML = ICON("links");
    $("zoneVor").innerHTML = ICON("rechts");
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
  }

  // Die Knöpfe ×1 / ×10 / ×25 / Next / Max über der Heldenliste (am Handy auch in der Kaufleiste)
  function kaufMengeKnoepfe() {
    document.querySelectorAll(".kaufMenge button").forEach(knopf => {
      const menge = knopf.dataset.n;   // "1", "10", "25", "next" oder "max"
      if (menge === "max") knopf.textContent = T("Max", "Max");
      else if (menge === "next") knopf.textContent = T("Next", "Next");
      else knopf.textContent = "×" + menge;

      knopf.onclick = () => {
        if (menge === "next") S.stat.nextGewaehlt = (S.stat.nextGewaehlt || 0) + 1;   // für die Einführung
        S.kaufMenge = ["max", "next"].includes(menge) ? menge : Number(menge);
        kaufMengeZeigen();
        alleHelden();
      };

      // Erklärung, wenn man mit der Maus über "Next" fährt
      if (menge === "next") {
        knopf.onmouseenter = () => tipp(knopf, T(`<b>Next</b><br>Levelt den Helden bis zum nächsten Ziel: Verbesserung, Fähigkeit oder Schadens-Meilenstein (×${REGEL.meilenstein1Mal} alle ${REGEL.meilenstein1Alle} Stufen).`, E`<b>Next</b><br>Levels the hero up to the next goal: upgrade, skill or damage milestone (×${REGEL.meilenstein1Mal} every ${REGEL.meilenstein1Alle} levels).`));
        knopf.onmouseleave = () => tipp(null);
      }
    });
  }

  // Antippen des Monsters: Schaden, Funken, Ton und ein kleines Zucken
  function monsterKlicken() {
    $("monsterFlaeche").addEventListener("pointerdown", e => {
      const buehne = $("buehne").getBoundingClientRect();
      const x = e.clientX - buehne.left;
      const y = e.clientY - buehne.top;
      klick(x, y);
      funken(x, y);
      ton.klick();
      animationNeu($("monster"), "treffer");
    });
  }

  // Gebietsknöpfe, Sternenreise, Optionen, Editor und Tastatur
  function steuerung() {
    $("zoneZurueck").onclick = () => wechsleZone(S.zone - 1);
    $("zoneVor").onclick = () => wechsleZone(S.zone + 1);
    $("vorwaerts").onclick = () => {
      S.vorwaerts = !S.vorwaerts;
      zonen();
      // Wieder eingeschaltet? Dann gleich ins höchste Gebiet (außer man kämpft gerade gegen einen Wächter)
      if (S.vorwaerts && S.zone < S.hoechste && M && !M.boss) wechsleZone(S.hoechste);
    };
    $("knopfReise").onclick = reiseFenster;
    $("knopfOptionen").onclick = optionen;

    // Handy ↔ breiter Bildschirm: die Gebietsleiste hat dann unterschiedlich viele Knöpfe
    let warSchmal = innerWidth < 640;
    addEventListener("resize", () => {
      const istSchmal = innerWidth < 640;
      if (istSchmal !== warSchmal) {
        warSchmal = istSchmal;
        zonen();
      }
    });

    // Formel-Editor gibt es nur, wenn editor.js geladen ist (in der Steam-Fassung nicht)
    if (typeof editor === "undefined") $("knopfEditor").remove();
    else $("knopfEditor").onclick = () => editor.oeffnen();

    document.addEventListener("keydown", e => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;   // beim Tippen in Feldern nicht
      const zahlTaste = Number(e.key);
      if (zahlTaste >= 1 && zahlTaste <= FAEHIGKEITEN.length) faehigNutzen(FAEHIGKEITEN[zahlTaste - 1].id);
      if (e.key === "a" || e.key === "A") $("vorwaerts").click();
      if (e.key === "ArrowLeft") wechsleZone(S.zone - 1);
      if (e.key === "ArrowRight") wechsleZone(S.zone + 1);
      if (e.key === "F8" && typeof editor !== "undefined") { e.preventDefault(); editor.oeffnen(); }
      if (e.key === "Escape") { fensterZu(); heldenMenue(false); }
    });
  }

  // Eine Karte pro Held: Bild, Name, Werte, Verbesserungen, Kaufknopf
  function heldenListeBauen() {
    const liste = $("heldenListe");
    liste.innerHTML = "";
    HELDEN.forEach((held, heldNr) => {
      const karte = el("div", "heldKarte");
      karte.id = "held" + heldNr;
      karte.innerHTML = `<div class="heldPortrait">${heldSvg(held)}</div>
        <div class="heldInfo"><b class="heldName">${N(held)}</b><small class="heldRolle">${T(held.rolleDe, held.rolleEn)}</small>
          <div class="heldWerte"></div><div class="heldUps"></div></div>
        <button class="kaufKnopf"><span class="kaufText"></span><span class="kaufPreis"></span></button>
        <span class="tippMarke">${ICON("krit")}${T("Tipp!", "Tip!")}</span>`;
      karte.querySelector(".kaufKnopf").onclick = () => heldKaufen(heldNr);

      // Die runden Verbesserungs-Knöpfe
      const upsEl = karte.querySelector(".heldUps");
      held.ups.forEach((up, upNr) => {
        const knopf = el("button", "upKnopf", upSymbol(up[1]));
        knopf.onclick = () => upKaufen(heldNr, upNr);
        knopf.onmouseenter = () => tipp(knopf, upTipp(heldNr, upNr));
        knopf.onmouseleave = () => tipp(null);
        upsEl.appendChild(knopf);
      });
      liste.appendChild(karte);
    });
  }

  // Die 5 Fähigkeiten-Knöpfe unter dem Monster
  function faehigkeitenBauen() {
    const leiste = $("faehigLeiste");
    leiste.innerHTML = "";
    FAEHIGKEITEN.forEach((faehigkeit, nr) => {
      const knopf = el("button", "faehigKnopf", `<span class="fRing"></span><span class="fSymbol">${ICON(faehigkeit.symbol)}</span><span class="fTaste">${nr + 1}</span><span class="fUhr"></span>`);
      knopf.id = "f-" + faehigkeit.id;
      knopf.onclick = () => faehigNutzen(faehigkeit.id);
      knopf.onmouseenter = () => {
        const unten = faehigFrei(faehigkeit)
          ? T("Abklingzeit", "Cooldown") + ": " + dauer(faehigAbklingen(faehigkeit))
          : T(`Freischalten: ${N(HELDEN[faehigkeit.held])} Stufe ${faehigkeit.stufe}`, E`Unlock: ${N(HELDEN[faehigkeit.held])} level ${faehigkeit.stufe}`);
        tipp(knopf, `<b>${N(faehigkeit)}</b><br>${T(faehigkeit.textDe, faehigkeit.textEn)}<br><small>${unten}</small>`);
      };
      knopf.onmouseleave = () => tipp(null);
      leiste.appendChild(knopf);
    });
  }

  // Symbol für eine Verbesserungs-Art
  function upSymbol(art) {
    const symbole = { held: "schwert", alle: "gruppe", klick: "faust", klickDps: "funkel", krit: "krit", gold: "muenze" };
    return ICON(symbole[art] || "funkel");
  }

  // Text für den Tooltip einer Verbesserung: was sie macht und ob/was sie kostet
  function upTipp(heldNr, upNr) {
    const [abStufe] = HELDEN[heldNr].ups[upNr];
    let stand;
    if (upAktiv(heldNr, upNr)) stand = ICON("haken") + T(" gekauft", " bought");
    else if (S.stufen[heldNr] < abStufe) stand = T(`ab Stufe ${abStufe}`, E`from level ${abStufe}`);
    else stand = `${ICON("muenze")} ${zahl(upgradePreis(HELDEN[heldNr], abStufe))}`;
    return `<b>${upText(heldNr, upNr)}</b><br><small>${stand}</small>`;
  }

  // Kleines Erklär-Kästchen über einem Element (ziel = null → ausblenden)
  function tipp(ziel, html) {
    const kasten = $("tipp");
    if (!ziel) {
      kasten.classList.remove("an");
      return;
    }
    kasten.innerHTML = html;
    kasten.classList.add("an");
    const rahmen = ziel.getBoundingClientRect();
    // mittig über dem Ziel, aber nicht aus dem Bildschirm
    const links = rahmen.left + rahmen.width / 2 - kasten.offsetWidth / 2;
    kasten.style.left = Math.min(innerWidth - kasten.offsetWidth - 8, Math.max(8, links)) + "px";
    kasten.style.top = Math.max(8, rahmen.top - kasten.offsetHeight - 8) + "px";
  }

  // Den gewählten Mengen-Knopf hervorheben
  function kaufMengeZeigen() {
    document.querySelectorAll(".kaufMenge button").forEach(knopf => {
      knopf.classList.toggle("aktiv", String(S.kaufMenge) === knopf.dataset.n);
    });
  }

  // Eine CSS-Animation neu starten (Klasse weg, Element kurz "anfassen", Klasse wieder dran)
  function animationNeu(element, klasse) {
    element.classList.remove(klasse);
    void element.offsetWidth;
    element.classList.add(klasse);
  }


  // =====================================================
  //  2. Heldenliste
  // =====================================================

  // Bis zu welchem Helden die Liste reicht: alle, die man hat, plus einer als Ausblick
  function sichtbarBis() {
    let anzahl = 0;
    while (anzahl < HELDEN.length && S.stufen[anzahl] > 0) anzahl++;
    return Math.min(HELDEN.length - 1, anzahl + 1);
  }

  // Eine Heldenkarte auffrischen
  function held(heldNr) {
    const h = HELDEN[heldNr];
    const karte = $("held" + heldNr);
    const L = S.stufen[heldNr];
    const bis = sichtbarBis();

    karte.classList.toggle("versteckt", heldNr > bis);
    // Ausblick: der nächste Held ist grau, solange man den davor auch noch nicht hat
    karte.classList.toggle("ausblick", heldNr === bis && L === 0 && heldNr > 0 && S.stufen[heldNr - 1] === 0);

    // Werte-Zeile: Stufe und Schaden
    karte.querySelector(".heldWerte").innerHTML = h.klick
      ? `${T("Stufe", "Lvl")} <b>${L}</b> · ${ICON("faust")} ${zahl(klickSchaden())} ${T("pro Klick", "per click")}`
      : `${T("Stufe", "Lvl")} <b>${L}</b> · ${ICON("schwert")} ${zahl(heldDps(heldNr))} ${T("pro Sek.", "DPS")}`;

    // Kaufknopf: was er kauft und was es kostet
    const anzahl = kaufAnzahl(heldNr);
    const preis = heldKostenN(h, L, anzahl);
    karte.querySelector(".kaufText").textContent = kaufText(L, anzahl);
    karte.querySelector(".kaufPreis").innerHTML = ICON("muenze") + " " + zahl(preis);

    const knopf = karte.querySelector(".kaufKnopf");
    knopf.classList.toggle("zuTeuer", preis > S.gold);
    // Sparbalken im Knopf: wie viel vom Preis man schon hat
    knopf.style.setProperty("--anteil", Math.min(100, S.gold / Math.max(1, preis) * 100).toFixed(1) + "%");

    // Verbesserungs-Knöpfe: gekauft, gesperrt (Stufe zu niedrig) oder kaufbar
    karte.querySelectorAll(".upKnopf").forEach((upKnopf, upNr) => {
      const [abStufe] = h.ups[upNr];
      const gekauft = upAktiv(heldNr, upNr);
      upKnopf.classList.toggle("gekauft", gekauft);
      upKnopf.classList.toggle("gesperrt", !gekauft && L < abStufe);
      upKnopf.classList.toggle("kaufbar", !gekauft && L >= abStufe && upgradePreis(h, abStufe) <= S.gold);
    });
  }

  // Was der Kaufknopf kauft, z. B. "Anheuern", "+10 Stufen" oder "bis Stufe 25"
  function kaufText(L, anzahl) {
    if (S.kaufMenge === "next") return T(`bis Stufe ${L + anzahl}`, E`to level ${L + anzahl}`);
    if (L === 0) return T("Anheuern", "Hire");
    if (anzahl === 1) return T("+1 Stufe", "+1 level");
    return T(`+${anzahl} Stufen`, E`+${anzahl} levels`);
  }

  function alleHelden() {
    for (let nr = 0; nr < HELDEN.length; nr++) held(nr);
    const bester = tippMarke();
    listenHinweis();
    schnellKauf(bester);
    werte();
  }

  // Welcher Kauf bringt gerade am meisten Schaden pro Gold?
  // Dafür wird jeder Kauf kurz "ausprobiert" und danach wieder zurückgenommen.
  // Klicks zählen mit (angenommen: 4 Klicks pro Sekunde).
  // auchZuTeuer = true: auch Käufe mitzählen, für die das Gold noch nicht reicht
  const KLICKS_ANNAHME = 4;
  function besterKauf(auchZuTeuer = false) {
    const staerke = () => gesamtDps() + KLICKS_ANNAHME * klickSchaden();
    const vorher = staerke();
    let bester = -1, besterWert = 0;

    for (let nr = 0; nr <= sichtbarBis(); nr++) {
      const anzahl = kaufAnzahl(nr);
      const preis = heldKostenN(HELDEN[nr], S.stufen[nr], anzahl);
      if (anzahl <= 0 || (preis > S.gold && !auchZuTeuer)) continue;

      S.stufen[nr] += anzahl;                          // ausprobieren ...
      const wert = (staerke() - vorher) / preis;
      S.stufen[nr] -= anzahl;                          // ... und zurücknehmen

      if (wert > besterWert) { besterWert = wert; bester = nr; }
    }
    return bester;
  }

  // Die "Tipp!"-Marke am besten Kauf
  function tippMarke() {
    const bester = besterKauf();
    HELDEN.forEach((h, nr) => $("held" + nr).classList.toggle("bester", nr === bester));
    return bester;
  }

  // Gibt es kaufbare Helden, die man gerade nicht sieht (weggescrollt)?
  // Dann erscheint unten (oder oben) in der Liste ein Knopf "▼ 2 Helden kaufbar".
  function listenHinweis() {
    const liste = $("heldenListe");
    const rahmen = liste.getBoundingClientRect();
    const hinweis = $("listenHinweis");

    const kaufbar = [...liste.querySelectorAll(".heldKarte:not(.versteckt)")]
      .filter(karte => !karte.querySelector(".kaufKnopf").classList.contains("zuTeuer"));
    const unten = kaufbar.filter(karte => karte.getBoundingClientRect().top > rahmen.bottom - 40);
    const oben = kaufbar.filter(karte => karte.getBoundingClientRect().bottom < rahmen.top + 40);

    const ziel = unten[0] || oben[oben.length - 1];
    const anzahl = unten.length || oben.length;
    hinweis.classList.toggle("an", !!ziel);
    hinweis.classList.toggle("oben", !unten.length && !!oben.length);
    if (!ziel) return;

    const pfeil = unten.length ? "▼" : "▲";
    const text = `${pfeil} ${anzahl} ${T(anzahl === 1 ? "Held kaufbar" : "Helden kaufbar", anzahl === 1 ? tr("hero to buy") : tr("heroes to buy"))}`;
    if (hinweis.textContent !== text) hinweis.textContent = text;
    hinweis.onclick = () => ziel.scrollIntoView({ behavior: "smooth", block: "center" });
  }


  // =====================================================
  //  3. Gebiete und Landschaft
  // =====================================================

  // Die Gebietsleiste oben auf der Bühne (Knöpfe 1, 2, 3, Krone, ...)
  function zonen() {
    const leiste = $("zonenLeiste");
    leiste.innerHTML = "";

    // Welche Gebiete zeigen? Das aktuelle möglichst in der Mitte, ein gesperrtes am Ende als Ausblick
    const anzahl = innerWidth < 640 ? 5 : 8;   // am Handy weniger Knöpfe
    const von = Math.max(1, Math.min(S.zone - Math.floor((anzahl - 1) / 2), S.hoechste - anzahl + 2));
    const bis = von + anzahl - 1;

    for (let z = von; z <= bis; z++) {
      let klassen = "zoneKnopf";
      if (z === S.zone) klassen += " aktiv";
      if (z > S.hoechste) klassen += " zu";
      if (istBoss(z)) klassen += " boss";
      const inhalt = istBoss(z) ? `${ICON("krone")}<small>${z}</small>` : String(z);
      const knopf = el("button", klassen, inhalt);
      knopf.onclick = () => wechsleZone(z);
      leiste.appendChild(knopf);
    }

    $("zoneZurueck").disabled = S.zone <= 1;
    $("zoneVor").disabled = S.zone >= S.hoechste;
    $("vorwaerts").classList.toggle("an", S.vorwaerts);
    $("vorwaerts").innerHTML = ICON(S.vorwaerts ? "vor" : "pause");
    $("gebietName").innerHTML = `<span>${N(LANDSCHAFTEN[landschaftVon(S.zone) % LANDSCHAFTEN.length])} ·</span> <span>${T("Gebiet", "Zone")} ${S.zone}</span>`;
  }

  // Hintergrund und fliegende Teilchen (Blüten, Sporen, Schnee, ...) – nur beim Landschaftswechsel neu
  function landschaft() {
    const nr = landschaftVon(S.zone);
    if (nr === letzteLandschaft) return;
    letzteLandschaft = nr;
    $("hintergrund").innerHTML = landschaftSvg(nr);
    teilchen(TEILCHEN[LANDSCHAFTEN[nr % LANDSCHAFTEN.length].deko]);
  }


  // =====================================================
  //  4. Monster
  // =====================================================

  // Ein neues Monster zeigen
  function monsterNeu() {
    const monsterEl = $("monster");
    let klassen = "monster kommt";
    if (M.boss) klassen += " boss";
    if (M.ober) klassen += " ober";
    if (M.schatz) klassen += " schatz";
    if (M.glitzer) klassen += " glitzer";
    monsterEl.className = klassen;

    let sorte = "normal";
    if (M.schatz) sorte = "schatz";
    if (M.boss) sorte = "wache";
    if (M.ober) sorte = "boss";
    monsterEl.innerHTML = monsterSvg(M.bild, M.li, sorte) + (M.glitzer ? glitzerFunken() : "");

    const nameEl = $("monsterName");
    nameEl.textContent = M.name;
    nameEl.className = M.boss ? "boss" : M.schatz ? "schatz" : M.glitzer ? "glitzer" : "";

    if (M.glitzer) {
      meldung(ICON("funkel") + T(" Ein Glitzer-Monster! Schnapp es dir!", " A glitter monster! Catch it!"), "gut");
      ton.frei();
    }
    $("bossUhr").classList.toggle("an", M.boss);
    landschaft();
    lebenZeigen();
    fortschritt();
  }

  // Der rote Lebensbalken
  function lebenZeigen() {
    const anteil = Math.max(0, M.leben / M.max);
    $("lebenBalken").style.width = (anteil * 100).toFixed(1) + "%";
    $("lebenText").textContent = `${zahl(Math.max(0, Math.ceil(M.leben)))} / ${zahl(M.max)}`;
  }

  // Die Zeile unter dem Balken: "3 / 8 Monster", "Besiege den Wächter!" oder "Gebiet geschafft"
  function fortschritt() {
    const zeile = $("fortschritt");
    if (S.zone < S.hoechste) {
      zeile.innerHTML = ICON("haken") + T(" Gebiet geschafft", " Zone cleared");
    } else if (istBoss(S.zone)) {
      const istNimmerbunt = M && M.ober && LANDSCHAFTEN[M.li].finale;
      zeile.textContent = istNimmerbunt ? T("Hol die Farben zurück!", "Bring back the colors!") : T("Besiege den Wächter!", "Defeat the guardian!");
    } else {
      zeile.textContent = `${Math.min(S.kills, gebietsMonster())} / ${gebietsMonster()} ${T("Monster", "monsters")}`;
    }
  }

  // Das Monster ist besiegt: verschwinden, Staubwolke, Münzen
  function monsterBesiegt(gold) {
    $("monster").classList.add("weg");
    if (M.glitzer) {
      meldung(`${ICON("funkel")}<span>${T(`<b>Glitzer gefangen!</b> +${zahl(gold)} Gold · neuer Stempel im Sammelbuch`, E`<b>Glitter caught!</b> +${zahl(gold)} gold · new stamp in your book`)}</span>`, "gut stickerMeldung");
    }
    wolke();
    ton.besiegt();
    muenzen(gold, M.schatz || M.boss ? 10 : 4);   // bei Schatz und Wächter mehr Münzen
    lebenZeigen();
    fortschritt();
  }

  // Ein neues Gebiet ist frei
  function gebietFrei() {
    ton.frei();
    zonen();
    if (istBoss(S.hoechste - 1)) meldung(ICON("krone") + T(" Wächter besiegt!", " Guardian defeated!"), "gut");
  }


  // =====================================================
  //  5. Effekte
  // =====================================================

  // Kleiner Stern-Blitz an der Klickstelle
  function funken(x, y) {
    const buehne = $("buehne");
    const funkenEl = el("div", "funken");
    funkenEl.style.left = x + "px";
    funkenEl.style.top = y + "px";

    // 7 Strahlen in zufälligen Richtungen, abwechselnd gelb und weiß
    let strahlen = "";
    for (let i = 0; i < 7; i++) {
      const winkel = i / 7 * 360 + Math.random() * 30;
      strahlen += `<path d="M0,-14 L3,-34 L0,-40 L-3,-34Z" fill="${i % 2 ? "#fff3a0" : "#fff"}" transform="rotate(${winkel.toFixed(0)})"/>`;
    }
    funkenEl.innerHTML = `<svg viewBox="-50 -50 100 100">${strahlen}<circle r="11" fill="#fff" opacity=".9"/></svg>`;

    buehne.appendChild(funkenEl);
    setTimeout(() => funkenEl.remove(), 380);
  }

  // Staubwolke, wenn ein Monster besiegt ist (9 Wölkchen fliegen im Kreis auseinander)
  function wolke() {
    const buehne = $("buehne");
    const monster = $("monster").getBoundingClientRect();
    const buehneRahmen = buehne.getBoundingClientRect();
    const wolkeEl = el("div", "staubwolke");
    wolkeEl.style.left = (monster.left - buehneRahmen.left + monster.width / 2) + "px";
    wolkeEl.style.top = (monster.top - buehneRahmen.top + monster.height * 0.62) + "px";

    let woelkchen = "";
    for (let i = 0; i < 9; i++) {
      const winkel = i / 9 * Math.PI * 2;
      const x = (Math.cos(winkel) * 90).toFixed(0);
      const y = (Math.sin(winkel) * 50 - 10).toFixed(0);
      const groesse = (0.7 + Math.random() * 0.6).toFixed(2);
      woelkchen += `<span style="--x:${x}px;--y:${y}px;--g:${groesse}"></span>`;
    }
    wolkeEl.innerHTML = woelkchen;

    buehne.appendChild(wolkeEl);
    setTimeout(() => wolkeEl.remove(), 650);
  }

  // 22 Teilchen, die durch die Landschaft schweben (art = CSS-Klasse, z. B. Blüten oder Schnee)
  function teilchen(art) {
    const behaelter = $("teilchen");
    behaelter.className = art;
    behaelter.innerHTML = "";
    for (let i = 0; i < 22; i++) {
      const t = el("span");
      t.style.left = (Math.random() * 100).toFixed(1) + "%";
      t.style.top = (Math.random() * 100).toFixed(1) + "%";
      t.style.animationDelay = (-Math.random() * 14).toFixed(2) + "s";      // nicht alle gleichzeitig
      t.style.animationDuration = (9 + Math.random() * 9).toFixed(2) + "s";  // unterschiedlich schnell
      t.style.setProperty("--g", (0.6 + Math.random() * 0.9).toFixed(2));    // unterschiedlich groß
      behaelter.appendChild(t);
    }
  }

  // Schadenszahl, die nach oben schwebt. Ohne x/y: irgendwo in der Mitte der Bühne.
  function trefferZahl(schadenWert, krit, x, y) {
    const buehne = $("buehne");
    const rahmen = buehne.getBoundingClientRect();
    if (x === undefined) {
      x = rahmen.width / 2 + (Math.random() - 0.5) * 120;
      y = rahmen.height * 0.45 + (Math.random() - 0.5) * 80;
    }
    const zahlEl = el("div", "trefferZahl" + (krit ? " krit" : ""), zahl(schadenWert));
    zahlEl.style.left = x + "px";
    zahlEl.style.top = y + "px";
    buehne.appendChild(zahlEl);
    setTimeout(() => zahlEl.remove(), 900);
    if (krit) ton.krit();
  }

  // Münzen fliegen vom Monster hoch und dann zur Gold-Anzeige oben
  function muenzen(gold, anzahl) {
    const buehne = $("buehne");
    const rahmen = buehne.getBoundingClientRect();
    const ziel = $("goldAnzeige").getBoundingClientRect();

    for (let i = 0; i < anzahl; i++) {
      const muenze = el("div", "muenze", ICON("muenze"));
      const startX = rahmen.left + rahmen.width / 2 + (Math.random() - 0.5) * 120;
      const startY = rahmen.top + rahmen.height * 0.55;
      muenze.style.left = startX + "px";
      muenze.style.top = startY + "px";
      document.body.appendChild(muenze);

      // Erst ein Hüpfer in eine zufällige Richtung, dann zur Gold-Anzeige
      const hupfX = (Math.random() - 0.5) * 160;
      const hupfY = -60 - Math.random() * 60;
      const flug = muenze.animate([
        { transform: "translate(0,0) scale(0.6)" },
        { transform: `translate(${hupfX}px,${hupfY}px) scale(1.1)`, offset: 0.35 },
        { transform: `translate(${ziel.left + 20 - startX}px,${ziel.top + 10 - startY}px) scale(0.5)` },
      ], { duration: 750 + i * 40, easing: "ease-in-out" });

      flug.onfinish = () => {
        muenze.remove();
        if (i === 0) {   // die erste Münze, die ankommt: Klimpern und die Gold-Anzeige hüpft
          ton.muenze();
          animationNeu($("goldAnzeige"), "plopp");
        }
      };
    }

    // "+123 Gold" über dem Monster
    const plus = el("div", "goldPlus", "+" + ICON("muenze") + " " + zahl(gold));
    plus.style.left = rahmen.width / 2 + "px";
    plus.style.top = rahmen.height * 0.3 + "px";
    buehne.appendChild(plus);
    setTimeout(() => plus.remove(), 1100);
  }

  // Kurze Meldung oben (verschwindet nach 3,2 Sekunden). art: CSS-Klasse wie "gut" oder "schlecht"
  function meldung(text, art) {
    const meldungEl = el("div", "meldung " + (art || ""), text);
    $("meldungen").appendChild(meldungEl);
    setTimeout(() => meldungEl.remove(), 3200);
  }


  // =====================================================
  //  6. Werte oben, Fähigkeiten, Bild-Takt
  // =====================================================

  // Gold, Sternblüten, Schaden und der Sternenreise-Knopf
  function werte() {
    $("goldWert").textContent = zahl(S.gold);
    $("dpsWert").innerHTML = `${ICON("schwert")} ${zahl(gesamtDps())} ${T("pro Sek.", "DPS")} · ${ICON("faust")} ${zahl(klickSchaden())} ${T("pro Klick", "per click")}`;

    // Sternenreise-Knopf: leuchtet, wenn eine Reise Sternblüten bringt; vorher ganz versteckt.
    // Die Sternblüten-Anzeige erscheint erst zusammen mit ihm (vorher stünde dort nur "0")
    // und zeigt dazu, wie viele Blüten die nächste Reise bringt: "12 +5".
    const neu = reiseBlueten();
    const nochNichts = S.rekord <= REGEL.staubAb && S.blueten === 0 && neu === 0;
    $("knopfReise").classList.toggle("bereit", neu > 0);
    $("knopfReise").classList.toggle("versteckt", nochNichts);
    $("bluetenBox").classList.toggle("versteckt", nochNichts);
    $("bluetenWert").innerHTML = zahl(S.blueten) + (neu > 0 ? ` <span class="bluetenNeu">+${zahl(neu)}</span>` : "");
    $("bluetenBox").title = neu > 0
      ? T(`Sternblüten: Lerne damit neue Kräfte im Sternenbaum. Eine Sternenreise bringt dir jetzt +${zahl(neu)}.`, E`Starblooms: learn new powers in the Star Tree. A Star Journey gives you +${zahl(neu)} now.`)
      : T("Sternblüten: Lerne damit neue Kräfte im Sternenbaum", "Starblooms: learn new powers in the Star Tree");
  }

  // Fähigkeiten-Knöpfe: gesperrt, aktiv (wirkt gerade) oder wartet (lädt), mit Uhr und Ring
  function faehigkeiten() {
    const jetzt = Date.now();
    FAEHIGKEITEN.forEach(faehigkeit => {
      const knopf = $("f-" + faehigkeit.id);
      const stand = S.faehig[faehigkeit.id] || {};
      const aktiv = stand.aktivBis > jetzt;
      const wartet = stand.bereitAb > jetzt;

      knopf.classList.toggle("gesperrt", !faehigFrei(faehigkeit));
      knopf.classList.toggle("aktiv", aktiv);
      knopf.classList.toggle("wartet", wartet && !aktiv);

      // Ring: wie viel von der Wirk- bzw. Wartezeit noch übrig ist (1 = alles, 0 = nichts)
      let anteil = 0, restSekunden = null;
      if (aktiv) {
        anteil = (stand.aktivBis - jetzt) / (faehigDauer(faehigkeit) * 1000);
        restSekunden = (stand.aktivBis - jetzt) / 1000;
      } else if (wartet) {
        anteil = (stand.bereitAb - jetzt) / (faehigAbklingen(faehigkeit) * 1000);
        restSekunden = (stand.bereitAb - jetzt) / 1000;
      }
      knopf.style.setProperty("--anteil", anteil);
      knopf.querySelector(".fUhr").textContent = restSekunden === null ? "" : dauer(restSekunden);
    });
  }

  // Wird bei jedem Bild aufgerufen (ca. 60× pro Sekunde)
  function tick() {
    if (M) {
      lebenZeigen();
      // Wächter-Uhr
      if (M.boss && !M.tot) {
        const rest = Math.max(0, (M.bossEnde - Date.now()) / 1000);
        $("bossUhrText").textContent = rest.toFixed(1) + " s";
        $("bossUhrBalken").style.width = (rest / bossZeit() * 100) + "%";
      }
    }
    // Heldenliste und Fähigkeiten nur etwa 6× pro Sekunde (das ist aufwendiger)
    const jetzt = performance.now();
    if (jetzt - letzteAnzeige > 150) {
      letzteAnzeige = jetzt;
      alleHelden();
      faehigkeiten();
    }
  }


  // =====================================================
  //  7. Fenster
  // =====================================================

  // Ein Fenster öffnen (ein vorher offenes wird geschlossen).
  //   titel   – Überschrift (darf Symbole enthalten)
  //   inhalt  – HTML-Text oder ein Element
  //   knoepfe – Liste aus [Text, Funktion, CSS-Klasse]; ohne Angabe gibt es nur "Schließen"
  // Gibt das Fenster-Element zurück.
  function fenster(titel, inhalt, knoepfe) {
    fensterZu();
    const overlay = el("div", "overlay");
    overlay.id = "overlay";
    const fensterEl = el("div", "fenster", `<h2>${titel}</h2><div class="fensterInhalt"></div><div class="fensterKnoepfe"></div>`);

    const inhaltEl = fensterEl.querySelector(".fensterInhalt");
    if (typeof inhalt === "string") inhaltEl.innerHTML = inhalt;
    else inhaltEl.appendChild(inhalt);

    const knopfListe = knoepfe || [[T("Schließen", "Close"), fensterZu]];
    for (const [text, aktion, klasse] of knopfListe) {
      const knopf = el("button", "knopf " + (klasse || ""), text);
      knopf.onclick = aktion;
      fensterEl.querySelector(".fensterKnoepfe").appendChild(knopf);
    }

    overlay.appendChild(fensterEl);
    // Klick auf den dunklen Rand schließt das Fenster
    overlay.onclick = e => { if (e.target === overlay) fensterZu(); };
    document.body.appendChild(overlay);
    return fensterEl;
  }

  function fensterZu() {
    const overlay = $("overlay");
    if (overlay) overlay.remove();
  }

  // Fenster "Sternenreise": erklären und fragen
  function reiseFenster() {
    const neu = reiseBlueten();
    let text, knoepfe;
    if (neu > 0) {
      text = T(`<p>Deine Helden reisen zu den Sternen und beginnen ganz von vorn – mit <b>${zahl(neu)} neuen Sternblüten</b>.</p>
          <p>Mit Sternblüten lernst du im <b>Sternenbaum</b> neue Kräfte, die für immer bleiben. Gold, Heldenstufen und Verbesserungen gehen verloren.</p>`,
          E`<p>Your heroes travel to the stars and start over – with <b>${zahl(neu)} new Starblooms</b>.</p><p>Use Starblooms in the <b>Star Tree</b> to learn new powers that last forever. Gold, hero levels and upgrades are lost.</p>`);
      knoepfe = [
        [T("Abbrechen", "Cancel"), fensterZu],
        [T("Zu den Sternen!", "To the stars!"), () => { fensterZu(); sternenreise(); }, "haupt"],
      ];
    } else {
      text = T(`<p>Erreiche Gebiet ${REGEL.staubAb + 1}, um Sternblüten zu sammeln.</p>`, E`<p>Reach zone ${REGEL.staubAb + 1} to collect Starblooms.</p>`);
      knoepfe = undefined;   // nur "Schließen"
    }
    fenster(`${ICON("reise")} ${T("Sternenreise", "Star Journey")}`, text, knoepfe);
  }

  // Fenster "Optionen": Sprache, Töne, Einführung, Urkunde, Neuigkeiten, Version, Statistik
  function optionen() {
    const stat = S.stat;

    // Sprachwahl mit Flaggen
    const flaggen = SPRACHEN.map(sprache =>
      `<button type="button" class="flagge${sprache === ZIELSPRACHE ? " aktiv" : ""}" aria-pressed="${sprache === ZIELSPRACHE}" title="${SPRACH_NAMEN[sprache]}" onclick="setzeSprache('${sprache}')">${FLAGGEN[sprache]}<span>${SPRACH_NAMEN[sprache]}</span></button>`
    ).join("");

    // Zeilen, die es nur manchmal gibt
    const urkundeZeile = S.stat.ende
      ? `<div class="optZeile"><span>${T("Urkunde", "Certificate")}</span><button class="knopf klein" id="urkKnopf">${ICON("regenbogen")} ${T("Ansehen", "View")}</button></div>`
      : "";
    const vollbildZeile = DESKTOP
      ? `<div class="optZeile"><span>${T("Vollbild", "Fullscreen")}</span><button class="knopf klein" onclick="window.desktop.vollbild()">${T("An / Aus (F11)", "On / Off (F11)")}</button></div>`
      : "";
    const updateKnopf = DESKTOP ? "" : ` <button class="knopf klein" onclick="app.updatePruefen('hand')">${T("Nach Update suchen", "Check for update")}</button>`;

    // Tasten-Hinweis unten (F8 nur, wenn es den Editor gibt; F11 nur in der Steam-Fassung)
    const tasten = typeof editor === "undefined"
      ? T("Tasten: 1–5 Fähigkeiten · A automatisch weiter · ← → Gebiet", "Keys: 1–5 skills · A auto-advance · ← → zone")
      : T("Tasten: 1–5 Fähigkeiten · A automatisch weiter · ← → Gebiet · F8 Formel-Editor", "Keys: 1–5 skills · A auto-advance · ← → zone · F8 formula editor");
    const tastenF11 = DESKTOP ? " · F11 " + T("Vollbild", "Fullscreen") : "";

    // Farbstil: Rosa-Version oder Blau-Version
    const stil = aktuellerStil();
    const stilKnopf = (id, text) =>
      `<button type="button" class="stilKnopf ${id}${stil === id ? " aktiv" : ""}" data-stil="${id}" aria-pressed="${stil === id}" onclick="setzeStil('${id}')"><i></i>${text}</button>`;

    const inhalt = `<div class="optSprache"><span>${T("Sprache", "Language")}</span>
        <div class="sprachWahl" role="group" aria-label="Language / Sprache / 语言 / Язык / Idioma">${flaggen}</div></div>
      <div class="stilWahl" role="group" aria-label="${T("Farben", "Colors")}">${stilKnopf("rosa", T("Rosa-Version", "Pink version"))}${stilKnopf("blau", T("Blau-Version", "Blue version"))}</div>
      <div class="optZeile"><span>${T("Töne", "Sound")}</span><button class="knopf klein rund" id="tonKnopf">${ICON(S.ton ? "ton" : "stumm")}</button></div>
      <div class="optZeile"><span>${T("Einführung", "Tutorial")}</span><button class="knopf klein" id="einfKnopf">${T("Neu starten", "Restart")}</button></div>
      ${urkundeZeile}
      <div class="optZeile"><span>${T("Neuigkeiten", "News")}</span><button class="knopf klein" onclick="app.neuigkeiten()">${ICON("funkel")} ${T("Was ist neu?", "What's new?")}</button></div>
      ${vollbildZeile}
      <div class="optZeile"><span>${T("Version", "Version")}</span><span>${APP_VERSION}${updateKnopf}</span></div>
      <h3>${T("Statistik", "Statistics")}</h3>
      <div class="statListe">
        <span>${T("Klicks", "Clicks")}</span><b>${zahl(stat.klicks)}</b>
        <span>${T("Besiegte Monster", "Monsters defeated")}</span><b>${zahl(stat.kills)}</b>
        <span>${T("Besiegte Wächter", "Guardians defeated")}</span><b>${zahl(stat.bosse)}</b>
        <span>${T("Schatzwichtel", "Treasure sprites")}</span><b>${zahl(stat.schaetze)}</b>
        <span>${T("Gold insgesamt", "Total gold")}</span><b>${zahl(stat.gold)}</b>
        <span>${T("Höchstes Gebiet", "Highest zone")}</span><b>${zahl(S.rekord)}</b>
        <span>${T("Sternenreisen", "Star journeys")}</span><b>${zahl(stat.reisen)}</b>
      </div>
      <p class="hinweis">${tasten}${tastenF11}</p>`;

    const loeschen = () => {
      if (!confirm(T("Wirklich alles löschen?", "Really delete everything?"))) return;
      spielstandLoeschen();
      geloescht = true;   // verhindert, dass beim Neuladen der alte Stand wieder gespeichert wird
      location.reload();
    };
    const knoepfe = [[T("Spielstand löschen", "Delete save"), loeschen, "gefahr"]];
    if (DESKTOP) knoepfe.push([T("Spiel beenden", "Quit game"), () => { speichern(); window.desktop.beenden(); }]);
    knoepfe.push([T("Schließen", "Close"), fensterZu, "haupt"]);

    const fensterEl = fenster(`${ICON("zahnrad")} ${T("Optionen", "Options")}`, inhalt, knoepfe);
    if (S.stat.ende) fensterEl.querySelector("#urkKnopf").onclick = () => ende.urkunde();
    fensterEl.querySelector("#einfKnopf").onclick = () => { fensterZu(); einfuehrung.neuStarten(); };
    fensterEl.querySelector("#tonKnopf").onclick = e => {
      S.ton = !S.ton;
      e.currentTarget.innerHTML = ICON(S.ton ? "ton" : "stumm");
    };
  }

  // Fenster "Willkommen zurück!" nach einer Pause
  function willkommen(sekunden, monster, gold) {
    fenster(T("Willkommen zurück!", "Welcome back!"),
      T(`<p>Deine Helden haben in ${dauer(sekunden)} <b>${zahl(monster)} Monster</b> besiegt und <b>${ICON("muenze")} ${zahl(gold)}</b> gesammelt.</p>`,
        E`<p>In ${dauer(sekunden)} your heroes defeated <b>${zahl(monster)} monsters</b> and collected <b>${ICON("muenze")} ${zahl(gold)}</b>.</p>`),
      [[T("Super!", "Great!"), fensterZu, "haupt"]]);
  }

  // Alles neu anzeigen (nach Laden, Sternenreise, ...)
  function alles() {
    landschaft();
    zonen();
    alleHelden();
    faehigkeiten();
    kaufMengeZeigen();
  }

  // =====================================================
  //  8. Nur am Handy: Heldenmenü und Kaufleiste
  //
  //  Am Handy ist die Bühne groß. Die Heldenliste ist ein Menü, das von unten
  //  hereinfährt (Knopf "Helden"). Unter der Bühne liegen zwei große Kaufknöpfe:
  //    - Held kaufen:   der Held mit der "Tipp!"-Marke (meiste Schaden pro Gold),
  //                     so viele Stufen, wie bei ×1 / ×10 / ×25 / Next / Max gewählt ist
  //    - Verbesserung:  die günstigste Verbesserung, die man schon kaufen darf
  //  Am PC ist die Kaufleiste per CSS ausgeblendet.
  // =====================================================
  let schnellHeldNr = -1;        // welchen Helden der Kaufknopf gerade kauft
  let schnellUpWahl = null;      // welche Verbesserung der zweite Knopf kauft: [heldNr, upNr]
  let schnellHeldBild = "";      // welches Porträt gezeigt wird (nur neu zeichnen, wenn es sich ändert)

  function heldenMenueBauen() {
    $("knopfHelden").innerHTML = `${ICON("gruppe")}<span>${T("Helden", "Heroes")}</span>`;
    $("knopfHelden").onclick = () => heldenMenue(true);
    $("heldenZu").textContent = "✕";
    $("heldenZu").title = T("Schließen", "Close");
    $("heldenZu").onclick = () => heldenMenue(false);
    $("heldenSchleier").onclick = () => heldenMenue(false);

    // Beide Kaufknöpfe bekommen drei Zeilen: Name, was gekauft wird, Preis
    for (const id of ["schnellHeld", "schnellUp"]) {
      $(id).querySelector(".schnellText").innerHTML = `<b class="schnellName"></b><span class="kaufText"></span><span class="kaufPreis"></span>`;
    }
    $("schnellHeld").onclick = () => {
      if (schnellHeldNr >= 0 && heldKaufen(schnellHeldNr)) alleHelden();
    };
    $("schnellUp").onclick = () => {
      if (schnellUpWahl) upKaufen(schnellUpWahl[0], schnellUpWahl[1]);
    };
  }

  // Heldenmenü auf- oder zuklappen (nur am Handy sichtbar)
  function heldenMenue(auf) {
    $("heldenFeld").classList.toggle("offen", auf);
    $("heldenSchleier").classList.toggle("an", auf);
    if (auf) listenHinweis();
  }

  // Ist gerade die Handy-Ansicht mit Kaufleiste aktiv?
  function handyAnsicht() {
    return getComputedStyle($("schnellLeiste")).display !== "none";
  }

  // Ist die Heldenliste zu sehen? (am PC immer, am Handy nur bei offenem Menü)
  function heldenSichtbar() {
    return !handyAnsicht() || $("heldenFeld").classList.contains("offen");
  }

  // Die günstigste Verbesserung, die man schon kaufen darf (Stufe erreicht, noch nicht gekauft)
  function guenstigsteVerbesserung() {
    let wahl = null, wahlPreis = Infinity;
    HELDEN.forEach((held, heldNr) => {
      held.ups.forEach(([abStufe], upNr) => {
        if (upAktiv(heldNr, upNr) || S.stufen[heldNr] < abStufe) return;
        const preis = upgradePreis(held, abStufe);
        if (preis < wahlPreis) { wahl = [heldNr, upNr]; wahlPreis = preis; }
      });
    });
    return wahl;
  }

  // Sparbalken und grau/grün für einen Kaufknopf
  function preisZeigen(knopf, preis) {
    knopf.querySelector(".kaufPreis").innerHTML = ICON("muenze") + " " + zahl(preis);
    knopf.classList.toggle("zuTeuer", preis > S.gold);
    knopf.style.setProperty("--anteil", Math.min(100, S.gold / Math.max(1, preis) * 100).toFixed(1) + "%");
  }

  // Beide Kaufknöpfe auffrischen (bester = Held mit der "Tipp!"-Marke, -1 wenn keiner kaufbar ist)
  function schnellKauf(bester) {
    if (!handyAnsicht()) return;

    // --- Held kaufen ---
    let nr = bester >= 0 ? bester : besterKauf(true);
    if (nr < 0) nr = 0;
    schnellHeldNr = nr;
    const knopfHeld = $("schnellHeld");
    const bildSchluessel = nr + ":" + (S.kleider ? S.kleider.an : "");   // Pippa kann sich umziehen
    if (bildSchluessel !== schnellHeldBild) {
      schnellHeldBild = bildSchluessel;
      knopfHeld.querySelector(".schnellBild").innerHTML = heldSvg(HELDEN[nr]);
    }
    const L = S.stufen[nr];
    const anzahl = kaufAnzahl(nr);
    knopfHeld.querySelector(".schnellName").textContent = N(HELDEN[nr]);
    knopfHeld.querySelector(".kaufText").textContent = kaufText(L, anzahl);
    preisZeigen(knopfHeld, heldKostenN(HELDEN[nr], L, anzahl));

    // --- Verbesserung kaufen ---
    const knopfUp = $("schnellUp");
    const wahl = guenstigsteVerbesserung();
    const wahlAlt = schnellUpWahl;
    schnellUpWahl = wahl;
    knopfUp.classList.toggle("leer", !wahl);
    knopfUp.querySelector(".schnellName").textContent = T("Verbesserung", "Upgrade");
    if (!wahl) {
      knopfUp.querySelector(".schnellBild").innerHTML = ICON("funkel");
      knopfUp.querySelector(".kaufText").textContent = T("noch keine frei", "none available yet");
      knopfUp.querySelector(".kaufPreis").innerHTML = "";
      knopfUp.classList.add("zuTeuer");
      knopfUp.style.setProperty("--anteil", "0%");
      return;
    }
    const [heldNr, upNr] = wahl;
    const [abStufe, art] = HELDEN[heldNr].ups[upNr];
    if (!wahlAlt || wahlAlt[0] !== heldNr || wahlAlt[1] !== upNr) knopfUp.querySelector(".schnellBild").innerHTML = upSymbol(art);
    knopfUp.querySelector(".kaufText").textContent = upText(heldNr, upNr);
    preisZeigen(knopfUp, upgradePreis(HELDEN[heldNr], abStufe));
  }

  return { aufbauen, alles, alleHelden, held, zonen, landschaft, monsterNeu, monsterBesiegt, gebietFrei, trefferZahl, meldung, faehigkeiten, tick, willkommen, fenster, fensterZu, tipp, werte,
    heldenMenue, handyAnsicht, heldenSichtbar, schnellHeld: () => schnellHeldNr };
})();
