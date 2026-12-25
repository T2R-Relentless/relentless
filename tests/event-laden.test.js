/* F80, Teil B: Kohlenhydrat-Laden mit Mitzählen (32b): Schwellen und Texte, Tage, Eingaben, Altdaten, Löschen, Sicherung, Datenschutz, Oberfläche.
   Soll: Nachtrag der Fachregeln (a bis e, Abnahmepunkte 1 bis 9) und „Festgelegt“ im Konzept. Helfer eg… aus event-grafik.test.js. */
R.file = 'event-laden';
const elBox = a => a.w.document.getElementById('eg-lade');
const elQ = (a, f) => elBox(a).querySelector(`[data-f="${f}"]`);
const elTipp = (a, f) => { const b = elQ(a, f); ok(b, 'Knopf ' + f); b.click(); };
const elSum = (a, n) => a.$(`egKlSum(iso(${n || 0}))`);
const elKopf = a => elBox(a).querySelector('.eg-kf').innerText.replace(/\s*\n+\s*/g, ' | ').trim();
const elKl = a => a.$("JSON.stringify(S.kl === undefined ? null : S.kl)");
/* Karte n Tage vor dem Event öffnen (Reiter „Vorbereitung“) */
function elTag(a, n, js){ a.$(`S.p.eventDate = iso(${n}); efSel = null; egKlSel = null; ${js || ''}; evFT = 0`); a.page('ev-fuel'); return elBox(a) ? elBox(a).innerText : ''; }
const elApp = async (d, n, js) => { const a = await egApp({weight:75, targetTime:'4:30', ...d}, "S.p.kgHk = 'eingegeben'; if (S.d) S.d.kgHk = 'eingegeben'"); elTag(a, n ?? 2, js); return a; };
const elZeile = a => { a.page(null); const z = a.w.document.getElementById('eg-lh'); return z ? z.innerText.replace(/\s*\n+\s*/g, ' ').trim() : ''; };
const elWarte = async (a, cond, was) => { for (let i = 0; i < 200; i++) { if (await cond()) return; await a.tick(25); } throw new Fail('Zeitüberschreitung: ' + was); };
/* Saison: A am 19. und 20.06.2027 hintereinander, kurzes B, C, langes B */
const EL_SUBS = [{name:'B kurz', date:'2027-06-10', prio:'B', dist:40, hm:200}, {name:'C lang', date:'2027-06-14', prio:'C', dist:120, hm:1500}, {name:'A eins', date:'2027-06-19', prio:'A', dist:120, hm:1500}, {name:'A zwei', date:'2027-06-20', prio:'A', dist:120, hm:1500}, {name:'B lang', date:'2027-07-04', prio:'B', dist:130, hm:1500}];
async function elSaison(){ const a = await boot({now:at(2027, 6, 1)}); egPlan(a, {weight:76, eventDate:'2027-07-24'}, '', EL_SUBS); return a; }

test('Stufen bei 50, 60, 75 und 95 kg: genau an 8, 10 und 12 g pro kg und je 5 g daneben', async () => {
  const a = await elApp();
  for (const [kg, ok8, lo, hi] of [[50, 400, 500, 600], [60, 480, 600, 720], [75, 600, 750, 900], [95, 760, 950, 1140]]) {
    a.$(`S.p.weight = ${kg}`); const de = v => v.toLocaleString('de-DE'), z = `${de(lo)} bis ${de(hi)} g`;
    const kopf = g => { a.$(`S.kl = {[iso(0)]:{m:{}, x:{}, g:${g}}}; egKlNeu()`); return elKopf(a); };
    const vor = g => `${de(g)} g | von ${z} heute | `;
    for (const [g, t] of [[5, `noch etwa ${de(lo - 5)} g bis zum Zielbereich`], [ok8 - 5, `noch etwa ${de(lo - ok8 + 5)} g bis zum Zielbereich`], [ok8, 'Gut versorgt'], [ok8 + 5, 'Gut versorgt'], [lo - 5, 'Gut versorgt'], [lo, 'Im Zielbereich'], [lo + 5, 'Im Zielbereich'], [hi - 5, 'Im Zielbereich'], [hi, 'Im Zielbereich'], [hi + 5, 'Das reicht für heute. Mehr bringt keinen Vorteil.']]) eq(kopf(g), vor(g) + t, `${kg} kg, ${g} g`);
    a.$('delete S.kl; egKlNeu()'); ok(elBox(a).innerText.includes('Ziel heute') && elKopf(a).includes(z)); ok(!/Für dich reicht weniger/.test(elBox(a).innerText)); eq(/Alle Mahlzeiten zusammen wären mehr, als du brauchst\. Such dir aus, was dir schmeckt\./.test(elBox(a).innerText), kg === 50, kg + ' kg: Beispieltag über dem Ziel');
  }
  /* über dem Ziel: Balken endet am Rand, gleiche Farben */
  a.$('S.p.weight = 50; S.kl = {[iso(0)]:{m:{f:1.5, mi:1.5, a:1.5, v:1.5}, x:{re:5}, g:300}}; egKlNeu()'); elBox(a).querySelectorAll('.eg-kb rect').forEach(r => ok(+r.getAttribute('x') + +r.getAttribute('width') <= 340.5, 'Balken im Rand')); elBox(a).querySelectorAll('.eg-kb .eg-sb').forEach(r => ok(/^eg-sb eg-f[03]\b/.test(r.getAttribute('class')), r.getAttribute('class')));
  a.noErrors();
});

test('Beispieltag vor den Ladetagen: 50 kg weniger, 60 kg reicht, 75 kg Flaschen, 95 kg größere Portionen', async () => {
  const a = await elApp({}, 5); for (const [kg, re] of [[50, /Für dich reicht weniger, lass eine Zwischenmahlzeit weg\./], [60, /Das reicht für dich\./], [75, /Im Beispiel fehlen für dich etwa 85 g: 3 zusätzliche Flaschen/], [95, /Im Beispiel fehlen für dich etwa 285 g\. Am einfachsten sind größere Portionen bei jeder Mahlzeit/]]) { const t = elTag(a, 5, `S.p.weight = ${kg}`); ok(re.test(t), kg + ' kg'); ok(/Vorschlag zum Nachmachen/.test(t) && /≈ 665 g/i.test(t)); } a.noErrors();
});

