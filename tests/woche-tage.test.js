/* F70: Wochenseite – Navy-Fläche mit sieben Tageszeilen (#fx-wkd), darunter eine Tageskarte (#fx-wkt).
   Maßstab, Standardtag, Auswahl und Details, Aktionen aller Tage, Ziehen, Verschieben, offene Zuordnung, Markierung, Aufbau-Animation,
   Zahlen wie auf „Heute“, Englisch, ohne Leistungsmesser, Altdaten. Nutzt mfBoot/mfImp (mehrfahrten), hsTGr/hsTZl (startseite). */
R.file = 'woche-tage';
const WT_D = d => ({goal:'event', eventName:'Testrennen', eventDate:'2027-06-20', ftp:250, hours:8, startDate:'2026-11-09', ...(d || {})});
/* Einheiten mit bekannter Dauer und Leistung */
const WT_U = {
  R:{t:'rest', n:'Ruhetag', m:0, st:'', tip:''},
  B60:{t:'base', n:'Grundlage Z2', m:60, lo:56, hi:72, cad:'90 U/min', st:'Locker', tip:'Tipp'},
  L240:{t:'long', n:'Long Ride', m:240, lo:56, hi:75, cad:'90 U/min', st:'Lang', tip:'Tipp'},
  SST:{t:'sst', n:'Sweet Spot 3×12', m:71, lo:88, hi:94, cad:'90 U/min', st:'3 × 12', tip:'Tipp', iv:{reps:3, work:12, rest:5, lo:88, hi:94, wu:15, cd:10}},
  VO2:{t:'vo2', n:'VO2max 4×4', m:65, lo:110, hi:120, cad:'100 U/min', st:'4 × 4', tip:'Tipp', iv:{reps:4, work:4, rest:4, lo:110, hi:120, wu:15, cd:10}},
  K30:{t:'vo2', n:'VO2max 30/15', m:75, lo:115, hi:125, cad:'100 U/min', st:'30/15', tip:'Tipp', iv:{sets:3, reps:13, work:.5, rest:.25, sr:3, lo:115, hi:125, wu:15, cd:10}},
  SPR:{t:'vo2', n:'Sprints', m:45, lo:190, hi:210, cad:'110 U/min', st:'Sprints', tip:'Tipp', iv:{reps:6, work:.25, rest:4, lo:190, hi:210, wu:10, cd:5}}
};
const wtD = a => a.w.document;
const wtZ = a => [...wtD(a).querySelectorAll('#wt-l .wt-row')];
/* gewählte Zeilen (muss immer genau eine sein) */
const wtGew = a => wtZ(a).map((r, i) => r.getAttribute('aria-pressed') === 'true' ? i : -1).filter(i => i >= 0);
const wtOffenDet = a => wtD(a).querySelector('#fx-wkt .wt-det').getAttribute('aria-expanded') === 'true';
const wtKopf = a => wtD(a).querySelector('#fx-wkt .dbadges > span').textContent;
/* Karte und Zeile zeigen denselben Tag, es gibt genau eine Tageskarte */
function wtIst1(a, i, msg){
  eq(wtGew(a), [i], msg + ': gewählte Zeile'); eq(wtD(a).querySelectorAll('#app .wt-det').length, 1, msg + ': genau eine Tageskarte');
  ok([a.$(`DAYS[${i}]`), a.$(`SD[${i}]`)].includes(wtKopf(a)), msg + ': Karte zeigt den gewählten Tag: ' + wtKopf(a));
}
const wtRuhig = a => { a.w.matchMedia = q => ({matches:/prefers-reduced-motion:\s*reduce/.test(q), media:q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}}); };
/* App mit fester Woche (Uhr: Mittwoch 11.11.2026) */
async function wtApp(L, d, o){
  const a = await boot(o || {}); makePlan(a, WT_D(d));
  a.$(`S.wk = 1; S.plan = ${JSON.stringify(L.map(k => WT_U[k]))}; S.blocked = {}; S.done = {}; S.actual = {}; S.log = []; S.ov = {}; bkUndo = null; cheerShow = null; save(); render()`);
  a.page('week'); return a;
}
const WT_W = ['R', 'SST', 'B60', 'R', 'VO2', 'L240', 'K30'];
const wtBreit = async (a, w = 375) => { a.f.style.width = w + 'px'; a.f.parentNode.style.width = w + 'px'; await a.tick(60); };
const wtBreitZu = a => { a.f.style.width = ''; if (a.f.parentNode) a.f.parentNode.style.width = ''; };

/* Name vollständig sichtbar: jede Textzeile liegt in der Spalte, nichts gekürzt oder abgeschnitten, Dauer daneben frei */
function wtNameGanz(a, i, m){
  const z = wtZ(a)[i], n = z.querySelector('.wt-nm'), g = wtD(a).createRange(), sp = z.querySelector('.wt-m').getBoundingClientRect(), zt = z.querySelector('.wt-z').getBoundingClientRect(), b = z.getBoundingClientRect(); g.selectNodeContents(n); const L = [...g.getClientRects()].filter(q => q.width);
  ok(L.length && L.every(q => q.left >= sp.left - .5 && q.right <= sp.right + .5 && q.right <= zt.left && q.top >= b.top && q.bottom <= b.bottom), m + ': Name ganz in der Zeile: ' + n.textContent);
  for (let e = n; e !== z; e = e.parentElement) { const c = a.w.getComputedStyle(e); ok(c.textOverflow !== 'ellipsis' && c.overflowX === 'visible', m + ': nicht gekürzt'); }
}
/* Prüft jeden gezeichneten Block aller Tage gegen Dauer und % FTP; liefert den Höhenmaßstab der Woche. F71: Streifen (wk-tf) liegen als
   eigene Elemente am Ende und gehören zur Höhe ihres Blocks; nur Sprints (k 'spr') haben eine Mindestbreite, alle anderen Blöcke der Einheit
   bleiben untereinander streng nach Dauer. */
function wtMass(a, msg){
  const P = a.$('viewPlan'); let py = null, n = 0; const F = a.$('wkBlocks');
  wtZ(a).forEach((r, i) => {
    const g = r.querySelector('.wt-pf'), bl = F(P[i]), T = P[i].m * 60; if (!bl.length) { ok(!g, `${msg}: Tag ${i} ohne Profil`); return; }
    const W = g.getBoundingClientRect(), S = [...g.querySelectorAll('svg > *:not(.wk-tf)')], tf = [...g.querySelectorAll('svg > .wk-tf')], nS = bl.filter(b => b.k === 'spr').length; eq(tf.length, bl.filter(b => b.tfm).length, `${msg}: Tag ${i} ein Streifen je Block mit Vorgabe`); eq(S.length, bl.length, `${msg}: Tag ${i} ein Element je Block`); let x = 0;
    const sv = g.querySelector('svg').getBoundingClientRect(), sB = nS ? 2 / 300 * W.width : 0, kB = (W.width - nS * sB) / (T - (nS ? nS * 10 : 0));
    bl.forEach((b, k) => {
      const q = S[k].getBoundingClientRect(), nm = `${msg}: ${P[i].n}, Block ${k + 1}`;
      const br = b.k === 'spr' ? sB : b.d * kB; if (b.k === 'spr') ok(q.width >= 1, nm + ' Sprint sichtbar: ' + q.width);
      near(q.left - W.left, x, .15, nm + ' Beginn'); near(q.width, br, .15, nm + ' Breite nur nach Dauer');
      const st = b.tfm ? tf.shift().getBoundingClientRect() : null, hh = st ? q.bottom - st.top : q.height; if (st) ok(st.height >= 2 && st.top < q.top && Math.abs(st.left - q.left) < .2 && Math.abs(st.right - q.right) < .2, nm + ' Streifen an der Oberkante');
      const h = Math.max(b.a, b.b), s = hh / h; if (py == null) py = s; near(hh, h * py, .15, nm + ' Höhe nur nach % FTP');
      near(q.bottom, sv.bottom, .1, nm + ' beginnt bei 0 %'); x += br; n++;
    });
    near(S[S.length - 1].getBoundingClientRect().right - W.left, W.width, .3, `${msg}: ${P[i].n} füllt die Zeile`);
  });
  ok(n > 0, msg + ': Blöcke geprüft'); return {py, n};
}

test('Maßstab: jedes Profil füllt die Zeile, Blöcke darin nur nach Dauer, Höhe nach % FTP für alle Tage gleich – auch VO2max 4×4, 30/15 und Long Ride bei 375 pt', async () => {
  const a = await wtApp(WT_W); wtRuhig(a); a.page('week'); await wtBreit(a);
  try {
    const m = wtMass(a, 'Woche'); ok(m.n > 90, '30/15 einzeln gezeichnet: ' + m.n + ' Blöcke');
    const w = wtZ(a).map(r => { const s = r.querySelectorAll('.wt-pf svg > *'); return s.length ? s[s.length - 1].getBoundingClientRect().right - r.querySelector('.wt-pf').getBoundingClientRect().left : 0; });
    near(w[2], w[5], .3, '60 und 240 Min. gleich breit'); ok(!/Breite: Dauer/.test(a.text()), 'Legende ohne Breite');
    a.$(`S.plan = ${JSON.stringify(['R', 'B60', 'R', 'B60', 'R', 'SST', 'R'].map(k => WT_U[k]))}; render()`); wtMass(a, 'kurze Woche');
    /* sehr hohe Leistung: alle Tage werden gemeinsam flacher, keine Zeile höher als 44 px */
    a.$(`S.plan = ${JSON.stringify(['R', 'SPR', 'B60', 'R', 'SST', 'L240', 'R'].map(k => WT_U[k]))}; render()`); const h = wtMass(a, 'Sprintwoche'); ok(h.py < m.py, 'gemeinsam verkleinert');
    ok(Math.max(...wtZ(a).flatMap(r => [...r.querySelectorAll('.wt-pf svg > *')].map(s => s.getBoundingClientRect().height))) <= 44.1, 'höchster Block höchstens 44 px');
  } finally { wtBreitZu(a); }
  a.noErrors();
});

test('Maßstab gilt auch in echten Planwochen, mit Pendeltag (Trennung am Rückweg) und ohne Leistungsmesser', async () => {
  for (const d of [{}, {noPwr:true}, {commuter:true, commute:[false, true, false, true, false, false, false], commuteMin:40}]) {
    const a = await boot(); makePlan(a, WT_D(d)); wtRuhig(a); let tr = 0;
    for (const w of [1, 2, 5, 9, 14]) { a.page('week'); a.$(`goWeek(${w})`); wtMass(a, JSON.stringify(d).slice(0, 20) + ' Woche ' + w);
      a.$('viewPlan').forEach((x, i) => { const T = x.m, z = [...wtZ(a)[i].querySelectorAll('.wt-tr')].map(e => parseFloat(e.style.left)); if (!x.parts) return eq(z, [], 'keine Trennung'); tr++; eq(z.length, x.parts.length - 1, 'Trennung je Teil'); near(z[0], x.parts[0].m / T * 100, .02, 'Trennung am Ende des Hinwegs'); }); }
    eq(tr > 0, !!d.commuter, 'Pendeltage geprüft'); a.noErrors();
  }
});

test('Türkise Linie: gefahrene Zeit im Verhältnis zur geplanten, höchstens volle Breite; nur bei Fahrt mit Legende', async () => {
  const a = await wtApp(WT_W); ok(!wtD(a).querySelector('.wt-ist') && !/Linie: gefahren/.test(a.text()), 'ohne Fahrt keine Linie und keine Legende');
  a.$('S.done = {0:false, 1:true}; save(); render()'); ok(!wtD(a).querySelector('.wt-ist'), 'Haken allein zeichnet keine Linie');
  a.$('S.actual = {1:{sec:2130, tss:40}, 2:{sec:999999, tss:300}}; save(); render()'); const L = wtZ(a).map(r => { const e = r.querySelector('.wt-ist'); return e ? parseFloat(e.style.width) : null; });
  near(L[1], 50, .02, '35,5 von 71 Min.'); eq(L[2], 100, 'gekappt'); eq(L.filter(v => v != null).length, 2); ok(/Linie: gefahren/.test(a.text()), 'Legende'); a.noErrors();
});

test('Tageskarte ohne Rundungen: Farbstrich, „Heute“ und weitere Etiketten eckig, auch mit offenen Details', async () => {
  const a = await wtApp(WT_W); a.$("S.plan[2].adapted = true; save(); render()");
  for (const o of [null, 2]) { a.$(`open = ${o}; render()`); const L = [...wtD(a).querySelectorAll('#fx-wkt .rounded-full')]; ok(L.length >= 3 && L.some(e => e.textContent === 'Heute'), 'Elemente da: ' + L.length); L.forEach(e => eq(a.w.getComputedStyle(e).borderTopLeftRadius, '0px', 'eckig: ' + e.textContent)); }
  a.noErrors();
});

test('Kästen Rad, Kraft und Mobilität in der Tageskarte: gleich breit, gleich hoch, einzeilig, bei 375 pt', async () => {
  const a = await wtApp(WT_W, {strN:2}); await wtBreit(a); let n = 0;
  try { for (const en of [0, 1]) { if (en) await a.en(); for (let i = 0; i < 7; i++) { a.tag(i); const L = [...wtD(a).querySelectorAll('#fx-wkt .dchips > .dchip')].map(e => e.getBoundingClientRect()); if (L.length < 2) continue; n++;
    L.forEach(r => { near(r.width, L[0].width, .1, 'Breite Tag ' + i); near(r.height, L[0].height, .1, 'Höhe Tag ' + i); ok(r.height < 32, 'einzeilig: ' + r.height); }); } } ok(n >= 2, 'Tage mit mehreren Kästen: ' + n); } finally { wtBreitZu(a); }
  a.noErrors();
});

