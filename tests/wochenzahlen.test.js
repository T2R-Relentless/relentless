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

/* ---------- Gleiche Zahlen auf allen Seiten ---------- */
const wzH = s => foMin(String(s).replace(/^von /, '').trim());
/* Fortschritt, Woche und Heute lesen, untereinander vergleichen und die Werte zurückgeben: [erledigt, Einheiten, Minuten, Soll] */
function wzBeide(a, m){
  const {fow} = foPg(a), K = [...fow.querySelectorAll('.fo-k3k .fo-kv')].map(foTx), L = [...fow.querySelectorAll('.fo-k3k .fo-ks')].map(foTx), F = [...K[0].replace(/\s/g, '').split('/').map(Number), wzH(K[1]), wzH(L[1])], st = foTx(fow.querySelector('.fo-st')), satz = foTx(fow.querySelector('.fo-txt')), dy = [...fow.querySelectorAll('.fo-dy .sr-only')].map(wzTx);
  a.page('week'); const G = a.w.document.querySelector('#fx-wkd .wt-k p'), Z = wtZ(a), W = [Z.filter(z => /erledigt/.test(z.textContent)).length, Z.filter(z => z.querySelector('.wt-m') && a.$('viewPlan')[Z.indexOf(z)].m > 0).length, wzH(wzTx(G.querySelector('.wt-gr'))), wzH(wzTx(G.querySelector('span')))];
  eq(F, W, m + ': Fortschritt = Woche'); const w = a.$('wsZahl()'), z = a.$('hsTz()'); eq([w.nd, w.n, z.sum, z.plan.reduce((s, v) => s + v, 0)], F, m + ': Heute');
  const live = a.$('rcWeeks().map(wdAnz).find(r => r.live)'); eq([live.nd, live.n, live.dm, live.pm], F, m + ': Saison'); eq(a.$('coPack().zeit ? coPack().zeit.stdDieseWoche : null'), a.$(`coR(${F[2]} / 60, 2)`), m + ': Coach-Paket');
  a.page('state'); return {F, st, satz, dy};
}

test('Nutzerfall: nach dem Neustart 1 von 4 Einheiten und 1:00 von 4:00 auf allen Seiten, nächste ist Mittwoch', async () => {
  const a = await wzNutzer(), b = await boot({now:WZ_DI(), store:a.store()}); const r = wzBeide(b, 'Nutzerfall'); eq(r.F, [1, 4, 60, 240]); eq(r.st, 'Im Plan'); eq(r.satz, 'Alle bisherigen Einheiten dieser Woche sind erledigt. Als Nächstes: Mittwoch, Grundlage Z2 (1 Std.).');
  eq(r.dy, ['Ruhetag', 'erledigt', 'geplant', 'Ruhetag', 'geplant', 'Ruhetag', 'geplant']); b.page('week'); ok(!/erledigt/.test(wtZ(b)[2].textContent), 'Mittwoch offen'); b.noErrors();
});

