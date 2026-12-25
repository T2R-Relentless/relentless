/* F82: eine Quelle für alle Pacing-Bereiche. Event-Karte, Pacing-Seite und Text im Plan nennen für dasselbe Rennen dieselben Watt (heutige FTP,
   Fahrzeit aus evProfile). Soll: f82-watt-fachregeln.md, Abschnitte 2, 3 und 5. Der Eventtag zeigt keinen technischen Bereich mehr, der Export behält ihn. */
R.file = 'pacing-watt';
const pwD = a => a.w.document, pwGlatt = s => s.replace(/\s+/g, ' ').trim();
/* Pflichtfall 2 der Fachregeln: 75 km, 600 hm, 78 kg, FTP 256 W, ohne Zielzeit, Fahrzeit 135 Min. (IF 92) */
const PW_D = {goal:'event', eventName:'Jedermann-Cup', eventDate:'2027-06-06', ftp:256, weight:78, hours:8, dist:75, hm:600, startDate:'2026-11-09'};
async function pwApp(d, js, subs){ const a = await boot(); makePlan(a, {...PW_D, ...(d || {})}, subs); a.$(`cheerShow = null; goalOpen = null; wnShow = null; ${js || ''}; save()`); const s = pwD(a).createElement('style'); s.textContent = '::-webkit-scrollbar{display:none}'; pwD(a).head.appendChild(s); return a; }
/* Pacing-Feld der Karte eines Events */
const pwZelle = (a, id = 'main') => { a.page('ev-saison'); const c = [...pwD(a).querySelectorAll('.evcard')].find(e => e.dataset.ev === id), z = c && [...c.querySelectorAll('.nv-o, .grid > div')].find(e => /^Pacing/.test(e.textContent.trim())); ok(z, 'Pacing-Feld der Karte ' + id); return z; };
const pwKarte = (a, id) => pwGlatt(pwZelle(a, id).textContent);
const pwSeite = (a, id) => { a.$(`efSel = ${JSON.stringify(id || 'main')}`); a.page('ev-pace'); return pwGlatt(pwD(a).getElementById('app').textContent); };
/* Tabelle der Fachregeln, unabhängig nachgebaut: [Name, von, bis] in % FTP */
const pwSoll = (IF, tev, feld) => { const lang = tev >= 360, o = [];
  if (feld) { const u = Math.max(50, IF - 25); o.push(['Im Feld (Ø)', u, Math.max(u + 5, IF - 15)]); if (!lang) o.push(['Führung, Lücken schließen', 95, 105], ['Antritte, kurze Rampen (unter 1 Min.)', 110, 130]); }
  o.push([tev > 60 ? 'Erste Stunde, auch am Anstieg' : 'Ganze Strecke, auch am Anstieg', 0, IF], [feld ? 'Flach, allein im Wind' : 'Flach', IF - 8, IF]);
  if (tev > 60) { if (lang) o.push(['Anstiege bis zur Hälfte', 0, Math.min(85, IF + 8)], ['Anstiege ab der Hälfte', 0, Math.min(85, IF + 3)]); else o.push(['Anstiege nach der 1. Stunde', 0, Math.min(100, IF + 10)]); } return o; };
const pwZahl = ([l, lo, hi], ftp) => { const W = v => Math.round(ftp * v / 100); return [l, lo ? `${W(lo)}–${W(hi)} W` : `bis ${W(hi)} W`]; };

test('Tabelle der Fachregeln: Watt je Rennart mit FTP 256 W und 234 W auf Karte und Seite', async () => {
  const a = await boot(), J = (k, T, F) => a.$(`(() => { S = load(true); S.p = {ftp:${F}}; const w = egPw(S.p); return evPace('${k}', ${T}, ${F}).rows.map(r => egPaceWert(w, r)); })()`);
  /* Reihenfolge: Feld Ø, Führung, Antritte (nur Feld), erste Stunde, flach, Anstiege */
  for (const [k, T, F, soll] of [
    ['jed', 125, 256, ['174–200 W', '243–269 W', '282–333 W', 'bis 238 W', '218–238 W', 'bis 256 W']], ['tt', 60, 256, ['bis 256 W', '236–256 W']], ['rtf', 600, 256, ['bis 184 W', '164–184 W', 'bis 205 W', 'bis 192 W']],
    ['jed', 125, 234, ['159–183 W', '222–246 W', '257–304 W', 'bis 218 W', '199–218 W', 'bis 234 W']], ['tt', 60, 234, ['bis 234 W', '215–234 W']], ['rtf', 600, 234, ['bis 168 W', '150–168 W', 'bis 187 W', 'bis 176 W']],
    ['race', 45, 234, ['176–199 W', '222–246 W', '257–304 W', 'bis 234 W', '215–234 W']], ['jed', 600, 234, ['117–133 W', 'bis 168 W', '150–168 W', 'bis 187 W', 'bis 176 W']]]) eq(J(k, T, F), soll, `${k}, ${T} Min., ${F} W`);
  a.noErrors();
});

