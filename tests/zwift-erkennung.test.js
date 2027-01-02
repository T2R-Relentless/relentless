/* F95: gefahrene Zwift-Rennen erkennen (src/js/43h-zwift-erkennung.js). Soll: claude/fachvorgaben-f95-zwift-erkennung.md.
   Alle Fahrten und Messwerte sind erfunden. Teil 1 prüft die reinen Funktionen (Name, Verdacht, 15 Beispielfahrten). */
R.file = 'zwift-erkennung';
const ZF_FTP = 250, zfP = pc => Math.round(ZF_FTP * pc / 100);
/* Beispielfahrten der Fachvorgabe: [Nr., Name, Minuten, Werte, erwartet]. w: if, m20, m1 in % FTP, c20, hb */
const ZF_15 = [
  [1, 'Zwift - Race: Stage 1 (C) on Volcano Circuit in Watopia', 38, {if:98}, 'ja'],
  [2, 'Zwift - Race: Category Enforcement Race // Zwift Test Event (B)', 30, {if:100}, 'ja'],
  [3, 'Zwift - Group Ride: Club Ride (D) on Downtown Dolphin in Crit City', 60, {if:78}, ''],
  [4, 'Zwift - Watopia', 65, {if:91, m20:98, m1:133, c20:5, hb:'400'}, 'frage'],
  [5, 'Zwift - W09 Di 29.12. VO2max 30/15 on Tempus Fugit in Watopia', 63, {if:84, c20:43}, ''],
  [6, 'Zwift - Watopia', 53, {if:85, m20:89, m1:114, c20:38}, ''],
  [7, 'Zwift - FTP Ramp Test', 32, {if:91, rmp:356}, ''],
  [8, 'Zwift - London', 45, {if:87, m20:103, m1:135, c20:0, hb:'1200'}, ''],
  [9, 'Zwift - Watopia', 60, {if:82, m20:82, m1:114, c20:4}, ''],
  [10, 'Zwift - ZRacing Halo', 35, {est:1}, 'ja'],
  [11, 'Zwift - Watopia', 40, {est:1}, ''],
  [12, 'Zwift - Race: Crit Club (B)', 24, {if:103}, 'ja'],
  [13, 'Zwift - Race: Crit Club (B)', 24, {if:103}, 'ja'],
  [14, 'Zwift - Race: Epic Club (C)', 80, {if:90}, 'ja'],
  [15, 'Zwift - Race: ZRL (D)', 12, {if:80}, 'ja']];
function zfA(n, min, w){ const a = {id:'m1', n, in:1, sec:min * 60}; if (w.est) a.est = 1; else { a.np = zfP(w.if); ['m20', 'm1'].forEach(k => { if (w[k]) a[k] = zfP(w[k]); }); ['c20', 'hb', 'rmp', 'm20h', 'h20'].forEach(k => { if (w[k] != null) a[k] = w[k]; }); } return a; }
const zfO = {ftp:ZF_FTP, hm:185};

test('F95 Namensregel: alle Namensformen', async () => {
  const a = await boot(), f = (n, e) => a.w.eval('zwfName')(n, e), soll = (L, v) => L.forEach(n => eq(f(n), v, n));
  soll(['Zwift - Race: Stage 1 (C) on Volcano Circuit in Watopia', 'Race: Category Enforcement Race // Zwift Test Event (B)', 'Zwift - Race: SZR After Work Party (E) on Downtown Dolphin in Crit City', 'Zwift - ZRacing Halo', 'ZRL Division 1', 'WTRL TTT', 'Zwift Racing League', 'Team Time Trial',
    'Crit Club B', 'Zwift - Epic Club', 'TT Club', 'Crit Race', 'Mein Rennen am Abend', 'races', 'RACE'], 'ja');
  soll(['Zwift - Group Ride: Club Ride (D) on Downtown Dolphin in Crit City', 'Zwift - Group Ride: Race the Sun', 'Group Workout: Race', 'Pace Partner Ride: Race', 'Zwift - RoboPacer Coco'], 'gruppe');
  soll(['Zwift - Pre-Race', 'Race Prep', 'Race Simulation', 'Race Day', 'Race Pace', 'Race Opener', 'Race Warm-up', 'Race Recon', 'Race Practice', 'Race Workout', 'Zwift - FTP Ramp Test', 'Crit Group Ride', 'Racing 101', 'Pacer Race', 'Race Meetup', 'Gran Fondo', 'Warmup Race', 'Cooldown ZRL', 'Cool-down', 'Openers', 'Race Intervals',
    'Race Training', 'Post-Race', 'After Race', 'Locker vor dem Rennen', 'Ausfahren nach dem Rennen', 'Rennsimulation'], 'aus');
  soll(['Crit', 'Zwift - Crit Night', 'Criterium', 'Time Trial', 'Zeitfahren', 'Racing Team'], 'frage');
  soll(['Zwift - Watopia', 'Zwift - Hammie Hammer', 'Zwift - Steady Zone 2 Block', 'Zwift - Norwegian Method Endurance', 'Zwift - Glasgow Crit Circuit in Scotland', 'Neokyo Crit Course', 'Crit City', 'Zwift - Zone 2 on Innsbruckring in New York', 'Zwift - Zone 2 on Glasgow Crit Circuit in Scotland',
    'Zwift - Freie Fahrt am Nachmittag on Downtown Dolphin in Crit', 'Traceur', 'Racer', 'Erennen', ''], '');
  soll(['Zwift - W09 Di 29.12. VO2max 30/15', 'W9 Mo Race', 'relentless-w09-di-race', 'Relentless_Woche_9'], 'eigen');
  eq(f('Zwift - Sweet Spot 3×12 on Tempus Fugit in Watopia', ['Sweet Spot 3×12']), 'eigen', 'Name einer geplanten Einheit'); eq(f('Race 3x5', ['Race 3x5']), 'eigen'); a.noErrors();
});
test('F95 Erkennung: die 15 Beispielfahrten', async () => {
  const a = await boot(), f = a.w.eval('zwfPruef');
  ZF_15.forEach(([nr, n, min, w, v]) => { [n, n.slice(0, 60)].forEach(x => eq(f(zfA(x, min, w), zfO).st, v, `Beispiel ${nr}: ${x}`)); });
  const r4 = zfA(...ZF_15[3].slice(1, 4)); eq(f({...r4, in:0}, zfO).st, '', 'draußen nie'); eq(f({...zfA(...ZF_15[0].slice(1, 4)), in:0}, zfO).st, '', 'Name nur auf der Rolle');
  eq(f(zfA('ZRL', 9, {if:100}), zfO).st, '', 'unter 10 Minuten'); eq(f(zfA('ZRL', 151, {if:80}), zfO).st, '', 'über 150 Minuten'); eq(f(zfA('ZRL', 10, {est:1}), zfO).st, 'ja', 'ohne Leistung zählt der Name');
  eq(f(zfA('Time Trial', 30, {if:84}), zfO).st, '', 'unklarer Name unter 0,85'); eq(f(zfA('Time Trial', 30, {if:85}), zfO).st, 'frage'); eq(f(zfA('Time Trial', 30, {est:1}), zfO).st, 'frage', 'ohne Leistung fragt der unklare Name');
  a.noErrors();
});
test('F95 Verdacht: jede Grenze einzeln, Gegenbeweis, passende Einheit', async () => {
  const a = await boot(), f = a.w.eval('zwfPruef'), b = {if:91, m20:98, m1:133, c20:5, hb:'400'}, s = (w, o, min) => f(zfA('Zwift - Watopia', min || 65, {...b, ...w}), {...zfO, ...o}).st;
  eq(s({}), 'frage'); eq([s({}, {}, 19), s({}, {}, 20), s({}, {}, 100), s({}, {}, 101)], ['', 'frage', 'frage', ''], 'Dauer');
  eq([s({if:84}), s({if:85}), s({m20:94}), s({m20:95, m1:130}), s({m20:131, m1:170})], ['', 'frage', '', 'frage', ''], 'Intensität, beste 20 Minuten');
  eq([s({c20:15}), s({c20:16}), s({c20:null}), s({m1:122}), s({m1:123})], ['frage', '', '', '', 'frage'], 'durchgehend, Spitzen');
  eq([s({hb:'300,899'}), s({hb:'300,900'}), s({hb:''}), s({rmp:300})], ['frage', '', 'frage', ''], 'langer Block, Rampentest');
  eq([s({m20h:147}), s({m20h:148}), s({h20:140}), s({m20h:147}, {hm:0})], ['', 'frage', '', 'frage'], 'Puls nur als Gegenbeweis');
  eq([s({}, {noP:true}), s({}, {ftp:0}), s({}, {tag:true}), s({}, {passt:() => true}), s({}, {passt:() => false})], ['', '', '', '', 'frage'], 'ohne Leistungsmesser, ohne FTP, markiertes Rennen am Tag, passende Einheit');
  let n = 0; f(zfA('Zwift - Watopia', 60, {if:70}), {...zfO, passt:() => { n++; return false; }}); eq(n, 0, 'die Einheit wird nur bei Verdacht gerechnet'); a.noErrors();
});

