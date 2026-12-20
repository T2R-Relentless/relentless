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