test('Jede Rennart, jede Fahrzeit von 20 bis 1.500 Min.: Karte, Seite und Plantext nennen dieselben Zahlen, alle nach der Tabelle', async () => {
  const a = await boot(), ifEv = a.$('ifEv');
  for (const ftp of [256, 234]) { a.$(`S = load(true); S.p = {ftp:${ftp}}`);
    for (const [k, draft] of [['race', ''], ['jed', ''], ['jed', 'solo'], ['race', 'grp'], ['tt', ''], ['rtf', '']]) { const feld = (k === 'race' || k === 'jed') && draft !== 'solo';
      /* Karte: Zeilen aus evPace, Seite: Feldzeilen und Regelbalken als HTML, Text: paceTxt */
      const L = a.$(`(() => { const w = egPw(S.p), tx = h => h.replace(/<svg[\\s\\S]*?<\\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim(), o = []; for (let t = 20; t <= 1500; t++) { const z = egPaceZ({tev:t}), f = egFeld('${k}', {draft:'${draft}'}); o.push([t, evPace('${k}', t, ${ftp}, '${draft}').rows.map(r => [r.l, egPaceWert(w, r)]), tx((f ? egFeldZ(z, w) : '') + egRegeln(z, w, f)), paceTxt(S.p, {tev:t})]); } return o; })()`);
      for (const [t, karte, seite, txt] of L) { const IF = Math.round(Math.max(.6, ifEv(t)) * 100), S = pwSoll(IF, t, feld).map(z => pwZahl(z, ftp)), wo = `${k} ${draft} ${t} Min.`;
        if (JSON.stringify(karte) !== JSON.stringify(S)) eq(karte, S, wo + ', Karte'); for (const [l, v] of S) if (!seite.includes(l) || !seite.includes(v)) throw new Fail(`${wo}, Seite: „${l} ${v}“ fehlt in ${seite}`);
        /* keine weitere Wattzahl auf der Seite, jede Zahl im Plantext kommt auch in der Tabelle vor */
        const erl = S.map(z => z[1]).join(' '), rest = (seite.match(/\d+(?=–\d+ W)|\d+(?= W)/g) || []).filter(n => !erl.includes(n)); if (rest.length) throw new Fail(`${wo}, Seite: fremde Werte ${rest}`);
        const m = /FTP (\d+) bis (\d+) W, am Berg bis (\d+) W(?:, später bis (\d+) W)?/.exec(txt); if (!m) throw new Fail(wo + ': ' + txt); const flach = S.find(z => /^Flach/.test(z[0]))[1], cl = S.filter(z => /^Anstiege/.test(z[0])).map(z => z[1]);
        if (`${m[1]}–${m[2]} W` !== flach) throw new Fail(`${wo}: Text ${m[0]}, Tabelle ${flach}`); if (cl.length ? cl[0] !== `bis ${m[3]} W` || (cl[1] && cl[1] !== `bis ${m[4]} W`) : m[3] !== m[2]) throw new Fail(`${wo}: Text ${m[0]}, Anstiege ${cl}`); } } }
  a.noErrors();
});

test('Ganze App, 75 km und 600 hm: Karte, Pacing-Seite und Eventtag nennen 215–236 W und bis 256 W, Ø im Feld 172–197 W', async () => {
  const a = await pwApp({}, 'S.p.lev = {pace:true}'); eq(a.$('evProfile(S.p).tev'), 135); const k = pwKarte(a), s = pwSeite(a);
  for (const [n, t] of [['Karte', k], ['Seite', s]]) { for (const w of ['172–197 W', '215–236 W', 'bis 236 W', 'bis 256 W', '243–269 W', '282–333 W']) ok(t.includes(w), `${n}: ${w} fehlt in ${t}`); ok(/Obergrenzen gelten für gleichmäßiges Fahren\. Führung und Antritte dürfen kurz darüber liegen\./.test(t), n + ': Feldsatz'); }
  ok(k.includes('Mit deiner heutigen FTP (256 W), gerechnet für etwa 2:15 Std.'), k); ok(a.$('seasonForecast(S.p)[0].ftp') > 256, 'Prognose ist höher'); ok(/Ohne Windschatten: Pacing-Plan: erste Stunde höchstens 92 %/.test(s), 'Text der Seite'); ok(!/Im Windschatten liegst du meist darunter/.test(s));
  const x = a.$("(() => { const d = Math.round((new Date('2027-06-06T12:00:00') - new Date(S.p.start + 'T12:00:00')) / 864e5); return genWeek(S.p, Math.floor(d / 7) + 1)[d % 7]; })()"); ok(/215 bis 236 W, am Berg bis 256 W/.test(x.st), 'Eventtag: ' + x.st); a.noErrors();
});

