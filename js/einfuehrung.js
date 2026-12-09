"use strict";
// =====================================================
//  STARBLOOM CLICKER – Einführung: Pippa erklärt mit Sprechblasen, was als Nächstes zu tun ist.
//  Jeder Schritt erscheint erst, wenn er passt (wann), und ist erledigt, sobald der Zähler z um n gestiegen ist
//  (gezählt ab dem Start bzw. ab „Einführung neu starten“).
// =====================================================
const EINFUEHRUNG = [
  { id: "klick", seite: "links", ohneRing: true, ruhig: true, ziel: () => $("monster"),
    wann: () => true, z: () => S.stat.kills, n: 3,
    de: "Tippe auf das Monster! Jeder Treffer macht Schaden.", en: "Tap the monster! Every hit deals damage." },
  { id: "pippa", seite: "rechts", ziel: () => $("held0").querySelector(".kaufKnopf"),
    wann: () => S.gold >= heldKosten(HELDEN[0], S.stufen[0]), z: () => S.stufen[0], n: 1,
    de: "Du hast Gold! Kauf mir eine Stufe – dann schlägst du fester zu.", en: "You have gold! Buy me a level – then you hit harder." },
  { id: "rostbart", seite: "rechts", ziel: () => $("held1").querySelector(".kaufKnopf"),
    wann: () => S.gold >= heldKosten(HELDEN[1], S.stufen[1]), z: () => S.stufen[1], n: 1,
    de: "Hol Opa Rostbart! Er kämpft für dich, auch wenn du gerade nicht tippst.", en: "Hire Grandpa Rustbeard! He fights for you even when you're not tapping." },
  { id: "waechter", seite: "links", ziel: () => $("bossUhr"),
    wann: () => M && M.boss && !M.tot, z: () => S.stat.bosse, n: 1,
    de: "Ein Wächter! Besiege ihn, bevor die Zeit abläuft. Zu stark? Mach erst deine Helden stärker!", en: "A guardian! Beat it before time runs out. Too strong? Make your heroes stronger first!" },
  { id: "verbesserung", seite: "rechts", ziel: () => document.querySelector(".upKnopf.kaufbar"),
    wann: () => !!document.querySelector(".upKnopf.kaufbar"), z: () => S.stat.upsGekauft || 0, n: 1,
    de: "Ein runder Knopf leuchtet: eine Verbesserung! Sie macht deinen Helden stärker.", en: "A round button is glowing: an upgrade! It makes your hero stronger." },
  { id: "faehig", seite: "links", ziel: () => $("f-hagel"),
    wann: () => faehigFrei(FAEHIGKEITEN[0]), z: () => S.stat.faehigGenutzt || 0, n: 1,
    de: "Neue Fähigkeit! Tippe darauf (oder drück die Taste 1) und schau, was passiert.", en: "New skill! Tap it (or press key 1) and see what happens." },
  { id: "album", seite: "links", ziel: () => $("knopfAlbum"),
    wann: () => stickerAnzahl() > 0, z: () => S.stat.albumOffen || 0, n: 1,
    de: "Juhu, dein erster Sticker! Schau ihn dir im Album an. Jeder Sticker macht deine Helden stärker.", en: "Yay, your first sticker! Take a look in the album. Every sticker makes your heroes stronger." },
  { id: "ei", seite: "links", ruhig: true, ziel: () => $("nest"),
    wann: () => !!(S.begleiter && S.begleiter.ei) && begleiterAnzahl() === 0, z: () => S.stat.geschluepft || 0, n: 1,
    de: "Ein Ei! Besiege weiter Monster – dann schlüpft dein erster Begleiter.", en: "An egg! Keep defeating monsters – then your first companion hatches." },
  { id: "auftrag", seite: "rechts", ruhig: true, ziel: () => $("auftragBrett"),
    wann: () => !!$("auftragBrett"), z: () => S.stat.auftragOffen || 0, n: 1,
    de: "Mein Auftragsbrett! Erledige kleine Aufträge für mich – dafür gibt es Belohnungen.", en: "My task board! Do little tasks for me – you get rewards for them." },
  { id: "baum", seite: "links", ziel: () => $("knopfBaum"),
    wann: () => S.blueten > 0 && sternenbaum.etwasKaufbar(), z: () => S.stat.baumGekauft || 0, n: 1,
    de: "Sternblüten! Damit lernst du im Sternenbaum neue Kräfte – und die bleiben für immer.", en: "Starblooms! Use them in the Star Tree to learn new powers – and they stay forever." },
  { id: "next", seite: "unten", ziel: () => document.querySelector('#kaufMenge [data-n="next"]'),
    wann: () => S.stufen[1] >= 5, z: () => S.stat.nextGewaehlt || 0, n: 1,
    de: "Tipp: Mit „Next“ kaufst du gleich so viele Stufen, bis dein Held das nächste Ziel erreicht.", en: "Tip: “Next” buys just enough levels for your hero to reach the next goal." },
];

