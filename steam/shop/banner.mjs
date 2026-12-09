// Fotografiert die Abschnitts-Banner aus banner.html (durchsichtiger Hintergrund).
//   node steam/shop/banner.mjs [sprachen…]   → steam/shop/banner/<sprache>/<name>.png
import { pathToFileURL, fileURLToPath } from "node:url";
import fs from "node:fs"; import path from "node:path";
import { starte, schlaf } from "../../werkzeuge/browser.mjs";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const SPRACHEN = process.argv.slice(2).length ? process.argv.slice(2) : ["en", "de", "zh", "ru", "es", "pt"];
for (const sp of SPRACHEN) {   // je Sprache ein frisches Edge (ein langer Lauf blieb sonst manchmal hängen)
  const { ev, cdp, ende } = await starte({ breite: 800, hoehe: 300, adresse: pathToFileURL(path.join(HIER, "banner.html")).href });
  await cdp("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  const namen = JSON.parse(await ev("JSON.stringify(Object.keys(BANNER))"));
  const ordner = path.join(HIER, "banner", sp); fs.mkdirSync(ordner, { recursive: true });
  for (const n of namen) {
    await ev(`baue("${n}", "${sp}")`); await ev("document.fonts.ready.then(() => true)"); await schlaf(150);
    await ev(`baue("${n}", "${sp}")`);   // nach dem Laden der Schrift noch mal (Breite stimmt dann)
    const b = await cdp("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 616, height: 84, scale: 1 } });
    fs.writeFileSync(path.join(ordner, n + ".png"), Buffer.from(b.result.data, "base64"));
  }
  await ende();
  console.log("✓", sp);
}