test('Event heute, im Juni und in 200 Tagen: gleiche Watt, solange FTP und Fahrzeit gleich sind; neue FTP wirkt überall', async () => {
  const a = await pwApp({eventDate:'2027-05-30'}), W = t => t.match(/(bis )?\d+(–\d+)? W/g).filter(v => !/\b(256|300) W\)/.test(v)); const zeilen = () => a.$("seasonForecast(S.p).find(o => o.main).pace.rows.map(r => [r.k, r.wLo, r.wHi])"), z1 = zeilen(), k1 = W(pwKarte(a));
  a.setNow(at(2027, 5, 30, 7, 0)); a.$('cheerShow = null; render(); cheerShow = null; goalOpen = null'); eq(a.$('S.p.ftp'), 256); eq(zeilen(), z1, 'am Renntag'); eq(W(pwKarte(a)), k1); ok(pwSeite(a).includes('215–236 W'));
  const b = await pwApp(); eq(b.$("seasonForecast(S.p).find(o => o.main).pace.rows.map(r => [r.k, r.wLo, r.wHi])"), z1, 'anderes Datum'); b.$('S.p.ftp = S.d.ftp = 300; save()'); const t = b.$('evProfile(S.p).tev'), IF = Math.round(b.$(`ifEv(${t})`) * 100), fl = `${Math.round(300 * (IF - 8) / 100)}–${Math.round(300 * IF / 100)} W`; ok(pwKarte(b).includes(fl) && pwSeite(b).includes(fl), 'neue FTP: ' + fl); a.noErrors(); b.noErrors();
});

test('Zwischenevents A, B und C: eigene Fahrzeit und Art, Karte und Seite gleich; C-Rennen ohne andere Watt', async () => {
  const a = await pwApp({}, '', [{name:'Klassiker', date:'2027-03-14', prio:'A', dist:150, hm:1800}, {name:'Bergzeitfahren', date:'2027-04-04', prio:'B', dist:15, hm:700}, {name:'RTF Rund ums Tal', date:'2027-02-21', prio:'C', dist:120, hm:900}]);
  for (const s of a.$('S.p.subs.map(s => [s.id, s.name])')) { const o = a.$(`(() => { const x = efList(S.p).find(q => q.id === '${s[0]}'), o = seasonForecast(S.p).find(q => q.id === '${s[0]}'); return {tev:x.r.tev, ftp:x.pp.ftp, kind:o.kind, pTev:o.pTev}; })()`), IF = Math.round(Math.max(.6, a.$(`ifEv(${o.tev})`)) * 100), feld = o.kind === 'race' || o.kind === 'jed'; eq(o.pTev, o.tev); eq(o.ftp, 256);
    const k = pwKarte(a, s[0]), p = pwSeite(a, s[0]); for (const [l, v] of pwSoll(IF, o.tev, feld).map(z => pwZahl(z, 256))) ok(k.includes(`${l} ${v}`) && p.includes(l) && p.includes(v), `${s[1]}: ${l} ${v}\n${k}\n${p}`); eq(/Im Feld/.test(k), feld, s[1]); eq(/Im Feld/.test(p), feld, s[1]); }
  a.noErrors();
});

test('Feld nur bei Rennen und Jedermann ohne „solo“: Zeitfahren mit „Rennen“ im Namen und Fahrweise solo ohne Feldzeilen', async () => {
  for (const [n, d, js, feld] of [['Zeitfahren mit „Rennen“ im Namen', {eventName:'Rennen am Ring, Zeitfahren'}, '', false], ['Art Zeitfahren', {eventName:'Rennen am Ring'}, "S.p.kind = 'tt'", false], ['Jedermann solo', {}, "S.p.draft = 'solo'", false], ['RTF', {eventName:'RTF Rennen'}, "S.p.kind = 'rtf'", false], ['Jedermann', {}, '', true]]) {
    const a = await pwApp(d, js), k = pwKarte(a), s = pwSeite(a); for (const [w, t] of [['Karte', k], ['Seite', s]]) for (const x of ['Im Feld (Ø)', 'Führung, Lücken schließen', 'allein im Wind', 'dürfen kurz darüber']) eq(t.includes(x), feld, `${n}, ${w}: „${x}“`); eq(s.includes('Ohne Windschatten:'), feld, n); ok(/\d+–\d+ W/.test(k)); a.noErrors(n); }
});

