/* PROJEKTSPEZIFISCH: Szenen von „Der Bienenstaat“ (3:00, 9 Szenen à 20 s).
     INTRO           – Szene 1 im Klassenzimmer (Tafel: Sechseck, viele Bienen, Ring, Fragezeichen; Zoom in die Wabe)
     drawWabe        – Welt „Wabe“ (S1 Ende, S2, S3): große Wabe mit Gewimmel, drei Schilder, Königin mit Hofstaat
     drawDraussen    – Welt „Draußen“ (S4, S6, S7, S8): Wiese mit Bienenkasten, Baum mit Wespennest, Moos-Mulde;
                       Jahreszeit per Zeit (Sommer → Spätsommer, Herbst → Winter → Frühling)
     drawTafelBiene  – Welt „Bildtafel“ (S5): große Arbeiterin von der Seite mit ihren Werkzeugen
     SCHLUSS         – Szene 9 im Klassenzimmer
   Bausteine für Bienen, Waben, Kasten, Zellschnitt und Piktogramme: bienen.js (aus „Ein Bienenvolk im Bienenstock“).
   Alle Zeiten stehen in build/timeline.json (T.…), erzeugt von build/timeline_erzeugen.py aus den Satzzeiten. */
'use strict';

// ================================================================== gemeinsame Hilfen
const fenst = (t, a, e, f = 0.5) => seg(t, a, a + f) * (1 - seg(t, e - f, e));       // sanft ein, sanft aus
const progr = (t, [a, e]) => seg(t, a, e);
const stufe = t => Math.floor(t * 12);                         // Stop-Motion-Takt
const flatter = t => (Math.floor(t * 12) % 2);
const BLUE = C.crayonBlue;
const bez = (a, m, b, q) => [(1 - q) * (1 - q) * a[0] + 2 * (1 - q) * q * m[0] + q * q * b[0], (1 - q) * (1 - q) * a[1] + 2 * (1 - q) * q * m[1] + q * q * b[1]];

// zusätzliche Piktogramme für die Merkmal-Schilder (ohne Schrift)
Object.assign(PIKTO, {
  nest(c, id) {                                   // gemeinsames Nest: Wabenstück aus Sechsecken
    const pos = [[0, 0], [-34, -20], [34, -20], [-34, 20], [34, 20], [0, -40], [0, 40]];
    pos.forEach(([x, y], k) => P(c, sechseck(x, y, 21), k === 0 ? C.mustard : mix(C.mustardL, C.cream, 0.4), { id: id + k, shadow: 0.4 }));
  },
  kroneEi(c, id) {                                // nur die Königin legt Eier: kleine Krone über einem Ei
    c.save(); c.translate(0, -26); c.scale(0.55, 0.55); PIKTO.krone(c, id); c.restore();
    P(c, ellPts(0, 26, 15, 26, 16), C.paper, { id: id + 8, shadow: 0.7 });
    strich(c, [[-6, 10], [-6, 40]], C.creamD, 2.4, 0.8);
  },
});

// ================================================================== Figuren: Hummel und Wespe (Seitenansicht, schauen nach rechts)
// Ursprung = Mitte der Brust. o: flip, rot, flap (0..1), schlaf (Flügel angelegt, Beine eingezogen), id, alpha
function hummelSeite(ctx, x, y, s, o = {}) {
  const id = o.id ?? 9500, flap = o.flap ?? 0.5, schlaf = o.schlaf ? 1 : 0;
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(o.flip ? -s : s, s);
  const wing = (L, ry, ang, a, k) => P(ctx, tf(ellPts(0, 0, L / 2, ry, 14), -Math.cos(ang) * L / 2, -22 - Math.sin(ang) * L / 2, 1, Math.atan2(-Math.sin(ang), -Math.cos(ang))), C.waterL, { id: id + k, shadow: 0, alpha: a });
  const ph = schlaf ? 0.12 : 0.4 + flap * 0.9;
  wing(76, 13, ph + 0.3, 0.45, 1);
  // Hinterleib: rund, schwarz mit gelbem Band und weißem Ende
  const ab = smooth([[-104, 4], [-96, -26], [-66, -40], [-30, -36], [-8, -16], [-6, 10], [-24, 34], [-62, 40], [-94, 28]], 5, true);
  P(ctx, ab, C.ink, { id: id + 3, shadow: 0.6 });
  ctx.save(); pathPts(ctx, ab); ctx.clip();
  ctx.fillStyle = C.mustardL; ctx.fillRect(-46, -50, 18, 100);
  ctx.fillStyle = C.paper; ctx.fillRect(-120, -50, 26, 100);
  ctx.restore();
  // Brust: schwarz mit gelbem Kragen, pelzig
  P(ctx, ellPts(4, -2, 32, 30, 16), C.ink, { id: id + 4, shadow: 0.5 });
  P(ctx, arcPts(16, -2, 30, 28, -2.2, -0.3, 10).concat([[16, -2]]), C.mustardL, { id: id + 5, shadow: 0, outline: false });
  for (let k = 0; k < 22; k++) { const a = k / 22 * TAU; dot(ctx, -44 + Math.cos(a) * 62, Math.sin(a) * 38, 3.2, k % 3 ? C.ink : C.greyD, 0.8); }
  // Beine
  if (!schlaf) {
    strich(ctx, [[16, 22], [32, 46], [44, 66]], C.ink, 5.5);
    strich(ctx, [[0, 26], [0, 52], [12, 76]], C.ink, 5.5);
    strich(ctx, [[-16, 26], [-36, 50], [-48, 76]], C.ink, 5.5);
  } else for (const dx of [16, 0, -16]) strich(ctx, [[dx, 22], [dx + 10, 34]], C.ink, 5);
  // Kopf
  P(ctx, ellPts(44, 4, 20, 19, 12), C.ink, { id: id + 6, shadow: 0.5 });
  P(ctx, ellPts(48, -2, 8, 11, 10), C.greyD, { id: id + 7, shadow: 0, outline: false });
  if (!schlaf) { strich(ctx, [[54, -12], [70, -32], [88, -38]], C.ink, 3.2); dot(ctx, 50, -6, 2.6, C.paper, 0.9); }
  wing(94, 15, ph, 0.55, 2);
  ctx.restore();
}
function wespeSeite(ctx, x, y, s, o = {}) {
  const id = o.id ?? 9560, flap = o.flap ?? 0.5, schlaf = o.schlaf ? 1 : 0;
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(o.flip ? -s : s, s);
  // Hinterleib: schlank, spitz, gelb mit schwarzen Bändern; schmale „Wespentaille“
  const ab = smooth([[-120, 6], [-104, -16], [-72, -26], [-40, -22], [-24, -8], [-22, 6], [-38, 20], [-72, 24], [-104, 18]], 5, true);
  P(ctx, ab, C.mustardL, { id: id + 1, shadow: 0.6 });
  ctx.save(); pathPts(ctx, ab); ctx.clip(); ctx.fillStyle = C.ink;
  for (const x0 of [-110, -88, -66, -44]) { ctx.beginPath(); ctx.moveTo(x0, -30); ctx.lineTo(x0 + 9, -30); ctx.lineTo(x0 + 5, 30); ctx.lineTo(x0 - 4, 30); ctx.fill(); }
  ctx.restore();
  strich(ctx, [[-24, 0], [-12, 0]], C.ink, 6);
  P(ctx, ellPts(0, -2, 20, 17, 14), C.ink, { id: id + 2, shadow: 0.5 });
  dot(ctx, 4, -12, 5, C.mustardL);
  if (!schlaf) {
    strich(ctx, [[8, 14], [22, 38], [32, 58]], C.ink, 4);
    strich(ctx, [[-4, 16], [-4, 42], [6, 64]], C.ink, 4);
    strich(ctx, [[-14, 14], [-30, 40], [-40, 62]], C.ink, 4);
  }
  P(ctx, ellPts(28, 2, 15, 15, 12), C.mustardL, { id: id + 3, shadow: 0.5 });
  P(ctx, ellPts(31, -3, 7, 10, 10), C.ink, { id: id + 4, shadow: 0, outline: false });
  if (!schlaf) strich(ctx, [[36, -10], [52, -28], [64, -30]], C.ink, 3);
  const L = schlaf ? 92 : 80, ang = schlaf ? 0.04 : 0.4 + flap * 0.9;
  P(ctx, tf(ellPts(0, 0, L / 2, 11, 14), -Math.cos(ang) * L / 2, -14 - Math.sin(ang) * L / 2, 1, Math.atan2(-Math.sin(ang), -Math.cos(ang))), C.waterL, { id: id + 5, shadow: 0, alpha: 0.55 });
  ctx.restore();
}

