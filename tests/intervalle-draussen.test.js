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

/* ---------- Referenz: Intervallteil von exeEval in Version 274 (vor F72), unverändert übernommen ---------- */
function ivAltFind(v, W, N, gap, brk){
  const ps = [0]; for (let k = 0; k < v.length; k++) ps.push(ps[k] + v[k]);
  const used = new Uint8Array(v.length), res = [];
  for (let n = 0; n < N; n++) {
    let best = -1, bi = -1;
    for (let s = 0; s + W <= v.length; s++) { if (used[s] || used[s + W - 1] || used[s + (W >> 1)]) continue; if (brk && brk.length && brk.some(b => s < b && s + W > b)) continue; const m = (ps[s + W] - ps[s]) / W; if (m > best) { best = m; bi = s; } }
    if (bi < 0) break;
    for (let j = Math.max(0, bi - gap); j < Math.min(v.length, bi + W + gap); j++) used[j] = 1;
    res.push({s:bi, p:best});
  }
  return res.sort((a, b) => a.s - b.s);
}
function ivAlt(x, v, o){
  o = o || {}; v = v.map(q => q || 0); const ftp = IV_F, r5 = n => Math.round(n / 5) * 5, watt = p => Math.round(ftp * p / 100), msgs = []; let verdict = 'ok', mis = false, ftpEst = null;
  const q = x.iv, N = (q.sets || 1) * q.reps, W = Math.round(q.work * 60), found = ivAltFind(v, W, N, Math.round(Math.min(q.rest * 60, W) * .5), o.brk);
  const iv = found.map(f => { const pct = f.p / ftp * 100; return {w:Math.round(f.p), pct:Math.round(pct), st:pct < q.lo * .85 ? 'miss' : pct < q.lo * .97 ? 'under' : pct > q.hi * 1.03 ? 'over' : 'in', s:f.s, d:W}; });
  while (iv.length < N) iv.push({w:0, pct:0, st:'miss'});
  const c = k => iv.filter(f => f.st === k).length, nIn = c('in'), nOv = c('over'), nUn = c('under'), nMi = c('miss');
  const sInt = (nIn + .6 * nOv + .4 * nUn) / N;
  msgs.push(`${nIn} von ${N} Intervallen ${nIn === 1 ? 'lag' : 'lagen'} im Zielbereich (${q.lo}–${q.hi} % FTP, also ${watt(q.lo)}–${watt(q.hi)} W).`);
  const avgPct = iv.filter(f => f.st !== 'miss').reduce((s, f) => s + f.pct, 0) / Math.max(1, N - nMi);
  if (nMi >= Math.ceil(N * .3) || nUn + nMi >= N / 2) { verdict = 'under'; if (iv.every(f => f.pct < q.lo * .8)) { mis = true; verdict = 'wrong'; msgs.push('In der Fahrt steckt kein harter Abschnitt. Das sieht nach einer lockeren Ausfahrt aus statt nach der geplanten Intervalleinheit.'); } if (!mis) msgs.push(nMi ? `${nMi} ${nMi === 1 ? 'Intervall fehlte oder lag' : 'Intervalle fehlten oder lagen'} deutlich unter dem Ziel. Das passiert, wenn Müdigkeit, wenig Schlaf, Hitze oder Stress dazukommen, oder wenn der FTP im Plan zu hoch ist.` : 'Mehrere Intervalle lagen unter dem Ziel. Das passiert, wenn Müdigkeit, wenig Schlaf, Hitze oder Stress dazukommen, oder wenn der FTP im Plan zu hoch ist.'); }
  else if (nOv >= Math.ceil(N * 2 / 3)) {
    verdict = 'over'; msgs.push(`Du bist die Intervalle fast alle über dem Ziel gefahren, im Schnitt ${Math.round(avgPct)} % FTP statt ${q.lo}–${q.hi} %.`);
    const nf = r5(Math.min(ftp * 1.08, ftp * avgPct / ((q.lo + q.hi) / 2)));
    if (['sst', 'thr', 'vo2'].includes(x.t) && q.work >= 3 && nf >= ftp * 1.03) ftpEst = nf;
    else msgs.push('Zu hart gefahrene Intervalle kosten Erholung, ohne mehr zu bringen. Halte dich beim nächsten Mal an die Wattvorgabe.');
  } else if (nOv) msgs.push(`${nOv} ${nOv === 1 ? 'Intervall war' : 'Intervalle waren'} etwas härter als nötig. Kein Problem, aber gleichmäßig im Zielbereich bringt dir am meisten.`);
  return {iv, verdict, msgs, ftpEst, score:Math.min(verdict === 'wrong' ? 35 : 100, Math.round(100 * (.35 + .65 * sInt)))};
}
const ivKern = e => ({iv:e.iv, verdict:e.verdict, msgs:e.msgs.filter(m => !/^(Die Dauer passt|Mit \d)/.test(m)), ftpEst:e.ftpEst, score:e.score});
const ivRang = {wrong:0, under:1, over:2, ok:2};
/* schwankende Leistung mit festem Startwert: Streuung sd in % des Werts, Nachwirkung etwa 10 Sek.; Stopps bleiben 0 */
function ivRausch(v, sd, seed){ let s = seed * 7919 + 1, e = 0; const z = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const g = () => Math.sqrt(-2 * Math.log(1 - z())) * Math.cos(6.283185 * z()), k = Math.exp(-1 / 10);
  return v.map(p => { e = k * e + Math.sqrt(1 - k * k) * g(); return p ? Math.max(0, p * (1 + sd / 100 * e)) : 0; }); }
