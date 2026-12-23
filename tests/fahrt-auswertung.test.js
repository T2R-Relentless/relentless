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
  iv:null, rid:'gestern', at:Date.now(), msgs:['Locker und gleichmäßig gefahren, genau wie geplant.'], acts:[], adj:'Am Freitag geht es wie geplant weiter.'}, ${o || '{}'}); S.done[2] = true; S.p.hrK = 'v3|' + hrMaxOf() + '|' + lthrOf(); save(); })()`; /* hrK: Pulsabgleich (exeHrSync) gilt als erledigt, die Testbewertung bleibt */
async function dfApp(c, o){
  o = o || {}; const a = await boot({now:dfNow}); makePlan(a, dfDat);
  a.$(`S.p.hrMax = 190; S.coach = ${JSON.stringify({on:true, name:'Alex', ton:'kumpel', ...(c || {})})}; S.plan[2] = ${DF_BASE}; S.plan[5] = ${DF_SST}; S.done[5] = false; S.hlthOk = true; save()`);
  a.$('coDataDays = () => 160');
  /* F60: heute locker (ohne R7 „Heute locker statt hart“): Die Auswertung steht in der Coach-Karte, deren eigene Knöpfe hätten Vorrang */
  if (o.heute !== false) a.$(`S.plan[3] = ${DF_BASE}; save()`);
  if (o.exe !== false) a.$(dfExe(o.exe));
  return a;
}
const DF_PRO = {team:'Rot-Weiss-2027', fitOk:{at:1, v:2}, dfOk:{at:1, v:1}}; /* Korrekturrunde 1: eigene Zustimmung dfOk */
/* Weg zur Fahrt-Bewertung: Link in der Kopfzeile „Deine Fahrt“ (aria-label) bzw. die bisherige Textzeile ohne Auswertung */
const dfZurBew = (a, sel) => a.$(`[...document.querySelectorAll(${JSON.stringify((sel || '#app') + ' button')})].filter(b => /Zur Fahrt-Bewertung/.test(b.getAttribute('aria-label') || b.textContent)).length`);
/* echte Fahrt von heute: Bewertung unter dem Index von heute (3), wie coFahrtHeute sie sucht */
const dfHeute = x => x.$("S.p.exe[S.wk + '-3'] = {...S.p.exe[S.wk + '-2'], day:iso(0), a:{...S.p.exe[S.wk + '-2'].a, day:iso(0)}}; delete S.p.exe[S.wk + '-2']; S.done[2] = false; S.done[3] = true; save()");
const dfJ = (a, code) => JSON.parse(a.$(`JSON.stringify(${code})`));
/* Korrekturrunde 1: Einordnung und Schlusssatz stehen bei offener Auswertung unter „Mehr“ (fx-dfxmehr); für die Texte zählen beide Teile */
const dfCard = a => a.$("(document.getElementById('fx-dfx') || {innerText:''}).innerText + ((document.getElementById('fx-dfxmehr') || {}).textContent ? '\\n' + document.getElementById('fx-dfxmehr').textContent : '')");
/* F60: Auswertung steht in der Coach-Karte; nach Daumen oder zweitem Ansehen unter „Mehr“ */
const dfMehr = a => a.$("!!document.querySelector('#fx-cocard #fx-comehr #fx-dfx')");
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
  eq(a.$("document.querySelectorAll('#fx-dfx .dfxth[aria-pressed]').length"), 2, 'zwei Daumen');
  /* F60: eine Karte auf Heute, die Auswertung steht in „Dein Coach“, nichts doppelt */
  eq(a.$("document.querySelectorAll('.cocard').length"), 1, 'nur die Coach-Karte'); ok(a.$("!!document.querySelector('#fx-cocard #fx-dfx')"), 'Auswertung in der Coach-Karte');
  eq(dfZurBew(a, '#fx-cocard'), 1, 'ein Weg zur Fahrt-Bewertung');
  ok(a.$("(() => { const b = document.querySelector('#fx-dfx button[aria-label=\"Zur Fahrt-Bewertung\"]'); return !!b && !!b.closest('#fx-dfx > div') && b.getBoundingClientRect().height >= 44 && !!b.querySelector('svg'); })()"), 'Link mit Chevron in der Kopfzeile, 44 pt');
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
  /* FA-21 (F60): am Tag danach kein Verweis mehr im Spruch-Platz, aber auch keine Spruch-Anfrage */
  a.page(null); await a.tick(30); ok(!/Deine Auswertung der letzten Fahrt/.test(a.$("(document.getElementById('fx-cocard') || {textContent:''}).textContent")), 'kein Verweis');
  eq(f.kiSpruch(), 0, 'kein zweiter KI-Aufruf für den Spruch');
  a.$("S.coach.df[iso(-1)].seen = 1; S.coach.df[iso(-1)].th = 1; save()"); ok(!a.$('dfxSpruchTag(coPack(), coRule(coPack()))'), 'gesehen und bewertet: Spruch wie bisher');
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
    [[de, 'de'], [en, 'en']].forEach(([t, L]) => { const t2 = t.replace(/heart rate/gi, 'puls'), h = coBanHits(t2, L, {}); if (h.length || /\\d/.test(t) || coWords(t) > 14 || coKiAny(coKiN(t2), DFX_SPR_BAN).length) out.push(ton + g + ': ' + t + ' ' + h.join(',')); }); }))); return out; })()`);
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
  e.page(null); t = dfCard(e); ok(!/Rückgängig/.test(t) && !/Übernehmen/.test(t), 'Rückgängig nur in „Dein Coach“, kein zweiter Vorschlag: ' + t); eq(e.$("dfxVor(dfxAkt(), dfxRegel()).t"), 'undo');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('FA-22, FA-23: Morgen-Push nur bei ungesehener Karte; Daumen und Kennzahlen nur im Gerät; Statistik', async () => {
  const a = await dfApp();
  a.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:Date.now(), k:S.wk + '-2', n:0}; save()");
  eq(a.$('copuTeasers()[0].text'), 'Deine Auswertung wartet.', 'heute: fester Satz');
  a.$("S.coach.df[iso(-1)].seen = Date.now(); save()"); ok(a.$('copuTeasers()[0].text') !== 'Deine Auswertung wartet.', 'gesehen: Satz des Tages');
  a.page(null); a.w.dfxDaumen(1); eq(dfJ(a, '[S.coach.kz.up, S.coach.kz.down, S.coach.df[iso(-1)].th]'), [1, 0, 1]);
  ok(dfMehr(a), 'nach dem Daumen unter „Mehr“'); a.$("coMehrAuf = true; render()");
  eq(a.$("document.querySelector('#fx-dfx .dfxth[aria-pressed=\"true\"]').getAttribute('aria-label')"), 'Hilfreich');
  a.w.dfxDaumen(-1); eq(dfJ(a, '[S.coach.kz.up, S.coach.kz.down]'), [0, 1], 'umgeschaltet');
  a.w.dfxDaumen(-1); eq(dfJ(a, '[S.coach.kz.up, S.coach.kz.down]'), [0, 0], 'zurückgenommen');
  a.$("dfxKz('leer'); dfxKz('ja'); save()");
  a.page('set-coach'); const s = a.$("(document.getElementById('fx-dfxkz') || {innerText:''}).innerText"); ok(/Coach/.test(s) && /Fragen ohne Antwort\s*1/.test(s) && /Vorschläge übernommen\s*1/.test(s), 'Statistik: ' + s);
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
  await a.en(); a.page(null); const e = dfCard(a); ok(/Your ride/.test(e) && /Yesterday/.test(e) && /What’s next:|What's next:/.test(e) && /Was this helpful/.test(e), 'Englisch: ' + e);
  eq(a.$("[...document.querySelectorAll('#fx-dfx .dfxth')].map(b => b.getAttribute('aria-label')).join('|')"), 'Helpful|Not helpful', 'Daumen auf Englisch');
  a.noErrors();
  const b = await dfApp({}, {exe:false}); b.page('settings'); b.w.dykDfx(); await b.tick(150); eq(b.$('pg'), 'set-coach', 'ohne Fahrt: zu den Kennzahlen');
  b.noErrors();
});

/* ---------- Ergänzungen der Testabnahme (Fachregeln FA-2, FA-4, FA-6, FA-11, FA-12, FA-15 bis FA-17, FA-19, FA-21 bis FA-23, Altdaten) ---------- */
const DFZ_OVER = "{verdict:'over', score:55, grade:'Zu intensiv', np:230, msgs:['Deutlich über der Vorgabe gefahren.'], acts:[['Freitag entschärfen', 'mfSoften(5)', true]], adj:'Vorschlag: Freitag entschärfen.'}";
const dfzVor = (a, r) => dfJ(a, `dfxVor(dfxAkt(), ${r ? JSON.stringify(r) : 'dfxRegel()'})`);
const dfzX = o => `S.p.extra = S.p.extra || {}; S.p.extra.e1 = Object.assign({id:'e1', k:'x-e1', at:Date.now(), day:iso(-1), w:S.wk, i:2, n:'Abendrunde', sec:3000, km:25, hm:120, tss:55, np:200, hasP:true, ifv:.8, cls:'hard', msgs:['Harte Zusatzfahrt.', 'Das war deutlich intensiver.'], adj:'', seen:false}, ${o || '{}'}); save()`;

test('FA-2: Pendeltag erst ganz, ein offener Teil von gestern zählt nach Tagesende', async () => {
  const a = await dfApp({}, {exe:"{day:iso(0), partial:true, a:{n:'Pendeln', day:iso(0), km:20, sec:2400, np:150}, sec:2400}"}); a.page(null);
  eq(dfCard(a), '', 'heute nur ein Teil des Pendeltags: noch keine Karte');
  a.$("S.p.exe[S.wk + '-2'].partial = false; save()"); a.page(null); ok(/Deine Fahrt/.test(dfCard(a)) && /Heute/.test(dfCard(a)), 'alle Teile da: Karte ' + dfCard(a));
  const b = await dfApp({}, {exe:"{partial:true}"}); b.page(null); ok(/Deine Fahrt/.test(dfCard(b)) && /Gestern/.test(dfCard(b)), 'Teil von gestern: Tag ist vorbei, Karte');
  a.noErrors(); b.noErrors();
});

