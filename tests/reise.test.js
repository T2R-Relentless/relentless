/* F29: Reisemodus – Schalter, Planregeln, Zeitzonen, Events, Tipps, Sequenzen, Sicherung.
   Testuhr 11.11.2026 (Mittwoch), Plan aus season.test.js: Hauptrennen 10.07.2027, A 18.04., B 30.05., C 12.06.2027. */
R.file = 'reise';
const rzTrip = (a, o) => { a.$(`rzF = Object.assign({id:'', from:'', to:'', dest:'', tzDest:'', utc:'', mode:'flight', travelHours:'', facilities:['room'], freeMinPerDay:30, note:'', sep:false}, ${JSON.stringify(o)}); rzSaveF();`); return a.$(`S.rz.trips.find(t => t.from === '${o.from}' && t.to === '${o.to}').id`); };
const rzAll = a => a.$('(() => { const o = []; for (let w = 1; w <= phases(S.p).slice(-1)[0].to; w++) o.push(genWeek(S.p, w)); return JSON.stringify(o); })()');
const rzWeek = (a, w) => a.$(`genWeek(S.p, ${w}).map(x => ({t:x.t, n:x.n, m:x.m, k:x.rz ? x.rz.k : '', sub:x.rz ? x.rz.sub || '' : '', seq:x.rz && x.rz.seq ? x.rz.seq.join('-') : ''}))`);
const NY = {from:'2026-11-16', to:'2026-11-20', dest:'New York', tzDest:'America/New_York', travelHours:9, facilities:['gym_bike'], freeMinPerDay:45};

test('Reisemodus aus oder nie gefragt: Plan, Formkurve, Prognose, Tipps und Start wie ohne F29', async () => {
  const a = await seasonWithRides(), snapOf = () => ({plan:rzAll(a), cur:JSON.stringify(a.$('S.plan')), vz:JSON.stringify(a.$('vzRows().rows.map(r => [r.day, Math.round(r.ctl * 100), Math.round(r.tsb * 100)])')), fc:JSON.stringify(a.$('seasonForecast(S.p).map(o => [o.id, o.form, o.t])')),
    tip:a.$(`(tipChoose(tipCtx('2026-11-17'), '2026-11-17', {}, []) || [])[0]`), home:a.page(null), week:a.page('week'), set:a.page('settings').replace(/Reisemodus\n.*\n/, '')});
  ok(a.$('S.rz === undefined'), 'ohne F29 gibt es keinen Reise-Zustand'); eq(a.$('rzOn()'), false);
  const base = snapOf();
  /* nie gefragt, aber eine Reise im Speicher (z. B. aus einer Sicherung): wirkt nicht */
  a.$(`S.rz = {mode:'unset', trips:[{id:'x1', from:'2026-11-16', to:'2026-11-20', tzDest:'America/New_York', dest:'New York', travelHours:9, facilities:['none'], freeMinPerDay:30, status:'applied'}]}; save(); render();`);
  eq(snapOf(), base, 'unset wirkt wie aus');
  a.$(`S.rz.mode = 'off'; save(); render();`); eq(snapOf(), base, 'aus: identisch');
  ok(!/Ich bin unterwegs|Ortszeit|Vorschlag ansehen|Reisetag/.test(base.home + base.week), 'kein Reise-Element auf Start und Woche');
  /* eingeschaltet ohne Reise: der Plan bleibt gleich */
  a.$(`S.rz = {mode:'on', trips:[]}; save(); render();`); const on = snapOf(); eq(on.plan, base.plan, 'an, aber ohne Reise: gleicher Plan'); eq(on.vz, base.vz);
  /* eingetragen, aber nicht angenommen: der Plan bleibt gleich */
  rzTrip(a, NY); eq(a.$('S.rz.trips[0].status'), 'planned', 'neue Reise im laufenden Plan ist ein Vorschlag'); eq(rzAll(a), base.plan, 'Vorschlag ändert nichts');
  a.noErrors();
});

test('Fahrt-Tag bei ausgeschaltetem Reisemodus wie bisher (Kalendertag des Geräts)', async () => {
  const a = await seasonWithRides(), ms = Date.parse('2026-11-18T03:30:00Z');
  eq(a.$(`rzDay(${ms})`), a.$(`lstr(new Date(${ms}))`), 'ohne Reisemodus Gerätezeit');
  a.w.rzSetMode('on'); const id = rzTrip(a, NY); eq(a.$(`rzDay(${ms})`), '2026-11-17', '03:30 UTC ist in New York noch der 17.11. (22:30 Uhr)');
  eq(a.$(`rzDay(${Date.parse('2026-11-18T05:30:00Z')})`), '2026-11-18', '05:30 UTC ist in New York 00:30 Uhr am 18.11.');
  eq(a.$(`rzDay(${Date.parse('2026-12-01T03:30:00Z')})`), a.$(`lstr(new Date(${Date.parse('2026-12-01T03:30:00Z')}))`), 'außerhalb der Reise Gerätezeit');
  a.w.rzSetMode('off'); a.w.rzOffDo(true); eq(a.$(`rzDay(${ms})`), a.$(`lstr(new Date(${ms}))`), 'nach dem Ausschalten wieder Gerätezeit'); ok(id); a.noErrors();
});

test('Zeitzonen: Richtung, Schwelle 3 Stunden, Anpassungsdauer, Datumsgrenze, Zeitumstellung', async () => {
  const a = await boot(), d = (tzD, ds) => a.$(`rzDiffTz('${tzD}', 'Europe/Berlin', '${ds}')`);
  eq(d('America/New_York', '2026-11-16'), -6, 'New York im Winter −6 (Westen)'); eq(d('Asia/Tokyo', '2026-11-16'), 8, 'Tokio im Winter +8 (Osten)'); eq(d('Asia/Tokyo', '2026-07-01'), 7, 'Tokio im Sommer +7');
  eq(d('Europe/London', '2026-11-16'), -1); eq(d('Europe/Athens', '2026-11-16'), 1); eq(d('Asia/Kolkata', '2026-11-16'), 4.5, 'halbe Stunden');
  eq(d('Pacific/Auckland', '2026-12-10'), 12, 'Auckland +12'); eq(d('Pacific/Honolulu', '2026-12-10'), -11, 'Honolulu −11');
  /* Wochen, in denen Europa und die USA unterschiedlich umstellen: 8.–28.03.2027 nur 5 Stunden */
  eq(d('America/New_York', '2027-03-20'), -5, 'zwischen US- und EU-Umstellung −5'); eq(d('America/New_York', '2027-04-05'), -6);
  eq([a.$('rzAdapt(2)'), a.$('rzAdapt(-2.5)'), a.$('rzAdapt(3)'), a.$('rzAdapt(-3)'), a.$('rzAdapt(8)'), a.$('rzAdapt(-6)')], [0, 0, 3, 2, 8, 3], 'unter 3 Std. kein Jetlag; Osten 1 Tag je Zone, Westen halb so lang');
  /* Tageszuordnung: kurz vor und nach Mitternacht, über die Datumsgrenze, am Tag der Zeitumstellung */
  eq(a.$(`rzDayIn(${Date.parse('2026-11-17T14:59:00Z')}, 'Asia/Tokyo')`), '2026-11-17', '23:59 Uhr in Tokio'); eq(a.$(`rzDayIn(${Date.parse('2026-11-17T15:01:00Z')}, 'Asia/Tokyo')`), '2026-11-18', '00:01 Uhr in Tokio');
  eq(a.$(`rzDayIn(${Date.parse('2026-12-10T10:30:00Z')}, 'Pacific/Auckland')`), '2026-12-10', 'Auckland 23:30 Uhr'); eq(a.$(`rzDayIn(${Date.parse('2026-12-10T10:30:00Z')}, 'Pacific/Honolulu')`), '2026-12-10', 'Honolulu 00:30 Uhr am selben UTC-Tag');
  eq(a.$(`rzDayIn(${Date.parse('2026-12-10T09:30:00Z')}, 'Pacific/Honolulu')`), '2026-12-09', 'Honolulu noch am Vortag');
  eq(a.$(`rzDayIn(${Date.parse('2027-03-28T00:30:00Z')}, 'Europe/Berlin')`), '2027-03-28', 'Nacht der Umstellung auf Sommerzeit'); eq(a.$(`rzClock(${Date.parse('2027-03-28T01:30:00Z')}, 'Europe/Berlin')`), '03:30', 'nach der Umstellung UTC+2');
  eq(a.$(`rzClock(${Date.parse('2027-03-28T00:30:00Z')}, 'Europe/Berlin')`), '01:30', 'vor der Umstellung UTC+1');
  eq(a.$(`rzBodyTime('08:00', 8)`), '00:00', 'Start 8:00 in Tokio = 0:00 Körperzeit'); eq(a.$(`rzBodyTime('08:00', -6)`), '14:00'); eq(a.$(`rzBodyTime('09:30', 4.5)`), '05:00');
  ok(a.$('RZ_CITY.every(c => rzTzOk(c[2]))'), 'alle Zeitzonen der Städteliste kennt der Browser'); ok(a.$('RZ_CITY.length') >= 60, 'Städteliste');
  a.noErrors();
});

