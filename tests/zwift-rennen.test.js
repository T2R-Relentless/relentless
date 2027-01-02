/* F91: Zwift-Rennen im Trainingsplan (src/js/43g-zwift-rennen.js). Soll: claude/plan-zwift-rennen-2027-01-01.md.
   Geprüft wird die Regel, nicht die Umsetzung: Die Erwartungen stehen hier als feste Werte (Wochen, Sätze, Belastung).
   Plan der meisten Tests: Radmarathon am So 13.06.2027, 8 Std., Start Mo 09.11.2026 (31 Wochen: Grundlage 1–12, Aufbau 13–24,
   Spitze 25–29, Tapering 30–31). Woche 18 ohne Rennen: Di VO2max 53, Mi Grundlage 120, Do Sweet Spot 97, So Long Ride 180 mit Finale. */
R.file = 'zwift-rennen';
const ZR_NOW = at(2026, 11, 9); /* Montag, Planstart */
const ZR_D = {goal:'event', eventName:'Radmarathon Nord', eventDate:'2027-06-13', dist:150, hm:2000, fmt:'mara', ftp:260, weight:75, hours:8, commuter:false, commute:[false, false, false, false, false, false, false], season:true};
const ZR_PEND = {...ZR_D, commuter:true, commute:[true, true, true, true, true, false, false], commuteMin:40};
const ZR_GESUND = {goal:'fitness', ffocus:'health', ftp:240, weight:75, hours:5};
const ZR_PROF = [['8 Std.', ZR_D], ['5 Std.', {...ZR_D, hours:5}], ['6 Std.', {...ZR_D, hours:6}], ['12 Std.', {...ZR_D, hours:12}], ['Pendler', ZR_PEND], ['ab 50', {...ZR_D, birthYear:1970}]];
/* Tag i (0 = Montag) der Planwoche w als Uhrzeit des Tests */
const zrTag = (w, i, h = 9) => new Date(2026, 10, 9 + (w - 1) * 7 + i, h, 30, 0).getTime();
const zrJ = (a, code) => JSON.parse(a.$(`JSON.stringify(${code})`));
/* Helfer in der App: Plan-Kopie mit Zwift-Rennen ({w, wd} oder {date}; Kennung z0, z1, …), Kurzform einer Woche, alle Wochen, TSS */
const ZR_LIB = `
window.zrP = (subs, mut) => { const p = JSON.parse(JSON.stringify(S.p)); p.subs = [...(p.subs || []), ...subs.map((s, k) => ({id:'z' + k, name:'Zwift-Rennen', prio:'C', kind:'zw', zf:s.zf || 'krit', min:s.min || 40, dist:0, hm:0, date:s.date || addD(p.start, (s.w - 1) * 7 + s.wd), ...(s.aus ? {aus:1} : {}), ...(s.ser ? {ser:s.ser} : {})}))].sort((x, y) => x.date.localeCompare(y.date)); if (mut) Object.assign(p, mut); return p; };
window.zrSig = P => P.map(x => !x.m ? '-' : (x.zw ? 'ZW' : x.parts ? 'com' : x.t) + x.m + (x.fin ? 'f' : '')).join(' ');
window.zrAlle = p => { const tot = phases(p).slice(-1)[0].to, o = []; for (let w = 1; w <= tot; w++) o.push(genWeek(p, w)); return o; };
window.zrT = P => P.reduce((q, x) => q + (x && x.m ? tss(x) : 0), 0);
window.zrWo = (subs, w, mut) => { const p = zrP(subs, mut), P = genWeek(p, w); return {sig:zrSig(P), zw:P.map(x => x.zw || null), tip:P.map(x => x.tip || ''), n:P.map(x => x.n), T:zrT(P), zeile:P.map(x => x.zw ? zwrErsTxt(x) : ''), grund:zwrAkt(p).filter(s => zwrWo(p, s.date) === w).map(s => zwrGrund(p, w, s, P[((absDay(p, s.date) % 7) + 7) % 7]))}; };`;
async function zrApp(d, o){ const a = await boot({now:(o && o.now) || ZR_NOW}); makePlan(a, d || ZR_D, o && o.subs); a.$(ZR_LIB); a.$('cheerShow = null'); return a; }
/* Laufender Plan: Rennen (und Urlaub) eintragen, dann die Uhr auf den Tag stellen und warten, bis die Woche w läuft */
async function zrGeh(a, subs, w, now, vac){
  a.$(`(() => { S.p.subs = zrP(${JSON.stringify(subs)}).subs; S.d.subs = JSON.parse(JSON.stringify(S.p.subs)); ${vac ? `S.p.vac = ${JSON.stringify(vac)}; S.d.vac = ${JSON.stringify(vac)};` : ''} S.p.testDone = [5, 13, 21, 27]; S.d.testDone = [5, 13, 21, 27]; save(); })()`);
  a.setNow(now); a.w.render(); a.page('week'); ok(await a.wenn(() => a.$('S.wk') === w && !!a.$('S.plan')), `Woche ${w} läuft (ist: ${a.$('S.wk')})`); a.$('cheerShow = null'); a.page('week');
}
const zrBox = (a, id) => { const e = a.w.document.getElementById(id); return e ? e.innerText.replace(/\s*\n+\s*/g, ' | ').trim() : ''; };
function zrBtn(a, sel, txt){ const b = [...a.w.document.querySelectorAll(sel + ' button')].find(q => q.textContent.trim() === txt); ok(b, `Knopf „${txt}“ in ${sel} fehlt`); return b; }
function zrTipp(a, sel, v, ev = 'input'){ const e = a.w.document.querySelector(sel); ok(e, 'Feld fehlt: ' + sel); e.value = v; e.dispatchEvent(new a.w.Event(ev, {bubbles:true})); }
const zrPlanSig = a => a.$('zrSig(S.plan)');
const zrDrei = a => zrJ(a, 'S.plan.map(x => [x.t, x.m, x.n])');
const ZR_FORM = '#fx-zwrs .exbox';

/* ---------- 1. Ohne Zwift-Rennen ändert sich nichts ---------- */
test('Plan ohne Zwift-Rennen bleibt unverändert: alle Wochen, neun Profile, leere Felder, ausgelassene und zu späte Rennen', async () => {
  const P = [...ZR_PROF, ['Fitness', {goal:'fitness', ftp:240, weight:75, hours:7}], ['FTP mit Kraft', SCEN[2].d], ['Saison mit Events', SCEN[1].d, SCEN[1].subs]];
  for (const [nm, d, subs] of P) {
    const a = await zrApp(d, {subs});
    const r = zrJ(a, `(() => { const p0 = JSON.parse(JSON.stringify(S.p)), A = JSON.stringify(zrAlle(p0)), res = genWeek(p0, 3), gl = q => JSON.stringify(zrAlle(q)) === A;
      return {n:zrAlle(p0).length, felder:['zwSer', 'zwOk', 'zwSerH'].filter(k => k in S.p), spur:/"zw[A-Za-z]*":/.test(A), leer:gl({...p0, zwSer:[], zwOk:{}}), aus:gl(zrP([{w:3, wd:1, aus:1}, {w:6, wd:3, aus:1}, {w:9, wd:5, aus:1}])),
        spaet:gl(zrP([{date:zwrEnde(p0)}, {date:addD(zwrEnde(p0), 7)}])), selbe:zwrApply(res, p0, 3, p0, false) === res}; })()`);
    ok(r.n >= 10, nm + ': Wochen ' + r.n); eq(r.felder, [], nm + ': ein Plan ohne Rennen trägt keine Zwift-Felder'); ok(!r.spur, nm + ': keine Zwift-Kennzeichen in den Einheiten');
    ok(r.leer, nm + ': leere Felder ändern keine Woche'); ok(r.aus, nm + ': ausgelassene Rennen ändern keine Woche'); ok(r.spaet, nm + ': Rennen am oder nach dem Planende zählen nicht'); ok(r.selbe, nm + ': zwrApply gibt die Woche unberührt zurück');
    a.noErrors(nm);
  }
});

test('Ein Rennen ändert nur seine Woche: alle anderen Wochen bleiben gleich (unter 50); ab 50 höchstens noch die Nachbarwoche', async () => {
  for (const [nm, d, nachbar] of [['8 Std.', ZR_D, false], ['ab 50', {...ZR_D, birthYear:1970}, true]]) {
    const a = await zrApp(d);
    const r = zrJ(a, `(() => { const A = zrAlle(zrP([])), out = []; for (const wd of [0, 1, 2, 3, 4, 5]) { const B = zrAlle(zrP([{w:18, wd}])); B.forEach((P, k) => { if (JSON.stringify(P) !== JSON.stringify(A[k])) out.push(wd + ':' + (k + 1)); }); } return out; })()`);
    const fremd = r.filter(x => !/:18$/.test(x) && !(nachbar && /:(17|19)$/.test(x))); eq(fremd, [], nm + ': geänderte Wochen außerhalb der Rennwoche');
    ok([0, 1, 2, 3, 4, 5].every(wd => r.includes(wd + ':18')), nm + ': die Rennwoche selbst ändert sich an jedem Wochentag'); a.noErrors(nm);
  }
});

/* ---------- 2. Ersatzregel ---------- */
test('Ersatz: harte Einheit am Renntag, sonst nach Rennform (Kriterium und Mannschaft VO2max, Berg Sweet Spot oder Schwelle), sonst die nächste', async () => {
  const a = await zrApp(), W = (subs, w) => zrJ(a, `zrWo(${JSON.stringify(subs)}, ${w || 18})`);
  eq(W([]).sig, '- vo253 base120 sst97 - - long180f', 'Woche 18 ohne Rennen');
  /* harte Einheit am Renntag: sie wird ersetzt, egal welche Rennform */
  for (const zf of ['krit', 'berg', 'mzf']) {
    let r = W([{w:18, wd:1, zf}]); eq(r.sig, '- ZW65 base120 sst97 - - long180f', zf + ' am Dienstag'); eq(r.zw[1].ers, {st:'vo2', d:1, hier:1}, zf + ': ersetzt die VO2max-Einheit am Renntag');
    r = W([{w:18, wd:3, zf}]); eq(r.sig, '- vo253 base120 ZW65 - - long180f', zf + ' am Donnerstag'); eq(r.zw[3].ers, {st:'sst', d:3, hier:1}, zf + ': ersetzt die Sweet-Spot-Einheit am Renntag');
  }
  /* stand die Einheit am Renntag, nennt die Zeile keinen Wochentag; sonst den Tag der ersetzten Einheit */
  eq(W([{w:18, wd:1}]).zeile[1], 'Ersetzt deine VO2max-Einheit.'); eq(W([{w:18, wd:3}]).zeile[3], 'Ersetzt deine Sweet-Spot-Einheit.'); eq(W([{w:18, wd:5}]).zeile[5], 'Ersetzt deine VO2max-Einheit am Dienstag.'); eq(W([{w:18, wd:5, zf:'berg'}]).zeile[5], 'Ersetzt deine Sweet-Spot-Einheit am Donnerstag.');
  /* Renntag ohne harte Einheit und ohne harte Einheit daneben (Samstag): die Rennform entscheidet */
  eq(W([{w:18, wd:5, zf:'krit'}]).zw[5].ers, {st:'vo2', d:1}, 'Kriterium ersetzt VO2max'); eq(W([{w:18, wd:5, zf:'mzf'}]).zw[5].ers, {st:'vo2', d:1}, 'Mannschaftszeitfahren ersetzt VO2max');
  eq(W([{w:18, wd:5, zf:'berg'}]).zw[5].ers, {st:'sst', d:3}, 'Bergrennen ersetzt Sweet Spot, wenn keine Schwelle in der Woche steht');
  eq(W([], 30).sig, '- vo242 base75 thr50 base75 - long75', 'Woche 30 ohne Rennen'); eq(W([{w:30, wd:5, zf:'berg'}], 30).zw[5].ers, {st:'thr', d:3}, 'Bergrennen ersetzt die Schwelle');
  eq(W([{w:30, wd:5, zf:'berg'}], 30).zeile[5], 'Ersetzt deine Schwellen-Einheit am Donnerstag.');
  /* passt keine Einheit zur Rennform, die nächste harte: Erholungswoche 16 hat nur VO2max */
  eq(W([], 16).sig, '- vo242 base120 base45 - - long120', 'Woche 16 ohne Rennen'); eq(W([{w:16, wd:5, zf:'berg'}], 16).zw[5].ers, {st:'vo2', d:1}, 'Bergrennen ohne Schwelle und Sweet Spot: nächste harte Einheit');
  /* unbekannte Rennform (alte oder fremde Daten) rechnet wie ein Kriterium */
  eq(W([{w:18, wd:5, zf:'xx'}]).zw[5].ers, {st:'vo2', d:1}); a.noErrors();
});

test('Ersatz: Renntag war Ruhetag, dann wird der Tag der ersetzten Einheit Ruhetag; war er Fahrtag, wird sie lockere Grundlage bis 75 Min.; Pendeltag bleibt Pendeltag', async () => {
  const a = await zrApp(), W = (subs, w) => zrJ(a, `zrWo(${JSON.stringify(subs)}, ${w || 18})`), frei = s => s.split(' ').filter(x => x === '-').length;
  let r = W([{w:18, wd:5}]); eq(r.sig, '- - base120 sst97 - ZW65 long180', 'Rennen am freien Samstag'); eq(r.tip[1], 'Ruhetag, weil am Samstag dein Zwift-Rennen ist.'); eq(frei(r.sig), frei(W([]).sig), 'gleich viele Ruhetage wie ohne Rennen');
  r = W([{w:18, wd:0}]); eq(r.sig, 'ZW65 - base120 sst97 - - long180f', 'Rennen am freien Montag'); eq(r.tip[1], 'Ruhetag, weil am Montag dein Zwift-Rennen ist.');
  r = W([{w:18, wd:4}]); eq(r.sig, '- vo253 base120 - ZW65 - long180f', 'Rennen am freien Freitag: die harte Einheit direkt davor weicht'); eq(r.zw[4].ers, {st:'sst', d:3}); eq(r.tip[3], 'Ruhetag, weil am Freitag dein Zwift-Rennen ist.');
  /* Renntag war Fahrtag (Mittwoch, Grundlage): ersetzte Einheit wird Grundlage Z2, höchstens 75 Min. und nicht länger als vorher */
  r = W([{w:18, wd:2}]); eq(r.sig.split(' ')[1], 'base53', 'VO2max 53 Min. wird Grundlage 53 Min.'); eq(r.n[1], 'Grundlage Z2'); ok(/Locker, weil am Mittwoch dein Zwift-Rennen ist\.$/.test(r.tip[1]), r.tip[1]);
  r = W([{w:18, wd:2, zf:'berg'}]); eq(r.sig.split(' ')[3], 'base75', 'Sweet Spot 97 Min. wird Grundlage 75 Min.');
  /* Pendler (Mo–Fr): VO2max liegt am Dienstag auf dem Arbeitsweg. Rennen am freien Samstag: Der Dienstag bleibt Pendeltag, nur locker */
  const b = await zrApp(ZR_PEND), o = zrJ(b, 'zrWo([], 18)'), p = zrJ(b, 'zrWo([{w:18, wd:5}], 18)');
  eq(o.sig, '- com93 com80 com137 com80 - long105f', 'Pendler, Woche 18 ohne Rennen'); eq(p.sig.split(' ').slice(0, 6).join(' '), '- com80 com80 com137 com80 ZW65', 'Dienstag bleibt Pendeltag'); eq(p.zw[5].ers, {st:'vo2', d:1});
  ok(/Locker, weil am Samstag dein Zwift-Rennen ist\.$/.test(p.tip[1]), p.tip[1]); ok(b.$('(() => { const x = genWeek(zrP([{w:18, wd:5}]), 18)[1]; return !!x.parts && x.m > 0 && !HARD.includes(x.t) && !x.iv; })()'), 'Pendeltag ohne Intervalle');
  a.noErrors(); b.noErrors();
});

/* ---------- 3. Abstand ---------- */
test('Abstand: zweite harte Einheit weicht auf einen passenden Tag aus; ohne Zieltag wird sie locker und die Renneinheit nennt „Rennen statt zwei harter Einheiten“', async () => {
  const a = await zrApp();
  let r = zrJ(a, 'zrWo([{w:18, wd:2}], 18)'); eq(r.sig, '- base53 ZW65 - sst97 - long180f', 'Rennen am Mittwoch: Sweet Spot wandert von Donnerstag auf Freitag'); ok(/Vom Donnerstag verlegt, weil am Mittwoch dein Zwift-Rennen ist\.$/.test(r.tip[4]), r.tip[4]); eq(r.zeile[2], 'Ersetzt deine VO2max-Einheit am Dienstag.');
  r = zrJ(a, "zrWo([{w:18, wd:2, zf:'berg'}], 18)"); eq(r.sig, '- - ZW65 base75 vo253 - long180f', 'Bergrennen am Mittwoch: VO2max wandert von Dienstag auf Freitag'); ok(/Vom Dienstag verlegt, weil am Mittwoch dein Zwift-Rennen ist\.$/.test(r.tip[4]), r.tip[4]);
  /* ab 50 (zwei lockere Tage): Rennen am Donnerstag, für die Sweet-Spot-Einheit am Freitag bleibt kein Tag */
  const b = await zrApp({...ZR_D, birthYear:1974}); eq(zrJ(b, 'zrWo([], 20)').sig, '- vo253 base120 - sst97 - long195f', 'ab 50, Woche 20 ohne Rennen');
  r = zrJ(b, 'zrWo([{w:20, wd:3}], 20)'); eq(r.sig, '- - base120 ZW65 base75 - long195f'); eq(r.zeile[3], 'Ersetzt deine VO2max-Einheit am Dienstag. Diese Woche: Rennen statt zwei harter Einheiten.'); ok(/Locker, weil am Donnerstag dein Zwift-Rennen ist\.$/.test(r.tip[4]), r.tip[4]);
  /* Rennen am Mittwoch: Mit zwei Tagen Abstand bliebe nur der Samstag, der Tag vor dem Long Ride. Dorthin wird nie getauscht */
  r = zrJ(b, 'zrWo([{w:20, wd:2}], 20)'); eq(r.sig, '- base53 ZW65 - base75 - long195f', 'ab 50: kein Tausch auf den Tag vor dem Long Ride'); eq(r.zeile[2], 'Ersetzt deine VO2max-Einheit am Dienstag. Diese Woche: Rennen statt zwei harter Einheiten.'); ok(/Locker, weil am Mittwoch dein Zwift-Rennen ist\.$/.test(r.tip[4]), r.tip[4]);
  /* Pendler: kein Tausch an Pendeltagen */
  const c = await zrApp(ZR_PEND); r = zrJ(c, 'zrWo([{w:18, wd:2}], 18)'); eq(r.sig, '- com80 ZW65 com80 com80 - long105f'); ok(/Diese Woche: Rennen statt zwei harter Einheiten\.$/.test(r.zeile[2]), r.zeile[2]);
  [a, b, c].forEach(x => x.noErrors());
});

test('Abstand: nie eine harte Einheit oder ein Fitness-Check neben einem Rennen, an jedem Wochentag, über die Wochengrenze, unter 50 ein Tag und ab 50 zwei Tage', async () => {
  for (const [nm, d, g] of [['49 Jahre', {...ZR_D, birthYear:1977}, 1], ['50 Jahre', {...ZR_D, birthYear:1976}, 2], ['Pendler', ZR_PEND, 1], ['12 Std.', {...ZR_D, hours:12}, 1]]) {
    const a = await zrApp(d); eq(a.$('zwrGap(S.p)'), g, nm + ': Abstand in Tagen');
    const r = zrJ(a, `(() => { const g = ${g}, out = [], zahl = {}; let n = 0;
      for (let wd = 0; wd < 7; wd++) { const p = zrP(Array.from({length:29}, (_, k) => ({w:k + 1, wd}))); p.zwOk = Object.fromEntries(p.subs.map(s => [s.date, 1])); p.zwSerH = 999;
        const F = zrAlle(p).flat(), schwer = x => !!x && x.m > 0 && (HARD.includes(x.t) || x.t === 'test');
        F.forEach((x, i) => { if (!x.zw) return; n++; zahl[wd] = (zahl[wd] || 0) + 1; for (let k = -g; k <= g; k++) if (k && schwer(F[i + k])) out.push(SD[wd] + ' W' + (Math.floor(i / 7) + 1) + ' ' + (k > 0 ? '+' : '') + k + ' ' + F[i + k].n); }); }
      return {n, zahl, out:out.slice(0, 8)}; })()`);
    eq(r.out, [], nm + ': harte Einheit im Abstand zum Rennen'); ok(r.n >= 150 && [0, 1, 2, 3, 4, 5, 6].every(wd => r.zahl[wd] >= 20), nm + ': genug Rennen geprüft: ' + JSON.stringify(r.zahl)); a.noErrors(nm);
  }
  /* über die Wochengrenze, ab 50: Rennen am Sonntag der Woche 19 („Rennen fahren“), VO2max am Dienstag der Woche 20 wird locker */
  const b = await zrApp({...ZR_D, birthYear:1974});
  const r = zrJ(b, `(() => { const p = zrP([{w:19, wd:6}]); p.zwOk = {[p.subs[0].date]:1}; const P = genWeek(p, 20); return {ohne:zrSig(genWeek(zrP([]), 20)), mit:zrSig(P), tip:P[1].tip}; })()`);
  eq(r.ohne, '- vo253 base120 - sst97 - long195f'); eq(r.mit, '- base53 base120 - sst97 - long195f'); ok(/Locker, weil am Sonntag dein Zwift-Rennen ist\.$/.test(r.tip), r.tip); b.noErrors();
});

/* ---------- 4. Was ein Rennen nie anrührt ---------- */
test('Long Ride, Rekom und Eventtage bleiben: nur harte Einheiten werden ersetzt, in jeder Woche jedes Profils', async () => {
  /* Pendler (alle Trainingstage sind Arbeitswege): Der Fitness-Check liegt dort auf dem Long-Ride-Tag. In einer Rennwoche kehrt der Long Ride zurück und
     der Check wird nachgeholt. Verglichen wird der Long Ride deshalb nur in Wochen, die ohne Rennen einen haben. Dass der Fitness-Check bleibt, prüfen
     die Tests „mehr“, „Zweites Rennen“, „Pendler: …“ und „Fitness-Check entfällt nie still“ weiter unten, die Krafteinheiten der Test „Kraft bleibt“. */
  for (const [nm, d] of ZR_PROF) {
    const a = await zrApp(d);
    const r = zrJ(a, `(() => { const p0 = zrP([]), A = zrAlle(p0), out = []; let n = 0;
      for (const wd of [0, 1, 2, 3, 4, 5]) for (const zf of ['krit', 'berg']) { const p = zrP(Array.from({length:29}, (_, k) => ({w:k + 1, wd, zf}))); p.zwSerH = 999; const B = zrAlle(p), f = (k, t) => (k + 1) + ' ' + SD[wd] + ' ' + zf + ': ' + t;
                B.forEach((P, k) => { const O = A[k], z = P.find(x => x.zw); if (!z) return; n++;
          if (z.zw.ers && !HARD.includes(z.zw.ers.st)) out.push(f(k, 'ersetzt ' + z.zw.ers.st));
          const L = W => W.filter(x => x.t === 'long' && x.m > 0).map(x => x.n.replace(/ mit hartem Finale$/, '') + x.m).join('/'); if (L(O) && L(P) !== L(O) && !/^Long Ride mit hartem Finale/.test((O.find(x => x.t === 'long') || {}).n || '')) out.push(f(k, 'Long Ride ' + L(O) + ' > ' + L(P)));
          const lm = W => W.filter(x => x.t === 'long').reduce((q, x) => q + x.m, 0); if (lm(O) > 0 && lm(P) !== lm(O)) out.push(f(k, 'Long-Ride-Minuten ' + lm(O) + ' > ' + lm(P)));
          const rk = W => W.filter(x => x.t === 'rec').map(x => x.n + x.m).sort().join('/'); if (rk(P) !== rk(O)) out.push(f(k, 'Rekom ' + rk(O) + ' > ' + rk(P)));
          const ev = W => W.filter(x => /^Eventtag|^Aktivierung|^Deine Zieltour/.test(x.n || '')).map(x => x.n + x.m).join('/'); if (ev(P) !== ev(O)) out.push(f(k, 'Event ' + ev(O) + ' > ' + ev(P)));; }); }
      return {n, out:out.slice(0, 8)}; })()`);
    eq(r.out, [], nm); ok(r.n >= 250, nm + ': Rennwochen geprüft ' + r.n); a.noErrors(nm);
  }
});

