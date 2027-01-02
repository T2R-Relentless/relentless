/* F95, dritter Teil (Korrekturrunde 1): zweite Aufzeichnung und weitere Fahrt am Renntag, Vorwoche vorher = nachher, eine Antwort je Einheit,
   gelöschte Fahrt, Knopf am Long-Ride-Tag, FTP nie senken, Fitness-Check kurz nach einem Rennen, ein Rückweg, kein Satz doppelt, Urteil erst
   nach der Antwort. Helfer aus zwift-erkennung.test.js und zwift-erkennung-plan.test.js. Alle Werte sind erfunden. */
R.file = 'zwift-erkennung-korrektur';
const ZK_HART = [[600, 150, 120], [300, 262, 165], [120, 150, 140], [300, 262, 168], [120, 150, 140], [300, 262, 170], [120, 150, 140], [300, 262, 170], [600, 255, 168], [300, 140, 130]];
const ZK_V = 'Zwift - Hammie Hammer'; /* Name ohne Aussage: gefragt wird nach dem Verlauf */
const zkZahl = (t, s) => t.split(s).length - 1;
const ZK_CHK = 'So kurz nach einem Rennen fällt er zu niedrig aus.', ZK_G = 'Gestern war ein Rennen. Der Fitness-Check fällt heute zu niedrig aus.';

test('F95 B1 Zwei Fahrten am Renntag: nie zwei Knöpfe, Kopie oder harte Fahrt vor und nach dem Rennen, an Ruhetag und Grundlage; „Kein Rennen“ lässt den Vorschlag wieder zu', async () => {
  for (const art of ['ruhe', 'basis']) for (const vorher of [true, false]) {
    const a = await zfApp(['ruhe', art, 'vo2', 'ruhe', 'thr', 'long', 'ruhe'], 1), P = zfPlan(a), m = art + (vorher ? ', Fahrt zuerst' : ', Rennen zuerst'); let id, k;
    if (vorher) { k = zfImp(a, 1, ZK_HART, 'Radfahren', 8); if (art === 'ruhe') eq(zfKnoepfe(a).filter(c => /paAccept|dfxTake/.test(c)).length, 1, m + ': ohne Rennen ein Vorschlag'); id = zfImp(a, 1, ZF_RENN(), RACE); } else { id = zfImp(a, 1, ZF_RENN(), RACE); k = zfImp(a, 1, ZK_HART, 'Radfahren', 20); }
    eq(zfKnoepfe(a), ['ppJa()'], m); eq(zfPlan(a), P, m + ': Plan gleich'); a.page('rides'); ok(![...a.w.document.querySelectorAll('button')].some(b => /paAccept/.test(b.getAttribute('onclick') || '')), m + ': auch bei den Fahrten nicht');
    a.$(`lbOpenRide('${k}')`); ok(!/paAccept|mfSoften/.test(a.w.document.body.innerHTML.replace(/<script[\s\S]*?<\/script>/g, '')), m + ': Fahrtansicht');
    a.$(`zwfNein('${id}')`); const X = a.$(`Object.values(S.p.extra).filter(e => e.prop && paLive(e.prop)).length`); ok(X >= 1, m + ': nach „Kein Rennen“ wieder ein Vorschlag'); eq(zfPlan(a), P); const V = zfKnoepfe(a); ok(V.length === 1 && /paAccept|dfxTake/.test(V[0]), m + ': ' + V); zfOk(a); }
  /* über „Ja“: vorher offene Frage, dann Antwort */
  const a = await zfApp(['ruhe', 'ruhe', 'vo2', 'ruhe', 'thr', 'long', 'ruhe'], 1); zfImp(a, 1, ZK_HART, 'Radfahren', 8); const f = zfImp(a, 1, ZF_RENN(), ZK_V); eq(a.$(`zwfSt('${f}')`), 'frage'); eq(zfKnoepfe(a), [], 'offene Frage: kein Knopf'); a.$(`zwfJa('${f}')`); eq(zfKnoepfe(a), ['ppJa()']); zfOk(a);
});

