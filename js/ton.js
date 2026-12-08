"use strict";
// Kleine Klänge mit WebAudio (keine Dateien)
const ton = (() => {
  let ctx = null;
  function spiel(frequenz, dauer, art = "sine", laut = 0.08, bis) {
    if (!S.ton) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = art; o.frequency.setValueAtTime(frequenz, t);
      if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
      g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dauer);
    } catch (e) { /* ohne Ton weiter */ }
  }
  return {
    klick: () => spiel(260 + Math.random() * 60, 0.07, "triangle", 0.05, 140),
    krit: () => spiel(520, 0.15, "square", 0.04, 980),
    muenze: () => spiel(1320, 0.09, "sine", 0.04, 1760),
    kauf: () => { spiel(660, 0.08, "triangle", 0.05); setTimeout(() => spiel(990, 0.1, "triangle", 0.05), 60); },
    besiegt: () => spiel(400, 0.25, "sine", 0.06, 90),
    faehig: () => { spiel(500, 0.2, "sawtooth", 0.03, 1200); },
    frei: () => [523, 659, 784].forEach((f, i) => setTimeout(() => spiel(f, 0.14, "triangle", 0.05), i * 90)),
  };
})();
