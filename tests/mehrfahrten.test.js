/* F30: Mehrere Fahrten an einem Tag (Anfahrt wurde als Training gewertet) */
R.file = 'mehrfahrten';
/* Synthetische Fahrt mit 1 Hz ab t0 (Sekunden): Abschnitte [Dauer s, Watt, Puls], Strecke nach Osten (draußen) */
function mfRideR(t0, segs, name){
  const pts = []; let t = t0, d = 0, k = 0;
  segs.forEach(([sec, w, h]) => { for (let i = 0; i < sec; i++) { d += 8; pts.push({t:t++, d, a:200 + Math.sin(k / 500) * 20, p:w == null ? null : w + ((k * 7) % 5) - 2, h, lat:50.1 + d / 2e6, lon:8.6 + d / 1e6}); k++; } });
  return {pts, ses:[], name:name || 'Fahrt'};
}
const mfT = (h, mi, dd = 10) => at(2026, 11, dd, h, mi) / 1000;
/* Wie der Garmin-Abgleich: einlesen, Zeitreihe anhängen, sofort zuordnen (exeAuto) */
function mfImp(a, r, name){ a.w.__r = r; return a.$(`(() => { const x = summarize(__r, ${JSON.stringify(name)}); x.n = ${JSON.stringify(name)}; x.src = 'garmin'; vzAttach(x, __r); const hw = hrHist(__r, 600); if (hw) x.hrW = hw; S.man = S.man || []; S.man.push(x); exeAuto(x, streamOf(__r), hrHist(__r)); return x.id; })()`); }
/* Plan mit Schwelleneinheit am Dienstag (10.11.2026, Uhr steht auf Mittwoch 11.11.) */
const THR = {t:'thr', n:'Schwelle 3×12', m:75, lo:95, hi:105, cad:'90 U/min', st:'3 × 12 Min. an der Schwelle', iv:{reps:3, work:12, rest:5, lo:95, hi:105, wu:15, cd:9}};
async function mfBoot(unit){
  const a = await boot(); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-06-20', ftp:250, hours:8});
  a.$(`S.p.start = '2026-11-09'; S.wk = 1; S.plan = genWeek(S.p, 1); S.plan[1] = ${JSON.stringify(unit || THR)}; S.done = {}; S.p.exe = {}; S.p.exeP = {}; S.p.extra = {}; S.man = []; cheerShow = null; save();`);
  eq(a.$('dstr(1)'), '2026-11-10', 'Dienstag der Planwoche'); return a;
}
/* Anfahrt 20 Min. locker, 8 Min. Pause, Training 75 Min. mit 3 × 12 Min. Schwelle */
const RIDE_A = () => mfRideR(mfT(17, 0), [[1200, 140, 118]], 'Anfahrt');
const RIDE_B = (t0 = mfT(17, 28)) => mfRideR(t0, [[900, 150, 125], [720, 250, 165], [300, 140, 135], [720, 250, 168], [300, 140, 136], [720, 252, 170], [540, 140, 130]], 'Training');
const mfKey = '1-1';
/* F70: Die Woche zeigt die Karte des gewählten Tages. Heute (Mittwoch) ist vorgewählt, die Rückfrage vom Dienstag ist an der Zeile zu erkennen; danach Dienstag antippen */
const mfWoche = (a, offen) => { a.page('week'); const z = [...a.w.document.querySelectorAll('#wt-l .wt-row')].map(r => /Zuordnung offen|Assignment open/.test(r.innerText)); eq(z, [false, offen, false, false, false, false, false], '„Zuordnung offen“ an der Zeile'); return a.tag(1); };

test('Testfall: Anfahrt + Training, bisher wurde die Anfahrt bewertet, jetzt das Training', async () => {
  const a = await mfBoot();
  const A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training');
  /* Verhalten vor F30 (nur exeAuto): erste Fahrt des Tages = Einheit, zweite = Zusatzfahrt */
  eq(a.$(`S.p.exe['${mfKey}'].rid`), A, 'bisher: Anfahrt zugeordnet'); const s0 = a.$(`S.p.exe['${mfKey}'].score`); ok(a.$(`!!S.p.extra['${B}']`), 'bisher: Training als Zusatzfahrt');
  R.f30 = {oldScore:s0, oldGrade:a.$(`S.p.exe['${mfKey}'].grade`)};
  const t = a.$(`mfAfterImport(['2026-11-10'])`);
  eq(a.$(`S.p.exe['${mfKey}'].rid`), B, 'jetzt: Training zugeordnet'); ok(a.$(`S.p.exe['${mfKey}'].score`) >= 85, 'Training gut bewertet'); ok(a.$(`!!S.p.extra['${A}'] && !S.p.extra['${B}']`), 'Anfahrt ist Zusatzfahrt, Training nicht mehr');
  const sc = a.$(`(() => { const R = mfCompute('2026-11-10'); return R.cands.map(c => [c.ids.join('+'), c.sc['${mfKey}'].v]); })()`);
  R.f30.scores = sc; ok(sc.find(z => z[0] === B)[1] > .8 && sc.find(z => z[0] === A)[1] < .2, 'Passwerte: ' + JSON.stringify(sc));
  eq(a.$(`S.p.mf.sug['2026-11-10']`), [A, B, 8], 'Vorschlag „Zusammenführen“ (8 Min. Pause)'); ok(!a.$(`S.p.mf.ask['2026-11-10']`), 'keine Rückfrage, Zuordnung ist eindeutig');
  ok(/3 × 12 Min\. Schwelle erkannt/.test(t), 'Meldung nennt den Grund: ' + t); ok(/Zusammenführen/.test(t), 'Meldung nennt den Vorschlag');
  const wk = mfWoche(a, true); ok(/Gehören diese Fahrten zusammen\?/.test(wk) && /2 Fahrten an diesem Tag/i.test(wk), 'Karte in der Woche');
  a.noErrors();
});

