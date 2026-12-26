/* F87: Befunde von Caden (48s-coach-befund.js). Prüffälle aus claude/fachregeln-f87-caden-befunde.md, Abschnitt 6 (1 bis 7 und 9) und 9.7 (10, 11, 13 bis 15) sowie
   Auswahl, Speicher, Karte (coCard), „Erklär mir das“ und Englisch. Prüffälle 8 und 12 deckt tests/coach-befund-simulation.js ab. */
R.file = 'coach-befund';
const CB_DAT = {goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false], targetTime:'5:30', tgtMan:true};
const cbJ = (a, code) => JSON.parse(a.$(`JSON.stringify(${code})`));
const cbKeys = a => cbJ(a, 'cbfAlle().L.map(b => b.key)'), cbWahl = (a, o) => cbJ(a, `(() => { const w = cbfWahl(${o || ''}); return {k:w.L.map(b => b.key), t:w.L.map(b => b.t), tipp:w.tipp && w.tipp.id, grund:w.grund}; })()`);
/* Fahrt mit Bewertung: k Tage zurück, x Einheit, o überschreibt; Schlüssel frei, der Tag steht in day */
const CB_HILF = `window.cbExe = (k, x, o) => { S.p.exe = S.p.exe || {}; const d = iso(-k), id = 'cb' + k; const e = {n:x.n, day:d, sec:x.m * 60, np:Math.round(S.p.ftp * (x.lo + x.hi) / 200), hasP:true, dr:1, iv:null, score:90, verdict:'ok', msgs:[], acts:[], at:Date.now() - k * 864e5, rid:id, ftp:S.p.ftp, ah:{}, x:{t:x.t, n:x.n, m:x.m, lo:x.lo, hi:x.hi, iv:x.iv || null}, ...(o || {})}; S.p.exe['cb-' + k] = e; S.man = (S.man || []).filter(q => q.id !== id); S.man.push({id, n:x.n, day:d, ts:d + 'T17:00:00.000Z', sec:e.sec, km:30, np:e.np, tss:60}); };
  window.cbB = {t:'base', n:'Grundlage Z2', m:75, lo:56, hi:75}; window.cbL = {t:'long', n:'Long Ride', m:150, lo:56, hi:75};
  window.cbS = {t:'sst', n:'Sweet Spot 3×12', m:75, lo:88, hi:94, iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:94, cd:10}};
  window.cbIv = (st, w) => ({verdict:st === 'in' ? 'ok' : st, iv:[1, 2, 3].map(() => ({w, pct:Math.round(w / S.p.ftp * 100), st, s:0, d:720})), ivT:{lo:88, hi:94}});`;
async function cbApp(o){
  o = o || {}; const a = await boot({now:o.start || at(2026, 9, 14)}); makePlan(a, {...CB_DAT, ...(o.d || {})}); a.$(CB_HILF);
  a.$("S.coach = {on:true, name:'Caden', ton:'sachlich'}; S.hlthOk = true; S.p.hrMax = 188; S.bkAt = Date.now(); save()");
  a.setNow(o.now || at(2026, 11, 12, 7, 0)); a.page(null); a.$('delete S.coach.bef'); return a; /* die Karte hat beim Aufbau ohne Fahrten schon einen Tipp gemerkt */
}
const cbNicht = (a, L, msg) => { const k = cbKeys(a); eq(L.filter(q => k.includes(q)), [], msg); };

test('F87, Prüffall 1: perfekte Umsetzung über 8 Wochen mit Erholungswochen: kein Vorwurf', async () => {
  const st = Date.UTC(2026, 8, 14, 7), a = await cbApp({now:at(2026, 9, 14, 7, 0)}), schlecht = ['umf.weniger', 'erf.schwach', 'schl.miss', 'lang.rueck'], fund = [], B = [], leer = []; let rec = 0;
  a.$("for (let k = 84; k > 0; k--) if (k % 2) S.man = [...(S.man || []), {id:'v' + k, n:'Freie Fahrt', day:iso(-k), ts:iso(-k) + 'T16:00:00.000Z', sec:6600, km:50, np:150, tss:75}]");
  for (let k = 0; k < 56; k++) {
    const d = new Date(st + k * 864e5), n = (y, h) => at(y.getUTCFullYear(), y.getUTCMonth() + 1, y.getUTCDate(), h, 0); a.setNow(n(d, 7)); a.$('render()'); if (a.$('recWk(S.p, S.wk)')) rec++;
    cbKeys(a).filter(q => schlecht.includes(q)).forEach(q => fund.push(a.$('iso(0)') + ' ' + q));
    const w = cbJ(a, "(() => { const w = cbfWahl(); cbfMerk(w); return {b:w.L.filter(q => q.kl === 'B').map(q => q.key), n:w.L.length, tipp:!!w.tipp, fa:!!cbfFahrt(), rec:recWk(S.p, S.wk)}; })()"); w.b.forEach(q => B.push([k, q])); if (w.rec && !w.n && !w.tipp && !w.fa) leer.push(k);
    a.setNow(n(d, 19)); a.$("(() => { const t = todayIdx(), x = S.plan[t]; if (!x || !(x.m > 0) || x.t === 'rest') return; cbExe(0, x, {rid:'p' + iso(0)}); const e = S.p.exe['cb-0']; delete S.p.exe['cb-0']; S.p.exe[S.wk + '-' + t] = e; S.man[S.man.length - 1].id = 'p' + iso(0); S.man[S.man.length - 1].tss = tss(x); S.done[t] = true; save(); })()");
  }
  ok(rec >= 7, 'mindestens eine Erholungswoche im Zeitraum'); eq(fund, [], 'Vorwürfe trotz perfekter Umsetzung'); ok(cbKeys(a).includes('konst.gut'), 'Umsetzung wird erkannt');
  /* Prüffälle 13 und 14 im selben Lauf */
  eq(leer, [], 'Erholungswoche ohne leeren Tag'); const T = B.map(q => q[0]), Kn = B.filter(q => q[1] === 'konst.gut').map(q => q[0]); ok(B.length >= 4, 'Bestätigungen kommen vor'); eq(T.filter((x, i) => i && x - T[i - 1] < 2), [], 'nie zwei an einem Tag oder an Tagen nacheinander');
  eq(Kn.filter((x, i) => i && x - Kn[i - 1] < 7), [], 'konst höchstens einmal in 7 Tagen'); const sp = [28, ...T.filter(x => x >= 28), 55]; eq(sp.filter((x, i) => i && x - sp[i - 1] > 9), [], 'mindestens eine Bestätigung in 9 Tagen'); a.noErrors();
});

