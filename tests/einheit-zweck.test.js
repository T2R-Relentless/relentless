/* „Wozu diese Einheit?“ (39a-einheit-zweck.js): jede erzeugbare Einheit hat eine Erklärung, jeder Plangrund gilt wirklich, Fragen an Caden
   dazu beantwortet die App selbst. Nutzt cwApp, cwFake, cwSend (coach-wunsch) und wtApp (woche-tage). */
R.file = 'einheit-zweck';
const EZ_EV = {goal:'event', eventName:'Rundfahrt', eventDate:'2027-05-15', ftp:260, weight:75};
const EZ_TYP = {alpin:{dist:120, hm:3500}, huegel:{dist:120, hm:1600}, punch:{dist:80, hm:900}, flach:{dist:90, hm:200}, ultra:{dist:400, hm:4000}};
const ezPlan = async (d, subs) => { const a = await boot(); makePlan(a, d, subs); return a; };
const ezAlle = a => a.$('(() => { const L = phases(S.p).slice(-1)[0].to, o = []; for (let w = 1; w <= L; w++) genWeek(S.p, w).forEach((x, i) => o.push({w, i, x, t:ezText(x, w, "de"), e:ezText(x, w, "en")})); return o; })()');
const EZ_OHNE = /^(Eventtag|A-Event|Deine Zieltour|Urlaub)/;
function ezPruef(L, nm){ for (const {w, x, t, e} of L) { const m = `${nm}, Woche ${w}: ${x.n}`; if (EZ_OHNE.test(x.n)) { eq(t, null, m); continue; } ok(t && t.z && t.f, m + ' ohne Erklärung'); eq(e.k, t.k, m); ok(e.z && e.f && !!e.j === !!t.j, m + ' englisch'); } }

test('Zweck: Texte vollständig in Deutsch und Englisch, kurz, ohne verbotene Aussagen', async () => {
  const a = await boot(), T = a.$('EZ_TXT');
  for (const [k, t] of Object.entries(T)) { ok(t.z.length === 2 && t.f.length === 2 && [...t.z, ...t.f].every(s => /[.!?]$/.test(s)), k); ok(t.z[0].length <= 140 && t.f[0].length <= 220, k + ' zu lang'); ok(t.z[0] !== t.z[1], k + ' übersetzt'); }
  const alle = JSON.stringify([T, a.$('EZ_PH'), a.$('EZ_TY'), a.$('EZ_MEHR'), a.$('EZ_VGL')]);
  ok(!/Laktat|lactate|Fettverbrenn|fat burning|du wirst (?:schneller|besser|stärker)|garantiert|\d ?%|abnehm|Kalorien|30\/15 ist besser|30\/15 is better/i.test(alle), 'Sperrliste');
  a.noErrors();
});

for (const [ty, d] of Object.entries(EZ_TYP)) test(`Zweck: Eventplan ${ty}, jede Einheit erklärt, Streckengrund nur wenn er gilt`, async () => {
  for (const fmt of ['race', 'tour']) for (const hours of [4, 10]) {
    const a = await ezPlan({...EZ_EV, ...d, evTy:ty, fmt, hours}, ty === 'huegel' ? [{name:'Test B', date:'2027-03-21', prio:'B', dist:80, hm:600}, {name:'Test C', date:'2027-02-21', prio:'C', dist:60, hm:300}] : undefined), L = ezAlle(a), nm = `${ty} ${fmt} ${hours}`;
    ezPruef(L, nm); const TY = a.$('EZ_TY'), ph = a.$('phases(S.p)'), PH = a.$('EZ_PH'); let n = 0;
    for (const {w, x, t} of L) { if (!t || !t.j) continue; const P = ph.find(q => w >= q.from && w <= q.to), rec = a.$('recWk')(a.$('S.p'), w), m = `${nm}, Woche ${w}: ${x.n}: ${t.j}`;
      for (const [k, v] of Object.entries(TY)) if (v.slice(1).some(s => s[0] === t.j)) { ok(k === ty || (/flach|punch/.test(k) && TY[ty].slice(1).some(s => s[0] === t.j)), m); ok(['build', 'peak'].includes(P.key) && !rec && v[0].includes(t.k), m); n++; }
      if (t.j === PH.leicht[0]) ok(rec && P.key !== 'taper', m); if (t.j === PH.taper[0]) eq(P.key, 'taper', m); if (t.j === PH.base[0]) ok(P.key === 'base' && !P.prep, m); if (t.j === PH.wahl[0]) ok(x.vk, m); }
    ok(n > 0, nm + ': Streckengrund kommt vor'); a.noErrors();
  }
});

