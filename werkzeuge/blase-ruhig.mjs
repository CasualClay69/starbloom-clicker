// Prüft, ob die erste Sprechblase still steht: node werkzeuge/blase-ruhig.mjs
import { starte, schlaf } from "./browser.mjs";
const { ev, ende } = await starte({ sprache: "de" });
await schlaf(800);
const pos = new Set();
for (let i = 0; i < 15; i++) { pos.add(await ev(`$("sprechblase").style.left + "," + $("sprechblase").style.top`)); await schlaf(170); }
console.log(pos.size === 1 ? "✅ Blase steht still " + [...pos][0] : "❌ Blase wandert: " + [...pos].join(" | "));
await ende(); process.exit(pos.size === 1 ? 0 : 1);