// ================================================================== Welt „Wabe“ (S1 Ende – S3)
const WAB = { x0: -220, y0: -140, w: 2450, h: 1380 };
const WCAM = [
  [18.4, [980, 560, 1.0]], [40.0, [980, 560, 1.0]], [T.zurKoenigin[1], [1430, 560, 1.45]], [61.2, [1430, 560, 1.45]],
];
const wabeCam = t => kf(WCAM, t, eio);
const KOE = [1560, 590];                                       // Königin in der Wabe
const GEWIMMEL = Array.from({ length: 92 }, (_, i) => ({ x: -150 + hash(i, 1, 21) * 2500, y: 40 + hash(i, 2, 21) * 1050, ph: hash(i, 3, 21) * TAU, v: 0.25 + hash(i, 4, 21) * 0.35, r: 14 + hash(i, 5, 21) * 26 }))
  .filter(b => Math.hypot(b.x - KOE[0], b.y - KOE[1]) > 190);
const HOFSTAAT = Array.from({ length: 9 }, (_, i) => i / 9 * TAU + 0.3);

function drawWabe(ctx, t) {
  const [cx, cy, z] = wabeCam(t);
  backdrop(ctx, mix(C.kraftD, C.woodD, 0.4), -300, -300, W + 600, H + 600, 1201);
  ctx.save(); camera(ctx, cx, cy, z, 1);
  P(ctx, rectPts(WAB.x0, WAB.y0, WAB.w, WAB.h), WACHS, { id: 1202, shadow: 0, outline: false, tex: false });
  zellen(ctx, WAB.x0, WAB.y0, WAB.w, WAB.h, { kind: 'brut', fid: 1203, deckel: 0.6 });
  // Gewimmel der Arbeiterinnen (krabbeln in kleinen Kreisen, Stop-Motion-Takt)
  const tt = stufe(t) / 12;
  for (const [i, b] of GEWIMMEL.entries()) {
    const a = b.ph + tt * b.v, x = b.x + Math.cos(a) * b.r, y = b.y + Math.sin(a) * b.r * 0.8;
    biene(ctx, x, y, 0.3, { rot: a + Math.PI / 2, id: 1300 + i * 20, lod: 2 });
  }
  // Hofstaat: Arbeiterinnen im Kreis, alle der Königin zugewandt
  HOFSTAAT.forEach((a, k) => {
    const r = 150 + Math.sin(tt * 2 + k) * 6, x = KOE[0] + Math.cos(a) * r, y = KOE[1] + Math.sin(a) * r * 0.85;
    biene(ctx, x, y, 0.36, { rot: a + Math.PI, id: 3300 + k * 20, lod: 1 });
  });
  // Königin: schreitet langsam
  const kx = KOE[0] + Math.sin(tt * 0.6) * 14, ky = KOE[1] + Math.cos(tt * 0.5) * 6;
  biene(ctx, kx, ky, 0.72, { typ: 'koe', rot: -0.25 + Math.sin(tt * 0.6) * 0.06, id: 3500 });
  // Duftlinien (S3, letzter Satz): wellige Linien laufen von der Königin zu den Bienen
  const du = fenst(t, T.duft[0], T.duft[1] + 1.2, 0.6);
  if (du > 0) {
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * TAU + 0.2, L = 120 + 520 * eio(seg(t, T.duft[0] + k * 0.12, T.duft[0] + 2.6 + k * 0.12));
      const pts = [];
      for (let m = 0; m <= 16; m++) { const d = 70 + L * m / 16, w = Math.sin(m * 1.3 + t * 3 + k) * 12; pts.push([kx + Math.cos(a) * d - Math.sin(a) * w, ky + Math.sin(a) * d * 0.85 + Math.cos(a) * w]); }
      crayon(ctx, pts, 1, mix(C.violet, C.coral, 0.45), 5, { id: 3600 + k, alpha: 0.75 * du });
    }
  }
  ctx.restore();
  // Szene 2: drei Schilder (Bildschirmraum, an Weltpunkten verankert)
  const cam = [cx, cy, z];
  const sAus = 1 - seg(t, 39.2, 40.2);
  if (t > T.schildNest[0] - 0.1 && sAus > 0) {
    ctx.save(); ctx.globalAlpha *= sAus;
    const q = k => eio(seg(t, T[k][0], T[k][0] + 0.7));
    schildW(ctx, cam, 560, 640, 0.95, 'nest', q('schildNest'), 3700, -40, -250);
    schildW(ctx, cam, KOE[0], KOE[1] - 40, 0.95, 'kroneEi', q('schildKoenigin'), 3730, -170, -260);
    schildW(ctx, cam, 1040, 700, 0.95, 'hammer', q('schildArbeit'), 3760, 0, -300);
    // blaue Linie verbindet die drei Schilder mit dem Volk
    const pl = progr(t, T.linien);
    if (pl > 0) {
      const A = camPt(cam, 520, 390), B = camPt(cam, 1040, 400), Cc = camPt(cam, KOE[0] - 170, KOE[1] - 300);
      const tip = crayon(ctx, smooth([A, [A[0] + 120, A[1] + 120], [B[0], B[1] + 130], [Cc[0] - 60, Cc[1] + 140], Cc], 6), pl, BLUE, 7, { id: 3790 });
      if (pl < 1) G.tip = tip;
    }
    ctx.restore();
  }
  // Szene 3: Scheinwerfer auf die Königin, Karte „Königinnenzelle“, Kalender „mehrere Jahre“
  const ks = fenst(t, T.koeniginSpot[0], T.koeniginSpot[1], 0.5);
  if (ks > 0) { const [sx, sy] = camPt(cam, kx, ky); zeige(ctx, sx, sy, 150, ks, 3800, 1, sy - 90); }
  const wz = fenst(t, T.weiselzelle[0], T.weiselzelle[1], 0.5);
  if (wz > 0) {
    const mx = 760, my = 360;
    pop(ctx, mx, my, wz, () => {
      P(ctx, rrectPts(mx - 300, my - 150, 600, 300, 22), C.kraft, { id: 3820, shadow: 1.4 });
      P(ctx, rrectPts(mx - 284, my - 134, 568, 268, 16), mix(C.cream, C.mustardL, 0.25), { id: 3821, shadow: 0, outline: false });
      // längliche Königinnenzelle (hängt), Larve liegt im weißen Futtersaft
      ctx.save(); ctx.translate(mx - 20, my + 6); ctx.scale(0.78, 0.78);
      zellSchnitt(ctx, 0, 0, 560, 170, { id: 3830, larve: 1, futter: 0.4 + 0.9 * progr(t, T.futter) });
      ctx.restore();
      const kr = seg(t, T.weiselzelle[0] + 0.4, T.weiselzelle[0] + 1.0);
      if (kr > 0) { ctx.save(); ctx.translate(mx + 228, my - 92); ctx.scale(0.5 * kr, 0.5 * kr); PIKTO.krone(ctx, 3860); ctx.restore(); }
    });
    const fq = fenst(t, T.futter[0], T.futter[1] + 0.6, 0.3);
    if (fq > 0) zeige(ctx, mx - 60, my + 70, 90, fq, 3870, 1, my + 10);
  }
  const jq = fenst(t, T.jahre[0] - 0.2, T.jahre[1] + 0.6, 0.4);
  if (jq > 0) pop(ctx, 1500, 200, jq, () => flipCalendar(ctx, 1445, 150, t, T.jahre[0] + 0.1, T.jahre[1], 4, 20));
}

// ================================================================== Welt „Draußen“ (S4, S6–S8)
const KX = 760, KYB = 845, KS = 0.4;                           // Bienenkasten in der Wiese
const kw = (px, py) => [KX + px * KS, KYB + py * KS];
const FL = kw(FLUGLOCH[0], FLUGLOCH[1]);                       // Flugloch in der Welt
const BAUM = [2470, 850], NEST_W = [2560, 470], MULDE = [2130, 930];
// Jahreszeit: 0 Sommer · 0.6 Spätsommer · 1 Herbst · 2 Winter · 3 Frühling
const JAHR = [[60, 0], [T.spaetsommer[0], 0], [T.spaetsommer[1], 0.6], [97.9, 0.6], [98.0, 0], [T.herbst[0], 0], [T.herbst[1], 1], [T.winter[1], 2],
  [T.fruehling[0], 2], [T.fruehling[1], 3]];
