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
  for (const [k, t, m] of [[40, 'etwa 80 bis 120 mg (Obergrenze 200 mg)', [80, 120]], [60, 'etwa 120 bis 180 mg (Obergrenze 200 mg)', [120, 180]], [67, 'etwa 130 bis 200 mg (Obergrenze 200 mg)', [130, 200]], [80, 'etwa 160 bis 200 mg (Obergrenze 200 mg)', [160, 200]], [100, 'höchstens 200 mg', [200, 200]], [120, 'höchstens 200 mg', [200, 200]]]) { eq(F(a, k), 'Koffein: ' + t, k + ' kg'); eq(a.$('kofMg(S.p)'), m, 'Plan ' + k); }
  for (const k of [39, 121, 0]) { eq(F(a, k), '', k + ' kg'); eq(a.$('kofMg(S.p)'), null, 'Plan ' + k); }
  eq(F(e, 80), 'Caffeine: about 160 to 200 mg (limit 200 mg)'); eq(F(e, 100), 'Caffeine: at most 200 mg'); a.noErrors(); e.noErrors();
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

test('Nachfragen: Wissen w4 fünf, w5 sechs, Planfragen ohne erweiterte Zustimmung weiter zwei', async () => {
  for (const [w5, th, max] of [[false, 'wissen', 5], [false, 'ernaehrung', 5], [true, 'wissen', 6], [false, 'plan', 2]]) {
    const a = await cisApp('normal', {w5}), log = cigNetz(a, cisAnt(th, 'Bleib locker.')); await cisFrag(a, 'Wie trinke ich bei Hitze?');
    for (let i = 0; i < max; i++) { eq(a.$('coWuNfKann(coWuSt)'), true, `${th} w5=${w5}: Nachfrage ${i + 1}`); await cisFrag(a, 'Und warum?', true); }
    eq(a.$('coWuNfKann(coWuSt)'), false, th + ': Schluss'); await cisFrag(a, 'Und warum?', true); eq(log.ki().length, max + 1, 'nicht mehr gesendet'); a.noErrors(); }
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