/* ---------- Teil 2: in der App. Plan ab Montag, 9.11.2026; jede Lage legt Woche und Uhr fest ---------- */
const ZF_U = {ruhe:{t:'rest', n:'Ruhetag', m:0}, basis:{t:'base', n:'Grundlage Z2', m:60, lo:56, hi:72, cad:'90 U/min', st:'Locker'}, thr:{t:'thr', n:'Schwelle 3×12', m:75, lo:95, hi:105, cad:'90 U/min', st:'3 × 12 Min.', iv:{reps:3, work:12, rest:5, lo:95, hi:105, wu:15, cd:9}},
  vo2:{t:'vo2', n:'VO2max 4×4', m:60, lo:110, hi:118, cad:'95 U/min', st:'4 × 4 Min.', iv:{reps:4, work:4, rest:4, lo:110, hi:118, wu:15, cd:10}}, sst:{t:'sst', n:'Sweet Spot 3×12', m:75, lo:88, hi:94, cad:'90 U/min', st:'3 × 12 Min.', iv:{reps:3, work:12, rest:5, lo:88, hi:94, wu:15, cd:9}},
  long:{t:'long', n:'Long Ride', m:150, lo:60, hi:75, cad:'85 U/min', st:'Zone 2'}, test:{t:'test', n:'Fitness-Check', m:60, lo:100, hi:105, cad:'90 U/min', st:'20 Min.'},
  com:{t:'com', n:'Pendeln mit dem Rad', m:60, lo:45, hi:65, parts:[{lbl:'Hinweg', m:30}, {lbl:'Rückweg', m:30}]}};