const jahres = t => kf(JAHR, t, sm);
const jcol = (sj, so, he, wi) => (sj <= 1 ? mix(so, he, sj) : sj <= 2 ? mix(he, wi, sj - 1) : mix(wi, so, sj - 2));
const LAND = [FL[0] + 150, FL[1] - 60];                        // Landepunkt der Arbeiterin (Zoom nach S5)
const DCAM = [
  [58.9, [960, 560, 1.0]], [61.2, [960, 560, 1.0]], [63.5, [1080, 520, 1.12]], [T.spaetsommer[0], [1080, 520, 1.12]],
  [T.spaetsommer[1] + 0.6, [FL[0] + 120, FL[1] - 90, 1.9]], [81.2, [FL[0] + 120, FL[1] - 90, 1.9]],
  [98.8, [1000, 560, 1.0]], [121.0, [1000, 560, 1.0]], [124.6, [KX + 260, 600, 1.15]], [140.0, [KX + 260, 600, 1.15]],
  [T.schwenk[1], [2300, 640, 1.22]], [161.5, [2300, 640, 1.22]],
];
const draussenCam = t => kf(DCAM, t, eio);
const BLUMEN = Array.from({ length: 70 }, (_, i) => {
  const y = 800 + hash(i, 2, 31) * 240;
  return { x: -300 + hash(i, 1, 31) * 3300, y, s: 0.3 + (y - 800) / 240 * 0.55, c: Math.floor(hash(i, 3, 31) * 5), k: i };
}).sort((a, b) => a.y - b.y);
const BCOL = [C.coral, C.violet, C.paper, C.mustardL, C.coralL];
function blumeKlein(ctx, b) {
  const col = BCOL[b.c], s = b.s, h = 60 * s + 14, sw = Math.sin(G.t * 1.5 + b.k) * 1.5;
  strich(ctx, [[b.x, b.y], [b.x + sw, b.y - h]], C.greenD, 3.4 * s + 1);
  for (let k = 0; k < 5; k++) { const w = k / 5 * TAU; dot(ctx, b.x + sw + Math.cos(w) * 9 * s, b.y - h + Math.sin(w) * 9 * s, 6.5 * s + 1, col); }
  dot(ctx, b.x + sw, b.y - h, 4.2 * s + 1, C.mustard);
}
function tanne(ctx, x, yb, s, id, schnee = 0) {
  P(ctx, rectPts(x - 7 * s, yb - 26 * s, 14 * s, 26 * s), C.woodD, { id, shadow: 0.3 });
  for (let k = 0; k < 3; k++) {
    const w = (86 - k * 22) * s, y0 = yb - (20 + k * 44) * s, y1 = y0 - 62 * s;
    P(ctx, [[x - w / 2, y0], [x, y1], [x + w / 2, y0]], C.petrolD, { id: id + 1 + k, shadow: 0.5 });
    if (schnee > 0) P(ctx, [[x - w * 0.3 * schnee, y1 + 26 * s * schnee], [x, y1], [x + w * 0.3 * schnee, y1 + 26 * s * schnee], [x + w * 0.1, y1 + 18 * s * schnee], [x - w * 0.1, y1 + 20 * s * schnee]], C.paper, { id: id + 5 + k, shadow: 0, outline: false });
  }
}
// Laubbaum mit Ast für das Wespennest; Krone folgt der Jahreszeit
function laubbaum(ctx, x, yb, s, id, sj) {
  P(ctx, [[x - 30 * s, yb], [x - 20 * s, yb - 300 * s], [x + 20 * s, yb - 300 * s], [x + 34 * s, yb]], C.woodD, { id, shadow: 0.7 });
  strich(ctx, [[x, yb - 250 * s], [x + 90 * s, yb - 380 * s]], C.woodD, 16 * s);
  strich(ctx, [[x - 4, yb - 290 * s], [x - 110 * s, yb - 400 * s]], C.woodD, 14 * s);
  const laub = sj <= 1 ? 1 - 0.3 * sj : sj <= 2 ? 0.7 * (1 - seg(sj, 1.05, 1.6)) : seg(sj, 2.3, 3) * 0.9;
  const kron = jcol(sj, C.green, mix(C.mustard, C.coral, 0.4), C.green);
  if (laub > 0.03) {
    ctx.save(); ctx.globalAlpha *= clamp(laub * 1.4);
    ell(ctx, x - 120 * s, yb - 430 * s, 120 * s, 90 * s, shade(kron, -0.08), { id: id + 1, shadow: 0.7 });
    ell(ctx, x + 110 * s, yb - 440 * s, 116 * s, 88 * s, kron, { id: id + 2, shadow: 0.7 });
    ell(ctx, x, yb - 500 * s, 130 * s, 96 * s, shade(kron, 0.08), { id: id + 3, shadow: 0.7 });
    ctx.restore();
  }
  if (sj > 1.3 && sj < 2.6) P(ctx, [[x - 140 * s, yb - 400 * s], [x - 60 * s, yb - 414 * s], [x + 20 * s, yb - 396 * s], [x + 100 * s, yb - 416 * s], [x + 80 * s, yb - 398 * s], [x - 80 * s, yb - 394 * s]], C.paper, { id: id + 9, shadow: 0.2, outline: false, alpha: seg(sj, 1.3, 1.8) * (1 - seg(sj, 2.1, 2.6)) });
}
// graues Papiernest der Wespen (am Ast); blass = verlassen, zerfall 0..1 = Stücke fallen ab
function wespennest(ctx, x, y, s, id, blass = 0, zerfall = 0) {
  strich(ctx, [[x, y - 92 * s], [x, y - 60 * s]], C.woodD, 8 * s);
  const col = mix(C.greyL, C.paper, 0.25 + blass * 0.4);
  P(ctx, ellPts(x, y, 78 * s, 92 * s, 22), col, { id, shadow: 0.9, alpha: 1 - 0.35 * blass });
  for (let k = 0; k < 6; k++) crayon(ctx, arcPts(x, y - 60 * s + k * 22 * s, 70 * s, 22 * s, 0.25, Math.PI - 0.25, 10), 1, C.greyD, 3, { id: id + 1 + k, alpha: 0.6 * (1 - 0.4 * blass) });
  P(ctx, ellPts(x, y + 70 * s, 14 * s, 9 * s, 10), C.greyD, { id: id + 8, shadow: 0, outline: false });
  if (zerfall > 0) for (let k = 0; k < 5; k++) {
    const q = clamp(zerfall * 1.6 - k * 0.15), py = y + 40 * s + q * (330 + k * 40) * s;
    if (q > 0 && q < 1) P(ctx, tf([[-14, -8], [12, -10], [16, 8], [-10, 12]], x + (k - 2) * 26 * s, py, s, q * 4 + k), col, { id: id + 10 + k, shadow: 0.3 });
  }
}
// kleine Bienen, die zwischen Flugloch und Blumen pendeln
function flugBiene(ctx, t, i, ziel, tempo = 0.11, alpha = 1) {
  const u = ((t * tempo + hash(i, 4, 9)) % 1), out = u < 0.5, v = out ? u * 2 : (u - 0.5) * 2;
  const a = out ? FL : ziel, b = out ? ziel : FL;
  const mid = [(a[0] + b[0]) / 2 + hs(i, 1, 9) * 70, Math.min(a[1], b[1]) - 130 - hash(i, 2, 9) * 130];
  const p = eio(v), [x, y0] = bez(a, mid, b, p), y = y0 + Math.sin(t * 5 + i) * 5;
  const dir = bez(a, mid, b, Math.min(1, p + 0.02))[0] > x ? -1 : 1;
  const fade = Math.min(seg(v, 0, 0.1), 1 - seg(v, 0.9, 1));
  bieneSeite(ctx, x, y, 0.2 + 0.1 * Math.sin(v * Math.PI), { flip: dir < 0, flap: flatter(t + i * 0.08), id: 4100 + i * 30, alpha: alpha * clamp(fade * 3), lod: 1, rot: dir * (out ? -0.12 : 0.12) });
}
const FLIEGER_ZIELE = [[1160, 860], [1420, 880], [1650, 900], [520, 900], [1900, 870]];
// Drohnen kreisen hoch über der Wiese (Draufsicht, im Flug)
const DROHNEN = Array.from({ length: 6 }, (_, i) => ({ rx: 150 + hash(i, 1, 41) * 130, ry: 50 + hash(i, 2, 41) * 50, ph: hash(i, 3, 41) * TAU, v: 0.5 + hash(i, 4, 41) * 0.4, y: 340 + hash(i, 5, 41) * 90 }));
const DZ = [1240, 380];                                        // Mitte des Drohnen-Schwarms
function drohnePos(i, t) {
  const d = DROHNEN[i], a = d.ph + t * d.v;
  return [DZ[0] + Math.cos(a) * d.rx, d.y + Math.sin(a) * d.ry, Math.atan2(Math.cos(a) * d.ry, -Math.sin(a) * d.rx)];
}

