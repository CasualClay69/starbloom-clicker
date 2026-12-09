"use strict";
// =====================================================
//  STARBLOOM CLICKER – App-Hülle: Startbild, Offline-Speicher (Service Worker), Updates, Neuigkeiten
//  Beim Spielstart (und nach längerer Pause) wird eine neue Version automatisch geladen,
//  während des Spielens fragt ein Fenster nach. Danach zeigt „Neuigkeiten“ einmal, was neu ist.
// =====================================================
const app = (() => {
  // Ist eine Version neuer? "1.10" > "1.9"
  function neuer(a, b) {
    const x = a.split(".").map(Number), y = b.split(".").map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
    return false;
  }
  const AUTO = "starbloom-auto-update", GESEHEN = "starbloom-neuigkeiten";
  // automatisch = beim Start: ohne Nachfrage laden (pro Version nur einmal je Sitzung, falls der Server noch die alte Datei liefert)
  async function updatePruefen(automatisch) {
    if (!location.protocol.startsWith("http")) return;
    try {
      const t = await (await fetch(`js/version.js?frisch=${Date.now()}`, { cache: "no-store" })).text();
      const v = (t.match(/APP_VERSION\s*=\s*"([^"]+)"/) || [])[1];
      const neu = (t.match(SPRACHE === "de" ? /APP_NEU\s*=\s*"([^"]*)"/ : /APP_NEU_EN\s*=\s*"([^"]*)"/) || [])[1] || "";
      if (!v || !neuer(v, APP_VERSION)) {
        if (automatisch === "hand") ui.meldung(ICON("haken") + T(` Du hast die neueste Version (${APP_VERSION}).`, E` You have the latest version (${APP_VERSION}).`), "gut");
        return;
      }
      if (automatisch === "hand") ui.fensterZu();
      if (automatisch === true && sessionStorage.getItem(AUTO) !== v && !$("abspann")) {
        sessionStorage.setItem(AUTO, v);
        updateBild(v); aktualisieren(); return;
      }
      if ($("overlay")) return;
      ui.fenster(`${ICON("funkel")} ${T("Neue Version!", "New version!")}`,
        `<p>${T(`Du spielst Version ${APP_VERSION} – neu ist Version <b>${v}</b>.`, E`You are playing version ${APP_VERSION} – version <b>${v}</b> is out.`)}</p>${neu ? `<p>${neu}</p>` : ""}
         <p>${T("Dein Spielstand bleibt erhalten.", "Your progress is kept.")}</p>`,
        [[T("Später", "Later"), ui.fensterZu], [T("Jetzt aktualisieren", "Update now"), aktualisieren, "haupt"]]);
    } catch (e) { if (automatisch === "hand") ui.meldung(T("Keine Verbindung – später noch mal versuchen.", "No connection – try again later."), "schlecht"); }
  }
  // Ladebild während des automatischen Updates
  function updateBild(v) {
    const b = el("div", "", `<div class="startMitte"><span>${ICON("bluete")}</span><b>Starbloom<small>Clicker</small></b></div>
      <div class="startFuss">${T(`Neue Version ${v} wird geladen …`, E`Loading new version ${v} …`)}</div>`);
    b.id = "updateBild"; document.body.appendChild(b);
  }
  async function aktualisieren() {
    speichern();
    try { for (const r of await navigator.serviceWorker?.getRegistrations() || []) if (r.scope.includes("/starbloom-clicker/") || !location.pathname.includes("/starbloom-clicker/")) await r.unregister(); } catch (e) { /* egal */ }
    try { for (const n of await caches.keys()) if (n.startsWith("starbloom-clicker")) await caches.delete(n); } catch (e) { /* egal */ }
    // Auch den Browser-Zwischenspeicher auffrischen, sonst lädt die Seite evtl. noch die alten Dateien
    try {
      const sw = await (await fetch(`sw.js?frisch=${Date.now()}`, { cache: "no-store" })).text();
      const dateien = [...sw.matchAll(/^\s*"([^"]+)",?\s*$/gm)].map(m => m[1]);
      await Promise.race([Promise.all(dateien.map(d => fetch(d, { cache: "reload" }).catch(() => {}))), new Promise(r => setTimeout(r, 8000))]);
    } catch (e) { /* egal */ }
    location.reload();
  }
  function startbild() {
    const s = $("startBild");
    $("startBluete").innerHTML = ICON("bluete");
    $("startVersion").textContent = " · v" + APP_VERSION;
    const weg = () => { s.classList.add("weg"); setTimeout(() => s.remove(), 500); };
    s.onclick = weg; setTimeout(weg, 1500);
  }
  // ---------- Neuigkeiten ----------
  function neuigkeiten(seit) {   // seit: nur Versionen danach (sonst alle)
    const liste = VERSIONEN.filter(x => !seit || neuer(x.v, seit));
    const html = liste.map((x, i) => `<div class="versionEintrag${i === 0 && seit ? " neu" : ""}">
        <h3>${T("Version", "Version")} ${x.v}<small>${new Date(x.datum + "T12:00").toLocaleDateString(ORT())}</small></h3>
        <ul>${(SPRACHE === "de" ? x.de : x.en.map(tr)).map(p => `<li>${p}</li>`).join("")}</ul></div>`).join("");
    const f = ui.fenster(`${ICON("funkel")} ${seit ? T("Das ist neu!", "What's new!") : T("Neuigkeiten", "News")}`,
      `${seit ? `<p>${T(`Starbloom wurde auf Version <b>${APP_VERSION}</b> aktualisiert. Dein Spielstand ist sicher.`, E`Starbloom was updated to version <b>${APP_VERSION}</b>. Your progress is safe.`)}</p>` : ""}${html}`,
      seit ? [[T("Alle Neuigkeiten", "All news"), () => neuigkeiten()], [T("Los geht's!", "Let's go!"), ui.fensterZu, "haupt"]] : undefined);
    f.classList.add("neuFenster");
    localStorage.setItem(GESEHEN, APP_VERSION);
  }
  // Nach einem Update einmal zeigen, was neu ist (neue Spieler bekommen das nicht)
  function neuigkeitenNachUpdate() {
    const gesehen = localStorage.getItem(GESEHEN);
    const spielt = (S.stat.kills || 0) > 20;
    if (!spielt) { localStorage.setItem(GESEHEN, APP_VERSION); return; }
    if (gesehen && !neuer(APP_VERSION, gesehen)) return;
    const seit = gesehen || (VERSIONEN[1] && VERSIONEN[1].v) || "0";
    let versuche = 0;
    const zeigen = () => {   // warten, bis kein anderes Fenster offen ist
      if (($("overlay") || $("abspann") || $("startBild") || $("updateBild")) && ++versuche < 120) { setTimeout(zeigen, 1000); return; }
      if (!$("updateBild")) neuigkeiten(seit);
    };
    setTimeout(zeigen, 1800);
  }

  function aufbauen() {
    startbild();
    // iPhone/iPad: oben liegt ein Unschärfe-Verlauf über der Seite (Statusleiste bzw. Safari-Leiste) → Kopfzeile tiefer setzen
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const alsApp = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
    if (ios) document.documentElement.classList.add(alsApp ? "iosApp" : "iosBrowser");
    // Zoomen per Zwei-Finger-Geste oder Doppelklick abfangen (Doppeltipp verhindert touch-action im CSS)
    document.addEventListener("selectstart", e => { if (!e.target.closest?.("input, textarea")) e.preventDefault(); });
    document.addEventListener("contextmenu", e => { if (!e.target.closest?.("input, textarea")) e.preventDefault(); });
    for (const art of ["gesturestart", "gesturechange", "dblclick"]) document.addEventListener(art, e => e.preventDefault(), { passive: false });
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
    updatePruefen(true);                              // beim Start: automatisch
    setInterval(updatePruefen, 30 * 60 * 1000);       // beim Spielen: nachfragen
    // App lange im Hintergrund (Handy) → beim Zurückkommen wie ein Neustart behandeln
    let weg = 0;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { weg = Date.now(); return; }
      updatePruefen(weg && Date.now() - weg > 10 * 60 * 1000);
    });
    neuigkeitenNachUpdate();
  }
  return { aufbauen, updatePruefen, aktualisieren, neuigkeiten };
})();
