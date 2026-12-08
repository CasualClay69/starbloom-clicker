"use strict";
// =====================================================
//  STARBLOOM CLICKER – App-Hülle: Startbild, Offline-Speicher (Service Worker), Update-Hinweis
// =====================================================
const app = (() => {
  // Ist eine Version neuer? "1.10" > "1.9"
  function neuer(a, b) {
    const x = a.split(".").map(Number), y = b.split(".").map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
    return false;
  }
  async function updatePruefen() {
    if (!location.protocol.startsWith("http")) return;
    try {
      const t = await (await fetch(`js/version.js?frisch=${Date.now()}`, { cache: "no-store" })).text();
      const v = (t.match(/APP_VERSION\s*=\s*"([^"]+)"/) || [])[1];
      const neu = (t.match(SPRACHE === "de" ? /APP_NEU\s*=\s*"([^"]*)"/ : /APP_NEU_EN\s*=\s*"([^"]*)"/) || [])[1] || "";
      if (!v || !neuer(v, APP_VERSION) || $("overlay")) return;
      ui.fenster(`${ICON("funkel")} ${T("Neue Version!", "New version!")}`,
        `<p>${T(`Du spielst Version ${APP_VERSION} – neu ist Version <b>${v}</b>.`, `You are playing version ${APP_VERSION} – version <b>${v}</b> is out.`)}</p>${neu ? `<p>${neu}</p>` : ""}
         <p>${T("Dein Spielstand bleibt erhalten.", "Your progress is kept.")}</p>`,
        [[T("Später", "Later"), ui.fensterZu], [T("Jetzt aktualisieren", "Update now"), aktualisieren, "haupt"]]);
    } catch (e) { /* offline */ }
  }
  async function aktualisieren() {
    speichern();
    try { for (const r of await navigator.serviceWorker?.getRegistrations() || []) if (r.scope.includes("/starbloom-clicker/") || !location.pathname.includes("/starbloom-clicker/")) await r.unregister(); } catch (e) { /* egal */ }
    try { for (const n of await caches.keys()) if (n.startsWith("starbloom-clicker")) await caches.delete(n); } catch (e) { /* egal */ }
    location.reload();
  }
  function startbild() {
    const s = $("startBild");
    $("startBluete").innerHTML = ICON("bluete");
    $("startVersion").textContent = " · v" + APP_VERSION;
    const weg = () => { s.classList.add("weg"); setTimeout(() => s.remove(), 500); };
    s.onclick = weg; setTimeout(weg, 1500);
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
    setTimeout(updatePruefen, 4000);
    setInterval(updatePruefen, 30 * 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) updatePruefen(); });
  }
  return { aufbauen, updatePruefen, aktualisieren };
})();
