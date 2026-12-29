/* Wochenplan: Zurücksetzen lässt die Vergangenheit unberührt, Trainingstag → Pendeltag */
R.file = 'week-edit';
const wDat = d => ({goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-03-28', hours:7, commuter:true, commute:[true, false, false, false, false, false, false], commuteMin:30, ...d});
const THU = at(2026, 11, 12);

test('Zurücksetzen: vergangene und erledigte Tage bleiben unverändert', async () => {
  const a = await boot({now:THU}); makePlan(a, wDat({})); eq(a.$('todayIdx()'), 3);
  a.$("S.plan[0] = {...S.plan[0], n:'Montag geändert', m:77, mark:1}; S.plan[2] = {...S.plan[2], n:'Mittwoch geändert', mark:1}; S.done[1] = true; S.plan[1] = {...S.plan[1], n:'Dienstag erledigt', mark:1}; S.blocked[0] = true; S.blocked[5] = true; S.plan[5] = {...S.plan[5], n:'Samstag geändert', mark:1}");
  a.$("note('Mo gesperrt', 'x', 0); note('Sa gesperrt', 'y', 5)");
  const before = a.$('JSON.stringify(S.plan.slice(0, 3))');
  a.$('resetWeek()');
  eq(a.$('JSON.stringify(S.plan.slice(0, 3))'), before, 'Mo bis Mi unverändert');
  eq(a.$('S.blocked[0]'), true, 'Sperre in der Vergangenheit bleibt'); eq(a.$('S.blocked[5]'), undefined, 'Sperre in der Zukunft entfällt');
  ok(!a.$('S.plan[5].mark'), 'Samstag neu erzeugt'); eq(a.$('JSON.stringify(S.plan.slice(3))'), a.$('JSON.stringify(genWeek(S.p, S.wk).slice(3))'), 'ab heute wie neu erzeugt');
  ok(a.$("S.log.some(l => l.title === 'Mo gesperrt')") && !a.$("S.log.some(l => l.title === 'Sa gesperrt')"), 'Hinweise der Vergangenheit bleiben');
  a.noErrors();
});

test('Zurücksetzen: auf einen vergangenen Tag vorgezogene Einheit kommt nicht doppelt', async () => {
  const a = await boot({now:THU}); makePlan(a, wDat({}));
  const j = a.$('S.plan.findIndex((x, i) => i > 3 && x.m > 0)'); ok(j > 3, 'Einheit nach heute vorhanden');
  a.$(`S.plan[2] = {...S.plan[${j}], moved:true, from:${j}}; S.plan[${j}] = {...REST}; S.done[2] = true; resetWeek()`);
  eq(a.$(`S.plan[${j}].t`), 'rest', 'ursprünglicher Tag bleibt frei'); eq(a.$('S.plan[2].from'), j);
});

test('Trainingstag morgen lässt sich zum Pendeltag machen und zurück', async () => {
  const a = await boot({now:THU}); makePlan(a, wDat({}));
  a.$("S.plan[4] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}; S.blocked = {}");
  ok(a.$('comAble(S.plan[4])'), 'umwandelbar'); a.page('week'); ok(!/pendeln/i.test(a.$('ctl0(S.plan[4], 4, true)')), 'kein zweiter Knopf in der Tageskarte'); const kn = a.pend(4); ok(a.$('wpComOk(S.wk, 4)') && kn && kn.getAttribute('onclick') === 'wpCom(1,4)', 'Pendeln in der Pendelzeile (F70: statt „Woche planen“)');
  const orig = a.$('JSON.stringify(S.plan[4])');
  a.$('toggleCom(4)'); eq(a.$('S.plan[4].parts.length'), 2, 'Hin- und Rückweg'); ok(a.$('S.plan[4].comAdd'));
  ok(a.$('S.plan[4].parts[0].iv') && a.$('S.plan[4].parts[1].lo') === 45, 'Intervalle auf dem Hinweg, Rückweg locker');
  eq([a.pend(4).getAttribute('aria-pressed'), a.pend(4).disabled], ['true', false], 'Rückweg angeboten');
  a.$('toggleCom(4)'); eq(a.$('JSON.stringify(S.plan[4])'), orig, 'wiederhergestellt'); a.noErrors();
});

test('Kein Pendeln für Tage in der Vergangenheit, erledigte Tage oder ohne Pendeln im Profil', async () => {
  const a = await boot({now:THU}); makePlan(a, wDat({}));
  a.$('S.done[4] = true'); ok(!a.$('wpComOk(S.wk, 4)') && !/toggleCom\(4\)/.test(a.$('ctl0(S.plan[4], 4, true)')), 'erledigt: kein Pendeln');
  ok(!a.$('wpComOk(S.wk, 2)') && !/toggleCom\(2\)/.test(a.$('ctl0(S.plan[2], 2, true)')), 'Vergangenheit: kein Pendeln');
  const b = await boot({now:THU}); makePlan(b, wDat({commuter:false, commute:[false, false, false, false, false, false, false]}));
  eq(b.$('comAble(S.plan.find(x => x.m > 0))'), false);
});

/* Fitness-Check fällt wegen Befinden aus → wird nachgeholt, auch nach einer Planänderung */
const tDat = d => ({goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-03-28', hours:7, ftpSrc:'test', test0:true, startDate:'2026-11-09', ...d});
const hasTest = L => L.some(x => x && x.t === 'test');
for (const lv of ['neck', 'heavy', 'sick']) test(`Fitness-Check bei „${lv}“: vorgemerkt und in dieser oder der nächsten Woche nachgeholt`, async () => {
  const a = await boot({now:at(2026, 11, 9)}); makePlan(a, tDat({}));
  const i = a.$("S.plan.findIndex(x => x.t === 'test')"); ok(i >= 0, 'Test in Woche 1'); a.setNow(at(2026, 11, 9 + i)); a.$('render()');
  a.$(`feelDay(${i}, '${lv}')`); await a.tick(5); a.$('render()');
  ok(a.$('S.p.testDue') && a.$('testOwed(S.p)'), 'offen vorgemerkt'); ok(a.$("S.log.some(l => l.title === 'Fitness-Check verschoben')"), 'Hinweis');
  const now = a.$('S.plan.slice(' + (i + 1) + ')'), nx = a.$('genWeek(S.p, 2)'); ok(hasTest(now) || hasTest(nx), 'in dieser Woche nach dem Tag oder in der Vorschau der nächsten Woche');
  ok(!(hasTest(now) && hasTest(nx)), 'nicht doppelt');
  a.setNow(at(2026, 11, 17)); a.$('render()'); if (!hasTest(now)) ok(hasTest(a.$('S.plan')), 'in Woche 2 eingeplant'); a.noErrors();
});

test('Fitness-Check: „Etwas müde“ lässt den Test stehen, Zurücknehmen löscht die Vormerkung', async () => {
  const a = await boot({now:at(2026, 11, 9)}); makePlan(a, tDat({}));
  const i = a.$("S.plan.findIndex(x => x.t === 'test')"); a.setNow(at(2026, 11, 9 + i)); a.$('render()');
  a.$(`feelDay(${i}, 'tired')`); eq(a.$(`S.plan[${i}].t`), 'test'); ok(!a.$('S.p.testDue'));
  a.$(`feelDay(${i}, 'neck')`); ok(a.$('S.p.testDue')); a.$(`feelDay(${i}, 'tired')`); ok(!a.$('S.p.testDue'), 'wieder aufgehoben');
});

test('Fitness-Check bleibt offen, wenn der Plan danach angepasst wird', async () => {
  const a = await boot({now:at(2026, 11, 9)}); makePlan(a, tDat({}));
  const i = a.$("S.plan.findIndex(x => x.t === 'test')"); a.setNow(at(2026, 11, 9 + i)); a.$('render()');
  a.$(`feelDay(${i}, 'sick')`); await a.tick(5); const due = a.$('S.p.testDue.from');
  a.$('S.edit = true; S.d.hours = 8; finish()'); a.noErrors('Anpassen');
  eq(a.$('S.p.testDue && S.p.testDue.from'), due, 'Vormerkung erhalten'); ok(a.$('testOwed(S.p)'), 'weiter offen');
  a.setNow(at(2026, 11, 17)); a.$('render()'); a.setNow(at(2026, 11, 24)); a.$('render()'); ok(hasTest(a.$('S.plan')) || hasTest(a.$('genWeek(S.p, 4)')), 'Test wird nachgeholt');
});

/* Fitness-Checks bei Pendlern: Sind alle Trainingstage unter der Woche Pendeltage, steht der Test trotzdem im Plan (nie auf einem Pendeltag) */
const pDat = d => ({goal:'event', eventName:'X', eventDate:'2027-10-10', dist:150, hm:2000, ftp:300, weight:75, hours:8, commuter:true, commuteMin:45, startDate:'2026-11-03', ...d});
for (const cm of [[0, 1, 1, 1, 1, 0, 0], [0, 1, 1, 1, 1, 1, 0]]) test(`Pendeltage ${cm.join('')}: jede Testwoche enthält den Fitness-Check`, async () => {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, pDat({commute:cm.map(Boolean), avail:[false, true, true, true, true, true, true]}));
  const tw = a.$('testWeeks(S.p)'); ok(tw.length >= 4, 'Testwochen ' + tw);
  for (const w of tw) { const pl = a.$(`genWeek(S.p, ${w})`), i = pl.findIndex(x => x.t === 'test'); ok(i >= 0, `Woche ${w}: Test fehlt`); if (i >= 0) ok(!cm[i] && !pl[i].parts, `Woche ${w}: nicht auf einem Pendeltag`); }
});

test('Laufende Testwoche ohne Test (älterer Plan) bekommt ihn einmalig nachgetragen', async () => {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, pDat({commute:[false, true, true, true, true, false, false], avail:[false, true, true, true, true, true, true]}));
  const w = a.$('testWeeks(S.p)')[0]; a.setNow(new Date(a.$('S.p.start') + 'T09:30:00').getTime() + ((w - 1) * 7 + 1) * 864e5); a.$('render()'); eq(a.$('S.wk'), w);
  a.$("S.plan = S.plan.map(x => x.t === 'test' ? {...REST} : x); delete S.p.tdCur; render()");
  ok(a.$("S.plan.some(x => x.t === 'test')"), 'nachgetragen'); ok(a.$("S.log.some(l => l.title === 'Fitness-Check eingeplant')"), 'Hinweis');
  a.$("S.plan = S.plan.map(x => x.t === 'test' ? {...REST} : x); render()"); ok(!a.$("S.plan.some(x => x.t === 'test')"), 'nur einmal, eigene Entscheidung bleibt'); a.noErrors();
});

/* „Wusstest du schon?“: Hinweise zu den neuen Funktionen, ohne Neuigkeiten-Fenster */
const DYK_NEW = ['logbook', 'commute', 'move', 'variant', 'seasonchk', 'evall', 'vac', 'tb', 'age', 'seq', 'mob', 'tire'];
test('Wusstest du schon: neue Hinweise vorhanden, übersetzt, Knöpfe führen ohne Fehler zur Seite', async () => {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, {goal:'event', eventName:'Hauptrennen', eventDate:'2027-07-10', commuter:true, commute:[false, true, false, true, false, false, false], commuteMin:30}, [{name:'Vorbereitung', date:'2027-05-02', prio:'B'}]);
  const D = a.$('DYK'), ids = D.map(t => t[0]); DYK_NEW.forEach(k => ok(ids.includes(k), 'fehlt: ' + k)); eq(new Set(ids).size, ids.length, 'eindeutige Kennungen');
  const L = a.$('dykList()').map(t => t[0]); ['logbook', 'commute', 'seasonchk', 'evall', 'tire', 'age'].forEach(k => ok(L.includes(k), 'passt zum Plan: ' + k));
  for (const k of DYK_NEW) { const t = D.find(x => x[0] === k); a.page(null); a.$(`dykGo(${JSON.stringify(t[3])})`); ok(a.text().length > 50, 'Seite für ' + k); }
  a.noErrors('Knöpfe');
  await a.en(); for (const k of DYK_NEW) { const t = D.find(x => x[0] === k); ok(a.w.trText(t[1]) !== t[1], 'englisch: ' + k); ok(a.w.trText(t[2]) !== t[2], 'Knopf englisch: ' + k); }
});

test('Fehlerkorrekturen (Versionen 189 bis 191) zeigen kein Neuigkeiten-Fenster', async () => {
  const a = await boot(); ok(a.$('APP_VERSION') >= 191); [189, 190, 191].forEach(v => eq(a.$(`WN_DATA["${v}"]`), undefined)); /* Build-ID: seit v192 (neue Funktionen F24/F25) wieder neu */
  eq(a.$('wnItems(188, 191).n'), 0, 'keine Einträge für das Fenster');
});

/* Website mit CSP ohne 'unsafe-eval': Hinweis-Knöpfe dürfen keinen zur Laufzeit erzeugten Code brauchen */
test('Wusstest du schon: jeder Knopf wirkt auch ohne eval (wie unter der CSP der Website)', async () => {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, {goal:'event', eventName:'Hauptrennen', eventDate:'2027-07-10', commuter:true, commute:[false, true, false, true, false, false, false], commuteMin:30}, [{name:'Vorbereitung', date:'2027-05-02', prio:'B'}]);
  const D = a.$('DYK').filter(t => t[3]);
  a.w.Function = function(){ throw new a.w.EvalError('CSP: eval blockiert'); }; a.w.open = () => { a.w.__opened = (a.w.__opened || 0) + 1; return null; };
  for (const t of D) {
    a.$('hsEdit = false; hsWgOffen = -1'); a.page(null); a.$('instHelp = false'); const pg0 = a.$('pg'), before = a.text();
    a.$(`dykGo(${JSON.stringify(t[3])})`); await a.tick(100);
    const changed = a.$('pg') !== pg0 || a.text() !== before || (t[0] === 'team' && a.w.__opened) || (t[0] === 'inst' && a.$('instHelp') === true) || (t[0] === 'wkprof' && !!a.f.contentDocument.querySelector('#fx-wk.dyk-hit')) || (['coantw', 'comin', 'cbf'].includes(t[0]) && !!a.f.contentDocument.querySelector('#fx-cocard.dyk-hit')) || (t[0] === 'hs' && !!a.f.contentDocument.querySelector('#fx-hs.dyk-hit') && a.f.contentDocument.activeElement === a.f.contentDocument.getElementById('fx-hs')) || (t[0] === 'hsl' && !!a.f.contentDocument.querySelector('#fx-hswg.dyk-hit') && !!a.f.contentDocument.activeElement.closest('#fx-hswg')); /* F51: Anker sind die Antwort-Kacheln der Coach-Karte auf Heute; F60: der Knopf „Minimieren“; F61: der Knopf „Startseite anpassen“ */
    ok(changed, `Knopf „${t[2]}“ (${t[0]}) bleibt folgenlos`);
  }
  ok(!/new Function|\beval\(/.test(a.$('dykGo.toString() + dykRun.toString()')), 'kein eval im Code'); a.noErrors('Knöpfe');
});

/* Kacheln: gleich groß, ob ausgewählt oder nicht; Wochentagsreihen als Raster */
test('Kacheln: Wochentage und Monate gleich breit und hoch, ausgewählt wie nicht ausgewählt', async () => {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, {goal:'event', eventName:'Hauptrennen', eventDate:'2027-07-10', commuter:true, commute:[false, true, false, true, false, false, false], commuteMin:30, startDate:'2026-11-09'});
  a.f.style.width = '375px'; a.f.style.height = '800px'; const doc = a.f.contentDocument;
  const same = (sel, what) => { const L = [...doc.querySelectorAll(sel)]; ok(L.length >= 2, what + ': Elemente gefunden (' + L.length + ')'); const r = L.map(e => e.getBoundingClientRect()), w = r.map(q => Math.round(q.width)), h = r.map(q => Math.round(q.height));
    ok(Math.max(...w) - Math.min(...w) <= 1, `${what}: Breiten ${w}`); ok(Math.max(...h) - Math.min(...h) <= 1, `${what}: Höhen ${h}`); };
  a.$("S.d.tb = S.p.tb = {on:true, prof:{w:{h:8, days:4, avail:[false, true, false, true, true, false, true]}, s:{h:12, days:4, avail:[false, true, true, true, true, false, true]}}, mon:['w','w','w','s','s','s','s','s','s','w','w','w']}");
  a.page('settings'); a.$("goPg('set-ali')"); [...doc.querySelectorAll('#fx-tb .chips')].forEach((c, k) => { c.id = c.id || 'chk' + k; same('#' + c.id + ' > *', 'Zeitbudget Wochentage ' + k); });
  same('#fx-tb [onclick^="tbMon"]', 'Monate');
  /* F70: Statt der Kachelreihen „Kein Training möglich“ steht der Knopf in den Details jedes Tages, alle gleich groß; Pendeln in der Zeile unter den Tagen */
  a.page('week'); a.$('goWeek(S.wk + 2)'); const P3 = a.$('viewPlan.map(x => x.m)'), f3 = P3.findIndex(m => m > 0); a.det(f3); [...doc.querySelectorAll('#fx-wkt .dgrid > button')].forEach(b => { b.classList.add('t-dg'); }); ok(doc.querySelectorAll('.t-dg').length >= 2, 'Knöpfe in den Details'); same('.t-dg', 'Knöpfe des Tages');
  const mk = c => { const e = doc.createElement('button'); e.className = c; e.textContent = 'Mo'; doc.getElementById('app').appendChild(e); return getComputedStyle(e); }, B = mk('btn'), G = mk('ghost'); eq(B.borderTopWidth, G.borderTopWidth, 'gleicher Rahmen bei btn und ghost'); eq(B.borderLeftWidth, G.borderLeftWidth);
  a.f.style.width = ''; a.f.style.height = ''; a.noErrors();
});

