/* F55 (Paket 1): Gesundheitswerte aus Garmin – Vermittler (Adressen, Stücke, Verdichten, Teilausfall, 401), Einlesen und Säubern,
   Speicher und Abruf, Normalbereich und Stufen nach claude/garmin-gesundheit-fachregeln.md, Automatik unberührt, Sicherung */
R.file = 'garmin-gesundheit';
const htLib = () => import('../netlify/functions/lib/garmin-gesundheit.mjs');
const HT = '2026-11-12'; /* Donnerstag, wie aeThu */
const htPlus = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/* n gleiche Nächte in der Basis (ab Tag 8 zurück), dazu 7 Nächte davor bis heute; heute überschreibbar */
function htTage({tag = HT, n = 30, b = {sl:480, hv:60, rh:50}, w = {}, heute = {}} = {}){
  const d = {}; for (let i = 8; i < 8 + n; i++) d[htPlus(tag, -i)] = typeof b === 'function' ? b(i) : {...b};
  const b0 = typeof b === 'function' ? {sl:480, hv:60, rh:50} : b; for (let i = 0; i <= 6; i++) d[htPlus(tag, -i)] = {...b0, ...w};
  const t = {...d[tag], ...heute}; Object.keys(t).forEach(k => { if (t[k] == null) delete t[k]; }); d[tag] = t; return d;
}
const htSt = (a, o, lage) => JSON.parse(JSON.stringify(a.w.hgStufe(htTage(o), (o && o.tag) || HT, lage)));
const htKurz = r => [r.z, r.st, r.g];
const HT_SL = {sl:350}, HT_SLD = {sl:290}, HT_RH = {rh:55}, HT_HVL = {hv:58}, HT_HVD = {hv:50};

/* ---------- Vermittler: reine Logik ---------- */
test('Vermittler: Zeitraum wird geprüft, Stücke sind lückenlos und ohne Überschneidung', async () => {
  const L = await htLib(), now = at(2026, 11, 12), z = (a, b) => L.ggZeitraumOk(a, b, now);
  ok(z('2026-08-15', HT), '90 Tage'); ok(z(HT, '2026-11-13'), 'ein Tag voraus (Zeitzone)'); ok(!z(HT, '2026-11-14'), 'Zukunft');
  ok(!z(HT, '2026-11-11'), 'rückwärts'); ok(!z('2026-08-01', HT), 'zu lang'); ok(!z('2024-01-01', '2024-01-05'), 'zu alt');
  ['2026-02-30', '2026-11-1', '../x', '', null, 20261112, {}].forEach(x => ok(!z(x, HT) && !z(HT, x), 'ungültig: ' + JSON.stringify(x)));
  const S = L.ggStuecke('2026-08-15', HT, 31); eq(S, [['2026-08-15', '2026-09-14'], ['2026-09-15', '2026-10-15'], ['2026-10-16', '2026-11-12']]);
  eq(L.ggStuecke(HT, HT, 31), [[HT, HT]]); eq(L.ggStuecke('2026-10-24', '2026-10-27', 2), [['2026-10-24', '2026-10-25'], ['2026-10-26', '2026-10-27']], 'über die Zeitumstellung');
  const P = L.ggPlan('2026-08-15', HT); eq(P.map(q => q.teil), ['tage', 'schlaf', 'schlaf', 'schlaf', 'hfv', 'hfv', 'hfv', 'hfv', 'vo2', 'gewicht', 'alter', 'tag', 'tag', 'kurve']);
  ok(P.every(q => /^\/[a-z-]+-service\/[A-Za-z0-9/?=&-]+$/.test(q.weg)), 'nur feste Adressen');
  eq(P[0].weg, '/usersummary-service/v2/dailysummaries?startDate=2026-08-15&endDate=2026-11-12'); eq(P.slice(4, 8).map(q => q.weg.slice(23)), ['2026-08-15/2026-09-11', '2026-09-12/2026-10-09', '2026-10-10/2026-11-06', '2026-11-07/2026-11-12'], 'HFV von vornherein in Stücken zu 28 Tagen'); eq(P[10].weg, '/fitnessage-service/fitnessage/v2/2026-11-11');
});

test('Vermittler: Verdichten gibt nur Datum und Zahlen zurück, fehlende und fremde Felder stören nicht', async () => {
  const {ggDicht:D} = await htLib();
  const t = D.tage({data:[{uuid:'GEHEIM', userProfilePk:77, calendarDate:HT, heartRate:{minValue:44, restingValue:49, maxValue:150}, stress:{avgLevel:31, restProportion:.4}, bodyBattery:{minValue:20, maxValue:88}, respiration:{avgValue:14.266}, pulseOx:{avgValue:96}, movement:{steps:{value:8123, goal:9000}}},
    {calendarDate:'2026-11-11', heartRate:{minValue:47, restingValue:47}, stress:{restProportion:.5}, bodyBattery:null, movement:null}, {calendarDate:'2026-11-10', heartRate:null, stress:{restProportion:1}}, null, {calendarDate:'kaputt', heartRate:{restingValue:50}}]});
  eq(t, [{d:HT, rh:49, st:31, bx:88, bn:20, re:14.27, ox:96, sp:8123}, {d:'2026-11-11', rh:47, rm:1}], 'Tage: Ruhepuls gleich Minimum gekennzeichnet, Anteile ohne avgLevel zählen nicht');
  eq(D.schlaf([{calendarDate:HT, sleepTimeSeconds:27000, sleepEndTimestampLocal:'1794468600000', userNote:'privat', id:5}, {calendarDate:'2026-11-11', sleepTimeSeconds:25000, sleepEndTimestampLocal:'2026-11-11T06:40:00.0'}, {calendarDate:'2026-11-10', sleepTimeSeconds:null}, {calendarDate:'2026-11-09', sleepTimeSeconds:20000, sleepEndTimestampLocal:'<b>'}]),
    [{d:HT, s:27000, e:'1794468600000'}, {d:'2026-11-11', s:25000, e:'2026-11-11T06:40:00.0'}, {d:'2026-11-09', s:20000}]);
  eq(D.hfv({hrvSummaries:[{calendarDate:HT, lastNightAvg:61, status:'BALANCED', baseline:{}}, {calendarDate:'2026-11-11', weeklyAvg:60}]}), [{d:HT, v:61}], 'nur der Nachtwert');
  eq(D.vo2([{cycling:{calendarDate:HT, vo2MaxPreciseValue:52.34, vo2MaxValue:52}, generic:{calendarDate:HT, vo2MaxValue:49}}, {generic:{calendarDate:HT, vo2MaxValue:49}}, {cycling:{calendarDate:'2026-11-01', vo2MaxValue:51}}]), [{d:HT, v:52.34}, {d:'2026-11-01', v:51}], 'nur Rad');
  eq(D.gewicht({dailyWeightSummaries:[{summaryDate:HT, latestWeight:{weight:74500, bodyFat:15}}, {summaryDate:'2026-11-11', latestWeight:null}]}), [{d:HT, v:74500}]);
  eq(D.alter({fitnessAge:31.4, chronologicalAge:40}), [{v:31.4}]); eq(D.alter({chronologicalAge:40}), [], 'ohne Fitnessalter nichts');
  Object.keys(D).forEach(k => eq(D[k](null), [], k + ': leer ist kein Fehler')); eq(D.tage({data:null}), []); eq(D.hfv({}), []); eq(D.gewicht({dailyWeightSummaries:null}), []);
  await throws(() => D.schlaf({kein:'Feld'}), /format/); await throws(() => D.hfv('<html>'), /format/);
});

test('Vermittler: 204 und leer sind kein Fehler, Teilausfall gekennzeichnet, 400 in Stücken, 401 als Anmeldefehler, höchstens 4 gleichzeitig', async () => {
  const {ggAbruf} = await htLib(), leer = async () => ({status:204, body:null});
  let r = await ggAbruf(leer, '2026-08-15', HT); eq(r, {von:'2026-08-15', bis:HT, tage:[], schlaf:[], hfv:[], vo2:[], gewicht:[], alter:[], tag:[], kurve:[], fehlt:[]});
  r = await ggAbruf(async w => /hrv/.test(w) ? {status:500} : /weight/.test(w) ? Promise.reject({code:'timeout'}) : /usersummary/.test(w) ? {status:200, body:{data:[{calendarDate:HT, heartRate:{restingValue:50, minValue:45}}]}} : /sleep/.test(w) ? {status:200, body:{fremd:1}} : leer(), HT, HT);
  eq([...r.fehlt].sort(), ['gewicht', 'hfv', 'schlaf']); eq(r.tage, [{d:HT, rh:50}], 'der Rest kommt trotzdem'); ok(!r.code);
  const W = []; r = await ggAbruf(async w => { W.push(w); const m = w.match(/maxmet\/daily\/(.{10})\/(.{10})/); if (!m) return leer(); return (Date.parse(m[2]) - Date.parse(m[1])) / 864e5 > 28 ? {status:400} : {status:200, body:[{cycling:{calendarDate:m[1], vo2MaxValue:50}}]}; }, '2026-08-15', HT);
  eq(r.vo2.map(x => x.d).sort(), ['2026-08-15', '2026-09-12', '2026-10-10', '2026-11-07'], 'VO2max nach 400 in Stücken zu 28 Tagen'); eq(r.fehlt, []); eq(W.filter(w => /maxmet/.test(w)).length, 5); eq(W.filter(w => /hrv/.test(w)).length, 4, 'HFV gleich in 4 Stücken');
  r = await ggAbruf(async () => ({status:400}), '2026-08-15', HT); eq(r.code, 'garmin', 'nie endlos');
  r = await ggAbruf(async w => /hrv/.test(w) ? {status:401} : leer(), HT, HT); ok(!r.code, 'ein einzelnes 401 beendet den Abruf nicht'); eq(r.fehlt, ['hfv']);
  let n401 = 0; eq(await ggAbruf(async () => { n401++; return {status:401}; }, '2026-08-15', HT), {code:'auth'}, 'überall 401: Anmeldefehler'); ok(n401 <= 10, 'und früh abgebrochen: ' + n401);
  r = await ggAbruf(async w => /sleep|hrv/.test(w) ? {status:401} : {status:500}, '2026-08-15', HT); eq(r.code, 'garmin', 'sieben 401 aus nur zwei Teilen sind kein Anmeldefehler: gezählt werden Teile, nicht Anfragen'); eq([...r.fehlt].sort(), ['alter', 'gewicht', 'hfv', 'kurve', 'schlaf', 'tag', 'tage', 'vo2']); eq((await ggAbruf(async () => ({status:403}), HT, HT)).code, 'auth');
  eq((await ggAbruf(async () => ({status:429}), HT, HT)).code, 'rate'); eq((await ggAbruf(async () => { throw {code:'timeout'}; }, HT, HT)).code, 'timeout');
  r = await ggAbruf(async w => /hrv/.test(w) ? {status:403} : leer(), HT, HT); ok(!r.code, 'ein gesperrter Teil ist kein Anmeldefehler'); eq(r.fehlt, ['hfv']);
  let n = 0, max = 0; await ggAbruf(async () => { max = Math.max(max, ++n); await new Promise(q => setTimeout(q, 5)); n--; return {status:204}; }, '2026-08-15', HT); eq(max, 4, 'parallel, aber begrenzt');
});

/* garmin.mjs im Browser: node:crypto ersetzt, Garmin nachgebaut. garmin(weg, opt) → {status, body} */
async function htMjs(garmin, fn){
  const src = (await (await fetch('../netlify/functions/garmin.mjs')).text()).replace(/import \{ createHash \} from 'node:crypto';/, "const createHash = () => { let v = ''; return {update(x){ v = x; return this; }, digest:() => 'h' + v}; };")
    .replace('./lib/garmin-gesundheit.mjs', new URL('../netlify/functions/lib/garmin-gesundheit.mjs', location.href).href);
  const u = URL.createObjectURL(new Blob([src], {type:'text/javascript'})), m = await import(u), of = window.fetch, log = [];
  window.fetch = async (url, o) => { url = String(url); if (!url.startsWith('https://personal.connectapi.garmin.com')) return of(url, o); const p = url.slice(38); log.push(p);
    if (/api-key\/token$/.test(p)) { const t = garmin('token', o); return new Response(t.body, {status:t.status || 200}); }
    const r = garmin(p, o); return new Response(r.body == null ? null : typeof r.body === 'string' ? r.body : JSON.stringify(r.body), {status:r.status || 200}); };
  const ruf = async (body, h) => { const txt = JSON.stringify(body), r = await m.default({method:'POST', url:'https://app.test/api/garmin', headers:new Headers({origin:'https://app.test', 'x-garmin-key':'GEHEIM', ...(h || {})}), text:async () => txt}, {ip:'1'}); return {status:r.status, j:await r.json()}; };
  try { return await fn(ruf, log); } finally { window.fetch = of; URL.revokeObjectURL(u); }
}
test('Vermittler garmin.mjs: Aktion health mit einem Zugangstoken, 401 erneuert einmal, Fehler ohne Inhalte, Schutz bleibt', async () => {
  const bis = new Date().toISOString().slice(0, 10), von = htPlus(bis, -89), body = {action:'health', von, bis};
  await htMjs(p => p === 'token' ? {body:'tok1'} : /hrv/.test(p) ? {body:{hrvSummaries:[{calendarDate:bis, lastNightAvg:55}]}} : {status:204}, async (ruf, log) => {
    const r = await ruf(body); eq(r.status, 200); eq(r.j.hfv, Array(4).fill({d:bis, v:55}), 'je HFV-Stück eine Antwort'); eq(r.j.fehlt, []); eq(log.filter(p => /token/.test(p)).length, 1, 'ein Token für alle'); eq(log.length, 15, 'vierzehn Abrufe und das Token');
    eq((await ruf({...body, von:'2020-01-01'})).status, 400); eq((await ruf({...body, von:'/../x'})).j.message, 'Ungültiger Zeitraum.'); eq((await ruf(body, {origin:'https://fremd.test'})).status, 403); eq((await ruf(body, {'x-garmin-key':''})).j.error, 'nokey');
    eq((await ruf({action:'anderes'})).j.message, 'Unbekannte Aktion.');
  });
  let tk = 0; await htMjs((p, o) => p === 'token' ? {body:'tok' + (++tk)} : /tok2$/.test(o.headers.Authorization) ? {status:204} : {status:401}, async (ruf, log) => {
    const r = await ruf(body); eq(r.status, 200, 'abgelaufenes Token erneuert'); eq(tk, 2, 'genau einmal erneuert'); });
  await htMjs(p => p === 'token' ? {body:'tok'} : {status:401, body:'GEHEIMER INHALT'}, async ruf => { const r = await ruf(body); eq(r.status, 401); eq(r.j, {error:'auth', message:'Garmin hat den Zugriff abgelehnt.'}); });
  await htMjs(p => ({status:403, body:'x'}), async ruf => { const r = await ruf(body); eq([r.status, r.j.error], [401, 'auth'], 'Schlüssel abgelehnt'); });
  await htMjs(p => p === 'token' ? {body:'tok'} : {body:'<html>GEHEIMER INHALT</html>'}, async ruf => { const r = await ruf(body); eq(r.status, 502); ok(!/GEHEIM/.test(JSON.stringify(r.j)), 'kein Inhalt in der Meldung'); });
});

/* ---------- Einlesen ---------- */
test('Einlesen: Schlafende als ms und ISO, Aufwachtag zählt, Grenzen je Wert, Gramm, fremde Werte', async () => {
  const a = await boot({now:aeThu}), L = (j, von) => JSON.parse(JSON.stringify(a.w.hgLies(j, von || '2026-11-01', HT)));
  const ms = Date.UTC(2026, 10, 12, 6, 30); /* Garmin: Ortszeit als UTC verschlüsselt */
  [ms, String(ms), '2026-11-12T06:30:00.0', '2026-11-12 06:30:00'].forEach(e => eq(a.w.hgEndeTag(e), HT, 'Schlafende ' + e)); ['', null, 'x', '123', {}, '2026-13-40T06:00'].forEach(e => eq(a.w.hgEndeTag(e), null));
  eq(a.w.hgEndeTag(Date.UTC(2026, 10, 12, 0, 5)), HT, 'kurz nach Mitternacht');
  let r = L({schlaf:[{d:HT, s:27000, e:ms}], hfv:[{d:HT, v:61}], tage:[{d:HT, rh:49, st:31}]}); eq(r, {d:{[HT]:{sl:450, hv:61, rh:49, st:31}}, fa:null, ohne:0});
  r = L({schlaf:[{d:'2026-11-11', s:27000, e:ms}], hfv:[{d:'2026-11-11', v:61}], tage:[{d:HT, rh:49}]}); eq(r.d, {[HT]:{sl:450, hv:61, rh:49}}, 'Garmin-Datum = Abend davor: Schlaf und HFV am Aufwachtag');
  r = L({schlaf:[{d:HT, s:27000}]}); eq(r, {d:{}, fa:null, ohne:1}, 'ohne Schlafende zählt die Nacht nicht'); eq(L({schlaf:[{d:'2026-11-05', s:27000, e:ms}]}).d, {}, 'Schlafende passt nicht zum Datum');
  eq(L({schlaf:[{d:HT, s:7199, e:ms}]}).d, {}, 'unter 2 Std.'); eq(L({schlaf:[{d:HT, s:7200, e:ms}]}).d[HT].sl, 120); eq(L({schlaf:[{d:HT, s:50400, e:ms}]}).d[HT].sl, 840); eq(L({schlaf:[{d:HT, s:50401, e:ms}]}).d, {}, 'über 14 Std.');
  eq(L({schlaf:[{d:HT, s:21599, e:ms}]}).d[HT].sl, 359, 'unter 6 Std. bleibt darunter');
  const t = (k, v) => (L({tage:[{d:HT, [k]:v}]}).d[HT] || {})[k]; eq([t('rh', 29), t('rh', 30), t('rh', 120), t('rh', 121)], [undefined, 30, 120, undefined]); eq([t('st', 0), t('st', -1), t('sp', 0), t('sp', 1), t('bx', 101)], [undefined, undefined, undefined, 1, undefined], 'nie 0');
  eq([4, 5, 250, 251].map(v => (L({hfv:[{d:HT, v}]}).d[HT] || {}).hv), [undefined, 5, 250, undefined]);
  eq(L({tage:[{d:HT, rh:44, rm:1}]}).d[HT], {rh:44, rm:1}); eq(L({gewicht:[{d:HT, v:74500}]}).d[HT].kg, 74.5, 'Gramm'); eq(L({gewicht:[{d:HT, v:74.5}]}).d[HT].kg, 74.5); eq(L({gewicht:[{d:HT, v:900}, {d:HT, v:20000}]}).d, {}, 'unplausibel');
  eq(L({vo2:[{d:HT, v:'52.34'}], alter:[{v:31}]}), {d:{[HT]:{vo:52.3}}, fa:31, ohne:0}); eq(L({hfv:[{d:'2026-10-31', v:60}, {d:'2026-11-13', v:60}]}).d, {}, 'außerhalb des Zeitraums');
  [null, {}, {schlaf:'x', tage:[null, 5, {}], hfv:{}}, {tage:[{d:'__proto__', rh:50}, {d:HT, rh:{}}]}].forEach(j => eq(L(j).d, {}, 'fremder Aufbau')); a.noErrors();
});

/* ---------- Normalbereich ---------- */
test('Normalbereich: Tage 8 bis 37, 13 und 14 Nächte, Lücken, Zeitumstellung, Ruhepuls gleich Minimum zählt nicht', async () => {
  const a = await boot({now:aeThu}), B = (d, t) => JSON.parse(JSON.stringify(a.w.hgBase(d, t || HT)));
  let b = B(htTage()); eq([b.sl.n, b.hv.n, b.rh.n], [30, 30, 30]); eq([b.sl.u, b.rh.m, b.hv.sd], [480, 50, .05], 'SD mindestens 0,05'); near(b.hv.m, Math.log(60), 1e-9);
  b = B({[htPlus(HT, -7)]:{sl:400}, [htPlus(HT, -8)]:{sl:410}, [htPlus(HT, -37)]:{sl:420}, [htPlus(HT, -38)]:{sl:430}}); eq(b.sl, {n:2, ok:false, u:415}, 'nur Tag 8 bis 37');
  eq([B(htTage({n:13})).sl.ok, B(htTage({n:14})).sl.ok], [false, true]); b = B(htTage({b:i => i % 2 ? {sl:480, hv:60, rh:50} : {sl:480, rh:50}})); eq([b.sl.n, b.hv.n], [30, 15], 'je Wert getrennt, Lücken');
  b = B(htTage({b:i => i % 2 ? {sl:480, rh:50} : {sl:480, rh:40, rm:1}})); eq([b.rh.n, b.rh.m], [15, 50], 'Tagesminimum fehlt'); eq(B(htTage({b:{rh:50, hv:60}})).rh.n, 0, 'Ruhepuls nur an Tagen mit Schlaf'); eq(B({}).hv, {n:0, ok:false, m:null, sd:null});
  for (const t of ['2026-10-25', '2026-10-26', '2026-11-05', '2027-03-28', '2027-03-29', '2027-04-10']) { const c = await boot({now:at(...t.split('-').map(Number))}); eq(c.$('iso(0)'), t); const q = JSON.parse(JSON.stringify(c.w.hgBase(htTage({tag:t}), t))); eq([q.sl.n, q.hv.n, q.rh.n], [30, 30, 30], 'Zeitumstellung ' + t); eq(c.w.hgStufe(htTage({tag:t}), t).w.hv.ns, 7); c.noErrors(); }
  a.noErrors();
});

/* ---------- Grenzwerte ---------- */
test('Schlaf: leicht und deutlich genau an den Grenzen', async () => {
  const a = await boot({now:aeThu}), lv = (u, s, g) => { const d = htTage({b:{sl:u}, heute:{sl:s}}); if (g === null) delete d[htPlus(HT, -1)]; else if (g) d[htPlus(HT, -1)] = {sl:g}; return a.w.hgStufe(d, HT).w.sl.lv; };
  eq([lv(380, 350), lv(380, 351)], [1, 0], 'unter 6 Std. und 30 Min. unter üblich'); eq([lv(480, 359), lv(440, 360)], [1, 0], '6 Std. ist nicht unter 6 Std.');
  eq([lv(509, 419), lv(508, 419), lv(540, 420)], [1, 0, 0], 'unter 7 Std. und 90 Min. unter üblich'); eq([lv(480, 300), lv(480, 299)], [1, 2], 'unter 5 Std.'); eq(lv(320, 299), 0, 'kurz, aber üblich');
  eq([lv(480, 350, 350), lv(480, 350, 400), lv(480, 350, null)], [2, 1, 1], 'Vornacht auch auffällig; fehlt sie, zählt sie nicht'); eq(lv(480, 450, 290), 0, 'nur die Vornacht'); a.noErrors();
});

