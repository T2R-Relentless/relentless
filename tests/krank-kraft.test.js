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
  a.page(null); eq(kkHero(a), 'Heute | Ruhetag · krank gemeldet | Heute kein Rad, keine Kraft, keine Mobilität. Schlafen, trinken, auskurieren.');
  a.noErrors();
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
  a.$("heroOpen('str')"); const t = a.$("document.querySelector('.hpane').innerText"); ok(/Krafttraining, etwa \d+ Min\./.test(t) && t.includes(`etwa ${s.m} Min.`) && /Leichter Wiedereinstieg: Last wie zuletzt oder etwas leichter\. Fühlst du dich noch nicht fit, lass die Kraft heute weg\./.test(t) && /2 × /.test(t) && /4 Wdh\. in Reserve/.test(t), 'Übungsansicht: ' + t.slice(0, 500));
  ok(/je 2 Sätze/.test(t), 'Rumpf bleibt je 2 Sätze');
  a.page('week'); ok(a.$('strMap[3].red') && !a.$('strMap[0]'), 'Wochenplan gleich');
  a.noErrors();
});

test('R11, R12, R13: Reduktion je Einheit, verbraucht mit Haken, vererbt bis 10 Tage, neue Meldung startet neu', async () => {
  const a = await kkApp(16);
  const r = k => JSON.parse(a.$(`JSON.stringify((s => { const x = sickRed(s); return {sets:x.lines.map(l => l.r.split(' × ')[0]), core:x.core.length === s.core.length, reps:x.lines.every((l, i) => l.r.split(' × ')[1] === s.lines[i].r.split(' × ')[1]), m0:s.m, m:x.m, rir:x.rir, less:x.red.less} })({...strSession(S.p, '${k}'), m:{tech:40, base:50, build:45, erh:30, leicht:30}['${k}']}))`));
  eq(r('base').sets[0], '2–3'); eq(r('base').m, 35, 'Maximalkraft 50 → 35'); eq(r('tech').sets[0], '2'); eq(r('tech').m, 25, 'Technik 40 → 25'); eq(r('build').m, 30);
  eq(r('erh').sets[0], '2'); eq(r('erh').m, 30, 'Erhaltung bleibt'); eq(r('erh').less, false); eq(r('leicht').sets[0], '2');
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
  ok(/Rest day · ill \| No riding, no strength, no mobility today\. Sleep, drink, recover\./.test(kkHero(a)), kkHero(a));
  a.setNow(at(2026, 11, 17)); a.page(null); ok(/Rest day · recovering from illness \| Strength is paused until Thursday\. If you've been fever-free for 24 hours, up to 15 minutes of gentle mobility is fine\./.test(kkHero(a)), kkHero(a));
  a.setNow(at(2026, 11, 19)); a.page(null); ok(/First strength session after your break: one set fewer per exercise, 4 reps in reserve\./.test(kkHero(a)), kkHero(a));
  a.$("heroOpen('str')"); ok(/Easy return: Same load as last time or a little lighter\. If you don't feel fit yet, skip strength today\./i.test(a.$("document.querySelector('.hpane').innerText")), a.$("document.querySelector('.hpane').innerText").slice(0, 400));
  const b = await kkApp(16); b.$("feelDay(0, 'inj')"); await b.en(); b.setNow(at(2026, 11, 17)); b.page(null); ok(/Strength and mobility are paused until everyday life is pain-free\. Then tap “I'm fine today”\./.test(kkHero(b)), kkHero(b));
  a.noErrors(); b.noErrors();
});

/* Kontrast nach WCAG: Text ≥ 4,5:1 auf der Fläche, auf der er steht */
const KK_CON = `(() => { const rgb = s => { const m = s.match(/[\\d.]+/g).map(Number); return m.slice(0, 3); }, lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const bg = el => { for (let e = el; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (!/rgba\\(.*, 0\\)|transparent/.test(b)) return rgb(b); } return [255, 255, 255]; };
  const c = document.getElementById('fx-cocard'); if (!c) return null; const out = [];
  c.querySelectorAll('p, span, button, label, a, b, li').forEach(e => { if (!e.offsetWidth || ![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) return; const f = lum(rgb(getComputedStyle(e).color)), g = lum(bg(e)), r = (Math.max(f, g) + .05) / (Math.min(f, g) + .05); out.push([r, e.textContent.trim().slice(0, 30)]); });
  return JSON.stringify({card:getComputedStyle(c).backgroundColor, line:getComputedStyle(c).borderTopColor, min:out.sort((x, y) => x[0] - y[0]).slice(0, 3), n:out.length}); })()`;
test('Coach-Karte: dunkel-lila in hell und dunkel, alle Texte ≥ 4,5:1, Knopf „Frag den Coach“ volle Breite mit Fragezeichen-Symbol', async () => {
  for (const th of ['light', 'dark']) for (const sz of ['normal', 'offen', 'krank']) {
    const a = await kkApp(20); a.$("S.coach.team = 'Rot-Weiss-2027'; coDataDays = () => 160; save()");
    if (sz === 'krank') a.$("feelDay(4, 'sick')"); a.$(`S.theme = '${th}'; save(); navGo(null)`); if (sz === 'offen') a.$('coWuAuf()'); if (sz === 'normal') a.$("coMsg = 'Testmeldung'; render()");
    const R0 = JSON.parse(a.$(KK_CON)); ok(R0, th + sz + ': Karte da');
    eq(R0.card, 'rgb(31, 16, 54)', th + ': Fläche #1f1036'); eq(R0.line, 'rgb(147, 51, 234)', th + ': Rand #9333ea');
    ok(R0.n >= 3 && R0.min[0][0] >= 4.5, `${th} ${sz}: kleinster Kontrast ${JSON.stringify(R0.min)}`);
    eq(a.$("getComputedStyle(document.getElementById('fx-cocard')).borderLeftWidth"), '1px', 'kein Streifen links');
    if (sz === 'normal') { const b = a.w.document.getElementById('coWuBtn'), c = a.w.document.getElementById('fx-cocard'); ok(b && b.offsetHeight >= 44, '44 pt'); ok(b.offsetWidth >= c.clientWidth - 40, 'volle Breite');
      eq(a.$("getComputedStyle(document.getElementById('coWuBtn')).color"), 'rgb(192, 132, 252)', 'Schrift #c084fc'); ok(b.innerHTML.includes('M9.8 8.9'), 'Sprechblase mit Fragezeichen');
      const z = a.w.document.querySelector('#fx-cofitask .btn'); ok(z && z.textContent === 'Zustimmen', 'Pro-Kasten mit Zustimmen'); eq(a.$("getComputedStyle(document.getElementById('fx-cofitask')).borderTopColor"), 'rgb(147, 51, 234)', 'Pro-Kasten lila Rand'); }
    a.noErrors();
  }
  /* andere Coach-Stellen: Lila je Design lesbar */
  const a = await kkApp(20); a.$("S.theme = 'light'; save(); render()"); eq(a.$("getComputedStyle(document.documentElement).getPropertyValue('--coach').trim()"), '#7e22ce');
  a.$("S.theme = 'dark'; save(); render()"); eq(a.$("getComputedStyle(document.documentElement).getPropertyValue('--coach').trim()"), '#c084fc');
  a.noErrors();
});
