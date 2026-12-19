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
  htSetz(a); a.$('delete S.hg.d[iso(0)].hv; save()'); h = ggR(a, 'hv'); eq([h.zahl, h.zus, h.band, h.marke], ['–', 'heute kein Wert', false, 0], 'nur der heutige HFV-Wert fehlt');
  ggRinge(a).forEach(q => q.e.querySelectorAll('.hg-rgn, .hg-rgx').forEach(t => ok(t.getBoundingClientRect().width <= q.e.getBoundingClientRect().width + .5 && t.scrollWidth <= t.clientWidth + 1, 'Beschriftung passt in die Spalte: ' + t.textContent)));
  htSetz(a); a.$('delete S.hg.d[iso(0)].sl; save()'); eq(ggR(a, 'sl') ? ggR(a, 'sl').zahl : null, '–', 'Schlaf fehlt: „–“');
  a.w.__iMiss = new Map(); await a.en(); htSetz(a, {n:10}); ggRinge(a); await a.tick(60); eq([...a.w.__iMiss.keys()], [], 'englisch vollständig'); ok(/building up/.test(a.w.document.getElementById('hg-wz').textContent)); htSetz(a); a.$('delete S.hg.d[iso(0)].hv; save()'); eq(ggR(a, 'hv').zus, 'no value today'); htSetz(a, {n:10}); eq(ggR(a, 'sl').zahl, '8:00 h', 'Einheit englisch');
  a.noErrors();
});

test('Ringe: Farbe je Messgröße, nie nach Wert; Strich immer in derselben Farbe', async () => {
  const a = await aeApp({on:false}), farbe = () => ggRinge(a).map(q => [q.k, a.w.getComputedStyle(q.e.querySelector('.hg-rgt')).stroke, a.w.getComputedStyle(q.e.querySelector('.hg-rgc')).stroke, (q.e.querySelector('.hg-rgf') ? a.w.getComputedStyle(q.e.querySelector('.hg-rgf')).stroke : '')]);
  /* F61: Body Battery gesetzt, sonst steht an Platz 4 „Woche“ (ohne Füllung bei 0 erledigt) */
  const bb = () => a.$('S.hg.d[iso(0)].bw = 81; save()');
  htSetz(a); bb(); const f0 = farbe(); eq(f0.map(q => q[0]), ['sl', 'hv', 'rh', 'bb']); htSetz(a, {w:{...HT_HVD, ...HT_RH}}); bb(); const f1 = farbe(); eq(f1, f0, 'auffällige Werte ändern keine Farbe');
  eq(new Set(f0.map(q => q[3])).size, f0.length, 'je Messgröße eine eigene Farbe'); eq(new Set(f0.map(q => q[2])).size, 1, 'Strich überall gleich');
  /* F61: ohne Body Battery steht „Woche“ auf Platz 4, mit eigener Farbe, die sich mit dem Wert nicht ändert */
  htSetz(a); const wo = () => { const q = ggR(a, 'wo'); ok(q, 'Woche auf Platz 4'); const f = q.e.querySelector('.hg-rgf'); return f ? a.w.getComputedStyle(f).stroke : null; };
  eq(ggRinge(a).map(q => q.k), ['sl', 'hv', 'rh', 'wo']); const ri = a.$('S.plan.map((x, i) => x && x.m > 0 ? i : -1).filter(i => i >= 0)'); ok(ri.length >= 3, 'Einheiten in der Woche');
  a.$(`S.done[${ri[0]}] = true; save()`); const c1 = wo(); ok(c1, 'Füllung bei erledigten Einheiten'); a.$(`S.done[${ri[1]}] = true; S.done[${ri[2]}] = true; save()`); eq(wo(), c1, 'Farbe unabhängig vom Wert');
  ok(!f0.map(q => q[3]).includes(c1), 'Woche mit eigener Farbe');
  a.noErrors();
});