/* Hinweis-Knöpfe landen direkt am Feld */
test('Wusstest du schon: Knopf landet direkt im passenden Abschnitt und Feld', async () => {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, {goal:'event', eventName:'Hauptrennen', eventDate:'2027-07-10', commuter:true, commute:[false, true, false, true, false, false, false], commuteMin:30, startDate:'2026-11-09'});
  const doc = a.f.contentDocument, D = a.$('DYK');
  D.filter(t => /dykSet\('settings'/.test(t[3] || '')).forEach(t => { const k = t[3].match(/dykSet\('settings','(\w+)'\)/)[1]; ok(a.$(`!!DYK_AT['${k}']`), 'Ziel festgelegt für ' + t[0]); });
  for (const [act, id, foc] of [["dykSet('settings','vac')", 'fx-vac', 'date'], ["dykSet('settings','tb')", 'fx-tb', 'checkbox'], ["dykSet('settings','age')", 'fx-age', 'bdD'], ["dykSet('settings','hr')", 'fx-hr', 'hrMaxI'], ['dykWeek()', 'fx-wkt', 'submit']]) {
    a.page(null); a.$(`dykGo(${JSON.stringify(act)})`); await a.tick(150);
    ok(doc.getElementById(id), `${act}: Abschnitt ${id} vorhanden`); const f = doc.activeElement; if (foc) ok(f && (f.id === foc || f.type === foc), `${act}: Feld ${foc} hat den Fokus (${f && (f.id || f.type)})`);
  }
  const f = doc.activeElement, i = wtGew(a)[0]; eq(f.textContent.trim(), 'Tag sperren', 'Woche: Fokus auf „Tag sperren“'); eq(f.getAttribute('onclick'), `wpOff(1,${i})`, 'des gewählten Tages'); ok(i >= a.$('todayIdx()') && wtOffenDet(a) && f.getBoundingClientRect().height >= 44, 'ab heute, Details offen, sichtbar'); ok(!/nicht alles machbar|Woche planen/.test(a.voll()), 'alte Karte und alter Abschnitt weg'); a.noErrors();
  /* vor dem Planstart führt derselbe Hinweis zum Knopf der Startwoche */
  const b = await boot(); makePlan(b, {goal:'event', eventName:'Hauptrennen', eventDate:'2027-07-10', startDate:'2026-12-10'}); b.page(null); b.$("dykGo('dykWeek()')"); await b.tick(150); eq(b.f.contentDocument.activeElement.getAttribute('onclick'), `toggleOff(1,${wtGew(b)[0]})`, 'vor dem Start'); b.noErrors();
});

/* Nachgeholter Fitness-Check: der nächste reguläre Check liegt mindestens 5 Wochen danach, nie in Erholung oder Taper (Fachregel 22.11.2026) */
test('Nachholtest schiebt den nächsten Check auf mindestens 5 Wochen Abstand, ohne Nachholtest bleibt alles gleich', async () => {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, pDat({commute:[false, false, false, false, false, false, false]}));
  const base = a.$('testWeeks0(S.p)'); eq(a.$('testWeeks(S.p)'), base, 'ohne Nachholtest unverändert'); ok(base.length >= 4, 'Testwochen ' + base);
  const T = base.filter(w => w > 2), t2 = T[0], t3 = T[1], mk = t3 - 2, tS = a.$('testTaper(phases(S.p))');
  a.$(`S.wk = ${t2}; S.p.testDue = {w:${t2}, from:addD(S.p.start, ${(mk - 1) * 7})}`);
  const tw = a.$('testWeeks(S.p)'), after = tw.filter(w => w > mk);
  ok(tw.filter(w => w < t2).join() === base.filter(w => w < t2).join(), 'vergangene Wochen unverändert');
  ok(!after.length || after[0] >= mk + 5, `nächster Check ${after[0]} mindestens 5 Wochen nach Woche ${mk}`);
  for (let k = 1; k < after.length; k++) ok(after[k] - after[k - 1] >= 5 || base.includes(after[k]), `Abstand ${after[k - 1]} → ${after[k]}`);
  ok(after.every(w => !a.$(`testBad(phases(S.p), ${w})`) && w < tS - 1), 'nie in Erholung, Taper oder der Woche davor: ' + after);
  a.$(`S.p.xTests = [${mk + 1}]`); ok(a.$('testWeeks(S.p)').includes(mk + 1), 'selbst angelegter Check bleibt');
  a.$(`delete S.p.xTests; S.p.res = {${mk}:{ftp:300, st:'ok'}}`); const tw2 = a.$('testWeeks(S.p)');
  ok(tw2.filter(w => w > mk)[0] >= mk + 5, 'auch nach gemachtem Nachholtest: ' + tw2);
  /* Verschiebung bleibt, wenn die ursprüngliche Woche vorbei ist (kein „ausgelassen“, kein zweiter Nachholtest) */
  a.$(`S.wk = ${t3 + 1}`); eq(a.$('testWeeks(S.p)'), tw2, 'nach der ursprünglichen Woche unverändert'); a.noErrors();
});

/* Fehler „Fitness-Check verschoben, nächste Woche schon wieder einer“: Testwoche t2 ausgelassen (owedSince), Test in Woche t3−1
   nachgeholt. Der nächste reguläre Check t3 rückt auf mindestens 5 Wochen Abstand, auch wenn die flüchtigen Merker weg sind. */
for (const [nm, mk] of [['nur Ergebnis', d => `S.p.res = {${d}:{ftp:305, st:'ok'}}`], ['nur als erledigt markiert', d => `S.p.testDone = [${d}]`],
  ['Nachholtermin gelöscht', d => `S.p.testDue = {w:${d - 1}, from:addD(S.p.start, ${(d - 2) * 7})}; S.p.res = {${d}:{ftp:305, st:'ok'}}; delete S.p.testDue`]])
  test(`Nachgeholter Check (${nm}): kein regulärer Check in der Woche danach`, async () => {
    const a = await boot({now:at(2026, 11, 12)}); makePlan(a, pDat({commute:[false, false, false, false, false, false, false]}));
    const T = a.$('testWeeks0(S.p)').filter(w => w > 2), t2 = T[0], t3 = T[1], d = t3 - 1; ok(d > t2, `Wochen ${t2} ${t3}`);
    a.$(`S.p.owedSince = ${t2}; S.wk = ${d}; ${mk(d)}`);
    for (const cw of [d, t3]) {
      a.$(`S.wk = ${cw}`); const tw = a.$('testWeeks(S.p)');
      ok(!tw.includes(t3), `Woche ${cw}: Woche ${t3} kein Check mehr (${tw})`);
      ok(tw.filter(w => w > d).every(w => w >= d + 5), `Woche ${cw}: Abstand mindestens 5 Wochen nach ${d} (${tw})`);
      ok(!a.$(`genWeek(S.p, ${t3}).some(x => x && x.t === 'test')`), `Woche ${cw}: Wochenplan ${t3} ohne Check`);
      ok(!a.$(`testDueWeek(S.p, ${t3})`), `Woche ${cw}: kein offener Nachholtest in ${t3}`);
    }
    a.noErrors();
  });

/* Gemachte Checks als Anker (Fachregel 22.11.2026, Variante A): nur reguläre Wochen → unverändert; früher Check → Folgecheck ≥ d+5,
   nie in Erholung, Taper oder Woche davor; Starttest und Abschlusstest beim FTP-Ziel bleiben fest */
