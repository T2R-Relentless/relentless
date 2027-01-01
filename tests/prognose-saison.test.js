/* F81, Teil A: „Saison und Events“ als Zeitstrahl (32c) und Fitness am Start an allen Stellen. Abnahmepunkte 9 bis 11, Sonderfälle, 375 pt.
   Helfer: pcApp, psLayout, psTipp aus plan-check.test.js, egTx, egD, egSchmal aus event-grafik.test.js */
R.file = 'prognose-saison';
const PS_SUBS = [{name:'Klassiker', date:'2027-04-18', prio:'A', dist:120, hm:1500}, {name:'Bergzeitfahren', date:'2027-05-09', prio:'B', dist:30, hm:900}, {name:'Kriterium', date:'2027-05-23', prio:'C', dist:50}];
const PS_RIDES = "S.man = [-3, -2, -1].map(k => ({id:'r' + k, day:iso(k), ts:iso(k) + 'T08:00:00.000Z', sec:5400, km:45, tss:70}))";
const psApp = async (o = {}, d, js) => { const a = await pcApp({subs0:PS_SUBS, ...o}, d, js); a.page('ev-subs'); return a; };
const psTag = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const psK = a => egTx(a, '.ps-ka .eg-kv div'), psZ = a => [...egD(a).querySelectorAll('.ps-ev')].map(z => ({p:z.querySelector('.ps-pr').textContent, n:z.querySelector('.font-semibold').textContent, w:z.querySelector('.ps-wa').textContent, alt:!!z.closest('details')}));
const psPkt = (a, sel) => { const l = egD(a).querySelector('.ps-sai ' + sel); return l ? l.getAttribute('points').trim().split(/\s+/).map(q => q.split(',').map(Number)) : null; };

test('Saison: Kacheln, eine Fahne und eine Zeile je Event, zeitlich geordnet, Knopf zum Bearbeiten', async () => {
  const a = await psApp(), t = a.text().replace(/\s+/g, ' '); eq(psZ(a), [{p:'A', n:'Klassiker', w:'in 60 Tagen', alt:false}, {p:'B', n:'Bergzeitfahren', w:'in 81 Tagen', alt:false}, {p:'C', n:'Kriterium', w:'in 95 Tagen', alt:false}, {p:'A', n:'Alpen-Marathon', w:'in 109 Tagen', alt:false}]);
  const k = psK(a).join(' '); ok(/Nächstes Event/.test(k) && /60 Tage/.test(k) && /109 Tage/.test(k) && /Events geplant/.test(k) && /4/.test(k), k); eq(egTx(a, '.ps-sai .ps-fa text').sort(), ['A', 'A', 'B', 'C']); ok(/Fahnen = Events nach Priorität A, B und C/.test(t) && /Fitness über die Saison/.test(t) && /Alpen-Marathon ?06\.06\.2027 · 110 km, 1\.350 hm · Saisonhöhepunkt/.test(t), t);
  eq(egTx(a, '.ps-ka').length, 1); eq((t.match(/Stand am Morgen des Events\. Die Belastung des Rennens zählt erst danach\./g) || []).length, 1, 'Satz genau einmal'); ok(egD(a).querySelector('.eg-leg').children.length >= 4, 'Phasen in der Legende');
  [...egD(a).querySelectorAll('#app button')].find(b => b.textContent === 'Events bearbeiten').click(); eq(a.$('S.step'), 4, 'Formular'); a.noErrors();
});