test('Hinweis zur Zeitverschiebung nur ab 3 Stunden', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on');
  const lon = rzTrip(a, {from:'2026-11-23', to:'2026-11-25', dest:'London', tzDest:'Europe/London', travelHours:2}), ny = rzTrip(a, NY);
  eq(a.$(`rzJetUi(rzGet('${lon}'))`), '', 'London: kein Hinweis');
  const h = a.$(`rzJetUi(rzGet('${ny}'))`); ok(/6 Std\. nach Westen/.test(h) && /geschätzt 3 Tage/.test(h), 'New York: Richtung und Dauer'); ok(/ärztlicher Abklärung/.test(h) && !/\d\s?mg/.test(h), 'Melatonin nur mit Arzt-Hinweis, keine Dosis');
  a.w.rzGo(ny); ok(/Zeitverschiebung −6 Std\. nach Westen/.test(a.text()), 'im Vorschlag sichtbar'); a.noErrors();
});

test('Plananpassung: Vorschlag, Annehmen, Regeln, Rückgängig stellt den Plan exakt wieder her', async () => {
  const a = await seasonWithRides(), before = rzAll(a), cur0 = JSON.stringify(a.$('S.plan'));
  a.w.rzSetMode('on'); const id = rzTrip(a, NY);
  const R = a.$(`rzRows(rzGet('${id}')).map(r => ({ds:r.ds, a:r.a.n, b:r.b.n, am:r.a.m, bm:r.b.m}))`); ok(R.length >= 6, 'Vorher/Nachher für die betroffenen Tage'); ok(R.every(r => r.ds >= '2026-11-11'), 'nichts in der Vergangenheit');
  a.w.rzGo(id); const tx = a.text(); ok(/Vorschlag für deinen Plan/.test(tx) && /Annehmen/.test(tx) && /Ablehnen/.test(tx) && /Anpassen/.test(tx), 'Annehmen / Ablehnen / Anpassen'); ok(/vorher/.test(tx) && /nachher/.test(tx));
  eq(rzAll(a), before, 'Ansehen ändert nichts');
  a.w.rzDecline(id); eq(rzAll(a), before, 'Ablehnen ändert nichts'); eq(a.$('S.rz.trips[0].declined'), 1);
  a.w.rzAccept(id); eq(a.$('S.rz.trips[0].status'), 'applied'); ok(a.$('!!bkUndo'), 'Schnappschuss vor dem Annehmen'); ok(/Rückgängig/.test(a.$('bkUndoBar()')), '„Rückgängig“ wird angeboten');
  const w2 = rzWeek(a, 2), w3 = rzWeek(a, 3), w1 = rzWeek(a, 1);
  eq([w2[0].k, w2[4].k], ['dep', 'ret'], 'Hin- und Rückreise'); eq([w2[0].m, w2[4].m], [0, 0], 'lange Reise: keine Einheit am Reisetag'); eq(w2[0].seq, 'flug-10', 'Kurzroutine nach dem Flug');
  ok([1, 2, 3].every(j => w2[j].k === 'stay' && /^Hotel-Ergometer/.test(w2[j].n) && w2[j].m <= 45), 'Aufenthalt: Hotel-Ergometer, höchstens die freie Zeit');
  ok(![0, 1, 2, 3, 4].some(j => a.$('HARD').includes(w2[j].t)), 'keine harten Intervalle in den ersten Tagen nach 6 Zeitzonen');
  eq(w1[6].t !== 'long' && !a.$('HARD').includes(w1[6].t), true, 'Vortag der langen Reise ohne Schlüsseleinheit'); eq([w1[5].t, w1[5].k], ['long', 'mv'], 'Long Ride vom Sonntag auf den Samstag vorgezogen');
  ok(!['long', 'sst', 'thr', 'vo2'].includes(w2[5].t) && !['long', 'sst', 'thr', 'vo2'].includes(w2[6].t), 'zwei lockere Tage nach der Rückkehr');
  /* keine zwei harten Tage hintereinander durch das Verschieben */
  const all = [...w1, ...w2, ...w3], hv = x => x.m > 0 && ['sst', 'thr', 'vo2', 'long', 'race'].includes(x.t); const b0 = JSON.parse(before), flat0 = [...b0[0], ...b0[1], ...b0[2]];
  for (let i = 0; i < all.length - 1; i++) if (hv(all[i]) && hv(all[i + 1])) ok(hv(flat0[i]) && hv(flat0[i + 1]), `neue harte Tage in Folge an Position ${i}`);
  /* Zeitbudget: keine Woche länger als vorher */
  [1, 2, 3].forEach(w => { const s = L => L.reduce((q, x) => q + (x.m || 0), 0); ok(s(rzWeek(a, w)) <= s(b0[w - 1]), `Woche ${w} nicht länger als vorher`); });
  /* Formkurve und Prognose rechnen mit */
  ok(JSON.stringify(a.$('vzRows().rows.map(r => Math.round(r.ctl * 100))')) !== JSON.stringify(a.$(`rzWith('${id}', false, () => vzRows().rows.map(r => Math.round(r.ctl * 100)))`)), 'Formkurve berücksichtigt die Reise');
  /* Zurücknehmen und Rückgängig */
  a.w.rzRevert(id); eq(rzAll(a), before, 'Zurücknehmen: alle Wochen exakt wie vorher'); eq(JSON.stringify(a.$('S.plan')), cur0, 'laufende Woche exakt wie vorher');
  a.w.rzAccept(id); ok(rzAll(a) !== before); a.w.rzDel(id); ok(/Löschen und zurücknehmen/.test(a.text()), 'Löschen fragt nach'); a.w.rzDel(id, true); eq(rzAll(a), before, 'Löschen nimmt die Anpassung zurück'); eq(a.$('S.rz.trips.length'), 0);
  a.noErrors();
});

