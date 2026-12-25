/* F68: Fortschritt neu – Saison-Karte (Countdown, Woche, Phase, Saison-Skyline, Kacheln, Summen, Meilensteine), Karte „Diese Woche“
   und Monatszeile (Plan f68-plan, Fachregeln f68-fachregeln; Nutzerentscheidung: W/kg-Balken bis zum nötigen Wert nur mit eigener
   Zielzeit, stilles Update ohne Neuigkeiten-Eintrag). */
R.file = 'fortschritt';
const foEv = d => ({goal:'event', eventName:'Testrennen', eventDate:'2027-03-20', ftp:250, weight:75, hours:8, dist:120, hm:1500, ...d});
const foFtp = d => ({goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-02-28', hours:7, ...d});
async function foApp(d, now){ const a = await boot(now ? {now} : {}); makePlan(a, d || foEv()); return a; }
/* Seite „Fortschritt“ öffnen und die drei neuen Bereiche lesen */
const foPg = a => { a.page('state'); const D = a.w.document; return {D, fos:D.getElementById('fx-fos'), fow:D.getElementById('fx-fow'), fom:D.getElementById('fx-fom')}; };
const foTx = e => e ? (e.innerText != null ? e.innerText : e.textContent).replace(/\s+/g, ' ').trim() : '';
/* Skyline: je Woche die Spur (geplant) und die Füllung (gefahren) */
const foBars = D => { const sky = D.getElementById('fo-sky'), num = (e, k) => +e.getAttribute(k);
  const trk = [...sky.querySelectorAll('rect.fo-gb:not(.fo-on)')].map(e => ({x:num(e, 'x'), h:num(e, 'height'), c:e.getAttribute('class')}));
  const on = [...sky.querySelectorAll('rect.fo-on')].map(e => ({x:num(e, 'x'), h:num(e, 'height')}));
  const cur = [...sky.querySelectorAll('rect.fo-cur')].map(e => ({x:num(e, 'x'), h:num(e, 'height')})); return {sky, trk, on, cur}; };
/* Planwoche w aus dem Startdatum (S.wk folgt der Uhr) */
const foWeek = (a, w) => { a.setNow(new Date(a.$(`wkStart(S.p, ${w})`) + 'T09:30:00').getTime() + 2 * 864e5); a.w.render(); eq(a.$('S.wk'), w, 'Planwoche'); };
const foMin = s => { s = String(s).trim(); let m = s.match(/^(\d+):(\d{2})/); if (m) return +m[1] * 60 + +m[2]; m = s.match(/^(\d+) Min/); if (m) return +m[1]; m = s.match(/^(\d+) Std/); return m ? +m[1] * 60 : NaN; };

test('Saison-Karte: Countdown bis zum Event, Woche, Phase und Datum wie Planrechnung; Anker und Reihenfolge der Seite', async () => {
  const a = await foApp(), {D, fos, fow, fom} = foPg(a), sf = a.$('seasonForecast(S.p).find(o => o.main)');
  ok(fos && fow && fom, 'Saison, Diese Woche und Monatszeile vorhanden');
  ok(fos.compareDocumentPosition(fow) & 4 && fow.compareDocumentPosition(fom) & 4, 'Reihenfolge Saison → Diese Woche → Monat');
  eq(sf.days, 129, 'Prognose kennt 129 Tage bis 20.03.2027');
  eq(foTx(fos.querySelector('.fo-cd')), '129 Tage bis Testrennen', 'Countdown');
  const ph = a.$('phases(S.p)'), tot = ph[ph.length - 1].to, P = ph.find(x => x.from <= 1 && x.to >= 1);
  eq(foTx(fos.querySelector('.fo-meta')), `Woche 1 von ${tot} · ${P.name}-Phase · 20.03.2027`, 'Woche, Phase, Datum');
  for (const id of ['fx-stplan', 'fx-sthg', 'fx-fos']) ok(D.getElementById(id), 'Anker #' + id);
  ok(fom.compareDocumentPosition(D.getElementById('fx-stplan')) & 4, 'Menülisten unter den neuen Karten');
  ok(!/Fahrten, letzte 7 Tage|Letzte Anpassung|Trainingszustand/.test(a.text()), 'entfallene Zeilen');
  /* 1 Tag: Einzahl */
  a.setNow(at(2027, 3, 19)); const t1 = foTx(foPg(a).fos.querySelector('.fo-cd')); eq(t1, '1 Tag bis Testrennen', 'Einzahl');
  a.setNow(at(2027, 3, 20)); const t0 = foTx(foPg(a).fos.querySelector('.fo-cd')); ok(/^Heute ist Renntag: Testrennen$/.test(t0), 'Renntag: ' + t0);
  a.noErrors();
});

test('Skyline: ein Balken je Planwoche, Höhe aus den geplanten Minuten, Füllung höchstens 100 %, aktuelle Woche markiert', async () => {
  const a = await foApp(); foWeek(a, 5);
  a.$("S.p.wh = {1:{n:4, nd:4, pm:300, dm:310}, 2:{n:4, nd:6, pm:300, dm:520}, 3:{n:4, nd:2, pm:300, dm:120}, 4:{n:3, nd:0, pm:200, dm:0, rec:1}}; save()");
  const {D} = foPg(a), B = foBars(D), ph = a.$('phases(S.p)'), tot = ph[ph.length - 1].to, wm = a.$('planStats(S.p).wm');
  ok(Array.isArray(wm) && wm.length === tot + 1, 'planStats liefert wm je Woche');
  eq(B.trk.length, wm.slice(1).filter(m => m > 0).length, 'ein Balken je Woche mit Training'); eq(B.trk.length, tot, 'jede Woche hat Training');
  const xs = B.trk.map(t => t.x); ok(xs.every((x, i) => !i || x > xs[i - 1]), 'Wochen von links nach rechts');
  /* künftige Wochen: Höhe verhält sich wie die geplanten Minuten */
  const H = (w1, w2) => B.trk[w1 - 1].h / B.trk[w2 - 1].h; near(H(10, 12), wm[10] / wm[12], .05, 'Höhenverhältnis Woche 10/12');
  /* Füllung: Woche 1 voll, Woche 2 trotz 6 von 4 nicht über 100 %, Woche 3 halb, Woche 4 leer */
  const fill = w => { const t = B.trk[w - 1], o = B.on.find(q => Math.abs(q.x - t.x) < .05); return o ? o.h / t.h : 0; };
  near(fill(1), 1, .02, 'Woche 1 voll'); near(fill(2), 1, .02, 'Woche 2: kein Mehr-Bonus'); near(fill(3), .5, .03, 'Woche 3 halb'); eq(fill(4), 0, 'Woche 4 nichts erledigt');
  B.on.forEach(o => { const t = B.trk.find(q => Math.abs(q.x - o.x) < .05); ok(t && o.h <= t.h + .01, 'Füllung nie höher als der Balken'); });
  ok(B.on.every(o => o.x < B.trk[5].x), 'künftige Wochen ohne Füllung');
  eq(B.cur.length, 1, 'genau eine aktuelle Woche'); near(B.cur[0].x, B.trk[4].x, .05, 'Markierung an Woche 5');
  ok(/Woche 5 von \d+/.test(B.sky.getAttribute('aria-label')), 'Vorlesetext: ' + B.sky.getAttribute('aria-label')); eq(B.sky.getAttribute('role'), 'img');
  ok(/heute/.test(foTx(B.sky)), 'Beschriftung „heute“'); ok(/kürzer: Entlastung/.test(foTx(D.querySelector('.fo-lg'))), 'Legende Entlastung');
  ok(/Tapering/.test(foTx(D.querySelector('.fo-lg'))), 'Legende Tapering'); ok(/Taper/.test(foTx(B.sky)), 'Taper beschriftet');
  /* Korrektur 1: Minuten des Eventtags zählen nicht in die Skyline, die Taperwoche ist nicht der höchste Balken */
  const evM = a.$(`genWeek(S.p, ${tot}, true).reduce((q, x) => q + (/^(Eventtag|Deine Zieltour)/.test(x.n || '') || x.sub ? x.m || 0 : 0), 0)`);
  const all = a.$(`genWeek(S.p, ${tot}, true).reduce((q, x) => q + (x.m || 0), 0)`); ok(evM > 0, 'Eventtag in der letzten Woche: ' + evM); eq(wm[tot], all - evM, 'wm ohne Eventtag');
  ok(B.trk[tot - 1].h < Math.max(...B.trk.map(t => t.h)), 'Eventwoche nicht der höchste Balken');
  /* Krankheitswoche schraffiert, nicht als unerfüllt */
  a.$('S.p.wh[3].sick = 2; save()'); const B2 = foBars(foPg(a).D); ok(/fo-sick/.test(B2.trk[2].c), 'Woche 3 krank'); ok(/krank/.test(foTx(a.w.document.querySelector('.fo-lg'))), 'Legende krank');
  a.noErrors();
});

test('Ohne Event (FTP-Ziel): Countdown bis Planende, keine Zielzeit-Kachel, FTP-Ziel nur als eigener Wert', async () => {
  const a = await foApp(foFtp()), {fos} = foPg(a), end = a.$('endOf(S.p)'), d = a.$(`foTage('${end}', iso(0))`);
  eq(d, 109, 'Tage bis 28.02.2027'); eq(foTx(fos.querySelector('.fo-cd')), '109 Tage bis zum Planende');
  ok(!/Prognose Zielzeit/.test(foTx(fos)), 'keine Zielzeit-Kachel'); ok(!fos.querySelector('.fo-mb'), 'kein W/kg-Balken ohne Event');
  const ftp = [...fos.querySelectorAll('.fo-k')].find(k => /^FTP/.test(foTx(k.querySelector('.fo-ks'))));
  ok(ftp && /Prognose Planende/.test(foTx(ftp)) && /Dein Ziel: 260 W/.test(foTx(ftp)), 'FTP-Kachel: ' + foTx(ftp));
  ok(/Spanne \d+–\d+ W/.test(foTx(ftp)), 'Prognose mit Spanne');
  ok(ftp.querySelector('.fo-lnd') && ftp.querySelector('.fo-band'), 'Prognose gestrichelt mit Band');
  a.noErrors();
});

test('FTP-Kachel beim Event: „Prognose Renntag“ mit Spanne aus seasonForecast, nie „Ziel“', async () => {
  const a = await foApp(), {fos} = foPg(a), sf = a.$('seasonForecast(S.p).find(o => o.main)');
  const ftp = [...fos.querySelectorAll('.fo-k')].find(k => /^FTP/.test(foTx(k.querySelector('.fo-ks')))), t = foTx(ftp);
  ok(/Prognose Renntag/.test(t), t); ok(new RegExp(`→ ${sf.ftp} W`).test(t), 'Prognose = seasonForecast.ftp ' + sf.ftp + ': ' + t);
  ok(t.includes(`Spanne ${sf.ftpLo}–${sf.ftpHi} W`), 'Spanne ' + t); ok(!/Ziel/.test(t), 'kein „Ziel“ beim Event: ' + t);
  eq(ftp.getAttribute('onclick'), "goPg('sperf')");
  a.noErrors();
});

test('Vor dem Planstart: Countdown bis zum Start, Skyline ohne Füllung und Markierung, keine Wochenkarte, keine Summen', async () => {
  const a = await foApp(foEv({eventName:'Frühjahrsrennen', eventDate:'2027-05-01', startDate:'2026-12-07', ftp:240, hours:6})), {D, fos, fow, fom} = foPg(a);
  ok(!a.$('hasStarted(S.p)'), 'Plan noch nicht gestartet');
  eq(foTx(fos.querySelector('.fo-cd')), '26 Tage bis zum Planstart'); ok(/^Start am 07\.12\.2026 · \d+ Wochen bis 01\.05\.2027$/.test(foTx(fos.querySelector('.fo-meta'))), foTx(fos.querySelector('.fo-meta')));
  const B = foBars(D); ok(B.trk.length > 0, 'Wochen als graue Balken'); eq(B.on.length, 0, 'keine Füllung'); eq(B.cur.length, 0, 'keine aktuelle Woche');
  ok(!/heute/.test(foTx(B.sky)), 'kein „heute“'); ok(!/gefahren/.test(foTx(D.querySelector('.fo-lg'))), 'Legende ohne „gefahren“');
  ok(!fow && !fom, 'keine Wochenkarte und keine Monatszeile'); ok(!fos.querySelector('.fo-tw') && !fos.querySelector('.fo-msl'), 'keine Summen und keine Meilensteine');
  ok(/Der Plan hat noch nicht begonnen\. Ab dem Start siehst du hier, wie deine Woche läuft\./.test(a.text()), 'bisheriger Satz bleibt');
  ok(!/schneller als|langsamer als/.test(foTx(fos)), 'keine Veränderung vor dem Start');
  a.setNow(at(2026, 12, 6)); eq(foTx(foPg(a).fos.querySelector('.fo-cd')), '1 Tag bis zum Planstart', 'Einzahl');
  a.noErrors();
});

test('Nach dem Event: „Event geschafft“ statt negativer Tage, keine Zielzeit-Kachel, ohne Event „Plan geschafft“', async () => {
  const a = await foApp(); a.setNow(at(2027, 3, 25)); const {fos} = foPg(a), t = foTx(fos);
  eq(foTx(fos.querySelector('.fo-cd')), 'Event geschafft'); ok(!/-\d+\s*Tag|−\d+\s*Tag/.test(t), 'keine negativen Tage: ' + t.slice(0, 120));
  ok(!/Prognose Zielzeit/.test(t), 'keine Zielzeit nach dem Event'); ok(!fos.querySelector('.fo-mb'), 'kein Bedarfsbalken nach dem Event');
  ok(!/Renntag\s+in -/.test(t), 'kein Meilenstein mit negativer Zeit');
  const b = await foApp(foFtp()); b.setNow(at(2027, 3, 10)); eq(foTx(foPg(b).fos.querySelector('.fo-cd')), 'Plan geschafft');
  a.noErrors(); b.noErrors();
});

test('Watt pro Kilo: Balken bis zum nötigen Wert nur mit eigener Zielzeit, Wert aus evCheck, ohne Text zum Abnehmen', async () => {
  const a = await foApp(); let {fos} = foPg(a); const wk = () => [...a.w.document.querySelectorAll('#fx-fos .fo-k')].find(k => /^Watt pro Kilo/.test(foTx(k.querySelector('.fo-ks'))));
  eq(a.$('pcTgt(S.p)'), 0, 'keine eigene Zielzeit'); ok(wk(), 'Kachel da'); ok(!wk().querySelector('.fo-mb'), 'ohne eigene Zielzeit kein Balken');
  ok(foTx(wk()).startsWith('Watt pro Kilo 3,3 W/kg') || /3,3\s*W\/kg/.test(foTx(wk())), 'Wert 250/75: ' + foTx(wk())); ok(!/nötig/.test(foTx(wk())), 'keine Marke');
  a.$("S.p.targetTime = '4:15'; S.p.tgtMan = true; delete S.p.pcV; save()"); ({fos} = foPg(a));
  const r = a.$("evCheck({...S.p, targetTime:hm2(pcTgt(S.p))})"), k = wk(), mb = k.querySelector('.fo-mb'); ok(mb, 'mit eigener Zielzeit: Balken');
  const nd = a.$('f1')(r.wkgNeed); ok(foTx(k).includes(`für 4:15 Std. nötig: ${nd} W/kg`), `nötiger Wert ${nd}: ` + foTx(k)); ok(/nötig/.test(mb.getAttribute('aria-label')), 'Vorlesetext');
  eq(k.getAttribute('onclick'), "goPg('check')", 'führt zum Plan-Check');
  const L = parseFloat(mb.querySelector('i').style.width), M = parseFloat(mb.querySelector('u').style.left); ok(L > 0 && L <= 100 && M > 0 && M <= 100, 'Balken innerhalb 0–100 %');
  near(L / M, (250 / 75) / r.wkgNeed, .03, 'Balken und Marke im Verhältnis heute/nötig');
  ok(!/abnehm|Gewicht senken|leichter werden|kg weniger/i.test(foTx(fos)), 'kein Text zum Abnehmen');
  a.noErrors();
});

test('Ohne Leistungsmesser bzw. geschätzt: FTP und Watt pro Kilo als „geschätzt“ gekennzeichnet; Standardgewicht gekennzeichnet', async () => {
  const a = await foApp(); a.$("S.p.noPwr = true; S.d.noPwr = true; save()"); eq(a.$('noPwr()'), true);
  const {fos} = foPg(a), K = [...fos.querySelectorAll('.fo-k')].map(k => foTx(k.querySelector('.fo-ks')));
  ok(K.some(k => /^FTP \(geschätzt\)/.test(k)), 'FTP geschätzt: ' + K.join(' | ')); ok(K.some(k => k === 'Watt pro Kilo (FTP geschätzt)'), 'W/kg geschätzt: ' + K.join(' | '));
  /* Korrektur 4: ohne Leistungsmesser auch mit eigener Zielzeit kein Bedarfsbalken, nur die Zahl */
  a.$("S.p.targetTime = '4:15'; S.p.tgtMan = true; delete S.p.pcV; save()"); const wk = [...foPg(a).fos.querySelectorAll('.fo-k')].find(k => /^Watt pro Kilo/.test(foTx(k.querySelector('.fo-ks'))));
  ok(!wk.querySelector('.fo-mb') && !/nötig/.test(foTx(wk)), 'kein Balken ohne Leistungsmesser: ' + foTx(wk)); ok(/3,3\s*W\/kg/.test(foTx(wk)), 'Zahl bleibt');
  a.noErrors();
});

test('VO2max: ohne Wert „Noch kein Wert“ mit Weg zur VO2max-Seite; mit Garmin-Werten Verlauf und Veränderung erst ab 8 Wochen und 2 ml/kg/min', async () => {
  const a = await foApp(); let {fos} = foPg(a); const vk = () => [...a.w.document.querySelectorAll('#fx-fos .fo-k')].find(k => /^VO2max/.test(foTx(k.querySelector('.fo-ks'))));
  ok(/Noch kein Wert/.test(foTx(vk())), foTx(vk())); eq(vk().getAttribute('onclick'), "goPg('svo2')");
  vk().click(); eq(a.$('pg'), 'svo2', 'Tipp öffnet VO2max');
  const add = (d, v) => a.$('vo2Add')(a.$('vo2Make')('G', d, v, {weight:75}, {id:'tG' + d, src:'manual'}));
  add('2026-08-01', 52); add('2026-08-03', 52); add('2026-11-05', 53); add('2026-11-08', 53); a.$('save()');
  ({fos} = foPg(a)); let t = foTx(vk()); ok(/53\s*ml\/kg\/min/.test(t), t); ok(vk().querySelector('svg.fo-sp'), 'Verlauf'); ok(/stabil in \d+ Wochen/.test(t), 'unter 2: stabil: ' + t);
  add('2026-11-10', 56); a.$('save()'); ({fos} = foPg(a)); t = foTx(vk()); ok(/stabil in \d+ Wochen/.test(t), 'ein einzelner hoher Wert zählt nicht (Median aus 7 Tagen): ' + t);
  add('2026-11-09', 57); add('2026-11-07', 57); a.$('save()'); ({fos} = foPg(a)); t = foTx(vk()); ok(/\+[2-9] ml\/kg\/min in 14 Wochen/.test(t), 'Anstieg (Median 56,5 gegen 52): ' + t); ok(vk().querySelector('.fo-up'), 'Anstieg hervorgehoben');
  /* Rückgang neutral mit Hinweis */
  const b = await foApp(); const addB = (d, v) => b.$('vo2Add')(b.$('vo2Make')('G', d, v, {weight:75}, {id:'tG' + d, src:'manual'}));
  addB('2026-08-01', 56); addB('2026-11-10', 52); b.$('save()'); const vb = [...foPg(b).fos.querySelectorAll('.fo-k')].find(k => /^VO2max/.test(foTx(k.querySelector('.fo-ks'))));
  ok(/−4 ml\/kg\/min in \d+ Wochen\. Hitze, Müdigkeit und Krankheit senken die Schätzung\./.test(foTx(vb)), 'Rückgang: ' + foTx(vb)); ok(!vb.querySelector('.fo-up'), 'Rückgang nicht grün');
  /* kürzer als 8 Wochen: keine Veränderung */
  const c = await foApp(); const addC = (d, v) => c.$('vo2Add')(c.$('vo2Make')('G', d, v, {weight:75}, {id:'tG' + d, src:'manual'}));
  addC('2026-10-01', 50); addC('2026-11-10', 56); c.$('save()'); const vc = [...foPg(c).fos.querySelectorAll('.fo-k')].find(k => /^VO2max/.test(foTx(k.querySelector('.fo-ks'))));
  ok(!/in \d+ Wochen/.test(foTx(vc)), 'unter 8 Wochen keine Veränderung: ' + foTx(vc));
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Prognose Zielzeit: Veränderung zum Planstart nur ab 5 Min. und 2 %, Spanne, Fußnote; seasonForecast ohne zweiten Parameter unverändert', async () => {
  const a = await foApp(); foWeek(a, 6);
  const z = () => [...a.w.document.querySelectorAll('#fx-fos .fo-k')].find(k => /^Prognose Zielzeit/.test(foTx(k.querySelector('.fo-ks'))));
  foPg(a); ok(z(), 'Zielzeit-Kachel beim Event'); ok(/Spanne \d+:\d{2}–\d+:\d{2} Std\./.test(foTx(z())), 'Spanne: ' + foTx(z())); ok(!/als zum Planstart/.test(foTx(z())), 'gleicher FTP: keine Veränderung');
  ok(/Modell, etwa ±10 %/.test(a.$("document.getElementById('fx-fos').textContent")), 'Fußnote zum Modell');
  const p0 = a.$('JSON.stringify(seasonForecast(S.p))'); eq(a.$('JSON.stringify(seasonForecast(S.p, undefined))'), p0, 'ohne zweiten Parameter');
  /* deutlich besser getestet: „schneller“ */
  a.$("S.p.ftpH = [{d:S.p.start, v:250}, {d:iso(-3), v:280}]; S.p.ftp = 280; save()"); foPg(a); let t = foTx(z());
  ok(/(\d+) Min\. schneller als zum Planstart/.test(t), 'schneller: ' + t); const m = +t.match(/(\d+) Min\. schneller/)[1]; eq(m % 5, 0, 'auf 5 Min. gerundet');
  ok(z().querySelector('.fo-up'), 'Verbesserung hervorgehoben');
  /* niedrigerer Testwert: neutral mit Grund */
  a.$("S.p.ftpH = [{d:S.p.start, v:250}, {d:iso(-3), v:225}]; S.p.ftp = 225; save()"); foPg(a); t = foTx(z());
  ok(/\d+ Min\. langsamer als zum Planstart, niedrigerer Testwert/.test(t), 'langsamer: ' + t);
  /* Korrektur 3: übernommener Eingangstest (Woche 1) korrigiert nur die Schätzung, kein „langsamer“ */
  a.$("S.p.ftpH = [{d:S.p.start, v:250}, {d:iso(-3), v:225}]; S.p.ftp = 225; S.p.ftpStart = 225; S.p.res = {1:{ftp:225, st:'base', base:250, adopted:true}}; save()"); foPg(a);
  ok(!/als zum Planstart/.test(foTx(z())), 'Eingangstest: keine Veränderung: ' + foTx(z())); a.$('delete S.p.res; delete S.p.ftpStart; save()');
  /* kleine Änderung: nichts */
  a.$("S.p.ftpH = [{d:S.p.start, v:250}, {d:iso(-3), v:251}]; S.p.ftp = 251; save()"); foPg(a); ok(!/als zum Planstart/.test(foTx(z())), 'unter 5 Min./2 %: ' + foTx(z()));
  a.noErrors();
});

test('seasonForecast(p) ohne zweiten Parameter liefert dasselbe wie vor F68 (Vergleichsstand aus Version 267, Pacing seit F82 mit heutiger FTP)', async () => {
  const a = await boot(); makePlan(a, foEv({eventName:'Hauptrennen', eventDate:'2027-07-10', season:true, ftp:280, hours:10, dist:180, hm:2500, weight:70}),
    [{name:'Frühjahrsklassiker', date:'2027-04-18', prio:'A', dist:150, hm:1800}, {name:'Bergzeitfahren', date:'2027-05-30', prio:'B', dist:30, hm:900}]); eq(a.$('seasonForecast(S.p).length'), 3, 'drei Events');
  const ohne0 = L => L.map(o => o.form ? {...o, form:{ctl:o.form.ctl, tsb:o.form.tsb}} : o); /* F81: ctl0 (Anzeige am Start) kam dazu, der Rest bleibt gleich */
  await snap('fortschritt', 'saisonprognose-woche1', ohne0(a.$('seasonForecast(S.p)')));
  foWeek(a, 4); a.$("S.p.ftpH = [{d:S.p.start, v:280}, {d:iso(-2), v:290}]; S.p.ftp = 290; save()");
  await snap('fortschritt', 'saisonprognose-woche4', ohne0(a.$('seasonForecast(S.p)')));
  a.noErrors();
});

test('Diese Woche: Einheiten, Minuten, Zustand und Satz wie bisher in stateCard, Serie = rcStreak().cur, Tage mit Vorlesetext', async () => {
  const a = await foApp(); foWeek(a, 5); a.setNow(new Date(a.$('wkStart(S.p, 5)') + 'T09:30:00').getTime() + 3 * 864e5); a.w.render();
  a.$("S.p.wh = {1:{n:4, nd:4}, 2:{n:4, nd:4}, 3:{n:4, nd:2}, 4:{n:4, nd:4}}; save()");
  const run = (lbl) => {
    const old = JSON.parse(a.$("(() => { const d = document.createElement('div'); d.innerHTML = stateCard(); return JSON.stringify({k:[...d.querySelectorAll('.grid .hd')].map(e => e.textContent.trim()), s:d.querySelector('b') ? [...d.querySelectorAll('b')].map(e => e.textContent).find(x => /Plan|Rückstand|Krankheit|Kein Training/.test(x)) : '', p:d.querySelector('p.mt-2').textContent.replace(/\\s+/g, ' ').trim(), sub:[...d.querySelectorAll('.text-xs')].map(e => e.textContent)}); })()"));
    const {fow} = foPg(a), K = [...fow.querySelectorAll('.fo-k3k .fo-kv')].map(foTx), L = [...fow.querySelectorAll('.fo-k3k .fo-ks')].map(foTx);
    eq(K[0].replace(/\s/g, ''), old.k[0], lbl + ': Einheiten erledigt/geplant');
    eq(foMin(K[1]), foMin(old.k[1]), lbl + ': erledigte Minuten'); eq(foMin(L[1].replace(/^von /, '')), foMin(old.sub[1].replace(/^von /, '')), lbl + ': geplante Minuten');
    eq(foTx(fow.querySelector('.fo-st')), old.s, lbl + ': Zustand');
    eq(foTx(fow.querySelector('.fo-txt')), old.p, lbl + ': Satz');
    const st = a.$('rcStreak()'); eq(K[2].replace(/\s/g, ''), st.cur + 'Wo.', lbl + ': Serie'); eq(L[2], 'Serie im Plan');
    eq(fow.querySelectorAll('.fo-dy > div').length, 7, 'sieben Tage'); eq(fow.querySelectorAll('.fo-dy .sr-only').length, 7, 'Vorlesetext je Tag');
    return {K, st};
  };
  let r = run('nichts erledigt'); eq(r.st.cur, 1, 'Serie: Woche 4 nach unterbrochener Woche 3');
  const idx = a.$('S.plan.map((x, i) => x && x.m > 0 ? i : -1).filter(i => i >= 0 && i < todayIdx())'); ok(idx.length >= 2, 'zwei Einheiten vor heute: ' + idx);
  a.$(`S.done = {${idx[0]}:true}; save()`); run('eine verpasst');
  a.$(`S.actual = {${idx[1]}:{sec:2700, tss:35}}; save()`); r = run('mit Fahrt'); ok(/Im Plan|Rückstand/.test(foTx(a.w.document.querySelector('#fx-fow .fo-st'))));
  a.$('S.done = {}; S.actual = {}; save()'); run('zwei verpasst');
  a.noErrors();
});

test('Monatszeile: Fahrten und Stunden des Monats, bis zum 7. der Vormonat, Fitness erst ab 42 Tagen Daten, Tipp öffnet den Monatsrückblick', async () => {
  const a = await foApp(); let {fom} = foPg(a); const b = fom.querySelector('button');
  ok(/^November bisher/.test(foTx(b)), foTx(b)); ok(/0 Fahrten/.test(foTx(b)), 'keine Fahrten'); ok(!/Fitness/.test(foTx(b)), 'ohne 42 Tage Daten keine Fitness');
  eq(b.getAttribute('onclick'), "goPg('rc')"); b.click(); eq(a.$('pg'), 'rc', 'Monatsrückblick');
  a.$("S.arch = [{id:'r0', d:'2026-09-01', n:'Runde', km:40, sec:3600, tss:60}, {id:'r1', d:'2026-11-03', n:'Runde', km:30, sec:5400, tss:70}, {id:'r2', d:'2026-11-08', n:'Runde', km:20, sec:1800, tss:30}]; save()");
  ({fom} = foPg(a)); const t = foTx(fom.querySelector('button')); ok(/2 Fahrten · 2:00 Std\./.test(t), 'Summe des Monats: ' + t);
  ok(/Fitness (gleich|\+\d+|−\d+)/.test(t), 'Fitness ab 42 Tagen: ' + t); ok(/kein Leistungsmaß/.test(fom.textContent), 'Erklärung zur Fitness');
  /* Korrektur 2: 42 Tage müssen vor dem Monatsersten liegen, nicht nur vor heute */
  a.$("S.arch = [{id:'q0', d:'2026-10-01', n:'Runde', km:40, sec:3600, tss:60}, {id:'q1', d:'2026-11-03', n:'Runde', km:30, sec:5400, tss:70}]; save()");
  a.setNow(at(2026, 11, 25)); ({fom} = foPg(a)); ok(!/Fitness/.test(foTx(fom.querySelector('button'))), 'Daten erst ab 1.10.: keine Fitness im November: ' + foTx(fom.querySelector('button')));
  a.$("S.arch = [{id:'r0', d:'2026-09-01', n:'Runde', km:40, sec:3600, tss:60}, {id:'r1', d:'2026-11-03', n:'Runde', km:30, sec:5400, tss:70}, {id:'r2', d:'2026-11-08', n:'Runde', km:20, sec:1800, tss:30}]; save()");
  a.setNow(at(2026, 12, 5)); ({fom} = foPg(a)); ok(/^November 2 Fahrten/.test(foTx(fom.querySelector('button'))), 'bis zum 7.: Vormonat ohne „bisher“: ' + foTx(fom.querySelector('button')));
  a.setNow(at(2026, 12, 8)); ({fom} = foPg(a)); ok(/^Dezember bisher 0 Fahrten/.test(foTx(fom.querySelector('button'))), 'ab dem 8.: laufender Monat: ' + foTx(fom.querySelector('button')));
  a.noErrors();
});

test('Meilensteine: letzter erreichter mit Woche, nächster erreichbarer; Summen seit Planstart ohne TSS', async () => {
  const a = await foApp(); foWeek(a, 3); a.$("S.p.wh = {1:{n:4, nd:4, pm:300, dm:300}, 2:{n:4, nd:4, pm:300, dm:300}}; save()");
  const {fos} = foPg(a), ms = [...fos.querySelectorAll('.fo-ms')].map(foTx); eq(ms.length, 2, 'letzter und nächster: ' + ms.join(' | '));
  ok(/Woche [12]$/.test(ms[0]), 'erreicht mit Woche: ' + ms[0]); ok(!/Woche \d+$/.test(ms[1]), 'nächster ohne Woche: ' + ms[1]);
  const tw = foTx(fos.querySelector('.fo-tw')); ok(/^8 Einheiten/.test(tw), 'Summe Einheiten: ' + tw); ok(!/TSS|kcal|Kalorien/.test(foTx(fos)), 'kein TSS, keine Kalorien');
  a.noErrors();
});

test('Tippflächen bei 375 pt: alle Knöpfe der neuen Karten mindestens 44 pt, nichts ragt heraus, hell und dunkel', async () => {
  const a = await foApp(); foWeek(a, 3); a.$("S.p.targetTime = '4:15'; S.p.tgtMan = true; S.p.wh = {1:{n:4, nd:4}, 2:{n:4, nd:3}}; save()");
  a.f.style.width = '375px'; await a.tick(30);
  for (const dark of [false, true]) {
    a.$(`document.documentElement.classList.toggle('dark', ${dark})`); const {D} = foPg(a); await a.tick(30);
    const B = [...D.querySelectorAll('#fx-fos button, #fx-fow button, #fx-fom button, #fx-fos [onclick], #fx-fom [onclick]')]; ok(B.length >= 5, 'klickbare Elemente: ' + B.length);
    B.forEach(b => { const r = b.getBoundingClientRect(); ok(r.height >= 44 && r.width >= 44, `Tippfläche ${foTx(b).slice(0, 30)}: ${Math.round(r.width)}×${Math.round(r.height)}`); ok(r.right <= 375.5, 'innerhalb 375 pt: ' + foTx(b).slice(0, 30)); });
    ok(D.documentElement.scrollWidth <= 375, 'keine waagrechte Verschiebung: ' + D.documentElement.scrollWidth);
    /* Breitere Schrift (Linux, große Systemschrift): „Heute“ darf den anderen Tagen keinen Platz wegnehmen */
    D.querySelector('#fx-fow .fo-dt').style.letterSpacing = '3px'; await a.tick(30);
    const br = [...D.querySelectorAll('#fx-fow .fo-dy button')].map(b => b.getBoundingClientRect().width); eq(br.length, 7);
    ok(Math.min(...br) >= 44 && Math.max(...br) - Math.min(...br) < .5, 'Tage gleich breit, auch mit breiter Schrift: ' + br.map(Math.round));
  }
  a.noErrors();
});

test('Englisch: Saison, Diese Woche und Monatszeile vollständig übersetzt, keine deutschen Reste', async () => {
  const a = await foApp(); foWeek(a, 6);
  a.$("S.p.targetTime = '4:15'; S.p.tgtMan = true; S.p.wh = {1:{n:4, nd:4}, 2:{n:4, nd:4}, 3:{n:4, nd:4, sick:1}, 4:{n:3, nd:3, rec:1}, 5:{n:4, nd:4}}; S.p.ftpH = [{d:S.p.start, v:240}, {d:iso(-3), v:250}];");
  a.$("S.arch = [{id:'r0', d:'2026-09-01', n:'Runde', km:40, sec:3600, tss:60}, {id:'r1', d:iso(-2), n:'Runde', km:30, sec:5400, tss:70}]; save()");
  a.$('vo2Add')(a.$('vo2Make')('G', '2026-08-01', 50, {weight:75}, {id:'g1', src:'manual'})); a.$('vo2Add')(a.$('vo2Make')('G', a.$('iso(-1)'), 54, {weight:75}, {id:'g2', src:'manual'})); a.$('save()');
  const de = /\b(Tage?|Woche|Wochen|Phase|geplant|gefahren|kürzer|Prognose|Spanne|Noch kein Wert|Einheiten|Serie|Fahrten?|bisher|heute|Heute|schneller|langsamer|nötig|Gewicht|Planstart|Planende|Im Plan|Rückstand|Nächstes|erledigt|Std\.|Ruhetag|Erste|Halbzeit|Entlastung|Formaufbau|Stunden|seit|Watt pro Kilo|Dein Ziel|geschätzt|stabil|Zwischenevent|Renntag|Aufbau|Basis|Spitze|Höhe)\b|[äöüß„]/;
  for (const lage of ['normal', 'ftp', 'vorstart', 'geschafft']) {
    const b = lage === 'normal' ? a : lage === 'ftp' ? await foApp(foFtp()) : lage === 'vorstart' ? await foApp(foEv({startDate:'2026-12-07'})) : await foApp(foFtp());
    if (lage === 'geschafft') { b.setNow(at(2027, 3, 10)); }
    await b.en(); b.w.goPg(null); b.w.__iMiss = new Map(); b.w.goPg('state'); const D = b.w.document, fos = D.getElementById('fx-fos'), fow = D.getElementById('fx-fow'), fom = D.getElementById('fx-fom');
    [fos, fow, fom].filter(Boolean).forEach(e => { const t = e.innerText.replace(/\s+/g, ' ') + ' ' + [...e.querySelectorAll('[aria-label]')].map(x => x.getAttribute('aria-label')).join(' ');
      const m = t.match(de); ok(!m, `${lage}: deutscher Rest „${m && m[0]}“ in ${e.id}: ${t.slice(Math.max(0, (m && m.index || 0) - 60), (m && m.index || 0) + 60)}`); });
    if (lage === 'normal') { const wk = [...fos.querySelectorAll('.fo-k')].find(k => /^Watts per kilo/.test(foTx(k.querySelector('.fo-ks')))), lb = fow && [...fow.querySelectorAll('.fo-k3k .fo-ks')].map(foTx);
      ok(wk && /\b3\.3\s*W\/kg/.test(foTx(wk)) && !/\d,\d/.test(foTx(wk)), 'W/kg mit Punkt: ' + foTx(wk)); ok(lb && lb.includes('Streak'), 'kurzes Kachel-Label: ' + lb); }
    /* „Woche {0}: {1}/{2} · Jahr“ stammt aus rcSub (Menüzeile Rückblicke, vor F68) und ist als eigener Befund gemeldet */
    eq([...b.w.__iMiss.keys()].filter(k => k !== 'Woche {0}: {1}/{2} · Jahr'), [], lage + ': englisch vollständig');
    if (lage === 'normal') { const t = b.$("DYK.find(x => x[0] === 'fos')"); ok(t, 'Hinweis'); ok(b.w.trText(t[1]) !== t[1] && b.w.trText(t[2]) !== t[2] && !/[äöüß„]/.test(b.w.trText(t[1])), 'Hinweis englisch: ' + b.w.trText(t[1]) + ' / ' + b.w.trText(t[2])); } b.noErrors();
  }
});

test('Hinweis „Wusstest du schon?“ führt zur Saison-Karte; stilles Update ohne Neuigkeiten-Eintrag', async () => {
  const a = await foApp(); const t = a.$("DYK.find(x => x[0] === 'fos')"); ok(t && t[3] === "dykSet('state', 'fos')", 'Knopf mit Anker');
  a.$('navGo(null)'); a.w.dykSet('state', 'fos'); await a.tick(120); eq(a.$('pg'), 'state', 'Fortschritt geöffnet'); ok(a.w.document.getElementById('fx-fos'), 'Anker #fx-fos');
  ok(a.$('APP_VERSION') >= 269, 'Version'); eq(a.$("WN_DATA['269']"), undefined, 'kein Eintrag „Neu in dieser Version“ für 269');
  ok(!a.$("Object.values(WN_DATA).flat().some(x => /Skyline|Meilenstein|Saison auf einen Blick|Fortschritt neu/.test(x.de || ''))"), 'nirgends ein Neuigkeiten-Text zu F68');
  const v = await (await fetch('../public/version.json', {cache:'no-store'})).json(); eq(v.build, a.$('APP_BUILD'), 'Build-ID in version.json und App gleich'); eq(v.version, a.$('APP_VERSION'), 'Version in version.json und App gleich');
  a.noErrors();
});

test('Aufbau-Effekt der Skyline: bei jedem Aufruf der Seite, nicht bei render() auf der Seite, nie bei „Bewegung reduzieren“', async () => {
  const a = await foApp(), an = x => x.w.document.getElementById('fo-sky').classList.contains('fo-anim'); foPg(a); ok(an(a), 'erstes Öffnen');
  await a.tick(80); a.$('render()'); const s2 = a.w.document.getElementById('fo-sky'); ok(an(a), 'zweites render() während des Aufbaus bricht nicht ab'); ok(/--hsv:\s*-\d+ms/.test(s2.getAttribute('style') || ''), 'fortgesetzt: ' + s2.getAttribute('style'));
  await a.tick(1900); a.$('render()'); ok(!an(a), 'nach dem Aufbau kein Neustart durch render()');
  a.$('navGo(null)'); foPg(a); ok(an(a), 'Rückkehr von „Heute“: wieder'); ok(!/--hsv/.test(a.w.document.getElementById('fo-sky').getAttribute('style') || ''), 'von vorn');
  await a.tick(60); a.$("goPg('sform')"); foPg(a); ok(an(a) && !/--hsv/.test(a.w.document.getElementById('fo-sky').getAttribute('style') || ''), 'Rückkehr von der Unterseite, auch schnell: von vorn');
  const d = await boot({store:a.store()}); d.w.matchMedia = q => ({matches:/prefers-reduced-motion:\s*reduce/.test(q), media:q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}});
  foPg(d); ok(!an(d), 'reduzierte Bewegung: kein Effekt');
  [a, d].forEach(x => x.noErrors());
});

test('Altdaten und alte Sicherung: Plan ohne ftpH, Wochenbilanzen ohne rec/sick/pm, Seite ändert nichts am Speicher', async () => {
  const a = await foApp(); foWeek(a, 4);
  a.$("delete S.p.ftpH; S.p.wh = {1:{n:4, nd:3}, 2:{n:4, nd:4}, 3:{n:5, nd:1}}; delete S.vo2; delete S.arch; save()");
  const st = a.store(), b = await boot({now:a.$('Date.now()'), store:st}); const s0 = b.$('JSON.stringify(S)');
  const {fos, fow, fom} = foPg(b); ok(fos && fow && fom, 'Seite vollständig'); const s1 = b.$('JSON.stringify(S.vo2 && !S.vo2.length ? (({vo2, ...r}) => r)(S) : S)'); /* vo2List() legt eine leere Liste an (vor F68) */ if (s1 !== s0) { const A = JSON.parse(s0), B = JSON.parse(s1); throw new Fail('Seite öffnen ändert den Zustand: ' + Object.keys({...A, ...B}).filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k])).map(k => k + ': ' + String(JSON.stringify(A[k])).slice(0, 200) + ' → ' + String(JSON.stringify(B[k])).slice(0, 200)).join(' | ')); }
  ok(!Object.keys(b.store()).some(k => /\.fo\.(?!anim)/.test(k)), 'kein neuer Speicher außer dem Merker');
  /* Rückfall: Fehler in der Saison-Karte → bisherige Wochenkarte statt leerer Seite */
  b.$('elog = () => {}; foSaison = () => { throw new Error("x"); }'); b.page('state'); ok(/Diese Woche|Trainingszustand/.test(b.text()), 'Rückfall stateCard');
  a.noErrors();
});