test('Abnahme 9: Fitness gestrichelt aus dem Plan, durchgezogen nur bis heute aus Fahrten, letzter Punkt genau am Eventtag', async () => {
  const a = await psApp(); ok(!egD(a).querySelector('.ps-ist') && egD(a).querySelector('.ps-pl')); ok(/Aus dem Plan geschätzt, noch nicht aus deinen Fahrten\./.test(a.text()) && !/Durchgezogen/.test(a.text()));
  const b = await psApp({}, '2027-02-17', PS_RIDES), ist = psPkt(b, '.ps-ist'), pl = psPkt(b, '.ps-pl'), hx = +egD(b).querySelector('.ps-he').getAttribute('x1'), fx = Math.max(...[...egD(b).querySelectorAll('.ps-sa')].map(l => +l.getAttribute('x1'))); ok(ist && pl); near(ist[ist.length - 1][0], hx, .11, 'durchgezogen bis heute'); near(pl[0][0], hx, .11, 'gestrichelt ab heute'); near(pl[pl.length - 1][0], fx, .11, 'Ende am Eventtag'); ok(ist.concat(pl).every((q, i, A) => !i || q[0] >= A[i - 1][0] - .11), 'zeitlich geordnet');
  ok(/Durchgezogen: aus deinen Fahrten\. Gestrichelt: wenn du wie geplant trainierst\./.test(b.text()) && !/Aus dem Plan geschätzt/.test(b.text())); [a, b].forEach(x => x.noErrors());
});

test('Startwert-Fitness an allen Stellen gleich: Saison, Kurvenende, Event-Karte, Plan-Check, Formkurve; für A, B und C', async () => {
  for (const js of ['', PS_RIDES]) for (const [d, subs0] of [['2027-02-17', PS_SUBS], ['2027-06-03', [{name:'Vorabend', date:'2027-06-05', prio:'C', dist:60, hm:500}]]]) { const a = await pcApp({subs0}, d, js), F = pcJ(a, 'seasonForecast(S.p).filter(o => !o.past).map(o => ({id:o.id, name:o.name, date:o.date, main:!!o.main, f:o.form}))'), Rw = pcJ(a, 'formRows(S.p).rows.map(r => [r.day, r.ctl, r.ctl0, r.tsb])'); ok(F.length >= 2);
    const karten = (a.page('ev-saison'), Object.fromEntries([...egD(a).querySelectorAll('.evcard')].map(c => [c.dataset.ev, c.textContent]))); eq((a.text().match(/Stand am Morgen des Events/g) || []).length, 1, 'Satz einmal'); a.page('check'); const sce = Object.fromEntries([...egD(a).querySelectorAll('.sce')].map(c => [c.dataset.ev, c.textContent]));
    F.forEach(o => { const i = Rw.findIndex(r => r[0] === o.date), n = Math.round(Rw[i - 1][1]), w = `${d}${js ? ' Fahrten' : ''} ${o.name}`; eq(o.f.ctl0, n, w + ': Wert des Vorabends'); [karten[o.id], sce[o.id]].forEach((t, k) => eq(+(t.match(/Fitness (\d+)/) || [])[1], n, w + ['Event-Karte', 'Plan-Check'][k])); if (!js) eq(a.$(`evFit0(evSum(S.p, '${o.id}').form)`), n, w + ': Vorschau'); });
    const m = F.find(o => o.main); ok(a.page('ev-subs').replace(/\s+/g, ' ').includes(`am Start des Hauptevents ${m.f.ctl0}`), 'Saison'); eq(a.$('psSaiD(S.p, formRows(S.p)).rows.slice(-1)[0].ctl === formRows(S.p).rows.find(r => r.day === S.p.eventDate).ctl0'), true, 'Kurvenende'); if (js) ok(a.page('sform').replace(/\s+/g, ' ').includes(`Fitness etwa ${m.f.ctl0}, Form`), 'Formkurve'); a.noErrors(); }
});

/* Fehler F81: Sobald es Fahrten gibt, rechnet evSum (43e) die Vorschau „So ändert sich dein Plan“ weiter mit formPlan (nur Plan), alle anderen Stellen mit formRows (Fahrten).
   Die Spalte „Vorher“ nennt dann eine andere Fitness als die Event-Karte, von der man kommt (Festlegung: alle Stellen dieselbe Zahl). */
test('Änderungsvorschau „Vorher“ nennt dieselbe Fitness am Start wie die Event-Karte, auch mit Fahrten', async () => {
  const a = await pcApp({subs0:PS_SUBS}, '2027-02-17', PS_RIDES), F = pcJ(a, 'seasonForecast(S.p).map(o => [o.name, evFit0(o.form)])'); eq(pcJ(a, 'seasonForecast(S.p).map(o => [o.name, evFit0(evSum(S.p, o.id).form)])'), F); a.noErrors();
});