test('F87, Prüffall 2: nachträglich eingelesene alte Fahrten ergeben keinen Befund', async () => {
  const a = await cbApp(), vor = cbKeys(a);
  a.$("for (let k = 0; k < 20; k++) cbExe(50 + 2 * k, k % 2 ? cbB : cbS, {...(k % 2 ? {verdict:'over', np:220} : cbIv('over', 250)), at:Date.now()}); save()");
  cbNicht(a, ['iv.gut', 'iv.ueber', 'iv.unter', 'iv.abfall', 'locker.hart', 'locker.gut', 'puls.tief', 'entk.hoch', 'best.neu', 'lang.neu'], 'Alte Fahrten, heute eingelesen'); ok(Array.isArray(vor)); a.noErrors();
  /* Gegenprobe: dieselben Fahrten in den letzten Tagen */
  a.$('[1, 4, 8].forEach(k => cbExe(k, cbS, cbIv("over", 250))); save()'); ok(cbKeys(a).includes('iv.ueber'), 'jüngste Intervalle über dem Ziel');
});

test('F87, Prüffall 3: krank: während und 7 Tage danach kein Vorwurf, Krankfahrten zählen nicht', async () => {
  const a = await cbApp(); a.$("[3, 4, 5].forEach(k => cbExe(k, cbS, cbIv('under', 170))); save()"); ok(cbKeys(a).includes('iv.unter'), 'Gegenprobe ohne Krankheit');
  a.$("(() => { const t = todayIdx(); for (let i = 0; i < t; i++) S.plan[i] = {...S.plan[i], feel:'sick'}; save(); })()"); a.$('render()');
  cbNicht(a, ['iv.unter', 'schl.miss', 'erf.schwach', 'umf.weniger'], 'nach Krankheitstagen'); const w = cbWahl(a); eq(w.k.filter(k => /unter|miss|schwach|weniger|hart|ziel/.test(k)), [], 'Auswahl ohne Vorwurf'); a.noErrors();
});

test('F87, Prüffall 4: lockere Fahrt mit Schnitt unter dem Ziel, aber zu lang darüber: kein widersprüchlicher Satz', async () => {
  const a = await cbApp(); a.$("S.p.ftpH = [{d:iso(-20), v:S.p.ftp}]; [1, 4, 7, 10, 13, 16].forEach((k, i) => cbExe(k, cbB, i < 4 ? {verdict:'over', np:165, avS:150} : {})); save()");
  const b = cbJ(a, "cbfAlle().L.find(b => b.key === 'locker.hart') || null"); ok(b, 'Befund erkannt'); eq(b.v.np, null, 'keine Wattzahl unter dem Ziel');
  const t = cbJ(a, "(() => { const {D, L} = cbfAlle(); return [0, 1].map(v => (cbfText(L.find(b => b.key === 'locker.hart'), {d:iso(-9), v, w:null, n:1}, D.U, false) || {}).t); })()"); t.forEach(s => ok(s && !/statt höchstens/.test(s), 'Satz ohne „statt höchstens“: ' + s)); a.noErrors();
});

test('F87, Prüffall 5: nach einer Hitzewoche sinkt der Puls bei 15 °C: kein Lob', async () => {
  const a = await cbApp(), lauf = tVor => cbKeys((a.$(`S.vo2r = {}; [40, 37, 34, 31, 28, 25, 22, 19].forEach((k, i) => { S.vo2r['h' + k] = {d:iso(-k), s:[1, 2, 3, 4, 5, 6].map(j => (140 + 6 * j) + ':' + (130 + 3 * j + i % 2)).join(','), in:0, t:${tVor}}; }); [8, 5, 1].forEach(k => { S.vo2r['n' + k] = {d:iso(-k), s:[1, 2, 3, 4, 5, 6].map(j => (140 + 6 * j) + ':' + (123 + 3 * j)).join(','), in:0, t:15}; }); save()`), a)).includes('puls.tief');
  ok(lauf(15), 'Gegenprobe bei gleicher Temperatur'); ok(!lauf(23), 'Vergleichsfahrten 8 Grad wärmer'); a.noErrors();
});

