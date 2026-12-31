/* Strecken bereits abgerufener Garmin-Fahrten still im Hintergrund nachladen (27b-strecke.js: trkAuto, trkNach, trkLade, trkFetch).
   Soll: Fahrten der letzten 365 Tage mit Garmin-Kennung, draußen, ohne Eintrag in IndexedDB, neueste zuerst, eine nach der anderen
   mit Pause, höchstens TRKA.proTag Abrufe je Kalendertag. Nur verbunden, mit bestätigten Garmin-Bedingungen, mit Netz und sichtbar.
   Fehler beenden den Lauf still (eine Stunde Ruhe), kein render() außer auf der Seite genau dieser Fahrt.
   WICHTIG: Kein Test ruft Garmin oder Kartenkacheln ab. snStub ersetzt gmRide; mapUrl ersetzt die Testumgebung (lib/harness.js) und kaStub (karte.test.js).
   Nutzt Helfer aus karte.test.js (kaStub, kaBox, kaNetz, kaFremd). */
R.file = 'strecke-nachladen';
const SN_ZK = 'relentless.trk.auto', SN_HEUTE = '2026-11-11';
/* Garmin-Attrappe: zählt Abrufe (__got), Beginn und Ende (__ab), gleichzeitige Abrufe (__maxLauf). __modus[gid]: rate, auth, tool, kaputt,
   leer (weder Höhe noch GPS), nurpw (Leistung ohne Höhe und GPS). __bei[gid]: einmalige Aktion während des Abrufs. __dauer: Dauer in ms */
function snStub(a){
  a.$(`window.__got = []; window.__ab = []; window.__modus = {}; window.__bei = {}; window.__dauer = 0; window.__lauf = 0; window.__maxLauf = 0; window.__ohneWatt = false;
    window.snPts = (art, n) => { const pts = []; let t = 1.7e9; for (let i = 0; i < (n || 3000); i++) pts.push(art === 'leer' ? {t:t++, h:120} : art === 'nurpw' ? {t:t++, p:200, h:140}
      : {t:t++, ...(window.__ohneWatt ? {} : {p:200}), h:140, d:i * 8, a:300 + i / 20, lat:(art === 'gps2' ? 48 : 50) + i * 1e-4, lon:7 + Math.sin(i / 200) * .01}); return pts; };
    window.snF = (k, t, x) => ({id:'i' + k, gid:String(k), d:iso(-t), n:'Fahrt ' + k, km:40, hm:300, sec:5400, np:200, hr:140, imp:1, ts:iso(-t) + 'T10:00:00Z', ...(x || {})});
    window.snSicht = v => { if (v == null) delete document.visibilityState; else Object.defineProperty(document, 'visibilityState', {configurable:true, get:() => v}); };
    window.snNetz = on => { if (on == null) delete navigator.onLine; else Object.defineProperty(navigator, 'onLine', {configurable:true, get:() => on}); };
    gmRide = async g => { const id = String(g.id), m = __modus[id]; __got.push(id); __lauf++; __maxLauf = Math.max(__maxLauf, __lauf); const t0 = performance.now();
      try { if (__bei[id]) { const f = __bei[id]; delete __bei[id]; f(); } if (__dauer) await new Promise(r => setTimeout(r, __dauer));
        if (m === 'rate') throw new GmErr('rate', 'Zu viele Abrufe'); if (m === 'auth') throw new GmErr('auth', 'Garmin-Anmeldung abgelaufen.');
        if (m === 'tool') throw new GmErr('tool', 'Die Fahrt enthält keine Aufzeichnung.'); if (m === 'kaputt') throw new TypeError('Datei nicht lesbar');
        return {r:{pts:snPts(m), ses:[], name:'x'}, name:'x'}; } finally { __lauf--; __ab.push([id, t0, performance.now()]); } };`);
}
/* Verbunden, Bedingungen bestätigt, gerade abgeglichen (sonst startet der automatische Abgleich), kurze Wartezeiten */
function snVerb(a){
  a.w.localStorage.setItem('relentless.garmin.key', 'TESTSCHLUESSEL');
  a.$("TRKA.start = 5; TRKA.pause = 5; TRKA.takt = 5; S.gmBed = {v:1, at:1}; S.gm = {mode:'web', ok:true, last:new Date().toISOString()}; gmCall = async () => ({activities:[]}); save()");
}
async function snApp(o = {}){
  const a = await boot(); kaStub(a);
  makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-06-20', ftp:250, hours:8, weight:72, ...(o.plan || {})}); a.$('cheerShow = null');
  snVerb(a); snStub(a); return a;
}
const snDb = (a, id) => a.$(`trkGetDb(${JSON.stringify(id)})`);
const snKeys = async a => (await a.$('trkKeys()')).slice().sort();
const snGot = a => a.$('__got.slice()');
const snZahl = a => JSON.parse(a.w.localStorage.getItem(SN_ZK) || 'null');
/* Auf die Strecke in IndexedDB warten (trkNach wird nicht abgewartet) */
async function snSpur(a, id, ms = 3000){ const t0 = performance.now(); for (;;) { const v = await snDb(a, id); if (v && v.n) return v; if (performance.now() - t0 > ms) return v || null; await a.tick(20); } }
/* render() zählen */
const snZaehlRender = a => a.$('window.__rn = 0; if (!window.__r0) { window.__r0 = render; render = function(){ window.__rn++; return __r0.apply(this, arguments); }; }');
const snTrk = a => a.w.document.getElementById('fx-trk');
const snKnopf = a => { const el = snTrk(a); return el ? [...el.querySelectorAll('button')].find(b => /^(Von Garmin laden|Load from Garmin)$/.test(b.textContent.trim())) : null; };
async function snAuf(a, id){ a.w.navGo('logbook'); a.w.lbOpenRide(id); await a.spurDa(); await a.tick(60); }

test('Auswahl: neueste zuerst; ausgelassen werden Fahrten über 365 Tage, Rollenfahrten, Dateifahrten ohne Garmin-Kennung, Fahrten mit Strecke und mit Merker', async () => {
  const a = await snApp();
  a.$(`S.arch = [snF(102, 40), snF(101, 3), snF(103, 365), snF(104, 366), snF(105, 5, {in:1}), {id:'f1', d:iso(-6), n:'Datei', km:40, hm:300, sec:5400, np:200}, snF(106, 10), snF(107, 20), snF(108, 25), snF(109, 200)];
    S.man = [{id:'m1', gid:'901', src:'garmin', n:'Heute früh', day:iso(-1), ts:iso(-1) + 'T07:00:00Z', sec:5400, km:40, hm:300, np:200, tss:80}];
    S.hist = [{id:'h1', gid:'902', src:'garmin', n:'Einstieg', day:iso(-50), ts:iso(-50) + 'T07:00:00Z', sec:5400, km:40, hm:300, np:200, tss:80}]; save()`);
  await a.$("trkPut('i106', {...trkMake({pts:snPts('gps2')}), at:123})"); await a.$("trkPut('i107', {v:1, n:0, x:1, at:124})"); await a.$(`trkPut('i108', {v:1, n:0, x:2, at:${NOW0 - 29 * 864e5}})`); /* 29 Tage alt: gilt noch (nach 30 Tagen nicht mehr, eigener Test) */
  const vor = stable(await snDb(a, 'i106'));
  eq(await a.w.trkAuto(), 6, 'Zahl der nachgeladenen Fahrten');
  eq(snGot(a), ['901', '101', '102', '902', '109', '103'], 'neueste zuerst; genau 365 Tage alt gehört noch dazu, 366 nicht mehr');
  for (const id of ['m1', 'i101', 'i102', 'h1', 'i109', 'i103']) { const r = await snDb(a, id); ok(r && r.n > 0 && r.la && r.la.length > 1 && r.a, 'Strecke mit Höhe und GPS gespeichert: ' + id); }
  eq(await snKeys(a), ['h1', 'i101', 'i102', 'i103', 'i106', 'i107', 'i108', 'i109', 'm1'], 'nichts für alte Fahrt, Rollenfahrt und Dateifahrt abgelegt');
  eq(stable(await snDb(a, 'i106')), vor, 'vorhandene Strecke unverändert'); eq((await snDb(a, 'i107')).at, 124, 'Merker x 1 unverändert'); eq((await snDb(a, 'i108')).at, NOW0 - 29 * 864e5, 'Merker x 2 unverändert');
  eq(await a.w.trkAuto(), 0, 'zweiter Lauf: nichts mehr offen'); eq(snGot(a).length, 6, 'zweiter Lauf ohne Abruf');
  /* Die Fahrtseite zeigt die nachgeladene Strecke */
  await snAuf(a, 'i102'); ok(snTrk(a) && snTrk(a).querySelector('svg.trk') && snTrk(a).querySelector('svg.trk-l'), 'Höhenprofil und Streckenlinie auf der Fahrtseite'); eq(snGot(a).length, 6, 'Öffnen holt nichts noch einmal');
  a.noErrors();
});