const ivStop = (d, p, st) => { const n = st.length + 1, r = (d - st.reduce((s, q) => s + q, 0)) / n; return st.flatMap(q => ivP(r, p).concat(ivP(q, 0))).concat(ivP(r, p)); }; /* d Min. gesamt, Stopps gleich verteilt */

/* Nr.: [Einheit, Blöcke, Urteil neu, Punkte neu, R12]. Punkte null: hängen von der Leistung in den Pausen ab, geprüft wird „wie heute“ */
const IV_BSP = {
  1:[IV_A, ivX(3, ivP(12, 91)), 'ok', 100], 2:[IV_A, ivX(3, [...ivP(6, 91), ...ivP(1, 0), ...ivP(5, 91)]), 'ok', 100], 3:[IV_A, ivX(3, ivP(10, 91)), 'ok', 89], 4:[IV_A, ivX(3, ivP(9, 91)), 'under', 61],
  5:[IV_A, ivX(3, ivP(12, 80)), 'under', 61], 6:[IV_A, ivX(3, [...ivP(6, 80), ...ivP(1, 0), ...ivP(5, 80)]), 'under', 35], 7:[IV_A, [ivP(12, 91), ivP(12, 82), ivP(12, 74)], 'under', 65], 8:[IV_A, [ivP(12, 91), ivP(8, 91), ivP(7, 91)], 'under', null],
  9:[IV_B, [ivP(20, 100), ivP(12, 100)], 'under', null], 10:[IV_B, ivX(2, [...ivP(10, 100), ...ivP(4, 0), ...ivP(10, 100)]), 'ok', 80, 1], 11:[IV_B, ivX(2, [...ivP(6, 100), ...ivP(1, 0), ...ivP(6, 100), ...ivP(1, 0), ...ivP(6, 100)]), 'ok', 100],
  12:[IV_A, ivX(3, [...ivP(6, 91), ...ivP(3, 0), ...ivP(6, 91)]), 'ok', 80, 1], 13:[IV_C, ivX(5, [...ivP(2, 113), ...ivP(.5, 0), ...ivP(1.5, 113)]), 'ok', 84], 14:[IV_C, ivX(5, ivP(4, 98)), 'under', 61],
  15:[IV_D, [ivP(4, 113), ivP(4, 113), ivP(2.5, 113), ivP(2.5, 113)], 'under', null], 16:[IV_C, ivX(6, ivP(2, 115)), 'under', 35], 17:[IV_A, ivX(3, [...ivP(6, 102), ...ivP(1, 0), ...ivP(5, 102)]), 'ok', 100]
};
const ivBsp = k => ivFahrt(IV_BSP[k][1], IV_BSP[k][0].iv.rest);