test('Ab 20 Uhr unter 8 g pro kg kein „noch“, darüber bleiben die Stufen', async () => {
  const a = await elApp(); a.$('S.kl = {[iso(0)]:{m:{f:1}, x:{}, g:0}}'); for (const [h, m, soll] of [[19, 59, 'noch etwa 620 g bis zum Zielbereich'], [20, 0, 'Iss, was dir guttut. Nichts erzwingen.'], [20, 1, 'Iss, was dir guttut. Nichts erzwingen.'], [23, 59, 'Iss, was dir guttut. Nichts erzwingen.']]) { a.setNow(at(2026, 11, 11, h, m)); a.$('egKlNeu()'); ok(elKopf(a).endsWith(soll), `${h}:${m} ${elKopf(a)}`); }
  a.$('S.kl = {[iso(0)]:{m:{}, x:{}, g:600}}; egKlNeu()'); ok(/Gut versorgt$/.test(elKopf(a))); a.noErrors();
});

test('Alles antippen und zurücknehmen ergibt den Anfangszustand; Summe = Segmente = Kopf; nie „0 g“', async () => {
  const a = await elApp(), html = elBox(a).innerHTML, seg = () => a.$('egKlTeile(egKlSt()[iso(0)]).reduce((s, x) => s + x[2], 0)'), kopf = () => +elKopf(a).split(' g')[0].replace('.', ''); ok(!/(^|\s)0 g/.test(elBox(a).innerText)); eq(elKl(a), 'null'); let soll = 0;
  for (const [k, g] of [['f', 130], ['v', 120], ['mi', 150], ['n', 85], ['a', 130], ['s', 50]]) { elTipp(a, 'm' + k); soll += g; eq([elSum(a), seg(), kopf()], [soll, soll, soll], k); eq(elQ(a, 'm' + k).getAttribute('aria-pressed'), 'true'); } eq(soll, 665);
  eq(elBox(a).querySelectorAll('.eg-po').length, 1, 'Portionen nur bei der zuletzt angetippten'); eq(elQ(a, 'of').innerText.replace(/\s+/g, ' ').trim(), '≈ 130 g ganz · ändern'); elTipp(a, 'of'); eq(elBox(a).querySelectorAll('.eg-po').length, 1); elTipp(a, 'pf0.5'); eq(elSum(a), 600, 'Frühstück halb'); elTipp(a, 'pf1.5'); eq(elSum(a), 730, 'eineinhalb'); eq(elQ(a, 'pf1.5').getAttribute('aria-pressed'), 'true'); eq([...elBox(a).querySelectorAll('.eg-po')][0].innerText.replace(/\s+/g, ' ').trim(), 'halb ganz eineinhalb', 'keine doppelte Portion');
  for (const k of ['f', 'v', 'mi', 'n', 'a', 's']) elTipp(a, 'm' + k); eq(elKl(a), 'null'); eq(elBox(a).innerHTML, html, 'Karte wie vorher'); ok(!/(^|\s)0 g/.test(elBox(a).innerText)); a.noErrors();
});

test('Schnellauswahl: acht Einträge mit den Werten der Fachregeln, ganze Stücke von 0 bis 20', async () => {
  const a = await elApp(); elQ(a, 'mehrs').click(); const Z = [...elBox(a).querySelectorAll('.eg-xz')].map(z => z.querySelector('span').innerText.replace(/\s+/g, ' ').trim());
  eq(Z, ['Saft oder Sportgetränk 1 Flasche, 500 ml · ≈ 40 g', 'Banane 1 Stück · ≈ 25 g', 'Gel 1 Stück · ≈ 25 g', 'Riegel 1 Stück · ≈ 35 g', 'Laugenbrezel 1 Stück, etwa 80 g · ≈ 40 g', 'Brötchen mit Marmelade 1 Stück · ≈ 40 g', 'Reis oder Nudeln 1 Teller, 250 g gekocht · ≈ 60 g', 'Gummibärchen 50 g · ≈ 40 g']);
  let s = 0; for (const [k, g] of [['fl', 40], ['ba', 25], ['gel', 25], ['ri', 35], ['lb', 40], ['br', 40], ['re', 60], ['gu', 40]]) { elTipp(a, 'h' + k); elTipp(a, 'h' + k); elTipp(a, 'w' + k); s += g; eq(elSum(a), s, k); elTipp(a, 'w' + k); elTipp(a, 'w' + k); s -= g; eq(elSum(a), s, k + ' nie unter 0'); }
  eq(elKl(a), 'null'); for (let i = 0; i < 23; i++) elTipp(a, 'hgel'); eq(elSum(a), 500, 'höchstens 20'); a.noErrors();
});

test('Eigene Zahl: 1 bis 300 g, auf 5 g gerundet, Zurücknehmen; Ungültiges ändert nichts und nennt den Grund', async () => {
  const a = await elApp(); elQ(a, 'mehrs').click(); const setz = t => { a.w.document.getElementById('egKlGi').value = t; elTipp(a, 'gp'); return [elSum(a), !!a.w.document.getElementById('egKlGm')]; };
  for (const [t, g] of [['1', 5], ['40', 40], [' 40 ', 40], ['12,5', 15], ['12.4', 10], ['300', 300]]) { a.$('delete S.kl; egKlMsg = ""; egKlNeu()'); eq(setz(t), [g, false], JSON.stringify(t)); }
  for (const t of ['', '0', '-5', '301', '0,5', '300,5', 'abc', '1e2', '40 g', '9999']) { a.$('delete S.kl; egKlMsg = ""; egKlNeu()'); eq(setz(t), [0, true], JSON.stringify(t)); ok(/Bitte eine Zahl von 1 bis 300 eintragen\./.test(elBox(a).innerText)); eq(a.w.document.getElementById('egKlGi').value, t, 'Eingabe bleibt zum Korrigieren'); eq(a.w.document.getElementById('egKlGi').getAttribute('aria-invalid'), 'true'); }
  a.$('delete S.kl; egKlMsg = ""; egKlNeu()'); setz('40'); setz('60'); eq(elSum(a), 100, 'mehrere Einträge'); elTipp(a, 'gn'); eq(elKl(a), 'null', 'Zurücknehmen'); ok(/Gramm Kohlenhydrate \(nicht Gewicht des Essens\)/.test(elBox(a).innerText)); a.noErrors();
});

