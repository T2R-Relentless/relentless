/* Englische Oberfläche: Wörterbuch, Platzhalter, Musterregeln, Einzahl, fehlende Übersetzungen */
R.file = 'i18n';

test('Sätze mit Zahlen, Daten und Namen', async () => {
  const a = await boot(); await a.w.i18nLoad(); a.$("S.lang = 'en'"); const t = a.w.trText;
  eq(t('2 Flaschen Sportgetränk · 1 Gel · 1 Riegel'), '2 bottles of sports drink · 1 gel · 1 bar');
  eq(t('3 Flaschen Sportgetränk · 2 Gels · 2 Riegel'), '3 bottles of sports drink · 2 gels · 2 bars');
  eq(t('Heute: Grundlage mit Fahrtechnik, 2 Std.'), 'Today: Endurance with skills, 2 h');
  eq(t('Dein Ziel läuft bis 03.02.2027.'), 'Your goal runs until 03/02/2027.');
  eq(t('Tage bis Testrennen'), 'Days until Testrennen');
});

test('Einzahl-Regel trifft nur die Zahl 1', async () => {
  const a = await boot(), s = a.$('iSing');
  eq(s('1 bars'), '1 bar'); eq(s('21 bars'), '21 bars'); eq(s('1.1 bars'), '1.1 bars'); eq(s('(1 gels)'), '(1 gel)'); eq(s('11 bottles'), '11 bottles');
});

test('Deutsch bleibt unverändert', async () => {
  const a = await boot(); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-03-20'});
  ok(/Als erledigt markieren/.test(a.page(null)), 'deutscher Text');
});

test('Keine fehlenden Übersetzungen auf den Seiten der Szenarien', async () => {
  const miss = new Map();
  for (const sc of SCEN) {
    const a = await boot(); makePlan(a, sc.d, sc.subs); a.w.__iMiss = new Map(); await a.en();
    for (const k of [null, ...PAGES]) a.page(k);
    a.w.__iMiss.forEach((v, k) => miss.set(k, sc.id + ': ' + v));
  }
  /* Bekannte Lücken stehen im Vergleichsstand. Neue Lücken lassen den Test scheitern. */
  await snap('i18n', 'fehlend', [...miss.keys()].sort());
});

test('F49: Schontag-Pendeln, Bereich „Unterwegs“, Hinweis und Übungs-Chip auf Englisch', async () => {
  const a = await boot(); await a.w.i18nLoad(); a.$("S.lang = 'en'"); const t = a.w.trText;
  eq(t('Nach der Fahrt 10 Min. · Übungen'), 'After the ride 10 min · exercises');
  eq(t('Heute bitte nicht mit dem Rad zur Arbeit. Nimm Bahn, Auto oder lass dich bringen.'), "Please don't ride to work today. Take the train or car, or get a lift.");
  eq(t('Schontag nach Krankheit. Fahr heute wenn möglich mit Bahn oder Auto zur Arbeit. Musst du radeln, wähle ‚Doch pendeln‘.'), 'Easy day after illness. If you can, take the train or car to work today. If you have to ride, choose ‘Commute after all’.');
  eq(t('Sehr locker im kleinen Gang, Puls unter 60 % der maximalen Herzfrequenz. Kein Tempo, keine Anstiege drücken.'), "Very easy in a small gear, heart rate below 60 % of maximum. No pace, don't push the climbs.");
  eq(t('Dein Arbeitsweg ist länger als ein Schontag (höchstens 45 Min.). Fahr deshalb so locker wie möglich. Fühlst du dich unterwegs schlechter, nimm für den Rückweg Bahn oder Auto.'), 'Your commute is longer than an easy day (45 min max). Ride as easily as you can. If you feel worse on the way, take the train or car home.');
  eq(t('Nur wenn du seit 24 Stunden fieberfrei bist. Bei Fieber, Schmerzen in der Brust, Atemnot oder Herzstolpern nicht fahren und ärztlich abklären lassen.'), "Only if you've been fever-free for 24 hours. With fever, chest pain, shortness of breath or palpitations, don't ride and see a doctor.");
  eq(t('Arbeitsweg locker'), 'Easy commute'); eq(t('2 × 55 Min.'), '2 × 55 min');
  eq(t('Arbeitsweg locker, 2 × 55 Min.: Wasser reicht. Wichtig sind ein ordentliches Frühstück und Mittagessen, damit du auf dem Heimweg nicht leer bist.'), "Easy commute, 2 × 55 min: water is enough. Have a proper breakfast and lunch so you're not empty on the way home.");
  eq(t('Bist du doch geradelt, tippe vorher auf ‚Doch pendeln‘, damit die Belastung stimmt.'), 'If you did ride, tap ‘Commute after all’ first so your load is right.'); eq(t('Befinden'), 'Wellbeing');
  const d = a.$("DYK.find(x => x[0] === 'rzwp')"); eq(t(d[1]), "You add trips right in the week view under “Week details”. There you see the week's trips, edit or delete them and add new ones."); eq(t(d[2]), "Go to this week's trips");
});

