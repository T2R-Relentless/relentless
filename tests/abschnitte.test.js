/* F71: Sprints und Trittfrequenz als Abschnitte (27a-einheit-grafik.js: wkAbl, wkAblBl, wkIvTf). Regeln R1–R11 aus
   claude/fachregeln-f71-sprints-trittfrequenz-2026-12-22.md. Nutzt wtApp, wtBreit, wtMass und WT_U (woche-tage). */
R.file = 'abschnitte';
const AB = {
  spr:m => ({t:'base', n:'Grundlage mit Sprints', m, lo:56, hi:75, cad:'85–95 U/min, Sprints 110–130', st:'Zone 2, darin 2 Serien', tip:'Tipp'}),
  tf:m => ({t:'base', n:'Grundlage mit Trittfrequenz', m, lo:56, hi:75, cad:'90 U/min, Blöcke 105–115', st:'Zone 2, darin 5×2 Min.', tip:'Tipp'}),
  ka:{t:'sst', n:'Sweet Spot 4×10 Kraftausdauer', m:77, lo:88, hi:94, cad:'60–70 U/min in den Intervallen', st:'4 × 10', tip:'Tipp', iv:{reps:4, work:10, rest:4, lo:88, hi:94, wu:15, cd:10}},
  tw:{t:'sst', n:'Sweet Spot 3×15 Trittwechsel', m:80, lo:88, hi:93, cad:'Block 1: 85–95, Block 2: 65–75, Block 3: 100–105 U/min', st:'3 × 15', tip:'Tipp', iv:{reps:3, work:15, rest:5, lo:88, hi:93, wu:15, cd:10}},
  an:{t:'thr', n:'Over-Under mit Antritten 3×8', m:62, lo:115, hi:130, cad:'Antritte 100–110, dazwischen 85–95 U/min', st:'3 × 8', tip:'Tipp', iv:{sets:3, reps:5, work:.5, rest:1.5, rlo:88, rhi:93, lo:115, hi:130, sr:5, wu:15, cd:10}}
};
const abApp = async d => { const a = await boot(); makePlan(a, WT_D(d)); return a; };
const abSum = bl => bl.reduce((s, b) => s + b.d, 0);
/* Woche: Sprints, Trittfrequenz, Kraftausdauer, Trittwechsel, dazu übliche Einheiten */
const AB_W = () => [WT_U.R, AB.spr(75), AB.ka, AB.tf(60), AB.tw, WT_U.L240, WT_U.VO2];
async function abWoche(L){ const a = await wtApp(WT_W); a.$(`S.plan = ${JSON.stringify(L || AB_W())}; save(); render()`); wtRuhig(a); a.page('week'); await wtBreit(a); return a; }
/* Text nach dem Antippen des Blocks k */
function abTipp(a, x, k){
  const h = a.w.wkSvg(x), id = h.match(/data-wk="(wk\d+)"/)[1], d = a.w.document; d.getElementById('abT')?.remove(); d.body.insertAdjacentHTML('beforeend', `<div id="abT" style="width:340px">${h}</div>`);
  const g = a.$(`wkReg['${id}']`), svg = d.querySelector(`[data-wk="${id}"]`), r = svg.getBoundingClientRect(), geh = v => { a.w.wkTip({currentTarget:svg, clientX:r.left + v / 340 * r.width}, id); return d.getElementById(id + '-t').textContent; };
  return {mitte:geh((g.xs[k] + g.xs[k + 1]) / 2), geh, g};
}

test('Abschnitte: Summe genau die geplante Dauer, Reste nach Regel 2/3, Dauer, TSS und Typ unberührt, kein iv', async () => {
  const a = await abApp(), rest = {spr:{45:7, 60:17, 90:47, 120:77, 180:137}, tf:{45:8, 60:18, 90:48, 120:78, 180:138}};
  for (const k of ['spr', 'tf']) for (const m of [45, 60, 90, 120, 180, 59, 77.5]) {
    const x = AB[k](m), vor = JSON.stringify(x), t0 = a.$('tss')({...x, n:'Grundlage Z2'}), bl = a.w.wkBlocks(x), nm = k + ' ' + m;
    eq(abSum(bl), m * 60, nm + ': Summe'); eq(JSON.stringify(x), vor, nm + ': Einheit unverändert, kein iv'); eq(a.$('tss')(x), t0, nm + ': TSS wie gleichmäßig');
    eq(bl[0].d, (m < 60 ? 15 : 20) * 60, nm + ': vorweg'); if (rest[k][m]) eq(bl[bl.length - 1].d, rest[k][m] * 60, nm + ': Rest');
    eq(bl.filter(b => b.k === k).length, k === 'spr' ? 6 : 5, nm + ': Anzahl');
  }
  const s = a.w.wkBlocks(AB.spr(60)); eq(s.map(b => b.d), [1200, 10, 180, 10, 180, 10, 600, 10, 180, 10, 180, 10, 1020]);
  ok(s.filter(b => b.k === 'spr').every(b => b.a === 150 && b.b === 150 && b.lo === 150 && b.hi === 150 && b.cad === '110–130 U/min'), 'Sprint: Höhe 150 %, 110–130'); ok(s.filter(b => b.k === 'rest').every(b => b.lo === 40 && b.hi === 55), 'Pausen');
  eq(a.$('wkZoneSec')(s), [720, 2820, 0, 0, 0, 60], 'Zonen: 12 Min. Z1, 1 Min. Z6, Rest Z2');
  const t = a.w.wkBlocks(AB.tf(60)); eq(t.map(b => b.d), [1200, 120, 180, 120, 180, 120, 180, 120, 180, 120, 1080]); ok(t.every(b => b.lo === 56 && b.hi === 75 && b.a === 65.5), 'gleiche Leistung, gleiche Höhe'); eq(a.$('wkZoneSec')(t), [0, 3600, 0, 0, 0, 0], 'alles Z2');
  a.noErrors();
});