test('Tagesgrenze: höchstens TRKA.proTag Abrufe je Kalendertag, Zähler in localStorage, neuer Tag zählt neu, kaputter Zähler stört nicht', async () => {
  const a = await snApp(); a.$('TRKA.proTag = 3; S.arch = [1, 2, 3, 4, 5].map(k => snF(100 + k, k * 3)); save()');
  eq(snZahl(a), null, 'vor dem ersten Abruf kein Zähler');
  eq(await a.w.trkAuto(), 3); eq(snGot(a), ['101', '102', '103'], 'die drei neuesten'); eq(snZahl(a), {d:SN_HEUTE, n:3}, 'Zähler');
  eq(await a.w.trkAuto(), 0); eq(snGot(a).length, 3, 'Grenze erreicht: kein weiterer Abruf heute'); eq(snZahl(a), {d:SN_HEUTE, n:3});
  /* 23:59 desselben Tages: weiter gesperrt; 00:01 am nächsten Tag: neuer Zähler */
  a.setNow(at(2026, 11, 11, 23, 59)); eq(await a.w.trkAuto(), 0); eq(snGot(a).length, 3, '23:59: noch derselbe Tag');
  a.setNow(at(2026, 11, 12, 0, 1)); eq(await a.w.trkAuto(), 2); eq(snGot(a), ['101', '102', '103', '104', '105'], 'neuer Tag: der Rest'); eq(snZahl(a), {d:'2026-11-12', n:2}, 'Zähler des neuen Tages');
  /* Grenze genau: proTag − 1 Abrufe gezählt → noch genau einer */
  a.$("S.arch.push(snF(111, 30), snF(112, 31), snF(113, 32)); TRKA.proTag = 4; localStorage.setItem('relentless.trk.auto', JSON.stringify({d:'2026-11-12', n:3})); trkAutoMerk = null");
  eq(await a.w.trkAuto(), 1, 'noch genau ein Abruf'); eq(snGot(a).slice(5), ['111']); eq(snZahl(a), {d:'2026-11-12', n:4});
  /* Zähler von gestern mit hohem Wert, unlesbarer Zähler, unsinnige Zahl: zählt als 0, kein Fehler */
  for (const [roh, id] of [[JSON.stringify({d:'2026-11-11', n:999}), '112'], ['{kaputt', '113']]) {
    a.$(`trkAutoMerk = null; TRKA.proTag = 1; localStorage.setItem('relentless.trk.auto', ${JSON.stringify(roh)})`); const n0 = snGot(a).length;
    eq(await a.w.trkAuto(), 1, 'Zähler ' + roh); eq(snGot(a).slice(n0), [id]); eq(snZahl(a), {d:'2026-11-12', n:1}); }
  a.$("S.arch.push(snF(114, 33)); trkAutoMerk = null; localStorage.setItem('relentless.trk.auto', JSON.stringify({d:'2026-11-12', n:'viele'}))"); eq(await a.w.trkAuto(), 1, 'Zahl unlesbar'); eq(snZahl(a), {d:'2026-11-12', n:1});
  a.noErrors();
});

test('Tagesgrenze gilt auch, wenn localStorage nicht beschreibbar ist (Zähler im Arbeitsspeicher)', async () => {
  const a = await snApp(); a.$('TRKA.proTag = 2; S.arch = [1, 2, 3, 4].map(k => snF(100 + k, k * 3)); save()');
  a.$("window.__set0 = localStorage.setItem; localStorage.setItem = (k, v) => { if (k === 'relentless.trk.auto') throw new Error('voll'); return __set0(k, v); }");
  eq(await a.w.trkAuto(), 2); eq(await a.w.trkAuto(), 0); eq(snGot(a), ['101', '102'], 'auch ohne Speicher höchstens zwei am Tag'); a.noErrors();
});

test('Pause zwischen zwei Abrufen und Wartezeit vor dem ersten', async () => {
  const a = await snApp(); a.$('TRKA.start = 200; TRKA.pause = 150; TRKA.takt = 20; S.arch = [1, 2, 3].map(k => snF(100 + k, k * 3)); save()');
  const t0 = a.w.performance.now(); eq(await a.w.trkAuto(), 3); const Z = a.$('__ab.slice()');
  ok(Z[0][1] - t0 >= 190, `erster Abruf erst nach TRKA.start: ${Math.round(Z[0][1] - t0)} ms`);
  for (let k = 1; k < Z.length; k++) ok(Z[k][1] - Z[k - 1][2] >= 140, `Pause vor Abruf ${k + 1}: ${Math.round(Z[k][1] - Z[k - 1][2])} ms`);
  eq(a.$('__maxLauf'), 1, 'nie zwei Abrufe gleichzeitig'); a.noErrors();
});

test('Kein Doppelabruf: zwei gleichzeitige Läufe, erneuter Start während und nach dem Lauf, Rückkehr in die App', async () => {
  const a = await snApp(); a.$('__dauer = 40; S.arch = [1, 2, 3].map(k => snF(100 + k, k * 3)); save()');
  const p1 = a.w.trkAuto(), p2 = a.w.trkAuto(); await a.tick(60); const p3 = a.w.trkAuto(); a.w.document.dispatchEvent(new a.w.Event('visibilitychange'));
  const N = await Promise.all([p1, p2, p3]); eq(N, [3, 0, 0], 'nur der erste Lauf arbeitet'); await a.tick(120);
  eq(snGot(a), ['101', '102', '103'], 'jede Fahrt genau einmal'); eq(a.$('__maxLauf'), 1); eq(snZahl(a), {d:SN_HEUTE, n:3}, 'Zähler stimmt mit den Abrufen überein');
  eq(await a.w.trkAuto(), 0); a.w.document.dispatchEvent(new a.w.Event('visibilitychange')); await a.tick(150); eq(snGot(a).length, 3, 'erneuter Start: nichts doppelt');
  /* Rückkehr in die App (visibilitychange) startet den Lauf von selbst */
  a.$('S.arch.push(snF(104, 12)); save()'); a.w.document.dispatchEvent(new a.w.Event('visibilitychange'));
  ok(await a.wenn(() => snGot(a).length === 4 && !a.$('trkAutoLauf')), 'Lauf nach Rückkehr in die App'); eq(snGot(a)[3], '104'); ok((await snDb(a, 'i104')).n > 0);
  a.noErrors();
});

test('App-Start: Lauf beginnt von selbst, frühestens nach 5 Sekunden; die Tagesgrenze übersteht den Neustart; ohne Verbindung startet nichts', async () => {
  const a = await snApp(); eq(a.$('trkAutoLauf'), null, 'frische App ohne Garmin: kein Lauf');
  a.$('TRKA.proTag = 3; S.arch = [1, 2, 3, 4, 5].map(k => snF(100 + k, k * 3)); save()'); eq(await a.w.trkAuto(), 3); eq(snZahl(a), {d:SN_HEUTE, n:3});
  /* Neustart mit demselben Speicher (IndexedDB ist im Test je Start leer: Alle fünf Fahrten wären wieder offen, die Grenze lässt nur eine zu) */
  const b = await boot({store:a.store()}); kaStub(b); snStub(b); b.$('TRKA.proTag = 4; cheerShow = null');
  ok(b.$('!!trkAutoLauf'), 'Lauf beim Start begonnen'); eq(b.$('TRKA.start'), 5000, 'Wartezeit nach dem Start: 5 Sekunden');
  await b.tick(3500); eq(snGot(b), [], 'nach 3,5 Sekunden noch kein Abruf');
  ok(await b.wenn(() => snGot(b).length >= 1 && !b.$('trkAutoLauf'), 6000), 'Abruf nach der Wartezeit'); await b.tick(300);
  eq(snGot(b), ['101'], 'genau ein Abruf: 3 von heute zählen weiter'); eq(snZahl(b), {d:SN_HEUTE, n:4}); a.noErrors(); b.noErrors();
});

