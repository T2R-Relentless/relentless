/* F54 Teil 2 (Version 242): Coach-Planänderungen (Fachregeln claude/f54-fachregeln.md PU0–PU6, LF3). Mit nachgebauter KI:
   Woche umbauen (gültig, ungültig, alles oder nichts, nächste Woche), Tausch über die Wochengrenze (PU2), Erholungswoche
   verschieben (PU5), Event verschieben über die Event-Prüfstrecke mit Warnungen und Bestätigung (PU3), Ziel ändern nur als
   Verweis (PU4), Verbote als harte Prüfung der App (PU6), unter 18 nur Entlastung, Rückgängig exakt bis Tagesende (PU0);
   Server: akt2 nur in w4/w5, alte Pakete, Schema, Prompt und Antworten exakt wie bisher. */
R.file = 'coach-planaenderung';
const pzLib = n => import(`../netlify/functions/lib/${n}.mjs`);
const pzMon = at(2026, 11, 9);
const pzDat = {goal:'event', eventName:'Testrennen Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:231, weight:71, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
/* Woche 1: Mo frei, Di VO2max 70, Mi Grundlage 60, Do Sweet Spot 75, Fr frei, Sa Grundlage 90, So Long Ride 180.
   Woche 2 (erzeugt): Mo frei, Di Over-Under 48, Mi Grundlage 120, Do Grundlage 105, Fr frei, Sa frei, So Long Ride 120. Erholungswoche 4. */
const PA_WOCHE = `S.plan = [{...REST}, {...D('vo2', 'VO2max 5×4', 70, 106, 118, '95–105 U/min', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}, D('base', 'Grundlage Z2', 60, 56, 72, '90 U/min', 'x', 'y'),
  {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}, {...REST}, D('base', 'Grundlage Z2', 90, 56, 72, '90 U/min', 'x', 'y'), D('long', 'Long Ride', 180, 56, 75, '85–95 U/min', 'x', 'y')]`;
async function pzApp(extra, now){
  const a = await boot({now:now || pzMon}); makePlan(a, pzDat);
  a.$(`S.coach = {on:true, name:'Alex', ton:'kumpel', kiOn:true, wuKi:true, team:'Rot-Weiss-2027'}; ${PA_WOCHE}; ${extra || ''}; S.hlthOk = true; S.bkAt = Date.now(); S.bkSnooze = Date.now(); save()`);
  a.$('coDataDays = () => 160');
  return a;
}
/* Antwort der KI mit den Feldern von akt2 */
const pzA = (aktion, x) => ({aktion, tag:'keiner', nach:'keiner', minuten:0, thema:'plan', grund:'Kurz und klar.', funktion:'keine', optionen:[], schritte:[], event:'keins', datum:'', richtung:'keine', ...(x || {})});
const pzS = (aktion, tag, nach, minuten) => ({aktion, tag:tag || 'keiner', nach:nach || 'keiner', minuten:minuten || 0});
const pzP = (a, ant) => JSON.parse(a.$(`JSON.stringify(coWuPruef(${JSON.stringify(ant)}))`));
const pzSt = a => stable(JSON.parse(a.$('JSON.stringify({plan:S.plan, p:S.p, ov:S.ov || null, blocked:S.blocked || null, done:S.done || null})')));
const pzWk = (a, w) => JSON.parse(a.$(`JSON.stringify(genWeek(S.p, ${w}).map(x => [x.t, x.m, x.n]))`));
/* Vorschlag zeigen und übernehmen wie auf der Karte */
async function pzTake(a, ant, conf){ a.$(`coWuSt = {st:'vorschlag', res:coWuPruef(${JSON.stringify(ant)}), frage:'x', txt:'', open:true, fd:iso(0), faden:[]}`); if (conf) a.$('coPuConf = true'); a.w.coWuTake(0); await a.tick(60); }
/* Schnappschuss der Coach-Kachel zurückspielen (wie bkRestore, ohne Neuladen) */
async function pzBack(a, now){ const k = a.$('S.coach.pu && S.coach.pu.k'); ok(k, 'Schlüssel des Schnappschusses'); const v = await a.$(`bkGet(${JSON.stringify(k)})`); ok(v && v.state, 'Schnappschuss im Gerät'); a.w.bkWriteRaw(v); return boot({now:now || pzMon, store:a.store()}); }
function pzFake(a, ant){
  const log = [];
  a.w.fetch = async (u, o) => { log.push({u:String(u), b:o && o.body ? JSON.parse(o.body) : null}); return new Response(JSON.stringify(typeof ant === 'function' ? ant() : ant), {status:200}); };
  return log;
}

test('Woche umbauen gültig: Schritte nacheinander simuliert, ein Vorschlag mit Vorher/Nachher, Wochenminuten und harten Einheiten; Übernehmen ändert alles, Rückgängig exakt bis Tagesende', async () => {
  const a = await pzApp(), s0 = pzSt(a);
  const ant = pzA('woche_umbau', {schritte:[pzS('kuerzen', 'diese:Mi', '', 45), pzS('verschieben', 'diese:Do', 'diese:Fr')]});
  const r = pzP(a, ant); ok(r.ok, r.grund); eq([r.aktion, r.titel, r.ex.k, r.ex.s.length], ['woche_umbau', 'Diese Woche umbauen', 'pu', 2]);
  eq(r.zeilen.map(z => z.i), [2, 3, 4], 'Vorher/Nachher je geändertem Tag'); eq(r.sum, [{lbl:'Diese Woche', min:[475, 460], hart:[2, 2]}], 'Wochenminuten und harte Einheiten vorher/nachher');
  eq(pzSt(a), s0, 'Prüfung ändert nichts');
  a.page(null); a.$(`coWuSt = {st:'vorschlag', res:coWuPruef(${JSON.stringify(ant)}), frage:'x', txt:'', open:true, fd:iso(0), faden:[]}; render()`);
  const t = a.text(); ok(/Vorschlag: Diese Woche umbauen/.test(t) && /Mittwoch: Grundlage Z2 \(1 Std\.\) → Grundlage Z2 \(45 Min\.\)/.test(t) && /Diese Woche: 7:55 Std\. → 7:40 Std\. · harte Einheiten 2 → 2/.test(t), 'Anzeige: ' + t.slice(t.indexOf('Vorschlag'), t.indexOf('Vorschlag') + 400));
  a.w.coWuTake(0); await a.tick(80);
  eq(a.$('JSON.stringify(S.plan.map(x => [x.t, x.m]))'), JSON.stringify([['rest', 0], ['vo2', 70], ['base', 45], ['rest', 0], ['sst', 75], ['base', 90], ['long', 180]]), 'alles übernommen');
  eq(a.$('coWuSt.st'), 'done'); ok(a.$("!!document.getElementById('fx-copuu')"), 'Kachel „Rückgängig“ auf der Karte'); ok(/Woche umgebaut/.test(a.text()) && /Rückgängig geht bis heute Abend/.test(a.text()));
  eq(a.$('bkUndoBar()'), '', 'keine zweite Leiste'); eq(a.$("coWuTag().acc.slice(-1)[0].a"), 'woche_umbau', 'zählt als ein Umbau');
  a.$('render()'); ok(a.$('!!coPuOk()'), 'Prüfsumme bleibt nach dem Neuzeichnen');
  /* später am Tag noch da (länger als 10 Minuten), nächster Tag weg */
  a.setNow(at(2026, 11, 9, 20, 0)); a.$('render()'); ok(a.$('!!coPuOk()'), 'abends noch da'); eq(a.$('bkUndoBar()'), '', '10-Minuten-Leiste ist weg, die Kachel bleibt');
  const b = await pzBack(a); eq(pzSt(b), s0, 'Rückgängig stellt exakt wieder her'); eq(b.$('JSON.stringify(S.coach.pu || null)'), 'null', 'danach keine Kachel'); b.noErrors();
  a.setNow(at(2026, 11, 10, 7, 0)); eq(a.$('coPuOk()'), null, 'am nächsten Tag weg');
  a.noErrors();
});

test('Woche umbauen ungültig und alles oder nichts: verbotene Schritte, mehr als 4, zwei Wochen, Fitness-Check streichen; ein fehlerhafter Schritt verwirft alles', async () => {
  const a = await pzApp(), s0 = pzSt(a), P = s => pzP(a, pzA('woche_umbau', {schritte:s}));
  let r = P([pzS('kuerzen', 'diese:Mi', '', 45), pzS('verlaengern', 'diese:Sa', '', 150)]); ok(!r.ok && /Mehr oder härter plant er nicht/.test(r.grund), 'verlaengern ist kein Schritt: ' + r.grund);
  r = P([pzS('kuerzen', 'diese:Mi', '', 45), pzS('locker', 'naechste:Di')]); ok(!r.ok && /eine Woche/.test(r.grund), 'zwei Wochen');
  r = P([1, 2, 3, 4, 5].map(() => pzS('locker', 'diese:Di'))); ok(!r.ok && /Mehr als vier/.test(r.grund) && r.fn === 'woplan', 'mehr als 4 mit Verweis');
  r = P([]); ok(!r.ok && /Welche Tage/.test(r.grund), 'leer');
  r = P([pzS('kuerzen', 'diese:Mi', '', 45), pzS('kuerzen', 'diese:Di', '', 15)]); ok(!r.ok && /ganz oder gar nicht/.test(r.grund) && /20 Minuten/.test(r.grund), 'Schritt 2 scheitert, nichts: ' + r.grund);
  r = P([pzS('verschieben', 'diese:Do', 'diese:Mi')]); ok(!r.ok && /zwei harte Tage/.test(r.grund), 'W3 im Schritt');
  a.$("S.plan[3] = {...D('test', 'Fitness-Check', 60, 50, 105, '', 'x', 'y')}; save()"); const s1 = pzSt(a);
  r = P([pzS('tag_frei', 'diese:Do')]); ok(!r.ok && /Fitness-Check streicht der Coach nicht/.test(r.grund), 'PU6 Check');
  r = P([pzS('kuerzen', 'diese:Do', '', 30)]); ok(!r.ok && /Fitness-Check kürze ich nicht/.test(r.grund), 'Check kürzen');
  eq(pzSt(a), s1, 'nichts geändert'); a.$(`${PA_WOCHE}; save()`); eq(pzSt(a), s0);
  /* alles oder nichts beim Übernehmen: Plan seit dem Vorschlag geändert → nicht mehr aktuell, nichts übernommen */
  const ant = pzA('woche_umbau', {schritte:[pzS('kuerzen', 'diese:Mi', '', 45), pzS('verschieben', 'diese:Do', 'diese:Fr')]});
  a.$(`coWuSt = {st:'vorschlag', res:coWuPruef(${JSON.stringify(ant)}), frage:'x', txt:'', open:true, fd:iso(0), faden:[]}; S.plan[5] = {...S.plan[5], m:75}; save()`); const s2 = pzSt(a);
  a.w.coWuTake(0); await a.tick(40); eq(a.$('coWuSt.st'), 'alt'); eq(pzSt(a), s2, 'nichts übernommen');
  /* Ausführung bricht mitten im Ablauf ab → der Zustand davor bleibt vollständig */
  a.$(`${PA_WOCHE}; save()`); const s3 = pzSt(a);
  eq(a.$(`(() => { const r = coWuPruef(${JSON.stringify(ant)}); r.ex.sg[1] = 'falsch'; return coPuWocheEx(r); })()`), false, 'Schritt 2 passt nicht'); eq(pzSt(a), s3, 'Schritt 1 zurückgenommen');
  a.noErrors();
});

test('Woche umbauen nächste Woche: kürzen und locker als Änderung der Woche (op set), Wochenwerte, Rückgängig exakt', async () => {
  const a = await pzApp(), s0 = pzSt(a), w = a.$('S.wk + 1');
  const ant = pzA('woche_umbau', {schritte:[pzS('kuerzen', 'naechste:Mi', '', 90), pzS('locker', 'naechste:Di')]});
  const r = pzP(a, ant); ok(r.ok, r.grund); eq(r.titel, 'Nächste Woche umbauen'); eq(r.sum[0].lbl, 'Nächste Woche'); eq(r.sum[0].hart, [1, 0], 'harte Einheit weg'); ok(r.sum[0].min[1] < r.sum[0].min[0]);
  await pzTake(a, ant);
  const nw = pzWk(a, w); eq([nw[1][0], nw[2][1]], ['base', 90], 'nächste Woche geändert: ' + JSON.stringify(nw)); ok(a.$(`S.ov[${w}].ops.every(o => o.op === 'set')`), 'als Änderungen der Woche');
  eq(pzSt(a).includes('"plan":' + JSON.stringify(JSON.parse(s0).plan)), true, 'laufende Woche unverändert');
  const b = await pzBack(a); eq(pzSt(b), s0, 'Rückgängig exakt'); b.noErrors();
  /* ändert sich die Einheit danach, verfällt die Änderung mit Hinweis statt die falsche Einheit zu überschreiben */
  ok(/passt nach der Änderung nicht mehr/.test(a.$(`(() => { const P = woApply([{...REST}, D('base', 'Andere', 50, 56, 70, '', '', ''), ...genWeekCore(tbApply(S.p, ${w}), ${w}).slice(2)], ${w}); return woNote(P, ${w}); })()`)), 'Hinweis bei geänderter Einheit');
  a.noErrors();
});

test('Tausch über die Wochengrenze (PU2): erlaubt mit beiden Wochen im Rahmen; mehr harte Einheiten, ±10 %, harte Einheit in Erholungswoche und W3 über die Grenze abgewiesen; Rückgängig exakt', async () => {
  const a = await pzApp(), s0 = pzSt(a), w = a.$('S.wk + 1');
  let r = pzP(a, pzA('tauschen', {tag:'diese:Sa', nach:'naechste:Do'})); ok(r.ok, r.grund); eq(r.ex.k, 'xw'); eq(r.titel, 'Samstag und Donnerstag nächste Woche tauschen');
  eq(r.sum.map(q => [q.lbl, q.min, q.hart]), [['Diese Woche', [475, 490], [2, 2]], ['Nächste Woche', [393, 378], [1, 1]]], 'beide Wochen vorher/nachher');
  /* PU6: zusätzliche harte Einheit in dieser Woche */
  r = pzP(a, pzA('tauschen', {tag:'naechste:Di', nach:'diese:Mi'})); ok(!r.ok && /^Für diese Woche geht das nicht\. Damit hätte die Woche mehr harte Einheiten als geplant/.test(r.grund), 'mehr harte Einheiten: ' + r.grund);
  /* ±10 %: Long Ride ganz in die nächste Woche */
  r = pzP(a, pzA('verschieben', {tag:'diese:So', nach:'naechste:Sa'})); ok(!r.ok && /Trainingszeit/.test(r.grund), '±10 %: ' + r.grund);
  /* W3 über die Grenze: die simulierte nächste Woche gilt als Nachbarwoche (coPuSim) */
  ok(/Sonntag und Montag der nächsten Woche wären dann zwei harte Tage/.test(a.$(`(() => { const W = coWuWochen()[0], B = S.plan.map(x => ({...x})), P = B.map(x => ({...x})); B[6] = D('base', 'Grundlage Z2', 60, 56, 72, '', '', ''); P[6] = D('long', 'Long Ride', 60, 56, 75, '', '', '');
    coPuSim = {[S.wk + 1]:genWeek(S.p, S.wk + 1).map((x, i) => i === 0 ? D('sst', 'Sweet Spot', 60, 88, 93, '', '', '') : x)}; try { return coWuGrenz(W, P, B); } finally { coPuSim = null; } })()`)), 'W3 über die Grenze mit simulierter Nachbarwoche');
  /* harte Einheit in eine Erholungswoche */
  a.$(`S.p.recW = [${w}]; save()`); r = pzP(a, pzA('tauschen', {tag:'diese:Do', nach:'naechste:Do'})); ok(!r.ok && /Erholungs- oder Taperwoche/.test(r.grund), 'Erholungswoche: ' + r.grund);
  /* Übernehmen und Rückgängig */
  const c = await pzApp(), sc = pzSt(c), nw0 = JSON.stringify(pzWk(c, w)); await pzTake(c, pzA('tauschen', {tag:'diese:Sa', nach:'naechste:Do'}));
  eq([c.$('S.plan[5].m'), pzWk(c, w)[3][1]], [105, 90], 'beide Wochen getauscht'); ok(c.$('!!coPuOk()'), 'Kachel'); eq(c.$("S.log[0].title"), 'Samstag und Woche 2 getauscht');
  const b = await pzBack(c); eq(pzSt(b), sc, 'Rückgängig exakt'); eq(JSON.stringify(pzWk(b, w)), nw0, 'nächste Woche exakt'); b.noErrors(); c.noErrors();
  a.noErrors();
});

test('Erholungswoche verschieben (PU5): vorziehen jederzeit, nach hinten höchstens 1 Woche und höchstens 4 (Masters 3) Belastungswochen; Rückgängig exakt', async () => {
  const a = await pzApp('delete S.p.gap2'), s0 = pzSt(a);
  eq(a.$('coPuRecNext(S.p)'), 4, 'nächste Erholungswoche');
  let r = pzP(a, pzA('erholung_schieben', {richtung:'vor'})); ok(r.ok, r.grund); eq(r.ex.L, [{von:4, nach:2}]); eq(r.sum.length, 2); ok(r.sum[0].min[1] < r.sum[0].min[0] && r.sum[1].min[1] > r.sum[1].min[0], 'Woche 2 leichter, Woche 4 normal');
  r = pzP(a, pzA('erholung_schieben', {richtung:'zurueck'})); ok(r.ok, r.grund); eq(r.ex.L, [{von:4, nach:5}]);
  r = pzP(a, pzA('erholung_schieben')); ok(!r.ok && /früher oder später/.test(r.grund), 'ohne Richtung');
  /* Masters: 4 Belastungswochen am Stück sind zu viel */
  a.$('S.p.gap2 = true; save()'); r = pzP(a, pzA('erholung_schieben', {richtung:'zurueck'})); ok(!r.ok && /4 Belastungswochen am Stück/.test(r.grund) && /Mehr als 3/.test(r.grund), 'Masters: ' + r.grund);
  a.$('delete S.p.gap2; save()');
  await pzTake(a, pzA('erholung_schieben', {richtung:'zurueck'}));
  eq(a.$('JSON.stringify([recWk(S.p, 4), recWk(S.p, 5), rampOf(S.p, 4), rampOf(S.p, 5), recWk(S.p, 8)])'), JSON.stringify([false, true, 1, .65, true]), 'Woche 5 Erholung, Woche 4 voll, Rhythmus danach wie bisher');
  ok(a.$('!!coPuOk()'), 'Kachel');
  r = pzP(a, pzA('erholung_schieben', {richtung:'zurueck'})); ok(!r.ok && /schon eine Woche später/.test(r.grund), 'nicht zwei Wochen nach hinten');
  r = pzP(a, pzA('erholung_schieben', {richtung:'vor'})); ok(r.ok, r.grund); eq(r.ex.L, [{von:4, nach:2}], 'vorziehen ersetzt die Verschiebung');
  const b = await pzBack(a); eq(pzSt(b), s0, 'Rückgängig exakt'); eq(b.$('recWk(S.p, 4)'), true); b.noErrors();
  /* alte Pläne ohne recMv rechnen unverändert */
  eq(a.$('JSON.stringify([1,2,3,4,5,6,7,8].map(w => recWk({...S.p, recMv:undefined}, w)))'), JSON.stringify([false, false, false, true, false, false, false, true]));
  a.noErrors();
});

test('Event verschieben (PU3): Vorschlag und Warnungen der Event-Prüfstrecke, Bestätigung bei weniger als 14 Tagen, Rückgängig bis Tagesende (andere Event-Wege weiter 10 Minuten)', async () => {
  const a = await pzApp(), s0 = pzSt(a);
  let r = pzP(a, pzA('termin_verschieben', {event:'haupt', datum:'+7'})); ok(r.ok, r.grund); eq([r.ex.k, r.ex.date, r.evN], ['ev', '2027-05-02', 'Testrennen Nord']);
  ok(r.zeilen[0] === 'Datum: 25.04.2027 → 02.05.2027' && r.zeilen.length >= 2, JSON.stringify(r.zeilen)); ok(r.hin.some(h => /verlängert/.test(h)), 'Warnung aus evWarns: ' + JSON.stringify(r.hin)); ok(!r.conf);
  eq(pzP(a, pzA('termin_verschieben', {event:'haupt', datum:'05-02'})).ex.date, '2027-05-02', 'MM-TT: nächstes Vorkommen');
  r = pzP(a, pzA('termin_verschieben', {event:'z3', datum:'+7'})); ok(!r.ok && r.fn === 'evedit', 'unbekanntes Event');
  r = pzP(a, pzA('termin_verschieben', {event:'haupt', datum:'02-30'})); ok(!r.ok && /neue Datum/.test(r.grund), 'ungültiges Datum');
  r = pzP(a, pzA('termin_verschieben', {event:'haupt', datum:'-200'})); ok(!r.ok && /Vergangenheit/.test(r.grund), 'Vergangenheit: ' + r.grund);
  /* nach vorn auf weniger als 14 Tage: Warnung „kein voller Aufbau“ und ausdrückliche Bestätigung */
  r = pzP(a, pzA('termin_verschieben', {event:'haupt', datum:'11-20'})); ok(r.ok && r.conf, 'Bestätigung nötig'); ok(r.hin.some(h => /Ein voller Aufbau mit Tapering passt nicht mehr/.test(h)), 'Warnung short');
  a.page(null); a.$(`coWuSt = {st:'vorschlag', res:coWuPruef(${JSON.stringify(pzA('termin_verschieben', {event:'haupt', datum:'11-20'}))}), frage:'x', txt:'', open:true, fd:iso(0), faden:[]}; render()`);
  ok(a.$("!!document.getElementById('coPuConf')"), 'Kästchen'); a.w.coWuTake(0); await a.tick(30); eq(a.$('S.p.eventDate'), '2027-04-25', 'ohne Bestätigung nichts');
  /* Übernehmen +7 */
  a.$(`coWuSt = {st:'leer', txt:'', open:false}`); await pzTake(a, pzA('termin_verschieben', {event:'haupt', datum:'+7'}));
  eq(a.$('S.p.eventDate'), '2027-05-02'); eq(a.$('S.d.eventDate'), '2027-05-02', 'gespiegelt'); ok(a.$('evUndo && evUndo.tag === iso(0)'), 'Rückgängig bis Tagesende'); ok(a.$('!!coPuOk()'), 'Kachel');
  a.setNow(at(2026, 11, 9, 18, 0)); a.page('event'); ok(a.$('evUndoBar()') !== '', 'Leiste nach mehr als 10 Minuten noch da');
  a.w.coPuUndo(); await a.tick(40); eq(pzSt(a), s0, 'Rückgängig exakt (Event, Plan, Wochen)'); eq(a.$('JSON.stringify(S.coach.pu || null)'), 'null');
  /* anderer Event-Weg: weiter 10 Minuten */
  a.$('evSnap("x")'); ok(!a.$('evUndo.tag'), 'ohne Coach kein tag'); a.setNow(at(2026, 11, 9, 18, 20)); eq(a.$('evUndoBar()'), '', 'nach 20 Minuten weg');
  /* Rückgängig nach einem Neustart über den Schnappschuss */
  const c = await pzApp(); await pzTake(c, pzA('termin_verschieben', {event:'haupt', datum:'+7'})); const d = await pzBack(c); eq(d.$('S.p.eventDate'), '2027-04-25', 'nach Neustart zurück'); d.noErrors();
  a.noErrors(); c.noErrors();
});

test('Ziel ändern (PU4): nur Satz und Verweis evedit bzw. plans, kein Vorschlag, auch über die Karte', async () => {
  const a = await pzApp(); let r = pzP(a, pzA('ziel_aendern', {funktion:'tb'}));
  ok(!r.ok && r.typ === 'keine' && r.fn === 'evedit' && /baut den ganzen Plan neu auf/.test(r.grund), 'Verweis evedit');
  r = pzP(a, pzA('ziel_aendern', {funktion:'plans'})); eq(r.fn, 'plans');
  const log = pzFake(a, pzA('ziel_aendern', {funktion:'tb'})); a.page(null); a.$("coWuSt = {st:'leer', txt:'Ich will lieber ein Zeitfahren statt des Marathons', open:true}"); await a.w.coWuSend(); await a.tick(30);
  const lw = log.filter(x => x.u === '/api/coach-wunsch'); eq(lw.length, 1); eq(lw[0].b.akt2, true, 'Paket kündigt die Aktionen an'); eq(a.$('coWuSt.st'), 'keine'); eq(a.$('coWuSt.res.fn'), 'evedit', 'Verweis bleibt evedit'); ok(a.$("!!document.getElementById('fx-cofn')"), 'Knopf zum Ziel');
  a.noErrors();
});

test('PU6 und LF3: Verbote als harte Prüfung, unter 18 und im Krankheitsfenster nur Entlastung', async () => {
  const a = await pzApp("S.p.birthDate = '2010-05-01'; S.d.birthDate = '2010-05-01'");
  ok(a.$('coTpJung()'), 'unter 18');
  let r = pzP(a, pzA('woche_umbau', {schritte:[pzS('verschieben', 'diese:Do', 'diese:Fr')]})); ok(!r.ok && /Unter 18/.test(r.grund), 'Umbau mit Verschieben');
  r = pzP(a, pzA('woche_umbau', {schritte:[pzS('kuerzen', 'diese:Mi', '', 45), pzS('locker', 'diese:Do')]})); ok(r.ok, 'nur Entlastung geht: ' + r.grund);
  r = pzP(a, pzA('tauschen', {tag:'diese:Sa', nach:'naechste:Do'})); ok(!r.ok && /Unter 18/.test(r.grund), 'Wochengrenze');
  r = pzP(a, pzA('termin_verschieben', {event:'haupt', datum:'+7'})); ok(!r.ok && r.fn === 'evedit', 'Termin nur selbst');
  ok(!pzP(a, pzA('erholung_schieben', {richtung:'zurueck'})).ok, 'Erholung nach hinten nicht'); ok(pzP(a, pzA('erholung_schieben', {richtung:'vor'})).ok, 'vorziehen geht');
  /* Krankheitsfenster */
  const b = await pzApp(); b.$("S.plan[0] = {...S.plan[0], feel:'sick'}; save()");
  r = pzP(b, pzA('woche_umbau', {schritte:[pzS('tauschen', 'diese:Mi', 'diese:Sa')]})); ok(!r.ok && /Erholung im Vordergrund/.test(r.grund), 'krank: ' + r.grund);
  /* Server-Enum: verlaengern als Schritt kommt gar nicht erst durch */
  const K = await pzLib('coach-wunsch'); eq(K.kiWuAntwort(pzA('woche_umbau', {schritte:[pzS('verlaengern', 'diese:Sa', '', 150)]}), {v:'w4', akt2:true}), undefined, 'Server weist verlaengern als Schritt ab');
  a.noErrors(); b.noErrors();
});

test('Karte und Paket: Woche umbauen über die nachgebaute KI, Englisch ohne fehlende Übersetzungen, Hinweis mit Anker, Neuigkeiten', async () => {
  const a = await pzApp(), ant = pzA('woche_umbau', {grund:'Mittwoch wird kürzer, Donnerstag wandert auf Freitag.', schritte:[pzS('kuerzen', 'diese:Mi', '', 45), pzS('verschieben', 'diese:Do', 'diese:Fr')]});
  const log = pzFake(a, ant); a.page(null); a.$("coWuSt = {st:'leer', txt:'Mittwoch nur 45 Minuten und Donnerstag geht nicht, bau die Woche um', open:true}"); await a.w.coWuSend(); await a.tick(40);
  const p = log.filter(x => x.u === '/api/coach-wunsch')[0].b; eq([p.v, p.akt2, p.events], ['w4', true, [{id:'haupt', prio:'A', inTagen:167}]], 'akt2 und events ohne Namen und Datum'); ok(!/Testrennen|2027/.test(JSON.stringify(p)), 'kein Name, kein Datum');
  eq(a.$('coWuSt.st'), 'vorschlag'); ok(/Mittwoch wird kürzer/.test(a.text()), 'Begründung der KI');
  a.w.__iMiss = new Map(); await a.en(); a.$('render()'); await a.tick(30);
  const t = a.text(); ok(/Suggestion: Rebuild this week/.test(t) && /This week: 7:55 h → 7:40 h · hard sessions 2 → 2/.test(t), 'Englisch: ' + t.slice(t.indexOf('Suggestion'), t.indexOf('Suggestion') + 300));
  a.w.coWuTake(0); await a.tick(60); a.$('render()'); ok(/Week rebuilt/.test(a.text()) && /Undo is possible until this evening/.test(a.text()), 'Kachel Englisch');
  eq([...a.w.__iMiss.keys()].filter(k => /Woche|Rückgängig|Coach|Einheit|Erholung|Event|Datum|harte/.test(k)), [], 'keine fehlenden Übersetzungen');
  /* Hinweis „Wusstest du schon?“ mit Anker ins Feld, Neuigkeiten 242 */
  const d = JSON.parse(a.$("JSON.stringify(DYK.find(x => x[0] === 'copla'))")); ok(d && /dykCoWu/.test(d[3]), 'Hinweis copla'); ok(a.$('WN_DATA[242] && WN_DATA[242].length >= 1'), 'Neuigkeiten 242');
  a.$("setLang('de'); coWuSt = {st:'leer', txt:'', open:false}; navGo(null); dykGo(DYK.find(x => x[0] === 'copla')[3])"); await a.tick(80); eq(a.$('coWuSt.open'), true, 'Feld offen'); eq(a.$('document.activeElement && document.activeElement.id'), 'coWuIn', 'Cursor im Feld');
  a.noErrors();
});

test('Server: akt2 nur in w4/w5, alte Pakete (w1–w5 ohne akt2) exakt wie bisher, Schema, Prompt-Block mit Cache, Antworten der neuen Aktionen', async () => {
  const K = await pzLib('coach-wunsch'), P = await pzLib('coach-wunsch-prompt'), C = await pzLib('coach');
  const tage = [{wd:'Mo', woche:'diese', art:'locker', min:60, titel:'Grundlage', erledigt:false, gesperrt:false}], base = {sprache:'de', heute:'Mo', wunsch:'Bau die Woche um', tage};
  /* alte Pakete */
  for (const v of ['w1', 'w2', 'w3', 'w4', 'w5']) { const o = K.kiWuPaket({...base, v}); ok(o && !('akt2' in o), v + ' ohne akt2'); eq(K.kiWuPrompt(o), v === 'w5' ? [P.KI_WU_PROMPT, P.KI_WU_PROMPT_W5] : P.KI_WU_PROMPT, v + ': Prompt wie bisher'); eq(K.kiWuSchema(o), v === 'w5' ? K.KI_WU_SCHEMA5 : K.KI_WU_SCHEMA, v + ': Schema wie bisher'); }
  for (const v of ['w2', 'w3']) eq(K.kiWuPaket({...base, v, akt2:true}), undefined, v + ' kennt akt2 nicht'); ok(!('akt2' in K.kiWuPaket({...base, v:'w1', akt2:true})), 'w1 ignoriert fremde Felder wie bisher');
  eq(K.kiWuPaket({...base, v:'w4', akt2:false}), undefined, 'akt2 nur true'); eq(K.kiWuPaket({...base, v:'w4', events:[]}), undefined, 'events nur mit akt2');
  eq(K.kiWuPaket({...base, v:'w4', akt2:true, events:[{id:'haupt', prio:'A', inTagen:60, name:'Rennen'}]}), undefined, 'events ohne Namen');
  eq(K.kiWuPaket({...base, v:'w4', akt2:true, events:[{id:'haupt', prio:'A', inTagen:60, date:'2027-04-25'}]}), undefined, 'events ohne Datum');
  const p4 = K.kiWuPaket({...base, v:'w4', akt2:true, events:[{id:'haupt', prio:'A', inTagen:60}, {id:'z1', prio:'B', inTagen:20}]}); eq([p4.akt2, p4.events.length], [true, 2]);
  const p5 = K.kiWuPaket({...base, v:'w5', akt2:true}); eq(K.kiWuPrompt(p5), [P.KI_WU_PROMPT, P.KI_WU_PROMPT_W5, P.KI_WU_PROMPT_A2], 'w5 mit akt2: drei Blöcke'); eq(K.kiWuSchema(p5), K.KI_WU_SCHEMA5_A2);
  eq(K.kiWuPrompt(p4), [P.KI_WU_PROMPT, P.KI_WU_PROMPT_A2]); eq(K.kiWuSchema(p4), K.KI_WU_SCHEMA_A2); eq(C.kiSystem(K.kiWuPrompt(p5)).every(b => b.cache_control && b.cache_control.type === 'ephemeral'), true, 'Cache-Haltepunkte');
  eq(K.KI_WU_SCHEMA_A2.required.slice(-4), ['schritte', 'event', 'datum', 'richtung']); ok(K.KI_WU_SCHEMA_A2.properties.aktion.enum.includes('woche_umbau') && !K.KI_WU_SCHEMA.properties.aktion.enum.includes('woche_umbau'), 'neue Aktionen nur im neuen Schema');
  /* Antworten: alte Pakete bekommen nie die neuen Aktionen oder Felder */
  const a1 = {aktion:'woche_umbau', tag:'keiner', nach:'keiner', minuten:0, thema:'plan', grund:'x', funktion:'keine', optionen:[]};
  eq(K.kiWuAntwort(a1, {v:'w4'}), undefined, 'w4 ohne akt2: neue Aktion → Format'); eq(K.kiWuAntwort({...a1, aktion:'kuerzen', schritte:[]}, {v:'w4'}), undefined, 'w4 ohne akt2: neues Feld → Format');
  const alt = K.kiWuAntwort({...a1, aktion:'kuerzen', tag:'diese:Mi', minuten:45}, {v:'w4'}); ok(alt && !('schritte' in alt) && !('event' in alt), 'w4 ohne akt2: Antwort wie bisher');
  const n = K.kiWuAntwort({...a1, schritte:[pzS('kuerzen', 'diese:Mi', '', 45)], event:'haupt', datum:'+7', richtung:'vor'}, {v:'w4', akt2:true}); eq([n.schritte.length, n.event, n.datum, n.richtung], [1, 'keins', '', 'keine'], 'Felder nur bei ihrer Aktion');
  eq(K.kiWuAntwort({...a1, aktion:'termin_verschieben', schritte:[], event:'z2', datum:'06-14', richtung:'keine'}, {v:'w4', akt2:true}).datum, '06-14');
  for (const d of ['2027-06-14', '13-01', '+0', '+400', '6-14']) eq(K.kiWuAntwort({...a1, aktion:'termin_verschieben', schritte:[], event:'haupt', datum:d, richtung:'keine'}, {v:'w4', akt2:true}), undefined, 'Datum ' + d);
  eq(K.kiWuAntwort({...a1, schritte:[1, 2, 3, 4, 5].map(() => pzS('locker', 'diese:Di')), event:'keins', datum:'', richtung:'keine'}, {v:'w5', akt2:true}), undefined, 'höchstens 4 Schritte');
  /* Prompt: lesbar für das Probeskript, Beispiele in Antwortform */
  ok(!/[`\\]|\$\{/.test(P.KI_WU_PROMPT_A2), 'ohne Backticks'); [...P.KI_WU_PROMPT_A2.matchAll(/(\{"aktion".*\})/g)].filter(m => !m[1].includes('…')).forEach(m => ok(K.kiWuAntwort({funktion:'keine', optionen:[], schritte:[], event:'keins', datum:'', richtung:'keine', ...JSON.parse(m[1])}, {v:'w4', akt2:true}), 'Beispiel: ' + m[1].slice(0, 60)));
  /* Ende zu Ende über den Server mit akt2 */
  let sent = null; const deps = {store:{get:async () => null, set:async () => {}}, env:{team:'Rot-Weiss-2027', key:'sk', budget:''}, now:Date.parse('2026-11-12T06:00:00Z'), fetch:async (u, o) => { sent = JSON.parse(o.body); return new Response(JSON.stringify({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify({...a1, schritte:[pzS('kuerzen', 'diese:Mi', '', 45)], event:'keins', datum:'', richtung:'keine'})}], usage:{input_tokens:10, output_tokens:5}}), {status:200}); }};
  const h = new Headers({origin:'https://app.example', 'content-type':'application/json', 'x-coach-team':'Rot-Weiss-2027', 'x-coach-geraet':'planaend-000000000000001'});
  const r = await K.kiWuAnfrage({method:'POST', url:'https://app.example/api/coach-wunsch', headers:h, text:async () => JSON.stringify(p4)}, {ip:'10.9.9.8'}, deps);
  eq(r.status, 200); eq((await r.json()).schritte.length, 1); eq(sent.system.length, 2, 'w4 mit akt2: Grundprompt und Planänderungen'); eq(sent.output_config.format.schema, K.KI_WU_SCHEMA_A2);
  /* Verlauf mit einer neuen Aktion nur mit akt2 */
  const vl = [{f:'Bau die Woche um', aktion:'woche_umbau', tag:'keiner', nach:'keiner', minuten:0, thema:'plan', g:''}];
  ok(K.kiWuPaket({...base, v:'w4', akt2:true, verlauf:vl}), 'Verlauf mit akt2'); eq(K.kiWuPaket({...base, v:'w4', verlauf:vl}), undefined, 'ohne akt2 abgewiesen');
});

test('Sicherung und Altdaten: recMv, Änderungen der Woche und Coach-Kachel gehören zum Zustand; ältere Stände laden', async () => {
  const a = await pzApp(); await pzTake(a, pzA('erholung_schieben', {richtung:'zurueck'}));
  const st = JSON.parse(a.$('localStorage.getItem(K)') || '{}');
  ok(st.p && Array.isArray(st.p.recMv) && st.coach && st.coach.pu, 'recMv und pu im gespeicherten Zustand');
  const b = await pzApp('delete S.p.recMv; delete S.coach.pu'); eq(b.$('recWk(S.p, 4)'), true, 'ohne recMv wie bisher'); eq(b.$('coPuOk()'), null); b.page(null); b.noErrors();
  a.noErrors();
});
