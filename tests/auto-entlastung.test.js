/* F42: Kleine Entlastungen automatisch mit Hinweis und Rückgängig (Fachregeln A-E1 bis A-E14) */
R.file = 'auto-entlastung';
const aeThu = at(2026, 11, 12), aeFri = at(2026, 11, 13);
const aeDat = d => ({goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false], ...d});
const AE_SST = "{...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}";
/* Do = Tag 3 hart, Fr bis So ohne harte Einheit; Coach an */
async function aeApp(c, now){
  const a = await boot({now:now || aeThu}); makePlan(a, aeDat({}));
  a.$(`S.coach = ${JSON.stringify({on:true, name:'Alex', ton:'kumpel', ...(c || {})})}; S.plan[3] = ${AE_SST}; [4, 5, 6].forEach(i => { S.plan[i] = {...D('base', 'Grundlage Z2', 60, 56, 70, '90 U/min', 'x', 'y')}; }); coDataDays = () => 160; bkUndo = null; save()`);
  return a;
}
/* zwei auffällige Morgenwerte heute (Ruhepuls +8, schlechter Schlaf) → R4b */
const aeMo = (a, today) => a.$(`S.mo = {}; for (let k = 8; k <= 20; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = ${JSON.stringify(today || {hr:58, sleep:'bad'})}; save()`);
const aeRule = a => a.$('(() => { const pk = coPack(), r = coRule(pk); return {id:r.id, kn:r.kn, auto:!!r.auto, rep:coReport(pk, r)}; })()');

test('R4b: automatisch locker statt hart, Hinweis mit Rückgängig und Warum, Logbuch, Coach sagt „Angepasst“', async () => {
  const a = await aeApp(); aeMo(a); const before = a.$('JSON.stringify(S.plan[3])');
  eq(aeRule(a).id, 'R4b', 'Ausgangslage R4b'); eq(a.$('aeRun()'), true, 'angewendet');
  eq(a.$('S.plan[3].n'), 'Locker statt hart'); eq(a.$('S.plan[3].m'), 60); eq(a.$('S.plan[3].adapted'), true); eq(a.$('JSON.stringify(S.plan[3].orig)'), before, 'orig ist die vorige Einheit');
  eq(a.$('S.ae.L.length'), 1); eq(a.$('S.ae.L[0].r'), 'R4b'); eq(a.$('S.ae.L[0].g'), 'mo:hr+sleep'); eq(a.$('S.coach.act.k'), 'easy');
  ok(!a.$('bkUndo'), 'keine allgemeine Rückgängig-Leiste (gezielt im Hinweis)');
  /* F51 (D2): Der Kernsatz nennt die Anpassung, der Grund steht darunter; „Plan angepasst“ steht nur einmal in der Karte (kein Kasten mit demselben Satz) */
  const t = a.page(null), kc = a.$("document.getElementById('fx-cocard').innerText");
  ok(/Plan angepasst: heute 60 Minuten locker statt „Sweet Spot 3 × 12“\.\s+Grund: Ruhepuls und Schlaf sind heute auffällig\./.test(kc), 'Hinweis: ' + kc.slice(0, 400)); eq((kc.match(/Plan angepasst/g) || []).length, 1, 'nicht doppelt: ' + kc.slice(0, 300));
  ok(a.$("(() => { const k = document.getElementById('fx-cokern'), g = document.getElementById('fx-ae'); return !!(k && g && (k.compareDocumentPosition(g) & 4)); })()"), 'Kernsatz zuerst, dann Grund und Kacheln');
  eq(a.$("JSON.stringify([...document.querySelectorAll('#fx-ae .cokach button')].map(b => [b.innerText.trim(), Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)]).map((q, i, A) => [q[0], q[1] === A[0][1] && q[2] === A[0][2]]))"), JSON.stringify([['Rückgängig', true], ['Warum?', true]]), 'gleich große Kacheln');
  const hint = a.$("aeWas(S.ae.L[0]) + ' ' + aeGrund(S.ae.L[0])"); ok(hint.length <= 120, 'Hinweis kurz: ' + hint.length);
  const lang = a.$("(() => { const L = []; ['easy', 'soft', 'softp'].forEach(kind => Object.keys(AE_G).filter(g => /^soft/.test(g) === (kind !== 'easy')).forEach(g => L.push(aeWas({kind, i:3, m:60, alt:'Long Ride mit Anstiegen'}) + ' ' + aeGrund({g})))); return L.filter(t => t.length > 150); })()");
  eq(lang, [], 'auch mit langem Titel (23 Zeichen) knapp');
  ok(/Rückgängig/.test(t) && /Warum\?/.test(t), 'Knöpfe'); ok(!/Plan so lassen/.test(t) && !/Heute locker statt hart\n/.test(t), 'kein zweiter Vorschlag');
  const r = aeRule(a); eq(r.id, 'R4b'); eq(r.auto, true); eq(r.kn, null); ok(/Locker statt hart/.test(r.rep.einheit) && !/Vorschlag|Angepasst|Morgenwerte/.test(r.rep.einheit + r.rep.spruch), 'Coach nur mit Tagesteil, nicht doppelt: ' + r.rep.einheit);
  ok(a.$("S.log[0].title === 'Plan automatisch angepasst' && /automatisch/.test(S.log[0].text)"), 'Logbuch mit „automatisch“');
  const btn = [...a.w.document.querySelectorAll('#fx-ae button')]; ok(btn.length >= 2 && btn.every(b => b.getBoundingClientRect().height >= 44), 'Knöpfe mindestens 44 pt');
  a.$('aeWhy = S.ae.L[0].k; render()'); ok(/Erholung oft noch nicht durch/.test(a.text()) && /Zur Einstellung/.test(a.text()) && !/nachholen/.test(a.$("document.getElementById('fx-ae').innerText")), 'Warum aufgeklappt, ohne Nachhol-Satz');
  ok(a.$("[...document.querySelectorAll('#fx-ae button')].some(b => b.textContent === 'Warum?' && b.getAttribute('aria-expanded') === 'true')"), 'aria-expanded'); eq(a.$("document.getElementById('fx-ae').getAttribute('aria-live')"), 'polite');
  a.noErrors();
});

