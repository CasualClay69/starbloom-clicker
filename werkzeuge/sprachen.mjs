// =====================================================
//  SPRACHEN-WERKZEUG für Starbloom (Chinesisch, Russisch, Spanisch, Portugiesisch neben Deutsch und Englisch)
//  Sprache wählen mit --sprache <code> (zh, ru, es, pt), z. B. node werkzeuge/sprachen.mjs pruefen --sprache zh
//
//  node werkzeuge/sprachen.mjs markieren   englische Vorlagen im Code markieren (E`…` und tr("…")), darf öfter laufen
//  node werkzeuge/sprachen.mjs pruefen     zeigt, wie viele englische Texte noch keine Übersetzung haben (alle Sprachen ohne --sprache)
//  node werkzeuge/sprachen.mjs fehlt       schreibt die fehlenden Texte nach werkzeuge/fehlt-<code>.json
//  node werkzeuge/sprachen.mjs einfuegen D legt die Übersetzungen aus Datei D ({ "English": "…" }) in js/sprache-<code>.js ab
//  node werkzeuge/sprachen.mjs aufraeumen  entfernt Übersetzungen, deren englischer Text nicht mehr vorkommt
//
//  Englische Texte sind: das zweite Argument von T("…", "…"), der englische Zweig von SPRACHE-Weichen, alles in E`…` und tr("…"),
//  Datenfelder en: / textEn: (Text, Liste oder Funktion) sowie in daten.js und sticker.js die englischen Teile der Namenslisten
//  (["Deutsch", "English"] bzw. [Ziel, "Deutsch", "English"]).
// =====================================================
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as acorn from "acorn";

const WURZEL = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ALLE = ["zh", "ru", "es", "pt"];
const ZIEL = (() => { const i = process.argv.indexOf("--sprache"); return i > 0 ? process.argv[i + 1] : null; })();
const SPRACH_TITEL = { zh: "CHINESISCH (vereinfacht)", ru: "RUSSISCH", es: "SPANISCH", pt: "PORTUGIESISCH (Brasilien)" };
const AUSNAHMEN = new Set(["js/basis.js", "js/dev.js", "js/editor.js"]);   // Dev-Werkzeuge bleiben DE/EN
const lies = d => fs.readFileSync(path.join(WURZEL, d), "utf8");
const jsDateien = () => fs.readdirSync(path.join(WURZEL, "js")).filter(f => f.endsWith(".js") && !/^sprache-/.test(f)).map(f => "js/" + f).filter(f => !AUSNAHMEN.has(f));