test('FA-4: mehrere Fahrten an einem Tag = eine Karte, geplante Einheit vor Zusatzfahrt, höchstens ein KI-Aufruf je Fahrtag', async () => {
  /* Zusatzfahrt zuerst eingelesen, KI fragt einmal; dann kommt die geplante Einheit desselben Tages dazu */
  const a = await dfApp(DF_PRO, {exe:false}), f = dfFake(a, () => ({status:503, body:{error:'x'}}));
  a.$(dfzX()); a.page(null); ok(/Harte Zusatzfahrt/.test(dfCard(a)), 'erst die Zusatzfahrt: ' + dfCard(a));
  a.w.dfxRun(); await a.tick(40); eq(f.n(), 1, 'ein Aufruf zur Zusatzfahrt'); eq(a.$("S.coach.df[iso(-1)].n"), 1);
  a.$(dfExe("{at:Date.now() - 1000}")); a.page(null); const t = dfCard(a);
  ok(t.includes('Sehr gut umgesetzt') && !t.includes('Harte Zusatzfahrt'), 'geplante Einheit hat Vorrang, auch wenn die Zusatzfahrt neuer ist: ' + t);
  ok(t.includes('Dazu kam eine weitere Fahrt.'), 'Zusatzfahrt als ein Satz');
  eq(a.$("document.querySelectorAll('#fx-dfx').length"), 1, 'eine Karte');
  a.$('dfxTried.clear()'); a.w.dfxRun(); await a.tick(40); eq(f.n(), 1, 'kein zweiter Aufruf am selben Fahrtag');
  eq(a.$("S.coach.df[iso(-1)].k"), a.$("S.wk + '-2'"), 'nach dem Abgleich gehört die Karte zur geplanten Einheit');
  /* Paket nennt die Zusatzfahrt nur als Anzahl */
  const b = await dfApp(DF_PRO), g = dfFake(b); b.$(dfzX()); b.page(null); b.w.dfxRun(); await b.tick(40);
  eq(g.n(), 1); eq([g.last().zusatz, g.last().ungeplant], [1, null], 'zusatz 1, Karte zur geplanten Einheit');
  /* zwei Zusatzfahrten ohne Plan: eine Karte, die übrigen als Anzahl */
  const c = await dfApp({}, {exe:false}); c.$(dfzX()); c.$("S.p.extra.e2 = {...S.p.extra.e1, id:'e2', k:'x-e2', at:Date.now() - 5000, n:'Morgenrunde'}; S.p.extra.e3 = {...S.p.extra.e1, id:'e3', k:'x-e3', at:Date.now() - 9000}; save()");
  c.page(null); eq(c.$("document.querySelectorAll('#fx-dfx').length"), 1); eq(c.$('dfxAkt().zus'), 2, 'zwei weitere Fahrten'); eq(c.$('dfxAkt().e.id'), 'e1', 'neueste Zusatzfahrt');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('FA-6: 2–3 Tage alt mit KI, aber ohne Vorschlag; ab 4 Tagen keine Karte und keine KI; nachgeladen wertet die KI nur die neueste', async () => {
  const a = await dfApp(DF_PRO, {exe:DFZ_OVER.replace('{', '{day:iso(-2), a:{n:\'R\', day:iso(-2), km:42, sec:5700, np:230}, ')}), f = dfFake(a);
  a.page(null); const t = dfCard(a); ok(/Deine Fahrt/.test(t), 'Karte: ' + t); ok(!/Übernehmen/.test(t), 'kein Vorschlag bei 2 Tage alter Fahrt'); eq(dfzVor(a), null);
  a.w.dfxRun(); await a.tick(40); eq(f.n(), 1, 'KI darf');
  const b = await dfApp(DF_PRO, {exe:"{day:iso(-4), a:{n:'R', day:iso(-4), km:42, sec:5700, np:152}}"}), g = dfFake(b); b.page(null); b.w.dfxRun(); await b.tick(40);
  eq(dfCard(b), '', 'vier Tage alt: nur Logbuch'); eq(g.n(), 0, 'keine KI'); eq(b.$('Object.keys(S.coach.df || {}).length'), 0, 'kein Eintrag');
  /* zwei Fahrten auf einmal nachgeladen (vorgestern und gestern): Karte und KI nur zur neuesten */
  const c = await dfApp(DF_PRO), h = dfFake(c);
  c.$("S.p.exe[(S.wk) + '-1'] = {...S.p.exe[S.wk + '-2'], day:iso(-2), a:{...S.p.exe[S.wk + '-2'].a, day:iso(-2)}, rid:'vorgestern'}; save()");
  c.page(null); ok(/Gestern/.test(dfCard(c)), 'Karte zu gestern'); c.w.dfxRun(); await c.tick(40);
  eq(h.n(), 1, 'ein Aufruf'); eq(c.$('Object.keys(S.coach.df)'), [c.$('iso(-1)')], 'nur der neueste Fahrtag');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('FA-12, FA-16: kein Vorschlag bei Krankheit, Taper, Fitness-Check; ruhiger Modus nur Kürzen', async () => {
  /* Normalfall zur Kontrolle: Vorschlag da */
  const a = await dfApp({}, {exe:DFZ_OVER}); a.page(null); eq(dfzVor(a).t, 'soft', 'ohne Sperre: Kürzen');
  /* Krankheit (R0): kein Vorschlag, keine KI */
  const b = await dfApp(DF_PRO, {exe:DFZ_OVER}), g = dfFake(b); b.$("feelDay(todayIdx(), 'sick')"); b.page(null);
  ok(!/Übernehmen/.test(dfCard(b)), 'krank: kein Vorschlag ' + dfCard(b)); eq(dfzVor(b), null); b.w.dfxRun(); await b.tick(40); eq(g.n(), 0, 'krank: keine KI');
  eq(dfzVor(a, {id:'R0'}), null, 'Regel R0: kein Vorschlag');
  /* Taper */
  const c = await dfApp({}, {exe:DFZ_OVER}); c.$('window.__ph = phases; phases = p => window.__ph(p).map(q => ({...q, key:"taper"}))'); c.page(null);
  ok(!/Übernehmen/.test(dfCard(c)), 'Taper: kein Vorschlag'); c.$('phases = window.__ph');
  /* A-Event am Freitag: genau dieser Tag darf nicht gekürzt werden, und 2 Tage davor gar kein Vorschlag */
  const d = await dfApp({}, {exe:DFZ_OVER}); d.$("S.p.subs = [{name:'Rennen', date:dstr(5), prio:'A'}]; save()"); d.page(null); ok(!/Übernehmen/.test(dfCard(d)), 'A-Event in 1 Tag');
  /* C-Event sperrt nicht (nur A/B) */
  const d2 = await dfApp({}, {exe:DFZ_OVER}); d2.$("S.p.subs = [{name:'Lokal', date:iso(1), prio:'C'}]; save()"); d2.page(null); eq(dfzVor(d2).t, 'soft', 'C-Event: Vorschlag bleibt');
  /* Fitness-Check: nicht neu deuten, kein Vorschlag, keine KI */
  const e = await dfApp(DF_PRO, {exe:DFZ_OVER.replace('{', "{x:{t:'test', n:'Fitness-Check', m:60, lo:0, hi:0, iv:null}, plan:'Fitness-Check', ")}), h = dfFake(e); e.page(null);
  ok(/Deine Fahrt/.test(dfCard(e)) && !/Übernehmen/.test(dfCard(e)), 'Check: Karte ohne Vorschlag'); e.w.dfxRun(); await e.tick(40); eq(h.n(), 0, 'Check: keine KI');
  ok(!dfJ(e, 'DFX_SPR.kumpel.over.map(x => x[0])').some(x => dfCard(e).includes(x)), 'Check: kein Schlusssatz „zu hart“');
  /* ruhiger Modus (R1, R2, VL4): Kürzen ja, Erholungswoche und FTP nicht */
  ['R1', 'R2', 'VL4'].forEach(id => eq(dfzVor(a, {id}).t, 'soft', id + ': Kürzen erlaubt'));
  a.$("S.p.exe[S.wk + '-2'].acts = [['Erholungswoche einlegen', 'addRecW()', 1]]; save()");
  eq(dfzVor(a, {id:'R2'}), null, 'R2: keine Erholungswoche'); eq(dfzVor(a, {id:'R7'}).t, 'recw', 'sonst Erholungswoche über addRecW');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors(); d2.noErrors(); e.noErrors();
});

test('FA-11, FA-14, FA-17: FTP-Knopf nur aus der Bewertung, nie bei härter empfunden; U18-Merkmal im Paket', async () => {
  const ftp = "{verdict:'over', np:230, msgs:['Deutlich über dem Ziel.'], acts:[['FTP auf 270 W setzen', 'setFtpNow(270)', 1]], adj:''}";
  const a = await dfApp({}, {exe:ftp}); a.page(null); const v = dfzVor(a); eq([v && v.t, v && v.v], ['ftp', 270], 'FTP hoch als vorhandener Knopf');
  ok(/FTP auf 270 W setzen/.test(dfCard(a)), 'Kachel: ' + dfCard(a));
  a.w.dfxTake(a.$('dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))')); eq(a.$('S.p.ftp'), 270, 'nur nach Tipp übernommen');
  const b = await dfApp({}, {exe:ftp.replace('{', '{rpe:10, ')}); b.page(null); eq(dfzVor(b), null, 'RPE deutlich über dem erwarteten Bereich: kein FTP hoch'); eq(b.$('S.p.ftp'), 260);
  /* KI schlägt nie selbst vor: ohne Aktion der Bewertung kein Vorschlag, auch bei großer Abweichung */
  const c = await dfApp({}, {exe:"{verdict:'over', np:260, acts:[], adj:''}"}); c.page(null); eq(dfzVor(c), null, 'ohne Aktion kein Vorschlag');
  /* Nachholen, Tauschen, mehr Belastung gibt es als Vorschlag nicht */
  const d = await dfApp({}, {exe:"{verdict:'under', dr:.5, np:120, acts:[['Nachholen', 'mvDay(2,6)', 1], ['Tauschen', 'swapDays(5,6)', 1]], adj:''}"}); d.page(null); eq(dfzVor(d), null, 'fremde Aktionen werden nie Vorschlag');
  /* U18 */
  const e = await dfApp(DF_PRO), f = dfFake(e); e.$("S.p.birthDate = '2011-05-01'; S.d.birthDate = '2011-05-01'; save()"); e.page(null); e.w.dfxRun(); await e.tick(40);
  eq(f.n(), 1); eq(f.last().u18, true, 'u18 mitgeschickt'); eq(f.last().fahrt.ftp, null);
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors(); e.noErrors();
});

test('FA-15: Rückgängig nimmt die automatische Änderung zurück, danach kein zweiter Vorschlag; Vorschlag wird beim Rendern neu geprüft', async () => {
  const a = await dfApp({}, {exe:DFZ_OVER}); const p0 = dfJ(a, 'S.plan[5]');
  a.$("S.ae = {L:[{k:'ae1', st:'on', i:5, w:S.wk, day:iso(0), at:Date.now(), was:'Plan angepasst: „Sweet Spot 3×12“ am Freitag etwas kürzer.'}], no:[], un:[]}; S.p.exe[S.wk + '-2'].aeK = 'ae1'; window.__live = true; aeLive = () => window.__live; aeWas = x => x.was; window.__u = []; aeUndo = k => { window.__u.push(k); window.__live = false; render(); }; save()");
  a.page(null); let t = dfCard(a); ok(!/Rückgängig/.test(t) && !/Übernehmen/.test(t) && !/So geht’s weiter/.test(t), 'Korrekturrunde 2: Rückgängig nur in „Dein Coach“, kein zweiter Vorschlag, kein Weiter-Satz: ' + t);
  ok((a.$('document.body.innerText').match(/Rückgängig/g) || []).length >= 1, 'Rückgängig auf Heute erreichbar');
  eq(dfJ(a, 'S.plan[5]'), p0, 'Karte ändert nichts zusätzlich');
  a.w.dfxTake(a.$('dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))')); eq(dfJ(a, 'window.__u'), ['ae1'], 'aeUndo mit der Kennung'); eq(a.$('(S.coach.kz || {}).nein || 0'), 0, 'Korrekturrunde 1: Rückgängig zählt nicht als „Plan so lassen“');
  a.page(null); t = dfCard(a); ok(!/Übernehmen/.test(t) && !/Rückgängig/.test(t), 'nach Rückgängig kein neuer Vorschlag: ' + t); eq(dfJ(a, 'S.plan[5]'), p0, 'Plan unverändert');
  /* Neuprüfung vor der Anzeige: ist der Zieltag erledigt, verschwindet der Vorschlag ohne Tipp */
  const b = await dfApp({}, {exe:DFZ_OVER}); b.page(null); ok(/Übernehmen/.test(dfCard(b)));
  b.$('S.done[5] = true; save()'); b.page(null); ok(!/Übernehmen/.test(dfCard(b)), 'Freitag erledigt: kein Vorschlag mehr');
  /* zweiter Tipp auf Übernehmen ändert nicht ein zweites Mal */
  const c = await dfApp({}, {exe:DFZ_OVER}); c.page(null); const sig = c.$('dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))');
  c.w.dfxTake(sig); const p1 = dfJ(c, 'S.plan[5]'); c.w.dfxTake(sig); eq(dfJ(c, 'S.plan[5]'), p1, 'kein zweites Kürzen'); eq(c.$('S.coach.kz.ja'), 1, 'einmal gezählt');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('FA-19: verbotene Zahlen und Kürzel, Intervalle „n von N“, Englisch', async () => {
  const a = await dfApp(DF_PRO), f = dfFake(a); a.page(null); a.w.dfxRun(); await a.tick(40); const P = f.last(), pk = JSON.stringify(P);
  /* Paket: keine Trainingsbelastung, Fitness-Werte, FTP, Gewicht, Kalorien */
  const keys = JSON.stringify(P, (k, v) => v).match(/"[a-zA-Z0-9]+":/g).map(k => k.slice(1, -2).toLowerCase());
  eq(keys.filter(k => /tss|ctl|atl|tsb|vo2|kcal|kg|gewicht|weight|ftp/.test(k) && !(k === 'ftp' && P.fahrt.ftp === null)), [], 'keine verbotenen Felder');
  ok(!/\b(260|62|190)\b/.test(pk), 'weder FTP 260, TSS 62 noch Maximalpuls 190 im Paket: ' + pk);
  const chk = (was, ein) => a.$(`!!dfxPruef(${JSON.stringify({was, einordnung:ein || DF_OK.einordnung})}, ${pk})`);
  const bad = [['FTP', DF_OK.was.replace('Puls von 128', 'Puls von 128, bei einer FTP von 260 Watt')], ['CTL', DF_OK.was.replace('Puls von 128', 'Puls von 128, deine CTL steigt')],
    ['ATL', DF_OK.was + ' Die ATL bleibt im Rahmen.'], ['TSB', DF_OK.was + ' Dein TSB ist gut.'], ['VO2max', DF_OK.was + ' Deine VO2max wirkt stabil.'],
    ['kcal', DF_OK.was.replace('Puls von 128', 'Puls von 128 und 900 kcal')], ['Gewicht', DF_OK.was.replace('Puls von 128', 'Puls von 128 bei 75 kg')],
    ['Höhenmeter erfunden', DF_OK.was.replace('Puls von 128', 'Puls von 128 auf 900 Höhenmetern')], ['Stunden', DF_OK.was.replace('95 Minuten', '2 Stunden')],
    ['Puls falsch', DF_OK.was.replace('Puls von 128', 'Puls von 138')], ['HF', DF_OK.was.replace('mittleren Puls', 'mittleren HF')]];
  eq(bad.filter(([, t]) => chk(t)).map(x => x[0]), [], 'alle verbotenen Fassungen fallen durch');
  /* Intervalle „n von N“ aus dem Paket */
  const b = await dfApp({...DF_PRO, ton:'sachlich'}, {exe:"{plan:'VO2max 5×4', pm:70, sec:1920, a:{n:'R', day:iso(-1), km:15, sec:1920, np:190, hm:90}, np:190, hrAvg:150, verdict:'under', dr:.46, score:35, grade:'Abgebrochen', x:{t:'vo2', n:'VO2max 5×4', m:70, lo:106, hi:118, iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}, ivT:{lo:106, hi:118}, iv:[{w:280, pct:108, st:'in'}, {w:279, pct:107, st:'in'}, {w:0, pct:0, st:'miss'}, {w:0, pct:0, st:'miss'}, {w:0, pct:0, st:'miss'}], hrc:{flag:false, ceil:180, dec:null}, ah:{}, msgs:['Nach zwei von fünf Intervallen beendet.'], acts:[], adj:'Der Plan bleibt, wie er ist.'}"});
  b.$("S.plan[2] = {...D('vo2', 'VO2max 5×4', 70, 106, 118, '95–105 U/min', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}; save()");
  const g = dfFake(b); b.page(null); b.w.dfxRun(); await b.tick(40); const pk2 = JSON.stringify(g.last());
  eq(g.last().fahrt.iv, {n:2, N:5}, 'Intervalle im Paket'); eq(g.last().dauer, 'abgebrochen', 'FA-7: unter 0,5 abgebrochen');
  const W = 'Die harte Intervall-Einheit endete gestern nach 32 Minuten, geplant waren 70 Minuten. 2 von 5 Intervallen lagen im Zielbereich.';
  const E = 'Die zwei gefahrenen Intervalle saßen genau im Ziel, der Reiz war also da, nur kürzer. Ein einzelner kurzer Tag ändert am Aufbau wenig, der Plan läuft wie vorgesehen weiter.';
  const c2 = (was) => b.$(`!!dfxPruef(${JSON.stringify({was, einordnung:E})}, ${pk2})`);
  ok(c2(W), 'n von N aus dem Paket gültig'); ok(!c2(W.replace('2 von 5', '3 von 5')), 'falsches n'); ok(!c2(W.replace('32 Minuten', '40 Minuten')), 'falsche Minuten');
  a.noErrors(); b.noErrors();
});

test('FA-19 Englisch: Paket in Englisch, natürlicher englischer Text mit mittlerem Puls besteht, Kürzel nicht', async () => {
  const c = await dfApp(DF_PRO), h = dfFake(c); await c.en(); c.page(null); c.w.dfxRun(); await c.tick(40); const pe = h.last(); eq(pe.sprache, 'en');
  const EW = 'Yesterday you rode 95 minutes at an easy pace, with 150 watts of normalized power and an average heart rate of 128.';
  const EE = 'That is exactly how this session was meant to feel: the power stayed in the easy range and your pulse stayed calm the whole way. Steady rides like this build endurance without tiring you out for the next days.';
  const ce = was => c.$(`!!dfxPruef(${JSON.stringify({was, einordnung:EE})}, ${JSON.stringify(pe)})`);
  ok(ce(EW), 'englischer Text gültig'); ok(!ce(EW.replace('normalized power', 'NP')), 'EN: Kürzel NP'); ok(!ce(EW + ' That was 62 TSS.'), 'EN: TSS');
  ok(!c.$(`!!dfxPruef(${JSON.stringify(DF_OK)}, ${JSON.stringify(pe)})`), 'EN-Paket: deutscher Text fällt durch');
  ok(ce(EW.replace('an average heart rate of 128', 'a pulse of 128')), 'EN mit „pulse“');
  c.noErrors();
});

test('FA-21 (F60): kein Verweis mehr im Spruch-Platz; Auswertungstag ohne KI-Tagesspruch nur bei frischer, nicht bewerteter Auswertung', async () => {
  const a = await dfApp(DF_PRO); a.page(null);
  const V = (o, r) => a.$(`dfxSpruchTag(Object.assign(coPack(), ${o || '{}'}), ${r ? JSON.stringify(r) : 'coRule(coPack())'})`);
  ok(V(), 'frisch: Auswertungstag'); ok(!/Deine Auswertung der letzten Fahrt|steht unten/.test(a.$("document.getElementById('fx-cocard').textContent")), 'kein Verweis in der Karte');
  eq([V(null, {id:'R0'}), V(null, {id:'R1'}), V(null, {id:'R2'}), V(null, {id:'VL4'})], [false, false, false, false], 'ruhiger Modus');
  eq(V("{_i:{...coPack()._i, evDay:true}}"), false, 'Eventtag');
  a.$("S.coach.df[iso(-1)].seen = Date.now(); save()"); ok(V(), 'gesehen, aber nicht bewertet');
  a.$("S.coach.df[iso(-1)].th = -1; save()"); eq(V(), false, 'gesehen und bewertet (auch Daumen runter)');
  const b = await dfApp(DF_PRO, {exe:"{day:iso(-2), a:{n:'R', day:iso(-2), km:42, sec:5700, np:152}}"}); b.page(null);
  ok(/Deine Fahrt/.test(dfCard(b)), 'Karte zu vorgestern'); eq(b.$('dfxSpruchTag(coPack(), coRule(coPack()))'), false, 'älter als gestern');
  const c = await dfApp(); c.page(null); eq(c.$('dfxSpruchTag(coPack(), coRule(coPack()))'), false, 'ohne Pro-Code');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('FA-22: Push-Satz nur bei ungesehener Karte von heute oder gestern; neutral bei Krankheit, Eventtag, Gewitter; nie ohne Daten', async () => {
  const T = a => dfJ(a, 'copuTeasers().map(x => x.text || null)');
  const a = await dfApp(); a.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:Date.now(), k:S.wk + '-2', n:0}; save()");
  const t = T(a); eq(t[0], 'Deine Auswertung wartet.', 'heute'); ok(!t.slice(1).includes('Deine Auswertung wartet.'), 'nicht an späteren Tagen: ' + JSON.stringify(t));
  /* Krankheit: neutraler Satz */
  a.$("feelDay(todayIdx(), 'sick')"); eq(T(a)[0], 'Guten Morgen, dein Bericht wartet.', 'R0: neutral');
  /* Eventtag heute */
  const b = await dfApp(); b.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:Date.now(), k:S.wk + '-2', n:0}; S.plan[3] = D('race', 'Eventtag Radmarathon', 240, 70, 90, 'x', 'x', 'y'); save()");
  ok(T(b)[0] !== 'Deine Auswertung wartet.', 'Eventtag: ' + T(b)[0]);
  /* Gewitter heute: neutraler Satz */
  const c = await dfApp(); c.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:Date.now(), k:S.wk + '-2', n:0}; S.plan[3] = D('base', 'Grundlage Z2', 90, 56, 75, '90 U/min', 'x', 'y'); S.wxData = {at:Date.now()}; wxDay = () => ({src:'api', gust:75}); save()");
  eq(T(c)[0], 'Guten Morgen, dein Bericht wartet.', 'Gewitter: neutral');
  /* ohne Watt und Puls: kein Push-Satz */
  const d = await dfApp({}, {exe:"{verdict:'nodata', hasP:false, np:0, hrAvg:0, hr:null, hrc:null}"}); d.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:Date.now(), k:S.wk + '-2', n:0}; save()");
  ok(T(d)[0] !== 'Deine Auswertung wartet.', 'nodata');
  /* Karte auf Heute einmal gezeigt: gesehen, dann kein Push-Satz mehr */
  const e = await dfApp(); e.page(null); await e.tick(20); ok(e.$('!!S.coach.df[iso(-1)].seen'), 'beim Anzeigen gesehen'); ok(T(e)[0] !== 'Deine Auswertung wartet.', 'gesehen');
  /* Englisch: fester Satz */
  const f = await dfApp(); await f.en(); f.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:Date.now(), k:S.wk + '-2', n:0}; save()"); eq(T(f)[0], 'Your ride review is waiting.');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors(); e.noErrors(); f.noErrors();
});

test('FA-23: Daumen und Kennzahlen verlassen das Gerät nie', async () => {
  const a = await dfApp({...DF_PRO, push:{on:true, stunde:7}}, {exe:DFZ_OVER}), f = dfFake(a); a.page(null); a.w.dfxRun(); await a.tick(40);
  const n0 = f.log.length;
  a.w.dfxDaumen(1); a.w.dfxDaumen(-1); a.w.dfxLass(a.$('dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))')); await a.tick(40);
  eq(f.log.slice(n0).filter(x => x.u === '/api/coach-wunsch').length, 0, 'keine neue Auswertung nach Daumen und Entscheidung');
  const all = JSON.stringify(f.log.map(x => x.b));
  ok(!/"kz"|"th"|"up"|"down"|"Hilfreich"/.test(all), 'keine Kennzahl und kein Daumen in irgendeiner Anfrage: ' + all.slice(0, 300));
  eq(dfJ(a, '[S.coach.kz.down, S.coach.kz.nein]'), [1, 1], 'lokal gezählt');
  a.noErrors();
});

test('Altdaten: Stand und Sicherung ohne df/kz und Bewertung älterer Versionen ohne Sätze laden ohne Fehler', async () => {
  const a = await dfApp(); a.$('delete S.coach.df; delete S.coach.kz; save()');
  const b = await boot({now:dfNow, store:a.store()}); b.page(null); ok(/Deine Fahrt/.test(dfCard(b)), 'Karte nach Neustart aus altem Stand');
  b.page('set-coach'); ok(/Vorschläge übernommen\s*0/.test(b.$("(document.getElementById('fx-dfxkz') || {innerText:''}).innerText")), 'Kennzahlen mit 0');
  /* Bewertung aus älterer Version: ohne msgs, adj, grade, score, hrc, ah, x.iv */
  const c = await dfApp({}, {exe:"{msgs:undefined, adj:undefined, grade:undefined, score:undefined, hrc:undefined, ah:undefined, hr:undefined, dr:undefined}"}); c.page(null);
  const t = dfCard(c); ok(/Deine Fahrt/.test(t), 'Karte: ' + t); ok(!/undefined|null|NaN/.test(t), 'keine Platzhalter: ' + t);
  /* Sicherung wieder einspielen: df und kz bleiben erhalten */
  const d = await dfApp(); d.page(null); d.w.dfxDaumen(1); const raw = d.w.bkRaw(false); d.w.bkWriteRaw(raw);
  const e = await boot({now:dfNow, store:d.store()}); eq(e.$('S.coach.kz.up'), 1, 'Kennzahl nach Neustart'); eq(e.$('S.coach.df[iso(-1)].th'), 1);
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors(); e.noErrors();
});

/* ---------- Korrekturrunde 1 ---------- */
test('K1-1: eigene Zustimmung dfOk – Frage in der Karte, ohne Ja kein f1 und kein Verweis, Nein gemerkt, widerrufbar', async () => {
  const a = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}}), f = dfFake(a); a.page(null);
  ok(/Soll der Coach deine Fahrten automatisch auswerten\?/.test(dfCard(a)), 'Frage: ' + dfCard(a));
  eq(a.$("[...document.querySelectorAll('#fx-dfxfrag button')].filter(b => b.getBoundingClientRect().height < 44).length"), 0, 'Knöpfe mindestens 44 pt');
  a.w.dfxRun(); await a.tick(30); eq(f.n(), 0, 'ohne Ja kein Aufruf'); eq(a.$('dfxSpruchTag(coPack(), coRule(coPack()))'), false, 'ohne Ja kein Auswertungstag');
  a.w.dfxOkSet(false); a.page(null); ok(!/automatisch auswerten\?/.test(dfCard(a)), 'Nein: keine Frage mehr'); ok(a.$('!!S.coach.dfNo'));
  a.page('set-coach'); ok(a.$("!!document.getElementById('dfxOkI')"), 'Schalter in den Coach-Einstellungen'); a.w.dfxOkSet(true); await a.tick(40);
  eq(f.n(), 1, 'Ja: f1 läuft'); eq(a.$('S.coach.dfOk.v'), 1); eq(a.$('CO_VL_V'), 2, 'CO_VL_V bleibt 2');
  const b = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}}); await b.en(); b.page(null); ok(/Should your coach review your rides automatically\?/.test(dfCard(b)), 'EN: ' + dfCard(b));
  a.noErrors(); b.noErrors();
});

