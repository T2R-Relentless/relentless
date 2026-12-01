/* F50: Gesund und fit melden, Plus-Angebot bei „Fit und motiviert“, Puls-Hinweis (claude/f50-fachregeln.md, Teil 1 bis 4).
   Ergänzt die F50-Fälle in coach.test.js: Tag +2/+3, Ruhetag, Englisch, Schontage und Kraftpause, sickNext, Plus-Grenzen,
   Rückgängig über den Schnappschuss, Puls-Grenzwerte, Ausschlüsse, Pause von 3 Tagen, Stufen von „Heute lockerer“, Textlänge. */
R.file = 'fit-puls';
const FP_THU = at(2026, 11, 12);
const FP_D = {goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false,
  commute:[false, false, false, false, false, false, false], strN:2, mobN:3, strDays:[true, false, false, true, false, false, false]};
/* App am Tag now (Plan ab Woche 9.11.2026), Coach an; unit: Einheit für Donnerstag (Index 3) */
async function fpApp(o){
  o = o || {}; const a = await boot({now:o.now || FP_THU}); makePlan(a, {...FP_D, ...(o.d || {})});
  a.$(`S.coach = {on:true, name:'Alex', ton:'kumpel'}; ${o.unit ? `S.plan[3] = ${o.unit};` : ''} save()`); a.page(null); return a;
}
const FP_SST = "{...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}";
const fpBase = m => `D('base', 'Grundlage Z2', ${m}, 56, 72, '90 U/min', 'x', 'y')`;
/* Regel und Bericht; mod: Funktionstext pk => {…} */
const fpR = (a, mod) => JSON.parse(a.$(`(() => { const pk = coPack(); (${mod || '() => {}'})(pk); const r = coRule(pk), rep = coReport(pk, r); return JSON.stringify({id:r.id, kn:r.kn, kn2:r.kn2, kn3:r.kn3, k:r.k, fv:r.fv, plus:r.plus, st:r.st, hs:pk._i.hs, bef:pk.befinden, calm:!!rep.calm, txt:[rep.insight, rep.einheit, rep.spruch].join(' '), w:rep.words}); })()`));
const fpCard = a => { a.page(null); return a.$("(() => { const c = document.getElementById('fx-cocard'); return c ? c.innerText : ''; })()"); };
/* F51: nach Krankheit und bei Erkältung stehen statt der Regel-Knöpfe die Kacheln der Frage „Wie geht es dir heute?“ (coIllTip) */
const fpBtns = a => { a.page(null); return a.$("[...document.querySelectorAll('#fx-cocard button[onclick^=\"coTake\"], #fx-cocard button[onclick^=\"coIllTip\"]')].map(b => b.getAttribute('onclick').replace(/^(coTake|coIllTip)\\('|'\\)$/g, ''))"); };
const fpState = a => a.$('JSON.stringify({plan:S.plan, p:S.p, ov:S.ov || null, blocked:S.blocked || null})');
/* Schnappschuss des letzten Plan-Knopfs zurückspielen (wie „Rückgängig“ in der Leiste) und neu starten */
async function fpBack(a, now){ const v = await a.$('bkGet(bkUndo.k)'); ok(v && v.state, 'Schnappschuss im Gerät'); a.w.bkWriteRaw(v); return boot({now:now || FP_THU, store:a.store()}); }
/* F38-Abschnitte (S.vo2r): n Vergleichsfahrten (draußen, alle 3 Tage ab Tag −2), Puls = h0 + 0,4 × Watt mit kleiner Streuung,
   und die Fahrt „cur“ am Tag day mit dev Schlägen mehr. o: zusätzliche Felder von cur; seg: Abschnitte je Vergleichsfahrt. */
const fpVo2 = (dev, o) => { o = o || {}; const n = o.n == null ? 10 : o.n, st = o.step || 3, h0 = o.h0 == null ? 60 : o.h0, day = o.day || 0, seg = o.seg || 4, cur = o.cur || {};
  return `(() => { S.vo2r = {}; for (let q = 0; q < ${n}; q++) { const k = 2 + ${st} * q + ${o.off || 0}, j = ((k * 7) % 5) - 2; S.vo2r['r' + k] = {d:iso(-k), s:[150, 165, 180, 195].slice(0, ${seg}).map((w, z) => w + ':' + (${h0} + w * .4 + j + (z % 2 ? 1 : -1))).join(',')}; }
    S.vo2r.cur = {d:iso(${day}), s:[150, 165, 180, 190].map(w => w + ':' + (${h0} + w * .4 + ${dev})).join(','), ...${JSON.stringify(cur)}}; save(); })()`; };
const fpSig = a => a.$('JSON.stringify(coHrSig())');

/* ---------- Teil 1: Gesund melden ---------- */

test('1.1, 1.2: krank Tag 0 nur Erholung ohne Knopf, Tag +1 und +2 „Erholung nach Krankheit“ mit Knopf und Fieber-Zeile, Tag +3 normal', async () => {
  const a = await fpApp({now:at(2026, 11, 10)}); a.$("feelDay(todayIdx(), 'sick')");
  let r = fpR(a); eq(r.id, 'R0k'); eq(r.k, 0); eq(r.kn3, null, 'Tag 0: kein „Heute geht es wieder“'); ok(/Heute zählt nur Erholung/.test(r.txt), r.txt);
  let c = fpCard(a); ok(!/Heute geht es wieder|Wieder gesund/.test(c) && !/fieberfrei bist\./.test(c), 'Tag 0: weder Knopf noch Fieber-Zeile: ' + c); ok(!fpBtns(a).includes('well'));
  for (const [day, k] of [[11, 1], [12, 2]]) {
    a.setNow(at(2026, 11, day)); r = fpR(a); eq(r.id, 'R0k', 'Tag +' + k); eq(r.k, k); eq(r.kn3, 'well', 'Tag +' + k + ': Knopf');
    ok(/Erholung nach Krankheit/.test(r.txt) && !/Heute zählt nur Erholung/.test(r.txt), 'Tag +' + k + ': ' + r.txt); ok(r.calm && r.w >= 30 && r.w <= 60, 'ruhig, Wörter ' + r.w);
    c = fpCard(a); ok(/Wieder gesund/.test(c) && /Nur wenn du seit 24 Stunden fieberfrei bist\./.test(c), 'Tag +' + k + ': Knopf mit Fieber-Zeile'); ok(fpBtns(a).includes('well'));
  }
  a.setNow(at(2026, 11, 13)); r = fpR(a); ok(!/^R0/.test(r.id), 'Tag +3: keine Krank-Nachricht mehr: ' + r.id); ok(!/Erholung nach Krankheit|Heute zählt nur Erholung/.test(r.txt));
  a.noErrors();
});

