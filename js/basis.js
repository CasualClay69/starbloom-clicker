"use strict";
// =====================================================
//  STARBLOOM CLICKER – Sprache, Zahlen, kleine Helfer
// =====================================================
const SPEICHER_SPRACHE = "starbloom-sprache";
let SPRACHE = localStorage.getItem(SPEICHER_SPRACHE) || ((navigator.language || "en").toLowerCase().startsWith("de") ? "de" : "en");
document.documentElement.lang = SPRACHE;
function T(de, en) { return SPRACHE === "de" ? de : en; }
function N(obj) { return SPRACHE === "de" ? obj.de : obj.en; }   // Name aus {de, en}
function setzeSprache(s) { localStorage.setItem(SPEICHER_SPRACHE, s); location.reload(); }

const ORT = () => (SPRACHE === "de" ? "de-DE" : "en-US");
const ENDUNGEN_DE = ["", "", " Mio.", " Mrd.", " Bio.", " Brd.", " Trio.", " Trd.", " Quadr.", " Quadrd.", " Quint.", " Quintd."];
const ENDUNGEN_EN = ["", "", " M", " B", " T", " Qa", " Qi", " Sx", " Sp", " Oc", " No", " Dc"];
function zahl(n) {
  if (!isFinite(n)) return "∞";
  if (n < 0) return "-" + zahl(-n);
  if (n < 1e6) return Math.floor(n).toLocaleString(ORT());
  const stufe = Math.floor(Math.log10(n) / 3);
  const endungen = SPRACHE === "de" ? ENDUNGEN_DE : ENDUNGEN_EN;
  if (stufe < endungen.length) {
    const w = n / Math.pow(10, stufe * 3);
    return w.toLocaleString(ORT(), { maximumFractionDigits: w < 10 ? 2 : w < 100 ? 1 : 0 }) + endungen[stufe];
  }
  const e = Math.floor(Math.log10(n));
  return (n / Math.pow(10, e)).toLocaleString(ORT(), { maximumFractionDigits: 2 }) + "e" + e;
}
function dauer(s) {
  s = Math.max(0, Math.ceil(s));
  if (s < 60) return s + " s";
  if (s < 3600) return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  return Math.floor(s / 3600) + T(" Std. ", " h ") + Math.floor((s % 3600) / 60) + " min";
}
const $ = id => document.getElementById(id);
function el(tag, klasse, html) { const e = document.createElement(tag); if (klasse) e.className = klasse; if (html !== undefined) e.innerHTML = html; return e; }

// Zufall mit Startwert (für gleichbleibende Monsterbilder)
function zufall(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
