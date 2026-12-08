// Mauszeiger als Bild: node werkzeuge/zeiger-bild.mjs → werkzeuge/bilder/zeiger.png
import fs from "node:fs";
import { starte, schlaf } from "./browser.mjs";
const css = fs.readFileSync("css/stil.css", "utf8");
const urls = ["--zeiger", "--zeiger-knopf", "--zeiger-monster"].map(v => css.split(v + ': url("')[1].split('")')[0]);
const { ev, bild, ende } = await starte({ sprache: "de" });
await ev(`(() => { const d = document.createElement("div");
  d.style.cssText = "position:fixed;inset:0;z-index:999;background:#fdf2fa;display:flex;gap:40px;align-items:center;justify-content:center";
  ${JSON.stringify(urls)}.forEach(u => { for (const g of [160, 32]) { const i = new Image(); i.src = u; i.style.width = i.style.height = g + "px"; d.appendChild(i); } });
  document.body.appendChild(d); return true; })()`);
await schlaf(400); await bild("werkzeuge/bilder/zeiger.png"); await ende();
