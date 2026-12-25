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

test('Englisch: Vorlesetexte der Grafik (Live-Zeile, Tabelle) ohne deutsche Wörter, auch TSS mit Vorjahr und Plan', async () => {
  const a = await lbApp(); await a.en(); const DE = /Woche|Monat|Vorjahr|Geplant|Diese|Dieser|deutlich|Distanz|Zeit|Höhen|Durchschnitt|Früher|Später|\bje\b|Std\.|\bHm\b|\bhm\b/;
  for (const [met, mode] of [['tss', 'w'], ['tss', 'm'], ['km', 'w'], ['h', 'm'], ['hm', 'a']]) {
    a.$(`lbCh.met = '${met}'; lbCh.mode = '${mode}'; lbCh.yoy = true; lbCh.off = 0; lbCh.sel = null`); a.page('logbook');
    const t = [...a.w.document.querySelectorAll('#lb-chart .sr-only')].map(e => e.textContent).join(' | '); ok(a.w.document.querySelector('#lb-chart .sr-only table'), 'Tabelle');
    ok(!DE.test(t), `${met}/${mode}: ` + (t.match(DE) || [''])[0] + ' in ' + t.slice(0, 200));
  }
  a.$("lbCh.met = 'tss'; lbCh.mode = 'w'"); a.page('logbook'); ok(/^This week: \d+ TSS$/.test(a.w.document.querySelector('#lb-chart [aria-live]').textContent)); a.noErrors();
});

test('Logbuch-Grafik hell, dunkel und englisch ohne Fehler', async () => {
  const a = await lbApp(); a.$("S.theme = 'dark'"); a.page('logbook'); await a.en(); a.page('logbook'); ok(/This week/.test(a.text()), 'englisch'); a.noErrors();
});

test('Durchschnitt ab der ersten Periode mit Fahrten', async () => {
  const a = await lbApp(); a.page('logbook'); a.$("lbSet('mode', 'm')");
  /* Dez 70, Jan 70, Feb 0, Mär 120, Apr 0 → 260 / 5 = 52 km; die leeren Monate davor zählen nicht */
  const t = a.w.document.querySelector('#lb-chart .lbc-avgt').textContent; ok(/^ØDurchschnitt 52 km je Monat$/.test(t), t);
});

test('Kacheln: Knöpfe mit aria-pressed, Tipp wählt die Kennzahl, Vergleich zum Schnitt', async () => {
  const a = await lbApp(); a.page('logbook'); a.$("lbSet('mode', 'm')"); const d = a.w.document, K = () => [...d.querySelectorAll('#lb-chart .lbc-k')];
  eq(K().length, 4); eq(K().map(b => b.tagName + b.getAttribute('aria-pressed')), ['BUTTONtrue', 'BUTTONfalse', 'BUTTONfalse', 'BUTTONfalse'], 'km gewählt');
  ok(/^[+−]\d+ % zum Schnitt$/.test(K()[0].querySelector('.lbc-ks').textContent), K()[0].textContent); eq(K()[1].querySelector('.lbc-ks').textContent, 'Zeit', 'nicht gewählte Kachel mit Bezeichnung');
  K()[2].click(); eq(a.$('lbCh.met'), 'hm', 'Tipp auf Höhenmeter'); eq(K().map(b => b.getAttribute('aria-pressed')), ['false', 'false', 'true', 'false']);
  ok(/^[+−]\d+ % zum Schnitt$/.test(K()[2].querySelector('.lbc-ks').textContent)); eq(K()[0].querySelector('.lbc-ks').textContent, 'Distanz');
  const n = [...d.querySelectorAll('#lb-chart .lbc-nav')]; eq(n.length, 2); ok(/^Früher, \S+/.test(n[0].textContent) && /^Später, \S+/.test(n[1].textContent), 'Name der Pfeile enthält das sichtbare Datum: ' + n.map(b => b.textContent).join(' | ')); a.noErrors();
});

test('Kacheln ohne Schnitt (keine Fahrten): Bezeichnung statt Prozent', async () => {
  const a = await boot({now: at(2027, 4, 7)}); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10'});
  a.$(`S.man = ${JSON.stringify([ride('z', '2027-03-29', 0, 3600, 0, {in:1})])}; save();`); a.page('logbook'); /* nur Rolle ohne Distanz: Schnitt 0 km */
  const k = a.w.document.querySelector('#lb-chart .lbc-k[aria-pressed=true] .lbc-ks'); ok(k, 'gewählte Kachel'); eq(k.textContent, 'Distanz'); ok(!/zum Schnitt/.test(k.textContent)); a.noErrors();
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
  lbfType(a, 'feierabend'); eq(lbfIds(a), 'c', 'Wortanfang im Namen'); eq(lbfCntT(a), '1 von 8 Einträgen · Zurücksetzen', 'Zähler'); eq(lbfShown(a), 1, 'eine Zeile in der Liste');
  lbfType(a, 'TAUNUS'); eq(lbfIds(a), 'c', 'Groß-/Kleinschreibung egal, Wortmitte');
  lbfType(a, 'bergtour feldberg'); eq(lbfIds(a), 'e', 'mehrere Wörter: alle müssen passen');
  lbfType(a, 'bergtour taunus'); eq(lbfIds(a), '', 'mehrere Wörter, eines passt nicht');
  lbfType(a, '28.03.'); eq(lbfIds(a), 'e', 'Datum TT.MM.'); lbfType(a, '28.03.2027'); eq(lbfIds(a), 'e', 'Datum TT.MM.JJJJ');
  lbfType(a, '3.1.2027'); eq(lbfIds(a), 'c', 'Datum ohne führende Null'); lbfType(a, '2026-12-27'); eq(lbfIds(a), 'a', 'ISO-Datum');
  lbfType(a, 'märz'); eq(lbfIds(a), 'g,s1,f,e', 'Monatsname mit Umlaut, auch Übungseinheit'); eq(lbfCntT(a), '4 von 8 Einträgen · Zurücksetzen');
  lbfType(a, 'maerz'); eq(lbfIds(a), 'g,s1,f,e', 'Umschreibung ae'); lbfType(a, 'March'); eq(lbfIds(a), 'g,s1,f,e', 'englischer Monatsname auch in der deutschen App');
  lbfType(a, 'dezember'); eq(lbfIds(a), 'b,a', 'Dezember 2026; Fahrt b ohne TSS (kein Leistungsmesser) wird gefunden');
  lbfType(a, 'sonntag'); eq(lbfIds(a), 'e,c,a', 'Wochentag');
  lbfType(a, 'rolle'); eq(lbfIds(a), 'g', 'Rollenfahrt');
  lbfType(a, 'xyzgibtsnicht'); eq(lbfIds(a), ''); let t = a.text();
  ok(/Keine Fahrten für diese Suche/.test(t) && a.$("!!document.querySelector('#lbf-list button[onclick=\"lbfReset()\"]')"), 'leere Trefferliste mit Knopf zum Zurücksetzen: ' + t.slice(-300));
  eq(lbfCntT(a), '0 von 8 Einträgen · Zurücksetzen');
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
  a.$("lbfSet('y', '2027')"); eq(lbfIds(a), 'g,s1,f,e,d,c'); eq(lbfCntT(a), '6 von 8 Einträgen · Zurücksetzen');
  a.$("lbfSet('m', '01')"); eq(lbfIds(a), 'd,c', 'Januar 2027'); eq(a.$("document.getElementById('lbf-n').textContent"), ' (2)');
  a.$("lbfSet('m', '12')"); eq(lbfIds(a), '', 'Dezember 2027 leer'); ok(/Keine Fahrten für diese Suche/.test(a.text()));
  a.$("lbfSet('y', '2026')"); eq(lbfIds(a), 'b,a'); lbfType(a, 'sonntag'); eq(lbfIds(a), 'a', 'Suche und Monat zusammen');
  a.$("lbfSet('y', 'abc'); lbfSet('m', '13x')"); eq([a.$('lbfY'), a.$('lbfM')], ['', ''], 'ungültige Werte werden verworfen'); eq(lbfIds(a), 'e,c,a');
  a.$("lbfSet('y', '2027'); lbfSet('m', '03')"); a.$('render()'); ok(!a.$("document.getElementById('fx-lbf').open"), 'F67: auch mit aktivem Filter nur aufgeklappt, wenn selbst geöffnet');
  /* Zurücksetzen über den Knopf im Zähler */
  a.$("document.querySelector('#lbf-cnt button.lbf-rs').click()"); eq([a.$('lbfQ'), a.$('lbfY'), a.$('lbfM')], ['', '', '']);
  eq(a.$("document.getElementById('lbf-q').value"), ''); eq(a.$("document.getElementById('lbf-y').value"), ''); eq(a.$("document.getElementById('lbf-m').value"), '');
  eq(lbfShown(a), 8, 'ganze Liste wieder da'); eq(lbfCntT(a), ''); a.noErrors();
});

