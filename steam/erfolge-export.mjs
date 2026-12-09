// =====================================================
//  Steam-Erfolge aus den 100 Stickern des Spiels bauen.
//    node steam/erfolge-export.mjs
//  Ergebnis (alles in steam/):
//    erfolge-bilder/ACH_….png (farbig, 256×256) und ACH_…_grau.png (noch nicht erreicht)
//    erfolge.json, erfolge.csv (Übersicht für Excel, ; getrennt)
//    import/<AppID>-achievements-definitions.csv und …-localization.csv (Steamworks → Massenimport)
//  Das Spiel meldet Sticker als Erfolg mit dem API-Namen ACH_<STICKER_ID> (desktop/main.js → steamName).
// =====================================================
import { fileURLToPath } from "node:url";
import fs from "node:fs"; import path from "node:path";
import { starte, schlaf } from "../werkzeuge/browser.mjs";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const appId = JSON.parse(fs.readFileSync(path.join(HIER, "..", "desktop", "steam.json"), "utf8")).appId;
const steamName = id => "ACH_" + String(id).toUpperCase().replace(/[^A-Z0-9]+/g, "_");   // wie desktop/main.js
const SPRACHEN = ["en", "de", "zh", "ru", "es", "pt"];
const STEAM_SPALTE = { en: "english", de: "german", zh: "schinese", ru: "russian", es: "spanish", pt: "brazilian" };
const GROESSE = 256;

// ----- Texte in allen Sprachen -----
const texte = {};
for (const sp of SPRACHEN) {
  const { ev, ende } = await starte({ breite: 800, hoehe: 600, sprache: sp });
  texte[sp] = JSON.parse(await ev(`JSON.stringify(STICKER.map(st => ({ id: st.id, reihe: N(st.reihe), name: N(st), text: T(st.reihe.textDe(st.ziel), st.reihe.textEn(st.ziel)) })))`));
  await ende();
}
const liste = texte.en;
console.log(`${liste.length} Sticker gelesen (${SPRACHEN.join(", ")})`);

// ----- Bilder -----
const bilder = path.join(HIER, "erfolge-bilder");
fs.rmSync(bilder, { recursive: true, force: true }); fs.mkdirSync(bilder, { recursive: true });
const { ev, cdp, ende } = await starte({ breite: 600, hoehe: 600, sprache: "en" });
await ev(`(() => {
  const st = document.createElement("style");
  st.textContent = \`#erfolgBuehne { position: fixed; left: 0; top: 0; width: ${GROESSE}px; height: ${GROESSE}px; z-index: 99999; display: grid; place-items: center; overflow: hidden; }
    #erfolgBuehne .sticker { width: 214px; height: 214px; }
    #erfolgBuehne .stickerIcon, #erfolgBuehne .sticker.fehlt .stickerIcon { font-size: 8rem; opacity: 1; }
    #erfolgBuehne .stickerIcon svg { width: 1em; height: 1em; }
    #erfolgBuehne .stickerNr { min-width: 58px; height: 58px; border-radius: 29px; font-size: 2rem; line-height: 50px; border-width: 4px; bottom: 6px; right: 8px; }
    #erfolgBuehne.grau .sticker { filter: grayscale(1) brightness(0.92) contrast(0.85); }
    #erfolgBuehne.grau { filter: saturate(0); }\`;
  document.head.appendChild(st);
  const b = document.createElement("div"); b.id = "erfolgBuehne"; document.body.appendChild(b); return true; })()`);