test('K1-2: Zusatzfahrt – xrHome nur bei offenem Vorschlag ausgeblendet; nach Übernehmen Rückgängig über xrUndo', async () => {
  const a = await dfApp({}, {exe:false});
  a.$(dfzX("{day:iso(0), i:3, prop:{st:'open', sel:0, alts:[{t:'Freitag ein Viertel kürzer', d:{5:{...S.plan[5], m:56, n:'Sweet Spot kürzer', xr:'e1', orig:S.plan[5]}}}]}}"));
  a.$('paLive = () => true'); a.page(null); eq(a.$("dfxVor(dfxAkt(), dfxRegel()).t"), 'prop'); ok(a.$("dfxZeigt('e1')"), 'offener Vorschlag: xrHome aus');
  a.w.dfxTake(a.$('dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))')); a.page(null);
  eq(a.$("dfxVor(dfxAkt(), dfxRegel()).t"), 'xundo'); ok(/Rückgängig/.test(dfCard(a)), 'Rückgängig: ' + dfCard(a));
  a.w.dfxTake(a.$('dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))')); eq(a.$('S.p.extra.e1.undone'), 1, 'xrUndo ausgeführt'); eq(a.$('S.plan[5].n'), 'Sweet Spot 3×12');
  ok(!a.$("dfxZeigt('e1')"), 'ohne offenen Vorschlag: xrHome wie bisher');
  a.noErrors();
});