test('Ohne Leistungsmesser: Karte nie in Watt, mit Schwellenpuls dieselbe Pulsspanne wie die Seite, sonst Zone und Empfinden; Deutsch und Englisch', async () => {
  for (const lthr of [0, 168]) { const a = await pwApp({noPwr:true}, `S.p.noPwr = S.d.noPwr = true; S.p.lthr = S.d.lthr = ${lthr || 'null'}`);
    for (const en of [false, true]) { if (en) await a.en(); const k = pwKarte(a), s = pwSeite(a), sicht = a.text(), wo = `${en ? 'EN' : 'DE'}, Schwellenpuls ${lthr}: `; ok(!/\d W\b/.test(k), wo + k); ok(!/\d W\b/.test(sicht), wo + 'Seite: ' + (sicht.match(/.{20}\d W\b.{10}/) || [''])[0]); ok(!/%/.test(k), wo + 'keine Prozent: ' + k);
      if (lthr) { ok(k.includes(en ? 'Heart rate 143–155 bpm' : 'Puls 143–155 bpm'), wo + k); ok((en ? /143 (to|bis|–) ?155 bpm/ : /143 bis 155 bpm/).test(s), wo + 'Seite'); } else { ok(!/bpm/.test(k), wo); ok((en ? /short and hard/ : /kurz hart/).test(k) && (en ? /RPE|effort/i : /Empfinden \d+–\d+ von 10/).test(k), wo + k); }
      ok(k.includes(en ? 'Calculated for about 2:15 h' : 'Gerechnet für etwa 2:15 Std.'), wo + k); }
    a.noErrors(); }
  const m = await pwApp({}, 'S.p.pwMix = true; S.p.lthr = 168'); ok(/215–236 W/.test(pwKarte(m)) && /215–236 W/.test(pwSeite(m)), 'mal mit, mal ohne: Watt auf beiden'); m.noErrors();
});

test('Geschätzte FTP: „≈“ und „Vorläufig, FTP geschätzt“ auch auf der Karte', async () => {
  const a = await pwApp({}, "S.p.ftpHk = 'geschaetzt'"); for (const t of [pwKarte(a), pwSeite(a)]) ok(t.includes('≈ 215–236 W') && t.includes('Vorläufig, FTP geschätzt'), t.slice(0, 500)); a.noErrors();
});

test('Event ohne Distanz: Karte ohne erfundene Watt, Klick auf „Strecke eintragen“ öffnet das Formular; nach dem Eintragen stehen die Werte da', async () => {
  const a = await pwApp({dist:'', hm:''}), k = pwKarte(a); ok(/Strecke eintragen/.test(k) && !/\d W\b/.test(k) && !/Mit deiner heutigen/.test(k), k); const z = pwZelle(a); eq(z.tagName, 'BUTTON'); ok(z.getBoundingClientRect().height >= 44); z.click(); await a.tick(60);
  eq(a.$('evF && evF.id'), 'main', 'Formular des Hauptevents'); eq(a.$('pg'), 'ev-saison'); const D = pwD(a), f = [...D.querySelectorAll('#app label, #app p, .exov label, .exov p')].some(e => /Distanz/.test(e.textContent) && e.getClientRects().length); ok(f, 'Feld Distanz sichtbar');
  a.$("evF.dist = '75'; evF.hm = '600'"); a.w.evSave(); if (a.$('!!evProp')) a.w.evAccept(); ok(/215–236 W/.test(pwKarte(a)), pwKarte(a)); a.noErrors();
});

test('Bis 60 Min. keine Anstiegszeilen und nie über 100 % (ohne Führung und Antritte); vergangenes Event ohne Watt auf der Karte', async () => {
  const a = await pwApp({eventName:'Zeitfahren', dist:30, hm:50}, "S.p.kind = 'tt'"), k = pwKarte(a); ok(a.$('evProfile(S.p).tev') <= 60); ok(!/Anstiege (nach|bis|ab)/.test(k) && /bis 256 W/.test(k), k); ok((k.match(/\d+(?= W)/g) || []).every(v => +v <= 256), k);
  const b = await pwApp({}, '', [{name:'Kriterium', date:'2026-11-15', prio:'C', dist:60, hm:400}]), id = b.$('S.p.subs[0].id'); b.setNow(at(2026, 11, 18)); b.$('cheerShow = null; render()'); b.page('ev-saison'); const c = [...pwD(b).querySelectorAll('.evcard')].find(e => e.dataset.ev === id); if (c) ok(/vorbei/.test(c.textContent) && !/\d W\b/.test(c.textContent), pwGlatt(c.textContent)); a.noErrors(); b.noErrors();
});

