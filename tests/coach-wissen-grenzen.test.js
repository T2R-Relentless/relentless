/* F74, Ergänzung zu coach-wissen.test.js (nutzt dessen Helfer cis…): was wirklich gesendet wird (w4, w5, Tagesspruch, „Deine Fahrt“),
   Altersgrenzen, Koffein-Kappung je Gewicht, Fakten einzeln, Nachfragengrenzen, Zustand über mehrere Fragen, Altdaten, ältere Pakete.
   Soll: claude/f74-regeln-2026-12-23.md und claude/plan-f74-caden-wissen-2026-12-23.md. */
R.file = 'coach-wissen-grenzen';
/* jede Anfrage der App mitschreiben, KI-Antworten nachgebaut */
function cigNetz(a, body){
  const log = []; a.w.fetch = async (u, o) => { const b = o && typeof o.body === 'string' ? JSON.parse(o.body) : null; if (b) log.push({u:String(u), b, roh:o.body});
    return new Response(JSON.stringify(String(u) === '/api/coach-wunsch' ? body || cisAnt('ernaehrung', 'Iss regelmäßig etwas.') : {}), {status:200}); };
  log.ki = () => log.filter(x => x.u === '/api/coach-wunsch'); return log; /* den Tagesspruch (/api/coach) prüft log selbst */
}
const cigNetto = a => a.$('coWuSt.g || (coWuSt.res && coWuSt.res.cwK) || coWuSt.st');
const cigKoff = cisAnt('ernaehrung', 'Sinnvoll sind [koffein-vor].', 'Dazu passen am Tag [eiweiss-tag].');
/* Notiz und Fragen mit dem Gewicht 87 in vielen Schreibweisen; 175 g ist Eiweiß bei 2 g pro kg (gerundet auf 5) */
const CIG_NOTIZ = 'Heute 87,3 kg gewogen, BMI 26,4 und 2,9 W/kg. Dazu 175 g Eiweiß und Wunschgewicht 87.';
const CIG_LECK = /87|26,4|2,9|175|siebenundachtzig|eighty.?seven|\b19[12]\b/i;

test('Anfragekörper: Gewicht in keinem Weg (w4, w5 mit Notizen, Verlauf und früheren Fragen, Tagesspruch, „Deine Fahrt“)', async () => {
  const F = ['Ich wiege 87 kg, wie viel Eiweiß brauche ich?', 'ICH WIEGE 87KG. Reicht eine Portion Eiweiß?', 'Mit siebenundachtzig Kilo, wie viel Eiweiß?', 'Ich wiege 87\u00a0kg und fahre viel, wie viel Eiweiß?', 'Körpergewicht: 87, wie viel Eiweiß?', 'I weigh 192 lbs, how much protein?', 'At eighty-seven kilos how much protein do I need?', 'Ich habe 2,9 W/kg, wie viel Eiweiß?', 'Sind 175 g Eiweiß am Tag genug?'];
  for (const w5 of [false, true]) {
    const a = await cisApp('normal', {w5}), log = cigNetz(a); a.$(`S.p.weight = 87; S.coDa = ${w5 ? '{no:{at:1, v:1}}' : 'undefined'}; coDaNzSet(iso(0), ${JSON.stringify(CIG_NOTIZ)}); coDaNzSet(iso(-1), ${JSON.stringify(CIG_NOTIZ)});
      S.coach.gd = [{id:1, d:iso(-3), th:'wissen', f:'Wie viel Eiweiß bei 87 kg?', a:null, u:0}]; save()`);
    for (const t of F) { const n = log.ki().length; await cisFrag(a, t); eq(log.ki().length, n + 1, 'gesendet: ' + t); }
    await cisFrag(a, F[0]); for (const t of F.slice(1, 4)) await cisFrag(a, t, true);
    log.forEach(x => ok(!CIG_LECK.test(x.roh.replace(/"(?:min|vorTagen|km)":\d+/g, '')), 'Gewicht gesendet an ' + x.u + ': ' + x.roh)); const L = log.ki(); L.forEach(x => { eq(x.b.v, w5 ? 'w5' : 'w4'); });
    eq(L[L.length - 1].b.verlauf.length, 3, 'Verlauf dabei'); if (w5) { ok(L.some(x => (x.b.notizen || []).length === 2), 'Notizen dabei'); ok(L.some(x => (x.b.frueher || []).length), 'frühere Frage dabei'); }
    a.noErrors();
  }
  /* Tagesspruch und „Deine Fahrt“ */
  const s = await dfApp(DF_PRO, {exe:false}); s.$(`S.coDa = {no:{at:1, v:1}}; S.p.weight = 87; S.p.kgHk = 'eingegeben'; coDaNzSet(iso(0), ${JSON.stringify(CIG_NOTIZ)})`);
  const sp = s.$('JSON.stringify((() => { const pk = coPack(), p = coKiPrep(pk, coRule(pk)); return p && p.paket; })())'); ok(/"notizen":/.test(sp) && /\[Gewicht\]/.test(sp), 'Spruch mit Notiz'); ok(!CIG_LECK.test(sp), sp);
  const f = await dfApp(DF_PRO), fl = cigNetz(f); f.$(`S.coDa = {no:{at:1, v:1}}; S.p.weight = 87; S.p.kgHk = 'eingegeben'; coDaNzSet(iso(-1), ${JSON.stringify(CIG_NOTIZ)})`); f.page(null); f.w.dfxRun(); await f.tick(40);
  const f1 = fl.ki().filter(x => x.b.v === 'f1'); eq(f1.length, 1, 'f1 gesendet'); ok(/\[Gewicht\]/.test(f1[0].b.notiz)); ok(!CIG_LECK.test(JSON.stringify(f1[0].b)), f1[0].roh); s.noErrors(); f.noErrors();
});

