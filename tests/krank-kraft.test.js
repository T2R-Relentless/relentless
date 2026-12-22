/* F48: Kraft und Mobilität nach einer Krankmeldung (claude/f48-fachregeln.md R1–R15, E1, E2), coIll mit „richtig platt“,
   Kontrast der Coach-Karte in hell und dunkel */
R.file = 'krank-kraft';
const KK_D = {goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false,
  commute:[false, false, false, false, false, false, false], strN:2, mobN:3, strDays:[true, false, false, true, false, false, false]};
/* Woche 2 beginnt am Montag, 16.11.2026; Kraft-Wunschtage Montag und Donnerstag */
async function kkApp(day, d){
  const a = await boot({now:at(2026, 11, 9)}); makePlan(a, {...KK_D, ...(d || {})});
  a.$("S.coach = {on:true, name:'Alex', ton:'kumpel'}; save()"); a.setNow(at(2026, 11, day || 16)); a.page(null); return a;
}
const kkM = (a, w) => a.$(`JSON.stringify((({sm, mb}) => ({s:Object.keys(sm).map(Number), r:Object.keys(sm).filter(k => sm[k].red).map(Number), m:Object.fromEntries(Object.entries(mb).map(([k, v]) => [k, (v.sanft ? 'sanft' : v.n) + (v.opt ? '?' : '')]))}))(sickMaps(S.p, ${w || 'S.wk'}, ${w ? `${w} === S.wk ? S.plan : genWeek(S.p, ${w})` : 'S.plan'})))`);
const kkP = (a, ds) => a.$(`JSON.stringify(sickStrPause('${ds}'))`);
const kkHero = a => a.$("(() => { const h = document.querySelector('#app .hero'); return h ? [...h.querySelectorAll('.eyebrow,.hd,p.text-sm')].map(e => e.textContent.trim()).join(' | ') : ''; })()");

test('R2, R3: krank – Tag 0 bis +2 keine Kraft, Tag 0 keine Mobilität, Tag +1/+2 nur sanfte Mobilität, ab Tag +3 wieder Kraft', async () => {
  const a = await kkApp(16); eq(JSON.parse(kkM(a)).s, [0, 3], 'Ausgang: Kraft Mo und Do');
  a.$("feelDay(0, 'sick')");
  eq(JSON.parse(kkP(a, '2026-11-16')), {lv:'sick', k:0, mob:'off', bis:'2026-11-19'});
  eq(JSON.parse(kkP(a, '2026-11-17')).mob, 'gentle'); eq(JSON.parse(kkP(a, '2026-11-18')).k, 2); eq(kkP(a, '2026-11-19'), 'null', 'Tag +3 frei');
  const M = JSON.parse(kkM(a)); eq(M.s, [3], 'nur noch Donnerstag'); ok(!M.m[0], 'Tag 0 ohne Mobilität');
  Object.entries(M.m).filter(([k]) => k === '1' || k === '2').forEach(([k, v]) => eq(v, 'sanft?', 'Tag +' + k + ' sanft und freiwillig'));
  const g = a.$('JSON.stringify(sickGentle())'), G = JSON.parse(g); ok(G.m <= 15, 'höchstens 15 Min.: ' + G.m); ok(!G.ex.some(e => ['birddog', 'deadbug', 'sidep', 'plank', 'bridge', 'clam'].includes(e[0])), 'keine Stabilitäts- und Halteübungen');
  a.page(null); eq(kkHero(a), 'Heute | Ruhetag · krank gemeldet | Heute kein Training, auch keine Kraft- oder Mobilitätsübungen. Viel trinken, schlafen, gesund werden. Wieder einsteigen, wenn du 24 Stunden fieberfrei bist, und dann zwei Tage locker fahren.', 'W1: Tag 0 mit dem bisherigen Text des Tages');
  a.noErrors();
});

test('W1: Meldetag krank und Schmerzen – neuer Titel, darunter der bisherige Text des Tages, auch ohne Coach', async () => {
  for (const on of [true, false]) {
    const a = await kkApp(16); if (!on) a.$('S.coach.on = false; save()'); a.$("feelDay(0, 'sick')"); a.page(null);
    eq(kkHero(a), 'Heute | Ruhetag · krank gemeldet | ' + a.$('S.plan[0].st'), 'krank, Coach ' + on); ok(/24 Stunden fieberfrei bist, und dann zwei Tage locker fahren/.test(kkHero(a)), kkHero(a));
    const b = await kkApp(16); if (!on) b.$('S.coach.on = false; save()'); b.$("feelDay(0, 'inj')"); b.page(null);
    ok(/^Heute \| Radfrei · Schmerzen \| Heute kein Training und keine Übungen, die die schmerzende Stelle belasten\..*ärztlich oder physiotherapeutisch abklären\.$/.test(kkHero(b)), 'Schmerzen, Coach ' + on + ': ' + kkHero(b));
    b.setNow(at(2026, 11, 17)); b.page(null); ok(/Kraft und Mobilität pausieren, bis der Alltag schmerzfrei geht/.test(kkHero(b)), 'Tag +1 wieder mit Pausenzeile: ' + kkHero(b));
    a.noErrors(); b.noErrors();
  }
});

test('W2: nach einem Ruhetag wegen Warnzeichen ab Tag +1 „Radfrei · Ruhe“ mit ärztlicher Abklärung (DE und EN)', async () => {
  const a = await kkApp(16); a.$("S.coach.team = 'Rot-Weiss-2027'; S.plan[1] = {...REST}; save()"); a.$('coWuWarnRuhe()'); eq(a.$('S.plan[0].n'), 'Ruhetag (Warnzeichen)');
  a.page(null); ok(/^Heute \| Ruhetag \(Warnzeichen\) \| Heute kein Training und keine Übungen\. Bei Brustschmerz/.test(kkHero(a)), 'Tag 0 behält den eigenen Text: ' + kkHero(a));
  a.setNow(at(2026, 11, 17)); a.page(null); eq(JSON.parse(kkP(a, '2026-11-17')).warn, true);
  eq(kkHero(a), 'Heute | Radfrei · Ruhe | Kraft und Mobilität pausieren. Bei Brustschmerz, Atemnot oder Herzstolpern erst nach ärztlicher Abklärung wieder trainieren.');
  a.setNow(at(2026, 11, 18)); a.page(null); ok(/Bei Brustschmerz, Atemnot oder Herzstolpern erst nach ärztlicher Abklärung wieder trainieren\./.test(kkHero(a)) && !/schmerzfrei geht/.test(kkHero(a)), 'Tag +2 mit Fahrt: ' + kkHero(a));
  a.setNow(at(2026, 11, 17)); await a.en(); a.page(null); eq(kkHero(a), 'Today | Rest day · rest | Strength and mobility are paused. With chest pain, shortness of breath or palpitations, only resume training after seeing a doctor.');
  /* Gegenprobe: gewöhnliche Schmerzmeldung ohne Warnzeichen */
  const b = await kkApp(16); b.$("feelDay(0, 'inj')"); b.setNow(at(2026, 11, 17)); b.page(null); ok(!JSON.parse(kkP(b, '2026-11-17')).warn, 'ohne Warnzeichen kein warn');
  a.noErrors(); b.noErrors();
});