function drawDraussen(ctx, t) {
  const [cx, cy, z] = draussenCam(t), sj = jahres(t), winter = clamp(sj - 1) * (sj <= 2 ? 1 : 1 - clamp((sj - 2) * 1.4));
  const cam = [cx, cy, z];
  const skyC = jcol(sj, C.sky, mix(C.sky, C.coralL, 0.3), mix(C.violet, C.cream, 0.5));
  backdrop(ctx, skyC, -300, -300, W + 600, H + 600, 70);
  const L = (d, fn) => { ctx.save(); camera(ctx, cx, cy, z, d); fn(); ctx.restore(); };
  L(0.12, () => {
    if (winter < 0.95) { ctx.save(); ctx.globalAlpha *= 1 - winter; sonne(ctx, 560, 215, 64, 71, t); ctx.restore(); }
    for (const [x, y, s, id] of [[330, 190, 1.4, 73], [820, 300, 1.0, 74], [60, 250, 1.2, 75], [1300, 220, 1.1, 76]]) cloud(ctx, x + t * 2.5, y, s, id, jcol(sj, C.paper, C.creamD, C.waterL));
  });
  const hillFar = jcol(sj, C.petrolL, mix(C.petrolL, C.mustardD, 0.3), mix(C.waterL, C.paper, 0.55));
  const hillMid = jcol(sj, C.green, mix(C.green, C.mustardD, 0.55), mix(C.paper, C.waterL, 0.2));
  L(0.3, () => hill(ctx, [[-900, 780], [-300, 500], [300, 590], [900, 470], [1500, 580], [2100, 480], [2700, 590], [3300, 780]], hillFar, 77));
  L(0.6, () => {
    hill(ctx, [[-900, 820], [-400, 640], [200, 700], [800, 610], [1500, 690], [2200, 630], [2800, 700], [3500, 820]], hillMid, 78);
    for (const [x, s, i] of [[-100, 1.0, 0], [300, 0.8, 1], [1700, 1.1, 2], [2200, 0.9, 3], [2700, 1.0, 4]]) tanne(ctx, x, 690 + (i % 2) * 14, s, 2300 + i * 10, winter);
  });
  const groundC = jcol(sj, C.green, mix(C.green, C.mustardD, 0.55), mix(C.paper, C.waterL, 0.14));
  const bl = sj < 1 ? 1 - seg(sj, 0.7, 1) : sj > 2 ? seg(sj, 2.4, 3) : 0;        // Blumen: Sommer und Frühling
  L(1, () => {
    P(ctx, [[-1000, 760], [400, 740], [1500, 750], [3400, 745], [3600, 1500], [-1000, 1500]], groundC, { id: 80, shadow: 0.5 });
    for (const [k, y0, f] of [[0, 835, 0.14], [1, 905, 0.2], [2, 975, 0.26]]) {
      const top = []; for (let m = 0; m <= 14; m++) top.push([-1000 + m * 330, y0 + Math.sin(m * 1.3 + k * 2) * 14]);
      P(ctx, top.concat([[3600, 1500], [-1000, 1500]]), mix(groundC, k === 1 ? C.mustardL : C.greenD, f * (1 - winter)), { id: 90 + k, shadow: 0.5 });
    }
    if (winter > 0.01) for (let k = 0; k < 9; k++) P(ctx, arcPts(-200 + k * 460, 800 + (k % 3) * 70, 260, 40 * winter + 4, Math.PI, TAU, 10), C.paper, { id: 81 + k, shadow: 0.4, alpha: winter });
    // Baum mit Wespennest, Mulde mit Moos (Szene 8) – stehen immer in der Welt
    laubbaum(ctx, BAUM[0], BAUM[1], 1.0, 5600, sj);
    drawS8Dinge(ctx, t, sj, winter, z);
    // Blumen in der Tiefe
    if (bl > 0.02) { ctx.save(); ctx.globalAlpha *= bl; for (const b of BLUMEN) if (b.y < 900) blumeKlein(ctx, b); ctx.restore(); }
    // Bienenkasten
    kasten(ctx, KX, KYB, KS, { id: 7000, schnee: winter, fluglochSicht: false });
    if (winter > 0.1) P(ctx, [[...kw(-336, -66)], [...kw(-150, -66)], [...kw(-140, -58)], [...kw(-340, -58)]], C.paper, { id: 5690, shadow: 0.3, alpha: winter, outline: false });
    // Sommer-Flugverkehr (S4, S6)
    if (t < 80 && sj < 0.7) for (let i = 0; i < 5; i++) flugBiene(ctx, t, i, FLIEGER_ZIELE[i], 0.1, 1 - seg(sj, 0.3, 0.6));
    if (t > 99 && t < T.sammeln[0] + 1) for (let i = 0; i < 4; i++) flugBiene(ctx, t, i + 10, FLIEGER_ZIELE[i], 0.1, 1 - seg(t, T.sammeln[0] - 0.5, T.sammeln[0] + 0.5));
    if (t < 81.2) drawS4(ctx, t, cam, sj);
    // Blumen vorn
    if (bl > 0.02) { ctx.save(); ctx.globalAlpha *= bl; for (const b of BLUMEN) if (b.y >= 900 && !(t > 150 && Math.abs(b.x - HUMMEL_NEU[0]) < 190)) { if (b.s > 0.62) blume(ctx, b.x, b.y, b.s * 1.1, BCOL[b.c], 8400 + b.k * 40, { h: 90, r: 24 }); else blumeKlein(ctx, b); } ctx.restore(); }
    for (let k = 0; k < 16; k++) gras(ctx, -200 + k * 190 + hs(k, 3) * 40, 1010 + hs(k, 4) * 20, 1.2, 8500 + k * 6, jcol(sj, C.greenD, mix(C.greenD, C.mustardD, 0.5), C.paper));
    if (t > 99 && t < 121) drawS6Sammlerin(ctx, t);
  });
  // Bildschirmraum: Hervorhebungen, Karten, Wetter
  if (t < 81.2) drawS4Hinweise(ctx, t, cam, z);
  if (t > 99 && t < 121) drawS6Karten(ctx, t, cam);
  if (winter > 0) flat(ctx, rectPts(0, 0, W, H), C.navy, 0.18 * winter);
  drawFall(ctx, t, sj);
  if (t > 120 && t < 141) drawS7(ctx, t, cam, z);
  if (t > 139 && t < 161.5) drawS8Hinweise(ctx, t, cam, z);
}

// ------------------------------------------------------------------ Szene 4: Drohnen, junge Königin, Spätsommer
function drawS4(ctx, t, cam, sj) {
  const tt = stufe(t) / 12;
  const da = 1 - seg(t, T.spaetsommer[1], T.spaetsommer[1] + 1.2);           // Schwarm verschwindet im Spätsommer
  if (da > 0) for (let i = 0; i < DROHNEN.length; i++) {
    const [x, y, r] = drohnePos(i, tt);
    biene(ctx, x, y, i === 0 ? 0.62 : 0.42, { typ: 'dro', rot: r, flap: flatter(t + i * 0.07), id: 4200 + i * 30, alpha: da });
  }
  // eine Arbeiterin sammelt an einer Blume, die Drohnen nicht (S4, Satz 3)
  const kf0 = fenst(t, T.keinFutter[0] - 0.6, T.keinFutter[1] + 0.8, 0.5);
  if (kf0 > 0) bieneSeite(ctx, 1450, 790, 0.42, { flip: true, rot: -0.3, flap: 0.12, ruessel: 1, pollen: 0.8, magen: 0.6, id: 4400, alpha: kf0 });
  // junge Königin fliegt durch den Schwarm
  const pq = progr(t, [T.paarung[0] - 0.2, T.paarung[1]]);
  if (pq > 0 && pq < 1) {
    const [x, y] = bez([700, 520], [1200, 250], [1900, 360], eio(pq));
    biene(ctx, x, y, 0.5, { typ: 'koe', rot: -0.15 + 0.3 * pq, flap: flatter(t), id: 4450 });
  }
  const hz = fenst(t, T.paarung[0] + 1.2, T.paarung[0] + 2.8, 0.3);
  if (hz > 0) pop(ctx, 1250, 270, hz, () => herz(ctx, 1250, 270, 1.6, 4470));
  // Spätsommer: zwei Arbeiterinnen schieben einen Drohn aus dem Flugloch
  const hq = progr(t, T.hinaus);
  if (t > T.hinaus[0] - 1.5 && t < 81.2) {
    const dx = -150 * eio(hq), dy = 80 * ein(seg(hq, 0.55, 1));
    biene(ctx, FL[0] - 10 + dx, FL[1] - 4 + dy, 0.24, { typ: 'dro', rot: Math.PI + hq * 1.6, id: 4480 });
    for (const [k, ox] of [[0, 34], [1, 62]]) bieneSeite(ctx, FL[0] + ox + dx * 0.5, FL[1] + 10 - k * 4, 0.19, { flip: true, flap: 0, id: 4500 + k * 30 });
  }
  // landende Arbeiterin (Übergang zur Bildtafel)
  const lq = progr(t, [77.0, 78.9]);
  if (lq > 0) { const [x, y] = bez([LAND[0] + 520, LAND[1] - 260], [LAND[0] + 260, LAND[1] - 220], LAND, eout(lq)); bieneSeite(ctx, x, y, 0.3, { flip: true, flap: lq < 1 ? flatter(t) : 0.1, pollen: 0.8, id: 4560 }); }
}
function drawS4Hinweise(ctx, t, cam, z) {
  const [dx, dy] = drohnePos(0, stufe(t) / 12), [sx, sy] = camPt(cam, dx, dy);
  const sp = fenst(t, T.drohnenSpot[0], T.drohnenSpot[1], 0.4);
  if (sp > 0) zeige(ctx, sx, sy, 110, sp, 4600, 1, sy - 70);
  const au = fenst(t, T.augen[0] - 0.1, T.augen[1] + 0.5, 0.3);
  if (au > 0) { const tip = crayon(ctx, ellPts(sx, sy, 74, 74, 22).concat([[sx + 74, sy]]), seg(t, T.augen[0], T.augen[0] + 0.8), BLUE, 6, { id: 4610, alpha: au }); G.tip = tip; }
  const ks = fenst(t, T.keinStachel[0] - 0.1, T.keinStachel[1] + 0.6, 0.3);
  if (ks > 0) {                                     // „kein Stachel“: rotes Kreuz über dem Hinterleib
    const q = seg(t, T.keinStachel[0], T.keinStachel[0] + 0.6), hx = sx - 70, hy = sy + 40;
    crayon(ctx, [[hx - 26, hy - 26], [hx + 26, hy + 26]], clamp(q * 2), C.red, 7, { id: 4620, alpha: ks });
    crayon(ctx, [[hx + 26, hy - 26], [hx - 26, hy + 26]], clamp(q * 2 - 1), C.red, 7, { id: 4621, alpha: ks });
  }
  const kf0 = fenst(t, T.keinFutter[0], T.keinFutter[1] + 0.6, 0.4);
  if (kf0 > 0) { const [bx, by] = camPt(cam, 1450, 790); zeige(ctx, bx, by, 95, kf0, 4630, 1, by - 60); }
}

