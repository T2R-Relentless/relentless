/* F43: Fitness-Steckbrief für den KI-Coach (Fachregeln FS1–FS14). Steckbrief nur mit Pro-Code und Zustimmung, Inhalt ohne
   Gesundheitsdaten, Stufen nach Datentagen, Pause, ruhiger Modus, Zahlenprüfung der Antworten, feste Sätze, Zustimmung und
   Widerruf, Spruch mit Wörtern, Server (w1 und w2, strenge Prüfung des Steckbriefs), Englisch. */
R.file = 'fitness-steckbrief';
const fsLib = n => import(`../netlify/functions/lib/${n}.mjs`);
const FS_DAT = {goal:'event', eventName:'Radmarathon Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
/* 170 Tage mit Fahrten (Leistung, Puls) und Bestwerten; heute Do 12.11.2026 */
const FS_RIDES = `(() => { const R = [], mm = {}; for (let k = 170; k >= 1; k--) { if (k % 7 === 1 || k % 7 === 4) continue; const d = iso(-k), id = 'r' + k, sec = (k % 7 === 6 ? 10800 : 3600 + (k % 3) * 1200);
  R.push({id, day:d, ts:d + 'T08:00', sec, np:170 + (170 - k) * .3, hrA:135, n:'Runde', km:sec / 120});
  mm[id] = {d, n:'Runde', s:'f', v:MM_D.map((t, i) => Math.round(230 * [3.5,2.5,1.9,1.55,1.3,1.2,1.1,1.05,1.03,1,.95,.92,.88,.85,.8,.76][i] * (1 + (170 - k) / 1000)))}; }
  S.man = R; S.mm = mm; mmSeeded = true; })()`;
async function fsApp(c, extra){
  const a = await boot({now:at(2026, 11, 12)}); makePlan(a, FS_DAT);
  a.$(`${FS_RIDES}; S.coach = ${JSON.stringify({on:true, ton:'kumpel', team:'Rot-Weiss-2027', fitOk:{at:1, v:1}, ...(c || {})})}; ${extra || ''}; save()`);
  return a;
}
/* Steckbrief mit verändertem Paket (pk) */
const fsFit = (a, mod) => JSON.parse(a.$(`(() => { const pk = coPack(); ${mod || ''}; return JSON.stringify(coFsPaket(pk)); })()`));
const FS_FORM = (d, fr) => `pk.form = {fitness:57, fitnessVor28Tagen:${57 - d}, fitnessVor56Tagen:40, ermuedung:60, frische:${fr}, frischeMorgen:${fr}, formAmEvent:5};`;
const FS_F = {v:1, stufe:'voll', pause:false, trend:'steigt leicht', form:'ausgewogen', ftp:{watt:245, alterWochen:9, quelle:'check', alt:true}, umfang:{stdWoche:[6.5, 7, 6, 8], trend:'gleich', geschaetzt:false},
  erfuellung:{erledigt:10, geplant:12}, bestwerte:{m20:{watt:265, neu28:true}, s5:{watt:1050, neu28:false}}, plan:{phase:'Spitze', woche:18, wochenGesamt:24, eventInTagen:24, eventArt:'rennen', startForm:null}};
const fsTxt = (a, t, fit) => a.$(`coWuText(${JSON.stringify(t)}, ${JSON.stringify({fit:fit === undefined ? FS_F : fit})})`);

test('Bestwerte gegen die FTP geprüft (Fachabnahme): m20 über 1,15 × FTP → FTP alt, über 1,3 × FTP oder m5 über 1,6 × FTP → keine Bestwerte', async () => {
  const a = await fsApp(), f0 = fsFit(a); ok(f0.bestwerte && f0.bestwerte.m20, 'plausible Bestwerte gehen mit'); eq(f0.ftp.alt, false, 'FTP nicht alt');
  const pl = (ftp, b) => JSON.parse(a.$(`(() => { const f = {ftp:{watt:${ftp}, alt:false}, bestwerte:${JSON.stringify(b)}}; coFsPlausi(f); return JSON.stringify(f); })()`));
  eq(pl(230, {m20:{watt:240}, m5:{watt:280}}), {ftp:{watt:230, alt:false}, bestwerte:{m20:{watt:240}, m5:{watt:280}}}, 'plausibel: unverändert');
  eq(pl(230, {m20:{watt:270}}).ftp.alt, true, 'm20 270 > 264,5 → FTP alt'); ok(pl(230, {m20:{watt:270}}).bestwerte, 'Bestwerte bleiben');
  eq(pl(230, {m20:{watt:465}}).bestwerte, null, 'm20 465 → Messfehler, keine Bestwerte');
  eq(pl(230, {m5:{watt:380}}).bestwerte, null, 'm5 380 > 368 → keine Bestwerte');
  eq(pl(230, {s5:{watt:1100}}).bestwerte, {s5:{watt:1100}}, 'nur Sprint: keine Grenze');
  a.noErrors();
});

test('Steckbrief nur mit Pro-Code und Zustimmung; Paket w2 ohne fit ohne Zustimmung', async () => {
  const a = await fsApp();
  ok(a.$('coFsPaket()'), 'mit Pro-Code und Zustimmung'); ok(a.$("'fit' in coWuPaket('Bin ich fit?')"), 'w2 mit fit');
  eq(a.$("coWuPaket('x').v"), 'w4'); /* F53: w4 */
  a.$('delete S.coach.fitOk'); eq(a.$('coFsPaket()'), null, 'ohne Zustimmung nichts'); eq(a.$("Object.keys(coWuPaket('x')).filter(k => k !== 'akt2' && k !== 'events' && k !== 'wis')"), ['v', 'sprache', 'heute', 'wunsch', 'tage'], 'ohne Zustimmung kein Feld fit');
  a.$('S.coach.fitOk = {at:1, v:3}'); eq(a.$('coFsPaket()'), null, 'andere Version zählt nicht'); a.$('S.coach.fitOk = {at:1, v:2}'); ok(a.$('coFsPaket()'), 'F54: erweiterte Zustimmung (v 2) schließt den Steckbrief ein');
  a.$("S.coach.fitOk = {at:1, v:1}; S.coach.team = ''"); eq(a.$('coFsPaket()'), null, 'ohne Pro-Code nichts');
  a.$("S.coach.team = 'x'; S.coach.on = false"); eq(a.$('coFsPaket()'), null, 'Coach aus: nichts');
  a.noErrors();
});

test('Inhalt: Wörter statt Formzahlen, FTP auf 5 W mit Alter und Herkunft, Stunden auf 0,5, Bestwerte, Plan ohne Eventnamen, keine Gesundheitsdaten, höchstens 1 KB', async () => {
  const a = await fsApp(), f = fsFit(a), js = JSON.stringify(f);
  eq(Object.keys(f), ['v', 'stufe', 'pause', 'trend', 'form', 'ftp', 'umfang', 'erfuellung', 'bestwerte', 'plan']);
  ok(js.length <= 1024, 'höchstens 1 KB: ' + js.length);
  ok(!/Radmarathon|Nord|2026|2027|ruhepuls|hrv|schlaf|sleep|gewicht|weight|kg|befinden|feel|ctl|atl|tsb|tss|vo2/i.test(js), 'nichts Verbotenes: ' + js);
  ok(f.trend === null || a.$('CO_FS_TREND').includes(f.trend), 'Trend als Wort'); ok(a.$('CO_FS_FORM').includes(f.form), 'Form als Wort');
  eq(f.ftp.watt % 5, 0); ok(Number.isInteger(f.ftp.alterWochen)); ok(['check', 'eingabe', 'geschaetzt'].includes(f.ftp.quelle));
  ok(f.umfang.stdWoche.length === 4 && f.umfang.stdWoche.every(h => Number.isInteger(h * 2)), 'Stunden auf 0,5: ' + f.umfang.stdWoche);
  ok(Object.values(f.bestwerte).every(b => b.watt % 5 === 0 && typeof b.neu28 === 'boolean') && Object.keys(f.bestwerte).every(k => ['s5', 'm1', 'm5', 'm20'].includes(k)), 'Bestwerte');
  eq(Object.keys(f.plan), ['phase', 'woche', 'wochenGesamt', 'eventInTagen', 'eventArt', 'startForm']); eq([f.plan.eventArt, f.plan.startForm], ['event', null], 'Event weit weg: keine Startform');
  /* FTP: 233 W → 235, seit 10 Wochen aus dem Fitness-Check → ftpAlt */
  a.$("S.p.ftp = 233; S.wf = [{d:iso(-80), at:1, ftp:220, kg:75}, {d:iso(-70), at:2, ftp:233, kg:75}, {d:iso(-20), at:3, ftp:233, kg:74}]; S.p.ftpHk = 'gemessen'");
  eq(fsFit(a).ftp, {watt:235, alterWochen:10, quelle:'check', alt:true}, 'Alter seit dem ersten Eintrag mit diesem Wert (Gewicht allein zählt nicht)');
  a.$("S.wf.push({d:iso(-7), at:4, ftp:250, kg:74}); S.p.ftp = 250; S.p.ftpHk = 'eingegeben'"); eq(fsFit(a).ftp, {watt:250, alterWochen:1, quelle:'eingabe', alt:false});
  a.$("S.p.ftpHk = 'geschaetzt'"); eq(fsFit(a).ftp.quelle, 'geschaetzt'); eq(fsFit(a).ftp.alt, true, 'geschätzt → ftpAlt');
  /* Erfüllung nur ab 4 geplanten Einheiten, als x von y */
  a.$('coErf = () => ({n7:0, d7:0, n28:3, d28:3})'); eq(fsFit(a).erfuellung, null);
  a.$('coErf = () => ({n7:0, d7:0, n28:8, d28:6})'); eq(fsFit(a).erfuellung, {erledigt:6, geplant:8});
  /* ohne Wattmesser keine Bestwerte */
  a.$('S.p.noPwr = S.d.noPwr = true'); eq(fsFit(a).bestwerte, null, 'ohne Wattmesser keine Bestwerte');
  /* Umfangstrend ab ±15 % (letzte 2 gegen die 2 davor) und nur Plandaten → geschaetzt */
  const um = wh => JSON.parse(a.$(`(() => { const w0 = S.wk, m0 = S.man; S.wk = 6; S.man = []; S.p.wh = ${JSON.stringify(wh)}; const u = coFsUmfang(); S.wk = w0; S.man = m0; return JSON.stringify(u); })()`));
  let u = um({2:{dm:300}, 3:{dm:300}, 4:{dm:390}, 5:{dm:390}}); eq([u.stdWoche, u.trend, u.geschaetzt, u._ist], [[5, 5, 6.5, 6.5], 'mehr', true, false]);
  eq(um({2:{dm:300}, 3:{dm:300}, 4:{dm:310}, 5:{dm:320}}).trend, 'gleich'); eq(um({2:{dm:300}, 3:{dm:300}, 4:{dm:240}, 5:{dm:250}}).trend, 'weniger');
  eq(um({}), null, 'keine Daten: kein Umfang');
  a.noErrors();
});

test('Stufen nach Datentagen (FS1, FS2, FS11): neu nur Plan, kurz „noch offen“, vor 84 Tagen kein „müde“, vor 126 Tagen kein Trend; ohne Messung nie „deutlich“', async () => {
  const a = await fsApp();
  eq(Object.keys(fsFit(a, 'pk.datentage = 3')), ['v', 'stufe', 'plan'], 'neu: nur der Plan-Block'); eq(fsFit(a, 'pk.datentage = 3').stufe, 'neu');
  let f = fsFit(a, `pk.datentage = 20; ${FS_FORM(14, -20)}`); eq([f.stufe, f.form, f.trend], ['kurz', 'noch offen', null]);
  f = fsFit(a, `pk.datentage = 35; ${FS_FORM(14, 0)}`); eq([f.stufe, f.form, f.trend], ['erste', 'ausgewogen', null]);
  f = fsFit(a, `pk.datentage = 60; ${FS_FORM(14, -20)}`); eq([f.stufe, f.form], ['voll', 'fordernd, noch unsicher'], 'vor 84 Tagen kein „müde“');
  f = fsFit(a, `pk.datentage = 100; ${FS_FORM(14, -20)}`); eq([f.form, f.trend], ['müde', null], 'ab 84 Tagen „müde“, vor 126 Tagen kein Trend');
  f = fsFit(a, `pk.datentage = 130; ${FS_FORM(14, 15)}`); eq([f.trend, f.form], ['steigt deutlich', 'frisch']);
  f = fsFit(a, `pk.datentage = 130; ${FS_FORM(14, 15)} pk._i.noData = true`); eq(f.trend, 'steigt leicht', 'ohne Wattmesser und Puls nie „deutlich“');
  f = fsFit(a, `pk.datentage = 130; ${FS_FORM(-5, 0)} pk._i.taper = true`); eq(f.trend, 'sinkt gewollt', 'Tapering');
  a.noErrors();
});

test('Pause (FS12) und ruhiger Modus (FS13): keine Werte bzw. kein Steckbrief; nach Krankheit nur „sinkt nach Pause“', async () => {
  const a = await fsApp();
  let f = fsFit(a, `pk.datentage = 130; ${FS_FORM(14, 0)} pk._i.lucke = true`); eq([f.pause, f.trend, f.form], [true, null, null], 'Lücke');
  a.$('window.fsM0 = S.man; S.man = S.man.filter(r => r.day < iso(-20)); S.done = {}; S.p.exe = {}'); f = fsFit(a, `pk.datentage = 130; ${FS_FORM(14, 0)}`); eq([f.pause, f.trend, f.form], [true, null, null], '14 Tage ohne Fahrt');
  a.$('S.man = fsM0');
  eq(fsFit(a, `pk.datentage = 130; ${FS_FORM(-5, 0)} S.plan[0] = {...S.plan[0], feel:'neck'}`).trend, 'sinkt nach Pause', 'Erkältung vor 3 Tagen: sinkt nach Pause, ohne Grund');
  a.$('S.plan[0] = {...S.plan[0], feel:null}');
  eq(fsFit(a, `pk.datentage = 130; ${FS_FORM(-5, 0)}`).trend, 'sinkt');
  /* ruhiger Modus: kein Steckbrief */
  eq(fsFit(a, `pk.datentage = 130; pk._i.gap = {L:iso(-10), g:10, lvl:1, f:[.7]}`), null, 'R1');
  eq(fsFit(a, `pk.datentage = 130; pk._i.ovl = ['a', 'b']`), null, 'R2');
  a.$("S.plan[todayIdx()] = {...S.plan[todayIdx()], feel:'sick'}"); eq(a.$('coFsPaket()'), null, 'heute krank'); ok(!a.$("'fit' in coWuPaket('Bin ich fit?')"), 'kein fit im Paket');
  a.$("S.plan[todayIdx()] = {...S.plan[todayIdx()], feel:'inj'}"); eq(a.$('coFsPaket()'), null, 'heute verletzt');
  a.noErrors();
});

test('Zahlenprüfung der Antworten (FS10): erlaubte, erfundene und gerechnete Zahlen, Zahlwörter, W nur hinter einer Zahl', async () => {
  const a = await fsApp();
  ['Deine FTP, die Dauerleistung an der Schwelle, liegt seit 9 Wochen bei 245 W.', 'Zuletzt warst du zwischen 6,5 und 8 Stunden pro Woche unterwegs.', 'Du bist sechseinhalb bis acht Stunden pro Woche gefahren.',
    'Von 12 geplanten Einheiten hast du 10 erledigt.', 'Dein 20-Minuten-Bestwert liegt bei 265 Watt, neu in den letzten 28 Tagen.', 'Deine Grundfitness steigt leicht, die Form ist ausgewogen.', 'Woche 18 von 24, in 24 Tagen ist das Rennen.']
    .forEach(t => eq(fsTxt(a, t), t, 'erlaubt: ' + t));
  a.$("S.lang = 'en'"); eq(fsTxt(a, 'You rode 6.5 to 8 hours a week.'), 'You rode 6.5 to 8 hours a week.', 'Englisch: Punkt'); a.$("S.lang = 'de'");
  ['Deine FTP liegt bei 250 W.', 'Im Schnitt sind das 6,9 Stunden pro Woche.', 'Zusammen sind das 27,5 Stunden.', 'Du bist siebeneinhalb Stunden pro Woche gefahren.', 'Deine Form liegt bei 13.',
    'Das sind 8 % mehr als vorher.', 'Mit 3,5 W/kg bist du gut dabei.', 'Deine Watt pro Kilo steigen.', 'Du drückst viel W am Berg.']
    .forEach(t => eq(fsTxt(a, t), '', 'abgelehnt: ' + t));
  /* ohne Steckbrief bleiben Watt, FTP und Formwörter gesperrt */
  eq(fsTxt(a, 'Deine FTP liegt bei 245 W.', null), ''); eq(fsTxt(a, 'Deine Form ist ausgewogen.', null), '');
  a.noErrors();
});

test('Wörter der Antworten (FS2, FS9, FS14): Form und Trend nur passend, keine Diagnose, Prognose, Vergleiche, Klassen, Ursachen, Abwertung; FTP wird erklärt', async () => {
  const a = await fsApp();
  eq(fsTxt(a, 'Du bist fitter geworden, die Grundfitness steigt leicht.'), 'Du bist fitter geworden, die Grundfitness steigt leicht.');
  eq(fsTxt(a, 'Du bist fitter geworden.', {...FS_F, trend:'hält'}), '', 'fitter nur bei steigendem Trend');
  eq(fsTxt(a, 'Deine Grundfitness ist gesunken.'), '', 'gesunken passt nicht zu „steigt leicht“');
  eq(fsTxt(a, 'Deine Grundfitness sinkt gewollt, das gehört zum Tapering.', {...FS_F, trend:'sinkt gewollt'}), 'Deine Grundfitness sinkt gewollt, das gehört zum Tapering.');
  eq(fsTxt(a, 'Du bist gerade müde.'), '', 'müde passt nicht zu „ausgewogen“'); eq(fsTxt(a, 'Du bist gerade müde, das ist im Aufbau normal.', {...FS_F, form:'müde'}), 'Du bist gerade müde, das ist im Aufbau normal.');
  ['Du bist übertrainiert.', 'Das klingt nach Überlastung.', 'Du bist zu schwach für das Rennen.', 'Im Vergleich zu anderen Fahrern bist du gut.', 'Das ist Kategorie 3.', 'Du fährst auf Amateur-Niveau.',
    'Das liegt an deinem Schlaf.', 'Die Form sinkt, weil du viel trainierst.', 'Deine Zielzeit wären fünf Stunden.', 'Die Prognose sieht gut aus.', 'Deine Fitness ist schlecht.', 'Deine CTL steigt.', 'Setz deine FTP auf 260.',
    'Erhöhe deine FTP in den Einstellungen.', 'Fahr ruhig länger, dann steigt sie.', 'Dein Ruhepuls passt.', 'Bei deinem Gewicht ist das gut.']
    .forEach(t => eq(fsTxt(a, t), '', 'abgelehnt: ' + t));
  eq(a.$("coFsFtpErkl('Deine FTP liegt bei 245 W.', 'de')"), 'Deine FTP (Dauerleistung an der Schwelle) liegt bei 245 W.', 'FTP erklärt');
  eq(a.$("coFsFtpErkl('Deine FTP, die Dauerleistung an der Schwelle, liegt bei 245 W.', 'de')"), 'Deine FTP, die Dauerleistung an der Schwelle, liegt bei 245 W.', 'schon erklärt');
  ok(/threshold/.test(a.$("coFsFtpErkl('Your FTP is 245 W.', 'en')")), 'Englisch erklärt');
  a.noErrors();
});

/* nachgebautes /api/coach-wunsch */
function fsFake(a, body){
  const log = []; a.w.fetch = async (u, o) => { const b = o && o.body ? JSON.parse(o.body) : null; log.push({u:String(u), b});
    if (String(u) !== '/api/coach-wunsch') return new Response('{}', {status:200}); return new Response(JSON.stringify(typeof body === 'function' ? body(b) : body), {status:200}); };
  return log;
}
const fsQ = grund => ({aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'fitness', grund});
const fsSend = async (a, t) => { a.$(`coWuSt.txt = ${JSON.stringify(t)}`); await a.w.coWuSend(); await a.tick(20); };

test('Frag den Coach: Steckbrief geht mit, Antwort zur Fitness geprüft; feste Sätze bei neu, Pause, ruhigem Modus; ohne Zustimmung Weg zum Schalter', async () => {
  const a = await fsApp(), log = fsFake(a, fsQ('Du bist auf einem guten Weg in deinem Plan.')); a.page(null);
  await fsSend(a, 'Bin ich fit fürs Rennen?'); const b = log.find(x => x.u === '/api/coach-wunsch').b;
  eq(b.v, 'w4'); ok(b.fit && b.fit.v === 1, 'Steckbrief gesendet'); eq(a.$('coWuSt.res.quelle'), 'ki'); ok(/guten Weg in deinem Plan/.test(a.text()), 'Antwort angezeigt');
  /* erfundene Zahl → Ersatztext */
  fsFake(a, fsQ('Deine FTP liegt bei 999 W.')); await fsSend(a, 'Wie hoch ist meine FTP?'); eq(a.$('coWuSt.res.quelle'), 'ersatz'); ok(/Da bin ich mir nicht sicher/.test(a.text()));
  /* FTP aus dem Steckbrief, ohne Erklärung der KI → App ergänzt sie */
  const w = a.$('coFsPaket().ftp.watt'); fsFake(a, fsQ(`Deine FTP liegt bei ${w} W.`)); await fsSend(a, 'Ist meine FTP gestiegen?');
  eq(a.$('coWuSt.res.grund'), `Deine FTP (Dauerleistung an der Schwelle) liegt bei ${w} W.`);
  /* Übertraining: KI lehnt ab (ablehnen), höchstens ein Satz */
  fsFake(a, {...fsQ('Dazu kann ich hier nichts sagen.'), thema:'ablehnen'}); await fsSend(a, 'Bin ich übertrainiert?'); eq(a.$('coWuSt.res.grund'), 'Dazu kann ich hier nichts sagen.');
  /* neu: fester Satz (FS11) */
  a.$('coDataDays = () => 3'); fsFake(a, fsQ('Egal.')); await fsSend(a, 'Wie fit bin ich?'); eq(a.$('coWuSt.res.quelle'), 'fitNeu'); ok(/Für eine Einschätzung fehlen noch Fahrten, nach etwa vier Wochen kann ich mehr sagen\./.test(a.text()));
  a.$('coDataDays = () => 160');
  /* Pause: fester Satz (FS12) */
  a.$('S.man = S.man.filter(r => r.day < iso(-20)); S.arch = (S.arch || []).filter(r => r.d < iso(-20)); S.hist = (S.hist || []).filter(r => (r.day || r.ts || "") < iso(-20)); S.done = {}; S.p.exe = {}'); await fsSend(a, 'Wie fit bin ich?'); eq(a.$('coWuSt.res.quelle'), 'fitPause'); ok(/Du bist gerade in einer Trainingspause, da sagen die Werte wenig aus\./.test(a.text()));
  /* ruhiger Modus: kein Steckbrief, fester Ruhetext (FS13) */
  const c = await fsApp({}, "S.plan[todayIdx()] = {...S.plan[todayIdx()], feel:'sick'}"), lc = fsFake(c, fsQ('Egal.')); c.page(null);
  await fsSend(c, 'Bin ich fit fürs Rennen?'); ok(!('fit' in lc.find(x => x.u === '/api/coach-wunsch').b), 'kein Steckbrief'); eq(c.$('coWuSt.res.quelle'), 'fitRuhe'); ok(/Gerade geht Erholung vor/.test(c.text()));
  /* ohne Zustimmung: Hinweis und Knopf zum Schalter */
  const d = await fsApp({fitOk:undefined, fitNo:{at:1}}); fsFake(d, fsQ('Egal.')); d.page(null); await fsSend(d, 'Bin ich fit fürs Rennen?');
  eq(d.$('coWuSt.res.quelle'), 'fitOhne'); ok(/Das sage ich dir gern\. Dafür brauche ich deine Zustimmung zu „Fitness und Verlauf einordnen lassen“\./.test(d.text()) && /Einschalten/.test(d.text()), 'Hinweis mit Datenhinweis und Knopf');
  [...d.w.document.querySelectorAll('#fx-cowu button')].find(b => /Einschalten/.test(b.textContent)).click(); await d.tick(10);
  /* F54 Korrektur D1: erst der vollständige Text, dann „Zustimmen und fragen“ */
  eq(d.$('S.coach.fitOk'), undefined, 'Einschalten allein stimmt nicht zu'); eq(d.$('coWuSt.st'), 'vlFrage'); ok(/Neu: Dein Coach vergleicht mit früher/.test(d.text()) && /Was genau\?/.test(d.text()), 'voller Text im Feld');
  [...d.w.document.querySelectorAll('#fx-cowu button')].find(b => /Zustimmen und fragen/.test(b.textContent)).click(); await d.tick(30);
  eq(d.$('S.coach.fitOk.v'), 2, 'Zustimmung (erweiterte Fassung)'); eq(d.$('S.coach.fitNo'), undefined); eq(d.$('coWuSt.frage'), 'Bin ich fit fürs Rennen?', 'Frage gleich gestellt');
  d.w.coFsZumSchalter(); await d.tick(150); eq(d.$('pg'), 'set-coach'); ok(d.w.document.getElementById('coFitOk'), 'Schalter da');
  a.noErrors(); c.noErrors(); d.noErrors();
});

test('Zustimmung: einmalige Karte auf Heute, Zustimmen und Nein danke, Schalter zum Widerruf, Sicherung, Hinweis mit Anker, Neuigkeiten, 44 pt', async () => {
  const a = await fsApp({fitOk:undefined}); let t = a.page(null), d = a.w.document;
  /* F54: Karte mit dem Text der erweiterten Zustimmung (Entwurfsblatt Abschnitt 2) */
  ok(/Neu: Dein Coach vergleicht mit früher\./.test(t) && /Monatswerte deines Trainings/.test(t) && /Nicht dabei:/.test(t) && /Was genau\?/.test(t) && /Anthropic, USA/.test(a.$("document.getElementById('coVlWash').textContent")) && !/als Wort/.test(t), 'Karte mit Hinweis: ' + t.slice(0, 200));
  [...d.querySelectorAll('#fx-cofitask button')].forEach(b => ok(b.getBoundingClientRect().height >= 44, '44 pt: ' + b.textContent));
  eq(a.$('coFsPaket()'), null, 'vor der Zustimmung kein Steckbrief');
  a.w.coFsSet(true); eq(a.$('S.coach.fitOk.v'), 2); ok(a.$('S.coach.fitOk.at') > 0); ok(!/Neu: Dein Coach vergleicht/.test(a.page(null)), 'Karte weg'); ok(a.$('coFsPaket()'), 'Steckbrief jetzt da');
  ok(/"fitOk":\{"at":\d+,"v":2\}/.test(a.$('bkRaw().state')), 'Zustimmung in der Sicherung');
  a.page('set-coach'); d = a.w.document; ok(d.getElementById('coFitOk').checked, 'Schalter an'); ok(d.querySelector('#fx-cofit label').getBoundingClientRect().height >= 44, 'Schalter 44 pt');
  a.w.coFsSet(false); eq(a.$('S.coach.fitOk'), undefined, 'widerrufen'); ok(a.$('S.coach.fitNo.at') > 0); eq(a.$('coFsPaket()'), null); ok(!/Neu: Dein Coach vergleicht/.test(a.page(null)), 'Karte kommt nicht wieder');
  /* Hinweis „Wusstest du schon?“ mit Anker und Neuigkeiten-Eintrag */
  eq(a.$('DYK_AT.cofit'), ['set-coach', 'fx-cofit', '#coFitOk']); ok(a.$("DYK.some(x => x[0] === 'cofit' && /dykSet\\('settings','cofit'\\)/.test(x[3]))"), 'Hinweis mit Anker');
  a.$("S.coach.fitOk = {at:1, v:1}; S.theme = 'light'"); a.w.dykSet('settings', 'cofit'); await a.tick(150); eq(a.$('pg'), 'set-coach'); eq(a.w.document.activeElement && a.w.document.activeElement.id, 'coFitOk', 'Fokus auf dem Schalter');
  const wn = a.$("WN_DATA['232']"); ok(wn.some(x => x.ic === 'cofit' && x.go === 'set:set-coach#cofit' && x.en && x.de.split(/(?<=[.!?])\s/).length <= 2), 'Neuigkeiten: kurzer Eintrag');
  /* Nein danke */
  const b = await fsApp({fitOk:undefined}); b.page(null); [...b.w.document.querySelectorAll('#fx-cofitask button')].find(x => /Nein danke/.test(x.textContent)).click(); await b.tick(10);
  ok(b.$('S.coach.fitNo') && !b.$('S.coach.fitOk'), 'abgelehnt'); ok(!/Neu: Dein Coach vergleicht/.test(b.text()));
  /* ohne Pro-Code: keine Karte, kein Schalter; ältere Sicherung ohne Zustimmung lädt ohne Steckbrief */
  const c = await fsApp({fitOk:undefined, team:''}); ok(!/Neu: Dein Coach vergleicht/.test(c.page(null))); c.page('set-coach'); ok(!c.w.document.getElementById('coFitOk'), 'ohne Pro kein Schalter');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('Spruch des Tages: mit Zustimmung nur Wörter (Trend, Form, Phase) und Tage bis zum Event, Server nimmt sie an; ohne Zustimmung nichts', async () => {
  const a = await fsApp(), C = await fsLib('coach'), sp = () => JSON.parse(a.$('JSON.stringify((() => { const pk = coPack(), r = coRule(pk), p = coKiPrep(pk, r); return p && p.paket; })())'));
  const p = sp(); ok(p && p.fit, 'fit im Paket v3'); eq(Object.keys(p.fit), ['trend', 'form', 'phase', 'eventInTagen']); ok(!/\d/.test(JSON.stringify([p.fit.trend, p.fit.form, p.fit.phase])), 'nur Wörter');
  eq(C.kiPaket(p).fit, p.fit, 'Server nimmt fit an');
  eq(C.kiPaket({...p, fit:{...p.fit, ruhepuls:52}}), undefined, 'unbekanntes Feld: abgewiesen'); eq(C.kiPaket({...p, fit:{...p.fit, form:'top'}}), undefined, 'unbekanntes Wort: abgewiesen');
  eq(C.kiPaket({...p, fit:{...p.fit, eventInTagen:-3}}), undefined); ok(!('fit' in C.kiPaket((({fit, ...x}) => x)(p))), 'ohne fit wie bisher');
  a.$('delete S.coach.fitOk'); ok(!('fit' in sp()), 'ohne Zustimmung kein fit');
  const {KI_PROMPT} = await fsLib('coach-prompt'); ok(/fit\.trend/.test(KI_PROMPT) && /nie die Zahl nennen/.test(KI_PROMPT), 'Prompt: Wörter, keine Zahl');
  a.noErrors();
});

test('Server: w1 und w2, Steckbrief streng geprüft (Felder, Bereiche, 1 KB), Gesundheitsfelder abgewiesen, Thema fitness, ältere App bekommt ablehnen', async () => {
  const K = await fsLib('coach-wunsch'), tag = {wd:'Mo', woche:'diese', art:'ruhetag', min:0, titel:'Ruhetag', erledigt:false, gesperrt:false};
  const w1 = {v:'w1', sprache:'de', heute:'Mo', wunsch:'Bin ich fit?', tage:[tag]}, w2 = {...w1, v:'w2', fit:FS_F};
  eq(K.kiWuPaket(w1), w1, 'alte w1 gehen weiter'); eq(K.kiWuPaket({...w1, fit:FS_F}).fit, undefined, 'w1 trägt keinen Steckbrief');
  eq(K.kiWuPaket(w2), w2, 'w2 mit Steckbrief'); eq(K.kiWuPaket((({fit, ...x}) => x)(w2)), {...w1, v:'w2'}, 'w2 ohne Steckbrief');
  const neu = {v:1, stufe:'neu', plan:FS_F.plan}; eq(K.kiWuFit(neu), neu, 'neu: nur Plan'); eq(K.kiWuFit({...neu, ftp:FS_F.ftp}), undefined, 'neu mit FTP: abgewiesen');
  [{...w2, befinden:'tired'}, {...w2, ruhepuls:52}, {...w2, fit:{...FS_F, ruhepuls:52}}, {...w2, fit:{...FS_F, hrv:40}}, {...w2, fit:{...FS_F, gewicht:75}}, {...w2, fit:{...FS_F, ftp:{...FS_F.ftp, wkg:3.3}}},
    {...w2, fit:{...FS_F, ftp:{...FS_F.ftp, watt:247}}}, {...w2, fit:{...FS_F, ftp:{...FS_F.ftp, watt:700}}}, {...w2, fit:{...FS_F, umfang:{...FS_F.umfang, stdWoche:[6.3]}}}, {...w2, fit:{...FS_F, umfang:{...FS_F.umfang, stdWoche:[1, 2, 3, 4, 5]}}},
    {...w2, fit:{...FS_F, erfuellung:{erledigt:13, geplant:12}}}, {...w2, fit:{...FS_F, erfuellung:{erledigt:2, geplant:3}}}, {...w2, fit:{...FS_F, bestwerte:{m60:{watt:250, neu28:false}}}}, {...w2, fit:{...FS_F, trend:'top'}},
    {...w2, fit:{...FS_F, form:42}}, {...w2, fit:{...FS_F, plan:{...FS_F.plan, eventName:'Radmarathon'}}}, {...w2, fit:{...FS_F, plan:{...FS_F.plan, phase:'Radmarathon Nord'}}}, {...w2, fit:{...FS_F, v:2}},
    {...w2, fit:{...FS_F, notiz:'x'.repeat(1100)}}, {...w2, fit:(({ftp, ...x}) => x)(FS_F)}]
    .forEach(o => eq(K.kiWuPaket(o), undefined, 'abgewiesen: ' + JSON.stringify(o.fit && o.fit !== FS_F ? o.fit : o).slice(0, 90)));
  ok(K.KI_WU_THEMEN.includes('fitness') && K.KI_WU_SCHEMA.properties.thema.enum.includes('fitness'), 'Thema fitness');
  const A = {aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'fitness', grund:'x'}; eq(K.kiWuAntwort(A, K.kiWuPaket(w2)).thema, 'fitness'); eq(K.kiWuAntwort(A, K.kiWuPaket(w1)).thema, 'ablehnen', 'ältere App: ablehnen');
  /* Ende zu Ende: Steckbrief geht mit an die KI, Antwort mit Thema fitness */
  let sent = null; const st = new Map(), deps = {store:{get:async k => st.get(k) || null, set:async (k, v) => { st.set(k, v); }}, env:{team:'T', key:'k'}, now:Date.parse('2026-11-27T06:00:00Z'),
    fetch:async (u, o) => { sent = JSON.parse(o.body); return new Response(JSON.stringify({stop_reason:'end_turn', content:[{type:'text', text:JSON.stringify(A)}], usage:{input_tokens:3000, output_tokens:100}}), {status:200}); }};
  const req = b => ({method:'POST', url:'https://app.example/api/coach-wunsch', headers:new Headers({origin:'https://app.example', 'x-coach-team':'T', 'x-coach-geraet':'fit-geraet-0000000000001'}), text:async () => JSON.stringify(b)});
  let r = await K.kiWuAnfrage(req(w2), {ip:'10.9.9.1'}, deps); eq(r.status, 200); eq((await r.json()).thema, 'fitness'); eq(JSON.parse(sent.messages[0].content).fit, FS_F, 'Steckbrief an die KI');
  r = await K.kiWuAnfrage(req({...w2, fit:{...FS_F, schlaf:'gut'}}), {ip:'10.9.9.2'}, deps); eq(r.status, 400, 'Gesundheitsfeld: 400');
  const {KI_WU_PROMPT} = await fsLib('coach-wunsch-prompt'); ok(/FITNESS \(thema fitness\)/.test(KI_WU_PROMPT) && /Übertraining/.test(KI_WU_PROMPT) && /Dauerleistung an der Schwelle/.test(KI_WU_PROMPT), 'Prompt mit Fitness-Regeln');
  const a = await fsApp(); eq(a.$('JSON.stringify(CO_FS_TREND)'), JSON.stringify((await fsLib('coach')).KI_FS_TREND), 'gleiche Trendwörter'); eq(a.$('JSON.stringify(CO_FS_FORM)'), JSON.stringify((await fsLib('coach')).KI_FS_FORM), 'gleiche Formwörter');
  ok(K.kiWuPaket(JSON.parse(a.$("JSON.stringify(coWuPaket('Bin ich fit?'))"))).fit, 'Paket der App besteht die Prüfung'); a.noErrors();
});

test('Englisch: Karte, Schalter, Aufklapper, Datenschutz, feste Sätze ohne deutsche Reste', async () => {
  const miss = new Map(), take = a => a.w.__iMiss.forEach((v, k) => miss.set(k, v));
  const a = await fsApp({fitOk:undefined}); a.w.__iMiss = new Map(); await a.en(); a.page(null); take(a); a.page('set-coach'); take(a);
  a.$('S.coach.fitOk = {at:1, v:1}'); a.page('set-coach'); take(a);
  a.$('document.body.insertAdjacentHTML("beforeend", `<div id="dsx">${lglDs()}</div>`); i18nDom(document.getElementById("dsx"))'); take(a);
  const ds = a.w.lglDs(); ['8a. Fitness und Verlauf (nur mit Zustimmung)', 'keine Gesundheitsdaten', 'Art. 6 Abs. 1 lit. a DSGVO', 'Fitness und Verlauf einordnen lassen“ ausschaltest', 'Zweck:', 'Art. 9 Abs. 2 lit. a DSGVO'].forEach(w => ok(ds.includes(w), 'Datenschutz nennt ' + w));
  for (const k of ['neu', 'pause', 'ruhe', 'ohne']) ok(a.$(`CO_FS_TXT.${k}.en`) && !/[äöüß]/.test(a.$(`CO_FS_TXT.${k}.en`)), 'fester Satz englisch: ' + k);
  fsFake(a, fsQ('x')); a.$('coDataDays = () => 3'); a.page(null); await fsSend(a, 'Am I fit?'); take(a); ok(/There aren't enough rides yet/.test(a.text()), 'fester Satz auf Englisch');
  a.noErrors(); eq([...miss.keys()], [], 'fehlende Übersetzungen: ' + [...miss.keys()].join(' | '));
});

test('Korrektur: zusammengesetzte Zahlwörter, Brüche, „ein“ vor Einheit, Prozent als Wort, Zahl an Einheit gebunden', async () => {
  const a = await fsApp();
  ['Deine FTP liegt bei zweihundertfünfundvierzig Watt.', 'Das waren fünfzehn Stunden.', 'You rode fifteen hours.', 'Das sind einundzwanzig Tage.', 'You rode twenty five hours.', 'Ein Drittel mehr als vorher.', 'Die Hälfte deiner Fahrten.',
    'Doppelt so viel wie früher.', 'Half of your rides.', 'Deine Form ist um 20 Prozent gestiegen.', 'That is ten percent more.', 'Das sind 9 Watt.', 'Du fährst 265 Stunden.', 'Das sind 245 Minuten.']
    .forEach(t => eq(fsTxt(a, t), '', 'abgelehnt: ' + t));
  /* 60 Watt mehr bei einer 60-Minuten-Einheit: 60 ist Minute, nicht Watt */
  a.$("S.plan[4] = D('base', 'Grundlage Z2', 60, 56, 72, '', 'x', 'y')"); eq(fsTxt(a, 'Das sind 60 Minuten.'), 'Das sind 60 Minuten.', 'Plan-Minuten'); eq(fsTxt(a, 'Das sind 60 Watt mehr.'), '', '60 Watt: keine Watt-Zahl');
  ['Deine FTP liegt bei 245 Watt.', 'Zuletzt waren es 8 Stunden pro Woche.', 'Dein 20-Minuten-Bestwert liegt bei 265 W.', 'Eine Einheit fehlt dir noch zur Woche.', 'Deine Form ist ausgewogen.']
    .forEach(t => eq(fsTxt(a, t), t, 'erlaubt: ' + t));
  eq(fsTxt(a, 'In einer Woche ist es so weit.', {...FS_F, ftp:{...FS_F.ftp, alterWochen:1}}), 'In einer Woche ist es so weit.', '„einer Woche“ nur, wenn 1 erlaubt ist');
  eq(fsTxt(a, 'In einer Woche ist es so weit.', {...FS_F, bestwerte:null}), '', 'ohne 1 gesperrt'); eq(fsTxt(a, 'Du bist eine Stunde mehr gefahren.', {...FS_F, bestwerte:null}), '', 'eine Stunde ohne 1');
  a.noErrors();
});

test('Korrektur: Pro-Code löschen oder Coach aus nimmt die Zustimmung zurück (ohne fitNo); zu großer Steckbrief geht nicht mit', async () => {
  const a = await fsApp(); a.w.copuTeam(''); eq(a.$('S.coach.fitOk'), undefined, 'Code gelöscht'); eq(a.$('S.coach.fitNo'), undefined, 'kein fitNo');
  const b = await fsApp(); b.w.coSet('on', false); eq(b.$('S.coach.fitOk'), undefined, 'Coach aus'); eq(b.$('S.coach.fitNo'), undefined);
  b.w.coSet('on', true); b.$("S.coach.fitOk = {at:1, v:1}"); ok(b.$("'fit' in coWuPaket('x')"));
  b.$("window.fsP0 = coFsPaket; coFsPaket = () => ({...fsP0(), plan:{...fsP0().plan, phase:'ä'.repeat(600)}})"); ok(!b.$("'fit' in coWuPaket('x')"), 'über 1 KB (Bytes): ohne fit senden'); b.$('coFsPaket = fsP0');
  a.noErrors(); b.noErrors();
});