test('F95 B2 Vorwoche: Markieren, „Rückgängig“ und „Kein Rennen“ lassen Haken, Minuten und Belastung, wie sie waren', async () => {
  const S0 = "JSON.stringify([S.prevPlan, S.p.wh[1], Object.keys(S.p.exe), Object.keys(S.p.extra)])";
  let a = await zfApp(['ruhe', 'basis', 'ruhe', 'ruhe', 'ruhe', 'long', 'ruhe'], 5); zfImp(a, 1, [[3600, 170, 130]], 'Radfahren'); const id = zfImp(a, 5, [[7800, 170, 135]], ZK_V); a.setNow(at(2026, 11, 16)); a.page(null); eq(a.$('S.wk'), 2); const v = a.$(S0), dm = a.$('S.p.wh[1].dm'), dt = a.$('S.p.wh[1].dt'); ok(dm >= 189, 'Minuten der Fahrten: ' + dm);
  a.$(`zwfJa('${id}')`); eq([a.$('S.prevPlan.done[5] || null'), a.$('S.p.wh[1].dm'), a.$('S.p.wh[1].dt')], [null, dm, dt], 'Long Ride wieder offen, Minuten und Belastung bleiben'); a.$('mfUndoGo()'); eq(a.$(S0), v, 'Rückgängig: vorher = nachher'); a.$(`zwfJa('${id}')`); a.$(`zwfNein('${id}')`); eq(JSON.parse(a.$(S0)).slice(0, 2), JSON.parse(v).slice(0, 2), 'Kein Rennen'); zfOk(a);
  a = await zfApp(['ruhe', 'basis', 'ruhe', 'ruhe', 'ruhe', 'ruhe', 'ruhe'], 1); const k = zfImp(a, 1, ZF_RENN(30), RACE); a.setNow(at(2026, 11, 16)); a.page(null); const w = a.$(S0), m = a.$('S.p.wh[1].dm'); a.$(`zwfNein('${k}')`); eq(a.$('S.p.wh[1].dm'), m); a.$('mfUndoGo()'); eq(a.$(S0), w); zfOk(a);
});

test('F95 B3 Katalog der Hinweise für „Frag den Coach“ kennt zwfr in beiden Dateien mit demselben Satz', async () => {
  const q = async f => await (await fetch('../netlify/functions/lib/' + f)).text(), A = await q('coach-funktionen.mjs'), B = await q('coach-wunsch-prompt.mjs'), m = /\{id:'zwfr', z:'([^']+)'\},\s*\{id:'zwr'/.exec(A); ok(m, 'vor zwr'); ok(B.includes('\nzwfr: ' + m[1] + '\nzwr: '), m[1]);
});

test('F95 W1 Antwort gilt für die Einheit: nach „Plan so lassen“ und nach „Zurücknehmen“ kein zweiter Vorschlag über einen anderen Renntag', async () => {
  for (const weg of ['nein', 'zurueck']) { const a = await zfApp(['ruhe', 'basis', 'basis', 'vo2', 'ruhe', 'long', 'ruhe'], 1), P = zfPlan(a); zfImp(a, 1, ZF_RENN(), RACE); eq(zfV(a), ['entl', 'rennen', 3, 'offen']); a.setNow(zfTag(2)); a.page(null); const id = zfImp(a, 2, ZF_RENN(), RACE);
    a.$(weg === 'nein' ? 'ppNein()' : 'ppJa()'); if (weg === 'zurueck') a.$('ppZurueck()'); a.$("ppNach('fahrt'); ppNach('tag')"); eq([zfV(a)[3], a.$('zwfFaellig()'), zfKnoepfe(a)], [weg, null, []], weg); a.setNow(zfTag(3) - 11 * 36e5); a.page(null); a.$("aeAfter(); ppNach('tag')"); eq([a.$('zwfFaellig()'), zfKnoepfe(a), zfPlan(a)], [null, [], P], weg + ', Folgetag'); ok(id); zfOk(a); }
  /* verschoben bleibt es dieselbe Einheit */
  const a = await zfApp(['ruhe', 'basis', 'basis', 'vo2', 'ruhe', 'ruhe', 'ruhe'], 1); zfImp(a, 1, ZF_RENN(), RACE); a.$('ppNein()'); a.$("mvAsk = {i:3, j:5, w:S.wk, mode:'move'}; mvDo(false)"); eq(a.$('S.plan[5].n'), 'VO2max 4×4'); a.setNow(zfTag(2)); a.page(null); zfImp(a, 2, ZF_RENN(), RACE); eq(a.$('zwfFaellig()'), null); zfOk(a);
});