// ------------------------------------------------------------------ Szene 6: das kurze Leben einer Sommerbiene
const SAMMEL_PFAD = [[FL[0] + 10, FL[1] - 8], [1000, 620], [1160, 830], [1300, 600], [1420, 850], [1560, 640], [1660, 880], [1720, 930]];
function sammlerinPos(t) {
  const q = progr(t, [T.sammeln[0], T.sinken[1]]);
  const n = SAMMEL_PFAD.length - 1, f = q * n, k = Math.min(n - 1, Math.floor(f)), u = f - k;
  const a = SAMMEL_PFAD[k], b = SAMMEL_PFAD[k + 1];
  const m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 60];
  const wack = seg(t, T.abgenutzt[0], T.abgenutzt[1]);
  const [x, y] = bez(a, m, b, eio(u));
  return [x, y + Math.sin(t * 9) * 8 * wack, k];
}
function drawS6Sammlerin(ctx, t) {
  if (t < T.sammeln[0] - 0.2) return;
  const [x, y] = sammlerinPos(t), si = progr(t, T.sinken), ab = seg(t, T.abgenutzt[0], T.abgenutzt[1]);
  const rot = si > 0 ? lerp(-0.1, 1.3, eio(si)) : -0.1 + Math.sin(t * 6) * 0.08 * ab;
  bieneSeite(ctx, x, y, 0.64, { flip: false, rot, flap: si > 0.7 ? 0.05 : flatter(t) * (1 - 0.6 * ab), pollen: 0.4 + 0.5 * progr(t, [T.sammeln[0], T.abgenutzt[0]]), id: 4700 });
  // abgenutzte Flügel: kleine Einrisse am Flügelrand
  if (ab > 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(0.64, 0.64);
    for (let k = 0; k < 4; k++) strich(ctx, [[-64 - k * 10, -62 + k * 4], [-56 - k * 10, -50 + k * 4]], C.ink, 3, ab * 0.8);
    ctx.restore();
  }
}
function drawS6Karten(ctx, t, cam) {
  // Kalender: sechs Wochen blättern
  const kq = fenst(t, T.wochen[0] - 0.3, 119.2, 0.5);
  if (kq > 0) pop(ctx, 1590, 200, kq, () => flipCalendar(ctx, 1535, 150, t, T.wochen[0] + 0.2, T.wochen[1], 6, 24));
  // Aufgaben im Stock: vier Schilder, am Flugloch verankert
  const aus = 1 - seg(t, T.sammeln[0] + 1.6, T.sammeln[0] + 2.4);
  if (aus > 0 && t > T.dienst[0] - 0.1) {
    const [sx, sy] = camPt(cam, FL[0], FL[1] - 30), d = (T.dienst[1] - T.dienst[0]) / 4;
    ctx.save(); ctx.globalAlpha *= aus;
    ['besen', 'loeffel', 'kelle', 'wache'].forEach((typ, k) => {
      const p = eio(seg(t, T.dienst[0] + k * d, T.dienst[0] + k * d + 0.6));
      schild(ctx, sx, sy, 0.78, typ, p, 4800 + k * 30, -180 + k * 230, -330 + (k % 2) * 40);
    });
    ctx.restore();
  }
  const ab = fenst(t, T.abgenutzt[0], T.sinken[0] + 0.6, 0.4);
  if (ab > 0) { const [x, y] = sammlerinPos(t), [sx, sy] = camPt(cam, x, y); zeige(ctx, sx, sy, 90, ab, 4900, 1, sy - 70); }
}