/* Offener Befund (Stand Korrekturrunde 2, an den Entwickler gemeldet): Bei einem Rennen am Samstag (Vortag des Long Ride) findet strOf
   (03-mobilitaet-kraft.js) in Aufbauwochen nur noch einen Platz für zwei Krafteinheiten. Soll laut Strategie: Kraft wird nie ersetzt. */
test('Kraft bleibt: In jeder Rennwoche stehen so viele Krafteinheiten im Plan wie ohne Rennen (eine und zwei Einheiten je Woche, unter und ab 50)', async () => {
  const out = [];
  for (const [nm, d] of [['eine Krafteinheit', {...ZR_D, strN:1}], ['zwei Krafteinheiten', {...ZR_D, strN:2}], ['zwei Krafteinheiten, ab 50', {...ZR_D, strN:2, birthYear:1970}]]) {
    const a = await zrApp(d);
    const r = zrJ(a, `(() => { const p0 = zrP([]), A = zrAlle(p0), out = [], K = (k, W) => Object.keys(strOf(p0, k + 1, W) || {}).map(Number); let n = 0, mit = 0;
      for (const wd of [0, 1, 2, 3, 4, 5]) for (const zf of ['krit', 'berg']) { const p = zrP(Array.from({length:29}, (_, k) => ({w:k + 1, wd, zf}))); p.zwSerH = 999; const B = zrAlle(p), L = [];
        B.forEach((P, k) => { if (!P.some(x => x.zw)) return; n++; const a = K(k, A[k]), b = K(k, P); mit += a.length ? 1 : 0; if (b.length < a.length) L.push('Woche ' + (k + 1) + ' ' + zrSig(A[k]) + ' (Kraft ' + a.map(j => SD[j]) + ') => ' + zrSig(P) + ' (Kraft ' + b.map(j => SD[j]) + ')'); });
        if (L.length) out.push(${JSON.stringify(nm)} + ', Rennen ' + ZWR_WT[wd] + ' (' + zf + '): in ' + L.length + ' Wochen eine Krafteinheit weniger, z. B. ' + L[0]); }
      return {out, n, mit}; })()`);
    ok(r.n >= 250 && r.mit >= 200, nm + ': Rennwochen mit Kraft geprüft ' + r.mit + ' von ' + r.n); out.push(...r.out); a.noErrors(nm);
  }
  if (out.length) throw new Fail('Krafteinheit fällt in der Rennwoche weg (' + out.length + ' Fälle):\n' + out.join('\n'));
});

test('Long Ride am Tag nach dem Rennen: gleiche Dauer, heißt nur noch „Long Ride“, ohne hartes Finale und höchstens 75 % FTP', async () => {
  const a = await zrApp();
  const r = zrJ(a, `(() => { const o = genWeek(zrP([]), 18)[6], x = genWeek(zrP([{w:18, wd:5}]), 18)[6], fern = genWeek(zrP([{w:18, wd:3}]), 18)[6]; return {o:[o.n, o.m, !!o.fin, o.hi], x:[x.n, x.m, !!x.fin, x.hi], st:x.st, tip:x.tip, fern:[fern.n, fern.m, !!fern.fin], T:[tss(o), tss(x)]}; })()`);
  eq(r.o.slice(0, 3), ['Long Ride mit hartem Finale', 180, true], 'ohne Rennen'); eq(r.x.slice(0, 3), ['Long Ride', 180, false], 'nach dem Rennen'); ok(r.x[3] <= 75, 'höchstens 75 % FTP: ' + r.x[3]);
  eq(r.st, 'Konstant locker in Zone 2, das harte Finale entfällt heute.'); eq(r.tip, 'Nach dem Rennen gestern ohne hartes Finale fahren.'); ok(r.T[1] < r.T[0], 'weniger Belastung als mit Finale');
  eq(r.fern, ['Long Ride mit hartem Finale', 180, true], 'Rennen am Donnerstag: Finale bleibt'); a.noErrors();
});

/* ---------- 5. Belastung ---------- */
test('Belastung: TSS 45, 83, 106, 150 für 15, 40, 60, 90 Min. Rennen; Aufbau 15 Min. einfahren, Rennen, 10 Min. ausfahren; Dauer 15 bis 90 Min.', async () => {
  const a = await zrApp();
  eq(zrJ(a, "[15, 40, 60, 90].map(m => tss(zwrSession({id:'q', min:m, zf:'krit'})))"), [45, 83, 106, 150], 'TSS');
  eq(zrJ(a, "[15, 20, 30, 40, 60, 90].map(m => zwrSession({min:m, zf:'krit'}).m)"), [40, 45, 55, 65, 85, 115], 'Dauer der Einheit = Rennen + 25 Min.');
  eq(zrJ(a, '[20, 30, 40, 60, 90].map(m => Math.round(zwrIf(m) * 100))'), [100, 100, 97, 93, 93], 'Rennteil: IF 1,00 bis 30 Min., 0,97 bei 40, 0,93 ab 60');
  const x = zrJ(a, "zwrSession({id:'q', min:40, zf:'berg'})"); eq([x.t, x.n, x.st, x.tip, x.subPrio], ['race', 'Zwift-Rennen', '15 Min. einfahren, 40 Min. Rennen, 10 Min. ausfahren.', 'Ventilator an, Flasche bereit.', 'C']);
  eq(zrJ(a, "wkBlocks(zwrSession({min:40, zf:'krit'})).map(b => [b.k, Math.round(b.d / 60)])"), [['wu', 15], ['race', 40], ['cd', 10]], 'Grafik');
  eq(zrJ(a, '[5, 14, 15, 90, 91, 400, "abc"].map(zwrMin)'), [15, 15, 15, 90, 90, 90, 40], 'Grenzen');
  /* Eingabe: 14 und 91 werden abgelehnt, 15 und 90 angenommen */
  const f = m => a.$(`(zwrBau(S.p, {zrep:'once', zf:'krit', date:'2027-03-10', zmin:${JSON.stringify(m)}}, iso(1)).err || 'ok')`);
  eq([f('14'), f('91'), f(''), f('abc')], Array(4).fill('Bitte die Dauer des Rennens eingeben (15 bis 90 Min.).')); eq([f('15'), f('90'), f(40)], ['ok', 'ok', 'ok']); a.noErrors();
});

test('Wochen-TSS mit Rennen höchstens +10 % gegenüber der Woche ohne Rennen, sonst steht ein Abraten-Grund da (5, 6, 8, 12 Std., Pendler, ab 50; 15 bis 90 Min.)', async () => {
  for (const [nm, d] of ZR_PROF) {
    const a = await zrApp(d);
    const r = zrJ(a, `(() => { const A = zrAlle(zrP([])).map(zrT), out = [], gr = {}; let n = 0, ueber = 0;
      for (const wd of [0, 1, 2, 3, 4, 5]) for (const min of [15, 30, 40, 60, 90]) for (const zf of ['krit', 'berg']) { const p = zrP(Array.from({length:29}, (_, k) => ({w:k + 1, wd, min, zf}))); p.zwSerH = 999;
        zrAlle(p).forEach((P, k) => { const i = P.findIndex(x => x.zw); if (i < 0 || !(A[k] > 0)) return; n++; const T = zrT(P); if (T <= A[k] * 1.1) return; ueber++;
          const g = zwrGrund(p, k + 1, zwrSubAt(p, k + 1, i), P[i]); gr[g || '-'] = (gr[g || '-'] || 0) + 1; if (!g) out.push('W' + (k + 1) + ' ' + SD[wd] + ' ' + min + ' Min. ' + zf + ': ' + A[k] + ' > ' + T + ' (+' + Math.round((T / A[k] - 1) * 100) + ' %)'); }); }
      return {n, ueber, gr, out:out.slice(0, 8)}; })()`);
    eq(r.out, [], nm + ': Wochen über +10 % ohne Abraten-Grund (von ' + r.n + ')'); ok(r.n >= 1500, nm + ': Rennwochen geprüft ' + r.n); a.noErrors(nm);
  }
  /* Gegenprobe: Der Grund „Belastung“ kommt wirklich vor (Pendler, Rennen zusätzlich zum Arbeitsweg) und kürzt sonst zuerst Grundlage */
  const b = await zrApp(ZR_PEND), p = zrJ(b, 'zrWo([{w:2, wd:2}], 2)'), o = zrJ(b, 'zrWo([], 2)'); ok(p.T > o.T * 1.1, `Pendler Woche 2: ${o.T} > ${p.T}`); eq(p.grund, ['last']);
  const c = await zrApp(), q = zrJ(c, 'zrWo([{w:30, wd:1, min:30}], 30)'), q0 = zrJ(c, 'zrWo([], 30)'); eq(q.sig, '- ZW55 base60 thr50 base75 - long75', 'Grundlage am Tag nach dem Rennen 15 Min. kürzer'); ok(q.T <= q0.T * 1.1, `${q0.T} > ${q.T}`); ok(/Gekürzt, weil das Zwift-Rennen die Woche härter macht\.$/.test(q.tip[2]), q.tip[2]); eq(q.grund, ['']);
  b.noErrors(); c.noErrors();
});

/* ---------- 6. Abraten ---------- */
const ZR_RAT = {krank:'Erst wieder locker belastbar werden. Mit Fieber oder Infekt nie fahren.', frisch:'Jetzt zählt Frische. Ein Rennen bis zur Erschöpfung kostet Form fürs Hauptevent.', taper:'Im Tapering höchstens 30 Min. Rennen.',
  rec:'Diese Woche macht dich durch Erholung schneller. Ein Rennen bremst das.', reent:'Du steigst gerade wieder ein. Erst ein paar Wochen locker fahren.', ohne:'Diese Woche ist keine harte Einheit geplant. Das Rennen kommt obendrauf.',
  long:'Am Renntag steht dein Long Ride. Er ist eine deiner wichtigsten Einheiten.', zwei:'Zweites Rennen diese Woche. Eines reicht.', last:'Mit diesem Rennen wird die Woche deutlich härter als geplant.', serie:'8 Rennwochen in Folge. Eine rennfreie Woche hält dich frisch.',
  mehr:'Mit dem Rennen hat die Woche einen harten Tag mehr als geplant.', mehrT:'Diese Woche steht dein Fitness-Check. Mit dem Rennen sind es zwei harte Tage statt einem.', ruhe:'Mit dem Rennen hast du diese Woche einen Ruhetag weniger.',
  vor:'Am Tag davor fährst du schon hart. Das Rennen kommt ohne Pause.', vorH:'Gestern war schon hart. Das Rennen kommt ohne Pause.', kt:'Der Fitness-Check entfällt dann.', blk:'Am Renntag steht dein Wochenend-Block. Er ist eine deiner wichtigsten Einheiten.', long2:'Am Renntag steht dein Long Ride. Mit dem Rennen entfällt er.'};
/* Kästen der Liste unten: nur die Gründe mit eigener Lage */
const ZR_KASTEN = ['frisch', 'taper', 'rec', 'reent', 'ohne', 'long', 'zwei', 'last', 'serie'];
const ZR_URLAUB = [{id:'v1', from:'2027-03-01', to:'2027-03-14'}]; /* Wochen 17 und 18 */
/* Lage je Grund: Rennen (r: welches der Liste gemeint ist), Woche, Plan */
const ZR_LAGE = {
  frisch:{subs:[{w:31, wd:1}], w:31}, taper:{subs:[{w:30, wd:1}], w:30}, rec:{subs:[{w:16, wd:1}], w:16}, reent:{subs:[{w:19, wd:1}], w:19, vac:ZR_URLAUB},
  ohne:{d:ZR_GESUND, subs:[{w:2, wd:2}], w:2}, long:{subs:[{w:18, wd:6}], w:18}, zwei:{subs:[{w:18, wd:1}, {w:18, wd:3}], w:18, r:1}, last:{d:ZR_PEND, subs:[{w:2, wd:2}], w:2},
  serie:{subs:Array.from({length:9}, (_, k) => ({w:k + 1, wd:1})), w:9, r:8}};

test('Abraten: Reihenfolge krank, frisch, Tapering, Erholung, Wiedereinstieg, ohne harte Einheit, harter Vortag, harter Tag mehr, Ruhetag weniger, Long Ride, zweites Rennen, Belastung, Serie; Grenzen 6 Tage, 30 Min., 8 Wochen', async () => {
  const a = await zrApp(), G = (subs, w, mut, r) => zrJ(a, `zrWo(${JSON.stringify(subs)}, ${w}, ${JSON.stringify(mut || null)})`).grund[r || 0];
  eq(G([{w:18, wd:1}], 18), '', 'Aufbauwoche: kein Grund'); eq(G([{w:26, wd:1}], 26), '', 'Spitze: kein Grund'); eq(G([{w:2, wd:1}], 2), '', 'Grundlage: erlaubt');
  /* G liefert die Gründe der Rennen dieser Woche: Bei der Serie steht in Woche 9 nur ein Rennen (Platz 0), bei „zwei“ ist das zweite gemeint */
  for (const k of ['frisch', 'taper', 'rec', 'reent', 'long', 'zwei', 'serie']) { const L = ZR_LAGE[k]; eq(G(L.subs, L.w, L.vac ? {vac:L.vac} : null, k === 'serie' ? 0 : L.r), k, 'Grund ' + k); }
  /* letzte 6 Tage vor dem A-Event (So 13.06.): Mo 07.06. bis Sa 12.06., der 06.06. ist nur Tapering */
  const T = (ds, min) => a.$(`zwrGrundTag(S.p, zwrWo(S.p, '${ds}'), '${ds}', ${min})`);
  eq([T('2027-06-06', 40), T('2027-06-07', 40), T('2027-06-12', 40), T('2027-06-07', 20)], ['taper', 'frisch', 'frisch', 'frisch'], '6-Tage-Grenze');
  eq([T('2027-06-01', 31), T('2027-06-01', 30), T('2027-06-01', 15)], ['taper', '', ''], 'Tapering: bis 30 Min. ohne Abraten');
  /* auch vor einem A-Event der Saison, nicht vor B und C */
  const ev = prio => a.$(`(() => { const p = zrP([{date:'2027-04-14'}]); p.subs.push({id:'e1', name:'Klassiker', date:'2027-04-18', prio:'${prio}', dist:120, hm:1000}); return zwrGrundTag(p, zwrWo(p, '2027-04-14'), '2027-04-14', 40); })()`);
  eq([ev('A'), ev('C')], ['frisch', ''], 'A-Event der Saison');
  /* Vorrang: der frühere Grund gewinnt */
  eq(G([{w:31, wd:1}], 31), 'frisch', 'frisch vor Tapering'); eq(G([{w:30, wd:1}], 30, {recW:[30]}), 'taper', 'Tapering vor Erholung'); eq(G([{w:19, wd:1}], 19, {vac:ZR_URLAUB, recW:[19]}), 'rec', 'Erholung vor Wiedereinstieg');
  eq(G([{w:18, wd:1}, {w:18, wd:6}], 18, null, 1), 'long', 'Long Ride vor zweitem Rennen'); eq(G([{w:16, wd:1}, {w:16, wd:3}], 16, null, 1), 'rec', 'Erholung vor zweitem Rennen');
  const X = (subs, w, x, mut) => a.$(`(() => { const p = zrP(${JSON.stringify(subs)}, ${JSON.stringify(mut || null)}), s = zwrAkt(p).filter(q => zwrWo(p, q.date) === ${w}).slice(-1)[0]; return zwrGrund(p, ${w}, s, ${JSON.stringify(x)}); })()`);
  const S9 = ZR_LAGE.serie.subs, zwei = [{w:18, wd:1}, {w:18, wd:3}];
  eq(X(zwei, 18, {zw:{ohne:1, vor:1, mehr:1, ruhe:1, lr:1, last:1}}), 'ohne', 'ohne harte Einheit vor allem danach'); eq(X(zwei, 18, {zw:{vor:1, mehr:1, ruhe:1, lr:1, last:1}}), 'vor', 'harter Vortag vor „mehr“'); eq(X(zwei, 18, {zw:{mehr:1, ruhe:1, lr:1, last:1}}), 'mehr', 'harter Tag mehr vor „Ruhetag weniger“');
  eq(X(zwei, 18, {zw:{ruhe:1, lr:1, last:1}}), 'ruhe', 'Ruhetag weniger vor Long Ride'); eq(X(zwei, 18, {t:'long', m:180, n:'Long Ride'}), 'long', 'Long Ride vor zweitem Rennen'); eq(X(zwei, 18, {zw:{lr:1, last:1}}), 'long2', '„Rennen fahren“ am Long-Ride-Tag vor zweitem Rennen'); eq(X(zwei, 18, {zw:{last:1}}), 'zwei', 'zweites Rennen vor Belastung');
  /* die Gründe des Tages (krank ausgenommen, eigener Test) gehen allen Kennzeichen der Einheit vor */
  const alle = {zw:{ohne:1, vor:1, mehr:1, ruhe:1, lr:1, last:1}}; eq([X([{w:31, wd:1}], 31, alle), X([{w:30, wd:1}], 30, alle), X([{w:16, wd:1}], 16, alle), X([{w:19, wd:1}], 19, alle, {vac:ZR_URLAUB})], ['frisch', 'taper', 'rec', 'reent'], 'frisch, Tapering, Erholung, Wiedereinstieg zuerst');
  eq(X(S9, 9, {zw:{last:1}}), 'last', 'Belastung vor Serie'); eq(X(S9, 9, {zw:{}}), 'serie');
  /* Serie: erst nach 8 Rennwochen in Folge; nach „Trotzdem fahren“ (zwSerH) zählt die Reihe neu */
  eq(G(S9.slice(1), 9), '', '7 Rennwochen davor: kein Hinweis'); eq(G(S9, 9, {zwSerH:9}), '', 'Hinweis dieser Woche schon beantwortet'); eq(G(S9, 9, {zwSerH:4}), '', 'nach „Trotzdem fahren“ in Woche 4 zählt die Reihe neu (4 Wochen)');
  eq(G([...S9.slice(0, 4), ...S9.slice(5)], 9), '', 'eine rennfreie Woche unterbricht die Reihe');
  /* Wiedereinstieg: die ersten drei Wochen eines Neustart-Plans, danach nicht mehr */
  const b = await zrApp({goal:'fitness', ffocus:'restart', ftp:240, weight:75, hours:5}); eq([2, 3, 5].map(w => zrJ(b, `zrWo([{w:${w}, wd:2}], ${w})`).grund[0]), ['reent', 'reent', 'ohne'], 'Neustart-Plan');
  const c = await zrApp(ZR_GESUND), g = zrJ(c, 'zrWo([{w:2, wd:2}], 2)'); eq(g.grund, ['ohne']); eq(g.zeile[2], '', 'ohne harte Einheit steht keine „Ersetzt“-Zeile da'); eq(g.zw[2].ers, undefined);
  const e = await zrApp(ZR_PEND); eq(zrJ(e, 'zrWo([{w:2, wd:0}, {w:2, wd:2}], 2)').grund, ['last', 'mehr'], 'Pendler, zwei Rennen: das zweite bringt einen harten Tag mehr, das geht dem zweiten Rennen vor');
  [a, b, c, e].forEach(x => x.noErrors());
});

for (const k of ZR_KASTEN) test(`Abraten „${k}“: Kasten auf Woche und Heute mit Wortlaut und beiden Knöpfen; „${k === 'long' ? 'Rennen fahren' : 'Trotzdem fahren'}“ gilt und bleibt nach Neustart gemerkt`, async () => {
  const L = ZR_LAGE[k], s = L.subs[L.r || 0], id = 'z' + (L.r || 0), now = zrTag(s.w, s.wd), a = await zrApp(L.d); await zrGeh(a, L.subs, L.w, now, L.vac);
  const tag = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'][s.wd], lr = k === 'long', soll = `Zwift-Rennen am ${tag} | ${ZR_RAT[k]} | ${lr ? 'Long Ride behalten | Rennen fahren' : 'Rennen auslassen | Trotzdem fahren'}`;
  eq(zrBox(a, 'fx-zwr'), soll, 'Woche'); a.page(null); eq(zrBox(a, 'fx-zwrh'), soll, 'Heute'); a.page('week');
  if (lr) { eq(zrPlanSig(a), '- vo253 base120 sst97 - - long180f', 'Long Ride bleibt im Plan, bis entschieden ist'); ok(!a.$('S.plan.some(x => x.zw)'), 'Rennen noch nicht eingeplant'); }
  else ok(a.$(`!!S.plan[${s.wd}].zw`), 'Rennen steht im Plan: keine Sperre');
  const p0 = a.$('JSON.stringify(S.plan.slice(0, todayIdx()))');
  zrBtn(a, '#fx-zwr', lr ? 'Rennen fahren' : 'Trotzdem fahren').click();
  eq(zrBox(a, 'fx-zwr'), '', 'Kasten weg'); ok(a.$(`!!S.plan[${s.wd}].zw && S.plan[${s.wd}].sub === '${id}'`), 'Rennen steht im Plan'); eq(a.$('JSON.stringify(S.plan.slice(0, todayIdx()))'), p0, 'vergangene Tage unberührt');
  const ds = a.$(`S.p.subs.find(x => x.id === '${id}').date`); eq(zrJ(a, `[S.p.zwOk['${ds}'], S.d.zwOk['${ds}']]`), [1, 1], 'Wahl im Plan und im Entwurf gemerkt');
  /* Entscheidung erst am Renntag (Sonntag): Die Tage davor stehen fest, also wird keine harte Einheit mehr ersetzt (Entscheidung am Montag: eigener Test) */
  if (lr) { eq(zrPlanSig(a), '- vo253 base120 sst97 - - ZW65', 'Rennen statt Long Ride, die Woche davor bleibt'); eq(a.$('zwrErsTxt(S.plan[6])'), 'Der Long Ride entfällt diese Woche.'); ok(a.det(6).innerText.includes('Der Long Ride entfällt diese Woche.') && !a.det(6).innerText.includes('Ersetzt'), 'Zeile in der Tageskarte'); eq(zrJ(a, '[S.log[0].title, S.log[0].text]'), ['Sonntag: Zwift-Rennen', 'Das Rennen steht im Plan. Der Long Ride entfällt diese Woche.'], 'Protokoll'); }
  if (k === 'serie') eq(a.$('S.p.zwSerH'), 9, 'Reihe zählt ab dieser Woche neu');
  a.page(null); eq(zrBox(a, 'fx-zwrh'), '', 'Heute: Kasten weg'); a.noErrors();
  const b = await boot({now, store:a.store()}); b.$('cheerShow = null'); b.page('week'); eq(zrBox(b, 'fx-zwr'), '', 'nach Neustart kein Kasten'); ok(b.$(`!!S.plan[${s.wd}].zw`), 'Rennen bleibt im Plan'); b.page(null); eq(zrBox(b, 'fx-zwrh'), '', 'nach Neustart: Heute ohne Kasten'); b.noErrors();
});