test('Pause 3 Std. (morgens Pendeln, abends Training): kein Vorschlag, Training zugeordnet', async () => {
  const a = await mfBoot();
  const A = mfImp(a, mfRideR(mfT(7, 30), [[1800, 135, 115]], 'Arbeitsweg'), 'Arbeitsweg'), B = mfImp(a, RIDE_B(mfT(18, 0)), 'Training'); a.$(`mfAfterImport(['2026-11-10'])`);
  eq(a.$(`S.p.exe['${mfKey}'].rid`), B); ok(!a.$(`S.p.mf.sug['2026-11-10']`), 'kein Vorschlag „Zusammenführen“'); ok(a.$(`!!S.p.extra['${A}']`)); a.noErrors();
});

test('Zwei geplante Einheiten (Pendeltag) und zwei Fahrten: richtige Kreuzzuordnung', async () => {
  const unit = {t:'com', n:'Pendeln', m:60, parts:[{lbl:'Hinweg', m:30, lo:56, hi:70}, {lbl:'Rückweg', m:30, iv:{reps:2, work:8, rest:4, lo:88, hi:94, wu:5, cd:5}}]};
  const a = await mfBoot(unit);
  /* Intervalle morgens, lockere Fahrt abends: nach Uhrzeit allein würde die App es genau falsch herum zuordnen */
  const I = mfImp(a, mfRideR(mfT(7, 30), [[300, 140, 120], [480, 228, 160], [240, 140, 130], [480, 230, 162], [300, 140, 128]], 'Intervalle'), 'Intervalle');
  const E = mfImp(a, mfRideR(mfT(17, 30), [[1800, 150, 118]], 'Locker'), 'Locker');
  eq(a.$(`exePArr(1, 1).map(e => e && e.rid)`), [I, E], 'bisher: nach Uhrzeit (falsch)');
  a.$(`mfAfterImport(['2026-11-10'])`);
  eq(a.$(`exePArr(1, 1).map(e => e && e.rid)`), [E, I], 'jetzt: Hinweg locker, Rückweg Intervalle'); ok(a.$(`exePArr(1, 1)[1].score`) >= 80, 'Intervalle gut bewertet'); a.noErrors();
});

test('Zwei ähnlich passende Fahrten: Rückfrage, vorläufige Zuordnung, Antwort wird gemerkt', async () => {
  const a = await mfBoot({t:'base', n:'Grundlage', m:60, lo:56, hi:72, cad:'90 U/min', st:'Locker'});
  const A = mfImp(a, mfRideR(mfT(8, 0), [[3600, 165, 125]], 'Morgens'), 'Morgens'), B = mfImp(a, mfRideR(mfT(18, 0), [[3540, 160, 124]], 'Abends'), 'Abends');
  a.$(`mfAfterImport(['2026-11-10'])`); const q = a.$(`S.p.mf.ask['2026-11-10']`); ok(q && q.open && q.unit === mfKey, 'Rückfrage offen');
  const cur = a.$(`S.p.exe['${mfKey}'].rid`); ok(a.$(`S.p.mf.r['${cur}'].prov`) === 1, 'vorläufig'); { const t = mfWoche(a, true); ok(/Welche Fahrt war dein Training\?/.test(t) && /vorläufig/.test(t), 'Rückfrage in der Woche'); };
  const other = cur === A ? B : A; a.w.mfAnswer('2026-11-10', other);
  eq(a.$(`S.p.exe['${mfKey}'].rid`), other, 'Antwort übernommen'); ok(a.$(`S.p.mf.ask['2026-11-10'].done`), 'Rückfrage erledigt'); { const t = mfWoche(a, false); ok(/2 Fahrten an diesem Tag/i.test(t) && !/Welche Fahrt war dein Training\?/.test(t), 'Rückfrage weg, Karte des Tages bleibt'); }
  a.$(`mfAfterImport(['2026-11-10'])`); eq(a.$(`S.p.exe['${mfKey}'].rid`), other, 'keine erneute Frage, Antwort bleibt'); ok(!a.$(`S.p.mf.ask['2026-11-10'].open`)); a.noErrors();
});

test('Gerät neu gestartet im 2. Intervall: zusammengeführt, kein Intervall über die Pause', async () => {
  const a = await mfBoot();
  const B1 = mfImp(a, mfRideR(mfT(17, 0), [[900, 150, 125], [720, 250, 165], [300, 140, 135], [360, 250, 165]], 'Teil 1'), 'Teil 1');
  const B2 = mfImp(a, mfRideR(mfT(17, 39, 10) + 60, [[360, 250, 166], [300, 140, 136], [720, 252, 170], [540, 140, 130]], 'Teil 2'), 'Teil 2');
  a.$(`mfAfterImport(['2026-11-10'])`); const sg = a.$(`S.p.mf.sug['2026-11-10']`); ok(sg && sg[2] <= 3, 'Vorschlag „Zusammenführen“ (2 Min. Pause)');
  a.w.mfJoin(B1, B2, 'suggestion-accepted'); const gid = a.$(`mfGid('${B1}')`); ok(gid, 'Gruppe angelegt'); eq(a.$(`S.p.mf.g['${gid}'].by`), 'suggestion-accepted');
  const e = a.$(`S.p.exe['${mfKey}']`); eq(e.rid, gid, 'Gruppe erfüllt die Einheit'); const brk = a.$(`S.man.find(x => x.id === '${B1}').sec`);
  ok(e.iv.every(f => !f.s || f.s + f.d <= brk || f.s >= brk), 'kein Intervall über die Abschnittsgrenze (' + brk + ' s): ' + JSON.stringify(e.iv.map(f => [f.s, f.d, f.st])));
  eq(e.iv.filter(f => f.st === 'in').length, 2, 'Intervall 1 und 3 erkannt, das geteilte zweite nicht als ein Block'); ok(a.$(`!!S.p.exe['${mfKey}'].ser.gaps.length`), 'Grafik mit sichtbarer Lücke');
  a.noErrors();
});