test('HFV: 7-Tage-Schnitt genau an −0,5 SD, −1 SD und +1 SD, 3 und 4 Nächte, heute Pflicht, Tapering', async () => {
  const a = await boot({now:aeThu}), f = (d, l) => a.w.hgStufe(d, HT, l).w.hv;
  /* 29 Nächte, 14× v·r, 14× v/r, 1× v: Mittel ln v, SD genau ln r */
  const B = (v, r) => i => ({sl:480, hv:i === 36 ? v : i % 2 ? v * r : v / r}), T = (v, r, h) => htTage({n:29, b:B(v, r), w:{hv:h}});
  const x = f(T(40, 4, 40)); eq([x.m, x.lo, x.hi, x.n, x.ns, x.s], [40, 20, 160, 29, 7, 40]);
  eq([f(T(40, 4, 20)).lv, f(T(40, 4, 19.9)).lv], [0, 1], 'genau −0,5 SD ist nicht darunter'); eq([f(T(40, 4, 10)).lv, f(T(40, 4, 9.9)).lv], [1, 2], 'genau −1 SD ist noch leicht');
  eq([f(T(40, 4, 160)).hoch, f(T(40, 4, 161)).hoch], [false, true], 'über +1 SD'); eq(f(T(40, 4, 161)).lv, 0, 'nie auffällig');
  const nur = n => { const d = htTage({w:{hv:50}}); for (let i = n; i <= 6; i++) delete d[htPlus(HT, -i)].hv; return f(d); }; eq([nur(3).lv, nur(3).ns, nur(4).lv, nur(4).ns], [null, 3, 2, 4], '3 und 4 Nächte');
  eq(f(htTage({w:{hv:50}, heute:{hv:null}})).lv, null, 'ohne heutigen Wert'); eq(f(htTage({n:13, w:{hv:50}})).lv, null, '13 Nächte'); eq(f(htTage({n:14, w:{hv:50}})).lv, 2, '14 Nächte');
  const t = f(htTage({w:{hv:50}}), {taper:true}); eq([t.lv, t.hoch, t.s], [null, false, 50], 'Tapering: nur Wert'); a.noErrors();
});

test('Ruhepuls: ab +5 deutlich, ab +10 Krankheitsfrage, gerundetes Mittel, Tagesminimum gilt als fehlend', async () => {
  const a = await boot({now:aeThu}), f = (b, r, x) => a.w.hgStufe(htTage({b:{sl:480, rh:b}, heute:{rh:r, ...(x || {})}}), HT);
  eq([54, 55].map(r => f(50, r).w.rh.lv), [0, 2]); eq([59, 60].map(r => f(50, r).kf), [false, true]); eq([55, 56].map(r => f(50.5, r).w.rh.lv), [0, 2], 'Mittel 50,5 gerundet 51');
  const m = f(50, 60, {rm:1}); eq([m.w.rh.v, m.w.rh.rm, m.w.rh.lv, m.st], [null, true, null, null], 'Tagesminimum'); eq(f(50, 60, {sl:null}).w.rh.lv, null, 'ohne Schlaf von heute'); a.noErrors();
});

/* ---------- Stufentabelle, eine Prüfung je Zeile ---------- */
const htZeile = (n, t, fn) => test(`Stufe, Zeile ${n}: ${t}`, async () => { const a = await boot({now:aeThu}); await fn((o, l) => htSt(a, o, l), a); a.noErrors(); });
htZeile(1, 'krank, erkältet, Schmerzen gehen vor allem', f => { ['krank', 'erkaeltet', 'schmerzen'].forEach(ill => eq(htKurz(f({}, {ill, event:true, fit:true})), [1, 'erholung', ill])); eq(f({heute:{rh:70}}, {ill:'krank'}).kf, false, 'keine Krankheitsfrage'); eq(f({n:0}, {ill:'krank'}).g, 'krank', 'auch ohne Werte'); });
htZeile(2, 'Eventtag und Wettkampf nur Werte', f => { const r = f({heute:{...HT_SLD, ...HT_RH}}, {event:true, feel:'heavy'}); eq(htKurz(r), [2, null, 'event']); eq(r.w.sl.v, 290, 'Werte da'); });
htZeile(3, 'nicht auswertbar, mit Grund', f => {
  eq(htKurz(f({heute:{sl:null, hv:null, rh:null}})), [3, null, 'nacht']); eq(htKurz(f({heute:{sl:null}}, {feel:'heavy'})), [3, null, 'wenige'], 'Schlaf ist Pflicht'); eq(htKurz(f({heute:{hv:null, rh:null}})), [3, null, 'wenige'], '1 von 3 Werten');
  const r = f({n:13}); eq([...htKurz(r), r.nb], [3, null, 'aufbau', 13]); eq(f({n:14}).st, 'bereit', '14 Nächte'); const q = f({b:i => ({sl:480, ...(i < 18 ? {rh:50} : {}), ...(i < 14 ? {hv:60} : {})})}); eq([q.g, q.nb], ['aufbau', 10], 'Schlaf bereit, Ruhepuls und HFV noch nicht');
  eq(f({heute:{hv:null}}).st, 'bereit', '2 von 3 reichen'); eq(f({heute:{rh:null}}).st, 'bereit'); eq(htKurz(f({heute:{rh:null}}, {taper:true})), [3, null, 'wenige'], 'Tapering ohne Ruhepuls'); });
htZeile(4, 'mindestens zwei Werte auffällig', f => { const r = f({heute:{...HT_SL, ...HT_RH}}, {fit:true}); eq(htKurz(r), [4, 'erholung', 'mehrere']); eq([r.n, r.auf, r.wert, r.kf], [2, ['sl', 'rh'], null, false]); const d = f({w:HT_HVL, heute:{...HT_SL, ...HT_RH}}); eq([d.n, d.kf], [3, true], 'alle drei: Krankheitsfrage'); });
htZeile(5, 'platt, oder müde und ein Wert auffällig', f => { eq(htKurz(f({}, {feel:'heavy'})), [5, 'erholung', 'platt']); const r = f({heute:HT_SL}, {feel:'tired'}); eq([...htKurz(r), r.wert], [5, 'erholung', 'muedeWert', 'sl'], 'auch nur leicht auffällig'); });
htZeile(6, 'müde, oder bis 2 Tage nach Krankheit', f => { eq(htKurz(f({}, {feel:'tired'})), [6, 'ruhig', 'muede']); eq(htKurz(f({}, {kWar:true, fit:true})), [6, 'ruhig', 'krankWar']); const r = f({b:{sl:480, hv:60, rh:50}, w:{hv:70}}, {feel:'tired'}); eq([r.g, r.hoch], ['muede', true], 'hohe HFV heißt nicht erholt'); eq(f({w:{hv:70}}).hoch, false, 'nur bei müde oder platt'); });
htZeile(7, 'ein Wert deutlich auffällig und nicht fit', f => { eq([HT_SLD, HT_RH].map(heute => { const r = f({heute}); return [...htKurz(r), r.wert]; }), [[7, 'ruhig', 'wert', 'sl'], [7, 'ruhig', 'wert', 'rh']]); const r = f({w:HT_HVD}); eq([...htKurz(r), r.wert], [7, 'ruhig', 'wert', 'hv']); });
htZeile(8, 'sonst bereit, bei einem auffälligen Wert mit Hinweis', f => { eq(htKurz(f({})), [8, 'bereit', 'ok']); eq(htKurz(f({heute:HT_SL})), [8, 'bereit', 'schlafLeicht']); eq(htKurz(f({w:HT_HVL})), [8, 'bereit', 'hfvLeicht']);
  const r = f({heute:{rh:60}}, {fit:true}); eq([...htKurz(r), r.wert, r.kf], [8, 'bereit', 'fitWert', 'rh', true], 'fit: Krankheitsfrage trotzdem'); eq(f({w:{hv:90}}).g, 'ok', 'hohe HFV wird nicht besonders gewertet'); eq(htKurz(f({w:HT_HVD}, {taper:true})), [8, 'bereit', 'ok'], 'HFV zählt im Tapering nicht'); });

/* ---------- Heute: Lage aus dem Plan ---------- */
const htSetz = (a, o) => { a.$(`S.hgOk = {at:Date.now(), v:1}; S.hg = {v:1, last:Date.now(), d:${JSON.stringify(htTage(o))}}`); };
test('Heute: Krankheit, Befinden (ohne Coach-Änderung), Eventtag, Tapering und „fit“ kommen aus dem Plan; nach der Einheit eingefroren', async () => {
  const a = await aeApp(), g = () => a.$('(() => { const r = hgHeute(); return r && [r.z, r.g, r.fest]; })()'); htSetz(a); eq(g(), [8, 'ok', false]); a.$('delete S.hgOk'); eq(g(), null, 'ohne Zustimmung nichts'); htSetz(a);
  const x0 = a.$('JSON.stringify(S.plan[3])'), zur = () => a.$(`S.plan[3] = ${x0}; S.p.subs = []; delete S.coach.inj; delete S.coach.fit; delete S.coach.well`);
  a.$("S.plan[3].feel = 'heavy'"); eq(g(), [5, 'platt', false]); a.$("S.plan[3].coSrc = 1"); eq(g(), [8, 'ok', false], 'vom Coach gesetzt zählt nicht'); zur(); a.$("S.plan[3].feel = 'tired'"); eq(g(), [6, 'muede', false]); zur();
  a.$("S.plan[3].feel = 'sick'"); eq(g(), [1, 'krank', false]); zur(); a.$("S.plan[2].feel = 'neck'"); eq(g(), [1, 'erkaeltet', false]); a.$('S.coach.well = iso(0)'); eq(g(), [6, 'krankWar', false], 'gesund gemeldet, 1 Tag her'); a.$('delete S.plan[2].feel'); zur();
  a.$('S.coach.inj = {last:iso(-3)}'); eq(g(), [1, 'schmerzen', false]); zur(); a.$("S.p.subs = [{id:'k1', name:'K', date:iso(0), prio:'B'}]"); eq(g(), [2, 'event', false]); zur(); a.$("S.plan[3].t = 'race'"); eq(g(), [2, 'event', false]); zur(); a.$("S.plan[3].n = 'Aktivierung vor dem Event'"); eq(g(), [8, 'ok', false], 'Aktivierung ist kein Eventtag'); zur();
  htSetz(a, {w:HT_HVD}); eq(g(), [7, 'wert', false]); a.$('window.__ph = phases; phases = p => window.__ph(p).map(q => ({...q, key:"taper"}))'); eq(g(), [8, 'ok', false], 'Tapering'); a.$('phases = window.__ph');
  a.$('S.coach.fit = iso(0)'); eq(g(), [8, 'fitWert', false]); zur(); eq(g(), [7, 'wert', false]);
  a.$('S.done[3] = true; S.hg.d[iso(0)].rh = 70; save()'); eq(g(), [7, 'wert', true], 'erledigt: Stufe bleibt, auch mit neuen Werten'); const b = await boot({now:aeThu, store:a.store()}); eq(b.$('(() => { const r = hgHeute(); return [r.z, r.g, r.wert, r.fest, r.w.rh.v]; })()'), [7, 'wert', 'hv', true, 70], 'auch nach dem Neustart');
  b.$("S.plan[3].feel = 'sick'"); eq(b.$('hgHeute().g'), 'krank', 'Krankheit geht weiter vor'); a.$('delete S.done[3]'); eq(g(), [4, 'mehrere', false], 'nicht erledigt: neu gerechnet');
  eq([a.w.hgHat2(htTage(), HT), a.w.hgHat2({[htPlus(HT, -13)]:{sl:480, hv:60}}, HT), a.w.hgHat2({[htPlus(HT, -14)]:{sl:480, hv:60}, [HT]:{rh:50, rm:1, sl:480}}, HT)], [true, true, false], 'Karte nur mit Nacht in 14 Tagen'); a.noErrors(); b.noErrors();
});

/* ---------- Abruf ---------- */
/* Verbunden, Vermittler nachgebaut: __ruf zählt, __antw liefert */
const htNetz = async (o, now) => { const a = await aeApp(null, now); a.$(`localStorage.setItem('relentless.garmin.key', 'K1'); S.gm = {mode:'web', ok:true, last:new Date().toISOString()}; S.gmBed = {at:1, v:1}; window.__ruf = []; window.__antw = () => ({});
  gmWeb = async (t, i) => { __ruf.push([t, i.von, i.bis]); return await __antw(i); }; ${o || ''}; save()`); return a; };
const HT_OK = 'S.hgOk = {at:1, v:1}', htNacht = d => `({schlaf:[{d:'${d}', s:28800, e:'${d}T06:30:00.0'}], hfv:[{d:'${d}', v:60}], tage:[{d:'${d}', rh:50}], fehlt:[]})`;
test('Abruf: nie ohne Zustimmung, erst 90 Tage, dann ab Vortag, höchstens stündlich und nur bis die Nacht da ist', async () => {
  const a = await htNetz(); eq(await a.w.hgSync(), null); eq(a.w.hgAuto(0), false); await a.tick(30); eq(a.$('__ruf'), [], 'ohne S.hgOk kein Abruf'); eq(a.$('S.hg'), undefined);
  a.$("S.hgOk = {at:1, v:2}"); eq(a.w.hgAuto(0), false, 'unbekannte Zustimmung'); a.$("S.hgOk = 'ja'"); eq(await a.w.hgSync(), null);
  const b = await htNetz(); eq((await b.w.hgZustimmen()).ok, true, 'Zustimmung holt sofort'); eq(b.$('S.hgOk'), {at:aeThu, v:1}); eq(b.$('__ruf'), [['health', '2026-08-15', HT]], 'beim ersten Mal 90 Tage'); eq(b.w.hgFaellig(), false, 'gerade geholt');
  b.setNow(aeThu + 59 * 60e3); eq(b.w.hgFaellig(), false, 'noch keine Stunde'); b.setNow(aeThu + 60 * 60e3); eq(b.w.hgFaellig(), true, 'Nacht fehlt noch');
  b.$(`__antw = () => ${htNacht(HT)}`); eq(b.w.hgAuto(0), true); await until(b, () => b.$('__ruf.length') === 2 && !b.$('hgBusy')); eq(b.$('S.hg.d[iso(0)]'), {sl:480, hv:60, rh:50}); eq(b.$('__ruf[1][1]'), '2026-11-05', 'fehlende Nächte der letzten 7 Tage');
  const T = b.$('HG_TAG_MS'); eq(T, 15 * 60e3, 'Tagesabstand 15 Min. (Nutzerentscheidung)');
  b.setNow(aeThu + 36e5 + T - 60e3); eq(b.w.hgFaellig(), false, 'Nacht da, mit Uhr: vor Ablauf des Tagesabstands nicht'); b.setNow(aeThu + 36e5 + T); eq(b.w.hgFaellig(), true, 'Nacht da, mit Uhr: tagsüber nach dem Tagesabstand wieder (Tageswerte)');
  b.$('S.hg.tryAt = Date.now()'); eq(b.w.hgFaellig(), false, 'gerade geholt'); b.$('S.hg.tryAt = Date.now() - 2 * 36e5');
  b.$('S.hg.d[iso(0)].rm = 1'); eq(b.w.hgFaellig(), true, 'nur Tagesminimum'); b.$('delete S.hg.d[iso(0)].rm; delete S.hg.d[iso(0)].hv'); eq(b.w.hgOffen(b.$('S.hg')), false, 'Gerät ohne HFV: nicht darauf warten'); b.$('S.hg.d[iso(-1)] = {hv:60}'); eq(b.w.hgFaellig(), true, 'HFV sonst vorhanden');
  htSetz(b, {heute:{rh:55}}); eq(b.w.hgOffen(b.$('S.hg')), true, 'Ruhepuls auffällig: neu holen'); htSetz(b); eq(b.w.hgOffen(b.$('S.hg')), false);
  b.setNow(aeThu + 864e5); eq(b.w.hgFaellig(), true, 'neuer Tag'); eq(b.w.hgVon(), HT, 'Vortag immer neu'); b.setNow(aeThu + 5 * 864e5); ok(b.w.hgVon() <= HT, 'ab dem letzten Abruf'); b.setNow(aeThu + 200 * 864e5); eq(b.w.hgVon(), b.$('iso(-89)'), 'nie mehr als 90 Tage');
  b.$('S.gm = {}'); eq(b.w.hgAuto(0), false, 'nicht verbunden'); a.noErrors(); b.noErrors();
});

test('Abruf tagsüber: mit Uhr im Tagesabstand Tageswerte nachholen, ohne Uhr nicht; Kurve nach Neustart; nur ab gestern; Nachtwerte nach vollständigem Abruf fest', async () => {
  const tag = d => `{d:'${HT}', ${d}}`, antw = (sl, hv, rh, extra) => `({schlaf:[{d:'${HT}', s:${sl * 60}, e:'${HT}T06:30:00.0'}], hfv:[${hv ? `{d:'${HT}', v:${hv}}` : ''}], tage:[${tag(`rh:${rh}${extra || ''}`)}], fehlt:[]})`;
  /* ohne Uhr (kein st, sl, hv in 14 Tagen): nach vollständigem Abruf nicht erneut fällig */
  const o = await htNetz(HT_OK + "; S.hg = {v:1, last:Date.now() - 3 * 36e5, tryAt:Date.now() - 3 * 36e5, d:{[iso(0)]:{sp:4000}}}"); o.$('S.hg.d = {[iso(0)]:{sp:4000}}');
  eq(o.w.hgTagOffen(o.$('S.hg')), false, 'ohne Uhr: kein Nachholen'); o.$(`__antw = () => ({schlaf:[], hfv:[], tage:[${tag('sp:5000')}], fehlt:[]})`); await o.w.hgSync(); eq([o.w.hgTagOffen(o.$('S.hg')), o.$('S.hg.lz.n')], [false, 1], 'ohne Uhr: wie bisher (leerer Versuch zählt)');
  o.setNow(aeThu + 36e5); await o.w.hgSync(); o.setNow(aeThu + 36e5 + 2 * 36e5 - 60e3); eq(o.w.hgFaellig(), false, 'ohne Uhr: Rückstufung auf 2 Std. bleibt');
  /* mit Uhr: vollständiger Morgenabruf, später andere Nachtwerte – Nachtwerte und Einschätzung bleiben, Tageswerte neu */
  const a = await htNetz(HT_OK); htSetz(a); a.$('delete S.hg.d[iso(0)]; S.hg.d[iso(-7)] = {sl:480, hv:60, rh:50}; S.hg.last = Date.now() - 864e5; save()');
  a.$(`__antw = () => ${antw(480, 60, 50, ', st:20, sp:1000, bx:50')}`); await a.w.hgSync(); eq(stable(a.$('S.hg.d[iso(0)]')), stable({sl:480, hv:60, rh:50, st:20, sp:1000, bx:50})); const st0 = a.$('JSON.stringify(hgHeute())');
  const T = a.$('HG_TAG_MS'); eq(a.w.hgFaellig(), false, 'gerade geholt'); a.setNow(aeThu + T - 60e3); eq(a.w.hgFaellig(), false, 'Tagesabstand eingehalten'); a.setNow(aeThu + T); eq(a.w.hgFaellig(), true, 'nach dem Tagesabstand wieder'); eq(a.w.hgVon(), '2026-11-11', 'nur ab gestern');
  a.$(`__ruf = []; __antw = () => ${antw(300, 40, 70, ', st:35, sp:6000, bx:80')}`); ok(a.w.hgAuto(0)); await until(a, () => a.$('__ruf.length') === 1 && !a.$('hgBusy')); eq(a.$('__ruf[0]'), ['health', '2026-11-11', HT], 'Zeitraum ab gestern');
  eq(stable(a.$('S.hg.d[iso(0)]')), stable({sl:480, hv:60, rh:50, st:35, sp:6000, bx:80}), 'Nachtwerte fest, Tageswerte neu'); eq(a.$('JSON.stringify(hgHeute())'), st0, 'Einschätzung unverändert'); eq(a.$('S.hg.lz'), undefined, 'keine Rückstufung');
  for (let i = 2; i <= 5; i++) { a.setNow(aeThu + i * T); ok(a.w.hgFaellig(), `Tagesabruf ${i}: Abstand bleibt beim Tagesabstand`); await a.w.hgSync(); eq(a.$('S.hg.lz'), undefined); }
  /* unvollständiger Morgenabruf (nur Tagesminimum): später überschrieben */
  const b = await htNetz(HT_OK); htSetz(b); b.$('delete S.hg.d[iso(0)]; S.hg.last = Date.now() - 864e5; save()');
  b.$(`__antw = () => ({schlaf:[], hfv:[{d:'${HT}', v:60}], tage:[${tag('rh:44, rm:1, st:20')}], fehlt:[]})`); await b.w.hgSync(); ok(b.$('S.hg.d[iso(0)].sl == null && S.hg.d[iso(0)].rh == null'), 'unvollständig');
  b.setNow(aeThu + 36e5); b.$(`__antw = () => ${antw(470, 62, 51)}`); await b.w.hgSync(); eq([b.$('S.hg.d[iso(0)].sl'), b.$('S.hg.d[iso(0)].hv'), b.$('S.hg.d[iso(0)].rh')], [470, 62, 51], 'später überschrieben');
  /* Kurve der Body Battery liegt nur im Arbeitsspeicher: nach einem Neustart (Kurve fehlt) mit Uhr wieder fällig und wieder geholt */
  const c = await htNetz(HT_OK); htSetz(c); c.$("S.hg.last = Date.now(); S.hg.tryAt = Date.now() - HG_TAG_MS; hgKurve = null; save()"); ok(c.w.hgFaellig(), 'Kurve fehlt nach Neustart: fällig');
  c.$(`__antw = () => ({...${antw(480, 60, 50)}, kurve:[[Date.now() - 36e5, 60], [Date.now(), 55]]})`); await c.w.hgSync(); eq(c.$('hgKurve.p.length'), 2, 'Kurve wieder da');
  c.setNow(aeThu + c.$('HG_TAG_MS') / 2); eq(c.w.hgFaellig(), false, 'auch dann Tagesabstand');
  /* deutlich auffälliger Ruhepuls am Morgen (60 bei üblich 50) ist nicht fest: Garmins Korrektur auf 51 wird übernommen, Einschätzung normalisiert sich */
  const e = await htNetz(HT_OK); e.$(`S.hg = {v:1, last:Date.now() - 864e5, d:{}}; for (let i = 1; i <= 40; i++) S.hg.d[iso(-i)] = {sl:480, hv:60, rh:50, st:25}; window.__rh = 60;
    __antw = () => ({schlaf:[{d:iso(0), s:28800, e:iso(0) + 'T06:30:00.0'}], hfv:[{d:iso(0), v:60}], tage:[{d:iso(0), rh:__rh, st:30, sp:800}], fehlt:[]}); save()`);
  await e.w.hgSync(); eq([e.$('S.hg.d[iso(0)].rh'), e.$('hgStufe(S.hg.d, iso(0)).w.rh.lv'), e.$('S.hg.lz.n')], [60, 2, 1], 'auffällig, noch offen');
  e.$('__rh = 51'); e.setNow(aeThu + 36e5 - 60e3); eq(e.w.hgFaellig(), false, 'offen: Abstand 1 Std. wie bisher'); e.setNow(aeThu + 36e5); ok(e.w.hgFaellig()); await e.w.hgSync();
  eq([e.$('S.hg.d[iso(0)].rh'), e.$('hgStufe(S.hg.d, iso(0)).w.rh.lv'), e.$('S.hg.lz')], [51, 0, undefined], 'Korrektur übernommen, Einschätzung normal, keine Rückstufung');
  e.$('__rh = 58'); e.setNow(aeThu + 36e5 + e.$('HG_TAG_MS')); ok(e.w.hgFaellig(), 'danach im Tagesabstand'); await e.w.hgSync(); eq(e.$('S.hg.d[iso(0)].rh'), 51, 'jetzt fest');
  /* Schlafwert und Schlafbedarf gehören zur Nacht: bleiben fest */
  e.$(`S.hg.d[iso(0)].ss = 80; S.hg.d[iso(0)].sb = 480; __antw = () => ({schlaf:[{d:iso(0), s:20000, e:iso(0) + 'T06:30:00.0', ss:50, sb:500}], hfv:[], tage:[{d:iso(0), rh:55, st:40}], fehlt:[]})`); e.setNow(aeThu + 36e5 + 2 * e.$('HG_TAG_MS')); await e.w.hgSync();
  eq([e.$('S.hg.d[iso(0)].ss'), e.$('S.hg.d[iso(0)].sb'), e.$('S.hg.d[iso(0)].st')], [80, 480, 40], 'ss und sb fest, Stress neu');
  e.noErrors();
  o.noErrors(); a.noErrors(); b.noErrors(); c.noErrors();
});

