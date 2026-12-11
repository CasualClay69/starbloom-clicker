"use strict";
// =====================================================
//  STARBLOOM CLICKER – Helden, Landschaften, Monster, Fähigkeiten, Sternenbaum
//
//  In dieser Datei stehen nur Listen (keine Spiel-Logik). Wer einen Helden, ein Monster oder
//  eine Landschaft ändern oder dazubauen will, ist hier richtig.
//  Läuft auch in Node (Balancing-Simulation).
// =====================================================

// ----- Helden -----
//  id            – kurzer Name (für Spielstand und Bilder)
//  de, en        – Name; rolleDe/rolleEn – kleine Beschreibung darunter
//  kosten        – Preis der ersten Stufe (danach jede Stufe ×1,1 teurer, siehe formeln.js)
//  schaden       – Schaden pro Sekunde je Stufe (Pippa: 0, sie macht Klickschaden)
//  klick: true   – nur bei Pippa: sie ist die Klick-Heldin
//  bild          – Hautfarbe, Haarfarbe, Kleidfarbe und Hut für die Zeichnung (grafik.js)
//  ups           – Verbesserungen (die runden Knöpfe): [ab Stufe, Art, Wert]
//      Arten: held     = nur dieser Held macht × Wert Schaden
//             alle     = alle Helden × Wert
//             klick    = Klickschaden × Wert
//             klickDps = jeder Klick macht zusätzlich diesen Anteil vom Schaden pro Sekunde
//             krit     = + Chance auf kritischen Klick
//             gold     = Gold × Wert
const HELDEN = [
  { id: "pippa", de: "Pippa Plätzchen", en: "Pippa Crumble", rolleDe: "Bäckerin mit Kraftfaust", rolleEn: "Baker with a mighty fist",
    kosten: 10, schaden: 0, klick: true, bild: { haut: "#ffd9b8", haar: "#e0703a", farbe: "#ffb3c7", hut: "koch" },
    ups: [[10, "klick", 1.25], [25, "krit", 0.03], [50, "klickDps", 0.01], [100, "klick", 1.5], [150, "klickDps", 0.01]] },
  { id: "rostbart", de: "Opa Rostbart", en: "Grandpa Rustbeard", rolleDe: "Ritter im Ruhestand", rolleEn: "Retired knight",
    kosten: 50, schaden: 1, bild: { haut: "#f6c9a4", haar: "#d8d8e0", farbe: "#9fc7ff", hut: "helm" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "alle", 1.03], [100, "held", 1.5]] },
  { id: "mimi", de: "Mimi Mauzauber", en: "Mimi Meowgic", rolleDe: "Zauberkatze", rolleEn: "Wizard cat",
    kosten: 150, schaden: 2.5, bild: { haut: "#ffcf8a", haar: "#ff9f43", farbe: "#c9a7ff", hut: "katze" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "krit", 0.02], [100, "held", 1.5]] },
  { id: "bruno", de: "Bruno Borkenbart", en: "Bruno Barkbeard", rolleDe: "Freundlicher Waldtroll", rolleEn: "Friendly forest troll",
    kosten: 500, schaden: 5, bild: { haut: "#a8d68f", haar: "#6b4b2a", farbe: "#8fd18a", hut: "blatt" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "gold", 1.1], [100, "held", 1.5]] },
  { id: "kiki", de: "Käpt'n Kiki", en: "Captain Kiki", rolleDe: "Piraten-Papagei", rolleEn: "Pirate parrot",
    kosten: 1500, schaden: 12, bild: { haut: "#7fd6c2", haar: "#ff5d5d", farbe: "#ffd35c", hut: "pirat" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "alle", 1.03], [100, "held", 1.5]] },
  { id: "lotte", de: "Lotte Laterne", en: "Lottie Lantern", rolleDe: "Glühwürmchen-Fee", rolleEn: "Firefly fairy",
    kosten: 5000, schaden: 30, bild: { haut: "#ffe7c2", haar: "#ffd84d", farbe: "#fff3a0", hut: "fluegel" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "klickDps", 0.01], [100, "held", 1.5]] },
  { id: "schnecke", de: "Sir Schleimsalot", en: "Sir Slimealot", rolleDe: "Edle Rennschnecke", rolleEn: "Noble racing snail",
    kosten: 15000, schaden: 60, bild: { haut: "#c8e88a", haar: "#b07a4a", farbe: "#f0c08a", hut: "haus" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "alle", 1.03], [100, "held", 1.5]] },
  { id: "hilde", de: "Hagelhilde", en: "Hailey Hailstorm", rolleDe: "Wetterhexe", rolleEn: "Weather witch",
    kosten: 50000, schaden: 150, bild: { haut: "#e9d8ff", haar: "#5a6bd8", farbe: "#a9c4ff", hut: "hexe" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "gold", 1.1], [100, "held", 1.5]] },
  { id: "pilz", de: "Professor Pilzhut", en: "Professor Toadcap", rolleDe: "Zerstreuter Gelehrter", rolleEn: "Absent-minded scholar",
    kosten: 150000, schaden: 300, bild: { haut: "#ffe0c4", haar: "#ffffff", farbe: "#ff8a8a", hut: "pilz" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "alle", 1.03], [100, "held", 1.5]] },
  { id: "ziege", de: "Donna Donnerziege", en: "Thunder Nanny", rolleDe: "Bergziege mit Blitz", rolleEn: "Mountain goat with lightning",
    kosten: 500000, schaden: 800, bild: { haut: "#f2efe6", haar: "#bfb7a3", farbe: "#ffe27a", hut: "hoerner" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "krit", 0.02], [100, "held", 1.5]] },
  { id: "pudding", de: "Prinz Pudding", en: "Prince Pudding", rolleDe: "Wackelnder Thronfolger", rolleEn: "Wobbly heir to the throne",
    kosten: 2000000, schaden: 2000, bild: { haut: "#ffd6a8", haar: "#8a4b2a", farbe: "#ffb06b", hut: "krone" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "alle", 1.03], [100, "held", 1.5]] },
  { id: "wolken", de: "Die Wolkenwichtel", en: "The Cloud Sprites", rolleDe: "Drei flauschige Brüder", rolleEn: "Three fluffy brothers",
    kosten: 6000000, schaden: 4000, bild: { haut: "#ffffff", haar: "#bfe3ff", farbe: "#d6ecff", hut: "wolke" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "gold", 1.1], [100, "held", 1.5]] },
  { id: "komet", de: "Kapitänin Kometa", en: "Captain Comet", rolleDe: "Sternenfahrerin", rolleEn: "Star sailor",
    kosten: 20000000, schaden: 10000, bild: { haut: "#f1c4a0", haar: "#2f2f5a", farbe: "#8f9bff", hut: "raum" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "alle", 1.03], [100, "held", 1.5]] },
  { id: "sela", de: "Sternkönigin Sela", en: "Star Queen Sela", rolleDe: "Hüterin des Mondgartens", rolleEn: "Keeper of the Moon Garden",
    kosten: 60000000, schaden: 20000, bild: { haut: "#dcd0ff", haar: "#f5f0ff", farbe: "#b49cff", hut: "diadem" },
    ups: [[10, "held", 1.25], [25, "held", 1.25], [50, "alle", 1.05], [100, "held", 1.5]] },
];

