/* Technik-Animationen: selbst gezeichnete Figuren (Glieder mit Kleidung), aus Gelenkwinkeln berechnet.
   Winkel absolut in Grad: 0 = nach oben, 90 = nach rechts (Blickrichtung), 180 = nach unten, -90 = nach links.
   Jede Bewegung hat zwei Stellungen (A = Start, B = Endpunkt); die Figur pendelt mit Tempo 1 s hin, 2 s zurück. */
(() => {
'use strict';
const L = { torso: 34, neck: 4, head: 7, ua: 17, fa: 16, th: 22, sh: 21, foot: 7 };
const rad = a => a * Math.PI / 180;
const step = (p, a, len) => [p[0] + Math.sin(rad(a)) * len, p[1] - Math.cos(rad(a)) * len];

function side(P) {
  const hip = P.hip || [80, 70];
  const sh = step(hip, P.t, L.torso);
  const head = step(sh, P.t + (P.h || 0), L.neck + L.head);
  const arm = a => { const el = step(sh, a[0], L.ua); return [el, step(el, a[1], L.fa)]; };
  const leg = l => { const kn = step(hip, l[0], L.th); const an = step(kn, l[1], L.sh); return [kn, an, step(an, l[2] ?? 90, L.foot)]; };
  const [el, ha] = arm(P.a), [el2, ha2] = arm(P.a2 || P.a);
  const [kn, an, ft] = leg(P.l), [kn2, an2, ft2] = leg(P.l2 || P.l);
  let pts = { hip, sh, head, el, ha, el2, ha2, kn, an, ft, kn2, an2, ft2 };
  if (P.anchor) {
    const [k, x, y] = P.anchor, dx = x - pts[k][0], dy = y - pts[k][1];
    for (const n in pts) pts[n] = [pts[n][0] + dx, pts[n][1] + dy];
  }
  return pts;
}
function front(P) {
  const cx = P.cx || 80, top = P.top || 40, w = 13;
  const shL = [cx - w, top], shR = [cx + w, top];
  const arm = (s, dir) => { const a = P.arm[0] * dir, el = step(s, 180 - a, L.ua); return [el, step(el, 180 - (P.arm[0] + P.arm[1]) * dir, L.fa)]; };
  const [elL, haL] = arm(shL, -1), [elR, haR] = arm(shR, 1);
  const hip = [cx, top + L.torso], sp = P.sp || 0, lift = P.lift || 0;
  return { front: 1, shL, shR, elL, haL, elR, haR, hip, head: [cx, top - L.neck - L.head], knL: [cx - 7 - sp * .5, hip[1] + L.th - lift * .3], ftL: [cx - 8 - sp, hip[1] + L.th + L.sh - lift * .6], knR: [cx + 7 + sp * .5, hip[1] + L.th - lift * .3], ftR: [cx + 8 + sp, hip[1] + L.th + L.sh - lift * .6] };
}
const lerp = (a, b, t) => a + (b - a) * t;
const lerpP = (A, B, t) => { const o = {}; for (const k in A) o[k] = typeof A[k] === 'number' ? lerp(A[k], B[k] ?? A[k], t) : Array.isArray(A[k]) ? A[k].map((v, i) => typeof v === 'number' ? lerp(v, (B[k] || A[k])[i], t) : v) : A[k]; return o; };

const ln = (p, q, w = 4, o = 1, c = '') => `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ''}${c ? ` class="${c}"` : ''}/>`;
/* Körper statt Strichen: Segmente als runde Glieder mit Kleidung (Shirt, Shorts, Haut, Schuhe), abgewandte Seite abgedunkelt */
const W = { ua: 7.5, fa: 6.5, th: 11, sh: 8.5, ft: 5.5, torso: 15, neck: 5 };
const lerp2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
function limbArm(sh, el, ha, far) { const c = far ? ' far' : ''; return ln(sh, el, W.ua, 1, 'fs' + c) + ln(el, ha, W.fa, 1, 'fk' + c) + `<circle cx="${ha[0].toFixed(1)}" cy="${ha[1].toFixed(1)}" r="3.6" class="fkf${c}"/>`; }
function limbLeg(hip, kn, an, ft, far) { const c = far ? ' far' : ''; const mid = lerp2(kn, an, 0.18); return ln(hip, kn, W.th, 1, 'fp' + c) + ln(kn, mid, W.sh, 1, 'fp' + c) + ln(mid, an, W.sh - 1, 1, 'fk' + c) + (ft ? ln(an, ft, W.ft, 1, 'fo' + c) : ''); }
function headSide(sh, hd, dir) {
  const nk = lerp2(sh, hd, 0.45), r = L.head + 1.2, bx = hd[0] - dir * 1.6, by = hd[1] - 1.4;
  return ln(sh, nk, W.neck, 1, 'fk') + `<circle cx="${hd[0].toFixed(1)}" cy="${hd[1].toFixed(1)}" r="${r}" class="fkf"/><path d="M${(hd[0] - r * 0.95).toFixed(1)},${(hd[1] + 0.5).toFixed(1)} A${r},${r} 0 0 1 ${(hd[0] + r * 0.95).toFixed(1)},${(hd[1] - 0.5).toFixed(1)} Q${hd[0].toFixed(1)},${(hd[1] - r * 0.35).toFixed(1)} ${(hd[0] - r * 0.95).toFixed(1)},${(hd[1] + 0.5).toFixed(1)}Z" class="fh" transform="rotate(${(Math.atan2(hd[1] - sh[1], hd[0] - sh[0]) * 180 / Math.PI + 90 - dir * 12).toFixed(1)} ${hd[0].toFixed(1)} ${hd[1].toFixed(1)})"/><circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="0" />`;
}
const bench = (x1, y1, x2, y2) => `<g class="pr">${ln([x1, y1], [x2, y2], 5)}${ln([x1 + 6, y1 + 2], [x1 + 6, 110], 2)}${ln([x2 - 6, y2 + 2], [x2 - 6, 110], 2)}</g>`;
const PROPS = {
  plate: p => `<circle class="wt" cx="${p.ha[0]}" cy="${p.ha[1]}" r="8"/>`,
  db: p => `<rect class="wt" x="${p.ha[0] - 6}" y="${p.ha[1] - 3}" width="12" height="6" rx="2"/>`,
  kb: p => `<circle class="wt" cx="${p.ha[0]}" cy="${p.ha[1] + 6}" r="6"/>`,
  dbF: p => `<rect class="wt" x="${p.haL[0] - 4}" y="${p.haL[1] - 3}" width="8" height="6" rx="2"/><rect class="wt" x="${p.haR[0] - 4}" y="${p.haR[1] - 3}" width="8" height="6" rx="2"/>`,
  grip: p => `<circle class="wt" cx="${p.ha[0]}" cy="${p.ha[1]}" r="4.5"/>`,
  bar: p => `<line class="wtl" x1="${p.ha[0] - 2}" y1="${p.ha[1] - 9}" x2="${p.ha[0] + 2}" y2="${p.ha[1] + 9}"/>`,
};
const cable = (ax, ay) => p => `<g class="pr">${ln([ax, ay], p.ha, 1.5)}<circle cx="${ax}" cy="${ay}" r="3"/></g>`;

/* Bewegungsmuster */
const PAT = {
  bench: { A: { hip: [100, 66], t: -90, a: [168, 15], l: [125, 180] }, B: { hip: [100, 66], t: -90, a: [5, 2], l: [125, 180] }, bg: () => bench(54, 74, 112, 74), hold: 'plate' },
  floorpress: { A: { hip: [100, 100], t: -90, a: [178, 30], l: [70, 160, 60] }, B: { hip: [100, 100], t: -90, a: [5, 2], l: [70, 160, 60] }, hold: 'db' },
  incline: { A: { hip: [98, 78], t: -58, a: [160, 25], l: [105, 180] }, B: { hip: [98, 78], t: -58, a: [-12, -10], l: [105, 180] }, bg: () => bench(60, 52, 102, 86), hold: 'db' },
  ohp: { A: { hip: [78, 84], t: -4, a: [150, 10], l: [90, 180] }, B: { hip: [78, 84], t: -4, a: [2, 0], l: [90, 180] }, bg: () => `<g class="pr">${ln([60, 86], [100, 86], 4)}${ln([66, 86], [64, 48], 4)}</g>`, hold: 'db' },
  lateral: { front: 1, A: { arm: [12, 6] }, B: { arm: [84, 6] }, hold: 'dbF' },
  cross: { front: 1, A: { arm: [118, 10] }, B: { arm: [-25, 6] }, bg: p => `<g class="pr">${ln([28, 12], p.haL, 1.5)}${ln([132, 12], p.haR, 1.5)}<circle cx="28" cy="12" r="3"/><circle cx="132" cy="12" r="3"/></g>` },
  pushdown: { A: { hip: [70, 66], t: 12, a: [172, 40], l: [175, 182] }, B: { hip: [70, 66], t: 12, a: [172, 178], l: [175, 182] }, bg: p => cable(98, 8)(p) },
  ohtri: { A: { hip: [72, 66], t: 4, a: [-6, 200], l: [178, 180] }, B: { hip: [72, 66], t: 4, a: [-6, 0], l: [178, 180] }, hold: 'db' },
  curl: { A: { hip: [72, 66], t: 2, a: [176, 178], l: [178, 180] }, B: { hip: [72, 66], t: 2, a: [176, 25], l: [178, 180] }, hold: 'grip' },
  latpull: { A: { hip: [76, 86], t: -12, a: [8, 6], l: [88, 178] }, B: { hip: [76, 86], t: -16, a: [160, 8], l: [88, 178] }, bg: p => `${cable(p.ha[0], 4)(p)}<g class="pr">${ln([60, 88], [96, 88], 4)}${ln([96, 70], [106, 70], 4)}</g>`, hold: 'bar' },
  pullup: { A: { t: 0, a: [4, 2], l: [184, 176], anchor: ['ha', 82, 14] }, B: { t: -6, a: [158, 14], l: [150, 196], anchor: ['ha', 82, 14] }, bg: () => `<g class="pr">${ln([50, 12], [120, 12], 3)}</g>` },
  hang: { A: { t: 0, a: [3, 2], l: [182, 178], anchor: ['ha', 82, 14] }, B: { t: 2, a: [4, 2], l: [180, 180], anchor: ['ha', 82, 14] }, bg: () => `<g class="pr">${ln([50, 12], [120, 12], 3)}</g>` },
  hipthrust: { A: { t: -62, a: [200, 150], l: [62, 172, 90], anchor: ['sh', 48, 70] }, B: { t: -88, a: [200, 150], l: [92, 180, 90], anchor: ['sh', 48, 70] }, bg: () => bench(14, 74, 52, 74) },
  benchdip: { A: { t: 2, a: [202, 190], l: [118, 182, 90], anchor: ['ha', 60, 70] }, B: { t: 10, a: [272, 184], l: [98, 170, 90], anchor: ['ha', 60, 70] }, bg: () => bench(22, 72, 62, 72) + `<g class="pr">${ln([24, 72], [24, 42], 4)}</g>` },
  dips: { A: { t: 8, a: [182, 180], l: [176, 205], anchor: ['ha', 84, 62] }, B: { t: 24, a: [-88, 172], l: [160, 220], anchor: ['ha', 84, 62] }, bg: () => `<g class="pr">${ln([60, 64], [110, 64], 4)}${ln([104, 64], [104, 110], 2)}</g>` },
  row: { A: { hip: [58, 92], t: 8, a: [92, 92], l: [80, 100] }, B: { hip: [58, 92], t: -4, a: [-158, 90], l: [80, 100] }, bg: p => `${cable(146, 84)(p)}<g class="pr">${ln([40, 96], [78, 96], 4)}${ln([100, 90], [104, 110], 3)}</g>` },
  facepull: { A: { hip: [64, 66], t: -2, a: [78, 80], l: [178, 182] }, B: { hip: [64, 66], t: -6, a: [-80, 30], l: [178, 182] }, bg: p => cable(150, 26)(p) },
  kbrow: { A: { hip: [64, 60], t: 72, a: [180, 180], a2: [150, 160], l: [168, 186], l2: [195, 178] }, B: { hip: [64, 60], t: 72, a: [-150, 180], a2: [150, 160], l: [168, 186], l2: [195, 178] }, hold: 'kb' },
  ringrow: { A: { t: 62, a: [8, 6], l: [-118, -118], anchor: ['ha', 112, 34] }, B: { t: 64, a: [-130, 40], l: [-116, -116], anchor: ['ha', 112, 34] }, bg: () => `<g class="pr">${ln([112, 0], [112, 30], 1.5)}</g>` },
  pushup: { A: { t: 78, a: [180, 180], l: [-102, -100, 180], anchor: ['ha', 104, 108] }, B: { t: 88, a: [-128, 156], l: [-92, -92, 180], anchor: ['ha', 104, 108] } },
  crunch: { A: { hip: [86, 84], t: -112, a: [-70, 20], l: [60, 150] }, B: { hip: [86, 84], t: -48, a: [-10, 70], l: [60, 150] }, bg: () => `<g class="pr">${ln([40, 98], [100, 82], 5)}${ln([106, 74], [112, 74], 6)}</g>` },
  floorcrunch: { A: { hip: [84, 104], t: -90, a: [-60, 30], l: [40, 145] }, B: { hip: [84, 104], t: -55, a: [-20, 60], l: [40, 145] } },
  legraise: { A: { hip: [74, 66], t: -4, a: [180, 92], l: [182, 180] }, B: { hip: [74, 66], t: -10, a: [180, 92], l: [88, 178] }, bg: () => `<g class="pr">${ln([62, 30], [62, 76], 4)}${ln([62, 46], [100, 46], 3)}</g>` },
  hanglegraise: { A: { t: 0, a: [4, 2], l: [182, 180], anchor: ['ha', 82, 14] }, B: { t: -8, a: [8, 4], l: [92, 182], anchor: ['ha', 82, 14] }, bg: () => `<g class="pr">${ln([82, 0], [82, 10], 1.5)}</g>` },
  squat: { A: { t: 2, a: [168, 20], l: [180, 180], anchor: ['ft', 92, 108] }, B: { t: 30, a: [160, 26], l: [96, 206], anchor: ['ft', 92, 108] }, hold: 'kb' },
  hack: { A: { t: -22, a: [175, 175], l: [172, 186], anchor: ['ft', 104, 104] }, B: { t: -22, a: [175, 175], l: [86, 206], anchor: ['ft', 104, 104] }, bg: () => `<g class="pr">${ln([96, 108], [120, 100], 4)}</g>` },
  lunge: { A: { t: 2, a: [180, 180], l: [178, 180], l2: [182, 180], anchor: ['ft', 96, 108] }, B: { t: 4, a: [180, 180], l: [100, 180], l2: [200, 260, 180], anchor: ['ft', 96, 108] }, hold: 'db' },
  split: { A: { t: 4, a: [180, 180], l: [150, 182], l2: [205, 255, 180], anchor: ['ft', 100, 108] }, B: { t: 10, a: [180, 180], l: [98, 186], l2: [190, 280, 180], anchor: ['ft', 100, 108] }, bg: () => `<g class="pr">${ln([24, 82], [50, 82], 5)}${ln([30, 84], [30, 110], 2)}</g>`, hold: 'db' },
  rdl: { A: { t: 2, a: [180, 180], l: [180, 180], anchor: ['ft', 88, 108] }, B: { t: 78, a: [180, 180], l: [170, 186], anchor: ['ft', 88, 108] }, hold: 'plate' },
  swing: { A: { t: 62, a: [200, 200], l: [160, 192], anchor: ['ft', 84, 108] }, B: { t: 0, a: [88, 90], l: [180, 180], anchor: ['ft', 84, 108] }, hold: 'kb' },
  legcurl: { A: { hip: [70, 82], t: -12, a: [170, 120], l: [90, 92, 0] }, B: { hip: [70, 82], t: -12, a: [170, 120], l: [90, 196, 100] }, bg: () => `<g class="pr">${ln([54, 86], [96, 86], 4)}${ln([58, 86], [54, 48], 4)}</g>` },
  legext: { A: { hip: [70, 82], t: -12, a: [170, 120], l: [90, 172] }, B: { hip: [70, 82], t: -12, a: [170, 120], l: [90, 92, 0] }, bg: () => `<g class="pr">${ln([54, 86], [96, 86], 4)}${ln([58, 86], [54, 48], 4)}</g>` },
  calf: { A: { t: 0, a: [160, 20], l: [180, 180, 100], anchor: ['ft', 92, 102] }, B: { t: 0, a: [160, 20], l: [180, 180, 135], anchor: ['ft', 92, 102] }, bg: () => `<g class="pr">${ln([80, 104], [112, 104], 4)}</g>` },
  burpee: { tall: 1, A: { t: 0, a: [2, 0], l: [180, 180], anchor: ['ft', 66, 108] }, B: { t: 78, a: [180, 180], l: [258, 260, 180], anchor: ['ft', 40, 108] } },
  jack: { front: 1, A: { arm: [10, 6], sp: 0, top: 40 }, B: { arm: [160, 12], sp: 16, top: 40 } },
  climber: { A: { t: 76, a: [180, 180], l: [258, 260, 180], l2: [258, 260, 180], anchor: ['ha', 108, 108] }, B: { t: 76, a: [180, 180], l: [125, 220, 180], l2: [258, 260, 180], anchor: ['ha', 108, 108] } },
  squatjump: { tall: 1, A: { t: 30, a: [150, 160], l: [96, 206], anchor: ['ft', 92, 108] }, B: { t: 0, a: [-4, -2], l: [180, 180, 150], anchor: ['ft', 92, 98] } },
  airsquat: { A: { t: 2, a: [178, 178], l: [180, 180], anchor: ['ft', 92, 108] }, B: { t: 30, a: [88, 90], l: [96, 206], anchor: ['ft', 92, 108] } },
  plank: { A: { t: 84, a: [180, 90], l: [264, 266, 180], anchor: ['el', 104, 108] }, B: { t: 86, a: [180, 90], l: [266, 268, 180], anchor: ['el', 104, 108] } },
  thruster: { tall: 1, A: { t: 30, a: [160, 26], l: [96, 206], anchor: ['ft', 92, 108] }, B: { t: 0, a: [4, 2], l: [180, 180], anchor: ['ft', 92, 108] }, hold: 'kb' },
  wallsit: { A: { t: 0, a: [180, 180], l: [90, 180], anchor: ['ft', 92, 108] }, B: { t: 0, a: [180, 180], l: [92, 181], anchor: ['ft', 92, 108] }, bg: () => `<g class="pr">${ln([58, 20], [58, 110], 4)}</g>` }
};

const SVGNS = 'http://www.w3.org/2000/svg';
function draw(svg, key, t) {
  const pat = PAT[key]; if (!pat) return;
  const P = lerpP(pat.A, pat.B, t);
  let p, body;
  if (pat.front) {
    p = front(P);
    const nk = [p.hip[0], (p.shL[1] + p.head[1]) / 2 + 3];
    body = limbArm(p.shL, p.elL, p.haL) + limbArm(p.shR, p.elR, p.haR)
      + limbLeg([p.hip[0] - 5, p.hip[1]], p.knL, p.ftL, null) + limbLeg([p.hip[0] + 5, p.hip[1]], p.knR, p.ftR, null)
      + `<path d="M${p.shL[0] - 2},${p.shL[1] - 2} L${p.shR[0] + 2},${p.shR[1] - 2} L${p.hip[0] + 9},${p.hip[1]} L${p.hip[0] - 9},${p.hip[1]} Z" class="fsf" stroke-linejoin="round" stroke-width="6"/>`
      + `<path d="M${p.hip[0] - 10},${p.hip[1] - 2} L${p.hip[0] + 10},${p.hip[1] - 2} L${p.hip[0] + 11},${p.hip[1] + 7} L${p.hip[0] - 11},${p.hip[1] + 7} Z" class="fpf" stroke-linejoin="round" stroke-width="3"/>`
      + ln(nk, [p.head[0], p.head[1] + 4], W.neck, 1, 'fk')
      + `<circle cx="${p.head[0]}" cy="${p.head[1]}" r="${L.head + 1.2}" class="fkf"/><path d="M${p.head[0] - L.head - 1.2},${p.head[1]} A${L.head + 1.2},${L.head + 1.2} 0 0 1 ${p.head[0] + L.head + 1.2},${p.head[1]} Q${p.head[0]},${p.head[1] - 4} ${p.head[0] - L.head - 1.2},${p.head[1]}Z" class="fh"/>`;
  } else {
    p = side(P);
    const dir = (pat.face || 1);
    const torsoMid = lerp2(p.hip, p.sh, 0.5);
    body = limbArm(p.sh, p.el2, p.ha2, 1) + limbLeg(p.hip, p.kn2, p.an2, p.ft2, 1)
      + ln(p.hip, p.sh, W.torso, 1, 'fs') + ln(p.hip, lerp2(p.hip, p.sh, 0.22), W.torso + 1, 1, 'fp') + ln(torsoMid, p.sh, W.torso - 1, 1, 'fs')
      + limbLeg(p.hip, p.kn, p.an, p.ft) + headSide(p.sh, p.head, dir) + limbArm(p.sh, p.el, p.ha);
  }
  svg.setAttribute('viewBox', pat.tall ? '-10 -18 180 134' : '0 0 160 116');
  svg.innerHTML = `<line x1="-10" y1="110" x2="170" y2="110" class="gr"/>${pat.bg ? pat.bg(p) : ''}<g class="bd">${body}${hlOverlay(key, p).replace('<g class="hlg">', `<g class="hlg" style="opacity:${(0.35 + 0.55 * t).toFixed(2)}">`)}</g>${pat.hold && PROPS[pat.hold] ? PROPS[pat.hold](p) : ''}`;
}
const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
/* Ablauf wie im Training: Start halten · kraftvoll (1 Sek.) · oben kurz halten · kontrolliert zurück (2–3 Sek.).
   Unter der Figur: Phase als Text und ein Tempo-Balken. */
function play(svg, key, lbl) {
  if (!PAT[key]) return;
  const T = [600, 1000, 500, 2400], tot = T.reduce((a, b) => a + b), names = ['Startposition', '▲ Kraftvoll · 1 Sek.', '● Kurz halten', '▼ Kontrolliert zurück · 2–3 Sek.'];
  const t0 = performance.now(), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bar = null, txt = lbl;
  if (lbl && !lbl.querySelector('.tb')) { lbl.innerHTML = '<span class="tt">&nbsp;</span><span class="tb"><i></i></span>'; }
  if (lbl) { txt = lbl.querySelector('.tt'); bar = lbl.querySelector('.tb i'); }
  let lastPh = -1;
  const tick = now => {
    if (!svg.isConnected) return;
    let x = (now - t0) % tot, t, ph;
    if (reduced) { t = Math.floor((now - t0) / 2000) % 2; ph = t ? 2 : 0; x = 0; }
    else if (x < T[0]) { t = 0; ph = 0; }
    else if (x < T[0] + T[1]) { t = ease((x - T[0]) / T[1]); ph = 1; }
    else if (x < T[0] + T[1] + T[2]) { t = 1; ph = 2; }
    else { t = 1 - ease((x - T[0] - T[1] - T[2]) / T[3]); ph = 3; }
    draw(svg, key, t);
    if (txt && ph !== lastPh) { txt.textContent = names[ph]; lastPh = ph; }
    if (bar) bar.style.width = (x / tot * 100).toFixed(1) + '%';
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
/* Zielmuskeln je Bewegung: Segmente, die leuchten (ua Oberarm, fa Unterarm, torso Rumpf, th Oberschenkel, sh Unterschenkel, glute Po) */
const MUS = {
  bench: ['torso ua', 'Brust · Trizeps · vordere Schulter'], floorpress: ['torso ua', 'Brust · Trizeps'], incline: ['torso ua', 'obere Brust · vordere Schulter'],
  ohp: ['ua', 'Schultern · Trizeps'], lateral: ['ua', 'seitliche Schulter'], cross: ['torso', 'Brust'], pushdown: ['ua', 'Trizeps'], ohtri: ['ua', 'Trizeps'],
  curl: ['ua fa', 'Bizeps'], latpull: ['torso ua', 'breiter Rücken · Bizeps'], pullup: ['torso ua', 'breiter Rücken · Bizeps'], hang: ['fa', 'Griffkraft · Schultern'],
  benchdip: ['ua', 'Trizeps · Brust'], dips: ['torso ua', 'Brust · Trizeps'], row: ['torso ua', 'oberer Rücken · Bizeps'], facepull: ['ua', 'hintere Schulter · oberer Rücken'],
  kbrow: ['torso ua', 'Rücken · Bizeps'], ringrow: ['torso ua', 'Rücken · Bizeps'], pushup: ['torso ua', 'Brust · Trizeps · Rumpf'],
  crunch: ['torso', 'gerade Bauchmuskeln'], floorcrunch: ['torso', 'gerade Bauchmuskeln'], legraise: ['torso th', 'unterer Bauch · Hüftbeuger'], hanglegraise: ['torso th', 'unterer Bauch'],
  squat: ['th glute', 'Oberschenkel vorn · Po'], hack: ['th glute', 'Oberschenkel vorn · Po'], lunge: ['th glute', 'Oberschenkel · Po'], split: ['th glute', 'Oberschenkel · Po'],
  rdl: ['th glute torso', 'hintere Oberschenkel · Po · unterer Rücken'], swing: ['glute th torso', 'Po · hintere Oberschenkel · Rumpf'], legcurl: ['th', 'hintere Oberschenkel'],
  legext: ['th', 'Oberschenkel vorn'], calf: ['sh', 'Waden'], burpee: ['th torso ua', 'Ganzkörper · Puls'], jack: ['th ua', 'Ganzkörper · Puls'], climber: ['torso th', 'Rumpf · Hüftbeuger · Puls'],
  squatjump: ['th glute sh', 'Beine · Sprungkraft'], airsquat: ['th glute', 'Oberschenkel · Po'], plank: ['torso', 'Rumpf'], thruster: ['th ua', 'Beine · Schultern'], wallsit: ['th', 'Oberschenkel vorn'],
  hipthrust: ['glute th', 'Po · hintere Oberschenkel']
};
function hlOverlay(key, p) {
  const m = MUS[key]; if (!m || !p) return '';
  const on = new Set(m[0].split(' ')), o = [];
  const seg = (q, r, w) => o.push(ln(q, r, w, 1, 'hl'));
  if (p.front) {
    if (on.has('ua')) { seg(p.shL, p.elL, W.ua - 2); seg(p.shR, p.elR, W.ua - 2); }
    if (on.has('fa')) { seg(p.elL, p.haL, W.fa - 2); seg(p.elR, p.haR, W.fa - 2); }
    if (on.has('th')) { seg([p.hip[0] - 5, p.hip[1]], p.knL, W.th - 3); seg([p.hip[0] + 5, p.hip[1]], p.knR, W.th - 3); }
    if (on.has('torso')) seg([p.hip[0], p.hip[1] - 3], [p.hip[0], p.shL[1] + 4], W.torso - 3);
    return `<g class="hlg">${o.join('')}</g>`;
  }
  if (on.has('ua')) seg(p.sh, p.el, W.ua - 2);
  if (on.has('fa')) seg(p.el, p.ha, W.fa - 2);
  if (on.has('torso')) seg(lerp2(p.hip, p.sh, 0.15), lerp2(p.hip, p.sh, 0.9), W.torso - 4);
  if (on.has('th')) seg(p.hip, p.kn, W.th - 3);
  if (on.has('sh')) seg(lerp2(p.kn, p.an, 0.15), p.an, W.sh - 2);
  if (on.has('glute')) o.push(`<circle cx="${p.hip[0].toFixed(1)}" cy="${p.hip[1].toFixed(1)}" r="6.5" class="hlf"/>`);
  return `<g class="hlg">${o.join('')}</g>`;
}
window.FITANIM = { play, draw, has: k => !!PAT[k], keys: Object.keys(PAT), mus: k => (MUS[k] || [])[1] || '' };
})();