/* ---------- Eventtag ---------- */
test('Eventtag, A-Event und Zwischenevent: „Renntempo, siehe Pacing-Plan“ statt Bereich in Kachel, Tippzeile, Vorlesetext und Kalender; Export behält ihn', async () => {
  for (const ohne of [false, true]) { const a = await pwApp(ohne ? {noPwr:true} : {}, ohne ? 'S.p.noPwr = S.d.noPwr = true' : '', [{name:'Klassiker', date:'2026-11-29', prio:'A', dist:60, hm:400}, {name:'Kriterium', date:'2026-11-15', prio:'B', dist:50, hm:300}]), tot = a.$('phases(S.p).slice(-1)[0].to');
    for (const en of [false, true]) { if (en) { await a.en(); a.w.__iMiss = new Map(); } for (const w of [1, 3, tot]) { a.page('week'); a.$(`goWeek(${w})`); const i = a.$("(viewPlan || S.plan).findIndex(x => x.t === 'race' || /^Eventtag/.test(x.n || ''))"), wo = `${en ? 'EN' : 'DE'} Woche ${w}${ohne ? ' ohne Leistungsmesser' : ''}`; ok(i >= 0, wo + ': Renntag'); const K = a.det(i), G = [...K.querySelectorAll('.grid')].find(g => /Renntempo|Race pace/i.test(g.textContent)); ok(G && G.children.length === 1 && !G.classList.contains('grid-cols-3') && !G.classList.contains('grid-cols-2'), wo + ': eine Kachel über die ganze Breite'); ok(!/\bZ\d|Zone/.test(G.textContent), wo + ': keine Zone in der Kachel');
        ok((en ? /Race pace.*see pacing plan|see pacing plan.*Race pace/i : /Renntempo.*siehe Pacing-Plan/).test(pwGlatt(G.textContent)), wo + ': ' + G.textContent); ok(!/%|\d W\b|bpm/.test(G.textContent), wo + ': ' + G.textContent);
        const x = `(viewPlan || S.plan)[${i}]`, say = a.$(`wkSay(${x})`), b = a.$(`wkBlocks(${x}).filter(b => b.k === 'race').map(b => wkTgt(b, S.p.ftp, ${x}))`); ok(b.length && b.every(t => t === (en ? 'see pacing plan' : 'siehe Pacing-Plan')), wo + ': Tippzeile ' + b); ok(!/Prozent|percent|Puls|heart rate/.test(say) && say.includes(en ? 'see pacing plan' : 'siehe Pacing-Plan'), wo + ': ' + say); ok([...K.querySelectorAll('svg[aria-label]')].some(s => s.getAttribute('aria-label') === say), wo + ': Vorlesetext der Grafik');
        ok(a.$(`${x}.lo > 0 && ${x}.hi > ${x}.lo`), wo + ': technischer Bereich bleibt'); ok(/Power="0\.\d+"/.test(a.$(`zwoXml(S.p, ${x}, null, 'x')`)), 'Export'); if (en) eq([...a.w.__iMiss.keys()].filter(q => /Renntempo|Pacing/.test(q)), [], wo); }
      const C = a.$("calItems('all').filter(q => { const x = (q.w === S.wk ? S.plan : genWeek(S.p, q.w))[q.i]; return x.t === 'race' || /^Eventtag/.test(x.n || ''); }).map(q => [q.sum, q.desc])"); eq(C.length, 3, 'Renntage im Kalender: ' + C.map(q => q[0]).join(' | ')); C.forEach(([s, d]) => { const vor = d.split(' TSS ')[0]; ok(vor.includes(en ? 'Race pace, see pacing plan' : 'Renntempo, siehe Pacing-Plan') && !/\d W\b|% FTP|\d%|\bZ\d|Sweet Spot/.test(vor), s + ': ' + vor); });
      const N = a.$("calItems('all').filter(q => { const x = (q.w === S.wk ? S.plan : genWeek(S.p, q.w))[q.i]; return x.m && !wpEvDay(x); }).map(q => [q.sum, q.desc, znLbl((q.w === S.wk ? S.plan : genWeek(S.p, q.w))[q.i])])"); ok(N.length > 20 && N.every(([, d, z]) => d.includes(`(${z})`)), 'normale Tage im Kalender behalten die Zone'); }
    /* andere Tage unverändert mit Bereich */
    const j = a.$("S.plan.findIndex(x => x.m && x.t !== 'race' && x.iv)"); if (j >= 0 && !ohne) { a.page('week'); ok(/\d+–\d+ W/.test(a.det(j).textContent), 'normale Einheit behält Watt'); } a.noErrors(); }
});

test('Tippzeile der Grafik am Renntag per Berührung: „siehe Pacing-Plan“, keine Prozent', async () => {
  const a = await pwApp({}, '', [{name:'Kriterium', date:'2026-11-15', prio:'B', dist:50, hm:300}]); a.page('week'); const K = a.det(6), g = [...K.querySelectorAll('svg[aria-label]')].find(s => /Pacing-Plan/.test(s.getAttribute('aria-label'))); ok(g, 'Grafik'); const vor = K.textContent; g.scrollIntoView({block:'center', behavior:'instant'}); await a.tick(30); const r = g.getBoundingClientRect(), q = {clientX:r.left + r.width / 2, clientY:r.top + r.height / 2, bubbles:true, cancelable:true, pointerId:1, isPrimary:true};
  const ziel = pwD(a).elementFromPoint(q.clientX, q.clientY) || g; ziel.dispatchEvent(new a.w.PointerEvent('pointerdown', q)); ziel.dispatchEvent(new a.w.PointerEvent('pointerup', q)); await a.tick(60); const t = a.$("document.getElementById('fx-wkt').textContent"); ok(t !== vor && /Renntempo[^.]{0,40}siehe Pacing-Plan/.test(t), 'Tippzeile: ' + pwGlatt(t).slice(0, 400)); a.noErrors();
});