// ----- Landschaften -----
//  Alle 10 Gebiete kommt man in eine neue Landschaft (Gebiet 1–10 = erste, 11–20 = zweite, ...).
//  himmel, huegel – je zwei Farben für den Hintergrund
//  deko           – was im Hintergrund wächst (blume, pilz, ...; gezeichnet in grafik.js)
//  monster        – die normalen Monster: [deutscher Name, englischer Name]
//  wache          – der Wächter (jedes 5. Gebiet), boss – der Oberwächter (jedes 10. Gebiet)
//  farben         – Farben, aus denen die Monster dieser Landschaft gemalt werden
const LANDSCHAFTEN = [
  { de: "Butterblumenwiese", en: "Buttercup Meadow", himmel: ["#bfe9ff", "#fff6d8"], huegel: ["#9be37a", "#6fcf5b"], deko: "blume",
    monster: [["Wabbelbert", "Wobblebert"], ["Kleckskäfer", "Splotch Beetle"], ["Pusteblob", "Puffblob"], ["Hüpfrübe", "Hopturnip"], ["Grasgrummel", "Grassgrumble"], ["Kicherkiesel", "Giggle Pebble"]],
    wache: ["Hummelhauptmann", "Captain Bumblebuzz"], boss: ["Königin Pollenpuste", "Queen Pollenpuff"], farben: ["#ffd84d", "#ff9fce", "#8fe0ff", "#b6f27a"] },
  { de: "Pilzwald", en: "Mushroom Woods", himmel: ["#a9dcc0", "#e9f7d8"], huegel: ["#6cbf6a", "#3f9a55"], deko: "pilz",
    monster: [["Sporenschnuff", "Sporesniff"], ["Moosmops", "Mossmop"], ["Rindenrüpel", "Barkbully"], ["Tupfentroll", "Dotty Troll"], ["Wurzelwusel", "Rootscurry"], ["Schimmelschorsch", "Moldy Morty"]],
    wache: ["Wachtmeister Morchel", "Sergeant Morel"], boss: ["Der Große Fliegenpilz", "The Great Toadstool"], farben: ["#ff6b6b", "#c79a6b", "#9fd36b", "#e0b3ff"] },
  { de: "Zuckerwattehügel", en: "Candyfloss Hills", himmel: ["#ffd6ec", "#fff0f7"], huegel: ["#ffb3d9", "#ff8cc6"], deko: "lolli",
    monster: [["Bonbonbeißer", "Bonbon Biter"], ["Lakritzlurch", "Licorice Newt"], ["Gummibrumm", "Gummyhum"], ["Kaugummikoloss", "Bubblegum Brute"], ["Zuckerzottel", "Sugar Shag"], ["Brausebold", "Fizzbold"]],
    wache: ["Hauptmann Karamell", "Captain Caramel"], boss: ["Baron Bittersüß", "Baron Bittersweet"], farben: ["#ff7eb6", "#7ed6ff", "#fff07e", "#b47eff"] },
  { de: "Kristallhöhle", en: "Crystal Cave", himmel: ["#5b4f8f", "#8f7fd1"], huegel: ["#6f63a8", "#4c4285"], deko: "kristall",
    monster: [["Glitzergnatz", "Glitter Gnat"], ["Steinschmatz", "Rockmuncher"], ["Funkelfledder", "Sparkle Bat"], ["Quarzquark", "Quartz Quark"], ["Höhlenhumpel", "Cave Hobbler"], ["Geodengrinser", "Geode Grinner"]],
    wache: ["Glimmerwache", "Glimmer Guard"], boss: ["Amethyst-Golem", "Amethyst Golem"], farben: ["#8fe8ff", "#d28fff", "#7fffc4", "#ffb3f0"] },
  { de: "Muschelstrand", en: "Seashell Shore", himmel: ["#8fd8ff", "#e8fbff"], huegel: ["#ffe3a3", "#f5cd7a"], deko: "muschel",
    monster: [["Krabbelkrabbe", "Crabby Crab"], ["Quallenquabbel", "Jelly Wobble"], ["Sandschluffi", "Sandsloucher"], ["Seesternsepp", "Starfish Steve"], ["Muschelmotz", "Shellgrouch"], ["Tangtatzer", "Kelp Clapper"]],
    wache: ["Leutnant Langschere", "Lieutenant Longclaw"], boss: ["Admiral Achtarm", "Admiral Eightarms"], farben: ["#ff8f6b", "#6bd6ff", "#ffd56b", "#ff9fd6"] },
  { de: "Nebelmoor", en: "Misty Moor", himmel: ["#a8b8c8", "#e0e8ee"], huegel: ["#7f9a86", "#5d7a69"], deko: "schilf",
    monster: [["Moorgluckser", "Bog Gurgler"], ["Nebelnörgel", "Fog Grumbler"], ["Irrlichtle", "Will-o'-Wisplet"], ["Froschfratz", "Frog Fiend"], ["Schlammschlurf", "Mudshuffle"], ["Unkenunhold", "Toad Rascal"]],
    wache: ["Unkenwächter Ulf", "Ulf the Toad Warden"], boss: ["Die Moormuhme", "The Bog Granny"], farben: ["#9fd6a8", "#c8b3ff", "#d6e88f", "#8fc8d6"] },
  { de: "Wolkenburg", en: "Cloud Castle", himmel: ["#9fd0ff", "#ffffff"], huegel: ["#ffffff", "#e6f2ff"], deko: "turm",
    monster: [["Flauschflatter", "Fluff Flapper"], ["Windwuschel", "Wind Fuzz"], ["Regenrumpel", "Rain Rumble"], ["Blitzbacke", "Zap Cheek"], ["Dunstdrache", "Haze Drake"], ["Böenbengel", "Gust Brat"]],
    wache: ["Sturmritter Sausewind", "Sir Whooshwind"], boss: ["Graf Gewitter", "Count Thunderclap"], farben: ["#b3d9ff", "#fff3a0", "#ffc4e0", "#c4fff0"] },
  { de: "Vulkantal", en: "Volcano Valley", himmel: ["#ff9f6b", "#ffe0b3"], huegel: ["#a85a4a", "#7a3f38"], deko: "lava",
    monster: [["Glutgnom", "Ember Gnome"], ["Ascheasi", "Ash Imp"], ["Lavalümmel", "Lava Lout"], ["Funkenfauch", "Spark Hisser"], ["Magmamampf", "Magma Muncher"], ["Rußraupe", "Soot Caterpillar"]],
    wache: ["Feuerwache Fritz", "Fireguard Fritz"], boss: ["Herzog Heißhunger", "Duke Hotstomach"], farben: ["#ff6b3d", "#ffb43d", "#ff3d7e", "#d68f6b"] },
  { de: "Frostgipfel", en: "Frost Peak", himmel: ["#bfe6ff", "#f5fcff"], huegel: ["#f2fbff", "#cfe8f5"], deko: "tanne",
    monster: [["Bibberbär", "Shiver Bear"], ["Eiszapfenzwerg", "Icicle Dwarf"], ["Schneeschnupf", "Snow Sniffle"], ["Frostfloh", "Frost Flea"], ["Hagelhamster", "Hail Hamster"], ["Firnfauch", "Firn Hisser"]],
    wache: ["Schneemann-Garde", "Snowman Sentry"], boss: ["Yeti Yolanda", "Yolanda the Yeti"], farben: ["#bfefff", "#ffffff", "#d0c4ff", "#a8e0ff"] },
  { de: "Mondgarten", en: "Moon Garden", himmel: ["#2b2f6b", "#6b5fbf"], huegel: ["#4a4f9a", "#343878"], deko: "stern",
    monster: [["Traumtrampel", "Dream Stomper"], ["Sternschnuppi", "Shooting Scamp"], ["Mondmotte", "Moon Moth"], ["Schlummerschreck", "Slumber Scare"], ["Kometenkauz", "Comet Owlet"], ["Nachtnudel", "Night Noodle"]],
    wache: ["Sternenwacht Stella", "Stella the Star Sentry"], boss: ["Der Mitternachtsmampfer", "The Midnight Muncher"], farben: ["#fff3a0", "#b3a8ff", "#8fe8ff", "#ffb3e6"] },
  { de: "Honigwabenhain", en: "Honeycomb Grove", himmel: ["#ffe9a8", "#fff8e0"], huegel: ["#f2c94c", "#e0a82e"], deko: "wabe",
    monster: [["Summsel", "Buzzle"], ["Honigtropf", "Honeydrip"], ["Wachsklecks", "Waxblot"], ["Nektarnascher", "Nectar Nibbler"], ["Pollenpummel", "Pollen Puff"], ["Stachelstups", "Stinger Bump"]],
    wache: ["Drohnenkommandant Dröhn", "Commander Drone"], boss: ["Bienenkönigin Bombina", "Queen Bombina"], farben: ["#ffd23d", "#ffb347", "#fff3a0", "#c9e86b"] },
  { de: "Spielzeugland", en: "Toyland", himmel: ["#c9e7ff", "#fff4fa"], huegel: ["#8fd0ff", "#5fb4f0"], deko: "klotz",
    monster: [["Kreiselkobold", "Spinning Sprite"], ["Aufziehmaus", "Wind-up Mouse"], ["Klötzchenkrach", "Block Basher"], ["Murmelmops", "Marble Pug"], ["Bauklotzbert", "Brick Bert"], ["Teddytrotz", "Grumpy Teddy"]],
    wache: ["Zinnsoldat Zacharias", "Tin Soldier Zack"], boss: ["König Kunterbunt", "King Topsy-Turvy"], farben: ["#ff6b6b", "#5aa9ff", "#ffd23d", "#6fd16a"] },
  { de: "Korallenriff", en: "Coral Reef", himmel: ["#3fb6d8", "#9fe6f0"], huegel: ["#f5d58f", "#e0b86a"], deko: "koralle",
    monster: [["Blubberblase", "Bubble Blub"], ["Seepferdsepp", "Seahorse Sid"], ["Kugelfischkurt", "Puffer Pete"], ["Korallenkasper", "Coral Clown"], ["Algenalbert", "Algae Al"], ["Tintentupf", "Inky Dot"]],
    wache: ["Hummerhüter Henrik", "Lobster Guard Hank"], boss: ["Meereskönig Muschelmut", "King Shellbold"], farben: ["#ff8fa3", "#ffb36b", "#8fe8d8", "#c79bff"] },
  { de: "Herbstwald", en: "Autumn Woods", himmel: ["#ffd9a8", "#fff1dc"], huegel: ["#d98a3d", "#b8682a"], deko: "laub",
    monster: [["Eichelbold", "Acorn Bold"], ["Laubraschler", "Leaf Rustler"], ["Kastanienkauz", "Chestnut Owlet"], ["Igelgrummel", "Hedgehog Grump"], ["Kürbisknirps", "Pumpkin Pip"], ["Zapfenzwerg", "Cone Gnome"]],
    wache: ["Förster Fuchsbart", "Ranger Foxbeard"], boss: ["Der Alte Eichenkönig", "The Old Oak King"], farben: ["#ff9a3d", "#e0603d", "#ffd23d", "#c99a5f"] },
  { de: "Regenbogenland", en: "Rainbow Land", himmel: ["#d8c8ff", "#fff0fb"], huegel: ["#a8f0c8", "#7fdcae"], deko: "regenbogen",
    monster: [["Farbklecks", "Color Splat"], ["Prismapuschel", "Prism Fluff"], ["Einhörnchen", "Unisquirrel"], ["Glitzerglucke", "Glitter Hen"], ["Wattewolf", "Cotton Wolf"], ["Schillerschnecke", "Shimmer Snail"]],
    wache: ["Wolkenwächterin Weiß", "Warden Cloudwhite"], boss: ["Nimmerbunt", "Nevercolor"], finale: true, farben: ["#ff9fcf", "#9fd6ff", "#fff3a0", "#b6f2a8"] },
];