test('Urteile unverändert: Grenzen 90 und 85 % rechnen mit dem Tageswert, der Startwert ändert nur den Text', async () => {
  const a = await boot(), U = (o, pk) => a.$(`evForm(${JSON.stringify(o)}, ${pk})`)[0]; for (const c0 of [undefined, 1, 40, 80, 100]) { eq(U({prio:'A', form:{ctl:90, ctl0:c0, tsb:8}}, 100), 'ok', 'genau 90 %'); eq(U({prio:'A', form:{ctl:89, ctl0:c0, tsb:8}}, 100), 'mid'); eq(a.$(`vzRaceHint(8, 85, 100, ${c0})`), '', 'genau 85 %'); ok(/deutlich unter dem Höchstwert/.test(a.$(`vzRaceHint(8, 84, 100, ${c0})`))); }
  ok(a.$('vzRaceHint(8, 84, 100, 78)').includes('etwa 78') && a.$('vzRaceHint(8, 84, 100)').includes('etwa 84'), 'Text nennt den Startwert, ohne ihn wie früher'); a.noErrors();
});

test('Abnahme 10: müde Form mit erreichbarer Zielzeit, Formspitze „nein“, Marke bleibt „Auf Kurs“', async () => {
  const viel = "S.man = Array.from({length:12}, (_, k) => ({id:'v' + k, day:iso(-1 - k), ts:iso(-1 - k) + 'T08:00:00.000Z', sec:18000, km:150, tss:k < 8 ? 260 : 40}))", a = await pcApp({targetTime:'5:00', subs0:[{name:'Vorabend', date:'2027-06-05', prio:'C', dist:40, hm:200}]}, '2027-06-05', viel);
  const m = pcJ(a, '(() => { const c = seasonCheck(S.p, planCheck(S.p, true)), m = c.F.find(o => o.main); return {tsb:m.form.tsb, lab:m.lab, why:m.why, pk:c.aPk.map(x => x.ok)}; })()'); ok(m.tsb < 0, 'müde: ' + m.tsb); eq([m.lab, m.pk], ['Auf Kurs', [false]]); ok(/A-Events in der Formspitze: Alpen-Marathon nein/.test(a.voll().replace(/\s+/g, ' '))); eq(egTx(a, '#fx-pc .eg-ma'), ['Auf Kurs']); a.noErrors();
});

test('Ein Event, kein weiteres; ohne Event-Ziel nur der Abschnitt „Zwift-Rennen“ (F91); ohne Plan „Kein Event im Plan“ und kein Fehler', async () => {
  const a = await psApp({subs0:[]}); eq(psZ(a).map(z => z.n), ['Alpen-Marathon']); ok(!/Nächstes Event/.test(a.text()) && /Noch keine weiteren Events/.test(a.text())); eq(egTx(a, '#app section button').filter(t => /Events/.test(t)), ['Events hinzufügen']); eq(egTx(a, '.ps-sai .ps-fa text'), ['A']); ok(!/Fahnen = /.test(a.text()));
  /* F91: Pläne ohne Event-Ziel tragen auf dieser Seite Zwift-Rennen ein: kein Zeitstrahl, keine Event-Knöpfe, kein „Kein Event im Plan“ */
  const b = await pcApp({goal:'fitness', endDate:'2027-06-06'}), t = b.page('ev-subs'); ok(!/Kein Event im Plan|Diese Seite gehört zu Plänen mit einem Event als Ziel/.test(t) && !egD(b).querySelector('.ps-sai'), t.slice(0, 300));
  const z = egD(b).getElementById('fx-zwrs'); ok(z, 'Abschnitt „Zwift-Rennen“'); eq(z.querySelector('h2').textContent, 'Zwift-Rennen'); ok(/^(Ein Rennen ersetzt eine harte Einheit der Woche\.|In den nächsten Wochen ist keine harte Einheit geplant\. Ein Rennen kommt obendrauf\.)$/.test(z.querySelector('p').textContent), z.querySelector('p').textContent);
  eq(egTx(b, '#app section button'), ['Zwift-Rennen hinzufügen'], 'einziger Knopf der Seite'); ok(z.querySelector('button').getBoundingClientRect().height >= 44, 'Tippfläche'); ok(!/Events hinzufügen|Events bearbeiten|Nächstes Event/.test(t), 'keine Event-Knöpfe');
  eq(b.$('psSaison(null)').includes('Kein Event im Plan'), true, 'ohne Plan'); [a, b].forEach(x => x.noErrors());
});