test('Gruppe: Summen, NP ohne Pause als Null, TSS nicht doppelt (Formkurve gleich)', async () => {
  const a = await mfBoot(); const A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training'); a.$(`mfAfterImport(['2026-11-10'])`);
  const day = () => a.$(`Math.round(vzDaily()['2026-11-10'])`), d0 = day(), ra = a.$(`S.man.find(x => x.id === '${A}')`), rb = a.$(`S.man.find(x => x.id === '${B}')`);
  eq(d0, ra.tss + rb.tss, 'Tages-TSS = Summe beider Fahrten');
  a.w.mfJoin(A, B); const gid = a.$(`mfGid('${A}')`), e = a.$(`S.p.exe['${mfKey}']`);
  eq(e.sec, ra.sec + rb.sec, 'Dauer summiert (Pause nicht)'); eq(e.tss, ra.tss + rb.tss, 'TSS summiert'); near(e.km, ra.km + rb.km, .11, 'Distanz summiert');
  const np = Math.round(Math.pow((ra.np ** 4 * ra.sec + rb.np ** 4 * rb.sec) / (ra.sec + rb.sec), .25)); eq(e.np, np, 'NP über die Bewegungszeit beider Fahrten');
  ok(e.np > Math.round((ra.np * ra.sec + rb.np * rb.sec) / (ra.sec + rb.sec + 480)), 'Pause nicht als 0 W eingerechnet');
  eq(day(), d0, 'Formkurve: gleicher Tages-TSS als Gruppe'); a.w.mfCommute(A); eq(day(), d0, '… und nach dem Markieren als Pendeln');
  eq(a.$(`S.p.extra['${gid}'] ? 'g' : (S.p.exe['${mfKey}'] || {}).rid`), B, 'Gruppe als Pendeln: Training wieder allein zugeordnet'); a.noErrors();
});

test('Pendeln markiert: zählt zur Belastung, keine Bewertung, Einheit bleibt offen', async () => {
  const a = await mfBoot(); const A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training'); a.$(`mfAfterImport(['2026-11-10'])`);
  const d0 = a.$(`Math.round(vzDaily()['2026-11-10'])`);
  a.w.mfCommute(A); ok(!a.$(`S.p.extra['${A}']`), 'Pendelfahrt ist keine Zusatzfahrt'); eq(a.$(`S.lb['${A}'].k`), 'c', 'Logbuch: Pendeln'); eq(a.$(`S.p.exe['${mfKey}'].rid`), B);
  a.w.mfCommute(B); ok(!a.$(`S.p.exe['${mfKey}']`), 'beide Pendeln: Einheit ohne Bewertung'); ok(!a.$('S.done[1]'), 'Einheit bleibt offen'); a.$('analyze()'); ok(!a.$('S.done[1]'), 'auch nach dem Abgleich offen');
  eq(a.$(`Math.round(vzDaily()['2026-11-10'])`), d0, 'Belastung unverändert');
  a.$("lbF = 'c'"); const lb = a.page('logbook'); ok(/Anfahrt\/Pendeln/.test(lb) && /Pendeln/.test(lb), 'Filter „Pendeln“ im Logbuch'); a.$("lbF = 'all'"); a.noErrors();
});

test('Nutzerzuordnung übersteht erneuten Import und Neuberechnung', async () => {
  const a = await mfBoot(); const A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training'); a.$(`mfAfterImport(['2026-11-10'])`);
  a.w.mfTrain(A, mfKey); eq(a.$(`S.p.exe['${mfKey}'].rid`), A, 'Nutzer wertet die Anfahrt als Training'); eq(a.$(`S.p.mf.r['${A}'].src`), 'user');
  ok(/Neu bewertet nach Änderung der Zuordnung/.test(a.$(`S.p.exe['${mfKey}'].adj`)), 'Vermerk „neu bewertet“');
  const C = mfImp(a, mfRideR(mfT(20, 0), [[1500, 150, 120]], 'Abends'), 'Abends'); a.$(`mfAfterImport(['2026-11-10'])`); a.$('exeHrSync(true)'); a.$(`mfResolve('2026-11-10', {force:1, re:1})`);
  eq(a.$(`S.p.exe['${mfKey}'].rid`), A, 'bleibt nach Import und Neuberechnung'); ok(a.$(`!!S.p.extra['${C}'] && !!S.p.extra['${B}']`)); a.noErrors();
});

test('Rückgängig stellt den Zustand exakt wieder her, Trennen stellt Einzelfahrten wieder her', async () => {
  const a = await mfBoot(); const A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training'); a.$(`mfAfterImport(['2026-11-10'])`); a.$('save()');
  const st = () => a.$(`JSON.stringify([MF_SK.map(k => S[k]), MF_PK.map(k => S.p[k])])`), s0 = st();
  a.w.mfJoin(A, B); ok(st() !== s0); ok(/Fahrten zusammengeführt/.test(a.text()), 'Hinweis mit „Rückgängig“'); a.w.mfUndoGo(); eq(st(), s0, 'Zusammenführen rückgängig: exakt');
  a.w.mfCommute(A); a.w.mfUndoGo(); eq(st(), s0, 'Pendeln rückgängig'); a.w.mfTrain(A, mfKey); a.w.mfUndoGo(); eq(st(), s0, 'Als Training werten rückgängig');
  a.w.mfJoin(A, B); const gid = a.$(`mfGid('${A}')`); a.w.mfSplit(gid);
  ok(!a.$(`mfGid('${A}')`), 'Gruppe aufgelöst'); eq(a.$(`S.p.exe['${mfKey}'].rid`), B, 'wieder Einzelfahrten, Training zugeordnet'); ok(a.$(`!!S.p.extra['${A}']`)); ok(!a.$(`S.p.mf.sug['2026-11-10']`), 'Getrennt: keine erneute Frage');
  a.noErrors();
});