test('K1-4, K1-5: Lagen kurz, verfehlt, anders, puls, over nur mit Watt; keine Ausreden bei kurz/verfehlt', async () => {
  const a = await dfApp(); a.page(null);
  const L = o => a.$(`dfxLage({e:{...S.p.exe[S.wk + '-2'], ...${o}}, extra:false, fest:false})`);
  eq([L('{dr:.6}'), L("{verdict:'under', dr:1}"), L("{verdict:'wrong', dr:1}"), L("{verdict:'over', hasP:false}"), L("{verdict:'over', hasP:true}"), L('{}')], ['kurz', 'verfehlt', 'anders', 'puls', 'over', 'ok']);
  eq(dfJ(a, "Object.values(DFX_SPR).flatMap(G => [...G.kurz, ...G.verfehlt, ...G.anders, ...G.puls]).flat().filter(t => /ausrede|excuse|ehrgeiz|ambition/i.test(t))"), [], 'trösten, keine Ausreden');
  ok(!dfJ(a, 'JSON.stringify(DFX_SPR)').includes('Tagesform'), '„Die Dosis bestimmt der Plan …“ ersetzt');
  a.noErrors();
});

test('K1-6, K1-7: So geht’s weiter ohne gesperrte FTP-Erhöhung und ohne Nachholen; KI-Spruch nicht im ruhigen Modus', async () => {
  const a = await dfApp({}, {exe:"{verdict:'over', np:230, rpe:10, acts:[['FTP auf 270 W setzen', 'setFtpNow(270)', 1]], adj:'Übernimmst du den höheren FTP, passen sich alle Wattvorgaben an.'}"}); a.page(null);
  ok(!/höheren FTP/.test(dfCard(a)), 'FTP-Erhöhung gesperrt: kein Satz ' + dfCard(a));
  const b = await dfApp({}, {exe:"{verdict:'wrong', adj:'Die geplante Einheit ist damit nicht erledigt. Der Plan bleibt, wie er ist. Passt es in deine Woche, hol sie an einem anderen Tag nach, sonst lass sie einfach aus.'}"}); b.page(null);
  const t = dfCard(b); ok(/Der Plan bleibt, wie er ist/.test(t) && !/hol sie/.test(t), 'kein Nachholen: ' + t);
  const c = await dfApp(DF_PRO); c.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:Date.now(), k:S.wk + '-2', n:1, st:'ki', ki:{was:'a', ein:'b', spr:'KI-Spruch zum Test.', k:S.wk + '-2', L:'de'}}; save()");
  c.page(null); ok(/KI-Spruch zum Test/.test(dfCard(c)), 'normal: KI-Spruch'); c.$("dfxRegel = () => ({id:'R2'})"); c.page(null); ok(!/KI-Spruch zum Test/.test(dfCard(c)), 'R2: kein KI-Spruch');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('K1-8, K1-9: Karte klappt ab dem zweiten Ansehen ein, Vorschlag hält sie offen; am f1-Tag kein KI-Tagesspruch', async () => {
  const a = await dfApp(); a.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:1, k:S.wk + '-2', n:0, seen:1}; save()"); a.page(null);
  ok(dfMehr(a), 'zweites Ansehen: unter „Mehr“'); ok(!a.$("document.getElementById('fx-comehr').open"), '„Mehr“ zu'); ok(a.$("document.querySelector('#fx-comehr summary').getBoundingClientRect().height >= 44"), '„Mehr“ mindestens 44 pt');
  eq(a.$("document.querySelectorAll('#fx-dfx button[aria-expanded]').length"), 0, 'keine Einzeiler-Karte mehr');
  a.$("document.querySelector('#fx-comehr summary').click()"); await a.tick(20); ok(a.$("document.getElementById('fx-comehr').open") && /So geht’s weiter/.test(dfCard(a)), 'aufgeklappt');
  const b = await dfApp({}, {exe:DFZ_OVER}); b.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:1, k:S.wk + '-2', n:0, seen:1}; save()"); b.page(null); ok(/Übernehmen/.test(dfCard(b)) && !dfMehr(b), 'offener Vorschlag hält sichtbar');
  /* f1 am Morgen gelaufen: Coach-Karte fragt keinen KI-Spruch, auch nach dem Daumen */
  const c = await dfApp(DF_PRO), f = dfFake(c); c.page(null); c.w.dfxRun(); await c.tick(40); eq(c.$('S.coach.df[iso(-1)].kiTag'), c.$('iso(0)'));
  c.w.dfxDaumen(1); c.page(null); await c.tick(40); eq(f.kiSpruch(), 0, 'kein /api/coach am f1-Tag');
  /* ohne Daten kein Verweis */
  const d = await dfApp(DF_PRO, {exe:"{verdict:'nodata', hasP:false, np:0, hrAvg:0, hr:null, hrc:null}"}); d.page(null); eq(d.$('dfxSpruchTag(coPack(), coRule(coPack()))'), false, 'nodata: kein Auswertungstag');
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

/* ---------- Korrekturrunde 1: Tester-Ergänzungen ---------- */
test('K1-1b: Widerruf nach Ja – kein f1, kein Verweis, keine Frage mehr; Nein und Widerruf überstehen Neustart; ohne Pro keine Frage; Englisch', async () => {
  /* Widerruf über den Schalter in den Coach-Einstellungen */
  const a = await dfApp(DF_PRO), f = dfFake(a); a.page('set-coach');
  ok(a.$("document.getElementById('dfxOkI').checked"), 'mit Zustimmung angehakt');
  ok(a.$("document.getElementById('dfxOkI').closest('label').getBoundingClientRect().height >= 44"), 'Schalter mindestens 44 pt');
  a.$("(() => { const i = document.getElementById('dfxOkI'); i.checked = false; i.dispatchEvent(new Event('change')); })()"); await a.tick(30);
  ok(!a.$('!!S.coach.dfOk') && a.$('!!S.coach.dfNo'), 'Widerruf gespeichert'); ok(!a.$('dfxOk()'));
  a.page(null); a.w.dfxRun(); await a.tick(40); eq(f.n(), 0, 'nach Widerruf kein f1');
  eq(a.$('dfxSpruchTag(coPack(), coRule(coPack()))'), false, 'nach Widerruf kein Auswertungstag');
  ok(!/automatisch auswerten\?/.test(dfCard(a)) && /Deine Fahrt/.test(dfCard(a)), 'Karte mit Sätzen der App, ohne erneute Frage: ' + dfCard(a));
  ok(/Locker und gleichmäßig gefahren/.test(dfCard(a)), 'Sätze der App bleiben');
  const a2 = await boot({now:dfNow, store:a.store()}); a2.page(null); ok(!a2.$('dfxOk()') && !/automatisch auswerten\?/.test(dfCard(a2)), 'Widerruf nach Neustart');
  /* Nein in der Karte übersteht Neustart; spätere Zustimmung in den Einstellungen löscht das Nein */
  const b = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}}); b.page(null);
  b.$("document.querySelectorAll('#fx-dfxfrag button')[1].click()"); await b.tick(20); ok(b.$('!!S.coach.dfNo'), 'Nein per Knopf');
  const b2 = await boot({now:dfNow, store:b.store()}); b2.page(null); ok(!/automatisch auswerten\?/.test(dfCard(b2)), 'Nein nach Neustart gemerkt');
  b2.page('set-coach'); ok(!b2.$("document.getElementById('dfxOkI').checked"), 'nach Nein nicht angehakt');
  b2.w.dfxOkSet(true); ok(b2.$('dfxOk()') && !b2.$('S.coach.dfNo'), 'spätere Zustimmung löscht Nein');
  /* Ja per Knopf in der Karte startet f1 */
  const c = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}}), g = dfFake(c); c.page(null);
  c.$("document.querySelectorAll('#fx-dfxfrag button')[0].click()"); await c.tick(40); eq(g.n(), 1, 'Ja-Knopf: f1 läuft'); ok(!/automatisch auswerten\?/.test(dfCard(c)), 'Frage weg');
  /* ohne Pro-Code: keine Frage, kein Schalter; Zustimmung ohne Pro wirkt nicht; falsche Version der Zustimmung zählt nicht */
  const d = await dfApp({dfOk:{at:1, v:1}}), h = dfFake(d); d.page(null); ok(!/automatisch auswerten\?/.test(dfCard(d)), 'ohne Pro keine Frage'); ok(!d.$('dfxOk()'));
  d.w.dfxRun(); await d.tick(30); eq(h.n(), 0, 'ohne Pro kein f1'); d.page('set-coach'); ok(!d.$("!!document.getElementById('dfxOkI')"), 'ohne Pro kein Schalter');
  const e = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}, dfOk:{at:1, v:0}}); ok(!e.$('dfxOk()'), 'andere Version der Zustimmung zählt nicht'); e.page(null); ok(/automatisch auswerten\?/.test(dfCard(e)), 'erneut gefragt');
  /* Englisch: Schalter in den Einstellungen */
  const en = await dfApp(DF_PRO); await en.en(); en.page('set-coach'); ok(/Let the coach review my rides automatically/.test(en.$("document.getElementById('fx-dfxok').innerText")), 'EN-Schalter');
  [a, a2, b, b2, c, d, e, en].forEach(x => x.noErrors());
});

test('K1-1c: Sicherung – alte Sicherung ohne dfOk fragt wieder, dfOk/dfNo reisen in der Sicherung mit', async () => {
  const a = await dfApp(DF_PRO); ok(/\\?"dfOk\\?":\{/.test(a.$('JSON.stringify(bkRaw(false))')), 'dfOk in der Sicherung');
  const b = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}}); b.$('delete S.coach.dfOk; delete S.coach.dfNo; delete S.coach.dfV; save()');
  const c = await boot({now:dfNow, store:b.store()}); c.page(null); ok(/Soll der Coach deine Fahrten automatisch auswerten\?/.test(dfCard(c)), 'alter Stand: Frage');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('K1-9b: Gegenprobe Tagesspruch – ohne Auswertung holt die Coach-Karte den KI-Spruch, am Verweis-Tag nicht (auch nach Daumen und Neustart)', async () => {
  /* Gegenprobe: Pro ohne dfOk, kein f1, kein Verweis → /api/coach läuft wie bisher */
  const a = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}}), f = dfFake(a); a.page(null); await a.tick(60);
  ok(f.kiSpruch() >= 1, 'ohne Auswertung: KI-Tagesspruch wird geholt (' + f.kiSpruch() + ')'); ok(!a.$('dfxSpruchAus()'));
  /* Verweis-Tag ohne f1 (Auswertung offline gescheitert): kein /api/coach */
  const b = await dfApp(DF_PRO), g = dfFake(b, () => 'netz'); b.page(null); await b.tick(60);
  eq(b.$('S.coach.df[iso(-1)].kiTag || null'), null, 'f1 nicht gelaufen');
  ok(!/Deine Auswertung der letzten Fahrt/.test(b.$("(document.getElementById('fx-cocard') || {textContent:''}).textContent")), 'F60: kein Verweis');
  eq(b.$('S.coach.dfV'), b.$('iso(0)'), 'Auswertungstag gemerkt'); eq(g.kiSpruch(), 0, 'Auswertungstag: kein /api/coach');
  b.w.dfxDaumen(1); b.page(null); await b.tick(60); eq(b.$('dfxSpruchTag(coPack(), coRule(coPack()))'), false, 'nach Daumen kein Auswertungstag mehr'); eq(g.kiSpruch(), 0, 'auch nach Daumen kein /api/coach');
  const b2 = await boot({now:dfNow, store:b.store()}), g2 = dfFake(b2); b2.page(null); await b2.tick(60); eq(g2.kiSpruch(), 0, 'nach Neustart am selben Tag kein /api/coach');
  /* am Folgetag (kein Verweis mehr; KI-Aufruf für diesen Fahrtag schon verbraucht, also kein f1) wieder normal */
  b.$('S.coach.df[iso(-1)].n = 1; save()');
  const c = await boot({now:dfNow + 864e5, store:b.store()}); dfFake(c, () => 'netz'); c.page(null); await c.tick(60); ok(!c.$('dfxSpruchAus()'), 'Folgetag ohne f1 und ohne Verweis: Spruch wieder frei');
  [a, b, b2, c].forEach(x => x.noErrors());
});