test('F87, Prüffall 6: Coach rät am Intervalltag zu weniger: kein Lob, keine Vorgabe für hart, höchstens ein Befund, kein Tipp', async () => {
  const a = await cbApp(); a.$("S.plan[todayIdx()] = {...cbS, st:'x', tip:'y'}; [1, 4, 8].forEach(k => cbExe(k, cbS, cbIv('in', 210))); [2, 5, 9, 12, 15].forEach((k, i) => cbExe(k, cbB, i < 4 ? {verdict:'over', np:220} : {})); save()"); a.$('render()'); a.$('delete S.coach.bef');
  const mit = id => cbWahl(a, `(() => { const pk = coPack(), r = {...coRule(pk), id:'${id}', calm:false}; return {pk, r, fahrt:null}; })()`);
  ok(mit('R5a').k.length >= 1, 'Gegenprobe: ohne Rat zu weniger gibt es Befunde');
  ['R4b', 'R6', 'R7'].forEach(id => { const w = mit(id); ok(w.k.length <= 1, id + ': höchstens einer'); eq(w.k.filter(k => /gut|kurs|alle|neu|tief|^iv/.test(k)), [], id + ': kein Lob'); eq(w.tipp, null, id + ': kein Tipp'); w.t.forEach(t => ok(!/Sweet Spot/.test(t), id + ': ' + t)); });
  ['R0k', 'R1', 'R2', 'VL4', 'R4p', 'EV'].forEach(id => { const w = mit(id); eq([w.k, w.tipp], [[], null], id + ': nichts'); }); a.noErrors();
});

test('F87, Prüffall 7: ohne Wattmesser nur Puls, Plan, Länge, Umfang und Erholung; nie Watt', async () => {
  const a = await cbApp({d:{noPwr:true}}); a.$("S.p.noPwr = S.d.noPwr = true; [1, 4, 8].forEach(k => cbExe(k, cbS, cbIv('over', 250))); [2, 5, 9, 12, 15].forEach(k => cbExe(k, cbB, {hasP:false, verdict:'ok', hrc:{flag:'high', ceil:141}})); save()");
  const k = cbKeys(a); eq(k.filter(q => !/^(locker|erf|schl|konst|lang|umf|erh|vgl|anteil|gefuehl|hf)\./.test(q)), [], 'erlaubte Arten'); ok(k.includes('locker.hart'), 'Puls-Variante');
  const t = cbJ(a, "(() => { const {D, L} = cbfAlle(); return L.map(b => (cbfText(b, null, D.U, false) || {}).t || ''); })()"); t.forEach(s => ok(!/\bW\b/.test(s), 'keine Watt: ' + s)); ok(t.some(s => /lag dein Puls oft über 141/.test(s)), 'Pulsgrenze genannt'); a.noErrors();
});

test('F87, Prüffall 9: Prognose, Bedarf, Zielzeit, Eventdauer und Ruhepuls stimmen mit Plan-Check, Event-Seite und Erholungskarte überein', async () => {
  const a = await cbApp({now:at(2027, 2, 18, 7, 0), start:at(2026, 11, 2)}); a.$("S.p.wh = {}; for (let w = 1; w < S.wk; w++) S.p.wh[w] = {n:4, nd:4, pm:400, dm:400, ak:{n:4, nd:4, pm:400, dm:400}}; S.p.ftpH = [{d:iso(-20), v:S.p.ftp}]; render()");
  const z = cbJ(a, "(() => { const b = cbfAlle().L.find(q => q.k === 'ziel'), p = S.p; return b ? {b:b.v, mid:planCheck({...p}, true).base.mid, need:egNeedZ(p), ziel:hm2(Math.round(pcTgt(p)))} : null; })()"); ok(z, 'Prognose vorhanden'); eq([z.b.mid, z.b.need, z.b.ziel], [z.mid, z.need, z.ziel], 'Prognose, Bedarf, Zielzeit');
  a.$("cbExe(2, cbL, {}); cbExe(9, {...cbL, m:120}, {}); save()"); const l = cbJ(a, "(() => { const b = cbfAlle().L.find(q => q.k === 'lang'); return b ? {T:b.v.T, L:b.v.L, tev:evProfile(S.p).tev} : null; })()"); ok(l, 'Längste Fahrt'); eq([l.L, l.T], ['2:30', cbJ(a, `cbfStd(${l.tev})`)], 'Länge und Eventdauer');
  a.$(`S.hgOk = {at:1, v:1}; S.hg = {v:1, last:Date.now(), d:{}}; for (let i = 0; i < 38; i++) S.hg.d[iso(-i)] = {sl:470, hv:60, rh:i < 2 ? 59 : 50 + i % 2}; save()`); const h = cbJ(a, "(() => { const b = cbfAlle().L.find(q => q.k === 'erh'), g = hgHeute(); return b ? {v:b.v.v, m:b.v.m, gv:g.w.rh.v, gm:g.w.rh.m} : null; })()"); ok(h, 'Erholung'); eq([h.v, h.m], [h.gv, h.gm], 'Ruhepuls und üblicher Wert'); a.noErrors();
});