test('W2: Coach-Karte in der Pause nach „Ruhetag (Warnzeichen)“ mit ärztlicher Abklärung statt Schmerztext (DE und EN)', async () => {
  const a = await kkApp(16); a.$("S.plan[1] = {...REST}; save()"); a.$('coWuWarnRuhe()');
  const rep = () => JSON.parse(a.$("(() => { const pk = coPack(), r = coRule(pk); return JSON.stringify({id:r.id, ...coReport(pk, r)}); })()"));
  for (const d of [17, 18]) { a.setNow(at(2026, 11, d)); a.page(null); const r = rep(); eq(r.id, 'R0v');
    ok(/Bei Brustschmerz, Atemnot oder Herzstolpern erst nach ärztlicher Abklärung wieder trainieren\./.test(r.einheit) && !/Tut es noch weh|physiotherapeutisch/.test(r.einheit), 'Tag ' + d + ': ' + r.einheit); }
  a.setNow(at(2026, 11, 17)); await a.en(); a.page(null); const r = rep();
  ok(/With chest pain, shortness of breath or palpitations, only resume training after seeing a doctor\./.test(r.einheit) && !/If it still hurts/.test(r.einheit), r.einheit);
  /* Gegenprobe: gewöhnliche Schmerzmeldung behält den Schmerztext */
  const b = await kkApp(16); b.$("S.plan[1] = {...REST}; save()"); b.$("feelDay(0, 'inj')"); b.setNow(at(2026, 11, 17)); b.page(null);
  const q = JSON.parse(b.$("(() => { const pk = coPack(); return JSON.stringify(coReport(pk, coRule(pk))); })()"));
  ok(/Tut es noch weh/.test(q.einheit) && !/Brustschmerz/.test(q.einheit), q.einheit);
  a.noErrors(); b.noErrors();
});

test('Spruch „Nichts tun ist heute die Einheit.“ nur am Ruhetag ohne Kraft, Stabilität oder Mobilität', async () => {
  const a = await kkApp(16); a.$('coDataDays = () => 160');
  const lauf = k => JSON.parse(a.$(`(() => { const out = [], wd = ['A', 'B', 'C', 'D', 'E', 'F', 'G']; S.coach.hist = [];
    for (let i = 0; i < 7; i++) { const pk = coPack(); pk.kraft = '${k}'; pk.wetter = null; pk.einheit = null; pk._i.lucke = false;
      const r = coRule(pk), rep = coReport(pk, r); out.push(r.id + ' ' + rep.spruch); S.coach.hist.push(wd[i] + ' | OK | Spruch: ' + rep.spruch); }
    S.coach.hist = []; return JSON.stringify(out); })()`));
  for (const k of ['str', 'stab', 'mob']) { const L = lauf(k); ok(L.every(x => /^RT /.test(x)), JSON.stringify(L)); ok(!L.some(x => /Nichts tun/.test(x)), k + ': ' + JSON.stringify(L)); }
  const L0 = lauf(''); ok(L0.some(x => /Nichts tun ist heute die Einheit/.test(x)), 'echter Ruhetag: ' + JSON.stringify(L0));
  a.noErrors();
});

test('K1: keine ausgefallene Fahrt gestern in der Schonzeit nach Krankheit (bis 2 Tage nach dem letzten kranken Tag)', async () => {
  const a = await kkApp(16); a.$("feelDay(0, 'sick')"); ok(a.$('S.plan[1].m > 0'), 'Dienstag mit Fahrt');
  a.setNow(at(2026, 11, 18)); a.page(null); eq(a.$('coYesterday().miss'), false, 'Tag +1 verpasst: kein Ausfall');
  a.setNow(at(2026, 11, 19)); a.page(null); eq(a.$('coYesterday().miss'), false, 'Tag +2 verpasst: kein Ausfall');
  a.setNow(at(2026, 11, 20)); a.page(null); eq(a.$('coYesterday().miss'), a.$('S.plan[3].m > 0'), 'Tag +3 wieder normal');
  const b = await kkApp(16); b.setNow(at(2026, 11, 18)); b.page(null); eq(b.$('coYesterday().miss'), true, 'Gegenprobe ohne Krankmeldung');
  a.noErrors(); b.noErrors();
});

test('K2: leicht erkältet am Tag +1 – „Kraft fällt heute noch aus. Mobilität wie geplant.“ (DE und EN)', async () => {
  const a = await kkApp(16); a.$('S.plan[1] = {...REST}; save()'); a.$("feelDay(0, 'neck')");
  a.setNow(at(2026, 11, 17)); a.page(null); ok(kkHero(a).startsWith('Heute | Radfrei · leicht erkältet | Kraft fällt heute noch aus. Mobilität wie geplant.'), kkHero(a));
  await a.en(); a.page(null); ok(kkHero(a).startsWith('Today | Rest day · mild cold | No strength today either. Mobility as planned.'), kkHero(a));
  a.noErrors();
});

test('Coach-Text am radfreien Krafttag ohne Widerspruch, in der Kraftpause nichts zu Kraft', async () => {
  const a = await kkApp(16); a.$('coDataDays = () => 160'); const rep = () => JSON.parse(a.$("(() => { const pk = coPack(), r = coRule(pk); return JSON.stringify({k:pk.kraft, ...coReport(pk, r)}); })()"));
  let r = rep(); eq(r.k, 'str'); ok(/^Heute radfrei, dafür steht Krafttraining an\./.test(r.einheit) && !/Heute kein Training|Im Plan steht heute/.test(r.einheit), r.einheit);
  await a.en(); a.page(null); r = rep(); ok(/^No ride today, strength training instead\./.test(r.einheit), r.einheit);
  const b = await kkApp(16); b.$('coDataDays = () => 160'); b.$("feelDay(0, 'sick')"); b.setNow(at(2026, 11, 17)); b.$('S.plan[1] = {...REST}; save()'); b.page(null);
  const t = b.$("(document.getElementById('fx-cocard') || {}).innerText || ''"); ok(!/Krafttraining|Im Plan steht heute/.test(t), 'Pause: ' + t);
  a.noErrors(); b.noErrors();
});

test('Code: Verletzungspause endet spätestens nach 14 Tagen, auch bei späterem „Heute geht es wieder“', async () => {
  const a = await kkApp(16);
  a.$("S.coach.inj = {last:'2026-11-16', ok:'2026-12-20'}"); eq(a.$("sickInjEnd('2026-11-16')"), '2026-12-01', 'ok zu spät: nach 14 Tagen');
  a.$("S.coach.inj = {last:'2026-11-16', ok:'2026-11-20'}"); eq(a.$("sickInjEnd('2026-11-16')"), '2026-11-20', 'ok in der Pause');
  a.$("S.coach.inj = {last:'2026-11-16', ok:'2026-11-10'}"); eq(a.$("sickInjEnd('2026-11-16')"), '2026-12-01', 'ok vor der Meldung zählt nicht');
  a.noErrors();
});