test('Zweck: FTP-Ziel und Fitnessziele, nie ein Eventgrund', async () => {
  for (const d of [{goal:'ftp', ftp:240, ftpTarget:270, endDate:'2027-04-30', hours:8}, ...['endur', 'speed', 'health', 'restart'].map(f => ({goal:'fitness', ffocus:f, ...(f === 'endur' ? {ftour:240} : {}), endDate:'2027-04-30', hours:7}))]) {
    const a = await ezPlan(d), L = ezAlle(a); ezPruef(L, d.ffocus || d.goal); ok(L.every(q => !q.t || !/Dein Event|schnellen Feld/.test(q.t.j)), 'kein Event'); a.noErrors();
  }
});

test('Zweck: Varianten nach ihrer Form erklärt, Grund ist die eigene Wahl', async () => {
  const a = await boot(); makePlan(a, {...EZ_EV, ...EZ_TYP.huegel, hours:10});
  const V = a.$(`(() => { const o = []; for (const x of [{...D('vo2', 'VO2max 5×4', 75, 106, 120, 'x', 'x', 'x'), iv:{reps:5, work:4, rest:4, lo:106, hi:120, wu:15, cd:10}}, {...D('thr', 'Schwelle 2×20', 90, 95, 105, 'x', 'x', 'x'), iv:{reps:2, work:20, rest:10, lo:95, hi:105, wu:20, cd:15}}, {...D('sst', 'Sweet Spot 3×12', 75, 88, 94, 'x', 'x', 'x'), iv:{reps:3, work:12, rest:5, lo:88, hi:94, wu:15, cd:10}}, D('base', 'Grundlage Z2', 90, 56, 75, 'x', 'x', 'x'), D('rec', 'Rekom', 45, 45, 55, 'x', 'x', 'x')]) vaList(x, true).forEach(r => o.push([r.T.k, r.y.n, ezText(r.y, 8, 'de')])); return o; })()`);
  ok(V.length > 15, 'Varianten: ' + V.length); V.forEach(([k, n, t]) => ok(t, k + ' ' + n)); const K = Object.fromEntries(V.map(([k, , t]) => [k, t]));
  for (const k of ['vo2-3015', 'vo2-2m', 'vo2-1m', 'vo2-pyr']) eq(K[k] && K[k].k, k);
  eq(a.$("ezArt({t:'vo2', n:'VO2max 40/20, 2×12', m:60, iv:{sets:2, reps:12, work:2 / 3, rest:1 / 3, lo:115, hi:125}})"), 'vo2-4020'); eq(K['vo2-3015'].j, a.$('EZ_PH.wahl[0]')); a.noErrors();
});

test('Zweck: entschärfte Tage nach der tatsächlichen Einheit, ohne Plangrund; Unbekanntes ohne Text', async () => {
  const a = await boot(); makePlan(a, {...EZ_EV, ...EZ_TYP.punch, hours:10}); const o = "orig:{t:'vo2', n:'VO2max 30/15', iv:{work:.5, rest:.25, lo:115}}";
  const T = s => a.$(`ezText(${s}, 9, 'de')`);
  let t = T(`{...D('base', 'Locker statt hart', 45, 56, 70, 'x', 'x', 'x'), feel:'mid', ${o}}`); eq([t.k, t.j], ['rec', '']);
  t = T(`{...D('vo2', 'VO2max 3×4 (reduziert)', 50, 106, 120, 'x', 'x', 'x'), adapted:true, iv:{reps:3, work:4, rest:4, lo:106, hi:120, wu:15, cd:10}}`); eq([t.k, t.j], ['vo2-45m', '']);
  eq(T(`D('vo2', 'Unbekannt', 50, 106, 120, 'x', 'x', 'x')`), null, 'ohne Struktur'); eq([T('null'), T('{...REST, vac:1, n:"Urlaub"}')], [null, null]);
  eq(T("{...D('vo2', 'Ergometer: 3×3 Min. hart', 45, 106, 118, '', 'x', 'x'), rz:{sub:'ergo'}}").k, 'reise-hart'); a.noErrors();
});