/* ---------- V292: Texte und englische Anzeige ---------- */
const V292_DE = /[äöüÄÖÜß]|Umfang|Kohlenhydrat|Sportgetränk|\bStd\b|\bMin\b|normal essen|Noch keine/;
test('V292 „Mein Event“ steht auf Englisch als „My event“, eigene und gespeicherte Namen bleiben', async () => {
  const a = await boot(); makePlan(a, {goal:'event', eventName:'', eventDate:'2027-07-10', dist:100, hm:1000}); const nm = () => a.$('JSON.stringify([S.p.eventName, S.pname, S.d.eventName])'), n0 = nm(); ok(/Mein Event/.test(n0), 'Vorgabename'); await a.en();
  const kn = x => { const w = x.w.document.createTreeWalker(x.w.document.getElementById('app'), 4), r = []; while (w.nextNode()) if (!w.currentNode.parentElement.closest('script,style,textarea')) r.push(w.currentNode.nodeValue.trim()); return r; }; let my = 0;
  for (const k of [null, ...PAGES]) { a.page(k); const L = kn(a); ok(!L.includes('Mein Event'), `Seite ${k}: noch deutsch`); my += L.filter(t => t === 'My event').length; }
  ok(my >= 3, 'englisch angezeigt: ' + my); eq(nm(), n0, 'gespeicherte Namen'); a.w.setLang('de'); ok(/Mein Event/.test(a.page(null)) && !/My event/.test(a.text()), 'zurück auf Deutsch');
  const b = await boot(); makePlan(b, {goal:'event', eventName:'Mein Event Süd', eventDate:'2027-07-10', dist:100, hm:1000}); await b.en(); ok(/Mein Event Süd/.test(b.page('event')), 'eigener Name bleibt, wie er ist'); a.noErrors(); b.noErrors();
});

