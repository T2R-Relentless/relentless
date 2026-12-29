/* Steigerungen im Einfahren vor Schwellen- und VO2max-Intervallen (27a-einheit-grafik.js: WK_STG, wkStgN, wkWuBl, wkStgTxt).
   Nutzt abApp, abSum, abTipp, abFit und AB (abschnitte), wtApp und WT_U (woche-tage). */
R.file = 'steigerungen';
const ST = {
  iv:(wu, d) => ({t:'vo2', n:'VO2max 5×4', m:wu + 46, lo:106, hi:120, cad:'95–105 U/min', st:wu + ' Min. einfahren · 5×4 Min.', tip:'Tipp', iv:{reps:5, work:4, rest:4, lo:106, hi:120, wu, cd:10}, ...d}),
  v30:{t:'vo2', n:'VO2max 30/15', m:60, lo:115, hi:125, cad:'100–110 U/min', st:'30/15', tip:'Tipp', iv:{sets:3, reps:13, work:.5, rest:.25, sr:3, lo:115, hi:125, wu:15, cd:10}},
  seq:{t:'vo2', n:'VO2max Pyramide', m:64, lo:106, hi:115, cad:'95 U/min', st:'Pyramide', tip:'Tipp', iv:{seq:[2, 4, 5, 4, 2], reps:5, work:3.4, rest:3, lo:106, hi:115, wu:20, cd:15}}
};
const stK = (bl, k) => bl.filter(b => b.k === k).length;
const stFit = (a, x, q) => abFit(a.w.fitBytes('Test', a.w.fitSteps(a.$('S.p'), x, q || null)));
const stZwo = (a, x, q) => [...new DOMParser().parseFromString(a.w.zwoXml(a.$('S.p'), x, q || null, 'T'), 'application/xml').querySelector('workout').children];
/* Dauer einer .fit-Datei in Minuten samt Wiederholungen; die Schleife muss auf ein Intervall zurückspringen */
function stMin(L){ let s = 0; L.forEach((z, i) => { if (z.dur === 6) { ok(!/Einfahren|Steigerung|Locker/.test(L[z.dv].name), 'Schleife beginnt beim Intervall: ' + L[z.dv].name); s += L.slice(z.dv, i).reduce((e, y) => e + y.dv, 0) * (z.n - 1); } else s += z.dv; }); return s / 60000; }

test('Steigerungen: Anzahl nach Dauer des Einfahrens, gleich in Grafik, .fit, .zwo und Text; Dauer bleibt', async () => {
  const a = await abApp();
  for (const [wu, n] of [[5, 0], [8, 0], [9, 0], [10, 1], [12, 1], [13, 2], [15, 2], [20, 2]]) {
    const x = ST.iv(wu), vor = JSON.stringify(x), bl = a.w.wkBlocks(x), nm = wu + ' Min.: ';
    eq(stK(bl, 'stg'), n, nm + 'Grafik'); eq(abSum(bl), x.m * 60, nm + 'Summe'); eq(stK(bl, 'work'), 5, nm + 'Intervalle'); eq(bl.slice(0, bl.findIndex(b => b.k === 'work')).reduce((s, b) => s + b.d, 0), wu * 60, nm + 'Einfahren gleich lang');
    if (n) { const v = bl[bl.findIndex(b => b.k === 'work') - 1]; eq([v.k, v.d], ['rest', 180], nm + '3 Min. locker davor'); ok(bl.filter(b => b.k === 'stg').every(b => b.d === 60 && b.a === 70 && b.b === 100), nm + '70 auf 100 %'); }
    const f = stFit(a, x), z = stZwo(a, x); eq(f.filter(s => s.name === 'Steigerung').length, n, nm + '.fit'); eq(z.filter(e => e.tagName === 'Ramp').length, n, nm + '.zwo');
    eq(z.reduce((s, e) => s + (e.tagName === 'IntervalsT' ? +e.getAttribute('Repeat') * (+e.getAttribute('OnDuration') + +e.getAttribute('OffDuration')) : +e.getAttribute('Duration')), 0), x.m * 60, nm + '.zwo Summe');
    eq((/(\d) kurze/.exec(a.w.wkStgTxt(x)) || [0, 0])[1], n ? String(n) : 0, nm + 'Text'); eq(JSON.stringify(x), vor, nm + 'Einheit unverändert');
  }
  a.noErrors();
});

