/* F58: Grafiken der Gesundheitsdaten im neuen Stil – Ringe auf „Heute“ (Sonderfälle, Wertmarke als Strich, Farbe nie nach Wert),
   einmaliges Aufzeichnen und „Bewegung reduzieren“, Chips der VO2max-Grafik. Nutzt die Helfer aus garmin-gesundheit.test.js (ht…) und
   auto-entlastung.test.js (ae…). */
R.file = 'garmin-gesundheit-grafik';
const ggRinge = a => { a.$('navGo(null)'); return [...a.w.document.querySelectorAll('#hg-wz .hg-rg')].map(e => ({k:[...e.classList].find(c => /^hg-k-/.test(c)).slice(5), e,
  zahl:e.querySelector('.hg-rgz').textContent.replace(/\s+/g, ' ').trim(), zus:(e.querySelector('.hg-rgx') || {}).textContent || '', band:!!e.querySelector('.hg-rgb'), fill:e.querySelectorAll('.hg-rgf:not(.hg-rgb)').length, marke:e.querySelectorAll('.hg-rgc').length})); };
const ggR = (a, k) => ggRinge(a).find(q => q.k === k);

test('Ringe: Reihenfolge, Wertmarke als Strich (kein Punkt), Normalbereich als Bogenstück nur bei HFV und Ruhepuls, Füllung nur bei Schlaf und Body Battery', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$('S.hg.d[iso(0)].bw = 81; S.hg.d[iso(0)].sl = 432; save()');
  const R0 = ggRinge(a); eq(R0.map(q => q.k), ['sl', 'hv', 'rh', 'bb']); eq(R0.map(q => q.zahl), ['7:12 Std.', '60 ms', '50 /min', '81']);
  eq(R0.map(q => [q.band, q.fill, q.marke]), [[false, 1, 1], [true, 0, 1], [true, 0, 1], [false, 1, 1]], 'Bogenstück + Strich bei HFV/Ruhepuls, Füllung + Strich bei Schlaf/Body Battery');
  eq(a.w.document.querySelectorAll('#hg-wz svg circle').length, 0, 'kein Kreis als Wertmarke');
  R0.forEach(q => { const d = q.e.querySelector('.hg-rgc').getAttribute('d'), m = d.match(/^M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)$/); ok(m, 'Strich: ' + d); const r1 = Math.hypot(m[1] - 32, m[2] - 32), r2 = Math.hypot(m[3] - 32, m[4] - 32); near(r1, 18, .05, 'innen'); near(r2, 32, .05, 'außen');
    near(Math.atan2(m[2] - 32, m[1] - 32), Math.atan2(m[4] - 32, m[3] - 32), 1e-3, 'radial ausgerichtet'); });
  /* Schlaf: Skalenende 8 Std. (432/480 = 0,9), Füllung endet an der Marke */
  { const d = ggR(a, 'sl').e.querySelector('.hg-rgc').getAttribute('d').match(/^M([\d.]+) ([\d.]+)/), w = Math.atan2(d[2] - 32, d[1] - 32) * 180 / Math.PI; near(((w + 360) % 360), (135 + 270 * .9) % 360, .1, 'Marke bei 90 %'); }
  ok(!/Ziel|geschafft|%/.test(a.w.document.getElementById('fx-hgk').textContent), 'nie „Ziel“ oder Prozent');
  a.noErrors();
});

test('Ringe: Sonderfälle „–“, „im Aufbau“, „zu wenige Werte“, „auffällig“, Tagesminimum leer; Eventtag ohne „auffällig“', async () => {
  const a = await aeApp({on:false}); htSetz(a, {w:HT_HVD});
  let h = ggR(a, 'hv'); eq([h.zahl, h.zus, h.e.classList.contains('auf')], ['50 ms', 'auffällig', true], 'auffällig in normaler Schrift'); ok(!h.e.querySelector('.hg-rgx svg'), 'ohne Warnsymbol');
  a.$("S.p.subs = [{id:'k1', name:'K', date:iso(0), prio:'B'}]; save()"); eq(ggR(a, 'hv').zus, '', 'Eventtag: kein „auffällig“'); a.$('S.p.subs = []; save()');
  htSetz(a); a.$('S.hg.d[iso(0)].rm = 1; save()'); h = ggR(a, 'rh'); eq([h.zahl, h.band, h.marke], ['–', false, 0], 'Tagesminimum: leerer Ring');
  htSetz(a, {n:10}); eq([ggR(a, 'sl').zus, ggR(a, 'sl').fill, ggR(a, 'rh').zus, ggR(a, 'rh').band], ['im Aufbau', 1, 'im Aufbau', false], 'unter 14 Nächten: Zahl, kein Bogenstück, Schlaf füllt trotzdem');
  htSetz(a); a.$('[1, 2, 3, 4].forEach(k => { delete S.hg.d[iso(-k)].hv; }); save()'); h = ggR(a, 'hv'); eq([h.zahl, h.zus, h.band, h.marke], ['–', 'zu wenige Werte', false, 0], 'HFV unter 4 Werten');
  htSetz(a); a.$('delete S.hg.d[iso(0)].sl; save()'); eq(ggR(a, 'sl') ? ggR(a, 'sl').zahl : null, '–', 'Schlaf fehlt: „–“');
  a.w.__iMiss = new Map(); await a.en(); htSetz(a, {n:10}); ggRinge(a); await a.tick(60); eq([...a.w.__iMiss.keys()], [], 'englisch vollständig'); ok(/building up/.test(a.w.document.getElementById('hg-wz').textContent)); eq(ggR(a, 'sl').zahl, '8:00 h', 'Einheit englisch');
  a.noErrors();
});