test('Gleichmäßig bleiben: Namen mit Zusatz, unter 45 Min., Pendeltag, hartes Finale, über 76 %, Lauf; Variante und Long Ride mit Trittfrequenz haben Abschnitte', async () => {
  const a = await abApp(), F = x => a.w.wkBlocks(x), nein = (x, m) => { ok(!F(x).some(b => b.k === 'spr' || b.k === 'tf'), m); eq(a.$('wkAbl')(x), null, m); };
  for (const k of ['spr', 'tf']) { const x = AB[k](60);
    for (const z of [' (kürzer)', ' (reduziert)', ' (gekürzt)', ' (kurz)', ' (locker)', ' + Grundlage Z2']) { nein({...x, n:x.n + z}, x.n + z); eq(F({...x, n:x.n + z}).length, 1, 'ein Block: ' + z); }
    nein(AB[k](44), '44 Min.'); eq(F(AB[k](44)).length, 1); nein({...x, parts:[{lbl:'Hinweg', m:30}, {lbl:'Rückweg', m:30}]}, 'Hin- und Rückweg'); nein({...x, hi:80}, 'über 76 %'); nein({...x, t:'rec'}, 'Rekom'); nein({...x, nb:1}, 'Lauf'); }
  const L = {...AB.tf(120), t:'long', n:'Long Ride, mit Trittfrequenz'}; eq(a.$('wkAbl')(L), 'tf', 'Long Ride'); nein({...L, fin:{reps:2, work:10, rest:5, lo:88, hi:94}}, 'hartes Finale');
  eq(a.$('wkAbl')({...AB.tf(60), n:'Grundlage, mit Trittfrequenz'}), 'tf', 'Variante'); nein({...AB.tf(60), n:'Rekom, mit hoher Trittfrequenz'}, 'andere Variante');
  /* wie in echten Plänen und nach dem Speichern im Logbuch */
  const P = a.$('Array.from({length:20}, (_, w) => genWeek(S.p, w + 1)).flat()').filter(x => /^Grundlage mit (Sprints|Trittfrequenz)$/.test(x.n) && x.m >= 45); ok(P.length > 1, 'Einheiten im Plan: ' + P.length);
  P.forEach(x => { ok(a.$('wkAbl')(x), x.n + ' ' + x.m); eq(abSum(F(x)), x.m * 60); eq(F(a.w.lbUnit(x)).map(b => [b.d, b.k, b.cad]), F(x).map(b => [b.d, b.k, b.cad]), 'Logbuch'); });
  a.noErrors();
});

test('Kraftausdauer, Trittwechsel und Antritte: Trittfrequenz je Block, Aufbau unverändert, auch nach dem Logbuch', async () => {
  const a = await abApp(), W = x => a.w.wkBlocks(x).filter(b => b.k === 'work');
  for (const f of [x => x, x => a.w.lbUnit(x)]) {
    eq(W(f(AB.ka)).map(b => [b.cad, b.tfm]), Array(4).fill(['60–70 U/min', 'niedrig'])); eq(W(f(AB.tw)).map(b => [b.cad, b.tfm || '']), [['85–95 U/min', ''], ['65–75 U/min', 'niedrig'], ['100–105 U/min', 'hoch']]);
    const o = a.w.wkBlocks(f(AB.an)); ok(o.filter(b => b.k === 'work').every(b => b.cad === '100–110 U/min' && !b.tfm) && o.filter(b => b.k === 'under').every(b => b.cad === '85–95 U/min' && !b.tfm), 'Antritte ohne Streifen');
  }
  for (const x of [AB.ka, AB.tw, AB.an]) { const G = L => L.map(b => [b.d, b.a, b.b, b.lo, b.hi, b.k]); eq(G(a.w.wkBlocks(x)), G(a.w.wkBlocks({...x, cad:'90 U/min'})), x.n + ': gleicher Aufbau'); }
  ok(!W({...AB.tw, n:'Sweet Spot 3×15 Trittwechsel, draußen', cad:'75–85 U/min'}).some(b => b.tfm), 'andere Trittfrequenz: keine Streifen');
  for (const x of [AB.spr(75), AB.tf(60)]) { const G = q => a.w.wkBlocks(q).map(b => [b.d, b.lo, b.hi, b.k, b.cad || '']); eq(G(a.w.lbUnit(x)), G(x), x.n + ': im Logbuch gleich'); }
  a.noErrors();
});

test('Passwert mfZoneSim: rechnet mit dem gleichmäßigen Block, vorher = nachher', async () => {
  const a = await abApp(), M = a.$('mfZoneSim'), ftp = 250;
  for (const P of [Array(3600).fill(160), Array.from({length:3600}, (_, i) => i % 600 < 400 ? 170 : 110)]) for (const k of ['spr', 'tf']) for (const m of [45, 60, 90]) {
    const v = M(AB[k](m), P, ftp); ok(v != null); eq(v, M({...AB[k](m), n:'Grundlage Z2'}, P, ftp), k + ' ' + m); }
  eq(M(AB.spr(60), Array(3600).fill(160), ftp), 1, 'locker durchgefahren: keine Abweichung'); a.noErrors();
});

test('Woche: Sprint mindestens 1 px breit, Streifen an der Oberkante, übrige Profile gleich hoch, Legende nur mit Streifen', async () => {
  const a = await abWoche(), H = i => wtZ(a)[i].querySelector('.wt-pf svg').getBoundingClientRect().height, leg = () => { const e = wtD(a).querySelector('#fx-wkd .wk-leg'); return e ? e.textContent : null; };
  try {
    wtMass(a, 'Abschnitte'); eq(leg(), 'Streifen: schnell treten langsam treten'); const h = [2, 4, 5, 6].map(H);
    eq(wtD(a).querySelectorAll('.wt-row .wk-tf').length, 4 + 5 + 2, 'Streifen'); ok(wtD(a).getElementById('app').scrollWidth <= 375, 'nichts ragt hinaus');
    a.$(`S.plan[1] = ${JSON.stringify(WT_U.B60)}; S.plan[3] = ${JSON.stringify(WT_U.B60)}; render()`); eq([2, 4, 5, 6].map(H), h, 'andere Tage unverändert');
    a.$(`S.plan = ${JSON.stringify([WT_U.R, AB.spr(120), WT_U.R, AB.tf(180), WT_U.R, WT_U.R, WT_U.R])}; render()`); wtMass(a, 'lange Einheiten'); eq(leg(), 'Streifen: schnell treten');
    a.$(`S.plan = ${JSON.stringify([WT_U.R, AB.spr(60), WT_U.R, AB.ka, WT_U.R, WT_U.R, WT_U.R])}; render()`); eq(leg(), 'Streifen: langsam treten');
    a.$(`S.plan = ${JSON.stringify([WT_U.R, AB.spr(60), WT_U.B60, WT_U.SST, WT_U.R, WT_U.R, WT_U.R])}; render()`); eq(leg(), null, 'Sprints brauchen keine Legende');
  } finally { wtBreitZu(a); }
  a.noErrors();
});

