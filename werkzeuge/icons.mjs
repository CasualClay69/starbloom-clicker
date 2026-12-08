// App-Icons erzeugen: node werkzeuge/icons.mjs → icons/*.png
import { starte, schlaf } from "./browser.mjs";
const ICONS = [["icon-192.png", 192, 0.74], ["icon-512.png", 512, 0.74], ["icon-maskable-512.png", 512, 0.56], ["apple-touch-icon.png", 180, 0.7]];
for (const [datei, g, anteil] of ICONS) {
  const { ev, bild, ende } = await starte({ breite: g, hoehe: g });
  await ev(`(() => { document.body.innerHTML = ""; const d = document.createElement("div");
    d.style.cssText = "position:fixed;inset:0;display:grid;place-items:center;background:radial-gradient(circle at 50% 38%, #fff6fb 0, #ffc6e2 45%, #c9b3ff 100%)";
    d.innerHTML = ICON("bluete"); const s = d.firstChild; s.style.cssText = "width:${Math.round(g * anteil)}px;height:${Math.round(g * anteil)}px;filter:drop-shadow(0 ${g / 40}px ${g / 30}px rgba(126,95,214,.45))";
    document.body.appendChild(d); return true; })()`);
  await schlaf(300); await bild("icons/" + datei); await ende();
  console.log("✓ icons/" + datei);
}
