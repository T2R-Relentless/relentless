/* F63: Coach-Daten und Auffälligkeiten, Teil A (claude/fachregeln-f63-coach-daten.md, AU-1 bis AU-24): Schalter je Datenart im Block
   „Was der Coach sehen darf“, Weitergabe in Spruch (v3), „Deine Fahrt“ (f1) und „Frag den Coach“ (w5), Serverprüfung der Felder,
   Prüfung der KI-Texte (AU-18a Zahlen, AU-21 bis AU-24 Wörter), unter 16, ruhiger Modus, Widerruf, Datenschutz, Englisch. */
R.file = 'coach-daten';
const cdLib = n => import(`../netlify/functions/lib/${n}.mjs`);
const cdNow = at(2026, 11, 12); /* Donnerstag */
const cdDat = {goal:'event', eventName:'Radmarathon Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:260, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
const cdTag = (n) => new Date(Date.parse('2026-11-12T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/* Basis: Tage 8 bis 37 (Schlaf 480, HRV um 60, Ruhepuls 50), Fenster: heute bis −6 mit w */
function cdHg(w, n){
  const d = {}; for (let i = 8; i < 8 + (n == null ? 30 : n); i++) d[cdTag(-i)] = {sl:480, hv:i % 2 ? 55 : 65, rh:50};
  for (let i = 0; i <= 6; i++) d[cdTag(-i)] = {sl:480, hv:60, rh:50, ...(typeof w === 'function' ? w(i) : w || {})};
  return d;
}
const CD_ALLE = '{sl:{at:1734000000000, v:1}, hv:{at:1734000000000, v:1}, rh:{at:1734000000000, v:1}, fv:{at:1734000000000, v:1}, no:{at:1734000000000, v:1}}';
async function cdApp(o){
  o = o || {}; const a = await boot({now:cdNow}); makePlan(a, cdDat);
  a.$(`S.p.hrMax = 190; S.coach = ${JSON.stringify({on:true, name:'Alex', ton:'kumpel', ...(o.pro === false ? {} : {team:'Rot-Weiss-2027'}), ...(o.c || {})})}; S.hlthOk = true;
    S.hgOk = {at:1, v:1}; S.hg = {v:1, last:Date.now(), d:${JSON.stringify(cdHg(o.w))}}; ${o.zu === false ? '' : 'S.coDa = ' + CD_ALLE + ';'} save()`);
  a.$('coDataDays = () => 160');
  /* gestern eine bewertete Grundlage mit Notiz */
  a.$(`S.p.exe = S.p.exe || {}; S.p.exe[S.wk + '-2'] = {a:{n:'Runde', day:iso(-1), sec:5400, np:150}, day:iso(-1), sec:5400, np:150, hasP:true, verdict:'ok', dr:1, score:90, x:{t:'base', n:'Grundlage Z2', m:90, lo:56, hi:75}, hrAvg:130, hrc:{flag:false, ceil:150, dec:6}, iv:null, rid:'g1', at:Date.now()};
    S.p.exe[S.wk + '-1'] = {a:{n:'Intervalle', day:iso(-2), sec:4200, np:200}, day:iso(-2), sec:4200, hasP:true, verdict:'over', dr:.8, x:{t:'sst', n:'Sweet Spot 3×12', m:75, lo:88, hi:93}, iv:[{st:'in'}, {st:'in'}, {st:'over'}], rid:'g2', at:Date.now() - 1};
    coDaNzSet(iso(0), 'Halskratzen seit dem Aufstehen, Radmarathon Nord ist bald'); coDaNzSet(iso(-1), 'Beine schwer'); save()`);
  return a;
}
const cdJ = (a, code) => JSON.parse(a.$(`JSON.stringify(${code})`));

test('Server: werte, fahrten, notizen nur in fester Form (AU-18 bis AU-20), sonst wird das Paket abgewiesen', async () => {
  const D = await cdLib('coach-daten'), W = await cdLib('coach-wunsch'), K = await cdLib('coach');
  const werte = {schlaf:{status:'ok', trend:'wie üblich', tage:6, mittel7:{h:7, m:15}, ueblich:{h:7, m:30}}, hrv:{status:'aufbau', basis:9}, ruhepuls:{status:'ok', trend:'vereinzelt erhöht', tage:7, mittel7:52, ueblich:50, auffaelligAb:55}};
  eq(D.kiDaWerte(werte), werte, 'gültig');
  [{...werte, gewicht:{status:'keine'}}, {schlaf:{...werte.schlaf, datum:'2026-11-12'}}, {schlaf:{...werte.schlaf, trend:'schlecht'}}, {schlaf:{...werte.schlaf, mittel7:{h:7, m:12}}},
    {hrv:{status:'ok', trend:'darüber', tage:5, mittel7:60, bereich:[55, 66], sd:.1}}, {ruhepuls:{...werte.ruhepuls, auffaelligAb:58}}, {ruhepuls:{...werte.ruhepuls, tage:3}}, {schlaf:{status:'keine', mittel7:{h:7, m:0}}}, {}]
    .forEach((x, i) => eq(D.kiDaWerte(x), undefined, 'abgewiesen ' + i));
  const fahrten = [{art:'grundlage', min:90, dauer:'passt', iv:null, drift:'gestiegen', urteil:'passend'}, {art:'hart', min:70, dauer:'kuerzer', iv:{n:2, N:3}, drift:null, urteil:'haerter'}];
  eq(D.kiDaFahrten(fahrten), fahrten);
  eq(D.kiDaFahrten([{...fahrten[0], ort:'Stuttgart'}]), undefined, 'fremder Schlüssel'); eq(D.kiDaFahrten(Array(9).fill(fahrten[0])), undefined, 'höchstens 8'); eq(D.kiDaFahrten([{...fahrten[1], iv:{n:4, N:3}}]), undefined);
  eq(D.kiDaNotizen([{vorTagen:0, text:'Beine schwer'}], 2, 1), [{vorTagen:0, text:'Beine schwer'}]);
  eq(D.kiDaNotizen([{vorTagen:2, text:'x'}], 2, 1), undefined, 'Spruch nur heute und gestern'); eq(D.kiDaNotizen([{vorTagen:0, text:'x'.repeat(301)}], 2, 1), undefined, 'höchstens 300 Zeichen');
  /* w5 nimmt die Felder, w4 nicht */
  const w5 = {v:'w5', sprache:'de', heute:'Do', wunsch:'Wie war meine Woche?', tage:[{wd:'Do', woche:'diese', art:'locker', min:60, titel:'Grundlage', erledigt:false, gesperrt:false}], akt2:true};
  const r = W.kiWuPaket({...w5, werte, fahrten, notizen:[{vorTagen:1, text:'Beine schwer'}]});
  eq([r.werte, r.fahrten, r.notizen], [werte, fahrten, [{vorTagen:1, text:'Beine schwer'}]], 'w5 mit allen drei');
  eq(W.kiWuPaket({...w5, werte:{...werte, schlaf:{...werte.schlaf, einzeln:[400, 420]}}}), undefined, 'Tagesreihe abgewiesen');
  eq(W.kiWuPaket({...w5, v:'w4', werte}), undefined, 'w4 kennt werte nicht');
  eq(W.kiWuPaket({...w5, notizen:Array(6).fill({vorTagen:0, text:'x'})}), undefined, 'höchstens 5 Notizen');
  ok(!W.kiWuPrompt(w5).includes(D.KI_DA_PROMPT) && W.kiWuPrompt({...w5, werte}).includes(D.KI_DA_PROMPT), 'Zusatzblock nur mit Daten');
  /* Spruch */
  const sp = {v:3, sprache:'de', ton:'kumpel', wochentag:'Do', tagesart:'training', spruch:{lage:'LOCKER', anrede:null, erf7:null, datentag:null}, einheit:{titel:'Grundlage', art:'locker'}, ruhig:false, stil:{spruch:'x'}, verlauf:[]};
  eq(K.kiPaket({...sp, notizen:[{vorTagen:0, text:'Halskratzen'}]}).notizen, [{vorTagen:0, text:'Halskratzen'}]); eq(K.kiPaket({...sp, notizen:[{vorTagen:3, text:'x'}]}), undefined);
  eq(K.kiSpruchPrompt(sp), K.kiSpruchPrompt({...sp}), 'gleich'); ok(typeof K.kiSpruchPrompt(sp) === 'string' && Array.isArray(K.kiSpruchPrompt({...sp, notizen:[]})), 'ohne Notizen ein Block wie bisher');
  /* f1 */
  const f1 = {v:'f1', sprache:'de', ton:'kumpel', fahrt:{vorTagen:1, geplant:null, urteil:'passend', min:90, hm:null, np:null, if:null, ftp:null, pulsMittel:130, pulsMax:null, pulsMaxPct:null, drift:null, anteile:null, temp:null, tempMax:null, rolle:false, kadenz:null, f50:null, flag:null, pulsGrenze:null, rpe:null, vortage:null, form:null, gruende:['keiner'], iv:null}, dauer:'passt', ungeplant:null, zusatz:0, rpe:null};
  ok(W.kiF1Paket(f1) && !('notiz' in W.kiF1Paket(f1)), 'ohne Notiz wie bisher'); eq(W.kiF1Paket({...f1, notiz:'Beine schwer'}).notiz, 'Beine schwer'); eq(W.kiF1Paket({...f1, notiz:'x'.repeat(301)}), undefined); eq(W.kiF1Paket({...f1, notiz:'x', u18:true}).u18, true);
  eq(W.kiF1Paket({...f1, werte}), undefined, 'f1 bekommt keine Messwerte');
});

test('Ohne Schalter oder ohne Pro-Code geht nichts hinaus; mit Schalter genau die freigegebenen Daten (Datenschutz)', async () => {
  const a = await cdApp({zu:false}), pk = () => cdJ(a, "(() => { const p = coWuPaket('Wie war meine Woche?', []); return {v:p.v, k:Object.keys(p)}; })()");
  const sp = () => cdJ(a, "(() => { const P = coPack(), r = coRule(P), x = coKiPrep(P, r); return x && x.paket ? Object.keys(x.paket) : null; })()");
  const f1 = () => cdJ(a, "(() => { const f = dfxAkt(); const p = f ? dfxPaket(f) : null; return p ? Object.keys(p) : null; })()");
  eq(pk().v, 'w4', 'ohne Schalter bleibt w4'); ok(!['werte', 'fahrten', 'notizen'].some(k => pk().k.includes(k)));
  ok(!(sp() || []).includes('notizen'), 'Spruch ohne Notizen'); ok(!(f1() || []).includes('notiz'), 'f1 ohne Notiz');
  /* nur Fahrtverläufe */
  a.$("coDaSet('fv', true)"); eq(pk().v, 'w5'); ok(pk().k.includes('fahrten') && !pk().k.includes('werte') && !pk().k.includes('notizen') && !pk().k.includes('hist'), 'nur fahrten, kein Verlauf ohne „Fitness und Verlauf“');
  /* alle an */
  a.$(`S.coDa = ${CD_ALLE}; save()`); ok(['werte', 'fahrten', 'notizen'].every(k => pk().k.includes(k)), 'alle drei in w5');
  const w = cdJ(a, "coWuPaket('Wie war meine Woche?', [])");
  eq(w.notizen.map(x => x.text), ['Halskratzen seit dem Aufstehen, dem Event ist bald', 'Beine schwer'], 'Eventname ersetzt, neueste zuerst');
  eq(Object.keys(w.werte).sort(), ['hrv', 'ruhepuls', 'schlaf']); eq(w.fahrten.length, 2); eq(w.fahrten[0], {art:'grundlage', min:90, dauer:'passt', iv:null, drift:'gestiegen', urteil:'passend'}, 'neueste zuerst, Pulsanstieg als Wort');
  eq(w.fahrten[1].iv, {n:2, N:3}, 'Intervalltreue n von N');
  ok(!/"(datum|day|at|rid|np|ftp|ort|gps)"/.test(JSON.stringify(w.fahrten)), 'nie Datum, Kennung, Leistung');
  ok((sp() || []).includes('notizen') || sp() === null, 'Spruch mit Notizen, wenn es heute einen gibt');
  /* ohne Pro-Code: nichts */
  a.$("S.coach.team = ''; save()"); eq(a.$("coDaIrgend()"), false); eq(a.$('coDaWerte()'), null); eq(a.$("coDaSpruchNz('de')"), null);
  /* Coach aus: nichts */
  a.$("S.coach.team = 'Rot-Weiss-2027'; S.coach.on = false; save()"); eq(a.$("coDaIrgend()"), false); a.noErrors();
});

test('Ruhiger Modus R0, VL4, R1, R2: kein KI-Aufruf für Spruch und Fahrt, keine neuen Daten in „Frag den Coach“', async () => {
  const a = await cdApp();
  for (const id of ['R0', 'R0g', 'VL4', 'R1', 'R2']) {
    a.$(`dfxRegel = () => ({id:${JSON.stringify(id)}}); coMemo = null`);
    eq(a.$(`coKiPrep(coPack(), {id:${JSON.stringify(id)}})`), null, id + ': kein Spruch-Paket');
    eq(a.$('coDaRuhig()'), true); eq(a.$("coDaSpruchNz('de')"), null); eq(a.$("coDaFahrtNz(iso(-1), 'de')"), null); eq(a.$('coDaWerte()'), null); eq(a.$('coDaFahrten()'), null);
    const w = cdJ(a, "coWuPaket('Wie war meine Woche?', [])"); ok(!('werte' in w) && !('fahrten' in w) && !('notizen' in w), id + ': w5 ohne neue Daten');
    eq(a.$('(() => { const f = dfxAkt(); return f ? dfxKiDarf(f, {n:0}) : false; })()'), false, id + ': keine Fahrt-Anfrage');
  }
});

test('Unter 16: keine Gesundheitsschalter, keine Notizen an die KI; Fahrtverläufe bleiben (AU-6)', async () => {
  const a = await cdApp(); a.$("S.p.birthDate = '2011-06-01'; S.d.birthDate = '2011-06-01'; save()");
  eq(a.$('coDaU16()'), true); eq(['sl', 'hv', 'rh', 'no', 'fv'].map(k => a.$(`coDaOk('${k}')`)), [false, false, false, false, true]);
  const w = cdJ(a, "coWuPaket('Wie war meine Woche?', [])"); ok(!('werte' in w) && !('notizen' in w) && 'fahrten' in w, 'nur Fahrten');
  a.page('settings'); a.page('set-coach'); const h = a.$("document.getElementById('fx-coda').innerHTML");
  ok(!/coDa-(sl|hv|rh|no)/.test(h) && /coDa-fv/.test(h), 'nur der Schalter Fahrtverläufe'); ok(/Unter 16 Jahren gehen Gesundheitswerte und Notizen nicht an die KI/.test(h));
  a.$("S.p.birthDate = '2009-06-01'; S.d.birthDate = '2009-06-01'; save()"); eq(a.$("coDaOk('no')"), true, 'ab 16 wieder');
});

test('Werte nach AU-1 bis AU-5: Trendwort und Zahlen in der Form von AU-18; Aufbau, keine aktuellen Werte, Tapering', async () => {
  const a = await cdApp({w:i => i < 3 ? {sl:330, rh:56, hv:45} : {}});
  const w = cdJ(a, 'coDaWerte()');
  eq(w.schlaf, {status:'ok', trend:'öfter kürzer als üblich', tage:7, mittel7:{h:8, m:0}, ueblich:{h:8, m:0}}, 'Schlaf: 3 kurze Nächte, Median 8 Std.');
  eq(w.ruhepuls, {status:'ok', trend:'mehrfach erhöht', tage:7, mittel7:53, ueblich:50, auffaelligAb:55}, 'Ruhepuls: Mittel aus 3 × 56 und 4 × 50');
  eq(w.hrv.status, 'ok'); eq(w.hrv.tage, 7); ok(['leicht darunter', 'deutlich darunter'].includes(w.hrv.trend), 'HRV darunter: ' + w.hrv.trend); eq(w.hrv.bereich.length, 2);
  /* einzelne Schalter */
  a.$("coDaSet('hv', false)"); ok(!('hrv' in cdJ(a, 'coDaWerte()')), 'HRV nur mit eigenem Haken');
  /* Basis unter 14: im Aufbau */
  const b = await cdApp({}); b.$(`S.hg.d = ${JSON.stringify(cdHg({}, 10))}; hgRein = null; save()`); eq(cdJ(b, 'coDaWerte()').schlaf, {status:'aufbau', basis:10});
  /* jüngster Wert älter als 2 Tage: keine aktuellen Werte */
  b.$(`S.hg.d = ${JSON.stringify(cdHg({}))}; [0, 1, 2].forEach(i => { delete S.hg.d[iso(-i)]; }); hgRein = null; save()`); eq(cdJ(b, 'coDaWerte()').ruhepuls, {status:'keine'});
  /* Ruhepuls nur an Tagen mit gültigem Schlaf (rm = Tagesminimum fehlt) */
  b.$(`S.hg.d = ${JSON.stringify(cdHg(i => i < 4 ? {sl:null, rh:70} : {}))}; hgRein = null; save()`); eq(cdJ(b, 'coDaWerte()').ruhepuls.status, 'keine', 'ohne Schlaf zählt der Ruhepuls nicht');
  /* Server nimmt genau diese Form */
  const D = await cdLib('coach-daten'); ok(D.kiDaWerte(w), 'Server nimmt die Werte der App');
});

test('Prüfung der KI-Texte: AU-21 bis AU-24 und Zahlen nach AU-18a; sonst Text der App', async () => {
  const a = await cdApp(), t = (s, pk) => a.$(`coDaText(${JSON.stringify(s)}, ${JSON.stringify(pk)})`);
  const nz = {notizen:[{vorTagen:0, text:'Halskratzen seit dem Aufstehen'}, {vorTagen:1, text:'Beine schwer, schlecht geschlafen'}]};
  ['Du hast Halskratzen notiert. Trag dein Befinden ein, dann passt die App den Tag an.', 'Du hast notiert, dass die Beine schwer waren. Heute steht ohnehin eine lockere Runde an.', 'Ruhig rollen, der Plan bleibt.']
    .forEach(s => eq(t(s, nz), true, 'erlaubt: ' + s));
  ['Das klingt nach einem Infekt.', 'Halskratzen spricht für eine Erkältung.', 'Das ist harmlos, fahr ruhig.', 'Nimm eine Ibuprofen.', 'Das geht in zwei Tagen weg.', 'Halskratzen und Beine schwer, du hast das notiert. Halskratzen nervt.',
    'Halskratzen, also lieber ruhig.', 'Deine Body Battery ist niedrig.', 'Dein Schlafwert ist gut.', 'Du hast Halskratzen notiert, weil die Luft trocken ist.']
    .forEach(s => eq(t(s, nz), false, 'verboten: ' + s));
  const w = {werte:{schlaf:{status:'ok', trend:'wie üblich', tage:6, mittel7:{h:7, m:15}, ueblich:{h:7, m:30}}, ruhepuls:{status:'ok', trend:'im Normalbereich', tage:7, mittel7:51, ueblich:50, auffaelligAb:55}}, ...nz};
  eq(t('Du hast Halskratzen notiert, dein Ruhepuls liegt bei 51.', w), false, 'AU-23: Notiz und Messwert nie im selben Satz');
  eq(t('Deine HRV liegt im Normalbereich.', w), false, 'AU-24: HRV ohne Schalter');
  eq(t('Dein Ruhepuls liegt im Normalbereich.', w), true);
  /* Zahlen (coTpText, Thema verlauf) */
  const tp = s => a.$(`coTpText(${JSON.stringify(s)}, {prof:'verlauf', pk:${JSON.stringify(w)}})`);
  ok(tp('Du hast im Mittel 7 Std. 15 Min. geschlafen, üblich sind 7 Std. 30 Min.'), 'Schlaf wie im Paket');
  ok(tp('Im Mittel waren es 7,25 Stunden Schlaf.'), 'Schreibweise mit Komma, ±5 Min.');
  eq(tp('Du hast im Mittel 6 Std. 40 Min. geschlafen.'), '', 'Schlafzahl nicht im Paket');
  ok(tp('Dein Ruhepuls lag im Mittel bei 51 Schlägen pro Minute, auffällig wäre er ab 55.'), 'Ruhepuls wie im Paket');
  eq(tp('Dein Ruhepuls lag 6 Schläge über dem üblichen Wert.'), '', 'gerechnete Differenz');
  eq(tp('Dein Ruhepuls lag 2 Prozent höher.'), '', 'Prozent');
  eq(tp('Deine HRV lag bei 51 ms.'), '', 'ms nur mit HRV-Werten');
  /* Spruch: Gesundheitswort aus der Notiz darf neutral stehen, sonst PR-4 */
  const P = {sprache:'de', ton:'kumpel', tagesart:'training', ruhig:false, regel:{id:'R5a'}, insight:{}, plan:{}, einheit:{titel:'Grundlage Z2', art:'locker'}, gestern:{}, spruch:{lage:'LOCKER', anrede:null}, verlauf:[]};
  const ck = (s, p) => cdJ(a, `coKiCheck({spruch:${JSON.stringify(s)}}, ${JSON.stringify(p)}).codes`);
  eq(ck('Du hast Halskratzen notiert, trag dein Befinden ein.', {...P, notizen:nz.notizen}), [], 'mit Notiz erlaubt');
  ok(ck('Du hast Halskratzen notiert, trag dein Befinden ein.', P).length, 'ohne Notiz gesperrt');
  ok(ck('Halskratzen klingt nach einem Infekt.', {...P, notizen:nz.notizen}).includes('AU-22'), 'Diagnose verworfen');
  /* f1: Notiz erlaubt das Wort, Diagnose nicht */
  ok(a.$(`dfxText('Du hast notiert, dass du schlecht geschlafen hast. Die Runde lief ruhig und gleichmäßig.', {sprache:'de', ton:'kumpel', fahrt:{gruende:['keiner']}, notiz:'Beine schwer, schlecht geschlafen'}, coW5Zahlen({fahrt:{gruende:['keiner']}}))`), 'f1: Wort aus der Notiz');
  eq(a.$(`dfxText('Schlecht geschlafen, das spricht für zu viel Training.', {sprache:'de', ton:'kumpel', fahrt:{gruende:['keiner']}, notiz:'schlecht geschlafen'}, coW5Zahlen({fahrt:{gruende:['keiner']}}))`), false, 'f1: Diagnose-Muster');
});

test('Schalter im Block „Was der Coach sehen darf“: Standard aus, Einwilligung mit Zeitstempel, Widerruf, hgWeg, Sicherung, Englisch', async () => {
  const a = await cdApp({zu:false}); a.page('settings'); a.page('set-coach');
  const blk = () => a.$("document.getElementById('fx-coda') ? document.getElementById('fx-coda').textContent : ''");
  ok(/Was der Coach sehen darf/.test(blk()), 'Block da'); ok(a.$("!!document.querySelector('#fx-coda #coFitOk') && !!document.querySelector('#fx-coda #dfxOkI') && !!document.querySelector('#fx-coda .hgKiOk')"), 'bisherige Schalter im selben Block');
  eq(a.$("[...document.querySelectorAll('#fx-codaw input[type=checkbox]')].map(i => i.checked)"), [false, false, false, false, false], 'alle fünf starten aus');
  a.$("document.getElementById('fx-codaw').open = true"); ok(/Ich willige ausdrücklich ein/.test(blk()), 'ausdrücklicher Text sichtbar');
  a.$("document.getElementById('coDa-no').click()"); ok(a.$("S.coDa.no.at > 0 && S.coDa.no.v === 1"), 'Zeitstempel gespeichert'); ok(/Zugestimmt am/.test(blk()), 'Zeitpunkt angezeigt');
  a.$("document.getElementById('coDa-no').click()"); eq(a.$('S.coDa'), undefined, 'Widerruf löscht');
  a.$(`S.coDa = ${CD_ALLE}; save()`); a.w.hgWiderruf(); eq(Object.keys(a.$('S.coDa')).sort(), ['fv', 'no'], 'Widerruf der Gesundheitsdaten nimmt Schlaf, HRV, Ruhepuls mit');
  ok(a.$("HG_SNAP.includes('coDa') && HG_SNAP.includes('nz')"), 'Schnappschüsse nehmen Zustimmung und Notizen vom Stand von jetzt');
  /* Sicherungsdatei: alles im Zustand, ältere Sicherung ohne Felder lädt ohne Zustimmung */
  const st = JSON.parse(a.$('JSON.stringify(S)')); ok(st.coDa && st.nz && st.nz[a.$('iso(0)')].t, 'in der Sicherung');
  /* Englisch vollständig */
  a.$(`S.hgOk = {at:1, v:1}; S.coDa = ${CD_ALLE}; coDaAuf = true; save()`); a.w.__iMiss = new Map(); await a.en(); a.page('set-coach'); eq([...a.w.__iMiss.keys()], [], 'englisch vollständig'); a.noErrors();
  const b = await boot({now:cdNow}); makePlan(b, cdDat); b.$("S.coach = {on:true, team:'x'}; delete S.coDa; delete S.nz; save()"); eq(b.$("coDaIrgend()"), false); eq(b.$("coDaNz(iso(0))"), '');
});

test('Datenschutz: Abschnitte 6a, 7, 8 und 8b nennen die neuen Daten, die ausdrückliche Einwilligung und den Widerruf', async () => {
  const a = await cdApp(), ds = a.w.lglDs();
  ok(/Art\. 6 Abs\. 1 lit\. a in Verbindung mit Art\. 9 Abs\. 2 lit\. a DSGVO/.test(ds), 'Rechtsgrundlage 6a');
  ok(!/Rechtsgrundlage für Gesundheitsdaten aus Garmin, z\. B\./.test(ds), 'Platzhalter ersetzt');
  ok(/je einen eigenen Haken/.test(ds) && /Zeitpunkt deiner Einwilligung/.test(ds) && /Unter 16 Jahren/.test(ds), 'Haken, Zeitstempel, unter 16');
  ok(/8b\. Fahrtverläufe und Notizen/.test(ds) && /bis zu acht Fahrten der letzten vier Wochen/.test(ds) && /Notizen aus dem Logbuch/.test(ds), 'Abschnitt 8b');
  ok(/außer mit deiner Zustimmung nach Abschnitt 8a, 8b oder 6a/.test(ds), 'Verweis in Abschnitt 8');
});

/* ---------- Teil B: Notizfeld im Logbuch, Auffälligkeiten in der Coach-Karte (AU-7 bis AU-16, AU-21 Nr. 2, AU-25) ---------- */
const cdOhneNz = a => a.$(`coDaNzSet(iso(0), ''); coDaNzSet(iso(-1), ''); S.coach.au = {}; save()`);
const cdWahl = (a, id) => cdJ(a, `coDaAuWahl(coPack(), {id:'${id || 'OK'}', calm:false})`);

test('Notizfeld im Logbuch: eine Notiz je Tag, höchstens 300 Zeichen, speichern und löschen, Englisch (AU-20)', async () => {
  const a = await cdApp({pro:false});
  a.$(`lbSync(false); lbSel = 'g2'; goPg('lb-ride')`);
  ok(a.$(`!!document.getElementById('lbNz')`), 'Feld da');
  eq(a.$(`document.getElementById('lbNz').getAttribute('maxlength')`), '300');
  ok(a.$(`document.getElementById('lbNz').offsetHeight`) >= 44, 'Tippfläche');
  a.$(`coDaNzSpeichern(iso(-2), 'Wind von vorn, ' + 'x'.repeat(400))`);
  eq(a.$(`coDaNz(iso(-2)).length`), 300, 'gekürzt');
  ok(/Notiz gespeichert/.test(a.$(`document.getElementById('fx-lbnz').innerText`)), 'Rückmeldung');
  eq(a.$(`document.getElementById('lbNz').value.slice(0, 14)`), 'Wind von vorn,');
  a.$(`coDaNzSpeichern(iso(-2), '  ')`); eq(a.$(`coDaNz(iso(-2))`), '', 'gelöscht'); ok(/Notiz gelöscht/.test(a.$(`document.getElementById('fx-lbnz').innerText`)));
  ok(/Coach Caden „Notizen“ freigibst|weil du „Notizen“ freigegeben/.test(a.$(`document.getElementById('lbNzH').innerText`)), 'Hinweis zur Freigabe');
  ok(a.$(`JSON.stringify(bkRaw(false))`).includes('Halskratzen'), 'Notizen in der Sicherung');
  await a.en(); a.page('lb-ride');
  ok(/Note for this day/.test(a.$(`document.getElementById('fx-lbnz').textContent`)), 'Englisch'); a.noErrors();
});

test('AU-7, AU-8: Ruhepuls an 3 von 5 Tagen erhöht → ein Satz mit Befindens-Knopf; nicht ab +10, nicht in R0 bis R4, nicht am Event-Vortag', async () => {
  const a = await cdApp({pro:false, w:i => i <= 2 ? {rh:56} : {}}); cdOhneNz(a);
  eq(cdWahl(a).k, 'rh', 'drei Tage erhöht');
  ['R0k', 'R0v', 'VL4', 'R1', 'R2', 'R3', 'R4a', 'R4b', 'R4p'].forEach(id => eq(cdWahl(a, id), null, 'ruhig/Vorrang ' + id));
  eq(cdJ(a, `coDaAuWahl(coPack(), {id:'OK', calm:true})`), null, 'calm');
  /* AU-14: höchstens alle 7 Tage, danach erst nach 2 unauffälligen Tagen */
  a.$(`S.coach.au = {rh:iso(-3)}`); eq(cdWahl(a), null, 'vor 3 Tagen gemeldet');
  a.$(`S.coach.au = {rh:iso(-8)}`); eq(cdWahl(a).k, 'rh', 'nach 8 Tagen mit unauffälligen Tagen');
  /* AU-16: Event morgen */
  a.$(`S.coach.au = {}; S.p.goal = 'event'; S.p.eventDate = iso(1)`); eq(cdWahl(a), null, 'Vortag des Events'); a.$(`S.p.eventDate = '2027-04-25'`);
  /* Karte (Korrekturrunde 1): ein kurzer Satz über der Frage der Karte, kein eigener Knopf, die Gründe unter „Mehr“; nichts davon an die KI */
  const tl = cdJ(a, `coDaAuTeile(coPack(), {id:'OK', calm:false}, true, true)`);
  eq(tl.vor.replace(/<[^>]+>/g, ''), 'Dein Ruhepuls liegt seit einigen Tagen über deinem Normalbereich.', 'nur der kurze Satz');
  ok(!/<button/.test(tl.vor) && !/Wie fühlst du dich/.test(tl.vor), 'kein Knopf, keine zweite Frage'); ok(/Häufige Gründe/.test(tl.mehr) && /keine Diagnose/.test(tl.mehr), 'Gründe unter „Mehr“');
  /* ohne Frage der Karte (Befinden offen): Frage und Umriss-Knopf zur Befindensabfrage */
  const html = a.$(`coDaAuUi(coPack(), {id:'OK', calm:false}, true)`);
  ok(/seit einigen Tagen über deinem Normalbereich/.test(html) && /Befinden eintragen/.test(html) && /class="ghost/.test(html), 'ohne Frage der Karte: Weg zur Befindensabfrage');
  eq((html.match(/<button/g) || []).length, 1, 'höchstens ein Knopf');
  eq(a.$(`S.coach.au.k`), 'rh'); eq(a.$(`S.coach.au.d`), a.$('iso(0)'), 'Anzeige gemerkt');
  a.$(`coDaAuFeel()`); eq(a.$('heroTab'), 'feel', 'Knopf öffnet die Befindensabfrage');
  ok(!JSON.stringify(cdJ(a, `coKiPrep(coPack(), {id:'OK', calm:false})`) || {}).includes('Normalbereich'), 'nicht im KI-Paket');
  a.noErrors();
  const b = await cdApp({pro:false, w:i => i === 0 || i === 3 ? {rh:56} : {}}); cdOhneNz(b); eq(cdWahl(b), null, 'nur zwei Tage');
  const c = await cdApp({pro:false, w:i => i <= 2 ? {rh:i === 0 ? 61 : 56} : {}}); cdOhneNz(c); eq(cdWahl(c), null, 'ab +10 gilt die Krankheitsfrage');
  const d = await cdApp({pro:false, w:i => i >= 2 && i <= 4 ? {rh:56} : {}}); cdOhneNz(d); eq(cdWahl(d), null, 'weder heute noch gestern');
});

test('AU-9, AU-10: verpasste Einheiten ohne Vorwurf, einmal je Woche, ersetzt den R10a-Satz; im Tapering nicht', async () => {
  const a = await cdApp({pro:false}); cdOhneNz(a); a.$(`S.p.start = iso(-60)`);
  a.$(`window.__cdAt = coAt; coAt = d => (d === iso(-3) || d === iso(-4)) ? {x:{}, o:{m:60, t:'base', n:'Grundlage'}, done:false, blk:false, w:S.wk, i:0} : null`);
  const m = cdWahl(a); eq(m.k, 'miss'); eq(m.n, 2);
  const html = a.$(`coDaAuUi(coPack(), {id:'OK', calm:false}, true)`);
  ok(/In den letzten Tagen sind 2 Einheiten ausgefallen\. Das passiert, wenn Beruf und Familie mitreden\. Nachholen musst du nichts/.test(html), 'Text AU-10');
  ok(!/<button/.test(html), 'kein Knopf'); ok(!/versäumt|geschwänzt|Disziplin|nachholen solltest/i.test(html), 'ohne Vorwurf');
  eq(a.$(`coDaAuR10a(coPack(), {id:'R10a', calm:false})`), true, 'ersetzt den R10a-Satz');
  a.$(`S.coach.au.d = iso(-1)`); eq(cdWahl(a), null, 'einmal je Kalenderwoche');
  a.$(`S.coach.au = {}; S.p.start = iso(-3)`); eq(cdWahl(a), null, 'nicht in den ersten 7 Plantagen');
  a.$(`S.p.start = iso(-60); coAt = d => d === iso(-3) ? {x:{}, o:{m:60, t:'base'}, done:false, blk:false, w:S.wk, i:0} : null`); eq(cdWahl(a), null, 'eine reicht nicht');
  a.$(`coAt = d => (d === iso(-3) || d === iso(-4)) ? {x:{feel:'sick'}, o:{m:60, t:'base'}, done:false, blk:false, w:S.wk, i:0} : null`); eq(cdWahl(a), null, 'Krank-Tage zählen nicht');
  a.$(`coAt = window.__cdAt`); a.noErrors();
});

test('AU-11, AU-12, AU-25: FTP-Anstieg nur aus Fitness-Check oder exeAdapt, Knopf mit Schnappschuss, beim Tipp neu geprüft, nicht bei U18 oder erhöhtem Ruhepuls', async () => {
  const a = await cdApp({pro:false}); cdOhneNz(a);
  eq(cdWahl(a), null, 'ohne Quelle nichts');
  a.$(`S.p.res = {...(S.p.res || {}), [S.wk]:{ftp:280, st:'ahead', lo:255, hi:270}}`);
  const f = cdWahl(a); eq([f.k, f.src, f.v], ['ftp', 'a', 280]);
  a.$(`S.p.res[S.wk].ftp = 266`); eq(cdWahl(a), null, 'unter +3 %'); a.$(`S.p.res[S.wk].ftp = 280`);
  const html = a.$(`coDaAuUi(coPack(), {id:'OK', calm:false}, true)`);
  ok(/Dein Fitness-Check ergibt eine Schwellenleistung \(FTP\) von etwa 280\u00a0W, im Plan stehen 260\u00a0W\./.test(html) && /aria-label="FTP auf 280 W setzen"/.test(html), 'Satz und Knopf');
  ok(/<button class="ghost/.test(html) && /Ohne Übernahme bleibt der Plan, wie er ist\./.test(html), 'Umriss-Knopf, Hinweis aus der Fachabnahme');
  a.$(`cheerShow = {kind:'test', key:'x'}`); ok(!/<button/.test(a.$(`S.coach.au = {}; coDaAuUi(coPack(), {id:'OK', calm:false}, true)`)), 'Ermutigung zeigt schon einen FTP-Knopf: nur Text'); a.$(`cheerShow = null`);
  ok(!/<button/.test(a.$(`S.coach.au = {}; coDaAuUi(coPack(), {id:'OK', calm:false}, false)`)), 'mit offenem Planvorschlag nur Text');
  eq(a.$(`S.coach.au = {d:iso(-1), k:'ftp'}; S.coach.au.ft = {v:280, src:'a', d:iso(-1)}; JSON.stringify(coDaAuWahl(coPack(), {id:'OK', calm:false}))`), 'null', 'einmal je neuem Wert');
  a.$(`S.coach.au = {}`);
  a.$(`coDaAuFtp(285)`); eq(a.$('S.p.ftp'), 260, 'falscher Wert: nichts geändert'); ok(/nicht mehr aktuell/.test(a.$('coMsg')));
  a.$(`coMsg = ''; bkUndo = null; coDaAuFtp(280)`); eq(a.$('S.p.ftp'), 280, 'übernommen nach Tipp'); ok(a.$('!!bkUndo'), 'Schnappschuss für Rückgängig'); eq(cdWahl(a), null, 'danach keine Meldung');
  /* Quelle b: exeAdapt hat „FTP auf … W setzen“ als Hauptknopf hinterlegt */
  const b = await cdApp({pro:false}); cdOhneNz(b);
  b.$(`S.p.exe[S.wk + '-1'].acts = [['FTP auf 270 W setzen', 'setFtpNow(270)', 1], ['Lieber einen Fitness-Check einplanen', 'retest(1)', 0]]; S.p.exe[S.wk + '-1'].at = Date.now() - 864e5`);
  eq(cdJ(b, `coDaAuWahl(coPack(), {id:'OK', calm:false})`).src, 'b');
  b.$(`S.p.exe[S.wk + '-1'].acts[0][2] = 0`); eq(cdWahl(b), null, 'nur Hauptknopf aus exeAdapt'); b.$(`S.p.exe[S.wk + '-1'].acts[0][2] = 1`);
  /* AU-12 */
  b.$(`S.p.birthDate = S.d.birthDate = '2010-03-01'`); eq(cdWahl(b), null, 'U18'); b.$(`delete S.p.birthDate; delete S.d.birthDate`);
  b.$(`S.coach.r01 = iso(-5)`); eq(cdWahl(b), null, '14 Tage nach R0/R1'); b.$(`delete S.coach.r01`);
  b.$(`S.p.subs = [{id:'s1', name:'Kriterium', date:iso(2), prio:'B'}]`); eq(cdWahl(b), null, '2 Tage vor B-Event'); b.$(`S.p.subs = []`);
  b.$(`S.p.eventDate = iso(10)`); eq(cdWahl(b), null, '14 Tage vor A-Event'); b.$(`S.p.eventDate = '2027-04-25'`);
  eq(cdJ(b, `coDaAuWahl(coPack(), {id:'OK', calm:false})`).k, 'ftp', 'wieder frei');
  const c = await cdApp({pro:false, w:i => i <= 2 ? {rh:56} : {}}); cdOhneNz(c);
  c.$(`S.p.res = {...(S.p.res || {}), [S.wk]:{ftp:280, st:'ahead'}}`); eq(cdWahl(c).k, 'rh', 'Ruhepuls geht vor, kein FTP');
  a.noErrors(); b.noErrors();
});

test('AU-21 Nr. 2: Gesundheitswort in der Notiz → einmal lokal nach dem Befinden fragen, Plan bleibt; nur wenn Notizen an den Coach gehen', async () => {
  const a = await cdApp();
  a.$(`S.coach.au = {}`);
  const plan0 = a.$('JSON.stringify(S.plan)');
  eq(cdWahl(a).k, 'nzf', 'Halskratzen in der Notiz von heute');
  const html = a.$(`coDaAuUi(coPack(), {id:'OK', calm:false}, true)`);
  ok(/Du hast etwas zu deinem Befinden notiert\./.test(html) && /Wie fühlst du dich heute\?/.test(html), 'ohne Frage der Karte: Frage');
  const tl = cdJ(a, `(S.coach.au = {}, coDaAuTeile(coPack(), {id:'OK', calm:false}, true, true))`); ok(/Du hast etwas zu deinem Befinden notiert\./.test(tl.vor) && !/Wie fühlst|<button/.test(tl.vor), 'mit Frage der Karte: nur der Satz');
  eq(a.$('JSON.stringify(S.plan)'), plan0, 'Plan unverändert'); ok(!/^R0/.test(a.$(`coRule(coPack()).id`)), 'setzt nie selbst R0');
  a.$(`S.coach.au.nz.d = iso(-1)`); eq(cdWahl(a), null, 'nur einmal');
  a.$(`S.coach.au = {}; S.coDa.no = undefined; delete S.coDa.no`); eq(cdWahl(a), null, 'ohne Notizen-Schalter nicht');
  a.noErrors();
});

/* ---------- Tester-Ergänzungen: Widerruf, hgWeg, unter 16, verworfene KI-Texte, Notizlänge, alte Sicherung, Englisch ---------- */
test('AU-17 Widerruf: Haken weg entfernt das Feld sofort aus dem nächsten Paket (Spruch, f1, w5); der Server nimmt das Paket ohne Zusatzblock', async () => {
  const D = await cdLib('coach-daten'), W = await cdLib('coach-wunsch'), K = await cdLib('coach');
  const a = await cdApp(); a.page('settings'); a.page('set-coach'); a.$("document.getElementById('fx-codaw').open = true");
  const w5 = () => cdJ(a, "coWuPaket('Wie war meine Woche?', [])");
  const sp = () => cdJ(a, "(() => { const P = coPack(), x = coKiPrep(P, coRule(P)); return x && x.paket ? x.paket : null; })()");
  const f1 = () => cdJ(a, "(() => { const f = dfxAkt(); return f ? dfxPaket(f) : null; })()");
  /* vorher: alles drin, der Server nimmt das Paket der App an */
  let w = w5(); ok(['werte', 'fahrten', 'notizen'].every(k => k in w), 'vorher alle drei');
  const sv = W.kiWuPaket(w); ok(sv && sv.notizen && sv.werte && sv.fahrten, 'Server nimmt das echte w5-Paket der App'); ok(W.kiWuPrompt(sv).includes(D.KI_DA_PROMPT), 'mit Zusatzblock');
  const s0 = sp(); if (s0) ok(Array.isArray(s0.notizen), 'Spruch vorher mit Notizen');
  /* Notizen: Haken weg über den Schalter in den Einstellungen */
  a.$("document.getElementById('coDa-no').click()"); eq(a.$("coDaOk('no')"), false);
  w = w5(); ok(!('notizen' in w) && 'werte' in w && 'fahrten' in w, 'Notizen sofort weg, Rest bleibt');
  const s1 = sp(); ok(!s1 || !('notizen' in s1), 'Spruch ohne Notizen'); const p1 = f1(); ok(!p1 || !('notiz' in p1), 'f1 ohne Notiz');
  eq(a.$("coDaSpruchNz('de')"), null); eq(a.$("coDaFahrtNz(iso(-1), 'de')"), null); eq(a.$("coDaW5Nz('de')"), null);
  /* Schlaf einzeln */
  a.$("document.getElementById('coDa-sl').click()"); w = w5(); ok(!('schlaf' in w.werte) && 'hrv' in w.werte && 'ruhepuls' in w.werte, 'nur Schlaf fällt weg');
  /* HRV und Ruhepuls: werte ganz weg; Fahrtverläufe zuletzt */
  a.$("coDaSet('hv', false); coDaSet('rh', false)"); w = w5(); ok(!('werte' in w) && 'fahrten' in w, 'werte weg');
  a.$("coDaSet('fv', false)"); w = w5(); eq(w.v, 'w4', 'alles aus: wieder w4'); ok(!['werte', 'fahrten', 'notizen'].some(k => k in w)); eq(a.$('S.coDa'), undefined, 'Speicher leer');
  /* Server: Paket nach Widerruf gültig, ohne die Felder, Prompt ohne Zusatzblock (kostet wie bisher) */
  const sv2 = W.kiWuPaket(w); ok(sv2 && !['werte', 'fahrten', 'notizen'].some(k => k in sv2), 'Server: ohne Felder'); ok(!JSON.stringify(W.kiWuPrompt(sv2)).includes('ZUSATZDATEN'), 'Server: ohne Zusatzblock');
  const s2 = sp(); if (s2) { const k = K.kiPaket(s2); ok(k && !('notizen' in k), 'Server: Spruch ohne Notizen'); eq(typeof K.kiSpruchPrompt(k), 'string', 'Spruch-Prompt wie bisher'); }
  /* nach Neustart bleibt der Widerruf */
  const b = await boot({now:cdNow, store:a.store()}); eq(b.$('coDaIrgend()'), false, 'Widerruf übersteht den Neustart'); b.noErrors(); a.noErrors();
});

test('hgWeg (Widerruf Gesundheitsdaten, Garmin trennen): Schalter Schlaf, HRV, Ruhepuls weg, keine Werte mehr im Paket; Zurücksetzen löscht auch Notizen', async () => {
  const a = await cdApp(); ok(cdJ(a, 'coDaWerte()'), 'vorher Werte');
  a.w.hgWeg(); a.$('save()');
  eq(Object.keys(a.$('S.coDa') || {}).sort(), ['fv', 'no'], 'Schlaf, HRV, Ruhepuls gelöscht');
  ['sl', 'hv', 'rh'].forEach(k => eq(a.$(`coDaOk('${k}')`), false, k));
  eq(a.$('coDaWerte()'), null, 'keine Werte'); const w = cdJ(a, "coWuPaket('Wie war meine Woche?', [])"); ok(!('werte' in w), 'w5 ohne werte');
  /* erneute Zustimmung zu Gesundheitsdaten schaltet die KI-Haken nicht wieder ein (AU-17: Standard aus) */
  a.$('S.hgOk = {at:Date.now(), v:1}; save()'); ['sl', 'hv', 'rh'].forEach(k => eq(a.$(`coDaOk('${k}')`), false, 'bleibt aus nach neuer Zustimmung: ' + k));
  /* ohne Gesundheitszustimmung lässt sich der Haken nicht setzen */
  a.w.hgWeg(); a.$("coDaSet('sl', true)"); eq(a.$("coDaGilt('sl')"), false, 'ohne S.hgOk kein Haken Schlaf');
  /* kaputter Speicher: hgWeg wirft nicht */
  a.$("S.coDa = 'x'"); a.w.hgWeg(); eq(a.$('S.coDa'), undefined); a.$("S.coDa = [1]"); a.w.hgWeg(); eq(a.$('S.coDa'), undefined);
  /* Garmin trennen (gmOff) ruft hgWeg */
  a.$(`S.hgOk = {at:1, v:1}; S.coDa = ${CD_ALLE}; save()`); a.w.gmOff(); eq(Object.keys(a.$('S.coDa') || {}).sort(), ['fv', 'no'], 'gmOff');
  a.noErrors();
  /* Zurücksetzen der App: Zustimmungen und Notizen weg */
  const b = await cdApp(); ok(b.$('coDaNz(iso(0))').length > 0); b.w.doReset();
  eq(b.$('S.coDa'), undefined, 'Reset: keine Zustimmung'); eq(b.$('S.nz'), undefined, 'Reset: keine Notizen'); eq(b.$('coDaNz(iso(0))'), '');
  b.noErrors();
});

test('Unter 16: gespeicherte Haken wirken nicht (Spruch, f1, w5, Auffälligkeit), Haken lassen sich nicht setzen; Englisch', async () => {
  const a = await cdApp(); a.$("S.p.birthDate = '2012-01-15'; S.d.birthDate = '2012-01-15'; save()");
  eq(a.$('coDaU16()'), true);
  eq(a.$('coDaWerte()'), null, 'keine Werte'); eq(a.$("coDaSpruchNz('de')"), null, 'Spruch ohne Notizen'); eq(a.$("coDaFahrtNz(iso(-1), 'de')"), null, 'f1 ohne Notiz'); eq(a.$("coDaW5Nz('de')"), null);
  const sp = cdJ(a, "(() => { const P = coPack(), x = coKiPrep(P, coRule(P)); return x && x.paket ? Object.keys(x.paket) : null; })()"); ok(!(sp || []).includes('notizen'), 'Spruch-Paket ohne Notizen');
  const f = cdJ(a, "(() => { const f = dfxAkt(); const p = f ? dfxPaket(f) : null; return p ? Object.keys(p) : null; })()"); ok(!(f || []).includes('notiz'), 'f1 ohne Notiz');
  ok(!/"(werte|notizen)"/.test(a.$("JSON.stringify(coWuPaket('Wie war meine Woche?', []))")), 'w5 ohne Werte und Notizen');
  a.$('S.coach.au = {}'); const au = cdJ(a, "coDaAuWahl(coPack(), {id:'OK', calm:false})"); ok(!au || au.k !== 'nzf', 'keine Befindensfrage aus Notizen');
  /* Setzen über den Weg der Einstellungen bleibt wirkungslos */
  a.$("S.coDa = undefined; delete S.coDa; save()"); ['sl', 'hv', 'rh', 'no'].forEach(k => a.$(`coDaSet('${k}', true)`));
  eq(a.$("S.coDa"), undefined, 'kein Haken gespeichert'); a.$("coDaSet('fv', true)"); eq(a.$("coDaOk('fv')"), true, 'Fahrtverläufe gehen');
  /* Logbuch: Notiz bleibt im Gerät */
  a.$(`lbSync(false); lbSel = 'g2'; goPg('lb-ride')`); ok(/Deine Notiz bleibt im Gerät/.test(a.$(`document.getElementById('lbNzH').innerText`)), 'Hinweis im Logbuch');
  /* Grenze: genau 16 → wieder angeboten */
  a.$("S.p.birthDate = S.d.birthDate = '2010-11-12'; save()"); eq(a.$('coDaU16()'), false, 'am 16. Geburtstag');
  a.$("S.p.birthDate = S.d.birthDate = '2010-11-13'; save()"); eq(a.$('coDaU16()'), true, 'einen Tag vor dem 16. Geburtstag');
  /* Englisch */
  a.$("S.p.birthDate = S.d.birthDate = '2012-01-15'; save()"); await a.en(); a.w.__iMiss = new Map(); a.page('settings'); a.page('set-coach'); a.$("document.getElementById('fx-codaw').open = true");
  ok(/Under 16, health values and notes are not sent to the AI/.test(a.$("document.getElementById('fx-coda').textContent")), 'englischer Hinweis'); eq([...a.w.__iMiss.keys()], [], 'englisch vollständig');
  a.noErrors();
});

test('Verworfene KI-Texte: Diagnose oder erfundene Zahl → die App zeigt ihren eigenen Text (Spruch, Frag den Coach, Deine Fahrt)', async () => {
  /* Spruch über die Karte mit nachgebautem /api/coach */
  const a = await cdApp(); a.$('coMehrAuf = true; dfxAkt = () => null'); const log = [];
  a.w.fetch = async (u, o) => { log.push(String(u)); if (String(u) !== '/api/coach') return new Response('{}', {status:200}); return new Response(JSON.stringify({spruch:'Halskratzen klingt nach einem Infekt, Alex.'}), {status:200}); };
  a.page(null); const s18 = a.$('coPrep().rep.spruch'); await a.tick(40);
  ok(log.includes('/api/coach'), 'Anfrage gestellt'); const t = a.text();
  ok(!/klingt nach einem Infekt/.test(t), 'KI-Text verworfen'); ok(t.includes(s18), 'Spruch der App steht'); ok(a.$('S.coach.kiErr && S.coach.kiErr["AU-22"]') >= 1, 'Code AU-22 gezählt');
  eq(a.$('S.coach.kiTag.st'), 'pruef');
  /* Gegenprobe: neutral aufgegriffene Notiz besteht die AU-Prüfung */
  const ck = cdJ(a, "(() => { const P = coPack(), x = coKiPrep(P, coRule(P)); return x && x.pruef ? coKiCheck({spruch:'Du hast Halskratzen notiert, trag dein Befinden ein.'}, x.pruef).codes : null; })()");
  ok(ck === null || !ck.includes('AU-22'), 'neutrale Notiz ohne AU-22: ' + JSON.stringify(ck));
  /* Frag den Coach (w5): erfundene Schlafzahl im Kern → Ersatztext der App; Diagnose im „Ausführlicher“ → nur dieser Satz fällt weg */
  const pk = 'coWuPaket(\'Wie habe ich geschlafen?\', [])', ant = (g, m) => cdJ(a, `(() => { const pk = ${pk}; const r = coW5AntRes({aktion:'antwort', thema:'verlauf', grund:${JSON.stringify(g)}, mehr:${JSON.stringify(m || '')}}, {w5:pk, frage:'Wie habe ich geschlafen?', fit:pk.fit}); return {q:r.quelle, g:r.grund, m:r.mehr}; })()`);
  const ws = cdJ(a, `${pk}.werte.schlaf`); const hm = `${ws.mittel7.h} Std. ${ws.mittel7.m ? ws.mittel7.m + ' Min.' : ''}`.trim();
  const gut = ant(`Du hast im Mittel ${hm} geschlafen.`); eq(gut.q, 'ki', 'Zahl aus dem Paket besteht: ' + JSON.stringify(gut));
  const r1 = ant('Du hast im Mittel 5 Std. 10 Min. geschlafen.'); eq(r1.q, 'ersatz', 'erfundene Zahl'); eq(r1.g, a.$('CO_WU_ERSATZ.de'), 'Text der App');
  const r2 = ant('Dein Schlaf klingt nach Übertraining.'); eq(r2.q, 'ersatz', 'Diagnose im Kern');
  const r3 = ant(`Du hast im Mittel ${hm} geschlafen.`, 'Das deutet auf eine Erkältung hin. Ruhig weiterfahren.'); eq(r3.q, 'ki'); ok(!r3.m.some(s => /Erkältung/.test(s)), 'Diagnose-Satz im Ausführlicher fällt weg: ' + JSON.stringify(r3.m));
  /* Deine Fahrt (f1): Zahl aus der Notiz, die nicht im Paket steht, und Prognose werden verworfen */
  const f1 = (s, nz) => a.$(`dfxText(${JSON.stringify(s)}, {sprache:'de', ton:'kumpel', fahrt:{gruende:['keiner']}, notiz:${JSON.stringify(nz)}}, coW5Zahlen({fahrt:{gruende:['keiner']}}))`);
  eq(f1('Du hast notiert, dass die Beine nach 37 Minuten schwer waren.', 'Beine nach 37 Minuten schwer'), false, 'Zahl aus der Notiz');
  eq(f1('Die Beine sind bald wieder fit.', 'Beine schwer'), false, 'Prognose');
  ok(f1('Du hast notiert, dass die Beine schwer waren.', 'Beine schwer'), 'Gegenprobe ohne Zahl');
  a.noErrors();
});

test('Notiz über 300 Zeichen: Feld begrenzt, Speicher kürzt (Grenze 300/301), Paket bleibt ≤ 300, Server lehnt 301 ab', async () => {
  const a = await cdApp(), D = await cdLib('coach-daten'), W = await cdLib('coach-wunsch');
  a.$(`coDaNzSet(iso(-3), 'a'.repeat(300))`); eq(a.$('coDaNz(iso(-3)).length'), 300, 'genau 300 bleibt');
  a.$(`coDaNzSet(iso(-3), 'b'.repeat(301))`); eq(a.$('coDaNz(iso(-3))'), 'b'.repeat(300), '301 wird auf 300 gekürzt');
  /* zu langer Altbestand im Speicher (von Hand): Lesen kürzt */
  a.$(`S.nz[iso(-4)] = {t:'c'.repeat(500), at:1}; save()`); eq(a.$('coDaNz(iso(-4)).length'), 300, 'Lesen kürzt');
  const w = cdJ(a, "coWuPaket('Wie war meine Woche?', [])"); ok(w.notizen.every(x => x.text.length <= 300), 'im Paket höchstens 300'); ok(W.kiWuPaket(w), 'Server nimmt es an');
  eq(D.kiDaText('x'.repeat(300)), 'x'.repeat(300)); eq(D.kiDaText('x'.repeat(301)), undefined, 'Server: 301 abgelehnt, nicht gekürzt');
  /* Feld im Logbuch: maxlength und Speichern über onchange */
  a.$(`lbSync(false); lbSel = 'g2'; goPg('lb-ride')`); const el = 'document.getElementById(\'lbNz\')';
  a.$(`${el}.value = 'Gegenwind ' + 'y'.repeat(350); ${el}.dispatchEvent(new Event('change'))`);
  ok(a.$('coDaNz(iso(-2)).length') <= 300, 'über das Feld höchstens 300');
  a.noErrors();
});

test('Alte Sicherungsdatei und alter Speicherstand ohne coDa und nz laden: alles aus, keine Notizen, Logbuch und Coach laufen; kaputte Felder', async () => {
  const a = await cdApp(); await a.w.exportPlans(); const o = JSON.parse(await a.$('__downloads[0].blob').text());
  ok(o.state.coDa && o.state.nz, 'neue Sicherung enthält beide Felder');
  delete o.state.coDa; delete o.state.nz; const alt = a.w.bkParse(JSON.stringify(o)); ok(alt && alt.state && !alt.state.coDa && !alt.state.nz, 'alte Sicherung ist gültig');
  for (const [nm, coDa, nz] of [['ohne', undefined, undefined], ['kaputt', 'x', [1, 2]], ['falsche Version', {no:{at:1, v:9}, sl:{at:0, v:1}}, {'2026-11-12':'nur Text', kaputt:{t:5}}]]) {
    const raw = JSON.parse(a.store()[a.$('K')]); delete raw.coDa; delete raw.nz; if (coDa !== undefined) raw.coDa = coDa; if (nz !== undefined) raw.nz = nz;
    const b = await boot({now:cdNow, store:{...a.store(), [a.$('K')]:JSON.stringify(raw)}});
    eq(b.$('coDaIrgend()'), false, nm + ': keine Zustimmung'); eq(b.$('coDaNz(iso(0))'), '', nm + ': keine Notiz');
    const w = cdJ(b, "coWuPaket('Wie war meine Woche?', [])"); ok(!['werte', 'fahrten', 'notizen'].some(k => k in w), nm + ': Paket ohne neue Felder');
    b.page(null); b.page('settings'); b.page('set-coach');
    eq(b.$("[...document.querySelectorAll('#fx-codaw input[type=checkbox]')].map(i => i.checked).filter(Boolean).length"), 0, nm + ': alle Haken aus');
    b.$(`lbSync(false); lbSel = 'g2'; goPg('lb-ride')`); ok(b.$(`!!document.getElementById('lbNz')`), nm + ': Notizfeld da');
    b.$(`coDaNzSet(iso(0), 'neu')`); eq(b.$('coDaNz(iso(0))'), 'neu', nm + ': neue Notiz speicherbar');
    b.noErrors(nm);
  }
});

test('Englisch: w5-Paket mit festen Trendwörtern, Eventname ersetzt, Server nimmt es an; englische Diagnose- und Prognosewörter werden verworfen', async () => {
  const W = await cdLib('coach-wunsch'), D = await cdLib('coach-daten');
  const a = await cdApp(); a.$(`coDaNzSet(iso(0), 'Scratchy throat since this morning, Radmarathon Nord is soon')`); await a.en();
  const w = cdJ(a, "coWuPaket('How was my week?', [])"); eq(w.sprache, 'en'); eq(w.v, 'w5');
  ok(D.KI_DA_SL_TREND.includes(w.werte.schlaf.trend) && D.KI_DA_RH_TREND.includes(w.werte.ruhepuls.trend), 'Trendwörter bleiben die festen Werte');
  ok(!/Radmarathon Nord/.test(JSON.stringify(w)), 'Eventname ersetzt: ' + w.notizen[0].text); ok(W.kiWuPaket(w), 'Server nimmt das englische Paket an');
  const nz = {notizen:[{vorTagen:0, text:'Scratchy throat since this morning'}]}, t = s => a.$(`coDaText(${JSON.stringify(s)}, ${JSON.stringify(nz)})`);
  eq(t('That sounds like an infection.'), false, 'sounds like / infection'); eq(t('Take some ibuprofen.'), false, 'Medikament'); eq(t('It will go away in a few days.'), false, 'Prognose');
  eq(t('Your body battery is low.'), false, 'Garmin-Wertung'); eq(t('This is nothing serious.'), false, 'Entwarnung');
  eq(t('Easy spin today, the plan stays.'), true, 'neutral');
  /* Logbuch und Einstellungen englisch vollständig */
  a.$(`lbSync(false); lbSel = 'g2'; goPg('lb-ride')`); const lb = a.$(`document.getElementById('fx-lbnz').textContent`);
  ok(/Note for this day/.test(lb) && !/Notiz|Nur für dich|Einstellungen/.test(lb), 'Notizfeld im Logbuch englisch: ' + lb);
  a.page('settings'); a.w.__iMiss = new Map(); a.page('set-coach'); a.$("document.getElementById('fx-codaw').open = true");
  ok(/What the coach may see/.test(a.$("document.getElementById('fx-coda').textContent")), 'Block englisch'); eq([...a.w.__iMiss.keys()], [], 'keine fehlenden Übersetzungen');
  a.noErrors();
});

/* ---------- Korrekturrunde 1: Alter bei hgKi, AU-22 am ungekürzten Text, snOdd, AU-14 je Quelle, AU-18a je Satz, Begründungen, Hinweis, Notizfeld ---------- */
test('Korrektur 1: unter 16 geht auch die Einschätzung der Nachtwerte (S.hgKi) nicht an die KI', async () => {
  const a = await cdApp(); a.$("S.hgKi = {at:1, v:1}; save()");
  eq(a.$('hgKiOk()'), true, 'erwachsen: Schalter wirkt');
  a.$("S.p.birthDate = S.d.birthDate = '2012-01-15'; save()");
  eq(a.$('hgKiOk()'), false, 'unter 16 wirkungslos'); eq(a.$('hgKiWort()'), null, 'kein Feld nacht'); eq(a.$("hgKiSchalter('x')"), '', 'kein Schalter');
  ok(!('nacht' in (cdJ(a, "(() => { const P = coPack(), x = coKiPrep(P, coRule(P)); return x ? x.paket : {}; })()") || {})), 'Spruch-Paket ohne nacht');
  a.$("delete S.hgKi; hgKiSet(true)"); eq(a.$('S.hgKi'), undefined, 'Haken lässt sich nicht setzen');
  a.page('settings'); a.page('set-coach'); ok(!a.$("!!document.querySelector('.hgKiOk')"), 'Schalter nicht angezeigt'); a.noErrors();
});

test('Korrektur 1 (AU-22): Bewertung, Medikament, Arzt, Prognose, Diagnose-Muster und Garmin-Wörter sperren auch, wenn sie in der Notiz stehen', async () => {
  const a = await cdApp();
  const nz = {notizen:[{vorTagen:0, text:'Ibuprofen genommen, Halskratzen, war beim Arzt, Body Battery leer, klingt nach Grippe, harmlos'}]}, t = s => a.$(`coDaText(${JSON.stringify(s)}, ${JSON.stringify(nz)})`);
  eq(t('Du hast Ibuprofen notiert, nimm weiter Ibuprofen.'), false, 'Medikament aus der Notiz');
  eq(t('Du hast Halskratzen notiert, geh zum Arzt.'), false, 'Arzthinweis');
  eq(t('Du hast Halskratzen notiert, das klingt nach Grippe.'), false, 'Diagnose-Muster und Krankheitsname');
  eq(t('Du hast notiert, dass deine Body Battery leer war.'), false, 'Garmin-Wort');
  eq(t('Du hast Halskratzen notiert, das ist harmlos.'), false, 'Bewertung');
  eq(t('Du hast Halskratzen notiert, das geht bald weg.'), false, 'Prognose'); eq(t('Du hast Halskratzen notiert. Das geht in zwei Tagen weg.'), false, 'Prognose mit Zeitangabe');
  eq(t('Du hast Halskratzen notiert. Trag dein Befinden ein, dann passt die App den Tag an.'), true, 'Beschwerdewort aus der Notiz bleibt erlaubt');
  eq(t('Du hast Grippe notiert. Trag dein Befinden ein.'), true, 'Krankheitsname wörtlich aus der Notiz');
  /* dieselben Sätze an den Stellen, die vorher die Notizwörter herausgenommen haben: f1 (48o), w5 (48m), Spruch (48f) */
  const f1 = s => a.$(`dfxText(${JSON.stringify(s)}, {sprache:'de', ton:'kumpel', fahrt:{gruende:['keiner']}, notiz:'Ibuprofen genommen, war beim Arzt'}, coW5Zahlen({fahrt:{gruende:['keiner']}}))`);
  eq(f1('Du hast Ibuprofen notiert, nimm weiter Ibuprofen.'), false, 'f1: Medikament'); eq(f1('Du hast notiert, dass du beim Arzt warst. Geh wieder zum Arzt.'), false, 'f1: Arzt');
  const w5 = s => a.$(`coTpText(${JSON.stringify(s)}, {prof:'verlauf', pk:{notizen:[{vorTagen:0, text:'Ibuprofen genommen, war beim Arzt'}]}})`);
  eq(w5('Du hast Ibuprofen notiert, nimm weiter Ibuprofen.'), '', 'w5: Medikament'); eq(w5('Du hast notiert, dass du beim Arzt warst.'), '', 'w5: Arzt');
  const sp = s => cdJ(a, `(() => { const P = coPack(), x = coKiPrep(P, coRule(P)); if (!x) return null; return coKiCheck({spruch:${JSON.stringify(s)}}, {...x.pruef, notizen:[{vorTagen:0, text:'Ibuprofen genommen, Halskratzen'}]}).ok; })()`);
  const r = sp('Du hast Ibuprofen notiert, nimm weiter Ibuprofen.'); ok(r === null || r === false, 'Spruch: Medikament verworfen');
  a.noErrors();
});

test('Korrektur 1 (AU-23): Notiz und Einschätzung der Nachtwerte nicht im selben Satz', async () => {
  const a = await cdApp(), nz = [{vorTagen:0, text:'Halskratzen'}];
  const t = (s, x) => a.$(`coDaText(${JSON.stringify(s)}, ${JSON.stringify({notizen:nz, ...x})})`);
  eq(t('Du hast Halskratzen notiert, das passt zu deiner Einschätzung.', {nacht:{stufe:'Eher ruhig', auffaellig:[]}}), false, 'mit nacht: Verknüpfung verworfen');
  eq(t('Du hast Halskratzen notiert. Trag dein Befinden ein.', {nacht:{stufe:'Eher ruhig', auffaellig:[]}}), true, 'Gegenprobe');
});

test('Korrektur 1 (AU-11a, AU-14): unplausibler Fitness-Check nie; FTP höchstens einmal je Check-Woche bzw. in 21 Tagen je Quelle', async () => {
  const a = await cdApp({pro:false}); cdOhneNz(a);
  a.$(`S.p.res = {...(S.p.res || {}), [S.wk]:{ftp:520, st:'ahead', lo:255, hi:270}}`); eq(a.$('snOdd(S.p.res[S.wk], S.p)'), true); eq(cdWahl(a), null, 'snOdd: nicht melden');
  a.$(`S.p.res[S.wk].ftp = 280; S.coach.au = {}`); eq(cdWahl(a).src, 'a', 'plausibel: melden');
  a.$(`coDaAuUi(coPack(), {id:'OK', calm:false}, true)`); ok(a.$(`S.coach.au.fq.a.w === S.p.start + '|' + S.wk`), 'Check-Woche gemerkt');
  a.$(`S.coach.au.d = iso(-1)`); eq(cdWahl(a), null, 'dieselbe Check-Woche: nicht noch einmal');
  a.$(`S.p.res[S.wk].ftp = 290`); eq(cdWahl(a), null, 'auch nicht mit anderem Wert derselben Woche');
  a.$(`S.coach.au = {fq:{a:{w:S.p.start + '|' + (S.wk - 3), d:iso(-25)}}}`); eq(cdWahl(a).src, 'a', 'neue Check-Woche: wieder');
  a.$(`S.coach.au = {ft:{v:290, src:'a', d:iso(-2)}}`); eq(cdWahl(a), null, 'alter Stand (au.ft) zählt mit');
  /* Quelle b: 21 Tage Ruhe, auch wenn sich der Median verschiebt */
  const b = await cdApp({pro:false}); cdOhneNz(b);
  b.$(`S.p.exe[S.wk + '-1'].acts = [['FTP auf 270 W setzen', 'setFtpNow(270)', 1]]; S.p.exe[S.wk + '-1'].at = Date.now() - 864e5`);
  b.$(`S.coach.au = {fq:{b:{d:iso(-10)}}}`); eq(cdWahl(b), null, 'vor 10 Tagen gemeldet');
  b.$(`S.p.exe[S.wk + '-1'].acts = [['FTP auf 275 W setzen', 'setFtpNow(275)', 1]]`); eq(cdWahl(b), null, 'neuer Median nach 10 Tagen: weiter Ruhe');
  b.$(`S.coach.au = {fq:{b:{d:iso(-21)}}}`); eq(cdWahl(b).src, 'b', 'nach 21 Tagen wieder');
  a.noErrors(); b.noErrors();
});

test('Korrektur 1 (AU-18a): In Sätzen über Ruhepuls, HRV oder Schlaf nur die Zahlen genau dieses Werts', async () => {
  const a = await cdApp();
  const pk = 'coWuPaket(\'Wie ist mein Ruhepuls?\', [])', W = cdJ(a, `${pk}.werte`), rh = W.ruhepuls, hv = W.hrv;
  ok(rh.status === 'ok' && hv.status === 'ok' && rh.mittel7 !== hv.mittel7, 'Ausgangslage: ' + JSON.stringify([rh, hv]));
  const ant = g => cdJ(a, `(() => { const pk = ${pk}; const r = coW5AntRes({aktion:'antwort', thema:'verlauf', grund:${JSON.stringify(g)}, mehr:''}, {w5:pk, frage:'Wie ist mein Ruhepuls?', fit:pk.fit}); return r.quelle; })()`);
  eq(ant(`Dein Ruhepuls lag im Mittel bei ${rh.mittel7} Schlägen pro Minute.`), 'ki', 'eigener Wert mit Einheit');
  eq(ant(`Dein Ruhepuls lag im Mittel bei ${rh.mittel7}, üblich sind ${rh.ueblich}.`), 'ki', 'eigene Werte ohne Einheit');
  eq(ant(`Dein Ruhepuls lag im Mittel bei ${hv.mittel7}.`), 'ersatz', 'Zahl der HRV im Ruhepuls-Satz');
  eq(ant(`Dein Ruhepuls lag im Mittel bei ${hv.mittel7} Schlägen pro Minute.`), 'ersatz', 'HRV-Zahl mit Schlägen');
  eq(ant(`Deine HRV lag im Mittel bei ${hv.mittel7} ms.`), 'ki', 'HRV mit ms');
  eq(ant(`Deine HRV lag im Mittel bei ${rh.ueblich}.`), 'ersatz', 'Ruhepuls-Zahl im HRV-Satz');
  a.noErrors();
});

test('Korrektur 1 (AU-22): Begründungen der KI (coWuGrund) bestehen mit neuen Daten auch coDaText', async () => {
  const a = await cdApp();
  const g = (s, mit) => a.$(`(() => { const pk = coWuPaket('Kann ich heute fahren?', []); coDaGrundPk = ${mit ? 'pk' : 'null'}; try { return coWuGrund(${JSON.stringify(s)}); } finally { coDaGrundPk = null; } })()`);
  const s = 'Das ist harmlos, der Tag bleibt locker.';
  eq(g(s, true), '', 'mit Werten, Fahrten, Notizen: Bewertung verworfen');
  eq(g('Der Tag bleibt locker.', true), 'Der Tag bleibt locker.', 'Gegenprobe');
  a.noErrors();
});

test('Korrektur 1: Hinweis nur mit Pro (coKiOn), Weg aus den Neuigkeiten ohne Pro zum Pro-Code; R10a bleibt bei minimierter Karte', async () => {
  const a = await cdApp(); const dyk = () => a.$("DYK.find(x => x[0] === 'coda')[4]()");
  eq(dyk(), true, 'mit Pro');
  a.$("S.coach.team = ''; save()"); eq(dyk(), false, 'ohne Pro-Code kein Hinweis'); eq(a.$('coOn()'), true);
  a.$('coDaAuf = false; dykCoDa()'); eq(a.$('coDaAuf'), false, 'ohne Pro: Abschnitt bleibt zu'); await a.tick(120); ok(a.$("!!document.getElementById('copuTeam')"), 'Pro-Code-Feld da');
  /* minimiert: die Meldung „verpasst“ ersetzt R10a nicht */
  const b = await cdApp({pro:false}); cdOhneNz(b); b.$(`S.p.start = iso(-60); coAt = d => (d === iso(-3) || d === iso(-4)) ? {x:{}, o:{m:60, t:'base', n:'Grundlage'}, done:false, blk:false, w:S.wk, i:0} : null`);
  eq(b.$(`coDaAuR10a(coPack(), {id:'R10a', calm:false})`), true, 'offen: ersetzt');
  b.$('S.coach.min = 1'); eq(b.$(`coDaAuR10a(coPack(), {id:'R10a', calm:false})`), false, 'minimiert: R10a bleibt');
  a.noErrors(); b.noErrors();
});

test('Korrektur 1 (Design): Block mit Empfänger und Rechtsgrundlage einmal oben, je Haken Einwilligung, „Geht mit“, „Geht nie mit“; Gedächtnis außerhalb', async () => {
  const a = await cdApp(); a.page('settings'); a.page('set-coach'); a.$("document.getElementById('fx-codaw').open = true");
  const t = a.$("document.getElementById('fx-codaw').textContent");
  eq((t.match(/Rechtsgrundlage/g) || []).length, 1, 'Rechtsgrundlage einmal'); eq((t.match(/Anthropic/g) || []).length, 1, 'Empfänger einmal');
  eq(a.$("[...document.querySelectorAll('#fx-codaw label')].filter(l => /Ich willige (ausdrücklich )?ein/.test(l.textContent)).length"), 5, 'je Haken ein Einwilligungssatz am Haken');
  eq((t.match(/Geht mit:/g) || []).length, 5); eq((t.match(/Geht nie mit:/g) || []).length, 5);
  ok(a.$("!document.querySelector('#fx-coda #fx-cogd') && !!document.getElementById('fx-cogd')"), 'Coach-Gedächtnis außerhalb des Blocks');
  ok(a.$("parseFloat(getComputedStyle(document.querySelector('#fx-codaw > summary')).fontSize) < parseFloat(getComputedStyle(document.querySelector('#fx-coda > p')).fontSize)"), 'Abschnittstitel kleiner als die Blocküberschrift');
  a.noErrors();
});

test('Korrektur 1 (Design): Notizfeld mit Zähler (aria-live, ab 280 hervorgehoben), Hinweis beim gekürzten Einfügen, 5 Zeilen', async () => {
  const a = await cdApp(); a.$(`lbSync(false); lbSel = 'g2'; goPg('lb-ride')`); const el = "document.getElementById('lbNz')";
  eq(a.$(`${el}.rows`), 5); eq(a.$("document.getElementById('lbNzZ').getAttribute('aria-live')"), 'polite');
  const n0 = a.$('coDaNz(iso(-2)).length'); eq(a.$("document.getElementById('lbNzZ').textContent"), n0 + '/300');
  a.$(`${el}.value = 'x'.repeat(285); coDaNzZ(${el})`); eq(a.$("document.getElementById('lbNzZ').textContent"), '285/300'); ok(/coWarn/.test(a.$("document.getElementById('lbNzZ').getAttribute('style')")), 'ab 280 hervorgehoben');
  a.$(`${el}.value = 'x'.repeat(100); coDaNzZ(${el})`); ok(!/coWarn/.test(a.$("document.getElementById('lbNzZ').getAttribute('style')")), 'darunter nicht');
  a.$(`${el}.value = ''; ${el}.setSelectionRange(0, 0); coDaNzPaste({clipboardData:{getData:() => 'y'.repeat(400)}}, ${el})`); ok(/gekürzt/.test(a.$("document.getElementById('lbNzK').textContent")), 'Hinweis beim Einfügen');
  a.$(`coDaNzPaste({clipboardData:{getData:() => 'kurz'}}, ${el})`); eq(a.$("document.getElementById('lbNzK').textContent"), '', 'kurzer Text: kein Hinweis');
  a.noErrors();
});

test('Korrektur 2: Notiz „Krankheit“ erlaubt keine Entwarnung („Du bist wieder gesund“); „physiologisch“ ist kein Arztwort', async () => {
  const a = await cdApp(), t = (s, nz) => a.$(`coDaText(${JSON.stringify(s)}, ${JSON.stringify({notizen:[{vorTagen:0, text:nz}]})})`);
  eq(t('Du bist wieder gesund.', 'Krankheit'), false, 'Bewertung trotz Notiz verworfen');
  eq(t('Du hast Krankheit notiert. Trag dein Befinden ein.', 'Krankheit'), true, 'Gegenprobe: Wort aus der Notiz neutral');
  eq(t('Das ist eine physiologische Anpassung an das Training.', 'Beine schwer'), true, '„physiologisch“ schlägt nicht an');
  eq(t('Frag deine Physiotherapeutin.', 'Beine schwer'), false, 'Physiotherapeutin'); eq(t('Geh zum Physio.', 'Beine schwer'), false, 'Physio');
  a.noErrors();
});

test('Korrektur 2: „Frag den Coach“ mit „Knieschmerzen“ → nichts an die KI, fester Text der App; ein Arztsatz der KI fällt weg', async () => {
  const a = await cdApp(), log = []; a.w.fetch = async (u) => { log.push(String(u)); return new Response('{}', {status:200}); };
  a.page(null); await a.tick(40); const n0 = log.length; a.$(`coWuSt.txt = 'Knieschmerzen'`); await a.w.coWuSend(); await a.tick(20);
  eq([a.$('coWuSt.st'), a.$('coWuSt.g')], ['gesund', 'schmerz']); eq(log.slice(n0), [], 'Frage nicht gesendet');
  ok(/Schmerzen oder verletzt eintragen/.test(a.text()), 'fester Text der App mit Befindens-Knopf');
  const w5 = s => a.$(`coTpText(${JSON.stringify(s)}, {prof:'verlauf', pk:{notizen:[{vorTagen:0, text:'Knieschmerzen'}]}})`);
  eq(w5('Mit Knieschmerzen geh zum Arzt.'), '', 'Arzthinweis nie von der KI');
  a.noErrors();
});

test('Korrektur 2: Hinweis „gekürzt“ und „Notiz gespeichert“ gelten nur für ihren Tag; FTP-Satz mit geschütztem Leerzeichen vor „W“', async () => {
  const a = await cdApp(); a.$(`lbSync(false); lbSel = 'g2'; goPg('lb-ride')`); const el = "document.getElementById('lbNz')";
  a.$(`${el}.value = ''; ${el}.setSelectionRange(0, 0); coDaNzPaste({clipboardData:{getData:() => 'y'.repeat(400)}}, ${el}); coDaNzMsg = 'Notiz gespeichert.'`);
  ok(/gekürzt/.test(a.$("document.getElementById('lbNzK').textContent")), 'Hinweis am selben Tag');
  a.$(`lbSel = 'g1'; render()`); eq(a.$("document.getElementById('lbNzK').textContent"), '', 'anderer Tag: kein Hinweis'); ok(!/Notiz gespeichert/.test(a.text()), 'anderer Tag: keine Meldung');
  ['de', 'en'].forEach(L => ['ftpA', 'ftpB'].forEach(k => { const s = a.$(`coDaAuT('${k}', '${L}', {v:270, ftp:250})`); ok(s.includes('270 W') && s.includes('250 W') && !/\d W/.test(s), `${k} ${L}: ${s}`); }));
  a.noErrors();
});
