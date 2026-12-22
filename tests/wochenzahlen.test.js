/* Korrektur „Wochenzahlen“: „Fortschritt“, „Woche“ und „Heute“ zeigen für die laufende Woche dieselbe Zeit, dasselbe Soll und dieselben
   erledigten Einheiten; kein Haken auf kommenden Tagen; abgeschlossene Wochen springen am Montag nicht.
   Regeln W1 bis W8: claude/plan-fix-wochenzahlen-2026-12-22.md. Uhr: Mittwoch, 11.11.2026. Nutzt wtApp, WT_U, foMin, foTx, tcxFile. */
R.file = 'wochenzahlen';
const wzTx = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '', wzKarte = a => a.w.document.querySelector('section.hero');
const WZ_DI = () => at(2026, 11, 10), wzFahrt = (a, i, min, o) => a.$(`(() => { S.man = [...(S.man || []), ${JSON.stringify({id:'f' + i, n:'Fahrt', km:min / 2, sec:min * 60, tss:min * .8, np:150, ...(o || {})})}].map(r => r.day ? r : {...r, day:dstr(${i}), ts:dstr(${i}) + 'T08:00:00.000Z'}); })()`);
/* Nutzerfall: Dienstag gefahren, falscher Haken auf Mittwoch, zwei Pendeltage durch „Pendeln aus“ um je 50 Min. kürzer (5:40 → 4:00) */
async function wzNutzer(o){
  const a = await wtApp(['R', 'B60', 'B60', 'R', 'B60', 'R', 'B60'], {}, {now:WZ_DI(), ...(o || {})});
  a.$("(() => { const k = (i, m) => { S.plan[i] = {...S.plan[i], m, adapted:true, orig:{...S.plan[i], t:'com', n:'Pendeln mit dem Rad', m:m + 50}}; }; k(4, 45); k(6, 75); S.done = {1:true, 2:true}; S.log = []; })()"); wzFahrt(a, 1, 60); a.$('analyze(); save(); render()'); return a;
}