test('Heute-Karte bleibt in der Pause nur auf heute, solange heute nichts erledigt ist', async () => {
  const a = await kkApp(16); a.$("feelDay(0, 'sick')"); a.setNow(at(2026, 11, 17)); a.page(null);
  ok(/^Heute \|/.test(kkHero(a)), 'vorher: ' + kkHero(a)); ok(a.$('S.plan[1].m > 0'), 'Dienstag mit Fahrt');
  a.$('tick(1)'); a.page(null); ok(!/^Heute \|/.test(kkHero(a)), 'nach dem Haken nächste Einheit: ' + kkHero(a));
  const b = await kkApp(16); b.$('S.plan[1] = {...REST}; save()'); b.$("feelDay(0, 'sick')"); b.setNow(at(2026, 11, 17)); b.page(null);
  ok(/^Heute \| Radfrei · Erholung nach Krankheit/.test(kkHero(b)), 'ohne Haken bleibt heute: ' + kkHero(b));
  a.noErrors(); b.noErrors();
});

test('Heute-Karte: Tag +1 radfrei, Tag +2 mit Fahrt, Tag +3 erste Kraft mit weniger Sätzen; nie „Kraft“ und „Erholung“ zugleich (R1)', async () => {
  const a = await kkApp(16); a.$('S.plan[1] = {...REST}; save()'); a.$("feelDay(0, 'sick')");
  a.setNow(at(2026, 11, 17)); a.page(null); const h1 = kkHero(a);
  ok(/^Heute \| Radfrei · Erholung nach Krankheit \| Kraft pausiert bis Donnerstag\. Wenn du seit 24 Stunden fieberfrei bist, tun bis zu 15 Min\. sanfte Mobilität gut\./.test(h1), 'Tag +1: ' + h1);
  a.setNow(at(2026, 11, 18)); a.page(null); const h2 = kkHero(a); ok(/Kraft pausiert nach der Krankheit bis Donnerstag\./.test(h2) && !/Radfrei · Kraft|Kraft \d+ Min/.test(h2), 'Tag +2 mit Fahrt: ' + h2);
  a.setNow(at(2026, 11, 19)); a.page(null); const h3 = kkHero(a); ok(/Erste Kraft nach der Pause: je Übung ein Satz weniger, 4 Wiederholungen in Reserve\./.test(h3), 'Tag +3: ' + h3);
  /* Coach im ruhigen Modus und Heute-Karte mit Kraft: darf es nicht geben */
  for (const d of [16, 17, 18]) { a.setNow(at(2026, 11, d)); a.page(null); const t = a.text(); ok(!(/Heute zählt nur Erholung/.test(t) && /Radfrei · Kraft/.test(t)), 'Widerspruch am ' + d); }
  a.noErrors();
});

test('R4: Meldung am Sonntag wirkt am Montag und Dienstag der Folgewoche (Vorschau, nach dem Wochenwechsel, nur p.sickNext)', async () => {
  const a = await kkApp(22); a.$("feelDay(6, 'sick')"); eq(a.$('JSON.stringify(S.p.sickNext)'), JSON.stringify({w:3, d:[0, 1], lv:'sick'}));
  const V = JSON.parse(kkM(a, 3)); ok(!V.s.includes(0) && !V.s.includes(1), 'Vorschau Woche 3 ohne Kraft Mo/Di: ' + kkM(a, 3)); eq(V.m[0] || 'sanft?', 'sanft?', 'Mobilität Mo höchstens sanft');
  a.setNow(at(2026, 11, 23)); a.page(null); eq(a.$('S.wk'), 3); eq(JSON.parse(kkP(a, '2026-11-23')), {lv:'sick', k:1, mob:'gentle', bis:'2026-11-25'});
  ok(/Radfrei · Erholung nach Krankheit|Kraft pausiert/.test(kkHero(a)), 'Montag: ' + kkHero(a)); eq(kkP(a, '2026-11-25'), 'null', 'Mittwoch frei');
  /* ohne Vorwoche (z. B. Woche übersprungen): p.sickNext reicht */
  a.$('S.prevPlan = null'); eq(JSON.parse(kkP(a, '2026-11-24')).k, 2, 'aus p.sickNext abgeleitet');
  a.noErrors();
});

test('R5: leicht erkältet – Tag 0 und +1 keine Kraft, Mobilität Tag 0 freiwillig, ab Tag +2 planmäßig', async () => {
  const a = await kkApp(16); a.$("feelDay(0, 'neck')");
  eq(JSON.parse(kkP(a, '2026-11-16')), {lv:'neck', k:0, mob:'opt', bis:'2026-11-18'}); eq(JSON.parse(kkP(a, '2026-11-17')).mob, null); eq(kkP(a, '2026-11-18'), 'null');
  const M = JSON.parse(kkM(a)); ok(!M.s.includes(0), 'Montag ohne Kraft'); if (M.m[0]) ok(/\?$/.test(M.m[0]), 'Mobilität Tag 0 freiwillig');
  a.$('S.plan[0] = {...S.plan[0].orig, feel:"neck", m:0, t:"rest"}; render()'); a.page(null); ok(/Radfrei · leicht erkältet \| Kraft fällt heute aus\. Sanfte Mobilität ist erlaubt, wenn du dich danach fühlst\./.test(kkHero(a)), kkHero(a));
  a.noErrors();
});

test('R6, E1: Schmerzen – keine Kraft und keine Mobilität, solange aktiv (höchstens 14 Tage), Ende mit „Heute geht es wieder“', async () => {
  const a = await kkApp(16); a.$("feelDay(0, 'inj')");
  for (const d of ['2026-11-16', '2026-11-20', '2026-11-30']) eq(JSON.parse(kkP(a, d)).lv, 'inj', d);
  eq(kkP(a, '2026-12-01'), 'null', 'nach 14 Tagen frei (wie coIll)');
  const M = JSON.parse(kkM(a)); eq(M.s, [], 'keine Kraft'); eq(M.m, {}, 'keine Mobilität');
  a.setNow(at(2026, 11, 18)); a.page(null); eq(a.$('!!coIll().inj'), true); ok(/Radfrei · Schmerzen \| Kraft und Mobilität pausieren, bis der Alltag schmerzfrei geht\. Dann „Heute geht es wieder“ tippen\./.test(kkHero(a)) || /Kraft und Mobilität pausieren/.test(kkHero(a)), kkHero(a));
  a.$("coTake('ok')"); eq(kkP(a, '2026-11-18'), 'null', 'ab „Heute geht es wieder“ frei'); eq(JSON.parse(kkP(a, '2026-11-17')).lv, 'inj', 'Vortag bleibt pausiert');
  eq(JSON.parse(kkM(a)).r, [3], 'Donnerstag = erste Kraft danach, weniger Sätze');
  /* Rücknahme der Meldung am selben Tag: sofort alles wieder da, keine Reduktion */
  const b = await kkApp(16); b.$("feelDay(0, 'inj')"); b.$('undo(0)'); eq(JSON.parse(kkM(b)), {...JSON.parse(kkM(b)), s:[0, 3], r:[]}, 'zurückgenommen');
  a.noErrors(); b.noErrors();
});

