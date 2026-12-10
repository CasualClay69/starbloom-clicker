"use strict";
// =====================================================
//  STARBLOOM CLICKER – Sprache, Zahlen, kleine Helfer
//
//  Diese Datei wird als eine der ersten geladen. Alles hier dürfen alle anderen Dateien benutzen.
// =====================================================


// =====================================================
//  1. Sprache
// =====================================================
//  Das Spiel kann 6 Sprachen: Deutsch, Englisch, Chinesisch (vereinfacht), Russisch, Spanisch, Portugiesisch (Brasilien).
//
//  Im Code steht jeder Text auf Deutsch UND Englisch:
//    T("Deutscher Text", "English text")
//  Chinesisch, Russisch usw. laufen intern wie Englisch: der englische Text wird beim Anzeigen
//  in einer Tabelle (js/sprache-zh.js, js/sprache-ru.js, ...) nachgeschlagen und ersetzt.
//
//  Die Helfer:
//    T("Deutsch", "English")   – der Text in der richtigen Sprache
//    tr("English")             – nur übersetzen (wenn der deutsche Text woanders herkommt)
//    E`English ${x}`           – englischer Text mit Zahlen/Namen darin. Nachgeschlagen wird "English {0}",
//                                danach werden die Werte eingesetzt.
//    N(obj)                    – Name aus einem Objekt mit obj.de und obj.en
//
//  Fehlt eine Übersetzung, bleibt der Text Englisch.
//  Fehlende finden: node werkzeuge/sprachen.mjs pruefen

// Läuft das Spiel als Steam-/Desktop-Fassung? (Electron: desktop/preload.js stellt window.desktop bereit)
const DESKTOP = typeof window !== "undefined" && !!window.desktop;

const SPEICHER_SPRACHE = "starbloom-sprache";   // unter diesem Namen merkt sich der Browser die Sprache
const SPRACHEN = ["de", "en", "zh", "ru", "es", "pt"];
const SPRACH_NAMEN = { de: "Deutsch", en: "English", zh: "简体中文", ru: "Русский", es: "Español", pt: "Português" };

// Welche Sprache soll angezeigt werden? Der Reihe nach:
//   1. die Sprache, die man in den Optionen gewählt hat
//   2. die Sprache von Steam (nur Desktop-Fassung)
//   3. die Sprache des Browsers
//   4. sonst Englisch
const ZIELSPRACHE = (() => {
  try {
    const gewaehlt = localStorage.getItem(SPEICHER_SPRACHE);
    if (SPRACHEN.includes(gewaehlt)) return gewaehlt;
  } catch (e) { /* kein Speicher erlaubt – egal */ }

  try {
    const steamSprache = window.desktop?.info?.().sprache;
    if (SPRACHEN.includes(steamSprache)) return steamSprache;
  } catch (e) { /* keine Desktop-Fassung */ }

  const browserSprachen = navigator.languages || [navigator.language || "en"];
  for (const sprache of browserSprachen) {
    const kurz = String(sprache).toLowerCase().slice(0, 2);   // "de-AT" → "de"
    if (SPRACHEN.includes(kurz)) return kurz;
  }
  return "en";
})();

// Grundlage für alle T()-Aufrufe: Deutsch – oder Englisch (auch für zh, ru, es, pt)
const SPRACHE = ZIELSPRACHE === "de" ? "de" : "en";

// Dem Browser sagen, welche Sprache die Seite hat (wichtig für Vorlesen und Schriften)
document.documentElement.lang = { zh: "zh-Hans", pt: "pt-BR" }[ZIELSPRACHE] || ZIELSPRACHE;

// Die Übersetzungs-Tabelle der gewählten Sprache (Englisch → Zielsprache), oder null bei de/en
const UEBERSETZUNG = (() => {
  const tabellen = {
    zh: typeof SPRACHE_ZH === "object" ? SPRACHE_ZH : null,
    ru: typeof SPRACHE_RU === "object" ? SPRACHE_RU : null,
    es: typeof SPRACHE_ES === "object" ? SPRACHE_ES : null,
    pt: typeof SPRACHE_PT === "object" ? SPRACHE_PT : null,
  };
  const tabelle = tabellen[ZIELSPRACHE];
  return tabelle ? new Map(Object.entries(tabelle)) : null;
})();

// Englischen Text übersetzen (gibt es keine Übersetzung, bleibt er Englisch)
function tr(englisch) {
  if (!UEBERSETZUNG || typeof englisch !== "string") return englisch;
  const uebersetzt = UEBERSETZUNG.get(englisch);
  return uebersetzt === undefined ? englisch : uebersetzt;
}

// Text in der richtigen Sprache
function T(deutsch, englisch) {
  return SPRACHE === "de" ? deutsch : tr(englisch);
}

// Name aus einem Objekt mit .de und .en
function N(obj) {
  return SPRACHE === "de" ? obj.de : tr(obj.en);
}

// Englische Vorlage mit Werten: E`Defeat ${n} monsters`
//   teile = die festen Textstücke ["Defeat ", " monsters"]
//   werte = die eingesetzten Werte [50]
function E(teile, ...werte) {
  if (UEBERSETZUNG) {
    // Schlüssel bauen: "Defeat {0} monsters"
    let schluessel = teile[0];
    for (let i = 0; i < werte.length; i++) schluessel += `{${i}}` + teile[i + 1];

    const uebersetzt = UEBERSETZUNG.get(schluessel);
    if (uebersetzt !== undefined) {
      // {0}, {1}, ... durch die Werte ersetzen
      return uebersetzt.replace(/\{(\d+)\}/g, (_, nr) => String(werte[nr]));
    }
  }
  // Keine Übersetzung: einfach den englischen Text mit den Werten zusammensetzen
  let text = teile[0];
  for (let i = 0; i < werte.length; i++) text += String(werte[i]) + teile[i + 1];
  return text;
}