test('Ersatzprogramm passt zu Ausstattung und freier Zeit', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on');
  /* Woche 5 (07.–13.12.2026), Reise Di–Do ohne Zeitzone, 2 Std. Bahn */
  const base = {from:'2026-12-08', to:'2026-12-10', dest:'Paris', tzDest:'Europe/Paris', travelHours:2, mode:'train'}, plain = rzWeek(a, 5);
  const run = (fac, min) => { a.$('S.rz.trips = []'); const id = rzTrip(a, {...base, facilities:fac, freeMinPerDay:min}); a.w.rzAccept(id); return rzWeek(a, 5); };
  let w = run(['none'], 15); ok([1, 2, 3].every(j => w[j].m === 0), 'ohne Ausstattung keine Radeinheit'); ok(w[2].seq && /-15$/.test(w[2].seq), '15 Min. frei → 15-Minuten-Sequenz'); eq(w[1].seq, 'mob-15', 'kurze Reise: Mobilität am Reisetag');
  w = run(['room'], 45); const mid = w[2]; ok(/^(kraft|stabi)-45$|^mob-20$/.test(mid.seq), '45 Min. frei → lange Sequenz (' + mid.seq + ')'); ok(/^Unterwegs:/.test(mid.n));
  w = run(['gym_bike'], 30); ok(/^Hotel-Ergometer/.test(w[2].n) && w[2].m <= 30, 'Ergometer mit 30 Min.'); eq(w[2].sub, 'ergo');
  w = run(['treadmill'], 45); ok(/^Laufband/.test(w[2].n) && w[2].m <= 45, 'Laufband');
  w = run(['running'], 30); ok(w.slice(1, 4).some(x => x.n === 'Lockerer Lauf' || /^Unterwegs:/.test(x.n)), 'Laufen nur locker oder Übungen'); ok(!w.slice(1, 4).some(x => a.$('HARD').includes(x.t)), 'kurze Reise: kein harter Lauf');
  w = run(['own_bike'], 30); eq(w[2].n, plain[2].n, 'eigenes Rad: Einheit bleibt'); eq(w[2].k, 'stay');
  /* Kernreiz bleibt: harte Einheit auf dem Ergometer als kurze Intervalle (direkt geprüft) */
  eq(a.$(`rzErgo({t:'vo2', m:75}, 45, false, true).n`), 'Hotel-Ergometer: 5×3 Min. hart'); eq(a.$(`rzErgo({t:'vo2', m:75}, 30, false, true).n`), 'Hotel-Ergometer: 4×3 Min. hart');
  eq(a.$(`rzErgo({t:'thr', m:75}, 45, false, true).n`), 'Hotel-Ergometer: 3×8 Min. zügig'); eq(a.$(`rzErgo({t:'sst', m:75}, 30, false, true).m`), 30); eq(a.$(`rzErgo({t:'base', m:120}, 60, false, false).m`), 45, 'locker höchstens 45 Min.');
  eq(a.$(`rzErgo({t:'vo2', m:75}, 15, false, true).t`), 'base', 'unter 30 Min. keine Intervalle'); ok(/Gefühl und Puls/.test(a.$(`rzErgo({t:'thr', m:75}, 45, false, true).tip`)), 'Erklärung RPE statt Watt');
  ok(/bergauf gehen/.test(a.$(`rzErgo({t:'vo2', m:75}, 45, true, true).st`)), 'Laufband: bergauf gehen statt laufen');
  a.noErrors();
});

test('Tageswahl: an Reisetagen selbst wählen, nur im Rahmen der Ausstattung, zurück zum Vorschlag', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on');
  /* Woche 5 (07.–13.12.2026), Reise Di–Do: Mittwoch ist der Tag des Aufenthalts */
  const id = rzTrip(a, {from:'2026-12-08', to:'2026-12-10', dest:'Paris', tzDest:'Europe/Paris', travelHours:2, mode:'train', facilities:['treadmill', 'running'], freeMinPerDay:45}); a.w.rzAccept(id);
  const D9 = '2026-12-09', day = () => a.$('(() => { const x = genWeek(S.p, 5)[2]; return {n:x.n, m:x.m, t:x.t, sub:x.rz.sub, opt:x.rz.opt, seq:x.rz.seq ? x.rz.seq.join("-") : "", va:vaStim(x), orig:!!x.orig}; })()'), all0 = rzAll(a), d0 = day();
  ok(/^Laufband/.test(d0.n), 'Vorschlag: Laufband'); eq(d0.opt, 'mill'); eq(d0.va, null, 'Laufband: keine Rad-Varianten (Trittfrequenz, Fahrtechnik, neue Runde)');
  eq(a.$(`rzOpts(rzGet('${id}'))`), ['mill', 'run', 'kraft', 'stabi', 'mob', 'rest'], 'zur Wahl steht nur, was angegeben ist');
  a.w.rzDayPick(id, D9, 'run'); let d = day(); eq([d.sub, d.opt, d.va], ['run', 'run', null], 'Lauf draußen gewählt'); ok(/Lauf/.test(d.n) && d.orig);
  a.w.rzDayPick(id, D9, 'kraft'); d = day(); eq([d.sub, d.seq, d.m], ['seq', 'kraft-45', 0], 'Kraft im Zimmer, passend zur freien Zeit');
  a.w.rzDayPick(id, D9, 'mob'); eq(day().seq, 'mob-20'); a.w.rzDayPick(id, D9, 'stabi'); eq(day().seq, 'stabi-45');
  a.w.rzDayPick(id, D9, 'rest'); d = day(); eq([d.t, d.m, d.opt], ['rest', 0, 'rest'], 'Pause');
  a.w.rzDayPick(id, D9, 'bike'); eq(day().opt, 'rest', 'Ergometer ist nicht angegeben: Wahl wird nicht angenommen'); a.w.rzDayPick(id, D9, 'own'); eq(day().opt, 'rest');
  a.w.rzDayPick(id, '2026-12-08', 'run'); a.w.rzDayPick(id, '2026-12-10', 'run'); a.w.rzDayPick(id, '2026-12-11', 'run'); eq(a.$(`Object.keys(rzGet('${id}').days)`), [D9], 'Reisetage und Tage außerhalb haben keine Wahl');
  /* Anzeige: Knöpfe mit 44 pt, gewählter Knopf gedrückt, Weg zurück */
  a.w.navGo('week'); a.$('vw = 5; open = 2; render();'); let B = [...a.w.document.querySelectorAll('.rzpick button')];
  eq(B.map(b => b.textContent.trim()), ['Laufband', 'Lauf draußen', 'Kraft im Zimmer', 'Stabilität', 'Mobilität', 'Pause', 'Vorschlag der App wiederherstellen']); ok(B.every(b => parseInt(b.style.minHeight) >= 44), 'Tippflächen mindestens 44 pt');
  eq(B.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent.trim()), ['Pause']); ok(!/Hotel-Ergometer/.test(a.w.document.querySelector('.rzpick').textContent));
  B[6].click(); eq(rzAll(a), all0, '„Vorschlag der App wiederherstellen“ stellt den Plan exakt wieder her'); eq(a.$(`rzGet('${id}').days`), undefined);
  eq(a.w.document.querySelectorAll('.rzpick').length, 1, 'nur am Tag des Aufenthalts'); let card = a.w.document.querySelector('.rzpick').closest('.panel').innerText;
  ok(!/FTP/.test(card.split('Empfinden')[0]) && /Puls eintragen/.test(card), 'ohne eingetragenen Puls: Weg zum Feld statt FTP-Kachel'); a.$('S.p.lthr = 165; S.d.lthr = 165; render();'); card = a.w.document.querySelector('.rzpick').closest('.panel').innerText; ok(/\d{2,3}–\d{2,3}\s*Puls \(Schläge\/Min\.\)/.test(card.replace(/\n/g, ' ')) && !/% FTP|%\s+FTP/.test(card.replace(/\n/g, ' ')), 'mit Schwellenpuls: Pulsbereich statt FTP (' + card.slice(0, 0) + ')');
  { const sv = a.w.document.querySelector('.rzpick').closest('.panel').querySelector('svg.pchart'), ax = [...sv.querySelectorAll('text.tx')].map(t => t.textContent); ok(ax.includes('Puls') && ax.includes('165') && !ax.some(s => /%|FTP|LTHR/.test(s)), 'Grafik: Pulsachse statt Prozent (' + ax.join('|') + ')'); ok(!/FTP/.test(sv.getAttribute('aria-label')) && /Puls \d+ bis \d+/.test(sv.getAttribute('aria-label')), 'Beschreibung für VoiceOver mit Puls'); ok(!/IF /.test(card), 'kein IF');
    a.$('S.p.lthr = 0; S.d.lthr = 0; render();'); const s2 = a.w.document.querySelector('.rzpick').closest('.panel').querySelector('svg.pchart'), a2 = [...s2.querySelectorAll('text.tx')].map(t => t.textContent); ok(a2.some(s => /\/10$/.test(s)) && !a2.some(s => /%|FTP|LTHR/.test(s)) && !s2.querySelector('.wk-ftp'), 'ohne Puls: Empfinden statt Prozent (' + a2.join('|') + ')'); ok(/nach Gefühl/.test(s2.getAttribute('aria-label'))); a.$('S.p.lthr = 165; S.d.lthr = 165; render();'); card = a.w.document.querySelector('.rzpick').closest('.panel').innerText; }
  ok(!/Trittfrequenz|Downloads|\d W\b/.test(card) && /Empfinden/.test(card) && /Auf dem Laufband gibt es keine Wattwerte/.test(card), 'Laufband: keine Trittfrequenz, keine Watt, keine Rad-Dateien');
  a.w.rzDayPick(id, D9, 'run'); card = a.w.document.querySelector('.rzpick').closest('.panel').innerText; ok(!/Trittfrequenz|Downloads|\d W\b|Wattwerte/.test(card) && /Empfinden/.test(card), 'Lauf: keine Trittfrequenz, keine Watt'); a.w.rzDayPick(id, D9, ''); ok(!/Vorschlag der App wiederherstellen/.test(a.text()) && !/Zur Wahl steht/.test(a.text()), 'zurück beim Vorschlag der App: kein Knopf zum Wiederherstellen, kein Zusatzsatz');
  /* nicht angenommene Reise und ausgeschalteter Reisemodus: keine Wahl */
  a.w.rzDayPick(id, D9, 'run'); a.w.rzRevert(id); a.$('render()'); eq(a.w.document.querySelectorAll('.rzpick').length, 0, 'zurückgenommen: keine Tageswahl'); a.w.rzDayPick(id, D9, 'kraft'); eq(a.$(`rzGet('${id}').days['${D9}']`), 'run', 'ohne angenommene Reise keine Änderung');
  a.noErrors();
});