test('20 Events: Liste vollständig, jede Fahne da, Buchstaben nie übereinander, Hauptevent immer mit Buchstabe', async () => {
  const E = Array.from({length:20}, (_, i) => ({name:'Rennen ' + (i + 1), date:psTag('2027-02-20', i * 5), prio:'CBCAC'[i % 5], dist:60 + i, hm:500}));
  for (const en of [0, 1]) { const a = await psApp({subs0:E}); egSchmal(a); if (en) await a.en(); a.page('ev-subs'); eq(psZ(a).length, 21); eq(psZ(a).map(z => z.n).slice(0, 20), E.map(e => e.name)); eq(egD(a).querySelectorAll('.ps-sai line.ps-st').length, 21, 'ein Strich je Event');
    const X = [...egD(a).querySelectorAll('.ps-sai .ps-fa rect')].map(r => [+r.getAttribute('y'), +r.getAttribute('x')]).sort((p, q) => p[0] - q[0] || p[1] - q[1]); X.forEach((q, i) => ok(!i || q[0] !== X[i - 1][0] || q[1] - X[i - 1][1] >= 17.9, 'Fahnen übereinander')); ok(X.some(q => q[1] > 315), 'Hauptevent mit Fahne'); eq(psLayout(a), []); eq(psTipp(a), []); a.noErrors(); }
});

test('Event nach Woche 52: Phasen und Fitness enden dort mit Hinweis, Hauptevent bleibt am Ende; genau 52 Wochen ohne Hinweis', async () => {
  const HIN = /höchstens 52 Wochen im Voraus geplant/, a = await psApp({subs0:[]}), auf = d => { a.$(`S.p.eventDate = '${d}'; S.p.pcV = null`); a.page('ev-subs'); }; /* Beginn 04.01.2027 */
  auf('2028-04-30'); const ph = [...egD(a).querySelectorAll('.ps-ph')], end = Math.max(...ph.map(r => +r.getAttribute('x') + +r.getAttribute('width'))), P = psPkt(a, '.ps-pl'); ok(HIN.test(a.text())); near(end, 28 + 364 / 482 * 309, 1, 'Band endet nach 52 Wochen'); ok(P[P.length - 1][0] <= end + .1, 'Kurve endet mit dem Band'); eq(egTx(a, '.ps-sai .ps-fa text'), ['A']); ok(!/am Start des Hauptevents/.test(a.text()), 'kein erfundener Wert'); eq(psLayout(a).filter(x => !/^Seite/.test(x)), []);
  auf('2028-01-02'); ok(!HIN.test(a.text()) && /am Start des Hauptevents \d+/.test(a.text().replace(/\s+/g, ' ')), 'letzter Tag der 52. Woche'); auf('2028-01-03'); ok(HIN.test(a.text()), 'ein Tag später'); a.noErrors();
});