test('Zweck: Tagesdetails zugeklappt mit Text, Coach aus ohne Namen, englisch ohne deutsche Reste', async () => {
  const a = await wtApp(['R', 'SST', 'VO2', 'B60', 'B60', 'R', 'L240']); a.$('wtSel = {w:1, i:2}; open = 2; render()'); const e = () => a.w.document.querySelector('#fx-wkt .ez');
  ok(e() && !e().open, 'da und zu'); eq(e().querySelector('summary').textContent, 'Caden erklärt: Wozu diese Einheit?'); ok(e().textContent.includes(a.$('ezText(S.plan[2], 1).f')));
  e().open = true; await a.tick(30); a.w.render(); ok(e().open, 'bleibt offen'); a.$('S.coach = {...S.coach, on:false}; render()'); eq(e().querySelector('summary').textContent, 'Wozu diese Einheit?');
  await a.en(); a.$('render()'); ok(/^Why this session\?/.test(e().textContent) && !/[äöüß]|Einheit|Intervalle/.test(e().textContent), e().textContent); a.noErrors();
});

test('Zweck: Fragen an Caden beantwortet die App selbst, auch offline, ohne zu zählen', async () => {
  const a = await cwApp({name:''}), f = cwFake(a), T = a.$('EZ_TXT'); a.page(null); a.$(`S.plan[3] = {...D('vo2', 'VO2max 30/15', 60, 115, 125, 'x', 'x', 'x'), iv:{sets:3, reps:13, work:.5, rest:.25, sr:3, lo:115, hi:125, wu:15, cd:10}}; save()`);
  const n0 = a.$('coWuTag().n'), F = async t => { a.$('coWuSt = {st:"", txt:"", open:true}'); await cwSend(a, t); eq(a.$('coWuSt.st'), 'antwort', t); eq(a.$('coWuSt.res.quelle'), 'zweck', t); return a.$('coWuSt.res'); };
  let r = await F('Warum 30/15 für VO2max und nicht lange VO2max Intervalle am Stück?'); eq(r.grund, T['vo2-3015'].f[0], 'Vergleich: nur der Grund für die Form'); eq(r.mehr.length, 5);
  r = await F('Warum für VO2max 30/15?'); ok(r.grund.startsWith(T['vo2-3015'].z[0])); r = await F('Warum lange Intervalle statt 30/15?'); ok(r.grund.includes(T['vo2-45m'].f[0]), r.grund);
  r = await F('Warum keine langen Intervalle?'); eq(r.grund, a.$('EZ_VGL[0]')); r = await F('Wozu die Einheit am Donnerstag?'); ok(/VO2max 30\/15/.test(r.grund) && r.grund.includes(T['vo2-3015'].f[0]), r.grund);
  r = await F('Was bringt mir die lockere Fahrt?'); ok(r.grund.startsWith(T.base.z[0]), r.grund); r = await F('Wozu ein Ruhetag?'); ok(r.grund.startsWith(T.rest.z[0])); r = await F('Welchen Zweck hat Sweet Spot?'); ok(r.grund.includes(T.sst.f[0]), r.grund);
  ok(a.text().includes(T.sst.f[0]), 'angezeigt'); eq([f.n(), a.$('coWuTag().n')], [0, n0], 'nichts gesendet, nicht gezählt');
  await a.en(); r = await F('Why 30/15 and not long intervals?'); ok(r.grund.startsWith(T['vo2-3015'].f[1])); r = await F("What's the point of the easy ride?"); ok(r.grund.startsWith(T.base.z[1]), r.grund); r = await F('What does sweet spot do for me?'); ok(r.grund.includes(T.sst.f[1])); a.noErrors();
});