for (const k of ['rec', 'taper', 'ohne', 'long', 'zwei', 'last']) test(`Abraten „${k}“: „${k === 'long' ? 'Long Ride behalten' : 'Rennen auslassen'}“ ergibt die Woche wie ohne dieses Rennen`, async () => {
  const L = ZR_LAGE[k], s = L.subs[L.r || 0], id = 'z' + (L.r || 0), a = await zrApp(L.d); await zrGeh(a, L.subs, L.w, zrTag(L.w, 0), L.vac);
  const ohne = zrJ(a, `genWeek({...S.p, subs:S.p.subs.filter(x => x.id !== '${id}')}, S.wk).map(x => [x.t, x.m, x.n])`), vor = zrDrei(a);
  if (k === 'long') eq(vor, ohne, 'am Long-Ride-Tag ist das Rennen gar nicht erst eingeplant'); else ok(JSON.stringify(vor) !== JSON.stringify(ohne), 'mit Rennen sieht die Woche anders aus');
  ok(zrBox(a, 'fx-zwr').includes(ZR_RAT[k]), 'Kasten: ' + zrBox(a, 'fx-zwr')); a.page(null); eq(zrBox(a, 'fx-zwrh'), '', 'Heute zeigt den Kasten nur am Renntag'); a.page('week');
  zrBtn(a, '#fx-zwr', k === 'long' ? 'Long Ride behalten' : 'Rennen auslassen').click();
  eq(zrDrei(a), ohne, 'Woche wie ohne Rennen'); eq(zrJ(a, 'genWeek(S.p, S.wk).map(x => [x.t, x.m, x.n])'), ohne, 'auch neu erzeugt'); eq(zrJ(a, `[S.p.subs.find(x => x.id === '${id}').aus, S.d.subs.find(x => x.id === '${id}').aus]`), [1, 1], 'im Plan und im Entwurf gemerkt');
  ok(!zrBox(a, 'fx-zwr').includes(ZR_RAT[k]), 'Kasten weg'); ok(!a.$(`S.plan.some(x => x.sub === '${id}' || x.zwE === '${id}' || x.zwM === '${id}')`), 'keine Spur des Rennens in der Woche');
  ok(a.$("S.log.some(l => l.title === 'Zwift-Rennen ausgelassen')"), 'Hinweis im Protokoll'); a.noErrors();
  const b = await boot({now:zrTag(L.w, 0), store:a.store()}); b.$('cheerShow = null'); b.page('week'); ok(!zrBox(b, 'fx-zwr').includes(ZR_RAT[k]), 'nach Neustart kein Kasten'); eq(zrJ(b, 'S.plan.map(x => [x.t, x.m, x.n])'), ohne, 'nach Neustart'); b.noErrors();
});

test('Krank am Vortag: Rennen wird locker, der Kasten bleibt und nennt den Grund, „Trotzdem fahren“ holt das Rennen zurück; „Rennen auslassen“ lässt es locker', async () => {
  const a = await zrApp(); await zrGeh(a, [{w:18, wd:2}], 18, zrTag(18, 1)); eq(zrPlanSig(a), '- base53 ZW65 - sst97 - long180f', 'vor der Krankmeldung'); eq(zrBox(a, 'fx-zwr'), '', 'gesund: kein Kasten');
  a.w.feelDay(1, 'sick'); a.page('week'); const x = zrJ(a, 'S.plan[2]'); ok(!x.zw && !['race', 'sst', 'thr', 'vo2'].includes(x.t) && x.m <= 45, 'Renntag ist locker: ' + x.n + ' ' + x.m);
  const soll = `Zwift-Rennen am Mittwoch | ${ZR_RAT.krank} | Rennen auslassen | Trotzdem fahren`; eq(zrBox(a, 'fx-zwr'), soll, 'Woche am Tag der Krankmeldung'); a.page(null); eq(zrBox(a, 'fx-zwrh'), '', 'Heute: erst am Renntag');
  a.setNow(zrTag(18, 2)); a.w.render(); a.page('week'); eq(zrBox(a, 'fx-zwr'), soll, 'Woche am Renntag'); a.page(null); eq(zrBox(a, 'fx-zwrh'), soll, 'Heute am Renntag'); a.page('week');
  zrBtn(a, '#fx-zwr', 'Trotzdem fahren').click(); eq(a.$('zrSig(S.plan.slice(2))'), 'ZW65 - sst97 - long180f', 'Rennen steht wieder im Plan'); eq(zrBox(a, 'fx-zwr'), ''); eq(a.$("S.p.zwOk['2027-03-10']"), 1); a.noErrors();
  /* Rennen am Donnerstag, krank am Dienstag (zwei Schontage): auslassen */
  const b = await zrApp(); await zrGeh(b, [{w:18, wd:3}], 18, zrTag(18, 1)); eq(zrPlanSig(b), '- vo253 base120 ZW65 - - long180f'); b.w.feelDay(1, 'sick'); b.page('week');
  ok(zrBox(b, 'fx-zwr').includes(ZR_RAT.krank) && /^Zwift-Rennen am Donnerstag/.test(zrBox(b, 'fx-zwr')), zrBox(b, 'fx-zwr')); ok(!b.$('S.plan.some(x => x.zw)'), 'kein Rennen mehr in der Woche'); const v = b.$('JSON.stringify(S.plan.map(x => [x.t, x.m]))');
  zrBtn(b, '#fx-zwr', 'Rennen auslassen').click(); eq(zrBox(b, 'fx-zwr'), ''); eq(b.$('JSON.stringify(S.plan.map(x => [x.t, x.m]))'), v, 'Schontage bleiben, wie sie sind'); eq(b.$('S.p.subs[0].aus'), 1); b.noErrors();
});

test('Urlaub und Reise: Ein Rennen an diesen Tagen wird nicht eingeplant, die Woche bleibt wie ohne Rennen, kein Kasten', async () => {
  const a = await zrApp(), vac = [{id:'v1', from:'2027-03-09', to:'2027-03-10'}];
  const r = zrJ(a, `(() => { const o = genWeek(zrP([], {vac:${JSON.stringify(vac)}}), 18), p = zrP([{w:18, wd:1}], {vac:${JSON.stringify(vac)}}), m = genWeek(p, 18); return {gl:JSON.stringify(o) === JSON.stringify(m), sig:zrSig(m), inW:subsInWeek(p, 18).length, fern:[zwrFern(p, '2027-03-09'), zwrFern(p, '2027-03-11')]}; })()`);
  ok(r.gl, 'Urlaub: Woche wie ohne Rennen: ' + r.sig); eq(r.inW, 0, 'Rennen zählt nicht zur Woche'); eq(r.fern, [true, false]);
  /* Urlaub endet am Vortag: Rennen wird eingeplant */
  ok(a.$(`genWeek(zrP([{w:18, wd:3}], {vac:${JSON.stringify(vac)}}), 18)[3].zw != null`), 'nach dem Urlaub wieder eingeplant');
  a.$("S.rz = {mode:'on', trips:[{id:'x1', pid:S.pid, from:'2027-03-08', to:'2027-03-10', tzDest:'America/New_York', dest:'New York', travelHours:9, facilities:['none'], freeMinPerDay:30, status:'applied'}]}");
  const q = zrJ(a, `(() => { const o = genWeek(zrP([]), 18), m = genWeek(zrP([{w:18, wd:1}]), 18); return {n:rzPlanTrips().length, gl:JSON.stringify(o) === JSON.stringify(m), sig:zrSig(m)}; })()`); eq(q.n, 1, 'Reise wirkt im Plan'); ok(q.gl, 'Reise: Woche wie ohne Rennen: ' + q.sig);
  a.$('delete S.rz'); await zrGeh(a, [{w:18, wd:1}], 18, zrTag(18, 0), vac); ok(!a.$('S.plan.some(x => x.zw)'), 'laufende Woche ohne Rennen'); eq(zrBox(a, 'fx-zwr'), '', 'kein Kasten'); a.noErrors();
});