test('Bedingungen einzeln: nicht verbunden, Bedingungen unbestätigt, offline, unsichtbar → kein einziger Abruf', async () => {
  const a = await snApp(); a.$('S.arch = [1, 2].map(k => snF(100 + k, k * 3)); save()');
  const zu = async was => { eq(await a.w.trkAuto(), 0, was); a.w.document.dispatchEvent(new a.w.Event('visibilitychange')); await a.tick(120); eq(snGot(a), [], was + ': kein Abruf'); eq(a.$('trkAutoLauf'), null, was + ': kein Lauf'); eq(snZahl(a), null, was + ': nichts gezählt'); };
  const gm = "S.gm = {mode:'web', ok:true, last:new Date().toISOString()}";
  for (const [was, an, aus] of [['nicht verbunden', 'S.gm = {}', gm], ['Verbindung nicht geprüft', "S.gm = {mode:'web', ok:false, last:new Date().toISOString()}", gm], ['Altdaten ohne Verbindung', 'delete S.gm', gm],
    ['Bedingungen unbestätigt', 'delete S.gmBed', 'S.gmBed = {v:1, at:1}'], ['Bedingungen in alter Fassung', 'S.gmBed = {v:2, at:1}', 'S.gmBed = {v:1, at:1}'], ['Bedingungen kein Objekt', 'S.gmBed = true', 'S.gmBed = {v:1, at:1}'],
    ['offline', 'snNetz(false)', 'snNetz(null)'], ['unsichtbar', "snSicht('hidden')", 'snSicht(null)']]) { a.$(an); await zu(was); a.$(aus); }
  eq(a.$('trkAutoAus'), false, 'fehlende Bedingungen sind kein Fehler');
  eq(await a.w.trkAuto(), 2, 'Gegenprobe: mit allen Bedingungen'); eq(snGot(a), ['101', '102']); a.noErrors();
});

test('Während des Laufs unsichtbar, offline oder getrennt: Abbruch ohne weiteren Abruf; danach geht es weiter', async () => {
  for (const [was, an, aus] of [['unsichtbar', "snSicht('hidden')", 'snSicht(null)'], ['offline', 'snNetz(false)', 'snNetz(null)'], ['Bedingungen entzogen', 'delete S.gmBed', 'S.gmBed = {v:1, at:1}'], ['Garmin getrennt', 'gmOff()', '']]) {
    const a = await snApp(); a.$(`TRKA.pause = 60; TRKA.takt = 10; S.arch = [1, 2, 3].map(k => snF(100 + k, k * 3)); save(); __bei['101'] = () => { ${an}; }`);
    eq(await a.w.trkAuto(), 1, was + ': die laufende Fahrt wird noch abgelegt'); await a.tick(150); eq(snGot(a), ['101'], was + ': kein weiterer Abruf'); eq(a.$('trkAutoLauf'), null, was + ': Lauf beendet');
    eq(a.$('trkAutoAus'), false, was + ': kein Fehlerzustand');
    if (aus) { a.$(aus); eq(await a.w.trkAuto(), 2, was + ': danach weiter'); eq(snGot(a), ['101', '102', '103']); }
    else { eq(await a.w.trkAuto(), 0); eq(snGot(a), ['101'], 'getrennt bleibt getrennt'); }
    a.noErrors();
  }
  /* mitten in der Pause zwischen zwei Abrufen in den Hintergrund */
  const a = await snApp(); a.$('TRKA.pause = 400; TRKA.takt = 20; S.arch = [1, 2, 3].map(k => snF(100 + k, k * 3)); save()');
  const p = a.w.trkAuto(); ok(await a.wenn(() => a.$('__ab.length') === 1), 'erster Abruf fertig'); await a.tick(100); a.$("snSicht('hidden')");
  const t0 = performance.now(); eq(await p, 1); ok(performance.now() - t0 < 250, 'Pause endet sofort, nicht erst nach ihrer vollen Länge'); await a.tick(450); eq(snGot(a), ['101'], 'in der Pause unsichtbar: kein weiterer Abruf');
  a.noErrors();
});

test('Fahrt inzwischen gelöscht oder auf anderem Weg abgelegt: wird übersprungen', async () => {
  const a = await snApp(); a.$(`S.arch = [1, 2, 3, 4].map(k => snF(100 + k, k * 3)); save(); __bei['101'] = () => { S.arch = S.arch.filter(x => x.id !== 'i102'); trkPut('i103', {...trkMake({pts:snPts('gps2')}), at:77}); }`);
  eq(await a.w.trkAuto(), 2); eq(snGot(a), ['101', '104'], 'gelöschte und schon abgelegte Fahrt ohne Abruf'); eq((await snDb(a, 'i103')).at, 77, 'abgelegte Strecke bleibt'); eq(await snDb(a, 'i102'), undefined, 'nichts für die gelöschte Fahrt');
  a.noErrors();
});

test('Fehler „zu viele Abrufe“: still, kein Merker, keine Meldung, kein weiterer Abruf; nach einer Stunde Ruhe geht es weiter', async () => {
  const a = await snApp(); a.$("ELOG = []; S.arch = [1, 2, 3].map(k => snF(100 + k, k * 3)); save(); __modus['102'] = 'rate'"); a.w.navGo('home'); await a.tick(40);
  const vor = a.voll(); snZaehlRender(a);
  eq(await a.w.trkAuto(), 1); eq(snGot(a), ['101', '102'], 'nach dem Fehler kein weiterer Abruf'); eq(await snDb(a, 'i102'), undefined, 'kein Merker');
  eq(a.voll(), vor, 'Seite unverändert: keine Meldung'); eq(a.$('window.__rn'), 0, 'kein render()'); eq(a.$('gmMsg'), null, 'keine Garmin-Meldung'); eq(a.$('elogRead().length'), 0, 'nichts im Fehlerprotokoll');
  eq(snZahl(a), {d:SN_HEUTE, n:2}, 'auch der fehlgeschlagene Abruf zählt zur Tagesgrenze');
  a.$("delete __modus['102']"); eq(await a.w.trkAuto(), 0); a.w.document.dispatchEvent(new a.w.Event('visibilitychange')); await a.tick(120); eq(snGot(a).length, 2, 'direkt danach: Ruhe');
  eq(a.$('TRKA.ruhe'), 3600000, 'Ruhe: eine Stunde');
  a.setNow(NOW0 + 59 * 60e3); eq(await a.w.trkAuto(), 0); eq(snGot(a).length, 2, 'nach 59 Minuten noch Ruhe');
  a.setNow(NOW0 + 61 * 60e3); eq(await a.w.trkAuto(), 2); eq(snGot(a), ['101', '102', '102', '103'], 'nach einer Stunde: die Fahrt noch einmal, dann die nächste');
  ok((await snDb(a, 'i102')).n > 0); a.noErrors();
});

test('Ruhe nach einem Fehler zählt ab dem Fehler: eine Stunde später startet der nächste Aufruf wieder', async () => {
  const a = await snApp(); a.$("S.arch = [1, 2].map(k => snF(100 + k, k * 3)); save(); __modus['101'] = 'rate'");
  eq(await a.w.trkAuto(), 0); eq(snGot(a), ['101']); a.$("delete __modus['101']");
  /* App bleibt offen, niemand ruft in der Zwischenzeit trkAuto auf; 61 Minuten später kommt die App wieder in den Vordergrund */
  a.setNow(NOW0 + 61 * 60e3); eq(await a.w.trkAuto(), 2, '61 Minuten nach dem Fehler wieder erlaubt'); eq(snGot(a), ['101', '101', '102']); a.noErrors();
});

