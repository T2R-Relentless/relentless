/* F95, zweiter Teil: Der Plan ändert sich nach einem gefahrenen Zwift-Rennen nie ohne Zustimmung (Folgetage, Wochenwechsel, Neustart,
   Sicherung, Einstellungen), nie zwei Knöpfe und nie gar kein Hinweis, und nichts aus der Fahrt geht an die KI.
   Soll: claude/fachvorgaben-f95-zwift-erkennung.md. Helfer (zfApp, zfImp, ZF_RENN …) aus zwift-erkennung.test.js. Alle Werte sind erfunden. */
R.file = 'zwift-erkennung-plan';
const zpVoll = a => a.$('JSON.stringify(S.plan)');
const DAYS_DE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const ZP_W = ['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'];
/* App an einem Tag öffnen: zeichnen und dieselben Schritte wie beim Öffnen (Automatik, Plan-Abgleich) */
const zpTag = (a, t) => { a.setNow(t); a.page(null); a.$("S.hlthOk = iso(0); save(); aeAfter(); ppNach('tag')"); return a.page(null); };
/* Montag der zweiten Woche: dort steht eine feste Woche statt der erzeugten */
const zpMo = (a, woche) => { a.setNow(at(2026, 11, 16, 7)); a.page(null); eq(a.$('S.wk'), 2); a.$(`S.plan = ${JSON.stringify((woche || ['thr', 'ruhe', 'basis', 'ruhe', 'vo2', 'long', 'ruhe']).map(k => ZF_U[k]))}; S.hlthOk = iso(0); save(); render()`); const P = zpVoll(a); a.$("aeAfter(); ppNach('start')"); return P; };
const zpNeu = (a, now) => boot({now, store:a.store()});
/* Sicherungsdatei erzeugen und (geändert mit f) auf einem neuen Gerät vollständig wiederherstellen */
async function zpDatei(a, f){ await a.w.exportPlans(); ok(await a.wenn(() => a.w.__downloads.some(x => /\.json$/.test(x.name))), 'Sicherungsdatei'); const o = JSON.parse(await a.w.__downloads.find(x => /\.json$/.test(x.name)).blob.text()); if (f) f(o); return JSON.stringify(o); }
async function zpLaden(txt, now){
  const b = await boot({now}); b.w.importPlans({files:[new b.w.File([txt], 'relentless-sicherung.json', {type:'application/json'})], value:''}); ok(await b.wenn(() => !!b.$('bkImp')), 'Datei gelesen'); eq(b.$('bkImp.full'), true, 'vollständige Sicherung');
  b.$('(() => { const o = bkImp.o; bkWriteRaw({state:JSON.stringify(o.state), lib:JSON.stringify(o.lib), side:o.side || {}}); })()'); return boot({now, store:b.store()}); /* wie bkReplaceAll, der Neustart ist ein neuer Rahmen */
}
/* Die erzeugte Woche 1 ist dieselbe wie die feste Testwoche, damit „Woche neu erzeugt“ nur zeigt, was der Vorschlag ändert */
const zpGen = async () => { const a = await zfApp(ZP_W, 1); a.$("window.__w1 = JSON.stringify(S.plan); window.__gw = genWeek; genWeek = (p, w, ...r) => w === 1 ? JSON.parse(__w1) : __gw(p, w, ...r)"); return a; };

