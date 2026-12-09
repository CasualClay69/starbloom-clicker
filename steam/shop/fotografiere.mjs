// Fotografiert die Steam-Shop-Bilder aus kapsel.html mit Microsoft Edge.
//   node steam/shop/fotografiere.mjs            -> alle Kapsel-Bilder nach steam/shop/bilder/
//   node steam/shop/fotografiere.mjs header     -> nur eins
import { spawn } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";
import os from "node:os"; import fs from "node:fs"; import path from "node:path";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const AUS = path.join(HIER, "bilder");
fs.mkdirSync(AUS, { recursive: true });
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9800 + Math.floor(Math.random() * 90);
const profil = fs.mkdtempSync(path.join(os.tmpdir(), "kapsel-"));
const edge = spawn(EDGE, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, "about:blank"], { stdio: "ignore" });
const schlaf = ms => new Promise(r => setTimeout(r, ms));
let ziel; for (let i = 0; i < 40 && !ziel; i++) { await schlaf(250); try { ziel = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === "page"); } catch (e) {} }
const ws = new WebSocket(ziel.webSocketDebuggerUrl); await new Promise(ok => ws.onopen = ok);
let nr = 0; const warte = new Map(); const fehler = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && warte.has(d.id)) { warte.get(d.id)(d); warte.delete(d.id); }
  if (d.method === "Runtime.exceptionThrown") fehler.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  if (d.method === "Runtime.consoleAPICalled" && d.params.type === "warning") fehler.push(d.params.args.map(a => a.value).join(" ")); };
const cdp = (method, params = {}) => new Promise(ok => { const id = ++nr; warte.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
const ev = async x => (await cdp("Runtime.evaluate", { expression: x, returnByValue: true })).result?.result?.value;

await cdp("Runtime.enable"); await cdp("Page.enable");
await cdp("Page.navigate", { url: pathToFileURL(path.join(HIER, "kapsel.html")).href }); await schlaf(1500);
await ev("document.fonts.ready.then(() => true)");
const formate = await ev("JSON.stringify(Object.fromEntries(Object.entries(FORMATE).map(([k, f]) => [k, [f.W, f.H]])))").then(JSON.parse);
const wahl = process.argv.slice(2);
for (const [name, [W, H]] of Object.entries(formate)) {
  if (wahl.length && !wahl.includes(name)) continue;
  await cdp("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await cdp("Emulation.setDefaultBackgroundColorOverride", name === "logo" ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {});
  await ev(`baue("${name}")`); await schlaf(400);
  const b = await cdp("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: W, height: H, scale: 1 }, captureBeyondViewport: true });
  const datei = path.join(AUS, `${name}_${W}x${H}.png`);
  fs.writeFileSync(datei, Buffer.from(b.result.data, "base64"));
  console.log("✓", path.relative(process.cwd(), datei));
}
if (fehler.length) console.log("FEHLER:\n" + [...new Set(fehler)].join("\n"));
edge.kill(); await schlaf(300); process.exit(0);
