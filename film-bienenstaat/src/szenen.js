/* PROJEKTSPEZIFISCH: Szenen dieses Films.
   Dieses Demo (3 Szenen, 65 s) zeigt jede Technik einmal. Für ein neues Thema ersetzen – Aufbau beibehalten:
     INTRO        – Szene 1 im Klassenzimmer (Titel, Tafelzeichnung, Zoom in die erste Welt)
     Welt-Funktionen draw…(ctx, t) – je Szene oder für mehrere Szenen gemeinsam (durchgehende Kamerafahrt)
     SCHLUSS      – letzte Szene im Klassenzimmer
     WELTEN       – welche Funktion in welchem Zeitraum zeichnet
     UEBERGAENGE  – Papier-Übergänge an den Szenengrenzen (Bibliothek in buehne.js)
     ERZAEHLERIN  – Lehrerin am Bühnenrand zwischen Intro und Schluss
     STIMMUNG(t)  – 0..1: Farben werden matter (ernste Momente)
   Zeiten stehen in build/timeline.json (T.…) und werden auch für die Geräusche benutzt. */
'use strict';

// ================================================================== Szene 1: Intro
// Tafelzeichnung: Hügel und Sonne, danach klappen Papierstücke auf, Kamera zoomt ins Dorf.
const DORF = [1230, 600];                       // Zielpunkt auf der Tafel (Tafelkoordinaten)
const LINIE_HUEGEL = smooth([[830, 700], [980, 560], [1120, 620], [1240, 520], [1400, 610], [1630, 540]], 8);
const LINIE_SONNE = smooth(ellPts(1480, 360, 50, 50, 16).concat([[1530, 360]]), 3);

const INTRO = {
  geste: [[0.8, 3.2]],
  tafel(ctx, t) {
    let tip = null;
    // Papierlandschaft klappt auf (zuerst zeichnen, damit die Wachsmalstift-Linien obenauf bleiben)
    popup(ctx, 1230, 780, seg(t, T.aufklappen[0], T.aufklappen[0] + 0.6), () =>
      P(ctx, [[810, 790], ...LINIE_HUEGEL, [1650, 790]], C.green, { id: 60 }));
    pop(ctx, 1480, 360, seg(t, T.aufklappen[0] + 0.3, T.aufklappen[0] + 0.8), () => ell(ctx, 1480, 360, 46, 46, C.mustard, { id: 61 }));
    const p1 = seg(t, T.tafel1[0], T.tafel1[1]), p2 = seg(t, T.tafel2[0], T.tafel2[1]);
    if (p1 > 0) { const q = crayon(ctx, LINIE_HUEGEL, p1, C.crayonBlue, 7); if (p1 < 1) tip = q; }
    if (p2 > 0) { const q = crayon(ctx, LINIE_SONNE, p2, C.mustardD, 6); if (p2 < 1) tip = q; }
    pop(ctx, DORF[0], DORF[1], seg(t, T.aufklappen[1] - 0.5, T.aufklappen[1]), () => {
      ell(ctx, DORF[0], DORF[1], 14, 14, C.coral, { id: 62, shadow: 1.2 }); dot(ctx, DORF[0], DORF[1], 5, C.paper);
    });
    return tip;
  },
  zoom: { a: T.zoom[0], e: T.zoom[1], ziel: DORF, Z: 9 },
  weltEin: [T.zoom[1] - 1.2, T.zoom[1]],
  welt: (ctx, t, a) => { ctx.save(); ctx.globalAlpha *= a; drawDorf(ctx, t); ctx.restore(); },
};