test('Bestwerte: Maximum der Einzelfahrten, nichts über die Pause', async () => {
  const a = await mfBoot(); const A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training'); a.$(`mfAfterImport(['2026-11-10'])`);
  const pb0 = a.$('JSON.stringify(S.pb || {})'), mm0 = a.$('Object.keys(S.mm || {}).sort().join()');
  a.w.mfJoin(A, B); const gid = a.$(`mfGid('${A}')`);
  eq(a.$('JSON.stringify(S.pb || {})'), pb0, 'Bestwerte unverändert'); eq(a.$('Object.keys(S.mm || {}).sort().join()'), mm0, 'Leistungsprofil nur je Fahrt, keine Gruppe'); ok(!a.$(`S.p.exe['${mfKey}'].pr`), 'kein neuer Bestwert aus der Gruppe');
  eq(a.$(`mfCand(['${A}', '${B}'], '${gid}').a.m20`), a.$(`Math.max(S.man.find(x => x.id === '${A}').m20 || 0, S.man.find(x => x.id === '${B}').m20 || 0)`), '20-Min.-Wert = Maximum der Einzelwerte');
  a.noErrors();
});

test('Logbuch: Gruppe als ein Eintrag mit Abschnitten, Detail mit Menü „Zuordnung“', async () => {
  const a = await mfBoot(); const A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training'); a.$(`mfAfterImport(['2026-11-10'])`);
  a.w.lbOpenRide(B); let t = a.text(); ok(/Zuordnung/.test(t) && /Training: Schwelle 3×12/.test(t) && /3 × 12 Min\. Schwelle erkannt/.test(t), 'Detail mit Erklärtext');
  a.w.mfJoin(A, B); const gid = a.$(`mfGid('${A}')`); t = a.page('logbook'); ok(/1 Fahrt ·/.test(t), 'Wochenkopf zählt die Gruppe als eine Fahrt: ' + t.slice(0, 300)); ok(/2 Abschnitte/.test(t));
  a.w.lbOpenRide(gid); t = a.text(); ok(/2 Abschnitte/.test(t) && /Pause 8 Min\./.test(t) && /Zusammengeführt aus 2 Fahrten/.test(t), 'Gruppe aufgeklappt'); a.noErrors();
});

test('Sicherung und Altdaten: Zuordnung in der Datei, alte Stände ohne Zuordnung laden, Hinweis für alte Tage', async () => {
  const a = await mfBoot(); const A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training');
  /* Stand wie vor dem Update: Anfahrt zugeordnet, keine Zuordnungsdaten */
  a.$('delete S.p.mf; save()'); const store = a.store();
  const b = await boot({store}); b.$('cheerShow = null'); eq(b.$(`S.p.exe['${mfKey}'].rid`), A, 'alter Stand lädt unverändert');
  const wk = b.page('week'); ok(/An 1 Tag gab es mehrere Fahrten\. Zuordnung prüfen\?/.test(wk), 'einmaliger Hinweis'); eq(b.$(`S.p.exe['${mfKey}'].rid`), A, 'nichts automatisch umbewertet');
  R.f30.oldDays = b.$('S.p.mf.old.days.length');
  b.$("mfMenu = 'old'"); ok(/Bisher: „Anfahrt“/.test(b.page('week')) && /neu: „Training“/.test(b.page('week')), 'Vorschlag je Tag');
  b.w.mfOldApply('2026-11-10'); eq(b.$(`S.p.exe['${mfKey}'].rid`), B, 'übernommen'); ok(!/Zuordnung prüfen\?/.test(b.page('week')), 'Hinweis erledigt');
  b.w.mfUndoGo(); eq(b.$(`S.p.exe['${mfKey}'].rid`), A, 'Rückgängig');
  b.$('save()'); await b.w.exportPlans(); await b.tick(20); const d = b.w.__downloads.find(x => /\.json$/.test(x.name)), txt = await d.blob.text(); ok(/\\"mf\\":|"mf":/.test(txt), 'Zuordnung in der Sicherungsdatei');
  b.noErrors();
});

test('Englisch: Karte, Rückfrage und Menü übersetzt', async () => {
  const a = await mfBoot(); const A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training'); a.$(`mfAfterImport(['2026-11-10'])`);
  await a.en(); a.$(`mfMenu = 'w${A}'`); const t = mfWoche(a, true);
  ok(/Do these rides belong together\?/.test(t) && /Mark as commute/.test(t) && /2 rides on this day/i.test(t), 'Englisch'); ok(!/Gehören diese Fahrten/.test(t)); a.noErrors();
});

/* ---------- F73: Pendeln nach einer bewerteten Fahrt ausgeschaltet (13a) ----------
   Heute ist Donnerstag, 12.11.2026. Pendeltag mit zwei Wegen zu je 60 Min., der Hinweg ist gefahren und bewertet, es sind 0 °C. */
