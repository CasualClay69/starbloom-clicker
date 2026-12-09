// Alle Sticker als Tabelle (für die Steam-Erfolge): node werkzeuge/sticker-liste.js > sticker.csv
// Spalten: API-Name (= feste Sticker-ID), Name DE, Name EN, Beschreibung DE, Beschreibung EN
const fs = require("fs"), path = require("path");
global.S = { stat: {}, stufen: [0] };
global.zahl = n => n.toLocaleString("de-DE");
global.tr = x => x;
global.E = (teile, ...werte) => teile.reduce((s, t, i) => s + t + (i < werte.length ? werte[i] : ""), "");   // englische Vorlage (js/basis.js)
const code = fs.readFileSync(path.join(__dirname, "..", "js", "sticker.js"), "utf8").split("function stickerAnzahl")[0];
const { STICKER } = new Function(code + "; return { STICKER };")();
const feld = t => `"${String(t).replace(/"/g, '""')}"`;
const en = n => n.toLocaleString("en-US");
console.log(["api", "name_de", "name_en", "text_de", "text_en"].join(";"));
for (const st of STICKER) {
  global.zahl = n => n.toLocaleString("de-DE"); const de = st.reihe.textDe(st.ziel);
  global.zahl = en; const tEn = st.reihe.textEn(st.ziel);
  console.log([st.id.toUpperCase().replace(/-/g, "_"), st.de, st.en, de, tEn].map(feld).join(";"));
}