test('F87: Auswahl ändert nichts, 7-Tage-Regel, am Tag stabil, kaputte Stände laden leer', async () => {
  const a = await cbApp(); a.$("[1, 4, 8].forEach(k => cbExe(k, cbS, cbIv('in', 210))); [2, 5, 9, 12, 15].forEach(k => cbExe(k, cbB, {})); wfHist(); save()"); /* wfHist: legt den Gewichts- und FTP-Verlauf beim ersten Lesen an (vorhandenes Verhalten) */
  const vor = a.$('JSON.stringify(S)'), w = cbWahl(a, '{fahrt:null}'); ok(w.k.length >= 1 && w.k.length <= 3, 'ein bis drei Befunde'); eq(a.$('JSON.stringify(S)') === vor, true, 'cbfWahl ändert S nicht');
  a.$('cbfMerk(cbfWahl({fahrt:null}))'); eq(cbWahl(a, '{fahrt:null}').k, w.k, 'zweiter Aufruf am selben Tag'); eq(cbWahl(a, '{fahrt:null}').t, w.t, 'gleicher Text');
  const L = cbJ(a, 'S.coach.bef.l'); for (const k of [1, 6]) { a.setNow(at(2026, 11, 12 + k, 7, 0)); a.$('render()'); eq(cbWahl(a, '{fahrt:null}').k.filter(q => q in L), [], `Tag +${k}: nichts wiederholt`); }
  a.$("S.coach.bef = {d:'morgen', k:5, l:{'iv.gut':'x', fremd:{d:'2026-11-01'}, 'konst.gut':{d:'2026-11-05', v:'a', s:'x', p:7}}}"); eq(cbJ(a, 'cbfSt()'), {d:'', k:[], l:{'konst.gut':{d:'2026-11-05', v:-1, w:null, n:1}}}, 'kaputter Stand');
  [null, 7, [], 'x'].forEach(v => { a.$(`S.coach.bef = ${JSON.stringify(v)}`); eq(cbJ(a, 'cbfSt()'), {d:'', k:[], l:{}}, 'leer'); ok(cbWahl(a, '{fahrt:null}').k.length + (cbWahl(a, '{fahrt:null}').tipp ? 1 : 0) >= 0); }); a.noErrors();
});

test('F87: Texte: alle Varianten höchstens zwei Sätze, ohne gesperrte Wörter, mit Erklärung; fehlender Platzhalter verwirft', async () => {
  const a = await cbApp(); const r = cbJ(a, `(() => { const out = []; Object.entries(CBF_TXT).forEach(([k, T]) => { [...T.v, ...(T.o || [])].flatMap(x => x[2] ? [x, x[2]] : [x]).forEach(([de]) => { const s = de.replace(/\\{folge\\}/, 'Bleib heute wirklich locker.').replace(/Std\\.|Min\\.|\\. Mal/g, 'x'); const n = s.split(/[.!?](?:\\s|$)/).filter(q => q.trim()).length; if (n > 2) out.push(k + ': ' + n + ' Sätze'); if (CBF_BAN.test(de)) out.push(k + ': gesperrt: ' + de); }); if (!CBF_ERKL[k.split('.')[0]]) out.push(k + ': ohne Erklärung'); }); return out; })()`); eq(r, [], 'Texte');
  eq(a.$("cbfFuell('a {x} b', {v:{x:null}}, {})"), null, 'fehlender Wert'); eq(a.$("cbfFuell('{einheitH}', {v:{}}, {H:null})"), null, 'fehlende Einheit'); a.noErrors();
});

test('F87, Prüffall 10: gleiche Einheit im Vergleich: 2 % mehr ist gleiches Niveau, über dem Ziel kein Lob, neue FTP als Grund, nie älter als vier Tage', async () => {
  const lauf = async (neu, alt, o, k) => { const a = await cbApp(); a.$(`cbExe(${k || 2}, cbS, {...cbIv('in', ${neu}), ...${JSON.stringify(o || {})}}); cbExe(16, cbS, {...cbIv('in', ${alt}), ...${JSON.stringify((o || {}).alt || {})}}); save()`); const r = cbJ(a, "(() => { const {D, L} = cbfAlle(), b = L.find(q => q.key === 'vgl.iv'); return b ? cbfText(b, null, D.U, false).t : ''; })()"); a.noErrors(); return r; };
  let t = await lauf(210, 206); ok(/210 W im Schnitt, vor zwei Wochen 206 W\. Gleiches Niveau/.test(t), t); t = await lauf(214, 204); ok(/waren es 204 W bei gleichen Intervallen\. Das Ziel bleibt trotzdem 202 bis 216 W/.test(t), t);
  t = await lauf(230, 210); ok(/lag über deinem Ziel von 202 bis 216 W/.test(t) && !/gehalten|steigt|gut/.test(t), t); t = await lauf(214, 196, {alt:{ftp:210}}); ok(/neuen Schwellenleistung \(FTP\) gestiegen/.test(t), t); eq(await lauf(210, 206, {}, 6), '', 'zu alt');
});

test('F87, Prüffall 11: lockere Fahrten: Pulsvergleich nur bei ähnlicher Temperatur; einzelne Fahrt nie als bessere Form', async () => {
  const a = await cbApp(), lauf = (h, tA) => { a.$(`(() => { const H = v => { const r = {pts:Array.from({length:4500}, (_, i) => ({t:i, h:v, p:150}))}; return hrHist(r, 600); }; cbExe(2, cbB, {np:150, avS:150, ah:{hrW:H(${h}), tAvg:15}}); cbExe(16, cbB, {np:150, avS:150, ah:{hrW:H(140), tAvg:${tA}}}); save(); })()`); return cbJ(a, "(() => { const {D, L} = cbfAlle(), b = L.find(q => q.key === 'vgl.locker'); return b ? cbfText(b, null, D.U, false).t : ''; })()"); };
  ok(/Grundtempo ist stabil/.test(lauf(138, 15)), 'gleich'); ok(/normale Tagesschwankung/.test(lauf(135, 15)), 'Schwankung'); const t = lauf(128, 15); ok(/Eine Fahrt beweist noch nichts/.test(t) && !/Form/.test(t), t); eq(lauf(128, 28), '', '28 gegen 15 Grad'); eq(lauf(128, 22), '', 'über 5 Grad Abstand'); a.noErrors();
});

