/* F70: Wochenseite – Navy-Fläche mit sieben Tageszeilen (#fx-wkd) im selben Maßstab, darunter eine Tageskarte (#fx-wkt).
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

/* Prüft jeden gezeichneten Block aller Tage gegen Dauer und % FTP; liefert die beiden Maßstäbe der Woche */
function wtMass(a, msg){
  const P = a.$('viewPlan'), T = Math.max(150, ...P.map(x => x.m || 0)) * 60; let py = null, n = 0; const F = a.$('wkBlocks');
  wtZ(a).forEach((r, i) => {
    const g = r.querySelector('.wt-pf'), bl = F(P[i]); if (!bl.length) { ok(!g, `${msg}: Tag ${i} ohne Profil`); return; }
    const W = g.getBoundingClientRect(), S = [...g.querySelectorAll('svg > *')]; eq(S.length, bl.length, `${msg}: Tag ${i} ein Element je Block`); let t = 0;
    const sv = g.querySelector('svg').getBoundingClientRect();
    bl.forEach((b, k) => {
      const q = S[k].getBoundingClientRect(), nm = `${msg}: ${P[i].n}, Block ${k + 1}`;
      near(q.left - W.left, t / T * W.width, .15, nm + ' Beginn'); near(q.width, b.d / T * W.width, .15, nm + ' Breite nur nach Dauer');
      const h = Math.max(b.a, b.b), s = q.height / h; if (py == null) py = s; near(q.height, h * py, .15, nm + ' Höhe nur nach % FTP');
      near(q.bottom, sv.bottom, .1, nm + ' beginnt bei 0 %'); t += b.d; n++;
    });
    near(S[S.length - 1].getBoundingClientRect().right - W.left, P[i].m * 60 / T * W.width, .3, `${msg}: ${P[i].n} endet nach ${P[i].m} Min.`);
  });
  ok(n > 0, msg + ': Blöcke geprüft'); return {py, n};
}

test('Maßstab: Breite nur nach Dauer, Höhe nur nach % FTP, für alle Tage gleich – auch VO2max 4×4, 30/15 und Long Ride bei 375 pt', async () => {
  const a = await wtApp(WT_W); wtRuhig(a); a.page('week'); await wtBreit(a);
  try {
    const m = wtMass(a, 'Woche'); ok(m.n > 90, '30/15 einzeln gezeichnet: ' + m.n + ' Blöcke');
    const w = wtZ(a).map(r => { const s = r.querySelectorAll('.wt-pf svg > *'); return s.length ? s[s.length - 1].getBoundingClientRect().right - r.querySelector('.wt-pf').getBoundingClientRect().left : 0; });
    near(w[2] / w[5], 60 / 240, .005, '60 Min. ist ein Viertel von 240 Min.');
    /* nur kurze Einheiten: Achse bleibt bei 150 Min., eine Stunde füllt nie die Zeile */
    a.$(`S.plan = ${JSON.stringify(['R', 'B60', 'R', 'B60', 'R', 'SST', 'R'].map(k => WT_U[k]))}; render()`); wtMass(a, 'kurze Woche');
    const g = wtZ(a)[1].querySelector('.wt-pf'); near(g.querySelector('svg > *').getBoundingClientRect().width / g.getBoundingClientRect().width, .4, .005, '60 von 150 Min.');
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
      a.$('viewPlan').forEach((x, i) => { const T = Math.max(150, ...a.$('viewPlan').map(q => q.m || 0)), z = [...wtZ(a)[i].querySelectorAll('.wt-tr')].map(e => parseFloat(e.style.left)); if (!x.parts) return eq(z, [], 'keine Trennung'); tr++; eq(z.length, x.parts.length - 1, 'Trennung je Teil'); near(z[0], x.parts[0].m / T * 100, .02, 'Trennung am Ende des Hinwegs'); }); }
    eq(tr > 0, !!d.commuter, 'Pendeltage geprüft'); a.noErrors();
  }
});