test('Vergangene Events eingeklappt, heute und morgen richtig benannt, Hauptevent vorbei; um 8 und 20 Uhr gleich', async () => {
  const a = await psApp(), um = (d, h) => { a.setNow(new Date(`${d}T${h}:00`).getTime()); a.$('S.wk = curWeek(S.p)'); a.page('ev-subs'); return psZ(a); };
  for (const h of ['00:10', '08:00', '20:00', '23:50']) { eq(um('2027-05-08', h).map(z => [z.n, z.w, z.alt]), [['Bergzeitfahren', 'in 1 Tag', false], ['Kriterium', 'in 15 Tagen', false], ['Alpen-Marathon', 'in 29 Tagen', false], ['Klassiker', 'vor 20 Tagen', true]], h); eq(um('2027-05-09', h)[0].w, 'heute', h); ok(/Heute/.test(psK(a)[0]), h); eq(um('2027-05-10', h).filter(z => z.alt).map(z => [z.n, z.w]), [['Bergzeitfahren', 'vor 1 Tag'], ['Klassiker', 'vor 22 Tagen']], h); }
  um('2027-05-24', '09:30'); ok(/Alle weiteren Events liegen hinter dir/.test(a.text())); ok(!egD(a).querySelector('details.eg-dt').open); um('2027-06-06', '09:30'); ok(/Heute/.test(psK(a).join())); um('2027-06-10', '09:30'); ok(/vorbei/.test(psK(a).join()) && /Alle Events liegen hinter dir/.test(a.text()), a.text().slice(0, 300)); eq(psZ(a).filter(z => !z.alt).length, 0); a.noErrors();
});

test('Ohne Leistungsmesser: Fitness als geschätzt gekennzeichnet, keine Watt; Event ohne Strecke und Name mit HTML', async () => {
  const a = await psApp({noPwr:true, subs0:[{name:'<img src=x onerror=boom()> & Co', date:'2027-05-02', prio:'B', dist:'', hm:''}]}); ok(/Fitness über die Saison \(geschätzt\)/.test(a.text()) && !/\d\s?W\b/.test(a.voll())); eq(psZ(a)[0].n, '<img src=x onerror=boom()> & Co'); ok(!egD(a).querySelector('#app .ps-ev img') && !/undefined|NaN|null/.test(a.voll())); a.noErrors();
});

test('Sinkende Fitness vor dem A-Event wird erklärt, nur wenn sie sinkt', async () => {
  const a = await psApp(), s = f => a.$(`psSaiD(S.p, {src:'plan', rows:Array.from({length:120}, (_, i) => ({day:addD('2027-02-10', i), ctl:${f}, ctl0:${f}}))}).sinkt`); eq([s('40 + i * .1'), s('60 - i * .1')], [false, true]); eq(/Vor dem Event sinkt die Fitness absichtlich: Du wirst frischer\./.test(a.text()), a.$('psSaiD(S.p, formRows(S.p)).sinkt')); a.noErrors();
});

test('375 pt: Zeitstrahl, Kacheln und Zeilen, deutsch und englisch, hell und dunkel, mit und ohne Fahrten', async () => {
  const lang = [{name:'Internationale Schwarzwaldrundfahrt mit Zeitnahme', date:'2027-04-18', prio:'A', dist:223.5, hm:4100}, {name:'Donaudampfschifffahrtsgesellschaftsrennen', date:'2027-04-20', prio:'B', dist:60, hm:300}], bad = [];
  for (const [n, o, d] of [['1 Event', {subs0:[]}], ['kurzer Plan', {eventDate:'2027-02-21', subs0:[]}], ['lange Namen', {subs0:lang}], ['über ein Jahr', {eventDate:'2028-04-30', subs0:lang}], ['Eventtag', {}, '2027-06-06'], ['Planstart', {}, '2027-01-04'], ['vorbei', {}, '2027-06-10']]) for (const js of ['', PS_RIDES]) { const a = await psApp(o, d, js); egSchmal(a); for (const s of ['de', 'en']) { if (s === 'en') { await a.en(); egD(a).documentElement.dataset.theme = 'dark'; } a.page('ev-subs'); [...psLayout(a), ...psTipp(a).map(x => 'Tippfläche ' + x)].forEach(x => bad.push(`${n}${js ? ', Fahrten' : ''} ${s}: ${x}`)); } a.noErrors(); }
  eq(bad, []);
});