test('Tage −3 bis +1, morgens, 20:01 Uhr und kurz nach Mitternacht: nur vorletzter Tag und Vortag, Nachtragen nur am Vortag', async () => {
  const a = await elApp(); for (const [h, m] of [[0, 1], [8, 0], [12, 1], [20, 1], [23, 59]]) { a.setNow(at(2026, 11, 11, h, m)); for (const [n, offen, wahl] of [[4, 0, 0], [3, 0, 0], [2, 1, 0], [1, 1, 2], [0, 0, 0], [-1, 0, 0]]) { a.$('delete S.kl'); elTag(a, n); const w = `${n} Tage, ${h}:${m}`;
      eq(elBox(a).querySelectorAll('.eg-ha').length, offen ? 6 : 0, w + ': antippbar'); eq(elBox(a).querySelectorAll('[data-f^="t2"]').length, wahl, w + ': Tageswahl'); eq(elZeile(a) !== '', !!offen, w + ': Zeile auf Heute'); } }
  /* Aufrufe für nicht erlaubte Tage ändern nichts: Zukunft, Tage davor, Eventtag */
  a.setNow(NOW0); for (const [n, tage] of [[3, [-1, 0, 1, 2]], [2, [-1, 1, 2]], [1, [-2, 1]], [0, [-2, -1, 0]], [-1, [-3, -2, -1, 0]]]) { elTag(a, n); tage.forEach(d => { a.$(`egKlTog(iso(${d}), 'f'); egKlPlus(iso(${d}), 'fl', 1); egKlG(iso(${d}), '40'); egKlTeil(iso(${d}), 'f', 1.5)`); }); eq(elKl(a), 'null', n + ' Tage vorher'); }
  a.noErrors();
});

test('Vortag: vorletzten Tag nachtragen, ohne Einstufung; Eventtag und danach nur ansehen und löschen', async () => {
  const a = await elApp({}, 1); elTipp(a, 'mf'); eq([elSum(a), elSum(a, -1)], [130, 0], 'heute zuerst'); elTipp(a, 't' + a.$('iso(-1)')); elTipp(a, 'mmi'); eq([elSum(a), elSum(a, -1)], [130, 150]);
  ok(/^Di: 150 g gezählt \| Nicht alles angetippt\? Kein Problem\.$/.test(elKopf(a)), elKopf(a)); ok(!/noch etwa|Gut versorgt|Zielbereich\./.test(elKopf(a)));
  for (const n of [0, -1]) { const t = elTag(a, n); if (n === 0) { ok(/150 g gezählt|nicht gezählt/.test(t)); } eq(elBox(a).querySelectorAll('.eg-ha, .eg-xz, #egKlGi').length, 0); ok(elQ(a, 'weg'), 'löschen möglich'); ok(!/noch etwa|Gut versorgt|Im Zielbereich|Das reicht/.test(t)); }
  a.$('S.kl = {[iso(-1)]:{m:{f:1}, x:{}, g:0}}'); const t = elTag(a, 0); ok(/130 g gezählt/.test(t) && /nicht gezählt/.test(t) && /Nicht alles angetippt\? Kein Problem\./.test(t) && /nur Frühstück\s*·\s*115 bis 190 g/.test(t), t.slice(0, 300)); a.noErrors();
});

test('Mitternacht bei offener Seite: Der Knopf zählt für den Tag, der angezeigt war; am Eventtag landet nichts', async () => {
  const a = await elApp(); const tag = a.$('iso(0)'); a.setNow(at(2026, 11, 12, 0, 5)); elTipp(a, 'mf'); eq(a.$(`egKlSum('${tag}')`), 130, 'alter Tag'); eq(elSum(a), 0, 'neuer Tag leer'); eq(a.$('egKlSel'), tag); ok(/^Mi: 130 g gezählt/.test(elKopf(a)), 'Karte bleibt beim angetippten Tag: ' + elKopf(a)); ok(elQ(a, 't' + a.$('iso(0)')), 'heute wählbar');
  const b = await elApp({}, 1); const alt = elQ(b, 'mf'); b.setNow(at(2026, 11, 12, 0, 5)); alt.click(); eq(elKl(b), 'null', 'nach Mitternacht am Eventtag'); eq(elBox(b).querySelectorAll('.eg-ha').length, 0); a.noErrors(); b.noErrors();
});

test('Saison: C, kurzes B und fremde Eventtage zählen nicht; langes B zählt; Zeile auf Heute nennt das nächste Event', async () => {
  const a = await elSaison(); const offen = d => { a.setNow(at(2027, d[0], d[1])); return [elZeile(a), egJ(a, 'efList(S.p).filter(q => efStrat(q).load).flatMap(q => egKlTag(q.date).offen)')]; };
  for (const d of [[6, 8], [6, 9], [6, 12], [6, 13], [6, 16]]) eq(offen(d), ['', []], d.join('.')); const v = offen([6, 17]); ok(/Ladetag 1 von 2/.test(v[0])); eq(v[1], ['2027-06-17']);
  ok(offen([6, 18])[1].every(d => ['2027-06-17', '2027-06-18'].includes(d)), '18.06.'); eq(offen([6, 19])[0], '', 'Eventtag A eins: keine Zeile, obwohl Vortag von A zwei'); eq(offen([6, 19])[1].includes('2027-06-19'), false); eq(offen([6, 20]), ['', []]); ok(/Ladetag 1 von 2/.test(offen([7, 2])[0]), 'langes B');
  a.setNow(at(2027, 6, 18)); a.$("efSel = S.p.subs.find(s => s.name === 'A zwei').id; evFT = 0"); a.page('ev-fuel'); ok(/Eventtag, hier zählt die App nicht/.test(elBox(a).innerText)); a.$("efSel = S.p.subs.find(s => s.name === 'C lang').id; evFT = 0; render()"); ok(!elBox(a), 'C-Event ohne Lade-Karte');
  a.setNow(at(2027, 6, 17)); a.page(null); a.w.document.getElementById('eg-lh').click(); await a.tick(120); eq([a.$('pg'), a.$('evFT'), a.$("S.p.subs.find(s => s.id === efSel).name")], ['ev-fuel', 0, 'A eins'], 'führt zur richtigen Karte'); ok(elBox(a)); a.noErrors();
});