function sprachTest(n) {   // "folge" oder "sonst" = englischer Zweig
  if (!n || n.type !== "BinaryExpression" || !["===", "!==", "==", "!="].includes(n.operator)) return null;
  const [id, lit] = n.left.type === "Identifier" ? [n.left, n.right] : [n.right, n.left];
  if (id.type !== "Identifier" || id.name !== "SPRACHE" || lit.type !== "Literal") return null;
  const gleich = n.operator[0] === "=";
  if (lit.value === "de") return gleich ? "sonst" : "folge";
  if (lit.value === "en") return gleich ? "folge" : "sonst";
  return null;
}
const vorlage = t => t.quasis.map((q, i) => q.value.cooked + (i < t.expressions.length ? `{${i}}` : "")).join("");
const ohneMarkup = s => s.replace(/<[^>]*>|&\w+;|\{\d+\}/g, " ").trim();
const hatWorte = s => /[A-Za-z]{2}/.test(ohneMarkup(s));
const istText = s => hatWorte(s) && !/^[a-z0-9_.#-]+$/.test(ohneMarkup(s));
const istFarbe = s => /^#[0-9a-f]{3,8}$/i.test(s) || /^\s*<svg/.test(s);   // Farben und SVG-Bilder sind keine Texte
const istTr = n => n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "tr";
const istStr = n => n && n.type === "Literal" && typeof n.value === "string";
const schluesselName = k => k && (k.type === "Identifier" ? k.name : k.type === "Literal" ? k.value : null);

// Alle englischen Stellen einer Datei: { art: "T" | "tr" | "lit" | "tpl" | "E" | "daten", start, ende, text }
function sammleDatei(datei) {
  const code = lies(datei);
  const ast = acorn.parse(code, { ecmaVersion: "latest", sourceType: "script" });
  const funde = [];
  const namensListen = /daten\.js$|sticker\.js$/.test(datei);
  const besuche = (n, en, eltern, feld) => {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "T" && n.arguments.length >= 2) {
      besuche(n.arguments[0], false, n, "de");
      const a = n.arguments[1];
      if (istStr(a)) funde.push({ art: "T", start: a.start, ende: a.end, text: a.value });
      else besuche(a, true, n, "arguments");
      return;
    }
    if (istTr(n) && istStr(n.arguments[0])) { funde.push({ art: "tr", start: n.start, ende: n.end, text: n.arguments[0].value }); return; }
    if (n.type === "TaggedTemplateExpression" && n.tag.type === "Identifier" && n.tag.name === "E") {
      funde.push({ art: "E", start: n.start, ende: n.end, text: vorlage(n.quasi) });
      for (const x of n.quasi.expressions) besuche(x, en, n, "werte");
      return;
    }
    if ((n.type === "ConditionalExpression" || n.type === "IfStatement") && sprachTest(n.test)) {
      const z = sprachTest(n.test);
      besuche(n.consequent, z === "folge", n, "consequent");
      if (n.alternate) besuche(n.alternate, z === "sonst", n, "alternate");
      return;
    }
    // Datenfelder en: / textEn: – ein Text oder eine Liste wird über N()/tr() nachgeschlagen, Funktionen werden markiert
    if (n.type === "Property" && /^(en|[a-z]+En)$/.test(schluesselName(n.key) || "")) {
      const v = n.value;
      if (istStr(v)) { funde.push({ art: "daten", start: v.start, ende: v.end, text: v.value }); return; }
      if (v.type === "ArrayExpression" && v.elements.every(istStr)) { v.elements.forEach(x => funde.push({ art: "daten", start: x.start, ende: x.end, text: x.value })); return; }
      besuche(v, true, n, "value");
      return;
    }
    // Namenslisten: ["Deutsch", "English"] und [Ziel, "Deutsch", "English"]
    if (namensListen && n.type === "ArrayExpression") {
      const e = n.elements;
      if (e.length === 2 && istStr(e[0]) && istStr(e[1])) { funde.push({ art: "daten", start: e[1].start, ende: e[1].end, text: e[1].value }); return; }
      if (e.length === 3 && e[0] && e[0].type === "Literal" && typeof e[0].value === "number" && istStr(e[1]) && istStr(e[2])) { funde.push({ art: "daten", start: e[2].start, ende: e[2].end, text: e[2].value }); return; }
    }
    if (en && n.type === "Literal" && typeof n.value === "string" && istText(n.value)
      && !(eltern.type === "Property" && feld === "key") && eltern.type !== "ExpressionStatement" && eltern.type !== "BinaryExpression" && eltern.type !== "SwitchCase"
      && !(eltern.type === "MemberExpression" && feld === "property") && !(eltern.type === "CallExpression" && feld === "arguments" && eltern.callee.name === "ICON"))
      funde.push({ art: "lit", start: n.start, ende: n.end, text: n.value });
    if (en && n.type === "TemplateLiteral" && eltern.type !== "TaggedTemplateExpression") {
      funde.push({ art: "tpl", start: n.start, ende: n.end, text: vorlage(n) });
      for (const x of n.expressions) besuche(x, false, n, "werte");   // ${…} sind Werte, kein Text
      return;
    }
    for (const k of Object.keys(n)) {
      if (k === "type" || k === "start" || k === "end") continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(x => besuche(x, en, n, k)); else if (v && typeof v.type === "string") besuche(v, en, n, k);
    }
  };
  besuche(ast, false, { type: "Program" }, "");
  return funde;
}
export function alleTexte() {
  const liste = [];
  for (const d of jsDateien()) for (const f of sammleDatei(d)) liste.push({ ...f, datei: d });
  return liste.filter(f => hatWorte(f.text) && !istFarbe(f.text) && !/^\s*<svg/.test(f.text));
}