const zfTag = i => at(2026, 11, 9 + i, 20);
/* Woche als Namen aus ZF_U, tag = heute (0 = Montag), o: weitere Felder des Plans */
async function zfApp(woche, tag, o){
  const a = await boot({now:zfTag(tag)}); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-06-20', ftp:250, hours:8, age:40, commuter:false, ...(o || {})});
  a.$(`S.hlthOk = iso(0); S.coach = {...(S.coach || {}), on:true}; S.p.start = '2026-11-09'; S.p.hrMax = 185; S.wk = 1; S.plan = ${JSON.stringify(woche.map(k => ZF_U[k]))}; S.done = {}; S.actual = {}; S.p.exe = {}; S.p.exeP = {}; S.p.extra = {}; S.p.mf = undefined; S.man = []; S.lb = {}; S.ae = {L:[], no:[], un:[]}; S.pending = false; cheerShow = null; save(); render()`);
  eq(a.$('dstr(1)'), '2026-11-10'); return a;
}
/* Rennverlauf: 5 Min. Einfahren, harter Start, dann wechselnd um w Watt, Spitzen zwischendurch, 2 Min. aus */
const ZF_RENN = (min = 38, w = 250) => { const s = [[300, 150, 120], [60, 340, 165]]; for (let k = 0; k < Math.round((min - 8) / 2.5); k++) s.push([30, Math.round(w * 1.32), 172], [60, Math.round(w * 1.06), 170], [60, Math.round(w * .8), 168]); s.push([120, 130, 140]); return s; };
/* Wie der Abgleich: einlesen, erkennen, zuordnen, danach dieselben Schritte wie 12 und 25. Liefert die Fahrt-ID */
function zfImp(a, i, segs, name, h){
  a.w.__r = mfRideR(at(2026, 11, 9 + i, h || 18) / 1000, segs, name); a.w.__r.pts.forEach(p => { delete p.lat; delete p.lon; });
  return a.$(`(() => { const x = summarize(__r, ${JSON.stringify(name)}); x.n = ${JSON.stringify(name)}.slice(0, 60); x.in = 1; x.src = 'garmin'; vzAttach(x, __r); const hw = hrHist(__r, 600); if (hw) x.hrW = hw; S.man.push(x); const st = streamOf(__r), hh = hrHist(__r); zwfErkenne(x, st, hh); exeAuto(x, st, hh) || gmPrevWeek(x, st, hh); mfAfterImport([x.day]); analyze(); save(); render(); aeAfter(); ppNach('fahrt'); return x.id; })()`);
}
const zfPlan = a => a.$("JSON.stringify(S.plan.map(x => [x.t, x.n, x.m, !!x.adapted]))");
/* Knöpfe, die den Plan wegen einer Fahrt ändern (Heute): F90-Karte, Caden-Vorschlag, Zusatzfahrt, „Deine Fahrt“ */
const zfKnoepfe = a => { a.page(null); return [...a.w.document.querySelectorAll('button')].map(b => b.getAttribute('onclick') || '').filter(c => /^(ppJa\(|paAccept|mfSoften|dfxTake|coDo|coTake|coGo|coAct)/.test(c) && c !== "coTake('keep')"); };
const zfV = a => { const v = a.$('ppV()'); return v ? [v.art, v.gr || '', v.j, v.st] : null; };
const zfOk = a => { a.noErrors(); eq(a.$('elogRead().map(e => String(e.m || e.msg || e.message || JSON.stringify(e)).slice(0, 160))'), [], 'Fehlerprotokoll leer'); };
const RACE = 'Zwift - Race: Stage 1 (C) on Volcano Circuit in Watopia';

test('F95 Beispiel 1: Rennen an der Grundlage, Vorschlag für Donnerstag, erst der Tipp ändert, Zurücknehmen stellt alles wieder her', async () => {
  const a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'basis'], 1), P = zfPlan(a), id = zfImp(a, 1, ZF_RENN(), RACE);
  eq(a.$(`[zwfSt('${id}'), S.p.zwf['${id}'].q]`), ['ja', 'name']); const e = a.$("S.p.exe['1-1']"); eq([e.x.t, e.verdict !== 'over', e.zwo.t], ['race', true, 'base'], 'als Rennen bewertet, nie „zu schnell“'); eq(a.$('!!S.done[1]'), true, '38 von 60 Min. = erledigt');
  eq(zfPlan(a), P, 'Plan unverändert'); eq(zfV(a), ['entl', 'rennen', 3, 'offen']); const t = a.page(null); ok(/Du bist heute ein Rennen gefahren\./.test(t) && /Fahr am Donnerstag.* locker in Zone 2 statt der harten Einheit/.test(t), t.slice(0, 900)); eq(zfKnoepfe(a).length, 1, 'ein Knopf: ' + zfKnoepfe(a));
  eq(a.$(`S.lb['${id}'].t`), 'race'); eq(a.$(`[vo2rRace('${id}'), ekHart().get('${id}')]`), [true, 'race']);
  a.$('ppJa()'); const x = a.$('S.plan[3]'); eq([x.t, x.m, x.lo, x.hi, x.orig.n], ['base', 60, 56, 72, 'VO2max 4×4']); ok(/Rennen gefahren/.test(x.st), x.st); eq(a.$(`S.p.zwf['${id}'].pv`), 'ja');
  a.$(`zwfNein('${id}')`); eq(zfPlan(a), P, 'Markierung zurück: Einheit wieder da'); eq(a.$("S.p.exe['1-1'].x.t"), 'base', 'wieder als Grundlage bewertet'); eq(a.$(`zwfSt('${id}')`), 'nein'); eq(a.$("zwfVIst(ppV()) && ppV().st === 'offen'"), false);
  a.$('mfUndoGo()'); eq(a.$(`[zwfSt('${id}'), S.plan[3].t, S.p.exe['1-1'].x.t, ppV().st]`), ['ja', 'base', 'race', 'ja'], 'Rückgängig stellt Markierung und Vorschlag wieder her'); zfOk(a);
});
test('F95 Beispiele 2 und 12 bis 15: harte Einheit, Ersatz, Abstand, Wochengrenze, zu kurz', async () => {
  let a = await zfApp(['ruhe', 'basis', 'thr', 'ruhe', 'vo2', 'long', 'ruhe'], 2), id = zfImp(a, 2, ZF_RENN(30), 'Zwift - Race: Category Enforcement Race // Zwift Test Event (B)');
  eq(a.$("[S.p.exe['1-2'].x.t, !!S.done[2], !!S.p.exe['1-2'].adj]"), ['race', true, false], '2: Rennen ersetzt die harte Einheit'); eq(a.$('zwfFaellig()'), null); eq(a.$('S.ae.L.length'), 0, '2: keine Kürzung'); zfOk(a);
  a = await zfApp(['ruhe', 'vo2', 'ruhe', 'ruhe', 'ruhe', 'sst', 'ruhe'], 2); id = zfImp(a, 2, ZF_RENN(24, 262), 'Zwift - Race: Crit Club (B)'); eq(a.$('zwfErsetzt(1, S.plan, S.done)'), {1:2}, '12: Dienstag ersetzt'); eq(a.$('zwfFaellig()'), null, '12: kein Vorschlag');
  eq(a.$('ppKenn(ppCtx()).aus.length'), 0, '12: kein Ausfall für F90 (Ä4)'); eq(a.$('coYesterday().miss'), false); a.$(`zwfNein('${id}')`); eq(a.$('ppKenn(ppCtx()).aus.length'), 1, '12: nach dem Zurücknehmen zählt er wieder'); zfOk(a);
  a = await zfApp(['ruhe', 'vo2', 'ruhe', 'sst', 'ruhe', 'long', 'ruhe'], 2); zfImp(a, 2, ZF_RENN(24, 262), 'Zwift - Race: Crit Club (B)'); eq(zfV(a), ['entl', 'rennen', 3, 'offen'], '13: Folgetag hart'); zfOk(a);
  a = await zfApp(['ruhe', 'ruhe', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1); id = zfImp(a, 1, [[720, 195, 140]], 'Zwift - Race: ZRL (D)'); eq([a.$(`zwfSt('${id}')`), a.$('zwfFaellig()')], ['ja', null], '15: unter der Mindestbelastung'); zfOk(a);
});
test('F95 Beispiel 14: Rennen am Samstag statt Long Ride, Long Ride bleibt offen; Vorschlag über die Wochengrenze ab 50, unter 50 nur am Sonntag', async () => {
  for (const [alter, tag, soll] of [[56, 5, 0], [40, 5, null], [40, 6, 0], [56, 6, 0]]) {
    const a = await zfApp(['ruhe', 'basis', 'ruhe', 'thr', 'ruhe', 'long', 'ruhe'], tag, {birthDate:(2026 - alter) + '-05-01'}); a.$('S.done[3] = true; save()'); const P = zfPlan(a), id = zfImp(a, tag, ZF_RENN(80, 235), 'Zwift - Race: Epic Club (C)'), m = alter + '/' + tag;
    eq(a.$(`[!!S.done[${tag}], !!S.p.extra['${id}'], !!S.p.exe['1-${tag}']]`), [false, true, false], m + ': Zusatzfahrt, nichts abgehakt'); eq(a.$(`S.lb['${id}'].t`), 'race'); eq(zfV(a) && zfV(a)[1] === 'rennen', false || null, m + ': am Renntag kein Rennvorschlag'); eq(zfPlan(a), P);
    a.setNow(at(2026, 11, 16)); a.page(null); eq(a.$('S.wk'), 2); a.$(`S.plan = ${JSON.stringify(['thr', 'ruhe', 'basis', 'ruhe', 'vo2', 'long', 'ruhe'].map(k => ZF_U[k]))}; S.hlthOk = iso(0); save(); render(); aeAfter(); ppNach('start')`);
    eq(a.$('zwfFaellig() && zwfFaellig().j'), soll, m + ': Montag'); eq(a.$('S.plan[0].adapted'), undefined, m + ': nichts automatisch'); ok(zfKnoepfe(a).length <= 1, m + ': höchstens ein Knopf'); zfOk(a);
  }
});
test('F95 Beispiel 4: Frage, „Ja“ und „Nein“, Folgetag ohne Automatik, Verfall', async () => {
  const W = ['ruhe', 'ruhe', 'basis', 'ruhe', 'ruhe', 'sst', 'ruhe'], neu = async (w, tag) => { const a = await zfApp(w || W, tag == null ? 2 : tag), P = zfPlan(a), id = zfImp(a, tag == null ? 2 : tag, ZF_RENN(40, 250), 'Zwift - Watopia'); return {a, P, id}; };
  let {a, P, id} = await neu(); eq(a.$(`[zwfSt('${id}'), S.p.zwf['${id}'].q]`), ['frage', 'verlauf'], JSON.stringify(a.$(`(a => [a.np, a.m20, a.m1, a.c20, a.hb])(S.man[0])`))); eq(zfPlan(a), P); eq(zfV(a), null); eq(zfKnoepfe(a), []);
  ok(/War das ein Rennen\?/.test(a.page(null)), 'Frage auf Heute'); eq([...a.w.document.querySelectorAll('#fx-zwf button')].map(b => [b.textContent, b.offsetHeight >= 44]), [['Ja', true], ['Nein', true]]);
  a.w.document.querySelector('#fx-zwf button').click(); eq(a.$(`zwfSt('${id}')`), 'ja'); eq(zfV(a), ['entl', 'rennen', 5, 'offen'], 'Samstag, 3 Tage später'); eq(zfPlan(a), P); a.$('ppNein()'); eq(a.$(`S.p.zwf['${id}'].pv`), 'nein'); a.$("ppSt().sig = ''; ppRun('tag')"); ok(!(zfV(a) && zfV(a)[3] === 'offen'), 'nach „Nein“ nie erneut'); eq(zfPlan(a), P); zfOk(a);
  /* Folgetag hart: Frage offen, „Nein“ oder abgelehnter Vorschlag: nie automatisch, höchstens ein Knopf, nie gar kein Hinweis */
  const H = ['ruhe', 'ruhe', 'basis', 'thr', 'ruhe', 'long', 'ruhe'];
  for (const lage of ['frage', 'nein', 'ja', 'abgelehnt']) { ({a, P, id} = await neu(H)); if (lage === 'nein') a.$(`zwfNein('${id}')`); else if (lage !== 'frage') a.$(`zwfJa('${id}')`); if (lage === 'abgelehnt') a.$('ppNein()'); eq(zfPlan(a), P, lage);
    a.setNow(zfTag(3) - 12 * 36e5); a.page(null); a.$("S.hlthOk = iso(0); save(); aeAfter(); ppNach('tag')"); eq(zfPlan(a), P, lage + ': am Folgetag nichts geändert'); eq(a.$('S.ae.L.length'), 0, lage + ': keine Automatik');
    const r = a.$('coRule(coPack())'), k = zfKnoepfe(a), t = a.page(null); ok(k.length <= 1, lage + ': ' + k); eq(r.id, lage === 'nein' ? 'R7' : 'R7p', lage); ok(lage === 'nein' ? r.kn === 'easy' : lage === 'ja' ? k.length === 1 : lage === 'frage' ? /War das ein Rennen\?/.test(t) : /Gestern war ein Rennen/.test(t), lage + ': Hinweis da'); zfOk(a); }
  ({a, P, id} = await neu(H)); a.setNow(zfTag(4)); a.page(null); eq(a.$(`zwfSt('${id}')`), 'alt', 'Frage verfällt am Ende des Folgetags'); ok(!/War das ein Rennen/.test(a.page(null))); zfOk(a);
});
test('F95 Long Ride, Fitness-Check, Pendeln und Ruhetag: Rennen ist Zusatzfahrt, nichts abgehakt; Check zählt als harter Tag', async () => {
  for (const art of ['long', 'test', 'com', 'ruhe']) { const a = await zfApp(['ruhe', art, 'ruhe', 'vo2', 'ruhe', 'basis', 'ruhe'], 1), P = zfPlan(a), id = zfImp(a, 1, ZF_RENN(60), RACE); eq(a.$(`[!!S.p.extra['${id}'], !!S.p.exe['1-1'], !!S.done[1], !!S.p.extra['${id}'].prop, S.pending]`), [true, false, false, false, false], art);
    eq(zfV(a), art === 'test' ? null : ['entl', 'rennen', 3, 'offen'], art); eq(zfPlan(a), P, art); const t = a.page(null); if (art === 'test') ok(/Der Fitness-Check steht noch aus\. Hol ihn frühestens nach zwei lockeren Tagen nach\./.test(t), 'Check-Satz'); ok(zfKnoepfe(a).length <= 1, art);
    a.$(`zwfNein('${id}')`); eq(a.$(`!!S.p.exe['1-1'] || !!(S.p.exeP || {})['1-1'] || ${art === 'ruhe'}`), true, art + ': nach „Kein Rennen“ wieder der Einheit zugeordnet'); zfOk(a); }
});
test('F95 Von Hand, zwei Fahrten, ohne Sekundenreihen, geplantes Rennen, Vorwoche, alte Fahrten', async () => {
  let a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1); const ein = zfImp(a, 1, [[900, 140, 115]], 'Zwift - Watopia', 17), id = zfImp(a, 1, ZF_RENN(38), 'Zwift - Hammie Hammer', 18); a.$(`if (S.p.zwf) delete S.p.zwf; Object.keys(mfSec).forEach(k => delete mfSec[k]); Object.values(S.p.exe).concat(Object.values(S.p.extra)).forEach(e => { delete e.ser; }); save()`);
  a.$(`lbOpenRide('${id}')`); ok(/Als Rennen werten/.test(a.w.document.getElementById('fx-zwfr').innerText)); a.w.document.querySelector('#fx-zwfr button').click(); eq(a.$(`[zwfSt('${id}'), S.p.zwf['${id}'].q, S.p.exe['1-1'].rid === '${id}', S.p.exe['1-1'].x.t]`), ['ja', 'user', true, 'race']); eq(a.$(`!!S.p.extra['${ein}']`), true, 'Einfahren bleibt Zusatzfahrt'); eq(zfV(a), ['entl', 'rennen', 3, 'offen']);
  a.$(`lbOpenRide('${id}')`); ok(/Kein Rennen/.test(a.w.document.getElementById('fx-zwfr').innerText)); ok(!/Soll und Ist/.test(a.w.document.body.innerText), 'keine erfundene Solldauer'); a.w.document.querySelector('#fx-zwfr button').click(); eq(a.$(`[zwfSt('${id}'), S.p.exe['1-1'].x.t]`), ['nein', 'base'], 'auch ohne Reihen zurücknehmbar'); zfOk(a);
  /* geplantes Zwift-Rennen am Tag: keine Frage; eindeutiger Name bleibt ohne Folgen */
  a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1); a.$("S.plan[1] = zwrSession({min:40, zf:'krit'}); save()"); const g = zfImp(a, 1, ZF_RENN(40), 'Zwift - Watopia'); eq(a.$(`[zwfSt('${g}'), S.p.exe['1-1'].x.t, !!S.done[1]]`), ['', 'race', true]); eq(zfV(a), null); a.$(`lbOpenRide('${g}')`); eq(a.w.document.getElementById('fx-zwfr'), null); zfOk(a);
  /* Vorwoche: eindeutiger Name markiert, Verlauf nie; älter: nichts */
  a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 6); a.setNow(at(2026, 11, 18)); a.page(null); eq(a.$('S.wk'), 2); const v1 = zfImp(a, 1, ZF_RENN(38), RACE), v2 = zfImp(a, 4, ZF_RENN(38), 'Zwift - Watopia'); eq(a.$(`[zwfSt('${v1}'), S.p.exe['1-1'].x.t, zwfSt('${v2}')]`), ['ja', 'race', '']); eq(zfV(a), null);
  a.$(`zwfNein('${v1}')`); eq(a.$("S.p.exe['1-1'].x.t"), 'base', 'auch in der Vorwoche zurücknehmbar'); a.$(`zwfJa('${v1}')`); eq(a.$("S.p.exe['1-1'].x.t"), 'race'); a.setNow(at(2026, 11, 25)); a.page(null); eq(a.$('S.wk'), 3); const alt = zfImp(a, 2, ZF_RENN(38), RACE); eq(a.$(`zwfSt('${alt}')`), '', 'älter als die Vorwoche: nichts'); zfOk(a);
});
test('F95 Lagen: krank, Entlastungswoche, FTP nie senken, Sicherung, KI-Pakete ohne Fahrtname und Gewicht', async () => {
  let a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1), id = zfImp(a, 1, ZF_RENN(38, 235), RACE); eq(zfV(a), ['entl', 'rennen', 3, 'offen']);
  eq(a.$(`maxEvid(S.man[0], 'm20')`), '', 'Rennen unter der FTP belegt nichts'); eq(a.$("(r => maxEvid({...r, m20:280}, 'm20'))(S.man[0])"), 'Rennen');
  const st0 = a.store(), pk = a.$(`JSON.stringify([coPack(), dfxAkt() && typeof dfxPaket === 'function' ? (() => { try { return dfxPaket(dfxAkt()); } catch (e) { return null; } })() : null, coFwBlock({d:iso(0), e:S.p.exe['1-1'], a:S.man[0]})])`); ok(!/Volcano|Stage 1|Watopia/.test(pk), 'kein Fahrtname'); ok(!/"(?:weight|gewicht|kg|wkg)"/i.test(pk), 'kein Gewicht'); eq(a.$('dfxAkt().fest'), true, 'Rennen geht nie an die KI');
  a.$("S.plan[1].feel = 'sick'; (S.p.sickL = S.p.sickL || []); save(); ppNach('tag')"); if (a.$('ppAusnJetzt()') === 'krank') ok(!(zfV(a) && zfV(a)[3] === 'offen'), 'krank: Vorschlag verfällt'); eq(zfKnoepfe(a).filter(k => /^ppJa/.test(k)), []); zfOk(a);
  a = await zfApp(['ruhe', 'basis', 'ruhe', 'basis', 'ruhe', 'basis', 'ruhe'], 1); a.$('S.p.recW = [1]; save()'); zfImp(a, 1, ZF_RENN(38), RACE); eq(zfV(a), null); ok(/Fahr den Rest der Woche locker\./.test(a.page(null)) || !a.$('recWk(S.p, 1)'), 'Entlastungswoche'); zfOk(a);
  const b = await boot({now:zfTag(1), store:st0}); eq(b.$(`zwfSt('${id}')`), 'ja', 'nach dem Neustart'); eq(b.$(`secC(JSON.parse(JSON.stringify(S.p.zwf)))['${id}'].st`), 'ja', 'übersteht die Prüfung beim Einlesen'); zfOk(b);
  for (const k of ['zwf', 'ohne']) { a = await boot({now:zfTag(1)}); makePlan(a, {ftp:250}); a.$(k === 'zwf' ? 'S.p.zwf = [1, null, "x"]; save(); render()' : 'delete S.p.zwf; save(); render()'); eq(a.$("[zwfSt('m1'), zwfFragen().length]"), ['', 0], 'Altdaten und beschädigte Daten'); zfOk(a); }
});
test('F95 Anzeige: 375 pt, hell und dunkel, Deutsch und Englisch, Tippflächen, Hinweis führt zum Knopf', async () => {
  const a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1), id = zfImp(a, 1, ZF_RENN(40, 250), 'Zwift - Watopia'), D = a.w.document; a.f.style.width = '375px'; a.f.parentNode.style.width = '375px'; a.$("S.theme = 'light'; save()"); ok(await a.wenn(() => a.w.innerWidth === 375));
  try {
  const mass = async (sel, wo) => { await a.wenn(() => { const q = D.querySelector(sel); return q && q.innerText; }); const e = D.querySelector(sel); ok(e, wo + ': da'); ok(D.documentElement.scrollWidth <= 375, wo + ': ' + D.documentElement.scrollWidth); [...e.querySelectorAll('button')].forEach(b => { const r = b.getBoundingClientRect(); ok(r.height >= 44 && r.width >= 44, `${wo}: ${b.textContent} ${r.width}×${r.height}`); }); ok(!/\p{Extended_Pictographic}/u.test(e.innerText), wo + ': kein Emoji'); ok(!/\b(IF|TSS|c20|VI)\b/.test(e.innerText), wo + ': keine Abkürzung'); return e.innerText.replace(/\s+/g, ' ').trim(); };
  a.$("exeShow = '1-1'; render()"); ok(await a.wenn(() => /War das ein Rennen\?/.test(D.querySelector('.exov, [role=dialog]')?.innerText || '')), 'Frage auch im Fenster der Bewertung'); a.$('exeShow = null; render()');
  eq(a.$("(DYK.find(t => t[0] === 'zwfr') || [])[4]()"), true); a.w.dykGo('zwfDyk()'); ok(await a.wenn(() => D.activeElement && D.activeElement.closest('#fx-zwf')), 'Hinweis: Fokus auf der Frage');
  a.page(null); eq(await mass('#fx-zwf', 'Frage'), 'Zwift - Watopia Dienstag, 40 Min. War das ein Rennen? Ja Nein'); a.$("setLang('en')"); a.page(null); eq(await mass('#fx-zwf', 'Frage en'), 'Zwift - Watopia Tuesday, 40 min Was that a race? Yes No');
  a.$(`zwfJa('${id}')`); a.page(null); const en = await mass('#fx-ppk', 'Vorschlag en'); ok(/You raced today\./.test(en) && !/Rennen|locker/.test(en), en); a.$(`lbOpenRide('${id}')`); eq(await mass('#fx-zwfr', 'Rennen en'), 'Race Not a race'); ok(!/gefahren|Rennen|Erholung/.test(D.body.innerText), 'kein deutscher Rest in der Fahrtansicht');
  a.$('ppJa()'); a.page('week'); const wt = a.tag(3); ok(!/weil du|Locker in/.test(wt), wt); a.$("setLang('de')"); a.$("S.theme = 'dark'; save(); render()"); a.$(`zwfNein('${id}'); lbOpenRide('${id}')`); eq(await mass('#fx-zwfr', 'von Hand'), 'Als Rennen werten'); a.w.dykGo('zwfDyk()'); ok(await a.wenn(() => D.activeElement && D.activeElement.closest('#fx-zwfr')), 'Hinweis: Fokus auf dem Knopf');
  /* alle Sätze übersetzt */
  a.$("setLang('en')"); const S0 = a.$("[zwfExtraTxt(null), zwfExtraTxt({t:'long', m:150}, true), 'Bis zum Event nur noch locker.', 'Das Rennen zählt als Auffrischung.', 'Das Rennen zählt als Auffrischung. Lass die harte Einheit am Dienstag aus.', 'Verschieb den Fitness-Check am Mittwoch. So kurz nach einem Rennen fällt er zu niedrig aus.', ZWF_CHK[1], ZWF_CHK[2], 'Lass ihn aus.', 'Fahr bis zum Wochenende nur locker.', 'Fahr den Rest der Woche locker.', 'Fahr den Long Ride heute ohne hartes Finale.', 'Fahr den Long Ride morgen ohne hartes Finale.', 'Du bist gestern ein Rennen gefahren.', 'Du bist am Samstag ein Rennen gefahren.', 'Nach dem Rennen'].map(t => [t, trText(t)])"); S0.forEach(([d, e]) => ok(e && e !== d && !/Rennen|locker|ohne/.test(e), d + ' → ' + e)); a.$("setLang('de')"); zfOk(a);
  } finally { a.f.style.width = ''; if (a.f.parentNode) a.f.parentNode.style.width = ''; }
});
test('F95 Plan-Abgleich und geplantes Rennen: offener Vorschlag wird ersetzt, angenommener bleibt (dann Text), „zweites Rennen“ zählt das gefahrene', async () => {
  const W = ['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'sst', 'ruhe'];
  let a = await zfApp(W, 1); a.$("ppSt(true); S.p.pp.v = {art:'entl', j:5, typ:'sst', d:iso(0), st:'offen', bis:dstr(5), pw:1, sb:aeSig(S.plan[5])}; save()"); zfImp(a, 1, ZF_RENN(), RACE); eq(zfV(a), ['entl', 'rennen', 3, 'offen'], 'offener vom selben Tag ersetzt'); eq(zfKnoepfe(a).length, 1); zfOk(a);
  a = await zfApp(W, 1); a.$("ppSt(true); S.p.pp.v = {art:'entl', j:5, typ:'sst', lk:1, d:iso(0), st:'offen', bis:dstr(5), pw:1, sb:aeSig(S.plan[5])}; ppJa()"); eq(zfV(a), ['entl', '', 5, 'ja']); const P = zfPlan(a); zfImp(a, 1, ZF_RENN(), RACE); eq(zfV(a), ['entl', '', 5, 'ja'], 'angenommener bleibt'); eq(zfPlan(a), P); ok(/Fahr die nächste harte Einheit nur, wenn du dich frisch fühlst, sonst locker\./.test(a.page(null)), 'dann nur Text'); zfOk(a);
  /* kein zweiter Vorschlag nach einer Antwort; nach einer späteren anderen Fahrt gilt wieder die normale Regel */
  a = await zfApp(W, 1); const id = zfImp(a, 1, ZF_RENN(), RACE); a.$('ppNein()'); eq(a.$("zwfEntlAus({typ:'sst'})"), true); a.$("S.man.push({id:'mx', n:'Draußen', day:'2026-11-11', ts:'2026-11-11T08:00:00.000Z', sec:3600, tss:50, km:30})"); eq(a.$("zwfEntlAus({typ:'sst'})"), false); zfOk(a);
  /* geplantes Zwift-Rennen am Donnerstag, am Mittwoch gefahren: Plan bleibt, Rat sofort */
  a = await zfApp(['ruhe', 'basis', 'ruhe', 'ruhe', 'ruhe', 'long', 'ruhe'], 2); a.$("S.p.subs = [{id:'z1', name:'Zwift-Rennen', date:'2026-11-12', prio:'C', kind:'zw', zf:'krit', min:40, dist:0, hm:0}]; S.plan[3] = {...zwrSession({min:40, zf:'krit'}), sub:'z1'}; S.plan[3].zw = {min:40, zf:'krit'}; save()"); const Q = zfPlan(a); eq(a.$('zwrHeute()'), '', 'vor dem Rennen kein Rat am Vortag'); zfImp(a, 2, ZF_RENN(), RACE);
  eq(zfPlan(a), Q); eq(zfV(a), null, 'geplantes Rennen ist kein Ziel'); const t = a.page(null); ok(/Zweites Rennen diese Woche\. Eines reicht\./.test(t) && /Rennen auslassen/.test(t), t.slice(0, 700)); zfOk(a);
});
test('F95 Besondere Wochen: Sätze statt Vorschlag; gelöschte Fahrt hinterlässt keine Frage', async () => {
  const a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1), id = zfImp(a, 1, ZF_RENN(), RACE);
  for (const [k, s] of [['taper', 'Das Rennen zählt als Auffrischung. Lass die harte Einheit am Donnerstag aus.'], ['regen', 'Fahr bis zum Wochenende nur locker.'], ['einstieg', 'Fahr bis zum Wochenende nur locker.'], ['krank', ''], ['urlaub', ''], ['pause', '']]) { a.$(`ppAusnJetzt = () => '${k}'; ppSt().sig = ''; S.p.pp.v.st = 'offen'`); eq(a.$('zwfSatz()'), s, k); eq(a.$('zwfFaellig()'), null, k); eq(a.$('ppKarte()'), '', k + ': keine Karte'); a.$("ppRun('tag')"); eq(a.$('S.p.pp.v.st'), 'alt', k + ': Vorschlag verfällt'); }
  a.$(`ppAusnJetzt = () => ''; S.p.eventDate = iso(4)`); eq(a.$('zwfSatz()'), 'Bis zum Event nur noch locker.'); a.$("S.p.eventDate = '2027-06-20'; S.plan[2] = {...S.plan[5], fin:{reps:2, work:8, rest:4, lo:88, hi:94}}"); eq(a.$('zwfSatz()'), 'Fahr den Long Ride morgen ohne hartes Finale.');
  a.$(`S.p.zwf['${id}'].st = 'frage'`); eq(a.$('zwfFragen().length'), 1); a.$('S.man = []'); eq(a.$('zwfFragen().length'), 0); a.noErrors();
});
test('F95 Echte Importwege: Hochladen, Hochladen an der Einheit, Garmin; Einstiegsimport fragt nie; doppelter Import ändert nichts', async () => {
  const W = ['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'];
  const fahrt = (a, name, i) => { a.w.__r = mfRideR(at(2026, 11, 9 + i, 18) / 1000, ZF_RENN(40, 250), name); a.w.__r.pts.forEach(p => { delete p.lat; delete p.lon; }); a.w.__n = name; a.$('unpack = async () => ({name:__n, data:new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0x2E, 0x46, 0x49, 0x54])}); parseFIT = () => __r; window.__inp = {files:[{name:"x.fit", arrayBuffer:async () => new ArrayBuffer(12)}], value:""}'); };
  for (const [weg, name, st, i] of [['uploadRides(__inp)', RACE, 'ja', 1], ['uploadRides(__inp)', 'Zwift - Watopia', 'frage', 1], ['exeUpload(__inp, 1)', RACE, 'ja', 1], ['exeUpload(__inp, 1)', 'Zwift - Watopia', 'frage', 1], ['exeUpload(__inp, 5)', RACE, 'ja', 5]]) {
    const a = await zfApp(W, i), P = zfPlan(a); fahrt(a, name, i); await a.$(weg); const id = a.$('S.man[0].id'), m = weg + ' ' + name; eq(a.$(`zwfSt('${id}')`), st, m); eq(zfPlan(a), P, m + ': Plan unverändert'); eq(a.$('S.ae.L.length'), 0);
    if (i === 5) eq(a.$(`[!!S.p.extra['${id}'], !!S.p.exe['1-5'], !!S.done[5]]`), [true, false, false], m + ': Long Ride bleibt offen'); else { eq(a.$("S.p.exe['1-1'].x.t"), st === 'ja' ? 'race' : 'base', m); eq(zfV(a), st === 'ja' ? ['entl', 'rennen', 3, 'offen'] : null, m); }
    if (/^upload/.test(weg)) { const z = a.$('JSON.stringify(S.p.zwf)'); a.$('window.__inp = {files:__inp.files, value:""}'); await a.$(weg); eq(a.$('JSON.stringify(S.p.zwf)'), z, 'doppelter Import'); eq(a.$('S.man.length'), 1); } zfOk(a); }
  for (const ziel of ['man', 'hist']) { const a = await zfApp(W, 1), P = zfPlan(a); fahrt(a, RACE, 1); a.w.localStorage.setItem('relentless.garmin.key', 'TEST'); a.$("S.gm = {mode:'web', ok:true, ids:[]}; S.gmBed = {at:1, v:1}; gmList = async () => [{id:'9', n:__n, ts:iso(0) + 'T17:00:00.000Z', ty:'virtual_ride'}]; gmRide = async g => ({r:{...__r, ty:g.ty}, name:g.n}); save()"); await a.w.gmSync(ziel);
    eq(a.$('Object.values(S.p.zwf || {}).map(z => z.st)'), ziel === 'man' ? ['ja'] : [], ziel); eq(a.$(`(S.${ziel} || []).length`), 1, ziel + ': übernommen'); eq(zfPlan(a), P); if (ziel === 'man') eq(zfV(a), ['entl', 'rennen', 3, 'offen']); a.noErrors(); }
});
test('F95 Draußen ohne Positionsdaten: nie markieren, nie fragen; Rolle und virtuell wie bisher', async () => {
  const W = ['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], S1 = 'Stadtrennen Race', S2 = 'Runde am Abend', Z = 'Zwift - Race: Crit Club (B)';
  /* über den ausgedünnten Garmin-Weg (gmRide echt, gmCall ersetzt) */
  for (const [ty, name, st] of [['road_biking', S1, ''], ['road_biking', S2, ''], ['road_biking', Z, ''], ['cycling', S1, ''], ['', S1, ''], ['', S2, ''], ['', Z, 'ja'], ['', 'Zwift - Watopia', 'frage'], ['virtual_ride', Z, 'ja'], ['virtual_ride', 'Zwift - Watopia', 'frage'], ['indoor_cycling', S1, 'ja']]) {
    const a = await zfApp(W, 1), P = zfPlan(a), m = (ty || 'ohne Typ') + ' ' + name; a.w.__r = mfRideR(at(2026, 11, 10, 18) / 1000, ZF_RENN(40, 250), name); a.w.__g = {id:'9', n:name, ty}; a.w.localStorage.setItem('relentless.garmin.key', 'TEST');
    a.$("S.gm = {mode:'web', ok:true, ids:[]}; S.gmBed = {at:1, v:1}; gmList = async () => [{...__g, ts:iso(0) + 'T17:00:00.000Z'}]; gmCall = async () => ({records:{samples:__r.pts.map(q => ({timestamp:new Date(q.t * 1000).toISOString(), power:q.p, heartRate:q.h, distance:q.d, cadence:q.c, altitude:q.a}))}, session:{sport:'cycling'}}); save()"); await a.w.gmSync('man');
    eq(a.$('S.man.map(x => [x.in, "zwfAus" in JSON.parse(JSON.stringify(x))])'), [[1, false]], m + ': a.in unverändert, nichts Neues gespeichert'); const id = a.$('S.man[0].id'); eq(a.$(`zwfSt('${id}')`), st, m); eq(zfPlan(a), P, m);
    if (!st) { eq(a.$('S.p.zwf || null'), null, m); ok(!/War das ein Rennen/.test(a.page(null)), m); } a.noErrors();
  }
  /* FIT-Untertyp beim Hochladen: 7 Straße, 58 virtuell, 0 ohne Aussage; auch an der Einheit */
  for (const weg of ['uploadRides(__inp)', 'exeUpload(__inp, 1)']) for (const [sub, st] of [[7, ''], [58, 'ja'], [0, 'ja']]) {
    const a = await zfApp(W, 1); a.w.__r = mfRideR(at(2026, 11, 10, 18) / 1000, ZF_RENN(40, 250), S1); a.w.__r.pts.forEach(p => { delete p.lat; delete p.lon; }); a.w.__r.ses = [{sport:2, sub}]; a.w.__n = S1;
    a.$('unpack = async () => ({name:__n, data:new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0x2E, 0x46, 0x49, 0x54])}); parseFIT = () => __r; window.__inp = {files:[{name:"x.fit", arrayBuffer:async () => new ArrayBuffer(12)}], value:""}'); await a.$(weg);
    eq(a.$("[S.man[0].in, zwfSt(S.man[0].id)]"), [1, st], weg + ' ' + sub); a.noErrors();
  }
});
test('F95 Harte Einheit mit offener Frage: keine Kürzung; nach „Nein“ nur ein Vorschlag, nie automatisch; ohne Eintrag wie bisher automatisch', async () => {
  const W = ['ruhe', 'vo2', 'thr', 'ruhe', 'ruhe', 'long', 'ruhe'], schwach = [[300, 150, 120], [60, 340, 165], ...Array(14).fill(0).flatMap(() => [[30, 320, 172], [60, 262, 170], [60, 195, 168]]), [120, 130, 140]];
  let a = await zfApp(W, 1); const P = zfPlan(a), id = zfImp(a, 1, schwach, 'Zwift - Watopia'); eq(a.$(`zwfSt('${id}')`), 'frage'); eq(zfPlan(a), P); eq(a.$("(e => [e.adj, (e.acts || []).filter(x => /mfSoften|addRecW|setFtp/.test(x[1])).length])(S.p.exe['1-1'])"), ['', 0], 'keine Kürzung, kein Knopf'); const v0 = a.$("S.p.exe['1-1'].verdict");
  a.$(`zwfNein('${id}')`); eq(zfPlan(a), P, 'nach „Nein“ nichts automatisch'); eq(a.$('S.ae.L.length'), 0); eq(a.$("S.p.exe['1-1'].verdict"), v0, 'gleiches Urteil'); if (v0 === 'under') ok(/^Vorschlag:/.test(a.$("S.p.exe['1-1'].adj")), a.$("S.p.exe['1-1'].adj")); zfOk(a);
  a = await zfApp(W, 1); zfImp(a, 1, [[900, 140, 120], ...[0, 1, 2, 3].flatMap(() => [[240, 252, 165], [240, 130, 135]]), [500, 130, 125]], 'Zwift - Hammie Hammer'); eq(a.$("S.p.zwf || null"), null, 'kein Eintrag'); eq([a.$("S.p.exe['1-1'].verdict"), a.$('S.ae.L.length')], ['under', 1], 'andere Fahrten: Automatik wie bisher'); zfOk(a);
  /* dieselbe schwache Fahrt mit offener Frage (Eintrag von Hand gesetzt) */
  a = await zfApp(W, 1); a.$("zwfErkenne = x => { zwfSp()[x.id] = {d:x.day, st:'frage', q:'verlauf', min:60}; return 'frage'; }"); const Q = zfPlan(a), iq = zfImp(a, 1, [[900, 140, 120], ...[0, 1, 2, 3].flatMap(() => [[240, 252, 165], [240, 130, 135]]), [500, 130, 125]], 'Zwift - Hammie Hammer'); eq([zfPlan(a), a.$("S.p.exe['1-1'].verdict"), a.$("S.p.exe['1-1'].adj"), a.$('S.ae.L.length')], [Q, 'under', '', 0], 'Frage offen: keine Kürzung');
  a.$(`zwfNein('${iq}')`); eq([zfPlan(a), a.$('S.ae.L.length')], [Q, 0], '„Nein“: weiter keine Automatik'); ok(/^Vorschlag:/.test(a.$("S.p.exe['1-1'].adj")), 'aber der Vorschlag mit Knopf: ' + a.$("S.p.exe['1-1'].adj")); eq(a.$("S.p.exe['1-1'].acts.filter(x => /^mfSoften/.test(x[1])).length"), 1); zfOk(a);
});
test('F95 Frühere Kürzung: Markieren ändert den Plan nicht, kein Rennvorschlag, „Rückgängig“ auf Heute geht weiter', async () => {
  const W = ['ruhe', 'vo2', 'thr', 'ruhe', 'sst', 'long', 'ruhe'], schwach = [[900, 140, 120], ...[0, 1, 2, 3].flatMap(() => [[240, 252, 165], [240, 130, 135]]), [500, 130, 125]], voll = a => a.$('JSON.stringify(S.plan)');
  for (const weg of ['hand', 'name']) {
    const a = await zfApp(W, 1), vor = voll(a), id = zfImp(a, 1, schwach, 'Zwift - Hammie Hammer', 17), P = voll(a), k = a.$('S.ae.L[0].k'); ok(P !== vor, weg + ': Automatik hat gekürzt'); eq(a.$('S.plan[2].adapted'), true);
    const r = weg === 'hand' ? id : zfImp(a, 1, ZF_RENN(), RACE, 19); if (weg === 'hand') a.$(`zwfJa('${id}')`); eq(a.$(`zwfSt('${r}')`), 'ja', weg);
    eq(voll(a), P, weg + ': S.plan vor und nach dem Markieren gleich'); eq(a.$('S.ae.L.map(aeLive)'), [true], weg); eq([a.$('zwfFaellig()'), zfV(a)], [null, null], weg + ': gekürzte Einheit gilt als entschärft, nicht zur übernächsten');
    a.page(null); eq(a.w.document.querySelectorAll('#fx-ae button[onclick^="aeUndo("]').length, 1, weg + ': Rückgängig auf Heute'); ok(zfKnoepfe(a).length <= 1, weg); eq(a.$("Object.keys(mfSt().stale)"), [], weg + ': kein zweiter Weg');
    if (weg === 'hand') { a.$(`zwfNein('${id}')`); eq(voll(a), P, '„Kein Rennen“: Plan gleich'); eq(a.$("(S.p.exe['1-1'].acts || []).filter(x => /^mfSoften/.test(x[1])).length"), 0, 'keine zweite Kürzung angeboten'); ok(/^Deshalb hat die App „Schwelle 3×12“/.test(a.$("S.p.exe['1-1'].adj")), a.$("S.p.exe['1-1'].adj")); a.$(`zwfJa('${id}')`); eq(voll(a), P); a.page(null); }
    a.w.document.querySelector('#fx-ae button[onclick^="aeUndo("]').click(); eq(voll(a), vor, weg + ': Rückgängig stellt die Einheit wieder her'); eq(a.$(`S.ae.L.find(e => e.k === '${k}').st`), 'undo');
    a.$(`zwfNein('${r}')`); eq(voll(a), vor, weg + ': nach „Rückgängig“ und „Kein Rennen“ bleibt der Plan'); eq(a.$("(S.p.exe['1-1'].acts || []).filter(x => /^mfSoften/.test(x[1])).length"), 0, weg + ': zurückgenommene Kürzung kommt nicht wieder'); zfOk(a);
  }
});
test('F95 Zwei Renntage: je Renntag ein Vorschlag, entschärfte Einheit wird nicht übersprungen; Einfahren, Rennen und Ausfahren sind ein Tag', async () => {
  const a = await zfApp(['ruhe', 'basis', 'ruhe', 'ruhe', 'vo2', 'ruhe', 'sst'], 1); zfImp(a, 1, [[900, 140, 115]], 'Zwift - Watopia', 17); zfImp(a, 1, ZF_RENN(), RACE, 18); zfImp(a, 1, [[700, 130, 118]], 'Zwift - Watopia', 19); eq(a.$("S.p.exe['1-1'].x.t"), 'race'); eq(a.$('zwfTage(1, S.plan).length'), 1); eq(zfV(a), ['entl', 'rennen', 4, 'offen']); a.$('ppJa()');
  a.setNow(zfTag(2)); a.page(null); const P = zfPlan(a); zfImp(a, 2, ZF_RENN(), RACE); eq(a.$('zwfTage(1, S.plan).length'), 2); eq(a.$('zwfFaellig()'), null, 'nächste harte Einheit ist schon locker'); eq(zfPlan(a), P); ok(zfKnoepfe(a).length <= 1); zfOk(a);
});
test('F95 Zusammengeführte Fahrten: als Rennen werten, zurücknehmen, wieder trennen', async () => {
  const a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1), e1 = zfImp(a, 1, [[900, 140, 115]], 'Zwift - Watopia', 17), r = zfImp(a, 1, ZF_RENN(), 'Zwift - Hammie Hammer', 18); a.$(`zwfNein('${r}'); mfJoin('${e1}', '${r}')`); const g = a.$(`mfGid('${r}')`); ok(g); eq(a.$(`S.p.exe['1-1'].rid`), g);
  a.$(`zwfJa('${g}')`); eq(a.$(`[zwfSt('${g}'), zwfSt('${r}'), zwfSt('${e1}'), S.p.exe['1-1'].rid, S.p.exe['1-1'].x.t, (S.p.exe['1-1'].grp || []).length]`), ['ja', 'ja', '', g, 'race', 2]); eq(zfV(a), ['entl', 'rennen', 3, 'offen']); a.$(`lbOpenRide('${g}')`); ok(/Kein Rennen/.test(a.w.document.getElementById('fx-zwfr').innerText));
  a.$(`mfSplit('${g}')`); eq(a.$(`[S.p.exe['1-1'].rid, S.p.exe['1-1'].x.t, !!S.p.extra['${e1}']]`), [r, 'race', true], 'getrennt: das Rennen bleibt die Einheit'); a.$(`zwfNein('${r}')`); eq(a.$("S.p.exe['1-1'].x.t"), 'base'); eq(zfV(a) && zfV(a)[3] === 'offen', false); zfOk(a);
});