test('F64 Logbuch-Filter: Kombination mit den Art-Chips, Zurücksetzen lässt den Chip stehen', async () => {
  const a = await lbfApp(); a.$(`S.lb = Object.assign(S.lb || {}, {f:{k:'p', day:'2027-03-29', n:'Sweet Spot 3x12'}, g:{k:'x', day:'2027-03-30', n:'Extra'}}); save(); render();`);
  lbfType(a, 'sweet'); eq(lbfIds(a), 'f', 'Name der geplanten Einheit (S.lb) wird gefunden');
  lbfType(a, 'märz'); a.$("lbF = 'x'; render()"); eq(a.$("document.getElementById('lbf-q').value"), 'märz', 'Suche bleibt beim Chip-Wechsel');
  eq(lbfIds(a), 'g,e', 'zusätzlich + März'); eq(a.$('lbfMemo.L0.length'), 6, 'Zähler bezieht sich auf die Liste des Chips'); eq(lbfCntT(a), '2 von 6 Einträgen · Zurücksetzen');
  lbfType(a, 'zusätzliche'); eq(lbfIds(a), 'g', 'Art „Zusätzliche Fahrt“ ist durchsuchbar');
  a.$("lbF = 'plan'; render()"); lbfType(a, 'kraft'); eq(lbfIds(a), 's1'); lbfType(a, 'sweet'); eq(lbfIds(a), 'f');
  a.$('lbfReset()'); eq(a.$('lbF'), 'plan', 'Chip bleibt nach „Filter zurücksetzen“'); eq(a.$("[...document.querySelectorAll('button[aria-pressed=\"true\"]')].filter(b => /lbF=/.test(b.getAttribute('onclick'))).map(b => b.textContent.trim()).join()"), 'Geplant');
  a.$("lbF = 'all'"); a.noErrors();
});