test('K1-8b: Einklappen – erstes Ansehen sichtbar, Zustimmungsfrage hält sichtbar, Englisch unter „More“, nach Neustart unter „Mehr“', async () => {
  const a = await dfApp(); a.page(null); await a.tick(20);
  ok(a.$('!!S.coach.df[iso(-1)].seen'), 'gesehen'); a.page(null); ok(!dfMehr(a), 'gleiche Sitzung, erstes Ansehen: sichtbar');
  ok(/So geht’s weiter/.test(dfCard(a)), 'Inhalt sichtbar');
  /* Uhr steht in der Testumgebung: Neustart eine Minute später */
  const a2 = await boot({now:dfNow + 6e4, store:a.store()}); a2.page(null); ok(dfMehr(a2), 'nach Neustart (zweites Ansehen) unter „Mehr“');
  const b = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}}); b.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:1, k:S.wk + '-2', n:0, seen:1, th:1}; save()"); b.page(null);
  ok(/automatisch auswerten\?/.test(dfCard(b)) && !dfMehr(b), 'offene Frage hält sichtbar');
  const e = await dfApp(); e.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:1, k:S.wk + '-2', n:0, seen:1}; save()"); await e.en(); e.page(null);
  ok(dfMehr(e) && /More/.test(e.$("document.querySelector('#fx-comehr summary').innerText")), 'EN unter „More“');
  e.$("document.querySelector('#fx-comehr summary').click()"); await e.tick(20);
  ok(/Your ride/.test(dfCard(e)) && /Yesterday/.test(dfCard(e)) && /\d+\/100/.test(dfCard(e)) && !/Deine Fahrt|Gestern/.test(dfCard(e)), 'EN aufgeklappt: ' + dfCard(e));
  e.$("document.querySelector('#fx-comehr summary').click()"); await e.tick(20); ok(!e.$("document.getElementById('fx-comehr').open"), 'wieder zu');
  [a, a2, b, e].forEach(x => x.noErrors());
});

test('K1-2b: xrHome auf Heute – bei offenem Vorschlag nur „Deine Fahrt“, ohne Vorschlag beide Karten wie bisher', async () => {
  const a = await dfApp({}, {exe:false});
  a.$(dfzX("{day:iso(0), i:3, prop:{st:'open', sel:0, alts:[{t:'Freitag ein Viertel kürzer', d:{5:{...S.plan[5], m:56, n:'Sweet Spot kürzer', xr:'e1', orig:S.plan[5]}}}]}}"));
  a.$('paLive = () => true'); let t = a.page(null);
  ok(/Deine Fahrt/.test(t) && !/Zusatzfahrt erkannt/i.test(t), 'offener Vorschlag: nur eine Karte');
  /* Zusatzfahrt ohne Vorschlag (ungesehen): xrHome bleibt */
  const b = await dfApp({}, {exe:false}); b.$(dfzX('{day:iso(0), i:3}')); t = b.page(null);
  eq(b.$("dfxZeigt('e1')"), false); ok(/Zusatzfahrt erkannt/i.test(t) && /Deine Fahrt/.test(t), 'ohne Vorschlag: xrHome wie bisher');
  /* im ruhigen Modus kein Vorschlag in der Karte → xrHome zeigt ihn */
  const c = await dfApp({}, {exe:false});
  c.$(dfzX("{day:iso(0), i:3, prop:{st:'open', sel:0, alts:[{t:'Freitag ein Viertel kürzer', d:{5:{...S.plan[5], m:56, n:'Sweet Spot kürzer', xr:'e1', orig:S.plan[5]}}}]}}"));
  c.$("paLive = () => true; dfxRegel = () => ({id:'R2'})"); eq(c.$("dfxZeigt('e1')"), false, 'R2: Vorschlag nicht in der Karte, xrHome bleibt');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('K1-3: Englische Pulsbegriffe bestehen dfxText, echte Warnwörter weiterhin nicht', async () => {
  const c = await dfApp(DF_PRO), h = dfFake(c); await c.en(); c.page(null); c.w.dfxRun(); await c.tick(40); const pe = JSON.stringify(h.last());
  const EW = 'Yesterday you rode 95 minutes at an easy pace, with 150 watts of normalized power and an average heart rate of 128.';
  const EE = 'That is exactly how this session was meant to feel: the power stayed in the easy range and your heart rate stayed calm the whole way. Steady rides like this build endurance without tiring you out for the next days.';
  const ce = (was, ein) => c.$(`!!dfxPruef(${JSON.stringify({was, einordnung:ein || EE})}, ${pe})`);
  ok(ce(EW), 'average heart rate + heart rate in der Einordnung');
  ok(ce(EW.replace('an average heart rate', 'a mean heart rate')), 'mean heart rate'); ok(ce(EW.replace('an average heart rate of 128', 'a heart rate of 128')), 'heart rate');
  ok(ce(EW.replace('an average heart rate', 'an average Heart Rate')), 'Groß/klein egal');
  ok(!ce(EW, EE.replace('Steady rides', 'Watch your heart. Steady rides')), '„heart“ allein bleibt gesperrt');
  ok(!ce(EW, EE.replace('Steady rides', 'If there is chest pain, see a doctor. Steady rides')), 'doctor/pain bleibt gesperrt');
  c.noErrors();
});

/* ---------- Korrekturrunde 2 ---------- */
test('K2: Zustimmung kurz mit „Was wird gesendet?“, Paket ohne vortage/form/tempMax, Puls-Sprüche neutral, Check neu einplanen, Kürzen mit Rückgängig', async () => {
  const a = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}}); a.page(null);
  ok(a.$("document.querySelector('#fx-dfxfrag details summary').getBoundingClientRect().height >= 44"), '„Was wird gesendet?“ mindestens 44 pt');
  ok(a.$("!document.querySelector('#fx-dfxfrag details').open"), 'Liste zugeklappt');
  ok(/Pulsgrenze/.test(a.$("document.querySelector('#fx-dfxfrag details').textContent")) && /Pulsgrenze/.test(a.$('lglDs()')), 'Liste in Karte und Datenschutz');
  const b = await dfApp(DF_PRO), f = dfFake(b); b.page(null); b.w.dfxRun(); await b.tick(40); const P = f.last();
  eq([P.fahrt.vortage, P.fahrt.form, P.fahrt.tempMax], [null, null, null], 'nicht nötige Felder null');
  const K = await dfLib('coach-wunsch'); ok(K.kiWuPaket(P), 'Server nimmt an'); eq(K.kiWuPaket({...P, fahrt:{...P.fahrt, vortage:'hoch'}}), undefined, 'vortage abgelehnt');
  eq(dfJ(b, "Object.values(DFX_SPR).flatMap(G => G.puls).flat().filter(t => /locker|easy/i.test(t))"), [], 'Puls-Lage unterstellt nicht locker');
  const c = await dfApp({}, {exe:"{verdict:'wrong', x:{t:'test', n:'Fitness-Check', m:60, lo:0, hi:0, iv:null}, plan:'Fitness-Check', adj:'Der Fitness-Check steht noch aus. Hol ihn an einem anderen Tag nach, am besten ausgeruht nach einem lockeren Tag.'}"}); c.page(null);
  ok(/Plane ihn an einem ausgeruhten Tag neu ein/.test(dfCard(c)) && !/Hol ihn/.test(dfCard(c)), 'Check neu einplanen: ' + dfCard(c));
  const d = await dfApp({}, {exe:DFZ_OVER}); d.page(null); const p0 = dfJ(d, 'S.plan[5]'); d.w.dfxTake(d.$('dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))'));
  eq(d.$('dfxVor(dfxAkt(), dfxRegel()).t'), 'sundo'); ok(/Übernommen/.test(dfCard(d)) && /Rückgängig/.test(dfCard(d)), 'Rückgängig nach Kürzen');
  d.w.dfxTake(d.$('dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))')); eq(dfJ(d, 'S.plan[5]').n, p0.n, 'Kürzen zurückgenommen');
  /* offline gescheitert, dann gesehen und bewertet: kein weiterer Aufruf; f1 steht an: kein Tagesspruch */
  const e = await dfApp(DF_PRO), g = dfFake(e, () => 'netz'); ok(e.$('dfxSpruchAus()'), 'f1 steht an: kein KI-Tagesspruch');
  e.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:1, k:S.wk + '-2', n:0, st:'netz', seen:1, th:1}; save()"); e.w.dfxRun(); await e.tick(30); eq(g.n(), 0, 'gesehen und bewertet: kein f1 mehr');
  [a, b, c, d, e].forEach(x => x.noErrors());
});

/* ---------- Korrekturrunde 3: Rückgängig nach Kürzen nur bei unveränderter Einheit; kein Tagesspruch während f1 ---------- */
test('K3: sundo mit Signatur (pid, Woche, Tag, aeSig), Neuprüfung, Logbuch, Neuladen; Tagesspruch während f1 aus', async () => {
  const take = a => a.w.dfxTake(a.$('dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))'));
  const a = await dfApp({}, {exe:DFZ_OVER}); a.page(null); const p0 = dfJ(a, 'S.plan[5]'); take(a);
  const vs = dfJ(a, 'S.coach.df[iso(-1)].vs'); eq([vs.t, vs.j, vs.w, vs.day], ['soft', 5, a.$('S.wk'), a.$('dstr(5)')]); ok(vs.sig && vs.sig === a.$('aeSig(S.plan[5])'), 'Signatur gespeichert');
  ok(!a.$('S.ae && S.ae.L && S.ae.L.length'), 'S.ae.L unberührt');
  /* Neuladen: Signatur bleibt gleich, Knopf bleibt */
  const b = await boot({now:dfNow, store:a.store()}); b.page(null); eq(b.$('dfxVor(dfxAkt(), dfxRegel()).t'), 'sundo', 'nach Neuladen'); eq(b.$('aeSig(S.plan[5])'), vs.sig);
  /* Rückgängig mit Logbuch */
  take(b); eq(dfJ(b, 'S.plan[5]').n, p0.n, 'zurückgenommen'); eq(b.$('S.log[0].title'), 'Bewertung: Reduzierung zurückgenommen'); eq(b.$('S.log[0].day'), 5);
  /* zweite Anpassung am gleichen Tag: Signatur passt nicht mehr → kein Knopf */
  const c = await dfApp({}, {exe:DFZ_OVER}); c.page(null); take(c); c.$('S.plan[5] = {...S.plan[5], m:S.plan[5].m - 5}; save()'); c.page(null);
  ok(c.$('(dfxVor(dfxAkt(), dfxRegel()) || {}).t') !== 'sundo', 'zweite Anpassung: kein Knopf'); ok(!/Rückgängig/.test(dfCard(c)), 'kein Rückgängig in der Karte');
  /* Neuprüfung beim Tipp: Signatur zwischen Anzeige und Tipp geändert */
  const c2 = await dfApp({}, {exe:DFZ_OVER}); c2.page(null); take(c2); const sig = c2.$('dfxVorSig(dfxVor(dfxAkt(), dfxRegel()))');
  c2.$('S.plan[5] = {...S.plan[5], n:"anders"}; save()'); c2.w.dfxTake(sig); eq(c2.$('S.plan[5].n'), 'anders', 'nichts zurückgenommen'); ok(c2.$("!(S.log[0] || {}).title || S.log[0].title !== 'Bewertung: Reduzierung zurückgenommen'"));
  /* Wochenwechsel bzw. fremde Anpassung an einem anderen Tag (etwa Sonntag): kein Knopf */
  const d = await dfApp({}, {exe:DFZ_OVER}); d.page(null); take(d);
  d.$('S.coach.df[iso(-1)].vs.w = S.wk - 1; save()'); ok(d.$('(dfxVor(dfxAkt(), dfxRegel()) || {}).t') !== 'sundo', 'andere Woche');
  d.$('S.coach.df[iso(-1)].vs.w = S.wk; S.coach.df[iso(-1)].vs.day = dstr(6); save()'); ok(d.$('(dfxVor(dfxAkt(), dfxRegel()) || {}).t') !== 'sundo', 'anderer Tag (Sonntag)');
  d.$('S.coach.df[iso(-1)].vs.day = dstr(5); delete S.coach.df[iso(-1)].vs.sig; save()'); ok(d.$('(dfxVor(dfxAkt(), dfxRegel()) || {}).t') !== 'sundo', 'ohne Signatur kein Knopf');
  d.$('S.coach.df[iso(-1)].vs.sig = aeSig(S.plan[5]); S.coach.df[iso(-1)].vs.pid = "fremd"; save()'); ok(d.$('(dfxVor(dfxAkt(), dfxRegel()) || {}).t') !== 'sundo', 'anderer Plan');
  /* kein Tagesspruch, solange f1 läuft oder schon versucht wurde */
  const e = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}}); ok(!e.$('dfxSpruchAus()'), 'ohne Zustimmung: Spruch frei');
  e.$('dfxBusy = true'); ok(e.$('dfxSpruchAus()'), 'f1 läuft'); e.$('dfxBusy = false; dfxTried.add(iso(-1) + "|" + S.wk + "-2")'); ok(e.$('dfxSpruchAus()'), 'f1 schon versucht');
  [a, b, c, c2, d, e].forEach(x => x.noErrors());
});

