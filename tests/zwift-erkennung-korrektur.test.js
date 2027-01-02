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

/* ----- Korrekturrunde 2 ----- */
const ZK_TUN = /^(ppJa|paAccept|mfSoften|dfxTake|coTake|addRecW|easyDay|hgTake|zwfCheckGo|mvAskGo|reentGo)/;
const zkTun = a => { a.page(null); return [...a.w.document.querySelectorAll('button')].map(b => (b.getAttribute('onclick') || '').replace(/^.*?exeShow=null;/, '')).filter(c => ZK_TUN.test(c) && !/'keep'|dfxTake\('(undo|sundo|xundo)/.test(c)); };
const zkTage = a => [...a.w.document.querySelectorAll('button')].map(b => (/mvPickDay\(\d,(\d)\)/.exec(b.getAttribute('onclick') || '') || [])[1]).filter(Boolean).join('');
const zkProp = a => a.$("Object.values(S.p.extra || {}).filter(e => e.prop && paLive(e.prop)).length");

test('F95 K1 Rennvorschlag offen: Vorschlag einer Zusatzfahrt von einem anderen Tag ruht, auch bei Annahme; danach gilt er wieder, aber nie zweimal für dieselbe Einheit', async () => {
  for (const weg of ['nein', 'ja']) { const a = await zfApp(['ruhe', 'basis', 'ruhe', 'ruhe', 'vo2', 'ruhe', 'ruhe'], 1), P = zfPlan(a); zfImp(a, 1, ZF_RENN(), RACE); eq(zfV(a), ['entl', 'rennen', 4, 'offen']); a.setNow(zfTag(3)); a.page(null); a.$('S.hlthOk = iso(0)'); const k = zfImp(a, 3, ZK_HART, 'Draussen');
    eq([zkTun(a), zkProp(a)], [['ppJa()'], 0], weg); a.$(`paAccept('${k}')`); eq([zfPlan(a), a.$(`S.p.extra['${k}'].prop.st`)], [P, 'open'], 'ruht nur'); a.$(`dfxTake('prop|||${k}|')`); eq(zfPlan(a), P, 'auch nicht über Caden');
    a.$(weg === 'nein' ? 'ppNein()' : 'ppJa()'); if (weg === 'nein') { const T = zkTun(a); eq([zkProp(a), T.length, /paAccept|dfxTake/.test(T[0])], [1, 1, true], String(T)); } else eq([zkProp(a), zkTun(a)], [0, []], 'Freitag ist schon entlastet'); zfOk(a); }
  const a = await zfApp(['ruhe', 'ruhe', 'ruhe', 'vo2', 'ruhe', 'basis', 'ruhe'], 0); zfImp(a, 0, [[12000, 180, 135]], 'Draussen lang'); eq([zkProp(a), zkTun(a).length], [1, 1]); a.setNow(zfTag(1)); a.page(null); a.$('S.hlthOk = iso(0)'); zfImp(a, 1, ZF_RENN(), RACE); eq([zkProp(a), zkTun(a)], [0, ['ppJa()']], 'Umfang vom Montag'); a.$('ppNein()'); eq([zkProp(a), zkTun(a).length], [1, 1], 'gilt wieder'); zfOk(a);
});

test('F95 K1 Ohne Rennen: lebt ein Vorschlag nach einer Zusatzfahrt, zeigt der Plan-Abgleich nur Text; Kürzen in „Deine Fahrt“ ruht bei offenem Rennvorschlag', async () => {
  let a = await zfApp(['ruhe', 'ruhe', 'basis', 'vo2', 'ruhe', 'basis', 'ruhe'], 0); a.$("ppNach('tag')"); zfImp(a, 0, [[15600, 190, 138]], 'Draussen lang'); a.setNow(zfTag(2) - 11 * 36e5); a.page(null); a.$("S.hlthOk = iso(0); S.pending = false; ppSt(true); S.p.pp.v = {art:'entl', j:3, typ:'vo2', lk:1, d:iso(0), st:'offen', bis:dstr(3), pw:1, sb:aeSig(S.plan[3])}; save()");
  const T = zkTun(a); eq([zkProp(a), T.length, /paAccept|dfxTake/.test(T[0]), a.$('ppStill()')], [1, 1, true, 1], String(T)); ok(/Dazu gibt es heute schon einen anderen Hinweis/.test(a.page(null))); a.$("paDecline(Object.values(S.p.extra).find(e => e.prop).id)"); eq(zkTun(a), ['ppJa()'], 'danach der Plan-Abgleich'); zfOk(a);
  a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'ruhe', 'ruhe'], 1); zfImp(a, 1, ZF_RENN(), RACE); const f = "dfxVor({d:dstr(0), vt:1, k:'1-0', e:{verdict:'over', dr:2, x:{t:'base'}, acts:[['x', 'mfSoften(3)', 1]]}}, null)"; eq([a.$(f), a.$("zwfActs({acts:[['x', 'mfSoften(3)', 1], ['y', 'retest(1)']]}).length")], [null, 1]); a.$('ppNein()'); eq([a.$(f).t, a.$("zwfActs({acts:[['x', 'mfSoften(3)', 1]]}).length")], ['soft', 1]); zfOk(a);
});

test('F95 K2 „Rückgängig“ gilt nicht über den Wochenwechsel: keine Leiste, neue Woche bleibt', async () => {
  const a = await zfApp(['ruhe', 'basis', 'ruhe', 'ruhe', 'ruhe', 'vo2', 'ruhe'], 6), id = zfImp(a, 5, ZF_RENN(), ZK_V), mn = new Date(2026, 10, 16).getTime(); a.setNow(mn - 5 * 6e4); a.$(`zwfJa('${id}')`); eq([a.$('S.wk'), a.$('mfUndoBar()') !== ''], [1, true], 'vor Mitternacht'); const A = a.$('JSON.stringify(mfUndo)');
  a.setNow(mn + 3 * 6e4); a.page(null); eq([a.$('S.wk'), a.w.document.querySelectorAll('[onclick="mfUndoGo()"]').length], [2, 0], 'keine Leiste'); const P = zfPlan(a), V = a.$('JSON.stringify(S.prevPlan)'); a.$(`mfUndo = ${A}; mfUndoGo()`); eq([a.$('S.wk'), zfPlan(a), a.$('JSON.stringify(S.prevPlan)') === V, a.$('mfUndo'), a.$(`zwfSt('${id}')`)], [2, P, true, null, 'ja'], 'verworfen'); zfOk(a);
});

test('F95 K3 Tage für den Fitness-Check nach einem Rennen: frei oder locker, zwei lockere davor, danach nichts Hartes; auch beim eigenen Verschieben und Ziehen', async () => {
  const F = async (w, weg, d = [], ans = '') => { const a = await zfApp(w, 1); zfImp(a, 1, ZF_RENN(), RACE); if (ans) a.$(ans); d.forEach(([j, x]) => a.$(`S.plan[${j}] = {...S.plan[${j}], ${x}}`)); a.$(weg ? "mvAsk = {i:2, step:'day', w:1, co:'mvtest'}; render()" : 'mvAskGo(2)'); const T = zkTage(a), n = /Lass ihn aus\./.test(a.w.document.querySelector('[role=dialog]').textContent); eq(n, !T, 'Lass ihn aus nur ohne Tag'); zfOk(a); return T; };
  for (const weg of [0, 1]) {
    eq(await F(['ruhe', 'basis', 'test', 'ruhe', 'ruhe', 'vo2', 'ruhe'], weg, [], 'ppNein()'), '', 'harte Einheit Samstag, abgelehnt'); eq(await F(['ruhe', 'basis', 'test', 'ruhe', 'ruhe', 'vo2', 'ruhe'], weg, [], 'ppJa()'), '456', 'angenommen');
    eq(await F(['ruhe', 'basis', 'test', 'ruhe', 'basis', 'ruhe', 'long'], weg), '45', 'Long Ride Sonntag'); eq(await F(['ruhe', 'basis', 'test', 'ruhe', 'ruhe', 'long', 'basis'], weg, [[5, "n:'Wochenend-Block: langer Tag'"], [6, "n:'Wochenend-Block: zweiter Tag'"]]), '4', 'Wochenend-Block');
    eq(await F(['ruhe', 'basis', 'test', 'ruhe', 'ruhe', 'long', 'ruhe'], weg), '4', 'kein Tausch mit dem Long Ride'); }
  /* Folgetag über die Wochengrenze */
  const a = await zfApp(['ruhe', 'basis', 'test', 'ruhe', 'ruhe', 'ruhe', 'ruhe'], 1); a.$(`zkG = genWeek; genWeek = (p, w, b) => { const P = zkG(p, w, b); if (w === 2) P[0] = ${JSON.stringify(ZF_U.vo2)}; return P; }`); zfImp(a, 1, ZF_RENN(), RACE); a.$('mvAskGo(2)'); eq(zkTage(a), '45', 'Montag hart'); zfOk(a);
});

test('F95 K4 Offene Frage: nirgends eine Punktzahl, kein Urteil zu den Zonen; nach der Antwort wieder da', async () => {
  const Z = /\d+\s?\/\s?100/; for (const art of ['basis', 'vo2', 'com']) { const a = await zfApp(['ruhe', art, 'ruhe', 'ruhe', 'vo2', 'long', 'ruhe'], 1); if (art === 'com') a.$("S.plan[1] = {...S.plan[1], parts:[{lbl:'Hinweg', m:30, lo:50, hi:65}, {lbl:'Rückweg', m:30, lo:50, hi:65}]}; save()"); const id = zfImp(a, 1, ZF_RENN(40, 250), ZK_V, 18); eq(a.$(`zwfSt('${id}')`), 'frage', art);
    const S = [null, 'week', 'logbuch', 'form', 'rides', 'stat']; S.forEach(p => { const t = a.page(p); ok(!Z.test(t), `${art} ${p}: ` + (Z.exec(t) || [])[0]); }); const e = a.$("(e => ({zp:[0, 600, 0, 1800, 0, 0], x:{t:'base', lo:56, hi:75}, rid:e}))('" + id + "')"), zo = () => a.$(`vzZones(${JSON.stringify(e)})`); ok(!/% der Fahrzeit dort|vz-zr on/.test(zo()), 'Zonen');
    if (art !== 'com') eq([a.$("rcEvGefahren({...S.p.exe['1-1'], k:'1-1'})"), a.$(`lbfBw(mfRide('${id}'))`)], [false, null], 'Rückblick und Filter'); a.$(`zwfNein('${id}')`); a.$('exeShow = null'); ok(S.some(p => Z.test(a.page(p))), art + ': nach „Nein“ wieder da'); ok(/% der Fahrzeit dort/.test(zo())); zfOk(a); }
});

test('F95 K5, K6 Bewertungsfenster mit offener Frage schließt mit „Später“ als Nebenknopf; kein leeres „Tipp:“ in der Woche', async () => {
  const a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1), id = zfImp(a, 1, ZF_RENN(), ZK_V), B = () => { a.$("exeShow = '1-1'; render()"); const b = [...a.w.document.querySelectorAll('.exbox button')].filter(q => q.getAttribute('onclick') === 'exeClose()').pop(); return [b.textContent.trim(), b.classList.contains('btn')]; }; eq(B(), ['Später', false]); a.$(`zwfNein('${id}')`); eq(B(), ['Alles klar', true]); a.$('exeClose()');
  a.$(`zwfJa('${id}')`); a.$('ppJa()'); eq(a.$('S.plan[3].tip'), ''); const T = () => { a.page('week'); a.tag(3); const d = a.w.document.querySelector('#fx-wkt .wt-det'); if (d.getAttribute('aria-expanded') !== 'true') d.click(); return [...a.w.document.querySelectorAll('p')].map(p => p.textContent).filter(s => /^Tipp:/.test(s)); }; eq(T(), [], 'kein leerer Tipp'); a.$("S.plan[3].tip = 'Trinken.'"); eq(T(), ['Tipp: Trinken.']); zfOk(a);
});

