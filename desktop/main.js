"use strict";
// =====================================================
//  STARBLOOM CLICKER – Desktop-Version (Electron) für Steam
//  Startet das Spiel (index.html) in einem eigenen Fenster.
//  - Spielstand zusätzlich als Datei: %APPDATA%\Starbloom Clicker\spielstand.json  (für Steam Cloud)
//  - Steam: Erfolge (= die 100 Sticker) + Overlay über steamworks.js (App-ID in desktop/steam.json)
//  - F11 = Vollbild an/aus
//  Starten: npm start      Bauen: npm run dist  (-> D:\starbloom-clicker-steam\win-unpacked – außerhalb von D:\WEB, sonst sperrt VS Code die .asar-Dateien)
// =====================================================
const { app, BrowserWindow, ipcMain, Menu, shell } = require("electron");
const path = require("path");
const fs = require("fs");

const NAME = "Starbloom Clicker";
app.setName(NAME);
app.setPath("userData", path.join(app.getPath("appData"), NAME));   // fester Ordner – den trägt man bei Steam Auto-Cloud ein

const SPIELSTAND = path.join(app.getPath("userData"), "spielstand.json");
const SICHERUNG = path.join(app.getPath("userData"), "spielstand.bak.json");

// ----- Steam -----
let steam = null;
function leseSteamEinstellungen() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, "steam.json"), "utf8")); } catch (e) { return {}; }
}
function starteSteam() {
  const { appId } = leseSteamEinstellungen();
  try {
    const steamworks = require("steamworks.js");
    // Ohne Steam gestartet (Doppelklick auf die .exe)? Dann startet Steam das Spiel richtig neu.
    if (app.isPackaged && appId && appId !== 480 && steamworks.restartAppIfNecessary(appId)) { app.quit(); return false; }
    steam = steamworks.init(appId || undefined);
    steamworks.electronEnableSteamOverlay();
    console.log("Steam verbunden:", steam.localplayer.getName());
  } catch (e) {
    steam = null;
    console.log("Steam nicht verfügbar – das Spiel läuft trotzdem.", e.message);
  }
  return true;
}

// Sticker-ID (z. B. "monster-10") → Steam-API-Name (ACH_MONSTER_10). Steam erlaubt nur Buchstaben, Ziffern und _
const steamName = id => "ACH_" + String(id).toUpperCase().replace(/[^A-Z0-9]+/g, "_");

// ----- Spielstand als Datei (sicher schreiben: erst Hilfsdatei, dann umbenennen) -----
ipcMain.on("spielstand-laden", e => {
  for (const datei of [SPIELSTAND, SICHERUNG]) {
    try { e.returnValue = fs.readFileSync(datei, "utf8"); JSON.parse(e.returnValue); return; } catch (x) { /* nächste versuchen */ }
  }
  e.returnValue = null;
});
ipcMain.on("spielstand-speichern", (e, text) => {
  try {
    fs.mkdirSync(path.dirname(SPIELSTAND), { recursive: true });
    const hilf = SPIELSTAND + ".neu";
    fs.writeFileSync(hilf, text, "utf8");
    if (fs.existsSync(SPIELSTAND)) fs.copyFileSync(SPIELSTAND, SICHERUNG);
    fs.renameSync(hilf, SPIELSTAND);
    e.returnValue = true;
  } catch (x) { console.error("Speichern fehlgeschlagen", x); e.returnValue = false; }
});
ipcMain.on("spielstand-loeschen", e => {
  for (const datei of [SPIELSTAND, SICHERUNG]) { try { fs.unlinkSync(datei); } catch (x) { /* gab es nicht */ } }
  e.returnValue = true;
});

// ----- Erfolge -----
ipcMain.on("erfolge", (e, ids) => {
  if (!steam) return;
  for (const id of ids) {
    try { if (!steam.achievement.isActivated(steamName(id))) steam.achievement.activate(steamName(id)); } catch (x) { /* in Steamworks nicht angelegt */ }
  }
});

// ----- Fenster -----
function setzeVollbild(w, an) {
  if (!w) return;
  an = an ?? !w.isFullScreen();
  if (an !== w.isFullScreen()) w.setFullScreen(an);
}
ipcMain.on("vollbild", (e, an) => setzeVollbild(BrowserWindow.fromWebContents(e.sender), an));
ipcMain.on("ist-vollbild", e => { e.returnValue = !!BrowserWindow.fromWebContents(e.sender)?.isFullScreen(); });
ipcMain.on("beenden", () => app.quit());
// Sprache für den ersten Start: die im Steam-Client eingestellte Spielsprache, sonst die von Windows
function startSprache() {
  let s = "";
  try { if (steam) s = steam.apps.currentGameLanguage(); } catch (e) {}
  const steamSprachen = { german: "de", english: "en", schinese: "zh", russian: "ru", spanish: "es", latam: "es", brazilian: "pt", portuguese: "pt" };
  if (steamSprachen[s]) return steamSprachen[s];
  if (s) return "en";
  const ort = app.getLocale().slice(0, 2);
  return ["de", "en", "zh", "ru", "es", "pt"].includes(ort) ? ort : "en";
}
// Steam Deck: per Steam-API oder Umgebungsvariable (die setzt Steam auf dem Deck)
function aufSteamDeck() {
  if (process.env.SteamDeck === "1") return true;
  try { return !!steam && steam.utils.isSteamRunningOnSteamDeck(); } catch (e) { return false; }
}
ipcMain.on("info", e => { e.returnValue = { steam: !!steam, entwicklung: !app.isPackaged, sprache: startSprache(), deck: aufSteamDeck() }; });

function oeffneFenster() {
  const fenster = new BrowserWindow({
    // Das Spiel passt sich jeder Fenstergröße an (Querformat). Start: 1600×900, kleiner als 1024×640 geht nicht.
    width: 1600, height: 900, minWidth: 1024, minHeight: 640, useContentSize: true, center: true,
    fullscreenable: true,
    title: NAME,
    backgroundColor: "#fdeef6",
    show: false,
    icon: path.join(__dirname, "..", "icons", "icon-512.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: false,
      autoplayPolicy: "no-user-gesture-required",
      spellcheck: false,
    },
  });
  fenster.once("ready-to-show", () => {
    fenster.show();
    if (aufSteamDeck()) setzeVollbild(fenster, true);   // Steam Deck: gleich bildschirmfüllend (1280×800)
  });
  fenster.loadFile(path.join(__dirname, "..", "index.html"));

  // F11 = Vollbild, Entwicklerwerkzeuge nur beim Entwickeln (F12)
  fenster.webContents.on("before-input-event", (e, eingabe) => {
    if (eingabe.type !== "keyDown") return;
    if (eingabe.key === "F11") { setzeVollbild(fenster); e.preventDefault(); }
    if (eingabe.key === "F12" && !app.isPackaged) fenster.webContents.toggleDevTools();
  });
  fenster.on("enter-full-screen", () => fenster.webContents.send("vollbild-geaendert", true));
  fenster.on("leave-full-screen", () => fenster.webContents.send("vollbild-geaendert", false));
  // Nichts darf das Spiel wegnavigieren; Links nach außen im normalen Browser öffnen
  fenster.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  fenster.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file:")) e.preventDefault(); });
  return fenster;
}

// Nur einmal gleichzeitig starten (sonst überschreiben sich zwei Spielstände)
if (!app.requestSingleInstanceLock()) app.quit();
else {
  Menu.setApplicationMenu(null);
  if (starteSteam() !== false) {
    app.on("second-instance", () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
    app.whenReady().then(oeffneFenster);
    app.on("window-all-closed", () => app.quit());
  }
}
