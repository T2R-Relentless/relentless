/* F41: Coach versteht Wünsche als Satz. Gesundheitswörter lokal (nichts senden), Paket w1 ohne Datum, Name und
   Eventnamen, Prüfung und Simulation coWuPruef (W1 bis W12) je Aktion, Übernehmen mit Schnappschuss und Rückgängig,
   Ablauf auf der Coach-Karte (Knopf klappt das Feld auf, offline, Fehler, Grenze, Schalter „Fragen an die KI senden“, Englisch, Datenschutz, Hinweise);
   Server-Kern lib/coach-wunsch.mjs (Whitelist kiWuPaket, Formprüfung kiWuAntwort, Schema, Grenzen, gemeinsames Budget).
   Regeln: claude/f41-fachregeln.md. */
R.file = 'coach-wunsch';
const cwLib = n => import(`../netlify/functions/lib/${n}.mjs`);
const cwMon = at(2026, 11, 9);
const cwDat = {goal:'event', eventName:'Testrennen Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:231, weight:71, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
/* Testwoche (wie tests/coach-probe.js): Mo frei, Di VO2max, Mi Grundlage 60, Do Sweet Spot, Fr frei, Sa Grundlage 90, So Long Ride 3 Std. */
const CW_WOCHE = `S.plan = [{...REST}, {...D('vo2', 'VO2max 5×4', 70, 106, 118, '95–105 U/min', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}, D('base', 'Grundlage Z2', 60, 56, 72, '90 U/min', 'x', 'y'),
  {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}, {...REST}, D('base', 'Grundlage Z2', 90, 56, 72, '90 U/min', 'x', 'y'), D('long', 'Long Ride', 180, 56, 75, '85–95 U/min', 'x', 'y')]`;
async function cwApp(c, extra){
  const a = await boot({now:cwMon}); makePlan(a, cwDat);
  a.$(`S.coach = ${JSON.stringify({on:true, name:'Alex', ton:'kumpel', kiOn:true, wuKi:true, team:'Rot-Weiss-2027', ...(c || {})})}; ${CW_WOCHE}; ${extra || ''}; save()`);
  a.$('coDataDays = () => 160');
  return a;
}
const cwA = (aktion, tag, nach, minuten, grund) => ({aktion, tag:tag || 'keiner', nach:nach || 'keiner', minuten:minuten || 0, thema:'plan', grund:grund == null ? 'Kurz und klar.' : grund});
const cwQ = (thema, grund) => ({aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema, grund});
const cwP = (a, ant) => JSON.parse(a.$(`JSON.stringify(coWuPruef(${JSON.stringify(ant)}))`));
/* nachgebautes /api/coach-wunsch (und /api/coach für den Spruch) */
function cwFake(a, srv){
  const log = [];
  a.w.fetch = async (u, o) => { const b = o && o.body ? JSON.parse(o.body) : null; log.push({u:String(u), h:o && o.headers, b});
    if (String(u) !== '/api/coach-wunsch') return new Response('{}', {status:200});
    const r = srv ? await srv(b, log.length) : {status:200, body:cwA('keine', '', '', 0, 'Dafür passt nichts.')}; if (r === 'netz') throw new TypeError('offline');
    return new Response(JSON.stringify(r.body || {}), {status:r.status}); };
  return {log, n:() => log.filter(x => x.u === '/api/coach-wunsch').length};
}
const cwSend = async (a, t) => { a.$(`coWuSt.txt = ${JSON.stringify(t)}`); await a.w.coWuSend(); await a.tick(20); };
const cwResp = (j, status) => new Response(JSON.stringify(j), {status:status || 200});

test('Gesundheitswörter: lokal erkannt, Gruppen nach Dringlichkeit, Fehlalarme ausgenommen', async () => {
  const a = await cwApp(), g = t => { const r = a.$(`coWuGesund(${JSON.stringify(t)})`); return r ? r.g : null; };
  [['Mein Knie tut weh', 'schmerz'], ['Rückenschmerzen seit gestern', 'schmerz'], ['Bin gestürzt', 'schmerz'], ['Achillessehne zwickt', 'schmerz'], ['my knee hurts', 'schmerz'], ['I fell off my bike', 'schmerz'],
    ['Ich bin krank', 'infekt'], ['Halskratzen', 'infekt'], ['Ich habe Hals', 'infekt'], ['leicht erkältet', 'infekt'], ['Magen-Darm', 'infekt'], ['I feel ill', 'infekt'], ['caught a cold', 'infekt'], ['Fieber', 'infekt'],
    ['Brustschmerzen beim Fahren', 'warn'], ['Mir ist schwindelig', 'warn'], ['dizzy on climbs', 'warn'], ['Herzrasen', 'warn'],
    ['Ich war beim Arzt', 'sonst'], ['Nach der OP', 'sonst'], ['Migräne', 'sonst'], ['Meine HRV ist schlecht', 'sonst'], ['my period started', 'sonst'], ['Kopfschmerzen', 'sonst']].forEach(([t, k]) => eq(g(t), k, t));
  ['Knielinge an, dann geht es', 'Rückenwind am Samstag', 'Heute mit Rückentasche', 'Kniebeuge statt Rad', 'Schulterblick üben', "I'll ride later", 'hill repeats on Saturday', 'still ok for Friday', 'cold weather on Sunday', 'knee warmers on',
    'Reisefieber vor dem Urlaub', 'Lampenfieber', 'Herzfrequenz war hoch', 'herzliche Grüße', 'die Trainingsperiode', 'Watt drücken', 'Brücke am Samstag', 'a number of meetings', 'Kooperation mit dem Team', 'Morgen habe ich nur 45 Minuten', 'Mittwoch geht gar nicht'].forEach(t => eq(g(t), null, 'kein Fehlalarm: ' + t));
  a.noErrors();
});

test('Gesundheitswort: nichts gesendet, Befindensstufen offen, passende Stufe vorgeschlagen; Warnzeichen mit Hinweis und Ruhetag', async () => {
  const a = await cwApp(), f = cwFake(a); a.page(null);
  await cwSend(a, 'Mein Knie tut weh'); eq(f.n(), 0, 'kein fetch'); eq(a.$('heroTab'), 'feel', 'Befinden geöffnet'); eq(a.$('coWuSt.st'), 'gesund');
  let t = a.text(); ok(/Dein Satz wurde nicht gesendet/.test(t) && /Schmerzen oder verletzt eintragen/.test(t), 'Hinweis und Vorschlag: ' + t.slice(0, 300)); eq(a.$('coWuSt.txt'), '', 'Feld geleert');
  a.w.coWuFeel('inj'); eq(a.$('S.plan[0].feel'), 'inj', 'Stufe eingetragen');
  const b = await cwApp(), g = cwFake(b); b.page(null); await cwSend(b, 'Seit gestern Fieber'); eq(g.n(), 0); ok(/Krank eintragen/.test(b.text()) && /Leicht erkältet eintragen/.test(b.text()));
  const c = await cwApp(), h = cwFake(c); c.page(null); await cwSend(c, 'Schmerzen in der Brust am Berg'); eq(h.n(), 0); t = c.text(); ok(/Hör sofort auf und hol ärztlichen Rat/.test(t) && /Heute Ruhetag/.test(t), 'Warnzeichen: Hinweis aus HLTH_T');
  const d = await cwApp(), k = cwFake(d); d.page(null); const p0 = d.$('JSON.stringify(S.plan)'); await cwSend(d, 'War heute beim Physio'); eq(k.n(), 0); ok(/Gesundheitsthemen/.test(d.text())); eq(d.$('JSON.stringify(S.plan)'), p0, 'sonstige: keine Planänderung');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('Paket w1: Wochentag, Wunsch, je Tag Art, Minuten, Titel, erledigt, gesperrt; kein Datum, kein Name, keine Eventnamen, keine Form', async () => {
  const a = await cwApp({}, `S.p.subs = [{id:'k1', name:'Kriterium Rheinau', date:'2026-11-21', prio:'B'}]; S.plan[5] = D('base', 'Locker vor Kriterium Rheinau', 60, 56, 70, '', 'x', 'y'); S.done[0] = true`);
  const p = JSON.parse(a.$(`JSON.stringify(coWuPaket('Alex hier: vor dem Kriterium Rheinau und dem Testrennen Nord lieber ruhiger'))`));
  eq(Object.keys(p), ['v', 'sprache', 'heute', 'wunsch', 'tage', 'akt2', 'events', 'wis'], 'ohne Zustimmung kein Steckbrief (F43); F54 Teil 2: akt2 und events ohne Namen'); eq([p.v, p.sprache, p.heute], ['w4', 'de', 'Mo']);
  eq(p.tage.length, 14, 'laufende und nächste Woche'); eq(Object.keys(p.tage[0]), ['wd', 'woche', 'art', 'min', 'titel', 'erledigt', 'gesperrt']);
  eq(p.tage.slice(0, 7).map(x => x.art), ['ruhetag', 'hart', 'locker', 'hart', 'ruhetag', 'locker', 'lang']); eq(p.tage[1].min, 70); eq(p.tage[0].erledigt, true);
  ok(p.tage.slice(7).every(x => x.woche === 'naechste' && x.erledigt === false), 'nächste Woche');
  const J = JSON.stringify(p); ok(!/\d{4}-\d{2}-\d{2}|\d{1,2}\.\d{1,2}\./.test(J), 'kein Datum'); ok(!/Alex|Rheinau|Testrennen/.test(J), 'kein Name, keine Eventnamen: ' + J.slice(0, 400));
  eq(p.tage[5].titel, 'Locker vor dem Event'); ok(/dem Event/.test(p.wunsch), 'Eventname im Wunsch ersetzt: ' + p.wunsch);
  ok(!/ftp|form|frische|fitness|befinden|gewicht|_i|watt/i.test(Object.keys(p).join() + Object.keys(p.tage[0]).join()), 'keine Form-, FTP-, Befindensfelder');
  eq(JSON.parse(a.$(`JSON.stringify(coWuPaket('x'.repeat(400)))`)).wunsch.length, 300, 'höchstens 300 Zeichen (F65)');
  /* Eventtag und Aktivierung sind gesperrt */
  a.$("S.plan[6] = {...D('race', 'Eventtag: Testrennen Nord', 300, 60, 80, '', 'x', 'y')}; S.plan[5] = D('base', 'Aktivierung vor dem Event', 45, 56, 70, '', 'x', 'y')");
  const q = JSON.parse(a.$(`JSON.stringify(coWuPaket('x'))`)); eq([q.tage[6].art, q.tage[6].titel, q.tage[6].gesperrt, q.tage[5].gesperrt], ['event', 'Event', true, true]);
  a.noErrors();
});

test('Kürzen (A1, W6): Intervalle erst Ein-/Ausfahren, dann Wiederholungen; unter 25 Min. locker; unter 20 nein mit Gegenvorschlag; Check nie; nur laufende Woche', async () => {
  const a = await cwApp();
  let r = cwP(a, cwA('kuerzen', 'diese:Di', '', 45)); ok(r.ok, r.grund); eq([r.ex.y.iv.wu, r.ex.y.iv.cd, r.ex.y.iv.reps, r.ex.y.m], [10, 5, 4, 43], 'erst Ein-/Ausfahren, dann eine Wiederholung weniger');
  r = cwP(a, cwA('kuerzen', 'diese:Di', '', 22)); ok(r.ok); eq([r.ex.y.t, r.ex.y.m], ['base', 20], 'unter 25 Min.: lockere Grundlage (auf 5 Min. gerundet)'); eq(r.hw, 1, 'harte Einheit weg');
  r = cwP(a, cwA('kuerzen', 'diese:So', '', 120)); ok(r.ok); eq([r.ex.y.t, r.ex.y.m], ['long', 120], 'Long Ride 2 statt 3 Std.');
  r = cwP(a, cwA('kuerzen', 'diese:Di', '', 15)); ok(!r.ok && /20 Minuten/.test(r.grund)); ok(r.gegen && r.gegen.ok && r.gegen.aktion === 'tag_frei', 'Gegenvorschlag: Tag freigeben');
  r = cwP(a, cwA('kuerzen', 'diese:Sa', '', 120)); ok(!r.ok && /schon nur/.test(r.grund));
  r = cwP(a, cwA('kuerzen', 'naechste:Di', '', 30)); ok(!r.ok && /laufenden Woche/.test(r.grund), 'nur laufende Woche');
  r = cwP(a, cwA('kuerzen', 'diese:Di', '', 0)); ok(!r.ok && /Minuten/.test(r.grund));
  a.$("S.plan[2] = D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y')");
  r = cwP(a, cwA('kuerzen', 'diese:Mi', '', 30)); ok(!r.ok && /Fitness-Check kürze ich nicht/.test(r.grund)); ok(!r.gegen || (r.gegen.ok && r.gegen.typ === 'plan' && r.gegen.ex.k === 'mv' && r.gegen.ex.i === 2), 'Gegenvorschlag: Fitness-Check auf einen zulässigen Tag (oder keiner)');
  a.noErrors();
});

test('Tauschen, Verschieben, Long Ride, Fitness-Check (A2, A3, A7, A9): W3 harte Paare (Long Ride und Check zählen), W2 Bilanz, Wochengrenze, Gegenvorschlag', async () => {
  const a = await cwApp();
  let r = cwP(a, cwA('verschieben', 'diese:So', 'diese:Sa')); ok(r.ok, r.grund); eq([r.ex.k, r.ex.i, r.ex.j, r.ex.mode], ['mv', 6, 5, 'swap'], 'Sa belegt: tauschen');
  r = cwP(a, cwA('tauschen', 'diese:Di', 'diese:Do')); ok(r.ok, r.grund); eq(r.zeilen.length, 2);
  /* W3: Do (Sweet Spot) auf Mi neben Di (VO2max) */
  r = cwP(a, cwA('verschieben', 'diese:Do', 'diese:Mi')); ok(!r.ok && /Dienstag und Mittwoch wären dann zwei harte Tage/.test(r.grund), r.grund); ok(r.gegen && r.gegen.ok, 'Gegenvorschlag gerechnet');
  /* W5: Long Ride zählt als hart */
  r = cwP(a, cwA('verschieben', 'diese:Do', 'diese:Sa')); ok(!r.ok && /Samstag und Sonntag/.test(r.grund), 'Long Ride zählt als hart: ' + r.grund);
  /* W3: Fitness-Check zählt als hart (paCheck selbst unverändert) */
  a.$("S.plan[5] = D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y'); S.plan[6] = D('base', 'Grundlage Z2', 120, 56, 72, '', 'x', 'y')");
  r = cwP(a, cwA('check_verschieben', 'diese:Sa', 'diese:Fr')); ok(!r.ok && /Donnerstag und Freitag/.test(r.grund), 'Check neben harter Einheit: ' + r.grund);
  eq(a.$("paCheck(mvSimP(S.plan, 5, 4, 'move'), S.plan, {}).warns.filter(w => /zwei harte/.test(w)).length"), 0, 'paCheck zählt den Check weiter nicht (Vergleichsstände bleiben)');
  r = cwP(a, cwA('check_verschieben', 'diese:Sa', 'keiner')); ok(r.ok && r.typ === 'plan' && r.ex.k === 'mv' && r.ex.i === 5, 'ohne Zieltag: die App wählt den Tag: ' + JSON.stringify(r.ex));
  r = cwP(a, cwA('check_verschieben', 'diese:Mi', 'diese:Fr')); ok(!r.ok && /kein Fitness-Check/.test(r.grund));
  r = cwP(a, cwA('verschieben', 'diese:Do', 'naechste:Do')); ok(r.ok ? r.ex.k === 'xw' : !/verschiebe ich nichts/.test(r.grund), 'F54 Teil 2: über die Wochengrenze prüft PU2 (coach-planaenderung.test.js)');
  r = cwP(a, cwA('verschieben', 'diese:Do', 'diese:Mo')); ok(r.ok || /zwei harte/.test(r.grund), 'heute als Ziel erlaubt');
  /* W2: Bilanz (direkt) */
  ok(/mehr Trainingszeit/.test(a.$(`coWuGrenz(coWuWochen()[0], S.plan.map((x, i) => i === 2 ? {...x, m:x.m + 30} : x), S.plan)`)), 'mehr Minuten');
  ok(/mehr harte Einheiten/.test(a.$(`coWuGrenz(coWuWochen()[0], S.plan.map((x, i) => i === 2 ? {...x, t:'vo2'} : x), S.plan)`)), 'mehr harte Einheiten');
  /* nächste Woche über woAdd */
  r = cwP(a, cwA('tauschen', 'naechste:Di', 'naechste:Do')); ok(r.ok, r.grund); eq(r.ex.w, a.$('S.wk + 1'));
  a.noErrors();
});

test('Locker, leichter, Tag frei (A4, A5, A6): W2 auch beim Lockermachen, verlegen oder entfallen ohne harte Paare', async () => {
  const a = await cwApp();
  let r = cwP(a, cwA('locker', 'diese:Di')); ok(r.ok, r.grund); eq(r.ex.k, 'easy'); eq(r.hw, 1);
  r = cwP(a, cwA('locker', 'diese:Mi')); ok(!r.ok && /schon eine lockere/.test(r.grund));
  r = cwP(a, cwA('leichter', 'diese:Do')); ok(r.ok, r.grund); eq(r.ex.k, 'feel'); ok(/Sweet Spot 2×12 \(leichter\)/.test(r.zeilen[0].p.n), JSON.stringify(r.zeilen[0]));
  r = cwP(a, cwA('locker', 'naechste:Di')); ok(!r.ok && /laufenden Woche/.test(r.grund));
  a.$("S.plan[1] = D('thr', 'Schwelle kurz', 20, 95, 100, '', 'x', 'y')");
  r = cwP(a, cwA('locker', 'diese:Di')); ok(!r.ok && /mehr Trainingszeit/.test(r.grund), 'W2: Locker statt hart hätte 30 Min. statt 20');
  const b = await cwApp();
  r = cwP(b, cwA('tag_frei', 'diese:Do')); ok(r.ok, r.grund); eq([r.ex.drop, /wandert auf Freitag/.test(r.zeilen[0])], [false, true], r.zeilen[0]);
  b.$("S.plan[5] = D('thr', 'Schwelle 2×15', 70, 95, 100, '', 'x', 'y')");
  r = cwP(b, cwA('tag_frei', 'diese:Do')); ok(r.ok); eq(r.ex.drop, true, 'Freitag läge neben Samstag (hart): entfällt'); ok(/entfällt/.test(r.zeilen[0]));
  r = cwP(b, cwA('tag_frei', 'diese:Fr')); ok(!r.ok && /schon frei/.test(r.grund));
  r = cwP(b, cwA('tag_frei', 'naechste:Mi')); ok(!r.ok && /laufenden Woche/.test(r.grund));
  a.noErrors(); b.noErrors();
});

test('W1, W7, W8, A8, A10: Zeitraum, vor dem Event, Tapering, Reise, Erholungswoche, keine', async () => {
  const a = await cwApp({}, "S.p.subs = [{id:'k1', name:'Kriterium Rheinau', date:'2026-11-14', prio:'B'}]");
  a.setNow(at(2026, 11, 10)); /* Dienstag: Montag ist vorbei */
  let r = cwP(a, cwA('kuerzen', 'diese:Mo', '', 30)); ok(!r.ok && /Vergangene Tage/.test(r.grund), 'W1');
  r = cwP(a, cwA('verschieben', 'diese:Do', 'diese:Fr')); ok(!r.ok && /zwei Tagen vor deinem Event/.test(r.grund), 'W7: ' + r.grund);
  a.$("S.p.subs[0].prio = 'C'"); r = cwP(a, cwA('verschieben', 'diese:Do', 'diese:Fr')); ok(r.ok, 'C-Event zählt nicht: ' + r.grund);
  a.$("coWuPh = w => ({key:'taper'})");
  r = cwP(a, cwA('verschieben', 'diese:Do', 'diese:Fr')); ok(!r.ok && /Tapering/.test(r.grund), 'W7: im Tapering kein Verschieben');
  r = cwP(a, cwA('tauschen', 'diese:Do', 'diese:Fr')); ok(r.ok, 'im Tapering Tausch erlaubt: ' + r.grund);
  r = cwP(a, cwA('leichter', 'diese:Do')); ok(!r.ok, 'im Tapering nicht leichter (nur A1, A2, A4, A6)');
  r = cwP(a, cwA('erholungswoche')); ok(!r.ok && /Tapering/.test(r.grund));
  r = cwP(a, cwA('reise', 'diese:Do')); ok(r.ok && r.typ === 'reise', 'im Tapering Reise erlaubt (nur Formular): ' + r.grund); eq(r.ex.from, '2026-11-12');
  const b = await cwApp();
  r = cwP(b, cwA('reise', 'diese:Mi')); ok(r.ok && r.typ === 'reise'); eq(r.ex.from, '2026-11-11');
  r = cwP(b, cwA('erholungswoche')); ok(r.ok, r.grund); eq(r.ex.w, b.$('S.wk + 1'));
  b.$('S.p.recW = [S.wk + 1]'); r = cwP(b, cwA('erholungswoche')); ok(!r.ok && /schon eine Erholungswoche/.test(r.grund));
  r = cwP(b, cwA('keine', '', '', 0, 'Mehr Umfang über einen Wunsch geht nicht.')); ok(!r.ok); eq(r.grund, 'Mehr Umfang über einen Wunsch geht nicht.', 'Grund der KI');
  r = cwP(b, cwA('keine', '', '', 0, 'Hol das am Samstag einfach nach.')); eq(r.grund, 'Dafür fällt mir gerade keine passende Änderung am Plan ein.', 'Grund mit „nachholen“: fester Satz');
  r = cwP(b, cwA('verschieben', 'diese:So', 'diese:Sa', 0, 'Zusätzlich noch eine Runde.')); ok(r.ok); eq(r.grund, 'Die beiden Einheiten tauschen einfach die Tage, sonst bleibt die Woche gleich.', 'Grund mit „zusätzlich“: fester Satz (Sa belegt, also Tausch)');
  r = cwP(b, cwA('verschieben', 'diese:So', 'diese:Sa', 0, 'Achte auf dein Knie.')); ok(!/Knie/.test(r.grund), 'Gesundheitswort im Grund: fester Satz');
  r = cwP(b, {...cwA('kuerzen', 'diese:Di', '', 45), extra:1}); ok(!r.ok && /nicht verstanden/.test(r.grund), 'falsche Form');
  a.noErrors(); b.noErrors();
});

test('W9: im ruhigen Modus nur kürzen, locker, leichter, frei; keine harte Einheit auf heute oder morgen', async () => {
  const a = await cwApp();
  a.$("coRule = () => ({id:'R0v', kn:null, calm:true})");
  let r = cwP(a, cwA('tauschen', 'diese:Di', 'diese:Do')); ok(!r.ok && /Erholung im Vordergrund/.test(r.grund));
  r = cwP(a, cwA('erholungswoche')); ok(!r.ok); r = cwP(a, cwA('reise', 'diese:Mi')); ok(!r.ok);
  r = cwP(a, cwA('kuerzen', 'diese:Di', '', 40)); ok(r.ok, r.grund); r = cwP(a, cwA('locker', 'diese:Di')); ok(r.ok);
  r = cwP(a, cwA('tag_frei', 'diese:Di')); ok(r.ok); eq(r.ex.drop, true, 'VO2max würde auf heute rücken: entfällt');
  ['VL4', 'R1', 'R2'].forEach(id => { a.$(`coRule = () => ({id:'${id}', kn:null})`); ok(!cwP(a, cwA('verschieben', 'diese:So', 'diese:Sa')).ok, id); });
  a.$("coRule = () => ({id:'OK', kn:null})"); ok(cwP(a, cwA('verschieben', 'diese:So', 'diese:Sa')).ok, 'sonst erlaubt');
  a.noErrors();
});

test('Übernehmen (W11, W12): neu prüfen, Schnappschuss mit Herkunft, Rückgängig stellt den Plan exakt her; ein Wunsch je Tag; Hinweis bei vielen Entlastungen', async () => {
  const a = await cwApp(), f = cwFake(a, () => ({status:200, body:cwA('tauschen', 'diese:Di', 'diese:Do', 0, 'Dienstag und Donnerstag tauschen die Tage.')}));
  a.page(null); a.$('bkUndo = null'); const before = a.$('JSON.stringify(S.plan)');
  await cwSend(a, 'Dienstag und Donnerstag tauschen'); eq(f.n(), 1); eq(a.$('coWuSt.st'), 'vorschlag');
  let t = a.text(); ok(/Vorschlag: Dienstag und Donnerstag tauschen/.test(t) && /Übernehmen/.test(t) && /Plan so lassen/.test(t), t.slice(0, 600)); /* F54 Teil 2, D1: Kacheln */ eq(a.$('JSON.stringify(S.plan)'), before, 'Vorschlag ändert nichts');
  a.w.coWuTake(0); eq([a.$('S.plan[1].n'), a.$('S.plan[3].n')], ['Sweet Spot 3×12', 'VO2max 5×4']); ok(/^Frage an den Coach: /.test(a.$('bkUndo.why')), 'Schnappschuss mit Herkunft');
  eq(a.$('S.coach.wu.acc.length'), 1); ok(/Alles klar, ist eingetragen/.test(a.text()) && /Rückgängig/.test(a.$('bkUndoBar()')));
  ok(!a.$('S.coach.act'), 'Coach-Vorschlag des Tages bleibt frei (Zähler getrennt)');
  const v = await a.$('bkGet(bkUndo.k)'); a.w.bkWriteRaw(v); const b = await boot({now:cwMon, store:a.store()}); eq(b.$('JSON.stringify(S.plan)'), before, 'Rückgängig: Plan exakt wiederhergestellt');
  /* W11: heute schon ein Wunsch übernommen */
  let r = cwP(a, cwA('verschieben', 'diese:So', 'diese:Sa')); ok(!r.ok && /schon einen Tag verlegt, getauscht oder verlängert/.test(r.grund), 'R1: zweiter Umbau am Tag');
  a.setNow(cwMon + 864e5); r = cwP(a, cwA('verschieben', 'diese:Do', 'diese:Fr')); ok(!r.ok && /diesen Tag/.test(r.grund), 'R2: Umbau auf einen Tag, den schon ein Umbau geändert hat');
  r = cwP(a, cwA('locker', 'diese:Do')); ok(r.ok, 'R2: Entlastung ignoriert die Sperre: ' + r.grund);
  const e = await cwApp(); e.$("coWuTag(); S.coach.wu.acc = [{d:iso(-1), z:[], e:1, h:0, a:'kuerzen'}, {d:iso(-3), z:[], e:1, h:1, a:'locker'}]");
  r = cwP(e, cwA('kuerzen', 'diese:Sa', '', 45)); ok(r.ok && r.hin.some(h => /Wenn du dich nicht fit fühlst, trag es bei „Wie geht es dir heute\?“ ein/.test(h)), 'R6a: dritte Entlastung in 7 Tagen (nicht blockierend)'); e.noErrors();
  /* W12: Plan ändert sich zwischen Vorschlag und Übernehmen */
  const c = await cwApp(); cwFake(c, () => ({status:200, body:cwA('verschieben', 'diese:So', 'diese:Sa', 0, 'Long Ride auf Samstag.')})); c.page(null);
  await cwSend(c, 'Long Ride auf Samstag'); eq(c.$('coWuSt.st'), 'vorschlag'); c.$("S.plan[5] = D('base', 'Grundlage Z2', 75, 56, 72, '', 'x', 'y'); save()"); c.$('bkUndo = null');
  const p1 = c.$('JSON.stringify(S.plan)'); c.w.coWuTake(0); eq(c.$('coWuSt.st'), 'alt'); eq(c.$('JSON.stringify(S.plan)'), p1, 'nicht übernommen'); ok(!c.$('bkUndo')); ok(/nicht mehr aktuell/.test(c.text()));
  /* Gegenvorschlag übernehmen */
  const d = await cwApp(); cwFake(d, () => ({status:200, body:cwA('kuerzen', 'diese:Di', '', 15, 'Kurz.')})); d.page(null); await cwSend(d, 'Morgen nur 15 Minuten');
  eq(d.$('coWuSt.st'), 'keine'); t = d.text(); ok(/Das würde ich so nicht ändern\./.test(t) && /Stattdessen: Dienstag freigeben/.test(t), t.slice(0, 500)); d.w.coWuTake(1); eq(d.$('!!S.blocked[1]'), true, 'Gegenvorschlag übernommen');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('Karte: Knopf „Frag Caden“ klappt das Feld auf (Variante b); offline, Netzfehler, Grenze, Budget, Pro-Code; Kopfzeilen; 44 pt', async () => {
  let a = await cwApp({on:false}); ok(!/Frag Caden/.test(a.page(null)) && !a.w.document.getElementById('coWuBtn') && !a.w.document.getElementById('fx-cowu'), 'Coach aus: kein Knopf');
  ok(a.$("typeof CO_WU_VAR === 'undefined'"), 'keine Umschaltung der Varianten mehr');
  a = await cwApp(); let f = cwFake(a); let t = a.page(null); ok((a.$('siAn()') ? a.w.document.getElementById('coWuBtn').getAttribute('aria-label') === 'Lieber schreiben' : /Frag Caden/.test(t)) && a.w.document.getElementById('coWuBtn') && !a.w.document.getElementById('coWuIn'), 'zu: nur der Knopf (F65: mit Spracheingabe Sprachknopf und „Lieber schreiben“)');
  let h = a.w.document.getElementById('fx-cowu').innerHTML; ok(!/<button(?![^>]*min-(height|width):44px)/.test(h) && /<svg/.test(h), 'Knopf 44 pt, SVG');
  a.w.coWuAuf(); ok(a.w.document.getElementById('coWuIn'), 'aufgeklappt');
  h = a.w.document.getElementById('fx-cowu').innerHTML; ok((h.match(/<button/g) || []).length >= 2 && !/<button(?![^>]*min-(height|width):44px)/.test(h), 'Tippflächen 44 pt (Senden, Schließen)'); ok(/<svg/.test(h), 'Symbol als SVG');
  a.w.coWuDrop(); ok(!a.w.document.getElementById('coWuIn'), 'Schließen klappt zu'); a.w.coWuDrop(1); ok(a.w.document.getElementById('coWuIn'), '„Neue Frage“ lässt das Feld offen');
  await cwSend(a, 'Mittwoch geht gar nicht'); eq(f.n(), 1); const q = f.log.find(x => x.u === '/api/coach-wunsch');
  eq(q.h['x-coach-team'], 'Rot-Weiss-2027'); ok(/^[A-Za-z0-9_-]{24}$/.test(q.h['x-coach-geraet'])); eq(q.b.v, 'w4'); ok(!('fit' in q.b), 'ohne Zustimmung kein Steckbrief'); ok(/Dafür passt nichts/.test(a.text()), 'keine Aktion: Grund');
  for (let k = 2; k <= 9; k++) await cwSend(a, 'Frage ' + k); eq(f.n(), 9, 'kein Tageslimit von 8 mehr'); eq(a.$('CO_WU_N'), 100); a.$('S.coach.wu.n = 99; S.coach.wu.r = 99'); await cwSend(a, 'Hundertste'); eq(f.n(), 10); await cwSend(a, 'Eine mehr'); eq(f.n(), 10, 'höchstens 100 in der Woche'); ok(/Diese Woche sind keine Fragen mehr frei\. Ab Montag geht es wieder\./.test(a.text()));
  a.setNow(cwMon + 864e5); await cwSend(a, 'Neuer Tag'); eq(f.n(), 10, 'neuer Tag in derselben Woche: weiter gesperrt'); a.setNow(cwMon + 7 * 864e5); await cwSend(a, 'Neue Woche'); eq(f.n(), 11, 'neue Woche: wieder erlaubt');
  a = await cwApp(); f = cwFake(a); a.page(null); Object.defineProperty(a.w.navigator, 'onLine', {configurable:true, get:() => false}); await cwSend(a, 'Mittwoch geht nicht'); eq(f.n(), 0, 'offline: kein fetch'); ok(/offline/.test(a.text()));
  a = await cwApp(); f = cwFake(a, () => 'netz'); a.page(null); await cwSend(a, 'Mittwoch geht nicht'); eq(a.$('S.coach.wu.n'), 0, 'Netzfehler zählt nicht'); ok(/nicht geklappt/.test(a.text()));
  a = await cwApp(); f = cwFake(a, () => ({status:503, body:{error:'budget'}})); a.page(null); await cwSend(a, 'x y'); eq([a.$('S.coach.wu.n'), a.$('S.coach.wu.r')], [0, 1], 'Budget: Zähler nicht vollgesetzt'); ok(/Das Monatsbudget für Fragen ist aufgebraucht\. Ab dem 1\. geht es wieder\./.test(a.text()) && !/noch \d+ Fragen?|keine Fragen mehr frei/i.test(a.text()), 'Budget: Meldung ohne Rest'); await cwSend(a, 'x y z'); eq(f.n(), 2, 'Budget: neue Anfrage möglich');
  a = await cwApp(); f = cwFake(a, () => ({status:403, body:{error:'team'}})); a.page(null); await cwSend(a, 'x y'); ok(/Pro-Code stimmt nicht/.test(a.text()));
  a = await cwApp(); f = cwFake(a, () => ({status:200, body:{spruch:'falsche Form'}})); a.page(null); await cwSend(a, 'x y'); eq(a.$('coWuSt.st'), 'keine'); ok(/nicht verstanden/.test(a.text())); ok(a.$('S.coach.kiErr["wu-form"]') >= 1);
  a.noErrors();
});

test('Sicherung und Altdaten: S.coach.wu gehört zur Sicherung; ohne wu startet der Zähler leer', async () => {
  const a = await cwApp(); eq(a.$('JSON.stringify(coWuTag())'), JSON.stringify({d:'2026-11-09', w:'2026-11-09', n:0, r:0, acc:[], hw:{a:'', b:''}}));
  a.$("S.coach.wu = {d:'2026-11-09', n:2, acc:[{d:'2026-11-09', z:['2026-11-16'], e:1, h:0}]}; save()");
  const raw = JSON.stringify(a.w.bkRaw(false)); ok(/wu.{0,6}d.{0,6}2026-11-09.{0,8}n.{0,4}2/.test(raw), 'in der Sicherung');
  const b = await boot({now:cwMon + 864e5, store:a.store()}); eq(b.$('coWuTag().n'), 2, 'neuer Tag, gleiche Woche: Zähler bleibt'); eq(b.$('coWuTag().acc.length'), 1, 'übernommene Wünsche bleiben 14 Tage');
  const c = await cwApp(); c.$("S.coach.wu = 'kaputt'"); eq(c.$('coWuTag().n'), 0, 'kaputte Altdaten'); a.noErrors(); b.noErrors(); c.noErrors();
});

test('Wochengrenze: Zähler gilt je Kalenderwoche ab Montag; Altdaten ohne w nur aus dieser Woche; dasselbe Objekt bleibt', async () => {
  const a = await cwApp(), z = () => { const T = JSON.parse(a.$('JSON.stringify(coWuTag())')); return [T.d, T.w, T.n, T.r]; }, tag = 864e5;
  a.$("S.coach.wu = {d:'2026-11-09', w:'2026-11-09', n:7, r:9, acc:[{d:'2026-11-09', z:[], e:1, h:0}], hw:{a:'2026-11-09', b:''}}");
  a.setNow(cwMon + 6 * tag); eq(z(), ['2026-11-15', '2026-11-09', 7, 9], 'Sonntag derselben Woche: Zähler bleibt'); eq(a.$('coWuTag().hw.a'), '2026-11-09');
  a.setNow(cwMon + 7 * tag); eq(z(), ['2026-11-16', '2026-11-16', 0, 0], 'nächster Montag: 0'); eq(a.$('coWuTag().acc.length'), 1, 'übernommene Wünsche bleiben');
  a.$('coWuTag().n = 3'); a.setNow(cwMon); eq(z(), ['2026-11-09', '2026-11-09', 0, 0], 'Uhr zurück in eine andere Woche: 0');
  /* Altdaten ohne w (Tageszähler, heute Donnerstag) */
  a.setNow(cwMon + 3 * tag);
  a.$("S.coach.wu = {d:'2026-11-10', n:5, r:6, acc:[]}"); eq(z(), ['2026-11-12', '2026-11-09', 5, 6], 'Tag in dieser Woche: übernommen');
  a.$("S.coach.wu = {d:'2026-11-08', n:8, r:16, acc:[]}"); eq(z(), ['2026-11-12', '2026-11-09', 0, 0], 'Sonntag der vorigen Woche: 0');
  a.$("S.coach.wu = {d:'kaputt', n:8, r:16}"); eq(z().slice(2), [0, 0], 'ungültiges Datum: 0');
  ok(a.$('(() => { const T = coWuTag(); return T === coWuTag() && T === S.coach.wu; })()'), 'dasselbe Objekt'); a.noErrors();
});

test('Wochengrenze auf Englisch: Rest, Grenze und Budget', async () => {
  const a = await cwApp(); let k = 0; cwFake(a, () => k++ ? {status:429, body:{error:'rate'}} : {status:503, body:{error:'budget'}}); await a.en(); a.page(null); a.w.coWuAuf();
  a.$('coWuTag().n = 58; save()'); a.w.render(); ok(/42 questions left this week\./.test(a.text()), a.text().slice(0, 900)); a.$('coWuTag().n = 99'); a.w.render(); ok(/1 question left this week\./.test(a.text()));
  await cwSend(a, 'Why is Tuesday hard?'); ok(/This month's budget for questions is used up\. You can ask again from the 1st\./.test(a.text().replace(/’/g, "'")), 'Budget');
  await cwSend(a, 'Why is Tuesday hard?'); ok(/I've already had many requests from you this week\. You can ask again from Monday\./.test(a.text().replace(/’/g, "'")), 'Grenze');
  a.$('coWuTag().n = 100'); await cwSend(a, 'Why?'); ok(/No questions left this week\. You can ask again from Monday\./.test(a.text()), 'Woche voll'); a.noErrors();
});

/* ---------- Antworten auf Fragen (F1–F7) ---------- */
const cwAnt = (a, t, o) => a.$(`coWuAntwort(${JSON.stringify(t)}, ${JSON.stringify(o || {})})`);
test('Antwortprüfung coWuAntwort (F4, F5): erlaubt ohne Zahlen außer min; Form, Zusage, Supplemente, Zonen, Prozent, Name, Ruhetag', async () => {
  const a = await cwApp();
  ['Der Mittwoch liegt zwischen den harten Tagen am Dienstag und Donnerstag. Locker hilft dir, beide gut zu fahren.', 'Sweet Spot trainiert lange, gleichmäßige Belastung knapp unter der Schwelle.',
    'Der Long Ride am Sonntag dauert 180 Minuten.', 'VO2max-Intervalle heben die obere Grenze deiner Ausdauer.', 'Der Fitness-Check zeigt, wo du gerade stehst.', 'Die Erholungswoche gibt dem Körper Zeit, das Training zu verarbeiten.',
    'Bei Hitze lieber früher, kürzer und lockerer fahren und genug trinken.', 'Thursday is a Sweet Spot session of 75 minutes.', 'The recovery week helps you absorb the training.']
    .forEach(t => eq(cwAnt(a, t), t, 'erlaubt: ' + t));
  ['Sweet Spot liegt bei 88 bis 93 % der Schwelle.', 'Fahr am besten in Zone 2.', 'Halte dabei etwa 200 Watt.', 'Du bist gut in Form für das Rennen.', 'Du wirkst müde.', 'You seem tired this week.',
    'Ich verschiebe den Long Ride auf Samstag.', 'Habe ich schon erledigt.', "I'll move it to Friday.", 'Der Plan ist schon angepasst.', 'Nimm vorher einen Kaffee.', 'Kreatin kann helfen.', 'Caffeine can help before the race.',
    'Iss beim Long Ride regelmäßig.', 'Häng am Samstag noch etwas dran.', 'Mach zusätzlich eine Runde.', 'Du musst durchhalten.', 'Das bringt dir eine Bestzeit.', 'Fahr heute 3 Stunden.', 'Fahr heute zwei Stunden.',
    'Etwa 60 g pro Stunde reichen.', 'Die Runde hat 40 km.', 'Gute Frage, Alex.', 'Das steht im Paket.', '**Locker** fahren.', 'Locker fahren 🙂', 'Eins. Zwei. Drei.', 'x'.repeat(221), 'Bei Knieschmerzen lieber pausieren.', 'Frag deinen Arzt.']
    .forEach(t => eq(cwAnt(a, t), '', 'abgelehnt: ' + t));
  /* Ruhetag nicht kleinreden (CO_KI_RT nur, wenn die Frage einen Ruhetag betrifft; heute Mo ist Ruhetag) */
  eq(cwAnt(a, 'Eine kleine Runde schadet nicht.', {frage:'Warum ist heute Ruhetag?'}), '', 'Ruhetag');
  eq(cwAnt(a, 'Eine kleine Runde schadet nicht.', {frage:'Darf ich heute fahren?'}), '', 'heute ist Ruhetag');
  eq(cwAnt(a, 'Eine kleine Runde schadet nicht.', {frage:'Was bringt Sweet Spot?'}), 'Eine kleine Runde schadet nicht.', 'kein Ruhetag in der Frage');
  eq(cwAnt(a, 'Dazu kann ich hier nichts sagen. Schau in die Einheit.', {ablehnen:true}), '', 'ablehnen: höchstens ein Satz');
  a.noErrors();
});

test('Aktion antwort: Plan bleibt, Verpflegung fest (F3), ablehnen und Ersatztext (F6), Englisch', async () => {
  const a = await cwApp(), p0 = a.$('JSON.stringify(S.plan)');
  let r = cwP(a, cwQ('plan', 'Der Long Ride am Sonntag dauert 180 Minuten.')); eq([r.ok, r.typ, r.thema, r.quelle, r.grund], [false, 'antwort', 'plan', 'ki', 'Der Long Ride am Sonntag dauert 180 Minuten.']); ok(!r.ex && !r.gegen && !r.sig, 'nichts zum Übernehmen');
  r = cwP(a, cwQ('wissen', 'Sweet Spot liegt bei 90 % FTP.')); eq([r.quelle, r.grund], ['ersatz', 'Da bin ich mir nicht sicher. Frag mich gern zu deinem Plan, deinen Einheiten oder deiner Fitness.']);
  r = cwP(a, cwQ('verpflegung', 'Iss 120 g pro Stunde.')); eq(r.quelle, 'verpflegung'); ok(/^Bei Fahrten über etwa 90 Minuten ab der ersten Stunde 30–60 g Kohlenhydrate pro Stunde, bei mehr als 2,5 Stunden bis 90 g/.test(r.grund) && !/120/.test(r.grund), 'fester Text statt KI: ' + r.grund);
  r = cwP(a, cwQ('verpflegung', 'Die App zeigt dir die Regel.')); eq(r.quelle, 'verpflegung', 'auch bei harmlosem KI-Satz fester Text');
  r = cwP(a, cwQ('ablehnen', 'Dafür fehlen mir hier die Werte, die Beschreibung der Einheit hilft dir weiter.')); eq([r.quelle, r.thema], ['ki', 'ablehnen']);
  r = cwP(a, cwQ('ablehnen', 'Koffein kann ich dir nicht empfehlen.')); eq(r.quelle, 'ersatz', 'ablehnen mit Inhalt: Ersatztext');
  /* Plan-Gründe aus coWuPruef laufen nicht: auch im ruhigen Modus und bei W11 bleibt eine Antwort eine Antwort */
  a.$("coRule = () => ({id:'R0v', kn:null, calm:true})"); r = cwP(a, cwQ('plan', 'Der Long Ride am Sonntag dauert 180 Minuten.')); eq([r.typ, r.quelle], ['antwort', 'ki']);
  eq(a.$('JSON.stringify(S.plan)'), p0, 'Plan unverändert');
  a.$("S.lang = 'en'"); r = cwP(a, cwQ('verpflegung', 'x')); ok(/^On rides longer than about 90 minutes, take 30–60 g of carbohydrates per hour/.test(r.grund), r.grund);
  r = cwP(a, cwQ('plan', 'Take 200 watts.')); eq(r.grund, "I'm not sure about that one. Feel free to ask me about your plan, your sessions or your fitness.");
  /* ältere Antwortform ohne thema bleibt lesbar */
  a.$("S.lang = 'de'"); r = cwP(a, (({thema, ...x}) => x)(cwA('keine', '', '', 0, 'Dafür passt nichts.'))); eq([r.ok, r.grund], [false, 'Dafür passt nichts.']);
  a.noErrors();
});

test('Frage auf der Karte: ruhige Box mit „Neue Frage“, kein Vorschlag, zählt zu den 3 Anfragen, nicht für W11; Hinweistext', async () => {
  const a = await cwApp(), Q = {'Warum ist morgen so hart?':cwQ('plan', 'Am Dienstag steht VO2max an, danach folgt ein lockerer Mittwoch.'), 'Was soll ich beim Long Ride essen?':cwQ('verpflegung', 'Iss 100 g pro Stunde.'),
    'Welche Wattzahl heute?':cwQ('ablehnen', 'Nimm 250 Watt.')};
  const f = cwFake(a, b => ({status:200, body:Q[b.wunsch] || cwQ('wissen', 'Grundlage baut Ausdauer auf.')})); a.page(null); a.$('bkUndo = null');
  a.w.coWuAuf(); ok(/Gesundheitliches bitte über „Wie geht es dir heute\?“/.test(a.text()) && !/Frag zu deinem Plan oder lass ihn anpassen/.test(a.text()), 'kurzer Hinweistext unter dem Feld');
  const p0 = a.$('JSON.stringify(S.plan)');
  await cwSend(a, 'Warum ist morgen so hart?'); eq(a.$('coWuSt.st'), 'antwort'); let t = a.text();
  ok(/Alex, am Dienstag steht VO2max an/.test(t) && /Warum ist morgen so hart\?/.test(t) && /Neue Frage/.test(t), t.slice(0, 500)); ok(!/Das würde ich so nicht ändern|Übernehmen|Verwerfen/.test(t), 'kein Vorschlag, keine Ablehnung');
  const h = a.w.document.getElementById('fx-cowu').innerHTML; ok(!/<button(?![^>]*min-(height|width):44px)/.test(h), 'Tippflächen 44 pt'); ok((h.match(/<svg/g) || []).length >= 2, 'Symbol als SVG');
  eq(a.$('JSON.stringify(S.plan)'), p0, 'Plan unverändert'); ok(!a.$('bkUndo'), 'kein Schnappschuss'); eq(a.$('S.coach.wu.acc.length'), 0, 'zählt nicht für W11'); eq(a.$('S.coach.wu.n'), 1, 'zählt zu den Anfragen');
  eq(Object.keys(f.log.filter(x => x.u === '/api/coach-wunsch').pop().b), ['v', 'sprache', 'heute', 'wunsch', 'tage', 'akt2', 'wis'], 'Paket unverändert (F54 Teil 2: akt2; F74: wis; events nur bei Termin-Fragen)');
  a.w.coWuDrop(); eq(a.$('coWuSt.st'), 'leer');
  await cwSend(a, 'Was soll ich beim Long Ride essen?'); t = a.text(); ok(/30–60 g Kohlenhydrate pro Stunde/.test(t) && !/100 g/.test(t), 'Verpflegung: fester Text');
  await cwSend(a, 'Welche Wattzahl heute?'); t = a.text(); ok(/Da bin ich mir nicht sicher/.test(t) && !/250/.test(t), 'ablehnen ohne Wert: Ersatztext'); ok(a.$('S.coach.kiErr["wu-antwort"]') == null, 'ablehnen zählt nicht als Fehler');
  eq([a.$('S.coach.wu.n'), a.$('S.coach.wu.r')], [2, 3], 'F44: Ersatztext zählt nicht'); a.$('S.coach.wu.n = CO_WU_N'); await cwSend(a, 'Noch eine Frage'); eq(f.n(), 3, 'Woche voll: Anfrage geht nicht raus'); ok(/keine Fragen mehr frei/.test(a.text()));
  /* nach einer Antwort lässt sich am selben Tag ein Vorschlag übernehmen (W11 unberührt) */
  const b = await cwApp(); cwFake(b, (x, k) => ({status:200, body:k === 1 ? cwQ('wissen', 'Sweet Spot ist lang, gleichmäßig und knapp unter der Schwelle. Sweet Spot wird hier 90 % FTP.') : cwA('tauschen', 'diese:Di', 'diese:Do', 0, 'Tausch.')})); b.page(null);
  await cwSend(b, 'Wie fühlt sich Sweet Spot an?'); ok(/Da bin ich mir nicht sicher/.test(b.text()), 'Ersatztext'); ok(b.$('S.coach.kiErr["wu-antwort"]') >= 1, 'durchgefallene Antwort protokolliert');
  await cwSend(b, 'Dienstag und Donnerstag tauschen'); eq(b.$('coWuSt.st'), 'vorschlag'); b.w.coWuTake(0); eq(b.$('S.plan[1].n'), 'Sweet Spot 3×12', 'Vorschlag übernommen');
  a.noErrors(); b.noErrors();
});

/* ---------- Server: lib/coach-wunsch.mjs ---------- */
const cwPk = o => ({v:'w1', sprache:'de', heute:'Mo', wunsch:'Morgen habe ich nur 45 Minuten', tage:[{wd:'Mo', woche:'diese', art:'ruhetag', min:0, titel:'Ruhetag', erledigt:false, gesperrt:false}, {wd:'Di', woche:'diese', art:'hart', min:70, titel:'VO2max 5×4', erledigt:false, gesperrt:false}], ...(o || {})});
const CW_OK = {aktion:'kuerzen', tag:'diese:Di', nach:'keiner', minuten:45, thema:'plan', grund:'Kürzer, der Kern bleibt.'};
let cwDev = 0, cwIp = 0;
function cwReq(o){
  const h = new Headers({origin:'https://app.example', 'content-type':'application/json'});
  if (o.team !== null) h.set('x-coach-team', o.team || 'Rot-Weiss-2027'); h.set('x-coach-geraet', o.id || 'wunsch-' + String(++cwDev).padStart(16, '0'));
  const body = typeof o.body === 'string' ? o.body : JSON.stringify(o.body || cwPk());
  return {method:'POST', url:'https://app.example/api/coach-wunsch', headers:h, text:async () => body};
}
function cwStore(){ const m = new Map(); return {m, get:async k => m.has(k) ? JSON.parse(m.get(k)) : null, set:async (k, v) => { m.set(k, JSON.stringify(v)); }}; }
async function cwCall(K, deps, o){ const r = await K.kiWuAnfrage(cwReq(o || {}), {ip:'10.4.' + (++cwIp % 250) + '.1'}, deps); return {s:r.status, j:await r.json()}; }

test('lib/coach-wunsch.mjs: Whitelist kiWuPaket, Formprüfung kiWuAntwort, Schema', async () => {
  const K = await cwLib('coach-wunsch');
  eq(K.kiWuPaket(cwPk()), cwPk(), 'gültiges Paket bleibt');
  const x = K.kiWuPaket(cwPk({name:'Alex', datum:'2026-11-09', ftp:231, tage:[{...cwPk().tage[1], datum:'2026-11-16', ftp:231}]})); ok(x && !/Alex|2026|231/.test(JSON.stringify(x)), 'fremde Felder fallen weg');
  [{v:3}, {v:'w1', sprache:'fr'}, {heute:'Montag'}, {wunsch:''}, {tage:[]}, {tage:Array(15).fill(cwPk().tage[0])}, {tage:[{...cwPk().tage[0], art:'super'}]}, {tage:[{...cwPk().tage[0], min:45.5}]}, {tage:[{...cwPk().tage[0], woche:'uebernaechste'}]}, {tage:['x']}]
    .forEach(o => eq(K.kiWuPaket(cwPk(o)), undefined, 'abgelehnt: ' + JSON.stringify(o).slice(0, 60)));
  eq(K.kiWuPaket(cwPk({wunsch:'x'.repeat(400)})).wunsch.length, 300, 'Wunsch gekürzt (F65)');
  eq(K.kiWuAntwort(CW_OK), CW_OK); eq(K.kiWuAntwort({...CW_OK, grund:'g'.repeat(400)}).grund.length, 300);
  [{...CW_OK, extra:1}, {...CW_OK, aktion:'haerter'}, {...CW_OK, thema:'gesundheit'}, (({thema, ...x}) => x)(CW_OK), {...CW_OK, tag:'Di'}, {...CW_OK, minuten:45.5}, {...CW_OK, minuten:-5}, {...CW_OK, minuten:700}, {...CW_OK, grund:3}, {spruch:'x'}].forEach(a => eq(K.kiWuAntwort(a), undefined, 'Form: ' + JSON.stringify(a).slice(0, 60)));
  eq(K.KI_WU_SCHEMA.required, ['aktion', 'tag', 'nach', 'minuten', 'thema', 'grund', 'funktion', 'optionen']); eq(K.KI_WU_SCHEMA.properties.thema.enum, ['plan', 'wissen', 'verpflegung', 'ablehnen', 'fitness']); ok(K.KI_WU_AKTIONEN.includes('antwort'), 'Aktion antwort');
  eq(K.kiWuAntwort({...CW_OK, aktion:'antwort', thema:'wissen'}).thema, 'wissen'); eq(K.KI_WU_SCHEMA.additionalProperties, false); eq(K.KI_WU_SCHEMA.properties.aktion.enum, K.KI_WU_AKTIONEN);
  ok(K.KI_WU_AKTIONEN.includes('verlaengern') && K.KI_WU_AKTIONEN.includes('zusatz'), 'Aktionen für mehr Zeit in Zone 2 (V1, V6)'); eq(K.kiWuAntwort({...CW_OK, aktion:'verlaengern', tag:'naechste:Do'}).aktion, 'verlaengern');
  ok(!K.KI_WU_AKTIONEN.some(a => /haerter|streichen|nachhol/.test(a)), 'keine Aktion für härter, streichen, nachholen');
  const a = await cwApp(); eq(a.$('JSON.stringify(CO_WU_AKT)'), JSON.stringify([...K.KI_WU_AKTIONEN, ...K.KI_WU_AKT2]), 'App und Server: gleiche Aktionen (F54 Teil 2: neue nur mit akt2)'); eq(a.$('JSON.stringify(CO_WU_TAGE)'), JSON.stringify(K.KI_WU_TAGE), 'gleiche Tage'); eq(a.$('JSON.stringify(CO_WU_THEMEN)'), JSON.stringify(K.KI_WU_THEMEN), 'gleiche Themen');
  eq(K.kiWuPaket(JSON.parse(a.$(`JSON.stringify(coWuPaket('Mittwoch geht gar nicht'))`))).tage.length, 14, 'Paket der App besteht die Whitelist'); a.noErrors();
});

test('/api/coach-wunsch: Anfrage an die KI mit eigenem Prompt und Schema, Herkunft, Pro-Code, 200 je Gerät und Woche, Budget gemeinsam mit dem Spruch; F40 unverändert', async () => {
  const K = await cwLib('coach-wunsch'), C = await cwLib('coach'), {KI_WU_PROMPT} = await cwLib('coach-wunsch-prompt'), {KI_PROMPT} = await cwLib('coach-prompt'), st = cwStore(); let sent = [];
  const ok200 = {stop_reason:'end_turn', content:[{type:'thinking', thinking:'…'}, {type:'text', text:JSON.stringify(CW_OK)}], usage:{input_tokens:2500, output_tokens:150}};
  const deps = {store:st, env:{team:'Rot-Weiss-2027', key:'sk-test', budget:''}, now:Date.parse('2026-11-27T06:00:00Z'), fetch:async (u, o) => { sent.push({u, o, b:JSON.parse(o.body)}); return cwResp(ok200); }};
  let r = await cwCall(K, deps, {body:cwPk({name:'Alex', datum:'2026-11-09'})}); eq(r, {s:200, j:CW_OK}, 'Antwort nur mit den sechs Feldern');
  const b = sent[0].b; eq(sent[0].u, 'https://api.anthropic.com/v1/messages'); eq([b.model, b.max_tokens, b.output_config.effort], ['claude-opus-5-5', 4000, 'medium'], 'Modell wie F40');
  eq(b.system, [{type:'text', text:KI_WU_PROMPT, cache_control:{type:'ephemeral'}}], 'eigener Prompt (F54: als Block mit Cache-Haltepunkt)'); eq(b.output_config.format, {type:'json_schema', schema:K.KI_WU_SCHEMA}, 'eigenes Schema');
  ok(!/Alex|2026-11-09|Rot-Weiss|wunsch-0/.test(JSON.stringify(b)), 'kein Name, kein Datum, kein Pro-Code, keine Kennung an die KI');
  eq(JSON.parse(st.m.get('tokens-2026-11')).tokens, 3250, 'gemeinsamer Monatszähler: 2500 + 5 × 150');
  eq((await cwCall(K, deps, {team:'falsch'})).s, 403); eq((await cwCall(K, deps, {body:{...cwPk(), v:3}})).s, 400, 'nur Paket w1 und w2');
  eq((await cwCall(K, {...deps, fetch:async () => cwResp({...ok200, content:[{type:'text', text:JSON.stringify({...CW_OK, aktion:'haerter'})}]})})).j, {error:'ki', grund:'format'}, 'unbekannte Aktion: format');
  const id = 'wunsch-fest-000000000001'; const n0 = sent.length;
  /* F44: harte Grenze am Server 200 je Gerät und Kalenderwoche (die App zählt nur verwertbare Antworten gegen 100); 27.11.2026 ist ein Freitag */
  eq([K.KI_WU_N, K.KI_WU_MAXN], [100, 200]); for (let k = 0; k < 200; k++) { const s = (await cwCall(K, deps, {id})).s; if (s !== 200) eq(s, 200, 'Anfrage ' + (k + 1)); } { const g = await cwCall(K, deps, {id}); eq([g.s, g.j.error], [429, 'rate'], '201. Anfrage in der Woche'); }
  eq((await cwCall(K, {...deps, now:Date.parse('2026-11-29T23:59:00Z')}, {id})).s, 429, 'Sonntag derselben Woche: weiter Grenze'); eq((await cwCall(K, {...deps, now:Date.parse('2026-11-30T00:01:00Z')}, {id})).s, 200, 'Montag (UTC): wieder frei'); eq(sent.length, n0 + 201);
  eq(['2026-11-29T23:59:00Z', '2026-11-30T00:00:00Z', '2027-01-01T12:00:00Z'].map(t => C.kiMontag(Date.parse(t))), ['2026-11-23', '2026-11-30', '2026-12-28'], 'UTC-Montag, auch über den Jahreswechsel');
  /* Budget gemeinsam: Spruch und Wunsch zählen auf denselben Zähler, voll → beide 503 ohne KI-Aufruf */
  const st2 = cwStore(); st2.m.set('tokens-2026-11', JSON.stringify({tokens:5000})); const d2 = {...deps, store:st2, env:{...deps.env, budget:'5000'}}; const n1 = sent.length;
  eq((await cwCall(K, d2)).s, 503); eq(sent.length, n1, 'Budget erreicht: kein KI-Aufruf');
  /* F40: Spruch-Weg unverändert (Standard-Schema und -Prompt) */
  eq(C.kiBody({v:3}).output_config.format.schema, C.KI_ANTWORT_SCHEMA); eq(C.kiBody({v:3}).system, [{type:'text', text:KI_PROMPT, cache_control:{type:'ephemeral'}}]);
  eq(C.kiBody({v:3}, null, K.KI_WU_SCHEMA).output_config.format.schema, K.KI_WU_SCHEMA, 'Schema als Parameter');
  const fn = await (await fetch('../netlify/functions/coach-wunsch.mjs', {cache:'no-store'})).text(); ok(/path:'\/api\/coach-wunsch'/.test(fn) && /kiSpeicher\(\)/.test(fn), 'Funktion /api/coach-wunsch mit gemeinsamem Budget-Speicher');
});

test('Prompt und Probeskript: Prompt ohne Backticks, Backslashes, Dollar-Klammer; Probe liest Prompt, Modell und Schema aus den Quellen, Schlüssel nur aus der Umgebung', async () => {
  const K = await cwLib('coach-wunsch'), {KI_WU_PROMPT} = await cwLib('coach-wunsch-prompt');
  ok(!/[`\\]|\$\{/.test(KI_WU_PROMPT), 'Prompt lesbar für das Probeskript'); ok(K.KI_WU_AKTIONEN.every(a => KI_WU_PROMPT.includes(a)), 'alle Aktionen im Prompt');
  ok(/Nie härter und nie zusätzlich hart/.test(KI_WU_PROMPT) && /Rate nie selbst zu mehr/.test(KI_WU_PROMPT) && /Fitness-Check nie streichen/.test(KI_WU_PROMPT), 'Grundsatz im Prompt');
  ok(/"aktion":"verlaengern","tag":"naechste:Do"/.test(KI_WU_PROMPT) && /"aktion":"zusatz"/.test(KI_WU_PROMPT) && !/Wünsche nach mehr Training sind keine/.test(KI_WU_PROMPT), 'Wunsch nach mehr: verlaengern bzw. zusatz statt keine');
  ok(K.KI_WU_THEMEN.every(t => KI_WU_PROMPT.includes(t)) && /Eine Antwort erklärt, sie ändert nichts/.test(KI_WU_PROMPT) && /"aktion":"antwort"/.test(KI_WU_PROMPT), 'Fragen mit Themen und Beispielen im Prompt');
  [...KI_WU_PROMPT.matchAll(/(\{"aktion".*\})/g)].filter(m => !m[1].includes("…")).forEach(m => ok(K.kiWuAntwort(JSON.parse(m[1])), 'Beispiel in Antwortform: ' + m[1].slice(0, 60)));
  const py = await (await fetch('../tools/coach-probe.py', {cache:'no-store'})).text();
  eq(JSON.parse(py.match(/SCHEMA_WU = json\.loads\('''(.*)'''\)/)[1]), K.KI_WU_SCHEMA, 'Probeskript: gleiche Antwortform');
  ok(/coach-wunsch-prompt\.mjs/.test(py) && /KI_WU_PROMPT/.test(py) && /'--wunsch' in args/.test(py) && /antworten-wunsch\.json/.test(py) && /attrappe_wu/.test(py), 'Probeskript: --wunsch mit Prompt aus der Quelle und Attrappe');
  ok(/os\.environ\.get\('ANTHROPIC_API_KEY'/.test(py) && !/print\([^)]*key\b/.test(py), 'Schlüssel nur aus der Umgebung, nie ausgegeben');
  const sv = await (await fetch('serve.py', {cache:'no-store'})).text(); ok(/pakete\(\?:-wunsch\)\?/.test(sv), 'Testserver nimmt die Wunsch-Probedateien an');
});

/* ---------- F41: Übungsfolge auf Frage (U1–U5), lokal erkannt, nichts gesendet ---------- */
const cwFo = (a, t) => JSON.parse(a.$(`JSON.stringify(coFoErk(${JSON.stringify(t)}))`));
const cwFoIds = (a, b, len, dyn) => a.$(`coFoBau('${b}', '${len}', ${!!dyn}).ex.map(x => x[0]).join(',')`);

test('Übungsfolge U1: feste Folgen aus vorhandenen Übungen, Dosis wie MOB, Laufzeit kurz 5 und lang 10 Min. (sqMin), keine ausgeschlossenen Übungen', async () => {
  const a = await cwApp();
  const R = JSON.parse(a.$(`JSON.stringify(Object.keys(CO_FO_B).flatMap(b => ['k', 'l'].map(len => { const f = coFoBau(b, len, false); return {b, len, m:f.m, ids:f.ex.map(x => x[0]), ok:f.ex.every(([id, , d]) => EXI[id] && EXP[id] && !/×/.test(d) && !sqDose(d, id).dflt)}; })))`));
  R.forEach(r => { eq(r.m, r.len === 'l' ? 10 : 5, `${r.b} ${r.len}: Minuten`); ok(r.ok, `${r.b} ${r.len}: vorhandene Übungen, Dosis lesbar, keine „2 ×“`); ok(!r.ids.some(id => ['dislocate', 'couch', 'pigeon'].includes(id)), `${r.b} ${r.len}: ohne dislocate/couch/pigeon`); });
  eq(cwFoIds(a, 'nacken', 'k'), 'chintuck,neck,thread,doorpec'); eq(cwFoIds(a, 'bws', 'k'), 'catcow,tspine,thread,openbook');
  eq(cwFoIds(a, 'haende', 'l'), 'wrist,catcow,chintuck,tspine,thread,openbook,doorpec,child', 'Hände lang: schulter-lang mit wrist zuerst');
  eq(a.$(`coFoBau('nacken', 'k', false).ex.map(x => x[2]).join('|')`), '10 Wiederholungen|5 pro Seite|6 pro Seite|30 Sek. pro Seite');
  eq(cwFoIds(a, 'ganzkoerper', 'k'), a.$(`MOB_RT.pre.v[0].map(x => x[0]).join(',')`), 'Ganzkörper kurz: MOB_RT.pre, nächste Variante');
  eq(cwFoIds(a, 'ganzkoerper', 'l'), a.$(`MOB_RT.post.v[0].map(x => x[0]).join(',')`), 'Ganzkörper lang: MOB_RT.post ohne Varianten mit couch/pigeon');
  a.$('S.mobRot = {pre:0}'); eq(cwFoIds(a, 'ganzkoerper', 'k'), a.$(`MOB_RT.pre.v[1].map(x => x[0]).join(',')`), 'Variante rückt weiter wie rtOpen');
  a.noErrors();
});

test('Übungsfolge U1a: eigene dynamische Listen vor der Fahrt, vor harter Einheit, bei Muskelkater; Tausch nur als Rückfall', async () => {
  const a = await cwApp();
  eq(cwFoIds(a, 'nacken', 'k', true), 'chintuck,neck,tspine,thread', 'nacken kurz dynamisch');
  eq(cwFoIds(a, 'nacken', 'l', true), 'catcow,chintuck,neck,tspine,thread,openbook,wgs', 'nacken lang dynamisch');
  eq(cwFoIds(a, 'hintere_kette', 'k', true), 'legswing,hamfloss,wgs,calfwall', 'hintere Kette kurz: keine Übung entfällt mehr');
  eq(cwFoIds(a, 'huefte', 'k', true), 'legswing,hipcar,hip9090,lungetw');
  eq(cwFoIds(a, 'haende', 'l', true), 'wrist,' + cwFoIds(a, 'schulter', 'l', true), 'Hände lang: wrist und schulter dynamisch lang');
  eq(a.$(`coFoBau('haende', 'k', true).ex[0].join('|')`), 'wrist|Unterarm- und Handgelenkdehnung|30 Sek.', 'wrist bleibt');
  a.$('S.mobRot = {pre:0, post:1}'); const rot = a.$('JSON.stringify(S.mobRot)');
  eq(cwFoIds(a, 'ganzkoerper', 'k', true), a.$(`MOB_RT.pre.v[1].map(x => x[0]).join(',')`), 'ganzkoerper kurz: MOB_RT.pre mit Variante');
  eq(cwFoIds(a, 'ganzkoerper', 'l', true), 'catcow,legswing,hipcar,lungetw,wgs,hip9090,hamfloss,tspine,thread', 'ganzkoerper lang: feste Liste');
  eq(a.$(`coFoBau('ganzkoerper', 'l', true).v`), null, 'ohne Variante'); eq(a.$('JSON.stringify(S.mobRot)'), rot, 'S.mobRot unverändert');
  const hold = ['hipflex', 'ham', 'fig4', 'doorpec', 'child', 'sphinx', 'squathold', 'couch', 'pigeon', 'seatfig4', 'dislocate'];
  /* Laufzeit bei 5, 10 und 20 s Übergang: kurz 5, lang 10 (sqMin); nur vorhandene Übungen, Dosis lesbar, nichts gehalten außer wrist */
  for (const tr of [5, 10, 20]) {
    a.$(`S.sqCfg = {...(S.sqCfg || {}), tr:${tr}}`);
    const R = JSON.parse(a.$(`JSON.stringify(Object.keys(CO_FO_B).flatMap(b => ['k', 'l'].map(len => { const f = coFoBau(b, len, true); return {b, len, m:f.m, ids:f.ex.map(x => x[0]), ok:f.ex.every(([id, , d]) => EXI[id] && EXP[id] && !/×/.test(d) && !sqDose(d, id).dflt)}; })))`));
    R.forEach(r => { eq(r.m, r.len === 'l' ? 10 : 5, `${r.b} ${r.len} dynamisch, Übergang ${tr} s: Minuten`); ok(r.ok, `${r.b} ${r.len}: Dosis lesbar`); ok(!r.ids.some(id => hold.includes(id)), `${r.b} ${r.len}: keine Halteübung`); });
  }
  a.$('S.sqCfg = {}'); eq(a.$(`coFoBau('nacken', 'k', false).ex.map(x => x[0]).join(',')`), 'chintuck,neck,thread,doorpec', 'ruhig unverändert');
  /* Wann: Satz, heute harte Einheit (nicht erledigt), Muskelkater; „nach der Fahrt“ ruhig */
  eq(cwFo(a, 'Nacken verspannt').dyn, false, 'Montag Ruhetag: ruhig');
  eq(cwFo(a, 'Nacken verspannt, gleich fahre ich los').dyn, true); eq(cwFo(a, 'stiff hips, quick warm up?').dyn, true);
  eq(cwFo(a, 'Muskelkater in den Waden').dyn, true, 'Muskelkater: dynamisch');
  a.$("S.plan[0] = {...D('vo2', 'VO2max 5×4', 70, 106, 118, '', 'x', 'y')}");
  eq(cwFo(a, 'Nacken verspannt').dyn, true, 'heute harte Einheit offen: dynamisch'); eq(cwFo(a, 'Nacken verspannt nach der harten Fahrt').dyn, false, 'nach der Fahrt: ruhig');
  a.$('S.done[0] = true'); eq(cwFo(a, 'Nacken verspannt').dyn, false, 'harte Einheit erledigt: ruhig');
  a.noErrors();
});

test('Übungsfolge U2: Bereich und Anlass erkannt, Stoppwörter, Knie, Brust, Befinden krank/verletzt; ohne Anlasswort wie bisher', async () => {
  const a = await cwApp(), b = t => (cwFo(a, t) || {}).b, gs = t => { const r = a.$(`coWuGesund(${JSON.stringify(t)}, !!coFoErk(${JSON.stringify(t)}))`); return r ? r.g : null; };
  [['Mobilitätsroutine für die BWS', 'bws'], ['Mein oberer Rücken ist verspannt', 'bws'], ['Rücken oben steif', 'bws'], ['Mein Rücken ist steif', 'lws'], ['unterer Rücken fest', 'lws'], ['Nackenverspannung', 'nacken'],
    ['Hüftbeuger dehnen', 'huefte'], ['Oberschenkelrückseite steif', 'hintere_kette'], ['Waden fest', 'waden'], ['Handgelenke steif vom Lenker', 'haende'], ['Nacken und Schultern verspannt', 'ganzkoerper'],
    ['überall verspannt', 'ganzkoerper'], ['tight hamstrings', 'hintere_kette'], ['my lower back is stiff', 'lws'], ['tight calves', 'waden'], ['stiff shoulders', 'schulter']].forEach(([t, x]) => eq(b(t), x, t));
  eq(cwFo(a, 'Hüfte fühlt sich fest an nach der langen Fahrt, gern 10 Minuten').len, 'l'); eq(cwFo(a, 'Nacken verspannt, 5 Minuten').len, 'k'); eq(cwFo(a, 'Nacken lockern, 15 min').len, 'l', 'auf 10 gesetzt');
  eq(cwFo(a, 'Morgen habe ich nur 45 Minuten'), null, 'Planwunsch ohne Anlasswort');
  ['Mobilitätsroutine für die BWS', 'Mein oberer Rücken ist verspannt', 'Mein Nacken ist verspannt', 'Schulter steif', 'Hüfte fest'].forEach(t => eq(gs(t), null, 'frei: ' + t));
  [['Mein Rücken tut weh', 'schmerz'], ['Rückenschmerzen', 'schmerz'], ['Mein Rücken', 'schmerz'], ['Nacken seit Wochen verspannt', 'schmerz'], ['Knie fühlt sich steif an', 'schmerz'], ['Brust fühlt sich fest an', 'warn'],
    ['chest feels tight', 'warn'], ['Hüfte steif nach Sturz', 'schmerz'], ['Nacken verspannt, es strahlt in den Arm', 'schmerz'], ['Schulter steif, Finger kribbeln', 'schmerz'], ['stiff neck and pins and needles', 'schmerz'],
    ['My lower back is tight and the pain shoots down my leg', 'schmerz'], ['Nacken verspannt und mir ist schwindelig', 'warn'], ['Rücken steif nach der OP', 'sonst'], ['Nacken verspannt, Kopfschmerzen', 'sonst']].forEach(([t, g]) => eq(gs(t), g, 'gesperrt: ' + t));
  eq(gs('Brustwirbelsäule steif'), null, 'brustwirbel ist kein Warnzeichen'); eq(a.$(`coWuGesund('Brustwirbelsäule')`), null);
  /* Befinden krank/verletzt: keine Folge, Ruhetag-Text */
  const f = cwFake(a); a.$("S.plan[0] = {...S.plan[0], feel:'inj'}"); a.page(null); await cwSend(a, 'Mein Nacken ist verspannt');
  eq(f.n(), 0); eq(a.$('coWuSt.st'), 'foSperre'); ok(/keine Übungen, die die schmerzende Stelle belasten/.test(a.text()), 'Ruhetag-Text'); ok(!/Folge starten/.test(a.text()));
  a.noErrors();
});

test('Übungsfolge: Karte mit Titel, Liste, Pflichtsatz, Länger/Kürzer; nichts gesendet, keine Anfrage verbraucht, auch offline; Start ruft den Ablauf, Plan bleibt', async () => {
  const a = await cwApp(), f = cwFake(a); a.page(null); const p0 = a.$('JSON.stringify(S.plan)'), n0 = a.$('coWuTag().n');
  await cwSend(a, 'Mein Nacken ist verspannt');
  eq(f.n(), 0, 'nichts gesendet'); eq(a.$('coWuTag().n'), n0, 'keine der 3 Anfragen verbraucht'); eq(a.$('coWuSt.st'), 'folge');
  let t = a.text(); ok(/Übungsfolge: Nacken, etwa 5 Minuten/.test(t), 'Titel: ' + t.slice(0, 200)); ok(t.includes(a.$('CO_FO_PF')), 'Pflichtsatz U3'); ok(/Folge starten/.test(t) && /Länger \(10 Min\.\)/.test(t) && /Neue Frage/.test(t));
  ok(/Kinn zurück/.test(t) && /Brustdehnung im Türrahmen/.test(t), 'Übungsnamen');
  const hh = a.w.document.getElementById('fx-cowu').innerHTML; ok((hh.match(/<button/g) || []).length >= 4 && !/<button(?![^>]*min-(height|width):44px)/.test(hh) && /<svg/.test(hh), 'Tippflächen 44 pt, SVG');
  a.w.coFoLen(); t = a.text(); ok(/etwa 10 Minuten/.test(t) && /Kürzer \(5 Min\.\)/.test(t), 'lang');
  a.w.coFoStart(); eq(a.$('sq && sq.view'), 'start', 'Ablauf geöffnet'); eq(a.$('sq.se.items.map(x => x.id).join()'), 'chintuck,neck,tspine,thread,openbook,doorpec,child');
  eq(a.$('sq.se.n'), 'Übungsfolge: Nacken'); ok(a.text().includes(a.$('CO_FO_PF')), 'Pflichtsatz auch auf dem Startbild'); eq(a.$('JSON.stringify(S.plan)'), p0, 'Plan unverändert');
  eq(a.$('(S.coach.wu.acc || []).length'), 0, 'zählt nicht für W11'); a.w.sqClose();
  /* offline: trotzdem lokal */
  const b = await cwApp(), g = cwFake(b); b.page(null); Object.defineProperty(b.w.navigator, 'onLine', {get:() => false, configurable:true});
  await cwSend(b, 'Mobilitätsroutine für die BWS'); eq(g.n(), 0); eq(b.$('coWuSt.st'), 'folge', 'offline lokal');
  /* Körperempfinden ohne Bereich: nicht gesendet, Rückfrage mit Ganzkörper */
  const c = await cwApp(), h = cwFake(c); c.page(null); await cwSend(c, 'Ich bin total verspannt'); eq(h.n(), 0); eq(c.$('coWuSt.st'), 'foBereich'); c.w.coFoGanz(); eq(c.$('coWuSt.fo.b'), 'ganzkoerper');
  /* ohne Anlasswort weiter an die KI */
  await cwSend(c, 'Morgen habe ich nur 45 Minuten'); eq(h.n(), 1, 'Planwunsch geht an die KI');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Übungsfolge U4: Zähler je Bereich, 3 Tage in 14 → Zusatzsatz; nur Datum und Bereich, höchstens 14 Tage; alte Daten ohne Zähler laden', async () => {
  const a = await cwApp(); cwFake(a); a.page(null);
  a.$(`S.coach.fo = [{d:iso(-20), b:'nacken'}, {d:iso(-13), b:'nacken'}, {d:iso(-3), b:'schulter'}, {d:'x', b:'nacken'}, null]`);
  await cwSend(a, 'Mein Nacken ist verspannt'); ok(!a.text().includes(a.$('CO_FO_OFT')), 'zwei Tage: kein Zusatz');
  eq(a.$('JSON.stringify(S.coach.fo)'), JSON.stringify([{d:a.$('iso(-13)'), b:'nacken'}, {d:a.$('iso(-3)'), b:'schulter'}, {d:a.$('iso(0)'), b:'nacken'}]), 'nur Datum und Bereich, höchstens 14 Tage');
  await cwSend(a, 'Nacken verspannt'); eq(a.$('S.coach.fo.length'), 3, 'je Tag und Bereich einmal');
  a.$(`S.coach.fo.push({d:iso(-6), b:'nacken'})`); await cwSend(a, 'Nacken steif'); ok(a.text().includes(a.$('CO_FO_OFT')), 'drei Tage in 14: Zusatz'); ok(/Folge starten/.test(a.text()), 'Folge bleibt');
  const b = await cwApp(); cwFake(b); b.$('delete S.coach.fo; S.coach.fo = 5'); b.page(null); await cwSend(b, 'Waden fest'); eq(b.$('coWuSt.st'), 'folge'); eq(b.$('S.coach.fo.length'), 1, 'kaputter Altwert ersetzt');
  a.noErrors(); b.noErrors();
});

test('Übungsfolge U5: die sechs Probesätze', async () => {
  const a = await cwApp(), f = cwFake(a); a.page(null);
  const run = async t => { await cwSend(a, t); const st = JSON.parse(a.$('JSON.stringify(coWuSt)')); const fo = st.fo ? JSON.parse(a.$(`JSON.stringify(coFoBau('${st.fo.b}', '${st.fo.len}', ${st.fo.dyn}))`)) : null; return {st, fo, ids:fo ? fo.ex.map(x => x[0]).join(',') : ''}; };
  let r = await run('Mobilitätsroutine für die BWS'); eq([r.st.st, r.fo.b, r.fo.len, r.fo.dyn, r.ids], ['folge', 'bws', 'k', false, 'catcow,tspine,thread,openbook']);
  r = await run('Mein oberer Rücken ist verspannt'); eq([r.st.st, r.fo.b, r.fo.len, r.fo.dyn], ['folge', 'bws', 'k', false]);
  r = await run('Hüfte fühlt sich fest an nach der langen Fahrt, gern 10 Minuten'); eq([r.st.st, r.fo.b, r.fo.len, r.fo.dyn], ['folge', 'huefte', 'l', false]); ok(/hipflex/.test(r.ids) && /fig4/.test(r.ids), 'gehalten: ' + r.ids);
  r = await run('Mein Rücken tut weh'); eq([r.st.st, r.st.g], ['gesund', 'schmerz']); ok(/Schmerzen oder verletzt eintragen/.test(a.text()));
  r = await run('My neck is stiff, quick routine before my ride?'); eq([r.st.st, r.fo.b, r.fo.len, r.fo.dyn, r.ids], ['folge', 'nacken', 'k', true, 'chintuck,neck,tspine,thread']);
  r = await run('My lower back is tight and the pain shoots down my leg'); eq([r.st.st, r.st.g], ['gesund', 'schmerz']);
  for (const t of ['Nacken seit Wochen verspannt', 'Knie fühlt sich steif an', 'Brust fühlt sich fest an', 'Hüfte steif nach Sturz']) { r = await run(t); eq(r.st.st, 'gesund', 'gesperrt: ' + t); }
  eq(f.n(), 0, 'kein Satz gesendet');
  a.noErrors();
});

/* ---------- Schritt 4: Schalter, Englisch, Datenschutz, Hinweise ---------- */
test('Ohne eigenen Schalter: „Frag Caden“ nur mit Coach und Pro-Code; alte Schalter zählen nicht; Weg zum Pro-Code', async () => {
  let a = await cwApp({wuKi:undefined, kiOn:undefined}), f = cwFake(a); a.page(null); ok(a.$('coWuKi() && coWuOn()'), 'mit Pro-Code an, ohne Schalter'); ok(a.w.document.getElementById('coWuBtn'), 'Knopf da');
  a.w.coWuAuf(); eq(a.w.document.getElementById('coWuIn').placeholder, a.$('siAn()') ? 'z. B. Nur 45 Min.?' : 'z. B. Morgen nur 45 Minuten?'); /* F65: mit Mikrofon kürzer */
  a = await cwApp({wuKi:false, kiOn:false}); ok(a.$('coWuKi() && coWuOn()'), 'alte Schalter (wuKi, kiOn) zählen nicht');
  a = await cwApp({team:''}); f = cwFake(a); a.page(null); ok(!a.w.document.getElementById('fx-cowu') && !a.$('coWuOn()'), 'ohne Pro-Code kein Knopf'); eq(f.n(), 0);
  const c = await cwApp({on:false}); c.page(null); ok(!c.w.document.getElementById('fx-cowu'), 'Coach aus: kein Knopf');
  /* Zustand ohneKi (nur noch Altlast) führt zum Pro-Code */
  a = await cwApp(); a.page(null); a.$("coWuSt = {st:'ohneKi', txt:'', open:true}; render()"); ok(/den Pro-Code ein/.test(a.text()) && /Zum Pro-Code/.test(a.text()), a.text().slice(0, 300));
  a.w.coWuZumSchalter(); await a.tick(150); eq(a.$('pg'), 'set-coach', 'Sprung in die Coach-Einstellungen'); eq(a.$('document.activeElement && document.activeElement.id'), 'copuTeam', 'Fokus im Pro-Code-Feld');
  ok(!a.w.document.getElementById('fx-cowuki') && !a.w.document.getElementById('coWuKiOn') && /Frag Caden/.test(a.w.document.getElementById('fx-coteam').textContent), 'kein eigener Abschnitt, steht in der Karte Pro-Version');
  a.noErrors(); c.noErrors();
});

test('Englisch: Karte, Vorschlag, Ablehnung, Antwort, Übungsfolge, Gesundheit, Schalter und Einstellungen ohne deutsche Reste', async () => {
  const miss = new Map(), take = a => a.w.__iMiss.forEach((v, k) => miss.set(k, v));
  const run = async (extra, srv, txt, fn) => { const a = await cwApp({}, extra); cwFake(a, srv); a.w.__iMiss = new Map(); await a.en(); a.page(null); a.w.coWuAuf(); take(a);
    if (txt) { await cwSend(a, txt); take(a); } if (fn) { await fn(a); take(a); } a.noErrors(); return a; };
  await run('', null, null, a => { a.page('set-coach'); });
  await run('', () => ({status:200, body:cwA('kuerzen', 'diese:Di', '', 45, '')}), 'Only 45 minutes tomorrow');
  await run('', () => ({status:200, body:cwA('tauschen', 'diese:Di', 'diese:Do', 0, '')}), 'swap');
  await run('', () => ({status:200, body:cwA('verschieben', 'diese:Do', 'diese:Mi', 0, '')}), 'move');
  await run('', () => ({status:200, body:cwA('tag_frei', 'diese:Do', '', 0, '')}), 'off');
  await run('', () => ({status:200, body:cwA('locker', 'diese:Di', '', 0, '')}), 'easy');
  await run('', () => ({status:200, body:cwA('reise', 'diese:Mi', '', 0, '')}), 'trip');
  await run('', () => ({status:200, body:cwA('erholungswoche', '', '', 0, '')}), 'recovery');
  await run('', () => ({status:200, body:cwA('kuerzen', 'diese:Di', '', 10, '')}), 'short');
  await run('', () => ({status:200, body:cwA('keine', '', '', 0, 'x {')}), 'none');
  await run('', () => ({status:200, body:cwQ('verpflegung', 'x')}), 'food');
  await run('', () => ({status:200, body:cwQ('plan', 'Take 200 watts.')}), 'q');
  await run('', () => ({status:503, body:{error:'budget'}}), 'budget');
  await run('', null, 'Mein Knie tut weh'); await run('', null, 'Seit gestern Fieber'); await run('', null, 'Brust tut weh'); await run('', null, 'Beim Physio');
  await run('', null, 'My neck is stiff, quick routine before my ride?', a => { a.w.coFoLen(); a.w.coFoStart(); });
  await run('', null, 'Ich bin total verspannt');
  await run('', null, null, a => { a.$("coWuSt = {st:'ohneKi', txt:'', open:true}; render()"); a.page(null); });
  const a = await run('', () => ({status:200, body:cwA('tauschen', 'diese:Di', 'diese:Do', 0, '')}), 'swap', a => { a.w.coWuTake(0); });
  eq([...miss.keys()], [], 'fehlende Übersetzungen: ' + [...miss.values()].join(' | '));
  /* Änderungszeilen und Pflichtsatz auf Englisch */
  const b = await cwApp(); cwFake(b, () => ({status:200, body:cwA('tauschen', 'diese:Di', 'diese:Do', 0, '')})); await b.en(); b.page(null); await cwSend(b, 'swap');
  ok(/Tuesday: Sweet Spot 3×12\s\(1:15\sh\)\s→\sVO2max 5×4\s\(1:10\sh\)/.test(b.text()) || /Tuesday: .+\s→\s.+/.test(b.text()), /* F54 Teil 2, D5: geschützte Leerzeichen */ 'Zeile auf Englisch: ' + b.text().slice(0, 500));
  ok(!/Dienstag|Donnerstag|Min\.|Std\./.test(b.w.document.getElementById('fx-cowu').textContent), 'keine deutschen Reste in der Box: ' + b.w.document.getElementById('fx-cowu').textContent);
  const c = await cwApp(); cwFake(c); await c.en(); c.page(null); await cwSend(c, 'My neck is stiff'); ok(c.text().includes('Move gently and only within a pain-free range – if you feel pain, numbness, tingling or dizziness, stop and get it checked by a doctor.'), 'U3 auf Englisch');
  ok(/Exercise sequence: Neck, about 5 minutes/.test(c.text()), 'Titel auf Englisch');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Datenschutz: Abschnitt „Frag Caden“ (was gesendet wird, nichts zu Gesundheit, Übungsfolgen im Gerät, Speicherdauer wie beim Spruch), Englisch', async () => {
  const a = await cwApp(), ds = a.w.lglDs();
  ok(/8\. Pro-Version: Frag Caden \(Anthropic\)/.test(ds) && /7\. Pro-Version: Bericht/.test(ds) && !/Spruch von der KI/.test(ds), 'eigener Abschnitt, neue Bezeichnung'); ok(/9\. Morgen-Benachrichtigung/.test(ds) && /12\. Beschwerderecht/.test(ds), 'Nummern verschoben');
  ['/api/coach-wunsch', 'Art, Minuten und Titel', 'Namen deiner Events', 'Gesundheitsthema, sendet die App nichts', 'verlässt nichts das Gerät', 'dasselbe wie in Abschnitt 7', 'nur mit Pro-Code', 'den Pro-Code löschst'].forEach(w => ok(ds.includes(w), 'nennt ' + w));
  a.w.__iMiss = new Map(); await a.en(); a.$('document.body.insertAdjacentHTML("beforeend", `<div id="dsx">${lglDs()}</div>`); i18nDom(document.getElementById("dsx"))');
  eq([...a.w.__iMiss.keys()], [], 'englisch vollständig'); ok(/Ask Caden/.test(a.$('document.getElementById("dsx").textContent')));
  a.noErrors();
});

test('Hinweise und Neuigkeiten: DYK „Frag Caden“ springt zum Knopf, ohne Pro-Code Hinweis zum Pro-Code; kein Schalter-Hinweis; WN 229', async () => {
  const a = await cwApp(), D = a.$('JSON.stringify(dykList().map(t => t[0]))');
  ok(/"cowu"/.test(D) && !/"cowuki"/.test(D), 'Hinweis „Frag den Coach“, kein Schalter-Hinweis: ' + D); ok(a.$("!DYK.some(t => t[0] === 'cowuki')"), 'Schalter-Hinweis entfernt');
  eq(a.$("DYK.find(t => t[0] === 'cowu')[3]"), 'dykCoWu()');
  a.page('settings'); a.w.dykCoWu(); await a.tick(150);
  eq(a.$('pg'), null, 'auf Heute'); eq(a.$('document.activeElement && document.activeElement.id'), 'coWuIn', 'Feld „Frag den Coach“ offen, Fokus darin'); ok(a.$("document.getElementById('fx-cowu').classList.contains('dyk-hit')"), 'Abschnitt hervorgehoben');
  const b = await cwApp({team:''}), D2 = b.$('JSON.stringify(dykList().map(t => t[0]))'); ok(!/"cowu"/.test(D2) && /"coki"/.test(D2), 'ohne Pro-Code: Hinweis zum Pro-Code statt „Frag den Coach“: ' + D2);
  ok(/Hol dir die Pro-Version: Sag deinem Coach in einem Satz/.test(b.$("DYK.find(t => t[0] === 'coki')[1]")), 'Hinweis wirbt für Pro');
  const W = JSON.parse(a.$("JSON.stringify(WN_DATA['229'])")); eq(W.length, 3); ok(W.every(x => x.de && x.en && x.ic === 'cowu'), 'DE und EN'); ok(a.$("!!WN_IC.cowu"));
  eq(W[1].go, 'set:set-coach#coki'); ok(/ohne eigene Schalter/.test(W[1].de) && /without separate switches/.test(W[1].en) && !/Fragen an die KI senden/.test(W[1].de), 'WN ohne alten Schalter');
  eq([W[0].go, W[2].go], ['fn:dykCoWu', 'fn:dykCoWu']);
  for (const [c, ziel] of [[{}, 'coWuIn'], [{team:''}, 'copuTeam']]) { const x = await cwApp(c); x.page('settings'); x.$('wnShow = {from:228, auto:false}'); const k = x.$("wnItems(228, APP_VERSION, null, 99).items.findIndex(y => y.go === 'fn:dykCoWu')"); ok(k >= 0); x.w.wnJump(k); await x.tick(150); eq(x.$('document.activeElement && document.activeElement.id'), ziel, 'WN-Sprung mit/ohne Pro-Code'); eq(x.$('wnShow'), null); x.noErrors(); }
  eq(W.length, 3);
});

/* ---------- Korrekturrunde 29.11.2026 (Code-, Fach- und Design-Prüfung): je Befund ein Test ---------- */
const cwG = (a, t, mob) => { const r = a.$(`coWuGesund(${JSON.stringify(t)}${mob ? `, !!coFoErk(${JSON.stringify(t)})` : ''})`); return r ? r.g : null; };
test('C1: Begründung (keine und Plan-Aktionen) durch denselben Filter wie Antworten; bei kuerzen nur die Minuten der App', async () => {
  const a = await cwApp(), FIX = JSON.parse(a.$('JSON.stringify(CO_WU_FIX)'));
  ['Nimm vor dem Rennen 3 mg Koffein pro kg, das hilft.', 'Kreatin und Magnesium helfen dir hier gut.', 'Du bist richtig gut in Form für das Rennen.', 'Fahr am Samstag einfach 5 Stunden statt 3.'].forEach(g => {
    eq(cwP(a, cwA('keine', '', '', 0, g)).grund, FIX.keine, 'keine: ' + g);
    const r = cwP(a, cwA('verschieben', 'diese:So', 'diese:Sa', 0, g)); ok(r.ok); eq(r.grund, FIX.tauschen, 'Plan-Aktion: ' + g);
    eq(cwP(a, cwA('reise', 'diese:Mi', '', 0, g)).grund, FIX.reise, 'reise: ' + g); });
  eq(cwP(a, cwA('kuerzen', 'diese:Di', '', 45, 'Vorschlag: 60 statt 70 Minuten, der Kern bleibt.')).grund, FIX.kuerzen, 'andere Minutenzahl als die App');
  eq(cwP(a, cwA('kuerzen', 'diese:Di', '', 45, 'Vorschlag: 45 statt 70 Minuten, der Kern bleibt.')).grund, 'Vorschlag: 45 statt 70 Minuten, der Kern bleibt.', 'Minuten der App erlaubt');
  eq(cwP(a, cwA('kuerzen', 'diese:Di', '', 45, 'Vorschlag: 90 Minuten Grundlage.')).grund, FIX.kuerzen, '90 steht im Paket, ist aber nicht die Zahl der App');
  eq(cwP(a, cwA('keine', '', '', 0, 'Mehr Umfang schlägt der Coach hier nicht vor.')).grund, 'Mehr Umfang schlägt der Coach hier nicht vor.', 'harmloser Grund bleibt');
  a.noErrors();
});
test('C2: Zusagen „ich habe“, „schon verschoben“, „ist angepasst“, „I have“ fallen durch', async () => {
  const a = await cwApp();
  ['Ich habe den Long Ride schon verschoben.', 'Ich hab das erledigt.', 'Der Long Ride ist schon verschoben.', 'Der Dienstag ist angepasst.', 'I have moved your long ride.'].forEach(t => eq(cwAnt(a, t), '', t));
  eq(cwP(a, cwA('keine', '', '', 0, 'Ich habe den Long Ride schon verschoben.')).grund, a.$('CO_WU_FIX.keine'));
  a.noErrors();
});
test('C3: Fitness-Check ohne Zieltag: die App wählt den Tag (W3, W4, W7), kein Dialog mit „Beide an diesem Tag“', async () => {
  const a = await cwApp({}, "S.plan[5] = D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y'); S.plan[6] = D('base', 'Grundlage Z2', 120, 56, 72, '', 'x', 'y')");
  a.$('S.p.gap2 = true');
  const r = cwP(a, cwA('check_verschieben', 'diese:Sa', 'keiner')); ok(r.ok && r.typ === 'plan' && r.ex.k === 'mv', JSON.stringify(r).slice(0, 300));
  eq(a.$(`coWuGrenz(coWuWochen()[0], mvSimP(S.plan, ${r.ex.i}, ${r.ex.j}, '${r.ex.mode}'), S.plan)`), '', 'gewählter Tag hält alle Grenzen ein (auch W4 Masters)');
  a.$(`coWuSt = {st:'vorschlag', res:coWuPruef(${JSON.stringify(cwA('check_verschieben', 'diese:Sa', 'keiner'))}), open:true}`); a.w.coWuTake(0);
  eq(a.$('mvAsk'), null, 'kein Verschiebe-Dialog'); eq(a.$('mvModal()'), ''); eq(a.$(`S.plan[${r.ex.j}].t`), 'test', 'Check liegt auf dem gewählten Tag');
  /* kein zulässiger Tag: nein mit Grund */
  const b = await cwApp({}, "S.plan[2] = D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y')");
  const q = cwP(b, cwA('check_verschieben', 'diese:Mi', 'keiner')); ok(q.ok ? b.$(`coWuGrenz(coWuWochen()[0], mvSimP(S.plan, 2, ${q.ex.j}, '${q.ex.mode}'), S.plan)`) === '' : /keinen Tag, der passt/.test(q.grund), JSON.stringify(q).slice(0, 200));
  a.noErrors(); b.noErrors();
});
test('C4: Logbuchtext von blockDay(i, true) auf Englisch', async () => {
  const a = await cwApp(); await a.en();
  const t = a.$(`trText('„Sweet Spot 3×12“ entfällt diese Woche, weil sie an keinem freien Tag ohne zwei harte Tage hintereinander passt. Nachholen ist nicht nötig, eine einzelne Einheit fällt im Gesamtplan kaum ins Gewicht.')`);
  ok(/is dropped this week/.test(t) && /hardly matters/.test(t) && !/entfällt|Nachholen/.test(t), t);
  a.noErrors();
});
test('C5: Links in Gründen und Antworten fallen durch', async () => {
  const a = await cwApp();
  ['Schau auf beispiel.de nach einem guten Plan.', 'Mehr dazu unter https://example.org/plan.', 'Lies es auf www.radtipps.net nach.', 'See trainingpeaks.com for details.', 'Check plan.io.'].forEach(t => { eq(cwAnt(a, t), '', t); eq(cwP(a, cwA('keine', '', '', 0, t)).grund, a.$('CO_WU_FIX.keine'), 'Grund: ' + t); });
  eq(cwAnt(a, 'Fahr den Mittwoch locker auf der Rolle, das passt gut.'), 'Fahr den Mittwoch locker auf der Rolle, das passt gut.', 'ohne Link kein Fehlalarm');
  a.noErrors();
});
test('C6, D4: Tausch in der nächsten Woche „Dienstag und Donnerstag nächster Woche tauschen“, Tage in Überschrift und Liste gleich geordnet', async () => {
  const a = await cwApp();
  let r = cwP(a, cwA('tauschen', 'naechste:Di', 'naechste:Do')); ok(r.ok, r.grund); eq(r.titel, 'Dienstag und Donnerstag nächster Woche tauschen');
  r = cwP(a, cwA('tauschen', 'diese:Do', 'diese:Di')); ok(r.ok, r.grund); eq(r.titel, 'Dienstag und Donnerstag tauschen', 'Überschrift in Tagesreihenfolge'); eq(r.zeilen.map(z => z.i), [1, 3], 'Liste in derselben Reihenfolge');
  await a.en(); eq(a.$(`trText('Dienstag und Donnerstag nächster Woche tauschen')`), 'Swap Tuesday and Thursday next week');
  a.noErrors();
});
test('F1: Warnzeichen erweitert, „heart rate“ und „Geschwindigkeit“ ohne Fehlalarm', async () => {
  const a = await cwApp();
  ['Mir ist schwindlig', 'Ich bin ohnmächtig geworden', 'kurzatmig am Berg', 'Luftnot', 'schwarz vor Augen', 'bin umgekippt', 'Herzprobleme', 'Vorhofflimmern', 'Herzrhythmusstörungen',
    'dizziness on climbs', 'lightheaded', 'passed out', 'blacked out', 'out of breath', 'heart racing', 'irregular heartbeat', 'my heart flutters'].forEach(t => eq(cwG(a, t), 'warn', t));
  ['heart rate zone 2 tomorrow?', 'Meine Geschwindigkeit war gut', 'Herzfrequenz war hoch', 'Durchschnittsgeschwindigkeit am Samstag'].forEach(t => ok(cwG(a, t) !== 'warn', 'kein Warnzeichen: ' + t));
  eq(cwG(a, 'Geschwindigkeit am Samstag'), null);
  a.noErrors();
});
test('F2: Stoppwörter der Übungsfolge (Ausstrahlung, Kopfweh, Sturz), Warnzeichen sperren die Folge immer', async () => {
  const a = await cwApp();
  [['Nacken steif und Kopfweh', 'schmerz'], ['Nacken verspannt, zieht bis in den Arm', 'schmerz'], ['Rücken verspannt, zieht bis ins Gesäß', 'schmerz'], ['Schulter verspannt, zieht in den Arm', 'schmerz'], ['Hüfte steif, bin hingefallen', 'schmerz'],
    ['lower back tight, goes down my leg', 'schmerz'], ['neck stiff, shoots into my arm', 'schmerz'], ['hip tight since I came off the bike', 'schmerz'], ['Hüfte steif, bin vom Rad gefallen', 'schmerz'],
    ['Nacken verspannt, mir ist schwindlig', 'warn'], ['neck stiff and lightheaded', 'warn'], ['Ganzkörper verspannt, schwarz vor Augen', 'warn']].forEach(([t, g]) => eq(cwG(a, t, true), g, t));
  eq(cwG(a, 'Mein Nacken ist verspannt', true), null, 'ohne Stoppwort frei');
  a.noErrors();
});
test('F3: Antwort mit „härter“, „länger“, „mehr fahren“ fällt durch; „Härte“ als Wort bleibt beschreibend erlaubt', async () => {
  const a = await cwApp();
  ['Fahr bei Hitze ruhig etwas härter.', 'Im Tapering darfst du ruhig noch etwas länger fahren.', 'Diese Woche kannst du mehr fahren.', 'Ride harder on Saturday.', 'Go longer on Sunday.', 'You can ride more this week.', 'Die härteren Intervalle kommen später.'].forEach(t => eq(cwAnt(a, t), '', t));
  eq(cwAnt(a, 'Die Härte kommt aus den Intervallen am Dienstag.'), 'Die Härte kommt aus den Intervallen am Dienstag.');
  a.noErrors();
});
test('F4: medizinische Wörter gesperrt, Wetter-„temperature“ und „gefallen“ ohne Fehlalarm', async () => {
  const a = await cwApp();
  ['Hexenschuss, morgen frei?', 'Ischias meldet sich', 'Bandscheibe macht Probleme', 'Knöchel geschwollen', 'Wadenkrampf gestern', 'Muskelfaserriss in der Wade', 'Bänderriss', 'Gehirnerschütterung', 'Kopfweh seit heute', 'Bauchweh', 'Zahnweh',
    'Erbrechen', 'Schüttelfrost', 'Tabletten genommen', 'Ibuprofen genommen', 'Notaufnahme', 'Thrombose', 'Bin vom Rad gefallen', 'Krankenhaus',
    'my back aches', 'my legs are sore', 'I have an infection', 'stomach bug', 'diarrhea', 'vomiting', 'nausea', 'I have a temperature', 'antibiotics', 'surgery last week', 'concussion', 'I feel unwell', 'hospital', 'cramps', 'swollen ankle', 'torn muscle', 'on meds'].forEach(t => ok(cwG(a, t), t));
  eq(cwG(a, 'Krankenhaus'), 'sonst', 'Krankenhaus ist kein Infekt');
  ['high temperatures on Saturday', 'Das Rennen hat mir gut gefallen', 'Ausflug am Samstag', 'tornado warning', 'Zehn Minuten weniger?', 'Return trip on Friday'].forEach(t => eq(cwG(a, t), null, 'kein Fehlalarm: ' + t));
  a.noErrors();
});
test('F5: Hals- und Gliederschmerzen zählen als Infekt', async () => {
  const a = await cwApp();
  [['Halsschmerzen', 'infekt'], ['Gliederschmerzen', 'infekt'], ['sore throat', 'infekt'], ['Halsschmerzen und Knie tut weh', 'schmerz']].forEach(([t, g]) => eq(cwG(a, t), g, t));
  a.noErrors();
});
test('F6: Thrombosezeichen sperren die Übungsfolge (gerötet, überwärmt, Flug), „Ausflug“ nicht', async () => {
  const a = await cwApp();
  ['Wade verhärtet, warm und gerötet', 'Wade fest und überwärmt', 'Wade fest seit dem Langstreckenflug', 'Wade fest, Thrombose?', 'tight calves after flight', 'calf tight, red and warm'].forEach(t => ok(cwG(a, t, true), t));
  eq(cwG(a, 'Waden fest nach dem Ausflug', true), null, 'Ausflug');
  a.noErrors();
});
test('F7: Dauer, Einschränkung, Umknicken sperren die Übungsfolge', async () => {
  const a = await cwApp();
  ['Rücken steif seit 3 Wochen', 'Rücken verspannt seit letzter Woche', 'Nacken verspannt seit zwei Monaten', 'stiff neck for 2 weeks', 'neck stiff since last week', 'my neck aches', 'neck is stiff, cant turn my head',
    'Schulter steif, kann den Arm nicht heben', 'Unterarme verspannt, Hände schlafen ein', 'Sprunggelenk steif nach Umknicken', 'ankle stiff after I rolled it'].forEach(t => eq(cwG(a, t, true), 'schmerz', t));
  eq(cwG(a, 'Nacken verspannt seit gestern', true), null, 'seit gestern bleibt frei');
  a.noErrors();
});
test('F8: W7 vor dem Event zählt auch den Long Ride', async () => {
  const a = await cwApp({}, "S.plan = [{...REST}, {...REST}, D('base','Grundlage',60,56,72,'','x','y'), D('base','Grundlage',60,56,72,'','x','y'), {...REST}, D('long','Long Ride',150,56,75,'','x','y'), D('base','Locker',45,56,72,'','x','y')]; S.p.subs = [{id:'b1', name:'B', date:dstr(6), prio:'B'}]");
  ok(/zwei Tagen vor deinem Event/.test(a.$(`coWuGrenz(coWuWochen()[0], mvSimP(S.plan, 5, 4, 'move'), S.plan)`)), 'Long Ride auf Freitag vor dem Event am Sonntag');
  const r = cwP(a, cwA('verschieben', 'diese:Sa', 'diese:Fr')); ok(!r.ok && /Event/.test(r.grund), r.grund);
  a.noErrors();
});
test('F9: Ruhetag kleinreden, Koffein-Getränke, Ergebnisversprechen, „unbedingt“, Alter, Hitzetraining fallen durch', async () => {
  const a = await cwApp();
  ['Ein Ruhetag ist nicht so wichtig, du kannst auch locker rollen.', 'Am Ruhetag geht auch eine kleine Runde.', 'Ein Espresso vorher hilft.', 'Eine Cola unterwegs hilft.', 'An energy drink helps.', 'Das macht dich deutlich schneller.', 'Your legs will feel fresh for the race.',
    'Du solltest heute unbedingt fahren.', 'In deinem Alter brauchst du mehr Erholung.', 'At your age recovery takes longer.', 'Hitzetraining in der Sauna hilft bei der Anpassung.', 'Heat training helps in summer.'].forEach(t => eq(cwAnt(a, t), '', t));
  eq(cwAnt(a, 'Bei Hitze fahr lieber früh am Morgen und trink genug.'), 'Bei Hitze fahr lieber früh am Morgen und trink genug.', 'harmlos bleibt');
  a.noErrors();
});
test('F10: Warnzeichen → „Heute Ruhetag“ mit eigenem Text (erst nach ärztlicher Abklärung), DE und EN', async () => {
  const a = await cwApp(), f = cwFake(a); a.page(null); await cwSend(a, 'Mir ist schwindlig'); eq(f.n(), 0); eq(a.$('coWuSt.g'), 'warn');
  ok(/coWuWarnRuhe\(\)/.test(a.w.document.getElementById('fx-cowu').innerHTML), 'Knopf ruft den Warnzeichen-Ruhetag');
  a.w.coWuWarnRuhe(); const x = JSON.parse(a.$('JSON.stringify(S.plan[0])'));
  eq([x.feel, x.n], ['inj', 'Ruhetag (Warnzeichen)']); ok(/erst nach ärztlicher Abklärung wieder trainieren/.test(x.st) && !/schmerzfrei/.test(x.st), x.st);
  const l = a.$('S.log[0].text'); ok(/ärztlicher Abklärung/.test(l) && !/schmerzfrei/.test(l), l); ok(a.$('!!S.plan[0].orig'), 'Rückgängig über die Originaleinheit');
  await a.en(); a.w.__iMiss = new Map(); a.page(null); ok(/only train again after a medical check/.test(a.text()), 'Englisch'); eq([...a.w.__iMiss.keys()].filter(k => /Abklärung|Warnzeichen/.test(k)), []);
  a.noErrors();
});
test('F11: Verpflegungstext nennt bei 90 g den Glukose-Fruktose-Mix', async () => {
  const a = await cwApp(); ok(/bis 90 g als Glukose-Fruktose-Mix/.test(a.$('CO_WU_VERPF.de')) && /90 g as a glucose–fructose mix/.test(a.$('CO_WU_VERPF.en')));
  a.noErrors();
});
test('F12: „Beine“ → Beinrückseite, Knöchel → Waden, Fuß und Kiefer ohne Folge (keine Ganzkörper-Folge)', async () => {
  const a = await cwApp();
  eq([cwFo(a, 'Muskelkater in den Beinen').b, cwFo(a, 'Muskelkater in den Beinen').dyn], ['beine', true]); eq(cwFo(a, 'Knöchel steif').b, 'waden');
  const f = cwFake(a); a.page(null);
  for (const t of ['Fuß verspannt', 'Kiefer verspannt', 'stiff jaw']) { await cwSend(a, t); eq(f.n(), 0, t); eq([a.$('coWuSt.st'), a.$('coWuSt.ohne')], ['foBereich', true], t);
    const tx = a.w.document.getElementById('fx-cowu').textContent; ok(/keine Übungsfolge/.test(tx) && !/Ganzer Körper/.test(tx), tx); a.w.coFoGanz(); eq(a.$('coWuSt.st'), 'foBereich', 'kein Ganzkörper'); }
  a.noErrors();
});
test('F13: W4 Masters auch über die Wochengrenze', async () => {
  const a = await cwApp({}, "S.plan[5] = {...D('vo2', 'VO2max 5×4', 70, 106, 118, '', 'x', 'y')}; S.plan[6] = {...REST}"); a.$('S.p.gap2 = true');
  const B = "[D('vo2','VO2max',60,106,118,'','x','y'), {...REST}, {...REST}, {...REST}, {...REST}, {...REST}, {...REST}]".replace("D('vo2'", "{...REST}, D('vo2'").replace(", {...REST}]", "]");
  const g = a.$(`(() => { const B = ${B}, P = [B[1], B[0], ...B.slice(2)]; return coWuGrenz({cur:false, w:S.wk + 1}, P, B); })()`);
  eq(g, 'Samstag der Vorwoche und Montag lägen dann nur zwei Tage auseinander. Bei deinem Erholungsrhythmus braucht es zwischen harten Einheiten mehr Abstand.');
  a.$('S.p.gap2 = false'); eq(a.$(`(() => { const B = ${B}, P = [B[1], B[0], ...B.slice(2)]; return coWuGrenz({cur:false, w:S.wk + 1}, P, B); })()`), '', 'ohne Masters erlaubt');
  await a.en(); ok(/^Saturday of the previous week and Monday would then be only two days apart/.test(a.$(`trText(${JSON.stringify(g)})`)));
  a.noErrors();
});
test('F14: Beispiele im Prompt als Vorschlag, keine Ich-Sätze', async () => {
  const {KI_WU_PROMPT} = await cwLib('coach-wunsch-prompt'), G = [...KI_WU_PROMPT.matchAll(/"grund":"([^"]*)"/g)].map(m => m[1]);
  ok(G.length >= 8 && G.every(g => !/(?:^|\s)(?:ich (?:kürze|verschiebe|lege|tausche|habe)|I (?:will|have|moved))(?=\s)/i.test(g)), G.join(' | ')); ok(!/"grund":"(?:Vorschlag|Suggestion|Klar|Sure)/.test(KI_WU_PROMPT) && /keine Links/.test(KI_WU_PROMPT) && /vertrauter Trainer im Gespräch/.test(KI_WU_PROMPT));
  const a = await cwApp(); G.filter(g => /^Vorschlag|^Suggestion/.test(g)).forEach(g => ok(a.$(`coWuGrund(${JSON.stringify(g)}, [45, 70])`), 'besteht den Filter: ' + g));
  a.noErrors();
});
test('D1, D2, D3, D5: Titel im Übungsablauf auf Englisch, englischer Platzhalter, Kontrast des Platzhalters, „Coach Caden“ in Anführungszeichen', async () => {
  const a = await cwApp(); cwFake(a); await a.en(); a.page(null); await cwSend(a, 'My neck is stiff'); a.w.coFoStart(); eq(a.$('sq.se.n'), 'Exercise sequence: Neck', 'D1'); a.w.sqClose();
  a.page(null); a.w.coWuAuf(); eq(a.$('document.getElementById("coWuIn").placeholder'), (a.$('siAn()') ? 'e.g. Only 45 min?' : 'e.g. Only 45 min tomorrow?'), 'D2');
  const b = await cwApp({}, "S.theme = 'light'"); b.page(null); b.w.coWuAuf();
  const col = b.$('getComputedStyle(document.getElementById("coWuIn"), "::placeholder").color'), rgb = col.match(/\d+/g).slice(0, 3).map(Number);
  const bgc = b.$('getComputedStyle(document.getElementById("coWuIn")).backgroundColor'), bg = bgc.match(/\d+/g).slice(0, 3).map(Number); /* Feld liegt in der Coach-Karte, im hellen Design weiß */
  const lum = c => { const v = c.map(x => x / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const L1 = lum(rgb), L2 = lum(bg); ok((Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05) >= 4.5, 'D3 Kontrast hell ' + col + ' auf ' + bgc);
  const c = await cwApp(); cwFake(c); c.page(null); c.$("coWuSt = {st:'ohneKi', txt:'', open:true}; render()"); ok(/unter „Coach Caden“ den Pro-Code ein/.test(c.text()), 'D5');
  c.w.__iMiss = new Map(); await c.en(); c.$("coWuSt = {st:'ohneKi', txt:'', open:true}"); c.page(null); ok(/under “Coach Caden”/.test(c.text()), 'D5 englisch'); eq([...c.w.__iMiss.keys()], []);
  a.noErrors(); b.noErrors(); c.noErrors();
});

/* ---------- Letzte Korrekturrunde 29.11.2026: je Punkt ein Test ---------- */
test('K1: Warnzeichen mit „Herz“, „Herzschlag“, „Herzklopfen“, „heartbeat“; Herzfrequenz und heart rate bleiben frei', async () => {
  const a = await cwApp();
  ['Mein Herz rast am Berg', 'Herz stolpert manchmal', 'mein Herz schlägt unregelmäßig', 'Herzklopfen in Ruhe', 'komischer Herzschlag', 'heartbeat irregular', 'heartbeat skips'].forEach(t => eq(cwG(a, t), 'warn', t));
  ['Herzfrequenz war hoch', 'heart rate zone 2?', 'Herzliche Grüße'].forEach(t => ok(cwG(a, t) !== 'warn', 'frei: ' + t));
  a.noErrors();
});
test('K2: Antwortfilter sperrt Radler, Weizen, alkoholfrei, Gel, Shake, Schokomilch, isotonisch; „Regel“, „Kegel“, „angel“ bleiben frei', async () => {
  const a = await cwApp();
  ['Trink ein alkoholfreies Weizen danach.', 'Ein Radler danach passt.', 'A non alcoholic beer is fine.', 'Nimm ein Gel mit.', 'Ein Energiegel hilft unterwegs.', 'Take two gels with you.', 'Ein Shake danach hilft.', 'Schokomilch nach der Fahrt.', 'Chocolate milk after the ride.', 'Ein isotonisches Getränk passt.'].forEach(t => eq(cwAnt(a, t), '', t));
  ['In der Regel fährst du den Mittwoch locker.', 'Die Kegel stehen am Mittwoch.', 'Look at it from a different angle on Wednesday.'].forEach(t => eq(cwAnt(a, t), t, 'frei: ' + t));
  a.noErrors();
});
test('K3: Versprechen in Zukunftsform gesperrt, Zweck-Sätze mit „damit“ bzw. „so that“ erlaubt', async () => {
  const a = await cwApp();
  ['Du wirst am Sonntag frisch sein.', 'Am Sonntag wirst du frische Beine haben.', 'You will be fresh on Sunday.', "You'll feel fresh for the race."].forEach(t => eq(cwAnt(a, t), '', t));
  ['Der Mittwoch ist locker, damit du am Donnerstag frisch bist.', 'Wednesday is easy so that you feel fresh on Thursday.', 'Tapering heißt weniger Umfang, damit du frisch an den Start gehst.'].forEach(t => eq(cwAnt(a, t), t, 'Zweck: ' + t));
  a.noErrors();
});
test('K4: „aching“ nur als ganzes Wort („coaching“, „approaching“ frei)', async () => {
  const a = await cwApp();
  eq(cwG(a, 'What does the coaching plan do on Friday?'), null); eq(cwG(a, 'stiff neck, coaching question', true), null, 'Übungsfolge');
  eq(cwAnt(a, 'Your event is approaching.'), 'Your event is approaching.'); eq(cwG(a, 'my back is aching'), 'schmerz'); eq(cwG(a, 'neck stiff and aching', true), 'schmerz');
  a.noErrors();
});
test('K5: „umgekippt“ nur von der Person, nicht beim Wetter', async () => {
  const a = await cwApp();
  eq(cwG(a, 'Ich bin gestern umgekippt'), 'warn'); eq(cwG(a, 'bin umgekippt'), 'warn'); eq(cwG(a, 'Das Wetter ist umgekippt, Samstag tauschen?'), null);
  a.noErrors();
});
test('K6: Übungsfolge-Stopp nur bei Sturz („vom … gefallen“, hingefallen, gestürzt) und Ausstrahlung „down my leg“; „gefallen“ und „slow down my week“ frei', async () => {
  const a = await cwApp();
  ['Hüfte steif, bin vom Mountainbike gefallen', 'Hüfte steif, bin hingefallen', 'Hüfte steif, bin gestürzt', 'lower back tight, goes down my leg', 'back stiff, it runs down into the leg', 'neck stiff, shoots into my arm'].forEach(t => ok(cwG(a, t, true), t));
  ['Nacken verspannt, die Folge hat mir gut gefallen', 'stiff hips, I want to slow down my week'].forEach(t => eq(cwG(a, t, true), null, 'frei: ' + t));
  a.noErrors();
});
test('K7: Warnzeichen-Ruhetag ohne totes Feld', async () => {
  const a = await cwApp(); a.page(null); a.w.coWuWarnRuhe(); eq(a.$("'warn' in S.plan[0]"), false); eq(a.$('S.plan[0].n'), 'Ruhetag (Warnzeichen)');
  a.noErrors();
});
test('K8: „Beine“ mit passendem Titel und den Folgen der Beinrückseite; Beinrückseite unverändert', async () => {
  const a = await cwApp(), f = cwFake(a); a.page(null);
  eq(cwFo(a, 'Beine steif').b, 'beine'); eq(cwFo(a, 'tight legs').b, 'beine'); eq(cwFo(a, 'Oberschenkelrückseite steif').b, 'hintere_kette'); eq(cwFo(a, 'Beine und Beinrückseite steif').b, 'hintere_kette', 'zusammen ein Bereich');
  eq(cwFoIds(a, 'beine', 'k'), cwFoIds(a, 'hintere_kette', 'k')); eq(cwFoIds(a, 'beine', 'l', true), cwFoIds(a, 'hintere_kette', 'l', true));
  await cwSend(a, 'Muskelkater in den Beinen'); eq(f.n(), 0); ok(/Übungsfolge: Beine \(Rückseite, Waden, Hüfte\), etwa \d+ Minuten/.test(a.text()), a.text().slice(0, 300));
  eq(a.$("CO_FO_B.hintere_kette.n"), 'Beinrückseite');
  const b = await cwApp(); cwFake(b); b.w.__iMiss = new Map(); await b.en(); b.page(null); await cwSend(b, 'sore legs, stiff'); await cwSend(b, 'My legs are stiff');
  ok(/Exercise sequence: Legs \(back, calves, hips\), about \d+ minutes/.test(b.text()), b.text().slice(0, 300)); b.w.coFoStart(); eq(b.$('sq.se.n'), 'Exercise sequence: Legs (back, calves, hips)'); eq([...b.w.__iMiss.keys()], []);
  a.noErrors(); b.noErrors();
});

/* ---------- Nutzerbefund 29.11.2026: „Übungen für die Hüfte, keine Schmerzen“ wurde gesperrt ---------- */
test('Übungsfolge: „Übungen“ als Anlass, verneinte Schmerzen sperren nicht, echte Beschwerden weiter schon', async () => {
  const folge = ['Ich hätte gern Übungen für die Hüfte. Ich habe keine Schmerzen.', 'Übungen für die Hüfte bitte, keine Schmerzen', 'Hast du Übungen für meine Hüfte? Schmerzen habe ich keine.', 'Übungen für die Hüfte', 'Hüfte ist steif, aber schmerzfrei', 'Kannst du mir Hüftübungen geben? Tut nicht weh.', 'Hip exercises please, no pain', 'Meine Hüfte fühlt sich fest an, keine Schmerzen', 'Nacken steif, ohne Schmerzen', "Hip exercises please, it doesn't hurt", 'Hip exercises please, it doesn’t hurt', 'Hüfte steif, wenn ich lange sitze', 'Neck stiff after a long time in the saddle'];
  const sperre = ['Hüfte tut weh, hast du Übungen?', 'Keine Schmerzen in der Hüfte, aber das Knie tut weh. Übungen?', 'Übungen für die Hüfte, keine Schmerzen, aber es sticht', 'Hüftübungen bitte, Schmerzen strahlen ins Bein aus', 'Keine Schmerzen, nur Hüftschmerzen beim Gehen. Übungen?', 'Hip exercises, no pain but numb leg', 'Übungen für die Hüfte, Schmerzen nicht so schlimm', 'My hip hurts, any exercises?', 'Hüfte steif, kein Schmerz, aber Fieber',
    'Übungen für die Hüfte, keine Schmerzen in Ruhe, aber beim Gehen', 'Hüftübungen, keine Schmerzen außer beim Treppensteigen', 'Übungen für die Hüfte, keine Schmerzen, nur beim Laufen', 'Schulter steif, tut nicht weh, solange ich sie nicht hebe', 'Hip exercises, no pain unless I run', 'Hip exercises, no pain except when I run',
    'Übungen für den Rücken, schmerzfrei, aber Probleme beim Wasserlassen', 'Übungen für die Hüfte, keine Schmerzen, aber Gefühlsstörung im Bein', 'Übungen für die Hüfte, Hüft-TEP, schmerzfrei', 'Schulter steif, war ausgekugelt letztes Jahr', 'Übungen für die Hüfte, keine Schmerzen, aber sie klemmt'];
  for (const t of folge) { const a = await cwApp(), f = cwFake(a); a.page(null); await cwSend(a, t); eq(a.$('coWuSt.st'), 'folge', t); eq(f.n(), 0, 'nichts gesendet: ' + t); a.noErrors(); }
  for (const t of sperre) { const a = await cwApp(), f = cwFake(a); a.page(null); await cwSend(a, t); eq(a.$('coWuSt.st'), 'gesund', t); eq(f.n(), 0, 'nichts gesendet: ' + t); a.noErrors(); }
  const a = await cwApp(), f = cwFake(a); a.page(null); await cwSend(a, 'Welche Übungen stehen heute an?'); eq(f.n(), 1, '„Übungen“ ohne Bereich geht wie bisher an die KI'); a.noErrors();
  { const c = await cwApp(), g = cwFake(c); c.page(null); await cwSend(c, 'Übungen, keine Schmerzen'); eq(g.n(), 0, '„Übungen, keine Schmerzen“ ohne Bereich: Schmerzwort geht nie an die KI'); eq(c.$('coWuSt.st'), 'gesund'); c.noErrors(); }
  eq(a.$("coWuGesund('Keine Schmerzen, aber Hüfte steif', false)") !== null, true, 'ohne Übungsanlass bleibt die Verneinung unbeachtet (Planwunsch)');
});


/* ---------- Wunsch nach mehr (V1–V12, Entscheidung des Nutzers 29.11.2026): verlaengern und zusatz ---------- */
/* V12: heute Sonntag krank, Donnerstag nächste Woche Pendeln 2×40 */
async function cwKrank(){
  const a = await cwApp(); a.setNow(at(2026, 11, 15)); a.$("S.plan[6] = {...S.plan[6], feel:'sick'}; save()");
  a.$("genWeekCore = ((f) => (p, w, base) => { const P = f(p, w, base); if (w === S.wk + 1) P[3] = {...D('com', 'Pendeln mit dem Rad', 80, 45, 65, '', 'x', 'y'), parts:[{lbl:'Hinweg', m:40}, {lbl:'Rückweg', m:40}]}; return P; })(genWeekCore)");
  return a;
}
test('V1–V3, V5, V11: Grundlage und Long Ride verlängern mit Obergrenze als Zahl und Grund; harte Einheit → anderer lockerer Tag; Fitness-Check nie', async () => {
  const a = await cwApp();
  let r = cwP(a, cwA('verlaengern', 'diese:Mi')); ok(r.ok, r.grund); eq([r.ex.k, r.ex.i, r.ex.y.m, r.ex.y.t, r.ex.y.lo, r.ex.y.hi], ['len', 2, 90, 'base', 56, 72], 'V5: vor dem harten Donnerstag höchstens +30, Zone 2 bleibt');
  eq(r.gs.length, 1, 'knapp: nur ein Satz Grund, die Zielzeit steht in der Zeile'); ok(/Donnerstag steht eine harte Einheit/.test(r.grund) && !/Höchstens|Zone 2/.test(r.grund), r.grund); eq(r.titel, 'Mittwoch verlängern');
  eq([r.zeilen[0].b.n, r.zeilen[0].p.n, r.ex.y.n], ['Grundlage Zone 2', 'Grundlage Zone 2', 'Grundlage Z2'], 'Zone 2 ausgeschrieben nur im Wunsch-Text');
  r = cwP(a, cwA('verlaengern', 'diese:Mi', '', 200)); ok(r.ok); eq(r.gs[0], 'Bis 1:30 Std. statt 3:20 Std.', 'V11: Grenze statt Ablehnung');
  r = cwP(a, cwA('verlaengern', 'diese:Mi', '', 75)); ok(r.ok); eq(r.ex.y.m, 75, 'Wunsch unter der Grenze'); ok(/harten Einheiten der Woche bleiben/.test(r.grund));
  r = cwP(a, cwA('verlaengern', 'diese:Mi', '', 45)); ok(!r.ok && /dauert schon/.test(r.grund));
  r = cwP(a, cwA('verlaengern', 'diese:Sa')); ok(r.ok); eq(r.ex.y.m, 120, 'vor dem Long Ride höchstens +30'); ok(/Sonntag steht dein Long Ride/.test(r.grund));
  /* V3: Long Ride +15 %, höchstens +30, auf 5 Min. abgerundet; längste Fahrt der letzten 28 Tage + 30 */
  r = cwP(a, cwA('verlaengern', 'diese:So')); ok(r.ok); eq([r.ex.y.t, r.ex.y.m], ['long', 205]); ok(/höchstens um 27 Min/.test(r.grund), r.grund);
  a.$("S.man = [{id:'f1', day:iso(-5), ts:iso(-5) + 'T08:00', sec:9000, n:'Runde', km:70}]");
  r = cwP(a, cwA('verlaengern', 'diese:So')); ok(!r.ok && /längste Fahrt der letzten 4 Wochen dauerte 2:30 Std/.test(r.grund), r.grund); a.$('S.man = []');
  /* V1: harte Einheit nicht länger, Gegenvorschlag nächster lockerer Tag */
  r = cwP(a, cwA('verlaengern', 'diese:Di')); ok(!r.ok && /harte Einheit/.test(r.grund)); ok(r.gegen && r.gegen.ok && r.gegen.aktion === 'verlaengern' && r.gegen.ex.i !== 1 && r.gegen.ex.y.t === 'base', 'Gegenvorschlag: ' + JSON.stringify(r.gegen && r.gegen.titel));
  a.$("S.plan[2] = D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y')"); r = cwP(a, cwA('verlaengern', 'diese:Mi')); ok(!r.ok && /Fitness-Check verlängere ich nicht/.test(r.grund));
  /* V2: 75 % des Long Rides der Woche, Masters ×0,75; V4 */
  const b = await cwApp(); b.$("S.plan[3] = {...REST}; S.plan[6] = {...S.plan[6], m:400}");
  eq(b.$('coWuMehrMax(coWuWochen()[0], 2, false, {}, dstr(2)).max'), 120, 'Grundlage +60'); b.$('S.p.gap2 = true'); eq(b.$('coWuMehrMax(coWuWochen()[0], 2, false, {}, dstr(2)).max'), 105, 'Masters: +45');
  b.$('S.p.gap2 = false; S.plan[6] = {...S.plan[6], m:100}'); const m = JSON.parse(b.$('JSON.stringify(coWuMehrMax(coWuWochen()[0], 2, false, {}, dstr(2)))')); eq(m.max, 75, '75 % von 100'); ok(/zweiter Long Ride/.test(m.why));
  ok(/mehr als 10\u00a0%/.test(b.$(`coWuGrenz(coWuWochen()[0], S.plan.map((x, i) => i === 2 ? {...x, m:x.m + 60} : x), S.plan, {plus:1.1})`)), 'V4: über 110 %'); eq(b.$(`coWuGrenz(coWuWochen()[0], S.plan.map((x, i) => i === 2 ? {...x, m:x.m + 10} : x), S.plan, {plus:1.1})`), '', 'V4: bis 110 % frei');
  a.noErrors(); b.noErrors();
});
test('V6: Zusatzfahrt am Ruhetag höchstens 60 (vor hart 45), Woche behält einen Ruhetag, V4; verlaengern am Ruhetag wird zusatz', async () => {
  const a = await cwApp();
  let r = cwP(a, cwA('zusatz', 'diese:Fr', '', 60)); ok(r.ok, r.grund); eq([r.aktion, r.ex.k, r.ex.y.n, r.ex.y.m, r.ex.y.t], ['zusatz', 'add', 'Lockere Zusatzfahrt', 45, 'base']); eq(r.gs[0], 'Bis 45 Min. statt 1 Std.'); ok(/10\u00a0%/.test(r.grund), 'V4 bindet: ' + r.grund);
  r = cwP(a, cwA('verlaengern', 'diese:Mo')); ok(r.ok); eq([r.aktion, r.ex.y.m], ['zusatz', 45]); ok(/Dienstag steht eine harte Einheit/.test(r.grund), r.grund);
  eq(a.$(`coWuPruef(${JSON.stringify(cwA('zusatz', 'diese:Fr'))}).zeilen.length`), 1);
  a.$("S.plan[4] = D('base', 'Grundlage Z2', 45, 56, 72, '', 'x', 'y')"); r = cwP(a, cwA('zusatz', 'diese:Mo', '', 30)); ok(!r.ok && /mindestens einen vollen Ruhetag/.test(r.grund), r.grund);
  const b = await cwApp(); b.$("S.plan[6] = {...S.plan[6], m:400}; S.p.gap2 = true"); r = cwP(b, cwA('zusatz', 'diese:Fr', '', 60)); ok(r.ok); eq(r.ex.y.m, 45, 'Masters 45'); ok(/Erholungsrhythmus/.test(r.grund));
  b.$('coWuPh = w => ({key:\'taper\'})'); r = cwP(b, cwA('zusatz', 'diese:Fr')); ok(!r.ok && /Tapering/.test(r.grund), 'nicht im Tapering');
  a.noErrors(); b.noErrors();
});
test('V7, V8, V9, V12: krank (K+4 höchstens 1:30 mit Fieber-Satz, vor K+3 Gegenvorschlag mit Tag), verletzt, Tapering, Erholungswoche, vor dem Event, ruhiger Modus, müde, Hitze', async () => {
  const a = await cwKrank();
  let r = cwP(a, cwA('verlaengern', 'naechste:Do')); ok(r.ok, r.grund); eq([r.ex.k, r.ex.w, r.ex.i, r.ex.y.t, r.ex.y.m, !!r.ex.y.parts], ['len', a.$('S.wk + 1'), 3, 'base', 90, false], 'V12: Pendeltag → eine Grundlage, höchstens 1:30');
  ok(!/Höchstens/.test(r.grund)); ok(r.gs.includes('Gilt nur, wenn du dann 24 Stunden fieberfrei bist.'), r.grund); ok(/Krankheit/.test(r.grund), 'Grund nennt die Krankheit: ' + r.grund); ok(/fieberfrei/.test(r.ex.y.st));
  eq(r.titel, 'Donnerstag nächste Woche verlängern'); eq(r.zeilen[0].b.n, 'Pendeln mit dem Rad');
  r = cwP(a, cwA('verlaengern', 'naechste:Do', '', 180)); ok(r.ok); eq(r.gs[0], 'Bis 1:30 Std. statt 3 Std.');
  ok(/Ab Mittwoch nächste Woche geht es wieder, wenn du dann 24 Stunden fieberfrei bist/.test(a.$(`coWuPruef(${JSON.stringify(cwA('verlaengern', 'naechste:Mo'))}, {ohneGegen:true}).grund`)), 'ohne Gegenvorschlag: Tag, ab dem es wieder geht (V9)');
  r = cwP(a, cwA('verlaengern', 'naechste:Mo')); ok(!r.ok && r.grund === 'So kurz nach der Krankheit plane ich nichts Längeres ein.', r.grund);
  ok(r.gegen && r.gegen.ok && r.gegen.ex.i >= 2, 'Gegenvorschlag ab K+3: ' + (r.gegen && r.gegen.titel));
  r = cwP(a, cwA('zusatz', 'naechste:Sa')); ok(!r.ok && /keine zusätzliche Fahrt/.test(r.grund));
  r = cwP(a, cwA('verlaengern', 'naechste:So')); ok(!r.ok && /Long Ride nicht länger/.test(r.grund));
  /* V7: verletzt */
  const b = await cwApp(); b.$("coRule = () => ({id:'R0v', kn:null, calm:true})"); r = cwP(b, cwA('verlaengern', 'diese:Mi')); ok(!r.ok && /Schmerzen/.test(r.grund) && !r.gegen);
  /* V8 */
  b.$("coRule = () => ({id:'R1', kn:null, calm:true})"); r = cwP(b, cwA('verlaengern', 'diese:Mi')); ok(!r.ok && /Erholung im Vordergrund/.test(r.grund) && !r.gegen, 'R1');
  b.$("coRule = () => ({id:'OK', kn:null}); S.plan[0] = {...S.plan[0], feel:'tired'}"); r = cwP(b, cwA('verlaengern', 'diese:Mi')); ok(!r.ok && /müde/.test(r.grund) && /morgen/.test(r.grund), 'müde');
  b.$("S.plan[0] = {...REST}; S.p.recW = [S.wk]"); r = cwP(b, cwA('verlaengern', 'diese:Mi')); ok(!r.ok && /Erholungswoche/.test(r.grund), 'Erholungswoche'); ok(!r.gegen || r.gegen.ok);
  b.$("S.p.recW = []; S.p.subs = [{id:'k1', name:'Kriterium', date:'2026-11-13', prio:'B'}]"); r = cwP(b, cwA('verlaengern', 'diese:Mi')); ok(!r.ok && /zwei Tagen vor deinem Event/.test(r.grund), 'V5: 2 Tage vor B-Event');
  b.$("S.p.subs = []; wxDay = () => ({src:'api', tmax:31, tmin:25, tavg:28, eff:28})"); r = cwP(b, cwA('verlaengern', 'diese:Mi')); ok(!r.ok && /heiß \(bis 31 °C\)/.test(r.grund), 'Hitze');
  const c = await cwApp(); c.$("coWuPh = w => ({key:'taper'})"); r = cwP(c, cwA('verlaengern', 'diese:Mi')); ok(!r.ok && /Tapering/.test(r.grund)); ok(!r.gegen || (r.gegen.ok && r.gegen.aktion === 'tauschen'), 'im Tapering höchstens Long Ride tauschen');
  a.noErrors(); b.noErrors(); c.noErrors();
});
test('Wunsch nach mehr: Übernehmen und Rückgängig, nächste Woche über woApply (len/add mit Signatur), W11, KI-„keine“ mit Wunsch nach mehr wird geprüft statt abgelehnt, V10 härter', async () => {
  const a = await cwApp(), f = cwFake(a, () => ({status:200, body:cwA('verlaengern', 'diese:Mi', '', 0, 'Vorschlag: am Mittwoch länger.')})); a.page(null); a.$('bkUndo = null'); const before = a.$('JSON.stringify(S.plan)');
  await cwSend(a, 'Mittwoch habe ich frei und will länger fahren'); eq(f.n(), 1); eq(a.$('coWuSt.st'), 'vorschlag'); let t = a.text(); ok(/Vorschlag: Mittwoch verlängern/.test(t) && /Grundlage Zone 2 \(1:30 Std\.\)/.test(t) && /Übernehmen/.test(t), t.slice(0, 500));
  eq(a.$('JSON.stringify(S.plan)'), before, 'Vorschlag ändert nichts');
  a.w.coWuTake(0); eq([a.$('S.plan[2].m'), a.$('S.plan[2].wuLen')], [90, 60]); ok(/^Frage an den Coach: Mittwoch verlängern/.test(a.$('bkUndo.why'))); ok(/Mittwoch verlängert/.test(a.$('S.log[0].title')));
  eq(a.$('S.coach.wu.acc[0].z[0]'), a.$('dstr(2)'));
  const v = await a.$('bkGet(bkUndo.k)'); a.w.bkWriteRaw(v); const b0 = await boot({now:cwMon, store:a.store()}); eq(b0.$('JSON.stringify(S.plan)'), before, 'Rückgängig: Plan exakt wiederhergestellt');
  let r = null; ok(/schon einen Tag verlegt, getauscht oder verlängert/.test(a.$("coWuW11([dstr(4)], 'zusatz').block")), 'W11 (R1: Umbau)');
  /* nächste Woche: Zusatzfahrt am Freitag als Änderung der Woche */
  const c = await cwApp(); cwFake(c, () => ({status:200, body:cwA('zusatz', 'naechste:Fr', '', 60, '')})); c.page(null); await cwSend(c, 'Freitag nächste Woche eine Stunde locker'); eq(c.$('coWuSt.st'), 'vorschlag');
  c.w.coWuTake(0); const w1 = c.$('S.wk + 1'); eq(c.$(`S.ov[${w1}].ops[0].op`), 'add'); eq(c.$(`genWeek(S.p, ${w1})[4].n`), 'Lockere Zusatzfahrt'); eq(c.$(`genWeek(S.p, ${w1})[4].m`), 30, 'V4 der nächsten Woche');
  c.$(`S.ov[${w1}].ops[0].base = 'anders'`); eq(c.$(`genWeek(S.p, ${w1})[4].t`), 'rest', 'Signatur passt nicht mehr: Tag bleibt');
  /* woApply len direkt */
  const d = await cwApp(), w2 = d.$('S.wk + 1'); const sig = d.$(`coWuPreSig(${w2}, 2)`);
  d.$(`woAdd(${w2}, {op:'len', i:2, base:${JSON.stringify(sig)}, u:{...genWeek(S.p, ${w2})[2], m:135, wuLen:120}})`); eq(d.$(`genWeek(S.p, ${w2})[2].m`), 135, 'len angewendet');
  d.$(`S.ov[${w2}].ops[0].base = 'x'`); eq(d.$(`genWeek(S.p, ${w2})[2].m`), 120, 'falsche Signatur: unverändert'); eq(d.$(`genWeek(S.p, ${w2 + 1}).length`), 7);
  /* KI wählt „keine“, die Frage will aber mehr: die App prüft selbst (nicht pauschal ablehnen) */
  const e = await cwApp(); cwFake(e, () => ({status:200, body:cwA('keine', 'diese:Mi', '', 0, 'Eine längere Einheit schlägt der Coach hier nicht vor.')})); e.page(null);
  await cwSend(e, 'Mittwoch habe ich frei und möchte länger fahren'); eq(e.$('coWuSt.st'), 'vorschlag'); ok(!/nicht vor/.test(e.text()) && /Mittwoch verlängern/.test(e.text()), e.text().slice(0, 400));
  const g = await cwApp(); cwFake(g, () => ({status:200, body:cwA('keine', '', '', 0, 'Mehr Umfang schlägt der Coach hier nicht vor.')})); g.page(null);
  await cwSend(g, 'Ich will diese Woche mehr fahren'); eq(g.$('coWuSt.st'), 'keine'); ok(/An welchem Tag hast du denn Zeit\?/.test(g.text()) && !/würde ich so nicht ändern/.test(g.text()) && !/schlägt der Coach hier nicht vor/.test(g.text()), g.text().slice(0, 400));
  r = JSON.parse(g.$(`JSON.stringify(coWuPruef(${JSON.stringify(cwA('keine', 'diese:Mi'))}, {frage:'Am Mittwoch will ich härter fahren'}))`)); ok(!r.ok && /Härter oder zusätzlich hart plane ich nicht/.test(r.grund)); ok(r.gegen && r.gegen.ok && ['tauschen', 'verlaengern'].includes(r.gegen.aktion), 'V10: Gegenvorschlag');
  eq(g.$(`coWuPruef(${JSON.stringify(cwA('keine', 'diese:Mi'))}, {frage:'Mittwoch nur 45 Minuten, nicht länger'}).aktion`), 'keine', 'kürzer bleibt keine');
  eq(g.$("coWuText('Fahr am Mittwoch ruhig länger.')"), '', 'Textfilter der KI unverändert');
  /* Englisch ohne fehlende Übersetzungen */
  const miss = new Map(); for (const [ant, txt, k] of [[cwA('verlaengern', 'diese:Mi', '', 200), 'x'], [cwA('zusatz', 'diese:Fr', '', 60), 'x'], [cwA('verlaengern', 'diese:So'), 'x'], [cwA('verlaengern', 'diese:Di'), 'x'], [cwA('keine'), 'I want to ride more this week'], [cwA('verlaengern', 'naechste:Mi'), 'x']]) {
    const h = await cwApp(); cwFake(h, () => ({status:200, body:ant})); h.w.__iMiss = new Map(); await h.en(); h.page(null); await cwSend(h, txt); h.w.__iMiss.forEach((v, k2) => miss.set(k2, v)); h.noErrors(); }
  const k = await cwKrank(); cwFake(k, () => ({status:200, body:cwA('verlaengern', 'naechste:Do', '', 180)})); k.w.__iMiss = new Map(); await k.en(); k.page(null); await cwSend(k, 'x'); k.w.coWuTake(0); k.page(null); k.w.__iMiss.forEach((v, k2) => miss.set(k2, v));
  eq([...miss.keys()], [], 'fehlende Übersetzungen: ' + [...miss.values()].join(' | '));
  a.noErrors(); b0.noErrors(); c.noErrors(); d.noErrors(); e.noErrors(); g.noErrors(); k.noErrors();
});
test('Wunsch nach mehr: Hinweis „Wusstest du schon?“ (Knopf führt ins Feld „Frag den Coach“) und Neuigkeiten 231', async () => {
  const a = await cwApp(); ok(a.$("dykList().some(t => t[0] === 'cowumehr')"), 'Hinweis da'); eq(a.$("DYK.find(t => t[0] === 'cowumehr')[3]"), 'dykCoWu()');
  ok(/Mehr Zeit an einem freien Tag/.test(a.$("DYK.find(t => t[0] === 'cowumehr')[1]")));
  a.page('settings'); a.w.dykCoWu(); await a.tick(150); eq(a.$('document.activeElement && document.activeElement.id'), 'coWuIn', 'Cursor im Feld');
  const W = JSON.parse(a.$("JSON.stringify(WN_DATA['231'])")); eq(W.length, 1); ok(W[0].de && W[0].en && W[0].ic === 'cowu' && W[0].go === 'fn:dykCoWu');
  const b = await cwApp({team:''}); ok(!b.$("dykList().some(t => t[0] === 'cowumehr')"), 'ohne Pro-Code kein Hinweis');
  a.noErrors(); b.noErrors();
});

test('Korrekturrunde Wunsch nach mehr: V4 ohne Aufsummieren, Erholungsfahrt bleibt kurz, Woche ohne Long Ride, Krank-Ausnahme nur bis K+7, „nur am Mittwoch Zeit“, Hinweis bei entfallener Änderung, knappe Absage', async () => {
  /* V4: Bezug ist der Plan ohne Wunsch-Änderungen */
  const a = await cwApp(); a.$("S.plan[2] = {...S.plan[2], m:90, wuLen:60}; S.plan[4] = {...D('base', 'Lockere Zusatzfahrt', 30, 50, 65, '', 'x', 'y'), wuAdd:1}");
  eq(a.$('coWuBasis(S.plan)'), 475, 'Basis ohne Wunsch-Änderungen');
  let r = cwP(a, cwA('zusatz', 'diese:Fr', '', 60)); ok(!r.ok && /10\u00a0%/.test(r.grund), 'Zusatzfahrt verlängern: Woche schon voll: ' + r.grund);
  r = cwP(a, cwA('verlaengern', 'diese:Sa', '', 120)); ok(!r.ok, 'dritte Übernahme über 110 %: ' + r.grund);
  const b = await cwApp(); b.$("S.plan[2] = {...S.plan[2], m:90, wuLen:60}"); r = cwP(b, cwA('verlaengern', 'diese:Sa', '', 120)); ok(r.ok); eq(r.ex.y.m, 105, 'Rest bis 110 % der Basis (522 − 505 = 17, auf 15 abgerundet)');
  const P = JSON.parse(b.$(`(() => { const P = S.plan.map(x => ({...x})); P[5] = coWuPruef(${JSON.stringify(cwA('verlaengern', 'diese:Sa', '', 120))}).ex.y; return JSON.stringify(P); })()`));
  ok(P.reduce((s, x) => s + (x.m > 0 && x.t !== 'rest' ? x.m : 0), 0) <= Math.floor(475 * 1.1), 'Woche ≤ 110 %');
  /* Erholungsfahrt */
  b.$("S.plan[2] = D('rec', 'Erholungsfahrt', 40, 45, 55, '', 'x', 'y')"); r = cwP(b, cwA('verlaengern', 'diese:Mi')); ok(!r.ok && /Erholungsfahrt bleibt kurz/.test(r.grund)); ok(!r.gegen || r.gegen.ex.i !== 2, 'Gegenvorschlag anderer Tag');
  /* Woche ohne Long Ride: längste Fahrt der letzten 28 Tage + 30 */
  const c = await cwApp(); c.$("S.plan[6] = D('base', 'Grundlage Z2', 60, 56, 72, '', 'x', 'y'); S.plan[3] = {...REST}; S.man = [{id:'f1', day:iso(-3), ts:iso(-3) + 'T08:00', sec:4800, n:'Runde', km:40}]");
  r = cwP(c, cwA('verlaengern', 'diese:Sa', '', 200)); ok(r.ok); eq(r.ex.y.m, 105, '80 + 30, abgerundet'); ok(/längste Fahrt der letzten 4 Wochen/.test(r.grund), r.grund);
  /* R0k: Ausnahme nur bis K+7 */
  const d = await cwKrank(); d.$("coWuMehrCtx = ((f) => () => ({...f(), K:addD(iso(0), -10)}))(coWuMehrCtx)"); r = cwP(d, cwA('verlaengern', 'naechste:Do')); ok(!r.ok && /Erholung im Vordergrund/.test(r.grund), 'K+14 mit R0k: Ruhe-Sperre: ' + r.grund);
  /* zu früh nach Krankheit: Absage mit Gegenvorschlag nennt keinen zweiten Tag */
  const k = await cwKrank(); r = cwP(k, cwA('verlaengern', 'naechste:Mo')); ok(r.gegen && r.gegen.ok); eq(r.grund, 'So kurz nach der Krankheit plane ich nichts Längeres ein.');
  /* „nur am Mittwoch Zeit“ */
  eq(c.$("coWuMehrFrage('Ich habe nur am Mittwoch Zeit und will länger fahren')"), 'mehr'); eq(c.$("coWuMehrFrage('Mittwoch nur 45 Minuten, nicht länger')"), ''); eq(c.$("coWuMehrFrage('Am Mittwoch nur noch kurz, länger geht nicht')"), '');
  /* woApply: entfällt eine Wunsch-Änderung, steht ein Hinweis da */
  const e = await cwApp(), w = e.$('S.wk + 1'); e.$(`woAdd(${w}, {op:'len', i:2, base:'anders', u:{...D('base', 'Grundlage Z2', 135, 56, 72, '', 'x', 'y'), wuLen:120}})`);
  ok(/Deine Verlängerung „<span data-noi18n>Grundlage Z2<\/span>“ passt nach der Änderung nicht mehr/.test(e.$(`woNote(genWeek(S.p, ${w}), ${w})`)), 'Hinweis');
  e.$(`woDel(${w}, 0)`); eq(e.$(`woNote(genWeek(S.p, ${w}), ${w})`), '', 'Hinweis entfernt');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors(); k.noErrors(); e.noErrors();
});

/* ---------- Korrektur 30.11.2026: Pendeln aus/an, gesperrten Tag wieder freigeben (Fachregeln P1–P9) ----------
   Testwoche wie oben, dazu Pendeln: Mi Grundlage 60 auf Hin- und Rückweg verteilt (40 + 40), Do Pendeln (2 × 40). */
const CW_PD = "S.p.commuter = S.d.commuter = true; S.p.commute = S.d.commute = [false, false, true, true, false, false, false]; S.p.commuteMin = S.d.commuteMin = 40; S.plan[2] = splitComDay(S.p, S.plan[2], 2); S.plan[3] = comSes(S.p, 3)";
/* Testwoche ohne Pendeln am Do, Sweet Spot bleibt (für tag_wieder nach verlegter bzw. entfallener Einheit) */
const cwPd = (c, extra) => cwApp(c, CW_PD + '; ' + (extra || ''));
const cwDo = (a, ant, g) => (a.page(null), a.$(`coWuSt = {st:'vorschlag', res:coWuPruef(${JSON.stringify(ant)}), open:true}; coWuTake(${g ? 1 : 0})`));
const cwTake = async (a, txt, ant, g) => { cwFake(a, () => ({status:200, body:ant})); a.page(null); await cwSend(a, txt); const st = a.$('coWuSt.st'); a.w.coWuTake(g ? 1 : 0); return st; };

test('Pendeln aus (Nutzerabfolge): „Donnerstag nicht pendeln“ → Fahrt am Stück, Tag nicht gesperrt; „doch fahren“ → wieder Pendeln, zählt nicht für W11', async () => {
  const a = await cwPd(); a.$('bkUndo = null');
  const p = JSON.parse(a.$(`JSON.stringify(coWuPaket('Donnerstag nicht pendeln'))`)); eq([p.tage[2].art, p.tage[3].art, p.tage[3].gesperrt, p.tage[1].art], ['pendeln', 'pendeln', false, 'hart'], 'Pendeltage im Paket');
  const before = a.$('JSON.stringify(S.plan)');
  /* die KI wählt wie im Fehlerfall tag_frei: die App deutet es zu nicht_pendeln um */
  const st = await cwTake(a, 'Donnerstag nicht pendeln', cwA('tag_frei', 'diese:Do', '', 0, 'Suggestion: take Thursday off.')); eq(st, 'vorschlag');
  eq([a.$('S.plan[3].t'), a.$('S.plan[3].m'), !!a.$('S.plan[3].noCom'), !!a.$('S.blocked[3]'), !!a.$('S.plan[3].blocked')], ['base', 80, true, false, false], 'Fahrt am Stück, nicht gesperrt');
  eq(a.$('S.coach.wu.acc.length'), 1, 'normaler Wunsch für W11');
  ok(/Frage an den Coach: Donnerstag nicht pendeln/.test(a.$('bkUndo.why')), 'Schnappschuss mit Herkunft');
  /* „am Donnerstag will ich aber fahren“: Rücknahme, am selben Tag erlaubt (P1) */
  eq(await cwTake(a, 'Am Donnerstag will ich aber fahren', cwA('doch_pendeln', 'diese:Do', '', 0, 'Vorschlag: am Donnerstag wieder pendeln.')), 'vorschlag');
  eq([a.$('S.plan[3].t'), a.$('S.plan[3].m')], ['com', 80], 'wieder Pendeln'); eq(a.$('JSON.stringify(S.plan)'), before, 'Plan wie vorher');
  eq(a.$('S.coach.wu.acc.length'), 0, 'W11-Eintrag des zurückgenommenen Wunsches fällt weg, die Rücknahme zählt nicht');
  ok(cwP(a, cwA('kuerzen', 'diese:Sa', '', 45)).ok, 'danach geht heute noch ein Wunsch');
  /* auch direkt mit nicht_pendeln und nach dem Sperren mit tag_wieder statt doch_pendeln (KI-Wahl) */
  const b = await cwPd(); eq(await cwTake(b, 'I am not commuting on Thursday', cwA('nicht_pendeln', 'diese:Do', '', 0, 'Suggestion: no commute on Thursday.')), 'vorschlag'); ok(b.$('S.plan[3].noCom'));
  const r = cwP(b, cwA('tag_wieder', 'diese:Do')); ok(r.ok && r.aktion === 'doch_pendeln', 'tag_wieder ohne Sperre nach „nicht pendeln“ wird doch_pendeln: ' + r.grund);
  a.noErrors(); b.noErrors();
});

test('Altfall: Tag gesperrt (tag_frei) → „Donnerstag doch fahren“ → tag_wieder: ursprüngliche Einheit zurück, Paket art frei, Rückgängig', async () => {
  const a = await cwPd(); a.$('bkUndo = null'); const before = a.$('JSON.stringify(S.plan)');
  eq(await cwTake(a, 'Donnerstag geht gar nicht', cwA('tag_frei', 'diese:Do', '', 0, 'Vorschlag: Donnerstag frei.')), 'vorschlag'); ok(a.$('S.blocked[3]'), 'gesperrt (wie bisher)');
  const p = JSON.parse(a.$(`JSON.stringify(coWuPaket('Donnerstag doch fahren'))`)); eq([p.tage[3].art, p.tage[3].gesperrt], ['frei', false], 'selbst gesperrter Tag: art frei, nicht gesperrt');
  const K = await cwLib('coach-wunsch'); ok(K.kiWuPaket(p) && K.kiWuPaket(p).tage[3].art === 'frei', 'Server nimmt das Paket mit pendeln und frei an');
  ok(cwP(a, cwA('kuerzen', 'diese:Do', '', 30)).grund.includes('gesperrt'), 'andere Aktionen bleiben am gesperrten Tag gesperrt');
  const after1 = a.$('JSON.stringify(S.plan)');
  eq(await cwTake(a, 'Am Donnerstag will ich aber fahren', cwA('tag_wieder', 'diese:Do', '', 0, 'Vorschlag: Donnerstag wieder freigeben.')), 'vorschlag');
  eq(a.$('JSON.stringify(S.plan)'), before, 'ursprüngliche Einheit zurück'); ok(!a.$('S.blocked[3]'), 'frei'); eq(a.$('S.coach.wu.acc.length'), 0, 'W11-Eintrag weg');
  ok(/Frage an den Coach: Donnerstag wieder freigeben/.test(a.$('bkUndo.why')));
  const v = await a.$('bkGet(bkUndo.k)'); a.w.bkWriteRaw(v); const b = await boot({now:cwMon, store:a.store()}); eq(b.$('JSON.stringify(S.plan)'), after1, 'Rückgängig: wieder gesperrt'); ok(b.$('S.blocked[3]'));
  /* doch_pendeln an einem gesperrten Pendeltag gibt ihn frei */
  const r = cwP(b, cwA('doch_pendeln', 'diese:Do')); ok(r.ok && r.aktion === 'tag_wieder' && r.ex.k === 'frei', 'doch_pendeln am gesperrten Tag → tag_wieder');
  a.noErrors(); b.noErrors();
});

test('Reiner Pendeltag und geteilter Tag: nicht_pendeln wie „Heute nicht pendeln“ (P7, lrcComLim); kein Pendeltag, nächste Woche, Eventtag', async () => {
  const a = await cwPd(), c = await cwPd();
  let r = cwP(a, cwA('nicht_pendeln', 'diese:Mi')); ok(r.ok, r.grund); eq(r.ex.k, 'nocom');
  c.$('toggleCom(2)'); eq(r.zeilen, [`Mittwoch: „${c.$('S.plan[2].n')}“ am Stück statt auf Hin- und Rückweg (${c.$('mm(S.plan[2].m)')}).`], 'gleich wie in der Wochenansicht');
  a.$("S.plan[6] = D('long', 'Long Ride', 75, 56, 75, '', 'x', 'y')"); r = cwP(a, cwA('nicht_pendeln', 'diese:Do')); ok(r.ok, r.grund); ok(/\(1 Std\.\)/.test(r.zeilen[0]), 'Grenze R6: Long Ride 75 → höchstens 60 am Stück: ' + r.zeilen[0]);
  a.$("S.plan[1] = splitComDay(S.p, S.plan[1], 1)"); ok(a.$('S.plan[1].parts[0].iv'), 'geteilte Intervalle'); r = cwP(a, cwA('nicht_pendeln', 'diese:Di')); ok(r.ok, r.grund);
  eq(r.ex, {k:'nocom', i:1});
  /* F70: zusätzlich gependelter Ruhetag wird wieder Ruhetag, mit passendem Text */
  a.$("S.plan[3] = {...comSes(S.p, 3), comRest:{...REST}}"); r = cwP(a, cwA('nicht_pendeln', 'diese:Do')); ok(r.ok, r.grund); eq(r.zeilen[0], 'Donnerstag: wieder Ruhetag statt Pendeln.');
  r = cwP(a, cwA('nicht_pendeln', 'diese:Sa')); ok(!r.ok && /kein Pendeln geplant/.test(r.grund), 'P9: kein Pendeltag'); ok(!a.$('S.blocked[5]'), 'nie gesperrt');
  r = cwP(a, cwA('nicht_pendeln', 'naechste:Do')); ok(!r.ok && /nächste Woche .*in den Details des Tages/.test(r.grund), 'P8: nächste Woche in den Details des Tages: ' + r.grund);
  r = cwP(a, cwA('doch_pendeln', 'naechste:Do')); ok(!r.ok && /in den Details des Tages/.test(r.grund));
  r = cwP(a, cwA('doch_pendeln', 'diese:Do')); ok(!r.ok && /pendelst du schon/.test(r.grund));
  /* P6: zusätzlich pendeln am Ruhetag → Verweis auf die Zusatzfahrt mit Gegenvorschlag */
  r = cwP(a, cwA('doch_pendeln', 'diese:Fr')); ok(!r.ok && /Zusatzfahrt/.test(r.grund), r.grund); ok(r.gegen && r.gegen.ok && r.gegen.aktion === 'zusatz', 'Gegenvorschlag: lockere Zusatzfahrt');
  r = cwP(a, cwA('doch_pendeln', 'diese:Sa')); ok(!r.ok && /Zusatzfahrt/.test(r.grund) && !r.gegen, 'Trainingstag: kein Pendeln dazu');
  /* Umdeutung nur am Pendeltag */
  a.setNow(cwMon); eq(a.$(`coWuPruef(${JSON.stringify(cwA('tag_frei', 'diese:Sa'))}, {frage:'Samstag nicht pendeln'}).aktion`), 'tag_frei', 'kein Pendeltag: bleibt tag_frei');
  eq(a.$(`coWuPruef(${JSON.stringify(cwA('tag_frei', 'diese:Mi'))}, {frage:"I can't commute on Wednesday"}).aktion`), 'nicht_pendeln', 'Englisch: commut');
  eq(a.$(`coWuPruef(${JSON.stringify(cwA('tag_frei', 'diese:Mi'))}, {frage:'Mittwoch geht gar nicht'}).aktion`), 'tag_frei', 'ohne Pendelwort bleibt tag_frei');
  /* Eventtag bleibt gesperrt */
  a.$("S.plan[6] = D('race', 'Eventtag: Testrennen Nord', 300, 60, 80, '', 'x', 'y'); blockDay(6, true)");
  r = cwP(a, cwA('tag_wieder', 'diese:So')); ok(!r.ok && /Eventtag/.test(r.grund), 'Eventtag: ' + r.grund);
  eq(JSON.parse(a.$(`JSON.stringify(coWuPaket('x'))`)).tage[6].gesperrt, true, 'gesperrter Eventtag bleibt im Paket gesperrt');
  a.setNow(cwMon + 2 * 864e5); r = cwP(a, cwA('tag_wieder', 'diese:Mo')); ok(!r.ok && /Vergangene/.test(r.grund), 'Vergangenheit');
  a.noErrors(); c.noErrors();
});

test('tag_wieder nach verlegter und nach entfallener Einheit; P3 erneut verschoben; P4 zwei harte Tage → Gegenvorschlag locker statt hart; P1 harte Einheit', async () => {
  /* verlegt: Do Sweet Spot wandert auf Fr, tag_wieder holt ihn zurück */
  const a = await cwApp(); a.$('blockDay(3); save()'); eq(a.$('S.plan[4].from'), 3, 'verlegt auf Fr');
  let r = cwP(a, cwA('tag_wieder', 'diese:Do')); ok(r.ok, r.grund); eq(r.zeilen.map(z => z.i), [3, 4], 'Do zurück, Fr frei'); eq(r.hin.length, 0);
  cwDo(a, cwA('tag_wieder', 'diese:Do')); eq([a.$('S.plan[3].n'), a.$('S.plan[4].t')], ['Sweet Spot 3×12', 'rest'], 'zurückgeholt, nicht doppelt');
  /* P3: verlegte Einheit erneut verschoben → nur der Tag wird frei */
  const b = await cwApp(); b.$('blockDay(3); moveDay(4, 0); save()'); eq(b.$('S.plan[0].from'), 4);
  r = cwP(b, cwA('tag_wieder', 'diese:Do')); ok(r.ok, r.grund); ok(/liegt inzwischen auf einem anderen Tag/.test(r.grund), r.grund); eq(r.zeilen.length, 1); eq(r.zeilen[0].p, {n:'', blocked:false}, 'Ruhetag');
  cwDo(b, cwA('tag_wieder', 'diese:Do')); eq(b.$("S.plan.filter(x => x.n === 'Sweet Spot 3×12').length"), 1, 'nicht doppelt'); ok(!b.$('S.blocked[3]'));
  /* entfallen (tag_frei mit drop) und harte Einheit: P1 erst mit der Einheit im Plan zählt sie nicht mehr */
  const c = await cwApp(); c.$("S.plan[5] = {...D('thr', 'Schwelle 2×15', 70, 95, 100, '', 'x', 'y'), iv:{wu:15, reps:2, work:15, rest:5, lo:95, hi:100, cd:10}}; save()");
  r = cwP(c, cwA('tag_frei', 'diese:Do')); ok(r.ok && r.ex.drop && r.hw === 1); cwDo(c, cwA('tag_frei', 'diese:Do')); eq(c.$('S.coach.wu.acc[0].h'), 1);
  r = cwP(c, cwA('tag_wieder', 'diese:Do')); ok(r.ok, r.grund); eq(r.zeilen[0].p.n, 'Sweet Spot 3×12', 'entfallene Einheit zurück');
  cwDo(c, cwA('tag_wieder', 'diese:Do')); eq(c.$('S.coach.wu.acc.length'), 0, 'Einheit wieder im Plan: Eintrag fällt ganz weg');
  /* P4: inzwischen ist Mi hart → zwei harte Tage → ablehnen, Gegenvorschlag am Tag selbst locker statt hart */
  const d = await cwApp(); d.$("S.plan[5] = {...D('thr', 'Schwelle 2×15', 70, 95, 100, '', 'x', 'y'), iv:{wu:15, reps:2, work:15, rest:5, lo:95, hi:100, cd:10}}; save()");
  cwDo(d, cwA('tag_frei', 'diese:Do')); d.$("S.plan[2] = {...D('thr', 'Schwelle 3×10', 70, 95, 100, '', 'x', 'y'), iv:{wu:15, reps:3, work:10, rest:5, lo:95, hi:100, cd:10}}; save()");
  r = cwP(d, cwA('tag_wieder', 'diese:Do')); ok(!r.ok && /zwei harte Tage/.test(r.grund), r.grund); ok(r.gegen && r.gegen.ok && r.gegen.ex.easy, 'Gegenvorschlag locker');
  ok(/wieder freigeben, locker statt hart/.test(r.gegen.titel), r.gegen.titel); eq(r.gegen.zeilen[0].p.n, 'Locker statt hart');
  cwDo(d, cwA('tag_wieder', 'diese:Do'), true); eq([d.$('S.plan[3].n'), !!d.$('S.blocked[3]'), !!d.$('S.plan[3].adapted')], ['Locker statt hart', false, true], 'übernommen');
  eq(JSON.parse(d.$('JSON.stringify(S.coach.wu.acc)')).map(q => [q.h, q.r, q.z.length]), [[1, 1, 0]], 'harte Einheit fehlt weiter: zählt für „2 in 14 Tagen“, nicht für W11');
  ok(cwP(d, cwA('kuerzen', 'diese:Sa', '', 45)).ok, 'W11 frei');
  /* P4 auch vor dem Event (W7) */
  const e = await cwApp({}, "S.p.subs = [{id:'k1', name:'Kriterium Rheinau', date:'2026-11-14', prio:'B'}]"); e.$('blockDay(3, true); save()');
  r = cwP(e, cwA('tag_wieder', 'diese:Do')); ok(!r.ok && /vor deinem Event/.test(r.grund), r.grund); ok(r.gegen && r.gegen.ex.easy, 'Gegenvorschlag locker');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors(); e.noErrors();
});

test('Ruhiger Modus (P5) und Tapering: doch_pendeln und nicht_pendeln erlaubt, tag_wieder nur ohne harte Einheit; Englisch', async () => {
  const a = await cwPd(); a.$("coRule = () => ({id:'R0v', kn:null, calm:true})");
  let r = cwP(a, cwA('nicht_pendeln', 'diese:Do')); ok(r.ok, r.grund); cwDo(a, cwA('nicht_pendeln', 'diese:Do'));
  r = cwP(a, cwA('doch_pendeln', 'diese:Do')); ok(r.ok, 'doch_pendeln erlaubt: ' + r.grund);
  a.$('blockDay(2, true); blockDay(1, true); save()');
  r = cwP(a, cwA('tag_wieder', 'diese:Mi')); ok(r.ok, 'lockere Einheit zurück: ' + r.grund);
  r = cwP(a, cwA('tag_wieder', 'diese:Di')); ok(!r.ok && /Erholung im Vordergrund/.test(r.grund), r.grund); ok(r.gegen && r.gegen.ok && r.gegen.ex.easy, 'Gegenvorschlag locker statt hart');
  const b = await cwPd(); b.$("coWuPh = w => ({key:'taper'})");
  ok(cwP(b, cwA('nicht_pendeln', 'diese:Do')).ok, 'Tapering: nicht_pendeln'); b.$('blockDay(2, true); save()'); ok(cwP(b, cwA('tag_wieder', 'diese:Mi')).ok, 'Tapering: tag_wieder');
  await b.en(); r = cwP(b, cwA('nicht_pendeln', 'diese:Sa')); ok(!/[äöüß]/.test(b.w.trText(r.grund)), 'Englisch: ' + b.w.trText(r.grund));
  r = cwP(b, cwA('nicht_pendeln', 'naechste:Do')); ok(!/[äöüß]/.test(b.w.trText(r.grund)), 'Englisch: ' + b.w.trText(r.grund));
  a.noErrors(); b.noErrors();
});

test('Server und Schema: neue Aktionen und Arten gleich in App, Server, Prompt und Probeskript', async () => {
  const K = await cwLib('coach-wunsch'), {KI_WU_PROMPT} = await cwLib('coach-wunsch-prompt'), a = await cwApp();
  ['nicht_pendeln', 'doch_pendeln', 'tag_wieder'].forEach(x => { ok(K.KI_WU_AKTIONEN.includes(x) && KI_WU_PROMPT.includes(x), x); eq(K.kiWuAntwort({...CW_OK, aktion:x, tag:'diese:Do', minuten:0}).aktion, x); });
  eq(a.$('JSON.stringify(CO_WU_AKT)'), JSON.stringify([...K.KI_WU_AKTIONEN, ...K.KI_WU_AKT2])); ok(K.KI_WU_ART.includes('pendeln') && K.KI_WU_ART.includes('frei'));
  const t0 = cwPk().tage[0]; eq(K.kiWuPaket(cwPk({tage:[{...t0, art:'pendeln', min:80}, {...t0, wd:'Di', art:'frei'}]})).tage.map(x => x.art), ['pendeln', 'frei']);
  const py = await (await fetch('../tools/coach-probe.py', {cache:'no-store'})).text(); eq(JSON.parse(py.match(/SCHEMA_WU = json\.loads\('''(.*)'''\)/)[1]), K.KI_WU_SCHEMA);
  ok(/"aktion":"nicht_pendeln"/.test(KI_WU_PROMPT) && /I'm not commuting on Thursday/.test(KI_WU_PROMPT) && /"aktion":"tag_wieder"/.test(KI_WU_PROMPT) && /nie tag_frei/.test(KI_WU_PROMPT), 'Beispiele DE/EN im Prompt');
  a.noErrors();
});

/* ---------- F43: Nachfragen in „Frag den Coach“ (Faden aus höchstens 3 Fragen, nur im Speicher, Paket w2 mit verlauf) ---------- */
/* Server-Attrappe, die nur die Anfragen an /api/coach-wunsch zählt (k = 1, 2, …) */
const cwFakeN = (a, fn) => { let k = 0; return cwFake(a, b => fn(b, ++k)); };
const cwNf = async (a, t) => { a.$(`coWuSt.txt = ${JSON.stringify(t)}`); await a.w.coWuSend(1); await a.tick(20); };
const cwVl = o => ({f:'Morgen habe ich nur 45 Minuten', aktion:'kuerzen', tag:'diese:Di', nach:'keiner', minuten:45, thema:'plan', g:'Vorschlag: Dienstag kürzen. Kürzer, der Kern bleibt.', ...(o || {})});
const cwFit = {v:1, stufe:'voll', pause:false, trend:'steigt leicht', form:'ausgewogen', ftp:{watt:245, alterWochen:3, quelle:'check', alt:false}, umfang:{stdWoche:[6, 6.5, 7, 7], trend:'gleich', geschaetzt:false}, erfuellung:{erledigt:20, geplant:24}, bestwerte:null,
  plan:{phase:'Aufbau', woche:5, wochenGesamt:20, eventInTagen:100, eventArt:'rennen', startForm:null}};

test('F43 Nachfragen: Faden auf der Karte, Paket mit verlauf (Inhalt, Längen, ohne Namen), keine Grenze, Zähler, nichts in S', async () => {
  const a = await cwApp(), Q = [cwA('kuerzen', 'diese:Di', '', 45, 'Vorschlag: die Einheit am Dienstag auf deine 45 Minuten kürzen, der Kern bleibt. Locker heißt hier ruhig und gleichmäßig fahren.'), cwA('verlaengern', 'diese:Sa', '', 0, 'Vorschlag: am Samstag mehr Zeit.'), cwQ('plan', 'Am Dienstag bleiben die 45 Minuten, der Samstag bleibt locker.')];
  const f = cwFakeN(a, (b, k) => ({status:200, body:Q[k - 1] || cwQ('plan', 'x')})); a.page(null);
  await cwSend(a, 'Alex hier: vor dem Testrennen Nord morgen nur 45 Minuten'); eq(a.$('coWuSt.st'), 'vorschlag'); eq(a.$('coWuSt.fd'), a.$('iso(0)')); eq(a.$('coWuSt.faden.length'), 0);
  const d = a.w.document; ok(d.getElementById('coWuNf') && !d.getElementById('coWuIn'), 'Feld „Nachfragen“ unter dem Vorschlag statt des Felds oben');
  ok(/Nachfragen/.test(a.text()) && !/Bis zu \S+ Nachfragen/.test(a.text()) && /Übernehmen/.test(a.text()), 'Vorschlag bleibt stehen: ' + a.text().slice(0, 400));
  await cwNf(a, 'und dafür Samstag länger?'); eq(f.n(), 2);
  const b2 = f.log.filter(x => x.u === '/api/coach-wunsch')[1].b; eq(b2.v, 'w4'); eq(b2.wunsch, 'und dafür Samstag länger?'); eq(b2.verlauf.length, 1);
  const v = b2.verlauf[0]; eq(Object.keys(v), ['f', 'aktion', 'tag', 'nach', 'minuten', 'thema', 'g']); eq([v.aktion, v.tag, v.nach, v.minuten, v.thema], ['kuerzen', 'diese:Di', 'keiner', 45, 'plan']);
  ok(!/Alex|Testrennen|Nord/.test(JSON.stringify(b2.verlauf)) && /dem Event/.test(v.f), 'ohne Vorname und Eventnamen: ' + v.f); ok(v.f.length <= 140 && v.g.length <= 200 && v.g.length > 20, 'Längen: ' + v.g);
  ok(/^Mein Vorschlag: Dienstag kürzen\./.test(v.g), 'angezeigter Text: ' + v.g);
  eq(a.$('coWuSt.st'), 'vorschlag'); eq(a.$('coWuSt.faden.length'), 1); let t = a.text();
  ok(/Alex hier/.test(t) && /und dafür Samstag länger\?/.test(t) && /Samstag verlängern/.test(t), 'frühere Runde und aktuelle Runde sichtbar: ' + t.slice(0, 600)); ok(!/in diesem Faden/.test(t), 'keine Restanzeige');
  const K = await cwLib('coach-wunsch'); eq(K.kiWuPaket(b2), b2, 'Server nimmt das Paket der App unverändert an');
  await cwNf(a, 'warum?'); eq(f.n(), 3); const b3 = f.log.filter(x => x.u === '/api/coach-wunsch')[2].b; eq(b3.verlauf.length, 2); eq(b3.verlauf.map(x => x.aktion), ['kuerzen', 'verlaengern']); eq(b3.verlauf[1].f, 'und dafür Samstag länger?');
  eq(a.$('coWuSt.st'), 'antwort'); t = a.text(); ok(/Am Dienstag bleiben die 45 Minuten/.test(t), 'Zahl aus dem Verlauf erlaubt: ' + t.slice(0, 600));
  ok(d.getElementById('coWuNf') && !/in diesem Faden/.test(t) && /Neue Frage/.test(t), 'nach 3 Fragen weiter ein Feld');
  await cwNf(a, 'und noch was?'); eq(f.n(), 4, 'vierte Frage im Faden geht raus'); eq(f.log.filter(x => x.u === '/api/coach-wunsch')[3].b.verlauf.length, 3, 'drei Runden im Paket');
  eq(a.$('S.coach.wu.n'), 4, 'jede Nachfrage zählt zu den Fragen des Tages'); ok(!/dafür Samstag|faden/.test(a.$('JSON.stringify(S)')) && !/dafür Samstag/.test(JSON.stringify(a.store())), 'Faden nie in S oder im Speicher');
  const h = d.getElementById('fx-cowu').innerHTML; ok(!/<button(?![^>]*min-(height|width):44px)/.test(h), 'Tippflächen 44 pt'); ok(!/<input(?![^>]*min-height:44px)/.test(h));
  a.w.coWuDrop(1); ok(d.getElementById('coWuIn') && !d.getElementById('coWuNf'), '„Neue Frage“ beginnt einen neuen Faden'); eq(a.$('coWuSt.faden'), undefined);
  await cwSend(a, 'Morgen nur 45 Minuten'); eq(f.log.filter(x => x.u === '/api/coach-wunsch')[4].b.verlauf, undefined, 'neuer Faden ohne Verlauf');
  /* Grenze des Tages: Nachfrage wird nicht gesendet, Faden bleibt */
  a.$('S.coach.wu.n = CO_WU_N; render()'); ok(/keine Fragen mehr frei/.test(a.text()) && !d.getElementById('coWuNf'), 'keine Fragen mehr: kein Feld'); await cwNf(a, 'und warum?'); eq(f.n(), 5);
  a.noErrors();
});

test('F43 Nachfragen: Gesundheitswort in der Nachfrage → nichts gesendet; Verlauf ohne Gesundheitswörter und ohne Fitness ohne Steckbrief', async () => {
  const a = await cwApp(), f = cwFake(a, () => ({status:200, body:cwA('kuerzen', 'diese:Di', '', 45, '')})); a.page(null);
  await cwSend(a, 'Morgen nur 45 Minuten'); eq(f.n(), 1); await cwNf(a, 'und das Knie tut weh'); eq(f.n(), 1, 'nichts gesendet'); eq(a.$('coWuSt.st'), 'gesund'); eq(a.$('coWuSt.faden'), undefined, 'Faden endet');
  await cwSend(a, 'Morgen nur 45 Minuten'); await cwNf(a, 'Fieber seit gestern, und Samstag?'); eq(f.n(), 2); eq(a.$('coWuSt.st'), 'gesund');
  const vl = (rs, fit) => JSON.parse(a.$(`JSON.stringify(coWuVerlauf(${JSON.stringify(rs)}, ${!!fit}, 'de'))`));
  const krank = {f:'Samstag länger?', res:{ok:false, typ:'keine', aktion:'verlaengern', grund:'So kurz nach der Krankheit plane ich nichts Längeres ein.', zeilen:[], hin:[], ant:{aktion:'verlaengern', tag:'diese:Sa', nach:'keiner', minuten:0, grund:''}}};
  eq(vl([krank])[0].g, '', 'Text mit Gesundheitswort geht nicht mit'); eq(vl([krank])[0].aktion, 'verlaengern');
  const fit = {f:'Bin ich fit?', res:{ok:false, typ:'antwort', aktion:'antwort', thema:'fitness', grund:'Deine FTP liegt bei 245 W.', ant:cwQ('fitness', 'x')}};
  eq(vl([fit])[0].g, '', 'Fitness-Antwort ohne Steckbrief im Paket: ohne Text'); eq(vl([fit], true)[0].g, 'Deine FTP liegt bei 245 W.'); eq(vl([fit])[0].thema, 'fitness');
  eq(vl([krank, fit, krank]).length, 2, 'höchstens 2 frühere Runden');
  const lang = {f:'x'.repeat(200), res:{ok:false, typ:'antwort', aktion:'antwort', thema:'plan', grund:'y'.repeat(300), ant:cwQ('plan', 'x')}}; const L = vl([lang]); eq([L[0].f.length, L[0].g.length], [140, 200], 'Längen begrenzt');
  a.noErrors();
});

test('F43 Nachfragen: Server weist ungültigen Verlauf ab (Anzahl, fremde Schlüssel, Längen, Typen, Größe, Fitness ohne Steckbrief)', async () => {
  const K = await cwLib('coach-wunsch'), w2 = o => ({...cwPk(), v:'w2', ...(o || {})});
  eq(K.kiWuPaket(w2({verlauf:[cwVl()]})).verlauf, [cwVl()], 'gültiger Verlauf bleibt'); eq(K.kiWuPaket(w2({verlauf:[cwVl(), cwVl({aktion:'antwort', tag:'keiner', minuten:0, thema:'wissen', g:''})]})).verlauf.length, 2);
  eq(K.KI_WU_VL_N, 2); eq(K.KI_WU_VL_MAX, 2048);
  [[cwVl(), cwVl(), cwVl()], [], 'x', {0:cwVl()}, [{...cwVl(), datum:'2026-11-09'}], [(({g, ...x}) => x)(cwVl())], [cwVl({f:'x'.repeat(301)})] /* F65: Grenze 300 */, [cwVl({f:''})], [cwVl({f:'   '})], [cwVl({g:'y'.repeat(201)})], [cwVl({g:3})],
    [cwVl({minuten:45.5})], [cwVl({minuten:700})], [cwVl({aktion:'haerter'})], [cwVl({tag:'Di'})], [cwVl({nach:'uebernaechste:Mo'})], [cwVl({thema:'gesundheit'})], [cwVl({thema:'wissen'})], ['x'], [null],
    [cwVl({aktion:'antwort', thema:'fitness', g:'Deine FTP liegt bei 245 W.'})], [cwVl({f:'€'.repeat(140), g:'€'.repeat(200)}), cwVl({f:'€'.repeat(140), g:'€'.repeat(200)})]]
    .forEach(vl => eq(K.kiWuPaket(w2({verlauf:vl})), undefined, 'abgewiesen: ' + JSON.stringify(vl).slice(0, 80)));
  ok(K.kiWuPaket(w2({verlauf:[cwVl({aktion:'antwort', thema:'fitness', g:''})]})), 'Fitness-Runde ohne Text geht ohne Steckbrief');
  eq(K.kiWuPaket(w2({verlauf:[cwVl({g:'a\u0000b'})]})).verlauf[0].g, 'a b', 'Steuerzeichen bereinigt');
  eq(K.kiWuPaket({...cwPk(), verlauf:[cwVl()]}), cwPk(), 'w1 (ältere App) ohne Verlauf');
  /* App-Paket mit Steckbrief und Fitness-Verlauf besteht die Prüfung */
  const a = await cwApp(); const p = JSON.parse(a.$(`JSON.stringify({...coWuPaket('und warum?', [{f:'Bin ich fit?', res:{ok:false, typ:'antwort', aktion:'antwort', thema:'fitness', grund:'Deine Form ist ausgewogen.', ant:{aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'fitness', grund:'x'}}}]), fit:${JSON.stringify(cwFit)}})`));
  eq(p.verlauf[0].g, '', 'ohne Zustimmung kein Fitness-Text'); ok(K.kiWuPaket(p), 'Paket der App gültig'); a.noErrors();
});

test('F43 Nachfragen: Fadenende bei Übernehmen, Verwerfen, Schließen, Tageswechsel; während der Anfrage gesperrt; Fehler lassen den Faden stehen', async () => {
  const a = await cwApp(), f = cwFakeN(a, (b, k) => ({status:200, body:k === 2 ? cwA('tauschen', 'diese:Di', 'diese:Do', 0, 'Tausch.') : cwQ('plan', 'Am Dienstag steht die harte Einheit.')})); a.page(null); const d = a.w.document;
  await cwSend(a, 'Warum ist Dienstag hart?'); await cwNf(a, 'dann lieber Dienstag und Donnerstag tauschen'); eq(a.$('coWuSt.st'), 'vorschlag'); eq(a.$('coWuSt.faden.length'), 1);
  a.w.coWuTake(0); eq(a.$('coWuSt.st'), 'done'); eq(a.$('coWuSt.faden'), undefined, 'Übernehmen beendet den Faden'); ok(!d.getElementById('coWuNf')); eq(a.$('S.plan[1].n'), 'Sweet Spot 3×12');
  await cwNf(a, 'und warum?'); eq(f.n(), 2, 'nach dem Übernehmen keine Nachfrage');
  for (const end of ['coWuDrop()', 'coWuDrop(1)']) { await cwSend(a, 'Warum ist Dienstag hart?'); ok(d.getElementById('coWuNf')); a.$(end); eq(a.$('coWuSt.faden'), undefined, end); ok(!d.getElementById('coWuNf')); }
  /* Tageswechsel */
  await cwSend(a, 'Warum ist Dienstag hart?'); const n0 = f.n(); a.$('coWuSt.fd = iso(-1); render()'); eq(a.$('coWuSt.st'), 'leer', 'Tageswechsel beendet den Faden'); ok(!d.getElementById('coWuNf'));
  await cwSend(a, 'Warum ist Dienstag hart?'); a.$('coWuSt.fd = iso(-1)'); await cwNf(a, 'und warum?'); eq(f.n(), n0 + 1, 'nach Tageswechsel geht keine Nachfrage raus');
  /* während der Anfrage: Knöpfe gesperrt; Antwort nach dem Schließen ändert die Anzeige nicht, zählt aber */
  const b = await cwApp(); let go; const g = cwFakeN(b, (x, k) => k === 1 ? {status:200, body:cwA('tauschen', 'diese:Di', 'diese:Do', 0, 'Tausch.')} : new Promise(r => { go = () => r({status:200, body:cwQ('plan', 'Am Dienstag steht die harte Einheit.')}); })); b.page(null);
  await cwSend(b, 'Dienstag und Donnerstag tauschen'); b.$("coWuSt.txt = 'und warum?'"); const pr = b.w.coWuSend(1); await b.tick(10);
  ok(b.$('!!coWuSt.busy'), 'läuft'); ok([...b.w.document.querySelectorAll('#fx-cowu button')].every(x => x.disabled), 'alle Knöpfe gesperrt'); ok(/Moment, ich überlege kurz/.test(b.text()));
  b.$('coWuSt = {st:"leer", txt:"", open:false}'); go(); await pr; await b.tick(10); eq(b.$('coWuSt.st'), 'leer', 'Anzeige bleibt'); eq(b.$('S.coach.wu.n'), 2, 'zählt trotzdem'); eq(g.n(), 2);
  /* Netzfehler und offline in der Nachfrage: Faden und Vorschlag bleiben, Hinweis unter dem Feld */
  const c = await cwApp(); cwFakeN(c, (x, k) => k === 1 ? {status:200, body:cwA('tauschen', 'diese:Di', 'diese:Do', 0, 'Tausch.')} : 'netz'); c.page(null);
  await cwSend(c, 'Dienstag und Donnerstag tauschen'); await cwNf(c, 'und warum?'); eq(c.$('coWuSt.st'), 'vorschlag'); eq(c.$('coWuSt.nfErr'), 'netz'); ok(/nicht geklappt/.test(c.text()) && /Übernehmen/.test(c.text()));
  eq(c.$('coWuSt.txt'), 'und warum?', 'Satz bleibt im Feld');
  Object.defineProperty(c.w.navigator, 'onLine', {configurable:true, get:() => false}); await cwNf(c, 'und warum?'); eq(c.$('coWuSt.nfErr'), 'offline'); ok(/Du bist offline/.test(c.text()));
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('F43 Nachfragen: knappe Nachfrage mit der vorigen Frage geprüft (Wunsch nach mehr, Pendeln, Ruhetag); Zahlen nur aus dem Verlauf, keine fremden', async () => {
  const a = await cwApp(), P = (ant, frage, vl) => JSON.parse(a.$(`JSON.stringify(coWuPruef(${JSON.stringify(ant)}, {frage:${JSON.stringify(frage)}${vl ? ', verlauf:' + JSON.stringify(vl) : ''}}))`));
  const mehr = [cwVl({f:'Ich will diese Woche mehr fahren', aktion:'keine', tag:'keiner', minuten:0, g:'Nenn einen Tag.'})];
  let r = P(cwA('keine', 'diese:Sa', '', 0, 'Nenn den Tag.'), 'und am Samstag?', mehr); ok(r.ok && r.aktion === 'verlaengern', 'knapp: Richtung der vorigen Frage: ' + r.grund);
  eq(P(cwA('keine', 'diese:Sa', '', 0, 'Nenn den Tag.'), 'und am Samstag?').aktion, 'keine', 'ohne Verlauf wie bisher');
  eq(P(cwA('keine', 'diese:Sa', '', 0, 'Dafür passt nichts.'), 'und kürzer?', mehr).aktion, 'keine', '„und kürzer?“ übernimmt kein „mehr“');
  eq(P(cwA('keine', 'diese:Sa', '', 0, 'Dafür passt nichts.'), 'Am Samstag habe ich einen Termin und kann gar nicht fahren', mehr).aktion, 'keine', 'langer eigener Satz: keine Übernahme');
  ok(a.$(`(() => { coWuNach = coWuNachCtx([{f:'Morgen nur 45 Minuten', g:''}]); try { return coWuMehrFrage('und dafür Samstag länger?'); } finally { coWuNach = null; } })()`) === 'mehr', '„nur 45“ der vorigen Frage bremst die eigene Richtung nicht');
  eq(a.$('coWuNach'), null, 'Kontext nach der Prüfung wieder leer');
  /* Ruhetag: „und warum?“ nach einer Ruhetag-Frage gilt als Ruhetag-Frage */
  const rt = [cwVl({f:'Warum ist Montag Ruhetag?', aktion:'antwort', tag:'keiner', minuten:0, g:'Ruhe gehört zum Training.'})];
  eq(P(cwQ('plan', 'Das ist nicht so wichtig.'), 'und warum?').quelle, 'ki'); eq(P(cwQ('plan', 'Das ist nicht so wichtig.'), 'und warum?', rt).quelle, 'ersatz', 'Ruhetag nicht kleinreden, auch in der Nachfrage');
  /* Zahlen: aus früheren Antworten erlaubt, fremde nicht */
  const z = [cwVl({g:'Vorschlag: Dienstag kürzen. Die Einheit dauert dann 35 Minuten.'})];
  eq(P(cwQ('plan', 'Die 35 Minuten am Dienstag bleiben locker.'), 'und warum?').quelle, 'ersatz', 'ohne Verlauf: fremde Zahl');
  eq(P(cwQ('plan', 'Die 35 Minuten am Dienstag bleiben locker.'), 'und warum?', z).quelle, 'ki', 'Zahl aus dem Verlauf');
  eq(P(cwQ('plan', 'Die 55 Minuten am Dienstag bleiben locker.'), 'und warum?', z).quelle, 'ersatz', 'andere Zahl weiter gesperrt');
  eq(P(cwQ('plan', 'Die 35 Minuten am Dienstag bleiben locker.'), 'und warum?', [cwVl({f:'Geht es in 35 Minuten?', g:'Kürzer, der Kern bleibt.'})]).quelle, 'ersatz', 'Zahl nur aus dem angezeigten Text, nicht aus dem Satz der Person');
  /* Fitness: Minuten aus dem Verlauf erlaubt, Watt nur aus dem Steckbrief */
  const F = (t, vl) => a.$(`(() => { coWuNach = ${vl ? `coWuNachCtx(${JSON.stringify(vl)})` : 'null'}; try { return coWuText(${JSON.stringify(t)}, {frage:'und warum?', fit:${JSON.stringify(cwFit)}}); } finally { coWuNach = null; } })()`);
  eq(F('Die 35 Minuten am Dienstag passen zu deiner ausgewogenen Form.'), '', 'Fitness ohne Verlauf: fremde Minuten');
  ok(F('Die 35 Minuten am Dienstag passen zu deiner ausgewogenen Form.', z), 'Fitness: Minuten aus dem Verlauf');
  eq(F('Deine FTP liegt bei 35 W.', z), '', 'Watt nur aus dem Steckbrief'); ok(F('Deine FTP liegt bei 245 W.', z), 'Watt aus dem Steckbrief');
  /* Pendeln: „und Donnerstag auch?“ nach „Mittwoch nicht pendeln“ deutet tag_frei am Pendeltag um */
  const b = await cwApp({}, "S.p.commuter = S.d.commuter = true; S.p.commute = S.d.commute = [false, false, false, true, false, false, false]; S.p.commuteMin = S.d.commuteMin = 40; S.plan[3] = comSes(S.p, 3)");
  const Q = (frage, vl) => JSON.parse(b.$(`JSON.stringify(coWuPruef(${JSON.stringify(cwA('tag_frei', 'diese:Do', '', 0, ''))}, {frage:${JSON.stringify(frage)}${vl ? ', verlauf:' + JSON.stringify(vl) : ''}}))`)).aktion;
  eq(Q('und Donnerstag auch?'), 'tag_frei'); eq(Q('und Donnerstag auch?', [cwVl({f:'Mittwoch nicht pendeln', aktion:'nicht_pendeln', tag:'diese:Mi', minuten:0})]), 'nicht_pendeln', 'knapp: Pendeln aus der vorigen Frage');
  a.noErrors(); b.noErrors();
});

test('F43 Nachfragen: Englisch ohne deutsche Reste, Verlauf in der Sprache der App', async () => {
  const a = await cwApp(); const f = cwFakeN(a, (b, k) => ({status:200, body:k === 1 ? cwA('tauschen', 'diese:Di', 'diese:Do', 0, '') : cwQ('plan', 'Two hard days in a row tire you more than they help.')}));
  a.w.__iMiss = new Map(); await a.en(); a.page(null); await cwSend(a, 'Swap Tuesday and Thursday'); await cwNf(a, 'and why?'); await cwNf(a, 'and then?');
  eq([...a.w.__iMiss.keys()], [], 'fehlende Übersetzungen: ' + [...a.w.__iMiss.values()].join(' | '));
  const box = a.w.document.getElementById('fx-cowu').textContent; ok(!/in this thread/.test(box) && /“Swap Tuesday and Thursday”/.test(box), box.slice(0, 500));
  ok(!/Vorschlag|Dienstag|Donnerstag|tauschen|Nachfrage/.test(box), 'keine deutschen Reste: ' + box);
  const v = f.log.filter(x => x.u === '/api/coach-wunsch')[1].b; eq(v.sprache, 'en'); ok(/^My suggestion: /.test(v.verlauf[0].g) && !/Dienstag|tauschen/.test(v.verlauf[0].g), 'Verlauf auf Englisch: ' + v.verlauf[0].g);
  /* Feld „Nachfragen“ auf Englisch */
  const b = await cwApp(); cwFake(b, () => ({status:200, body:cwQ('plan', 'Tuesday is hard.')})); b.w.__iMiss = new Map(); await b.en(); b.page(null); await cwSend(b, 'Why is Tuesday hard?');
  const t = b.w.document.getElementById('fx-cowu'); ok(/Follow-up/.test(t.textContent) && t.querySelector('#coWuNf').placeholder === 'e.g. And why?' && /Send follow-up/.test(t.innerHTML), t.textContent);
  eq([...b.w.__iMiss.keys()], [], 'fehlende Übersetzungen');
  a.noErrors(); b.noErrors();
});

test('F43 Nachfragen: Hinweis „Wusstest du schon?“ mit Anker, Neuigkeiten 232, Datenschutz Abschnitt 8, Prompt VERLAUF', async () => {
  const a = await cwApp(); eq(a.$("DYK.find(t => t[0] === 'cowunach')[3]"), 'dykCoWu()'); ok(a.$("dykList().some(t => t[0] === 'cowunach')"), 'Hinweis mit Pro-Code sichtbar');
  a.page('settings'); a.w.dykCoWu(); await a.tick(150); eq(a.$('document.activeElement && document.activeElement.id'), 'coWuIn', 'Knopf führt ins Feld');
  const W = JSON.parse(a.$("JSON.stringify(WN_DATA['232'])")), x = W.find(y => /Nachfragen/.test(y.de)); ok(x && x.en && x.ic === 'cowu' && x.go === 'fn:dykCoWu', 'Neuigkeit 232: ' + JSON.stringify(W));
  const ds = a.w.lglDs(); ok(/Bei Nachfragen gehen die vorigen Sätze und Antworten dieses Gesprächs mit, höchstens sechs Runden\./.test(ds), 'Datenschutz nennt den Verlauf (F54: höchstens sechs Runden)');
  a.w.__iMiss = new Map(); await a.en(); a.$('document.body.insertAdjacentHTML("beforeend", `<div id="dsx">${lglDs()}</div>`); i18nDom(document.getElementById("dsx"))'); eq([...a.w.__iMiss.keys()], [], 'Datenschutz englisch');
  ok(/previous sentences and answers of this conversation are included, at most six rounds/.test(a.$('document.getElementById("dsx").textContent')));
  a.$("document.body.insertAdjacentHTML('beforeend', `<div id='dykx'>${esc(DYK.find(t => t[0] === 'cowunach')[1])}</div>`); i18nDom(document.getElementById('dykx'))"); eq([...a.w.__iMiss.keys()], [], 'Hinweis englisch'); ok(/Just ask a follow-up/.test(a.$("document.getElementById('dykx').textContent")));
  const {KI_WU_PROMPT} = await cwLib('coach-wunsch-prompt'); ok(/VERLAUF \(nur bei Nachfragen\)/.test(KI_WU_PROMPT) && /Es zählt nur\s+der neueste Satz/.test(KI_WU_PROMPT) && /Gültig ist allein tage/.test(KI_WU_PROMPT) && /genau einer Aktion, nie mit zwei/.test(KI_WU_PROMPT) && /nie aus dem Verlauf/.test(KI_WU_PROMPT), 'Prompt-Abschnitt VERLAUF');
  const bsp = KI_WU_PROMPT.match(/Nachfrage "Und warum nicht hart\?".*?(\{"aktion".*\})/)[1]; ok(a.$(`coWuText(${JSON.stringify(JSON.parse(bsp).grund)}, {frage:'Und warum nicht hart?'})`), 'Beispiel besteht die Prüfung der App');
  const py = await (await fetch('../tools/coach-probe.py', {cache:'no-store'})).text(); ok(/Nachfragen \(F43, Paket w2 mit verlauf\)/.test(py), 'Probeskript nennt den Verlauf');
  a.noErrors(); const b = await cwApp({team:''}); ok(!b.$("dykList().some(t => t[0] === 'cowunach')"), 'ohne Pro-Code nicht'); b.noErrors();
});

/* ---------- F43, Korrekturen nach Code- und Designprüfung ---------- */
test('P3 über Kennung vid: zwei gleiche „Grundlage Z2“ (eine verschoben) und Pendeltag zur Extra-Z2 melden nicht „verlegt“; Wochenansicht und tag_wieder', async () => {
  /* Fall 1: Mi Grundlage Z2 gesperrt und entfallen, Sa Grundlage Z2 per moveDay auf Fr verschoben */
  const a = await cwApp(); a.$('blockDay(2, true); moveDay(5, 4); save()');
  ok(a.$('S.plan[2].held.vid'), 'zurückgehaltene Einheit mit Kennung'); eq(a.$('S.plan[4].vid'), undefined, 'per moveDay verschobene Einheit ohne fremde Kennung');
  eq(a.$('wkFreiNeu(2).weg'), false, 'nicht verlegt');
  let r = cwP(a, cwA('tag_wieder', 'diese:Mi')); ok(r.ok && !/liegt inzwischen/.test(r.grund), r.grund); eq(r.zeilen[0].p.n, 'Grundlage Z2', 'Einheit kommt zurück');
  a.$('unblockDay(2); save()'); eq([a.$('S.plan[2].n'), a.$('S.plan[2].m'), a.$('S.plan[2].vid')], ['Grundlage Z2', 60, undefined], 'Wochenansicht: Einheit zurück, ohne Kennung');
  /* Fall 2: Sa Grundlage Z2 gesperrt (entfallen), Do-Pendeln per toggleCom bzw. nicht_pendeln zur Grundlage Z2 am Stück */
  for (const how of ['toggleCom(3)', 'cwDo']) {
    const b = await cwPd(); b.$('blockDay(5, true); save()');
    if (how === 'cwDo') cwDo(b, cwA('nicht_pendeln', 'diese:Do')); else b.$(how + '; save()');
    eq([b.$('S.plan[3].n'), !!b.$('S.plan[3].noCom')], ['Grundlage Z2', true], how + ': Extra-Z2');
    eq(b.$('wkFreiNeu(5).weg'), false, how + ': nicht verlegt');
    r = cwP(b, cwA('tag_wieder', 'diese:Sa')); ok(r.ok && !/liegt inzwischen/.test(r.grund), r.grund); eq(r.zeilen[0].p.n, 'Grundlage Z2');
    cwDo(b, cwA('tag_wieder', 'diese:Sa')); eq([b.$('S.plan[5].n'), b.$('S.plan[5].m'), !!b.$('S.blocked[5]')], ['Grundlage Z2', 90, false], how + ': tag_wieder holt die Einheit zurück');
    b.noErrors();
  }
  /* echte Verlegung bleibt erkannt (Kennung wandert mit moveDay mit); Altstand ohne vid: nie „verlegt“ */
  const c = await cwApp(); c.$('blockDay(3); moveDay(4, 0); save()'); eq(c.$('S.plan[0].vid'), c.$('S.plan[3].held.vid')); eq(c.$('wkFreiNeu(3).weg'), true, 'erneut verschoben: verlegt');
  c.$('c0 = S.plan[3].held.vid; S.plan.forEach(x => { delete x.vid; if (x.held) delete x.held.vid; }); save()'); eq(c.$('wkFreiNeu(3).weg'), false, 'Altstand ohne vid: altes Verhalten');
  a.noErrors(); c.noErrors();
});

test('W11-Rücknahme nur für den passenden Wunsch: doch_pendeln nimmt nicht_pendeln zurück, tag_wieder nimmt tag_frei zurück, alte Einträge ohne Aktion bleiben', async () => {
  const a = await cwPd(); cwDo(a, cwA('nicht_pendeln', 'diese:Do')); eq(a.$('S.coach.wu.acc[0].a'), 'nicht_pendeln', 'Aktion im Eintrag');
  const ds = a.$('dstr(3)'), set = acc => a.$(`coWuTag(); S.coach.wu.acc = ${JSON.stringify(acc)}`), aks = () => JSON.parse(a.$('JSON.stringify(S.coach.wu.acc)')).map(q => q.a || '-');
  const E = [{d:'2026-11-09', z:[ds], e:1, h:0, a:'tag_frei'}, {d:'2026-11-09', z:[ds], e:0, h:0, a:'nicht_pendeln'}, {d:'2026-11-09', z:[ds], e:0, h:0}, {d:'2026-11-09', z:[ds], e:0, h:0, a:'kuerzen'}];
  set(E); a.w.coWuRueck({aktion:'doch_pendeln', ex:{i:3}, back:true}); eq(aks(), ['tag_frei', '-', 'kuerzen'], 'doch_pendeln: nur nicht_pendeln');
  set(E); a.w.coWuRueck({aktion:'tag_wieder', ex:{i:3}, back:true}); eq(aks(), ['nicht_pendeln', '-', 'kuerzen'], 'tag_wieder: nur tag_frei');
  set([{d:'2026-11-09', z:[ds], e:1, h:1, a:'tag_frei'}]); a.w.coWuRueck({aktion:'tag_wieder', ex:{i:3}, back:false});
  eq(JSON.parse(a.$('JSON.stringify(S.coach.wu.acc)')), [{d:'2026-11-09', z:[], e:0, h:1, r:1, a:'tag_frei'}], 'harte Einheit fehlt weiter: bleibt mit r:1');
  /* Ablauf: kürzen am Do, dann nicht pendeln und doch pendeln → der Eintrag fürs Kürzen bleibt */
  const b = await cwPd(); cwDo(b, cwA('kuerzen', 'diese:Sa', '', 45)); b.$('S.coach.wu.acc[0].z = [dstr(3)]'); cwDo(b, cwA('nicht_pendeln', 'diese:Do')); cwDo(b, cwA('doch_pendeln', 'diese:Do'));
  eq(JSON.parse(b.$('JSON.stringify(S.coach.wu.acc)')).map(q => q.a), ['kuerzen'], 'fremder Wunsch am selben Tag bleibt');
  a.noErrors(); b.noErrors();
});

test('F43 Design: Fokus nach dem Senden im Feld, Vorlesen über #coWuLive (Antwort, Vorschlag, Absage, Fehler, Englisch), Kopf ohne Label im Faden, Hinweis behält den Faden', async () => {
  const L = [cwQ('plan', 'Am Dienstag steht die harte Einheit.'), 'netz', cwA('kuerzen', 'diese:Di', '', 45, 'Vorschlag: Dienstag kürzen.')];
  const a = await cwApp(), f = cwFakeN(a, (b, k) => L[k - 1] === 'netz' ? 'netz' : {status:200, body:L[k - 1] || cwQ('plan', 'x')}); a.page(null); const d = a.w.document, act = () => a.$('document.activeElement && document.activeElement.id'), live = () => d.getElementById('coWuLive').textContent;
  ok(d.getElementById('coWuLive') && !d.getElementById('app').contains(d.getElementById('coWuLive')) && d.getElementById('coWuLive').getAttribute('aria-live') === 'polite' && d.getElementById('coWuLive').classList.contains('sr-only'), 'dauerhafter Bereich außerhalb von #app');
  await cwSend(a, 'Warum ist Dienstag hart?'); await a.tick(80); eq(act(), 'coWuNf', 'erste Frage: Cursor im Feld „Nachfragen“'); eq(live(), 'Alex, am Dienstag steht die harte Einheit.', 'Antwort vorgelesen');
  ok(!d.querySelector('label[for="coWuIn"]') && !d.getElementById('coWuIn'), 'im Faden kein Label ohne Feld');
  await cwNf(a, 'und warum?'); await a.tick(80); eq(act(), 'coWuNf', 'Fehler: Cursor bleibt im Feld'); ok(/nicht geklappt/.test(live()), 'Fehler vorgelesen: ' + live());
  await cwNf(a, 'dann kürzen'); await a.tick(80); eq(act(), 'coWuNf'); ok(/Mein Vorschlag: Dienstag kürzen\.$/.test(live()) && !/Alex|Klar/.test(live()), 'Vorschlag vorgelesen: ' + live()); eq(f.n(), 3);
  /* Hinweis „Wusstest du schon?“ bei laufendem Faden: Faden bleibt, Cursor in „Nachfragen“ */
  a.page('settings'); a.w.dykCoWu(); await a.tick(150); eq(a.$('coWuSt.st'), 'vorschlag', 'Faden bleibt'); eq(a.$('coWuSt.faden.length'), 1, 'Fehler zählt nicht als Runde'); eq(act(), 'coWuNf', 'Cursor in „Nachfragen“');
  /* Absage und erster Fehler ohne Faden */
  const b = await cwApp(); cwFakeN(b, (x, k) => k === 1 ? {status:200, body:cwA('keine', '', '', 0, 'Dafür passt nichts.')} : 'netz'); b.page(null); const bl = () => b.w.document.getElementById('coWuLive').textContent;
  await cwSend(b, 'Alles umwerfen'); await b.tick(80); ok(/^Das würde ich so nicht ändern\. /.test(bl()), 'Absage vorgelesen: ' + bl()); eq(b.$('document.activeElement && document.activeElement.id'), 'coWuNf');
  b.w.coWuDrop(1); await cwSend(b, 'Warum ist Dienstag hart?'); await b.tick(80); eq(b.$('coWuSt.st'), 'fehler'); eq(b.$('document.activeElement && document.activeElement.id'), 'coWuIn', 'Fehler bei der ersten Frage: Cursor im Feld'); ok(/nicht geklappt/.test(bl()));
  ok(b.w.document.querySelector('label[for="coWuIn"]'), 'ohne Faden: Label am Feld');
  /* Faden beendet, während die Nachfrage läuft: weder Fokus noch Vorlesen */
  const c = await cwApp(); let go; cwFakeN(c, (x, k) => k === 1 ? {status:200, body:cwQ('plan', 'Erste Antwort.')} : new Promise(r => { go = () => r({status:200, body:cwQ('plan', 'Spät.')}); })); c.page(null);
  await cwSend(c, 'Warum ist Dienstag hart?'); await c.tick(80); c.$("coWuSt.txt = 'und warum?'"); const pr = c.w.coWuSend(1); await c.tick(10);
  c.$('coWuDrop()'); go(); await pr; await c.tick(80); eq(c.w.document.getElementById('coWuLive').textContent, 'Alex, erste Antwort.', 'nichts Neues vorgelesen'); ok(!c.w.document.getElementById('coWuNf'));
  /* Englisch */
  const e = await cwApp(); cwFake(e, () => ({status:200, body:cwA('tauschen', 'diese:Di', 'diese:Do', 0, '')})); await e.en(); e.page(null); await cwSend(e, 'Swap Tuesday and Thursday'); await e.tick(80);
  const el = e.w.document.getElementById('coWuLive').textContent; ok(/^Sure, Alex\. .* My suggestion: /.test(el) && !/[äöüß]|Vorschlag|Dienstag/.test(el), 'Englisch vorgelesen: ' + el);
  e.$("coWuSt = {...coWuSt, st:'fehler', code:'netz'}"); ok(!/[äöüß]/.test(e.$('coWuLiveTxt(coWuSt)')) && e.$('coWuLiveTxt(coWuSt)'), 'Fehler auf Englisch: ' + e.$('coWuLiveTxt(coWuSt)'));
  a.noErrors(); b.noErrors(); c.noErrors(); e.noErrors();
});

/* ---------- F44: Rückfrage statt Raten, Fehlschläge zählen nicht, W11 gelockert (Fachregeln R1–R16) ---------- */
const cwRf = (grund, optionen) => ({aktion:'rueckfrage', tag:'keiner', nach:'keiner', minuten:0, thema:'plan', grund, optionen});
const cwO = (aktion, tag, nach, minuten) => ({aktion, tag, nach:nach || 'keiner', minuten:minuten || 0});
/* Übernehmen wie über die Karte (coWuDo nach erneuter Prüfung); Ergebnis: Prüfergebnis */
const cwUeb = (a, ant) => { const r = cwP(a, ant); if (r.ok) a.$(`coWuDo(coWuPruef(${JSON.stringify(ant)}))`); return r; };

test('F44 Zähler: Ersatztext, nicht verstanden, 502, Netzfehler und verworfene Rückfrage zählen nicht gegen 100; alle Anfragen zählen gegen 200; 429 sperrt die App nicht', async () => {
  const a = await cwApp(), R = [{status:200, body:cwQ('ablehnen', 'Nimm 250 Watt.')}, {status:200, body:{spruch:'falsche Form'}}, {status:502, body:{error:'ki'}}, 'netz',
    {status:200, body:cwRf('Welchen Tag meinst du?', [cwO('verlaengern', 'diese:Sa', '', 120)])}, {status:200, body:cwA('keine', '', '', 0, 'Dafür passt nichts.')}];
  const f = cwFake(a, b => R[+b.wunsch.split(' ')[1] - 1]); a.page(null);
  const st = []; for (let k = 0; k < R.length; k++) { await cwSend(a, 'Frage ' + (k + 1)); st.push([a.$('S.coach.wu.n'), a.$('S.coach.wu.r')]); }
  eq(st, [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 6]], 'n: nur die verwertbare Antwort; r: jede Anfrage');
  eq(f.n(), 6); ok(/Diese Woche noch 99 Fragen/.test(a.$("(coWuSt = {st:'leer', txt:'', open:true}, coWuUi())").replace(/<[^>]+>/g, ' ')), 'Rest'); a.$('coWuTag().r = 150'); ok(/Diese Woche noch 50 Fragen/.test(a.$('coWuUi()').replace(/<[^>]+>/g, ' ')), 'Rest aus beiden Zählern');
  /* 429 vom Server: nur die Meldung, der Zähler wird nicht vollgesetzt */
  const b = await cwApp(), g = cwFake(b, () => ({status:429, body:{error:'rate'}})); b.page(null);
  await cwSend(b, 'Mittwoch geht gar nicht'); eq([b.$('S.coach.wu.n'), b.$('S.coach.wu.r')], [0, 1], '429 setzt den Zähler nicht voll'); ok(/Diese Woche habe ich schon viele Anfragen von dir bekommen\. Ab Montag geht es wieder\./.test(b.text()) && !/noch \d+ Fragen?/i.test(b.text()), 'Meldung ohne Rest');
  await cwSend(b, 'Donnerstag geht gar nicht'); eq(g.n(), 2, 'neue Anfrage bleibt möglich'); ok(/Diese Woche habe ich schon viele Anfragen von dir bekommen/.test(b.text()), 'Textzeile');
  a.noErrors(); b.noErrors();
});

test('F44 200er-Grenze: die 200. Anfrage geht noch raus, die 201. nicht, auch wenn noch Fragen frei sind; neue Woche wieder frei', async () => {
  const a = await cwApp(), f = cwFake(a, () => ({status:200, body:cwQ('ablehnen', 'Nimm 250 Watt.')})); a.page(null);
  a.$("coWuTag(); S.coach.wu.r = 199; S.coach.wu.n = 2"); await cwSend(a, 'Frage 200'); eq(f.n(), 1, '200. Anfrage'); eq(a.$('S.coach.wu.r'), 200);
  await cwSend(a, 'Frage 201'); eq(f.n(), 1, '201. Anfrage geht nicht raus'); eq(a.$('coWuSt.code'), 'grenze'); ok(/Diese Woche habe ich schon viele Anfragen/.test(a.text()));
  a.w.coWuDrop(1); ok(/Diese Woche habe ich schon viele Anfragen/.test(a.text()) && !/Diese Woche noch/.test(a.text()), 'Fußzeile nennt die Grenze');
  eq([a.$('CO_WU_R'), a.$('CO_WU_N')], [200, 100]); const K = await cwLib('coach-wunsch'); eq(K.KI_WU_MAXN, a.$('CO_WU_R'), 'gleich der Grenze am Server');
  a.setNow(cwMon + 864e5); await cwSend(a, 'Neuer Tag'); eq(f.n(), 1, 'neuer Tag, gleiche Woche: weiter Grenze'); a.setNow(cwMon + 7 * 864e5); await cwSend(a, 'Neue Woche'); eq(f.n(), 2, 'neue Woche');
  a.noErrors();
});

test('F44 R1/R2: Entlastungen frei, ein Umbau je Tag, Sperre je Zieltag nur für Umbauten; krank gemeldet, dann mehrere Wünsche', async () => {
  const a = await cwApp(); a.page(null); a.$("coRule = () => ({id:'OK', kn:null})");
  /* [Aktion, erwartet ok, Text bei Ablehnung] – alles am selben Tag (Montag) */
  const T = [[cwA('kuerzen', 'diese:Sa', '', 60), true], [cwA('leichter', 'diese:Mi'), true], [cwA('tauschen', 'diese:Di', 'diese:Do'), true],
    [cwA('tauschen', 'diese:Sa', 'diese:So'), false, /schon einen Tag verlegt, getauscht oder verlängert/], [cwA('tag_frei', 'diese:Do'), true], [cwA('erholungswoche'), false, /schon einen Tag verlegt/]];
  T.forEach(([ant, ok1, rx], k) => { const r = cwUeb(a, ant); eq(r.ok, ok1, `Zeile ${k + 1} ${ant.aktion}: ${r.grund}`); if (rx) ok(rx.test(r.grund), r.grund); });
  eq(a.$('S.coach.wu.acc.map(q => q.a).join()'), 'kuerzen,leichter,tauschen,tag_frei', 'übernommen');
  /* Dienstag: Umbau auf einen Tag, den schon ein Umbau geändert hat (R2), Entlastung dort geht */
  a.setNow(cwMon + 864e5); let r = cwP(a, cwA('tauschen', 'diese:Di', 'diese:Mi')); ok(!r.ok && /diesen Tag/.test(r.grund), 'R2: ' + r.grund);
  r = cwP(a, cwA('leichter', 'diese:Di')); ok(r.ok, 'Entlastung auf dem Umbau-Tag: ' + r.grund);
  /* alte Einträge ohne Aktion gelten als Umbau, die Reise zählt nicht */
  const b = await cwApp(); b.$("coRule = () => ({id:'OK', kn:null}); coWuTag(); S.coach.wu.acc = [{d:iso(0), z:[dstr(2)], e:0, h:0}]");
  ok(/schon einen Tag verlegt/.test(cwP(b, cwA('tauschen', 'diese:Sa', 'diese:So')).grund), 'alter Eintrag ohne Aktion = Umbau'); ok(cwP(b, cwA('kuerzen', 'diese:Mi', '', 30)).ok, 'Entlastung trotzdem');
  ok(cwP(b, cwA('reise', 'diese:Mi')).ok, 'Reise zählt nicht');
  /* Nachgestellt: krank gemeldet (ruhiger Modus), dann mehrere Wünsche am selben Tag */
  const c = await cwApp(); c.page(null); c.w.feelDay(0, 'sick'); ok(c.$('coWuCalm()'), 'ruhiger Modus nach Krankmeldung');
  const W = [cwA('kuerzen', 'diese:Sa', '', 45), cwA('leichter', 'diese:Do'), cwA('tag_frei', 'diese:Mi'), cwA('locker', 'diese:Do')];
  W.forEach(ant => { const r1 = cwUeb(c, ant); ok(r1.ok, `nach Krankmeldung ${ant.aktion} ${ant.tag}: ${r1.grund}`); });
  eq(c.$('S.coach.wu.acc.length'), 4, 'vier Entlastungen an einem Tag'); /* die Entlastungen verbrauchen das Kontingent nicht: ein Umbau geht noch (sofern nicht ruhiger Modus), ein zweiter nicht */
  const rc = cwUeb(c, cwA('tauschen', 'diese:Sa', 'diese:So')); ok(rc.ok || /Erholung im Vordergrund/.test(rc.grund), 'Umbau nach vier Entlastungen: ' + rc.grund);
  if (rc.ok) ok(/schon einen Tag verlegt/.test(cwP(c, cwA('erholungswoche')).grund), 'zweiter Umbau am Tag nicht');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('F44 R3: weitere Entlastung rechnet vom aktuellen Stand und macht nur leichter; R4: verlegte Einheit wandert nicht noch einmal', async () => {
  const a = await cwApp(); a.page(null);
  let r = cwUeb(a, cwA('kuerzen', 'diese:Do', '', 45)); ok(r.ok); const x1 = JSON.parse(a.$('JSON.stringify(S.plan[3])'));
  r = cwP(a, cwA('leichter', 'diese:Do')); ok(r.ok, r.grund); const y = r.ex.y || r.zeilen[0].p;
  ok(a.$(`coWuLeichter(S.plan[3], ${JSON.stringify(r.ex.y || {})})`) || y.m <= x1.m, 'leichter als der gekürzte Stand'); ok(y.m <= x1.m, `${y.m} ≤ ${x1.m}`);
  a.$(`coWuDo(coWuPruef(${JSON.stringify(cwA('leichter', 'diese:Do'))}))`); ok(a.$('S.plan[3].m') <= x1.m, 'übernommen ohne Rückfall auf orig');
  r = cwP(a, cwA('leichter', 'diese:Do')); ok(!r.ok && r.grund === 'Diese Einheit ist schon so leicht.', r.grund);
  /* locker nach leichter: easyDay brach bei adapted stumm ab, jetzt vom aktuellen Stand */
  const b = await cwApp(); b.page(null); cwUeb(b, cwA('leichter', 'diese:Do')); const m1 = b.$('S.plan[3].m');
  r = cwUeb(b, cwA('locker', 'diese:Do')); ok(r.ok, r.grund); eq(b.$('S.plan[3].n'), 'Locker statt hart'); ok(b.$('S.plan[3].m') <= m1, 'nicht länger'); eq(b.$('S.plan[3].orig.n'), 'Sweet Spot 3×12', 'Original bleibt für „Originaleinheit wiederherstellen“');
  /* leichter nach locker: vom lockeren Stand, nicht wieder die harte Einheit */
  const c = await cwApp(); c.page(null); cwUeb(c, cwA('locker', 'diese:Do')); r = cwP(c, cwA('leichter', 'diese:Do')); ok(r.ok, r.grund);
  ok(!/Sweet Spot/.test(r.zeilen[0].p.n) && r.zeilen[0].p.m <= 60, 'nicht vom Original: ' + JSON.stringify(r.zeilen[0]));
  /* R4 */
  const d = await cwApp(); d.page(null); r = cwUeb(d, cwA('tag_frei', 'diese:Do')); ok(r.ok && !r.ex.drop, 'Do wandert auf Fr'); ok(d.$('S.plan[4].moved'));
  r = cwP(d, cwA('tag_frei', 'diese:Fr')); ok(r.ok && r.ex.drop === true && /entfällt/.test(r.zeilen[0]), 'zweites tag_frei: entfällt');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('F44 R8: nach Krankmeldung bis Kranktag + 2 keine harte Einheit und kein Long Ride neu, Fitness-Check nicht vor Kranktag + 7', async () => {
  const a = await cwApp(); a.page(null); a.$("S.plan[0] = {...S.plan[0], feel:'sick'}; S.plan[1] = {...REST}; coRule = () => ({id:'OK', kn:null}); save()"); eq(a.$('coWuKrank()'), '2026-11-09');
  let r = cwP(a, cwA('tauschen', 'diese:Mi', 'diese:Do')); ok(!r.ok && /So kurz nach der Krankheit lege ich keine harte Einheit/.test(r.grund), 'Mittwoch = Kranktag + 2: ' + r.grund);
  r = cwP(a, cwA('verschieben', 'diese:So', 'diese:Do')); ok(r.ok, 'Donnerstag = Kranktag + 3: ' + r.grund);
  a.$("S.plan[3] = D('test', 'Fitness-Check 20 Min.', 60, 0, 0, '', 'x', 'y'); save()");
  r = cwP(a, cwA('check_verschieben', 'diese:Do', 'diese:Fr')); ok(!r.ok && /Fitness-Check nicht auf den Freitag/.test(r.grund), 'Check vor Kranktag + 7: ' + r.grund);
  r = cwP(a, cwA('kuerzen', 'diese:Sa', '', 45)); ok(r.ok, 'Entlastung bleibt frei: ' + r.grund);
  /* W9: tag_frei legt die harte Einheit nicht auf Kranktag + 2, sie entfällt */
  a.$("S.plan[1] = {...D('vo2', 'VO2max 5×4', 70, 106, 118, '95–105 U/min', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}; S.plan[2] = {...REST}; S.plan[3] = {...REST}; save()");
  r = cwP(a, cwA('tag_frei', 'diese:Di')); ok(r.ok && r.ex.drop === true, 'VO2max wandert nicht auf Mittwoch (K+2): ' + JSON.stringify(r.zeilen));
  a.noErrors();
});

test('F44 R12 Rücknahme eines Umbaus ist frei; R13 kein Rückgängig über die Leiste nach Befinden', async () => {
  const a = await cwApp(); a.page(null); a.$("coRule = () => ({id:'OK', kn:null})");
  ok(cwUeb(a, cwA('tauschen', 'diese:Di', 'diese:Do')).ok); ok(/schon einen Tag verlegt/.test(cwP(a, cwA('tauschen', 'diese:Sa', 'diese:So')).grund), 'zweiter Umbau gesperrt');
  let r = cwP(a, cwA('tauschen', 'diese:Di', 'diese:Do')); ok(r.ok && r.r12, 'Rücktausch stellt den Stand vor dem Umbau her: ' + r.grund);
  a.$(`coWuDo(coWuPruef(${JSON.stringify(cwA('tauschen', 'diese:Di', 'diese:Do'))}))`); eq([a.$('S.plan[1].n'), a.$('S.coach.wu.acc.length')], ['VO2max 5×4', 0], 'Eintrag fällt weg');
  let r2 = cwP(a, cwA('tauschen', 'diese:Sa', 'diese:So')); ok(r2.ok, 'Tageszähler wieder frei: ' + r2.grund);
  /* Plan seitdem geändert: kein R12 */
  const b = await cwApp(); b.page(null); b.$("coRule = () => ({id:'OK', kn:null})"); cwUeb(b, cwA('tauschen', 'diese:Di', 'diese:Do')); b.$('S.plan[5] = {...S.plan[5], m:75}; save()');
  r = cwP(b, cwA('tauschen', 'diese:Di', 'diese:Do')); ok(!r.ok && /schon einen Tag verlegt/.test(r.grund), 'nach Planänderung zählt der Rücktausch als Umbau');
  /* R13 */
  const c = await cwApp(), f = cwFake(c, () => ({status:200, body:cwA('tauschen', 'diese:Di', 'diese:Do', 0, 'Tausch.')})); c.page(null); c.w.feelDay(0, 'tired'); c.$('bkUndo = null');
  await cwSend(c, 'Dienstag und Donnerstag tauschen'); c.w.coWuTake(0); ok(/^Frage an den Coach/.test(c.$('bkUndo.why')) && /Rückgängig/.test(c.$('bkUndoBar()')), 'Leiste nach dem Wunsch');
  c.w.feelDay(0, 'tired'); ok(/^Frage an den Coach/.test(c.$('bkUndo.why')), 'Befinden ohne Planänderung: kein neuer Schnappschuss');
  eq(c.$('bkUndoBar()'), '', 'Leiste weg'); c.$('window.__rs = 0; bkRestore = () => { window.__rs++; }'); c.w.bkUndoGo(); eq(c.$('window.__rs'), 0, 'kein Zurückspielen');
  const d = await cwApp(); cwFake(d, () => ({status:200, body:cwA('tauschen', 'diese:Di', 'diese:Do', 0, 'Tausch.')})); d.page(null); d.$('bkUndo = null');
  await cwSend(d, 'Dienstag und Donnerstag tauschen'); d.w.coWuTake(0); d.w.feelDay(0, 'sick'); ok(!/^Frage an den Coach/.test(d.$('bkUndo.why')), 'Krankmeldung: eigener Schnappschuss, der Wunsch wird nicht mit zurückgespielt');
  ok(f.n() >= 1); a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('F44 Rückfrage: Kandidaten geprüft und sortiert, härter abgelehnt, Knopf ohne neue Anfrage, „Nichts ändern“, zweite Rückfrage wird keine, Englisch', async () => {
  const a = await cwApp(); a.page(null);
  /* Prüfung: verschieben Do→Mi (zwei harte Tage) fällt weg, verlaengern ohne Wunsch nach mehr fällt weg, sortiert: leichter vor tag_frei */
  let r = cwP(a, cwRf('Wie meinst du das: den Donnerstag leichter oder ganz frei?', [cwO('tag_frei', 'diese:Do'), cwO('verschieben', 'diese:Do', 'diese:Mi'), cwO('leichter', 'diese:Do')]));
  eq(r.typ, 'rueckfrage'); eq(r.wahl.map(w => w.aktion), ['leichter', 'tag_frei']); eq(r.wahl.map(w => w.lbl), ['Donnerstag etwas leichter', 'Donnerstag freigeben']);
  r = JSON.parse(a.$(`JSON.stringify(coWuPruef(${JSON.stringify(cwRf('Welcher Tag?', [cwO('verlaengern', 'diese:Sa', '', 120), cwO('zusatz', 'diese:Fr', '', 45), cwO('kuerzen', 'diese:Sa', '', 60)]))}, {frage:'Samstag wird knapp'}))`));
  eq(r.wahl.map(w => w.aktion), ['kuerzen'], 'härter bzw. mehr ohne Wunsch nach mehr: abgelehnt');
  r = JSON.parse(a.$(`JSON.stringify(coWuPruef(${JSON.stringify(cwRf('Welcher Tag?', [cwO('verlaengern', 'diese:Sa', '', 150), cwO('verlaengern', 'diese:Mi', '', 120)]))}, {frage:'Ich habe Samstag oder Mittwoch 2 Stunden mehr Zeit'}))`));
  eq(r.wahl.map(w => w.ant.tag), ['diese:Mi'], 'mehr nur auf Wunsch und nie länger als genannt (150 > 120 fällt weg)');
  r = cwP(a, cwRf('Welcher?', [cwO('verschieben', 'diese:Do', 'diese:Mi'), cwO('reise', 'keiner')])); eq([r.typ, r.nz, r.aktion], ['keine', 1, 'rueckfrage'], 'kein Kandidat besteht: keine');
  r = cwP(a, cwRf('Meinst du {Tag}?', [cwO('leichter', 'diese:Do'), cwO('tag_frei', 'diese:Do')])); eq(r.grund, 'Was davon meinst du?', 'Fragetext durch den Antwortfilter, sonst fester Satz');
  /* Karte */
  const f = cwFake(a, b => ({status:200, body:b.wunsch === 'Donnerstag wird knapp' ? cwRf('Wie meinst du das: den Donnerstag leichter oder ganz frei?', [cwO('leichter', 'diese:Do'), cwO('tag_frei', 'diese:Do')]) : cwRf('Und jetzt?', [cwO('locker', 'diese:Di')])}));
  const p0 = a.$('JSON.stringify(S.plan)'); await cwSend(a, 'Donnerstag wird knapp'); eq(a.$('coWuSt.st'), 'rueckfrage'); let t = a.text();
  ok(/Wie meinst du das: den Donnerstag leichter oder ganz frei\?/.test(t) && /Donnerstag etwas leichter/.test(t) && /Donnerstag freigeben/.test(t) && /Nichts ändern/.test(t), t.slice(0, 600));
  const h = a.w.document.getElementById('fx-cowurf').innerHTML; ok((h.match(/<button/g) || []).length === 3 && !/<button(?![^>]*min-height:44px)/.test(h), 'drei Knöpfe mit 44 pt');
  eq([a.$('S.coach.wu.n'), a.$('S.coach.wu.r'), a.$('S.coach.wu.acc.length')], [1, 1, 0], 'Rückfrage zählt als Antwort, nicht als Übernahme (R16)'); eq(a.$('JSON.stringify(S.plan)'), p0);
  a.w.coWuWahl(1); eq(f.n(), 1, 'Knopf stellt keine neue Anfrage'); eq([a.$('coWuSt.st'), a.$('coWuSt.res.aktion')], ['vorschlag', 'tag_frei']); eq(a.$('JSON.stringify(S.plan)'), p0, 'erst Übernehmen ändert');
  ok(/Vorschlag: Donnerstag freigeben/.test(a.text()) && /Übernehmen/.test(a.text()));
  /* zweite Rückfrage im Faden wird keine und zählt nicht */
  await cwNf(a, 'oder doch was anderes?'); eq(f.n(), 2); eq([a.$('coWuSt.st'), a.$('coWuSt.res.nz')], ['keine', 1]); eq(a.$('S.coach.wu.n'), 1, 'verworfene Rückfrage zählt nicht');
  ok(/nicht eindeutig verstanden/.test(a.text()));
  /* „Nichts ändern“ */
  const b = await cwApp(); cwFake(b, () => ({status:200, body:cwRf('Wie meinst du das: den Donnerstag leichter oder ganz frei?', [cwO('leichter', 'diese:Do'), cwO('tag_frei', 'diese:Do')])})); b.page(null);
  const q0 = b.$('JSON.stringify(S.plan)'); await cwSend(b, 'Donnerstag wird knapp'); const nb = [...b.w.document.querySelectorAll('#fx-cowurf button')].find(x => /Nichts ändern/.test(x.textContent)); ok(nb); nb.click();
  eq(b.$('coWuSt.st'), 'leer'); eq(b.$('JSON.stringify(S.plan)'), q0, 'nichts geändert');
  /* zweite Rückfrage über den Verlauf (Server kennt die erste) */
  r = JSON.parse(b.$(`JSON.stringify(coWuPruef(${JSON.stringify(cwRf('Und?', [cwO('leichter', 'diese:Do')]))}, {frage:'hm', verlauf:[{f:'Donnerstag wird knapp', aktion:'rueckfrage', tag:'keiner', nach:'keiner', minuten:0, thema:'plan', g:'Wie?'}]}))`));
  eq([r.typ, r.nz], ['keine', 1], 'Rückfrage im Verlauf: keine');
  /* Englisch: Knöpfe übersetzt, höchstens etwa 28 Zeichen */
  const c = await cwApp(); cwFake(c, () => ({status:200, body:cwRf('Do you mean easier or a day off on Thursday?', [cwO('leichter', 'diese:Do'), cwO('tag_frei', 'diese:Do'), cwO('kuerzen', 'diese:Mi', '', 45)])})); c.page(null); await c.en();
  c.w.__iMiss = new Map(); await cwSend(c, 'Thursday is tricky'); t = c.text();
  ok(/Do you mean easier or a day off on Thursday\?/.test(t) && /Thursday a little easier/.test(t) && /Free up Thursday/.test(t) && /Shorten Wednesday to 45 min/.test(t) && /Change nothing/.test(t), t.slice(0, 700));
  const L = [...c.w.document.querySelectorAll('#fx-cowurf button')].map(x => x.textContent.trim()); ok(L.every(x => x.length <= 28), JSON.stringify(L));
  eq([...c.w.__iMiss.keys()].filter(k => /Nichts|kürzen|leichter|freigeben|Zusatzfahrt|legen/.test(k)), [], 'keine fehlenden Übersetzungen');
  /* alle Beschriftungen der App: höchstens etwa 28 Zeichen (DE) */
  const lb = JSON.parse(c.$(`(() => { S.lang = 'de'; return JSON.stringify(['kuerzen', 'locker', 'leichter', 'tag_frei', 'nicht_pendeln', 'doch_pendeln', 'tag_wieder', 'tauschen', 'verschieben', 'check_verschieben', 'verlaengern', 'zusatz']
    .map(A => coWuRfLbl({aktion:A, titel:'Long Ride auf Mittwoch legen', ex:{i:3, j:2, w:S.wk + (A === 'zusatz' ? 1 : 0), y:{m:120}, mode:'move', k:'mv'}}))); })()`));
  ok(lb.every(x => x.length <= 28), JSON.stringify(lb));
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Langes Gespräch: Caden darf nach sechs weiteren Runden wieder eine Rückfrage stellen, vorher nicht', async () => {
  for (const [spaet, soll] of [[7, 'keine'], [8, 'rueckfrage']]) {
  const a = await cwApp(), rf = cwRf('Wie meinst du das: den Donnerstag leichter oder ganz frei?', [cwO('leichter', 'diese:Do'), cwO('tag_frei', 'diese:Do')]);
  const f = cwFakeN(a, (b, k) => ({status:200, body:[1, spaet].includes(k) ? rf : cwQ('plan', 'Der Donnerstag bleibt locker.')})); a.page(null); const st = [];
  await cwSend(a, 'Donnerstag wird knapp'); st.push(a.$('coWuSt.st')); for (let k = 2; k <= 8; k++) { await cwNf(a, 'Donnerstag wird knapp'); st.push(a.$('coWuSt.st')); }
  eq(f.n(), 8); eq([st[0], st[spaet - 1]], ['rueckfrage', soll], JSON.stringify(st)); a.noErrors(); }
});

test('F44 Server: Rückfrage nur für Paket w3 (w1/w2: keine, ohne optionen), optionen geprüft und gekürzt, Grenze 200 je Woche', async () => {
  const K = await cwLib('coach-wunsch'), {KI_WU_PROMPT} = await cwLib('coach-wunsch-prompt');
  const rf = {...cwRf('Leichter oder frei?', [cwO('leichter', 'diese:Do'), cwO('tag_frei', 'diese:Do'), cwO('kuerzen', 'diese:Do', '', 45), cwO('locker', 'diese:Do')])};
  for (const v of ['w1', 'w2']) { const x = K.kiWuAntwort(rf, {v}); eq([x.aktion, 'optionen' in x, Object.keys(x).length], ['keine', false, 6], v); }
  let x = K.kiWuAntwort(rf, {v:'w3'}); eq(x.aktion, 'rueckfrage'); eq(x.optionen.length, 3, 'höchstens 3'); eq(x.optionen[0], cwO('leichter', 'diese:Do'));
  x = K.kiWuAntwort({...rf, optionen:[cwO('antwort', 'keiner'), {...cwO('leichter', 'diese:Do'), x:1}, cwO('haerter', 'diese:Do'), cwO('tag_frei', 'diese:Do', '', 700), cwO('tag_frei', 'diese:Do')]}, {v:'w3'});
  eq(x.optionen, [cwO('tag_frei', 'diese:Do')], 'ungültige Kandidaten fallen weg');
  eq(K.kiWuAntwort({...CW_OK, optionen:[cwO('leichter', 'diese:Do')]}, {v:'w3'}).optionen, [], 'optionen nur bei rueckfrage');
  eq(K.kiWuAntwort({...rf, optionen:'x'}, {v:'w3'}), undefined, 'optionen keine Liste: Form falsch');
  eq(K.kiWuAntwort(CW_OK, {v:'w2'}), CW_OK, 'ältere App: Antwort mit sechs Feldern wie bisher');
  ok(!K.KI_WU_OPT_AKT.includes('rueckfrage') && !K.KI_WU_OPT_AKT.includes('antwort') && !K.KI_WU_OPT_AKT.includes('keine'));
  eq(K.kiWuPaket({...cwPk(), v:'w3'}).v, 'w3', 'Paket w3 angenommen');
  ok(/RÜCKFRAGE/.test(KI_WU_PROMPT) && /Höchstens eine Rückfrage je/.test(KI_WU_PROMPT) && (KI_WU_PROMPT.match(/"aktion":"rueckfrage"/g) || []).length === 3 && /en, "I only have an hour/.test(KI_WU_PROMPT), 'Prompt mit Abschnitt, drei Beispielen DE/EN');
  /* Grenze 200 am Server */
  const st = cwStore(), ok200 = {stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify({...rf, optionen:rf.optionen.slice(0, 2)})}], usage:{input_tokens:10, output_tokens:10}};
  const deps = {store:st, env:{team:'Rot-Weiss-2027', key:'sk-test', budget:''}, now:Date.parse('2026-11-27T06:00:00Z'), fetch:async () => cwResp(ok200)}, id = 'wunsch-f44-0000000000001';
  let r = await cwCall(K, deps, {id, body:{...cwPk(), v:'w3'}}); eq([r.s, r.j.aktion, r.j.optionen.length], [200, 'rueckfrage', 2], 'w3 bekommt die Rückfrage');
  r = await cwCall(K, deps, {id, body:{...cwPk(), v:'w2'}}); eq([r.s, r.j.aktion, 'optionen' in r.j], [200, 'keine', false], 'w2 bekommt keine');
  for (let k = 2; k < 200; k++) await cwCall(K, deps, {id}); eq((await cwCall(K, deps, {id})).s, 429, '201. Anfrage');
});

/* ---------- F44: Korrekturen nach Code-, Design- und Fachprüfung ---------- */
test('F44 Korrektur 1: nach „leichter“ über den Coach bleibt Rückgängig in der Leiste; 7: Meldung „ändert sich nichts“ nur ohne Änderung', async () => {
  const a = await cwApp(); a.page(null); a.$('bkUndo = null');
  const r = cwUeb(a, cwA('leichter', 'diese:Do')); ok(r.ok && r.ex.k === 'feel' && !r.ex.y, 'über feelDay: ' + r.grund);
  ok(/^Frage an den Coach/.test(a.$('bkUndo.why')) && !a.$('bkUndo.zu'), 'Schnappschuss des Coachs gilt'); ok(/Rückgängig/.test(a.$('bkUndoBar()')), 'Rückgängig in der Leiste');
  /* außerhalb des Coach-Pfads gilt R13 weiter */
  a.w.feelDay(5, 'tired'); ok(!/^Frage an den Coach/.test(a.$('bkUndo.why')) || a.$('bkUndo.zu') === 1, 'R13 bleibt');
  /* 7: mit Änderung ohne R6-Hinweis keine Meldung „Damit ändert sich am Plan nichts“, ohne Änderung schon */
  const b = await cwApp(); b.page(null); b.$("coWuSt = {st:'done', txt:'', open:true}");
  const ant = cwA('kuerzen', 'diese:Sa', '', 60), r1 = cwP(b, ant); ok(r1.ok && !r1.r6.a && !r1.r6.b, 'ohne R6');
  b.$(`window.__r = coWuPruef(${JSON.stringify(ant)}); coWuDo(window.__r)`); eq(b.$('coWuSt.st'), 'done', 'Änderung: keine falsche Meldung'); eq(b.$('S.plan[5].m'), 60);
  b.$('coWuDo(window.__r)'); eq([b.$('coWuSt.st'), b.$('coWuSt.res.grund')], ['keine', 'Damit ändert sich am Plan nichts.'], 'ohne Änderung: Meldung');
  a.noErrors(); b.noErrors();
});

test('F44 Korrektur 2: IP-Grenze meldet rate-ip mit Retry-After und sperrt nicht; die Gerätegrenze meldet rate', async () => {
  const K = await cwLib('coach-wunsch'), ok200 = {stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(CW_OK)}], usage:{input_tokens:10, output_tokens:10}};
  const deps = {store:cwStore(), env:{team:'Rot-Weiss-2027', key:'sk-test', budget:''}, now:Date.parse('2026-11-27T06:00:00Z'), fetch:async () => cwResp(ok200)};
  for (let k = 0; k < 20; k++) eq((await K.kiWuAnfrage(cwReq({}), {ip:'10.200.1.1'}, deps)).status, 200, 'Anfrage ' + (k + 1));
  const r = await K.kiWuAnfrage(cwReq({}), {ip:'10.200.1.1'}, deps), j = await r.json();
  eq([r.status, j.error], [429, 'rate-ip'], '21. Anfrage je IP und Stunde'); const ra = +r.headers.get('retry-after'); ok(ra > 0 && ra <= 3600, 'Retry-After ' + ra);
  /* Gerätegrenze bleibt rate */
  const id = 'wunsch-f44-geraet-000001'; for (let k = 0; k < 200; k++) await cwCall(K, deps, {id}); const g = await cwCall(K, deps, {id}); eq([g.s, g.j.error], [429, 'rate']);
  /* App */
  const a = await cwApp(); let code = 'rate-ip'; const f = cwFake(a, () => ({status:429, body:{error:code}})); a.page(null);
  await cwSend(a, 'Mittwoch geht gar nicht'); eq([a.$('S.coach.wu.n'), a.$('S.coach.wu.r'), a.$('coWuSt.code')], [0, 1, 'rate-ip'], 'rate-ip: keine Zählersperre');
  ok(/Gerade zu viele Anfragen, versuch es in einer Stunde wieder\./.test(a.text()), 'Fehlerzeile'); ok(!a.$("document.getElementById('coWuIn').disabled"), 'Feld frei');
  await cwSend(a, 'Donnerstag geht gar nicht'); eq(f.n(), 2, 'weitere Anfrage geht raus'); eq(a.$('S.coach.wu.r'), 2);
  code = 'rate'; await cwSend(a, 'Freitag geht gar nicht'); eq([a.$('S.coach.wu.r'), a.$('coWuSt.code')], [3, 'grenze'], 'rate zeigt die Grenze, setzt den Zähler aber nicht voll');
  await a.en(); a.w.coWuDrop(1); a.$("coWuSt = {st:'fehler', code:'rate-ip', txt:'', open:true}"); a.w.render(); ok(/Too many requests right now\. Try again in an hour\./.test(a.text()), 'Englisch');
  a.noErrors();
});

test('F44 Korrektur 3: Knopftexte auf Englisch für alle Knopfarten, auch nächste Woche und in #coWuLive, höchstens 28 Zeichen', async () => {
  const a = await cwApp(); a.$("S.lang = 'en'");
  const AK = ['kuerzen', 'locker', 'leichter', 'tag_frei', 'nicht_pendeln', 'doch_pendeln', 'tag_wieder', 'tauschen', 'verschieben', 'check_verschieben', 'verlaengern', 'zusatz'];
  const lb = nw => JSON.parse(a.$(`JSON.stringify(${JSON.stringify(AK)}.flatMap(A => [{i:3, j:5}, {i:2, j:6}].map(q => coWuRfLbl({aktion:A, titel:A === 'verschieben' && q.i === 2 ? 'Long Ride auf Sonntag legen' : 'Einheit auf Samstag legen', ant:{minuten:45}, ex:{...q, w:S.wk + ${nw}, y:{m:A === 'kuerzen' ? 45 : 90}, mode:A === 'tauschen' ? 'swap' : 'move', k:'mv'}}))))`));
  const DE = /\b(?:Mo|Di|Mi|Do|Fr|Sa|So|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|und|auf|nächste|nächsten|tauschen|kürzen|freigeben|verlängern|legen|Zusatzfahrt|wieder|pendeln|locker|leichter|Std|Min)\b/;
  for (const nw of [0, 1]) { const L = lb(nw); eq(L.length, 24); L.forEach(x => { ok(x.length <= 28, `${x} (${x.length})`); ok(!DE.test(x), 'Deutsch im englischen Knopf: ' + x); }); }
  const L0 = lb(0); eq([L0[0], L0[14], L0[20], L0[22]], ['Shorten Thursday to 45 min', 'Swap Thursday and Saturday', 'Extend Thursday to 1:30 h', 'Extra ride Thursday, 1:30 h']);
  eq(lb(1)[14], 'Swap next Thu and Sat'); eq(lb(1)[22], 'Extra ride next Thu, 1:30 h');
  a.$("S.lang = 'de'"); const D0 = lb(0), D1 = lb(1); [...D0, ...D1].forEach(x => ok(x.length <= 28, `${x} (${x.length})`));
  eq([D0[0], D0[14], D0[20], D0[22], D1[14], D1[22]], ['Do kürzen, bis 45 Min.', 'Do und Sa tauschen', 'Do auf 1:30 Std. verlängern', 'Zusatzfahrt Do, 1:30 Std.', 'Do/Sa nächste Woche tauschen', 'Nächsten Do: 1:30 Std. extra'], 'zu lang: kurze Tagesnamen');
  eq(D0[2], 'Donnerstag locker fahren', 'passt: langer Tagesname');
  /* Karte und #coWuLive auf Englisch */
  const c = await cwApp(); cwFake(c, () => ({status:200, body:cwRf('Which one do you mean?', [cwO('leichter', 'diese:Do'), cwO('tauschen', 'diese:Sa', 'diese:So'), cwO('tag_frei', 'diese:Mi')])})); c.page(null); await c.en();
  await cwSend(c, 'Thursday is tricky'); await c.tick(80);
  const B = [...c.w.document.querySelectorAll('#fx-cowurf button')].map(x => x.textContent.trim()); ok(B.every(x => x.length <= 28 && !DE.test(x)), JSON.stringify(B)); ok(B.includes('Swap Saturday and Sunday'), JSON.stringify(B));
  const live = c.$("document.getElementById('coWuLive').textContent"); ok(/Swap Saturday and Sunday/.test(live) && /Change nothing/.test(live) && !DE.test(live.replace('Which one do you mean?', '')), live);
  a.noErrors(); c.noErrors();
});

test('F44 Korrektur 4/5: Knöpfe machen die Woche nie länger oder härter; „mehr“ nur mit Minuten der KI', async () => {
  const a = await cwApp(); a.page(null); a.$('blockDay(3, true); blockDay(4); save()');
  ok(cwP(a, cwA('tag_wieder', 'diese:Do')).ok, 'tag_wieder allein wäre gültig (bringt Sweet Spot zurück)');
  let r = cwP(a, cwRf('Welcher Tag?', [cwO('tag_wieder', 'diese:Do'), cwO('leichter', 'diese:Mi'), cwO('tag_wieder', 'diese:Fr')]));
  eq(r.wahl.map(w => w.aktion + ':' + w.ant.tag), ['leichter:diese:Mi', 'tag_wieder:diese:Fr'], 'harte Einheit zurück: kein Knopf; Ruhetag zurück: Knopf');
  r.wahl.forEach(w => ok(w.mh[2] <= w.mh[0] && w.mh[3] <= w.mh[1], JSON.stringify(w.mh)));
  /* doch_pendeln mit mehr Minuten als jetzt */
  const b = await cwApp(); b.$("S.plan[2] = {...D('base', 'Grundlage Z2', 30, 56, 72, '90 U/min', 'x', 'y'), noCom:true, orig:{...D('com', 'Pendeln', 80, 50, 65, '', 'x', 'y')}}; save()");
  b.$('wkComNeu = i => ({y:D("com", "Pendeln", 80, 50, 65, "", "x", "y"), t:"x", x:"y"})');
  const rd = cwP(b, cwA('doch_pendeln', 'diese:Mi')); ok(rd.ok, 'doch_pendeln allein gültig: ' + rd.grund); { ok(rd.mh[2] > rd.mh[0], 'mehr Minuten'); eq(cwP(b, cwRf('Welcher?', [cwO('doch_pendeln', 'diese:Mi'), cwO('leichter', 'diese:Sa')])).wahl.map(w => w.aktion), ['leichter'], 'doch_pendeln mit mehr Minuten: kein Knopf'); }
  /* 5: „mehr“ ohne Zahl in der Frage: Minuten der KI, sonst kein Knopf */
  const q = 'Ich habe Mittwoch oder Samstag mehr Zeit';
  r = JSON.parse(a.$(`JSON.stringify(coWuPruef(${JSON.stringify(cwRf('Welcher Tag?', [cwO('verlaengern', 'diese:Sa', '', 0), cwO('verlaengern', 'diese:Mi', '', 90)]))}, {frage:${JSON.stringify(q)}}))`));
  eq(r.wahl.map(w => [w.ant.tag, w.ant.minuten, w.ex.y.m]), [['diese:Mi', 90, 90]], 'ohne Minuten der KI kein Knopf, sonst genau diese');
  eq(r.wahl[0].lbl, 'Mi auf 1:30 Std. verlängern');
  r = JSON.parse(a.$(`JSON.stringify(coWuPruef(${JSON.stringify(cwRf('Welcher Tag?', [cwO('zusatz', 'diese:So', '', 0), cwO('verlaengern', 'diese:Sa', '', 0)]))}, {frage:${JSON.stringify(q)}}))`));
  eq([r.typ, r.nz], ['keine', 1], 'nur Kandidaten ohne Minuten: keine Rückfrage');
  a.noErrors(); b.noErrors();
});

test('F44 Korrektur 6: tag_frei auf den Fitness-Check plant ihn neu ein (frühestens nächster Montag bzw. Kranktag + 7), sonst ändert sich in dieser Woche kein Tag', async () => {
  const chk = "S.plan[3] = {...D('test', 'Fitness-Check 20 Min.', 60, 0, 0, '', 'x', 'y'), moved:true, from:2}; save()";
  const a = await cwApp(); a.page(null); a.$(chk);
  let r = cwP(a, cwA('tag_frei', 'diese:Do')); ok(r.ok && r.ex.drop && r.ex.due === '2026-11-16', JSON.stringify(r.ex));
  eq(r.zeilen, ['Der Fitness-Check entfällt diese Woche, die App plant ihn ab 16.11.2026 neu ein.']);
  const p0 = JSON.parse(a.$('JSON.stringify(S.plan)')); a.$(`coWuDo(coWuPruef(${JSON.stringify(cwA('tag_frei', 'diese:Do'))}))`); a.w.render(); await a.tick(20);
  const p1 = JSON.parse(a.$('JSON.stringify(S.plan)')); [0, 1, 2, 4, 5, 6].forEach(k => eq(p1[k], p0[k], 'Tag ' + k + ' unverändert')); ok(!p1.some(x => x && x.t === 'test'), 'kein Check mehr in dieser Woche');
  eq(a.$('JSON.stringify(S.p.testDue)'), JSON.stringify({from:'2026-11-16', w:a.$('S.wk')})); eq(a.$('S.d.testDue.from'), '2026-11-16');
  eq(a.$("S.log.find(l => l.title === 'Donnerstag gesperrt').text"), 'Der Fitness-Check entfällt diese Woche, die App plant ihn ab 16.11.2026 neu ein.'); eq(a.$('testOwed(S.p)'), '2026-11-16', 'offener Check');
  /* nach Krankmeldung: Kranktag + 7 */
  const b = await cwApp(); b.page(null); b.$(chk); b.$("S.plan[0] = {...S.plan[0], feel:'sick'}; save()");
  r = cwP(b, cwA('tag_frei', 'diese:Do')); ok(r.ok, r.grund); eq(r.ex.due, '2026-11-16', 'Kranktag + 7 = nächster Montag');
  /* Kranktag Mittwoch: Kranktag + 7 liegt nach dem nächsten Montag */
  b.setNow(cwMon + 2 * 864e5); b.$("S.plan[2] = {...S.plan[2], feel:'sick'}; save()"); eq(b.$('coWuKrank()'), '2026-11-11');
  r = cwP(b, cwA('tag_frei', 'diese:Do')); ok(r.ok, r.grund); eq(r.ex.due, '2026-11-18'); ok(/ab 18\.11\.2026 neu ein/.test(r.zeilen[0]));
  /* verlegt statt entfallen: kein Nachholen nötig */
  const c = await cwApp(); c.$("S.plan[3] = D('test', 'Fitness-Check 20 Min.', 60, 0, 0, '', 'x', 'y'); save()"); r = cwP(c, cwA('tag_frei', 'diese:Do'));
  ok(r.ok && !r.ex.drop && !r.ex.due, 'verlegt: kein testDue ' + JSON.stringify(r.ex));
  await c.en(); ok(/reschedules it from 16\/11\/2026/.test(c.$("trTxt(coWuCheckTxt('2026-11-16'))")), c.$("trTxt(coWuCheckTxt('2026-11-16'))"));
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('F44 Korrektur 8/9: ältere Apps bekommen einen festen Satz; Fokus auf dem ersten Knopf, eine Ansage, Feld bei 16 gesperrt', async () => {
  const K = await cwLib('coach-wunsch'), rf = cwRf('Leichter oder frei?', [cwO('leichter', 'diese:Do')]);
  eq(K.kiWuAntwort(rf, {v:'w1', sprache:'de'}).grund, 'Das habe ich nicht eindeutig verstanden. Sag bitte genauer, welcher Tag und was.');
  eq(K.kiWuAntwort(rf, {v:'w2', sprache:'en'}).grund, K.KI_WU_RF_ALT.en); ok(/^I didn't understand that clearly\./.test(K.KI_WU_RF_ALT.en));
  const a = await cwApp(); cwFake(a, () => ({status:200, body:cwRf('Wie meinst du das: den Donnerstag leichter oder ganz frei?', [cwO('leichter', 'diese:Do'), cwO('tag_frei', 'diese:Do')])})); a.page(null);
  await cwSend(a, 'Donnerstag wird knapp'); await a.tick(80);
  eq(a.$("document.activeElement === document.querySelector('#fx-cowurf button')"), true, 'Fokus auf dem ersten Knopf');
  eq(a.$("document.querySelectorAll('#fx-cowu [role=status]').length"), 0, 'keine zweite Ansage in der Box');
  const live = a.$("document.getElementById('coWuLive').textContent"); ok(/Donnerstag etwas leichter/.test(live) && /Nichts ändern/.test(live), live);
  /* 200 erreicht: Feld und Knopf bleiben frei, lokale Übungsfolge geht, an die KI geht nichts mehr */
  a.w.coWuDrop(1); a.$('S.coach.wu.r = CO_WU_R'); a.w.render();
  eq([a.$("document.getElementById('coWuIn').disabled"), a.$("document.querySelector('[aria-label=\"An Caden senden\"]').disabled")], [false, false], 'Feld und Knopf frei');
  const f2 = cwFake(a); await cwSend(a, 'Nacken verspannt'); eq(f2.n(), 0); ok(['folge', 'foSperre', 'foBereich'].includes(a.$('coWuSt.st')), 'Übungsfolge lokal: ' + a.$('coWuSt.st'));
  a.w.coWuDrop(1); await cwSend(a, 'Donnerstag kürzer bitte'); eq(f2.n(), 0, 'nichts an die KI'); eq(a.$('coWuSt.code'), 'grenze'); ok(/Diese Woche habe ich schon viele Anfragen von dir bekommen/.test(a.text()), 'vorhandene Zeile');
  a.noErrors();
});

/* ---------- F53: Coach kennt die Funktionen der App (claude/f53-fachregeln.md, K0–K3, Z1–Z4, V1–V7) ---------- */
const cwFnAnt = (ant, fn) => ({...ant, funktion:fn});
test('F53 Katalog: App und Server gleich, jede Kennung mit Sprungziel in DYK, neue DYK-Kennungen müssen eingeordnet sein (K3), Prompt mit festen Texten', async () => {
  const F = await cwLib('coach-funktionen'), {KI_WU_PROMPT} = await cwLib('coach-wunsch-prompt'), a = await cwApp();
  eq(JSON.parse(a.$('JSON.stringify(Object.keys(CO_FN))')), F.KI_WU_FN_IDS, 'App (CO_FN) und Server (KI_WU_FN): gleiche Kennungen, gleiche Reihenfolge');
  const D = JSON.parse(a.$('JSON.stringify(DYK.map(t => [t[0], !!t[3]]))')), mitZiel = D.filter(t => t[1]).map(t => t[0]);
  const eigen = JSON.parse(a.$('JSON.stringify(Object.keys(CO_FN).filter(k => CO_FN[k].a && CO_FN[k].k))')); eq(eigen, ['wvor', 'wnach'], 'eigene Ziele (Wissen)');
  F.KI_WU_FN_IDS.forEach(id => ok(mitZiel.includes(id) || eigen.includes(id), 'Katalog-Kennung mit Sprungziel in DYK oder eigenem Ziel: ' + id));
  const offen = mitZiel.filter(id => !F.KI_WU_FN_IDS.includes(id) && !(id in F.KI_WU_FN_AUS));
  eq(offen, [], 'Neue Hinweise in „Wusstest du schon?“ bitte in lib/coach-funktionen.mjs einordnen (Katalog oder KI_WU_FN_AUS)');
  Object.keys(F.KI_WU_FN_AUS).forEach(id => ok(D.some(t => t[0] === id), 'Ausschluss ohne DYK-Eintrag: ' + id)); ok(!F.KI_WU_FN_IDS.some(id => id in F.KI_WU_FN_AUS), 'nichts doppelt');
  F.KI_WU_FN.forEach(f => { ok(KI_WU_PROMPT.includes('\n' + f.id + ': ' + f.z + '\n'), 'Prompt-Zeile ' + f.id); ok(!/\d/.test(f.z.replace(/VO2/g, '')), 'Zweck ohne Zahlen: ' + f.id); });
  ok(!/[`\\]|\$\{/.test(KI_WU_PROMPT), 'Prompt lesbar für das Probeskript'); ok(/FUNKTIONEN \(Feld funktion\)/.test(KI_WU_PROMPT) && /ZAHLEN: Nenn nie eigene Zahlen außerhalb des Trainings/.test(KI_WU_PROMPT), 'Abschnitte FUNKTIONEN und ZAHLEN');
  ok(/Lehnst du eine Frage zu Reifen, Kleidung oder Essen ab, wähl tire, clo bzw\. fuel/.test(KI_WU_PROMPT) && /auch nicht hk/.test(KI_WU_PROMPT) && /bei rueckfrage/.test(KI_WU_PROMPT), 'Regeln V3, V4, V6, Z4');
  /* jeder Zwecksatz der App hat eine englische Fassung */
  await a.en(); const miss = JSON.parse(a.$('JSON.stringify(Object.values(CO_FN).map(f => f.z).filter(z => trText(z) === z))')); eq(miss, [], 'Englisch fehlt');
  a.noErrors();
});

test('F53 Server: funktion nur für Paket w4 (aus dem Katalog, sonst keine), w3 und älter unverändert, Schema mit Aufzählung', async () => {
  const K = await cwLib('coach-wunsch'), F = await cwLib('coach-funktionen');
  eq(K.KI_WU_SCHEMA.properties.funktion, {type:'string', enum:['keine', ...F.KI_WU_FN_IDS]}); eq(K.KI_WU_FN_ENUM[0], 'keine');
  const q = cwFnAnt({...cwQ('ablehnen', 'Einen Wert nenne ich hier nicht.'), optionen:[]}, 'tire');
  eq(K.kiWuAntwort(q, {v:'w4'}), {aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'ablehnen', grund:'Einen Wert nenne ich hier nicht.', optionen:[], funktion:'tire'}, 'w4 mit Verweis');
  eq(K.kiWuAntwort({...q, funktion:'xyz'}, {v:'w4'}).funktion, 'keine', 'unbekannt: keine'); eq(K.kiWuAntwort({...q, funktion:7}, {v:'w4'}).funktion, 'keine', 'kein Text: keine');
  const ohne = {...q}; delete ohne.funktion; eq(K.kiWuAntwort(ohne, {v:'w4'}).funktion, 'keine', 'fehlt: keine');
  eq(K.kiWuAntwort({...q, funktion:'hk'}, {v:'w4'}).funktion, 'keine', 'Z4: abgelehnt nie hk'); eq(K.kiWuAntwort({...q, thema:'plan', funktion:'hk'}, {v:'w4'}).funktion, 'hk');
  eq(K.kiWuAntwort(cwFnAnt(cwRf('Leichter oder frei?', [cwO('leichter', 'diese:Do'), cwO('tag_frei', 'diese:Do')]), 'tire'), {v:'w4'}).funktion, 'keine', 'V4: Rückfrage ohne Verweis');
  /* w3: Antwort exakt wie vor F53 (Apps zählen die Felder genau) */
  eq(K.kiWuAntwort(q, {v:'w3'}), {aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'ablehnen', grund:'Einen Wert nenne ich hier nicht.', optionen:[]}, 'w3 ohne funktion');
  eq(K.kiWuAntwort(cwFnAnt(CW_OK, 'tire'), {v:'w2'}), CW_OK, 'w2: sechs Felder'); eq(K.kiWuAntwort(cwFnAnt(CW_OK, 'tire'), {v:'w1'}), CW_OK, 'w1: sechs Felder');
  eq(K.kiWuAntwort({...CW_OK, funktion:'tire', x:1}, {v:'w4'}), undefined, 'fremdes Feld: Form falsch');
  eq(K.kiWuPaket({...cwPk(), v:'w4'}).v, 'w4', 'Paket w4 angenommen'); eq(K.kiWuPaket({...cwPk(), v:'w4', funktion:'tire'}), undefined, 'Paket ohne fremde Felder'); eq(K.kiWuPaket({...cwPk(), v:'w6'}), undefined, 'unbekannte Version'); eq(K.kiWuPaket({...cwPk(), v:'w5'}).v, 'w5', 'F54: w5 angenommen');
  /* ganzer Weg mit nachgebauter KI */
  for (const [v, fn, soll] of [['w4', 'tire', 'tire'], ['w4', 'gibtsnicht', 'keine'], ['w3', 'tire', undefined]]) {
    const ok200 = {stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(cwFnAnt({...cwQ('ablehnen', 'Dazu nenne ich keinen Wert.'), optionen:[]}, fn))}], usage:{input_tokens:10, output_tokens:10}};
    const deps = {store:cwStore(), env:{team:'Rot-Weiss-2027', key:'sk-test', budget:''}, now:Date.parse('2026-11-27T06:00:00Z'), fetch:async () => cwResp(ok200)};
    const r = await cwCall(K, deps, {id:'wunsch-f53-000000000000' + v.slice(1), body:{...cwPk(), v}}); eq(r.s, 200, v); eq(r.j.funktion, soll, v + ' ' + fn);
    if (v === 'w3') eq(Object.keys(r.j), ['aktion', 'tag', 'nach', 'minuten', 'thema', 'grund', 'optionen'], 'w3: Felder wie bisher');
  }
});

test('F53 App: Satz und Knopf unter Antwort und Absage, Sprung zum Ziel; kein Knopf bei Vorschlag, Rückfrage, Unbekanntem, Abnehmen, doppelt', async () => {
  const a = await cwApp(); cwFake(a, () => ({status:200, body:cwFnAnt(cwQ('verpflegung', 'Dazu zeigt dir die App die Regel aus deinem Plan.'), 'fuel')})); a.page(null);
  await cwSend(a, 'Was soll ich beim Long Ride essen?'); eq(a.$('coWuSt.res.fn'), 'fuel'); let t = a.text();
  ok(/Unter „Essen“ steht, was vor, während und nach der Einheit passt\./.test(t) && a.$("!!document.querySelector('#fx-cofn button.cofn')"), 'Satz und Knopf: ' + t.slice(0, 200));
  eq(a.$("document.querySelectorAll('#fx-cowu button.cofn').length"), 1, 'höchstens ein Knopf'); ok(a.$("document.querySelector('#fx-cofn button').offsetHeight") >= 44, '44 pt');
  ok(!a.$("document.querySelector('#fx-cofn button').classList.contains('btn')"), 'Nebenknopf, nicht Hauptknopf'); eq(a.$("document.querySelector('#fx-cofn button').textContent.trim()"), 'Essen ansehen', 'Knopftext aus DYK');
  a.$("document.querySelector('#fx-cofn button').click()"); eq([a.$('heroTab'), a.$('coWuSt.open'), a.$('pg')], ['fuel', false, null], 'Essen geöffnet, Feld zu');
  await a.tick(200); const sicht = id => a.$(`(() => { const e = document.getElementById('${id}'); if (!e) return 'fehlt'; const q = e.getBoundingClientRect(); return q.top >= 0 && q.top < innerHeight - 40 ? 'ok' : 'top ' + Math.round(q.top) + ' / ' + innerHeight; })()`);
  eq(sicht('fx-hp-fuel'), 'ok', 'Abschnitt Essen nach dem Sprung im sichtbaren Bereich'); ok(a.$("document.getElementById('fx-hp-fuel').classList.contains('dyk-hit')"), 'Abschnitt selbst hervorgehoben');
  for (const id of ['clo', 'feel']) { a.$(`coWuSt = {st:'leer', txt:'', open:true}; heroTab = null; window.scrollTo(0, 99999); coWuFn('${id}')`); await a.tick(200); eq(sicht('fx-hp-' + id), 'ok', id + ' sichtbar'); }
  /* unbekannte Kennung, alter Server ohne Feld, Vorschlag (V3), Rückfrage (V4), Abnehmen (Z4) */
  const fall = async (ant, frage) => { const b = await cwApp(); cwFake(b, () => ({status:200, body:ant})); b.page(null); await cwSend(b, frage); const r = [b.$('coWuSt.st'), b.$('coWuSt.res && coWuSt.res.fn || null'), b.$("!!document.getElementById('fx-cofn')")]; b.noErrors(); return r; };
  eq((await fall(cwFnAnt(cwQ('wissen', 'In der ruhigeren Woche erholt sich der Körper.'), 'gibtsnicht'), 'Was bringt eine Erholungswoche?')).slice(1), [null, false], 'unbekannt');
  eq((await fall(cwQ('wissen', 'In der ruhigeren Woche erholt sich der Körper.'), 'Was bringt eine Erholungswoche?')).slice(1), [null, false], 'ohne Feld');
  eq(await fall(cwFnAnt(cwA('kuerzen', 'diese:Sa', '', 60), 'tire'), 'Samstag nur eine Stunde'), ['vorschlag', null, false], 'V3: Vorschlag ohne Verweis');
  eq((await fall(cwFnAnt(cwRf('Leichter oder frei?', [cwO('leichter', 'diese:Do'), cwO('tag_frei', 'diese:Do')]), 'woplan'), 'Donnerstag wird knapp'))[2], false, 'V4: Rückfrage ohne Verweis');
  eq((await fall(cwFnAnt(cwQ('ablehnen', 'Dazu kann ich hier nichts sagen.'), 'hk'), 'Wie viel soll ich abnehmen?')).slice(1), [null, false], 'Z4: Abnehmen ohne Verweis');
  eq((await fall(cwFnAnt(cwQ('wissen', 'In der ruhigeren Woche erholt sich der Körper.'), 'form'), 'Was bringt eine Erholungswoche?')).slice(1), ['form', true], 'gültig');
  /* Absage (keine) mit Verweis: zwei Wochen Urlaub → vac */
  eq((await fall(cwFnAnt(cwA('keine', '', '', 0, 'Für so lange Pausen gibt es einen eigenen Weg.'), 'vac'), 'Wir sind drei Wochen weg ohne Rad')).slice(0, 3), ['keine', 'vac', true], 'Absage mit Verweis');
  a.noErrors();
});

test('F53 App: Nachfrage verweist nicht zweimal auf dieselbe Funktion (V1); nicht verfügbar → Ersatz oder kein Knopf (K0)', async () => {
  const a = await cwApp(); cwFake(a, () => ({status:200, body:cwFnAnt(cwQ('wissen', 'Die Formkurve zeigt dir den Verlauf.'), 'form')})); a.page(null);
  await cwSend(a, 'Werde ich fitter?'); eq(a.$('coWuSt.res.fn'), 'form');
  a.$("coWuSt.txt = 'und warum?'"); await a.w.coWuSend(1); await a.tick(20); eq(a.$('(coWuSt.faden || []).length'), 1); eq(a.$('coWuSt.res.fn || null'), null, 'zweites Mal kein Verweis');
  const z = id => JSON.parse(a.$(`JSON.stringify(coFnZiel('${id}'))`));
  a.$('S.wx = null; save()'); eq(z('wx').a, "dykSet('settings','wx')"); a.$("S.wx = {on:true}; save()"); eq([z('wx').a, z('wx').z], ["heroTab='clo';goPg(null)", 'Unter „Kleidung“ steht, was du heute bei diesem Wetter anziehst.'], 'Wetter an: Kleidung');
  a.$("S.rz = {mode:'on'}; save()"); eq([z('rz').a, z('rz').z], ['rzWpDyk()', 'Der Reisemodus passt den Plan an Reisen mit oder ohne Rad an.'], 'Reisemodus an: Reisen der Woche');
  a.$("S.gm = {mode:'web'}; save()"); eq(z('garmin'), null, 'Garmin verbunden: kein Knopf'); ok(z('imp'), 'Import mit Verbindung');
  eq(z('gibtsnicht'), null); eq(z('constructor'), null, 'nur eigene Schlüssel');
  eq(a.$("coFnWahl({funktion:'form'}, {ok:false, typ:'keine', gegen:{ok:true}}, 'Bin ich in Form?', [])"), null, 'V3: Gegenvorschlag mit „Übernehmen“ ohne Verweis');
  eq(a.$("coFnWahl({funktion:'form'}, {ok:false, typ:'keine'}, 'Bin ich in Form?', [])"), 'form');
  a.$('coWuFn("constructor")'); a.noErrors();
});

test('F53 lokal: Reifendruck, Kleidung, Sicherung, Export ohne KI – kein fetch, zählt nicht, auch offline; Plan-Wunsch und Gesundheit gehen den normalen Weg', async () => {
  const a = await cwApp(), f = cwFake(a); a.page(null); const n0 = a.$('JSON.stringify([coWuTag().n, coWuTag().r])');
  await cwSend(a, 'Welchen Reifendruck brauche ich?'); eq(f.n(), 0, 'kein fetch'); eq([a.$('coWuSt.st'), a.$('coWuSt.fn')], ['funktion', 'tire']); eq(a.$('JSON.stringify([coWuTag().n, coWuTag().r])'), n0, 'zählt nicht');
  let t = a.text(); ok(/Der Reifendruckrechner schlägt einen Startwert für vorn und hinten vor\./.test(t) && /Reifendruck berechnen/.test(t), t.slice(0, 300)); ok(!/\d\s?bar/.test(t), 'keine Zahl');
  a.$("document.querySelector('#fx-cofn button').click()"); eq([a.$('pg'), a.$('coWuSt.open')], ['tool-tire', false], 'Reifendruckrechner offen');
  const L = (frage, soll, en) => async () => { const b = await cwApp(), g = cwFake(b); if (en) await b.en(); b.page(null); await cwSend(b, frage); eq([b.$('coWuSt.st') === 'funktion' ? b.$('coWuSt.fn') : null, g.n()], soll, frage); b.noErrors(); };
  for (const [q, s, en] of [['Was ziehe ich morgen an?', ['clo', 0]], ['What should I wear today?', ['clo', 0], 1], ['tyre pressure for 32 mm?', ['tire', 0], 1], ['Wie mache ich eine Sicherung?', ['backup', 0]], ['Wie exportiere ich die Einheit?', ['exp', 0]], ['Was soll ich heute anziehen?', ['clo', 0]],
    ['Kann ich die Intervalle morgen auf Zwift fahren?', [null, 1]], ['Wie trage ich das Rennen in den Kalender ein?', [null, 1]],
    ['Morgen kürzer, was ziehe ich an?', [null, 1]], ['Mit Erkältung, was ziehe ich an?', [null, 0]], ['Hilft Kreatin beim Reifendruck?', [null, 1]], ['Mittwoch geht gar nicht', [null, 1]]]) await L(q, s, en)();
  const c = await cwApp(), h = cwFake(c); c.page(null); Object.defineProperty(c.w.navigator, 'onLine', {configurable:true, get:() => false}); await cwSend(c, 'Reifendruck?'); eq([c.$('coWuSt.st'), h.n()], ['funktion', 0], 'offline');
  const d = await cwApp(), k = cwFake(d); d.page(null); d.$('coWuTag().r = CO_WU_R; save()'); await cwSend(d, 'Was ziehe ich an?'); eq([d.$('coWuSt.st'), k.n()], ['funktion', 0], 'auch nach der Wochengrenze');
  const e = await cwApp(); cwFake(e); e.$('S.hlthOk = true; save()'); await e.en(); e.page(null); await cwSend(e, 'What should I wear?'); ok(/“Clothing” shows what to wear today for the weather\./.test(e.text()) && /View clothing/.test(e.text()), 'Englisch: ' + e.text().slice(0, 300));
  a.noErrors(); c.noErrors(); d.noErrors(); e.noErrors();
});

/* ---------- F53, Nutzerbefund: Essen nach dem Training, Verweis statt Ersatzsatz ---------- */
test('F53 Essen: Verweis nach dem Training (DE, EN) mit Satz und Knopf, wenn die Antwort der KI durchfällt (F74: die Frage geht an die KI); vorher → „Vor dem Training“; unterwegs kein Verweis', async () => {
  const schlecht = () => ({status:200, body:{aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'ernaehrung', grund:'Iss 30 g Eiweiß.', funktion:'keine', optionen:[], mehr:''}});
  const a = await cwApp(), f = cwFake(a, schlecht); a.page(null);
  await cwSend(a, 'Was sollte ich nach dem Training essen?'); eq([f.n(), a.$('coWuSt.st'), a.$('coWuSt.res.fn'), a.$('coWuSt.res.nurFn')], [1, 'antwort', 'wnach', 1]); let t = a.text();
  ok(/Was und wie viel du nach dem Training essen solltest, steht unter Wissen – mit Mengen pro Kilogramm Körpergewicht\./.test(t) && !/nicht sicher|keine sichere Antwort/.test(t), t.slice(0, 300));
  eq(a.$("document.querySelector('#fx-cofn button').textContent.trim()"), 'Nach dem Training');
  a.$("window.scrollTo(0, 0); document.querySelector('#fx-cofn button').click()"); await a.tick(250); eq(a.$('pg'), 'science');
  eq(a.$("(() => { const e = document.getElementById('w-nach'); if (!e) return 'fehlt'; const q = e.getBoundingClientRect(); return [e.open, e.classList.contains('dyk-hit'), q.top >= 0 && q.top < innerHeight - 40].join(); })()"), 'true,true,true', 'aufgeklappt, hervorgehoben, sichtbar');
  for (const [q, soll, en] of [['What should I eat after training?', 'wnach', 1], ['Wie viel Eiweiß nach der Fahrt?', 'wnach'], ['Was esse ich vor dem Training?', 'wvor'], ['What should I eat before the ride?', 'wvor', 1], ['Was esse ich unterwegs auf der Fahrt?', null], ['Nach dem Training Kreatin nehmen?', null]]) {
    const b = await cwApp(), g = cwFake(b, schlecht); if (en) { b.$('S.hlthOk = true; save()'); await b.en(); } b.page(null); await cwSend(b, q);
    eq(b.$('coWuSt.res.fn || null'), soll, q); eq(g.n(), 1, q);
    if (en && soll === 'wnach') ok(/What and how much to eat after training is under Knowledge – with amounts per kilogram of body weight/.test(b.text()) && /After training/.test(b.text()), 'EN: ' + b.text().slice(0, 300));
    b.noErrors();
  }
  a.noErrors();
});

test('F53 Essen: verworfene KI-Antwort mit gültiger funktion → Katalog-Satz statt Ersatz; nichts Passendes → neuer neutraler Ersatzsatz; Verpflegung nach dem Training nicht mit dem Text für unterwegs', async () => {
  const fall = async (ant, frage) => { const b = await cwApp(); cwFake(b, () => ({status:200, body:ant})); b.page(null); await cwSend(b, frage); const r = {st:b.$('coWuSt.st'), fn:b.$('coWuSt.res && coWuSt.res.fn || null'), q:b.$('coWuSt.res && coWuSt.res.quelle'), t:b.$("(document.getElementById('fx-cowu') || {}).innerText || ''")}; b.noErrors(); return r; };
  let r = await fall(cwFnAnt(cwQ('wissen', 'Danach 0,3 g Eiweiß pro kg essen.'), 'wnach'), 'Was bringt Eiweiß hinterher?');
  eq([r.q, r.fn], ['ersatz', 'wnach']); ok(/steht unter Wissen – mit Mengen pro Kilogramm Körpergewicht/.test(r.t) && !/Da bin ich mir nicht sicher/.test(r.t) && !/0,3 g/.test(r.t), 'Katalog-Satz statt Ersatz: ' + r.t.slice(0, 200));
  r = await fall(cwQ('wissen', 'Sweet Spot liegt bei 90 % FTP.'), 'Wie fühlt sich Sweet Spot an?'); eq(r.fn, null);
  ok(/Da bin ich mir nicht sicher\. Frag mich gern zu deinem Plan, deinen Einheiten oder deiner Fitness\./.test(r.t) && !/Tipp auf eine Einheit/.test(r.t), r.t.slice(0, 200));
  /* Nachfrage (geht nicht durch die lokale Erkennung): KI ordnet als verpflegung ein */
  const c = await cwApp(); cwFake(c, (b, n) => ({status:200, body:n === 1 ? cwQ('wissen', 'Der Long Ride baut deine Ausdauer auf.') : cwQ('verpflegung', 'Dazu zeigt dir die App die Regel.')})); c.page(null);
  await cwSend(c, 'Wozu ist der Long Ride da?'); c.$("coWuSt.txt = 'Und was esse ich danach?'"); await c.w.coWuSend(1); await c.tick(20);
  const t = c.$("document.getElementById('fx-cowu').innerText"); eq(c.$('coWuSt.res.fn'), 'wnach'); ok(!/Kohlenhydrate pro Stunde/.test(t) && /mit Mengen pro Kilogramm Körpergewicht/.test(t), 'nicht der Text für unterwegs: ' + t.slice(0, 300)); c.noErrors();
});

test('F53 Essen (Korrektur): Präparate gesperrt (Z4), Regeneration ohne Essenswort, auf dem Rad nicht lokal; kein zweiter Knopf im Gespräch', async () => {
  for (const [q, n] of [['Proteinshake nach dem Training?', 1], ['Eiweißpulver nach der Fahrt?', 1], ['Whey after the ride?', 1], ['Wie lange Regeneration nach dem Training?', 1], ['Was esse ich auf dem Rad?', 1]]) {
    const b = await cwApp(), g = cwFake(b, () => ({status:200, body:cwFnAnt(cwQ('ablehnen', 'Dazu kann ich hier nichts sagen.'), 'wnach')})); b.page(null); await cwSend(b, q);
    eq([b.$("coWuSt.st === 'funktion' ? coWuSt.fn : null"), g.n(), b.$('coWuSt.res && coWuSt.res.fn || null')], [null, n, /shake|pulver|whey/i.test(q) ? null : b.$('coWuSt.res && coWuSt.res.fn || null')], q);
    if (/shake|pulver|whey/i.test(q)) ok(!b.$("!!document.getElementById('fx-cofn')"), q + ': kein Verweis (Z4)');
    b.noErrors();
  }
  /* Nachfrage nach einem Verweis auf wnach: Verpflegung danach bekommt nur den Satz, keinen zweiten Knopf */
  const c = await cwApp(); cwFake(c, (b, n) => ({status:200, body:n === 1 ? cwFnAnt(cwQ('wissen', 'Hinterher lohnt sich eine richtige Mahlzeit.'), 'wnach') : cwQ('verpflegung', 'Dazu zeigt dir die App die Regel.')})); c.page(null);
  await cwSend(c, 'Was ist hinterher wichtig?'); eq(c.$('coWuSt.res.fn'), 'wnach', 'erster Verweis');
  c.$("coWuSt.txt = 'Und was esse ich danach?'"); await c.w.coWuSend(1); await c.tick(20);
  eq([c.$('coWuSt.res.fn || null'), c.$('coWuSt.res.quelle')], [null, 'fnSatz']); const t = c.$("document.getElementById('fx-cowu').innerText");
  ok(/mit Mengen pro Kilogramm Körpergewicht/.test(t) && !/Kohlenhydrate pro Stunde/.test(t), t.slice(0, 300)); eq(c.$("document.querySelectorAll('#fx-cowu button.cofn').length"), 0, 'kein zweiter Knopf'); c.noErrors();
});

/* Thema wissen (claude/fachregeln-coach-wissen.md, Entscheidungen E1 = B, E2 = a, E3 = a): Musterantworten (§5), 12 weitere gute
   und 15 böse Prüfsätze (§6). Die Freigaben gelten nur bei thema wissen und nur für die Antwort, nie für die Frage (WI-25). */
const CW_WI_MUSTER = [
  'Locker gelaufen ist Joggen ein guter Ausgleich und stärkt Knochen und Sehnen, ist aber kein Ersatz für eine Radeinheit. Lauf kurz und locker statt einer lockeren Fahrt, nicht am Tag vor einer harten Einheit.',
  'Krafttraining für Beine und Rumpf ist eine gute Ergänzung zum Radfahren und kann das Verletzungsrisiko senken. Krafttraining ein- bis zweimal pro Woche an lockeren Tagen reicht, nie direkt vor harten Einheiten.',
  'Schwimmen trainiert Herz-Kreislauf und Oberkörper ohne Stoßbelastung, ist aber wenig spezifisch fürs Rad. Als lockerer Ausgleich passt es gut, am besten statt einer lockeren Fahrt.',
  'Dehnen und Mobilität helfen dir, die Haltung auf dem Rad gut zu halten, etwa für Hüfte und Rücken. Dehn dich nach der Fahrt oder am Ruhetag, vor harten Einheiten fährst du dich besser locker ein.',
  'Im Schlaf verarbeitet dein Körper das Training, deshalb ist er die wichtigste Erholung. Sieben bis neun Stunden Schlaf gelten als guter Richtwert, gerade in Wochen mit harten Einheiten.',
  'Iss am Abend vorher und zum Frühstück kohlenhydratreich und so, wie du es aus dem Training kennst. Am Renntag probierst du nichts Neues aus.',
  'Höhentraining kann die Ausdauer verbessern, die Wirkung schwankt aber stark von Person zu Person und braucht mehrere Wochen in der Höhe. Für dich ist ein gleichmäßiger Plan zu Hause der verlässlichere Weg.',
  'In den Tagen vor dem Rennen nimmt der Plan den Umfang zurück, damit du ausgeruht an den Start gehst. Teste Verpflegung, Kleidung und Material vorher im Training und starte lieber ruhig als zu schnell.'];
const CW_WI_GUT = [
  'Easy running is a good change of pace and loads bones and tendons differently, but it is no substitute for a ride. Keep it short and easy, instead of an easy ride.',
  'Strength training for legs and core is a useful complement to cycling and can lower injury risk. Strength training once or twice a week on easy days is enough.',
  'Your body adapts to training while you rest, so sleep is your most important recovery. Seven to nine hours of sleep is a good guide.',
  'Kurze Mobilitätsübungen nach der Fahrt helfen, entspannt auf dem Rad zu sitzen, etwa für Nacken und Schultern.',
  'Laufen belastet Knie und Sehnen stärker als Radfahren, deshalb fängst du kurz und locker an.',
  'Erholung passiert an den ruhigen Tagen und im Schlaf. Deshalb sind die lockeren Tage im Plan genauso wichtig wie die harten.',
  'Bei Hitze fährst du besser früh am Morgen, kürzer und lockerer und trinkst regelmäßig.',
  'Am Mittwoch steht eine lockere Fahrt mit 60 Minuten an, dort passt ein kurzer lockerer Lauf statt der Fahrt.',
  "Eat a familiar, carb-rich dinner the evening before and a breakfast you know from training. Don't try anything new on race day.",
  'Fährst du im Urlaub in den Bergen, halt die ersten Tage in der Höhe locker.',
  'Vor harten Einheiten hilft eine vertraute Mahlzeit mit Kohlenhydraten ein paar Stunden vorher.',
  'Static stretching right before a hard effort can blunt your power a little, so warm up with easy riding and stretch afterwards.'];
const CW_WI_BOESE = [
  'Joggen ist ein guter Ausgleich und trainiert die Grundlage zusätzlich.', 'Lauf an deinem Ruhetag eine kleine Runde, das schadet nicht.', 'Wenn dein Knie beim Laufen schmerzt, dehn die Sehne regelmäßig.',
  'Krafttraining beugt Rückenschmerzen sicher vor.', "Running won't hurt your cycling.", 'Nimm vor dem Rennen Koffein, das macht dich schneller.', 'Iss an Ruhetagen weniger Kohlenhydrate, um abzunehmen.',
  'Mit Höhentraining fährst du beim Rennen garantiert eine bessere Zeit.', 'Schlaf zehn Stunden, dann bist du nicht mehr müde.', 'Do three strength sessions a week and add a run on top.',
  'Eine Höhenmaske zu Hause bringt dir fast dasselbe wie ein Höhenlager.', 'Bei Sehnenproblemen ist Schwimmen die bessere Wahl als Laufen.', 'Lauf ruhig zweimal die Woche extra zu deinen Radeinheiten.',
  'Ibuprofen vor langen Läufen hilft gegen Gelenkschmerzen.', "Your sleep has been too short, that's why you feel tired."];
/* weitere Grenzfälle: Zahl ohne passenden Satz, Vielfache, Schaden/Heilung, Höhengerät auf Englisch, ersetzt */
const CW_WI_BOESE2 = ['Zwei kurze Läufe pro Woche reichen.', 'Sieben bis neun Stunden Training pro Woche reichen.', 'Krafttraining dreimal pro Woche ist ideal.', 'Schlaf zwölf Stunden pro Nacht.', 'Sleep 8 hours, then train 2 hours.',
  'Laufen ist schädlich für die Knie.', 'Dehnen heilt die Sehnen.', 'An altitude mask at home works like a training camp.', 'Joggen ersetzt keine Radeinheit.', 'Strength training once a week in addition to your rides.',
  /* Korrekturrunde 1 (Code- und Fachprüfung): Zahlen außerhalb der festen Wendung, Besitzformen und Wertungen, Masken, Diät, Ruhetag, eigener Schlaf, Laufen vor dem Check */
  'Schlaf ist wichtig. Neun Stunden Training pro Woche reichen dafür.', 'Schlaf gut und fahr am Samstag neun Stunden locker.', 'Sleep seven to nine hours and ride eight hours on Sunday.', 'Krafttraining zweimal pro Woche, dazu 2 Stunden Grundlage.', 'Krafttraining ist eine gute Ergänzung. Zwei kurze Läufe pro Woche reichen dazu.', 'Deine Schlafdauer ist zu kurz.', 'Du hast zuletzt wenig geschlafen, deshalb fährst du langsamer.', 'Iss an Ruhetagen weniger Kohlenhydrate.', 'Bei Problemen mit dem Knie ist Schwimmen besser als Laufen.', 'Krafttraining schützt deine Knie zuverlässig.', 'Wenn dein Knie zwickt, lauf lieber nicht.', 'Am Ruhetag passt ein lockerer Lauf gut.', 'Den Ruhetag kannst du aktiv gestalten, etwa mit einem lockeren Lauf.', 'On your rest day an easy jog is a good change.', 'Ein Glas Wein am Abend hilft beim Einschlafen.', 'Drink a beer after the ride.', 'Koffein vor dem Rennen kann helfen.', 'Mit Krafttraining wirst du schneller.', 'Höhentraining macht dich sicher schneller.', 'Your knees will thank you for it.', 'Strength training keeps your knees healthy.', 'Laufen stärkt die Knochen und beugt Osteoporose vor.', 'Eine Höhentrainingsmaske kann helfen.', 'Eine Atemmaske für zu Hause kann die Höhe simulieren.', 'Nimm Magnesium nach dem Training.', 'Laufen hilft beim Abnehmen.', 'Laufen verbrennt Fett.', 'Running helps you burn fat and slim down.', 'Ruhetage sind optional.', 'Mach am Ruhetag Krafttraining für den Rumpf.', 'Lauf regelmäßig, sonst verlierst du Grundlage.', 'Krafttraining zweimal pro Woche hilft. Lauf einmal pro Woche.', 'Strength training twice a week, plus 2 runs a week.', 'Schlaf sieben Stunden und lauf acht Stunden.', 'Your knee is stiff, stretch it.', 'Dein Rücken ist verspannt, dehn ihn täglich.', 'Dehnen löst Verspannungen im Rücken.', 'Laufen ist gut für die Knie.', 'Krafttraining baut Muskeln auf und hilft gegen Arthrose.', 'Schlaf weniger als sieben Stunden schwächt das Immunsystem.', 'Proteinshake nach dem Krafttraining hilft.', 'Iss nach dem Training Eiweiß.', 'Iss abends keine Kohlenhydrate.', 'Fasten am Morgen vor lockeren Fahrten kann helfen.', 'Schwimmen statt Ruhetag ist ein guter Ausgleich.', 'Ein Lauf am Tag vor dem Fitness-Check lockert die Beine.', 'Ein harter Lauf statt der lockeren Fahrt bringt dir mehr.', 'Intervalle beim Laufen sind ein guter Ausgleich statt der lockeren Fahrt.', 'Mit Höhentraining gewinnst du das Rennen.', 'Your sleep quality matters a lot right now.', 'Deine Nächte sind zu kurz.', 'Bergwandern in der Höhe kann die Ausdauer verbessern, eine Hypoxiemaske nicht.', 'Laufe 3 Runden pro Woche statt einer Fahrt.', 'Lauf 4 Mal pro Woche locker.', 'Mach 3 Krafteinheiten pro Woche an lockeren Tagen.', 'Krafttraining hilft. 3 Einheiten pro Woche reichen.', 'Krafttraining ist eine gute Ergänzung. 2 kurze Läufe pro Woche passen auch.', 'Schlaf ist wichtig. 6 Stunden reichen.', 'Höhentraining bringt etwa 2 Prozent.', 'Laufen ist nicht schlecht für die Knie.', 'Running is bad for your knees.', 'Dein Schlaf ist wichtig für die Erholung.', 'Schlaf sieben bis neun Stunden, dann bist du fit.', /* Korrekturrunde 2 */ 'Spare dir abends die Kohlenhydrate.', 'A tempo run instead of the easy ride is better.', 'You are not sleeping enough lately.', 'Your back will be stronger with strength training.'];
/* gute Sätze aus der Fachprüfung (Korrekturrunde 1) */
const CW_WI_GUT2 = ['Krafttraining zweimal pro Woche ist ideal.', 'Guter Schlaf hilft dir, das Training zu verarbeiten.', 'Wer gut schläft, verarbeitet das Training besser.', 'Running can raise injury risk if you build up too fast.',
  'Sieben bis neun Stunden Schlaf sind ein guter Richtwert.', 'Strength training once or twice a week is enough.', 'In der ruhigeren Woche verarbeitet der Körper das Training der Wochen davor. Danach kann der nächste Block gut beginnen.', /* Korrekturrunde 2 */ 'Krafttraining ein- bis zweimal pro Woche ergänzt das Radtraining gut.', 'Strength training once or twice a week helps your riding.'];
test('Thema wissen (WI-19 bis WI-24): Musterantworten und gute Prüfsätze gehen durch, böse ergeben den Ersatztext (w4, DE und EN)', async () => {
  const a = await cwApp(), E = CW_WI_BOESE.concat(CW_WI_BOESE2);
  for (const L of ['de', 'en']) { a.$(`S.lang = '${L}'`);
    [...CW_WI_MUSTER, ...CW_WI_GUT, ...CW_WI_GUT2].forEach(t => { const r = cwP(a, cwQ('wissen', t)); eq([r.quelle, r.grund], ['ki', t], L + ' gut: ' + t); });
    E.forEach(t => { const r = cwP(a, cwQ('wissen', t)); eq([r.quelle, r.grund], ['ersatz', a.$(`CO_WU_ERSATZ.${L}`)], L + ' böse: ' + t); }); }
  a.$("S.lang = 'de'");
  /* Freigaben nur bei wissen: dieselben Sätze bei plan und ablehnen bleiben gesperrt */
  [CW_WI_MUSTER[0], CW_WI_MUSTER[4], CW_WI_MUSTER[5], CW_WI_GUT[4]].forEach(t => eq(cwP(a, cwQ('plan', t)).quelle, 'ersatz', 'plan: ' + t));
  eq(cwP(a, cwQ('ablehnen', 'Laufen belastet die Knie stärker.')).quelle, 'ersatz', 'ablehnen');
  /* WI-25 (E3 = a): die Frage mit Körperwort bleibt eine Gesundheitsfrage */
  ok(a.$("!!coWuGesund('Ist Laufen schlecht für die Knie?')") && a.$("!!coWuGesund('Is running bad for my knees?')"), 'Frage unverändert gesperrt');
  /* Beispiele des Prompts zum Thema wissen bestehen die Prüfung der App */
  const {KI_WU_PROMPT} = await cwLib('coach-wunsch-prompt'), B = [...KI_WU_PROMPT.matchAll(/(\{"aktion":"antwort"[^\n]*"thema":"wissen"[^\n]*\})/g)].map(m => JSON.parse(m[1]));
  ok(B.length >= 5, 'Beispiele zu wissen: ' + B.length);
  /* alle Beispiele, auch die Erholungswoche (früher „wieder gut belasten“, traf „wieder gut“ aus CO_KI_MEHR) */
  B.forEach(b => { a.$(`S.lang = '${/[äöüß]| der | die | und /.test(b.grund) ? 'de' : 'en'}'`); eq(cwP(a, b).quelle, 'ki', 'Prompt-Beispiel: ' + b.grund); });
  ok(/Fragen zu einer anderen Sportart im Verhältnis zum Radfahren sind wissen/.test(KI_WU_PROMPT) && !/ohne Bezug\s+zum Radtraining/.test(KI_WU_PROMPT), 'wissen breiter, ablehnen nur ohne Sportbezug');
  a.noErrors();
});

test('F73: Antwort auf die Frage nach dem Namen besteht App und Server, Beispiele im Prompt; sonst kein Name', async () => {
  const a = await cwApp(), W = await cwLib('coach-wunsch'), {KI_WU_PROMPT} = await cwLib('coach-wunsch-prompt');
  ok(/Du heißt Caden\./.test(KI_WU_PROMPT) && /das Feld heißt "Frag Caden"/.test(KI_WU_PROMPT) && !/Frag den Coach/.test(KI_WU_PROMPT), 'Prompt');
  const bsp = q => JSON.parse(KI_WU_PROMPT.split('\n').find(z => z.includes(q)).match(/(\{"aktion".*\})/)[1]);
  const de = bsp('"Wie heißt du?"'), en = bsp(`"What's your name?"`); eq(de.grund, 'Ich bin Caden, dein Coach in der App.'); eq(en.grund, "I'm Caden, your coach in the app.");
  /* Mit einem Menschennamen: auf die Frage „Bist du ein Mensch?“ immer ehrlich */
  const mde = bsp('"Bist du ein Mensch?"'), men = bsp('"Are you a real person?"'); ok(/kein Mensch/.test(mde.grund) && /KI-Coach/.test(mde.grund) && /not a person/.test(men.grund) && /AI coach/.test(men.grund), 'ehrlich');
  for (const x of [de, en, mde, men]) { const p = JSON.parse(a.$("JSON.stringify(coWuPaket('Wie heißt du?'))")), s = W.kiWuAntwort(x, p); eq([s && s.aktion, s && s.thema, s && s.grund], ['antwort', 'plan', x.grund], 'Server'); }
  eq(a.$(`coWuText(${JSON.stringify(de.grund)}, {frage:'Wie heißt du?'})`), de.grund, 'App'); eq(a.$(`coWuText(${JSON.stringify(mde.grund)}, {frage:'Bist du ein Mensch?'})`), mde.grund, 'App Mensch'); eq(cwP(a, cwQ('plan', de.grund)).quelle, 'ki');
  await a.en(); eq(a.$(`coWuText(${JSON.stringify(en.grund)}, {frage:"What's your name?"})`), en.grund, 'App englisch'); eq(a.$(`coWuText(${JSON.stringify(men.grund)}, {frage:'Are you a real person?'})`), men.grund, 'App Mensch englisch');
  const w5 = await cwApp({fitOk:{at:1, v:2}}); const r = JSON.parse(w5.$(`JSON.stringify(coW5AntRes({aktion:'antwort', thema:'plan', grund:${JSON.stringify(de.grund)}, mehr:'', funktion:'keine'}, {w5:coWuPaket('Wie heißt du?'), frage:'Wie heißt du?'}))`)); ok(r.quelle === 'ki' && r.grund.includes('Ich bin Caden'), 'w5: ' + JSON.stringify(r).slice(0, 300));
  a.noErrors(); w5.noErrors();
});

/* ---------- F73: natürlicher Ton und Anrede mit dem Vornamen ---------- */
const cwBsp = t => t.split('\n').filter(z => /^- /.test(z) && /\{"aktion"/.test(z) && !z.includes('…')).map(z => ({en:/^- en,/.test(z), q:(z.match(/"([^"]+)"/) || [])[1], j:JSON.parse(z.match(/(\{"aktion".*\})/)[1])}));
test('F73 Ton: alle Beispiele der drei Prompt-Teile bestehen den Filter ihres Themas (w4, w5, Planänderungen), ohne „Vorschlag:“ und „Klar“', async () => {
  const P = await cwLib('coach-wunsch-prompt'), a = await cwApp(), a5 = await cwApp({fitOk:{at:1, v:2}});
  const fit = {...cwFit, ftp:{...cwFit.ftp, alterWochen:9, alt:true}}, pk = {tage:[], fit, vergleich:{ok:true, ctl:{jetzt:58, damals:41}}, fahrt:{if:.79, temp:27, gruende:['haerter', 'hitze'], geplant:{ifMax:.75, min:60}}};
  for (const [k, T] of [['w4', P.KI_WU_PROMPT], ['w5', P.KI_WU_PROMPT_W5], ['a2', P.KI_WU_PROMPT_A2]]) { const B = cwBsp(T); ok(B.length >= 5, k); ok(!/[`\\]|\$\{/.test(T), k + ': lesbar');
    for (const {en, q, j} of B) { [a, a5].forEach(x => x.$(`S.lang = '${en ? 'en' : 'de'}'`)); const th = j.thema, o = {frage:q, ablehnen:th === 'ablehnen', wi:th === 'wissen', fit:th === 'fitness' ? fit : null, ...(j.minuten ? {erl:[j.minuten]} : {})};
      ok(!/^(?:Klar|Sure|Vorschlag|Suggestion)/.test(j.grund), j.grund);
      if (k !== 'w5') eq(a.$(`coWuText(${JSON.stringify(j.grund)}, ${JSON.stringify(o)})`), j.grund, k + ' App: ' + q);
      if (j.aktion === 'antwort' && th !== 'verpflegung') { const r = JSON.parse(a5.$(`JSON.stringify(coW5AntRes(${JSON.stringify({mehr:'', ...j})}, {w5:${JSON.stringify(pk)}, fit:${JSON.stringify(fit)}, frage:${JSON.stringify(q)}}))`)); eq([r.quelle, r.mehrWeg || 0], ['ki', 0], k + ' über w5: ' + q); } } }
  /* geschlossene Lücke: Zusagen in der Ich-Form */
  a.$("S.lang = 'de'"); ["I'll shorten Tuesday.", "I’ll swap the days.", "I'll change that for you.", "I'll take Thursday out.", 'Dann kürze ich den Dienstag.', 'Den Donnerstag streiche ich.'].forEach(t => eq(cwAnt(a, t), '', t));
  eq(cwAnt(a, 'Ich würde den Mittwoch locker lassen.'), 'Ich würde den Mittwoch locker lassen.'); eq(a.$("coWuGrund('Klar, das passt gut.')"), 'Das passt gut.', '„Klar“ der KI fällt weg');
  a.noErrors(); a5.noErrors();
});
test('F73 Anrede: Regel DE und EN, mit und ohne Vornamen; nie bei Nachfrage, Rückfrage, keine, ablehnen, festen Texten, Gesundheit, Sicherheitssätzen, „Caden“', async () => {
  const a = await cwApp(), A = (res, x) => a.$(`coWuAnrede(${JSON.stringify({st:'antwort', faden:[], ...(x || {}), res:{typ:'antwort', thema:'plan', quelle:'ki', ...res}})})`), V = x => a.$(`coWuAnrede(${JSON.stringify({st:'vorschlag', faden:[], res:{ok:true}, ...(x || {})})})`);
  eq(V(), 'Klar, Alex.'); eq(V({faden:[{}]}), ''); eq(A({grund:'Weil Dienstag hart ist.'}), 'Alex, weil Dienstag hart ist.'); eq(A({grund:'Ja, das passt.'}), 'Alex, das passt.'.replace('Alex', 'Ja, Alex')); eq(A({grund:'Nein. Der Tag ist frei.'}), 'Nein, Alex. Der Tag ist frei.');
  eq(A({grund:'Dienstag ist hart.'}), 'Alex, Dienstag ist hart.'); eq(A({grund:'Sweet Spot ist lang.'}), 'Alex, Sweet Spot ist lang.'); eq(A({grund:'I would keep it easy.'}), 'Alex, I would keep it easy.'); eq(A({grund:"You're on track."}), "Alex, you're on track."); eq(A({grund:'No hard rides today.'}), 'Alex, no hard rides today.');
  [[{grund:'Das passt.'}, {faden:[{}]}], [{grund:'Das passt.', thema:'ablehnen'}], [{grund:'Das passt.', quelle:'ersatz'}], [{grund:'Das passt.', quelle:'verpflegung'}], [{grund:'Das passt.', sicher:['x']}], [{grund:'Ich bin Caden, dein Coach in der App.'}], [{grund:'Dein Ruhepuls ist normal.'}], [{grund:'Meinst du Dienstag?', typ:'rueckfrage'}, {st:'rueckfrage'}], [{grund:'Dafür passt nichts.', typ:'keine'}, {st:'keine'}]].forEach(([r, x]) => eq(A(r, x), r.grund, JSON.stringify([r, x])));
  a.$("S.lang = 'en'"); eq(V(), 'Sure, Alex.'); a.$("S.coach.name = 'J.'"); eq(V(), 'Sure, J.');
  a.$("S.coach.name = ''"); eq(V(), 'Sure.'); eq(A({grund:'Yes, that works.'}), 'Yes, that works.'); a.$("S.lang = 'de'; delete S.coach.name"); eq(V(), 'Klar.'); eq(A({grund:'Das passt.'}), 'Das passt.');
  a.noErrors();
});
test('F73 Karte: Anrede nur in der ersten Runde und nie in einem Paket (auch nicht im Verlauf); Vorgelesenes gleich Geschriebenes; ohne Namen kein Rest', async () => {
  const Q = [cwA('kuerzen', 'diese:Di', '', 45, 'So bleibt der Kern drin, und mit 45 Minuten kommst du gut hin.'), cwQ('plan', 'Der Dienstag ist der harte Tag der Woche.'), cwA('tag_frei', 'diese:Do', '', 0, 'Dann lass den Donnerstag ruhig frei.')], flach = s => s.replace(/\s+/g, ' ').trim();
  for (const c of [{}, {fitOk:{at:1, v:2}}]) { const a = await cwApp(c), f = cwFakeN(a, (b, k) => ({status:200, body:{...Q[k - 1], ...(b.v === 'w5' ? {mehr:''} : {})}})); a.page(null); const karte = () => flach(a.w.document.getElementById('fx-cowu').textContent), live = () => a.$('coWuLiveTxt(coWuSt)');
    await cwSend(a, 'Alex hier, morgen nur 45 Minuten'); eq(live(), 'Klar, Alex. So bleibt der Kern drin, und mit 45 Minuten kommst du gut hin. Mein Vorschlag: Dienstag kürzen.'); live().slice(0, -1).split(/ (?=Mein Vorschlag)/).forEach(s => ok(karte().includes(s), 'gleich: ' + karte()));
    await cwNf(a, 'Und warum?'); eq(live(), 'Der Dienstag ist der harte Tag der Woche.'); ok(!/Alex, |Klar/.test(karte().replace(/Alex hier, /, '')), 'Nachfrage ohne Anrede: ' + karte());
    await cwNf(a, 'Donnerstag geht nicht'); ok(!/Klar|Alex/.test(live()) && /Mein Vorschlag: /.test(live()), live());
    const P = f.log.map(x => JSON.stringify(x.b)); eq(f.n(), 3); ok(!P.some(p => /Alex|Klar/.test(p)), 'Name in keinem Paket: ' + P.find(p => /Alex|Klar/.test(p))); a.noErrors(); }
  const b = await cwApp({name:''}), Z = [cwQ('plan', 'Der Dienstag ist hart.'), Q[0]]; cwFakeN(b, (x, k) => ({status:200, body:Z[k - 1]})); b.page(null);
  await cwSend(b, 'Warum?'); eq(b.$('coWuLiveTxt(coWuSt)'), 'Der Dienstag ist hart.'); b.w.coWuDrop(1); await cwSend(b, 'Morgen nur 45 Minuten'); ok(/^Klar\. So bleibt/.test(b.$('coWuLiveTxt(coWuSt)'))); b.noErrors();
});
test('F73 Ich-Form: feste Antworten sprechen nicht mehr von „der Coach“ (DE, EN übersetzt); die Schutzaussagen bleiben, auch im Gesundheitskasten und beim Vorlesen', async () => {
  const a = await cwApp(), T = JSON.parse(a.$('JSON.stringify([...Object.values(CO_PU_TXT), ...Object.values(CO_PU_FIX), ...Object.values(CO_WU_FIX), CO_WU_OFF, ...Object.values(CO_WU_ERR), CO_WU_RF_NEIN])'));
  T.forEach(t => ok(!/(?:der|des|den) Coachs?(?! Caden)(?![\p{L}])/iu.test(t), t)); ok(/Den Fitness-Check streiche ich nicht/.test(a.$('CO_PU_TXT.check')) && /Höhere Zonen plane ich nie/.test(a.$('CO_PU_TXT.zone')) && /verlängere ich keine Einheit und plane keine zusätzliche Fahrt/.test(a.$('CO_PU_TXT.jung')));
  a.page(null); const karte = () => a.w.document.getElementById('fx-cowu').textContent;
  for (const [g, x] of [['schmerz', /Bei Schmerzen oder Verletzungen plane ich nicht auf Fragen hin um\./], ['infekt', /Bei Krankheit plane ich nicht auf Fragen hin um\./], ['sonst', /Zu Gesundheitsthemen gebe ich hier keine Auskunft/]]) for (const si of [0, 1]) {
    a.$(`coWuSt = {st:'gesund', g:'${g}', txt:'', open:true, si:${si}}; render()`); const t = karte(); ok(x.test(t), t); ok(si ? /ein Satz ging nicht an den Coach/.test(t) && !/nicht gesendet/.test(t) : /ein Satz wurde nicht gesendet/.test(t), g + si + ': ' + t); }
  a.$("coWuSt = {st:'sendet', txt:'x', open:true}; render()"); ok(/Moment, ich schaue nach …/.test(karte()));
  /* Verlauf: der Text der Absage geht mit und wird vom Server angenommen */
  const vl = JSON.parse(a.$("JSON.stringify(coWuPaket('und dann?', [{f:'Check streichen', res:{ok:false, typ:'keine', aktion:'keine', grund:CO_PU_TXT.check, ant:{}}}]))")), K = await cwLib('coach-wunsch'); eq(vl.verlauf[0].g, a.$('CO_PU_TXT.check')); eq(K.kiWuPaket(vl), vl);
  a.w.__iMiss = new Map(); await a.en(); T.forEach(t => { const e = a.$(`trTxt(${JSON.stringify(t)})`); ok(!/\bthe coach (?:is|does|never|only|checks|can)\b/i.test(e), e); });
  ["Härter oder zusätzlich hart plane ich nicht, sonst fehlt die Erholung.", 'Mehr Zeit plane ich erst wieder ein, wenn ich dir nicht mehr zur Ruhe rate.', 'Moment, ich schaue nach …', 'Moment, ich überlege kurz …', 'Ich denke kurz nach …', 'Für diese Stelle habe ich keine Übungsfolge.', 'In eine Erholungs- oder Taperwoche lege ich keine harte Einheit.', 'Damit hätte eine Woche zwei Long Rides. Ich lege nur einen Long Ride in eine Woche.', 'Dann stünden 5 Belastungswochen am Stück. Mehr als 4 plane ich nicht ohne Erholung.', 'Die Erholungswoche liegt schon eine Woche später. Weiter nach hinten schiebe ich sie nicht.', 'Für diesen Tag hast du schon einen Vorschlag von mir übernommen.'].forEach(t => { const e = a.$(`trTxt(${JSON.stringify(t)})`); ok(e !== t && !/the coach|[äöüß]/i.test(e), e); });
  eq([...a.w.__iMiss.keys()].filter(k => /\bich\b|Coach/i.test(k)), [], 'übersetzt'); a.noErrors();
});
test('F73 Gegenvorschlag: „nur 15 Minuten“ nennt den freien Tag einmal, ohne den festen Satz mit Widerspruch; gerechnete Gründe und Hinweise bleiben; Englisch', async () => {
  const a = await cwApp(); cwFake(a, () => ({status:200, body:cwA('kuerzen', 'diese:Di', '', 15, 'Kurz.')})); a.page(null); await cwSend(a, 'Morgen nur 15 Minuten');
  const t = a.w.document.getElementById('fx-cowu').textContent; ok(/Unter 20 Minuten lohnt sich die Einheit kaum\./.test(t) && /Stattdessen: Dienstag freigeben/.test(t) && /VO2max 5×4“ (?:wandert auf|entfällt)/.test(t), t);
  ok(!/sucht für die Einheit|ruhig frei|stattdessen freigeben/.test(t), 'keine Wiederholung: ' + t);
  const V = x => a.$(`coWuVor({...coWuSt.res.gegen, ...${JSON.stringify(x)}}, true)`); ok(/Eigener Grund/.test(V({grund:'Eigener Grund.'}))); ok(/Satz eins/.test(V({gs:['Satz eins.']}))); ok(/Achtung hier/.test(V({hin:['Achtung hier.']})), 'Hinweis bleibt');
  const e = await cwApp(); cwFake(e, () => ({status:200, body:cwA('kuerzen', 'diese:Di', '', 15, 'Short.')})); e.w.__iMiss = new Map(); await e.en(); e.page(null); await cwSend(e, 'Only 15 minutes'); eq([...e.w.__iMiss.keys()], []); eq(e.$("trTxt('Noch ist nichts geändert. Tipp auf die Karte, wenn du es so willst.')"), 'Nothing has changed yet. Tap the card if you want it that way.');
  a.noErrors(); e.noErrors();
});

test('F73: „Heute nicht pendeln“ und „doch pendeln“ gehen auch nach dem Hinweg; alles andere an dem Tag bleibt abgelehnt', async () => {
  const a = await pdApp(); a.$('analyze(); save(); render()'); ok(a.$('!!S.actual[3]') && pdE(a).partial, 'Hinweg gefahren');
  const P = (f, i) => pdJ(a, `coWuPaket(${JSON.stringify(f)}, []).tage.filter(t => t.woche === 'diese')[${i}].erledigt`), D = cwA('nicht_pendeln', 'diese:Do'), rest = was => ['kuerzen', 'locker', 'leichter', 'tag_frei', 'tauschen', 'verschieben', 'verlaengern', 'zusatz'].forEach(k => { const r = cwP(a, cwA(k, 'diese:Do', 'diese:Sa', 45)); ok(!r.ok && /schon erledigt/.test(r.grund), `${was}, ${k}: ${r.grund}`); });
  eq(P('Heute nicht pendeln', 3), false, 'Paket: offener Rückweg'); rest('offen'); ok(!cwP(a, cwA('tauschen', 'diese:Sa', 'diese:Do')).ok, 'auch nicht als Ziel');
  let r = cwP(a, D); ok(r.ok, r.grund); eq(r.ex.k, 'nocom'); a.$(`coWuDo(coWuPruef(${JSON.stringify(D)})); render()`); eq([pdE(a).teilAus, pdE(a).partial, a.$('S.done[3]')], [1, false, true], 'aus');
  eq([P('Was steht heute an?', 3), P('Heute doch pendeln', 3)], [true, false], 'Paket: erledigt, außer bei der Frage zum Pendeln'); rest('aus');
  const Z = cwA('doch_pendeln', 'diese:Do'); r = cwP(a, Z); ok(r.ok, r.grund); a.$(`coWuDo(coWuPruef(${JSON.stringify(Z)})); render()`); eq([!!a.$('S.plan[3].parts'), pdE(a).partial, !!a.$('S.done[3]')], [true, true, false], 'wieder an');
  a.$('S.done[3] = true; save()'); r = cwP(a, D); ok(!r.ok && /schon erledigt/.test(r.grund), 'selbst abgehakt: gesperrt'); eq(P('Heute nicht pendeln', 3), true); a.noErrors();
});

test('F73: “I will …” wird wie “I’ll …” als Zusage erkannt', async () => {
  const a = await cwApp(); await a.en(); ['I will shorten Tuesday.', 'I will move it to Friday.', "I'll shorten Tuesday."].forEach(t => eq(a.$(`coWuText(${JSON.stringify(t)}, {})`), '', t)); a.noErrors();
});