test('1.1: Tag +1 auf einem Ruhetag – eigener Text ohne „locker fahren“, Knopf bleibt', async () => {
  const a = await fpApp({now:at(2026, 11, 10)}); a.$("feelDay(todayIdx(), 'sick')"); a.setNow(at(2026, 11, 11)); a.$('S.plan[2] = {...REST}; save()');
  const r = fpR(a); eq(r.id, 'R0k'); eq(r.kn3, 'well'); ok(/Heute ist ohnehin Ruhetag/.test(r.txt) && !/Heute darfst du wieder locker fahren/.test(r.txt), r.txt); a.noErrors();
});

test('1.2: leicht erkältet – Knopf schon an Tag 0, ohne Fieber-Zeile; Gesundmeldung beendet die Nachricht sofort', async () => {
  const a = await fpApp(); a.$("feelDay(todayIdx(), 'neck')");
  eq(fpR(a).kn3, 'well'); const c = fpCard(a); ok(/Wieder gesund/.test(c), 'Knopf'); ok(!/fieberfrei bist\./.test(c), 'keine Fieber-Zeile bei Erkältung'); ok(fpBtns(a).includes('well'));
  const s0 = fpState(a); a.w.coTake('well'); eq(fpState(a), s0, 'Plan unverändert'); const r = fpR(a); eq(r.id, 'R0g'); ok(/schön, dass es dir besser geht/.test(r.txt) && /ersten Minuten bewusst locker/.test(r.txt), r.txt);
  a.page(null); eq(a.$("document.querySelector('#fx-cocard button[data-ill=well]').getAttribute('aria-pressed')"), 'true', 'Rückgängig am selben Tag: zweiter Tipp auf die markierte Kachel „Wieder gesund“');
  a.w.coIllTip('well'); eq(fpR(a).id, 'R0e', 'zurückgenommen'); a.noErrors();
});

test('1.3, 1.6: Gesundmeldung an Tag +1 – Plan, Schontage, Kraftpause und Mobilität bleiben gleich; R0g bis Tag +2, danach normal', async () => {
  const a = await fpApp({now:at(2026, 11, 10)}); a.$("feelDay(todayIdx(), 'sick')"); a.setNow(at(2026, 11, 11)); a.page(null);
  const s0 = fpState(a), sm0 = a.$('JSON.stringify(sickMaps(S.p, S.wk, S.plan))'), P = d => a.$(`JSON.stringify(sickStrPause('${d}'))`), sp0 = ['2026-11-11', '2026-11-12', '2026-11-13'].map(P);
  ok(a.$('S.plan[2].fu') === 1 && a.$('S.plan[2].m') <= 45, 'Ausgang: Tag +1 ist Schontag (höchstens 45 Min.)');
  a.$('bkUndo = null'); a.w.coTake('well'); eq(a.$('S.coach.well'), '2026-11-11');
  eq(fpState(a), s0, 'Plan, Plandaten und Sperren unverändert'); ok(!a.$('bkUndo'), 'kein Schnappschuss'); eq(a.$('JSON.stringify(sickMaps(S.p, S.wk, S.plan))'), sm0, 'Kraft und Mobilität unverändert');
  eq(['2026-11-11', '2026-11-12', '2026-11-13'].map(P), sp0, 'Kraftpause unverändert');
  let r = fpR(a); eq(r.id, 'R0g'); ok(/Heute und morgen bleibt es trotzdem locker/.test(r.txt) && /Ab Freitag läuft der Plan normal weiter/.test(r.txt), r.txt);
  ok(/Herzstolpern/.test(r.txt), 'Warnsatz'); ok(!/Heute zählt nur Erholung|Erholung nach Krankheit/.test(r.txt), 'keine Krank-Nachricht'); ok(r.calm && r.w >= 30 && r.w <= 60, 'Wörter ' + r.w);
  a.setNow(at(2026, 11, 12)); a.page(null); r = fpR(a); eq(r.id, 'R0g', 'Tag +2 noch R0g'); ok(/Heute bleibt es trotzdem locker/.test(r.txt) && /Ab Freitag/.test(r.txt), r.txt);
  eq(r.kn3, null, 'Rückgängig nur am Tag der Meldung'); eq(a.$('S.plan[3].n'), JSON.parse(s0).plan[3].n, 'Tag +2 bleibt wie nach der Krankmeldung');
  a.setNow(at(2026, 11, 13)); a.page(null); r = fpR(a); ok(!/^R0/.test(r.id), 'Tag +3: normale Regeln ' + r.id);
  a.noErrors();
});

test('1.2: spätere Krank-Meldung hebt die Gesundmeldung auf; Rückgängig stellt den vorigen Wert her', async () => {
  const a = await fpApp({now:at(2026, 11, 10)}); a.$("feelDay(todayIdx(), 'sick')"); a.setNow(at(2026, 11, 11)); a.page(null);
  a.w.coTake('well'); eq(fpR(a).id, 'R0g');
  a.setNow(at(2026, 11, 12)); a.page(null); a.$("feelDay(todayIdx(), 'sick')");
  let r = fpR(a); eq(r.id, 'R0k'); eq(r.k, 0); ok(/Heute zählt nur Erholung/.test(r.txt), 'wieder Tag 0');
  /* Gesundmeldung gestern, heute erneut gesund gemeldet und zurückgenommen: der Wert von gestern gilt wieder */
  const b = await fpApp({now:at(2026, 11, 10)}); b.$("feelDay(todayIdx(), 'neck')"); b.w.coTake('well'); b.setNow(at(2026, 11, 11)); b.page(null);
  eq(b.$('S.coach.well'), '2026-11-10'); b.$("S.coach.well = '2026-11-11'; S.coach.wellVor = '2026-11-10'; save()"); b.w.coTake('unwell'); eq(b.$('S.coach.well'), '2026-11-10', 'Rückgängig: voriger Wert');
  eq(fpR(b).id, 'R0g'); a.noErrors(); b.noErrors();
});

test('1.2, 1.3: Krank am Sonntag (sickNext) – Gesundmeldung am Montag gilt auch am Dienstag, Plan der neuen Woche unverändert', async () => {
  const a = await fpApp({now:at(2026, 11, 15)}); a.$("feelDay(todayIdx(), 'sick')"); a.setNow(at(2026, 11, 16)); a.page(null);
  const sn = a.$('JSON.stringify(S.p.sickNext || null)'); let r = fpR(a); eq(r.id, 'R0k'); eq(r.k, 1); eq(r.kn3, 'well');
  const s0 = fpState(a); a.w.coTake('well'); eq(fpState(a), s0, 'Plan unverändert'); eq(a.$('JSON.stringify(S.p.sickNext || null)'), sn, 'sickNext bleibt');
  eq(fpR(a).id, 'R0g'); a.setNow(at(2026, 11, 17)); a.page(null); r = fpR(a); eq(r.id, 'R0g', 'Dienstag (Tag +2): gesund gemeldet, keine Krank-Nachricht'); ok(!/Heute zählt nur Erholung|Erholung nach Krankheit/.test(r.txt), r.txt);
  a.setNow(at(2026, 11, 18)); a.page(null); ok(!/^R0/.test(fpR(a).id), 'Mittwoch: normal'); a.noErrors();
});