/* „Heute“ am Tag des Events: mit Watt, nur mit Puls, ohne beides */
test('Event ist heute (Haupt-, A-, B- und C-Event): „Heute“ ohne technischen Bereich, Zonenkürzel und Unterhaltungssatz, dafür „Renntempo, siehe Pacing-Plan“; Trainingstag wie immer', async () => {
  const E = [['C', at(2026, 11, 22, 7, 0)], ['B', at(2026, 11, 15, 7, 0)], ['A', at(2026, 11, 29, 7, 0)], ['main', at(2027, 6, 6, 7, 0)]], subs = [{name:'Kriterium', date:'2026-11-15', prio:'B', dist:50, hm:300}, {name:'Feierabendrennen', date:'2026-11-22', prio:'C', dist:40, hm:200}, {name:'Klassiker', date:'2026-11-29', prio:'A', dist:60, hm:400}];
  for (const [art, d, js] of [['Watt', {}, ''], ['Puls', {noPwr:true}, 'S.p.noPwr = S.d.noPwr = true; S.p.lthr = S.d.lthr = 168'], ['ohne beides', {noPwr:true}, 'S.p.noPwr = S.d.noPwr = true; S.p.lthr = S.d.lthr = null']]) {
    for (const [prio, uhr] of E) { const a = await pwApp(d, js, subs); a.setNow(uhr); a.$('cheerShow = null; render(); cheerShow = null; goalOpen = null; wnShow = null');
      for (const en of [false, true]) { if (en) { await a.en(); a.w.__iMiss = new Map(); } a.page(null); a.$('cheerShow = null; render()'); const wo = `${art}, ${prio}-Event${en ? ', EN' : ''}`, H = pwD(a).querySelector('.hero'), x = a.$('S.plan[todayIdx()]'); ok(x.t === 'race' || /^Eventtag/.test(x.n), wo + ': heute ist Renntag, ist ' + x.n); if (prio !== 'main') eq(x.subPrio, prio, wo);
        const tx = pwGlatt(H.textContent), kopf = pwGlatt(H.querySelector('.hmeta').textContent), soll = en ? 'Race pace, see pacing plan' : 'Renntempo, siehe Pacing-Plan'; ok(!kopf.includes(soll), wo + ': keine Wiederholung in der Kopfzeile ' + kopf); ok(!/\bZ\d|Sweet Spot/.test(kopf), wo + ': Zone in ' + kopf); ok(!/\d W\b|%|bpm|Puls|Heart rate|Empfinden|RPE/i.test(kopf), wo + ': Bereich in ' + kopf);
        const z = [...H.querySelectorAll('.hrow .hrm')].map(e => pwGlatt(e.textContent)); ok(z.includes(soll), wo + ': „So fährst du“: ' + z.join(' | ')); ok(!z.some(t => /^Z\d|\bZ\d\b/.test(t)), wo + ': ' + z.join(' | ')); ok(!/unterhalten|ganzen Sätzen|full sentences|conversation/i.test(tx), wo + ': Unterhaltungssatz');
        const W = v => Math.round(a.$('S.p.ftp') * v / 100), h = a.$(`hrRng(${x.lo}, ${x.hi})`), say = [...H.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' '); for (const t of [`${W(x.lo)}–${W(x.hi)} W`, `${x.lo}–${x.hi} %`, `${x.lo}–${x.hi}%`, ...(h ? [`${h[0]}–${h[1]}`, `${h[0]} bis ${h[1]}`] : [])]) ok(!(tx + ' ' + say).includes(t), `${wo}: technischer Bereich ${t}`); ok(!/Prozent FTP|percent FTP/.test(say), wo + ': ' + say); if (en) eq([...a.w.__iMiss.keys()].filter(q => /Renntempo|Pacing/.test(q)), [], wo); }
      a.noErrors(`${art}, ${prio}`); }
    /* Trainingstag am selben Aufbau: Bereich, Zone und Unterhaltungssatz bleiben */
    const b = await pwApp(d, js, subs); b.$("S.plan[todayIdx()] = {t:'base', n:'Grundlage Z2', m:90, lo:56, hi:72, cad:'90 U/min', st:'Locker', tip:'Tipp'}; S.done = {}; save()"); b.page(null); const H = pwD(b).querySelector('.hero'), k = pwGlatt(H.querySelector('.hmeta').textContent), h = b.$('hrRng(56, 72)'); ok(/Z2/.test(k), art + ': Zone am Trainingstag: ' + k); ok(k.includes(art === 'Watt' ? '143–184 W' : art === 'Puls' ? `Puls ${h[0]}–${h[1]}` : 'Empfinden'), art + ': ' + k); ok(/in ganzen Sätzen unterhalten/.test(H.textContent), art + ': Unterhaltungssatz bleibt'); ok(!/Renntempo|Pacing-Plan/.test(H.textContent)); b.page('week'); ok(/Zone/.test(b.det(2).querySelector('.grid-cols-3').textContent), art + ': Zonenkachel bleibt'); b.noErrors(); }
});