test('Event verschoben, gelöscht, Höhepunkt getauscht, Planwechsel: Stände bleiben am Datum und wandern nicht', async () => {
  const a = await elSaison(); a.setNow(at(2027, 6, 17)); a.page(null); a.$("egKlTog('2027-06-17', 'f')"); const st = elKl(a), id = a.$("S.p.subs.find(s => s.name === 'A eins').id");
  a.$(`S.p.subs.find(s => s.id === '${id}').date = '2027-06-21'; S.p.subs = S.p.subs.filter(s => s.name !== 'A zwei')`); eq(elZeile(a), '', 'verschoben: heute kein Ladetag'); a.setNow(at(2027, 6, 19)); ok(/Ladetag 1 von 2/.test(elZeile(a)) && !/gezählt/.test(elZeile(a)), 'neue Ladetage leer'); eq(elKl(a), st);
  a.$(`S.p.subs = S.p.subs.filter(s => s.id !== '${id}')`); eq(elZeile(a), '', 'gelöscht'); eq(elKl(a), st, 'Stand bleibt');
  eq(a.$("PLAN_KEYS.includes('kl') || PLAN_KEYS.includes('klAus')"), false, 'gehört nicht zum Plan'); a.noErrors();
  /* Höhepunkt tauschen (vergibt neue Kennungen) und Rückgängig */
  const c = await elSaison(); c.setNow(at(2027, 6, 17)); c.page(null); c.$("egKlTog('2027-06-17', 'f')"); const sc = elKl(c), neu = c.$("S.p.subs.find(s => s.name === 'B lang').id"); c.w.evOpen('main'); c.$(`evF.prio = 'B'; evF.newMain = '${neu}'`); c.w.evSave(); c.w.evAccept(); eq(c.$('S.p.eventName'), 'B lang', 'getauscht'); eq(elKl(c), sc, 'nach dem Tausch'); ok(/130 g gezählt/.test(elZeile(c)), 'Ladetag von A eins gilt weiter'); c.w.evUndoGo(); eq(elKl(c), sc, 'nach Rückgängig'); c.noErrors();
  /* Zweiter Plan und zurück */
  const e = await elApp(); elTipp(e, 'mf'); const se = elKl(e), p1 = e.$('S.pid || readLib().active || Object.keys(readLib().plans)[0]'); e.$('save()'); e.w.dupPlan(p1); const p2 = e.$(`Object.keys(readLib().plans).find(k => k !== '${p1}')`); ok(p2, 'zweiter Plan'); e.w.switchTo(p2); eq(elKl(e), se, 'anderer Plan'); e.w.switchTo(p1); eq(elKl(e), se, 'zurück'); e.noErrors();
  const b = await elApp(); elTipp(b, 'mf'); const kl = elKl(b); b.w.finish(); eq(elKl(b), kl, 'Plan neu erstellt'); b.noErrors();
});

test('Kaputte, fehlende und alte S.kl: nichts gezählt, keine Fehler, gültige Teile bleiben', async () => {
  const a = await elApp(); for (const k of ['undefined', 'null', '7', '"x"', '[1]', '{}', '{"2027-13-40":{m:{f:1}}}', '{[iso(0)]:null}', '{[iso(0)]:{}}', '{[iso(0)]:"x"}', '{[iso(0)]:{m:{f:2, zz:1, constructor:1}, x:{fl:99, gel:-1, ba:1.5, toString:3}, g:"9"}}', '{[iso(0)]:{m:null, x:null, g:NaN}}', '{[iso(0)]:{m:[1], x:"fl", g:1501}}', '{[iso(0)]:{g:-20}}']) { a.$(`S.kl = ${k}`); elTag(a, 2); eq(elSum(a), 0, k); ok(!/(^|\s)0 g|NaN|undefined/.test(elBox(a).innerText), k); ok(/Ladetag 1 von 2/.test(elZeile(a)), k); }
  a.$("S.kl = {[iso(0)]:{m:{f:1, v:'1'}, x:{gel:2, fl:'3'}, g:43}, quatsch:{m:{f:1}}}"); elTag(a, 2); eq(elSum(a), 130 + 50 + 45, 'Gültiges zählt, eigene Zahl auf 5 g'); elTipp(a, 'ms'); eq(egJ(a, 'Object.keys(S.kl)'), [a.$('iso(0)')], 'beim Schreiben bereinigt'); a.noErrors(); eq(a.$('elogRead().length'), 0);
});

test('Aufräumen: Einträge älter als 30 Tage fallen beim nächsten Schreiben weg, 30 Tage alte bleiben', async () => {
  const a = await elApp(); a.$("S.kl = {[iso(-31)]:{m:{f:1}, x:{}, g:0}, [iso(-30)]:{m:{f:1}, x:{}, g:0}}"); eq([elSum(a, -31), elSum(a, -30)], [0, 130]); elTag(a, 2); elTipp(a, 'mf'); eq(egJ(a, 'Object.keys(S.kl).sort()'), [a.$('iso(-30)'), a.$('iso(0)')]);
  /* ohne weiteres Zählen: „Heute“ öffnen und irgendetwas speichern genügt */
  a.$("S.p.eventDate = iso(60); S.kl = {[iso(-40)]:{m:{f:1}, x:{}, g:0}}"); a.page(null); a.$('save()'); ok(!Object.values(a.store()).some(v => /"kl":/.test(v)), 'aus dem Speicher'); a.noErrors();
});

test('Löschen mit Rückfrage entfernt alles: Zustand, Speicher, Schnappschüsse und Spiegel (auch mit Garmin-Zustimmung)', async () => {
  for (const hg of [false, true]) { const a = await elApp(); await elWarte(a, () => a.$('bkReady'), 'Sicherung bereit'); if (hg) a.$('S.hgOk = {at:1, v:1}'); elTipp(a, 'mf'); await a.$('bkMirror()'); await a.$('bkPut')('snap:test', {state:a.$('JSON.stringify(S)'), lib:'', at:Date.now(), kind:'pre'});
    const drin = async () => (await a.$('bkAll()')).filter(([, v]) => /"kl":/.test(String(v.state))).map(([k]) => k); ok((await drin()).length >= 2, 'vorher drin'); ok(Object.values(a.store()).some(v => /"kl":/.test(v)));
    elTipp(a, 'weg'); ok(/Alle gezählten Tage löschen\?/.test(elBox(a).innerText)); elTipp(a, 'weg'); eq(elSum(a), 130, 'Abbrechen behält'); elTipp(a, 'weg'); elTipp(a, 'ja'); eq(a.$('S.kl === undefined'), true); ok(!elQ(a, 'weg'), 'nichts mehr zu löschen'); ok(!Object.values(a.store()).some(v => /"kl":/.test(v)), 'Speicher');
    await elWarte(a, async () => !(await drin()).length, 'Schnappschüsse und Spiegel bereinigt'); a.noErrors(); }
});

test('Schnappschuss wiederherstellen: Gelöschtes kommt nicht zurück, Gezähltes von jetzt bleibt; Zurücksetzen löscht', async () => {
  const a = await elApp(); elTipp(a, 'mf'); const alt = a.$('JSON.stringify(S)'), fuer = () => JSON.parse(a.$('hgSnapFuer')({state:alt})); elTipp(a, 'mmi'); eq(JSON.stringify(fuer().kl), elKl(a), 'Stand von jetzt'); a.$('egKlWeg(1); S.klAus = 1'); eq([fuer().kl === undefined, fuer().klAus], [true, 1]); a.$('delete S.klAus'); eq(fuer().klAus === undefined, true);
  elTag(a, 2); elTipp(a, 'mf'); a.$('doReset()'); eq(a.$('S.kl === undefined'), true); a.noErrors();
});