test('Tageskarte: Legende unter der Grafik, Antippen nennt Dauer, Ziel und Trittfrequenz, Sprint nie mit Prozent oder Watt, Finger rastet am Strich ein', async () => {
  const a = await abWoche(); try {
    const leg = i => { a.tag(i); const e = wtD(a).querySelector('#fx-wkt .wk-leg'); return e ? e.textContent : ''; };
    eq([1, 2, 3, 4, 5].map(leg), ['', 'Streifen: langsam treten', 'Streifen: schnell treten', 'Streifen: schnell treten langsam treten', '']);
  } finally { wtBreitZu(a); }
  const s = abTipp(a, AB.spr(90), 3); eq(s.mitte.replace(/ · Block zur.*$/, ''), 'Sprint 2/3 · Serie 1/2 · ab Min. 23 · 10 Sek. · maximal, ohne Wattziel · Trittfrequenz 110–130 U/min');
  ok(/^Sprint 2\/3/.test(s.geh(s.g.xs[3] - 2)) && /^Locker/.test(s.geh((s.g.xs[2] + s.g.xs[3]) / 2)), 'daneben: Sprint, Mitte der Pause: Pause');
  const lang = abTipp(a, AB.spr(180), 2); ok(/^Locker/.test(lang.mitte), 'Pause auch bei 180 Min. erreichbar: ' + lang.mitte);
  ok(/^Schnell treten 1\/5 · ab Min\. 20 · 2 Min\. · 140–188 W · 56–75 % FTP · Trittfrequenz 105–115 U\/min$/.test(abTipp(a, AB.tf(60), 1).mitte), abTipp(a, AB.tf(60), 1).mitte); ok(/Trittfrequenz 85–95 U\/min$/.test(abTipp(a, AB.tf(60), 2).mitte), 'dazwischen');
  ok(/Trittfrequenz 60–70 U\/min$/.test(abTipp(a, AB.ka, 1).mitte), abTipp(a, AB.ka, 1).mitte); ok(/Trittfrequenz 65–75 U\/min$/.test(abTipp(a, AB.tw, 3).mitte)); a.noErrors();
});

test('Vorlesen: Sprints, Trittfrequenz, Kraftausdauer, Trittwechsel und Antritte, Deutsch und Englisch; Antippen Englisch', async () => {
  const a = await abApp(), S = a.w.wkSay;
  eq(S(AB.spr(60)), 'Einheit 60 Minuten: 20 Minuten gleichmäßig bei 56 bis 75 Prozent FTP mit 85 bis 95 Umdrehungen pro Minute, 2 Serien mit je 3 Sprints über 10 Sekunden, maximal, ohne Wattziel, mit 110 bis 130 Umdrehungen pro Minute, zwischen den Sprints 3 Minuten ganz locker, zwischen den Serien 10 Minuten in Zone 2, 17 Minuten gleichmäßig bei 56 bis 75 Prozent FTP mit 85 bis 95 Umdrehungen pro Minute');
  ok(/5 mal 2 Minuten schnell treten mit 105 bis 115 Umdrehungen pro Minute bei 56 bis 75 Prozent FTP, dazwischen 3 Minuten mit 85 bis 95 Umdrehungen pro Minute, 18 Minuten/.test(S(AB.tf(60))), S(AB.tf(60)));
  ok(/4 mal 10 Minuten bei 88 bis 94 Prozent FTP mit 4 Minuten Pause, mit 60 bis 70 Umdrehungen pro Minute/.test(S(AB.ka)), S(AB.ka)); ok(/3 mal 15 Minuten .*Trittfrequenz je Block: 85 bis 95, 65 bis 75, 100 bis 105 Umdrehungen/.test(S(AB.tw)), S(AB.tw)); ok(/im Antritt mit 100 bis 110 Umdrehungen pro Minute, dazwischen 85 bis 95/.test(S(AB.an)), S(AB.an));
  await a.en(); const E = [AB.spr(60), AB.tf(60), AB.ka, AB.tw, AB.an].map(x => S(x)); E.forEach(t => ok(!/[äöüß]| mit | bis |Minuten|Trittfrequenz|locker/.test(t), t));
  ok(/2 sets of 3 sprints of 10 seconds, all-out, no power target, at 110 to 130 revolutions per minute/.test(E[0]), E[0]);
  eq(abTipp(a, AB.spr(90), 1).mitte.replace(/ · drawn wider.*$/, ''), 'Sprint 1/3 · set 1/2 · from min 20 · 10 sec · all-out, no power target · cadence 110–130 rpm'); ok(/^Fast pedalling 1\/5 · .*cadence 105–115 rpm$/.test(abTipp(a, AB.tf(60), 1).mitte));
  ok(/Stripes:.*pedal fast.*pedal slowly/.test(a.w.wkSvg(AB.tw)), 'Legende'); a.noErrors();
});

test('Ohne Leistungsmesser: Sprints nach Gefühl ohne Puls, Trittfrequenzblöcke mit Hinweis zum Puls', async () => {
  const a = await abApp({noPwr:true, lthr:165}), s = abTipp(a, AB.spr(60), 1).mitte, t = abTipp(a, AB.tf(60), 1).mitte;
  ok(/maximal, nach Gefühl/.test(s) && !/Puls|%|Watt/.test(s), s); ok(/Puls \d+–\d+ .*Puls darf etwas steigen, das Gefühl bleibt locker · Trittfrequenz 105–115/.test(t), t); ok(!/darf etwas steigen/.test(abTipp(a, AB.tf(60), 0).mitte), 'nur an den Blöcken'); a.noErrors();
});

/* ---------- Etappe B: Wegfall, Pendeln, Export, Bewertung ---------- */
const AB_WEG = /Sprint|5×2|105–115|110–130|Trittfrequenz/;
/* keine Reste des Ablaufs in Name, Text, Tipp und Trittfrequenz; Typ und Bereich bleiben */
const abFrei = (x, m) => { ok(!AB_WEG.test([x.n, x.st, x.tip, x.cad].join(' | ')), m + ': ' + [x.n, x.st, x.tip, x.cad].join(' | ')); ok(!x.iv, m + ': kein iv'); };
const abCw = async (x, i) => { const a = await cwApp(); a.$(`S.plan[${i}] = ${JSON.stringify(x)}; save(); render()`); return a; };