test('Aufzeichnen nur beim Öffnen; „Bewegung reduzieren“ schaltet es ab', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$("hgWzAnim = false; navGo('state')"); a.$('navGo(null)');
  ok(a.w.document.getElementById('hg-wz').classList.contains('hg-zeich'), 'beim ersten Öffnen'); a.$('render()'); ok(!a.w.document.getElementById('hg-wz').classList.contains('hg-zeich'), 'beim nächsten render() nicht noch einmal');
  a.$("navGo('state')"); a.$('navGo(null)'); ok(!a.w.document.getElementById('hg-wz').classList.contains('hg-zeich'), 'Rückkehr auf „Heute“: nur einmal je App-Start');
  a.$("hgRng = 30; navGo('state'); goPg('shg')"); ok(a.w.document.querySelector('svg.hg-ch.hg-zeich'), 'Verläufe zeichnen sich beim Öffnen der Seite auf');
  const regeln = [...a.w.document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } }), rm = regeln.filter(r => r.media && /prefers-reduced-motion/.test(r.media.mediaText)).map(r => r.cssText).join(' ');
  ok(/\.hg-zeich \.hg-rgf/.test(rm) && /\.hg-zeich \.hg-ln/.test(rm) && /\.hg-zeich \.hg-rgf[^{]*\{[^}]*animation[^;]*none/.test(rm), 'reduzierte Bewegung: ' + rm.slice(0, 200));
  a.noErrors();
});

test('VO2max-Grafik: Chip „Garmin (Schätzung)“ mindestens 44 pt, beim Start aus, blendet ein und aus; Testpunkte, Trend, Band und Wertschild', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$(`${HT_LAB}; vo2Add(vo2Make('L', iso(-80), 57, {weight:72, protocol:'Labor'}, {id:'vLab0', src:'manual'})); for (let i = 0; i < 30; i++) (S.hg.d[iso(-i)] = S.hg.d[iso(-i)] || {}).vo = 55; S.gmBed = {at:1, v:1}; save()`);
  const q = () => { a.$("navGo('state'); goPg('svo2')"); const D = a.w.document; return {sv:D.querySelector('#fx-v2hist svg.v2-ch'), c:D.getElementById('v2-lgG'), z:D.getElementById('v2-last')}; };
  let x = q(); ok(x.c.getBoundingClientRect().height >= 44, 'Tippfläche'); eq(x.c.getAttribute('aria-pressed'), 'false'); ok(x.sv.querySelector('.v2-gw.v2-aus'), 'ausgeblendet');
  ok(x.sv.querySelector('path.v2-tr.v2-L') && x.sv.querySelector('.hg-chip') && !x.sv.querySelector('.v2-eb'), 'Trend der Laborwerte, Wertschild, keine Fehlerbalken');
  ok(!x.sv.querySelector('.v2-tb') && !/Spanne/.test(a.w.document.querySelector('#fx-v2hist .v2-lgk').textContent) && !/Band:/.test(a.w.document.getElementById('fx-v2hist').textContent), 'Laborwerte ohne Spanne: kein Band, kein Eintrag „Spanne“, kein Satz dazu');
  ok(/^Zuletzt: Labor .+ · 60,0 ml\/kg\/min/.test(x.z.textContent), 'Zeile „Zuletzt“: ' + x.z.textContent);
  x.c.click(); x = q(); eq(x.c.getAttribute('aria-pressed'), 'true'); ok(!x.sv.querySelector('.v2-gw.v2-aus') && x.sv.querySelector('path.v2-GAl'), 'eingeblendet, Linie ungeglättet'); ok(!/C/.test(x.sv.querySelector('path.v2-GAl').getAttribute('d')), 'Garmin-Linie nicht geglättet');
  x.c.click(); x = q(); ok(x.sv.querySelector('.v2-gw.v2-aus'), 'wieder aus');
  a.noErrors();
});