test('Sicherungsdatei: voller Durchlauf hin und zurück; alte Datei ohne S.kl lädt mit leerer Zählung', async () => {
  const a = await elApp({}, 1); elTipp(a, 'mf'); elTipp(a, 'pf1.5'); elQ(a, 'mehrs').click(); elTipp(a, 'hre'); a.$("egKlG(iso(0), '35')"); elTipp(a, 't' + a.$('iso(-1)')); elTipp(a, 'ma'); a.$('S.klAus = 1; save()'); const kl = elKl(a), sum = [elSum(a), elSum(a, -1)]; eq(sum, [195 + 60 + 35, 130]);
  await a.w.exportPlans(); await a.tick(20); const d = a.w.__downloads.find(x => /\.json$/.test(x.name)), txt = await d.blob.text(); eq(stable(JSON.parse(txt).state.kl), stable(JSON.parse(kl)), 'in der Datei');
  const laden = async t => { const b = await boot(); b.w.importPlans({files:[new b.w.File([t], d.name, {type:'application/json'})], value:''}); await elWarte(b, () => !!b.$('bkImp'), 'Datei gelesen'); b.$('(() => { const o = bkImp.o; bkWriteRaw({state:JSON.stringify(o.state), lib:JSON.stringify(o.lib), side:o.side || {}}); })()'); return boot({store:b.store()}); };
  const c = await laden(txt); eq(stable(JSON.parse(elKl(c))), stable(JSON.parse(kl))); eq([elSum(c), elSum(c, -1), c.$('S.klAus')], [...sum, 1]);
  const o = JSON.parse(txt); delete o.state.kl; delete o.state.klAus; const e = await laden(JSON.stringify(o)); eq(elKl(e), 'null'); elTag(e, 1); eq(elBox(e).querySelectorAll('.eg-ha').length, 6); elTipp(e, 'mf'); eq(elSum(e), 130); c.noErrors(); e.noErrors(); a.noErrors();
});

test('Unter 18: kein Mitzählen, keine Gramm, auch nicht mit vorhandener Zählung; 18. Geburtstag; Alter unbekannt mit Hinweis', async () => {
  const a = await elApp(); a.$("S.kl = {[iso(0)]:{m:{f:1}, x:{}, g:0}}; S.p.birthDate = '2011-01-01'; if (S.d) S.d.birthDate = '2011-01-01'"); for (const n of [5, 2, 1, 0]) { const t = elTag(a, n); ok(!/\d\s?g\b|Zielbereich|gezählt/.test(t), n + ': ' + t); eq(elBox(a).querySelectorAll('.eg-ha, #egKlGi, .eg-kb').length, 0); ok(/Iss an den zwei Tagen vorher öfter Nudeln, Reis, Brot und trink Saft dazu\./.test(t) && /Frühstück/.test(t)); ok(!elQ(a, 'aus')); ok(!/\d\s?g\b/.test(elZeile(a)), 'Zeile auf Heute'); }
  a.$("egKlTog(iso(0), 'v')"); eq(elSum(a), 130, 'Aufruf ohne Wirkung'); elTag(a, 2); ok(elQ(a, 'weg'), 'Löschen bleibt möglich');
  a.$("S.p.birthDate = '2008-11-12'"); ok(!/\d\s?g\b/.test(elTag(a, 2)), 'einen Tag vor dem 18. Geburtstag'); a.$("S.p.birthDate = '2008-11-11'"); elTag(a, 2); eq(elBox(a).querySelectorAll('.eg-ha').length, 6, 'am 18. Geburtstag'); ok(!/Für Erwachsene gedacht/.test(elBox(a).innerText));
  a.$("delete S.p.birthDate; delete S.p.birthYear; if (S.d) { delete S.d.birthDate; delete S.d.birthYear; }"); ok(/Für Erwachsene gedacht\./.test(elTag(a, 2))); eq(elBox(a).querySelectorAll('.eg-ha').length, 6, 'Alter unbekannt'); a.noErrors();
});

test('Gewicht geschätzt: zählen ja, ohne Einstufung und ohne „noch“', async () => {
  const a = await elApp({}, 2, "S.p.kgHk = 'geschaetzt'"); for (const g of [130, 600, 750, 1000]) { a.$(`S.kl = {[iso(0)]:{m:{}, x:{}, g:${g}}}; egKlNeu()`); const t = elBox(a).innerText; ok(!/noch etwa|Gut versorgt|Im Zielbereich|Das reicht/.test(t), g + ' g'); ok(/Trag dein Gewicht ein, dann stimmt dein Ziel\./.test(t) && /vorläufig/.test(t)); } a.noErrors();
});

test('Ausblenden: Karte wie im Standbild, Zeile auf Heute ohne Zählstand, Zählung bleibt; Einblenden bringt sie zurück', async () => {
  const a = await elApp(); elTipp(a, 'mf'); ok(/130 g gezählt/.test(elZeile(a))); elTag(a, 2); elTipp(a, 'aus'); let t = elBox(a).innerText; eq(elBox(a).querySelectorAll('.eg-ha').length, 0); ok(/Beispiel für einen Ladetag/i.test(t) && !/gezählt/.test(t), t); ok(!/gezählt/.test(elZeile(a)) && /Ziel heute 750 bis 900 g/.test(elZeile(a)));
  a.$("egKlTog(iso(0), 'v')"); eq(elSum(a), 130); const st = a.store(); elTag(a, 2); elTipp(a, 'aus'); eq([a.$('S.klAus === undefined'), elSum(a), elBox(a).querySelectorAll('.eg-ha').length], [true, 130, 6]); a.noErrors(); const b = await boot({store:st}); eq(b.$('S.klAus'), 1, 'nach Neustart'); b.noErrors();
});

test('Zeile auf Heute: neutral, ohne „noch“ und ohne Einstufung bei jeder Menge', async () => {
  const a = await elApp(); for (const g of [0, 130, 600, 800, 1200]) { a.$(`S.kl = {[iso(0)]:{m:{}, x:{}, g:${g}}}; S.p.eventDate = iso(2)`); const z = elZeile(a); ok(/750 bis 900 g/.test(z) && !/noch|Gut versorgt|reicht|Im Zielbereich/.test(z), z); eq(/gezählt/.test(z), g > 0); } a.noErrors();
});