// ------------------------------------------------------------------ Szene 7: Winterbienen und Wintertraube
const WK = { x: 1360, y: 560, w: 600, h: 440 };                // Querschnitt-Karte (Bildschirmraum)
const TRAUBE = Array.from({ length: 120 }, (_, i) => ({ r: Math.sqrt(hash(i, 1, 11)) * 140, a: hash(i, 2, 11) * TAU, ph: hash(i, 3, 11) * TAU, v: 0.5 + hash(i, 4, 11), sx: WK.x + (hash(i, 5, 11) - 0.5) * 540, sy: WK.y + (hash(i, 6, 11) - 0.5) * 400 }));
function drawS7(ctx, t, cam, z) {
  // Lupe: eine junge Winterbiene schlüpft aus ihrer Zelle
  const wb = fenst(t, T.winterbienen[0] - 0.2, T.schnitt[0] + 0.2, 0.5);
  if (wb > 0) {
    const cx0 = 1380, cy0 = 360, r = 190;
    pop(ctx, cx0, cy0, wb, () => {
      ell(ctx, cx0, cy0, r + 12, r + 12, C.paper, { id: 5000, shadow: 1.3 });
      ctx.save(); pathPts(ctx, ellPts(cx0, cy0, r, r, 40)); ctx.clip();
      flat(ctx, rectPts(cx0 - r, cy0 - r, 2 * r, 2 * r), mix(C.cream, C.mustardL, 0.3));
      const q = progr(t, T.winterbienen);
      ctx.save(); ctx.translate(cx0 - 40, cy0); ctx.scale(0.62, 0.62);
      zellSchnitt(ctx, 0, 0, 520, 180, { id: 5010, puppe: 1, biene: 1, biss: q, rausch: q, dx: 120 * eio(q) });
      ctx.restore();
      ctx.restore();
    });
  }
  // Kalender: mehrere Monate
  const mq = fenst(t, T.monate[0] - 0.3, T.schnitt[0] + 0.2, 0.4);
  if (mq > 0) pop(ctx, 1660, 160, mq, () => flipCalendar(ctx, 1605, 110, t, T.monate[0] + 0.1, T.monate[1], 5, 4));
  // Querschnitt-Karte: Traube mit Königin, ringsum Honigvorrat
  const pq = progr(t, T.schnitt);
  if (pq <= 0) return;
  const cx0 = WK.x, cy0 = WK.y;
  ctx.save();
  const sc = pq >= 1 ? 1 : back(pq);
  ctx.translate(cx0, cy0); ctx.scale(sc, sc); ctx.translate(-cx0, -cy0);
  P(ctx, rrectPts(cx0 - WK.w / 2 - 16, cy0 - WK.h / 2 - 16, WK.w + 32, WK.h + 32, 26), C.kraft, { id: 5100, shadow: 1.4 });
  P(ctx, rrectPts(cx0 - WK.w / 2, cy0 - WK.h / 2, WK.w, WK.h, 18), mix(C.navy, C.violet, 0.4), { id: 5101, shadow: 0, outline: false });
  ctx.save(); pathPts(ctx, rrectPts(cx0 - WK.w / 2, cy0 - WK.h / 2, WK.w, WK.h, 18)); ctx.clip();
  const R0 = 158;
  zellen(ctx, cx0 - WK.w / 2 + 6, cy0 - WK.h / 2 + 6, WK.w - 12, WK.h - 12, { kind: 'honig', fid: 77, deckel: 0.7, honigProg: 1,
    ueberschreibe: (c, art) => (Math.hypot(cx0 - WK.w / 2 + 6 + c.x - cx0, cy0 - WK.h / 2 + 6 + c.y - cy0) < R0 + 8 ? 'leer' : art) });
  halo(ctx, cx0, cy0, 290, seg(t, T.traube[0] + 0.6, T.traube[1]) * 1.05, '238,110,90');
  const gq = eio(progr(t, T.traube)), amp = 1.3 + 2.2 * seg(t, T.traube[1], T.traube[1] + 1.0);
  TRAUBE.forEach((b, i) => {
    const swap = 0.5 + 0.5 * Math.sin(0.5 * t * b.v + b.ph), dir = i % 2 ? 1 : -1;
    const r = b.r * (0.55 + 0.45 * swap), bx = cx0 + Math.cos(b.a + t * 0.04 * dir) * r, by = cy0 + Math.sin(b.a + t * 0.04 * dir) * r * 0.97;
    const sx = b.sx + Math.sin(t * 0.8 * b.v + b.ph) * 14, sy = b.sy + Math.cos(t * 0.7 * b.v + b.ph) * 12;
    const x = lerp(sx, bx, gq) + hs(i, stufe(t), 3) * amp * gq, y = lerp(sy, by, gq) + hs(i, stufe(t), 4) * amp * gq;
    if (Math.hypot(x - cx0, y - cy0) > R0 + 6 && gq > 0.95) return;
    biene(ctx, x, y, 0.2, { rot: lerp(b.a * 3 + t * 0.2, b.a + Math.PI / 2, gq), id: 5200 + i * 20, lod: 2 });
  });
  biene(ctx, cx0, cy0, 0.3, { typ: 'koe', rot: 0.5, id: 5150 });
  ctx.restore();
  ctx.restore();
  const hv = fenst(t, T.honigVorrat[0], T.honigVorrat[1] + 1.4, 0.5);
  if (hv > 0) {
    crayon(ctx, smooth([[cx0 - 120, cy0 - 60], [cx0 - 190, cy0 - 110], [cx0 - 240, cy0 - 140]], 5), seg(t, T.honigVorrat[0] + 0.2, T.honigVorrat[0] + 1.4), BLUE, 7, { id: 5160 });
    zeige(ctx, cx0 - 225, cy0 - 130, 100, hv, 5170, 1, cy0 - 170);
  }
}

// ------------------------------------------------------------------ Szene 8: Hummeln und Wespen
const HUMMEL_NEU = [2330, 925];                                // neues Hummelnest im Frühling
function drawS8Dinge(ctx, t, sj, winter, z) {
  // Wespennest am Ast: im Sommer belebt, im Winter blass und zerfallend
  const blass = clamp(seg(t, T.nesterVergehen[0], T.nesterVergehen[1]) + (sj > 1.2 && t < T.nesterVergehen[0] ? 0.3 : 0));
  const zerf = seg(t, T.nesterVergehen[0] + 0.4, T.nesterVergehen[1] + 0.6);
  const nestA = 1 - seg(t, T.fruehling[0], T.fruehling[1]);
  if ((t > 98 || sj < 0.9) && nestA > 0) { ctx.save(); ctx.globalAlpha *= nestA; wespennest(ctx, NEST_W[0], NEST_W[1], 1.0, 5620, blass, zerf); ctx.restore(); }
  // Rinde am Stamm: darunter schläft die Wespenkönigin (Klappe öffnet sich)
  const ri = eio(seg(t, T.koeniginnen[0] + 0.5, T.koeniginnen[0] + 1.3)) * (1 - seg(t, T.gruenden[0] + 0.5, T.gruenden[0] + 1.3));
  const rx = BAUM[0] - 24, ry = BAUM[1] - 150;
  if (ri > 0.01) wespeSeite(ctx, rx + 10, ry + 30, 0.42, { schlaf: true, rot: -1.45, id: 4640 });
  ctx.save(); ctx.translate(rx - 22, ry); ctx.rotate(-ri * 1.1);
  P(ctx, [[0, -6], [44, -2], [46, 70], [2, 74]], shade(C.woodD, -0.08), { id: 4660, shadow: 0.7 });
  for (let k = 0; k < 3; k++) strich(ctx, [[8 + k * 12, 4], [10 + k * 12, 64]], C.ink, 2, 0.5);
  ctx.restore();
  // Mulde im Boden mit Moos: darin schläft die Hummelkönigin
  const [mx, my] = MULDE, mo = eio(seg(t, T.koeniginnen[0], T.koeniginnen[0] + 0.9)) * (1 - seg(t, T.gruenden[0] - 0.6, T.gruenden[0] + 0.2));
  P(ctx, ellPts(mx, my, 110, 42, 20), mix(C.woodD, C.ink, 0.3), { id: 4670, shadow: 0, outline: false });
  if (t < T.gruenden[0] + 0.2 && t > 139) hummelSeite(ctx, mx + 4, my - 8, 0.62, { schlaf: true, id: 4680, rot: 0.05 });
  // Moosdecke (hebt sich an, wenn die Königin gezeigt wird)
  ctx.save(); ctx.translate(mx - 120, my - 4); ctx.rotate(-mo * 0.55);
  const moos = jcol(sj, C.greenD, mix(C.greenD, C.mustardD, 0.4), mix(C.greenD, C.paper, 0.15));
  P(ctx, smooth([[0, 0], [40, -40], [110, -52], [190, -40], [240, 0], [200, 14], [40, 14]], 5, true), moos, { id: 4690, shadow: 0.8 });
  for (let k = 0; k < 9; k++) dot(ctx, 30 + k * 24, -20 - Math.sin(k) * 14, 7, shade(moos, 0.12));
  if (winter > 0.05) P(ctx, smooth([[20, -30], [80, -56], [160, -54], [220, -20], [160, -36], [60, -38]], 5, true), C.paper, { id: 4695, shadow: 0.2, outline: false, alpha: winter });
  ctx.restore();
  // Erdloch des alten Hummelnests (verlassen)
  P(ctx, ellPts(1930, 960, 46, 20, 14), C.ink, { id: 4700 + 98, shadow: 0, outline: false, alpha: 0.75 });
  // Frühling: Hummelkönigin fliegt los und baut ein neues Nest
  const gq = progr(t, T.gruenden);
  if (t > T.gruenden[0] - 0.6 && t < 161.5) {
    const q = eio(seg(t, T.gruenden[0] - 0.6, T.gruenden[0] + 1.6));
    const [x, y] = bez([mx, my - 20], [mx + 120, my - 240], [HUMMEL_NEU[0] - 30, HUMMEL_NEU[1] - 40], q);
    const nq = seg(gq, 0.4, 1);
    if (nq > 0) popup(ctx, HUMMEL_NEU[0], HUMMEL_NEU[1], nq, () => {
      P(ctx, arcPts(HUMMEL_NEU[0], HUMMEL_NEU[1], 90, 60, Math.PI, TAU, 12), C.greenD, { id: 4720, shadow: 0.8 });
      for (let k = 0; k < 3; k++) P(ctx, ellPts(HUMMEL_NEU[0] - 30 + k * 30, HUMMEL_NEU[1] - 22, 14, 18, 12), C.mustardL, { id: 4725 + k, shadow: 0.4 });
    });
    hummelSeite(ctx, x, y, 0.5, { flap: q < 1 ? flatter(t) : 0.2, id: 4740, rot: q < 1 ? -0.15 : 0 });
  }
}
// heller Lichthof mit rotem Pfeil – zeigt mehrere Dinge zugleich, ohne die Bühne zu verdunkeln
function haloPfeil(ctx, x, y, r, sp, id, yTop) {
  if (sp <= 0) return;
  halo(ctx, x, y, r * 1.4, sp * 1.1);
  const py = yTop - 16 - Math.sin(G.t * 4) * 6;
  pop(ctx, x, py, sp, () => P(ctx, [[x - 26, py - 40], [x + 26, py - 40], [x, py + 4]], C.red, { id, shadow: 1 }));
}
function drawS8Hinweise(ctx, t, cam, z) {
  const nq = fenst(t, T.nester[0], T.nester[1], 0.5);
  if (nq > 0) {
    const [ax, ay] = camPt(cam, NEST_W[0], NEST_W[1]), [bx, by] = camPt(cam, 1930, 960);
    haloPfeil(ctx, ax, ay, 120 * z, nq, 4760, ay - 120 * z);
    haloPfeil(ctx, bx, by, 80 * z, nq, 4761, by - 60 * z);
  }
  const kq = fenst(t, T.koeniginnen[0] + 0.4, T.koeniginnen[1], 0.5);
  if (kq > 0) {
    const [ax, ay] = camPt(cam, MULDE[0], MULDE[1] - 10), [bx, by] = camPt(cam, BAUM[0] - 14, BAUM[1] - 120);
    haloPfeil(ctx, ax, ay, 110 * z, kq, 4770, ay - 80 * z);
    haloPfeil(ctx, bx, by, 80 * z, kq, 4771, by - 70 * z);
  }
}

