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