test('17 Rechenbeispiele: Urteil genau, Punkte auf 1 genau; „under“ behält die Punkte von heute, nie ein FTP-Vorschlag', async () => {
  const a = await ivApp(), T = [];
  for (const k of Object.keys(IV_BSP)) { const [x, , vd, pt, r12] = IV_BSP[k], v = ivBsp(k), e = ivEv(a, x, v), h = ivAlt(x, v); T.push(`${k}: ${h.verdict} ${h.score} → ${e.verdict} ${e.score}${e.ivz && e.ivz.z ? ' R12' : ''} [${e.iv.map(f => f.st + (f.kz ? '*' : '')).join(' ')}]`);
    eq(e.verdict, vd, 'Nr. ' + k); if (pt != null) near(e.score, pt, 1, 'Nr. ' + k); if (vd === 'under') eq(e.score, h.score, 'Nr. ' + k + ': Punkte wie heute'); eq(!!(e.ivz && e.ivz.z), !!r12, 'Nr. ' + k + ': R12'); eq(e.ftpEst, null, 'Nr. ' + k); ok(!e.iv.some(f => f.st === 'kurz'), 'st bleibt lesbar'); }
  window.__iv17 = T; a.noErrors();
});

test('Gleichheit: Ohne Neuwertung ist alles wie in Version 274 – Rolle, 30/15, kurze Intervalle, „over“ mit FTP-Vorschlag, zu leicht, anderes Training, zusammengeführt', async () => {
  const a = await ivApp(), gl = (x, v, n, o) => eq(ivKern(ivEv(a, x, v, o)), ivKern({...ivAlt(x, v, o), msgs:ivAlt(x, v, o).msgs}), n);
  const V30 = {t:'vo2', n:'VO2max 30/15', lo:115, hi:130, iv:{sets:3, reps:13, work:.5, rest:.25, sr:3, lo:115, hi:130, wu:15, cd:10}}, V2 = {t:'vo2', n:'VO2max 6×2', lo:110, hi:125, iv:{reps:6, work:2, rest:3, lo:110, hi:125, wu:15, cd:10}};
  for (const x of [IV_A, IV_B, IV_C]) { const q = x.iv; for (const p of [60, 68, 74, 80, 91, 98, 108, 113, 126, 135]) gl(x, ivFahrt(ivX(q.reps, ivP(q.work, p)), q.rest), x.n + ' bei ' + p); for (let s = 1; s <= 4; s++) gl(x, ivRausch(ivFahrt(ivX(q.reps, ivP(q.work, (q.lo + q.hi) / 2 + 1)), q.rest), 4, s), x.n + ' schwankend ' + s); }
  for (const p of [90, 105, 120, 140]) { const S3 = () => [].concat(...ivX(13, [...ivP(.5, p), ...ivP(.25, 50)])); gl(V30, ivFahrt(ivX(3, S3()), 3), '30/15 bei ' + p); gl(V2, ivFahrt(ivX(6, ivP(2, p)), 3), '6×2 bei ' + p); gl(V2, ivFahrt(ivX(6, [...ivP(1, p), ...ivP(.25, 0), ...ivP(.75, p)]), 3), '6×2 mit Stopp bei ' + p); }
  gl(IV_A, ivFahrt(ivX(3, ivP(12, 60)), 5), 'lockere Ausfahrt'); gl(IV_A, ivFahrt(ivX(3, ivP(12, 91)), 5), 'zusammengeführt', {brk:[960]}); ok(ivEv(a, IV_A, ivFahrt(ivX(3, ivP(12, 105)), 5)).ftpEst > 0, 'FTP-Vorschlag bleibt möglich');
  ok(ivEv(a, IV_A, ivFahrt(ivX(3, ivP(12, 60)), 5)).verdict === 'wrong'); a.noErrors();
});