test('Gekürzter Pendeltag (Dauer kleiner als beide Wege): Profil bleibt in der Zeile, Trennung in der Mitte', async () => {
  const a = await wtApp(WT_W); a.$(`S.plan[1] = ${JSON.stringify({...WT_COM, m:40})}; save(); render()`); const g = wtZ(a)[1].querySelector('.wt-pf'), W = g.getBoundingClientRect(), L = [...g.querySelectorAll('svg > *')];
  near(parseFloat(g.querySelector('.wt-tr').style.left), 50, .02, 'Trennung'); near(L[L.length - 1].getBoundingClientRect().right, W.right, .3, 'füllt die Zeile, ragt nicht hinaus'); a.noErrors();
});

test('Zusätzlich gependelter Ruhetag: zählt zum Umfang, „müde“ und „platt“ danach schaden dem Ausschalten nicht, zweite Einheit am Tag geht nicht verloren', async () => {
  const K = {commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30}, W = ['R', 'SST', 'R', 'R', 'B60', 'R', 'L240'], aus = (a, i) => { a.pend(i).click(); if (a.$('wpPend')) a.w.wpGo(false); };
  for (const lv of ['', 'tired', 'heavy']) {
    const a = await wtApp(W, K); aus(a, 2); eq(a.$('S.plan[2].t'), 'com', 'an'); eq([a.$('pOrig(S.plan, 2).t'), a.$('pOrig(S.plan, 2).m')], ['com', 60], 'zählt mit 60 Min.');
    if (lv) { a.$(`feelDay(2, '${lv}')`); eq(a.$('S.plan[2].feel'), lv, 'Befinden gemeldet'); }
    aus(a, 2); eq([a.$('S.plan[2].t'), a.$('S.plan[2].m')], ['rest', 0], (lv || 'ohne Befinden') + ': ein Tipp, wieder Ruhetag'); a.noErrors();
  }
  const b = await wtApp(W, K); aus(b, 3); b.$("S.plan = mvSimP(S.plan, 4, 3, 'both'); save(); render()"); eq([b.$('S.plan[3].m'), b.$('!!S.plan[3].comRest')], [120, false], 'beide an einem Tag'); aus(b, 3); ok(b.$('S.plan[3].m') > 0, 'nicht zum Ruhetag geworden: ' + b.$('S.plan[3].n')); b.noErrors();
});

test('Standardtag: laufende Woche heute (auch Ruhetag), sonst erster Tag mit Training, Woche 1 ab Starttag, ganze Woche frei Montag', async () => {
  const a = await wtApp(WT_W); eq(a.$('todayIdx()'), 2); wtIst1(a, 2, 'laufende Woche');
  a.$(`S.plan[2] = ${JSON.stringify(WT_U.R)}; save()`); a.page('week'); wtIst1(a, 2, 'heute Ruhetag');
  a.$('goWeek(2)'); const f = a.$('viewPlan.findIndex(x => x.m > 0)'); wtIst1(a, f, 'kommende Woche: erster Tag mit Training');
  /* vergangene Woche */
  a.setNow(at(2026, 11, 26)); a.$('render()'); eq(a.$('S.wk'), 3); a.w.navGo('week'); wtIst1(a, 3, 'neue Woche: heute Donnerstag'); a.$('goWeek(2)'); wtIst1(a, a.$('viewPlan.findIndex(x => x.m > 0)'), 'vergangene Woche');
  /* Plan beginnt am Donnerstag in vier Wochen */
  const b = await boot(); makePlan(b, WT_D({startDate:'2026-12-10'})); ok(!b.$('hasStarted(S.p)'), 'noch nicht begonnen'); b.page('week'); const e = b.$('viewPlan.findIndex((x, i) => i >= 3 && x.m > 0)');
  ok(e >= 3, 'Training ab dem Starttag'); wtIst1(b, e, 'vor Planstart'); ok(!wtZ(b).some(r => r.classList.contains('wt-heute')), 'vor dem Start kein „Heute“');
  /* auch dann ab dem Starttag, wenn davor (Montag) eine Einheit stünde */
  eq(b.$(`wtStd(1, false, ${JSON.stringify([WT_U.B60, WT_U.R, WT_U.R, WT_U.R, WT_U.R, WT_U.B60, WT_U.R])})`), 5, 'Einheit vor dem Starttag zählt nicht');
  eq(b.$(`wtStd(2, false, ${JSON.stringify(Array(7).fill(WT_U.R))})`), 0, 'nur Ruhetage: Montag'); a.noErrors(); b.noErrors();
});

test('Auswahl: Antippen zeigt den Tag, offene Details wandern mit, Zuklappen behält den Tag; Verlassen und Wochenwechsel setzen zurück', async () => {
  const a = await wtApp(WT_W); ok(!wtOffenDet(a), 'Details anfangs zu'); a.tag(5); wtIst1(a, 5, 'Samstag'); ok(!wtOffenDet(a), 'bleibt zu'); ok(wtD(a).querySelector('#fx-wkt svg.pchart'), 'Grafik ohne Aufklappen sichtbar');
  wtD(a).querySelector('#fx-wkt .wt-det').click(); wtIst1(a, 5, 'aufgeklappt'); ok(wtOffenDet(a)); ok(/Tipp:/.test(a.text()), 'Inhalt der Details');
  a.tag(1); wtIst1(a, 1, 'anderer Tag'); ok(wtOffenDet(a), 'Details wandern mit'); a.tag(0); wtIst1(a, 0, 'Ruhetag'); ok(!wtD(a).querySelector('#fx-wkt svg.pchart'), 'Ruhetag ohne Grafik');
  a.tag(4); wtD(a).querySelector('#fx-wkt .wt-det').click(); wtIst1(a, 4, 'zugeklappt: Tag bleibt'); ok(!wtOffenDet(a)); a.$('render()'); wtIst1(a, 4, 'nach render()');
  a.page('settings'); a.page('week'); wtIst1(a, 2, 'nach Verlassen der Seite wieder heute');
  a.tag(6); a.$('goWeek(2)'); a.$('goWeek(1)'); wtIst1(a, 2, 'nach Wochenwechsel wieder heute');
  a.$('openDay(5)'); wtIst1(a, 5, '„Details“ auf „Heute“ öffnet den Tag'); ok(wtOffenDet(a), 'mit Details'); a.noErrors();
});

test('Auswahl wird nicht gespeichert: Zustand unverändert, Neustart zeigt heute; alte Sicherung ohne F70 lädt', async () => {
  const a = await wtApp(WT_W); const s0 = a.$('JSON.stringify(S)'), d0 = JSON.stringify(a.store()); for (const i of [0, 6, 3, 5]) a.tag(i);
  eq(a.$('JSON.stringify(S)'), s0, 'S unverändert'); eq(JSON.stringify(a.store()), d0, 'Speicher unverändert');
  const st = a.store(); ok(!/wtSel|wtAkt/.test(JSON.stringify(st)), 'nichts von F70 gespeichert'); const b = await boot({store:st}); b.page('week'); wtIst1(b, 2, 'Neustart');
  /* Altdaten: Felder früherer Versionen fehlen */
  const c = await boot({store:st}); c.$('delete S.actual; delete S.done; delete S.blocked; delete S.ov; delete S.prevPlan; S.done = {}; S.blocked = {}; render()'); c.page('week');
  for (let i = 0; i < 7; i++) { c.tag(i); wtIst1(c, i, 'Altdaten Tag ' + i); } [a, b, c].forEach(x => x.noErrors());
});

test('Alle sieben Tage: Name, Dauer und jede Aktion erreichbar (laufende, kommende, vergangene Woche; mit und ohne Leistungsmesser)', async () => {
  for (const d of [{}, {noPwr:true}, {commuter:true, commute:[false, true, false, true, false, false, false], commuteMin:30, strN:2}]) {
    const a = await boot(); makePlan(a, WT_D(d)); a.$('S.wk = 1; S.plan = genWeek(S.p, 1); save()'); let akt = 0, kr = 0;
    const woche = nm => { const P = a.$('viewPlan'), cur = a.$('vw === null');
      for (let i = 0; i < 7; i++) {
        a.tag(i); wtIst1(a, i, nm); if (!wtOffenDet(a)) wtD(a).querySelector('#fx-wkt .wt-det').click(); const K = wtD(a).getElementById('fx-wkt'), x = P[i], z = wtZ(a)[i], hat = s => [...K.querySelectorAll('button')].some(b => (b.getAttribute('onclick') || '').includes(s));
        if (x.m) { ok(z.textContent.includes(x.n) && K.textContent.includes(x.n), `${nm} Tag ${i}: Name`); eq(z.querySelector('.wt-z').textContent.includes(a.$(`impHm(${x.m})`)), true, `${nm} Tag ${i}: Dauer`); ok(K.querySelector('.ddl button, .ddl a'), `${nm} Tag ${i}: Downloads`); }
        /* Aktionen: genau die Knöpfe, die die App für diesen Tag vorsieht */
        const soll = [...a.$(`ctl(viewPlan[${i}], ${i}, ${cur})`).matchAll(/onclick="([^"]+)"/g)].map(q => q[1].replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')); soll.forEach(s => ok(hat(s), `${nm} Tag ${i}: Aktion ${s}`)); akt += soll.length;
        if (cur && x.m) eq(hat(`tick(${i})`), i <= a.$('todayIdx()'), `${nm} Tag ${i}: als erledigt markieren, nur bis heute`);
        if (cur && i >= a.$('todayIdx()')) ok(hat(`wpOff(1,${i})`), `${nm} Tag ${i}: Tag sperren`);
        if (nm === 'kommend') ok(hat(`wpOff(2,${i})`), `${nm} Tag ${i}: Tag sperren`);
        for (const [k, M] of [['str', 'strMap'], ['mob', 'mobMap']]) if (a.$(`!!${M}[${i}]`)) { kr++; a.w.openTab(i, k); wtIst1(a, i, 'Reiter ' + k); ok(/sqStart|sqOpen|openEx/.test(wtD(a).getElementById('fx-wkt').innerHTML), `${nm} Tag ${i}: Übungen ${k}`); a.w.setTab(i, 'ride'); }
      } };
    a.page('week'); woche('laufend'); a.$('goWeek(2)'); woche('kommend'); ok(akt >= 15, 'Aktionen geprüft: ' + akt); if (d.strN) ok(kr > 0, 'Kraft oder Mobilität geprüft');
    /* Aktion auf einem nicht heutigen Tag wirkt und lässt den Tag gewählt */
    a.$('goWeek(1)'); const j = a.$('S.plan.findIndex((x, i) => i > todayIdx() && x.m > 0 && !x.cut && !x.parts)'); ok(j > 2, 'kommende Einheit'); const m0 = a.$(`S.plan[${j}].m`); a.tag(j); if (!wtOffenDet(a)) wtD(a).querySelector('#fx-wkt .wt-det').click();
    [...wtD(a).querySelectorAll('#fx-wkt button')].find(b => b.getAttribute('onclick') === `cutDay(${j})`).click(); ok(a.$(`S.plan[${j}].m`) < m0, 'gekürzt'); wtIst1(a, j, 'nach dem Kürzen'); ok(/Angepasst/.test(wtZ(a)[j].textContent), 'Kennzeichen an der Zeile');
    a.setNow(at(2026, 11, 26)); a.$('render()'); a.page('week'); a.$('goWeek(2)'); woche('vergangen'); a.noErrors();
  }
});

test('Erledigt auf einem anderen Tag: Haken an der Zeile, Rückgängig nimmt ihn zurück; Befinden mit „Originaleinheit wiederherstellen“', async () => {
  const a = await wtApp(WT_W); a.tag(1); wtD(a).querySelector('#fx-wkt .wt-det').click(); const kn = s => [...wtD(a).querySelectorAll('#fx-wkt button')].find(b => (b.getAttribute('onclick') || '') === s);
  kn('tick(1)').click(); a.$('cheerShow = null; render()'); wtIst1(a, 1, 'erledigt'); ok(/erledigt/.test(wtZ(a)[1].textContent) && !/erledigt/.test(wtZ(a)[2].textContent), 'Haken nur am Dienstag'); kn('tick(1)').click(); ok(!/erledigt/.test(wtZ(a)[1].textContent), 'zurückgenommen');
  const o = a.$('JSON.stringify([S.plan[2].n, S.plan[2].m, S.plan[2].t])'); a.$(`S.plan[2] = ${JSON.stringify(WT_U.SST)}; save()`); a.w.feelDay(2, 'tired'); a.tag(2); ok(a.$('S.plan[2].adapted'), 'angepasst'); ok(/Angepasst/.test(wtZ(a)[2].textContent), 'Kennzeichen');
  const u = [...wtD(a).querySelectorAll('#fx-wkt button')].find(b => /Originaleinheit wiederherstellen/.test(b.textContent)); ok(u, 'Knopf'); u.click(); eq(a.$('S.plan[2].n'), 'Sweet Spot 3×12', 'Original zurück'); ok(!/Angepasst/.test(wtZ(a)[2].textContent)); ok(o); a.noErrors();
});