test('Abruf: Teilausfall und Fehler behalten alte Werte, Lücke wird nachgeholt, gleichzeitige Abrufe und Trennen während des Abrufs', async () => {
  const a = await htNetz(HT_OK); a.$(`__antw = () => ({...${htNacht(HT)}, hfv:[], fehlt:['hfv']})`); eq((await a.w.hgSync()).fehlt, ['hfv']); eq(a.$('S.hg.lu'), '2026-08-15'); a.setNow(aeThu + 36e5); eq(a.w.hgFaellig(), true); eq(a.w.hgVon(), '2026-08-15', 'gescheiterter Teil ab demselben Tag');
  a.$(`__antw = () => ({hfv:[{d:'${HT}', v:60}], fehlt:['vo2']})`); await a.w.hgSync(); eq(a.$('S.hg.lu'), undefined, 'VO2max ist kein Nachtwert'); eq(stable(a.$('S.hg.d[iso(0)]')), stable({sl:480, hv:60, rh:50}), 'alte Werte bleiben stehen');
  const vor = a.$('JSON.stringify(S.hg.d)'); a.setNow(aeThu + 2 * 36e5); a.$("__antw = () => { throw new GmErr('auth', 'x'); }"); eq(await a.w.hgSync(), {ok:false, code:'auth'}); eq(a.$('JSON.stringify(S.hg.d)'), vor); eq(a.$('S.hg.tryAt'), aeThu + 2 * 36e5, 'auch ein Fehlversuch zählt für die Stunde'); eq(a.$('S.hg.last'), aeThu + 36e5); eq(a.$('gmMode()'), 'web', 'Verbindung bleibt');
  a.$(`__ruf = []; __antw = () => new Promise(r => { window.__los = () => r(${htNacht(HT)}); })`); const p = a.w.hgSync(); eq(await a.w.hgSync(), null, 'läuft schon'); eq(a.$('__ruf.length'), 1);
  a.w.gmWipe(); a.w.__los(); eq(await p, null); eq(a.$('[S.hg, S.hgOk, hgBusy]'), [undefined, undefined, false], 'nach dem Trennen schreibt der Abruf nichts'); ok(!/"hg/.test(a.store()[a.$('K')]), 'auch nicht im Speicher'); a.noErrors();
});

test('Abruf über /api/garmin: Schlüssel nur in der Kopfzeile, Zeitraum im Körper, 401 wird Anmeldefehler', async () => {
  const a = await aeApp(); a.$(`localStorage.setItem('relentless.garmin.key', 'K1'); S.gm = {mode:'web', ok:true}; S.gmBed = {at:1, v:1}; ${HT_OK}; window.__f = []; window.__r = () => new Response(JSON.stringify(${htNacht(HT)})); window.fetch = async (u, o) => { if (u !== '/api/garmin') throw new Error('anders'); __f.push(o); return __r(); }`);
  eq((await a.w.hgSync()).ok, true); eq(a.$('JSON.parse(__f[0].body)'), {von:'2026-08-15', bis:HT, action:'health'}); eq(a.$("__f[0].headers['x-garmin-key']"), 'K1'); ok(!/K1/.test(a.$('__f[0].body'))); eq(a.$('S.hg.d[iso(0)].sl'), 480);
  a.$("__r = () => new Response('{\"error\":\"auth\"}', {status:401})"); eq(await a.w.hgSync(), {ok:false, code:'auth'}); a.noErrors();
});

/* ---------- Speicher ---------- */
test('Speicher: höchstens 365 Tage, voller Speicher ohne Datenverlust, beschädigte Daten werden gesäubert', async () => {
  const a = await htNetz(HT_OK), d = {}; for (let i = 0; i < 400; i++) d[htPlus(HT, -i)] = {sl:480, hv:60, rh:50}; const k = a.w.hgKurz(d, HT), ks = Object.keys(k); eq([ks.length, ks[0], ks[364]], [365, '2025-11-13', HT]);
  ok(JSON.stringify(Object.fromEntries(Object.keys(k).map(x => [x, {sl:480, hv:60, rh:50, st:30, bx:90, bn:20, re:14.2, ox:96, sp:10000, kg:74.5, vo:52.3}]))).length < 50000, 'ein Jahr unter 50 kB');
  /* Platz reicht für den alten, nicht für den neuen Stand */
  htSetz(a); a.$('S.hg.last = 5; save()'); const alt = stable(a.$('S.hg.d')), plan = a.$('JSON.stringify(S.plan)');
  a.$(`window.__max = localStorage.getItem(K).length + 1000; window.__si = localStorage.setItem; localStorage.setItem = (k, v) => { if (k === K && v.length > __max) { const e = new Error('voll'); e.name = 'QuotaExceededError'; throw e; } __si.call(localStorage, k, v); };
    __antw = i => ({tage:Array.from({length:89}, (_, n) => ({d:iso(-n), rh:51, st:30, sp:9000})), fehlt:[]})`);
  eq(await a.w.hgSync(), {ok:false, code:'voll'}); eq(stable(a.$('S.hg.d')), alt, 'alter Stand'); eq(a.$('storeErr'), false, 'danach wieder speicherbar'); a.$("S.pname = 'Neu'; save()"); const s = JSON.parse(a.store()[a.$('K')]); eq([s.pname, JSON.stringify(s.plan) === plan, Object.keys(s.hg.d).length], ['Neu', true, Object.keys(JSON.parse(alt)).length], 'Plan und Werte gespeichert');
  /* randvoll: nicht einmal der Zeitpunkt des Versuchs passt */
  const c = await htNetz(HT_OK); htSetz(c); c.$('S.hg.last = 5; S.rev = 50; localStorage.setItem(REVK, 50); save(); render = () => {}'); /* Revision zweistellig, sonst wächst der Stand von 9 auf 10 */ c.$(`window.__max = localStorage.getItem(K).length; window.__si = localStorage.setItem; localStorage.setItem = (k, v) => { if (k === K && v.length > __max) { const e = new Error('voll'); e.name = 'QuotaExceededError'; throw e; } __si.call(localStorage, k, v); }; __antw = () => ${htNacht(HT)}`);
  eq(await c.w.hgSync(), {ok:false, code:'voll'}); eq([c.$('storeErr'), c.$('S.hg.tryAt')], [false, undefined]);
  /* beschädigt */
  const st = a.store(), z = JSON.parse(st[a.$('K')]); z.hg = {v:1, last:'x', tryAt:-5, lu:'<b>', fa:'31', fz:{d:HT, st:'<i>', g:'ok', z:8}, d:{[HT]:{sl:'480', hv:9999, rh:50, rm:'ja', fremd:'<script>'}, 'x"y':{sl:400}, '2026-02-31':{sl:400}, '2026-11-01':{sl:'abc'}, '2026-11-02':null}}; st[a.$('K')] = JSON.stringify(z);
  const b = await boot({now:aeThu, store:st}); eq(stable(b.$('hgSt()')), stable({v:1, fa:31, d:{[HT]:{sl:480, rx:1}}})); /* rx: verworfener Ruhepuls (Tagesminimum), nur Merker */ ['"kaputt"', '[]', '5', '{d:[]}', '{d:{}}'].forEach(x => { b.$('S.hg = ' + x); eq(b.$('hgSt()'), {v:1, d:{}}); b.$('hgHeute()'); }); a.noErrors(); b.noErrors();
});

test('Sicherung: hin und zurück mit Werten und Zustimmung, alte Sicherung ohne Felder, nicht in den Plänen', async () => {
  const a = await aeApp(); htSetz(a, {heute:HT_SL}); a.$('S.hg.fa = 31; hgHeute(); save()'); const hg = a.$('JSON.stringify(S.hg)'); await a.w.exportPlans(); await a.tick(20);
  const txt = await a.w.__downloads.find(x => /\.json$/.test(x.name)).blob.text(), o = JSON.parse(txt); ok(!/"hg"|"hgOk"/.test(JSON.stringify(o.plans) + JSON.stringify(o.lib)), 'nicht in den Plänen'); ok(!/"hg/.test(JSON.stringify(a.$('S.gm || {}')) + JSON.stringify(a.$('S.mo || {}'))));
  const b = await boot({now:aeThu}); b.$(`bkWriteRaw({state:JSON.stringify(bkParse(${JSON.stringify(txt)}).state), lib:null, side:{}})`); const c = await boot({now:aeThu, store:b.store()}); eq(stable(c.$('hgSt()')), stable(JSON.parse(hg)), 'Werte gleich'); eq(c.$('S.hgOk'), {at:aeThu, v:1}); eq(c.$('hgHeute().g'), 'schlafLeicht'); eq(c.w.hgAuto(0), false, 'ohne Schlüssel kein Abruf'); c.page(null); ok(c.$('!!S.hg'), 'Werte bleiben ohne Schlüssel');
  delete o.state.hg; delete o.state.hgOk; const d = await boot({now:aeThu}); d.$(`bkWriteRaw({state:JSON.stringify(bkParse(${JSON.stringify(JSON.stringify(o))}).state), lib:null, side:{}})`); const e = await boot({now:aeThu, store:d.store()}); e.page(null); eq(e.$('[hgOk(), hgHeute(), hgSt().d, S.hg]'), [false, null, {}, undefined]); ok(e.$('!!S.p'), 'Plan geladen'); a.noErrors(); c.noErrors(); e.noErrors();
});

test('Trennen, Widerruf und „Alles zurücksetzen“ löschen Werte und Zustimmung', async () => {
  for (const wie of ['gmWipe()', 'gmOff()', 'hgWiderruf()', 'doReset()']) { const a = await htNetz(HT_OK); htSetz(a); a.$(`save(); ${wie}`); eq(a.$('[S.hg, S.hgOk]'), [undefined, undefined], wie); ok(!/"hg"|"hgOk"/.test(a.store()[a.$('K')]), wie + ': gespeicherter Stand'); eq(await a.w.hgSync(), null, wie + ': kein Abruf mehr'); a.noErrors(); }
});

/* ---------- Automatik ---------- */
test('Automatik (aeRun) und Coach-Paket sind ohne, mit normalen und mit extremen Garmin-Werten gleich (R4b, R6, R7, VL4, ein Überlastungszeichen)', async () => {
  const tief = "vzRows = () => ({rows:Array.from({length:70}, (_, k) => ({day:iso(k - 60), ctl:60, atl:95, tsb:-35}))}); S.p.exe = {'0-0':{x:{t:'thr'}, verdict:'under', at:Date.now() - 864e5, a:{day:iso(-1)}, msgs:[], acts:[]}}";
  const F = {R4b:a => aeMo(a), R7:a => a.$("S.p.extra = {q:{day:iso(-1), id:'q', n:'Fahrt'}}"), VL4:a => a.$('S.coach.inj = {last:iso(-3), ok:iso(0)}'), R6:a => a.$(tief), ohne:() => {}};
  const X = {ohne:null, normal:{}, extrem:{w:{sl:130, hv:5, rh:119}, heute:{st:100, bx:5, bn:1}}};
  for (const f of Object.keys(F)) { const E = {}; for (const x of Object.keys(X)) { const a = await aeApp(); F[f](a); if (X[x]) { htSetz(a, X[x]); if (x === 'extrem') eq(a.$('hgHeute().n'), 3); }
      /* P2, Festlegung 2: außerhalb der Automatik zählen Handwerte an Garmin-Tagen nicht, deshalb hier so messen, wie aeRun rechnet */
      const pk = a.$('hgOhne(() => JSON.stringify(coPack()))'), id = a.$('hgOhne(() => coRule(coPack()).id)'), lief = a.$('aeRun()'); if (f === 'R6') { eq(a.$('hgOhne(() => ovlSignals().length)'), 1, 'in der Automatik genau ein Zeichen'); eq(a.$('ovlSignals().length'), x === 'extrem' ? 2 : 1, 'außerhalb zählt Garmin als ein Zeichen'); } eq(a.$('aeRun()'), false); E[x] = JSON.stringify([id, lief, pk, a.$('[S.plan, S.ae, S.log, S.done, S.coach]')]); if (f !== 'ohne') { eq(id, f, 'Regel'); eq(lief, true, f + ' greift'); } else eq(lief, false); a.noErrors(); }
    ok(E.normal === E.ohne, f + ': normal gleich ohne'); ok(E.extrem === E.ohne, f + ': extrem gleich ohne'); }
  const a = await aeApp(); htSetz(a, X.extrem); eq(a.$('hgOhne(() => hgHeute())'), null, 'abgeschirmt'); ok(a.$('hgHeute()'), 'danach wieder da'); a.$('try { hgOhne(() => { throw 1; }); } catch (e) {}'); ok(a.$('hgHeute()'), 'auch nach einem Fehler');
  a.$('window.__g = []; const __o = hgHeute; hgHeute = () => { const r = __o(); __g.push(r); return r; }; window.__cp = coPack; coPack = () => { hgHeute(); return __cp(); }; aeRun()'); ok(a.$('__g.length >= 1 && __g.every(x => x === null)'), 'in aeRun sieht keine Regel Garmin-Werte');
});

/* ---------- P2: Karte auf „Heute“, Vorschläge, Seite ---------- */
const htK = a => { a.$('navGo(null)'); const e = a.w.document.getElementById('fx-hgk'); return e ? e.innerText.replace(/\s+/g, ' ') : null; };
/* F62: Text für Vorleseprogramme (ohne aria-hidden: Grafik, sichtbare Kurznamen, Stern) */
const htVorl = e => { const c = e.cloneNode(true); c.querySelectorAll('[aria-hidden=true]').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').replace(/ ,/g, ',').trim(); };
const htKn = a => [...a.w.document.querySelectorAll('#fx-hgk button:not(.hg-kopf):not(#hg-wz)')].map(b => b.innerText.trim()).filter(t => t && t !== '›');
test('Karte: nur mit Zustimmung und Nachtwerten, je Stufe Wort, Symbol und Satz; Tipp öffnet die Seite', async () => {
  const a = await aeApp({on:false}); eq(htK(a), null, 'ohne Zustimmung keine Karte'); a.$('S.hgOk = {at:1, v:1}; S.hg = {v:1, d:{[iso(0)]:{rh:50}}}'); eq(htK(a), null, 'ohne Nacht keine Karte');
  htSetz(a); let t = htK(a); ok(/Bereit/.test(t) && /Deine Werte der Nacht sind unauffällig, der Plan passt\./.test(t), t); eq(htKn(a), [], 'Bereit: kein Knopf');
  ok(a.w.document.querySelector('#fx-hgk.hg-bereit .hg-ic svg'), 'Symbol zur Stufe');
  htSetz(a, {w:HT_HVD}); t = htK(a); ok(/Eher ruhig/.test(t) && /Heute ist deine HFV deutlich auffällig/.test(t), t); eq(htKn(a), ['Heute etwas leichter', 'Plan so lassen']); ok(a.w.document.querySelector('#fx-hgk.hg-ruhig') && a.w.document.querySelector('#hg-wz .hg-w.hg-k-hv.auf svg'), 'auffälliger Wert mit Symbol (F61: Ring in der Werte-Reihe #hg-wz, Einschätzung #fx-hgk getrennt)');
  htSetz(a, {w:{...HT_HVD, ...HT_RH}}); t = htK(a); ok(/Erholung zuerst/.test(t) && /Mehrere Werte der Nacht sind auffällig/.test(t), t); eq(htKn(a), ['Heute locker statt hart', 'Plan so lassen']);
  htSetz(a, {heute:{sl:null, hv:null, rh:null}}); t = htK(a); ok(/Keine Einschätzung/.test(t) && /Keine Werte von heute, deshalb keine Einschätzung\./.test(t), t); eq(htKn(a), []);
  htSetz(a, {n:5}); ok(/Normalbereich im Aufbau: 5 von 14 Nächten\. Die letzten 7 Nächte zählen noch nicht mit\./.test(htK(a)), 'Aufbau');
  htSetz(a, {heute:{sl:200, rh:62}}); t = htK(a); ok(/Fühlst du dich krank\?/.test(t), 'Krankheitsfrage'); a.w.hgKf(false); ok(!/Fühlst du dich krank/.test(htK(a)), 'beantwortet: Frage weg'); eq(a.$('S.hg.kq'), HT);
  [...a.w.document.querySelectorAll('#fx-hgk button')].forEach(b => ok(b.getBoundingClientRect().height >= 44, 'Tippfläche ' + b.innerText));
  a.w.document.querySelector('#fx-hgk .hg-kopf').click(); eq(a.$('pg'), 'shg', 'Tipp öffnet die Seite'); ok(a.w.document.getElementById('fx-hg'), 'Seite steht'); a.noErrors();
});
test('Karte: Widerspruch mit einer anderen Regel heißt „Nachtwerte unauffällig“, mit auffälligem Wert neutral „Heute lieber locker“; Wettkampftag zeigt nur Werte ohne Warnzeichen', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$("window.__g = hgGegen; hgGegen = () => 'gestern war schon hart'");
  let t = htK(a); ok(/Werte der Nacht unauffällig/.test(t) && !/Bereit/.test(t) && /Deine Werte der Nacht sind unauffällig, aber gestern war schon hart, deshalb heute lieber locker\./.test(t), t);
  htSetz(a, {heute:HT_SL}); t = htK(a); ok(!/Werte der Nacht unauffällig|Bereit/.test(t) && /Grund: gestern war schon hart\. Außerdem war dein Schlaf kürzer als üblich\./.test(t) && !/sind unauffällig, aber/.test(t) && (t.match(/Heute lieber locker/g) || []).length === 1, 'ein Wert auffällig: Grund ohne Doppelung, keine grüne Überschrift: ' + t);
  htSetz(a, {w:HT_HVL}); ok(/Grund: gestern war schon hart\. Außerdem liegt deine HFV etwas unter deinem Normalbereich\./.test(htK(a)), 'HFV'); a.$('S.coach = S.coach || {}; S.coach.fit = iso(0)'); htSetz(a, {heute:HT_RH}); t = htK(a); ok(/Grund: gestern war schon hart\.(?! Außerdem)/.test(t), 'sonst nur der Grund: ' + t); a.$('delete S.coach.fit'); htSetz(a, {heute:HT_SL}); htK(a);
  eq(a.w.document.getElementById('hg-stufe').textContent, 'Heute lieber locker'); ok(a.w.document.getElementById('fx-hgk').classList.contains('hg-none'), 'neutral, nicht grün'); eq(a.w.document.querySelector('#fx-hgk .hg-kopf').getAttribute('aria-label'), 'Gesundheitsdaten: Heute lieber locker. Öffnen', 'Vorleseprogramme hören die Stufe');
  a.$("navGo('state')"); ok(/Heute lieber locker/.test(a.w.document.getElementById('fx-sthg').textContent), 'Zeile unter Fortschritt sagt dasselbe'); a.$("goPg('shg')"); ok(/Grund: gestern war schon hart\. Außerdem war dein Schlaf kürzer als üblich\./.test(a.w.document.getElementById('fx-hg').textContent), 'Seite sagt dasselbe wie die Karte');
  a.$('hgGegen = window.__g'); a.$("S.p.subs = [{id:'k1', name:'K', date:iso(0), prio:'B'}]"); htSetz(a, {w:{...HT_HVD, ...HT_RH}}); t = htK(a);
  ok(/Am Eventtag zeigt die App nur die Werte\./.test(t) && !/kurze Nacht/.test(t) && !/Erholung zuerst|Eher ruhig|Bereit/.test(t), 'ohne kurzen Schlaf kein Satz zur kurzen Nacht: ' + t); eq(htKn(a), [], 'kein Vorschlag am Wettkampftag'); eq(a.w.document.getElementById('hg-stufe').textContent, 'Eventtag');
  /* F1: am Wettkampftag keine Warnzeichen, auf der Seite „am Eventtag nicht gewertet“ */
  const D = a.w.document; ok(D.getElementById('hg-wz'), 'Werte-Reihe da (F61: eigene Karte)'); eq(D.querySelectorAll('#fx-hgk .hg-w.auf, #hg-wz .hg-w.auf').length, 0, 'Karte und Werte-Reihe ohne Warnzeichen'); ok(!/auffällig/.test(D.getElementById('fx-hgk').textContent + D.getElementById('hg-wz').textContent), 'und ohne das Wort „auffällig“');
  a.$("navGo('state'); goPg('shg')"); eq([...D.querySelectorAll('#fx-hgkern .hg-st')].map(e => e.textContent.trim()), ['am Eventtag nicht gewertet', 'am Eventtag nicht gewertet', 'am Eventtag nicht gewertet']); eq(D.querySelectorAll('#fx-hgkern .hg-z.auf').length, 0, 'Seite ohne Warnzeichen'); eq(D.getElementById('hg-kfs'), null, 'keine Krankheitsfrage');
  /* F2: der Satz zur kurzen Nacht nur, wenn der Schlaf wirklich kurz war */
  htSetz(a, {heute:HT_SL}); t = htK(a); ok(/Eine kurze Nacht vor dem Rennen ist normal\./.test(t) && !/Am Eventtag zeigt/.test(t), 'kurzer Schlaf: ' + t); ok(D.getElementById('hg-wz')); eq(D.querySelectorAll('#fx-hgk .hg-w.auf, #hg-wz .hg-w.auf').length, 0);
  htSetz(a); ok(/Am Eventtag zeigt die App nur die Werte\./.test(htK(a)), 'alles unauffällig'); a.noErrors();
});
test('Karte: solange die Krankheitsfrage offen ist, kein Vorschlagsknopf; nach „Nein“ beide Knöpfe in einer Reihe; Seite blendet die Frage nach der Antwort aus', async () => {
  const a = await aeApp({on:false}), D = a.w.document; htSetz(a, {w:HT_HVL, heute:{...HT_SL, ...HT_RH}}); let t = htK(a); ok(/Fühlst du dich krank\?/.test(t), t); eq(htKn(a), ['Ja, Befinden eintragen', 'Nein'], 'nur die Frage');
  a.$("navGo('state'); goPg('shg')"); ok(D.getElementById('hg-kfs'), 'Seite zeigt die Frage'); htK(a); a.w.hgKf(false); eq(htKn(a), ['Heute locker statt hart', 'Plan so lassen'], 'nach „Nein“ der Vorschlag');
  const B = [...D.querySelectorAll('#fx-hgk .hg-kn button')].map(b => b.getBoundingClientRect()); ok(Math.abs(B[0].top - B[1].top) < 2, 'eine Reihe: ' + B.map(b => Math.round(b.top))); B.forEach(b => ok(b.height >= 44, 'Tippfläche'));
  a.$("navGo('state'); goPg('shg')"); eq(D.getElementById('hg-kfs'), null, 'Seite: Frage nach der Antwort weg'); a.noErrors();
});
test('Vorschlag: ändert den Plan nur nach Tipp, über die vorhandenen Wege mit coSrc, höchstens einmal am Tag, mit Rückgängig', async () => {
  const a = await aeApp({on:false}); htSetz(a, {w:HT_HVD}); htK(a); const x0 = a.$('JSON.stringify(S.plan[3])'); eq(a.$('S.plan[3].adapted'), undefined, 'ohne Tipp unverändert');
  a.w.hgTake('light'); eq(a.$('[S.plan[3].coSrc, S.plan[3].adapted, /leichter/.test(S.plan[3].n), S.plan[3].iv.reps, S.coach.act.r, S.hg.act.k]'), [1, true, true, 2, 'HG', 'light']); ok(a.$('!!bkUndo'), 'Rückgängig steht bereit');
  eq(htKn(a), [], 'danach kein Knopf mehr'); ok(/Eher ruhig/.test(htK(a)), 'die eigene Änderung hebt die Stufe nicht an'); a.w.hgTake('light'); eq(a.$('S.plan[3].iv.reps'), 2, 'zweiter Tipp ändert nichts');
  const b = await aeApp({on:false}); htSetz(b, {w:{...HT_HVD, ...HT_RH}}); htK(b); b.w.hgTake('light'); eq(b.$('S.plan[3].adapted'), undefined, 'fremder Knopf wirkt nicht'); b.w.hgTake('easy'); eq(b.$('[S.plan[3].n, S.plan[3].coSrc, S.plan[3].orig.n]'), ['Locker statt hart', 1, 'Sweet Spot 3×12']);
  const c = await aeApp({on:false}); htSetz(c, {w:HT_HVD}); htK(c); c.w.hgTake('keep'); eq(c.$('JSON.stringify(S.plan[3])'), x0, '„Plan so lassen“ ändert nichts'); eq(htKn(c), [], 'und der Vorschlag ist weg'); eq((await boot({now:aeThu, store:c.store()})).$('S.hg.act'), {d:HT, k:'keep'}, 'bleibt über den Neustart');
  const d = await aeApp({on:false}), vs = () => { htK(d); return d.$('(() => { const v = hgVorschlag(hgHeute()); return v && [v.kn, v.txt]; })()'); }, setz = s => d.$(`S.plan[3] = ${s}; delete S.done[3]`);
  htSetz(d, {w:{...HT_HVD, ...HT_RH}}); eq(vs(), ['easy', '']); setz("D('base', 'Grundlage Z2', 60, 56, 70, '90 U/min', 'x', 'y')"); eq(vs(), ['kurz', '']);
  d.w.hgTake('kurz'); eq(d.$('[S.plan[3].m, S.plan[3].coSrc, S.plan[3].orig.m, S.plan[3].feel]'), [45, 1, 60, undefined], 'Etwas kürzer: drei Viertel, kein Befinden gesetzt');
  const e = await aeApp({on:false}), ve = () => { htK(e); return e.$('(() => { const v = hgVorschlag(hgHeute()); return v && [v.kn, v.txt]; })()'); }, se = s => e.$(`S.plan[3] = ${s}`);
  htSetz(e, {w:{...HT_HVD, ...HT_RH}}); se("D('base', 'Grundlage Z2', 45, 56, 70, '90 U/min', 'x', 'y')"); eq(ve(), [null, ''], 'locker unter 60 Min.: nichts');
  se('{...REC}'); eq(ve(), [null, 'Auslassen ist in Ordnung.']); se('{...REST}'); eq(ve(), null, 'Ruhetag bleibt'); se(x0); e.$('S.done[3] = true'); eq(ve(), null, 'erledigt: kein Vorschlag'); e.$('delete S.done[3]');
  se(x0.replace('"t":"sst"', '"t":"test"')); eq(ve(), ['mvtest', '']); se(x0); e.$('S.plan[3].adapted = true'); eq(ve(), null, 'schon angepasst');
  htSetz(e, {w:HT_HVD}); se(x0); eq(ve(), ['light', '']); se("D('base', 'Grundlage Z2', 60, 56, 70, '90 U/min', 'x', 'y')"); eq(ve(), [null, 'Bleib heute wirklich locker.']); htSetz(e); eq(ve(), null, 'Bereit: nie ein Vorschlag');
  [a, b, c, d, e].forEach(q => q.noErrors());
});
test('Festlegung 2: mit Garmin-Einschätzung keine Vorschläge und keine Eingabe aus Handwerten; fehlt die Nacht, kommt das Feld wieder; Automatik unberührt', async () => {
  const a = await aeApp({on:false}); aeMo(a, {hr:58, sleep:'bad'}); a.$('S.moOn = true'); ok(/Erholung vielleicht/.test(a.w.morHint()), 'ohne Garmin wie bisher');
  htSetz(a); eq(a.w.morHint(), '', 'mit Garmin-Einschätzung kein Vorschlag aus Handwerten'); eq(a.w.hgErsetzt(), true); eq(a.w.hgOhne(() => a.w.hgErsetzt()), false, 'in der Automatik gelten die Handwerte');
  ok(a.$('coPack().morgen.n') === 0 && a.w.hgOhne(() => a.w.coPack().morgen.n) === 2, 'Coach-Paket: Handwerte nur in der Automatik');
  a.$('delete S.mo[iso(0)]'); eq(a.w.morHint(), '', 'Nacht da: keine Eingabekarte'); htSetz(a, {heute:{sl:null, hv:null, rh:null}}); eq(a.w.hgErsetzt(), false); ok(/moHr|Ruhepuls/.test(a.w.morHint()), 'Nacht fehlt: Eingabefeld wieder da');
  a.$('delete S.hgOk'); ok(/moHr|Ruhepuls/.test(a.w.morHint()), 'ohne Zustimmung wie bisher'); a.noErrors();
});
test('Überlastungszeichen: Garmin-Nachtwerte zählen statt der Handwerte, höchstens ein Zeichen, nicht in der Automatik', async () => {
  const a = await aeApp({on:false}), z = () => a.w.ovlSignals().filter(t => /Morgenwerte|Werte der Nacht/.test(t)); aeMo(a); a.$('for (let k = 0; k < 5; k++) S.mo[iso(-k)] = {hr:58, sleep:"bad"}');
  eq(z(), ['An 3 der letzten 5 Tage waren deine Morgenwerte auffällig.'], 'ohne Garmin: Handwerte'); htSetz(a); eq(z(), [], 'Garmin unauffällig: kein Zeichen, auch nicht aus Handwerten');
  eq(a.w.hgOhne(z), ['An 3 der letzten 5 Tage waren deine Morgenwerte auffällig.'], 'Automatik rechnet weiter mit Handwerten');
  htSetz(a, {w:{rh:55, sl:300}}); eq(z(), ['An 3 der letzten 5 Tage waren deine Werte der Nacht auffällig.'], 'Ruhepuls und Schlaf zusammen nur ein Zeichen'); eq(a.w.hgOvl(), true);
  htSetz(a, {w:{rh:55, rm:1}}); eq(a.w.hgOvl(), false, 'Tagesminimum zählt nie'); htSetz(a, {w:HT_HVD}); eq(a.w.hgOvl(), false, 'HFV allein ist kein Zeichen'); htSetz(a, {heute:HT_RH}); eq(a.w.hgOvl(), false, 'ein Tag reicht nicht');
  /* F5: weniger als 3 der letzten 5 Tage mit Garmin-Schlaf: Garmin zählt nicht, die Handwerte gelten */
  htSetz(a, {w:{rh:55}}); a.$('[-1, -2, -3].forEach(k => { delete S.hg.d[iso(k)].sl; })'); eq(a.w.hgOvl(), null, 'nur 2 von 5 Tagen mit Schlaf'); eq(z(), ['An 3 der letzten 5 Tage waren deine Morgenwerte auffällig.'], 'dann die Handwerte');
  htSetz(a, {w:{rh:55}}); a.$('[-1, -2].forEach(k => { delete S.hg.d[iso(k)].sl; })'); eq(a.w.hgOvl(), true, '3 von 5 Tagen mit Schlaf reichen'); eq(z(), ['An 3 der letzten 5 Tage waren deine Werte der Nacht auffällig.']); a.noErrors();
});
test('Seite: Zustimmung, leer, Werte, Verlauf 7/30/90, weitere Werte, Erklärung, Widerruf; auf Englisch vollständig', async () => {
  const a = await htNetz(), seite = () => { a.$("navGo('state')"); a.$("goPg('shg')"); return a.w.document.querySelector('#fx-hg').parentNode.textContent.replace(/\s+/g, ' '); };
  a.$("navGo('state')"); ok(/Gesundheitsdaten/.test(a.w.document.getElementById('fx-sthg').innerText), 'Zeile unter Fortschritt');
  let t = seite(); ['Garmin kann den Schlüssel sperren.', 'über den Vermittler dieser App bei Netlify', 'Dort werden sie nicht gespeichert.', 'in jeder Sicherungsdatei', 'entlastet die App nicht mehr automatisch aus Morgenwerten'].forEach(s => ok(t.includes(s), 'Hinweis vor der Zustimmung: ' + s));
  eq(a.$('__ruf'), [], 'Ansehen holt nichts'); a.$(`__antw = () => ${htNacht(HT)}`); a.w.document.getElementById('hgJaB').click(); await until(a, () => a.$('__ruf.length') === 1 && !a.$('hgBusy')); eq(a.$('S.hgOk.v'), 1);
  t = seite(); ok(/Normalbereich im Aufbau: 0 von 14 Nächten/.test(t), t.slice(0, 300)); ok(/Jetzt holen/.test(t)); a.$('__ruf = []'); a.w.hgHolen(); await until(a, () => a.$('__ruf.length') === 1 && !a.$('hgBusy')); ok(/Werte geholt\./.test(seite()), '„Jetzt holen“ meldet das Ergebnis');
  a.$('S.hg.d = {}; hgMsg = null'); t = seite(); ok(/Keine Werte der Nacht gefunden/.test(t) && /Garmin-Uhr, die du auch nachts trägst/.test(t) && !a.w.document.getElementById('fx-hgverl'), 'ohne Wearable-Daten: klarer Leerzustand, keine leeren Diagramme');
  htSetz(a, {w:{...HT_HVD, ...HT_RH}}); a.$('Object.keys(S.hg.d).forEach(k => Object.assign(S.hg.d[k], {st:30, bx:80, bn:20, re:14.2, ox:95, sp:8000, kg:72.4, vo:55})); S.hg.fa = 34');
  t = seite(); ['Erholung zuerst', 'deutlich auffällig', 'Normalbereich 59 bis 63 ms', 'Üblich: 50, auffällig ab 55', 'Schätzungen von Garmin, nur zur Ansicht. Sie zählen nicht in die Einschätzung.', 'Body Battery und Stress', 'Fitnessalter (Garmin)', 'kein Medizinprodukt', 'Zyklus, Alkohol, Hitze, Höhe und neue Medikamente', 'Manresa-Rocamora 2021', 'Wie wird das berechnet?'].forEach(s => ok(t.toLowerCase().includes(s.toLowerCase()), s));
  ok(a.text().includes('Das ist keine Diagnose und kein Medizinprodukt.') && !a.w.document.getElementById('hg-kd').closest('details'), 'Vorbehalt an der Stufe ohne Tippen sichtbar (#hg-kd)');
  ok(!/\bgesund\b/.test(t), 'kein „gesund“'); eq(a.w.document.querySelectorAll('#fx-hgverl svg.hg-ch').length, 3, 'Schlaf, HFV, Ruhepuls'); eq(a.w.document.querySelectorAll('#fx-hgschlaf svg.hg-ch, #fx-hgbb svg.hg-ch, #fx-hgakt svg.hg-ch').length, 6, 'Atmung, SpO2, Body Battery, Stress, Schritte, Gewicht aufklappbar, VO2max steht in der VO2max-Grafik');
  eq((t.match(/Schätzungen von Garmin, nur zur Ansicht\./g) || []).length, 3, 'Pflichtsatz in jedem Abschnitt'); ok(!/Garmins Schätzung|Beide Werte schätzt Garmin|Nur zur Ansicht, ohne Wertung/.test(t), 'alte Sätze weg, nichts doppelt');
  ['Atmung, Tagesmittel', 'Sauerstoffsättigung (SpO2), Tagesmittel', 'Band: Normalbereich für deinen 7-Tage-Schnitt, 59 bis 63 ms. Einzelne Nächte schwanken stärker.', 'Die Grenze beim Ruhepuls (+5 Schläge) ist ein Erfahrungswert, die 14 Nächte eine Annahme der App.', 'Schläge/Min.'].forEach(s => ok(t.includes(s), s));
  eq([...a.w.document.querySelectorAll('#fx-hgschlaf .hg-kv b, #fx-hgbb .hg-kv b, #fx-hgakt .hg-kv b')].map(e => e.textContent), ['14,2 Atemzüge/Min.', '95 %', '20 bis 80', '30', '8.000', '72,4 kg', '55', '34'], 'ganzzahlig, deutsche Schreibweise');
  ok(a.w.document.querySelector('#fx-hgverl svg.hg-ch .hg-ln7') && a.w.document.querySelectorAll('#fx-hgverl svg.hg-ch .hg-pale').length === 29 && a.w.document.getElementById('hg-cl-hv').previousElementSibling.querySelectorAll('.hg-bandl').length === 2, 'HFV: Schnitt als Linie, Nächte als Punkte, Band mit Rand');
  /* F58: Ruhepuls mit Band wie das Bogenstück (Mittel − 5 bis Mittel + 4), Schlaf ohne Band; jede Linie mit Wertschild */
  { const sv = k => a.w.document.getElementById('hg-cl-' + k).previousElementSibling; eq([sv('rh').querySelectorAll('.hg-band').length, sv('sl').querySelectorAll('.hg-band').length], [1, 0], 'Band nur bei HFV und Ruhepuls');
    ok(['sl', 'hv', 'rh'].every(k => sv(k).querySelector('.hg-chip') && sv(k).querySelector('.hg-chipt').textContent.length), 'Wertschild am letzten Wert'); eq(sv('hv').querySelector('.hg-chipt').textContent, '50 ms'); }
  ok(/SpO2.*\(%\), 30 Tage, \d+ Werte/.test(a.w.document.getElementById('hg-cl-ox').textContent) && /Normalbereich für den 7-Tage-Schnitt: 59 bis 63 ms/.test(a.w.document.getElementById('hg-cl-hv').textContent), 'Diagramme nennen Einheit und Normalbereich');
  ok(['fx-hgschlaf', 'fx-hgbb', 'fx-hgakt'].every(id => !a.w.document.getElementById(id).open), 'Abschnitte zugeklappt'); ok(!a.w.document.getElementById('fx-hgmehr') && !a.w.document.getElementById('fx-hggs'), 'alte Abschnitte aufgegangen'); ok(!a.w.document.querySelector('[id^="fx-hg"] img, [id^="fx-hg"] image'), 'keine Garmin-Grafiken');
  const pts = () => a.w.document.querySelectorAll('#fx-hgverl svg.hg-ch .hg-pale').length; eq(pts(), 29, 'ein Tag ohne Wert bleibt leer'); ok(a.w.document.getElementById('fx-hgverl').tagName === 'DETAILS' && !a.w.document.getElementById('fx-hgverl').open, 'Verlauf zugeklappt'); [...a.w.document.querySelectorAll('#fx-hgverl button')].find(b => /7 Tage/.test(b.textContent)).click(); eq(pts(), 7); a.$('hgRng = 90; render()'); eq(pts(), 37, 'nur vorhandene Tage');
  a.$('hgRng = 7; render()'); a.w.document.querySelectorAll('#fx-hgverl svg.hg-ch, #fx-hgschlaf svg.hg-ch, #fx-hgbb svg.hg-ch, #fx-hgakt svg.hg-ch').forEach(g => { const y = [...g.querySelectorAll('text[text-anchor=end]')].map(e => +e.getAttribute('y')).sort((p, q) => p - q); ok(y.length < 2 || y[1] - y[0] >= 16, 'Beschriftungen links überlappen nicht: ' + y); });
  eq(a.w.document.querySelectorAll('#fx-hgakt svg.hg-ch .hg-bar').length, 7, 'Schritte als Balken ab 0'); a.$('hgRng = 30; Object.keys(S.hg.d).filter(k => k !== iso(-1)).forEach(k => { delete S.hg.d[k].st; delete S.hg.d[k].bx; }); render()'); eq((a.w.document.getElementById('fx-hgbb').textContent.match(/Zu wenige Werte/g) || []).length, 1, '„Zu wenige Werte“ nur einmal');
  a.$('hgAuf = {s:true, b:true, a:true, v:true}; render()'); [...a.w.document.querySelectorAll('#fx-hg button, #fx-hgverl button, #fx-hgschlaf button, #fx-hgbb button, #fx-hgakt button, #fx-hgds button, summary')].forEach(b => ok(b.getBoundingClientRect().height >= 44, 'Tippfläche ' + b.innerText));
  a.w.__iMiss = new Map(); await a.en(); seite(); a.w.document.querySelectorAll('details').forEach(d => { d.open = true; }); a.$('hgWAsk = true; render()'); htK(a); eq([...a.w.__iMiss.keys()], [], 'englische Texte vollständig'); a.$('[2, 3].forEach(k => { S.hg.d[iso(-k)].rr = 1; delete S.hg.d[iso(-k)].sl; }); hgRng = 30'); seite(); await a.tick(60); { const lg = a.w.document.querySelector('#fx-hgverl').textContent.replace(/\s+/g, ' '); ok(/Band: your normal range, \d+ to \d+\. From \d+, resting HR counts as unusual\./.test(lg) && /Usual: \d+, notable from \d+\./.test(lg) && !/Ring|do not count|Hohle|Gestrichelt|threshold|Üblich|zählen/.test(lg), 'Ruhepuls-Legende ganz auf Englisch, Tage ohne Schlaf fehlen ganz: ' + lg.slice(-200)); } eq([...a.w.__iMiss.keys()], [], 'auch mit hohlen Punkten'); a.$('[2, 3].forEach(k => { delete S.hg.d[iso(-k)].rr; S.hg.d[iso(-k)].sl = 480; })'); eq([...a.w.document.querySelectorAll('#fx-hgschlaf .hg-kv b, #fx-hgakt .hg-kv b')].map(e => e.textContent).slice(0, 4), ['14.2 breaths/min', '95 %', '8,000', '72.4 kg'], 'englische Zahlenschreibweise'); a.w.setLang('de'); a.$('hgWAsk = false'); seite();
  a.w.document.getElementById('hgWB').click(); ok(a.$('!!S.hg'), 'erst nach Rückfrage'); await until(a, () => a.w.document.activeElement && a.w.document.activeElement.id === 'fx-hgwask'); ok(true, 'Fokus liegt auf der Rückfrage'); a.w.hgWNein(); await until(a, () => a.w.document.activeElement && a.w.document.activeElement.id === 'hgWB'); ok(true, 'nach „Abbrechen“ zurück auf dem Knopf'); a.w.document.getElementById('hgWB').click(); a.$('hgWeg2()'); eq(a.$('[S.hg, S.hgOk]'), [undefined, undefined], 'Widerruf löscht Zustimmung und Werte'); ok(/Bevor du zustimmst/.test(seite())); eq(htK(a), null); a.noErrors();
});
test('Speicher: angenommener Vorschlag und beantwortete Frage überleben Laden und Sicherung, Unsinn wird entfernt', async () => {
  const a = await aeApp({on:false}); eq(a.w.hgNorm({v:1, d:{}, act:{d:HT, k:'light', x:1}, kq:HT}), {v:1, d:{}, act:{d:HT, k:'light'}, kq:HT});
  eq(a.w.hgNorm({v:1, d:{}, act:{d:'x', k:'light'}, kq:5}), {v:1, d:{}}); eq(a.w.hgNorm({v:1, d:{}, act:{d:HT, k:'<b>'}}), {v:1, d:{}}); a.noErrors();
});

/* ---------- P3: Befunde der Code-Prüfung ---------- */
test('Schnappschüsse im Gerät: Widerruf löscht Werte und Zustimmung auch dort, Wiederherstellen bringt sie nie zurück, die Sicherungsdatei schon', async () => {
  const a = await aeApp({on:false}), bkPut = a.$('bkPut'), bkGet = a.$('bkGet'), bkDel = a.$('bkDel'); htSetz(a); a.$('S.hgKi = {at:1, v:1}; save()'); const mit = a.$('localStorage.getItem(K)'); ok(/"hgOk"/.test(mit) && /"hgKi"/.test(mit));
  const ohne = a.w.hgSnapState(mit), o = JSON.parse(ohne); eq([o.hg, o.hgOk, o.hgKi], [undefined, undefined, undefined], 'Felder entfernt'); eq(Object.keys(o).length, Object.keys(JSON.parse(mit)).length - 3, 'sonst nichts');
  eq(a.w.hgSnapState('kaputt'), 'kaputt'); eq(a.w.hgSnapState(ohne), ohne, 'ohne Felder unverändert');
  /* echter Schnappschuss in IndexedDB (eigener Schlüssel, am Ende gelöscht) */
  const k = 'snap:p:' + (9e15 + Math.floor(Math.random() * 1e6)), k2 = k + '1'; await bkPut(k, {at:1, kind:'pre', why:'Test', state:mit, lib:null, side:{}}); await bkPut(k2, {at:1, kind:'day', why:'Test', state:mit, lib:null, side:{}});
  try {
    a.w.hgWiderruf(); for (let i = 0; i < 100 && (/"hg/.test((await bkGet(k)).state) || /"hg/.test((await bkGet(k2)).state)); i++) await a.tick(20); const s = JSON.parse((await bkGet(k)).state); eq([s.hg, s.hgOk, s.hgKi], [undefined, undefined, undefined], 'Widerruf leert die Schnappschüsse'); ok(s.p && s.plan, 'Plan bleibt im Schnappschuss');
    /* Wiederherstellen eines Schnappschusses, der die Werte (noch) enthält: geschrieben wird ohne sie */
    await bkPut(k, {at:1, kind:'pre', why:'Test', state:mit, lib:null, side:{}});
    a.$('window.__wr = null; bkWriteRaw = r => { window.__wr = r; throw new Error("Test: kein Neuladen"); }; bkPre = async () => {}; elog = () => {}'); await a.w.bkRestore(k);
    const w = JSON.parse(a.$('__wr.state')); eq([w.hg, w.hgOk, w.hgKi], [undefined, undefined, undefined], 'widerrufene Zustimmung kommt nicht zurück'); ok(w.plan, 'der Rest schon');
    /* mit geltender Zustimmung bleibt der Stand von jetzt, nicht der des Schnappschusses */
    a.$("S.hgOk = {at:7, v:1}; S.hg = {v:1, d:{[iso(0)]:{sl:400}}}"); await a.w.bkRestore(k); const w2 = JSON.parse(a.$('__wr.state')); eq([w2.hgOk, w2.hg.d[HT], w2.hgKi], [{at:7, v:1}, {sl:400}, undefined], 'Stand von jetzt');
  } finally { await bkDel(k); await bkDel(k2); }
  /* Trennen leert ebenfalls */
  const b = await htNetz(HT_OK); htSetz(b); b.$('window.__sw = 0; const __s = hgSnapWeg; hgSnapWeg = async () => { window.__sw++; return __s(); }; gmOff()'); eq(b.$('[S.hg, S.hgOk, __sw]'), [undefined, undefined, 1], 'Trennen ruft das Leeren');
  /* selbst geladene Sicherungsdatei: bkParse lässt die Felder durch */
  const dat = a.w.bkParse(JSON.stringify({app:'relentless', v:4, exported:'2026-11-12T08:00:00Z', state:JSON.parse(mit), lib:{v:1, active:null, plans:{}}, side:{}, plans:[]})); ok(dat.state.hgOk && dat.state.hg && dat.state.hgKi, 'Sicherungsdatei bringt Werte und Zustimmung mit');
});
test('Abruf: unlesbare Antworten werfen nicht, der Versuch zählt; Abstand wächst nach leeren Versuchen; fehlender Teil wird höchstens dreimal nachgefordert', async () => {
  const a = await htNetz(HT_OK), L = j => a.w.hgLies(j, htPlus(HT, -5), HT);
  const mist = {schlaf:[{d:{}, s:{}, e:{}}, {d:[HT], s:28800}, [1], 'x', {d:HT, s:28800, e:{x:1}}], hfv:[{d:{a:1}, v:{}}, {d:HT, v:[60]}], tage:[{d:{}, rh:50}, {d:HT, rh:{}}], vo2:[{d:null}], gewicht:[{d:{}, v:{}}], alter:[{v:{}}], fehlt:[{}, ['x'], 5, 'hfv']};
  eq(L(mist), {d:{}, fa:null, ohne:1}, 'Objekte statt Datum oder Zahl: nichts übernommen, kein Fehler'); eq(L('x').d, {}); eq(L(null).d, {}); eq(L([1, 2]).d, {});
  a.$(`__antw = () => (${JSON.stringify(mist)})`); eq(await a.w.hgSync(), {ok:true, ohne:1, fehlt:['hfv']}); eq(a.$('S.hg.tryAt'), aeThu, 'Versuch gemerkt');
  a.$('window.__hl = hgLies; hgLies = () => { throw new TypeError("kaputt"); }; elog = () => {}; delete S.hg.tryAt'); eq(await a.w.hgSync(), {ok:false, code:'format'}, 'Fehler beim Lesen wird zur Meldung'); eq(a.$('S.hg.tryAt'), aeThu, 'tryAt trotzdem gesetzt'); eq(a.w.hgFaellig(), false, 'Stundengrenze gilt'); a.$('hgLies = window.__hl');
  /* Abstand 1, 2, 4 Std. solange die Nacht fehlt */
  const b = await htNetz(HT_OK), std = h => b.setNow(b.$('S.hg.tryAt') + h * 36e5 - 1000), f = () => b.w.hgFaellig(); await b.w.hgSync(); eq(b.$('S.hg.lz'), {d:HT, n:1});
  std(1); eq(f(), false); b.setNow(b.$('S.hg.tryAt') + 36e5); eq(f(), true, 'nach 1 Std.'); await b.w.hgSync(); eq(b.$('S.hg.lz.n'), 2); std(2); eq(f(), false, 'jetzt erst nach 2 Std.'); b.setNow(b.$('S.hg.tryAt') + 2 * 36e5); eq(f(), true);
  await b.w.hgSync(); std(4); eq(f(), false, 'dann 4 Std.'); b.setNow(b.$('S.hg.tryAt') + 4 * 36e5); eq(f(), true); await b.w.hgSync(); await b.w.hgSync(); std(4); eq(f(), false, 'nie mehr als 4 Std.'); b.setNow(b.$('S.hg.tryAt') + 4 * 36e5); eq(f(), true);
  b.$(`__antw = () => ${htNacht(HT)}`); await b.w.hgSync(); eq(b.$('S.hg.lz'), undefined, 'Nacht da: Zähler weg'); eq(b.$('hgNorm({v:1, d:{}, lz:{d:iso(0), n:3}, ln:2})'), {v:1, d:{}, lz:{d:HT, n:3}, ln:2}, 'Zähler überleben das Laden'); eq(b.$('hgNorm({v:1, d:{}, lz:{d:5, n:"x"}, ln:-1})'), {v:1, d:{}});
  /* dauerhaft gesperrter Teil */
  const c = await htNetz(HT_OK); c.$(`__antw = () => ({...${htNacht(HT)}, fehlt:['hfv']})`); const von = () => c.$('__ruf[__ruf.length - 1][1]');
  for (let i = 1; i <= 3; i++) { await c.w.hgSync(); eq(c.$('[S.hg.ln, S.hg.lu]'), [i, '2026-08-15'], 'Versuch ' + i); eq(c.w.hgVon(), '2026-08-15', 'noch einmal die 90 Tage'); }
  await c.w.hgSync(); eq(von(), '2026-08-15'); eq(c.$('[S.hg.ln, S.hg.lu]'), [4, undefined], 'nach drei Versuchen nicht mehr nachfordern'); ok(c.w.hgVon() >= htPlus(HT, -7), 'nur noch die letzten Tage: ' + c.w.hgVon());
  c.$(`__antw = () => ${htNacht(HT)}`); await c.w.hgSync(); eq(c.$('S.hg.ln'), undefined, 'kommt der Teil wieder, beginnt die Zählung neu'); [a, b, c].forEach(q => q.noErrors());
});

/* Lückenhafte Werte wie bei einer Uhr, die fast nur bei Fahrten getragen wird: einzelne Tage, Paare, lange Lücken, Ausreißer um 100 */
const HT_LUECKE = schlaf => { const d = {}, rh = {0:61, 1:63, 5:62, 12:60, 13:64, 14:62, 22:101, 30:63, 31:61, 41:99, 42:62, 55:60, 63:102, 64:63, 70:61, 78:62, 84:98, 86:60}, vo = [0, 3, 5, 9, 12, 13, 14, 20, 22, 27, 30, 31, 36, 41, 42, 48, 55, 60, 63, 64, 70, 78, 86];
  Object.keys(rh).forEach(i => { d[htPlus(HT, -i)] = {rh:rh[i], ...(schlaf && rh[i] < 90 ? {sl:430} : {})}; }); vo.forEach((i, j) => { const k = htPlus(HT, -i); d[k] = {...(d[k] || {}), vo:57 - Math.round(j / 4), kg:72 + Math.round(j / 4) / 10}; }); return d; };
const htLk = (a, schlaf, n) => { a.$(`S.hgOk = {at:Date.now(), v:1}; S.gmBed = {at:1, v:1}; S.hg = {v:1, last:Date.now(), d:${JSON.stringify(HT_LUECKE(schlaf))}}; hgRng = ${n}; hgAuf = {s:true, b:true, a:true, v:true}; navGo('state'); goPg('shg')`); const D = a.w.document, g = k => { const e = D.getElementById('hg-cl-' + k); return e && e.previousElementSibling; }; return {D, rh:g('rh'), kg:g('kg'), vo:g('vo'), lg:k => { const e = D.getElementById('hg-cl-' + k).nextElementSibling; return e && e.classList.contains('hg-lg') ? e.textContent.replace(/\s+/g, ' ') : ''; }}; };
test('Verlauf mit Lücken (F57): ohne Schlaf ist kein Ruhepuls zu sehen, auch nicht hohl oder als Dreieck; mit Schlaf nur die echten; Gewicht durchgehend; deutsch und englisch', async () => {
  const a = await aeApp({on:false}), yTop = g => +g.querySelector('text[text-anchor=end]').textContent, vt = (q, k) => q.D.getElementById('hg-cl-' + k).parentNode, sr = (q, k) => q.D.getElementById('hg-cl-' + k).textContent.replace(/\s+/g, ' ');
  /* a) wie bei einem Konto ohne Uhr: kein Schlaf, Garmins „Ruhepuls“ ist das Tagesminimum, oft aus einer Fahrt (um 100). Nichts davon erscheint */
  let q = htLk(a, false, 90); const sei = () => a.w.document.getElementById('app').textContent;
  eq(q.rh, null, 'kein Ruhepuls-Diagramm'); eq(q.D.getElementById('fx-hgverl'), null, 'keine leeren Diagramme der Kernwerte'); ok(!/Schläge\/Min\.|Werte an \d+ von 90|zählen nicht für die Einschätzung/.test(sei()), 'kein Ruhepuls, kein „Werte an n von m“, kein Hinweis auf nicht zählende Werte');
  eq(a.$('Object.values(S.hg.d).filter(x => x.rh != null).length'), 0, 'gespeicherte Altwerte beim Lesen ausgefiltert'); a.$('save()'); ok(!/"rh":/.test(a.store()[a.$('K')]), 'und beim Speichern entfernt');
  eq([q.kg.querySelectorAll('.hg-pt').length, q.kg.querySelectorAll('.hg-gap').length, q.kg.querySelectorAll('.hg-ln').length], [23, 0, 1], 'Gewicht: 23 Punkte, durchgehend verbunden'); eq(q.lg('kg'), '', 'Gewicht ohne Legende'); eq(vt(q, 'kg').querySelector('.hg-wenig'), null, '23 von 90 ist mehr als ein Viertel');
  eq([(q.kg.querySelector('.hg-ln').getAttribute('d').match(/M/g) || []).length, (q.kg.querySelector('.hg-ln').getAttribute('d').match(/C/g) || []).length], [1, 22], 'jeder Gewichtswert mit dem nächsten verbunden (eine glatte Linie, 22 Stücke)'); eq(q.vo, null, 'VO2max hat hier kein eigenes Diagramm mehr');
  ok(!/kein Medizinprodukt, keine Grenze/.test(sei()), 'ohne Atmung und SpO2 kein Satz dazu');
  /* b) mit Schlaf an den normalen Tagen: die vier Werte um 100 (ohne Schlaf) fehlen ganz, die 14 echten sind gefüllte Punkte */
  q = htLk(a, true, 90); eq([q.rh.querySelectorAll('.hg-dot.hg-pt').length, q.rh.querySelectorAll('.hg-rm').length, q.rh.querySelectorAll('.hg-kap').length], [14, 0, 0], '14 Punkte, nichts hohl, kein Dreieck'); ok(yTop(q.rh) <= 64, 'Achse: ' + yTop(q.rh));
  eq(vt(q, 'rh').querySelector('.hg-vor'), null); eq(q.lg('rh').trim(), 'Lücke', 'kurze Legende'); ok(/Gepunktete Verbindung: Tage ohne Wert/.test(vt(q, 'rh').querySelector('.infok').textContent), 'Satz hinter dem Info-Knopf'); ok(/90 Tage, 14 Werte\. Mittel: [\d,]+\. Kleinster Wert: 60\. Größter Wert: 64\./.test(sr(q, 'rh')) && !/zählen nicht/.test(sr(q, 'rh')), 'Vorlesetext: ' + sr(q, 'rh'));
  eq(a.$("hgStufe(S.hg.d, iso(0)).w.rh.v"), 61, 'Einschätzung unverändert'); eq(q.D.querySelector('#fx-hgverl .hg-kein').textContent, 'HFV: keine Werte. Garmin liefert sie nur, wenn du die Uhr nachts trägst.', 'nur HFV fehlt ganz');
  /* c) restingHeartRate von Garmin (rr) ohne Schlaf: erscheint nicht, auch nicht als Ring (Korrekturrunde 1, K1) */
  q = htLk(a, true, 90); a.$("S.hg.d[iso(-2)] = {rh:62, rr:1}; render()"); q = {...q, rh:a.w.document.getElementById('hg-cl-rh').previousElementSibling};
  eq([q.rh.querySelectorAll('.hg-rm').length, q.rh.querySelectorAll('.hg-pt').length], [0, 14], 'ohne Schlaf kein Ruhepuls, auch nicht hohl'); eq(q.lg('rh').trim(), 'Lücke');
  /* 30 und 7 Tage */
  q = htLk(a, true, 30); eq(q.rh.querySelectorAll('.hg-pt').length, 6); eq([...new Set([...q.rh.querySelectorAll('circle.hg-pt')].map(c => c.getAttribute('r')))], ['3']); q = htLk(a, true, 7); eq(q.rh.querySelectorAll('.hg-pt').length, 3); eq(vt(q, 'rh').querySelector('.hg-wenig'), null, '3 von 7 ist mehr als ein Viertel');
  /* Englisch */
  a.w.__iMiss = new Map(); await a.en(); q = htLk(a, true, 90); await a.tick(80); eq(q.lg('rh').trim(), 'gap'); ok(/Dotted connection: days without a value/.test(q.D.getElementById('hg-cl-rh').parentNode.querySelector('.infok').textContent), 'Satz hinter dem Info-Knopf, englisch'); q = htLk(a, false, 90); await a.tick(80); ok(/Health data|Wear|watch/.test(a.w.document.getElementById('app').textContent));
  eq([...a.w.__iMiss.keys()], [], 'englisch vollständig'); a.noErrors();
});
/* Schnappschüsse, eine Regel: bkRestore nimmt hg, hgOk, hgKi und gmBed immer vom Stand von jetzt, nur S.hg.act entfällt */
const HT_STUB = 'window.__bw = bkWriteRaw; window.__wr = null; bkWriteRaw = r => { window.__wr = r; throw new Error("Test: kein Neuladen"); }; bkPre = async () => {}; elog = () => {}';
test('Schnappschüsse, Matrix: hg, hgOk, hgKi und gmBed kommen beim Wiederherstellen immer vom Stand von jetzt, gleich ob der Schnappschuss sie hat', async () => {
  const a = await aeApp({on:false}), bkPut = a.$('bkPut'), bkDel = a.$('bkDel'); a.$('save()'); const basis = JSON.parse(a.w.hgSnapState(a.$('localStorage.getItem(K)')));
  ['hg', 'hgOk', 'hgKi', 'gmBed'].forEach(f => ok(!(f in basis), 'Basis ohne ' + f)); a.$(HT_STUB);
  const SN = {hg:{v:1, d:{[HT]:{sl:300}}, act:{d:HT, k:'light'}}, hgOk:{at:1, v:1}, hgKi:{at:2, v:1}, gmBed:{at:3, v:1}}, JE = {hg:{v:1, d:{[HT]:{sl:400}}}, hgOk:{at:11, v:1}, hgKi:{at:12, v:1}, gmBed:{at:13, v:1}};
  const k = 'snap:p:' + (9e15 + Math.floor(Math.random() * 1e6));
  try { for (const f of Object.keys(SN)) for (const imSnap of [true, false]) for (const jetzt of [true, false]) {
    await bkPut(k, {at:1, kind:'pre', why:'Test', state:JSON.stringify({...basis, ...(imSnap ? {[f]:SN[f]} : {})}), lib:null, side:{}});
    a.$(`['hg', 'hgOk', 'hgKi', 'gmBed'].forEach(q => { delete S[q]; }); ${jetzt ? `S.${f} = ${JSON.stringify(JE[f])}` : ''}`); await a.w.bkRestore(k);
    const w = JSON.parse(a.$('__wr.state')); eq(w[f], jetzt ? JE[f] : undefined, `${f}: im Schnappschuss ${imSnap}, jetzt ${jetzt}`); ok(w.plan && w.p, 'der Rest kommt aus dem Schnappschuss'); }
  } finally { await bkDel(k); } a.noErrors();
});
test('Schnappschüsse: KI-Zustimmung aus und dann Rückgängig bleibt aus; angenommener Vorschlag und Rückgängig: Plan zurück, act weg, Werte samt neuerer Tage bleiben, der Vorschlag erscheint wieder', async () => {
  const a = await aeApp({on:false}); htSetz(a, {w:HT_HVD}); a.$('S.hgKi = {at:5, v:1}; S.gmBed = {at:6, v:1}; S.hg.kq = iso(0); save()'); htK(a); a.w.hgTake('light'); ok(/Übernommen/.test(htK(a))); eq(a.$('S.hg.act'), {d:HT, k:'light'});
  const k = a.$('bkUndo.k'), bkGet = a.$('bkGet'); let app = a; for (let i = 0; i < 150 && !(await bkGet(k)); i++) await a.tick(20); ok(/"hgKi"/.test((await bkGet(k)).state), 'Schnappschuss hat die KI-Zustimmung noch');
  try {
    /* nach dem Schnappschuss: KI-Zustimmung aus, ein neuerer Tag kommt dazu */
    a.w.hgKiSet(false); a.$("S.hg.d['2026-11-13'] = {sl:433, hv:61, rh:50}; save()"); const n = a.$('Object.keys(S.hg.d).length');
    a.$(HT_STUB); await a.w.bkRestore(k); a.$('__bw(__wr)');
    const b = await boot({now:aeThu, store:a.store()}); app = b; eq(b.$("[S.plan[3].adapted, S.hg.act, S.hg.kq, S.hgOk.v, S.hgKi, S.gmBed.at, Object.keys(S.hg.d).length, S.hg.d['2026-11-13'].sl]"), [undefined, undefined, HT, 1, undefined, 6, n, 433], 'Plan zurück, act weg, Werte von jetzt, KI bleibt aus');
    ok(!/Übernommen/.test(htK(b))); eq(htKn(b), ['Heute etwas leichter', 'Plan so lassen'], 'Vorschlag ist wieder da'); b.w.hgTake('light'); eq(b.$('[S.plan[3].adapted, S.hg.act.k]'), [true, 'light'], 'und lässt sich wieder annehmen');
    /* auch ohne Schnappschuss: ein stehen gebliebenes act gilt nur, solange die Einheit markiert ist */
    b.$('delete S.plan[3].hgSrc'); eq(b.w.hgActHeute(), null); b.$("S.hg.act = {d:iso(0), k:'keep'}"); eq(b.w.hgActHeute().k, 'keep', '„Plan so lassen“ gilt weiter'); b.noErrors();
  } finally { await app.$('bkDel')(k); }
});
test('Schnappschüsse: „Alles zurücksetzen“ löscht die Gesundheitswerte auch dort, Rückgängig bringt sie nicht zurück, die Rückfrage sagt das; die Sicherungsdatei bringt alle vier Felder mit', async () => {
  const a = await aeApp({on:false}), bkGet = a.$('bkGet'), bkPut = a.$('bkPut'), bkDel = a.$('bkDel'), bkAll = a.$('bkAll'); htSetz(a, {w:HT_HVD}); a.$('S.hgKi = {at:3, v:1}; S.gmBed = {at:4, v:1}; save()'); const mit = a.$('localStorage.getItem(K)');
  const alt = 'snap:p:' + (9e15 + Math.floor(Math.random() * 1e6)); await bkPut(alt, {at:1, kind:'pre', why:'Test', state:mit, lib:null, side:{}}); let k = null;
  try {
    a.$("askReset = true; navGo('more'); goPg('settings')"); let t = a.w.document.body.textContent.replace(/\s+/g, ' '); if (!/Ja, alles löschen/.test(t)) { a.$("goPg('settingsAll')"); t = a.w.document.body.textContent.replace(/\s+/g, ' '); }
    ok(/Deine Gesundheitswerte aus Garmin werden dabei endgültig gelöscht, auch aus den automatischen Schnappschüssen\. „Rückgängig“ bringt sie nicht zurück\./.test(t), 'Rückfrage nennt es');
    a.w.__iMiss = new Map(); await a.en(); await a.tick(60); eq([...a.w.__iMiss.keys()], [], 'Rückfrage auf Englisch vollständig'); ok(/does not bring them back/.test(a.w.document.body.textContent), 'englisch'); a.w.setLang('de');
    a.w.doReset(); eq(a.$('[S.hg, S.hgOk, S.hgKi]'), [undefined, undefined, undefined], 'zurückgesetzt'); k = a.$('bkUndo.k'); for (let i = 0; i < 150 && !(await bkGet(k)); i++) await a.tick(20);
    for (let i = 0; i < 150 && /"hg/.test((await bkGet(alt)).state); i++) await a.tick(20);
    const snaps = (await bkAll()).filter(([q, v]) => String(q).startsWith('snap:') && v && typeof v.state === 'string'); ok(snaps.length >= 2, 'Schnappschüsse da'); snaps.forEach(([q, v]) => ok(!/"hg"|"hgOk"|"hgKi"/.test(v.state), 'kein Schnappschuss enthält hg: ' + q));
    ok(JSON.parse((await bkGet(k)).state).plan, 'Plan steht im Schnappschuss'); a.$(HT_STUB); await a.w.bkRestore(k); const w = JSON.parse(a.$('__wr.state')); eq([w.hg, w.hgOk, w.hgKi, !!w.plan], [undefined, undefined, undefined, true], 'Rückgängig bringt den Plan, aber keine Werte');
    eq(a.$("localStorage.getItem('relentless.hg.weg')"), null, 'keine Marke außerhalb von S');
  } finally { await bkDel(alt); if (k) await bkDel(k); }
  const dat = a.w.bkParse(JSON.stringify({app:'relentless', v:4, exported:'2026-11-12T08:00:00Z', state:JSON.parse(mit), lib:{v:1, active:null, plans:{}}, side:{}, plans:[]})); eq([!!dat.state.hg, dat.state.hgOk.v, dat.state.hgKi, dat.state.gmBed], [true, 1, {at:3, v:1}, {at:4, v:1}], 'Sicherungsdatei bringt alle vier Felder mit'); a.noErrors();
});
test('Vorschlag „Etwas kürzer“ und „Fitness-Check verschieben“: Notiz und Karte auf Englisch vollständig', async () => {
  const a = await aeApp({on:false}); htSetz(a, {w:{...HT_HVD, ...HT_RH}}); a.$("S.hg.kq = iso(0); const x = S.plan[3]; x.t = 'base'; x.n = 'Grundlage Z2'; x.m = 90; delete x.iv; save()"); htK(a); eq(htKn(a), ['Etwas kürzer', 'Plan so lassen']);
  a.w.__iMiss = new Map(); await a.en(); htK(a); a.w.hgTake('kurz'); ok(a.$('S.plan[3].m') < 90, 'gekürzt'); htK(a); a.$("navGo('plan')"); await a.tick(50); a.$("navGo(null)"); await a.tick(50);
  eq(a.$('S.log[0].title'), 'Donnerstag: etwas kürzer'); eq([a.w.trText(a.$('S.log[0].title')), /Your overnight values point to recovery today\. No need to make it up\./.test(a.w.trText(a.$('S.log[0].text')))], ['Thursday: a bit shorter', true], 'Notiz übersetzt');
  eq([...a.w.__iMiss.keys()], [], 'englische Texte vollständig'); a.noErrors();
});
test('KI-Coach: ohne Zustimmung geht nichts aus den Nachtwerten ins KI-Paket, auch nicht das Überlastungszeichen (dort zählen die Handwerte)', async () => {
  const z = a => JSON.parse(a.$("JSON.stringify(coPack()._i.ovl.filter(t => /Morgenwerte|Werte der Nacht/.test(t)))")), hand = "S.mo = {}; for (let k = 8; k <= 20; k++) S.mo[iso(-k)] = {hr:50}; for (let k = 0; k < 5; k++) S.mo[iso(-k)] = {hr:58, sleep:'bad'}";
  const M = 'An 3 der letzten 5 Tage waren deine Morgenwerte auffällig.', N = 'An 3 der letzten 5 Tage waren deine Werte der Nacht auffällig.';
  const o = await htKiApp(null, null); o.$(hand); eq(z(o), [M], 'ohne Garmin: Handwerte'); const P0 = o.$('JSON.stringify(coPack()._i.ovl)');
  const a = await htKiApp(null, {w:{rh:55, sl:300}}); a.$(hand); eq(a.w.hgOvl(), true); eq(a.$('JSON.stringify(coPack()._i.ovl)'), P0, 'KI an, ohne S.hgKi: Zeichen wie ohne Garmin-Werte');
  htSetz(a); eq(z(a), [M], 'unauffällige Nachtwerte verdecken die Handwerte dort nicht'); a.$('S.mo = {}'); htSetz(a, {w:{rh:55, sl:300}}); eq(z(a), [], 'auffällige Nachtwerte erzeugen dort kein Zeichen');
  a.w.hgKiSet(true); eq(z(a), [N], 'mit Zustimmung zählt das Garmin-Zeichen'); a.$('delete S.hgKi; S.coach.team = null'); eq(a.$('coKiOn()'), false); eq(z(a), [N], 'ohne KI-Coach wie bisher im Gerät');
  eq(a.w.ovlSignals().filter(t => /Werte der Nacht/.test(t)), [N], 'außerhalb des Coach-Pakets unverändert'); [a, o].forEach(q => q.noErrors());
});

/* ---------- P3: KI-Coach, Bedingungen, Trennen, Sicherung, Texte, Hinweis ---------- */
const htKiApp = async (c, o) => { const a = await ckApp({kiOn:true, team:'x', ...(c || {})}); if (o !== null) htSetz(a, o); return a; };
const htPk = a => { const s = a.$(`(() => { const pk = coPack(); (${CK_SC.normal})(pk); const r = coRule(pk), p = coKiPrep(pk, r); return JSON.stringify(p && {paket:p.paket, key:p.key, ruhig:p.pruef && p.pruef.ruhig}); })()`); return s == null ? null : JSON.parse(s); };
test('KI-Coach: ohne Zustimmung geht nichts aus den Nachtwerten ins KI-Paket; mit Zustimmung nur feste Wörter, nie Zahlen', async () => {
  const ohne = await htKiApp(null, null), P0 = htPk(ohne), W0 = ohne.$(`JSON.stringify(coWuPaket('Morgen lieber kürzer'))`); ok(P0 && P0.paket && P0.paket.v === 3, 'Paket da'); eq(P0.paket.nacht, undefined);
  for (const w of [{}, {w:HT_HVD}, {w:{...HT_HVD, ...HT_RH}}, {w:{sl:130, hv:5, rh:119}}]) { const a = await htKiApp(null, w); eq(htPk(a), P0, 'ohne S.hgKi gleich: ' + JSON.stringify(w)); eq(a.$(`JSON.stringify(coWuPaket('Morgen lieber kürzer'))`), W0, 'Frag den Coach gleich'); a.noErrors(); }
  const a = await htKiApp(null, {w:{...HT_HVD, ...HT_RH}}); eq(a.w.hgKiWort(), null, 'Standard: aus'); a.w.hgKiSet(true); eq(a.$('S.hgKi'), {at:ckThu, v:1});
  let P = htPk(a); eq(P.paket.nacht, {stufe:'Erholung zuerst', auffaellig:['HFV', 'Ruhepuls']}); eq(P.ruhig, true, 'Prüfung wie an einem ruhigen Tag'); eq(P.key, P0.key + '|Erholung zuerst'); ok(!/\d/.test(JSON.stringify(P.paket.nacht)), 'keine Zahlen');
  const oV = q => q && ({...q, paket:{...q.paket, verlauf:null}}); /* der Verlauf der Sprüche wächst mit jedem Aufbau */ const {nacht, ...rest} = P.paket; eq({...rest, verlauf:null}, oV(P0).paket, 'sonst ändert sich am Paket nichts'); eq(a.$(`JSON.stringify(coWuPaket('Morgen lieber kürzer'))`), W0, '„Frag den Coach“ bleibt ohne Gesundheitswerte');
  htSetz(a); eq(htPk(a).paket.nacht, {stufe:'Bereit', auffaellig:[]}); eq(htPk(a).ruhig, P0.ruhig); htSetz(a, {heute:HT_SL}); eq(htPk(a).paket.nacht, {stufe:'Bereit', auffaellig:['Schlaf']}); htSetz(a, {w:HT_HVD}); eq(htPk(a).paket.nacht, {stufe:'Eher ruhig', auffaellig:['HFV']});
  /* nichts, wenn die Stufe aus dem Befinden kommt, ohne Einschätzung, am Eventtag, bei Krankheit, ohne Pro-Code, Coach aus, nach Widerruf, in der Automatik */
  a.$("S.plan[3].feel = 'tired'"); eq(a.w.hgKiWort(), null, 'müde: Befinden verlässt das Gerät nicht'); a.$("S.plan[3].feel = 'heavy'"); eq(a.w.hgKiWort(), null); a.$('delete S.plan[3].feel');
  htSetz(a, {heute:{sl:null, hv:null, rh:null}}); eq(a.w.hgKiWort(), null, 'keine Einschätzung'); htSetz(a, {w:HT_HVD}); a.$("S.p.subs = [{id:'k1', name:'K', date:iso(0), prio:'B'}]"); eq(a.w.hgKiWort(), null, 'Eventtag'); a.$('S.p.subs = []');
  a.$("S.plan[3].feel = 'sick'"); eq(a.w.hgKiWort(), null, 'krank'); eq(htPk(a), null, 'bei Krankheit gar kein Paket'); a.$('delete S.plan[3].feel'); ok(a.w.hgKiWort());
  eq(a.w.hgOhne(() => a.w.hgKiWort()), null, 'Automatik'); a.$("S.coach.team = ''"); eq(a.w.hgKiWort(), null, 'ohne Pro-Code'); a.$("S.coach.team = 'x'; S.coach.on = false"); eq(a.w.hgKiWort(), null, 'Coach aus'); a.$('S.coach.on = true'); ok(a.w.hgKiWort());
  a.$("S.hgKi = {at:1, v:2}"); eq(a.w.hgKiWort(), null, 'unbekannte Version'); a.$("S.hgKi = {at:1, v:1}"); a.w.hgKiSet(false); eq(a.$('S.hgKi'), undefined); eq(oV(htPk(a)), oV(P0), 'ausgeschaltet: wieder wie ohne');
  a.w.hgKiSet(true); a.w.hgWiderruf(); eq(a.$('[S.hg, S.hgOk, S.hgKi]'), [undefined, undefined, undefined], 'Widerruf löscht auch die KI-Zustimmung'); a.w.hgKiSet(true); eq(a.$('S.hgKi'), undefined, 'ohne Nachtwerte-Zustimmung nicht einschaltbar'); eq(oV(htPk(a)), oV(P0)); a.noErrors(); ohne.noErrors();
});
test('KI-Coach, Server: das Feld nacht wird streng gegen die feste Wortliste geprüft, App und Server haben dieselben Wörter', async () => {
  const K = await ckLib('coach'), {KI_PROMPT} = await ckLib('coach-prompt'), a = await htKiApp(), pk = n => K.kiPaket(ckPk(n === undefined ? {} : {nacht:n}));
  eq(Object.values(a.$('HG_KI_STUFE')), K.KI_NACHT_STUFE); eq(Object.values(a.$('HG_KI_WERT')), K.KI_NACHT_WERT);
  eq(pk().nacht, undefined, 'ohne Feld wie bisher'); eq(pk({stufe:'Eher ruhig', auffaellig:['Ruhepuls', 'Schlaf']}).nacht, {stufe:'Eher ruhig', auffaellig:['Schlaf', 'Ruhepuls']}, 'feste Reihenfolge'); eq(pk({stufe:'Bereit', auffaellig:[]}).nacht, {stufe:'Bereit', auffaellig:[]});
  [null, 'Bereit', [], {}, {stufe:'Bereit'}, {stufe:'bereit', auffaellig:[]}, {stufe:'Super', auffaellig:[]}, {stufe:'Bereit', auffaellig:'Schlaf'}, {stufe:'Bereit', auffaellig:['Schlaf', 'Schlaf']}, {stufe:'Bereit', auffaellig:['Stress']}, {stufe:'Bereit', auffaellig:[48]}, {stufe:'Bereit', auffaellig:[{}]},
    {stufe:'Bereit', auffaellig:[], hfv:48}, {stufe:'Bereit', auffaellig:['Schlaf', 'HFV', 'Ruhepuls', 'Schlaf']}, {stufe:'Eher ruhig, HFV 48 ms', auffaellig:[]}, {stufe:['Bereit'], auffaellig:[]}, {stufe:'Bereit', auffaellig:[], schlaf:'5:10'}].forEach(n => eq(pk(n), undefined, 'abgewiesen: ' + JSON.stringify(n)));
  a.w.hgKiSet(true); htSetz(a, {w:{...HT_HVD, ...HT_RH}}); const P = htPk(a).paket; eq(K.kiPaket(P).nacht, P.nacht, 'Paket der App besteht die Prüfung');
  ok(/Ohne nacht im Paket kennst du sie nicht/.test(KI_PROMPT) && /Nenne nie\s+die Stufe/.test(KI_PROMPT) && !/[`\\]|\$\{/.test(KI_PROMPT), 'Prompt: nur Hintergrund, nie nennen'); a.noErrors();
});
test('KI-Coach: Schalter auf der Nachtwerte-Seite und in den Coach-Einstellungen, Zusage ehrlich, auf Englisch vollständig', async () => {
  const a = await htKiApp(), sw = () => [...a.w.document.querySelectorAll('.hgKiOk')]; a.$("navGo('state')"); a.$("goPg('shg')"); eq(sw().length, 1, 'Schalter auf der Seite'); eq(sw()[0].checked, false, 'Standard aus');
  sw()[0].click(); eq(a.$('!!S.hgKi'), true); eq(sw()[0].checked, true); ok(sw()[0].closest('label').getBoundingClientRect().height >= 44);
  a.$("navGo('more')"); a.$("goPg('settings')"); a.$("goPg('set-coach')"); eq(sw().length, 1, 'Schalter in der Pro-Karte'); eq(sw()[0].checked, true); const t = a.w.document.getElementById('fx-coteam').textContent;
  ok(/Messwerte wie Ruhepuls, HRV oder Schlaf als Zahl/.test(t) && /Ohne die Zustimmung oben auch keine Einschätzung daraus/.test(t) && /„Frag Caden“ bekommt davon nichts/.test(t), 'Zusage angepasst'); ok(!/Nie: Name, Gesundheitswerte wie/.test(t), 'alte Zusage weg');
  sw()[0].click(); eq(a.$('S.hgKi'), undefined);
  a.w.__iMiss = new Map(); await a.en(); a.$("goPg('set-coach')"); a.w.document.querySelectorAll('details').forEach(d => { d.open = true; }); eq([...a.w.__iMiss.keys()], [], 'Englisch vollständig'); a.w.setLang('de');
  a.$("S.coach.team = ''; render()"); eq(sw().length, 0, 'ohne Pro-Code kein Schalter'); a.$("navGo('state')"); a.$("goPg('shg')"); eq(sw().length, 0); a.$("S.coach.team = 'x'; delete S.hgOk; render()"); eq(sw().length, 0, 'ohne Nachtwerte-Zustimmung kein Schalter'); a.noErrors();
});
test('Garmins Bedingungen: ohne Bestätigung kein Verbinden und kein Abruf, schon Verbundene sehen den Hinweis einmal, Trennen löscht die Bestätigung', async () => {
  const a = await aeApp({on:false}); a.$("gmWebOk = true; window.__sync = 0; window.__gs = gmSync; gmSync = async (...x) => { window.__sync++; S.gm = {...S.gm, ok:true}; gmMsg = {ok:true, t:'ok'}; }"); a.$("navGo('more')"); a.$("goPg('settings')"); a.$("goPg('set-gm')");
  const D = a.w.document, kn = () => D.querySelector('[data-gmbed]'); ok(D.getElementById('fx-gmbed') && /Garmin kann den Schlüssel sperren/.test(D.getElementById('fx-gmbed').textContent), 'Hinweis vor dem Verbinden'); eq(kn().disabled, true, 'Knopf gesperrt');
  a.$("gmKeyIn = 'K1'"); await a.w.gmConnect('man'); eq(a.$('[__sync, gmMode(), gmMsg.code]'), [0, null, 'bed'], 'ohne Bestätigung verbindet nichts'); ok(!a.$('gmKey()'), 'Schlüssel nicht gespeichert');
  const inp = D.querySelector('#fx-gmbed').parentNode.querySelector('input[type=password]'); inp.value = 'K1'; D.querySelector('.gmBedC').click(); eq(a.$('S.gmBed.v'), 1); eq(kn().disabled, false); eq(inp.isConnected && inp.value, 'K1', 'Schlüsselfeld bleibt beim Bestätigen stehen');
  a.$("gmKeyIn = 'K1'"); await a.w.gmConnect('man'); eq(a.$('[__sync, gmMode()]'), [1, 'web'], 'mit Bestätigung verbunden');
  /* schon verbunden, Bestätigung fehlt (Stand vor dem Update) */
  const b = await htNetz(HT_OK); b.$('delete S.gmBed; window.__sync = 0; window.__gs = gmSync; window.__t = setTimeout; S.gm.last = null'); eq(b.$('hgKann()'), false, 'keine Gesundheitswerte'); eq(await b.w.hgSync(), null); eq(b.$('__ruf'), []);
  b.$('setTimeout = f => { window.__sync++; }; gmAuto(true); setTimeout = window.__t'); eq(b.$('__sync'), 0, 'kein automatischer Abgleich'); await b.w.gmSync('man'); eq(b.$('[__ruf.length, gmMsg.code]'), [0, 'bed'], 'auch nicht von Hand');
  for (const f of ['gmCall', '__gw']) { b.$('window.__gw = window.__gw || (async (t, i) => { gmBedMuss(); })'); let c = null; try { await b.$(f)('list_activities', {}); } catch (e) { c = e.code; } eq(c, 'bed', f + ': jeder Weg zu Garmin ist gesperrt (auch der Import älterer Fahrten)'); }
  b.$('navGo(null)'); const k = b.w.document.getElementById('fx-gmbedk'); ok(k && /Bis du das bestätigst, holt die App keine Fahrten und keine Werte aus Garmin/.test(k.textContent), 'Karte auf Heute'); [...k.querySelectorAll('button')].forEach(x => ok(x.getBoundingClientRect().height >= 44, 'Tippfläche'));
  b.$('gmAuto = () => { window.__sync++; }'); k.querySelector('button.btn').click(); eq(b.$('[S.gmBed.v, __sync]'), [1, 1], 'bestätigt: Abgleich läuft wieder'); eq(b.w.document.getElementById('fx-gmbedk'), null, 'Karte kommt nicht wieder'); eq(b.$('hgKann()'), true);
  const sp = b.store(); b.w.gmWipe(); eq(b.$('S.gmBed'), undefined, 'Trennen löscht die Bestätigung'); b.noErrors(); eq((await boot({now:aeThu, store:sp})).$('S.gmBed.v'), 1, 'bleibt über den Neustart');
  /* Zustimmung zu den Nachtwerten bestätigt den Hinweis mit (der Text davor nennt ihn) */
  const c = await htNetz(); c.$('delete S.gmBed'); await c.w.hgZustimmen(); eq(c.$('[S.gmBed.v, __ruf.length]'), [1, 1]);
  /* Tipp-Fenster */
  const d = await aeApp({on:false}); d.$('gtOpen = true; gtStep = 1; render()'); ok(d.w.document.querySelector('.exbox #fx-gmbed') && d.w.document.querySelector('.exbox [data-gmbed]').disabled, 'auch im Tipp-Fenster'); [c, d].forEach(q => q.noErrors());
});
test('Trennen nennt die Gesundheitswerte, Sichern weist auf sie hin, Datenschutztext und Hinweis sind da; auf Englisch vollständig', async () => {
  const a = await htNetz(HT_OK); htSetz(a); a.$("gmWipeAsk = true; navGo('more')"); a.$("goPg('settings')"); a.$("goPg('set-gm')"); let t = a.w.document.querySelector('[role=alertdialog]').textContent;
  ok(/Gelöscht werden auch deine Gesundheitswerte aus Garmin/.test(t) && /Sie enthalten auch die Gesundheitswerte weiter/.test(t), 'Rückfrage nennt die Werte'); a.$('delete S.hg; delete S.hgOk; render()'); ok(!/Gesundheitswerte/.test(a.w.document.querySelector('[role=alertdialog]').textContent), 'ohne Werte wie bisher');
  htSetz(a); a.$("gmWipeAsk = false; goPg('backup')"); ok(a.w.document.getElementById('bkHgNote') && /enthält deine Gesundheitswerte aus Garmin/.test(a.w.document.getElementById('bkHgNote').textContent), 'Hinweis beim Sichern');
  a.$('bkSave = async () => {}'); await a.w.exportPlans(); ok(/Die Datei enthält deine Gesundheitswerte aus Garmin\./.test(a.$('impMsg')), 'Meldung nach dem Sichern: ' + a.$('impMsg'));
  a.$('S.hg.d = {}; render()'); eq(a.w.document.getElementById('bkHgNote'), null, 'ohne Werte kein Hinweis'); await a.w.exportPlans(); ok(!/Gesundheitswerte/.test(a.$('impMsg')));
  const L = a.w.lglDs().replace(/<[^>]+>/g, ''); ok(/6a\. Gesundheitsdaten aus Garmin, nur mit Zustimmung/.test(L) && /Er speichert die Werte nicht/.test(L) && /stehen in jeder Sicherungsdatei/.test(L) && /Einschätzung aus Gesundheitsdaten an den KI-Coach geben/.test(L) && !/Nachtwert/.test(L)
    && /Schlafphasen \(tief, leicht, REM, wach\)/.test(L) && /Dauer je Stressstufe/.test(L) && /Wert beim Aufwachen, Laden im Schlaf/.test(L) && /Intensitätsminuten/.test(L) && /ihn speichert die App nicht/.test(L) && /Die übrigen Werte gehen nie an die KI\./.test(L) && /Garmin sieht den persönlichen API-Schlüssel nur für eigene Anwendungen/.test(L), 'Datenschutztext');
  eq((L.match(/\[Platzhalter: Garmin-Gesellschaft und Sitz\]/g) || []).length, 1, 'vorhandener Platzhalter unverändert');
  const dk = a.$("DYK.find(x => x[0] === 'hg')"); ok(dk && dk[3] === 'dykHg()', 'Hinweis in „Wusstest du schon?“'); a.$('delete S.hgOk; delete S.hg'); a.w.dykHg(); await a.tick(120); eq(a.$('pg'), 'shg'); ok(a.w.document.getElementById('hgJaB'), 'führt direkt zur Zustimmung');
  ok(a.$("Object.values(WN_DATA).some(L => L.some(x => x.go === 'fn:dykHg' && x.de && x.en))"), 'Eintrag in den Neuigkeiten'); ok(a.$('!!WN_IC.hg'));
  a.w.__iMiss = new Map(); await a.en(); htSetz(a); a.$("gmWipeAsk = true; navGo('more')"); a.$("goPg('settings')"); a.$("goPg('set-gm')"); a.$("gmWipeAsk = false; goPg('backup')"); a.$('delete S.gmBed; navGo(null)'); a.w.trText(dk[1]); a.w.trText(dk[2]);
  a.$('S.gmBed = {at:1, v:1}; gmWipe()'); a.$("gmWebOk = true; navGo('more')"); a.$("goPg('settings')"); a.$("goPg('set-gm')"); a.$("gmMsg = {ok:false, code:'bed', t:'Bitte bestätige zuerst den Hinweis zu Garmins Bedingungen.'}; render()"); a.$("(() => { const d = document.createElement('div'); d.innerHTML = lglDs(); document.body.appendChild(d); i18nDom(d); d.remove(); })()"); eq([...a.w.__iMiss.keys()], [], 'Englisch vollständig'); a.noErrors();
});

/* ---------- F56: Garmins VO2max als eigene Reihe in der VO2max-Grafik der App ---------- */
const htVo = a => { a.$("navGo('state'); goPg('svo2')"); const D = a.w.document, h = D.getElementById('fx-v2hist'); return {D, h, x:h ? h.querySelectorAll('svg.v2-ch path.v2-GA').length : 0, lg:D.getElementById('v2-lgG'), note:D.getElementById('v2-gNote'), svg:h && h.querySelector('svg.v2-ch') ? h.querySelector('svg.v2-ch').outerHTML : ''}; };
const HT_LAB = "vo2Add(vo2Make('L', iso(-20), 60, {weight:72, protocol:'Labor'}, {id:'vLab', src:'manual'})); vo2Add(vo2Make('G', iso(-40), 55, {weight:72, protocol:'Garmin'}, {id:'vG', src:'manual'}))";
const htKern = a => a.$("JSON.stringify([vo2Pick(), vo2Cal('G'), vo2Cal('F'), vo2Sub(), S.vo2, vo2Adj(S.vo2[0])])");
test('VO2max-Grafik: Garmins Werte aus dem Abruf als eigene Reihe, nur mit Zustimmung und Werten, nach Widerruf weg; ohne sie sieht die Grafik aus wie bisher', async () => {
  const a = await aeApp({on:false}); a.$(HT_LAB + '; save()'); const ohne = htVo(a), ohneLg = ohne.h.querySelector('.mm-lg').innerHTML, kern0 = htKern(a); eq([ohne.x, ohne.lg, ohne.note], [0, null, null], 'ohne Garmin-Werte keine Reihe'); ok(ohne.svg.length > 500, 'Grafik da');
  /* Werte ohne Zustimmung: nichts */
  a.$(`S.hg = {v:1, d:${JSON.stringify(HT_LUECKE(false))}}`); let q = htVo(a); eq([q.x, q.svg === ohne.svg], [0, true], 'ohne Zustimmung exakt wie bisher');
  /* mit Zustimmung: 23 Kreuze, verbunden, eigene Legende, Hinweis; Achse umfasst beide Reihen */
  a.$('S.hgOk = {at:1, v:1}; S.gmBed = {at:1, v:1}'); q = htVo(a); ok(q.x >= 12 && q.x < 23, 'Kreuze ausgedünnt: ' + q.x); eq(q.h.querySelectorAll('path.v2-GAl').length, 1, 'durchgehend verbunden'); eq((q.h.querySelector('path.v2-GAl').getAttribute('d').match(/L/g) || []).length, 22);
  eq(q.lg.textContent.trim(), 'Garmin (Schätzung)'); ok([...q.h.querySelectorAll('.mm-lg span')].some(e => e.textContent.trim() === 'Garmin (eingetragen)') && ![...q.h.querySelectorAll('.mm-lg span')].some(e => e.textContent.trim() === 'Garmin'), 'von Hand eingetragene Garmin-Werte heißen „Garmin (eingetragen)“'); ok([...ohne.h.querySelectorAll('.mm-lg span')].some(e => e.textContent.trim() === 'Garmin') || /Garmin<\/span>/.test(ohneLg), 'ohne abgerufene Reihe bleibt „Garmin“');
  eq(q.note.textContent.replace(/^\*\s*/, ''), 'Kreuze: Garmins Schätzung aus dem Abruf deiner Gesundheitswerte. Garmin schätzt den Wert aus deinen Aktivitäten, die App rechnet aus deinen Tests. Solche Schätzungen können im Einzelfall um mehrere ml/kg/min danebenliegen. Sie dienen nur dem Vergleich und ändern weder deine Einstufung noch FTP oder Plan.'); eq(q.D.getElementById('v2-gAbs'), null, 'kein l/min-Satz in ml/kg/min');
  { const mk = [...q.h.querySelectorAll('svg.v2-ch > *')], iG = mk.map((e, i) => e.querySelector && (e.matches('path.v2-GAl') || e.querySelector('.v2-GA')) ? i : -1).filter(i => i >= 0), iT = mk.map((e, i) => e.querySelector && e.querySelector('.v2-L, .v2-G') ? i : -1).filter(i => i >= 0); ok(iT.length === 2 && Math.min(...iT) > Math.max(...iG), 'Testmarken liegen über der Garmin-Reihe'); }
  /* F58: Garmin-Reihe erst nach dem Chip sichtbar; dann umfasst die Achse beide Reihen */
  ok(q.h.querySelector('svg.v2-ch .v2-gw').classList.contains('v2-aus') && q.lg.tagName === 'BUTTON' && q.lg.getAttribute('aria-pressed') === 'false', 'Garmin beim Start ausgeblendet, Chip aus');
  q.lg.click(); q = htVo(a); ok(!q.h.querySelector('svg.v2-ch .v2-gw').classList.contains('v2-aus') && q.lg.getAttribute('aria-pressed') === 'true', 'Chip blendet Garmin ein');
  const ys = [...q.h.querySelectorAll('svg.v2-ch text[text-anchor=end]')].map(e => +e.textContent.replace(',', '.')).filter(v => v > 0); ok(Math.min(...ys) <= 53 && Math.max(...ys) >= 60, 'Achse umfasst Garmin (51 bis 57) und Labor (60): ' + ys);
  { const sv = q.h.querySelector('svg.v2-ch'), ax = +sv.querySelector('line.v2-ax').getAttribute('y1'), yy = [...sv.querySelectorAll('path.v2-GA')].map(e => +e.getAttribute('d').match(/^M[\d.]+,([\d.]+)/)[1] + 3); ok(yy.every(y => y > 12 && y < ax), 'alle Kreuze in der Zeichenfläche: ' + yy); }
  q.lg.click(); q = htVo(a); ok(q.h.querySelector('svg.v2-ch .v2-gw').classList.contains('v2-aus'), 'und wieder aus');
  ok(/Garmin aus dem Abruf, 23 Werte/.test(q.h.querySelector('svg.v2-ch').getAttribute('aria-label')), 'Beschreibung nennt die Reihe');
  /* nur Anzeige: Einstufung, Kalibrierung und gespeicherte Werte unverändert */
  eq(htKern(a), kern0, 'vo2Pick, Kalibrierung, Zeile unter Fortschritt und S.vo2 gleich mit und ohne Garmin-Reihe'); ok(!/"vo":/.test(JSON.stringify(a.w.coPack())), 'nichts davon im Coach-Paket');
  /* alle Zeiträume und l/min */
  eq(a.$('vo2RngNow()'), '6', 'mit eigenen Werten startet die Grafik wie bisher mit 6 Monaten'); for (const r of ['3', '6', '12', 'all']) { a.$(`vo2Rng = '${r}'`); ok(htVo(a).x >= 12, 'Zeitraum ' + r + ': ' + htVo(a).x); } a.$("vo2Unit_ = 'abs'"); q = htVo(a); ok(q.x >= 12, 'auch in l/min'); eq(q.D.getElementById('v2-gAbs').textContent, 'In l/min ist Garmins Wert mit deinem Gewicht aus der App umgerechnet. Weicht es vom Gewicht in Garmin ab, verschiebt sich der Wert.'); a.$("vo2Unit_ = 'rel'; vo2Rng = null");
  /* Widerruf: Reihe weg, Grafik wieder wie ohne */
  ok(a.$("DYK.find(x => x[0] === 'vo2g')[4]()") === true, 'Hinweis mit Werten'); a.w.hgWiderruf(); q = htVo(a); eq([q.x, q.lg, q.note, q.svg === ohne.svg], [0, null, null, true], 'nach Widerruf exakt wie bisher');
  /* ohne eigene Werte der App: Grafik nur mit der Garmin-Reihe, Legende schlicht „Garmin“ */
  const b = await aeApp({on:false}); b.$(`S.hgOk = {at:1, v:1}; S.gmBed = {at:1, v:1}; S.hg = {v:1, d:${JSON.stringify(HT_LUECKE(false))}}`); q = htVo(b); eq(q.lg.textContent.trim(), 'Garmin (Schätzung)', 'nur Garmin'); eq(b.$('vo2RngNow()'), '3', 'nur Garmin-Werte der letzten 91 Tage: Start mit 3 Monaten'); ok(b.w.document.querySelector('#fx-v2hist button[aria-pressed=true], #fx-v2hist button.on, #fx-v2hist .btn') , 'Auswahl sichtbar');
  eq(b.w.document.getElementById('v2-gTop').textContent, 'Garmins Schätzung (zuletzt 57) siehst du unten im Verlauf. Sie zählt nicht als dein Wert.'); ok(!b.w.document.querySelector('#fx-v2 button'), 'kein Übernehmen-Knopf'); eq(a.w.document.getElementById('v2-gTop'), null, 'mit eigenem Wert kein Zusatz');
  /* Ausdünnung: 90 gleiche Tageswerte ergeben wenige Kreuze mit Abstand, erster und letzter immer; ein geänderter Wert bekommt immer ein Kreuz */
  b.$('for (let i = 0; i < 90; i++) S.hg.d[iso(-i)] = {vo:55}; S.hg.d[iso(-30)].vo = 56; render()'); q = htVo(b); { const xs = [...q.h.querySelectorAll('svg.v2-ch path.v2-GA')].map(e => +e.getAttribute('d').match(/^M([\d.]+)/)[1] + 3); ok(xs.length >= 8 && xs.length <= 45, 'ausgedünnt: ' + xs.length + ' von 90'); eq((q.h.querySelector('path.v2-GAl').getAttribute('d').match(/L/g) || []).length, 89, 'Linie durch alle Werte'); const dx = xs.slice(1).map((x, i) => x - xs[i]); ok(dx.filter(v => v < 7.9).length <= 3, 'Abstand mindestens 8, außer am geänderten Wert und am Ende: ' + dx.map(v => v.toFixed(1))); }
  b.$('vo2Set("rng", "12")'); eq(b.$('vo2RngNow()'), '12', 'die Wahl des Nutzers geht vor'); b.$('vo2Rng = null');
  /* Nachtwerte-Seite: kein eigenes Diagramm, Verweis mit Tippfläche führt zur Grafik */
  b.$("hgAuf = {a:true}; navGo('state'); goPg('shg')"); const kn = b.w.document.getElementById('hgVo2B'); ok(kn && kn.getBoundingClientRect().height >= 44, 'Verweis mit Tippfläche'); eq(b.w.document.getElementById('hg-cl-vo'), null, 'kein doppeltes Diagramm'); ok(/VO2max \(Garmin, Rad\)/.test(b.w.document.getElementById('fx-hgakt').textContent), 'Wertezeile bleibt'); kn.click(); eq(b.$('pg'), 'svo2', 'führt zur VO2max-Seite'); ok(b.w.document.querySelector('#fx-v2hist path.v2-GA'), 'mit der Reihe');
  /* Hinweis „Wusstest du schon?“ nur mit Werten, Anker auf die Grafik */
  const dy = b.$("DYK.find(x => x[0] === 'vo2g')"); ok(dy && dy[4]() === true, 'Hinweis da'); b.$("navGo(null)"); b.w.dykVo2g(); eq(b.$('pg'), 'svo2');
  /* Englisch */
  b.w.__iMiss = new Map(); await b.en(); q = htVo(b); await b.tick(60); ok(/Garmin estimates the value from your activities, the app calculates it from your tests\. Such estimates can be off by several ml\/kg\/min in individual cases\./.test(q.note.textContent), q.note.textContent); eq(q.lg.textContent.trim(), 'Garmin (estimate)'); eq(b.w.document.getElementById('v2-gTop').textContent, "You can see Garmin's estimate (latest 55) in the chart below. It does not count as your value."); b.$("hgAuf = {a:true}; navGo('state'); goPg('shg')"); await b.tick(60); eq(b.w.document.getElementById('hgVo2B').textContent.trim(), 'View history in the VO2max chart'); eq([...b.w.__iMiss.keys()], [], 'englisch vollständig'); b.w.setLang('de');
  /* Widerruf: auch der Hinweis entfällt */
  eq(b.$("(hgWiderruf(), DYK.find(x => x[0] === 'vo2g')[4]())"), false, 'Hinweis ohne Werte nicht'); [a, b].forEach(x => x.noErrors());
});

/* ---------- F57: Gesundheitsdaten, weitere Werte (claude/garmin-gesundheit-fachregeln.md, Abschnitt F57) ---------- */
const HT_F57 = {bw:81, bs:57, bc:67, bd:74, pt:80, pl:300, pr:100, pw:25, aw:2, xr:370, xl:290, xm:110, xh:40, xa:110, xu:43, im:30, iv:20, st:30};
test('F57 Vermittler: neue Felder nur als Datum und Zahlen, Schlafwert und Schlafbedarf nicht geraten, Einzeltag und Kurve, fremder Aufbau', async () => {
  const L = await htLib(), D = L.ggDicht;
  eq(L.GG_SS_KEY, null, 'Schlüssel des Schlafwerts nicht belegt'); eq(L.GG_SB_MIN, false, 'Einheit des Schlafbedarfs nicht belegt');
  const P = L.ggPlan('2026-11-10', HT); eq(P.slice(-3).map(q => q.weg), ['/usersummary-service/usersummary/daily?calendarDate=2026-11-12', '/usersummary-service/usersummary/daily?calendarDate=2026-11-11', '/wellness-service/wellness/bodyBattery/reports/daily?startDate=2026-11-11&endDate=2026-11-12'], 'Einzeltag nur heute und gestern, Kurve zwei Tage');
  ok(P.every(q => /^\/[a-z-]+-service\/[A-Za-z0-9/?=&-]+$/.test(q.weg)), 'nur feste Adressen');
  eq(D.tage({data:[{calendarDate:HT, stress:{avgLevel:30, restDurationInMillis:22200000, lowStressDurationInMillis:17400000, mediumStressDurationInMillis:6600000, highStressDurationInMillis:2400000, activityDurationInMillis:6600000, uncategorizedDurationInMillis:2580000, qualifier:'stressful'}, bodyBattery:{chargedValue:67, drainedValue:74, bodyBatteryDynamicFeedbackEvent:{feedbackShortType:'X'}}, intensityMinutes:{moderate:30, vigorous:20, goal:150}, calories:{burnedTotal:2500}}]}),
    [{d:HT, st:30, bc:67, bd:74, xr:370, xl:290, xm:110, xh:40, xa:110, xu:43, im:30, iv:20}], 'Stressdauer in Minuten, ohne Einstufung, ohne Kalorien, ohne Wochenziel, ohne Rückmeldung');
  eq(D.schlaf([{calendarDate:HT, sleepTimeSeconds:27000, deepSleepSeconds:4800, lightSleepSeconds:16200, remSleepSeconds:6000, awakeSleepSeconds:1500, awakeCount:2, sleepScores:{overall:{value:82, qualifierKey:'GOOD'}}, sleepNeed:{actual:480}, sleepScoreFeedback:'NEGATIVE_X', sleepQualityTypePK:'good'}, {calendarDate:'2026-11-11', deepSleepSeconds:4000}]),
    [{d:HT, s:27000, pt:4800, pl:16200, pr:6000, pw:1500, aw:2}], 'Phasen und Aufwachen, kein Schlafwert, kein Bedarf, keine Texte; ohne Schlafdauer keine Nacht');
  eq(D.tag({calendarDate:HT, bodyBatteryAtWakeTime:81, bodyBatteryDuringSleep:57, restingHeartRate:48, minHeartRate:44, lastSevenDaysAvgRestingHeartRate:49, stressQualifier:'BALANCED', userProfileId:5}, HT), [{d:HT, bw:81, bs:57, rr:48, rn:44}], 'kein 7-Tage-Mittel von Garmin');
  eq(D.tag({bodyBatteryAtWakeTime:70}, '2026-11-11'), [{d:'2026-11-11', bw:70}], 'ohne Datum in der Antwort: der abgefragte Tag'); eq(D.tag(null, HT), [], '204'); eq(D.tag({}, HT), []);
  const t0 = Date.UTC(2026, 10, 11, 12), desc = [{bodyBatteryValueDescriptorIndex:0, bodyBatteryValueDescriptorKey:'timestamp'}, {bodyBatteryValueDescriptorIndex:1, bodyBatteryValueDescriptorKey:'bodyBatteryStatus'}, {bodyBatteryValueDescriptorIndex:2, bodyBatteryValueDescriptorKey:'bodyBatteryLevel'}];
  const rows = Array.from({length:200}, (_, i) => [t0 + i * 3e5, 'MEASURED', 50 + (i % 20)]), k = D.kurve([{date:HT, bodyBatteryValueDescriptorDTOList:desc, bodyBatteryValuesArray:rows, charged:null}, {date:'2026-11-11', bodyBatteryValuesArray:[[t0, 'x', 99]]}]);
  ok(k.length > 2 && k.length <= 97 && k.every(q => q.length === 2 && typeof q[0] === 'number' && q[1] >= 0 && q[1] <= 100), 'nur [Zeit, Wert], höchstens alle 15 Min.: ' + k.length); ok(k[k.length - 1][0] - k[0][0] <= 864e5, 'höchstens 24 Std.');
  eq(D.kurve([{bodyBatteryValuesArray:rows}]), [], 'ohne Spaltenliste nichts (Spalten nicht raten)'); eq(D.kurve(null), []);
  await throws(() => D.tag('<html>', HT), /format/); await throws(() => D.kurve({fremd:1}), /format/);
  const r = await L.ggAbruf(async w => /usersummary\/daily/.test(w) ? {status:500} : /bodyBattery/.test(w) ? {status:204} : {status:204, body:null}, HT, HT); ok(!r.code, 'Einzeltag fehlt: kein Abbruch'); eq(r.fehlt, ['tag']);
});

test('F57 Einlesen und Speicher: Grenzen, Gruppenregeln, Nullen nur bei Dauern, Kurve nur im Arbeitsspeicher, Sicherung behält die Werte', async () => {
  const a = await boot({now:aeThu}), L = j => JSON.parse(JSON.stringify(a.w.hgLies(j, '2026-11-01', HT))), ms = Date.UTC(2026, 10, 12, 6, 30);
  let r = L({schlaf:[{d:HT, s:27000, e:ms, pt:4800, pl:16200, pr:6000, pw:1500, aw:2, ss:80, sb:480}]}); eq(r.d[HT], {sl:450, pt:80, pl:270, pr:100, pw:25, aw:2, ss:80, sb:480}, 'Phasen in Minuten an der Nacht');
  r = L({tag:[{d:HT, bw:81, bs:-12, rr:48, rn:44}, {d:'2026-11-11', bw:4, bs:-101}]}); eq(r.d, {[HT]:{bw:81, bs:-12, rh:48, rr:1}}, 'Grenzen: Aufwachwert 5–100, Laden −100–100; restingHeartRate ungleich Minimum mit Kennzeichen');
  eq(L({tage:[{d:HT, rh:44, rm:1}], tag:[{d:HT, rr:47, rn:44}]}).d[HT], {rh:47, rr:1}, 'restingHeartRate ungleich Minimum hebt das Tagesminimum auf');
  eq(L({tage:[{d:HT, rh:44, rm:1}], tag:[{d:HT, rr:44, rn:44}]}).d[HT], {rh:44, rm:1}, 'gleich dem Minimum: bleibt Tagesminimum'); eq(L({tag:[{d:HT, rr:47}]}).d, {}, 'ohne minHeartRate nicht prüfbar: kein Ruhepuls');
  eq(L({tage:[{d:HT, rh:50}], tag:[{d:HT, rr:47, rn:44}]}).d[HT], {rh:50}, 'normaler Ruhepuls der Tagesübersicht bleibt (gleiche Eingaben wie vor F57)');
  const N = x => JSON.parse(JSON.stringify(a.w.hgNorm({d:{[HT]:x}}).d[HT] || null));
  eq(stable(N({sl:450, ...HT_F57})), stable({sl:450, ...HT_F57}), 'alles in den Grenzen bleibt');
  eq(N({sl:450, xr:370, xl:0}), {sl:450}, 'Stressdauer ohne Stress-Tagesmittel fällt weg'); eq(N({st:30, xr:0, xl:0}), {st:30}, 'nur Nullen: keine Messung'); eq(N({st:30, xr:370, xl:0}), {st:30, xr:370, xl:0}, '0 gültig, wenn der Tag andere Werte der Gruppe hat');
  eq(N({st:30, xr:1000, xl:600}), {st:30}, 'Summe über 1500 Min.'); eq(N({st:30, im:1000, iv:500}), {st:30}, 'Intensitätsminuten über 1440'); eq(N({st:30, im:0, iv:0}), {st:30, im:0, iv:0}, '0 Intensitätsminuten an einem Tag mit Uhr');
  eq(N({pt:80, pl:270}), null, 'Phasen ohne Schlafdauer'); eq(N({sl:450, pt:0, pl:0, pr:0}), {sl:450}, 'Phasen nur aus Nullen'); eq(N({sl:450, aw:0}), {sl:450, aw:0});
  eq(N({bx:80, bn:20, sp:8000, re:14, ox:95, im:40, iv:10, bc:60, bd:70}), null, 'ohne Uhr-Tag (kein Stress, Schlaf, HFV) keine Werte, die aus Fahrten stammen könnten'); eq(N({kg:72, vo:55}), {kg:72, vo:55}, 'Gewicht und VO2max bleiben');
  eq(N({sl:450, ss:0, sb:900, bw:101, aw:61}), {sl:450}, 'Grenzen Schlafwert, Schlafbedarf, Aufwachwert, Aufwachen');
  /* Abruf: Kurve nur im Arbeitsspeicher, neue Werte im Speicher und in der Sicherung */
  const b = await htNetz(HT_OK), t0 = Date.now() - 6e5; b.$(`__antw = () => ({...${htNacht(HT)}, tage:[{d:'${HT}', rh:50, st:30, xr:370, xl:290, im:30, iv:20}], tag:[{d:'${HT}', bw:81, bs:57}], kurve:[[${t0 - 9e5}, 40], [${t0}, 60], ['x', 3], [${t0}, 101]]})`);
  eq((await b.w.hgSync()).ok, true); eq(stable(b.$('S.hg.d[iso(0)]')), stable({sl:480, hv:60, rh:50, st:30, xr:370, xl:290, im:30, iv:20, bw:81, bs:57}));
  eq(b.$('hgKurve.p'), [[t0 - 9e5, 40], [t0, 60]], 'nur gültige Punkte'); ok(!/kurve|"p":\[\[/.test(b.store()[b.$('K')]), 'Kurve nicht im Speicher'); ok(!('kurve' in b.$('S.hg')));
  ok(/"bw":81/.test(b.$('JSON.stringify(S)')), 'Teil des Zustands und damit der Sicherungsdatei'); const st = b.store(); b.w.hgWiderruf(); eq(b.$('hgKurve'), null, 'Widerruf löscht auch die Kurve'); [a, b].forEach(q => q.noErrors());
  const c = await boot({now:aeThu, store:st}); eq(c.$('hgSt().d[iso(0)].bw'), 81, 'nach dem Neustart da'); eq(c.$('hgKurve'), null, 'Kurve nach dem Neustart weg'); c.noErrors();
});

test('F57 Ruhepuls: Konto nur mit Fahrten (kein Schlaf, Ruhepuls = Fahrtminimum) zeigt nirgends einen Ruhepuls; Altdaten werden ausgefiltert', async () => {
  const a = await htNetz(HT_OK), tage = []; for (let i = 0; i < 40; i++) tage.push({d:htPlus(HT, -i), rh:96 + (i % 5), ...(i % 3 ? {} : {rm:1})});
  a.$(`__antw = () => ({tage:${JSON.stringify(tage)}, vo2:[{d:'${HT}', v:55}], fehlt:[]})`); eq((await a.w.hgSync()).ok, true);
  eq(a.$('Object.values(S.hg.d).filter(x => x.rh != null || x.rm || x.rr).length'), 0, 'nichts gespeichert'); ok(!/"rh":/.test(a.store()[a.$('K')]), 'auch nicht im Speicher');
  eq(a.$('hgHeute().w.rh.v'), null); eq(htK(a), null, 'keine Karte auf Heute');
  a.$("hgAuf = {s:true, b:true, a:true, v:true}; navGo('state'); goPg('shg')"); const t = a.w.document.getElementById('app').textContent;
  ok(!/Schläge\/Min\.|\b9[6-9]\b|\b100\b/.test(t.replace(/VO2max[^]*?55/, '')), 'kein Wert um 100 auf der Seite'); ok(/Keine Werte der Nacht gefunden/.test(t) && /Garmin-Uhr, die du auch nachts trägst/.test(t) && /Werte aus Radfahrten zählen hier nicht\./.test(t), 'klarer Leerzustand');
  eq(a.w.document.getElementById('fx-hgverl'), null, 'kein Verlauf'); eq(a.w.document.getElementById('hg-cl-rh'), null, 'kein Ruhepuls im Vorlesetext');
  ok(!/Ruhepuls/.test(a.$('JSON.stringify(coPack())')) || !/"rh":9/.test(a.$('JSON.stringify(coPack())')), 'nicht im Coach-Paket');
  /* Altdaten von vor F57: Ruhepuls ohne Schlaf oder als Tagesminimum */
  const alt = {v:1, last:Date.now(), d:{[htPlus(HT, -1)]:{rh:98}, [htPlus(HT, -2)]:{rh:44, rm:1, sl:480}, [htPlus(HT, -3)]:{rh:50, sl:480}, [htPlus(HT, -4)]:{rh:62, rr:1}}};
  a.$(`S.hg = ${JSON.stringify(alt)}; save()`); const b = await boot({now:aeThu, store:a.store()});
  eq(stable(b.$('hgSt().d')), stable({[htPlus(HT, -2)]:{sl:480, rx:1}, [htPlus(HT, -3)]:{rh:50, sl:480}}), 'nur Ruhepulse mit Schlaf bleiben (verworfener mit Merker rx), auch restingHeartRate ohne Schlaf fällt weg'); b.$('save()'); ok(!/"rh":98|"rm":/.test(b.store()[b.$('K')]), 'beim nächsten Speichern entfernt');
  eq(b.$(`hgStufe(hgSt().d, '${htPlus(HT, -3)}').w.rh.v`), 50, 'mit Schlaf zählt er wie bisher'); [a, b].forEach(q => q.noErrors());
});

test('F57 Ansicht: Abschnitte, Pflichtsätze, Balken mit Vorlesetext, Tageswerte von gestern; keine Wirkung auf Einschätzung, Coach-Paket und KI-Wörter', async () => {
  const a = await aeApp({on:false}); htSetz(a, {w:{...HT_HVD}}); const vor = a.$('JSON.stringify([hgHeute(), hgOvl(), coPack(), hgKiWort()])');
  a.$(`Object.keys(S.hg.d).forEach(k => Object.assign(S.hg.d[k], ${JSON.stringify(HT_F57)})); hgKurve = {at:Date.now(), p:[[Date.now() - 864e5, 30], [Date.now() - 4e7, 80], [Date.now(), 55]]}; render()`);
  eq(a.$('JSON.stringify([hgHeute(), hgOvl(), coPack(), hgKiWort()])'), vor, 'Einschätzung, Überlastungszeichen, Coach-Paket und KI-Wörter gleich'); eq(a.$('HG_KERN'), ['sl', 'hv', 'rh']);
  a.$("hgAuf = {s:true, b:true, a:true, v:true}; navGo('state'); goPg('shg')"); const D = a.w.document, tx = id => D.getElementById(id).innerText.replace(/\s+/g, ' ');
  ['fx-hgschlaf', 'fx-hgbb', 'fx-hgakt'].forEach(id => eq((D.querySelector('#' + id + ' .hg-pfl') || {textContent:id + ' fehlt: ' + D.getElementById('app').textContent.slice(0, 300)}).textContent, 'Schätzungen von Garmin, nur zur Ansicht. Sie zählen nicht in die Einschätzung.', id + ': Pflichtsatz als erste Zeile'));
  ok(/Schlafphasen kann die Uhr nur ungefähr erkennen\./.test(tx('fx-hgschlaf')) && D.querySelector('#fx-hgschlaf .fnm'), 'Fußnote an den Schlafphasen');
  eq(D.getElementById('hg-ph-txt').textContent, 'Tiefschlaf 1:20 Std., Leichtschlaf 5:00 Std., REM 1:40 Std., Wach 0:25 Std.'); ok(/Aufgewacht: 2-mal/.test(tx('fx-hgschlaf')) && /7-Tage-Mittel: tief 1:20, leicht 5:00, REM 1:40, wach 0:25 Std\./.test(tx('fx-hgschlaf')));
  eq(D.getElementById('hg-sd-txt').textContent, 'Ruhe 6:10 Std., Niedrig 4:50 Std., Mittel 1:50 Std., Hoch 0:40 Std., Aktivität 1:50 Std., Keine Messung 0:43 Std.'); ok(D.querySelector('#fx-hgbb pattern#hg-sx5'), 'Aktivität schraffiert');
  ok(/Body Battery beim Aufwachen 81 · 7-Tage-Mittel 81 heute/.test(tx('fx-hgbb')) && /Geladen im Schlaf \+57 heute/.test(tx('fx-hgbb')) && /Geladen \/ verbraucht \+67 \/ −74 gestern/.test(tx('fx-hgbb')) && /Stressdauer gestern/.test(tx('fx-hgbb')), tx('fx-hgbb').slice(0, 400));
  ok(D.getElementById('hg-bk-txt') && /letzte 24 Stunden/.test(tx('fx-hgbb')), 'Kurve der letzten 24 Std.'); ok(/Intensitätsminuten, letzte 7 Tage 300 bis gestern/.test(tx('fx-hgakt')) && /Mäßig 180 Min\., intensiv 120 Min\. Werte an 6 von 7 Tagen\./.test(tx('fx-hgakt')), tx('fx-hgakt').slice(0, 300));
  ok(!/Ziel|% vom|Stressful|GOOD|gut|schlecht/.test(tx('fx-hgschlaf') + tx('fx-hgbb') + tx('fx-hgakt')), 'kein Ziel, keine Wertung, keine Garmin-Texte'); ok(/Das ist keine Diagnose und kein Medizinprodukt\./.test(tx('fx-hg')));
  eq(D.querySelectorAll('#fx-hgakt svg.hg-ch .hg-bar').length > 0, true, 'Intensitätsminuten als Balken'); ok(!/Schlafwert|Schlafbedarf/.test(tx('fx-hgschlaf')), 'ohne Werte kein Schlafwert und kein Schlafbedarf');
  a.$(`S.hg.d[iso(0)].ss = 82; S.hg.d[iso(0)].sb = 480; render()`); ok(/Schlafwert \(Garmin\) 82/.test(tx('fx-hgschlaf')) && /Schlafbedarf laut Garmin 8:00 Std\./.test(tx('fx-hgschlaf')), 'mit belegtem Feld sichtbar, nur als Zahl');
  a.$('S.hg.d[iso(0)].pt = 30; render()'); ok(!D.getElementById('hg-ph-txt') || D.getElementById('hg-ph-txt').textContent !== 'Tiefschlaf 0:30 Std., Leichtschlaf 4:30 Std., REM 1:40 Std., Wach 0:25 Std.', 'Phasen, die nicht zur Schlafdauer passen (über 15 Min.), erscheinen nicht');
  [...D.querySelectorAll('#fx-hgschlaf button, #fx-hgbb button, #fx-hgakt button, details > summary')].forEach(b => ok(b.getBoundingClientRect().height >= 44, 'Tippfläche ' + b.innerText));
  a.w.__iMiss = new Map(); await a.en(); a.$('render()'); eq([...a.w.__iMiss.keys()], [], 'englisch vollständig'); ok(/Estimates from Garmin, for viewing only\. They do not count towards the assessment\./.test(D.getElementById('fx-hgbb').textContent) && /Your watch can only roughly detect sleep stages\./.test(D.getElementById('fx-hgschlaf').textContent), 'Pflichtsätze auf Englisch');
  a.noErrors();
});

test('F57 Heute, Umbenennung, Zustimmung und Hinweis: höchstens 4 Werte auf Heute, Tippen öffnet die Seite; nirgends „Nachtwerte“; Zustimmungen gelten weiter; Hinweis einmal', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$('S.hg.d[iso(0)].bw = 81; S.hgHw = {at:1}');
  a.$('navGo(null)'); const wz = () => a.w.document.getElementById('hg-wz'); eq([...wz().querySelectorAll('.hg-w')].map(htVorl), ['Schlaf 8:00 Stunden letzte Nacht', 'HFV · 7 Tage 60 ms normal, vor 6 Tagen 60 ms', 'Ruhepuls 50 /min normal, vor 6 Tagen 50 /min', 'Body Battery, Schätzung 81 morgens'], 'F58/F62: Werte, Vorlesetext mit Zusatz und Verlauf'); /* F61: jeder Wert ist ein eigener Knopf (Name für Vorleseprogramme = Name, Zahl, Zusatz), jeder öffnet die Gesundheitsdaten */
  const kn = () => [...wz().querySelectorAll('button')]; eq(kn().map(htVorl), ['Schlaf 8:00 Stunden letzte Nacht', 'HFV · 7 Tage 60 ms normal, vor 6 Tagen 60 ms', 'Ruhepuls 50 /min normal, vor 6 Tagen 50 /min', 'Body Battery, Schätzung 81 morgens'], 'je Wert ein Knopf mit Name und Zahl');
  ok(kn().every(b => b.getAttribute('onclick') === "goPg('shg')" && !b.getAttribute('aria-hidden')), 'jeder Knopf öffnet die Gesundheitsdaten');
  eq(a.w.document.querySelector('#fx-hswg .hg-fn').textContent, '* Schätzung von Garmin, zählt nicht in die Einschätzung.', 'Fußnote zu Body Battery');
  ok(kn().every(b => b.getBoundingClientRect().height >= 44) && wz().getBoundingClientRect().width <= 375, 'Tippfläche, passt in 375 pt'); kn()[1].click(); eq(a.$('pg'), 'shg', 'öffnet die Gesundheitsdaten');
  a.$('delete S.hg.d[iso(0)].bw; S.hg.d[iso(0)].rm = 1; navGo(null)'); eq([...wz().querySelectorAll('.hg-w')].map(htVorl), ['Schlaf 8:00 Stunden letzte Nacht', 'HFV · 7 Tage 60 ms normal, vor 6 Tagen 60 ms', 'Ruhepuls – ohne Schlaf', 'Woche 0/4 erledigt'], 'Tagesminimum nie (leerer Ring „–“); ohne Body Battery in 14 Tagen kein Ring, F61: an Platz 4 „Woche“'); eq(a.w.document.querySelector('#fx-hswg .hg-fn'), null, 'und keine Fußnote');
  ok(!/Readiness|Bereitschaft/.test(a.w.document.getElementById('fx-hgk').textContent), 'kein nachgebautes Training Readiness');
  /* Umbenennung: Heute, Fortschritt, Seite, Hinweis in „Wusstest du schon?“, Datenschutz, Coach-Einstellungen; deutsch und englisch */
  const sicht = () => { a.$('navGo(null)'); let t = a.text(); a.$("navGo('state')"); t += a.text(); a.$("hgAuf = {s:true, b:true, a:true, v:true}; goPg('shg')"); t += a.w.document.getElementById('app').textContent; return t + DYK_T(); }, DYK_T = () => a.$("DYK.filter(x => /^hg/.test(x[0])).map(x => trText(x[1]) + trText(x[2])).join(' ')") + a.$("trText(lglDs().replace(/<[^>]+>/g, ''))");
  let t = sicht(); ok(!/Nachtwert/.test(t), 'kein „Nachtwerte“: ' + (t.match(/.{40}Nachtwert.{20}/) || [''])[0]); ok(/Gesundheitsdaten/.test(t));
  await a.en(); t = sicht(); ok(!/\b[Nn]ight values|Nachtwert/.test(t), 'kein „night values“: ' + (t.match(/.{40}ight values.{20}/) || [''])[0]); ok(/Health data/.test(t)); a.w.setLang('de');
  /* Zustimmungen von vor dem Update gelten weiter, ohne neue Abfrage */
  a.$("S.hgKi = {at:1, v:1}; S.coach.team = 'x'; delete S.hgHw; save()"); const b = await boot({now:aeThu, store:a.store()}); eq(b.$('[hgOk(), !!(S.hgKi && S.hgKi.v === 1)]'), [true, true]);
  b.$("navGo('state'); goPg('shg')"); ok(b.w.document.getElementById('fx-hgneu'), 'Hinweis auf die weiteren Werte'); ok(!b.w.document.getElementById('hgJaB'), 'keine neue Zustimmung');
  ok(/Schlafphasen, Body Battery, Stressdauer und Intensitätsminuten/.test(b.w.document.getElementById('fx-hgneu').textContent) && b.w.document.querySelector('#fx-hgneu button').getBoundingClientRect().height >= 44);
  b.w.hgNeuZu(); eq(b.w.document.getElementById('fx-hgneu'), null, 'geschlossen'); const c = await boot({now:aeThu, store:b.store()}); c.$("navGo('state'); goPg('shg')"); eq(c.w.document.getElementById('fx-hgneu'), null, 'bleibt zu');
  c.$('delete S.hgOk; delete S.hgHw; render()'); c.w.hgZustimmen(); c.$('render()'); eq(c.w.document.getElementById('fx-hgneu'), null, 'neue Zustimmung: kein Hinweis');
  const dk = c.$("DYK.find(x => x[0] === 'hgab')"); ok(dk && dk[3] === 'dykHgAb()', 'Hinweis in „Wusstest du schon?“'); c.w.dykHgAb(); await c.tick(150); eq(c.$('pg'), 'shg'); ok(c.$('hgAuf.b') === true && (!c.w.document.getElementById('fx-hgbb') || c.w.document.getElementById('fx-hgbb').open), 'Anker auf den Abschnitt');
  [a, b, c].forEach(q => q.noErrors());
});

test('F57 Korrekturrunde 1: ohne Uhr weder Ruhepuls (auch nicht aus restingHeartRate) noch Body Battery; mit Schlaf bleibt alles; Englisch der Kurve, Aufwachen, Satz zu Gewicht/VO2max, Sprungziel, Widerruf', async () => {
  /* K1 + K2: Konto nur mit Fahrten. restingHeartRate = Fahrtminimum, Body Battery und Kurve liefert Garmin trotzdem */
  const a = await htNetz(HT_OK), t0 = Date.now() - 6e5, tage = [], tag = [HT, htPlus(HT, -1)].map(d => ({d, bw:60, bs:20, rr:55, rn:55}));
  for (let i = 0; i < 40; i++) tage.push({d:htPlus(HT, -i), rh:55 + (i % 4), bx:70, bn:20, sp:300});
  a.$(`__antw = () => ({tage:${JSON.stringify(tage)}, tag:${JSON.stringify(tag.concat([{d:'${HT}', rr:52, rn:48}]))}, kurve:[[${t0 - 9e5}, 40], [${t0}, 60]], vo2:[{d:'${HT}', v:55}], fehlt:[]})`); eq((await a.w.hgSync()).ok, true);
  eq(a.$('Object.values(S.hg.d).filter(x => ["rh", "rm", "rr", "bw", "bs", "bx", "bn", "sp"].some(k => x[k] != null)).length'), 0, 'weder Ruhepuls noch Body Battery noch Schritte gespeichert'); eq(a.$('hgKurve'), null, 'keine Kurve');
  a.$("hgAuf = {s:true, b:true, a:true, v:true}; navGo('state'); goPg('shg')"); const D = a.w.document;
  eq(D.getElementById('fx-hgbb'), null, 'kein Abschnitt „Body Battery und Stress“'); eq(D.getElementById('hg-bk-txt'), null); eq(D.getElementById('hg-cl-rh'), null); eq(htK(a), null, 'nichts auf Heute');
  a.$("hgAuf = {a:true}; navGo('state'); goPg('shg')"); ok(/VO2max: ohne Einfluss auf Plan, FTP oder Watt pro Kilogramm\./.test(D.getElementById('fx-hgakt').textContent) && !/Gewicht und VO2max/.test(D.getElementById('fx-hgakt').textContent), 'K9: Satz nur mit den gezeigten Werten');
  a.w.dykHgAb(); await a.tick(150); eq(a.$('pg'), 'shg', 'K10: Sprungziel auch ohne Abschnitt'); ok(D.getElementById('fx-hg'), 'Anker der Seite');
  /* Uhrträger: Schlaf am selben Tag, restingHeartRate ungleich Minimum hebt das Tagesminimum auf */
  const b = await htNetz(HT_OK); b.$(`__antw = () => ({...${htNacht(HT)}, tage:[{d:'${HT}', rh:44, rm:1, st:30, bx:80, bn:20}], tag:[{d:'${HT}', bw:81, bs:57, rr:49, rn:44}], kurve:[[${t0 - 9e5}, 40], [${t0}, 60]]})`); eq((await b.w.hgSync()).ok, true);
  eq(stable(b.$('S.hg.d[iso(0)]')), stable({sl:480, hv:60, rh:49, rr:1, st:30, bx:80, bn:20, bw:81, bs:57}), 'mit Uhr alles da'); eq(b.$('hgHeute().w.rh.v'), 49); ok(b.$('!!hgKurve'), 'Kurve mit Uhr-Tag');
  b.$("navGo(null)"); eq([...b.w.document.querySelectorAll('#hg-wz .hg-w')].map(htVorl), ['Schlaf 8:00 Stunden im Aufbau', 'HFV · 7 Tage – zu wenige Werte', 'Ruhepuls 49 /min im Aufbau', 'Body Battery, Schätzung 81 morgens'], 'F58: Ringe mit nur einer Nacht: im Aufbau, HFV zu wenige Werte');
  /* K4: Englisch der Kurve und des Aufwachens */
  b.$(`S.hg.d[iso(0)] = {...S.hg.d[iso(0)], pt:80, pl:300, pr:100, pw:25, aw:2}; S.hgHw = {at:1}`); b.w.__iMiss = new Map(); await b.en(); b.$("hgAuf = {s:true, b:true, a:true, v:true}; navGo('state'); goPg('shg')");
  const E = b.w.document; ok(/24 h ago/.test(E.querySelector('.hg-bkx').textContent) && /latest/.test(E.querySelector('.hg-bkx').textContent), 'Achse übersetzt: ' + E.querySelector('.hg-bkx').textContent); ok(/Woke up 2 times/.test(E.getElementById('fx-hgschlaf').textContent), 'Aufwachen übersetzt');
  ok(E.querySelector('#fx-hgschlaf .fnst').previousElementSibling.classList.contains('hg-lg'), 'K8: Fußnote direkt unter den Schlafphasen'); eq([...b.w.__iMiss.keys()], [], 'englisch vollständig'); b.w.setLang('de');
  /* K11: Widerruf löscht auch den Merker des Hinweises */
  b.w.hgWiderruf(); eq(b.$('[S.hg, S.hgOk, S.hgHw]'), [undefined, undefined, undefined]); [a, b].forEach(q => q.noErrors());
});

/* Fehlerkorrektur: Body Battery auf „Heute“ zeigt den aktuellen Wert aus der Kurve (von heute, höchstens 3 Std. alt), sonst den Aufwachwert */
const htBb = a => { a.$('navGo(null)'); const e = a.w.document.querySelector('#hg-wz .hg-k-bb'); return e ? htVorl(e) : null; };
test('Body Battery auf Heute: aktueller Wert mit Uhrzeit bzw. „jetzt“, alt oder ohne Kurve „morgens“', async () => {
  const a = await aeApp({on:false}); htSetz(a); a.$('S.hg.d[iso(0)].bw = 81; save()'); const n = a.$('Date.now()'), hm = ms => a.$(`(() => { const t = new Date(${ms}); return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); })()`);
  eq(htBb(a), 'Body Battery, Schätzung 81 morgens', 'ohne Kurve: Aufwachwert');
  a.$(`hgKurve = {at:${n}, p:[[${n} - 2 * 36e5, 60], [${n} - 30 * 60e3, 14]]}`); eq(htBb(a), `Body Battery, Schätzung 14 aktuell, Stand ${hm(n - 30 * 60e3)}`, 'aktuell mit Uhrzeit');
  eq(a.$("document.querySelector('#hg-wz .hg-k-bb .hg-rgz').textContent"), '14'); ok(a.$("!!document.querySelector('#hg-wz .hg-k-bb .hg-rgf')"), 'Ring gefüllt');
  a.$(`hgKurve = {at:${n}, p:[[${n} - 2 * 36e5, 60], [${n} - 10 * 60e3, 15]]}`); eq(htBb(a), 'Body Battery, Schätzung 15 aktuell, Stand jetzt', 'bis 20 Min.: „jetzt“');
  a.$(`hgKurve = {at:${n}, p:[[${n} - 5 * 36e5, 60], [${n} - 3 * 36e5 - 60e3, 15]]}`); eq(htBb(a), 'Body Battery, Schätzung 81 morgens', 'älter als 3 Std.: Aufwachwert');
  ok(/Schätzung von Garmin/.test(a.w.document.querySelector('#fx-hswg .hg-fn').textContent), 'Fußnote bleibt');
  a.w.__iMiss = new Map(); await a.en(); a.$(`hgKurve = {at:${n}, p:[[${n} - 10 * 60e3, 15]]}`); a.$('navGo(null)'); await a.tick(60); eq([...a.w.__iMiss.keys()], [], 'englisch vollständig'); ok(/now/.test(htBb(a)), 'EN: now');
  a.noErrors();
});
test('Body Battery nach Neustart: einmal sofort holen trotz Abstand, nicht noch einmal im selben Lauf, keine Schleife ohne Kurve; Heute wird neu gezeichnet', async () => {
  const kurve = `kurve:[[Date.now() - 36e5, 30], [Date.now() - 5 * 60e3, 22]]`, antw = k => `({schlaf:[{d:'${HT}', s:28800, e:'${HT}T06:30:00.0'}], hfv:[{d:'${HT}', v:60}], tage:[{d:'${HT}', rh:50, st:30}], ${k ? kurve + ', ' : ''}fehlt:[]})`;
  const a = await htNetz(HT_OK); htSetz(a); a.$("S.hg.d[iso(0)].bw = 81; S.hg.last = Date.now(); S.hg.tryAt = Date.now() - 5 * 60e3; hgKurve = null; save(); navGo(null)");
  eq(a.w.hgOffen(a.$('S.hg')), false, 'Nacht vollständig'); ok(a.w.hgFaellig(), 'Kurve fehlt nach Neustart: sofort fällig trotz Abstand');
  a.$(`__antw = () => ${antw(true)}`); ok(a.w.hgAuto(0)); await until(a, () => a.$('__ruf.length') === 1 && !a.$('hgBusy'));
  ok(/^Body Battery, Schätzung 22 aktuell, Stand jetzt$/.test(htVorl(a.w.document.querySelector('#hg-wz .hg-k-bb'))), 'Heute nach dem Abruf neu gezeichnet: ' + htVorl(a.w.document.querySelector('#hg-wz .hg-k-bb')));
  eq(a.w.hgFaellig(), false, 'danach Tagesabstand');
  a.$('hgKurve = null; S.hg.tryAt = Date.now() - 5 * 60e3'); eq(a.w.hgFaellig(), false, 'im selben Lauf nicht noch einmal');
  /* Garmin liefert keine Kurve: ein Sonderabruf, dann nur noch im Tagesabstand */
  const b = await htNetz(HT_OK); htSetz(b); b.$(`S.hg.last = Date.now(); S.hg.tryAt = Date.now() - 60e3; hgKurve = null; __antw = () => ${antw(false)}; save()`); ok(b.w.hgFaellig()); await b.w.hgSync(); eq(b.$('hgKurve'), null);
  b.setNow(aeThu + b.$('HG_TAG_MS') - 60e3); eq(b.w.hgFaellig(), false, 'keine Schleife ohne Kurve'); b.setNow(aeThu + b.$('HG_TAG_MS')); eq(b.w.hgFaellig(), true, 'regulär im Tagesabstand');
  a.noErrors(); b.noErrors();
});

/* V296: Morgenwerte stehen unter Gesundheitsdaten, nicht mehr unter FTP und Leistung */
test('Morgenwerte: Zeile unter Gesundheitsdaten mit und ohne Garmin, Eintragen, Zurück, Suche; nicht mehr unter FTP und Leistung', async () => {
  const a = await aeApp({on:false}), Z = '#fx-hghand button', q = s => a.w.document.querySelector(s);
  a.$("navGo('state'); goPg('sperf')"); ok(!/Morgenwerte/.test(a.text()), 'nicht unter FTP und Leistung');
  a.$("navGo('state'); goPg('shg')"); ok(q(Z) && /Ruhepuls, HFV und Schlaf selbst eintragen/.test(q(Z).textContent), 'ohne Zustimmung'); ok(q(Z).getBoundingClientRect().height >= 44, 'Tippfläche');
  q(Z).click(); eq(a.$('pg'), 'pmor'); q('#moHr').value = '51'; q('#moHrv').value = '62'; a.w.morSave(); eq(a.$('S.mo[iso(0)].hr'), 51); eq(a.$('S.mo[iso(0)].hrv'), 62);
  a.$('NV.length = 0'); eq(a.$('nvZiel()'), 'shg', 'Zurück führt zu Gesundheitsdaten');
  a.$("goPg('shg')"); ok(/Für heute eingetragen/.test(q(Z).textContent), 'Stand');
  htSetz(a); a.$("navGo('state'); goPg('shg')"); ok(q('#fx-hgkern') && q(Z), 'auch mit Garmin-Werten');
  for (const w of ['Morgenwerte', 'Ruhepuls', 'HFV', 'hrv', 'Ruhepuls eintragen']) ok(a.w.srFind(w).some(h => h.k === 'pmor'), 'Suche: ' + w);
  a.$("navGo('more')"); a.w.srFind('Morgenwerte')[0].go(); eq(a.$('pg'), 'pmor', 'Treffer öffnet die Eingabe'); a.noErrors();
});