// ----- Fähigkeiten (die 5 runden Knöpfe unter dem Monster) -----
//  held, stufe  – wird frei, wenn dieser Held (Nummer in HELDEN) diese Stufe erreicht
//  dauer        – wie lange sie wirkt (Sekunden), abklingen – wie lange bis zum nächsten Mal (Sekunden)
const FAEHIGKEITEN = [
  { id: "hagel", held: 0, stufe: 10, dauer: 30, abklingen: 600, symbol: "faust",
    de: "Funkelhagel", en: "Spark Barrage", textDe: "30 s lang 10 Klicks pro Sekunde von selbst", textEn: "10 automatic clicks per second for 30 s" },
  { id: "mut", held: 1, stufe: 25, dauer: 30, abklingen: 600, symbol: "schild",
    de: "Heldenmut", en: "Valor", textDe: "30 s lang doppelter Heldenschaden", textEn: "Double hero damage for 30 s" },
  { id: "glueck", held: 2, stufe: 25, dauer: 30, abklingen: 1200, symbol: "klee",
    de: "Glückspfote", en: "Lucky Paw", textDe: "30 s lang +50 % Krit-Chance", textEn: "+50 % critical chance for 30 s" },
  { id: "gold", held: 3, stufe: 25, dauer: 30, abklingen: 1800, symbol: "geldsack",
    de: "Goldregen", en: "Gold Shower", textDe: "30 s lang doppeltes Gold", textEn: "Double gold for 30 s" },
  { id: "stern", held: 5, stufe: 25, dauer: 0, abklingen: 1800, symbol: "sternschnuppe",
    de: "Sternenschlag", en: "Star Strike", textDe: "Ein Schlag mit 60 s Heldenschaden", textEn: "One strike dealing 60 s of hero damage" },
];