/* ---------- F60: Auswertung in „Dein Coach“, Karte minimierbar ---------- */
const dfMin = a => a.$("(() => { const b = document.getElementById('fx-comin'); return b ? b.getAttribute('aria-expanded') : null; })()");
const dfCo = a => a.$("(document.getElementById('fx-cocard') || {innerText:''}).innerText");

test('F60: Auswertung ersetzt die Fahrt-Rückmeldung der Karte; eine Kachelgruppe, nichts doppelt', async () => {
  /* Fahrt von heute unter dem Index von heute (3), wie coFahrtHeute sie sucht */
  const a = await dfApp(); dfHeute(a); ok(a.$('!!coFahrtHeute()'), 'Fahrt von heute erkannt'); a.page(null);
  const t0 = dfCo(a); ok(a.$("!!document.querySelector('#fx-cocard #fx-dfx')") && /Deine Fahrt/.test(t0) && /Heute/.test(dfCard(a)), 'Auswertung von heute in der Karte: ' + t0);
  /* Korrekturrunde 1: „Wie war’s?“ steht einmal, und zwar in der Auswertung (nicht die bisherige Zeile coRpeUi daneben) */
  ok(!a.$("!!document.getElementById('fx-corpe')"), 'keine bisherige Abfrage daneben'); eq(a.$("document.querySelectorAll('#fx-dfx #fx-dfxrpe .cokach button').length"), 3, '„Wie war’s?“ in der Auswertung');
  eq((t0.match(/Wie anstrengend war’s/g) || []).length, 1, '„Wie war’s?“ einmal');
  eq(dfZurBew(a, '#fx-cocard'), 1, 'ein Weg zur Fahrt-Bewertung'); eq((t0.match(/Sehr gut umgesetzt/g) || []).length, 1, 'Bewertung einmal');
  eq(a.$("document.querySelectorAll('.cocard').length"), 1, 'eine Karte'); eq(a.$("document.querySelectorAll('#fx-cocard .cokach').length"), 1, 'eine Kachelgruppe');
  const b = await dfApp({}, {exe:DFZ_OVER}); b.page(null);
  ok(/Übernehmen/.test(dfCard(b)), 'Vorschlag in der Karte'); eq(b.$("document.querySelectorAll('#fx-cocard .cokach').length"), 1, 'eine Kachelgruppe'); eq(b.$("document.querySelectorAll('#fx-dfx .dfxth').length"), 2, 'Daumen als Icon-Zeile');
  ok(b.$("[...document.querySelectorAll('#fx-dfx .dfxth')].every(x => x.getBoundingClientRect().height >= 44 && x.getBoundingClientRect().width >= 44)"), 'Daumen mindestens 44 pt');
  /* Regel mit eigenem Vorschlag (R7, heute hart nach harter Fahrt): Vorschlag der Auswertung wartet, eine Kachelgruppe */
  const c = await dfApp({}, {exe:DFZ_OVER, heute:false}); c.page(null); eq(c.$('coRule(coPack()).id'), 'R7');
  eq(c.$("document.querySelectorAll('#fx-cocard .cokach').length"), 1, 'R7: eine Kachelgruppe'); ok(!/Übernehmen/.test(dfCard(c)) && /Er erscheint, sobald du oben entschieden hast/.test(dfCard(c)), 'Vorschlag wartet: ' + dfCard(c));
  await c.en(); c.page(null); ok(/It appears once you have decided above/.test(dfCard(c)), 'EN: ' + dfCard(c));
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('F60: Minimieren – Knopf 44 pt, eine Zeile, bleibt nach Neustart, in der Sicherung, ältere Sicherung lädt offen, Englisch', async () => {
  const a = await dfApp(); a.page(null); await a.tick(20); ok(a.$('!!S.coach.df[iso(-1)].seen'), 'offen gesehen');
  eq(dfMin(a), 'true'); const r = a.$("(() => { const q = document.getElementById('fx-comin').getBoundingClientRect(); return [q.width, q.height]; })()"); ok(r[0] >= 44 && r[1] >= 44, 'Knopf ' + r);
  ok(a.$("!!document.querySelector('#fx-comin svg')"), 'SVG-Chevron');
  a.$("document.getElementById('fx-comin').click()"); await a.tick(20);
  eq(a.$('S.coach.min'), 1); eq(dfMin(a), 'false'); eq(dfCard(a), '', 'Auswertung verborgen'); eq(dfCo(a).trim().toUpperCase(), 'COACH CADEN', 'eine Zeile ohne Hinweis: ' + dfCo(a));
  ok(a.$("document.getElementById('fx-comin').getBoundingClientRect().height >= 44 && document.getElementById('fx-comin').getBoundingClientRect().width > 300"), 'ganze Zeile tippbar');
  ok(/\\?"min\\?":1/.test(a.$('JSON.stringify(bkRaw(false))')), 'Teil der Sicherung');
  const a2 = await boot({now:dfNow + 6e4, store:a.store()}); a2.page(null); eq(dfMin(a2), 'false', 'nach Neustart minimiert');
  a2.$("document.getElementById('fx-comin').click()"); await a2.tick(20); eq(a2.$('S.coach.min'), 0); eq(dfMin(a2), 'true', 'wieder offen');
  /* ältere Sicherung ohne das Feld, kaputter Wert */
  const b = await dfApp(); b.$("delete S.coach.min; delete S.coach.minAuf; save()"); const b2 = await boot({now:dfNow, store:b.store()}); b2.page(null); eq(dfMin(b2), 'true', 'ohne Feld offen');
  b2.$("S.coach.min = true; S.coach.minAuf = 5; save()"); b2.page(null); eq(dfMin(b2), 'true', 'kaputter Wert: offen'); eq(b2.$("JSON.stringify([S.coach.min, Array.isArray(S.coach.minAuf)])"), '[null,false]');
  /* Englisch */
  const e = await dfApp({min:1}); await e.en(); e.page(null); ok(/coach caden/i.test(dfCo(e)) && /Ride reviewed/.test(dfCo(e)), 'EN-Zeile: ' + dfCo(e));
  e.$("document.getElementById('fx-comin').click()"); await e.tick(20); eq(e.$("document.getElementById('fx-comin').getAttribute('aria-label')"), 'Minimise coach');
  [a, a2, b, b2, e].forEach(x => x.noErrors());
});

test('F60: minimiert gilt die Auswertung nicht als gesehen; Morgen-Push wartet weiter; Öffnen setzt „gesehen“', async () => {
  const a = await dfApp({min:1}); a.page(null); await a.tick(30);
  ok(/Fahrt ausgewertet/.test(dfCo(a)), 'Kurzhinweis: ' + dfCo(a)); ok(!a.$('!!S.coach.df[iso(-1)].seen'), 'nicht gesehen');
  eq(a.$('copuTeasers()[0].text'), 'Deine Auswertung wartet.', 'Push wartet weiter');
  a.$("document.getElementById('fx-comin').click()"); await a.tick(30); ok(a.$('!!S.coach.df[iso(-1)].seen'), 'offen: gesehen');
  a.noErrors();
});

test('F60: Karte öffnet sich einmal je Fall (Vorschlag, Zustimmungsfrage, Krankheit); Sicherheitssätze nie verborgen', async () => {
  /* offener Vorschlag */
  const a = await dfApp({min:1}, {exe:DFZ_OVER}); a.page(null);
  eq(dfMin(a), 'true', 'Vorschlag öffnet'); ok(a.$("S.coach.minAuf.some(k => /^dv:/.test(k))"), 'Kennung gemerkt'); await a.tick(10);
  ok(a.$('!!S.coach.df[iso(-1)].seen'), 'im selben Aufbau geöffnet: gesehen');
  a.$("document.getElementById('fx-comin').click()"); await a.tick(20); eq(dfMin(a), 'false', 'wieder minimiert'); ok(/Vorschlag wartet/.test(dfCo(a)), 'Hinweis: ' + dfCo(a));
  a.page(null); eq(dfMin(a), 'false', 'nicht bei jedem Aufbau neu');
  const a2 = await boot({now:dfNow, store:a.store()}); a2.page(null); eq(dfMin(a2), 'false', 'auch nach Neustart nicht');
  /* Zustimmungsfrage */
  const b = await dfApp({team:'Rot-Weiss-2027', fitOk:{at:1, v:2}, min:1}); b.page(null); eq(dfMin(b), 'true', 'Frage öffnet'); ok(/automatisch auswerten\?/.test(dfCard(b)));
  /* Krankheit (R0): öffnet; minimiert bleibt der Sicherheitssatz sichtbar */
  const c = await dfApp({min:1}); c.$("feelMsg = null; feelDay(todayIdx(), 'sick')"); c.page(null); ok(/^R0/.test(c.$('coRule(coPack()).id')), c.$('coRule(coPack()).id'));
  eq(dfMin(c), 'true', 'R0 öffnet'); const k = c.$("document.getElementById('fx-cokern').innerText.trim()"); ok(k, 'Kernsatz');
  c.$("document.getElementById('fx-comin').click()"); await c.tick(20); eq(dfMin(c), 'false'); ok(dfCo(c).includes(k), 'Sicherheitssatz minimiert sichtbar: ' + dfCo(c));
  /* ohne neuen Fall bleibt sie zu */
  const d = await dfApp({min:1}); d.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:1, k:S.wk + '-2', n:0, seen:1, th:1}; save()"); d.page(null); eq(dfMin(d), 'false', 'nichts Neues: bleibt minimiert'); eq(dfCo(d).trim().toUpperCase(), 'COACH CADEN');
  [a, a2, b, c, d].forEach(x => x.noErrors());
});

test('F60: dykDfx öffnet die Karte (und „Mehr“), Hinweis „comin“ mit Anker; ohne Coach-Bericht derselbe Rahmen', async () => {
  const a = await dfApp({min:1}); a.$("S.coach.df = {}; S.coach.df[iso(-1)] = {at:1, k:S.wk + '-2', n:0, seen:1, th:1}; save()"); a.page('settings');
  a.w.dykDfx(); await a.tick(150); eq(a.$('S.coach.min'), 0, 'Karte geöffnet'); ok(a.$("document.getElementById('fx-comehr').open"), '„Mehr“ offen');
  ok(a.$("!!(document.activeElement && document.activeElement.classList.contains('dfxth'))"), 'Fokus auf den Daumen');
  const t = a.$("DYK.find(x => x[0] === 'comin')"); ok(t && t[3] === 'dykCoMin()', 'Hinweis comin');
  a.page('settings'); a.w.dykCoMin(); await a.tick(150); eq(a.$('pg'), null); eq(a.$("document.activeElement && document.activeElement.id"), 'fx-comin', 'Anker auf dem Knopf');
  ok(a.$("Object.keys(WN_DATA).some(v => +v >= 252 && WN_DATA[v].some(x => x.go === 'fn:dykCoMin' && /verkleinern/.test(x.de) && /shrink/.test(x.en)))"), 'Neuigkeiten');
  /* ohne Coach-Bericht (aeBox als Ersatz): Auswertung im selben Rahmen, minimierbar */
  const b = await dfApp(); b.$("coCard = () => ''"); b.page(null);
  ok(b.$("!!document.querySelector('#fx-cocard #fx-dfx')"), 'Ersatzrahmen'); eq(b.$("document.querySelectorAll('.cocard').length"), 1);
  b.$("document.getElementById('fx-comin').click()"); await b.tick(20); eq(dfMin(b), 'false', 'Ersatz minimierbar'); b.w.dykDfx(); await b.tick(150); eq(dfMin(b), 'true', 'dykDfx öffnet den Ersatz');
  a.noErrors(); b.noErrors();
});

/* ---------- F60: Prüfung durch den Tester (Tastatur, gesehen, Sicherungsdatei, nichts doppelt) ---------- */
const DFX_SEEN_TH = "S.coach.df = {}; S.coach.df[iso(-1)] = {at:1, k:S.wk + '-2', n:0, seen:1, th:1}; save()"; /* nichts Neues: Karte bleibt minimiert */

test('F60: minimierte Zeile – ein echter Knopf (Tastatur), Klick auf Text oder Pfeil öffnet, aria-expanded und Fokus stimmen', async () => {
  const a = await dfApp({min:1}); a.$(DFX_SEEN_TH); a.page(null); eq(dfMin(a), 'false');
  const k = dfJ(a, "(() => { const b = document.getElementById('fx-comin'); return {tag:b.tagName, ti:b.tabIndex, dis:b.disabled, n:document.querySelectorAll('#fx-cocard button, #fx-cocard [tabindex]').length}; })()");
  eq(k.tag, 'BUTTON', 'Zeile ist ein Knopf (Enter und Leertaste ohne eigenen Code)'); ok(k.ti >= 0 && !k.dis, 'per Tab erreichbar'); eq(k.n, 1, 'genau ein Bedienelement in der Zeile');
  ok(/Coach Caden/.test(a.$("document.getElementById('fx-comin').textContent")), 'Name des Knopfs aus dem Text');
  a.$("document.getElementById('fx-comin').focus()"); eq(a.$('document.activeElement.id'), 'fx-comin', 'Fokus auf der Zeile');
  /* Klick auf den Text (nicht auf den Pfeil) */
  a.$("document.querySelector('#fx-comin .flex-1').click()"); await a.tick(20);
  eq(a.$('S.coach.min'), 0); eq(dfMin(a), 'true', 'offen: aria-expanded true'); eq(a.$("document.querySelectorAll('#fx-comin').length"), 1, 'ein Knopf');
  eq(a.$('document.activeElement && document.activeElement.id'), 'fx-comin', 'Fokus bleibt am Knopf (jetzt „Minimieren“)');
  ok(a.$("!!document.querySelector('#fx-cocard #fx-dfx')"), 'Auswertung wieder da');
  /* zu, dann Klick auf den Pfeil (SVG) */
  a.$("document.getElementById('fx-comin').click()"); await a.tick(20); eq(dfMin(a), 'false'); eq(a.$('document.activeElement && document.activeElement.id'), 'fx-comin', 'Fokus nach Minimieren');
  a.$("document.querySelector('#fx-comin svg').dispatchEvent(new MouseEvent('click', {bubbles:true}))"); await a.tick(20); eq(dfMin(a), 'true', 'Pfeil öffnet');
  /* Englisch: Name der Zeile */
  a.$("document.getElementById('fx-comin').click()"); await a.tick(20); await a.en(); a.page(null);
  ok(/coach caden/i.test(a.$("document.getElementById('fx-comin').textContent")) && dfMin(a) === 'false', 'EN-Zeile: ' + a.$("document.getElementById('fx-comin').textContent"));
  a.noErrors();
});

test('F60: „gesehen“ nie bei minimierter Karte – auch nicht beim Minimieren direkt nach dem Aufbau, im Ersatzrahmen und ohne Leistungsmesser', async () => {
  /* offen aufgebaut, vor dem Zeitgeber minimiert: zählt nicht */
  const a = await dfApp(); a.page(null); a.w.coMinSet(true); await a.tick(40);
  ok(!a.$('!!S.coach.df[iso(-1)].seen'), 'sofort minimiert: nicht gesehen'); eq(a.$('dfxPushWartet(iso(0))'), true, 'Push wartet weiter');
  for (let i = 0; i < 3; i++) { a.page(null); await a.tick(20); } ok(!a.$('!!S.coach.df[iso(-1)].seen'), 'mehrere Aufbauten minimiert: nicht gesehen');
  ok(/Fahrt ausgewertet/.test(dfCo(a)), 'Kurzhinweis bleibt: ' + dfCo(a));
  /* Neustart minimiert */
  const a2 = await boot({now:dfNow + 6e4, store:a.store()}); a2.page(null); await a2.tick(30); ok(!a2.$('!!S.coach.df[iso(-1)].seen'), 'nach Neustart minimiert: nicht gesehen');
  a2.$("document.getElementById('fx-comin').click()"); await a2.tick(30); ok(a2.$('!!S.coach.df[iso(-1)].seen'), 'geöffnet: gesehen');
  /* Ersatzrahmen ohne Coach-Bericht */
  const b = await dfApp({min:1}); b.$("coCard = () => ''"); b.page(null); await b.tick(30);
  eq(dfMin(b), 'false'); ok(!b.$('!!S.coach.df[iso(-1)].seen'), 'Ersatzrahmen minimiert: nicht gesehen');
  /* ohne Leistungsmesser (nicht bewertbar): kein Kurzhinweis „Neue Auswertung“, trotzdem nicht gesehen */
  const c = await dfApp({min:1}, {exe:"{verdict:'nodata', hasP:false, np:0, hrAvg:0, hr:null, hrc:null, acts:[], adj:''}"}); c.page(null); await c.tick(30);
  eq(dfMin(c), 'false'); eq(dfCo(c).trim().toUpperCase(), 'COACH CADEN', 'ohne Daten kein Kurzhinweis: ' + dfCo(c)); ok(!c.$('!!(S.coach.df[iso(-1)] || {}).seen'), 'ohne Leistungsmesser: nicht gesehen');
  c.$("document.getElementById('fx-comin').click()"); await c.tick(30); ok(/nicht bewertbar/.test(dfCard(c)), 'geöffnet: ' + dfCard(c));
  [a, a2, b, c].forEach(x => x.noErrors());
});

test('F60: Sicherungsdatei älterer Version ohne S.coach.min und minAuf lädt mit offener Karte; neue Sicherung bringt „minimiert“ mit', async () => {
  const a = await dfApp(); a.$(DFX_SEEN_TH); a.$('delete S.coach.min; delete S.coach.minAuf; save()');
  const st0 = a.store(), K0 = a.$('K'), raw = JSON.parse(st0[K0]); ok(!('min' in raw.coach) && !('minAuf' in raw.coach), 'Ausgangslage ohne Felder');
  /* wie eine Datei aus Version 251: über bkParse (Prüfung der Sicherungsdatei) einlesen */
  const o = a.w.bkParse(JSON.stringify({app:'relentless', v:4, state:raw, plans:[]})), st = {...st0}; st[K0] = JSON.stringify(o.state);
  const b = await boot({now:dfNow, store:st}); b.page(null); await b.tick(20);
  eq(dfMin(b), 'true', 'offen'); ok(b.$("!!document.querySelector('#fx-cocard #fx-dfx')"), 'Auswertung sichtbar');
  b.$("document.getElementById('fx-comin').click()"); await b.tick(20); eq(b.$('S.coach.min'), 1, 'minimieren geht');
  /* Rückweg: Sicherung mit min = 1 */
  const raw2 = JSON.parse(b.store()[K0]), o2 = b.w.bkParse(JSON.stringify({app:'relentless', v:4, state:raw2, plans:[]})), st2 = {...b.store()}; st2[K0] = JSON.stringify(o2.state);
  const c = await boot({now:dfNow, store:st2}); c.page(null); eq(dfMin(c), 'false', 'aus der Sicherung minimiert');
  /* Englisch, alte Sicherung */
  const e = await boot({now:dfNow, store:st}); await e.en(); e.page(null); eq(dfMin(e), 'true'); eq(e.$("document.getElementById('fx-comin').getAttribute('aria-label')"), 'Minimise coach');
  [a, b, c, e].forEach(x => x.noErrors());
});

test('F60: nichts doppelt – eine Karte, eine Auswertung, kein coFahrtUi neben der Auswertung (Gegenprobe ohne Auswertung)', async () => {
  const spy = x => x.$("window.__cfu = 0; window.__cfuO = coFahrtUi; coFahrtUi = (...q) => { window.__cfu++; return window.__cfuO(...q); }");
  const n = (x, s) => x.$(`document.querySelectorAll(${JSON.stringify(s)}).length`);
  const app = x => x.$("(document.getElementById('app') || document.body).innerText");
  /* Fahrt von gestern */
  const a = await dfApp(); spy(a); a.page(null);
  eq(n(a, '.cocard'), 1, 'eine Karte'); eq(n(a, '#fx-cocard'), 1); eq(n(a, '#fx-dfx'), 1, 'eine Auswertung'); ok(a.$("!!document.querySelector('#fx-cocard #fx-dfx')"), 'in der Coach-Karte');
  eq(n(a, 'section#fx-dfx'), 0, 'keine eigene Karte „Deine Fahrt“ mehr'); eq(n(a, '#fx-corpe'), 0, 'kein „Wie war’s?“'); eq(a.$('window.__cfu'), 0, 'coFahrtUi nicht aufgerufen');
  eq(dfZurBew(a), 1, 'ein Weg zur Fahrt-Bewertung auf der Seite'); eq((app(a).match(/Deine Fahrt/g) || []).length, 1, '„Deine Fahrt“ einmal');
  eq(n(a, '#fx-cocard .dfxth'), 2, 'ein Daumenpaar'); ok(n(a, '#fx-comehr') <= 1, 'höchstens ein „Mehr“');
  /* Fahrt von heute (bisher Rückmeldung der Karte) */
  /* echte Fahrt von heute: Bewertung unter dem Index von heute (3), wie coFahrtHeute sie sucht */
  const heute = x => x.$("S.p.exe[S.wk + '-3'] = {...S.p.exe[S.wk + '-2'], day:iso(0), a:{...S.p.exe[S.wk + '-2'].a, day:iso(0)}}; delete S.p.exe[S.wk + '-2']; S.done[2] = false; S.done[3] = true; save()");
  const b = await dfApp(); heute(b); ok(b.$('!!coFahrtHeute()'), 'Fahrt von heute erkannt'); spy(b); b.page(null); ok(/Heute/.test(dfCard(b)), 'Auswertung von heute: ' + dfCard(b));
  eq(n(b, '.cocard'), 1); eq(n(b, '#fx-dfx'), 1); eq(b.$('window.__cfu'), 0, 'heute: coFahrtUi nicht aufgerufen'); eq(n(b, '#fx-corpe'), 0);
  eq(dfZurBew(b), 1, 'heute: ein Weg zur Fahrt-Bewertung');
  /* Gegenprobe: ohne Auswertung bleibt die bisherige Rückmeldung (Spion greift) */
  const g = await dfApp(); heute(g); spy(g); g.$('dfxAkt = () => null'); g.page(null);
  ok(g.$('window.__cfu') > 0, 'ohne Auswertung: coFahrtUi läuft'); eq(n(g, '#fx-dfx'), 0); eq(n(g, '.cocard'), 1); ok(/Zur Fahrt-Bewertung|Wie anstrengend war’s/.test(app(g)), 'bisherige Rückmeldung da');
  /* minimiert: keine Auswertung irgendwo auf der Seite */
  const m = await dfApp({min:1}); m.$(DFX_SEEN_TH); m.page(null); eq(n(m, '#fx-dfx'), 0, 'minimiert: keine Auswertung versteckt anderswo'); eq(n(m, '.cocard'), 1);
  /* Englisch */
  const e = await dfApp(); await e.en(); e.page(null); eq(n(e, '.cocard'), 1); eq(n(e, '#fx-dfx'), 1); eq((app(e).match(/Your ride/g) || []).length, 1, 'EN: „Your ride“ einmal');
  [a, b, g, m, e].forEach(x => x.noErrors());
});

/* ---------- F60, Korrekturrunde 1: VL4 sichtbar, „Wie war’s?“ in der Auswertung, kein doppeltes Entlasten, kurze Karte ---------- */
test('F60 K1: VL4 gehört zu den Sicherheitssätzen – Kernsatz bleibt bei minimierter Karte sichtbar', async () => {
  const a = await dfApp({}, {heute:false}); a.$("S.coach.inj = {last:iso(-3), ok:iso(0)}; S.coach.auto = false; save()"); a.page(null);
  eq(a.$('coRule(coPack()).id'), 'VL4'); eq(dfMin(a), 'true', 'VL4 öffnet die Karte'); const k = a.$("document.getElementById('fx-cokern').innerText.trim()"); ok(k, 'Kernsatz');
  a.$("document.getElementById('fx-comin').click()"); await a.tick(20); eq(dfMin(a), 'false'); ok(dfCo(a).includes(k), 'minimiert sichtbar: ' + dfCo(a));
  a.noErrors();
});

test('F60 K1: „Wie war’s?“ in der Auswertung – Kacheln ohne andere Kachelgruppe, sonst Zeile mit Sprung zum Feld; nur geplante Einheit bis 1 Tag', async () => {
  /* gestern, ohne Vorschlag: drei Kacheln; „Hart“ schreibt rpe in die Bewertung von gestern */
  const a = await dfApp(); a.page(null);
  eq(a.$("document.querySelectorAll('#fx-dfx #fx-dfxrpe .cokach button').length"), 3, 'Kacheln'); eq(a.$("document.querySelectorAll('#fx-cocard .cokach').length"), 1, 'eine Kachelgruppe (keine Antworten daneben)');
  a.$("[...document.querySelectorAll('#fx-dfxrpe button')].find(b => /Hart/.test(b.textContent)).click()"); await a.tick(20);
  eq(a.$("S.p.exe[S.wk + '-2'].rpe"), a.$("coRpeWert(S.p.exe[S.wk + '-2'], 'h')"), 'rpe „Hart“ in der Fahrt von gestern'); ok(a.$("dfxRpHart(dfxAkt())"), 'gilt als härter als erwartet'); eq(a.$("document.querySelectorAll('#fx-dfxrpe').length"), 0, 'danach keine Abfrage');
  /* mit Vorschlag (eigene Kacheln): Zeile mit Sprung zum Feld der Fahrt-Bewertung */
  const b = await dfApp({}, {exe:DFZ_OVER}); b.page(null);
  eq(b.$("document.querySelectorAll('#fx-dfxrpe .cokach').length"), 0, 'keine zweite Kachelgruppe'); ok(/Wie anstrengend war’s\?\s*Eintragen/.test(dfCard(b)), dfCard(b));
  b.$("document.querySelector('#fx-dfxrpe button').click()"); await b.tick(150); eq(b.$('exeShow'), b.$("S.wk + '-2'"), 'Fahrt-Bewertung offen');
  ok(b.$("!!document.getElementById('fx-exerpe') && document.activeElement && !!document.activeElement.closest('#fx-exerpe')"), 'Fokus im Feld „Wie anstrengend …“');
  /* Regel mit eigenen Knöpfen (R7): Zeile statt Kacheln */
  const c = await dfApp({}, {exe:DFZ_OVER, heute:false}); c.page(null); eq(c.$('coRule(coPack()).id'), 'R7'); eq(c.$("document.querySelectorAll('#fx-dfxrpe .cokach').length"), 0); ok(c.$("!!document.getElementById('fx-dfxrpe')"), 'R7: Zeile');
  /* schon eingetragen, 2 Tage alt, Zusatzfahrt: keine Abfrage */
  const d = await dfApp({}, {exe:'{rpe:4}'}); d.page(null); eq(d.$("document.querySelectorAll('#fx-dfxrpe').length"), 0, 'schon eingetragen');
  const e = await dfApp({}, {exe:"{day:iso(-2), a:{n:'R', day:iso(-2), km:42, sec:5700, np:152}}"}); e.page(null); ok(/Deine Fahrt/.test(dfCard(e)), 'Karte 2 Tage'); eq(e.$("document.querySelectorAll('#fx-dfxrpe').length"), 0, '2 Tage alt: keine Abfrage');
  const g = await dfApp({}, {exe:false}); g.$("S.p.extra = {e1:{id:'e1', k:'x-e1', at:Date.now(), day:iso(-1), w:S.wk, i:2, n:'Runde', sec:3600, km:30, hm:50, tss:50, np:160, hasP:true, ifv:.62, cls:'hard', msgs:['Harte Zusatzfahrt.'], adj:'', seen:false}}; save()"); g.page(null);
  ok(/Harte Zusatzfahrt/.test(dfCard(g)), 'Zusatzfahrt'); eq(g.$("document.querySelectorAll('#fx-dfxrpe').length"), 0, 'Zusatzfahrt: keine Abfrage');
  /* Englisch */
  const h = await dfApp({}, {exe:DFZ_OVER}); await h.en(); h.page(null); ok(/How hard was it\?\s*Add/.test(dfCard(h)), 'EN: ' + dfCard(h));
  [a, b, c, d, e, g, h].forEach(x => x.noErrors());
});

test('F60 K1 (FA-11): nach „Hart“ kein FTP-Knopf und kein alter KI-Text; mit Kenntnis der Anstrengung bleibt der KI-Text', async () => {
  const ftpX = DFZ_OVER.replace("acts:[['Freitag entschärfen', 'mfSoften(5)', true]]", "acts:[['FTP auf 275 W setzen', 'setFtpNow(275)', true]]").replace("adj:'Vorschlag: Freitag entschärfen.'", "adj:'Übernimmst du den höheren FTP, passen die Bereiche wieder.'");
  const kiSet = (x, rp) => x.$(`S.coach.df = {}; S.coach.df[iso(-1)] = {at:1, k:S.wk + '-2', n:1, st:'ki', ki:{was:${JSON.stringify(DF_OK.was)}, ein:${JSON.stringify(DF_OK.einordnung)}, spr:${JSON.stringify(DF_OK.spruch)}, k:S.wk + '-2', L:'de'${rp ? `, rp:'${rp}'` : ''}}}; save()`);
  const a = await dfApp({}, {exe:ftpX}); kiSet(a); a.page(null);
  eq(dfzVor(a).t, 'ftp', 'vorher FTP-Knopf'); ok(dfCard(a).includes('Genau so war die Einheit gedacht'), 'vorher KI-Text');
  a.w.dfxRpeSet('h'); await a.tick(20); a.page(null); const t = dfCard(a);
  ok(!dfzVor(a) || dfzVor(a).t !== 'ftp', 'kein FTP-Knopf nach „Hart“'); ok(!/FTP/.test(t), 'kein FTP-Satz: ' + t);
  ok(!t.includes('Genau so war die Einheit gedacht') && !t.includes(DF_OK.spruch), 'alter KI-Text weg: ' + t); ok(t.includes('Zu intensiv'), 'Sätze der App: ' + t);
  /* KI kannte „härter“ schon: Text bleibt */
  const b = await dfApp({}, {exe:ftpX}); kiSet(b, 'haerter'); b.$("S.p.exe[S.wk + '-2'].rpe = 9; save()"); b.page(null); ok(dfCard(b).includes('Genau so war die Einheit gedacht'), 'KI-Text bleibt: ' + dfCard(b) + ' | ' + b.$('JSON.stringify(S.coach.df)'));
  a.noErrors(); b.noErrors();
});

test('F60 K1: Regel-Entscheidung oben (R7) – wartender Vorschlag für dieselbe Einheit entfällt, kein doppeltes Entlasten', async () => {
  const x = DFZ_OVER.replace('mfSoften(5)', 'mfSoften(3)');
  const a = await dfApp({}, {exe:x, heute:false}); a.page(null); eq(a.$('coRule(coPack()).id'), 'R7');
  const v0 = dfzVor(a); eq([v0.t, v0.j], ['soft', 3], 'Vorschlag der Auswertung betrifft heute'); ok(/Er erscheint, sobald du oben entschieden hast/.test(dfCard(a)), 'wartet');
  const n0 = a.$('S.plan[3].n'); a.w.coTake('easy'); await a.tick(20); a.page(null);
  eq(a.$('S.plan[3].n'), 'Locker statt hart', 'R7 übernommen'); eq(a.$('S.plan[3].orig.n'), n0, 'Original einmal gemerkt');
  eq(dfzVor(a), null, 'Vorschlag entfällt'); const t = dfCard(a); ok(!/Übernehmen|Er erscheint, sobald/.test(t), 'kein Vorschlag, kein Warten: ' + t);
  /* auch wenn die Einheit nicht als angepasst markiert wäre: die Coach-Entscheidung von heute reicht */
  a.$('S.plan[3] = {...S.plan[3].orig}; save()'); eq(dfzVor(a), null, 'Coach hat heute entschieden: kein Kürzen derselben Einheit');
  /* Korrekturrunde 2: auch für einen anderen Tag kein Kürzen derselben Fahrt (Coach hat heute schon entlastet) */
  const b = await dfApp({}, {exe:DFZ_OVER, heute:false}); b.page(null); b.w.coTake('easy'); await b.tick(20); b.page(null); eq(dfzVor(b), null, 'anderer Tag: kein Kürzen'); ok(!/Übernehmen/.test(dfCard(b)), 'kein Vorschlag: ' + dfCard(b));
  a.noErrors(); b.noErrors();
});

const DFZ_K2 = DFZ_OVER.replace("[['Freitag entschärfen', 'mfSoften(5)', true]]", '[]').replace("'Vorschlag: Freitag entschärfen.'", "''");
test('F60 K2: R7 übernommen, danach „Hart“ für gestern – morgen bleibt unverändert, kein Kürzen-Vorschlag (kein zweiter Weg)', async () => {
  const a = await dfApp({}, {exe:DFZ_K2, heute:false});
  a.$(`S.plan[4] = ${DF_SST}; S.done[4] = false; save()`); a.page(null); eq(a.$('coRule(coPack()).id'), 'R7');
  a.w.coTake('easy'); await a.tick(20); a.page(null); eq(a.$('S.plan[3].n'), 'Locker statt hart', 'R7 übernommen');
  const m0 = a.$('JSON.stringify(S.plan[4])'), n0 = a.$('aeSt().L.length');
  ok(a.$('dfxRpeFrag(dfxAkt())'), 'Frage nach der Anstrengung offen'); a.w.dfxRpeSet('h'); await a.tick(20); a.page(null);
  ok(a.$("S.p.exe[S.wk + '-2'].rpe > 0"), 'Anstrengung gespeichert'); eq(a.$('JSON.stringify(S.plan[4])'), m0, 'morgen unverändert'); eq(a.$('aeSt().L.length'), n0, 'keine automatische Änderung');
  const v = dfzVor(a); ok(!v || !['soft', 'sundo', 'undo'].includes(v.t), 'kein Kürzen-Vorschlag: ' + JSON.stringify(v)); ok(!/kürzer|weniger|reduziert/.test(dfCard(a)), 'Karte ohne Kürzen: ' + dfCard(a));
  /* Gegenprobe ohne Coach-Entscheidung: der bisherige Weg kürzt morgen automatisch */
  const b = await dfApp({}, {exe:DFZ_K2});
  b.$(`S.plan[4] = ${DF_SST}; S.done[4] = false; save()`); b.page(null); const m1 = b.$('JSON.stringify(S.plan[4])');
  b.w.dfxRpeSet('h'); await b.tick(20); ok(b.$('JSON.stringify(S.plan[4])') !== m1 && b.$('S.plan[4].adapted'), 'ohne Coach-Entscheidung: morgen gekürzt');
  a.noErrors(); b.noErrors();
});

test('F60 K1: kurze Karte – Einordnung und Schlusssatz unter „Mehr“, „Frag den Coach“ unter „Mehr“ nur mit Auswertung, Begrüßung entfällt', async () => {
  const a = await dfApp(DF_PRO, {exe:DFZ_OVER}); dfFake(a); a.page(null);
  ok(a.$("!!document.querySelector('#fx-comehr #fx-dfxmehr')"), 'Einordnung unter „Mehr“'); ok(!a.$("!!document.querySelector('#fx-dfx #fx-dfxmehr')"), 'nicht im offenen Teil');
  /* mit Spracheingabe steht das ganze Feld außerhalb von „Mehr“, ohne sie darunter */
  ok(a.$("!!document.getElementById('si-heute') && !document.querySelector('#fx-comehr #fx-cowu')"), 'mit Mikrofon außerhalb von „Mehr“');
  a.$('window.siT0 = window.MediaRecorder; window.MediaRecorder = undefined; render()'); ok(a.$("!!document.querySelector('#fx-comehr #fx-cowu')"), 'ohne Mikrofon unter „Mehr“'); a.$('window.MediaRecorder = window.siT0; render()');
  eq(a.$("document.querySelectorAll('#fx-cowu').length"), 1);
  ok(!/Wie geht es dir\?/.test(dfCo(a)), 'keine Begrüßung: ' + dfCo(a));
  /* Reihenfolge: Vorschlag, Knöpfe, Daumen, Mehr */
  const y = dfJ(a, "['#fx-dfxvor', '.dfxth', '#fx-comehr'].map(s => document.querySelector('#fx-cocard ' + s).getBoundingClientRect().top)"); ok(y[0] < y[1] && Math.abs(y[1] - y[2]) <= 2, 'Reihenfolge, Daumen und „Mehr“ in einer Zeile ' + y);
  /* Korrekturrunde 2: „Mehr“ links, Daumen rechts, beide antippbar */
  const z = dfJ(a, "(() => { const s = document.querySelector('#fx-comehr > summary').getBoundingClientRect(), d = document.querySelector('#fx-cocard .dfxth').getBoundingClientRect(), h = (x, y) => document.elementFromPoint(x, y); return [s.right <= d.left, s.height >= 44, !!h(s.left + 10, s.top + s.height / 2).closest('summary'), !!h(d.left + d.width / 2, d.top + d.height / 2).closest('.dfxth')]; })()");
  eq(z, [true, true, true, true], 'Mehr links, Daumen rechts, beide erreichbar');
  /* Feld offen (z. B. aus dem Hinweis): steht außerhalb von „Mehr“ */
  a.$("coWuSt = {st:'leer', txt:'', open:true}"); a.page(null); ok(a.$("!!document.getElementById('fx-cowu') && !document.querySelector('#fx-comehr #fx-cowu')"), 'offenes Feld sichtbar');
  /* ohne Auswertung: alles wie bisher */
  const b = await dfApp(DF_PRO, {exe:false}); dfFake(b); b.page(null); ok(b.$("!!document.getElementById('fx-cowu') && !document.querySelector('#fx-comehr #fx-cowu')"), 'ohne Auswertung außerhalb');
  ok(/Wie geht es dir\?|Wie fühlst du dich\?|wie es dir geht/.test(dfCo(b)) || b.$('coRule(coPack()).id') !== 'R5a', 'Begrüßung ohne Auswertung');
  a.noErrors(); b.noErrors();
});