test('Steigerungen: nur vor Schwelle und VO2max, nicht vor Sweet Spot, Tests, Grundlage und auf dem Laufband', async () => {
  const a = await abApp(), n = x => stK(a.w.wkBlocks(x), 'stg');
  eq([AB.an, ST.v30, ST.seq, ST.iv(15, {t:'thr'})].map(n), [2, 2, 2, 2]); eq([AB.ka, AB.tw, AB.spr(75), AB.tf(60), ST.iv(15, {t:'sst'}), ST.iv(15, {nb:1})].map(n), [0, 0, 0, 0, 0, 0]);
  eq(a.$('wkBlocks(TESTX(S.p)).some(b => b.k === "stg")'), false, 'Fitness-Check');
  for (const x of [AB.an, ST.v30, ST.seq]) { const bl = a.w.wkBlocks(x), g = a.w.wkBlocks(x, 1); near(abSum(bl), abSum(g), .01, x.n); eq(stK(bl, 'work'), stK(g, 'work'), x.n + ': Intervalle'); eq([stK(g, 'stg'), stK(a.w.wkBlocks(x, 2), 'stg')], [0, 0], x.n + ': Zuordnung und Logbuch ohne'); }
  eq(stK(a.w.wkBlocks(AB.spr(75), 2), 'spr'), 6, 'Logbuch behält Sprints'); a.noErrors();
});

test('Steigerungen: .fit mit Namen, Zielbereich und richtiger Schleife; Pendeltag nur auf dem Hinweg', async () => {
  const a = await abApp(), f = stFit(a, ST.iv(15));
  eq(f.map(z => z.name), ['Einfahren', 'Steigerung', 'Locker', 'Steigerung', 'Locker', 'Intervall', 'Pause', '', 'Intervall', 'Ausfahren']);
  for (const x of [ST.iv(15), ST.iv(10), ST.v30, AB.an, ST.seq]) near(stMin(stFit(a, x)), x.m, .51, x.n + ': Dauer .fit');
  eq([f[1].dv, f[1].lo, f[1].hi], [60000, 1000 + Math.round(a.$('S.p.ftp') * .7), 1000 + a.$('S.p.ftp')]); eq([f[7].dur, f[7].dv], [6, 5], 'Schleife springt auf das erste Intervall');
  const q = {lbl:'Hinweg', m:75, iv:{...ST.iv(15).iv, pad:14}, st:'5×4'}, x = {...ST.iv(15), m:120, parts:[q, {lbl:'Rückweg', m:45, lo:45, hi:55, st:'Locker'}]}, bl = a.w.wkBlocks(x);
  eq([stK(bl, 'stg'), abSum(bl)], [2, 120 * 60], 'Pendeltag'); eq(bl[0].part, 'Hinweg'); eq(stFit(a, x, q).filter(z => z.name === 'Steigerung').length, 2); eq(stFit(a, x, x.parts[1]).length, 1);
  ok(/2 kurze/.test(a.w.wkStgTxt(x, q))); eq([a.w.wkStgTxt(x), a.w.wkStgTxt(x, x.parts[1])], ['', '']); a.noErrors();
});