// ---- Übersetzungsdatei js/sprache-<code>.js ----
const datei = z => `js/sprache-${z}.js`, konst = z => `SPRACHE_${z.toUpperCase()}`;
export function liesUebersetzung(z) {
  if (!fs.existsSync(path.join(WURZEL, datei(z)))) return {};
  const t = lies(datei(z)), a = t.indexOf("{", t.indexOf(konst(z))), b = t.lastIndexOf("}");
  return JSON.parse(t.slice(a, b + 1).replace(/,\s*\}$/, "}"));
}
function schreibeUebersetzung(z, tab) {
  const zeilen = Object.entries(tab).map(([en, x]) => `  ${JSON.stringify(en)}: ${JSON.stringify(x)},`);
  fs.writeFileSync(path.join(WURZEL, datei(z)), `"use strict";
// =====================================================
//  ${SPRACH_TITEL[z] || z.toUpperCase()}: englischer Text → Übersetzung (siehe js/basis.js und werkzeuge/sprachen.mjs).
//  {0}, {1} … sind Platzhalter für Werte und müssen in der Übersetzung vorkommen. HTML-Teile bleiben unverändert.
// =====================================================
const ${konst(z)} = {
${zeilen.join("\n")}
};
`);
}

const befehl = process.argv[2];
if (befehl === "markieren") {
  let gesamt = 0;
  for (const d of jsDateien()) {
    const funde = sammleDatei(d).filter(f => (f.art === "lit" || f.art === "tpl") && !istFarbe(f.text));
    if (!funde.length) continue;
    const einfuegen = [];
    for (const f of funde) {
      if (f.art === "tpl") einfuegen.push([f.start, "E"]);
      else { einfuegen.push([f.start, "tr("]); einfuegen.push([f.ende, ")"]); }
    }
    einfuegen.sort((a, b) => b[0] - a[0]);
    let code = lies(d);
    for (const [pos, x] of einfuegen) code = code.slice(0, pos) + x + code.slice(pos);
    acorn.parse(code, { ecmaVersion: "latest", sourceType: "script" });   // muss gültig bleiben
    fs.writeFileSync(path.join(WURZEL, d), code);
    gesamt += funde.length;
    console.log(`${d}: ${funde.length}`);
  }
  console.log(`Markiert: ${gesamt} Stellen`);
} else if (befehl === "pruefen" || befehl === "fehlt" || befehl === "aufraeumen") {
  const texte = [...new Set(alleTexte().map(f => f.text))];
  let fehler = 0;
  for (const z of ZIEL ? [ZIEL] : ALLE) {
    const tab = liesUebersetzung(z);
    const fehlt = texte.filter(t => !(t in tab));
    const platz = Object.entries(tab).filter(([en, x]) => {   // Platzhalter müssen gleich sein
      const p = s => (s.match(/\{\d+\}/g) || []).sort().join();
      return p(en) !== p(x);
    });
    const ungenutzt = Object.keys(tab).filter(k => !texte.includes(k));
    console.log(`${z}: Texte ${texte.length} · übersetzt ${texte.length - fehlt.length} · fehlen ${fehlt.length} · nicht mehr gebraucht ${ungenutzt.length}`);
    for (const [en, x] of platz) console.log(`  ⚠️ Platzhalter passen nicht: ${en} → ${x}`);
    fehler += platz.length;
    if (befehl === "fehlt") { fs.writeFileSync(path.join(WURZEL, `werkzeuge/fehlt-${z}.json`), JSON.stringify(fehlt, null, 1)); console.log(`  → werkzeuge/fehlt-${z}.json`); }
    if (befehl === "aufraeumen" && ungenutzt.length) { ungenutzt.forEach(k => delete tab[k]); schreibeUebersetzung(z, tab); console.log(`  ${ungenutzt.length} entfernt`); }
  }
  if (fehler) process.exitCode = 1;
} else if (befehl === "einfuegen") {
  if (!ZIEL) throw new Error("--sprache fehlt");
  const tab = liesUebersetzung(ZIEL), neu = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
  Object.assign(tab, neu); schreibeUebersetzung(ZIEL, tab);
  console.log(`${Object.keys(neu).length} Übersetzungen eingefügt, jetzt ${Object.keys(tab).length}`);
} else if (befehl === "liste") {
  console.log(JSON.stringify([...new Set(alleTexte().map(f => f.text))], null, 1));
} else {
  console.log("Befehle: markieren · pruefen · fehlt · einfuegen <datei> --sprache <code> · aufraeumen · liste");
}
