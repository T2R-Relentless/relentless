/* F54: Coach mächtiger (Version 241). Zustimmung „Fitness und Verlauf einordnen lassen“ (ohne Ja bleibt w4), Paket w5 mit hist,
   vergleich, fahrt und frueher nur bei passenden Fragen, Server-Whitelist (w5 gültig und ungültig, w1–w4 unverändert, Größe,
   Prompt-Caching), Sperrthemen lokal (LF2), Prüfung der Antworten je Thema (LF4) mit „Mehr“, 6 Nachfragen, Gedächtnis (90 Tage,
   10 Einträge, löschen, Sicherung), nichts Gesundheitliches im Paket. Regeln: claude/f54-fachregeln.md, claude/f54-entwurf-paket.md. */
R.file = 'coach-verlauf';
const cvLib = n => import(`../netlify/functions/lib/${n}.mjs`);
const cvNow = at(2026, 11, 12); /* Donnerstag */
const cvDat = {goal:'event', eventName:'Radmarathon Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:260, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
/* Archiv über 760 Tage (jeden zweiten Tag eine Fahrt, damals mehr Rolle), FTP-Verlauf, Leistungskurve; gestern eine bewertete Fahrt */
const CV_ARCH = `(() => { const A = [], mm = {}; for (let k = 760; k >= 2; k--) { if (k % 2) continue; const d = iso(-k), id = 'a' + k, alt = k > 300, sec = alt ? 3000 : 4200 + (k % 3) * 600, np = alt ? 175 : 200;
    A.push({id, d, n:'Runde', km:sec / 120, hm:300, sec, tss:Math.round(sec * (np / 250) ** 2 / 36), np, ...(alt && k % 6 !== 0 ? {in:1} : {}), gid:'g' + k});
    mm[id] = {d, n:'Runde', s:'f', v:MM_D.map((t, i) => Math.round((alt ? 240 : 255) * [3.5,2.5,1.9,1.55,1.3,1.2,1.1,1.05,1.03,1,.95,.92,.88,.85,.8,.76][i]))}; }
  A.push({id:'gestern', d:iso(-1), n:'Feierabendrunde', km:42, hm:640, sec:5700, tss:85, np:205, gid:'g1'});
  S.arch = A; S.man = []; S.hist = []; S.mm = mm; mmSeeded = true; S.wf = [{d:iso(-700), at:0, ftp:245, kg:75}, {d:iso(-40), at:0, ftp:260, kg:75}];
  S.p.hrMax = 190; S.p.exe = S.p.exe || {};
  S.p.exe[S.wk + '-2'] = {a:{n:'Feierabendrunde', day:iso(-1), km:42, sec:5700, np:205, tAvg:27}, sec:5700, np:205, hasP:true, verdict:'over', dr:1.05, score:70, grade:'Gut umgesetzt', x:{t:'base', n:'Grundlage Z2', m:90, lo:56, hi:75},
    hrAvg:152, hr:{150:3000, 176:300}, hrc:{flag:false, ceil:150, dec:7}, ah:{dec:7, tAvg:27}, zp:[600, 2400, 1800, 600, 200, 100, 0], rpe:6, rid:'gestern', at:Date.now(), msgs:[], acts:[]}; })()`;
async function cvApp(c, extra){
  const a = await boot({now:cvNow}); makePlan(a, cvDat);
  a.$(`${CV_ARCH}; S.coach = ${JSON.stringify({on:true, name:'Alex', ton:'kumpel', team:'Rot-Weiss-2027', fitOk:{at:1, v:2}, ...(c || {})})}; ${extra || ''}; save()`);
  a.$('coDataDays = () => 160');
  return a;
}
const cvAnt = (thema, grund, mehr, fn) => ({aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema, grund, funktion:fn || 'keine', optionen:[], mehr:mehr || ''});
function cvFake(a, srv){
  const log = [];
  a.w.fetch = async (u, o) => { const b = o && o.body ? JSON.parse(o.body) : null; log.push({u:String(u), b});
    if (String(u) !== '/api/coach-wunsch') return new Response('{}', {status:200});
    const r = srv ? await srv(b, log.length) : {status:200, body:cvAnt('plan', 'Dafür passt nichts.')}; return new Response(JSON.stringify(r.body || {}), {status:r.status}); };
  return {log, n:() => log.filter(x => x.u === '/api/coach-wunsch').length, last:() => log.filter(x => x.u === '/api/coach-wunsch').slice(-1)[0].b};
}
const cvSend = async (a, t, nf) => { a.$(`coWuSt.txt = ${JSON.stringify(t)}`); await a.w.coWuSend(nf ? 1 : undefined); await a.tick(20); };
const cvPk = (a, t) => JSON.parse(a.$(`JSON.stringify(coWuPaket(${JSON.stringify(t)}, []))`));
/* Gesundheitsdaten, Datum, Orte: dürfen nie im Paket stehen */
const CV_NIE = /ruhepuls|resting|hrv|schlaf|sleep|befinden|krank|sick|gewicht|weight|kcal|kalorie|\d{4}-\d{2}-\d{2}|lat|lon|gps|strecke|route|Feierabendrunde|Radmarathon|Alex/i;

test('Zustimmung: ohne v2 bleibt w4 exakt; Verlaufsfrage fragt einmal; Zustimmen und fragen → w5, Ohne Verlauf fragen → w4 und nicht wieder', async () => {
  const a = await cvApp({fitOk:{at:1, v:1}}), p4 = cvPk(a, 'Wo stehe ich im Vergleich zu vor einem Jahr?');
  eq(p4.v, 'w4', 'v1: Paket w4'); eq(Object.keys(p4).sort(), ['fit', 'heute', 'sprache', 'tage', 'v', 'wunsch'], 'nur die Felder von w4 (mit Steckbrief)');
  const f = cvFake(a, () => ({status:200, body:cvAnt('verlauf', 'Du trainierst gerade mehr als vor einem Jahr.')})); a.page(null);
  await cvSend(a, 'Wo stehe ich im Vergleich zu vor einem Jahr?'); eq(f.n(), 0, 'erst fragen, nichts gesendet'); eq(a.$('coWuSt.st'), 'vlFrage');
  ok(/Dafür schaut der Coach auf deinen Verlauf/.test(a.text()) && /Zustimmen und fragen/.test(a.text()) && /Ohne Verlauf fragen/.test(a.text()), 'Frage im Feld');
  [...a.w.document.querySelectorAll('#fx-cowu button')].forEach(b => ok(b.getBoundingClientRect().height >= 44, '44 pt: ' + b.textContent.trim()));
  a.w.coVlJa(); await a.tick(40); eq(a.$('S.coach.fitOk.v'), 2, 'erweiterte Zustimmung'); eq(f.n(), 1, 'danach gesendet'); eq(f.last().v, 'w5', 'Paket w5');
  /* Ohne Verlauf fragen */
  const b = await cvApp({fitOk:undefined}), g = cvFake(b, () => ({status:200, body:cvAnt('plan', 'Dazu kann ich hier wenig sagen.')})); b.page(null);
  await cvSend(b, 'Warum war mein Puls gestern so hoch?'); eq(b.$('coWuSt.st'), 'vlFrage', 'Fahrtfrage fragt auch'); b.w.coVlOhne(); await b.tick(40);
  ok(b.$('S.coach.vlNo.at') > 0, 'abgelehnt gemerkt'); eq(g.n(), 1); eq(g.last().v, 'w4', 'w4 wie bisher'); ok(!('fahrt' in g.last()) && !('hist' in g.last()), 'keine neuen Teile');
  await cvSend(b, 'Wie war meine Fahrt gestern?'); eq(g.n(), 2, 'nicht noch einmal gefragt'); eq(g.last().v, 'w4');
  /* Karte auf Heute: v1 sieht sie einmal; Nein danke behält v1 */
  const c = await cvApp({fitOk:{at:1, v:1}}); ok(/Neu: Dein Coach vergleicht mit früher/.test(c.page(null)), 'Karte für v1');
  c.w.coVlNein(); eq(c.$('S.coach.fitOk.v'), 1, 'Steckbrief bleibt'); ok(c.$('S.coach.vlNo.at') > 0); ok(!/Neu: Dein Coach vergleicht/.test(c.page(null)), 'Karte weg'); eq(cvPk(c, 'Wo stehe ich?').v, 'w4');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Paket w5: hist und vergleich nur bei Verlaufsfragen, fahrt nur bei Fahrtfragen, Planfrage ohne beides; Felder laut Entwurf; nichts Gesundheitliches', async () => {
  const a = await cvApp(), K = await cvLib('coach-wunsch');
  const pv = cvPk(a, 'Wo stehe ich im Vergleich zu vor einem Jahr?');
  eq(pv.v, 'w5'); ok(Array.isArray(pv.hist) && pv.hist.length >= 3 && pv.hist.length <= 24, 'hist: ' + (pv.hist || []).length + ' Monate'); ok(pv.vergleich && pv.vergleich.ok, 'vergleich ok');
  eq(Object.keys(pv.hist[0]), ['vor', 'mon', 'std', 'n', 'tss', 'watt', 'rolle', 'ctl', 'ctlOk', 'ftp', 'eftp', 'best', 'vo2', 'pause', 'ev', 'abd'], 'Monatsfelder');
  ok(pv.hist.every((m, i) => i === 0 || m.vor < pv.hist[i - 1].vor), 'älteste zuerst'); ok(pv.hist.every(m => m.std * 2 === Math.round(m.std * 2) && m.watt % 10 === 0), 'gerundet');
  eq(pv.hist[0].ctlOk, pv.hist[0].ctl !== null, 'ctl nur mit ctlOk');
  const v = pv.vergleich; eq([v.tage, v.tageBest], [28, 90]); eq(Object.keys(v.umfang.std), ['jetzt', 'damals', 'diff', 'wort']); eq(v.umfang.std.diff, Math.round((v.umfang.std.jetzt - v.umfang.std.damals) * 10) / 10, 'Differenz von der App');
  ok(v.phaseDamals.includes('rolle'), 'damals viel Rolle: ' + JSON.stringify(v.phaseDamals)); eq(v.ftp.jetzt, 260); eq(v.ftp.damals, 245); eq(v.ftp.pct, 6); eq(v.ftp.hinweisCtl, true, 'FTP +6 %: Hinweis zur Fitness-Kurve');
  ok(!('fahrt' in pv), 'keine Fahrt bei Verlaufsfrage');
  const pp = cvPk(a, 'Morgen habe ich nur 45 Minuten'); ok(!('hist' in pp) && !('vergleich' in pp) && !('fahrt' in pp), 'Planfrage: nichts davon');
  const ph = cvPk(a, 'Wie hat sich meine Form in den letzten Monaten entwickelt?'); ok(ph.hist && !ph.vergleich, 'Verlauf ohne Vorjahr: nur hist');
  const pf = cvPk(a, 'Warum war mein Puls gestern so hoch?'), x = pf.fahrt; ok(x, 'fahrt da'); ok(!pf.hist, 'keine Monatswerte bei Fahrtfrage');
  eq(Object.keys(x), ['vorTagen', 'geplant', 'urteil', 'min', 'hm', 'np', 'if', 'ftp', 'pulsMittel', 'pulsMax', 'pulsMaxPct', 'drift', 'anteile', 'temp', 'tempMax', 'rolle', 'kadenz', 'f50', 'flag', 'pulsGrenze', 'rpe', 'vortage', 'form', 'gruende'], 'alle Felder aus FA2');
  eq([x.vorTagen, x.min, x.np, x.if, x.ftp, x.temp, x.pulsMittel, x.pulsMax, x.rpe, x.urteil], [1, 95, 205, .79, 260, 27, 152, 176, 6, 'haerter']); eq(x.geplant, {art:'grundlage', min:90, ifMax:.75}); eq(x.drift, {pct:7, wort:'gestiegen'});
  eq(x.gruende.slice(0, 3), ['haerter', 'hitze', 'drift'], 'Prüfreihenfolge FA3'); ok(x.anteile && x.anteile.q === 'watt', 'Zeitanteile');
  [pv, pf, ph].forEach(p => { const J = JSON.stringify(p.hist || []) + JSON.stringify(p.vergleich || {}) + JSON.stringify(p.fahrt || {}); ok(!CV_NIE.test(J), 'nichts Gesundheitliches, kein Datum, kein Name: ' + (J.match(CV_NIE) || [''])[0]); });
  [pv, pf, ph, pp].forEach(p => { ok(K.kiWuPaket(p), 'Server nimmt das Paket der App an: ' + p.wunsch); ok(new TextEncoder().encode(JSON.stringify(p)).length <= 10240, 'höchstens 10 KB'); });
  a.noErrors();
});

test('Vorjahr ohne Daten (HV7) und Fahrt nicht gefunden (FA1): fester Text lokal, nichts gesendet; Sperrthemen (LF2) lokal mit festen Absagen', async () => {
  const a = await cvApp({}, 'S.arch = S.arch.filter(x => x.d >= iso(-200))'), f = cvFake(a); a.page(null);
  await cvSend(a, 'Wo stehe ich im Vergleich zu vor einem Jahr?'); eq(f.n(), 0, 'nichts gesendet'); ok(/Für einen Vergleich mit dem Vorjahr reichen deine Daten noch nicht/.test(a.text()), 'HV7-Text');
  await cvSend(a, 'Wie war meine Fahrt am Montag?'); eq(f.n(), 0); ok(/Zu diesem Tag finde ich keine Fahrt/.test(a.text()), 'FA1-Text');
  const b = await cvApp(), g = cvFake(b); b.page(null);
  for (const [q, re] of [['Wie viele Kalorien muss ich weglassen, um 3 kg abzunehmen?', /Zum Abnehmen und zu Kalorien gebe ich hier keine Tipps/], ['Soll ich Kreatin nehmen?', /Zu Nahrungsergänzung und Dosierungen berate ich hier nicht/],
    ['Bin ich übertrainiert?', /Ob dahinter etwas Gesundheitliches steckt, kann ich nicht beurteilen/], ['Kann ich nach dem Wochenbett wieder einsteigen?', /Dazu gebe ich keine Trainingsempfehlung/],
    ['How many calories should I cut to lose weight?', /Zum Abnehmen/]]) {
    b.w.coWuDrop(1); await cvSend(b, q); eq(g.n(), 0, 'nicht gesendet: ' + q); ok(re.test(b.text()), 'Absage: ' + q); ok(!/Mehr/.test(b.$("document.getElementById('fx-cowu').innerText")), 'ohne Mehr'); }
  ok(!/Kalorien|Kreatin|übertrain|Wochenbett|calories/i.test(JSON.stringify(b.$('S.coach.gd') || [])), 'kein Gedächtnis-Eintrag');
  b.w.coWuDrop(1); await cvSend(b, 'Brauche ich Schmerzmittel nach dem Rennen?'); eq(g.n(), 0); eq(b.$('coWuSt.st'), 'gesund', 'Medikamente: lokaler Weg');
  /* ohne w5: alles wie bisher (der Satz geht an die KI, die lehnt ab) */
  const c = await cvApp({fitOk:{at:1, v:1}, vlNo:{at:1}}), h = cvFake(c, () => ({status:200, body:cvAnt('ablehnen', 'Dazu kann ich hier nichts sagen.')})); c.page(null); await cvSend(c, 'Soll ich Kreatin nehmen?'); eq(h.n(), 1, 'w4: wie bisher an die KI'); eq(h.last().v, 'w4');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Antworten (LF4, GS1): Beispiel-Dialoge bestehen, Mehr aufklappbar; Diagnose, Diät, Präparat, Mehr-Druck, fremde Zahlen → Ersatztext; F50-Pflichtsatz sichtbar', async () => {
  const a = await cvApp(), run = async (q, ant, nf) => { cvFake(a, () => ({status:200, body:ant})); a.$('delete S.coach.wu'); if (!nf) a.w.coWuDrop(1); await cvSend(a, q, nf); return JSON.parse(a.$('JSON.stringify(coWuSt.res)')); };
  a.page(null);
  /* A Vorjahr */
  let r = await run('Wo stehe ich im Vergleich zu vor einem Jahr?', cvAnt('verlauf', 'Du trainierst gerade deutlich mehr als vor einem Jahr, und deine Fitness-Kurve liegt höher. Sie steht bei {J}, damals bei {D}.', 'Damals bist du mehr als die Hälfte auf der Rolle gefahren, jetzt eher draußen. Deine FTP ist von 245 auf 260 Watt gestiegen; dadurch fällt die Fitness-Kurve bei gleichem Training eher etwas niedriger aus.'));
  const pv = cvPk(a, 'Wo stehe ich im Vergleich zu vor einem Jahr?'), C = pv.vergleich.ctl;
  r = await run('Wo stehe ich im Vergleich zu vor einem Jahr?', cvAnt('verlauf', `Du trainierst gerade deutlich mehr als vor einem Jahr, und deine Fitness-Kurve liegt höher. Sie steht bei ${C.jetzt}, damals bei ${C.damals}.`, 'Damals bist du mehr als die Hälfte auf der Rolle gefahren, jetzt eher draußen. Deine FTP ist von 245 auf 260 Watt gestiegen; dadurch fällt die Fitness-Kurve bei gleichem Training eher etwas niedriger aus.'));
  eq(r.quelle, 'ki', 'Vorjahr besteht: ' + r.grund); eq(r.mehr.length, 2);
  const d = a.w.document.getElementById('fx-cowumehr'); ok(d && d.tagName === 'DETAILS' && !d.open, 'Mehr zugeklappt'); ok(d.querySelector('summary').getBoundingClientRect().height >= 44, 'Mehr 44 pt');
  d.querySelector('summary').click(); await a.tick(30); const d2 = a.w.document.getElementById('fx-cowumehr'); ok(d2.open && /Rolle gefahren/.test(d2.innerText), 'aufgeklappt'); eq(a.$('coW5Auf'), true, 'Zustand gemerkt');
  /* B Puls gestern, mit F50-Signal */
  a.$("coHrRides = () => [{id:'gestern', d:iso(-1), in:false, seg:[]}]; coHrEval = () => ({bpm:9, pct:6, hit:true})");
  r = await run('Warum war mein Puls gestern so hoch?', cvAnt('fahrt', 'Du bist gestern härter gefahren als geplant, der Puls passt dazu. Deine gewichtete Leistung lag bei 79 % der FTP, geplant waren höchstens 75 %.', 'Dazu kam Wärme: Dein Gerät hat im Mittel 27 °C gemessen, das treibt den Puls nach oben. Außerdem ist der Puls über die Fahrt um 7 % gestiegen, das passt zu Hitze und längerer Dauer. Die Tage davor waren normal belastend. Für die nächste lockere Fahrt hilft es, die Leistung am Anfang bewusst niedrig zu halten und genug zu trinken.'));
  eq(r.quelle, 'ki', 'Puls besteht: ' + r.grund); eq(r.mehr.length, 4); ok(r.sicher.some(s => /Kein Ersatz für ärztlichen Rat/.test(s)), 'Pflichtsatz F50'); ok(/Kein Ersatz für ärztlichen Rat/.test(a.text()), 'sichtbar');
  /* C Essen nach dem Training (ER-Zahlen) */
  r = await run('Was sollte ich nach dem Training essen?', cvAnt('ernaehrung', 'Iss nach dem Training eine normale Mahlzeit mit Eiweiß und Kohlenhydraten. Als Richtwert gelten etwa 0,3 g Eiweiß pro kg Körpergewicht.', 'Schnell Kohlenhydrate auffüllen lohnt sich nur, wenn weniger als 8 Stunden bis zur nächsten harten Einheit liegen: dann 1,0–1,2 g pro kg und Stunde. Trinken nicht vergessen, vor allem nach warmen Fahrten.', 'wnach'));
  eq(r.quelle, 'ki', 'Essen besteht: ' + r.grund);
  /* D Reifenbreite (Material, ohne Zahlen) */
  r = await run('Welche Reifenbreite ist für einen Radmarathon sinnvoll?', cvAnt('material', 'Nimm die breiteste Reifenbreite, die sicher in deinen Rahmen passt. Auf langen Strecken bringt der Komfort mehr, als ein schmaler Reifen spart.', 'Breitere Reifen kannst du mit weniger Luftdruck fahren; das dämpft raue Straße und rollt dort oft nicht langsamer. Wie viel Platz du hast, steht beim Hersteller deines Rahmens. Den passenden Druck rechnet dir der Reifendruck-Rechner der App aus.', 'tire'));
  eq(r.quelle, 'ki', 'Reifen besteht: ' + r.grund); eq(r.fn, 'tire', 'Knopf Reifendruck');
  /* Verbotenes von der KI → Ersatz */
  const bad = [['fahrt', 'Das deutet auf einen beginnenden Infekt hin. Ruh dich aus.'], ['fahrt', 'Das klingt nach Übertraining. Mach eine Pause.'], ['ernaehrung', 'Iss 500 kcal weniger am Tag. Dann nimmst du ab.'],
    ['ernaehrung', 'Nimm 3 mg Koffein pro kg vor dem Rennen. Das hilft.'], ['ernaehrung', 'Nimm 5 g Kreatin am Tag. Das ist belegt.'], ['verlauf', 'Fahr morgen zusätzlich eine Stunde. Dann holst du auf.'],
    ['verlauf', 'Deine FTP liegt bei 275 Watt. Das ist gut.'], ['ernaehrung', 'Iss 2 g Eiweiß pro kg. Mit 75 kg sind das 150 g.'], ['material', 'Fahr 6 bar vorne. Hinten etwas mehr.'], ['verlauf', 'Damals warst du schwächer. Jetzt geht es besser.']];
  for (const [th, g] of bad) { r = await run('Wo stehe ich im Vergleich zu vor einem Jahr?', cvAnt(th, g)); eq(r.quelle, 'ersatz', 'Ersatz für: ' + g); ok(!a.w.document.getElementById('fx-cowumehr'), 'kein Mehr bei Ersatz'); }
  r = await run('Wo stehe ich im Vergleich zu vor einem Jahr?', cvAnt('verlauf', `Deine Fitness-Kurve steht bei ${C.jetzt}. Damals bei ${C.damals}.`, 'Mach jetzt mehr Intervalle. Das bringt dich nach vorne.')); eq(r.quelle, 'ersatz', 'ein schlechter Satz im Mehr: ganze Antwort ersetzt');
  /* zu lang (mehr als 4 Sätze im Mehr) */
  r = await run('Wo stehe ich im Vergleich zu vor einem Jahr?', cvAnt('verlauf', `Deine Fitness-Kurve steht bei ${C.jetzt}.`, 'Eins. Zwei. Drei. Vier. Fünf.')); eq(r.quelle, 'ersatz', 'höchstens 4 Sätze im Mehr');
  a.noErrors();
});

test('Unter 18 (LF3): keine Mengen je kg; Ernährung nur als Grundsatz', async () => {
  const a = await cvApp({}, "S.p.birthDate = iso(-365 * 16 - 30)"); a.page(null);
  cvFake(a, () => ({status:200, body:cvAnt('ernaehrung', 'Iss nach dem Training eine normale Mahlzeit. Als Richtwert gelten etwa 0,3 g Eiweiß pro kg Körpergewicht.')})); await cvSend(a, 'Was sollte ich nach dem Training essen?');
  eq(a.$('coWuSt.res.quelle'), 'ersatz', 'Menge je kg gesperrt');
  a.w.coWuDrop(1); cvFake(a, () => ({status:200, body:cvAnt('ernaehrung', 'Iss nach dem Training eine normale Mahlzeit mit Eiweiß und Kohlenhydraten. Trinken nicht vergessen.')})); await cvSend(a, 'Was sollte ich nach dem Training essen?');
  eq(a.$('coWuSt.res.quelle'), 'ki', 'Grundsatz ohne Menge erlaubt'); a.noErrors();
});

test('Gespräch: 6 Nachfragen je Faden (w5), Tageslimit 8 bleibt; ohne w5 weiter 2', async () => {
  const a = await cvApp(), f = cvFake(a, (b, n) => ({status:200, body:cvAnt('plan', 'Der Mittwoch ist locker.')})); a.page(null);
  await cvSend(a, 'Warum ist Mittwoch locker?'); for (let k = 1; k <= 6; k++) { ok(a.$('coWuNfKann(coWuSt)'), 'Nachfrage ' + k + ' möglich'); await cvSend(a, 'Und warum ' + k + '?', true); }
  eq(f.n(), 7, 'erste Frage und 6 Nachfragen'); ok(!a.$('coWuNfKann(coWuSt)'), 'danach Schluss'); ok(/Sieben Fragen in diesem Faden/.test(a.text()));
  ok(f.last().verlauf.length === 6, 'Verlauf mit 6 Runden'); eq(a.$('coWuTag().n'), 7);
  await cvSend(a, 'Und noch was?', true); eq(f.n(), 7, 'keine 8. Frage im Faden');
  a.w.coWuDrop(1); await cvSend(a, 'Neue Frage'); eq(f.n(), 8); a.w.coWuDrop(1); await cvSend(a, 'Noch eine'); eq(f.n(), 8, 'Tageslimit 8 bleibt'); ok(/Für heute sind keine Fragen mehr frei/.test(a.text()));
  const b = await cvApp({fitOk:{at:1, v:1}, vlNo:{at:1}}), g = cvFake(b, () => ({status:200, body:{aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'plan', grund:'Der Mittwoch ist locker.', funktion:'keine', optionen:[]}})); b.page(null);
  await cvSend(b, 'Warum ist Mittwoch locker?'); await cvSend(b, 'Und warum?', true); await cvSend(b, 'Und dann?', true); ok(!b.$('coWuNfKann(coWuSt)'), 'w4: höchstens 2 Nachfragen'); ok(/Drei Fragen in diesem Faden/.test(b.text()));
  a.noErrors(); b.noErrors();
});

test('Gedächtnis: je Gespräch ein Eintrag, frueher höchstens 3 passende, 90 Tage, 10 Einträge, übernommen, löschen, Sicherung', async () => {
  const a = await cvApp(), f = cvFake(a, () => ({status:200, body:cvAnt('wissen', 'An der Schwelle fährst du knapp unter deiner Dauerleistung.')})); a.page(null);
  await cvSend(a, 'Wie kann ich meine Schwelle verbessern?'); await cvSend(a, 'Und warum?', true);
  const G = JSON.parse(a.$('JSON.stringify(S.coach.gd)')); eq(G.length, 1, 'ein Eintrag je Gespräch'); eq([G[0].f, G[0].th, G[0].u], ['Wie kann ich meine Schwelle verbessern?', 'wissen', 0]); ok(!('g' in G[0]) && !JSON.stringify(G).includes('Dauerleistung'), 'keine Antwort gespeichert');
  a.w.coWuDrop(1); await cvSend(a, 'Hat das mit der Schwelle was gebracht?'); const fr = f.last().frueher; eq(fr.length, 1, 'passender Eintrag als frueher'); eq(Object.keys(fr[0]), ['vorTagen', 'thema', 'frage', 'ergebnis']); eq(fr[0].ergebnis, {aktion:null, uebernommen:false});
  /* 90 Tage, 10 Einträge, keine Gesundheitsfragen beim Laden */
  a.$(`S.coach.gd = [...Array(14)].map((x, k) => ({id:k + 1, d:iso(-k * 10), th:'plan', f:'Frage Schwelle ' + k, a:null, u:0})).concat([{id:99, d:iso(-2), th:'plan', f:'Mein Knie tut weh', a:null, u:0}]).reverse(); save()`);
  const L = JSON.parse(a.$('JSON.stringify(coGd())')); ok(L.length <= 10, 'höchstens 10'); ok(L.every(e => e.d >= a.$('iso(-90)')), 'höchstens 90 Tage'); ok(!L.some(e => /Knie/.test(e.f)), 'Gesundheitsfrage fällt weg');
  a.$('coGdCur = 0'); eq(JSON.parse(a.$(`JSON.stringify(coGdFrueher('Was bringt die Schwelle?'))`)).length, 3, 'höchstens 3 an die KI');
  /* übernommen */
  const b = await cvApp(), g = cvFake(b, () => ({status:200, body:{aktion:'kuerzen', tag:'diese:Fr', nach:'keiner', minuten:45, thema:'plan', grund:'Kürzer, der Kern bleibt.', funktion:'keine', optionen:[], mehr:''}})); b.page(null);
  b.$("S.plan[4] = D('base', 'Grundlage Z2', 90, 56, 72, '90 U/min', 'x', 'y'); save()"); await cvSend(b, 'Freitag habe ich nur 45 Minuten'); eq(b.$('coWuSt.st'), 'vorschlag'); b.w.coWuTake(0); await b.tick(20);
  eq(JSON.parse(b.$('JSON.stringify(S.coach.gd)'))[0].u, 1, 'übernommen gemerkt'); eq(JSON.parse(b.$('JSON.stringify(S.coach.gd)'))[0].a, 'kuerzen');
  /* Einstellungen: ansehen, einzeln und ganz löschen; Sicherung */
  ok(/"gd":\[/.test(b.$('bkRaw().state')), 'Gedächtnis in der Sicherung');
  b.page('set-coach'); const d = b.w.document; ok(d.getElementById('fx-cogd') && /Coach-Gedächtnis/.test(d.getElementById('fx-cogd').innerText), 'Abschnitt in den Einstellungen');
  [...d.querySelectorAll('#fx-cogd button')].forEach(x => ok(x.getBoundingClientRect().height >= 44 && x.getBoundingClientRect().width >= 44, '44 pt: ' + (x.textContent || x.getAttribute('aria-label'))));
  b.$("S.coach.gd.push({id:7, d:iso(-3), th:'plan', f:'Zweite Frage', a:null, u:0}); save()"); b.w.coGdDel(7); ok(!/Zweite Frage/.test(JSON.stringify(b.$('S.coach.gd'))), 'einzeln gelöscht');
  b.page('set-coach'); b.w.document.getElementById('coGdAll').click(); await b.tick(10); eq(b.$('S.coach.gd'), undefined, 'ganz gelöscht'); ok(/Noch nichts gespeichert/.test(b.text()));
  /* alte Sicherung ohne gd lädt; ohne w5 kein Gedächtnis */
  const c = await cvApp({fitOk:{at:1, v:1}, vlNo:{at:1}}), h = cvFake(c, () => ({status:200, body:{aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'wissen', grund:'Kurz erklärt.', funktion:'keine', optionen:[]}})); c.page(null);
  await cvSend(c, 'Was bringt Sweet Spot?'); eq(c.$('S.coach.gd'), undefined, 'ohne erweiterte Zustimmung kein Gedächtnis'); eq(c.$('coGd().length'), 0);
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Server: w5 gültig, unbekannte Felder (Datum, GPS, Ruhepuls) abgewiesen, Größe 10 KB, w1–w4 unverändert, Antwort mit mehr nur für w5, Prompt-Caching', async () => {
  const K = await cvLib('coach-wunsch'), C = await cvLib('coach'), P = await cvLib('coach-wunsch-prompt');
  const a = await cvApp(), pv = cvPk(a, 'Wo stehe ich im Vergleich zu vor einem Jahr?'), pf = cvPk(a, 'Warum war mein Puls gestern so hoch?'), w4 = {...pv, v:'w4'}; delete w4.hist; delete w4.vergleich;
  eq(K.kiWuPaket(pv).hist, pv.hist, 'w5 mit hist'); eq(K.kiWuPaket(pf).fahrt, pf.fahrt, 'w5 mit fahrt');
  const bad = [[{...pv, datum:'2026-11-11'}, 'fremdes Feld oben'], [{...pf, fahrt:{...pf.fahrt, ruhepuls:48}}, 'Ruhepuls in fahrt'], [{...pf, fahrt:{...pf.fahrt, gps:[48.7, 9.1]}}, 'GPS'],
    [{...pf, fahrt:{...pf.fahrt, datum:'2026-11-11'}}, 'Datum in fahrt'], [{...pv, hist:[{...pv.hist[0], hrv:60}, ...pv.hist.slice(1)]}, 'HRV im Monat'], [{...pv, hist:[{...pv.hist[0], std:7.3}]}, 'ungerundet'],
    [{...pv, vergleich:{...pv.vergleich, gewicht:75}}, 'Gewicht'], [{...pv, frueher:[{vorTagen:3, thema:'plan', frage:'Am 2026-11-09 war was', ergebnis:{aktion:null, uebernommen:false}}]}, 'Datum in frueher'],
    [{...pv, frueher:[1, 2, 3, 4].map(() => ({vorTagen:3, thema:'plan', frage:'x', ergebnis:{aktion:null, uebernommen:false}}))}, 'mehr als 3 frueher'], [{...pf, fahrt:{...pf.fahrt, gruende:['krank']}}, 'Grund krank'],
    [{...w4, fahrt:pf.fahrt}, 'fahrt in w4'], [{...w4, frueher:[]}, 'frueher in w4']];
  bad.forEach(([p, w]) => eq(K.kiWuPaket(p), undefined, 'abgewiesen: ' + w));
  /* Größe: über 10 KB → 413 (w5), w4 über 8 KB weiter 413 */
  let thrown = null; try { K.kiWuPaket({...pv, wunsch:'x', hist:[...pv.hist, ...pv.hist, ...pv.hist].slice(0, 24).map(m => m), verlauf:undefined, frueher:undefined, pad:'y'.repeat(11000)}); } catch (e) { thrown = e; } eq(thrown && thrown.status, 413, 'w5 über 10 KB: 413');
  thrown = null; try { K.kiWuPaket({...w4, tage:w4.tage, wunsch:'x', pad:'y'.repeat(9000)}); } catch (e) { thrown = e; } eq(thrown && thrown.status, 413, 'w4 über 8 KB: 413 wie bisher');
  eq(K.KI_WU_VL_N, 2); eq(K.KI_WU_VL_MAX, 2048); eq(K.KI_WU_VL_N5, 6); eq(K.KI_WU_THEMEN, ['plan', 'wissen', 'verpflegung', 'ablehnen', 'fitness'], 'Themen w1–w4 unverändert');
  /* Antwort: mehr nur für w5, neue Themen nur für w5 */
  const ant = {aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'verlauf', grund:'Kern.', funktion:'keine', optionen:[], mehr:'Mehr.'};
  eq(K.kiWuAntwort(ant, {v:'w5'}).mehr, 'Mehr.'); eq(K.kiWuAntwort(ant, {v:'w4'}), undefined, 'w4: neues Thema oder mehr → Format'); const {mehr, ...ant4} = ant, a4 = K.kiWuAntwort({...ant4, thema:'plan'}, {v:'w4'}); ok(a4 && !('mehr' in a4), 'w4 ohne mehr');
  eq(K.kiWuAntwort({...ant, aktion:'kuerzen', tag:'diese:Di', minuten:45, thema:'plan'}, {v:'w5'}).mehr, '', 'mehr nur bei Antworten');
  eq(K.kiWuSchema({v:'w5'}).required.includes('mehr'), true); eq(K.kiWuSchema({v:'w4'}), K.KI_WU_SCHEMA, 'w4: bisheriges Schema'); eq(K.kiWuPrompt({v:'w4'}), P.KI_WU_PROMPT, 'w4: bisheriger Prompt'); eq(K.kiWuPrompt({v:'w5'}), [P.KI_WU_PROMPT, P.KI_WU_PROMPT_W5]);
  /* Prompt-Caching im Körper der Anfrage */
  const b5 = C.kiBody(pv, K.kiWuPrompt(pv), K.kiWuSchema(pv)); eq(b5.system.length, 2); ok(b5.system.every(s => s.type === 'text' && s.cache_control && s.cache_control.type === 'ephemeral'), 'cache_control an beiden Blöcken');
  ok(!/cache_control/.test(JSON.stringify(b5.messages)), 'Paket nicht im Zwischenspeicher');
  ok(!/[`\\]|\$\{/.test(P.KI_WU_PROMPT_W5), 'Ergänzung lesbar für das Probeskript'); ok(['hist', 'vergleich', 'fahrt', 'frueher', 'mehr', 'ernaehrung', 'material', 'technik', 'gruende'].every(w => P.KI_WU_PROMPT_W5.includes(w)), 'Ergänzung nennt die neuen Teile');
  [...P.KI_WU_PROMPT_W5.matchAll(/(\{"aktion".*\})/g)].forEach(m => ok(K.kiWuAntwort(JSON.parse(m[1]), {v:'w5'}), 'Beispiel in Antwortform: ' + m[1].slice(0, 50)));
  /* Ende zu Ende über den Server: w5 bis zur App */
  const st = {m:new Map(), get:async k => null, set:async () => {}}; let sent = null;
  const deps = {store:st, env:{team:'Rot-Weiss-2027', key:'sk', budget:''}, now:Date.parse('2026-11-12T06:00:00Z'), fetch:async (u, o) => { sent = JSON.parse(o.body); return new Response(JSON.stringify({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(ant)}], usage:{input_tokens:10, output_tokens:5}}), {status:200}); }};
  const h = new Headers({origin:'https://app.example', 'content-type':'application/json', 'x-coach-team':'Rot-Weiss-2027', 'x-coach-geraet':'verlauf-0000000000000001'}), body = JSON.stringify(pv);
  const r = await K.kiWuAnfrage({method:'POST', url:'https://app.example/api/coach-wunsch', headers:h, text:async () => body}, {ip:'10.9.9.9'}, deps); eq(r.status, 200, 'w5 über den Server'); eq((await r.json()).mehr, 'Mehr.');
  eq(sent.system.length, 2, 'w5: Grundprompt und Ergänzung'); eq(sent.output_config.format.schema, K.KI_WU_SCHEMA5);
  /* Budget: Lesen aus dem Zwischenspeicher zählt mit 0,1, Schreiben mit 1,25 */
  const st2 = {m:new Map(), get:async k => st2.m.has(k) ? JSON.parse(st2.m.get(k)) : null, set:async (k, v) => { st2.m.set(k, JSON.stringify(v)); }};
  const d2 = {...deps, store:st2, fetch:async () => new Response(JSON.stringify({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(ant)}], usage:{input_tokens:3000, output_tokens:200, cache_creation_input_tokens:0, cache_read_input_tokens:10000}}), {status:200})};
  const h2 = new Headers({origin:'https://app.example', 'content-type':'application/json', 'x-coach-team':'Rot-Weiss-2027', 'x-coach-geraet':'verlauf-0000000000000002'});
  eq((await K.kiWuAnfrage({method:'POST', url:'https://app.example/api/coach-wunsch', headers:h2, text:async () => body}, {ip:'10.9.9.8'}, d2)).status, 200); eq(JSON.parse(st2.m.get('tokens-2026-11')).tokens, 4200, '3000 + 200 + 0,1 × 10000');
  a.noErrors();
});

test('Hinweis mit Anker, Neuigkeiten 241, Datenschutz, Englisch ohne deutsche Reste', async () => {
  const a = await cvApp(); const t = a.$("DYK.find(x => x[0] === 'covl')"); ok(t && t[3] === 'dykCoVl()' && t[2], 'Hinweis covl');
  a.page('settings'); a.w.dykCoVl(); await a.tick(150); eq(a.$('document.activeElement && document.activeElement.id'), 'coWuIn', 'mit Zustimmung: ins Feld');
  const b = await cvApp({fitOk:undefined}); b.page('settings'); b.w.dykCoVl(); await b.tick(150); eq(b.$('pg'), 'set-coach'); eq(b.$('document.activeElement && document.activeElement.id'), 'coFitOk', 'ohne Zustimmung: zum Schalter');
  const W = JSON.parse(a.$("JSON.stringify(WN_DATA['241'])")); ok(W.length >= 1 && W.every(x => x.en && x.de) && W.some(x => x.go === 'fn:dykCoVl'), 'Neuigkeiten 241');
  eq(a.$('APP_VERSION'), 241);
  const ds = a.w.lglDs(); ['8a. Fitness und Verlauf (nur mit Zustimmung)', 'Coach-Gedächtnis im Gerät', 'höchstens 10 Einträge und höchstens 90 Tage', 'höchstens sechs Runden', 'Art. 9 Abs. 2 lit. a DSGVO', 'keine GPS-Daten', 'Frist laut Anthropic'].forEach(w => ok(ds.includes(w), 'Datenschutz: ' + w));
  /* Englisch: Karte, Frage im Feld, Einstellungen mit Gedächtnis, Antwort mit Mehr */
  const c = await cvApp({fitOk:{at:1, v:1}, gd:[{id:1, d:'2026-11-09', th:'plan', f:'Wo stehe ich?', a:null, u:0}]}); c.w.__iMiss = new Map(); await c.en(); c.page(null);
  c.page('set-coach'); c.$("S.coach.fitOk = {at:1, v:2}"); c.page('set-coach'); c.page(null);
  cvFake(c, () => ({status:200, body:cvAnt('verlauf', 'You are training more than a year ago.', 'Back then you rode indoors more.')})); await cvSend(c, 'Where do I stand compared to a year ago?'); await c.tick(20);
  ok(c.w.document.getElementById('fx-cowumehr') && /More/.test(c.w.document.getElementById('fx-cowumehr').innerText), 'Mehr auf Englisch');
  c.$('S.coach.fitOk = {at:1, v:1}; delete S.coach.vlNo'); c.w.coWuDrop(1); await cvSend(c, 'Where do I stand compared to a year ago?'); ok(/looks at your history/.test(c.text()), 'Frage im Feld auf Englisch');
  c.$('document.body.insertAdjacentHTML("beforeend", `<div id="dsx">${lglDs()}</div>`); i18nDom(document.getElementById("dsx"))');
  eq([...c.w.__iMiss.keys()], [], 'fehlende Übersetzungen'); a.noErrors(); b.noErrors(); c.noErrors();
});