test('Wegfall bei Müdigkeit und Entlastung: Befinden, Puls-Hinweis, „reduziert“, „gekürzt“, Keine Lust – Name und Text ohne Sprints und Trittfrequenz, auch ab 45 Min.; Original bleibt', async () => {
  const a = await wtApp(['R', 'B60', 'B60', 'B60', 'B60', 'R', 'L240']);
  for (const x of [AB.spr(90), AB.tf(90)]) {
    const set = () => a.$(`S.plan[3] = ${JSON.stringify(x)}; S.done = {}; S.p.extra = {}; save()`), P = () => a.$('S.plan[3]');
    set(); a.$("feelDay(3, 'tired')"); abFrei(P(), 'müde'); eq([P().n, P().m, P().t, P().orig.n], ['Grundlage Z2 (kürzer)', 70, 'base', x.n], 'müde');
    set(); a.$('coHrEase(3, 1)'); abFrei(P(), 'Puls'); eq(P().n, 'Grundlage Z2 (kürzer)');
    const r = a.w.exeSoftOf(x).x; abFrei(r, 'reduziert'); eq([r.n, r.m], ['Grundlage Z2 (reduziert)', 70]); ok(/Reduziert: etwa ein Viertel/.test(r.st));
    const k = a.w.coAwMini(x, {_i:{}}).y; abFrei(k, 'Keine Lust'); eq([k.n, k.m], ['Grundlage Z2 (kurz)', 45]);
    set(); a.$('xrWeekTss = () => ({planned:200, act:400})'); const e = a.w.exeExtra({id:'xx', ts:'2026-11-10T08:00:00', day:'2026-11-10', n:'Runde', sec:7200, km:60, hm:0, tss:90, np:0, est:true}, null, null), L = JSON.parse(JSON.stringify(e.prop)), U = []; (function s(o){ if (o && typeof o === 'object') { if (/\(gekürzt\)$/.test(o.n || '')) U.push(o); else Object.values(o).forEach(s); } })(L);
    ok(U.length >= 1, 'Vorschlag da'); U.forEach(u => { abFrei(u, 'gekürzt'); eq(u.n, 'Grundlage Z2 (gekürzt)'); });
  }
  const v = {...AB.tf(150), t:'long', n:'Long Ride, mit Trittfrequenz', st:'Gleiche Grundlage, darin 5×2 Min. mit 105–115 U/min', tip:'T Wiedereinstieg nach der Pause: weniger Umfang.'}; a.$(`S.plan[4] = ${JSON.stringify(v)}; coHrEase(4, 1)`); abFrei(a.$('S.plan[4]'), 'Long Ride'); eq(a.$('S.plan[4].n'), 'Long Ride (kürzer)'); ok(/Wiedereinstieg nach der Pause/.test(a.$('S.plan[4].tip')), 'Wiedereinstieg bleibt im Tipp');
  eq(a.w.wkAblWeg(WT_U.SST), WT_U.SST, 'andere Einheiten unverändert'); a.noErrors();
});

test('Nur aus Zeitgründen gekürzt: ab 45 Min. bleibt der Ablauf, darunter „Grundlage Z2“ – Kürzen-Knopf, Coach, Zyklus und Wochenbudget des Generators', async () => {
  const a = await wtApp(['R', 'B60', 'B60', 'B60', 'B60', 'R', 'L240']), cut = x => { a.$(`S.plan[3] = ${JSON.stringify(x)}; cutDay(3)`); return a.$('S.plan[3]'); };
  for (const x of [AB.spr(90), AB.tf(90)]) { const y = cut(x); eq([y.n, y.m], [x.n, 65]); ok(a.$('wkAbl')(y), 'Abschnitte bleiben'); const z = cut({...x, m:60}); eq([z.n, z.m], ['Grundlage Z2', 40]); abFrei(z, 'Kürzen'); ok(/Auf die gekürzte Dauer angepasst/.test(z.st)); }
  const L = cut({...AB.tf(60), t:'long', n:'Long Ride, mit Trittfrequenz'}); eq([L.n, L.m], ['Long Ride', 40]); abFrei(L, 'Long Ride');
  for (const x of [AB.spr(90), AB.tf(90)]) { const b = await abCw(x, 3), p = m => cwP(b, cwA('kuerzen', 'diese:Do', '', m)); let r = p(60); ok(r.ok, r.grund); eq([r.ex.y.n, r.ex.y.m], [x.n, 60]); r = p(30); ok(r.ok, r.grund); eq([r.ex.y.n, r.ex.y.m], ['Grundlage Z2', 30]); abFrei(r.ex.y, 'Coach'); }
  eq(a.w.vaBuild({...WT_U.B60, m:40}, a.$("VA_LIB.base.find(q => q.k === 'base-cad')"), 'base'), null, 'Variante erst ab 45 Min.');
  /* Zyklus: die harte Einheit tauscht mit der Grundlage, die am kurzen Tag gekürzt wird */
  for (const [c, n, m] of [[30, 'Grundlage Z2', 30], [60, 'Grundlage mit Sprints', 60]]) {
    const z = a.$(`(() => { const p = {...S.p, sex:'f', cycMode:'track', cycSym:'mens', cycLast:'2027-01-04', start:'2026-12-28', perDay:true, dayMin:[${c}, 600, 600, 600, 600, 600, 600]}, R = {...REST}; return applyCyc([${JSON.stringify(WT_U.SST)}, R, R, ${JSON.stringify(AB.spr(90))}, R, R, R], p, 2); })()`);
    ok(z[0].cycMoved, 'Zyklus: getauscht'); eq([z[0].n, z[0].m], [n, m], 'Zyklus'); if (m < 45) abFrei(z[0], 'Zyklus');
  }
  /* Generator: das Wochenbudget (fitBudget) kürzt Grundlage bis 30 Min.; Dauer, Leistung und Typ wie bisher, nur der Name passt dazu */
  const q = a.w.fitBudget([AB.spr(60), {...WT_U.L240, m:120}], {hours:2.5}); eq([q[0].n, q[0].m, q[0].t, q[0].hi], ['Grundlage Z2', 30, 'base', 75]); abFrei(q[0], 'Wochenbudget'); ok(/Wochenzeit gekürzt/.test(q[0].st));
  let n = 0; for (const d of [{}, {hours:4}, {hours:12}, {goal:'ftp'}, {goal:'fitness', ffocus:'endur'}, {eventDate:'2027-07-10', ftp:280, hours:10, dist:180, hm:2500}]) { const b = await abApp(d); b.$('Array.from({length:phases(S.p).slice(-1)[0].to}, (_, w) => genWeek(S.p, w + 1)).flat()').forEach(x => { if (/Sprints$|mit Trittfrequenz$/.test(x.n) && x.t === 'base') { n++; ok(x.m >= 45, x.n + ' ' + x.m); } }); }
  ok(n > 10, 'Einheiten geprüft: ' + n); a.noErrors();
});