test('Zweck: andere Fragen gehen weiter ihren Weg, Gesundheit gewinnt', async () => {
  const a = await cwApp(), f = cwFake(a), Q = t => a.$(`ezFrage(${JSON.stringify(t)})`); a.page(null);
  /* Fragen der Code-Prüfung: Technik, Befinden, Verlauf, Planänderung, Essen */
  for (const t of ["Warum war mein Puls bei 30/15 so hoch?",
    "Warum waren die Intervalle gestern so schwer?",
    "Verschieb die 30/15 auf Freitag",
    "Wie viel Watt bei Sweet Spot?",
    "Was soll ich vor den Intervallen essen?",
    "Warum bin ich nach dem Long Ride so müde?",
    "Warum wurde die Einheit verschoben?",
    "Warum regnet es?",
    "Mach morgen Sweet Spot",
    "Was bringt mir Kreatin?",
    "Warum ist die Fahrt am Sonntag kürzer?",
    "Why was my interval session so slow?",
    "Warum wird die Einheit nicht auf Garmin übertragen?",
    "Warum fehlt die Einheit am Samstag?",
    "Warum quietscht mein Rad bei jeder Fahrt?",
    "Warum kann ich die Einheit nicht verschieben?",
    "Warum heute Intervalle? Ich will lieber locker fahren",
    "Warum habe ich keine Lust auf Training?",
    "Warum brennen meine Beine bei Intervallen?",
    "Warum schlafe ich nach Intervallen nicht gut?",
    "Warum schaffe ich die 30/15 nicht?",
    "Warum sinkt meine VO2max?",
    "Warum brauche ich vor den Intervallen Koffein?",
    "Warum bekomme ich Druck im Bauch bei Intervallen?",
    "Warum werde ich trotz Training nicht fitter?",
    "Warum erscheint meine Fahrt nicht?",
    "Warum ist meine FTP nach dem FTP-Test gesunken?",
    "Warum kostet das Training mit Caden?",
    "Why can't I finish the intervals?",
    "Why is my threshold so low?",
    "What do you do with my training data?",
    "What does the app do with my ride?",
    "Why can't I see the session on my Garmin?",
    "Warum habe ich diese Woche so viel Training?",
    "Wozu das ganze Training?",
    "Warum ist 30/15 nicht im Plan?",
    "Warum ist die Einheit nicht im Plan?",
    "Warum kein Sweet Spot?",
    "Warum habe ich so viele harte Einheiten?",
    "Was bringt mir das?",
    "Warum?",
    "Erklär mir die App",
    "Warum steht heute Intervalle an, obwohl ich krank bin?"]) eq(Q(t), null, t);
  await cwSend(a, 'Mein Knie tut weh, warum heute 30/15?'); eq([a.$('coWuSt.st'), f.n()], ['gesund', 0]); a.noErrors();
});

test('Zweck: weitere übliche Fragen, Tag ohne passende Einheit, „Erklär mir das“ bleibt bei der KI', async () => {
  const a = await cwApp({name:''}), f = cwFake(a), Q = t => a.$(`ezFrage(${JSON.stringify(t)})`), T = a.$('EZ_TXT'); a.page(null); /* Montag: Ruhetag, Di 5×4, Do 3×12, So Long Ride */
  for (const [t, k] of [['Warum Intervalle?', 'vo2-45m'], ['Was bringen mir Intervalle?', 'vo2-45m'], ['Warum 3×12?', 'sst'], ['Warum am Dienstag 5x4?', 'vo2-45m'], ['Welchem Zweck dient die Einheit morgen?', 'vo2-45m'], ['Erklär mir die Einheit am Donnerstag', 'sst'], ['Was soll das Training morgen bringen?', 'vo2-45m'], ['Warum so lange fahren am Sonntag?', 'long'], ['Warum habe ich heute frei?', 'rest'], ['Was ist der Sinn von Sweet Spot?', 'sst'], ['What is the session on Sunday for?', 'long'], ['What are 30/15 good for?', 'vo2-3015'], ['What are the benefits of zone 2?', 'base'], ['Why sweet spot on Thursday?', 'sst'], ['Warum 5x4 statt 30/15?', 'vo2-45m'], ['Why 5x4 and not 30/15?', 'vo2-45m'], ['Warum 30/15 statt 5x4?', 'vo2-3015'], ['Warum 5x4 Minuten?', 'vo2-45m'], ['Warum ist die lange Fahrt so lang?', 'long']]) { const r = Q(t); ok(r && r.grund.includes(T[k].f[0]), t + ' → ' + (r && r.grund)); }
  for (const t of ['Warum heute Intervalle?', 'Why am I doing intervals today?', 'Wozu die Einheit?', 'Warum heute die Fahrt?', 'Warum steht heute 30/15 an?', 'Warum ist Sonntag frei?', 'Warum Schwelle am Dienstag?', 'Warum am Dienstag Intervalle und am Donnerstag Sweet Spot?', 'Warum habe ich heute Training und morgen frei?', 'Warum VO2max statt Sweet Spot?', 'Warum 5x4 statt Sweet Spot?', 'Warum Sweet Spot statt Schwelle?']) eq(Q(t), null, 'Ruhetag: ' + t);
  a.$("coWuSt = {st:'', txt:'', open:true, bf:'Was bringt Sweet Spot?'}"); await cwSend(a, 'Was bringt Sweet Spot?'); eq(f.n(), 1, 'Erklär mir das geht an die KI'); a.noErrors();
});