/* Verläufe mit unruhigen Werten an allen Tagen (letzte Woche oben: Gewicht und Stress liegen am oberen Rand) */
const GG_TAGE = `{ let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, g = () => { let x = 0; for (let j = 0; j < 6; j++) x += rnd(); return x - 3; };
  for (let i = 0; i < 97; i++) { const o = i < 7; S.hg.d[iso(-i)] = {sl:Math.round(450 + 28 * g()), hv:Math.round(62 * Math.exp(.09 * g())), rh:Math.round(47 + 1.6 * g()), re:Math.round((14.2 + .5 * g()) * 10) / 10, bx:Math.round(88 + 5 * g()), st:o ? 60 - i : Math.round(28 + 6 * g()),
    sp:Math.round(8500 + 2500 * g()), kg:o ? 75 - i / 10 : Math.round((72.4 + .3 * g()) * 10) / 10, ox:Math.round(95 + g()), im:Math.round(25 + 20 * rnd()), iv:Math.round(15 + 25 * rnd())}; } }`;
const ggSeite = (a, n) => { a.$(`hgRng = ${n}; hgAuf = {s:true, b:true, a:true, v:true}; navGo('state'); goPg('shg')`); return [...a.w.document.querySelectorAll('svg.hg-ch')]; };
/* Daten wie in den Bildern der Design-Prüfung (Zufall mit festem Startwert); Atmung 30 Tage war dort der Fall „Schild verdeckt Endpunkt“ */
let ggSeed = 7; const ggRnd = () => { ggSeed = (ggSeed * 16807) % 2147483647; return ggSeed / 2147483647; };
const ggGauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += ggRnd(); return s - 3; };
function ggDaten(){
  ggSeed = 7;
  const d = {};
  for (let i = 0; i < 95; i++) {
    const hv = Math.round(Math.exp(Math.log(62) + .09 * ggGauss() - (i < 4 ? .06 : 0)));
    const sl = Math.round(450 + 28 * ggGauss()), rh = Math.round(47 + 1.6 * ggGauss());
    const pt = Math.round(sl * .18), pr = Math.round(sl * .22), pw = Math.round(14 + 6 * ggRnd()), e = {sl, hv, rh, st:Math.round(28 + 6 * ggGauss()), bx:Math.round(88 + 5 * ggGauss()), bn:Math.round(18 + 5 * ggGauss()), bw:Math.round(74 + 8 * ggGauss()), sp:Math.round(8500 + 2500 * ggGauss()),
      pt, pr, pl:sl - pt - pr, pw, aw:Math.round(2 + 3 * ggRnd()), ss:Math.round(78 + 8 * ggGauss()), re:Math.round((14.2 + .5 * ggGauss()) * 10) / 10, ox:Math.round(95 + ggGauss()), im:Math.round(25 + 20 * ggRnd()), iv:Math.round(15 + 25 * ggRnd()),
      xr:Math.round(560 + 60 * ggGauss()), xl:Math.round(300 + 40 * ggGauss()), xm:Math.round(120 + 30 * ggRnd()), xh:Math.round(40 + 20 * ggRnd()), xa:Math.round(90 + 30 * ggRnd()), xu:Math.round(30 + 20 * ggRnd())};
    if (i % 4 === 0) e.kg = Math.round((72.4 - i * .01 + .3 * ggGauss()) * 10) / 10;
    if (i % 3 === 0) e.vo = i > 30 ? 57 : i > 12 ? 58 : 59;
    if (i === 17 || i === 18 || i === 40 || i === 63 || i === 64 || i === 65) { delete e.hv; }
    d['__' + i] = e;
  }
  d.__0 = {...d.__0, sl:432, hv:58, rh:46, bw:78};
  return d;
}
const ggBild = a => { const D = ggDaten(); a.$(`(() => { const D = ${JSON.stringify(D)}, d = {}; Object.keys(D).forEach(k => { d[iso(-(+k.slice(2)))] = D[k]; }); S.hgOk = {at:Date.now(), v:1}; S.gmBed = {at:1, v:1}; S.hg = {v:1, last:Date.now(), d}; save(); })()`); };
/* Schild (rect.hg-chip) gegen Zeichenfläche, Linien (abgetastet), Balken und Endpunkt prüfen; ohne Schild: Wert in der Überschriftzeile */
function ggSchild(sv){
  const H = sv.viewBox.baseVal.height, W = sv.viewBox.baseVal.width, e = sv.querySelector('circle.hg-end'), kopf = sv.parentNode.querySelector('.hg-vt .hg-zul'), c = sv.querySelector('rect.hg-chip');
  if (!c) return {fehlt:true, kopf:!!kopf};
  const x = +c.getAttribute('x'), y = +c.getAttribute('y'), w = +c.getAttribute('width'), h = +c.getAttribute('height');
  const inn = (px, py) => px > x + .5 && px < x + w - .5 && py > y + .5 && py < y + h - .5; let linie = 0, balken = 0;
  sv.querySelectorAll('path.hg-ln, path.hg-gap').forEach(p => { const L = p.getTotalLength(); for (let l = 0; l <= L; l += 1) { const q = p.getPointAtLength(l); if (inn(q.x, q.y)) { linie++; break; } } });
  sv.querySelectorAll('rect.hg-bar').forEach(b => { const bx = +b.getAttribute('x'), by = +b.getAttribute('y'), bw = +b.getAttribute('width'), bh = +b.getAttribute('height'); if (bx < x + w && bx + bw > x && by < y + h && by + bh > y) balken++; });
  /* Abstand Endpunkt–Schild (kürzester); beim Balken ist der Endpunkt die Spitze des letzten Balkens */
  let ex, ey, er = 0; if (e) { ex = +e.getAttribute('cx'); ey = +e.getAttribute('cy'); er = +e.getAttribute('r'); } else { const bs = [...sv.querySelectorAll('rect.hg-bar')].pop(); ex = +bs.getAttribute('x') + +bs.getAttribute('width') / 2; ey = +bs.getAttribute('y'); }
  const ab = Math.hypot(Math.max(x - ex, 0, ex - x - w), Math.max(y - ey, 0, ey - y - h));
  return {innen:y >= 0 && y + h <= H && x >= 0 && x + w <= W, linie, balken, ende:ab < er, ab, kopf:!!(kopf && sv.parentNode.querySelector('.hg-vt .hg-zul')), y, h};
}