test('Fehler „Fahrt nicht ladbar“ und Lesefehler: Merker x 2, Lauf endet; der Hintergrundlauf lässt die Fahrt künftig aus, das Öffnen der Fahrt versucht es wieder', async () => {
  for (const art of ['tool', 'kaputt']) {
    const a = await snApp(); a.$(`S.arch = [1, 2, 3, 4].map(k => snF(100 + k, k * 3)); save(); __modus['102'] = '${art}'`); a.w.navGo('home'); await a.tick(40); const vor = a.voll();
    eq(await a.w.trkAuto(), 1, art); eq(snGot(a), ['101', '102'], art + ': Lauf endet nach dem Fehler'); const m = await snDb(a, 'i102'); ok(m && m.v === 1 && m.n === 0 && m.x === 2, art + ': Merker x 2, ' + JSON.stringify(m));
    eq(a.voll(), vor, art + ': keine Meldung'); eq(a.$('gmMsg'), null);
    eq(await a.w.trkAuto(), 0); a.setNow(NOW0 + 61 * 60e3); eq(await a.w.trkAuto(), 2, art + ': nach der Ruhe die übrigen'); eq(snGot(a), ['101', '102', '103', '104'], art + ': die Fahrt mit Merker nicht noch einmal');
    /* Öffnen der Fahrt: ein Versuch wie bisher; schlägt er fehl, steht die Meldung mit Knopf da */
    await snAuf(a, 'i102'); ok(await a.wenn(() => snGot(a).length === 5 && !a.$('trkBusy')), art + ': Öffnen versucht es'); await a.tick(60); eq(snGot(a)[4], '102');
    ok(snTrk(a) && !snTrk(a).querySelector('svg') && snKnopf(a), art + ': Meldung mit Knopf statt Strecke: ' + (snTrk(a) || {}).innerText);
    if (art === 'tool') ok(/Die Fahrt enthält keine Aufzeichnung\./.test(snTrk(a).innerText), 'Meldung von Garmin');
    a.$("delete __modus['102']"); snKnopf(a).click(); ok(await a.wenn(() => !!(snTrk(a) && snTrk(a).querySelector('svg.trk'))), art + ': Knopf lädt die Strecke'); eq(snGot(a).length, 6); ok((await snDb(a, 'i102')).n > 0, art + ': Merker durch Strecke ersetzt');
    if (art === 'tool') a.noErrors();
  }
  /* Anmeldung abgelaufen: liegt nicht an der Fahrt, also kein Merker */
  const b = await snApp(); b.$("S.arch = [1, 2].map(k => snF(100 + k, k * 3)); save(); __modus['101'] = 'auth'"); eq(await b.w.trkAuto(), 0); eq(snGot(b), ['101']); eq(await snDb(b, 'i101'), undefined, 'auth: kein Merker'); eq(b.$('gmMsg'), null, 'auth: keine Meldung'); b.noErrors();
});

test('Datei ohne Höhe und GPS: Merker x 1, kein erneuter Abruf, Fahrtseite zeigt dauerhaft den Hinweis (Deutsch und Englisch)', async () => {
  const a = await snApp(); a.$("S.arch = [snF(101, 3), snF(102, 6), snF(103, 9)]; save(); __modus['101'] = 'leer'; __modus['102'] = 'nurpw'");
  eq(await a.w.trkAuto(), 3, 'Lauf geht nach einer leeren Datei weiter'); eq(snGot(a), ['101', '102', '103']);
  const m1 = await snDb(a, 'i101'), m2 = await snDb(a, 'i102'); ok(m1 && m1.n === 0 && m1.x === 1, 'Merker x 1: ' + JSON.stringify(m1)); ok(m2 && m2.n === 0 && m2.x === 1 && m2.pw && m2.pw.p.length > 100, 'ohne Strecke, aber mit Leistungslinie und Merker');
  eq(await a.w.trkAuto(), 0); eq(snGot(a).length, 3, 'kein erneuter Abruf im Hintergrund');
  for (const id of ['i101', 'i102']) {
    await snAuf(a, id); await a.tick(150); ok(/Diese Fahrt enthält keine Höhen- oder GPS-Daten\./.test(snTrk(a).innerText), id + ': Hinweis, ' + snTrk(a).innerText); ok(!snTrk(a).querySelector('svg'), id + ': keine Grafik');
    a.$('render()'); await a.tick(150); eq(snGot(a).length, 3, id + ': Öffnen holt die Datei nicht noch einmal'); }
  /* Neustart des Zwischenspeichers (wie nach App-Start): Hinweis bleibt */
  a.$('Object.keys(trkC).forEach(k => { delete trkC[k]; }); Object.keys(trkTried).forEach(k => { delete trkTried[k]; })'); await snAuf(a, 'i101'); await a.tick(150);
  ok(/Diese Fahrt enthält keine Höhen- oder GPS-Daten\./.test(snTrk(a).innerText), 'Hinweis bleibt'); eq(snGot(a).length, 3);
  await a.en(); await snAuf(a, 'i101'); ok(/This ride has no altitude or GPS data\./.test(snTrk(a).innerText), 'Englisch: ' + snTrk(a).innerText); ok(/Elevation and route/.test(snTrk(a).textContent), 'Überschrift englisch'); eq(snGot(a).length, 3);
  a.noErrors();
});

test('Anderer Garmin-Lauf aktiv (Abgleich, geöffnete Fahrt, Import, Bestwerte, VO2-Rückrechnung): Hintergrundlauf wartet und überlappt nicht', async () => {
  const a = await snApp(); a.$('TRKA.pause = 30; TRKA.takt = 10; S.arch = []; save()'); let k = 100;
  for (const [was, an, aus] of [['Abgleich', 'gmBusy = true', 'gmBusy = false'], ['geöffnete Fahrt lädt', "trkBusy = 'fremd'", 'trkBusy = null'], ['Import älterer Fahrten', 'impBusy = true', 'impBusy = false'],
    ['Bestwerte aus dem Import', 'impMm = {i:0, n:1}', 'impMm = null'], ['Leistungsprofil', 'mmFill = {run:1}', 'mmFill = null'], ['VO2-Rückrechnung', 'vo2rFill = {run:1}', 'vo2rFill = null']]) {
    k++; a.$(`S.arch.push(snF(${k}, ${k - 99})); ${an}`); const n0 = snGot(a).length, p = a.w.trkAuto(); await a.tick(250); eq(snGot(a).length, n0, was + ': wartet'); ok(a.$('!!trkAutoLauf'), was + ': Lauf wartet weiter');
    a.$(aus); eq(await p, 1, was + ': danach geholt'); eq(snGot(a).slice(n0), [String(k)]); }
  /* fremder Lauf beginnt zwischen zwei Abrufen */
  a.$("S.arch.push(snF(201, 20), snF(202, 21)); TRKA.pause = 200; TRKA.takt = 10"); const n0 = snGot(a).length, p = a.w.trkAuto(); ok(await a.wenn(() => snGot(a).length === n0 + 1)); a.$('gmBusy = true'); await a.tick(500);
  eq(snGot(a).length, n0 + 1, 'Abgleich beginnt während der Pause: zweite Fahrt wartet'); a.$('gmBusy = false'); eq(await p, 2); eq(snGot(a).slice(n0), ['201', '202']);
  /* echte VO2-Rückrechnung gleichzeitig: nie zwei Abrufe zugleich, keine Fahrt doppelt */
  const b = await snApp(); b.$("VO2RF.pause = 0; VO2RF.waitF = .001; __dauer = 40; TRKA.pause = 20; TRKA.takt = 10; S.arch = [snF(301, 3), snF(302, 6), snF(303, 9), snF(304, 12, {np:0, hr:0}), snF(305, 15, {np:0, hr:0})]; save()");
  eq(b.$('vo2rTodo().map(x => x.id)'), ['i301', 'i302', 'i303'], 'drei Fahrten für die VO2-Rückrechnung');
  const pv = b.w.vo2rFillGo(), pt = b.w.trkAuto(); await pv; const n = await pt; await b.tick(100);
  eq(b.$('__maxLauf'), 1, 'nie zwei Garmin-Abrufe gleichzeitig'); eq(snGot(b).slice().sort(), ['301', '302', '303', '304', '305'], 'jede Fahrt genau einmal'); eq(n, 2, 'Hintergrundlauf holt nur die zwei übrigen');
  eq(await snKeys(b), ['i301', 'i302', 'i303', 'i304', 'i305'], 'alle fünf Strecken da'); a.noErrors(); b.noErrors();
});