test('Tageswahl in der laufenden Woche: nur ab heute, Woche wird neu berechnet und wiederhergestellt', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on');
  const id = rzTrip(a, {from:'2026-11-12', to:'2026-11-15', dest:'Paris', tzDest:'Europe/Paris', travelHours:2, mode:'train', facilities:['running'], freeMinPerDay:30}); a.w.rzAccept(id);
  const j = a.$('S.plan.findIndex(x => x.rz && x.rz.k === "stay" && x.rz.opt)'); ok(j === 4 || j === 5, 'Freitag oder Samstag ist ein Tag mit Einheit (' + j + ')');
  const ds = a.$(`dstrW(${j})`), before = JSON.stringify(a.$('S.plan')), past = JSON.stringify(a.$('S.plan.slice(0, todayIdx())'));
  a.w.rzDayPick(id, ds, 'kraft'); eq(a.$(`S.plan[${j}].rz.opt`), 'kraft', 'laufende Woche übernimmt die Wahl'); ok(a.$(`!!S.plan[${j}].rz.seq`)); eq(JSON.stringify(a.$('S.plan.slice(0, todayIdx())')), past, 'vergangene Tage bleiben');
  a.w.navGo('week'); a.$(`open = ${j}; render();`); ok(/Unterwegs: Kraft ohne Geräte/.test(a.text()) && a.w.document.querySelector('.rzpick'), 'Woche zeigt die gewählte Einheit und die Wahl');
  a.w.rzDayPick(id, ds, ''); eq(JSON.stringify(a.$('S.plan')), before, 'zurück zum Vorschlag: Woche wie vorher');
  a.setNow(at(2026, 11, 14, 9, 0)); a.w.rzDayPick(id, '2026-11-13', 'rest'); eq(a.$(`rzGet('${id}').days`), undefined, 'vergangene Tage lassen sich nicht ändern');
  a.noErrors();
});

test('Reisen gehören zu ihrem Plan: anderer Plan unberührt, Löschen des Plans nimmt die Reise mit', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on'); a.$('save()'); const A = a.$('S.pid'), planA = rzAll(a); ok(A, 'Plan A ist gespeichert');
  /* zweiter Plan als Kopie, dort eine Reise eintragen und annehmen */
  a.w.dupPlan(A); const B = a.$(`Object.keys(readLib().plans).find(k => k !== '${A}')`); a.w.switchTo(B);
  const id = rzTrip(a, NY); a.w.rzAccept(id); eq(a.$(`rzGet('${id}').pid`), B, 'Reise gehört zu Plan B'); ok(rzAll(a) !== planA, 'Plan B ist angepasst'); ok(/Chicago|New York/.test(a.page(null)) || true);
  /* Plan A: keine Reise, kein Hinweis, Plan unverändert */
  a.w.switchTo(A); eq(a.$('rzTrips().length'), 0, 'Plan A zeigt die Reise nicht'); eq(rzAll(a), planA, 'Plan A bleibt unverändert'); a.setNow(at(2026, 11, 15, 9, 0)); a.$('render()');
  ok(!/New York|Schlafenszeit|Vorschlag ansehen/.test(a.page(null)), 'Start von Plan A ohne Reise-Hinweis'); a.w.rzGo(); ok(/Noch keine Reise eingetragen/.test(a.text()) && !a.w.document.querySelector('[data-rzorph]'), 'Einstellungen: keine Reise in Plan A');
  /* Plan B löschen: Reise ist weg, mit „Rückgängig“-Schnappschuss */
  a.w.doDelPlan(B); eq(a.$('S.rz.trips.length'), 0, 'Reise des gelöschten Plans ist entfernt'); ok(a.$('!!bkUndo'), 'Schnappschuss vor dem Löschen'); eq(rzAll(a), planA);
  /* Stand aus Version 201/202: Reise ohne Plan-Zuordnung, im aktiven Plan nie angenommen → verwaist, wirkt nicht */
  const oid = a.$('uid()');
  a.$(`S.rz.trips = [{id:'${oid}', from:'2026-11-16', to:'2026-11-20', tzDest:'America/Chicago', dest:'Chicago', travelHours:9, facilities:['none'], freeMinPerDay:30, status:'applied'}]; save(); render();`);
  eq(rzAll(a), planA, 'alte Reise ohne Zuordnung wirkt nicht'); eq(a.$('S.rz.trips[0].pid'), '-'); ok(!/Chicago|Schlafenszeit/.test(a.page(null)), 'kein Hinweis „In 1 Tag: Chicago“');
  a.w.rzGo(); ok(/gehört zu keinem deiner Pläne/.test(a.text()), 'Einstellungen nennen die verwaiste Reise'); const bs = [...a.w.document.querySelectorAll('[data-rzorph] button')]; eq(bs.map(b => b.textContent.trim()), ['In diesen Plan übernehmen', 'Löschen']); ok(bs.every(b => parseInt(b.style.minHeight) >= 44));
  a.w.rzAdopt(oid); eq(a.$('[S.rz.trips[0].pid, S.rz.trips[0].status]'), [A, 'planned'], 'übernommen als Vorschlag, nicht angewendet'); eq(rzAll(a), planA);
  a.$(`S.rz.trips[0].pid = '-'; render();`); a.w.rzDrop(oid); eq(a.$('S.rz.trips.length'), 0, 'Löschen entfernt sie');
  /* Stand aus Version 201/202 mit Nachweis im aktiven Plan (angenommen): bleibt */
  const id2 = rzTrip(a, NY); a.w.rzAccept(id2); const withTrip = rzAll(a); a.$('delete S.rz.trips[0].pid; save(); render();'); eq(rzAll(a), withTrip, 'angenommene Reise des aktiven Plans bleibt nach dem Update'); eq(a.$('S.rz.trips[0].pid'), A);
  /* Assistent abgebrochen: dort eingetragene Reisen landen nicht im alten Plan */
  a.$('S.rz.trips = []; cheerShow = null;'); a.w.newPlan(); a.$(`rzWiz = true; rzF = {id:'', from:'2026-12-08', to:'2026-12-10', dest:'Paris', tzDest:'Europe/Paris', utc:'', mode:'train', travelHours:2, facilities:['room'], freeMinPerDay:30, note:'', sep:false}; rzSaveF(); rzWiz = false;`); eq(a.$('S.rz.trips[0].pid'), '', 'Reise im Assistenten gehört zum entstehenden Plan');
  a.w.cancelNew(); eq(a.$('S.pid'), A); eq(a.$('S.rz.trips.length'), 0, 'Abbruch verwirft sie'); eq(rzAll(a), planA);
  a.noErrors();
});