test('Steigerungen: TSS, Text und Kennung der Einheit wie bisher; gefahrene Steigerungen zählen nicht als Intervalle', async () => {
  const a = await abApp(), segs = JSON.stringify(a.$('tssSegs')(ST.iv(15)));
  eq(JSON.parse(segs).reduce((s, q) => s + q[0], 0), ST.iv(15).m, 'TSS-Abschnitte unverändert');
  /* gespeicherte Einheit: Grafik zeigt die Steigerungen, gespeichert wird nichts Neues */
  const b = await wtApp(['R', 'VO2', 'B60', 'B60', 'B60', 'R', 'L240']), v = b.$('JSON.stringify(S.plan)'); b.page('week'); await b.tick(50); eq(b.$('JSON.stringify(S.plan)'), v); ok(b.$('S.plan.some(x => wkBlocks(x).some(q => q.k === "stg"))'));
  a.noErrors(); b.noErrors();
});

test('Steigerungen: Antippen, Vorlesetext Deutsch und Englisch, ohne Wattmesser kein Puls', async () => {
  const a = await abApp(), x = ST.iv(15); let t = abTipp(a, x, 1).mitte; ok(/^Steigerung 1\/2 · ab Min\. 8 · 1 Min\. · .*W · 70–100 % FTP · steigt von 70 auf 100 %$/.test(t), t);
  ok(a.w.wkSay(x).startsWith('Einheit 61 Minuten: 15 Minuten einfahren, darin 2 Steigerungen über je 1 Minute, 5 mal 4 Minuten'), a.w.wkSay(x)); ok(/darin eine Steigerung über 1 Minute, 5 mal/.test(a.w.wkSay(ST.iv(10))));
  a.$('S.p.noPwr = true; S.d.noPwr = true; S.p.lthr = 170'); t = abTipp(a, x, 1).mitte; ok(/am Ende etwa 7 von 10$/.test(t) && !/Puls|%/.test(t), t); a.$('S.p.noPwr = false; S.d.noPwr = false');
  await a.en(); ok(/15 minutes warm-up, including 2 build-ups of 1 minute each, 5 times/.test(a.w.wkSay(x)), a.w.wkSay(x)); ok(/^Build-up 1\/2/.test(abTipp(a, x, 1).mitte)); ok(/2 short build-ups/.test(a.w.wkStgTxt(x))); ok(/2 kurze/.test(a.w.wkStgTxt(x, null, true))); a.noErrors();
});

test('Steigerungen: Hinweis nur mit passendem Tag, Knopf öffnet ihn; Tipp t23 nur an Tagen mit harten Intervallen', async () => {
  const a = await wtApp(['R', 'B60', 'B60', 'B60', 'B60', 'R', 'L240']), D = "DYK.find(q => q[0] === 'wkstg')"; a.$('genWeek = () => S.plan.map(() => ({...REST}))'); eq(a.$(D + '[4]()'), false);
  a.$(`S.plan[4] = ${JSON.stringify(ST.iv(15))}; save()`); eq(a.$(D + '[4]()'), true); a.page('settings'); a.$(`dykGo(${D}[3])`); await a.tick(150); wtIst1(a, 4, 'Hinweis');
  ok(/2 kurze Steigerungen \(je 1 Min\./.test(a.w.wkStgTxt(a.$('S.plan[4]'))));
  const fit = t => { a.$(`S.plan[todayIdx()] = ${JSON.stringify(ST.iv(15, {t}))}`); return a.$("tipFit(TIPS.find(q => q[0] === 't23'), tipCtx(iso(0)))"); }; ok(fit('vo2') > 0 && fit('thr') > 0); eq(fit('sst'), -1, 'nicht vor Sweet Spot'); a.$(`S.plan[todayIdx()] = ${JSON.stringify(ST.iv(15, {m:45}))}`); eq(a.$("tipFit(TIPS.find(q => q[0] === 't23'), tipCtx(iso(0)))"), -1, 'nicht bei stark gekürztem Einfahren');
  const tx = a.$(D + '[1]'); await a.en(); ok(/^Before threshold and VO2max intervals/.test(a.w.trText(tx)), a.w.trText(tx)); a.noErrors();
});