test('Englisch ohne Lücken: Saison, Event-Karte und Event-Seite, in jeder Lage', async () => {
  for (const [o, d, js] of [[{}, '2027-02-17', PS_RIDES], [{subs0:[]}, '2027-02-17', ''], [{}, '2027-05-09', ''], [{}, '2027-05-24', PS_RIDES], [{}, '2027-06-10', ''], [{eventDate:'2028-04-30'}, '2027-02-17', ''], [{noPwr:true}, '2027-02-17', '']]) { const a = await psApp(o, d, js); await a.en(); for (const k of ['ev-subs', 'ev-saison', 'event', 'ev-goal']) { a.page(k); await a.tick(30); a.w.__iMiss = new Map(); a.$('render()'); await a.tick(30); /* erst danach zählen: page() baut vorher kurz die Startseite auf */ eq([...a.w.__iMiss.keys()], [], `${k} ${d}`); }
    a.page('ev-subs'); ok(!/Fitness heute|am Start|Hauptevent|Tagen?\b|vorbei|Stand am Morgen/.test(a.voll().replace(/Alpen-Marathon/g, '')), 'deutsche Reste: ' + d); if (d < '2027-06') ok(/fitness/i.test(a.text())); a.noErrors(); }
});

test('Abnahme 11: Startwert ist nur eine Anzeige, Fitness, Form und Einheiten je Tag wie ohne ihn', async () => {
  const a = await pcApp({subs0:PS_SUBS}, '2027-02-17', PS_RIDES), R = pcJ(a, 'formRows(S.p).rows.map(r => ({d:r.day, c:r.ctl, s:r.ctl0, t:r.tsb}))'), plan = a.$('JSON.stringify([S.plan, S.p.subs, Array.from({length:22}, (_, i) => genWeek(S.p, i + 1))])'); R.slice(1).forEach((r, i) => near(r.s, R[i].c, 1e-9, r.d)); ok(R.some((r, i) => i && Math.abs(r.c - r.s) > .5), 'Tageswert enthält die Belastung');
  a.page('ev-subs'); a.page('ev-saison'); a.page('check'); eq(a.$('JSON.stringify([S.plan, S.p.subs, Array.from({length:22}, (_, i) => genWeek(S.p, i + 1))])') === plan, true); a.noErrors();
});
/* Fehler: Der Satz „Am Start (…): Fitness etwa …, also …“ und der Hinweis aus vzRaceHint haben keine englische Fassung (27). Schon vor F81 so, F81 hat den Satz angefasst: jetzt „At the start (…): Fitness etwa 38 …“ */
test('Englisch ohne Lücken: Satz „Am Start“ der Formkurve', async () => {
  const a = await pcApp({subs0:PS_SUBS}, '2027-02-17', PS_RIDES); await a.en(); a.page('sform'); await a.tick(30); a.w.__iMiss = new Map(); a.$('render()'); await a.tick(30); eq([...a.w.__iMiss.keys()], []); a.noErrors();
});
test('20 Events: fünf nächste und das Hauptevent offen, Rest eingeklappt, knappe Abstände in einem Kasten; Spitze am Eventtag „nach dem Rennen“', async () => {
  const E = Array.from({length:19}, (_, i) => ({name:'Rennen ' + (i + 1), date:psTag('2027-02-20', i * 5), prio:'CBCAC'[i % 5], dist:60 + i, hm:500})), a = await psApp({subs0:E}); eq(psZ(a).filter(z => !z.alt).map(z => z.n), [...E.slice(0, 5).map(e => e.name), 'Alpen-Marathon']); ok(/Weitere Events \(14\)/.test(a.text())); const eng = a.$('seasonInfo(S.p).gaps.filter(x => x.keep).length'); eq(egD(a).querySelectorAll('.ps-gb').length, 1); eq(egD(a).querySelectorAll('.ps-gb li').length, eng); a.noErrors();
  const b = await pcApp({subs0:PS_SUBS}, '2027-02-17', PS_RIDES), pk = b.$('seasonCheck(S.p).peak.day'), ev = pcJ(b, 'seasonForecast(S.p).map(o => o.date)'); eq(/Höchste Fitness: etwa \d+ am \d\d\.\d\d\., nach dem Rennen/.test(b.voll().replace(/\s+/g, ' ')), ev.includes(pk)); b.page('sform'); eq(/, nach dem Rennen/.test(b.text()), ev.includes(b.$('(() => { const R = vzRows(); return R.rows.filter(r => r.day <= R.end).reduce((m, r) => !m || r.ctl > m.ctl ? r : m, null).day; })()'))); b.noErrors();
});