test('F95 W2 Gelöschte Rennfahrt: Vorschlag ist weg, auch ein alter Knopf ändert nichts', async () => {
  const a = await zfApp(ZP_W, 1), P = zfPlan(a), id = zfImp(a, 1, ZF_RENN(), RACE); eq(zfKnoepfe(a), ['ppJa()']); a.$(`delMan('${id}')`); eq(zfKnoepfe(a), []); a.$("ppNach('fahrt')"); ok(!(zfV(a) && zfV(a)[3] === 'offen'), String(zfV(a))); a.$('ppJa()'); eq(zfPlan(a), P); zfOk(a);
});

test('F95 W3 Long Ride und Pendeltag noch offen: Cadens Frage nach dem Befinden nimmt dem Vorschlag den Knopf nicht, Cadens Planvorschlag schon', async () => {
  for (const art of ['long', 'com']) { const a = await zfApp(['ruhe', art, 'ruhe', 'vo2', 'ruhe', 'basis', 'ruhe'], 1); zfImp(a, 1, ZF_RENN(60), RACE); eq(zfKnoepfe(a), ['ppJa()'], art); ok(!/Dazu gibt es heute schon einen anderen Hinweis/.test(a.page(null)));
    a.$("coMemo = {r:{id:'R4b', kn:'easy'}}"); eq(a.$('ppStill()'), 1, 'Planvorschlag: nur Text'); a.$("coMemo = {r:{id:'R5a', kn:'feel'}}"); eq(a.$('ppStill()'), 0, 'Frage: frei'); zfOk(a); }
});

test('F95 W4 Rennen senkt den FTP nie: gefahren und geplant wird ein Test empfohlen, nur mit „Vollgas“ der niedrigere Wert', async () => {
  for (const art of ['gefahren', 'geplant']) { const a = await zfApp(ZP_W, 1, {ftp:200}); if (art === 'geplant') a.$("S.plan[1] = {...zwrSession({min:40}), zw:{min:40, zf:'krit', gf:1}}; save()");
    const id = zfImp(a, 1, [[300, 130, 120], [180, 335, 170], [1260, 214, 172], [900, 193, 168], [300, 120, 130]], art === 'gefahren' ? RACE : 'Zwift - Watopia'); eq(a.$(`zwfFtp('${id}')`), true, art);
    const sug = a.$("(() => { const e = mmFtpEst(); return [e.ev, e.evAb, e.v < 194, mmFtpSug({...e, v:190}, 200).k, mmFtpSug(e, 200).k]; })()"); eq(sug.slice(1, 2).concat(sug.slice(3, 4)), [false, 'test'], art + ': ' + JSON.stringify(sug)); ok(sug[4] !== 'down', String(sug));
    a.$(`S.allOut = {'${id}':1}; save()`); eq(a.$("mmFtpSug({...mmFtpEst(), v:190}, 200).k"), 'down', 'selbst als Vollgas markiert'); zfOk(a); }
});