test('R7: „richtig platt“ und „etwas müde“ lösen keine Pause aus; coIll wertet p.sickNext mit heavy nicht als krank', async () => {
  for (const lv of ['heavy', 'tired']) { const a = await kkApp(16); a.$(`feelDay(0, '${lv}')`); eq(kkP(a, '2026-11-16'), 'null', lv); eq(JSON.parse(kkM(a)).r, [], lv + ': keine Reduktion'); a.noErrors(); }
  const c = await kkApp(22); c.$("feelDay(6, 'heavy')"); eq(c.$('S.p.sickNext.lv'), 'heavy'); c.setNow(at(2026, 11, 23)); c.page(null);
  eq(c.$('coIll().lv'), null, 'Montag nach „richtig platt“ nicht krank'); eq(kkP(c, '2026-11-23'), 'null');
  const d = await kkApp(22); d.$("feelDay(6, 'sick')"); d.setNow(at(2026, 11, 23)); d.page(null); eq(d.$('coIll().lv'), 'sick', 'Gegenprobe krank');
  c.noErrors(); d.noErrors();
});

test('R8, R9: nichts gespeichert, Rücknahme stellt Kraft sofort her, erledigte Kraft bleibt, Pause zählt nicht als verpasst, kein Nachholen', async () => {
  const a = await kkApp(16); a.$('S.strDone = {}; S.strDone[`${S.p.start}|2|0`] = true; save()'); const p0 = a.$('JSON.stringify([S.strDone, S.mobDone || {}])');
  a.$("feelDay(0, 'sick')"); ok(JSON.parse(kkM(a)).s.includes(0), 'erledigte Kraft bleibt stehen'); eq(a.$('JSON.stringify([S.strDone, S.mobDone || {}])'), p0, 'Haken unverändert');
  ok(!/sickMaps|red|sanft/.test(a.$('JSON.stringify(S.plan)')), 'nichts in den Plan geschrieben');
  const W = a.$('JSON.stringify(whSum(S.p, S.wk, S.plan, S.done || {}, S.actual || {}))'), w = JSON.parse(W); eq(w.s, 2, 'Kraft: erledigter Montag + Donnerstag'); ok(w.mo <= 3, 'freiwillige Mobilität zählt nicht als geplant');
  const b = await kkApp(16); b.$("feelDay(0, 'sick')"); eq(JSON.parse(kkM(b)).s, [3]); b.$('undo(0)'); const M = JSON.parse(kkM(b)); ok(M.s.includes(0) && M.r.length === 0, 'nach Rücknahme volle Kraft, keine Reduktion: ' + kkM(b));
  ok(JSON.parse(kkM(b)).s.length <= 2, 'nichts nachgeholt');
  a.noErrors(); b.noErrors();
});

test('R1, R14: dieselben Zahlen in Woche, Heute, Übungsansicht, Coach-Paket, Push, Kalender und Wochenrückblick', async () => {
  const a = await kkApp(16); a.$("feelDay(0, 'sick')"); a.setNow(at(2026, 11, 19)); a.page(null);
  const s = JSON.parse(a.$('JSON.stringify(sickMaps(S.p, S.wk, S.plan).sm[3])')); ok(s.red, 'Donnerstag reduziert');
  eq(a.$('strMap[3].m'), s.m, 'Heute/Woche'); eq(a.$("coPack().kraft"), 'str', 'Coach-Paket: Kraft heute');
  eq(a.$("copuWoche(S.p, S.wk, S.plan).kr(3)"), 'str'); eq(a.$("copuWoche(S.p, S.wk, S.plan).kr(0)"), '', 'Push: Montag ohne Kraft');
  const cal = JSON.parse(a.$("JSON.stringify(calItems('week', true).find(x => x.i === 3))")); ok(cal && (cal.desc + cal.sum).includes(`Kraft ${s.m} Min.`), 'Kalender: ' + (cal && cal.desc));
  ok(!JSON.parse(a.$("JSON.stringify(calItems('week', true))")).some(x => x.i < 3 && /Kraft/.test(x.desc + x.sum)), 'Kalender: keine Kraft in der Pause');
  ok(a.$("sqSession('str', 3).items.filter(x => !x.core).every(x => x.d.sets === 2)"), 'Übungssequenz mit 2 Sätzen');
  /* K3: Dauer aus der reduzierten Sequenz (mit Aufwärmen) – Karte, Übungsansicht und Ablaufgrafik gleich */
  eq(s.m, a.$("Math.min(strSession(S.p, sickMaps(S.p, S.wk, S.plan).sm[3].kind).m, Math.max(25, Math.round((sqTotal(sqSession('str', 3), sqCfg()).s / 60 + SQ_WARM) / 5) * 5))"), 'Dauer = reduzierte Sequenz + Aufwärmen');
  ok(new RegExp(`Kraft ${s.m} Min\\.`).test(a.$("document.querySelector('#app .hero').innerText")), 'Karte zeigt ' + s.m + ' Min.');
  a.$("heroOpen('str')"); const t = a.$("document.querySelector('.hpane').innerText"); ok(/Krafttraining, etwa \d+ Min\./.test(t) && t.includes(`etwa ${s.m} Min.`) && /Leichter Wiedereinstieg: Last wie zuletzt oder etwas leichter\. Fühlst du dich noch nicht fit, lass die Kraft heute weg\./.test(t) && /2 × /.test(t) && /4 Wdh\. in Reserve/.test(t), 'Übungsansicht: ' + t.slice(0, 500));
  ok(/je 2 Sätze/.test(t), 'Rumpf bleibt je 2 Sätze');
  const sr = a.w.document.querySelector('.hpane .sickred'); ok(sr && sr.querySelector('svg') && getComputedStyle(sr).backgroundColor !== 'rgba(0, 0, 0, 0)', 'Wiedereinstieg als getönter Kasten mit Symbol');
  a.page('week'); ok(a.$('strMap[3].red') && !a.$('strMap[0]'), 'Wochenplan gleich');
  a.noErrors();
});

