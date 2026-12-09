# Starbloom Clicker auf Steam – Schritt für Schritt

Alles Technische ist fertig: Desktop-Programm (Electron), Spielstand für Steam Cloud, 100 Erfolge mit Bildern,
6 Sprachen, Shop-Bilder, Screenshots, bewegte GIFs und Beschreibungstexte. Was noch fehlt, geht nur mit deinem Steamworks-Konto.

## 1. Konto & App bei Steam
1. Auf https://partner.steamgames.com eine **neue App** anlegen (Steam-Direct-Gebühr 100 $; das Konto hast du schon von Whisperwood).
2. Die neue **App-ID** in `desktop/steam.json` eintragen:
   ```json
   { "appId": 1234560 }
   ```
   Solange dort `480` steht (Steams Test-Spiel „Spacewar“), läuft alles zum Ausprobieren, aber das Hochladen ist gesperrt.

## 2. Ausprobieren
```
npm install        (einmalig)
npm start          (Spiel im Fenster, mit Dev-Menü; F11 = Vollbild)
node werkzeuge/desktop-test.mjs           (prüft Spielstand-Datei, Steam, Optionen)
```
Im Desktop-Spiel gibt es in den Optionen **Vollbild** und **Spiel beenden**; die Web-Updates sind dort aus
(Updates kommen über Steam). Die Sprache beim ersten Start kommt aus der Steam-Spracheinstellung.

## 3. Erfolge (100 Stück = die 100 Sticker)
- Neu erzeugen (nach Änderungen an Stickern): `node steam/erfolge-export.mjs`
- Ergebnis: `steam/erfolge.csv` (Übersicht für Excel), `steam/erfolge-bilder/` (256×256, `ACH_….png` farbig, `ACH_…_grau.png`)
  und `steam/import/` für den **Massenimport**:
  Steamworks → Stats & Achievements → **Massenimport/-export**: erst `…-definitions.csv`, dann `…-localization.csv`
  (Englisch, Deutsch, Chinesisch, Russisch, Spanisch, Portugiesisch-Brasilien), dann die Bilder aus `bilder-farbig/` und `bilder-grau/`.
  Die Dateinamen enthalten die App-ID aus `desktop/steam.json` – nach dem Eintragen der echten ID einmal neu erzeugen.
- Danach **Publish**. 100 Erfolge sind genau Steams Grenze für neue Spiele.
- Das Spiel meldet jeden neuen Sticker sofort und beim Start alle schon gesammelten (API-Name `ACH_<STICKER>`, z. B. `ACH_MONSTER_10`).

## 4. Steam Cloud
App-Verwaltung → **Steam Cloud** → Kontingent z. B. 10 MB, 10 Dateien. Unter **Stammpfade** (Auto-Cloud) einen Pfad:
- Stamm: `WinAppDataRoaming` · Unterverzeichnis: `Starbloom Clicker` · Muster: `spielstand*.json` · Windows · nicht rekursiv

Danach veröffentlichen. Der Spielstand liegt in `%APPDATA%\Starbloom Clicker\spielstand.json`.

## 5. Bauen & Hochladen (SteamPipe)
**Einmalig**
1. **Depot-ID** in `steam/upload.json` eintragen (Steamworks → SteamPipe → Depots, meist App-ID + 1).
   Optional `"login"` = dein Steam-Benutzername (sonst fragt das Skript).
2. Steamworks SDK nach `steam/sdk/` entpacken, so dass es `steam/sdk/tools/ContentBuilder/builder/steamcmd.exe` gibt.
   (Du kannst den `sdk`-Ordner von Whisperwood kopieren.)
3. **Installation → General Installation → Launch Options**: Executable `Starbloom Clicker.exe`, Windows, 64-bit.
4. **Installation → Redistributables**: nur „Visual C++ Redist 2015–2022 (x64)“.

**Jedes Mal**
```
npm run steam-upload -- --probe        (Tests + Bauen + Prüfen, lädt nichts hoch)
npm run steam-upload                   (dasselbe + Hochladen)
npm run steam-upload -- --ohne-bauen   (vorhandenen Build hochladen)
```
Beim Hochladen geht ein eigenes Fenster auf: Passwort blind tippen, Enter, dann Steam-Guard-Code.
Danach in Steamworks **SteamPipe → Builds** den Build auf einen Branch setzen und „Set Build Live Now“ – live geht nie etwas automatisch.
Der Build landet in `D:\starbloom-clicker-steam\win-unpacked` (außerhalb von D:\WEB, sonst sperrt VS Code die Dateien).
Im Build fehlen absichtlich Dev-Menü und Formel-Editor.

## 6. Shop-Seite
| Steamworks-Feld | Datei in `steam/shop/` |
|---|---|
| Header Capsule | `bilder/header_920x430.png` |
| Small Capsule | `bilder/small_462x174.png` |
| Main Capsule | `bilder/main_1232x706.png` |
| Vertical Capsule | `bilder/vertical_748x896.png` |
| Library Capsule | `bilder/library_600x900.png` |
| Library Hero (ohne Schrift) | `bilder/hero_3840x1240.png` |
| Library Logo (durchsichtig) | `bilder/logo_1280x720.png` |
| Page Background | `bilder/hintergrund_1438x810.png` |
| Community Icon | `bilder/icon_184x184.png` |
| Client Icon (.ico) / TGA | `icon/starbloom-clicker.ico` / `icon/client_32x32.tga` |
| Screenshots 1920×1080 | `screenshots/<sprache>/` (8 je Sprache: Kampf, Glitzer, Album, Monsterbuch, Sternenbaum, Begleiter, Aufträge, Finale) |

**Beschreibung mit GIFs und Symbol-Bannern:** Texte für alle 6 Sprachen stehen in `shop/beschreibung.md`
(Kurzbeschreibung + „Über dieses Spiel“ im Steam-Format). Die Bilder dazu liegen fertig benannt in
`shop/beschreibung-bilder/` (Banner `de-helden.png`, GIFs `de-1-klicken.gif` …) – in Steamworks unter der Beschreibung hochladen.

Neu erzeugen:
- Kapsel-Bilder: `node steam/shop/fotografiere.mjs` (Vorlage `kapsel.html`)
- Screenshots: `node steam/shop/screenshots.mjs [sprachen]` (Beispiel-Spielstand in `beispiel.mjs`)
- GIFs: `node steam/shop/gifs.mjs [sprachen]` (braucht Python mit Pillow)
- Banner: `node steam/shop/banner.mjs` (Titel in `banner.html`)

Außerdem: Sprachen ankreuzen (Interface + Untertitel: English, German, Simplified Chinese, Russian, Spanish – Spain,
Portuguese – Brazil), Fragebogen zum Inhalt (keine Gewalt außer Cartoon-Tippen, keine Käufe), Preis.
Seite mindestens 2 Wochen als „Coming Soon“, dann zur Prüfung einreichen.
