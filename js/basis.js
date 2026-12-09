"use strict";
// =====================================================
//  STARBLOOM CLICKER – Sprache, Zahlen, kleine Helfer
// =====================================================
// ---------- Sprache ----------
//  Deutsch, Englisch, Chinesisch (vereinfacht), Russisch, Spanisch, Portugiesisch (Brasilien).
//  Im Code: T("Deutscher Text", "English text"). Chinesisch, Russisch … laufen intern als Englisch (SPRACHE = "en",
//  ZIELSPRACHE = "zh" …): der englische Text wird beim Anzeigen in js/sprache-<code>.js nachgeschlagen.
//  - T("…", "English") und tr("English") schlagen den englischen Text nach,
//  - E`English ${x}` (englische Vorlagen mit Werten) schlägt "English {0}" nach und setzt die Werte ein.
//  - N(obj) nimmt obj.de bzw. tr(obj.en).
//  Fehlt ein Text in der Tabelle, bleibt er Englisch. Fehlende finden: node werkzeuge/sprachen.mjs pruefen --sprache zh
// Steam-/Desktop-Fassung (Electron, desktop/preload.js stellt window.desktop bereit)
const DESKTOP = typeof window !== "undefined" && !!window.desktop;
const SPEICHER_SPRACHE = "starbloom-sprache";
const SPRACHEN = ["de", "en", "zh", "ru", "es", "pt"];
const SPRACH_NAMEN = { de: "Deutsch", en: "English", zh: "简体中文", ru: "Русский", es: "Español", pt: "Português" };
const ZIELSPRACHE = (() => {
  try { const s = localStorage.getItem(SPEICHER_SPRACHE); if (SPRACHEN.includes(s)) return s; } catch (e) { /* egal */ }
  try { const s = window.desktop?.info?.().sprache; if (SPRACHEN.includes(s)) return s; } catch (e) { /* kein Desktop */ }
  for (const l of navigator.languages || [navigator.language || "en"]) {
    const k = String(l).toLowerCase().slice(0, 2);
    if (SPRACHEN.includes(k)) return k;
  }
  return "en";
})();
const SPRACHE = ZIELSPRACHE === "de" ? "de" : "en";   // Grundlage für alle T()-Aufrufe
document.documentElement.lang = { zh: "zh-Hans", pt: "pt-BR" }[ZIELSPRACHE] || ZIELSPRACHE;
const UEBERSETZUNG = (() => {
  const tab = { zh: typeof SPRACHE_ZH === "object" ? SPRACHE_ZH : null, ru: typeof SPRACHE_RU === "object" ? SPRACHE_RU : null,
    es: typeof SPRACHE_ES === "object" ? SPRACHE_ES : null, pt: typeof SPRACHE_PT === "object" ? SPRACHE_PT : null }[ZIELSPRACHE];
  return tab ? new Map(Object.entries(tab)) : null;
})();
function tr(en) { if (!UEBERSETZUNG || typeof en !== "string") return en; const x = UEBERSETZUNG.get(en); return x === undefined ? en : x; }
function T(de, en) { return SPRACHE === "de" ? de : tr(en); }
function N(obj) { return SPRACHE === "de" ? obj.de : tr(obj.en); }   // Name aus {de, en}
function E(teile, ...werte) {   // englische Vorlage mit Werten
  if (UEBERSETZUNG) {
    let schluessel = teile[0];
    for (let i = 0; i < werte.length; i++) schluessel += `{${i}}` + teile[i + 1];
    const x = UEBERSETZUNG.get(schluessel);
    if (x !== undefined) return x.replace(/\{(\d+)\}/g, (_, i) => String(werte[i]));
  }
  let s = teile[0];
  for (let i = 0; i < werte.length; i++) s += String(werte[i]) + teile[i + 1];
  return s;
}
function setzeSprache(s) {
  if (!SPRACHEN.includes(s) || s === ZIELSPRACHE) return;
  try { if (typeof speichern === "function") speichern(); localStorage.setItem(SPEICHER_SPRACHE, s); } catch (e) { /* egal */ }
  location.reload();
}

const ORT = () => ({ de: "de-DE", zh: "zh-CN", ru: "ru-RU", es: "es-ES", pt: "pt-BR" }[ZIELSPRACHE] || "en-US");
const ENDUNGEN = {
  de: ["", "", " Mio.", " Mrd.", " Bio.", " Brd.", " Trio.", " Trd.", " Quadr.", " Quadrd.", " Quint.", " Quintd."],
  ru: ["", "", " млн", " млрд", " трлн", " квдр", " квнт", " скст", " сптл", " октл", " нонл", " дцл"],
  en: ["", "", " M", " B", " T", " Qa", " Qi", " Sx", " Sp", " Oc", " No", " Dc"],
};
function zahl(n) {
  if (!isFinite(n)) return "∞";
  if (n < 0) return "-" + zahl(-n);
  if (n < 1e6) return Math.floor(n).toLocaleString(ORT());
  const stufe = Math.floor(Math.log10(n) / 3);
  const endungen = ENDUNGEN[ZIELSPRACHE] || ENDUNGEN.en;
  if (stufe < endungen.length) {
    const w = n / Math.pow(10, stufe * 3);
    return w.toLocaleString(ORT(), { maximumFractionDigits: w < 10 ? 2 : w < 100 ? 1 : 0 }) + endungen[stufe];
  }
  const e = Math.floor(Math.log10(n));
  return (n / Math.pow(10, e)).toLocaleString(ORT(), { maximumFractionDigits: 2 }) + "e" + e;
}
function dauer(s) {
  s = Math.max(0, Math.ceil(s));
  if (s < 60) return s + T(" s", " s");
  if (s < 3600) return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  return Math.floor(s / 3600) + T(" Std. ", " h ") + Math.floor((s % 3600) / 60) + T(" min", " min");
}
const $ = id => document.getElementById(id);
function el(tag, klasse, html) { const e = document.createElement(tag); if (klasse) e.className = klasse; if (html !== undefined) e.innerHTML = html; return e; }

// Zufall mit Startwert (für gleichbleibende Monsterbilder)
function zufall(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
