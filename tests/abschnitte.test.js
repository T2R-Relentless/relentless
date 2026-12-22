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
  ok(!W({...AB.tw, n:'Sweet Spot 3×15 Trittwechsel, draußen', cad:'75–85 U/min'}).some(b => b.tfm), 'andere Trittfrequenz: keine Streifen'); a.noErrors();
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
  eq(S(AB.spr(60)), 'Einheit 60 Minuten: 20 Minuten gleichmäßig bei 56 bis 75 Prozent FTP mit 85 bis 95 Umdrehungen pro Minute, 2 Serien mit je 3 Sprints über 10 Sekunden, maximal, ohne Wattziel, mit 110 bis 130 Umdrehungen pro Minute, nach jedem Sprint 3 Minuten ganz locker, zwischen den Serien 10 Minuten in Zone 2, 17 Minuten gleichmäßig bei 56 bis 75 Prozent FTP mit 85 bis 95 Umdrehungen pro Minute');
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