test('F95 Plan ohne Zustimmung bytegleich: Renntag, jeder Folgetag und Neustart, ohne Antwort, nach „Nein“, bei offener Frage und nach „Kein Rennen“', async () => {
  for (const lage of ['offen', 'nein', 'frage', 'kein']) {
    const a = await zfApp(ZP_W, 1), P = zpVoll(a), id = zfImp(a, 1, ZF_RENN(), lage === 'frage' ? 'Zwift - Watopia' : RACE); eq(a.$(`zwfSt('${id}')`), lage === 'frage' ? 'frage' : 'ja', lage); eq(zpVoll(a), P, lage + ': nach dem Einlesen');
    if (lage === 'nein') a.$('ppNein()'); if (lage === 'kein') a.$(`zwfNein('${id}')`); eq(zpVoll(a), P, lage + ': nach der Antwort');
    for (let i = 2; i <= 4; i++) { zpTag(a, at(2026, 11, 9 + i, 7)); eq(zpVoll(a), P, `${lage}: ${DAYS_DE[i]} früh`); eq(a.$('S.ae.L.length'), 0, `${lage}: ${DAYS_DE[i]} keine Automatik`); ok(zfKnoepfe(a).length <= 1, `${lage}: ${DAYS_DE[i]} ${zfKnoepfe(a)}`); if (lage !== 'offen' && i === 2) ok(!zfKnoepfe(a).some(k => /^ppJa/.test(k)), lage + ': kein Rennvorschlag'); }
    eq(!!(zfV(a) && zfV(a)[3] === 'offen' && a.$('!!ppKarte()') && /ppJa\(/.test(a.$('ppKarte()'))), false, lage + ': am Tag nach der Einheit kein Knopf mehr'); const b = await zpNeu(a, at(2026, 11, 13, 20)); eq(zpVoll(b), P, lage + ': nach dem Neustart'); zfOk(a); zfOk(b);
  }
});
test('F95 Rennen am Sonntag, Montag hart: Plan unverändert, höchstens ein Knopf und immer ein Hinweis (auch ohne Caden, spät eingelesen, auf Englisch)', async () => {
  const H = /Du bist gestern ein Rennen gefahren|War das ein Rennen\?|Gestern war ein Rennen|Heute locker statt hart|Beantworte zuerst die Frage/, HE = /You raced yesterday|Was that a race\?|First answer the question|easy/i;
  for (const [so, lage, soll] of [['ruhe', 'ja', 1], ['ruhe', 'frage', 0], ['ruhe', 'nein', 1], ['ruhe', 'abgelehnt', 0], ['ruhe', 'kurz', 1], ['ruhe', 'spaet', 1], ['ruhe', 'ohneCaden', 1], ['basis', 'ja', 1], ['long', 'ja', 1], ['long', 'frage', 0], ['test', 'ja', 1], ['thr', 'ja', 1]]) {
    const a = await zfApp(['ruhe', 'basis', 'ruhe', 'thr', 'ruhe', 'basis', so], 6), m = so + '/' + lage, name = ['frage', 'nein'].includes(lage) ? 'Zwift - Watopia' : RACE, fahr = () => zfImp(a, 6, lage === 'kurz' ? [[720, 240, 165]] : ZF_RENN(40, 250), name); a.$('S.done[3] = true; save()');
    if (lage === 'ohneCaden') a.$('S.coach.on = false; save()'); let id = lage === 'spaet' ? '' : fahr(); if (lage === 'nein') a.$(`zwfNein('${id}')`);
    const P = zpMo(a); if (lage === 'spaet') { id = fahr(); a.$(`exeShow = null; cheerShow = null`); } if (lage === 'abgelehnt') a.$('ppNein()'); eq(zpVoll(a), P, m + ': Plan gleich'); eq(a.$('S.ae.L.length'), 0, m + ': keine Automatik');
    const t = a.page(null), K = zfKnoepfe(a); eq(K.length, soll, m + ': Knöpfe zur Planänderung ' + K); ok(H.test(t), m + ': Hinweis da: ' + t.slice(0, 500)); if (soll && !['nein', 'kurz'].includes(lage) && ['ruhe', 'basis', 'long'].includes(so)) ok(/^ppJa\(/.test(K[0]), m + ': ' + K[0]);
    if (so === 'ruhe' && lage !== 'spaet') { await a.en(); const e = a.page(null).replace(/Testrennen/g, ''); ok(HE.test(e), m + ' en: ' + e.slice(0, 400)); ok(!/gestern|Rennen|Beantworte|locker/i.test(e), m + ' en: kein deutscher Rest: ' + (e.match(/[^\n]*(gestern|Rennen|Beantworte|locker)[^\n]*/i) || [''])[0]); eq(zfKnoepfe(a).length, soll); a.$("setLang('de')"); }
    if (lage === 'frage' && so === 'ruhe') { const store = a.store(); a.$(`zwfJa('${id}')`); eq([zpVoll(a) === P, zfKnoepfe(a)], [true, ['ppJa()']], 'am Montag „Ja“: nur der Rennvorschlag'); zfOk(a); const b = await boot({now:at(2026, 11, 16, 7), store}); b.$(`zwfNein('${id}')`); eq([zpVoll(b) === P, zfKnoepfe(b)], [true, ["coTake('easy')"]], 'am Montag „Nein“: ein Knopf von Caden'); zfOk(b); continue; }
    if (lage === 'ja' && so === 'ruhe') { a.w.document.querySelector('button[onclick="ppJa()"]').click(); eq(a.$('[S.plan[0].t, S.plan[0].m, S.plan[0].orig.n]'), ['base', 75, 'Schwelle 3×12']); eq(zfKnoepfe(a), [], 'nach „Ja“ kein zweiter Knopf'); a.$(`zwfNein('${id}')`); eq(zpVoll(a), P, 'Zurücknehmen in der neuen Woche'); ok(zfKnoepfe(a).length <= 1); }
    zfOk(a);
  }
});

test('F95 Zurücknehmen: vor und nach Annahme, nach Neustart ohne Sekundenreihen, über „Zurücknehmen“ der Karte; eine gefahrene Einheit bleibt', async () => {
  let a = await zfApp(ZP_W, 1); const P = zpVoll(a), id = zfImp(a, 1, ZF_RENN(), RACE); a.$(`zwfNein('${id}')`); eq([zpVoll(a) === P, a.$("S.p.exe['1-1'].x.t"), a.$("ppV() && ppV().st === 'offen'") || false], [true, 'base', false], 'vor der Annahme'); a.$('mfUndoGo()'); eq([zpVoll(a) === P, zfV(a)], [true, ['entl', 'rennen', 3, 'offen']], 'Rückgängig: Vorschlag wieder offen');
  a.$('ppJa()'); const J = zpVoll(a); ok(J !== P); const store = a.store();
  /* Karte: „Zurücknehmen“ lässt die Markierung stehen, danach kein neuer Vorschlag und am Folgetag keine Automatik */
  a.page(null); a.w.document.querySelector('button[onclick="ppZurueck()"]').click(); eq([zpVoll(a) === P, a.$(`zwfSt('${id}')`)], [true, 'ja']); a.$("ppSt().sig = ''; ppRun('tag')"); ok(!(zfV(a) && zfV(a)[3] === 'offen'), 'nicht noch einmal'); zpTag(a, at(2026, 11, 12, 7)); eq(zpVoll(a), P); eq(a.$('S.ae.L.length'), 0); a.$(`zwfNein('${id}')`); eq(zpVoll(a), P, '„Kein Rennen“ danach ändert nichts'); zfOk(a);
  /* nach einem Neustart sind die Sekundenreihen weg */
  const b = await boot({now:zfTag(1), store}); eq(b.$('Object.keys(mfSec).length'), 0, 'keine Reihen im Speicher'); b.$("Object.values(S.p.exe).concat(Object.values(S.p.extra)).forEach(e => { delete e.ser; }); save()"); b.$(`zwfNein('${id}')`); eq([zpVoll(b) === P, b.$("S.p.exe['1-1'].x.t")], [true, 'base'], 'ohne Reihen'); b.$('mfUndoGo()'); eq([zpVoll(b) === J, b.$(`zwfSt('${id}')`)], [true, 'ja'], 'Rückgängig ohne Reihen'); zfOk(b);
  /* lockere Einheit am Donnerstag schon abgehakt: bleibt so stehen */
  const c = await boot({now:at(2026, 11, 12, 20), store}); c.$('S.done[3] = true; save()'); const D = zpVoll(c); c.$(`zwfNein('${id}')`); eq(zpVoll(c), D, 'erledigte Einheit wird nicht zurückgestellt'); eq(c.$(`zwfSt('${id}')`), 'nein'); zfOk(c);
  /* Einheit seitdem verschoben oder selbst geändert: nichts überschreiben */
  const d = await boot({now:zfTag(1), store}); d.$("S.plan[3] = {...S.plan[3], m:45}; save()"); const E = zpVoll(d); d.$('ppZurueck()'); eq(zpVoll(d), E, 'selbst geänderte Einheit bleibt'); zfOk(d);
});

test('F95 Dieselbe Fahrt zweimal: Garmin-Abgleich und Datei ändern weder Antwort noch Plan, nach „Nein“ keine neue Frage', async () => {
  const neu = async (name, zweit) => { const a = await zfApp(ZP_W, 1); a.w.__r = mfRideR(at(2026, 11, 10, 18) / 1000, ZF_RENN(40, 250), name); a.w.__n = name; a.w.localStorage.setItem('relentless.garmin.key', 'TEST');
    a.$("S.gm = {mode:'web', ok:true, ids:[]}; S.gmBed = {at:1, v:1}; gmList = async () => [{id:'9', n:__n, ts:iso(0) + 'T17:00:00.000Z', ty:'virtual_ride'}]; gmRide = async g => ({r:{...__r, pts:__r.pts.map(({lat, lon, ...p}) => p), ty:g.ty}, name:g.n}); unpack = async () => ({name:__n, data:new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0x2E, 0x46, 0x49, 0x54])}); parseFIT = () => ({...__r, pts:__r.pts.map(({lat, lon, ...p}) => p)}); save()");
    a.w.__zweit = zweit; return a; };
  const nochmal = async a => { if (a.w.__zweit === 'datei') { a.$('window.__inp = {files:[{name:"x.fit", arrayBuffer:async () => new ArrayBuffer(12)}], value:""}'); await a.$('uploadRides(__inp)'); } else { a.$('S.gm.ids = []; S.gm.last = 0'); await a.w.gmSync('man'); } };
  for (const zweit of ['datei', 'garmin']) for (const [name, ant] of [['Zwift - Watopia', 'nein'], ['Zwift - Watopia', 'frage'], [RACE, 'ja'], [RACE, 'nein']]) {
    const a = await neu(name, zweit), m = zweit + ' ' + ant; await a.w.gmSync('man'); const id = a.$('S.man[0].id'), P0 = zpVoll(a); if (ant === 'nein') a.$(`zwfNein('${id}')`); if (ant === 'ja') a.$('ppJa()'); const P = zpVoll(a); ok(ant === 'ja' ? P !== P0 : P === P0, m);
    await nochmal(a); eq(a.$('S.man.length'), 1, m + ': nur eine Fahrt'); eq(a.$(`zwfSt('${id}')`), ant, m + ': Antwort bleibt'); eq(a.$('Object.keys(S.p.zwf).length'), 1, m); eq(zpVoll(a), P, m + ': Plan gleich'); eq(/War das ein Rennen/.test(a.page(null)), ant === 'frage', m + ': Frage'); ok(!(zfV(a) && zfV(a)[3] === 'offen'), m + ': kein neuer Vorschlag'); zfOk(a);
  }
});

test('F95 Zwei Fahrten am Tag: höchstens eine Frage und ein Vorschlag; Rennen und echter Long Ride; Pendeln bleibt eigenständig', async () => {
  let a = await zfApp(ZP_W, 1), P = zpVoll(a); const q1 = zfImp(a, 1, ZF_RENN(38), 'Zwift - Watopia', 9), q2 = zfImp(a, 1, ZF_RENN(40), 'Zwift - London', 18); eq(a.$('zwfFragen().length'), 1, 'zwei verdächtige Fahrten: eine Frage'); const f = a.$('zwfFragen()[0][0]'); ok([q1, q2].includes(f)); a.$(`zwfJa('${f}')`); eq(a.$('zwfFragen().length'), 0, 'keine zweite Frage nach „Ja“'); eq(zfV(a), ['entl', 'rennen', 3, 'offen']); eq(zpVoll(a), P); eq(zfKnoepfe(a).length, 1); zfOk(a);
  a = await zfApp(ZP_W, 1); P = zpVoll(a); const r1 = zfImp(a, 1, ZF_RENN(38), RACE, 9), r2 = zfImp(a, 1, ZF_RENN(30), 'Zwift - Race: Crit Club (B)', 18); eq(a.$(`[zwfSt('${r1}'), zwfSt('${r2}')]`), ['ja', 'ja']); eq([a.$('zwfTage(1, S.plan).length'), zfKnoepfe(a).length], [1, 1], 'zwei Rennen am Tag: ein Vorschlag'); a.$('ppJa()'); a.$("ppSt().sig = ''; ppRun('fahrt')"); eq(zfKnoepfe(a), [], 'nach der Annahme nichts Neues');
  const J = zpVoll(a); a.$(`zwfNein('${a.$('ppV().rid')}')`); ok(zpVoll(a) === P || zpVoll(a) === J, 'eines zurückgenommen: Einheit wieder hart oder weiter locker, nichts anderes'); ok(zfKnoepfe(a).length <= 1); a.$(`zwfNein('${r1}'); zwfNein('${r2}')`); eq(zpVoll(a), P, 'beide zurückgenommen: alles wie vorher'); ok(!zfKnoepfe(a).some(k => /^ppJa/.test(k))); zfOk(a);
  /* Samstag: Rennen und danach der echte Long Ride */
  a = await zfApp(['ruhe', 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 5); a.$('S.done[3] = true; save()'); const s1 = zfImp(a, 5, ZF_RENN(38), RACE, 8); eq(a.$('!!S.done[5]'), false, 'Rennen hakt den Long Ride nicht ab'); const s2 = zfImp(a, 5, [[9000, 165, 132]], 'Zwift - Watopia', 12); eq(a.$(`[!!S.done[5], S.p.exe['1-5'] && S.p.exe['1-5'].rid, S.p.exe['1-5'] && S.p.exe['1-5'].x.t, !!S.p.extra['${s1}']]`), [true, s2, 'long', true], 'der Long Ride zählt mit seiner eigenen Fahrt'); zfOk(a);
  /* Pendeltag: Hin- und Rückweg zugeordnet, das Rennen dazwischen ist Zusatzfahrt */
  a = await zfApp(['ruhe', 'com', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1); zfImp(a, 1, [[1800, 140, 120]], 'Radfahren', 7); const c = zfImp(a, 1, ZF_RENN(38), RACE, 17); zfImp(a, 1, [[1800, 140, 120]], 'Radfahren', 20); eq(a.$(`[!!S.p.extra['${c}'], Object.values(S.p.exe).concat(Object.values(S.p.exeP || {}).flat()).some(e => e && e.rid === '${c}')]`), [true, false], 'Rennen ersetzt keinen Pendelweg'); eq(zfV(a), ['entl', 'rennen', 3, 'offen']); zfOk(a);
});

test('F95 Geplantes Rennen: am selben Tag mit eindeutigem Namen kein Vorschlag; später in der Woche bleibt es unverändert, der Vorschlag gilt der offenen harten Einheit', async () => {
  let a = await zfApp(ZP_W, 1); a.$("S.plan[1] = zwrSession({min:40, zf:'krit'}); save()"); let P = zpVoll(a), id = zfImp(a, 1, ZF_RENN(40), RACE); eq([a.$('!!S.done[1]'), a.$("S.p.exe['1-1'].x.t"), zfV(a), zpVoll(a) === P], [true, 'race', null, true], 'selber Tag'); ok(!/War das ein Rennen/.test(a.page(null))); zpTag(a, at(2026, 11, 12, 7)); eq(zpVoll(a), P, 'auch zwei Tage später'); zfOk(a);
  a = await zfApp(ZP_W, 1); a.$("S.p.subs = [{id:'z1', name:'Zwift-Rennen', date:'2026-11-14', prio:'C', kind:'zw', zf:'krit', min:40, dist:0, hm:0}]; S.plan[5] = {...zwrSession({min:40, zf:'krit'}), sub:'z1'}; save()"); P = zpVoll(a); const Z = a.$('JSON.stringify(S.plan[5])'); id = zfImp(a, 1, ZF_RENN(), RACE); eq(zfV(a), ['entl', 'rennen', 3, 'offen']); eq(zpVoll(a), P); ok(zfKnoepfe(a).length === 1, zfKnoepfe(a).join()); a.$('ppJa()'); eq([a.$('JSON.stringify(S.plan[5])') === Z, a.$('S.plan[3].t')], [true, 'base'], 'geplantes Rennen bytegleich'); a.$(`zwfNein('${id}')`); eq(zpVoll(a), P); zfOk(a);
  /* Straßenevent in derselben Woche: kein Vorschlag, nur Text */
  a = await zfApp(ZP_W, 1); a.$("S.p.eventDate = '2026-11-15'; S.plan[6] = {t:'race', n:'Eventtag: Testrennen', m:240, lo:60, hi:90, cad:'', st:''}; save()"); P = zpVoll(a); zfImp(a, 1, ZF_RENN(), RACE); eq([zfV(a), zpVoll(a) === P, zfKnoepfe(a)], [null, true, []]); ok(/Bis zum Event nur noch locker\./.test(a.page(null)), 'Satz vor dem Event'); zfOk(a);
});

test('F95 Long Ride, Fitness-Check und Pendeltag am Folgetag: nicht abgehakt, Plan bytegleich, auch nach „Nein“ zum Vorschlag', async () => {
  for (const art of ['long', 'test', 'com']) {
    const a = await zfApp(['ruhe', art, 'vo2', 'ruhe', 'ruhe', 'basis', 'ruhe'], 1), P = zpVoll(a), id = zfImp(a, 1, ZF_RENN(60), RACE); a.$('analyze(); save()'); eq([a.$('!!S.done[1]'), zpVoll(a) === P], [false, true], art); ok(zfKnoepfe(a).length <= 1, art + ': ' + zfKnoepfe(a)); eq(zfV(a), art === 'test' ? null : ['entl', 'rennen', 2, 'offen'], art);
    if (art !== 'test') a.$('ppNein()'); const t = zpTag(a, at(2026, 11, 11, 7)); eq([zpVoll(a) === P, a.$('S.ae.L.length'), a.$('!!S.done[1]')], [true, 0, false], art + ': Folgetag'); ok(zfKnoepfe(a).length <= 1, art); ok(/Gestern war ein Rennen|Heute locker statt hart|noch aus/.test(t), art + ': Hinweis am Folgetag: ' + t.slice(0, 400)); zfOk(a);
  }
});

test('F95 Rennen am Tag eines noch offenen Long Rides oder Pendeltags: Der Vorschlag hat am Renntag seinen Knopf und verweist nicht auf einen Hinweis, den es nicht gibt', async () => {
  for (const art of ['long', 'com']) { const a = await zfApp(['ruhe', art, 'ruhe', 'vo2', 'ruhe', 'basis', 'ruhe'], 1); zfImp(a, 1, ZF_RENN(60), RACE); eq(zfV(a), ['entl', 'rennen', 3, 'offen'], art); const K = zfKnoepfe(a), t = a.page(null);
    ok(!(/Dazu gibt es heute schon einen anderen Hinweis/.test(t) && !/Bin bereit|Heute anpassen/.test(t)), art + ': „anderer Hinweis“, aber auf Heute steht keiner'); eq(K, ['ppJa()'], art + ': Knopf am Renntag'); zfOk(a); }
});

test('F95 Tapering und krank mit echter Lage: kein Vorschlag, Plan unverändert; krank nach dem Rennen lässt den offenen Vorschlag verfallen', async () => {
  const a = await boot({now:at(2026, 11, 10, 20)}); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2026-12-20', ftp:250, hours:8, age:40, commuter:false}); const tw = a.$("phases(S.p).find(z => z.key === 'taper').from"); ok(tw > 1, 'Tapering kommt'); const mo = a.$(`wkDay(${tw}, 0)`).split('-').map(Number), T = (i, h) => at(mo[0], mo[1], mo[2] + i, h);
  a.setNow(T(1, 20)); a.page(null); eq([a.$('S.wk'), a.$('ppAusnJetzt()')], [tw, 'taper']); a.$("S.hlthOk = iso(0); S.p.hrMax = 185; S.man = []; S.p.exe = {}; S.p.extra = {}; cheerShow = null; save()"); const P = zpVoll(a);
  a.w.__r = mfRideR(T(1, 18) / 1000, ZF_RENN(), RACE); a.w.__r.pts.forEach(p => { delete p.lat; delete p.lon; }); const id = a.$(`(() => { const x = summarize(__r, ${JSON.stringify(RACE)}); x.in = 1; x.src = 'garmin'; vzAttach(x, __r); S.man.push(x); const st = streamOf(__r), hh = hrHist(__r); zwfErkenne(x, st, hh); exeAuto(x, st, hh); mfAfterImport([x.day]); analyze(); save(); render(); aeAfter(); ppNach('fahrt'); return x.id; })()`);
  eq([a.$(`zwfSt('${id}')`), zfV(a), zpVoll(a) === P, zfKnoepfe(a)], ['ja', null, true, []], 'Tapering'); ok(/Das Rennen zählt als Auffrischung|Bis zum Event nur noch locker/.test(a.page(null)), 'Satz im Tapering'); zpTag(a, T(2, 7)); eq([zpVoll(a) === P, a.$('S.ae.L.length')], [true, 0], 'Tapering, Folgetag'); zfOk(a);
  /* krank vor dem Rennen */
  let b = await zfApp(ZP_W, 1); b.$("feelDay(1, 'sick')"); const K = zpVoll(b), k1 = zfImp(b, 1, ZF_RENN(), RACE); eq([b.$(`zwfSt('${k1}')`), zfV(b), zpVoll(b) === K], ['ja', null, true], 'krank: markiert, kein Vorschlag'); ok(!/Rennen geschafft/.test(b.page(null)), 'kein Lob'); eq(zfKnoepfe(b).filter(k => /^ppJa/.test(k)), []); zfOk(b);
  /* krank nach dem Rennen */
  b = await zfApp(ZP_W, 1); zfImp(b, 1, ZF_RENN(), RACE); eq(zfV(b), ['entl', 'rennen', 3, 'offen']); b.$("feelDay(1, 'sick'); ppNach('tag')"); eq([zfKnoepfe(b).filter(k => /^ppJa/.test(k)), !!(zfV(b) && zfV(b)[3] === 'offen')], [[], false], 'offener Vorschlag verfällt'); const Q = zpVoll(b); b.$('ppJa()'); eq(zpVoll(b), Q, 'auch ein alter Knopf ändert nichts'); zfOk(b);
});

test('F95 Sicherungsdatei: mit Rennen und angenommenem Vorschlag wiederhergestellt und dort zurücknehmbar; alte Datei ohne Renneinträge läuft weiter', async () => {
  const a = await zfApp(ZP_W, 1), P = zpVoll(a), id = zfImp(a, 1, ZF_RENN(), RACE); a.$('ppJa()'); const J = zpVoll(a), Z = a.$('stable0 = JSON.stringify(S.p.zwf)');
  const b = await zpLaden(await zpDatei(a), zfTag(1)); eq([b.$(`zwfSt('${id}')`), zpVoll(b) === J, b.$('JSON.stringify(S.p.zwf)') === Z, zfV(b)], ['ja', true, true, ['entl', 'rennen', 3, 'ja']], 'neues Gerät'); b.$(`zwfNein('${id}')`); eq(zpVoll(b), P, 'dort zurückgenommen'); zfOk(b);
  /* Datei aus einer Version ohne F95: kein zwf, kein Kennzeichen am Vorschlag, Rennen als Grundlage bewertet */
  const c = await zfApp(ZP_W, 1); c.$('zwfErkenne = () => ""'); const ic = zfImp(c, 1, ZF_RENN(), RACE), S0 = zpVoll(c), txt = await zpDatei(c, o => { const weg = s => { if (s && s.p) delete s.p.zwf; }; weg(o.state); (o.plans || []).forEach(e => weg(e.snap)); Object.values((o.lib && o.lib.plans) || {}).forEach(e => weg(e.snap)); }); ok(!/"zwf"/.test(txt), 'Datei ohne zwf');
  const d = await zpLaden(txt, zfTag(1)); eq([d.$('S.p.zwf || null'), d.$(`zwfSt('${ic}')`), zpVoll(d) === S0], [null, '', true], 'nichts nachträglich markiert, Plan gleich'); ok(!/War das ein Rennen/.test(d.page(null)), 'keine Frage zu alten Fahrten'); d.page('logbook'); d.page('week'); d.$(`zwfJa('${ic}')`); eq([d.$(`zwfSt('${ic}')`), zpVoll(d) === S0], ['ja', true], 'von Hand möglich'); d.$(`zwfNein('${ic}')`); eq(zpVoll(d), S0); zfOk(d);
});

test('F95 Einstellung geändert (Woche neu erzeugt): angenommene Einheit bleibt locker und zurücknehmbar, offener Vorschlag ändert nichts von selbst', async () => {
  const neu = async () => ({a:await zpGen(), j:3});
  for (const [was, tun] of [['Zyklus', "setCyc('cycMode', 'off')"], ['Fitness-Checks', "setTests(S.p.tests === false)"], ['Ziel', "applyGoal('targetTime', '6:00')"], ['replanCyc', 'replanCyc(); save(); render()'], ['FTP', "setFtpNow(255, 1); save(); render()"]]) {
    const {a, j} = await neu(), id = zfImp(a, 1, ZF_RENN(), RACE); eq(zfV(a), ['entl', 'rennen', j, 'offen'], was); a.$('ppJa()'); const E = a.$(`JSON.stringify(S.plan[${j}])`); a.$(tun); eq(a.$(`JSON.stringify(S.plan[${j}])`), E, was + ': angenommene Einheit bleibt'); eq(zfV(a), ['entl', 'rennen', j, 'ja'], was); eq(zfKnoepfe(a), [], was + ': kein neuer Vorschlag'); a.$(`zwfNein('${id}')`); ok(a.$(`HARD.includes(S.plan[${j}].t) && !S.plan[${j}].adapted`), was + ': danach wieder hart'); zfOk(a);
  }
  const {a, j} = await neu(); zfImp(a, 1, ZF_RENN(), RACE); a.$('replanCyc(); save(); render(); aeAfter(); ppNach("tag")'); ok(a.$(`HARD.includes(S.plan[${j}].t) && !S.plan[${j}].adapted`), 'offener Vorschlag: Einheit bleibt hart'); ok(zfKnoepfe(a).length === 1, 'genau ein Knopf: ' + zfKnoepfe(a)); a.$('ppJa()'); eq(a.$(`S.plan[${j}].t`), 'base', 'und er wirkt'); zfOk(a);
});

test('F95 „Plan anpassen“ nach angenommenem Vorschlag: keine falsche Anzeige „übernommen“, kein neuer Vorschlag, Markierung weiter zurücknehmbar', async () => {
  const a = await zpGen(), j = 3; id = zfImp(a, 1, ZF_RENN(), RACE); a.$('ppJa()'); eq(a.$(`S.plan[${j}].t`), 'base');
  a.w.edit(); a.$('S.d.hours = 9'); eq(a.$('editState()'), 'adj'); a.w.finish(); const locker = a.$(`S.plan[${j}].t === 'base'`), t = a.page(null); /* „Plan anpassen“ erzeugt die Woche neu (vorhandenes Verhalten, auch bei F90). Karte und Plan müssen danach zusammenpassen */
  eq(/Ich habe das übernommen/.test(t), locker, 'Karte und Plan passen zusammen'); eq(zfKnoepfe(a), [], 'kein zweiter Vorschlag zum selben Rennen'); eq(a.$(`zwfSt('${id}')`), 'ja'); a.$(`zwfNein('${id}')`); eq(a.$(`[zwfSt('${id}'), S.plan[${j}].t]`), ['nein', 'vo2']); a.noErrors();
});

test('F95 Ohne Leistungsmesser: Name markiert, von Hand möglich, Vorschlag ab 20 Minuten, nie aus dem Verlauf gefragt', async () => {
  const puls = (min, h) => [[min * 60, null, h]];
  for (const [name, min, st, v] of [[RACE, 35, 'ja', 1], [RACE, 14, 'ja', 0], ['Zwift - Watopia', 40, '', 0]]) { const a = await zfApp(ZP_W, 1, {ftp:0, pm:false}); a.$("S.p.ftp = 0; S.p.pm = false; S.p.noPm = true; save()"); const P = zpVoll(a), id = zfImp(a, 1, puls(min, 168), name), m = name + ' ' + min; eq(a.$(`zwfSt('${id}')`), st, m); eq(!!(zfV(a) && zfV(a)[1] === 'rennen'), !!v, m + ': Vorschlag'); eq(zpVoll(a), P, m); ok(zfKnoepfe(a).length <= 1); if (v) { a.$('ppJa()'); eq(a.$('S.plan[3].t'), 'base'); a.$(`zwfNein('${id}')`); eq(zpVoll(a), P, m + ': zurück'); } zfOk(a); }
});

/* ---------- Datenschutz: jedes Paket, das die App verschickt ---------- */
test('F95 Alle Pakete an die KI, den Push- und den Sprachdienst: nie Fahrtname, Gewicht, W/kg oder Zwift-Kategorie; Rennen und offene Frage gehen nicht an die Fahrt-Auswertung', async () => {
  const FR = ['Kann ich morgen hart fahren?', 'Wie war meine Fahrt heute?', 'Warum war mein Puls heute so hoch?', 'Wo stehe ich im Vergleich zum letzten Monat?', 'Wann ist mein nächstes Event?', 'Wie viel soll ich am Samstag essen?', 'Was bringt mir ein Rennen auf der Rolle?', 'Lass morgen ausfallen', 'Werde ich fitter?'];
  for (const L of ['de', 'en']) for (const [lage, name] of [['ja', 'Zwift - Race: Xqzliga Stage 7 (C) on Volcano Circuit in Watopia'], ['frage', 'Zwift - Xqzliga (C) Volcano'], ['extra', 'Zwift - Race: Xqzliga Stage 7 (C) on Volcano Circuit in Watopia']]) {
    const m = L + ' ' + lage, a = await zfApp(['ruhe', lage === 'extra' ? 'ruhe' : 'basis', 'ruhe', 'vo2', 'ruhe', 'long', 'ruhe'], 1, {weight:73.4}), log = [];
    a.$(`S.p.weight = 73.4; S.d.weight = 73.4; S.wf = [{d:iso(-30), at:0, ftp:250, kg:73.4}]; coDataDays = () => 160; S.coach = {on:true, name:'Alex', ton:'kumpel', kiOn:true, wuKi:true, team:'Rot-Weiss-2027', fitOk:{at:1, v:2}, dfOk:{at:1, v:1}}; ${L === 'en' ? "setLang('en');" : ''} save()`);
    a.w.fetch = async (u, o) => { log.push({u:String(u), b:o && typeof o.body === 'string' ? o.body : ''}); return new Response('{}', {status:200, headers:{'content-type':'application/json'}}); };
    const id = zfImp(a, 1, ZF_RENN(40, 250), name); eq(a.$(`zwfSt('${id}')`), lage === 'frage' ? 'frage' : 'ja', m); a.$('dfxRun()'); a.page(null); await a.tick(30); const auto = log.filter(l => /coach-wunsch/.test(l.u)).length; eq(auto, 0, m + ': keine Auswertung an die KI'); eq(a.$('dfxKiDarf(dfxAkt(), {n:0})'), false, m);
    for (const q of FR) { a.$(`coWuDrop(1); coWuSt.txt = ${JSON.stringify(q)}`); await a.w.coWuSend(); } ok(log.filter(l => /coach-wunsch/.test(l.u)).length >= 5, m + ': Fragen gesendet ' + log.length);
    /* Pakete, die nicht über diese Fragen laufen: Spruch (v3), Auswertung (f1), Nachfrage im Faden, Push-Sätze; auch am Folgetag */
    const P = () => { const g = c => { const t = a.$(c); log.push({u:c.slice(0, 40), b:t == null ? '' : String(t)}); return t; }; g('JSON.stringify(coPackKI())'); g('JSON.stringify(dfxPaket(dfxAkt() || dfxFall(iso(0))))'); g("JSON.stringify(coWuPaket('Und heute?', [{f:'Wie war meine Fahrt heute?', res:{ok:false, typ:'antwort', aktion:'antwort', thema:'fahrt', grund:'Gut.'}}]))"); g('JSON.stringify(copuTeasers())'); g('JSON.stringify(coFsPaket())'); };
    P(); a.setNow(at(2026, 11, 11, 7)); a.page(null); a.$(`S.hlthOk = iso(0); save(); coMemo = null; render(); ppNach('tag')`); P(); await a.tick(30); for (const q of FR.slice(0, 3)) { a.$(`coWuDrop(1); coWuSt.txt = ${JSON.stringify(q.replace('heute', 'gestern'))}`); await a.w.coWuSend(); }
    for (const v of ['v3', 'f1', 'w5']) ok(log.some(l => new RegExp('"v":"?' + v.replace('v', '') + '"?[,}]').test(l.b)), m + ': Paket ' + v + ' geprüft');
    log.forEach(l => { const w = m + ', ' + l.u + ': '; ok(!/xqzliga|volcano|watopia|stage 7|zwift/i.test(l.b), w + 'Fahrtname ' + (l.b.match(/.{0,60}(?:xqzliga|volcano|watopia|stage 7|zwift).{0,40}/i) || [''])[0]); ok(!/73[.,]4/.test(l.b), w + 'Gewicht'); ok(!/"(?:weight|gewicht|kg|wkg|w_kg|wattProKg|kat|kategorie|category|zwf|zf)"/i.test(l.b), w + 'Feld'); ok(!/w\/kg|3[.,][34]\d?\s*w/i.test(l.b), w + 'W/kg'); ok(!/\(C\)|"[A-E]"/.test(l.b.replace(/"prio":"[ABC]"/g, '')), w + 'Kategorie ' + (l.b.match(/.{0,40}(?:\(C\)|"[A-E]").{0,20}/) || [''])[0]); });
    zfOk(a);
  }
});