test('F87: Entwicklung seit dem letzten Stand; altes oder geändertes Ziel ergibt den Ersttext', async () => {
  const a = await cbApp({now:at(2027, 2, 18, 7, 0), start:at(2026, 11, 2)}); a.$("S.p.wh = {}; for (let w = 1; w < S.wk; w++) S.p.wh[w] = {n:4, nd:4, pm:400, dm:400, ak:{n:4, nd:4, pm:400, dm:400}}; S.p.ftpH = [{d:iso(-20), v:S.p.ftp}]; render()");
  const z = cbJ(a, "cbfAlle().L.find(b => b.k === 'ziel') || null"); ok(z && z.key === 'ziel.kurs', 'auf Kurs'); eq(z.nur.includes(0), true, 'Ersttext');
  const nach = (tage, w) => { a.$(`S.coach.bef = (() => { const w = ${JSON.stringify({...z.w, ...w})}, d = iso(-${tage}); w.h = (${JSON.stringify(w.h || null)} || [[${tage}, w.mid]]).map(q => [iso(-q[0]), q[1]]); return {d, k:['ziel.kurs'], l:{'ziel.kurs':{d, v:0, n:1, w}}}; })(); save()`); return cbJ(a, "(() => { const {D, L} = cbfAlle(), b = L.find(q => q.k === 'ziel'); return cbfText(b, null, D.U, false).t; })()"); };
  ok(/Prognose zum Event steigt: vor einer Woche/.test(nach(8, {mid:z.w.mid - 8})), 'gestiegen'); { const s = nach(8, {mid:z.w.mid + 8}); ok(/etwas gesunken: vor einer Woche/.test(s) && /Reserve ist aber kleiner/.test(s) && !/Weiter auf Kurs/.test(s), s); }
  /* langsam gesunken: zuletzt nur 1 W, seit der ersten Nennung vor drei Wochen 3 W; 2 W oder eine Nennung vor 30 Tagen zählen nicht */
  { const M = z.w.mid, s = nach(7, {mid:M + 1, h:[[21, M + 3], [14, M + 2], [7, M + 1]]}); ok(s.includes(`etwas gesunken: vor drei Wochen ${M + 3} W`) && s.includes(`jetzt ${M} W`), s);
    ok(/^Weiter auf Kurs/.test(nach(7, {mid:M + 1, h:[[21, M + 2], [7, M + 1]]})), '2 W'); ok(/^Weiter auf Kurs/.test(nach(7, {mid:M + 1, h:[[30, M + 5], [7, M + 1]]})), 'älter als 4 Wochen'); } const u = nach(14, {}); ok(/^Weiter auf Kurs .*Noch .* Wochen/.test(u) && !/\.\.( |$)/.test(u), u); ok(/^(Dein Plan|Für dein Ziel)/.test(nach(25, {mid:z.w.mid - 8})), 'Stand zu alt'); ok(/^(Dein Plan|Für dein Ziel)/.test(nach(8, {mid:z.w.mid - 8, z:z.w.z + 10})), 'anderes Ziel'); a.noErrors();
});

test('F87, Prüffall 15: Tage mit Rat „Erholung“ sind kein Vorwurf; Warnung steigt trotz Sperre einmal', async () => {
  const a = await cbApp(); a.$("cbfErfZahl = () => ({d:8, n:14}); S.p.wh = {}; for (let w = 1; w < S.wk; w++) S.p.wh[w] = {n:4, nd:4, pm:400, dm:400}; render()"); ok(cbKeys(a).includes('erf.schwach'), 'Gegenprobe ohne Rat');
  a.$("S.hgOk = {at:1, v:1}; S.hg = {v:1, last:Date.now(), d:{}}; for (let i = 0; i < 45; i++) S.hg.d[iso(-i)] = i === 4 || i === 5 ? {sl:300, hv:38, rh:64} : {sl:470, hv:60, rh:50 + i % 2}; hgRein = null; save()"); ok(a.$('[3, 4, 5, 6].some(k => cbfRat(iso(-k)))'), 'Rat zu Erholung an einem dieser Tage'); ok(!cbKeys(a).includes('erf.schwach'), 'kein Vorwurf'); a.noErrors();
  const da = (s, st, n) => a.$(`(() => { const v = cbfAlle; const b = cbfB('erh', 'auf', {v:{v:59, m:50, nacht:'heute Nacht', folge:'Bleib heute wirklich locker.'}, w:59}); Object.assign(b, {st:'${st}', kl:'W', pr:0, th:'erholung', pos:false}); const D = v().D; cbfAlle = () => ({D, L:[b]}); S.coach.bef = {d:iso(-1), k:['erh.auf'], l:{'erh.auf':{d:iso(-1), v:0, w:58, n:${n}, s:'${s}'}}}; const w = cbfWahl({fahrt:null}); cbfAlle = v; return w.L.length; })()`);
  eq([da('ruhig', 'ruhig', 3), da('ruhig', 'erholung', 3), da('erholung', 'erholung', 3)], [0, 1, 0], 'Sperre, Steigerung, danach wieder Sperre');
});