/* ---------- Darstellung, Texte, Altdaten ---------- */
test('375 pt, Deutsch und Englisch: Karte und Seite laufen nicht über, keine Knöpfe in Knöpfen, alles übersetzt; Infotext nennt beide FTP', async () => {
  const a = await pwApp({eventName:'Donaudampfschifffahrts-Jedermannrennen'}, '', [{name:'Kriterium', date:'2027-03-14', prio:'B', dist:60, hm:400}]), D = pwD(a); a.f.style.width = '375px'; a.f.parentNode.style.width = '375px'; await a.tick(30);
  try { for (const en of [false, true]) { if (en) { await a.en(); a.w.__iMiss = new Map(); } for (const k of ['ev-saison', 'ev-pace']) { a.page(k); await a.tick(20); ok(D.documentElement.scrollWidth <= 375, `${k}: ${D.documentElement.scrollWidth}`); eq(D.querySelectorAll('button button, button a').length, 0); if (k === 'ev-saison') { const z = pwZelle(a), b = z.getBoundingClientRect(); [...z.querySelectorAll('span')].forEach(e => { const r = e.getBoundingClientRect(); ok(r.right <= b.right + .5, 'ragt hinaus: ' + e.textContent); }); if (en) ok(!/Im Feld|Führung|Anstiege|Flach|Stunde|Obergrenzen|heutigen/.test(z.textContent), z.textContent); } }
      a.page('ev-saison'); const t = pwGlatt(D.getElementById('app').textContent); if (!en) ok(t.includes('Die Zielzeit rechnet mit deiner erwarteten FTP am Eventtag, das Pacing mit deiner heutigen.')); ok(!/Pacing rechnen mit deiner erwarteten/.test(t));
      if (en) { a.page('ev-pace'); ok(/In the bunch \(avg\)/.test(a.voll()) && /Without drafting:/.test(a.voll()) && !/Ohne Windschatten|Im Feld/.test(a.voll())); eq([...a.w.__iMiss.keys()].filter(q => /Feld|Führung|Antritte|Windschatten|Obergrenzen|Renntempo|Zielzeit rechnet|allein/.test(q)), [], 'fehlende Übersetzungen'); } } }
  finally { a.f.parentNode.style.width = ''; } a.noErrors();
});

test('Altdaten ohne Art, Fahrweise und Hebel laufen; Plan bleibt beim Ansehen unverändert', async () => {
  const a = await pwApp({}, '', [{name:'Kriterium', date:'2027-03-14', prio:'B', dist:60, hm:400}]); a.$("['kind', 'draft', 'lev', 'ftpH', 'lthr'].forEach(k => { delete S.p[k]; delete S.d[k]; }); S.p.subs.forEach(s => { delete s.kind; delete s.draft; }); save()");
  const b = await boot({store:a.store()}); b.$('cheerShow = null; wnShow = null; goalOpen = null'); const st = b.$('JSON.stringify([S.plan, S.p])'); ok(/215–236 W/.test(pwKarte(b)) && /215–236 W/.test(pwSeite(b))); ok(!/NaN|undefined/.test(b.voll())); eq(b.$('JSON.stringify([S.plan, S.p])'), st, 'nichts geändert'); b.noErrors();
});