test('R11, R12, R13: Reduktion je Einheit, verbraucht mit Haken, vererbt bis 10 Tage, neue Meldung startet neu', async () => {
  const a = await kkApp(16);
  const r = k => JSON.parse(a.$(`JSON.stringify((s => { const x = sickRed(s); return {sets:x.lines.map(l => l.r.split(' × ')[0]), core:x.core.length === s.core.length, reps:x.lines.every((l, i) => l.r.split(' × ')[1] === s.lines[i].r.split(' × ')[1]), m0:s.m, m:x.m, sq:Math.max(25, sqMin(x, 0)), rir:x.rir, less:x.red.less} })(strSession(S.p, '${k}')))`));
  /* K3: Dauer wie strSession aus der reduzierten Sequenz (sqMin, mit Aufwärmen), mindestens 25 Min., nie mehr als die volle Einheit */
  eq(r('base').sets[0], '2–3'); ok(r('base').m < r('base').m0, 'Maximalkraft kürzer: ' + JSON.stringify(r('base'))); eq(r('base').m, Math.min(r('base').m0, r('base').sq), 'Maximalkraft = sqMin');
  eq(r('tech').sets[0], '2'); ok(r('tech').m < r('tech').m0, 'Technik kürzer'); eq(r('tech').m, Math.min(r('tech').m0, r('tech').sq)); ok(r('build').m < r('build').m0, 'Kraft ausbauen kürzer');
  eq(r('erh').sets[0], '2'); eq(r('erh').m, r('erh').m0, 'Erhaltung bleibt'); eq(r('erh').less, false); eq(r('leicht').sets[0], '2'); eq(r('leicht').m, r('leicht').m0);
  ['base', 'tech', 'build', 'erh', 'leicht'].forEach(k => { const x = r(k); ok(x.core && x.reps, k + ': Rumpf und Wiederholungen gleich'); eq(x.rir, '4 Wdh. in Reserve', k); ok(x.m >= 25, k); });
  /* verbraucht mit Haken (auch teilweise) */
  a.$("feelDay(0, 'sick')"); eq(JSON.parse(kkM(a)).r, [3]); a.$('S.strDone = {[`${S.p.start}|2|3`]:"part"}');
  a.setNow(at(2026, 11, 23)); eq(JSON.parse(kkM(a, 3)).r, [], 'nach Haken keine weitere Reduktion');
  /* ohne Haken erbt die nächste Einheit, aber nur bis 10 Tage nach Pausenende (19.11. bis 28.11.) */
  a.$('S.strDone = {}'); eq(JSON.parse(kkM(a, 3)).r, [0], 'Montag 23.11. erbt'); eq(JSON.parse(kkM(a, 4)).r, [], 'Woche 4 (ab 30.11.) außerhalb von 10 Tagen');
  /* die zukünftige erste Einheit blockiert spätere */
  a.setNow(at(2026, 11, 18)); eq(JSON.parse(kkM(a, 3)).r, [], 'Donnerstag steht noch aus');
  /* neue Meldung startet neu */
  a.setNow(at(2026, 11, 20)); a.$("feelDay(4, 'neck')"); eq(JSON.parse(kkP(a, '2026-11-21')).lv, 'neck', 'neue Pause Fr/Sa'); eq(a.$("sickEnd('2026-11-23')"), '2026-11-22', 'Pausenende neu berechnet'); eq(JSON.parse(kkM(a, 3)).r, [0], 'Montag nach Erkältung reduziert');
  a.noErrors();
});

