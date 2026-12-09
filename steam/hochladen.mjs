// =====================================================
//  Starbloom Clicker -> Steam hochladen (SteamPipe)
//    npm run steam-upload              testen, bauen, prüfen, hochladen
//    npm run steam-upload -- --probe   alles außer dem Hochladen (zeigt, was passieren würde)
//    npm run steam-upload -- --ohne-bauen   den vorhandenen Build nehmen
//
//  Voraussetzungen (einmalig):
//    1. App-ID in desktop/steam.json eintragen, Depot-ID in steam/upload.json
//    2. Steamworks SDK entpacken nach steam/sdk/   (so dass es steam/sdk/tools/ContentBuilder/ gibt)
//  Der Build wird NICHT automatisch live geschaltet – das machst du in Steamworks unter SteamPipe → Builds.
// =====================================================
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import fs from "node:fs"; import path from "node:path"; import readline from "node:readline/promises";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const PROJEKT = path.join(HIER, "..");
const PAKET = JSON.parse(fs.readFileSync(path.join(PROJEKT, "package.json"), "utf8"));
const BUILD = path.resolve(PROJEKT, PAKET.build.directories.output, "win-unpacked");
const SDK = path.join(HIER, "sdk", "tools", "ContentBuilder");
const STEAMCMD = path.join(SDK, "builder", "steamcmd.exe");
const PROBE = process.argv.includes("--probe");
const OHNE_BAUEN = process.argv.includes("--ohne-bauen");

const halt = text => { console.error("\n❌ " + text + "\n"); process.exit(1); };
const ok = text => console.log("✅ " + text);
const lauf = (befehl, args) => { const r = spawnSync(befehl, args, { cwd: PROJEKT, stdio: "inherit", shell: true }); return r.status === 0; };

// ----- 1. IDs -----
const appId = Number(JSON.parse(fs.readFileSync(path.join(PROJEKT, "desktop", "steam.json"), "utf8")).appId);
if (!appId || appId === 480) halt("Trag zuerst deine echte App-ID in desktop/steam.json ein (nicht 0 und nicht 480).");
const uploadDatei = path.join(HIER, "upload.json");
const upload = fs.existsSync(uploadDatei) ? JSON.parse(fs.readFileSync(uploadDatei, "utf8")) : {};
const depotId = Number(upload.depotId);
if (!depotId) halt("Trag die Depot-ID in steam/upload.json ein (Steamworks → SteamPipe → Depots, meist App-ID + 1).");
ok(`App-ID ${appId}, Depot-ID ${depotId}`);

// ----- 2. Test + Bauen -----
if (!OHNE_BAUEN) {
  console.log("\n▶ Rundumtest …");
  for (const t of ["test", "einfuehrung-test", "ende-test", "auftraege-test", "fortschritt-test", "kleider-test"]) if (!lauf("node", [`werkzeuge/${t}.mjs`])) halt(`Test ${t} ist fehlgeschlagen – so wird nichts hochgeladen.`);
  if (!lauf("node", ["werkzeuge/sprachen.mjs", "pruefen"])) halt("Übersetzungen unvollständig.");
  console.log("\n▶ Bauen …");
  if (!lauf("npm", ["run", "dist"])) halt("Bauen fehlgeschlagen.");
}

// ----- 3. Build prüfen -----
for (const datei of ["Starbloom Clicker.exe", "steam_api64.dll", "resources/app.asar",
  "resources/app.asar.unpacked/node_modules/steamworks.js/dist/win64/steamworksjs.win32-x64-msvc.node"]) {
  if (!fs.existsSync(path.join(BUILD, datei))) halt(`Im Build fehlt ${datei} (${BUILD}).`);
}
if (fs.existsSync(path.join(BUILD, "steam_appid.txt"))) halt("steam_appid.txt gehört nicht in den Steam-Build – bitte löschen.");
// Steckt die richtige App-ID im Build? (desktop/steam.json liegt im app.asar)
const asar = fs.readFileSync(path.join(BUILD, "resources", "app.asar")).toString("latin1");
if (Number(asar.match(/"appId"\s*:\s*(\d+)/)?.[1]) !== appId) halt(`Im Build steckt nicht App-ID ${appId} – neu bauen (ohne --ohne-bauen).`);
const groesse = (function summe(o) { return fs.readdirSync(o, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? summe(path.join(o, e.name)) : fs.statSync(path.join(o, e.name)).size), 0); })(BUILD);
ok(`Build in Ordnung: ${BUILD} (${Math.round(groesse / 1048576)} MB)`);