const pdKey = '1-3';
const pdWx = (T, C, G) => `(() => { S.wx = {lat:48, lon:11, name:'X'}; S.wxH = 17; const t = [], q = v => t.map(() => v); for (let d = 0; d < 3; d++) for (let h = 0; h < 24; h++) t.push(iso(d) + 'T' + String(h).padStart(2, '0') + ':00'); S.wxData = {at:Date.now(), lat:48, lon:11, t, T:q(${T}), P:q(${T}), R:q(0), W:q(8), C:q(${C || 1}), G:q(${G || 15})}; })()`;
const PD_IV = {reps:3, work:12, rest:5, lo:88, hi:93, wu:15, cd:9};
async function pdApp(o){
  o = o || {}; const a = await boot({now:at(2026, 11, 12)});
  makePlan(a, {goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:true, commute:[false, true, false, true, false, false, false], commuteMin:60});
  a.$(`S.coach = {on:true, name:'Alex', ton:'sachlich'}; S.hlthOk = true; coDataDays = () => 160; ${pdWx(0)}; S.p.start = iso(-3); S.wk = 1; S.done = {}; S.p.exe = {}; S.p.exeP = {}; S.p.extra = {}; S.man = []; cheerShow = null;
    S.plan[3] = {...D('com', 'Pendeln', 120, 56, 72, '90 U/min', 'x', 'y'), parts:[{lbl:'Hinweg', m:60, lo:56, hi:72}, {lbl:'Rückweg', m:60, lo:56, hi:72}]}; S.plan[4] = D('base', 'Grundlage Z2', 75, 56, 72, '90 U/min', 'x', 'y'); save(); render()`);
  if (!o.ohne) { mfImp(a, mfRideR(mfT(7, 30, 12), [[3600, o.watt || 150, 125]], 'Hinweg'), 'Hinweg'); a.$('save(); render()'); }
  return a;
}
const PD_AUS = (n, iv) => `S.plan[3] = {...${iv ? `D('sst', 'Sweet Spot 3×12', ${n}, 88, 93, '90 U/min', 'x', 'y'), iv:${JSON.stringify(PD_IV)}` : `D('base', 'Grundlage Z2', ${n}, 56, 72, '90 U/min', 'x', 'y')`}, noCom:true, orig:S.plan[3]}; save(); render();`;
const pdJ = (a, c) => JSON.parse(a.$(`JSON.stringify(${c})`) || 'null'), pdE = a => pdJ(a, `S.p.exe['${pdKey}'] || null`);
const pdKarte = a => { a.page(null); return a.$("(document.getElementById('fx-cocard') || {textContent:''}).textContent"); };
const PD_FEHLT = /Rückweg fehlt|fehlt noch|Rolle|Return leg/;
/* Alle Lesestellen: Karte samt „Mehr“, Woche, Fenster (Tag und früherer Teil), Logbuch, Paket des Coachs */
const pdNirgends = (a, was) => {
  const o = {Karte:pdKarte(a)}; a.page('week'); a.tag(3); o.Woche = a.voll(); a.page('logbuch'); o.Logbuch = a.voll();
  ['', '-0'].forEach(s => { a.$(`exeShow = '${pdKey}${s}'`); o['Fenster' + s] = a.$(`(() => { const d = document.createElement('div'); d.innerHTML = exeModal(); return d.textContent; })()`); ok(o['Fenster' + s].length > 50, was + ': Fenster' + s + ' nicht leer'); }); a.$('exeShow = null');
  o.Paket = a.$('(() => { const pk = coPack(), r = coRule(pk), f = dfxAkt(); return JSON.stringify([coKiPrep(pk, r), coDaFahrten(), f && dfxPaket(f), coReport(pk, r)]); })()');
  Object.entries(o).forEach(([k, t]) => ok(!PD_FEHLT.test(t), `${was}, ${k}: ${(PD_FEHLT.exec(t) || {index:0}).index} ${String(t).slice(Math.max(0, (PD_FEHLT.exec(t) || {index:0}).index - 80), ((PD_FEHLT.exec(t) || {index:0}).index) + 80)}`));
  return o;
};

test('F73, 1: Hinweg bewertet, Pendeln aus: nirgends „fehlt noch“, Note nur nach den Fachregeln, exeP unverändert', async () => {
  let a = await pdApp(); const vor = a.$('JSON.stringify(S.p.exeP)'); ok(pdE(a).partial && PD_FEHLT.test(pdKarte(a)), 'vorher offener Rückweg');
  a.$(PD_AUS(60)); let e = pdE(a); eq([e.partial, e.teilAus, e.tg, e.verdict, e.dn, a.$('S.done[3]')], [false, 1, undefined, 'ok', 1, true], '60 von 60: normale Bewertung, erledigt'); ok(e.score >= 85, 'Note ' + e.score);
  let o = pdNirgends(a, '60/60'); ok(/Erledigt für heute\. Morgen: „Grundlage Z2“\./.test(o.Karte), o.Karte); eq(a.$('JSON.stringify(S.p.exeP)'), vor, 'exeP');
  a = await pdApp(); a.$(PD_AUS(90)); e = pdE(a); eq([e.tg, e.score, e.verdict, e.dn], ['kurz', null, 'ok', 1], '60 von 90: ohne Note');
  o = pdNirgends(a, '60/90'); ok(/60 Minuten gefahren, kürzer als geplant\./.test(o.Karte) && /Nachholen musst du nichts\./.test(o.Karte) && !/verfehlt|deutlich kürzer|Sehr gut|Stark/.test(o.Karte), o.Karte);
  eq(a.$('coFahrtSatz(coFahrtHeute().e, coFahrtHeute().k || coFahrtKey(coFahrtHeute().e, {}), 0)'), 'Für heute erledigt: 60 Minuten gefahren, kürzer als geplant.', 'Rückmeldung'); a.noErrors();
  a = await pdApp(); a.$(PD_AUS(75, 1)); e = pdE(a); eq([e.tg, e.score, e.verdict, e.ftpEst || null, (e.acts || []).length], ['iv', null, 'ok', null, 0], 'Intervalltag ohne Note');
  o = pdNirgends(a, 'Intervalle'); ok(/60 Minuten gefahren, ohne die Intervalle\./.test(o.Karte) && !/verfehlt|zu locker/.test(o.Karte), o.Karte); ok(!a.$('aeSt().L.length'), 'keine Entlastung');
  await a.en(); const t = pdKarte(a); ok(/60 minutes ridden, without the intervals\./.test(t) && /No need to make it up\./.test(t), 'englisch: ' + t); a.noErrors();
  a = await pdApp({watt:215}); eq(pdJ(a, `S.p.exeP['${pdKey}'][0].verdict`), 'over', 'Hinweg zu schnell'); a.$(PD_AUS(90)); e = pdE(a); eq([e.verdict, e.score], ['over', null], 'zu schnell bleibt'); ok(e.msgs.length > 1, 'Hinweis bleibt: ' + e.msgs.join(' ')); a.noErrors();
});