test('Kein Einfluss: Plan, Prognose, Plan-Check, Form, Hinweise und Startseite mit und ohne Zählung Zeichen für Zeichen gleich', async () => {
  const lauf = async kl => { const a = await elApp(); a.$(kl ? "S.kl = {[iso(0)]:{m:{f:1.5, mi:.5}, x:{ri:17}, g:1235}, [iso(-1)]:{m:{v:1}, x:{}, g:985}}; save()" : 'save()'); const o = {}; for (const c of ['S.plan', 'S.p', 'genWeek(S.p, S.wk + 1)', 'planCheck(S.p, true)', 'evProfile(S.p)', 'seasonForecast(S.p)', 'planStats(S.p)']) o[c] = a.$(`JSON.stringify(${c})`);
    a.page(null); a.w.document.getElementById('eg-lh').remove(); o.heute = a.voll(); for (const k of ['week', 'state', 'check', 'event', 'ev-goal', 'ev-pace', 'ev-prof', 'ev-saison', 'overview', 'logbook', 'more']) { a.page(k); o[k] = a.voll(); } a.$('evFT = 1'); a.page('ev-fuel'); a.$('evFT = 1; render()'); o.renntag = a.voll(); a.noErrors(); return o; };
  const x = await lauf(true), y = await lauf(false); Object.keys(y).forEach(k => { if (x[k] !== y[k]) throw new Fail(`${k} ${firstDiff(x[k], y[k])}`); });
});

test('Coach: Markierungswerte aus S.kl in keinem Paket (Tagesspruch, Fragen w4 und w5, Steckbrief, „Deine Fahrt“, Push), Anfragen gleich wie ohne Zählung', async () => {
  const M = "S.kl = {[iso(0)]:{m:{f:1.5, mi:1.5}, x:{ri:17}, g:1235}, [iso(-1)]:{m:{v:.5}, x:{}, g:985}}", LECK = /1235|2250|1045|\b985\b|"kl"|klAus|gezählt|Riegel.{0,5}17/; /* 2250 und 1045: Tagessummen */
  for (const w5 of [false, true]) { const R = []; for (const kl of [true, false]) { const a = await cisApp('normal', {w5}), log = cigNetz(a); a.$(`S.p.eventDate = iso(2); ${kl ? M : ''}; coMemo = null; save()`); a.page(null); if (kl) { ok(/2\.250 g gezählt/.test(elZeile(a)), 'Ladetag mit Zählung'); eq(a.$('egKlSum(iso(-1))'), 1045); }
      await elWarte(a, () => log.some(x => x.u === '/api/coach'), 'Tagesspruch angefragt'); for (const f of ['Was esse ich vor dem Rennen?', 'Wie viele Kohlenhydrate brauche ich heute?', 'Wie fit bin ich?']) await cisFrag(a, f);
      R.push({roh:log.map(x => x.u + x.roh), bericht:a.$('JSON.stringify([coPack(), coPackKI(), coFsPaket(coPack()), copuTeasers()])')}); a.noErrors(); }
    ok(R[0].roh.length >= 3, 'Anfragen: ' + R[0].roh.length); R[0].roh.concat(R[0].bericht).forEach(t => ok(!LECK.test(t), 'Leck: ' + t.slice(0, 400))); eq(R[0].roh, R[1].roh, 'Anfragen'); eq(R[0].bericht, R[1].bericht, 'Pakete'); }
  const F = []; for (const kl of [true, false]) { const f = await dfApp(DF_PRO), log = cigNetz(f); f.$(`S.p.eventDate = iso(2); ${kl ? M : ''}; save()`); f.page(null); f.w.dfxRun(); await elWarte(f, () => log.some(x => x.b.v === 'f1'), 'f1 gesendet'); F.push(log.filter(x => x.b.v === 'f1').map(x => x.roh)); f.noErrors(); } ok(!LECK.test(F[0].join()), F[0].join()); eq(F[0], F[1], 'Fahrt gleich');
});

test('Keine Statistik, kein Netz und keine Mitteilung beim Zählen', async () => {
  const a = await elApp(); a.$('window.__tr = []; track = (...x) => { window.__tr.push(x); }'); const netz = []; a.w.fetch = async u => { netz.push(String(u)); return new Response('{}', {status:200}); };
  elTipp(a, 'mf'); elTipp(a, 'pf0.5'); elQ(a, 'mehrs').click(); elTipp(a, 'hfl'); elTipp(a, 'wfl'); a.$("egKlG(iso(0), '40'); egKlG(iso(0), 'x')"); elTipp(a, 'aus'); elTipp(a, 'aus'); elTipp(a, 'weg'); elTipp(a, 'ja'); await a.tick(60); eq(egJ(a, 'window.__tr'), []); eq(netz, []); eq(a.$('elogRead().length'), 0, 'nichts im Fehlerprotokoll'); a.noErrors();
});

test('Verbotene Wörter nirgends (DE und EN), Pflichthinweise sichtbar, Datenschutztext ergänzt', async () => {
  const DE = /unter Ziel|zu wenig|dir fehlen|verfehlt|erreicht|geschafft|\d\s?%|Prozent|in Folge|Serie|Kalorien|kcal|Bravo|Super|Lücke/i, EN = /below target|too little|too few|you lack|you are missing|missed|reached|achieved|well done|great job|\d\s?%|percent|streak|calorie|kcal|\bgap\b/i;
  for (const en of [false, true]) { const a = await elApp(); if (en) { await a.en(); a.w.__iMiss = new Map(); } const x = en ? EN : DE; let n = 0;
    for (const kg of [50, 75, 95]) for (const t of [5, 2, 1, 0, -1]) for (const h of [9, 21]) for (const g of [0, 130, kg * 8, kg * 10, kg * 12 + 5]) { a.setNow(at(2026, 11, 11, h)); a.$(`S.p.weight = ${kg}; S.kl = {[iso(0)]:{m:{}, x:{}, g:${g}}, [iso(-1)]:{m:{}, x:{}, g:${g}}, [iso(-2)]:{m:{}, x:{}, g:${g}}}`); elTag(a, t); const v = elBox(a).textContent; n++; ok(!x.test(v), `${en ? 'EN' : 'DE'} ${kg} kg, ${t} Tage: ${(v.match(x) || [])[0]}`); ok(!x.test(elZeile(a)));
      ok((en ? /not suitable for diabetes/ : /nicht für Diabetes-Berechnungen geeignet/).test(v)); ok((en ? /1 to 2 kg/ : /1 bis 2 kg mehr auf der Waage sind normal/).test(v), v); if (t === 1 || t === 2) ok((en ? /stays on your device/ : /Gezählt wird nur, was du antippst\. Es bleibt auf deinem Gerät\./).test(v)); }
    ok(n === 150); ok((en ? /doctor/ : /Wenn Essen und Gewicht dich belasten/).test((elTag(a, 2), elBox(a).textContent))); if (en) eq([...a.w.__iMiss.keys()].filter(k => /Lade|gezählt|Ziel|Kohlenhydrat|Eventtag|Beispiel|Gewicht/.test(k) && !/Ziel erreichbar|geplante Dauer|aktuell/.test(k)), [], 'Übersetzungen'); a.noErrors(); }
  const src = await appSource(); ok(/Zählst du beim Kohlenhydrat-Laden vor einem Event mit, speichert die App die angetippten Mengen nur in diesem Gerät und löscht sie nach 30 Tagen/.test(src), 'Datenschutztext');
});

