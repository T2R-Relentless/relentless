/* F72: Wertung von Intervallen, die draußen gefahren werden (13-fahrt-bewertung.js: exeIvW, findIv, exeIvStk, exeIvZeit, exeEval).
   Regeln und Beispiele: claude/fachregeln-f72-intervalle-draussen-2026-12-22.md, der Nachtrag geht vor. Künstliche Fahrten mit FTP 250. */
R.file = 'intervalle-draussen';
const IV_F = 250, ivP = (m, p) => Array(Math.round(m * 60)).fill(p * IV_F / 100), ivX = (n, b) => Array(n).fill(b);
/* Fahrt: Einfahren, Blöcke mit lockerer Pause dazwischen, Ausfahren */
const ivFahrt = (bl, r, wu = 15, cd = 10) => ivP(wu, 60).concat(...bl.map((b, k) => k ? ivP(r, 50).concat(b) : b), ivP(cd, 55));
const IV_A = {t:'sst', n:'Sweet Spot 3×12', lo:88, hi:94, iv:{reps:3, work:12, rest:5, lo:88, hi:94, wu:15, cd:10}}, IV_B = {t:'thr', n:'Schwelle 2×20', lo:95, hi:105, iv:{reps:2, work:20, rest:6, lo:95, hi:105, wu:15, cd:10}},
  IV_C = {t:'vo2', n:'VO2max 5×4', lo:106, hi:120, iv:{reps:5, work:4, rest:4, lo:106, hi:120, wu:15, cd:10}}, IV_D = {...IV_C, n:'VO2max 4×4', iv:{...IV_C.iv, reps:4}},
  IV_PYR = {t:'sst', n:'Sweet Spot Pyramide 6-10-14-10-6', lo:88, hi:94, iv:{seq:[6, 10, 14, 10, 6], reps:5, work:14, rest:4, lo:88, hi:94, wu:15, cd:10}};
const ivApp = async () => { const a = await boot(); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-03-20', ftp:IV_F}); return a; };
const ivA = (v, o) => ({id:'x', n:'Fahrt', day:'2026-11-10', km:40, sec:v.length, tss:80, np:200, ...(o || {})});
const ivEv = (a, x, v, o) => a.w.exeEval({...x, m:Math.round(v.length / 60)}, ivA(v, o), v, IV_F, null);

test('Pyramide 6-10-14-10-6: jede Stufe mit ihrer Länge gesucht, sauber gefahren alle im Ziel; auch bei der Zuordnung', async () => {
  const a = await ivApp(), v = ivFahrt([6, 10, 14, 10, 6].map(m => ivP(m, 91)), 4), e = ivEv(a, IV_PYR, v);
  eq([e.verdict, e.score], ['ok', 100]); eq(e.iv.map(f => [f.st, f.d, f.w]), [6, 10, 14, 10, 6].map(m => ['in', m * 60, 228]));
  eq(e.iv.map(f => f.s), [15, 25, 39, 57, 71].map(m => m * 60), 'an der richtigen Stelle');
  const s = a.w.mfScore({x:{...IV_PYR, m:81}}, {a:ivA(v), P:v, brk:[], ids:['x']}); eq([s.pt.nIn, s.pt.N], [5, 5], 'Zuordnung');
  const r = ivEv(a, {...IV_PYR, iv:{...IV_PYR.iv, seq:[6, 10, 14, 10]}}, v); eq(r.iv.length, 4, 'entlastete Pyramide: vier Stufen'); eq(r.verdict, 'ok');
  const z = e2 => /Ziel: 46 Min\./.test(a.w.vzZones({...e2, zp:[600, 900, 0, 2760, 0, 0, 0]})); ok(z(e), 'Zielzeit ist die Summe der Stufen'); a.noErrors();
});

test('findIv: feste Länge wie bisher, auch bei zusammengeführten Fahrten mit Grenze', async () => {
  const a = await ivApp(), v = ivFahrt(ivX(3, ivP(12, 91)), 5), L = a.w.findIv(v, 720, 3, 150), W = a.w.findIv(v, [720, 720, 720], 3, 150); eq(L, W); eq(L.map(f => f.s), [900, 1920, 2940]);
  const B = a.w.findIv(v, 720, 3, 150, [1200]); ok(B.every(f => !(f.s < 1200 && f.s + 720 > 1200)), 'kein Fenster über die Grenze'); a.noErrors();
});
