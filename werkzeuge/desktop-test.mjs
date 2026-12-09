// Startet die Desktop-Fassung (Electron) kurz und prüft: window.desktop da, Spielstand-Datei, kein Dev/Editor nötig, Screenshot.
//   node werkzeuge/desktop-test.mjs  → werkzeuge/bilder/desktop.png
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os";
import { fileURLToPath } from "node:url";
const HIER = path.dirname(fileURLToPath(import.meta.url)), PROJEKT = path.join(HIER, "..");
const schlaf = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9400 + Math.floor(Math.random() * 90);
// --build: die fertige .exe aus npm run dist testen (ohne Dev-Menü und Formel-Editor)
const BUILD = process.argv.includes("--build");
const exe = BUILD ? path.resolve(PROJEKT, "../../starbloom-clicker-steam/win-unpacked/Starbloom Clicker.exe") : path.join(PROJEKT, "node_modules", "electron", "dist", "electron.exe");
const proz = spawn(exe, [...(BUILD ? [] : ["."]), `--remote-debugging-port=${PORT}`], { cwd: PROJEKT, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; proz.stdout.on("data", d => log += d); proz.stderr.on("data", d => log += d);
let ziel; for (let i = 0; i < 60 && !ziel; i++) { await schlaf(250); try { ziel = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === "page"); } catch (e) {} }
if (!ziel) { console.log("❌ Electron startet nicht\n" + log); proz.kill(); process.exit(1); }
const ws = new WebSocket(ziel.webSocketDebuggerUrl); await new Promise(ok => ws.onopen = ok);
let nr = 0; const warte = new Map(), fehler = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && warte.has(d.id)) { warte.get(d.id)(d); warte.delete(d.id); }
  if (d.method === "Runtime.exceptionThrown") fehler.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
const cdp = (method, params = {}) => new Promise(ok => { const id = ++nr; warte.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
const ev = async x => (await cdp("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true })).result?.result?.value;
await cdp("Runtime.enable"); await cdp("Page.reload"); await schlaf(2500);
let ok = true; const pruef = (b, t) => { console.log((b ? "✓ " : "✗ ") + t); if (!b) ok = false; };
pruef(await ev("DESKTOP === true"), "window.desktop vorhanden");
const info = await ev("JSON.stringify(window.desktop.info())"); console.log("  info:", info);
await ev("S.stat.klicks = 4321; speichern(); true");
const datei = path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "Starbloom Clicker", "spielstand.json");
pruef(fs.existsSync(datei) && JSON.parse(fs.readFileSync(datei, "utf8")).stat.klicks === 4321, "Spielstand-Datei geschrieben: " + datei);
pruef(await ev(`JSON.parse(spielstandText()).stat.klicks === 4321`), "Spielstand wird aus Datei gelesen");
await ev(`document.getElementById("startBild")?.remove(); ui.optionen ? ui.optionen() : $("knopfOptionen").click(); true`); await schlaf(600);
pruef(await ev(`!!document.querySelector("#overlay") && document.querySelector("#overlay").textContent.includes("F11")`), "Optionen zeigen Vollbild/F11");
const b = await cdp("Page.captureScreenshot", { format: "png" });
fs.mkdirSync(path.join(HIER, "bilder"), { recursive: true });
fs.writeFileSync(path.join(HIER, "bilder", "desktop.png"), Buffer.from(b.result.data, "base64"));
if (BUILD) pruef(await ev(`!$("knopfEditor") && !$("knopfDev") && typeof editor === "undefined"`), "Build: kein Dev-Menü, kein Formel-Editor");
pruef(!fehler.length, "keine JS-Fehler " + (fehler.length ? JSON.stringify(fehler) : ""));
ws.close(); proz.kill();
console.log(ok ? "ALLES OK" : "FEHLER"); process.exit(ok ? 0 : 1);