test('Soll sinkt auf beiden Seiten gleich: Pendeln aus, gesperrter Tag, Krankheit', async () => {
  const neu = async d => { const a = await boot(); makePlan(a, WT_D(d)); a.$('S.done = {}; S.actual = {}; save(); render()'); return a; }, soll = a => a.$('S.plan.reduce((s, x) => s + x.m, 0)');
  const a = await neu({hours:5, commuter:true, commute:[false, false, false, true, true, false, false], commuteMin:55}); let v = wzBeide(a, 'vorher').F; a.w.toggleCom(3); await a.tick(20); let r = wzBeide(a, 'Pendeln aus').F; eq(v[3] - r[3], 50, `Pendeln aus (110 → 60 Min.): ${v} → ${r}`); eq(r[3], soll(a)); a.noErrors();
  const b = await neu(); b.$(`S.plan = ${JSON.stringify(['R', 'B60', 'B60', 'B60', 'B60', 'B60', 'B60'].map(k => WT_U[k]))}; save()`); v = wzBeide(b, 'vorher').F; b.w.wpOff(1, 3); await b.tick(20); const s = wzBeide(b, 'gesperrt'); eq(s.F, [0, 5, 0, 300], 'gesperrt ohne freien Tag: ' + v); eq(s.dy[3], 'entfallen'); ok(/1 Einheit ist entfallen\. 1 Einheit wurde nicht erledigt\. Nachholen musst du sie nicht\./.test(s.satz), s.satz); b.noErrors();
  const c = await neu(); c.$(`S.plan = ${JSON.stringify(['B60', 'R', 'B60', 'R', 'B60', 'R', 'L240'].map(k => WT_U[k]))}; S.done = {0:true}; save()`); v = wzBeide(c, 'vorher').F; eq(v, [1, 4, 60, 420]); c.w.feelDay(2, 'sick'); await c.tick(20); const k = wzBeide(c, 'krank'); eq(k.F[1], c.$('S.plan.filter(x => x.m > 0).length')); eq(k.F[3], soll(c)); ok(k.F[3] <= 360, 'Krankheit: ' + k.F); eq(k.st, 'Krankheitspause'); eq(k.dy[2], 'krank'); ok(/^1 Einheit ist wegen Krankheit entfallen\. Nachholen musst du sie nicht\./.test(k.satz), k.satz);
  await c.en(); c.w.__iMiss = new Map(); c.page('state'); ok(/1 session was dropped due to illness/.test(foTx(c.w.document.querySelector('#fx-fow .fo-txt')))); eq([c.w.trText('2 Einheiten sind entfallen.'), c.w.trText('1 Einheit ist entfallen.'), c.w.trText('entfallen')], ['2 sessions were dropped.', '1 session was dropped.', 'dropped']); c.noErrors();
});

test('Teilfahrt ohne Haken: Zeit ja, Einheit nein; Zusatzfahrt am Ruhetag: nur Zeit; Zustand nur aus den Tagen vor heute', async () => {
  const a = await wtApp(['B60', 'R', 'L240', 'R', 'B60', 'R', 'B60']); a.$('S.done = {0:true}'); wzFahrt(a, 2, 20); a.$('analyze(); save(); render()'); let r = wzBeide(a, 'Teilfahrt'); eq(r.F, [1, 4, 80, 420]); eq(r.dy[2], 'geplant'); ok(/Als Nächstes: Heute, Long Ride/.test(r.satz), r.satz); eq(r.st, 'Im Plan', 'heute offen ist kein Rückstand');
  a.page(null); a.$("hsSave({wo:1}); 0"); eq(/✓/.test(wzTx([...(() => { const d = a.w.document.createElement('div'); d.innerHTML = a.w.weekStrip(); return d.querySelectorAll('.wsd'); })()][2])), false, 'Wochenstreifen ohne Haken'); a.noErrors();
  const b = await wtApp(['B60', 'R', 'B60', 'R', 'B60', 'R', 'B60']); wzFahrt(b, 1, 50); b.$('analyze(); save(); render()'); r = wzBeide(b, 'Zusatzfahrt'); eq(r.F, [0, 4, 50, 240]); eq(r.st, 'Leicht im Rückstand', 'gleicht die verpasste Einheit nicht aus'); ok(/1 Einheit wurde nicht erledigt/.test(r.satz));
  wzFahrt(b, 2, 90); b.$('analyze(); save(); render()'); r = wzBeide(b, 'heute lang'); eq(r.F, [1, 4, 140, 240]); eq(r.st, 'Leicht im Rückstand', 'die Fahrt von heute verdeckt den Montag nicht'); b.$('S.done[0] = true; save(); render()'); eq(wzBeide(b, 'nachgetragen').st, 'Im Plan'); b.noErrors();
  /* W5: Pendeln aus und Ruhetag am Dienstag */
  const c = await wtApp(['B60', 'R', 'B60', 'R', 'R', 'R', 'R']); c.$("S.plan[1] = {...S.plan[1], orig:{...S.plan[0]}}; S.done = {0:true}; save()"); r = wzBeide(c, 'Ruhetag statt Pendeln'); eq([r.F, r.st, r.dy[1]], [[1, 2, 60, 120], 'Im Plan', 'Ruhetag']); c.$("S.plan[1] = {...S.plan[0]}; save()"); eq(wzBeide(c, 'ausgelassen').st, 'Leicht im Rückstand');
  c.$("S.plan = S.plan.map(() => ({...REST})); S.done = {}; save()"); eq(wzBeide(c, 'leer').st, 'Kein Training geplant'); c.noErrors();
});