test('F73, 2: derselbe Stand über wpCom, die Coach-Aktion, Rückgängig und die Originalwoche', async () => {
  const a = await pdApp(), p0 = a.$('JSON.stringify(S.p.exeP)');
  a.w.wpCom(1, 3); if (a.$('!!wpPend')) a.w.wpGo(); ok(!a.$('S.plan[3].parts') && pdE(a).teilAus === 1, 'wpCom'); pdNirgends(a, 'wpCom'); ok(a.$('wpComOk(1, 3)'), 'automatischer Haken sperrt den Knopf nicht');
  a.w.wpCom(1, 3); if (a.$('!!wpPend')) a.w.wpGo(); ok(a.$('!!S.plan[3].parts') && pdE(a).partial === true && !a.$('S.done[3]'), 'doch pendeln: offener Rückweg zurück, Haken weg');
  a.$(`coRun('Frage an den Coach', () => coWuEx({k:'nocom', i:3})); render()`); ok(pdE(a).teilAus === 1 && a.$('S.done[3]') === true, 'Coach-Aktion'); pdNirgends(a, 'Coach-Aktion');
  a.$('coWuEx({k:"docom", i:3}); render()'); ok(pdE(a).partial === true && !a.$('S.done[3]'), 'zurück'); eq(a.$('JSON.stringify(S.p.exeP)'), p0, 'exeP unverändert'); a.noErrors();
  /* „Rückgängig“ lädt den Schnappschuss von vor dem Ausschalten */
  a.$('bkUndo = null'); a.w.wpCom(1, 3); if (a.$('!!wpPend')) a.w.wpGo(); ok(pdE(a).teilAus === 1, 'aus'); await a.tick(50); const v = await a.$('bkGet(bkUndo.k)'); ok(v && v.state, 'Schnappschuss'); a.w.bkWriteRaw(v);
  const b = await boot({now:at(2026, 11, 12), store:a.store()}); ok(pdE(b).partial === true && b.$('!!S.plan[3].parts') && !b.$('S.done[3]'), 'Rückgängig: offener Rückweg'); eq(b.$('JSON.stringify(S.p.exeP)'), p0, 'exeP nach Rückgängig'); b.noErrors();
  /* Originalwoche: der geplante Tag kommt zurück, die Fahrt bleibt gesichert */
  const c = await pdApp(); c.$(PD_AUS(60)); c.w.resetWeek(); const m = c.$('S.plan[3].parts ? 1 : 0'), e = pdE(c); ok(m ? e.partial === true : !e || e.teilAus === 1 && !e.partial, 'Originalwoche: Bewertung passt zum Plan: ' + m); eq(pdJ(c, `S.p.exeP['${pdKey}']`).filter(Boolean).length, 1, 'exeP bleibt'); c.noErrors();
});

test('F73, 3: alter Speicherstand richtet sich beim Start selbst, danach ändert und speichert render() nichts mehr', async () => {
  const a = await pdApp(); a.$('__alt = JSON.stringify(S.p.exe)'); a.$(PD_AUS(60));
  a.$(`S.p.exe = JSON.parse(__alt); S.done = {3:true}; save()`); const b = await boot({now:at(2026, 11, 12, 9), store:a.store()});
  const e = pdE(b); eq([e.partial, e.teilAus, e.dn], [false, 1, 0], 'gerichtet, eigener Haken bleibt eigener'); ok(!PD_FEHLT.test(pdKarte(b)), 'Karte');
  b.$(`__n = 0; save = (f => (...z) => { __n++; return f(...z); })(save)`); const s = b.$('JSON.stringify([S.p.exe, S.p.exeP, S.done, S.lb, S.plan])');
  eq(b.$('exeTeilSync()'), false, 'nichts zu tun'); b.$('render(); render()'); eq(b.$('JSON.stringify([S.p.exe, S.p.exeP, S.done, S.lb, S.plan])'), s, 'zweites render'); eq(b.$('__n'), 0, 'kein Speichern'); b.noErrors();
});

test('F73, 4: aus, neu zugeordnet, wieder an: alter Stand samt Empfinden; Haken bleibt nach dem Zurücknehmen weg', async () => {
  const a = await pdApp(); a.$(`exeFeel(1, 3, 'rpe', 3); render()`); const e0 = pdE(a), p0 = a.$('JSON.stringify(S.p.exeP)'); eq(e0.rpe, 3, 'Empfinden am Pendeltag');
  a.$(PD_AUS(90)); a.$(`mfResolve(iso(0), {force:1, re:1}); analyze(); render()`); let e = pdE(a); eq([e.tg, e.score, e.rpe, e.partial], ['kurz', null, 3, false], 'mfResolve hält die Fachregel');
  a.$(`exeFeel(1, 3, 'rpe', 5); render()`); a.$('S.plan[3] = S.plan[3].orig; save(); render()'); e = pdE(a);
  eq([e.partial, e.score, e.grade, e.rpe, e.teilAus, !!a.$('S.done[3]')], [true, e0.score, e0.grade, 5, undefined, false], 'zurück'); eq(e.msgs, e0.msgs, 'Texte wie vorher'); eq(a.$('JSON.stringify(S.p.exeP)'), p0, 'exeP');
  a.$(PD_AUS(60)); eq(a.$('S.done[3]'), true); a.w.tick(3); a.$('render(); analyze(); save(); render()'); eq(!!a.$('S.done[3]'), false, 'zurückgenommen: nicht wieder gesetzt'); ok(a.$('coRule(coPack()).id') === 'R9', 'Tag ist wieder offen');
  a.w.tick(3); a.$('S.plan[3] = S.plan[3].orig; save(); render()'); eq(a.$('S.done[3]'), true, 'selbst gesetzter Haken bleibt'); a.noErrors();
});

