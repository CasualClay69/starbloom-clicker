// Nimmerbunt grau und bunt nebeneinander: node werkzeuge/nimmerbunt-bild.mjs → werkzeuge/bilder/nimmerbunt.png
import { starte, schlaf } from "./browser.mjs";
const { ev, bild, ende } = await starte({ breite: 900, hoehe: 460 });
await ev(`(() => { const d = document.createElement("div");
  d.style.cssText = "position:fixed;inset:0;z-index:999;background:#fdf1f6;display:flex;gap:30px;justify-content:center;align-items:center";
  d.innerHTML = [nimmerbuntSvg(false), nimmerbuntSvg(true)].map(x => '<div style="width:400px;height:400px">' + x + '</div>').join("");
  document.body.appendChild(d); return true; })()`);
await schlaf(400); await bild("werkzeuge/bilder/nimmerbunt.png"); await ende();