test('Zweck: krank, Schmerzen, gesperrt und verteilter Long Ride ohne Text; gekürzte Intervalle auf dem Hinweg; langer FTP-Plan ohne Event', async () => {
  const a = await boot(); makePlan(a, {goal:'ftp', ftp:240, ftpTarget:280, endDate:'2027-10-30', hours:8}); const T = s => a.$(`ezText(${s}, 1, 'de')`), L = ezAlle(a);
  ok(L.some(q => q.t && q.t.j === a.$('EZ_PH.prepZ[0]')), 'Vorbereitung kommt vor'); ok(L.every(q => !q.t || !/Event/.test(q.t.j)), 'kein Event');
  for (const s of ["{...REST, n:'Ruhetag (krank)', feel:'sick'}", "{...REST, n:'Ruhetag (Schmerzen)'}", "{...REST, n:'Ruhetag (Warnzeichen)'}", "{...REST, n:'Tag gesperrt', blocked:true}", "{...REST, adapted:true}", "{...D('long', 'Long Ride', 90, 56, 75, 'x', 'x', 'x'), parts:[{m:45}, {m:45}]}"]) eq(T(s), null, s);
  eq(T("{...D('thr', 'Schwelle 2×10', 90, 95, 105, 'x', 'x', 'x'), iv:{reps:2, work:15, lo:95}, parts:[{m:45, iv:{reps:2, work:10, rest:5, lo:95, hi:105}}, {m:45}]}").k, 'thr-kurz'); a.noErrors();
});

test('Zweck: krank, Schmerzen, gesperrt: auch im Fragefeld kein Text über normale Ruhetage', async () => {
  const a = await cwApp(), Q = t => a.$(`ezFrage(${JSON.stringify(t)})`), L = ['Warum habe ich heute frei?', 'Warum heute Ruhetag?', 'Wozu ist der Ruhetag heute gut?', 'Was bringt mir der Ruhetag?', 'Wozu ein Ruhetag?', 'Why a rest day?']; a.page(null);
  for (const t of L) ok(Q(t), 'gesund: ' + t);
  for (const x of ["{...REST, n:'Ruhetag (krank)', feel:'sick', adapted:true}", "{...REST, n:'Ruhetag (Schmerzen)', feel:'inj'}", "{...REST, n:'Tag gesperrt', blocked:true}"]) { a.$(`S.plan[todayIdx()] = ${x}`); for (const t of L) eq(Q(t), null, x + t); }
  a.noErrors();
});

test('Zweck: zwei Trainingstage, Allgemeine Vorbereitung, gekürzter Long Ride, Solo ohne Feld', async () => {
  const a = await ezPlan({...EZ_EV, eventDate:'2027-11-20', ...EZ_TYP.flach, evTy:'flach', draft:'solo', hours:9}), L = ezAlle(a), PH = a.$('EZ_PH'), ph = a.$('phases(S.p)'); ezPruef(L, 'Solo'); ok(L.every(q => !q.t || !/schnellen Feld/.test(q.t.j)), 'Solo');
  const hart = L.filter(q => q.t && /^(vo2|sst|thr)/.test(q.t.k) && ph.find(P => q.w >= P.from && q.w <= P.to).prep); ok(hart.length > 0, 'harte Einheiten in der Vorbereitung'); ok(hart.every(q => [PH.prepH[0], PH.leicht[0]].includes(q.t.j)), 'prepH');
  for (const {w, x, t} of L) if (t && x.t === 'long' && ph.find(P => w >= P.from && w <= P.to).key === 'taper') ok(t.k !== 'long', 'Taper: ' + x.n);
  const b = await ezPlan({...EZ_EV, ...EZ_TYP.huegel, avail:[false,true,false,false,false,true,false], longDay:5, hours:5}), Z = ezAlle(b); ezPruef(Z, 'zwei Tage'); const z = Z.filter(q => /^Bei zwei Trainingstagen/.test(q.x.st || '')); ok(z.length > 0, 'kommt im Plan vor'); z.forEach(q => ok(['long-zwei', 'long-kurz', 'long-fin'].includes(q.t.k), q.x.n + ' ' + q.t.k));
  eq(b.$("ezArt({...D('long', 'Long Ride', 150, 56, 75, 'x', 'Bei zwei Trainingstagen zählt jede Fahrt: x', 'x')})"), 'long-zwei'); a.noErrors(); b.noErrors();
});