test('Wochenwechsel: Rückblick und Saison zeigen am Montag dieselben Zahlen wie am Sonntag; Serie und Coach-Bilanz bleiben beim ursprünglichen Plan', async () => {
  const a = await wzNutzer(); a.$('dnRein()'); a.setNow(at(2026, 11, 15)); a.$('S.done[2] = true; S.done[4] = true; save(); render()'); const so = wzBeide(a, 'Sonntag').F; eq(so, [3, 4, 165, 240]);
  a.setNow(at(2026, 11, 16)); a.$('render()'); eq(a.$('S.wk'), 2); const r = a.$('S.p.wh[1]'); eq(r.ak, {n:4, nd:3, pm:240, dm:165}); eq([r.n, r.nd, r.pm, r.dm], [4, 3, 340, 165], 'gespeicherte Werte wie bisher'); eq(r.ak, a.$('(({n, nd, pm, dm}) => ({n, nd, pm, dm}))(wdAnz(S.p.wh[1]))'));
  a.$("rcSel.w = 1"); a.page('rc-w'); ok(/3\/4\s*Einheiten/.test(wzTx(a.w.document.getElementById('app'))) && /2:45\s*Std\. von 4/.test(wzTx(a.w.document.getElementById('app'))), 'Rückblick'); const D = a.$('foWochen(S.p).out[0]'); eq([D.pm, D.fill], [240, .75], 'Saisonbalken');
  /* Garmin-Fahrt der Vorwoche: Zusatzwerte rechnen mit, alte Wochen ohne Zusatz bleiben ohne */
  const nach = ohne => a.$(`(() => { const w = S.p.wh[1]; ${ohne ? 'delete w.ak;' : ''} S.p.exe = {}; const f = {id:'g${ohne}', n:'G', day:addD(S.p.start, 6), ts:addD(S.p.start, 6) + 'T09:00:00.000Z', sec:4500, km:30, tss:50, np:150}; S.man = S.man.filter(m => m.id[0] !== 'g').concat(f); gmPrevWeek(f, null, null); return S.p.wh[1]; })()`);
  let g = nach(0); eq([g.ak, g.nd, g.n], [{n:4, nd:4, pm:240, dm:240}, 4, 4]); g = nach(1); eq(g.ak, undefined, 'alte Woche nicht umgerechnet'); eq(a.$('wdAnz(S.p.wh[1]).pm'), 340, 'alte Woche wie gespeichert'); a.noErrors();
  /* Serie: gleiche Woche mit und ohne Zusatz */
  a.$("S.p.wh = {1:{w:1, n:5, nd:3, pm:300, dm:180, ak:{n:3, nd:3, pm:180, dm:180}}}"); eq(a.$('rcStreak().cur'), 0, 'kleineres Soll verlängert die Serie nicht'); eq(a.$('coErf().n28'), a.$('S.p.wh[1].n') + a.$('S.plan.filter((x, i) => i < todayIdx() && x.m > 0 && x.t !== "com").length'), 'Planerfüllung'); a.noErrors();
});