test('Englisch: Zählen, Kopf, Fehlertext und Zeile auf Heute übersetzt', async () => {
  const a = await elApp(); await a.en(); elTag(a, 2); ok(/Tap what you have eaten/.test(elKopf(a))); elTipp(a, 'mf'); ok(/of 750 to 900 g today/.test(elKopf(a)) && /about 620 g more to the target range/.test(elKopf(a)), elKopf(a)); elQ(a, 'mehrs').click(); a.$("egKlG(iso(0), 'x')"); ok(/Please enter a number from 1 to 300/.test(elBox(a).innerText)); eq(elQ(a, 'hfl').getAttribute('aria-label'), 'Juice or sports drink: one more'); ok(/130 g counted, Target 750 to 900 g/.test(elZeile(a)), elZeile(a)); a.noErrors();
});

test('Antippen ohne Sprung: Fokus, Scrollstand und offene Abschnitte bleiben, kein render(), keine laufende Animation, Ansage für Vorleseprogramme', async () => {
  const a = await elApp(), D = a.w.document; a.f.style.width = '375px'; a.f.style.height = '667px'; elTipp(a, 'ms'); await a.tick(1200); elQ(a, 'mehr').open = true; elQ(a, 'info').open = true; D.documentElement.style.scrollBehavior = 'auto'; a.$('window.__rn = 0; (() => { const r = render; render = (...x) => { window.__rn++; return r(...x); }; })()');
  for (const f of ['hgel', 'wgel', 'mf', 'pf0.5', 'hre']) { const b = elQ(a, f); b.scrollIntoView({block:'center'}); await a.tick(10); b.focus({preventScroll:true}); const y = D.documentElement.scrollTop, top = b.getBoundingClientRect().top; b.click(); ok(y > 0, 'gescrollt'); eq(D.documentElement.scrollTop, y, f + ': Scrollstand'); eq(D.activeElement.getAttribute('data-f'), f, 'Fokus'); if (!/^m|^p/.test(f)) near(D.activeElement.getBoundingClientRect().top, top, 1, f + ': Knopf bleibt an seiner Stelle'); eq([elQ(a, 'mehr').open, elQ(a, 'info').open], [true, true], f + ': offen'); eq(a.$("gaR.filter(r => document.getElementById('eg-lade').contains(r.el)).length"), 0, 'keine Animation'); }
  eq(a.$('window.__rn'), 0, 'kein render()'); ok(/^\d+ g gezählt$/.test(D.getElementById('eg-kls').textContent)); eq(D.getElementById('eg-kls').getAttribute('role'), 'status'); a.noErrors();
});

test('375 pt und Tippflächen 44 pt in allen Lagen, hell und dunkel, DE und EN', async () => {
  const a = await elApp(), klein = new Set(); egSchmal(a); for (const en of [false, true]) { if (en) await a.en(); a.$(`S.theme = '${en ? 'dark' : 'light'}'`);
    for (const [n, js] of [[5, 'delete S.kl'], [2, 'delete S.kl'], [2, 'S.kl = {[iso(0)]:{m:{f:1.5, v:.5, mi:1.5, n:1, a:1, s:1}, x:{fl:3, re:2, br:1}, g:1235}}'], [1, 'S.kl = {[iso(0)]:{m:{f:1}, x:{}, g:0}, [iso(-1)]:{m:{a:1}, x:{}, g:900}}'], [0, ''], [-1, ''], [2, 'S.p.weight = 118'], [2, "S.p.kgHk = 'geschaetzt'; S.p.weight = 75"], [2, "S.p.kgHk = 'eingegeben'; S.klAus = 1"], [2, "delete S.klAus; S.p.birthDate = '2011-01-01'"], [2, "S.p.birthDate = '1985-01-01'; egKlFrag = true"]]) { elTag(a, n, js); elBox(a).querySelectorAll('details').forEach(d => { d.open = true; }); if (/egKlFrag/.test(js)) a.$('egKlFrag = true; egKlNeu()'); else if (elQ(a, 'gp')) { a.w.document.getElementById('egKlGi').value = 'x'; elTipp(a, 'gp'); }
      await a.tick(5); const w = `${en ? 'EN' : 'DE'}, ${n} Tage, ${js}`; eq(egLayout(a), [], w); egTipp(a, '#eg-lade button, #eg-lade summary, #eg-lade input').forEach(x => klein.add((en ? 'EN ' : 'DE ') + x)); elZeile(a); eq(egLayout(a).filter(x => /ragt/.test(x)), [], 'Heute: ' + w); eq(egTipp(a, '#eg-lh'), []); }
    } a.noErrors(); eq([...klein], [], 'Tippflächen unter 44 pt (Breite oder Höhe)');
});

test('Angefangene Eingabe im Gramm-Feld bleibt, wenn man daneben etwas antippt', async () => {
  const a = await elApp(); elQ(a, 'mehrs').click(); for (const f of ['hgel', 'mf']) { a.w.document.getElementById('egKlGi').value = '35'; elTipp(a, f); eq(a.w.document.getElementById('egKlGi').value, '35', 'nach ' + f); } a.noErrors();
});

test('Hinweis „Wusstest du schon?“: nur mit Ladetagen, nicht unter 18 und nicht ausgeblendet; Knopf führt zur Karte', async () => {
  const a = await elApp({}, 30), da = () => a.$("!!DYK.find(x => x[0] === 'kl')[4]()"); eq(da(), true); a.$('DYK_FN.egDyk()'); await a.tick(120); eq([a.$('pg'), a.$('evFT')], ['ev-fuel', 0]); ok(elBox(a)); a.$('S.klAus = 1'); eq(da(), false); a.$("delete S.klAus; S.p.birthDate = '2011-01-01'"); eq(da(), false); a.$("S.p.birthDate = '1985-01-01'; S.p.eventDate = iso(-1)"); eq(da(), false); a.noErrors();
});