test('Ziehen: data-day nur an verschiebbaren Tagen; langes Drücken und Ziehen auf eine belegte Zeile tauscht, mit Rückfrage nur bei Hinweisen', async () => {
  const a = await wtApp(WT_W); const dd = () => wtZ(a).map(r => r.dataset.day); eq(dd(), ['', '', '2', '', '4', '5', '6'], 'ab heute, nur Einheiten'); a.$('S.done = {2:true}; render()'); eq(dd()[2], '', 'erledigt: fest'); a.$('S.done = {}; render()');
  eq(wtD(a).querySelectorAll('#fx-wkt [data-day]').length, 0, 'nur die Zeilen tragen data-day');
  a.$('goWeek(3)'); eq(dd(), a.$("viewPlan.map((x, i) => x.m > 0 && !mvLocked(x) ? String(i) : '')"), 'kommende Woche'); a.$('goWeek(1)');
  await wtBreit(a);
  try {
    wtZ(a)[4].scrollIntoView({block:'center'}); const mitte = i => { const r = wtZ(a)[i].getBoundingClientRect(); return {x:r.left + r.width / 2, y:r.top + r.height / 2}; };
    const ev = (t, el, p) => el.dispatchEvent(new a.w.PointerEvent(t, {bubbles:true, cancelable:true, clientX:p.x, clientY:p.y, pointerId:1, isPrimary:true}));
    /* kurzer Tipp verschiebt nichts */
    let p = mitte(4), q = mitte(5); ok(wtD(a).elementFromPoint(q.x, q.y).closest('[data-ziel="5"]'), 'Zeile Samstag im Bild'); ev('pointerdown', wtZ(a)[4], p); ev('pointerup', wtZ(a)[4], p); eq(a.$('mvAsk'), null, 'Tippen ist kein Ziehen');
    ev('pointerdown', wtZ(a)[4], p); await a.tick(650); ev('pointermove', wtZ(a)[4], q); ok(wtZ(a)[4].classList.contains('wt-zieh') && wtZ(a)[5].classList.contains('wt-hin'), 'gegriffen, Zielzeile markiert'); q = mitte(5); ev('pointermove', wtZ(a)[4], q); ev('pointerup', wtZ(a)[5], q);
    eq(a.$('mvAsk && [mvAsk.i, mvAsk.j, mvAsk.step]'), [4, 5, 'warn'], 'Freitag auf Samstag: VO2max direkt vor Sonntag'); eq(wpDlg(a).split('\n')[0], 'Freitag und Samstag tauschen?', 'Dialog'); a.w.mvClose();
  } finally { wtBreitZu(a); }
  a.noErrors();
});

test('Verschieben wählt den Zieltag (frei, belegt, mit offenen Details); Rückgängig stellt den Plan her', async () => {
  const fertig = a => { if (a.$('mvAsk && mvAsk.step') === 'warn') a.w.mvDo(false); eq(a.$('mvAsk'), null, 'ausgeführt'); };
  const a = await wtApp(['R', 'R', 'B60', 'R', 'B60', 'R', 'L240']), v0 = a.$('JSON.stringify(S.plan)'); a.tag(4); a.w.mvAskGo(4); a.w.mvPickDay(4, 5); fertig(a);
  wtIst1(a, 5, 'freier Zieltag'); ok(!wtOffenDet(a), 'Details bleiben zu'); eq(a.$('S.plan[5].n'), 'Grundlage Z2'); ok(/verschoben von Fr/.test(wtD(a).getElementById('fx-wkt').textContent), 'Karte zeigt die Herkunft'); ok(wtZ(a)[5].classList.contains('flash') && !wtZ(a)[4].classList.contains('flash'), 'Zielzeile blinkt');
  const w = await a.$('bkGet(bkUndo.k)'); a.w.bkWriteRaw(w); const b = await boot({store:a.store()}); eq(b.$('JSON.stringify(S.plan)'), v0, 'Rückgängig'); b.page('week'); wtIst1(b, 2, 'danach heute');
  const c = await wtApp(['R', 'R', 'B60', 'R', 'B60', 'R', 'L240']); c.w.openDay(4); c.w.mvAskGo(4); c.w.mvPickDay(4, 6); c.w.mvMode('swap'); fertig(c); wtIst1(c, 6, 'getauscht'); ok(wtOffenDet(c), 'offene Details wandern mit'); [a, b, c].forEach(x => x.noErrors());
});

test('Offene Zuordnung an einem nicht gewählten Tag: Text an der Zeile (Deutsch und Englisch), weg nach der Antwort, auch in der vergangenen Woche', async () => {
  const a = await mfBoot(); const A = mfImp(a, RIDE_A(), 'Anfahrt'), B = mfImp(a, RIDE_B(), 'Training'); a.$("mfAfterImport(['2026-11-10'])"); a.page('week'); wtIst1(a, 2, 'heute gewählt');
  const of = re => wtZ(a).map(r => re.test(r.innerText)); eq(of(/Zuordnung offen/), [false, true, false, false, false, false, false]);
  const e = wtZ(a)[1].querySelector('.wt-of'), r = e.getBoundingClientRect(); ok(r.width > 40 && r.height > 8, 'sichtbar'); ok(!/Gehören diese Fahrten/.test(a.text()), 'Karte zeigt heute'); ok(/Gehören diese Fahrten/.test(a.tag(1)), 'Tippen zeigt die Rückfrage');
  await a.en(); a.page('week'); eq(of(/Assignment open/), [false, true, false, false, false, false, false], 'englisch'); a.w.setLang('de');
  a.setNow(at(2026, 11, 18)); a.$('render()'); a.page('week'); eq(of(/Zuordnung offen/).filter(Boolean).length, 0, 'neue Woche ohne Hinweis'); a.$('goWeek(1)'); ok(of(/Zuordnung offen/)[1], 'vergangene Woche');
  a.w.mfKeepSep(A, B); eq(of(/Zuordnung offen/).filter(Boolean).length, 0, 'beantwortet'); a.noErrors();
});

test('Markierung: gleitet nur beim Antippen von der alten zur neuen Zeile, steht bei render(), Details und Wochenwechsel, springt bei „Bewegung reduzieren“', async () => {
  const a = await wtApp(WT_W); await wtBreit(a);
  const ind = () => wtD(a).querySelector('#wt-l .wt-ind'), y = () => +/translateY\(([-\d.]+)px\)/.exec(ind().style.transform)[1], lauf = () => ind().getAnimations().filter(x => x.transitionProperty === 'transform');
  const da = (i, m) => { near(y(), wtZ(a)[i].offsetTop, .6, m + ': Zeile ' + i); near(parseFloat(ind().style.height), wtZ(a)[i].offsetHeight, .6, m + ': Höhe'); };
  try {
    await a.tick(20); a.$('render()'); await a.tick(0); eq(wtD(a).querySelectorAll('.wt-ind').length, 1); eq(lauf().length, 0, 'Aufruf: steht'); da(2, 'Aufruf');
    a.tag(5); await a.tick(0); da(5, 'nach dem Antippen'); const L = lauf(); eq(L.length, 1, 'gleitet'); const von = L[0].effect.getKeyframes()[0].transform; ok(von.includes(wtZ(a)[2].offsetTop + 'px') || von.includes(', ' + wtZ(a)[2].offsetTop + ')'), 'beginnt an der alten Zeile: ' + von);
    a.$('render()'); await a.tick(0); eq(lauf().length, 0, 'render() während des Gleitens: steht'); da(5, 'render()');
    a.tag(5); await a.tick(0); eq(lauf().length, 0, 'derselbe Tag: nichts');
    wtD(a).querySelector('#fx-wkt .wt-det').click(); await a.tick(0); eq(lauf().length, 0, 'Details öffnen: steht'); da(5, 'Details'); a.tag(1); await a.tick(0); eq(lauf().length, 1, 'mit offenen Details gleitet sie auch'); await a.tick(400); eq(lauf().length, 0, 'fertig'); da(1, 'Ende');
    a.$('goWeek(2)'); await a.tick(0); eq(lauf().length, 0, 'andere Woche: steht'); da(wtGew(a)[0], 'andere Woche'); a.$('goWeek(1)');
    wtRuhig(a); a.tag(6); await a.tick(0); eq(lauf().length, 0, '„Bewegung reduzieren“: springt'); da(6, 'reduziert');
    await wtBreit(a, 700); await a.tick(120); da(6, 'nach Größenänderung');
  } finally { wtBreitZu(a); }
  a.noErrors();
});

test('Aufbau-Animation: bei jedem Aufruf der Seite, nicht bei render() oder Antippen danach, nie bei „Bewegung reduzieren“', async () => {
  const a = await wtApp(WT_W), l = () => wtD(a).getElementById('wt-l'), an = () => l().classList.contains('wt-anim'), v = () => /--hsv:\s*-\d+ms/.test(l().getAttribute('style') || '');
  a.page('settings'); a.page('week'); ok(an() && !v(), 'Aufruf: von vorn'); await a.tick(80); a.$('render()'); ok(an() && v(), 'render() währenddessen: läuft weiter'); a.tag(4); ok(an() && v(), 'Antippen währenddessen: läuft weiter');
  await a.tick(1900); a.$('render()'); ok(!an(), 'danach kein Neustart durch render()'); a.tag(5); ok(!an(), 'danach kein Neustart durch Antippen'); a.$("navGo(null); navGo('week')"); ok(an() && !v(), 'Rückkehr: wieder von vorn');
  wtRuhig(a); a.$("navGo(null); navGo('week')"); ok(!an(), 'reduzierte Bewegung'); a.noErrors();
});

