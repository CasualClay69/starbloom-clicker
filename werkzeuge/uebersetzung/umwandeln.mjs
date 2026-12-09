// Übersetzung als nummerierte Zeilen („Nummer<Tab>Text“, Nummer = Platz in werkzeuge/texte-en.json) prüfen und einfügen.
//   node werkzeuge/uebersetzung/umwandeln.mjs <code>            prüfen und nach js/sprache-<code>.js übernehmen
//   node werkzeuge/uebersetzung/umwandeln.mjs <code> --pruefen  nur prüfen
// Geprüft wird je Zeile: gleiche Platzhalter {0} {1} …, gleiche HTML-Tags, gleiches Leerzeichen am Anfang/Ende.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const HIER = path.dirname(fileURLToPath(import.meta.url)), WURZEL = path.join(HIER, "..", "..");
const code = process.argv[2], nurPruefen = process.argv.includes("--pruefen");
const en = JSON.parse(fs.readFileSync(path.join(WURZEL, "werkzeuge", "texte-en.json"), "utf8"));
const zeilen = fs.readFileSync(path.join(HIER, code + ".txt"), "utf8").split(/\r?\n/).filter(z => z.length);
const platz = s => (s.match(/\{\d+\}/g) || []).sort().join();
const tags = s => (s.match(/<\/?[a-z0-9]+/gi) || []).map(t => t.toLowerCase()).sort().join();
const rand = s => [/^\s/.test(s), /\s$/.test(s)].join();
const tab = {}, fehler = [];
const gesehen = new Set();
for (const z of zeilen) {
  const t = z.indexOf("\t"); if (t < 0) { fehler.push("ohne Tab: " + z); continue; }
  const i = Number(z.slice(0, t)), x = z.slice(t + 1);
  if (!(i in en)) { fehler.push(`${i}: gibt es nicht`); continue; }
  if (gesehen.has(i)) fehler.push(`${i}: doppelt`); gesehen.add(i);
  const e = en[i];
  if (platz(e) !== platz(x)) fehler.push(`${i}: Platzhalter  ${e}  →  ${x}`);
  if (tags(e) !== tags(x)) fehler.push(`${i}: HTML  ${e}  →  ${x}`);
  if (rand(e) !== rand(x)) fehler.push(`${i}: Leerzeichen am Rand  "${e}"  →  "${x}"`);
  tab[e] = x;
}
const fehlt = en.map((e, i) => i).filter(i => !gesehen.has(i));
if (fehlt.length) fehler.push(`fehlen: ${fehlt.join(", ")}`);
console.log(`${code}: ${zeilen.length} Zeilen, ${fehler.length} Probleme`);
fehler.slice(0, 40).forEach(f => console.log("  " + f));
if (fehler.length) process.exit(1);
if (!nurPruefen) {
  const datei = path.join(HIER, `fertig-${code}.json`);
  fs.writeFileSync(datei, JSON.stringify(tab, null, 1));
  execFileSync(process.execPath, [path.join(WURZEL, "werkzeuge", "sprachen.mjs"), "einfuegen", datei, "--sprache", code], { stdio: "inherit" });
}