test('Wertschild: immer ganz in der Grafik, auch wenn der letzte Wert oben liegt (Gewicht, Stress 90 Tage)', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$(GG_TAGE + '; save()');
  [7, 30, 90].forEach(n => ggSeite(a, n).forEach(sv => { const r = ggSchild(sv); if (r.fehlt) return; ok(r.innen, `${n} Tage, ${sv.getAttribute('aria-labelledby')}: Schild innerhalb (y ${r.y})`); }));
  ['kg', 'st'].forEach(k => { ggSeite(a, 90); const sv = a.w.document.getElementById('hg-cl-' + k).previousElementSibling, r = ggSchild(sv); ok(r && r.y >= 0, k + ': oben nicht abgeschnitten'); });
  a.noErrors();
});

test('Wertschild verdeckt weder Linie noch Balken noch den Endpunkt und steht höchstens 48 Einheiten davon; sonst „zuletzt …“ in der Überschrift', async () => {
  const a = await aeApp({on:false});
  const pr = (n, wo) => ggSeite(a, n).forEach(sv => { const r = ggSchild(sv), id = sv.getAttribute('aria-labelledby'); if (r.fehlt) { ok(r.kopf, `${wo}, ${n} Tage, ${id}: ohne Schild steht der Wert in der Überschrift`); return; }
    eq([r.linie, r.balken, r.ende], [0, 0, false], `${wo}, ${n} Tage, ${id}: Schild frei`); ok(!r.kopf, 'nicht doppelt'); ok(r.ab <= 48.01, `${wo}, ${n} Tage, ${id}: Abstand ${r.ab.toFixed(1)}`); });
  htSetz(a); a.$(GG_TAGE + '; save()'); [7, 30, 90].forEach(n => pr(n, 'Testdaten'));
  ggBild(a); [7, 30, 90].forEach(n => pr(n, 'Bilddaten'));
  /* Fall aus dem Bild: Atmung 30 Tage */
  ggSeite(a, 30); const r = ggSchild(a.w.document.getElementById('hg-cl-re').previousElementSibling); ok(r.fehlt ? r.kopf : !r.ende && r.ab <= 48.01, 'Atmung 30 Tage: Endpunkt frei');
  /* kein Platz in der Nähe: kein Schild; die Überschrift nennt den Wert („zuletzt“, englisch „latest“) */
  eq(a.$("hgSchild(150, 100, '14,5 /min', [], 30, 300, 12, 184, Array.from({length:30}, (_, i) => [{x:30, y:10 + i * 6}, {x:300, y:10 + i * 6}]))"), '', 'zugestellt: kein Schild');
  ok(/zuletzt<\/span> <b data-noi18n>14,5 \/min<\/b>/.test(a.$("hgZul('re', '14,5 /min')")), 'Überschrift-Variante');
  a.noErrors();
});