// ----- Sternenbaum -----
//  Hier gibt man Sternblüten aus; alles bleibt bei der Sternenreise erhalten (Fenster: baum.js).
//  art       – was verbessert wird (alle, held, klick, gold, kosten, krit, schatz, ...)
//  rechnung  – "mal": Wert^Stufe (z. B. 1,2 × 1,2 × ...), "plus": Wert × Stufe
//  max       – höchste Stufe
//  basis, wachstum – Preis: basis × wachstum^Stufe Sternblüten
//  vor       – dieser Knoten muss vorher mindestens Stufe 1 haben
//  x, y      – Platz im Baum-Bild (0–100 Prozent)
//  ast       – zu welchem Ast er gehört (bestimmt die Farbe)
//  textDe/textEn – Beschreibung, w = der ausgerechnete Wert
const STERNENBAUM = [
  { id: "herz", art: "alle", rechnung: "plus", wert: 0.5, max: 10, basis: 1, wachstum: 1.6, x: 50, y: 88, icon: "bluete", ast: "herz",
    de: "Sternenherz", en: "Star Heart", textDe: w => `+${w} % Schaden für alle`, textEn: w => E`+${w}% damage for everyone` },
  { id: "held", art: "held", rechnung: "mal", wert: 1.2, max: 12, basis: 2, wachstum: 1.35, x: 26, y: 66, icon: "schwert", ast: "kraft", vor: "herz",
    de: "Heldenkraft", en: "Hero Power", textDe: w => `Heldenschaden × ${w}`, textEn: w => E`Hero damage × ${w}` },
  { id: "klick", art: "klick", rechnung: "mal", wert: 1.4, max: 10, basis: 2, wachstum: 1.4, x: 11, y: 42, icon: "faust", ast: "kraft", vor: "held",
    de: "Zauberfinger", en: "Magic Fingers", textDe: w => `Klickschaden × ${w}`, textEn: w => E`Click damage × ${w}` },
  { id: "riesen", art: "alle", rechnung: "mal", wert: 2, max: 3, basis: 40, wachstum: 2.2, x: 33, y: 38, icon: "krone", ast: "kraft", vor: "held",
    de: "Riesenkraft", en: "Giant Strength", textDe: w => `Aller Schaden × ${w}`, textEn: w => E`All damage × ${w}` },
  { id: "krit", art: "krit", rechnung: "plus", wert: 0.03, max: 8, basis: 3, wachstum: 1.5, x: 13, y: 16, icon: "krit", ast: "kraft", vor: "klick",
    de: "Glückstreffer", en: "Lucky Hits", textDe: w => `+${w} % Chance auf kritische Klicks`, textEn: w => E`+${w}% critical click chance` },
  { id: "sanduhr", art: "bossZeit", rechnung: "plus", wert: 3, max: 10, basis: 1, wachstum: 1.5, x: 50, y: 60, icon: "uhr", ast: "zauber", vor: "herz",
    de: "Sanduhr", en: "Hourglass", textDe: w => `+${w} s Zeit gegen Wächter`, textEn: w => E`+${w} s against guardians` },
  { id: "zauberuhr", art: "abklingen", rechnung: "plus", wert: -0.08, max: 8, basis: 3, wachstum: 1.5, x: 50, y: 36, icon: "funkel", ast: "zauber", vor: "sanduhr",
    de: "Flinke Zauber", en: "Quick Spells", textDe: w => `Fähigkeiten laden ${w} % schneller`, textEn: w => E`Skills recharge ${w}% faster` },
  { id: "langzauber", art: "dauer", rechnung: "plus", wert: 5, max: 6, basis: 3, wachstum: 1.6, x: 50, y: 12, icon: "sternschnuppe", ast: "zauber", vor: "zauberuhr",
    de: "Lange Zauber", en: "Long Spells", textDe: w => `Fähigkeiten wirken ${w} s länger`, textEn: w => E`Skills last ${w} s longer` },
  { id: "goldsegen", art: "gold", rechnung: "mal", wert: 1.15, max: 12, basis: 2, wachstum: 1.35, x: 74, y: 66, icon: "muenze", ast: "gold", vor: "herz",
    de: "Goldsegen", en: "Gold Blessing", textDe: w => `Gold × ${w}`, textEn: w => E`Gold × ${w}` },
  { id: "rabatt", art: "kosten", rechnung: "mal", wert: 0.95, max: 6, basis: 3, wachstum: 1.6, x: 67, y: 40, icon: "geldsack", ast: "gold", vor: "goldsegen",
    de: "Schnäppchen", en: "Bargain", textDe: w => `Helden ${w} % billiger`, textEn: w => E`Heroes ${w}% cheaper` },
  { id: "wichtel", art: "schatz", rechnung: "plus", wert: 0.005, max: 6, basis: 3, wachstum: 1.6, x: 88, y: 42, icon: "klee", ast: "gold", vor: "goldsegen",
    de: "Wichtelduft", en: "Sprite Scent", textDe: w => `+${w} % Chance auf Schatzwichtel`, textEn: w => E`+${w}% treasure sprite chance` },
  { id: "ernte", art: "ernte", rechnung: "plus", wert: 0.1, max: 5, basis: 8, wachstum: 1.6, x: 86, y: 16, icon: "reise", ast: "gold", vor: "wichtel",
    de: "Blütenernte", en: "Bloom Harvest", textDe: w => `+${w} % Sternblüten bei der Sternenreise`, textEn: w => E`+${w}% Starblooms per star journey` },
  { id: "stiefel", art: "monster", rechnung: "plus", wert: 1, max: 7, basis: 10, wachstum: 1.9, x: 68, y: 14, icon: "flagge", ast: "gold", vor: "rabatt",
    de: "Siebenmeilenstiefel", en: "Seven-League Boots", textDe: w => `${w} Monster weniger pro Gebiet`, textEn: w => E`${w} fewer monsters per zone` },
];

