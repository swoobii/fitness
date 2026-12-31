/* Fitness-Begleiter · App-Logik. Daten liegen nur im localStorage dieses Geräts. */
(() => {
'use strict';
const VERSION = '2026-12-31.4';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const dayNum = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const fromNum = n => { const d = new Date(n * 864e5); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); };
const today = () => ymd(new Date());
const wd = s => (new Date(dayNum(s) * 864e5).getUTCDay() + 6) % 7; // 0 = Montag
const addD = (s, n) => fromNum(dayNum(s) + n);
const monday = s => addD(s, -wd(s));
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const WDL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const nf = (n, d = 1) => Number(n).toLocaleString('de-DE', { maximumFractionDigits: d });
const kc = n => Math.round(n).toLocaleString('de-DE');
const dLong = s => { const [y, m, d] = s.split('-').map(Number); return WDL[wd(s)] + ', ' + d + '. ' + MON[m - 1]; };
const dShort = s => { const [, m, d] = s.split('-').map(Number); return d + '.' + m + '.'; };
const roundTo = (x, inc) => inc ? Math.round(x / inc) * inc : x;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const P = FIT.PROFILE, T = FIT.TARGETS;
const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');

/* ---------- Zustand ---------- */
const KEY = 'fit-v1';
let S;
function blank() {
  return {
    v: 1,
    set: { kcalTrain: T.kcalTrain, kcalRest: T.kcalRest, protein: T.protein, weighDay: P.weighDay, goal: +(P.startWeight - P.goalLoss).toFixed(1), start: P.start, supOff: {}, theme: 'dark', home: false, fokus: true, wake: '07:00', water: 2500, bonus: { push: 300, pull: 300, legs: 400, home: 150, run: 10, other: 6 } },
    sess: null, prog: {}, wo: [], food: {}, myFoods: [], fav: {}, day: {}, wt: {}, fest: {}, pause: null,
    reduceNext: false, intol: {}, fokus: {}, sleep: {}, park: {}, mplan: {}, shop: {}, water: {}, ms: {}, onb: 0, bk: 0, rev: {}, homeIdx: 0, cur: null
  };
}
function load(o) {
  const b = blank(); o = o || {};
  S = Object.assign(b, o);
  S.set = Object.assign(blank().set, o.set || {});
  if (!S.set.supOff || typeof S.set.supOff !== 'object') S.set.supOff = {};
  S.set.bonus = Object.assign({ push: 300, pull: 300, legs: 400, home: 150, run: 10, other: 6 }, S.set.bonus || {});
  for (const k of ['prog', 'food', 'fav', 'day', 'wt', 'fest', 'ms', 'rev', 'fokus', 'sleep', 'park', 'mplan', 'shop', 'water']) if (!S[k] || typeof S[k] !== 'object') S[k] = {};
  for (const k of ['wo', 'myFoods']) if (!Array.isArray(S[k])) S[k] = [];
  if (!S.sess) {
    S.sess = {};
    for (const [k, v] of Object.entries(FIT.SESSIONS)) S.sess[k] = v.ex.map(e => JSON.parse(JSON.stringify(e)));
  }
  // Plan-Update: Übungsliste und Reihenfolge aus data.js übernehmen. Eigene Gewichte, Pausen und selbst angelegte Übungen bleiben.
  if ((S.planV || 1) < (FIT.PLAN_V || 1)) {
    const all = {}; for (const k of FIT.ROTATION) for (const e of S.sess[k] || []) all[e.id] = e;
    const fitIds = new Set(Object.values(FIT.SESSIONS).flatMap(v => v.ex.map(e => e.id))), dropped = new Set(['latengP', 'latmasch', 'kreuz', 'crunch', 'dips', 'curlsch', 'goblet']);
    for (const [k, v] of Object.entries(FIT.SESSIONS)) {
      const own = (S.sess[k] || []).filter(e => !fitIds.has(e.id) && !dropped.has(e.id));
      S.sess[k] = v.ex.map(f => all[f.id] ? { ...JSON.parse(JSON.stringify(f)), rest: all[f.id].rest || f.rest } : JSON.parse(JSON.stringify(f))).concat(own);
    }
    S.planV = FIT.PLAN_V;
  }
  for (const k of FIT.ROTATION) for (const e of S.sess[k]) initProg(e);
  // Home-Varianten (Übungsname für daheim) immer aus data.js übernehmen; Gewichte und Fortschritt bleiben unberührt
  for (const [k, v] of Object.entries(FIT.SESSIONS)) for (const e of (S.sess[k] || [])) { const f = v.ex.find(x => x.id === e.id); if (f && f.home) e.home = JSON.parse(JSON.stringify(f.home)); }
  if ((S.restV || 1) < (FIT.REST_V || 1)) { for (const k of FIT.ROTATION) for (const e of S.sess[k]) if (FIT.REST[e.id]) e.rest = FIT.REST[e.id]; S.restV = FIT.REST_V; }
  if (!Array.isArray(S.shopX)) S.shopX = [];
}
function initProg(e) {
  if (S.prog[e.id]) return;
  // Wiedereinstieg nach der Erkältung: 90 % der alten Gewichte
  const fresh = ['brustrud', 'curlsch', 'hipthrust'].includes(e.id);
  S.prog[e.id] = { w: e.kind === 'w' ? roundTo(e.w * (fresh ? 1 : 0.9), e.inc || 2.5) : 0, t: e.lo, st: 0, base: e.w };
}
try { const raw = localStorage.getItem(KEY); load(raw ? JSON.parse(raw) : null); } catch (e) { load(null); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Speichern fehlgeschlagen: Speicher voll?'); } };

if (S.set.home && S.set.homeDay !== today()) S.set.home = false; // „Heute daheim“ gilt nur für den Tag
if (wd(today()) < 5) S.set.planThis = false;

/* ---------- Kalender & Phasen ---------- */
const weekNo = d => Math.floor((dayNum(d) - dayNum(S.set.start)) / 7) + 1;
const DELOAD = [7, 13, 19, 25];
const isDeload = d => DELOAD.includes(weekNo(d));
const phaseName = d => { const w = weekNo(d); if (w < 1) return 'Vorbereitung'; if (w <= 2) return 'Wiedereinstieg'; if (isDeload(d)) return 'Entlastungswoche'; return 'Aufbau'; };
const weeksLeft = () => Math.max(0, Math.ceil((dayNum(P.summer) - dayNum(today())) / 7));
const runPhase = d => FIT.RUN_PHASES.find(p => d >= p.from && d <= p.to) || FIT.RUN_PHASES[FIT.RUN_PHASES.length - 1];
const fest = d => S.fest[d] || FIT.FESTTAGE[d] || null;
const isSick = d => { const p = S.pause; return !!(p && d >= p.from && (!p.to || d <= p.to)); };
const woOn = d => S.wo.filter(w => w.date === d);
const GYM = ['push', 'pull', 'legs'];
const isStrength = w => GYM.includes(w.type) || w.type === 'home';
function weekWos(d) { const m = monday(d), e = addD(m, 6); return S.wo.filter(w => w.date >= m && w.date <= e); }
/* Reihenfolge der Studio-Einheiten: zuerst die, die am längsten her ist (Push → Pull → Beine).
   Beine nie am Tag vor dem langen Lauf: dann wird getauscht, Beine kommen beim nächsten Termin. */
function gymOrder(before) {
  const last = k => { for (let i = S.wo.length - 1; i >= 0; i--) { const w = S.wo[i]; if (w.type === k && (!before || w.date < before)) return w.date; } return ''; };
  return FIT.ROTATION.map((k, i) => ({ k, d: last(k), i })).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.i - b.i).map(x => x.k);
}
function nextGym(d) {
  const o = gymOrder(d);
  if (d && o[0] === 'legs' && longRunTomorrow(d)) return o[1];
  return o[0];
}
function longRunTomorrow(d) { const t = addD(d, 1); return slotFor(t) === 'run2' && runPhase(t).perWeek >= 2; }
function slotFor(d) {
  let slot = FIT.WEEK[wd(d)].slot;
  if (slot === 'rest' && runPhase(d).perWeek >= 2) slot = 'run2';
  return slot;
}
/* Was steht heute an? Verpasstes rutscht weiter statt „verpasst“ zu zählen. */
function planFor(d) {
  if (isSick(d)) return { kind: 'sick' };
  const ww = weekWos(d).filter(w => w.date < d);
  const gymDone = ww.filter(w => GYM.includes(w.type)).length;
  const runDone = ww.filter(w => w.type === 'run').length;
  let restGymSlots = 0;
  for (let i = wd(d) + 1; i < 7; i++) if (['gym'].includes(FIT.WEEK[i].slot)) restGymSlots++;
  const slot = slotFor(d);
  const need = Math.max(0, 3 - gymDone);
  if (slot === 'gym') return need > 0 ? { kind: 'gym', s: nextGym(d), swap: nextGym(d) !== gymOrder(d)[0] } : { kind: 'rest', why: '3 Studio-Einheiten sind schon geschafft.' };
  if (slot === 'flex' && fest(d)) return { kind: 'rest', why: fest(d) + ': genieß den Tag.' };
  if (slot === 'flex') return need > restGymSlots ? { kind: 'gym', s: nextGym(d), flex: 1 } : { kind: 'rest', why: 'Ausweichtag: frei, außer du willst etwas nachholen.' };
  if (slot === 'run') return { kind: 'run', rt: 'easy', min: runPhase(d).easy };
  if (slot === 'run2') return runDone >= runPhase(d).perWeek ? { kind: 'rest' } : { kind: 'run', rt: 'long', min: longRunMin(d) };
  if (slot === 'home' && S.day[d] && S.day[d].skipHome) return { kind: 'rest', why: 'Mittags-Zirkel heute ausgelassen.' };
  if (slot === 'home') {
    let c = FIT.HOME[S.homeIdx % FIT.HOME.length];
    const legsYday = woOn(addD(d, -1)).some(w => w.type === 'legs');
    if (legsYday && c.id === 'C') c = FIT.HOME[(S.homeIdx + 1) % FIT.HOME.length];
    return { kind: 'home', c, why: legsYday ? 'Gestern Beine: heute ein Zirkel ohne Beinfokus.' : '' };
  }
  if (need > 0 && wd(d) === 6) return { kind: 'gym', s: nextGym(d), flex: 1, opt: 1 };
  return { kind: 'rest' };
}
function longRunMin(d) {
  const ph = runPhase(d); if (!ph.long) return ph.easy;
  const w = Math.floor((dayNum(d) - dayNum(ph.from)) / 7);
  const m = Math.min(ph.long[1], ph.long[0] + w * 5);
  return [m, m];
}
/* Kalorienziel = Grundbedarf ohne Training + Zuschlag je nach tatsächlichem (bzw. heute noch geplantem) Training */
function woBonus(w) {
  const B = S.set.bonus;
  if (GYM.includes(w.type)) return Math.round((B[w.type] || 300) * (w.home ? 0.7 : 1));
  if (w.type === 'run') return Math.round((w.min || 0) * B.run);
  if (w.type === 'home') return w.dur ? clamp(Math.round(w.dur * 8), B.home, 400) : B.home; // ca. 8 kcal pro Minute Zirkel
  return Math.round((w.dur || 30) * B.other);
}
const WO_LBL = { push: 'Push', pull: 'Pull', legs: 'Beine', run: 'Lauf', home: 'Home-Training', other: 'Training' };
function kcalInfo(d) {
  const done = woOn(d).map(w => ({ t: w.type === 'run' ? `Lauf ${w.min} Min.` : w.name || WO_LBL[w.type] || 'Training', k: woBonus(w) }));
  let planned = null;
  if (d === today() && !(S.day[d] && S.day[d].closed)) {
    const p = planFor(d), B = S.set.bonus;
    if (p.kind === 'gym' && !woOn(d).some(w => GYM.includes(w.type))) planned = { t: FIT.SESSIONS[p.s].name.split(' ·')[0], k: Math.round((B[p.s] || 300) * (S.set.home ? 0.7 : 1)) };
    if (p.kind === 'run' && !woOn(d).some(w => w.type === 'run')) planned = { t: 'Lauf', k: Math.round((p.min[0] + p.min[1]) / 2 * B.run) };
    if (p.kind === 'home' && !woOn(d).some(w => w.type === 'home')) planned = { t: 'Home-Workout', k: clamp(Math.round(p.c.dur * 8), B.home, 400) };
  }
  // Trainings-Bonus zählt erst, wenn das Training gespeichert ist. Geplantes wird nur als Vorschau gezeigt.
  const total = S.set.kcalRest + done.reduce((a, x) => a + x.k, 0);
  return { base: S.set.kcalRest, done, planned, total };
}
const kcalTarget = d => kcalInfo(d).total;
/* Tagesbewertung: im Rahmen, wenn kcal ±10 % und Eiweiß mindestens 90 % des Ziels */
const RANGE = { kLo: 0.9, kHi: 1.1, p: 0.9 };
function dayEval(d) {
  const t = dayTot(d), kt = kcalTarget(d);
  const kLo = Math.round(kt * RANGE.kLo / 10) * 10, kHi = Math.round(kt * RANGE.kHi / 10) * 10, pMin = Math.round(S.set.protein * RANGE.p);
  const inK = t.k >= kLo && t.k <= kHi, inP = t.p >= pMin;
  return { t, kt, kLo, kHi, pMin, inK, inP, ok: inK && inP && t.n > 0, closed: !!(S.day[d] && S.day[d].closed) };
}
function evalText(e) {
  if (e.ok) return 'Im Rahmen ✓ Kalorien und Eiweiß passen.';
  const parts = [];
  if (e.t.k > e.kHi) parts.push(`${kc(e.t.k - e.kHi)} kcal über dem Rahmen`);
  if (e.t.k < e.kLo) parts.push(`${kc(e.kLo - e.t.k)} kcal unter dem Rahmen`);
  if (!e.inP) parts.push(`${e.pMin - Math.round(e.t.p)} g Eiweiß zu wenig`);
  return parts.join(', ') + '. Kein Drama, morgen ist ein neuer Tag.';
}

/* ---------- Essen ---------- */
const allFoods = () => [...FIT.FOODS, ...FIT.RECIPES.map(r => ({ ...r, c: 'ab', rec: 1 })), ...S.myFoods];
const foodById = id => { const a = (FIT.FOOD_ALIAS || {})[id] || id; return allFoods().find(f => f.id === a); };
const dayFood = d => S.food[d] || [];
function dayTot(d) {
  let k = 0, p = 0, g = 0;
  for (const f of dayFood(d)) { k += f.k * f.x; p += f.p * f.x; if (f.g) g += f.k * f.x; }
  return { k, p, g, n: dayFood(d).length };
}
function weekFood(d) {
  const m = monday(d); let budget = 0, g = 0, tot = 0, protDays = 0, logged = 0;
  for (let i = 0; i < 7; i++) {
    const x = addD(m, i); if (fest(x)) continue;
    budget += kcalTarget(x) * T.genussShare;
    const t = dayTot(x); g += t.g; tot += t.k;
    if (t.n) { logged++; if (t.p >= S.set.protein * RANGE.p) protDays++; }
  }
  return { budget, g, tot, quote: tot ? 1 - g / tot : null, protDays, logged };
}
/* Bestandteile: jedes Gericht besteht aus Teilen mit Menge; kcal/Eiweiß skalieren mit der Menge. */
const UNIT_STEP = (u, b) => u === 'g' ? (b >= 100 ? 25 : 10) : u === 'ml' ? (b > 150 ? 50 : 25) : u === 'Portion' || u === 'EL' ? 0.5 : (b < 1 ? 0.5 : 1);
const mkPart = (n, base, unit, k, p, amt) => ({ n, base, unit, k, p, amt: amt ?? base });
function partsOf(f) {
  const P = FIT.PARTS[f.id];
  if (P) return P.map(a => mkPart(...a));
  if (f.parts) return f.parts.map(x => ({ ...x }));
  const m = String(f.n).match(/(\d+)\s*(g|ml)\b/);
  return [m ? mkPart(f.n.replace(/\s*\(?\d+\s*(g|ml)\)?/, '').trim() || f.n, +m[1], m[2], f.k, f.p) : mkPart(f.n, 1, 'Portion', f.k, f.p)];
}
const partKP = x => ({ k: x.k * x.amt / x.base, p: x.p * x.amt / x.base });
function sumParts(L) { let k = 0, p = 0; for (const x of L) { const v = partKP(x); k += v.k; p += v.p; } return { k: Math.round(k), p: Math.round(p) }; }
const fmtAmt = x => nf(x.amt) + ' ' + (x.unit === 'Stück' || x.unit === 'Portion' || x.unit === 'Scheibe' || x.unit === 'Tasse' ? (x.amt === 1 ? x.unit : ({ Stück: 'Stück', Portion: 'Portionen', Scheibe: 'Scheiben', Tasse: 'Tassen' })[x.unit]) : x.unit);
// Katalogwerte an die Summe der Bestandteile angleichen, damit Liste und Eintrag übereinstimmen
for (const f of [...FIT.FOODS, ...FIT.RECIPES]) if (FIT.PARTS[f.id]) Object.assign(f, sumParts(partsOf(f)));
function addFood(d, f, x = 1) {
  const parts = partsOf(f), kp = sumParts(parts);
  (S.food[d] = S.food[d] || []).push({ id: f.id, n: f.n, k: kp.k, p: kp.p, parts, g: f.g ? 1 : 0, x, t: Date.now(), ...(f.bk ? { c: f.c } : {}) });
  S.fav[f.id] = (S.fav[f.id] || 0) + 1;
  save();
}

/* Eiweiß-Lücke: passende Kombinationen für den Rest des Tages */
const GAP_SNACKS = ['skyr', 'quark', 'huett', 'whey', 'iso', 'pudding', 'eier', 'edamame'];
function proteinGap(d) {
  const t = dayTot(d), gap = Math.round(S.set.protein - t.p), left = kcalTarget(d) - t.k;
  if (gap < 10) return null;
  const hadDinner = dayFood(d).some(f => { const x = foodById(f.id); return f.c === 'ab' || (x && x.c === 'ab'); });
  const planned = (S.mplan[monday(d)] || {}).r || [];
  const dinners = hadDinner ? [] : FIT.RECIPES.map(r => ({ ...r, c: 'ab' }));
  const snacks = GAP_SNACKS.map(foodById).filter(Boolean).filter(f => !(S.intol || {})[f.id]);
  const combos = [];
  for (const a of dinners) { combos.push([a]); for (const b of snacks) combos.push([a, b]); }
  for (const a of snacks) { combos.push([a]); for (const b of snacks) if (a.id < b.id) combos.push([a, b]); }
  const score = c => {
    const p = c.reduce((s, x) => s + x.p, 0), k = c.reduce((s, x) => s + x.k, 0);
    let sc = Math.min(p, gap) / gap * 100 - Math.max(0, p - gap - 15) * 0.5 - Math.max(0, k - left - 100) * 0.15 - k * 0.01 - (c.length - 1) * 4;
    if (c.some(x => planned.includes(x.id))) sc += 12;
    if (!hadDinner && !c.some(x => x.c === 'ab')) sc -= 30;
    return { c, p, k, sc };
  };
  const ranked = combos.map(score).sort((x, y) => y.sc - x.sc);
  const out = [], seen = new Set();
  for (const r of ranked) { const key = r.c[0].id; if (seen.has(key)) continue; seen.add(key); out.push(r); if (out.length >= 3) break; }
  return { gap, left, hadDinner, sug: out };
}
/* Darm-Plus: drei Tagesziele, nur automatisch aus den Einträgen erkannt. Offene Ziele erscheinen als Vorschlag, nicht als Pflicht. */
let GUT_PLANTS = null;
function gutPlants() {
  if (GUT_PLANTS) return GUT_PLANTS;
  const words = new Set(FIT.GUT.plants.map(norm));
  for (const g of FIT.BUILDER) if (g.id === 'veg' || g.id === 'obst') for (const it of g.items) { const w = norm(it[0].replace(/ \(.*\)$/, '').split(/[ /&,-]/)[0]); if (w.length > 3) words.add(w); }
  return (GUT_PLANTS = [...words]);
}
function gutAuto(d) {
  const names = dayFood(d).flatMap(f => [f.n, ...((f.parts || partsOf(f) || []).map(x => x.n))]).map(n => norm(String(n)));
  const r = {};
  for (const g of FIT.GUT.goals) if (g.kw) r[g.id] = names.some(n => g.kw.some(k => n.includes(norm(k))));
  // Bunt: mindestens 3 verschiedene Gemüse- oder Obstsorten am Tag
  const P = gutPlants(), hit = new Set();
  for (const n of names) for (const w of P) if (n.includes(w)) hit.add(w);
  r.c = hit.size >= 3; r.cn = hit.size;
  return r;
}
function renderGut(d) {
  const r = gutAuto(d), n = FIT.GUT.goals.filter(g => r[g.id]).length;
  const wk = Array.from({ length: 7 }, (_, i) => addD(d, -6 + i)).map(x => { const a = gutAuto(x); return FIT.GUT.goals.filter(g => a[g.id]).length; });
  const open = FIT.GUT.goals.filter(g => !r[g.id]);
  $('#gutCard').innerHTML = `<div class="row sb"><h2>Darm-Plus</h2><span class="pill ${n === 3 ? 'ok' : ''}">${n} von 3</span></div>
   <div style="display:grid;gap:8px;margin-top:10px">${FIT.GUT.goals.map(g => `<div class="gutb ${r[g.id] ? 'on' : ''}"><i>${r[g.id] ? '✓' : ''}</i><span><b>${esc(g.t)}</b><span class="tiny">${r[g.id] ? 'erledigt' + (g.id === 'c' ? ` · ${r.cn} Sorten` : '') : (g.id === 'c' && r.cn ? `noch offen · ${r.cn} von 3 Sorten · ` : 'noch offen · ') + esc(g.s)}</span></span></div>`).join('')}</div>
   ${open.length && d === today() ? `<p class="tiny" style="margin-top:10px">${esc(open.map(g => g.idea).join(' '))}</p>` : ''}
   <div class="row sb" style="margin-top:10px"><span class="tiny">Letzte 7 Tage</span><span class="gutwk">${wk.map(v => `<i style="opacity:${0.25 + v * 0.25}"></i>`).join('')}</span></div>
   <details style="margin-top:8px"><summary class="tiny" style="cursor:pointer;padding:6px 0">Tipps für einen gesunden Darm</summary>${FIT.GUT.tips.map(([t, x]) => `<p style="font-size:14px;margin:8px 0 0"><b>${esc(t)}.</b> ${esc(x)}</p>`).join('')}</details>
   <p class="tiny" style="margin-top:6px">Wird automatisch aus deinen Einträgen erkannt.</p>`;
}
/* Mahlzeiten: aus der Eintragszeit abgeleitet, im Bearbeiten-Dialog änderbar (Feld m) */
const MEALS = [['f', 'Frühstück'], ['m', 'Mittag'], ['s', 'Snacks'], ['a', 'Abend'], ['x', 'Ohne Zuordnung']];
function mealOf(f) {
  if (f.m && MEALS.some(([k]) => k === f.m)) return f.m;
  if (!f.t) return 'x';
  const dt = new Date(f.t), h = dt.getHours() + dt.getMinutes() / 60;
  return h < 4 ? 'a' : h < 10.5 ? 'f' : h < 14.5 ? 'm' : h < 17 ? 's' : 'a';
}
function gapCompact(d) {
  const g = proteinGap(d); if (!g || !g.sug.length) return '';
  const sx = s => `<div class="row sb" style="margin-top:10px;flex-wrap:nowrap"><span style="font-size:14px">${s.c.map(x => esc(x.n.split(':')[0])).join(' + ')} <span class="tiny">· +${s.p} g · ${kc(s.k)} kcal</span></span><button class="btn sm" data-gapadd="${s.c.map(x => x.id).join(',')}" style="flex:none">Eintragen</button></div>`;
  return `<div class="gapl"><b>Noch ${g.gap} g Eiweiß.</b> <span class="mute">${g.hadDinner ? 'Ein Snack schließt die Lücke:' : 'Passt zum Abendessen:'}</span>${sx(g.sug[0])}${g.sug.length > 1 ? `<details style="margin-top:6px"><summary class="tiny" style="cursor:pointer;padding:6px 0">Weitere Vorschläge</summary>${g.sug.slice(1).map(sx).join('')}</details>` : ''}</div>`;
}
function gapHTML(d) {
  const g = proteinGap(d); if (!g) return '';
  return `<div class="banner" style="margin:10px 0 0"><b>Dir fehlen heute noch ${g.gap} g Eiweiß.</b> ${g.hadDinner ? 'Mit einem Snack aufholen:' : 'Passende Kombis fürs Abendessen:'}
  ${g.sug.map(s => `<div class="row sb" style="margin-top:8px;flex-wrap:nowrap"><span style="font-size:14px">${s.c.map(x => esc(x.n.split(':')[0])).join(' + ')} <span class="tiny">· +${s.p} g · ${kc(s.k)} kcal${s.p < g.gap - 10 ? ` · danach fehlen noch ${g.gap - s.p} g` : ''}</span></span><button class="btn sm" data-gapadd="${s.c.map(x => x.id).join(',')}" style="flex:none">Eintragen</button></div>`).join('')}</div>`;
}

/* Wochen-Essensplan + Einkaufsliste */
const PANTRY = /salz|pfeffer|gewürz|kreuzkümmel|paprika \(|oregano|zimt|currypaste|sojasauce|senf|brühe|öl\b|olivenöl|sesamöl|leinöl|erdnussmus|speisestärke|backkakao|dill|knoblauch|ingwer|salsa|tomatensauce|zitrone/i;
function planWeek() { const d = today(); return wd(d) >= 5 && !S.set.planThis ? addD(monday(d), 7) : monday(d); }
function shopList(m) {
  const P = S.mplan[m] || { r: [], n: 2 }, n = P.n || 2, map = new Map();
  for (const id of P.r || []) {
    const r = FIT.RECIPES.find(x => x.id === id); if (!r) continue;
    for (const raw of r.ing) for (let part of raw.split(/,\s*/)) {
      part = part.replace(/^dazu\s+/i, '').trim(); if (!part) continue;
      const mm = part.match(/^(\d+(?:[.,]\d+)?|½|¼)\s*(g|ml|EL|TL|Dose|Dosen|Scheibe|Scheiben|Stange|Stück)?\s+(.+)$/);
      let q = null, u = '', name = part;
      if (mm) { q = mm[1] === '½' ? 0.5 : mm[1] === '¼' ? 0.25 : parseFloat(mm[1].replace(',', '.')); u = (mm[2] || '').replace(/^Scheiben$/, 'Scheibe').replace(/^Dosen$/, 'Dose'); name = mm[3]; }
      const clean = name.replace(/\s*\(.*?\)\s*/g, ' ').trim();
      const key = clean.toLowerCase() + '|' + u;
      const e = map.get(key) || { name: clean, u, q: 0, hasQ: false, rec: new Set() };
      if (q != null) { e.q += q * n; e.hasQ = true; }
      e.rec.add(r.n); map.set(key, e);
    }
  }
  const PL = { Dose: 'Dosen', Scheibe: 'Scheiben', Stange: 'Stangen' };
  const fmt = e => { let q = e.q, u = e.u; if (u === 'g' && q >= 1000) { q /= 1000; u = 'kg'; } if (u === 'ml' && q >= 1000) { q /= 1000; u = 'l'; } if (q > 1 && PL[u]) u = PL[u]; return nf(q, 1) + (u ? ' ' + u : '') + ' '; };
  const items = [...map.entries()].map(([k, e]) => ({ k, label: (e.hasQ ? fmt(e) : '') + e.name, pantry: PANTRY.test(e.name) }));
  items.sort((a, b) => a.pantry - b.pantry || a.label.localeCompare(b.label, 'de'));
  return items;
}

/* ---------- Gewicht ---------- */
function wtSeries() { return Object.entries(S.wt).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([d, v]) => ({ d, v })); }
function wtTrend() {
  const s = wtSeries(); let e = null;
  return s.map(p => { e = e == null ? p.v : e + 0.35 * (p.v - e); return { d: p.d, v: p.v, t: e }; });
}
const creaPhase = d => !S.set.supOff.crea && dayNum(d) - dayNum(P.creatineStart) < 21 && d >= P.creatineStart;
/* Nahrungsergänzung für einen Tag: abgeschaltete weg, saisonale außerhalb der Saison freiwillig */
function suppList(d) {
  const mo = +d.slice(5, 7);
  return FIT.SUPPS.filter(s => !S.set.supOff[s.id]).map(s => {
    let optNow = !!s.opt;
    if (s.season) { const [a, b] = s.season; optNow = !(a <= b ? mo >= a && mo <= b : mo >= a || mo <= b); }
    let cyc = null;
    if (s.cycle) {
      const st = (S.set.cycStart || {})[s.cyc || s.id] || P.start, day = dayNum(d) - dayNum(st), len = s.cycle[0] + s.cycle[1];
      if (day >= 0) { const pos = day % len; cyc = pos < s.cycle[0] ? { on: 1, wk: Math.floor(pos / 7) + 1, of: Math.ceil(s.cycle[0] / 7), left: s.cycle[0] - pos } : { on: 0, until: addD(d, len - pos) }; }
    }
    let wk = null;
    if (s.week) {
      const m = monday(d); let n = 0;
      for (let i = 0; i < 7; i++) { const x = addD(m, i); if (S.day[x] && S.day[x].sup && S.day[x].sup[s.id]) n++; }
      const todayTaken = S.day[d] && S.day[d].sup && S.day[d].sup[s.id];
      wk = { n, of: s.week, done: n >= s.week && !todayTaken };
    }
    return { ...s, optNow: optNow || (cyc && !cyc.on) || !!s.week, cyc, wk };
  });
}
function kcalAdvice() {
  const t = wtTrend(); if (t.length < 4) return null;
  const last = t[t.length - 1];
  if (dayNum(last.d) - dayNum(P.creatineStart) < 35) return null; // erst nach der Kreatin-Einlagerung bewerten
  const old = t.find(p => dayNum(p.d) >= dayNum(last.d) - 24);
  if (!old || old === last) return null;
  const weeks = (dayNum(last.d) - dayNum(old.d)) / 7; if (weeks < 2.5) return null;
  const rate = (last.t - old.t) / weeks;
  const gap = last.t - S.set.goal;
  if (gap > 0.3 && rate > -0.1) return { dir: -100, text: `Dein Trend sinkt seit ${nf(weeks, 0)} Wochen kaum (${nf(rate, 2)} kg/Woche). Vorschlag: täglich 100 kcal weniger.` };
  if (gap <= 0 && rate < -0.2) return { dir: 100, text: `Ziel erreicht und du nimmst weiter ab (${nf(rate, 2)} kg/Woche). Zum Halten: täglich 100–200 kcal mehr.` };
  if (rate < -0.7) return { dir: 100, text: `Du nimmst gerade sehr schnell ab (${nf(rate, 2)} kg/Woche). Damit die Muskeln bleiben: täglich 100 kcal mehr.` };
  return null;
}

/* ---------- Training: Ziele & Progression ---------- */
const sessEx = k => S.sess[k];
function targetFor(e, home, d) {
  if (home && e.home) {
    const pr = S.prog['h_' + e.id] || { t: e.home.lo };
    return { n: e.home.n, kind: e.home.kind, s: e.s, lo: e.home.lo, hi: e.home.hi, w: 0, t: pr.t, home: 1 };
  }
  const pr = S.prog[e.id];
  let w = pr.w, s = e.s, note = '';
  if (isDeload(d)) { w = roundTo(w * 0.9, e.inc || 2.5); s = Math.max(2, s - 1); note = 'Entlastung: ein Satz weniger, 90 % Gewicht.'; }
  else if (S.reduceNext && e.kind === 'w') { w = roundTo(w * 0.9, e.inc || 2.5); note = 'Nach der Pause: 90 % Gewicht.'; }
  return { n: e.n, kind: e.kind, s, lo: e.lo, hi: e.hi, w, t: pr.t, note };
}
function lastPerf(id) {
  for (let i = S.wo.length - 1; i >= 0; i--) { const w = S.wo[i]; if (w.ex && w.ex[id] && !w.home) return { d: w.date, sets: w.ex[id] }; }
  return null;
}
const e1rm = (w, r) => w * (1 + r / 30);
function bestE1(sets) { let b = 0; for (const s of sets) if (s.r > 0) b = Math.max(b, s.w ? e1rm(s.w, s.r) : s.r); return b; }
function progress(e, sets, home, deload, reduced) {
  const pid = home ? 'h_' + e.id : e.id;
  const pr = S.prog[pid] = S.prog[pid] || { w: 0, t: home ? e.home.lo : e.lo, st: 0 };
  const lo = home ? e.home.lo : e.lo, hi = home ? e.home.hi : e.hi, kind = home ? e.home.kind : e.kind;
  const done = sets.filter(s => s.r > 0); if (!done.length) return null;
  if (deload) return null;
  const minR = Math.min(...done.map(s => s.r));
  const used = kind === 'w' ? Math.max(...done.map(s => s.w || 0)) : 0;
  const prevVol = pr.vol || 0, vol = done.reduce((a, s) => a + s.r * (kind === 'w' ? (s.w || 1) : 1), 0);
  let msg = null;
  if (kind === 'w' && used > pr.w) pr.w = used;
  if (done.length >= sets.length && minR >= hi) {
    if (kind === 'w' && e.inc) { pr.w = roundTo(pr.w + e.inc, e.inc); pr.t = lo; msg = `${e.n}: nächstes Mal ${nf(pr.w)} kg`; }
    else { pr.t = hi; msg = kind === 'w' ? null : `${home ? e.home.n : e.n}: ${hi} Wdh. sitzen. Zeit für eine schwerere Variante.`; }
  } else if (minR >= pr.t) pr.t = Math.min(hi, minR + 1);
  if (reduced) return msg; // nach Krankheit mit 90 %: kein Plateau-Zähler, Vergleichsvolumen bleibt
  pr.st = vol > prevVol || msg ? 0 : (pr.st || 0) + 1;
  pr.vol = vol;
  return msg;
}
const plateau = id => (S.prog[id] && S.prog[id].st >= 3);

/* ---------- Ansichten ---------- */
let route = 'heute';
function setHeader() {
  const d = today();
  $('#hDate').textContent = dLong(d);
  const w = weekNo(d);
  const chips = [w >= 1 ? `Woche ${w} · ${phaseName(d)}` : `Start am ${dShort(S.set.start)}`, `Sommer in ${weeksLeft()} Wochen`];
  $('#hSub').innerHTML = route === 'heute' ? chips.map(c => `<span class="pill">${esc(c)}</span>`).join('') : '';
  const hr = new Date().getHours(), greet = hr < 5 ? 'Gute Nacht' : hr < 11 ? 'Guten Morgen' : hr < 18 ? 'Hallo' : 'Guten Abend';
  const titles = { heute: greet, training: 'Training', essen: 'Essen', fortschritt: 'Fortschritt', psyche: 'Psyche', profil: 'Profil' };
  $('#hTitle').textContent = titles[route];
  const mt = $('#mTheme'); if (mt) mt.content = S.set.theme === 'light' ? '#F5F4FA' : '#1A1D2B';
}
/* Drei Tagesringe (außen → innen); rs = [{f, col, bg}] */
function ringSvg(rs) {
  return rs.map((x, i) => {
    const r = 58 - i * 15, c = 2 * Math.PI * r, f = clamp(x.f || 0, 0, 1);
    return `<circle cx="66" cy="66" r="${r}" fill="none" stroke="var(${x.bg})" stroke-width="12"/>` + (f > 0 ? `<circle cx="66" cy="66" r="${r}" fill="none" stroke="var(${x.col})" stroke-width="12" stroke-linecap="round" stroke-dasharray="${Math.max(c * f, 0.1)} ${c}"/>` : '');
  }).join('');
}
const SESS_ICO = { push: '🏋️', pull: '🧗', legs: '🦵', home: '🏠', run: '🏃', other: '⚡' };

function renderHeute() {
  const d = today(), p = planFor(d), wos = woOn(d), t = dayTot(d), kt = kcalTarget(d), fd = fest(d);
  const items = [];
  // 1 Bewegung
  const moved = wos.length > 0;
  let tr;
  if (p.kind === 'sick') tr = { ico: '🤒', h: 'Pause: gesund werden', p: 'Heute zählt nur Erholung. Trink viel, schlaf genug.', done: true };
  else if (moved) tr = { ico: SESS_ICO[wos[0].type] || '✅', h: 'Bewegung erledigt', p: wos.map(woTitle).join(' · '), done: true };
  else if (p.kind === 'gym') {
    const ss = FIT.SESSIONS[p.s];
    tr = { ico: SESS_ICO[p.s], h: `${ss.name}${S.set.home ? ' daheim' : ''}${p.opt ? ' (zum Nachholen)' : ''}`, p: `${ss.sub} · ${p.flex ? 'Ausweichtag, ' : ''}${FIT.WEEK[wd(d)].label}${p.swap ? ' · Beine nicht vor dem langen Lauf, die kommen beim nächsten Termin' : ''}`, act: `<button class="btn" data-start="${p.s}">Training starten</button>` };
  } else if (p.kind === 'run') {
    tr = { ico: '🏃', h: p.rt === 'long' ? 'Langer Lauf' : 'Lockerer Lauf', p: `${p.min[0]}${p.min[1] !== p.min[0] ? '–' + p.min[1] : ''} Min. · durch die Nase atmen, Tempo zum Plaudern`, act: `<button class="btn" data-run="${p.rt}">Lauf eintragen</button>` };
  } else if (p.kind === 'home') {
    tr = { ico: '🏠', h: p.c.name, p: `Home-Workout, ca. ${p.c.dur} Min. · Kraft + Zirkel${p.why ? ' · ' + p.why : ''}`, act: `<div class="acts2"><button class="btn" data-home="${p.c.id}">Zirkel starten</button><button class="btn ghost" data-skiphome>Heute nicht</button></div>` };
  } else tr = { ico: '🌿', h: 'Erholung', p: (p.why ? p.why + ' ' : '') + 'Ein Spaziergang tut trotzdem gut.', done: true, act: `<button class="btn ghost" data-other>Doch etwas gemacht? Eintragen</button>` };
  items.push({ k: 'move', ...tr });
  // 2 Essen (wird abends abgeschlossen; erfolgreich, wenn kcal ±10 % und Eiweiß ≥ 90 %)
  const ev = dayEval(d);
  items.push({ k: 'food', ico: '🥗', h: fd ? `Festtag: ${fd}` : ev.closed ? 'Essen abgeschlossen' : 'Essen & Eiweiß', done: ev.closed, ring: ev.closed && (ev.ok || !!fd), p: '',
    extra: `<div class="mini minilink" data-go="essen" role="link" aria-label="Zum Essen">${rangeBar('Eiweiß', t.p, ev.pMin, null, S.set.protein, 'g')}${rangeBar('Kalorien', t.k, ev.kLo, ev.kHi, kt, 'kcal')}</div>` });
  // 3 Nahrungsergänzung
  const sl = suppList(d);
  if (sl.length) {
    const taken = (S.day[d] && S.day[d].sup) || {};
    const req = sl.filter(s => !s.optNow), nT = req.filter(s => taken[s.id]).length;
    const nextT = FIT.SUPP_TIMES.find(([k]) => req.some(s => s.at === k && !taken[s.id]));
    items.push({ k: 'sup', ico: '💊', h: 'Nahrungsergänzung', done: nT === req.length,
      p: nT === req.length ? 'Alles für heute genommen.' : `${nT} von ${req.length} genommen${nextT ? ' · als Nächstes: ' + nextT[1].split(' (')[0].toLowerCase() : ''}.`,
      extra: `<button class="suptog" data-suptog aria-expanded="${!!S.set.supOpen}">${S.set.supOpen ? 'Einklappen ▴' : 'Aufklappen ▾'}</button>` + (!S.set.supOpen ? '' : FIT.SUPP_TIMES.map(([k, l, ico]) => { const g = sl.filter(s => s.at === k && !(s.wk && s.wk.done)); return g.length ? `<div style="margin-top:10px"><div class="tiny" style="font-weight:800">${ico} ${l}</div>${g.map(s => `<label class="chk" style="margin:6px 0"><input type="checkbox" data-sup="${s.id}" ${taken[s.id] ? 'checked' : ''}><span style="flex:1">${esc(s.n)} <span class="tiny">· ${esc(s.dose)}${s.cyc ? (s.cyc.on ? ` · Woche ${s.cyc.wk}/${s.cyc.of}` : ` · Pause bis ${dShort(s.cyc.until)}`) : s.wk ? ` · ${s.wk.n}/${s.wk.of} diese Woche` : s.optNow ? ' · freiwillig' : ''}${s.id === 'ashwa' && dayFood(d).some(f => (foodById(f.id) || {}).alc) ? ' · heute mit Alkohol: lieber auslassen' : ''}</span></span><button class="x" data-supinfo="${s.id}" aria-label="Warum diese Zeit?" style="min-height:30px;min-width:30px;font-size:13px">?</button></label>`).join('')}</div>` : ''; }).join('')) });
  }
  // 4 Wiegen
  if (wd(d) === +S.set.weighDay) {
    const v = S.wt[d];
    items.push({ k: 'wt', ico: '⚖️', h: 'Wiegetag', done: v != null, p: v != null ? `${nf(v)} kg eingetragen.` : 'Morgens, nüchtern, nach der Toilette. Eine Zahl, kein Urteil.', act: v != null ? '' : `<div class="row"><input class="inp" id="wtIn" type="text" inputmode="decimal" autocomplete="off" placeholder="kg" style="flex:1"><button class="btn sm" id="wtSave">Speichern</button></div>` });
  }
  // Ringe: Bewegung · Eiweiß · Ergänzung (ohne Ergänzung: Wasser)
  const supI = items.find(i => i.k === 'sup'), pMin = ev.pMin || S.set.protein;
  let r3;
  if (supI) { const tk = (S.day[d] && S.day[d].sup) || {}, rq = sl.filter(s => !s.optNow), n = rq.filter(s => tk[s.id]).length; r3 = { f: rq.length ? n / rq.length : 1, col: '--hot', bg: '--hot2', l: 'Ergänzung', v: `${n} <small>von ${rq.length}</small>` }; }
  else { const wv = S.water[d] || 0, wg = waterGoal(d); r3 = { f: wv / wg, col: '--hot', bg: '--hot2', l: 'Wasser', v: `${nf(wv / 1000, 1)} <small>/ ${nf(wg / 1000, 1)} l</small>` }; }
  const mv = items[0], rings = [
    { f: mv.done ? 1 : 0, col: '--acc', bg: '--acc2', l: 'Bewegung', v: esc(p.kind === 'sick' ? 'Pause' : moved ? (wos.length > 1 ? wos.length + ' Einheiten' : woTitle(wos[0]).split(' ·')[0]) + ' ✓' : mv.done ? 'Erholung' : 'offen') },
    { f: t.p / pMin, col: '--lav', bg: '--lav2', l: 'Eiweiß', v: `${kc(t.p)} <small>/ ${kc(pMin)} g</small>` }, r3];
  $('#ringSvg').innerHTML = ringSvg(rings);
  $('#ringSvg').setAttribute('aria-label', rings.map(r => r.l + ' ' + Math.round(clamp(r.f, 0, 1) * 100) + ' %').join(', '));
  $('#ringLeg').innerHTML = rings.map(r => `<div><i style="background:var(${r.col})"></i><div><span>${r.l}</span><b>${r.v}</b></div></div>`).join('');
  const cur = items.find(i => !i.done);
  $('#nextLbl').textContent = cur ? 'Dein nächster Schritt' : 'Heute geschafft';
  $('#nextTitle').textContent = cur ? cur.h : 'Alles erledigt 🎉';
  $('#nextSub').textContent = cur ? '' : 'Morgen geht es weiter. Gute Erholung!';
  const stepLi = i => `<li class="stepc ${i.done ? 'done' : i === cur ? 'cur' : ''}"><div class="no" aria-hidden="true">${i.done ? '✓' : i.ico}</div><div><h3>${esc(i.h)}</h3>${i.p ? `<p class="mute">${esc(i.p)}</p>` : ''}${i.extra || ''}${i.act ? `<div class="acts">${i.act}</div>` : ''}</div></li>`;
  const openI = items.filter(i => !i.done), dn = items.filter(i => i.done);
  $('#steps').innerHTML = openI.map(stepLi).join('') + (dn.length ? `<li class="donewrap"><details ${openI.length ? '' : 'open'}><summary>✓ Erledigt · ${dn.length}</summary><ol class="steps">${dn.map(stepLi).join('')}</ol></details></li>` : '');
  if ($('#wtSave')) $('#wtSave').onclick = () => { const v = parseFloat(String($('#wtIn').value).replace(',', '.')); if (!(v > 30 && v < 250)) return toast('Bitte ein Gewicht in kg eingeben'); S.wt[d] = v; save(); checkMs(); renderAll(); toast('Gewicht gespeichert'); };
  // Banner
  let bn = '';
  if (creaPhase(d) && (wd(d) === +S.set.weighDay || dayNum(d) - dayNum(P.creatineStart) < 3)) bn += `<div class="banner"><b>Kreatin-Start:</b> In den ersten 3 Wochen lagert der Körper 1–2 kg Wasser in die Muskeln ein. Steigt die Waage, ist das kein Fett. Die App bewertet den Trend erst danach.</div>`;
  if (weekNo(d) <= 2 && weekNo(d) >= 1 && S.wo.filter(w => GYM.includes(w.type)).length < 3) bn += `<div class="banner"><b>Wiedereinstieg:</b> Die ersten 2 Wochen trainierst du mit 90 % deiner alten Gewichte. Schaffst du alle Wiederholungen, legt die App automatisch zu. Beim Laufen gilt: Nasenatmung bestimmt das Tempo.</div>`;
  const ash = suppList(d).find(x => x.id === 'ashwa');
  if (ash && ash.cyc && ash.cyc.on && ash.cyc.left <= 3) bn += `<div class="banner warn"><b>Ashwagandha:</b> In ${ash.cyc.left} Tag${ash.cyc.left > 1 ? 'en' : ''} beginnt die geplante Pause (3 Wochen). Danach startet ein neuer Zyklus.</div>`;
  if (ash && ash.cyc && !ash.cyc.on) bn += `<div class="banner"><b>Ashwagandha-Pause</b> bis ${dShort(ash.cyc.until)}. Einfach nicht nehmen, die App erinnert dich, wenn es wieder losgeht.</div>`;
  if (isDeload(d)) bn += `<div class="banner warn"><b>Entlastungswoche:</b> Ein Satz weniger, 90 % Gewicht. Danach kommst du stärker zurück. Das ist Teil des Plans gegen das Stagnieren.</div>`;
  $('#hBanners').innerHTML = bn;
  safe(renderWater, '#waterCard');
  safe(renderWeekCard, '#weekCard');
  safe(renderCheck, '#psyCheck');
  safe(renderReview, '#reviewHost');
}
function bar(l, v, max, u) {
  const f = max ? v / max : 0;
  return `<div><div class="lbl"><span>${l}</span><span>${kc(v)} / ${kc(max)} ${u}</span></div><div class="bar ${f > 1.05 && u === 'kcal' ? 'over' : ''}"><i style="width:${clamp(f, 0, 1) * 100}%"></i></div></div>`;
}
function rangeBar(l, v, lo, hi, goal, u) {
  const max = (hi || goal) * 1.25, f = v / max, ok = v >= lo && (!hi || v <= hi);
  const mk = x => `<span class="mk" style="left:${clamp(x / max, 0, 1) * 100}%"></span>`;
  return `<div><div class="lbl"><span>${l}</span><span>${kc(v)} ${u} · ${hi ? `${kc(lo)}–${kc(hi)}` : `ab ${kc(lo)}`}${ok ? ' ✓' : ''}</span></div><div class="bar ${hi && v > hi ? 'over' : ''}"><i style="width:${clamp(f, 0, 1) * 100}%"></i>${mk(lo)}${hi ? mk(hi) : ''}</div></div>`;
}
function kcalNote(d) {
  const ki = kcalInfo(d);
  return `<div class="tiny">Ziel ${kc(ki.total)} kcal = Grundbedarf ${kc(ki.base)}${ki.done.map(y => ` + ${esc(y.t)} ${kc(y.k)}`).join('')}</div>${ki.planned ? `<div class="tiny" style="color:var(--acc)">Nach dem ${esc(ki.planned.t)}: +${kc(ki.planned.k)} kcal, sobald es gespeichert ist</div>` : ''}`;
}
function woTitle(w) {
  if (GYM.includes(w.type)) return FIT.SESSIONS[w.type].name + (w.home ? ' daheim' : '');
  if (w.type === 'run') return `Lauf ${w.min} Min.${w.km ? ' · ' + nf(w.km) + ' km' : ''}`;
  if (w.type === 'home') return w.name || ([...FIT.HOME, FIT.AWAY].find(c => c.id === w.c) || {}).name || 'Home-Training';
  return w.name || 'Training';
}
function renderWeekCard() {
  const d = today(), m = monday(d), ww = weekWos(d), wf = weekFood(d);
  const str = ww.filter(isStrength).length, gym = ww.filter(w => GYM.includes(w.type)).length, runs = ww.filter(w => w.type === 'run').length;
  const rp = runPhase(d);
  let dots = '';
  for (let i = 0; i < 7; i++) {
    const x = addD(m, i), w = woOn(x);
    const ico = w.length ? (SESS_ICO[w[0].type] || '✅') : isSick(x) ? '🤒' : fest(x) ? '🎉' : '·';
    dots += `<div class="${w.length ? 'on' : ''} ${isSick(x) ? 'sick' : ''} ${x === d ? 't' : ''}"><span>${WD[i]}</span><b>${ico}</b></div>`;
  }
  const gb = wf.budget, gf = gb ? wf.g / gb : 0;
  $('#weekCard').innerHTML = `<div class="row sb"><h3>Diese Woche</h3><span class="pill acc">Woche ${Math.max(1, weekNo(d))}</span></div>
  <div class="dots">${dots}</div>
  <div class="stats"><div class="stat"><b>${gym}/3</b><span>Studio</span></div><div class="stat"><b>${runs}/${rp.perWeek}</b><span>Läufe</span></div><div class="stat"><b>${wf.quote == null ? '–' : Math.round(wf.quote * 100) + '%'}</b><span>sinnvoll gegessen</span></div></div>
  <div class="mini" style="margin-top:14px"><div><div class="lbl"><span>Genuss-Budget 🍫</span><span>${kc(wf.g)} / ${kc(gb)} kcal</span></div><div class="bar hot ${gf > 1 ? 'over' : ''}"><i style="width:${clamp(gf, 0, 1) * 100}%"></i></div></div></div>
  <p class="mute" style="margin-top:8px">${gf > 1 ? 'Budget diese Woche aufgebraucht. Kein Drama: Die nächste Woche startet frisch.' : gf > .7 ? 'Fast aufgebraucht. Den Rest bewusst einplanen, z. B. für den Kuchen bei Oma.' : 'Genuss ist eingeplant: ca. 10 % deiner Wochenkalorien.'}${str > gym ? ` Dazu ${str - gym}× Home-Training.` : ''}</p>`;
}

/* Wasser: einfach antippen, kein Erinnerungs-Druck */
/* Wasser: +0,5 l erst, wenn heute wirklich trainiert wurde (Studio, Lauf, Home-Workout oder mind. 30 Min. anderes Training) */
const sweaty = w => GYM.includes(w.type) || w.type === 'run' || w.type === 'home' || (w.dur || 0) >= 30;
const trainedOn = d => woOn(d).some(sweaty);
const waterGoal = d => (S.set.water || 2500) + (trainedOn(d) ? 500 : 0);
function renderWater() {
  const d = today(), v = S.water[d] || 0, g = waterGoal(d), f = v / g;
  $('#waterCard').innerHTML = `<div class="row sb"><h3>💧 Wasser</h3><span class="tiny">${nf(v / 1000, 2)} / ${nf(g / 1000, 1)} l</span></div>
  <div class="bar sky" style="margin-top:10px"><i style="width:${clamp(f, 0, 1) * 100}%"></i></div>
  <div class="row" style="margin-top:12px;flex-wrap:nowrap"><button class="btn ghost sm" data-water="250" style="flex:1">🥛 +250 ml</button><button class="btn ghost sm" data-water="500" style="flex:1">🍶 +500 ml</button><button class="x" data-water="-250" aria-label="250 ml zurücknehmen">−</button></div>
  <p class="tiny" style="margin-top:8px">${f >= 1 ? 'Ziel erreicht. Ab jetzt einfach nach Durst trinken.' : trainedOn(d) ? 'Nach dem Training: +0,5 l dazu. Mit Kreatin ist genug Wasser besonders wichtig.' : ['gym', 'run', 'home'].includes(planFor(d).kind) ? 'Nach dem Training kommen 0,5 l dazu, sobald es gespeichert ist.' : 'Wasser und ungesüßter Tee zählen. Ein Glas zu jeder Mahlzeit macht schon viel aus.'}</p>`;
}

/* Schlaf (KVT-I-Bausteine): kein Messen, keine Punkte. Nur Routine und Hilfe in der Nacht. */
function sleepMorningQ(d) {
  return `<p class="mute">Kurz und grob, ohne Nachrechnen: Wie war die Nacht?</p>
    <div class="two" style="grid-template-columns:1fr 1fr 1fr;margin-top:10px"><button class="btn ghost sm" data-slq="1">Zäh</button><button class="btn ghost sm" data-slq="2">Geht so</button><button class="btn ghost sm" data-slq="3">Gut</button></div>
    <p class="tiny" style="margin-top:10px">Egal wie sie war: Steh zu deiner festen Zeit auf (${esc(S.set.wake)}), auch nach einer zähen Nacht. Das ist der wichtigste Anker für die nächste.</p>`;
}
const caffeineLine = h => h >= FIT.SLEEP.caffeineCutoff ? '☕ Koffein-Grenze erreicht: ab jetzt entkoffeiniert.' : `☕ Koffein bis ${FIT.SLEEP.caffeineCutoff} Uhr.`;
function eveningList(ev) {
  return FIT.SLEEP.evening.map(x => `<label class="chk"><input type="checkbox" data-slev="${x.id}" ${ev[x.id] ? 'checked' : ''}><span style="flex:1"><b>${esc(x.t)}</b><span class="tiny">${esc(x.s)}</span>${x.id === 'park' ? `<button class="btn ghost sm" data-park style="margin-top:8px">Gedanken-Zettel öffnen</button>` : ''}</span></label>`).join('');
}
/* Heute: nur kompakt (morgens die Frage zur Nacht), Details im Schlaf-Bereich */
function renderSleep() {
  const el = $('#sleepCard'), d = today(), h = new Date().getHours(), sl = S.sleep[d];
  if (h >= 4 && h < 12 && !(sl && sl.q)) { el.innerHTML = `<div class="row sb"><h3>🌙 Schlaf</h3></div>${sleepMorningQ(d)}`; return; }
  const eve = h >= 20 || h < 4, P0 = psy(), cc = P0.chp ? FIT.CHAL.list.find(x => x.id === P0.chp.id) : chalOfDay(), txt = eve ? 'Abendroutine und Hilfe, falls du wach liegst' : `${P0.chp ? 'Offene Challenge' : 'Challenge heute'}: ${cc ? cc.t : ''}`;
  el.innerHTML = `<div class="slmini"><div class="moon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></div><div style="flex:1;min-width:0"><h3>Psyche</h3><div class="tiny">${esc(txt)}</div></div>${eve ? '<button class="btn ghost sm" data-go="schlaf">Schlaf</button>' : '<button class="btn sm" data-gosouv>Ansehen</button>'}</div>`;
}
/* Psyche-Check-in (morgens) und Check-out (abends): eine Stimmung, kein Pflichtprogramm. Gespeichert in S.psy.day[d].ci / .co */
const ciDay = () => new Date().getHours() < 4 ? addD(today(), -1) : today();
function renderCheck() {
  const el = $('#psyCheck'), h = new Date().getHours(), d = ciDay(), P0 = psy(), td = P0.day[d] || {}, sl = S.sleep[today()];
  const morning = h >= 4 && h < 17, mood = k => `<div class="cimood" role="group" aria-label="Stimmung">${MOODS.map((m, i) => `<button data-${k}="${i + 1}" aria-pressed="${(td[k] || {}).m === i + 1}">${m}</button>`).join('')}</div>`;
  if (morning && !td.ci) {
    el.innerHTML = `<div class="row sb"><h3>☀️ Check-in</h3><span class="tiny">10 Sekunden</span></div><p class="mute" style="margin-top:4px">Wie startest du in den Tag?</p>${mood('ci')}
      ${kvtOn() && h < 12 && !(sl && sl.dy) ? `<button class="btn ghost sm" data-kvtdiary style="margin-top:12px">🌙 Schlaftagebuch für letzte Nacht (1 Min.)</button>` : !kvtOn() && h < 12 && !(sl && sl.q) ? `<p class="tiny" style="margin-top:12px">Und die Nacht, ganz grob?</p><div class="two" style="grid-template-columns:1fr 1fr 1fr;margin-top:6px"><button class="btn ghost sm" data-slq="1">Zäh</button><button class="btn ghost sm" data-slq="2">Geht so</button><button class="btn ghost sm" data-slq="3">Gut</button></div>` : ''}`;
  } else if (!morning && !td.co) {
    el.innerHTML = `<div class="row sb"><h3>🌙 Check-out</h3><span class="tiny">10 Sekunden</span></div><p class="mute" style="margin-top:4px">Wie war der Tag insgesamt?</p>${mood('co')}
      <div class="fld" style="margin-top:12px"><label for="coGood">Was hast du heute gut gemacht? (freiwillig)</label><input id="coGood" autocomplete="off" value="${esc(td.g || '')}" placeholder="klein reicht"></div>`;
    { const sp = slPrac(d), dn = P0.sl && P0.sl.log.some(x => x.d === d && x.id !== 'brief');
      el.insertAdjacentHTML('beforeend', `<button class="slp" data-slp="${sp.id}" style="border:0;margin-top:6px"><i>${sp.ico}</i><div><b>${dn ? '✓ ' : ''}Für dich: ${esc(sp.t)}</b><span>${esc(sp.sub)} · ${sp.min} Min.</span></div><em>›</em></button>${wd(d) === 6 && !(P0.sl && P0.sl.let.some(x => x.d >= monday(d))) ? `<button class="btn ghost sm" data-go="psyche" data-gopt="selbst" style="margin-top:4px">✉️ Sonntag: Wochenbrief schreiben</button>` : ''}`); }
    $('#coGood').onchange = () => { const x = (P0.day[d] = P0.day[d] || {}); x.g = $('#coGood').value.trim().slice(0, 160); save(); };
  } else { el.classList.add('hide'); el.innerHTML = ''; return; }
  el.insertAdjacentHTML('beforeend', `<button class="btn ghost sm" data-runde="0" style="margin-top:12px">${morning ? '☀️' : '🌙'} Lieber gleich die ganze Runde (5–10 Min.)</button>`);
  el.classList.remove('hide');
}
function saveCheck(k, m) {
  const P0 = psy(), d = ciDay(), x = (P0.day[d] = P0.day[d] || {});
  x[k] = { m, t: Date.now() }; if (k === 'co' && !x.m) x.m = m;
  save(); renderAll(); toast(k === 'ci' ? slLine(d) : 'Check-out gespeichert. Der Tag ist erledigt.');
}
/* Schlaf-Bereich (KVT-I-Bausteine): kein Messen, keine Punkte. */
/* ---------- Schlafprogramm (KVT-I) ----------
   S.kvt = { on, start, tib (Minuten im Bett), adj: {woche: {se, tst, tib, n}}, read: {woche: 1}, notes: {woche: text} }
   Tagebuch je Morgen in S.sleep[d].dy = { bed, up, lat, waso, rest } */
const tmin = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const mtime = m => { m = ((m % 1440) + 1440) % 1440; return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60); };
const hm = m => `${Math.floor(m / 60)}:${pad2(Math.round(m % 60))} Std.`;
const kvtOn = () => !!(S.kvt && S.kvt.on);
const kvtWeek = () => Math.min(FIT.KVT.weeks.length + 1, Math.floor((dayNum(today()) - dayNum(S.kvt.start)) / 7) + 1);
function dyCalc(e) { const b = tmin(e.bed), u = tmin(e.up); if (b == null || u == null) return null; const tib = b > u ? 1440 - b + u : u - b; if (tib < 120 || tib > 900) return null; const tst = Math.max(0, tib - (e.lat || 0) - (e.waso || 0)); return { tib, tst, se: tst / tib }; }
function dyRange(from, to) { const r = []; for (let x = from; x < to; x = addD(x, 1)) { const e = (S.sleep[x] || {}).dy, c = e && dyCalc(e); if (c) r.push(c); } return r; }
function kvtAdjust() {
  if (!kvtOn()) return; const k = S.kvt, wk = kvtWeek(); k.adj = k.adj || {};
  for (let w = 2; w <= Math.min(wk, FIT.KVT.weeks.length + 1); w++) {
    if (k.adj[w]) continue;
    const from = addD(k.start, 7 * (w - 2)), to = addD(k.start, 7 * (w - 1)), L = dyRange(from, to);
    const avg = f => L.reduce((a, x) => a + x[f], 0) / L.length, r15 = m => Math.round(m / 15) * 15;
    let tib = k.tib || null, se = L.length ? avg('tst') / avg('tib') : null;
    if (L.length >= 4) {
      if (!tib) tib = Math.min(r15(avg('tib')), Math.max(360, r15(avg('tst') + 30)));
      else if (se >= 0.9) tib += 15; else if (se < 0.85) tib = Math.max(360, tib - 15);
    }
    k.adj[w] = { se, tst: L.length ? avg('tst') : null, tib, n: L.length }; if (tib) k.tib = Math.min(tib, 600);
  }
  save();
}
function kvtWindow() { if (!kvtOn() || !S.kvt.tib) return null; const up = tmin(S.set.wake) ?? 420; return { bed: mtime(up - S.kvt.tib), up: S.set.wake, tib: S.kvt.tib }; }
function kvtStartSheet() {
  openSheet(`<h2>Schlafprogramm starten</h2><p class="mute">${esc(FIT.KVT.intro)}</p>
    <div class="fld" style="margin-top:12px"><label for="kvtWake">Deine feste Aufstehzeit, jeden Tag</label><input class="inp" type="time" id="kvtWake" value="${esc(S.set.wake || '07:00')}"></div>
    <p class="tiny">Wähl eine Zeit, die an Arbeits- und freien Tagen machbar ist. Sie ist der wichtigste Anker des Programms.</p>
    <div class="banner warn" style="margin-top:10px">${esc(FIT.KVT.safety)}</div>
    <button class="btn" id="kvtGo" style="margin-top:12px">Los geht’s mit Woche 1</button>`);
  $('#kvtGo').onclick = () => { const w = $('#kvtWake').value; if (/^\d{2}:\d{2}$/.test(w)) S.set.wake = w; S.kvt = { on: 1, start: today(), tib: null, adj: {}, read: {}, notes: {} }; save(); closeSheet(); renderAll(); kvtLessonSheet(1); };
}
function kvtLessonSheet(w) {
  const L = FIT.KVT.weeks[w - 1]; if (!L) return; const k = S.kvt, win = kvtWindow();
  openSheet(`<p class="tiny" style="margin:0">Schlafprogramm · Woche ${w} von ${FIT.KVT.weeks.length}</p><h2>${esc(L.t)}</h2>
    <ul class="facts" style="margin-top:10px">${L.lesson.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    ${w >= 2 && win ? `<div class="banner" style="margin-top:12px"><span class="tiny">Dein Schlaffenster</span><br><b>${win.bed} bis ${win.up}</b> (${hm(win.tib)})</div>` : ''}
    <h3 style="margin-top:14px">Deine Aufgaben diese Woche</h3><ul class="facts">${L.tasks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    ${L.input ? `<div class="fld" style="margin-top:12px"><label for="kvtNote">${esc(L.input.l)}</label><textarea class="inp" id="kvtNote" rows="3" placeholder="${esc(L.input.ph)}">${esc((k.notes || {})[w] || '')}</textarea></div>` : ''}
    <button class="btn" id="kvtRead" style="margin-top:12px">Verstanden</button>`);
  $('#kvtRead').onclick = () => { k.read = k.read || {}; k.read[w] = 1; if ($('#kvtNote')) { k.notes = k.notes || {}; k.notes[w] = $('#kvtNote').value.trim().slice(0, 600); } save(); closeSheet(); renderAll(); };
}
function kvtDiarySheet() {
  const d = today(), e = (S.sleep[d] || {}).dy || {}, win = kvtWindow(), st = { lat: e.lat, waso: e.waso, rest: e.rest };
  const chips = (k, L) => `<div class="seg" id="dy_${k}" style="flex-wrap:wrap">${L.map(([l, v]) => `<button data-v="${v}" aria-pressed="${st[k] === v}">${l}</button>`).join('')}</div>`;
  openSheet(`<h2>Schlaftagebuch</h2><p class="mute">Für die letzte Nacht. Grob schätzen reicht völlig, nicht nachrechnen.</p>
    <div class="two" style="margin-top:10px"><div class="fld"><label for="dyBed">Ins Bett gegangen</label><input class="inp" type="time" id="dyBed" value="${esc(e.bed || (win ? win.bed : '23:00'))}"></div><div class="fld"><label for="dyUp">Aufgestanden</label><input class="inp" type="time" id="dyUp" value="${esc(e.up || S.set.wake || '07:00')}"></div></div>
    <h3 style="margin-top:8px;font-size:15px">Bis zum Einschlafen, etwa</h3>${chips('lat', FIT.KVT.lat)}
    <h3 style="margin-top:12px;font-size:15px">Nachts wach, insgesamt etwa</h3>${chips('waso', FIT.KVT.waso)}
    <h3 style="margin-top:12px;font-size:15px">Wie erholt fühlst du dich?</h3>${chips('rest', MOODS.map((m, i) => [m, i + 1]))}
    <button class="btn" id="dySave" style="margin-top:14px">Speichern</button>`);
  for (const k of ['lat', 'waso', 'rest']) $('#dy_' + k).onclick = ev => { const b = ev.target.closest('[data-v]'); if (!b) return; st[k] = +b.dataset.v; $$('#dy_' + k + ' button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  $('#dySave').onclick = () => {
    if (st.lat == null || st.waso == null || st.rest == null) return toast('Bitte alle drei Fragen kurz antippen.');
    const dy = { bed: $('#dyBed').value, up: $('#dyUp').value, lat: st.lat, waso: st.waso, rest: st.rest };
    if (!dyCalc(dy)) return toast('Bitte die Zeiten prüfen.');
    const x = (S.sleep[d] = S.sleep[d] || {}); x.dy = dy; if (!x.q) x.q = st.rest <= 2 ? 1 : st.rest === 3 ? 2 : 3;
    save(); closeSheet(); renderAll(); toast(st.rest <= 2 ? 'Danke. Heute normaler Tag mit Licht und Bewegung, nicht ausgleichen.' : 'Gespeichert. Einen guten Tag!');
  };
}
function nightTools() {
  const eb = (S.sleep[today()] || {}).eb;
  return `<h2>Für heute Nacht</h2><div class="two" style="margin-top:10px"><button class="btn ${eb ? 'ghost' : ''}" data-evebridge>${eb ? '✓ Abend-Brücke' : '🌆 Abend-Brücke'}</button><button class="btn ghost" data-sos>🌙 Nachtbegleiter</button></div>
    <button class="btn ghost" data-bedpractice style="margin-top:8px">🛏️ Übung: Bett ohne Ziel (tagsüber, 10 Min.)</button>
    <button class="pllink" data-nightlearn style="margin-top:8px">Warum der Alarm beim Einschlafen kommt ›</button>`;
}
function renderKvt() {
  const el = $('#kvtCard'); if (!el) return;
  if (!kvtOn()) { el.innerHTML = nightTools() + `<div class="row sb" style="margin-top:16px"><h2>Schlafprogramm</h2><span class="pill lav">6 Wochen</span></div><p class="mute" style="margin-top:6px">${esc(FIT.KVT.intro)}</p><button class="btn" id="kvtStart" style="margin-top:12px">Programm starten</button>`; return; }
  kvtAdjust();
  const k = S.kvt, wk = kvtWeek(), N = FIT.KVT.weeks.length, L = FIT.KVT.weeks[Math.min(wk, N) - 1], win = kvtWindow(), d = today();
  const from = addD(k.start, 7 * (Math.min(wk, N + 1) - 1)), nWeek = dyRange(from, addD(d, 1)).length, dToday = !!((S.sleep[d] || {}).dy), last = k.adj[wk];
  const hist = Object.entries(k.adj).filter(([, a]) => a.se != null).map(([w, a]) => `<li class="tiny"><span class="grow">Woche ${w - 1}</span>${Math.round(a.se * 100)} % Schlafeffizienz · Ø ${hm(a.tst)} Schlaf${a.tib ? ` → Fenster ${hm(a.tib)}` : ''}</li>`).join('');
  el.innerHTML = nightTools() + `<div class="row sb" style="margin-top:16px"><h2>Schlafprogramm</h2><span class="pill ${wk > N ? 'ok' : 'lav'}">${wk > N ? 'abgeschlossen' : `Woche ${wk} von ${N}`}</span></div>
    <div class="ladder" style="display:flex;gap:5px;margin:10px 0 4px">${FIT.KVT.weeks.map((x, i) => `<span title="${esc(x.t)}" style="flex:1;height:7px;border-radius:4px;background:${i + 1 < wk ? 'var(--acc)' : i + 1 === wk ? 'var(--lav)' : 'var(--soft)'}"></span>`).join('')}</div>
    ${wk <= N ? `<button class="slp" id="kvtLesson" style="border:0"><i>📖</i><div><b>${esc(L.t)}</b><span>${k.read && k.read[wk] ? 'Lektion gelesen · nochmal ansehen' : 'Neue Lektion, etwa 2 Min.'}</span></div><em>${k.read && k.read[wk] ? '›' : 'lesen ›'}</em></button>` : `<p class="mute" style="margin-top:6px">Du hast alle sechs Wochen geschafft. Die Regeln bleiben: feste Aufstehzeit, Bett nur zum Schlafen, nicht ausgleichen. In schwierigen Phasen: eine Woche Tagebuch, dann passt die App das Fenster wieder an.</p>`}
    <div class="ovgrid" style="margin-top:8px"><div class="ovt"><span>Schlaffenster</span><b style="font-size:20px">${win ? `${win.bed}–${win.up}` : `bis ${esc(S.set.wake)}`}</b><small>${win ? hm(win.tib) + ' im Bett' : wk < 2 ? 'ab Woche 2, aus deinem Tagebuch' : 'mehr Tagebuch-Nächte nötig (mind. 4)'}</small></div>
      <div class="ovt"><span>Tagebuch</span><b style="font-size:20px">${nWeek} / 7</b><small>${dToday ? '✓ heute eingetragen' : 'Nächte diese Woche'}</small></div></div>
    <button class="btn ${dToday ? 'ghost' : ''}" id="kvtDiary" style="margin-top:10px">${dToday ? 'Tagebuch von heute ändern' : 'Tagebuch für letzte Nacht (1 Min.)'}</button>
    ${last && last.se != null && wk <= N + 1 ? `<p class="tiny" style="margin-top:10px">Letzte Woche: ${Math.round(last.se * 100)} % der Bettzeit geschlafen. ${wk === 2 ? 'Daraus ergibt sich dein erstes Schlaffenster: dein Schlaf plus 30 Minuten.' : last.se >= 0.9 ? 'Sehr gut, das Fenster wird 15 Min. länger.' : last.se < 0.85 ? 'Das Fenster wird etwas enger, das baut Schlafdruck auf.' : 'Das Fenster bleibt.'}</p>` : ''}
    ${hist ? `<details class="fold" style="margin-top:8px"><summary><h3 style="font-size:15px">Verlauf</h3></summary><ul class="list">${hist}</ul></details>` : ''}
    <p class="tiny" style="margin-top:10px">${esc(FIT.KVT.safety)}</p>`;
}
function renderSchlaf() {
  const d = today(), h = new Date().getHours(), sl = S.sleep[d], ev = (sl || {}).ev || {};
  let now;
  safe(renderKvt, '#kvtCard');
  if (kvtOn() && h >= 4 && h < 12 && !(sl && sl.dy)) now = `<h2>Heute Morgen</h2><p class="mute">Kurz das Schlaftagebuch für letzte Nacht, dann ist es erledigt.</p><button class="btn" data-kvtdiary style="margin-top:10px">Tagebuch (1 Min.)</button>`;
  else if (h >= 4 && h < 12 && !(sl && sl.q)) now = `<h2>Heute Morgen</h2>${sleepMorningQ(d)}`;
  else {
    const msg = sl && sl.q === 1 && h < 17 ? 'Nach einer zähen Nacht: kein Mittagsschlaf über 20 Min., nicht früher ins Bett. Bewegung und Tageslicht helfen am meisten.' : 'Bewegung und Tageslicht tagsüber machen abends müde.';
    now = `<h2>Tagsüber</h2><p class="mute">${caffeineLine(h)} ${msg}</p><p class="tiny" style="margin-top:8px">Feste Aufstehzeit: ${esc(S.set.wake)}, auch am Wochenende (±1 Std.).</p>`;
  }
  $('#slNow').innerHTML = now;
  $('#slEve').innerHTML = `<div class="row sb"><h2>Abendroutine</h2><span class="pill lav">kein Pflichtprogramm</span></div>${eveningList(ev)}`;
  $('#slFacts').innerHTML = FIT.SLEEP.facts.map(f => `<li>${esc(f)}</li>`).join('');
}
function nightSheet() {
  const f = FIT.SLEEP.facts[Math.floor(Math.random() * FIT.SLEEP.facts.length)];
  openSheet(`<h2>Du liegst wach. Das ist okay.</h2>
  <p class="mute">Kein Licht anmachen, nicht auf die Uhr schauen. Such dir eins davon aus:</p>
  <details class="rec" open><summary><b>1. Aufhören, es zu versuchen</b></summary><div class="body"><p style="font-size:15px">Bleib bequem liegen, Augen offen im Dunkeln, und nimm dir vor, einfach gemütlich wach zu bleiben. Nicht kämpfen, nicht zwingen. Wenn der Druck zum Einschlafen weg ist, kommt der Schlaf oft von allein. Das nennt man paradoxe Intention.</p></div></details>
  <details class="rec"><summary><b>2. Ruhig atmen</b></summary><div class="body"><p style="font-size:15px">Durch die Nase: 4 Sekunden ein, 6 Sekunden aus. Langes Ausatmen schaltet den Körper auf Ruhe.</p><div class="breath" id="br">Ein</div><button class="btn ghost" id="brGo">Starten</button></div></details>
  <details class="rec"><summary><b>3. Gedanken kreisen?</b></summary><div class="body"><p style="font-size:15px">Ein Gedanke ist nur ein Gedanke. Du musst ihn nicht lösen, nicht prüfen und nicht wegdrücken. Benenne ihn kurz („Da ist wieder der Sorgen-Gedanke“) und lass ihn da sein, wie ein Radio im Nebenzimmer. Lösen kannst du morgen beim Gedanken-Parken.</p></div></details>
  <details class="rec"><summary><b>4. Aufstehen statt Wachliegen</b></summary><div class="body"><p style="font-size:15px">Fühlt es sich länger als etwa 20 Minuten an (schätzen, nicht nachschauen): aufstehen, in einen anderen Raum, gedimmtes Licht, etwas Ruhiges und Langweiliges. Erst zurück ins Bett, wenn die Augen schwer werden. So lernt dein Kopf wieder: Bett = schlafen.</p></div></details>
  <div class="banner" style="margin-top:14px">${esc(f)}</div>`);
  $('.sheet').classList.add('night');
  let tm = 0;
  $('#brGo').onclick = () => { const b = $('#br'); clearInterval(tm); let phase = 0, n = 0; const step = () => { if (!$('#br')) return clearInterval(tm); phase = 1 - phase; b.classList.toggle('in', phase === 1); b.style.transitionDuration = phase ? '4s' : '6s'; b.textContent = phase ? 'Ein' : 'Aus'; clearTimeout(tm); if (++n > 24) { b.textContent = 'Gut so'; return; } tm = setTimeout(step, phase ? 4000 : 6000); }; step(); $('#brGo').classList.add('hide'); };
}
/* ---------- Abend-Brücke (vor dem Schlafen) und Nachtbegleiter (im Bett) ---------- */
function eveBridge() {
  const d = today(), x = (S.sleep[d] = S.sleep[d] || {}), win = typeof kvtWindow === 'function' ? kvtWindow() : null;
  let i = 0; const st = { line: x.nl || FIT.NIGHT.lines[0] };
  const steps = ['Kopf leeren', 'Satz für die Nacht', 'Dein Plan'];
  const head = () => `<div class="rhead">${steps.map((l, j) => `<span class="${j < i ? 'ok' : j === i ? 'cur' : ''}">${l}</span>`).join('')}</div><p class="tiny" style="margin:8px 0 0">Abend-Brücke · Schritt ${i + 1} von 3 · etwa 5 Min.</p>`;
  const draw = () => {
    if (i === 0) {
      openSheet(`${head()}<h2 style="margin-top:6px">Kopf leeren</h2><p class="mute">Schreib in Stichworten auf, was im Kopf ist. Zu jedem Punkt ein nächster Schritt oder „heute nicht lösbar“. Danach ist es geparkt, nicht vergessen.</p>
        <div class="fld" style="margin-top:10px"><textarea class="inp" id="ebT" rows="6" placeholder="z. B. Schlaf heute Nacht → nicht lösbar, darf offen bleiben">${esc(S.park[d] || '')}</textarea></div>
        <button class="btn" id="ebN" style="margin-top:12px">Geparkt, weiter</button><button class="btn ghost" id="ebS" style="margin-top:8px">Heute nichts zu parken</button>`);
      $('#ebN').onclick = () => { const t = $('#ebT').value.trim(); if (t) S.park[d] = t.slice(0, 2000); x.ev = { ...(x.ev || {}), park: 1 }; save(); i++; draw(); };
      $('#ebS').onclick = () => { i++; draw(); };
    } else if (i === 1) {
      openSheet(`${head()}<h2 style="margin-top:6px">Satz für die Nacht</h2><p class="mute">Welcher Satz passt heute? Er erscheint nachher im Nachtbegleiter.</p>
        <div class="altl" id="ebL">${FIT.NIGHT.lines.map((l, j) => `<button class="altr" data-l="${j}" aria-pressed="${st.line === l}"><div><b>${esc(l)}</b></div><i>✓</i></button>`).join('')}</div>
        <button class="btn" id="ebN" style="margin-top:12px">Weiter</button>`);
      $('#ebL').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; st.line = FIT.NIGHT.lines[+b.dataset.l]; $$('#ebL .altr').forEach(y => y.setAttribute('aria-pressed', y === b)); };
      $('#ebN').onclick = () => { x.nl = st.line; save(); i++; draw(); };
    } else {
      openSheet(`${head()}<h2 style="margin-top:6px">Dein Plan für die Nacht</h2>
        <ul class="facts" style="margin-top:10px">
          <li>Ins Bett erst, wenn du richtig müde bist${win ? `, frühestens ${win.bed}` : ', lieber etwas später als sonst'}. Aufstehen um ${esc(S.set.wake)}, egal wie die Nacht war.</li>
          <li>Kommt der Alarm beim Wegdämmern: „Da ist der Alarm, das kenne ich.“ Liegen bleiben, weiteratmen. Er ebbt ab.</li>
          <li>Kreist der Kopf: Nachtbegleiter öffnen und Wörter mischen, gern mit Vorlesen und geschlossenen Augen.</li>
          <li>Wird es im Bett unerträglich: aufstehen, gedimmtes Licht, Hörbuch, zurück, wenn die Augen schwer werden.</li>
          <li>Nicht auf die Uhr schauen. Die Nacht wird morgen nicht bewertet.</li></ul>
        <div class="banner" style="margin-top:12px"><span class="tiny">Dein Satz</span><br><b>${esc(st.line)}</b></div>
        <button class="btn" id="ebN" style="margin-top:12px">Fertig, Abend beginnt</button>`);
      $('#ebN').onclick = () => { x.eb = 1; save(); closeSheet(); renderAll(); toast('Gut vorbereitet. Was jetzt kommt, darf einfach Abend sein.'); };
    }
  };
  draw();
}
function bedPracticeSheet() {
  openSheet(`<h2>🛏️ Bett ohne Ziel</h2><p class="mute">Eine kleine Übung, um die Verknüpfung „Bett = Alarm“ zu lösen. Am besten zu einer ruhigen Zeit, nicht kurz vor dem Schlafen.</p>
    <ol class="slsteps">${FIT.NIGHT.bed.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <div class="sltimer" id="bpT">10:00</div><button class="btn" id="bpGo">10 Minuten starten</button>`);
  let left = 600, iv = null;
  $('#bpGo').onclick = () => { if (iv) return; $('#bpGo').textContent = 'Läuft, einfach liegen …'; iv = setInterval(() => { if (!$('#bpT')) return clearInterval(iv); left--; $('#bpT').textContent = mmss(Math.max(0, left)); if (left <= 0) { clearInterval(iv); const x = (S.sleep[today()] = S.sleep[today()] || {}); x.bp = (x.bp || 0) + 1; save(); $('#bpGo').textContent = 'Geschafft. Gut gemacht.'; if (navigator.vibrate) navigator.vibrate(80); } }, 1000); };
}
function nightLearnSheet() {
  openSheet(`<h2>Warum der Alarm beim Einschlafen kommt</h2><ul class="facts" style="margin-top:10px">${FIT.NIGHT.learn.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="btn" id="nlOk" style="margin-top:12px">Verstanden</button>`);
  $('#nlOk').onclick = closeSheet;
}
/* Nachtbegleiter: fast schwarzer Vollbildmodus, keine Uhrzeit, nichts zu bewerten */
let NM = null;
function nightMode() {
  closeSheet(); nightStop();
  const el = document.createElement('div'); el.id = 'night'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Nachtbegleiter'); document.body.appendChild(el);
  NM = { el, timers: [], speak: false };
  const line = (S.sleep[today()] || {}).nl || (S.sleep[addD(today(), -1)] || {}).nl || FIT.NIGHT.lines[0];
  const menu = () => {
    nightClear();
    el.innerHTML = `<div class="nm-top"><button class="nm-x" id="nmX" aria-label="Schließen">Schließen</button></div>
      <div class="nm-body"><p class="nm-line">${esc(line)}</p>
      <button class="nm-b" data-nm="alarm"><b>Der Alarm ist da</b><span>Anspannung, Herzklopfen, hochgeschreckt</span></button>
      <button class="nm-b" data-nm="mix"><b>Der Kopf kreist</b><span>Wörter mischen, gern mit geschlossenen Augen</span></button>
      <button class="nm-b" data-nm="lie"><b>Ich liege einfach wach</b><span>Ohne Ziel, ohne Druck</span></button>
      <p class="nm-tip">Bildschirm ganz dunkel lassen. Wird es im Bett unerträglich: aufstehen, gedimmtes Licht, später zurück.</p></div>`;
  };
  const breathe = () => {
    nightClear();
    el.innerHTML = `<div class="nm-top"><button class="nm-x" data-nm="menu">Zurück</button></div><div class="nm-body">
      <p class="nm-line">Da ist der Alarm. Das kenne ich. Er darf da sein, er geht wieder.</p>
      <div class="nm-orb" id="nmOrb"></div><p class="nm-cue" id="nmCue">Einatmen durch die Nase</p>
      <p class="nm-tip">Länger aus- als einatmen. Nichts muss sich ändern. Nach ein paar Runden einfach weiter liegen.</p>
      ${speakToggle()}<button class="nm-b sm" data-nm="mix"><b>Danach: Wörter mischen</b></button></div>`;
    let n = 0; const orb = $('#nmOrb'), cue = $('#nmCue');
    const step = () => { if (!NM || n >= 20) { if (cue) cue.textContent = 'Gut so. Einfach weiter liegen.'; return; } const inh = n % 2 === 0; orb.classList.toggle('in', inh); orb.style.transitionDuration = inh ? '4s' : '6s'; cue.textContent = inh ? 'Einatmen durch die Nase' : 'Langsam ausatmen'; say(inh ? 'ein' : 'aus'); n++; NM.timers.push(setTimeout(step, inh ? 4000 : 6000)); };
    step();
  };
  const mix = () => {
    nightClear();
    el.innerHTML = `<div class="nm-top"><button class="nm-x" data-nm="menu">Zurück</button></div><div class="nm-body">
      <p class="nm-tip" style="margin-top:0">Stell dir jedes Wort kurz bildlich vor, eine Sekunde, ohne Geschichte daraus zu machen. Dann kommt das nächste. Abschweifen ist erwünscht.</p>
      <p class="nm-word" id="nmW">…</p>${speakToggle()}
      <p class="nm-tip">Läuft etwa 20 Minuten und hört dann leise auf.</p></div>`;
    const W = FIT.NIGHT.words.slice().sort(() => Math.random() - 0.5); let k = 0;
    const next = () => { if (!NM || k >= 100) { const w = $('#nmW'); if (w) w.textContent = '…'; return; } const w = W[k % W.length]; $('#nmW').textContent = w; say(w); k++; NM.timers.push(setTimeout(next, 12000)); };
    next();
  };
  const lie = () => {
    nightClear();
    el.innerHTML = `<div class="nm-top"><button class="nm-x" data-nm="menu">Zurück</button></div><div class="nm-body">
      <p class="nm-line">Du musst jetzt nichts schaffen.</p>
      <p class="nm-text">Nicht schlafen, nicht entspannen, nicht ruhig werden. Einfach im Dunkeln liegen. Wenn du magst: Augen offen lassen und dir vornehmen, gemütlich wach zu bleiben. Wenn Unruhe da ist, darf sie mitliegen. Dein Körper ruht trotzdem, und der Schlafdruck steigt mit jeder Minute.</p>
      <p class="nm-text">Morgen stehst du zur gewohnten Zeit auf und machst einen ganz normalen Tag. Mehr gehört heute Nacht nicht dazu.</p>
      <button class="nm-b sm" data-nm="mix"><b>Wörter mischen</b></button><button class="nm-b sm" data-nm="alarm"><b>Atmen</b></button></div>`;
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-nm],#nmX,#nmSpeak'); if (!b) return;
    if (b.id === 'nmX') return nightStop();
    if (b.id === 'nmSpeak') { NM.speak = !NM.speak; b.setAttribute('aria-pressed', NM.speak); b.textContent = NM.speak ? '🔈 Vorlesen an (leise)' : '🔇 Vorlesen aus'; if (!NM.speak && window.speechSynthesis) speechSynthesis.cancel(); return; }
    ({ menu, alarm: breathe, mix, lie })[b.dataset.nm]();
  });
  menu();
}
function speakToggle() { return 'speechSynthesis' in window ? `<button class="nm-speak" id="nmSpeak" aria-pressed="${!!(NM && NM.speak)}">${NM && NM.speak ? '🔈 Vorlesen an (leise)' : '🔇 Vorlesen aus'}</button>` : ''; }
function say(t) { try { if (!NM || !NM.speak || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = 0.75; u.pitch = 0.9; u.volume = 0.5; speechSynthesis.speak(u); } catch (e) { } }
function nightClear() { if (NM) { NM.timers.forEach(clearTimeout); NM.timers = []; } try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { } }
function nightStop() { if (!NM) return; nightClear(); NM.el.remove(); NM = null; }
function parkSheet() {
  const d = today();
  openSheet(`<h2>Gedanken parken</h2><p class="mute">Schreib auf, was im Kopf ist. Zu jedem Punkt: ein nächster kleiner Schritt oder „heute nicht lösbar“. Bleibt nur auf diesem iPhone.</p>
  <div class="fld"><textarea id="parkT" rows="8" placeholder="Was kreist gerade? → nächster Schritt">${esc(S.park[d] || '')}</textarea></div>
  <button class="btn" id="parkS">Geparkt, für heute erledigt</button>`);
  $('#parkS').onclick = () => { const t = $('#parkT').value.trim(); if (t) S.park[d] = t; else delete S.park[d]; const e = (S.sleep[d] = S.sleep[d] || {}); e.ev = { ...(e.ev || {}), park: 1 }; save(); closeSheet(); renderAll(); toast('Geparkt. Morgen ist auch noch ein Tag.'); };
}

/* Fokus: persönliches Ziel, neutral benannt. Kein Druck: ein Neustart löscht nichts. */
function fokusStats(d) {
  const F = S.fokus; let cur = 0, x = F[d] === 1 ? d : addD(d, -1);
  while (F[x] === 1) { cur++; x = addD(x, -1); }
  let best = 0, run = 0; for (const k of Object.keys(F).sort()) { if (F[k] === 1) { run++; best = Math.max(best, run); } else run = 0; }
  const mo = d.slice(0, 7); const month = Object.entries(F).filter(([k, v]) => k.startsWith(mo) && v === 1).length;
  return { cur, best: Math.max(best, cur), month };
}
let momT = 0;
function momentSheet() {
  const why = S.set.fokusWhy || '';
  openSheet(`<h2>🌊 Der Moment geht vorbei</h2>
  <p class="mute">Ein Drang ist wie eine Welle: Er steigt, erreicht eine Spitze und flacht wieder ab, meist innerhalb von 10–20 Minuten. Du musst nichts tun außer die Welle vorbeiziehen lassen.</p>
  ${why ? `<div class="banner" style="margin:12px 0"><b>Dein Warum:</b> ${esc(why)}</div>` : ''}
  <div style="text-align:center;margin:14px 0"><b id="momN" style="font-size:44px;font-weight:800">10:00</b><button class="btn" id="momGo" style="margin-top:8px">10 Minuten starten</button></div>
  <h3>In der Zwischenzeit, such dir eins aus</h3>
  <ul class="list">
   <li><span class="grow"><b>Ortswechsel</b><div class="tiny">Handy weglegen und raus aus dem Raum, am besten kurz an die frische Luft.</div></span></li>
   <li><span class="grow"><b>Bewegen</b><div class="tiny">20 Kniebeugen, 15 Liegestütze oder 20 Kettlebell-Swings. Sport ist bei dir das beste Ventil gegen Unruhe.</div></span></li>
   <li><span class="grow"><b>Kurz erfrischen</b><div class="tiny">Ein Glas Wasser trinken, Gesicht waschen, Fenster auf.</div></span></li>
   <li><span class="grow"><b>Atmen</b><div class="tiny">4 Sekunden durch die Nase ein, 6 Sekunden aus, zehnmal.</div></span></li>
   <li><span class="grow"><b>Jemandem schreiben</b><div class="tiny">Irgendwas, ein kurzer Gruß an einen Freund reicht.</div></span></li>
  </ul>
  <div class="fld"><label for="momWhy">Mein Warum (bleibt nur auf diesem iPhone)</label><input id="momWhy" value="${esc(why)}" placeholder="z. B. klarer Kopf, besser schlafen"></div>
  <p class="tiny">Ob es klappt oder nicht: Du entscheidest später auf der Fokus-Karte, was du einträgst. Kein Druck.</p>`);
  $('#momWhy').onchange = () => { S.set.fokusWhy = $('#momWhy').value.trim(); save(); };
  $('#momGo').onclick = () => {
    const end = Date.now() + 600000; clearInterval(momT); $('#momGo').classList.add('hide');
    momT = setInterval(() => { const el = $('#momN'); if (!el) return clearInterval(momT); const l = Math.max(0, Math.round((end - Date.now()) / 1000)); el.textContent = Math.floor(l / 60) + ':' + pad2(l % 60); if (!l) { clearInterval(momT); beep(); el.textContent = 'Welle vorbei 🌿'; } }, 500);
  };
}
function renderFokus() {
  const el = $('#fokusCard'); if (!S.set.fokus) { el.classList.add('hide'); return; } el.classList.remove('hide');
  const d = today(), st = fokusStats(d), v = S.fokus[d];
  let cells = ''; for (let i = 13; i >= 0; i--) { const x = addD(d, -i), f = S.fokus[x]; cells += `<button class="${f === 1 ? 'y' : f === 0 ? 'n' : ''} ${x === d ? 't' : ''}" data-fk="${x}" aria-label="${dLong(x)}: ${f === 1 ? 'geschafft' : f === 0 ? 'nicht geschafft' : 'offen'}">${WD[wd(x)]}<br>${f === 1 ? '✓' : f === 0 ? '·' : ''}</button>`; }
  el.innerHTML = `<div class="row sb"><h3>🌿 Fokus</h3><span class="pill acc">${st.cur} ${st.cur === 1 ? 'Tag' : 'Tage'}</span></div>
  <p class="mute">Dein persönliches Ziel. ${st.month} Fokus-Tage diesen Monat${st.best > st.cur ? `, Bestwert ${st.best}` : ''}.</p>
  <div class="fk">${cells}</div>
  <div class="two" style="margin-top:12px"><button class="btn ${v === 1 ? 'ghost' : ''}" data-fkt="1">${v === 1 ? 'Heute ✓' : 'Heute geschafft'}</button><button class="btn ghost" data-fkt="0">${v === 0 ? 'Neustart ✓' : 'Heute nicht'}</button></div>
  <button class="btn ghost" data-moment style="margin-top:10px">🌊 Schwieriger Moment? Überbrücken</button>
  <p class="tiny" style="margin-top:8px">Tage antippen zum Nachtragen. Ein Neustart ist kein Scheitern: Alle geschafften Tage zählen weiter.</p>`;
}

/* Wochenrückblick (Mo/Di für die Vorwoche, So für die laufende) */
function weekSummary(m) {
  const e = addD(m, 6), ww = S.wo.filter(w => w.date >= m && w.date <= e), wf = weekFood(m);
  let sick = 0; for (let i = 0; i < 7; i++) if (isSick(addD(m, i))) sick++;
  const str = ww.filter(isStrength).length, runs = ww.filter(w => w.type === 'run').length;
  const wts = Object.entries(S.wt).filter(([d]) => d >= m && d <= e).map(x => x[1]);
  const need = sick >= 4 ? 1 : sick >= 2 ? 2 : 3;
  const good = str >= need && (wf.logged < 3 || (wf.protDays >= Math.min(4, wf.logged) && (wf.quote == null || wf.quote >= 0.9)));
  let cl = 0, inR = 0; for (let i = 0; i < 7; i++) { const x = addD(m, i); if (fest(x)) continue; const ev = dayEval(x); if (ev.closed && ev.t.n) { cl++; if (ev.ok) inR++; } }
  return { m, str, runs, wf, sick, good, wt: wts.length ? wts[wts.length - 1] : null, need, cl, inR };
}
function focusFor(s) {
  const pl = FIT.ROTATION.flatMap(k => sessEx(k)).filter(e => plateau(e.id));
  if (s.sick >= 3) return 'Erst richtig gesund werden. Danach startet die App mit 90 % der Gewichte.';
  if (s.str < s.need) return 'Trag dir die 3 Studio-Termine fest in den Kalender ein (Mo, Mi, Sa). Fällt einer aus, nimm Do oder So.';
  if (s.wf.logged >= 3 && s.wf.protDays < 4) return 'Fokus Eiweiß: Nimm jeden Morgen das Eiweiß-Müsli (+20 g) und abends ein Rezept mit ★.';
  if (s.wf.quote != null && s.wf.quote < 0.9) return 'Fokus Süßes: Leg dir Iso Clear oder Skyr-Mousse für den Abend bereit, bevor die Lust kommt.';
  if (pl.length) return `Plateau bei ${pl[0].n}: In der nächsten Einheit 10 % leichter und sauber wieder aufbauen (Knopf im Training).`;
  const adv = kcalAdvice(); if (adv) return adv.text;
  if (s.runs === 0) return 'Diese Woche ein lockerer Lauf, auch nur 20 Minuten, damit du drin bleibst.';
  return 'Weiter so! Versuch bei einer Hauptübung eine Wiederholung mehr als letztes Mal.';
}
function renderReview() {
  const d = today(), w = wd(d);
  let m = null;
  if (w <= 1) m = addD(monday(d), -7); else if (w === 6) m = monday(d);
  if (!m || dayNum(m) < dayNum(S.set.start) || S.rev[m]) { $('#reviewHost').innerHTML = ''; return; }
  const s = weekSummary(m);
  $('#reviewHost').innerHTML = `<section class="card"><div class="row sb"><h2>Wochenrückblick</h2><span class="pill ${s.good ? 'ok' : 'warn'}">${s.good ? 'Gute Woche ✓' : 'Ausbaufähig'}</span></div>
  <p class="mute">Woche ${weekNo(m)} · ${dShort(m)}–${dShort(addD(m, 6))}</p>
  <div class="stats"><div class="stat"><b>${s.str}</b><span>Kraft</span></div><div class="stat"><b>${s.runs}</b><span>Läufe</span></div><div class="stat"><b>${s.wf.quote == null ? '–' : Math.round(s.wf.quote * 100) + '%'}</b><span>sinnvoll</span></div></div>
  ${s.cl ? `<p class="tiny" style="margin-top:8px">Tage im Rahmen: ${s.inR} von ${s.cl} abgeschlossenen.</p>` : ''}
  <div class="banner" style="margin-bottom:0"><b>Fokus nächste Woche:</b> ${esc(focusFor(s))}</div>
  <button class="btn ghost" data-revok="${m}" style="margin-top:12px">Gelesen</button></section>`;
}

/* ---------- Training-Ansicht ---------- */
let editMode = false;
function renderTraining() {
  const d = today(), p = planFor(d), ng = p.kind === 'gym' ? p.s : nextGym(d), ss = FIT.SESSIONS[ng];
  $('#homeSw').checked = !!S.set.home;
  $('#trHero').innerHTML = `<div class="nextlbl">${p.kind === 'gym' && !woOn(d).some(w => GYM.includes(w.type)) ? 'Heute dran' : 'Nächste Studio-Einheit'}</div>
   <h2 style="font-size:24px;margin-top:2px">${SESS_ICO[ng]} ${ss.name}${S.set.home ? ' daheim' : ''}</h2><p class="mute">${ss.sub} · Woche ${Math.max(1, weekNo(d))}: ${phaseName(d)}</p>
   <button class="btn" data-start="${ng}" style="margin-top:14px">Training starten</button>
   <div class="row" style="margin-top:10px">${FIT.ROTATION.filter(k => k !== ng).map(k => `<button class="btn ghost sm" data-start="${k}" style="flex:1">${FIT.SESSIONS[k].name} stattdessen</button>`).join('')}</div>
   <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-run="easy" style="flex:1">🏃 Lauf eintragen</button><button class="btn ghost sm" data-other style="flex:1">⚡ Anderes</button></div>`;
  $('#editEx').textContent = editMode ? 'Fertig' : 'Bearbeiten';
  $('#sessList').innerHTML = `<p class="tiny">Übung antippen für Animation und Anleitung.</p>` + FIT.ROTATION.map(k => {
    const s = FIT.SESSIONS[k];
    return `<details class="sess" ${editMode ? 'open' : ''}><summary><span class="dot" style="background:${s.color}"></span><div class="grow" style="flex:1"><b>${s.name}</b><div class="tiny">${s.sub}</div></div><span class="tiny">${sessEx(k).length} Übungen</span>${!S.set.home && sessEx(k).some(e => plateau(e.id)) ? ' <span class="pill warn">Plateau</span>' : ''}</summary>
    <ol>${sessEx(k).map(e => { const t = targetFor(e, S.set.home, d); return `<li>${editMode ? esc(t.n) : `<a href="#" data-techsheet="${k}|${e.id}" style="color:inherit">${esc(t.n)}</a>`} <span class="tiny">· ${t.s}×${t.t}${t.kind === 't' ? ' Sek.' : ''}${t.w ? ' · ' + nf(t.w) + ' kg' : ''}</span>${plateau(e.id) && !S.set.home ? ' <span class="pill warn">Plateau</span>' : ''}${editMode ? ` <button class="btn ghost sm" data-editex="${k}|${e.id}" style="min-height:32px;padding:0 10px;margin-left:4px">✎</button>` : ''}</li>`; }).join('')}</ol>
    ${editMode ? `<div style="padding:0 14px 14px"><button class="btn ghost sm" data-addex="${k}">+ Übung hinzufügen</button></div>` : ''}</details>`;
  }).join('');
  const hc = FIT.HOME[S.homeIdx % FIT.HOME.length];
  const hb = S.hbest || {}, mmss = x => Math.floor(x / 60) + ':' + pad2(x % 60);
  $('#homeCard').innerHTML = `<h2>Home-Workouts</h2><p class="mute">Freeletics-Stil mit deiner Ausrüstung: erst Kraft mit Pausen, dann ein Zirkel auf Runden. Reihum A → D, Wiederholungen steigen automatisch. Bei Hustenreiz: Variante ohne Springen.</p>
   ${FIT.HOME.map(c => `<details class="sess"><summary><span class="dot" style="background:${c === hc ? 'var(--acc)' : 'var(--line)'}"></span><div style="flex:1"><b>${c.name}</b><div class="tiny">ca. ${c.dur} Min.${hb[c.id] ? ' · Bestzeit ' + mmss(hb[c.id]) : ''}${c === hc ? ' · als Nächstes dran' : ''}</div></div></summary><div style="padding:0 14px 14px"><p class="tiny" style="margin-bottom:8px">${esc(c.note)}</p>${homeBlocksHTML(c)}<button class="btn sm" data-home="${c.id}" style="margin-top:10px">Starten</button></div></details>`).join('')}`;
  { const a = FIT.AWAY, n = S.wo.filter(w => w.type === 'home' && w.c === 'U').length;
    $('#awayCard').innerHTML = `<div class="row sb"><h2>🧳 Unterwegs</h2><span class="pill hot">ohne Equipment</span></div><p class="mute">${esc(a.note)}</p>
     <div class="ovgrid" style="margin-top:4px"><div class="ovt"><span>Dauer</span><b style="font-size:20px">ca. ${a.dur} Min.</b><small>4 Kraftübungen × 4 · 6er-Zirkel × 5</small></div><div class="ovt"><span>${hb.U ? 'Bestzeit' : 'Bisher'}</span><b style="font-size:20px">${hb.U ? mmss(hb.U) : n + '×'}</b><small>${n ? n + '× gemacht' : 'noch nicht gemacht'}</small></div></div>
     <details class="fold" style="margin-top:12px"><summary><h3 style="font-size:15px">Übungen ansehen</h3></summary><div style="padding-top:8px">${homeBlocksHTML(a)}</div></details>
     <button class="btn" data-home="U" style="margin-top:12px">Unterwegs-Workout starten</button>
     <p class="tiny" style="margin-top:8px">Zählt wie ein Home-Workout (Kalorien, Wasser, Woche), schiebt aber die Reihe A–D nicht weiter.</p>`; }
  const rp = runPhase(d), lr = longRunMin(d);
  const runs = S.wo.filter(w => w.type === 'run');
  $('#runCard').innerHTML = `<div class="row sb"><h2>Laufen</h2><span class="pill acc">${rp.name}</span></div><p class="mute">${esc(rp.text)}</p>
   <div class="stats"><div class="stat"><b>${rp.perWeek}×</b><span>pro Woche</span></div><div class="stat"><b>${rp.easy[0]}–${rp.easy[1]}</b><span>Min. locker</span></div><div class="stat"><b>${rp.long ? lr[0] : '–'}</b><span>Min. lang</span></div></div>
   <p class="tiny" style="margin-top:10px">Phasen: Dranbleiben bis Februar → Grundlage März/April → Halbmarathon-Aufbau ab Mai. Läufe bisher: ${runs.length}${runs.length ? ', zuletzt am ' + dShort(runs[runs.length - 1].date) : ''}</p>
   <button class="btn" data-run="easy" style="margin-top:12px">Lauf eintragen</button>`;
  $('#elbowList').innerHTML = FIT.ELBOW.map(x => `<li>${esc(x)}</li>`).join('');
  const last = S.wo.slice(-12).reverse();
  $('#woCount').textContent = S.wo.length ? `${S.wo.length} gesamt` : '';
  $('#woList').innerHTML = last.length ? last.map((w, i) => `<li><span style="font-size:22px">${SESS_ICO[w.type] || '✅'}</span><div class="grow"><b>${esc(woTitle(w))}</b><div class="tiny">${dLong(w.date)}${w.dur ? ' · ' + w.dur + ' Min.' : ''}${w.prs ? ' · ' + w.prs + ' Rekord' + (w.prs > 1 ? 'e' : '') : ''}</div></div><button class="x" data-delwo="${S.wo.length - 1 - i}" aria-label="Eintrag löschen">×</button></li>`).join('') : '<li class="mute">Noch nichts eingetragen. Deine erste Einheit wartet.</li>';
}

/* ---------- Technik ---------- */
const vidURL = n => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(String(n).replace(/\s*\(.*?\)\s*/g, ' ').trim() + ' richtige Ausführung');
function techHTML(id, home, extraTip, name) {
  const T = ((id.startsWith('hx_') || id.startsWith('a_')) && FIT.TECH[id]) || FIT.TECH[(home ? 'h_' : '') + id] || (!home && FIT.TECH[id]);
  if (!T) return `<div class="tech"><p class="tiny">Für diese Übung gibt es noch keine Anleitung.${extraTip ? ' ' + esc(extraTip) : ''}</p></div>`;
  const mus = window.FITANIM && FITANIM.mus ? FITANIM.mus(T.anim) : '', vn = name || T.n || '';
  return `<div class="tech">${window.FITANIM && FITANIM.has(T.anim) ? `<div class="animbox"><svg viewBox="0 0 160 116" data-anim="${T.anim}" role="img" aria-label="Animation der Bewegung${mus ? ', Zielmuskeln: ' + esc(mus) : ''}"></svg><div class="lbl">&nbsp;</div>${mus ? `<div class="mus"><i></i>Zielmuskeln: ${esc(mus)}</div>` : ''}</div>` : ''}
  ${vn ? `<a class="btn ghost sm vid" href="${vidURL(vn)}" target="_blank" rel="noopener">▶ Technik-Video mit echten Trainer:innen</a>` : ''}
  <b style="font-size:14px">So geht's</b><ol>${T.how.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
  ${T.err && T.err.length ? `<b style="font-size:14px">Typische Fehler</b><ul>${T.err.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  ${extraTip ? `<p class="tiny" style="margin-top:6px">💡 ${esc(extraTip)}</p>` : ''}</div>`;
}
function mountAnims(root) {
  if (!window.FITANIM) return;
  (root || document).querySelectorAll('svg[data-anim]:not([data-on])').forEach(svg => { svg.dataset.on = 1; FITANIM.play(svg, svg.dataset.anim, svg.nextElementSibling); });
}
function techSheet(k, id) {
  const e = sessEx(k).find(x => x.id === id); if (!e) return;
  const home = !!S.set.home && !!e.home;
  openSheet(`<h2>${esc(home ? e.home.n : e.n)}</h2><p class="mute">${FIT.SESSIONS[k].name}${home ? ' · daheim' : ''}</p>${techHTML(id, home, home ? '' : e.tip, home ? e.home.n : e.n)}`);
  mountAnims($('#sheetHost'));
}

/* ---------- Alternative Übung: ersetzt eine Übung nur in diesem Training ----------
   Gleiche Muskeln, eigener Fortschritt unter 'a_<id>'. Der Plan und der Fortschritt der Originalübung bleiben unberührt. */
(() => { for (const L of [...Object.values(FIT.ALT || {}), ...Object.values(FIT.ALT_H || {})]) for (const a of L)
  FIT.TECH['a_' + a.id] = { n: a.n, anim: a.anim, how: a.how || ['Bewegung ruhig und vollständig ausführen.', 'Lieber eine Wiederholung weniger als unsauber.', 'Ausatmen bei der Anstrengung, ruhig durch die Nase einatmen.'], err: [] }; })();
function lastAny(id) { for (let i = S.wo.length - 1; i >= 0; i--) { const w = S.wo[i]; if (w.ex && w.ex[id]) return { d: w.date, sets: w.ex[id] }; } return null; }
const lastTxt = lp => lp ? lp.sets.map(s => (s.w ? nf(s.w) + '×' : '') + s.r).join(', ') + ' (' + dShort(lp.d) + ')' : '';
function altOptions(c, e) {
  const o = e.orig || e;
  if (c.circuit) return (FIT.ALT_HX[o.hx] || []).filter(k => c.hc !== 'U' || !FIT.HX_EQUIP.includes(k)).map(k => ({ key: k, n: FIT.HX[k].n, anim: FIT.HX[k].anim, kind: FIT.HX[k].kind === 't' ? 't' : 'bw', hx: 1 }));
  return ((c.home ? FIT.ALT_H : FIT.ALT)[o.id] || []).map(a => ({ key: a.id, n: a.n, anim: a.anim, kind: a.kind || 'bw', a }));
}
function altStart(c, e, opt) {
  const o = e.orig || e, pid = 'a_' + opt.key, a = opt.a;
  let pr = S.prog[pid];
  if (!pr) {
    const ow = (S.prog[o.id] && S.prog[o.id].w) || (o.sets[0] && o.sets[0].w) || 0;
    pr = { w: opt.kind === 'w' ? roundTo(a.w != null ? a.w : ow * a.f, a.inc || 2.5) : 0, t: opt.kind === 't' ? 30 : o.kind === 't' ? 10 : o.lo, st: 0 };
  }
  let w = pr.w; if (c.deload || c.reduced) w = roundTo(w * 0.9, (a && a.inc) || 2.5);
  return { pr, w };
}
function altSheet(i) {
  const c = S.cur; if (!c) return; const e = c.ex[i], o = e.orig || e, opts = altOptions(c, e);
  const mus = k => window.FITANIM && FITANIM.mus ? FITANIM.mus(k) : '';
  const row = (opt, j) => {
    const cur = e.orig && (c.circuit ? e.hx === opt.key : e.id === 'a_' + opt.key);
    let meta = mus(opt.anim);
    if (!c.circuit) { const st = altStart(c, e, opt), lp = lastAny('a_' + opt.key); meta += (meta ? ' · ' : '') + (opt.kind === 'w' ? 'Start ' + nf(st.w) + ' kg' : opt.kind === 't' ? 'Halten' : 'Körpergewicht') + (lp ? ' · zuletzt ' + lastTxt(lp) : ''); }
    return `<button class="altr" data-altpick="${i}|${j}" ${cur ? 'aria-pressed="true"' : ''}><div><b>${esc(opt.n)}</b><span>${esc(meta)}</span></div><i>${cur ? '✓' : '⇄'}</i></button>`;
  };
  openSheet(`<h2>Alternative für heute</h2><p class="mute">Statt <b>${esc(o.n)}</b>. Gleiche Muskeln, gilt nur für dieses Training. Beim nächsten Mal steht wieder die gewohnte Übung im Plan.</p>
    <div class="altl">${opts.map(row).join('')}</div>
    ${e.orig ? `<button class="btn ghost" data-altpick="${i}|orig" style="margin-top:12px">↺ Zurück zu ${esc(o.n)}</button>` : ''}
    <p class="tiny" style="margin-top:12px">Die Alternative hat ihren eigenen Verlauf: Beim nächsten Tausch schlägt die App dein letztes Gewicht vor.</p>`);
  $('#sheetHost .sheet').addEventListener('click', ev => { const b = ev.target.closest('[data-altpick]'); if (!b) return; const [a, j] = b.dataset.altpick.split('|'); applyAlt(+a, j); });
}
function applyAlt(i, j) {
  const c = S.cur; if (!c) return; const e = c.ex[i], o = e.orig || JSON.parse(JSON.stringify(e));
  if (j === 'orig') { c.ex[i] = o; save(); closeSheet(); renderPlayer(); toast('Wieder ' + o.n); return; }
  const opt = altOptions(c, e)[+j]; if (!opt) return;
  let ne;
  if (c.circuit) {
    const hx = FIT.HX[opt.key], kind = opt.kind, same = kind === (o.kind === 't' ? 't' : 'bw');
    const lo = same ? o.lo : kind === 't' ? 30 : 10, hi = same ? o.hi : kind === 't' ? 60 : 20, id = hKey(c.hc, o.bi, opt.key);
    const r = clamp((S.hprog || {})[id] || (same ? o.sets[0].r : lo), lo, hi);
    ne = { ...o, id, hx: opt.key, tk: 'hx_' + opt.key, n: hx.n, kind, lo, hi, easy: hx.easy || '', last: '', sets: o.sets.map(() => ({ w: 0, r, ok: 0 })) };
    const prev = S.wo.filter(w => w.type === 'home' && w.ex && w.ex[id]).pop(); if (prev) ne.last = prev.ex[id].map(s => s.r).join(', ') + ' (' + dShort(prev.date) + ')';
  } else {
    const { pr, w } = altStart(c, e, opt), pid = 'a_' + opt.key, kind = opt.kind;
    const lo = kind === 't' ? 30 : o.kind === 't' ? 10 : o.lo, hi = kind === 't' ? 60 : o.kind === 't' ? 20 : o.hi;
    ne = { id: pid, alt: o.id, tk: pid, n: opt.n, kind, lo, hi, inc: (opt.a && opt.a.inc) || 0, tip: '', rest: o.rest, last: lastTxt(lastAny(pid)),
      note: `Ersatz für „${o.n}“, nur heute.`, sets: o.sets.map(() => ({ w, r: clamp(pr.t, lo, hi), ok: 0 })) };
  }
  ne.orig = o; c.ex[i] = ne; save(); closeSheet(); renderPlayer(); $('#player').scrollTop = 0; toast('Heute: ' + ne.n);
}

/* ---------- Trainings-Player ---------- */
let wakeLock = null;
async function keepAwake() { try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { } }
function startSession(k) {
  if (S.cur && !confirmReplace()) return;
  const d = today(), home = !!S.set.home;
  const ex = sessEx(k).map(e => {
    const t = targetFor(e, home, d);
    const lp = home ? null : lastPerf(e.id);
    return { id: e.id, n: t.n, kind: t.kind, lo: t.lo, hi: t.hi, tip: home ? '' : (e.tip || ''), note: t.note || '', rest: e.rest || 90,
      last: lp ? lp.sets.map(s => (s.w ? nf(s.w) + '×' : '') + s.r).join(', ') + ' (' + dShort(lp.d) + ')' : '',
      sets: Array.from({ length: t.s }, () => ({ w: t.w, r: t.t, ok: 0 })) };
  });
  S.cur = { type: k, name: FIT.SESSIONS[k].name + (home ? ' daheim' : ''), home, date: d, start: Date.now(), deload: isDeload(d) && !home, reduced: !!S.reduceNext && !home, ex, stretch: FIT.SESSIONS[k].stretch.map(() => 0) };
  save(); openPlayer();
}
function confirmReplace() { return confirm('Es läuft noch ein Training. Verwerfen und neu starten?'); }
function openPlayer() {
  const c = S.cur; if (!c) return;
  $('#player').classList.remove('hide'); document.body.style.overflow = 'hidden'; keepAwake(); safe(renderPill);
  renderPlayer();
}
/* Zirkel: nach einer Übung direkt die nächste derselben Runde; nach der letzten Übung Rundenpause */
function zirkelNext(c, i, j) {
  const g = c.ex.map((x, k) => ({ x, k })).filter(o => o.x.grp === c.ex[i].grp);
  const nextIn = g.find(o => o.k > i && !o.x.sets[j].ok) || g.find(o => !o.x.sets[j].ok);
  let msg = null, sec = 0;
  if (nextIn) { c.fi = nextIn.k; }
  else {
    const nr = g.find(o => o.x.sets.some(s => !s.ok));
    if (nr) { c.fi = nr.k; sec = c.ex[i].rr; msg = `Gleich Runde ${nr.x.sets.findIndex(s => !s.ok) + 1}`; }
    else { const nx = c.ex.findIndex(x => !x.sets.every(y => y.ok)); if (nx >= 0) c.fi = nx; sec = nx >= 0 ? 60 : 0; msg = nx >= 0 ? 'Zirkel geschafft · als Nächstes: ' + c.ex[nx].n : null; if (nx < 0) toast('Alle Runden geschafft 💪 Jetzt dehnen und speichern.'); }
  }
  save(); renderPlayer(); $('#player').scrollTop = 0;
  if (sec) startRest(sec, msg);
}
function closePlayer() { clearInterval(plT); setTimeout(() => safe(renderPill), 0); $('#player').classList.add('hide'); document.body.style.overflow = ''; stopRest(); try { wakeLock && wakeLock.release(); } catch (e) { } wakeLock = null; }
const restTxt = r => r >= 60 ? Math.floor(r / 60) + ':' + pad2(r % 60) : r + ' Sek.';
const exGoal = e => e.tk ? `${e.sets.length} ${e.grp != null ? 'Runden' : 'Sätze'} × ${e.sets[0].r}${e.kind === 't' ? ' Sek.' : ''}` : `${e.sets.length} × ${e.lo}–${e.hi}${e.kind === 't' ? ' Sek.' : ''}`;
const exLoad = e => e.kind === 'w' ? nf(e.sets[0].w) + ' kg' : e.kind === 't' ? 'Halten' : e.tk ? (e.grp != null ? 'Zirkel' : 'Kraft') : 'Körpergewicht';
function plFocus(c) {
  if (c.fi == null || c.fi >= c.ex.length) { const i = c.ex.findIndex(e => !e.sets.every(s => s.ok)); c.fi = i < 0 ? c.ex.length - 1 : i; }
  return c.fi;
}
function plClock() { const el = $('#plClock'), c = S.cur; if (!el || !c) return; const m = Math.max(0, Math.floor((Date.now() - c.start) / 1000)); el.textContent = `${Math.floor(m / 60)}:${pad2(m % 60)}`; }
let plT = 0;
function renderPlayer() {
  const c = S.cur; if (!c) return;
  const doneSets = c.ex.reduce((a, e) => a + e.sets.filter(s => s.ok).length, 0), allSets = c.ex.reduce((a, e) => a + e.sets.length, 0);
  const i = plFocus(c), e = c.ex[i], fin = e.sets.every(s => s.ok), allFin = c.ex.every(x => x.sets.every(s => s.ok));
  const td = FIT.TECH && (e.tk ? FIT.TECH[e.tk] : FIT.TECH[(c.home ? 'h_' : '') + e.id]), an = !e.showTech && td && window.FITANIM && FITANIM.has(td.anim) ? `<svg viewBox="0 0 160 116" data-pose="${td.anim}" aria-hidden="true"></svg>` : '';
  const others = c.ex.map((x, k) => ({ x, k })).filter(o => o.k !== i);
  const next = others.filter(o => !o.x.sets.every(s => s.ok)), done = others.filter(o => o.x.sets.every(s => s.ok));
  const row = o => `<button class="plnx ${o.x.sets.every(s => s.ok) ? 'ok' : ''}" data-fx="${o.k}"><div><b>${esc(o.x.n)}</b><span>${o.x.sets.every(s => s.ok) ? o.x.sets.filter(s => s.ok).length + ' Sätze erledigt' : exGoal(o.x) + ' · ' + exLoad(o.x)}</span></div>${o.x.sets.every(s => s.ok) ? '<i class="okdot">✓</i>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'}</button>`;
  $('#player').innerHTML = `<div class="top"><div class="wrap pltop">
    <button class="plic" id="plMin" aria-label="Minimieren"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
    <div class="plmid"><div class="tiny">${esc(c.name)} · ${e.grp != null ? `Runde ${Math.min(e.nr, e.sets.filter(s => s.ok).length + 1)} von ${e.nr}` : `Übung ${i + 1} von ${c.ex.length}`}${c.deload ? ' · Entlastung' : ''}</div><b id="plClock">0:00</b></div>
    <button class="btn sm" id="plDone">Fertig</button></div>
    <div class="wrap plpw"><div class="plprog" role="progressbar" aria-label="${doneSets} von ${allSets} Sätzen" aria-valuenow="${doneSets}" aria-valuemax="${allSets}"><i style="width:${allSets ? doneSets / allSets * 100 : 0}%"></i></div></div></div>
  <div class="wrap">
  ${c.ex.some(x => /Nach der Pause/.test(x.note || '')) ? '<div class="banner warn">Nach der Pause: Heute alle Gewichte auf 90 %. Ganz entspannt wieder reinkommen.</div>' : ''}${c.deload ? '<div class="banner warn">Entlastungswoche: ein Satz weniger, 90 % Gewicht.</div>' : ''}
  <div class="card plcur ${fin ? 'donex' : ''}">
    <div class="plhead">${an ? `<div class="plan">${an}</div>` : ''}<div style="flex:1"><h1>${esc(e.n)}</h1>
      <div class="pltgt">${e.grp != null ? `Zirkel: ${e.sets[0].r}${e.kind === 't' ? ' Sek.' : ' Wdh.'} pro Runde · ohne Pause weiter, ${restTxt(e.rr)} Pause nach der Runde` : `Ziel ${exGoal(e)} · Pause ${restTxt(e.rest)}`}</div>
      ${e.last ? `<div class="tiny" style="margin-top:2px">Letztes Mal: ${esc(e.last)}</div>` : ''}
      <div class="plbtns"><button class="pllink" data-tech="${i}">${e.showTech ? 'Technik ausblenden' : 'Technik ansehen'}</button>${altOptions(c, e).length && !e.sets.some(s => s.ok) ? `<button class="pllink" data-alt="${i}">⇄ ${e.orig ? 'Andere Übung' : 'Alternative'}</button>` : ''}</div></div></div>
    ${e.orig ? `<div class="altnote">⇄ Ersatz für <b>${esc(e.orig.n)}</b>, nur heute.${e.sets.some(s => s.ok) ? '' : ` <button class="pllink" data-altpick="${i}|orig">Zurück</button>`}</div>` : ''}
    ${e.note && !e.orig && !/Nach der Pause/.test(e.note) ? `<div class="tipx">${esc(e.note)}</div>` : ''}
    ${e.easy ? `<div class="tipx">🫁 ${esc(e.easy)}</div>` : ''}
    ${e.kind === 't' ? `<button class="btn ghost sm" data-hold="${e.sets[0].r}" style="margin-top:10px">▶ ${e.sets[0].r} Sek. Countdown</button>` : ''}
    ${e.showTech ? techHTML(e.tk || e.id, c.home, e.tip, e.n) : ''}
    ${!c.home && plateau(e.id) ? `<div class="plateau">Plateau: 3 Einheiten ohne Fortschritt. <button class="btn sm ghost" data-reset="${e.id}" style="min-height:32px;margin-top:6px">10 % leichter neu aufbauen</button></div>` : ''}
    <div class="sethead"><span>${e.grp != null ? 'Runde' : 'Satz'}</span><span>${e.kind === 'w' ? 'kg' : ''}</span><span>${e.kind === 't' ? 'Sek.' : 'Wdh.'}</span><span></span></div>
    ${e.sets.map((s, j) => `<div class="setr ${s.ok ? 'ok' : ''}"><span class="n">${j + 1}</span>${e.kind === 'w' ? `<input type="text" inputmode="decimal" autocomplete="off" value="${nf(s.w, 2)}" data-sw="${i}|${j}" aria-label="Gewicht Satz ${j + 1}">` : '<span class="tiny" style="text-align:center">–</span>'}<input type="text" inputmode="numeric" pattern="[0-9]*" value="${s.r}" data-sr="${i}|${j}" aria-label="Wiederholungen Satz ${j + 1}"><button class="ck" data-ok="${i}|${j}" aria-label="Satz ${j + 1} ${s.ok ? 'zurücksetzen' : 'abhaken'}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></button></div>`).join('')}
    <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-addset="${i}">+ ${e.grp != null ? 'Runde' : 'Satz'}</button>${e.sets.length > 1 ? `<button class="btn ghost sm" data-rmset="${i}">− ${e.grp != null ? 'Runde' : 'Satz'}</button>` : ''}${fin && next.length ? `<button class="btn sm" data-fx="${next[0].k}" style="margin-left:auto">Nächste Übung</button>` : ''}</div>
  </div>
  ${next.length ? `<div class="plsec">Danach</div><div class="plnxl">${next.map(row).join('')}</div>` : ''}
  ${done.length ? `<div class="plsec">Erledigt</div><div class="plnxl">${done.map(row).join('')}</div>` : ''}
  <div class="plsec">Zum Schluss</div>
  <div class="card ${allFin ? 'plcur' : ''}" style="margin-top:8px"><h3>Dehnen</h3>${(c.stl || FIT.SESSIONS[c.type].stretch).map((s, k) => `<label class="chk"><input type="checkbox" data-st="${k}" ${c.stretch[k] ? 'checked' : ''}><span>${esc(s[0])} <span class="tiny">${esc(s[1])}</span></span></label>`).join('')}</div>
  ${allFin ? `<button class="btn" data-finish style="margin-top:6px">Training speichern</button>` : ''}
  <button class="btn ghost" id="plDrop" style="margin-top:10px">Verwerfen</button>
  <p class="tiny" style="margin-top:10px;text-align:center">Werte eintippen, dann Haken antippen. Der Pausentimer startet automatisch.</p></div>`;
  mountAnims($('#player'));
  $$('#player svg[data-pose]').forEach(g => { try { FITANIM.draw(g, g.dataset.pose, 1); } catch (x) { } });
  $('#plMin').onclick = () => { closePlayer(); renderAll(); };
  $('#plDrop').onclick = () => { if (confirm('Training verwerfen? Nichts wird gespeichert.')) { S.cur = null; save(); closePlayer(); renderAll(); } };
  $('#plDone').onclick = finishSession;
  plClock(); clearInterval(plT); plT = setInterval(plClock, 1000);
}
function playerInput(e) {
  const c = S.cur; if (!c) return;
  const t = e.target;
  if (t.dataset.sw) { const [i, j] = t.dataset.sw.split('|').map(Number); const v = parseFloat(String(t.value).replace(',', '.')); c.ex[i].sets[j].w = isNaN(v) ? 0 : v; for (let k = j + 1; k < c.ex[i].sets.length; k++) if (!c.ex[i].sets[k].ok) c.ex[i].sets[k].w = c.ex[i].sets[j].w; save(); }
  if (t.dataset.sr) { const [i, j] = t.dataset.sr.split('|').map(Number); c.ex[i].sets[j].r = parseInt(t.value) || 0; save(); }
  if (t.dataset.st) { c.stretch[+t.dataset.st] = t.checked ? 1 : 0; save(); }
}
function playerClick(e) {
  const c = S.cur; if (!c) return;
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ok) {
    const [i, j] = b.dataset.ok.split('|').map(Number), s = c.ex[i].sets[j];
    s.ok = s.ok ? 0 : 1;
    const e0 = c.ex[i];
    if (s.ok && e0.grp != null) return zirkelNext(c, i, j);
    const last = e0.sets.every(x => x.ok);
    if (s.ok && last) { const nx = c.ex.findIndex((x, k) => k !== i && !x.sets.every(y => y.ok)); if (nx >= 0) c.fi = nx; }
    save(); renderPlayer(); if (s.ok && last) $('#player').scrollTop = 0;
    if (s.ok) { const nxt = c.ex[c.fi]; startRest(last ? Math.min(60, e0.rest) : e0.rest, last ? (nxt && nxt !== e0 ? 'Als Nächstes: ' + nxt.n : 'Dehnen & speichern') : 'Nächster Satz'); }
  }
  if (b.dataset.alt) return altSheet(+b.dataset.alt);
  if (b.dataset.altpick) { const [i, j] = b.dataset.altpick.split('|'); return applyAlt(+i, j); }
  if (b.dataset.hold) { startRest(+b.dataset.hold, 'Halten: ' + c.ex[c.fi].n); return; }
  if (b.dataset.fx) { c.fi = +b.dataset.fx; save(); renderPlayer(); $('#player').scrollTop = 0; return; }
  if (b.dataset.finish != null) return finishSession();
  if (b.dataset.tech) { const ex = c.ex[+b.dataset.tech]; ex.showTech = !ex.showTech; const y = window.scrollY, sc = $('#player').scrollTop; renderPlayer(); $('#player').scrollTop = sc; return; }
  if (b.dataset.addset) { const ex = c.ex[+b.dataset.addset], l = ex.sets[ex.sets.length - 1]; ex.sets.push({ w: l.w, r: l.r, ok: 0 }); save(); renderPlayer(); }
  if (b.dataset.rmset) { const ex = c.ex[+b.dataset.rmset]; ex.sets.pop(); save(); renderPlayer(); }
  if (b.dataset.reset) { const pr = S.prog[b.dataset.reset], e2 = findEx(b.dataset.reset); pr.w = roundTo(pr.w * 0.9, (e2 && e2.inc) || 2.5); pr.t = e2 ? e2.lo : pr.t; pr.st = 0; const ex = c.ex.find(x => x.id === b.dataset.reset); ex.sets.forEach(s => { if (!s.ok) { s.w = pr.w; s.r = pr.t; } }); save(); renderPlayer(); toast('Neu aufbauen: ' + nf(pr.w) + ' kg'); }
}
const findEx = id => FIT.ROTATION.flatMap(k => sessEx(k)).find(e => e.id === id);
function finishSession() {
  const c = S.cur; if (!c) return;
  const done = c.ex.some(e => e.sets.some(s => s.ok));
  if (!done && !confirm('Noch kein Satz abgehakt. Trotzdem speichern?')) return;
  const w = { type: c.type, date: c.date, home: c.home ? 1 : 0, dur: Math.max(1, Math.round((Date.now() - c.start) / 60000)), ex: {} };
  const msgs = []; let prs = 0;
  for (const e of c.ex) {
    const sets = e.sets.filter(s => s.ok).map(s => ({ w: e.kind === 'w' ? s.w : 0, r: s.r }));
    if (!sets.length) continue;
    if (!c.home) {
      const prevBest = Math.max(0, ...S.wo.filter(x => x.ex && x.ex[e.id] && !x.home).map(x => bestE1(x.ex[e.id])));
      const b = bestE1(sets);
      if (prevBest && b > prevBest + 0.01) prs++;
      const base = S.prog[e.id] && S.prog[e.id].base;
      if (e.kind === 'w' && base && Math.max(...sets.map(s => s.w)) > base) S.ms.pr = S.ms.pr || c.date;
    }
    w.ex[e.id] = sets;
    if (e.orig) { w.alt = w.alt || {}; w.alt[e.id] = e.orig.id; }
    const def = e.alt ? { id: e.id, n: e.n, kind: e.kind === 'bw' ? 'bw' : e.kind, lo: e.lo, hi: e.hi, inc: e.inc } : findEx(e.id);
    if (e.alt) { const m = progress(def, sets, false, c.deload, c.reduced); if (m) msgs.push(m); continue; }
    if (def) { const m = progress(def, sets, c.home, c.deload, c.reduced); if (m) msgs.push(m); }
  }
  w.prs = prs;
  let best = '';
  if (c.circuit) {
    w.c = c.hc; w.name = c.name; S.hprog = S.hprog || {}; S.hbest = S.hbest || {};
    for (const e of c.ex) {
      const ok = e.sets.filter(s => s.ok);
      if (ok.length === e.sets.length && ok.every(s => s.r >= e.sets[0].r)) {
        const cur = S.hprog[e.id] || e.lo, nx = Math.min(e.hi, Math.max(cur, e.sets[0].r) + e.step);
        if (nx > cur) { S.hprog[e.id] = nx; msgs.push(`${e.n}: ${nx}${e.kind === 't' ? ' Sek.' : ''}`); }
      }
    }
    const allDone = c.ex.every(e => e.sets.every(s => s.ok)), sec = Math.round((Date.now() - c.start) / 1000);
    if (allDone) { const pb = S.hbest[c.hc]; if (!pb || sec < pb) { S.hbest[c.hc] = sec; best = pb ? `Neue Bestzeit: ${Math.floor(sec / 60)}:${pad2(sec % 60)} 🎉` : `Erste Zeit: ${Math.floor(sec / 60)}:${pad2(sec % 60)}`; } }
    { const hi = FIT.HOME.findIndex(x => x.id === c.hc); if (hi >= 0) S.homeIdx = (hi + 1) % FIT.HOME.length; }
  }
  S.wo.push(w);
  if (!c.home) S.reduceNext = false;
  S.cur = null; save(); closePlayer(); checkMs(); renderAll();
  openSheet(`<div style="text-align:center"><div class="bigico">💪</div><h2 style="margin-top:12px">${esc(woTitle(w))} gespeichert</h2><p class="mute">${w.dur} Min. · ${Object.values(w.ex).reduce((a, s) => a + s.length, 0)} Sätze${prs ? ` · ${prs} neue${prs > 1 ? '' : 'r'} Rekord${prs > 1 ? 'e' : ''} 🎉` : ''}</p>${best ? `<p style="font-weight:700;color:var(--acc)">${esc(best)}</p>` : ''}</div>
  ${msgs.length ? `<div class="banner"><b>${c.circuit ? 'Nächstes Mal ein bisschen mehr:' : 'Nächstes Mal schwerer:'}</b><ul style="margin:6px 0 0;padding-left:18px">${msgs.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : '<p class="mute" style="text-align:center">Ziel fürs nächste Mal: pro Übung eine Wiederholung mehr.</p>'}
  <p class="mute" style="text-align:center">Jetzt Eiweiß: z. B. ein Whey-Shake oder ein Rezept mit ★ zum Abendessen.</p>
  <button class="btn" data-quickfood="whey" style="margin-top:10px">Whey-Shake eintragen</button>`);
}

/* Pausentimer */
let rest = null, restT = 0, actx = null;
function beep() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.3, actx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.5); o.start(); o.stop(actx.currentTime + 0.55); } catch (e) { }
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { }
}
function startRest(sec, lbl) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) { }
  rest = { end: Date.now() + sec * 1000, tot: sec, lbl, beeped: false };
  clearInterval(restT); restT = setInterval(tickRest, 250); tickRest();
}
function stopRest() { rest = null; clearInterval(restT); $('#restBar').classList.add('hide'); }
function tickRest() {
  if (!rest) return;
  const left = Math.round((rest.end - Date.now()) / 1000), el = $('#restBar');
  el.classList.remove('hide'); el.classList.toggle('end', left <= 0);
  if (left <= 0 && !rest.beeped) { rest.beeped = true; beep(); }
  if (left < -30) return stopRest();
  const a = Math.abs(left);
  const f = rest.tot ? clamp(left / rest.tot, 0, 1) : 0, C = 2 * Math.PI * 21;
  if (!el.querySelector('.rring')) el.innerHTML = `<svg width="50" height="50" viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="21" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width="5"/><circle class="rring" cx="25" cy="25" r="21" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" transform="rotate(-90 25 25)"/></svg><div style="flex:1;min-width:0"><b class="rtime"></b><div class="rlbl"></div></div><button class="rb" data-rest="-15" aria-label="15 Sekunden weniger">−15</button><button class="rb" data-rest="15" aria-label="15 Sekunden mehr">+15</button><button class="rb" data-rest="0" aria-label="Pause beenden">✕</button>`;
  el.querySelector('.rring').setAttribute('stroke-dasharray', `${C * f} ${C}`);
  const tt = `${left < 0 ? '+' : ''}${Math.floor(a / 60)}:${pad2(a % 60)}`, lt = `${left > 0 ? 'Pause' : 'Los geht\'s!'} · ${rest.lbl}`;
  if (el.querySelector('.rtime').textContent !== tt) el.querySelector('.rtime').textContent = tt;
  if (el.querySelector('.rlbl').textContent !== lt) el.querySelector('.rlbl').textContent = lt;
}

/* Lauf, Home-Zirkel, Anderes */
function runSheet(rt) {
  const d = today(), ph = runPhase(d), m = rt === 'long' ? longRunMin(d) : ph.easy;
  openSheet(`<h2>Lauf eintragen</h2><p class="mute">Ziel: ${m[0]}${m[1] !== m[0] ? '–' + m[1] : ''} Min., Tempo so, dass du durch die Nase atmen kannst.</p>
  <div class="seg" id="rtSeg"><button aria-pressed="${rt !== 'long' && rt !== 'tempo'}" data-rt="easy">Locker</button><button aria-pressed="${rt === 'long'}" data-rt="long">Lang</button><button aria-pressed="${rt === 'tempo'}" data-rt="tempo">Zügig</button></div>
  <div class="two"><div class="fld"><label for="rMin">Minuten</label><input id="rMin" type="number" inputmode="numeric" value="${m[0]}"></div><div class="fld"><label for="rKm">Kilometer (freiwillig)</label><input id="rKm" type="text" inputmode="decimal" autocomplete="off"></div></div>
  <div class="fld"><label for="rDate">Datum</label><input id="rDate" type="date" value="${d}"></div>
  <div class="seg" id="rFeel"><button aria-pressed="true" data-f="1">😌 Leicht</button><button aria-pressed="false" data-f="2">🙂 Okay</button><button aria-pressed="false" data-f="3">😮‍💨 Hart</button></div>
  <label class="chk"><input type="checkbox" id="rNose" checked><span>Überwiegend durch die Nase geatmet</span></label>
  <button class="btn" id="rSave">Speichern</button>`);
  let rtv = rt || 'easy', feel = 1;
  $('#rtSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; rtv = b.dataset.rt; $$('#rtSeg button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  $('#rFeel').onclick = e => { const b = e.target.closest('button'); if (!b) return; feel = +b.dataset.f; $$('#rFeel button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  $('#rSave').onclick = () => {
    const min = parseInt($('#rMin').value), km = parseFloat(String($('#rKm').value).replace(',', '.')) || 0, date = $('#rDate').value || d;
    if (!(min > 0)) return toast('Bitte Minuten eintragen');
    S.wo.push({ type: 'run', date, min, km, rt: rtv, feel, nose: $('#rNose').checked ? 1 : 0, });
    S.wo.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    save(); closeSheet(); checkMs(); renderAll();
    toast('Lauf gespeichert 🏃');
  };
}
/* Home-Workouts laufen im selben Player wie das Studio.
   Kraft-Block: Satz für Satz mit Pause. Zirkel: Übungen direkt nacheinander, Pause nach jeder Runde. */
const hKey = (cid, b, id) => `h:${cid}:${b}:${id}`;
function homeTarget(cid, b, x) { const [id, lo, hi] = x, p = (S.hprog || {})[hKey(cid, b, id)]; return clamp(p || lo, lo, hi); }
function startHome(id) {
  if (S.cur && !confirmReplace()) return;
  const c = [...FIT.HOME, FIT.AWAY].find(x => x.id === id) || FIT.HOME[0], ex = [];
  c.blocks.forEach((bl, bi) => bl.ex.forEach(x => {
    const hx = FIT.HX[x[0]], r = homeTarget(c.id, bi, x), n = bl.t === 'k' ? bl.sets : bl.rounds;
    ex.push({ id: hKey(c.id, bi, x[0]), bi, hx: x[0], tk: 'hx_' + x[0], n: hx.n, kind: hx.kind === 't' ? 't' : 'bw', lo: x[1], hi: x[2], step: x[3] || 1, easy: hx.easy || '',
      tip: '', note: '', rest: bl.t === 'k' ? bl.rest : 0, grp: bl.t === 'z' ? bi : null, rr: bl.rest, nr: n, last: '',
      sets: Array.from({ length: n }, () => ({ w: 0, r, ok: 0 })) });
  }));
  const prev = S.wo.filter(w => w.type === 'home' && w.c === c.id && w.ex).pop();
  if (prev) ex.forEach(e => { const s2 = prev.ex[e.id]; if (s2) e.last = s2.map(s => s.r).join(', ') + ' (' + dShort(prev.date) + ')'; });
  S.cur = { type: 'home', hc: c.id, circuit: 1, name: c.name, home: true, date: today(), start: Date.now(), deload: false, ex, stl: FIT.HOME_STRETCH, stretch: FIT.HOME_STRETCH.map(() => 0) };
  save(); openPlayer();
}
function homeBlocksHTML(c) {
  return c.blocks.map((bl, bi) => `<div class="hblk"><div class="hblh"><b>${bl.t === 'k' ? 'Kraft' : 'Zirkel'}</b><span>${bl.t === 'k' ? bl.sets + ' Sätze · ' + bl.rest + ' Sek. Pause' : bl.rounds + ' Runden · ' + bl.rest + ' Sek. Pause nach der Runde'}</span></div><ol>${bl.ex.map(x => { const hx = FIT.HX[x[0]], r = homeTarget(c.id, bi, x); return `<li><a href="#" data-hxtech="${x[0]}" style="color:inherit">${esc(hx.n)}</a> <span class="tiny">· ${r}${hx.kind === 't' ? ' Sek.' : ''}</span></li>`; }).join('')}</ol></div>`).join('');
}
function otherSheet() {
  openSheet(`<h2>Anderes Training</h2><p class="mute">Freeletics, Radfahren, Wandern, Schwimmen …</p>
  <div class="fld"><label for="oN">Was?</label><input id="oN" placeholder="z. B. Freeletics"></div>
  <div class="two"><div class="fld"><label for="oM">Minuten</label><input id="oM" type="number" inputmode="numeric" value="30"></div><div class="fld"><label for="oD">Datum</label><input id="oD" type="date" value="${today()}"></div></div>
  <label class="chk"><input type="checkbox" id="oS"><span>War ein Krafttraining (zählt wie eine Home-Einheit)</span></label>
  <button class="btn" id="oSave">Speichern</button>`);
  $('#oSave').onclick = () => { const n = $('#oN').value.trim() || 'Training', m = parseInt($('#oM').value) || 0; S.wo.push({ type: $('#oS').checked ? 'home' : 'other', name: n, date: $('#oD').value || today(), dur: m, c: 'X' }); S.wo.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0); save(); closeSheet(); checkMs(); renderAll(); toast('Gespeichert'); };
}
function editExSheet(k, id) {
  const list = sessEx(k), e = id ? list.find(x => x.id === id) : null, pr = e ? S.prog[e.id] : null;
  openSheet(`<h2>${e ? 'Übung bearbeiten' : 'Neue Übung'} · ${FIT.SESSIONS[k].name}</h2>
  <div class="fld"><label for="eN">Name</label><input id="eN" value="${esc(e ? e.n : '')}"></div>
  <div class="two"><div class="fld"><label for="eS">Sätze</label><input id="eS" type="number" inputmode="numeric" value="${e ? e.s : 3}"></div><div class="fld"><label for="eK">Art</label><select id="eK"><option value="w">mit Gewicht</option><option value="bw">Körpergewicht</option><option value="t">Zeit (Sek.)</option></select></div></div>
  <div class="two"><div class="fld"><label for="eLo">Wdh. von</label><input id="eLo" type="number" inputmode="numeric" value="${e ? e.lo : 8}"></div><div class="fld"><label for="eHi">bis</label><input id="eHi" type="number" inputmode="numeric" value="${e ? e.hi : 12}"></div></div>
  <div class="two"><div class="fld"><label for="eW">Aktuelles Gewicht (kg)</label><input id="eW" type="text" inputmode="decimal" autocomplete="off" value="${pr ? nf(pr.w, 2) : 0}"></div><div class="fld"><label for="eI">Steigerung (kg)</label><input id="eI" type="text" inputmode="decimal" autocomplete="off" value="${e ? nf(e.inc, 2) : '2,5'}"></div></div>
  <div class="fld"><label for="eR">Pause (Sek.)</label><input id="eR" type="number" inputmode="numeric" value="${e ? e.rest : 90}"></div>
  <div class="row"><button class="btn" id="eSave" style="flex:1">Speichern</button>${e ? `<button class="btn ghost" id="eUp" style="width:auto">↑</button><button class="btn ghost" id="eDel" style="width:auto">Löschen</button>` : ''}</div>`);
  $('#eK').value = e ? e.kind : 'w';
  $('#eSave').onclick = () => {
    const n = $('#eN').value.trim(); if (!n) return toast('Bitte einen Namen eingeben');
    const v = { n, s: clamp(parseInt($('#eS').value) || 3, 1, 10), kind: $('#eK').value, lo: parseInt($('#eLo').value) || 8, hi: parseInt($('#eHi').value) || 12, inc: parseFloat(String($('#eI').value).replace(',', '.')) || 0, rest: parseInt($('#eR').value) || 90 };
    if (v.hi < v.lo) v.hi = v.lo;
    const w = parseFloat(String($('#eW').value).replace(',', '.')) || 0;
    if (e) { Object.assign(e, v); S.prog[e.id].w = w; S.prog[e.id].t = clamp(S.prog[e.id].t, v.lo, v.hi); }
    else { const ne = { id: 'c' + Date.now().toString(36), ...v, w, home: { n: n + ' (daheim frei wählen)', kind: 'bw', lo: v.lo, hi: v.hi } }; list.push(ne); S.prog[ne.id] = { w, t: v.lo, st: 0 }; }
    save(); closeSheet(); renderAll();
  };
  if (e) {
    $('#eDel').onclick = () => { if (!confirm(`„${e.n}“ aus ${FIT.SESSIONS[k].name} entfernen?`)) return; list.splice(list.indexOf(e), 1); save(); closeSheet(); renderAll(); };
    $('#eUp').onclick = () => { const i = list.indexOf(e); if (i > 0) { list.splice(i, 1); list.splice(i - 1, 0, e); save(); closeSheet(); renderAll(); } };
  }
}

/* ---------- Essen-Ansicht ---------- */
let fDate = today(), fCat = 'fav', fToday = true, fWk = 'plan'; // fToday: Ansicht folgt automatisch dem aktuellen Tag
function renderEssen() {
  if (fToday) fDate = today();
  const d = fDate, t = dayTot(d), kt = kcalTarget(d), fd = fest(d);
  $('#fDay').textContent = d === today() ? 'Heute' : d === addD(today(), -1) ? 'Gestern' : dLong(d);
  $('#fNext').disabled = d >= today();
  const ev = dayEval(d), ki = kcalInfo(d), left = Math.round(kt - t.k), wf0 = weekFood(d), gf0 = wf0.budget ? wf0.g / wf0.budget : 0;
  $('#fHero').innerHTML = (fd ? `<div class="banner hot" style="margin:14px 0 0">🎉 ${esc(fd)}: zählt nicht in die 90-%-Quote.</div>` : '') + `<div class="fhero"><div class="lbl">${left >= 0 ? 'Noch übrig' : 'Über dem Ziel'}</div><div class="big">${kc(Math.abs(left))}<small>kcal</small></div>${kcalNote(d)}<div class="tiny">Rahmen ${kc(ev.kLo)}–${kc(ev.kHi)} kcal · Eiweiß ab ${kc(ev.pMin)} g</div></div>`;
  const tile = (l, v, u, f, cls) => `<div class="tile"><span>${l}</span><b>${v} <small>${u}</small></b><div class="bar ${cls}"><i style="width:${clamp(f, 0, 1) * 100}%"></i></div></div>`;
  $('#fTotals').innerHTML = tile('Eiweiß', kc(t.p), '/ ' + kc(ev.pMin) + ' g', t.p / ev.pMin, 'lav') + tile('Kalorien', kc(t.k), 'kcal', t.k / kt, t.k > ev.kHi ? 'over' : '') + tile('Genuss', kc(wf0.g), '/ ' + kc(wf0.budget), gf0, 'hot ' + (gf0 > 1 ? 'over' : ''));
  $('#fClose').innerHTML = ev.closed ? `<div class="banner ${ev.ok ? '' : 'warn'}" style="margin:12px 0 0"><b>Tag abgeschlossen.</b> ${esc(evalText(ev))} <button class="btn ghost sm" data-dayopen data-d="${d}" style="margin-top:8px">Wieder öffnen</button></div>`
      : t.n ? `<button class="btn ghost" data-dayclose data-d="${d}" style="margin-top:12px">Tag abschließen</button>` : '';
  { const n = shopOpen(); $('#shopTop').innerHTML = `🛒 Liste${n ? ` <span class="pill acc">${n}</span>` : ''}`; $('#shopTop').setAttribute('aria-label', `Einkaufsliste${n ? ', ' + n + ' offen' : ''}`); }
  $('#gapHost').innerHTML = d === today() && new Date().getHours() >= 15 ? gapCompact(d) : '';
  renderPlan();
  safe(() => renderGut(d), '#gutCard');
  const L = dayFood(d), groups = {};
  L.forEach((f, i) => { const m = mealOf(f); (groups[m] = groups[m] || []).push([f, i]); });
  const item = ([f, i]) => `<li><div class="grow"><b style="font-size:15px">${f.x !== 1 ? nf(f.x) + ' × ' : ''}${esc(f.n)}</b>${f.parts && f.parts.length > 1 && f.edited ? `<div class="tiny">${f.parts.map(x => esc(x.n) + ' ' + esc(fmtAmt(x))).join(' · ')}</div>` : ''}<div class="tiny">${kc(f.k * f.x)} kcal · ${Math.round(f.p * f.x)} g Eiweiß${f.g ? ' · Genuss' : ''}</div></div><button class="x" data-fedit="${i}" aria-label="Mengen bearbeiten, Mahlzeit ändern oder löschen">✎</button></li>`;
  $('#fLogSum').textContent = L.length ? `${L.length} ${L.length === 1 ? 'Eintrag' : 'Einträge'}` : '';
  $('#fLog').innerHTML = L.length ? MEALS.filter(([k]) => groups[k]).map(([k, l]) => `<div class="mgrp"><div class="mh"><h3>${l}</h3><span>${kc(groups[k].reduce((a, [f]) => a + f.k * f.x, 0))} kcal · ${Math.round(groups[k].reduce((a, [f]) => a + f.p * f.x, 0))} g</span></div><ul class="list">${groups[k].map(item).join('')}</ul></div>`).join('')
    : `<p class="mute" style="margin:8px 0 0">Noch nichts eingetragen. Oben suchen oder unten schnell antippen.</p>`;
  { const used = Object.entries(S.fav).sort((a, b) => b[1] - a[1]).map(x => foodById(x[0])).filter(Boolean);
    const def = ['kaffee', 'muesliP', 'skyr', 'whey', 'brotQuark', 'abendV'].map(foodById).filter(Boolean);
    const q = [...new Map([...used, ...def].map(f => [f.id, f])).values()].slice(0, 8);
    $('#fQuick').innerHTML = q.map(f => `<button class="qchip ${f.g ? 'g' : ''}" data-food="${f.id}"><b>${esc(f.n.split(':')[0])}</b><small>${kc(f.k)} kcal · ${f.p} g</small></button>`).join(''); }
  $$('#fWkSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.fw === fWk));
  $$('[data-fwp]').forEach(x => x.classList.toggle('hide', x.dataset.fwp !== fWk));
  $('#recList').innerHTML = FIT.RECIPES.map(r => `<details class="rec"><summary><div style="flex:1"><b>${r.p >= 35 ? '★ ' : ''}${esc(r.n)}</b><div class="tiny">${kc(r.k)} kcal · ${r.p} g Eiweiß · ${r.min} Min.${r.tag === 'fisch' ? ' · Fisch' : ''}</div></div></summary><div class="body"><ul>${r.ing.map(i => `<li>${esc(i)}</li>`).join('')}</ul><p style="font-size:14px">${esc(r.steps)}</p><button class="btn sm" data-food="${r.id}" style="margin-top:10px">Als gegessen eintragen</button></div></details>`).join('');
  const wf = weekFood(d), gf = wf.budget ? wf.g / wf.budget : 0;
  const gl = []; const m = monday(d);
  for (let i = 0; i < 7; i++) { const x = addD(m, i); if (fest(x)) continue; for (const f of dayFood(x)) if (f.g) gl.push(`${WD[i]}: ${f.x !== 1 ? nf(f.x) + '× ' : ''}${f.n}`); }
  $('#genussCard').innerHTML = `<p class="mute" style="margin-top:0">90/10: Bis zu 10 % deiner Wochenkalorien sind für Schokolade, Plätzchen, Kuchen bei Oma, ein Bier. Kaffee mit Oatly zählt nie dazu.</p>
  <div class="mini">${`<div><div class="lbl"><span>Diese Woche</span><span>${kc(wf.g)} / ${kc(wf.budget)} kcal</span></div><div class="bar hot ${gf > 1 ? 'over' : ''}"><i style="width:${clamp(gf, 0, 1) * 100}%"></i></div></div>`}</div>
  <p class="mute">${wf.quote == null ? 'Noch keine Einträge diese Woche.' : `Sinnvoll gegessen: ${Math.round(wf.quote * 100)} % ${wf.quote >= .9 ? '✓' : '(Ziel 90 %)'}`}</p>
  ${gl.length ? `<ul class="list">${gl.map(x => `<li class="tiny">${esc(x)}</li>`).join('')}</ul>` : ''}`;
}
function renderPlan() {
  const m = planWeek(), P = S.mplan[m] || { r: [], n: 2 }, items = shopList(m), got = S.shop[m] || {};
  const thisWeek = m === monday(today());
  const recs = (P.r || []).map(id => FIT.RECIPES.find(r => r.id === id)).filter(Boolean);
  const open = items.filter(i => !got[i.k]).length;
  $('#planCard').innerHTML = `<p class="mute" style="margin-top:0"><span class="pill acc">${thisWeek ? 'diese Woche' : 'ab ' + dShort(m)}</span> 4–5 Abendessen auswählen, die App macht die Einkaufsliste.${wd(today()) >= 5 ? ` <a href="#" data-planweek>${thisWeek ? 'Nächste Woche planen' : 'Diese Woche anzeigen'}</a>` : ''}</p>
  ${recs.length ? `<ul class="list">${recs.map(r => `<li><span class="grow"><b style="font-size:14px">${esc(r.n)}</b><div class="tiny">${r.p} g Eiweiß · ${kc(r.k)} kcal · ${r.min} Min.</div></span><button class="x" data-planrm="${r.id}" aria-label="Aus dem Plan nehmen">×</button></li>`).join('')}</ul>` : ''}
  <div class="row" style="margin-top:10px"><button class="btn ${recs.length ? 'ghost' : ''} sm" data-planpick style="flex:1">${recs.length ? 'Rezepte ändern' : 'Rezepte auswählen'}</button>${recs.length ? `<button class="btn sm" data-shop style="flex:1">Einkaufsliste${open ? ` (${open})` : ' ✓'}</button>` : ''}</div>`;
}
function planPickSheet() {
  const m = planWeek(), P = S.mplan[m] = S.mplan[m] || { r: [], n: 2 };
  openSheet(`<h2>Abendessen für die Woche</h2><p class="mute">Ab ${dShort(m)}. Wähle 4–5, für wie viele Personen?</p>
  <div class="seg" id="planN"><button aria-pressed="${P.n === 1}" data-n="1">1 Person</button><button aria-pressed="${P.n !== 1}" data-n="2">2 Personen</button></div>
  ${FIT.RECIPES.map(r => `<label class="chk"><input type="checkbox" data-pick="${r.id}" ${P.r.includes(r.id) ? 'checked' : ''}><span><b style="font-size:15px">${r.p >= 35 ? '★ ' : ''}${esc(r.n)}</b><br><span class="tiny">${r.p} g Eiweiß · ${kc(r.k)} kcal · ${r.min} Min.${r.tag === 'fisch' ? ' · Fisch' : ''}</span></span></label>`).join('')}
  <button class="btn" id="planOk" style="margin-top:8px">Übernehmen</button>`);
  $('#planN').onclick = e => { const b = e.target.closest('button'); if (!b) return; P.n = +b.dataset.n; $$('#planN button').forEach(x => x.setAttribute('aria-pressed', x === b)); save(); };
  $('#planOk').onclick = () => { P.r = $$('[data-pick]').filter(x => x.checked).map(x => x.dataset.pick); save(); closeSheet(); renderAll(); if (P.r.length) toast(`${P.r.length} Abendessen geplant`); };
}
function shopOpen() { const m = planWeek(), got = S.shop[m] || {}; return shopList(m).filter(i => !got[i.k]).length + S.shopX.filter(x => !x.d).length; }
function shopSheet() {
  const m = planWeek(), items = shopList(m), got = S.shop[m] = S.shop[m] || {};
  const row = i => `<label class="chk" style="margin:6px 0"><input type="checkbox" data-shopk="${esc(i.k)}" ${got[i.k] ? 'checked' : ''}><span style="${got[i.k] ? 'text-decoration:line-through;color:var(--mute)' : ''}">${esc(i.label)}</span></label>`;
  const main = items.filter(i => !i.pantry), pantry = items.filter(i => i.pantry);
  const xrow = (x, i) => `<label class="chk" style="margin:6px 0"><input type="checkbox" data-shopx="${i}" ${x.d ? 'checked' : ''}><span style="${x.d ? 'text-decoration:line-through;color:var(--mute)' : ''}">${esc(x.t)}</span></label>`;
  openSheet(`<h2>🛒 Einkaufsliste</h2>
  <div class="row" style="flex-wrap:nowrap;margin-top:8px"><input class="inp" id="shopNew" placeholder="Eigenen Posten hinzufügen" style="flex:1"><button class="btn sm" id="shopAdd">+</button></div>
  ${S.shopX.map(xrow).join('')}
  ${S.shopX.some(x => x.d) ? '<button class="btn ghost sm" id="shopClean" style="margin:4px 0 6px">Erledigte entfernen</button>' : ''}
  ${items.length ? `<h3 style="margin-top:14px">Aus dem Wochenplan</h3><p class="tiny">Für ${(S.mplan[m] || {}).n === 1 ? '1 Person' : '2 Personen'}, Woche ab ${dShort(m)}</p>${main.map(row).join('')}${pantry.length ? `<h3 style="margin-top:14px">Vorrat prüfen</h3>${pantry.map(row).join('')}` : ''}` : '<p class="tiny" style="margin-top:12px">Wählst du im Wochenplan Abendessen aus, kommen die Zutaten automatisch dazu.</p>'}
  <button class="btn" id="shopShare" style="margin-top:12px">Liste teilen</button>`);
  const addX = () => { const t = $('#shopNew').value.trim(); if (!t) return; S.shopX.push({ t, d: 0 }); save(); shopSheet(); renderAll(); setTimeout(() => $('#shopNew') && $('#shopNew').focus(), 50); };
  $('#shopAdd').onclick = addX; $('#shopNew').onkeydown = e => { if (e.key === 'Enter') addX(); };
  if ($('#shopClean')) $('#shopClean').onclick = () => { S.shopX = S.shopX.filter(x => !x.d); save(); shopSheet(); renderAll(); };
  $('#shopShare').onclick = async () => {
    const txt = 'Einkaufsliste\n' + [...S.shopX.filter(x => !x.d).map(x => x.t), ...items.filter(i => !got[i.k]).map(i => i.label)].map(t => '• ' + t).join('\n');
    try { if (navigator.share) { await navigator.share({ text: txt }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(txt); toast('Liste kopiert'); } catch (e) { toast('Teilen nicht möglich'); }
  };
}
/* ---------- Eintragen: ein Blatt für Gerichte und Zutaten ----------
   Suche findet beides, Kategorien als Chips, Zutaten landen in einer Ablage unten mit Mengen. */
let BITEMS = null;
function builderItems() {
  if (BITEMS) return BITEMS;
  return BITEMS = FIT.BUILDER.flatMap(g => g.items.map((it, j) => {
    const m = it[0].match(/\((?:[^)]*?\s)?(\d+)\s*(g|ml)\b/), half = /\(½\)/.test(it[0]);
    const base = m ? +m[1] : half ? 0.5 : 1, unit = m ? m[2] : 'Port.';
    const dm = it[0].match(/\(([^()]*)\)\s*$/);
    return { key: g.id + j, g: g.id, gt: g.t, n: it[0].replace(/ \(.*\)$/, ''), det: dm ? dm[1] : '', full: it[0], k: it[1], p: it[2], base, unit, nn: norm(it[0]), step: unit === 'g' ? (base >= 100 ? 25 : 10) : unit === 'ml' ? 50 : 0.5 };
  }));
}
const ING_DEF = ['Haferflocken', 'Magerquark', 'Skyr', 'Eier', 'Vollkornbrot', 'Reis', 'Vollkornnudeln', 'Kartoffeln', 'Tofu', 'Hähnchenbrust', 'Linsen', 'Kichererbsen', 'Brokkoli', 'Paprika', 'Banane', 'Apfel', 'Heidelbeeren', 'Hüttenkäse', 'Feta', 'Olivenöl'];
function ingFav() {
  const items = builderItems(), used = S.bkUse || {};
  const top = Object.entries(used).sort((a, b) => b[1] - a[1]).map(([f]) => items.find(i => i.full === f)).filter(Boolean);
  const def = ING_DEF.map(n => items.find(i => i.nn.startsWith(norm(n)))).filter(Boolean);
  return [...new Map([...top, ...def].map(i => [i.key, i])).values()].slice(0, 24);
}
/* Treffer-Rangfolge: Name beginnt mit dem Suchwort > ein Wort beginnt damit > irgendwo enthalten; kürzere Namen zuerst */
function rankSearch(list, q, txt) {
  const toks = q.split(/\s+/).filter(Boolean);
  return list.map(x => { const t = txt(x); if (!toks.every(k => t.includes(k))) return null;
    const s = t.startsWith(toks[0]) ? 0 : (' ' + t).includes(' ' + toks[0]) || t.includes('(' + toks[0]) ? 1 : 2; return [s, t.length, x]; })
    .filter(Boolean).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
const AD = { mode: 'dish', bcat: 'fav', amt: new Map(), open: false };
function addSheet(mode) {
  AD.mode = mode || 'dish'; AD.amt = new Map(); AD.open = false; AD.added = null;
  openSheet(`<div id="addSheet"><h2>Eintragen</h2><p class="tiny" style="margin:2px 0 0">${fDate === today() ? 'für heute' : 'für ' + dLong(fDate)}</p>
  <div class="addtop">
   <div class="sbox"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="fSearch" type="search" placeholder="Gericht oder Zutat suchen" autocomplete="off" enterkeyhint="search" aria-label="Suchen"><button class="sclr hide" id="fClr" aria-label="Suche leeren">×</button></div>
   <div class="mode" id="fMode" role="group" aria-label="Was eintragen?"><button data-fmode="dish">Gerichte</button><button data-fmode="ing">Zutaten</button></div>
   <div class="seg cats" id="fCats" role="group" aria-label="Kategorien"></div>
  </div>
  <div id="fGrid" class="rlist"></div>
  <div class="tray hide" id="bdTray">
   <div id="bdBody" class="hide"><div id="bdList"></div>
    <div class="two" style="margin-top:10px"><select class="inp" id="bdCat" aria-label="Mahlzeit"><option value="fr">Frühstück</option><option value="mi">Mittag</option><option value="ab">Abendessen</option></select><input class="inp" id="bdName" placeholder="Name (freiwillig)" autocomplete="off"></div>
    <label class="chk" style="margin-bottom:0"><input type="checkbox" id="bdSave"><span>Als eigenes Gericht speichern</span></label></div>
   <div class="trow"><button class="tsum" id="bdSum" aria-expanded="false"></button><button class="btn" id="bdGo">Eintragen</button></div>
  </div></div>`);
  $('#bdCat').value = new Date().getHours() < 11 ? 'fr' : new Date().getHours() < 16 ? 'mi' : 'ab';
  const sh = $('#addSheet');
  sh.addEventListener('click', e => {
    const b = e.target.closest('[data-fmode],[data-bcat],[data-bk],[data-bdstep],#bdSum,#fClr,#fOwn,[data-swap],#sdDone'); if (!b) return;
    if (b.id === 'sdDone') return closeSheet();
    const ds = b.dataset;
    if (ds.fmode) { AD.mode = ds.fmode; return renderAdd(true); }
    if (ds.swap) { AD.mode = ds.swap; return renderAdd(true); }
    if (ds.bcat) { AD.bcat = ds.bcat; return renderAdd(true); }
    if (b.id === 'fClr') { $('#fSearch').value = ''; renderAdd(true); return $('#fSearch').focus(); }
    if (b.id === 'fOwn') return ownFoodSheet();
    if (b.id === 'bdSum') { AD.open = !AD.open; return drawTray(); }
    const items = builderItems();
    if (ds.bk) { const i = items.find(x => x.key === ds.bk); if (!i) return; AD.amt.has(i.key) ? AD.amt.delete(i.key) : AD.amt.set(i.key, i.base); b.setAttribute('aria-pressed', AD.amt.has(i.key)); return drawTray(); }
    if (ds.bdstep) { const [key, dir] = ds.bdstep.split('|'), i = items.find(x => x.key === key); const v = Math.max(0, +(AD.amt.get(key) + i.step * +dir).toFixed(2)); if (v <= 0) AD.amt.delete(key); else AD.amt.set(key, v); drawTray(); syncPressed(); }
  });
  sh.addEventListener('change', e => {
    const inp = e.target.closest('[data-bdamt]'); if (!inp) return;
    const v = parseFloat(String(inp.value).replace(',', '.'));
    if (v > 0 && v < 5000) AD.amt.set(inp.dataset.bdamt, v); else if (v === 0) AD.amt.delete(inp.dataset.bdamt);
    drawTray(); syncPressed();
  });
  $('#fSearch').oninput = () => renderAdd(true);
  $('#bdGo').onclick = addIngredients;
  renderAdd();
}
const ingCalc = i => { const f = AD.amt.get(i.key) / i.base; return { k: i.k * f, p: i.p * f }; };
function syncPressed() { $$('#fGrid [data-bk]').forEach(b => b.setAttribute('aria-pressed', AD.amt.has(b.dataset.bk))); }
function renderAdd(scrollTop) {
  if (!$('#addSheet')) return;
  const q = norm($('#fSearch').value.trim()), dish = AD.mode === 'dish';
  $('#fClr').classList.toggle('hide', !q);
  const cats = dish ? FIT.FOOD_CATS.map(([k, l]) => `<button aria-pressed="${k === fCat}" data-cat="${k}">${l}</button>`)
    : [['fav', 'Häufig'], ...FIT.BUILDER.map(g => [g.id, g.t])].map(([k, l]) => `<button aria-pressed="${k === AD.bcat}" data-bcat="${k}">${esc(l)}</button>`);
  $('#fCats').innerHTML = cats.join(''); $('#fCats').classList.toggle('hide', !!q);
  const dishes = q ? rankSearch(allFoods(), q, f => norm(f.n)) : null, ings = q ? rankSearch(builderItems(), q, i => i.nn) : null;
  $$('#fMode button').forEach(b => { const n = !q ? null : b.dataset.fmode === 'dish' ? dishes.length : ings.length; b.setAttribute('aria-pressed', b.dataset.fmode === AD.mode); b.innerHTML = (b.dataset.fmode === 'dish' ? 'Gerichte' : 'Zutaten') + (n == null ? '' : `<small>${n}</small>`); });
  let list, html = '';
  const catName = c => (FIT.FOOD_CATS.find(x => x[0] === c) || [, ''])[1];
  if (dish) {
    if (q) list = dishes.slice(0, 60);
    else if (fCat === 'fav') {
      const used = Object.entries(S.fav).sort((a, b) => b[1] - a[1]).map(x => foodById(x[0])).filter(Boolean);
      const def = ['kaffee', 'muesliP', 'muesli', 'brotQuark', 'whey', 'iso', 'skyr', 'abendV'].map(foodById).filter(Boolean);
      list = [...new Map([...used, ...def].map(f => [f.id, f])).values()].slice(0, 16);
    } else list = allFoods().filter(f => f.c === fCat).sort((a, b) => a.n.localeCompare(b.n, 'de'));
    const BG = ['Kartoffeln', 'Reis & Getreide', 'Brot', 'Gemüse & Salat', 'Soßen & Dips'];
    if (!q && fCat === 'bl') list.sort((a, b) => BG.indexOf(a.bg) - BG.indexOf(b.bg) || a.n.localeCompare(b.n, 'de'));
    let lastG = null;
    html = list.map(f => (!q && fCat === 'bl' && f.bg !== lastG ? `<div class="lgrp">${esc(lastG = f.bg)}</div>` : '') + `<button class="frow ${f.g ? 'g' : ''}" data-food="${f.id}"><span class="fn"><b>${(f.warn || (S.intol || {})[f.id]) ? '⚠ ' : ''}${esc(f.n)}</b>${q ? `<small>${esc(catName(f.rec ? 'ab' : f.c))}${f.g ? ' · Genuss' : ''}</small>` : f.g ? '<small>Genuss</small>' : ''}</span><span class="fm"><b>${kc(f.k)}</b> kcal<br>${f.p} g Eiweiß</span><span class="plus" aria-hidden="true">+</span></button>`).join('');
    if (AD.added) {
      const sides = [...new Set([...AD.added.sd, ...AD.added.done])].map(foodById).filter(Boolean);
      html = `<div class="sdbox" id="sdBox"><div class="row sb"><b>✓ ${esc(AD.added.n)}</b><button class="btn sm" id="sdDone">Fertig</button></div><p class="tiny" style="margin:4px 0 8px">Beilage dazu? Antippen trägt sie ein. Weitere findest du unter „Beilagen“.</p><div class="sdch">${sides.map(b => `<button class="sdc" data-food="${b.id}" aria-pressed="${AD.added.done.has(b.id)}"><b>${AD.added.done.has(b.id) ? '✓ ' : '+ '}${esc(b.n)}</b><small>${kc(b.k)} kcal</small></button>`).join('')}<button class="sdc more" data-cat="bl"><b>Andere Beilage ›</b></button></div></div>` + html;
    }
    if (q && ings.length) html += `<button class="swap" data-swap="ing">${ings.length} ${ings.length === 1 ? 'Zutat' : 'Zutaten'} zu „${esc($('#fSearch').value.trim())}“ ansehen ›</button>`;
  } else {
    list = q ? ings.slice(0, 80) : AD.bcat === 'fav' ? ingFav() : builderItems().filter(i => i.g === AD.bcat).sort((a, b) => a.n.localeCompare(b.n, 'de') || a.det.localeCompare(b.det, 'de'));
    if (!q && AD.bcat === 'fav') html = `<p class="tiny" style="margin:2px 0 6px">Antippen zum Auswählen. Unten Mengen anpassen und gemeinsam eintragen.</p>`;
    html += list.map(i => `<button class="frow ing" data-bk="${i.key}" aria-pressed="${AD.amt.has(i.key)}"><span class="fn"><b>${esc(i.n)}</b><small>${esc(i.det || '1 Portion')}${q ? ' · ' + esc(i.gt) : ''}</small></span><span class="fm"><b>${kc(i.k)}</b> kcal<br>${nf(i.p, 0)} g Eiweiß</span><span class="plus" aria-hidden="true"></span></button>`).join('');
    if (q && dishes.length) html += `<button class="swap" data-swap="dish">${dishes.length} ${dishes.length === 1 ? 'Gericht' : 'Gerichte'} zu „${esc($('#fSearch').value.trim())}“ ansehen ›</button>`;
  }
  if (q && !list.length) html = `<p class="mute" style="margin:10px 2px">Keine ${dish ? 'Gerichte' : 'Zutaten'} zu „${esc($('#fSearch').value.trim())}“.</p>` + html;
  html += `<div class="ownrow"><span class="tiny">Nicht dabei?</span><button class="btn ghost sm" id="fOwn">+ Eigenes anlegen</button></div>`;
  $('#fGrid').innerHTML = html;
  drawTray();
  if (scrollTop) { const sh = $('#sheetHost .sheet'), top = $('#addSheet .addtop'); if (sh && top && sh.scrollTop > top.offsetTop - 52) sh.scrollTop = top.offsetTop - 52; }
}
function drawTray() {
  const items = builderItems(), chosen = items.filter(i => AD.amt.has(i.key));
  const fmtA = i => i.unit === 'Port.' ? nf(AD.amt.get(i.key)) + (AD.amt.get(i.key) === 1 ? ' Portion' : ' Portionen') : nf(AD.amt.get(i.key)) + ' ' + i.unit;
  const k = chosen.reduce((a, i) => a + ingCalc(i).k, 0), p = Math.round(chosen.reduce((a, i) => a + ingCalc(i).p, 0));
  $('#bdTray').classList.toggle('hide', !chosen.length);
  if (!chosen.length) AD.open = false;
  $('#bdBody').classList.toggle('hide', !AD.open);
  $('#bdSum').setAttribute('aria-expanded', AD.open);
  $('#bdSum').innerHTML = `<b>${chosen.length} ${chosen.length === 1 ? 'Zutat' : 'Zutaten'} · ${kc(k)} kcal · ${p} g</b><span class="tiny">${AD.open ? 'Mengen ausblenden ▾' : 'Mengen anpassen ▴'}</span>`;
  $('#bdList').innerHTML = chosen.map(i => `<div class="trw"><div style="flex:1;min-width:0"><b style="font-size:14px">${esc(i.n)}</b><div class="tiny">${kc(ingCalc(i).k)} kcal · ${nf(ingCalc(i).p, 0)} g Eiweiß</div></div>
      <button class="x" data-bdstep="${i.key}|-1" aria-label="weniger">−</button><input class="inp" data-bdamt="${i.key}" inputmode="decimal" value="${nf(AD.amt.get(i.key))}" aria-label="Menge ${esc(i.n)}"><span class="tiny" style="width:30px">${i.unit}</span><button class="x" data-bdstep="${i.key}|1" aria-label="mehr">+</button></div>`).join('');
  return { chosen, k: Math.round(k), p, fmtA };
}
function addIngredients() {
  const { chosen, k, p, fmtA } = drawTray(); if (!chosen.length) return;
  const n = $('#bdName').value.trim() || chosen.map(i => i.n + (i.unit === 'Port.' ? (AD.amt.get(i.key) !== 1 ? ' ×' + nf(AD.amt.get(i.key)) : '') : ' ' + nf(AD.amt.get(i.key)) + ' ' + i.unit)).join(' + ');
  const parts = chosen.map(i => { const a = AD.amt.get(i.key), v = ingCalc(i); return mkPart(i.n, a, i.unit === 'Port.' ? 'Portion' : i.unit, Math.round(v.k), Math.round(v.p * 10) / 10); });
  S.bkUse = S.bkUse || {}; chosen.forEach(i => { S.bkUse[i.full] = (S.bkUse[i.full] || 0) + 1; });
  const f = { id: 'bk_' + Date.now().toString(36), n, k, p, parts, c: $('#bdCat').value, bk: 1 };
  if ($('#bdSave').checked) { const mf = { id: 'my_' + Date.now().toString(36), n, k, p, parts, c: f.c, my: 1 }; S.myFoods.push(mf); addFood(fDate, mf); } else addFood(fDate, f);
  closeSheet(); renderAll(); toast(`${n.length > 40 ? n.slice(0, 40) + '…' : n} eingetragen`);
}
function foodEditSheet(i) {
  const f = dayFood(fDate)[i]; if (!f) return;
  // Alte Einträge (ohne Teile oder mit Faktor „2 ×“) einmalig in Mengen umrechnen
  if (!f.parts) { const src = foodById(f.id) || f; f.parts = partsOf(src); }
  if ((f.x || 1) !== 1) { f.parts = f.parts.map(x => ({ ...x, amt: +(x.amt * f.x).toFixed(2) })); f.x = 1; }
  { const kp = sumParts(f.parts); f.k = kp.k; f.p = kp.p; save(); }
  const upd = () => { const kp = sumParts(f.parts); f.k = kp.k; f.p = kp.p; f.edited = 1; save(); draw(); };
  const draw = () => {
    const kp = sumParts(f.parts);
    $('#feTot').innerHTML = `<b>${kc(kp.k)} kcal · ${kp.p} g Eiweiß</b>`;
    $('#feList').innerHTML = f.parts.map((x, j) => { const v = partKP(x); return `<div class="row" style="flex-wrap:nowrap;padding:8px 0;border-top:1px solid var(--line)"><div style="flex:1;min-width:0"><b style="font-size:14px">${esc(x.n)}</b><div class="tiny">${kc(v.k)} kcal · ${nf(v.p, 0)} g Eiweiß</div></div>
      <button class="x" data-fes="${j}|-1" aria-label="weniger" style="min-width:36px">−</button><div style="display:grid;justify-items:center;width:62px"><input class="inp" data-fea="${j}" inputmode="decimal" value="${nf(x.amt)}" style="width:62px;text-align:center;padding:6px;min-height:38px" aria-label="Menge ${esc(x.n)} in ${esc(x.unit)}"><span class="tiny" style="line-height:1.2">${esc(x.unit)}</span></div><button class="x" data-fes="${j}|1" aria-label="mehr" style="min-width:36px">+</button><button data-fer="${j}" aria-label="${esc(x.n)} entfernen" style="min-width:28px;min-height:38px;color:var(--mute);font-size:16px">✕</button></div>`; }).join('') || '<p class="tiny">Keine Bestandteile mehr. Füge unten etwas hinzu oder lösche den Eintrag.</p>';
  };
  openSheet(`<h2>${esc(f.n)}</h2><div id="feTot" class="mute"></div>
  <p class="tiny" style="margin-top:4px">Passe die Mengen einzeln an, z. B. mehr Leberkäse, weniger Kartoffeln. Änderungen werden sofort gespeichert.</p>
  <div class="seg" id="feMeal" role="group" aria-label="Mahlzeit">${MEALS.filter(([k]) => k !== 'x').map(([k, l]) => `<button data-fm="${k}" aria-pressed="${mealOf(f) === k}">${l}</button>`).join('')}</div>
  <div id="feList" style="margin-top:6px"></div>
  <input class="inp" id="feSearch" type="search" placeholder="+ Zutat hinzufügen (suchen)" autocomplete="off" style="margin-top:12px">
  <div id="feRes" class="seg" style="flex-wrap:wrap"></div>
  <label class="chk" style="margin-top:14px"><input type="checkbox" id="fIntol" ${(S.intol || {})[f.id] ? 'checked' : ''}><span>Nicht gut vertragen (z. B. schwummrig, Hitze, Unruhe). Die App warnt dich beim nächsten Mal.</span></label>
  <button class="btn ghost" id="fDel" style="margin-top:12px">Eintrag löschen</button>`);
  draw();
  const sh = $('.sheet'), BI = builderItems();
  sh.addEventListener('click', e => {
    const fm = e.target.closest('[data-fm]');
    if (fm) { f.m = fm.dataset.fm; save(); $$('#feMeal button').forEach(x => x.setAttribute('aria-pressed', x === fm)); return; }
    const st = e.target.closest('[data-fes]');
    if (st) { const [j, dir] = st.dataset.fes.split('|').map(Number), x = f.parts[j]; x.amt = Math.max(0, +(x.amt + UNIT_STEP(x.unit, x.base) * dir).toFixed(2)); if (!x.amt) f.parts.splice(j, 1); upd(); return; }
    const rm = e.target.closest('[data-fer]');
    if (rm) { f.parts.splice(+rm.dataset.fer, 1); upd(); return; }
    const ad = e.target.closest('[data-feadd]');
    if (ad) { const it = BI.find(x => x.key === ad.dataset.feadd); f.parts.push(mkPart(it.n, it.base, it.unit === 'Port.' ? 'Portion' : it.unit, it.k, it.p)); $('#feSearch').value = ''; $('#feRes').innerHTML = ''; upd(); }
  });
  sh.addEventListener('change', e => {
    const inp = e.target.closest('[data-fea]'); if (!inp) return;
    const v = parseFloat(String(inp.value).replace(',', '.')), x = f.parts[+inp.dataset.fea];
    if (v > 0 && v < 5000) x.amt = v; else if (v === 0) f.parts.splice(+inp.dataset.fea, 1);
    upd();
  });
  $('#feSearch').oninput = () => { const q = norm($('#feSearch').value.trim()); $('#feRes').innerHTML = q ? BI.filter(x => norm(x.full).includes(q)).slice(0, 8).map(x => `<button data-feadd="${x.key}" aria-pressed="false">${esc(x.full)}</button>`).join('') || '<span class="tiny">Nichts gefunden</span>' : ''; };
  $('#fIntol').onchange = () => { S.intol = S.intol || {}; if ($('#fIntol').checked) S.intol[f.id] = today(); else delete S.intol[f.id]; save(); };
  $('#fDel').onclick = () => { dayFood(fDate).splice(i, 1); save(); closeSheet(); renderAll(); };
  $('#sheetX').onclick = $('#scrim').onclick = () => { closeSheet(); renderAll(); };
}
function ownFoodSheet() {
  openSheet(`<h2>Eigenes Essen anlegen</h2><p class="mute">Schätzen reicht. Es erscheint danach in der gewählten Kategorie.</p>
  <div class="fld"><label for="oFn">Name</label><input id="oFn" placeholder="z. B. Freundins Linsensuppe"></div>
  <div class="two"><div class="fld"><label for="oFk">kcal pro Portion</label><input id="oFk" type="number" inputmode="numeric"></div><div class="fld"><label for="oFp">Eiweiß (g)</label><input id="oFp" type="number" inputmode="numeric"></div></div>
  <div class="fld"><label for="oFc">Kategorie</label><select id="oFc">${FIT.FOOD_CATS.filter(c => c[0] !== 'fav').map(c => `<option value="${c[0]}">${c[1]}</option>`).join('')}</select></div>
  <label class="chk"><input type="checkbox" id="oFg"><span>Ist Genuss (zählt ins Genuss-Budget)</span></label>
  <label class="chk"><input type="checkbox" id="oFa" checked><span>Gleich für ${fDate === today() ? 'heute' : dShort(fDate)} eintragen</span></label>
  <button class="btn" id="oFs">Speichern</button>`);
  $('#oFc').onchange = () => { $('#oFg').checked = $('#oFc').value === 'ge'; };
  $('#oFs').onclick = () => {
    const n = $('#oFn').value.trim(), k = parseInt($('#oFk').value), p = parseInt($('#oFp').value) || 0;
    if (!n || !(k > 0)) return toast('Bitte Name und kcal eingeben');
    const f = { id: 'my_' + Date.now().toString(36), n, k, p, c: $('#oFc').value, g: $('#oFg').checked ? 1 : 0, my: 1 };
    S.myFoods.push(f); if ($('#oFa').checked) addFood(fDate, f); save(); fCat = f.c; closeSheet(); renderAll(); toast('Angelegt');
  };
}
function cravingSheet() {
  openSheet(`<h2>Lust auf Süßes 🍫</h2><p class="mute">Alles hier ist erlaubt. Wähle bewusst. Genuss-Budget diese Woche: noch ${kc(Math.max(0, weekFood(today()).budget - weekFood(today()).g))} kcal.</p>
  ${FIT.CRAVING.map((c, i) => `<button class="food" style="width:100%;margin-top:8px;min-height:0" data-crav="${i}"><span class="nm">${esc(c.t)}</span><span class="mt">${esc(c.s)}</span></button>`).join('')}
  <div id="cravT" class="hide" style="text-align:center;margin-top:16px"><b id="cravN" style="font-size:44px;font-weight:800">10:00</b><p class="mute">Glas Wasser trinken, kurz raus, durchatmen.</p></div>`);
}
let cravTimer = 0;
function cravPick(i) {
  const c = FIT.CRAVING[i];
  if (c.timer) {
    $('#cravT').classList.remove('hide'); const end = Date.now() + c.timer * 1000; clearInterval(cravTimer);
    cravTimer = setInterval(() => { const el = $('#cravN'); if (!el) return clearInterval(cravTimer); const l = Math.max(0, Math.round((end - Date.now()) / 1000)); el.textContent = Math.floor(l / 60) + ':' + pad2(l % 60); if (!l) { clearInterval(cravTimer); beep(); el.textContent = 'Und jetzt?'; } }, 500);
    return;
  }
  addFood(today(), foodById(c.food)); closeSheet(); renderAll(); toast(`${foodById(c.food).n} eingetragen`);
}

/* ---------- Fortschritt ---------- */
let exSel = 'bank';
function chart(svg, series, opt = {}) {
  const W = 320, H = 180, L = 34, R = 8, Tp = 10, B = 22;
  const pts = series.flatMap(s => s.pts);
  if (!pts.length) { svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">${esc(opt.empty || 'Noch keine Daten')}</text>`; return; }
  let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])); if (x1 === x0) { x0 -= 3; x1 += 3; }
  let y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1])); const pad = Math.max((y1 - y0) * 0.15, Math.abs(y1) * 0.04, 1); y0 -= pad; y1 += pad;
  const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => Tp + (1 - (y - y0) / (y1 - y0)) * (H - Tp - B);
  let h = '';
  for (let i = 0; i <= 3; i++) { const v = y0 + (y1 - y0) * i / 3; h += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-width="1"/><text x="${L - 4}" y="${Y(v) + 3}" text-anchor="end">${nf(v, opt.dec ?? 0)}</text>`; }
  h += `<text x="${L}" y="${H - 4}">${dShort(fromNum(x0))}</text><text x="${W - R}" y="${H - 4}" text-anchor="end">${dShort(fromNum(x1))}</text>`;
  for (const s of series) {
    if (!s.pts.length) continue;
    if (s.line !== false) h += `<polyline fill="none" stroke="${s.color}" stroke-width="${s.w || 2.5}" ${s.dash ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round" stroke-linecap="round" points="${s.pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>`;
    if (s.dots) h += s.pts.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3" fill="${s.color}"/>`).join('');
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = h;
}
/* Kraft-Index: Jede Hauptübung startet bei 100 (erstes Training in der App). Gezeigt wird der Durchschnitt aller Übungen,
   je Übung der bessere Wert der letzten zwei Einheiten (glättet Tagesform). Gewichtsübungen: geschätztes 1-Wdh.-Maximum, Klimmzüge: Wiederholungen. */
let frTab = 'ueber';
function strengthData() {
  const mains = FIT.ROTATION.flatMap(k => sessEx(k).map(e => ({ e, k }))).filter(o => o.e.kind === 'w' || o.e.id === 'klimm');
  const wos = S.wo.filter(w => w.ex && !w.home && GYM.includes(w.type)).slice().sort((a, b) => a.date < b.date ? -1 : 1);
  const val = (e, sets) => e.kind === 'w' ? bestE1(sets) : Math.max(...sets.map(s => s.r));
  const ex = mains.map(({ e, k }) => { const h = wos.filter(w => w.ex[e.id]).map(w => ({ d: w.date, v: val(e, w.ex[e.id]) })).filter(x => x.v > 0);
    const base = h.length ? h[0].v : 0, last2 = h.slice(-2).map(x => x.v), cur = last2.length ? Math.max(...last2) : 0;
    return { e, k, h, base, cur, pct: base ? cur / base - 1 : null }; });
  const withData = ex.filter(x => x.base);
  const idxAt = d => { const r = withData.map(x => { const h = x.h.filter(y => y.d <= d); if (!h.length) return null; const l = h.slice(-2).map(y => y.v); return Math.max(...l) / x.base; }).filter(v => v != null); return r.length ? r.reduce((a, b) => a + b, 0) / r.length * 100 : null; };
  const weeks = []; if (wos.length) for (let m = monday(wos[0].date); m <= today(); m = addD(m, 7)) { const v = idxAt(addD(m, 6)); if (v != null) weeks.push([dayNum(addD(m, 6)), v]); }
  const idx = withData.length ? idxAt(today()) : null;
  const grp = FIT.ROTATION.map(k => { const xs = withData.filter(x => x.k === k); return { k, n: FIT.SESSIONS[k].name, pct: xs.length ? xs.reduce((a, x) => a + x.pct, 0) / xs.length : null }; });
  const vol = m => S.wo.filter(w => w.ex && !w.home && GYM.includes(w.type) && w.date >= m && w.date <= addD(m, 6)).reduce((a, w) => a + Object.values(w.ex).flat().reduce((b, s) => b + (s.w || 0) * s.r, 0), 0);
  return { ex, withData, weeks, idx, grp, volNow: vol(monday(today())), volPrev: vol(addD(monday(today()), -7)) };
}
const pctTxt = p => p == null ? '–' : (p >= 0 ? '+' : '−') + nf(Math.abs(p * 100), 0) + ' %';
function renderFortschritt() {
  $$('#frSeg [data-ft]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ft === frTab));
  $$('#v-fortschritt [data-fp]').forEach(x => x.classList.toggle('hide', x.dataset.fp !== frTab));
  const tr = wtTrend(), last = tr[tr.length - 1], adv = kcalAdvice(), d = today(), sd = strengthData();
  const runs = S.wo.filter(w => w.type === 'run'), km = runs.reduce((a, r) => a + (r.km || 0), 0), mins = runs.reduce((a, r) => a + r.min, 0);
  const weeks = []; for (let m = monday(d); dayNum(m) >= dayNum(S.set.start) && weeks.length < 12; m = addD(m, -7)) weeks.push(weekSummary(m));
  const past = weeks.filter(s => s.m !== monday(d)), goodN = past.filter(s => s.good).length;
  // Überblick
  const dW = last ? last.t - P.startWeight : null;
  $('#frOver').innerHTML = `<h2>Auf einen Blick</h2><div class="ovgrid">
    <button class="ovt" data-ft="gewicht"><span>Gewicht (Trend)</span><b>${last ? nf(last.t) + ' kg' : '–'}</b><small>${dW == null ? 'noch keine Messung' : (dW > 0 ? '+' : '') + nf(dW) + ' kg seit Start · Ziel ' + nf(S.set.goal)}</small></button>
    <button class="ovt" data-ft="kraft"><span>Kraft-Index</span><b class="${sd.idx > 100 ? 'up' : ''}">${sd.idx ? Math.round(sd.idx) : '–'}</b><small>${sd.idx ? pctTxt(sd.idx / 100 - 1) + ' seit dem ersten Training' : 'nach dem ersten Studio-Training'}</small></button>
    <button class="ovt" data-ft="lauf"><span>Laufen</span><b>${nf(km)} km</b><small>${runs.length} Läufe · ${Math.round(mins / 6) / 10} Std.</small></button>
    <button class="ovt" data-ft="wochen"><span>Gute Wochen</span><b>${goodN}/${past.length}</b><small>${weeks[0] ? 'diese Woche: ' + weeks[0].str + ' Kraft · ' + weeks[0].runs + ' Lauf' : 'ab Woche 1'}</small></button></div>
    ${adv ? `<div class="banner warn" style="margin-bottom:0">${esc(adv.text)} <button class="btn sm" data-ft="gewicht" style="margin-top:8px">Ansehen</button></div>` : ''}`;
  // Kraft
  const top = sd.withData.filter(x => x.h.length >= 2).sort((a, b) => b.pct - a.pct).slice(0, 3), pls = sd.withData.filter(x => plateau(x.e.id));
  const short = n => n.replace(/ \(.*\)$/, '').replace(/ (mit|am|an der|sitzend|stehend).*$/, '');
  $('#krIndex').innerHTML = `<div class="row sb"><h2>Kraft-Index</h2><span class="pill ${sd.idx > 100 ? 'ok' : 'acc'}">${sd.idx ? Math.round(sd.idx) : '–'}</span></div>
    <p class="tiny" style="margin-top:4px">Alle Hauptübungen zusammengefasst. Dein erstes Training = 100. Steigt die Linie, wirst du insgesamt stärker.</p>
    <svg class="chart" id="krChart" role="img" aria-label="Kraft-Index über die Wochen"></svg>
    <div class="grp3">${sd.grp.map(g => `<div><b class="${g.pct > 0 ? 'up' : ''}" style="${g.pct > 0 ? 'color:var(--acc)' : ''}">${pctTxt(g.pct)}</b><span>${esc(g.n)}</span></div>`).join('')}</div>
    ${top.length ? `<h3 style="margin-top:16px">Größte Fortschritte</h3><ul class="list">${top.map(x => `<li><span class="grow">${esc(short(x.e.n))}</span><b style="color:var(--acc)">${pctTxt(x.pct)}</b></li>`).join('')}</ul>` : ''}
    ${pls.length ? `<p class="tiny" style="margin-top:10px"><b style="color:var(--warn)">Plateau:</b> ${pls.map(x => esc(short(x.e.n))).join(', ')}. Im Training gibt es dafür den Knopf „10 % leichter neu aufbauen“.</p>` : ''}
    <p class="tiny" style="margin-top:10px">Volumen diese Woche: ${kc(sd.volNow)} kg${sd.volPrev ? ` (Vorwoche ${kc(sd.volPrev)} kg)` : ''}.</p>`;
  chart($('#krChart'), [{ pts: sd.weeks.length ? [[sd.weeks[0][0], 100], [sd.weeks[sd.weeks.length - 1][0] + (sd.weeks.length < 2 ? 7 : 0), 100]] : [], color: 'var(--mute)', dash: 1, w: 1 }, { pts: sd.weeks, color: 'var(--acc)', dots: 1 }], { dec: 0, empty: 'Startet mit dem ersten Studio-Training' });
  if (!sd.ex.find(x => x.e.id === exSel)) exSel = sd.ex[0] && sd.ex[0].e.id;
  $('#exPick').innerHTML = FIT.ROTATION.map(k => `<optgroup label="${esc(FIT.SESSIONS[k].name)}">${sd.ex.filter(x => x.k === k).map(x => `<option value="${x.e.id}" ${x.e.id === exSel ? 'selected' : ''}>${esc(short(x.e.n))}${x.pct != null && x.h.length >= 2 ? ' · ' + pctTxt(x.pct) : ''}</option>`).join('')}</optgroup>`).join('');
  $('#exPick').onchange = () => { exSel = $('#exPick').value; renderFortschritt(); };
  const sx = sd.ex.find(x => x.e.id === exSel), isBw = sx && sx.e.kind !== 'w', hist = sx ? sx.h : [];
  chart($('#exChart'), [{ pts: hist.map(h => [dayNum(h.d), h.v]), color: 'var(--acc)', dots: 1 }], { dec: 0, empty: 'Noch kein Training mit dieser Übung' });
  const pr = S.prog[exSel], hs = S.wo.filter(w => w.ex && w.ex[exSel] && !w.home);
  $('#exTable').innerHTML = `<p class="tiny">${isBw ? 'Beste Wiederholungen pro Einheit.' : 'Geschätztes Maximum für 1 Wiederholung (aus Gewicht × Wiederholungen).'} Aktuelles Ziel: ${pr ? (pr.w ? nf(pr.w) + ' kg × ' : '') + pr.t : '–'}${plateau(exSel) ? ' · <b style="color:var(--warn)">Plateau</b>' : ''}</p>
  ${hs.length ? `<details class="fold" style="margin-top:8px"><summary><h3 style="font-size:15px">Letzte Einheiten</h3><span class="tiny">${hs.length}</span></summary><ul class="list">${hs.slice(-6).reverse().map(w => `<li class="tiny"><span class="grow">${dShort(w.date)}</span>${w.ex[exSel].map(s => (s.w ? nf(s.w) + '×' : '') + s.r).join(' · ')}</li>`).join('')}</ul></details>` : ''}`;
  // Gewicht
  $('#wtCard').innerHTML = `<div class="row sb"><h2>Gewicht</h2><span class="pill acc">Ziel ${nf(S.set.goal)} kg</span></div>
  <div class="stats"><div class="stat"><b>${nf(P.startWeight)}</b><span>Start</span></div><div class="stat"><b>${last ? nf(last.t) : '–'}</b><span>Trend</span></div><div class="stat"><b>${last ? (dW > 0 ? '+' : '') + nf(dW) : '–'}</b><span>kg seit Start</span></div></div>
  <svg class="chart" id="wtChart" role="img" aria-label="Gewichtsverlauf mit Trendlinie"></svg>
  <p class="tiny">Punkte = Messungen, Linie = Trend, gestrichelt = Ziel. Gemessen wird 1× pro Woche (${WDL[S.set.weighDay]}).${creaPhase(d) ? ' Kreatin-Einlagerung läuft: +1–2 kg Wasser sind normal.' : ''}</p>
  ${adv ? `<div class="banner warn">${esc(adv.text)} <button class="btn sm" id="advOk" style="margin-top:8px">Übernehmen</button></div>` : ''}
  <div class="row" style="margin-top:12px"><input class="inp" type="date" id="wtD" value="${d}" style="flex:1" aria-label="Datum"><input class="inp" type="text" inputmode="decimal" autocomplete="off" id="wtV" placeholder="kg" style="width:96px" aria-label="Gewicht in kg"><button class="btn sm" id="wtAdd">Eintragen</button></div>
  ${tr.length ? `<details class="fold" style="margin-top:14px"><summary><h3 style="font-size:15px">Alle Messungen</h3><span class="tiny">${tr.length}</span></summary><ul class="list">${[...tr].reverse().map(p => `<li><span class="grow">${dLong(p.d)}</span><b>${nf(p.v)} kg</b><button class="x" data-delwt="${p.d}" aria-label="Messung löschen">×</button></li>`).join('')}</ul></details>` : ''}`;
  const goalPts = tr.length ? [[dayNum(tr[0].d), S.set.goal], [Math.max(dayNum(tr[tr.length - 1].d), dayNum(tr[0].d) + 7), S.set.goal]] : [];
  chart($('#wtChart'), [{ pts: goalPts, color: 'var(--hot)', dash: 1, w: 1.5 }, { pts: tr.map(p => [dayNum(p.d), p.v]), color: 'var(--mute)', line: false, dots: 1 }, { pts: tr.map(p => [dayNum(p.d), p.t]), color: 'var(--acc)' }], { dec: 1, empty: 'Erste Messung am Wiegetag eintragen' });
  $('#wtAdd').onclick = () => { const v = parseFloat(String($('#wtV').value).replace(',', '.')); if (!(v > 30 && v < 250)) return toast('Bitte ein Gewicht in kg eingeben'); S.wt[$('#wtD').value || d] = v; save(); checkMs(); renderAll(); toast('Gespeichert'); };
  if ($('#advOk')) $('#advOk').onclick = () => { S.set.kcalRest += adv.dir; S.set.advAt = d; save(); renderAll(); toast(`Neuer Grundbedarf: ${kc(S.set.kcalRest)} kcal`); };
  // Laufen
  const pace = r => r.km ? `${Math.floor(r.min / r.km)}:${pad2(Math.round((r.min / r.km % 1) * 60))} min/km` : '';
  $('#runStats').innerHTML = `<h2>Laufen</h2><div class="stats"><div class="stat"><b>${runs.length}</b><span>Läufe</span></div><div class="stat"><b>${nf(km)}</b><span>km gesamt</span></div><div class="stat"><b>${Math.round(mins / 60 * 10) / 10}</b><span>Stunden</span></div></div>
  <svg class="chart" id="runChart" role="img" aria-label="Laufdauer über die Zeit"></svg>
  ${runs.length ? `<details class="fold" style="margin-top:8px"><summary><h3 style="font-size:15px">Letzte Läufe</h3><span class="tiny">${runs.length}</span></summary><ul class="list">${runs.slice(-8).reverse().map(r => `<li class="tiny"><span class="grow">${dShort(r.date)} · ${({ easy: 'locker', long: 'lang', tempo: 'zügig' })[r.rt] || ''}</span>${r.min} Min.${r.km ? ' · ' + nf(r.km) + ' km · ' + pace(r) : ''}</li>`).join('')}</ul></details>` : ''}`;
  chart($('#runChart'), [{ pts: runs.map(r => [dayNum(r.date), r.min]), color: 'var(--hot)', dots: 1 }], { empty: 'Noch kein Lauf eingetragen' });
  // Wochen
  $('#wkList').innerHTML = weeks.length ? weeks.map(s => `<div class="wk"><span class="pill ${s.good ? 'ok' : s.m === monday(d) ? 'acc' : 'warn'}">W${weekNo(s.m)}</span><div><b style="font-size:14px">${s.str} Kraft · ${s.runs} Lauf · ${s.wf.quote == null ? '–' : Math.round(s.wf.quote * 100) + ' %'}</b><div class="tiny">${dShort(s.m)}–${dShort(addD(s.m, 6))}${s.sick ? ` · ${s.sick} Tage krank` : ''}${s.wt ? ` · ${nf(s.wt)} kg` : ''}</div></div><span>${s.good ? '✓' : s.m === monday(d) ? '…' : ''}</span></div>`).join('') : '<p class="mute">Startet mit Woche 1.</p>';
  $('#msGrid').innerHTML = FIT.MILESTONES.map(m => `<div class="${S.ms[m.id] ? 'got' : ''}" title="${esc(m.d)}"><b>${m.ico}</b>${esc(m.t)}<div class="tiny">${S.ms[m.id] ? dShort(S.ms[m.id]) : esc(m.d)}</div></div>`).join('');
}
function checkMs() {
  const d = today(), got = id => { if (!S.ms[id]) { S.ms[id] = d; const m = FIT.MILESTONES.find(x => x.id === id); setTimeout(() => toast(`${m.ico} Meilenstein: ${m.t}`), 900); } };
  const str = S.wo.filter(isStrength).length;
  if (str >= 1) got('first'); if (str >= 10) got('w10'); if (str >= 25) got('w25'); if (str >= 50) got('w50');
  if (weekWos(d).filter(w => GYM.includes(w.type)).length >= 3) got('week3');
  let streak = 0; for (let m = addD(monday(d), -7), i = 0; i < 4; i++, m = addD(m, -7)) { if (weekSummary(m).good) streak++; else break; } if (streak >= 4) got('good4');
  let ps = 0; for (let i = 0; i < 7; i++) { const t = dayTot(addD(d, -i)); if (t.p >= S.set.protein * 0.95) ps++; else break; } if (ps >= 7) got('prot7');
  const lw = weekFood(addD(monday(d), -7)); if (lw.logged >= 5 && lw.quote >= 0.9) got('q90');
  if (S.ms.pr) { }
  for (const w of S.wo) {
    if (w.ex && w.ex.bank && !w.home && w.ex.bank.some(s => s.w >= 85 && s.r >= 5)) got('bank85');
    if (w.ex && w.ex.klimm && !w.home && w.ex.klimm.some(s => s.r >= 8)) got('klimm8');
    if (w.type === 'run' && w.km >= 10) got('run10');
    if (w.type === 'run' && w.km >= 15) got('run15');
  }
  const tr = wtTrend(); if (tr.length) { const t = tr[tr.length - 1].t; if (t <= P.startWeight - 2) got('kg2'); if (t <= S.set.goal) got('goal'); }
  save();
}

/* ---------- Profil ---------- */
function renderProfil() {
  const tr = wtTrend(), last = tr[tr.length - 1];
  $('#pTop').innerHTML = `<div class="nextlbl">Dein Ziel bis Sommer</div><h2 style="font-size:22px;margin-top:4px">Moderater Muskelaufbau, −${nf(P.goalLoss)} kg Fett, Halbmarathon in Reichweite</h2>
  <p class="mute">${P.age} Jahre · ${P.height} cm · Start ${nf(P.startWeight)} kg${last ? ` · jetzt ${nf(last.t)} kg (Trend)` : ''} · Ziel ${nf(S.set.goal)} kg bis ${dShort(P.summer)}${P.summer.slice(0, 4)}</p>
  <div class="stats"><div class="stat"><b>${S.wo.filter(isStrength).length}</b><span>Krafteinheiten</span></div><div class="stat"><b>${Object.keys(S.ms).length}</b><span>Meilensteine</span></div><div class="stat"><b>${weeksLeft()}</b><span>Wochen übrig</span></div></div>`;
  $('#sKR').value = S.set.kcalRest; $('#sBG').value = S.set.bonus.push; $('#sBL').value = S.set.bonus.legs; $('#sBR').value = S.set.bonus.run; $('#sP').value = S.set.protein; $('#sWD').value = S.set.weighDay; $('#sGoal').value = nf(S.set.goal); $('#sStart').value = S.set.start;
  const cs = (S.set.cycStart || {}).ashwa || P.start;
  $('#suppOut').innerHTML = `<div class="fld"><label for="ashStart">Ashwagandha-Zyklus gestartet am</label><input type="date" id="ashStart" value="${cs}"></div><p class="tiny">8 Wochen Einnahme, dann 3 Wochen Pause. Hast du schon vorher angefangen, trag dein Startdatum ein.</p>` + FIT.SUPP_TIMES.map(([k, l, ico]) => { const g = FIT.SUPPS.filter(x => x.at === k); return `<h3 style="margin-top:14px">${ico} ${l}</h3>` + g.map(x => `<label class="swrow" style="margin:8px 0 0"><span style="flex:1">${esc(x.n)} <span class="tiny">· ${esc(x.dose)}</span><br><span class="tiny" style="font-weight:500">${esc(x.why)}</span></span><input type="checkbox" class="sw" role="switch" data-supoff="${x.id}" ${S.set.supOff[x.id] ? '' : 'checked'} aria-label="${esc(x.n)} im Tagesplan"></label>`).join(''); }).join('');
  $('#ashStart').onchange = () => { if (!$('#ashStart').value) return; S.set.cycStart = { ...(S.set.cycStart || {}), ashwa: $('#ashStart').value }; save(); toast('Zyklus gespeichert'); };
  $('#sTheme').checked = S.set.theme === 'light'; $('#sFokus').checked = S.set.fokus !== false; $('#sWake').value = S.set.wake || '07:00'; $('#sWater').value = nf((S.set.water || 2500) / 1000, 1);
  const p = S.pause, d = today();
  $('#pauseOut').innerHTML = p && (!p.to || p.to >= d) ? `<div class="banner warn">Pause seit ${dLong(p.from)}.</div><button class="btn" id="pEnd">Wieder fit, Pause beenden</button>` : `<button class="btn ghost" id="pStart">Ich bin krank: Pause ab heute</button>${p ? `<p class="tiny">Letzte Pause: ${dShort(p.from)}–${dShort(p.to)}</p>` : ''}`;
  if ($('#pStart')) $('#pStart').onclick = () => { S.pause = { from: d, to: null }; save(); renderAll(); toast('Gute Besserung! Pause ist an.'); };
  if ($('#pEnd')) $('#pEnd').onclick = () => { const days = dayNum(d) - dayNum(S.pause.from); S.pause.to = addD(d, -1); if (S.pause.to < S.pause.from) S.pause = null; if (days >= 5) S.reduceNext = true; save(); renderAll(); toast(days >= 5 ? 'Willkommen zurück! Nächste Einheit mit 90 %.' : 'Willkommen zurück!'); };
  const fl = { ...FIT.FESTTAGE, ...S.fest };
  $('#festList').innerHTML = Object.entries(fl).sort().filter(([x]) => x >= addD(d, -7)).map(([x, n]) => `<li><span class="grow">${dLong(x)}<div class="tiny">${esc(n)}</div></span>${S.fest[x] ? `<button class="x" data-delfest="${x}" aria-label="Ausnahmetag löschen">×</button>` : ''}</li>`).join('') || '<li class="mute">Keine kommenden Festtage.</li>';
  $('#bkLast').textContent = S.bk ? `Letzte Sicherung: ${dLong(ymd(new Date(S.bk)))}` : 'Noch keine Sicherung gespeichert.';
  $('#infoTxt').innerHTML = `<p><b>Kalorien:</b> Grundumsatz nach Mifflin-St-Jeor ≈ 1.810 kcal, mit Bürojob und Training ≈ 2.600 kcal Erhaltung. Grundbedarf ohne Training ${kc(S.set.kcalRest)} kcal. Dazu kommt, was du an dem Tag wirklich trainiert hast, sobald das Training gespeichert ist: Push/Pull +${S.set.bonus.push}, Beine +${S.set.bonus.legs} (größere Muskeln, mehr Verbrauch), Home-Workout ca. 8 kcal pro Minute (mindestens ${S.set.bonus.home}), Laufen ${nf(S.set.bonus.run)} kcal pro Minute, anderes Training ${S.set.bonus.other} kcal pro Minute; daheim statt Studio 70 %. Geplantes Training siehst du vorher nur als Vorschau. Genauso beim Wasser: +0,5 l erst nach dem Training. Ein Tag ist „im Rahmen“, wenn die Kalorien ±10 % um das Ziel liegen und du mindestens 90 % deines Eiweißziels erreichst. Bewegt sich der Gewichtstrend 3 Wochen kaum, schlägt die App 100 kcal weniger Grundbedarf vor.</p>
  <p><b>Eiweiß:</b> ${S.set.protein} g ≈ 1,8 g pro kg. Bei überwiegend vegetarischem Essen der wichtigste Hebel für Muskeln.</p>
  <p><b>90/10:</b> Bis zu 10 % der Wochenkalorien sind Genuss. Festtage zählen nicht mit. Kaffee mit Oatly ist Basis, kein Genuss.</p>
  <p><b>Training:</b> Doppelte Progression. Schaffst du in allen Sätzen das obere Ende des Wiederholungsbereichs, steigt das Gewicht um eine Stufe. Bleibt eine Übung 3 Einheiten ohne Fortschritt, meldet die App ein Plateau und bietet einen Neustart mit 10 % weniger an. In den Wochen ${DELOAD.join(', ')} ist Entlastung.</p>
  <p><b>Gewicht:</b> 1× pro Woche wiegen, die App glättet die Werte zu einem Trend. Kreatin (${FIT.SUPPS[0].dose}) lagert in den ersten 3 Wochen 1–2 kg Wasser ein; Kalorien-Vorschläge kommen frühestens 5 Wochen nach dem Start.</p>
  <p><b>Nahrungsergänzung:</b> Kreatin, B12 + Folat, D3/K2 und Ashwagandha zum Frühstück (D3 abends kann den Schlaf stören), Omega-3 zum Abendessen. Magnesium je 1 Kapsel morgens und abends, Ashwagandha 1 Kapsel morgens, Omega-3 2 Kapseln zum Abendessen, D3/K2 an 5 Tagen pro Woche (Oktober bis März). Ashwagandha läuft in Zyklen (8 Wochen an, 3 Wochen Pause), nicht mit Alkohol.</p>
  <p><b>Aus deinen Gemini-Chats übernommen:</b> Kaffee erst nach dem Frühstück, nicht nüchtern. Süßes lieber direkt nach einer Mahlzeit statt allein (vermeidet Zucker-Absturz, Schwitzen, Unruhe). Eis und Gebäck wie Croissants oder Pastel de Nata haben bei dir schon Schwummrigkeit ausgelöst, Hafermilch und normales Brot verträgst du. Eiweiß überwiegend pflanzlich und aus Milchprodukten, rotes und verarbeitetes Fleisch selten, Alkohol selten. Sport wirkt bei dir gegen Unruhe nach Kaffee. Du läufst schon 60 Min. am Stück, deshalb startet der Laufplan bei 30–45 Min.</p>
  <p><b>Schlaf:</b> Bausteine aus der Verhaltenstherapie bei Schlafstörungen (KVT-I): feste Aufstehzeit, Koffein nur bis 12 Uhr, Gedanken früh am Abend parken, erst müde ins Bett, nachts nicht kämpfen (paradoxe Intention), bei langem Wachliegen aufstehen. Die App misst bewusst keinen Schlaf, weil Messen die Angst vor dem Nicht-Schlafen eher verstärkt. Halten die Probleme über Wochen an, ist eine KVT-I bei Therapeut*innen oder als ärztlich verordnete App (DiGA) der wirksamste nächste Schritt.</p>
  <p><b>Laufen:</b> Wegen des Hustens bestimmt die Nasenatmung das Tempo.</p>
  <p class="tiny">App-Version ${VERSION}. Alle kcal-Werte sind Schätzungen.</p>`;
}
function saveSettings() {
  const n = (id, a, b, def) => { const v = parseFloat(String($(id).value).replace(',', '.')); return isNaN(v) ? def : clamp(v, a, b); };
  S.set.kcalRest = Math.round(n('#sKR', 1200, 5000, S.set.kcalRest));
  { const g = Math.round(n('#sBG', 0, 1500, S.set.bonus.push)); S.set.bonus.push = S.set.bonus.pull = g; S.set.bonus.legs = Math.round(n('#sBL', 0, 1500, S.set.bonus.legs)); S.set.bonus.run = n('#sBR', 0, 25, S.set.bonus.run); }
  S.set.protein = Math.round(n('#sP', 40, 300, S.set.protein)); S.set.weighDay = +$('#sWD').value; S.set.goal = n('#sGoal', 40, 200, S.set.goal);
  if (/^\d{4}-\d{2}-\d{2}$/.test($('#sStart').value)) S.set.start = monday($('#sStart').value);
  { const w = parseFloat(String($('#sWater').value).replace(',', '.')); if (w >= 1 && w <= 6) S.set.water = Math.round(w * 1000); }
  S.set.fokus = $('#sFokus').checked; if (/^\d{2}:\d{2}$/.test($('#sWake').value)) S.set.wake = $('#sWake').value; S.set.theme = $('#sTheme').checked ? 'light' : 'dark';
  document.documentElement.dataset.theme = S.set.theme;
  save(); renderAll(); toast('Gespeichert');
}

/* ---------- Sicherung ---------- */
const backupText = () => JSON.stringify({ app: 'fitness', v: 1, at: new Date().toISOString(), S: { ...S, cur: null } });
async function backupSave() {
  const txt = backupText(), name = `fitness-sicherung-${today()}.json`;
  S.bk = Date.now(); save();
  try {
    const file = new File([txt], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Fitness-Sicherung' }); renderProfil(); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); a.remove();
  renderProfil(); toast('Sicherung gespeichert');
}
function restore(txt) {
  try {
    const o = JSON.parse(txt); if (!o || o.app !== 'fitness' || !o.S) throw 0;
    if (!confirm('Sicherung laden? Der aktuelle Stand auf diesem Gerät wird ersetzt.')) return;
    load(o.S); save(); document.documentElement.dataset.theme = S.set.theme; renderAll(); toast('Sicherung geladen');
  } catch (e) { toast('Das ist keine gültige Fitness-Sicherung'); }
}

/* ---------- Sheet & Toast ---------- */
function openSheet(h) {
  $('#sheetHost').innerHTML = `<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-modal="true"><div class="shead"><span class="grab" aria-hidden="true"></span><button class="sx" id="sheetXt" aria-label="Schließen"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>${h}<button class="btn ghost" id="sheetX" style="margin-top:14px">Schließen</button></div>`;
  $('#scrim').onclick = $('#sheetX').onclick = $('#sheetXt').onclick = closeSheet;
  sheetSwipe($('#sheetHost .sheet'));
}
/* Nach unten wischen schließt: am Griff immer, im Inhalt nur, wenn ganz oben gescrollt */
function sheetSwipe(sh) {
  let y0 = null, dy = 0, fromHead = false;
  sh.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || e.target.closest('input,textarea,select')) return;
    fromHead = !!e.target.closest('.shead');
    if (!fromHead && sh.scrollTop > 0) return;
    y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none';
  }, { passive: true });
  sh.addEventListener('touchmove', e => {
    if (y0 == null) return;
    dy = e.touches[0].clientY - y0;
    if (dy <= 0 || (!fromHead && sh.scrollTop > 0)) { if (dy < 0) { y0 = null; sh.style.transform = ''; } return; }
    if (e.cancelable) e.preventDefault();
    sh.style.transform = `translateY(${dy}px)`;
  }, { passive: false });
  const end = () => {
    if (y0 == null) return; y0 = null; sh.style.transition = 'transform .2s ease';
    if (dy > 90) { sh.style.transform = 'translateY(100%)'; setTimeout(closeSheet, 180); } else sh.style.transform = '';
  };
  sh.addEventListener('touchend', end); sh.addEventListener('touchcancel', end);
}
function closeSheet() { $('#sheetHost').innerHTML = ''; clearInterval(cravTimer); }
let toastT = 0;
function toast(t, undo) {
  $$('.toast').forEach(x => x.remove()); clearTimeout(toastT);
  const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.innerHTML = `<span>${esc(t)}</span>${undo ? '<button>Rückgängig</button>' : ''}`;
  if (undo) el.querySelector('button').onclick = () => { undo(); el.remove(); };
  document.body.append(el); toastT = setTimeout(() => el.remove(), undo ? 4000 : 2200);
}

/* ---------- Einführung ---------- */
const ONB = [
  ['💪', 'Deine Fitness-App', 'Ziel bis Sommer: moderat Muskeln aufbauen, 3–4 kg Fett verlieren und fürs Laufen drin bleiben, damit nächstes Jahr ein Halbmarathon drin ist. Ohne Alles-oder-nichts.'],
  ['📅', 'Jeden Tag ein klarer Plan', 'Mo, Mi, Sa Studio (Push, Pull, Beine), Di ein kurzer Zirkel daheim, Fr ein lockerer Lauf. Fällt etwas aus, rutscht es einfach weiter. Nichts gilt als verpasst.'],
  ['🏋️', 'Training, das mitwächst', 'Die ersten 2 Wochen mit 90 % deiner alten Gewichte. Danach steigert die App automatisch, erkennt Plateaus und plant Entlastungswochen ein. Daheim? Schalter umlegen, schon passen die Übungen zu deiner Ausrüstung.'],
  ['🥗', '90/10 statt Verbote', 'Mahlzeiten antippen, Eiweiß im Blick. 10 % der Wochenkalorien sind Genuss: Plätzchen, Nutellabrot, Omas Kuchen. Der Kaffee mit Oatly zählt nie dagegen. Festtage sind frei.'],
  ['⚖️', 'Fortschritt ohne Stress', 'Einmal pro Woche wiegen, die App zeigt den Trend und berücksichtigt das Kreatin. Kraft und Läufe werden automatisch erfasst. Sonntags gibt es einen Rückblick mit einem Fokus für die nächste Woche.']
];
function onboarding(i = 0) {
  const [ico, t, p] = ONB[i];
  openSheet(`<div style="text-align:center"><div class="bigico">${ico}</div><div class="tiny" style="margin-top:12px">${i + 1} von ${ONB.length}</div><h2 style="margin-top:4px">${t}</h2><p>${p}</p><button class="btn" id="onbN" style="margin-top:16px">${i < ONB.length - 1 ? 'Weiter' : 'Los geht\'s'}</button></div>`);
  $('#sheetX').classList.add('hide'); $('#scrim').onclick = null;
  $('#onbN').onclick = () => { if (i < ONB.length - 1) onboarding(i + 1); else { S.onb = 1; save(); closeSheet(); } };
}

/* ---------- Routing & Events ---------- */
/* ---------- Psyche: Kreise, Welle, Mut-Leiter, Muster ----------
   Alles bleibt in localStorage auf diesem Gerät. Neutral benannt. Kein Ersatz für Therapie.
   Idee: Nicht die Gedanken zählen, sondern üben, anders zu reagieren (da sein lassen statt absichern). */
let pyTab = 'jetzt', pyRange = 4;
function psy() {
  const P = S.psy = (S.psy && typeof S.psy === 'object') ? S.psy : {};
  for (const k of ['n', 'lad', 'lx', 'bew', 'kx', 'ax', 'ch']) if (!Array.isArray(P[k])) P[k] = [];
  if (!P.day || typeof P.day !== 'object') P.day = {};
  if (!Array.isArray(P.th) || !P.th.length) P.th = FIT.PSY.themes.slice();
  if (!P.sl || typeof P.sl !== 'object') P.sl = {};
  for (const k of ['log', 'str', 'let', 'chk']) if (!Array.isArray(P.sl[k])) P.sl[k] = [];
  return P;
}
const uEnd = e => e.cv && e.cv.length > 1 ? e.cv[e.cv.length - 1][1] : (e.u1 ?? null);
const isWave = e => !!(e.cv && e.cv.length > 1);
const mmss = s => Math.floor(s / 60) + ':' + pad2(Math.floor(s % 60));
const wkOf = d => addD(d, -wd(d));
const ACT = { los: ['Da sein lassen', 'var(--acc)'], teil: ['Ein bisschen abgesichert', 'var(--lav)'], abs: ['Abgesichert', 'var(--hot)'] };
const MOODS = ['schwer', 'mäh', 'okay', 'gut', 'stark'];
function scaleHTML(name, v, lo = 'gar nicht', hi = 'sehr stark') {
  return `<div class="sc" data-sc="${name}" role="group">${Array.from({ length: 11 }, (_, i) => `<button type="button" data-v="${i}" aria-pressed="${v === i}" aria-label="${i}">${i}</button>`).join('')}</div><div class="sclbl"><span>${lo}</span><span>${hi}</span></div>`;
}
function bindScales(root, st) {
  root.querySelectorAll('[data-sc]').forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    st[g.dataset.sc] = +b.dataset.v; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    if (st._on) st._on(g.dataset.sc);
  }));
}
function curveSVG(cv, w = 300, h = 120) {
  if (!cv || cv.length < 2) return '';
  const T = Math.max(cv[cv.length - 1][0], 60), x = s => 8 + (w - 16) * s / T, y = u => 8 + (h - 24) * (1 - u / 10);
  const pts = cv.map(([s, u]) => `${x(s).toFixed(1)},${y(u).toFixed(1)}`).join(' ');
  return `<svg class="curve" viewBox="0 0 ${w} ${h}" role="img" aria-label="Unruhe-Verlauf von ${cv[0][1]} auf ${cv[cv.length - 1][1]}"><line x1="8" x2="${w - 8}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line)"/><polyline points="${pts}" fill="none" stroke="var(--lav)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${cv.map(([s, u]) => `<circle cx="${x(s)}" cy="${y(u)}" r="4" fill="var(--lav)"/>`).join('')}<text x="8" y="${h - 2}" font-size="10" fill="var(--mute)">0 Min.</text><text x="${w - 8}" y="${h - 2}" font-size="10" fill="var(--mute)" text-anchor="end">${Math.round(T / 60)} Min.</text></svg>`;
}

/* Schritt 1: kurz benennen */
function kreisSheet() {
  const P = psy(), st = { th: null, u0: null, dr: null };
  openSheet(`<h2>Ein Kreis läuft</h2><p class="mute">Kurz benennen reicht. Du musst den Inhalt nicht aufschreiben und nichts prüfen.</p>
  <h3 style="margin-top:12px">Worum dreht es sich grob?</h3>
  <div class="seg" id="kTh" style="flex-wrap:wrap">${P.th.map(t => `<button data-th="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}<button data-thnew>+ eigenes</button></div>
  <div class="fld" style="margin-top:10px"><label for="kTxt">Stichwort (freiwillig, bleibt nur auf dem iPhone)</label><input id="kTxt" autocomplete="off" placeholder="Mein Kopf sagt mir gerade, dass …"></div>
  <h3 style="margin-top:14px">Wie stark ist die Unruhe?</h3>${scaleHTML('u0', null)}
  <h3 style="margin-top:14px">Wie stark ist der Drang, etwas zu tun (nachschauen, fragen, grübeln)?</h3>${scaleHTML('dr', null)}
  <button class="btn" id="kWave" style="margin-top:16px">Welle reiten</button>
  <button class="btn ghost" id="kOnly" style="margin-top:8px">Nur notieren</button>
  <p class="tiny" style="margin-top:8px">Welle reiten heißt: nichts tun, die Unruhe beobachten und alle paar Minuten kurz einschätzen. Sie sinkt von allein.</p>`);
  const sh = $('#sheetHost .sheet'); bindScales(sh, st);
  $('#kTh').addEventListener('click', e => {
    const nb = e.target.closest('[data-thnew]');
    if (nb) { const t = (prompt('Eigenes Thema (kurz, neutral):') || '').trim().slice(0, 24); if (t && !P.th.includes(t)) { P.th.push(t); save(); } if (t) { st.th = t; kreisSheetRefresh(); } return; }
    const b = e.target.closest('[data-th]'); if (!b) return; st.th = b.dataset.th; $$('#kTh [data-th]').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  function kreisSheetRefresh() { $('#kTh').insertAdjacentHTML('afterbegin', ''); $$('#kTh [data-th]').forEach(x => x.setAttribute('aria-pressed', x.dataset.th === st.th)); if (!$$('#kTh [data-th]').some(x => x.dataset.th === st.th)) $('#kTh [data-thnew]').insertAdjacentHTML('beforebegin', `<button data-th="${esc(st.th)}" aria-pressed="true">${esc(st.th)}</button>`); }
  const mk = () => {
    if (st.u0 == null) { toast('Bitte kurz die Unruhe einschätzen (0–10).'); return null; }
    const e = { id: 'k' + Date.now(), t: Date.now(), d: today(), th: st.th || 'Sonstiges', txt: $('#kTxt').value.trim().slice(0, 200), u0: st.u0, dr: st.dr ?? null, cv: [] };
    P.n.push(e); save(); return e;
  };
  $('#kWave').onclick = () => { const e = mk(); if (e) waveSheet(e); };
  $('#kOnly').onclick = () => { const e = mk(); if (e) doneSheet(e); };
}

/* Schritt 2: Welle reiten (Unruhe beobachten, nichts tun) */
function waveSheet(e) {
  e.cv = e.cv && e.cv.length ? e.cv : [[0, e.u0]];
  const t0 = Date.now() - (e.cv[e.cv.length - 1][0] * 1000), st = {};
  let mi = 0, tm = 0;
  openSheet(`<div class="wave"><div class="tiny">Welle reiten · nichts tun, nur beobachten</div><div class="big" id="wT">0:00</div>
  <div class="msg" id="wMsg">${esc(FIT.PSY.wave[0])}</div>
  <div id="wCv">${curveSVG(e.cv)}</div>
  <h3 style="margin-top:12px;text-align:left">Wie stark ist die Unruhe jetzt?</h3><div style="text-align:left">${scaleHTML('u', null)}</div>
  <p class="tiny" id="wHint" style="margin-top:6px">Alle 2–3 Minuten kurz antippen. Es geht nicht ums Messen, sondern darum, zu sehen, dass es sinkt.</p>
  <button class="btn" id="wDone" style="margin-top:14px">Fertig</button></div>`);
  const sh = $('#sheetHost .sheet');
  st._on = () => { const s = Math.round((Date.now() - t0) / 1000); e.cv.push([Math.max(s, (e.cv[e.cv.length - 1] || [0])[0] + 1), st.u]); save(); $('#wCv').innerHTML = curveSVG(e.cv); setTimeout(() => $$('[data-sc="u"] button').forEach(x => x.setAttribute('aria-pressed', false)), 600);
    if (st.u <= Math.max(2, e.u0 - 4)) $('#wHint').textContent = 'Deutlich gesunken. Du kannst jetzt aufhören, das war eine ganze Welle.'; };
  bindScales(sh, st);
  const tick = () => { if (!$('#wT')) return clearInterval(tm); const s = (Date.now() - t0) / 1000; $('#wT').textContent = mmss(s); const m = Math.floor(s / 25) % FIT.PSY.wave.length; if (m !== mi) { mi = m; $('#wMsg').textContent = FIT.PSY.wave[m]; } };
  tm = setInterval(tick, 1000); tick();
  $('#wDone').onclick = () => { clearInterval(tm); e.dur = Math.round((Date.now() - t0) / 1000); save(); doneSheet(e); };
}

/* Schritt 3: Abschluss ohne Bewertung */
function doneSheet(e) {
  const st = { act: e.act || null, how: new Set(e.how || []) };
  const ue = uEnd(e), wave = isWave(e);
  openSheet(`<h2>${wave ? 'Welle geschafft' : 'Notiert'}</h2>
  ${wave ? `<p class="mute">Unruhe ${e.u0} → ${ue}${e.dur ? ` in ${Math.max(1, Math.round(e.dur / 60))} Min.` : ''}.</p>${curveSVG(e.cv)}` : '<p class="mute">Gut, dass du es bemerkt hast. Bemerken ist schon der erste Schritt raus.</p>'}
  <h3 style="margin-top:14px">Hast du etwas zur Absicherung gemacht?</h3>
  <p class="tiny">Ehrlich und ohne Urteil. Beides ist okay, es hilft nur beim Lernen.</p>
  <div class="seg" id="dAct" style="flex-wrap:wrap"><button data-act="los" aria-pressed="${st.act === 'los'}">Nein, da sein lassen</button><button data-act="teil" aria-pressed="${st.act === 'teil'}">Ein bisschen</button><button data-act="abs" aria-pressed="${st.act === 'abs'}">Ja</button></div>
  <div id="dHow" class="${st.act && st.act !== 'los' ? '' : 'hide'}"><p class="tiny" style="margin-top:8px">Was genau? (mehrere möglich)</p><div class="seg" style="flex-wrap:wrap">${FIT.PSY.safety.map(([k, l]) => `<button data-how="${k}" aria-pressed="${st.how.has(k)}">${esc(l)}</button>`).join('')}</div></div>
  <div class="fld" style="margin-top:12px"><label for="dL">Was nimmst du mit? (freiwillig)</label><input id="dL" autocomplete="off" value="${esc(e.lrn || '')}" placeholder="z. B. Es ist von allein leiser geworden."></div>
  <button class="btn" id="dSave" style="margin-top:12px">Speichern</button>`);
  $('#dAct').onclick = ev => { const b = ev.target.closest('[data-act]'); if (!b) return; st.act = b.dataset.act; $$('#dAct button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#dHow').classList.toggle('hide', st.act === 'los'); };
  $('#dHow').onclick = ev => { const b = ev.target.closest('[data-how]'); if (!b) return; const k = b.dataset.how; st.how.has(k) ? st.how.delete(k) : st.how.add(k); b.setAttribute('aria-pressed', st.how.has(k)); };
  $('#dSave').onclick = () => {
    e.act = st.act || null; e.how = st.act && st.act !== 'los' ? [...st.how] : []; e.lrn = $('#dL').value.trim().slice(0, 200); save(); closeSheet(); renderAll();
    const drop = wave && ue != null ? e.u0 - ue : 0;
    toast(e.act === 'los' && drop >= 2 ? 'Gesunken, ohne Absicherung. Genau so lernt dein Kopf, dass der Kreis vorbeigeht. 💚' : e.act === 'los' ? 'Da sein lassen ist die eigentliche Übung. Stark.' : e.act ? 'Danke für die Ehrlichkeit. Nächstes Mal vielleicht ein paar Minuten später absichern.' : 'Gespeichert.');
  };
}

function breathSheet() {
  openSheet(`<h2>Durchatmen</h2><p class="mute">2 Minuten durch die Nase: 4 Sekunden ein, 6 Sekunden aus. Nicht um Gedanken wegzumachen, sondern um den Körper herunterzufahren.</p><div class="breath" id="br">Bereit</div><button class="btn" id="brGo">Starten</button>`);
  let tm = 0;
  $('#brGo').onclick = () => { const b = $('#br'); let phase = 0, n = 0; const step = () => { if (!$('#br')) return; phase = 1 - phase; b.classList.toggle('in', phase === 1); b.style.transitionDuration = phase ? '4s' : '6s'; b.textContent = phase ? 'Ein' : 'Aus'; clearTimeout(tm); if (++n > 24) { b.textContent = 'Gut gemacht'; return; } tm = setTimeout(step, phase ? 4000 : 6000); }; step(); $('#brGo').classList.add('hide'); };
}

/* Mut-Leiter: Übungen in kleinen Stufen (Exposition). Erwartung vorher, Wirklichkeit nachher. */
function ladAddSheet(s) {
  const P = psy(), st = { ex: s ? s.ex : null };
  openSheet(`<h2>${s ? 'Stufe bearbeiten' : 'Neue Stufe'}</h2><p class="mute">Eine Situation, die du sonst meidest oder nur mit Absicherung schaffst. Klein anfangen.</p>
  <div class="fld"><label for="lT">Was übst du?</label><input id="lT" autocomplete="off" value="${esc(s ? s.t : '')}" placeholder="z. B. Herd nur einmal anschauen, dann gehen"></div>
  <h3 style="margin-top:12px">Wie schwer schätzt du sie ein?</h3>${scaleHTML('ex', st.ex, 'leicht', 'sehr schwer')}
  <button class="btn" id="lSave" style="margin-top:14px">Speichern</button>${s ? '<button class="btn ghost" id="lDel" style="margin-top:8px">Stufe löschen</button>' : ''}`);
  bindScales($('#sheetHost .sheet'), st);
  $('#lSave').onclick = () => { const t = $('#lT').value.trim().slice(0, 120); if (!t || st.ex == null) return toast('Bitte Text und Schwierigkeit angeben.'); if (s) { s.t = t; s.ex = st.ex; } else P.lad.push({ id: 'l' + Date.now(), t, ex: st.ex }); save(); closeSheet(); renderAll(); };
  if (s) $('#lDel').onclick = () => { if (!confirm('Diese Stufe löschen?')) return; P.lad = P.lad.filter(x => x !== s); save(); closeSheet(); renderAll(); };
}
function ladPracticeSheet(s) {
  const P = psy(), st = { p: null, u0: null, pk: null, u1: null, hap: null };
  const page1 = () => {
    openSheet(`<h2>${esc(s.t)}</h2><h3 style="margin-top:6px">Vorher</h3>
    <div class="fld"><label for="pF">Was befürchtest du, was passiert?</label><input id="pF" autocomplete="off" placeholder="kurz, in eigenen Worten"></div>
    <h3 style="margin-top:12px">Wie wahrscheinlich ist das? (0 = sicher nicht, 10 = sicher)</h3>${scaleHTML('p', null, 'sicher nicht', 'sicher')}
    <h3 style="margin-top:12px">Unruhe jetzt</h3>${scaleHTML('u0', null)}
    <button class="btn" id="pGo" style="margin-top:14px">Ich mache es jetzt</button>
    <p class="tiny" style="margin-top:8px">Während der Übung: keine Absicherung. Bleib drin, bis die Unruhe merklich sinkt, oder mindestens ein paar Minuten.</p>`);
    bindScales($('#sheetHost .sheet'), st);
    $('#pGo').onclick = () => { if (st.p == null || st.u0 == null) return toast('Bitte beide Werte antippen.'); st.f = $('#pF').value.trim().slice(0, 160); st.t0 = Date.now(); page2(); };
  };
  const page2 = () => {
    openSheet(`<h2>Nachher</h2><p class="mute">${esc(s.t)}</p>
    <h3 style="margin-top:10px">Wie hoch war die Unruhe am stärksten Punkt?</h3>${scaleHTML('pk', null)}
    <h3 style="margin-top:12px">Und jetzt?</h3>${scaleHTML('u1', null)}
    <h3 style="margin-top:12px">Ist das Befürchtete eingetreten?</h3>
    <div class="seg" id="pHap"><button data-hap="0" aria-pressed="false">Nein</button><button data-hap="1" aria-pressed="false">Teilweise</button><button data-hap="2" aria-pressed="false">Ja</button></div>
    <div class="fld" style="margin-top:10px"><label for="pW">Was ist tatsächlich passiert?</label><input id="pW" autocomplete="off" placeholder="freiwillig"></div>
    <button class="btn" id="pSave" style="margin-top:12px">Speichern</button>`);
    bindScales($('#sheetHost .sheet'), st);
    $('#pHap').onclick = ev => { const b = ev.target.closest('[data-hap]'); if (!b) return; st.hap = +b.dataset.hap; $$('#pHap button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
    $('#pSave').onclick = () => {
      if (st.pk == null || st.u1 == null || st.hap == null) return toast('Bitte die drei Fragen kurz beantworten.');
      P.lx.push({ id: s.id, t: Date.now(), d: today(), f: st.f, p: st.p, u0: st.u0, pk: st.pk, u1: st.u1, hap: st.hap, w: $('#pW').value.trim().slice(0, 160), dur: Math.round((Date.now() - st.t0) / 1000) });
      const n = P.lx.filter(x => x.id === s.id), easy = n.length >= 2 && n.slice(-2).every(x => x.pk <= 3);
      if (easy && !s.done) s.done = today();
      save(); closeSheet(); renderAll();
      toast(easy ? 'Diese Stufe ist geschafft. Zeit für die nächste. 🧗' : st.hap === 0 ? `Befürchtet: ${st.p * 10} %. Eingetreten: nein. Das merkt sich dein Kopf.` : 'Gespeichert. Mutig, dass du es gemacht hast.');
    };
  };
  page1();
}

/* Rendering */
function pyStats(weeks) {
  const P = psy(), from = addD(today(), -7 * weeks + 1), E = P.n.filter(e => e.d >= from), W = E.filter(isWave);
  const withAct = E.filter(e => e.act), los = withAct.filter(e => e.act === 'los').length;
  const drops = W.map(e => e.u0 - uEnd(e)), sunk = drops.filter(x => x >= 2).length;
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const L = P.lx.filter(x => x.d >= from);
  return { E, W, withAct, los, sunk, u0: avg(W.map(e => e.u0)), u1: avg(W.map(uEnd)), dur: avg(W.filter(e => e.dur).map(e => e.dur)), L };
}
/* ---------- Souverän: Rotwerden, Schwitzen, Stocken ----------
   Kontrolle dort zurückholen, wo sie möglich ist: Atem, Blick nach außen, nächster Satz. Erwartung vs. Wirklichkeit sammeln. */
const pick = (arr, seed) => arr[Math.abs(seed) % arr.length];
const dayIdx = () => Math.floor(Date.now() / 864e5);
function anchorSheet() {
  const P = psy(), A = FIT.SOUV.anchor; let i = 0, tm = 0;
  P.ax.push({ t: Date.now(), d: today() }); save();
  const show = () => {
    const s = A[i];
    openSheet(`<div class="anc"><div class="no">Schritt ${i + 1} von ${A.length}</div><div class="ancdots">${A.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <h2>${esc(s.t)}</h2>${s.breath ? '<div class="breath" id="anB">Aus</div>' : ''}<p>${esc(s.s)}</p>
      <button class="btn" id="anN">${i < A.length - 1 ? 'Weiter' : 'Fertig'}</button></div>`);
    clearInterval(tm);
    if (s.breath) { let ph = 0; const b = $('#anB'); const st = () => { if (!$('#anB')) return clearInterval(tm); ph = 1 - ph; b.classList.toggle('in', ph === 1); b.style.transitionDuration = ph ? '4s' : '7s'; b.textContent = ph ? 'Ein' : 'Aus'; }; st(); let n = 0; tm = setInterval(() => { st(); if (++n > 8) clearInterval(tm); }, 5500); }
    $('#anN').onclick = () => { clearInterval(tm); if (i < A.length - 1) { i++; show(); } else { openSheet(`<div class="anc"><h2>Du hast das Steuer</h2><p class="svcore" style="min-height:0">${esc(FIT.SOUV.core)}</p><p class="mute" style="font-size:15px;min-height:0;margin-top:10px">Sätze für genau solche Momente findest du unter Psyche → Souverän.</p><button class="btn" id="anX" style="margin-top:10px">Zurück ins Gespräch</button></div>`); $('#anX').onclick = () => { closeSheet(); renderAll(); }; } };
  };
  show();
}
function bodySheet(id) {
  const P = psy(), x = FIT.SOUV.body.find(b => b.id === id), st = {};
  openSheet(`<h2>${esc(x.t)}</h2><p class="mute">${esc(x.s)}</p>
   <h3 style="margin-top:14px">Wie unangenehm wird es, glaubst du?</h3>${scaleHTML('u', null, 'gar nicht', 'sehr')}
   <h3 style="margin-top:12px">Wie gut wirst du dabei handeln können? (reden, weitermachen)</h3>${scaleHTML('c', null, 'gar nicht', 'völlig')}
   <button class="btn" id="bxGo" style="margin-top:14px">Ich mache es jetzt</button>`);
  bindScales($('#sheetHost .sheet'), st);
  $('#bxGo').onclick = () => {
    if (st.u == null || st.c == null) return toast('Bitte beide Werte kurz antippen.');
    const t0 = Date.now(); let tm = 0;
    openSheet(`<div class="wave"><div class="tiny">${esc(x.t)}</div><div class="big" id="bxT">0:00</div><div class="msg">${esc(x.s)}</div><p class="tiny">Kein Wegmachen, kein Verstecken. Einfach weitermachen.</p><button class="btn" id="bxDone" style="margin-top:14px">Geschafft</button></div>`);
    tm = setInterval(() => { if (!$('#bxT')) return clearInterval(tm); $('#bxT').textContent = mmss((Date.now() - t0) / 1000); }, 1000);
    $('#bxDone').onclick = () => {
      clearInterval(tm); const s2 = {};
      openSheet(`<h2>Und wie war es wirklich?</h2>
       <h3 style="margin-top:10px">Wie unangenehm war es?</h3>${scaleHTML('u2', null, 'gar nicht', 'sehr')}
       <h3 style="margin-top:12px">Wie gut konntest du handeln?</h3>${scaleHTML('c2', null, 'gar nicht', 'völlig')}
       <p class="tiny" style="margin-top:10px">${esc(x.why)}</p><button class="btn" id="bxSave" style="margin-top:12px">Speichern</button>`);
      bindScales($('#sheetHost .sheet'), s2);
      $('#bxSave').onclick = () => {
        if (s2.u2 == null || s2.c2 == null) return toast('Bitte beide Werte kurz antippen.');
        P.kx.push({ id: x.id, t: Date.now(), d: today(), u: st.u, c: st.c, u2: s2.u2, c2: s2.c2, dur: Math.round((Date.now() - t0) / 1000) }); save(); closeSheet(); renderAll();
        toast(s2.c2 > st.c ? `Erwartet: ${st.c}/10 handlungsfähig. Tatsächlich: ${s2.c2}/10. Merk dir das. 💪` : s2.u2 < st.u ? `Unangenehmer erwartet (${st.u}) als erlebt (${s2.u2}).` : 'Gemacht ist gemacht. Jede Wiederholung zählt.');
      };
    };
  };
}
/* ---------- Mut-Challenges ---------- */
function chalLevel() { const P = psy(); let L = 1; for (let l = 1; l < FIT.CHAL.levels.length; l++) { if (P.ch.filter(x => x.l === l && x.done).length >= 3) L = l + 1; else break; } return L; }
function chalOfDay() {
  const P = psy(), d = today(), L = chalLevel(), recent = new Set(P.ch.filter(x => x.d >= addD(d, -6)).map(x => x.id));
  let pool = FIT.CHAL.list.filter(c => c.l === L && !recent.has(c.id));
  if (!pool.length) pool = FIT.CHAL.list.filter(c => c.l <= L && !recent.has(c.id));
  if (!pool.length) pool = FIT.CHAL.list.filter(c => c.l <= L);
  return pool[(dayIdx() + ((P.chOff || {})[d] || 0)) % pool.length];
}
function chalStartSheet(c) {
  const P = psy(), st = {};
  openSheet(`<div class="tiny">Stufe ${c.l} · ${esc(FIT.CHAL.levels[c.l - 1])}</div><h2>${esc(c.t)}</h2><p class="mute">${esc(c.s)}</p>
   <div class="fld" style="margin-top:12px"><label for="chF">Was befürchtest du, was passiert? (freiwillig)</label><input id="chF" autocomplete="off" placeholder="z. B. Ich werde rot und die Person schaut komisch"></div>
   <h3 style="margin-top:10px">Wie wahrscheinlich ist das?</h3>${scaleHTML('p', null, 'sicher nicht', 'sicher')}
   <h3 style="margin-top:12px">Wie nervös wirst du sein?</h3>${scaleHTML('u', null, 'gar nicht', 'sehr')}
   <button class="btn" id="chGo" style="margin-top:14px">Challenge annehmen</button>
   <p class="tiny" style="margin-top:8px">Du musst es nicht jetzt machen. Die Challenge bleibt offen, bis du sie heute oder später einträgst.</p>`);
  bindScales($('#sheetHost .sheet'), st);
  $('#chGo').onclick = () => { if (st.p == null || st.u == null) return toast('Bitte beide Werte kurz antippen.'); P.chp = { id: c.id, l: c.l, t: Date.now(), d: today(), f: $('#chF').value.trim().slice(0, 160), p: st.p, u: st.u }; save(); closeSheet(); renderAll(); toast('Angenommen. Viel Erfolg, du schaffst das. 💪'); };
}
function chalDoneSheet() {
  const P = psy(), pd = P.chp; if (!pd) return; const c = FIT.CHAL.list.find(x => x.id === pd.id) || { t: 'Challenge', s: '' }, st = { hap: null, safe: null };
  openSheet(`<h2>${esc(c.t)}</h2><p class="mute">Und, wie war es wirklich?</p>
   <h3 style="margin-top:10px">Wie nervös warst du am stärksten Punkt?</h3>${scaleHTML('pk', null, 'gar nicht', 'sehr')}
   <h3 style="margin-top:12px">Ist eingetreten, was du befürchtet hast?</h3>
   <div class="seg" id="chHap"><button data-hap="0" aria-pressed="false">Nein</button><button data-hap="1" aria-pressed="false">Teilweise</button><button data-hap="2" aria-pressed="false">Ja</button></div>
   <h3 style="margin-top:12px">Hast du dich hinter etwas versteckt?</h3><p class="tiny">z. B. weggeschaut, vorher geprobt, schnell aufs Handy geschaut</p>
   <div class="seg" id="chSafe"><button data-safe="0" aria-pressed="false">Nein, einfach gemacht</button><button data-safe="1" aria-pressed="false">Ein bisschen</button></div>
   <div class="fld" style="margin-top:10px"><label for="chW">Was ist tatsächlich passiert?</label><input id="chW" autocomplete="off" placeholder="z. B. Sie hat gelächelt und zurückgefragt"></div>
   <button class="btn" id="chSave" style="margin-top:12px">Speichern</button>`);
  const sh = $('#sheetHost .sheet'); bindScales(sh, st);
  const seg = (id, k) => $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; st[k] = +b.dataset[k]; $$(id + ' button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  seg('#chHap', 'hap'); seg('#chSafe', 'safe');
  $('#chSave').onclick = () => {
    if (st.pk == null || st.hap == null) return toast('Bitte Nervosität und „Ist es eingetreten?“ antippen.');
    const lv0 = chalLevel(), w = $('#chW').value.trim().slice(0, 200);
    P.ch.push({ ...pd, done: 1, dt: Date.now(), pk: st.pk, hap: st.hap, safe: st.safe, w });
    if (st.hap === 0 && w) P.bew.push({ id: 'b' + Date.now(), t: Date.now(), d: today(), txt: `${c.t}: ${w}` });
    P.chp = null; save(); closeSheet(); renderAll();
    const lv1 = chalLevel();
    toast(lv1 > lv0 ? `Stufe ${lv1} freigeschaltet: ${FIT.CHAL.levels[lv1 - 1]} 🔓` : st.hap === 0 ? `Befürchtet: ${pd.p}/10. Eingetreten: nein. Genau das lernt dein Kopf gerade. 💚` : st.pk < pd.u ? `Weniger nervös als erwartet (${st.pk} statt ${pd.u}).` : 'Gemacht ist gemacht. Mut zählt, nicht das Gefühl dabei.');
  };
}
function chalAllSheet() {
  const P = psy(), L = chalLevel();
  openSheet(`<h2>Alle Challenges</h2><p class="mute">Eine Stufe öffnet sich, wenn du drei Challenges der Stufe davor gemacht hast. Wiederholen zählt mit.</p>` +
    FIT.CHAL.levels.map((name, i) => { const l = i + 1, open = l <= L, n = P.ch.filter(x => x.l === l && x.done).length;
      return `<h3 style="margin-top:16px">${open ? '' : '🔒 '}Stufe ${l} · ${esc(name)} <span class="tiny">${n}× gemacht</span></h3>` + FIT.CHAL.list.filter(c => c.l === l).map(c => { const k = P.ch.filter(x => x.id === c.id && x.done).length;
        return `<div class="lad" style="${open ? '' : 'opacity:.5'}"><div class="lv">${k ? '✓' : l}</div><div style="flex:1;min-width:0"><b style="font-size:15px">${esc(c.t)}</b><div class="tiny">${esc(c.s)}${k ? ` · ${k}× gemacht` : ''}</div></div>${open ? `<button class="btn sm" data-chstart="${c.id}">Los</button>` : ''}</div>`; }).join(''); }).join(''));
  $('#sheetHost .sheet').addEventListener('click', e => { const b = e.target.closest('[data-chstart]'); if (!b) return; if (P.chp && !confirm('Es ist noch eine Challenge offen. Durch diese ersetzen?')) return; chalStartSheet(FIT.CHAL.list.find(x => x.id === b.dataset.chstart)); });
}
function renderChal() {
  const P = psy(), L = chalLevel(), nL = P.ch.filter(x => x.l === L && x.done).length, pd = P.chp;
  const wk = P.ch.filter(x => x.done && x.d >= monday(today())).length;
  let h = `<div class="row sb"><h2>Mut-Challenges</h2><span class="pill lav">Stufe ${L} · ${esc(FIT.CHAL.levels[L - 1])}</span></div>`;
  if (pd) { const c = FIT.CHAL.list.find(x => x.id === pd.id) || {}; h += `<div class="lad" style="margin-top:12px;border:1.5px solid var(--acc)"><div class="lv">${pd.l}</div><div style="flex:1;min-width:0"><div class="tiny">Angenommen${pd.d !== today() ? ' am ' + dShort(pd.d) : ''}</div><b style="font-size:15px">${esc(c.t || '')}</b></div><button class="btn sm" id="chDone">Erledigt</button></div><div class="row" style="margin-top:6px"><button class="btn ghost sm" id="chDrop">Heute nicht, verwerfen</button></div>`; }
  else { const c = chalOfDay(); h += `<div class="tiny" style="margin-top:10px">Challenge für heute</div><div class="lad" style="margin-top:6px"><div class="lv">${c.l}</div><div style="flex:1;min-width:0"><b style="font-size:15px">${esc(c.t)}</b><div class="tiny">${esc(c.s)}</div></div></div><div class="two" style="margin-top:8px"><button class="btn" data-chstart="${c.id}">Annehmen</button><button class="btn ghost" id="chSwap">Andere</button></div>`; }
  h += `<div class="row sb" style="margin-top:12px"><span class="tiny">${L < FIT.CHAL.levels.length ? `Nächste Stufe: noch ${Math.max(0, 3 - nL)} Challenge${3 - nL === 1 ? '' : 's'}` : 'Alle Stufen offen'} · diese Woche ${wk}</span><button class="btn ghost sm" id="chAll">Alle ansehen</button></div>`;
  $('#svChal').innerHTML = h;
}
function renderSouv() {
  const P = psy(), d = today(), rb = (P.day[d] || {}).rb || {};
  const added = P.lad.some(s => FIT.SOUV.ladder.some(([t]) => t === s.t));
  $('#svHero').innerHTML = `<div class="svcore">${esc(FIT.SOUV.core)}</div>
   <button class="btn" data-anchor style="margin-top:14px">Mir wird warm</button>
   <p class="tiny" style="margin-top:8px">90 Sekunden, vier Schritte. Auch unauffällig im Meeting.</p>
   <div class="boost">${esc(pick(FIT.SOUV.boost, dayIdx()))}</div>
   ${added ? '' : '<button class="btn ghost" id="svJob" style="margin-top:12px">Mut-Leiter für den Jobstart anlegen</button>'}`;
  $('#svEve').innerHTML = `<h2>Rückblick heute</h2><p class="tiny" style="margin-top:4px">Drei kurze Zeilen statt den Tag im Kopf noch einmal durchzuspielen.</p>
   <div class="fld" style="margin-top:10px"><label for="rbOk">Was lief okay?</label><input id="rbOk" autocomplete="off" value="${esc(rb.ok || '')}" placeholder="z. B. Im Call meine Idee erklärt"></div>
   <div class="fld"><label for="rbMut">Wo war ich mutig?</label><input id="rbMut" autocomplete="off" value="${esc(rb.mut || '')}" placeholder="z. B. Trotz Wärme weitergeredet"></div>
   <div class="fld"><label for="rbNb">Was hat wahrscheinlich niemand bemerkt?</label><input id="rbNb" autocomplete="off" value="${esc(rb.nb || '')}" placeholder="z. B. dass ich kurz rot war"></div>
   <button class="btn" id="rbSave" style="margin-top:4px">${rb.done ? 'Aktualisieren' : 'Speichern und Film aus'}</button>
   ${rb.done ? '<p class="tiny" style="margin-top:8px">Film aus. Für heute ist genug analysiert.</p>' : ''}`;
  $('#svProof').innerHTML = `<h2>Beweise</h2><p class="tiny" style="margin-top:4px">Momente, in denen du souverän warst, auch aus dem alten Job. Der Kopf vergisst sie gern, die App nicht.</p>
   <div class="row" style="margin-top:10px;flex-wrap:nowrap"><input class="inp" id="pfNew" autocomplete="off" placeholder="z. B. Vor 40 Leuten das Projekt präsentiert" style="flex:1;min-width:0"><button class="btn sm" id="pfAdd" style="flex:none">+</button></div>
   ${P.bew.slice().reverse().map(b => `<div class="proof"><span>${esc(b.txt)}<br><span class="tiny">${dShort(b.d)}</span></span><button class="x" data-pfdel="${b.id}" aria-label="Beweis löschen">✕</button></div>`).join('') || '<p class="tiny" style="margin-top:8px">Noch keine. Fang mit zwei, drei Momenten aus dem letzten Job an.</p>'}`;
  $('#svBody').innerHTML = `<h2>Körper-Experimente</h2><p class="tiny" style="margin-top:4px">Wärme, Röte und Schweiß absichtlich hervorrufen, zu Hause und in kleiner Dosis. So lernt der Körper: Das ist unangenehm, aber du bleibst am Steuer.</p>
   ${FIT.SOUV.body.map(b => { const n = P.kx.filter(k => k.id === b.id); return `<div class="lad"><div style="flex:1;min-width:0"><b style="font-size:15px">${esc(b.t)}</b><div class="tiny">${n.length ? `${n.length}× gemacht · zuletzt handlungsfähig ${n[n.length - 1].c2}/10` : esc(b.why)}</div></div><button class="btn sm" data-bx="${b.id}">Los</button></div>`; }).join('')}`;
  $('#svLines').innerHTML = `<h2>Sätze für den Moment</h2><p class="tiny" style="margin-top:4px">Etwas laut zu benennen nimmt ihm die Macht. Such dir einen aus, der zu dir passt.</p>${FIT.SOUV.lines.map(l => `<div class="line">${esc(l)}</div>`).join('')}
   <h3 style="margin-top:16px">Gut zu wissen</h3><ul class="facts">${FIT.SOUV.know.map(k => `<li>${esc(k)}</li>`).join('')}</ul>`;
}
/* ---------- Selbstmitgefühl: tägliche kleine Übung, Wochenbrief, Sammlung „Was ich an mir schätze“ ----------
   Gespeichert nur lokal in S.psy.sl = { log: [{d, id, t?}], str: [{d, t}], let: [{d, t}] } */
const slStage = () => { const P = psy(); return Math.min(P.sl.stage || 1, FIT.SELF.path.length + 1); };
const slDaysInStage = () => { const P = psy(); return new Set(P.sl.log.filter(x => x.d >= (P.sl.stAt || '0000') && x.id !== 'brief' && (x.st || 1) === slStage()).map(x => x.d)).size; };
const slPrac = d => { const st = slStage(), pool = st <= FIT.SELF.path.length ? FIT.SELF.path[st - 1].p : FIT.SELF.practices.map(x => x.id); return FIT.SELF.practices.find(x => x.id === pool[dayNum(d) % pool.length]); };
const slScore = c => c.v.reduce((a, v, i) => a + (FIT.SELF.check[i].r ? 10 - v : v), 0) / c.v.length;
const slCheckDue = () => { const P = psy(), l = P.sl.chk[P.sl.chk.length - 1]; return !l || dayNum(today()) - dayNum(l.d) >= 14; };
function slCheckSheet() {
  const P = psy(), st = {};
  openSheet(`<h2>Selbst-Check</h2><p class="mute">Vier kurze Fragen, ehrlich aus dem Bauch. Es gibt kein richtig oder falsch. Alle zwei Wochen, damit du siehst, wie sich etwas verändert.</p>
    ${FIT.SELF.check.map((c, i) => `<h3 style="margin-top:14px;font-size:15px">${esc(c.q)}</h3>${scaleHTML('c' + i, null, c.lo, c.hi)}`).join('')}
    <button class="btn" id="ckSave" style="margin-top:16px">Speichern</button>`);
  bindScales($('#sheetHost .sheet'), st);
  $('#ckSave').onclick = () => { const v = FIT.SELF.check.map((_, i) => st['c' + i]); if (v.some(x => x == null)) return toast('Bitte alle vier Fragen antippen.'); P.sl.chk.push({ d: today(), v }); save(); closeSheet(); renderPsyche(); toast(P.sl.chk.length > 1 ? 'Gespeichert. Schau dir deinen Verlauf an.' : 'Gespeichert. Das ist dein Startpunkt.'); };
}
const slLine = d => FIT.SELF.lines[dayNum(d) % FIT.SELF.lines.length];
function slWeek() { const P = psy(), m = monday(today()); return P.sl.log.filter(x => x.d >= m).length; }
function slPracticeSheet(id) {
  const P = psy(), p = FIT.SELF.practices.find(x => x.id === id); if (!p) return;
  openSheet(`<h2>${p.ico} ${esc(p.t)}</h2><p class="mute">${esc(p.sub)} · etwa ${p.min} Min.</p>
    <ol class="slsteps">${p.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    ${p.timer ? `<div class="sltimer" id="slT">${mmss(p.timer)}</div><button class="btn ghost" id="slTGo">Timer starten</button>` : ''}
    ${p.input ? `<div class="fld" style="margin-top:14px"><label for="slIn">${esc(p.input.l)}</label><textarea class="inp" id="slIn" rows="3" placeholder="${esc(p.input.ph)}"></textarea></div>` : ''}
    <button class="btn" id="slDone" style="margin-top:14px">Fertig</button>
    <p class="tiny" style="margin-top:10px">Es muss sich nicht „richtig“ anfühlen. Die freundliche Absicht ist die Übung. Alles bleibt nur auf diesem Gerät.</p>`);
  if (p.timer) { let left = p.timer, iv = null; $('#slTGo').onclick = () => { if (iv) return; $('#slTGo').textContent = 'Läuft …'; iv = setInterval(() => { if (!$('#slT')) return clearInterval(iv); left--; $('#slT').textContent = mmss(Math.max(0, left)); if (left <= 0) { clearInterval(iv); $('#slTGo').textContent = 'Geschafft'; if (navigator.vibrate) navigator.vibrate(80); } }, 1000); }; }
  $('#slDone').onclick = () => {
    const t = $('#slIn') ? $('#slIn').value.trim().slice(0, 400) : '';
    P.sl.log.push({ d: today(), id: p.id, st: slStage(), ...(t ? { t } : {}) });
    if (t && p.input && p.input.str) P.sl.str.push({ d: today(), t: t.slice(0, 200) });
    save(); closeSheet(); renderAll(); toast('Schön, dass du dir die Zeit genommen hast.');
  };
}
function slLetterSheet(L) {
  const P = psy(), f = FIT.SELF.letter;
  openSheet(L ? `<h2>Brief vom ${dLong(L.d)}</h2><p style="white-space:pre-wrap;line-height:1.55;margin-top:10px">${esc(L.t)}</p><button class="btn ghost" id="letDel" style="margin-top:14px">Brief löschen</button>`
    : `<h2>✉️ ${esc(f.t)}</h2><ol class="slsteps">${f.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="fld" style="margin-top:14px"><label for="letT">Lieber …</label><textarea class="inp" id="letT" rows="9" placeholder="Diese Woche war …"></textarea></div>
    <button class="btn" id="letSave" style="margin-top:12px">Speichern</button><p class="tiny" style="margin-top:8px">Nur auf diesem Gerät gespeichert. Später nochmal zu lesen tut oft gut.</p>`);
  if (L) $('#letDel').onclick = () => { if (!confirm('Diesen Brief löschen?')) return; P.sl.let = P.sl.let.filter(x => x !== L); save(); closeSheet(); renderPsyche(); };
  else $('#letSave').onclick = () => { const t = $('#letT').value.trim().slice(0, 4000); if (!t) return toast('Ein paar Zeilen reichen.'); P.sl.let.push({ d: today(), t }); P.sl.log.push({ d: today(), id: 'brief' }); save(); closeSheet(); renderAll(); toast('Gespeichert. Danke an dich.'); };
}
function slStrSheet() {
  const P = psy();
  openSheet(`<h2>Was ich an mir schätze</h2><p class="mute">Eine Eigenschaft, eine Stärke oder etwas, das du gut gemacht hast. Ruhig konkret.</p>
    <div class="fld"><label for="strT">Ich schätze an mir …</label><input id="strT" autocomplete="off" placeholder="z. B. dass ich dranbleibe, auch wenn es zäh ist"></div>
    <button class="btn" id="strSave" style="margin-top:12px">Hinzufügen</button>`);
  $('#strSave').onclick = () => { const t = $('#strT').value.trim().slice(0, 200); if (!t) return; P.sl.str.push({ d: today(), t }); save(); closeSheet(); renderPsyche(); toast('Notiert.'); };
}
function renderSelbst() {
  const P = psy(), d = today(), p = slPrac(d), doneToday = P.sl.log.some(x => x.d === d && x.id !== 'brief'), wk = slWeek();
  const st = slStage(), N = FIT.SELF.path.length, stg = FIT.SELF.path[st - 1], dIn = slDaysInStage(), ready = st <= N && dIn >= 4;
  const ch = P.sl.chk, sc = ch.map(slScore), first = sc[0], lastS = sc[sc.length - 1];
  $('#slHero').innerHTML = `<p class="tiny" style="margin:0">${st <= N ? `Dein Weg · Stufe ${st} von ${N}` : 'Dein Weg · geschafft'}</p>
    <h2 style="margin:4px 0 2px">${st <= N ? esc(stg.t) : 'Dranbleiben'}</h2>
    <p class="mute" style="margin:0">${st <= N ? esc(stg.goal) : 'Du hast alle acht Stufen durchlaufen. Jetzt geht es ums Beibehalten: jeden Tag eine Übung aus allen, der Wochenbrief, alle zwei Wochen der Check.'}</p>
    <div class="ladder" style="display:flex;gap:5px;margin:12px 0 6px">${FIT.SELF.path.map((x, i) => `<span title="${esc(x.t)}" style="flex:1;height:7px;border-radius:4px;background:${i + 1 < st ? 'var(--acc)' : i + 1 === st ? 'var(--lav)' : 'var(--soft)'}"></span>`).join('')}</div>
    ${st <= N ? `<p class="tiny" style="margin:0">${ready ? 'Stufe geschafft.' : `${dIn} von 4 Übungstagen in dieser Stufe. Kein Zeitdruck.`}</p>
      <div class="banner" style="margin:10px 0 0"><span class="tiny">Aufgabe für den Alltag</span><br>${esc(stg.task)}</div>
      ${ready ? `<button class="btn" id="slNext" style="margin-top:10px">${st < N ? `Weiter zu Stufe ${st + 1}: ${esc(FIT.SELF.path[st].t)}` : 'Weg abschließen'}</button>` : ''}` : `<button class="btn ghost sm" id="slRestart" style="margin-top:10px;width:auto">Weg von vorn beginnen</button>`}
    <div style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px"><div class="row sb"><h3 style="font-size:15px">Freundlichkeit mit mir</h3><span class="pill ${slCheckDue() ? 'hot' : 'lav'}">${ch.length ? nf(lastS, 1) + ' / 10' : 'noch kein Check'}</span></div>
      ${ch.length > 1 ? `<svg class="chart" id="slChart" role="img" aria-label="Verlauf Selbst-Check"></svg><p class="tiny">${lastS - first >= 0.5 ? `Seit dem Start +${nf(lastS - first, 1)}. Das ist echte Veränderung.` : lastS - first <= -0.5 ? 'Gerade etwas weniger als am Anfang. Phasen gehören dazu, gerade bei Stress. Bleib bei den kleinen Übungen.' : 'Noch etwa auf dem Startwert. Veränderung braucht meist ein paar Wochen.'}</p>` : `<p class="tiny" style="margin-top:4px">${ch.length ? 'Der nächste Check zeigt die erste Veränderung.' : 'Ein kurzer Check mit vier Fragen legt deinen Startpunkt fest.'}</p>`}
      ${slCheckDue() ? `<button class="btn ${ch.length ? '' : ''} sm" id="slCheck" style="margin-top:8px;width:auto">${ch.length ? 'Selbst-Check (alle 2 Wochen)' : 'Startpunkt festhalten'}</button>` : `<p class="tiny" style="margin-top:4px">Nächster Check am ${dShort(addD(ch[ch.length - 1].d, 14))}</p>`}</div>
    <div style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px"><p class="tiny" style="margin:0">Satz für heute</p><p class="slline">„${esc(slLine(d))}“</p></div>
    <details class="fold" style="margin-top:6px"><summary><h3 style="font-size:14px;color:var(--mute)">Worum es hier geht</h3></summary><p class="mute" style="margin-top:8px">${esc(FIT.SELF.intro)}</p></details>`;
  if (ch.length > 1) chart($('#slChart'), [{ pts: ch.map((c, i) => [dayNum(c.d), sc[i]]), color: 'var(--lav)', dots: 1 }], { dec: 1, min: 0, max: 10 });
  $('#slToday').innerHTML = `<div class="row sb"><h2>Heute für dich</h2><span class="pill ${doneToday ? 'ok' : 'lav'}">${doneToday ? '✓ gemacht' : 'etwa ' + p.min + ' Min.'}</span></div>
    <button class="slp" data-slp="${p.id}" style="border:0"><i>${p.ico}</i><div><b>${esc(p.t)}</b><span>${esc(p.sub)}</span></div><em>${doneToday ? 'nochmal ›' : 'starten ›'}</em></button>
    <p class="tiny" style="margin-top:4px">${wk ? `Diese Woche ${wk} ${wk === 1 ? 'Moment' : 'Momente'} der Freundlichkeit mit dir.` : 'Jeden Tag eine andere kleine Übung. Ein verpasster Tag ist kein Problem.'}</p>`;
  const fromCo = Object.entries(P.day).filter(([, v]) => v && v.g).map(([k, v]) => ({ d: k, t: v.g, co: 1 }));
  const all = [...P.sl.str.map((x, i) => ({ ...x, i })), ...fromCo].sort((a, b) => a.d < b.d ? 1 : -1);
  const pick = all.length ? all[dayNum(d) % all.length] : null;
  $('#slStr').innerHTML = `<div class="row sb"><h2>Was ich an mir schätze</h2><button class="btn ghost sm" id="strAdd" style="width:auto">+ Neu</button></div>
    ${pick ? `<div class="banner" style="margin:10px 0 4px"><span class="tiny">Erinnerung</span><br><b>${esc(pick.t)}</b></div>` : `<p class="mute" style="margin-top:8px">Hier sammelt sich, was du gut gemacht hast und an dir magst. Auch dein „Etwas Gutes heute“ aus dem Check-out landet hier.</p>`}
    ${all.length ? `<details class="fold" style="margin-top:8px"><summary><h3 style="font-size:15px">Alle anzeigen</h3><span class="tiny">${all.length}</span></summary><ul class="strl" style="list-style:none;padding:0;margin:6px 0 0">${all.map(x => `<li><span>${esc(x.t)}<br><span class="tiny">${dShort(x.d)}${x.co ? ' · Check-out' : ''}</span></span>${x.co ? '' : `<button class="x" data-strdel="${x.i}" aria-label="Löschen">×</button>`}</li>`).join('')}</ul></details>` : ''}`;
  const sun = wd(d) === 6, thisWk = P.sl.let.some(x => x.d >= monday(d));
  $('#slLetter').innerHTML = `<div class="row sb"><h2>✉️ ${esc(FIT.SELF.letter.t)}</h2><span class="pill ${thisWk ? 'ok' : sun ? 'hot' : 'lav'}">${thisWk ? '✓ diese Woche' : sun ? 'heute' : 'Sonntag'}</span></div>
    <p class="mute" style="margin-top:6px">Ein paar Zeilen an dich, aus der Sicht eines Freundes, der dich mag. Was war schwer, was hast du geschafft, was wünschst du dir?</p>
    <button class="btn ${thisWk ? 'ghost' : ''}" id="letNew" style="margin-top:10px">${thisWk ? 'Noch einen schreiben' : 'Brief schreiben'}</button>
    ${P.sl.let.length ? `<details class="fold" style="margin-top:10px"><summary><h3 style="font-size:15px">Frühere Briefe</h3><span class="tiny">${P.sl.let.length}</span></summary><ul class="list">${P.sl.let.map((x, i) => [x, i]).reverse().map(([x, i]) => `<li><button class="pllink" data-letshow="${i}" style="text-align:left">${dLong(x.d)}</button><span class="tiny grow" style="text-align:right">${esc(x.t.slice(0, 40))}${x.t.length > 40 ? '…' : ''}</span></li>`).join('')}</ul></details>` : ''}`;
  $('#slAll').innerHTML = `<h2>Alle Übungen</h2><p class="tiny" style="margin-top:4px">Für Momente, in denen du hart zu dir bist, oder einfach zwischendurch.</p>
    ${FIT.SELF.practices.map(x => { const n = P.sl.log.filter(y => y.id === x.id).length; return `<button class="slp" data-slp="${x.id}"><i>${x.ico}</i><div><b>${esc(x.t)}</b><span>${esc(x.sub)} · ${x.min} Min.</span></div><em>${n ? n + '×' : ''}</em></button>`; }).join('')}`;
}
/* ---------- Tägliche Runde (5–10 Min.): führt durch alle Baustellen ----------
   Ankommen → Kopf → Selbst → Mut → Abschluss. Morgens mit Vorsatz, abends mit Rückblick. Alles lokal. */
function rundeSteps() { return [['ankommen', 'Ankommen', '🌤️'], ['kopf', 'Kopf', '🌀'], ['selbst', 'Selbst', '🤲'], ['mut', 'Mut', '🎯'], ['ende', 'Abschluss', '✨']]; }
function rundeSheet(start) {
  const P = psy(), d = today(), td = () => (P.day[d] = P.day[d] || {}), steps = rundeSteps(), eve = new Date().getHours() >= 17;
  let i = start || 0; const st = {};
  const head = () => `<div class="rhead">${steps.map(([, l], j) => `<span class="${j < i ? 'ok' : j === i ? 'cur' : ''}">${l}</span>`).join('')}</div><p class="tiny" style="margin:8px 0 0">Schritt ${i + 1} von ${steps.length} · ${eve ? 'Abendrunde' : 'Tagesrunde'}</p>`;
  const nav = (lbl = 'Weiter', skip = true) => `<button class="btn" id="rNext" style="margin-top:16px">${lbl}</button>${skip ? '<button class="btn ghost" id="rSkip" style="margin-top:8px">Überspringen</button>' : ''}`;
  const go = () => { i++; td().rs = i; save(); if (i >= steps.length) return finish(); draw(); };
  const finish = () => { const x = td(); x.run = (x.run || 0) + 1; x.rs = 0; save(); closeSheet(); renderAll(); toast('Runde geschafft. Gut, dass du dir die Zeit genommen hast.'); };
  const draw = () => {
    const k = steps[i][0], x = td();
    if (k === 'ankommen') {
      const mk = eve ? 'co' : 'ci', cur = x[mk];
      openSheet(`${head()}<h2 style="margin-top:6px">Ankommen</h2><p class="mute">${eve ? 'Wie war der Tag insgesamt?' : 'Wie geht es dir gerade?'} Ehrlich, ohne Bewertung.</p>
        <div class="cimood" id="rMood">${MOODS.map((m, j) => `<button data-rm="${j + 1}" aria-pressed="${cur && cur.m === j + 1}">${m}</button>`).join('')}</div>
        <div class="breath sm" id="rBr" style="margin-top:16px">3 Atemzüge</div><button class="btn ghost sm" id="rBrGo" style="width:auto;margin:8px auto 0;display:block">Mit mir atmen (30 Sek.)</button>${nav('Weiter', false)}`);
      $('#rMood').onclick = e => { const b = e.target.closest('[data-rm]'); if (!b) return; x[mk] = { m: +b.dataset.rm, t: Date.now() }; if (mk === 'co' && !x.m) x.m = +b.dataset.rm; save(); $$('#rMood button').forEach(y => y.setAttribute('aria-pressed', y === b)); };
      $('#rBrGo').onclick = () => { let n = 0; const b = $('#rBr'); const step = () => { if (!$('#rBr')) return; const inP = n % 2 === 0; b.classList.toggle('in', inP); b.style.transitionDuration = inP ? '4s' : '6s'; b.textContent = inP ? 'Einatmen' : 'Ausatmen'; n++; if (n < 6) setTimeout(step, inP ? 4000 : 6000); else setTimeout(() => { if ($('#rBr')) { b.classList.remove('in'); b.textContent = 'Gut so'; } }, 6000); }; step(); };
      $('#rNext').onclick = () => { if (!x[mk]) return toast('Tipp kurz an, wie es dir geht.'); go(); };
    } else if (k === 'kopf') {
      openSheet(`${head()}<h2 style="margin-top:6px">Kopf</h2><p class="mute">Läuft gerade ein Gedankenkreis oder eine Sorge, die sich festhakt?</p>
        <div class="two" style="margin-top:12px"><button class="btn ghost" id="rCalm">Nein, gerade ruhig</button><button class="btn ghost" id="rYes">Ja, da ist was</button></div><div id="rK"></div>`);
      $('#rCalm').onclick = () => go();
      $('#rYes').onclick = () => {
        $('#rK').innerHTML = `<h3 style="margin-top:14px">Worum geht es grob?</h3><div class="seg" id="rTh" style="flex-wrap:wrap">${P.th.map(t => `<button data-rth="${esc(t)}">${esc(t)}</button>`).join('')}</div>
          <h3 style="margin-top:12px">Wie stark ist die Unruhe?</h3>${scaleHTML('ru', null)}
          <div class="banner" style="margin-top:12px">Sag dir innerlich: <b>„Ich habe gerade den Gedanken, dass …“</b> Du musst ihn nicht lösen, prüfen oder wegmachen. Lass ihn da sein, wie ein Radio im Hintergrund, und geh weiter.</div>
          <button class="btn" id="rLos" style="margin-top:12px">Da sein lassen und weiter</button><button class="btn ghost" id="rWave" style="margin-top:8px">Lieber jetzt die Welle reiten (länger)</button>`;
        const sh = $('#sheetHost .sheet'); bindScales(sh, st);
        $('#rTh').onclick = e => { const b = e.target.closest('[data-rth]'); if (!b) return; st.th = b.dataset.rth; $$('#rTh button').forEach(y => y.setAttribute('aria-pressed', y === b)); };
        $('#rLos').onclick = () => { if (st.ru == null) return toast('Bitte kurz die Unruhe einschätzen.'); P.n.push({ id: 'k' + Date.now(), t: Date.now(), d, th: st.th || 'Sonstiges', txt: '', u0: st.ru, dr: null, cv: [], act: 'los', src: 'runde' }); save(); go(); };
        $('#rWave').onclick = () => { td().rs = i + 1; save(); closeSheet(); kreisSheet(); toast('Danach kannst du die Runde auf „Heute“ fortsetzen.'); };
      };
    } else if (k === 'selbst') {
      const p = slPrac(d);
      openSheet(`${head()}<h2 style="margin-top:6px">${p.ico} ${esc(p.t)}</h2><p class="mute">Selbstmitgefühl · Stufe ${Math.min(slStage(), FIT.SELF.path.length)} · etwa ${p.min} Min.</p>
        <ol class="slsteps">${p.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        ${p.input ? `<div class="fld" style="margin-top:14px"><label for="rIn">${esc(p.input.l)}</label><textarea class="inp" id="rIn" rows="2" placeholder="${esc(p.input.ph)}"></textarea></div>` : ''}${nav('Gemacht, weiter')}`);
      $('#rNext').onclick = () => { const t = $('#rIn') ? $('#rIn').value.trim().slice(0, 400) : ''; P.sl.log.push({ d, id: p.id, st: slStage(), ...(t ? { t } : {}) }); if (t && p.input.str) P.sl.str.push({ d, t: t.slice(0, 200) }); save(); go(); };
    } else if (k === 'mut') {
      if (eve) {
        const rb = x.rb || {};
        openSheet(`${head()}<h2 style="margin-top:6px">Rückblick</h2><p class="mute">Drei kurze Zeilen statt den Tag im Kopf nochmal durchzuspielen.${x.plan ? ` Vorgenommen hattest du: <b>${esc(x.plan.t)}</b>.` : ''}</p>
          <div class="fld" style="margin-top:10px"><label for="rOk">Was lief okay?</label><input id="rOk" autocomplete="off" value="${esc(rb.ok || '')}" placeholder="klein reicht"></div>
          <div class="fld"><label for="rMut">Wo war ich mutig?</label><input id="rMut" autocomplete="off" value="${esc(rb.mut || '')}" placeholder="z. B. trotz Wärme weitergeredet"></div>
          <div class="fld"><label for="rNb">Was hat wahrscheinlich niemand bemerkt?</label><input id="rNb" autocomplete="off" value="${esc(rb.nb || '')}" placeholder="z. B. dass ich kurz rot war"></div>${nav('Speichern und Film aus')}`);
        $('#rNext').onclick = () => { const r = (x.rb = x.rb || {}); r.ok = $('#rOk').value.trim().slice(0, 160); r.mut = $('#rMut').value.trim().slice(0, 160); r.nb = $('#rNb').value.trim().slice(0, 160); r.done = 1; if (r.mut && !P.bew.some(b => b.txt === r.mut)) P.bew.push({ id: 'b' + Date.now(), d, txt: r.mut }); save(); go(); };
      } else {
        const next = P.lad.filter(s => !s.done).sort((a, b) => a.ex - b.ex)[0], ch = P.chp ? null : chalOfDay(), opts = [];
        if (P.chp) opts.push({ k: 'chp', t: P.chp.t || 'Laufende Challenge abschließen', sub: 'Mut-Challenge läuft' });
        if (ch) opts.push({ k: 'ch', id: ch.id, t: ch.t, sub: 'Challenge des Tages · Stufe ' + ch.l });
        if (next) opts.push({ k: 'lad', id: next.id, t: next.t, sub: `Mut-Leiter · Schwierigkeit ${next.ex}/10` });
        openSheet(`${head()}<h2 style="margin-top:6px">Mut</h2><p class="mute">Was nimmst du dir heute vor? Eine kleine Sache reicht. Mut wächst durch Machen, nicht durch Nachdenken.</p>
          <div class="altl" id="rOpts">${opts.map((o, j) => `<button class="altr" data-ro="${j}" aria-pressed="${x.plan && x.plan.t === o.t}"><div><b>${esc(o.t)}</b><span>${esc(o.sub)}</span></div><i>✓</i></button>`).join('') || '<p class="mute">Lege im Bereich „Mut“ eine Stufe an, dann schlägt die Runde sie dir hier vor.</p>'}</div>${nav('Weiter')}`);
        $('#rOpts').onclick = e => { const b = e.target.closest('[data-ro]'); if (!b) return; x.plan = opts[+b.dataset.ro]; save(); $$('#rOpts .altr').forEach(y => y.setAttribute('aria-pressed', y === b)); };
        $('#rNext').onclick = () => go();
      }
      if ($('#rSkip')) $('#rSkip').onclick = () => go();
      return;
    } else {
      const stg = FIT.SELF.path[Math.min(slStage(), FIT.SELF.path.length) - 1], fk = S.set.fokus && eve && S.fokus[d] == null;
      openSheet(`${head()}<h2 style="margin-top:6px">Abschluss</h2><p class="slline">„${esc(slLine(d))}“</p>
        ${!eve && slStage() <= FIT.SELF.path.length ? `<div class="banner" style="margin-top:10px"><span class="tiny">Für den Alltag heute</span><br>${esc(stg.task)}</div>` : ''}
        ${x.plan && !eve ? `<p class="mute" style="margin-top:10px">Vorgenommen: <b>${esc(x.plan.t)}</b>. Auf „Heute“ findest du es wieder.</p>` : ''}
        ${fk ? `<h3 style="margin-top:14px">🌿 Fokus heute gehalten?</h3><div class="two" style="margin-top:8px"><button class="btn ghost" data-fkt="1" id="rFk1">Ja</button><button class="btn ghost" data-fkt="0">Heute nicht</button></div>` : ''}
        ${eve && kvtWindow() ? `<div class="banner" style="margin-top:12px"><span class="tiny">Schlafprogramm</span><br>Ins Bett ab <b>${kvtWindow().bed}</b>, wenn du müde bist. Aufstehen um ${esc(S.set.wake)}.</div>` : ''}
        ${eve && !(S.sleep[d] || {}).eb ? '<button class="btn ghost" data-evebridge style="margin-top:12px">🌆 Danach: Abend-Brücke für die Nacht (5 Min.)</button>' : ''}
        ${eve ? '<p class="mute" style="margin-top:12px">Für heute ist genug analysiert. Was jetzt noch kommt, darf einfach Abend sein.</p>' : ''}${nav('Runde abschließen', false)}`);
      $('#rNext').onclick = () => go();
    }
    if ($('#rSkip')) $('#rSkip').onclick = () => go();
  };
  draw();
}
/* Deine Programme: Selbstmitgefühl, Mut, Schlaf (+ Fokus) auf einen Blick, jeweils mit dem nächsten Schritt */
function renderProg() {
  const P = psy(), d = today(), td = P.day[d] || {}, rows = [];
  const bar = (n, cur) => `<div class="pbar">${Array.from({ length: n }, (_, i) => `<s class="${i + 1 < cur ? 'ok' : i + 1 === cur ? 'cur' : ''}"></s>`).join('')}</div>`;
  // Selbstmitgefühl
  { const st = slStage(), N = FIT.SELF.path.length, sp = slPrac(d), dn = P.sl.log.some(x => x.d === d && x.id !== 'brief');
    rows.push(`<div class="prow"><i>🤲</i><button class="pm" data-pt="selbst"><span>Selbstmitgefühl · ${st <= N ? `Stufe ${st} von ${N}` : 'Weg geschafft'}</span><b>${esc(st <= N ? FIT.SELF.path[st - 1].t : 'Dranbleiben')}</b>${bar(N, st)}<small>${st <= N ? `${slDaysInStage()} von 4 Übungstagen` : 'Eine Übung am Tag hält es lebendig'}${slCheckDue() ? ' · Selbst-Check fällig' : ''}</small></button>${dn ? '<span class="pill ok">✓</span>' : `<button class="btn sm" data-slp="${sp.id}">Üben</button>`}</div>`); }
  // Mut
  { const done = P.ch.length, lvl = chalLevel(), lvN = FIT.CHAL.levels ? FIT.CHAL.levels.length : 5, pl = td.plan, lad = P.lad.filter(s => s.done).length;
    const btn = pl ? (pl.k === 'lad' && P.lad.find(x => x.id === pl.id) ? `<button class="btn sm" data-lpr="${pl.id}">Üben</button>` : pl.k === 'ch' ? `<button class="btn sm" data-chstart="${pl.id}">Starten</button>` : pl.k === 'chp' ? '<button class="btn sm" data-gochdone>Abschließen</button>' : '') : P.chp ? '<button class="btn sm" data-gochdone>Abschließen</button>' : '<button class="btn sm ghost" data-pt="souv">Ansehen</button>';
    rows.push(`<div class="prow"><i>🎯</i><button class="pm" data-pt="souv"><span>Mut · Stufe ${lvl} von ${lvN}</span><b>${esc(pl ? pl.t : P.chp ? (P.chp.t || 'Challenge läuft') : 'Noch kein Vorsatz für heute')}</b>${bar(lvN, lvl)}<small>${done} Challenges${P.lad.length ? ` · Leiter ${lad}/${P.lad.length}` : ''}${pl ? ' · heute vorgenommen' : ''}</small></button>${btn}</div>`); }
  // Schlaf
  if (kvtOn()) { const wk = kvtWeek(), N = FIT.KVT.weeks.length, win = kvtWindow(), dd = !!((S.sleep[d] || {}).dy), unread = wk <= N && !(S.kvt.read || {})[wk];
    const ebNow = new Date().getHours() >= 19 && !(S.sleep[d] || {}).eb;
    rows.push(`<div class="prow"><i>🌙</i><button class="pm" data-pt="schlaf"><span>Schlaf · ${wk <= N ? `Woche ${wk} von ${N}` : 'Programm geschafft'}</span><b>${win ? `Fenster ${win.bed}–${win.up}` : `Aufstehen um ${esc(S.set.wake)}`}</b>${bar(N, wk)}<small>${ebNow ? 'Abend-Brücke für heute Nacht' : unread ? 'Neue Lektion wartet' : dd ? 'Tagebuch ✓ heute' : 'Tagebuch für letzte Nacht offen'}</small></button>${ebNow ? '<button class="btn sm" data-evebridge>Brücke</button>' : unread ? '<button class="btn sm" data-kvtgo="lesson">Lesen</button>' : dd ? '<span class="pill ok">✓</span>' : '<button class="btn sm" data-kvtdiary>Tagebuch</button>'}</div>`); }
  else rows.push(`<div class="prow"><i>🌙</i><button class="pm" data-pt="schlaf"><span>Schlafprogramm · 6 Wochen</span><b>Noch nicht gestartet</b><small>Weniger Angst vor der Nacht, Schritt für Schritt</small></button><button class="btn sm ghost" data-kvtgo="start">Starten</button></div>`);
  // Fokus (neutral)
  if (S.set.fokus !== false) { const st = fokusStats(d), v = S.fokus[d];
    rows.push(`<div class="prow"><i>🌿</i><button class="pm" data-pt="muster"><span>Fokus</span><b>${st.cur} ${st.cur === 1 ? 'Tag' : 'Tage'}</b><small>${st.month} diesen Monat${st.best > st.cur ? ` · Bestwert ${st.best}` : ''}</small></button><div class="fk2"><button class="btn sm ${v === 1 ? '' : 'ghost'}" data-fkt="1" aria-label="Heute geschafft">${v === 1 ? '✓' : 'Heute ✓'}</button><button class="btn sm ghost" data-moment aria-label="Schwieriger Moment">🌊</button></div></div>`); }
  $('#pyProg').innerHTML = `<h2>Deine Programme</h2>${rows.join('')}`;
}
function renderPsyche() {
  const P = psy();
  $$('#psySeg [data-pt]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pt === pyTab));
  $$('#v-psyche [data-pp]').forEach(x => x.classList.toggle('hide', x.dataset.pp !== pyTab));
  const d = today(), td = P.day[d] || {}, nToday = P.n.filter(e => e.d === d);
  // Heute
  const next = P.lad.filter(s => !s.done).sort((a, b) => a.ex - b.ex)[0];
  // Tägliche Runde
  { const steps = rundeSteps(), runs = td.run || 0, rs = td.rs || 0, eve = new Date().getHours() >= 17;
    const doneK = { ankommen: !!(eve ? td.co : td.ci), kopf: nToday.length > 0 || rs > 1 || runs > 0, selbst: P.sl.log.some(x => x.d === d && x.id !== 'brief'), mut: !!(eve ? (td.rb && td.rb.done) : td.plan), ende: runs > 0 };
    const pl = td.plan, plBtn = !pl ? '' : pl.k === 'lad' && P.lad.find(x => x.id === pl.id) ? `<button class="btn sm" data-lpr="${pl.id}">Üben</button>` : pl.k === 'ch' ? `<button class="btn sm" data-chstart="${pl.id}">Starten</button>` : pl.k === 'chp' ? `<button class="btn sm" data-gochdone>Abschließen</button>` : '';
    $('#pyToday').innerHTML = `<div class="row sb"><h2>Deine tägliche Runde</h2><span class="pill ${runs ? 'ok' : 'lav'}">${runs ? '✓ heute' : '5–10 Min.'}</span></div>
      <p class="mute" style="margin-top:4px">${eve ? 'Abends: Ankommen, Kopf, Selbstmitgefühl, Rückblick, Abschluss.' : 'Ankommen, Kopf, Selbstmitgefühl, Mut-Vorsatz, Abschluss. Einmal am Tag reicht.'}</p>
      <div class="rhead big">${steps.map(([k, l, ico]) => `<span class="${doneK[k] ? 'ok' : ''}"><i>${doneK[k] ? '✓' : ico}</i>${l}</span>`).join('')}</div>
      <button class="btn" data-runde="${rs > 0 && rs < steps.length && !runs ? rs : 0}" style="margin-top:12px">${runs ? 'Noch eine Runde' : rs > 0 && rs < steps.length ? 'Runde fortsetzen' : eve ? 'Abendrunde starten' : 'Runde starten'}</button>
      `; }
  safe(renderFokus, '#fokusCard');
  safe(renderSelbst, '#slToday');
  safe(renderProg, '#pyProg');
  // Werkzeuge
  $('#pyTools').innerHTML = `<p class="tiny" style="margin:10px 0 0">Für den Moment und zum Üben an guten Tagen.</p>` + FIT.PSY.tools.map(t => `<details class="rec" style="margin-top:8px"><summary><div><b>${esc(t.t)}</b><div class="tiny">${esc(t.s)}</div></div></summary><div class="body"><ul style="margin:0;padding-left:18px">${t.b.map(x => `<li style="margin:4px 0;font-size:15px">${esc(x)}</li>`).join('')}</ul>${t.id === 'delay' ? '<button class="btn sm" id="pyDelay" style="margin-top:10px">Welle starten</button>' : ''}</div></details>`).join('');
  // Muster
  const s = pyStats(pyRange), weeks = pyRange <= 4 ? 8 : 12;
  let html = `<div class="row sb"><h2>Muster</h2><div class="seg" id="pyRng" style="margin:0"><button data-rng="4" aria-pressed="${pyRange === 4}">4 Wo.</button><button data-rng="12" aria-pressed="${pyRange === 12}">12 Wo.</button></div></div>`;
  if (P.n.length < 3 && !P.kx.length && !P.ch.length) html += `<p class="mute" style="margin-top:10px">Ab drei Notizen zeigt dir die App hier, was sich verändert: wie oft du Kreise da sein lässt und wie die Unruhe von allein sinkt.</p>`;
  else {
    const pct = s.withAct.length ? Math.round(s.los / s.withAct.length * 100) : null;
    const half = Math.floor(pyRange * 7 / 2), mid = addD(today(), -half), A = s.withAct.filter(e => e.d < mid), B = s.withAct.filter(e => e.d >= mid);
    const pA = A.length >= 2 ? Math.round(A.filter(e => e.act === 'los').length / A.length * 100) : null, pB = B.length >= 2 ? Math.round(B.filter(e => e.act === 'los').length / B.length * 100) : null;
    const lessons = [];
    if (s.W.length) lessons.push(`In ${s.sunk} von ${s.W.length} Wellen ist die Unruhe um mindestens 2 Punkte gesunken, im Schnitt von ${nf(s.u0, 1)} auf ${nf(s.u1, 1)}${s.dur ? ` in ${Math.round(s.dur / 60)} Minuten` : ''}.`);
    if (pA != null && pB != null && pB !== pA) lessons.push(pB > pA ? `Du lässt Kreise häufiger da sein als zu Beginn des Zeitraums (${pA} % → ${pB} %).` : `Zuletzt hast du öfter abgesichert (${pA} % → ${pB} % da sein lassen). Das ist normal, Fortschritt verläuft in Wellen.`);
    const Lh = s.L.filter(x => x.hap === 0).length;
    const K = P.kx.filter(k => k.d >= addD(today(), -7 * pyRange + 1));
    if (K.length) { const av = f => K.reduce((a, k) => a + k[f], 0) / K.length; lessons.push(`Körper-Experimente: ${K.length}× gemacht. Erwartet hattest du ${nf(av('c'), 1)}/10 Handlungsfähigkeit, erlebt hast du ${nf(av('c2'), 1)}/10.`); }
    const C = P.ch.filter(x => x.done && x.d >= addD(today(), -7 * pyRange + 1));
    if (C.length) { const av = f => C.reduce((a, x) => a + x[f], 0) / C.length; lessons.push(`Mut-Challenges: ${C.length}× gemacht. Befürchtung eingetreten: ${C.filter(x => x.hap === 2).length}×. Erwartete Nervosität ${nf(av('u'), 1)}, erlebt ${nf(av('pk'), 1)}.`); }
    if (s.L.length) lessons.push(`Mut-Leiter: ${s.L.length}× geübt. ${Lh} von ${s.L.length} Befürchtungen sind nicht eingetreten.`);
    html += lessons.length ? `<div class="learn">${lessons.map(esc).join('<br><br>')}</div>` : '';
    html += `<div class="kpis"><div class="kpi"><b>${s.E.length}</b><span>Kreise notiert</span></div><div class="kpi"><b>${pct == null ? '–' : pct + ' %'}</b><span>da sein lassen</span></div><div class="kpi"><b>${s.W.length}</b><span>Wellen geritten</span></div><div class="kpi"><b>${s.W.length ? nf(s.u0 - s.u1, 1) : '–'}</b><span>Punkte gesunken (Schnitt)</span></div></div>`;
    // Wochen-Balken
    const wk0 = wkOf(today()), cols = Array.from({ length: weeks }, (_, i) => addD(wk0, -7 * (weeks - 1 - i)));
    const per = cols.map(w => P.n.filter(e => e.d >= w && e.d < addD(w, 7))), mx = Math.max(1, ...per.map(a => a.length));
    html += `<h3 style="margin-top:16px">Wochen</h3><div class="wkchart" style="grid-template-columns:repeat(${weeks},minmax(0,1fr))">${per.map(a => `<div style="height:${Math.max(4, a.length / mx * 100)}%" title="${a.length}">${['los', 'teil', 'abs', null].map(k => { const n = a.filter(e => (e.act || null) === k).length; return n ? `<i style="height:${n / a.length * 100}%;background:${k ? ACT[k][1] : 'var(--line)'}"></i>` : ''; }).join('')}</div>`).join('')}</div>
      <div class="wkx" style="grid-template-columns:repeat(${weeks},minmax(0,1fr))">${cols.map((w, i) => `<span>${i === weeks - 1 ? 'jetzt' : dShort(w).split('.').slice(0, 2).join('.')}</span>`).join('')}</div>
      <div class="lg"><span><i style="background:var(--acc)"></i>da sein lassen</span><span><i style="background:var(--lav)"></i>ein bisschen</span><span><i style="background:var(--hot)"></i>abgesichert</span><span><i style="background:var(--line)"></i>offen</span></div>`;
    const top = (arr, f) => { const m = {}; arr.forEach(x => (f(x) || []).forEach(k => m[k] = (m[k] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4); };
    const bars = (t, L, lab = k => k) => { if (!L.length) return ''; const m = L[0][1]; return `<h3 style="margin-top:16px">${t}</h3>` + L.map(([k, n]) => `<div class="hbar"><span>${esc(lab(k))}</span><i style="width:${n / m * 100}%"></i><b>${n}</b></div>`).join(''); };
    const tod = e => { const h = new Date(e.t).getHours(); return [h < 5 ? 'Nachts' : h < 11 ? 'Morgens' : h < 17 ? 'Tagsüber' : h < 22 ? 'Abends' : 'Nachts']; };
    html += bars('Themen', top(s.E, e => [e.th]));
    html += bars('Tageszeit', top(s.E, tod));
    html += bars('Häufigste Absicherung', top(s.E, e => e.how), k => (FIT.PSY.safety.find(x => x[0] === k) || [0, k])[1]);
    const moods = Object.entries(P.day).filter(([k, v]) => k >= addD(today(), -7 * pyRange + 1) && v.m).map(([, v]) => v.m);
    if (moods.length >= 3) html += `<p class="tiny" style="margin-top:12px">Stimmung im Schnitt: ${nf(moods.reduce((a, b) => a + b, 0) / moods.length, 1)} von 5 (${moods.length} Tage).</p>`;
    html += `<p class="tiny" style="margin-top:12px">Wie oft Kreise kommen, kannst du nicht direkt steuern. Wie du darauf reagierst, schon. Darauf kommt es an.</p>`;
  }
  { const days = Array.from({ length: 14 }, (_, i) => addD(d, i - 13)), ci = days.map(x => (P.day[x] || {}).ci), co = days.map(x => (P.day[x] || {}).co);
    const av = a => a.length ? a.reduce((p, q) => p + q, 0) / a.length : null, ciM = ci.filter(Boolean).map(x => x.m), coM = co.filter(Boolean).map(x => x.m);
    const a1 = av(ciM), a2 = av(coM);
    html += `<h3 style="margin-top:18px">Check-ins der letzten 14 Tage</h3>
      <div class="cigrid"><span></span>${days.map(x => `<span style="text-align:center">${WD[wd(x)].slice(0, 1)}</span>`).join('')}
      <span>Morgens</span>${ci.map(x => `<i class="${x ? 'm' + x.m : ''}" title="${x ? MOODS[x.m - 1] : 'kein Check-in'}"></i>`).join('')}
      <span>Abends</span>${co.map(x => `<i class="${x ? 'm' + x.m : ''}" title="${x ? MOODS[x.m - 1] : 'kein Check-out'}"></i>`).join('')}</div>
      <p class="tiny" style="margin-top:8px">${a1 != null || a2 != null ? `Im Schnitt morgens ${a1 != null ? nf(a1, 1) : '–'}, abends ${a2 != null ? nf(a2, 1) : '–'} von 5. ${ciM.length >= 3 && coM.length >= 3 && a2 > a1 ? 'Abends geht es dir meist besser als morgens: Der Tag trägt dich.' : 'Schwankungen sind normal und kein Urteil über dich.'}` : 'Check-in und Check-out erscheinen morgens und abends auf der Startseite.'}</p>`; }
  $('#pyStats').innerHTML = html;
  // Verlauf
  const last = P.n.slice(-30).reverse();
  $('#pyLog').innerHTML = `<div class="row sb"><h2>Verlauf</h2>${P.n.length ? '<button class="btn ghost sm" id="pyExport">Zusammenfassung kopieren</button>' : ''}</div>
   <p class="tiny" style="margin-top:6px">Tipp: Alte Einträge nicht immer wieder durchlesen. Das kann selbst zur Absicherung werden. Die Muster oben reichen.</p>
   ${last.length ? last.map(e => `<div class="pyent"><div class="row sb" style="flex-wrap:nowrap"><div style="min-width:0"><b style="font-size:15px">${esc(e.th)}</b> <span class="tiny">${dShort(e.d)} · ${pad2(new Date(e.t).getHours())}:${pad2(new Date(e.t).getMinutes())}</span><div class="tiny">Unruhe ${e.u0}${uEnd(e) != null ? ' → ' + uEnd(e) : ''}${e.act ? ' · ' + ACT[e.act][0] : ''}</div></div><button class="x" data-pydel="${e.id}" aria-label="Eintrag löschen">✕</button></div>${e.txt || e.lrn ? `<details><summary class="tiny" style="cursor:pointer;padding:4px 0">Text anzeigen</summary><p style="font-size:14px;margin:4px 0">${e.txt ? esc(e.txt) : ''}${e.lrn ? `<br><span class="tiny">Mitgenommen: ${esc(e.lrn)}</span>` : ''}</p></details>` : ''}</div>`).join('') : '<p class="mute" style="margin-top:8px">Noch keine Einträge.</p>'}
   ${P.n.length || P.lx.length ? '<button class="btn ghost sm" id="pyWipe" style="margin-top:12px">Alle Psyche-Einträge löschen</button>' : ''}
   <p class="tiny" style="margin-top:10px">🔒 Gespeichert nur auf diesem iPhone. Nichts wird hochgeladen. Achtung: Die Sicherung im Profil enthält diese Einträge auch.</p>`;
  // Mut-Leiter
  const lad = P.lad.slice().sort((a, b) => a.ex - b.ex);
  $('#pyLad').innerHTML = `<div class="row sb"><h2>Mut-Leiter</h2><button class="btn sm" id="pyLadAdd">+ Stufe</button></div>
   <p class="mute" style="margin-top:6px">Schritt für Schritt das tun, was der Kreis verbietet, ohne Absicherung. Von leicht nach schwer. Eine Stufe gilt als geschafft, wenn die Unruhe zweimal hintereinander höchstens 3 war.</p>
   ${lad.length ? lad.map(s2 => { const x = P.lx.filter(y => y.id === s2.id), l = x[x.length - 1]; return `<div class="lad ${s2.done ? 'done' : ''}"><div class="lv">${s2.done ? '✓' : s2.ex}</div><div style="flex:1;min-width:0"><b style="font-size:15px">${esc(s2.t)}</b><div class="tiny">${x.length ? `${x.length}× geübt · zuletzt Spitze ${l.pk}, danach ${l.u1}` : 'noch nicht geübt'}</div></div><button class="x" data-ledit="${s2.id}" aria-label="Bearbeiten">✎</button><button class="btn sm" data-lpr="${s2.id}">Üben</button></div>`; }).join('') : '<p class="tiny" style="margin-top:10px">Beispiele: etwas nur einmal kontrollieren und dann gehen · eine Frage nicht stellen, die du sonst zur Beruhigung stellst · einen gemiedenen Ort besuchen · einen unangenehmen Gedanken absichtlich aufschreiben und liegen lassen.</p>'}`;
  // Wissen & Hilfe
  $('#pyKnow').innerHTML = FIT.PSY.know.map(k => `<li>${esc(k)}</li>`).join('');
  renderSchlaf();
  renderSouv();
  renderChal();
  { const pr = P.bew.length ? pick(P.bew, dayIdx()).txt : pick(FIT.SOUV.boost, dayIdx()); $('#pyBoost').innerHTML = `<div class="boost">${P.bew.length ? '💡 Beweis: ' : ''}${esc(pr)}</div>`; }
}
function pyExportText() {
  const s = pyStats(12), P = psy();
  return [`Zusammenfassung der letzten 12 Wochen (${dShort(addD(today(), -83))} bis ${dShort(today())})`,
    `Kreise notiert: ${s.E.length}`, `Davon da sein lassen: ${s.los} von ${s.withAct.length}`,
    `Wellen: ${s.W.length}, Unruhe im Schnitt ${nf(s.u0, 1)} → ${nf(s.u1, 1)}${s.dur ? `, ${Math.round(s.dur / 60)} Min.` : ''}`,
    `Mut-Leiter: ${s.L.length}× geübt, Befürchtung nicht eingetreten: ${s.L.filter(x => x.hap === 0).length}`,
    ...(kvtOn() ? [`Schlafprogramm: Woche ${Math.min(kvtWeek(), FIT.KVT.weeks.length)} von ${FIT.KVT.weeks.length}${S.kvt.tib ? `, Schlaffenster ${hm(S.kvt.tib)}` : ''}${Object.values(S.kvt.adj || {}).filter(a => a.se != null).map(a => Math.round(a.se * 100) + ' %').join(' → ') ? ', Schlafeffizienz ' + Object.values(S.kvt.adj || {}).filter(a => a.se != null).map(a => Math.round(a.se * 100) + ' %').join(' → ') : ''}`] : []),
    `Selbstmitgefühl: Stufe ${slStage()} von ${FIT.SELF.path.length}, ${P.sl.log.length} Übungen, ${P.sl.let.length} Wochenbriefe${P.sl.chk.length > 1 ? `, Selbst-Check ${nf(slScore(P.sl.chk[0]), 1)} → ${nf(slScore(P.sl.chk[P.sl.chk.length - 1]), 1)}` : ''}`,
    `Körper-Experimente: ${P.kx.length}, Anker genutzt: ${P.ax.length}, Beweise gesammelt: ${P.bew.length}`,
    `Mut-Challenges: ${P.ch.filter(x => x.done).length} (Stufe ${chalLevel()}), Befürchtung eingetreten: ${P.ch.filter(x => x.hap === 2).length}`,
    `Stufen: ${P.lad.map(x => `${x.t} (${x.ex}/10${x.done ? ', geschafft' : ''})`).join('; ') || 'keine'}`].join('\n');
}
function psyClick(e) {
  const b = e.target.closest('button,[data-pt]'); if (!b) return;
  const P = psy(), ds = b.dataset, d = today();
  if (ds.pt) { pyTab = ds.pt; renderPsyche(); window.scrollTo(0, 0); return; }
  if (ds.slp) return slPracticeSheet(ds.slp);
  if (ds.runde != null) return rundeSheet(+ds.runde);
  if (b.id === 'strAdd') return slStrSheet();
  if (b.id === 'kvtStart' || ds.kvtgo === 'start') return kvtStartSheet();
  if (b.id === 'kvtLesson' || ds.kvtgo === 'lesson') return kvtLessonSheet(kvtWeek());
  if (b.id === 'kvtDiary') return kvtDiarySheet();
  if (b.id === 'slCheck') return slCheckSheet();
  if (b.id === 'slNext') { const st = slStage(); P.sl.stage = st + 1; P.sl.stAt = d; save(); renderPsyche(); window.scrollTo(0, 0); return toast(st < FIT.SELF.path.length ? `Stufe ${st} geschafft. Weiter geht’s mit „${FIT.SELF.path[st].t}“.` : 'Du hast den ganzen Weg geschafft. Das ist ein echter Erfolg.'); }
  if (b.id === 'slRestart') { if (!confirm('Den Weg von Stufe 1 neu beginnen? Deine Einträge bleiben erhalten.')) return; P.sl.stage = 1; P.sl.stAt = d; save(); return renderPsyche(); }
  if (ds.strdel != null) { if (!confirm('Diesen Eintrag löschen?')) return; P.sl.str.splice(+ds.strdel, 1); save(); return renderPsyche(); }
  if (b.id === 'letNew') return slLetterSheet();
  if (ds.letshow != null) return slLetterSheet(P.sl.let[+ds.letshow]);
  if (b.id === 'pyKreis') return kreisSheet();
  if (ds.anchor != null) return anchorSheet();
  if (ds.chstart) return chalStartSheet(FIT.CHAL.list.find(x => x.id === ds.chstart));
  if (b.id === 'chDone' || ds.gochdone != null) return chalDoneSheet();
  if (b.id === 'chDrop') { P.chp = null; save(); toast('Kein Problem. Morgen ist eine neue Gelegenheit.'); return renderPsyche(); }
  if (b.id === 'chSwap') { P.chOff = P.chOff || {}; P.chOff[d] = (P.chOff[d] || 0) + 1; save(); return renderPsyche(); }
  if (b.id === 'chAll') return chalAllSheet();
  if (ds.bx) return bodySheet(ds.bx);
  if (b.id === 'svJob') { FIT.SOUV.ladder.forEach(([t, ex], k) => { if (!P.lad.some(x => x.t === t)) P.lad.push({ id: 'l' + Date.now() + k, t, ex }); }); save(); toast('Mut-Leiter angelegt: 8 Stufen von leicht nach schwer.'); pyTab = 'leiter'; return renderPsyche(); }
  if (b.id === 'pfAdd') { const v = $('#pfNew').value.trim().slice(0, 200); if (!v) return; P.bew.push({ id: 'b' + Date.now(), t: Date.now(), d: today(), txt: v }); save(); return renderPsyche(); }
  if (ds.pfdel) { if (!confirm('Diesen Beweis löschen?')) return; P.bew = P.bew.filter(x => x.id !== ds.pfdel); save(); return renderPsyche(); }
  if (b.id === 'rbSave') { const r = ((P.day[d] = P.day[d] || {}).rb = P.day[d].rb || {}); r.ok = $('#rbOk').value.trim().slice(0, 160); r.mut = $('#rbMut').value.trim().slice(0, 160); r.nb = $('#rbNb').value.trim().slice(0, 160);
    if (!r.done && (r.ok || r.mut)) P.bew.push({ id: 'b' + Date.now(), t: Date.now(), d, txt: r.ok || r.mut });
    r.done = 1; save(); toast('Gespeichert. Film aus für heute. 🌙'); return renderPsyche(); }
  if (b.id === 'pyBreath') return breathSheet();
  if (b.id === 'pyDelay') return kreisSheet();
  if (b.id === 'pyLadAdd') return ladAddSheet();
  if (ds.ledit) return ladAddSheet(P.lad.find(x => x.id === ds.ledit));
  if (ds.lpr) return ladPracticeSheet(P.lad.find(x => x.id === ds.lpr));
  if (ds.rng) { pyRange = +ds.rng; return renderPsyche(); }
  if (ds.mood) { const t = (P.day[d] = P.day[d] || {}); t.m = t.m === +ds.mood ? null : +ds.mood; save(); return renderPsyche(); }
  if (ds.pydel) { if (!confirm('Diesen Eintrag löschen?')) return; P.n = P.n.filter(x => x.id !== ds.pydel); save(); return renderPsyche(); }
  if (b.id === 'pyWipe') { if (!confirm('Alle Psyche-Einträge, Mut-Leiter-Übungen, Experimente, Beweise und Tagesnotizen löschen? Das lässt sich nicht rückgängig machen.')) return; P.n = []; P.lx = []; P.kx = []; P.bew = []; P.ax = []; P.ch = []; P.chp = null; P.day = {}; save(); return renderPsyche(); }
  if (b.id === 'pyExport') { const t = pyExportText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Zusammenfassung kopiert (nur Zahlen, keine Texte).'), () => openSheet(`<h2>Zusammenfassung</h2><textarea class="inp" rows="9" style="width:100%">${esc(t)}</textarea>`)); }
}
function psyInput(e) {
  const P = psy(), d = today(), t = e.target;
  if (t.id === 'pyBrave' || t.id === 'pyGood') { const x = (P.day[d] = P.day[d] || {}); x[t.id === 'pyBrave' ? 'b' : 'g'] = t.value.trim().slice(0, 160); save(); }
}

const VIEWS = ['heute', 'training', 'essen', 'fortschritt', 'psyche', 'profil'];
function go() {
  let h = location.hash.slice(1); if (h === 'schlaf') { h = 'psyche'; pyTab = 'schlaf'; try { history.replaceState(null, '', '#psyche'); } catch (x) { } } route = VIEWS.includes(h) ? h : 'heute';
  for (const v of VIEWS) $('#v-' + v).classList.toggle('hide', v !== route);
  $$('nav a').forEach(a => a.getAttribute('href') === '#' + route ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#menuBtn').innerHTML = route === 'profil' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
  $('#menuBtn').setAttribute('aria-label', route === 'profil' ? 'Zurück' : 'Profil öffnen');
  window.scrollTo(0, 0); renderAll();
}
function safe(fn, host) {
  try { fn(); } catch (e) { console.error(e); const h = host && $(host); if (h) h.innerHTML = `<p class="mute">Dieser Bereich konnte nicht geladen werden. Bitte App neu öffnen.</p>`; }
}
let pillT = 0;
function renderPill() {
  const el = $('#curPill'), c = S.cur, show = !!c && $('#player').classList.contains('hide');
  el.classList.toggle('hide', !show); document.body.classList.toggle('haspill', show);
  clearInterval(pillT); if (!show) return;
  const upd = () => { if (!S.cur) return; const m = Math.max(0, Math.floor((Date.now() - S.cur.start) / 1000)), done = S.cur.ex.reduce((a, e) => a + e.sets.filter(x => x.ok).length, 0), all = S.cur.ex.reduce((a, e) => a + e.sets.length, 0);
    el.innerHTML = `<i class="dot" aria-hidden="true"></i><div class="tx">Training läuft · ${Math.floor(m / 60)}:${pad2(m % 60)}<span>${done}/${all} Sätze · ${esc(S.cur.name)}</span></div><span class="go">Fortsetzen</span>`; };
  upd(); pillT = setInterval(upd, 1000);
}
function renderAll() {
  safe(renderPill);
  safe(setHeader);
  if (route === 'heute') safe(renderHeute, '#steps');
  if (route === 'training') safe(renderTraining, '#sessList');
  if (route === 'essen') safe(renderEssen, '#fLog');
  if (route === 'fortschritt') safe(renderFortschritt, '#wtCard');
  if (route === 'psyche') safe(renderPsyche, '#pyToday');
  if (route === 'profil') safe(renderProfil, '#pTop');
}
window.addEventListener('hashchange', go);
$('#menuBtn').onclick = () => { location.hash = route === 'profil' ? '#heute' : '#profil'; };
$('#v-psyche').addEventListener('click', psyClick);
$('#v-psyche').addEventListener('input', psyInput);
document.addEventListener('click', e => {
  const t = e.target.closest('[data-bedpractice],[data-evebridge],[data-nightlearn],[data-kvtdiary],[data-runde],[data-slp],[data-ci],[data-co],[data-suptog],[data-ft],[data-hxtech],[data-kreis],[data-gosouv],[data-start],[data-run],[data-home],[data-skiphome],[data-other],[data-go],[data-dayclose],[data-dayopen],[data-water],[data-supinfo],[data-techsheet],[data-gapadd],[data-fw],[data-planpick],[data-planrm],[data-planweek],[data-shop],[data-moment],[data-fk],[data-fkt],[data-sos],[data-park],[data-slq],[data-resume],[data-revok],[data-editex],[data-addex],[data-delwo],[data-food],[data-fedit],[data-cat],[data-crav],[data-quickfood],[data-exsel],[data-delwt],[data-delfest],[data-jump],[data-rest]');
  if (!t) return;
  const ds = t.dataset;
  if (ds.jump != null) { e.preventDefault(); const x = document.querySelector(t.getAttribute('href')); x && x.scrollIntoView({ behavior: 'smooth' }); return; }
  if (ds.rest != null) { if (!rest) return; const v = +ds.rest; if (v) { rest.end = Math.max(rest.end, Date.now()) + v * 1000; rest.beeped = rest.end <= Date.now(); } else stopRest(); tickRest(); return; }
  if (ds.start) return startSession(ds.start);
  if (ds.resume != null) return openPlayer();
  if (ds.run) return runSheet(ds.run);
  if (ds.hxtech) { e.preventDefault(); const hx = FIT.HX[ds.hxtech]; openSheet(`<h2>${esc(hx.n)}</h2>${hx.easy ? `<p class="mute">${esc(hx.easy)}</p>` : ''}${techHTML('hx_' + ds.hxtech, false, '', hx.n)}`); return mountAnims($('#sheetHost')); }
  if (ds.home) return startHome(ds.home);
  if (ds.skiphome != null) { S.day[today()] = { ...(S.day[today()] || {}), skipHome: 1 }; S.homeIdx++; save(); toast('Kein Problem. Heute ist frei.'); return renderAll(); }
  if (ds.other != null) return otherSheet();
  if (ds.go) { if (ds.gopt) pyTab = ds.gopt; location.hash = '#' + ds.go; return; }
  if (ds.fk) { const k = ds.fk, v = S.fokus[k]; if (v === undefined) S.fokus[k] = 1; else if (v === 1) S.fokus[k] = 0; else delete S.fokus[k]; save(); return renderFokus(); }
  if (ds.fkt != null) { const d = today(); S.fokus[d] = +ds.fkt; save(); renderFokus(); if ($('#pyProg')) safe(renderProg, '#pyProg'); if (+ds.fkt === 0) toast('Neustart. Die bisherigen Tage bleiben dir.'); return; }
  if (ds.sos != null) return nightMode();
  if (ds.evebridge != null) return eveBridge();
  if (ds.nightlearn != null) return nightLearnSheet();
  if (ds.bedpractice != null) return bedPracticeSheet();
  if (ds.kreis != null) return kreisSheet();
  if (ds.gosouv != null) { pyTab = 'souv'; location.hash = '#psyche'; return; }
  if (ds.park != null) { e.preventDefault(); return parkSheet(); }
  if (ds.slp) return slPracticeSheet(ds.slp);
  if (ds.runde != null) return rundeSheet(+ds.runde);
  if (ds.kvtdiary != null) return kvtDiarySheet();
  if (ds.ci) return saveCheck('ci', +ds.ci);
  if (ds.co) return saveCheck('co', +ds.co);
  if (ds.suptog != null) { S.set.supOpen = !S.set.supOpen; save(); return renderHeute(); }
  if (ds.ft) { frTab = ds.ft; return renderFortschritt(); }
  if (ds.slq) { const d = today(); S.sleep[d] = { ...(S.sleep[d] || {}), q: +ds.slq }; save(); renderAll(); toast(+ds.slq === 1 ? 'Danke. Heute trotzdem normal aufstehen und bewegen, dann wird die nächste Nacht leichter.' : 'Danke!'); return; }
  if (ds.water) { const d = today(), was = S.water[d] || 0, g = waterGoal(d); S.water[d] = Math.max(0, was + +ds.water); save(); renderWater(); if (was < g && S.water[d] >= g) toast('💧 Wasserziel erreicht'); return; }
  if (ds.dayclose != null) { const d = ds.d || today(); const e2 = dayEval(d); S.day[d] = { ...(S.day[d] || {}), closed: 1 }; save(); renderAll(); toast(e2.ok ? '✓ Tag im Rahmen abgeschlossen' : 'Tag abgeschlossen'); return; }
  if (ds.dayopen != null) { const d = ds.d || today(); if (S.day[d]) delete S.day[d].closed; save(); return renderAll(); }
  if (ds.gapadd) { const ids = ds.gapadd.split(','), d = today(); ids.forEach(id => { const f = foodById(id); if (f) addFood(d, f); }); renderAll(); toast('Eingetragen'); return; }
  if (ds.planpick != null) return planPickSheet();
  if (ds.planrm) { const m = planWeek(); const P = S.mplan[m]; if (P) P.r = P.r.filter(x => x !== ds.planrm); save(); return renderAll(); }
  if (ds.planweek != null) { e.preventDefault(); S.set.planThis = !S.set.planThis; save(); return renderAll(); }
  if (ds.shop != null) return shopSheet();
  if (ds.moment != null) return momentSheet();
  if (ds.techsheet) { e.preventDefault(); const [k, id] = ds.techsheet.split('|'); return techSheet(k, id); }
  if (ds.supinfo) { e.preventDefault(); const x = FIT.SUPPS.find(y => y.id === ds.supinfo); const tm = FIT.SUPP_TIMES.find(y => y[0] === x.at); return openSheet(`<h2>💊 ${esc(x.n)}</h2><p class="mute">${esc(x.dose)} · ${tm[2]} ${tm[1]}</p><p>${esc(x.why)}</p><p class="tiny" style="margin-top:12px">Allgemeine Hinweise, keine medizinische Beratung.</p>`); }
  if (ds.revok) { S.rev[ds.revok] = 1; save(); return renderAll(); }
  if (ds.editex) { const [k, id] = ds.editex.split('|'); return editExSheet(k, id); }
  if (ds.addex) return editExSheet(ds.addex, null);
  if (ds.delwo) { const w = S.wo[+ds.delwo]; if (w && confirm(`„${woTitle(w)}“ vom ${dShort(w.date)} löschen?`)) { S.wo.splice(+ds.delwo, 1); save(); renderAll(); } return; }
  if (ds.food) { const f = foodById(ds.food); if (!f) return; let keepOpen = false;
    if (t.closest('#addSheet')) { if ((t.closest('#sdBox') || f.c === 'bl') && AD.added) { AD.added.done.add(f.id); keepOpen = true; } else if (f.sd && f.sd.length) { AD.added = { id: f.id, n: f.n, sd: f.sd, done: new Set() }; keepOpen = true; } else closeSheet(); }
    if (fToday) fDate = today(); const d = fDate; const before = dayFood(d).filter(x => { const y = foodById(x.id); return !x.g && (!y || y.c !== 'ba'); }).length; addFood(d, f);
    const hint = (f.warn || (S.intol || {})[f.id]) ? '⚠ ' + (f.warn || 'Hast du schon mal als „nicht gut vertragen“ markiert.') : f.id.startsWith('kaffee') && d === today() && new Date().getHours() >= FIT.SLEEP.caffeineCutoff ? 'Nach 12 Uhr lieber entkoffeiniert: Koffein wirkt bis in die Nacht.' : f.c === 'ba' && f.id.startsWith('kaffee') && !before && d === today() ? 'Tipp: Kaffee lieber nach dem Frühstück, nicht nüchtern.' : f.g && !before && d === today() ? 'Tipp: Süßes lieber direkt nach einer Mahlzeit, nicht allein, das vermeidet den Zucker-Absturz.' : null;
    if (hint) setTimeout(() => toast(hint), 2600); renderAll(); if (keepOpen) renderAdd(); toast(`${f.n.split(':')[0]} eingetragen`, () => { const L = dayFood(d); L.pop(); S.fav[f.id] = Math.max(0, (S.fav[f.id] || 1) - 1); save(); renderAll(); if (AD.added) { if (AD.added.id === f.id) AD.added = null; else AD.added.done.delete(f.id); renderAdd(); } }); if (!hint && f.note && (S.fav[f.id] || 0) <= 1) setTimeout(() => toast(f.note), 2500); return; }
  if (ds.quickfood) { addFood(today(), foodById(ds.quickfood)); closeSheet(); renderAll(); toast('Eingetragen'); return; }
  if (ds.fedit) return foodEditSheet(+ds.fedit);
  if (ds.cat) { fCat = ds.cat; if ($('#fSearch')) $('#fSearch').value = ''; return renderAdd(true); }
  if (ds.fw) { fWk = ds.fw; return renderEssen(); }
  if (ds.crav) return cravPick(+ds.crav);
  if (ds.exsel) { exSel = ds.exsel; return renderFortschritt(); }
  if (ds.delwt) { if (confirm(`Messung vom ${dShort(ds.delwt)} löschen?`)) { delete S.wt[ds.delwt]; save(); renderAll(); } return; }
  if (ds.delfest) { delete S.fest[ds.delfest]; save(); return renderAll(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.sup) { const d = today(); const day = S.day[d] = S.day[d] || {}; day.sup = { ...(day.sup || {}), [t.dataset.sup]: t.checked ? 1 : 0 }; save(); renderAll(); }
  if (t.dataset.shopx) { const x = S.shopX[+t.dataset.shopx]; if (x) { x.d = t.checked ? 1 : 0; save(); t.nextElementSibling.style.cssText = t.checked ? 'text-decoration:line-through;color:var(--mute)' : ''; renderAll(); } return; }
  if (t.dataset.shopk) { const m = planWeek(); (S.shop[m] = S.shop[m] || {})[t.dataset.shopk] = t.checked ? 1 : 0; save(); t.nextElementSibling.style.cssText = t.checked ? 'text-decoration:line-through;color:var(--mute)' : ''; renderPlan(); return; }
  if (t.dataset.slev) { const d = today(); const e2 = S.sleep[d] = S.sleep[d] || {}; e2.ev = { ...(e2.ev || {}), [t.dataset.slev]: t.checked ? 1 : 0 }; save(); }
  if (t.dataset.supoff) { S.set.supOff[t.dataset.supoff] = t.checked ? 0 : 1; save(); renderAll(); }
});
$('#player').addEventListener('click', playerClick);
$('#player').addEventListener('change', playerInput);
$('#homeSw').onchange = () => { S.set.home = $('#homeSw').checked; S.set.homeDay = today(); save(); renderAll(); };
$('#editEx').onclick = () => { editMode = !editMode; renderTraining(); };
$('#cravBtn').onclick = cravingSheet;
$('#fPrev').onclick = () => { fDate = addD(fDate, -1); fToday = false; renderEssen(); };
$('#fNext').onclick = () => { if (fDate < today()) { fDate = addD(fDate, 1); fToday = fDate === today(); renderEssen(); } };
$('#fAddGo').onclick = () => { addSheet(); setTimeout(() => { try { $('#fSearch').focus({ preventScroll: true }); } catch (e) { } }, 60); };
$('#shopTop').onclick = shopSheet;
$('#sSave').onclick = saveSettings;
$('#sIntro').onclick = () => { location.hash = '#heute'; onboarding(0); };
$('#festAdd').onclick = () => { const d = $('#festD').value, n = $('#festN').value.trim() || 'Ausnahmetag'; if (!d) return toast('Bitte ein Datum wählen'); S.fest[d] = n; save(); renderAll(); toast('Ausnahmetag eingetragen'); };
$('#bkSave').onclick = backupSave;
$('#bkFile').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(restore); e.target.value = ''; };
$('#bkCopy').onclick = async () => { try { await navigator.clipboard.writeText(backupText()); S.bk = Date.now(); save(); renderProfil(); toast('Kopiert. In Notizen einfügen und sichern.'); } catch (e) { $('#bkText').value = backupText(); toast('Text unten markieren und kopieren'); } };
$('#bkPaste').onclick = () => restore($('#bkText').value.trim());
let lastDay = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (fDate > today() || (fDate === lastDay && lastDay !== today())) fDate = today(); lastDay = today(); if (S.set.home && S.set.homeDay !== today()) S.set.home = false; renderAll(); if (rest) tickRest(); } });

/* ---------- Start ---------- */
go();
if (!S.onb) onboarding(0);
if (S.cur && S.cur.date !== today()) toast('Ein Training von ' + dShort(S.cur.date) + ' ist noch offen');
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const ask = w => { if (!w) return; const b = document.createElement('div'); b.className = 'banner'; b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(' + (S.cur ? 150 : 96) + 'px + env(safe-area-inset-bottom));z-index:55;box-shadow:var(--shadow-l);background:var(--card);border:2px solid var(--acc)'; b.innerHTML = '<b>Neue Version verfügbar.</b> Deine Daten bleiben erhalten. <button class="btn" style="margin-top:10px">Jetzt aktualisieren</button>'; document.body.append(b); b.querySelector('button').onclick = () => w.postMessage('skip'); };
    if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); });
  }).catch(() => { });
  let reloaded = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
}
// Für Tests
setInterval(() => { if (today() !== lastDay) { lastDay = today(); if (S.set.home && S.set.homeDay !== today()) S.set.home = false; renderAll(); } }, 60000);
window.__fitBooted = true;
window.__fit = { get S() { return S; }, planFor, weekFood, renderAll, kcalInfo };
})();