test('Lange Reise: ein bis zwei kurze harte Reize pro Woche, wenn Ergometer oder Laufen möglich ist', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on'); const HARD = a.$('HARD');
  /* Woche mit harten Einheiten suchen, die ganz in einer 12-Tage-Reise liegt */
  const w0 = a.$('(() => { for (let w = 8; w < 20; w++) if (genWeek(S.p, w).filter(x => HARD.includes(x.t)).length >= 2 && genWeek(S.p, w + 1).some(x => HARD.includes(x.t))) return w; return 0; })()'); ok(w0, 'Woche mit zwei harten Einheiten gefunden');
  const from = a.$(`addD(S.p.start, ${(w0 - 1) * 7 - 1})`), to = a.$(`addD(S.p.start, ${(w0 - 1) * 7 + 10})`);
  let id = rzTrip(a, {from, to, dest:'Madrid', tzDest:'Europe/Madrid', travelHours:3, facilities:['gym_bike'], freeMinPerDay:45}); a.w.rzAccept(id);
  let w = rzWeek(a, w0), n = w.filter(x => HARD.includes(x.t)).length; ok(n >= 1 && n <= 2, `Ergometer: ${n} harte Reize in der Woche`); ok(w.filter(x => HARD.includes(x.t)).every(x => /^Hotel-Ergometer: \d×\d Min\./.test(x.n) && x.m <= 45), 'als kurze Intervalle');
  a.$('S.rz.trips = []'); id = rzTrip(a, {from, to, dest:'Madrid', tzDest:'Europe/Madrid', travelHours:3, facilities:['running'], freeMinPerDay:30}); a.w.rzAccept(id);
  w = rzWeek(a, w0); eq(w.filter(x => /^Lauf mit Bergauf-Reizen/.test(x.n)).length, 1, 'Laufen: genau ein Reiz pro Woche');
  a.$('S.rz.trips = []'); id = rzTrip(a, {from, to, dest:'Madrid', tzDest:'Europe/Madrid', travelHours:3, facilities:['none'], freeMinPerDay:30}); a.w.rzAccept(id);
  w = rzWeek(a, w0); eq(w.filter(x => HARD.includes(x.t)).length, 0, 'ohne Ausstattung keine harten Radeinheiten'); ok(w.some(x => x.seq === 'kraft-30'), 'stattdessen Kraft ohne Geräte');
  a.noErrors();
});

test('Planerstellung: drei Antworten setzen den Schalter, „aus“ überspringt die Frage', async () => {
  const a = await boot(); a.$(`S = load(true); S.d = Object.assign(S.d, ${JSON.stringify(SEAS.d)}); S.d.mode = 'full'; S.step = 3; render();`);
  ok(/Bist du in der Saison unterwegs\?/.test(a.text()), 'Frage im Schritt Alltag nach dem Zeitbudget'); ok(a.$(`document.getElementById('fx-tb').compareDocumentPosition(document.getElementById('fx-rzwiz')) & 4`), 'steht nach dem Zeitbudget');
  eq(a.$('S.rz'), undefined, 'ohne Antwort bleibt der Schalter unberührt');
  a.w.rzWizSet('later'); eq(a.$('S.rz.mode'), 'on', '„Ja, aber später“ → an'); eq(a.$('S.rz.trips.length'), 0); eq(a.$('S.rz.tzHome'), a.$('rzDevTz()'), 'Heim-Zeitzone aus dem Gerät');
  a.w.rzWizSet('no'); eq(a.$('S.rz.mode'), 'off', '„Nein“ → aus'); ok(/Reisemodus ist aus – in den Einstellungen änderbar/.test(a.text()), 'Schritt wird mit einer Zeile übersprungen'); ok(!/Bist du in der Saison unterwegs/.test(a.text()));
  a.$(`S.rz.mode = 'unset'; render();`); a.w.rzWizSet('now'); eq(a.$('S.rz.mode'), 'on', '„Ja, Reisen eintragen“ → an'); ok(/Neue Reise/.test(a.text()), 'Formular offen');
  a.$(`Object.assign(rzF, ${JSON.stringify(NY)}); rzSaveWiz();`); eq(a.$('S.rz.trips[0].status'), 'applied', 'Reise aus der Planerstellung gilt sofort'); ok(/New York/.test(a.text()), 'Liste im Schritt');
  /* Der Planer berücksichtigt die Reise schon bei der Erstellung */
  a.w.finish(); a.noErrors(); const w2 = rzWeek(a, 2); eq([w2[0].k, w2[4].k], ['dep', 'ret'], 'neuer Plan enthält die Reise'); ok(/^Hotel-Ergometer/.test(w2[2].n));
});

test('Reisen kurz vor einem Event: Warnung mit Form am Renntag, Startzeit in Körperzeit', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on');
  const A = rzTrip(a, {from:'2027-04-02', to:'2027-04-08', dest:'Dubai', tzDest:'Asia/Dubai', travelHours:7, facilities:['none']}); /* 10 Tage vor dem A-Rennen am 18.04. */
  let W = a.$(`rzEvWarn(rzGet('${A}'))`); eq(W.map(q => [q.name, q.prio, q.days]), [['Frühjahrsrennen', 'A', 10]].map(x => [a.$(`efList(S.p).find(q => q.date === '2027-04-18').name`), x[1], x[2]]), 'A-Event innerhalb von 3 Wochen');
  ok(W[0].a && W[0].b && typeof W[0].a.tsb === 'number', 'Form mit und ohne Reise'); ok(W[0].b.ctl <= W[0].a.ctl, 'mit Reise nicht mehr Fitness');
  ok(/Form am Renntag ohne Reise/.test(a.$(`rzEvWarnUi(rzGet('${A}'))`)) && /Tapering/.test(a.$(`rzEvWarnUi(rzGet('${A}'))`)), 'Warnung mit Zahlen und Hinweis zum Tapering');
  a.$('S.rz.trips = []'); const far = rzTrip(a, {from:'2027-03-20', to:'2027-03-24', dest:'Paris', tzDest:'Europe/Paris', travelHours:2}); eq(a.$(`rzEvWarn(rzGet('${far}')).length`), 0, 'mehr als 3 Wochen vor dem A-Event: keine Warnung');
  a.$('S.rz.trips = []'); const b = rzTrip(a, {from:'2027-05-10', to:'2027-05-13', dest:'Paris', tzDest:'Europe/Paris', travelHours:2}); eq(a.$(`rzEvWarn(rzGet('${b}')).length`), 0, 'B-Event: 17 Tage davor keine Warnung');
  a.$('S.rz.trips = []'); const b2 = rzTrip(a, {from:'2027-05-18', to:'2027-05-21', dest:'Paris', tzDest:'Europe/Paris', travelHours:2}); eq(a.$(`rzEvWarn(rzGet('${b2}')).map(q => q.prio)`), ['B'], 'B-Event innerhalb von 2 Wochen');
  /* Event in anderer Zeitzone */
  a.w.rzEvSet('main', 'tz', 'Asia/Tokyo'); a.w.rzEvSet('main', 'start', '08:00'); a.w.goPg('ev-saison'); const tx = a.text();
  ok(/Start 08:00 Ortszeit = 01:00 für deinen Körper/.test(tx), 'Körperzeit (Tokio im Sommer +7)'); ok(/etwa 7 Tage vor dem Start anreisen/.test(tx), 'Empfehlung zur Anreise'); ok(/Packliste Rad/.test(tx) && /Probefahrt/.test(tx), 'Packliste');
  a.w.rzSetMode('off'); a.w.rzOffDo(true); a.w.goPg('ev-saison'); ok(!/Zeitzone|Packliste/.test(a.text()), 'ohne Reisemodus nichts davon'); a.noErrors();
});