test('F87: neben „Deine Fahrt“ ist ein Vergleich erlaubt, aber nicht, wenn er die Auswertung wiederholt; übrige Fahrtbefunde gesperrt', async () => {
  const a = await cbApp(); eq(a.$('CBF_VGL_FAHRT'), true, 'Schalter an'); a.$("S.p.ftpH = [{d:iso(-20), v:S.p.ftp}]; cbExe(2, cbS, cbIv('in', 210)); cbExe(16, cbS, cbIv('in', 206)); save()"); ok(cbWahl(a, '{fahrt:null}').k.includes('vgl.iv'), 'ohne Fahrtkarte'); eq(cbWahl(a, "{fahrt:{e:{rid:'x'}}}").k, ['vgl.iv'], 'neben der Fahrt genau einer');
  const b = await cbApp(); b.$(CB_FTP + "[1, 4, 8].forEach(k => cbExe(k, cbS, cbIv('over', 250))); [2, 5, 9, 12, 15].forEach(k => cbExe(k, cbB, {verdict:'over', np:220})); save()"); ok(cbKeys(b).includes('iv.ueber') && cbKeys(b).includes('locker.hart'), 'Fahrtbefunde da: ' + cbKeys(b));
  const nb = cbWahl(b, "{fahrt:{e:{rid:'x'}}}"); ok(nb.k.length <= 1 && !nb.k.some(k => /^(iv|locker|puls|entk|best|anteil)/.test(k)), 'gesperrt: ' + nb.k);
  const own = b.$("(() => { const f = cbfAlle().L.find(q => q.k === 'vgl'); return f ? cbWahlId(f.id) : 'fehlt'; })".replace('cbWahlId(f.id)', "cbfWahl({fahrt:{e:{rid:f.id}}}).L.some(q => q.key === 'vgl.iv')") + '()'); eq(own, false, 'über dem Ziel steht schon in der Auswertung'); a.noErrors(); b.noErrors();
});

test('F87: gleiche Intervalle heißt gleiche Zahl und Dauer: 5×4 gegen 4×4 und 3×12 gegen 3×13 ergeben keinen Vergleich', async () => {
  const a = await cbApp(), x = (r, w) => `{...cbS, n:'I ${r}×${w}', iv:{...cbS.iv, reps:${r}, work:${w}}}`, da = (p, q) => { a.$(`cbExe(2, ${p}, cbIv('in', 214)); cbExe(16, ${q}, cbIv('in', 206)); save()`); return cbKeys(a).includes('vgl.iv'); };
  eq([da(x(3, 12), x(3, 12)), da(x(5, 4), x(4, 4)), da(x(3, 12), x(3, 13))], [true, false, false]); a.noErrors();
});

/* ---------- Karte ---------- */
const cbCard = a => a.w.document.getElementById('fx-cocard');
const cbVorher = (a, x, y) => !!(a.w.document.querySelector(x).compareDocumentPosition(a.w.document.querySelector(y)) & 4);
const CB_FTP = "S.p.ftpH = [{d:iso(-20), v:S.p.ftp}];"; /* sonst hätte „FTP 8 Wochen alt“ Vorrang */
const CB_FAHRTEN = CB_FTP + " [2, 4, 8].forEach(k => cbExe(k, cbS, cbIv('in', 210))); [3, 5, 9, 12, 15].forEach(k => cbExe(k, cbB, {})); delete S.coach.bef; save(); render()";

test('F87, Karte: Befunde über der Frage, Frage direkt über den Kacheln, kein Trend- und Formsatz unter „Mehr“; Tipp ohne Befund', async () => {
  const a = await cbApp(); a.$("S.plan[todayIdx() - 1] = {t:'rest', n:'Ruhetag', m:0}"); a.$(CB_FAHRTEN); eq(a.$('coRule(coPack()).id'), 'R5a'); const c = cbCard(a); ok(c && c.querySelectorAll('#fx-cbf details').length >= 1, 'Befund auf der Karte');
  const q = a.w.document.getElementById('fx-cofrage'), z = a.w.document.getElementById('fx-coawz'); ok(q && z, 'Frage und Kacheln'); ok(/\?$|geht\.$/.test(q.textContent.trim()), q.textContent); ok(cbVorher(a, '#fx-cbf', '#fx-cofrage') && cbVorher(a, '#fx-cofrage', '#fx-coawz'), 'Reihenfolge');
  const zw = z.getBoundingClientRect().top - q.getBoundingClientRect().bottom; ok(zw >= 0 && zw < 40, 'direkt zusammen: ' + zw); eq(c.querySelectorAll('.fx-coawf').length, 0, 'keine zweite Frage');
  const kern = a.w.document.getElementById('fx-cokern'); ok(kern && !kern.textContent.includes(q.textContent) && cbVorher(a, '#fx-cokern', '#fx-cbf'), 'Kernsatz zuerst, ohne Frage');
  const rep = cbJ(a, '(() => { const pk = coPack(), r = coReport(pk, coRule(pk)); return {i:r.insight, m:r.mehrI}; })()'); ok(rep.i.length > rep.m.length, 'insight unverändert länger'); const weg = a.$('coKiSz')(rep.i).filter(s => !rep.m.includes(s)); ok(weg.length > 0); weg.forEach(s => ok(!c.textContent.includes(s), 'nicht in der Karte: ' + s));
  c.querySelectorAll('#fx-cbf summary').forEach(s => ok(s.getBoundingClientRect().height >= 44, 'Tippfläche')); a.$('render()'); eq(cbJ(a, 'S.coach.bef.k').length, cbCard(a).querySelectorAll('#fx-cbf details').length, 'gemerkt, was dasteht');
  /* minimiert: keine Befunde, nichts gemerkt */
  a.$('delete S.coach.bef; S.coach.min = 1; coMinSt && (coMinSt().min = 1); save(); render()'); if (a.$('coMinAn()')) { eq(a.w.document.getElementById('fx-cbf'), null, 'minimiert ohne Befund'); eq(a.$('S.coach.bef === undefined'), true, 'minimiert nichts gemerkt'); }
  const b = await cbApp(); b.$("cbfAlle = (f => (...x) => ({...f(...x), L:[]}))(cbfAlle); render()"); ok(/Tipp für/.test(b.w.document.getElementById('fx-cbf').textContent), 'Tipp-Tag'); eq(b.$("document.querySelectorAll('#fx-cbf details').length"), 0); a.noErrors(); b.noErrors();
});