// Schneeflocken und fallende Blätter (Bildschirmraum, deterministisch)
function drawFall(ctx, t, sj) {
  const blattQ = sj <= 2 ? seg(sj, 0.65, 1.0) * (1 - seg(sj, 1.2, 1.7)) : 0;
  if (blattQ > 0.02) for (let k = 0; k < 26; k++) {
    if (hash(k, 5, 4) > blattQ) continue;
    const sp = 70 + hash(k, 1, 4) * 80, x0 = hash(k, 2, 4) * W, ph = hash(k, 3, 4) * 20;
    const y = ((t * sp + ph * 100 + k * 90) % (H + 160)) - 80, x = x0 + Math.sin(t * 1.4 + k) * 60;
    P(ctx, tf(smooth([[0, -9], [8, 0], [0, 10], [-8, 0]], 3, true), x, y, 1, t * 2 + k), [C.mustard, C.coral, C.mustardD, C.rust][k % 4], { id: 8600 + k, shadow: 0.2, outline: false });
  }
  const schneeQ = seg(sj, 1.1, 1.8) * (1 - seg(sj, 2.05, 2.5));
  if (schneeQ > 0.02) for (let k = 0; k < 70; k++) {
    if (hash(k, 7, 4) > schneeQ) continue;
    const sp = 40 + hash(k, 1, 6) * 60, x0 = hash(k, 2, 6) * W;
    const y = ((t * sp + hash(k, 3, 6) * H) % (H + 40)) - 20, x = x0 + Math.sin(t * 0.9 + k) * 30;
    dot(ctx, x, y, 3 + hash(k, 4, 6) * 4, C.paper, 0.95);
  }
}

// ================================================================== Welt „Bildtafel“ (S5): der Werkzeugkasten der Arbeiterin
const BT = { x: 1040, y: 540, s: 3.3 };                         // große Arbeiterin (Seitenansicht)
const btPt = (lx, ly) => [BT.x + lx * BT.s, BT.y + ly * BT.s];  // lokaler Punkt der Biene → Bildschirm
function drawTafelBiene(ctx, t) {
  backdrop(ctx, C.kraft, -300, -300, W + 600, H + 600, 6001);
  const z = kf([[78.9, 1.0], [99, 1.06]], t, sm);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  P(ctx, rrectPts(300, 150, 1400, 790, 30), mix(C.cream, C.paper, 0.4), { id: 6002, shadow: 1.2 });
  for (let k = 0; k < 4; k++) dot(ctx, [330, 1670, 330, 1670][k], [180, 180, 910, 910][k], 9, C.kraftD);   // Reißzwecken
  const mq = seg(t, T.magen[0] - 0.2, T.magen[0] + 0.6);
  bieneSeite(ctx, BT.x, BT.y, BT.s, { flap: 0.05, pollen: 0.9, magen: mq > 0 ? 0.2 + 0.6 * mq : -1, id: 6010 });
  // Wachsplättchen unter dem Hinterleib und Stachel an der Spitze (in Bienenkoordinaten)
  ctx.save(); ctx.translate(BT.x, BT.y); ctx.scale(BT.s, BT.s);
  const wq = seg(t, T.wachs[0] - 0.3, T.wachs[0] + 0.5);
  for (const [k, lx] of [[0, -70], [1, -56], [2, -42]]) if (wq > 0) P(ctx, tf(ellPts(0, 0, 5.5, 2.6, 10), lx, 25 - k * 0.5, wq, -0.1), C.paper, { id: 6030 + k, shadow: 0.3 });
  P(ctx, [[-98, 6], [-114, 12], [-98, 14]], C.ink, { id: 6040, shadow: 0.2 });
  ctx.restore();
  // „Weibchen, legen normalerweise keine Eier“: Ei mit rotem Kreuz
  const eq = fenst(t, T.keineEier[0] - 0.2, T.keineEier[1] + 1.2, 0.4);
  if (eq > 0) pop(ctx, 1500, 300, eq, () => {
    P(ctx, rrectPts(1420, 220, 160, 160, 18), C.paper, { id: 6050, shadow: 1.1 });
    P(ctx, ellPts(1500, 300, 26, 46, 16), mix(C.cream, C.paper, 0.5), { id: 6051, shadow: 0.7 });
    const q = seg(t, T.keineEier[0] + 0.2, T.keineEier[0] + 0.9);
    crayon(ctx, [[1450, 250], [1550, 350]], clamp(q * 2), C.red, 8, { id: 6052 });
    crayon(ctx, [[1550, 250], [1450, 350]], clamp(q * 2 - 1), C.red, 8, { id: 6053 });
  });
  // vier Werkzeuge: Scheinwerfer, roter Pfeil und blaue Linie rundherum
  const WZ = [['wachs', [-56, 26], 62, 6100], ['magen', [-52, 2], 74, 6110], ['pollen', [-37, 58], 70, 6120], ['stachel', [-106, 11], 46, 6130]];
  for (const [k, lp, r, id] of WZ) {
    if (t < T[k][0] - 0.2) continue;
    const [sx, sy] = btPt(lp[0], lp[1]);
    const ring = crayon(ctx, ellPts(sx, sy, r * 1.35, r * 1.05, 22).concat([[sx + r * 1.35, sy]]), seg(t, T[k][0], T[k][0] + 0.9), BLUE, 7, { id });
    if (t < T[k][0] + 0.9) G.tip = toScreen(ctx, ring[0], ring[1]);
    const sp = fenst(t, T[k][0], T[k][1] + 0.9, 0.3);
    if (sp > 0) zeige(ctx, sx, sy, r * 1.5, sp, id + 5, 1, sy - r * 1.2);
  }
  ctx.restore();
}

// ================================================================== Szene 1: Klassenzimmer
const TW = [1430, 590];                                         // Sechseck an der Tafel (Zoomziel)
const TAFEL_BIENEN = Array.from({ length: 22 }, (_, k) => { const a = k / 22 * TAU + 0.2, r = 92 + hash(k, 2, 8) * 70; return [TW[0] + Math.cos(a) * r, TW[1] + Math.sin(a) * r * 0.8]; });
const INTRO = {
  geste: [T.geste],
  tafel(ctx, t) {
    let tip = null;
    const pw = progr(t, T.tafelWabe);
    if (pw > 0) {
      const hex = sechseck(TW[0], TW[1], 62); hex.push(hex[0]);
      const r2 = crayon(ctx, hex, pw, BLUE, 6, { id: 11 });
      if (pw < 1) tip = r2;
      const ap = progr(t, T.aufklappen);
      if (ap > 0) popup(ctx, TW[0], TW[1] + 54, ap, () => { const h = sechseck(TW[0], TW[1], 58); P(ctx, h, C.mustardL, { id: 60, shadow: 0.6 }); for (const [dx, dy] of [[-100, -58], [100, -58], [-100, 58], [100, 58], [0, -116], [0, 116]]) P(ctx, sechseck(TW[0] + dx, TW[1] + dy, 56), mix(C.mustardL, C.cream, 0.4), { id: 61 + dx * 7 + dy, shadow: 0.4 }); });
    }
    const pbi = progr(t, T.tafelBienen);
    TAFEL_BIENEN.forEach(([x, y], k) => {
      const q = seg(pbi, k / TAFEL_BIENEN.length * 0.85, k / TAFEL_BIENEN.length * 0.85 + 0.15);
      if (q <= 0) return;
      const tp = crayon(ctx, ellPts(x, y, 11, 7, 10).concat([[x + 11, y]]), q, C.mustardD, 6, { id: 20 + k });
      if (q > 0.5) { crayon(ctx, [[x - 3, y - 6], [x - 3, y + 6]], 1, C.ink, 3, { id: 80 + k }); crayon(ctx, [[x + 3, y - 6], [x + 3, y + 6]], 1, C.ink, 3, { id: 110 + k }); crayon(ctx, [[x - 1, y - 8], [x + 6, y - 16]], 1, BLUE, 2.5, { id: 50 + k }); }
      if (q < 1 && pbi < 1) tip = tp;
    });
    const pr = progr(t, T.tafelRing);
    if (pr > 0) { const tp = crayon(ctx, smooth(ellPts(TW[0], TW[1], 200, 165, 22).concat([[TW[0] + 200, TW[1]]]), 2), pr, BLUE, 5, { id: 40 }); if (pr < 1) tip = tp; }
    const pf = progr(t, T.tafelFrage);
    if (pf > 0) { const tp = fragezeichen(ctx, 1080, 560, 0.8, pf, 70); if (pf < 1) tip = tp; }
    return tip;
  },
  zoom: { a: T.zoom[0], e: T.zoom[1], ziel: TW, Z: 5.2 },
  weltEin: T.weltEin,
  welt: (ctx, t, a) => { ctx.save(); ctx.globalAlpha *= a; drawWabe(ctx, t); ctx.restore(); },
};