// ----- 4. Build-Skript für SteamPipe schreiben -----
if (!fs.existsSync(STEAMCMD)) halt(`Steamworks SDK fehlt. Lade es in Steamworks unter „Downloads“ und entpacke es so, dass es\n   ${STEAMCMD}\n   gibt.`);
const version = `Starbloom Clicker ${PAKET.version} – ${new Date().toISOString().slice(0, 16).replace("T", " ")}`;
const q = p => p.replace(/\\/g, "\\\\");
const vdf = `"AppBuild"
{
	"AppID" "${appId}"
	"Desc" "${version}"
	"ContentRoot" "${q(BUILD + path.sep)}"
	"BuildOutput" "${q(path.join(SDK, "output") + path.sep)}"
	"Preview" "${PROBE ? 1 : 0}"
	"Depots"
	{
		"${depotId}"
		{
			"FileMapping"
			{
				"LocalPath" "*"
				"DepotPath" "."
				"recursive" "1"
			}
			"FileExclusion" "*.pdb"
		}
	}
}
`;
const vdfDatei = path.join(SDK, "scripts", `app_build_${appId}.vdf`);
fs.mkdirSync(path.dirname(vdfDatei), { recursive: true });
fs.writeFileSync(vdfDatei, vdf, "utf8");
ok(`Build-Skript geschrieben: ${vdfDatei}`);
console.log(`   Beschreibung: ${version}`);

if (PROBE) { console.log("\n(Probe – es wird nichts hochgeladen. Ohne --probe starten zum Hochladen.)\n"); process.exit(0); }

// ----- 5. Hochladen -----
const frage = readline.createInterface({ input: process.stdin, output: process.stdout });
const login = upload.login || (await frage.question("\nSteam-Benutzername (Login, nicht der Anzeigename): ")).trim();
frage.close();
if (!login) halt("Kein Benutzername.");
if (!/^[A-Za-z0-9_.-]+$/.test(login)) halt("Der Steam-Benutzername darf nur Buchstaben, Ziffern, _ . - enthalten.");
// steamcmd in einem EIGENEN Konsolenfenster starten: im VS-Code-Terminal (und in Git Bash) kann es
// das Passwort oft nicht lesen. Eine kleine .bat merkt sich den Rückgabewert und lässt das Fenster offen.
const status = path.join(SDK, "output", "letzter-upload.txt");
const bat = path.join(SDK, "scripts", "hochladen.bat");
fs.mkdirSync(path.dirname(status), { recursive: true });
try { fs.unlinkSync(status); } catch (e) { /* gab es nicht */ }
fs.writeFileSync(bat, [
  "@echo off", "chcp 65001 >nul", "title Starbloom Clicker - Steam Upload",
  "echo.", "echo  Passwort eintippen und Enter druecken - beim Tippen erscheint NICHTS, auch keine Sternchen.", "echo.",
  `"${STEAMCMD}" +login ${login} +run_app_build "${vdfDatei}" +quit`,
  `>"${status}" echo %ERRORLEVEL%`,
  "echo.", "pause", "",
].join("\r\n"), "utf8");
console.log("\n▶ Ein neues Fenster „Steam Upload“ geht auf. Gib dort Passwort und Steam-Guard-Code ein.");
console.log("  (Beim Passwort erscheint beim Tippen nichts – einfach blind tippen und Enter.)\n");
spawnSync("cmd.exe", ["/d", "/s", "/c", `"start "Steam Upload" /wait cmd.exe /d /c "${bat}""`], { windowsVerbatimArguments: true, stdio: "inherit" });
const code = fs.existsSync(status) ? fs.readFileSync(status, "utf8").trim() : "?";
if (code !== "0") halt(`steamcmd hat einen Fehler gemeldet (Code ${code}). Logs: ${path.join(SDK, "output")} und ${path.join(SDK, "builder", "logs")}`);
console.log(`\n✅ Hochgeladen! Jetzt in Steamworks: SteamPipe → Builds → den neuen Build („${version}“)\n   auf den Branch „default“ setzen (oder erst auf einen Test-Branch) und „Preview Change“ → „Set Build Live Now“.\n`);