const einfuehrung = (() => {
  let blase = null, ring = null, schrittAlt = null;
  function erledigt(id) { return !!(S.einf && S.einf[id]); }
  function abhaken(id) { S.einf = S.einf || {}; S.einf[id] = true; }
  function fertig(s) { return s.z() - ((S.einfBasis || {})[s.id] || 0) >= s.n; }
  function sichtbar(z) { return z && z.offsetParent !== null && !z.closest(".versteckt"); }

  function aufbauen() {
    blase = el("div", "", `<div class="blasePippa">${heldSvg(HELDEN[0])}</div><p class="blaseText"></p>
      <button class="blaseZu" title="${T("Verstanden", "Got it")}">${ICON("haken")}</button>`);
    blase.id = "sprechblase";
    blase.querySelector(".blaseZu").onclick = () => { if (schrittAlt) abhaken(schrittAlt.id); aktualisieren(); };
    ring = el("div"); ring.id = "hinweisRing";
    document.body.append(ring, blase);
    setInterval(aktualisieren, 200);   // eigener Takt, unabhängig vom Bild-Takt
  }
  // Leuchtring als eigenes Element über dem Ziel (stört dessen eigene Animationen nicht)
  function ringSetzen(z) {
    if (!z) { ring.classList.remove("an"); return; }
    const r = z.getBoundingClientRect();
    Object.assign(ring.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: getComputedStyle(z).borderRadius });
    ring.classList.add("an");
  }
  function verstecken() { blase.classList.remove("an"); ringSetzen(null); schrittAlt = null; }

  function aktualisieren() {
    if (!blase) return;
    EINFUEHRUNG.forEach(s => { if (!erledigt(s.id) && fertig(s)) abhaken(s.id); });
    if ($("overlay")) return verstecken();
    const schritt = EINFUEHRUNG.find(s => !erledigt(s.id) && s.wann() && sichtbar(s.ziel()));
    if (!schritt) return verstecken();
    const z = schritt.ziel(), seite = seiteFuer(z, schritt);
    if (schritt !== schrittAlt || blase.dataset.seite !== seite) {
      schrittAlt = schritt; blase.dataset.seite = seite;
      blase.querySelector(".blaseText").textContent = T(schritt.de, schritt.en);
      blase.className = "an " + seite;
    }
    ringSetzen(schritt.ohneRing ? null : z);
    platzieren(z, seite, schritt.ruhig);
  }
  // Rahmen ohne Animation (transform): für Ziele, die wackeln oder hüpfen – sonst wandert die Blase mit
  function ruhigerRahmen(z) {
    const p = z.offsetParent; if (!p) return z.getBoundingClientRect();
    const pr = p.getBoundingClientRect(), left = pr.left + p.clientLeft + z.offsetLeft, top = pr.top + p.clientTop + z.offsetTop;
    return { left, top, width: z.offsetWidth, height: z.offsetHeight, right: left + z.offsetWidth, bottom: top + z.offsetHeight };
  }
  // Am schmalen Handy ist neben dem Ziel kein Platz: dann darüber (oder darunter, wenn oben zu wenig Raum ist)
  function seiteFuer(z, schritt) {
    if (innerWidth >= 640 || (schritt.seite !== "links" && schritt.seite !== "rechts")) return schritt.seite;
    const r = schritt.ruhig ? ruhigerRahmen(z) : z.getBoundingClientRect();
    return r.top > 150 ? "oben" : "unten";
  }
  function platzieren(z, seite, ruhig) {
    const r = ruhig ? ruhigerRahmen(z) : z.getBoundingClientRect(), b = blase.getBoundingClientRect(), abstand = 16;
    let x, y;
    if (seite === "rechts") { x = r.right + abstand; y = r.top + r.height / 2 - b.height / 2; }
    else if (seite === "links") { x = r.left - b.width - abstand; y = r.top + r.height / 2 - b.height / 2; }
    else if (seite === "oben") { x = r.left + r.width / 2 - b.width / 2; y = r.top - b.height - abstand; }
    else { x = r.left + r.width / 2 - b.width / 2; y = r.bottom + abstand; }
    x = Math.max(8, Math.min(innerWidth - b.width - 8, x));
    y = Math.max(8, Math.min(innerHeight - b.height - 8, y));
    blase.style.left = x.toFixed(0) + "px"; blase.style.top = y.toFixed(0) + "px";
    // Spitze zeigt auf die Mitte des Ziels, auch wenn die Blase am Rand verschoben wurde
    const spitze = seite === "rechts" || seite === "links" ? r.top + r.height / 2 - y : r.left + r.width / 2 - x;
    blase.style.setProperty("--spitze", Math.max(22, Math.min((seite === "rechts" || seite === "links" ? b.height : b.width) - 22, spitze)).toFixed(0) + "px");
  }
  function neuStarten() { S.einf = {}; S.einfBasis = Object.fromEntries(EINFUEHRUNG.map(s => [s.id, s.z()])); schrittAlt = null; aktualisieren(); }
  return { aufbauen, aktualisieren, neuStarten };
})();