test('Zweck: Vergleich nennt den Streckengrund, wenn er gilt; gekürzter und lockerer Long Ride', async () => {
  const a = await boot(); makePlan(a, {...EZ_EV, ...EZ_TYP.punch, evTy:'punch', hours:10}); const L = ezAlle(a), q = L.find(q => q.t && q.t.k === 'vo2-3015' && q.t.fest); ok(q, '30/15 mit Streckengrund');
  a.$(`S.wk = ${q.w}; S.plan = genWeek(S.p, ${q.w}); S.plan[todayIdx()] = S.plan[${q.i}]`); const r = a.$("ezFrage('Warum 30/15 und keine langen Intervalle?')"); eq(r.grund, a.$("EZ_TXT['vo2-3015'].f[0]") + ' ' + q.t.j);
  eq(a.$("ezArt({...D('long', 'Long Ride, gekürzt (Mini-Tapering)', 90, 56, 75, 'x', 'Bei zwei Trainingstagen zählt jede Fahrt: x', 'x')})"), 'long-kurz');
  const b = await boot(); makePlan(b, {...EZ_EV, eventDate:'2027-08-14', season:true, dist:120, hm:3500, hours:9}, [{name:'Erstes', date:'2027-04-25', prio:'A', dist:90, hm:150}]); const ph = b.$('phases(S.p)'), R = ezAlle(b).filter(q => q.x.t === 'long' && q.t && ph.find(P => q.w >= P.from && q.w <= P.to).rec);
  ok(ph.some(P => P.rec), 'Regeneration kommt vor'); R.forEach(q => ok(q.t.k !== 'long', q.w + q.x.n)); a.noErrors(); b.noErrors();
});

test('Zweck: mehrere A-Events, der Streckentyp des Hauptevents gilt nicht für das frühere Event', async () => {
  const a = await boot(); makePlan(a, {...EZ_EV, eventDate:'2027-08-14', season:true, dist:120, hm:3500, evTy:'alpin', hours:9}, [{name:'Flachrennen', date:'2027-04-25', prio:'A', dist:90, hm:150}]); const ph = a.$('phases(S.p)'), L = ezAlle(a); let n = 0;
  ezPruef(L, 'Saison'); for (const {w, t} of L) { const P = ph.find(q => w >= q.from && w <= q.to); if (t && /lange Anstiege\. Eine höhere/.test(t.j)) { ok(P.ev.main, 'Woche ' + w); n++; } } ok(ph.some(P => P.ev && !P.ev.main), 'zwei Abschnitte'); ok(n > 0, 'Hauptevent'); a.noErrors();
});

test('Zweck: Hinweis und Neuigkeiten öffnen die Erklärung der nächsten Einheit', async () => {
  const a = await wtApp(['R', 'SST', 'B60', 'VO2', 'B60', 'R', 'L240']); ok(a.$("DYK.find(q => q[0] === 'ezweck')[4]()")); ok(a.$("WN_DATA[301].some(q => q.go === 'fn:ezDyk')")); a.page(null); a.$('DYK_FN.ezDyk()'); await a.tick(200);
  eq(a.$('pg'), 'week'); const e = a.w.document.querySelector('#fx-wkt .ez'); ok(e && e.open, 'aufgeklappt'); eq(a.w.document.activeElement, e.querySelector('summary')); ok(e.querySelector('summary').getBoundingClientRect().height >= 44, 'Tippfläche'); a.noErrors();
});