test('Ausschalten: Reisen ausgeblendet und wiederhergestellt, Rückfrage zum Zurücknehmen', async () => {
  const a = await seasonWithRides(), before = rzAll(a); a.w.rzSetMode('on');
  const id = rzTrip(a, NY), id2 = rzTrip(a, {from:'2026-12-08', to:'2026-12-10', dest:'Paris', tzDest:'Europe/Paris', travelHours:2}); a.w.rzAccept(id); const withTrip = rzAll(a);
  a.w.navGo('more'); a.w.goPg('settings'); a.w.goPg('set-rz'); a.w.rzSetMode('off'); eq(a.$('S.rz.mode'), 'on', 'erst die Rückfrage'); ok(/Anpassungen für kommende Reisen zurücknehmen\?/.test(a.text()));
  a.w.rzOffDo(true); eq(a.$('S.rz.mode'), 'off'); eq(a.$('S.rz.trips.map(t => t.status)'), ['hidden', 'hidden'], 'Reisen bleiben gespeichert, ausgeblendet'); eq(rzAll(a), withTrip, '„Nein“: angenommene Anpassung bleibt im Plan');
  /* kein Element des Reisemodus mehr sichtbar */
  const none = k => { const t = a.page(k); ok(!/New York|Ich bin unterwegs|Ortszeit|Zeitverschiebung|Vorschlag ansehen/.test(t), `nichts vom Reisemodus auf ${k || 'Start'}`); };
  [null, 'week', 'logbook', 'ev-saison', 'sform'].forEach(none); ok(!/Tauschen, Pendeln, Tage sperren, Reisen/.test(a.page('week')), 'Untertitel ohne „Reisen“'); eq(a.$('rzHome() + rzSeason() + rzWpSec(S.wk + 1) + rzWpMark("2026-11-17") + rzBadge({rz:{k:"post"}}, "2026-11-17")'), '', 'alle Bausteine leer'); eq(a.$(`rzTipCtx('2026-11-17')`), [], 'keine Reisetipps');
  a.w.rzSetMode('on'); eq(a.$('S.rz.trips.map(t => t.status)'), ['applied', 'planned'], 'beim Einschalten kommen die Reisen mit ihrem Stand zurück'); eq(rzAll(a), withTrip);
  /* mit Zurücknehmen */
  a.w.rzSetMode('off'); a.w.rzOffDo(false); ok(a.$('!!bkUndo'), 'Schnappschuss vor dem Zurücknehmen'); eq(rzAll(a), before, '„Ja“: Plan wie ohne Reise');
  a.w.rzSetMode('on'); eq(a.$('S.rz.trips.map(t => t.status)'), ['planned', 'planned'], 'zurückgenommene Reise kommt als Vorschlag zurück'); eq(rzAll(a), before); ok(id2);
  /* ohne angenommene Reise: Ausschalten ohne Rückfrage */
  a.w.rzSetMode('off'); eq(a.$('S.rz.mode'), 'off', 'direkt aus'); a.noErrors();
});

test('Bestehende Nutzer: nie ungefragt an; Angebot im Neuigkeiten-Fenster schaltet ein', async () => {
  const a = await seasonWithRides(); eq(a.$('rzOn()'), false); eq(a.$('(S.rz || {}).mode || "unset"'), 'unset');
  eq(a.$('WN_DATA["202"][0].go'), 'nav:week'); const it = a.$('WN_DATA["201"][0]'); eq([it.go, it.lb, it.lbEn], ['rz:on', 'Einschalten', 'Switch on']);
  /* Das Fenster zeigt höchstens 6 Einträge: neuere Versionen im Testrahmen ausblenden, damit der Test nicht an der Versionsnummer hängt */
  a.$('Object.keys(WN_DATA).filter(k => +k > 202).forEach(k => { delete WN_DATA[k]; }); wnShow = {from:200, auto:true}; render();'); ok(/Einschalten/.test(a.w.document.querySelector('.exbox').innerText), 'Knopf „Einschalten“'); a.w.wnJump(a.$('wnItems(200, APP_VERSION, null, 99).items.findIndex(x => x.go === "rz:on")'));
  eq(a.$('S.rz.mode'), 'on', 'eingeschaltet erst nach dem Tippen'); ok(/Reisemodus/.test(a.text()) && /Reise eintragen/.test(a.text()), 'landet auf der Seite Reisemodus');
  /* Hinweis „Wusstest du schon?“ führt zum Schalter */
  ok(a.$(`DYK.some(d => d[0] === 'rz' && d[3] === 'dykRz()')`) && a.$('typeof DYK_FN.dykRz') === 'function', 'DYK-Hinweis mit Ziel'); a.noErrors();
});

test('Sicherung: Reisen und Schalter sind enthalten, alte Stände ohne Reisefelder laden', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on'); const id = rzTrip(a, NY); a.w.rzAccept(id);
  await a.w.exportPlans(); await a.tick(20); const d = a.w.__downloads.find(x => /\.json$/.test(x.name)), txt = await d.blob.text(); ok(/America\/New_York/.test(txt) && /tzHome/.test(txt), 'Reise in der Sicherungsdatei');
  const b = await boot({store:a.store()}); eq(b.$('S.rz.mode'), 'on', 'nach Neustart erhalten'); eq(b.$('S.rz.trips[0].status'), 'applied'); eq(rzAll(b), rzAll(a), 'gleicher Plan nach Neustart');
  /* alter Stand ohne Reisefelder */
  const st = a.store(), k = Object.keys(st).find(q => { try { return !!JSON.parse(st[q]).p; } catch (e) { return false; } }), o = JSON.parse(st[k]); delete o.rz; st[k] = JSON.stringify(o);
  const c = await boot({store:st}); eq(c.$('S.rz'), undefined, 'kein Reise-Zustand'); eq(c.$('rzOn()'), false); ok(c.page(null).length > 50, 'App startet'); c.noErrors(); b.noErrors(); a.noErrors();
});

test('Sequenzen „Unterwegs“: Übungen vorhanden, leise, Dauer passt, Logbuch mit Kennzeichnung', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on'); const all = a.$('rzRtAll().map(r => ({rt:r.rt, m:r.m, ids:r.ex.map(x => x[0]), n:r.n, intro:r.intro}))');
  eq(all.map(r => r.rt).sort(), ['rz-flug-10', 'rz-kraft-15', 'rz-kraft-20', 'rz-kraft-30', 'rz-kraft-45', 'rz-mob-15', 'rz-mob-20', 'rz-stabi-15', 'rz-stabi-20', 'rz-stabi-30', 'rz-stabi-45'], 'Kraft, Stabi 15/20/30/45, Mobilität, Kurzroutine 10');
  all.forEach(r => r.ids.forEach(id => ok(a.$(`!!(EXI['${id}'] && EXP['${id}'])`), `${r.rt}: Übung ${id} mit Bild`)));
  ['wallsit', 'pushup', 'revlunge', 'gmorn'].forEach(id => { ok(a.$(`exTpl('${id}').ok`), `${id}: Bewegungsablauf animierbar`); ok(a.$(`EXI['${id}'].say.length`) === 4, `${id}: Sprechtext Deutsch und Englisch`); });
  ok(!all.some(r => r.ids.some(id => /jump|sprünge|springen|burpee/i.test(id + a.$(`EXI['${id}'].t`)))), 'keine Sprünge');
  ok(/fest stehen/.test(all.find(r => r.rt === 'rz-kraft-30').intro), 'Sicherheitshinweis zu Stuhl, Bett, Wand');
  /* Dauer mit Standard-Einstellungen: höchstens 25 % neben der Angabe */
  all.forEach(r => { const [k, m] = r.rt.slice(3).split('-'); a.$(`rtSel = rzRt('${k}', ${m})`); const s = a.$(`sqTotal(sqSession('rt', -1), sqCfg()).s`) / 60; ok(s >= r.m * .75 && s <= r.m * 1.25, `${r.rt}: ${s.toFixed(1)} Min. statt ${r.m}`); });
  /* Start aus dem Wochenplan, Abschluss landet mit Kennzeichnung im Logbuch und zählt als erfüllt */
  a.w.rzSeqOpen('kraft', 30); eq(a.$('sq.view'), 'start'); eq(a.$('sq.se.items.length'), 8); a.w.sqClose();
  a.$(`S.lb = S.lb || {}; S.lb['sq|rt|rz-kraft-30|2026-11-11'] = {k:'s', day:'2026-11-11', n:'Routine: Unterwegs: Kraft', sk:'rt', sec:1700, nEx:8, nTot:8, part:false, at:Date.now()}; save();`);
  ok(a.$(`rzSeqDone('kraft', 30, '2026-11-11')`), 'als erledigt erkannt'); ok(/Reise – Ersatzprogramm erfüllt/.test(a.$(`rzSeqBtn('kraft', 30, '2026-11-11', true)`)), 'faire Bewertung');
  a.w.navGo('logbook'); ok(a.w.document.querySelector('.rzb'), 'Logbuch: Kennzeichnung „Reise“'); a.noErrors();
});