test('F95 W5 Fitness-Check nach dem Rennen: Satz am Renntag im richtigen Abstand, auch über die Wochengrenze', async () => {
  const satz = async (w, tag, o) => { const a = await zfApp(w, tag, o); zfImp(a, tag, ZF_RENN(), RACE); const t = a.page(null), s = a.$('zwfSatz()'); eq(zkZahl(t, ZK_CHK), s.includes(ZK_CHK) ? 1 : 0, 'einmal'); eq(zfKnoepfe(a).filter(c => /coTake/.test(c)), []); zfOk(a); return s; };
  const M = 'Verschieb den Fitness-Check am ';
  eq(await satz(['ruhe', 'basis', 'test', 'ruhe', 'vo2', 'long', 'ruhe'], 1), M + 'Mittwoch. ' + ZK_CHK); eq(await satz(['ruhe', 'basis', 'ruhe', 'test', 'ruhe', 'long', 'ruhe'], 1), '', 'unter 50 reicht ein Tag');
  eq(await satz(['ruhe', 'basis', 'ruhe', 'test', 'ruhe', 'long', 'ruhe'], 1, {age:56, birthDate:'1970-05-01'}), M + 'Donnerstag. ' + ZK_CHK, 'ab 50 auch übermorgen');
  const a = await zfApp(['ruhe', 'basis', 'ruhe', 'ruhe', 'ruhe', 'long', 'basis'], 6); a.$(`zkG = genWeek; genWeek = (p, w, b) => { const P = zkG(p, w, b); if (w === 2) { P[0] = ${JSON.stringify(ZF_U.test)}; } return P; }`); zfImp(a, 6, ZF_RENN(), RACE); eq(a.$('zwfSatz()'), M + 'Montag. ' + ZK_CHK, 'Wochengrenze'); a.$("setLang('en')"); ok(await a.wenn(() => /Move Monday's fitness check\. This soon after a race, the result will be too low\./.test(a.w.document.body.innerText)), 'Englisch'); zfOk(a);
  const kurz = await zfApp(['ruhe', 'basis', 'test', 'ruhe', 'vo2', 'long', 'ruhe'], 1); zfImp(kurz, 1, ZF_RENN(12), RACE); eq(kurz.$('zwfSatz()'), '', 'unter der Mindestbelastung'); zfOk(kurz);
});

test('F95 W5 Checktag bei Caden: Satz mit „Fitness-Check verschieben“, bei offenem Rennvorschlag nur Text; Tage nur nach zwei lockeren, sonst „Lass ihn aus.“', async () => {
  const tag = async (w, n, o) => { const a = await zfApp(w, 1, o); zfImp(a, 1, ZF_RENN(), RACE); a.setNow(zfTag(1 + n) - 11 * 36e5); a.page(null); a.$("S.hlthOk = iso(0); save(); aeAfter(); ppNach('tag')"); a.page(null); return a; }, regel = a => a.$('(r => [r.id, r.zwf || null, r.kn])(coRule(coPack()))');
  let a = await tag(['ruhe', 'basis', 'test', 'ruhe', 'ruhe', 'ruhe', 'ruhe'], 1); const P = zfPlan(a); eq(regel(a), ['R4c', 'G', 'mvtest']); eq([zkZahl(a.page(null), ZK_G), zfKnoepfe(a)], [1, ["coTake('mvtest')"]]); a.$("coTake('mvtest')");
  const D = () => [...a.w.document.querySelectorAll('button')].map(b => (/mvPickDay\(2,(\d)\)/.exec(b.getAttribute('onclick') || '') || [])[1]).filter(Boolean); eq(D(), ['4', '5', '6'], 'Donnerstag fehlt: nur ein lockerer Tag'); eq(zfPlan(a), P); a.$('mvPickDay(2,4)'); eq([a.$('S.plan[4].t'), a.$('S.plan[2].t')], ['test', 'rest']); zfOk(a);
  a = await tag(['ruhe', 'basis', 'test', 'vo2', 'basis', 'long', 'ruhe'], 1); eq(regel(a), ['R4c', 'G', null], 'Rennvorschlag offen: nur Text'); eq(zfKnoepfe(a), ['ppJa()']); eq(zkZahl(a.page(null), ZK_G), 1); a.$('ppNein()'); eq(regel(a), ['R4c', 'G', 'mvtest'], 'nach der Antwort mit Knopf'); a.page(null); a.$("coTake('mvtest')"); eq(D(), [], 'kein Tag nach zwei lockeren'); ok(/Lass ihn aus\./.test(a.w.document.querySelector('.exov, [role=dialog]').textContent)); zfOk(a);
  a = await tag(['ruhe', 'basis', 'ruhe', 'test', 'ruhe', 'ruhe', 'ruhe'], 2, {age:56, birthDate:'1970-05-01'}); eq(regel(a), ['R4c', 'V', 'mvtest']); ok(/Vorgestern war ein Rennen\. Der Fitness-Check fällt heute zu niedrig aus\./.test(a.page(null))); a.$("setLang('en')"); ok(await a.wenn(() => /You raced two days ago\. Today's fitness check would come out too low\./.test(a.w.document.body.innerText)), 'Englisch'); zfOk(a);
  a = await tag(['ruhe', 'basis', 'ruhe', 'test', 'ruhe', 'ruhe', 'ruhe'], 2); ok(regel(a)[0] !== 'R4c', 'unter 50 nach zwei Tagen nichts'); zfOk(a);
  a = await tag(['ruhe', 'basis', 'test', 'ruhe', 'ruhe', 'ruhe', 'ruhe'], 1); a.$('S.coach.on = false; save()'); eq(zkZahl(a.page(null), ZK_G), 1, 'ohne Caden im Kasten auf Heute'); zfOk(a);
});

test('F95 W5 Check trotzdem gefahren: Ergebnis steht da, aber kein niedrigerer FTP wird angeboten; ohne Rennen wie bisher', async () => {
  for (const rennen of [true, false]) { const a = await zfApp(['ruhe', 'basis', 'test', 'ruhe', 'ruhe', 'ruhe', 'ruhe'], 1), id = zfImp(a, 1, ZF_RENN(), RACE); if (!rennen) a.$(`zwfNein('${id}')`); a.setNow(zfTag(2)); a.page(null);
    const k = zfImp(a, 2, [[900, 140, 120], [300, 300, 172], [300, 130, 130], [1200, 236, 170], [600, 120, 120]], 'Radfahren'); a.$(`(S.p.exe['1-2'] || (S.p.exe['1-2'] = {rid:'${k}', x:{t:'test'}, acts:[], msgs:[]})).rid = '${k}'; S.p.res = {1:{date:iso(0), tag:iso(0), kind:'20', val:236, ftp:224, lo:245, mid:250, hi:255, base:250, st:'behind'}}; cheerShow = null; save()`);
    const h = a.$('testRes(1)'), c = a.$("JSON.stringify(cheerContent({kind:'test', key:'t', w:1}))"); ok(/FTP etwa 224 W/.test(h), 'Ergebnis steht da'); eq(/setFtpNow/.test(h + c), !rennen, rennen ? 'kein Knopf nach unten' : 'ohne Rennen mit Knopf'); a.$("S.p.res[1].st = 'base'"); eq(/setFtpNow/.test(a.$('testRes(1)') + a.$("JSON.stringify(cheerContent({kind:'test', key:'t', w:1}))")), !rennen, 'erster Check');
    eq([a.$(`zwfNurHoch('${k}')`), a.$(`maxEvid(mfRide('${k}'), 'm20')`) === ''], [rennen, rennen], 'kein Beleg nach unten'); a.$("S.p.res[1].ftp = 262; S.p.res[1].st = 'ahead'"); ok(/setFtpNow/.test(a.$('testRes(1)')), 'nach oben immer'); zfOk(a); }
});

test('F95 W6 Ein Rückweg nach der Annahme, keine überholte Leiste nach „Kein Rennen“', async () => {
  const a = await zfApp(ZP_W, 1), P = zfPlan(a), id = zfImp(a, 1, ZF_RENN(), ZK_V), L = () => a.w.document.querySelectorAll('.ubar').length, Z = () => zkZahl(a.w.document.body.innerHTML, 'onclick="ppZurueck()"'); eq(a.$(`zwfSt('${id}')`), 'frage'); a.$(`zwfJa('${id}')`); eq(L(), 1, 'Leiste der Markierung'); a.$('ppJa()'); a.page(null); eq([L(), Z(), a.$('mfUndo'), a.$('bkUndo')], [0, 1, null, null], 'nur „Zurücknehmen“ in der Karte');
  a.$(`zwfNein('${id}')`); a.page(null); eq([L(), a.$('bkUndo'), zfPlan(a) === P], [1, null, true], 'nur die Leiste von „Kein Rennen“'); a.$('mfUndoGo()'); eq([a.$('S.plan[3].t'), a.$(`zwfSt('${id}')`), L()], ['base', 'ja', 0]); a.$('ppZurueck()'); eq(zfPlan(a), P); a.$(`zwfNein('${id}')`); a.page(null); eq(L(), 1); zfOk(a);
});

test('F95 W7 Kein Satz doppelt: Checktag, Long-Ride-Tag und Ruhetag je genau einmal', async () => {
  let a = await zfApp(['ruhe', 'test', 'ruhe', 'basis', 'ruhe', 'basis', 'ruhe'], 1); zfImp(a, 1, ZF_RENN(), RACE); let t = a.page(null); eq([zkZahl(t, 'Der Fitness-Check steht noch aus.'), zkZahl(t, 'Gönn dir jetzt Erholung.')], [1, 1], 'Check'); zfOk(a);
  a = await zfApp(['ruhe', 'long', 'ruhe', 'vo2', 'ruhe', 'basis', 'ruhe'], 1); zfImp(a, 1, ZF_RENN(), RACE); t = a.page(null); eq([zkZahl(t, 'Rennen gewertet.'), /Gönn dir/.test(t)], [1, false], 'Long Ride offen: ' + t.slice(0, 900)); zfOk(a);
  a = await zfApp(ZP_W, 0); zfImp(a, 0, ZF_RENN(), RACE); t = a.page(null); eq(zkZahl(t, 'Rennen gewertet. Gönn dir jetzt Erholung.'), 1, 'Ruhetag'); a.$('S.coach.on = false; save()'); eq(zkZahl(a.page(null), 'Rennen gewertet. Gönn dir jetzt Erholung.'), 1, 'ohne Caden'); zfOk(a);
});

test('F95 W8 Offene Frage: Punktzahl und Urteil warten auf Heute, bei Caden und im Bewertungsfenster; nach Antwort oder Verfall wieder da', async () => {
  const U = /\d+\/100|Anderes Training als geplant|umgesetzt|hart \(Schwelle/;
  for (const art of ['basis', 'ruhe']) for (const weg of ['ja', 'nein', 'alt']) { const a = await zfApp(['ruhe', art, 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1), id = zfImp(a, 1, ZF_RENN(), ZK_V), m = art + ' ' + weg; eq(a.$(`zwfSt('${id}')`), 'frage', m);
    a.$('exeShow = null'); let t = a.page(null); ok(!U.test(t), m + ' Heute: ' + (U.exec(t) || [])[0]); eq(zkZahl(t, 'War das ein Rennen?'), 1, m); const H = a.w.document.querySelector('#fx-zwf'); ok(/Hammie Hammer/.test(H.textContent) && !H.querySelector('[style*="border-left"]'), 'Name auf Heute, kein Kasten im Kasten');
    if (art === 'basis') { a.$("exeShow = '1-1'; render()"); const b = a.w.document.querySelector('.exbox').innerText; ok(/War das ein Rennen/.test(b) && !U.test(b), 'Fenster: ' + b.slice(0, 300)); eq(zkZahl(b, 'Hammie Hammer'), 1, 'Name im Fenster nicht doppelt'); a.$('exeClose()'); }
    a.$(`lbOpenRide('${id}')`); t = a.w.document.querySelector('#fx-zwfr').closest('section').innerText; ok(!/\d+\/100|Anderes Training/.test(t), 'Fahrtansicht'); eq(a.$(`coFahrtLb('${id}', S.lb['${id}'], null)`), '');
    if (weg === 'alt') { a.setNow(zfTag(3)); } else a.$(`${weg === 'ja' ? 'zwfJa' : 'zwfNein'}('${id}')`); a.page(null); a.$(`lbOpenRide('${id}')`); t = a.w.document.body.innerText; ok(!/War das ein Rennen/.test(t) && (art === 'ruhe' ? /hart \(Schwelle|Zwift-Rennen/.test(t) : /\d+\/100/.test(t)), m + ': Urteil wieder da'); zfOk(a); }
});

test('F95 Texte: Vorschlag ohne Nachsätze, Wochenansicht ohne Tipp, Entlastungswoche, Samstag, Eventtag, Tapering, Englisch', async () => {
  let a = await zfApp(ZP_W, 1); zfImp(a, 1, ZF_RENN(), RACE); let t = a.page(null); ok(!/Danach läuft der Plan normal weiter|Du entscheidest\. Ohne/.test(t), 'Rennvorschlag'); ok(/Danach läuft der Plan normal weiter/.test(a.$("ppVorTxt({art:'entl', lk:1, typ:'vo2', j:3, st:'offen'})")), 'F90 unverändert'); a.$('ppJa()'); eq(a.$('S.plan[3].tip'), ''); a.page('week'); ok(!/Danach läuft der Plan/.test(a.tag(3)));
  a.$("setLang('en')"); ok(await a.wenn(() => !/Locker/.test(a.$('trText(S.plan[3].st)')))); eq(a.$('trText(S.plan[3].st)'), 'Easy in zone 2 instead of “VO2max 4×4”, because you raced.'); a.page(null); ok(!/Zwift-Rennen/.test(a.w.document.body.innerText), 'kein deutscher Rest: ' + a.w.document.body.innerText.slice(0, 600)); a.$("setLang('de')"); zfOk(a);
  a = await zfApp(['ruhe', 'basis', 'ruhe', 'ruhe', 'ruhe', 'long', 'ruhe'], 1); a.$('S.p.recW = [1]'); zfImp(a, 1, ZF_RENN(), RACE); eq(a.$('zwfSatz()'), 'Fahr den Rest der Woche locker.', 'Long Ride zählt nicht als hart'); a.$(`S.plan[4] = ${JSON.stringify(ZF_U.test)}`); eq(a.$('zwfSatz()'), '', 'Check zählt'); zfOk(a);
  a = await zfApp(['ruhe', 'basis', 'ruhe', 'ruhe', 'ruhe', 'basis', 'ruhe'], 5); zfImp(a, 5, ZF_RENN(), RACE); a.$("ppAusnJetzt = () => 'regen'"); eq(a.$('zwfSatz()'), 'Fahr den Rest der Woche locker.', 'Samstag'); a.$("ppAusnJetzt = () => 'taper'"); eq(a.$('zwfSatz()'), 'Das Rennen zählt als Auffrischung.', 'keine harte Einheit, kein zweiter Satz'); a.$('S.p.eventDate = iso(0)'); eq(a.$('zwfSatz()'), '', 'Eventtag'); zfOk(a);
});

test('F95 Kleines: Ausschlussliste, harte Einheit im Pendelweg, Tag nachziehen, fremde Vorwoche', async () => {
  let a = await zfApp(['ruhe', 'vo2', 'ruhe', 'basis', 'ruhe', 'long', 'ruhe'], 1); ['Zwift - Einfahren Rennen', 'Zwift - Ausfahren nach Rennen', 'Zwift - Locker nach Rennen', 'Zwift - Rennen Vorbereitung', 'Zwift - Rennvorbereitung', 'Zwift - Recovery after ZRL'].forEach(n => eq(a.$(`zwfName(${JSON.stringify(n)})`), 'aus', n)); eq(a.$("zwfName('Zwift - Race: Recovery Cup')"), 'ja', '„Race:“ hat Vorrang');
  for (const t of ['vo2', 'com']) { a = await zfApp(['ruhe', 'vo2', 'ruhe', 'basis', 'ruhe', 'long', 'ruhe'], 1); a.$("S.plan[1] = {...S.plan[1], t:'" + t + "', parts:[{lbl:'Hinweg', m:30, lo:50, hi:65}, {lbl:'Rückweg', m:60, iv:S.plan[1].iv, lo:110, hi:118}]}; save(); render()"); const id = zfImp(a, 1, ZF_RENN(), RACE); eq(a.$('zwfErsetzt(1, S.plan, S.done)'), {1:1}); eq(a.$('zwfFaellig()'), null, 'kein harter Tag mehr als geplant'); a.setNow(zfTag(2) - 11 * 36e5); a.page(null); eq([a.$('coYesterday().miss'), a.$('ppTage(S.plan, S.done, 1, ppCtx())[1].erl')], [false, true], t); a.$(`zwfNein('${id}')`); eq(a.$('Object.keys(zwfErsetzt(1, S.plan, S.done)).length'), 0); zfOk(a); }
  a = await zfApp(ZP_W, 2); const k = zfImp(a, 1, ZF_RENN(), RACE); a.$(`(() => { const r = {...mfRide('${k}'), day:dstr(2)}; zwfErkenne(r, null, null); })()`); eq(a.$(`S.p.zwf['${k}'].d`), '2026-11-11', 'Tag zieht mit'); zfOk(a);
  a = await zfApp(['ruhe', 'ruhe', 'ruhe', 'ruhe', 'vo2', 'ruhe', 'basis'], 6); zfImp(a, 6, ZF_RENN(), RACE); const Z = a.$('JSON.stringify(S.p.zwf)'); zpMo(a); ok(a.$('zwfFaellig()'), 'eigene Vorwoche'); a.$("S.prevPlan.pid = 'fremd'"); eq([a.$('zwfFaellig()'), a.$("zwfErsatzTag('2026-11-13')"), a.$('JSON.stringify(S.p.zwf)') === Z], [null, false, true], 'Vorwoche eines anderen Plans zählt nicht'); zfOk(a);
});