// Farbstil: "rosa" (Mädchen-Version, Grundstil) oder "blau" (Jungen-Version).
// Wird wie die Sprache im Browser gemerkt (nicht im Spielstand) und sofort angewendet.
const SPEICHER_STIL = "starbloom-stil";
function aktuellerStil() {
  try { return localStorage.getItem(SPEICHER_STIL) === "blau" ? "blau" : "rosa"; } catch (e) { return "rosa"; }
}
function stilAnwenden(stil) {
  document.documentElement.classList.toggle("stil-blau", stil === "blau");
  const farbe = document.querySelector('meta[name="theme-color"]');
  if (farbe) farbe.content = stil === "blau" ? "#4da3ff" : "#ff7eb6";
}
function setzeStil(stil) {
  try { localStorage.setItem(SPEICHER_STIL, stil); } catch (e) { /* egal */ }
  stilAnwenden(stil);
  document.querySelectorAll(".stilKnopf").forEach(knopf => {
    const an = knopf.dataset.stil === stil;
    knopf.classList.toggle("aktiv", an);
    knopf.setAttribute("aria-pressed", an);
  });
}
stilAnwenden(aktuellerStil());

// Sprache wechseln (aus den Optionen): speichern und Seite neu laden
function setzeSprache(sprache) {
  if (!SPRACHEN.includes(sprache) || sprache === ZIELSPRACHE) return;
  try {
    if (typeof speichern === "function") speichern();
    localStorage.setItem(SPEICHER_SPRACHE, sprache);
  } catch (e) { /* egal */ }
  location.reload();
}


// =====================================================
//  2. Zahlen und Zeiten schön anzeigen
// =====================================================

// Länder-Kennung für Zahlen und Daten (z. B. "1.234" auf Deutsch, "1,234" auf Englisch)
const ORT = () => ({ de: "de-DE", zh: "zh-CN", ru: "ru-RU", es: "es-ES", pt: "pt-BR" }[ZIELSPRACHE] || "en-US");

// Endungen für große Zahlen: Stelle 2 = Millionen, 3 = Milliarden, ...
const ENDUNGEN = {
  de: ["", "", " Mio.", " Mrd.", " Bio.", " Brd.", " Trio.", " Trd.", " Quadr.", " Quadrd.", " Quint.", " Quintd."],
  ru: ["", "", " млн", " млрд", " трлн", " квдр", " квнт", " скст", " сптл", " октл", " нонл", " дцл"],
  en: ["", "", " M", " B", " T", " Qa", " Qi", " Sx", " Sp", " Oc", " No", " Dc"],
};

// Zahl schön machen: 1234 → "1.234", 2500000 → "2,5 Mio.", riesig → "3,2e45"
function zahl(n) {
  if (!isFinite(n)) return "∞";
  if (n < 0) return "-" + zahl(-n);
  if (n < 1e6) return Math.floor(n).toLocaleString(ORT());

  const stufe = Math.floor(Math.log10(n) / 3);   // 2 = Millionen, 3 = Milliarden, ...
  const endungen = ENDUNGEN[ZIELSPRACHE] || ENDUNGEN.en;

  if (stufe < endungen.length) {
    const wert = n / Math.pow(10, stufe * 3);
    // kleine Werte mit mehr Kommastellen: 2,55 Mio. / 25,5 Mio. / 255 Mio.
    const kommastellen = wert < 10 ? 2 : wert < 100 ? 1 : 0;
    return wert.toLocaleString(ORT(), { maximumFractionDigits: kommastellen }) + endungen[stufe];
  }

  // Noch größer: wissenschaftliche Schreibweise
  const hoch = Math.floor(Math.log10(n));
  return (n / Math.pow(10, hoch)).toLocaleString(ORT(), { maximumFractionDigits: 2 }) + "e" + hoch;
}

// Sekunden schön machen: 45 → "45 s", 125 → "2:05", 4000 → "1 Std. 6 min"
function dauer(sekunden) {
  sekunden = Math.max(0, Math.ceil(sekunden));
  if (sekunden < 60) return sekunden + T(" s", " s");
  if (sekunden < 3600) return Math.floor(sekunden / 60) + ":" + String(sekunden % 60).padStart(2, "0");
  const stunden = Math.floor(sekunden / 3600);
  const minuten = Math.floor((sekunden % 3600) / 60);
  return stunden + T(" Std. ", " h ") + minuten + T(" min", " min");
}


// =====================================================
//  3. Kleine Helfer für die Seite
// =====================================================

// Element mit dieser id holen: $("knopfBuch")
const $ = id => document.getElementById(id);

// Neues Element bauen: el("div", "karte", "<b>Hallo</b>")
function el(tag, klasse, html) {
  const element = document.createElement(tag);
  if (klasse) element.className = klasse;
  if (html !== undefined) element.innerHTML = html;
  return element;
}

// Zufallszahlen mit festem Startwert: gleicher Startwert → immer dieselben Zahlen.
// So sieht dasselbe Monster jedes Mal gleich aus.
function zufall(startwert) {
  let s = startwert >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;   // Zahl zwischen 0 und 1
  };
}
