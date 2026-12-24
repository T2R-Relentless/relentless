/* F17, Ergänzung 12.11.2026: Plan-Check für die ganze Saison */
R.file = 'season-check';
const scPlan = (a, subs, d) => makePlan(a, {goal:'event', season:true, eventName:'Hauptrennen', eventDate:'2027-07-10', dist:150, hm:2000, targetTime:'5:00', ftp:280, weight:72, hours:8, ...(d || {})}, subs);
const SC3 = [{name:'Klassiker', date:'2027-05-16', prio:'A', dist:120, hm:1500}, {name:'Kriterium', date:'2027-06-12', prio:'C', dist:50, hm:200}];
const rides = a => a.$(`S.man = [${[-3, -2, -1].map(k => `{id:'r${-k}', day:iso(${k}), ts:iso(${k}) + 'T08:00:00.000Z', sec:5400, km:45, tss:70}`).join(',')}]; save()`);

test('Saison mit 3 Events: 3 Abschnitte plus Zusammenfassung, dieselben Werte wie Saisonübersicht und Formkurve', async () => {
  const a = await boot(); scPlan(a, SC3); rides(a);
  a.page('check'); const d = a.w.document, secs = [...d.querySelectorAll('details.sce')];
  eq(secs.length, 3, 'ein Abschnitt je Event'); ok(/Saison im Überblick/.test(a.text()), 'eingeklappt sichtbar'); const v = a.voll(); /* F81: Saisonteil ist eingeklappt */ ok(/FTP: heute 280 W/.test(v) && /Höchste Fitness/.test(v) && /verfügbar, .* geplant/.test(v), 'Zusammenfassung');
  ok(secs.find(s => /Klassiker/.test(s.textContent)).open, 'nächstes A-Event aufgeklappt'); ok(!secs.find(s => /Kriterium/.test(s.textContent)).open);
  const F = a.$('seasonForecast(S.p)'), R = a.$('vzRows()'); ok(R, 'Formkurve hat Daten');
  F.forEach(o => { const s = secs.find(x => x.dataset.ev === String(o.id)); ok(s, 'Abschnitt für ' + o.name); const t = s.textContent;
    ok(t.includes(a.$('hm2')(o.t) + ' Std.'), o.name + ': Zielzeit wie Saisonübersicht'); ok(t.includes('FTP ' + o.ftp + ' W'), o.name + ': FTP');
    const row = R.rows.find(r => r.day === o.date); eq(o.form, {ctl:Math.round(row.ctl), ctl0:Math.round(row.ctl0), tsb:Math.round(row.tsb)}, o.name + ': Form wie Formkurve'); ok(t.includes('Fitness ' + o.form.ctl0), o.name + ': Form im Plan-Check'); });
  const ev = a.page('ev-saison'); F.forEach(o => ok(ev.includes(a.$('hm2')(o.t) + ' Std.') && ev.includes('Fitness ' + o.form.ctl0), o.name + ': Saisonübersicht gleich'));
  a.noErrors();
});

test('Ohne Fahrten: Form aus den geplanten Einheiten, für jedes Event', async () => {
  const a = await boot(); scPlan(a, SC3); const F = a.$('seasonForecast(S.p)').filter(o => !o.past);
  ok(F.every(o => o.form && Number.isFinite(o.form.ctl)), 'jedes Event mit Form'); eq(a.$('formRows(S.p).src'), 'plan');
  a.page('check'); ok(/aus den geplanten Einheiten gerechnet/.test(a.voll()));
});

test('Maßnahme zeigt die Wirkung auf alle Events', async () => {
  const a = await boot(); scPlan(a, SC3, {hours:6}); a.$('scMeas = true'); a.page('check'); const t = a.text().replace(/\s+/g, ' ');
  const m = t.match(/7 statt 6 Std\. pro Woche Wirkung: ([^F]*)Für die ganze Saison/); ok(m, 'Maßnahme mit Wirkung'); ok(['Klassiker', 'Kriterium', 'Hauptrennen'].every(n => m[1].includes(n)), 'alle Events: ' + m[1]);
  ok(/Hauptrennen −\d+ Min\./.test(m[1]), 'mehr Stunden machen das Hauptevent schneller: ' + m[1]);
  const L = a.$("actImpact(S.p, ['setH', 7])"); eq(L.length, 3); ok(L.find(x => x.o.main).d < 0);
});

test('Zu dicht liegende Events werden markiert', async () => {
  const a = await boot(); scPlan(a, [...SC3, {name:'Rundfahrt', date:'2027-05-12', prio:'B', dist:90, hm:900}]);
  const c = a.$('seasonCheck(S.p)'); eq(c.close.map(x => [x.a.name, x.b.name, x.g]), [['Rundfahrt', 'Klassiker', 4]]);
  a.page('check'); ok(/Zu dicht: Rundfahrt \(B\) und Klassiker \(A\) liegen 4 Tage auseinander, empfohlen sind mindestens 7/.test(a.voll().replace(/\s+/g, ' ')));
  const b = await boot(); scPlan(b, SC3); eq(b.$('seasonCheck(S.p)').close, []); b.page('check'); ok(/genug Zeit zur Erholung/.test(b.voll()));
});