test('Rückrechnung beginnt in der Pause des Hintergrundlaufs: Er wartet und holt keine Fahrt, die die Rückrechnung inzwischen abgelegt hat', async () => {
  for (const [was, start] of [['VO2-Rückrechnung', 'vo2rFillGo()'], ['Leistungsprofil', 'mmFillGo()']]) {
    const a = await snApp(); a.$("mmSeeded = true; VO2RF.pause = 0; VO2RF.waitF = .001; __dauer = 40; TRKA.pause = 200; TRKA.takt = 10; S.arch = [snF(301, 3), snF(302, 6), snF(303, 9)]; save()");
    const p = a.w.trkAuto(); ok(await a.wenn(() => a.$('__ab.length') === 1), 'erster Hintergrundabruf fertig'); const q = a.$(start); await Promise.all([p, q]); await a.tick(100);
    eq(a.$('__maxLauf'), 1, was + ': nie zwei Abrufe gleichzeitig'); eq(snGot(a).slice().sort(), ['301', '302', '303'], was + ': jede Fahrt genau einmal, Abrufe ' + snGot(a).join(','));
    eq(await snKeys(a), ['i301', 'i302', 'i303'], was + ': alle Strecken da'); a.noErrors();
  }
});

test('Rückrechnung oder geöffnete Fahrt startet, während ein Hintergrundabruf unterwegs ist: keine zwei Garmin-Abrufe gleichzeitig', async () => {
  for (const [was, start] of [['VO2-Rückrechnung', 'vo2rFillGo()'], ['Leistungsprofil', 'mmFillGo()'], ['Import-Bestwerte', 'impMmRun()'], ['andere Fahrt öffnen', "trkFetch('i302')"]]) {
    const a = await snApp(); a.$("mmSeeded = true; VO2RF.pause = 0; VO2RF.waitF = .001; __dauer = 2000; TRKA.pause = 20; TRKA.takt = 10; S.arch = [snF(301, 3), snF(302, 6)]; save()"); /* Abruf dauert 2 s: Das Fenster für die Überlappung reicht auch auf dem langsamen CI-Rechner (bei 300 ms war der Abruf dort schon fertig) */
    const p = a.w.trkAuto(); ok(await a.wenn(() => snGot(a).length === 1), 'Hintergrundabruf unterwegs'); await a.tick(50); const q = a.$(start); await a.tick(200);
    eq(a.$('__lauf'), 1, was + ': während des Hintergrundabrufs kein zweiter Abruf'); await Promise.race([Promise.all([p, q]), a.tick(20000)]); eq(a.$('__maxLauf'), 1, was + ': nie zwei gleichzeitig');
    a.noErrors();
  }
});

test('Offene Fahrtseite: Strecke und Karte erscheinen von selbst nach dem Hintergrundabruf', async () => {
  const a = await snApp(); a.$("S.arch = [snF(101, 3), snF(102, 6)]; save(); __modus['101'] = 'rate'");
  /* früherer Versuch beim Öffnen schlug fehl: Meldung steht da */
  await snAuf(a, 'i101'); ok(await a.wenn(() => snGot(a).length === 1 && !a.$('trkBusy'))); await a.tick(60); ok(/Zu viele Abrufe/.test(snTrk(a).innerText) && !snTrk(a).querySelector('svg'), 'vorher: Meldung ohne Strecke');
  a.$("delete __modus['101']"); eq(await a.w.trkAuto(), 2); await a.tick(60);
  eq(a.$('[pg, lbSel]'), ['lb-ride', 'i101'], 'Seite unverändert offen'); ok(snTrk(a).querySelector('svg.trk') && snTrk(a).querySelector('svg.trk-l'), 'Höhenprofil und Linie ohne Zutun: ' + snTrk(a).innerText.slice(0, 120));
  ok(!/Zu viele Abrufe/.test(snTrk(a).innerText), 'Meldung weg'); ok(await a.wenn(() => !!kaBox(a)) && !a.w.document.getElementById('map-ask'), 'Karte ohne Nachfrage (standardmäßig an)'); eq(snGot(a), ['101', '101', '102']);
  /* Fahrt wird geöffnet, während der Hintergrundlauf sie gerade holt */
  a.$('S.arch.push(snF(103, 9)); __dauer = 2000'); const p = a.w.trkAuto(); ok(await a.wenn(() => snGot(a).includes('103')), 'Abruf läuft');
  await snAuf(a, 'i103'); ok(/Streckendaten werden von Garmin geladen/.test(snTrk(a).innerText), 'während des Abrufs: ' + snTrk(a).innerText); ok(!snKnopf(a), 'kein Knopf während des Abrufs');
  eq(await p, 1); ok(await a.wenn(() => !!kaBox(a)), 'Karte erscheint von selbst'); ok(snTrk(a).querySelector('svg.trk'), 'Höhenprofil'); await a.tick(150);
  eq(snGot(a).filter(x => x === '103').length, 1, 'kein zweiter Abruf durch das Öffnen'); eq(kaNetz(a), [], 'keine Anfrage an den Kartendienst'); eq(kaFremd(a), [], 'kein fremdes Bild');
  a.noErrors();
});

test('Andere Seiten: kein render() durch den Hintergrundlauf – Suchfeld behält Fokus und Inhalt, andere Fahrtseite bleibt stehen', async () => {
  const a = await snApp(); a.$('S.arch = [1, 2, 3].map(k => snF(100 + k, k * 3)); save()'); await a.$("trkPut('i103', {...trkMake({pts:snPts('gps2')}), at:5})");
  a.w.navGo('logbook'); await a.tick(60); const q = a.$("window.__q0 = document.getElementById('lbf-q')"); ok(q, 'Suchfeld im Logbuch'); q.focus(); q.value = 'fahrt 10';
  snZaehlRender(a); eq(await a.w.trkAuto(), 2); await a.tick(80);
  eq(a.$('window.__rn'), 0, 'kein render() im Logbuch'); ok(a.$("document.getElementById('lbf-q') === window.__q0 && window.__q0.isConnected"), 'dasselbe Eingabefeld'); ok(a.$('document.activeElement === window.__q0'), 'Fokus bleibt'); eq(q.value, 'fahrt 10', 'Inhalt bleibt');
  /* Seite einer anderen Fahrt offen */
  await snAuf(a, 'i103'); ok(snTrk(a).querySelector('svg.trk')); const el = snTrk(a); a.$('S.arch.push(snF(104, 12), snF(105, 15)); window.__rn = 0'); eq(await a.w.trkAuto(), 2); await a.tick(80);
  eq(a.$('window.__rn'), 0, 'kein render() auf der Seite einer anderen Fahrt'); ok(snTrk(a) === el && el.isConnected, 'Abschnitt nicht neu gezeichnet'); eq(snGot(a), ['101', '102', '104', '105']);
  /* Einstellungen (Eingabefeld) */
  a.w.navGo('more'); a.w.goPg('settings'); await a.tick(60); const inp = a.w.document.querySelector('#app input[type=number], #app input[type=text], #app input:not([type])');
  if (inp) { inp.focus(); a.$('S.arch.push(snF(106, 18)); window.__rn = 0'); eq(await a.w.trkAuto(), 1); eq(a.$('window.__rn'), 0, 'kein render() in den Einstellungen'); ok(inp.isConnected && a.w.document.activeElement === inp, 'Fokus im Eingabefeld bleibt'); }
  a.noErrors();
});

test('Nutzer ohne Leistungsmesser: Strecken werden nachgeladen, keine Bestwerte und kein VO2-Eintrag aus leeren Daten, Fahrtseite ohne Leistungsschalter', async () => {
  const a = await snApp(); a.$("S.p.noPwr = S.d.noPwr = true; S.p.lthr = 168; __ohneWatt = true; S.arch = [1, 2].map(k => snF(100 + k, k * 3, {np:0, hr:140})); save()");
  eq(await a.w.trkAuto(), 2); const r = await snDb(a, 'i101'); ok(r && r.n > 0 && r.la && !r.p && !r.pw, 'Strecke ohne Leistung');
  ok(!a.$("S.mm && S.mm.i101 && S.mm.i101.v.some(v => v > 0)"), 'keine Bestwerte'); ok(!a.$("vo2rHas('i101')") || !a.$("S.vo2r.i101.s"), 'kein VO2-Wert'); eq(a.$("(S.vo2 || []).filter(e => e.src === 'ride').length"), 0);
  await snAuf(a, 'i101'); ok(snTrk(a).querySelector('svg.trk') && snTrk(a).querySelector('svg.trk-l'), 'Profil und Linie'); ok(![...snTrk(a).querySelectorAll('button')].some(b => /^(Leistung|Power)$/.test(b.textContent.trim())), 'kein Schalter „Leistung“');
  ok([...snTrk(a).querySelectorAll('button')].some(b => b.textContent.trim() === 'Puls'), 'Schalter „Puls“'); eq(snGot(a), ['101', '102']); a.noErrors();
});