test('Pendeln: Hin- und Rückweg ohne Sprints, nach dem Ausschalten sind sie zurück; müde am Pendeltag auch im Rollen-Export keine', async () => {
  const K = {commuter:true, commute:[false, false, false, false, false, false, false], commuteMin:30};
  for (const x of [AB.spr(75), AB.tf(75)]) {
    const a = await wtApp(['R', 'B60', 'B60', 'B60', 'B60', 'R', 'L240'], K), P = () => a.$('S.plan[3]'); a.$(`S.plan[3] = ${JSON.stringify(x)}; save(); toggleCom(3)`);
    eq([P().n, P().parts.length, P().cad, P().unsplit.n], ['Grundlage Z2', 2, '85–95 U/min', x.n]); abFrei(P(), 'Pendeltag'); ok(!AB_WEG.test(JSON.stringify(P().parts)), 'Teile'); eq(a.w.wkBlocks(P()).map(b => b.k), ['steady', 'steady'], 'gleichmäßig');
    a.$('toggleCom(3)'); eq([P().n, P().st, P().m], [x.n, x.st, 75], 'wieder am Stück'); ok(a.$('wkAbl')(P()));
    a.$("toggleCom(3); feelDay(3, 'tired')"); abFrei(P(), 'müde am Pendeltag'); eq(P().unsplit.n, 'Grundlage Z2', 'Rolle ohne Sprints'); a.noErrors();
  }
});

/* .fit: Schritte (Nachricht 27) aus der Datei zurücklesen */
function abFit(b){
  const o = [], u32 = i => (b[i] | b[i + 1] << 8 | b[i + 2] << 16 | b[i + 3] << 24) >>> 0; let i = 14; const L = {};
  while (i < b.length - 2) { const h = b[i++]; if (h & 0x40) { const n = b[i + 4], f = []; for (let k = 0; k < n; k++) f.push([b[i + 5 + 3 * k], b[i + 6 + 3 * k]]); L[h & 15] = {num:b[i + 2] | b[i + 3] << 8, f}; i += 5 + 3 * n; }
    else { const d = L[h & 15], v = {}; d.f.forEach(([id, sz]) => { v[id] = sz === 16 ? String.fromCharCode(...b.slice(i, i + 16)).replace(/\0.*$/, '') : sz === 4 ? u32(i) : sz === 2 ? b[i] | b[i + 1] << 8 : b[i]; i += sz; }); if (d.num === 27) o.push({name:v[0], dur:v[1], dv:v[2], tt:v[3], lo:v[5], hi:v[6], it:v[7], n:v[4]}); } }
  return o;
}
test('Export .fit: Schritte wie in der Grafik, Sprint 10 Sek. mit offenem Ziel, Trittfrequenz im Namen, Summe = Dauer, Prüfsumme; auch im Wochenpaket', async () => {
  const a = await abApp(), p = a.$('S.p'), F = x => { const b = a.w.fitBytes('Test', a.w.fitSteps(p, x, null)); eq(a.w.fitCrc(b), 0, 'Prüfsumme'); return abFit(b); };
  for (const m of [45, 60, 75, 90, 120]) for (const k of ['spr', 'tf']) { const s = F(AB[k](m)); eq(s.reduce((q, z) => q + z.dv, 0), m * 60000, k + ' ' + m); ok(s.every(z => z.dur === 0 && z.name.length > 0 && z.name.length <= 15)); }
  const s = F(AB.spr(75)); eq(s.map(z => z.name), ['TF 85-95', 'Sprint maximal', 'Pause', 'Sprint maximal', 'Pause', 'Sprint maximal', 'TF 85-95', 'Sprint maximal', 'Pause', 'Sprint maximal', 'Pause', 'Sprint maximal', 'TF 85-95']);
  s.filter(z => /Sprint/.test(z.name)).forEach(z => eq([z.dv, z.tt, z.lo, z.hi], [10000, 2, 0, 0], 'offenes Ziel')); eq([s[2].tt, s[2].lo, s[2].hi, s[2].it], [4, 1100, 1138, 1], 'Pause 40–55 %'); eq([s[0].lo, s[0].hi], [1140, 1188], 'Zone 2: 56–75 %');
  const t = F(AB.tf(60)); eq(t.map(z => z.name), ['TF 85-95', ...Array(5).fill(['TF 105-115', 'TF 85-95']).flat()]); ok(t.every(z => z.tt === 4 && z.lo === 1140), 'gleiche Leistung');
  const tot = L => { let q = 0; L.forEach((z, i) => { if (z.dur === 6) q += (z.tt === 2 ? 0 : 0) + (a.w.fitSteps(p, L.x, null)[i].tv - 1) * L.slice(z.dv, i).reduce((e, y) => e + y.dv, 0); else q += z.dv; }); return q / 60000; };
  for (const x of [AB.ka, AB.tw, AB.an]) { const L = F(x); L.x = x; near(tot(L), x.m, .01, x.n + ': Dauer'); }
  eq(F(AB.tw).map(z => z.name), ['Einfahren', 'TF 85-95', 'Pause', 'TF 65-75', 'Pause', 'TF 100-105', 'Ausfahren'], 'Trittwechsel ohne Schleife'); ok(F(AB.ka).some(z => z.dur === 6) && F(AB.ka).filter(z => /^TF/.test(z.name)).every(z => z.name === 'TF 60-70'), 'Kraftausdauer mit Schleife'); ok(F(AB.an).some(z => z.name === 'TF 100-110') && F(AB.an).some(z => z.name === 'TF 85-95'), 'Antritte');
  eq(F(WT_U.SST).map(z => z.name), ['Einfahren', 'Intervall', 'Pause', '', 'Intervall', 'Ausfahren'], 'andere Einheiten wie bisher'); eq(F({...AB.spr(60), n:'Grundlage mit Sprints (reduziert)'}).length, 1, 'reduziert: ein Schritt');
  const b = await wtApp(['R', 'B60', 'B60', 'B60', 'B60', 'R', 'L240']); b.$(`S.plan[4] = ${JSON.stringify(AB.spr(60))}; save()`); await b.$('fwExport(S.wk)'); await b.tick(30); const z = b.w.__downloads.pop(), tx = new TextDecoder('latin1').decode(await z.blob.arrayBuffer()); eq((tx.match(/Sprint maximal/g) || []).length, 6, 'Wochenpaket'); a.noErrors(); b.noErrors();
});