/* ---------- Fit und motiviert ---------- */

test('1.4, 1.5: „Fit“ – erkältet Tag 0 beendet die Nachricht sofort; vorhandene Anpassung „müde“ bleibt; nur für heute; Zurücknehmen genau', async () => {
  const a = await fpApp(); a.$("feelDay(todayIdx(), 'neck')"); const s0 = fpState(a); a.w.coFitMark(3);
  eq(a.$('S.coach.well'), '2026-11-12', 'erkältet Tag 0: Gesundmeldung sofort'); eq(fpState(a), s0, 'Plan bleibt'); eq(fpR(a).id, 'R0g'); ok(!a.$('feelMsg'), 'kein Tag-0-Hinweis bei Erkältung');
  const b = await fpApp(); b.$("feelDay(3, 'tired')"); const s1 = fpState(b), c0 = b.$('JSON.stringify(S.coach)'); b.w.coFitMark(3);
  eq(fpState(b), s1, 'Anpassung „müde“ bleibt, orig wird nicht zurückgeholt'); eq(b.$('S.plan[3].feel'), 'tired'); eq(fpR(b).bef, 'tired', 'Befinden des Tages bleibt maßgeblich');
  b.w.coFitUndo(); eq(b.$('JSON.stringify(S.coach)'), c0, 'Zurücknehmen: S.coach genau wie vorher');
  const c = await fpApp(); const c1 = c.$('JSON.stringify(S.coach)'); c.w.coFitMark(4); eq(c.$('JSON.stringify(S.coach)'), c1, 'anderer Tag als heute: nichts');
  c.$("heroTab = 'feel'"); c.page(null); c.$('openDay(4)'); ok(!c.$("document.querySelectorAll('#feel-fit').length > 1"), 'Stufe nur einmal');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('1.4: „Fit“ übersteht den Neustart, Englisch der Stufe und des Coach-Texts', async () => {
  const a = await fpApp({unit:FP_SST}); a.w.coFitMark(3); const st = a.store(); a.noErrors();
  const n = await boot({now:at(2026, 11, 13), store:st}); n.page(null); eq(n.$('coFitHeute()'), false, 'gilt nur heute'); n.noErrors();
  const b = await boot({now:FP_THU, store:st}); b.page(null);
  eq(b.$('coFitHeute()'), true, 'nach Neustart'); eq(fpR(b).fv, 'hard');
  await b.en(); b.$("heroTab = 'feel'"); b.page(null); const t = b.$("document.querySelector('.feelb').innerText");
  ok(/Fit and motivated/.test(t) && /Well rested, fresh legs, keen to train/.test(t), 'Stufe auf Englisch: ' + t.slice(0, 200));
  const r = fpR(b); ok(/Good starting point\. Ride/.test(r.txt) && /exactly as prescribed/.test(r.txt), r.txt); ok(!/[äöüß]/.test(r.txt), 'kein Deutsch: ' + r.txt);
  b.noErrors();
});

/* ---------- Teil 2: Plus-Angebot ---------- */

test('2.1: kein Plus-Angebot im Tapering, nach Krankheit (7 Tage), Erkältung (3 Tage), kurz nach Schmerzen, vor Event, mit Morgenwerten, Überlastung, nach hartem Vortag, bei niedriger Frische', async () => {
  const mk = async (pre, now) => { const a = await fpApp({now:now || FP_THU, unit:fpBase(75)}); if (pre) a.$(pre); a.page(null); a.w.coFitMark(a.$('todayIdx()')); return a; };
  const P = (a, mod) => a.$(`JSON.stringify(coFitPlus((pk => { (${mod || '() => {}'})(pk); return pk; })(coPack())))`);
  const a = await mk(); ok(JSON.parse(P(a)), 'Ausgang: Angebot'); eq(fpR(a).kn, 'plus');
  const no = (a, mod, nm) => eq(P(a, mod), 'null', nm);
  no(a, 'pk => { pk._i.taper = true; }', 'Tapering'); no(a, 'pk => { pk._i.rec = true; }', 'Erholungswoche'); no(a, 'pk => { pk._i.evDay = true; }', 'Eventtag/Aktivierung');
  no(a, "pk => { pk.morgen = {n:1, k:['hr']}; }", 'Ruhepuls auffällig'); no(a, "pk => { pk.morgen = {n:1, k:['hrv']}; }", 'HRV auffällig');
  no(a, "pk => { pk._i.ovl = ['a']; }", 'Überlastungszeichen'); no(a, "pk => { pk._i.yd = {...pk._i.yd, hard:'extra'}; }", 'gestern hart');
  no(a, 'pk => { pk.datentage = 40; pk.form = {...(pk.form || {}), frische:-21}; }', 'Frische unter −20');
  ok(JSON.parse(P(a, 'pk => { pk.datentage = 40; pk.form = {...(pk.form || {}), frische:-20}; }')), 'Frische −20: Angebot (Grenze)');
  ok(JSON.parse(P(a, 'pk => { pk.datentage = 20; pk.form = {...(pk.form || {}), frische:-30}; }')), 'unter 28 Datentagen zählt die Frische nicht');
  no(a, "pk => { pk.naechste = {titel:'Rennen', t:'race', dauerMin:120}; }", 'morgen Rennen');
  a.noErrors();
  for (const [nm, pre, now] of [['krank vor 3 Tagen', "feelDay(0, 'sick')"], ['erkältet vor 2 Tagen', "S.plan[1] = {...S.plan[1], feel:'neck'}"],
    ['Schmerzen vor 3 Tagen, „Heute geht es wieder“ vorgestern', "S.plan[0] = {...S.plan[0], feel:'inj'}; S.coach.inj = {ok:iso(-2)}"],
    ['B-Event übermorgen', "S.p.subs = [...(S.p.subs || []), {id:'b1', name:'Testrennen', date:iso(2), prio:'B', dist:60}]"]]) {
    const b = await mk(pre + '; save()', now); const r = fpR(b); ok(r.kn !== 'plus' && r.fv !== 'plus', nm + ': ' + r.id + ' ' + r.kn); b.noErrors();
  }
});

test('2.1 f, E1: vor Long Ride nur +15 (auch bei langer Grundlage), vor Rennen gar nicht; 2.2 Kappung durch das Zeitbudget', async () => {
  const a = await fpApp({unit:fpBase(100)}); a.$(`S.plan[4] = D('long', 'Long Ride', 150, 56, 75, '85 U/min', 'x', 'y'); S.plan[6].m = 240; save()`); a.w.coFitMark(3);
  let r = fpR(a); eq(r.kn, 'plus'); eq(r.plus, 15, 'vor Long Ride +15 statt +30');
  a.$(`S.plan[4] = {...D('race', 'Rennen', 120, 0, 0, '', 'x', 'y')}; save()`); r = fpR(a); ok(r.kn !== 'plus', 'vor Rennen kein Angebot: ' + r.id);
  const b = await fpApp({unit:fpBase(100)}); b.$('S.plan[6].m = 240; save()'); b.w.coFitMark(3); eq(fpR(b).plus, 30, 'Ausgang +30');
  b.$('S.p.perDay = true; S.p.dayMin = [999, 999, 999, 150, 999, 999, 999]; save()'); r = fpR(b); ok(r.kn === 'plus' && r.plus >= 15 && 100 + r.plus <= 150, 'Zeitbudget 150 Min.: Angebot im Budget ' + r.plus);
  b.$('S.p.dayMin[3] = 110; save()'); ok(fpR(b).kn !== 'plus', 'Zeitbudget unter +15: kein Angebot');
  a.noErrors(); b.noErrors();
});

test('2.1 a, 2.4: Plus nur an unveränderter, offener Grundlage; Ausführen, Rückgängig über den Schnappschuss stellt den Plan genau her; nie automatisch', async () => {
  for (const [nm, u, pre] of [['Long Ride', "D('long', 'Long Ride', 120, 56, 75, '85 U/min', 'x', 'y')"], ['Rekom', "{...REC, m:45}"], ['erledigt', fpBase(75), 'S.done[3] = true'], ['angepasst', fpBase(75), "S.plan[3] = {...S.plan[3], adapted:true, orig:S.plan[3]}"]]) {
    const b = await fpApp({unit:u}); if (pre) b.$(pre + '; save()'); b.w.coFitMark(3); const r = fpR(b); ok(r.kn !== 'plus', nm + ': kein Angebot ' + r.id); b.noErrors();
  }
  const a = await fpApp({unit:fpBase(75)}); a.w.coFitMark(3);
  const s0 = fpState(a); a.$('aeRun()'); eq(fpState(a), s0, 'aeRun ändert bei „Fit“ nichts'); eq(a.$('(S.ae && S.ae.L || []).length'), 0);
  a.w.coTake('plus'); eq(a.$('S.plan[3].m'), 90); ok(a.$("S.log.some(l => /15 Min. länger/.test(l.title))"), 'Logbuch');
  ok(/Zone 2/.test(a.$('S.plan[3].st')) && a.$('S.plan[3].hi') <= 72 && !a.$('S.plan[3].iv'), 'Zuschlag in Zone 2, ohne Intervalle');
  ok(/Rückgängig/.test(a.page(null)), 'Rückgängig angeboten');
  const b = await fpBack(a); b.page(null); const s1 = JSON.parse(fpState(b)), S0 = JSON.parse(s0);
  eq(JSON.stringify(s1.plan), JSON.stringify(S0.plan), 'Rückgängig: Plan genau wie vorher'); ok(!b.$('S.plan.some(x => x && x.fitPlus)'), 'kein Vermerk');
  eq(fpR(b).kn, 'plus', 'zurückgenommenes Angebot zählt nicht für die Woche'); a.noErrors(); b.noErrors();
});

test('2.6: Plus-Angebot auf Englisch, Knopf mit Minuten, ohne Spruch-Druck', async () => {
  const a = await fpApp({unit:fpBase(75)}); a.w.coFitMark(3); await a.en(); const r = fpR(a);
  ok(/You feel fit and motivated/.test(r.txt) && /15 minutes longer, all easy in zone 2/.test(r.txt), r.txt); ok(!/[äöüß]|Min\./.test(r.txt), 'kein Deutsch');
  ok(/Ride 15 min longer/.test(fpCard(a)), 'Knopf auf Englisch'); a.noErrors();
});

/* ---------- Teil 3: Puls-Hinweis ---------- */

test('3.2: Mindestdaten – 4 Vergleichsfahrten oder weniger als 3 Abschnitte je Fahrt: kein Hinweis; 5 Fahrten genügen; nur 42 Tage', async () => {
  const a = await fpApp({unit:FP_SST});
  a.$(fpVo2(12, {n:4})); eq(fpSig(a), 'null', '4 Vergleichsfahrten');
  a.$(fpVo2(12, {n:5})); ok(JSON.parse(fpSig(a)), '5 Vergleichsfahrten mit je 4 Abschnitten');
  a.$(fpVo2(12, {n:8, seg:2})); eq(fpSig(a), 'null', 'nur 2 Abschnitte je Vergleichsfahrt');
  a.$(fpVo2(12, {n:10, off:41})); eq(fpSig(a), 'null', 'Vergleichsfahrten älter als 42 Tage');
  a.$(fpVo2(12, {cur:{s:'150:132,165:138'}})); eq(fpSig(a), 'null', 'aktuelle Fahrt mit nur 2 Abschnitten');
  a.noErrors();
});

test('3.3: Schwelle +5 % und +6 Schläge (beide nötig), nur nach oben', async () => {
  /* niedriger Puls (≈ 110): 5 % ≈ 5,5 Schläge, die Schlag-Grenze entscheidet */
  const a = await fpApp({unit:FP_SST});
  a.$(fpVo2(5.6, {h0:40})); let s = JSON.parse(fpSig(a)); eq(s, null, '+5,6 Schläge (> 5 %): kein Hinweis');
  a.$(fpVo2(6.6, {h0:40})); s = JSON.parse(fpSig(a)); ok(s && s.bpm >= 6 && s.pct >= 5, '+6,6 Schläge: Hinweis ' + JSON.stringify(s));
  /* hoher Puls (≈ 150): 6 Schläge ≈ 4 %, die Prozent-Grenze entscheidet */
  a.$(fpVo2(6.8, {h0:80})); eq(fpSig(a), 'null', '+6,8 Schläge (< 5 %): kein Hinweis');
  a.$(fpVo2(8.2, {h0:80})); s = JSON.parse(fpSig(a)); ok(s && s.pct >= 5, '+8,2 Schläge (> 5 %): Hinweis ' + JSON.stringify(s));
  a.$(fpVo2(-12)); eq(fpSig(a), 'null', 'niedrigerer Puls löst nichts aus');
  a.noErrors();
});

test('3.4: Ausschlüsse – Intervalle (IF ≥ 0,80, harte Einheit), Hitze laut Wetter ohne Fahrt-Temperatur, Reise, Medikamente; ohne Wattmesser kein Fahrt-Hinweis', async () => {
  const hit = async (set, nm, exp) => { const a = await fpApp({unit:FP_SST}); a.$(fpVo2(12) + '; ' + (set || '') + '; save()'); const s = JSON.parse(fpSig(a)); ok(exp ? !!s : !s, nm + ': ' + JSON.stringify(s)); a.noErrors(); };
  await hit('', 'Ausgang', true);
  await hit("S.man = [...(S.man || []), {id:'cur', day:iso(0), n:'Fahrt', sec:3600, np:190}]", 'IF 0,83', false);
  await hit("S.man = [...(S.man || []), {id:'cur', day:iso(0), n:'Fahrt', sec:3600, np:175}]", 'IF 0,76', true);
  await hit("S.lb = {...(S.lb || {}), cur:{t:'vo2'}}", 'harte Einheit zugeordnet', false);
  await hit("S.wxData = {at:Date.now(), t:[iso(0) + 'T14:00'], T:[27]}", 'Hitze laut Wetter, Fahrt ohne Temperatur', false);
  await hit("S.wxData = {at:Date.now(), t:[iso(0) + 'T14:00'], T:[27]}; S.vo2r.cur.t = 18", 'Fahrt mit eigener Temperatur 18 °C', true);
  await hit("S.vo2rOpt = {med:true}", 'Medikamente', false);
  /* ohne Wattmesser: Fahrten ohne Leistung liefern keine F38-Abschnitte, also kein Fahrt-Hinweis; Coach und „Fit“ laufen fehlerfrei */
  const n = await fpApp({d:{noPwr:true, ftpSrc:'nopwr'}, unit:fpBase(75)}); ok(n.$('noPwr()'), 'Modus ohne Wattmesser'); eq(fpSig(n), 'null', 'ohne Abschnitte kein Hinweis');
  n.w.coFitMark(3); const r = fpR(n); eq(r.bef, 'fit'); ok(r.txt.length > 0, 'Coach-Text'); n.noErrors();
});

test('3.7: höchstens ein Fahrt-Hinweis in 3 Tagen, Folgetag noch sichtbar, neuere unauffällige Fahrt beendet ihn, Krank-Meldung beendet ihn', async () => {
  const a = await fpApp({unit:FP_SST}); a.$(fpVo2(12));
  a.$("S.coach.hr = {id:'alt', d:iso(-2)}; save()"); eq(fpSig(a), 'null', 'anderer Hinweis vor 2 Tagen');
  a.$("S.coach.hr = {id:'alt', d:iso(-3)}; save()"); ok(JSON.parse(fpSig(a)), 'vor 3 Tagen: wieder möglich');
  a.$('delete S.coach.hr; save()'); a.page(null); eq(a.$('S.coach.hr.id'), 'cur', 'Anzeige gemerkt'); eq(a.$('S.coach.hr.d'), '2026-11-12');
  a.setNow(at(2026, 11, 13)); a.page(null); eq(JSON.parse(fpSig(a)).id, 'cur', 'Folgetag: noch da'); eq(fpR(a).id, 'R4p');
  a.$("S.vo2r.neu = {d:iso(0), s:'150:120,165:126,180:132,190:136'}; save()"); eq(fpSig(a), 'null', 'neuere unauffällige Fahrt beendet den Hinweis');
  const b = await fpApp({unit:FP_SST}); b.$(fpVo2(12)); b.$("feelDay(todayIdx(), 'sick')"); eq(fpSig(b), 'null', 'krank gemeldet'); eq(fpR(b).id, 'R0k', 'R0 statt R4p');
  a.noErrors(); b.noErrors();
});

test('4.1–4.3: „Heute lockerer“ Stufe 1 je Einheit, Stufe 2, kein Befinden, Rückgängig genau; Tapering mit Knopf, Eventtag nicht', async () => {
  const ease = async (u, mo) => { const a = await fpApp({unit:u}); a.$(fpVo2(12) + (mo ? '; S.mo = {}; for (let k = 8; k <= 30; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58}; save()' : ''));
    const r = fpR(a); eq(r.id, 'R4p'); eq(r.st, mo ? 2 : 1); eq(r.kn, 'calmer'); const x0 = a.$('JSON.stringify(S.plan[3])'); a.w.coTake('calmer'); return {a, x0:JSON.parse(x0), x:JSON.parse(a.$('JSON.stringify(S.plan[3])'))}; };
  let {a, x0, x} = await ease("D('long', 'Long Ride', 180, 56, 75, '85 U/min', 'x', 'y')");
  eq(x.m, 135, 'Long Ride −25 %'); ok(x.hi <= 70 && !x.iv && !x.feel && x.hrEase === 1 && x.adapted, 'Long Ride: Zone 2, ohne Intervalle, kein Befinden');
  ({a, x0, x} = await ease("D('long', 'Long Ride', 70, 56, 75, '85 U/min', 'x', 'y')")); eq(x.m, 60, 'Long Ride: mindestens 60 Min.');
  ({a, x0, x} = await ease(fpBase(80))); eq(x.m, 60, 'Grundlage −25 %'); ok(x.hi <= 70 && !x.feel, 'Grundlage: Obergrenze 70 %');
  ({a, x0, x} = await ease(fpBase(80), true)); ok(x.t === 'rec' && x.m <= 45 && !x.feel && x.hrEase === 2, 'Stufe 2 Grundlage: Rekom höchstens 45 Min. ' + JSON.stringify([x.t, x.m]));
  ({a, x0, x} = await ease(FP_SST)); ok(x.t === 'base' && x.m === 60 && !x.iv, 'hart: locker statt hart');
  eq(fpR(a).kn, null, 'zählt als Plan-Knopf des Tages'); ok(a.$("S.log.some(l => /heute lockerer/.test(l.title))"), 'Logbuch');
  const b = await fpBack(a); eq(b.$('JSON.stringify(S.plan[3])'), JSON.stringify(x0), 'Rückgängig: Einheit genau wie vorher'); b.noErrors();
  const c = await fpApp({unit:"D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y')"}); c.$(fpVo2(12)); eq(fpR(c).kn, 'mvtest', 'Fitness-Check: verschieben');
  const d = await fpApp({unit:'{...REC, m:45}'}); d.$(fpVo2(12)); let r = fpR(d); eq(r.id, 'R4p'); eq(r.kn, null, 'Rekom: nur Text');
  const e = await fpApp({unit:FP_SST}); e.$(fpVo2(12)); r = fpR(e, 'pk => { pk._i.taper = true; }'); eq(r.id, 'R4p'); eq(r.kn, 'calmer', 'Tapering: mit Knopf (E2)');
  r = fpR(e, 'pk => { pk._i.evDay = true; }'); ok(r.id !== 'R4p', 'Eventtag: kein Puls-Knopf ' + r.id);
  [a, c, d, e].forEach(z => z.noErrors());
});

test('3.8: nie automatisch – aeRun ändert bei Puls-Hinweis mit Morgenwerten und bei „Fit“ mit Morgenwerten nichts; Wiederholung mit Zusatzsatz', async () => {
  const mo = '; S.mo = {}; for (let k = 8; k <= 30; k++) S.mo[iso(-k)] = {hr:50, hrv:60, sleep:"ok"}; S.mo[iso(0)] = {hr:58, hrv:40, sleep:"bad"}; save()';
  /* Puls-Signal mit einem Morgenzeichen (Ruhepuls): R4p Stufe 2, nie automatisch */
  const a = await fpApp({unit:FP_SST}); a.$('coDataDays = () => 160'); a.$(fpVo2(12) + "; S.mo = {}; for (let k = 8; k <= 30; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58}; save()");
  eq(fpR(a).id, 'R4p'); const s0 = fpState(a); a.$('aeRun()'); eq(fpState(a), s0, 'Puls-Hinweis: keine automatische Änderung');
  const b = await fpApp({unit:FP_SST}); b.$(mo.slice(2)); const r0 = fpR(b); b.w.coFitMark(3); const s1 = fpState(b); b.$('aeRun()'); eq(fpState(b), s1, '„Fit“ mit Morgenwerten (' + r0.id + '): keine automatische Änderung');
  /* drei auffällige Fahrten in 10 Tagen */
  const c = await fpApp({unit:FP_SST}); c.$(fpVo2(12, {n:20, step:2}) + "; ['p1', 'p2'].forEach((id, q) => { S.vo2r[id] = {d:iso(-3 - 3 * q), s:[150, 165, 180, 190].map(w => w + ':' + (72 + w * .4)).join(',')}; }); save()");
  const s = JSON.parse(fpSig(c)); ok(s && s.rep, 'Wiederholung erkannt: ' + JSON.stringify(s)); ok(/trag „Krank“ ein/.test(fpR(c).txt), 'Zusatzsatz');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('3.8 (Korrektur 1): R4b mit zwei Morgenzeichen bleibt mit Puls-Signal automatisch, Text mit Fahrt-Satz; ohne Automatik R4b mit Knopf; harter Vortag ebenso', async () => {
  const mo = "; S.mo = {}; for (let k = 1; k <= 30; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58, sleep:'bad'}; save()";
  const a = await fpApp({unit:FP_SST}); a.$('coDataDays = () => 160'); a.$(fpVo2(12) + mo);
  let r = fpR(a); eq(r.id, 'R4b', 'R4b vor R4p'); eq(r.kn, 'easy'); ok(r.hs && r.hs.id === 'cur', 'Puls-Signal bleibt am Ergebnis');
  ok(/Dein Puls lag bei der Fahrt heute bei gleicher Leistung etwa \d+ % über deinem Üblichen/.test(r.txt), 'Fahrt-Satz: ' + r.txt); ok(r.w <= 80, 'Wörter ' + r.w);
  a.$('aeRun()'); eq(a.$('S.plan[3].aeSrc'), 1, 'automatisch entlastet wie ohne Puls-Signal'); eq(a.$('S.plan[3].n'), 'Locker statt hart');
  r = fpR(a); eq(r.id, 'R4b'); eq(r.kn, null, 'nach Automatik kein Knopf'); ok(/über deinem Üblichen/.test(r.txt) && r.w <= 80, 'Fahrt-Satz angehängt: ' + r.txt);
  const c = fpCard(a); ok(/Plan angepasst/.test(c) && /Kein Ersatz für ärztlichen Rat/.test(c), 'Hinweis der Automatik und Pflichtsatz: ' + c); ok(!/Heute lockerer/.test(c), 'kein zweiter Knopf');
  /* Automatik aus: R4b als Vorschlag mit Fahrt-Satz, ein Knopf */
  const b = await fpApp({unit:FP_SST}); b.$('coDataDays = () => 160; S.coach.auto = false'); b.$(fpVo2(12) + mo); const s0 = fpState(b); b.$('aeRun()'); eq(fpState(b), s0, 'Automatik aus');
  r = fpR(b); eq(r.id, 'R4b'); eq(fpBtns(b).filter(k => ['easy', 'calmer'].includes(k)).length, 1, 'ein Plan-Knopf');
  /* harter Vortag (gestern ungeplant hart) mit Puls-Signal: automatisch wie R7 ohne Signal, Fahrt-Satz angehängt */
  const d = await fpApp({unit:FP_SST}); d.$('coDataDays = () => 160'); d.$(fpVo2(12, {day:-1}));
  const yd = "pk => { pk._i.yd = {...pk._i.yd, hard:'over'}; }";
  ok(d.$(`(() => { const pk = coPack(); (${yd})(pk); const r0 = coRule({...pk, _i:{...pk._i, hs:null}}); return r0.id === 'R7' && !!aeCand(pk, r0); })()`), 'ohne Signal: R7 automatisch');
  eq(fpR(d, yd).id, 'R4p', 'mit Signal zeigt die Karte vor der Automatik R4p');
  d.$(`(() => { const pk = coPack(); (${yd})(pk); const r0 = coRule({...pk, _i:{...pk._i, hs:null}}), c = aeCand(pk, r0); if (c) aeApply(c); save(); })()`);
  r = fpR(d, yd); eq(r.id, 'R7', 'nach der Automatik: R7'); ok(/über deinem Üblichen/.test(r.txt), 'Fahrt-Satz an R7: ' + r.txt); eq(r.kn, null);
  /* nur Puls-Signal, Grundlage: nie automatisch */
  const e = await fpApp({unit:fpBase(75)}); e.$('coDataDays = () => 160'); e.$(fpVo2(12)); const s1 = fpState(e); e.$('aeRun()'); eq(fpState(e), s1, 'Puls-Signal allein: keine Änderung');
  [a, b, d, e].forEach(z => z.noErrors());
});

test('Korrektur 2, 5: Länge höchstens 80 Wörter auch mit „Fit“, Stufe 2 und Wiederholung; Ursachen in der Erklärung; bei „Fit“ ist „Heute lockerer“ Nebenknopf', async () => {
  const mo = '; S.mo = {}; for (let k = 8; k <= 30; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58}; save()';
  const rep = "; ['p1', 'p2'].forEach((id, q) => { S.vo2r[id] = {d:iso(-3 - 3 * q), s:[150, 165, 180, 190].map(w => w + ':' + (72 + w * .4)).join(',')}; }); save()";
  const a = await fpApp({unit:FP_SST}); a.$(fpVo2(12, {n:20, step:2}) + mo + rep); a.w.coFitMark(3);
  for (const lg of ['de', 'en']) { if (lg === 'en') await a.en();
    for (const ton of ['kumpel', 'antreiber', 'sachlich']) { a.$(`S.coach.ton = '${ton}'; S.coach.hist = []`); const r = fpR(a, 'pk => { pk.datentage = 160; }'); eq(r.id, 'R4p'); ok(r.w <= 80, `${lg}/${ton}: ${r.w} Wörter: ${r.txt}`);
      ok(!/Zwei Zeichen|Two signs|trag „Krank“|log “Ill”/.test(r.txt), 'bei „Fit“ ohne Zusatzsätze: ' + r.txt); ok(!/Hitze|Heat, poor sleep/.test(r.txt), 'Ursachen nicht im Text'); } }
  a.$("S.lang = 'de'"); const r = fpR(a); ok(/oder wähle „Heute lockerer“/.test(r.txt), 'Text nennt beide Wege: ' + r.txt);
  a.page(null); const B = a.$("[...document.querySelectorAll('#fx-cocard button[onclick^=\"coTake\"]')].map(b => [b.getAttribute('onclick'), b.className.split(' ')[0]])");
  eq(JSON.stringify(B), JSON.stringify([["coTake('hrok')", 'btn'], ["coTake('calmer')", 'ghost']]), 'Verstanden Hauptknopf, Heute lockerer Nebenknopf');
  ok(/Hitze, wenig Schlaf/.test(a.$("document.getElementById('fx-cohr').textContent")), 'Ursachen in „Wie rechnet die App das?“');
  /* F51 (D6): Die Erklärung steht unter „Mehr“, die Karte hat nur einen Aufklapper */
  ok(a.$("!!document.querySelector('#fx-comehr #fx-cohr') && document.querySelectorAll('#fx-cocard details').length === 1 && !!document.querySelector('#fx-comehr summary .wchev svg')"), 'Erklärung unter „Mehr“, ein Aufklapper mit Pfeil');
  ok(/Wie rechnet die App das\?/.test(a.$("document.getElementById('fx-cohr').textContent")) && !/Heute lieber ruhiger/.test(a.$("document.querySelector('#fx-comehr > div').textContent")), '„Heute lieber ruhiger“ steht nur im Kernsatz: ' + a.$("document.querySelector('#fx-comehr > div').textContent"));
  a.noErrors();
});

test('Korrektur 9: Hinweis „Fit“ führt immer zum Feld – Ruhetag, erledigte Einheit, offene Warum-Frage', async () => {
  for (const [nm, pre] of [['Ruhetag', 'S.plan[3] = {...REST}'], ['erledigt', 'S.done[3] = true'], ['Warum-Frage offen', '']]) {
    const a = await fpApp({unit:FP_SST}); if (pre) a.$(pre + '; save()'); a.page(null); if (!pre) { a.$("heroTab = 'feel'; feelAskWhy(3, 'tired')"); ok(a.$('!!feelAsk'), 'Frage offen'); }
    a.w.coFitDyk(); await a.tick(120); eq(a.$("document.querySelectorAll('#feel-fit').length"), 1, nm + ': Feld genau einmal da');
    a.$("document.getElementById('feel-fit').click()"); eq(a.$('coFitHeute()'), true, nm + ': eingetragen');
    if (nm === 'Ruhetag') { const r = fpR(a); eq(r.id, 'R5f'); eq(r.fv, 'rest'); ok(/trotzdem Ruhetag/.test(r.txt), r.txt); }
    a.noErrors();
  }
});

test('Korrektur 10: Wiederholung mit 10 Vergleichsfahrten erreichbar, frühere Ausreißer erhöhen die Streuung nicht; üblicher Puls bleibt ohne Hinweis', async () => {
  const rep = "; ['p1', 'p2'].forEach((id, q) => { S.vo2r[id] = {d:iso(-3 - 3 * q), s:[150, 165, 180, 190].map(w => w + ':' + (72 + w * .4)).join(',')}; }); save()";
  const a = await fpApp({unit:FP_SST}); a.$(fpVo2(12, {n:10}) + rep); const s = JSON.parse(fpSig(a)); ok(s && s.rep, 'Wiederholung mit 10 Fahrten: ' + JSON.stringify(s));
  a.$(fpVo2(3, {n:10}) + rep); eq(fpSig(a), 'null', '+3 Schläge trotz früherer Ausreißer: kein Hinweis');
  a.$(fpVo2(5.6, {n:10, h0:40}) + rep.replace('72 +', '52 +')); eq(fpSig(a), 'null', 'Schwelle unverändert (+5,6 Schläge)');
  a.noErrors();
});

test('3.10, 4.4: Puls-Hinweis auf Englisch (Text, Knopf, Pflichtsatz, Erklärung)', async () => {
  const a = await fpApp({unit:FP_SST}); a.$(fpVo2(12)); await a.en(); const r = fpR(a);
  ok(/your heart rate was about \d+% above your usual at the same power/.test(r.txt) && /Better take it easier today/.test(r.txt), r.txt);
  const c = fpCard(a); ok(/Easier today/.test(c) && /Not a substitute for medical advice/.test(c), 'Knopf und Pflichtsatz: ' + c);
  ok(/A higher heart rate at the same power can be caused by heat/.test(a.$("document.getElementById('fx-cohr') ? document.getElementById('fx-cohr').textContent : ''")), 'Ursachen auf Englisch');
  ok(/The app compares steady sections of your ride/.test(a.$("document.getElementById('fx-cohr').textContent")), 'Erklärung');
  a.w.coTake('calmer'); ok(/Easier today: .+ instead of .+\. No need to make it up\./.test(fpR(a).txt), fpR(a).txt); a.noErrors();
});

/* ---------- Textlänge (Wortzahl 60–80 außerhalb des ruhigen Modus, wie coach.test.js „Wortzahl 60–80“) ---------- */

test('Wortzahl 60–80 für alle F50-Varianten (R4p Stufe 1/2, mit „Fit“, Wiederholung, Bestätigung, R5f), alle Töne, Deutsch und Englisch', async () => {
  const mo = '; S.mo = {}; for (let k = 8; k <= 30; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58}; save()';
  const rep = "; ['p1', 'p2'].forEach((id, q) => { S.vo2r[id] = {d:iso(-3 - 3 * q), s:[150, 165, 180, 190].map(w => w + ':' + (72 + w * .4)).join(',')}; }); save()";
  const SC = {
    'R4p hart':[FP_SST, fpVo2(12)], 'R4p Stufe 2':[FP_SST, fpVo2(12) + mo], 'R4p + Fit':[FP_SST, fpVo2(12), 'fit'], 'R4p Grundlage + Fit':[fpBase(75), fpVo2(12), 'fit'],
    'R4p Wiederholung':[FP_SST, fpVo2(12, {n:20, step:2}) + rep], 'R4p Stufe 2 + Wiederholung':[FP_SST, fpVo2(12, {n:20, step:2}) + mo + rep], 'R4p Fitness-Check':["D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y')", fpVo2(12)],
    'R4p Bestätigung':[FP_SST, fpVo2(12), 'calmer'], 'R5f plus':[fpBase(75), '', 'fit'], 'R5f hart':[FP_SST, '', 'fit'], 'R5f Erholungswoche':[fpBase(75), 'S.p.recW = [S.wk]; save()', 'fit']};
  const bad = [];
  for (const [nm, [u, set, act]] of Object.entries(SC)) {
    const a = await fpApp({unit:u}); a.$("S.coach.hist = []; S.p.start = S.p.start"); if (set) a.$(set); if (act === 'fit') a.w.coFitMark(3); if (act === 'calmer') a.w.coTake('calmer');
    for (const lg of ['de', 'en']) { if (lg === 'en') await a.en();
      for (const ton of ['kumpel', 'antreiber', 'sachlich']) { a.$(`S.coach.ton = '${ton}'`); const r = fpR(a, 'pk => { pk.datentage = 160; }');
        if (r.calm) continue; if (r.w < 60 || r.w > 80) bad.push({k:`${nm} ${lg}/${ton} (${r.id}): ${r.w}`, t:r.txt}); } }
    a.noErrors();
  }
  ok(!bad.length, bad.length + ' Fälle außerhalb 60–80 Wörter: ' + bad.map(x => x.k).join('; ') + (bad.length ? '\nz. B.: ' + bad[bad.length - 1].t : ''));
});

test('Korrektur 2.3/2.4: Puls-Signal an R4b und R7 in DE/EN und allen Tönen höchstens 80 Wörter mit Fahrt-Satz; bei „Plan angepasst“ keine zweite Erklärung', async () => {
  const mo = "; S.mo = {}; for (let k = 1; k <= 30; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58, sleep:'bad'}; save()";
  const yd = "pk => { pk._i.yd = {...pk._i.yd, hard:'over'}; }";
  const lenChk = async (z, id, mod) => { for (const lg of ['de', 'en']) { if (lg === 'en') await z.en();
    for (const ton of ['kumpel', 'antreiber', 'sachlich']) { z.$(`S.coach.ton = '${ton}'; S.coach.hist = []`); const r = fpR(z, mod); eq(r.id, id, `${lg}/${ton}`);
      ok(r.w <= 80, `${id} ${lg}/${ton}: ${r.w} Wörter: ${r.txt}`); ok(/über deinem Üblichen|above your usual/.test(r.txt), `${id} ${lg}/${ton}: Fahrt-Satz bleibt: ${r.txt}`); } }
    z.$("S.lang = 'de'"); };
  const d = await fpApp({unit:FP_SST}); d.$('coDataDays = () => 160'); d.$(fpVo2(12, {day:-1}));
  d.$(`(() => { const pk = coPack(); (${yd})(pk); const r0 = coRule({...pk, _i:{...pk._i, hs:null}}), c = aeCand(pk, r0); if (c) aeApply(c); save(); })()`);
  await lenChk(d, 'R7', yd); d.noErrors();
  const a = await fpApp({unit:FP_SST}); a.$('coDataDays = () => 160'); a.$(fpVo2(12) + mo); await lenChk(a, 'R4b', null);
  a.$('aeRun()'); a.page(null);
  ok(/Plan angepasst/.test(fpCard(a)) && /Warum\?/.test(fpCard(a)), 'Kasten mit Warum?'); ok(!a.$("!!document.getElementById('fx-cohr')"), 'keine zweite Erklärung'); ok(/Kein Ersatz für ärztlichen Rat/.test(fpCard(a)), 'Pflichtsatz bleibt');
  const b = await fpApp({unit:FP_SST}); b.$('coDataDays = () => 160; S.coach.auto = false'); b.$(fpVo2(12) + mo); b.page(null);
  ok(b.$("!!document.getElementById('fx-cohr')"), 'ohne Kasten: Erklärung da'); ok(/Kein Ersatz für ärztlichen Rat/.test(fpCard(b)), 'Pflichtsatz');
  [a, b].forEach(z => z.noErrors());
});

test('Korrektur 2.1/2.5: Feld „Fit“ in der Coach-Karte nur am Tag des Hinweises, nie doppelt, weg nach Eintragen; Zeile am Ruhetag', async () => {
  /* Feld der Karte wie nach coFitDyk, wenn das Befinden die Stufe nicht zeigt (Befinden zu) */
  const a = await fpApp({unit:FP_SST}); a.page(null); a.$("coFitAnk = iso(0); heroTab = null; render()"); await a.tick(20);
  ok(a.$("!!document.getElementById('fx-cofit')"), 'Feld in der Karte');
  eq(a.$("document.querySelectorAll('#feel-fit').length"), 1, 'Feld genau einmal');
  ok(/Trag es ein, wenn du dich heute fit fühlst\./.test(a.$("document.getElementById('fx-cofit').textContent")), 'Zeile bei erledigter Einheit');
  ok(/Heute ist Ruhetag\. Trag es ein, wenn du dich fit fühlst\./.test(a.$("(() => { const x = S.plan[3]; S.plan[3] = {...REST}; const h = coFitAnkBox(); S.plan[3] = x; return h; })()")), 'Zeile am Ruhetag');
  a.$("coFitAnk = iso(-1); render()"); ok(!a.$("!!document.getElementById('fx-cofit')"), 'am Folgetag weg'); eq(a.$('coFitAnk'), '', 'zurückgesetzt');
  a.$("coFitAnk = iso(0); heroTab = null; render()"); a.$("document.getElementById('feel-fit').click()"); eq(a.$('coFitHeute()'), true); eq(a.$('coFitAnk'), '', 'nach Eintragen zurückgesetzt');
  a.$("coFitAnk = iso(0); heroTab = null; render()"); a.w.coFitUndo(); eq(a.$('coFitAnk'), '', 'nach Zurücknehmen zurückgesetzt');
  /* Befinden zeigt die Stufe selbst: Feld der Karte entfällt */
  const b = await fpApp({unit:FP_SST}); b.page(null); b.$("coFitAnk = iso(0); heroTab = 'feel'; feelAsk = null; render()"); await b.tick(20);
  eq(b.$("document.querySelectorAll('#feel-fit').length"), 1, 'Feld genau einmal'); ok(!b.$("!!document.getElementById('fx-cofit')"), 'Karte ohne zweites Feld');
  [a, b].forEach(z => z.noErrors());
});