test('trkNach: legt die Strecke aus einer geholten Datei ab; vorhandene Strecke bleibt, Merker werden nur durch Besseres ersetzt, wirft nie', async () => {
  const a = await snApp(); const N = (id, art) => a.$(`trkNach(${JSON.stringify(id)}, ${art === null ? 'null' : `{pts:snPts(${JSON.stringify(art)})}`})`);
  eq(await N('x1', undefined), true, 'neu abgelegt'); const r1 = await snDb(a, 'x1'); ok(r1.n > 0 && r1.la); eq(await N('x1', 'gps2'), false, 'vorhandene Strecke bleibt'); eq(stable(await snDb(a, 'x1')), stable(r1));
  eq(await N('x2', 'leer'), true, 'leere Datei: Merker'); eq([(await snDb(a, 'x2')).n, (await snDb(a, 'x2')).x], [0, 1]); eq(await N('x2', 'leer'), false, 'Merker nicht durch gleichen ersetzt');
  eq(await N('x2', 'nurpw'), true, 'Leistungslinie ist besser als der leere Merker'); ok((await snDb(a, 'x2')).pw); eq(await N('x2', 'leer'), false, 'Leistungslinie bleibt');
  eq(await N('x2', undefined), true, 'Strecke ersetzt den Satz ohne Strecke'); ok((await snDb(a, 'x2')).n > 0);
  await a.$("trkPut('x3', {v:1, n:0, x:2, at:9})"); eq(await N('x3', 'leer'), true, 'Merker x 2 wird durch x 1 ersetzt'); eq((await snDb(a, 'x3')).x, 1);
  await a.$("trkPut('x4', {v:1, n:0, x:2, at:9})"); eq(await N('x4', undefined), true, 'Merker x 2 wird durch die Strecke ersetzt'); ok((await snDb(a, 'x4')).n > 0);
  /* Altdaten: Satz von früher ohne x, nur Leistungslinie */
  await a.$("trkPut('x5', {v:1, n:0, pw:{b:20, p:[200, 200]}, at:9})"); eq(await N('x5', 'leer'), false, 'alter Satz mit Leistungslinie bleibt gegen leere Datei'); eq(await N('x5', undefined), true, 'und wird durch die Strecke ersetzt');
  eq(await N('', undefined), false, 'ohne Kennung'); eq(await N('x6', null), false, 'ohne Datei'); eq(await a.$("trkNach('x7', {pts:'kaputt'})"), false, 'kaputte Datei wirft nicht'); eq(await snDb(a, 'x7'), undefined);
  eq(await a.$("trkNach('x8', {})"), true, 'Datei ohne Punkte: Merker'); eq((await snDb(a, 'x8')).x, 1); a.noErrors();
});

test('Rückrechnungen legen die Strecke gleich mit ab (Leistungsprofil, Import-Bestwerte, VO2-Trend): kein zusätzlicher Abruf, vorhandene Strecke bleibt', async () => {
  /* Leistungsprofil nachladen (mmFillGo) */
  const a = await snApp(); a.$('mmSeeded = true; S.arch = [snF(201, 30), snF(202, 20), snF(203, 10)]; save()'); await a.$("trkPut('i202', {...trkMake({pts:snPts('gps2')}), at:123})"); const vor = stable(await snDb(a, 'i202'));
  eq(a.$('mmTodo().map(x => x.id)'), ['i201', 'i202', 'i203']); await a.w.mmFillGo(); eq(snGot(a), ['201', '202', '203'], 'je Fahrt ein Abruf');
  ok((await snSpur(a, 'i201')).n > 0 && (await snSpur(a, 'i203')).la, 'Strecken abgelegt'); eq(stable(await snDb(a, 'i202')), vor, 'vorhandene Strecke nicht überschrieben'); ok(a.$("S.mm.i201.s === 'f'"), 'Bestwerte wie bisher');
  eq(await a.w.trkAuto(), 0); eq(snGot(a).length, 3, 'Hintergrundlauf holt nichts doppelt'); await snAuf(a, 'i201'); ok(snTrk(a).querySelector('svg.trk'), 'Fahrtseite zeigt die Strecke'); eq(snGot(a).length, 3); a.noErrors();
  /* Bestwerte aus dem Import (impMmRun) */
  const b = await snApp(); b.$('mmSeeded = true; S.arch = [snF(211, 30)]; save()'); await b.w.impMmRun(); eq(snGot(b), ['211']); ok((await snSpur(b, 'i211')).n > 0, 'Strecke aus dem Import-Lauf');
  eq(await b.w.trkAuto(), 0); eq(snGot(b).length, 1, 'kein zweiter Abruf'); b.noErrors();
  /* VO2-Trend (vo2rFillGo) */
  const c = await snApp(); c.$("VO2RF.pause = 0; VO2RF.waitF = .001; S.arch = [snF(221, 30), snF(222, 20)]; save()"); await c.$("trkPut('i222', {v:1, n:0, x:2, at:9})");
  await c.w.vo2rFillGo(); eq(snGot(c), ['222', '221'], 'neueste zuerst wie bisher'); ok((await snSpur(c, 'i221')).n > 0, 'Strecke aus der VO2-Rückrechnung'); ok((await snSpur(c, 'i222')).n > 0, 'Merker x 2 durch die Strecke ersetzt');
  ok(c.$("vo2rHas('i221') && vo2rHas('i222')"), 'VO2-Auswertung wie bisher'); eq(await c.w.trkAuto(), 0); eq(snGot(c).length, 2, 'kein zweiter Abruf'); c.noErrors();
});