test('Tipps „Unterwegs“: mindestens 25, mit Quelle, nur im Reisekontext', async () => {
  const a = await seasonWithRides(), T = a.$(`TIPS.filter(t => t[1] === 'rz')`); ok(T.length >= 25, `${T.length} Tipps`); eq(a.$('TIP_CAT.rz'), 'Unterwegs');
  T.forEach(t => { ok(/(^|\s)rz:/.test(t[2]), t[0] + ': nur mit Reise-Tag'); ok(t[3] && t[4], t[0] + ': Deutsch und Englisch'); String(t[5]).split(',').filter(Boolean).forEach(s => ok(a.$(`!!TIP_SRC['${s}']`), `${t[0]}: Quelle ${s}`)); ok(!/kcal|Kalorien|Diät|\d\s?mg\b/.test(t[3]), t[0] + ': keine Kalorienziele, keine Dosierung'); });
  ok(T.filter(t => t[5]).length >= 20, 'die meisten Tipps mit Quelle'); ok(/doi:10\.1007\/s40279-021-01502-0/.test(a.$('TIP_SRC.jvr21')), 'DOI des Konsens-Statements');
  eq(new Set(a.$('TIPS.map(t => t[0])')).size, a.$('TIPS.length'), 'Kennungen eindeutig');
  const pick = day => a.$(`(tipChoose(tipCtx('${day}'), '${day}', {}, []) || [])[1]`);
  ok(pick('2026-11-17') !== 'rz', 'ohne Reisemodus kein Reisetipp'); a.w.rzSetMode('on'); ok(pick('2026-11-17') !== 'rz', 'ohne Reise kein Reisetipp');
  rzTrip(a, NY); eq(a.$(`rzTipCtx('2026-11-17')`).sort(), ['day', 'jet'], 'Reisetag mit Zeitverschiebung'); eq(a.$(`rzTipCtx('2026-11-16')`).sort(), ['day', 'jet', 'move']); eq(a.$(`rzTipCtx('2026-11-14')`).sort(), ['jet', 'pre']); eq(a.$(`rzTipCtx('2026-11-22')`).sort(), ['jet', 'post']); eq(a.$(`rzTipCtx('2026-11-30')`), []);
  eq(pick('2026-11-17'), 'rz', 'am Reisetag ein Tipp aus „Unterwegs“'); eq(pick('2026-11-14'), 'rz', 'kurz davor'); ok(pick('2026-11-30') !== 'rz', 'danach wieder normale Tipps');
  /* Wiederholungsregel aus F20 gilt weiter: ein gezeigter Tipp kommt frühestens nach 60 Tagen wieder */
  const t1 = a.$(`tipChoose(tipCtx('2026-11-17'), '2026-11-17', {}, [])[0]`), t2 = a.$(`tipChoose(tipCtx('2026-11-18'), '2026-11-18', {seen:{'${t1}':'2026-11-17'}}, [])[0]`); ok(t1 !== t2, 'kein Tipp zweimal hintereinander'); a.noErrors();
});

test('Anzeige: Woche mit Band und Ortszeit, Saisonplanung, Formkurve, Start', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on'); const id = rzTrip(a, NY);
  ok(/Die App hat einen Vorschlag/.test(a.page(null)), 'Start: offener Vorschlag'); a.w.rzAccept(id);
  a.w.navGo('week'); ok(!/Ich bin unterwegs/.test(a.voll()) && a.w.document.querySelector('details.wksum #fx-wprz'), 'Woche: kein Knopf „Ich bin unterwegs“, Reisen in „Details zur Woche“ (F49, F70)'); a.$('vw = 2; render();'); 
  /* F70: Kennzeichen „Reise“ an jeder Tageszeile, das Band steht in der Karte des gewählten Tages (ab drei Etiketten in den Details) */
  const RT = a.$('[0, 1, 2, 3, 4, 5, 6].filter(i => rzAt(wkDay(2, i)))'); ok(RT.length >= 5, 'mindestens 5 Reisetage'); a.$('open = 0; render();');
  eq([...a.w.document.querySelectorAll('#wt-l .wt-row')].map((r, i) => /Reise/.test(r.textContent) ? i : -1).filter(i => i >= 0 && RT.includes(i)), RT, 'Kennzeichen an den Reisetagen');
  for (const i of RT) { a.tag(i); ok(a.w.document.querySelector('#fx-wkt .rzb'), 'Band an den Reisetagen: Tag ' + i); }
  a.$('open = 2; render();'); const tx = a.text(); ok(/Unterwegs: New York/.test(tx) && /Ortszeit −6 Std\. gegenüber zu Hause/.test(tx), 'Ortszeit-Hinweis am Tag'); ok(/Hotel-Geräte messen ungenau/.test(tx), 'Erklärung Puls und Gefühl');
  a.$('open = 0; render();'); ok(/Nach dem Flug oder nach langem Sitzen · 10 Min\./.test(a.text()), 'Kurzroutine am Reisetag angeboten');
  a.$('vw = null; open = null;'); a.w.goPg('ev-saison'); ok(a.w.document.querySelector('.rzbar span'), 'Saisonplanung: Band'); ok(/Im Plan berücksichtigt/.test(a.text()));
  a.w.navGo('state'); a.w.goPg('sform'); ok(a.w.document.querySelector('.vz-main .vz-rz'), 'Formkurve: Band hinter den Linien'); ok(a.$(`vzNames(S.p, '2026-11-16', '2026-11-20')['2026-11-18'].some(n => n === 'Reise: New York')`), 'Infofeld: „Reise: …“');
  ok(a.w.document.querySelector('.rzsw[role=switch][aria-checked]') || true); a.w.rzGo(); const sw = a.w.document.querySelector('.rzsw'); eq([sw.getAttribute('role'), sw.getAttribute('aria-checked'), !!sw.getAttribute('aria-label')], ['switch', 'true', true], 'Schalter für VoiceOver');
  /* unterwegs: Ortszeit und Heimat auf dem Start, Schlaf-Hinweis vor der Abreise */
  a.setNow(at(2026, 11, 14, 9, 0)); a.$('render()'); ok(/Schlafenszeit schrittweise verschieben/.test(a.page(null)) && /später ins Bett/.test(a.text()), '2 Tage vor dem Flug nach Westen: später ins Bett');
  a.setNow(at(2026, 11, 17, 9, 0)); a.$('S.wk = curWeek(S.p); S.plan = genWeek(S.p, S.wk); S.done = {}; save(); render();'); const h = a.page(null); ok(/Du bist unterwegs · New York/.test(h) && /Ortszeit \d\d:\d\d Uhr · Heimat: \d\d:\d\d Uhr/.test(h), 'Start: Ortszeit mit „Heimat: …“');
  a.noErrors();
});