test('F64 Logbuch-Filter: Englisch (Monat, Zähler, leere Liste), dunkel', async () => {
  const a = await lbfApp(); a.$("S.theme = 'dark'"); await a.en(); a.page('logbook');
  eq(a.$("document.getElementById('lbf-q').placeholder"), 'Name, date or month');
  lbfType(a, 'march'); eq(lbfIds(a), 'g,s1,f,e'); eq(lbfCntT(a), '4 of 8 entries · Reset', 'Zähler englisch');
  lbfType(a, 'märz'); eq(lbfIds(a), 'g,s1,f,e', 'deutscher Monatsname auch in der englischen App');
  lbfType(a, 'sunday'); eq(lbfIds(a), 'e,c,a', 'englischer Wochentag');
  lbfType(a, 'zzz'); const t = a.text(); ok(/No rides for this search/.test(t) && /Reset/.test(t) && !/Keine Fahrten/.test(t), 'leere Liste englisch: ' + t.slice(-200));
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

/* ---------- F67: weitere Filter (Distanz, Dauer, Höhenmeter je 10 km, Belastung, Trainingsart, Bewertung) und Sortieren ----------
   Liste wie bei F64: g (Rolle 35 km, 75 min), s1 (Kraft), f (25 km, 50 min, 150 hm), e (60 km, 150 min, 900 hm, mit Leistung: TSS 212),
   d (20 km, 45 min), c (50 km, 120 min, 600 hm), b (30 km, 60 min, ohne TSS), a (40 km, 90 min, 300 hm) */
async function lbxApp(){
  const a = await lbfApp(); a.$(`S.p.ftp = 250; S.man.find(x => x.id === 'e').np = 230; save(); render();`); return a;
}
const lbxSet = (a, o) => a.$(`lbfS = Object.assign({km:[], du:[], hm:[], ts:[], art:[], bw:[]}, ${JSON.stringify(o)}); lbfUpd(); lbfApply(lbfMemo.L0).map(x => x.id).join(',')`);

test('F67 Logbuch-Filter: Stufen für Distanz, Dauer, Höhenmeter je 10 km und TSS, fehlende Werte, UND', async () => {
  const a = await lbxApp();
  eq(lbxSet(a, {km:['k1']}), 'f,d', 'unter 30 km; Rolle ohne km, Übungseinheit ausgeblendet'); eq(lbxSet(a, {km:['k2']}), 'c,b,a', '30 km gehört zu 30–60');
  eq(lbxSet(a, {km:['k3']}), 'e'); eq(lbxSet(a, {km:['k4']}), '');
  eq(lbxSet(a, {du:['d1']}), 'f,d', 'unter 1 h'); eq(lbxSet(a, {du:['d2']}), 'g,b,a', '60 min gehört zu 1–2 h, Rolle hat eine Dauer'); eq(lbxSet(a, {du:['d3']}), 'e,c');
  eq(lbxSet(a, {hm:['h2']}), 'f,d,b,a', 'wellig (50–99 hm je 10 km)'); eq(lbxSet(a, {hm:['h3']}), 'c'); eq(lbxSet(a, {hm:['h4']}), 'e', 'bergig ab 150'); eq(lbxSet(a, {hm:['h1']}), '');
  eq(a.$("lbfVal({km:8, hm:200}, 'hm')"), null, 'unter 10 km keine Einordnung'); eq(a.$("lbfVal({km:40, hm:0}, 'hm')"), null, '0 hm ohne Wert'); eq(a.$("lbfVal({km:40, hm:300, in:1}, 'hm')"), null, 'Rolle ohne Wert');
  eq(a.$("lbfVal({km:0, in:1, sec:3600}, 'km')"), null, 'Rolle mit 0 km'); eq(a.$("lbfVal({km:30, in:1, sec:3600}, 'km')"), null, 'Rolle mit virtuellen km');
  eq(lbxSet(a, {ts:['t2']}), 'g,f,d,c,a', 'TSS 50 (geschätzt) zählt mit; Fahrt ohne TSS-Grundlage passt nicht'); eq(lbxSet(a, {ts:['t4']}), 'e', 'TSS aus Leistung (212)'); eq(lbxSet(a, {ts:['t1']}), '', 'ohne Wert nicht „gering“');
  eq(a.$("lbfVal({sec:3600, tsr:{tss:0, src:'none'}}, 'ts')"), null); eq(a.$("lbfVal({sec:3600, tsr:{tss:40, src:'hr'}}, 'ts')"), 40);
  eq(lbxSet(a, {km:['k2'], du:['d2']}), 'b,a', 'zwischen Gruppen UND'); eq(a.$("document.getElementById('lbf-n').textContent"), ' (2)', 'Zähler zählt aktive Gruppen');
  ok(/Fahrten ohne diesen Wert \(z\. B\. Garmin-Importe ohne Leistung und Puls\) fallen heraus/.test(lbxSet(a, {hm:['h1']}) + a.text()), 'leere Liste erklärt fehlende Werte');
  a.$("lbfTog('km', 'k9'); lbfTog('xx', 'k1'); lbfTog('so', 'zz')"); eq(a.$('lbfSo'), 'new', 'ungültige Werte werden verworfen'); eq(a.$('JSON.stringify(lbfS.km)'), '[]'); a.noErrors();
});

test('F67 Logbuch-Filter: Trainingsart (geplant, Zusatzfahrt mit Markierungen, Pendeln, ohne Eintrag nach IF)', async () => {
  const a = await lbxApp();
  a.$(`Object.assign(S.lb, {a:{k:'x', day:'2026-12-27', cls:'z2', cq:0}, b:{k:'x', day:'2026-12-28', cls:'hard', z5:1}, c:{k:'x', day:'2027-01-03', cls:'hard'},
    d:{k:'p', day:'2027-01-04', n:'VO2max 5x4', t:'vo2', score:80, verdict:'ok', sm:45, am:45}, f:{k:'p', day:'2027-03-29', n:'Zwischenevent', t:'race', score:70}, g:{k:'c', day:'2027-03-30'}}); save(); render();`);
  eq(lbxSet(a, {art:['thr']}), 'e,c', 'ohne Eintrag nach IF 0,92; alte harte Zusatzfahrt → Schwelle'); eq(lbxSet(a, {art:['iv']}), 'd,b', 'VO2max und hart mit ≥5 min Zone 5');
  eq(lbxSet(a, {art:['rec']}), 'g', 'Pendeln → locker'); eq(lbxSet(a, {art:['race']}), 'f'); eq(lbxSet(a, {art:['base']}), '', 'Zusatzfahrt ohne Leistung/Puls: ohne Einordnung');
  const art = o => a.$(`lbfArt(${JSON.stringify(o)})`);
  const pw = IF => ({id:'q1', tsr:{IF, src:'power'}});
  eq([art(pw(.55)), art(pw(.7)), art(pw(.8)), art(pw(.95)), art({id:'q1', tsr:{tss:0, src:'none'}})], ['rec', 'base', 'thr', 'thr', null], 'ohne Eintrag mit Leistung wie xrClass');
  eq([art({id:'q1', tsr:{IF:.7, src:'hr', tss:50}}), art({id:'q1', tsr:{tss:60, src:'garmin'}})], [null, null], 'ohne Eintrag und ohne gemessene Leistung: keine Einordnung');
  a.$(`S.lb.q2 = {k:'x', cls:'z2'}; S.lb.q3 = {k:'p', t:'sst'}; S.lb.q4 = {k:'p', t:'long'}; S.lb.q5 = {k:'p', t:'test'}; S.lb.q6 = {k:'p', t:'com'}; S.lb.q7 = {k:'x', cls:'tempo'}; S.lb.q8 = {k:'x', cls:'rec'};`);
  eq(['q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8'].map(id => art({id})), ['base', 'thr', 'base', 'test', 'rec', 'thr', 'rec'], 'Tabelle der Trainingsarten');
  eq(art({id:'s1', sq:1}), null, 'Übungseinheit ohne Art'); a.noErrors();
});

test('F67 Zusatzfahrt: Markierungen beim Entstehen, xrClass unverändert, alte Einträge', async () => {
  const a = await lbxApp(), zp = h => `[600, 600, 600, 300, ${h}, 0, 0]`;
  eq(a.$(`xrMarks({ifv:null, zh:null})`), {cq:0}, 'ohne Leistung und Puls'); eq(a.$(`xrMarks({ifv:null, zh:[100, 100, 100, 100, 100]})`), {}, 'mit Puls');
  eq(a.$(`xrMarks({ifv:.9, zp:${zp(300)}})`), {z5:1}, '5 min in Zone 5'); eq(a.$(`xrMarks({ifv:.9, zp:${zp(299)}})`), {}, 'knapp darunter');
  eq(a.$(`xrClass({ifv:null})`), 'z2', 'Rückfallwert von xrClass bleibt'); eq(a.$(`xrClass({ifv:.9, zp:${zp(300)}})`), 'hard');
  const l = a.$(`lbFromExtra({id:'n1', day:'2027-04-01', cls:'z2', cq:0, msgs:[]}, null)`); eq([l.cls, l.cq, l.z5], ['z2', 0, undefined], 'Markierung im Logbuch, Klasse für die Anzeige unverändert');
  eq(a.$(`lbFromExtra({id:'n2', day:'2027-04-01', cls:'hard', z5:1, msgs:[]}, null).z5`), 1);
  const o = a.$(`lbFromExtra({id:'n3', day:'2027-04-01', cls:'hard', msgs:[]}, null)`); ok(!('cq' in o) && !('z5' in o), 'alte Zusatzfahrt ohne Markierungen'); a.noErrors();
});

test('F67 Logbuch-Filter: Bewertung (Reihenfolge der Regeln) und Bestwert wie mmPr', async () => {
  const a = await lbxApp(), bw = l => a.$(`S.lb.zz = ${JSON.stringify(l)}; lbfBw({id:'zz'})`);
  eq(bw({k:'p', t:'base', score:90, verdict:'ok', sm:60, am:60}), 'ok'); eq(bw({k:'p', t:'thr', score:60, verdict:'under', sm:60, am:60}), 'under'); eq(bw({k:'p', t:'vo2', score:60, verdict:'wrong'}), 'under');
  eq(bw({k:'p', t:'vo2', score:60, verdict:'over', sm:60, am:40}), 'over', 'over vor Dauer'); eq(bw({k:'p', t:'base', score:70, verdict:'ok', sm:60, am:40}), 'under', 'Dauer < 0,75');
  eq(bw({k:'p', t:'base', score:70, verdict:'ok', sm:60, am:80}), 'over', 'Dauer > 1,3'); eq(bw({k:'p', t:'base', score:70, verdict:'ok', sm:60, am:78}), 'ok', 'Dauer genau 1,3');
  eq([bw({k:'p', t:'base', score:null, verdict:'ok'}), bw({k:'p', t:'base', score:50, verdict:'nodata'}), bw({k:'p', t:'race', score:80, verdict:'ok'}), bw({k:'x', cls:'z2'}), bw({k:'p', t:'base', score:80}), bw({k:'p', t:null, px:{t:'race'}, score:80, verdict:'ok'})], [null, null, null, null, null, null], 'nicht bewertet; alte Einträge ohne verdict und sm; Rennen über px.t');
  eq(bw({k:'p', t:'base', score:80, sm:60, am:40}), 'under', 'ohne verdict, aber mit Dauer: Regel (d)');
  /* Bestwert: gleiche Menge wie mmPr für jede Fahrt (zufällige Werte, gleicher Tag, Teilwerte, ausgeschlossene, kurze fragliche Werte) */
  a.$(`(() => { const m = {}; for (let k = 0; k < 80; k++) { const id = 'm' + String(k).padStart(3, '0'), d = '2026-' + String(1 + (k * 7) % 12).padStart(2, '0') + '-' + String(1 + (k * 5) % 27).padStart(2, '0');
    m[id] = {d, v:MM_D.map((t, i) => (k * 37 + i * 11) % 9 === 0 ? 0 : Math.round(150 + 250 * Math.random())), s:k % 7 === 0 ? 'a' : 'f', ...(k % 11 === 0 ? {x:1} : {}), ...(k % 13 === 0 ? {q:'r'} : {}), ...(k % 26 === 0 ? {ok:1} : {}), n:'R' + k}; }
    S.mm = m; mmSeeded = true; })()`);
  const want = a.$("Object.keys(S.mm).filter(id => mmPr(id).length).sort().join()"), got = a.$("lbfMemo.pr = null; [...lbfPrSet()].sort().join()");
  ok(want.length > 0, 'es gibt Bestwerte'); eq(got, want, 'chronologisch mit laufendem Höchstwert = mmPr');
  /* in der Liste: e mit Bestwert gegenüber c, zusammengeführte Fahrten über einen Abschnitt */
  a.$(`S.mm = {c:{d:'2027-01-03', v:MM_D.map(() => 200), s:'f'}, e:{d:'2027-03-28', v:MM_D.map(() => 220), s:'f'}}; S.lb.e = {k:'p', day:'2027-03-28', t:'base', score:85, verdict:'ok', sm:150, am:150}; save(); render();`);
  eq(lbxSet(a, {bw:['pr']}), 'e', 'Bestwert; die erste Fahrt mit Leistung zählt nie'); eq(lbxSet(a, {bw:['ok']}), 'e'); eq(lbxSet(a, {bw:['under']}), '');
  eq(a.$("lbfS = {km:[], du:[], hm:[], ts:[], art:[], bw:['pr']}; lbfMemo.pr = new Set(['x2']); lbfHit({id:'grp1', grp:['x1', 'x2']})"), true, 'zusammengeführt: ein Abschnitt reicht'); a.noErrors();
});

test('F67 Logbuch-Filter: Sortieren, flache Liste mit Jahr, fehlende Werte am Ende, Gleichstand nach Datum', async () => {
  const a = await lbxApp(), so = k => a.$(`lbfTog('so', '${k}'); lbfApply(lbfMemo.L0).map(x => x.id).join(',')`);
  eq(so('km'), 'e,c,a,b,f,d,g', 'Distanz, Rolle ohne km am Ende, Übungseinheit ausgeblendet');
  eq(so('du'), 'e,c,a,g,b,f,d'); eq(so('hm'), 'e,c,a,b,f,d,g', 'Höhenmeter, Rolle ohne hm am Ende');
  ok(!/Woche ab/.test(a.$("document.getElementById('lbf-list').textContent")) && /2026/.test(a.$("document.getElementById('lbf-list').innerText")), 'ohne Wochenköpfe, Jahr in der Zeile');
  eq(a.$("document.getElementById('lbf-n').textContent"), '', 'Sortierung zählt nicht als Filter'); eq(lbfCntT(a), '7 von 8 Einträgen · sortiert nach Höhenmetern · Zurücksetzen', 'Hinweis „sortiert nach …“');
  eq(a.$("document.getElementById('lbf-so').value"), 'hm', 'Auswahl zeigt die Sortierung');
  a.$("S.man.find(x => x.id === 'f').km = 30; S.man.find(x => x.id === 'b').km = 30; render()"); eq(a.$("lbfApply(lbfMemo.L0).map(x => x.id).join(',')"), 'e,c,a,b,f,d,g', 'Höhenmeter unverändert');
  eq(so('km'), 'e,c,a,f,b,d,g', 'Gleichstand: neuere zuerst');
  eq(so('new'), 'g,s1,f,e,d,c,b,a', 'Neueste ohne weiteren Filter: ganze Liste mit Übungseinheit'); ok(/Woche ab/.test(a.$("document.getElementById('lbf-list').textContent")), 'Wochenköpfe wieder da'); a.noErrors();
});

test('F67 Logbuch-Filter: Auswahllisten ohne render(), Fokus bleibt, 44 pt, Markierung, Zurücksetzen leert alles, nichts gespeichert', async () => {
  const a = await lbxApp(); a.$("lbfOpen = true; render()"); a.$('window.__rn = 0; const __r1 = render; render = function(){ window.__rn++; return __r1.apply(this, arguments); }');
  const sels = "[...document.querySelectorAll('#fx-lbf select')]";
  eq(a.$(sels + ".map(s => s.id).join()"), 'lbf-y,lbf-m,lbf-km,lbf-du,lbf-hm,lbf-ts,lbf-art,lbf-bw', 'Raster: Jahr|Monat, Distanz|Dauer, Höhenmeter|Belastung, Trainingsart|Bewertung');
  eq(a.$(sels + ".map(s => s.options.length).join()"), '3,13,5,5,5,5,7,5', 'erste Option „alle“, dann die Stufen');
  eq(a.$(sels + ".filter(s => s.offsetHeight < 44).length"), 0, 'Auswahllisten ≥ 44 pt'); eq(a.$(sels + ".filter(s => !s.getAttribute('aria-label')).length"), 0, 'jede Liste mit aria-label');
  eq(a.$("document.querySelectorAll('#fx-lbf .lbf-ch, #fx-lbf .lbf-ib').length"), 0, 'keine Chips und Info-Knöpfe mehr');
  ok(/TSS 100 = 1 Stunde an deiner Schwellenleistung \(FTP\)/.test(a.$("document.querySelector('#fx-lbf .lbf-note').textContent")), 'kurzer Satz unter dem Raster');
  eq(a.$("document.getElementById('lbf-bw').getAttribute('aria-describedby')"), 'lbf-d-bw'); ok(/kürzer oder lockerer als geplant/.test(a.$("document.getElementById('lbf-d-bw').textContent")), 'Bewertung als Vorlesetext');
  const pick = (id, v) => a.$(`(() => { const q = document.getElementById('${id}'); q.focus(); q.value = '${v}'; q.dispatchEvent(new Event('change', {bubbles:true})); })()`);
  a.$("window.__s = document.getElementById('lbf-du')"); pick('lbf-du', 'd3');
  eq(a.$('window.__rn'), 0, 'kein render()'); ok(a.$('document.activeElement === window.__s && window.__s.isConnected'), 'Fokus bleibt in der Liste');
  eq(a.$('JSON.stringify(lbfS.du)'), '["d3"]', 'ein Wert je Gruppe'); ok(a.$("__s.classList.contains('lbf-on')"), 'aktive Liste markiert'); ok(!a.$("document.getElementById('lbf-km').classList.contains('lbf-on')"));
  eq(lbfIds(a), 'e,c'); eq(lbfCntT(a), '2 von 8 Einträgen · Zurücksetzen'); eq(a.$("document.getElementById('lbf-n').textContent"), ' (1)');
  pick('lbf-du', 'd2'); eq(a.$('JSON.stringify(lbfS.du)'), '["d2"]', 'Einzelauswahl: neue Stufe ersetzt die alte'); pick('lbf-du', 'zz'); eq(a.$('JSON.stringify(lbfS.du)'), '[]', 'ungültiger Wert = alle');
  ok(!a.$("__s.classList.contains('lbf-on')"), 'Markierung wieder weg'); pick('lbf-du', 'd3');
  a.$("(() => { const q = document.getElementById('lbf-so'); q.value = 'km'; q.dispatchEvent(new Event('change', {bubbles:true})); })()"); eq(a.$('lbfSo'), 'km', 'Sortieren über die Auswahl');
  eq(a.$('window.__rn'), 0, 'Sortieren ohne render()'); eq(a.$("document.getElementById('lbf-n').textContent"), ' (1)', 'Sortierung zählt nicht');
  eq(lbfIds(a), 'e,c', 'nach Distanz'); ok(/sortiert nach Distanz/.test(lbfCntT(a)));
  /* Zähler direkt unter „Filter (n)“, über den Auswahllisten; zugeklappt gleich unter dem Bereich */
  ok(a.$("document.querySelector('#fx-lbf > summary').nextElementSibling.id === 'lbf-cnt'"), 'Zähler über den Auswahllisten');
  a.$("document.getElementById('fx-lbf').open = false"); await a.tick(30); ok(a.$("document.getElementById('fx-lbf').nextElementSibling.id === 'lbf-cnt'"), 'zugeklappt unter „Filter“');
  a.$("document.getElementById('fx-lbf').open = true"); await a.tick(30); ok(a.$("document.querySelector('#fx-lbf > summary').nextElementSibling.id === 'lbf-cnt'"), 'wieder über den Auswahllisten');
  a.$("lbfTog('du', 'd3')"); eq(a.$('JSON.stringify(lbfS.du)'), '[]', 'lbfTog auf die gewählte Stufe wählt ab'); eq(a.$("document.getElementById('lbf-du').value"), '', 'Liste angeglichen');
  a.$("lbfTog('art', 'thr'); lbfTog('bw', 'pr'); lbfSet('y', '2027')"); eq(a.$('window.__rn'), 0); ok(a.$("document.getElementById('lbf-y').classList.contains('lbf-on')"), 'auch Jahr markiert'); a.$('save()'); await a.tick(20);
  ok(!/lbfS|lbfSo|"pr"/.test(JSON.stringify(a.store())), 'Auswahl nicht im Speicher');
  a.$('lbfReset()'); eq([a.$('lbfSo'), a.$('JSON.stringify(lbfS)'), a.$('lbfY')], ['new', '{"km":[],"du":[],"hm":[],"ts":[],"art":[],"bw":[]}', ''], 'Zurücksetzen leert alles');
  eq(a.$(sels + ".filter(s => s.value).length"), 0, 'alle Listen auf „alle“'); eq(a.$("document.querySelectorAll('#fx-lbf .lbf-on').length"), 0); eq(a.$("document.getElementById('lbf-so').value"), 'new', 'Sortierung wieder „Neueste“'); eq(lbfShown(a), 8); a.noErrors();
});

test('F67 Logbuch-Filter: Englisch ohne fehlende Übersetzungen, dunkel, Hinweis „Wusstest du schon?“', async () => {
  const a = await lbxApp(); a.$("S.theme = 'dark'"); a.w.__iMiss = new Map(); await a.en(); a.$("lbfOpen = true"); a.page('logbook');
  a.$("lbfTog('hm', 'h4'); lbfTog('ts', 't1')"); const t = a.$("document.getElementById('app').textContent");
  ok(/Climbing per 10 km/.test(t) && /Load: any/.test(t) && /TSS 100 = 1 hour at your threshold power \(FTP\)/.test(t) && /Training: any/.test(t) && /Sort/.test(t) && /steep \(150\+\)/.test(t) && /Newest/.test(t) && /Rating: any/.test(t) && /Personal best/.test(t), 'englisch: ' + t.slice(0, 900));
  ok(/Rides without this value \(e\.g\. Garmin imports without power or heart rate\) drop out/.test(t), 'leere Liste englisch');
  a.$("lbfTog('ts', 't1'); lbfTog('so', 'du')"); a.$("S.lang = 'en'"); a.page('logbook'); eq([...a.w.__iMiss.keys()].filter(k => !/undefined/.test(k)), [], 'keine fehlenden Übersetzungen im Logbuch (auch flache Liste)');
  const b = await lbfApp(); ok(b.$("dykList().some(t => t[0] === 'lbfx')"), 'Hinweis ab 5 Fahrten'); b.w.navGo(null);
  b.$("dykGo(DYK.find(t => t[0] === 'lbfx')[3])"); await b.tick(150); eq(b.$('pg'), 'logbook'); ok(b.$("document.getElementById('fx-lbf').open"), 'Filter aufgeklappt');
  ok(b.$("document.activeElement && document.activeElement.id === 'lbf-km'"), 'Fokus auf der ersten neuen Auswahlliste (Distanz)');
  a.noErrors(); b.noErrors();
});

test('F67 Logbuch-Filter: 1200 Fahrten mit allen Gruppen und Bestwert unter 50 ms', async () => {
  const a = await boot({now:at(2027, 4, 7)}); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10'});
  a.$(`(() => { const R = [], M = {}, L = {}; for (let k = 0; k < 1200; k++) { const t = new Date(2023, 0, 1 + k).getTime(), day = new Date(t).toISOString().slice(0, 10), id = 'p' + k;
    R.push({id, n:'Fahrt ' + k, day, ts:day + 'T08:00:00.000Z', km:20 + (k * 13) % 110, sec:1800 + (k * 377) % 14000, hm:(k * 97) % 2200, tss:30 + (k * 7) % 200, np:k % 3 ? 150 + (k * 11) % 150 : 0, in:k % 17 === 0 ? 1 : 0});
    M[id] = {d:day, v:MM_D.map((x, i) => Math.round(150 + 300 * Math.random())), s:'f', n:'Fahrt ' + k};
    L[id] = k % 2 ? {k:'p', day, n:'Einheit', t:['base', 'thr', 'vo2', 'rec', 'sst'][k % 5], score:60 + k % 40, verdict:['ok', 'under', 'over'][k % 3], sm:90, am:60 + k % 60, at:k} : {k:'x', day, cls:['z2', 'hard', 'tempo', 'rec'][k % 4], ...(k % 8 === 1 ? {z5:1} : {}), at:k}; }
    S.man = R; S.mm = M; mmSeeded = true; S.lb = L; S.p.ftp = 250; save(); })()`);
  a.page('logbook'); eq(a.$('lbfMemo.L0.length') >= 1100, true, 'Liste mit vielen Fahrten');
  const ms = a.$(`(() => { lbfS = {km:['k2'], du:['d2'], hm:['h2'], ts:['t2'], art:['base'], bw:['pr']}; lbfSo = 'km'; lbfMemo.pr = null;
    const t0 = performance.now(); const L = lbfApply(lbfMemo.L0); const t1 = performance.now(); return [Math.round((t1 - t0) * 10) / 10, L.length]; })()`);
  const up = a.$(`(() => { lbfMemo.pr = null; const t0 = performance.now(); lbfUpd(); return Math.round((performance.now() - t0) * 10) / 10; })()`);
  console.log(`F67 Laufzeit 1200 Fahrten: Filter+Bestwert ${ms[0]} ms (${ms[1]} Treffer), mit Liste ${up} ms`);
  ok(a.$("lbfS = {km:[], du:[], hm:[], ts:[], art:[], bw:['pr']}; lbfSo = 'new'; lbfApply(lbfMemo.L0).length") > 0, 'Bestwerte vorhanden'); ok(ms[0] < 50, `Filter mit Bestwert ${ms[0]} ms`); a.noErrors();
});

/* ---------- F67 Tester: Lücken (Grenzwerte je Stufe, fehlende Werte, Übungseinheiten, S unverändert, exeExtra, Englisch, Altdaten) ---------- */
/* Grenzfälle: jede Stufengrenze genau und knapp darunter. Werte: km, Sekunden, hm, TSS (ohne np/Puls → TSS „alt“, geschätzt) */
const LBG = [
  ride('B1', '2027-02-01', 29.9, 3599, 149, {tss:49}),   /* knapp unter 30 km, unter 60 min, 49,8 hm/10 km, TSS 49 */
  ride('B2', '2027-02-02', 30, 3600, 150, {tss:50}),     /* genau 30 km, 60 min, 50 hm/10 km, TSS 50 */
  ride('B3', '2027-02-03', 59.9, 7199, 590, {tss:99}),   /* knapp unter 60 km, unter 120 min, 98,5 hm/10 km, TSS 99 */
  ride('B4', '2027-02-04', 60, 7200, 600, {tss:100}),    /* genau 60 km, 120 min, 100 hm/10 km, TSS 100 */
  ride('B5', '2027-02-05', 99.9, 10799, 1490, {tss:149}),/* knapp unter 100 km, unter 180 min, 149,1 hm/10 km, TSS 149 */
  ride('B6', '2027-02-06', 100, 10800, 1500, {tss:150}), /* genau 100 km, 180 min, 150 hm/10 km, TSS 150 */
  ride('B7', '2027-02-07', 10, 1800, 50, {tss:20}),      /* genau 10 km: Höhenmeter werden eingeordnet (50 → wellig) */
  ride('B8', '2027-02-08', 9.9, 1800, 200, {tss:20}),    /* unter 10 km: keine Höhenmeter-Stufe */
  ride('B9', '2027-02-09', 40, 3600, 0, {tss:0}),        /* 0 hm, ohne TSS-Grundlage (src none) */
  ride('B10', '2027-02-10', 30, 3600, 300, {tss:60, in:1}) /* Rolle: virtuelle km und hm zählen nicht, Dauer und TSS schon */
];
async function lbgApp(){
  const a = await boot({now:at(2027, 4, 7)}); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10'});
  a.$(`S.man = ${JSON.stringify(LBG)}; S.lb = {s1:{k:'s', day:'2027-02-03', n:'Kraft', sec:2700, sk:'str', at:1}}; save();`); a.page('logbook'); return a;
}
const lbgSort = s => s.split(',').filter(Boolean).sort().join(',');

test('F67 Grenzwerte: jede Stufe genau an der Grenze und knapp darunter (km, Dauer, hm je 10 km, TSS)', async () => {
  const a = await lbgApp(), g = o => lbgSort(lbxSet(a, o));
  eq(a.$('lbfMemo.L0.length'), 11, 'zehn Fahrten und eine Übungseinheit');
  eq(g({km:['k1']}), 'B1,B7,B8', 'unter 30: 29,9 km; 10 km; 9,9 km');
  eq(g({km:['k2']}), 'B2,B3,B9', 'genau 30 km gehört zu 30–60, 59,9 auch');
  eq(g({km:['k3']}), 'B4,B5', 'genau 60 km gehört zu 60–100, 99,9 auch');
  eq(g({km:['k4']}), 'B6', 'genau 100 km = ab 100');
  eq(g({du:['d1']}), 'B1,B7,B8', 'unter 1 h: 59:59');
  eq(g({du:['d2']}), 'B10,B2,B3,B9', 'genau 1 h gehört zu 1–2 h (auch Rolle)');
  eq(g({du:['d3']}), 'B4,B5', 'genau 2 h gehört zu 2–3 h');
  eq(g({du:['d4']}), 'B6', 'genau 3 h = ab 3 h');
  eq(g({hm:['h1']}), 'B1', 'flach: 49,8 hm je 10 km');
  eq(g({hm:['h2']}), 'B2,B3,B7', 'genau 50 = wellig; genau 10 km wird eingeordnet');
  eq(g({hm:['h3']}), 'B4,B5', 'genau 100 = hügelig');
  eq(g({hm:['h4']}), 'B6', 'genau 150 = bergig');
  eq(g({ts:['t1']}), 'B1,B7,B8', 'gering: TSS 49 und 20; TSS 0 ohne Grundlage nicht');
  eq(g({ts:['t2']}), 'B10,B2,B3', 'genau 50 = mittel, 99 auch, Rolle mit TSS zählt');
  eq(g({ts:['t3']}), 'B4,B5', 'genau 100 = hoch');
  eq(g({ts:['t4']}), 'B6', 'genau 150 = sehr hoch (Grenze nach Coggan)');
  /* Alle Stufen einer Gruppe zusammen = alle Fahrten mit Wert; die ohne Wert fehlen */
  /* Alle Stufen einer Gruppe nacheinander = alle Fahrten mit Wert; die ohne Wert passen zu keiner Stufe */
  const all = (gr, ks) => lbgSort(ks.map(k => lbxSet(a, {[gr]:[k]})).filter(Boolean).join(','));
  eq(all('km', ['k1', 'k2', 'k3', 'k4']), 'B1,B2,B3,B4,B5,B6,B7,B8,B9', 'Rolle passt zu keiner km-Stufe');
  eq(all('hm', ['h1', 'h2', 'h3', 'h4']), 'B1,B2,B3,B4,B5,B6,B7', 'unter 10 km, 0 hm und Rolle passen zu keiner hm-Stufe');
  eq(all('ts', ['t1', 't2', 't3', 't4']), 'B1,B10,B2,B3,B4,B5,B6,B7,B8', 'TSS-Quelle none passt zu keiner TSS-Stufe');
  eq(a.$("lbfVal({sec:3600, tss:0}, 'ts')"), null, 'TSS 0 ohne Quelle'); eq(a.$("lbfVal({sec:0, tss:80}, 'ts')"), null, 'ohne Dauer kein TSS');
  eq(a.$("lbfVal({km:10, hm:50}, 'hm')"), 50); eq(a.$("lbfVal({km:9.99, hm:50}, 'hm')"), null);
  a.noErrors();
});

test('F67 UND zwischen bis zu vier Gruppen, Übungseinheit bei jedem Wertefilter weg, Zähler', async () => {
  const a = await lbgApp(), g = o => lbgSort(lbxSet(a, o));
  eq(g({km:['k2'], du:['d2']}), 'B2,B3,B9', 'UND mit Dauer');
  eq(g({km:['k2'], du:['d2'], hm:['h2']}), 'B2,B3', 'UND mit drei Gruppen');
  eq(g({km:['k2'], du:['d2'], hm:['h2'], ts:['t2']}), 'B2,B3', 'vier Gruppen'); eq(g({km:['k3'], du:['d2']}), '', 'UND: 60–100 km und 1–2 h gibt es nicht');
  eq(g({km:['k2'], ts:['t1']}), '', 'UND ohne Schnittmenge');
  eq(a.$("document.getElementById('lbf-n').textContent"), ' (2)', 'Zähler zählt Gruppen, nicht Chips');
  /* Übungseinheit s1 erscheint ohne Filter, fällt bei jeder Gruppe und jeder Sortierung weg */
  ok(lbxSet(a, {}).split(',').includes('s1'), 'ohne Chips mit Übungseinheit');
  for (const [gr, ks] of [['km', ['k1', 'k2', 'k3', 'k4']], ['du', ['d1', 'd2', 'd3', 'd4']], ['hm', ['h1', 'h2', 'h3', 'h4']], ['ts', ['t1', 't2', 't3', 't4']], ['art', ['rec', 'base', 'thr', 'iv', 'race', 'test']], ['bw', ['under', 'ok', 'over', 'pr']]])
    for (const k of ks) ok(!lbxSet(a, {[gr]:[k]}).split(',').includes('s1'), `Übungseinheit ausgeblendet bei ${gr}=${k}`);
  a.$("lbfS = {km:[], du:[], hm:[], ts:[], art:[], bw:[]}; lbfSo = 'du'; lbfUpd()"); ok(!lbfIds(a).split(',').includes('s1'), 'auch bei Sortierung nach Dauer');
  a.$("lbfSo = 'new'; lbfSet('y', '2027')"); ok(lbfIds(a).split(',').includes('s1'), 'Jahr allein blendet die Übungseinheit nicht aus');
  /* Zähler: Jahr + Monat + zwei Gruppen + Sortierung = 5; Zeile „x von 11“ */
  a.$("lbfSet('m', '02'); lbfTog('km', 'k1'); lbfTog('km', 'k2'); lbfTog('ts', 't2'); lbfTog('so', 'km')");
  eq(a.$("document.getElementById('lbf-n').textContent"), ' (4)', 'Jahr, Monat, zwei Gruppen; Sortierung zählt nicht (Korrekturrunde 1)');
  eq(lbfIds(a), 'B3,B2', 'k2 (ersetzt k1) und TSS mittel, nach Distanz'); eq(lbfCntT(a), '2 von 11 Einträgen · sortiert nach Distanz · Zurücksetzen');
  a.$("lbfTog('so', 'km')"); eq(a.$('lbfSo'), 'km', 'erneutes Tippen auf die gewählte Sortierung bleibt'); a.$("lbfTog('so', 'new')"); eq(a.$("document.getElementById('lbf-n').textContent"), ' (4)');
  a.$("document.querySelector('#lbf-cnt button.lbf-rs').click()"); eq(a.$("document.getElementById('lbf-n').textContent"), '', 'nach Zurücksetzen kein Zähler'); eq(lbfShown(a), 11); a.noErrors();
});

test('F67 Sortierung: fehlende Werte am Ende, Höhenmeter absolut, flache Liste mit Jahr, auch englisch', async () => {
  const a = await lbgApp(), so = k => a.$(`lbfTog('so', '${k}'); lbfApply(lbfMemo.L0).map(x => x.id).join(',')`);
  eq(so('km'), 'B6,B5,B4,B3,B9,B2,B1,B7,B8,B10', 'Distanz absteigend, Rolle (ohne km) am Ende');
  eq(so('hm'), 'B6,B5,B4,B3,B8,B2,B1,B7,B10,B9', 'Höhenmeter absolut (auch unter 10 km), Rolle und 0 hm am Ende, untereinander neuere zuerst');
  eq(so('du'), 'B6,B5,B4,B3,B10,B9,B2,B1,B8,B7', 'Dauer, Gleichstand neuere zuerst');
  const li = () => a.$("document.getElementById('lbf-list').innerText");
  ok(!/Woche ab/.test(li()) && (li().match(/2027/g) || []).length >= 10, 'flache Liste, Jahr in jeder Zeile');
  await a.en(); a.page('logbook'); a.$("lbfTog('so', 'du')");
  ok(!/Week of|Woche ab/.test(li()) && /2027/.test(li()), 'englisch flach: ' + li().slice(0, 200));
  a.$("lbfTog('so', 'new')"); ok(/Week|Woche/.test(a.$("document.getElementById('lbf-list').textContent")), 'Neueste: Wochenköpfe zurück'); a.noErrors();
});

test('F67 Auswahllisten: kein render(), S und Speicher bleiben unverändert', async () => {
  const a = await lbxApp(); a.$("lbfOpen = true; render(); save()"); await a.tick(20);
  const s0 = a.$('JSON.stringify(S)'), st0 = JSON.stringify(a.store());
  a.$('window.__rn = 0; const __r2 = render; render = function(){ window.__rn++; return __r2.apply(this, arguments); }');
  /* jede Stufe jeder Liste einmal wählen, dann alle Listen wieder auf „alle“ */
  a.$(`[...document.querySelectorAll('#fx-lbf select')].forEach(q => [...q.options].forEach(o => { q.value = o.value; q.dispatchEvent(new Event('change', {bubbles:true})); }))`);
  a.$("lbfMemo.pr = null; lbfS.bw = ['pr']; lbfUpd()"); /* Bestwert neu berechnen */
  a.$(`[...document.querySelectorAll('#fx-lbf select')].forEach(q => { q.value = ''; q.dispatchEvent(new Event('change', {bubbles:true})); })`);
  eq(a.$('window.__rn'), 0, 'kein render() beim Tippen'); await a.tick(20);
  eq(a.$('JSON.stringify(S)'), s0, 'S unverändert'); eq(JSON.stringify(a.store()), st0, 'Speicher unverändert');
  a.noErrors();
});

/* Zusatzfahrt mit Sekundenwerten der Leistung: sHi Sekunden bei 280 W (112 % FTP 250 → Zone 5), Rest 150 W */
const xrRide = (id, sHi, ex = {}) => `({id:'${id}', n:'Abendrunde ${id}', day:__d, ts:__d + 'T17:00:00.000Z', km:30, sec:3600, hm:100, tss:80, np:${ex.np == null ? 240 : ex.np},
  ${ex.noSer ? '' : `vzSec:{p:Array.from({length:3600}, (x, k) => k < ${sHi} ? 280 : 150), h:Array.from({length:3600}, () => null)},`} ${ex.hr ? `hrAvg:${ex.hr},` : ''}})`;
async function xrApp(){
  const a = await boot(); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10'});
  a.$("S.p.ftp = 250; window.__d = S.p.start && S.p.start > iso(0) ? S.p.start : iso(0); save()"); return a;
}
const xrRun = (a, r) => a.$(`(() => { const r = ${r}; S.man = S.man || []; S.man.push(r); const e = exeExtra(r, null, null); lbSync(false); return e ? JSON.parse(JSON.stringify(e)) : null; })()`);

test('F67 exeExtra: Markierungen cq/z5 beim Entstehen, Logbuch-Eintrag, Trainingsart im Filter', async () => {
  const a = await xrApp();
  const e1 = xrRun(a, xrRide('xz5', 300)); ok(e1, 'Zusatzfahrt entsteht'); eq([e1.cls, e1.z5, 'cq' in e1], ['hard', 1, false], 'hart mit 5 min Zone 5');
  const e2 = xrRun(a, xrRide('xz4', 299)); eq([e2.cls, 'z5' in e2, 'cq' in e2], ['hard', false, false], '4:59 in Zone 5: keine Markierung');
  const e3 = xrRun(a, xrRide('xnd', 0, {np:0, noSer:1})); eq([e3.cls, e3.cq, 'z5' in e3], ['z2', 0, false], 'ohne Leistung und Puls: z2 bleibt, cq:0');
  const e4 = xrRun(a, xrRide('xhr', 0, {np:0, noSer:1, hr:130})); eq([e4.cls, e4.cq], ['z2', 0], 'nur Ø-Puls ohne Pulsverlauf: wie xrClass ohne Daten');
  const e5 = xrRun(a, xrRide('xlo', 0, {np:170})); eq([e5.cls, 'cq' in e5, 'z5' in e5], ['z2', false, false], 'mit Leistung Grundlage: keine Markierung');
  eq(a.$("[S.lb.xz5.z5, 'cq' in S.lb.xz5, 'z5' in S.lb.xz4, S.lb.xnd.cq, 'cq' in S.lb.xlo]"), [1, false, false, 0, false], 'Markierungen im Logbuch');
  eq(a.$("['xz5', 'xz4', 'xnd', 'xhr', 'xlo'].map(id => lbfArt({id}))"), ['iv', 'thr', null, null, 'base'], 'Trainingsart aus den Markierungen');
  a.page('logbook'); eq(lbgSort(lbxSet(a, {art:['iv']})), 'xz5'); eq(lbgSort(lbxSet(a, {art:['thr']})), 'xz4'); eq(lbgSort(lbxSet(a, {art:['base']})), 'xlo', 'Fahrten ohne Daten nicht unter Grundlage');
  a.noErrors();
});

test('F67 exeExtra: Markierungen ändern Klasse, Texte, Vorschläge und Logbuch-Bewertung nicht', async () => {
  const a = await xrApp(); const s0 = a.$('JSON.stringify(S)');
  const run = () => ['xz5', 'xnd', 'xlo'].map((id, k) => xrRun(a, xrRide(id, [300, 0, 0][k], [{}, {np:0, noSer:1}, {np:170}][k])));
  const strip = o => { const c = {...o}; delete c.cq; delete c.z5; delete c.at; return c; };
  const E1 = run(), L1 = a.$("JSON.parse(JSON.stringify(['xz5', 'xnd', 'xlo'].map(id => S.lb[id])))");
  a.$(`S = JSON.parse(${JSON.stringify(s0)}); xrMarks = () => ({});`); /* Stand vor F67: ohne Markierungen */
  const E0 = run(), L0 = a.$("JSON.parse(JSON.stringify(['xz5', 'xnd', 'xlo'].map(id => S.lb[id])))");
  ok(E1.some(e => 'z5' in e) && E1.some(e => 'cq' in e), 'mit F67 Markierungen vorhanden');
  eq(E1.map(strip), E0.map(strip), 'Zusatzfahrt (Klasse, Texte, Vorschlag, Anpassung) gleich');
  eq(L1.map(strip), L0.map(strip), 'Logbuch-Eintrag (score, verdict, grade, cls, msgs) gleich');
  eq(L1.map(l => [l.score, l.verdict, l.cls]), [[null, null, 'hard'], [null, null, 'z2'], [null, null, 'z2']], 'keine Bewertung für Zusatzfahrten');
  a.noErrors();
});

test('F67 Altdaten und alte Sicherung: Zusatzfahrten ohne Markierungen, Einträge ohne verdict/sm', async () => {
  const a = await lbxApp();
  /* alte Zusatzfahrten im Plan (vor F67, ohne cq/z5) → lbSync übernimmt sie ohne Markierungen */
  /* a: ohne Leistung und Puls; c: hart mit IF, ohne Zonenverlauf; f: hart mit 5 min Zone 5 (zp); b: nur noch im Logbuch, Rohdaten weg */
  a.$(`S.p.extra = Object.assign(S.p.extra || {}, {a:{id:'a', day:'2026-12-27', cls:'z2', sec:5400, km:40, tss:50, ifv:null, msgs:['alt'], at:1}, c:{id:'c', day:'2027-01-03', cls:'hard', ifv:.92, sec:7200, km:50, tss:50, msgs:['alt'], at:2},
    f:{id:'f', day:'2027-03-29', cls:'hard', ifv:.9, zp:[600, 600, 600, 300, 300, 0, 0], sec:3000, km:25, tss:50, msgs:['alt'], at:3}});
    delete S.lb.a; delete S.lb.c; delete S.lb.f; S.lb.b = {k:'x', day:'2026-12-28', cls:'z2', at:4}; S.lb.d = {k:'p', day:'2027-01-04', n:'Alt', t:'thr', score:70}; lbSync(false); save();`);
  const s0 = a.$('JSON.stringify(S)');
  eq(a.$("['cq' in S.lb.a, 'z5' in S.lb.c, S.lb.a.cls, S.lb.c.cls]"), [false, false, 'z2', 'hard'], 'ohne Markierungen übernommen');
  a.page('logbook');
  eq(lbxSet(a, {art:['base']}), 'b', 'alte Zusatzfahrt ohne Daten (Rohdaten im Plan) nicht unter Grundlage; ohne Rohdaten altes Verhalten');
  ok(lbxSet(a, {art:['thr']}).split(',').includes('c'), 'alte harte Zusatzfahrt ohne Zonen → Schwelle'); eq(lbxSet(a, {art:['iv']}), 'f', 'alte harte Zusatzfahrt mit ≥5 min Zone 5 → Intervalle');
  eq(lbxSet(a, {bw:['ok']}), '', 'alter Eintrag ohne verdict und sm → nicht bewertet');
  eq(a.$('JSON.stringify(S)'), s0, 'Ableitung nur zur Anzeige, nichts geschrieben'); ok(!('cq' in a.$('S.lb.a')), 'kein cq nachgetragen');
  /* alte Sicherung: Speicher ohne die neuen Felder neu laden */
  const st = a.store(); const b = await boot({now:at(2027, 4, 7), store:st}); b.page('logbook');
  eq(b.$('lbfSo'), 'new'); eq(b.$('JSON.stringify(lbfS)'), '{"km":[],"du":[],"hm":[],"ts":[],"art":[],"bw":[]}', 'Neustart ohne Filter');
  b.$("lbfOpen = true; render()"); [['km', 'k2'], ['hm', 'h2'], ['ts', 't2'], ['art', 'thr'], ['bw', 'pr'], ['so', 'hm']].forEach(([g, k]) => b.$(`lbfTog('${g}', '${k}')`));
  ok(Array.isArray(b.$("lbfApply(lbfMemo.L0)")), 'Filter laufen auf Altdaten'); a.noErrors(); b.noErrors();
});

test('F67 Englisch: alle Optionen, Hinweissatz, Zähler, Vorlesetexte', async () => {
  const a = await lbgApp(); await a.en(); a.$("lbfOpen = true"); a.page('logbook');
  const lab = g => a.$(`[...document.querySelectorAll('#lbf-${g} option')].map(o => o.textContent.trim()).join('|')`);
  eq(lab('km'), 'Distance: any|under 30 km|30–60 km|60–100 km|100 km and more'); eq(lab('du'), 'Duration: any|under 1 h|1–2 h|2–3 h|3 h and more');
  eq(lab('hm'), 'Climbing: any|flat (under 50)|rolling (50–99)|hilly (100–149)|steep (150+)'); eq(lab('ts'), 'Load: any|TSS under 50|TSS 50–99|TSS 100–149|TSS 150 and more');
  eq(lab('art'), 'Training: any|easy|Endurance|Threshold|Intervals|Race|Fitness check'); eq(lab('bw'), 'Rating: any|below|as planned|above|Personal best');
  const so = a.$("[...document.querySelectorAll('#lbf-so option')].map(o => o.textContent.trim()).join('|')"); eq(so, 'Newest|Distance|Duration|Climbing', 'Sortierung englisch');
  const al = a.$(`[...document.querySelectorAll('#fx-lbf select')].map(q => q.getAttribute('aria-label')).join('|')`); eq(al, 'Year|Month|Distance|Duration|Climbing per 10 km|Load (TSS)|Training type|Compared with the plan', 'Vorlesetexte der Listen');
  const d = a.$("document.getElementById('lbf-d-bw').textContent"); ok(/shorter or easier than planned/.test(d) && /longer or harder than planned/.test(d) && /personal best/.test(d), 'Bewertung vorgelesen: ' + d);
  eq(a.$("document.querySelector('#fx-lbf .lbf-note').textContent"), 'Climbing per 10 km, from 10 km · TSS 100 = 1 hour at your threshold power (FTP)');
  a.$("lbfTog('km', 'k1')"); eq(lbfCntT(a), '3 of 11 entries · Reset', 'Zähler englisch'); a.noErrors();
});

test('F67 Segmentleisten: gleitendes Feld steht nach dem Wechsel unter dem aktiven Segment', async () => {
  const a = await lbApp(); a.page('logbook'); await a.tick(60); const d = a.w.document;
  const chk = (sel, txt) => { const p = d.querySelector(sel), ind = p.querySelector('.lbc-ind'), b = p.querySelector('button.on'), ri = ind.getBoundingClientRect(), rb = b.getBoundingClientRect();
    ok(b.textContent === txt, `aktiv: ${b.textContent}`); ok(Math.abs(ri.left - rb.left - 4) <= 1 && Math.abs(ri.width - (rb.width - 8)) <= 1 && ri.height > 30, `${sel}: Feld ${Math.round(ri.left)}+${Math.round(ri.width)} unter Segment ${Math.round(rb.left)}+${Math.round(rb.width)}`);
    eq(ind.getAttribute('aria-hidden'), 'true'); };
  chk('.lbc-seg', 'Woche'); [...d.querySelectorAll('.lbc-seg button')][2].click(); await a.tick(400); chk('.lbc-seg', 'Alles');
  [...d.querySelectorAll('.lbf-art button')][1].click(); await a.tick(400); chk('.lbf-art', 'Geplant'); eq(d.querySelectorAll('.lbc-ind').length, 2); a.noErrors();
});

test('Logbuch-Grafik: Aufbau-Effekt bei jedem Aufruf und beim Wechsel der Ansicht, nicht beim Antippen eines Balkens, nie bei „Bewegung reduzieren“', async () => {
  const a = await lbApp(), sv = () => a.w.document.querySelector('#lb-chart svg.lbc'), an = () => sv().classList.contains('lbc-anim'); a.page('logbook'); ok(an(), 'erster Aufruf');
  eq(a.w.getComputedStyle(sv().querySelector('rect[data-k]')).animationName, 'hsGrow', 'Balken wachsen');
  await a.tick(80); a.$('render()'); ok(an() && /--hsv:\s*-\d+ms/.test(sv().getAttribute('style') || ''), 'render() während des Aufbaus läuft weiter');
  await a.tick(1900); a.$("lbSet('sel', lbPeriods(lbCh.mode, lbCh.off)[2])"); ok(!an(), 'Balken antippen: kein Neustart');
  a.$("lbSet('met', 'hm')"); ok(an() && !/--hsv/.test(sv().getAttribute('style') || ''), 'andere Kennzahl: von vorn'); a.$("lbSet('mode', 'm')"); ok(an(), 'anderer Zeitraum');
  await a.tick(1900); a.$('render()'); ok(!an(), 'danach still'); a.$('navGo(null)'); a.page('logbook'); ok(an(), 'Rückkehr zum Logbuch: wieder');
  a.w.matchMedia = q => ({matches:/prefers-reduced-motion:\s*reduce/.test(q), media:q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}});
  a.$('navGo(null)'); a.page('logbook'); ok(!an(), 'reduzierte Bewegung: kein Effekt'); a.noErrors();
});

/* ---------- V292: Leeres Logbuch. Leer ist es nur ohne Einträge; sonst ist ein Filter der Grund, bleibt sichtbar und lässt sich zurücksetzen ---------- */
const LBE_NOCH = /Noch keine Fahrten\. Lade Fahrten hoch oder verbinde Garmin/, LBE_GM = /Noch keine Fahrten\. Deine Fahrten erscheinen hier mit ihrer Bewertung\./, LBE_FILT = /Keine Fahrten für diesen Filter\./;
async function lbeApp(ex = {}, set = ''){
  const a = await boot({now:at(2027, 4, 7)}); a.f.style.width = '375px'; makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-07-10', ...ex});
  if (set) a.$(set + '; save();'); a.page('logbook'); return a;
}
const lbeQ = (a, q) => a.w.document.querySelector(q);
/* Knopf bzw. Umschalter antippen, wie er auf der Seite steht; fehlt er, ist der Filter nicht erreichbar */
function lbeTipp(a, txt){ const b = [...a.w.document.querySelectorAll('#app button')].find(x => x.textContent.trim() === txt && x.getBoundingClientRect().height > 0); ok(b, `Knopf „${txt}“ ist sichtbar`); b.click(); }
function lbePlan(a, v){ const s = lbeQ(a, 'select[aria-label="Nach Plan filtern"]'); ok(s, 'Planauswahl ist sichtbar'); ok([...s.options].some(o => o.value === v), `Plan „${v}“ steht zur Wahl`); s.value = v; s.dispatchEvent(new a.w.Event('change', {bubbles:true})); }
function lbeLeerSein(a, was){ const t = a.text(); ok(!lbeQ(a, '#lbf-list'), was + ': keine Liste'); ok(LBE_FILT.test(t), was + ': nennt den Filter als Grund'); ok(!LBE_NOCH.test(t), was + ': behauptet nicht, es gäbe keine Fahrten'); ok(lbeQ(a, '#lb-chart') && lbeQ(a, '.lbf-art'), was + ': Grafik und Filter bleiben'); }
const LBE_MAN = `S.lb = {}; S.man = [{id:'a', n:'Fahrt a', day:'2027-04-06', ts:'2027-04-06T08:00:00.000Z', km:40, sec:5400, hm:300, tss:50}]`;
const LBE_ZWEI = LBE_MAN + `; S.lb = {a:{k:'x', pid:'p1', day:'2027-04-06', n:'Fahrt a', at:1}, z:{k:'x', pid:'p2', day:'2027-04-05', n:'gelöscht', at:1}}`;

test('V292 Leeres Logbuch: keine Filter und keine Grafik, zwei Knöpfe ab 44 pt führen zum Ziel und „Zurück“ ins Logbuch', async () => {
  for (const ex of [{}, {noPwr:true}]) {
    const a = await lbeApp(ex), B = () => [...a.w.document.querySelectorAll('#app section button')].filter(b => /^(Fahrt hochladen|Garmin verbinden)$/.test(b.textContent.trim()));
    ok(LBE_NOCH.test(a.text()), 'Hinweis'); ok(!LBE_FILT.test(a.text()), 'kein Filtertext'); ok(!lbeQ(a, '.lbf-art,#fx-lbfs,#lb-chart,select[aria-label="Nach Plan filtern"]'), 'keine Filter, keine Grafik');
    eq(B().map(b => b.textContent.trim()), ['Fahrt hochladen', 'Garmin verbinden']); B().forEach(b => { const r = b.getBoundingClientRect(); ok(r.height >= 44 && r.width >= 44 && r.right <= 375, `${b.textContent}: ${r.width} × ${r.height}`); });
    for (const [i, pg, anker] of [[0, 'rides', 'fx-up'], [1, 'set-gm', 'fx-gmc']]) {
      a.w.nvEnde(); B()[i].click(); await a.tick(150); eq(a.$('pg'), pg, 'Ziel'); ok(a.w.document.getElementById(anker), 'Feld ' + anker); a.w.nvEnde(); a.w.goBack(); await a.tick(50); eq(a.$('pg'), 'logbook', 'Zurück'); }
    a.noErrors();
  }
});

test('V292 Leeres Logbuch: mit verbundenem Garmin nur „Fahrt hochladen“, gemerkte Filter ändern nichts, Englisch', async () => {
  const a = await lbeApp({}, "S.gm = {mode:'web'}"); ok(/Fahrt hochladen/.test(a.text()) && !/Garmin verbinden|verbinde Garmin/.test(a.text()), 'schon verbunden');
  for (const f of ["lbF = 'plan'", "lbF = 'all'; lbPid = 'weg'", "lbPid = ''; lbCh.sel = '2027-03-01'", "lbCh.sel = null; lbCh.roll = false"]) { a.$(f + '; render()'); ok(LBE_GM.test(a.text()) && !LBE_FILT.test(a.text()), f); }
  await a.en(); const g = a.page('logbook'); ok(/Your rides appear here with their evaluation\./.test(g) && !/Noch keine|Deine Fahrten|Bewertung/.test(g), 'Englisch, verbunden: ' + g.slice(0, 200));
  a.$('S.gm = {}; render()'); const t = a.page('logbook'); ok(!/Noch keine|Fahrt hochladen|Garmin verbinden|Lade Fahrten/.test(t) && /Garmin/.test(t), 'Englisch: ' + t.slice(0, 200)); a.noErrors();
});

test('V292 Leer durch die Art der Einträge: „Alle“ zeigt die Fahrt wieder (Geplant, Pendeln, Importiert)', async () => {
  const a = await lbeApp({}, LBE_MAN); ok(/Fahrt a|Zusätzliche Fahrt/.test(a.text()), 'Fahrt steht in der Liste');
  lbeTipp(a, 'Geplant'); lbeLeerSein(a, 'Geplant'); lbeTipp(a, 'Alle'); eq(lbfShown(a), 1, 'wieder da');
  /* Auswahl gemerkt, aber keine solchen Einträge mehr da: das aktive Feld bleibt sichtbar */
  for (const [k, l] of [['c', 'Pendeln'], ['imp', 'Importiert']]) { a.$(`lbF = '${k}'; render()`); lbeLeerSein(a, l); eq(lbeQ(a, '.lbf-art [aria-pressed="true"]').textContent, l, 'aktives Feld'); lbeTipp(a, 'Alle'); eq(lbfShown(a), 1, l + ' aufgehoben'); }
  a.noErrors();
});

test('V292 Leer durch die Planauswahl: bleibt auch bei nur einem Plan sichtbar und lässt sich zurücksetzen', async () => {
  const a = await lbeApp({}, LBE_ZWEI); lbePlan(a, 'p2'); eq(a.$('lbPid'), 'p2'); lbeLeerSein(a, 'Plan ohne Fahrt'); eq(lbeQ(a, 'select[aria-label="Nach Plan filtern"]').value, 'p2', 'gewählter Plan steht in der Liste');
  lbePlan(a, ''); eq(lbfShown(a), 1, 'alle Pläne');
  lbePlan(a, 'p2'); a.$('delete S.lb.a; render()'); lbeLeerSein(a, 'nur noch ein Plan'); lbePlan(a, ''); eq(lbfShown(a), 1, 'aufgehoben'); a.noErrors();
});

test('V292 Planauswahl auf einen Plan, den es im Logbuch nicht mehr gibt (Sicherung geladen): filtert nicht unsichtbar weiter', async () => {
  const a = await lbeApp({}, LBE_MAN); a.$("lbPid = 'weg'; render()"); eq(a.$('lbPid'), '', 'zurückgesetzt'); eq(lbfShown(a), 1, 'Fahrt sichtbar'); ok(!/Gefiltert nach Plan/.test(a.text()), 'kein Filterhinweis');
  const b = await lbeApp({}, LBE_ZWEI); lbePlan(b, 'p1'); b.$('render()'); eq(b.$('lbPid'), 'p1', 'vorhandener Plan bleibt gewählt'); eq(lbfShown(b), 1); a.noErrors(); b.noErrors();
});

test('V292 Leer durch Balkenauswahl: „Filter aufheben“ zeigt die Fahrt wieder', async () => {
  const a = await lbeApp({}, LBE_MAN), k = a.$('lbPeriods(lbCh.mode, lbCh.off)[1]');
  [...a.w.document.querySelectorAll('#lb-chart rect[onclick]')].find(r => r.getAttribute('onclick').includes(k)).dispatchEvent(new a.w.MouseEvent('click', {bubbles:true})); eq(a.$('lbCh.sel'), k, 'Balken gewählt');
  lbeLeerSein(a, 'Woche ohne Fahrt'); lbeTipp(a, 'Filter aufheben'); eq(a.$('lbCh.sel'), null); eq(lbfShown(a), 1, 'wieder da'); a.noErrors();
});

test('V292 Leer durch „inkl. Rolle“ aus: Umschalter bleibt und zeigt die Rollenfahrt wieder', async () => {
  const a = await lbeApp({}, LBE_MAN.replace('tss:50', 'tss:50, in:1')); eq(lbfShown(a), 1, 'Rollenfahrt');
  lbeTipp(a, 'inkl. Rolle'); eq(a.$('lbCh.roll'), false); lbeLeerSein(a, 'ohne Rolle'); lbeTipp(a, 'inkl. Rolle'); eq(lbfShown(a), 1, 'wieder da'); a.noErrors();
});

test('V292 Nur Übungseinträge und eine andere Woche gewählt: Auswahl lässt sich aufheben', async () => {
  const a = await lbeApp({}, "S.man = []; S.arch = []; S.lb = {s1:{k:'s', day:'2027-03-29', n:'Kraft', sec:2700, sk:'str', at:1}}"); eq(lbfShown(a), 1, 'Übungseinheit');
  a.$("lbSet('sel', '2027-03-22')"); lbeLeerSein(a, 'nur Übungen'); lbeTipp(a, 'Filter aufheben'); eq(lbfShown(a), 1, 'wieder da');
  lbeTipp(a, 'Zusätzlich'); lbeLeerSein(a, 'nur Übungen, Zusätzlich'); lbeTipp(a, 'Alle'); eq(lbfShown(a), 1); a.noErrors();
});

test('V292 Mehrere Filter zugleich: einzeln zurücksetzbar, Suche und Jahr samt „Zurücksetzen“ bleiben erreichbar', async () => {
  const a = await lbeApp({}, LBE_MAN); lbfType(a, 'gibtsnicht'); eq(lbfShown(a), 0, 'Suche ohne Treffer'); lbeTipp(a, 'Geplant'); a.$("lbCh.roll = false; lbSet('sel', '2027-03-22')"); lbeLeerSein(a, 'alles zugleich');
  lbeTipp(a, 'Filter aufheben'); lbeTipp(a, 'Alle'); lbeTipp(a, 'inkl. Rolle'); eq(lbfShown(a), 0, 'Suche gilt weiter'); eq(lbfCntT(a), '0 von 1 Eintrag · Zurücksetzen'); lbeTipp(a, 'Zurücksetzen'); eq(lbfShown(a), 1, 'alles zurückgesetzt'); a.noErrors();
});

test('V292 Altdaten ohne Logbuch, Fahrten und Archiv: leeres Logbuch ohne Fehler, danach geladene Fahrt erscheint', async () => {
  const a = await lbeApp({}, 'delete S.lb; delete S.man; delete S.arch'); ok(LBE_NOCH.test(a.text())); const b = await boot({now:at(2027, 4, 7), store:a.store()}); ok(LBE_NOCH.test(b.page('logbook')), 'nach Neustart');
  b.$(LBE_MAN + '; save(); render()'); eq(lbfShown(b), 1); ok(!LBE_NOCH.test(b.text()), 'nicht mehr leer'); a.noErrors(); b.noErrors();
});