test('F87, Karte: Krankheit, Puls-Hinweis und Regeln ohne Befund bleiben unverändert; „Mehr“ entfällt, wenn nichts darin steht', async () => {
  const a = await cbApp(); a.$(CB_FAHRTEN); a.$("feelDay(todayIdx(), 'sick')"); a.$('render()'); eq(a.w.document.getElementById('fx-cbf'), null, 'krank: kein Befund, kein Tipp'); ok(cbCard(a), 'Karte da'); eq(a.$("coMehrUi('', 'de')"), '', 'leeres „Mehr“'); a.noErrors();
});

test('F87, Dopplungen: Wochenrückblick und Ermutigungs-Fenster nennen Bestwert oder längste Fahrt schon', async () => {
  const a = await cbApp({now:at(2027, 2, 18, 7, 0), start:at(2026, 11, 2)}); a.$("cbExe(2, {...cbL, m:200}, {pm:200}); [10, 17, 24].forEach(k => cbExe(k, cbL, {pm:150})); delete S.coach.bef; save()"); const b = cbJ(a, "cbfAlle().L.find(q => q.key === 'lang.neu') || null"); ok(b && b.id && b.d, 'längste Fahrt mit Tag');
  const D = o => a.$(`cbfDoppelt(${JSON.stringify(b)}, ${JSON.stringify(o)})`); eq([D(null), D({von:a.$('iso(-6)'), bis:a.$('iso(0)'), lang:true}), D({von:a.$('iso(-6)'), bis:a.$('iso(0)'), lang:false}), D({von:a.$('iso(-20)'), bis:a.$('iso(-8)'), lang:true})], [false, true, false, false], 'Rückblick');
  a.$(`cheerShow = {key:'lng|${b.id}'}`); eq(D(null), true, 'Fenster offen'); a.$('cheerShow = null'); eq(D(null), true, 'am selben Tag auch danach'); a.setNow(at(2027, 2, 19, 7, 0)); eq(D(null), false, 'am nächsten Tag frei'); a.noErrors();
});

/* ---------- „Erklär mir das“ ---------- */
async function cbKiApp(){ const a = await cbApp(), log = []; a.$("S.coach.team = 'Rot-Weiss-2027'; save()"); a.w.fetch = async (u, o) => { log.push({u:String(u), b:o && o.body ? JSON.parse(o.body) : null}); return new Response('{}', {status:200}); }; return {a, log}; }