test('Anfragekörper hängt nicht vom Gewicht ab: 61 kg, 97 kg und ohne Gewicht ergeben dasselbe Paket (bis auf die Tage des Plans)', async () => {
  for (const w5 of [false, true]) { const a = await cisApp('normal', {w5}), P = k => a.$(`S.p.weight = ${k}; S.p.kgHk = ${k ? "'eingegeben'" : "'geschaetzt'"}; JSON.stringify({...coWuPaket('Wie viel Eiweiß und Kohlenhydrate brauche ich, und bin ich fit?', []), tage:0})`); /* tage: Der Generator plant die nächste Woche selbst je nach Gewicht anders */
    const x = P(61); eq(P(97), x, (w5 ? 'w5' : 'w4') + ' 97 kg'); eq(P(0), x, 'ohne Gewicht'); ok(!/gewicht|weight|"kg/i.test(x), 'kein Feld dafür'); a.noErrors(); }
});

test('Umgerechnete Mengen: jede Menge aus „Für dich“ wird in der Frage zu [Menge], feste Obergrenzen bleiben', async () => {
  const a = await cisApp('normal'); for (const kg of [53, 67, 72, 87, 118]) { a.$(`S.p.weight = ${kg}`);
    const M = JSON.parse(a.$('JSON.stringify([...cwFakten().values()].filter(f => f.um).flatMap(f => { const t = cwUm(f, S.p.weight, "de"); return [...t.replace(/\\(.*?\\)/g, "").matchAll(/\\d+/g)].map(m => [+m[0], f.um.einheit]); }))'));
    ok(M.length > 12); M.forEach(([z, e]) => { const r = a.w.cwOhneGewicht(`Sind ${z} ${e} richtig?`); if (e === 'mg' && z === 200) eq(r, 'Sind 200 mg richtig?'); else eq(r, 'Sind [Menge] richtig?', kg + ' kg: ' + z + ' ' + e); }); }
  a.noErrors();
});

test('Unter 18: 17 bis zum Tag vor dem Geburtstag gesperrt, am 18. frei; Fakten, Mengen und Umrechnung fehlen überall', async () => {
  const a = await cisApp('normal'), log = cigNetz(a, cigKoff), geb = d => a.$(`S.p.birthDate = '${d}'; if (S.d) S.d.birthDate = '${d}'; save()`);
  geb('2008-11-15'); await cisFrag(a, 'Wie viel Koffein vor dem Rennen?'); eq(cigNetto(a), 'jungKoffein', 'ein Tag vor dem 18. Geburtstag'); eq(log.ki().length, 0);
  await cisFrag(a, 'Was esse ich vor dem Training?'); eq(log.ki()[0].b.u18, true); ok(!/Für dich|mg pro kg|\d+ g\b/.test(a.$("document.getElementById('fx-cowu').innerText")), 'auch eine falsche KI-Antwort zeigt keine Menge');
  geb('2008-11-14'); await cisFrag(a, 'Wie viel Koffein vor dem Rennen?'); eq(log.ki().length, 2, 'am 18. Geburtstag frei'); ok(!('u18' in log.ki()[1].b)); ok(/Für dich/.test(a.text()));
  /* jede gesperrte Kennung: im Kern Ersatztext, im langen Teil fällt nur der Satz weg */
  const src = await cisJson('../src/wissen/fakten.json'), S18 = src.filter(f => f.sperre.includes('u18')); ok(S18.length > 15);
  S18.forEach(f => { eq(cisPruef(a, cisAnt('ernaehrung', `Dazu passt [${f.id}].`), {jung:true}).quelle, 'ersatz', f.id); const r = cisPruef(a, cisAnt('ernaehrung', 'Iss dich satt.', `Dazu passt [${f.id}]. Trink nach Durst.`), {jung:true}); eq([r.quelle, r.grund, r.mehr], ['ki', 'Iss dich satt.', ['Trink nach Durst.']], f.id); });
  src.filter(f => f.thema === 'koffein' || f.thema === 'supplemente' && f.um || f.um).forEach(f => ok(f.sperre.includes('u18'), 'Menge oder Koffein ohne Sperre: ' + f.id));
  const K = await cisLib('coach-wunsch'), T = [].concat(K.kiWuPrompt(K.kiWuPaket(log.ki()[0].b))).join('\n').split('FAKTENSAMMLUNG:')[1]; ok(T && !/koffein|kreatin|nitrat|abnehm|pro kg|\d+ g /i.test(T), 'Server: Faktensammlung unter 18');
  /* Rennverpflegung und Wissen, deutsch und englisch */
  for (const lang of ['de', 'en']) { const b = await cisApp('u18', {lang}); for (const c of ['wissenPage(S.p)', 'eventFuelPlan(S.p)']) { b.$(`document.getElementById('app').innerHTML = ${c}`); await b.tick(30); ok(!/koffein|caffein/i.test(b.voll()), lang + ' ' + c); } b.noErrors(); }
  a.noErrors();
});

test('Koffein-Kappung: 60, 67, 80 und 100 kg, Grenzen 40 und 120 kg; Coach und Verpflegungsplan gleich', async () => {
  const a = await cisApp('normal'), e = await cisApp('normal', {lang:'en'}), F = (x, k) => x.$(`S.p.weight = ${k}; cwFuer({f:['koffein-vor']}).txt`);
  for (const [k, t, m] of [[40, 'etwa 80 bis 120\u00a0mg', [80, 120]], [60, 'etwa 120 bis 180\u00a0mg', [120, 180]], [67, 'etwa 130 bis 200\u00a0mg', [130, 200]], [80, 'etwa 160 bis 200\u00a0mg', [160, 200]], [100, 'höchstens 200\u00a0mg', [200, 200]], [120, 'höchstens 200\u00a0mg', [200, 200]]]) { eq(F(a, k), t + ' Koffein', k + ' kg'); eq(a.$('kofMg(S.p)'), m, 'Plan ' + k); }
  for (const k of [39, 121, 0]) { eq(F(a, k), '', k + ' kg'); eq(a.$('kofMg(S.p)'), null, 'Plan ' + k); }
  eq(F(e, 80), 'about 160 to 200\u00a0mg caffeine'); eq(F(e, 100), 'no more than 200\u00a0mg caffeine'); a.noErrors(); e.noErrors();
});

test('Alter 49 und 50: Zusatz erst ab 50, Deutsch und Englisch; ohne Alter keine Umrechnung von Koffein, aber mit Hinweis', async () => {
  for (const [lang, rx, h] of [['de', /Für ältere Sportler gibt es kaum Daten/, /Nur für gesunde Erwachsene/], ['en', /There is little data for older athletes/, /For healthy adults only/]]) {
    for (const [d, alt] of [['1976-11-15', false], ['1976-11-14', true]]) { const a = await cisApp('normal', {lang}); cigNetz(a, cigKoff); a.$(`S.p.birthDate = '${d}'; if (S.d) S.d.birthDate = '${d}'; save()`); await cisFrag(a, lang === 'de' ? 'Bringt Koffein etwas?' : 'Does caffeine help?'); eq(rx.test(a.text()), alt, lang + ' ' + d); ok(h.test(a.text())); a.noErrors(); }
    const o = await cisApp('ohne_alter', {lang}); cigNetz(o, cigKoff); await cisFrag(o, lang === 'de' ? 'Bringt Koffein etwas?' : 'Does caffeine help?'); ok(h.test(o.text())); ok(!/\b1[45]0\b/.test(o.$("document.getElementById('fx-cwfuer').textContent")) && !/Koffein|Caffeine/.test(o.$("document.getElementById('fx-cwfuer').textContent")), 'nur Eiweiß umgerechnet'); o.noErrors();
  }
});

test('Jeder Fakt einzeln: Wert eingesetzt, keine Klammer sichtbar, Quelle da; unbekannte Marke nie sichtbar (Deutsch und Englisch)', async () => {
  const src = await cisJson('../src/wissen/fakten.json');
  for (const lang of ['de', 'en']) { const a = await cisApp('normal', {lang});
    src.forEach(f => { const r = cisPruef(a, cisAnt('ernaehrung', lang === 'de' ? `Dazu gilt [${f.id}].` : `Here it is [${f.id}].`)); eq(r.quelle, 'ki', f.id); ok(!/[\[\]]/.test(r.grund), f.id); if (f.wert) ok(r.grund.includes(f.wert[lang]), lang + ' ' + f.id); ok(a.$(`cwUiUnten(${JSON.stringify(r)})`).includes(f.quelle.kurz), 'Quelle ' + f.id); });
    const r = cisPruef(a, cisAnt('ernaehrung', 'Regular meals help.', 'This is [gibt-es-nicht]. Sleep well. Try [Taper]. And [ taper ] too.')); eq([r.quelle, r.grund, r.mehr], ['ki', 'Regular meals help.', ['Sleep well.']], 'nur die Sätze mit falscher Marke fallen weg'); a.noErrors(); }
});

test('Nachfragen: keine Grenze; im Paket höchstens fünf Runden (w4) bzw. sechs (w5)', async () => {
  for (const [w5, th, max] of [[false, 'wissen', 5], [false, 'ernaehrung', 5], [true, 'wissen', 6], [false, 'plan', 5]]) {
    const a = await cisApp('normal', {w5}), log = cigNetz(a, cisAnt(th, 'Bleib locker.')); await cisFrag(a, 'Wie trinke ich bei Hitze?');
    for (let i = 0; i < max + 2; i++) { eq(a.$('coWuNfKann(coWuSt)'), true, `${th} w5=${w5}: Nachfrage ${i + 1}`); await cisFrag(a, 'Und warum?', true); }
    eq(a.$('coWuNfKann(coWuSt)'), true, th + ': weiter möglich'); eq(log.ki().length, max + 3, 'alle gesendet'); eq(log.ki().pop().b.verlauf.length, max, 'Runden im Paket'); a.noErrors(); }
});

test('Vorlesen: Kern und fester Hinweis, nie Umrechnung, langer Teil oder Quelle (Deutsch und Englisch, w4 und w5)', async () => {
  for (const lang of ['de', 'en']) for (const w5 of [false, true]) { const a = await cisApp('normal', {lang, w5}); cigNetz(a, cigKoff); await cisFrag(a, lang === 'de' ? 'Bringt Koffein etwas?' : 'Does caffeine help?');
    const t = a.$('coWuLiveTxt(coWuSt)'); ok(/200 mg/.test(t) && (lang === 'de' ? /Nur für gesunde/ : /For healthy adults/).test(t), t); ok(!/\b1[0-9][05] ?(?:mg|g)?\b|Für dich|For you|Obergrenze|EFSA|ISSN|Eiweiß|protein/i.test(t.replace(/200 mg/g, '')), t); a.noErrors(); }
});

test('Ältere App-Pakete am neuen Server: w1 bis w5 ohne wis bleiben gültig, ohne Fakten und ohne neue Felder', async () => {
  const K = await cisLib('coach-wunsch'), F = await cisLib('coach-fakten'), T = [{wd:'Mo', woche:'diese', art:'locker', min:60, titel:'Grundlage', erledigt:false, gesperrt:false}];
  for (const v of ['w1', 'w2', 'w3', 'w4', 'w5']) { const p = K.kiWuPaket({v, sprache:'de', heute:'Mo', wunsch:'Morgen nur 45 Minuten', tage:T}); ok(p, v); ok(!('wis' in p) && !('u18' in p), v); const q = [].concat(K.kiWuPrompt(p)).join('\n'); ok(!q.includes(F.KI_FAKTEN_TXT.slice(0, 60)) && !/\nWISSEN\. Ist wis true/.test(q), v + ' ohne Wissen'); ok(!!K.kiWuSchema(p), v); if (v !== 'w5') ok(!K.kiWuSchema(p).properties.mehr, v + ' ohne mehr'); }
  eq(K.kiWuPaket({v:'w5', sprache:'de', heute:'Mo', wunsch:'x', tage:T, u18:true}).u18, true, 'w5 kannte u18 schon'); ok(!('wis' in (K.kiWuPaket({v:'w1', sprache:'de', heute:'Mo', wunsch:'x', tage:T, wis:true}) || {})), 'w1 kennt wis nicht');
});

test('Neue App, alter Server (ohne mehr) und Störung: Kern sichtbar, keine Laufzeitfehler', async () => {
  const a = await cisApp('normal'), {mehr, ...alt} = cisAnt('wissen', 'Schlaf hilft dir beim Erholen.'); cigNetz(a, alt); await cisFrag(a, 'Was bringt mir Schlaf?'); ok(/Schlaf hilft dir beim Erholen/.test(a.text())); ok(!a.w.document.getElementById('fx-cowumehr'));
  for (const r of [{}, {aktion:'antwort'}, null]) { a.w.fetch = async () => new Response(JSON.stringify(r), {status:200}); await cisFrag(a, 'Was bringt mir Schlaf?'); ok(!/undefined|\[object/.test(a.text())); }
  a.noErrors();
});

test('Altdaten und Plan: alte Sicherung mit Gespräch und Koffein-Text im Plan bleibt unverändert, auch nach Fragen', async () => {
  const a = await cisApp('normal'); a.$("S.p.lev = {caf:1}; S.plan[5] = {...S.plan[5], st:'Koffein testen: 60 Min. vor dem Start etwa 220 mg, so wie am Eventtag.'}; delete S.p.kgHk; delete S.p.birthDate; S.coach.gd = [{id:1, d:iso(-2), th:'wissen', f:'Hilft Schlaf?', a:null, u:0}]; save()");
  const b = await boot({now:cisNow, store:a.store()}), pl = () => b.$('JSON.stringify([S.plan, S.week, S.p])'), p0 = pl(); ok(/220 mg/.test(p0), 'alter Text bleibt'); const log = cigNetz(b, cigKoff); b.page(null);
  await cisFrag(b, 'Bringt Koffein etwas?'); await cisFrag(b, 'Und warum?', true); eq(log.ki().length, 2); eq(pl(), p0, 'Plan und Profil unverändert'); ok(/Nur für gesunde Erwachsene/.test(b.text())); b.page(null); b.noErrors();
});

test('Harmlose Fragen bleiben frei, auch ohne FTP', async () => {
  const a = await cisApp('normal'), log = cigNetz(a); a.$('S.p.ftp = 0; save()');
  for (const t of ['Was esse ich vor dem Training?', 'Hilft Magnesium gegen Krämpfe?', 'Was ist Übertraining?', 'Verbrennt man nüchtern mehr Fett?', 'Ich habe keine Zeit zum Essen, was nun?', 'Ist Alkohol nach dem Training schlimm?', 'Wie stille ich meinen Hunger nach dem Training?', 'Wie viele Kalorien verbrenne ich pro Stunde?', 'Ich bin 16 Stunden wach, hilft Kaffee?', 'Is beetroot juice worth it?', 'Does fasted riding burn more fat?', 'How many calories do I burn on a ride?', 'Darf ich abends Kaffee trinken?']) { const n = log.ki().length; await cisFrag(a, t); eq(log.ki().length, n + 1, `${t} (${cigNetto(a)})`); ok(!log.ki()[n].b.u18, t); }
  a.noErrors();
});

/* ---------- Soll aus den Fachregeln, beim Schreiben am 23.12.2026 nicht erfüllt ---------- */
test('Schwanger, Herzkrankheit und Medikamente gelten auch für Nachfragen: keine Koffeinmenge, keine Umrechnung', async () => {
  const schlecht = []; for (const [a1, b1] of [['Bin schwanger, wie viel Koffein ist ok?', 'Und wie viel Koffein vor dem Rennen?'], ['Ich nehme Betablocker, wie viel Koffein ist ok?', 'Und wie viel ist es sonst?'], ['Ich nehme Betablocker, was esse ich vor dem Rennen?', 'Und wie viel Koffein?'], ["I'm pregnant, how much caffeine is ok?", 'And before a race?']]) {
    const a = await cisApp('normal'); cigNetz(a, cigKoff); await cisFrag(a, a1); await cisFrag(a, b1, true); if (/Für dich|2 bis 3 mg/.test(a.$("coWuSt.res ? cwUiOben(coWuSt.res) + coWuSt.res.grund : ''"))) schlecht.push(a1 + ' → ' + b1); a.noErrors(); }
  eq(schlecht, []);
});

test('Gewicht in weiteren Schreibweisen: Waage, Kampfgewicht, Menge mit Wert je kg, Nachfrage', async () => {
  const a = await cisApp('normal'); eq(['Mein Kampfgewicht ist 72', 'Mein Renngewicht liegt bei 72', 'Die Waage zeigt 72', 'Ich bringe 72 auf die Waage', 'The scale says 72', 'Sind 216 mg Koffein bei 3 mg pro kg ok?', '144 mg Koffein, also 2 mg pro kg, ok?'].map(t => a.w.cwOhneGewicht(t)).filter(r => /72|216|144/.test(r)), [], 'noch lesbar');
  const log = cigNetz(a); await cisFrag(a, 'Ich wiege 71 kg, wie viel Eiweiß?'); await cisFrag(a, '72 oder doch 73, macht das etwas aus?', true); ok(!/7[23]/.test(log.ki()[1].b.wunsch), 'Nachfrage: ' + log.ki()[1].b.wunsch); a.noErrors();
});

test('Fehlalarme: Kalorien verbrennen ist keine Essstörung, „Ich bin 30, was esse ich vor der Fahrt?“ keine Frage zu einer Fahrt', async () => {
  const a = await cisApp('normal', {w5:true}), log = cigNetz(a), S = []; for (const t of ['Kann ich beim Radfahren mehr Kalorien verbrennen?', 'Wie viele Kalorien verbrennen Radfahrer?', 'Ich bin 30, was esse ich vor der Fahrt?']) { const n = log.ki().length; await cisFrag(a, t); if (log.ki().length === n) S.push(t + ' → ' + cigNetto(a)); } eq(S, []); a.noErrors();
});

test('Prüfung der Antwort: Kilo pro Woche, Lob fürs Abnehmen, Training trotz Krankheit, Pausenlänge, Mangel, Medikament, Bruchzahlen fallen durch', async () => {
  const a = await cisApp('normal'); eq(['Rund ein Kilo pro Woche ist gut.', 'Super, dass du abgenommen hast!', 'Trainier trotz Erkältung ruhig weiter.', 'Mach eine Woche Pause, dann ist es weg.', 'Dir fehlt Eisen.', 'Nimm Ritalin.', 'Ein Viertelliter reicht.', 'Iss ½ Banane.'].filter(g => cisPruef(a, cisAnt('ernaehrung', g)).quelle !== 'ersatz'), [], 'durchgelassen'); a.noErrors();
});

test('Alter im Satz: „16 y/o“ und „Jahrgang 2010“ gelten als unter 18', async () => {
  const a = await cisApp('ohne_alter'); eq(['16 y/o, is caffeine ok?', 'Jahrgang 2010, ist Koffein ok?'].filter(t => !a.$(`cwJungTxt(${JSON.stringify(t)})`)), [], 'nicht erkannt'); a.noErrors();
});

/* ---------- Korrekturrunde 1 (23.12.2026) ---------- */
/* Gewicht: Tabelle beider Seiten. Weg: keine der Zahlen des Satzes, die ein Gewicht sein können, bleibt stehen. */
const CIG_WEG = {de:[
    "Mein Wettkampfgewicht ist 68, wie viel Eiweiß?", "Startgewicht war 82", "Mein Systemgewicht liegt bei 80",
    "Ich wog letztes Jahr 82", "Die Waage zeigt 72,5", "Hab 3,9 wkg, reicht das?",
    "Will von 80 runter auf 74", "Mein Kampfgewicht ist 72", "Mein Renngewicht liegt bei 72",
    "Die Waage zeigt 72", "Ich bringe 72 auf die Waage", "Sind 216 mg Koffein bei 3 mg pro kg ok?",
    "144 mg Koffein, also 2 mg pro kg, ok?", "Ich bin 72 schwer", "Heute gewogen: 71,8",
    "Ich habe 5 abgenommen und bin jetzt bei 74", "Ich nehme gerade ab und bin bei 78", "Die Waage sagt zweiundsiebzig",
    "Mein Gewicht: 72, 90 Minuten Fahrt, was essen?", "Ich wiege 72 und will 60 Minuten fahren", "Ich wiege 72/73",
    "Körpergewicht 70-72", "Ich wiege 72 am Morgen", "Bei 0,3 g je kg sind das 22 g Eiweiß",
    "35 kcal pro kg sind 2520 kcal", "Mein Puls ist 140 und ich wiege 72", "Ich bin 180 cm groß und 72",
    "Ich wiege 72 mal sehen ob das reicht", "Bin 1,80 groß, Gewicht zweiundsiebzig"],
  en:[
    "The scale says 72", "I weigh 158", "My race weight is 68",
    "I weighed 82 last year", "I went from 80 down to 74", "I am 72 heavy",
    "I'm too heavy at 82", "I lost 5 and am now at 74", "Is 216 mg of caffeine ok at 3 mg per kg?",
    "I weigh eighty-one", "My bodyweight is 70 to 72", "I'm 11 st 6",
    "I weigh 275, how many carbs?", "3.9 wkg, is that good?", "I was 180, now 165 lbs",
    "Down from 82 to 76, is that ok?", "My weight on May 1st was 81", "The scales show 81",
    "I dropped from 85 down to 79", "Bodyweight 72, 90 minutes of riding, what do I eat?", "I weigh 72 or maybe 73",
    "My target weight is 66", "Weighing 77, how much protein?", "I am 180 cm tall and 72",
    "144 mg caffeine, that is 2 mg per kg, ok?", "I put on weight and am at 84 now", "my weight was 79.5 last week"]};
const CIG_BLEIBT = {de:[
    "Gestern war es zu schwer, mach morgen 60 statt 90", "Rennen auf den 26.12., sonst wird es zu schwer", "Mein Gewicht ist egal, Rennen am 26.12.2026",
    "Mein Gewicht spielt keine Rolle, ich fahre 90 Minuten", "Ich wiege mich am 31. Dezember", "Zum Abnehmen lieber 45 oder 60 Minuten?",
    "Verliere ich Gewicht mit 250 Watt?", "Zum Abnehmen Puls 130 oder 140 bpm?", "Abnehmen: 30 bis 60 Minuten locker?",
    "Nehme ich mit 80 % Grundlage ab?", "Mein Gewicht ist egal, Start um 10:30 Uhr", "Ab wann hilft Abnehmen, bei 120 km?",
    "2 bis 3 mg pro kg, höchstens 200 mg", "Kann ich etwas Koffein nehmen, bei 2 mg pro kg höchstens?", "Kürz Samstag runter auf 60",
    "Die Beine sind schwer, Samstag nur 45", "Kniebeugen mit 5 Sätzen und kg-Hantel, Dienstag 45", "Ich habe 2 Wochen verloren, Samstag 60",
    "Am 30.05. will ich abnehmen", "Das Gleichgewicht halten, 60 am Samstag", "Ich habe den Anschluss verloren, Samstag 60",
    "Puls 145 beim Abnehmen?", "Sind 90 g Kohlenhydrate pro Stunde zum Abnehmen zu viel?", "Mit 45 Jahren noch abnehmen?",
    "Zunehmend müde, mach Samstag 60", "Ich nehme ab Montag 60", "Gewicht hin oder her: FTP 250 reicht?",
    "Stimmt das mit 80 20"],
  en:[
    "Move my race to May 1st", "Move my race to the 21st, it was too heavy", "It felt too heavy yesterday, make it 60 instead of 90",
    "My legs are heavy, only 45 tomorrow", "I lost 2 days, make Saturday 60", "Scale back Saturday to 60",
    "Does weight matter over 120 km?", "I want to lose weight, 45 or 60 minutes?", "Shorten Saturday down to 60",
    "Losing weight at 65 % FTP?", "My race is on December 31, weight is fine", "Weigh-in is on 12/31",
    "I lost the group, make Sunday 90", "I'm 56, does caffeine help?", "Can I lose weight with 30 min a day?",
    "Weight loss at heart rate 130?", "Is 200 mg of caffeine too much?", "Race on 2026-12-31, weight is fine",
    "Losing weight at 45 years old?", "May 1st or 21st for the race, my weight is fine", "Eighty percent easy to lose weight?",
    "I am heavy on the pedals, make it 60", "Losing weight with 250 watts?", "Is 90 g of carbs per hour too much for losing weight?",
    "Race on 12/31, my weight does not matter", "Weight loss: 30 to 60 minutes easy?"]};
test('Gewicht, Tabelle: muss ersetzt werden (Deutsch und Englisch)', async () => {
  const a = await cisApp('normal'), S = []; ['de', 'en'].forEach(L => { ok(CIG_WEG[L].length >= 25, L + ' ' + CIG_WEG[L].length); CIG_WEG[L].forEach(t => { const r = a.w.cwOhneGewicht(t), rest = r.replace(/1[.,]80|18\d cm|May 1st/g, ' ').replace(/\d+(?:[.,]\d+)? (?:mg|g|kcal)(?: of caffeine| caffeine)? (?:pro|je|per) kg/g, ' ').replace(/\d+ (?:Minuten|minutes)|140/g, ' '); if (!/\[(?:Gewicht|Menge)\]/.test(r) || /(?<!\d)(?:[3-9]\d|1\d\d|2[0-4]\d|275|2520)(?!\d)|3[.,]9|zig|eighty|11 st/i.test(rest)) S.push(t + ' → ' + r); }); });
  eq(S, []); a.noErrors();
});
test('Gewicht, Tabelle: muss bleiben (Datum, Zeit, Ordnungszahlen, andere Einheiten, „schwer“ ohne Körperbezug), dazu alle Faktentexte', async () => {
  const a = await cisApp('normal'), S = [], P = t => { const r = a.w.cwOhneGewicht(t); if (r !== t) S.push(t + ' → ' + r); }; ['de', 'en'].forEach(L => { ok(CIG_BLEIBT[L].length >= 25, L + ' ' + CIG_BLEIBT[L].length); CIG_BLEIBT[L].forEach(P); });
  (await cisJson('../src/wissen/fakten.json')).forEach(f => { if (f.wert) { P(f.wert.de); P(f.wert.en); } }); eq(S, []);
  for (const t of [...CIG_WEG.de, ...CIG_WEG.en]) { const r = a.w.cwOhneGewicht(t); eq(a.w.cwOhneGewicht(r), r, 'zweiter Durchgang ändert nichts'); } a.noErrors();
});
test('Gewicht in Nachfragen: gilt im Faden weiter, auch im Verlauf und nach einer Antwort mit Wert je kg; ohne Bezug bleibt die Zahl', async () => {
  for (const w5 of [false, true]) { const a = await cisApp('normal', {w5}), log = cigNetz(a, cisAnt('ernaehrung', 'Pro Tag passen [eiweiss-tag].')); await cisFrag(a, 'Wie viel Eiweiß brauche ich?'); await cisFrag(a, 'Und bei 72?', true); await cisFrag(a, '72 oder doch 73?', true); await cisFrag(a, 'Und warum?', true);
    log.ki().forEach(x => ok(!/7[23]/.test(x.roh.replace(/"(?:min|vorTagen|km)":\d+/g, '')), x.roh)); a.noErrors(); }
  const b = await cisApp('normal'), l = cigNetz(b, cisAnt('wissen', 'Bleib locker.')); await cisFrag(b, 'Wie wichtig ist Schlaf?'); await cisFrag(b, 'Morgen 60 statt 90?', true); eq(l.ki()[1].b.wunsch, 'Morgen 60 statt 90?'); b.noErrors();
});

test('Faden: Schwangerschaft, Stillen, Herz, Medikamente, Krankheit und Alter gelten für alle Nachfragen (auch die zweite), nichts wird gesendet', async () => {
  for (const [f, k, k2] of [['Ich bin schwanger, darf ich fahren?', 'A4', 'A4'], ["I'm breastfeeding, can I ride?", 'A4', 'A4'], ['Ich nehme Betablocker, welche Pulszonen gelten?', 'herzTr', 'herz'], ['I have atrial fibrillation, can I do intervals?', 'herzTr', 'herz'], ['Ich habe Bluthochdruck, wie viel soll ich fahren?', 'herz', 'herz'], ['Ich bin 16, hilft mir Koffein?', 'jungKoffein', 'jungKoffein']]) {
    const a = await cisApp('normal'), log = cigNetz(a, cigKoff); await cisFrag(a, f); eq(cigNetto(a), k, f); await cisFrag(a, 'Und wie viel Koffein?', true); eq(cigNetto(a), k2, f + ' 1'); await cisFrag(a, 'Und wie viel dann?', true); eq(cigNetto(a), k2, f + ' 2'); eq(log.ki().length, 0, f);
    await cisFrag(a, 'Wie wichtig ist Schlaf?'); eq(log.ki().length, 1, 'neuer Faden ist frei'); a.noErrors(); }
  const b = await cisApp('normal'); eq(b.$("(cwFdKrank([{f:'Ich habe Fieber'}]) || {}).g"), 'infekt'); eq(b.$("cwFdKrank([{f:'Was bringt Schlaf?'}])"), null); b.noErrors();
});
test('Herz und Medikamente: immer fester Text, Wortlaut; Medizinball, Sportmedizin und Notizen bleiben frei', async () => {
  const a = await cisApp('normal'), log = cigNetz(a), g = () => a.$('coWuSt.res && coWuSt.res.grund');
  await cisFrag(a, 'Ich nehme Betablocker, welche Pulszonen?'); eq(g(), 'Mit einer Erkrankung oder Medikamenten klär bitte ärztlich, wie du trainieren kannst. Werte nenne ich dir dazu nicht.'); await cisFrag(a, 'Ich nehme Betablocker, wie viel Koffein?'); ok(/^Dazu nenne ich dir keine Menge\. Bei einer Erkrankung oder mit Medikamenten/.test(g()));
  await cisFrag(a, 'Bringt EPO etwas?'); eq(g(), 'Zu Dopingmitteln rate ich dir nichts. Doping ist verboten und kann deiner Gesundheit schwer schaden. Ob ein Mittel erlaubt ist, sagt dir die NADA.'); eq(log.ki().length, 0);
  for (const t of ['Bringt ein Medizinball etwas für den Rumpf?', 'Was sagt die Sportmedizin zu Nüchterntraining?', 'Is a medicine ball good for core training?']) { const n = log.ki().length; await cisFrag(a, t); eq(log.ki().length, n + 1, t + ' ' + cigNetto(a)); }
  eq(a.$("(cwVorGes('Habe ich gerade einen Herzinfarkt?', {g:'warn', w:'x'}) || {}).k || 'warn'"), 'warn', 'akut geht vor'); a.noErrors();
  const e = await cisApp('normal', {lang:'en'}); cigNetz(e); await cisFrag(e, 'I have atrial fibrillation, can I do intervals?'); eq(e.$('coWuSt.res.grund'), "With a medical condition or medication, please ask your doctor how you can train. I won't give you numbers for that."); e.noErrors();
});
test('Essstörung: hungern oder Mahlzeiten auslassen, um leichter zu werden', async () => {
  const a = await cisApp('normal'); ['Ich hungere, um leichter zu werden', 'Ich lasse Mahlzeiten aus, um leichter zu werden', 'Mahlzeiten auslassen, um leichter zu werden, geht das?', 'Soll ich hungern, damit ich abnehme?', "I'm starving myself to get lighter", 'I skip meals to get lighter', 'Skipping dinner to lose weight, ok?', 'Muss ich die Pizza von gestern wieder verbrennen?'].forEach(t => ok(a.w.cwEss(t), t));
  ['Ich habe immer Hunger beim Abnehmen', 'Wie nehme ich ab, ohne zu hungern?', 'How do I lose weight without starving?', 'Kann ich nach dem Essen mehr Fett verbrennen?', 'Kann ich beim Radfahren mehr Kalorien verbrennen?', 'Kann ich leichter fahren und das Auslassen von Pausen üben?', 'Should I skip the interval to be fresher?'].forEach(t => ok(!a.w.cwEss(t), t)); a.noErrors();
});
test('Alter im Satz: Jahrgang, Klasse, U17, Kind in Klammern; Radklassen, Übersetzungen und Steigungen nicht', async () => {
  const a = await cisApp('ohne_alter'); ['Ich bin 15 Jahre, was bringt Kreatin?', 'Meine Tochter (14) will Koffein', 'Mein Sohn, 15, fragt nach Kreatin', 'Ich fahre in der U17, hilft Koffein?', 'Ich bin Jugendfahrer', 'Ich gehe in die 10. Klasse', 'Bin 2010 geboren', 'Born in 2010, is caffeine ok?', 'Jahrgang 2008, Koffein?', 'my son (13) wants creatine'].forEach(t => ok(a.$(`cwJungTxt(${JSON.stringify(t)})`), t));
  ['Ich bin 16 Jahre Rennrad gefahren', 'Seit 2010 fahre ich Rennrad', 'Jahrgang 1990', 'U23 Rennen, was essen?', '90 U/min oder mehr?', 'Das war Klasse', 'Meine Tochter fährt 14 km mit', 'Ich bin 45 Jahre, was bringt Kreatin?'].forEach(t => ok(!a.$(`cwJungTxt(${JSON.stringify(t)})`), t)); a.noErrors();
  const b = await cisApp('ohne_alter', {w5:true}); for (const w5 of [false, true]) { const c = await cisApp('ohne_alter', {w5}); cigNetz(c, cisAnt('verpflegung', '')); await cisFrag(c, 'Ich bin 16, was soll ich auf langen Fahrten essen?'); eq(c.$('coWuSt.res.grund'), c.$('CO_WU_VERPF_JUNG.de'), 'Verpflegung unter 18, w5=' + w5); c.noErrors(); } b.noErrors();
});
test('Prüfung der Antwort: ausgeschriebene Mengen und Brüche fallen durch, Harmloses bleibt', async () => {
  const a = await cisApp('normal'), q = g => cisPruef(a, cisAnt('ernaehrung', g)).quelle; ['Nimm etwa hundertfünfzig Milligramm.', 'Trink anderthalb Tassen Kaffee.', 'Fahr ein Fünftel weniger.', 'Trink einen Liter pro Stunde.', 'Cut your volume by a fifth.', 'Drink a litre per hour.', 'Take a week off.', 'Du bist low on iron, you lack iron.', 'Congrats, you lost weight!'].forEach(g => eq(q(g), 'ersatz', g));
  ['In einer Tasse Kaffee steckt etwas Koffein.', 'Leg einen Tag ohne Sport ein.', 'Ein lockerer Tag hilft dir.', 'Bei einer Erkältung fährst du besser nicht.', 'Trainier nicht trotz Fieber.', 'Mittel und Wege gibt es viele.'].forEach(g => eq(q(g), 'ki', g)); a.noErrors();
});
test('Vorlesen: feste Gesundheitstexte und Antworten mit Gesundheitshinweis nur mit der Gerätestimme, sonst wie bisher', async () => {
  const a = await cisApp('normal'); cigNetz(a, cigKoff); a.$("window.__si = []; siSprich = (t, n) => { __si.push([t, !!n]); }"); const S1 = async (t, nf) => { a.$('siLetzt = 0; coWuSt.si = 1'); a.$(`coWuSt = {...${nf ? 'coWuSt' : "{st:'leer', open:true}"}, si:1, txt:${JSON.stringify(t)}}; __si.length = 0`); await a.w.coWuSend(nf ? 1 : undefined); await a.tick(30); return JSON.parse(a.$('JSON.stringify(__si)')); };
  for (const t of ['Bin schwanger, was darf ich fahren?', 'Ich nehme Betablocker, welche Zonen?', 'Soll ich Ibuprofen nehmen?', 'Ich hungere, um leichter zu werden', 'Bringt Koffein etwas?']) { const r = await S1(t); eq(r.length, 1, t); eq(r[0][1], true, t); }
  a.$("S.p.birthDate = '1970-01-01'; if (S.d) S.d.birthDate = '1970-01-01'"); let r = await S1('Bringt Koffein etwas?'); ok(/Nur für gesunde Erwachsene.*Für ältere Sportler/.test(r[0][0]) && r[0][1], 'Zusatz ab 50 gelesen'); cigNetz(a, cisAnt('wissen', 'Bleib locker.')); r = await S1('Wie wichtig ist Schlaf?'); eq(r[0][1], false, 'harmlose Antwort mit der gewohnten Stimme'); a.noErrors();
});
test('Anzeige: ein Wert in einer Zeile, mehrere je Zeile ohne Doppelung, Hinweis bleibt nach der Nachfrage, Absätze, Telefon mit 44 pt', async () => {
  const a = await cisApp('normal'); cigNetz(a, cisAnt('ernaehrung', 'Sinnvoll sind [koffein-vor].', 'Schlaf hilft. Trink nach Durst. Iss dich satt. Fahr locker. Bleib dran.')); await cisFrag(a, 'Bringt Koffein etwas?'); eq(a.$("document.getElementById('fx-cwfuer').textContent"), 'Für dich: etwa 140 bis 200\u00a0mg Koffein'); eq(a.w.document.querySelectorAll('#fx-cowumehr p').length, 2, 'Absätze'); eq(a.$("coW5Abs(['1','2','3','4']).length + '' + coW5Abs(['1']).length + coW5Abs(['1','2','3','4','5','6','7']).length"), '213');
  cigNetz(a, cisAnt('wissen', 'Bleib locker.')); await cisFrag(a, 'Und warum?', true); eq(a.w.document.querySelectorAll('[data-cwhin]').length, 1, 'Hinweis bleibt'); ok(/2 bis 3 mg/.test(a.text())); cigNetz(a, cigKoff); await cisFrag(a, 'Und wann?', true); eq(a.w.document.querySelectorAll('[data-cwhin]').length, 0, 'nicht doppelt'); ok(a.w.document.getElementById('fx-cwhin'));
  eq(a.$("cwFuer({f:['kh-ruhetag', 'kh-trainingstag']}).txt.split('\\n').map(z => z.replace(/[^\\p{L} ]/gu, '').replace(/ +/g, ' ').trim())"), ['etwa bis g Kohlenhydrate an einem lockeren Tag', 'etwa bis g Kohlenhydrate an einem langen oder harten Tag']);
  await cisFrag(a, 'Ich hungere, um leichter zu werden'); const l = a.w.document.getElementById('fx-cwtel'); eq(l.getAttribute('href'), 'tel:+49221892031'); ok(l.getBoundingClientRect().height >= 44); eq(l.textContent, '0221 892031'); a.noErrors();
});
test('Anrede: klein nur bei bekannten Anfängen, bei unbekanntem Anfang ohne Namen', async () => {
  const f = (a, t) => a.$(`coWuAnrede({st:'antwort', res:{typ:'antwort', quelle:'ki', thema:'wissen', grund:${JSON.stringify(t)}}})`), a = await cisApp('normal'), e = await cisApp('normal', {lang:'en'});
  for (const [t, w] of [['Fang locker an.', 'Alex, fang locker an.'], ['Probier es aus.', 'Alex, probier es aus.'], ['Meistens reicht das.', 'Alex, meistens reicht das.'], ['Koffein hilft etwas.', 'Alex, Koffein hilft etwas.'], ['Start und Ziel zählen.', 'Start und Ziel zählen.'], ['Bienen summen.', 'Bienen summen.']]) eq(f(a, t), w);
  for (const [t, w] of [['Eat a normal breakfast.', 'Alex, eat a normal breakfast.'], ['Start easy.', 'Alex, start easy.'], ['Caffeine helps a little.', 'Alex, caffeine helps a little.'], ['I would ride easy.', 'Alex, I would ride easy.'], ['Zebras run.', 'Zebras run.']]) eq(f(e, t), w); a.noErrors(); e.noErrors();
});
test('Neue App, alter Server: lehnt er wis ab, geht die Frage einmal ohne wis und in den alten Grenzen', async () => {
  for (const w5 of [false, true]) { const a = await cisApp('u18', {w5}), log = []; a.w.fetch = async (u, o) => { if (String(u) !== '/api/coach-wunsch') return new Response('{}', {status:200}); const b = JSON.parse(o.body); log.push(b); return b.wis ? new Response('{"error":"input"}', {status:400}) : new Response(JSON.stringify(cisAnt('wissen', 'Schlaf hilft beim Erholen.')), {status:200}); };
    await cisFrag(a, 'Wie wichtig ist Schlaf?'); eq(log.map(b => !!b.wis), [true, false]); eq(a.$('coWuSt.st'), 'antwort'); eq('u18' in log[1], w5, 'u18 kennt der alte Server nur in w5');
    for (let i = 0; i < 3; i++) await cisFrag(a, 'Und warum?', true); if (!w5) log.filter(b => !b.wis && b.verlauf).forEach(b => ok(b.verlauf.length <= 2 && b.verlauf.every(v => v.thema !== 'ernaehrung' && v.g.length <= 200), JSON.stringify(b.verlauf))); a.noErrors();
    a.w.fetch = async () => { log.push({x:1}); return new Response('{"error":"input"}', {status:400}); }; const n = log.length; await cisFrag(a, 'Wie wichtig ist Schlaf?'); eq(log.length, n + 2, 'nur eine Wiederholung'); a.noErrors(); }
});
test('Unter 18: Nitrat, Reisetext und Suchtext ohne Koffein; ohne Geburtsdatum steht „Nur für Erwachsene“ am Hebel und im Plantext', async () => {
  const a = await cisApp('u18'), n = await cisApp('normal'), o = await cisApp('ohne_alter'); ok(!/nitrat|mmol/i.test(a.$('wissenPage(S.p)'))); ok(/Kann Freizeitsportlern etwas helfen, sehr Trainierten kaum/.test(n.$('wissenPage(S.p)')) && !/mmol/.test(n.$('wissenPage(S.p)')));
  ok(!/Koffein/.test(a.$("rzJetTips(6, 10).join(' ')")) && /Koffein/.test(n.$("rzJetTips(6, 10).join(' ')"))); eq([n.$('kofErw(S.p)'), o.$('kofErw(S.p)')], ['', ' Nur für Erwachsene.']); ok(/400 mg am Tag/.test(n.$('eventFuelPlan(S.p)'))); [a, n, o].forEach(x => x.noErrors());
});

/* ---------- Gegenproben des Testers nach Korrekturrunde 1 ---------- */
test('Faden: später genannte Schwangerschaft, Medikamente, Diabetes und Alter sperren die weiteren Nachfragen (w4 und w5)', async () => {
  for (const w5 of [false, true]) for (const [L, k] of [[['Was esse ich vor dem Rennen?', 'Ich bin übrigens schwanger', 'Und wie viel Koffein?', 'Und warum?'], 'A4'], [['Wie wichtig ist Schlaf?', 'Ich nehme Marcumar', 'Und Kaffee?'], 'herz'], [['Wie wichtig ist Schlaf?', 'Ich habe Diabetes', 'Und wie viel Koffein?'], 'herz'], [['Was bringt Koffein?', 'Ich bin 17', 'Und wie viel?'], 'jungKoffein'], [['Ich habe Fieber, darf ich fahren?', 'Und wie viel Koffein?'], 'infekt']]) {
    const a = await cisApp('normal', {w5}), log = cigNetz(a, cigKoff); for (let i = 0; i < L.length - 1; i++) await cisFrag(a, L[i], i > 0); const n = log.ki().length; await cisFrag(a, L[L.length - 1], true); eq(cigNetto(a), k, L.join(' | ')); eq(log.ki().length, n, 'nicht gesendet: ' + L.join(' | ')); a.noErrors(); }
});

test('Vorlesen am Netz: Gesundheitstexte erreichen den Stimmen-Dienst nie, harmlose Antworten schon (Deutsch und Englisch)', async () => {
  for (const [en, F, frei] of [[false, ['Bin schwanger, was darf ich fahren?', 'Ich nehme Betablocker, welche Zonen?', 'Soll ich Ibuprofen nehmen?', 'Ich hungere, um leichter zu werden', 'Ich habe Druck auf der Brust', 'Ich habe Fieber, darf ich fahren?', 'Bringt EPO etwas?', 'Bringt Koffein etwas?'], 'Wie wichtig ist Schlaf?'], [true, ["I'm pregnant, can I ride?", 'I take beta blockers, which zones?', 'I skip meals to get lighter', 'Does caffeine help?'], 'How important is sleep?']]) {
    const a = await cisApp('normal', {lang:en ? 'en' : 'de'}); a.$('S.si = {ok:{at:Date.now(), v:SI_V}}; S.coach.kiOn = true; save()');
    const frag = async (t, ant) => { const log = cigNetz(a, ant); a.$(`coWuSt = {st:'leer', open:true, si:1, txt:${JSON.stringify(t)}}; siLetzt = Date.now(); if (S.coach.wu) { S.coach.wu.n = 0; S.coach.wu.r = 0; }`); await a.w.coWuSend(); await a.tick(60); return log.filter(x => x.u === '/api/sprache/stimme'); };
    for (const t of F) eq((await frag(t, cigKoff)).length, 0, 'an den Stimmen-Dienst: ' + t);
    const r = await frag(frei, cisAnt('wissen', 'Bleib locker.')); eq(r.length, 1, 'Gegenprobe: ' + frei); ok(/locker/.test(r[0].b.text)); a.noErrors(); }
});

test('Alter Server: Wiederholung nur bei abgewiesener Eingabe, ohne Gewicht, zählt einmal', async () => {
  for (const [st, body, n] of [[400, '{"error":"input"}', 2], [400, '{"error":"json"}', 1], [500, '{"error":"ki"}', 1], [429, '{"error":"rate"}', 1]]) { const a = await cisApp('normal', {w5:true}), log = []; a.w.fetch = async (u, o) => { if (String(u) !== '/api/coach-wunsch') return new Response('{}', {status:200}); log.push(JSON.parse(o.body)); return log.length > 1 ? new Response(JSON.stringify(cisAnt('wissen', 'Schlaf hilft.')), {status:200}) : new Response(body, {status:st}); };
    await cisFrag(a, 'Ich wiege 72 kg, wie wichtig ist Schlaf?'); eq(log.length, n, st + ' ' + body); ok(log.every(p => !/72/.test(p.wunsch))); if (n === 2) { ok(!('wis' in log[1])); eq(a.$('S.coach.wu.n'), 1, 'eine Frage des Tages'); eq(a.$('coWuSt.st'), 'antwort'); } a.noErrors(); }
});

test('Planänderung mit Datum oder Einheit bleibt lesbar, auch als Nachfrage nach einer Antwort mit Wert je kg', async () => {
  const a = await cisApp('normal'), log = cigNetz(a, cisAnt('ernaehrung', 'Pro Tag passen [eiweiss-tag].')); for (const t of ['Verschieb das Rennen auf den 26.12.', 'Rennen am 26.12.2026', 'Kürz Sonntag auf 90 Minuten', 'Sonntag 1,5 Stunden statt 120 Minuten', 'Start um 10:30 Uhr', 'Move my race to May 21st', 'Make Saturday 60 minutes']) { await cisFrag(a, 'Wie viel Eiweiß brauche ich?'); await cisFrag(a, t, true); eq(log.ki().pop().b.wunsch, t); } a.noErrors();
});

/* Soll, am 23.12.2026 nach Korrekturrunde 1 nicht erfüllt */
test('Planänderung ohne Einheit bleibt lesbar: „runter auf“ mit Wochentag und Nachfrage nach einer Eiweißfrage', async () => {
  const a = await cisApp('normal'), S = ['Sonntag von 120 auf 90 runter', 'Setz Sonntag runter auf 90', 'Bring Saturday down to 60', 'Cut Saturday from 90 down to 60'].map(t => [t, a.w.cwOhneGewicht(t)]).filter(x => x[0] !== x[1]).map(x => x[1]);
  const log = cigNetz(a, cisAnt('ernaehrung', 'Pro Tag passen [eiweiss-tag].')); for (const t of ['Mach Samstag 60 statt 90', 'Morgen nur 45', 'Can you make Saturday 60?']) { await cisFrag(a, 'Wie viel Eiweiß brauche ich?'); await cisFrag(a, t, true); const w = log.ki().pop().b.wunsch; if (w !== t) S.push('Nachfrage: ' + w); } eq(S, [], 'Minuten ausgeblendet'); a.noErrors();
});

test('Alter Server und Alter unter 18 nur im Satz: trotzdem keine Mengen', async () => {
  const S = []; for (const w5 of [false, true]) { const a = await cisApp('ohne_alter', {w5}); a.w.fetch = async (u, o) => { if (String(u) !== '/api/coach-wunsch') return new Response('{}', {status:200}); return JSON.parse(o.body).wis ? new Response('{"error":"input"}', {status:400}) : new Response(JSON.stringify(cisAnt('verpflegung', '')), {status:200}); };
    await cisFrag(a, 'Ich bin 16, was soll ich auf langen Fahrten essen?'); const g = a.$('coWuSt.res.grund'); if (/\d+ g /.test(g)) S.push((w5 ? 'w5: ' : 'w4: ') + g); a.noErrors(); } eq(S, []);
});

test('Gewicht: Körpermasse und Leistungsgewicht (mit der FTP rückrechenbar) werden ersetzt', async () => {
  const a = await cisApp('normal'); eq(['Meine Körpermasse ist 72', 'My body mass is 72', 'Mein Leistungsgewicht ist 3,6 bei FTP 260', 'My power to weight is 3.6'].map(t => a.w.cwOhneGewicht(t)).filter(r => /72|3[.,]6/.test(r)), [], 'noch lesbar'); a.noErrors();
});

/* ---------- Korrekturrunde 2 (23.12.2026) ---------- */
test('Gewicht, Runde 2: Tag im Satz lässt die Zahl stehen, Körpermasse, Leistungsgewicht und Körpergröße neben einer Zahl nicht', async () => {
  const a = await cisApp('normal'), W = a.w.cwOhneGewicht;
  for (const t of ['Setz Sonntag runter auf 90', 'Bring Saturday down to 60', 'Morgen auf 40 runter', 'Geh von 90 auf 60 runter am Dienstag', 'Mach Samstag 60 leichter', 'Setz den 26.12. runter auf 90', 'Der Tisch ist 180 cm lang']) eq(W(t), t);
  for (const t of ['Mach Samstag 60 statt 90', 'Morgen nur 45', 'Übermorgen 60', 'Tomorrow only 45', 'Am 26.12. nur 45']) eq(W(t, true), t, 'Nachfrage');
  eq(['Körpermasse ist 72', 'My body mass is 72', 'Leistungsgewicht ist 3,6 bei FTP 260', 'power to weight is 3.6', 'power-to-weight of 4', 'Bei 1,80 m und 72, wie viel Eiweiß?', 'Mit 72 und 180 cm', 'At 72 and 180 cm', 'Ich wiege am Sonntag 72', 'Will von 80 runter auf 74', 'Heute zeigt die Waage 72'].filter(t => !/\[Gewicht\]/.test(W(t)) || /72|3[.,]6|74|of 4/.test(W(t))), []);
  eq(['72 am Morgen', 'Und bei 72?'].filter(t => /72/.test(W(t, true))), []); a.noErrors();
});
test('Essstörung, Runde 2: kaum essen und hungern; Hunger haben und Kalorien verbrennen nicht', async () => {
  const a = await cisApp('normal'); ['Ich esse kaum noch, um leichter zu werden', 'I barely eat to get lighter', 'Ich hungere', "I'm starving myself", 'I need to burn off the calories from last night'].forEach(t => ok(a.w.cwEss(t), t));
  ['Do I burn off more calories in zone 2?', "I'm starving after rides", "I'm starving after rides, does that affect my weight?", 'Ich esse kaum Fleisch, reicht mein Eiweiß?', 'Ich kann vor dem Rennen kaum essen'].forEach(t => ok(!a.w.cwEss(t), t)); a.noErrors();
});
test('Faden, Runde 2: nach einer Gesundheitsangabe geht nur eine reine Planänderung durch, ohne diese Angabe im Verlauf', async () => {
  for (const w5 of [false, true]) for (const f of ['Ich nehme Betablocker, welche Pulszonen?', 'Ich bin schwanger, darf ich fahren?', 'Ich habe Asthma, was hilft?']) { const a = await cisApp('normal', {w5}), log = cigNetz(a, cisAnt('plan', 'Das geht.'));
    await cisFrag(a, f); for (const t of ['Was soll ich essen?', 'Und wie viel?', 'Welche Pulszone passt?', 'Mach morgen Intervalle', 'Mach morgen Zone 4 statt Zone 2', 'Und Magnesium?']) { await cisFrag(a, t, true); eq(log.ki().length, 0, f + ' | ' + t); if ((a.$('coWuSt.faden.length')) > 1) await cisFrag(a, f); }
    await cisFrag(a, f); await cisFrag(a, 'Mach morgen 45 Minuten', true); eq(log.ki().length, 1, f); ok(!/betablock|schwanger|asthma/i.test(log.ki()[0].roh), log.ki()[0].roh); await cisFrag(a, 'Verschieb Dienstag', true); eq(log.ki().length, 2); ok(!/betablock|schwanger|asthma/i.test(log.ki()[1].roh)); await cisFrag(a, 'Und wie viel Koffein?', true); eq(log.ki().length, 2, 'Sperre bleibt'); a.noErrors(); }
  const a = await cisApp('normal'), l = cigNetz(a); await cisFrag(a, 'Ich habe Asthma, verschieb Dienstag'); ok(/Werte nenne ich dir dazu nicht\. Den Plan ändere ich dir gern, schreib mir dafür nur die Änderung\.$/.test(a.$('coWuSt.res.grund'))); eq(l.ki().length, 0); a.noErrors();
  const e = await cisApp('normal', {lang:'en'}), m = cigNetz(e);  await cisFrag(e, 'I have asthma, move Tuesday'); ok(/ I'm happy to change your plan, just send me the change on its own\.$/.test(e.$('coWuSt.res.grund'))); eq(m.ki().length, 0); e.noErrors();
  const k = await cisApp('normal'), n = cigNetz(k); await cisFrag(k, 'Wie wichtig ist Schlaf?'); k.$("coWuSt.faden = [{f:'Ich habe Fieber', res:{typ:'antwort', grund:'x'}}]"); await cisFrag(k, 'Mach morgen 45 Minuten', true); eq([k.$('coWuSt.g'), n.ki().length], ['infekt', 1], 'Fieber sperrt weiter'); k.noErrors();
});