/* ---------- Korrekturrunde 1 ---------- */
test('Nach dem Planende: Haken der letzten Woche bleiben (Neustart und beendeter Plan geladen), Zahlen vollständig, Tage noch abhakbar', async () => {
  const a = await boot(); makePlan(a, WT_D()); const tot = a.$('phases(S.p).slice(-1)[0].to'), so = a.$(`addD(S.p.start, ${tot} * 7 - 1)`), D = n => { const [y, m, d] = so.split('-').map(Number); return at(y, m, d + n); };
  a.setNow(D(0)); a.$('render()'); eq(a.$('S.wk'), tot, 'letzte Woche');
  a.$(`S.plan = ${JSON.stringify(['B60', 'B60', 'R', 'B60', 'R', 'B60', 'B60'].map(k => WT_U[k]))}; S.done = {0:true, 1:true, 3:true, 5:true}; S.actual = {}; S.man = []; S.p.exe = {}; save(); render()`); const st = a.store();
  for (const n of [1, 3]) {
    const m = n === 1 ? 'Montag' : 'Mittwoch', b = await boot({now:D(n), store:st}), H = {0:true, 1:true, 3:true, 5:true}; eq(b.$('S.wk'), tot); eq(b.$('S.done'), H, m + ', Neustart');
    b.$('window.__s = snapOf(); applySnap(__s)'); eq(b.$('S.done'), H, m + ', applySnap'); eq(b.$('dnRein()'), 0);
    const z = b.$('wdZahl()'); eq([z.nd, z.n, z.dm, z.pm, z.nxt, z.miss], [4, 5, 240, 300, -1, 1], m); eq(b.$('hsTz().sum'), 240, m + ': Heute'); eq(b.$('wtIst(S.wk, true).min'), 240, m + ': Woche'); eq(b.$('(r => [r.nd, r.dm])(wdAnz(rcWeeks().find(r => r.live)))'), [4, 240], m + ': Saison');
    ok(!/Heute|Als Nächstes/.test(b.$('wdSatz(wdZahl())')), 'kein „Heute“ in der alten Woche'); eq(b.$('exeKommt(6)'), false, 'Hochladen offen'); b.w.tick(6); eq(b.$('S.done[6]'), true, m + ': letzter Tag abhakbar'); { const d = b.w.document.createElement('div'); d.innerHTML = b.$('weekStrip()'); eq([(d.innerHTML.match(/<em>✓/g) || []).length, d.querySelectorAll('.today').length], [5, 0], m + ': Streifen'); } eq(b.$('wdZahl().nd'), 5); b.noErrors();
  }
});

test('„Heute“: Teilfahrt ohne Haken lässt die Einheit offen (Startkarte und Kurzzeile), zwei Einheiten wie bisher', async () => {
  const a = await wtApp(['R', 'B60', 'B60', 'R', 'B60', 'R', 'B60']); a.$("S.plan[2] = {...S.plan[2], m:120}; S.done = {1:true}"); wzFahrt(a, 2, 20); a.$('analyze(); save(); render()'); eq([!!a.$('S.actual[2]'), !!a.$('S.done[2]')], [true, false], 'Teilfahrt');
  a.page(null); let k = wzTx(wzKarte(a)); ok(/^Heute/.test(k) && /Als erledigt markieren/.test(k) && !/✓ Erledigt/.test(k), k); eq(wzKarte(a).querySelector('.line-through'), null);
  const zeile = () => { const d = a.w.document.createElement('div'); d.innerHTML = a.w.hsHeuteZeile(a.$('S.p')); return d; }; ok(/Als erledigt markieren/.test(wzTx(zeile())) && !/✓ Erledigt/.test(wzTx(zeile())), 'Kurzzeile'); const r = wzBeide(a, 'Teilfahrt'); eq(r.F, [1, 4, 80, 300]); eq(r.dy[2], 'geplant');
  a.w.tick(2); a.$('cheerShow = null'); a.page(null); ok(/✓ Erledigt/.test(wzTx(zeile()))); ok(!/^Heute/.test(wzTx(wzKarte(a))), 'mit Haken weiter');
  a.$("S.done = {1:true}; S.plan[2] = {...S.plan[2], parts:[{lbl:'Hinweg', m:60, st:'a'}, {lbl:'Rückweg', m:60, st:'b'}]}; S.p.exeP = {[S.wk + '-2']:[{score:80}]}"); eq(a.$('heroDn(2)'), false, 'ein Teil offen'); ok(!/✓ Erledigt/.test(wzTx(zeile())), 'Kurzzeile: nur Hinweg'); a.$("S.p.exeP[S.wk + '-2'].push({score:80})"); eq(a.$('heroDn(2)'), true, 'beide Teile');
  a.noErrors();
});

test('Wochenseite: Haken auf einem kommenden Tag zählt nicht als erledigt', async () => {
  const a = await wzNutzer(); eq([a.$('wtDone(S.wk, 1, true)'), a.$('wtDone(S.wk, 2, true)')], [true, false]); a.page('week'); ok(!/erledigt/.test(wtZ(a)[2].textContent)); a.noErrors();
});