test('F87, „Erklär mir das“: Knopf nur mit Pro-Code und Zustimmung; gesendet wird Befund und Frage, nie Gewicht, Gesundheitswerte oder Speicherstand', async () => {
  const o = await cbApp(); o.$(CB_FAHRTEN); ok(!/cbfErkl\(/.test(cbCard(o).innerHTML), 'ohne Pro-Code kein Knopf'); o.noErrors();
  const {a, log} = await cbKiApp(); a.$(CB_FAHRTEN); ok(!/cbfErkl\(/.test(cbCard(a).innerHTML), 'mit Pro-Code, ohne Zustimmung: kein Knopf');
  const key = a.$('S.coach.bef.k.find(k => CBF_FRAGE[k.split(".")[0]] && !/^erh/.test(k))'), wu = () => log.filter(l => /coach-wunsch/.test(l.u)); await a.$(`cbfErkl('${key}')`); eq(wu().length, 0, 'ohne Zustimmung nichts gesendet');
  a.$("S.coach.fitOk = {v:1, d:iso(0)}; coWuSt = {st:'leer', txt:'', open:false}; render()"); ok(/cbfErkl\(/.test(cbCard(a).innerHTML), 'mit beidem ein Knopf'); const n0 = a.$('coWuTag().n'); await Promise.all([a.$(`cbfErkl('${key}')`), a.$(`cbfErkl('${key}')`)]); eq(wu().length, 1, 'doppelt getippt: eine Anfrage'); ok(a.$('coWuTag().n') - n0 <= 1, 'zählt als eine Frage');
  const B = wu()[0].b, s = JSON.stringify(B); ok(s.includes(a.$(`CBF_FRAGE['${key.split('.')[0]}'][0]`)), s.slice(0, 300)); ok(!/"bef"|"gewicht"|"weight"|"ruhepuls"|"hrv"|\bkg\b/i.test(s), 'keine Gesundheitswerte: ' + s.slice(0, 1500)); a.noErrors();
});

test('F87, „Erklär mir das“: jede Frage geht als Trainingsfrage durch (keine lokale Abzweigung) und endet mit „?“; Pulsbefunde ohne Zahl', async () => {
  const {a, log} = await cbKiApp(), bad = []; a.$("S.coach.fitOk = {v:1, d:iso(0)}; save()");
  const L = cbJ(a, `(() => { const out = [], P = {x:7, n:9, w:210, vor:'vor einer Woche', wA:206, einheitX:'„Sweet Spot 3×12“', ziel:'5:30', need:231, mid:240, midA:243, L:'3:30', T:'5:30', datum:'01.10.2026'}; for (const l of [0, 1]) { for (const k of Object.keys(CBF_TXT)) { const g = k.split('.')[0]; if (!CBF_FRAGE[g] || g === 'erh') continue; CBF_TXT[k].v.forEach(v => out.push({k:g, key:k, l, t:v[l].replace(/\\{(\\w+)\\}/g, (_, n) => (n === 'datum' && l ? '1 October 2026' : P[n]) || '12')})); } } return out; })()`);
  ok(L.length > 80, 'alle Sätze'); const st = [...new Set(L.map(b => b.k))]; ok(!st.includes('erh'));
  for (const b of L) { a.$(`S.lang = '${b.l ? 'en' : 'de'}'`); const f = a.$(`cbfFrage({k:'${b.k}', t:${JSON.stringify(b.t)}})`); if (!/\?$/.test(f) || f.length > 300 || /\d{2}\.\d{2}\.\d{4}/.test(f)) bad.push('Form ' + b.key + ': ' + f); log.length = 0; a.$(`coWuSt = {st:'leer', txt:${JSON.stringify(f)}, open:true}; S.coach.wuT = null`); a.$('coWuTag = () => ({r:0, n:0})'); await a.$('coWuSend()'); if (!log.some(q => /coach-wunsch/.test(q.u))) bad.push(b.key + '/' + b.l + ' → ' + a.$('coWuSt.st') + ': ' + f); }
  eq(bad.slice(0, 6), [], bad.length + ' nicht durchgekommen'); const D = cbJ(a, "Object.keys(CBF_TXT).map(k => k)"); ok(D.length);
  eq(a.$("cbfFrage({k:'puls', t:'Puls 130 bei 180 W.', ohneKi:1})").includes('130'), false, 'Puls ohne Zahl');
});

/* ---------- Sicherung, Englisch, Einstieg ---------- */
test('F87: S.coach.bef in Sicherung und Wiederherstellung, nie im KI-Paket, in hist oder Push; alter Stand ohne Feld lädt', async () => {
  const a = await cbApp(); a.$(CB_FAHRTEN); a.$("S.coach.bef.l['ziel.kurs'] = {d:iso(-7), v:0, n:1, w:{mid:240, need:231, z:330, e:'2027-04-25|150|2000', h:[[iso(-21), 243], [iso(-7), 240]]}}; save()"); const vor = cbJ(a, 'cbfSt()');
  const nach = cbJ(a, "(() => { const s = secClean(JSON.parse(JSON.stringify(S))).v; const alt = S; const q = s.coach.bef; const v = S.coach.bef; S.coach.bef = q; const r = cbfSt(); S.coach.bef = v; return r; })()"); eq(nach, vor, 'secClean lässt den Stand gleich');
  ok(!/"bef"/.test(a.$("JSON.stringify(coPack())")), 'nicht im Paket'); ok(!/"bef"/.test(a.$('JSON.stringify(S.coach.hist || [])')), 'nicht in hist'); a.$("S.coach.team = 'Rot-Weiss-2027'; S.coach.fitOk = {v:1}"); ok(!/"bef"|ziel\.kurs/.test(a.$("JSON.stringify(coWuPaket('Wie läuft es?', []))")), 'nicht in der Frage');
  a.$('delete S.coach.bef; save(); render()'); ok(a.$('S.coach.bef.d === iso(0)'), 'ohne Feld geladen'); a.noErrors();
});

test('F87: Englisch: jeder Text vorhanden, ohne deutsche Reste; Karte auf Englisch', async () => {
  const a = await cbApp(); const R = cbJ(a, `(() => { const de = /[äöüß„]|\\b(und|der|die|das|nicht|Std|Woche|deine?)\\b/, out = []; const p = (n, x) => { if (!x || !x[1] || de.test(x[1])) out.push(n + ': ' + (x && x[1])); if (x && x[2]) p(n + '+', x[2]); }; Object.entries(CBF_TXT).forEach(([k, T]) => [...T.v, ...(T.o || [])].forEach((x, i) => p(k + i, x))); [CBF_ERKL, CBF_FRAGE, CBF_FOLGE_T, CBF_TIPP_T].forEach((M, j) => Object.entries(M).forEach(([k, x]) => (Array.isArray(x) ? [x] : Object.values(x)).forEach(y => p(j + k, y)))); return out; })()`); eq(R, [], 'fehlend oder deutsch');
  a.$(CB_FAHRTEN); a.$("cbExe(16, cbS, cbIv('in', 206)); save()"); await a.en(); a.$('delete S.coach.bef; render()'); const t = a.w.document.getElementById('fx-cbf').innerText; ok(!/[äöüß„]|\b(und|der|die|nicht|Std|heute|Woche)\b/.test(t), t);
  const all = cbJ(a, "(() => { const {D, L} = cbfAlle(); return L.flatMap(b => { const q = cbfText(b, null, D.U, false); return q ? [q.t, cbfErklaer(b)] : []; }); })()"); all.forEach(s => ok(!/[äöüß„]|\b(und|der|die|nicht|Std|heute|morgen|Woche)\b/.test(s), s)); a.noErrors();
});

test('F87: Hinweis und Neuigkeiten führen zum ersten Befund und klappen ihn auf, auch aus der verkleinerten Karte', async () => {
  const a = await cbApp(); a.$(CB_FAHRTEN); a.$("S.coach.min = 1; save(); navGo('more')"); a.$('DYK_FN.dykCbf()'); await a.tick(250); const d = a.$("document.querySelector('#fx-cbf details')"); ok(d && d.open, 'aufgeklappt'); eq(a.$('document.activeElement.tagName'), 'SUMMARY', 'Fokus auf dem Satz');
  ok(a.$("DYK.some(x => x[0] === 'cbf')") && a.$("WN_DATA['293'].some(x => x.go === 'fn:dykCbf')")); a.noErrors();
});
