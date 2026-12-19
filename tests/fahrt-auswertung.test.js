/* F59: „Deine Fahrt“ – Karte nach jeder eingelesenen Fahrt (claude/fachregeln-f59-fahrt-auswertung.md, FA-1 bis FA-23):
   Auswahl der Fahrt, Sätze der App ohne Pro-Code, KI-Paket f1 (Server-Whitelist, Prüfung jeder Zahl), höchstens ein KI-Aufruf je
   Fahrtag, Vorschlag nur über vorhandene Wege mit Neuprüfung, Rückgängig nach automatischer Änderung, Spruch-Verweis am Tag danach,
   Morgen-Push als fester Satz, lokale Kennzahlen, Entkopplung ab 5 %. */
R.file = 'fahrt-auswertung';
const dfLib = n => import(`../netlify/functions/lib/${n}.mjs`);
const dfNow = at(2026, 11, 12); /* Donnerstag */
const dfDat = {goal:'event', eventName:'Radmarathon Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:260, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
const DF_SST = "{...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}";
const DF_BASE = "D('base', 'Grundlage Z2', 90, 56, 75, '90 U/min', 'x', 'y')";
/* bewertete Fahrt von gestern (Mittwoch, Index 2) wie nach exeEval/exeStore */
const dfExe = o => `(() => { S.p.exe = S.p.exe || {}; S.p.exe[S.wk + '-2'] = Object.assign({a:{n:'Feierabendrunde', day:iso(-1), km:42, sec:5700, np:152}, day:iso(-1), km:42, sec:5700, np:152, tss:62, hasP:true, verdict:'ok', dr:1.05,
  score:92, grade:'Sehr gut umgesetzt', plan:'Grundlage Z2', pm:90, x:{t:'base', n:'Grundlage Z2', m:90, lo:56, hi:75, iv:null}, hrAvg:128, hr:{128:5000, 140:700}, hrc:{flag:false, ceil:150, dec:3}, ah:{dec:3},
  iv:null, rid:'gestern', at:Date.now(), msgs:['Locker und gleichmäßig gefahren, genau wie geplant.'], acts:[], adj:'Am Freitag geht es wie geplant weiter.'}, ${o || '{}'}); S.done[2] = true; save(); })()`;
async function dfApp(c, o){
  o = o || {}; const a = await boot({now:dfNow}); makePlan(a, dfDat);
  a.$(`S.p.hrMax = 190; S.coach = ${JSON.stringify({on:true, name:'Alex', ton:'kumpel', ...(c || {})})}; S.plan[2] = ${DF_BASE}; S.plan[5] = ${DF_SST}; S.done[5] = false; S.hlthOk = true; save()`);
  a.$('coDataDays = () => 160');
  if (o.exe !== false) a.$(dfExe(o.exe));
  return a;
}
const DF_PRO = {team:'Rot-Weiss-2027', fitOk:{at:1, v:2}};
const dfJ = (a, code) => JSON.parse(a.$(`JSON.stringify(${code})`));
const dfCard = a => a.$("(document.getElementById('fx-dfx') || {innerText:''}).innerText");
function dfFake(a, srv){
  const log = [];
  a.w.fetch = async (u, o) => { const b = o && o.body ? JSON.parse(o.body) : null; log.push({u:String(u), h:o && o.headers, b});
    if (String(u) !== '/api/coach-wunsch') return new Response('{}', {status:200});
    const r = srv ? await srv(b, log.length) : {status:200, body:DF_OK}; if (r === 'netz') throw new TypeError('offline');
    return new Response(JSON.stringify(r.body || {}), {status:r.status}); };
  return {log, n:() => log.filter(x => x.u === '/api/coach-wunsch').length, last:() => log.filter(x => x.u === '/api/coach-wunsch').slice(-1)[0].b, kiSpruch:() => log.filter(x => x.u === '/api/coach').length};
}
/* gültige KI-Antwort zur Fahrt aus dfExe (95 Minuten, 150 Watt nach Rundung auf 5, Puls 128) */
const DF_OK = {was:'Gestern warst du 95 Minuten locker unterwegs, mit 150 Watt Normalized Power und einem mittleren Puls von 128.',
  einordnung:'Genau so war die Einheit gedacht: Die Leistung lag im lockeren Bereich, und der Puls blieb über die ganze Fahrt ruhig. So eine gleichmäßige Grundlage baut Ausdauer auf, ohne dich für die nächsten Tage zu ermüden.', spruch:'Der Kaffeestopp wäre stolz auf dieses Tempo.'};

test('FA-1 bis FA-6: Karte nur für passende Fahrten; Sätze der App ohne Pro-Code; So geht’s weiter wörtlich', async () => {
  const a = await dfApp(); a.page(null);
  const t = dfCard(a); ok(/Deine Fahrt/.test(t) && /Gestern/.test(t), 'Karte da: ' + t);
  ok(t.includes('Sehr gut umgesetzt') && t.includes('Locker und gleichmäßig gefahren'), 'Sätze der App');
  ok(t.includes('So geht’s weiter:') && t.includes('Am Freitag geht es wie geplant weiter.'), 'adj wörtlich');
  ok(!/Vorschlag/.test(t), 'passend: kein Vorschlag (FA-13)');
  eq(a.$("document.querySelectorAll('#fx-dfx .coaw[aria-pressed]').length"), 2, 'zwei Daumen');
  /* FA-1: unter 20 Minuten keine Karte */
  a.$("S.p.exe[S.wk + '-2'].sec = 1100; S.p.exe[S.wk + '-2'].a.sec = 1100; save()"); a.page(null); eq(dfCard(a), '', 'unter 20 Minuten');
  /* FA-6: vier Tage alt → keine Karte; drei Tage alt nur, wenn frisch eingelesen */
  const b = await dfApp({}, {exe:"{day:iso(-3), at:Date.now() - 3 * 864e5}"}); b.page(null); eq(dfCard(b), '', 'drei Tage alt und alt eingelesen');
  const c = await dfApp({}, {exe:"{day:iso(-3)}"}); c.page(null); ok(/Deine Fahrt/.test(dfCard(c)), 'drei Tage alt, gerade eingelesen');
  /* FA-3: kurze lockere Zusatzfahrt keine Karte, harte schon */
  const d = await dfApp({}, {exe:false});
  d.$("S.p.extra = {e1:{id:'e1', k:'x-e1', at:Date.now(), day:iso(0), w:S.wk, i:3, n:'Runde', sec:2000, km:15, hm:50, tss:20, np:140, hasP:true, ifv:.55, cls:'z2', msgs:['Locker.'], adj:'', seen:false}}; save()"); d.page(null);
  eq(dfCard(d), '', 'Zusatzfahrt locker 33 Minuten');
  d.$("S.p.extra.e1.cls = 'hard'; S.p.extra.e1.msgs = ['Harte Zusatzfahrt.', 'Das war deutlich intensiver.']; save()"); d.page(null); ok(/Harte Zusatzfahrt/.test(dfCard(d)), 'harte Zusatzfahrt');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('FA-5: ohne Watt und Puls nur Dauer und „nicht bewertbar“, keine KI, kein Vorschlag', async () => {
  const a = await dfApp(DF_PRO, {exe:"{verdict:'nodata', hasP:false, np:0, hrAvg:0, hr:null, hrc:null, acts:[['x', 'mfSoften(5)']], adj:''}"}), f = dfFake(a);
  a.w.dfxRun(); await a.tick(30); a.page(null);
  const t = dfCard(a); ok(/nicht bewertbar/.test(t), t); ok(/95 min|1:35|1 Std/.test(t), 'Dauer: ' + t); ok(!/Vorschlag/.test(t)); eq(f.n(), 0, 'keine KI');
  a.noErrors();
});

test('KI f1: Paket ohne verbotene Zahlen, Server-Whitelist, Antwort geprüft, höchstens ein Aufruf je Fahrtag', async () => {
  const a = await dfApp(DF_PRO), f = dfFake(a); a.page(null); a.w.dfxRun(); await a.tick(40);
  eq(f.n(), 1, 'ein Aufruf'); const pk = f.last();
  eq(Object.keys(pk).sort(), ['dauer', 'fahrt', 'rpe', 'sprache', 'ton', 'ungeplant', 'v', 'zusatz']);
  eq([pk.v, pk.dauer, pk.ungeplant, pk.fahrt.urteil, pk.fahrt.ftp, pk.fahrt.if, pk.fahrt.pulsMax, pk.fahrt.kadenz, pk.fahrt.geplant.ifMax, pk.fahrt.iv], ['f1', 'passt', null, 'passend', null, null, null, null, null, null]);
  ok(!/gestern|Feierabendrunde|Alex|2026/.test(JSON.stringify(pk)), 'kein Name, keine Kennung, kein Datum');
  const K = await dfLib('coach-wunsch');
  ok(K.kiWuPaket(pk), 'Server nimmt das Paket an'); eq(K.kiWuSchema(pk), K.KI_F1_SCHEMA); ok(/Deine Fahrt/.test(K.kiWuPrompt(pk)));
  eq(K.kiWuPaket({...pk, fahrt:{...pk.fahrt, ftp:260}}), undefined, 'FTP im Paket abgelehnt');
  eq(K.kiWuPaket({...pk, km:42}), undefined, 'unbekanntes Feld abgelehnt');
  eq(K.kiWuPaket({...pk, dauer:'super'}), undefined);
  eq(K.kiWuAntwort({was:'a', einordnung:'b', x:1}, pk), undefined); ok(K.kiWuAntwort(DF_OK, pk));
  ok(K.kiWuPaket({v:'w5', sprache:'de', ton:'kumpel'}) !== null, 'w5 unverändert erreichbar');
  const P = await dfLib('coach-wunsch-prompt'); ok(!/[`\\]|\$\{/.test(P.KI_F1_PROMPT), 'lesbar für das Probeskript');
  const bsp = JSON.parse(P.KI_F1_PROMPT.match(/(\{"was".*\})/)[1]); ok(K.kiWuAntwort(bsp, pk), 'Beispiel in Antwortform');
  ok(a.$(`!!dfxPruef(${JSON.stringify(bsp)}, ${JSON.stringify(pk)})`), 'Beispiel des Prompts besteht die Prüfung der App');
  a.page(null); const t = dfCard(a); ok(t.includes('Gestern warst du 95 Minuten') && t.includes('Am Freitag geht es wie geplant weiter.'), 'KI-Text und adj: ' + t);
  eq(a.$("S.coach.df[iso(-1)].n"), 1); eq(a.$('S.coach.kz.ki'), 1);
  a.w.dfxRun(); a.$("dfxTried.clear()"); a.w.dfxRun(); await a.tick(30); eq(f.n(), 1, 'kein zweiter Aufruf am selben Fahrtag (FA-4)');
  /* FA-21: Coach-Karte am Tag danach mit Verweis statt Spruch, ohne Spruch-Anfrage */
  a.page(null); await a.tick(30); ok(/Deine Auswertung der letzten Fahrt steht unten/.test(a.$("(document.getElementById('fx-cocard') || {textContent:''}).textContent")), 'Verweis im Spruch-Platz');
  eq(f.kiSpruch(), 0, 'kein zweiter KI-Aufruf für den Spruch');
  a.$("S.coach.df[iso(-1)].seen = 1; S.coach.df[iso(-1)].th = 1; save()"); ok(!a.$('dfxVerweis(coPack(), coRule(coPack()))'), 'gesehen und bewertet: Spruch wie bisher');
  a.noErrors();
});

test('FA-19, FA-20: Prüfung des KI-Texts (Zahlen, Kürzel, Ursachen, Vorschläge, Länge)', async () => {
  const a = await dfApp(DF_PRO), f = dfFake(a); a.page(null); a.w.dfxRun(); await a.tick(40); const pk = JSON.stringify(f.last());
  const chk = (was, ein) => a.$(`!!dfxPruef(${JSON.stringify({was, einordnung:ein || DF_OK.einordnung})}, ${pk})`);
  ok(chk(DF_OK.was), 'gültig');
  ok(!chk(DF_OK.was.replace('150 Watt', '160 Watt')), 'Watt nicht im Paket');
  ok(!chk(DF_OK.was.replace('Puls von 128', 'Puls von 128 und 62 TSS')), 'TSS');
  ok(!chk(DF_OK.was.replace('Normalized Power', 'NP')), 'Kürzel NP');
  ok(!chk(DF_OK.was.replace('95 Minuten', '42 km')), 'Kilometer');
  ok(!chk(DF_OK.was, 'Der Puls stieg, weil es warm war. ' + DF_OK.einordnung), 'weil');
  ok(!chk(DF_OK.was, 'Du solltest morgen lockerer fahren. ' + DF_OK.einordnung), 'Vorschlag');
  ok(!chk(DF_OK.was, 'Schlaf war wohl knapp. ' + DF_OK.einordnung), 'Schlaf');
  ok(!chk('Gut gefahren.', 'Passt.'), 'zu kurz');
  eq(a.$(`dfxPruef({was:'x'}, ${pk})`), null, 'falsche Form');
  /* Spruch (Absatz 3): ein Satz im Ton, ohne Zahl, nie über Körper, Alter, Gesundheit; fällt er durch, bleibt der Rest */
  eq(dfJ(a, `dfxPruef(${JSON.stringify(DF_OK)}, ${pk})`).spr, DF_OK.spruch, 'KI-Spruch angenommen');
  eq(dfJ(a, `dfxPruef({...${JSON.stringify(DF_OK)}, spruch:'In deinem Alter fährt man so.'}, ${pk})`).spr, '', 'Alter: Spruch fällt weg');
  eq(dfJ(a, `dfxPruef({...${JSON.stringify(DF_OK)}, spruch:'Noch 3 Kilo, dann fliegst du.'}, ${pk})`).spr, '', 'Zahl und Gewicht');
  eq(dfJ(a, `dfxPruef({...${JSON.stringify(DF_OK)}, spruch:'Das gönnt dir dein Herz.'}, ${pk})`).spr, '', 'Gesundheit');
  ok(dfJ(a, `dfxPruef({...${JSON.stringify(DF_OK)}, spruch:'Das gönnt dir dein Herz.'}, ${pk})`).was, 'Rest bleibt');
  /* Server antwortet mit unpassendem Text: Sätze der App bleiben, Aufruf zählt */
  const b = await dfApp(DF_PRO), g = dfFake(b, () => ({status:200, body:{was:'Du bist 62 TSS gefahren.', einordnung:DF_OK.einordnung}})); b.page(null); b.w.dfxRun(); await b.tick(40); b.page(null);
  eq(g.n(), 1); ok(/Locker und gleichmäßig gefahren/.test(dfCard(b)), 'Sätze der App'); eq(b.$("S.coach.df[iso(-1)].st"), 'pruef'); eq(b.$('S.coach.kz.pruef'), 1);
  /* Netzfehler zählt nicht als Aufruf */
  const c = await dfApp(DF_PRO), h = dfFake(c, () => 'netz'); c.page(null); c.w.dfxRun(); await c.tick(40); eq(h.n(), 1); eq(c.$("S.coach.df[iso(-1)].n"), 0);
  /* ohne erweiterte Zustimmung oder im ruhigen Modus kein Aufruf */
  const d = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:1}}), k = dfFake(d); d.page(null); d.w.dfxRun(); await d.tick(30); eq(k.n(), 0, 'ohne Zustimmung v2');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('Coach-Ton: Paket mit Ton, fester Schlusssatz je Ton und Lage (DE und EN) ohne verbotene Wörter; ruhiger Modus ohne Spruch', async () => {
  const a = await dfApp(); a.page(null);
  const bad = dfJ(a, `(() => { const out = []; Object.entries(DFX_SPR).forEach(([ton, G]) => Object.entries(G).forEach(([g, A]) => A.forEach(([de, en]) => {
    [[de, 'de'], [en, 'en']].forEach(([t, L]) => { const h = coBanHits(t, L, {}); if (h.length || /\\d/.test(t) || coWords(t) > 14 || coKiAny(coKiN(t), DFX_SPR_BAN).length) out.push(ton + g + ': ' + t + ' ' + h.join(',')); }); }))); return out; })()`);
  eq(bad, [], 'Schlusssätze');
  const t = dfCard(a); ok(dfJ(a, 'DFX_SPR.kumpel.ok.map(x => x[0])').some(x => t.includes(x)), 'Kumpel-Schlusssatz ohne KI: ' + t);
  a.$("S.coach.ton = 'sachlich'; save()"); a.page(null); ok(dfJ(a, 'DFX_SPR.sachlich.ok.map(x => x[0])').some(x => dfCard(a).includes(x)), 'sachlich');
  a.$("feelDay(todayIdx(), 'sick')"); a.page(null); ok(!dfJ(a, 'Object.values(DFX_SPR).flatMap(G => Object.values(G).flat(2))').some(x => dfCard(a).includes(x)), 'krank: kein Spruch');
  const b = await dfApp({...DF_PRO, ton:'antreiber'}), f = dfFake(b); b.page(null); b.w.dfxRun(); await b.tick(40); eq(f.last().ton, 'antreiber', 'Ton im Paket');
  a.noErrors(); b.noErrors();
});

test('FA-13 bis FA-16: Vorschlag nur über mfSoften, neu geprüft; Übernehmen und Plan so lassen zählen; nie bei Taper oder Event', async () => {
  const over = "{verdict:'over', score:55, grade:'Zu intensiv', np:230, msgs:['Deutlich über der Vorgabe gefahren.'], acts:[['Freitag entschärfen', 'mfSoften(5)', true]], adj:'Vorschlag: Freitag entschärfen.'}";
  const a = await dfApp({}, {exe:over}); a.page(null); const p0 = dfJ(a, 'S.plan[5]');
  let t = dfCard(a); ok(/Vorschlag:/.test(t) && /Sweet Spot 3×12/.test(t) && /Übernehmen/.test(t) && /Plan so lassen/.test(t), 'Vorschlag mit Kacheln: ' + t);
  eq(dfJ(a, 'S.plan[5]'), p0, 'Karte ändert den Plan nicht selbst');
  const sig = a.$("dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))");
  a.$("S.plan[5].adapted = 'x'; save()"); a.w.dfxTake(sig); ok(/nicht mehr aktuell/.test(dfCard(a)), 'Neuprüfung beim Tipp'); a.$("delete S.plan[5].adapted; dfxMsg = ''; save()");
  a.page(null); a.w.dfxTake(sig); ok(a.$('S.plan[5].m') < p0.m || a.$('S.plan[5].t') !== 'sst', 'mfSoften ausgeführt'); eq(a.$('S.coach.kz.ja'), 1);
  ok(/Übernommen/.test(dfCard(a)), 'bestätigt');
  const b = await dfApp({}, {exe:over}); b.page(null); b.w.dfxLass(b.$("dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))")); eq(b.$('S.coach.kz.nein'), 1); eq(dfJ(b, 'S.plan[5]'), dfJ(b, 'S.plan[5]')); ok(/Der Plan bleibt/.test(dfCard(b)));
  /* FA-13: Abweichung unter 10 % → nur bestätigen */
  const c = await dfApp({}, {exe:"{verdict:'over', np:198, acts:[['Freitag entschärfen', 'mfSoften(5)', true]]}"}); c.page(null); ok(!/Übernehmen/.test(dfCard(c)), 'unter 10 %: kein Vorschlag');
  /* FA-16: Eventtag in zwei Tagen → kein Vorschlag */
  const d = await dfApp({}, {exe:over}); d.$("S.p.subs = [{name:'Rennen', date:iso(1), prio:'B'}]; save()"); d.page(null); ok(!/Übernehmen/.test(dfCard(d)), 'B-Event morgen: kein Vorschlag');
  /* FA-15: schon automatisch entlastet → Rückgängig statt zweitem Vorschlag */
  const e = await dfApp({}, {exe:over});
  e.$("S.ae = {L:[{k:'ae1', st:'on', i:5, w:S.wk, day:iso(0), at:Date.now(), was:'Plan angepasst: „Sweet Spot 3×12“ am Freitag etwas kürzer.'}], no:[], un:[]}; S.p.exe[S.wk + '-2'].aeK = 'ae1'; aeLive = () => true; aeWas = x => x.was; save()");
  e.page(null); t = dfCard(e); ok(/Rückgängig/.test(t) && !/Übernehmen/.test(t), 'Rückgängig: ' + t);
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('FA-22, FA-23: Morgen-Push nur bei ungesehener Karte; Daumen und Kennzahlen nur im Gerät; Statistik', async () => {
  const a = await dfApp();
  a.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:Date.now(), k:S.wk + '-2', n:0}; save()");
  eq(a.$('copuTeasers()[0].text'), 'Deine Auswertung wartet.', 'heute: fester Satz');
  a.$("S.coach.df[iso(-1)].seen = Date.now(); save()"); ok(a.$('copuTeasers()[0].text') !== 'Deine Auswertung wartet.', 'gesehen: Satz des Tages');
  a.page(null); a.w.dfxDaumen(1); eq(dfJ(a, '[S.coach.kz.up, S.coach.kz.down, S.coach.df[iso(-1)].th]'), [1, 0, 1]);
  eq(a.$("document.querySelector('#fx-dfx .coaw[aria-pressed=\"true\"]').innerText.trim()"), 'Hilfreich');
  a.w.dfxDaumen(-1); eq(dfJ(a, '[S.coach.kz.up, S.coach.kz.down]'), [0, 1], 'umgeschaltet');
  a.w.dfxDaumen(-1); eq(dfJ(a, '[S.coach.kz.up, S.coach.kz.down]'), [0, 0], 'zurückgenommen');
  a.$("dfxKz('leer'); dfxKz('ja'); save()");
  a.page('set-priv'); const s = a.$("(document.getElementById('fx-dfxkz') || {innerText:''}).innerText"); ok(/Coach/.test(s) && /Fragen ohne Antwort\s*1/.test(s) && /Vorschläge übernommen\s*1/.test(s), 'Statistik: ' + s);
  /* Sicherung: Kennzahlen und Karte sind Teil von S.coach */
  ok(/\\?"kz\\?":\{/.test(a.$('JSON.stringify(bkRaw(false))')) && /\\?"df\\?":\{/.test(a.$('JSON.stringify(bkRaw(false))')), 'Teil der Sicherung');
  /* ältere Sicherung ohne Felder lädt; kaputte Werte werden bereinigt */
  a.$("S.coach.kz = {up:-3, ja:'x', fremd:1}; S.coach.df = {'kaputt':1}"); eq(dfJ(a, 'DFX_KZ.map(q => dfxKzSt()[q]).concat(Object.keys(S.coach.kz).length)'), [0, 0, 0, 0, 0, 0, 0, 7]); eq(dfJ(a, 'dfxSt()'), {});
  /* FA-10: Entkopplung ab 5 % „gestiegen“ */
  a.$("S.p.exe[S.wk + '-2'].hrc.dec = 5; S.p.exe[S.wk + '-2'].ah.dec = 5; save()");
  eq(dfJ(a, "coFwBlock({e:S.p.exe[S.wk + '-2'], a:null, d:iso(-1)}).fahrt.drift.wort"), 'gestiegen');
  a.noErrors();
});

test('Hinweis mit Anker, Neuigkeiten, Datenschutz, Englisch', async () => {
  const a = await dfApp(); const t = a.$("DYK.find(x => x[0] === 'dfx')"); ok(t && t[3] === 'dykDfx()', 'Hinweis dfx');
  a.page('settings'); a.w.dykDfx(); await a.tick(150); eq(a.$('pg'), null, 'zur Karte auf Heute');
  ok(/fx-dfx/.test(a.$('document.activeElement && (document.activeElement.closest("#fx-dfx") ? "fx-dfx" : document.activeElement.id)') || ''), 'Fokus in der Karte');
  ok(a.$("Object.keys(WN_DATA).some(v => WN_DATA[v].some(x => /Deine Fahrt/.test(x.de) && /Your ride/.test(x.en)))"), 'Neuigkeiten');
  ok(/Auswertung „Deine Fahrt“/.test(a.$('lglDs()')) && /dass die Auswertung wartet/.test(a.$('lglDs()')), 'Datenschutz');
  await a.en(); a.page(null); const e = dfCard(a); ok(/Your ride/.test(e) && /Yesterday/.test(e) && /What’s next:|What's next:/.test(e) && /Helpful/.test(e), 'Englisch: ' + e);
  a.noErrors();
  const b = await dfApp({}, {exe:false}); b.page('settings'); b.w.dykDfx(); await b.tick(150); eq(b.$('pg'), 'set-priv', 'ohne Fahrt: zu den Kennzahlen');
  b.noErrors();
});