// ----- Wichtelwerkstatt (Automatik-Baum, Fenster: werkstatt.js) -----
//  Hier gibt man Zahnräder aus. Zahnräder verdient man mit eigenen Klicks (S.stat.klicks):
//  Zahnrad Nr. n gibt es ab WERKSTATT_KLICKS × n^1,5 Klicks (17, 48, 88, … 80 Stück bei ~12.000 Klicks).
//  Klicks von Wichteln und Fähigkeiten zählen nicht. Jeder Knoten ist ein Wichtel, der etwas von selbst macht.
//  Alles bleibt bei der Sternenreise erhalten.
//  kosten  – Preis jeder Stufe (Liste, Länge = höchste Stufe)
//  werte   – was jede Stufe bewirkt (für den Text), optional
//  vor     – dieser Knoten muss vorher mindestens Stufe 1 haben
//  x, y    – Platz im Bild (0–100 Prozent), ast – Farbe
const WERKSTATT = [
  { id: "klick", kosten: [1, 2, 3, 4, 5], x: 50, y: 86, icon: "faust", ast: "kampf",
    de: "Klopfwichtel", en: "Tap Sprite",
    textDe: n => `Tippt ${n}-mal pro Sekunde von selbst aufs Monster`, textEn: n => n === 1 ? tr("Taps the monster once per second by itself") : E`Taps the monster ${n} times per second by itself` },
  { id: "zauber", kosten: [2, 3, 4, 5, 6], vor: "klick", x: 24, y: 62, icon: "sternschnuppe", ast: "kampf",
    de: "Zauberwichtel", en: "Spell Sprite",
    textDe: n => `Benutzt von selbst: ${FAEHIGKEITEN.slice(0, n).map(f => N(f)).join(", ")}`, textEn: n => E`Uses by itself: ${FAEHIGKEITEN.slice(0, n).map(f => N(f)).join(", ")}` },
  { id: "weg", kosten: [2, 3, 4], werte: [60, 30, 15], vor: "zauber", x: 12, y: 34, icon: "flagge", ast: "kampf",
    de: "Wegweiser-Wichtel", en: "Pathfinder Sprite",
    textDe: s => `Nach einer Niederlage gegen einen Wächter geht es nach ${s} s von selbst wieder vorwärts`, textEn: s => E`After losing to a guardian, moves forward again by itself after ${s} s` },
  { id: "held", kosten: [2, 3, 5], werte: [3, 1.5, 0.5], vor: "klick", x: 50, y: 60, icon: "gruppe", ast: "kauf",
    de: "Kaufwichtel", en: "Shopping Sprite",
    textDe: s => `Kauft alle ${zahl(s)} s die besten Heldenstufen`, textEn: s => E`Buys the best hero levels every ${zahl(s)} s` },
  { id: "ups", kosten: [4], vor: "held", x: 50, y: 35, icon: "funkel", ast: "kauf",
    de: "Bastelwichtel", en: "Tinker Sprite",
    textDe: () => "Kauft Verbesserungen von selbst, sobald das Gold reicht", textEn: () => "Buys upgrades by itself as soon as there is enough gold" },
  { id: "reise", kosten: [8], vor: "ups", x: 50, y: 11, icon: "reise", ast: "kauf",
    de: "Reisewichtel", en: "Travel Sprite",
    textDe: () => "Startet die Sternenreise von selbst, wenn es 3 Minuten nicht weitergeht", textEn: () => "Starts the Star Journey by itself when you are stuck for 3 minutes" },
  { id: "regen", kosten: [4], vor: "klick", x: 76, y: 62, icon: "bluete", ast: "helfer",
    de: "Fängerwichtel", en: "Catcher Sprite",
    textDe: () => "Fängt den Blütenregen für dich", textEn: () => "Catches the bloom shower for you" },
  { id: "auftrag", kosten: [4], vor: "regen", x: 88, y: 34, icon: "auftrag", ast: "helfer",
    de: "Botenwichtel", en: "Messenger Sprite",
    textDe: () => "Holt geschaffte Aufträge von selbst ab", textEn: () => "Collects finished tasks by itself" },
  { id: "baum", kosten: [6], vor: "auftrag", x: 76, y: 11, icon: "baum", ast: "helfer",
    de: "Gärtnerwichtel", en: "Gardener Sprite",
    textDe: () => "Lernt im Sternenbaum von selbst die günstigste Stufe", textEn: () => "Learns the cheapest level in the Star Tree by itself" },
];

// Für Node (Simulation): diese Listen bereitstellen
if (typeof module === "object") module.exports = { HELDEN, LANDSCHAFTEN, FAEHIGKEITEN, STERNENBAUM, WERKSTATT };