// ================================================================== Szene 9: Klassenzimmer, Schluss
const SK = [1470, 720], SH = [1170, 560], SG = [960, 700];     // Tafel: Kasten (rechts), Hummelkönigin (Mitte), Honigglas (links)
const SCHLUSS = {
  tafel(ctx, t) {
    let tip = null;
    const pk = progr(t, T.tafelKasten);
    if (pk > 0) {
      popup(ctx, SK[0], SK[1], seg(pk, 0, 0.4), () => kasten(ctx, SK[0], SK[1], 0.24, { id: 7500 }));
      const tr = seg(pk, 0.4, 1);                              // Traube als Wachsmalstift-Kreis mit Punkten
      if (tr > 0) {
        const tp = crayon(ctx, ellPts(SK[0], SK[1] - 110, 54, 44, 16).concat([[SK[0] + 54, SK[1] - 110]]), tr, C.mustardD, 6, { id: 30 });
        for (let k = 0; k < 12; k++) if (tr > k / 12) dot(ctx, SK[0] + Math.cos(k * 2.4) * (k % 3) * 14, SK[1] - 110 + Math.sin(k * 2.4) * (k % 3) * 11, 5, C.ink);
        if (tr < 1) tip = tp;
      }
    }
    const ph = progr(t, T.tafelHummel);
    if (ph > 0) {                                               // die Hummelkönigin allein (Papierfigur), darunter ihr Versteck
      pop(ctx, SH[0], SH[1], seg(ph, 0, 0.4), () => hummelSeite(ctx, SH[0], SH[1], 0.7, { schlaf: true, id: 7530 }));
      const tp = crayon(ctx, arcPts(SH[0], SH[1] + 58, 96, 34, 0.1, Math.PI - 0.1, 14), seg(ph, 0.35, 1), C.woodD, 6, { id: 35 });
      if (ph < 1 && ph > 0.35) tip = tp;
    }
    const pv = progr(t, T.tafelVorrat);
    if (pv > 0) {
      const H6 = [[-130, -150], [-130, -80], [130, -150], [130, -80], [-130, -10], [130, -10]];
      H6.forEach(([dx, dy], k) => { const q = seg(pv, k / 6, (k + 1) / 6); if (q > 0) { const h = sechseck(SK[0] + dx, SK[1] + dy, 26); h.push(h[0]); const tp = crayon(ctx, h, q, C.mustardD, 5, { id: 36 + k }); if (q < 1) tip = tp; if (q >= 1) P(ctx, sechseck(SK[0] + dx, SK[1] + dy, 22), C.mustardL, { id: 7540 + k, shadow: 0, outline: false, alpha: 0.85 }); } });
    }
    const pg = progr(t, T.tafelGlas);
    if (pg > 0) {
      popup(ctx, SG[0], SG[1], seg(pg, 0.45, 0.9), () => honigglas(ctx, SG[0], SG[1], 1.3, 7560, 0.85));
      const tp = crayonArrow(ctx, smooth([[SK[0] - 140, SK[1] - 60], [1200, 740], [SG[0] + 70, SG[1] - 70]], 6), seg(pg, 0, 0.6), BLUE, 7);
      if (pg < 0.6) tip = tp;
    }
    return tip;
  },
  tisch(ctx, t) {
    const items = [{ x: 660, f: c => honigglas(c, 660, 800, 1.15, 7600, 0.82) }, { x: 740, f: c => kerzeWachs(c, 740, 800, 1.0, 7620) }];
    items.forEach((it, i) => {
      it.f(ctx);
      const sp = fenst(t, T.tischDinge[0] + i * 0.5 - 0.2, T.tischDinge[0] + i * 0.5 + 1.3, 0.4);
      if (sp > 0) { const py = 628 + Math.sin(t * 4) * 6; pop(ctx, it.x, py, sp, () => P(ctx, [[it.x - 20, py - 30], [it.x + 20, py - 30], [it.x, py + 4]], C.red, { id: 7660 + i, shadow: 1 })); }
    });
  },
  blick: T.blick,
};

// ================================================================== Ablauf
const WELTEN = [
  { a: -1, e: 20, draw: drawIntro },
  { a: 20, e: 60, draw: drawWabe },
  { a: 60, e: 80, draw: drawDraussen },
  { a: 80, e: 100, draw: drawTafelBiene },
  { a: 100, e: 160, draw: drawDraussen },
  { a: 160, e: 999, draw: drawSchluss },
];
const UEBERGAENGE = [
  // S3 → S4: der Duft weht hinaus – die Kamera zieht aus dem Stock heraus, durch das Flugloch auf die Wiese
  { a: 58.9, e: 61.1, A: drawWabe, B: drawDraussen, fn: (c, A, B, p) => zoomOut(c, A, B, p, camPt([960, 560, 1.0], FL[0], FL[1]), 9) },
  // S4 → S5: Zoom auf die gelandete Arbeiterin, sie wird zur großen Bildtafel
  { a: 78.9, e: 81.1, A: drawDraussen, B: drawTafelBiene, fn: (c, A, B, p) => zoomIn(c, A, B, p, camPt([FL[0] + 120, FL[1] - 90, 1.9], LAND[0], LAND[1]), 7) },
  // S5 → S6: die Bildtafel rollt sich auf, dahinter wieder die Wiese
  { a: 98.9, e: 101.1, A: drawTafelBiene, B: drawDraussen, fn: (c, A, B, p, t) => scrollRoll(c, A, B, p, t) },
  // S8 → S9: Seite wird umgeblättert, zurück ins Klassenzimmer
  { a: 158.6, e: 161.4, A: drawDraussen, B: drawSchluss, fn: (c, A, B, p, t) => pageTurn(c, A, B, p, t) },
];
const ERZAEHLERIN = {
  von: 20.2, bis: 157.6,
  posen: [
    { a: T.merkmale[0], e: T.merkmale[1], typ: 'geste' },
    { a: T.schildNest[0], e: T.schildNest[0] + 1.6, typ: 'zeigen' }, { a: T.schildKoenigin[0], e: T.schildKoenigin[1] + 0.4, typ: 'zeigen' },
    { a: T.schildArbeit[0], e: T.schildArbeit[1], typ: 'zeigen' },
    { a: T.koeniginSpot[0], e: T.koeniginSpot[1], typ: 'zeigen' }, { a: T.duft[0], e: T.duft[0] + 3, typ: 'geste' },
    { a: T.drohnenSpot[0], e: T.drohnenSpot[1], typ: 'zeigen' }, { a: T.hinaus[0], e: T.hinaus[1], typ: 'zeigen' },
    { a: T.weibchen[0], e: T.weibchen[0] + 2.4, typ: 'geste' },
    { a: T.wochen[0], e: T.wochen[1], typ: 'zeigen' }, { a: T.sinken[0], e: T.sinken[1] + 0.8, typ: 'haende' },
    { a: T.traube[0], e: T.traube[1], typ: 'zeigen' }, { a: T.honigVorrat[0], e: T.honigVorrat[1] + 1, typ: 'zeigen' },
    { a: T.koeniginnen[0], e: T.koeniginnen[1], typ: 'zeigen' }, { a: T.gruenden[0], e: T.gruenden[1], typ: 'geste' },
  ],
  ernst: [[20, 0], [T.sinken[0] - 0.5, 0], [T.sinken[0] + 0.5, 0.45], [T.sinken[1] + 1.2, 0.45], [T.herbst[1], 0]],
};
function STIMMUNG(t) { return 0.3 * seg(t, T.sinken[0], T.sinken[0] + 1.5) * (1 - seg(t, 119.5, 121.5)); }