test('Öffnen einer Fahrt und Knopf „Von Garmin laden“ wie bisher: ein Abruf, Bestwerte und VO2 mitbedient, Fehler mit Knopf, unabhängig von der Tagesgrenze', async () => {
  const a = await snApp(); a.$("mmSeeded = true; S.arch = [1, 2, 3, 4].map(k => snF(100 + k, k * 3)).concat([snF(105, 15, {in:1})]); save(); __modus['102'] = 'rate'");
  await snAuf(a, 'i101'); ok(await a.wenn(() => !!(snTrk(a) && snTrk(a).querySelector('svg.trk'))), 'Strecke nach dem Öffnen'); eq(snGot(a), ['101'], 'ein Abruf');
  ok(a.$("S.mm && S.mm.i101 && S.mm.i101.s === 'f'"), 'Bestwerte mit abgelegt'); ok(a.$("vo2rHas('i101') && impVo2Done('i101')"), 'VO2 mit geprüft');
  ok(!a.$("mmTodo().some(x => x.id === 'i101')") && !a.$("vo2rTodo().some(x => x.id === 'i101')"), 'spätere Rückrechnungen holen die Datei nicht noch einmal');
  a.$('render()'); await a.tick(120); eq(snGot(a).length, 1, 'kein Abruf beim erneuten Zeichnen'); eq(snZahl(a), null, 'zählt nicht zur Tagesgrenze des Hintergrundlaufs');
  /* Fehler: Meldung und Knopf, kein automatischer zweiter Versuch; Knopf lädt */
  await snAuf(a, 'i102'); ok(await a.wenn(() => snGot(a).length === 2 && !a.$('trkBusy'))); await a.tick(80); ok(/Zu viele Abrufe/.test(snTrk(a).innerText), 'Fehlermeldung: ' + snTrk(a).innerText);
  const kn = snKnopf(a); ok(kn && kn.getBoundingClientRect().height >= 44, 'Knopf „Von Garmin laden“, mindestens 44 pt'); a.$('render()'); await a.tick(120); eq(snGot(a).length, 2, 'kein automatischer zweiter Versuch');
  a.$("delete __modus['102']"); snKnopf(a).click(); ok(await a.wenn(() => !!(snTrk(a) && snTrk(a).querySelector('svg.trk'))), 'Knopf lädt'); eq(snGot(a), ['101', '102', '102']);
  /* Tagesgrenze des Hintergrundlaufs ausgeschöpft: Öffnen lädt trotzdem */
  a.$(`localStorage.setItem('relentless.trk.auto', JSON.stringify({d:'${SN_HEUTE}', n:999}))`); eq(await a.w.trkAuto(), 0); eq(snGot(a).length, 3, 'Hintergrundlauf gesperrt');
  await snAuf(a, 'i103'); ok(await a.wenn(() => !!(snTrk(a) && snTrk(a).querySelector('svg.trk'))), 'Öffnen lädt trotz Tagesgrenze'); eq(snGot(a).length, 4);
  /* Rollenfahrt: kein Abschnitt, kein Abruf */
  await snAuf(a, 'i105'); await a.tick(120); ok(!snTrk(a), 'Rollenfahrt ohne Streckenabschnitt'); eq(snGot(a).length, 4);
  /* nicht verbunden: bisheriger Hinweis, kein Knopf, kein Abruf */
  a.$('S.gm = {}'); await snAuf(a, 'i104'); await a.tick(120); ok(/Für diese Fahrt sind keine Streckendaten gespeichert\. Fahrten, die du ab jetzt hochlädst oder von Garmin abrufst/.test(snTrk(a).innerText) && /Garmin verbinden\./.test(snTrk(a).innerText), 'Hinweis ohne Verbindung');
  ok(!snKnopf(a), 'kein Knopf ohne Verbindung'); eq(snGot(a).length, 4);
  /* verbunden, Bedingungen unbestätigt (Altdaten): neuer Hinweis, kein Knopf, kein Abruf */
  a.$("S.gm = {mode:'web', ok:true, last:new Date().toISOString()}; delete S.gmBed; render()"); await a.tick(150);
  ok(/Für diese Fahrt sind keine Streckendaten gespeichert\. Bestätige unter Mehr → Garmin Connect den Hinweis zu Garmins Bedingungen, dann lädt die App die Strecke von Garmin\./.test(snTrk(a).innerText), 'Hinweis bei unbestätigten Bedingungen: ' + snTrk(a).innerText);
  ok(!snKnopf(a), 'kein Knopf ohne Bestätigung'); eq(snGot(a).length, 4, 'kein Abruf ohne Bestätigung');
  await a.en(); await snAuf(a, 'i104'); await a.tick(120); ok(/No route data is stored for this ride\. Confirm the note on Garmin's terms under More → Garmin Connect, then the app loads the route from Garmin\./.test(snTrk(a).innerText), 'Englisch: ' + snTrk(a).innerText);
  a.$('S.gmBed = {v:1, at:1}; render()'); ok(await a.wenn(() => !!(snTrk(a) && snTrk(a).querySelector('svg.trk'))), 'nach der Bestätigung lädt das Öffnen'); eq(snGot(a).length, 5); ok(/Elevation profile/.test(snTrk(a).textContent), 'Überschrift englisch');
  a.noErrors();
});

test('Sicherung: Merker und Strecken kommen mit, der Tageszähler nicht; Wiederherstellen und alte Sicherungen laden fehlerfrei', async () => {
  const a = await snApp(); a.$("S.arch = [snF(101, 3), snF(102, 6), snF(103, 9)]; save(); __modus['102'] = 'leer'; __modus['103'] = 'tool'");
  eq(await a.w.trkAuto(), 2); eq(snZahl(a), {d:SN_HEUTE, n:3}, 'Zähler im Gerät');
  await a.w.exportPlans(); await a.tick(50); const f = a.w.__downloads.find(x => /\.json$/.test(x.name)); ok(f, 'Sicherungsdatei'); const txt = await f.blob.text(), o = JSON.parse(txt);
  ok(o.trk && o.trk.i101 && o.trk.i101.n > 0, 'Strecke in der Sicherung'); eq([o.trk.i102.n, o.trk.i102.x], [0, 1], 'Merker x 1 in der Sicherung'); eq(o.trk.i103, undefined, 'Merker x 2 gilt nur für dieses Gerät: nicht in der Sicherung'); eq((await snDb(a, 'i103')).x, 2, 'im Gerät bleibt er');
  ok(!txt.includes(SN_ZK) && !/trk\.auto/.test(txt), 'Tageszähler nicht in der Sicherung');
  /* neues Gerät: Datei prüfen, Strecken und Zustand einspielen */
  const b = await snApp(); const o2 = b.w.bkParse(txt); eq(await b.w.bkTrkIn(o2), 2, 'zwei Sätze eingespielt');
  b.$(`bkWriteRaw(${JSON.stringify({state:JSON.stringify(o.state), lib:JSON.stringify(o.lib), side:o.side})})`); eq(b.store()[SN_ZK], undefined, 'kein Zähler aus der Sicherung');
  eq(await snKeys(b), ['i101', 'i102']); b.$("S.arch = [snF(101, 3), snF(102, 6), snF(103, 9)]; S.rev = +localStorage.getItem('relentless.rev')"); /* wie nach dem Neuladen: Der Stand im Speicher ist der eben geschriebene, sonst hielte der Lauf ihn für die Änderung eines anderen Fensters */
  eq(await b.w.trkAuto(), 1); eq(snGot(b), ['103'], 'wiederhergestellte Strecke und Merker x 1 gelten; die auf dem alten Gerät nicht ladbare Fahrt wird hier versucht'); eq(snZahl(b), {d:SN_HEUTE, n:1});
  await snAuf(b, 'i102'); await b.tick(120); ok(/Diese Fahrt enthält keine Höhen- oder GPS-Daten\./.test(snTrk(b).innerText), 'Hinweis nach dem Wiederherstellen'); eq(snGot(b), ['103']);
  await snAuf(b, 'i101'); ok(snTrk(b).querySelector('svg.trk'), 'Strecke nach dem Wiederherstellen'); b.noErrors();
  /* alte Sicherung ohne Strecken (v3) und alter Satz ohne x */
  const c = await snApp(); const alt = {...o, v:3}; delete alt.trk; eq(await c.w.bkTrkIn(c.w.bkParse(JSON.stringify(alt))), 0, 'alte Sicherung ohne Strecken');
  eq(await c.w.bkTrkIn(c.w.bkParse(JSON.stringify({...o, trk:{i101:{v:1, n:0, pw:{b:20, p:[200, 200]}, at:5}}}))), 1, 'alter Satz ohne Merker');
  c.$('S.arch = [snF(101, 3), snF(102, 6)]'); eq(await c.w.trkAuto(), 1); eq(snGot(c), ['102'], 'Fahrt mit altem Satz bleibt dem Öffnen überlassen');
  await snAuf(c, 'i101'); ok(await c.wenn(() => !!(snTrk(c) && snTrk(c).querySelector('svg.trk'))), 'Öffnen lädt die Strecke zum alten Satz wie bisher'); eq(snGot(c), ['102', '101']);
  a.noErrors(); c.noErrors();
});

/* ---------- Korrekturrunde 1 ---------- */
test('Fehler im Hintergrund, während genau diese Fahrt geöffnet ist: Meldung mit Knopf statt „wird geladen“, kein zweiter Abruf von selbst', async () => {
  for (const art of ['rate', 'tool']) {
    const a = await snApp(); a.$(`__dauer = 2000; S.arch = [snF(101, 3), snF(102, 6)]; save(); __modus['101'] = '${art}'`);
    const p = a.w.trkAuto(); ok(await a.wenn(() => snGot(a).length === 1), 'Hintergrundabruf unterwegs'); await snAuf(a, 'i101');
    ok(/Streckendaten werden von Garmin geladen/.test(snTrk(a).innerText) && !snKnopf(a), art + ': währenddessen „wird geladen“ ohne Knopf'); eq(await p, 0); await a.tick(300);
    eq(snGot(a), ['101'], art + ': kein zweiter Abruf von selbst'); ok(!/werden von Garmin geladen/.test(snTrk(a).innerText), art + ': „wird geladen“ bleibt nicht stehen: ' + snTrk(a).innerText);
    ok(new RegExp(art === 'rate' ? 'Zu viele Abrufe' : 'Die Fahrt enthält keine Aufzeichnung').test(snTrk(a).innerText) && snKnopf(a), art + ': Meldung mit Knopf');
    a.$("delete __modus['101']; __dauer = 0"); snKnopf(a).click(); ok(await a.wenn(() => !!(snTrk(a) && snTrk(a).querySelector('svg.trk'))), art + ': Knopf lädt die Strecke'); eq(snGot(a), ['101', '101']); a.noErrors();
  }
  /* Gegenprobe: andere Fahrt geöffnet, dort keine Meldung */
  const b = await snApp(); b.$("__dauer = 2000; S.arch = [snF(101, 3), snF(102, 6)]; save(); __modus['101'] = 'rate'"); await b.$("trkPut('i102', {...trkMake({pts:snPts()}), at:5})");
  const p = b.w.trkAuto(); ok(await b.wenn(() => snGot(b).length === 1)); await snAuf(b, 'i102'); eq(await p, 0); await b.tick(100); ok(!/Zu viele Abrufe/.test(b.text()), 'keine Meldung auf einer anderen Fahrtseite'); eq(b.$('Object.keys(trkErr)'), []); b.noErrors();
});

test('Sicherung einspielen: Satz ohne Strecke überschreibt keine vorhandene Strecke; Merker x 2 wird weder gesichert noch übernommen', async () => {
  const a = await snApp(); await a.$("trkPut('i101', {...trkMake({pts:snPts()}), at:5})"); await a.$("trkPut('i104', {v:1, n:0, x:1, at:6})"); const vor = stable(await snDb(a, 'i101')), gut = await a.$("trkMake({pts:snPts('gps2')})");
  const o = {trk:{i101:{v:1, n:0, x:1, at:9}, i102:{v:1, n:0, x:2, at:9}, i103:{v:1, n:0, x:1, at:9}, i104:{...gut, at:9}, i105:{v:1, n:0, pw:{b:20, p:[200, 200]}, at:9}, i106:{v:2, n:5}}};
  eq(await a.w.bkTrkIn(o), 3, 'übernommen: Merker x 1 für neue Fahrt, Strecke, Leistungslinie');
  eq(stable(await snDb(a, 'i101')), vor, 'vorhandene Strecke bleibt gegen den Merker aus der Sicherung'); eq(await snDb(a, 'i102'), undefined, 'Merker x 2 nicht übernommen'); eq((await snDb(a, 'i103')).x, 1);
  ok((await snDb(a, 'i104')).n > 0, 'Strecke aus der Sicherung ersetzt den Merker'); ok((await snDb(a, 'i105')).pw, 'alter Satz mit Leistungslinie'); eq(await snDb(a, 'i106'), undefined, 'fremde Fassung nicht übernommen');
  await a.$("trkPut('i107', {v:1, n:0, x:2, at:Date.now()})"); a.$('S.arch = [snF(101, 3)]; save()'); await a.w.exportPlans(); await a.tick(50); const f = a.w.__downloads.find(x => /\.json$/.test(x.name)), d = JSON.parse(await f.blob.text());
  ok(d.trk && d.trk.i101 && d.trk.i103 && !('i107' in d.trk), 'Sicherungsdatei ohne Merker x 2'); a.noErrors();
});

test('Merker x 2 ist nicht endgültig: nach 30 Tagen versucht der Hintergrundlauf die Fahrt wieder, vorher nicht', async () => {
  const a = await snApp(); a.$('S.arch = [snF(101, 3), snF(102, 6), snF(103, 9)]; save()');
  await a.$(`trkPut('i101', {v:1, n:0, x:2, at:${NOW0 - 29 * 864e5}})`); await a.$(`trkPut('i102', {v:1, n:0, x:2, at:${NOW0 - 31 * 864e5}})`); await a.$(`trkPut('i103', {v:1, n:0, x:1, at:${NOW0 - 400 * 864e5}})`);
  eq(await a.w.trkAuto(), 1); eq(snGot(a), ['102'], 'nur der Merker x 2 über 30 Tage; x 1 bleibt für immer'); ok((await snDb(a, 'i102')).n > 0, 'Strecke statt Merker'); eq((await snDb(a, 'i101')).x, 2); eq((await snDb(a, 'i103')).x, 1);
  /* dieselbe Sitzung zwei Tage später: geprüft wird einmal je App-Sitzung, also noch nicht; nach dem nächsten App-Start (trkAutoGefegt zurückgesetzt) ist auch der erste Merker abgelaufen */
  a.setNow(NOW0 + 2 * 864e5); eq(await a.w.trkAuto(), 0, 'gleiche Sitzung: noch kein neuer Versuch'); eq(snGot(a), ['102']);
  a.$('trkAutoGefegt = false'); eq(await a.w.trkAuto(), 1, 'nächste Sitzung: nach Ablauf wieder versucht'); eq(snGot(a), ['102', '101']); ok((await snDb(a, 'i101')).n > 0, 'Strecke statt Merker');
  /* erneuter Fehler setzt den Merker mit neuer Zeit */
  const c = await snApp(); c.$("S.arch = [snF(101, 3)]; save(); __modus['101'] = 'tool'"); await c.$(`trkPut('i101', {v:1, n:0, x:2, at:${NOW0 - 31 * 864e5}})`); eq(await c.w.trkAuto(), 0); eq(snGot(c), ['101']); const m = await snDb(c, 'i101'); eq([m.x, m.at], [2, NOW0], 'neuer Merker ab jetzt');
  a.noErrors(); c.noErrors();
});

test('Datensparmodus des Browsers: kein Hintergrundlauf; Öffnen einer Fahrt lädt weiter', async () => {
  const a = await snApp(); a.$('S.arch = [1, 2].map(k => snF(100 + k, k * 3)); save()');
  a.$("Object.defineProperty(navigator, 'connection', {configurable:true, get:() => ({saveData:true})})");
  eq(await a.w.trkAuto(), 0, 'Datensparmodus'); a.w.document.dispatchEvent(new a.w.Event('visibilitychange')); await a.tick(120); eq(snGot(a), [], 'kein Abruf'); eq(a.$('trkAutoLauf'), null); eq(snZahl(a), null); eq(a.$('trkAutoAus'), false, 'kein Fehler');
  await snAuf(a, 'i101'); ok(await a.wenn(() => !!(snTrk(a) && snTrk(a).querySelector('svg.trk'))), 'Öffnen lädt auch im Datensparmodus'); eq(snGot(a), ['101']);
  a.$("Object.defineProperty(navigator, 'connection', {configurable:true, get:() => ({saveData:false})})"); eq(await a.w.trkAuto(), 1, 'ohne Datensparmodus läuft es'); eq(snGot(a), ['101', '102']);
  a.$("Object.defineProperty(navigator, 'connection', {configurable:true, get:() => undefined})"); a.$('S.arch.push(snF(103, 9))'); eq(await a.w.trkAuto(), 1, 'Browser ohne navigator.connection'); a.noErrors();
});

test('Anderes Fenster hat inzwischen gespeichert: Hintergrundlauf endet still, kein Hinweis „nicht übernommen“, kein Abruf', async () => {
  const a = await snApp(); a.$('S.arch = [1, 2].map(k => snF(100 + k, k * 3)); save()'); a.w.navGo('home'); await a.tick(40);
  a.$("localStorage.setItem('relentless.rev', String((+S.rev || 0) + 3))"); eq(await a.w.trkAuto(), 0); await a.tick(60); eq(snGot(a), [], 'kein Abruf vor dem Konflikt'); eq(a.$('syncMsg'), '', 'kein Hinweis'); eq(a.$('trkAutoAus'), false);
  /* das andere Fenster speichert während des Abrufs: Strecke bleibt in IndexedDB, gespeichert wird hier nicht */
  a.$("S.rev = +localStorage.getItem('relentless.rev'); __bei['101'] = () => localStorage.setItem('relentless.rev', String((+S.rev || 0) + 1))"); const rev = a.$('S.rev');
  eq(await a.w.trkAuto(), 1); await a.tick(60); eq(snGot(a), ['101'], 'nach dem Konflikt kein weiterer Abruf'); eq(a.$('syncMsg'), '', 'kein Hinweis nach dem Lauf'); eq(a.$('S.rev'), rev, 'nicht gespeichert'); ok((await snDb(a, 'i101')).n > 0, 'die geholte Strecke ist abgelegt'); eq(a.$('trkAutoAus'), false, 'kein Fehler, keine Ruhezeit'); a.noErrors();
});
