"use strict";
// =====================================================
//  STARBLOOM CLICKER – Start
// =====================================================
let geloescht = false;
(function start() {
  const hatStand = laden();
  ui.aufbauen();
  app.aufbauen();
  einfuehrung.aufbauen();
  album.aufbauen();
  buch.aufbauen();
  sternenbaum.aufbauen();
  begleiter.aufbauen();
  auftraege.aufbauen();
  kleider.aufbauen();
  fortschritt.aufbauen();
  if (typeof dev !== "undefined") dev.aufbauen();
  ui.alles();
  neuesMonster();
  if (hatStand) offlineFortschritt();
  starteAblauf();
  setInterval(speichern, 10000);
  addEventListener("beforeunload", () => { if (!geloescht) speichern(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && !geloescht) speichern(); });
})();