/* ---------- Korrekturrunde 2 ---------- */
test('Renntag: Kachel im Tag und Zeile auf „Heute“ führen per Klick zum Pacing-Plan dieses Events und zurück; ohne Strecke oder krank bleibt es Text; Deutsch und Englisch', async () => {
  const E = [['main', at(2027, 6, 6, 7, 0)], ['B', at(2026, 11, 15, 7, 0)]], subs = [{name:'Kriterium', date:'2026-11-15', prio:'B', dist:50, hm:300}], zu = '[onclick^="nvEvent(\'ev-pace\'"]', kachel = '#fx-wkt .grid > button' + zu, zeile = '.hero button.hrow' + zu;
  for (const [prio, uhr] of E) for (const en of [false, true]) { const a = await pwApp({}, '', subs), D = pwD(a), id = prio === 'main' ? 'main' : a.$('S.p.subs[0].id'), wo = `${prio}${en ? ', EN' : ''}: `; a.setNow(uhr); a.$('cheerShow = null; render(); cheerShow = null; goalOpen = null; wnShow = null'); if (en) { await a.en(); a.w.__iMiss = new Map(); } a.f.style.width = '375px'; a.f.parentNode.style.width = '375px';
    try { for (const [von, sel, txt] of [[null, zeile, en ? 'Race pace, see pacing plan' : 'Renntempo, siehe Pacing-Plan'], ['week', kachel, en ? 'see pacing plan' : 'siehe Pacing-Plan']]) { a.$(`NV = []; navGo(${von ? "'week'" : 'null'})`); if (von) a.det(a.$('todayIdx()')); await a.tick(30);
        const b = D.querySelector(sel); ok(b && b.getClientRects().length, wo + (von || 'Heute') + ': kein Knopf'); ok(pwGlatt(b.textContent).includes(txt), wo + b.textContent); const r = b.getBoundingClientRect(); ok(r.height >= 44 && r.width >= 44 && r.right <= 375, `${wo}${r.width}×${r.height}`); eq(D.querySelectorAll('button button, button a, a button, button .gl').length, 0, wo + 'verschachtelt'); ok(!en || b.title === 'Open pacing plan', b.title);
        b.click(); await a.tick(30); eq([a.$('pg'), a.$('efSel')], ['ev-pace', id], wo); eq(a.$('NV.length'), 1, wo + 'ein Schritt'); const z = D.querySelector('.nv-z'); eq(z.querySelector('span:last-child').textContent, von ? (en ? 'Week' : 'Woche') : en ? 'Today' : 'Heute', wo); z.click(); await a.tick(30); eq(a.$('pg'), von, wo + 'zurück'); ok(D.querySelector(sel), wo + 'derselbe Ort'); }
      if (en) eq([...a.w.__iMiss.keys()].filter(q => /Pacing|Renntempo|öffnen/.test(q)), [], wo); } finally { a.f.parentNode.style.width = ''; } a.noErrors(wo); }
  /* ohne Ziel */
  for (const [was, d, js] of [['ohne Strecke', {dist:'', hm:''}, ''], ['krank', {}, "S.plan[todayIdx()].feel = 'sick'; render()"]]) { const a = await pwApp(d), D = pwD(a); a.setNow(at(2027, 6, 6, 7, 0)); a.$('cheerShow = null; render(); cheerShow = null; goalOpen = null; wnShow = null'); if (js) a.$(js); a.$('navGo(null)'); await a.tick(20); ok(!D.querySelector(zeile), was + ': Heute'); if (!js) ok(/Renntempo, siehe Pacing-Plan/.test(pwGlatt(D.querySelector('.hero').textContent)), was + ': Text bleibt'); a.$("navGo('week')"); const K = a.det(a.$('todayIdx()')); ok(!K.querySelector('.grid > button' + zu), was + ': Kachel'); if (!js) ok(/siehe Pacing-Plan/.test(K.textContent), was); a.noErrors(was); }
});

test('Karte: Name links, Wert rechts, „1 Min.“ und „von 10“ brechen nicht um; kein Windschatten-Hinweis bei Feldrennen; bis 60 Min. „Ganze Strecke“', async () => {
  for (const np of [false, true]) { const a = await pwApp({noPwr:np}, np ? 'S.p.noPwr = S.d.noPwr = true; S.p.lthr = S.d.lthr = null' : ''); a.f.style.width = '375px'; a.f.parentNode.style.width = '375px';
    try { for (const en of [false, true]) { if (en) await a.en(); const z = pwZelle(a), L = [...z.querySelectorAll('.ev-pz')], b = z.getBoundingClientRect(); await a.tick(20); eq(L.length, 6); L.forEach(e => { const n = e.querySelector('span').getBoundingClientRect(), w = e.querySelector('b').getBoundingClientRect(); ok(n.right <= w.left && w.right <= b.right && Math.abs(w.top - n.top) < 6, e.textContent); }); ok((en ? /under 1\u00a0min\)/ : /unter 1\u00a0Min\.\)/).test(z.textContent), z.textContent); if (np) ok(/\d\u00a0(von|of)\u00a010/.test(z.textContent), z.textContent); ok(!/Kräfte sparen|Save energy/.test(z.textContent)); } } finally { a.f.parentNode.style.width = ''; } a.noErrors(); }
  const c = await pwApp({eventName:'Zeitfahren', dist:30, hm:50}, "S.p.kind = 'tt'"); for (const t of [pwKarte(c), pwSeite(c)]) ok(/Ganze Strecke, auch am Anstieg/.test(t) && !/Erste Stunde, auch/.test(t), t); c.noErrors();
});