test('Englisch: Texte der Heute-Karte und der Übungsansicht', async () => {
  const a = await kkApp(16); a.$('S.plan[1] = {...REST}; save()'); a.$("feelDay(0, 'sick')"); await a.en(); a.page(null);
  ok(/^Today \| Rest day · ill \| No training today/.test(kkHero(a)) && !/Heute|Ruhetag/.test(kkHero(a)), 'W1 englisch: ' + kkHero(a));
  a.setNow(at(2026, 11, 17)); a.page(null); ok(/Rest day · recovering from illness \| Strength is paused until Thursday\. If you've been fever-free for 24 hours, up to 15 minutes of gentle mobility is fine\./.test(kkHero(a)), kkHero(a));
  a.setNow(at(2026, 11, 19)); a.page(null); ok(/First strength session after your break: one set fewer per exercise, 4 reps in reserve\./.test(kkHero(a)), kkHero(a));
  ok(/Kraft|Technik und Grundlagen/.test(a.$("document.querySelector('#app .hero').innerText")) === false, 'keine deutschen Reste: ' + a.$("document.querySelector('#app .hero').innerText").slice(0, 300));
  a.$("heroOpen('str')"); ok(!/Technik und Grundlagen|Maximalkraft|Kraft ausbauen/.test(a.$("document.querySelector('.hpane').innerText")), 'Krafttitel übersetzt: ' + a.$("document.querySelector('.hpane').innerText").slice(0, 120));
  ok(/Easy return: Same load as last time or a little lighter\. If you don't feel fit yet, skip strength today\./i.test(a.$("document.querySelector('.hpane').innerText")), a.$("document.querySelector('.hpane').innerText").slice(0, 400));
  const b = await kkApp(16); b.$("feelDay(0, 'inj')"); await b.en(); b.setNow(at(2026, 11, 17)); b.page(null); ok(/Strength and mobility are paused until everyday life is pain-free\. Then tap “I'm fine today”\./.test(kkHero(b)), kkHero(b));
  a.noErrors(); b.noErrors();
});

/* Kontrast nach WCAG: Text ≥ 4,5:1 auf der Fläche, auf der er steht */
const KK_CON = `(() => { const rgb = s => { const m = s.match(/[\\d.]+/g).map(Number); return m.slice(0, 3); }, lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const bg = el => { for (let e = el; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (!/rgba\\(.*, 0\\)|transparent/.test(b)) return rgb(b); } return [255, 255, 255]; };
  const c = document.getElementById('fx-cocard'); if (!c) return null; const out = [];
  c.querySelectorAll('p, span, button, label, a, b, li').forEach(e => { if (!e.offsetWidth || ![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) return; const f = lum(rgb(getComputedStyle(e).color)), g = lum(bg(e)), r = (Math.max(f, g) + .05) / (Math.min(f, g) + .05); out.push([r, e.textContent.trim().slice(0, 30)]); });
  return JSON.stringify({card:getComputedStyle(c).backgroundColor, line:getComputedStyle(c).borderTopColor, min:out.sort((x, y) => x[0] - y[0]).slice(0, 3), n:out.length}); })()`;
test('Coach-Karte: weiß im hellen, dunkel-lila im dunklen Design, Rand in beiden lila, alle Texte ≥ 4,5:1, Knopf „Frag den Coach“ volle Breite mit Fragezeichen-Symbol', async () => {
  for (const th of ['light', 'dark']) for (const sz of ['normal', 'offen', 'krank']) {
    const a = await kkApp(20); a.$("S.coach.team = 'Rot-Weiss-2027'; coDataDays = () => 160; save()");
    if (sz === 'krank') a.$("feelDay(4, 'sick')"); a.$(`S.theme = '${th}'; save(); navGo(null)`); if (sz === 'offen') a.$('coWuAuf()'); if (sz === 'normal') a.$("coMsg = 'Testmeldung'; render()");
    const R0 = JSON.parse(a.$(KK_CON)); ok(R0, th + sz + ': Karte da');
    eq(R0.card, th === 'light' ? 'rgb(255, 255, 255)' : 'rgb(31, 16, 54)', th + ': Fläche'); eq(R0.line, 'rgb(147, 51, 234)', th + ': Rand #9333ea');
    ok(R0.n >= 3 && R0.min[0][0] >= 4.5, `${th} ${sz}: kleinster Kontrast ${JSON.stringify(R0.min)}`);
    eq(a.$("getComputedStyle(document.getElementById('fx-cocard')).borderLeftWidth"), '1px', 'kein Streifen links');
    if (sz === 'normal') { const b = a.w.document.getElementById('coWuBtn'), c = a.w.document.getElementById('fx-cocard'); ok(b && b.offsetHeight >= 44, '44 pt'); const mk = a.w.document.getElementById('si-heute'); if (mk) ok(mk.offsetWidth >= 76 && /^(Lieber schreiben|Type instead)$/.test(b.getAttribute('aria-label')) && b.offsetWidth >= 44, 'F65: großer Sprachknopf, Schreiben als Textlink'); else ok(b.offsetWidth >= c.clientWidth - 40, 'volle Breite');
      if (!mk) eq(a.$("getComputedStyle(document.getElementById('coWuBtn')).color"), th === 'light' ? 'rgb(126, 34, 206)' : 'rgb(192, 132, 252)', th + ': Schrift in Coach-Lila'); else eq(a.$("getComputedStyle(document.getElementById('si-heute')).color"), th === 'light' ? 'rgb(126, 34, 206)' : 'rgb(192, 132, 252)', th + ': Welle in Coach-Lila'); ok(mk || b.innerHTML.includes('M9.8 8.9'), 'Sprechblase mit Fragezeichen');
      const z = a.w.document.querySelector('#fx-cofitask .btn'); ok(z && z.textContent === 'Zustimmen', 'Pro-Kasten mit Zustimmen'); eq(a.$("getComputedStyle(document.getElementById('fx-cofitask')).borderTopColor"), 'rgb(147, 51, 234)', 'Pro-Kasten lila Rand'); }
    a.noErrors();
  }
  /* Einstellungen: „Frag den Coach ausprobieren“ im selben Stil wie der Knopf auf der Karte (cofrag, Fragezeichen-Symbol) */
  for (const th of ['light', 'dark']) { const a = await kkApp(20); a.$(`S.coach.team = 'Rot-Weiss-2027'; S.theme = '${th}'; save(); goPg('set-coach')`); await a.tick(40);
    const b = [...a.w.document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Frag den Coach ausprobieren'); ok(b, th + ': Knopf da');
    ok(b.classList.contains('cofrag') && b.innerHTML.includes('M9.8 8.9') && b.offsetHeight >= 44, th + ': cofrag mit Symbol');
    eq(getComputedStyle(b).color, a.$("getComputedStyle(document.documentElement).getPropertyValue('--coach').trim()") === '#7e22ce' ? 'rgb(126, 34, 206)' : 'rgb(192, 132, 252)', th + ': Coach-Lila'); a.noErrors(); }
  /* andere Coach-Stellen: Lila je Design lesbar */
  const a = await kkApp(20); a.$("S.theme = 'light'; save(); render()"); eq(a.$("getComputedStyle(document.documentElement).getPropertyValue('--coach').trim()"), '#7e22ce');
  a.$("S.theme = 'dark'; save(); render()"); eq(a.$("getComputedStyle(document.documentElement).getPropertyValue('--coach').trim()"), '#c084fc');
  a.noErrors();
});

/* Helles Coach-Design: alle Zustände von „Frag den Coach“ lesbar (Text und Platzhalter ≥ 4,5:1), hell und dunkel; Umschalten wirkt sofort */
test('Coach-Karte hell und dunkel: Antwort, Laden, Fehler, Gesundheitshinweis, Übernommen und Platzhalter ≥ 4,5:1; Umschalten ohne Neustart', async () => {
  const PH = `(() => { const rgb = s => s.match(/[\\d.]+/g).slice(0, 3).map(Number), lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
    return Math.min(...[...document.querySelectorAll('#fx-cocard .inp')].map(e => { const f = lum(rgb(getComputedStyle(e, '::placeholder').color)), g = lum(rgb(getComputedStyle(e).backgroundColor)); return (Math.max(f, g) + .05) / (Math.min(f, g) + .05); })); })()`;
  const ST = {antwort:"{st:'antwort', frage:'Warum?', res:{ok:false, typ:'antwort', aktion:'antwort', thema:'plan', grund:'Weil es passt.', mehr:['Mehr dazu.'], sicher:['Sicherheitssatz.']}, txt:'', open:true, fd:iso(0), faden:[]}",
    laden:"{st:'sendet', txt:'x', open:true}", fehler:"{st:'fehler', code:'netz', txt:'', open:true}", gesund:"{st:'gesund', g:'warn', txt:'', open:true}", fertig:"{st:'done', pu:1, txt:'', open:true}"};
  const a = await kkApp(20); a.$("S.coach.team = 'Rot-Weiss-2027'; S.coach.kiOn = true; S.coach.wuKi = true; coDataDays = () => 160; save()"); a.page(null);
  for (const th of ['light', 'dark']) for (const k of Object.keys(ST)) {
    a.$(`S.theme = '${th}'; coWuSt = ${ST[k]}; render()`); const R0 = JSON.parse(a.$(KK_CON));
    eq(R0.card, th === 'light' ? 'rgb(255, 255, 255)' : 'rgb(31, 16, 54)', th + k + ': Fläche'); ok(R0.min[0][0] >= 4.5, `${th} ${k}: ${JSON.stringify(R0.min)}`);
    const ph = a.$(PH); ok(ph >= 4.5, `${th} ${k}: Platzhalter ${ph}`);
  }
  a.noErrors();
});

/* F49: Pendeln am Schontag (claude/f49-fachregeln.md R1–R7). Pendeln Di und Do, Arbeitsweg 55 Min.; Montag, 30.11.2026 (Woche 5) */
const SCH_D = {...KK_D, commuter:true, commuteMin:55, commute:[false, true, false, true, false, false, false]};
async function schApp(){ const a = await boot({now:at(2026, 11, 2)}); makePlan(a, SCH_D); a.setNow(at(2026, 11, 30)); a.page(null); return a; }
const schD = (a, i) => JSON.parse(a.$(`JSON.stringify((x => ({t:x.t, n:x.n, m:x.m, p:x.parts ? x.parts.map(q => [q.m, q.lo, q.hi]) : null, iv:!!x.iv, schon:x.schon || null, noCom:!!x.noCom, fu:x.fu, sickC:x.sickC || null, root:schtgRoot(x).n, tip:x.tip, st:x.st}))(S.plan[${i}]))`));
const schCard = (a, i) => { a.$(`navGo('week'); open = ${i}; render();`); return a.$(`(() => { const c = [...document.querySelectorAll('#app .panel')].find(e => e.querySelector('.dbadges') && new RegExp('^(' + DAYS[${i}] + '|' + SD[${i}] + ')').test(e.querySelector('.dbadges').textContent.trim())); return c ? JSON.stringify({h:c.querySelector('button').innerHTML, t:c.innerText, x:c.innerHTML}) : '{}'; })()`); };
const schPend = (a, i) => (b => b && [b.getAttribute('aria-pressed'), b.disabled])(a.pend(i)); /* Pendelzeile: [an, gesperrt] */
const schSST = i => `S.plan[${i}] = splitComDay(S.p, {...D('sst', 'Sweet Spot 3×12', 75, 88, 94, '85–95 U/min', 'x', 'y'), iv:{reps:3, work:12, rest:5, lo:88, hi:94, wu:15, cd:10}}, ${i}); save();`;

test('F49 R2: Schontag nach Krankheit am Pendeltag – kein Pendeln geplant, Hinweis, wieder einschalten mit genau 2 × Arbeitsweg', async () => {
  const a = await schApp(); eq(schD(a, 1).t, 'com', 'Ausgang: Dienstag Pendeltag');
  a.$("feelDay(0, 'sick')"); let d = schD(a, 1);
  eq([d.t, d.m, d.p, d.noCom, d.schon, d.fu, d.root], ['base', 45, null, true, 'ill', 0, 'Pendeln mit dem Rad'], 'Nicht-Pendeltag mit Schontag-Dauer, orig = Pendeltag');
  ok(/^Schontag nach Krankheit\. Fahr heute wenn möglich mit Bahn oder Auto zur Arbeit\. Musst du radeln, schalte in der Woche oben ‚Pendeln‘ ein\./.test(d.st), 'Hinweis R2');
  let c = JSON.parse(schCard(a, 1)); ok(/Fahr heute wenn möglich mit Bahn oder Auto zur Arbeit\./.test(c.t), 'Hinweis auf der Karte'); eq(schPend(a, 1), ['false', false], 'Pendelzeile: aus, wieder einschaltbar');
  ok(/<s>1:50 Std\.<\/s> →/.test(c.h), 'Durchstreichen nur als Verringerung (1:50 Std. → 45 Min.)');
  a.$('toggleCom(1)'); d = schD(a, 1);
  eq([d.t, d.n, d.m, d.p, d.iv, d.schon, d.fu], ['rec', 'Arbeitsweg locker', 110, [[55, 45, 55], [55, 45, 55]], false, 'ill', 0], 'R4: genau zwei Arbeitswege, sehr locker, Schutz bleibt (R5)');
  ok(/Nur wenn du seit 24 Stunden fieberfrei bist\. Bei Fieber, Schmerzen in der Brust, Atemnot oder Herzstolpern nicht fahren/.test(d.tip), 'R6 Abbruchregel');
  ok(/Dein Arbeitsweg ist länger als ein Schontag \(höchstens 45 Min\.\)/.test(d.tip), 'R4 Hinweis, weil 2 × 55 > 45');
  c = JSON.parse(schCard(a, 1)); ok(!/<s[ >]/.test(c.h), 'kein Durchstreichen mit „mehr als vorher“'); ok(/Arbeitsweg locker/.test(c.t) && /1:50 Std\./.test(c.t) && /2 × 55 Min\./.test(c.t), 'Anzeige „Arbeitsweg locker · 1:50 Std. (2 × 55 Min.)“');
  ok(/Sehr locker im kleinen Gang, Puls unter 60 % der maximalen Herzfrequenz\. Kein Tempo, keine Anstiege drücken\./.test(c.t), 'Teile mit R4-Text');
  eq(schPend(a, 1), ['true', false], 'Pendelzeile: am Montag für morgen an'); a.setNow(at(2026, 12, 1)); schCard(a, 1); eq(schPend(a, 1), ['true', false], 'am Dienstag selbst: ausschaltbar'); a.setNow(at(2026, 11, 30)); a.$('toggleCom(1)'); d = schD(a, 1); eq([d.t, d.m, d.noCom, d.schon], ['base', 45, true, 'ill'], 'zurück zum Schontag');
  a.$('toggleCom(1)'); a.$('undo(0)'); d = schD(a, 1); eq([d.t, d.m, d.schon], ['com', 110, null], 'Gesund: Pendeltag wie geplant (über alle Schontag-Formen)');
  a.$("feelDay(0, 'sick')"); a.$('toggleCom(1)'); a.$('undo(1)'); eq(schD(a, 1).t, 'com', '„Originaleinheit wiederherstellen“ am Pendel-Schontag');
  a.noErrors();
});

test('F49 R1: krank oder Schmerzen am Pendeltag – kein Rad-Pendeln, Hinweis, Pendelzeile gesperrt', async () => {
  for (const lv of ['sick', 'inj']) {
    const a = await schApp(); a.$(`feelDay(1, '${lv}')`); const d = schD(a, 1);
    eq(d.m, 0, lv + ': Ruhetag'); ok(/Heute bitte nicht mit dem Rad zur Arbeit\. Nimm Bahn, Auto oder lass dich bringen\./.test(d.st), lv + ': Hinweis R1');
    eq(a.$('wkComNeu(1)'), null, lv + ': kein Pendeln über toggleCom'); eq(a.$('wpComOk(S.wk, 1)'), false, lv + ': kein Pendeln über wpCom');
    schCard(a, 1); eq(schPend(a, 1), ['false', true], lv + ': Pendeln gesperrt'); a.noErrors();
  }
  const b = await schApp(); b.$("feelDay(2, 'sick')"); ok(!/Heute bitte nicht mit dem Rad/.test(schD(b, 2).st), 'kein Pendel-Hinweis an einem Nicht-Pendeltag'); b.noErrors();
});

test('F49 R3, R4: müde – harter Pendeltag bleibt Pendeltag, sehr locker, kein verlängerter Hinweg, keine Intervalle', async () => {
  const a = await schApp(); a.$(schSST(1)); const s0 = schD(a, 1); ok(s0.p[0][0] > 55 || s0.iv, 'Ausgang: Intervalle auf dem Hinweg');
  a.$("feelDayWhy(0, 'heavy', 'sleep')"); let d = schD(a, 1);
  eq([d.t, d.m, d.p, d.iv, d.schon, d.fu, d.root], ['rec', 110, [[55, 45, 55], [55, 45, 55]], false, 'tired', 0, 'Sweet Spot 3×12'], 'R3: Pendeln bleibt, 2 × Arbeitsweg');
  ok(!/fieberfrei/.test(d.tip) && /höchstens 60 Min\./.test(d.tip), 'kein Fieber-Hinweis, Grenze 60 Min.');
  a.$('toggleCom(1)'); d = schD(a, 1); eq([d.t, d.m, d.noCom, d.schon], ['base', 60, true, 'tired'], '„Heute nicht pendeln“: lockere Grundlage');
  a.$('toggleCom(1)'); eq(schD(a, 1).m, 110, '„Doch pendeln“: wieder 2 × Arbeitsweg');
  /* Ursache Krankheit: derselbe Tag wird zum Schontag nach Krankheit (R2) */
  a.$('undo(0)'); eq(schD(a, 1).t, 'sst', 'zurückgenommen'); a.$("feelDayWhy(0, 'heavy', 'ill')"); d = schD(a, 1);
  eq([d.t, d.m, d.noCom, d.schon, d.fu], ['base', 60, true, 'ill', 0], 'noch angeschlagen: kein Pendeln geplant');
  /* am Tag selbst: Rekom-Fahrt nur über den Arbeitsweg */
  const b = await schApp(); b.$(schSST(1)); b.$("feelDayWhy(1, 'heavy', 'sleep')"); d = schD(b, 1); eq([d.t, d.m, d.p.map(q => q[0])], ['rec', 110, [55, 55]], 'richtig platt am Pendeltag: 2 × Arbeitsweg');
  a.noErrors(); b.noErrors();
});

test('F49 R7: Pendeln an einem Schontag ohne Pendeln füllt nicht auf, Folgewoche (sickCarry) nach Ursache', async () => {
  const a = await schApp(); a.$("feelDay(0, 'sick')"); let d = schD(a, 2); eq([d.t, d.m, d.schon, d.noCom], ['base', 60, 'ill', false], 'Mittwoch: Schontag statt Fitness-Check');
  a.$('toggleCom(2)'); d = schD(a, 2); eq([d.t, d.m, d.p.map(q => q[0]), d.schon, d.fu], ['rec', 110, [55, 55], 'ill', 0], 'Pendeln: genau 2 × Arbeitsweg');
  const c = JSON.parse(schCard(a, 2)); ok(!/<s[ >]/.test(c.h), 'kein „~~1 Std.~~ → 1:50“'); eq(schPend(a, 2), ['true', false], 'ausschaltbar');
  a.$('toggleCom(2)'); eq(schD(a, 2).m, 60, 'zurück zum Schontag');
  /* Folgewoche: krank am Sonntag → Montag und Dienstag; Dienstag ist Pendeltag */
  const g = lv => JSON.parse(a.$(`(() => { S.p.sickNext = {w:S.wk + 1, d:[1], lv:'${lv}'}; const x = genWeek(S.p, S.wk + 1)[1]; delete S.p.sickNext; return JSON.stringify({t:x.t, m:x.m, noCom:!!x.noCom, schon:x.schon || null, sickC:x.sickC || null, p:!!x.parts}); })()`));
  eq(g('sick'), {t:'base', m:45, noCom:true, schon:'ill', sickC:1, p:false}, 'krank: R2 statt Grundlage ohne Hinweis');
  eq(g('heavy'), {t:'com', m:110, noCom:false, schon:null, sickC:null, p:true}, 'müde: reiner Pendeltag bleibt');
  a.noErrors();
});

/* F49, Prüfrunde 1: Schontag-Formen nur desselben Auslösers zurücknehmen (R5), Ursache Krankheit an einem reinen Pendeltag (R2),
   Ernährung beim Schontag-Pendeln je Weg, kein Durchstreichen des Namens bei R2, kurzes Etikett neben „Heute“, Grafik auf Englisch */
test('F49 R5: Rücknahme eines späteren Krankheitstags lässt den älteren Schontag stehen', async () => {
  const a = await schApp(); a.$("feelDay(0, 'sick')"); let m = schD(a, 2); eq([m.t, m.m, m.schon, m.fu], ['base', 60, 'ill', 0], 'Mo krank: Mi Schontag (fu 0)');
  a.$("feelDay(1, 'sick')"); m = schD(a, 2); eq([m.schon, m.fu], ['ill', 1], 'Di krank: Mi neu (fu 1)');
  a.$('undo(1)'); m = schD(a, 2); eq([m.t, m.m, m.schon, m.fu], ['base', 60, 'ill', 0], 'Di zurück: Mi wieder Schontag nach Mo, keine harte Originaleinheit');
  a.$("feelDay(1, 'sick')"); eq(schD(a, 2).fu, 1); a.$("feelDay(1, 'heavy')"); m = schD(a, 2); eq([m.t, m.schon, m.fu], ['base', 'ill', 0], 'neue Meldung am Di: Mi wieder fu-0-Schontag');
  a.$('undo(0)'); ok(schD(a, 2).fu !== 0, 'Mo zurück: Schontag von Mo aufgehoben');
  a.noErrors();
});

test('F49 R5: Befinden über einem älteren Schontag erbt dessen Auslöser nicht (beide Rücknahmen)', async () => {
  const mk = async () => { const a = await schApp(); a.$("feelDay(0, 'sick')"); a.$("feelDay(1, 'sick')"); eq(schD(a, 2).fu, 1, 'Mi neu (fu 1)'); a.$("feelDay(2, 'tired')"); return a; };
  const a = await mk(); let m = schD(a, 2); eq([m.fu, m.schon], [undefined, null], 'Mi müde: kein geerbtes fu/schon'); eq(a.$('S.plan[2].feel'), 'tired');
  eq([a.$('S.plan[2].orig.fu'), a.$('S.plan[2].orig.schon')], [0, 'ill'], 'Basis ist der Mo-Schontag');
  a.$('undo(2)'); m = schD(a, 2); eq([m.t, m.m, m.schon, m.fu], ['base', 60, 'ill', 0], 'undo(Mi): Mo-Schontag zurück, keine harte Originaleinheit');
  const b = await mk(); const nLog = b.$('S.log.filter(l => l.day === 2).length'); b.$('undo(0)'); m = schD(b, 2);
  eq([b.$('S.plan[2].feel'), m.fu], ['tired', undefined], 'undo(Mo): Mi-Meldung bleibt'); eq(b.$('S.log.filter(l => l.day === 2).length'), nLog, 'undo(Mo): Protokoll vom Mi bleibt');
  a.noErrors(); b.noErrors();
});

test('F49 R2: „noch angeschlagen“ macht auch einen reinen Pendeltag danach zum Schontag; sickNext an beiden Stellen', async () => {
  const a = await schApp(); a.$("feelDayWhy(0, 'heavy', 'ill')"); const d = schD(a, 1);
  eq([d.t, d.noCom, d.schon, d.fu, d.root], ['base', true, 'ill', 0, 'Pendeln mit dem Rad'], 'Di: Schontag nach Krankheit, Pendeln wählbar');
  a.$('undo(0)'); eq(schD(a, 1).t, 'com', 'zurückgenommen: Pendeltag');
  const b = await schApp(); b.$("feelDayWhy(6, 'heavy', 'ill')"); eq(b.$("[S.p.sickNext && S.p.sickNext.why, S.d.sickNext && S.d.sickNext.why]"), ['ill', 'ill'], 'Ursache in S.p und S.d');
  a.noErrors(); b.noErrors();
});

test('F49: Schontag-Pendeln – Ernährung je Weg, Hinweis vor dem Abhaken, Name nicht durchgestrichen, Etikett, Grafik EN', async () => {
  const a = await schApp(); a.$("feelDay(0, 'sick')");
  let c = JSON.parse(schCard(a, 1)); ok(!/<s class="mr-1/.test(c.h), 'R2: alter Name nicht durchgestrichen'); ok(/Bist du doch geradelt, schalte es vorher ein, damit die Belastung stimmt\./.test(schD(a, 1).st), 'R2-Hinweis');
  a.$('toggleCom(1)'); const f = a.$('fuelTip(S.plan[1], 1, S.p)');
  ok(/Arbeitsweg locker, 2 × 55 Min\.: Wasser reicht\. Wichtig sind ein ordentliches Frühstück und Mittagessen, damit du auf dem Heimweg nicht leer bist\./.test(f), 'Pendel-Text');
  ok(!/Ab der zweiten Stunde|Gel|Riegel|g Kohlenhydrate/.test(f), 'keine Verpflegung wie für eine lange Fahrt: ' + f.replace(/<[^>]+>/g, ' ').slice(0, 300));
  eq(a.$('(f => [f.onT, f.gels, f.bars])(fuelNums(S.plan[1]))'), [0, 0, 0], 'Kopfbereich: nichts essen');
  /* Etikett neben „Heute“: Kurzform */
  const b = await schApp(); b.$("feelDay(0, 'heavy')"); c = JSON.parse(schCard(b, 0)); ok(/>Befinden</.test(c.h) && !/Nach Befinden/.test(c.h), 'neben „Heute“: „Befinden“');
  b.$("feelDay(2, 'heavy')"); ok(/Nach Befinden/.test(JSON.parse(schCard(b, 2)).h), 'anderer Tag: „Nach Befinden“');
  /* Grafik: Hinweg/Rückweg auf Englisch */
  await a.w.i18nLoad(); a.$("S.lang = 'en'"); const g = (a.$('wkSvg(S.plan[1])').match(/wk-pl[^<]*</g) || []).join(' '); ok(/Outbound · /.test(g) && /Return · /.test(g) && !/Hinweg|Rückweg/.test(g), 'SVG-Beschriftung EN: ' + g);
  a.noErrors(); b.noErrors();
});