test('Kein Haken auf kommenden Tagen: tick setzt nicht, Entfernen geht, kein Knopf auf Startkarte und Tageskarte, Hinweis in DE und EN', async () => {
  const a = await wtApp(['R', 'B60', 'B60', 'R', 'SST', 'R', 'L240'], {}, {now:WZ_DI()});
  a.w.tick(2); eq(!!a.$('S.done[2]'), false, 'morgen'); a.w.tick(1); eq(a.$('S.done[1]'), true, 'heute'); a.w.tick(1); eq(a.$('S.done[1]'), false); a.w.tick(0); eq(a.$('S.done[0]'), true, 'gestern'); a.w.tick(0);
  a.$('S.done[2] = true; save()'); a.w.tick(2); eq(a.$('S.done[2]'), false, 'Entfernen geht immer');
  const K = i => { a.tag(i); const b = a.w.document.querySelector('#fx-wkt .wt-det'); if (!wtOffenDet(a)) b.click(); return a.w.document.getElementById('fx-wkt'); }, kn = k => [...k.querySelectorAll('button')].some(b => /^tick\(/.test(b.getAttribute('onclick') || '')), hoch = k => !!k.querySelector('input[type=file]');
  let k = K(1); ok(kn(k) && hoch(k), 'heute mit Knopf und Hochladen'); for (const i of [2, 4, 6]) { k = K(i); ok(!kn(k) && !hoch(k), 'kein Knopf an Tag ' + i); ok(/Abhaken geht am Tag selbst\. Früher fahren: erst auf heute verschieben oder tauschen\./.test(wzTx(k)), wzTx(k)); }
  a.$('S.done[1] = true; save(); render()'); ok(/Abhaken geht am Tag selbst\./.test(wzTx(K(2))) && !/Früher fahren/.test(wzTx(K(2))), 'heute schon erledigt: der Weg auf heute ist zu, also nicht genannt');
  a.$('S.done = {4:true}; save(); render()'); k = K(4); ok(kn(k) && /✓ Erledigt/.test(wzTx(k)), 'vorhandener Haken lässt sich entfernen');
  a.$('S.done = {}; save(); render()'); await a.en(); ok(/You can tick it off on the day itself\. To ride it earlier, first move or swap it to today\./.test(wzTx(K(2))), wzTx(K(2))); a.noErrors();
});

test('Startkarte: Doppeltipp nach „heute erledigt“ hakt morgen nicht ab; Einheit von morgen ohne Knopf und ohne Hochladen', async () => {
  const a = await wtApp(['R', 'B60', 'B60', 'R', 'SST', 'R', 'L240'], {}, {now:WZ_DI()}); a.page(null); const b = () => wzKarte(a).querySelector('.hbtn');
  ok(b(), 'heute mit Knopf'); b().click(); a.$('cheerShow = null; render()'); ok(/^Morgen · Mittwoch/.test(wzTx(wzKarte(a))), wzTx(wzKarte(a))); eq(b(), null, 'kein Knopf für morgen'); ok(/Abhaken geht am Tag selbst\./.test(wzTx(wzKarte(a)))); ok(!/Hochladen/.test(wzTx(wzKarte(a))));
  a.w.tick(2); eq(a.$('Object.keys(S.done).filter(k => S.done[k])'), ['1'], 'nur heute'); a.noErrors();
});

test('dnRein: künftige Haken beim Neustart und beim Laden eines Plans weg; bis heute, mit Fahrt oder Bewertung und Check mit Ergebnis bleiben', async () => {
  const a = await wzNutzer(), st = a.store(); a.$('render()'); eq(a.$('S.done[2]'), true, 'render bereinigt nicht');
  a.$('window.__s = snapOf(); applySnap(__s)'); eq(a.$('S.done'), {1:true}, 'applySnap'); a.noErrors();
  const b = await boot({now:WZ_DI(), store:st}); eq(b.$('S.done'), {1:true}, 'Neustart (auch nach dem Laden einer Sicherung)'); eq(b.$('JSON.parse(JSON.stringify(readLib().plans[S.pid].snap.done))'), {1:true}, 'gespeichert');
  b.$("S.done = {0:true, 1:true, 3:true, 4:true, 5:true}; S.p.exe = {[S.wk + '-3']:{a:{}, x:{}, score:80, verdict:'ok', msgs:[], acts:[]}}; S.actual = {4:{sec:100, tss:1}}"); eq(b.$('dnRein()'), 1); eq(b.$('S.done'), {0:true, 1:true, 3:true, 4:true});
  const c = `S.p.exe = {}; S.actual = {}; S.plan[3] = {...S.plan[1], t:'test', n:'Fitness-Check: 20-Min-Test'}; S.done = {3:true}; S.p.testDone = [1, 7]`;
  b.$(c + '; S.p.res = {}; S.p.hrRes = {}'); b.$('dnRein()'); eq([b.$('S.done'), b.$('S.p.testDone')], [{}, [7]], 'Check offen, Vermerk weg');
  b.$(c + "; S.p.res = {[S.wk]:{ftp:250}}"); eq(b.$('dnRein()'), 0); eq([b.$('S.done'), b.$('S.p.testDone')], [{3:true}, [1, 7]], 'Ergebnis eingetragen: bleibt');
  b.$("S.p.res = {}; S.done = {6:true}; S.wk = 2"); eq(b.$('dnRein()'), 0, 'andere Woche: nichts'); b.noErrors();
});

test('Hochladen für morgen ändert nichts, vor dem Planstart wie bisher; Liste „Einheiten bewerten“ nur bis heute', async () => {
  const a = await wtApp(['R', 'B60', 'B60', 'R', 'SST', 'R', 'L240'], {}, {now:WZ_DI()}), s0 = a.$('JSON.stringify([S.plan, S.done, S.man || [], S.p.exe || {}])');
  await a.w.exeUpload({files:[tcxFile(a)], value:''}, 2); eq(a.$('JSON.stringify([S.plan, S.done, S.man || [], S.p.exe || {}])'), s0, 'unverändert'); ok(/am Tag der Einheit/.test(a.$('exeErr.t')));
  a.$('exeErr = null'); a.page('rides'); eq([...a.w.document.querySelectorAll('input[type=file][onchange^="exeUpload"]')].map(e => e.getAttribute('onchange')), ['exeUpload(this, 1)'], 'nur heute'); eq((a.w.document.getElementById('app').textContent.match(/kommt noch/g) || []).length, 3);
  await a.w.exeUpload({files:[tcxFile(a)], value:''}, 1); ok(a.$("!!S.p.exe[S.wk + '-1']"), 'heute geht'); a.noErrors();
  const b = await boot({now:WZ_DI()}); makePlan(b, WT_D({startDate:'2026-11-16'})); eq(b.$('hasStarted(S.p)'), false); const i = b.$('S.plan.findIndex(x => x.m > 0)'); await b.w.exeUpload({files:[tcxFile(b)], value:''}, i); ok(b.$(`!!S.p.exe && !!S.p.exe[S.wk + '-${i}']`), 'vor Planstart wie bisher'); b.noErrors();
});