// ================================================================== Szene 2: Welt „Dorf“
// Schichten mit Parallaxe, Häuser klappen auf, eine Figur geht, Scheinwerfer + Papierpfeil, selbstzeichnende Linie.
function dorfCam(t) { return kf([[T.zoom[1] - 1, [960, 560, 1.0]], [30, [1100, 560, 1.05]], [T.spot[0], [1300, 600, 1.35]], [45, [1250, 580, 1.2]]], t); }
function drawDorf(ctx, t) {
  const [cx, cy, z] = dorfCam(t);
  backdrop(ctx, C.sky, -300, -300, W + 600, H + 600, 70);
  const L = (d, fn) => { ctx.save(); camera(ctx, cx, cy, z, d); fn(); ctx.restore(); };
  L(0.2, () => {
    cloud(ctx, 500 + t * 4, 200, 1, 71);
    hill(ctx, [[-600, 700], [-200, 380], [300, 460], [800, 340], [1300, 450], [1800, 360], [2600, 700]], C.petrolL, 72);
  });
  L(0.6, () => hill(ctx, [[-600, 760], [0, 560], [700, 620], [1400, 540], [2400, 620], [2600, 760]], C.green, 73));
  L(1, () => {
    P(ctx, rectPts(-800, 740, 4000, 400), '#D7CC9E', { id: 74, shadow: 0.6 });
    const houses = [[200, 200, C.cream], [460, 240, C.coralL], [760, 210, C.mustardL], [1480, 230, C.paper], [1760, 200, '#CFE0D6']];
    houses.forEach(([x, w, col], i) => popup(ctx, x, 760, seg(t, T.haeuser + i * 0.25, T.haeuser + 0.5 + i * 0.25), () =>
      facade(ctx, x, 760, w, 190 + (i % 2) * 40, { color: col, id: 800 + i * 60, floors: 2, door: true })));
    popup(ctx, 1150, 760, seg(t, T.haeuser + 1.4, T.haeuser + 2.0), () => tree(ctx, 1150, 760, 1.2, 1100));
    // Figur geht von links herein (Stop-Motion-Schritte)
    const pw = seg(t, T.gehen[0], T.gehen[1]);
    const px = lerp(-100, 1300, eio(pw));
    person(ctx, px, 800, 1.0, Object.assign(crowdLook(3), { step: pw > 0 && pw < 1 ? t * 9 : 0, dress: false, hat: 'cap', armR: 0.1 }));
    // Scheinwerfer + Papierpfeil auf die Hauptperson
    const sp = seg(t, T.spot[0], T.spot[0] + 0.8) * (1 - seg(t, T.spot[1], T.spot[1] + 0.8));
    if (sp > 0) {
      spotlight(ctx, px, 700, 170, sp * 1.2);
      const py = 560 - Math.sin(t * 4) * 5;
      pop(ctx, px, py, sp, () => P(ctx, [[px - 18, py - 26], [px + 18, py - 26], [px, py + 4]], C.red, { id: 900, shadow: 1 }));
    }
    // selbstzeichnende Verbindungslinie (Zusammenhang wird sichtbar) – die Erzählerin zeigt automatisch mit
    const pl = seg(t, T.linie[0], T.linie[1]);
    if (pl > 0) {
      const tip = crayonArrow(ctx, smooth([[1340, 640], [1500, 520], [1580, 560]], 8), pl, C.crayonBlue, 7);
      if (pl < 1) G.tip = toScreen(ctx, tip[0], tip[1]);
    }
  });
}

// ================================================================== Szene 3: Schluss
const SCHLUSS = {
  tafel(ctx, t) {
    // Ergebnis an der Tafel: drei Papierkärtchen klappen auf, mit Linie verbunden
    const pts = [[950, 420], [1230, 600], [1510, 420]];
    pts.forEach(([x, y], i) => pop(ctx, x, y, seg(t, T.karten + i * 0.4, T.karten + 0.6 + i * 0.4), () =>
      P(ctx, rrectPts(x - 70, y - 50, 140, 100, 12), [C.coralL, C.mustardL, C.petrolL][i], { id: 950 + i })));
    const pl = seg(t, T.karten + 1.4, T.karten + 3.0);
    if (pl > 0) { const tip = crayon(ctx, smooth(pts, 8), pl, C.crayonBlue, 7); if (pl < 1) return tip; }
    return null;
  },
  tisch(ctx, t) { flipCalendar(ctx, 682, 662, t, T.kalender[0], T.kalender[1]); },
  blick: T.blick,
};

// ================================================================== Ablauf
const WELTEN = [
  { a: -1, e: 20, draw: drawIntro },
  { a: 20, e: 45, draw: drawDorf },
  { a: 45, e: 999, draw: drawSchluss },
];
const UEBERGAENGE = [
  // Szene 1 → 2 ist ein durchgehender Zoom im Intro (kein Übergang nötig); Szene 2 → 3: Seite blättert um
  { a: 43.6, e: 46.4, A: drawDorf, B: drawSchluss, fn: (c, A, B, p, t) => pageTurn(c, A, B, p, t) },
];
const ERZAEHLERIN = {
  von: 20.2, bis: 42.6,
  posen: [{ a: 24, e: 27, typ: 'geste' }],
  ernst: [[20, 0], [45, 0]],
};
function STIMMUNG(t) { return 0; }