test('Export .zwo: 6 × FreeRide 10 Sek., Rest mit Leistung, Summe = Dauer; Pendeltag für die Rolle mit passendem Namen', async () => {
  const a = await abApp(), p = a.$('S.p'), Z = x => [...new DOMParser().parseFromString(a.w.zwoXml(p, x, null, 'T'), 'application/xml').querySelector('workout').children], D = L => L.reduce((s, e) => s + +e.getAttribute('Duration'), 0);
  for (const m of [45, 75, 120]) { const s = Z(AB.spr(m)), f = s.filter(e => e.tagName === 'FreeRide'); eq([f.length, D(f), D(s)], [6, 60, m * 60], 'Sprints ' + m); ok(f.every(e => e.getAttributeNames().join() === 'Duration'), 'ohne Wattziel'); const t = Z(AB.tf(m)); eq([t.length, D(t)], [11, m * 60]); ok(t.every(e => e.tagName === 'SteadyState' && e.getAttribute('Power') === '0.66' && !e.hasAttribute('Cadence'))); }
  eq(Z(WT_U.B60).length, 1, 'normale Grundlage');
  const b = await wtApp(['R', 'B60', 'B60', 'B60', 'B60', 'R', 'L240'], {commuter:true, commute:Array(7).fill(false), commuteMin:30}); b.$(`S.plan[3] = ${JSON.stringify(AB.spr(75))}; toggleCom(3); viewPlan = S.plan; exportFit(3, -1, 'zwo')`); await b.tick(30); const t = await b.w.__downloads.pop().blob.text(); ok(/<name>Grundlage mit Sprints<\/name>/.test(t) && (t.match(/<FreeRide/g) || []).length === 6, 'Rolle'); a.noErrors(); b.noErrors();
});

/* Fahrt nach Abschnitten: Leistung je Block in % FTP (Sprints sp, Rest z2, Pausen 48) */
const abFahrt = (a, x, sp, z2) => a.w.wkBlocks({...x}).flatMap(b => Array(b.d).fill(Math.round(250 * (b.k === 'spr' ? sp : b.k === 'rest' ? 48 : z2) / 100)));
function abEval(a, x, v){ const s = a.w.summarize(a.w.parseTCX(xml(a, tcx(v.length + 1, i => v[Math.min(i, v.length - 1)]))), 'f.tcx'), e = a.w.exeEval(x, s, v, 250, null); return {e, fb:a.w.exeFb(e), np:s.np}; }
test('Bewertung: richtig gefahrene Sprints (400 % FTP) bei 45/60/90 Min. sind „ok“ ohne Spitzen-Tipp und ohne Zählung; zu schnell bleibt „over“; andere Einheiten wie bisher', async () => {
  const a = await abApp(), T = r => JSON.stringify([r.e.msgs, r.fb]);
  for (const m of [45, 60, 90]) {
    const x = AB.spr(m), v = abFahrt(a, x, 400, 68), r = abEval(a, x, v), g = abEval(a, {...x, n:'Grundlage Z2'}, v);
    ok(r.np / 250 > .7875, m + ': NP über dem alten Limit: ' + Math.round(r.np / 2.5)); eq(g.e.verdict, 'over', m + ': als normale Grundlage weiter zu schnell');
    eq(r.e.verdict, 'ok', m + ': richtig gefahren'); ok(r.e.score >= 85, 'Punkte ' + r.e.score); ok(/Die Intensität passt: Ohne die Sprints im Schnitt \d+ W \(6\d % FTP\), Ziel 56–75 %\./.test(T(r)), T(r)); ok(!/Leistungsspitzen|von 6|\d Sprints/.test(T(r)), 'kein Spitzen-Tipp, keine Zählung');
    const o = abEval(a, x, abFahrt(a, x, 68, 68)); eq([o.e.verdict, o.e.score], ['ok', r.e.score], 'ausgelassene Sprints: gleiche Punkte'); ok(!/Leistungsspitzen|Sprints? (fehl|ausgel)/.test(T(o)), T(o));
    const s = abEval(a, x, abFahrt(a, x, 400, 88)); eq(s.e.verdict, 'over', m + ': insgesamt zu schnell'); ok(/zu schnell unterwegs: Ohne die Sprints im Schnitt \d+ W/.test(T(s)) && !/Leistungsspitzen/.test(T(s)), T(s));
  }
  const b = WT_U.B60, n = abEval(a, b, Array(3600).fill(165)); eq(n.e.verdict, 'ok'); ok(/Die Intensität passt: Normalized Power 165 W/.test(T(n)) && /Keine Leistungsspitzen/.test(T(n)), 'normale Grundlage unverändert');
  const x = AB.spr(45), r = abEval(a, x, abFahrt(a, x, 400, 72)); ok(r.np / 250 >= .85, 'NP ' + r.np);
  await a.en(); for (const v of [68, 88]) abEval(a, x, abFahrt(a, x, 400, v)).e.msgs.forEach(t => ok(!/Sprints im Schnitt|Ziel /.test(a.w.trText(t)), a.w.trText(t))); a.noErrors();
  /* der Coach stuft den Vortag nicht als hart ein (R9) */
  const c = await wtApp(WT_W), G = q => { c.$(`S.plan[1] = ${JSON.stringify(x)}; S.done = {1:true}; S.p.exe = {[S.wk + '-1']:${JSON.stringify(q)}}`); return c.$('coYesterday()'); };
  const c1 = G(r.e), c2 = G({...r.e, x:{...r.e.x, n:'Grundlage Z2'}}); ok(c1 && c1.hard !== 'hard', 'locker: ' + (c1 && c1.hard)); eq(c2.hard, 'hard', 'Gegenprobe'); c.noErrors();
});

test('Texte und Hinweis: neue Texte vollständig englisch, alte weiter übersetzt; Hinweis „wkabl“ nur mit passendem Tag, Knopf öffnet ihn; Neuigkeiten 275', async () => {
  const a = await wtApp(['R', 'B60', 'B60', 'B60', 'B60', 'R', 'L240']), D = "DYK.find(q => q[0] === 'wkabl')"; a.$('genWeek = () => S.plan.map(() => ({...REST}))'); eq(a.$(D + '[4]()'), false, 'ohne Tag kein Hinweis');
  a.$(`S.plan[4] = ${JSON.stringify(AB.spr(60))}; save()`); eq(a.$(D + '[4]()'), true); a.page('settings'); a.$(`dykGo(${D}[3])`); await a.tick(150); wtIst1(a, 4, 'Hinweis'); ok(wtD(a).activeElement.classList.contains('wt-gk'), 'Fokus auf der Grafik'); eq(a.$('WN_DATA[275][0].go'), 'fn:wtDykAbl'); ok(a.$('APP_VERSION') >= 275);
  const b = await abApp(), U = b.$('Array.from({length:20}, (_, w) => genWeek(S.p, w + 1)).flat()').filter(x => /^Grundlage mit (Sprints|Trittfrequenz)$/.test(x.n)), u = k => U.find(x => x.n.endsWith(k)); await b.en(); const E = [u('Sprints'), u('Trittfrequenz')].flatMap(x => [x.st, x.tip, x.cad]).concat(b.$(D + '[1]'));
  E.push('Zone 2, darin 2 Serien à 3×10 Sek. Maximalsprint aus dem Rollen, dazwischen je 3 Min. ganz locker, zwischen den Serien 10 Min. Zone 2. Die Sprints kurz und explosiv, nie müde sprinten.', '90 U/min, Blöcke 105–115');
  E.forEach(t => ok(!/[äöüß]|U\/min| und | mit /.test(b.w.trText(t)), b.w.trText(t))); ok(/10 sec from a rolling start: all-out, no power target/.test(b.w.trText(E[0])), b.w.trText(E[0])); a.noErrors(); b.noErrors();
});

