// Prüft nach einem Umbau, ob alle übersetzbaren Texte gleich geblieben sind (sonst fehlen Übersetzungen).
//   node werkzeuge/texte-gleich.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const jetzt = JSON.parse(execFileSync(process.execPath, ["werkzeuge/sprachen.mjs", "liste"], { encoding: "utf8" }));
const vorher = JSON.parse(fs.readFileSync("werkzeuge/texte-en.json", "utf8"));
const neu = jetzt.filter(t => !vorher.includes(t)), weg = vorher.filter(t => !jetzt.includes(t));
neu.forEach(t => console.log("  neu:  " + t));
weg.forEach(t => console.log("  weg:  " + t));
console.log(neu.length || weg.length ? "TEXTE GEÄNDERT ✗" : `Texte gleich ✓ (${jetzt.length})`);
process.exit(neu.length || weg.length ? 1 : 0);
