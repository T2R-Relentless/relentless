/* F18: Verlaufsgrafik im Logbuch */
R.file = 'logbook';
const ride = (id, day, km, sec, hm, ex = {}) => ({id, n:'Fahrt ' + id, day, ts:day + 'T08:00:00.000Z', km, sec, hm, tss:50, ...ex});
const RIDES = [
  ride('a', '2026-12-27', 40, 5400, 300),   /* So → ISO-Woche ab 21.12.2026, Dezember */
  ride('b', '2026-12-28', 30, 3600, 200),   /* Mo → Woche ab 28.12.2026, Dezember */
  ride('c', '2027-01-03', 50, 7200, 600),   /* So → gleiche Woche ab 28.12.2026 (über den Jahreswechsel), Januar */
  ride('d', '2027-01-04', 20, 2700, 100),   /* Mo → Woche ab 04.01.2027 */
  ride('e', '2027-03-28', 60, 9000, 900),   /* So, Tag der Umstellung auf Sommerzeit → Woche ab 22.03.2027 */
  ride('f', '2027-03-29', 25, 3000, 150),   /* Mo → Woche ab 29.03.2027 */
  ride('g', '2027-03-30', 35, 4500, 0, {in:1}) /* Rolle */
];
async function lbApp(now = at(2027, 4, 7)){
  const a = await boot({now}); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10'});
  a.$(`S.man = ${JSON.stringify(RIDES)}; S.lb = {s1:{k:'s', day:'2027-03-29', n:'Kraft', sec:2700, sk:'str', at:1}}; save();`); return a;
}
const pick = (o, ...k) => Object.fromEntries(k.map(x => [x, o[x]]));

test('Summen je ISO-Woche (Montag bis Sonntag) über Jahreswechsel und Zeitumstellung', async () => {
  const a = await lbApp(), W = a.$("lbSums('w', {roll:true, all:false})");
  eq(pick(W['2026-12-21'], 'km', 'sec', 'hm', 'n'), {km:40, sec:5400, hm:300, n:1});
  eq(pick(W['2026-12-28'], 'km', 'sec', 'hm', 'n'), {km:80, sec:10800, hm:800, n:2}, 'Woche über den Jahreswechsel');
  eq(W['2027-01-04'].km, 20); eq(W['2027-03-22'].km, 60, 'Sonntag der Zeitumstellung in seiner Woche'); eq(W['2027-03-29'].km, 60, 'inkl. Rolle');
  const W2 = a.$("lbSums('w', {roll:false, all:false})"); eq(W2['2027-03-29'].km, 25, 'ohne Rolle');
  const W3 = a.$("lbSums('w', {roll:true, all:true})"); eq(W3['2027-03-29'].sec, 3000 + 4500 + 2700, 'Zeit mit Kraft bei „Alle Einheiten“'); eq(W3['2027-03-29'].km, 60, 'Kraft zählt nicht bei Distanz');
});

test('Summen je Monat', async () => {
  const a = await lbApp(), M = a.$("lbSums('m', {roll:true, all:false})");
  eq([M['2026-12'].km, M['2027-01'].km, M['2027-03'].km], [70, 70, 120]); eq(M['2027-03'].hm, 1050);
});