test('F95 K7, K8, K9 Checktag ohne „Bin bereit“, Renntag mit „Fitness-Check verschieben“, Frage auf Englisch', async () => {
  let a = await zfApp(['ruhe', 'basis', 'test', 'vo2', 'basis', 'long', 'ruhe'], 1); zfImp(a, 1, ZF_RENN(), RACE); eq(zkTun(a), ['ppJa()'], 'Rennvorschlag offen: kein zweiter Knopf'); a.setNow(zfTag(2) - 11 * 36e5); a.page(null); a.$("S.hlthOk = iso(0); save(); aeAfter(); ppNach('tag')"); let t = a.page(null); eq(a.$('(r => [r.id, r.kn])(coRule(coPack()))'), ['R4c', null]); ok(!/Passt das heute für dich|Bin bereit/.test(t)); eq(zkTun(a), ['ppJa()']); zfOk(a);
  a = await zfApp(['ruhe', 'basis', 'test', 'ruhe', 'ruhe', 'ruhe', 'long'], 1); const P = zfPlan(a); zfImp(a, 1, ZF_RENN(), RACE); eq(zkTun(a), ['zwfCheckGo(1,2)']); const b = a.w.document.querySelector('#fx-zwf button'); eq(b.textContent, 'Fitness-Check verschieben'); ok(b.getBoundingClientRect().height >= 44); b.click(); eq([zkTage(a), zfPlan(a)], ['45', P]);
  ok(/Auf welchen Tag soll „/.test(a.w.document.querySelector('[role=dialog]').textContent)); a.$("setLang('en')"); ok(await a.wenn(() => /Move fitness check to which day\?/.test((a.w.document.querySelector('[role=dialog]') || {}).textContent || '')), 'Englisch'); a.$('mvPickDay(2,4)'); eq([a.$('S.plan[4].t'), a.$('S.plan[2].t')], ['test', 'rest']); eq(zkTun(a), []); zfOk(a);
  /* Karte zur Hitze oder zu den Werten der Nacht mit Knopf: Der Rennvorschlag steht als Text, danach wieder mit Knopf */
  a = await zfApp(ZP_W, 1); zfImp(a, 1, ZF_RENN(), RACE); for (const k of ["heatCard = () => '<section><button onclick=\"mvAskGo(1)\">Verschieben</button></section>'", "hgVorschlag = () => ({kn:'light', txt:''}); hgKnopfFrei = () => true"]) { a.$('zkH = heatCard; zkV = hgVorschlag; zkF = hgKnopfFrei'); a.$(k); ok(!zkTun(a).includes('ppJa()'), k); a.$('heatCard = zkH; hgVorschlag = zkV; hgKnopfFrei = zkF'); eq(zkTun(a), ['ppJa()']); } zfOk(a);
  /* Check am Montag der nächsten Woche */
  a = await zfApp(['ruhe', 'basis', 'ruhe', 'ruhe', 'ruhe', 'long', 'basis'], 6); a.$(`zkG = genWeek; genWeek = (p, w, b) => { const P = zkG(p, w, b); if (w === 2) P[0] = ${JSON.stringify(ZF_U.test)}; return P; }`); zfImp(a, 6, ZF_RENN(), RACE); const T = zkTun(a); ok(T.length <= 1 && (T[0] || 'zwfCheckGo(2,0)') === 'zwfCheckGo(2,0)', String(T)); a.$('zwfCheckGo(2,0)'); ok(/Auf welchen Tag soll|Lass ihn aus/.test(a.w.document.querySelector('[role=dialog]').textContent)); zfOk(a);
});

