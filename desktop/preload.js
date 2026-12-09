"use strict";
// Brücke zwischen Spiel und Desktop-Programm: das Spiel sieht nur window.desktop mit diesen Funktionen.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktop", {
  ladeSpielstand: () => ipcRenderer.sendSync("spielstand-laden"),
  speichereSpielstand: text => ipcRenderer.sendSync("spielstand-speichern", String(text)),
  loescheSpielstand: () => ipcRenderer.sendSync("spielstand-loeschen"),
  erfolge: ids => ipcRenderer.send("erfolge", [...ids].map(String)),
  vollbild: an => ipcRenderer.send("vollbild", an),
  istVollbild: () => ipcRenderer.sendSync("ist-vollbild"),
  beiVollbild: f => ipcRenderer.on("vollbild-geaendert", (e, an) => f(an)),
  beenden: () => ipcRenderer.send("beenden"),
  info: () => ipcRenderer.sendSync("info"),
});