for (const [nm, dat] of [['Rhythmus 3:1', pDat({commute:[false, false, false, false, false, false, false]})],
  ['Rhythmus 2:1', pDat({commute:[false, false, false, false, false, false, false], birthDate:'1990-01-01', rhythm:'2:1'})],
  ['FTP-Ziel', {goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-03-28', hours:7, startDate:'2026-11-03', commute:[false, false, false, false, false, false, false]}]])
  test(`Gemachter Check als Anker (${nm})`, async () => {
    const a = await boot({now:at(2026, 11, 12)}); makePlan(a, dat);
    const base = a.$('testWeeks0(S.p)'), tot = a.$('phases(S.p).pop().to'), tS = a.$('testTaper(phases(S.p))'), w0 = a.$('t0W(S.p)');
    if (nm === 'Rhythmus 2:1') eq(a.$('rhyN(S.p)'), 3); else if (nm === 'Rhythmus 3:1') eq(a.$('rhyN(S.p)'), 4);
    const T = base.filter(w => w > 2); ok(T.length >= 2, 'Testwochen ' + base);
    a.$(`S.p.res = {${T.slice(0, 2).map(w => `${w}:{ftp:240, st:'ok'}`).join(', ')}}; S.p.testDone = [${T[0]}]; S.wk = ${T[1] + 1}`);
    eq(a.$('testWeeks(S.p)'), base, 'nur reguläre Wochen gemacht: unverändert');
    const d = T[1] - 2; a.$(`S.p.res = {${T[0]}:{ftp:240, st:'ok'}, ${d}:{ftp:245, st:'ok'}}; delete S.p.testDone; S.wk = ${d + 1}`);
    const tw = a.$('testWeeks(S.p)'), after = tw.filter(w => w > d && !(nm === 'FTP-Ziel' && w === tot));
    ok(tw.includes(T[0]), `gemachter regulärer Check ${T[0]} bleibt (${tw})`);
    ok(!after.length || after[0] >= d + 5, `Folgecheck mindestens 5 Wochen nach ${d} (${tw})`);
    ok(after.every(w => w < tS - 1 && !a.$(`testBad(phases(S.p), ${w})`)), 'nie in Erholung, Taper oder der Woche davor: ' + after);
    if (w0) ok(tw.includes(w0), 'Starttest bleibt');
    if (nm === 'FTP-Ziel') ok(tw.includes(tot), `Abschlusstest Woche ${tot} bleibt (${tw})`);
    a.$(`S.wk = ${d + 3}`); eq(a.$('testWeeks(S.p)'), tw, 'später unverändert');
    /* Code-Prüfung: Ein gefahrenes Zwischenevent mit „Test“ im Namen ist kein Check und verschiebt nichts */
    a.$(`S.p.res = {${T[0]}:{ftp:240, st:'ok'}}; S.p.exe = {'${T[1] - 2}-5':{plan:'C-Event: Testrennen', min:90}}; S.wk = ${T[1] - 1}`);
    eq(a.$('testWeeks(S.p)'), base, 'C-Event „Testrennen“ ist kein Anker'); a.noErrors();
  });

/* Fehler nach #46: Check nachgeholt (Woche 3), regulären Check in Woche 7 statt 8 gemacht. Woche 7 behält ihren Check (Plan, Übersicht),
   Woche 8 bekommt keinen neuen, der nächste liegt mindestens 5 Wochen nach 7, nie in Erholung oder Taper; auch nach „Wochenplan zurücksetzen“ */
const ftEx7 = "'7-4':{plan:'Fitness-Check: 20-Min-Test', min:60, x:{t:'test'}, rmpT:1}";
for (const [nm, dat] of [['Nachholung über Einheit, Ergebnis', `S.p.exe = {'3-3':{plan:'Fitness-Check (nachgeholt): 20-Min-Test', min:60}}; S.p.res = {3:{ftp:300, st:'on'}, 7:{ftp:306, st:'on'}}`],
  ['Nachholung über Einheit, gefahrene Test-Einheit ohne Ergebnis', `S.p.exe = {'3-3':{plan:'Fitness-Check (nachgeholt): 20-Min-Test', min:60}, ${ftEx7}}; S.p.res = {3:{ftp:300, st:'on'}}`],
  ['Nachholung über Einheit, Einheit und Ergebnis', `S.p.exe = {'3-3':{plan:'Fitness-Check (nachgeholt): 20-Min-Test', min:60}, ${ftEx7}}; S.p.res = {3:{ftp:300, st:'on'}, 7:{ftp:306, st:'on'}}`],
  ['Nachholtermin, Ergebnis', `S.p.testDue = {w:3, from:'2026-11-16'}; S.p.res = {3:{ftp:300, st:'on'}, 7:{ftp:306, st:'on'}}`],
  ['Nachholtermin, Einheit ohne Ergebnis', `S.p.testDue = {w:3, from:'2026-11-16'}; S.p.exe = {${ftEx7}}`]])
  test(`Check in Woche 7 gemacht (${nm}): bleibt sichtbar, Woche 8 ohne Check`, async () => {
    const a = await boot({now:at(2026, 11, 2)});
    makePlan(a, {goal:'event', eventName:'X', eventDate:'2027-10-03', dist:150, hm:2000, fmt:'mara', ftp:305, weight:85.8, hours:7, commuter:true, commute:[false, true, true, false, false, false, false], commuteMin:55});
    eq(a.$('testWeeks0(S.p)'), [5, 13, 21, 29, 37, 45], 'Basis-Testwochen'); eq(a.$('testWeeks(S.p)'), a.$('testWeeks0(S.p)'), 'ohne Anker unverändert');
    a.$(`${dat}; S.wk = 8; save()`);
    const tw = a.$('testWeeks(S.p)'), tS = a.$('testTaper(phases(S.p))'), nx = tw.filter(w => w > 7);
    ok(tw.includes(7), `Woche 7 ist Testwoche (${tw})`); ok(!tw.includes(8), `Woche 8 keine Testwoche (${tw})`);
    eq(tw.filter(w => w > 3), [7, 13, 21, 29, 37, 45], 'Check in 7 ersetzt den regulären Check 5, ab 13 wie geplant (Fachregel 21.12.2026)');
    ok(nx[0] >= 12, `nächster Check ${nx[0]} mindestens 5 Wochen nach 7`);
    ok(nx.every(w => w < tS - 1 && !a.$(`testBad(phases(S.p), ${w})`)), 'nie in Erholung, Taper oder der Woche davor: ' + nx);
    ok(a.$('genWeek(S.p, 7).some(x => x && x.t === "test")'), 'Wochenplan 7 enthält den Check');
    ok(!a.$('genWeek(S.p, 8).some(x => x && x.t === "test")'), 'Wochenplan 8 ohne Check');
    ok(!a.$('testOwed(S.p)') && !a.$('testDueWeek(S.p, 8)'), 'kein offener Nachholtest');
    ok(/Woche 7/.test(a.$('msPage(S.p)')), 'Übersicht der Checks zeigt Woche 7');
    if (/7:\{ftp/.test(dat)) ok(/Woche 7[^]*?306 W/.test(a.$('msPage(S.p)')), 'Woche 7 mit Ergebnis 306 W');
    /* Laufende Woche 8 mit altem gespeicherten Check: Zurücksetzen erzeugt sie ohne Check, tdFix fügt keinen ein */
    const b = await boot({now:at(2026, 12, 21), store:a.store()}); eq(b.$('S.wk'), 8, 'laufende Woche 8');
    b.$('S.plan[3] = {...TESTX(S.p)}; resetWeek(); tdFix(S.p)');
    ok(!b.$('S.plan.some(x => x && x.t === "test")'), 'nach dem Zurücksetzen kein Check in Woche 8: ' + b.$('S.plan.map(x => x.n)'));
    b.$('delete S.p.owedSince; tdFix(S.p)'); ok(!b.$('S.plan.some(x => x && x.t === "test")'), 'tdFix fügt keinen Check ein');
    a.noErrors(); b.noErrors();
  });

/* Zuordnung gemachter Checks (Fachregel 21.12.2026): erst in Woche 10 gemacht → ersetzt 5, 13 rückt auf mindestens 15;
   Nachholtest und vorgezogener Check in derselben Lücke → nur der erste ersetzt, der zweite ist Anker */
test('Gemachter Check ersetzt höchstens einen regulären Check, Folgecheck mit 5 Wochen Abstand', async () => {
  const a = await boot({now:at(2026, 11, 2)});
  makePlan(a, {goal:'event', eventName:'X', eventDate:'2027-10-03', dist:150, hm:2000, fmt:'mara', ftp:305, weight:85.8, hours:7, commuter:true, commute:[false, true, true, false, false, false, false], commuteMin:55});
  eq(a.$('testWeeks0(S.p)'), [5, 13, 21, 29, 37, 45], 'Basis-Testwochen');
  a.$("S.p.exe = {'3-3':{plan:'Fitness-Check (nachgeholt): 20-Min-Test', min:60}}; S.p.res = {3:{ftp:300, st:'on'}, 10:{ftp:306, st:'on'}}; S.wk = 11");
  let tw = a.$('testWeeks(S.p)'); ok(tw.includes(10) && !tw.includes(5) && !tw.includes(8), `10 ersetzt 5 (${tw})`);
  const n13 = tw.filter(w => w > 10)[0]; ok(n13 >= 15 && !a.$(`testBad(phases(S.p), ${n13})`), `13 rückt auf ${n13} (mindestens 15, erlaubte Woche)`);
  if (!a.$('testBad(phases(S.p), 15)')) eq(n13, 15, '13 → 15');
  a.$("S.p.res = {6:{ftp:300, st:'on'}, 9:{ftp:306, st:'on'}}; S.p.exe = {}; S.wk = 10");
  tw = a.$('testWeeks(S.p)'); ok(tw.includes(6) && tw.includes(9) && !tw.includes(5), `6 ersetzt 5, 9 bleibt sichtbar (${tw})`);
  ok(!tw.includes(13) && tw.filter(w => w > 9)[0] >= 14, `9 ersetzt nicht zusätzlich 13, Abstand zu 9 (${tw})`);
  a.noErrors();
});

/* Befinden und „Locker statt hart“: Schnappschuss vor der Änderung, „Rückgängig“ stellt den Plan exakt wieder her */
async function weUndoBack(a){
  const v = await a.$('bkGet(bkUndo.k)'); ok(v && v.state, 'Schnappschuss im Gerät'); a.w.bkWriteRaw(v);
  const b = await boot({now:THU, store:a.store()}); return b.$('JSON.stringify(S.plan)');
}
for (const [nm, act] of [['Befinden „Richtig platt“', "feelDay(3, 'heavy')"], ['Befinden mit Grund', "feelDayWhy(3, 'tired', 'sleep')"], ['Locker statt hart', 'easyDay(3)']]) test(`${nm}: Schnappschuss, Rückgängig stellt den Plan wieder her`, async () => {
  const a = await boot({now:THU}); makePlan(a, wDat({commute:[false, false, false, false, false, false, false]}));
  a.$("S.plan[3] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}; save(); bkUndo = null; render()");
  const before = a.$('JSON.stringify(S.plan)');
  a.$(act); await a.tick(30); ok(a.$('JSON.stringify(S.plan)') !== before, 'Plan geändert');
  ok(a.$('!!bkUndo'), 'Schnappschuss angelegt'); ok(/Rückgängig/.test(a.$('bkUndoBar()')), '„Rückgängig“ wird angeboten');
  eq(await weUndoBack(a), before, 'Plan exakt wiederhergestellt'); a.noErrors();
});
test('Befinden und „Locker statt hart“ ohne Änderung: kein Schnappschuss', async () => {
  const a = await boot({now:THU}); makePlan(a, wDat({commute:[false, false, false, false, false, false, false]}));
  a.$("S.plan[3] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}; save(); render()");
  a.$("feelDay(3, 'heavy')"); await a.tick(30); const p1 = a.$('JSON.stringify(S.plan)'); a.$('bkUndo = null');
  a.$("feelDay(3, 'heavy')"); await a.tick(30); eq(a.$('JSON.stringify(S.plan)'), p1, 'gleiches Befinden: Plan unverändert'); ok(!a.$('bkUndo'), 'kein Schnappschuss');
  a.$('easyDay(3)'); eq(a.$('JSON.stringify(S.plan)'), p1, 'schon angepasst: „Locker statt hart“ ändert nichts'); ok(!a.$('bkUndo'), 'kein Schnappschuss');
  a.$('easyDay(99)'); ok(!a.$('bkUndo'), 'kein Tag: kein Schnappschuss'); a.noErrors();
});

/* Erholungswoche einlegen: Schnappschuss nur bei echter Änderung, „Rückgängig“ stellt S.p exakt wieder her */
test('Erholungswoche einlegen: Schnappschuss, Rückgängig stellt den Plan wieder her', async () => {
  const a0 = await boot({now:THU}); makePlan(a0, wDat({commute:[false, false, false, false, false, false, false]}));
  const a = await boot({now:THU, store:a0.store()}); a.$('bkUndo = null'); const before = a.$('JSON.stringify([S.p, S.plan])'); /* Vergleichsstand nach dem Laden: gleiche Schlüsselreihenfolge */
  a.$('addRecW()'); await a.tick(30); ok(a.$('S.p.recW.includes(S.wk + 1)'), 'Erholungswoche eingeplant');
  ok(a.$('!!bkUndo'), 'Schnappschuss angelegt'); ok(/Rückgängig/.test(a.$('bkUndoBar()')), '„Rückgängig“ wird angeboten');
  const v = await a.$('bkGet(bkUndo.k)'); ok(v && v.state, 'Schnappschuss im Gerät'); a.w.bkWriteRaw(v);
  const b = await boot({now:THU, store:a.store()}); ok(!b.$('(S.p.recW || []).includes(S.wk + 1)'), 'Erholungswoche entfernt'); eq(b.$('JSON.stringify([S.p, S.plan])'), before, 'Plan exakt wiederhergestellt'); a.noErrors();
});
test('Erholungswoche schon eingeplant: kein Schnappschuss', async () => {
  const a = await boot({now:THU}); makePlan(a, wDat({commute:[false, false, false, false, false, false, false]}));
  a.$('addRecW()'); await a.tick(30); const p1 = a.$('JSON.stringify(S.p.recW)'); a.$('bkUndo = null');
  a.$('addRecW()'); await a.tick(30); eq(a.$('JSON.stringify(S.p.recW)'), p1, 'unverändert'); ok(!a.$('bkUndo'), 'kein Schnappschuss'); a.noErrors();
});

/* Ohne Pendeln bleibt die Fahrt am Stück kürzer als der Long Ride (Fehlerkorrektur, Fachregeln R6 bis R9, R11) */
const lrcW = d => wDat({commute:[false, false, false, false, true, false, false], commuteMin:55, ...d});
const lrcLR = (a, m) => a.$(`S.plan[6] = {...D('long', 'Long Ride', ${m}, 56, 75, '85–95 U/min', 'x', 'y')}; S.blocked = {}; S.done = {}`);
test('Heute nicht pendeln: Fahrt am Stück höchstens Long Ride − 15 Min., Hinweis, Rückgängig', async () => {
  const a = await boot({now:THU}); makePlan(a, lrcW({})); a.$('S.plan[4] = comSes(S.p, 4)'); lrcLR(a, 105);
  eq(a.$('S.plan[4].m'), 110, 'Pendeltag 1:50'); const orig = a.$('JSON.stringify(S.plan[4])');
  a.$('toggleCom(4)'); eq(a.$('S.plan[4].t'), 'base'); eq(a.$('S.plan[4].m'), 90, 'gekappt auf 1:30'); ok(a.$('S.plan[4].noCom'));
  ok(/^Statt Hin- und Rückweg eine Fahrt am Stück: 1:30 Std\./.test(a.$('S.plan[4].st')), 'Beschreibung');
  eq(a.$('S.log[0].text'), 'Du pendelst am Freitag nicht. Statt Hin- und Rückweg fährst du 1:30 Std. am Stück locker in Zone 2. Das ist 20 Min. kürzer als das Pendeln, damit dein Long Ride die längste Fahrt der Woche bleibt.', 'Hinweis');
  a.$('toggleCom(4)'); eq(a.$('JSON.stringify(S.plan[4])'), orig, 'Rückgängig stellt das Pendeln wieder her');
  lrcLR(a, 150); a.$('toggleCom(4)'); eq(a.$('S.plan[4].m'), 110, 'langer Long Ride: gleicher Umfang'); ok(/der Wochenumfang bleibt gleich/.test(a.$('S.log[0].text')), 'bisheriger Hinweis');
  await a.en(); a.$('toggleCom(4)'); lrcLR(a, 105); a.$('toggleCom(4)');
  for (const t of [a.$('S.log[0].text'), a.$('S.plan[4].st'), a.$('S.plan[4].tip')]) { const e = a.w.trText(t); ok(!/[äöüß]|kürzer|Fahrt|Pendeln/.test(e), 'Englisch: ' + e); }
  a.noErrors();
});
test('Heute nicht pendeln: Long Ride unter 60 Min. oder keiner, höchstens 60 Min.', async () => {
  const a = await boot({now:THU}); makePlan(a, lrcW({})); a.$('S.plan[4] = comSes(S.p, 4)'); lrcLR(a, 50);
  a.$('toggleCom(4)'); eq(a.$('S.plan[4].m'), 60, 'Long Ride 50 Min.: 60 Min.');
  a.$('toggleCom(4)'); a.$("S.plan = S.plan.map((x, i) => x.t === 'long' ? {...REST} : x)"); a.$('toggleCom(4)'); eq(a.$('S.plan[4].m'), 60, 'ohne Long Ride: 60 Min.');
  a.$('toggleCom(4)'); lrcLR(a, 60); a.$('toggleCom(4)'); eq(a.$('S.plan[4].m'), 45, 'Long Ride 60 Min.: 45 Min.'); a.noErrors();
});
test('Heute nicht pendeln: geteilte Intervalle behalten Kern, Ein- und Ausfahren, nur der Zusatz wird kürzer', async () => {
  const a = await boot({now:THU}); makePlan(a, lrcW({})); lrcLR(a, 105);
  a.$("S.plan[4] = splitComDay(S.p, {...D('sst', 'Sweet Spot 3×12', 71, 88, 94, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:94, cd:10}}, 4)");
  ok(a.$('S.plan[4].parts') && a.$('S.plan[4].m') > 90, 'geteilt, länger als 1:30 (' + a.$('S.plan[4].m') + ')'); const orig = a.$('JSON.stringify(S.plan[4])');
  a.$('toggleCom(4)'); const v = a.$('S.plan[4].iv'); eq(a.$('S.plan[4].m'), 90, 'auf 1:30 gekappt'); eq([v.wu, v.reps, v.work, v.rest], [15, 3, 12, 5], 'Kern und Einfahren unverändert'); eq(v.cd, 10 + 19, 'nur das Ausfahren verlängert (19 Min. statt des Rückwegs)');
  ok(/Das ist 36 Min\. kürzer als geplant, damit dein Long Ride die längste Fahrt der Woche bleibt/.test(a.$('S.log[0].text')), 'Hinweis ' + a.$('S.log[0].text'));
  await a.w.i18nLoad(); const e = a.w.trText(a.$('S.log[0].text')) + a.w.trText(a.$('S.plan[4].st')); ok(!/[äöüß]|kürzer|fährst/.test(e), 'Englisch: ' + e);
  a.$('toggleCom(4)'); eq(a.$('JSON.stringify(S.plan[4])'), orig, 'Rückgängig');
  lrcLR(a, 75); a.$('toggleCom(4)'); eq(a.$('S.plan[4].m'), 71, 'Einheit länger als die Grenze: bleibt wie sie ist'); eq(a.$('S.plan[4].iv.cd'), 10); ok(/Das ist 55 Min\. kürzer als geplant/.test(a.$('S.log[0].text')), 'Grenze hat gekürzt: Meldung');
  a.$('toggleCom(4)'); lrcLR(a, 180); a.$('toggleCom(4)'); eq(a.$('S.plan[4].m'), 126, 'Grenze greift nicht: gleich lang'); ok(/gleich lang wie geplant/.test(a.$('S.log[0].text')) && !/kürzer als geplant/.test(a.$('S.log[0].text')), 'ohne Kürzung keine Kürzungsmeldung');
  a.$('toggleCom(4)'); a.$("S.plan[6] = {...REST}; S.plan[4] = splitComDay(S.p, {...D('long', 'Long Ride', 150, 56, 75, '85–95 U/min', 'x', 'y')}, 4)"); a.$('toggleCom(4)'); eq(a.$('S.plan[4].m'), a.$('S.plan[4].orig.m'), 'geteilter Long Ride: keine Grenze');
  a.noErrors();
});
/* Fachregel P3 (30.11.2026): Freigeben eines gesperrten Tages, dessen verlegte Einheit inzwischen noch einmal verschoben wurde */
test('Tag freigeben: erneut verschobene Einheit kommt nicht doppelt, Tag wird Ruhetag mit Hinweis; einfacher Fall unverändert', async () => {
  const a = await boot({now:THU}); makePlan(a, wDat({}));
  a.$("S.plan = [{...REST}, {...REST}, {...REST}, {...REST}, {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}, {...REST}, D('long', 'Long Ride', 180, 56, 75, '85–95 U/min', 'x', 'y')]; S.blocked = {}; S.log = []; save()");
  const n = () => a.$("S.plan.filter(x => x.n === 'Sweet Spot 3×12').length");
  a.$('toggleBlock(4)'); const j = a.$('S.plan.findIndex(x => x.moved && x.from === 4)'); ok(j >= 0 && j !== 4, 'verlegt auf ' + j);
  a.$('toggleBlock(4)'); eq([a.$('S.plan[4].n'), n(), a.$(`S.plan[${j}].t`)], ['Sweet Spot 3×12', 1, 'rest'], 'einfacher Fall: zurück auf den Tag, Zieltag frei');
  a.$('toggleBlock(4)'); const k = a.$('S.plan.findIndex(x => x.moved && x.from === 4)'), z = [0, 1, 2, 3, 5].find(q => q !== k && a.$(`S.plan[${q}].t`) === 'rest' && q >= a.$('todayIdx()'));
  a.$(`moveDay(${k}, ${z})`); eq(a.$(`S.plan[${z}].from`), k, 'erneut verschoben (from zeigt auf den Zwischentag)');
  a.$('toggleBlock(4)'); eq(n(), 1, 'nicht doppelt'); eq([a.$('S.plan[4].t'), !!a.$('S.plan[4].blocked'), !!a.$('S.blocked[4]')], ['rest', false, false], 'Tag frei als Ruhetag');
  ok(/liegt inzwischen auf einem anderen Tag/.test(a.$('S.log[0].text')), 'Hinweis: ' + a.$('S.log[0].text'));
  await a.en(); const e = a.w.trText(a.$('S.log[0].text')) + ' ' + a.w.trText(a.$('S.log[0].title')); ok(!/[äöüß]|Tag|liegt/.test(e), 'Englisch: ' + e);
  /* entfallene Einheit kommt zurück */
  const b = await boot({now:THU}); makePlan(b, wDat({})); const n0 = b.$('S.plan[5].n'); ok(b.$('S.plan[5].m') > 0, 'Einheit am Samstag'); b.$('S.blocked = {}; blockDay(5, true); save()');
  eq(b.$(`S.plan.filter(x => x.n === ${JSON.stringify(n0)}).length`), 0, 'entfallen'); b.$('toggleBlock(5)'); eq(b.$('S.plan[5].n'), n0, 'entfallene Einheit zurück');
  a.noErrors(); b.noErrors();
});

/* ---------- F45: Woche umplanen (Fachregeln T1–T22, Entscheidungen 1a, 2b, 3b). Seit F70 ohne eigene Karte: Ziehen, Details des Tages,
   „Details zur Woche“ ---------- */
const WP_MON = at(2026, 11, 9), WP_U = {
  R:'({...REST})', B:"D('base', 'Grundlage Z2', 60, 56, 72, '', 'x', 'y')", B2:"D('base', 'Grundlage lang', 90, 56, 72, '', 'x', 'y')", L:"D('long', 'Long Ride', 180, 56, 75, '', 'x', 'y')",
  SST:"({...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}})",
  VO2:"({...D('vo2', 'VO2max 5×4', 75, 106, 120, '', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:120, cd:10}})",
  T:'TESTX(S.p)', COM:"D('com', 'Pendeln mit dem Rad', 60, 45, 60, '', 'x', 'y')", REC:"D('rec', 'Rekom-Fahrt', 45, 40, 55, '', 'x', 'y')"};
const wpWeekSrc = L => '[' + L.map(k => WP_U[k]).join(', ') + ']';
async function wpApp(L, d, now){
  const a = await boot({now:now || WP_MON}); makePlan(a, wDat({commute:[false, false, false, false, false, false, false], startDate:'2026-11-09', ...(d || {})}));
  a.$(`S.p.tests = false; S.plan = ${wpWeekSrc(L)}; S.blocked = {}; S.done = {}; S.log = []; S.prevPlan = null; S.ov = {}; bkUndo = null; closeGoal(); save(); render()`); /* closeGoal: Zielhinweis läge über der Woche */
  return a;
}
const wpNames = a => a.$('S.plan.map(x => x.t === "rest" ? (x.blocked ? "X" : "-") : x.n)');
/* Ablegen von Tag i auf Tag j: derselbe Aufruf wie beim Loslassen nach dem Ziehen (37, pointerup) */
const wpZ = (w, i, j) => `mvAsk = {i:${i}, j:${j}, w:${w}}; mvMode(mvRide(mvPlan(mvW())[${j}]) ? 'swap' : 'move')`, wpZT = (w, i, j) => wpZ(w, i, j) + '; if (mvAsk) mvDo(false)';
const wpDlg = a => { const e = a.w.document.querySelector('.exov'); return e ? e.innerText : ''; };
const wpDKn = (a, t) => [...a.w.document.querySelectorAll('.exov button')].find(b => b.textContent.trim() === t);
/* „Details zur Woche“ aufklappen */
const wpWD = a => { const d = a.w.document.querySelector('details.wksum'); d.open = true; return d; };
async function wpUndoBack(a, now){ const v = await a.$('bkGet(bkUndo.k)'); ok(v && v.state, 'Schnappschuss im Gerät'); a.w.bkWriteRaw(v); const b = await boot({now:now || WP_MON, store:a.store()}); return b; }

test('F45/F70 Karte „Woche planen“ entfällt: jede ihrer Funktionen bleibt erreichbar, Tippflächen 44 pt, nichts ragt bei 375 pt heraus', async () => {
  const a = await wpApp(['R', 'SST', 'B', 'R', 'VO2', 'R', 'L'], {commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30}, at(2026, 11, 10));
  a.w.rzSetMode('on'); a.page('week'); const doc = a.f.contentDocument; ok(!doc.getElementById('fx-woplan') && !doc.getElementById('fx-wp') && !/Woche planen|nicht alles machbar/.test(a.voll()), 'Karte weg');
  a.f.style.width = '375px'; a.f.style.height = '900px'; await a.tick(30);
  const gross = (b, m) => { ok(b, m + ': vorhanden'); const r = b.getBoundingClientRect(); ok(r.width >= 44 && r.height >= 44, `${m}: ${r.width}×${r.height}`); ok(r.left >= 0 && r.right <= 375.5, m + ' passt'); };
  try {
    /* Tauschen und Verschieben: jede Einheit ab heute ist ziehbar und hat „Verschieben“ */
    eq(wtZ(a).map(r => r.dataset.day), ['', '1', '2', '', '4', '', '6'], 'ziehbar'); for (const i of [1, 2, 4, 6]) gross(a.knopf(i, 'Verschieben'), 'Verschieben ' + i);
    for (const [w, ab] of [[1, 1], [2, 0], [4, 0]]) { a.$(`goWeek(${w})`); const P = a.$('viewPlan');
      for (let i = 0; i < 7; i++) { const sp = a.knopf(i, 'Tag sperren'); if (i < ab) { ok(!sp && a.pend(i).disabled, `Woche ${w}: vergangener Tag ohne Knöpfe`); continue; }
        gross(sp, `Woche ${w} Tag ${i}: Tag sperren`); ok(!/pendeln/i.test([...a.det(i).querySelectorAll('.dgrid button')].map(b => b.textContent).join()), 'nicht mehr in den Details'); const pe = [a.pend(i)].filter(b => b && !b.disabled);
        eq(pe.length, i < 5 && P[i].t !== 'test' ? 1 : 0, `Woche ${w} Tag ${i}: ein Knopf fürs Pendeln, am Wochenende keiner`); pe.forEach(b => gross(b, `Woche ${w} Tag ${i}: ${b.textContent}`)); } 
      ok(doc.documentElement.scrollWidth <= 376, 'keine waagrechte Scrollleiste: ' + doc.documentElement.scrollWidth); const d = wpWD(a); ok(/Standard-Pendeltage: Di\. Am Wochenende kein Pendeln\./.test(d.innerText.replace(/\s+/g, ' ')), `Woche ${w}: Pendeltage`); gross([...d.querySelectorAll('#fx-wprz button')].pop(), `Woche ${w}: Reise eintragen`); d.open = false; }
    /* Gesperrter Tag: freigeben; Zurücksetzen, Löschen, einzelnes Zurücknehmen und Rückgängig */
    a.$('goWeek(1)'); a.knopf(5, 'Tag sperren').click(); if (a.$('!!wpPend')) wpDKn(a, 'Trotzdem sperren').click(); gross(a.knopf(5, 'Tag wieder freigeben'), 'Tag wieder freigeben'); gross([...wpWD(a).querySelectorAll('button')].find(b => /^Wochenplan zurücksetzen$/.test(b.textContent)), 'Zurücksetzen'); gross([...doc.querySelectorAll('.wp-undo button')].find(b => b.textContent === 'Rückgängig'), 'Rückgängig');
    a.$('goWeek(2)'); const r = a.$('viewPlan.map((x, k) => x.m > 0 && !mvLocked(x) ? k : -1).filter(k => k >= 0)'); a.$(wpZT(2, r[0], r[1])); const K = t => [...wpWD(a).querySelectorAll('button')].find(b => b.textContent.trim() === t); gross(K('Zurücknehmen'), 'Zurücknehmen'); gross(K('Angaben für nächste Woche löschen'), 'Löschen');
  } finally { a.f.style.width = ''; a.f.style.height = ''; } a.noErrors();
});

test('F45/F70 Tauschen und Verschieben in dieser Woche durch Ziehen, mit Rückgängig', async () => {
  const a = await wpApp(['R', 'SST', 'B', 'R', 'B2', 'R', 'L']); a.page('week'); const bar = () => a.w.document.querySelector('.wp-undo').innerText;
  const before = a.$('JSON.stringify(S.plan)');
  await a.zug(2, 4); eq(a.$('mvAsk'), null, 'ohne Hinweis kein Dialog'); eq(wpNames(a), ['-', 'Sweet Spot 3×12', 'Grundlage lang', '-', 'Grundlage Z2', '-', 'Long Ride'], 'getauscht');
  ok(a.$('!!bkUndo && bkUndo.wp'), 'Schnappschuss'); ok(/Rückgängig/.test(bar()) && /Mittwoch und Freitag getauscht/.test(bar()), 'Leiste „Rückgängig“'); eq(a.w.document.querySelectorAll('.wp-undo').length, 1, 'genau eine Leiste'); ok(/haben die Tage getauscht/.test(a.$('S.log[0].text')), 'Logbuch');
  await a.zug(4, 3); eq(wpNames(a)[3], 'Grundlage Z2', 'auf freien Tag verschoben'); eq(wpNames(a)[4], '-'); ok(/Freitag auf Donnerstag verschoben/.test(bar()));
  a.noErrors(); const b = await wpUndoBack(a); eq([b.$('S.plan[3].t'), b.$('S.plan[4].n')], ['rest', 'Grundlage Z2'], 'Rückgängig: Stand vor dem letzten Schritt');
  const c = await wpApp(['R', 'SST', 'B', 'R', 'B2', 'R', 'L']); c.page('week'); await c.zug(2, 4); c.noErrors(); const d = await wpUndoBack(c); eq(d.$('JSON.stringify(S.plan)'), before, 'Rückgängig stellt genau den vorigen Plan wieder her');
});

test('F45 Tauschen und Verschieben in der nächsten Woche (woAdd mit Signatur)', async () => {
  const a = await wpApp(['R', 'SST', 'B', 'R', 'B2', 'R', 'L']); a.page('week'); a.$('goWeek(2)');
  const P = a.$('genWeek(S.p, 2)'), rides = P.map((x, k) => x.m > 0 && !/^Eventtag|^Aktivierung/.test(x.n) ? k : -1).filter(k => k >= 0), free = P.map((x, k) => x.m > 0 ? -1 : k).filter(k => k >= 0);
  ok(rides.length >= 2 && free.length, 'Woche 2: ' + P.map(x => x.t));
  const [i, j] = rides; await a.zug(i, j); if (a.$('mvAsk')) a.w.mvDo(false);
  const Q = a.$('genWeek(S.p, 2)'); eq([Q[i].n, Q[j].n], [P[j].n, P[i].n], 'getauscht'); const op = a.$('S.ov[2].ops[0]');
  eq(op.op, 'mv'); ok(op.a && op.b && op.n === P[i].n, 'Signatur gespeichert'); ok(/Woche 2/.test(a.$('S.log[0].title')), 'Logbuch'); ok(a.$('bkUndo.wp'), 'Rückgängig');
  const wd = () => wpWD(a).innerText, DA = a.$('DAYS'); ok(/Deine Änderungen an dieser Woche/.test(wd()) && wd().includes(`${DA[i]} und ${DA[j]} getauscht`), 'Änderung unter „Details zur Woche“');
  await a.zug(rides[rides.length - 1], free[0]); if (a.$('mvAsk')) a.w.mvDo(false); eq(a.$(`genWeek(S.p, 2)[${free[0]}].n`), a.$(`(${JSON.stringify(Q)})[${rides[rides.length - 1]}].n`), 'auf freien Tag verschoben');
  const zk = [...wpWD(a).querySelectorAll('button')].filter(b => b.textContent.trim() === 'Zurücknehmen'); eq(zk.length, 2, 'je Änderung ein Knopf'); zk[0].click(); eq(a.$('S.ov[2].ops.length'), 1, 'einzeln zurückgenommen'); eq(a.$('S.ov[2].ops[0].j'), free[0], 'die andere bleibt'); a.noErrors();
});

test('F45 Nächste Woche: erst tauschen, dann „Nicht möglich“ trifft nie die falsche Einheit', async () => {
  const a = await wpApp(['R', 'SST', 'B', 'R', 'B2', 'R', 'L']);
  const P = a.$('genWeek(S.p, 2)'), rides = P.map((x, k) => x.m > 0 ? k : -1).filter(k => k >= 0), [i, j] = rides;
  a.$(wpZT(2, i, j)); const op = a.$('S.ov[2].ops[0]');
  /* Ein anderer Trainingstag wird gesperrt: der Generator verteilt die Woche neu */
  const k = rides.find(q => q !== i && q !== j) ?? rides[2]; a.$(`wpOff(2, ${k}); if (wpPend) wpGo(false)`); ok(a.$(`S.ov[2].off[${k}]`), 'gesperrt'); eq(a.$('S.ov[2].ops.length'), 1, 'Änderung bleibt gespeichert (cleanOv)');
  const Q = a.$('genWeek(S.p, 2)'), lost = Q.woLost && Q.woLost.some(x => x.wu === 'mv');
  if (lost) ok(/Deine Verschiebung/.test(a.$('woNote(genWeek(S.p, 2), 2)')), 'Hinweis, wenn die Verschiebung nicht mehr passt');
  else eq([a.$(`paSig(genWeek(S.p, 2)[${op.j}])`) !== null, a.$(`genWeek(S.p, 2)[${op.j}].n`)], [true, op.n], 'angewendet nur auf dieselbe Einheit');
  /* Gegenprobe: veraltete Signatur → nicht angewendet, Hinweis */
  a.$('S.ov[2].ops[0].a = "alt"'); const R = a.$('genWeek(S.p, 2)'); ok(R.woLost && R.woLost[0].wu === 'mv', 'verfällt mit Hinweis');
  /* ältere Einträge ohne Signatur wie bisher */
  a.$('delete S.ov[2].ops[0].a; delete S.ov[2].ops[0].b'); ok(!(a.$('genWeek(S.p, 2)').woLost || []).length, 'Altdaten ohne Signatur: angewendet');
  a.$(`wpOff(2, ${k})`); ok(a.$('S.ov[2] && S.ov[2].ops.length === 1'), 'Sperre zurückgenommen, Änderung bleibt'); a.noErrors();
});

test('F45 Hinweise T5, T11, T12: Fitness-Check zählt als hart, Hinweis nur bei neuer Lage, höchstens 3', async () => {
  const a = await wpApp(['SST', 'R', 'T', 'R', 'B', 'R', 'L']);
  const r1 = a.$('wpSwapCheck(1, 0, 3)'); ok(r1.warns.some(t => /Direkt nach dem Fitness-Check am Mittwoch folgt am Donnerstag eine harte Einheit/.test(t)), 'T5/T12: ' + r1.warns);
  const r2 = a.$('wpSwapCheck(1, 0, 1)'); ok(r2.warns.some(t => /Am Tag vor dem Fitness-Check \(Mittwoch\) steht eine harte Einheit/.test(t)), 'T11 hart: ' + r2.warns);
  const r3 = a.$('wpSwapCheck(1, 6, 1)'); ok(r3.warns.some(t => /Am Tag vor dem Fitness-Check \(Mittwoch\) steht eine lange Fahrt/.test(t)), 'T11 Long Ride: ' + r3.warns);
  eq(a.$('wpCheck(S.plan, S.plan, 1).warns'), [], 'ohne Änderung kein Hinweis');
  const b = await wpApp(['SST', 'SST', 'R', 'R', 'R', 'R', 'R']); eq(b.$(`wpCheck(${wpWeekSrc(['SST', 'SST', 'R', 'R', 'B', 'R', 'R'])}, S.plan, 1).warns`), [], 'bestehendes Paar: kein neuer Hinweis');
  const c = b.$(`wpCheck(${wpWeekSrc(['SST', 'VO2', 'T', 'L', 'SST', 'VO2', 'R'])}, ${wpWeekSrc(['SST', 'R', 'B', 'R', 'B', 'R', 'R'])}, 1)`);
  ok(c.all.length > 3, 'viele Lagen: ' + c.all.length); eq(c.warns.length, 3, 'höchstens 3'); ok(c.all[0].p <= c.all[1].p && c.all[1].p <= c.all[2].p, 'wichtigster zuerst'); a.noErrors();
});

test('F45 Hinweise T6 (Long Ride neben hart mild), T7 (Pendeln nicht hart, Fahrtag, Budget), T8, T10 Masters', async () => {
  const a = await wpApp(['R', 'SST', 'B', 'R', 'B', 'R', 'L']);
  const r = a.$('wpSwapCheck(1, 6, 2)'); ok(r.warns.some(t => /Long Ride am Mittwoch neben der harten Einheit am Dienstag: Geht, wenn der Long Ride wirklich locker bleibt/.test(t)), 'T6: ' + r.warns);
  ok(!r.warns.some(t => /zwei harte Tage/.test(t)), 'Long Ride zählt nicht als hart'); eq(r.easy, null, 'kein „locker machen“ beim milden Hinweis');
  eq(a.$(`wpHints(${wpWeekSrc(['SST', 'COM', 'SST', 'COM', 'R', 'R', 'R'])}, 1, {}).filter(h => /^hh/.test(h.k)).length`), 0, 'T7: Pendeln zählt nicht als hart');
  const b = await wpApp(['SST', 'B2', 'B2', 'B2', 'R', 'B2', 'B2'], {commuter:true, commute:[false, false, false, false, false, false, false], commuteMin:30}); /* F46: Ruhetag unter der Woche, am Wochenende kein Pendeln */
  b.page('week'); b.pend(4).click(); const w = b.$('wpPend && wpPend.warns') || []; ok(w.some(t => /letzte Ruhetag/.test(t)), 'T7: Pendeln kostet den letzten Ruhetag: ' + w); ok(w.some(t => /verfügbar sind/.test(t)), 'T7: über 110 % des Budgets');
  ok(/Freitag: Pendeln einschalten\?/.test(wpDlg(b)) && /letzte Ruhetag/.test(wpDlg(b)) && /verfügbar sind/.test(wpDlg(b)), 'beide Hinweise im Dialog: ' + wpDlg(b)); eq(b.$('S.plan[4].t'), 'rest', 'noch nichts geändert');
  wpDKn(b, 'Trotzdem pendeln').click(); eq(b.$('S.plan[4].t'), 'com', 'Trotzdem: Pendeln eingeplant'); eq(wpDlg(b), '', 'Dialog zu');
  b.$("S.plan[1] = splitComDay(S.p, S.plan[0], 1)"); ok(b.$(`wpHints(S.plan, 1, {}).some(h => /^cm:1/.test(h.k) && /Intervalle nicht im Stadtverkehr/.test(h.t))`), 'T8');
  const c = await wpApp(['SST', 'R', 'B', 'R', 'VO2', 'R', 'L'], {gap2:true}); ok(c.$('gapOf(S.p)'), 'mehr Abstand');
  ok(c.$('wpSwapCheck(1, 4, 2)').warns.some(t => /liegt nur ein Tag/.test(t)), 'T10 Masters'); ok(!c.$('wpSwapCheck(1, 6, 2)').warns.some(t => /liegt nur ein Tag/.test(t)), 'T10: Long Ride zählt nicht');
  const d = await wpApp(['SST', 'R', 'B', 'R', 'VO2', 'R', 'L'], {gap2:false}); ok(!d.$('wpSwapCheck(1, 4, 2)').warns.some(t => /liegt nur ein Tag/.test(t)), 'ohne „mehr Abstand“ kein Hinweis');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('F45 Hinweise T13, T15, T16, T17, 2b und „Tag locker machen“', async () => {
  const a = await wpApp(['R', 'B', 'T', 'R', 'B', 'R', 'L']);
  /* T13/T16: Vorhersage für die nächsten Tage (31 °C am Donnerstag, Regen am Freitag), Handeingabe zählt nicht */
  a.$(`S.wx = true; const t = [], T = [], P = [], R = [], W = []; for (let k = 0; k < 14; k++) for (let h = 0; h < 24; h++) { const d = addD('2026-11-09', k); t.push(d + 'T' + String(h).padStart(2, '0') + ':00'); T.push(d === '2026-11-12' ? 31 : 12); P.push(d === '2026-11-13' ? 80 : 0); R.push(0); W.push(5); } S.wxData = {t, T, P, R, W}`);
  ok(a.$('wpSwapCheck(1, 2, 3)').warns.some(t => /Vorhersage für Donnerstag: bis 31 °C\. Der Wert des Fitness-Checks fällt bei Hitze niedriger aus/.test(t)), 'T13');
  ok(a.$('wpSwapCheck(1, 1, 5)').warns.every(t => !/Vorhersage/.test(t)), 'trocken: kein Wetterhinweis');
  a.$("S.plan[5] = D('base', 'Grundlage Z2', 60, 56, 72, '', 'x', 'y'); S.plan[4] = {...REST}"); ok(a.$('wpSwapCheck(1, 5, 4)').warns.some(t => /Vorhersage für Freitag: Regen/.test(t)), 'T16 Regen');
  a.$("S.wxData = null; S.wxMan = {'2026-11-13': {b:0, wet:true}}"); ok(!a.$('wpSwapCheck(1, 5, 4)').warns.some(t => /Regen/.test(t)), 'T16: nur echte Vorhersage');
  ok(a.$("wpWx('2026-11-20', 4, {t:'base', m:60}) === null"), 'T16: höchstens 7 Tage voraus');
  /* T15: B-Event am Sonntag → Freitag (−2) ohne hart; A-Event am Dienstag → Mi/Do ohne hart */
  const b = await wpApp(['R', 'SST', 'B', 'R', 'R', 'R', 'R']); b.$("S.p.subs = [{id:'k1', name:'Kriterium Nord', date:'2026-11-15', prio:'B'}]");
  ok(b.$('wpSwapCheck(1, 1, 4)').warns.some(t => /zwei Tage vor „Kriterium Nord“/.test(t)), 'T15 Tag −2'); b.$("S.p.subs = [{id:'k2', name:'Rennen Süd', date:'2026-11-09', prio:'A'}]");
  ok(b.$('wpSwapCheck(1, 1, 3)').warns.some(t => /kurz nach „Rennen Süd“/.test(t)) === false && b.$('wpSwapCheck(1, 1, 3)').warns.length === 0, 'T15: dritter Tag nach A ist frei');
  b.$("S.p.subs = [{id:'k2', name:'Rennen Süd', date:'2026-11-10', prio:'A'}]"); ok(b.$('wpSwapCheck(1, 1, 3)').warns.some(t => /kurz nach „Rennen Süd“/.test(t)), 'T15 nach A-Event');
  /* T17: Sonntag davor für die nächste Woche aus S.plan[6] */
  const c = await wpApp(['R', 'R', 'R', 'R', 'R', 'R', 'SST']); eq(c.$('wpEdge(2).prev.n'), 'Sweet Spot 3×12', 'T17 wpEdge');
  ok(c.$(`wpHints(${wpWeekSrc(['VO2', 'R', 'R', 'R', 'R', 'R', 'R'])}, 2, wpEdge(2)).some(h => h.k === 'hh:-1')`), 'T17 Hinweis über die Wochengrenze');
  ok(c.$(`paCheck(${wpWeekSrc(['VO2', 'R', 'R', 'R', 'R', 'R', 'R'])}, ${wpWeekSrc(['R', 'R', 'R', 'R', 'R', 'R', 'R'])}, {w:2}).warns.some(t => /Sonntag der Vorwoche/.test(t))`), 'T17 auch in paCheck');
  /* 2b: Hinweis an den 2 Tagen nach dem Kranktag; „Tag locker machen“ */
  const d = await wpApp(['R', 'B', 'R', 'SST', 'R', 'R', 'L']); d.$("S.plan[0] = {...REST, n:'Ruhetag (krank)', feel:'sick'}");
  ok(d.$('wpSwapCheck(1, 3, 2)').warns.some(t => /kurz nach deinem Kranktag/.test(t)), '2b Hinweis'); ok(!d.$('wpSwapCheck(1, 3, 4)').warns.some(t => /Kranktag/.test(t)), '2b: ab Tag 3 kein Hinweis');
  const e = await wpApp(['R', 'SST', 'R', 'B', 'VO2', 'R', 'L']); e.page('week'); await e.zug(4, 2);
  ok(e.$('mvAsk && mvAsk.easy') === 1, 'locker machen: Di'); ok(wpDKn(e, 'Dienstag locker machen') && wpDKn(e, 'Trotzdem verschieben') && wpDKn(e, 'Abbrechen'), 'Auswahl im Dialog: ' + wpDlg(e)); eq(e.$('S.plan[4].n'), 'VO2max 5×4', 'noch nichts geändert');
  wpDKn(e, 'Dienstag locker machen').click(); ok(e.$('S.plan[1].adapted') && e.$('S.plan[1].t') === 'base', 'Di locker'); eq(e.$('S.plan[2].n'), 'VO2max 5×4', 'verschoben');
  await e.zug(6, 3); ok(e.$("mvAsk && mvAsk.step === 'warn'"), 'Hinweis'); wpDKn(e, 'Abbrechen').click(); eq(e.$('mvAsk'), null); eq(e.$('S.plan[6].n'), 'Long Ride', 'Abbrechen ändert nichts');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors(); e.noErrors();
});

test('F45 Sperren T1 und 2b: vergangen, erledigt, Eventtag, Kranktag', async () => {
  const a = await wpApp(['B', 'R', 'SST', 'R', 'B', 'R', 'L'], {}, THU);
  ok(/vorbei/.test(a.$('wpSwapCheck(1, 4, 0).no')), 'vergangener Tag'); a.$('S.done[4] = true'); ok(/erledigt/.test(a.$('wpSwapCheck(1, 6, 4).no')), 'erledigter Tag');
  a.$("S.done = {}; S.plan[5] = D('race', 'Eventtag: Testrennen Nord', 240, 60, 80, '', 'x', 'y')"); ok(/Eventtag/.test(a.$('wpSwapCheck(1, 4, 5).no')), 'Eventtag nicht tauschbar');
  a.page('week'); const pl = a.$('JSON.stringify(S.plan)'); await a.zug(4, 5); eq(a.$('mvAsk'), null, 'Ziehen auf den Eventtag: nichts'); a.$(wpZ(1, 4, 5)); ok(/Samstag ist ein Eventtag\. Er bleibt, wo er ist\./.test(wpDlg(a)), 'Grund genannt: ' + wpDlg(a)); a.w.mvClose(); eq(a.$('JSON.stringify(S.plan)'), pl, 'unverändert');
  a.knopf(5, 'Tag sperren').click(); ok(!a.$('S.blocked[5]'), 'Eventtag nicht sperrbar'); ok(/Event-Einstellungen/.test(a.text()), 'Verweis auf die Event-Einstellungen');
  ok(wpDKn(a, 'Zu den Event-Einstellungen'), 'Knopf dorthin'); a.w.wpCancel(); a.$('toggleBlock(5)'); ok(!a.$('S.blocked[5]'), 'auch über toggleBlock nicht');
  a.$('wpOff(1, 1)'); ok(!a.$('S.blocked[1]'), 'vergangener Tag nicht sperrbar');
  const b = await wpApp(['R', 'SST', 'B', 'R', 'B', 'R', 'L']); b.$("S.plan[0] = {...REST, n:'Ruhetag (krank)', feel:'sick'}");
  ok(/krank gemeldet\. Harte Einheiten, Long Ride und Fitness-Check gehen dort nicht/.test(b.$('wpSwapCheck(1, 1, 0).no')), '2b: hart auf den Kranktag gesperrt');
  ok(b.$('wpSwapCheck(1, 6, 0).no'), '2b: Long Ride auch'); ok(/krank gemeldet/.test(b.$('wpLock(1, 0)')), 'Kranktag nicht wählbar');
  ok(!b.$('wpComOk(1, 0)'), 'kein Pendeln am Kranktag'); a.noErrors(); b.noErrors();
});

test('F45 Mehrere gesperrte Tage: gemeinsam berechnet, unabhängig von der Reihenfolge (T18–T22)', async () => {
  const W = ['R', 'SST', 'B', 'R', 'VO2', 'R', 'L'], seq = async s => { const a = await wpApp(W); s.forEach(i => a.$(`wpBlockGo(${i})`)); return a; };
  const A = await seq([1, 4]), B = await seq([4, 1]), C = await seq([4, 1, 4, 6, 4, 6]);
  const st = a => a.$('JSON.stringify([S.plan, S.blocked])');
  eq(st(A), st(B), 'Reihenfolge egal'); eq(st(A), st(C), 'auch nach Hin und Her'); eq(A.$('Object.keys(S.blocked).sort()'), ['1', '4']);
  ok(A.$('S.plan.filter(x => /Sweet Spot|VO2max/.test(x.n) && !x.blocked).length') >= 1, 'verlegt'); ok(A.$('S.plan.some(x => !x.m && !x.blocked)'), 'T20: ein freier Tag bleibt');
  ok(A.$('S.plan.every((x, k) => !(x.moved && x.m > 0) || S.plan.filter(y => y === x).length === 1)'), 'nie zwei Einheiten an einem Tag');
  /* über den Wochenbereich (toggleBlock) dasselbe Ergebnis */
  const D = await wpApp(W); D.$('toggleBlock(4); toggleBlock(1)'); eq(st(D), st(A), 'toggleBlock nutzt dieselbe Berechnung');
  /* T22: freigeben stellt die Originalwoche wieder her, ohne doppelte Einheit */
  A.$('wpBlockGo(1); wpBlockGo(4)'); eq(wpNames(A), ['-', 'Sweet Spot 3×12', 'Grundlage Z2', '-', 'VO2max 5×4', '-', 'Long Ride'], 'Original'); eq(A.$('S.blocked'), {}, 'nichts gesperrt');
  /* T19: wichtigere Einheit zuerst; was nicht unterkommt, entfällt; nie der letzte freie Tag */
  const E = await wpApp(['R', 'R', 'SST', 'B', 'B', 'B', 'L']); E.$('wpBlockGo(5); wpBlockGo(6)');
  eq(E.$("S.plan.filter(x => x.n === 'Long Ride' && !x.blocked).length"), 1, 'Long Ride untergebracht'); eq(E.$('S.plan.filter(x => !x.m && !x.blocked).length'), 1, 'ein freier Tag bleibt');
  ok(E.$("S.log.some(l => /„Grundlage Z2“ gibt es diese Woche keinen freien Tag mehr/.test(l.text))"), 'Grundlage entfällt mit Hinweis');
  /* T20: eine wichtigere Einheit ersetzt eine weniger wichtige */
  const F = await wpApp(['R', 'SST', 'B', 'B', 'B', 'B', 'L']); F.$('wpBlockGo(6)'); const j = F.$("S.plan.findIndex(x => x.n === 'Long Ride' && !x.blocked)");
  ok(j >= 2 && j <= 5, 'Long Ride ersetzt eine Grundlage: ' + j); ok(F.$(`S.plan[${j}].wpRep.n`) === 'Grundlage Z2', 'ersetzte Einheit gemerkt'); ok(/Dafür entfällt dort/.test(F.$('S.log[0].text')), 'Hinweis');
  F.$('wpBlockGo(6)'); eq(wpNames(F), ['-', 'Sweet Spot 3×12', 'Grundlage Z2', 'Grundlage Z2', 'Grundlage Z2', 'Grundlage Z2', 'Long Ride'], 'freigeben: ersetzte Einheit zurück');
  /* Pendeln wird nie verlegt */
  const G = await wpApp(['R', 'COM', 'B', 'R', 'B', 'R', 'L']); G.$('wpBlockGo(1)'); eq(G.$("S.plan.filter(x => x.t === 'com').length"), 0, 'Pendeln entfällt'); G.$('wpBlockGo(1)'); eq(G.$('S.plan[1].t'), 'com', 'zurück');
  /* ältere Sperre (Coach, ohne wpJ) bleibt feste Vorgabe und wird wie bisher freigegeben */
  const H = await wpApp(W); H.$('blockDay(2, true); wpBlockGo(4)'); ok(H.$('S.blocked[2] && !S.plan[2].wpJ'), 'Coach-Sperre bleibt'); H.$('toggleBlock(2)'); eq(H.$('S.plan[2].n'), 'Grundlage Z2', 'ältere Sperre freigegeben');
  A.noErrors(); E.noErrors(); F.noErrors(); G.noErrors(); H.noErrors();
});

test('F45 Fitness-Check fällt weg: wird nachgeholt (T14), kommt beim Freigeben zurück', async () => {
  const a = await wpApp(['R', 'R', 'R', 'T', 'COM', 'COM', 'COM'], {}, THU); a.$('S.p.testDue = undefined');
  a.page('week'); a.knopf(3, 'Tag sperren').click(); if (a.$('wpPend')) wpDKn(a, 'Trotzdem sperren').click();
  ok(a.$('S.blocked[3]'), 'gesperrt'); eq(a.$("S.plan.filter(x => x.t === 'test').length"), 0, 'kein Platz: Check entfällt diese Woche');
  ok(a.$('S.p.testDue && S.p.testDue.wp && testOwed(S.p)'), 'nachgeholt (testDue)'); ok(/plant ihn ab .* neu ein/.test(a.$('S.log[0].text')), 'Hinweis'); ok(/Der Fitness-Check entfällt diese Woche und wird nachgeholt\./.test(a.det(3).innerText), 'Tag nennt, was mit dem Check passiert');
  a.knopf(3, 'Tag wieder freigeben').click(); eq(a.$('S.plan[3].t'), 'test', 'freigegeben: Check zurück'); ok(!a.$('S.p.testDue'), 'Vormerkung zurückgenommen');
  /* andere offene Vormerkung (Krankheit) bleibt */
  a.$("S.p.testDue = {from:'2026-11-20', w:1}; wpOff(1, 3); if (wpPend) wpGo(false); wpOff(1, 3)"); eq(a.$('S.p.testDue.from'), '2026-11-20', 'fremde Vormerkung unangetastet');
  /* verlegbar: Check wandert auf einen freien Tag, kein Nachholen */
  const b = await wpApp(['R', 'R', 'T', 'R', 'B', 'R', 'L']); b.$('wpBlockGo(2)'); eq(b.$("S.plan.filter(x => x.t === 'test' && !x.blocked).length"), 1, 'verlegt'); ok(!b.$('S.p.testDue'), 'nichts vorgemerkt');
  a.noErrors(); b.noErrors();
});

test('F45 Pendeln und Nicht möglich in der nächsten Woche (toggleComF, toggleOff), Rückgängig', async () => {
  const a = await wpApp(['R', 'SST', 'B', 'R', 'B2', 'R', 'L'], {commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30});
  a.page('week'); a.$('goWeek(2)'); const before = a.$('JSON.stringify(S.ov || {})'), los = () => { if (a.$('wpPend')) wpDKn(a, 'Trotzdem sperren').click(); };
  a.knopf(2, 'Tag sperren').click(); los(); ok(a.$('S.ov[2].off[2]'), 'nicht möglich'); ok(a.$('genWeek(S.p, 2)[2].m') === 0, 'Tag frei');
  ok(/Dieser Tag ist gesperrt\. Der Plan verteilt die Woche auf die anderen Tage\./.test(a.det(2).innerText), 'Anzeige'); ok(!a.$('wpComOk(2, 2)') && a.pend(2).disabled, 'Pendeln am gesperrten Tag aus');
  a.knopf(2, 'Tag wieder freigeben').click(); ok(!(a.$('S.ov[2]') && a.$('S.ov[2].off[2]')), 'wieder möglich');
  a.pend(3).click(); los(); eq(a.$('S.ov[2].com[3]'), true, 'Pendeln nächste Woche'); ok(a.$('bkUndo.wp'), 'Rückgängig'); a.noErrors();
  const b = await wpUndoBack(a); eq(b.$('JSON.stringify(S.ov || {})'), before, 'Rückgängig stellt den Stand wieder her');
});

test('F45/F70 Umplanen auf Englisch, Hinweis „Wusstest du schon?“ mit Anker, Neuigkeiten', async () => {
  const a = await wpApp(['R', 'SST', 'B', 'R', 'VO2', 'R', 'L'], {commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30});
  const t = a.$("DYK.find(x => x[0] === 'woplan')"); ok(t, 'Hinweis woplan'); eq(t[3], 'wpDyk()');
  a.page(null); a.$(`dykGo(${JSON.stringify(t[3])})`); await a.tick(150); eq(a.$('pg'), 'week'); const ae = a.f.contentDocument.activeElement; eq([ae.textContent.trim(), !!ae.closest('#fx-wkt.dyk-hit')], ['Tag sperren', true], 'Fokus auf dem Knopf, Karte markiert');
  const cm = a.$("DYK.find(x => x[0] === 'commute')"); eq(cm[3], "wpDyk('com')"); a.page(null); a.$(`dykGo(${JSON.stringify(cm[3])})`); await a.tick(150); const ac = a.f.contentDocument.activeElement; ok(ac.closest('#fx-wkd.dyk-hit') && ac === [...a.w.document.querySelectorAll('.wt-cb')].find(b => !b.disabled), 'Hinweis „Pendeln“: Fokus auf dem ersten umschaltbaren Tag: ' + ac.textContent); a.$('S.done = {0:true, 1:true, 2:true, 3:true, 4:true}; save()'); a.$(`dykGo(${JSON.stringify(cm[3])})`); await a.tick(150); eq(a.$('vw'), 2, 'diese Woche nichts mehr: nächste Woche'); ok(a.w.document.activeElement.matches('.wt-cb'), 'Fokus dort'); a.$('S.done = {}; save(); goWeek(1)');
  ok(a.$('Object.values(WN_DATA).flat().some(x => x.go === "fn:wpDyk")'), 'Neuigkeiten-Eintrag');
  await a.en(); ok(a.w.trText(t[1]) !== t[1] && !/[äöüß]/.test(a.w.trText(t[1])), 'Hinweis englisch'); ok(a.w.trText(t[2]) !== t[2], 'Knopf englisch');
  a.page('week'); let card = ''; const dazu = () => { card += '\n' + wpDlg(a); }; for (let i = 0; i < 7; i++) card += '\n' + [...a.det(i).querySelectorAll('.dadj button, .dgrid button, .dgrid p, .grid button')].map(b => b.innerText).join('\n');
  ok(/Block day/.test(card) && /\nMove\n/.test(card), card.slice(0, 300)); await a.zug(4, 2); ok(wpDlg(a), 'Dialog'); dazu(); a.w.mvDo(false); card += '\n' + a.w.document.querySelector('.wp-undo').innerText;
  a.$('goWeek(2)'); for (const i of [0, 2]) { a.$(`wpOff(2, ${i}); if (wpPend) wpGo(false)`); card += '\n' + a.det(i).innerText.split('\n').filter(l => /blocked|Unblock/i.test(l)).join('\n'); } ok(/Unblock day/.test(card), 'freigeben'); const r2 = a.$('viewPlan.map((x, k) => x.m > 0 && !mvLocked(x) ? k : -1).filter(k => k >= 0)'); a.$(wpZT(2, r2[0], r2[1])); card += '\n' + wpWD(a).innerText; ok(/Your changes to this week/i.test(card), 'Details zur Woche');
  a.$('wpOff(2, 0); if (wpPend) wpGo(false)');
  ok(!/Woche planen|Tippe|Nicht möglich|[Pp]endeln|gesperrt|sperren|freigeben|Verschieben|Zurücknehmen|zurücksetzen|löschen|Diese Woche|Nächste Woche|Trotzdem|Abbrechen|Rückgängig|hart\b|vorbei|frei\b|wären dann|Geht, wenn/.test(card), 'kein Deutsch: ' + card);
  const L = ["wpSwapCheck(1, 1, 3)", "wpSwapCheck(1, 6, 2)"]; for (const c of L) a.$(c).warns.forEach(x => { const e = a.w.trText(x); ok(e !== x && !/[äöüß]|Tag|hart\b/.test(e), 'Hinweis englisch: ' + e); });
  const b = await wpApp(['SST', 'R', 'T', 'R', 'B', 'L', 'R'], {gap2:true}); await b.en(); b.$("S.p.subs = [{id:'k1', name:'Kriterium Nord', date:'2026-11-15', prio:'B'}]; S.plan[0] = {...REST, n:'Ruhetag (krank)', feel:'sick'}");
  const H = b.$(`wpHints(${wpWeekSrc(['R', 'SST', 'T', 'VO2', 'L', 'VO2', 'L'])}, 1, wpEdge(1)).map(h => h.t)`).concat(b.$(`wpHints(${wpWeekSrc(['R', 'L', 'T', 'R', 'SST', 'R', 'R'])}, 1, {}).map(h => h.t)`));
  ok(H.length >= 6, 'viele Hinweise: ' + H.length); H.forEach(x => { const e = b.w.trText(x); ok(e !== x && !/[äöüß]|\bTag\b|hart\b|Fitness-Check|Kranktag/.test(e), 'englisch: ' + x + ' → ' + e); });
  ['wpLock(1, 0)', 'wpSwapCheck(1, 1, 0).no'].forEach(c => { const x = b.$(c), e = b.w.trText(x); ok(e !== x && !/[äöüß]|krank/.test(e), 'Sperre englisch: ' + e); });
  a.noErrors(); b.noErrors();
});

/* ---------- F45: Korrekturen nach Code-, Design- und Fachprüfung ---------- */
const wpCnt = (a, n) => a.$(`S.plan.filter(x => x.n === ${JSON.stringify(n)} && !x.blocked).length + S.plan.filter(x => x.blocked && x.held && x.held.n === ${JSON.stringify(n)}).length`);
for (const drop of [false, true]) test(`F45 Korrektur: Planer-Sperre, dann Coach-Sperre auf dem Zieltag (${drop ? 'entfällt' : 'verlegt'}), dann weiterer Tipp: keine doppelte Einheit`, async () => {
  const a = await wpApp(['R', 'SST', 'B', 'R', 'B2', 'R', 'L']); a.$('wpBlockGo(1)'); const j = a.$("S.plan.findIndex(x => x.n === 'Sweet Spot 3×12' && !x.blocked)"); ok(j >= 0 && j !== 1, 'verlegt auf ' + j);
  a.$(`blockDay(${j}, ${drop}); save()`); eq(a.$(`S.plan[${j}].held.vid`), a.$('S.plan[1].held.vid'), 'Coach-Sperre behält die Kennung');
  const free = a.$(`[2, 4, 6].find(k => !S.blocked[k])`); a.$(`wpBlockGo(${free})`); ok(wpCnt(a, 'Sweet Spot 3×12') <= 2, 'höchstens zurückgehalten und einmal im Plan');
  eq(a.$("S.plan.filter(x => x.n === 'Sweet Spot 3×12' && !x.blocked).length") <= 1, true, 'nie doppelt im Plan');
  a.$('wpBlockGo(1)'); eq(a.$("S.plan.filter(x => x.n === 'Sweet Spot 3×12' && !x.blocked).length") <= 1, true, 'Planer-Tag freigegeben: nicht doppelt');
  ok(a.$("S.plan[1].n !== 'Sweet Spot 3×12'"), 'die Einheit gehört jetzt zur Coach-Sperre und kommt nicht zurück'); a.noErrors();
});
test('F45 Korrektur: Coach-Sperre, dann Planer-Sperre auf dem Coach-Zieltag, dann Coach „wieder freigeben“: keine doppelte Einheit', async () => {
  const a = await wpApp(['R', 'SST', 'B', 'R', 'B2', 'R', 'L']); a.$('blockDay(1); save()'); const j = a.$('S.plan.findIndex(x => x.moved && x.from === 1)'); ok(j >= 0, 'Coach verlegt auf ' + j);
  a.$(`wpBlockGo(${j})`); eq(a.$(`S.plan[${j}].held.vid`), a.$('S.plan[1].held.vid'), 'Planer behält die Kennung');
  ok(a.$('wkFreiNeu(1).weg'), 'Vorschau: Einheit liegt woanders'); a.$('unblockDay(1); save()');
  eq(a.$("S.plan.filter(x => x.n === 'Sweet Spot 3×12' && !x.blocked).length"), 1, 'genau einmal im Plan'); eq(a.$('S.plan[1].t'), 'rest');
  a.$(`wpBlockGo(${j})`); eq(a.$("S.plan.filter(x => x.n === 'Sweet Spot 3×12').length"), 1, 'auch nach dem Freigeben genau einmal'); a.noErrors();
});
test('F45 Korrektur: Freigeben eines Tages mit Ersatz (Coach „wieder freigeben“) bringt die ersetzte Einheit zurück; Ersatzvermerk wandert nicht mit', async () => {
  const a = await wpApp(['R', 'SST', 'B', 'B', 'B', 'B', 'L']); a.$('wpBlockGo(6)'); const j = a.$("S.plan.findIndex(x => x.n === 'Long Ride' && !x.blocked)"); ok(a.$(`!!S.plan[${j}].wpRep`), 'Ersatz');
  const r = a.$('wkFreiNeu(6)'); eq([r.j, r.P[j].n, r.P[6].n, !!r.P[6].wpRep], [j, 'Grundlage Z2', 'Long Ride', false], 'Vorschau (auch coWuPruef)');
  a.$('unblockDay(6)'); eq(wpNames(a), ['-', 'Sweet Spot 3×12', 'Grundlage Z2', 'Grundlage Z2', 'Grundlage Z2', 'Grundlage Z2', 'Long Ride'], 'ersetzte Einheit zurück');
  a.$('wpBlockGo(6)'); const k = a.$("S.plan.findIndex(x => x.n === 'Long Ride' && !x.blocked)"); a.$(`S.plan = mvSimP(S.plan, ${k}, 0, 'move')`);
  ok(a.$('S.plan.every(x => !x.wpRep)'), 'mvSimP trägt wpRep nicht weiter'); a.noErrors();
});
test('F45 Korrektur: Änderung der nächsten Woche entfernen, folgende Verschiebung bleibt gültig', async () => {
  const a = await wpApp(['R', 'SST', 'B', 'R', 'B2', 'R', 'L']); const P = a.$('genWeek(S.p, 2)'), rides = P.map((x, k) => x.m > 0 ? k : -1).filter(k => k >= 0), free = P.map((x, k) => x.m > 0 ? -1 : k).filter(k => k >= 0);
  ok(rides.length >= 2 && free.length, 'Woche 2');
  a.$(wpZT(2, rides[0], free[0])); a.$(wpZT(2, rides[1], rides[0])); eq(a.$('S.ov[2].ops.length'), 2);
  a.$('wpOpDel(2, 0)'); eq(a.$('S.ov[2].ops.length'), 1); ok(!(a.$('genWeek(S.p, 2)').woLost || []).length, 'nicht verfallen');
  eq(a.$(`genWeek(S.p, 2)[${rides[0]}].n`), P[rides[1]].n, 'Verschiebung wirkt weiter'); a.noErrors();
});
test('F45 Korrektur: kein Pendeln am Fitness-Check-Tag (Knopf und Regel), neuer T8-Text', async () => {
  const a = await wpApp(['R', 'B', 'T', 'R', 'B2', 'R', 'L'], {commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30});
  ok(!a.$('comAble(S.plan[2])'), 'comAble schließt den Check aus'); a.page('week'); eq([a.pend(2).disabled, a.pend(2).getAttribute('aria-pressed')], [true, 'false'], 'Pendelzeile: Check-Tag gesperrt'); a.$('wpCom(1, 2)'); eq(a.$('S.plan[2].t'), 'test', 'unverändert'); ok(/Am Tag des Fitness-Checks kein Pendeln\. Verschiebe den Check zuerst\./.test(wpDlg(a)), 'Hinweis im Dialog');
  ok(a.$('wpHints([{...REST}, splitComDay(S.p, ' + WP_U.SST + ', 1), {...REST}, {...REST}, {...REST}, {...REST}, {...REST}], 1, {}).some(h => /Fahr die Intervalle auf dem Hinweg nur auf einem ruhigen Abschnitt ohne Ampeln\. Geht das nicht, lass das Pendeln an diesem Tag aus\./.test(h.t))'), 'T8-Text');
  await a.en(); a.$('wpCom(1, 2)'); ok(/No commuting on the day of the fitness check\. Move the check first\./.test(a.text()), 'englisch'); a.noErrors();
});
test('F45 Korrektur: T11 und T6 über die Wochengrenze, 2b auch bei Schmerzen', async () => {
  const a = await wpApp(['R', 'R', 'R', 'R', 'R', 'R', 'R']);
  ok(a.$(`wpHints([TESTX(S.p), {...REST}, {...REST}, {...REST}, {...REST}, {...REST}, {...REST}], 1, {prev:${WP_U.L}, next:null}).some(h => h.k === 'tv:0' && /lange Fahrt/.test(h.t))`), 'T11: Long Ride am Sonntag davor');
  ok(a.$(`wpHints([${WP_U.VO2}, {...REST}, {...REST}, {...REST}, {...REST}, {...REST}, ${WP_U.L}], 1, {prev:${WP_U.L}, next:${WP_U.SST}}).filter(h => /^lh:/.test(h.k)).length`) === 2, 'T6 über beide Grenzen');
  a.$("S.plan[0] = {...REST, n:'Ruhetag (Schmerzen)', feel:'inj'}"); ok(a.$(`wpHints([{...REST}, ${WP_U.VO2}, {...REST}, {...REST}, {...REST}, {...REST}, {...REST}], 1, {}).some(h => /^sk:1/.test(h.k) && /Schmerzen/.test(h.t))`), '2b bei Schmerzen');
  ok(/krank gemeldet/.test(a.$('wpLock(1, 0)')), 'verletzt gemeldeter Tag gesperrt'); a.noErrors();
});
test('F45/F70 Korrektur: Rückfrage mit Titel und Textknopf, englisch ohne Überlauf, „Remove“ statt eines zweiten „Undo“, Hinweis öffnet die Details', async () => {
  const a = await wpApp(['R', 'SST', 'R', 'B', 'VO2', 'R', 'L'], {commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30}); a.page('week');
  await a.zug(4, 2); const doc = a.f.contentDocument, ask = doc.querySelector('.exov'); ok(ask, 'Rückfrage');
  eq(ask.querySelector('.hd').textContent, 'Freitag auf Mittwoch verschieben?', 'Titel'); eq([ask.getAttribute('role'), ask.getAttribute('aria-label')], ['dialog', 'Freitag auf Mittwoch verschieben?'], 'Vorlesetext'); ok(wpDKn(a, 'Abbrechen').getBoundingClientRect().height >= 44, 'Abbrechen als Textknopf');
  await a.en(); a.f.style.width = '375px'; await a.tick(30); [...doc.querySelectorAll('.exov button')].forEach(b => { const r = b.getBoundingClientRect(); ok(r.height >= 44 && r.right <= 375 && b.scrollWidth <= b.clientWidth + 1, 'Knopf passt: ' + b.textContent); }); a.f.style.width = '';
  a.$('mvClose(); goWeek(2)'); const P = a.$('genWeek(S.p, 2)'), r = P.map((x, k) => x.m > 0 ? k : -1).filter(k => k >= 0); a.$(wpZT(2, r[0], r[1])); const L = [...wpWD(a).querySelectorAll('li button')]; eq(L.length, 1); eq(L[0].textContent.trim(), 'Remove', 'einzeln zurücknehmen heißt nicht wie die Leiste „Undo“');
  const b = await wpApp(['R', 'SST', 'B', 'R', 'VO2', 'R', 'L']); b.page(null); b.$("dykGo('wpDyk()')"); await b.tick(250); ok(wtOffenDet(b), 'Details offen'); eq(b.f.contentDocument.activeElement.textContent.trim(), 'Tag sperren', 'Fokus auf dem Knopf');
  a.noErrors(); b.noErrors();
});
test('F45/F46 (Nutzer): am Wochenende kein Pendeln, auch mit Samstag oder Sonntag als Pendeltag in alten Daten', async () => {
  const a = await wpApp(['R', 'B', 'R', 'SST', 'R', 'B2', 'B'], {commuter:true, commute:[false, true, false, false, false, true, true], commuteMin:30});
  a.$('S.p.commute[5] = S.p.commute[6] = true; S.d.commute[5] = S.d.commute[6] = true; save()'); ok(a.$('S.p.commute[5] && S.p.commute[6]'), 'alte Angaben bleiben gespeichert');
  for (const w of [2, 3, 4]) { const P = a.$(`genWeek(S.p, ${w})`); for (const i of [5, 6]) ok(P[i].t !== 'com' && !P[i].parts, `Woche ${w}: kein Pendeln am ${i === 5 ? 'Samstag' : 'Sonntag'}`); }
  ok(a.$('genWeek(S.p, 2).some((x, i) => i < 5 && (x.t === "com" || x.parts))'), 'unter der Woche weiter Pendeln');
  for (const i of [5, 6]) { ok(!a.$(`comAble(S.plan[${i}], ${i})`), 'comAble: Wochenende nein ' + i); eq(a.$(`wkComNeu(${i})`), null, 'kein Pendeln über die Tageskarte ' + i); ok(!a.$(`wpComSt(1, ${i}, S.plan[${i}])`).ok, 'nicht umschaltbar ' + i); }
  a.page('week'); for (const i of [5, 6]) ok(a.pend(4) && !a.pend(i), 'Pendelzeile ohne Knopf ' + i);
  a.$('wpCom(1, 5)'); ok(a.$("S.plan[5].t !== 'com' && !S.plan[5].parts"), 'nicht gependelt'); ok(/Am Wochenende kein Pendeln\./.test(wpDlg(a)), 'Hinweis im Dialog'); a.w.wpCancel(); a.$('goWeek(2)'); for (const i of [5, 6]) ok(a.pend(4) && !a.pend(i), 'nächste Woche: ohne Knopf ' + i);
  for (const i of [5, 6]) { a.$(`wpCom(2, ${i})`); ok(!(a.$('S.ov[2]') && a.$(`S.ov[2].com[${i}]`)), 'nächste Woche auch nicht ' + i); a.$(`toggleComF(2, ${i})`); ok(!(a.$('S.ov[2]') && a.$(`S.ov[2].com[${i}]`)), 'auch nicht über toggleComF ' + i); } a.w.wpCancel();
  ok(/Am Wochenende kein Pendeln/.test(wpWD(a).innerText), 'Hinweis unter „Details zur Woche“');
  a.$('tgl("commute", 5); tgl("commute", 6)'); ok(a.$('S.d.commute[5] && S.d.commute[6]'), 'Einstellungen: Wochenende nicht umschaltbar (alte Angaben unverändert)');
  await a.en(); ok(a.w.trText('Am Wochenende kein Pendeln.') === 'No commuting on weekends.', 'englisch'); a.noErrors();
});
test('F46: Samstag, der in der laufenden Woche schon Pendeltag ist, lässt sich ausschalten', async () => {
  const a = await wpApp(['R', 'B', 'R', 'SST', 'R', 'B2', 'B'], {commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30});
  a.$("S.plan[5] = splitComDay(S.p, S.plan[5], 5); save()"); ok(a.$('!!S.plan[5].parts'), 'Samstag ist Pendeltag (alter Stand)');
  const r = a.$('wkComNeu(5)'); ok(r && !r.y.parts, 'ausschalten möglich'); a.noErrors();
});

/* ---------- F46: Ausgleich aus „Auswirkungen auf deinen Plan“ (Fachregeln A1–A12) ---------- */
const impDat = d => ({goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-03-28', hours:12, startDate:'2026-11-09', commute:[false, false, false, false, false, false, false], ...d});
async function impApp(d){ const a = await boot({now:at(2026, 11, 10)}); makePlan(a, impDat(d)); a.$('[2, 3, 4, 5, 6].forEach(i => { if (S.plan[i].m > 0) S.plan[i] = {...REST}; }); S.fold = {...(S.fold || {}), imp:true}; save()'); return a; }
const impR = a => a.$('(r => r && {lvl:r.lvl, cw2:r.cw2, lost:r.lost, W:r.W, cmp:r.cmp})(impact())');

test('F46 Ausgleich: Knopf plant höchstens 2 lockere Einheiten ein, cw2 bleibt, Gewinn wird verrechnet, Zurücknehmen stellt her', async () => {
  const a = await impApp(); const r0 = impR(a); ok(r0 && r0.lvl !== 'ok' && r0.cw2 > a.$('S.wk'), 'Ausgangslage: Auswirkung mit Ausgleichswoche ' + JSON.stringify(r0));
  const pl = a.$('impCmpPlan(impact())'); ok(pl && pl.rows.length >= 1 && pl.rows.length <= 2, 'höchstens 2 Einheiten');
  pl.rows.forEach(q => { ok(['base', 'long'].includes(pl.P0[q.i].t), 'nur Grundlage oder Long Ride'); ok((q.to - q.from) % 15 === 0 && q.to - q.from >= 15, '15-Min.-Stufen'); });
  ok(a.$(`coWuMin(impCmpPlan(impact()).P) <= Math.floor(coWuBasis(genWeek(S.p, ${r0.cw2})) * 1.1)`), 'Woche höchstens 110 %');
  a.page('week'); ok(/Ausgleich in Woche \d+ · Ziel/.test(a.text()) && /\nAusgleich einplanen\n/.test(a.text()), 'Knopf in der Karte'); ok(/Harte Einheiten holst du nicht nach/.test(a.text()), 'A6-Text');
  a.$('impCmpGo(true)'); const r1 = impR(a);
  eq(r1.cw2, r0.cw2, 'cw2 wandert nicht weiter'); eq(JSON.stringify(r1.W), JSON.stringify(r0.W), 'Ausgleichswoche zählt nicht als geänderte Woche'); ok(r1.lost < r0.lost, 'Gewinn mit lost verrechnet');
  ok(r1.cmp && r1.cmp.w === r0.cw2 && r1.cmp.min === pl.min, 'eingeplant');
  ok(a.$('impOps().every(q => q.o.src === "imp" && q.o.op === "len")'), 'Ops mit src:imp'); ok(/Ausgleich eingeplant: Woche/.test(a.text()) && /Ausgleich zurücknehmen/.test(a.text()) && !/einplanen/.test(a.$('impactCard()')), 'Zeile statt zweitem Knopf');
  ok(a.$('!!bkUndo') && /Ausgleich/.test(a.$('bkUndo.why')), 'Schnappschuss mit Rückgängig'); ok(a.$('S.log.some(l => /Ausgleich eingeplant/.test(l.title))'), 'Logbuch');
  a.$('impCmpUndo()'); eq(a.$('impOps().length'), 0, 'zurückgenommen'); eq(Math.round(impR(a).lost), Math.round(r0.lost), 'wie vorher'); a.noErrors();
});
test('F46 Ausgleich: kein Knopf nach Krankheit, vor Planstart oder ohne Verlust; Rechnung prüft vorher (paCheck)', async () => {
  const a = await impApp(); a.$("S.plan[0] = {...S.plan[0], feel:'sick'}"); eq(a.$('impCmpPlan(impact())'), null, 'krank in den letzten 7 Tagen');
  a.$("S.plan[0] = {...S.plan[0], feel:'heavy'}"); eq(a.$('impCmpPlan(impact())'), null, 'richtig platt');
  const b = await boot({now:at(2026, 11, 10)}); makePlan(b, impDat({})); eq(b.$('impact()'), null, 'ohne Änderung keine Karte');
  const c = await impApp(); c.$('impAsk = null; const _p = paCheck; paCheck = () => ({warns:["Testhinweis"], easy:null}); impCmpGo(); paCheck = _p'); ok(c.$('impAsk && impAsk.warns[0] === "Testhinweis"'), 'Hinweis statt still übernehmen'); eq(c.$('impOps().length'), 0, 'noch nichts gespeichert');
  c.page('week'); ok(/Trotzdem einplanen/.test(c.text()), 'Trotzdem'); c.$('impCmpAbbr()'); eq(c.$('impAsk'), null); a.noErrors(); c.noErrors();
});
test('F46 Ausgleich: geänderte Einheit → Hinweis statt stillem Verwerfen, Karte aufklappbar über den Hinweis', async () => {
  const a = await impApp(); a.$('impCmpGo(true)'); const w = a.$('impOps()[0].w'), i = a.$('impOps()[0].o.i');
  a.$(`S.ov[${w}].ops.forEach(o => { o.base = 'anders'; })`); ok(a.$(`!!genWeek(S.p, ${w}).woLost`), 'Änderung verfällt mit Hinweis'); ok(/passt nach einer Änderung nicht mehr/.test(a.$('impactCard()')), 'Karte nennt es');
  a.$(`goWeek(${w})`); a.page('week'); ok(/Dein Ausgleich/.test(a.text()), 'Hinweis in der Woche ' + i);
  a.$('vw = null; S.fold = {}; save()'); a.page(null); a.$("dykGo('impDyk()')"); await a.tick(150); ok(a.$('S.fold.imp'), 'Karte aufgeklappt'); ok(a.f.contentDocument.getElementById('fx-imp'), 'Anker fx-imp'); a.noErrors();
});

/* Fehler 17.12.2026: Der nachgeholte Fitness-Check überschrieb einen gesperrten Sonntag, obwohl „leicht erkältet“ gemeldet war */
const tsDat = wDat({commuter:false, commute:[false, false, false, false, false, false, false], startDate:'2026-11-09'});
const tsT = a => a.$("S.plan.findIndex(x => x && x.t === 'test')"), tsD = (w, i) => new Date(2026, 10, 9 + (w - 1) * 7 + i, 9, 30).getTime(), tsIso = (w, i) => { const d = new Date(tsD(w, i)), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
/* Woche w ohne Check, offener Check ab from; code stellt den Rest der Lage her (vor dem ersten Zeichnen) */
async function tsApp(w, i, from, code){
  const a = await boot({now:at(2026, 11, 9)}); makePlan(a, tsDat); a.$('save()'); const b = await boot({now:tsD(w, i), store:a.store()});
  b.$(`S.wk = ${w}; S.p.owedSince = ${w}; S.p.tdCur = [${w}]; S.prevPlan = null; S.plan = genWeek(S.p, ${w}).map(x => x.t === 'test' ? {...REST} : x); S.blocked = {}; S.done = {}; S.log = []; S.ov = {}; S.coach = {}; S.p.testDue = S.d.testDue = ${from ? `{from:'${from}', w:${w}}` : 'undefined'}; ${code || ''}; save(); render()`);
  return b;
}
const TS_FREI = 'S.plan = S.plan.map(() => ({...REST}))', TS_SPERRE = "S.plan[6] = {...REST, n:'Tag gesperrt', blocked:true, wpJ:1, held:null}; S.blocked = {6:true}";
test('Nachholtest: gesperrter Tag bleibt gesperrt, der Check rückt in die nächste Woche', async () => {
  const a = await tsApp(6, 4, tsIso(6, 6), `${TS_FREI}; ${TS_SPERRE}`);
  eq(tsT(a), -1, 'kein Check in dieser Woche'); ok(a.$('S.plan[6].blocked && S.blocked[6]'), 'Sperre bleibt'); ok(a.$('testOwed(S.p)'), 'weiter offen');
  ok(hasTest(a.$('genWeek(S.p, 7)')), 'nächste Woche'); a.noErrors();
  const b = await tsApp(6, 4, tsIso(6, 6), TS_FREI); eq(tsT(b), 6, 'ohne Sperre weiter am Sonntag'); b.noErrors();
});
test('Nachholtest: überschriebene Sperre aus Version 244 wird wiederhergestellt', async () => {
  const a = await tsApp(6, 4, tsIso(6, 6), `${TS_FREI}; S.plan[6] = {...TESTX(), n:'Fitness-Check (nachgeholt): 20-Min-Test', adapted:true}; S.blocked = {6:true}; S.log = [{title:'Fitness-Check nachgeholt', day:6, text:'x'}]`);
  ok(a.$("S.plan[6].blocked && S.plan[6].t === 'rest'"), 'wieder gesperrt'); eq(tsT(a), -1); ok(!a.$("S.log.some(l => l.title === 'Fitness-Check nachgeholt')"), 'Hinweis weg');
  a.$('toggleBlock(6)'); ok(!a.$('S.blocked[6]') , 'lässt sich freigeben'); a.noErrors();
});
test('Nachholtest: Abstand nach krank, erkältet, platt und „Noch angeschlagen“; nie für heute', async () => {
  for (const [lv, n] of [['sick', 7], ['inj', 7], ['neck', 3], ['heavy', 2]]) {
    const a = await tsApp(6, 1, null, `${TS_FREI}; S.plan[1].feel = '${lv}'`);
    eq(a.$(`[1, 2, 3, 4, 5, 6, 7].map(k => testFrei(addD('${tsIso(6, 1)}', k)))`), [1, 2, 3, 4, 5, 6, 7].map(k => k >= n), lv); a.noErrors();
  }
  const b = await tsApp(6, 1, null, `${TS_FREI}; S.plan[0].feel = 'neck'; S.coach = {act:{d:'${tsIso(6, 1)}', r:'R0e', k:'ack'}}`);
  eq(b.$(`[2, 3, 4].map(j => testFrei(addD(wkStart(S.p, 6), j)))`), [false, false, true], 'ab Bestätigung +3');
  const c = await tsApp(6, 6, tsIso(6, 6), TS_FREI); eq(tsT(c), -1, 'Sonntag: nicht mehr für heute'); ok(hasTest(c.$('genWeek(S.p, 7)')), 'nächste Woche');
  const d = await tsApp(6, 4, tsIso(6, 5), `${TS_FREI}; S.plan[4] = {...D('vo2', 'VO2max', 60, 110, 120, '', '', ''), adapted:true}`); eq(tsT(d), 6, 'nicht am Tag nach einer harten Einheit'); d.noErrors();
});
test('Nachholtest: krank am Sonntag, nach dem Wochenwechsel kein Check vor +7', async () => {
  const a = await tsApp(6, 6, tsIso(7, 1), `${TS_FREI}; S.plan[6].feel = 'sick'; S.plan[1].feel = 'sick'`);
  ok(a.$("genWeek(S.p, 7).findIndex(x => x.t === 'test')") % 6 === 0 || !hasTest(a.$('genWeek(S.p, 7)')), 'Vorschau: frühestens Sonntag');
  a.setNow(tsD(7, 0)); a.$('render()'); const t = tsT(a); ok(t === -1 || t === 6, 'Woche 7: ' + t); ok(a.$('testOwed(S.p)'), 'weiter offen'); a.noErrors();
});
test('Nachholtest: Planen der nächsten Woche zieht keinen älteren offenen Check in die laufende Woche', async () => {
  const a = await tsApp(12, 2, null, `S.p.owedSince = 1; S.p.testDue = S.d.testDue = {from:'${tsIso(14, 0)}', w:13, wp:1}`); eq(tsT(a), -1, 'vorher');
  a.$('wpOff(13, 0); if (wpPend) wpGo(false)'); a.$('render()'); eq(tsT(a), -1, 'laufende Woche unverändert');
  eq(a.$("genWeek(S.p, 13).filter(x => x.t === 'test').length"), 1, 'Check in der geplanten Woche'); a.noErrors();
});
for (const [n, code] of [['Event ändern (evReplan)', 'evReplan()'], ['Einstellungen (replanCyc)', 'replanCyc()']]) test(`Nachholtest bei ${n}: Sperre und Abstand nach einer Erkältung bleiben, höchstens ein Check`, async () => {
  const a = await tsApp(6, 1, tsIso(6, 2), "S.plan[0].feel = 'neck'; S.plan[4] = {...REST, n:'Tag gesperrt', blocked:true, held:null}; S.blocked = {4:true}");
  for (let k = 0; k < 2; k++) { a.$(code); ok(a.$('S.plan[4].blocked && S.blocked[4]'), 'Sperre bleibt'); ok(a.$("S.plan.filter(x => x.t === 'test').length") <= 1, 'höchstens ein Check'); const t = tsT(a); ok(t === -1 || t >= 3, 'frühestens Donnerstag: ' + t); a.$('render()'); }
  ok(a.$('testOwed(S.p)'), 'weiter offen'); a.noErrors();
});
test('Woche zurücksetzen nach „krank“: kein Fitness-Check vor +7', async () => {
  const a = await tsApp(6, 1, tsIso(6, 2), "S.plan[0].feel = 'sick'"); eq(tsT(a), -1, 'vorher'); a.$('resetWeek()'); eq(tsT(a), -1, 'nachher'); a.noErrors();
});
test('Starttest nachtragen (t0Fix): nicht auf gesperrte Tage, nicht nach einer Erkältung', async () => {
  const a = await tsApp(1, 2, null, "S.plan = S.plan.map(() => ({...REST})); S.plan[2].feel = 'neck'; S.plan[5] = {...REST, n:'Tag gesperrt', blocked:true, held:null}; S.blocked = {5:true}; S.p.test0 = S.d.test0 = true; S.p.tests = true; S.p.res = {}; S.p.xTests = [1]; delete S.p.t0fix");
  eq(tsT(a), 6, 'Sonntag statt gesperrtem Samstag'); a.noErrors();
});
test('Vormerkung für einen älteren Check entfällt, wenn er vorher gemacht wurde', async () => {
  const a = await tsApp(12, 2, null, `S.p.owedSince = 1; S.p.testDue = S.d.testDue = {from:'${tsIso(13, 0)}', w:13, wp:1, alt:12}; S.p.testDone = [12]`);
  ok(!a.$('S.p.testDue') && !a.$('S.d.testDue'), 'Vormerkung weg'); a.noErrors();
});