/* ----- Korrekturrunde 3: keine automatische Entlastung, solange zum Rennen eine Antwort aussteht oder nachdem sie gefallen ist ----- */
const zkTick = a => a.$("S.hlthOk = iso(0); save(); aeAfter(); ppNach('tag')");
const zkMorgen = (a, i) => { a.setNow(zfTag(i) - 12 * 36e5); a.page(null); zkTick(a); };
/* höchstens ein Änderungsknopf, Plan gleich, nichts automatisch angepasst; liefert den Knopf */
const zkRuhig = (a, P, m) => { const T = zkTun(a); ok(T.length <= 1, m + ': ' + T); eq([zfPlan(a) === P, a.$('S.ae ? S.ae.L.length : 0')], [true, 0], m); return T[0] || ''; };
const zkDo = async (art, tag = 1) => { const a = await zfApp(['ruhe', 'basis', 'ruhe', art, 'vo2', 'ruhe', 'ruhe'], tag), P = zfPlan(a); zfImp(a, 1, ZF_RENN(), RACE); return [a, P]; };
const ZK_REGEL = '(r => [r.id, r.kn || null])(coRule(coPack()))';

test('F95 N3 Rennvorschlag offen und hart am Ruhetag davor: nichts automatisch, nur der Rennvorschlag; nach „Nein“ der Vorschlag der Zusatzfahrt', async () => {
  const [a, P] = await zkDo('ruhe'); eq(zkRuhig(a, P, 'Di'), 'ppJa()'); a.setNow(zfTag(3)); a.page(null); zfImp(a, 3, ZK_HART, 'Draussen'); zkTick(a); eq(zkRuhig(a, P, 'Do'), 'ppJa()'); zkMorgen(a, 4); eq(zkRuhig(a, P, 'Fr'), 'ppJa()');
  a.$('ppNein()'); zkTick(a); ok(/^(paAccept|dfxTake\('prop)/.test(zkRuhig(a, P, 'nach Nein')), 'Vorschlag der Zusatzfahrt'); zfOk(a);
});

test('F95 N3 Dasselbe nach hart gefahrener Grundlage: nach „Nein“ schlägt Caden vor, entlastet aber nicht selbst', async () => {
  for (const wann of ['Fr', 'Di']) { const [a, P] = await zkDo('basis'); if (wann === 'Di') a.$('ppNein()'); a.setNow(zfTag(3)); a.page(null); zfImp(a, 3, ZK_HART, 'Draussen'); zkTick(a); eq(zkRuhig(a, P, wann + ' Do'), wann === 'Di' ? '' : 'ppJa()'); zkMorgen(a, 4);
    if (wann === 'Fr') { eq(zkRuhig(a, P, 'Fr'), 'ppJa()'); a.$('ppNein()'); zkTick(a); } eq([zkRuhig(a, P, wann + ' nach Nein'), a.$(ZK_REGEL)], ["coTake('easy')", ['R7', 'easy']]); zfOk(a); }
});

test('F95 N3 Beide Fahrten erst am Freitag importiert: gleich in welcher Reihenfolge nur der Rennvorschlag', async () => {
  for (const art of ['ruhe', 'basis']) for (const o of [0, 1]) { const a = await zfApp(['ruhe', 'basis', 'ruhe', art, 'vo2', 'ruhe', 'ruhe'], 4), P = zfPlan(a); if (o) { a.$("S.coach.auto = false"); zfImp(a, 3, ZK_HART, 'Draussen'); a.$("S.coach.auto = true"); } zfImp(a, 1, ZF_RENN(), RACE); if (!o) zfImp(a, 3, ZK_HART, 'Draussen'); zkTick(a); eq(zkRuhig(a, P, art + o), 'ppJa()'); zfOk(a); }
});

test('F95 N3 Verfall: Freitag unbeantwortet oder gefahren, am Samstag ruht nichts mehr', async () => {
  for (const m of ['offen', 'gefahren']) { const [a, P] = await zkDo('basis'); a.setNow(zfTag(3)); a.page(null); zfImp(a, 3, ZK_HART, 'Draussen'); zkMorgen(a, 4); eq(zkRuhig(a, P, m + ' Fr'), 'ppJa()'); if (m === 'gefahren') { a.setNow(zfTag(4)); zfImp(a, 4, [[900, 140, 120], ...[0, 1, 2, 3].flatMap(() => [[240, 300, 165], [240, 130, 135]]), [500, 130, 125]], 'Draussen'); zkRuhig(a, P, 'gefahren'); }
    a.setNow(zfTag(5)); a.page(null); zkTick(a); zkRuhig(a, P, m + ' Sa'); eq([zfV(a)[3], a.$('zwfFaellig()'), a.$('zwfVOffen()'), a.$('zwfRuhe(6)')], ['alt', null, false, false], m); zfOk(a); }
});

test('F95 N3 Offener Vorschlag oder offene Frage, dazu schlechte Morgenwerte oder „darunter“ aus einer anderen Fahrt: Vorschlag ja, automatisch nein; die Prüfung ändert nichts', async () => {
  for (const lage of ['offen', 'frage']) { const a = await zfApp(['ruhe', 'basis', 'vo2', 'vo2', 'ruhe', 'ruhe', 'ruhe'], 1), P = zfPlan(a); zfImp(a, 1, ZF_RENN(), lage === 'offen' ? RACE : ZK_V); zkMorgen(a, 2);
    a.$("coDataDays = () => 160; S.mo = {}; for (let k = 8; k <= 20; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58, sleep:'bad'}; save()"); zkTick(a); eq(a.$(ZK_REGEL), ['R4b', 'easy'], lage); eq(zkRuhig(a, P, lage + ' Morgenwerte'), "coTake('easy')");
    const V = a.$('JSON.stringify([S.p, S.ae])'); eq([a.$('zwfRuhe(2)'), a.$('aeUnitOk(2)')], [true, false]); eq(a.$('JSON.stringify([S.p, S.ae])') === V, true, 'nur gelesen');
    eq(a.$("(() => { const e = {rid:'andere', day:iso(0), verdict:'under', acts:[], adj:''}; const j = aeSoft(e, 2, 'exe'); return [j, e.acts.map(z => z[1])]; })()"), [-1, ['mfSoften(3)']], 'nur Vorschlag'); zkRuhig(a, P, lage + ' darunter'); a.$('S.p.zwf = {}; S.p.pp.v = null'); eq(a.$('aeUnitOk(2)'), true, 'nur die Antwort fehlt'); zfOk(a); }
});

test('F95 N3 Gegenprobe ohne Rennen: nach hart gefahrener Grundlage entlastet die Automatik weiter, mit „Rückgängig“', async () => {
  const a = await zfApp(['ruhe', 'basis', 'ruhe', 'basis', 'vo2', 'ruhe', 'ruhe'], 1), P = zfPlan(a); zfImp(a, 1, [[3600, 165, 128]], 'Draussen'); a.setNow(zfTag(3)); a.page(null); zfImp(a, 3, ZK_HART, 'Draussen'); zkMorgen(a, 4); eq([a.$('S.ae.L.length'), a.$('S.ae.L[0].r'), zfPlan(a) === P], [1, 'R7', false]); const b = a.w.document.querySelector('[onclick^="aeUndo("]'); ok(b); b.click(); eq(zfPlan(a), P); zfOk(a);
});