test('Idempotent: zweiter Lauf, Neustart und Rückkehr ändern nichts; Obergrenzen pro Tag, Woche und harter Einheit (A-E7)', async () => {
  const a = await aeApp(); aeMo(a); a.$('aeRun()'); const p1 = a.$('JSON.stringify(S.plan)');
  eq(a.$('aeRun()'), false); eq(a.$('S.ae.L.length'), 1); eq(a.$('JSON.stringify(S.plan)'), p1);
  const b = await boot({now:aeThu, store:a.store()}); eq(b.$('S.ae.L.length'), 1, 'Neustart: kein zweiter Eintrag'); eq(b.$('JSON.stringify(S.plan)'), p1); b.noErrors();
  const c = await aeApp(); c.$("S.ae = {L:[{d:iso(-1), pid:S.pid, w:S.wk, hard:true, st:'undo', i:2, k:'x'}]}");
  eq(c.$('aeCapOk(true)'), false, 'schon eine harte Einheit in der Woche'); eq(c.$('aeCapOk(false)'), true);
  c.$("S.ae.L.push({d:iso(-2), pid:S.pid, w:S.wk, hard:false, st:'on', i:1, k:'y'})"); eq(c.$('aeCapOk(false)'), false, 'zwei pro Woche');
  c.$("S.ae.L = [{d:iso(0), pid:'anders', w:1, hard:false, st:'on', i:1, k:'z'}]"); eq(c.$('aeCapOk(false)'), false, 'eine pro Tag');
  c.$('S.ae.L = []'); aeMo(c); c.$("S.ae.L = [{d:iso(-1), pid:S.pid, w:S.wk, hard:true, st:'on', i:2, k:'x'}]"); eq(c.$('aeRun()'), false, 'über der Grenze: Vorschlag'); eq(aeRule(c).kn, 'easy');
  a.noErrors(); c.noErrors();
});

