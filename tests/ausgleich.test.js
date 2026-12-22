/* F46: Ausgleich aus „Auswirkungen auf deinen Plan“ (Fachregeln A1–A12), Samstag ohne Pendeln, Sperren und Pendeln in den
   Details des Tages in jeder Woche und vor dem Planstart (F70), Zurücksetzen und Löschen unter „Details zur Woche“ */
R.file = 'ausgleich';
const AG_D = d => ({goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-03-28', hours:12, startDate:'2026-11-09', commute:[false, false, false, false, false, false, false], ...d});
const AG_TUE = at(2026, 11, 10);
/* Ab Mittwoch fällt in Woche 1 alles aus (wie „Tag nicht möglich“ für den Rest der Woche) */
const AG_CUT = (from = 2) => `[0, 1, 2, 3, 4, 5, 6].forEach(i => { if (i >= ${from} && S.plan[i].m > 0) S.plan[i] = {...REST}; })`;
async function agApp(d, {now = AG_TUE, cut = true, subs} = {}){
  const a = await boot({now}); makePlan(a, AG_D(d || {}), subs);
  a.$(`${cut ? AG_CUT() + ';' : ''} S.fold = {...(S.fold || {}), imp:true}; S.ov = {}; S.log = []; bkUndo = null; save(); render()`); return a;
}
const agR = a => a.$('(r => r && {lvl:r.lvl, cw2:r.cw2, lost:r.lost, W:r.W, cmp:r.cmp})(impact())');
const agBtn = a => { a.page('week'); return a.f.contentDocument.querySelector('#fx-imp button[onclick="impCmpGo()"]'); };
const agCard = a => { a.page('week'); const e = a.f.contentDocument.getElementById('fx-imp'); return e ? e.innerText : ''; };
/* Knopf drücken wie die Nutzerin; zeigt die App Hinweise (paCheck), „Trotzdem einplanen“ */
async function agGo(a){
  const b = agBtn(a); ok(b, 'Knopf „Ausgleich in Woche … einplanen“'); b.click(); await a.tick(5);
  const t = a.f.contentDocument.querySelector('#fx-imp button[onclick="impCmpGo(true)"]'); if (t) { t.click(); await a.tick(5); }
}
const agSum = P => P.reduce((q, x) => q + (x && x.m > 0 ? x.m : 0), 0);
async function agBack(a, now){ const v = await a.$('bkGet(bkUndo.k)'); ok(v && v.state, 'Schnappschuss im Gerät'); a.w.bkWriteRaw(v); return boot({now:now || AG_TUE, store:a.store()}); }

test('Knopf: höchstens 2 lockere Einheiten werden länger (Grenzen je Einheit), Woche ≤ 110 %, keine freien Tage, nichts Hartes', async () => {
  const a = await agApp(); const r0 = agR(a), w = r0.cw2; ok(r0.lvl !== 'ok' && w > a.$('S.wk'), 'Ausgangslage ' + JSON.stringify(r0));
  const P0 = a.$(`genWeek(S.p, ${w})`), HARD = a.$('HARD'), hard = P => P.filter(x => x && x.m > 0 && (HARD.includes(x.t) || ['test', 'race'].includes(x.t)));
  await agGo(a); ok(a.$('impOps().length') >= 1, 'eingeplant');
  const P1 = a.$(`genWeek(S.p, ${w})`), ch = P0.map((x, i) => JSON.stringify(x) !== JSON.stringify(P1[i]) ? i : -1).filter(i => i >= 0);
  ok(ch.length >= 1 && ch.length <= 2, 'höchstens 2 Einheiten geändert: ' + ch);
  const lr = (P, i) => Math.max(0, ...P.filter((x, j) => j !== i && x && x.t === 'long').map(x => x.m));
  for (const i of ch) {
    const x = P0[i], y = P1[i], add = y.m - x.m, nx = i < 6 ? P0[i + 1] : a.$(`genWeek(S.p, ${w + 1})[0]`);
    ok(['base', 'long'].includes(x.t) && !x.parts, `${i}: nur Grundlage oder Long Ride (${x.t})`); eq([y.t, y.n, y.lo, y.hi], [x.t, x.n, x.lo, x.hi], `${i}: gleiche Einheit, nur länger`);
    ok(add >= 15 && add % 15 === 0, `${i}: in 15-Min.-Stufen, mindestens 15 (+${add})`); eq([y.imp, y.wuLen], [1, x.m], `${i}: markiert, alte Dauer gemerkt`);
    if (x.t === 'base') { ok(add <= 60 && y.m <= 240, `${i}: Grundlage höchstens +60 und 4 Std.`); const L = lr(P1, i); if (L) ok(y.m <= Math.floor(L * .75), `${i}: höchstens 75 % des Long Rides (${y.m}/${L})`); }
    else ok(add <= Math.min(30, Math.round(x.m * .15)) + 4 && y.m <= 360, `${i}: Long Ride höchstens +15 % bzw. +30, 6 Std. (+${add})`);
    if (nx && nx.m > 0 && (HARD.includes(nx.t) || ['long', 'test', 'race'].includes(nx.t))) ok(add <= 30, `${i}: Tag vor harter Einheit oder Long Ride höchstens +30 (+${add})`);
  }
  ok(agSum(P1) <= Math.floor(agSum(P0) * 1.1), `Woche höchstens 110 % (${agSum(P1)} von ${agSum(P0)})`);
  P0.forEach((x, i) => { if (!(x.m > 0)) eq([P1[i].t, P1[i].m], [x.t, x.m], `freier Tag ${i} bleibt frei`); });
  eq(JSON.stringify(hard(P1)), JSON.stringify(hard(P0)), 'keine harte Einheit hinzu oder geändert');
  eq(a.$(`S.ov[${w}].ops.every(o => o.src === 'imp' && o.op === 'len' && !!o.base && o.u.imp === 1)`), true, 'Änderung der Woche mit Signatur (src imp)');
  const rows = ch.map(i => `${a.$('SD')[i]} ${P0[i].m}→${P1[i].m} Min.`).join(', '), rowsK = ch.map(i => `${a.$('SD')[i]} ${P0[i].m}→${P1[i].m}`).join(', ') + ' Min.', plus = ch.reduce((q, i) => q + P1[i].m - P0[i].m, 0);
  ok(agCard(a).includes(`Ausgleich eingeplant: Woche ${w}, +${plus} Min. (${rowsK}).`), 'Karte nennt die tatsächlichen Minuten: ' + agCard(a));
  ok(a.$(`S.log.some(l => l.title === 'Woche ${w}: Ausgleich eingeplant' && l.text.includes(${JSON.stringify(rows)}))`), 'Logbuch');
  a.noErrors();
});

test('Erneutes Rendern und Neustart: „eingeplant“ bleibt, Woche unverändert, kein zweiter Knopf; Zurücknehmen stellt den Ausgangszustand her', async () => {
  const a = await agApp(); const r0 = agR(a), w = r0.cw2, ov0 = a.$('JSON.stringify(S.ov)'), P0 = a.$(`JSON.stringify(genWeek(S.p, ${w}))`);
  await agGo(a); const P1 = a.$(`JSON.stringify(genWeek(S.p, ${w}))`), ops = a.$('JSON.stringify(S.ov)'); ok(P1 !== P0, 'Woche geändert');
  for (let k = 0; k < 3; k++) { a.$('render()'); a.page('home'); a.page('week'); }
  eq(a.$(`JSON.stringify(genWeek(S.p, ${w}))`), P1, 'mehrfach gerendert: gleich'); eq(agR(a).cw2, w, 'cw2 bleibt');
  ok(/Ausgleich eingeplant/.test(agCard(a)) && !agBtn(a), '„eingeplant“, kein zweiter Knopf');
  a.$('impCmpGo(true)'); eq(a.$('JSON.stringify(S.ov)'), ops, 'zweiter Aufruf plant nichts dazu (höchstens ein Ausgleich)');
  const b = await boot({now:AG_TUE, store:a.store()}); eq(b.$(`JSON.stringify(genWeek(S.p, ${w}))`), P1, 'nach Neustart gleich'); ok(/Ausgleich eingeplant/.test(agCard(b)), 'nach Neustart eingeplant');
  const u = b.f.contentDocument.querySelector('#fx-imp button[onclick="impCmpUndo()"]'); ok(u && /Ausgleich zurücknehmen/.test(u.textContent), 'Knopf „Ausgleich zurücknehmen“'); u.click();
  eq(b.$('JSON.stringify(S.ov)'), ov0, 'Speicher wie vorher'); eq(b.$(`JSON.stringify(genWeek(S.p, ${w}))`), P0, 'Woche wie vorher');
  eq(agR(b).cw2, w); near(agR(b).lost, r0.lost, .01, 'Verlust wie vorher'); ok(agBtn(b), 'Knopf wieder da');
  ok(b.$(`S.log.some(l => l.title === 'Woche ${w}: Ausgleich zurückgenommen')`), 'Logbuch'); a.noErrors(); b.noErrors();
});

test('Rückgängig in der Leiste: nach Einplanen und nach Zurücknehmen genau der vorige Stand', async () => {
  const a = await agApp(); const w = agR(a).cw2, ov0 = a.$('JSON.stringify(S.ov)'), P0 = a.$(`JSON.stringify(genWeek(S.p, ${w}))`);
  await agGo(a); const P1 = a.$(`JSON.stringify(genWeek(S.p, ${w}))`), ov1 = a.$('JSON.stringify(S.ov)');
  a.page('week'); ok(a.text().includes(`Ausgleich in Woche ${w} eingeplant`) && /Rückgängig/.test(a.text()), 'Leiste mit Grund und „Rückgängig“');
  ok(a.f.contentDocument.querySelector('button[onclick="bkUndoGo()"]'), 'Knopf in der Leiste');
  const b = await agBack(a); eq(b.$('JSON.stringify(S.ov)'), ov0, 'Rückgängig: Speicher wie vorher'); eq(b.$(`JSON.stringify(genWeek(S.p, ${w}))`), P0, 'Woche wie vorher'); ok(agBtn(b), 'Knopf wieder da');
  const c = await agApp(); await agGo(c); c.$('impCmpUndo()'); ok(/Ausgleich zurückgenommen/.test(c.$('bkUndo.why')), 'Schnappschuss vor dem Zurücknehmen');
  const d = await agBack(c); eq(d.$('JSON.stringify(S.ov)'), ov1, 'Rückgängig nach Zurücknehmen: Ausgleich wieder da'); eq(d.$(`JSON.stringify(genWeek(S.p, ${w}))`), P1);
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('Kein Knopf nach krank, erkältet oder richtig platt in den letzten 7 Tagen (auch Vorwoche, Grenze Tag 7); „etwas müde“ zählt nicht', async () => {
  for (const f of ['sick', 'neck', 'heavy']) { const a = await agApp(); a.$(`S.plan[0] = {...S.plan[0], feel:'${f}'}; save()`); ok(agR(a) && agR(a).cw2, f + ': Auswirkung mit Ausgleichswoche'); ok(!agBtn(a), f + ': kein Knopf'); eq(a.$('impCmpPlan(impact())'), null, f); a.noErrors(); }
  const t = await agApp(); t.$("S.plan[0] = {...S.plan[0], feel:'tired'}; save()"); ok(agBtn(t), 'etwas müde: Knopf');
  /* Kranktag Mittwoch 11.11. in Woche 1; in Woche 2 fällt ab Mittwoch alles aus */
  const a = await boot({now:AG_TUE}); makePlan(a, AG_D({})); a.$("S.plan[2] = {...S.plan[2], feel:'sick'}; save()");
  a.setNow(at(2026, 11, 17)); a.$('render()'); eq(a.$('S.wk'), 2); a.$(`${AG_CUT(2)}; S.fold = {imp:true}; save(); render()`);
  ok(agR(a) && agR(a).cw2 > 2, 'Woche 2 mit Ausgleichswoche'); ok(!agBtn(a), '6 Tage nach dem Kranktag: kein Knopf');
  a.setNow(at(2026, 11, 18)); a.$('render()'); ok(agBtn(a), '7 Tage danach: Knopf');
  const s = await agApp(); s.$("S.p.sickNext = S.d.sickNext = {w:2, d:[0, 1], lv:'sick'}; save()"); ok(!agBtn(s), 'Krankheitsfolge in der nächsten Woche offen: kein Knopf');
  a.noErrors(); t.noErrors(); s.noErrors();
});

test('Kein Knopf ohne Verlust, bei geringer Auswirkung, vor dem Planstart oder wenn weniger als 15 Min. passen', async () => {
  const a = await agApp({}, {cut:false}); a.$('S.plan[2] = {...S.plan[2], m:S.plan[2].m + 60}; save()'); const r = agR(a);
  ok(r && r.lost < 0, 'mehr gefahren: ' + JSON.stringify(r)); ok(!agBtn(a), 'kein Knopf'); eq(r.lvl, 'ok', 'mehr gefahren: geringe Auswirkung'); eq(agCard(a), '', 'F47: nichts fehlt, keine Wochenbilanz');
  const b = await agApp({}, {cut:false}); b.$('S.plan[2] = {...S.plan[2], m:S.plan[2].m - 15}; save()'); eq(agR(b).lvl, 'ok', 'geringe Auswirkung'); ok(!agBtn(b), 'kein Knopf'); eq(agCard(b), '', 'F47: geringe Auswirkung ohne Ausgleich, keine Wochenbilanz');
  const c = await agApp({startDate:'2026-11-16'}); ok(!c.$('hasStarted(S.p)'), 'Plan beginnt erst'); ok(!agBtn(c), 'vor dem Planstart kein Knopf'); eq(c.$('impCmpPlan(impact())'), null);
  /* Zeit je Tag: jede lockere Einheit der Ausgleichswoche steht schon an der Tagesgrenze */
  const d = await agApp({perDay:true, dayMin:[0, 60, 60, 60, 60, 45, 90], hours:6.25}); const rd = agR(d); ok(rd && rd.lvl !== 'ok' && rd.cw2, 'Auswirkung: ' + JSON.stringify(rd));
  ok(!agBtn(d), 'weniger als 15 Min. möglich: kein Knopf'); eq(d.$('impCmpPlan(impact())'), null);
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('Ausgleichswoche überspringt Erholung, Fitness-Check, Zwischenevent, Wiedereinstieg, Krankheitsfolge und Taper', async () => {
  /* Woche 3: Woche 4 ist Erholung, Woche 5 hat den Fitness-Check */
  const a = await agApp({}, {cut:false}); a.setNow(at(2026, 11, 24)); a.$('render()'); eq(a.$('S.wk'), 3); a.$(`${AG_CUT()}; S.fold = {imp:true}; save()`);
  ok(a.$('recWk(S.p, 4) || phases(S.p).some(x => x.rec && 4 >= x.from && 4 <= x.to)'), 'Woche 4 Erholung'); ok(a.$("genWeek(S.p, 5).some(x => x.t === 'test')"), 'Woche 5 Fitness-Check');
  eq(agR(a).cw2, 6, 'Ausgleich erst in Woche 6'); await agGo(a); eq(a.$('impOps().map(q => q.w)').every(x => x === 6), true, 'eingeplant in Woche 6');
  const b = await agApp(); b.$('S.p.recW = [2]; save()'); eq(agR(b).cw2, 3, 'eingeschobene Erholungswoche 2');
  const c = await agApp(); c.$('S.p.reent = [{w:2, f:[.6], lvl:1}]; save()'); eq(agR(c).cw2, 3, 'Wiedereinstieg in Woche 2');
  const d = await agApp(); d.$("S.p.sickNext = {w:2, d:[0, 1], lv:'sick'}; save()"); eq(agR(d).cw2, 3, 'Krankheitsfolge in Woche 2');
  const e = await boot({now:AG_TUE}); makePlan(e, {goal:'event', eventName:'X', eventDate:'2027-03-28', dist:150, hm:2000, ftp:250, weight:75, hours:12, startDate:'2026-11-09'}, [{name:'Kriterium', date:'2026-11-21', prio:'B'}]);
  e.$(`${AG_CUT()}; save()`); ok(e.$("genWeek(S.p, 2).some(x => x.t === 'race')"), 'Zwischenevent in Woche 2'); eq(agR(e).cw2, 3, 'Woche mit Zwischenevent übersprungen');
  /* Event am 24.1.2027: Wochen 10 und 11 Taper; in Woche 9 bleibt kein Fenster */
  const f = await boot({now:AG_TUE}); makePlan(f, {goal:'event', eventName:'X', eventDate:'2027-01-24', dist:150, hm:2000, ftp:250, weight:75, hours:10, startDate:'2026-11-09'});
  f.setNow(at(2027, 1, 5)); f.$('render()'); eq(f.$('S.wk'), 9); eq(f.$("phases(S.p).filter(x => x.key === 'taper').map(x => [x.from, x.to])"), [[10, 11]], 'Taper');
  f.$(`${AG_CUT()}; S.fold = {imp:true}; save(); render()`); const rf = agR(f); ok(rf && rf.cw2 === null, 'keine Ausgleichswoche: ' + JSON.stringify(rf)); ok(!agBtn(f), 'kein Knopf');
  if (rf.lvl !== 'ok') ok(/In den nächsten drei Wochen passt kein Ausgleich/.test(agCard(f)), 'Text ohne Knopf');
  for (const [x, w] of [[a, 4], [a, 5], [b, 2], [c, 2], [d, 2], [e, 2], [f, 10], [f, 11]]) eq(x.$(`impWkOk(S.p, ${w}, phases(S.p))`), false, `impWkOk Woche ${w}`);
  [a, b, c, d, e, f].forEach(x => x.noErrors());
});

test('Wochenwechsel: Ausgleich steht im Plan der Woche; passt die Einheit nicht mehr, Hinweis statt stillem Verwerfen', async () => {
  const a = await agApp(); const w = agR(a).cw2; eq(w, 2, 'nächste Woche'); await agGo(a); const L = a.$('impOps()').map(q => q.o);
  a.setNow(at(2026, 11, 17)); a.$('render()'); eq(a.$('S.wk'), 2);
  L.forEach(o => { eq([a.$(`S.plan[${o.i}].m`), a.$(`S.plan[${o.i}].imp`), a.$(`S.plan[${o.i}].wuLen`)], [o.u.m, 1, o.u.wuLen], 'im Plan der Woche: ' + o.i); });
  eq(a.$('impact()'), null, 'Ausgleich zählt in der laufenden Woche nicht als Änderung'); eq(a.$('impOps().length'), 0, 'kein Ausgleich mehr offen (Woche läuft)');
  const b = await boot({now:at(2026, 11, 17), store:a.store()}); L.forEach(o => eq(b.$(`S.plan[${o.i}].m`), o.u.m, 'nach Neustart'));
  /* Die verlängerte Einheit ändert sich vorher (Tag in Woche 2 „nicht möglich“) */
  const c = await agApp(); await agGo(c); const o = c.$('impOps()')[0].o; c.page('week'); c.$('goWeek(2)'); c.knopf(o.i, 'Tag sperren').click(); if (c.$('wpPend')) c.w.wpGo(false);
  ok(c.$(`S.ov[2].off[${o.i}]`), 'Tag gesperrt'); eq(c.$('impOps().length'), L.length, 'Ausgleich bleibt gespeichert');
  const P = c.$('genWeek(S.p, 2)'); ok(P[o.i].m !== o.u.m || !P[o.i].imp, 'nicht mehr angewendet'); ok(c.$("(genWeek(S.p, 2).woLost || []).some(x => x.wu === 'imp')"), 'als verfallen gemerkt');
  ok(/Dein Ausgleich „.+“ passt nach der Änderung nicht mehr zu diesem Tag/.test(c.$('woNote(genWeek(S.p, 2), 2)')), 'Hinweis in woNote');
  ok(/passt nach einer Änderung nicht mehr zum Plan/.test(agCard(c)) && !agBtn(c), 'Karte: Hinweis, kein zweiter Knopf');
  c.$('goWeek(2)'); ok(/Dein Ausgleich/.test(c.text()), 'Hinweis in der Wochenansicht');
  await c.en(); c.$('render()'); const e = c.text(); ok(/Your compensation/.test(e) && !/Dein Ausgleich|passt nach der Änderung|Plane den Ausgleich/.test(e), 'Hinweis englisch: ' + (e.match(/[^\n]*compensation[^\n]*/i) || [e.slice(0, 200)])[0]);
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Ausgleich auf Englisch; Wochenbilanz startet offen, solange ein Ausgleich möglich ist (F47); Hinweis „Wusstest du schon?“ klappt sie auf', async () => {
  const a = await agApp(); a.$('S.fold = {}; save()'); a.page('week'); const doc = a.f.contentDocument; let h = doc.querySelector('#fx-imp button[aria-expanded]');
  ok(h && h.getAttribute('aria-expanded') === 'true', 'offen, weil der Knopf da ist'); ok(/Wochenbilanz/.test(h.innerText) && !/Auswirkungen auf deinen Plan|Spürbare Auswirkung|Größere Auswirkung/.test(h.innerText), 'Kopfzeile: ' + h.innerText);
  ok(doc.querySelector('#fx-imp button[onclick="impCmpGo()"]'), 'Knopf sofort sichtbar');
  h.click(); h = doc.querySelector('#fx-imp button[aria-expanded]'); eq(h.getAttribute('aria-expanded'), 'false', 'zugeklappt'); eq(a.$('S.fold.impA'), false, 'eigener Schlüssel impA');
  ok(!doc.querySelector('#fx-imp button[onclick="impCmpGo()"]'), 'Inhalt erst nach dem Aufklappen'); ok(doc.querySelector('#fx-imp .wb-bar'), 'Balken auch zugeklappt sichtbar');
  a.$('S.fold = {}; save()');
  const t = a.$("DYK.find(x => x[0] === 'impcmp')"); ok(t && t[3] === 'impDyk()', 'Hinweis impcmp'); a.$('S.blocked = {3:true}'); ok(a.$('impDykOk()'), 'passt zur Lage (Tag gesperrt)'); a.$('S.blocked = {}; save()');
  a.page(null); a.$(`dykGo(${JSON.stringify(t[3])})`); await a.tick(150); eq(a.$('pg'), 'week'); ok(a.$('S.fold.imp') && a.$('S.fold.impA'), 'aufgeklappt'); ok(doc.querySelector('#fx-imp.dyk-hit') || doc.querySelector('#fx-imp .dyk-hit'), 'Anker fx-imp markiert');
  await a.en(); ok(a.w.trText(t[1]) !== t[1] && !/[äöüß]/.test(a.w.trText(t[1])), 'Hinweis englisch'); ok(a.w.trText(t[2]) !== t[2], 'Knopf englisch');
  a.page('week'); let c = doc.getElementById('fx-imp').innerText; ok(/Week balance/.test(c), c.slice(0, 120));
  ok(!/Ausgleich|einplanen|Woche|Auswirkung|holst du|Grundlagenumfang|Mehr passt/.test(c), 'Karte ohne Deutsch: ' + c);
  await agGo(a); c = doc.getElementById('fx-imp').innerText; ok(!/Ausgleich|eingeplant|zurücknehmen|Woche/.test(c), 'eingeplant ohne Deutsch: ' + c);
  ok(!/Ausgleich|eingeplant/.test(a.w.trText(a.$('S.log[0].title')) + a.w.trText(a.$('S.log[0].text'))), 'Logbuch englisch: ' + a.w.trText(a.$('S.log[0].text')));
  const w = a.$('impOps()[0].w'); a.$(`impCmpUndo(); impAsk = {w:${w}, warns:['Testhinweis']}; render()`);
  const k = doc.getElementById('fx-imp').innerText; ok(!/trotzdem|Trotzdem|Abbrechen/.test(k), 'Rückfrage englisch: ' + k);
  ok(Object.values(a.$('WN_DATA')).flat().some(x => x.go === 'fn:impDyk'), 'Neuigkeiten-Eintrag'); a.noErrors();
});

test('Altdaten: Coach-Verlängerung ohne src zählt nicht als Ausgleich, wird nicht erneut verlängert; gespeichertes Samstags-Pendeln bleibt unverändert', async () => {
  const a = await agApp(); const w = agR(a).cw2, P0 = a.$(`genWeek(S.p, ${w})`), j = P0.findIndex(x => x.t === 'base');
  const u = {...P0[j], m:P0[j].m + 15, wuLen:P0[j].m}; a.$(`woAdd(${w}, {op:'len', i:${j}, base:coWuPreSig(${w}, ${j}), u:${JSON.stringify(u)}}); save()`);
  eq(a.$(`genWeek(S.p, ${w})[${j}].m`), u.m, 'Coach-Änderung wirkt'); eq(a.$('impOps().length'), 0, 'kein Ausgleich');
  const pl = a.$('impCmpPlan(impact())'); ok(pl, 'Knopf weiter möglich'); ok(!pl.rows.some(q => q.i === j), 'schon verlängerte Einheit bleibt');
  await agGo(a); eq(a.$(`genWeek(S.p, ${w})[${j}].m`), u.m, 'Coach-Verlängerung unverändert'); a.$('impCmpUndo()'); eq(a.$(`S.ov[${w}].ops.length`), 1, 'Zurücknehmen lässt die Coach-Änderung stehen');
  /* alte Sicherung: Samstag als Standard-Pendeltag und als Abweichung einer kommenden Woche */
  const b = await boot({now:AG_TUE}); makePlan(b, AG_D({commuter:true, commute:[false, true, false, false, false, true, false], commuteMin:30}));
  b.$('S.ov = {3:{off:{}, com:{5:true}}}; save()'); const c = await boot({now:AG_TUE, store:b.store()});
  for (const w2 of [2, 3]) { const P = c.$(`genWeek(S.p, ${w2})`); ok(P[5].t !== 'com' && !P[5].parts, `Woche ${w2}: kein Pendeln am Samstag`); }
  ok(c.$("genWeek(S.p, 2)[1].t === 'com' || !!genWeek(S.p, 2)[1].parts"), 'Dienstag bleibt Pendeltag');
  eq([c.$('S.p.commute[5]'), c.$('S.d.commute[5]'), c.$('S.ov[3].com[5]')], [true, true, true], 'gespeicherte Angaben nicht umgeschrieben');
  eq(c.$('comSum(S.d)'), 60, 'Pendelzeit zählt nur den Dienstag'); a.noErrors(); c.noErrors();
});

/* ---------- Samstag ohne Pendeln ---------- */
test('Samstag: Generator legt keinen Pendeltag an, Planung und Einstellungen sperren Samstag und Sonntag', async () => {
  const a = await boot({now:AG_TUE}); makePlan(a, AG_D({commuter:true, commute:[false, false, false, false, false, true, false], commuteMin:30, hours:7}));
  for (let w = 1; w <= 6; w++) ok(a.$(`genWeek(S.p, ${w}).every(x => x.t !== 'com' && !x.parts)`), `Woche ${w}: kein Pendeltag (nur Samstag gewählt)`);
  eq(a.$('comSum(S.d)'), 0, 'keine Pendelzeit'); ok(!a.$('comOn(S.d, 5)') && !a.$('comOn(S.d, 6)'), 'comOn');
  a.$('editOnly(3)'); a.$('S.d.commuter = true; render()'); const doc = a.f.contentDocument;
  ok(/An welchen Tagen\?/.test(a.text()), 'Einstellungen: Pendeltage'); ok(/Am Wochenende kein Pendeln\./.test(a.text()), 'Hinweis');
  for (const i of [0, 1, 2, 3, 4]) ok(doc.querySelector(`[onclick="tgl('commute',${i})"]`), 'wählbar ' + i);
  for (const i of [5, 6]) ok(!doc.querySelector(`[onclick="tgl('commute',${i})"]`), 'gesperrt ' + i);
  a.$("tgl('commute', 5)"); eq(a.$('S.d.commute[5]'), true, 'tgl ändert Samstag nicht'); a.$("tgl('commute', 2)"); eq(a.$('S.d.commute[2]'), true, 'Mittwoch umschaltbar');
  /* Planung (Onboarding) */
  const b = await boot({now:AG_TUE}); b.$("S = load(true); S.d = Object.assign(S.d, {commuter:true, commute:[false, false, false, false, false, false, false]}); S.step = 3; render()");
  const d2 = b.f.contentDocument; ok(/Am Wochenende kein Pendeln\./.test(b.text()), 'Onboarding: Hinweis'); for (const i of [5, 6]) ok(!d2.querySelector(`[onclick="tgl('commute',${i})"]`), 'Onboarding gesperrt ' + i);
  ok(d2.querySelector(`[onclick="tgl('commute',4)"]`), 'Freitag wählbar');
  await b.en(); ok(/No commuting on weekends\./.test(b.text()), 'englisch'); a.noErrors(); b.noErrors();
});

test('Samstag in der laufenden Woche: bestehender Pendeltag lässt sich ausschalten, aber nicht wieder einschalten', async () => {
  const a = await boot({now:AG_TUE}); makePlan(a, AG_D({commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30, hours:8}));
  a.$("S.plan[5] = S.plan[5].m > 0 ? S.plan[5] : D('base', 'Grundlage Z2', 90, 56, 72, '', 'x', 'y'); S.plan[5] = splitComDay(S.p, S.plan[5], 5); S.blocked = {}; S.done = {}; save(); render()");
  ok(a.$('!!S.plan[5].parts'), 'Samstag ist Pendeltag (alter Stand)');
  ok(/>Nicht pendeln</.test(a.$('ctl0(S.plan[5], 5, true)')), 'Tageskarte bietet Ausschalten an (Dienstag: nicht „Heute“)');
  a.page('week'); ok(a.$('wpComOn(1, 5)'), 'Pendeln an'); const tg = () => [...a.det(5).querySelectorAll('button')].filter(b => /pendeln/i.test(b.textContent));
  eq(tg().map(b => [b.textContent.trim(), b.disabled]), [['Nicht pendeln', false]], 'Details: Knopf bedienbar');
  tg()[0].click(); if (a.$('wpPend')) a.w.wpGo(false); ok(!a.$('S.plan[5].parts') && a.$("S.plan[5].t !== 'com'"), 'ausgeschaltet'); ok(a.$('S.plan[5].m') > 0, 'Einheit bleibt');
  ok(!a.$('wpComOn(1, 5)'), 'aus'); eq(tg().length, 0, 'kein Knopf zum Einschalten');
  a.$('wpCom(1, 5); if (wpPend) wpGo(false)'); ok(!a.$('S.plan[5].parts') && a.$("S.plan[5].t !== 'com'"), 'nicht wieder einschaltbar'); ok(/Am Wochenende kein Pendeln\./.test(a.text()), 'Hinweis');
  a.$('toggleCom(5)'); ok(!a.$('S.plan[5].parts') && a.$("S.plan[5].t !== 'com'"), 'Tageskarte: nicht wieder einschaltbar');
  ok(!/Doch pendeln|>Pendeln</.test(a.$('ctl0(S.plan[5], 5, true)')), 'Tageskarte zeigt keinen wirkungslosen Knopf zum Einschalten: ' + a.$('ctl0(S.plan[5], 5, true)').replace(/<[^>]+>/g, ' ').trim());
  a.noErrors();
});

/* ---------- Zurücksetzen unter „Details zur Woche“ (bis F70 in der Liste „Woche planen“) ---------- */
const AG_TD = {goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-03-28', hours:7, ftpSrc:'test', test0:true, startDate:'2026-11-09', commuter:true, commute:[false, true, false, true, true, false, false], commuteMin:30};
test('Zurücksetzen unter „Details zur Woche“: weggefallener Fitness-Check kommt zurück, eigene Vormerkung (wp:1) entfällt, kein doppelter Check', async () => {
  const a = await boot({now:at(2026, 11, 11)}); makePlan(a, AG_TD); const P0 = a.$('JSON.stringify(S.plan)'), w2 = a.$('JSON.stringify(genWeek(S.p, 2).map(x => x.t))');
  ok(a.$("S.plan.findIndex(x => x.t === 'test')") >= a.$('todayIdx()'), 'Check diese Woche ab heute');
  a.page('week'); ok(!a.f.contentDocument.querySelector('[onclick="wpReset();resetWeek()"]'), 'unverändert: kein Zurücksetzen'); for (const i of [2, 6, 5]) { a.knopf(i, 'Tag sperren').click(); if (a.$('wpPend')) a.w.wpGo(false); }
  eq(a.$("S.plan.filter(x => x.t === 'test').length"), 0, 'Check fällt weg'); ok(a.$('S.p.testDue && S.p.testDue.wp'), 'nachholen vorgemerkt (wp:1)');
  const btn = a.f.contentDocument.querySelector('[onclick="wpReset();resetWeek()"]'); ok(btn && btn.closest('details.wksum') && /Wochenplan zurücksetzen/.test(btn.textContent), 'Knopf unter „Details zur Woche“'); btn.click();
  eq(a.$('S.blocked'), {}, 'Sperren aufgehoben'); eq(a.$('JSON.stringify(S.plan)'), P0, 'Woche wie neu erzeugt'); eq(a.$("S.plan.filter(x => x.t === 'test').length"), 1, 'Check wieder in dieser Woche');
  ok(!(a.$('S.p.testDue') && a.$('S.p.testDue.wp')), 'eigene Vormerkung zurückgenommen: ' + JSON.stringify(a.$('S.p.testDue')));
  eq(a.$('JSON.stringify(genWeek(S.p, 2).map(x => x.t))'), w2, 'nächste Woche ohne zusätzlichen Check'); a.noErrors();
});
test('Zurücksetzen unter „Details zur Woche“: Sperren der Woche (wpJ) sauber gelöst, fremde Vormerkung bleibt, Sperren danach wie vorher', async () => {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, AG_D({hours:8})); a.$('S.blocked = {}; S.done = {}; save()'); const P0 = a.$('JSON.stringify(S.plan)');
  const k = a.$('S.plan.findIndex((x, i) => i > 3 && x.m > 0 && !wpEvDay(x))'); ok(k > 3, 'Einheit nach heute: ' + k);
  a.$(`wpBlockGo(${k})`); const st1 = a.$('JSON.stringify([S.plan, S.blocked])'); ok(a.$(`S.blocked[${k}] && S.plan[${k}].wpJ`), 'Sperre dieser Woche');
  a.$("S.p.testDue = S.d.testDue = {from:'2026-11-30', w:1}; save()"); a.page('week');
  a.f.contentDocument.querySelector('[onclick="wpReset();resetWeek()"]').click();
  eq(a.$('S.blocked'), {}, 'keine Sperre mehr'); ok(a.$('S.plan.every(x => !x.wpJ && !x.held && !x.wpRep && !x.blocked)'), 'keine Reste der Sperre'); eq(a.$('JSON.stringify(S.plan)'), P0, 'Woche wie vorher');
  eq(a.$('S.p.testDue'), {from:'2026-11-30', w:1}, 'fremde Vormerkung (Krankheit) unangetastet');
  a.$(`wpBlockGo(${k})`); eq(a.$('JSON.stringify([S.plan, S.blocked])'), st1, 'erneut sperren: gleiches Ergebnis'); a.$(`wpBlockGo(${k})`); eq(a.$('JSON.stringify(S.plan)'), P0, 'freigeben: Original');
  ok(!a.$('wpPend') && !a.$('wpMsg') && !a.$('mvAsk'), 'keine offene Rückfrage'); a.noErrors();
});

/* ---------- Sperren und Pendeln in jeder Woche, Ende von „Details zur Woche“ ---------- */
test('F70 statt „nicht alles machbar?“: Sperren und Pendeln in den Details in jeder Woche und vor dem Planstart; „Details zur Woche“ mit Pendeltagen, Zurücksetzen bzw. Löschen', async () => {
  const D = {commuter:true, commute:[false, true, false, true, false, true, true], commuteMin:30, hours:8};
  const a = await agApp(D, {cut:false}); a.page('week'); const doc = a.f.contentDocument, body = () => { const d = doc.querySelector('details.wksum'); d.open = true; return d; }, RS = '[onclick="wpReset();resetWeek()"]', CL = '[onclick^="wpReset();clearOv"]';
  const wt = 'Standard-Pendeltage: Di, Do. Am Wochenende kein Pendeln.', bt = () => body().innerText.replace(/\s+/g, ' ');
  for (const w of [1, 2, 3]) { a.$(`goWeek(${w})`); ok(!/nicht alles machbar|im Voraus planen|Woche planen/.test(a.voll()), `Woche ${w}: alter Abschnitt weg`); ok(bt().includes(wt), `Woche ${w}: Pendeltage ohne Wochenende: ` + bt()); ok(a.knopf(4, 'Tag sperren') && a.knopf(1, w === 1 ? 'Heute nicht pendeln' : 'Nicht pendeln') && a.knopf(4, 'Pendeln'), `Woche ${w}: Sperren und Pendeln`); }
  /* laufende Woche: Zurücksetzen, sobald etwas geändert ist */
  a.$('goWeek(1)'); ok(!body().querySelector(RS), 'unverändert: kein Zurücksetzen'); a.knopf(4, 'Tag sperren').click(); if (a.$('wpPend')) a.w.wpGo(false); const rs = body().querySelector(RS); ok(rs, 'Zurücksetzen'); ok(rs.getBoundingClientRect().height >= 44, 'Tippfläche 44 pt');
  ok(!!(doc.getElementById('fx-wkd').compareDocumentPosition(rs) & 4), 'nach den Tagen'); ok(!body().querySelector(CL) && !/Angaben für diese Woche löschen/.test(bt()), 'diese Woche: kein Löschen'); rs.click(); eq(a.$('S.blocked'), {}, 'zurückgesetzt'); ok(!body().querySelector(RS), 'danach wieder ohne Knopf');
  /* kommende Wochen: Löschen, sobald es Angaben gibt */
  for (const [w, txt] of [[2, 'Angaben für nächste Woche löschen'], [3, 'Angaben für diese Woche löschen']]) { a.$(`goWeek(${w})`); ok(!body().querySelector(CL) && !body().querySelector(RS), `Woche ${w} ohne Angaben: weder Löschen noch Zurücksetzen`);
    const f = a.$('viewPlan.findIndex((x, i) => x.m > 0 && i < 5)'); a.knopf(f, 'Tag sperren').click(); if (a.$('wpPend')) a.w.wpGo(false); ok(a.$(`S.ov[${w}].off[${f}]`), 'Angabe Woche ' + w);
    const cl = body().querySelector(CL); eq(cl && cl.textContent.trim(), txt, 'Löschen angeboten'); await a.tick(30); cl.click(); ok(!a.$(`S.ov[${w}]`), 'gelöscht'); eq(a.$('vw'), w, 'Woche bleibt'); ok(doc.querySelector('details.wksum').open, '„Details zur Woche“ bleibt offen'); }
  a.$('goWeek(1)'); a.knopf(4, 'Tag sperren').click(); if (a.$('wpPend')) a.w.wpGo(false); await a.en(); ok(/Default commute days: Tue, Thu\. No commuting on weekends\./.test(bt()), 'englisch: ' + bt()); ok(/Reset weekly plan/i.test(bt()) && !/zurücksetzen|Pendeltage/.test(bt()), 'Details englisch');
  /* ohne Pendeln: keine Zeile, keine Knöpfe zum Pendeln */
  const n = await agApp({}); n.page('week'); ok(!/Standard-Pendeltage/.test(n.voll())); ok(![...n.det(4).querySelectorAll('button')].some(b => /pendeln/i.test(b.textContent)), 'ohne Pendeln kein Knopf'); ok(/Wochenplan zurücksetzen/.test(n.voll()), 'geänderte Woche: Zurücksetzen');
  /* vor dem Planstart: Sperren und Pendeln als Angabe der Startwoche, Freigeben und Löschen */
  const v = await agApp(D, {cut:false, now:at(2026, 11, 3)}); ok(!v.$('hasStarted(S.p)'), 'Plan beginnt erst'); v.page('week'); const vd = v.f.contentDocument, f = v.$('viewPlan.findIndex((x, i) => x.m > 0 && i < 5 && !x.parts && x.t !== "com" && x.t !== "test")'); ok(f >= 0);
  ok(v.voll().replace(/\s+/g, ' ').includes('Standard-Pendeltage: Di, Do.'), 'Pendeltage'); v.knopf(f, 'Tag sperren').click(); ok(v.$(`S.ov[1].off[${f}]`) && v.$(`viewPlan[${f}].m`) === 0, 'gesperrt'); ok(v.knopf(f, 'Tag wieder freigeben') && !v.knopf(f, 'Pendeln'), 'nur Freigeben'); v.knopf(f, 'Tag wieder freigeben').click(); ok(!v.$('S.ov[1]'), 'freigegeben');
  v.knopf(f, 'Pendeln').click(); eq(v.$(`S.ov[1].com[${f}]`), true, 'Pendeln'); vd.querySelector(CL).click(); ok(!v.$('S.ov[1]'), 'gelöscht');
  a.noErrors(); n.noErrors(); v.noErrors();
});

/* Runde 2: „Angaben für nächste Woche löschen“ nimmt die eigene Vormerkung des Fitness-Checks zurück (kein zweiter Check) */
test('Löschen der nächsten Woche: gesperrter Check-Tag kommt zurück, Vormerkung (wp:1) entfällt, kein zweiter Check', async () => {
  const a = await boot({now:at(2026, 11, 11)}); makePlan(a, {...AG_TD, test0:false}); const t = a.$('testWeeks(S.p).find(w => w > 2)'); ok(t > 2, 'Testwoche ' + t);
  a.setNow(at(2026, 11, 9 + 7 * (t - 2) + 1)); a.$('render()'); eq(a.$('S.wk'), t - 1, 'Woche davor');
  const i = a.$(`genWeek(S.p, ${t}).findIndex(x => x.t === 'test')`), w2 = a.$(`JSON.stringify(genWeek(S.p, ${t + 1}).map(x => x.t))`); ok(i >= 0, 'Check in der nächsten Woche');
  a.page('week'); a.$(`goWeek(${t})`);
  for (const j of [i, 0, 1, 2, 3, 4, 5, 6]) { if (!a.$(`genWeek(S.p, ${t}).some(x => x.t === 'test')`)) break; if (!a.$(`((S.ov || {})[${t}] || {off:{}}).off[${j}]`)) a.$(`wpOff(${t}, ${j}); if (wpPend) wpGo(false)`); } /* Check rutscht zuerst auf einen anderen Tag */
  ok(a.$(`S.ov[${t}] && S.ov[${t}].off[${i}]`) && !a.$(`genWeek(S.p, ${t}).some(x => x.t === 'test')`), 'Check fällt in der Woche weg'); ok(a.$(`S.p.testDue && S.p.testDue.wp && S.p.testDue.w === ${t}`), 'Vormerkung wp:1');
  const cl = a.f.contentDocument.querySelector('[onclick^="wpReset();clearOv"]'); ok(cl, 'Löschen angeboten'); cl.click();
  ok(!a.$(`S.ov[${t}]`), 'gelöscht'); ok(!(a.$('S.p.testDue') && a.$('S.p.testDue.wp')), 'Vormerkung zurückgenommen: ' + JSON.stringify(a.$('S.p.testDue')));
  eq(a.$(`genWeek(S.p, ${t}).filter(x => x.t === 'test').length`), 1, 'Check wieder in der Woche'); eq(a.$(`JSON.stringify(genWeek(S.p, ${t + 1}).map(x => x.t))`), w2, 'kein zweiter Check danach'); a.noErrors();
});
