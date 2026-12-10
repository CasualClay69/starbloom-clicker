// =====================================================
//  VERSION – bei jeder Änderung hochzählen (sonst bekommen Spieler die neuen Dateien nicht).
//  Neue Version: APP_VERSION, APP_NEU, APP_NEU_EN ändern UND oben in VERSIONEN einen Eintrag ergänzen.
// =====================================================
const APP_VERSION = "2.6";
// Kurz, was neu ist (steht im Update-Fenster älterer Versionen). Keine Anführungszeichen im Text.
const APP_NEU = "Neu: Sternbilder! Jeder Oberwächter schenkt dir ein Sternbild zum Nachzeichnen.";
const APP_NEU_EN = "New: Constellations! Every head guardian gives you a constellation to trace.";

// Alle Versionen, die neueste zuerst (Optionen → Neuigkeiten)
const VERSIONEN = [
  { v: "2.6", datum: "2026-12-10",
    de: ["Sternbilder: Jeder Oberwächter (Gebiet 10, 20, 30 …) schenkt dir ein Sternbild. Tippe auf die Sternschnuppe und verbinde die Sterne der Reihe nach.", "12 Sternbilder – jedes macht dich für immer etwas stärker, auch nach der Sternenreise.", "Neue Sticker-Reihe „Sternenhimmel“ und ein neuer Bereich im Weg zu 100 %."],
    en: ["Constellations: every head guardian (zone 10, 20, 30 …) gives you a constellation. Tap the shooting star and connect the stars in order.", "12 constellations – each one makes you a little stronger forever, even after a Star Journey.", "New sticker row “Night Sky” and a new area in the Path to 100 %."] },
  { v: "2.5", datum: "2026-12-10",
    de: ["Pippas Geschenkkiste: Alle 30 Minuten Spielzeit steht oben rechts eine Kiste bereit – mit Gold, einem Ei, Sternblüten und mehr.", "In der 7. Kiste liegt ein Geschenk-Hut für Pippa.", "Neue Sticker-Reihe „Geschenkkiste“."],
    en: ["Pippa's Gift Box: every 30 minutes of play a box is waiting at the top right – with gold, an egg, Starblooms and more.", "Box 7 holds a gift hat for Pippa.", "New sticker row “Gift Box”."] },
  { v: "2.4", datum: "2026-12-10",
    de: ["Blütenregen: Alle paar Minuten fallen Blüten und Münzen vom Himmel. Tippe sie an, bevor sie unten sind – alle gefangen gibt einen Bonus.", "Neue Sticker-Reihe „Blütenregen“.", "Sternenbaum: Siebenmeilenstiefel – du brauchst weniger Monster pro Gebiet.", "Das Winterfest ist wieder weg: In Starbloom soll man alles schaffen können, egal wann man spielt."],
    en: ["Bloom shower: every few minutes blooms and coins fall from the sky. Tap them before they reach the ground – catch them all for a bonus.", "New sticker row “Bloom Shower”.", "Star Tree: Seven-League Boots – you need fewer monsters per zone.", "The Winter Festival is gone again: in Starbloom you should be able to get everything, no matter when you play."] },
  { v: "2.3", datum: "2026-12-10",
    de: ["Die Sternblüten-Anzeige erscheint erst, wenn eine Sternenreise möglich ist, und zeigt dann, wie viele Blüten die nächste Reise bringt.", "Dein Begleiter und das Nest öffnen beim Antippen kein Fenster mehr – dafür gibt es den Pfoten-Knopf oben."],
    en: ["The Starbloom display only appears once a Star Journey is possible, and then shows how many Starblooms the next journey brings.", "Tapping your companion or the nest no longer opens a window – use the paw button at the top for that."] },
  { v: "2.2", datum: "2026-12-10",
    de: ["Handy: Das Spielfeld ist jetzt viel größer.", "Die Helden findest du am Handy im Menü „Helden“.", "Zwei neue Kaufknöpfe unter dem Spielfeld: einer kauft Stufen für den besten Helden (×1, ×10, ×25, Next oder Max), der andere die günstigste Verbesserung."],
    en: ["Phone: the play area is now much bigger.", "On phones you find the heroes in the “Heroes” menu.", "Two new buy buttons below the play area: one buys levels for the best hero (×1, ×10, ×25, Next or Max), the other buys the cheapest upgrade."] },
  { v: "2.1", datum: "2026-12-10",
    de: ["Aufgeräumt: Der Programmcode ist jetzt leichter zu lesen. Das Spiel bleibt genau gleich."],
    en: ["Tidied up: the program code is now easier to read. The game stays exactly the same."] },
  { v: "2.0", datum: "2026-12-09",
    de: ["Pippas Kleiderschrank: 12 Hüte und Outfits – vom Blumenkranz bis zur Regenbogen-Mütze. Du schaltest sie durch Spielziele frei.", "Tippe auf Pippas Bild in der Heldenliste, um sie umzuziehen.", "Neue Sticker-Reihe „Modenschau“."],
    en: ["Pippa's wardrobe: 12 hats and outfits – from a flower crown to a rainbow beanie. You unlock them by reaching game goals.", "Tap Pippa's picture in the hero list to change her outfit.", "New sticker row “Fashion Show”."] },
  { v: "1.9", datum: "2026-12-09",
    de: ["Weg zu 100 %: Der Ring oben zeigt deinen Gesamtfortschritt. Tippe darauf und du siehst, was bei Stickern, Monsterbuch, Begleitern, Sternenbaum und Gebieten noch fehlt."],
    en: ["Path to 100 %: the ring at the top shows your total progress. Tap it to see what is still missing in stickers, monster book, companions, Star Tree and zones."] },
  { v: "1.8", datum: "2026-12-09",
    de: ["Starbloom spricht jetzt 6 Sprachen: Deutsch, Englisch, Chinesisch, Russisch, Spanisch und Portugiesisch.", "In den Optionen wählst du deine Sprache mit einer Flagge."],
    en: ["Starbloom now speaks 6 languages: German, English, Chinese, Russian, Spanish and Portuguese.", "Pick your language in the options with a flag."] },
  { v: "1.7", datum: "2026-12-09",
    de: ["Glitzer-Monster: Ganz selten funkelt ein Monster. Es bringt viel Gold und bekommt einen Glitzer-Stempel im Sammelbuch.", "Neue Sticker-Reihe „Glitzerjagd“.", "Neuigkeiten zum Nachlesen in den Optionen.", "Updates werden beim Spielstart automatisch geladen.", "Pippas Brett hängt jetzt neben dem Gebietsnamen und verdeckt deinen Begleiter nicht mehr."],
    en: ["Glitter monsters: very rarely a monster sparkles. It drops lots of gold and gets a glitter stamp in the collection book.", "New sticker row “Glitter Hunt”.", "Read all news in the options.", "Updates now load automatically when the game starts.", "Pippa's board now hangs next to the zone name and no longer hides your companion."] },
  { v: "1.6", datum: "2026-12-09",
    de: ["Pippas Aufträge: Auf ihrem Brett hängen drei kleine Aufgaben – mit Gold, Sternblüten oder einem warmen Ei als Belohnung.", "Neue Sticker-Reihe „Pippas Helfer“."],
    en: ["Pippa's tasks: her board has three little jobs – with gold, Starblooms or a warm egg as a reward.", "New sticker row “Pippa's Helper”."] },
  { v: "1.5", datum: "2026-12-09",
    de: ["Das große Finale: Nimmerbunt wartet in Gebiet 150.", "Abspann und Urkunde „Starbloom-Held“ mit deinem Namen.", "Neue Sticker-Reihe „Farbenretter“."],
    en: ["The grand finale: Nevercolor awaits in zone 150.", "Credits and a “Starbloom Hero” certificate with your name.", "New sticker row “Color Rescue”."] },
  { v: "1.4", datum: "2026-12-09",
    de: ["Begleiter: Wächter lassen manchmal ein Ei fallen. 12 Tiere zum Ausbrüten, die mit dir kämpfen."],
    en: ["Companions: guardians sometimes drop an egg. Hatch 12 animals that fight with you."] },
  { v: "1.3", datum: "2026-12-08",
    de: ["iPhone-App: Die obere Leiste ist nicht mehr unscharf.", "Tippen markiert keine Texte mehr."],
    en: ["iPhone app: the top bar is no longer blurry.", "Tapping no longer selects text."] },
  { v: "1.2", datum: "2026-12-08",
    de: ["Handy: Kein Hineinzoomen mehr beim schnellen Tippen."],
    en: ["Phone: no more zooming in when tapping quickly."] },
  { v: "1.1", datum: "2026-12-08",
    de: ["Handy: Die obere Leiste liegt nicht mehr unter der Statusleiste."],
    en: ["Phone: the top bar no longer sits under the status bar."] },
  { v: "1.0", datum: "2026-12-08",
    de: ["Starbloom Clicker ist da! 14 Helden, 15 Landschaften, Sternenbaum, Sticker-Album und Monster-Sammelbuch.", "Spielbar auf dem Handy (hochkant) und als App auf dem Startbildschirm."],
    en: ["Starbloom Clicker is here! 14 heroes, 15 lands, the Star Tree, sticker album and monster collection book.", "Playable on phones (portrait) and as an app on the home screen."] },
];
