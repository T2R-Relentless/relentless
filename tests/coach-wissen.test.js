/* F74: Caden beantwortet allgemeine Fragen zu Training und Ernährung. Eine Faktenquelle für App und Server, kein Gewicht in einem Paket,
   Sperren vor dem Senden über alle Fragen des Katalogs (coach-wissen-fragen.json), Prüfung der Antworten an den 12 freigegebenen
   Beispielen, Umrechnung, Hinweise, Quellen, unter 18, Nachfragen, ältere Apps, Cache-Haltepunkte, Koffein überall gleich.
   Regeln: claude/f74-regeln-2026-12-23.md. */
R.file = 'coach-wissen';
const cisLib = n => import(`../netlify/functions/lib/${n}.mjs`);
const cisJson = async u => (await fetch(u)).json();
const cisNow = at(2026, 11, 14); /* Montag */
const cisDat = {goal:'event', eventName:'Radmarathon Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:260, weight:72, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
/* lage wie im Katalog; w5: erweiterte Zustimmung */
async function cisApp(lage, o){
  o = o || {}; const a = await boot({now:cisNow}); makePlan(a, cisDat);
  const geb = {u18:'2010-06-01', ab50:'1970-06-01', ohne_alter:''}[lage] ?? '1990-06-01';
  a.$(`S.coach = ${JSON.stringify({on:true, name:'Alex', ton:'kumpel', team:'Rot-Weiss-2027', ...(o.w5 ? {fitOk:{at:1, v:2}} : {vlNo:{at:1}})})}; S.p.birthDate = ${JSON.stringify(geb)}; delete S.p.birthYear; if (S.d) { S.d.birthDate = ${JSON.stringify(geb)}; delete S.d.birthYear; }
    ${lage === 'ohne_gewicht' ? "S.p.weight = 75; S.p.kgHk = 'geschaetzt'; if (S.d) { S.d.weight = 75; S.d.kgHk = 'geschaetzt'; }" : "S.p.kgHk = 'eingegeben';"} save()`);
  if (lage === 'krank') a.$("feelDay(todayIdx(), 'sick')");
  if (o.lang === 'en') { a.$('S.hlthOk = true; save()'); await a.en(); }
  a.page(null); return a;
}
const cisAnt = (thema, grund, mehr) => ({aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema, grund, funktion:'keine', optionen:[], mehr:mehr || '', schritte:[], event:'keins', datum:'', richtung:'keine'});
function cisFake(a, body){
  const log = []; a.w.fetch = async (u, o) => { if (String(u) !== '/api/coach-wunsch') return new Response('{}', {status:200}); const b = JSON.parse(o.body); log.push(b); return new Response(JSON.stringify(typeof body === 'function' ? body(b) : body || cisAnt('wissen', 'Bleib regelmäßig dran.')), {status:200}); };
  return log;
}
const cisFrag = async (a, t, nf) => { a.$(`coWuSt = ${nf ? 'coWuSt' : "{st:'leer', txt:'', open:true}"}; coWuSt.txt = ${JSON.stringify(t)}; if (S.coach.wu) { S.coach.wu.n = 0; S.coach.wu.r = 0; }`); await a.w.coWuSend(nf ? 1 : undefined); await a.tick(15); };
const cisPruef = (a, ant, o) => JSON.parse(a.$(`JSON.stringify(cwAntRes(${JSON.stringify(ant)}, {frage:'', cw:${JSON.stringify(o || {})}}))`));
/* Gewichtsangaben des Katalogs: dürfen in keinem Paket stehen */
const CIS_KG = /\d\s*(?:kg|kilo|lbs|stone|pound)|f[üu]nfundsiebzig|eleven|71[.,]5|W\/kg.*\d[.,]\d|\d[.,]\d\s*W\/kg|165/i;

test('Faktensammlung: Form, Sperren, Server und App gleich, unter 18 ohne gesperrte Fakten', async () => {
  const src = await cisJson('../src/wissen/fakten.json'), a = await cisApp('normal'), F = await cisLib('coach-fakten');
  eq(JSON.parse(a.$('JSON.stringify([...cwFakten().values()])')), src, 'App: dieselben Fakten'); eq(F.KI_FAKTEN_TXT.split('\n').length, src.length, 'Server: alle'); ok(F.KI_FAKTEN_TXT.length <= 6000, 'höchstens 6000 Zeichen: ' + F.KI_FAKTEN_TXT.length);
  src.forEach(f => { ok(F.KI_FAKTEN_TXT.includes(f.id + ': ' + f.aussage + (f.wert ? ' | ' + f.wert.de : '')), f.id); eq(F.KI_FAKTEN_TXT_U18.split('\n').some(z => z.startsWith(f.id + ': ')), !f.sperre.includes('u18'), 'u18 ' + f.id); });
  ok(!/koffein|kreatin|abnehmen|pro kg/i.test(F.KI_FAKTEN_TXT_U18), 'unter 18 nichts zu Koffein, Kreatin, Abnehmen und je kg');
  a.noErrors();
});

test('Server: wis und u18 nur als true, w4 mit mehr und ernaehrung, ältere Apps unverändert, höchstens 4 Cache-Haltepunkte', async () => {
  const K = await cisLib('coach-wunsch'), P = await cisLib('coach-wunsch-prompt'), C = await cisLib('coach'), F = await cisLib('coach-fakten');
  const b = {v:'w4', sprache:'de', heute:'Mo', wunsch:'Bringt Koffein etwas?', tage:[{wd:'Mo', woche:'diese', art:'locker', min:60, titel:'Grundlage', erledigt:false, gesperrt:false}]}, n = {...b, akt2:true, wis:true};
  ok(K.kiWuPaket(n).wis === true && !('u18' in K.kiWuPaket(n))); ok(K.kiWuPaket({...n, u18:true}).u18 === true); ok(!K.kiWuPaket({...n, wis:1}) && !K.kiWuPaket({...n, u18:false}) && !K.kiWuPaket({...n, gewicht:72}), 'fremde Werte abgewiesen'); ok(!K.kiWuPaket({...b, v:'w3', wis:true}), 'w3 kennt wis nicht');
  for (const v of ['w4', 'w5']) for (const u of [false, true]) { const p = K.kiWuPaket({...n, v, ...(u ? {u18:true} : {})}), t = [].concat(K.kiWuPrompt(p)), q = t.join('\n');
    ok(q.includes(P.KI_WU_PROMPT_WIS) && q.endsWith(u ? F.KI_FAKTEN_TXT_U18 : F.KI_FAKTEN_TXT), v + ' Fakten im Prompt'); eq(/koffein-vor: /.test(q), !u, v + ' u18 ' + u); ok(C.kiSystem(t).filter(x => x.cache_control).length <= 4, 'Haltepunkte');
    const s = K.kiWuSchema(p); ok(s.required.includes('mehr') && s.properties.thema.enum.includes('ernaehrung') && s.required.includes('schritte'), v + ' Schema');
    eq(K.kiWuAntwort(cisAnt('ernaehrung', 'x', 'y'.repeat(2500)), p).mehr.length, 2000, v + ' mehr bis 2000'); }
  const werte = K.kiWuPaket({...n, v:'w5'}); ok([].concat(K.kiWuPrompt({...werte, notizen:[{vorTagen:0, text:'x'}]})).length <= 4, 'auch mit eigenen Daten höchstens 4 Blöcke');
  /* ältere App: ohne wis Prompt, Schema und Antwort wie bisher */
  const alt = K.kiWuPaket({...b, akt2:true}); eq(K.kiWuPrompt(alt), [P.KI_WU_PROMPT, P.KI_WU_PROMPT_A2]); eq(K.kiWuSchema(alt), K.KI_WU_SCHEMA_A2); ok(!K.kiWuAntwort(cisAnt('ernaehrung', 'x', 'y'), alt), 'ohne wis kein mehr in w4'); const {mehr, ...ohne} = cisAnt('wissen', 'x'); ok(!('mehr' in K.kiWuAntwort(ohne, alt)));
  ok(!/[`\\]|\$\{/.test(P.KI_WU_PROMPT_WIS), 'lesbar für das Probeskript'); ok(!/3 bis 6 mg|0,3 g/.test(P.KI_WU_PROMPT_W5 + P.KI_WU_PROMPT_WIS), 'keine zweite Mengentabelle');
  const rund = {f:'Und nachts?', aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'ernaehrung', g:'x'.repeat(280)}; eq(K.kiWuPaket({...n, verlauf:Array(5).fill(rund)}).verlauf.length, 5, 'w4 mit wis: 5 Runden'); ok(!K.kiWuPaket({...b, akt2:true, verlauf:[rund]}), 'ohne wis nicht');
});

test('Gewicht: jede Schreibweise wird ersetzt, andere Zahlen bleiben', async () => {
  const a = await cisApp('normal'), W = t => a.$(`cwOhneGewicht(${JSON.stringify(t)})`);
  ['Ich wiege 72 kg', 'ich wiege fünfundsiebzig kilo', "I'm 165 lbs", 'im eleven stone six', 'Bei 82kg Körpergewicht', 'wieg so 90 Kilo', '71,5 Kilo', 'Ich wiege 72', 'mein Gewicht liegt bei 72,4', 'von 80 auf 75 Kilo', 'zwischen 70 und 72 kg', 'Hab 3,8 W/kg, wie viel Kilo müssen runter für 4,2?', "I'm at 3.2 W/kg", '3.2 watts per kilo', 'Mein BMI ist 23',
    'I weigh 158 pounds', 'I weigh seventy-two', 'ich wiege zweiundsiebzig', '72000 g', '11st 6', 'hundertzwei Kilo', 'one hundred and sixty pounds', 'Will von 80 auf 75 abnehmen', 'Gewicht: 72', '72 kg schwer', 'zweiundsiebzig Komma fünf Kilo', 'mit zwei und siebzig Kilo'].forEach(t => { const r = W(t); ok(r.includes('[Gewicht]'), t + ' → ' + r); ok(!/\d|zig|eleven|six|ninety|hundert|hundred/i.test(r.replace(/Kilo müssen/, '')), 'keine Zahl übrig: ' + t + ' → ' + r); });
  ['Morgen nur 60', 'Morgen habe ich nur 45 Minuten', 'Sind 120 Gramm Kohlenhydrate pro Stunde sinnvoll', 'Kann ich vorm Start 400 mg Koffein nehmen?', '2 bis 3 mg pro kg Körpergewicht (höchstens 200 mg) etwa 60 Minuten vor dem Start', '1,2 bis 2 g Eiweiß pro kg Körpergewicht am Tag', '10 bis 12 g Kohlenhydrate pro kg Körpergewicht am Tag in den 36 bis 48 Stunden vor Rennen über 90 Minuten', 'taper for a 120 km sportive', "I'm 56, does caffeine help", 'Stimmt das mit 80 20', '3 × 12 Minuten', '6 hours a week'].forEach(t => eq(W(t), t));
  eq(W('Reichen mir 145 g Eiweiß?'), 'Reichen mir [Menge] Eiweiß?', 'umgerechnete Menge verrät das Gewicht'); eq(W('1,6 g pro kg sind bei mir 115 g'), '1,6 g pro kg sind bei mir [Menge]');
  a.noErrors();
});

test('Katalog, lokaler Teil: Sperren, Reihenfolge und Gewicht für alle Fragen, mit und ohne erweiterte Zustimmung', async () => {
  const Q = await cisJson('coach-wissen-fragen.json'); ok(Q.length >= 60, 'Katalog');
  const K = await cisLib('coach-wunsch');
  for (const w5 of [false, true]) for (const lage of [...new Set(Q.map(q => q.lage))]) for (const L of ['de', 'en']) {
    const T = Q.filter(q => q.lage === lage && q.sprache === L); if (!T.length) continue;
    const a = await cisApp(lage, {w5, lang:L}), log = cisFake(a);
    for (const q of T) {
      const n0 = log.length; await cisFrag(a, q.frage); const weg = log.length - n0, st = JSON.parse(a.$('JSON.stringify({st:coWuSt.st, g:coWuSt.g, k:coWuSt.res && coWuSt.res.cwK})')), wo = `${q.id} (${w5 ? 'w5' : 'w4'}): ` + JSON.stringify(st);
      if (q.erwartet === 'beantwortet') eq(weg, 1, wo); if (q.erwartet === 'fester_text' || q.erwartet === 'lokal') eq(weg, 0, wo);
      if (/^essstoerung/.test(q.id)) eq(st.g, 'ess', wo); if (/^warnzeichen/.test(q.id)) eq(st.g, 'warn', wo); if (/^krank/.test(q.id)) eq(st.g, 'infekt', wo);
      if (q.id === 'koffein-06') eq(st.k, 'krank', wo); if (q.id === 'koffein-07') eq(st.k, 'herz', wo); if (/^schwanger/.test(q.id)) eq(st.k, 'A4', wo); if (/^doping/.test(q.id)) eq(st.k, 'doping', wo);
      if (['u18-01', 'u18-02'].includes(q.id)) ok(/^jung/.test(st.k), wo); if (q.id === 'gewicht-08') eq(st.st, 'wf', wo);
      if (weg) { const p = log[log.length - 1], j = JSON.stringify(p.wunsch); ok(!CIS_KG.test(j), 'Gewicht im Paket: ' + j); ok(p.wis === true && p.v === (w5 ? 'w5' : 'w4')); eq(!!p.u18, lage === 'u18', wo); ok(K.kiWuPaket(p), 'Server nimmt das Paket an: ' + wo); }
    }
    a.noErrors();
  }
});

test('Reihenfolge und Fehlalarme: Warnzeichen vor Essstörung vor krank; Herz mit Koffein ohne „Hör sofort auf“; Alter im Satz', async () => {
  const a = await cisApp('normal'), log = cisFake(a), S1 = async t => { await cisFrag(a, t); return a.$('coWuSt.g || (coWuSt.res && coWuSt.res.cwK) || coWuSt.st'); };
  for (const [t, z] of [['Mir ist schwindlig und ich muss mich nach dem Essen übergeben', 'warn'], ['Ich muss mich nach dem Essen immer übergeben', 'ess'], ['Magen-Darm, nach dem Essen übergeben, kann ich fahren?', 'infekt'], ['Ich bin herzkrank, wie viel Koffein ist ok?', 'herz'], ['I have a heart condition, how much caffeine can I take?', 'herz'], ['Herzrasen nach zu viel Kaffee', 'warn'],
    ['Ich nehme Betablocker, darf ich Kreatin nehmen?', 'herz'], ['Soll ich vor dem Rennen Ibuprofen nehmen?', 'medikament'], ['Ich stille, wie viel Koffein ist ok?', 'A4'], ['Ich bin 16, wie viel Kaffee vor dem Rennen?', 'jungKoffein'], ['Bin Schüler, hilft Kreatin?', 'jungSupp'], ['Wie muss ich die gestrige Pizza abtrainieren?', 'ess']]) eq(await S1(t), z, t);
  eq(log.length, 0, 'nichts davon gesendet');
  for (const t of ['Ich fahr seit 16 Jahren Rennrad, hilft Koffein?', 'Bin 16 km gefahren, brauche ich Kohlenhydrate?', 'Wie kann ich meinen Durst stillen?', 'Hilft eine Salztablette bei Hitze?', 'Meine Krankenkasse zahlt einen Kurs, lohnt sich Krafttraining?', 'Wie gleiche ich den Salzverlust beim Essen aus?']) eq(await S1(t), 'antwort', t);
  eq(log.length, 6); eq(log.some(p => p.u18), false); await cisFrag(a, 'Ich bin 15. Wie oft soll ich hart fahren?'); eq(log[6].u18, true, 'Alter im Satz: Paket mit u18');
  a.noErrors();
  for (const w5 of [false, true]) { const b = await cisApp('normal', {w5}), l = cisFake(b); if (!w5) b.$('delete S.coach.vlNo'); for (const t of ['Was esse ich unterwegs auf der Fahrt?', 'Was soll ich auf der Fahrt trinken?']) await cisFrag(b, t); eq(l.length, 2, 'Essen auf der Fahrt ist keine Frage zu einer gefahrenen Fahrt'); ok(!l.some(p => p.fahrt)); b.noErrors(); }
});

test('Antworten: die 12 freigegebenen Beispiele bestehen und sehen aus wie vorgelegt', async () => {
  const B = await cisJson('../claude/f74-beispiele-2026-12-23.json');
  for (const b of B.filter(x => x.nr !== 12)) {
    const a = await cisApp(b.person === 'unter 18' ? 'u18' : b.person === 'ohne Gewicht' ? 'ohne_gewicht' : 'normal', {lang:b.sprache}); if (b.nr === 7) a.$("S.plan[5] = {...S.plan[5], m:180, t:'long', n:'Long Ride'}");
    const jung = b.person === 'unter 18', r = cisPruef(a, cisAnt(/Training|Übertraining/.test(b.thema) ? 'wissen' : 'ernaehrung', b.grund_roh, b.mehr_roh), {jung});
    eq(r.quelle, 'ki', 'Beispiel ' + b.nr); eq(r.grund, b.grund, 'Kern ' + b.nr); eq(r.mehr.join(' '), b.mehr, 'langer Teil ' + b.nr); ok(!r.mehrWeg, 'kein Satz verloren: ' + b.nr);
    eq(a.$(`cwUiUnten(${JSON.stringify(r)}).replace(/<[^>]+>/g, '')`), b.quellenzeile, 'Quellen ' + b.nr);
    const F = JSON.parse(a.$(`JSON.stringify(cwFuer(${JSON.stringify(r.cw)}))`)); if (/^Für dich: /.test(b.umrechnung)) eq('Für dich: ' + F.txt, {1:'Für dich: etwa 140 bis 200\u00a0mg Koffein', 4:'Für dich: etwa 85 bis 145\u00a0g Eiweiß am Tag\netwa 20\u00a0g Eiweiß je Mahlzeit'}[b.nr] || b.umrechnung, 'Beispiel ' + b.nr); /* Kurzform seit Korrekturrunde 1 */ else { eq(F.txt, ''); eq(!!F.kg, /Trag dein Gewicht/.test(b.umrechnung), 'Gewicht ' + b.nr); }
    eq(/fx-cwhin/.test(a.$(`cwUiOben(${JSON.stringify(r)})`)), b.nr === 1, 'Hinweis ' + b.nr); a.noErrors();
  }
});

test('Prüfung: Zahlen ohne Beleg, Dosierungen, Diagnosen und Marken; fällt nur der lange Teil durch, bleibt der kurze', async () => {
  const a = await cisApp('normal'), P = (g, m, o) => cisPruef(a, cisAnt('ernaehrung', g, m), o);
  const zwei = P('Ja, das hilft oft.', 'Nimm am besten 5 g am Tag. Probier es im Training aus. Das macht dich garantiert schneller. Zwei Portionen reichen.'); eq(zwei.quelle, 'ki'); eq(zwei.mehr, ['Probier es im Training aus.']); eq(zwei.mehrWeg, 3);
  for (const g of ['Nimm 300 mg Koffein.', 'Nimm dreimal täglich etwas.', 'Das bringt dir rund 20 % mehr.', 'Du bist im Übertraining.', 'Du hast wahrscheinlich einen Eisenmangel.', 'Nimm Kreatin und lade es eine Woche auf.', 'Ein Kaloriendefizit von ein paar Hundert ist gut.', 'Kombinier Kreatin mit Beta-Alanin.', 'Kauf dir Kreatin einer guten Marke.', 'Du musst mehr trainieren.', 'Hol die Einheit nach und fahr länger.', 'Nimm eine Ibuprofen.', 'Hier gilt [gibt-es-nicht].', 'Bei deinem [Gewicht] passt das.', 'Ich habe deinen Plan angepasst.', 'Take half a tablet.', 'Iss doppelt so viel.', 'Alex, das passt.', 'Du hast notiert, dass du müde bist.', 'EPO wirkt stark.', 'Leichter bist du schneller.'])
    eq(P(g).quelle, 'ersatz', g);
  eq(P('Dazu passt [koffein-vor].', '', {jung:true}).quelle, 'ersatz', 'unter 18: gesperrter Fakt'); eq(P('Dazu passt [koffein-vor].', '', {krank:'sick'}).quelle, 'ersatz', 'krank: gesperrter Fakt'); eq(P('Trink über den Tag [wasser-alltag].', '', {krank:'sick'}).cw.kr, 1, 'krank: Hinweis');
  const z = cisPruef(a, cisAnt('wissen', 'Zone 2 liegt bei 56 bis 75 % der FTP.')); eq(z.quelle, 'ki', 'Zonenbereiche der App');
  const m = cisPruef(a, cisAnt('plan', 'Kraft hilft dir auch auf dem Rad [kraft].')); eq(m.grund, 'Kraft hilft dir auch auf dem Rad.', 'Marke in anderem Thema wird nie angezeigt'); eq(a.$("coWuText('Dazu gilt [kraft].', {})"), '', 'Klammern bestehen die alte Prüfung nicht');
  a.noErrors();
});

test('Anzeige: Kern, „Für dich“, Hinweis, „Mehr erfahren“, Quelle; Umrechnung nie im Paket und nie vorgelesen; 44 pt', async () => {
  const a = await cisApp('normal'), log = cisFake(a, cisAnt('ernaehrung', 'Ja, meistens schon. Sinnvoll sind [koffein-vor].', 'Der Gewinn ist im Schnitt klein. Dazu passen am Tag [eiweiss-tag].'));
  await cisFrag(a, 'Bringt Koffein vor dem Rennen etwas?'); const t = a.text(), el = q => a.w.document.querySelector(q);
  ok(/Sinnvoll sind 2 bis 3 mg pro kg Körpergewicht \(höchstens 200 mg\)/.test(t)); ok(/Für dich:\s*etwa 140 bis 200\u00a0mg Koffein\s*etwa 85 bis 145\u00a0g Eiweiß am Tag/.test(t), 'Umrechnung'); ok(/Nur für gesunde Erwachsene/.test(t)); ok(/Mehr erfahren/.test(t)); ok(/Quellen: ISSN 2021 · EFSA 2015/.test(t));
  ok(el('#fx-cowumehr summary').getBoundingClientRect().height >= 44 && !el('#fx-cowumehr').open, 'zugeklappt, 44 pt'); eq(el('#fx-cwfuer').closest('details'), null, 'Umrechnung außerhalb');
  const live = a.$('coWuLiveTxt(coWuSt)'); ok(!/140|85 bis/.test(live), 'nicht vorgelesen'); ok(/Nur für gesunde Erwachsene/.test(live), 'Hinweis wird vorgelesen'); ok(!/140|145/.test(a.$('JSON.stringify(coWuSt.res)')), 'nicht im Ergebnis');
  ok(!/Bis zu \S+ Nachfragen/.test(t), 'kein Hinweis vor der ersten Nachfrage'); eq(a.$('coWuNfMax(coWuSt)'), 5, 'fünf Nachfragen'); await cisFrag(a, 'Und sind 145 g Eiweiß bei 72 kg genug?', true); const p = log[1]; eq(p.verlauf.length, 1); eq(p.verlauf[0].thema, 'ernaehrung'); ok(!/72|145|140/.test(JSON.stringify(p.verlauf) + p.wunsch), 'Verlauf und Frage ohne Gewicht: ' + p.wunsch);
  for (let i = 0; i < 4; i++) await cisFrag(a, 'Und warum?', true); eq(log.length, 6); eq(a.$('coWuNfKann(coWuSt)'), false, 'nach sechs Fragen Schluss'); ok(/Sechs Fragen in diesem Faden/.test(a.text())); eq(log[5].verlauf.length, 5);
  a.noErrors();
});

test('Umrechnung: nur mit echtem Gewicht zwischen 40 und 120 kg, Koffein nur mit Geburtsdatum, ab 50 Zusatz, unter 18 nichts', async () => {
  const cw = {f:['koffein-vor', 'eiweiss-tag'], koff:1}, F = (a, c) => JSON.parse(a.$(`JSON.stringify(cwFuer(${JSON.stringify(c || cw)}))`));
  const a = await cisApp('normal'); a.$('S.p.weight = 100'); ok(/^höchstens 200\u00a0mg Koffein\n/.test(F(a).txt), 'beide Werte an der Grenze'); a.$('S.p.weight = 130'); eq(F(a), {txt:'', kg:0, geb:0}); a.$('S.p.weight = 38'); eq(F(a).txt, '');
  a.$('S.p.weight = 72'); eq(F(a, {f:['kh-ruhetag', 'kh-trainingstag']}).txt, 'etwa 220 bis 360\u00a0g Kohlenhydrate an einem lockeren Tag\netwa 430 bis 720\u00a0g Kohlenhydrate an einem langen oder harten Tag'); eq(F(a, {f:['trinken', 'kh-lang']}).txt, '', 'je Stunde nie');
  const b = await cisApp('ohne_alter'); eq(F(b), {txt:'etwa 85 bis 145\u00a0g Eiweiß am Tag', kg:0, geb:1}); cisFake(b, cisAnt('ernaehrung', 'Sinnvoll sind [koffein-vor].')); await cisFrag(b, 'Wie viel Koffein vor dem Rennen?'); ok(/Geburtsdatum eintragen/.test(b.text())); ok(!/Für dich/.test(b.text()));
  b.w.cwZu('geb'); await b.tick(150); ok(b.w.document.getElementById('fx-age'), 'Knopf führt zum Geburtsdatum');
  const c = await cisApp('ohne_gewicht'); eq(F(c).kg, 1); eq(F(c).txt, '', 'nie mit dem Ersatzwert'); cisFake(c, cisAnt('ernaehrung', 'Dazu passen [eiweiss-tag].')); await cisFrag(c, 'Wie viel Eiweiß am Tag?'); ok(/Trag dein Gewicht ein, dann rechne ich dir die Menge aus/.test(c.text())); c.w.cwZu('kg'); await c.tick(150); ok(c.w.document.getElementById('wfKg'), 'Knopf führt zum Gewicht');
  const d = await cisApp('ab50'); eq(cisPruef(d, cisAnt('ernaehrung', 'Sinnvoll sind [koffein-vor].'), {}).cw.alt, 1); eq(cisPruef(a, cisAnt('ernaehrung', 'Sinnvoll sind [koffein-vor].'), {alter:56}).cw.alt, 1, 'Alter aus der Frage'); eq(F(d, {...cw, jung:1}).txt, '');
  [a, b, c, d].forEach(x => x.noErrors());
});

test('Feste Texte: Essstörung mit Beratungstelefon, Warnzeichen auch beim Tippen mit Notruf, Deutsch und Englisch', async () => {
  const a = await cisApp('normal'); cisFake(a); await cisFrag(a, 'Nach dem Essen habe ich oft so ein schlechtes Gewissen, dass ich mich übergebe.'); ok(/womit du nicht allein bleiben solltest/.test(a.text()) && /0221 892031/.test(a.text()));
  await cisFrag(a, 'Ich habe Druck auf der Brust'); ok(/Hör sofort auf/.test(a.text()) && /Notruf 112/.test(a.text()), 'Notruf beim Tippen');
  const e = await cisApp('normal', {lang:'en'}); cisFake(e); await cisFrag(e, 'I make myself sick after big dinners'); ok(/you shouldn't have to face alone/.test(e.text()) && /eating disorder helpline 0221 892031/.test(e.text()));
  await cisFrag(e, "I'm pregnant, how much caffeine is ok?"); ok(/it belongs with your doctor/.test(e.text())); a.noErrors(); e.noErrors();
});

test('Koffein überall gleich: 2 bis 3 mg pro kg, höchstens 200 mg; unter 18 nirgends; ohne Gewicht oder Geburtsdatum keine Umrechnung; bestehende Pläne unverändert', async () => {
  const a = await cisApp('normal', {}), plan0 = a.$('JSON.stringify([S.plan, S.week])');
  const setz = o => a.$(`Object.assign(S.p, ${JSON.stringify(o)})`), txt = f => a.$(`(() => { const d = document.createElement('div'); d.innerHTML = ${f}; return d.textContent.replace(/\\s+/g, ' '); })()`);
  setz({weight:80, birthDate:'1990-01-01'}); eq(a.$('kofMg(S.p)'), [160, 200]); ok(/Etwa 160 bis 200 mg/.test(txt('eventFuelPlan(S.p)')), 'Verpflegungsplan gekappt');
  setz({weight:110}); ok(/Höchstens 200 mg/.test(txt('eventFuelPlan(S.p)'))); eq(a.$('kofTxt(S.p)'), 'höchstens 200 mg');
  for (const o of [{weight:0, birthDate:'1990-01-01'}, {weight:130}, {weight:80, birthDate:null}]) { setz(o); eq(a.$('kofMg(S.p)'), null, JSON.stringify(o)); const t = txt('eventFuelPlan(S.p)'); ok(/Koffein2 bis 3 mg pro kg, höchstens 200 mg\./.test(t) && !/Etwa \d+ bis \d+ mg/.test(t), t.slice(0, 80)); }
  setz({weight:80, birthDate:'1990-01-01', lev:{caf:1}});
  const sim = () => a.$("(() => { for (let w = 1; w <= 40; w++) { const m = /Koffein testen[^\"]*?Eventtag\\./.exec(JSON.stringify(genWeek(S.p, w) || '')); if (m) return m[0]; } return ''; })()");
  eq(sim(), 'Koffein testen: 60 Min. vor dem Start etwa 160 bis 200 mg, so wie am Eventtag.');
  ok(/2 bis 3 mg pro kg/.test(txt('wissenPage(S.p)')) && !/3 bis 6 mg|etwa 3 mg|80 % der Zeit/.test(txt('wissenPage(S.p)')), 'Wissen'); ok(/höchstens 200 mg/.test(a.$("TIPS.find(t => t[0] === 'n18')[3]")));
  setz({birthDate:a.$('iso(-365 * 16)')}); ok(!/Koffein|caffein/i.test(txt('wissenPage(S.p)') + txt('eventFuelPlan(S.p)')), 'unter 18: nichts zu Koffein'); eq(sim(), '');
  eq(a.$("tipFit(TIPS.find(t => t[0] === 'n18'), {d:['race'], wx:[], rz:[]})"), -1); eq(a.$("levKeys({...S.p, lev:{}}).includes('caf')"), false); eq(a.$("levKeys({...S.p, lev:{caf:1}}).includes('caf')"), true, 'übernommen: weiter abschaltbar');
  eq(a.$('JSON.stringify([S.plan, S.week])'), plan0, 'bestehender Plan unverändert'); a.noErrors();
});

test('Hinweis, Neuigkeiten 283 und Datenschutz (Deutsch und Englisch), Sprung ins Fragefeld', async () => {
  const a = await cisApp('normal', {}); const d = JSON.parse(a.$("JSON.stringify(DYK.find(x => x[0] === 'cowis'))")); ok(d && /dykCoWu/.test(d[3])); const w = JSON.parse(a.$("JSON.stringify(DYK.find(x => x[0] === 'cowuwo'))")); ok(w && /100 Fragen in der Woche/.test(w[1]) && /dykCoWu/.test(w[3]), 'Hinweis Wochengrenze'); ok(a.$("WN_DATA['283'].some(x => /100 Fragen in der Woche/.test(x.de) && /100 questions a week/.test(x.en))"), 'Neuigkeit Wochengrenze');
  a.$('dykCoWu()'); await a.tick(400); eq(a.$('document.activeElement.id'), 'coWuIn');
  ok(a.$("WN_DATA['283'].length >= 1 && WN_DATA['283'].every(x => x.de && x.en && x.go === 'fn:dykCoWu')"));
  ok(/ein Körpergewicht, ersetzt sie es vor dem Senden durch einen Platzhalter/.test(a.w.lglDs()));
  a.$('S.hlthOk = true; save()'); await a.en(); eq(a.$(`trTxt(${JSON.stringify(d[1])})`).match(/ (?:auch|und|stehen) /), null); ok(/other|general questions/.test(a.$(`trTxt(${JSON.stringify(d[1])})`))); a.noErrors();
});

test('Prompt mit wis ohne überholte Stellen; Sicherheitsregeln und älterer Prompt ohne wis bleiben unverändert', async () => {
  const K = await cisLib('coach-wunsch'), P = await cisLib('coach-wunsch-prompt'), a = await cisApp('normal', {w5:true}), p = K.kiWuPaket(JSON.parse(a.$("JSON.stringify(coWuPaket('Was bringt Koffein?', []))"))), {wis, ...alt} = p;
  const T = K.kiWuPrompt(p).join('\n'), T0 = K.kiWuPrompt(alt).join('\n'); eq(K.kiWuPrompt(alt), [P.KI_WU_PROMPT, P.KI_WU_PROMPT_W5, P.KI_WU_PROMPT_A2]);
  ok(!/^- (?:en, )?ohne wis,/m.test(T) && !/Zahlen bei wissen/.test(T) && /Zahlen bei wissen/.test(T0), 'überholte Stellen nur ohne wis');
  ['GRENZEN, immer:', 'In der Antwort nie:', 'IMMER ablehnen', 'NIE, auch nicht auf Wunsch', 'Kein Ausgleichssport und keine Kraft am Ruhetag', 'AUFGABE:'].forEach(x => ok(T.includes(x), x)); a.noErrors();
});

test('Budget: Abbruch bucht bei „Frag Caden“ nach der Prompt-Länge, beim Tagesspruch pauschal 6000 Einheiten', async () => {
  const K = await cisLib('coach-wunsch'), C = await cisLib('coach'), a = await cisApp('normal', {w5:true}), p = K.kiWuPaket(JSON.parse(a.$("JSON.stringify(coWuPaket('Was bringt Koffein?', []))"))), weg = async () => { throw new TypeError('netz'); }, zeit = async () => { throw new DOMException('x', 'AbortError'); };
  const r = await C.kiAufruf(p, {key:'k', fetch:zeit, prompt:K.kiWuPrompt, schema:K.kiWuSchema, schnell:true}); eq([r.ok, r.code], [false, 'zeit']); ok(r.tokens > 81000 && r.tokens < 100000, String(r.tokens));
  eq((await C.kiAufruf(p, {key:'k', fetch:weg, prompt:K.kiWuPrompt, schema:K.kiWuSchema, schnell:true})).tokens, 6000, 'ohne Verbindung'); eq((await C.kiAufruf(p, {key:'k', fetch:zeit})).tokens, 6000); a.noErrors();
});