test('wkSvg ohne top und minW: Ausgabe wie Version 271 (Vergleichsstand aus Version 271)', async () => {
  const a = await boot(); makePlan(a, WT_D()); const out = wtSvgAlt(a); ok(Object.keys(out).length >= 20, 'Einheiten'); await snap('woche-tage', 'wksvg-271', out); a.noErrors();
});
function wtSvgAlt(a){
  const o = {}, id = s => s.replace(/wk\d+(?=['"-])/g, 'wkN'), h = s => { let v = 5381; for (let i = 0; i < s.length; i++) v = (v * 33 ^ s.charCodeAt(i)) >>> 0; return s.length + ':' + v; };
  const U = {...WT_U, P:{t:'com', n:'Pendeln', m:60, lo:56, hi:70, parts:[{lbl:'Hinweg', m:30, lo:56, hi:70}, {lbl:'Rückweg', m:30, iv:{reps:2, work:8, rest:4, lo:88, hi:94, wu:5, cd:5}}]}, E:{t:'race', n:'Eventtag', m:300}};
  for (const [k, x] of Object.entries(U)) for (const [n, q] of [['voll', {}], ['mini', {mode:'mini'}], ['klein', {mode:'mini', h:20, T:18000}], ['ohne', {noSum:true, T:14400}], ['ist', {act:{b:60, p:Array.from({length:50}, (_, i) => 150 + i)}}]]) { const s = id(a.w.wkSvg(x, {blocks:a.w.wkBlocks(x, 2), ...q})); /* ohne Steigerungen im Einfahren (Version 300) */ o[k + '-' + n] = s ? h(s) : ''; }
  return o;
}

test('Zahlen: „Heute“ und Woche zeigen dieselbe gefahrene und geplante Zeit; TSS; kommende Woche nur geplant; vergangene mit allen Fahrten', async () => {
  const F = [['nichts gefahren', ''], ['Haken ohne Fahrt', 'S.done = {1:true}'], ['Fahrt länger als geplant', 'S.done = {1:true}; S.actual = {1:{sec:6000, tss:90}}'], ['zwei Tage, einer ohne Haken', 'S.done = {1:true}; S.actual = {1:{sec:4290, tss:77}, 2:{sec:1830, tss:20}}'], ['Kürzung', 'S.done = {1:true}; S.plan[4] = {...S.plan[4], m:40}'], ['Fahrt am Ruhetag', 'S.actual = {0:{sec:3600, tss:40}}']];
  for (const [nm, c] of F) {
    const a = await wtApp(WT_W); a.$(c + '; save()'); a.page('week'); const G = [...wtD(a).querySelectorAll('#fx-wkd .wt-k p')].map(p => p.innerText.replace(/\s+/g, ' ')), z = a.$('hsTz()');
    const w = hsTGr(a, {k:'tz', f:'b', g:4}), ist = hsTZl(w).replace(' Std.', ''), pl = /geplant,?\s*(\d+:\d\d)/.exec(w.textContent.replace(/\s+/g, ' ')); ok(pl, nm + ': geplant auf „Heute“: ' + w.textContent);
    eq(G[0], `${ist} von ${pl[1]} Std.`, nm + ': Zeit wie auf „Heute“'); eq(z.plan.reduce((s, m) => s + m, 0), a.$('S.plan.reduce((s, x) => s + x.m, 0)'));
    const T = a.$('[0, 1, 2].reduce((s, i) => s + (S.actual[i] ? S.actual[i].tss : S.done[i] ? tss(S.plan[i]) : 0), 0)'); eq(G[1], `${Math.round(T)} von ~${a.$('S.plan.reduce((s, x) => s + tss(x), 0)')} TSS`, nm + ': TSS');
    a.page('week'); a.$('goWeek(2)'); const K = wtD(a).querySelector('#fx-wkd').innerText.replace(/\s+/g, ' '); ok(/^Geplant \d+:\d\d Std\. ~\d+ TSS/.test(K) && !/ von /.test(K.slice(0, 40)), nm + ': kommende Woche nur geplant: ' + K.slice(0, 60)); a.noErrors();
  }
  /* vergangene Woche: geplante Einheit und Zusatzfahrt zusammen, mit Hinweis */
  const b = await mfBoot(); const A = mfImp(b, RIDE_A(), 'Anfahrt'), B = mfImp(b, RIDE_B(), 'Training'); b.$("mfAfterImport(['2026-11-10']); save()"); const S = b.$(`S.man.filter(x => ['${A}', '${B}'].includes(x.id)).reduce((s, x) => [s[0] + x.sec, s[1] + x.tss], [0, 0])`);
  b.page('week'); ok(/Gefahren oder erledigt, mit Zusatzfahrten/.test(b.text()), 'laufende Woche: Hinweis'); b.setNow(at(2026, 11, 18)); b.$('render()'); b.page('week'); b.$('goWeek(1)');
  const H = wtD(b).querySelector('#fx-wkd').innerText.replace(/\s+/g, ' '); ok(/^Alle Fahrten der Woche, mit Zusatzfahrten/.test(H), H.slice(0, 60)); ok(H.includes(`${b.$(`hgH(${Math.round(S[0] / 60)})`)} von `) && H.includes(`${Math.round(S[1])} von ~`), 'beide Fahrten gezählt: ' + H.slice(0, 120)); b.noErrors();
});

test('Reihenfolge auf der Seite: Fläche, Tageskarte mit Zusatzfahrten des Tages, Wochenbilanz, Details zur Woche; keine Karte „Woche planen“', async () => {
  const a = await wbApp(); const D = wtD(a), S = ['#fx-wkd', '#fx-wkt', '#fx-imp', 'details.wksum'].map(s => { const e = D.querySelector('#app ' + s); ok(e, s); return e; }); for (let i = 1; i < S.length; i++) ok(S[i - 1].compareDocumentPosition(S[i]) & 4, 'Reihenfolge ' + i);
  const b = await boot({now:at(2026, 11, 12)}); makePlan(b, WT_D()); b.$(`S.p.start = '2026-11-09'; S.wk = 1; S.plan = ${JSON.stringify(WT_W.map(k => WT_U[k]))}; S.done = {}; S.p.exe = {}; S.p.exeP = {}; S.p.extra = {}; S.man = []; cheerShow = null; save()`);
  mfImp(b, mfRideR(mfT(17, 0, 9), [[2400, 140, 118]], 'Feierabendrunde'), 'Feierabendrunde'); b.$("mfAfterImport(['2026-11-09'])"); b.page('week'); ok(/Zusätzliche Fahrt/.test(wtZ(b)[0].textContent), 'Kennzeichen an der Zeile Montag'); ok(!/Feierabendrunde/.test(b.text()), 'nicht beim gewählten Donnerstag');
  b.tag(0); const K = wtD(b).getElementById('fx-wkt'); ok(/Feierabendrunde/.test(K.textContent), 'Zusatzfahrt direkt unter der Tageskarte'); a.noErrors(); b.noErrors();
});

test('Englisch: alle Tage der laufenden, kommenden und vergangenen Woche ohne fehlende Übersetzung und ohne deutsche Texte in Fläche und Karte', async () => {
  const a = await wtApp(WT_W, {commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30, strN:2}); a.$("S.done = {1:true}; S.actual = {1:{sec:4000, tss:70}}; S.plan[4] = {...S.plan[4], cut:true}; S.blocked = {}; save()"); a.w.__iMiss = new Map(); await a.en();
  const DE = /Woche|Tage|geplant|gefahren|Fahrt|Breite|Höhe|Farbe|erledigt|Ruhetag|Radfrei|Heute|Kraft|Mobilität|Übungen|Angepasst|Std\.|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Zuordnung/;
  const seh = []; const alle = nm => { for (let i = 0; i < 7; i++) { a.tag(i); const h = wtD(a).getElementById('fx-wkd'), m = DE.exec(h.textContent); seh.push(h.textContent, wtD(a).querySelector('#fx-wkt > .panel > button').textContent); ok(!m, `${nm} Tag ${i}: deutsch in der Fläche: ${m && m[0]}`); ok(wtD(a).querySelector('#wt-l').getAttribute('aria-label') === 'Days of the week', 'aria-label'); const k = DE.exec(wtD(a).querySelector('#fx-wkt > .panel > button').textContent); ok(!k, `${nm} Tag ${i}: deutsch im Kopf der Karte: ${k && k[0]}`); } };
  a.page('week'); let t = a.text(); ok(/(?<!duration · )Height: % FTP · Colour: zone · Line: ridden/.test(t.replace(/\s+/g, ' ')), 'Legende'); ok(/Ridden or completed, including extra rides/.test(t) && /\d:\d\d of \d+:\d\d h/.test(t), t.slice(0, 300)); wtD(a).querySelector('#fx-wkt .wt-det').click(); alle('laufend'); a.$('goWeek(2)'); alle('kommend');
  a.setNow(at(2026, 11, 26)); a.$('render()'); a.page('week'); a.$('goWeek(1)'); alle('vergangen'); eq([...a.w.__iMiss.values()].filter(m => seh.some(x => x.includes(m))), [], 'fehlende Übersetzungen in Fläche und Kopf der Karte'); a.noErrors();
});

test('375 pt: Zeilen und „Details“ mindestens 44 pt, nichts ragt heraus, Name bleibt lesbar; hell und dunkel; Vorlesetext der Zeile', async () => {
  const a = await wtApp(WT_W, {strN:2}); a.$("S.done = {1:true}; S.actual = {1:{sec:4000, tss:70}}; S.plan[5] = {...S.plan[5], n:'Long Ride mit gesteigerter zweiter Hälfte', adapted:true, orig:S.plan[5]}; save()");
  try { for (const th of ['light', 'dark']) { a.$(`S.theme = '${th}'; save(); render()`); a.page('week'); await wtBreit(a); const D = wtD(a);
    ok(D.documentElement.scrollWidth <= 375, th + ': kein seitliches Scrollen ' + D.documentElement.scrollWidth); wtZ(a).forEach((r, i) => { const b = r.getBoundingClientRect(); ok(b.height >= 44, `${th} Zeile ${i}: ${b.height}`); ok(b.left >= 0 && b.right <= 375.5 && r.scrollWidth <= r.clientWidth + 1, `${th} Zeile ${i} passt`); wtNameGanz(a, i, `${th} Zeile ${i}`); });
    ok(D.querySelector('#fx-wkt .wt-det').getBoundingClientRect().height >= 44, th + ': Details'); } } finally { wtBreitZu(a); }
  const v = wtZ(a)[1].cloneNode(true); v.querySelectorAll('[aria-hidden=true]').forEach(e => e.remove()); eq(v.textContent.replace(/\s+/g, ' ').trim().startsWith('Dienstag: Sweet Spot 3×12, erledigt'), true, 'Vorlesetext: ' + v.textContent); ok(/, 1:11 Std\.$/.test(v.textContent.trim()), 'Dauer vorgelesen: ' + v.textContent);
  ok(/Mittwoch, Heute: /.test((() => { const q = wtZ(a)[2].cloneNode(true); q.querySelectorAll('[aria-hidden=true]').forEach(e => e.remove()); return q.textContent; })()), 'Heute vorgelesen'); a.noErrors();
});

test('Hinweis „Wusstest du schon?“ (wotag) und Suche führen zur Woche mit Fokus auf dem gewählten Tag', async () => {
  const a = await wtApp(WT_W); const t = a.$("DYK.find(x => x[0] === 'wotag')"); ok(t && /Je höher, desto härter/.test(t[1]), 'Hinweis'); a.page(null); a.$(`dykGo(${JSON.stringify(t[3])})`); await a.tick(200); eq(a.$('pg'), 'week'); ok(wtD(a).activeElement === wtZ(a)[2], 'Fokus auf heute'); ok(wtD(a).querySelector('#fx-wkd.dyk-hit'), 'Fläche markiert');
  ok(a.$('SR_T.wotag'), 'in der Suche'); a.noErrors();
});

/* ---------- Korrekturrunde ---------- */
const wtKz = a => [...wtD(a).querySelectorAll('#fx-wkd .wt-k p')].map(p => p.innerText.replace(/\s+/g, ' '));
const wtHeute = a => hsTZl(hsTGr(a, {k:'tz', f:'b', g:4}));
const wtGefahren = a => { const t = [...wtD(a).querySelectorAll('#app p')].map(p => p.innerText).find(q => /^Gefahren: \d+ Fahrt/.test(q)); return t || ''; };
const WT_COM = {t:'com', n:'Pendeln', m:60, lo:56, hi:70, cad:'90 U/min', st:'Pendeln', tip:'Tipp', parts:[{lbl:'Hinweg', m:30, lo:56, hi:70, st:'Locker'}, {lbl:'Rückweg', m:30, lo:56, hi:70, st:'Locker'}]};

test('Pendeltag, nur Hinweg gefahren: Zeit, TSS und Teillinie zählen, „Heute“ gleich, Tag nicht erledigt; nach dem Abgleich nichts doppelt; Anzeigen speichert nichts', async () => {
  const a = await mfBoot(WT_COM); mfImp(a, mfRideR(mfT(7, 30), [[1800, 150, 118]], 'Hinweg'), 'Hinweg'); a.$('exeShow = null; cheerShow = null; save()'); const e = a.$("S.p.exe['1-1']"); ok(e && e.partial && e.tss > 0, 'nur ein Weg bewertet'); eq(a.$('S.actual[1]'), undefined, 'noch kein Abgleich');
  const pruef = nm => { eq(wtHeute(a), '0:30 Std.', nm + ': „Heute“'); a.page('week'); const K = wtKz(a); ok(/^0:30 von /.test(K[0]), nm + ': Zeit ' + K[0]); ok(K[1].startsWith(e.tss + ' von ~'), nm + ': TSS ' + K[1]);
    near(parseFloat(wtZ(a)[1].querySelector('.wt-ist').style.width), 50, .05, nm + ': Teillinie'); ok(!wtZ(a)[1].querySelector('.wt-iok') && !a.$('S.done[1]'), nm + ': nicht erledigt'); };
  a.page('week'); const s0 = a.$('JSON.stringify(S)'), d0 = JSON.stringify(a.store()); a.$('render()'); a.tag(1); a.tag(2); a.page('logbook'); a.page('week'); eq(a.$('JSON.stringify(S)'), s0, 'Anzeigen ändert nichts'); eq(JSON.stringify(a.store()), d0, 'Anzeigen speichert nichts');
  pruef('vor dem Abgleich'); a.$('analyze(); cheerShow = null; save()'); eq(a.$('S.actual[1].sec > 0'), true); pruef('nach dem Abgleich');
  /* Rückweg dazu: beide Wege, dann erledigt */
  mfImp(a, mfRideR(mfT(17, 30), [[1800, 150, 118]], 'Rückweg'), 'Rückweg'); a.$('exeShow = null; analyze(); cheerShow = null; save()'); eq(wtHeute(a), '1:00 Std.'); a.page('week'); ok(/^1:00 von /.test(wtKz(a)[0])); ok(wtZ(a)[1].querySelector('.wt-iok'), 'beide Wege: erledigt'); a.noErrors();
});

test('Kopfzeile „mit Zusatzfahrten“: Fahrt am Ruhetag und zweite Fahrt am Trainingstag zählen mit, gleich wie „Gefahren: …“ und „Heute“', async () => {
  const F = [['Fahrt am Ruhetag', [[mfRideR(mfT(17, 0, 9), [[2400, 140, 118]]), 'Montagsrunde']], 1], ['zweite Fahrt am Trainingstag', [[RIDE_B(), 'Training'], [mfRideR(mfT(20, 0), [[1800, 140, 118]]), 'Abendrunde']], 1], ['beides', [[mfRideR(mfT(17, 0, 9), [[2400, 140, 118]]), 'Montagsrunde'], [RIDE_B(), 'Training'], [mfRideR(mfT(20, 0), [[1800, 140, 118]]), 'Abendrunde']], 2]];
  for (const [nm, L, nx] of F) { const a = await mfBoot(); a.$('S.plan[0] = {...REST}'); L.forEach(([r, n]) => mfImp(a, r, n)); a.$('exeShow = null; analyze(); cheerShow = null; save()'); const h = wtHeute(a).replace(' Std.', ''); a.page('week'); const K = wtKz(a), g = wtGefahren(a), m = a.$('Math.round(S.man.reduce((s, x) => s + x.sec, 0) / 60)');
    ok(K[0].startsWith(`${a.$(`hgH(${m})`)} von `), `${nm}: Zeit ${K[0]}`); eq(K[0].split(' ')[0], h, nm + ': „Heute“'); ok(g.includes(` · ${a.$(`mm(${m})`)} · `), `${nm}: ${g}`); eq(K[1].split(' ')[0], /TSS (\d+)/.exec(g)[1], nm + ': TSS wie „Gefahren“'); ok(g.includes(`davon ${nx} zusätzliche`), nm + ': ' + g); a.noErrors(); }
});

test('Tageswechsel bei offener App: Auswahl von gestern gilt nicht mehr, auch über den Wochenwechsel; ein eben angetippter Tag bleibt; andere Woche bleibt', async () => {
  const a = await wtApp(WT_W); a.tag(5); wtD(a).querySelector('#fx-wkt .wt-det').click(); a.$('dayTick()'); wtIst1(a, 5, 'gleicher Tag: bleibt'); a.setNow(at(2026, 11, 12, 0, 1)); a.$('dayTick()'); wtIst1(a, 3, 'neuer Tag: heute'); ok(!wtOffenDet(a), 'Details zu');
  a.$('render()'); wtIst1(a, 3, 'weiteres render()'); a.tag(6); a.$('render()'); wtIst1(a, 6, 'Auswahl am neuen Tag bleibt');
  a.setNow(at(2026, 11, 16, 7)); a.$('dayTick()'); eq(a.$('S.wk'), 2, 'neue Woche'); wtIst1(a, 0, 'Wochenwechsel: heute Montag');
  /* erste Handlung am neuen Tag ist das Antippen selbst */
  a.setNow(at(2026, 11, 17, 7)); a.tag(4); wtIst1(a, 4, 'eben angetippt'); a.setNow(at(2026, 11, 18, 7)); a.$('openDay(5)'); wtIst1(a, 5, 'eben über „Heute“ geöffnet'); ok(wtOffenDet(a));
  a.w.navGo('week'); a.$('goWeek(4)'); a.tag(6); a.setNow(at(2026, 11, 19, 7)); a.$('dayTick()'); eq(a.$('vw'), 4, 'angesehene Woche bleibt'); wtIst1(a, 6, 'andere Woche: Auswahl bleibt'); a.noErrors();
});

test('Verschieben in einer kommenden Woche wählt den Zieltag, mit und ohne offene Details', async () => {
  for (const auf of [false, true]) { const a = await boot(); makePlan(a, WT_D()); a.page('week'); a.$('goWeek(3)'); const P = a.$('viewPlan'), i = P.findIndex((x, k) => k > P.findIndex(q => q.m > 0) && x.m > 0), j = a.$(`mvTargets(${i}, 3)`).filter(k => !P[k].m).pop(); ok(i > 0 && j != null, 'Einheit und freier Tag');
    a.tag(i); if (auf) wtD(a).querySelector('#fx-wkt .wt-det').click(); a.w.mvAskGo(i); a.w.mvPickDay(i, j); if (a.$('mvAsk')) a.w.mvDo(false);
    eq(a.$('vw'), 3, 'Woche bleibt'); eq(a.$(`viewPlan[${j}].n`), P[i].n, 'verschoben'); wtIst1(a, j, 'Zieltag'); eq(wtOffenDet(a), auf, 'Details wie vorher'); ok(wtD(a).getElementById('fx-wkt').textContent.includes(P[i].n), 'Karte zeigt die Einheit'); a.noErrors(); }
});

test('Ziehen: genau die Ziele aus wpZiele, auch Ruhetage; gesperrte, erledigte und vergangene Tage nicht; Ablegen auf dem Ruhetag verschiebt', async () => {
  const a = await wtApp(['B60', 'R', 'SST', 'R', 'B60', 'R', 'L240']); a.f.style.height = '1500px'; await wtBreit(a);
  const mitte = i => { const r = wtZ(a)[i].getBoundingClientRect(); return {x:r.left + r.width / 2, y:r.top + r.height / 2}; }, ev = (t, el, p) => el.dispatchEvent(new a.w.PointerEvent(t, {bubbles:true, cancelable:true, clientX:p.x, clientY:p.y, pointerId:1, isPrimary:true}));
  const greif = async i => { ev('pointerdown', wtZ(a)[i], mitte(i)); await a.tick(560); }, ziele = src => [0, 1, 2, 3, 4, 5, 6].filter(j => { ev('pointermove', wtZ(a)[src], mitte(j)); return wtZ(a)[j].classList.contains('wt-hin'); });
  try {
    a.$('S.blocked = {5:true}; S.done = {2:true}; save(); render()'); await greif(4); const Z = ziele(4); eq(Z, a.$('wpZiele(4, S.wk)'), 'laufende Woche'); eq(Z, [3, 6], 'Ruhetag ja; vergangen, erledigt, gesperrt und der Tag selbst nein');
    const v0 = a.$('JSON.stringify(S.plan)'); ev('pointermove', wtZ(a)[4], mitte(5)); ev('pointerup', wtZ(a)[5], mitte(5)); eq(a.$('mvAsk'), null, 'gesperrter Tag: nichts'); eq(a.$('JSON.stringify(S.plan)'), v0); ok(!wtZ(a).some(r => /wt-(hin|nein|zieh)/.test(r.className) || r.style.transform), 'Markierung weg');
    a.$('S.done = {}; S.blocked = {}; save(); render()'); await greif(4); ev('pointermove', wtZ(a)[4], mitte(3)); ev('pointerup', wtZ(a)[3], mitte(3)); if (a.$('mvAsk')) { ok(a.$('mvAsk.j') === 3); a.w.mvDo(false); } eq([a.$('S.plan[3].n'), a.$('S.plan[4].m')], ['Grundlage Z2', 0], 'auf den Ruhetag verschoben'); wtIst1(a, 3, 'Zieltag'); await a.tick(420);
    a.$('goWeek(3)'); const q = a.$('viewPlan.findIndex(x => x.m > 0 && !mvLocked(x))'); await greif(q); eq(ziele(q), a.$(`wpZiele(${q}, 3)`), 'kommende Woche'); ev('pointerup', wtZ(a)[q], mitte(q)); eq(a.$('mvAsk'), null, 'auf sich selbst: nichts');
  } finally { a.f.style.height = ''; wtBreitZu(a); }
  a.noErrors();
});

test('Hinweise „Verschieben“ und „Andere Variante“ öffnen einen passenden Tag mit Fokus auf dem Knopf, notfalls in der nächsten Woche', async () => {
  const geh = async (a, k, fn) => { const c = a.$(`DYK.find(x => x[0] === '${k}')[3]`); a.page(null); a.$(`dykGo(${JSON.stringify(c)})`); await a.tick(200); const b = wtD(a).activeElement, i = wtGew(a)[0]; eq(b && b.getAttribute('onclick'), `${fn}(${i})`, k + ': Fokus auf dem Knopf des gewählten Tages'); ok(wtOffenDet(a) && b.getBoundingClientRect().height >= 44, k + ': sichtbar'); wtIst1(a, i, k); return {i, b}; };
  for (const [k, fn] of [['move', 'mvAskGo'], ['variant', 'vaOpen']]) {
    const a = await wtApp(['SST', 'SST', 'R', 'SST', 'R', 'R', 'L240']); let g = await geh(a, k, fn); eq([a.$('vw'), g.i], [null, 3], k + ': nächster Tag ab heute'); g.b.click(); ok(wtD(a).querySelector('.exov'), k + ': Knopf öffnet den Dialog');
    const b = await wtApp(['SST', 'SST', 'R', 'R', 'R', 'R', 'R']); g = await geh(b, k, fn); eq(b.$('vw'), 2, k + ': diese Woche nichts mehr, nächste Woche'); ok(b.$(`viewPlan[${g.i}].m`) > 0);
    const c = await wtApp(['R', 'R', 'SST', 'R', 'R', 'R', 'R']); c.$('S.done = {2:true}; save()'); await geh(c, k, fn); eq(c.$('vw'), 2, k + ': heute erledigt, nächste Woche'); [a, b, c].forEach(x => x.noErrors()); }
  /* vor dem Planstart (Hinweis „Andere Variante“ erscheint auch dann) */
  const d = await boot(); makePlan(d, WT_D({startDate:'2026-12-10'})); await geh(d, 'variant', 'vaOpen'); d.noErrors();
});

test('Markierung: neuer Tipp mitten im Gleiten startet an der aktuellen Position, ohne Sprung', async () => {
  const a = await wtApp(WT_W); await wtBreit(a); const ind = () => wtD(a).querySelector('#wt-l .wt-ind'), y = () => ind().getBoundingClientRect().top - wtD(a).getElementById('wt-l').getBoundingClientRect().top;
  try { await a.tick(20); a.tag(6); await a.tick(110); const p = y(), v = wtZ(a)[2].offsetTop, n = wtZ(a)[6].offsetTop; ok(p > v + 2 && p < n - 2, `unterwegs: ${p} zwischen ${v} und ${n}`); a.tag(0); await a.tick(0);
    const L = ind().getAnimations().filter(x => x.transitionProperty === 'transform'); eq(L.length, 1, 'gleitet weiter'); L[0].pause(); L[0].currentTime = 0; near(y(), p, 1.5, 'Start an der aktuellen Position'); L[0].finish(); near(y(), wtZ(a)[0].offsetTop, .6, 'Ziel');
  } finally { wtBreitZu(a); } a.noErrors();
});

test('Gefahrene Einheit: Name nicht durchgestrichen und nicht blass, in Zeile und Karte; ersetzter alter Name weiterhin durchgestrichen', async () => {
  const a = await wtApp(WT_W); a.$('S.done = {1:true}; S.actual = {1:{sec:4260, tss:75}}; save()'); a.page('week'); a.tag(1); const h = wtD(a).querySelector('#fx-wkt .hd'), n = wtZ(a)[1].querySelector('.wt-nm'); eq([h.textContent, n.textContent], ['Sweet Spot 3×12', 'Sweet Spot 3×12']);
  for (const e of [h, n]) for (let q = e; q && q.id !== 'app'; q = q.parentElement) { const c = a.w.getComputedStyle(q); ok(!/line-through/.test(c.textDecorationLine) && +c.opacity === 1, 'nicht durchgestrichen: ' + q.className); }
  a.$("S.plan[1] = {...S.plan[1], n:'Erholung locker', adapted:true, orig:S.plan[1]}; render()"); const s = wtD(a).querySelector('#fx-wkt .hd s'); ok(s && s.textContent === 'Sweet Spot 3×12' && /line-through/.test(a.w.getComputedStyle(s).textDecorationLine), 'alter Name'); a.noErrors();
});

test('Lange Namen werden umgebrochen, nicht abgeschnitten: 320 und 375 pt, mit allen Kennzeichen und „Zuordnung offen“, auch englisch', async () => {
  const a = await wtApp(WT_W, {strN:2}); const N = 'VO2max 4×4 mit langem Einrollen und gesteigerter zweiter Hälfte'; a.$(`[1, 4, 5].forEach(i => { S.plan[i] = {...S.plan[i], n:'${N}', adapted:true, orig:S.plan[i]}; }); S.plan[6] = {...S.plan[6], n:'Schwellenintervallgrundlagenausdauerblock'}; S.done = {1:true}; S.actual = {1:{sec:4000, tss:70}}; wtOffen = () => true; save()`);
  try { for (const en of [false, true]) { if (en) await a.en(); for (const w of [375, 320]) { a.page('week'); await wtBreit(a, w); ok(wtZ(a)[1].querySelectorAll('.wt-i').length >= 2 && wtZ(a)[1].querySelector('.wt-of'), 'Kennzeichen'); for (let i = 0; i < 7; i++) { wtNameGanz(a, i, `${w} pt ${en ? 'en' : 'de'} Zeile ${i}`); const o = wtZ(a)[i].querySelector('.wt-of').getBoundingClientRect(), z = wtZ(a)[i].querySelector('.wt-z').getBoundingClientRect(); ok(o.right <= z.left, 'Rückfrage neben der Dauer frei'); }
    if (!en) eq(wtZ(a)[4].querySelector('.wt-nm').textContent, N, 'voller Name'); ok(wtD(a).getElementById('fx-wkd').scrollWidth <= w, w + ' pt: nichts ragt heraus'); } } } finally { wtBreitZu(a); } a.noErrors();
});

test('Zahlen oben: gelöschte Fahrt zählt nicht mehr, Fahrten aus der Historie und ohne Watt und Puls wie bei „Gefahren: …“', async () => {
  /* kurze Fahrt ohne Haken: Ein automatisch gesetzter Haken bliebe nach dem Löschen stehen und zählte wie geplant (älteres Verhalten) */
  const a = await mfBoot(); mfImp(a, mfRideR(mfT(17, 0), [[1800, 150, 118]]), 'Kurz'); a.$('exeShow = null; analyze(); cheerShow = null; save()'); a.page('week'); ok(/^0:30/.test(wtKz(a)[0]), 'Fahrt zählt'); ok(!a.$('S.done[1]'), 'kein Haken');
  a.$('delMan(S.man[0].id)'); eq(wtHeute(a), '0:00 Std.', '„Heute“ nach dem Löschen'); a.page('week'); ok(/^0:00 von /.test(wtKz(a)[0]), 'Woche nach dem Löschen: ' + wtKz(a)[0]); ok(wtKz(a)[1].startsWith('0 von '), 'TSS nach dem Löschen');
  /* dieselbe Fahrt in Historie und S.man zählt einmal */
  const b = await mfBoot(); b.$("S.man = []; S.p.exe = {}; S.actual = {}; S.hist = [{id:'h1', gid:77, n:'Montagsrunde', ts:wkDay(1, 0) + 'T08:00:00', day:wkDay(1, 0), sec:3600, km:28, hm:100, np:150, tss:36}]; save()");
  const gl = nm => { b.page('week'); const K = wtKz(b), g = wtGefahren(b); ok(/^1:00 von /.test(K[0]), nm + ': Zeit ' + K[0]); eq(K[1].split(' ')[0], /TSS (\d+)/.exec(g)[1], nm + ': TSS wie „Gefahren“'); eq(wtHeute(b), '1:00 Std.', nm + ': „Heute“'); };
  gl('Historie'); b.$("S.man = [{...S.hist[0], id:'m1'}]; save()"); gl('doppelt vorhanden');
  b.$("S.hist = []; S.arch = []; S.man = [{id:'m2', n:'Ohne Sensoren', ts:wkDay(1, 0) + 'T08:00:00', day:wkDay(1, 0), sec:3600, km:25, hm:50, tss:42, tssS:1, est:true}]; analyze(); cheerShow = null; save()"); gl('ohne Watt und Puls');
  b.$("S.man = []; S.actual = {}; S.arch = [{id:'i1', gid:78, n:'Nachgeladen', d:wkDay(1, 0), sec:3600, km:28, hm:100, np:150, tss:36, imp:1}]; save()"); gl('nachgeladen aus Garmin');
  /* dieselbe Fahrt an zwei Tagen (einer Einheit zugeordnet) zählt nur am zugeordneten Tag */
  b.$("S.arch = []; S.man = [{id:'z', n:'Runde', ts:wkDay(1, 1) + 'T08:00:00', day:wkDay(1, 1), sec:3600, km:28, hm:100, np:150, tss:36}]; S.hist = [{...S.man[0], day:wkDay(1, 0)}]; save()"); gl('an zwei Tagen'); a.noErrors(); b.noErrors();
});

test('Offene kommende Woche wird nachts zur laufenden: heute steht in der Karte', async () => {
  const a = await wtApp(WT_W); a.$('goWeek(2)'); a.tag(3); eq(a.$('vw'), 2); a.setNow(at(2026, 11, 16, 7)); a.$('dayTick()'); eq(a.$('vw'), null); eq(a.$('S.wk'), 2); wtIst1(a, 0, 'heute Montag'); a.noErrors();
});

/* ---------- Teil 2: Ziehen statt „Woche planen“ ---------- */
const wtP = a => a.$('S.plan.map(x => x.n)'), wtJ = a => a.$('JSON.stringify([S.plan, S.blocked, S.ov || {}, S.p.testDue || null])');
/* Rückgängig wie nach dem Neuladen: Stand aus dem Schnappschuss */
async function wtZurueck(a){ a.noErrors(); return wpUndoBack(a, NOW0); }

test('Ziehen auf belegt tauscht, auf frei verschiebt – ohne Hinweis ohne Dialog; Rückgängig stellt jedes Mal genau den vorigen Plan her', async () => {
  for (const [d, j, soll, leiste] of [[{}, 4, ['Ruhetag', 'Ruhetag', 'Long Ride', 'Ruhetag', 'Grundlage Z2'], 'Mittwoch und Freitag getauscht'], [{noPwr:true}, 3, ['Ruhetag', 'Ruhetag', 'Ruhetag', 'Grundlage Z2', 'Long Ride'], 'Mittwoch auf Donnerstag verschoben']]) {
    const a = await wtApp(['R', 'R', 'B60', 'R', 'L240', 'R', 'R'], d), v = wtJ(a); a.tag(2); await a.zug(2, j);
    eq(a.$('mvAsk'), null, 'kein Dialog'); ok(!wtD(a).querySelector('.exov')); eq(wtP(a).slice(0, 5), soll, leiste); eq(a.$('S.plan.reduce((s, x) => s + x.m, 0)'), 300, 'nichts verloren oder verdoppelt'); wtIst1(a, j, 'Zieltag gewählt');
    eq(wtD(a).querySelector('.wp-undo .ubar-t').textContent, leiste); const b = await wtZurueck(a); eq(wtJ(b), v, 'Rückgängig: genau der vorige Plan'); eq(b.$('S.log.length'), 0, 'auch das Logbuch'); b.noErrors();
  }
});

test('Ziehen auf Kranktag, gesperrten Tag, Eventtag, Aktivierung, erledigten und vergangenen Tag: nichts passiert, Zeilen sichtbar gesperrt; diese Tage sind selbst fest', async () => {
  const F = [['krank', "S.plan[4] = {...REST, n:'Ruhetag (krank)', feel:'sick'}"], ['Schmerzen', "S.plan[4] = {...REST, n:'Ruhetag (Schmerzen)', feel:'inj'}"], ['gesperrt', 'wpBlockGo(4)'], ['Eventtag', "S.plan[4] = D('race', 'Eventtag: Testrennen', 240, 60, 80, '', 'x', 'y')"], ['Aktivierung', `S.plan[4] = {...S.plan[4], n:'Aktivierung vor dem Rennen'}`], ['erledigt', 'S.done = {4:true}'], ['vergangen', '']];
  for (const [nm, c] of F) { const a = await wtApp(['B60', 'R', 'B60', 'R', 'B60', 'R', 'L240']); a.$(c + '; bkUndo = null; save(); render()'); const z = nm === 'vergangen' ? 0 : 4, v = wtJ(a), Z = wtZ(a);
    ok(Z[z].dataset.day === '', nm + ': selbst nicht ziehbar'); eq(Z[z].dataset.ziel, String(z)); a.f.style.height = '1500px';
    const p = i => { const r = Z[i].getBoundingClientRect(); return {bubbles:true, cancelable:true, clientX:r.left + r.width / 2, clientY:r.top + r.height / 2, pointerId:1, isPrimary:true}; };
    Z[2].dispatchEvent(new a.w.PointerEvent('pointerdown', p(2))); await a.tick(400); ok(Z[2].classList.contains('wt-zieh'), 'gegriffen'); ok(Z[z].classList.contains('wt-nein') && !Z[3].classList.contains('wt-nein'), nm + ': als „geht nicht“ gezeigt'); Z[2].dispatchEvent(new a.w.PointerEvent('pointermove', p(z))); ok(!wtD(a).querySelector('.wt-hin'), nm + ': kein Ziel'); Z[2].dispatchEvent(new a.w.PointerEvent('pointerup', p(z))); a.f.style.height = '';
    eq(a.$('mvAsk'), null, nm); eq(wtJ(a), v, nm + ': Plan unverändert'); eq(a.$('bkUndo'), null, nm + ': kein Schnappschuss');
    await a.zug(z, 3); eq(wtJ(a), v, nm + ': Tag bleibt, wo er ist'); a.noErrors(); }
});

test('Ziehen mit Hinweis: „Abbrechen“ und Schließen ändern nichts, „Trotzdem …“ führt aus, „… locker machen“ entschärft den Nachbartag; Rückgängig; auch englisch', async () => {
  const kn = (a, t) => { const b = [...wtD(a).querySelectorAll('.exov button')].find(q => q.textContent.trim() === t || q.getAttribute('aria-label') === t); ok(b, 'Knopf ' + t + ': ' + wpDlg(a)); return b; };
  for (const t of ['Abbrechen', 'Schließen', 'Trotzdem verschieben', 'Donnerstag locker machen']) {
    const a = await wtApp(['R', 'R', 'R', 'SST', 'R', 'VO2', 'R']), v = wtJ(a); await a.zug(5, 4); eq(wpDlg(a).split('\n')[0], 'Samstag auf Freitag verschieben?'); ok(/Donnerstag und Freitag wären dann zwei harte Tage hintereinander\./.test(wpDlg(a)), wpDlg(a)); eq(wtJ(a), v, 'vor der Antwort unverändert'); eq(a.$('bkUndo'), null);
    kn(a, t).click(); eq(wpDlg(a), '', t + ': Dialog zu'); if (/Abb|Schl/.test(t)) { eq(wtJ(a), v, t); eq(a.$('bkUndo'), null); eq(a.$('S.log.length'), 0, 'kein Logbuch'); continue; }
    eq([a.$('S.plan[4].n'), a.$('S.plan[5].m')], ['VO2max 4×4', 0], t + ': verschoben'); eq(a.$('S.plan[3].t'), /^Trotzdem/.test(t) ? 'sst' : 'base', t + ': Donnerstag'); if (!/^Trotzdem/.test(t)) ok(a.$('S.plan[3].adapted') && a.$('S.plan[3].orig.n') === 'Sweet Spot 3×12' && /Donnerstag ist jetzt locker/.test(a.$('S.log[0].text')), 'Original gemerkt, im Logbuch');
    const b = await wtZurueck(a); eq(wtJ(b), v, t + ': Rückgängig'); }
  const e = await wtApp(['R', 'R', 'R', 'SST', 'R', 'VO2', 'R']); await e.en(); e.page('week'); await e.zug(5, 4); eq(wpDlg(e).split('\n')[0], 'Move Saturday to Friday?'); ok(/hard days in a row/.test(wpDlg(e)) && !/[äöüß]|locker|Tag/.test(wpDlg(e)), 'englisch: ' + wpDlg(e)); kn(e, 'Move anyway').click(); ok(/Saturday.*Friday/.test(wtD(e).querySelector('.wp-undo').innerText) && !/verschoben/.test(wtD(e).querySelector('.wp-undo').innerText), wtD(e).querySelector('.wp-undo').innerText); e.noErrors();
});

test('Ziehen in einer kommenden Woche: belegt und frei, laufende Woche unberührt, Rückgängig und Neustart; Altdaten ohne S.ov', async () => {
  for (const w of [2, 4]) { const a = await boot(); makePlan(a, WT_D()); a.$('delete S.ov; closeGoal(); save()'); a.page('week'); a.$(`goWeek(${w})`); const v = wtJ(a), P = a.$('viewPlan'), cur = a.$('JSON.stringify(S.plan)'), r = P.map((x, i) => x.m > 0 && !a.$('mvLocked')(x) ? i : -1).filter(i => i >= 0), f = P.findIndex(x => !x.m);
    ok(r.length >= 2 && f >= 0); await a.zug(r[0], r[1]); if (a.$('mvAsk')) a.w.mvDo(false); eq([a.$(`viewPlan[${r[0]}].n`), a.$(`viewPlan[${r[1]}].n`)], [P[r[1]].n, P[r[0]].n], `Woche ${w}: getauscht`); eq(a.$('vw'), w, 'Woche bleibt'); wtIst1(a, r[1], 'Zieltag'); ok(wtJ(a) !== v, 'gespeichert');
    const v1 = wtJ(a), n1 = a.$(`viewPlan[${r[1]}].n`); await a.zug(r[1], f); if (a.$('mvAsk')) a.w.mvDo(false); eq([a.$(`viewPlan[${f}].n`), a.$(`viewPlan[${r[1]}].m`)], [n1, 0], 'auf den freien Tag'); eq(a.$('JSON.stringify(S.plan)'), cur, 'laufende Woche unberührt'); const st = a.store(), b = await wtZurueck(a); eq(wtJ(b), v1, 'Rückgängig: nur der letzte Schritt'); b.noErrors();
    const c = await boot({store:st}); eq(c.$(`genWeek(S.p, ${w})[${f}].n`), n1, 'nach Neustart'); c.noErrors(); }
});

test('Pendeln am Ruhetag über die Pendelzeile: ein, wieder aus, Rückgängig; ohne Pendler keine Zeile', async () => {
  const a = await wtApp(['R', 'SST', 'R', 'R', 'B60', 'R', 'L240'], {commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30}), v = wtJ(a);
  a.pend(2).click(); eq(wpDlg(a), '', 'kein Hinweis, weil Ruhetage bleiben'); eq([a.$('S.plan[2].t'), a.$('S.plan[2].m')], ['com', 60], 'zwei Wege'); wtIst1(a, 2, 'Tag bleibt'); eq(wtD(a).querySelector('.wp-undo .ubar-t').textContent, 'Mittwoch: Pendeln eingeschaltet'); const sn = await a.$('bkGet(bkUndo.k)');
  const aus = a.pend(2); eq(aus.getAttribute('aria-pressed'), 'true', 'ausschalten angeboten'); aus.click(); if (a.$('wpPend')) a.w.wpGo(false); eq(wtJ(a), v, 'aus: wieder genau der Ruhetag, keine Ersatzfahrt'); a.pend(2).click(); if (a.$('wpPend')) a.w.wpGo(false); a.pend(2).click(); if (a.$('wpPend')) a.w.wpGo(false); eq(wtJ(a), v, 'auch beim zweiten Mal');
  await a.en(); eq(/Es bleibt beim Ruhetag/.test(a.text()), false, 'englisch'); a.noErrors(); a.w.bkWriteRaw(sn); const b = await boot({store:a.store()}); eq(wtJ(b), v, 'Rückgängig'); b.noErrors();
  const c = await wtApp(['R', 'SST', 'R', 'R', 'B60', 'R', 'L240']); ok(!wtD(c).querySelector('.wt-com') && !/pendeln/i.test(c.det(2).textContent), 'ohne Pendler'); ok(c.knopf(2, 'Tag sperren'), 'Sperren geht'); c.noErrors();
});

test('Sperren mit Fitness-Check: Woche +1 wird nachgeholt und mit dem Freigeben zurückgenommen, Woche +2 und vor dem Planstart ohne Vormerkung', async () => {
  const D = {goal:'ftp', ftp:230, ftpTarget:260, endDate:'2027-03-28', hours:7, ftpSrc:'test', test0:false, startDate:'2026-11-09'}, los = a => { if (a.$('wpPend')) a.w.wpGo(false); };
  for (const vor of [1, 2]) { const a = await boot(); makePlan(a, D); const t = a.$('testWeeks(S.p).find(w => w > 3)'); ok(t, 'Testwoche'); a.setNow(at(2026, 11, 9 + 7 * (t - vor - 1) + 1)); a.$('render(); closeGoal()'); eq(a.$('S.wk'), t - vor); a.page('week'); a.$(`goWeek(${t})`); const v = wtJ(a), hat = () => a.$("viewPlan.filter(x => x.t === 'test').length"); eq(hat(), 1, 'Check geplant');
    const J = []; for (let k = 0; k < 7 && hat(); k++) { const i = a.$("viewPlan.findIndex(x => x.t === 'test')"); a.knopf(i, 'Tag sperren').click(); los(a); J.push(i); } eq(hat(), 0, 'Check fällt weg, gesperrt: ' + J); const td = a.$('S.p.testDue');
    if (vor === 1) eq([td && td.w, td && td.wp, td && td.from], [t, 1, a.$(`addD(S.p.start, ${t * 7})`)], 'Woche +1: nachholen ab dem Montag danach'); else ok(!td, 'Woche +2: keine Vormerkung: ' + JSON.stringify(td));
    J.reverse().forEach(i => { a.knopf(i, 'Tag wieder freigeben').click(); los(a); }); eq(wtJ(a), v, `Woche +${vor}: alles wie vorher`); a.noErrors(); }
  const b = await boot({now:at(2026, 11, 3)}); makePlan(b, {...D, test0:true}); b.$('closeGoal()'); ok(!b.$('hasStarted(S.p)')); b.page('week'); const v = wtJ(b); let n = 0; for (; n < 7; n++) { const i = b.$("viewPlan.findIndex(x => x.t === 'test')"); if (i < 0) break; const k = b.knopf(i, 'Tag sperren'); eq(k.getAttribute('onclick'), `toggleOff(1,${i})`); k.click(); } ok(n >= 1 && n < 7, 'Check der Startwoche weggesperrt: ' + n); ok(!b.$('S.p.testDue'), 'vor dem Start keine Vormerkung'); eq(b.$('bkUndo'), null);
  Object.keys(b.$('S.ov[1].off')).forEach(i => b.knopf(+i, 'Tag wieder freigeben').click()); eq(wtJ(b), v, 'freigegeben: wie vorher'); b.noErrors();
});

test('Alter Sitzungsstand der Karte (relentless.wp mit on:true) stört nicht: Leiste „Rückgängig“ nach Ziehen und Sperren sichtbar', async () => {
  const a = await wtApp(['R', 'R', 'B60', 'R', 'L240', 'R', 'R']); a.w.sessionStorage.setItem('relentless.wp', JSON.stringify({on:true, nx:1})); a.page('week'); wtIst1(a, 2, 'laufende Woche');
  await a.zug(2, 3); const bar = () => [...wtD(a).querySelectorAll('.wp-undo')]; eq(bar().length, 1, 'nach dem Ziehen'); ok(bar()[0].getBoundingClientRect().height >= 44 && /Rückgängig/.test(bar()[0].textContent)); a.$('bkUndo = null; render()'); eq(bar().length, 0);
  a.knopf(5, 'Tag sperren').click(); eq(bar().length, 1, 'nach dem Sperren'); a.$('goWeek(2)'); eq(bar().length, 1, 'auch in der nächsten Woche'); a.noErrors();
});

test('Scrollen: touchmove wird nur während des Ziehens verhindert, davor, danach und beim Wischen nicht; Abbruch (pointercancel) räumt auf; Handler überlebt render()', async () => {
  const a = await wtApp(['R', 'R', 'B60', 'R', 'L240', 'R', 'R']), v = wtJ(a), ev = (t, y = 0) => { const z = wtZ(a)[2], r = z.getBoundingClientRect(); z.dispatchEvent(new a.w.PointerEvent(t, {bubbles:true, cancelable:true, clientX:r.left + 60, clientY:r.top + 10 + y, pointerId:1, isPrimary:true})); };
  const tm = () => { const e = new a.w.Event('touchmove', {bubbles:true, cancelable:true}); wtZ(a)[2].dispatchEvent(e); return e.defaultPrevented; };
  for (const nm of ['Aufruf', 'nach render()']) { eq(tm(), false, nm + ': ohne Berührung'); ev('pointerdown'); eq(tm(), false, nm + ': vor Ablauf der Haltezeit'); await a.tick(400); ok(wtZ(a)[2].classList.contains('wt-zieh')); eq(tm(), true, nm + ': während des Ziehens'); ev('pointercancel'); eq(tm(), false, nm + ': nach dem Abbruch'); ok(!wtD(a).querySelector('.wt-zieh, .wt-hin, .wt-nein') && !wtZ(a)[2].style.transform, nm + ': aufgeräumt'); a.$('render()'); await a.tick(0); }
  ev('pointerdown'); ev('pointermove', 30); await a.tick(420); eq(tm(), false, 'Wischen: kein Ziehen'); ok(!wtD(a).querySelector('.wt-zieh')); ev('pointerup', 30); eq(wtJ(a), v, 'Plan unverändert');
  /* zweiter Finger oder rechte Maustaste greifen nicht */
  for (const o of [{isPrimary:false}, {isPrimary:true, button:2}]) { wtZ(a)[2].dispatchEvent(new a.w.PointerEvent('pointerdown', {bubbles:true, pointerId:2, clientX:60, clientY:60, ...o})); await a.tick(400); ok(!wtD(a).querySelector('.wt-zieh'), JSON.stringify(o)); } a.noErrors();
});

/* ---------- Teil 2, Korrekturrunde ---------- */
/* Zeigerereignisse mit eigenem Finger (pointerId) auf der Mitte der Zeile i */
const wtMitte = (a, i) => { const r = wtZ(a)[i].getBoundingClientRect(); return {x:r.left + r.width / 2, y:r.top + r.height / 2}; };
const wtEv = (a, t, el, p, id = 1) => el.dispatchEvent(new a.w.PointerEvent(t, {bubbles:true, cancelable:true, clientX:p.x, clientY:p.y, pointerId:id, isPrimary:id === 1}));
const wtRein = a => ok(!a.$('mvZiehAn') && !wtD(a).querySelector('.wt-zieh,.wt-hin,.wt-nein,.wt-was') && !wtZ(a).some(r => r.style.transform), 'Ziehen beendet, nichts bleibt hängen');

test('Ziehen: ein zweiter Finger, das Verlassen der App und ein fremder Finger brechen ab bzw. zählen nicht; danach kein Tausch, neues Ziehen geht', async () => {
  const a = await wtApp(['R', 'R', 'B60', 'R', 'L240', 'R', 'R']); a.f.style.height = '1500px'; const v = wtJ(a), Z = () => wtZ(a);
  const greif = async () => { wtEv(a, 'pointerdown', Z()[2], wtMitte(a, 2)); await a.tick(420); ok(Z()[2].classList.contains('wt-zieh'), 'gegriffen'); wtEv(a, 'pointermove', Z()[2], wtMitte(a, 4)); ok(Z()[4].classList.contains('wt-hin'), 'Ziel'); }, los = () => wtEv(a, 'pointerup', Z()[4], wtMitte(a, 4));
  try {
    for (const [nm, stoer] of [['zweiter Finger', () => wtEv(a, 'pointerdown', a.w.document.body, {x:5, y:5}, 2)], ['Fenster verliert den Fokus', () => a.w.dispatchEvent(new a.w.Event('blur'))],
      ['App im Hintergrund', () => { Object.defineProperty(wtD(a), 'hidden', {value:true, configurable:true}); wtD(a).dispatchEvent(new a.w.Event('visibilitychange')); delete wtD(a).hidden; }]]) {
      await greif(); stoer(); wtRein(a); wtEv(a, 'pointermove', Z()[2], wtMitte(a, 4)); wtRein(a); los(); if (nm[0] === 'z') wtEv(a, 'pointerup', a.w.document.body, {x:5, y:5}, 2); eq(a.$('mvAsk'), null, nm); eq(wtJ(a), v, nm + ': kein Tausch'); }
    /* zweiter Finger noch vor dem Greifen */
    wtEv(a, 'pointerdown', Z()[2], wtMitte(a, 2)); wtEv(a, 'pointerdown', Z()[5], wtMitte(a, 5), 2); await a.tick(420); wtRein(a);
    /* Bewegen und Abheben eines anderen Fingers zählen nicht */
    await greif(); wtEv(a, 'pointermove', Z()[2], wtMitte(a, 6), 3); ok(Z()[4].classList.contains('wt-hin') && !Z()[6].classList.contains('wt-hin'), 'fremde Bewegung'); wtEv(a, 'pointerup', Z()[6], wtMitte(a, 6), 3); eq(wtJ(a), v); ok(a.$('mvZiehAn'));
    los(); await a.tick(420); eq(wtP(a).slice(0, 5), ['Ruhetag', 'Ruhetag', 'Long Ride', 'Ruhetag', 'Grundlage Z2'], 'erster Finger tauscht'); wtRein(a);
  } finally { a.f.style.height = ''; } a.noErrors();
});

test('Ziehen in der installierten App: am Rand scrollt #sc, die gehobene Zeile bleibt unter dem Finger', async () => {
  const a = await wtApp(['R', 'R', 'B60', 'R', 'L240', 'R', 'R']), H = a.w.document.documentElement; H.classList.add('sa-wrap'); a.f.style.height = '560px'; await wtBreit(a); const sc = a.$('scEl()'), bis = async f => { for (let k = 0; k < 60 && !f(); k++) await a.tick(25); };
  try {
    sc.scrollTop = 0; const r0 = wtZ(a)[2].getBoundingClientRect(), dy = () => { const r = wtZ(a)[2].getBoundingClientRect(); return r.top + r.height / 2; }; sc.scrollTop = Math.max(0, r0.top - 250); const s0 = sc.scrollTop, p = wtMitte(a, 2);
    wtEv(a, 'pointerdown', wtZ(a)[2], p); await a.tick(420); const u = wtD(a).querySelector('.bnav').getBoundingClientRect().top - 10; wtEv(a, 'pointermove', wtZ(a)[2], {x:p.x, y:u}); await bis(() => sc.scrollTop > s0 + 60); ok(sc.scrollTop > s0 + 60, `scrollt nach unten: ${s0} → ${sc.scrollTop}`);
    wtEv(a, 'pointermove', wtZ(a)[2], {x:p.x, y:300}); near(dy(), 300, 1.5, 'Zeile unter dem Finger nach dem Scrollen'); const s1 = sc.scrollTop; await a.tick(120); eq(sc.scrollTop, s1, 'in der Mitte kein Scrollen');
    wtEv(a, 'pointermove', wtZ(a)[2], {x:p.x, y:40}); await bis(() => sc.scrollTop < s1 - 40); ok(sc.scrollTop < s1 - 40, 'scrollt nach oben'); wtEv(a, 'pointercancel', wtZ(a)[2], p); const s2 = sc.scrollTop; await a.tick(120); eq(sc.scrollTop, s2, 'nach dem Abbruch Ruhe'); wtRein(a);
  } finally { H.classList.remove('sa-wrap'); a.f.style.height = ''; wtBreitZu(a); } a.noErrors();
});

test('Ziehen: Pendeltag kommt nicht aufs Wochenende, auch nicht als Gegenstück eines Tauschs, ebenso im Dialog „Verschieben“; in jeder Woche', async () => {
  const K = {commuter:true, commute:[false, true, false, true, false, false, false], commuteMin:30}, a = await wtApp(['R', 'R', 'B60', 'R', 'L240', 'SST', 'R'], K);
  a.$("S.plan[3] = {...D('com', 'Pendeln mit dem Rad', 60, 40, 55, '', 'x', 'y'), parts:[{lbl:'Hinweg', m:30}, {lbl:'Rückweg', m:30}]}; save(); render()"); const v = wtJ(a);
  eq(a.$('wpZiele(3, 1)'), [2, 4], 'Pendeltag: nur Werktage'); eq(a.$('wpZiele(5, 1)'), [2, 4, 6], 'Samstag: nicht mit dem Pendeltag tauschen'); eq(a.$('wpZiele(4, 1)'), [2, 3, 5, 6], 'andere Einheiten frei');
  for (const [i, j] of [[3, 5], [3, 6], [5, 3]]) { eq(a.$(`wpSwapCheck(1, ${i}, ${j}).no`), 'Am Wochenende kein Pendeln.', `${i} auf ${j}`); await a.zug(i, j); eq(a.$('mvAsk'), null); eq(wtJ(a), v, `Ziehen ${i} auf ${j}: nichts`); }
  a.knopf(3, 'Verschieben').click(); ok(!/\bSa\b|\bSo\b/.test(wpDlg(a)) && /\bFr\b/.test(wpDlg(a)), 'Dialog: ' + wpDlg(a)); a.w.mvClose();
  a.$('goWeek(2)'); const P = a.$('viewPlan'), c = P.findIndex(x => x.t === 'com'); ok(c >= 0, 'Pendeltag in Woche 2'); ok(!a.$(`wpZiele(${c}, 2)`).some(j => j > 4), 'kommende Woche'); [5, 6].forEach(i => ok(!a.$(`wpZiele(${i}, 2)`).includes(c), 'auch nicht als Gegenstück')); a.noErrors();
});

test('Ziehen: die gehobene Zeile sagt über einem Ziel, was beim Loslassen passiert; sonst nichts; Höhe bleibt; auch englisch', async () => {
  const a = await wtApp(['R', 'R', 'B60', 'R', 'L240', 'R', 'R']); a.f.style.height = '1500px'; await wtBreit(a); a.$('S.blocked = {6:true}; S.plan[6] = {...S.plan[6], blocked:true}; save(); render()');
  try { for (const T of [['mit Fr tauschen', 'auf Do verschieben'], ['swap with Fri', 'move to Thu']]) {
    if (T[0][0] === 's') { await a.en(); a.page('week'); await wtBreit(a); } const Z = wtZ(a), z = Z[2], h = z.offsetHeight, was = () => (q => q && q.textContent)(z.querySelector('.wt-was')), hin = i => wtEv(a, 'pointermove', z, wtMitte(a, i)); wtEv(a, 'pointerdown', z, wtMitte(a, 2)); await a.tick(420); eq(was(), null, 'ohne Ziel nichts');
    hin(4); eq(was(), T[0]); const r = z.querySelector('.wt-was').getBoundingClientRect(), q = z.getBoundingClientRect(); ok(r.left > q.left && r.right <= q.right && r.top >= q.top && r.bottom <= q.bottom, 'in der Zeile'); eq(z.offsetHeight, h, 'Höhe gleich'); hin(3); eq(was(), T[1]); hin(6); eq(was(), null, 'gesperrter Tag'); hin(4); eq(was(), T[0]); ok(z.isConnected && wtZ(a)[2] === z, 'kein Neuaufbau'); wtEv(a, 'pointercancel', z, wtMitte(a, 2)); wtRein(a); }
  } finally { a.f.style.height = ''; wtBreitZu(a); } a.noErrors();
});

test('Gesperrter Tag: keine „Lockere Zusatzfahrt“ für diesen Tag, sondern für den nächsten erlaubten freien, sonst kein Knopf', async () => {
  const a = await wtApp(['R', 'SST', 'R', 'R', 'B60', 'R', 'R'], {hours:8}), tag = () => (m => m && m[1])(/Lockere Zusatzfahrt am (\S+) \(/.exec(a.$('rdExtraUi(S.p, S.wk, S.plan, true)'))), SDn = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const L = [2, 3, 5, 6].filter(i => a.$(`rdExtraOk(S.p, S.wk, S.plan, ${i})`)); ok(L.length >= 2, 'mehrere Tage möglich: ' + L); eq(tag(), SDn[L[0]]);
  for (let k = 0; k < L.length; k++) { a.$(`rdAsk = ${L[k]}`); a.knopf(L[k], 'Tag sperren').click(); if (a.$('wpPend')) a.w.wpGo(false); const n = [2, 3, 5, 6].find(i => !a.$(`S.blocked[${i}]`) && a.$(`rdExtraOk(S.p, S.wk, S.plan, ${i})`)); eq(tag(), n == null ? null : SDn[n], 'gesperrt: ' + L.slice(0, k + 1)); a.$('rdAsk = null'); }
  eq(a.$('rdExtraUi(S.p, S.wk, S.plan, true)'), '', 'alle gesperrt: kein Knopf'); a.noErrors();
});

test('„Einheit anpassen“ und „Details zur Woche“ nennen im Untertitel nur, was darin ist; Etikett „von Do“ ganz sichtbar; „Remove“ im Englischen', async () => {
  const o = await boot(); makePlan(o, WT_D()); o.page('week'); eq(wtD(o).querySelector('details.wksum > summary span.text-xs').textContent, 'Umfang', 'unveränderter Plan ohne Pendeln'); o.noErrors();
  const a = await wtApp(['R', 'B60', 'B60', 'R', 'SST', 'R', 'L240']); await wtBreit(a);
  try {
    const sub = i => a.det(i).querySelector('details.dadj > summary span.text-xs').textContent; const kn = i => [...a.det(i).querySelectorAll('.dadj .dgrid button')].map(b => b.textContent.trim());
    /* F91: harte Einheit (Sweet Spot) mit „Zwift-Rennen“, lockere Einheit ohne; der Untertitel nennt jeweils genau die Knöpfe */
    eq(sub(4), 'Verschieben, Kürzen, Variante, Zwift-Rennen, Tag sperren, Befinden'); const hat = kn(4); eq(hat.length, 6, 'genauso viele Knöpfe: ' + hat); ok(hat.includes('Zwift-Rennen'), 'Knopf „Zwift-Rennen“ an der harten Einheit: ' + hat);
    /* Grundlage von heute (Mittwoch); der Dienstag ist vorbei und hat kein „Einheit anpassen“ mehr */
    eq(sub(2), 'Verschieben, Kürzen, Variante, Tag sperren, Befinden', 'Grundlage'); eq(kn(2).length, 5, 'Grundlage: ' + kn(2)); ok(!kn(2).includes('Zwift-Rennen'), 'kein „Zwift-Rennen“ an der lockeren Einheit');
    const ws = () => wtD(a).querySelector('details.wksum > summary span.text-xs').textContent; await a.zug(2, 3); if (a.$('mvAsk')) a.w.mvDo(false); ok(/^Umfang, Änderungen/.test(ws()), ws());
    a.tag(3); const b = wtD(a).querySelector('#fx-wkt .dbadges b'); eq(b.textContent, 'verschoben von Mi'); ok(b.scrollWidth <= b.clientWidth, 'nicht abgeschnitten');
    await a.en(); a.$('goWeek(2)'); const r = a.$('viewPlan.map((x, i) => x.m > 0 && wpZiele(i, 2).length ? i : -1).filter(i => i >= 0)'); await a.zug(r[0], r[1]); if (a.$('mvAsk')) a.w.mvDo(false); const k = [...wtD(a).querySelectorAll('.wksum button')].find(q => /wpOpDel/.test(q.getAttribute('onclick'))); eq(k.textContent, 'Remove'); ok(/^moved from \w{3}$/.test(wtD(a).querySelector('#fx-wkt .dbadges b').textContent), 'englisches Etikett');
  } finally { wtBreitZu(a); } a.noErrors();
});

test('Ziehen: ruhig halten am Rand scrollt nicht und tauscht nicht, erst eine echte Bewegung', async () => {
  const a = await wtApp(['R', 'R', 'B60', 'R', 'L240', 'R', 'R']), H = a.w.document.documentElement; H.classList.add('sa-wrap'); a.f.style.height = '560px'; await wtBreit(a); const sc = a.$('scEl()'), v = wtJ(a);
  try {
    sc.scrollTop = 0; const nav = () => wtD(a).querySelector('.bnav').getBoundingClientRect().top; a.f.style.height = Math.round(560 - (nav() - wtMitte(a, 2).y - 15)) + 'px'; await wtBreit(a); sc.scrollTop = 0; const u = nav(), p = wtMitte(a, 2), s0 = sc.scrollTop; ok(p.y > u - 40 && p.y < u, `Zeile am unteren Rand: ${p.y} / ${u}`);
    wtEv(a, 'pointerdown', wtZ(a)[2], p); await a.tick(420); ok(wtZ(a)[2].classList.contains('wt-zieh'), 'gehoben'); wtEv(a, 'pointermove', wtZ(a)[2], {x:p.x, y:p.y + 3}); await a.tick(150); eq(sc.scrollTop, s0, 'kein Scrollen'); wtEv(a, 'pointerup', wtZ(a)[2], {x:p.x, y:p.y + 3}); eq(wtJ(a), v, 'Plan unverändert'); eq(a.$('mvAsk'), null);
  } finally { H.classList.remove('sa-wrap'); a.f.style.height = ''; wtBreitZu(a); } a.noErrors();
});

/* ---------- Teil 3: Pendelzeile ---------- */
const WT_P = {commuter:true, commute:[false, true, false, true, false, false, false], commuteMin:30};
const wtPz = a => [...wtD(a).querySelectorAll('.wt-com .wt-cb')], wtAn = a => wtPz(a).map(b => (b.getAttribute('aria-pressed') === 'true' ? 'an' : 'aus') + (b.disabled ? '!' : '')), wtOkGo = a => { if (a.$('wpPend')) a.w.wpGo(false); };

test('Pendelzeile: umschalten hin und zurück in dieser, der nächsten und der Startwoche; Tageszeile zeigt es sofort, Auswahl, Details und Fokus bleiben', async () => {
  for (const [w, o] of [[1, {}], [2, {}], [1, {now:at(2026, 11, 3)}]]) { const nm = o.now ? 'Startwoche' : 'Woche ' + w, a = await boot(o); makePlan(a, WT_D(WT_P)); a.$('closeGoal()'); a.page('week'); if (w > 1) a.$(`goWeek(${w})`);
    const i = [4, 3, 2].find(k => (b => b && !b.disabled && b.getAttribute('aria-pressed') === 'false')(a.pend(k))); ok(i, nm + ': Tag zum Einschalten: ' + wtAn(a)); const sel = i === 4 ? 6 : 5; a.det(sel); const v = wtJ(a), vor = a.$(`JSON.stringify([viewPlan[${i}].t, viewPlan[${i}].n, viewPlan[${i}].m])`), z0 = wtZ(a)[i].innerHTML;
    const tipp = () => { a.pend(i).focus(); a.pend(i).click(); if (a.$('wpPend')) { wpDKn(a, a.pend(i).getAttribute('aria-pressed') === 'true' ? 'Trotzdem nicht pendeln' : 'Trotzdem pendeln').click(); } };
    tipp(); eq(a.pend(i).getAttribute('aria-pressed'), 'true', nm + ': an'); ok(a.$(`viewPlan[${i}].t === 'com' || !!viewPlan[${i}].parts`) && wtZ(a)[i].innerHTML !== z0, nm + ': Tageszeile geändert'); wtIst1(a, sel, nm + ': Auswahl bleibt'); ok(wtOffenDet(a), nm + ': Details offen'); eq(wtD(a).activeElement, a.pend(i), nm + ': Fokus');
    tipp(); eq(a.pend(i).getAttribute('aria-pressed'), 'false', nm + ': aus'); ok(a.$(`viewPlan[${i}].t !== 'com' && !viewPlan[${i}].parts`)); wtIst1(a, sel, nm); ok(wtOffenDet(a), nm); if (JSON.parse(vor)[2]) eq(a.$(`JSON.stringify([viewPlan[${i}].t, viewPlan[${i}].n, viewPlan[${i}].m])`), vor, nm + ': Tag wie vorher'); if (w > 1 || o.now) eq(wtJ(a), v, nm + ': alles wie vorher'); a.noErrors(); }
});

test('Pendelzeile: vergangen, erledigt, gesperrt, krank, Fitness-Check, Eventtag und Urlaub sind gesperrt und zeigen den Zustand; ohne umschaltbaren Tag, ohne Pendler und in vergangenen Wochen keine Zeile', async () => {
  const a = await wtApp(['B60', 'B60', 'B60', 'R', 'SST', 'R', 'L240'], WT_P); a.$('S.plan[1] = splitComDay(S.p, S.plan[1], 1); S.plan[3] = splitComDay(S.p, {...S.plan[0]}, 3); save(); render()'); eq(wtAn(a), ['aus!', 'an!', 'aus', 'an', 'aus'], 'heute Mittwoch');
  const v = wtJ(a); wtPz(a)[1].click(); eq(wtJ(a), v, 'gesperrt: Tippen ändert nichts'); const mit = (c, k, soll, nm) => { const z = a.$('JSON.stringify([S.plan, S.done, S.blocked])'); a.$(c + '; save(); render()'); eq(wtAn(a)[k], soll, nm); a.$(`[S.plan, S.done, S.blocked] = ${z}; save(); render()`); };
  mit('S.done = {3:true}', 3, 'an!', 'erledigt'); mit('S.blocked = {4:true}; S.plan[4] = {...REST, blocked:true}', 4, 'aus!', 'gesperrt'); mit("S.plan[4] = {...REST, feel:'sick'}", 4, 'aus!', 'krank'); mit("S.plan[4] = {...REST, vac:true}", 4, 'aus!', 'Urlaub'); mit('S.plan[4] = TESTX(S.p)', 4, 'aus!', 'Fitness-Check'); mit("S.plan[4] = D('race', 'Eventtag: Test', 240, 60, 80, '', 'x', 'y')", 4, 'aus!', 'Eventtag');
  a.$('S.done = {2:true, 3:true, 4:true}; save(); render()'); eq(wtPz(a).length, 0, 'nichts umschaltbar: keine Zeile'); a.$('S.done = {}; save(); goWeek(2)'); eq(wtPz(a).length, 5, 'nächste Woche'); a.$('wpOff(2, 1); if (wpPend) wpGo(false)'); eq(wtAn(a)[1], 'aus!', 'nächste Woche gesperrt');
  a.setNow(at(2026, 11, 18)); a.$('render(); goWeek(1)'); eq(a.$('vw'), 1); eq(wtPz(a).length, 0, 'vergangene Woche'); a.noErrors();
  const b = await wtApp(WT_W); for (const w of [1, 2]) { b.$(`goWeek(${w})`); ok(!wtD(b).querySelector('.wt-com') && !/[Pp]endeln/.test(b.text()), 'ohne Pendler, Woche ' + w); } b.noErrors();
});

test('Pendelzeile: Rückfrage bei Hinweisen, Abbrechen ändert nichts, „Trotzdem pendeln“ mit Rückgängig', async () => {
  const a = await wtApp(['SST', 'B60', 'B60', 'B60', 'R', 'B60', 'L240'], {...WT_P, commute:[false, false, false, false, false, false, false]}), v = wtJ(a); a.pend(4).focus(); a.pend(4).click(); ok(/^Freitag: Pendeln einschalten\?/.test(wpDlg(a)) && /letzte Ruhetag/.test(wpDlg(a)), wpDlg(a)); eq(wtJ(a), v, 'noch nichts geändert');
  wpDKn(a, 'Abbrechen').click(); eq([wpDlg(a), wtJ(a)], ['', v], 'abgebrochen'); eq(wtD(a).activeElement, a.pend(4), 'Fokus zurück auf dem Knopf'); a.pend(4).click(); wpDKn(a, 'Trotzdem pendeln').click(); eq(wtAn(a)[4], 'an'); eq(wtD(a).querySelector('.wp-undo .ubar-t').textContent, 'Freitag: Pendeln eingeschaltet'); const b = await wtZurueck(a); eq(wtJ(b), v, 'Rückgängig'); b.noErrors();
});

test('Pendelzeile: bei 375 pt in einer Zeile mit Tippflächen ab 44 pt, zwischen Tagen und Legende, Zustand auch ohne Farbe; löst kein Ziehen aus; auch englisch; nur hier, nicht in den Details', async () => {
  const a = await wtApp(['R', 'B60', 'B60', 'B60', 'SST', 'R', 'L240'], WT_P); a.$('[1, 3].forEach(i => { S.plan[i] = splitComDay(S.p, S.plan[i], i); }); save()');
  try { for (const en of [false, true]) { if (en) await a.en(); a.w.__iMiss = new Map(); a.page('week'); await wtBreit(a); const R = wtPz(a).map(b => b.getBoundingClientRect()), l = wtD(a).querySelector('.wt-com-l'), L = l.getBoundingClientRect(); eq(R.length, 5);
    R.forEach((r, k) => { ok(r.width >= 44 && r.height >= 44, `${k}: ${r.width}×${r.height}`); near(r.top, R[0].top, .5, 'eine Zeile'); ok(r.right <= 360 && (!k || r.left >= R[k - 1].right - .5), 'passt'); }); ok(L.right <= R[0].left && Math.abs((L.top + L.bottom) / 2 - (R[0].top + R[0].bottom) / 2) < 3, 'Beschriftung daneben');
    ok(wtZ(a)[6].getBoundingClientRect().bottom <= R[0].top && R[0].bottom <= wtD(a).querySelector('.wt-leg').getBoundingClientRect().top, 'zwischen Tagen und Legende'); eq(wtPz(a).map(b => !!b.querySelector('svg')), [false, true, false, true, false], 'Haken nur bei an');
    eq([l.textContent, wtPz(a)[1].querySelector('.sr-only').textContent, wtPz(a)[1].querySelector('.wt-cp').textContent, wtD(a).querySelector('.wt-com').getAttribute('aria-label')], en ? ['Commute', 'Tuesday: commute', 'Tue', 'Commute'] : ['Pendeln', 'Dienstag: Pendeln', 'Di', 'Pendeln']); if (en) eq([...a.w.__iMiss.keys()].filter(k => /endel/.test(k)), [], 'alles übersetzt'); }
    const p = (r => ({x:r.left + 20, y:r.top + 20}))(wtPz(a)[2].getBoundingClientRect()); wtEv(a, 'pointerdown', wtPz(a)[2], p); await a.tick(420); wtRein(a); wtEv(a, 'pointerup', wtPz(a)[2], p);
    for (const i of [2, 3, 5]) ok(![...a.det(i).querySelectorAll('button, details.dadj summary')].some(b => /commut/i.test(b.textContent)), 'nicht in den Details ' + i);
  } finally { wtBreitZu(a); } a.noErrors();
});