/* ---------- Korrekturrunde: gespeicherte Änderungen aus Version 273, zwei Einheiten an einem Tag, Anzeige ---------- */
/* Woche mit Tagen, die seit F71 „Grundlage Z2“ heißen: Do vom Wochenbudget auf 30 Min. gekürzt, Fr Pendeltag. Mo mit demselben alten Namen wie Do. */
const AB_K = {commuter:true, commute:Array(7).fill(false), commuteMin:30}, abSig = (n, m) => JSON.stringify(['base', m, n, 56, 75]), AB_SP = abSig('Grundlage mit Sprints', 60), AB_TF = abSig('Grundlage mit Trittfrequenz', 30);
async function abAlt(ops){
  const a = await wtApp(['R', 'B60', 'B60', 'B60', 'B60', 'R', 'L240'], AB_K);
  a.$(`window.__q = [${JSON.stringify(AB.tf(90))}, ${JSON.stringify(WT_U.B60)}, ${JSON.stringify(WT_U.SST)}, fitBudget([${JSON.stringify(AB.tf(45))}], {hours:.5})[0], splitComDay(S.p, ${JSON.stringify(AB.spr(60))}, 4), {...REST}, ${JSON.stringify(WT_U.L240)}]; genWeekCore = () => JSON.parse(JSON.stringify(window.__q))`);
  eq(a.$('__q').map(x => [x.n, x.m]).slice(3, 5), [['Grundlage Z2', 30], ['Grundlage Z2', 60]], 'neue Namen'); if (ops) a.$(`S.ov = {2:{off:{}, com:{}, ops:${JSON.stringify(ops)}}}; save()`); return a;
}
test('Update von 273: gespeicherte Verschiebung, Variante, Verlängerung und Coach-Änderung wirken weiter am richtigen Tag; wirklich geänderte Tage verfallen', async () => {
  const a = await abAlt(), P = ops => { a.$(`S.ov = {2:{off:{}, com:{}, ops:${JSON.stringify(ops)}}}`); return a.$('(() => { const P = genWeek(S.p, 2); return {P, lost:P.woLost || [], note:woNote(P, 2)}; })()'); };
  const gut = (r, m) => { eq(r.lost, [], m + ': nicht verfallen'); eq(r.note, '', m + ': kein Hinweis'); }, B = JSON.stringify(['base', WT_U.B60.m, WT_U.B60.n, WT_U.B60.lo, WT_U.B60.hi]);
  for (const [i, sig, n, m] of [[3, AB_TF, 'Grundlage mit Trittfrequenz', 30], [4, AB_SP, 'Grundlage mit Sprints', 60]]) {
    let r = P([{op:'mv', i, j:1, mode:'swap', a:sig, b:B, n}]); gut(r, 'Verschiebung ' + i); eq([r.P[1].m, r.P[1].moved, r.P[i].n], [m, true, WT_U.B60.n], 'getauscht');
    r = P([{op:'mv', i:1, j:i, mode:'swap', a:B, b:sig, n:WT_U.B60.n}]); gut(r, 'Verschiebung auf ' + i);
    const U = {t:'base', n:'Grundlage, neue Runde', m, lo:56, hi:75, cad:'', st:'', tip:'', vk:'base-new'};
    r = P([{op:'var', i, vk:'base-new', base:sig, bn:n, st:'base', unit:U}]); gut(r, 'Variante ' + i); eq(r.P.map(x => x.vk === 'base-new'), [0, 1, 2, 3, 4, 5, 6].map(k => k === i), 'Variante am richtigen Tag'); ok(!r.P[i].vaRe && !r.P[i].vaLost, 'Variante unverändert übernommen');
    for (const src of [null, 'imp']) { r = P([{op:'len', i, base:sig, ...(src ? {src} : {}), u:{...U, m:m + 15, wuLen:m}}]); gut(r, 'Verlängerung ' + i); eq(r.P[i].m, m + 15); }
    r = P([{op:'set', i, base:sig, u:{...U, n:'Vom Coach'}}]); gut(r, 'Coach ' + i); eq(r.P[i].n, 'Vom Coach');
    /* Gegenprobe: andere Dauer, andere Leistung, anderer Name */
    for (const q of [sig.replace(',' + m + ',', ',' + (m + 15) + ','), sig.replace(',56,', ',60,'), abSig('Grundlage mit Fahrtechnik', m)]) for (const o of [{op:'mv', i, j:1, mode:'swap', a:q, b:B, n}, {op:'len', i, base:q, u:U}, {op:'set', i, base:q, u:U}]) eq(P([o]).lost.length, 1, o.op + ' verfällt: ' + q);
  }
  /* echte Grundlage Z2, die nie Sprints hatte: gilt weiter als geändert */
  for (const o of [{op:'mv', i:1, j:3, mode:'swap', a:B.replace(JSON.stringify(WT_U.B60.n), '"Grundlage mit Sprints"'), b:AB_TF, n:'x'}, {op:'len', i:1, base:B.replace(JSON.stringify(WT_U.B60.n), '"Grundlage mit Sprints"'), u:{...WT_U.B60, m:75}}]) eq(P([o]).lost.length, 1, 'wirklich geändert');
  /* Müdigkeit ist eine echte Änderung; Pendeln ein und aus ist keine */
  ok(a.$("paSig(feelPlan(__q[4], 'tired')) !== paSig(__q[4])"), 'müde'); eq(a.$('paSig(__q[4])'), AB_SP); a.noErrors();
});

