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
  ok(a.$('comAble(S.plan[4])'), 'umwandelbar'); a.page('week'); ok(/>Pendeln</.test(a.$('ctl0(S.plan[4], 4, true)')), 'Knopf in der Tageskarte'); ok(/toggleCom\(4\)/.test(a.$('S.fold = {...(S.fold || {}), wp:true}; weekPanel(S.wk, true)')), 'Feld unter „Pendeln“');
  const orig = a.$('JSON.stringify(S.plan[4])');
  a.$('toggleCom(4)'); eq(a.$('S.plan[4].parts.length'), 2, 'Hin- und Rückweg'); ok(a.$('S.plan[4].comAdd'));
  ok(a.$('S.plan[4].parts[0].iv') && a.$('S.plan[4].parts[1].lo') === 45, 'Intervalle auf dem Hinweg, Rückweg locker');
  ok(/Doch nicht pendeln/.test(a.$('ctl0(S.plan[4], 4, true)')), 'Rückweg angeboten');
  a.$('toggleCom(4)'); eq(a.$('JSON.stringify(S.plan[4])'), orig, 'wiederhergestellt'); a.noErrors();
});

test('Kein Pendeln für Tage in der Vergangenheit, erledigte Tage oder ohne Pendeln im Profil', async () => {
  const a = await boot({now:THU}); makePlan(a, wDat({}));
  a.$('S.done[4] = true'); const wp = a.$('S.fold = {...(S.fold || {}), wp:true}; weekPanel(S.wk, true)'); ok(!/toggleCom\(4\)/.test(wp + a.$('ctl0(S.plan[4], 4, true)')), 'erledigt: kein Pendeln');
  ok(!/toggleCom\(2\)/.test(wp + a.$('ctl0(S.plan[2], 2, true)')), 'Vergangenheit: kein Pendeln');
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
    a.page(null); a.$('instHelp = false'); const pg0 = a.$('pg'), before = a.text();
    a.$(`dykGo(${JSON.stringify(t[3])})`); await a.tick(100);
    const changed = a.$('pg') !== pg0 || a.text() !== before || (t[0] === 'team' && a.w.__opened) || (t[0] === 'inst' && a.$('instHelp') === true) || (t[0] === 'wkprof' && !!a.f.contentDocument.querySelector('#fx-wk.dyk-hit'));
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
  a.$("S.fold = {...(S.fold || {}), wp:true}"); a.page('week'); [...doc.querySelectorAll('#fx-wp .chips')].forEach((c, k) => { c.id = 'wpc' + k; same('#wpc' + k + ' > *', 'Woche anpassen Reihe ' + k); });
  const mk = c => { const e = doc.createElement('button'); e.className = c; e.textContent = 'Mo'; doc.getElementById('app').appendChild(e); return getComputedStyle(e); }, B = mk('btn'), G = mk('ghost'); eq(B.borderTopWidth, G.borderTopWidth, 'gleicher Rahmen bei btn und ghost'); eq(B.borderLeftWidth, G.borderLeftWidth);
  a.f.style.width = ''; a.f.style.height = ''; a.noErrors();
});

/* Hinweis-Knöpfe landen direkt am Feld */
test('Wusstest du schon: Knopf landet direkt im passenden Abschnitt und Feld', async () => {
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, {goal:'event', eventName:'Hauptrennen', eventDate:'2027-07-10', commuter:true, commute:[false, true, false, true, false, false, false], commuteMin:30, startDate:'2026-11-09'});
  const doc = a.f.contentDocument, D = a.$('DYK');
  D.filter(t => /dykSet\('settings'/.test(t[3] || '')).forEach(t => { const k = t[3].match(/dykSet\('settings','(\w+)'\)/)[1]; ok(a.$(`!!DYK_AT['${k}']`), 'Ziel festgelegt für ' + t[0]); });
  for (const [act, id, foc] of [["dykSet('settings','vac')", 'fx-vac', 'date'], ["dykSet('settings','tb')", 'fx-tb', 'checkbox'], ["dykSet('settings','age')", 'fx-age', 'bdD'], ["dykSet('settings','hr')", 'fx-hr', 'hrMaxI'], ['dykWeek()', 'fx-wp', '']]) {
    a.page(null); a.$(`dykGo(${JSON.stringify(act)})`); await a.tick(150);
    ok(doc.getElementById(id), `${act}: Abschnitt ${id} vorhanden`); const f = doc.activeElement; if (foc) ok(f && (f.id === foc || f.type === foc), `${act}: Feld ${foc} hat den Fokus (${f && (f.id || f.type)})`);
  }
  ok(/Diese Woche nicht alles machbar/.test(a.text()) && /Mit dem Rad zur Arbeit/.test(a.text()), 'Woche: Bereich zum Pendeln aufgeklappt'); a.noErrors();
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
