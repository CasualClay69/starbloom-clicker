// Alle Begleiter als Galerie: node werkzeuge/begleiter-galerie.mjs → werkzeuge/bilder/begleiter-galerie.png
import { starte, schlaf } from "./browser.mjs";
const { ev, bild, ende } = await starte({ breite: 1200, hoehe: 640 });
await ev(`(() => { const d = document.createElement("div");
  d.style.cssText = "position:fixed;inset:0;z-index:999;background:#fdf1f6;display:grid;grid-template-columns:repeat(6,1fr);gap:10px;padding:20px;align-content:center";
  d.innerHTML = BEGLEITER.map(t => '<div style="text-align:center;font-weight:700"><div style="width:170px;height:170px;margin:auto">' + begleiterSvg(t) + '</div>' + t.de + '</div>').join("") +
    '<div style="text-align:center"><div style="width:120px;height:120px;margin:auto">' + eiSvg(4) + '</div>Ei</div>';
  document.body.appendChild(d); return true; })()`);
await schlaf(400); await bild("werkzeuge/bilder/begleiter-galerie.png"); await ende();