/* ---------- 7. Long-Ride-Tag bei der Eingabe ---------- */
test('Long-Ride-Tag: Warnzeile bei der Eingabe (einmalig und Serie, Planung und laufender Plan), Vorschlag „Zwift-Rennen eintragen“ ohne Warnzeile, Rennen erst nach „Rennen fahren“ im Plan', async () => {
  const a = await zrApp(); await zrGeh(a, [], 18, zrTag(18, 1)); const warn = () => zrBox(a, 'zwrLongW'), SOLL = 'Sonntags steht dein Long Ride. Wähle besser einen anderen Tag.';
  a.w.goPg('event'); a.w.goPg('ev-subs'); zrBtn(a, '#fx-zwrs', 'Zwift-Rennen hinzufügen').click(); eq(warn(), '', 'ohne Datum keine Warnung');
  zrTipp(a, ZR_FORM + ' input[type=date]', '2027-03-21', 'change'); eq(warn(), SOLL, 'einmalig am Sonntag'); zrTipp(a, ZR_FORM + ' input[type=date]', '2027-03-17', 'change'); eq(warn(), '', 'einmalig am Mittwoch');
  zrBtn(a, ZR_FORM, 'Jede Woche').click(); zrTipp(a, ZR_FORM + ' select', '6', 'change'); a.w.render(); eq(warn(), SOLL, 'Serie am Sonntag'); zrTipp(a, ZR_FORM + ' select', '2', 'change'); a.w.render(); eq(warn(), '', 'Serie am Mittwoch');
  zrTipp(a, ZR_FORM + ' select', '6', 'change'); zrTipp(a, '#zwrMinI', '40'); zrTipp(a, ZR_FORM + ' input[type=date]', '2027-04-30', 'change'); zrBtn(a, ZR_FORM, 'Weiter').click();
  /* Der Vorschlag ändert keine Woche: nur der Satz zum Long Ride und „Eintragen“, keine Warnzeile und kein Wochenvergleich */
  const t = zrBox(a, 'fx-zwrs'); ok(t.endsWith('Zwift-Rennen eintragen | Der Long Ride bleibt im Plan, bis du dich in der Rennwoche entscheidest. | Eintragen | Abbrechen'), t); ok(!t.includes(SOLL) && !/Wähle besser|So ändert sich dein Plan|Plan anpassen|Woche \d+ \(ab/.test(t), 'ohne Warnzeile und Wochenvergleich: ' + t); eq(a.$('zwrProp.weeks.length'), 0);
  const vorher = a.$('JSON.stringify([S.p, S.plan])'); ok(!a.$('zwrAkt(S.p).length'), 'vor „Eintragen“ nichts gespeichert'); zrBtn(a, ZR_FORM, 'Eintragen').click(); ok(a.$('JSON.stringify([S.p, S.plan])') !== vorher, 'Rennen eingetragen'); eq(a.$('zwrAkt(S.p).length'), 7, 'sieben Sonntage bis 30.04.'); a.page('week'); eq(zrPlanSig(a), '- vo253 base120 sst97 - - long180f', 'Woche unverändert');
  ok(zrBox(a, 'fx-zwr').includes(ZR_RAT.long) && /Long Ride behalten \| Rennen fahren$/.test(zrBox(a, 'fx-zwr')), zrBox(a, 'fx-zwr'));
  ok(zrJ(a, '[19, 20, 21].map(w => genWeek(S.p, w).some(x => x.zw))').every(v => v === false), 'auch in den kommenden Wochen bleibt der Long Ride');
  ok(/7 Zwift-Rennen geplant/.test(a.page('event')), 'Zeile „Saison und Events“'); a.noErrors();
  /* Planung: Warnung am Long-Ride-Tag des Entwurfs */
  const b = await boot({now:ZR_NOW}); b.$(`S = load(true); S.d = Object.assign(S.d, ${JSON.stringify(ZR_D)}); S.step = 4; render()`); b.w.zwrArt('zw'); eq(zrBox(b, 'zwrLongW'), ''); b.w.zwrF('zrep', 'week'); b.w.subSet('zwd', 6); b.w.render(); eq(zrBox(b, 'zwrLongW'), SOLL, 'Planung, Serie am Sonntag'); b.noErrors();
});

/* ---------- 8. Planung (Entwurf) ---------- */
test('Planung: „Zwift-Rennen“ unter „Weitere Events der Saison“, einmalig und als Serie (eine Zeile, endet vor dem Tapering), Grenzen 15 bis 90 Min., nie als A oder B wählbar', async () => {
  const a = await boot({now:ZR_NOW}); a.$(`S = load(true); S.d = Object.assign(S.d, ${JSON.stringify(ZR_D)}); S.step = 4; render()`); const SE = '#season-ev', liste = () => zrBox(a, 'season-ev');
  zrBtn(a, SE, 'Zwift-Rennen').click(); ok(/Rennform \| Kriterium \/ Punkterennen \| Bergrennen \/ Zeitfahren \| Mannschaftszeitfahren \| Einmalig \| Jede Woche \| Datum \| Dauer \(Min\.\)/.test(liste()), liste().slice(0, 600));
  const min = a.w.document.querySelector(SE + ' input[type=number]'); eq([min.min, min.max, min.placeholder], ['15', '90', '40'], 'Feld Dauer');
  const add = (zmin, date) => { zrTipp(a, SE + ' input[type=date]', date, 'change'); zrTipp(a, SE + ' input[type=number]', zmin); zrBtn(a, SE, 'Event hinzufügen').click(); return a.$('subMsg'); };
  eq(add('14', '2026-12-01'), 'Bitte die Dauer des Rennens eingeben (15 bis 90 Min.).'); eq(add('91', '2026-12-01'), 'Bitte die Dauer des Rennens eingeben (15 bis 90 Min.).'); eq(a.$('(S.d.subs || []).length'), 0);
  eq(add('40', ''), 'Bitte ein Datum wählen.'); eq(add('40', '2026-11-01'), 'Das Datum liegt vor dem Planstart.'); eq(add('40', '2027-06-13'), 'Das Datum liegt nach dem Planende.');
  eq(add('15', '2026-12-01'), '', '15 Min. gehen'); zrBtn(a, SE, 'Zwift-Rennen').click(); eq(add('90', '2026-12-03'), '', '90 Min. gehen'); zrBtn(a, SE, 'Zwift-Rennen').click(); eq(add('40', '2026-12-01'), 'An diesem Tag ist schon ein Event eingetragen.');
  eq(zrJ(a, 'S.d.subs.map(s => [s.kind, s.prio, s.date, s.min, s.zf, s.name, s.ser || null])'), [['zw', 'C', '2026-12-01', 15, 'krit', 'Zwift-Rennen', null], ['zw', 'C', '2026-12-03', 90, 'krit', 'Zwift-Rennen', null]]);
  ok(liste().includes('Zwift-Rennen | 01.12.2026, 15 Min. | Kriterium / Punkterennen'), liste().slice(0, 300));
  /* Serie: dienstags, Bergrennen, bis Jahresende gewünscht: endet vor dem Tapering (Mo 31.05.2027) */
  zrBtn(a, SE, 'Bergrennen / Zeitfahren').click(); zrBtn(a, SE, 'Jede Woche').click(); zrTipp(a, SE + ' input[type=number]', ''); zrBtn(a, SE, 'Event hinzufügen').click(); eq(a.$('subMsg'), 'Bitte die Dauer des Rennens eingeben (15 bis 90 Min.).');
  zrTipp(a, SE + ' input[type=number]', '60'); zrBtn(a, SE, 'Event hinzufügen').click(); eq(a.$('subMsg'), 'Bitte wählen, bis wann du die Rennen fährst.');
  zrTipp(a, SE + ' select', '1', 'change'); zrTipp(a, SE + ' input[type=date]', '2027-12-31', 'change'); zrBtn(a, SE, 'Event hinzufügen').click(); eq(a.$('subMsg'), '');
  const S1 = zrJ(a, 'S.d.subs.filter(s => s.ser)'), Z = zrJ(a, 'S.d.zwSer'); eq(Z.length, 1); eq([Z[0].wd, Z[0].min, Z[0].zf, Z[0].from, Z[0].to], [1, 60, 'berg', '2026-11-10', '2027-05-25'], 'Serie von morgen … nein: ab heute bis zum letzten Dienstag vor dem Tapering');
  eq(S1.length, 28, '29 Dienstage, der 01.12. ist schon mit einem Rennen belegt'); ok(!S1.some(x => x.date === '2026-12-01') && S1.every(s => s.ser === Z[0].id && s.kind === 'zw' && s.prio === 'C' && s.min === 60 && s.zf === 'berg' && new Date(s.date + 'T12:00:00').getDay() === 2 && s.date < '2027-05-31'), 'alle Renntage: Dienstag, vor dem Tapering');
  ok(liste().includes('Zwift-Rennen | dienstags, 60 Min., bis 25.05. | Bergrennen / Zeitfahren'), 'Serie als eine Zeile: ' + liste().slice(0, 300)); eq((liste().match(/dienstags/g) || []).length, 1);
  /* Zwift-Zeilen haben nur „Entfernen“, kein „als A/B“ */
  const zeilen = [...a.w.document.querySelectorAll(SE + ' button')].map(b => b.getAttribute('onclick')).filter(o => /^(subTog|subMain|subDel|zwrSerDel)\(/.test(o)); ok(zeilen.length === 3 && zeilen.every(o => /^(subDel|zwrSerDel)\(/.test(o)), 'Knöpfe der Zeilen: ' + zeilen);
  a.w.finish(); eq(zrJ(a, '[S.p.subs.length, S.p.zwSer.length, S.p.eventName, S.p.eventDate]'), [30, 1, 'Radmarathon Nord', '2027-06-13'], 'Plan angelegt'); ok(a.$('genWeek(S.p, 18)[1].zw.min') === 60, 'Rennen steht in der Woche');
  /* Serie im Entwurf entfernen */
  a.w.edit(); a.$('S.step = 4; render()'); a.w.zwrSerDel(Z[0].id); eq(zrJ(a, '[S.d.subs.length, S.d.zwSer || null]'), [2, null], 'Serie samt Liste entfernt'); a.noErrors();
});

/* ---------- 9. Laufender Plan ---------- */
test('Laufender Plan: einmaliges Rennen nur über den Vorschlag mit Wochenvergleich; bis „Plan anpassen“ ändert sich nichts; Rückgängig stellt S.p, S.d und S.plan bytegleich her', async () => {
  const a = await zrApp(); await zrGeh(a, [], 13, zrTag(13, 2)); const st = () => a.$('JSON.stringify([S.p, S.d, S.plan])'), s0 = st();
  const t = a.page('ev-subs'); ok(/Zwift-Rennen/.test(t) && t.includes('Ein Rennen ersetzt eine harte Einheit der Woche.'), 'Abschnitt auf „Saison und Events“');
  zrBtn(a, '#fx-zwrs', 'Zwift-Rennen hinzufügen').click(); ok(a.w.document.querySelector(ZR_FORM), 'Fenster offen'); const msg = () => a.$('zwrMsg');
  zrBtn(a, ZR_FORM, 'Weiter').click(); eq(msg(), 'Bitte die Dauer des Rennens eingeben (15 bis 90 Min.).'); zrTipp(a, '#zwrMinI', '40'); zrBtn(a, ZR_FORM, 'Weiter').click(); eq(msg(), 'Bitte ein Datum wählen.');
  zrTipp(a, ZR_FORM + ' input[type=date]', '2027-02-03', 'change'); zrBtn(a, ZR_FORM, 'Weiter').click(); eq(msg(), 'Bitte ein Datum ab morgen wählen.'); ok(zrBox(a, 'fx-zwrs').includes('Bitte ein Datum ab morgen wählen.'), 'Meldung sichtbar');
  zrTipp(a, ZR_FORM + ' input[type=date]', '2027-06-13', 'change'); zrBtn(a, ZR_FORM, 'Weiter').click(); eq(msg(), 'Das Datum liegt nach dem Planende.');
  zrTipp(a, ZR_FORM + ' input[type=date]', '2027-02-12', 'change'); zrBtn(a, ZR_FORM, 'Bergrennen / Zeitfahren').click(); zrBtn(a, ZR_FORM, 'Weiter').click();
  const P = zrJ(a, 'zwrProp.weeks'), box = zrBox(a, 'fx-zwrs'); eq(P.map(w => w.w), [14], 'nur Woche 14 ändert sich'); ok(box.includes('So ändert sich dein Plan') && box.includes('Geändert werden nur Tage ab morgen. Du kannst es rückgängig machen.') && box.includes('Woche 14 (ab 08.02.)'), box.slice(0, 500));
  ok(P[0].ex.some(x => /Zwift-Rennen/.test(x)), 'Vergleich nennt das Rennen: ' + P[0].ex); eq(st(), s0, 'vor „Plan anpassen“ ist nichts geändert');
  zrBtn(a, ZR_FORM, 'Abbrechen').click(); eq(st(), s0, 'Abbrechen ändert nichts'); ok(!a.$('zwrProp') && !a.$('zwrNeu'));
  /* jetzt annehmen */
  a.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('zf', 'berg'); zwrNeuSet('date', '2027-02-12', 1); zwrNeuGo()"); zrBtn(a, ZR_FORM, 'Plan anpassen').click();
  const s = zrJ(a, 'S.p.subs'); eq(s.map(x => [x.kind, x.date, x.min, x.zf, x.prio, x.name]), [['zw', '2027-02-12', 40, 'berg', 'C', 'Zwift-Rennen']]); eq(zrJ(a, 'S.d.subs'), s, 'Entwurf gespiegelt'); eq(a.$('JSON.stringify(S.plan)'), JSON.stringify(JSON.parse(s0)[2]), 'laufende Woche unberührt');
  eq(a.$('zrSig(genWeek(S.p, 14))'), '- vo252 base120 - ZW65 - long180', 'Woche 14: Rennen am Freitag, Sweet Spot davor wird Ruhetag'); ok(a.$("S.log[0].title === 'Zwift-Rennen: Plan angepasst'"), 'Protokoll');
  const u = a.page('ev-subs'); ok(u.includes('12.02.2027, 40 Min.') && u.includes('Bergrennen / Zeitfahren'), 'Rennen in der Liste'); ok(/1 Zwift-Rennen geplant/.test(a.page('event')));
  ok(/Rückgängig/.test(a.$('evUndoBar()')), '„Rückgängig“ wird angeboten'); a.w.evUndoGo(); eq(st(), s0, 'Rückgängig bytegleich'); a.noErrors();
});

test('Laufender Plan: Serie über den Vorschlag (Wochenvergleich, Rückgängig bytegleich), eine Zeile in der Liste, Serie entfernen lässt vergangene Rennen stehen', async () => {
  const a = await zrApp(); await zrGeh(a, [], 13, zrTag(13, 2)); const st = () => a.$('JSON.stringify([S.p, S.d, S.plan])'), s0 = st(), pl0 = JSON.parse(s0)[2];
  a.page('ev-subs'); zrBtn(a, '#fx-zwrs', 'Zwift-Rennen hinzufügen').click(); zrBtn(a, ZR_FORM, 'Jede Woche').click(); zrTipp(a, ZR_FORM + ' select', '4', 'change'); zrTipp(a, '#zwrMinI', '40'); zrBtn(a, ZR_FORM, 'Weiter').click(); eq(a.$('zwrMsg'), 'Bitte wählen, bis wann du die Rennen fährst.');
  zrTipp(a, ZR_FORM + ' input[type=date]', '2027-04-30', 'change'); zrBtn(a, ZR_FORM, 'Weiter').click();
  const W = zrJ(a, 'zwrProp.weeks.map(w => w.w)'); eq(W, [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25], 'Wochenvergleich: 13 Rennwochen'); ok(zrBox(a, 'fx-zwrs').includes('und 7 weitere Wochen'), 'lange Liste gekürzt'); eq(st(), s0, 'vor der Zustimmung nichts geändert');
  zrBtn(a, ZR_FORM, 'Plan anpassen').click();
  const L = zrJ(a, 'S.p.subs'), Z = zrJ(a, 'S.p.zwSer'); eq(L.length, 13); eq([Z.length, Z[0].wd, Z[0].min, Z[0].zf, Z[0].from, Z[0].to], [1, 4, 40, 'krit', '2027-02-05', '2027-04-30']); ok(L.every(s => s.ser === Z[0].id && s.kind === 'zw' && new Date(s.date + 'T12:00:00').getDay() === 5), 'alle Rennen freitags mit Serien-Kennung');
  eq(zrJ(a, '[S.d.subs.length, S.d.zwSer]'), [13, Z], 'Entwurf gespiegelt'); eq(zrJ(a, 'S.plan.slice(0, 3)'), pl0.slice(0, 3), 'Tage bis heute unberührt'); eq(zrPlanSig(a), '- test60 base120 - ZW65 - long165f', 'laufende Woche: Rennen am Freitag, der Long Ride zwei Tage später behält sein Finale');
  const t = zrBox(a, 'fx-zwrs'); ok(t.includes('Zwift-Rennen | freitags, 40 Min., bis 30.04. | Kriterium / Punkterennen'), t); eq((t.match(/freitags/g) || []).length, 1, 'eine Zeile für die Serie'); ok(/13 Zwift-Rennen geplant/.test(a.page('event')));
  a.w.evUndoGo(); eq(st(), s0, 'Rückgängig bytegleich');
  /* erneut anlegen, drei Wochen später entfernen: Rennen bis heute bleiben, kommende fallen weg */
  a.$("zwrNeuOpen(); zwrNeuSet('zrep', 'week'); zwrNeuSet('zwd', 4); zwrNeuSet('zmin', '40'); zwrNeuSet('zto', '2027-04-30', 1); zwrNeuGo(); zwrPropGo()"); eq(a.$('S.p.subs.length'), 13);
  a.setNow(zrTag(16, 2)); a.w.render(); a.page('week'); ok(await a.wenn(() => a.$('S.wk') === 16), 'Woche 16'); a.page('ev-subs'); const s1 = st();
  const x = a.w.document.querySelector('#fx-zwrs button[aria-label="Zwift-Rennen entfernen"]'); ok(x, 'Knopf „Zwift-Rennen entfernen“'); ok(x.getBoundingClientRect().width >= 44 && x.getBoundingClientRect().height >= 44, 'Tippfläche 44 pt'); x.click(); ok(a.$('zwrProp.weeks.length') >= 9, 'Vorschlag mit Wochenvergleich'); eq(st(), s1, 'vor der Zustimmung nichts geändert');
  zrBtn(a, ZR_FORM, 'Plan anpassen').click(); eq(zrJ(a, 'S.p.subs.map(s => s.date)'), ['2027-02-05', '2027-02-12', '2027-02-19'], 'vergangene Rennen bleiben'); eq(a.$('zwrAkt(S.p).filter(s => s.date >= iso(0)).length'), 0); ok(!zrBox(a, 'fx-zwrs').includes('freitags'), 'Zeile weg');
  ok(!a.$('genWeek(S.p, 17).some(x => x.zw)'), 'kommende Woche ohne Rennen'); a.w.evUndoGo(); eq(st(), s1, 'Entfernen rückgängig bytegleich'); a.noErrors();
});

test('Laufender Plan: „Plan anpassen“ behält Rennen, Serie und „Trotzdem fahren“ auch bei einem einzelnen Event (season false); Zwift-Rennen wird nie Saisonhöhepunkt', async () => {
  for (const season of [false, true]) {
    const a = await zrApp({...ZR_D, season}); await zrGeh(a, [], 13, zrTag(13, 2));
    a.$("zwrNeuOpen(); zwrNeuSet('zrep', 'week'); zwrNeuSet('zwd', 4); zwrNeuSet('zmin', '40'); zwrNeuSet('zto', '2027-04-30', 1); zwrNeuGo(); zwrPropGo()"); a.$("zwrTrotz(zwrAkt(S.p)[0].id, 'serie')");
    const v = a.$('JSON.stringify([S.p.subs, S.p.zwSer, S.p.zwOk])'); eq(a.$('S.p.subs.length'), 13); a.w.edit(); a.w.finish();
    eq(a.$('JSON.stringify([S.p.subs, S.p.zwSer, S.p.zwOk])'), v, `season ${season}: Rennen, Serie und Wahl bleiben`); eq(a.$('S.p.season'), season); a.noErrors('season ' + season);
  }
  /* Höhepunkt wechseln: Zur Wahl stehen nur Straßenevents */
  const b = await zrApp(ZR_D, {subs:[{name:'Frühjahrsrunde', date:'2027-04-18', prio:'C', dist:100, hm:900}]}); b.$("S.p.subs = zrP([{w:18, wd:2}]).subs; S.d.subs = JSON.parse(JSON.stringify(S.p.subs)); save()");
  b.page('ev-saison'); b.w.evOpen('main'); b.$("evF.prio = 'B'"); b.w.evSave(); const t = b.text(); ok(/Welches Event wird dein Saisonhöhepunkt\?/.test(t) && /Frühjahrsrunde · 18\.04\./.test(t), 'Frage mit dem Straßenevent'); ok(!/Zwift-Rennen · /.test(t), 'Zwift-Rennen steht nicht zur Wahl');
  b.$("evF.newMain = 'z0'"); b.w.evSave(); if (b.$('evProp')) b.w.evAccept(); eq(zrJ(b, '[S.p.eventName, S.p.eventDate]'), ['Radmarathon Nord', '2027-06-13'], 'ein eingeschleustes Zwift-Rennen wird nicht zum Höhepunkt'); ok(b.$("S.p.subs.some(s => s.id === 'z0' && s.kind === 'zw')"), 'Rennen bleibt ein Rennen');
  ok(!/Zwift-Rennen/.test(zrJ(b, 'seasonForecast(S.p).map(o => o.name)').join()), 'nicht in der Saisonprognose'); b.noErrors();
  /* Löschen des Höhepunkts: ohne Straßenevent gibt es keinen Ersatz, auch wenn Zwift-Rennen im Plan stehen */
  const c = await zrApp(); c.$("S.p.subs = zrP([{w:18, wd:2}]).subs; S.d.subs = JSON.parse(JSON.stringify(S.p.subs)); save()"); c.page('ev-saison'); c.w.evOpen('main'); c.$("evF.prio = 'B'"); c.w.evSave(); ok(!/Zwift-Rennen · /.test(c.text()), 'kein Zwift-Rennen als Ersatz'); c.noErrors();
});

/* ---------- 10. Tageskarte und spontanes Rennen ---------- */
test('Tageskarte der Renneinheit: Zeile „Ersetzt …“, Ablauf, Tipp, „Rennen auslassen“ statt Kürzen und Varianten, keine Downloads (.zwo, Garmin)', async () => {
  const a = await zrApp(); await zrGeh(a, [{w:18, wd:2}], 18, zrTag(18, 0)); const K = a.det(2), t = K.innerText.replace(/\s*\n+\s*/g, ' | ');
  ok(t.includes('Zwift-Rennen | Ersetzt deine VO2max-Einheit am Dienstag. | 1:05 Std. | TSS ~83'), t.slice(0, 200)); ok(t.includes('Renntempo | nach Gefühl') && t.includes('15 Min. einfahren, 40 Min. Rennen, 10 Min. ausfahren.') && t.includes('Tipp: Ventilator an, Flasche bereit.'), t.slice(0, 900));
  eq(K.querySelector('details.dadj > summary span.text-xs').textContent, 'Rennen auslassen, Tag sperren, Befinden', 'Untertitel „Einheit anpassen“'); eq([...K.querySelectorAll('.dadj .dgrid button')].map(b => b.textContent.trim()), ['Rennen auslassen', 'Tag sperren', 'Nicht fit?']);
  ok(!K.querySelector('.ddl') && !/Downloads|\.zwo|\.fit/i.test(K.innerText), 'keine Downloads an der Renneinheit'); ok(a.det(4).querySelector('.ddl') && /Zwift \(\.zwo\)/.test(a.det(4).innerText), 'Gegenprobe: Sweet Spot hat Downloads');
  ok(/Ganze Woche als \.fit-Paket \(3 Workouts\)/.test(a.text()), 'Wochenpaket zählt das Rennen nicht mit: ' + (a.text().match(/fit-Paket[^\n]*/) || [''])[0]);
  ok(a.page(null) && !/Hitze/.test(zrBox(a, 'fx-heat')), 'kein Hitzehinweis'); a.page('week');
  /* „Rennen auslassen“ in der Karte, ohne dass die App abrät */
  eq(zrBox(a, 'fx-zwr'), '', 'kein Abraten in der Aufbauwoche'); a.knopf(2, 'Rennen auslassen').click(); eq(zrPlanSig(a), '- vo253 base120 sst97 - - long180f', 'Woche wie ohne Rennen'); eq(a.$('S.p.subs[0].aus'), 1); a.noErrors();
});

test('Spontan: Knopf „Zwift-Rennen“ nur an harten Einheiten; Fenster „Stattdessen Zwift-Rennen“ mit Rennform und Dauer (aria-pressed); „Rennen absagen“ stellt die Einheit bytegleich wieder her', async () => {
  const a = await zrApp(); await zrGeh(a, [], 18, zrTag(18, 0)); eq(zrPlanSig(a), '- vo253 base120 sst97 - - long180f');
  eq([0, 1, 2, 3, 6].map(i => !!a.knopf(i, 'Zwift-Rennen')), [false, true, false, true, false], 'Knopf nur an VO2max und Sweet Spot');
  eq([1, 2].map(i => a.det(i).querySelector('details.dadj > summary span.text-xs').textContent), ['Verschieben, Kürzen, Variante, Zwift-Rennen, Tag sperren, Befinden', 'Verschieben, Kürzen, Variante, Tag sperren, Befinden'], 'Untertitel „Einheit anpassen“');
  const v = a.$('JSON.stringify(S.plan)'), subs = a.$('JSON.stringify(S.p.subs || [])'); a.knopf(3, 'Zwift-Rennen').click(); const M = '.exov .exbox', m = () => a.w.document.querySelector(M).innerText.replace(/\s*\n+\s*/g, ' | ');
  eq(m(), `Stattdessen Zwift-Rennen | Ersetzt ${a.$('S.plan[3].n')} am Donnerstag. | Rennform | Kriterium / Punkterennen | Bergrennen / Zeitfahren | Mannschaftszeitfahren | Dauer des Rennens (Min.) | 20 | 30 | 40 | 60 | 1:05 Std. · TSS ~83 | Einplanen | Abbrechen`, 'Fenster'); ok(/^Sweet Spot/.test(a.$('S.plan[3].n')));
  /* gewählte Rennform und Dauer sind für Vorleseprogramme markiert */
  const gedr = () => [...a.w.document.querySelectorAll(M + ' button[aria-pressed]')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent.trim()); eq(gedr(), ['Bergrennen / Zeitfahren', '40'], 'aria-pressed'); eq(a.w.document.querySelectorAll(M + ' button[aria-pressed]').length, 7, 'alle sieben Chips tragen aria-pressed');
  eq(zrJ(a, 'zwrAsk'), {i:3, min:40, zf:'berg'}, 'Sweet Spot: Bergrennen und 40 Min. vorgewählt'); ok(!a.w.document.getElementById('zwrStattRat'), 'Aufbauwoche: kein Abraten');
  zrBtn(a, M, '60').click(); ok(m().includes('1:25 Std. · TSS ~106'), 'Vorschau rechnet mit: ' + m()); eq(gedr(), ['Bergrennen / Zeitfahren', '60'], 'aria-pressed folgt der Wahl'); zrBtn(a, M, 'Abbrechen').click(); eq(a.$('JSON.stringify(S.plan)'), v, 'Abbrechen ändert nichts');
  a.knopf(1, 'Zwift-Rennen').click(); eq(zrJ(a, 'zwrAsk'), {i:1, min:40, zf:'krit'}, 'VO2max: Kriterium vorgewählt'); zrBtn(a, M, '20').click(); zrBtn(a, M, 'Einplanen').click();
  const x = zrJ(a, 'S.plan[1]'); eq([x.n, x.t, x.m, x.zw, x.sub || null, x.varOf], ['Zwift-Rennen', 'race', 45, {min:20, zf:'krit'}, null, 'VO2max 4×4 am Berg']); eq(a.$('JSON.stringify(S.p.subs || [])'), subs, 'kein Eintrag in den Events');
  eq(zrPlanSig(a), '- ZW45 base120 sst97 - - long180f', 'nur dieser Tag ändert sich'); ok(a.$("S.log[0].text === 'Statt „VO2max 4×4 am Berg“ steht jetzt ein Zwift-Rennen im Plan.'"), a.$('S.log[0].text'));
  eq([...a.det(1).querySelectorAll('.dadj .dgrid button')].map(b => b.textContent.trim()), ['Rennen absagen', 'Tag sperren', 'Nicht fit?']); ok(!a.det(1).querySelector('.ddl'), 'keine Downloads');
  a.knopf(1, 'Rennen absagen').click(); eq(a.$('JSON.stringify(S.plan)'), v, 'Einheit bytegleich zurück'); ok(!!a.knopf(1, 'Zwift-Rennen'), 'Knopf ist wieder da'); a.noErrors();
  /* erledigte Einheit und Pendeltag: kein Angebot */
  a.$('S.done[1] = true; save(); render()'); a.w.zwrStattOpen(1); a.w.zwrStattGo(); eq(a.$('JSON.stringify(S.plan)'), v, 'erledigte Einheit wird nicht ersetzt');
  const b = await zrApp(ZR_PEND); await zrGeh(b, [], 18, zrTag(18, 0)); ok(!b.knopf(1, 'Zwift-Rennen') && !b.knopf(3, 'Zwift-Rennen'), 'Pendeltag mit Intervallen: kein Angebot'); b.noErrors();
});

test('Spontan: Abraten steht im Fenster (Erholungswoche), im Tapering sind 30 Min. vorgewählt und erst darüber wird abgeraten; Einplanen bleibt immer möglich', async () => {
  const M = '.exov .exbox', rat = a => zrBox(a, 'zwrStattRat'), hart = a => a.$('S.plan.findIndex((x, k) => k >= todayIdx() && zwrStattOk(x))');
  const a = await zrApp(); await zrGeh(a, [], 16, zrTag(16, 0)); let i = hart(a); eq(i, 1); a.knopf(i, 'Zwift-Rennen').click(); eq(a.$('zwrAsk.min'), 40); eq(rat(a), ZR_RAT.rec, 'Erholungswoche');
  zrBtn(a, M, '20').click(); eq(rat(a), ZR_RAT.rec, 'auch kurz'); zrBtn(a, M, 'Einplanen').click(); ok(a.$('!!S.plan[1].zw'), 'keine Sperre'); a.noErrors();
  const b = await zrApp(); await zrGeh(b, [], 30, zrTag(30, 0)); i = hart(b); eq(i, 1); b.knopf(i, 'Zwift-Rennen').click(); eq(b.$('zwrAsk.min'), 30, 'Tapering: 30 Min. vorgewählt'); eq(rat(b), '', '30 Min.: kein Abraten');
  zrBtn(b, M, '40').click(); eq(rat(b), ZR_RAT.taper); zrBtn(b, M, '60').click(); eq(rat(b), ZR_RAT.taper); zrBtn(b, M, '20').click(); eq(rat(b), ''); ok(!!zrBtn(b, M, 'Einplanen')); b.noErrors();
  /* letzte 6 Tage vor dem Event */
  const c = await zrApp(); await zrGeh(c, [], 31, zrTag(31, 0)); i = hart(c); ok(i >= 0, 'harte Einheit in der Eventwoche'); c.w.zwrStattOpen(i); eq(rat(c), ZR_RAT.frisch); c.noErrors();
});

/* ---------- 11. Fahrt-Auswertung ---------- */
test('Fahrt-Auswertung am Renntag: 36 bis 84 Min. passen bei 40 Min. Rennteil (nur der Rennteil aufgezeichnet oder alles), mit und ohne Leistungsmesser; keine Folge für die nächste harte Einheit', async () => {
  const a = await zrApp(); await zrGeh(a, [{w:18, wd:2}], 18, zrTag(18, 2));
  const E = min => zrJ(a, `(() => { const e = exeEval(S.plan[2], {sec:${min} * 60, n:'Zwift - Race', day:iso(0), km:25, tss:70}, null, 260, null); return [e.grade, e.score, e.msgs[0], e.verdict]; })()`), PASST = 'Die Dauer passt. Ein- und Ausfahren zählen nur, wenn sie mit aufgezeichnet sind.';
  for (const m of [36, 40, 65, 84]) eq(E(m), ['Sehr gut umgesetzt', 100, PASST, 'ok'], m + ' Min.');
  ok(/etwas kürzer als geplant|deutlich kürzer als geplant/.test(E(35)[2]) && E(35)[1] < 100, '35 Min. ist zu kurz: ' + E(35)); ok(/deutlich länger unterwegs/.test(E(85)[2]) && E(85)[3] === 'ok', '85 Min. ist zu lang: ' + E(85)); ok(/deutlich kürzer/.test(E(20)[2]), E(20)[2]);
  /* mit Leistungsdaten: 40 Min. Rennen mit Tempowechseln (im Mittel knapp unter FTP), nur der Rennteil aufgezeichnet */
  const vor = a.$('JSON.stringify(S.plan.slice(3))');
  const e = zrJ(a, `(() => { const st = Array.from({length:2400}, (_, k) => k % 120 < 20 ? 380 : 225), e = exeStore(2, {sec:2400, n:'Zwift - Race', day:iso(0), km:25, tss:66, np:262}, st, null); try { aeAfter(); } catch (er) { elog(er); } return {v:e.verdict, m:e.msgs[0], hasP:e.hasP, adj:e.adj || '', done:!!S.done[2], mis:!!e.mis}; })()`);
  eq([e.v, e.m, e.hasP, e.done], ['ok', PASST, true, true], 'Urteil mit Leistungsdaten'); eq(e.adj, 'Der Plan läuft wie vorgesehen weiter.', 'kein Vorschlag, eine Einheit zu ändern'); eq(a.$('JSON.stringify(S.plan.slice(3))'), vor, 'nächste harte Einheit und Rest der Woche unverändert');
  ok(!/verfehlt|nicht erledigt|kein harter Abschnitt/.test(a.page('week') + a.det(2).innerText), 'kein „verfehlt“ in der Anzeige'); a.noErrors();
  /* ohne Leistungsmesser */
  const b = await zrApp({...ZR_D, noPwr:true}); await zrGeh(b, [{w:18, wd:2}], 18, zrTag(18, 2)); ok(b.$('noPwr()'), 'ohne Leistungsmesser'); const vb = b.$('JSON.stringify(S.plan.slice(3))');
  const f = zrJ(b, `(() => { const e = exeStore(2, {sec:2400, n:'Zwift - Race', day:iso(0), km:25, tss:60}, null, null); return {v:e.verdict, m:e.msgs[0], done:!!S.done[2]}; })()`); eq([f.m, f.done], [PASST, true]); ok(['ok', 'nodata'].includes(f.v), 'Urteil ohne Daten: ' + f.v); eq(b.$('JSON.stringify(S.plan.slice(3))'), vb, 'Woche unverändert');
  const kb = b.det(2).innerText; ok(/nach Gefühl/.test(kb) && !/\d+\s*–\s*\d+\s*W\b/.test(kb), 'Karte ohne Wattvorgabe'); b.noErrors();
});

/* ---------- 12. Speichern, Sicherung, Altdaten ---------- */
test('Neustart und Sicherung: Export und Import erhalten kind, min, Rennform, ser, zwSer und zwOk; alte Sicherung ohne diese Felder lädt und rechnet wie ein Plan ohne Rennen', async () => {
  const a = await zrApp(); await zrGeh(a, [{w:19, wd:3, zf:'berg', min:30}], 18, zrTag(18, 0));
  a.$("zwrNeuOpen(); zwrNeuSet('zrep', 'week'); zwrNeuSet('zwd', 1); zwrNeuSet('zf', 'mzf'); zwrNeuSet('zmin', '60'); zwrNeuSet('zto', '2027-04-06', 1); zwrNeuGo(); zwrPropGo()"); a.$("zwrTrotz(S.p.subs.find(s => s.ser).id, 'serie')"); a.$("zwrAus(S.p.subs.filter(s => s.ser)[1].id)");
  const P = zrJ(a, 'S.p'), W = a.$('JSON.stringify(zrAlle(S.p))'); eq([P.subs.length, P.zwSer.length, Object.keys(P.zwOk)], [6, 1, ['2027-03-09']]); ok(P.subs.filter(s => s.ser).length === 5 && P.subs.some(s => s.aus === 1) && P.subs.some(s => !s.ser && s.zf === 'berg' && s.min === 30), 'Ausgangslage');
  const store = a.store(), W0 = a.$('JSON.stringify(zrAlle({...S.p, subs:[]}))');
  /* Sicherungsdatei schreiben (vor dem nächsten Start: er entfernt den Rahmen dieser App) */
  await a.w.exportPlans(); ok(await a.wenn(() => a.w.__downloads.some(x => /\.json$/.test(x.name))), 'Sicherung geschrieben'); const d = a.w.__downloads.find(x => /\.json$/.test(x.name)), txt = await d.blob.text(); a.noErrors();
  /* Neustart: gespeicherter Stand wird beim Laden nicht beschnitten */
  const n = await boot({now:zrTag(18, 0), store}); n.$(ZR_LIB); eq(zrJ(n, '[S.p.subs, S.p.zwSer, S.p.zwOk, S.p.zwSerH]'), [P.subs, P.zwSer, P.zwOk, P.zwSerH], 'nach Neustart'); eq(n.$('JSON.stringify(zrAlle(S.p))'), W, 'gleiche Wochen nach Neustart'); n.noErrors();
  /* auf einem neuen Gerät laden */
  const laden = async text => { const b = await boot({now:zrTag(18, 0)}); b.$(ZR_LIB); b.w.importPlans({files:[new b.w.File([text], d.name, {type:'application/json'})], value:''}); ok(await b.wenn(() => !!b.$('bkImp')), 'Sicherung gelesen'); b.w.bkAddPlans();
    ok(await b.wenn(() => Object.keys(b.$('readLib()').plans).length > 0), 'Plan in der Bibliothek'); return b; };
  const b = await laden(txt), Q = zrJ(b, 'Object.values(readLib().plans)[0].snap.p');
  eq(Q.subs, P.subs, 'Rennen mit kind, min, zf, ser, aus'); eq([Q.zwSer, Q.zwOk, Q.zwSerH], [P.zwSer, P.zwOk, P.zwSerH], 'Serie und „Trotzdem fahren“'); eq(b.$('JSON.stringify(zrAlle(Object.values(readLib().plans)[0].snap.p))'), W, 'gleiche Wochen aus der Sicherung'); b.noErrors();
  /* alte Sicherung: dieselbe Datei ohne Zwift-Rennen und ohne die neuen Felder */
  const alt = JSON.parse(txt), putz = p => { if (!p) return; p.subs = (p.subs || []).filter(s => s.kind !== 'zw'); ['zwSer', 'zwOk', 'zwSerH'].forEach(k => delete p[k]); };
  [alt.state, ...(alt.plans || []).map(e => e.snap), ...Object.values((alt.lib && alt.lib.plans) || {}).map(e => e.snap)].filter(Boolean).forEach(s => { putz(s.p); putz(s.d); (s.plan || []).forEach((x, i) => { if (x && x.zw) s.plan[i] = {t:'rest', n:'Ruhetag', m:0}; }); });
  ok(!/"zw(Ser|Ok|SerH)?"|"kind":"zw"/.test(JSON.stringify(alt.plans)), 'Altdatei ohne Zwift-Felder'); const c = await laden(JSON.stringify(alt)), A = zrJ(c, 'Object.values(readLib().plans)[0].snap.p');
  eq([A.subs.length, 'zwSer' in A, 'zwOk' in A], [0, false, false]); eq(c.$('JSON.stringify(zrAlle(Object.values(readLib().plans)[0].snap.p))'), W0, 'Wochen wie der Plan ohne Rennen');
  ok(!/"zw[A-Za-z]*":/.test(c.$('JSON.stringify(zrAlle(Object.values(readLib().plans)[0].snap.p))')), 'keine Zwift-Kennzeichen'); c.noErrors();
});

/* ---------- 13. Hinweis, Neuigkeiten, Suche ---------- */
test('„Wusstest du schon?“ (zwr, zwro) führt zum Feld Dauer; Neuigkeiten-Eintrag 306; Suche findet „Zwift-Rennen im Plan“ auf Deutsch und Englisch', async () => {
  const sicht = a => zrJ(a, "DYK.filter(d => d[0] === 'zwr' || d[0] === 'zwro').map(d => [d[0], !!d[4]()])"), D = a => zrJ(a, "DYK.filter(d => d[0] === 'zwr' || d[0] === 'zwro').map(d => [d[1], d[2], d[3]])");
  const a = await zrApp(ZR_D, {now:at(2026, 11, 18)}); eq(sicht(a), [['zwr', true], ['zwro', false]], 'Plan mit harten Einheiten');
  eq(D(a), [['Du fährst Zwift-Rennen? Trag sie unter „Saison und Events“ ein, einmalig oder als Serie. Jedes Rennen ersetzt eine harte Einheit der Woche.', 'Zwift-Rennen eintragen', 'dykZwr()'], ['Du fährst Zwift-Rennen? Trag sie unter „Saison und Events“ ein, einmalig oder als Serie. In den nächsten Wochen ist keine harte Einheit geplant. Ein Rennen kommt obendrauf.', 'Zwift-Rennen eintragen', 'dykZwr()']]);
  a.w.dykGo('dykZwr()'); ok(await a.wenn(() => a.$('document.activeElement && document.activeElement.id') === 'zwrMinI'), 'Cursor im Feld Dauer'); eq(a.$('pg'), 'ev-subs'); ok(a.w.document.querySelector(ZR_FORM), 'Fenster „Zwift-Rennen hinzufügen“ offen'); a.w.zwrZu();
  a.$("S.p.subs = zrP([{w:6, wd:1}]).subs"); eq(sicht(a), [['zwr', false], ['zwro', false]], 'mit eingetragenem Rennen kein Hinweis mehr');
  const n = zrJ(a, "WN_DATA['306']"); eq(n.map(x => [x.go, x.de]), [['fn:dykZwr', 'Zwift-Rennen im Plan: einmalig oder als Serie unter „Saison und Events“. Jedes Rennen ersetzt eine harte Einheit.']], 'Neuigkeiten 305'); ok(/^Zwift races in your plan: /.test(n[0].en) && !/Rennen|Serie|Einheit/.test(n[0].en), n[0].en);
  eq(a.$("Object.keys(WN_DATA).map(Number).sort((x, y) => y - x)[0]") >= 306, true, 'Eintrag bleibt auch in neueren Versionen'); ok(a.$('APP_VERSION') >= 306 && a.$("typeof DYK_FN.dykZwr === 'function'"), 'Version und Sprungziel');
  /* Suche */
  for (const q of ['zwift rennen', 'zwift', 'serie', 'race series', 'kriterium', 'zrl', 'wtrl']) ok(zrJ(a, `srFind(${JSON.stringify(q)}).map(h => h.k)`).includes('zwr'), 'Suche „' + q + '“'); eq(zrJ(a, "srFind('zwift rennen')[0].t"), 'Zwift-Rennen im Plan');
  a.w.navGo('more'); zrTipp(a, '#sr-q', 'zwift rennen'); const hit = [...a.w.document.querySelectorAll('.sr-list .mrow')].find(b => /Zwift-Rennen im Plan/.test(b.textContent)); ok(hit, 'Treffer in der Liste'); hit.click();
  ok(await a.wenn(() => a.$('document.activeElement && document.activeElement.id') === 'zwrMinI'), 'Treffer führt zum Feld'); a.noErrors();
  /* Plan ohne harte Einheit: Variante zwro, gleicher Sprung; Satz im Abschnitt passt dazu */
  const b = await zrApp(ZR_GESUND, {now:at(2026, 11, 18)}); eq(sicht(b), [['zwr', false], ['zwro', true]], 'Plan ohne harte Einheit'); b.w.dykGo('dykZwr()'); ok(await b.wenn(() => b.$('document.activeElement && document.activeElement.id') === 'zwrMinI'), 'Fitness-Plan: Cursor im Feld');
  ok(zrBox(b, 'fx-zwrs').includes('In den nächsten Wochen ist keine harte Einheit geplant. Ein Rennen kommt obendrauf.') && !zrBox(b, 'fx-zwrs').includes('Ein Rennen ersetzt eine harte Einheit der Woche.'), zrBox(b, 'fx-zwrs').slice(0, 200)); b.noErrors();
  /* vor dem Planstart kein Hinweis */
  const c = await zrApp({...ZR_D, startDate:'2026-12-07'}); eq(sicht(c), [['zwr', false], ['zwro', false]], 'Plan noch nicht gestartet'); c.noErrors();
});

test('Plan ohne Event-Ziel: Rennen eintragen über „Saison und Events“, Serie bis zum Planende, Woche mit Rennen', async () => {
  const a = await zrApp({goal:'fitness', ftp:240, weight:75, hours:7}, {now:at(2026, 11, 11)}); const ende = a.$('S.p.endDate'), t = a.page('ev-subs'); ok(/Zwift-Rennen hinzufügen/.test(t) && !/Kein Event im Plan/.test(t), t.slice(0, 300));
  const s0 = a.$('JSON.stringify([S.p, S.d, S.plan])'); a.$(`zwrNeuOpen(); zwrNeuSet('zrep', 'week'); zwrNeuSet('zwd', 1); zwrNeuSet('zmin', '40'); zwrNeuSet('zto', '2028-12-31', 1); zwrNeuGo()`); ok(a.$('zwrProp.weeks.length') >= 5, 'Vorschlag'); zrBtn(a, ZR_FORM, 'Plan anpassen').click();
  const L = zrJ(a, 'S.p.subs'); ok(L.length >= 8 && L.every(s => s.kind === 'zw' && s.date > '2026-11-11' && s.date <= ende), `Rennen bis zum Planende ${ende}: ${L.length}`); ok(a.$('genWeek(S.p, 3)[1].zw != null'), 'Rennen in Woche 3'); eq(a.$('subsInWeek(S.p, 3).length'), 1);
  a.w.evUndoGo(); eq(a.$('JSON.stringify([S.p, S.d, S.plan])'), s0, 'Rückgängig bytegleich'); a.noErrors();
});

/* ---------- 14. Englisch ---------- */
test('Englisch: Eingabe, Vorschlag, Abraten-Kasten, Tageskarte und „Zwift race instead“ ohne deutsche Reste', async () => {
  const DE = /Rennen|Rennform|Kriterium|Zeitfahren|Mannschaft|Einmalig|Jede Woche|Wochentag|Dauer|hinzufügen|Ersetzt|Einheit|auslassen|Trotzdem|behalten|[Ee]infahren|[Aa]usfahren|Ventilator|Flasche|Woche\b|Erholung|steht|Wähle|ändert|[Rr]ückgängig|Geändert|anpassen|Abbrechen|Einplanen|Stattdessen|tags\b|Gefühl|Renntempo|Ruhetag|Grundlage|Locker|verlegt|Gekürzt|Bitte|Datum|Saison|Hinweis|Weiter\b|\bund\b|\bist\b|\bder\b|\bdie\b|\bdas\b|\bam\b/;
  const rein = (t, wo) => { const m = t.match(DE); ok(!m, `${wo}: deutscher Rest „${m && m[0]}“ in: ${t.slice(Math.max(0, (m ? m.index : 0) - 60), (m ? m.index : 0) + 80)}`); };
  const a = await zrApp(); await zrGeh(a, [{w:16, wd:3}], 16, zrTag(16, 0)); await a.en();
  a.page('week'); eq(zrBox(a, 'fx-zwr'), 'Zwift race on Thursday | This week makes you faster through recovery. A race gets in the way of that. | Skip the race | Race anyway', 'Kasten'); rein(a.det(3).innerText, 'Tageskarte Rennen'); ok(/Zwift race/.test(a.det(3).innerText) && /15 min warm-up, 40 min race, 10 min cool-down\./.test(a.det(3).innerText), a.det(3).innerText.slice(0, 500));
  for (const i of [1, 2, 4]) { const x = zrJ(a, `S.plan[${i}]`); if (x.zwE || x.zwM || x.zwK) rein(a.det(i).innerText, 'Tageskarte ' + i); }
  const st = a.$('S.plan.findIndex((x, k) => zwrStattOk(x))'); if (st >= 0) { a.w.zwrStattOpen(st); const t = a.w.document.querySelector('.exov .exbox').innerText; ok(/^Zwift race instead/.test(t) && /Race format/.test(t) && /Schedule|Add|Plan/.test(t), t.slice(0, 300)); rein(t.replace(a.$(`S.plan[${st}].n`), ''), 'Fenster spontan'); a.w.zwrStattClose(); }
  a.page('ev-subs'); rein(zrBox(a, 'fx-zwrs'), 'Abschnitt'); ok(/Zwift races?/.test(zrBox(a, 'fx-zwrs')) && /thursdays, 40 min, until|Thursdays, 40 min/i.test(zrBox(a, 'fx-zwrs')) === false, 'einzelnes Rennen mit Datum');
  zrBtn(a, '#fx-zwrs', 'Add Zwift race').click(); rein(zrBox(a, 'fx-zwrs'), 'Formular einmalig'); a.$("zwrNeuSet('zrep', 'week', 1)"); a.$("zwrNeuSet('zwd', 6, 1)"); rein(zrBox(a, 'fx-zwrs'), 'Formular Serie mit Warnzeile'); eq(zrBox(a, 'zwrLongW'), 'Your long ride is on Sundays. Better choose another day.');
  zrBtn(a, ZR_FORM, 'Continue').click(); rein(a.$('zwrMsg') ? zrBox(a, 'fx-zwrs') : '', 'Fehlermeldung'); ok(/duration/i.test(zrBox(a, 'fx-zwrs')), 'Meldung zur Dauer auf Englisch: ' + zrBox(a, 'fx-zwrs').slice(-300));
  a.$("zwrNeuSet('zwd', 1); zwrNeuSet('zmin', '40'); zwrNeuSet('zto', '2027-04-30', 1); zwrNeuGo()"); const v = zrBox(a, 'fx-zwrs'); ok(/How your plan changes|changes/.test(v) && /Week 17/.test(v), v.slice(0, 400)); rein(v.replace(/Week \d+ \(from [^)]*\)(?: \| [^|]*){0,4}/g, ''), 'Vorschlag (ohne die Namen der Einheiten)');
  zrBtn(a, ZR_FORM, 'Adjust plan').click(); const l = zrBox(a, 'fx-zwrs'); ok(/Tuesdays, 40 min, until/i.test(l), 'Serienzeile: ' + l.slice(0, 300)); rein(l, 'Liste mit Serie');
  ok(/\d+ Zwift races planned/.test(a.page('event')), 'Zeile „Season and events“'); a.noErrors();
  /* alle Abraten-Sätze, Zeilen und Hinweise haben eine Übersetzung */
  const S = ['Ersetzt deine VO2max-Einheit.', 'Ersetzt deine VO2max-Einheit am Dienstag.', 'Ersetzt deine Schwellen-Einheit am Donnerstag.', 'Ersetzt deine Sweet-Spot-Einheit am Freitag.', 'Diese Woche: Rennen statt zwei harter Einheiten.', 'Der Long Ride entfällt diese Woche.', 'Ruhetag, weil am Samstag dein Zwift-Rennen ist.', 'Locker, weil am Mittwoch dein Zwift-Rennen ist.',
    'Vom Donnerstag verlegt, weil am Mittwoch dein Zwift-Rennen ist.', 'Nach dem Rennen gestern ohne hartes Finale fahren.', 'Konstant locker in Zone 2, das harte Finale entfällt heute.', 'Gekürzt, weil das Zwift-Rennen die Woche härter macht.', 'Sonntags steht dein Long Ride.', 'Long Ride behalten', 'Rennen fahren', 'Rennen auslassen', 'Trotzdem fahren', 'Rennen absagen', 'Stattdessen Zwift-Rennen',
    'Das Rennen steht im Plan. Der Long Ride entfällt diese Woche.', 'Das Rennen steht im Plan.', 'Zwift-Rennen ausgelassen', 'Die Dauer passt. Ein- und Ausfahren zählen nur, wenn sie mit aufgezeichnet sind.', 'Ein Rennen ersetzt eine harte Einheit der Woche.', 'In den nächsten Wochen ist keine harte Einheit geplant. Ein Rennen kommt obendrauf.', 'Bitte die Dauer des Rennens eingeben (15 bis 90 Min.).', 'Bitte ein Datum ab morgen wählen.',
    'Bitte wählen, bis wann du die Rennen fährst.', 'An diesem Tag ist schon ein Event eingetragen.', 'In diesem Zeitraum liegt kein freier Renntag vor deinem Saisonhöhepunkt.', 'In diesem Zeitraum liegt kein freier Renntag vor dem Planende.', '15 Min. einfahren, 40 Min. Rennen, 10 Min. ausfahren.', 'Ventilator an, Flasche bereit.', 'Statt „VO2max 4×4“ steht jetzt ein Zwift-Rennen im Plan.', 'Am Dienstag steht wieder „VO2max 4×4“ im Plan.',
    'Du fährst Zwift-Rennen? Trag sie unter „Saison und Events“ ein, einmalig oder als Serie. Jedes Rennen ersetzt eine harte Einheit der Woche.', 'Du fährst Zwift-Rennen? Trag sie unter „Saison und Events“ ein, einmalig oder als Serie. In den nächsten Wochen ist keine harte Einheit geplant. Ein Rennen kommt obendrauf.', 'Zwift-Rennen eintragen', 'Zwift-Rennen im Plan', ...Object.values(ZR_RAT), 'Vom Donnerstag verlegt.', 'Block behalten', 'Das Rennen steht im Plan. Der Wochenend-Block entfällt diese Woche.', 'Zwift-Rennen entfernen', 'Dauer des Rennens (Min.)', 'Der Long Ride bleibt im Plan, bis du dich in der Rennwoche entscheidest.', 'Eintragen'];
  const fehlt = S.filter(s => { const e = a.w.trText(s); return e === s || DE.test(e.replace(/VO2max|Sweet Spot|Long Ride|Zwift/g, '')); }); eq(fehlt, [], 'Sätze ohne vollständige Übersetzung');
});

/* ---------- 15. Datenschutz und Coach ---------- */
test('KI-Pakete am Renntag: kein Gewicht, kein W/kg, keine Zwift-Kategorie, kein Name des Rennens; Zwift-Rennen steht nicht in der Eventliste', async () => {
  const a = await zrApp({...ZR_D, weight:73.4}); await zrGeh(a, [{w:18, wd:2}], 18, zrTag(18, 2)); a.$("S.coach = {on:true, name:'Alex', ton:'kumpel', kiOn:true, wuKi:true, team:'Rot-Weiss-2027'}; save(); render()");
  const ki = a.$('JSON.stringify(coPackKI())'), wu = a.$("JSON.stringify(coWuPaket('Kann ich heute das Rennen fahren?'))"); ok(ki.length > 50 && wu.length > 200, 'Pakete gebaut'); ok(!/Zwift/i.test(ki + wu.replace('Kann ich heute das Rennen fahren?', '')), 'das Wort „Zwift“ steht in keinem Paket');
  for (const [nm, t] of [['Spruch (v3)', ki], ['Wunsch (w4)', wu]]) { ok(!/gewicht|weight|w\/kg|wkg|wattProKg|kategorie|category|"kat"/i.test(t), nm + ': Feld mit Gewicht, W/kg oder Kategorie'); ok(!/73[.,]4|3[.,]5[0-9]?\s*W/.test(t), nm + ': Gewichtswert im Paket'); }
  /* Die Eventliste geht nur bei einer Termin- oder Eventfrage mit: dann ohne das Zwift-Rennen */
  const FR = 'Kann ich mein Rennen verschieben?'; eq(zrJ(a, `(coWuPaket(${JSON.stringify(FR)}).events || []).map(e => e.id)`), ['haupt'], 'nur das Straßenevent in der Eventliste'); ok(!('events' in zrJ(a, "coWuPaket('Wie war meine Woche?')")), 'ohne Eventfrage keine Eventliste');
  const tg = zrJ(a, `coWuPaket(${JSON.stringify(FR)}).tage[2]`); eq([tg.titel, tg.art, tg.min], ['Event', 'event', 65], 'Renntag trägt nur das feste Wort'); eq(zrJ(a, 'coPackKI().einheit'), {titel:'Event', art:'event'});
  ok(!a.$('coKiNamen()').includes('Zwift-Rennen'), 'der feste Name „Zwift-Rennen“ gilt nicht als Eventname'); a.noErrors();
});

test('Coach am Renntag: Das Rennen findet auf der Rolle statt, Wetterregeln für draußen (Sturm, Kälte) greifen nicht', async () => {
  const a = await zrApp(); await zrGeh(a, [{w:18, wd:2}], 18, zrTag(18, 2)); a.$("S.coach = {on:true, name:'Alex', ton:'kumpel'}; save(); render()");
  eq(a.$('coPack().einheit.titel'), 'Zwift-Rennen'); eq(a.$('coPack().einheit.draussen'), false, 'Zwift-Rennen gilt nicht als Einheit im Freien (coPack, 48a-coach-paket.js)');
  const regel = wx => a.$(`(() => { const pk = coPack(); pk.wetter = ${JSON.stringify(wx)}; pk._i.wxOk = true; return coRule(pk).id; })()`);
  ok(regel({src:'api', boeen:75, gewitter:true, gefuehlt:12}) !== 'R3', 'Sturmwarnung (R3) am Zwift-Renntag'); ok(regel({src:'api', gefuehlt:1, nass:true}) !== 'R9', 'Kältehinweis (R9) am Zwift-Renntag'); a.noErrors();
});

/* ---------- 16. Darstellung ---------- */
test('375 pt: Eingabe, Vorschlag, Abraten-Kasten, Liste und Fenster ohne Überlauf; Tippflächen mindestens 44 pt; SVG statt Emoji; dunkel lesbar', async () => {
  const a = await zrApp(); await zrGeh(a, [{w:16, wd:3}, {w:17, wd:1, ser:'s1'}, {w:18, wd:1, ser:'s1'}], 16, zrTag(16, 3)); a.f.style.width = '375px'; a.f.parentNode.style.width = '375px';
  try {
    ok(await a.wenn(() => a.w.innerWidth === 375), 'Breite 375');
    const mass = (sel, wo) => { const D = a.w.document, E = [...D.querySelectorAll(sel)]; ok(E.length > 0, wo + ': Bereich fehlt (' + sel + ')'); ok(D.documentElement.scrollWidth <= 375, wo + ': Seite läuft über: ' + D.documentElement.scrollWidth);
      E.forEach(e => { const r = e.getBoundingClientRect(); ok(r.right <= 375.5 && r.left >= -.5, `${wo}: ${sel} ragt hinaus (${Math.round(r.left)}–${Math.round(r.right)})`); ok(e.scrollWidth <= e.clientWidth + 1, `${wo}: Inhalt breiter als der Bereich (${e.scrollWidth} > ${e.clientWidth})`);
        [...e.querySelectorAll('button, select, input')].forEach(b => { const q = b.getBoundingClientRect(); if (!q.width && !q.height) return; ok(q.height >= 43.5 && q.width >= 43.5, `${wo}: Tippfläche „${(b.getAttribute('aria-label') || b.textContent || b.type).trim().slice(0, 30)}“ ${Math.round(q.width)}×${Math.round(q.height)}`); ok(q.right <= 375.5, `${wo}: „${b.textContent.trim().slice(0, 30)}“ ragt hinaus`); });
        ok(!/\p{Extended_Pictographic}/u.test(e.textContent.replace(/[✓›‹▾–]/g, '')), wo + ': Emoji im Text'); }); };
    for (const dunkel of [false, true]) { a.$(`S.theme = '${dunkel ? 'dark' : 'light'}'; save(); render()`); const wo = t => t + (dunkel ? ' (dunkel)' : '');
      a.page('week'); mass('#fx-zwr', wo('Kasten Woche')); a.page(null); mass('#fx-zwrh', wo('Kasten Heute'));
      a.page('ev-subs'); mass('#fx-zwrs', wo('Abschnitt mit Liste')); ok(a.w.document.querySelector('#fx-zwrs svg'), 'Symbol als SVG');
      zrBtn(a, '#fx-zwrs', 'Zwift-Rennen hinzufügen').click(); mass(ZR_FORM, wo('Formular einmalig')); a.$("zwrNeuSet('zrep', 'week', 1)"); a.$("zwrNeuSet('zwd', 6, 1)"); mass(ZR_FORM, wo('Formular Serie mit Warnzeile'));
      zrBtn(a, ZR_FORM, 'Weiter').click(); mass(ZR_FORM, wo('Formular mit Meldung')); a.$("zwrNeuSet('zwd', 2); zwrNeuSet('zmin', '40'); zwrNeuSet('zto', '2027-05-30', 1); zwrNeuGo()"); mass(ZR_FORM, wo('Vorschlag')); a.w.zwrZu();
      a.page('week'); a.$('goWeek(18)'); const i = a.$('viewPlan.findIndex(x => zwrStattOk(x))'); a.$('goWeek(S.wk)'); a.page('week'); const j = a.$('S.plan.findIndex((x, k) => k >= todayIdx() && zwrStattOk(x))');
      if (j >= 0) { a.w.zwrStattOpen(j); mass('.exov .exbox', wo('Fenster spontan')); a.w.zwrStattClose(); } else ok(i >= -1, 'keine harte Einheit mehr in dieser Woche'); }
    /* Kontrast des Kastens: dunkle Schrift auf hellem Gelb, in beiden Farbschemata */
    a.page('week'); const k = a.w.document.querySelector('#fx-zwr > div'), cs = a.w.getComputedStyle(k), lum = c => { const m = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(v => { v = v / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
    const L1 = lum(cs.backgroundColor), L2 = lum(a.w.getComputedStyle(k.querySelector('p')).color), kt = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); ok(kt >= 4.5, 'Kontrast im Abraten-Kasten (dunkel): ' + kt.toFixed(1) + ' (' + cs.backgroundColor + ' / ' + a.w.getComputedStyle(k.querySelector('p')).color + ')');
  } finally { a.f.style.width = ''; if (a.f.parentNode) a.f.parentNode.style.width = ''; }
  a.noErrors();
});

/* ---------- 17. Korrekturrunde 2: neue Gründe, laufende Woche, Wochenend-Block, Nachbarwoche ---------- */
const zrKasten = (tag, satz, knopf) => `Zwift-Rennen am ${tag} | ${satz} | ${knopf || 'Rennen auslassen'} | ${knopf ? 'Rennen fahren' : 'Trotzdem fahren'}`;

test('Abraten „mehr“: Fitness-Check-Woche (zwei harte Tage statt einem) und Rennen obendrauf in der laufenden Woche; keine „Ersetzt …“-Zeile; Auslassen und Rückgängig', async () => {
  const a = await zrApp(); eq(zrJ(a, 'zrWo([], 5)').sig, '- test60 base120 base105 - - long120', 'Woche 5 ohne Rennen: der Fitness-Check ist der einzige harte Tag');
  /* an jedem Wochentag bleibt der Check in der Woche, das Rennen ist der zweite harte Tag */
  for (const wd of [0, 1, 2, 3, 4, 5]) { const r = zrJ(a, `zrWo([{w:5, wd:${wd}}], 5)`); eq(r.grund, ['mehr'], 'Grund, Rennen an Tag ' + wd); eq(r.zw[wd].mehr, 2, 'mit Fitness-Check'); eq(r.zeile[wd], '', 'keine „Ersetzt …“-Zeile'); eq(r.sig.split(' ').filter(x => x === 'test60').length, 1, 'Fitness-Check bleibt: ' + r.sig);
    eq(a.$(`(() => { const p = zrP([{w:5, wd:${wd}}]), P = genWeek(p, 5); return zwrRatTxt('mehr', P[${wd}], false); })()`), ZR_RAT.mehrT, 'Satz'); }
  eq(zrJ(a, 'zrWo([{w:5, wd:3}], 5)').sig, '- test60 base120 ZW65 - - long120', 'Rennen am Donnerstag');
  await zrGeh(a, [{w:5, wd:3}], 5, zrTag(5, 0)); eq(zrPlanSig(a), '- test60 base120 ZW65 - - long120'); eq(zrBox(a, 'fx-zwr'), zrKasten('Donnerstag', ZR_RAT.mehrT), 'Kasten'); ok(!/Ersetzt/.test(a.det(3).innerText), 'Tageskarte ohne „Ersetzt …“');
  zrBtn(a, '#fx-zwr', 'Rennen auslassen').click(); eq(zrPlanSig(a), '- test60 base120 base105 - - long120', 'Woche wie ohne Rennen'); eq(zrBox(a, 'fx-zwr'), ''); a.noErrors();
  /* laufende Woche: Beide harten Einheiten sind gefahren, ein Rennen am Samstag kommt obendrauf */
  const b = await zrApp(); await zrGeh(b, [], 18, zrTag(18, 4)); b.$('S.done[1] = true; S.done[3] = true; save(); render()'); const st = () => b.$('JSON.stringify([S.p, S.d, S.plan])'), s0 = st();
  b.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('date', '2027-03-13', 1); zwrNeuGo()"); eq(zrJ(b, 'zwrProp.weeks.map(w => [w.w, w.ex])'), [[18, ['Sa: frei → Zwift-Rennen (1:05 Std.)', 'So: Long Ride mit hartem Finale (3 Std.) → Long Ride (3 Std.)']]], 'Vorschlag nennt nur Tage ab morgen');
  b.w.zwrPropGo(); eq(zrPlanSig(b), '- vo253 base120 sst97 - ZW65 long180', 'gefahrene Einheiten bleiben'); eq(zrJ(b, 'S.plan[5].zw'), {min:40, zf:'krit', last:1, mehr:1}, 'ein harter Tag mehr und (gefahrene Tage werden nicht gekürzt) über +10 %; gezeigt wird „mehr“'); eq(b.$('zwrErsTxt(S.plan[5])'), '', 'ersetzt wird nichts');
  b.page('week'); eq(zrBox(b, 'fx-zwr'), zrKasten('Samstag', ZR_RAT.mehr), 'Kasten'); ok(!/Ersetzt/.test(b.det(5).innerText), 'Tageskarte ohne „Ersetzt …“'); b.w.evUndoGo(); eq(st(), s0, 'Rückgängig bytegleich'); b.noErrors();
});

test('Abraten „ruhe“: Mit dem Rennen bleibt weniger als das Ruhetag-Minimum (Pendler ab 50, zwei Ruhetage); Kasten mit Wortlaut', async () => {
  const a = await zrApp({...ZR_PEND, birthYear:1970}); eq(a.$('Math.max(1, rdMinOf(S.p, 2))'), 2, 'ab 50: mindestens zwei Ruhetage');
  const o = zrJ(a, 'zrWo([], 2)'), r = zrJ(a, 'zrWo([{w:2, wd:0}], 2)'), frei = s => s.split(' ').filter(x => x === '-').length;
  eq([o.sig, r.sig], ['- com88 com80 com80 com80 - long135', 'ZW65 com80 com80 com80 com80 - long135'], 'Rennen am freien Montag, der Pendeltag bleibt Fahrtag'); eq([frei(o.sig), frei(r.sig)], [2, 1], 'Ruhetage'); eq(r.grund, ['ruhe']);
  eq(r.zeile[0], 'Ersetzt deine Sweet-Spot-Einheit am Dienstag.', 'ersetzt wird trotzdem'); eq(zrJ(a, 'zrWo([{w:2, wd:5}], 2)').grund, ['ruhe'], 'auch am freien Samstag');
  await zrGeh(a, [{w:2, wd:0}], 2, zrTag(2, 0)); eq(zrBox(a, 'fx-zwr'), zrKasten('Montag', ZR_RAT.ruhe), 'Kasten Woche'); a.page(null); eq(zrBox(a, 'fx-zwrh'), zrKasten('Montag', ZR_RAT.ruhe), 'Kasten Heute'); a.noErrors();
  /* Gegenprobe unter 50 (ein Ruhetag genügt): derselbe Fall ist kein „ruhe“ */
  const b = await zrApp(ZR_PEND); eq(b.$('Math.max(1, rdMinOf(S.p, 2))'), 1); ok(zrJ(b, 'zrWo([{w:2, wd:0}], 2)').grund[0] !== 'ruhe', 'unter 50 kein „ruhe“'); b.noErrors();
});

test('Laufende Woche: heute VO2max, Rennen morgen: die heutige Einheit bleibt, ersetzt wird die Sweet-Spot-Einheit am Donnerstag; Abraten „vor“ vor und am Renntag', async () => {
  const a = await zrApp(); await zrGeh(a, [], 18, zrTag(18, 1)); eq(zrPlanSig(a), '- vo253 base120 sst97 - - long180f', 'Dienstag, VO2max steht heute an'); const heute = a.$('JSON.stringify(S.plan.slice(0, 2))'), st = () => a.$('JSON.stringify([S.p, S.d, S.plan])'), s0 = st();
  a.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('date', '2027-03-10', 1); zwrNeuGo()");
  const ex = zrJ(a, 'zwrProp.weeks.map(w => [w.w, w.ex])'); eq(ex.length, 1); eq(ex[0][0], 18); ok(ex[0][1].length === 2 && /^Mi: .+ → Zwift-Rennen \(1:05 Std\.\)$/.test(ex[0][1][0]) && /^Do: Sweet Spot .+ → Grundlage Z2 \(1:15 Std\.\)$/.test(ex[0][1][1]), 'Vorschlag: nur Mittwoch und Donnerstag: ' + ex[0][1].join(' / '));
  a.w.zwrPropGo(); eq(zrPlanSig(a), '- vo253 ZW65 base75 - - long180f', 'Di VO2max · Mi Rennen · Do Grundlage 75'); eq(a.$('JSON.stringify(S.plan.slice(0, 2))'), heute, 'heute und gestern unverändert');
  eq(zrJ(a, 'S.plan[2].zw'), {min:40, zf:'krit', ers:{st:'sst', d:3}, vor:1}); eq(a.$('zwrErsTxt(S.plan[2])'), 'Ersetzt deine Sweet-Spot-Einheit am Donnerstag.'); eq(a.$('S.plan[3].tip'), 'Locker, weil am Mittwoch dein Zwift-Rennen ist.');
  a.page('week'); ok(a.det(2).innerText.replace(/\s*\n+\s*/g, ' | ').startsWith('Mittwoch | Zwift-Rennen | Ersetzt deine Sweet-Spot-Einheit am Donnerstag. | 1:05 Std.'), 'Tageskarte');
  eq(zrBox(a, 'fx-zwr'), zrKasten('Mittwoch', ZR_RAT.vor), 'Kasten am Vortag'); a.page(null); eq(zrBox(a, 'fx-zwrh'), '', 'Heute: erst am Renntag');
  a.setNow(zrTag(18, 2)); a.w.render(); a.page('week'); eq(zrBox(a, 'fx-zwr'), zrKasten('Mittwoch', ZR_RAT.vorH), 'Kasten am Renntag'); a.page(null); eq(zrBox(a, 'fx-zwrh'), zrKasten('Mittwoch', ZR_RAT.vorH), 'Heute am Renntag');
  a.page('week'); zrBtn(a, '#fx-zwr', 'Rennen auslassen').click(); eq(zrPlanSig(a), '- vo253 base120 sst97 - - long180f', 'Auslassen: Woche wie ohne Rennen'); a.noErrors();
  /* Rückgängig des Vorschlags */
  const b = await zrApp(); await zrGeh(b, [], 18, zrTag(18, 1)); const t0 = b.$('JSON.stringify([S.p, S.d, S.plan])'); b.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('date', '2027-03-10', 1); zwrNeuGo(); zwrPropGo()"); ok(b.$('!!S.plan[2].zw')); b.w.evUndoGo(); eq(b.$('JSON.stringify([S.p, S.d, S.plan])'), t0, 'Rückgängig bytegleich'); b.noErrors();
  /* erledigte Einheit: Dienstag gefahren, heute Mittwoch, Rennen am Samstag ersetzt die kommende Sweet-Spot-Einheit, nicht die erledigte VO2max */
  const c = await zrApp(); await zrGeh(c, [], 18, zrTag(18, 2)); c.$('S.done[1] = true; save(); render()'); const vor = c.$('JSON.stringify(S.plan.slice(0, 3))');
  c.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('date', '2027-03-13', 1); zwrNeuGo(); zwrPropGo()"); eq(zrPlanSig(c), '- vo253 base120 - - ZW65 long180'); eq(zrJ(c, 'S.plan[5].zw.ers'), {st:'sst', d:3}); eq(c.$('JSON.stringify(S.plan.slice(0, 3))'), vor, 'Tage bis heute unverändert'); c.page('week'); eq(zrBox(c, 'fx-zwr'), '', 'kein Abraten'); c.noErrors();
});

test('Laufende Woche, an jedem Tag: Ein neues Rennen ändert nie heute oder Vergangenes und nennt nie eine Einheit von heute, davor oder eine erledigte als ersetzt; Rückgängig bytegleich', async () => {
  const a = await zrApp(); await zrGeh(a, [], 18, zrTag(18, 0)); let n = 0; const st = () => a.$('JSON.stringify([S.p, S.d, S.plan])');
  for (let t = 0; t <= 4; t++) { a.setNow(zrTag(18, t)); a.w.render(); a.page('week'); eq(zrJ(a, '[S.wk, todayIdx()]'), [18, t]);
    for (let r = t + 1; r <= 5; r++) { const s0 = st(), fest = a.$(`JSON.stringify(S.plan.slice(0, ${t} + 1))`), zf = (t + r) % 2 ? 'berg' : 'krit', wo = `heute ${t}, Rennen an Tag ${r}`;
      a.$(`zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('zf', '${zf}'); zwrNeuSet('date', addD(S.p.start, 17 * 7 + ${r}), 1); zwrNeuGo()`); ok(a.$('!!zwrProp'), wo + ': Vorschlag: ' + a.$('zwrMsg'));
      const tage = zrJ(a, 'zwrProp.weeks.filter(w => w.w === 18).flatMap(w => w.ex.map(x => SD.indexOf(x.slice(0, 2))))'); ok(tage.length > 0 && tage.every(j => j > t), wo + ': Vorschlag nennt nur Tage ab morgen: ' + tage);
      a.w.zwrPropGo(); const z = zrJ(a, `S.plan[${r}].zw || null`); ok(z, wo + ': Rennen steht im Plan'); eq(a.$(`JSON.stringify(S.plan.slice(0, ${t} + 1))`), fest, wo + ': heute und Vergangenes unverändert');
      ok(!z.ers || z.ers.d > t, wo + ': ersetzt Tag ' + (z.ers && z.ers.d)); a.w.evUndoGo(); eq(st(), s0, wo + ': Rückgängig bytegleich'); n++; } }
  eq(n, 15, 'Fälle');
  /* erledigt im Voraus: Donnerstag (Sweet Spot) schon gefahren, heute Montag, ein Bergrennen am Samstag nimmt deshalb die VO2max-Einheit */
  a.setNow(zrTag(18, 0)); a.w.render(); a.$('S.done[3] = true; save(); render()'); const don = a.$('JSON.stringify(S.plan[3])');
  a.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('zf', 'berg'); zwrNeuSet('date', '2027-03-13', 1); zwrNeuGo(); zwrPropGo()"); eq(zrJ(a, 'S.plan[5].zw.ers'), {st:'vo2', d:1}, 'erledigte Sweet-Spot-Einheit wird nicht ersetzt'); eq(a.$('JSON.stringify(S.plan[3])'), don, 'erledigte Einheit unverändert');
  /* ohne laufende Woche (Rechnung über den ganzen Plan) ersetzt dasselbe Bergrennen die Sweet-Spot-Einheit */
  eq(zrJ(a, "genWeek(zrP([]), 18)[5].zw.ers"), {st:'sst', d:3}); a.noErrors();
});

/* Offener Befund (Stand Korrekturrunde 2, an den Entwickler gemeldet): zwrLast (43g-zwift-rennen.js) kürzt in der laufenden Woche auch Grundlage an Tagen,
   die feststehen (heute, vergangen). Die Rechnung bleibt so unter +10 %, die echte Woche nicht, und der Grund „last“ fehlt. */
test('Laufende Woche: Belastet das neue Rennen die Woche um mehr als 10 %, steht ein Abraten-Hinweis da, auch wenn nur noch vergangene Tage kürzbar wären', async () => {
  /* Woche 13 (8 Std.): Di Fitness-Check, Mi Grundlage 120, Do Sweet Spot. Heute Mittwoch, 90-Min.-Rennen am Donnerstag */
  const a = await zrApp(); await zrGeh(a, [], 13, zrTag(13, 2)); const T0 = a.$('zrT(S.plan)'), sig0 = zrPlanSig(a); eq(sig0, '- test60 base120 sst81 - - long165f');
  a.$("zwrNeuOpen(); zwrNeuSet('zmin', '90'); zwrNeuSet('date', '2027-02-04', 1); zwrNeuGo(); zwrPropGo()"); const T1 = a.$('zrT(S.plan)'); eq(zrPlanSig(a), '- test60 base120 ZW115 - - long165f', 'Mittwoch (heute) bleibt 120 Min.');
  ok(T1 > T0 * 1.1, `Woche mit Rennen über +10 %: ${T0} > ${T1}`); a.page('week');
  ok(zrBox(a, 'fx-zwr') !== '', `Woche ${sig0} (TSS ${T0}) wird mit Rennen ${zrPlanSig(a)} (TSS ${T1}, +${Math.round((T1 / T0 - 1) * 100)} %), aber es steht kein Abraten-Hinweis da; Kennzeichen des Rennens: ${a.$('JSON.stringify(S.plan[3].zw)')}`); a.noErrors();
});

test('Zweites Rennen in der Fitness-Check-Woche: Satz „Zweites Rennen diese Woche. Eines reicht. Der Fitness-Check entfällt dann.“; ohne Check-Woche ohne den Zusatz', async () => {
  const a = await zrApp(), T = (subs, w) => a.$(`(() => { const p = zrP(${JSON.stringify(subs)}), P = genWeek(p, ${w}), s = p.subs.filter(zwrIs)[1], i = ((absDay(p, s.date) % 7) + 7) % 7, k = zwrGrund(p, ${w}, s, P[i]); return k + ': ' + zwrRatTxt(k, P[i], false) + ' | ' + zrSig(P); })()`);
  eq(zrJ(a, 'zrWo([], 13)').sig, '- test60 base120 sst81 - - long165f', 'Woche 13 ohne Rennen');
  eq(T([{w:13, wd:1}, {w:13, wd:4}], 13), `zwei: ${ZR_RAT.zwei} ${ZR_RAT.kt} | - ZW65 base120 - ZW65 - long165f`, 'Dienstag und Freitag: kein Platz mehr für den Check');
  eq(T([{w:18, wd:1}, {w:18, wd:3}], 18), `zwei: ${ZR_RAT.zwei} | - ZW65 base120 ZW65 - - long180f`, 'Woche ohne Check');
  /* ein einzelnes Rennen verdrängt den Check nicht */
  for (const wd of [0, 1, 2, 3, 4, 5]) ok(zrJ(a, `zrWo([{w:13, wd:${wd}}], 13)`).sig.includes('test60'), 'Check bleibt bei einem Rennen an Tag ' + wd);
  await zrGeh(a, [{w:13, wd:1}, {w:13, wd:4}], 13, zrTag(13, 2)); eq(zrPlanSig(a), '- ZW65 base120 - ZW65 - long165f'); eq(zrBox(a, 'fx-zwr'), zrKasten('Freitag', ZR_RAT.zwei + ' ' + ZR_RAT.kt), 'Kasten');
  /* „Rennen auslassen“ holt den Check zurück */
  zrBtn(a, '#fx-zwr', 'Rennen auslassen').click(); ok(zrPlanSig(a).includes('test60') || a.$("genWeek(S.p, 13).some(x => x.t === 'test')"), 'ohne das zweite Rennen hat die Woche wieder Platz für den Check: ' + zrPlanSig(a)); eq(zrBox(a, 'fx-zwr'), ''); a.noErrors();
});

test('Rennen am Long-Ride-Tag der Nachbarwoche verschiebt den Fitness-Check nicht, solange es nicht eingeplant ist; nach „Rennen fahren“ hält der Check Abstand (ab 50)', async () => {
  const a = await zrApp({...ZR_D, birthYear:1974}); eq(a.$('zwrGap(S.p)'), 2);
  const r = zrJ(a, `(() => { const J = JSON.stringify, test = x => x.t === 'test' && x.m > 0, out = []; for (const w of testWeeks(S.p)) { const O = genWeek(zrP([]), w), p = zrP([{w:w - 1, wd:6}]), q = zrP([{w:w - 1, wd:6}]); q.zwOk = {[q.subs.find(zwrIs).date]:1};
    out.push({w, gleich:J(genWeek(p, w)) === J(O), vorGleich:J(genWeek(p, w - 1)) === J(genWeek(zrP([]), w - 1)), tO:O.findIndex(test), tQ:genWeek(q, w).findIndex(test), imPlan:!!genWeek(q, w - 1)[6].zw, nichtImPlan:!genWeek(p, w - 1).some(x => x.zw)}); } return out; })()`);
  eq(r.map(x => x.w), [4, 10, 16, 22, 28], 'Check-Wochen');
  for (const x of r) { ok(x.nichtImPlan && x.gleich && x.vorGleich, `Woche ${x.w}: Rennen am Sonntag davor ist nicht eingeplant, beide Wochen bleiben bytegleich`); eq(x.tO, 1, `Woche ${x.w}: Check am Dienstag`);
    ok(x.imPlan && x.tQ >= 2, `Woche ${x.w}: nach „Rennen fahren“ liegt der Check mindestens drei Tage nach dem Rennen (Tag ${x.tQ})`); }
  a.noErrors();
});

test('Wochenend-Block: Rennen Montag bis Freitag lässt den Block stehen; Samstag und Sonntag erst nach „Rennen fahren“ (Kasten mit „Block behalten“)', async () => {
  const a = await zrApp({...ZR_D, wkBlk:true}); eq(zrJ(a, 'blkWeeks(S.p)'), [23, 27, 29], 'Block-Wochen');
  const N = (subs, ok1) => zrJ(a, `(() => { const p = zrP(${JSON.stringify(subs)}); ${ok1 ? 'p.zwOk = {[p.subs.find(zwrIs).date]:1};' : ''} const P = genWeek(p, 23), s = p.subs.find(zwrIs), i = s ? ((absDay(p, s.date) % 7) + 7) % 7 : 0; return {sig:zrSig(P), n5:P[5].n, n6:P[6].n, g:s ? zwrGrund(p, 23, s, P[i]) : '', txt:s ? zwrRatTxt(zwrGrund(p, 23, s, P[i]), P[i], false) : ''}; })()`);
  const o = N([]); eq([o.sig, o.n5, o.n6], ['- vo266 - sst97 - long240 base150', 'Wochenend-Block: langer Tag', 'Wochenend-Block: zweiter Tag'], 'Woche 23 ohne Rennen');
  for (const [wd, sig] of [[1, '- ZW65 - sst97 - long240 base150'], [3, '- vo266 - ZW65 - long240 base150'], [4, '- vo266 - - ZW65 long240 base150']]) { const r = N([{w:23, wd}]); eq([r.sig, r.n5, r.n6, r.g], [sig, o.n5, o.n6, ''], 'Rennen an Tag ' + wd + ': Block bleibt, kein Abraten'); }
  for (const wd of [5, 6]) { const r = N([{w:23, wd}]); eq([r.sig, r.n5, r.n6, r.g, r.txt], [o.sig, o.n5, o.n6, 'long', ZR_RAT.blk], 'Rennen an Tag ' + wd + ': nicht eingeplant'); }
  eq(N([{w:23, wd:5}], true).sig, '- - base120 sst97 - ZW65 long195', 'nach „Rennen fahren“ am Samstag'); eq(N([{w:23, wd:6}], true).sig, '- base66 base120 sst97 - - ZW65', 'nach „Rennen fahren“ am Sonntag');
  /* laufende Woche */
  await zrGeh(a, [{w:23, wd:5}], 23, zrTag(23, 0)); eq(zrPlanSig(a), o.sig, 'Block steht'); eq(zrBox(a, 'fx-zwr'), zrKasten('Samstag', ZR_RAT.blk, 'Block behalten'), 'Kasten'); a.page(null); eq(zrBox(a, 'fx-zwrh'), '', 'Heute: erst am Renntag'); a.page('week');
  zrBtn(a, '#fx-zwr', 'Rennen fahren').click(); eq(zrPlanSig(a), '- - base120 sst97 - ZW65 long195'); eq(zrJ(a, '[S.log[0].title, S.log[0].text]'), ['Samstag: Zwift-Rennen', 'Das Rennen steht im Plan. Der Wochenend-Block entfällt diese Woche.']); eq(zrBox(a, 'fx-zwr'), ''); ok(!a.$('S.plan.some(x => /^Wochenend-Block/.test(x.n))'), 'kein Block-Tag mehr'); a.noErrors();
  const b = await zrApp({...ZR_D, wkBlk:true}); await zrGeh(b, [{w:23, wd:6}], 23, zrTag(23, 6)); eq(zrBox(b, 'fx-zwr'), zrKasten('Sonntag', ZR_RAT.blk, 'Block behalten'), 'Sonntag'); b.page(null); eq(zrBox(b, 'fx-zwrh'), zrKasten('Sonntag', ZR_RAT.blk, 'Block behalten'), 'Heute am Renntag'); b.page('week');
  const v = b.$('JSON.stringify(S.plan)'); zrBtn(b, '#fx-zwr', 'Block behalten').click(); eq(b.$('JSON.stringify(S.plan)'), v, 'Woche unverändert'); eq(b.$('S.p.subs[0].aus'), 1); eq(zrBox(b, 'fx-zwr'), ''); b.noErrors();
  const c = await zrApp({...ZR_D, wkBlk:true}); await zrGeh(c, [{w:23, wd:3}], 23, zrTag(23, 0)); eq(zrPlanSig(c), '- vo266 - ZW65 - long240 base150', 'Rennen am Donnerstag, Block bleibt'); eq(zrBox(c, 'fx-zwr'), '', 'kein Kasten'); c.noErrors();
});

test('Long-Ride-Tag, Entscheidung am Montag: „Rennen fahren“ ersetzt die VO2max-Einheit und den Long Ride; „Vom Donnerstag verlegt.“ im Kopf der verlegten Einheit (DE und EN)', async () => {
  const a = await zrApp(); await zrGeh(a, [{w:18, wd:6}], 18, zrTag(18, 0)); eq(zrBox(a, 'fx-zwr'), zrKasten('Sonntag', ZR_RAT.long, 'Long Ride behalten')); zrBtn(a, '#fx-zwr', 'Rennen fahren').click();
  eq(zrPlanSig(a), '- base53 base120 sst97 - - ZW65', 'Rennen statt Long Ride, VO2max wird locker'); eq(a.$('zwrErsTxt(S.plan[6])'), 'Ersetzt deine VO2max-Einheit am Dienstag. Der Long Ride entfällt diese Woche.'); ok(a.det(6).innerText.includes('Ersetzt deine VO2max-Einheit am Dienstag. Der Long Ride entfällt diese Woche.'), 'Zeile in der Tageskarte'); a.noErrors();
  /* verlegte Einheit: Rennen am Mittwoch, Sweet Spot wandert von Donnerstag auf Freitag */
  const b = await zrApp(); await zrGeh(b, [{w:18, wd:2}], 18, zrTag(18, 0)); eq(zrPlanSig(b), '- base53 ZW65 - sst97 - long180f'); const kopf = i => b.det(i).innerText.replace(/\s*\n+\s*/g, ' | ');
  ok(new RegExp('^Freitag \\| Sweet Spot [^|]+ \\| Vom Donnerstag verlegt\\. \\| 1:37 Std\\.').test(kopf(4)), 'Kopf der verlegten Einheit: ' + kopf(4).slice(0, 120)); eq(zrJ(b, '[S.plan[4].zwV, S.plan[4].zwM]'), [3, 'z0']);
  for (const i of [1, 2, 6]) ok(!/verlegt\./.test(kopf(i).slice(0, 160)), 'Tag ' + i + ' ohne „verlegt“'); ok(/Vom Donnerstag verlegt, weil am Mittwoch dein Zwift-Rennen ist\.$/.test(b.$('S.plan[4].tip')), 'Tipp nennt den Grund');
  await b.en(); b.page('week'); ok(/^Friday \| Sweet Spot [^|]+ \| Moved from Thursday\. \| 1:37 h/.test(kopf(4)), 'Englisch: ' + kopf(4).slice(0, 120)); b.noErrors();
});

test('Caden am Renntag: Kernsatz „Heute ist dein Zwift-Rennen.“; rät die App ab, steht kein Event-Satz da und der Tag gilt nicht als Eventtag', async () => {
  const kern = a => { const e = a.w.document.getElementById('fx-cokern'); return e ? e.innerText.trim() : ''; }, lage = a => a.$("(() => { const pk = coPack(), r = coRule(pk); return r.id + '/' + coKernLage(pk, r) + '/' + !!pk._i.evDay; })()");
  const a = await zrApp(); await zrGeh(a, [{w:18, wd:2}], 18, zrTag(18, 2)); a.$("S.coach = {on:true, name:'Alex', ton:'kumpel'}; save(); render()"); a.page(null);
  eq(kern(a), 'Heute ist dein Zwift-Rennen.', 'Kernsatz'); eq(lage(a), 'EV/evZw/true'); eq(zrBox(a, 'fx-zwrh'), '', 'kein Abraten'); await a.en(); a.page(null); eq(kern(a), 'Today is your Zwift race.', 'Englisch'); a.noErrors();
  /* Erholungswoche: Die App rät ab */
  const b = await zrApp(); await zrGeh(b, [{w:16, wd:2}], 16, zrTag(16, 2)); b.$("S.coach = {on:true, name:'Alex', ton:'kumpel'}; save(); render()"); b.page(null);
  eq(zrBox(b, 'fx-zwrh'), zrKasten('Mittwoch', ZR_RAT.rec), 'Kasten auf Heute'); ok(kern(b) && !/Zwift-Rennen|Event|Rennen/.test(kern(b)), 'kein Event-Satz: ' + kern(b)); ok(!/^EV\//.test(lage(b)) && /\/false$/.test(lage(b)), 'kein Eventtag: ' + lage(b));
  /* nach „Trotzdem fahren“ ist es wieder der Renntag */
  b.page('week'); zrBtn(b, '#fx-zwr', 'Trotzdem fahren').click(); b.page(null); eq(kern(b), 'Heute ist dein Zwift-Rennen.', 'nach „Trotzdem fahren“'); b.noErrors();
  /* Straßenevent am selben Plan: der übliche Satz bleibt */
  const c = await zrApp(ZR_D, {subs:[{name:'Frühjahrsrunde', date:'2027-03-10', prio:'C', dist:100, hm:900}]}); await zrGeh(c, [], 18, zrTag(18, 2)); c.$("S.coach = {on:true, name:'Alex', ton:'kumpel'}; save(); render()"); c.page(null); ok(kern(c) && kern(c) !== 'Heute ist dein Zwift-Rennen.', 'Straßenevent: ' + kern(c)); c.noErrors();
});

test('Englisch, Korrekturrunde 2: Wochenvergleich („from 15/02“, „52 min“, „1:05 h“), Fenster „Zwift race instead“, neue Abraten-Sätze, aria-pressed im Formular', async () => {
  const a = await zrApp(); await zrGeh(a, [], 13, zrTag(13, 2)); await a.en(); a.page('ev-subs');
  a.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('date', '2027-02-16', 1); zwrNeuGo()"); const v = zrBox(a, 'fx-zwrs');
  ok(/How your plan changes \| Only days from tomorrow change\. You can undo it\. \| Week 15 \(from 15\/02\) \| Tue: VO2max [^|]+ \(52 min\) → Zwift race \(1:05 h\) \| Adjust plan \| Cancel$/.test(v), v); ok(!/Min\.|Std\.|Woche|\(ab /.test(v), 'keine deutschen Einheiten: ' + v); a.w.zwrZu();
  /* Formular: gewählte Chips tragen aria-pressed (Rennform, Einmalig/Jede Woche) */
  a.w.zwrNeuOpen(); const gedr = () => [...a.w.document.querySelectorAll(ZR_FORM + ' button[aria-pressed="true"]')].map(b => b.textContent.trim()); eq(gedr(), ['Criterium / points race', 'One-off']); eq(a.w.document.querySelectorAll(ZR_FORM + ' button[aria-pressed]').length, 5);
  zrBtn(a, ZR_FORM, 'Team time trial').click(); zrBtn(a, ZR_FORM, 'Every week').click(); eq(gedr(), ['Team time trial', 'Every week']); a.w.zwrZu(); a.noErrors();
  /* Fenster an einer harten Einheit */
  const b = await zrApp(); await zrGeh(b, [], 18, zrTag(18, 0)); await b.en(); b.page('week'); ok(b.knopf(1, 'Zwift race'), 'Knopf „Zwift race“'); eq(b.det(1).querySelector('details.dadj > summary span.text-xs').textContent, 'Move, Shorten, Variation, Zwift race, Block day, Wellbeing', 'Untertitel');
  b.knopf(1, 'Zwift race').click(); const m = b.w.document.querySelector('.exov .exbox').innerText.replace(/\s*\n+\s*/g, ' | ');
  ok(/^Zwift race instead \| Replaces VO2max [^|]+ on Tuesday\. \| Race format \| Criterium \/ points race \| Hill climb \/ time trial \| Team time trial \| Race duration \(min\) \| 20 \| 30 \| 40 \| 60 \| 1:05 h · TSS ~83 \| Schedule \| Cancel$/.test(m), m); b.w.zwrStattClose(); b.noErrors();
  /* neue Sätze: übersetzt und ohne deutsche Wörter */
  const DE = /Rennen|Woche|Tag\b|harte|Einheit|Ruhetag|Gestern|Pause|entfällt|steht|Block\b.*behalten|weniger|geplant|fährst|wichtigsten|verlegt|Heute/;
  const fehlt = [ZR_RAT.mehr, ZR_RAT.mehrT, ZR_RAT.ruhe, ZR_RAT.vor, ZR_RAT.vorH, ZR_RAT.kt, ZR_RAT.blk, ZR_RAT.long, ZR_RAT.last, 'Block behalten', 'Vom Donnerstag verlegt.', 'Das Rennen steht im Plan. Der Wochenend-Block entfällt diese Woche.', 'Zwift-Rennen eintragen', 'Eintragen', 'Ersetzt deine VO2max-Einheit.', 'Ersetzt deine Sweet-Spot-Einheit.', 'Ersetzt deine Schwellen-Einheit.', 'Nach dem Rennen gestern ohne hartes Finale fahren.']
    .filter(s => { const e = b.w.trText(s); return e === s || DE.test(e.replace(/Fitness-Check|Long Ride|Zwift/g, '')); }); eq(fehlt, [], 'Sätze ohne vollständige Übersetzung');
});

/* ---------- 18. Sweep ---------- */
test('Sweep, acht Profile, ein Rennen an jedem Tag jeder Woche: kein harter Tag im Abstand; mehr harte Tage, weniger als das Ruhetag-Minimum oder TSS über +10 % nur mit Abraten-Grund; nicht eingeplante, ausgelassene und entfernte Rennen lassen den Plan bytegleich', async () => {
  const PROF = [['8 Std.', ZR_D], ['ab 50', {...ZR_D, birthYear:1970}], ['5 Std.', {...ZR_D, hours:5}], ['12 Std.', {...ZR_D, hours:12}], ['Pendler', ZR_PEND], ['Pendler ab 50', {...ZR_PEND, birthYear:1970}], ['Wochenend-Block', {...ZR_D, wkBlk:true}], ['Fitness ohne Event', {goal:'fitness', ftp:240, weight:75, hours:7}]];
  const alle = {}; let faelle = 0;
  for (const [nm, d] of PROF) {
    const a = await zrApp(d);
    const r = zrJ(a, `(() => { const p0 = zrP([]), W0 = zrAlle(p0), tot = W0.length, g = zwrGap(p0), J = JSON.stringify, S0 = W0.map(J), out = [], z = {n:0, im:0, gr:{}};
      const hart = x => !!x && x.m > 0 && (HARD.includes(x.t) || x.t === 'test' || x.t === 'race' || !!x.zw), hN = P => P.filter(hart).length, frei = P => P.filter(x => !(x && x.m > 0)).length, mk = (k, t) => { if (out.length < 10) out.push(k + ': ' + t); };
      /* Plan ohne Zwift-Einträge: ausgelassen, leere Felder, nach dem Planende */
      if (J(zrAlle(zrP([{w:3, wd:1, aus:1}, {w:8, wd:5, aus:1}], {zwOk:{}, zwSer:[]}))) !== J(W0)) mk('ausgelassene Rennen', 'Plan geändert');
      for (let w = 1; w <= tot; w++) for (let wd = 0; wd < 7; wd++) { const zf = (w + wd) % 2 ? 'berg' : 'krit', min = [20, 40, 60][(w + wd) % 3], p = zrP([{w, wd, zf, min}]), s = p.subs.find(zwrIs); if (s.date >= zwrEnde(p)) continue; z.n++;
        const A = W0[w - 1], B = genWeek(p, w), V = w > 1 ? genWeek(p, w - 1) : null, N = w < tot ? genWeek(p, w + 1) : null, r = B.findIndex(x => x && x.zw), tag = 'W' + w + ' ' + SD[wd] + ' ' + min + ' ' + zf + ': ' + zrSig(A) + ' => ' + zrSig(B);
        const gr = zwrGrund(p, w, s, B[r < 0 ? wd : r]) || '';
        if (r < 0) { if (J(B) !== S0[w - 1] || (V && J(V) !== S0[w - 2]) || (N && J(N) !== S0[w])) mk('nicht eingeplant, aber Plan geändert', tag + ' Grund ' + gr); continue; }
        z.im++; z.gr[gr || '-'] = (z.gr[gr || '-'] || 0) + 1; if (r !== wd) mk('Rennen an anderem Tag', tag);
        const F = [...(V || Array(7).fill(null)), ...B, ...(N || Array(7).fill(null))];
        for (let k = -g; k <= g; k++) if (k && hart(F[7 + r + k])) mk('harter Tag im Abstand', tag + ' (' + (k > 0 ? '+' : '') + k + ')');
        if (hN(B) > hN(A) && !gr) mk('mehr harte Tage ohne Abraten', tag);
        const rd = Math.max(1, rdMinOf(p, w)); if (frei(B) < rd && frei(A) >= rd && !gr) mk('unter dem Ruhetag-Minimum ohne Abraten', tag);
        if (zrT(A) > 0 && zrT(B) > zrT(A) * 1.1 && !gr) mk('TSS über +10 % ohne Abraten', tag + ' ' + zrT(A) + ' > ' + zrT(B));
        if (V && hN(V) > hN(W0[w - 2])) mk('Vorwoche mit mehr harten Tagen', tag); if (N && hN(N) > hN(W0[w])) mk('Folgewoche mit mehr harten Tagen', tag);
        /* weiter entfernte Wochen bleiben bytegleich */
        for (const q of [w - 3, w + 3]) if (q >= 1 && q <= tot && J(genWeek(p, q)) !== S0[q - 1]) mk('ferne Woche geändert', tag + ' Woche ' + q);
      }
      return {out, z}; })()`);
    eq(r.out, [], nm); ok(r.z.n >= 80 && r.z.im >= r.z.n * .7, nm + ': Fälle ' + JSON.stringify(r.z)); faelle += r.z.n; Object.keys(r.z.gr).forEach(k => { alle[k] = (alle[k] || 0) + r.z.gr[k]; }); a.noErrors(nm);
  }
  ok(faelle >= 1200, 'Fälle gesamt: ' + faelle);
  /* Der Sweep ist nicht leer gelaufen: Die Gründe, die die Grenzen decken, kommen wirklich vor */
  for (const k of ['-', 'frisch', 'taper', 'rec', 'mehr', 'ruhe', 'last']) ok(alle[k] > 0, `Grund „${k}“ kommt im Sweep vor: ${JSON.stringify(alle)}`);
});

/* ---------- 19. Pendler und Fitness-Check ---------- */
test('Pendler: Ein einzelnes Rennen in der Fitness-Check-Woche verschiebt den Check in die Folgewoche (nachgeholt), der Long Ride bleibt', async () => {
  const a = await zrApp(ZR_PEND); eq(zrJ(a, 'testWeeks(S.p)'), [5, 13, 21]); eq(zrJ(a, 'zrWo([], 5)').sig, '- com111 com80 com80 com80 - test60', 'Woche 5 ohne Rennen: Check am Long-Ride-Tag');
  a.$(`(() => { S.p.subs = zrP([{w:5, wd:4}]).subs; S.d.subs = JSON.parse(JSON.stringify(S.p.subs)); save(); })()`);
  const geh = async w => { a.setNow(zrTag(w, 0)); a.w.render(); a.page('week'); ok(await a.wenn(() => a.$('S.wk') === w && !!a.$('S.plan')), 'Woche ' + w); a.$('cheerShow = null'); a.page('week'); };
  await geh(5); eq(zrPlanSig(a), '- com80 com80 com80 ZW65 - long120', 'Rennwoche: Rennen am Freitag, Long Ride am Sonntag');
  await geh(6); eq(zrPlanSig(a), '- com111 com80 com80 com80 - test60', 'Folgewoche'); eq(a.$('S.plan[6].n'), 'Fitness-Check (nachgeholt): 20-Min-Test'); a.noErrors();
});

/* Offener Befund (Stand Korrekturrunde 2, an den Entwickler gemeldet): Findet placeTest (06-fitness-checks.js) in einer Rennwoche keinen Tag, entfällt der
   Check. Das Kennzeichen zw.kt erscheint nur beim Grund „zwei“ (zwrRatTxt); bei einer wöchentlichen Serie fällt der Check in jeder Check-Woche weg. */
test('Fitness-Check entfällt nie still: Fällt er wegen der Rennen weg, nennt ihn der Hinweis (wöchentliche Serie in sieben Profilen; zwei Rennen in der Check-Woche)', async () => {
  const out = [];
  /* Rennen jede Woche am selben Tag: In der Check-Woche steht der Check, oder der Hinweis am Rennen sagt, dass er entfällt. Sonst fände er im ganzen Plan nicht statt,
     denn nachholen lässt er sich in einer Serie nicht (einzelnes Rennen: Test „Pendler: …“ darüber). */
  for (const [nm, d] of [...ZR_PROF, ['ab 50, zwei Tage Abstand (1974)', {...ZR_D, birthYear:1974}]]) {
    const a = await zrApp(d);
    out.push(...zrJ(a, `(() => { const out = [], O = zrAlle(zrP([])), hat = P => P.some(x => x.t === 'test' && x.m > 0), n0 = O.filter(hat).length;
      for (const wd of [0, 1, 2, 3, 4, 5]) { const p = zrP(Array.from({length:29}, (_, k) => ({w:k + 1, wd}))); p.zwSerH = 999; const B = zrAlle(p), still = [];
        O.forEach((P, k) => { if (!hat(P) || hat(B[k])) return; const i = B[k].findIndex(x => x.zw), g = i >= 0 ? zwrGrund(p, k + 1, zwrSubAt(p, k + 1, i), B[k][i]) : '', t = g ? zwrRatTxt(g, B[k][i], false) : '';
          if (!/Fitness-Check/.test(t)) still.push('Woche ' + (k + 1) + ' ' + zrSig(P) + ' => ' + zrSig(B[k]) + ', Hinweis: ' + (t || 'keiner')); });
        if (still.length) out.push(${JSON.stringify(nm)} + ', Serie ' + ZWR_WT[wd] + ': ' + B.filter(hat).length + ' von ' + n0 + ' Fitness-Checks; ' + still[0]); }
      return out; })()`)); a.noErrors(nm);
  }
  /* zwei Rennen in der Check-Woche 5 (Dienstag und Freitag): Der Check entfällt, der Hinweis nennt nur den harten Tag mehr */
  const b = await zrApp();
  out.push(...zrJ(b, `(() => { const p = zrP([{w:5, wd:1}, {w:5, wd:4}]), P = genWeek(p, 5), O = genWeek(zrP([]), 5), hat = W => W.some(x => x.t === 'test' && x.m > 0); if (!hat(O) || hat(P)) return [];
    const T = p.subs.filter(zwrIs).map(s => { const i = ((absDay(p, s.date) % 7) + 7) % 7, g = zwrGrund(p, 5, s, P[i]); return g ? zwrRatTxt(g, P[i], false) : ''; });
    return T.some(t => /Fitness-Check/.test(t)) ? [] : ['8 Std., zwei Rennen in Woche 5: ' + zrSig(O) + ' => ' + zrSig(P) + ', Hinweise: ' + (T.filter(Boolean).join(' / ') || 'keiner')]; })()`)); b.noErrors();
  if (out.length) throw new Fail('Fitness-Check entfällt ohne Hinweis (' + out.length + ' Fälle):\n' + out.join('\n'));
});

/* ---------- 20. Korrekturrunde 4: Rennen steht seit Wochenbeginn im Plan ---------- */
/* Woche 14 (ab Mo 08.02.2027, 8 Std.) ohne Rennen: Di VO2max 52, Mi Grundlage 120, Do Sweet Spot 81, So Long Ride 180.
   Montagsplan mit Rennen am Mittwoch: Di Grundlage 52 (ersetzte VO2max), Mi Rennen, Do frei, Fr Sweet Spot 81 (vom Donnerstag verlegt);
   mit Rennen am Freitag: Do frei (ersetzte Sweet-Spot-Einheit), Fr Rennen. */
const ZR_W14 = '- vo252 base120 sst81 - - long180';
/* Rennen seit Montag im Plan, dann Uhr auf Tag t der Woche 14; vergangene Fahrtage gelten als gefahren */
async function zrSeitMo(subs, t){
  const a = await zrApp(); await zrGeh(a, subs, 14, zrTag(14, 0)); const mo = zrPlanSig(a);
  a.setNow(zrTag(14, t)); a.w.render(); a.page('week'); ok(await a.wenn(() => a.$('S.wk') === 14 && a.$('todayIdx()') === t), 'Woche 14, Tag ' + t);
  a.$('(() => { for (let i = 0; i < todayIdx(); i++) if (S.plan[i].m > 0) S.done[i] = true; save(); render(); })()'); a.$('cheerShow = null'); a.page('week'); eq(zrPlanSig(a), mo, 'Plan seit Montag unverändert');
  return a;
}
test('Rennen seit Wochenbeginn im Plan, ersetzte Einheit heute oder vorbei: Eine fremde Änderung (Rennen in vier Wochen, Straßenevent) lässt die laufende Woche, die „Ersetzt …“-Zeile und den Hinweis unberührt', async () => {
  for (const [nm, wd, t, soll, zw, zeile] of [['Rennen Mittwoch, heute Mittwoch', 2, 2, '- base52 ZW65 - sst81 - long180', {min:40, zf:'krit', ers:{st:'vo2', d:1}}, 'Ersetzt deine VO2max-Einheit am Dienstag.'],
    ['Rennen Freitag, heute Donnerstag', 4, 3, '- vo252 base120 - ZW65 - long180', {min:40, zf:'krit', ers:{st:'sst', d:3}}, 'Ersetzt deine Sweet-Spot-Einheit am Donnerstag.']]) {
    const a = await zrSeitMo([{w:14, wd}], t); eq(a.$('zrSig(genWeek({...S.p, subs:[]}, 14))'), ZR_W14, nm + ': Woche ohne Rennen'); eq(zrPlanSig(a), soll, nm);
    const plan = () => a.$('JSON.stringify(S.plan)'), p0 = plan(), pruef = wo => { eq(plan(), p0, `${nm}, ${wo}: laufende Woche bytegleich`); eq(zrJ(a, `S.plan[${wd}].zw`), zw, `${nm}, ${wo}: Kennzeichen der Renneinheit`); eq(a.$(`zwrErsTxt(S.plan[${wd}])`), zeile, `${nm}, ${wo}: Zeile „Ersetzt …“`);
      eq(a.$('JSON.stringify(zwrAbraten(S.p, S.wk, S.plan, true))'), 'null', `${nm}, ${wo}: kein Abraten`); a.page('week'); eq(zrBox(a, 'fx-zwr'), '', `${nm}, ${wo}: kein Kasten`); a.page(null); eq(zrBox(a, 'fx-zwrh'), '', `${nm}, ${wo}: kein Kasten auf „Heute“`); a.page('week'); };
    eq(zrJ(a, 'genWeek(S.p, S.wk)'), JSON.parse(p0), nm + ': Generator liefert die Woche, die im Plan steht'); eq(zrJ(a, 'zwrJetzt(() => genWeek(S.p, S.wk), S.p)'), JSON.parse(p0), nm + ': auch über zwrJetzt');
    eq(zrJ(a, 'evWeekDiff(S.p, evClone(S.p)).filter(w => w.w === S.wk)'), [], nm + ': Wochenvergleich ohne Änderung nennt die laufende Woche nicht');
    /* Rennen in vier Wochen über den Vorschlag */
    a.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('date', '2027-03-10', 1); zwrNeuGo()"); ok(a.$('!!zwrProp'), nm + ': Vorschlag: ' + a.$('zwrMsg'));
    const wo = zrJ(a, 'zwrProp.weeks.map(w => w.w)'); ok(wo.length > 0 && !wo.includes(14), nm + ': Vorschlag nennt die laufende Woche nicht: ' + wo); a.w.zwrPropGo(); ok(a.$("zwrAkt(S.p).some(s => s.date === '2027-03-10')"), 'Rennen eingetragen'); pruef('Rennen in vier Wochen');
    /* Straßenevent (C) in neun Wochen über die Event-Bearbeitung (evNewP, evReplan) */
    a.$("(() => { const R = evNewP(S.p, null, {name:'RTF', date:'2027-04-11', prio:'C', dist:80, hm:500, kind:'rtf'}, {add:1}); S.p = R.p; evMirror(); evReplan(); save(); render(); })()"); ok(a.$("(S.p.subs || []).some(s => s.name === 'RTF')"), 'Straßenevent eingetragen'); pruef('Straßenevent');
    a.noErrors(nm);
  }
  /* Rennen am Long-Ride-Tag derselben Woche, noch nicht entschieden: Es kommt nicht „neu dazu“, die Woche bleibt */
  const b = await zrSeitMo([{w:14, wd:2}, {w:14, wd:6}], 2); eq(zrPlanSig(b), '- base52 ZW65 - sst81 - long180', 'Sonntagsrennen wartet auf die Entscheidung'); ok(!b.$('zwrKommt(S.p)'), 'kein neues Rennen in der Woche');
  eq(zrJ(b, 'evWeekDiff(S.p, evClone(S.p)).filter(w => w.w === S.wk)'), [], 'Wochenvergleich ohne Änderung'); const q0 = b.$('JSON.stringify(S.plan)'); b.$('evReplan()'); eq(b.$('JSON.stringify(S.plan)'), q0, 'evReplan lässt die Woche stehen'); b.noErrors();
});

test('Rennen mit verlegter Einheit auslassen (am Dienstag und am Renntag Mittwoch): kommende Tage wie ohne Rennen, Sweet Spot bleibt; Meldung stimmt; ist der ursprüngliche Tag erledigt, bleibt die Einheit am verlegten Tag', async () => {
  const drei = a => zrJ(a, 'S.plan.map(x => [x.t, x.m, x.n])'), spur = a => a.$("S.plan.some(x => x.sub === 'z0' || x.zwE === 'z0' || x.zwM === 'z0')");
  /* Dienstag: Die ganze Woche steht wieder wie ohne Rennen da */
  const a = await zrSeitMo([{w:14, wd:2}], 1); eq(zrPlanSig(a), '- base52 ZW65 - sst81 - long180'); eq(a.$('S.plan[4].zwV'), 3, 'Sweet Spot vom Donnerstag verlegt'); const ohne = zrJ(a, 'genWeek({...S.p, subs:[]}, 14).map(x => [x.t, x.m, x.n])');
  a.$("zwrAus('z0')"); eq(zrPlanSig(a), ZR_W14, 'am Dienstag ausgelassen'); eq(drei(a), ohne, 'alle Tage wie ohne Rennen'); ok(!spur(a), 'keine Spur des Rennens'); eq(zrJ(a, '[S.log[0].title, S.log[0].text]'), ['Zwift-Rennen ausgelassen', 'Am Mittwoch steht wieder „Grundlage, neue Strecke“ im Plan.']);
  a.page('week'); eq(zrBox(a, 'fx-zwr'), '', 'kein Kasten'); a.noErrors();
  /* Mittwoch (Renntag): Dienstag ist gefahren und bleibt, ab heute wie ohne Rennen */
  const b = await zrSeitMo([{w:14, wd:2}], 2), di = b.$('JSON.stringify(S.plan[1])'); ok(b.$('S.done[1] === true'), 'Dienstag gefahren');
  b.$("zwrAus('z0')"); eq(zrPlanSig(b), '- base52 base120 sst81 - - long180', 'am Mittwoch ausgelassen'); eq(b.$('JSON.stringify(S.plan[1])'), di, 'Dienstag unverändert'); eq(drei(b).slice(2), ohne.slice(2), 'ab heute wie ohne Rennen');
  eq(zrJ(b, '[S.log[0].title, S.log[0].text]'), ['Zwift-Rennen ausgelassen', 'Am Mittwoch steht wieder „Grundlage, neue Strecke“ im Plan.']); ok(!b.$("S.plan.slice(2).some(x => x.sub === 'z0' || x.zwE === 'z0' || x.zwM === 'z0')"), 'ab heute keine Spur des Rennens'); b.noErrors();
  /* Der ursprüngliche Tag der verlegten Einheit (Donnerstag) ist schon abgehakt: Sweet Spot bleibt am Freitag stehen, statt zu verschwinden */
  const c = await zrSeitMo([{w:14, wd:2}], 1); c.$('S.done[3] = true; save(); render()'); const fr = c.$('JSON.stringify(S.plan[4])'), don = c.$('JSON.stringify(S.plan[3])');
  c.$("zwrAus('z0')"); eq(zrPlanSig(c), '- vo252 base120 - sst81 - long180', 'Sweet Spot bleibt am Freitag'); eq(c.$('JSON.stringify(S.plan[4])'), fr, 'verlegte Einheit unverändert'); eq(c.$('JSON.stringify(S.plan[3])'), don, 'abgehakter Donnerstag unverändert'); c.noErrors();
  /* Rennen am Freitag, heute Donnerstag: Die ersetzte Sweet-Spot-Einheit von heute kommt zurück */
  const d = await zrSeitMo([{w:14, wd:4}], 3); d.$("zwrAus('z0')"); eq(zrPlanSig(d), '- vo252 base120 sst81 - - long180'); eq(drei(d), ohne, 'alle Tage wie ohne Rennen'); d.noErrors();
});

/* ---------- F90 × F91: „Passt der Plan noch?“ (46c-plan-abgleich.js) in einer Woche mit Zwift-Rennen ----------
   Ein Zwift-Rennen ist C-Priorität und ersetzt nur eine harte Einheit: Die Woche ist keine Eventwoche und wird bewertet (bei einer Serie
   gäbe es sonst nie ein Urteil). Ein Straßenevent macht die Woche weiter zur Eventwoche.
   Lage: Wochen 14 bis 17 nach Plan gefahren (28 Tage Daten), Woche 18, Freitag; Dienstag bis Donnerstag nach Plan gefahren. */
const ZR_PP = `S.hlthOk = iso(0); S.coach = {...(S.coach || {}), on:false};
  window.zrFahrt = (i, x) => { if (!x || !(x.m > 0)) return; const day = dstr(i); S.man = (S.man || []).filter(r => r.day !== day); S.man.push({id:'t' + day, n:'Testfahrt', day, ts:day + 'T08:00:00.000Z', sec:x.m * 60, np:Math.round(S.p.ftp * tssIF(x)), km:30, tss:1}); };
  window.zrPpLage = tage => { for (let w = 14; w <= 17; w++) genWeek(S.p, w).forEach((x, i) => zrFahrt((w - S.wk) * 7 + i, x)); tage.forEach(i => zrFahrt(i, S.plan[i])); save(); if (S.p.pp) S.p.pp.sig = ''; ppRun('start'); };
  window.zrPpU = () => { const u = (S.p.pp || {}).u || {}; return {ausn:ppAusnWoche(S.wk, S.plan), jetzt:ppAusnJetzt(), st:u.st, gr:u.gr, sk:u.sk, grund:ppGrund(u)}; };
  window.zrPpW = w => { const s = ((S.p.pp || {}).w || {})[w] || {}; return [s.ausn, s.gu, s.sk]; };`;
/* Woche 18 am Freitag mit gefahrenen Tagen, danach Rest der Woche fahren und Montag der Woche 19: Urteil vom Freitag und Wochenstand der Woche 18 */
async function zrPpWoche(subs, tage, vorher){
  const a = await zrApp(); a.$(ZR_PP); if (vorher) a.$(vorher);
  await zrGeh(a, subs, 18, zrTag(18, 4)); const sig = zrPlanSig(a); a.$(`zrPpLage(${JSON.stringify(tage)})`); a.page(null); const fr = zrJ(a, 'zrPpU()');
  a.$('[4, 5, 6].forEach(i => zrFahrt(i, S.plan[i])); save()'); a.setNow(zrTag(19, 0)); a.w.render(); a.page(null); ok(await a.wenn(() => a.$('S.wk') === 19), 'Woche 19 läuft');
  a.$("ppRun('start')"); const w18 = zrJ(a, 'zrPpW(18)'), wo = zrJ(a, '[15, 16, 17, 18].map(w => zrPpW(w).slice(0, 2))'); a.noErrors();
  return {sig, fr, w18, wo};
}
test('Planprüfung (F90): Eine Woche mit Zwift-Rennen ist keine Eventwoche und wird bewertet wie ohne Rennen, auch als Serie; ein nicht gefahrenes Rennen zählt als ausgefallene Schlüsseleinheit', async () => {
  const ohne = await zrPpWoche([], [1, 2, 3]); eq(ohne.sig, '- vo253 base120 sst97 - - long180f', 'Woche 18 ohne Rennen');
  eq(ohne.fr, {ausn:'', jetzt:'', st:'passt', gr:'passt', sk:[2, 2], grund:'Zeit und Schlüsseleinheiten liegen im Plan.'}, 'ohne Rennen: Urteil „passt“'); eq(ohne.w18, ['', 1, [3, 3]], 'ohne Rennen: gültige Woche');
  /* Rennen am Dienstag (ersetzt VO2max am Renntag) und am Mittwoch (Dienstag locker, Sweet Spot auf Freitag verlegt) */
  for (const [nm, wd, tage, soll, sk] of [['Rennen Dienstag', 1, [1, 2, 3], '- ZW65 base120 sst97 - - long180f', [2, 2]], ['Rennen Mittwoch', 2, [1, 2], '- base53 ZW65 - sst97 - long180f', [1, 1]]]) {
    const r = await zrPpWoche([{w:18, wd}], tage); eq(r.sig, soll, nm + ': Woche');
    eq(r.fr, {...ohne.fr, sk}, nm + ': kein Ausnahmegrund „Eventwoche“, Urteil wie ohne Rennen'); eq(r.w18, ['', 1, [3, 3]], nm + ': Wochenstand zählt als gültige Woche, drei von drei Schlüsseleinheiten');
  }
  /* Serie dienstags in den Wochen 15 bis 18: Jede Woche wird bewertet */
  const ser = await zrPpWoche([15, 16, 17, 18].map(w => ({w, wd:1})), [1, 2, 3]); eq([ser.fr.ausn, ser.fr.st, ser.fr.gr], ['', 'passt', 'passt'], 'Serie: Urteil in der laufenden Woche');
  eq(ser.wo, [['', 1], ['', 1], ['', 1], ['', 1]], 'Serie: keine der vier Wochen ist ausgenommen');
  /* Rennen am Dienstag nicht gefahren: dieselbe Meldung wie bei einer ausgefallenen VO2max-Einheit */
  const aus = await zrPpWoche([{w:18, wd:1}], [2, 3]), vo2 = await zrPpWoche([], [2, 3]);
  eq([aus.fr.ausn, aus.fr.st, aus.fr.gr, aus.fr.sk, aus.fr.grund], ['', 'aus', 'schl', [1, 2], 'Eine Schlüsseleinheit ist ausgefallen.'], 'Rennen nicht gefahren'); eq([aus.fr.st, aus.fr.gr, aus.fr.grund], [vo2.fr.st, vo2.fr.gr, vo2.fr.grund], 'wie ohne Rennen mit ausgefallener VO2max-Einheit');
  eq(aus.w18, ['', 1, [2, 3]], 'Wochenstand: zwei von drei');
});

test('Planprüfung (F90): Eine Woche mit Straßenevent bleibt Eventwoche und wird nicht bewertet, auch mit Zwift-Rennen in derselben Woche', async () => {
  const RTF = "S.p.subs = [...(S.p.subs || []), {id:'r1', name:'RTF Nord', date:addD(S.p.start, 17 * 7 + 6), prio:'C', kind:'rtf', dist:80, hm:500}]; S.d.subs = JSON.parse(JSON.stringify(S.p.subs)); save();";
  const r = await zrPpWoche([], [1, 2, 3], RTF); eq(r.sig, '- vo253 base120 sst97 - - race178', 'Woche 18 mit RTF am Sonntag');
  eq([r.fr.ausn, r.fr.jetzt, r.fr.st, r.fr.gr, r.fr.grund], ['event', 'event', 'ausn', 'event', 'In der Eventwoche wird der Plan nicht bewertet.'], 'Straßenevent: Ausnahmegrund „Eventwoche“'); eq(r.w18.slice(0, 2), ['event', 0], 'Wochenstand: ausgenommen, keine gültige Woche');
  eq(r.wo.slice(0, 3), [['', 1], ['', 1], ['', 1]], 'die Wochen davor bleiben gültig');
  /* Zwift-Rennen am Dienstag derselben Woche: Das Straßenevent entscheidet */
  const z = await zrPpWoche([{w:18, wd:1}], [1, 2, 3], RTF); ok(/race\d+$/.test(z.sig), 'Straßenevent steht am Sonntag: ' + z.sig); eq([z.fr.ausn, z.fr.st, z.fr.gr], ['event', 'ausn', 'event'], 'mit Zwift-Rennen: weiter Eventwoche'); eq(z.w18.slice(0, 2), ['event', 0]);
});

/* ---------- Mitten in der Woche eingeplante Rennwoche: Sie bleibt bei fremden Planänderungen stehen (zwrSteht, zwrWoche) ----------
   Woche 14, Dienstag mit VO2max, Rennen am Mittwoch über den Dialog: Di VO2max · Mi Rennen · Do Grundlage 75, Grund „vor“.
   Gerechnet wie am Montag sähe die Woche anders aus (Di locker, Sweet Spot am Freitag). Solange sich an den Rennen dieser Woche nichts ändert,
   darf keine andere Änderung sie umbauen. */
const ZR_R2 = '- vo252 ZW65 base75 - - long180', ZR_R2_ZW = {min:40, zf:'krit', ers:{st:'sst', d:3}, vor:1}, ZR_R2_ZEILE = 'Ersetzt deine Sweet-Spot-Einheit am Donnerstag.';
const ZR_RTF = (date, name) => `{name:'${name || 'RTF'}', date:'${date}', prio:'C', dist:80, hm:500, kind:'rtf'}`;
/* Dienstag der Woche 14, Rennen am Mittwoch über den Dialog; danach die Uhr auf Tag t, vergangene Fahrtage gelten als gefahren */
async function zrRunde2(t){
  const a = await zrApp(); await zrGeh(a, [], 14, zrTag(14, 1)); eq(zrPlanSig(a), ZR_W14, 'Dienstag der Woche 14');
  a.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('date', '2027-02-10', 1); zwrNeuGo()"); ok(a.$('!!zwrProp'), 'Vorschlag: ' + a.$('zwrMsg')); a.w.zwrPropGo();
  eq(zrPlanSig(a), ZR_R2, 'Di VO2max · Mi Rennen · Do Grundlage 75'); eq(zrJ(a, 'S.plan[2].zw'), ZR_R2_ZW); eq(a.$('zwrErsTxt(S.plan[2])'), ZR_R2_ZEILE);
  if (t > 1) { a.setNow(zrTag(14, t)); a.w.render(); a.page('week'); ok(await a.wenn(() => a.$('S.wk') === 14 && a.$('todayIdx()') === t), 'Woche 14, Tag ' + t);
    a.$('(() => { for (let i = 0; i < todayIdx(); i++) if (S.plan[i].m > 0) S.done[i] = true; save(); render(); })()'); a.$('cheerShow = null'); a.page('week'); eq(zrPlanSig(a), ZR_R2, 'Woche am Tag ' + t + ' unverändert'); }
  return a;
}
test('Mitten in der Woche eingeplantes Rennen (heute VO2max, Rennen morgen): Am Dienstag, Mittwoch und Donnerstag lässt eine fremde Änderung (Rennen in vier Wochen, Straßenevent in ferner Woche, evReplan) die laufende Woche bytegleich; Grund „vor“ und die Zeile „Ersetzt …“ bleiben', async () => {
  for (const [nm, t, grund, kasten] of [['Dienstag', 1, {i:2, k:'vor'}, zrKasten('Mittwoch', ZR_RAT.vor)], ['Mittwoch, Dienstag gefahren', 2, {i:2, k:'vor'}, zrKasten('Mittwoch', ZR_RAT.vorH)], ['Donnerstag, Dienstag und Mittwoch gefahren', 3, null, '']]) {
    const a = await zrRunde2(t), plan = () => a.$('JSON.stringify(S.plan)'), p0 = plan(), abr = () => zrJ(a, '(() => { const q = zwrAbraten(S.p, S.wk, S.plan, true); return q ? {i:q.i, k:q.k} : null; })()');
    const pruef = wo => { eq(plan(), p0, `${nm}, ${wo}: laufende Woche bytegleich`); eq(zrJ(a, 'S.plan[2].zw'), ZR_R2_ZW, `${nm}, ${wo}: Kennzeichen der Renneinheit`); eq(a.$('zwrErsTxt(S.plan[2])'), ZR_R2_ZEILE, `${nm}, ${wo}: Zeile „Ersetzt …“`);
      eq(a.$('S.plan.filter(x => x.m > 0 && (HARD.includes(x.t) || x.zw)).length'), 2, `${nm}, ${wo}: zwei harte Tage`); eq(abr(), grund, `${nm}, ${wo}: Abraten-Grund`); a.page('week'); eq(zrBox(a, 'fx-zwr'), kasten, `${nm}, ${wo}: Kasten`);
      eq(zrJ(a, 'evWeekDiff(S.p, evClone(S.p)).filter(w => w.w === S.wk)'), [], `${nm}, ${wo}: Wochenvergleich ohne Änderung nennt die laufende Woche nicht`); };
    ok(!a.$('zwrKommt(S.p)'), nm + ': kein neues Rennen'); ok(a.$('zwrSteht(S.p)'), nm + ': Rennwoche steht'); pruef('vorher');
    /* Rennen in vier Wochen über den Dialog */
    a.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('date', '2027-03-10', 1); zwrNeuGo()"); ok(a.$('!!zwrProp'), nm + ': Vorschlag: ' + a.$('zwrMsg'));
    const wo = zrJ(a, 'zwrProp.weeks.map(w => w.w)'); ok(wo.length > 0 && !wo.includes(14), nm + ': Vorschlag nennt die laufende Woche nicht: ' + wo); a.w.zwrPropGo(); ok(a.$("zwrAkt(S.p).some(s => s.date === '2027-03-10')"), 'Rennen eingetragen'); pruef('Rennen in vier Wochen');
    /* Straßenevent (C) in neun Wochen über die Event-Bearbeitung (Vorschlag, Annehmen); Rückgängig stellt alles bytegleich her */
    const vor = a.$('JSON.stringify([S.p, S.plan])'); a.$(`evPropose(null, ${ZR_RTF('2027-04-11')}, {add:1})`); ok(a.$('!!evProp'), nm + ': Vorschlag zum Straßenevent'); ok(!zrJ(a, 'evProp.weeks.map(w => w.w)').includes(14), nm + ': Straßenevent: Vorschlag nennt die laufende Woche nicht');
    a.w.evAccept(); ok(a.$("(S.p.subs || []).some(s => s.name === 'RTF')"), 'Straßenevent eingetragen'); pruef('Straßenevent');
    a.w.evUndoGo(); eq(a.$('JSON.stringify([S.p, S.plan])'), vor, nm + ': Rückgängig bytegleich'); a.$(`evPropose(null, ${ZR_RTF('2027-04-11')}, {add:1})`); a.w.evAccept(); pruef('Straßenevent erneut');
    /* direkt neu planen, ohne Planänderung */
    a.$('evReplan(); save(); render()'); pruef('evReplan'); a.noErrors(nm);
  }
});

test('Eingeplante Rennwoche: Ein Straßenevent in der laufenden Woche wird weiter eingeplant, die Tage der Rennwoche davor bleiben; fällt das Rennen weg, rechnet die Woche wieder neu', async () => {
  const a = await zrRunde2(1), tage = () => a.$('JSON.stringify(S.plan.slice(0, 4))'), t0 = tage();
  a.$(`evPropose(null, ${ZR_RTF('2027-02-14')}, {add:1})`); ok(a.$('!!evProp'), 'Vorschlag'); const ex = zrJ(a, '(evProp.weeks.find(w => w.w === 14) || {ex:[]}).ex'); ok(ex.some(t => /^So: /.test(t)), 'Vorschlag nennt den Sonntag: ' + ex.join(' / ')); ok(!ex.some(t => /^(Mi|Do): /.test(t)), 'Mittwoch und Donnerstag bleiben: ' + ex.join(' / '));
  a.w.evAccept(); ok(a.$('!!S.plan[6].sub && !S.plan[6].zw'), 'Eventtag am Sonntag steht im Plan: ' + zrPlanSig(a)); eq(tage(), t0, 'Montag bis Donnerstag bytegleich'); eq(zrJ(a, 'S.plan[2].zw'), ZR_R2_ZW); a.noErrors();
  /* Rennen dieser Woche entfernen (über den Vorschlag): Die Woche steht nicht mehr fest */
  const b = await zrRunde2(1), id = b.$("zwrAkt(S.p).find(s => s.date === '2027-02-10').id"); b.$(`zwrWeg('${id}', 0)`); ok(b.$('!!zwrProp'), 'Vorschlag zum Entfernen'); ok(zrJ(b, 'zwrProp.weeks.map(w => w.w)').includes(14), 'Vorschlag nennt die laufende Woche');
  b.w.zwrPropGo(); eq(zrPlanSig(b), ZR_W14, 'Woche wieder wie ohne Rennen'); ok(!b.$('S.plan.some(x => x.zw || x.zwE || x.zwM)'), 'keine Spur des Rennens'); ok(!b.$('zwrSteht(S.p)'), 'Rennwoche steht nicht mehr'); b.noErrors();
});

test('Zwift-Rennen am Tag eines Straßenevents (nie eingeplant) kommt nicht „neu dazu“: Die laufende Rennwoche bleibt bei einer fremden Änderung stehen', async () => {
  const a = await zrApp(); a.$(`(() => { S.p.subs = [{id:'r1', ...${ZR_RTF('2027-02-14', 'RTF Nord')}}]; S.d.subs = JSON.parse(JSON.stringify(S.p.subs)); save(); })()`);
  await zrGeh(a, [{w:14, wd:2}, {w:14, wd:6}], 14, zrTag(14, 0)); const mo = zrPlanSig(a); ok(a.$('!!S.plan[2].zw && !!S.plan[6].sub && !S.plan[6].zw'), 'Mittwoch Rennen, Sonntag Straßenevent: ' + mo);
  a.setNow(zrTag(14, 2)); a.w.render(); a.page('week'); ok(await a.wenn(() => a.$('S.wk') === 14 && a.$('todayIdx()') === 2), 'Mittwoch');
  a.$('(() => { for (let i = 0; i < todayIdx(); i++) if (S.plan[i].m > 0) S.done[i] = true; save(); render(); })()'); a.$('cheerShow = null'); a.page('week'); eq(zrPlanSig(a), mo, 'Plan seit Montag unverändert');
  const plan = () => a.$('JSON.stringify(S.plan)'), p0 = plan(); ok(!a.$('zwrKommt(S.p)'), 'das Rennen am Eventtag kommt nicht neu dazu'); ok(a.$('zwrSteht(S.p)'), 'Rennwoche steht');
  eq(zrJ(a, 'evWeekDiff(S.p, evClone(S.p)).filter(w => w.w === S.wk)'), [], 'Wochenvergleich ohne Änderung');
  a.$("zwrNeuOpen(); zwrNeuSet('zmin', '40'); zwrNeuSet('date', '2027-03-10', 1); zwrNeuGo()"); ok(a.$('!!zwrProp'), 'Vorschlag: ' + a.$('zwrMsg')); ok(!zrJ(a, 'zwrProp.weeks.map(w => w.w)').includes(14), 'Vorschlag nennt die laufende Woche nicht');
  a.w.zwrPropGo(); eq(plan(), p0, 'laufende Woche bytegleich'); a.$('evReplan()'); eq(plan(), p0, 'evReplan lässt die Woche stehen'); a.noErrors();
});