test('F73, 6: echter offener Rückweg: Hinweis und Gewitterwarnung bleiben; von Hand abgehakt bleibt nur der Hinweis auf die fehlende Fahrt', async () => {
  const a = await pdApp(); a.$(pdWx(18, 95, 30)); a.$('save(); render()'); eq(a.$('coRule(coPack()).id'), 'R3', 'Gewitter vor dem Rückweg'); ok(/Rückweg fehlt noch/.test(pdKarte(a)), 'Hinweis bleibt');
  a.$('S.done[3] = true; save(); render()'); eq(a.$('coRule(coPack()).id'), 'OK', 'von Hand abgehakt: keine Empfehlung mehr'); ok(/Rückweg fehlt noch/.test(pdKarte(a)), 'fehlende Fahrt bleibt genannt'); a.noErrors();
  /* abgebrochene Fahrt (unter 60 %): die Einheit ist noch offen, die Warnung bleibt */
  const b = await pdApp({ohne:1}); b.$(`S.plan[3] = D('base', 'Grundlage Z2', 90, 56, 72, '90 U/min', 'x', 'y'); ${pdWx(18, 95, 30)}`); mfImp(b, mfRideR(mfT(7, 30, 12), [[1500, 150, 125]], 'Kurz'), 'Kurz'); b.$('save(); render()'); ok(!b.$('S.done[3]') && !!pdE(b), 'kurz bewertet, offen'); eq(b.$('coRule(coPack()).id'), 'R3', 'Gewitter bleibt'); b.noErrors();
});

test('F73, 8: Fahrt entfernen und Pulsgrenzen neu rechnen nach dem Ausschalten: kein Absturz, kein halber Stand', async () => {
  const a = await pdApp(); a.$(PD_AUS(90)); a.$('exeHrSync(true); render()'); eq([pdE(a).tg, pdE(a).score], ['kurz', null], 'Pulsgrenzen neu'); ok(!PD_FEHLT.test(pdKarte(a)));
  a.$('exePDel(1, 3, 0); save(); render()'); eq(pdE(a), null, 'Bewertung weg'); eq(!!a.$('S.done[3]'), false, 'automatischer Haken weg'); a.noErrors();
});

test('F73, 7. Fachregel: wieder Ruhetag: Zusatzfahrt statt „fehlt noch“; spätere Fahrt wird normal bewertet', async () => {
  let a = await pdApp(); const rid = pdJ(a, `S.p.exeP['${pdKey}'][0].rid`); a.$(`S.plan[3] = {...REST}; save(); render()`); eq(pdE(a), null, 'keine Einheit'); ok(a.$(`!!S.p.extra['${rid}']`), 'Zusatzfahrt'); ok(!PD_FEHLT.test(pdKarte(a)));
  a.noErrors();
  a = await pdApp(); a.$(PD_AUS(75, 1)); const r2 = mfImp(a, mfRideR(mfT(17, 30, 12), [[900, 140, 125], [720, 208, 160], [300, 130, 135], [720, 208, 162], [300, 130, 136], [720, 208, 163], [540, 130, 130]], 'Abend'), 'Abend'); a.$('mfAfterImport([iso(0)]); save(); render(); render()');
  const e = pdE(a); eq([e.rid, e.tg, e.teilAus], [r2, undefined, undefined], 'spätere Fahrt erfüllt die Einheit'); ok(e.score >= 80, 'Note ' + e.score); ok(!PD_FEHLT.test(pdKarte(a))); a.noErrors();
});

test('F73, 9: Wochenzahlen, Formkurve und Rückblick ohne Doppelzählung; Wochenwechsel hält den Stand', async () => {
  const a = await pdApp(); const Z = () => pdJ(a, `[whSum(S.p, 1, S.plan, S.done, S.actual), wdRech(1, S.plan, S.done, 3).dm, Object.values(vzDaily()).length, rcEvals().filter(e => e.day === iso(0)).map(e => e.rid)]`);
  const tag = () => a.$(`(() => { const D = vzDaily(), v = D instanceof Map ? D.get(iso(0)) : D[iso(0)]; return JSON.stringify(v === undefined ? null : v); })()`), t0 = tag();
  a.$(PD_AUS(60)); eq(tag(), t0, 'Tageswert der Formkurve'); const z = Z(); eq([z[0].nd, z[0].dm, z[1]], [1, 60, 60], 'eine Einheit, 60 Minuten'); eq(z[3].length, 1, 'Rückblick: eine Fahrt');
  a.$(PD_AUS(90)); const e0 = a.$(`JSON.stringify(S.p.exe['${pdKey}'])`); a.setNow(at(2026, 11, 17)); a.$('render(); render()'); eq(a.$('S.wk'), 2, 'neue Woche'); eq(a.$(`JSON.stringify(S.p.exe['${pdKey}'])`), e0, 'Bewertung bleibt'); a.page('logbuch'); ok(!PD_FEHLT.test(a.voll()), 'Logbuch'); a.noErrors();
});