test('V292 Neue Übersetzungen: Mobilität, Aufbauphase, Event-Ernährung (Zahlen bleiben)', async () => {
  const a = await boot(); await a.w.i18nLoad(); a.$("S.lang = 'en'"); const t = a.w.trText;
  for (const [de, zahl] of [['Mobilität und Stabilität (10 bis 20 Min.)?', ['10', '20']], ['Intervalle über der Schwelle und Sweet Spot, Umfang steigt', []], ['ca. 1:05 Std.: Ein Gel oder Sportgetränk reicht, am Vortag kohlenhydratreich essen.', ['1:05']],
    ['ca. 1:05 Std.: Ein Gel oder Sportgetränk reicht, normal essen wie an einem harten Trainingstag.', ['1:05']], ['ca. 2:05 Std.: 45 g Kohlenhydrate pro Stunde, normal essen wie an einem harten Trainingstag.', ['2:05', '45 g']]]) {
    const e = t(de); ok(e !== de && !V292_DE.test(e), 'Deutsch übrig: ' + e); zahl.forEach(z => ok(e.includes(z), `${z} fehlt: ${e}`)); }
  const b = await boot(); makePlan(b, {goal:'event', eventName:'Main race', eventDate:'2027-07-10', season:true, ftp:280, hours:8, dist:150, hm:1500}, [{name:'Crit', date:'2027-04-18', prio:'C', dist:20}, {name:'Sprint', date:'2027-05-09', prio:'B', dist:20}, {name:'Lap', date:'2027-06-06', prio:'C', dist:70}]);
  await b.en(); let g = 0; for (const k of ['ev-saison', 'ev-fuel', 'ev-subs', 'event', 'overview']) { b.page(k); const v = b.voll(); ok(!/Ein Gel oder|normal essen|Umfang steigt|am Vortag/.test(v), k + ': deutscher Text'); g += (v.match(/one gel or sports drink is enough|eat normally as on a hard/g) || []).length; } ok(g >= 2, 'Texte kommen auf den Seiten vor: ' + g);
  const c = await boot(); c.$("S = load(true); S.d = Object.assign(S.d, {goal:'event', mode:'full', eventDate:'2027-07-10'}); S.step = 3; render()"); ok(/Mobilität und Stabilität \(/.test(c.text())); await c.en(); await c.tick(50); c.$('render()'); ok(!/Mobilität und Stabilität/.test(c.text()) && /Mobility and stability \(/.test(c.text()), 'Schritt 3'); b.noErrors(); c.noErrors();
});

test('V292 Automatische Sicherungen: Grund und Anzahl der Pläne ganz auf Englisch, Einzahl und Mehrzahl, alte ohne Grund', async () => {
  const a = await boot(); makePlan(a, {goal:'fitness', endDate:'2027-02-03'}); await a.w.i18nLoad();
  a.$("bkList = [{k:'snap:x', at:Date.now(), why:'Tägliche Sicherung', n:1}, {k:'snap:y', at:Date.now(), why:'Tägliche Sicherung', n:2}, {k:'snap:z', at:Date.now(), n:1}]");
  const z = () => { const d = a.w.document.createElement('div'); d.innerHTML = a.$('bkLocalUi()'); a.w.i18nDom(d); return [...d.querySelectorAll('button')].filter(b => /bkAsk/.test(b.getAttribute('onclick') || '')).map(b => b.previousElementSibling.lastElementChild.textContent.replace(/\s+/g, ' ').trim()); };
  eq(z(), ['Tägliche Sicherung · 1 Plan', 'Tägliche Sicherung · 2 Pläne', '· 1 Plan'], 'Deutsch wie bisher'); a.$("S.lang = 'en'"); const e = z(); eq(e.length, 3); e.forEach(x => ok(!/Tägliche|Sicherung|Pläne|\bPlan\b/.test(x), 'Deutsch übrig: ' + x)); ok(/ · 1 plan$/.test(e[0]) && / · 2 plans$/.test(e[1]), e.join(' | ')); a.noErrors();
});

test('V292 Vorschau der Woche: kein doppelter Punkt hinter der Wochenzeit', async () => {
  const a = await boot(); for (const h of [4, 6, 8, 9.5]) { a.$(`S = load(true); S.d = Object.assign(S.d, {goal:'event', mode:'full', eventDate:'2027-07-10', hours:${h}}); S.step = 3; render()`); const m = a.voll().match(/Zusammen pro Woche: [^P]{0,24}/); ok(m, 'Zeile da'); ok(/(Std|Min)\.(?!\.)/.test(m[0]) && !/\.\./.test(m[0]), m[0]); } a.noErrors();
});

test('V292 Fortschritt, Rückblicke: „Noch keine Daten“ nur ganz ohne Daten, Fahrt im laufenden Monat und Archiv zählen, Englisch', async () => {
  const a = await boot(); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10', noPwr:true}); const zeile = () => a.$("[...document.querySelectorAll('#app button')].find(b => /Woche, Monat, Jahr|Week, month, year/i.test(b.textContent)).textContent"); a.page('state');
  eq(a.$('rcSub()'), 'Noch keine Daten'); ok(/Noch keine Daten/.test(zeile()), zeile());
  a.$("S.man = [{id:'m', n:'F', day:'2026-11-05', ts:'2026-11-05T08:00:00.000Z', km:30, sec:3600, hm:100}]"); ok(/Jahr/.test(a.$('rcSub()')) && !/Noch keine/.test(a.$('rcSub()')), 'laufender Monat: ' + a.$('rcSub()'));
  a.$("S.man = []; S.arch = [{id:'o', n:'F', d:'2026-10-05', km:30, sec:3600, hm:100}]"); eq(a.$('rcSub()').replace(/<[^>]*>/g, ''), 'Oktober · Jahr', 'Vormonat im Archiv');
  a.$('delete S.man; delete S.arch'); eq(a.$('rcSub()'), 'Noch keine Daten', 'Altdaten ohne Felder'); a.$('S.man = []; S.arch = []'); await a.en(); ok(/No data yet/.test(a.page('state')) && !/Noch keine Daten/.test(a.text()), 'Englisch'); a.noErrors();
});

test('V292 Vorlesetexte: auf Englisch kein „Mein Event“ in aria-label und title, gespeicherte und eigene Namen bleiben', async () => {
  const at = a => [...a.w.document.querySelectorAll('#app [aria-label], #app [title]')].flatMap(e => [e.getAttribute('aria-label'), e.getAttribute('title')]).filter(Boolean);
  const a = await boot(); makePlan(a, {goal:'event', eventName:'', eventDate:'2027-07-10', dist:100, hm:1000}); const nm = () => a.$('JSON.stringify([S.p.eventName, S.pname, S.d.eventName])'), n0 = nm(); await a.en(); let my = 0;
  for (const k of [null, ...PAGES]) { a.page(k); const L = at(a); eq(L.filter(t => /Mein Event/.test(t)), [], `Seite ${k}`); my += L.filter(t => /My event/.test(t)).length; }
  ok(my >= 2, 'englisch vorgelesen: ' + my); eq(nm(), n0, 'gespeicherte Namen'); a.w.setLang('de'); a.page('ev-saison'); ok(at(a).some(t => /Mein Event/.test(t)) && !at(a).some(t => /My event/.test(t)), 'Deutsch wie bisher');
  const b = await boot(); makePlan(b, {goal:'event', eventName:'Mein Event Süd', eventDate:'2027-07-10', dist:100, hm:1000}); await b.en(); b.page('ev-saison'); ok(at(b).some(t => /Mein Event Süd/.test(t)) && !at(b).some(t => /My event/.test(t)), 'eigener Name bleibt'); a.noErrors(); b.noErrors();
});