for (const [i, st] of liste.entries()) {
  for (const grau of [false, true]) {
    await ev(`(() => { const s = STICKER[${i}], b = $("erfolgBuehne");
      b.className = ${grau} ? "grau" : "";
      b.style.background = "radial-gradient(circle at 50% 38%, #fff 0%, " + s.reihe.farbe + " 78%)";
      b.innerHTML = album.bild(s, true); return true; })()`);
    await schlaf(30);
    const r = await cdp("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: GROESSE, height: GROESSE, scale: 1 } });
    fs.writeFileSync(path.join(bilder, `${steamName(st.id)}${grau ? "_grau" : ""}.png`), Buffer.from(r.result.data, "base64"));
  }
}
await ende();
console.log(`${liste.length * 2} Bilder → ${bilder}`);

// ----- erfolge.json + erfolge.csv -----
const daten = liste.map((st, i) => {
  const e = { nr: i + 1, stickerId: st.id, steamName: steamName(st.id), bildDatei: `${steamName(st.id)}.png`, bildGrauDatei: `${steamName(st.id)}_grau.png` };
  for (const sp of SPRACHEN) { e[`name_${sp}`] = texte[sp][i].name; e[`text_${sp}`] = texte[sp][i].text; e[`reihe_${sp}`] = texte[sp][i].reihe; }
  return e;
});
if (new Set(daten.map(e => e.steamName)).size !== daten.length) throw new Error("Doppelter Steam-Name");
fs.writeFileSync(path.join(HIER, "erfolge.json"), JSON.stringify(daten, null, 2), "utf8");
const zelleX = t => `"${String(t).replace(/"/g, '""')}"`;
const kopfX = ["Nr", "API-Name", "Reihe (DE)", "Name (EN)", "Beschreibung (EN)", "Name (DE)", "Beschreibung (DE)", "Bild", "Bild grau"];
fs.writeFileSync(path.join(HIER, "erfolge.csv"), "﻿" + [kopfX.map(zelleX).join(";"),
  ...daten.map(e => [e.nr, e.steamName, e.reihe_de, e.name_en, e.text_en, e.name_de, e.text_de, e.bildDatei, e.bildGrauDatei].map(zelleX).join(";"))].join("\r\n"), "utf8");

// ----- Massenimport für Steamworks (Kopfzeilen wie in Steams eigenem Export) -----
const zelle = w => /[",\r\n]/.test(w) ? `"${w.replace(/"/g, '""')}"` : w;
const zeile = werte => werte.map(w => zelle(String(w))).join(",");
const defKopf = `"api_name (Erforderlich, eindeutig: der Name, den Ihr Spiel an die API übergibt)",setid (Optional: die ID eines bereits vorhandenen Sets),"permission (eine von Client, GameServer, OfficialGameServer)",spoiler („true“ oder „false“),archived („true“ oder „false“),"progress_stat_name (Optional: Der Name einer bereits vorhandenen Statistik. Nicht ausfüllen, wenn keine Fortschrittsleiste angezeigt werden soll)",progress_stat_min (Zahl: darf nicht niedriger als der Mindestwert der Statistik sein),progress_stat_max (Zahl: darf den Maximalwert der Statistik nicht überschreiten und nicht unter dem Mindestwert liegen)`;
const lokKopf = `api_name (Erforderlich: muss mit einem API-Namen (api_name) aus der CSV-Datei für Definitionen übereinstimmen),field (Name oder Beschreibung),${SPRACHEN.map(s => STEAM_SPALTE[s]).join(",")}`;
const def = [defKopf, ...daten.map(e => zeile([e.steamName, "", "Client", "false", "false", "", 0, 0]))];
const lok = [lokKopf, ...daten.flatMap(e => [
  zeile([e.steamName, "name", ...SPRACHEN.map(s => e[`name_${s}`])]),
  zeile([e.steamName, "description", ...SPRACHEN.map(s => e[`text_${s}`])]),
])];
const ziel = path.join(HIER, "import");
fs.mkdirSync(ziel, { recursive: true });
const schreib = (art, zeilen) => fs.writeFileSync(path.join(ziel, `${appId}-achievements-${art}.csv`), "﻿" + zeilen.join("\r\n") + "\r\n", "utf8");
schreib("definitions", def); schreib("localization", lok);
for (const [ordner, grau] of [["bilder-farbig", false], ["bilder-grau", true]]) {
  const o = path.join(ziel, ordner); fs.rmSync(o, { recursive: true, force: true }); fs.mkdirSync(o);
  for (const e of daten) fs.copyFileSync(path.join(bilder, grau ? e.bildGrauDatei : e.bildDatei), path.join(o, `${e.steamName}.png`));
}
console.log(`✅ ${daten.length} Erfolge → steam/erfolge.json, steam/erfolge.csv, steam/import/`);