test('Perioden: 12 Wochen bzw. Monate, lückenlos, auch über die Zeitumstellung', async () => {
  const a = await lbApp(), w = a.$("lbPeriods('w', 0)"), m = a.$("lbPeriods('m', 0)");
  eq(w.length, 12); eq(w[11], '2027-04-05'); for (let i = 1; i < 12; i++) eq(a.$(`addD('${w[i - 1]}', 7)`), w[i], 'Abstand 7 Tage');
  eq(m, ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04']);
  eq(a.$("lbPeriods('w', 1)")[11], a.$(`addD('${w[0]}', -7)`), 'eine Seite zurück schließt lückenlos an');
  eq(a.$("lbPrevYear('m', '2027-03')"), '2026-03'); eq(a.$("lbPrevYear('w', '2027-03-29')"), '2026-03-30');
});

test('Logbuch: Kopfzeile, Balken antippen filtert die Liste, Blättern, Tabelle', async () => {
  const a = await lbApp(); let t = a.page('logbook');
  ok(/Diese Woche: 0 km · 0:00 h · 0 Hm/.test(t), 'Kopfzeile aktuelle Woche: ' + t.slice(0, 200));
  a.$("lbSet('sel', '2027-03-29')"); t = a.text(); ok(/30\.03\.–04\.04\.2027|29\.03\.–04\.04\.2027/.test(t) && /60 km · 2:05 h · 150 Hm/.test(t), 'Werte der angetippten Woche: ' + t.slice(0, 300));
  ok(t.includes('Fahrt f') && t.includes('Fahrt g') && !t.includes('Fahrt e'), 'Liste auf die Woche gefiltert');
  a.$("lbSet('mode', 'm'); lbSet('met', 'hm')"); eq(a.w.document.querySelectorAll('#lb-chart table tbody tr').length, 12, 'Tabelle für Screenreader');
  ok(/Dieser Monat/.test(a.text()), 'Monatsansicht'); a.$("lbSet('off', 1)"); eq(a.$('lbCh.off'), 1); a.$("lbSet('off', -1)"); eq(a.$('lbCh.off'), 0);
  a.$("lbSet('yoy', true)"); ok(a.w.document.querySelectorAll('#lb-chart svg .lbc-prev').length === 12, 'Vorjahr als zweite Reihe');
  ok(/keine Fahrten gespeichert/.test(a.text()) && !a.w.document.querySelector('#lb-chart .lbc-lg'), 'ohne Vorjahresfahrten: Hinweis statt Legende');
  a.$(`S.man.push({id:'py', n:'Fahrt py', day:'2026-04-01', ts:'2026-04-01T08:00:00.000Z', km:50, sec:7200, hm:400, tss:60}); save(); render()`);
  ok(a.w.document.querySelector('#lb-chart .lbc-lg') && /Vorjahr \(Apr 2026\): 400 hm/.test(a.text()), 'Legende und Vergleich mit dem Vorjahresmonat: ' + (a.text().match(/Vorjahr \(.{0,40}/) || [''])[0]);
  ok(a.w.document.querySelectorAll('#lb-chart .lbc-nav').length === 2 && a.w.document.querySelectorAll('#lb-chart .lbc-gl').length >= 2, 'Pfeile über der Grafik, Achse mit Werten'); a.noErrors();
});

test('Rolle wird erkannt: Fahrt ohne GPS-Position', async () => {
  const a = await boot(); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10'});
  const mk = (pos) => { const pts = []; for (let i = 0; i < 1200; i++) pts.push(`<Trackpoint><Time>${new Date(Date.UTC(2026, 10, 10, 7) + i * 1000).toISOString()}</Time>${pos ? `<Position><LatitudeDegrees>${50 + i * 1e-4}</LatitudeDegrees><LongitudeDegrees>8</LongitudeDegrees></Position>` : ''}<DistanceMeters>${i * 9}</DistanceMeters></Trackpoint>`); return `<TrainingCenterDatabase><Activities><Activity Sport="Biking"><Lap><Track>${pts.join('')}</Track></Lap></Activity></Activities></TrainingCenterDatabase>`; };
  const x = s => new a.w.DOMParser().parseFromString(s, 'application/xml');
  eq(a.w.summarize(a.w.parseTCX(x(mk(false))), 'zwift.tcx').in, 1, 'ohne Position: Rolle'); eq(a.w.summarize(a.w.parseTCX(x(mk(true))), 'draussen.tcx').in, undefined, 'mit Position: draußen');
});

test('Logbuch-Grafik hell, dunkel und englisch ohne Fehler', async () => {
  const a = await lbApp(); a.$("S.theme = 'dark'"); a.page('logbook'); await a.en(); a.page('logbook'); ok(/This week/.test(a.text()), 'englisch'); a.noErrors();
});

test('Durchschnitt ab der ersten Periode mit Fahrten', async () => {
  const a = await lbApp(); a.page('logbook'); a.$("lbSet('mode', 'm')");
  /* Dez 70, Jan 70, Feb 0, Mär 120, Apr 0 → 260 / 5 = 52 km; die leeren Monate davor zählen nicht */
  ok(/Durchschnitt: 52 km je Monat/.test(a.text()), a.text().match(/Durchschnitt[^\n]*/)[0]);
});

test('Filter Geplant/Zusätzlich wirkt auf Liste und Grafik', async () => {
  const a = await lbApp();
  a.$(`S.lb = Object.assign(S.lb || {}, {f:{k:'p', day:'2027-03-29', n:'Plan'}, g:{k:'x', day:'2027-04-01', n:'Extra'}}); save();`);
  const wk = '2027-03-29', km = f => a.$(`lbF='${f}'; (lbSums('w', lbCh)['${wk}'] || {km:0}).km`);
  const all = km('all'), pl = km('plan'), x = km('x');
  ok(all > 0 && pl > 0 && x > 0 && pl + x === all, `Woche aufgeteilt: alle ${all}, geplant ${pl}, zusätzlich ${x}`);
  a.$("lbF='x'"); a.page('logbook'); ok(/nur zusätzliche Fahrten/.test(a.text()) && !/Keine Fahrten für diesen Filter/.test(a.text()), 'Hinweis an der Grafik, Fahrten ohne Zuordnung zählen als zusätzlich');
  ok(/Zusätzliche Fahrt/.test(a.text()), 'zusätzliche Fahrt in der Liste');
  a.$("lbF='plan'"); a.$('render()'); ok(/nur geplante Einheiten/.test(a.text()) && !/Zusätzliche Fahrt/.test(a.text()), 'geplant: ohne die zusätzliche Fahrt');
  eq(a.$("(lbSums('w', {roll:true, all:false})['2027-03-29'] || {}).km"), all, 'eigene Optionen ohne Filter');
  a.$("lbF='all'"); a.noErrors();
});

/* ---------- F64: Logbuch-Filter (Suchfeld, Jahr, Monat, Zähler) ---------- */
/* Liste ohne Filter: g, s1 (Kraft), f, e (März 2027), d, c (Januar 2027), b, a (Dezember 2026) = 8 Einträge */
async function lbfApp(){
  const a = await lbApp();
  a.$(`S.man.find(x => x.id === 'c').n = 'Feierabendrunde Taunus'; S.man.find(x => x.id === 'e').n = 'Bergtour Feldberg'; delete S.man.find(x => x.id === 'b').tss; save();`);
  a.page('logbook'); return a;
}
const lbfIds = a => a.$("lbfApply(lbfMemo.L0).map(x => x.id).join(',')");
const lbfShown = a => a.$("[...document.querySelectorAll('#lbf-list button.panel, #lbf-list div.panel')].length");
const lbfCntT = a => a.$("(document.getElementById('lbf-cnt') || {}).innerText || ''").replace(/\s+/g, ' ').trim();
/* Eingabe wie auf dem Gerät: Wert ins Feld, input-Ereignis */
const lbfType = (a, v) => a.$(`(() => { const q = document.getElementById('lbf-q'); q.focus(); q.value = ${JSON.stringify(v)}; q.dispatchEvent(new Event('input', {bubbles:true})); })()`);

test('F64 Logbuch-Filter: Suche nach Name, Datum und Monat (DE), Zähler, leere Trefferliste', async () => {
  const a = await lbfApp(); eq(a.$('lbfMemo.L0.length'), 8, 'ungefiltert'); eq(lbfCntT(a), '', 'ohne Filter kein Zähler');
  lbfType(a, 'feierabend'); eq(lbfIds(a), 'c', 'Wortanfang im Namen'); eq(lbfCntT(a), '1 von 8 Fahrten · Filter zurücksetzen', 'Zähler'); eq(lbfShown(a), 1, 'eine Zeile in der Liste');
  lbfType(a, 'TAUNUS'); eq(lbfIds(a), 'c', 'Groß-/Kleinschreibung egal, Wortmitte');
  lbfType(a, 'bergtour feldberg'); eq(lbfIds(a), 'e', 'mehrere Wörter: alle müssen passen');
  lbfType(a, 'bergtour taunus'); eq(lbfIds(a), '', 'mehrere Wörter, eines passt nicht');
  lbfType(a, '28.03.'); eq(lbfIds(a), 'e', 'Datum TT.MM.'); lbfType(a, '28.03.2027'); eq(lbfIds(a), 'e', 'Datum TT.MM.JJJJ');
  lbfType(a, '3.1.2027'); eq(lbfIds(a), 'c', 'Datum ohne führende Null'); lbfType(a, '2026-12-27'); eq(lbfIds(a), 'a', 'ISO-Datum');
  lbfType(a, 'märz'); eq(lbfIds(a), 'g,s1,f,e', 'Monatsname mit Umlaut, auch Übungseinheit'); eq(lbfCntT(a), '4 von 8 Fahrten · Filter zurücksetzen');
  lbfType(a, 'maerz'); eq(lbfIds(a), 'g,s1,f,e', 'Umschreibung ae'); lbfType(a, 'March'); eq(lbfIds(a), 'g,s1,f,e', 'englischer Monatsname auch in der deutschen App');
  lbfType(a, 'dezember'); eq(lbfIds(a), 'b,a', 'Dezember 2026; Fahrt b ohne TSS (kein Leistungsmesser) wird gefunden');
  lbfType(a, 'sonntag'); eq(lbfIds(a), 'e,c,a', 'Wochentag');
  lbfType(a, 'rolle'); eq(lbfIds(a), 'g', 'Rollenfahrt');
  lbfType(a, 'xyzgibtsnicht'); eq(lbfIds(a), ''); let t = a.text();
  ok(/Keine Fahrten für diese Suche/.test(t) && a.$("!!document.querySelector('#lbf-list button[onclick=\"lbfReset()\"]')"), 'leere Trefferliste mit Knopf zum Zurücksetzen: ' + t.slice(-300));
  eq(lbfCntT(a), '0 von 8 Fahrten · Filter zurücksetzen');
  ok(a.$("document.querySelector('#lbf-list button').offsetHeight") >= 44, 'Knopf mindestens 44 pt');
  lbfType(a, '   '); eq(lbfIds(a), 'g,s1,f,e,d,c,b,a', 'nur Leerzeichen filtert nicht'); eq(lbfCntT(a), '', 'und zeigt keinen Zähler');
  ok(a.$("lbChart().length") > 0 && a.$("(lbSums('w', lbCh)['2027-03-22'] || {}).km") === 60, 'Grafik bleibt ungefiltert'); a.noErrors();
});

test('F64 Logbuch-Filter: Eingabe erneuert nur die Liste, Fokus bleibt im Feld (kein render)', async () => {
  const a = await lbfApp(); a.$('window.__rn = 0; const __r0 = render; render = function(){ window.__rn++; return __r0.apply(this, arguments); }');
  const q0 = a.$("window.__q0 = document.getElementById('lbf-q')");
  for (const v of ['m', 'mä', 'mär', 'märz']) lbfType(a, v);
  eq(a.$('window.__rn'), 0, 'kein render() beim Tippen'); ok(q0 && a.$("document.getElementById('lbf-q') === window.__q0 && window.__q0.isConnected"), 'dasselbe Eingabefeld');
  ok(a.$("document.activeElement === window.__q0"), 'Fokus bleibt im Suchfeld'); eq(a.$("window.__q0.value"), 'märz'); eq(lbfShown(a), 4, 'Liste erneuert');
  a.$("lbfSet('y', '2027')"); eq(a.$('window.__rn'), 0, 'auch die Auswahl von Jahr ohne render'); eq(a.$("document.getElementById('lbf-n').textContent"), ' (1)', 'Anzahl aktiver Filter am Titel');
  a.$('render()'); eq(a.$("document.getElementById('lbf-q').value"), 'märz', 'Suchtext übersteht render()'); eq(a.$("document.getElementById('lbf-y').value"), '2027'); a.noErrors();
});

test('F64 Logbuch-Filter: Jahr und Monat, Kombination mit Suche, Zurücksetzen', async () => {
  const a = await lbfApp();
  eq(a.$("[...document.querySelectorAll('#lbf-y option')].map(o => o.value).join(',')"), ',2027,2026', 'Jahre aus den Fahrten, neueste zuerst');
  eq(a.$("document.querySelectorAll('#lbf-m option').length"), 13, 'Alle Monate + 12');
  ok(!a.$("document.getElementById('fx-lbf').open"), 'Filterbereich zunächst zu');
  a.$("lbfSet('y', '2027')"); eq(lbfIds(a), 'g,s1,f,e,d,c'); eq(lbfCntT(a), '6 von 8 Fahrten · Filter zurücksetzen');
  a.$("lbfSet('m', '01')"); eq(lbfIds(a), 'd,c', 'Januar 2027'); eq(a.$("document.getElementById('lbf-n').textContent"), ' (2)');
  a.$("lbfSet('m', '12')"); eq(lbfIds(a), '', 'Dezember 2027 leer'); ok(/Keine Fahrten für diese Suche/.test(a.text()));
  a.$("lbfSet('y', '2026')"); eq(lbfIds(a), 'b,a'); lbfType(a, 'sonntag'); eq(lbfIds(a), 'a', 'Suche und Monat zusammen');
  a.$("lbfSet('y', 'abc'); lbfSet('m', '13x')"); eq([a.$('lbfY'), a.$('lbfM')], ['', ''], 'ungültige Werte werden verworfen'); eq(lbfIds(a), 'e,c,a');
  a.$("lbfSet('y', '2027'); lbfSet('m', '03')"); a.$('render()'); ok(a.$("document.getElementById('fx-lbf').open"), 'mit aktivem Filter aufgeklappt');
  /* Zurücksetzen über den Knopf im Zähler */
  a.$("document.querySelector('#lbf-cnt button.lbf-rs').click()"); eq([a.$('lbfQ'), a.$('lbfY'), a.$('lbfM')], ['', '', '']);
  eq(a.$("document.getElementById('lbf-q').value"), ''); eq(a.$("document.getElementById('lbf-y').value"), ''); eq(a.$("document.getElementById('lbf-m').value"), '');
  eq(lbfShown(a), 8, 'ganze Liste wieder da'); eq(lbfCntT(a), ''); a.noErrors();
});

test('F64 Logbuch-Filter: Kombination mit den Art-Chips, Zurücksetzen lässt den Chip stehen', async () => {
  const a = await lbfApp(); a.$(`S.lb = Object.assign(S.lb || {}, {f:{k:'p', day:'2027-03-29', n:'Sweet Spot 3x12'}, g:{k:'x', day:'2027-03-30', n:'Extra'}}); save(); render();`);
  lbfType(a, 'sweet'); eq(lbfIds(a), 'f', 'Name der geplanten Einheit (S.lb) wird gefunden');
  lbfType(a, 'märz'); a.$("lbF = 'x'; render()"); eq(a.$("document.getElementById('lbf-q').value"), 'märz', 'Suche bleibt beim Chip-Wechsel');
  eq(lbfIds(a), 'g,e', 'zusätzlich + März'); eq(a.$('lbfMemo.L0.length'), 6, 'Zähler bezieht sich auf die Liste des Chips'); eq(lbfCntT(a), '2 von 6 Fahrten · Filter zurücksetzen');
  lbfType(a, 'zusätzliche'); eq(lbfIds(a), 'g', 'Art „Zusätzliche Fahrt“ ist durchsuchbar');
  a.$("lbF = 'plan'; render()"); lbfType(a, 'kraft'); eq(lbfIds(a), 's1'); lbfType(a, 'sweet'); eq(lbfIds(a), 'f');
  a.$('lbfReset()'); eq(a.$('lbF'), 'plan', 'Chip bleibt nach „Filter zurücksetzen“'); eq(a.$("[...document.querySelectorAll('button[aria-pressed=\"true\"]')].filter(b => /lbF=/.test(b.getAttribute('onclick'))).map(b => b.textContent.trim()).join()"), 'Geplant');
  a.$("lbF = 'all'"); a.noErrors();
});

test('F64 Logbuch-Filter: Englisch (Monat, Zähler, leere Liste), dunkel', async () => {
  const a = await lbfApp(); a.$("S.theme = 'dark'"); await a.en(); a.page('logbook');
  eq(a.$("document.getElementById('lbf-q').placeholder"), 'Name, date or month');
  lbfType(a, 'march'); eq(lbfIds(a), 'g,s1,f,e'); eq(lbfCntT(a), '4 of 8 rides · Reset filters', 'Zähler englisch');
  lbfType(a, 'märz'); eq(lbfIds(a), 'g,s1,f,e', 'deutscher Monatsname auch in der englischen App');
  lbfType(a, 'sunday'); eq(lbfIds(a), 'e,c,a', 'englischer Wochentag');
  lbfType(a, 'zzz'); const t = a.text(); ok(/No rides for this search/.test(t) && /Reset filters/.test(t) && !/Keine Fahrten/.test(t), 'leere Liste englisch: ' + t.slice(-200));
  a.$("lbfSet('y', '2026')"); a.$('render()'); eq(a.$("[...document.querySelectorAll('#lbf-m option')].slice(1, 4).map(o => o.textContent).join(',')"), 'January,February,March', 'Monate englisch');
  eq(a.$("document.querySelector('#lbf-y option').textContent"), 'All years'); a.noErrors();
});

test('F64 Logbuch-Filter: nichts gespeichert, Neustart ohne Filter, Altdaten und alte Sicherung', async () => {
  const a = await lbfApp(); lbfType(a, 'feierabend'); a.$("lbfSet('y', '2027')"); a.$('save()'); await a.tick(20);
  const st = JSON.stringify(a.store()); ok(!/feierabend/i.test(st.replace(/Feierabendrunde Taunus/g, '')) && !/lbf[QYM]|lbfOpen/.test(st), 'Suchtext und Filter nicht im Speicher');
  const b = await boot({now:at(2027, 4, 7), store:a.store()}); b.page('logbook'); eq([b.$('lbfQ'), b.$('lbfY'), b.$('lbfM')], ['', '', ''], 'nach Neustart leer'); eq(b.$('lbfMemo.L0.length'), 8);
  /* Altdaten: Fahrten ohne Name, ohne ts, mit kaputtem Datum; alte Sicherung ohne neue Felder */
  b.$(`S.man.push({id:'alt1', day:'2025-06-15', km:30, sec:3600, hm:100}, {id:'alt2', n:null, day:'2025-07-01', km:10, sec:1200, hm:0}); save(); render();`);
  lbfType(b, '2025'); eq(b.$("lbfApply(lbfMemo.L0).map(x => x.id).sort().join(',')"), 'alt1,alt2', 'Fahrten ohne Name über das Jahr');
  lbfType(b, 'juni'); eq(lbfIds(b), 'alt1'); lbfType(b, 'fahrt'); eq(lbfIds(b), 'g,f,d,b,a', 'Suche „fahrt“: Fahrten ohne Namen stören nicht');
  eq(b.$("[...document.querySelectorAll('#lbf-y option')].map(o => o.value).join(',')"), ',2027,2026,2025', 'Jahr der Altdaten in der Auswahl');
  const bk = JSON.parse(b.$('JSON.stringify(S)')); const c = await boot({now:at(2027, 4, 7)}); makePlan(c, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10'});
  c.$(`S.man = ${JSON.stringify(bk.man)}; save();`); c.page('logbook'); lbfType(c, 'bergtour'); eq(lbfIds(c), 'e', 'nach Übernahme der Fahrten');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('F64 Logbuch-Filter: Hinweis „Wusstest du schon?“ führt ins Suchfeld', async () => {
  const a = await lbfApp(); ok(a.$("dykList().some(t => t[0] === 'lbf')"), 'Hinweis ab 5 Fahrten'); a.w.navGo(null);
  a.$("dykGo(DYK.find(t => t[0] === 'lbf')[3])"); await a.tick(150); eq(a.$('pg'), 'logbook'); ok(a.$("document.activeElement && document.activeElement.id === 'lbf-q'"), 'Cursor im Suchfeld');
  const b = await boot(); makePlan(b, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10'}); ok(!b.$("dykList().some(t => t[0] === 'lbf')"), 'ohne Fahrten kein Hinweis'); a.noErrors();
});