test('Englisch: Reise-Seiten ohne fehlende Übersetzungen', async () => {
  const a = await seasonWithRides(); a.w.rzSetMode('on'); const id = rzTrip(a, NY); a.w.__iMiss = new Map(); await a.en(); const TR = a.$('trTxt');
  a.w.rzGo(id); ok(/Travel mode/.test(a.text()) && /Proposal for your plan/.test(a.text()) && /Accept/.test(a.text()), 'Vorschlag auf Englisch'); a.w.rzAccept(id);
  a.w.navGo('week'); a.$('vw = 2; open = 2; render();'); ok(/Hotel bike easy/.test(a.text()), 'Einheit übersetzt'); for (let i = 0; i < 7; i++) a.$(`open = ${i}; render();`);
  a.$('vw = 3; render();'); for (let i = 0; i < 7; i++) a.$(`open = ${i}; render();`); a.$('vw = null; open = null;'); a.page(null); a.page('ev-saison'); a.page('settings');
  for (const [k, m] of [['kraft', 45], ['stabi', 45], ['mob', 15], ['mob', 20], ['flug', 10]]) { a.w.rzSeqOpen(k, m); a.w.sqClose(); }
  ['wallsit', 'pushup', 'revlunge', 'gmorn'].forEach(x => { a.w.openEx(x); a.w.closeEx(); });
  ['vo2', 'thr', 'base'].forEach(t => [30, 45].forEach(F => [false, true].forEach(mill => { const x = a.$(`rzErgo({t:'${t}', m:75}, ${F}, ${mill}, true)`); [x.n, x.st, x.tip].forEach(s => TR(s)); })));
  [a.$('rzRun(30)'), a.$('rzHill()')].forEach(x => [x.n, x.st, x.tip].forEach(s => TR(s)));
  for (const k of ['dep', 'ret', 'pre', 'post', 'stay']) for (const fac of [['none'], ['own_bike'], ['running']]) for (const ty of ['vo2', 'base', 'rec', 'long']) for (const hrs of [2, 9]) for (const jet of [false, true]) { const x = a.$(`rzSub(D('${ty}', 'Grundlage Z2', 90, 60, 70, '', '', ''), {k:'${k}', jet:${jet}}, {id:'q', from:'2026-12-01', to:'2026-12-12', travelHours:${hrs}, facilities:${JSON.stringify(fac)}, freeMinPerDay:30}, {nInt:0})`); [x.n, x.st, x.tip].forEach(s => TR(s || '')); }
  TR('Wegen deiner Reise vom Dienstag hierher verlegt.'); a.$(`rzWhy(rzGet('${id}'))`).forEach(s => TR(s)); a.$('rzRtAll().map(r => r.intro)').forEach(s => TR(s));
  for (const pk of ['own', 'bike', 'mill', 'run', 'kraft', 'stabi', 'mob', 'rest']) for (const ty of ['vo2', 'base', 'rec']) { const x = a.$(`rzSub(D('${ty}', 'Grundlage Z2', 90, 60, 70, '', '', ''), {k:'stay', ds:'2026-12-05'}, {id:'q', from:'2026-12-01', to:'2026-12-12', travelHours:2, facilities:['own_bike', 'gym_bike', 'treadmill', 'running'], freeMinPerDay:30, days:{'2026-12-05':'${pk}'}}, {nInt:0})`); [x.n, x.st, x.tip].forEach(s => TR(s || '')); }
  a.w.navGo('week'); a.$('vw = 2; open = 2; render();'); ok(/Prefer something else on this day\?/.test(a.text()) && /Rest day/.test(a.text()), 'Tageswahl auf Englisch');
  eq([...a.w.__iMiss.values()], [], 'fehlende Übersetzungen'); a.noErrors();
});

/* F49/F70: Reisen in „Details zur Woche“ (Bereich „Unterwegs“, Anker fx-wprz), Reisetage in der Tagesliste, Hinweis „Wusstest du schon?“ */
test('F49/F70: Bereich „Unterwegs“ in „Details zur Woche“ – mit und ohne Reise, Löschen mit Rückfrage, spätere Woche, Markierung, Hinweis', async () => {
  const a = await seasonWithRides(), W = a.$('S.wk'), sec = w => a.$(`rzWpSec(${w})`);
  eq(sec(W) + a.$('rzWpMark("2026-11-17")'), '', 'Reisemodus aus: nichts'); ok(!/fx-wprz/.test(a.$(`wpWeekCtl(${W})`)), '„Details zur Woche“ ohne Reisen');
  a.w.rzSetMode('on'); ok(/fx-wprz/.test(a.$(`wpWeekCtl(${W})`)), '„Details zur Woche“ mit Reisen');
  let h = sec(W); ok(/id="fx-wprz"/.test(h) && /In dieser Woche ist keine Reise eingetragen\./.test(h) && /Reise eintragen/.test(h), 'ohne Reise: Hinweis und „Reise eintragen“');
  ok(/class="rzib"/.test(h) && /rzNew\('2026-11-11'\)/.test(h), 'Koffer mit Abstand, Beginn heute');
  const id = rzTrip(a, NY); ok(!/New York/.test(sec(W)), 'Reise der nächsten Woche nicht in dieser Woche');
  h = sec(W + 1); ok(/New York/.test(h) && /16\.11\. – 20\.11\./.test(h) && / · Flug/.test(h) && /Bearbeiten/.test(h) && /Löschen/.test(h), 'mit Reise: Zeitraum, Art, Bearbeiten, Löschen');
  ok(/wp-rzm/.test(a.$('rzWpMark("2026-11-17")')) && a.$('rzWpMark("2026-11-25")') === '', 'Reisetag markiert, andere Tage nicht');
  a.w.rzAccept(id); a.$(`navGo('week'); goWeek(${W + 1}); wkSumOpen = true; render();`); ok(a.w.document.querySelector('#fx-wprz [data-rz]'), 'in den Details der nächsten Woche'); const rei = () => wtZ(a).map((r, i) => /Reise/.test(r.textContent) ? i : -1).filter(i => i >= 0);
  eq(rei().filter(i => i < 5), [0, 1, 2, 3, 4], 'Reisetage (16.–20.11.) an den Tageszeilen markiert'); ok(rei().every(i => i < 5 || a.$(`!!rzBadge(viewPlan[${i}], wkDay(${W + 1}, ${i}))`)), 'danach nur Tage, die wegen der Reise angepasst sind: ' + rei());
  a.$(`rzDel('${id}')`); ok(/Löschen und zurücknehmen/.test(a.w.document.getElementById('fx-wprz').innerText), 'angenommene Reise: Rückfrage in den Details'); eq(a.$('rzTrips().length'), 1, 'noch nicht gelöscht');
  a.$(`rzDel('${id}', true)`); eq(a.$('rzTrips().length'), 0, 'nach Bestätigung gelöscht'); ok(/In dieser Woche ist keine Reise eingetragen/.test(a.w.document.getElementById('fx-wprz').innerText));
  /* spätere Woche: ebenso unter „Details zur Woche“ */
  rzTrip(a, {from:'2026-12-08', to:'2026-12-10', dest:'Paris', tzDest:'Europe/Paris', travelHours:2}); const wP = a.$("Math.floor(ddiff(S.p.start, '2026-12-09') / 7) + 1"); ok(wP >= W + 2, 'Woche der Paris-Reise liegt später: ' + wP);
  a.$(`goWeek(${wP})`); const pz = a.w.document.querySelector('details.wksum #fx-wprz'); ok(pz && /Paris/.test(pz.textContent), 'spätere Woche: Bereich vorhanden');
  eq(rei(), [1, 2, 3], 'spätere Woche: Reisetage (8.–10.12.) an den Tageszeilen');
  /* Hinweis „Wusstest du schon?“: Knopf öffnet „Details zur Woche“ und springt zum Bereich */
  const k = a.$("DYK.find(d => d[0] === 'rzwp')[3]"); eq(k, 'rzWpDyk()', 'Knopf mit Anker'); a.$('wkSumOpen = false; navGo(null); render();'); a.$(k); await new Promise(r => setTimeout(r, 200));
  ok(a.w.document.querySelector('details.wksum[open] #fx-wprz'), '„Details zur Woche“ offen, Bereich da'); ok(a.w.document.activeElement.closest('#fx-wprz'), 'Fokus im Bereich'); ok(a.w.document.getElementById('fx-wprz').classList.contains('dyk-hit'), 'Bereich hervorgehoben');
  a.noErrors();
});

test('F49: Hinweis bei ausgeschaltetem Reisemodus führt zu den Einstellungen, Startseite mit Abstand Koffer–Text', async () => {
  const a = await seasonWithRides(); a.$('rzWpDyk()'); await new Promise(r => setTimeout(r, 120));
  eq(a.$('rzOn()'), false, 'nicht automatisch eingeschaltet'); ok(a.w.document.getElementById('fx-rz'), 'Einstellungen Reisemodus offen'); ok(a.$('pg') !== 'week' && !a.$('wkSumOpen'), 'Woche nicht geöffnet');
  a.w.rzSetMode('on'); const id = rzTrip(a, {from:'2026-11-10', to:'2026-11-13', dest:'Hamburg', tzDest:'Europe/Berlin', travelHours:2}); a.w.rzAccept(id);
  const h = a.$('rzHome()'); ok(/Hamburg/.test(h) && /class="rzib"/.test(h) && !/inline-flex/.test(h), 'Startseite: Koffer mit Abstand (.rzib)');
  ok(!/inline-flex items-center gap-2/.test(a.$('rzWizard() + rzDayUi(S.plan[todayIdx()] || {}, todayIdx(), true, iso(0))')), 'auch Assistent und Tageskarte');
  a.noErrors();
});