test('Ampel: mit Zielzeit nach der Zeit, sonst nach Form; Tapering nach Priorität', async () => {
  const a = await boot(); scPlan(a, [...SC3, {name:'Rundfahrt', date:'2027-04-18', prio:'B', dist:90, hm:900}], {targetTime:'3:00', tgtMan:true});
  const F = a.$('seasonCheck(S.p, planCheck(S.p, true))').F, m = F.find(o => o.main); eq(m.light, 'high'); ok(/Ziel gefährdet/.test(m.why)); /* F81: Urteil und Marke aus dem Plan-Check, die Form als zweiter Satz */
  eq(F.find(o => o.prio === 'C').light, 'na'); ok(['ok', 'mid'].includes(F.find(o => o.name === 'Klassiker').light));
  /* Tapering: A volles Tapering (Phase), B Aktivierung am Vortag, C ohne */
  const p = a.$('S.p'), ph = a.$('phases')(p), gw = a.$('genWeek'), dayOf = ds => { const n = a.$('absDay')(p, ds); return gw(p, Math.floor(n / 7) + 1)[n % 7]; }, prev = ds => a.$('addD')(ds, -1);
  ok(ph.some(x => x.key === 'taper' && x.ev && x.ev.name === 'Klassiker'), 'A: Tapering-Phase vor dem Klassiker');
  ok(/^Aktivierung vor/.test(dayOf(prev('2027-04-18')).n), 'B: Aktivierung am Vortag'); ok(!/Aktivierung|Locker vor|Mini-Tapering/.test(dayOf(prev('2027-06-12')).n || ''), 'C: kein Tapering');
  F.forEach(o => ok(o.taper && o.pace && o.t, o.name + ': Tapering, Pacing und Zielzeit'));
});

test('Plan-Check und Saisonprognose: gleiche Zielzeit und FTP für das Hauptevent', async () => {
  for (const d of [{}, {targetTime:'4:00', hours:6}, {draft:'pel'}, {dist:200, hm:3000, hours:5}]) {
    const a = await boot(); scPlan(a, SC3, d); const c = a.$('planCheck(S.p, true)'), m = a.$('seasonForecast(S.p)').find(o => o.main);
    eq(m.t, c.sc[0].t, 'Zielzeit ' + JSON.stringify(d)); eq(m.ftp, c.base.mid, 'FTP ' + JSON.stringify(d));
    a.page('check'); const t = a.text(); ok(t.includes('Erwartete Zielzeit mit deinem Plan: ' + a.$('hm2')(m.t)), 'Kopfzeile'); ok([...a.w.document.querySelectorAll('details.sce')].find(s => /Hauptrennen/.test(s.textContent)).textContent.includes(a.$('hm2')(m.t) + ' Std.'), 'Abschnitt');
  }
});

test('F81: Fitness am Start eines Events überall gleich, Form nicht verschoben, Urteile rechnen weiter mit dem Tageswert', async () => {
  for (const mit of [0, 1]) { const a = await boot(); scPlan(a, SC3); if (mit) rides(a); a.page('ev-saison');
    const R = a.$('formRows(S.p)').rows, F = a.$('seasonForecast(S.p)'), i = d => R.findIndex(r => r.day === d); R.slice(1).forEach((r, k) => { if (Math.abs(r.ctl0 - R[k].ctl) > 1e-9) throw new Error(r.day + ': Startwert ist der Wert des Vortags'); });
    F.forEach(o => { const v = R[i(o.date)]; eq(o.form.ctl0, Math.round(v.ctl0)); eq(o.form.tsb, Math.round(v.tsb), 'Form unverändert'); const n = 'Fitness ' + o.form.ctl0;
      ok([...a.w.document.querySelectorAll('.evcard')].find(c => c.dataset.ev === String(o.id)).textContent.includes(n), 'Event-Karte'); eq(a.$(`evSum(S.p, '${o.id}')`).form.ctl0 > 0, true); });
    ok(/Stand am Morgen des Events/.test(a.text())); const m = F.find(o => o.main); ok(a.page('ev-subs').replace(/\s+/g, ' ').includes(`am Start des Hauptevents ${m.form.ctl0}`), 'Saison'); a.page('check'); F.forEach(o => ok([...a.w.document.querySelectorAll('.sce')].find(c => c.dataset.ev === String(o.id)).textContent.includes('Fitness ' + o.form.ctl0), 'Plan-Check'));
    if (mit) { const t = a.page('sform').replace(/\s+/g, ' '); ok(t.includes(`Fitness etwa ${m.form.ctl0}, Form`), 'Formkurve'); ok(new RegExp(`Fitness am Start ${m.form.ctl0}, nach dem Rennen ${m.form.ctl}`).test(a.$(`vzInfo(vzRows().rows.find(r => r.day === '${m.date}'), [], '2000-01-01')`).replace(/<[^>]+>/g, '')), 'Eventtag angetippt'); }
    eq(a.$('evForm({prio:"A", form:{ctl:91, ctl0:80, tsb:8}}, 100)')[0], 'ok'); eq(a.$('evForm({prio:"A", form:{ctl:89, ctl0:88, tsb:8}}, 100)')[0], 'mid'); a.noErrors(); }
});