test('Nichts springt: erstes Antippen, Portionen klappen zu, Leiste blendet ein und aus', async () => {
  const a = await elApp(), D = a.w.document; egSchmal(a); a.f.style.height = '667px'; D.documentElement.style.scrollBehavior = 'auto'; const oben = f => elQ(a, f).getBoundingClientRect().top;
  for (const f of ['mf', 'ma', 'mv', 'ms', 'mf', 'ma', 'ov', 'pv0.5', 'mv']) { elQ(a, f).scrollIntoView({block:'center'}); await a.tick(10); const y = oben(f); elTipp(a, f); const n = elQ(a, f) ? f : 'm' + f[1]; near(oben(n), y, 1, f + ' bleibt stehen'); await a.tick(30); near(oben(n), y, 1, f + ' bleibt stehen, auch später'); }
  /* Summenleiste: nur wenn die große Zahl oben aus dem Bild ist */
  const an = () => D.querySelector('.eg-lei').classList.contains('on'), h = D.documentElement.scrollHeight; D.documentElement.scrollTop = 0; await a.tick(120); eq(an(), false, 'Kopf im Bild'); elQ(a, 'ma').scrollIntoView({block:'center'}); await a.tick(120); eq(an(), true, 'Kopf aus dem Bild'); eq(D.documentElement.scrollHeight, h, 'Seite gleich hoch');
  const l = D.querySelector('.eg-lei > div').getBoundingClientRect(); near(l.top, D.querySelector('.nv-kopf').getBoundingClientRect().bottom, 1); near(D.querySelector('.nv-kopf').getBoundingClientRect().top, 0, 1); eq(l.height, 44); ok(l.left >= -.5 && l.right <= 375.5); eq(D.querySelector('.eg-lei').getAttribute('aria-hidden'), 'true'); ok(D.querySelector('.eg-lei').textContent.includes(elSum(a) + ' g')); elTipp(a, 'mmi'); eq(an(), true, 'bleibt beim Antippen'); ok(D.querySelector('.eg-lei').textContent.includes(elSum(a) + ' g'), 'neue Summe');
  elQ(a, 'mv').scrollIntoView({block:'start'}); ok(oben('mv') >= l.bottom && oben('mv') < l.bottom + 40, 'Sprungziel frei, Abstand nicht doppelt: ' + oben('mv')); { /* Größenänderung: der Titel braucht mehr oder weniger Zeilen, Leiste und Beobachter ziehen nach (F83) */
    const K = D.querySelector('.nv-kopf'), h0 = K.offsetHeight, W = a.f.style.width; for (const w of ['700px', '375px']) { a.f.style.width = w; await a.tick(250); D.documentElement.scrollTop = 0; await a.tick(150); eq(an(), false, w + ': Kopf im Bild'); const g = D.querySelector('#eg-lade .eg-kf .eg-gr'), y = g.getBoundingClientRect().bottom; D.documentElement.scrollTop = Math.ceil(y - K.offsetHeight + 4); await a.tick(150); eq(an(), true, w + ': Kopf hinter der Zeile'); near(D.querySelector('.eg-lei > div').getBoundingClientRect().top, K.getBoundingClientRect().bottom, 1, w); if (w === '700px') ok(K.offsetHeight < h0, 'Zeile ist niedriger'); } a.f.style.width = W; await a.tick(100); }
  D.documentElement.scrollTop = 0; await a.tick(120); eq(an(), false); elTag(a, 1); a.noErrors(); elTag(a, 0); ok(!D.querySelector('.eg-lei'), 'nur an Ladetagen');
});

test('An den Ladetagen steht das Laden oben, dann Vorabend, „Verpflegung trainieren“ eingeklappt am Ende', async () => {
  const a = await elApp(); for (const [n, js] of [[2, ''], [1, ''], [2, 'S.klAus = 1'], [2, "delete S.klAus; S.p.birthDate = '2011-01-01'"]]) { elTag(a, n, js); const t = a.text(), i = ['Ladetag ' + (3 - n) + ' von 2', 'Kohlenhydrate laden', 'Deine Ladetage', 'Vorabend', 'Verpflegung trainieren'].filter(x => x !== 'Deine Ladetage' || (!js && n)).map(x => t.toLowerCase().indexOf(x.toLowerCase())); ok(i.every((x, k) => x >= 0 && (!k || x > i[k - 1])), n + js + ': ' + i); eq(a.w.document.querySelector('.eg-ue').open, false); ok(!a.w.document.querySelector('#fx-laden').closest('.evstep')); }
  a.$("S.p.birthDate = '1985-01-01'"); elTag(a, 5); ok(a.w.document.querySelector('.evstep #eg-lade')); ok(!a.w.document.querySelector('.eg-ue')); a.noErrors();
});

test('Eventtag eines anderen A-Events: kein Nachtragen, Gezähltes bleibt sichtbar', async () => {
  const a = await elSaison(); a.setNow(at(2027, 6, 18)); a.$("S.kl = {'2027-06-18':{m:{f:1}, x:{}, g:0}}"); a.setNow(at(2027, 6, 19)); a.$("efSel = S.p.subs.find(s => s.name === 'A zwei').id; evFT = 0"); a.page('ev-fuel'); eq(egJ(a, "egKlTag('2027-06-20').offen"), []); eq(elBox(a).querySelectorAll('.eg-ha').length, 0); ok(/130 g gezählt/.test(elBox(a).innerText)); const kl = elKl(a); a.$("egKlTog('2027-06-18', 'v')"); eq(elKl(a), kl, 'Aufruf ohne Wirkung'); a.noErrors();
});

test('Schnappschüsse ohne Zählung; Aufräumen speichert einmal; voller Speicher zeigt die Warnung', async () => {
  const a = await elApp(); await elWarte(a, () => a.$('bkReady'), 'Sicherung bereit'); elTipp(a, 'mf'); await a.$("bkPre('Test')"); const s = (await a.$('bkAll()')).filter(([k]) => /^snap:/.test(k)); ok(s.length, 'Schnappschuss da'); s.forEach(([k, v]) => ok(!/"kl":/.test(String(v.state)), k)); ok(s.some(([, v]) => /"p":/.test(String(v.state))), 'Plan ist drin');
  a.$("S.kl[iso(-31)] = {m:{f:1}, x:{}, g:0}; window.__sv = 0; (() => { const o = save; save = (...x) => { window.__sv++; return o(...x); }; })()"); a.page(null); const n = a.$('window.__sv'); ok(!JSON.stringify(a.store()).includes(a.$('iso(-31)')), 'aus dem Speicher'); a.$('render()'); a.$('render()'); eq(a.$('window.__sv'), n, 'danach kein weiteres Speichern'); eq(elSum(a), 130);
  elTag(a, 2); a.$('save = () => { storeErr = true; storeWhy = "quota"; }'); elTipp(a, 'mv'); ok(a.$('storeBanner()').length > 0 && a.w.document.getElementById('app').innerHTML.includes(a.$('storeBanner()').slice(0, 40)), 'Warnung sichtbar'); a.$('storeErr = false');
});