test('Schutz: zu leichte Leistung wird nie besser gewertet als heute, mit und ohne Stopps, gleichmäßig und schwankend', async () => {
  const a = await ivApp(), bad = []; let n = 0;
  const pr = (x, v, t) => { const h = ivAlt(x, v), e = ivEv(a, x, v); n++; if (ivRang[e.verdict] > ivRang[h.verdict] || e.score > h.score) bad.push(`${t}: ${h.verdict} ${h.score} → ${e.verdict} ${e.score}`); };
  for (const x of [IV_A, IV_B, IV_C]) { const q = x.iv, g = q.lo * .97; for (let p = 70; p < g; p += 1) for (const st of [[], [.5], [1], [1, 1], [3]]) { if (st.reduce((s, z) => s + z, 0) >= q.work) continue; const v = ivFahrt(ivX(q.reps, ivStop(q.work, p, st)), q.rest); pr(x, v, `${x.n} ${p} % Stopps ${st}`); } }
  window.__ivN = n; eq(bad, [], 'gleichmäßig');
  for (const x of [IV_A, IV_B, IV_C]) { const q = x.iv; for (const f of [.8, .85, .9]) for (const st of [[], [1]]) for (let s = 1; s <= 8; s++) pr(x, ivRausch(ivFahrt(ivX(q.reps, ivStop(q.work, q.lo * f, st)), q.rest), 22, s), `${x.n} ${Math.round(q.lo * f)} % schwankend ${s} Stopps ${st}`); }
  eq(bad, [], 'schwankend'); ok(n > 300, 'Fälle ' + n); a.noErrors();
});

test('Schutz: FTP-Vorschlag nie höher als heute, Status je Intervall nie schlechter (R8), Punkte nie niedriger, „under“ behält die Punkte (R10)', async () => {
  const a = await ivApp(), r = {miss:0, under:1, kurz:2, in:3, over:3}; let n = 0, res = 0;
  for (const x of [IV_A, IV_B, IV_C, IV_D]) { const q = x.iv; for (const p of [.9, 1, 1.08, 1.2]) for (const st of [[], [.5], [1], [1.5], [3]]) for (let s = 0; s < 5; s++) { if (st[0] >= q.work - .5) continue; let v = ivFahrt(ivX(q.reps, ivStop(q.work, q.lo * p, st)), q.rest); if (s) v = ivRausch(v, 15, s);
    const h = ivAlt(x, v), e = ivEv(a, x, v), t = `${x.n} ${p} ${st} ${s}`; n++; ok((e.ftpEst || 0) <= (h.ftpEst || 0), t + ' ftpEst'); e.iv.forEach((f, k) => ok(r[f.kz ? 'kurz' : f.st] >= r[h.iv[k].st], t + ' Status ' + k)); ok(e.score >= h.score, t + ' Punkte'); if (e.verdict === 'under') eq(e.score, h.score, t); ok(ivRang[e.verdict] >= ivRang[h.verdict], t); if (e.verdict !== h.verdict) { res++; eq(e.ftpEst, null, t); }
    e.iv.forEach((f, k) => eq([f.w, f.pct, f.s, f.d], [h.iv[k].w, h.iv[k].pct, h.iv[k].s, h.iv[k].d], t + ' Rohwerte')); } }
  ok(n > 200 && res > 20, n + ' Fälle, ' + res + ' gerettet'); a.noErrors();
});