test('Türkise Linie: gefahrene Zeit im selben Maßstab, höchstens volle Breite; nur bei Fahrt mit Legende', async () => {
  const a = await wtApp(WT_W); ok(!wtD(a).querySelector('.wt-ist') && !/türkise Linie/.test(a.text()), 'ohne Fahrt keine Linie und keine Legende');
  a.$('S.done = {0:false, 1:true}; save(); render()'); ok(!wtD(a).querySelector('.wt-ist'), 'Haken allein zeichnet keine Linie');
  a.$('S.actual = {1:{sec:5400, tss:80}, 2:{sec:999999, tss:300}}; save(); render()'); const L = wtZ(a).map(r => { const e = r.querySelector('.wt-ist'); return e ? parseFloat(e.style.width) : null; });
  near(L[1], 90 / 240 * 100, .02, '90 von 240 Min.'); eq(L[2], 100, 'gekappt'); eq(L.filter(v => v != null).length, 2); ok(/türkise Linie: gefahren/.test(a.text()), 'Legende'); a.noErrors();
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
        if (cur && x.m) ok(hat(`tick(${i})`), `${nm} Tag ${i}: als erledigt markieren`);
        if (cur && i >= a.$('todayIdx()')) ok(hat(`toggleBlock(${i})`), `${nm} Tag ${i}: Tag nicht möglich`);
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

test('Ziehen: data-day nur an verschiebbaren Tagen; langes Drücken und Ziehen auf eine andere Zeile öffnet das Verschieben', async () => {
  const a = await wtApp(WT_W); const dd = () => wtZ(a).map(r => r.dataset.day); eq(dd(), ['', '', '2', '', '4', '5', '6'], 'ab heute, nur Einheiten'); a.$('S.done = {2:true}; render()'); eq(dd()[2], '', 'erledigt: fest'); a.$('S.done = {}; render()');
  eq(wtD(a).querySelectorAll('#fx-wkt [data-day]').length, 0, 'nur die Zeilen tragen data-day');
  a.$('goWeek(3)'); eq(dd(), a.$("viewPlan.map((x, i) => x.m > 0 && !mvLocked(x) ? String(i) : '')"), 'kommende Woche'); a.$('goWeek(1)');
  await wtBreit(a);
  try {
    wtZ(a)[4].scrollIntoView({block:'center'}); const mitte = i => { const r = wtZ(a)[i].getBoundingClientRect(); return {x:r.left + r.width / 2, y:r.top + r.height / 2}; };
    const ev = (t, el, p) => el.dispatchEvent(new a.w.PointerEvent(t, {bubbles:true, cancelable:true, clientX:p.x, clientY:p.y, pointerId:1}));
    /* kurzer Tipp verschiebt nichts */
    let p = mitte(4), q = mitte(5); ok(wtD(a).elementFromPoint(q.x, q.y).closest('[data-day="5"]'), 'Zeile Samstag im Bild'); ev('pointerdown', wtZ(a)[4], p); ev('pointerup', wtZ(a)[4], p); eq(a.$('mvAsk'), null, 'Tippen ist kein Ziehen');
    ev('pointerdown', wtZ(a)[4], p); await a.tick(650); ev('pointermove', wtZ(a)[4], q); ok(/3px/.test(wtZ(a)[5].style.boxShadow), 'Zielzeile markiert'); q = mitte(5); ev('pointermove', wtZ(a)[4], q); ev('pointerup', wtZ(a)[5], q);
    eq(a.$('mvAsk && [mvAsk.i, mvAsk.j, mvAsk.step]'), [4, 5, 'occ'], 'Freitag auf Samstag, Rückfrage „belegt“'); ok(/Tauschen/.test(wtD(a).querySelector('.exov').textContent), 'Dialog'); a.w.mvClose();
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
  for (const [k, x] of Object.entries(U)) for (const [n, q] of [['voll', {}], ['mini', {mode:'mini'}], ['klein', {mode:'mini', h:20, T:18000}], ['ohne', {noSum:true, T:14400}], ['ist', {act:{b:60, p:Array.from({length:50}, (_, i) => 150 + i)}}]]) { const s = id(a.w.wkSvg(x, q)); o[k + '-' + n] = s ? h(s) : ''; }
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
  b.page('week'); ok(/Einheiten aus dem Plan, ohne Zusatzfahrten/.test(b.text()), 'laufende Woche: Hinweis'); b.setNow(at(2026, 11, 18)); b.$('render()'); b.page('week'); b.$('goWeek(1)');
  const H = wtD(b).querySelector('#fx-wkd').innerText.replace(/\s+/g, ' '); ok(/^Alle Fahrten der Woche, mit Zusatzfahrten/.test(H), H.slice(0, 60)); ok(H.includes(`${b.$(`hgH(${Math.round(S[0] / 60)})`)} von `) && H.includes(`${Math.round(S[1])} von ~`), 'beide Fahrten gezählt: ' + H.slice(0, 120)); b.noErrors();
});

test('Reihenfolge auf der Seite: Fläche, Tageskarte mit Zusatzfahrten des Tages, Wochenbilanz, „Woche planen“, Details zur Woche', async () => {
  const a = await wbApp(); const D = wtD(a), S = ['#fx-wkd', '#fx-wkt', '#fx-imp', '#fx-wp', 'details.wksum'].map(s => { const e = D.querySelector('#app ' + s); ok(e, s); return e; }); for (let i = 1; i < S.length; i++) ok(S[i - 1].compareDocumentPosition(S[i]) & 4, 'Reihenfolge ' + i);
  const b = await boot({now:at(2026, 11, 12)}); makePlan(b, WT_D()); b.$(`S.p.start = '2026-11-09'; S.wk = 1; S.plan = ${JSON.stringify(WT_W.map(k => WT_U[k]))}; S.done = {}; S.p.exe = {}; S.p.exeP = {}; S.p.extra = {}; S.man = []; cheerShow = null; save()`);
  mfImp(b, mfRideR(mfT(17, 0, 9), [[2400, 140, 118]], 'Feierabendrunde'), 'Feierabendrunde'); b.$("mfAfterImport(['2026-11-09'])"); b.page('week'); ok(/Zusätzliche Fahrt/.test(wtZ(b)[0].textContent), 'Kennzeichen an der Zeile Montag'); ok(!/Feierabendrunde/.test(b.text()), 'nicht beim gewählten Donnerstag');
  b.tag(0); const K = wtD(b).getElementById('fx-wkt'); ok(/Feierabendrunde/.test(K.textContent), 'Zusatzfahrt direkt unter der Tageskarte'); a.noErrors(); b.noErrors();
});

test('Englisch: alle Tage der laufenden, kommenden und vergangenen Woche ohne fehlende Übersetzung und ohne deutsche Texte in Fläche und Karte', async () => {
  const a = await wtApp(WT_W, {commuter:true, commute:[false, true, false, false, false, false, false], commuteMin:30, strN:2}); a.$("S.done = {1:true}; S.actual = {1:{sec:4000, tss:70}}; S.plan[4] = {...S.plan[4], cut:true}; S.blocked = {}; save()"); a.w.__iMiss = new Map(); await a.en();
  const DE = /Woche|Tage|geplant|gefahren|Fahrt|Breite|Höhe|Farbe|erledigt|Ruhetag|Radfrei|Heute|Kraft|Mobilität|Übungen|Angepasst|Std\.|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Zuordnung/;
  const seh = []; const alle = nm => { for (let i = 0; i < 7; i++) { a.tag(i); const h = wtD(a).getElementById('fx-wkd'), m = DE.exec(h.textContent); seh.push(h.textContent, wtD(a).querySelector('#fx-wkt > .panel > button').textContent); ok(!m, `${nm} Tag ${i}: deutsch in der Fläche: ${m && m[0]}`); ok(wtD(a).querySelector('#wt-l').getAttribute('aria-label') === 'Days of the week', 'aria-label'); const k = DE.exec(wtD(a).querySelector('#fx-wkt > .panel > button').textContent); ok(!k, `${nm} Tag ${i}: deutsch im Kopf der Karte: ${k && k[0]}`); } };
  a.page('week'); let t = a.text(); ok(/Width: duration · Height: % FTP · Colour: zone · turquoise line: ridden/.test(t.replace(/\s+/g, ' ')), 'Legende'); ok(/Planned sessions, without extra rides/.test(t) && /\d:\d\d of \d+:\d\d h/.test(t), t.slice(0, 300)); wtD(a).querySelector('#fx-wkt .wt-det').click(); alle('laufend'); a.$('goWeek(2)'); alle('kommend');
  a.setNow(at(2026, 11, 26)); a.$('render()'); a.page('week'); a.$('goWeek(1)'); alle('vergangen'); eq([...a.w.__iMiss.values()].filter(m => seh.some(x => x.includes(m))), [], 'fehlende Übersetzungen in Fläche und Kopf der Karte'); a.noErrors();
});

test('375 pt: Zeilen und „Details“ mindestens 44 pt, nichts ragt heraus, Name bleibt lesbar; hell und dunkel; Vorlesetext der Zeile', async () => {
  const a = await wtApp(WT_W, {strN:2}); a.$("S.done = {1:true}; S.actual = {1:{sec:4000, tss:70}}; S.plan[5] = {...S.plan[5], n:'Long Ride mit gesteigerter zweiter Hälfte', adapted:true, orig:S.plan[5]}; save()");
  try { for (const th of ['light', 'dark']) { a.$(`S.theme = '${th}'; save(); render()`); a.page('week'); await wtBreit(a); const D = wtD(a);
    ok(D.documentElement.scrollWidth <= 375, th + ': kein seitliches Scrollen ' + D.documentElement.scrollWidth); wtZ(a).forEach((r, i) => { const b = r.getBoundingClientRect(); ok(b.height >= 44, `${th} Zeile ${i}: ${b.height}`); ok(b.left >= 0 && b.right <= 375.5 && r.scrollWidth <= r.clientWidth + 1, `${th} Zeile ${i} passt`); const n = r.querySelector('.wt-nm'); ok(n.clientWidth >= Math.min(60, n.scrollWidth), `${th} Zeile ${i}: Name lesbar`); });
    ok(D.querySelector('#fx-wkt .wt-det').getBoundingClientRect().height >= 44, th + ': Details'); } } finally { wtBreitZu(a); }
  const v = wtZ(a)[1].cloneNode(true); v.querySelectorAll('[aria-hidden=true]').forEach(e => e.remove()); eq(v.textContent.replace(/\s+/g, ' ').trim().startsWith('Dienstag: Sweet Spot 3×12, erledigt'), true, 'Vorlesetext: ' + v.textContent); ok(/, 1:11 Std\.$/.test(v.textContent.trim()), 'Dauer vorgelesen: ' + v.textContent);
  ok(/Mittwoch, Heute: /.test((() => { const q = wtZ(a)[2].cloneNode(true); q.querySelectorAll('[aria-hidden=true]').forEach(e => e.remove()); return q.textContent; })()), 'Heute vorgelesen'); a.noErrors();
});

test('Hinweis „Wusstest du schon?“ (wotag) und Suche führen zur Woche mit Fokus auf dem gewählten Tag', async () => {
  const a = await wtApp(WT_W); const t = a.$("DYK.find(x => x[0] === 'wotag')"); ok(t && /selben Maßstab/.test(t[1]), 'Hinweis'); a.page(null); a.$(`dykGo(${JSON.stringify(t[3])})`); await a.tick(200); eq(a.$('pg'), 'week'); ok(wtD(a).activeElement === wtZ(a)[2], 'Fokus auf heute'); ok(wtD(a).querySelector('#fx-wkd.dyk-hit'), 'Fläche markiert');
  ok(a.$('SR_T.wotag'), 'in der Suche'); a.noErrors();
});
