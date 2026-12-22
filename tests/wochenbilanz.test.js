/* F47: Woche aufgeräumt – „Wochenbilanz“ mit Soll-Ist-Balken (gefahren / offen / fehlt), nur bei Abweichung oder
   eingeplantem Ausgleich, offen bei möglichem Ausgleich, vor „Details zur Woche“; Zusatzfahrt in der Bilanz statt eigenem Kasten;
   Kopf der Woche in einer Zeile; .fit-Link am Ende; Durchstreichen nur bei echter Änderung; höchstens 2 Etiketten; Pendel-Symbol */
R.file = 'wochenbilanz';
const WB_D = d => ({goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-03-28', hours:12, startDate:'2026-11-09', commute:[false, false, false, false, false, false, false], ...d});
const WB_TUE = at(2026, 11, 10);
/* Ab Mittwoch fällt in Woche 1 alles aus */
const WB_CUT = '[2, 3, 4, 5, 6].forEach(i => { if (S.plan[i].m > 0) S.plan[i] = {...REST}; })';
async function wbApp(d, {cut = true, now = WB_TUE} = {}){
  const a = await boot({now}); makePlan(a, WB_D(d || {}));
  const soll = a.$('S.plan.reduce((q, x) => q + (x && x.m > 0 ? x.m : 0), 0)');
  a.$(`${cut ? WB_CUT + ';' : ''} S.fold = {}; S.ov = {}; S.log = []; bkUndo = null; save(); render()`); a.page('week'); a.soll = soll; return a;
}
const wbDoc = a => a.f.contentDocument;
const wbCard = a => wbDoc(a).getElementById('fx-imp');
const wbHm = m => `${Math.floor(Math.round(m) / 60)}:${String(Math.round(m) % 60).padStart(2, '0')}`;
/* Kopf einer Tageskarte als Element (ohne die Seite neu zu zeichnen) */
function wbHead(a, i){ const d = a.w.document.createElement('div'); d.innerHTML = a.$(`dayCard(S.plan[${i}], ${i}, true)`); return d.querySelector('button'); }
const wbBadges = h => [...h.querySelectorAll('.dbadges > b')].map(b => b.textContent);

test('Balken: gefahren + offen + fehlt = Soll der Woche, nie über 100 %, aria-label und Legende mit allen Werten', async () => {
  /* [Beschreibung, Vorbereitung, erwartet gefahren] – Dienstag (heute) ist die einzige Einheit, die noch bleibt */
  /* heute nur teilweise ohne Haken (z. B. Pendeln nur Hinweg): der Rest bleibt offen; mit Haken fehlt der Rest */
  const C = [['nichts gefahren', '', 0], ['heute erledigt', 'S.done[1] = true', 'm'], ['heute teilweise (30 Min. hochgeladen, ohne Haken)', 'S.actual = {1:{sec:1800}}', 30],
    ['heute teilweise mit Haken', 'S.done[1] = true; S.actual = {1:{sec:1800}}', 30], ['heute länger gefahren als geplant', 'S.done[1] = true; S.actual = {1:{sec:S.plan[1].m * 60 * 3}}', 'm']];
  for (const [nm, prep, d0] of C) {
    const a = await wbApp(); const m1 = a.$('S.plan[1].m'); ok(m1 > 0, 'Dienstag mit Einheit'); a.$(`${prep}; save(); render()`); a.page('week');
    const B = a.$('impBal()'), done = d0 === 'm' ? m1 : d0, on = /S\.done/.test(prep); ok(B, nm + ': Bilanz');
    eq(B.soll, a.soll, nm + ': Soll = geplante Woche vor den Ausfällen'); eq(B.done, done, nm + ': gefahren (je Tag höchstens geplant)');
    /* heute erledigt bzw. hochgeladen: der Rest des Tages fehlt (kürzer gefahren), nichts mehr offen */
    eq(B.done + B.open + B.lost, B.soll, nm + ': Summe = Soll'); eq(B.lost, a.soll - m1 + (on ? m1 - done : 0), nm + ': fehlt'); eq(B.open, on ? 0 : m1 - done, nm + ': offen');
    ok([B.done, B.open, B.lost].every(v => v >= 0), nm + ': keine negativen Teile');
    const bar = wbCard(a).querySelector('.wb-bar'); ok(bar && bar.getAttribute('role') === 'img', nm + ': Balken als Grafik');
    const w = [...bar.children].map(s => parseFloat(s.style.width)); ok(w.every(x => x > 0), nm + ': nur Teile über 0 gezeigt ' + w);
    ok(w.reduce((q, x) => q + x, 0) <= 100.05, nm + ': höchstens 100 % (' + w + ')'); near(w.reduce((q, x) => q + x, 0), 100, .05, nm + ': Teile füllen den Balken');
    eq(bar.getAttribute('aria-label'), `Gefahren ${wbHm(B.done)} Std., offen ${wbHm(B.open)} Std., fehlt ${wbHm(B.lost)} Std.`, nm + ': aria-label');
    const lg = wbCard(a).querySelector('.wb-lgs').innerText; ok(lg.includes(`Fehlt ${wbHm(B.lost)}`), nm + ': Legende ' + lg);
    if (B.done) ok(lg.includes(`Gefahren ${wbHm(B.done)}`), nm + ': Legende gefahren'); else ok(!/Gefahren/.test(lg), nm + ': ohne gefahren keine Legende dazu');
    if (B.open) ok(lg.includes(`Offen ${wbHm(B.open)}`), nm + ': Legende offen'); else ok(!/Offen/.test(lg), nm + ': ohne offen keine Legende dazu');
    ok(wbDoc(a).querySelector('#fx-imp button[aria-expanded]').innerText.includes(`−${wbHm(B.lost)} Std.`), nm + ': Abweichung rechts im Kopf = −fehlt');
    a.noErrors();
  }
});

test('Balken bleibt zugeklappt sichtbar; Ausfall schraffiert; Text nicht nur über Farbe; auf Englisch übersetzt', async () => {
  const a = await wbApp(); const h = wbDoc(a).querySelector('#fx-imp button[aria-expanded]'); h.click();
  eq(wbDoc(a).querySelector('#fx-imp button[aria-expanded]').getAttribute('aria-expanded'), 'false', 'zugeklappt');
  const bar = wbCard(a).querySelector('.wb-bar'); ok(bar, 'Balken auch zugeklappt'); ok(bar.querySelector('.wb-x'), 'Teil „fällt aus“');
  ok(/repeating-linear-gradient/.test(a.w.getComputedStyle(bar.querySelector('.wb-x')).backgroundImage), 'schraffiert');
  ok(/Ausgleich in Woche \d+ · Ziel bleibt erreichbar/.test(wbCard(a).innerText), 'Zeile zu Ausgleich und Ziel: ' + wbCard(a).innerText);
  await a.en(); a.page('week'); const c = wbCard(a), al = c.querySelector('.wb-bar').getAttribute('aria-label');
  ok(/^Done \d+:\d\d h, open \d+:\d\d h, missing \d+:\d\d h$/.test(al), 'aria-label englisch: ' + al);
  ok(/Week balance/.test(c.innerText) && /Missing \d+:\d\d/.test(c.innerText) && /−\d+:\d\d h/.test(c.innerText) && /Make-up in week \d+ · Goal still within reach/.test(c.innerText), 'Kopf englisch: ' + c.innerText);
  ok(!/Wochenbilanz|Gefahren|Offen|Fehlt|Std\.|Ausgleich|Ziel|Missed/.test(c.innerText), 'kein Deutsch: ' + c.innerText); a.noErrors();
});

test('Karte unsichtbar ohne Abweichung (auch ohne Leistungsmesser); sichtbar bei Ausfall und bei eingeplantem Ausgleich ohne Abweichung', async () => {
  for (const d of [{}, {noPwr:true}]) {
    const a = await wbApp(d, {cut:false}); eq(a.$('impactCard()'), '', 'ohne Änderung leer'); ok(!wbCard(a), 'keine Karte');
    a.$('S.plan[3] = {...S.plan[3], m:S.plan[3].m - 15}; save(); render()'); a.page('week'); eq(a.$('impact().lvl'), 'ok', 'geringe Abweichung'); ok(!wbCard(a), 'geringe Abweichung: keine Karte');
    await a.en(); a.page('week'); ok(!wbCard(a) && !/Week balance/.test(a.text()), 'englisch: keine Karte'); a.noErrors();
    const b = await wbApp(d); ok(wbCard(b) && /Wochenbilanz/.test(wbCard(b).innerText), (d.noPwr ? 'ohne Leistungsmesser: ' : '') + 'Karte bei Ausfall'); b.noErrors();
  }
  /* Ausgleich eingeplant, danach die Ausfälle zurückgenommen: Karte bleibt mit „Ausgleich eingeplant“ und Zurücknehmen */
  const c = await boot({now:WB_TUE}); makePlan(c, WB_D({})); const P = c.$('JSON.stringify(S.plan)'); c.$(`${WB_CUT}; save()`);
  c.$('impCmpGo(true)'); ok(c.$('impOps().length') > 0, 'eingeplant'); c.$(`S.plan = ${P}; save(); render()`); eq(c.$('impact()'), null, 'keine Abweichung mehr');
  c.page('week'); ok(wbCard(c), 'Karte bleibt'); ok(/Ausgleich eingeplant: Woche \d+/.test(wbCard(c).innerText), wbCard(c).innerText);
  ok(!wbCard(c).querySelector('.wb-bar'), 'ohne Abweichung kein Balken'); c.noErrors();
});

test('Ausgleich möglich: Karte startet offen (eigener Schlüssel impA, altes S.fold.imp = zu gewinnt nicht); sonst startet sie zu', async () => {
  const a = await wbApp(); const h = () => wbDoc(a).querySelector('#fx-imp button[aria-expanded]');
  eq(h().getAttribute('aria-expanded'), 'true', 'offen'); ok(wbDoc(a).querySelector('#fx-imp button[onclick="impCmpGo()"]'), 'Knopf sichtbar');
  ok(wbDoc(a).querySelector('#fx-imp button[onclick="impCmpGo()"]').getBoundingClientRect().height >= 44, 'Knopf mindestens 44 pt');
  /* Altdaten: alte Version hat die Karte unter dem Schlüssel imp zugeklappt gespeichert */
  a.$('S.fold = {imp:false}; save()'); const b = await boot({now:WB_TUE, store:a.store()}); b.page('week');
  eq(wbDoc(b).querySelector('#fx-imp button[aria-expanded]').getAttribute('aria-expanded'), 'true', 'Altdaten: trotzdem offen');
  /* Kein Knopf (Krankheit): Karte startet zu */
  const c = await wbApp(); c.$("S.plan[0] = {...S.plan[0], feel:'sick'}; S.fold = {}; save(); render()"); c.page('week');
  ok(!c.$('impCmpPlan(impact())'), 'kein Ausgleich möglich'); eq(wbDoc(c).querySelector('#fx-imp button[aria-expanded]').getAttribute('aria-expanded'), 'false', 'ohne Knopf zu');
  ok(/Erst wieder fit werden/.test(wbCard(c).innerText), 'Grund in der Zeile: ' + wbCard(c).innerText);
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Aufgeklappt höchstens 2 Punkte (was fehlt, Ausgleich) plus kleiner Faustwert-Hinweis, keine TSS-/Prozentzeile', async () => {
  for (const prep of ['', "S.plan[0] = {...S.plan[0], feel:'sick'}", 'S.fold = {imp:true}; impCmpGo(true)']) {
    const a = await wbApp(); a.$(`${prep}; S.fold = {imp:true, impA:true}; save(); render()`); a.page('week'); const c = wbCard(a), t = c.innerText;
    const L = c.querySelectorAll('ul > li'); ok(L.length >= 1 && L.length <= 2, `${prep || 'Ausgangslage'}: ${L.length} Punkte`);
    ok(/Faustwerte, keine Prognose\./.test(t), 'Faustwert-Hinweis'); ok(!/TSS|Restplanung|Belastung:|%/.test(c.querySelector('ul').innerText), 'keine TSS-/Prozentzeile: ' + t);
    const B = a.$('impBal()'); eq(L[0].innerText, `Fehlt: ${wbHm(B.lost)} Std., davon der Long Ride (Schlüsseleinheit). Harte Einheiten holst du nicht nach.`, 'Punkt 1 = ganzer Satz, Fehlt wie im Kopf');
    ok(!/\.\./.test(L[0].innerText), 'kein doppelter Punkt');
    if (!prep) { ok(/^Ausgleich Woche \d+: \+\d+ Min\. locker \((Mo|Di|Mi|Do|Fr|Sa|So) \d+→\d+(, (Mo|Di|Mi|Do|Fr|Sa|So) \d+→\d+)? Min\.\)(, max\. 110 % des Plans)?\.\n/.test(L[1].innerText), 'Punkt 2 kurz: ' + L[1].innerText);
      eq(L[1].querySelector('button[onclick="impCmpGo()"]').textContent, 'Ausgleich einplanen', 'Knopf „Ausgleich einplanen“'); }
    if (/sick/.test(prep)) ok(/Ausfälle wegen Krankheit|Nach Krankheit/.test(L[1].innerText) && !L[1].querySelector('button'), 'Krankheit: kurzer Grund ohne Knopf');
    await a.en(); a.page('week'); const e = wbCard(a).innerText; ok(/Rough guide, not a forecast\./.test(e) && /Missing: \d+:\d\d h incl\. the long ride \(key session\)\. Hard sessions aren't made up\./.test(e), 'englisch: ' + e);
    ok(!/Fehlt|Ausgleich|Faustwerte|Schlüsseleinheit|Std\./.test(e), 'englisch ohne Deutsch: ' + e); a.noErrors();
  }
});

test('Fehlt-Berechnung: gestrichen + kürzer gefahren + vergangener Tag ohne Fahrt; offen nur heute und kommende Tage', async () => {
  const wk2 = async () => { const x = await boot({now:at(2026, 11, 9)}); makePlan(x, WB_D({})); x.setNow(at(2026, 11, 19)); x.$('S.fold = {}; S.ov = {}; S.log = []; save(); render()'); x.page('week'); return x; };
  const a = await wk2(); eq([a.$('todayIdx()'), a.$('S.wk')], [3, 2], 'heute Donnerstag in Woche 2');
  const P = a.$('S.plan.map(x => x && x.m > 0 ? x.m : 0)'), soll = P.reduce((q, x) => q + x, 0), past = [0, 1, 2].filter(i => P[i] > 0), fut = [4, 5, 6].filter(i => P[i] > 0);
  ok(past.length >= 2 && fut.length >= 1, 'zwei vergangene, ein kommender Trainingstag: ' + P);
  const ri = past[0], ci = fut[fut.length - 1], short = 20; /* ri kürzer gefahren, die übrigen vergangenen Tage verpasst, ci gestrichen */
  a.$(`S.actual = {${ri}:{sec:${(P[ri] - short) * 60}}}; S.plan[${ci}] = {...REST}; save(); render()`); a.page('week');
  const B = a.$('impBal()'), miss = past.filter(i => i !== ri).reduce((q, i) => q + P[i], 0), open = [3, 4, 5, 6].filter(i => i !== ci).reduce((q, i) => q + P[i], 0);
  eq(B.soll, soll, 'Soll'); eq(B.done, P[ri] - short, 'gefahren = Ist des kürzeren Tages'); eq(B.cut, P[ci], 'gestrichen'); eq(B.gap, short + miss, 'Lücke: kürzer gefahren + verpasste Tage');
  eq(B.lost, P[ci] + short + miss, 'fehlt'); eq(B.open, open, 'offen nur heute und kommende Tage'); eq(B.done + B.open + B.lost, soll, 'Summe = Soll');
  const c = wbCard(a); ok(c, 'Karte sichtbar'); ok(c.querySelector('button[aria-expanded]').innerText.includes(`−${wbHm(B.lost)} Std.`), 'Kopfzahl = −fehlt');
  const w = [...c.querySelectorAll('.wb-bar > span')].map(x => parseFloat(x.style.width)); eq(w.length, 3, 'alle drei Balkenteile'); near(w.reduce((q, x) => q + x, 0), 100, .05, 'zusammen 100 %');
  /* ohne Änderung der Planung, nur verpasste vergangene Tage: fehlt = diese Tage */
  const b = await wk2(); const B2 = b.$('impBal()'); eq(B2.lost, past.reduce((q, i) => q + P[i], 0), 'vergangene Tage ohne Fahrt fehlen'); eq(B2.cut, 0, 'nichts gestrichen');
  a.noErrors(); b.noErrors();
});

test('Ohne Haken (N1): vergangene Tage ohne Fahrt getrennt genannt, deutsch und englisch; Haken ändert weder lostMin noch den Ausgleich', async () => {
  const a = await boot({now:at(2026, 11, 9)}); makePlan(a, WB_D({endDate:'2027-01-17'})); a.setNow(at(2026, 11, 19)); a.$('S.fold = {imp:true, impA:true}; S.ov = {}; S.log = []; save(); render()');
  const P = a.$('S.plan.map(x => x && x.m > 0 ? x.m : 0)'), past = [0, 1, 2].filter(i => P[i] > 0), cut = [3, 4, 5, 6].filter(i => P[i] > 0 && !['long', 'sst', 'thr', 'vo2'].includes(a.$(`S.plan[${i}].t`)));
  ok(past.length >= 1 && cut.length >= 1, 'vergangene Trainingstage und kommende lockere Einheiten: ' + P + ' / ' + a.$('S.plan.map(x => x.t)'));
  a.$(`${cut.map(i => `S.plan[${i}] = {...REST}`).join('; ')}; save(); render()`); a.page('week'); ok(wbCard(a), 'Karte sichtbar: ' + JSON.stringify(a.$('impact()')));
  const r0 = a.$('impact()'), pl0 = a.$('JSON.stringify(impCmpPlan(impact()))'), B = a.$('impBal()'), unt = past.reduce((q, i) => q + P[i], 0), SDn = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  eq(r0.kc, 0, 'keine Schlüsseleinheit gestrichen'); ok(pl0 !== 'null', 'Ausgleich möglich'); eq([B.unt, B.untD], [unt, past], 'Anteil ohne Haken');
  const L = () => wbCard(a).querySelectorAll('ul > li')[0].innerText;
  eq(L(), `Fehlt: ${wbHm(B.lost)} Std., davon ${wbHm(unt)} ohne Haken (${past.map(i => SDn[i]).join(', ')}). Doch gefahren? In der Tageskarte abhaken.`, 'Punkt 1 mit Anteil ohne Haken, ohne Schlüsseleinheit');
  const lg = wbCard(a).querySelector('.wb-lgs').innerText; ok(lg.includes(`Fehlt ${wbHm(B.lost)}`), 'Legende bleibt „Fehlt“: ' + lg);
  await a.en(); a.page('week'); const EN = {Mo:'Mon', Di:'Tue', Mi:'Wed'};
  eq(L(), `Missing: ${wbHm(B.lost)} h, incl. ${wbHm(unt)} not ticked (${past.map(i => EN[SDn[i]]).join(', ')}). Did ride? Tick it in the day card.`, 'englisch');
  /* Haken nachgetragen: nur die Anzeige ändert sich, Ausgleich und lostMin nicht (Ausgleich hängt nie an „Fehlt“) */
  a.$(`S.lang = 'de'; ${past.map(i => `S.done[${i}] = true`).join('; ')}; save(); render()`); a.page('week');
  const r1 = a.$('impact()'); eq([r1.lostMin, r1.lostC, r1.comp], [r0.lostMin, r0.lostC, r0.comp], 'lostMin, lostC und Ausgleichsmenge unverändert');
  eq(a.$('JSON.stringify(impCmpPlan(impact()))'), pl0, 'Ausgleichsvorschlag unverändert'); eq(a.$('impBal().unt'), 0, 'nichts mehr ohne Haken');
  ok(!/ohne Haken|Doch gefahren/.test(L()) && !/\.\./.test(L()), 'ohne Haken-Satz und ohne doppelten Punkt: ' + L()); a.noErrors();
});

test('Gestrichene Schlüsseleinheit und Anteil ohne Haken in einem Satz (DE/EN)', async () => {
  const a = await boot({now:at(2026, 11, 9)}); makePlan(a, WB_D({})); a.setNow(at(2026, 11, 19)); a.$('S.fold = {imp:true, impA:true}; S.ov = {}; S.log = []; save(); render()');
  const lr = a.$("S.plan.findIndex(x => x && x.t === 'long')"); ok(lr > 3, 'Long Ride nach heute: ' + lr);
  a.$(`S.plan[${lr}] = {...REST}; save(); render()`); a.page('week'); const B = a.$('impBal()'); ok(B.unt > 0, 'Anteil ohne Haken');
  const L = () => wbCard(a).querySelectorAll('ul > li')[0].innerText, d = B.untD.map(i => ['Mo', 'Di', 'Mi'][i]).join(', ');
  eq(L(), `Fehlt: ${wbHm(B.lost)} Std., davon der Long Ride (Schlüsseleinheit) und ${wbHm(B.unt)} ohne Haken (${d}). Doch gefahren? In der Tageskarte abhaken. Harte Einheiten holst du nicht nach.`, 'deutsch');
  await a.en(); a.page('week'); ok(L().startsWith(`Missing: ${wbHm(B.lost)} h incl. the long ride (key session) and ${wbHm(B.unt)} not ticked (`) && /Did ride\? Tick it in the day card\. Hard sessions aren't made up\.$/.test(L()), 'englisch: ' + L()); a.noErrors();
});

test('Heute nur Pendel-Hinweg ohne Haken: der Rest ist offen, nicht „Fehlt“', async () => {
  const a = await wbApp({commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30}); const x = a.$('S.plan[1]');
  ok(x && x.parts && x.parts.length === 2, 'heute Pendeln mit Hin- und Rückweg'); const leg = x.parts[0].m;
  const B0 = a.$('impBal()'); a.$(`S.actual = {1:{sec:${leg * 60}, tss:20, ids:['hin']}}; save(); render()`); a.page('week'); const B = a.$('impBal()');
  ok(!a.$('S.done[1]'), 'ohne Haken'); eq(B.lost, B0.lost, 'Fehlt unverändert'); eq(B.done, leg, 'Hinweg gefahren'); eq(B.open, x.m - leg, 'Rückweg offen');
  eq(B.done + B.open + B.lost, B.soll, 'Summe = Soll'); ok(wbCard(a).querySelector('.wb-lgs').innerText.includes(`Offen ${wbHm(x.m - leg)}`), 'Legende offen'); a.noErrors();
});

test('Kopf ohne Balken: „120 Min. weniger in Woche X“; Schlüsseleinheit auch bei mehr Umfang (lost < 0) behalten', async () => {
  const a = await wbApp(); a.$('impBal = () => null; render()'); a.page('week'); const r = a.$('impact()');
  ok(wbCard(a).innerText.includes(`${r.lostMin} Min. weniger in Woche ${r.W.join(', ')}`), 'ohne Balken: ' + wbCard(a).innerText);
  await a.en(); a.page('week'); ok(wbCard(a).innerText.includes(`${r.lostMin} min less in week ${r.W.join(', ')}`), 'englisch: ' + wbCard(a).innerText); a.noErrors();
  /* Long Ride wird zur längeren Grundlage: mehr Umfang, aber die Schlüsseleinheit fehlt */
  const b = await wbApp({}, {cut:false}); const lr = b.$("S.plan.findIndex(x => x && x.t === 'long')"); ok(lr > 1, 'Long Ride in der Woche');
  b.$(`S.plan[${lr}] = {...S.plan[${lr}], t:'base', n:'Grundlage Z2', m:S.plan[${lr}].m + 120}; S.fold = {imp:true}; save(); render()`); b.page('week');
  const q = b.$('impact()'); ok(q && q.lost < 0 && q.kc === 1, 'mehr Umfang, 1 Schlüsseleinheit fehlt: ' + JSON.stringify(q && {lost:q.lost, kc:q.kc}));
  let t = wbCard(b).innerText; ok(/Es fehlt der Long Ride \(Schlüsseleinheit\)\. Harte Einheiten holst du nicht nach\./.test(t), 'Schlüsseleinheit bleibt im ersten Punkt: ' + t);
  ok(/Mehr Umfang als geplant\. Das hilft/.test(t), 'Hinweis zu mehr Umfang'); ok(/1 Schlüsseleinheit fehlt · Ziel bleibt erreichbar/.test(t), 'Zeile mit Balken: ' + t);
  b.$('impBal = () => null; render()'); b.page('week'); t = wbCard(b).innerText; ok(/1 Schlüsseleinheit fehlt · mehr Umfang als geplant\n/.test(t), 'ohne Balken: Schlüsseleinheit vor mehr Umfang: ' + t);
  await b.en(); b.page('week'); t = wbCard(b).innerText; ok(/1 key session missing · more volume than planned/.test(t) && /The long ride \(key session\) is missing\./.test(t), 'englisch: ' + t); b.noErrors();
});

test('Ziel je Zielart (W3), Krankheit „Ziel später prüfen“, Müdigkeit „Heute erst erholen – Ausgleich später“', async () => {
  const a = await wbApp(); const z = (g, sick, lvl = 'high') => a.$(`(() => { Object.assign(S.p, ${JSON.stringify(g)}); return impZiel({lvl:'${lvl}', lost:50}, ${sick}); })()`);
  eq(z({goal:'event', targetTime:'5:30'}, false), 'Zielzeit jetzt sehr ehrgeizig'); eq(z({goal:'ftp', ftp:230, ftpTarget:260}, false), 'Ziel-FTP jetzt sehr ehrgeizig');
  eq(z({goal:'fit', targetTime:''}, false), 'Zeitraum eher knapp'); eq(z({goal:'ftp', ftp:230, ftpTarget:260}, true), 'Ziel später prüfen'); eq(z({goal:'ftp'}, false, 'mid'), 'Ziel bleibt erreichbar');
  await a.en(); for (const [d, e] of [['Zielzeit jetzt sehr ehrgeizig', 'Target time now very ambitious'], ['Ziel-FTP jetzt sehr ehrgeizig', 'Target FTP now very ambitious'], ['Zeitraum eher knapp', 'Timeframe rather tight'], ['Ziel später prüfen', 'Review goal later'], ['Ziel bleibt erreichbar', 'Goal still within reach'], ['Heute erst erholen – Ausgleich später', 'Recover first – make-up later']]) eq(a.w.trText(d), e, d);
  const b = await wbApp(); b.$("impCmpPlan = r => { impWhy = 'ctx'; return null; }; render()"); b.page('week'); ok(/Heute erst erholen – Ausgleich später · /.test(wbCard(b).innerText), 'Müdigkeit: ' + wbCard(b).innerText);
  a.noErrors(); b.noErrors();
});

test('Reihenfolge (F70): Tage, Tageskarte, Wochenbilanz, Details zur Woche; Karte „Woche planen“ entfällt; Details zu; kein Satz zu freien Tagen; .fit-Link am Ende', async () => {
  const a = await wbApp(); const d = wbDoc(a), i = d.getElementById('fx-imp'), wkd = d.getElementById('fx-wkd'), wkt = d.getElementById('fx-wkt'), det = d.querySelector('details.wksum');
  ok(i && det, 'beide da'); ok(!d.getElementById('fx-wp') && !d.getElementById('fx-woplan') && !/Woche planen/.test(a.voll()), 'Karte „Woche planen“ entfällt');
  /* F70: Die Tage stehen mit der Tageskarte ganz oben, die Zeile „Geplant … von …“ als erste Zeile in den Details zur Woche */
  const vor = (x, y) => !!(x.compareDocumentPosition(y) & a.w.Node.DOCUMENT_POSITION_FOLLOWING);
  ok(vor(wkd, wkt) && vor(wkt, i) && vor(i, det), 'Tage, Tageskarte, Bilanz, Details zur Woche');
  const t = a.text(), z1 = q => q.querySelector('details.wksum p').textContent; ok(/^Geplant \d+:\d\d von \d+:\d\d Std\. · TSS ~\d+$/.test(z1(d)), 'Geplant von verfügbar in einer Zeile: ' + z1(d));
  ok(!/geplant von|verfügbar|freie Tage|freien Tag\. Erholung/.test(t), 'alter Kopf und Satz zu freien Tagen entfallen');
  ok(det && !det.open, 'Details zu'); ok(/Zeit nach Belastungsbereich/.test(det.textContent), 'Belastungsbereiche in den Details');
  const sm = det.querySelector('summary'); ok(sm.getBoundingClientRect().height >= 44, 'Tippfläche Details ≥ 44');
  const fb = d.querySelector('button[onclick^="fwExport("]'); ok(fb && /Ganze Woche als \.fit-Paket/.test(fb.textContent), '.fit-Link');
  ok(!wkd.contains(fb) && (wkd.compareDocumentPosition(fb) & a.w.Node.DOCUMENT_POSITION_FOLLOWING), 'Link nach der Tagesliste');
  ok(fb.getBoundingClientRect().height >= 44, 'Tippfläche Link ≥ 44');
  await a.en(); const e = a.page('week'); ok(/^Planned \d+:\d\d of \d+:\d\d h · TSS ~\d+$/.test(z1(wbDoc(a))) && /Week details/.test(e), 'englisch: ' + e.slice(0, 300));
  ok(wbDoc(a).getElementById('fx-imp').compareDocumentPosition(wbDoc(a).querySelector('details.wksum')) & a.w.Node.DOCUMENT_POSITION_FOLLOWING, 'englisch: gleiche Reihenfolge'); a.noErrors();
});

test('Zusatzfahrt: in der Wochenbilanz statt eigenem Kasten, wenn die Karte sichtbar ist; sonst Kasten fx-rd wie bisher', async () => {
  const a = await wbApp(); const d = wbDoc(a); ok(a.$('rdExtraUi(S.p, S.wk, S.plan, true)'), 'Zusatzfahrt möglich');
  const R = d.querySelectorAll('[id="fx-rd"]'); eq(R.length, 1, 'genau ein fx-rd'); ok(wbCard(a).contains(R[0]), 'in der Wochenbilanz'); ok(!d.querySelector('.panel#fx-rd'), 'kein eigener Kasten');
  ok(/^Lockere Zusatzfahrt am (Mo|Di|Mi|Do|Fr|Sa|So) \(freiwillig\)/.test(R[0].innerText) && !/Ein freier Tag ist genauso wertvoll/.test(R[0].innerText), R[0].innerText);
  const btn = R[0].querySelector('button'); ok(btn.getBoundingClientRect().height >= 44, 'Knopf ≥ 44'); btn.click(); await a.tick(5);
  ok(a.$('rdAsk') != null && wbCard(a).contains(wbDoc(a).getElementById('fx-rd')), 'Rückfrage in der Karte');
  a.$('rdAsk = null; render()'); await a.en(); a.page('week'); const e = wbDoc(a).getElementById('fx-rd').innerText; ok(/^Optional easy ride on (Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*$/.test(e) && !/Zusatzfahrt|freiwillig|einplanen|Ein freier Tag/.test(e), 'englisch: ' + e); a.noErrors();
  /* ohne Abweichung: eigener Kasten wie bisher */
  const b = await boot(); makePlan(b, {goal:'event', eventName:'Testrennen', eventDate:'2027-03-20', ftp:250, hours:8}); b.page('week');
  ok(!wbCard(b), 'keine Bilanz'); const p = wbDoc(b).querySelector('.panel#fx-rd'); ok(p && /Lockere Zusatzfahrt am (Mo|Di|Mi|Do|Fr|Sa|So) \(freiwillig\)/.test(p.innerText), 'Kasten fx-rd mit Zusatzfahrt (gleicher Baustein rdExtraUi)');
  eq(p.querySelector('button').outerHTML.replace(/ style="[^"]*"/g, ''), wbDoc(b).createRange().createContextualFragment(b.$('rdExtraUi(S.p, S.wk, S.plan, true)')).querySelector('button').outerHTML.replace(/ style="[^"]*"/g, ''), 'gleicher Knopf wie rdExtraUi');
  ok(!/freie Tage|freien Tag\. Erholung/.test(p.innerText), 'ohne Satz zu freien Tagen');
  b.noErrors();
});

test('Hinweis „Wusstest du schon?“ zur Zusatzfahrt (dykRd) klappt die Wochenbilanz auf und markiert fx-rd; ohne Karte den Kasten', async () => {
  const a = await wbApp(); a.$('S.fold = {impA:false, imp:false}; save(); render()'); a.page('week'); ok(!wbDoc(a).getElementById('fx-rd'), 'zugeklappt: Zusatzfahrt verborgen');
  const t = a.$("DYK.find(x => x[3] === 'dykRd()')"); ok(t, 'Hinweis vorhanden'); a.page(null); a.$('dykGo("dykRd()")'); await a.tick(150);
  eq(a.$('pg'), 'week'); ok(a.$('S.fold.impA'), 'aufgeklappt'); const r = wbDoc(a).getElementById('fx-rd'); ok(r && wbCard(a).contains(r), 'fx-rd in der Karte');
  ok(r.classList.contains('dyk-hit'), 'fx-rd markiert');
  const b = await boot(); makePlan(b, {goal:'event', eventName:'Testrennen', eventDate:'2027-03-20', ftp:250, hours:8}); b.page(null); b.$('dykGo("dykRd()")'); await b.tick(150);
  const p = wbDoc(b).querySelector('.panel#fx-rd'); ok(p && p.classList.contains('dyk-hit'), 'ohne Bilanz: Kasten markiert');
  /* Hinweis zur Wochenbilanz (impDyk) führt ebenfalls zur Karte */
  const c = await wbApp(); c.$('S.fold = {impA:false}; save()'); c.page(null); c.$('dykGo("impDyk()")'); await c.tick(150);
  eq(wbDoc(c).querySelector('#fx-imp button[aria-expanded]').getAttribute('aria-expanded'), 'true', 'impDyk klappt auf'); ok(wbCard(c).classList.contains('dyk-hit'), 'fx-imp markiert');
  eq(c.$("DYK.find(x => x[0] === 'impcmp')[2]"), 'Wochenbilanz ansehen', 'Knopftext');
  /* keine Zusatzfahrt möglich: dykRd klappt die Wochenbilanz nicht auf */
  const e = await wbApp(); e.$('rdExtraOk = () => false; S.fold = {impA:false, imp:false}; save(); render()'); eq(e.$('rdExtraUi(S.p, S.wk, S.plan, true)'), '', 'keine Zusatzfahrt');
  e.page(null); e.$('dykGo("dykRd()")'); await e.tick(150); eq(e.$('pg'), 'week'); eq([e.$('S.fold.impA'), e.$('S.fold.imp')], [false, false], 'Karte bleibt zu');
  a.noErrors(); b.noErrors(); c.noErrors(); e.noErrors();
});

test('Durchstreichen nur bei echter Änderung: gleicher Name nein, Namenszusatz nein, anderer Name ja, Dauer als „alt → neu“', async () => {
  const a = await wbApp({}, {cut:false}); const b = a.$('S.plan[3]'); ok(b.m === 120, 'Donnerstag 2 Std.');
  const set = u => { a.$(`S.plan[3] = {...${JSON.stringify(b)}, ...${JSON.stringify(u)}, adapted:true, orig:${JSON.stringify(b)}, feel:'tired'}`); return wbHead(a, 3); };
  const nameS = h => h.querySelector('.hd.block s'), durS = h => h.querySelector('.shrink-0.text-right s');
  let h = set({}); ok(!nameS(h) && !durS(h), 'unverändert: nichts durchgestrichen');
  h = set({m:90}); ok(!nameS(h), 'gleicher Name: nicht durchgestrichen'); ok(durS(h) && durS(h).textContent === '2 Std.' && /→/.test(durS(h).parentNode.textContent), 'Dauer alt →');
  ok(/1:30 Std\./.test(h.querySelector('.shrink-0.text-right').innerText), 'neue Dauer');
  h = set({n:b.n + ' (kürzer)', m:90}); ok(!nameS(h), 'Namenszusatz: nicht durchgestrichen'); ok(h.innerText.includes(b.n + ' (kürzer)'), 'neuer Name steht'); ok(durS(h), 'Dauer alt → neu');
  h = set({n:'Erholung locker', m:45}); ok(nameS(h) && nameS(h).textContent === b.n, 'anderer Name: alter Name durchgestrichen'); eq(durS(h).textContent, '2 Std.', 'alte Dauer');
  h = set({n:'Erholung locker'}); ok(nameS(h) && !durS(h), 'nur Name geändert: keine Dauerzeile');
  /* Ruhetag bleibt Ruhetag (z. B. Befinden an einem freien Tag): nichts durchgestrichen */
  a.$("S.plan[0] = {...REST, adapted:true, orig:{...REST}, feel:'tired'}"); h = wbHead(a, 0); ok(!h.querySelector('s'), 'Ruhetag → Ruhetag ohne Durchstreichen: ' + h.innerHTML.slice(0, 200));
  /* frei → Einheit: „frei →“ */
  a.$(`S.plan[0] = {...${JSON.stringify(b)}, m:45, adapted:true, orig:{...REST}}`); h = wbHead(a, 0); eq(durS(h) && durS(h).textContent, 'frei', 'frei →');
  /* echtes Befinden über die App (Erkältung am heutigen Sweet Spot): Einheit wird anders, alter Name durchgestrichen */
  const c = await wbApp({}, {cut:false}); const o = c.$('S.plan[1]'); c.w.feelDay(1, 'neck'); const y = c.$('S.plan[1]'); h = wbHead(c, 1);
  if (y.n !== o.n && !y.n.startsWith(o.n)) ok(nameS(h) && nameS(h).textContent === o.n, 'feelDay: alter Name durchgestrichen'); else ok(!nameS(h), 'feelDay: gleicher Name');
  if (y.m !== o.m) ok(durS(h), 'feelDay: Dauer alt → neu'); else ok(!durS(h), 'feelDay: gleiche Dauer');
  await c.en(); c.page('week'); c.tag(1); const he = wbDoc(c).querySelector('#fx-wkt > div.panel button'); ok(!/Std\.|frei|Nach Befinden|Heute/.test(he.innerText) && /By feel/.test(he.innerText), 'englisch: ' + he.innerText);
  if (y.m !== o.m) ok(he.querySelector('.shrink-0.text-right s'), 'englisch: Dauer alt → neu'); a.noErrors(); c.noErrors();
});

test('Etiketten: höchstens 2 im Kopf in fester Rangfolge (W5), übrige in der geöffneten Karte; „verschoben“ nur einmal', async () => {
  const a = await wbApp({}, {cut:false}); const t = a.$('todayIdx()'); eq(t, 1, 'heute Dienstag'); const b = a.$(`S.plan[${t}]`);
  a.$(`S.plan[${t}] = {...${JSON.stringify(b)}, adapted:true, feel:'tired', orig:${JSON.stringify(b)}, moved:true, from:0, varOf:'x'}; S.actual = {${t}:{sec:1800}}; save()`);
  let h = wbHead(a, t); eq(wbBadges(h), ['Heute', 'Befinden'], 'Kopf: Heute und Anpassung (F49: Kurzform)');
  a.page('week'); a.w.tog(t); let card = wbDoc(a).querySelector('#fx-wkt > div.panel'); const more = card.querySelector('.border-t').innerText;
  ok(/verschoben von Mo/.test(more) && /Variante/.test(more) && /gefahren/.test(more), 'übrige Etiketten in der geöffneten Karte: ' + more.slice(0, 200));
  eq((card.innerText.match(/verschoben/g) || []).length, 1, '„verschoben von Mo“ ersetzt „verschoben“: ' + card.innerText.slice(0, 200)); a.w.tog(t);
  /* nicht heute: Anpassung zuerst, dann der Rest */
  a.$(`S.plan[3] = {...S.plan[3], adapted:true, orig:{...S.plan[3]}, fu:0, moved:true, from:2, varOf:'y'}`); h = wbHead(a, 3); eq(wbBadges(h), ['Schontag', 'verschoben von Mi'], 'Kopf: Anpassung, dann verschoben');
  a.$("S.plan[4] = {...S.plan[4], feel:'sick', adapted:true, orig:{...S.plan[4]}, ...REST}"); h = wbHead(a, 4); eq(wbBadges(h)[0], 'Krank', 'Krank als Anpassung');
  /* gekürzt vor verschoben, verschoben vor Variante, sanfter Einstieg vor gefahren */
  a.$(`S.plan[5] = {...S.plan[5], cut:true, moved:true, from:2, varOf:'z'}`); eq(wbBadges(wbHead(a, 5)), ['gekürzt', 'verschoben von Mi'], 'gekürzt, dann verschoben');
  a.$(`S.plan[6] = {...S.plan[6], varOf:'z', soft:true}`); eq(wbBadges(wbHead(a, 6)), ['sanfter Einstieg', 'Variante'], 'sanfter Einstieg, dann Variante');
  a.$(`S.plan[0] = {...S.plan[0], m:S.plan[0].m || 45, blocked:true}; S.actual = {0:{sec:1200}}`); eq(wbBadges(wbHead(a, 0)), ['gesperrt', 'gefahren'], 'gesperrt, dann gefahren');
  /* „verschoben“ ohne Herkunft (vergangene Woche o. Ä.) bleibt einmal */
  a.$(`S.plan[2] = {...S.plan[2], moved:true}`); eq(wbBadges(wbHead(a, 2)).filter(x => /verschoben/.test(x)).length, 1, 'verschoben ohne Herkunft einmal');
  for (const i of [0, 1, 2, 3, 4, 5, 6]) ok(wbBadges(wbHead(a, i)).length <= 2, 'Tag ' + i + ' höchstens 2');
  /* kurzer Wochentag bei zwei Etiketten, sonst ausgeschrieben */
  eq(wbHead(a, 3).querySelector('.dbadges > span').textContent, 'Do', 'zwei Etiketten: „Do“'); a.$('S.plan[3] = {...S.plan[3], moved:false, varOf:null}');
  eq(wbHead(a, 3).querySelector('.dbadges > span').textContent, 'Donnerstag', 'ein Etikett: „Donnerstag“'); a.noErrors();
});

test('Etiketten bei 375 pt in einer Zeile: längste Paare mit „Heute“, deutsch und englisch; Kopfzeile der Wochenbilanz einzeilig', async () => {
  const a = await wbApp({}, {cut:false}); const t = a.$('todayIdx()'), b = a.$(`S.plan[${t}]`);
  const C = [[`feel:'tired'`, ['Heute', 'Befinden'], ['Today', 'By feel']], [`fu:0`, ['Heute', 'Schontag'], ['Today', 'Easy day']], [`moved:true, from:2`, ['Heute', 'verschoben von Mi'], ['Today', 'moved from Wed']]];
  const f = a.f, w0 = f.style.width;
  try {
    for (const en of [false, true]) {
      if (en) await a.en();
      for (const [u, de, eng] of C) {
        a.$(`S.plan[${t}] = {...${JSON.stringify(b)}, ${/moved/.test(u) ? '' : 'adapted:true, orig:' + JSON.stringify(b) + ', '}${u}}; save(); render()`); a.page('week');
        f.style.width = '375px'; f.parentNode.style.width = '375px'; await a.tick(60);
        const L = en ? eng : de, card = (a.tag(t), wbDoc(a).querySelector('#fx-wkt > div.panel')), row = card.querySelector('.dbadges'), B = [...row.querySelectorAll(':scope > b')];
        eq(B.map(x => x.textContent), L, 'Etiketten'); const cy = x => { const r = x.getBoundingClientRect(); return (r.top + r.bottom) / 2; }; near(cy(B[0]), cy(B[1]), 1, L.join(' + ') + ': eine Zeile');
        ok(B.every(x => x.getBoundingClientRect().height < 24), L.join(' + ') + ': kein Umbruch im Etikett'); ok(row.scrollWidth <= row.clientWidth + 1, L.join(' + ') + ': passt in die Zeile');
        ok(B.every(x => x.scrollWidth <= x.clientWidth + 1), L.join(' + ') + ': ohne Kürzung bei 375 pt'); eq(B[1].getAttribute('title'), L[1], L.join(' + ') + ': title = voller Text');
        eq(a.w.getComputedStyle(row).flexWrap, 'nowrap', 'kein Umbruch der Kopfzeile');
        f.style.width = w0; f.parentNode.style.width = '';
      }
    }
  } finally { f.style.width = w0; if (f.parentNode) f.parentNode.style.width = ''; }
  eq(a.w.trText('Nach Befinden'), 'By feel', 'englischer Text'); a.noErrors();
  /* Kopfzeile der Wochenbilanz (deutsch und englisch) bei 375 pt einzeilig */
  for (const [en, re] of [[false, /^Ausgleich in Woche \d+ · Ziel bleibt erreichbar$/], [true, /^Make-up in week \d+ · Goal still within reach$/]]) {
    const c = await wbApp(); if (en) await c.en(); c.page('week'); c.f.style.width = '375px'; c.f.parentNode.style.width = '375px'; await c.tick(60);
    try {
      const ln = [...wbCard(c).querySelectorAll('p.font-semibold')].find(p => / · /.test(p.innerText)); ok(ln && re.test(ln.innerText), 'Zeile: ' + (ln && ln.innerText));
      ok(ln.getBoundingClientRect().height < 2 * parseFloat(c.w.getComputedStyle(ln).lineHeight), (en ? 'englisch' : 'deutsch') + ': eine Zeile bei 375 pt');
    } finally { c.f.style.width = ''; c.f.parentNode.style.width = ''; }
    c.noErrors();
  }
});

test('Faustwert-Hinweis im dunklen gelben Kasten mit Kontrast ≥ 4,5:1 (hell und dunkel)', async () => {
  const lum = c => { const v = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(x => +x / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  for (const th of ['light', 'dark']) {
    const a = await wbApp(); a.$(`S.theme = '${th}'; S.fold = {impA:true}; save(); render()`); a.page('week');
    const p = [...wbCard(a).querySelectorAll('p')].find(x => /Faustwerte, keine Prognose/.test(x.textContent)), box = p.parentNode, cs = a.w.getComputedStyle(p);
    eq(a.$('impact().lvl'), 'mid', 'gelber Kasten'); eq(cs.opacity, '1', 'nicht abgeschwächt');
    const L1 = lum(cs.color), L2 = lum(a.w.getComputedStyle(box).backgroundColor), r = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
    ok(r >= 4.5, `${th}: Kontrast ${r.toFixed(2)}`); a.noErrors();
  }
});

test('Pendeln: kleines Symbol neben der Dauer mit aria-label und title statt Etikett; englisch übersetzt', async () => {
  const a = await boot({now:WB_TUE}); makePlan(a, WB_D({commuter:true, commute:[false, false, true, false, true, false, false], commuteMin:30, hours:8}));
  const i = a.$('S.plan.findIndex(x => x && x.parts)'); ok(i >= 0, 'Pendeltag mit Hin- und Rückweg'); a.page('week'); a.tag(i);
  const card = wbDoc(a).querySelector('#fx-wkt > div.panel'), ic = card.querySelector('button [role="img"][aria-label="Hin- und Rückweg"]');
  ok(ic && ic.getAttribute('title') === 'Hin- und Rückweg' && ic.querySelector('svg'), 'Symbol mit aria-label und title');
  ok(ic.closest('.shrink-0.text-right'), 'neben der Dauer'); ok(![...card.querySelectorAll('b')].some(b => /Hin- und Rückweg/.test(b.textContent)), 'kein Etikett mehr');
  await a.en(); a.page('week'); a.tag(i); const e = wbDoc(a).querySelector('#fx-wkt > div.panel').querySelector('button [role="img"]');
  eq([e.getAttribute('aria-label'), e.getAttribute('title')], ['There and back', 'There and back'], 'englisch'); a.noErrors();
});

test('Rückgängig nach dem Einplanen aus der offenen Wochenbilanz: voriger Stand, Karte wieder offen mit Knopf', async () => {
  const a = await wbApp(); const ov0 = a.$('JSON.stringify(S.ov)'); wbDoc(a).querySelector('#fx-imp button[onclick="impCmpGo()"]').click(); await a.tick(5);
  const t = wbDoc(a).querySelector('#fx-imp button[onclick="impCmpGo(true)"]'); if (t) { t.click(); await a.tick(5); }
  ok(a.$('impOps().length') > 0, 'eingeplant'); ok(/Ausgleich in Woche \d+ eingeplant/.test(wbCard(a).innerText), 'Zeile: eingeplant');
  const v = await a.$('bkGet(bkUndo.k)'); a.w.bkWriteRaw(v); const b = await boot({now:WB_TUE, store:a.store()}); b.page('week');
  eq(b.$('JSON.stringify(S.ov)'), ov0, 'Speicher wie vorher'); eq(wbDoc(b).querySelector('#fx-imp button[aria-expanded]').getAttribute('aria-expanded'), 'true', 'offen');
  ok(wbDoc(b).querySelector('#fx-imp button[onclick="impCmpGo()"]'), 'Knopf wieder da'); a.noErrors(); b.noErrors();
});
