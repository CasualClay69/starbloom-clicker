// Unsichtbares Edge mit dem Spiel starten (eigenes leeres Profil). Für Tests und Screenshots.
import { spawn } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";
import os from "node:os"; import fs from "node:fs"; import path from "node:path";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
export const schlaf = ms => new Promise(r => setTimeout(r, ms));
export const SEITE = pathToFileURL(path.join(HIER, "..", "index.html")).href;

export async function starte({ breite = 1600, hoehe = 900, sprache = "de", handy = false, adresse = SEITE } = {}) {   // handy: Touch, Skala 2
  const PORT = 9800 + Math.floor(Math.random() * 90);
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), "starbloom-"));
  const edge = spawn(EDGE, ["--headless=new", "--disable-gpu", `--window-size=${breite},${hoehe}`, "--hide-scrollbars", "--no-first-run", "--allow-file-access-from-files",
    "--disable-renderer-backgrounding", "--disable-background-timer-throttling", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, "about:blank"], { stdio: "ignore" });
  let ziel; for (let i = 0; i < 40 && !ziel; i++) { await schlaf(250); try { ziel = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === "page"); } catch (e) {} }
  if (!ziel) throw new Error("Edge startet nicht");
  const ws = new WebSocket(ziel.webSocketDebuggerUrl); await new Promise(ok => ws.onopen = ok);
  let nr = 0; const warte = new Map(), fehler = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && warte.has(d.id)) { warte.get(d.id)(d); warte.delete(d.id); }
    if (d.method === "Runtime.exceptionThrown") fehler.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") fehler.push("console: " + d.params.args.map(a => a.value ?? a.description).join(" ")); };
  const cdp = (method, params = {}) => new Promise(ok => { const id = ++nr; warte.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async x => { const r = await cdp("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) fehler.push(x.slice(0, 80) + " … " + r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
  await cdp("Runtime.enable"); await cdp("Page.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: breite, height: hoehe, deviceScaleFactor: handy ? 2 : 1, mobile: handy });
  if (handy) await cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await cdp("Page.navigate", { url: adresse }); await schlaf(800);
  await ev(`localStorage.clear(); localStorage.setItem("starbloom-sprache", "${sprache}"); true`);
  await cdp("Page.navigate", { url: adresse }); await schlaf(1200);
  await ev(`document.getElementById("startBild")?.remove(); document.getElementById("studioBild")?.remove(); true`);   // Start-/Studiobild würden Klicks abfangen
  const bild = async datei => { const b = await cdp("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(datei, Buffer.from(b.result.data, "base64")); };
  const klickBei = async (x, y) => { for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };
  const ende = async () => { try { ws.close(); } catch (e) {} edge.kill(); await schlaf(300); try { fs.rmSync(profil, { recursive: true, force: true }); } catch (e) {} };
  return { cdp, ev, fehler, bild, klickBei, ende };
}
