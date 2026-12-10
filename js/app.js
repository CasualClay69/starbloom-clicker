"use strict";
// =====================================================
//  STARBLOOM CLICKER – App-Hülle
//
//  Was steckt hier drin?
//    - das Startbild ("Starbloom Clicker", verschwindet nach 1,5 Sekunden)
//    - der Offline-Speicher (Service Worker, Datei sw.js) – damit das Spiel ohne Internet läuft
//    - Updates: Gibt es eine neue Version im Internet?
//        * beim Spielstart (oder nach langer Pause): wird sie sofort automatisch geladen
//        * während des Spielens: ein Fenster fragt "Jetzt aktualisieren?"
//    - Neuigkeiten: nach einem Update einmal zeigen, was neu ist (Liste steht in version.js)
// =====================================================
const app = (() => {
  // Namen, unter denen sich der Browser etwas merkt
  const AUTO_UPDATE = "starbloom-auto-update";   // welche Version schon automatisch geladen wurde (pro Sitzung)
  const GESEHEN = "starbloom-neuigkeiten";       // bis zu welcher Version man die Neuigkeiten gesehen hat

  // Ist Version a neuer als Version b?  neuer("1.10", "1.9") → true
  // (Teile einzeln als Zahlen vergleichen – sonst wäre "1.10" kleiner als "1.9")
  function neuer(a, b) {
    const teileA = a.split(".").map(Number);
    const teileB = b.split(".").map(Number);
    const laenge = Math.max(teileA.length, teileB.length);
    for (let i = 0; i < laenge; i++) {
      const x = teileA[i] || 0, y = teileB[i] || 0;
      if (x !== y) return x > y;
    }
    return false;   // gleich
  }


  // =====================================================
  //  Updates
  // =====================================================
  //  art = true    → beim Start: ohne Nachfrage laden
  //  art = "hand"  → Spieler hat in den Optionen auf "Nach Updates suchen" getippt: immer eine Antwort zeigen
  //  sonst         → beim Spielen: höflich nachfragen
  async function updatePruefen(art) {
    if (!location.protocol.startsWith("http")) return;   // als Datei geöffnet (oder Steam) → keine Updates
    const vonHand = art === "hand";
    const automatisch = art === true;

    try {
      // version.js frisch vom Server holen (nicht aus dem Zwischenspeicher)
      const antwort = await fetch(`js/version.js?frisch=${Date.now()}`, { cache: "no-store" });
      const text = await antwort.text();
      const neueVersion = (text.match(/APP_VERSION\s*=\s*"([^"]+)"/) || [])[1];
      const neuText = (text.match(SPRACHE === "de" ? /APP_NEU\s*=\s*"([^"]*)"/ : /APP_NEU_EN\s*=\s*"([^"]*)"/) || [])[1] || "";

      // Keine neue Version
      if (!neueVersion || !neuer(neueVersion, APP_VERSION)) {
        if (vonHand) antwortZeigen(ICON("haken") + T(` Du hast die neueste Version (${APP_VERSION}).`, E` You have the latest version (${APP_VERSION}).`), "gut");
        return;
      }

      if (vonHand) ui.fensterZu();   // Optionen schließen, gleich kommt das Update-Fenster

      // Beim Start: sofort laden. Aber pro Version nur einmal je Sitzung –
      // falls der Server noch die alte Datei liefert, gibt es sonst ein endloses Neuladen.
      if (automatisch && sessionStorage.getItem(AUTO_UPDATE) !== neueVersion && !$("abspann")) {
        sessionStorage.setItem(AUTO_UPDATE, neueVersion);
        updateBild(neueVersion);
        aktualisieren();
        return;
      }

      if ($("overlay")) return;   // gerade ist ein anderes Fenster offen → später noch mal
      updateFenster(neueVersion, neuText);
    } catch (e) {
      if (vonHand) antwortZeigen(T("Keine Verbindung – später noch mal versuchen.", "No connection – try again later."), "schlecht");
    }
  }

  // Antwort auf "Nach Update suchen": im offenen Options-Fenster direkt unter dem Knopf
  // (Meldungen auf dem Spielfeld lägen unter dem Fenster), sonst als normale Meldung.
  function antwortZeigen(html, art) {
    const feld = $("updateAntwort");
    if (!feld) return ui.meldung(html, art);
    feld.className = "updateAntwort " + art;
    feld.innerHTML = html;
  }

  // Das Fenster "Neue Version!" mit "Später" und "Jetzt aktualisieren"
  function updateFenster(neueVersion, neuText) {
    const inhalt = `<p>${T(`Du spielst Version ${APP_VERSION} – neu ist Version <b>${neueVersion}</b>.`, E`You are playing version ${APP_VERSION} – version <b>${neueVersion}</b> is out.`)}</p>${neuText ? `<p>${neuText}</p>` : ""}
         <p>${T("Dein Spielstand bleibt erhalten.", "Your progress is kept.")}</p>`;
    ui.fenster(`${ICON("funkel")} ${T("Neue Version!", "New version!")}`, inhalt, [
      [T("Später", "Later"), ui.fensterZu],
      [T("Jetzt aktualisieren", "Update now"), aktualisieren, "haupt"],
    ]);
  }

  // Ladebild während des automatischen Updates
  function updateBild(neueVersion) {
    const bild = el("div", "", `<div class="startMitte"><span>${ICON("bluete")}</span><b>Starbloom<small>Clicker</small></b></div>
      <div class="startFuss">${T(`Neue Version ${neueVersion} wird geladen …`, E`Loading new version ${neueVersion} …`)}</div>`);
    bild.id = "updateBild";
    document.body.appendChild(bild);
  }

  // Die neue Version wirklich laden
  async function aktualisieren() {
    speichern();

    // 1. Den alten Offline-Speicher (Service Worker) abmelden
    try {
      const anmeldungen = await navigator.serviceWorker?.getRegistrations() || [];
      for (const anmeldung of anmeldungen) {
        const gehoertZuStarbloom = anmeldung.scope.includes("/starbloom-clicker/") || !location.pathname.includes("/starbloom-clicker/");
        if (gehoertZuStarbloom) await anmeldung.unregister();
      }
    } catch (e) { /* egal */ }

    // 2. Die alten gespeicherten Dateien löschen
    try {
      for (const name of await caches.keys()) {
        if (name.startsWith("starbloom-clicker")) await caches.delete(name);
      }
    } catch (e) { /* egal */ }

    // 3. Auch den normalen Browser-Zwischenspeicher auffrischen, sonst lädt die Seite evtl. noch alte Dateien.
    //    Welche Dateien es gibt, steht in sw.js (eine Datei pro Zeile in Anführungszeichen).
    try {
      const sw = await (await fetch(`sw.js?frisch=${Date.now()}`, { cache: "no-store" })).text();
      const dateien = [...sw.matchAll(/^\s*"([^"]+)",?\s*$/gm)].map(treffer => treffer[1]);
      const allesLaden = Promise.all(dateien.map(datei => fetch(datei, { cache: "reload" }).catch(() => {})));
      const hoechstens8Sekunden = new Promise(fertig => setTimeout(fertig, 8000));
      await Promise.race([allesLaden, hoechstens8Sekunden]);
    } catch (e) { /* egal */ }

    // 4. Seite neu laden
    location.reload();
  }


  // =====================================================
  //  Startbild
  // =====================================================
  //  Zuerst das Studio-Logo "10 Hour Games" (#studioBild), dann das Starbloom-Startbild.
  //  Antippen überspringt das jeweilige Bild.
  function startbild() {
    const bild = $("startBild");
    $("startBluete").innerHTML = ICON("bluete");
    $("startVersion").textContent = " · v" + APP_VERSION;

    let starbloomLaeuft = false;
    const ausblenden = () => {
      bild.classList.add("weg");
      setTimeout(() => bild.remove(), 500);
    };
    const starbloomZeigen = () => {
      if (starbloomLaeuft) return;
      starbloomLaeuft = true;
      bild.onclick = ausblenden;         // antippen → sofort weg
      setTimeout(ausblenden, 1500);      // sonst nach 1,5 Sekunden
    };

    const studio = $("studioBild");
    if (!studio) return starbloomZeigen();
    studio.innerHTML = studioLogoHtml();
    let studioWeg = false;
    const studioAusblenden = () => {
      if (studioWeg) return;
      studioWeg = true;
      studio.classList.add("weg");
      setTimeout(() => studio.remove(), 500);
      starbloomZeigen();
    };
    studio.onclick = studioAusblenden;
    // Erst zeigen, wenn die Schrift Fredoka da ist (höchstens 0,7 s warten), sonst blitzt eine Ersatzschrift auf
    studio.classList.add("laedt");
    const schrift = document.fonts ? document.fonts.load('700 48px "Fredoka"') : Promise.resolve();
    Promise.race([schrift, new Promise(fertig => setTimeout(fertig, 700))]).catch(() => {}).then(() => {
      studio.classList.remove("laedt");
      setTimeout(studioAusblenden, 2200);   // Wecker klingelt kurz, dann weiter
    });
  }


  // =====================================================
  //  Neuigkeiten
  // =====================================================
  //  seit = nur Versionen nach dieser zeigen (nach einem Update). Ohne seit: alle (aus den Optionen).
  function neuigkeiten(seit) {
    const versionen = VERSIONEN.filter(eintrag => !seit || neuer(eintrag.v, seit));

    const liste = versionen.map((eintrag, nr) => {
      const punkte = SPRACHE === "de" ? eintrag.de : eintrag.en.map(tr);
      const datum = new Date(eintrag.datum + "T12:00").toLocaleDateString(ORT());
      const istNeueste = nr === 0 && seit;
      return `<div class="versionEintrag${istNeueste ? " neu" : ""}">
        <h3>${T("Version", "Version")} ${eintrag.v}<small>${datum}</small></h3>
        <ul>${punkte.map(punkt => `<li>${punkt}</li>`).join("")}</ul></div>`;
    }).join("");

    const titel = `${ICON("funkel")} ${seit ? T("Das ist neu!", "What's new!") : T("Neuigkeiten", "News")}`;
    const einleitung = seit
      ? `<p>${T(`Starbloom wurde auf Version <b>${APP_VERSION}</b> aktualisiert. Dein Spielstand ist sicher.`, E`Starbloom was updated to version <b>${APP_VERSION}</b>. Your progress is safe.`)}</p>`
      : "";
    const knoepfe = seit
      ? [[T("Alle Neuigkeiten", "All news"), () => neuigkeiten()], [T("Los geht's!", "Let's go!"), ui.fensterZu, "haupt"]]
      : undefined;   // ohne seit: nur der normale Schließen-Knopf

    const fenster = ui.fenster(titel, einleitung + liste, knoepfe);
    fenster.classList.add("neuFenster");
    localStorage.setItem(GESEHEN, APP_VERSION);
  }

  // Nach einem Update einmal zeigen, was neu ist.
  // Ganz neue Spieler bekommen das nicht – für sie ist ja alles neu.
  function neuigkeitenNachUpdate() {
    const gesehen = localStorage.getItem(GESEHEN);
    const spieltSchonLaenger = (S.stat.kills || 0) > 20;

    if (!spieltSchonLaenger) {
      localStorage.setItem(GESEHEN, APP_VERSION);
      return;
    }
    if (gesehen && !neuer(APP_VERSION, gesehen)) return;   // schon gesehen

    // Ab welcher Version zeigen? (Wer noch nie etwas gesehen hat: nur die neueste Version)
    const seit = gesehen || (VERSIONEN[1] && VERSIONEN[1].v) || "0";

    // Warten, bis kein anderes Fenster (Startbild, Abspann, ...) mehr offen ist – höchstens 2 Minuten
    let versuche = 0;
    const zeigen = () => {
      const etwasOffen = $("overlay") || $("abspann") || $("studioBild") || $("startBild") || $("updateBild");
      if (etwasOffen && ++versuche < 120) {
        setTimeout(zeigen, 1000);
        return;
      }
      if (!$("updateBild")) neuigkeiten(seit);
    };
    setTimeout(zeigen, 1800);
  }


  // =====================================================
  //  Beim Spielstart
  // =====================================================
  function aufbauen() {
    startbild();

    // iPhone/iPad: oben liegt ein Unschärfe-Verlauf über der Seite (Statusleiste bzw. Safari-Leiste)
    // → eine Klasse setzen, damit das CSS die Kopfzeile tiefer setzt
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const alsApp = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
    if (ios) document.documentElement.classList.add(alsApp ? "iosApp" : "iosBrowser");

    // Beim schnellen Tippen soll nichts markiert, kein Menü geöffnet und nichts gezoomt werden
    // (außer in Eingabefeldern wie dem Namen auf der Urkunde)
    const istEingabe = e => e.target.closest?.("input, textarea");
    document.addEventListener("selectstart", e => { if (!istEingabe(e)) e.preventDefault(); });
    document.addEventListener("contextmenu", e => { if (!istEingabe(e)) e.preventDefault(); });
    for (const art of ["gesturestart", "gesturechange", "dblclick"]) {
      document.addEventListener(art, e => e.preventDefault(), { passive: false });
    }

    // Offline-Speicher anmelden
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }

    updatePruefen(true);                          // beim Start: automatisch
    setInterval(updatePruefen, 30 * 60 * 1000);   // beim Spielen: alle 30 Minuten nachfragen

    // War die App lange im Hintergrund (Handy)? Dann beim Zurückkommen wie ein Neustart behandeln.
    let wegSeit = 0;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        wegSeit = Date.now();
        return;
      }
      const langeWeg = wegSeit && Date.now() - wegSeit > 10 * 60 * 1000;   // über 10 Minuten
      updatePruefen(langeWeg);
    });

    neuigkeitenNachUpdate();
  }

  return { aufbauen, updatePruefen, aktualisieren, neuigkeiten, antwortZeigen };
})();