test('HFV 90 Tage: Linie bleibt bei fehlenden Nächten zusammen (je Woche der nächstgelegene Schnitt)', async () => {
  const a = await aeApp({on:false}); htSetz(a);
  const hv = () => { ggSeite(a, 90); const sv = a.w.document.getElementById('hg-cl-hv').previousElementSibling, gap = sv.querySelector('path.hg-gap'); return {ln:sv.querySelectorAll('path.hg-ln7').length, gaps:gap ? (gap.getAttribute('d').match(/M/g) || []).length : 0}; };
  /* HFV fehlt immer am selben Wochentag */
  a.$(GG_TAGE + '; for (let i = 0; i < 97; i++) if (i % 7 === 3) delete S.hg.d[iso(-i)].hv; save()'); let x = hv(); eq([x.ln, x.gaps], [1, 0], 'fester Wochentag ohne Wert: eine durchgehende Linie');
  /* 20 % Lücken: höchstens so viele Unterbrechungen wie echte Lücken ab 2 Tagen */
  a.$(GG_TAGE + '; for (let i = 0; i < 97; i++) if ((i * 7) % 10 < 2) delete S.hg.d[iso(-i)].hv; save()');
  const echt = a.$('(() => { let n = 0, run = 0; for (let i = 89; i >= 0; i--) { if (S.hg.d[iso(-i)].hv == null) run++; else { if (run >= 2) n++; run = 0; } } return n + (run >= 2 ? 1 : 0); })()');
  x = hv(); ok(x.ln >= 1, 'Linie vorhanden'); ok(x.gaps <= echt && x.ln - 1 <= echt, `Unterbrechungen ${x.gaps} höchstens echte Lücken ${echt}`);
  /* eine echte Lücke von 10 Tagen bleibt sichtbar */
  a.$(GG_TAGE + '; for (let i = 30; i < 40; i++) delete S.hg.d[iso(-i)].hv; save()'); x = hv(); eq([x.ln, x.gaps], [2, 1], 'lange Lücke: unterbrochen');
  a.noErrors();
});

test('Achse: Höchstwert 0 beginnt nicht unter 0', async () => {
  const a = await aeApp({on:false}); eq(a.$('JSON.stringify(hgTicks(0, 0, {}))') && JSON.parse(a.$('JSON.stringify(hgTicks(0, 0, {}))')).lo, 0); ok(JSON.parse(a.$('JSON.stringify(hgTicks(0, 0, {}))')).v.every(v => v >= 0), 'keine negativen Hilfslinien');
  const t3 = JSON.parse(a.$('JSON.stringify(hgTicks(0, 3, {}))')); eq(t3.lo, 0, 'Werte ab 0: Achse ab 0'); ok(t3.v.every(v => v >= 0));
  a.noErrors();
});