test('Ringe: Farbe je Messgröße, nie nach Wert; Strich immer in derselben Farbe', async () => {
  const a = await aeApp({on:false}), farbe = () => ggRinge(a).map(q => [q.k, a.w.getComputedStyle(q.e.querySelector('.hg-rgt')).stroke, a.w.getComputedStyle(q.e.querySelector('.hg-rgc')).stroke, (q.e.querySelector('.hg-rgf') ? a.w.getComputedStyle(q.e.querySelector('.hg-rgf')).stroke : '')]);
  htSetz(a); const f0 = farbe(); htSetz(a, {w:{...HT_HVD, ...HT_RH}}); const f1 = farbe(); eq(f1, f0, 'auffällige Werte ändern keine Farbe');
  eq(new Set(f0.map(q => q[3])).size, f0.length, 'je Messgröße eine eigene Farbe'); eq(new Set(f0.map(q => q[2])).size, 1, 'Strich überall gleich');
  a.noErrors();
});

test('Aufzeichnen nur beim Öffnen; „Bewegung reduzieren“ schaltet es ab', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$("navGo('state')"); a.$('navGo(null)');
  ok(a.w.document.getElementById('hg-wz').classList.contains('hg-zeich'), 'beim Öffnen'); a.$('render()'); ok(!a.w.document.getElementById('hg-wz').classList.contains('hg-zeich'), 'beim nächsten render() nicht noch einmal');
  const regeln = [...a.w.document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } }), rm = regeln.filter(r => r.media && /prefers-reduced-motion/.test(r.media.mediaText)).map(r => r.cssText).join(' ');
  ok(/\.hg-zeich \.hg-rgf/.test(rm) && /\.hg-zeich \.hg-ln/.test(rm) && /\.hg-zeich \.hg-rgf[^{]*\{[^}]*animation[^;]*none/.test(rm), 'reduzierte Bewegung: ' + rm.slice(0, 200));
  a.noErrors();
});

test('VO2max-Grafik: Chip „Garmin (Schätzung)“ mindestens 44 pt, beim Start aus, blendet ein und aus; Testpunkte, Trend, Band und Wertschild', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$(`${HT_LAB}; vo2Add(vo2Make('L', iso(-80), 57, {weight:72, protocol:'Labor'}, {id:'vLab0', src:'manual'})); for (let i = 0; i < 30; i++) (S.hg.d[iso(-i)] = S.hg.d[iso(-i)] || {}).vo = 55; S.gmBed = {at:1, v:1}; save()`);
  const q = () => { a.$("navGo('state'); goPg('svo2')"); const D = a.w.document; return {sv:D.querySelector('#fx-v2hist svg.v2-ch'), c:D.getElementById('v2-lgG'), z:D.getElementById('v2-last')}; };
  let x = q(); ok(x.c.getBoundingClientRect().height >= 44, 'Tippfläche'); eq(x.c.getAttribute('aria-pressed'), 'false'); ok(x.sv.querySelector('.v2-gw.v2-aus'), 'ausgeblendet');
  ok(x.sv.querySelector('path.v2-tr.v2-L') && x.sv.querySelector('path.v2-tb') && x.sv.querySelector('.hg-chip') && !x.sv.querySelector('.v2-eb'), 'Trend der Laborwerte, ein Band, Wertschild, keine Fehlerbalken');
  ok(/^Zuletzt: Labor .+ · 60,0 ml\/kg\/min/.test(x.z.textContent), 'Zeile „Zuletzt“: ' + x.z.textContent);
  x.c.click(); x = q(); eq(x.c.getAttribute('aria-pressed'), 'true'); ok(!x.sv.querySelector('.v2-gw.v2-aus') && x.sv.querySelector('path.v2-GAl'), 'eingeblendet, Linie ungeglättet'); ok(!/C/.test(x.sv.querySelector('path.v2-GAl').getAttribute('d')), 'Garmin-Linie nicht geglättet');
  x.c.click(); x = q(); ok(x.sv.querySelector('.v2-gw.v2-aus'), 'wieder aus');
  a.noErrors();
});
