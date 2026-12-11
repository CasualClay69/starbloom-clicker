"use strict";
// =====================================================
//  STARBLOOM CLICKER – Start
//
//  Diese Datei wird als letzte geladen. Sie startet das Spiel:
//    1. Spielstand laden (falls es einen gibt)
//    2. Alle Bereiche aufbauen (Bildschirm, Album, Buch, Sternenbaum, ...)
//    3. Erstes Monster zeigen und Zeit, die man weg war, nachrechnen
//    4. Spiel-Takt starten und regelmäßig speichern
// =====================================================

// Wird auf true gesetzt, wenn der Spielstand gelöscht wurde (Optionen oder Dev-Menü).
// Dann darf beim Schließen/Neuladen NICHT mehr der alte Stand gespeichert werden.
let geloescht = false;

(function start() {
  // 1. Spielstand laden – true, wenn schon ein Stand gespeichert war
  const hatStand = laden();

  // 2. Alle Bereiche aufbauen (die Reihenfolge ist wichtig: der Bildschirm zuerst)
  ui.aufbauen();
  app.aufbauen();
  einfuehrung.aufbauen();
  album.aufbauen();
  buch.aufbauen();
  sternenbaum.aufbauen();
  begleiter.aufbauen();
  auftraege.aufbauen();
  kleider.aufbauen();
  bluetenregen.aufbauen();
  werkstatt.aufbauen();
  tageszeit.aufbauen();
  sternbilder.aufbauen();
  fortschritt.aufbauen();
  if (typeof dev !== "undefined") dev.aufbauen();   // in der Steam-Fassung fehlt dev.js ganz

  // 3. Alles einmal anzeigen, erstes Monster, Zeit seit dem letzten Besuch nachrechnen
  ui.alles();
  neuesMonster();
  if (hatStand) offlineFortschritt();

  // 4. Spiel-Takt starten und speichern: alle 10 Sekunden, beim Schließen und beim Wegwechseln
  starteAblauf();
  setInterval(speichern, 10000);
  addEventListener("beforeunload", () => { if (!geloescht) speichern(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && !geloescht) speichern(); });
})();
