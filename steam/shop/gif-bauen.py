# Setzt die Einzelbilder aus gifs.mjs zu einem GIF zusammen (gemeinsame Farbpalette, Endlosschleife).
#   python -I gif-bauen.py <ordner mit 0000.png … und zeiten.json> <ziel.gif>
import json, os, sys
from PIL import Image

ordner, ziel = sys.argv[1], sys.argv[2]
dateien = sorted(f for f in os.listdir(ordner) if f.endswith(".png"))
zeiten = json.load(open(os.path.join(ordner, "zeiten.json")))
bilder = [Image.open(os.path.join(ordner, f)).convert("RGB") for f in dateien]
# Eine Palette für alle Bilder (aus einer Collage) – sonst flackern die Farben
w, h = bilder[0].size
probe = Image.new("RGB", (w, h * min(6, len(bilder))))
for i, b in enumerate(bilder[:: max(1, len(bilder) // 6)][:6]):
    probe.paste(b.resize((w, h)), (0, i * h))
palette = probe.quantize(colors=200, method=Image.Quantize.MEDIANCUT)
rahmen = [b.resize((w, h)).quantize(palette=palette, dither=Image.Dither.NONE) for b in bilder]
rahmen[0].save(ziel, save_all=True, append_images=rahmen[1:], duration=[max(40, int(z)) for z in zeiten[: len(rahmen)]], loop=0, optimize=True, disposal=1)
print(f"{len(rahmen)} Bilder, {os.path.getsize(ziel) // 1024} KB")