test('Nachtrag 4: „anderes Training“ wird nur aufgehoben, wenn die Zeit im Zielbereich reicht und die Abschnitte nicht zu hart waren', async () => {
  const a = await ivApp(), lang = p => ivFahrt(ivX(3, [...ivP(4, p), ...ivP(5, 0), ...ivP(4, p), ...ivP(5, 0), ...ivP(4, p)]), 12, 2, 2), v = lang(91), h = ivAlt(IV_A, v), e = ivEv(a, IV_A, v);
  eq(h.verdict, 'wrong', 'heute'); eq([e.verdict, e.ivz && e.ivz.z, e.ftpEst], ['ok', 1, null]); near(e.score, 80, 1); ok(e.grade !== 'Anderes Training als geplant' && /Die Intervalle waren unterbrochen\. Zusammen bist du 36 von 36 Min\./.test(e.msgs.join(' ')) && !/kein harter Abschnitt/.test(e.msgs.join(' ')), e.msgs.join(' '));
  const w = lang(104), h2 = ivAlt(IV_A, w), e2 = ivEv(a, IV_A, w); eq(h2.verdict, 'wrong', 'zu hart: heute'); eq(ivKern(e2), ivKern(h2), 'über 103 % der Obergrenze: bleibt „anderes Training“ mit allem wie heute');
  const z = ivFahrt(ivX(2, [...ivP(4, 91), ...ivP(5, 0), ...ivP(4, 91), ...ivP(5, 0), ...ivP(4, 91)]), 12), h3 = ivAlt(IV_A, z), e3 = ivEv(a, IV_A, z); eq(h3.verdict, 'wrong'); eq(ivKern(e3), ivKern(h3), 'zu wenig Zeit: bleibt'); a.noErrors();
});

test('60-Sek.-Falle, fehlende Werte, Grenze zusammengeführter Fahrten, kurze Tretpausen', async () => {
  const a = await ivApp(); near(a.w.exeIvZeit(ivBsp(4), 720, 220, IV_F).t / 60, 27, 1, '3×9 Min. wachsen an den Rändern nur um Sekunden'); near(a.w.exeIvZeit(ivBsp(9), 1200, 237.5, IV_F).t / 60, 32, .6, 'zweites abgebrochen');
  const n = ivBsp(2).map(q => q === 0 ? null : q), e = ivEv(a, IV_A, n); eq([e.verdict, e.score], ['ok', 100], 'fehlende Werte wie ein Stopp'); eq(e.iv.map(f => f.sp), [60, 60, 60]);
  const v = ivFahrt(ivX(3, ivP(12, 91)), 5), b = ivEv(a, IV_A, v, {brk:[900 + 360]}); ok(!b.iv.some(f => f.s < 1260 && f.s + f.d > 1260), 'kein Intervall über die Grenze'); const Z = a.w.exeIvZeit(v, 720, 220, IV_F, [900 + 360]); near(Z.t / 60, 36, 1, 'Grenze teilt, zählt aber beide Teile');
  eq(a.w.exeStopps([...ivP(1, 90), 0, 0, 0, 0, ...ivP(1, 90), 0, 0, 0, 0, 0, ...ivP(1, 90)], 0, 189, IV_F), [[124, 129]], 'unter 5 Sek. kein Stopp'); a.noErrors();
});

test('Entlastung nur bei „under“: gerettete Einheiten lösen nichts aus und zählen nicht als zweite Einheit in 14 Tagen', async () => {
  const a = await ivApp(); a.$("window.__ae = []; aeSoft = (e, i, g) => { __ae.push([e.verdict, i, g]); }; S.plan[6] = {...S.plan[6], t:'sst', m:60}");
  for (const [k, n] of [[2, 0], [3, 0], [10, 0], [12, 0], [13, 0], [4, 1], [7, 1], [9, 1]]) { a.$('__ae.length = 0; S.p.exe = {}'); const [x] = IV_BSP[k], v = ivBsp(k); a.$(`S.plan[1] = ${JSON.stringify({...x, m:Math.round(v.length / 60), st:'x', tip:'', cad:''})}`); const e = a.w.exeStore(1, ivA(v), v, null); eq(a.$('__ae.length'), n, 'Nr. ' + k); ok(!e.acts.length, 'Nr. ' + k + ': keine Knöpfe'); }
  a.noErrors();
});