test('Rückgängig: exakt wie vorher, bis Tagesende, nur bei passender Signatur; danach nicht wieder und kein Vorschlag (A-E9, A-E10)', async () => {
  const a = await aeApp(); aeMo(a); const before = a.$('JSON.stringify(S.plan[3])'); a.$('aeRun()'); const k = a.$('S.ae.L[0].k');
  a.setNow(at(2026, 11, 12, 21, 30)); ok(/Plan angepasst/.test(a.page(null)), 'abends noch sichtbar (nicht nur 10 Minuten)');
  a.w.aeUndo(k); eq(a.$('JSON.stringify(S.plan[3])'), before, 'exakt wiederhergestellt'); eq(a.$('S.ae.L[0].st'), 'undo'); ok(a.$(`S.ae.no.includes(${JSON.stringify(k)})`));
  eq(a.$('S.coach.act.k'), 'keep', 'zählt wie „Plan so lassen“'); eq(a.$('aeRun()'), false, 'nicht wieder ausgelöst');
  const t = a.page(null); ok(!/Plan angepasst/.test(t), 'Hinweis weg'); ok(!/Heute locker statt hart/.test(t), 'kein Vorschlag mehr am Tag'); ok(/Zurückgenommen, Plan wie vorgesehen\./.test(t), 'Statuszeile');
  ok(!/Vorschlag:/.test(aeRule(a).rep.einheit), 'kein Vorschlags-Satz ohne Knopf');
  ok(a.$("S.log[0].title === 'Automatische Anpassung zurückgenommen'"), 'Logbuch');
  /* Signatur geändert: Rückgängig ändert nichts */
  const b = await aeApp(); aeMo(b); b.$('aeRun()'); const kb = b.$('S.ae.L[0].k'); b.$('S.plan[3] = {...S.plan[3], m:90}'); const p2 = b.$('JSON.stringify(S.plan[3])');
  b.w.aeUndo(kb); eq(b.$('JSON.stringify(S.plan[3])'), p2, 'geänderte Einheit bleibt'); ok(/nicht mehr möglich/.test(b.$('aeMsg'))); ok(!/Plan angepasst/.test(b.page(null)));
  /* erledigt oder Tag vorbei: kein Rückgängig */
  const c = await aeApp(); aeMo(c); c.$('aeRun()'); c.$('S.done[3] = true'); ok(!/Plan angepasst/.test(c.page(null)), 'erledigt'); eq(c.$('aeLive(S.ae.L[0])'), false);
  const d = await aeApp(); aeMo(d); d.$('aeRun()'); d.setNow(aeFri); eq(d.$('aeLive(S.ae.L[0])'), false, 'Tag vorbei');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('Schalter aus, Coach aus, R4a, Krankheit und ruhiger Modus: alles wie bisher (A-E4, A-E12)', async () => {
  const a = await aeApp({auto:false}); aeMo(a); eq(a.$('aeRun()'), false); eq(a.$('S.plan[3].n'), 'Sweet Spot 3×12'); eq(aeRule(a).kn, 'easy', 'Vorschlag mit Knopf'); ok(/Heute locker statt hart/.test(a.page(null)));
  const b = await aeApp({on:false}); aeMo(b); eq(b.$('aeRun()'), false, 'Coach aus');
  const c = await aeApp(); aeMo(c, {hr:58}); eq(aeRule(c).id, 'R4a'); eq(c.$('aeRun()'), false, 'R4a bleibt Vorschlag');
  const d = await aeApp(); aeMo(d); d.$("feelDay(3, 'sick')"); const p = d.$('JSON.stringify(S.plan)'); eq(d.$('aeRun()'), false, 'krank'); eq(d.$('JSON.stringify(S.plan)'), p); eq(aeRule(d).id, 'R0k');
  const e = await aeApp(); aeMo(e); e.$("S.plan[2] = {...S.plan[2], feel:'neck'}"); eq(e.$('aeRun()'), false, 'Erkältung von gestern (R0e)');
  const f = await aeApp(); aeMo(f); f.$('aeRun()'); f.$("S.plan[2] = {...S.plan[2], feel:'sick'}"); eq(aeRule(f).id, 'R0k'); ok(!/Plan angepasst/.test(f.page(null)), 'ruhiger Modus: kein Automatik-Hinweis');
  /* Standard an, auch ohne Feld (Bestandsnutzer) */
  const g = await aeApp(); g.$('delete S.coach.auto'); eq(g.$('aeOn()'), true);
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors(); e.noErrors(); f.noErrors(); g.noErrors();
});

test('Nie bei Check, Eventtag, Rennen, Tapering, vor A/B-Event, bearbeiteten oder erledigten Einheiten, nur heute und morgen (A-E5, A-E6)', async () => {
  const a = await aeApp(); eq(a.$('aeUnitOk(3)'), true, 'Ausgang'); eq(a.$('aeUnitOk(4)'), true, 'morgen'); eq(a.$('aeUnitOk(5)'), false, 'übermorgen'); eq(a.$('aeUnitOk(2)'), false, 'gestern');
  const u = (mod, msg) => { a.$(`(() => { const s = JSON.stringify(S.plan[3]); window.__ae0 = s; ${mod}; })()`); eq(a.$('aeUnitOk(3)'), false, msg); a.$('S.plan[3] = JSON.parse(window.__ae0); S.done = {}'); };
  u("S.plan[3] = D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y')", 'Fitness-Check'); u("S.plan[3] = D('race', 'Rennen', 60, 0, 0, '', 'x', 'y')", 'Rennen');
  u("S.plan[3] = {...S.plan[3], n:'Aktivierung vor dem Event'}", 'Aktivierung'); u("S.plan[3] = {...S.plan[3], moved:true, from:1}", 'verschoben'); u("S.plan[3] = {...S.plan[3], vOrig:{}}", 'Variante');
  u("S.plan[3] = {...S.plan[3], adapted:true, orig:{}}", 'schon angepasst'); u('S.done[3] = true', 'erledigt'); u("S.plan[3] = {...S.plan[3], wuLen:60}", 'per Wunsch verlängert');
  a.$("S.p.subs = [{id:'k1', name:'Kriterium', date:iso(2), prio:'B'}]"); eq(a.$('aeUnitOk(3)'), false, '2 Tage vor B-Event'); a.$("S.p.subs = [{id:'k1', name:'Kriterium', date:iso(2), prio:'C'}]"); eq(a.$('aeUnitOk(3)'), true, 'C-Event zählt nicht'); a.$('S.p.subs = []');
  a.$('window.__ph = phases; phases = p => window.__ph(p).map(q => ({...q, key:"taper"}))'); eq(a.$('aeUnitOk(3)'), false, 'Tapering'); a.$('phases = window.__ph');
  aeMo(a); a.$("S.plan[3] = D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y')"); eq(a.$('aeRun()'), false, 'R4c am Check: nichts automatisch'); a.noErrors();
});

test('R6 nur mit zweitem Zeichen von heute, R7 nur nach ungeplant hartem Vortag, VL4 automatisch (A-E2, A-E11)', async () => {
  const a = await aeApp(); const cand = mod => a.$(`(() => { const pk = coPack(); (${mod})(pk); const c = aeCand(pk, {id:'R6', kn:'easy'}); return c ? c.g : null; })()`);
  eq(cand('pk => {}'), null, 'R6 allein: Vorschlag'); eq(cand("pk => { pk.befinden = 'tired'; }"), 'r6feel');
  aeMo(a, {hr:58}); eq(cand("pk => { pk.morgen = {n:1, k:['hr']}; }"), 'r6mo', 'Morgenwert von heute');
  a.$("S.mo = {}; S.mo[iso(-1)] = {hr:60}"); eq(cand("pk => { pk.morgen = {n:1, k:['hr']}; }"), null, 'ohne Eintrag von heute nicht frisch');
  a.$("S.p.exe = {'1-0':{x:{t:'thr'}, verdict:'under', at:Date.now(), a:{day:iso(-1)}}}"); eq(cand('pk => {}'), 'r6under', 'Einheit unter Soll'); a.$("S.p.exe['1-0'].a.day = iso(-5)"); eq(cand('pk => {}'), null, 'Fahrt zu alt, auch wenn gerade erst bewertet');
  const r7 = (why, mod) => a.$(`(() => { const pk = coPack(); ${mod || ''}; const c = aeCand(pk, {id:'R7', kn:'easy', why:'${why}'}); return c ? c.g : null; })()`);
  eq(r7('extra'), 'r7extra'); eq(r7('over'), 'r7over'); eq(r7('hard', "S.plan[2] = {...D('thr', 'Schwelle 2×20', 70, 95, 105, '', 'x', 'y'), iv:{wu:10, reps:2, work:20, rest:5, lo:95, hi:105, cd:10}}"), null, 'gestern geplant hart: Vorschlag');
  eq(r7('hard', "S.plan[2] = D('base', 'Grundlage Z2', 60, 56, 70, '', 'x', 'y')"), 'r7hard', 'gestern ungeplant hart'); eq(r7('extra', "S.plan[2] = {...S.plan[2], moved:true, from:1}"), null, 'selbst verschoben');
  const b = await aeApp(); b.$("S.coach.inj = {last:iso(-3), ok:iso(0)}"); eq(aeRule(b).id, 'VL4'); eq(b.$('aeRun()'), true, 'VL4 automatisch'); const r = aeRule(b); ok(r.auto && /Wird es beim Fahren schlimmer, hör auf\./.test(r.rep.einheit), r.rep.einheit);
  ok(/Grund: Es ist die erste Fahrt nach deinen Schmerzen\./.test(b.page(null)));
  a.noErrors(); b.noErrors();
});

test('Fahrtbewertung (A-E8): Kürzen automatisch nur heute/morgen mit Hinweis, sonst Vorschlag mit Knopf; Text stimmt', async () => {
  const a = await aeApp(); a.$(`S.plan[4] = ${AE_SST}`); const p4 = a.$('JSON.stringify(S.plan[4])');
  a.$("window.__e = {verdict:'under', msgs:[], acts:[], at:Date.now()}; exeAdapt(window.__e, 3)");
  eq(a.$('S.plan[4].n'), 'Sweet Spot 2×12 (reduziert)', 'morgen automatisch: ein Intervall weniger'); eq(a.$('S.plan[4].iv.reps'), 2); eq(a.$('S.plan[4].m'), 54, 'Dauer neu aus Ein-/Ausfahren und Intervallen'); ok(/2×12/.test(a.$('S.plan[4].st')) && /ein Intervall weniger/.test(a.$('S.plan[4].st')), 'Text passt zur Änderung');
  eq(a.$('__e.adj'), 'Deshalb hat die App „Sweet Spot 3×12“ am Freitag angepasst: mit einem Intervall weniger. Rückgängig auf Heute.');
  eq(a.$('S.ae.L[0].src'), 'exe'); ok(/Plan angepasst: „Sweet Spot 3×12“ morgen mit einem Intervall weniger\. Grund: Die letzte harte Einheit lief schwerer als geplant\./.test(a.page(null)), 'Hinweis auf Heute');
  a.w.aeUndo(a.$('S.ae.L[0].k')); eq(a.$('JSON.stringify(S.plan[4])'), p4, 'Rückgängig exakt');
  /* übermorgen: nur Vorschlag mit Knopf, der wirklich funktioniert */
  const b = await aeApp(); b.$(`S.plan[5] = ${AE_SST}`); b.$("window.__e = {verdict:'under', msgs:[], acts:[], at:Date.now()}; exeAdapt(window.__e, 3)");
  eq(b.$('S.plan[5].n'), 'Sweet Spot 3×12', 'unverändert'); ok(/^Vorschlag: „Sweet Spot 3×12“ am Samstag mit einem Intervall weniger\./.test(b.$('__e.adj')), b.$('__e.adj'));
  ok(b.$("__e.acts.some(x => x[1] === 'mfSoften(5)')"), 'Knopf'); eq(b.$("exeAct('mfSoften(5)')"), 'mfSoften(5)', 'Knopf erlaubt'); b.w.mfSoften(5); ok(/\(reduziert\)$/.test(b.$('S.plan[5].n')), 'nach Zustimmung gekürzt'); eq(b.$('(S.ae && S.ae.L || []).length'), 0, 'Zustimmung ist keine Automatik');
  /* Schalter aus: auch morgen nur Vorschlag; Befinden „schwer“ nach der Fahrt ebenso */
  const c = await aeApp({auto:false}); c.$(`S.plan[4] = ${AE_SST}`); c.$("window.__e = {verdict:'under', msgs:[], acts:[], at:Date.now()}; exeAdapt(window.__e, 3)"); eq(c.$('S.plan[4].n'), 'Sweet Spot 3×12'); ok(c.$("__e.acts.some(x => x[1] === 'mfSoften(4)')"));
  const d = await aeApp(); d.$(`S.plan[4] = ${AE_SST}; S.p.exe = {[S.wk + '-3']:{verdict:'ok', msgs:[], acts:[], x:{t:'sst'}, at:Date.now(), adj:''}}`); d.w.exeFeel(d.$('S.wk'), 3, 'feel', 'low');
  ok(/\(reduziert\)$/.test(d.$('S.plan[4].n')), 'Befinden „ausgelaugt“: morgen gekürzt'); eq(d.$('S.ae.L[0].g'), 'softfeel');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('Zweimal zurückgenommen: einmal fragen; zwei Entlastungen in 14 Tagen: Erholungswoche anbieten; Sicherung und Altdaten', async () => {
  const a = await aeApp(); a.$("S.ae = {L:[], no:[], un:[iso(0), iso(-3)]}; save()"); ok(/zweimal zurückgenommen/.test(a.page(null)), 'Frage');
  a.w.aeAskAns(true); eq(a.$('S.coach.auto'), false); eq(a.$('aeOn()'), false); ok(!/zweimal zurückgenommen/.test(a.page(null)), 'nur einmal');
  const b = await aeApp(); b.$("S.ae = {L:[{d:iso(-2), st:'on', pid:S.pid}, {d:iso(-9), st:'on', pid:S.pid}], no:[], un:[]}"); ok(b.$('ovlSignals()').some(t => /automatisch entlastet/.test(t)), 'Zeichen'); ok(/Erholungswoche einlegen/.test(b.page(null)), 'Erholungswoche angeboten');
  /* Sicherung: S.ae ist Teil des Zustands; alte Stände ohne S.ae laden */
  const c = await aeApp(); aeMo(c); c.$('aeRun()'); const raw = JSON.parse(c.store()[c.$('K')]); ok(raw.ae && raw.ae.L.length === 1, 'im Zustand');
  const o = c.w.bkParse(JSON.stringify({app:'relentless', v:4, state:raw, plans:[]})); ok(o.state.ae && o.state.ae.L[0].vor, 'in der Sicherungsdatei mit vorheriger Einheit');
  const d = await aeApp(); d.$('delete S.ae; save()'); const e = await boot({now:aeThu, store:d.store()}); e.page(null); eq(e.$('aeSt().L.length'), 0); e.$('S.ae = "kaputt"'); eq(e.$('aeSt().L.length'), 0, 'kaputter Wert');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors(); e.noErrors();
});

test('Auslöser: beim Start und nach Morgenwerten, nicht beim Aufbau der Seite', async () => {
  const a = await aeApp(); aeMo(a); a.page(null); a.page('week'); eq(a.$('S.plan[3].n'), 'Sweet Spot 3×12', 'render ändert nichts');
  const s = await aeApp(); s.$("S.coach.inj = {last:iso(-3), ok:iso(0)}; save()"); s.page(null); eq(s.$('S.plan[3].n'), 'Sweet Spot 3×12', 'vor dem Neustart unverändert');
  const b = await boot({now:aeThu, store:s.store()}); eq(b.$('S.plan[3].n'), 'Locker statt hart', 'beim Start angewendet (VL4)'); eq(b.$('S.ae.L[0].r'), 'VL4'); b.noErrors();
  const c = await aeApp(); aeMo(c, {hr:58}); c.$('render()'); c.w.morSleep('bad'); eq(c.$('S.plan[3].n'), 'Locker statt hart', 'nach Morgenwerten');
  a.noErrors(); c.noErrors();
});

test('Einstellungen: Schalter mit Anker, Hinweis „Wusstest du schon?“, Englisch ohne fehlende Übersetzungen, hell und dunkel', async () => {
  const a = await aeApp(); let t = a.page('set-coach'); ok(/Kleine Anpassungen automatisch/.test(t)); ok(a.$("document.getElementById('coAuto').checked"), 'Standard an');
  a.w.coSet('auto', false); eq(a.$('S.coach.auto'), false); a.page('set-coach'); ok(!a.$("document.getElementById('coAuto').checked"));
  eq(a.$('DYK_AT.coauto'), ['set-coach', 'fx-coach', '#coAuto']); ok(a.$("DYK.some(x => x[0] === 'coauto' && /dykSet\\('settings','coauto'\\)/.test(x[3]))"), 'Hinweis mit Anker');
  a.w.dykSet('settings', 'coauto'); eq(a.$('pg'), 'set-coach');
  const b = await aeApp(); aeMo(b); b.$('aeRun()'); b.$(`S.plan[4] = ${AE_SST}`);
  const logs = () => b.$('S.log.slice(0, 3).forEach(l => { trText(l.title); trText(l.text); })');
  b.w.__iMiss = new Map(); await b.en(); b.page(null); b.$('aeWhy = S.ae.L[0].k; render()'); b.page('set-coach'); b.page('week'); logs();
  b.$("S.ae.un = [iso(0), iso(-3)]"); b.page(null); b.w.aeUndo(b.$('S.ae.L[0].k')); b.page(null); logs();
  b.$("window.__e = {verdict:'under', msgs:[], acts:[], at:Date.now()}; S.ae.L = []; exeAdapt(window.__e, 3); trText(__e.adj)"); b.page(null); logs();
  b.$(`S.plan[5] = ${AE_SST}; window.__e = {verdict:'under', msgs:[], acts:[], at:Date.now()}; S.ae.L = []; exeAdapt(window.__e, 3); trText(__e.adj); __e.acts.forEach(x => trText(x[0]))`);
  b.$('aeMsg = "Rückgängig nicht mehr möglich: Einheit geändert oder erledigt."'); b.page(null); b.$("trText(ovlSignals().concat(['Die App hat deinen Plan in den letzten 14 Tagen zweimal oder öfter automatisch entlastet.']).join(' '))");
  b.$("DYK.filter(x => /^co/.test(x[0])).forEach(x => { trText(x[1]); trText(x[2]); })");
  const miss = [...b.w.__iMiss.keys()]; eq(miss, [], 'fehlende Übersetzungen');
  ok(/Plan adjusted/.test(b.page(null)) || !b.$('aeSt().L.filter(aeLive).length'), 'englischer Hinweis');
  for (const th of ['light', 'dark']) { const c = await aeApp({theme:th}); c.$(`S.theme = '${th}'`); aeMo(c); c.$('aeRun()'); c.page(null); ok(c.w.document.getElementById('fx-ae'), th); c.noErrors(); }
  a.noErrors(); b.noErrors();
});

test('KI-Spruch und Push: Angewendetes heißt nie „Vorschlag“, Paket ruhig, „statt“ ist die ursprüngliche Einheit', async () => {
  const a = await aeApp(); aeMo(a); a.$('aeRun()');
  const p = a.$('(() => { const pk = coPack(), r = coRule(pk), q = coKiPrep(pk, r); return {rg:q.pruef.regel, ruhig:q.paket.ruhig, lage:q.pruef.spruch.lage}; })()');
  eq(p.rg.angepasst, true); eq(p.rg.vorschlag, false); eq(p.ruhig, true, 'keine Härte ankündigen'); eq(p.rg.statt, 'Sweet Spot 3 × 12');
  const pr = a.$('(() => { const pk = coPack(); return coKiPrep(pk, coRule(pk)).pruef; })()');
  const chk = t => a.w.coKiCheck({spruch:t}, pr).codes;
  ok(chk('Mein Vorschlag: heute schön locker.').includes('PR-22'), '„Vorschlag“ gesperrt'); ok(!chk('Plan angepasst, die Beine sagen danke.').includes('PR-22'), '„angepasst“ erlaubt, weil wirklich angepasst');
  ok(!/Vorschlag|suggest/i.test(JSON.stringify(a.$('copuTeasers()'))), 'Push-Sätze ohne „Vorschlag“');
  a.noErrors();
});

test('Signatur übersteht Neuladen und Sicherung (secTxt); Gewitter, Pause und Überlastung gehen vor', async () => {
  const a = await aeApp(); a.$(`S.plan[3] = {...S.plan[3], st:'Gleichmäßig "wie ein Zeitfahren", nicht <überziehen>'}; save()`); aeMo(a); a.$('aeRun()');
  const vor = a.$('JSON.stringify(secC(JSON.parse(JSON.stringify(S.ae.L[0].vor[3]))))');
  eq(a.$("aeSig({...S.plan[3], feel:'tired'}) !== aeSig(S.plan[3])"), true, 'Befinden in der Signatur');
  const g = a.$(`(() => { const pk = coPack(); pk.wetter = {tempC:12, tmax:13, gefuehlt:11, regenProzent:40, nass:false, wind:'stark', boeen:72, gewitter:false, wxVon:17, wxBis:19, src:'api'}; pk._i.wxOk = true; return coRule(pk).id; })()`);
  eq(g, 'R3', 'Gewitter/Sturm nach Auto-Entlastung weiter gewarnt'); ok(/Plan angepasst/.test(a.page(null))); a.noErrors();
  const st0 = a.store(), K0 = a.$('K');
  const b = await boot({now:aeThu, store:a.store()}); eq(b.$('aeLive(S.ae.L[0])'), true, 'nach Neuladen gültig'); ok(/Plan angepasst/.test(b.page(null)));
  b.w.aeUndo(b.$('S.ae.L[0].k')); eq(b.$('JSON.stringify(S.plan[3])'), vor, 'Rückgängig nach Neuladen exakt'); b.noErrors();
  const raw = JSON.parse(st0[K0]), o = b.w.bkParse(JSON.stringify({app:'relentless', v:4, state:raw, plans:[]})), st = {...st0}; st[K0] = JSON.stringify(o.state);
  const c = await boot({now:aeThu, store:st}); eq(c.$('aeLive(S.ae.L[0])'), true, 'nach Laden der Sicherung gültig'); c.w.aeUndo(c.$('S.ae.L[0].k')); eq(c.$('S.plan[3].n'), 'Sweet Spot 3×12'); c.noErrors();
});

test('Kürzen: ohne Änderung nichts übernehmen, ohne Intervalle ein Viertel kürzer, Folgen ohne letzten Abschnitt', async () => {
  const a = await aeApp(); eq(a.$("exeSoftOf(D('sst', 'Sweet Spot', 45, 88, 93, '', 'x', 'y'))"), null, '45 Min. ohne Intervalle: nichts');
  eq(a.$("exeSoftOf({...D('sst', 'Sweet Spot 2×10', 50, 88, 93, '', 'x', 'y'), iv:{wu:10, reps:2, work:10, rest:5, lo:88, hi:93, cd:5}})"), null, 'nur noch 2 Intervalle: nichts');
  eq(a.$("exeSoftOf(D('sst', 'Tempo', 80, 88, 93, '', 'x', 'y')).x.m"), 60); eq(a.$("exeSoftOf({...D('vo2', 'VO2max 8×3', 70, 110, 120, '', 'x', 'y'), iv:{wu:15, reps:8, work:3, rest:3, lo:110, hi:120, cd:10}}).dn"), 2, '8 → 6');
  eq(a.$("exeSoftOf({...D('vo2', 'Pyramide', 70, 110, 120, '', 'x', 'y'), iv:{wu:15, seq:[2, 3, 4, 3], rest:2, lo:110, hi:120, cd:10}}).x.iv.seq"), [2, 3, 4]);
  a.$("S.plan[4] = D('sst', 'Sweet Spot', 45, 88, 93, '', 'x', 'y'); window.__e = {verdict:'under', msgs:[], acts:[], at:Date.now()}; exeAdapt(window.__e, 3)");
  eq(a.$('S.plan[4].n'), 'Sweet Spot'); eq(a.$('(S.ae && S.ae.L || []).length'), 0); eq(a.$('__e.acts.length'), 0, 'kein Knopf ohne Wirkung'); a.noErrors();
});

test('Erholungswoche nach zwei Automatik-Entlastungen: eigener Einleitungssatz, nicht in der Erholungswoche, nur aktiver Plan', async () => {
  const a = await aeApp(); a.$("S.ae = {L:[{d:iso(-2), st:'on', pid:S.pid}, {d:iso(-9), st:'on', pid:S.pid}], no:[], un:[]}; ovlSignals = () => ['Die App hat deinen Plan in den letzten 14 Tagen zweimal oder öfter automatisch entlastet.']");
  let t = a.$('ovlCard()'); ok(/zweimal oder öfter automatisch entlastet\. Das kann ein Zeichen sein/.test(t) && !/Zusammen kann das/.test(t), 'eigener Satz');
  a.$('S.p.recW = [S.wk]'); eq(a.$('ovlCard()'), '', 'schon Erholungswoche'); a.$('S.p.recW = []');
  a.$("S.ae.L.forEach(e => { e.pid = 'anderer'; })"); eq(a.$('aeN14()'), 0, 'anderer Plan zählt nicht'); a.noErrors();
});

test('F60: minimierte Coach-Karte öffnet sich bei automatischer Anpassung einmal; Rückgängig danach erreichbar, kein zweites Öffnen', async () => {
  const exp = a => a.$("(() => { const b = document.getElementById('fx-comin'); return b ? b.getAttribute('aria-expanded') : null; })()");
  const a = await aeApp({min:1}); aeMo(a); eq(a.$('aeRun()'), true); a.page(null);
  eq(exp(a), 'true', 'Anpassung öffnet'); eq(a.$('S.coach.min'), 0); const k = a.$('S.ae.L[0].k'); ok(a.$(`S.coach.minAuf.includes('ae:${k}')`), 'Kennung gemerkt');
  ok(/Rückgängig/.test(a.$("document.getElementById('fx-cocard').innerText")), 'Rückgängig sichtbar');
  a.$("document.getElementById('fx-comin').click()"); await a.tick(20); eq(exp(a), 'false'); a.page(null); eq(exp(a), 'false', 'bleibt minimiert');
  const b = await boot({now:aeThu, store:a.store()}); b.page(null); eq(exp(b), 'false', 'nach Neustart kein zweites Öffnen');
  b.$("document.getElementById('fx-comin').click()"); await b.tick(20); b.w.aeUndo(k); eq(b.$('S.plan[3].n'), 'Sweet Spot 3×12', 'Rückgängig nach Öffnen');
  b.page(null); eq(exp(b), 'true', 'nach Rückgängig offen, kein Fehler');
  const e = await aeApp({min:1}); aeMo(e); e.$('aeRun()'); await e.en(); e.page(null); eq(exp(e), 'true'); ok(/Undo/.test(e.$("document.getElementById('fx-cocard').innerText")), 'EN: Undo');
  [a, b, e].forEach(x => x.noErrors());
});