/* ---------- F73, Korrekturrunde ---------- */
test('F73: Planwechsel: Die Vorwoche eines anderen Plans rechnet die Bewertung nicht um; alte Stände ohne Kennung ebenso', async () => {
  const a = await pdApp(); a.$("S.pid = 'B'; S.pname = 'B'; save()"); a.setNow(at(2026, 11, 17)); a.$('render(); save()'); eq([a.$('S.wk'), a.$('S.prevPlan.pid')], [2, 'B'], 'Vorwoche mit Kennung'); const vor = a.$(`JSON.stringify([S.p.exe, S.p.exeP])`); eq(pdE(a).partial, true);
  a.$(`(() => { const l = readLib(), b = l.plans.B, s = JSON.parse(JSON.stringify(b.snap)); s.wk = 1; s.p.exe = {}; s.p.exeP = {}; delete s.p.mf; s.done = {}; s.plan = genWeek(S.p, 1); s.plan[3] = D('base', 'Plan A Grundlage', 90, 56, 72, '90 U/min', 'x', 'y'); l.plans.A = {...b, id:'A', name:'A', snap:s}; localStorage.setItem(LIBK, JSON.stringify(l)); })()`);
  a.w.switchTo('A'); eq([a.$('S.pid'), a.$('S.wk'), a.$('S.prevPlan.pid'), a.$('S.prevPlan.plan[3].n')], ['A', 2, 'A', 'Plan A Grundlage']); const dA = a.$('JSON.stringify(S.prevPlan.done)');
  a.w.switchTo('B'); a.$('render(); exeHrSync(true); render()'); eq([pdE(a).partial, pdE(a).teilAus, pdE(a).plan], [true, undefined, JSON.parse(vor)[0][pdKey].plan], 'B unverändert'); eq(a.$('JSON.stringify(S.p.exeP)'), JSON.stringify(JSON.parse(vor)[1]), 'exeP'); eq(a.$('JSON.stringify(S.prevPlan.done)'), dA, 'kein Haken in der Vorwoche von A');
  a.$('delete S.prevPlan.pid; save(); render()'); eq(pdE(a).partial, true, 'ohne Kennung: unbekannt');
  /* eigene Vorwoche: weiter abgeglichen; die Kennung übersteht Speichern und Sicherung */
  const b = await pdApp(); b.setNow(at(2026, 11, 17)); b.$('render()'); b.$(`S.prevPlan.plan[3] = {...D('base', 'Grundlage Z2', 60, 56, 72, '90 U/min', 'x', 'y'), noCom:true}; save(); render()`); eq([pdE(b).partial, pdE(b).teilAus, b.$('S.prevPlan.done[3]')], [false, 1, true], 'eigene Vorwoche');
  const c = await boot({now:at(2026, 11, 17, 9), store:b.store()}); eq(c.$('S.prevPlan.pid === S.pid && !!S.pid'), true, 'nach dem Laden'); eq(c.$('(v => v.state.prevPlan.pid === v.state.pid)(secC({state:JSON.parse(JSON.stringify(S))}, true))'), true, 'Sicherung'); a.noErrors(); b.noErrors(); c.noErrors();
});

test('F73: Formkurve: Hin- und Rückweg zählen beide, auch gleich lang; Empfinden ohne Watt je Fahrt mit ihrer Dauer', async () => {
  const tag = a => a.$('vzDaily()[iso(0)]'), weg = (a, h, min, w, n) => { mfImp(a, mfRideR(mfT(h, 30, 12), [[min * 60, w, w == null ? null : 125]], n), n); a.$('analyze(); save(); render()'); };
  for (const [h, r] of [[60, 60], [60, 50], [30, 30]]) for (const aus of [0, 1]) { const a = await pdApp({ohne:1}); weg(a, 7, h, 150, 'Hin'); weg(a, 17, r, 150, 'Rück'); ok(pdE(a).parts, 'zwei Teile'); if (aus) a.$(PD_AUS(60)); eq(tag(a), a.$('S.man.reduce((s, m) => s + rideLoad(m), 0)'), `${h}+${r} aus:${aus}`); eq(a.$('S.man.length'), 2); a.noErrors(); }
  const a = await pdApp({ohne:1}); weg(a, 7, 60, null, 'Hin'); weg(a, 17, 60, null, 'Rück'); a.$(`exeFeel(1, 3, 'rpe', 6); render()`); eq(pdE(a).rpe, 6);
  eq(tag(a), a.$('2 * loadEst(S.man[0].sec, {rpe:6}).tss'), 'Empfinden: je Fahrt einmal'); a.noErrors();
});

test('F73: Intervall-Hinweg ohne Wattmesser: nicht „ohne die Intervalle“', async () => {
  const a = await pdApp({ohne:1}); a.$(`S.plan[3].t = 'sst'; S.plan[3].parts[0].iv = ${JSON.stringify(PD_IV)}; save()`); mfImp(a, mfRideR(mfT(7, 30, 12), [[3600, null, 140]], 'Hinweg'), 'Hinweg'); a.$('save(); render()');
  a.$(PD_AUS(75, 1)); eq([pdE(a).tg, pdE(a).score], ['i', null]); const t = pdKarte(a); ok(/60 Minuten gefahren\./.test(t) && !/ohne die Intervalle/.test(t), t); a.noErrors();
});

test('F73: gestern verpasst: nach der Fahrt kein Nachholen für heute, weder am Ruhetag noch bei offenem Rückweg', async () => {
  const yd = "coPack = (f => () => { const pk = f(); pk._i.yd = {miss:true, missHard:true, sameWeek:true, m:60, titel:'Sweet Spot 3×12'}; return pk; })(coPack); mvCheck = () => ({warns:[]}); S.p.avail = [1, 1, 1, 1, 1, 1, 1]", id = a => a.$('coRule(coPack()).id');
  const a = await pdApp({ohne:1}); a.$(`${pdWx(18)}; S.plan[3] = {...REST}; ${yd}`); eq(id(a), 'R10b', 'Lage erreicht'); 
  const b = await pdApp(); b.$('analyze()'); b.$(`${pdWx(18)}; ${yd}`); ok(pdE(b).partial && !/^R10/.test(id(b)), 'offener Rückweg: ' + id(b)); b.$('S.plan[3] = {...REST}; save(); render()'); eq(id(b), 'RT', 'Ruhetag nach der Fahrt'); a.noErrors(); b.noErrors();
});