test('Update von 273: laufende Woche mit alten Namen weicht nicht ab, kein „Wochenplan zurücksetzen“; echter Plan des Generators mit gekürztem Tag', async () => {
  const a = await abAlt(); a.$(`S.plan = genWeek(S.p, 1).map((x, i) => { const y = {...x}; delete y.abn; if (i === 3) y.n = 'Grundlage mit Trittfrequenz'; if (i === 4) y.n = 'Grundlage mit Sprints'; return y; }); save(); render()`);
  eq(a.$('S.plan').slice(3, 5).map(x => x.n), ['Grundlage mit Trittfrequenz', 'Grundlage mit Sprints'], 'Stand 273'); eq(a.$('wpAnders()'), false, 'keine Abweichung'); ok(!/Wochenplan zurücksetzen/.test(a.page('week')));
  a.$('S.plan[4] = {...S.plan[4], m:75}'); eq(a.$('wpAnders()'), true, 'Gegenprobe'); a.noErrors();
  const b = await abApp({eventDate:'2027-07-10', ftp:280, hours:10, dist:180, hm:2500}), L = b.$('Array.from({length:phases(S.p).slice(-1)[0].to}, (_, w) => genWeek(S.p, w + 1).map((x, i) => ({w:w + 1, i, x, sig:paSig(x)}))).flat()'), K = L.filter(q => q.x.abn); L.forEach(q => { const [t, m, n] = JSON.parse(q.sig); eq([t, m], [q.x.t, q.x.m]); if (!q.x.abn) eq(n, q.x.n); else ok(/^Grundlage mit (Sprints|Trittfrequenz)$/.test(n) && q.x.n === 'Grundlage Z2', n); });
  if (K.length) { const q = K.find(z => z.w > b.$('S.wk')); if (q) { b.$(`S.ov = {${q.w}:{off:{}, com:{}, ops:[{op:'len', i:${q.i}, base:${JSON.stringify(abSig(q.x.abn.o, q.x.m))}, u:${JSON.stringify({...q.x, m:q.x.m + 15})}}]}}`); eq(b.$(`genWeek(S.p, ${q.w})[${q.i}].m`), q.x.m + 15, 'im echten Plan'); } }
  b.noErrors();
});

test('Zwei Einheiten an einem Tag: Name, Text und Trittfrequenz ohne Sprints, Originale bleiben, Grafik gleichmäßig; alte Tage mit „ + “ ohne falschen Treffer', async () => {
  const a = await wtApp(['R', 'B60', 'B60', 'B60', 'B60', 'R', 'L240']), sim = (x, y) => a.w.mvSimP([x, y].concat(Array(5).fill(WT_U.R)), 0, 1, 'both')[1];
  for (const x of [AB.spr(60), AB.tf(60), {...AB.tf(60), n:'Grundlage, mit Trittfrequenz'}]) for (const [p, q] of [[x, WT_U.B60], [WT_U.B60, x], [WT_U.SST, x], [x, x]]) {
    const y = sim(p, q); ok(!AB_WEG.test([y.n, y.st, y.cad].join('|')), y.n + ' | ' + y.st); eq(y.m, p.m + q.m); ok([y.both.a.n, y.both.b.n].includes(x.n), 'Original in both'); eq(a.$('wkAbl')(y), null); ok(!a.w.wkBlocks(y).some(b => b.k === 'spr' || b.tfm), 'gleichmäßig');
    ok([[p.n, q.n].join(' + '), [q.n, p.n].join(' + ')].includes(JSON.parse(a.$('paSig')(y))[2]), 'Signatur wie 273');
  }
  eq(sim(WT_U.SST, WT_U.B60).n, WT_U.SST.n + ' + ' + WT_U.B60.n, 'andere Einheiten wie bisher'); ok(!sim(WT_U.SST, WT_U.B60).abn);
  for (const n of ['Grundlage Z2 + Grundlage, mit Trittfrequenz', 'Grundlage mit Sprints + Grundlage mit Trittfrequenz']) eq(a.$('wkAbl')({...AB.tf(120), n}), null, n); a.noErrors();
});

test('Anzeige: Zeile „Leistung“ wie der Text ohne Sprints, Soll und Ist mit vollen Sprints und blassen Streifen, Legende einmal in der Variantenauswahl, Englisch „cadence drills“', async () => {
  const a = await abApp(), Z = r => a.w.exeRows(r.e, 1, 0).find(z => z[1] === 'Leistung'), x = AB.spr(60);
  for (const [z2, k] of [[68, 'ok'], [88, 'warn']]) { const r = abEval(a, x, abFahrt(a, x, 400, z2)), z = Z(r), w = r.e.msgs.join(' ').match(/Ohne die Sprints im Schnitt (\d+) W \((\d+) % FTP\)/); eq(z[0], k); eq(z[2], `${w[1]} W ohne Sprints · ${w[2]} % FTP${k === 'warn' ? ' · zu hoch' : ''}`); }
  const n = abEval(a, WT_U.B60, Array(3600).fill(165)); eq(Z(n)[2], '165 W · 66 % FTP', 'andere Einheit'); const alt = abEval(a, x, abFahrt(a, x, 400, 68)); delete alt.e.avS; ok(/^\d+ W · \d+ % FTP/.test(Z(alt)[2]), 'gespeicherte Bewertung ohne Wert wie bisher');
  const S = (q, o) => new DOMParser().parseFromString(a.w.wkSvg(q, o), 'text/html'), act = {p:Array(360).fill(170), b:10}, s = S(x, {ftp:250, act}), rc = [...s.querySelectorAll('rect')];
  eq(rc.filter(q => q.getAttribute('fill-opacity') === '1').length, 6, 'Sprints voll'); eq(rc.filter(q => q.getAttribute('fill-opacity') === '0.38').length, rc.length - 6, 'Rest blass'); const t = S(AB.tf(60), {ftp:250, act}); eq(t.querySelectorAll('svg.pchart g[opacity] .wk-tf').length, 5, 'Streifen blass'); eq(t.querySelectorAll('.wk-leg svg[opacity]').length, 1, 'Legende ebenso'); eq(S(AB.tf(60), {ftp:250}).querySelectorAll('g[opacity]').length, 0, 'ohne Fahrt unverändert');
  await a.en(); eq(a.w.trText('Grundlage mit Trittfrequenz'), 'Endurance with cadence drills'); eq(a.w.trText('170 W ohne Sprints · 68 % FTP'), '170 W without sprints · 68% FTP'); eq(a.w.trText('220 W ohne Sprints · 88 % FTP · zu hoch'), '220 W without sprints · 88% FTP · too high'); a.noErrors();
  const b = await wtApp(['R', 'B60', 'B60', 'B60', 'B60', 'R', 'L240']); b.$(`S.plan[4] = ${JSON.stringify(AB.tf(60))}; S.plan[3] = ${JSON.stringify({...WT_U.SST})}; save(); vaOpen(4)`); eq(wtD(b).querySelectorAll('.exbox .wk-leg').length, 1, 'eine Legende'); b.$('vaClose(); vaPref().ban = {"sst-cad":1}; vaOpen(3)'); eq(wtD(b).querySelectorAll('.exbox .wk-leg').length, 0, 'ohne Streifen keine'); b.noErrors();
});
