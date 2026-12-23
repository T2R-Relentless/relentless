/* F39 (18b): Persönlicher Coach ohne Server, feste Bausteine (claude/coach-bausteine.md) */
R.file = 'coach';
const coThu = at(2026, 11, 12);
const coDat = d => ({goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false], ...d});
async function coApp(c, d){
  const a = await boot({now:coThu}); makePlan(a, coDat(d || {}));
  a.$(`S.coach = ${JSON.stringify({on:true, name:'Alex', ton:'kumpel', ...(c || {})})}; S.plan[3] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}; save()`);
  return a;
}
/* Paket der App, mit Änderungen (mod: Funktionstext pk => {…}), Regel und Bericht */
const coRun = (a, mod) => JSON.parse(a.$(`(() => { const pk = coPack(); (${mod || '() => {}'})(pk); const r = coRule(pk); return JSON.stringify({pk:{...pk, _i:undefined}, r, rep:coReport(pk, r)}); })()`));
const coTxt = rep => [rep.insight, rep.einheit, rep.spruch].join(' ');
/* Pakete mit auffälligen Werten (TZ-1): Fitness 57, vor 28 Tagen 43, Frische −13, morgen −4, am Event +17 */
const coF = (fr, mo, ev) => `pk.form = {fitness:57, fitnessVor28Tagen:43, fitnessVor56Tagen:39, ermuedung:70, frische:${fr}, frischeMorgen:${mo}, formAmEvent:${ev}}; pk.plan.formAmEvent = ${ev};`;
const CO_SC = {
  normal:`pk => { pk.datentage = 160; ${coF(-13, -4, 17)} pk.plan.eventInTagen = 38; }`,
  r5:`pk => { pk.datentage = 160; ${coF(-13, -4, 17)} pk.plan.eventInTagen = 38; pk.befinden = 'tired'; pk._i.xAd = true; }`,
  ohneEv:`pk => { pk.datentage = 160; ${coF(3, 6, 17)} pk.plan.eventInTagen = null; pk.plan.eventArt = null; }`,
  r9:`pk => { pk.datentage = 160; ${coF(-7, -4, 17)} pk.plan.eventInTagen = 38; pk.befinden = 'tired'; pk.wetter = {tempC:4, tmax:5, gefuehlt:2, regenProzent:70, nass:true, wind:'mäßig', boeen:30, gewitter:false, wxVon:17, wxBis:19, src:'api'}; }`,
  r3:`pk => { pk.datentage = 160; ${coF(-13, -4, 17)} pk.plan.eventInTagen = 38; pk.wetter = {tempC:12, tmax:13, gefuehlt:11, regenProzent:40, nass:false, wind:'stark', boeen:72, gewitter:false, wxVon:17, wxBis:19, src:'api'}; pk._i.wxOk = true; }`,
  r8:`pk => { pk.datentage = 160; ${coF(-13, -4, 17)} pk.plan.eventInTagen = 38; pk.wetter = {tempC:31, tmax:31, gefuehlt:30, regenProzent:5, nass:false, wind:'schwach', boeen:20, gewitter:false, wxVon:17, wxBis:19, src:'api'}; pk._i.wxOk = true; }`,
  r4a:`pk => { pk.datentage = 160; ${coF(-13, -4, 17)} pk.plan.eventInTagen = 38; pk.morgen = {n:1, k:['hr']}; }`,
  r4b:`pk => { pk.datentage = 160; ${coF(-13, -4, 17)} pk.plan.eventInTagen = 38; pk.morgen = {n:2, k:['hr', 'sleep']}; }`,
  r6:`pk => { pk.datentage = 160; ${coF(-33, -29, 17)} pk.plan.eventInTagen = 38; }`,
  r7:`pk => { pk.datentage = 160; ${coF(-13, -4, 17)} pk.plan.eventInTagen = 38; pk._i.yd = {...pk._i.yd, hard:'extra'}; }`,
  neu3:`pk => { pk.datentage = 3; pk.form = null; pk.plan.eventInTagen = 87; }`,
  neu20:`pk => { pk.datentage = 20; ${coF(-13, -4, 17)} pk.plan.eventInTagen = 60; pk.zeit = {stdDieseWoche:3.5, stdLetzteWoche:6}; }`,
  neu40:`pk => { pk.datentage = 40; ${coF(5, 8, 17)} pk.plan.eventInTagen = 60; pk.zeit = {stdDieseWoche:3.5, stdLetzteWoche:6}; }`,
  ruhetag:`pk => { pk.datentage = 164; ${coF(-13, -4, 17)} pk.plan.eventInTagen = 34; pk.einheit = null; pk.tagesart = 'ruhetag'; pk.naechste = {titel:'Grundlage Z2', dauerMin:90}; }`
};
const coAllowed = pk => { const s = new Set(['24', '00']); const add = v => { if (v != null && v !== '') String(v).split(/[^\d,.]+/).filter(Boolean).forEach(x => { s.add(x); s.add(x.replace('.', ',')); s.add(x.replace(',', '.')); }); };
  [pk.plan.eventInTagen, pk.plan.woche, pk.plan.wochenGesamt, pk.datentage, pk.einheit && pk.einheit.dauerMin, pk.naechste && pk.naechste.dauerMin, pk.erfuellung && pk.erfuellung.letzte7Tage].forEach(add);
  if (pk.einheit && pk.einheit.iv) { add(pk.einheit.iv.reps); add(pk.einheit.iv.work); add(pk.einheit.iv.rest); add(pk.einheit.iv.sets); add(Math.max(30, Math.min(60, pk.einheit.dauerMin))); }
  if (pk.einheit) { add(pk.einheit.titel); add(Math.max(30, Math.min(60, pk.einheit.dauerMin))); } if (pk.naechste) add(pk.naechste.titel);
  if (pk.wetter) ['tempC', 'tmax', 'regenProzent', 'boeen', 'wxVon', 'wxBis'].forEach(k => add(pk.wetter[k]));
  if (pk.zeit) { add(pk.zeit.stdDieseWoche); add(pk.zeit.stdLetzteWoche); } return s; };
const coNums = t => (t.match(/[−+-]?\d+(?:[.,]\d+)?/g) || []);

/* F73: Schriftzug im Kopf der Karte ('' = keine Karte); der Name steht auch in Hinweisen, deshalb nicht im ganzen Seitentext suchen */
const coKopf = a => a.$("(document.querySelector('#fx-cocard .co-name') || {textContent:''}).textContent");
test('Coach standardmäßig an, auch bei älterem Zustand ohne S.coach; aus nur nach Ausschalten', async () => {
  const a = await boot({now:coThu}); makePlan(a, coDat({}));
  a.$('delete S.coach; save()'); a.page(null); ok(/^Coach Caden$/.test(coKopf(a)), 'ohne S.coach: Karte (standardmäßig an)'); eq(a.$('coOn()'), true);
  a.$("S.coach = {on:false, name:'Alex'}; save()"); ok(/Heute/.test(a.page(null)) && !coKopf(a), 'ausgeschaltet: keine Karte');
  a.w.coSet('on', true); a.page(null); ok(/^Coach Caden$/.test(coKopf(a)), 'eingeschaltet: Karte'); eq(a.$('S.coach.ton'), 'kumpel', 'Standardton');
  a.noErrors();
});

test('Alte Sicherung ohne S.coach lädt, Coach ist an; ausgeschaltet bleibt aus; mit Coach bleibt er erhalten', async () => {
  const a = await boot({now:coThu}); makePlan(a, coDat({})); a.$('delete S.coach; save()');
  const raw = JSON.parse(a.store()[a.$('K')]);
  const b = await boot({now:coThu, store:a.store()}); b.page(null); eq(b.$('coOn()'), true); ok(/^Coach Caden$/.test(coKopf(b))); b.noErrors();
  b.w.coSet('on', false); const e = await boot({now:coThu, store:b.store()}); eq(e.$('coOn()'), false, 'ausgeschaltet bleibt nach Neustart aus'); e.page(null); eq(coKopf(e), '', 'keine Karte'); e.noErrors();
  ok(raw && raw.p && raw.coach === undefined, 'Zustand ohne coach');
  const o = a.w.bkParse(JSON.stringify({app:'relentless', v:4, state:raw, plans:[]})); ok(o && o.state && !o.state.coach, 'Sicherung v4 ohne coach ist gültig');
  const c = await coApp({name:'Kim'}); const d = await boot({now:coThu, store:c.store()}); eq(d.$('S.coach.name'), 'Kim', 'Coach-Einstellungen überstehen den Neustart'); d.page(null); ok(/^Coach Caden$/.test(coKopf(d))); d.noErrors();
});

test('Einstellungen: Schalter, Vorname, Ton; Hinweis springt zum Schalter', async () => {
  const a = await boot({now:coThu}); makePlan(a, coDat({}));
  let t = a.page('settings'); ok(/Coach Caden/.test(t) && /Aus/.test(t), 'Zeile in den Einstellungen');
  t = a.page('set-coach'); ok(/Coach auf Heute zeigen/.test(t) && /Kumpel mit trockenem Humor/.test(t) && /Klare Ansage/.test(t) && /Sachlicher Trainer/.test(t));
  ok(a.w.document.getElementById('coOn'), 'Schalter mit Anker #coOn');
  a.w.coSet('name', ' Al<ex> 1 '); eq(a.$('S.coach.name'), 'Alex', 'Vorname gesäubert'); a.w.coSet('ton', 'sachlich'); eq(a.$('S.coach.ton'), 'sachlich'); a.w.coSet('ton', 'quatsch'); eq(a.$('S.coach.ton'), 'sachlich');
  eq(a.$('DYK_AT.coach'), ['set-coach', 'fx-coach', '#coOn']); ok(a.$("DYK.some(x => x[0] === 'coach' && /dykSet\\('settings','coach'\\)/.test(x[3]))"), 'DYK mit Anker');
  a.w.dykSet('settings', 'coach'); eq(a.$('pg'), 'set-coach'); a.noErrors();
});

test('Wortzahl 60–80, ruhiger Modus 30–60, alle Töne, Deutsch und Englisch', async () => {
  const a = await coApp(); const bad = [];
  for (const lg of ['de', 'en']) { a.$(`S.lang = '${lg}'`); if (lg === 'en') await a.w.i18nLoad();
    for (const ton of ['kumpel', 'antreiber', 'sachlich']) { a.$(`S.coach.ton = '${ton}'`);
      for (const [k, mod] of Object.entries(CO_SC)) { const {rep} = coRun(a, mod); if (rep.words < 60 || rep.words > 80) bad.push(`${lg}/${ton}/${k}: ${rep.words} Wörter: ${coTxt(rep)}`); } } }
  ok(!bad.length, bad.slice(0, 4).join('\n'));
  a.$("S.lang = 'de'; S.coach.ton = 'kumpel'"); a.$("feelDay(3, 'sick')"); const k = coRun(a); eq(k.r.id, 'R0k'); ok(k.rep.words >= 30 && k.rep.words <= 60, 'krank: ' + k.rep.words); a.noErrors();
});

test('Keine Form- und Fitnesszahlen, keine Fachwörter, Zahlen nur aus dem Paket (TZ-1 bis TZ-3)', async () => {
  const a = await coApp(); const bad = [];
  for (const lg of ['de', 'en']) { a.$(`S.lang = '${lg}'`); if (lg === 'en') await a.w.i18nLoad();
    for (const ton of ['kumpel', 'antreiber', 'sachlich']) { a.$(`S.coach.ton = '${ton}'`);
      for (const [k, mod] of Object.entries(CO_SC)) { const {pk, rep} = coRun(a, mod), t = coTxt(rep), al = coAllowed(pk);
        ['57', '43', '13', '−13', '-13', '+17', 'minus', '−4'].forEach(z => { if (new RegExp('(^|[^\\d])' + z.replace('+', '\\+') + '(?![\\d])').test(t)) bad.push(`${lg}/${ton}/${k}: „${z}“`); });
        coNums(t).forEach(z => { if (!al.has(z.replace(/^[−+-]/, ''))) bad.push(`${lg}/${ton}/${k}: Zahl ${z} nicht im Paket: ${t}`); });
        if ((t.match(/%/g) || []).length !== (t.match(/\d+ % (Regen|chance|rain)/g) || []).length) bad.push(`${lg}/${ton}/${k}: % ohne Regenrisiko: ${t}`);
        if (/\b(TSB|CTL|ATL|TSS|Punkte|points|Formwert|Fitnesswert|FTP)\b/.test(t)) bad.push(`${lg}/${ton}/${k}: Fachwort`); } } }
  ok(!bad.length, bad.slice(0, 5).join('\n')); a.noErrors();
});

test('Verbotene Wörter (§5) in allen Bausteinen, Fehlalarm-Liste', async () => {
  const a = await coApp(), hit = a.w.coBanHits, bad = [];
  eq(hit('Deine Grundfitness hält, alternativ kannst du dich nach Ruhe sehnen. Der Plan wird älter nicht.', 'de'), [], 'hält, alternativ, sehnen: kein Fehlalarm');
  eq(hit('Hold the line, the moment is fine, fatigue stays manageable.', 'en'), [], 'hold, moment, fatigue: kein Fehlalarm');
  eq(hit('Grundlagenkilometer, Körner sparen, Kette rechts, Rakete, Maschine, Granate, Kaffeemühle, Windschatten', 'de'), [], 'Szenewörter: kein Fehlalarm');
  eq(hit('base miles, save your matches, big ring, rocket, machine, legend, sit on a wheel', 'en'), [], 'Szene (EN): kein Fehlalarm');
  ok(hit('Für dein Alter gut', 'de').length && hit('Das Gewicht sinkt', 'de').length && hit('better than others', 'en').length, 'Treffer werden erkannt');
  for (const lg of ['de', 'en']) { a.$(`S.lang = '${lg}'`); if (lg === 'en') await a.w.i18nLoad();
    for (const ton of ['kumpel', 'antreiber', 'sachlich']) { a.$(`S.coach.ton = '${ton}'`);
      for (const [k, mod] of Object.entries(CO_SC)) { const {r, rep} = coRun(a, mod), press = /^(R(3|4|6|7|8|9|10)|R5$)/.test(r.id);
        const h1 = hit(rep.insight + ' ' + rep.einheit, lg, {press}), h2 = hit(rep.spruch, lg, {spruch:true, press});
        if (h1.length || h2.length) bad.push(`${lg}/${ton}/${k}: ${[...h1, ...h2].join(', ')}`); } } }
  /* alle Sprüche und alle Varianten der Form- und Trend-Tabellen */
  const T = a.$('CO_TXT'), walk = (v, sp) => { if (Array.isArray(v) && v.length >= 2 && typeof v[0] === 'string' && typeof v[1] === 'string') { [['de', v[0].replace(/\{[Aa]nr\}/g, 'Granate')], ['en', v[1].replace(/\{[Aa]nr\}/g, 'legend')]].forEach(([l, x]) => { const h = hit(x, l, sp ? {spruch:true} : {}); if (h.length) bad.push(x + ': ' + h); }); return; } if (v && typeof v === 'object') Object.values(v).forEach(y => walk(y, sp)); };
  walk(T.sp, true); ['fs', 'ft', 'fs2', 'fs5', 'fs5s', 'fog', 'mo', 'evf', 'zeit', 'rtIn', 'rt0', 'neu', 'luecke', 'ev', 'ziel', 'e0', 'e0n', 'r3', 'r3ev', 'r4a', 'r4aK', 'r4aT', 'r4b', 'r4c', 'r6', 'r7', 'r7p', 'r8', 'r8T', 'r9', 'r10a', 'r10b', 'rt', 'rtKraft', 'frage', 'teaser', 'r9d'].forEach(k => walk(T[k], false));
  /* fester R0-Text: Gesundheitswörter erlaubt (§5), sonst dieselbe Liste */
  [['de', T.erkNeu[0]], ['en', T.erkNeu[1]]].forEach(([l, x]) => { const h = hit(x, l, {health:true}); if (h.length) bad.push(x + ': ' + h); });
  ok(!bad.length, bad.slice(0, 5).join('\n')); a.noErrors();
});

test('Ruhiger Modus: kein Spruch, keine Leistungszahlen, für alle Töne gleich', async () => {
  for (const [nm, act] of [['krank', "feelDay(3, 'sick')"], ['erkältet', "feelDay(3, 'neck')"], ['verletzt', "feelDay(3, 'inj')"]]) {
    const a = await coApp(); a.$(act); const L = [];
    for (const ton of ['kumpel', 'antreiber', 'sachlich']) { a.$(`S.coach.ton = '${ton}'`); const {r, rep} = coRun(a, CO_SC.normal); ok(r.calm, nm + ': ruhig'); eq(rep.spruch, '', nm + ': kein Spruch'); L.push(rep.insight + rep.einheit);
      ok(!/\d/.test(coTxt(rep).replace(/24 Stunden/g, '')), nm + ': keine Zahlen: ' + coTxt(rep)); ok(!/trotzdem|dranbleiben|aufholen|verlieren|Rückstand/.test(coTxt(rep)), nm + ': kein Druck'); }
    ok(L[0] === L[1] && L[1] === L[2], nm + ': alle Töne gleich');
    ok(!/Neu formulieren/.test(a.page(null)), nm + ': kein „Neu formulieren“'); a.noErrors();
  }
  const b = await coApp(); const {r, rep} = coRun(b, `pk => { pk.datentage = 160; pk._i.gap = {g:9, L:'2026-11-02'}; }`); eq(r.id, 'R1'); ok(/seit 9 Tagen/.test(rep.insight) && !rep.spruch, 'Pause: Tage erlaubt, kein Spruch');
  const c = coRun(b, `pk => { pk.datentage = 160; pk._i.ovl = ['a', 'b']; }`); eq(c.r.id, 'R2'); eq(c.rep.spruch, ''); ok(/Erholungswoche/.test(c.rep.einheit)); b.noErrors();
});

test('Neulingsstufen und Entscheidung C (Tag 27/28/41/42, 83/84, 125/126)', async () => {
  const a = await coApp(), at0 = (dt, fr, extra) => coRun(a, `pk => { pk.datentage = ${dt}; ${coF(fr, fr, 17)} pk.plan.eventInTagen = 60; pk.zeit = {stdDieseWoche:3, stdLetzteWoche:5}; ${extra || ''} }`).rep.insight;
  ok(/nach den ersten Wochen besser sagen\. Hör bis dahin/.test(at0(27, 0)), 'Tag 27: fester Satz ohne Stufe');
  ok(/erste Einschätzung/.test(at0(28, 0)) && /erste Einschätzung/.test(at0(41, 0)) && !/erste Einschätzung/.test(at0(42, 0)), 'Anhang FS-2 nur Tag 28–41');
  ok(/Die letzten Tage waren fordernd/.test(at0(83, -15)) && !/Die letzten Tage waren fordernd/.test(at0(84, -15)), 'müde erst ab Tag 84 (FS-5 davor)');
  ok(!/Grundfitness/.test(at0(125, 0)) && /Stunden/.test(at0(125, 0)), 'Tag 125: Stunden statt Trend'); ok(/Grundfitness/.test(at0(126, 0)), 'Tag 126: Trend');
  ok(/vier Wochen Fahrten/.test(at0(3, 0)), 'Tag 0–6: Neuling-Satz');
  ok(/zu wenige Einträge/.test(at0(160, 0, 'pk._i.lucke = true;')) && !/Grundfitness/.test(at0(160, 0, 'pk._i.lucke = true;')), 'Datenlücke: kein Form- und Fitness-Satz');
  eq(coRun(a, `pk => { pk.datentage = 83; ${coF(-33, -30, 5)} }`).r.id === 'R6', false, 'R6 nicht vor Tag 84');
  eq(coRun(a, `pk => { pk.datentage = 84; ${coF(-33, -30, 5)} }`).r.id, 'R6', 'R6 ab Tag 84');
  ok(!/deutlich/.test(coRun(a, `pk => { pk.datentage = 160; ${coF(0, 0, 5)} pk._i.noData = true; }`).rep.insight), 'ohne Watt und Puls nie „deutlich“');
  a.noErrors();
});

test('Stufengrenzen nach der App (TZ-4) und Variantenwechsel (TZ-6)', async () => {
  const a = await coApp(), fs = a.$('coFS'), ft = a.$('coFT');
  eq([fs(25.01), fs(25), fs(10), fs(10.01), fs(-10), fs(-9.99), fs(-25), fs(-24.99), fs(-25.01)], [5, 4, 3, 4, 2, 3, 1, 2, 1]);
  eq([ft(6), ft(5.9), ft(3), ft(2.9), ft(-2.9), ft(-3)], ['pp', 'p', 'p', '0', '0', 'm']);
  const r1 = coRun(a, CO_SC.normal).rep; a.$('coCommit(coPack(), coRule(coPack()), ' + JSON.stringify(r1) + ')');
  a.setNow(at(2026, 11, 13)); a.$('S.plan[4] = {...S.plan[3]}; save()'); const r2 = coRun(a, CO_SC.normal).rep;
  ok(r1.used.ft && r2.used.ft && r1.used.ft.i !== r2.used.ft.i, 'Folgetag: andere Trend-Variante'); ok(r1.used.fs && r2.used.fs && r1.used.fs.i !== r2.used.fs.i, 'Folgetag: andere Form-Variante');
  a.noErrors();
});

test('Vorrang: erste zutreffende Regel gewinnt, R5a zuletzt, Ruhetag und Eventtag eingeschränkt', async () => {
  const a = await coApp(), id = mod => coRun(a, mod).r.id;
  eq(id(`pk => { pk._i.gap = {g:9}; pk._i.ill = {lv:'sick'}; }`), 'R0k');
  eq(id(`pk => { pk.datentage = 160; pk._i.gap = {g:9}; pk._i.ovl = ['a', 'b']; }`), 'R1');
  eq(id(CO_SC.r3.replace('pk._i.wxOk = true;', 'pk._i.wxOk = true; pk.wetter.tmax = 31; pk.morgen = {n:1, k:[\'hr\']};')), 'R3', 'Gewitter/Sturm vor Hitze und Morgenwerten');
  eq(id(CO_SC.r4b), 'R4b'); eq(id(CO_SC.r4a), 'R4a'); eq(id(CO_SC.r8), 'R8'); eq(id(CO_SC.r7), 'R7'); eq(id(CO_SC.r9), 'R9');
  eq(id(`pk => { pk.datentage = 160; }`), 'R5a', 'ohne Befinden: Frage');
  eq(id(`pk => { pk.datentage = 160; pk.einheit = null; pk.morgen = {n:2, k:['hr', 'sleep']}; pk.wetter = {boeen:80, src:'api'}; pk._i.wxOk = true; }`), 'RT', 'Ruhetag: nur R0–R2');
  eq(id(`pk => { pk.datentage = 160; pk._i.evDay = true; pk.einheit.eventTag = true; pk.morgen = {n:2, k:['hr', 'sleep']}; }`), 'EV', 'Eventtag: keine Tauschvorschläge');
  const ev = coRun(a, CO_SC.r3.replace('pk._i.wxOk = true;', 'pk._i.wxOk = true; pk._i.evDay = true;')); eq(ev.r.id, 'R3'); eq(ev.r.kn, null, 'R3 am Eventtag ohne Knopf'); ok(/Veranstalter/.test(ev.rep.einheit));
  eq(id(CO_SC.r3.replace('pk._i.wxOk = true;', 'pk._i.wxOk = false;')) === 'R3', false, 'alte Vorhersage: kein R3');
  a.noErrors();
});

test('Ein Vorschlag pro Tag; Knopf → Schnappschuss → Rückgängig stellt den Plan exakt wieder her', async () => {
  const a = await coApp(); a.$("coDataDays = () => 160; S.mo = {}; for (let k = 8; k <= 20; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58, sleep:'bad'}; bkUndo = null; save()");
  const pk = coRun(a); eq(pk.r.id, 'R4b', 'zwei Morgenwerte → locker statt hart'); ok(/Heute locker statt hart/.test(a.page(null)) && /Plan so lassen/.test(a.text()), 'Knopf und „Plan so lassen“');
  ok(!/Erholung vielleicht noch nicht komplett/.test(a.text()), 'Karte „Morgenwerte“ ausgeblendet (Entscheidung D)');
  const before = a.$('JSON.stringify(S.plan)'); a.w.coTake('easy'); await a.tick(30);
  ok(a.$('JSON.stringify(S.plan)') !== before, 'Plan geändert'); eq(a.$('S.plan[3].n'), 'Locker statt hart'); ok(a.$('!!bkUndo') && /Vom Coach vorgeschlagen/.test(a.$('bkUndo.why')), 'Schnappschuss mit Herkunft Coach');
  ok(/Rückgängig/.test(a.$('bkUndoBar()')), 'Leiste „Rückgängig“');
  a.w.coTake('mv'); ok(!a.$('mvAsk'), 'zweiter Vorschlag am selben Tag wird nicht ausgeführt'); ok(!/Auf einen anderen Tag legen/.test(a.page(null)), 'kein neuer Planknopf');
  const v = await a.$('bkGet(bkUndo.k)'); a.w.bkWriteRaw(v); const b = await boot({now:coThu, store:a.store()}); eq(b.$('JSON.stringify(S.plan)'), before, 'Plan exakt wiederhergestellt'); a.noErrors(); b.noErrors();
});

test('Coach-Vorschlag „etwas leichter“ zählt nicht als Müdigkeit (B3); veralteter Knopf ändert nichts (V2)', async () => {
  const a = await coApp(); a.$("coDataDays = () => 160; S.mo = {}; for (let k = 8; k <= 20; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58}; save()");
  eq(coRun(a).r.id, 'R4a'); a.w.coTake('light'); eq(a.$('S.plan[3].feel'), 'tired'); eq(a.$('S.plan[3].coSrc'), 1, 'Herkunft Coach');
  a.$("[0, 1, 2].forEach(i => { S.plan[i] = {...S.plan[i], feel:'tired'}; })"); ok(!a.$('ovlSignals()').some(t => /müde oder platt/.test(t)), 'drei Befinden-Tage + Coach-Tag: kein Zeichen');
  a.$('delete S.plan[3].coSrc'); ok(a.$('ovlSignals()').some(t => /müde oder platt/.test(t)), 'ohne Herkunft Coach: Zeichen');
  const b = await coApp(); b.$('bkUndo = null'); const p0 = b.$('JSON.stringify(S.plan)'); b.w.coTake('easy'); eq(b.$('JSON.stringify(S.plan)'), p0, 'Regel passt nicht: keine Änderung'); ok(!b.$('bkUndo'), 'kein Schnappschuss'); ok(/nicht mehr aktuell/.test(b.$('coMsg')));
  a.noErrors(); b.noErrors();
});

test('Verschieben aus dem Coach: nie „beide an einem Tag“ (V4)', async () => {
  const a = await coApp(); a.$("S.plan[4] = {...D('base', 'Grundlage Z2', 60, 56, 70, '90 U/min', 'x', 'y')}; mvAskGo(3); mvAsk.co = 1; mvPickDay(3, 4)");
  ok(a.$("mvAsk.step === 'occ'"), 'Zieltag belegt'); const h = a.$('mvModal()'); ok(/Tauschen/.test(h) && !/Beide an diesem Tag/.test(h), 'nur Tauschen'); a.w.mvMode('both'); ok(a.$('mvAsk') && a.$('mvAsk.mode') !== 'both', '„beide“ gesperrt');
  a.$('mvClose(); mvAskGo(3); mvPickDay(3, 4)'); ok(/Beide an diesem Tag/.test(a.$('mvModal()')), 'ohne Coach weiter wählbar'); a.noErrors();
});

test('Schmerzen oder verletzt: Ruhetag, Coach ruhig bis „Heute geht es wieder“, danach erste Fahrt locker', async () => {
  const a = await coApp(); a.page(null); a.$('heroTab = null; feelOpen = 3'); ok(/Schmerzen oder verletzt/.test(a.$('feelBox(3)')), 'Stufe in der Auswahl');
  a.$("feelDay(3, 'inj')"); eq(a.$('S.plan[3].n'), 'Ruhetag (Schmerzen)'); eq(a.$('S.plan[3].m'), 0); eq(a.$('S.coach.inj.last'), a.$('iso(0)'));
  ok(/Wieder schmerzfrei: Originaleinheit zurück/.test(a.$('feelBox(3)'))); let x = coRun(a); eq(x.r.id, 'R0v'); ok(/heute Schmerzen oder eine Verletzung/.test(x.rep.insight) && !x.rep.spruch);
  ok(/Heute geht es wieder/.test(a.page(null)), 'Knopf „Heute geht es wieder“');
  a.setNow(at(2026, 11, 13)); x = coRun(a); eq(x.r.id, 'R0v', 'Folgetag weiter ruhig'); ok(/gestern Schmerzen/.test(x.rep.insight)); ok(/Heute Ruhetag/.test(a.page(null)), 'Folgetag: „Heute Ruhetag“ (Plan nicht automatisch geändert)');
  a.$("S.plan[4] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}; save()");
  a.setNow(coThu); a.w.coTake('ok'); ok(coRun(a).r.id !== 'R0v', '„Heute geht es wieder“ beendet den ruhigen Modus am selben Tag'); a.setNow(at(2026, 11, 13)); x = coRun(a); eq(x.r.id, 'VL4', 'nach „geht wieder“: erste Fahrt locker'); ok(/Erste Fahrt nach Schmerzen/.test(x.rep.einheit)); eq(x.r.kn, 'easy');
  a.setNow(at(2026, 11, 28)); a.$("S.coach.inj = {last:'2026-11-12'}"); ok(coRun(a).r.id !== 'R0v', 'nach 14 Tagen nicht mehr ruhig');
  a.noErrors();
});

test('Wetter: Böen und Gewitter aus der Vorhersage im Trainingsfenster (W-2, W-3)', async () => {
  const a = await coApp(); const d = a.$('iso(0)');
  a.$(`S.wx = {lat:48, lon:11, name:'X'}; S.wxH = 17; const t = [], T = [], P = [], Rr = [], W = [], C = [], G = []; for (let h = 0; h < 24; h++) { t.push('${d}T' + String(h).padStart(2, '0') + ':00'); T.push(12); P.push(10); Rr.push(0); W.push(10); C.push(h === 19 ? 95 : 2); G.push(h === 19 ? 64 : 30); } S.wxData = {at:Date.now(), lat:48, lon:11, t, T, P, R:Rr, W, C, G}; save()`);
  let w = a.$('wxDay(iso(0), 3, S.plan[3])'); eq(w.gust, 64, 'Böe der Stunde nach dem Start zählt'); eq(w.storm, true, 'Gewitter eine Stunde nach dem Fenster');
  a.$('S.wxData.C[19] = 2; S.wxData.G[19] = 30; S.wxData.G[17] = 90'); w = a.$('wxDay(iso(0), 3, S.plan[3])'); eq(w.gust, 30, 'Böe vor dem Start zählt nicht'); eq(w.storm, false);
  a.$('S.wxData.G[18] = 61'); const x = coRun(a, `pk => { pk.datentage = 160; }`); eq(x.r.id, 'R3'); ok(/Böen bis 61 km\/h zwischen 17 und 19 Uhr/.test(x.rep.einheit), x.rep.einheit);
  a.$('S.wxData.at = Date.now() - 4 * 36e5'); ok(coRun(a, `pk => { pk.datentage = 160; }`).r.id !== 'R3', 'Vorhersage älter als 3 Std.: kein R3');
  ok(/weather_code,wind_gusts_10m/.test(a.$('wxFetch.toString()')), 'Abfrage um Code und Böen ergänzt'); a.noErrors();
});

test('Doppelte Karten: Überlastung und Hitze nur im Coach (Entscheidung D)', async () => {
  const a = await coApp(); a.$("S.ovlSeen = null; ovlSignals = () => ['a', 'b']; coDataDays = () => 160");
  let t = a.page(null); ok(/Mehrere Zeichen deuten/.test(t) && !/Viel Belastung, wenig Erholung/.test(t), 'nur der Coach zeigt die Erholungswoche (F51: Kernsatz der Karte)');
  a.$('S.coach.on = false'); ok(/Viel Belastung, wenig Erholung/.test(a.page(null)), 'Coach aus: Karte wie bisher'); a.noErrors();
});

test('Kein „Neu formulieren“ mehr, Englisch ohne fehlende Übersetzungen der Karte', async () => {
  const a = await coApp(); a.$("coDataDays = () => 160");
  ok(!/Neu formulieren/.test(a.page(null)) && a.$("typeof coAlt") === 'undefined', 'Knopf entfernt');
  a.w.__iMiss = new Map(); await a.en(); a.page(null); const t = a.w.document.getElementById('fx-cocard').innerText; ok(/coach caden/i.test(t), 'Kopf auf Englisch: ' + t); ok(!/Grundfitness|Woche \d|Minuten|Heute/.test(t), 'Bericht auf Englisch: ' + t);
  const miss = [...a.w.__iMiss.keys()].filter(k => /Coach|Plan so lassen|Heute|formulieren|Wie fühlst/.test(k)); eq(miss, [], 'keine fehlenden Übersetzungen');
  a.page('set-coach'); const m2 = [...a.w.__iMiss.keys()].filter(k => /Coach|Ton|Vorname|Kumpel|Antreiber|Trainer/.test(k)); eq(m2, [], 'Einstellungen übersetzt'); a.noErrors();
});

/* ---------- Korrekturrunde 1 (Fachabnahme, Code- und Design-Prüfung) ---------- */
test('Verletzt erneut nach „Heute geht es wieder“: wieder ruhig; „Wieder schmerzfrei“ setzt „geht wieder“; Zusatzfahrt und Check gesperrt', async () => {
  const a = await coApp(); a.$("feelDay(3, 'inj')"); a.w.coTake('ok'); ok(coRun(a).r.id !== 'R0v', 'nach „geht wieder“ nicht ruhig');
  a.$("undo(3); feelDay(3, 'inj')"); eq(coRun(a).r.id, 'R0v', 'neuer Eintrag: wieder ruhiger Modus'); eq(a.$('S.coach.inj.ok'), undefined, '„geht wieder“ zurückgesetzt');
  a.$('undo(3)'); eq(a.$('S.coach.inj.ok'), a.$('iso(0)'), '„Wieder schmerzfrei“ zählt als „geht wieder“');
  a.$("S.plan[3] = {...S.plan[3], feel:'inj'}"); eq(a.$('rdExtraOk(S.p, S.wk, S.plan, 4)'), false, 'keine Zusatzfahrt nach Schmerzen'); eq(a.$('hkTestOk(S.p)'), false, 'kein Check-Vorschlag');
  a.noErrors();
});

test('R10b: nicht im Tapering, nicht vor langer Einheit, freier Tag nur mit Zeit; R9 und R8 nur mit aktueller Vorhersage', async () => {
  const a = await coApp(), yd = "pk._i.yd = {miss:true, missHard:true, sameWeek:true, m:60, titel:'Sweet Spot 3×12'};";
  a.$("mvCheck = () => ({warns:[]}); S.p.avail[3] = true; S.p.perDay = false");
  eq(coRun(a, `pk => { pk.datentage = 160; pk.einheit = null; ${yd} }`).r.id, 'R10b', 'freier Tag mit Zeit');
  eq(coRun(a, `pk => { pk.datentage = 160; pk.einheit = null; pk._i.taper = true; ${yd} }`).r.id, 'RT', 'Tapering: kein R10b');
  a.$('S.p.avail[3] = false'); eq(coRun(a, `pk => { pk.datentage = 160; pk.einheit = null; ${yd} }`).r.id, 'RT', 'Tag ohne Zeit: kein R10b'); a.$('S.p.avail[3] = true');
  a.$("S.plan[3] = {...D('base', 'Grundlage Z2', 180, 56, 70, '90 U/min', 'x', 'y')}"); ok(coRun(a, `pk => { pk.datentage = 160; pk.befinden = 'tired'; ${yd} }`).r.id !== 'R10b', 'lange Einheit heute: kein R10b');
  ok(coRun(a, `pk => { pk.datentage = 160; pk.wetter = {gefuehlt:1, nass:true, src:'man'}; }`).r.id !== 'R9', 'eigenes Wetter: kein R9');
  ok(coRun(a, CO_SC.r8.replace('pk._i.wxOk = true;', 'pk._i.wxOk = false;')).r.id !== 'R8', 'alte Vorhersage: kein R8');
  ok(/angenehmere Wahl/.test(coRun(a, CO_SC.r9.replace('regenProzent:70', 'regenProzent:10')).rep.einheit), 'R9 ohne Regen: eigener Satz');
  a.noErrors();
});

test('Erkältung von gestern, heute nicht angepasst: Ersatztext und „An Erkältung anpassen“ mit einem Schnappschuss', async () => {
  const a = await coApp(); a.setNow(at(2026, 11, 11)); a.$("feelDay(2, 'neck'); S.plan[3] = {...D('base', 'Grundlage Z2', 90, 56, 70, '90 U/min', 'x', 'y')}"); a.setNow(coThu); a.$('bkUndo = null; window.__n = 0; const _bp = bkPre; bkPre = w => { if (!bkMute) window.__n++; return _bp(w); }');
  const x = coRun(a); eq(x.r.id, 'R0e'); eq(x.r.kn, 'neck'); ok(/locker und kürzer/.test(x.rep.einheit) && !x.rep.spruch);
  /* F51: statt der Knöpfe „An Erkältung anpassen“ und „Verstanden“ eine Frage mit drei Kacheln; „Noch angeschlagen“ zeigt erst den Vorschlag */
  const cc = () => a.$("document.getElementById('fx-cocard').innerText"); a.page(null); let t = cc(); ok(/Wie geht es dir heute\?/.test(t) && /Wieder gesund/.test(t) && /Noch an\u00ad?geschlagen/.test(t) && /Noch krank/.test(t) && !/An Erkältung anpassen|Verstanden/.test(t), 'Frage mit drei Kacheln: ' + t);
  a.w.coIllTip('ack'); t = cc(); ok(/Vorschlag:/.test(t) && /Übernehmen/.test(t) && /Plan so lassen/.test(t) && !/Doch nicht/.test(t), 'Vorschlag mit Übernehmen und Plan so lassen: ' + t); eq(a.$('S.plan[3].feel') || null, null, 'vor „Übernehmen“ nichts geändert');
  a.w.coIllErk('ja'); eq(a.$('S.plan[3].feel'), 'neck'); eq(a.$('window.__n'), 1, 'genau ein Schnappschuss'); ok(/Vom Coach vorgeschlagen: An Erkältung anpassen/.test(a.$('bkUndo.why')));
  ok(/Der Plan ist schon angepasst/.test(coRun(a).rep.einheit), 'danach der normale C-ERK-Text'); a.noErrors();
});

test('Sprüche: Varianten je Lage, keiner zweimal in 7 Tagen, Fitness-Check und Eventtag mit eigener Lage', async () => {
  const a = await coApp(), T = a.$('CO_TXT');
  ['vor', 'wetter', 'rt', 'neu', 'verp', 'erf', 'hart', 'locker', 'check', 'event'].forEach(k => ['k', 'a', 's'].forEach(t => ok(T.sp[k] && T.sp[k][t] && T.sp[k][t].length >= (['wetter', 'verp', 'erf'].includes(k) ? 2 : ['check', 'event'].includes(k) ? 1 : 3), `${k}/${t}`)));
  const seen = []; for (let d = 0; d < 3; d++) { a.setNow(at(2026, 11, 12 + d)); a.$(`S.plan[${3 + d}] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}`);
    const r = coRun(a, `pk => { pk.datentage = 160; pk.befinden = 'tired'; pk._i.xAd = false; pk._i.yd = {}; }`); a.$(`coCommit(coPack(), ${JSON.stringify(r.r)}, ${JSON.stringify(r.rep)})`); seen.push(r.rep.spruch); }
  eq(new Set(seen).size, 3, 'drei harte Tage, drei verschiedene Sprüche: ' + seen.join(' | ')); ok(seen.every(s => T.sp.hart.k.some(v => v[0] === s)), 'nie „locker“ an harten Tagen');
  const ck = coRun(a, `pk => { pk.datentage = 160; pk.einheit.test = true; pk.befinden = 'tired'; pk._i.yd = {}; }`).rep.spruch; ok(T.sp.check.k.some(v => v[0] === ck), 'Fitness-Check: S-CHECK');
  a.noErrors();
});

test('Kein Lückenfüller bei erster Fahrt nach Schmerzen, kein Morgen-Satz vor Tag 84 bei „müde“, Titel in Anführung', async () => {
  const a = await coApp(); const v = coRun(a, `pk => { pk.datentage = 160; pk._i.ill = {...pk._i.ill, injOk:'x'}; }`); eq(v.r.id, 'VL4'); ok(!/Morgen/.test(v.rep.einheit), 'VL-4 ohne „Morgen …“');
  ok(!/frischer|erholst/.test(coRun(a, `pk => { pk.datentage = 60; ${coF(-15, -5, 5)} pk.einheit = null; pk.naechste = {titel:'Grundlage Z2', dauerMin:90}; }`).rep.insight), 'kein Morgen-Satz neben FS-5');
  ok(/Heute „Sweet Spot“: 3 × 12 Minuten/.test(coRun(a, CO_SC.normal).rep.einheit), 'Titel in Anführung'); a.noErrors();
});

test('Prüfung: Verschieben verbraucht den Vorschlag erst beim Ausführen, Karten nur bei fertigem Bericht ausgeblendet, VO2-Rückrechnung nicht parallel', async () => {
  const a = await coApp(); a.$("coRule = pk => ({id:'R8', kn:'mv', calm:false}); S.plan[4] = {...D('base', 'Grundlage Z2', 60, 56, 70, '90 U/min', 'x', 'y')}");
  a.w.coTake('mv'); eq(a.$('mvAsk.co'), 'mv'); a.w.mvClose(); ok(!(a.$('S.coach.act')), 'Abbrechen: Vorschlag nicht verbraucht');
  a.w.coTake('mv'); a.w.mvPickDay(3, 4); a.w.mvMode('swap'); if (a.$('mvAsk')) a.w.mvDo(false); eq(a.$('S.coach.act.k'), 'mv', 'Ausführen: verbraucht'); ok(/Vom Coach vorgeschlagen/.test(a.$('bkUndo.why')));
  const b = await coApp(); b.$("S.ovlSeen = null; ovlSignals = () => ['a', 'b']; coDataDays = () => 160; coReport = () => { throw new Error('x'); }");
  ok(/Viel Belastung, wenig Erholung/.test(b.page(null)), 'Bericht scheitert: Karte bleibt'); b.$('window.__errs.length = 0');
  b.$('vo2rFill = {run:1}; mmFill = null'); await b.w.mmFillGo(); ok(!(b.$('mmFill') && b.$('mmFill.run')), 'Bestwerte warten auf die VO2-Rückrechnung');
  const t0 = Date.now(); await b.w.vo2rNap(5000, {stop:1}); ok(Date.now() - t0 < 1000, 'Abbrechen wirkt sofort'); a.noErrors();
});

test('Design: Rückgängig-Leiste unter der Kopfzeile frei, Titel „Coach Caden“, Häkchenfarbe, Symbol und englisches Datum', async () => {
  const a = await coApp(); a.$("bkPre('Vor dem Verschieben einer Einheit'); render()");
  const h = a.$('bkUndoBar()'); ok(/Vorheriger Stand gesichert\./.test(h) && /class="wp-undo ubar"/.test(h));
  const bar = a.w.document.querySelector('.ubars [role=status]'), br = a.w.document.querySelector('.brand'); ok(bar && br && bar.getBoundingClientRect().top >= br.getBoundingClientRect().bottom - 1, 'Leiste (F51 unten) überdeckt den Kopf nicht');
  eq(a.$("SET_T['set-coach']"), 'Coach Caden'); ok(/accent-color:var\(--teal\)/.test(a.w.document.documentElement.outerHTML));
  ok(a.$("WN_DATA[226].some(x => x.ic === 'coach' && x.go === 'set:set-coach')") && a.$('!!WN_IC.coach'));
  await a.en(); eq(a.$("mmDay('2026-11-09')"), '9 Nov 2026'); const kt = a.page('set-coach').split('\n').slice(0, 8).join(' '); ok(/coach caden/i.test(kt) && !/Persön|Einstellungen/.test(kt), 'Titel: ' + kt); a.noErrors();
});

/* ---------- Runde 2: Radsport-Sprüche mit Anrede (§6.9), Meldung bei laufender Nachberechnung ---------- */
/* Verlauf, in dem alle Sprüche ohne Anrede schon vorkamen: dann ist die erste freie Variante eine mit Anrede (sofern erlaubt) */
const coHistFull = a => a.$(`(() => { const L = []; Object.values(CO_TXT.sp).forEach(t => Object.values(t).forEach(vs => vs.forEach(v => { if (!/\{[Aa]nr\}/.test(v[0]) && !(v[2] && v[2].fix)) { L.push('X | OK | Spruch: ' + v[0].replace(/\{erf7\}/, '6 von 7')); L.push('X | OK | Spruch: ' + v[1].replace(/\{erf7\}/, '6 von 7')); } }))); S.coach.hist = L; S.coach.lv = {}; return L.length; })()`);
const coAnrW = /Rakete|Maschine|Granate|rocket|machine|legend/i;
test('Anrede (AN-1 bis AN-6): nur K/A, nur erlaubte Regeln, nie ruhig, nie in Vorschlag/verpasst, alle Sätze ohne verbotene Wörter', async () => {
  const a = await coApp(), bad = []; let hits = 0;
  for (const lg of ['de', 'en']) { a.$(`S.lang = '${lg}'`); if (lg === 'en') await a.w.i18nLoad();
    for (const ton of ['kumpel', 'antreiber', 'sachlich']) { a.$(`S.coach.ton = '${ton}'`);
      for (const [k, mod] of Object.entries(CO_SC)) { coHistFull(a); const {r, rep} = coRun(a, mod);
        if (coAnrW.test(rep.spruch)) { hits++; if (ton === 'sachlich' || r.calm || !['OK', 'RT', 'TP', 'EV', 'R5a', 'R9', 'R10a'].includes(r.id)) bad.push(`${lg}/${ton}/${k}/${r.id}: ${rep.spruch}`); }
        if (coAnrW.test(rep.insight + rep.einheit)) bad.push(`${lg}/${ton}/${k}: Anrede außerhalb des Spruchs`);
        if (rep.words < 60 || rep.words > 80) bad.push(`${lg}/${ton}/${k}: ${rep.words} Wörter`); } } }
  /* weitere Lagen (AN-6): erkältet, Pause, Überlastung, erste Fahrt nach Schmerzen, gestern verpasst (locker/hart), Check, Tapering, Kälte ohne Müdigkeit */
  a.$("mvCheck = () => ({warns:[]}); S.p.avail[3] = true; S.p.perDay = false");
  const MORE = {erk:`pk => { pk._i.ill = {lv:'neck'}; }`, pause:`pk => { pk.datentage = 160; pk._i.gap = {g:9}; }`, ueber:`pk => { pk.datentage = 160; pk._i.ovl = ['a', 'b']; }`,
    vl4:`pk => { pk.datentage = 160; pk._i.ill = {...pk._i.ill, injOk:'x'}; }`, r10a:`pk => { pk.datentage = 160; pk._i.yd = {miss:true, missHard:false, sameWeek:true}; }`,
    r10b:`pk => { pk.datentage = 160; pk.einheit = null; pk._i.yd = {miss:true, missHard:true, sameWeek:true, m:60, titel:'Sweet Spot 3×12'}; }`, check:`pk => { pk.datentage = 160; pk.einheit.test = true; }`,
    taper:`pk => { pk.datentage = 160; pk._i.taper = true; }`, kalt:CO_SC.r9.replace("pk.befinden = 'tired';", '')};
  const ids = {}, allow = ['OK', 'RT', 'TP', 'EV', 'R5a', 'R9', 'R10a'];
  for (const lg of ['de', 'en']) { a.$(`S.lang = '${lg}'`); for (const ton of ['kumpel', 'antreiber', 'sachlich']) { a.$(`S.coach.ton = '${ton}'`);
    for (const [k, mod] of Object.entries(MORE)) { coHistFull(a); const {r, rep} = coRun(a, mod); ids[k] = r.id; const has = coAnrW.test(rep.spruch);
      if (has && (ton === 'sachlich' || r.calm || !allow.includes(r.id))) bad.push(`${lg}/${ton}/${k}/${r.id}: ${rep.spruch}`);
      if (coAnrW.test(rep.insight + rep.einheit)) bad.push(`${lg}/${ton}/${k}: Anrede außerhalb des Spruchs`);
      if (k === 'kalt' && ton !== 'sachlich' && !has) bad.push(`${lg}/${ton}/kalt: erlaubte Anrede fehlt: ${rep.spruch}`);
      if (k === 'r10a' && has) bad.push(`${lg}/${ton}/r10a: Anrede in S-VERP`); } } }
  eq(ids, {erk:'R0e', pause:'R1', ueber:'R2', vl4:'VL4', r10a:'R10a', r10b:'R10b', check:'R5a', taper:'TP', kalt:'R9'}, 'Lagen erreicht');
  ok(hits > 0, 'Anrede kommt vor'); ok(!bad.length, bad.slice(0, 5).join('\n'));
  /* krank und verletzt: ruhig, nie Anrede */
  for (const f of ['sick', 'inj']) { const b = await coApp(); b.$(`feelDay(3, '${f}')`); coHistFull(b); ok(!coAnrW.test(coTxt(coRun(b).rep)), f + ': keine Anrede'); b.noErrors(); }
  a.noErrors();
});

test('Anrede: nie nach Müdigkeit in den letzten 3 Tagen, nie zwei Tage hintereinander, jedes Wort höchstens einmal in 7 Tagen, Wort entfernbar', async () => {
  const a = await coApp(); const mod = `pk => { pk.datentage = 160; ${coF(3, 6, 17)} pk.plan.eventInTagen = 38; }`;
  coHistFull(a); const r1 = coRun(a, mod).rep; ok(r1.anr && coAnrW.test(r1.spruch), 'ohne Hindernis: Anrede ' + r1.spruch);
  coHistFull(a); a.$("S.plan[1] = {...S.plan[1], feel:'tired'}"); ok(!coRun(a, mod).rep.anr, 'müde vor zwei Tagen: keine Anrede'); a.$('delete S.plan[1].feel');
  coHistFull(a); a.$("S.coach.hist.push('Mi | OK A:Rakete | Spruch: x')"); ok(!coRun(a, mod).rep.anr, 'gestern Anrede: heute keine');
  coHistFull(a); a.$("S.coach.hist.push('Mo | OK A:Rakete | Spruch: x', 'Di | OK A:Maschine | Spruch: y', 'Mi | OK | Spruch: z')"); eq(coRun(a, mod).rep.anr, 'Granate', 'nur das in 7 Tagen unbenutzte Wort');
  coHistFull(a); a.$("S.coach.hist.push('Mo | OK A:Rakete | Spruch: x', 'Di | OK A:Maschine | Spruch: y', 'Di | OK A:Granate | Spruch: y', 'Mi | OK | Spruch: z')"); ok(!coRun(a, mod).rep.anr, 'alle Wörter benutzt: keine Anrede');
  a.$("CO_ANR.de.splice(1, 1); CO_ANR.en.splice(1, 1)"); a.$("S.coach.ton = 'antreiber'");
  for (let d = 0; d < 3; d++) { coHistFull(a); const s = coRun(a, `pk => { pk.datentage = 160; ${coF(3, 6, 17)} pk.einheit = null; }`).rep.spruch; ok(!/Maschine/.test(s), 'entferntes Wort kommt nicht vor: ' + s); }
  a.noErrors();
});

test('Meldung, wenn Import oder Bestwerte-Nachrechnen auf die VO2max-Nachberechnung warten', async () => {
  const a = await coApp(); a.$('vo2rFill = {run:1}'); eq(a.$('vo2rBlock()'), true); ok(/Gerade läuft die VO2max-Nachberechnung/.test(a.$('vo2rWaitNote()')));
  a.$('mmFill = null'); await a.w.mmFillGo(); ok(/VO2max-Nachberechnung/.test(a.$('mmFillUi()')), 'Hinweis bei den Bestwerten');
  a.$("S.lang = 'en'"); ok(/VO2max recalculation is running/.test(a.$('vo2rWaitNote()')), 'englisch');
  a.$('vo2rFill.run = 0'); eq(a.$('vo2rWaitNote()'), '', 'danach weg'); a.noErrors();
});

/* ---------- Runde 3 ---------- */
test('SP-1: Spruch mit und ohne Anrede gilt als derselbe; nach angenommenem Vorschlag keine Befindensfrage; Schnappschuss nur bei Änderung', async () => {
  const a = await coApp(); a.$("S.coach.ton = 'antreiber'"); const T = a.$('CO_TXT');
  const rtA = T.sp.rt.a; a.$(`S.coach.hist = ${JSON.stringify([...rtA.slice(0, 3).map(v => 'Mo | RT | Spruch: ' + v[0]), 'Mi | RT A:Rakete | Spruch: Ruhetag, Rakete. Kein Bolzen, kein „nur mal kurz“ aufs Rad.'])}; S.coach.lv = {}`);
  const s = coRun(a, `pk => { pk.datentage = 160; pk.einheit = null; }`).rep.spruch; ok(!/^Ruhetag\. Kein Bolzen/.test(s), 'derselbe Spruch ohne Anrede zählt als Wiederholung: ' + s); eq(s, rtA.find(v => /Körner von heute/.test(v[0]))[0]);
  const b = await coApp(); b.$("coDataDays = () => 160; S.mo = {}; for (let k = 8; k <= 20; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58, sleep:'bad'}; save()");
  b.w.coTake('easy'); const x = coRun(b); ok(x.r.id !== 'R5a' && !/Wie fühlst du dich/.test(x.rep.einheit), 'keine Befindensfrage nach Annahme: ' + x.r.id);
  const c = await coApp(); c.$("bkUndo = null; coRule = pk => ({id:'R4b', kn:'easy', calm:false}); S.plan[3].adapted = true; save()"); c.w.coTake('easy'); await c.tick(30); ok(!c.$('bkUndo'), 'keine Änderung: kein Schnappschuss');
  c.$('delete S.plan[3].adapted; delete S.coach.act'); c.w.coTake('easy'); ok(c.$('!!bkUndo'), 'mit Änderung: Schnappschuss'); a.noErrors(); b.noErrors(); c.noErrors();
});

test('Englisch ohne gerade Anführungszeichen, Titel der Seite bei 320 pt nicht abgeschnitten, Abbrechen bei wartender Nachberechnung', async () => {
  const a = await coApp(), bad = [], walk = v => { if (Array.isArray(v) && typeof v[1] === 'string') { if (/"/.test(v[1])) bad.push(v[1]); return; } if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(a.$('CO_TXT')); eq(bad, [], 'keine geraden Anführungszeichen');
  a.page('set-coach'); a.f.style.width = '320px'; await a.tick(60); const tz = JSON.parse(a.$("JSON.stringify([...document.querySelectorAll('h1, h2')].filter(h => h.textContent.trim() === 'Coach Caden').map(h => [h.scrollWidth <= h.clientWidth + 1, (() => { const g = document.createRange(); g.selectNodeContents(h); return new Set([...g.getClientRects()].map(q => Math.round(q.top))).size; })()]))")); a.f.style.width = '';
  ok(tz.length === 1 && tz[0][0] && tz[0][1] <= 2, 'Titel bei 320 pt: ' + JSON.stringify(tz));
  a.$('vo2rFill = {run:1}; vo2rBlock()'); ok(/onclick="vo2rFillStop\(\)"/.test(a.$('vo2rWaitNote()')) && /min-height:44px/.test(a.$('vo2rWaitNote()')), 'Abbrechen-Knopf');
  ok(/vo2rWaitAt = 0/.test(a.$('vo2rFillGo.toString()')), 'Hinweis endet mit dem Lauf'); a.noErrors();
});

/* ---------- F50: gesund und fit melden, Puls-Hinweis (claude/f50-fachregeln.md) ---------- */
const coF50R = a => JSON.parse(a.$(`(() => { const pk = coPack(), r = coRule(pk), rep = coReport(pk, r); return JSON.stringify({id:r.id, kn:r.kn, kn2:r.kn2, kn3:r.kn3, fv:r.fv, plus:r.plus, st:r.st, hs:pk._i.hs, bef:pk.befinden, txt:[rep.insight, rep.einheit, rep.spruch].join(' '), w:rep.words}); })()`));
const coF50Sig = a => a.$('JSON.stringify(S.plan.map(x => [x.t, x.m, x.n]))');
/* Vergleichsfahrten der letzten 30 Tage (draußen, 4 gleichmäßige Abschnitte 150–195 W) und eine Fahrt am Tag n mit dev Schlägen mehr */
const coF50Vo2 = (dev, n, o) => `(() => { S.vo2r = {}; for (let k = 2; k <= 30; k += 3) { const j = ((k * 7) % 5) - 2; S.vo2r['r' + k] = {d:iso(-k), s:[150, 165, 180, 195].map((w, q) => w + ':' + (60 + w * .4 + j + (q % 2 ? 1 : -1))).join(',')}; }
  S.vo2r.cur = {d:iso(${n || 0}), s:[150, 165, 180, 190].map(w => w + ':' + (60 + w * .4 + ${dev})).join(','), ...${JSON.stringify(o || {})}}; save(); })()`;

test('F50: krank an Tag 0 und Tag +1, „Heute geht es wieder“ ab Tag +1, Plan bleibt, neue Meldung hebt auf', async () => {
  const z = await coApp(); z.$("feelDay(3, 'sick')"); let r = coF50R(z); eq(r.id, 'R0k'); eq(r.kn3, null, 'Tag 0: kein Knopf'); ok(/Heute zählt nur Erholung/.test(r.txt)); z.noErrors();
  const a = await coApp(); a.setNow(at(2026, 11, 11)); a.$("feelDay(todayIdx(), 'sick')"); a.setNow(coThu); a.page(null); const p0 = coF50Sig(a);
  r = coF50R(a); eq(r.id, 'R0k'); eq(r.kn3, 'well', 'Tag +1: Knopf'); ok(/Erholung nach Krankheit/.test(r.txt) && !/Heute zählt nur Erholung/.test(r.txt), 'Tag +1: passt zum Plan: ' + r.txt); ok(r.w >= 30 && r.w <= 60, 'Wörter ' + r.w);
  const card = a.$("document.getElementById('fx-cocard').innerText"); ok(/Wieder gesund/.test(card) && /Nur wenn du seit 24 Stunden fieberfrei bist/.test(card), 'Kachel „Wieder gesund“ mit Fieber-Zeile (F51)');
  a.$('bkUndo = null'); a.w.coTake('well'); eq(a.$('S.coach.well'), '2026-11-12'); eq(coF50Sig(a), p0, 'Plan unverändert'); ok(!a.$('bkUndo'), 'kein Schnappschuss');
  r = coF50R(a); eq(r.id, 'R0g'); eq(r.kn3, 'unwell'); ok(/Heute und morgen bleibt es trotzdem locker/.test(r.txt) && /Ab Samstag/.test(r.txt) && /Herzstolpern/.test(r.txt), r.txt); ok(r.w >= 30 && r.w <= 60, 'Wörter ' + r.w);
  ok(!a.$('coAt(iso(0)).x.feel') && a.$('coAt(iso(0)).x.m') <= 45, 'lockerer Tag bleibt');
  a.w.coTake('unwell'); ok(!a.$('S.coach.well'), 'Rückgängig'); eq(coF50R(a).id, 'R0k');
  a.w.coTake('well'); a.$("feelDay(todayIdx(), 'neck')"); ok(!a.$('S.coach.well'), 'neue Meldung hebt auf'); eq(coF50R(a).id, 'R0k');
  a.setNow(at(2026, 11, 13)); a.$("S.coach.well = '2026-11-11'; delete S.coach.act; save()"); a.page(null); eq(coF50R(a).id, 'R0e', 'Meldung nach der Gesundmeldung zählt');
  a.noErrors();
});

test('F50: erkältet ab Tag 0, Vorwoche (sickNext), Wunsch nach mehr bleibt gesperrt', async () => {
  const a = await coApp(); a.$("feelDay(todayIdx(), 'neck')"); let r = coF50R(a); eq(r.id, 'R0e'); eq(r.kn3, 'well');
  a.w.coTake('well'); r = coF50R(a); eq(r.id, 'R0g'); ok(/Fahr die ersten Minuten bewusst locker/.test(r.txt), r.txt);
  /* Sonntag krank, neue Woche: sickNext */
  const b = await boot({now:at(2026, 11, 15)}); makePlan(b, coDat({})); b.$("S.coach = {on:true, name:'Alex', ton:'kumpel'}; save()"); b.page(null); b.$("feelDay(todayIdx(), 'sick')");
  b.setNow(at(2026, 11, 16)); b.page(null); r = coF50R(b); eq(r.id, 'R0k'); eq(r.kn3, 'well', 'Montag nach Sonntag krank');
  b.w.coTake('well'); eq(coF50R(b).id, 'R0g', 'Gesundmeldung gilt auch für sickNext');
  ok(!b.$("coWuPruef({aktion:'verlaengern', tag:'diese:Mi', nach:'keiner', minuten:0, grund:''}).ok"), 'mehr Zeit kurz nach Krankheit gesperrt');
  a.noErrors(); b.noErrors();
});

test('F50: „Fit und motiviert“: eigene Stufe, Plan unverändert, Tag 0 krank nur Hinweis, Tag +1 gesund gemeldet', async () => {
  const a = await coApp(); a.$("heroTab = 'feel'"); a.page(null);
  ok(a.w.document.getElementById('feel-fit') && /Fit und motiviert/.test(a.$("document.querySelector('.feelb').innerText")), 'Stufe oben');
  const p0 = coF50Sig(a); a.$('bkUndo = null'); a.w.coFitMark(3);
  eq(coF50Sig(a), p0, 'Plan unverändert'); ok(!a.$('bkUndo') && !a.$('S.plan[3].feel'), 'kein Schnappschuss, kein Befinden'); eq(a.$('S.coach.fit'), '2026-11-12');
  let r = coF50R(a); eq(r.bef, 'fit'); ok(r.id !== 'R5a', 'keine Befindensfrage'); eq(r.fv, 'hard', 'harter Tag: wie geplant'); ok(/Gute Voraussetzung\. Fahr .+ genau nach Vorgabe/.test(r.txt), r.txt);
  a.w.coFitUndo(); ok(!a.$('S.coach.fit'));
  const b = await coApp(); b.$("feelDay(3, 'sick')"); b.w.coFitMark(3); eq(coF50R(b).id, 'R0k'); ok(!b.$('S.coach.well'), 'Tag 0: keine Gesundmeldung'); ok(/Heute bleibt Ruhetag/.test(b.$('feelMsg.t')));
  const c = await coApp(); c.setNow(at(2026, 11, 11)); c.$("feelDay(todayIdx(), 'sick')"); c.setNow(coThu); c.page(null); const p1 = coF50Sig(c);
  c.w.coFitMark(3); eq(c.$('S.coach.well'), '2026-11-12'); eq(coF50R(c).id, 'R0g'); eq(coF50Sig(c), p1, 'lockere Tage bleiben');
  c.w.coFitUndo(); ok(!c.$('S.coach.well'), 'Rücknahme nimmt die Gesundmeldung mit'); a.noErrors(); b.noErrors(); c.noErrors();
});

test('F50: Plus-Angebot nur an lockeren Grundlagetagen, nach Zustimmung, einmal je Woche, nicht in der Erholungswoche', async () => {
  const mk = async m => { const a = await coApp(); a.$(`S.plan[3] = D('base', 'Grundlage Z2', ${m}, 56, 72, '90 U/min', 'x', 'y'); save()`); a.page(null); a.w.coFitMark(3); return a; };
  let a = await mk(75), r = coF50R(a); eq(r.id, 'R5f'); eq(r.kn, 'plus'); eq(r.plus, 15, '< 90 Min.: +15'); ok(/15 Min. länger, alles locker in Zone 2/.test(r.txt), r.txt);
  ok(/15 Min. länger fahren/.test(a.$("document.getElementById('fx-cocard').innerText")), 'Knopf');
  a.w.coTake('plus'); eq(a.$('[S.plan[3].m, S.plan[3].fitPlus, !!S.plan[3].orig, !!S.plan[3].adapted]'), [90, 15, true, true]); ok(/Vom Coach vorgeschlagen: 15 Min. länger fahren/.test(a.$('bkUndo.why')), 'Schnappschuss');
  eq(a.$('S.coach.fitPlus.w'), a.$('S.wk')); ok(coF50R(a).kn !== 'plus', 'kein zweites Angebot');
  const b = await mk(75); b.w.coTake('keep'); eq(b.$('S.coach.fitNoP'), '2026-11-12'); ok(coF50R(b).kn !== 'plus', 'abgelehnt: heute kein Angebot');
  const c = await mk(75); c.$("S.p.recW = [S.wk]; save()"); r = coF50R(c); ok(r.kn !== 'plus', 'Erholungswoche: kein Angebot ' + r.id);
  const d = await mk(75); d.$('S.coach.fitPlus = {w:S.wk, d:iso(-1)}; save()'); ok(coF50R(d).kn !== 'plus', 'schon angenommen diese Woche');
  const e = await mk(75); e.setNow(at(2026, 11, 8)); e.$("S.prevPlan = S.prevPlan"); e.setNow(coThu); e.$(coF50Vo2(10, 0)); e.page(null); ok(coF50R(e).kn !== 'plus', 'Puls-Signal: kein Angebot');
  const f = await mk(100); f.$('S.plan[6].m = 240; save()'); r = coF50R(f); eq(r.plus, 30, 'ab 90 Min. +30');
  f.$('S.plan[6].m = 200; save()'); eq(coF50R(f).plus, 30); f.$('S.plan[6].m = 125; save()'); ok(coF50R(f).kn !== 'plus', 'höchstens Long Ride − 15 Min. bzw. 75 % des Long Rides (Wunsch-Regel V2)');
  const g = await mk(120); ok(coF50R(g).kn !== 'plus', 'so lang wie der Long Ride: kein Angebot');
  const h = await mk(75); h.$("S.plan[4] = {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}; save()"); eq(coF50R(h).plus, 15, 'vor harter Einheit +15 (E1)');
  h.$("S.plan[4] = D('test', 'Fitness-Check', 60, 0, 0, '', 'x', 'y'); save()"); ok(coF50R(h).kn !== 'plus', 'vor Fitness-Check kein Angebot'); g.noErrors(); h.noErrors();
  [a, b, c, d, e, f].forEach(x => x.noErrors());
});

test('F50: Puls bei gleicher Leistung: Schwelle, Ausschlüsse, Stufen, „Heute lockerer“ nur nach Tippen, nie automatisch', async () => {
  const a = await coApp(); a.$(coF50Vo2(2, 0)); eq(coF50R(a).hs, null, 'üblicher Puls: kein Hinweis');
  a.$(coF50Vo2(10, 0)); let r = coF50R(a); eq(r.id, 'R4p'); eq(r.kn, 'calmer'); eq(r.st, 1); ok(r.hs.pct >= 5 && r.hs.bpm >= 6, JSON.stringify(r.hs));
  ok(/etwa 8 % über deinem Üblichen/.test(r.txt) && /Heute lieber ruhiger/.test(r.txt), r.txt);
  const card = a.$("document.getElementById('fx-cocard') ? document.getElementById('fx-cocard').innerText : ''"); a.page(null);
  ok(/Kein Ersatz für ärztlichen Rat/.test(a.$("document.getElementById('fx-cocard').innerText")) && a.w.document.getElementById('fx-cohr'), 'Pflichtsatz und Erklärung');
  eq(a.$('aeCand(coPack(), coRule(coPack()))'), null, 'nie automatisch');
  const p0 = coF50Sig(a); a.w.coTake('calmer'); ok(coF50Sig(a) !== p0 && a.$('S.plan[3].hrEase') === 1 && !a.$('S.plan[3].feel'), 'Stufe 1: locker, ohne Befinden'); eq(a.$('S.plan[3].m'), 60);
  r = coF50R(a); ok(/Heute lockerer: „Locker statt hart“ statt/.test(r.txt), r.txt);
  a.w.coTake('hrok'); eq(coF50R(a).hs, null, 'Verstanden blendet aus');
  for (const [nm, set] of [['Rolle gegen draußen', coF50Vo2(10, 0, {in:1})], ['Medikamente', coF50Vo2(10, 0) + "; S.vo2rOpt = {med:true}; save()"], ['vor 2 Tagen', coF50Vo2(10, -2)], ['Hitze', coF50Vo2(10, 0, {x:'heat'})], ['krank danach', coF50Vo2(10, -1) + "; feelDay(todayIdx(), 'neck')"]]) {
    const b = await coApp(); b.$(set); eq(coF50R(b).hs, null, nm); b.noErrors(); }
  const c = await coApp(); c.$(coF50Vo2(10, 0) + "; S.mo = {}; for (let k = 8; k <= 30; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58}; save()"); r = coF50R(c);
  eq(r.id, 'R4p', 'vor R4b'); eq(r.st, 2); ok(/Auch dein Ruhepuls heute Morgen/.test(r.txt)); c.w.coTake('calmer'); eq(c.$('[S.plan[3].n, S.plan[3].m]'), ['Grundlage Z2', 60], 'Stufe 2 wie richtig platt');
  const d = await coApp(); d.$(coF50Vo2(10, 0) + "; S.plan[3] = {...REST}; save()"); r = coF50R(d); eq(r.id, 'R4p'); eq(r.kn, null, 'Ruhetag: nur Text'); ok(!/Heute lieber ruhiger/.test(r.txt));
  const e = await coApp(); e.$(coF50Vo2(10, 0)); e.w.coFitMark(3); r = coF50R(e); ok(/Dein Gefühl zählt mehr als eine einzelne Zahl/.test(r.txt) && r.kn === 'calmer', 'fit: Text, Knopf bleibt');
  a.noErrors(); c.noErrors(); d.noErrors(); e.noErrors();
});

test('F50: Englisch, Hinweis mit Anker, alte Sicherung ohne neue Felder', async () => {
  const a = await coApp(); await a.w.i18nLoad(); a.$("S.lang = 'en'"); const t = a.w.trText;
  eq(t('Fit und motiviert'), 'Fit and motivated'); eq(t('Heute geht es wieder'), "I'm fine today"); eq(t('Heute lockerer'), 'Easier today'); eq(t('15 Min. länger fahren'), 'Ride 15 min longer');
  eq(t('Kein Ersatz für ärztlichen Rat. Bei Brustschmerz, Atemnot, Herzstolpern oder Schwindel: aufhören und ärztlich abklären lassen.'), 'Not a substitute for medical advice. With chest pain, shortness of breath, palpitations or dizziness: stop and get checked by a doctor.');
  for (const id of ['fitmeld', 'pulshin']) { const d = a.$(`DYK.find(x => x[0] === '${id}')`); ok(d && t(d[1]) !== d[1] && t(d[2]) !== d[2], 'DYK ' + id + ' übersetzt'); }
  a.$("S.lang = 'de'"); a.w.coFitDyk(); await a.tick(120); eq(a.$('heroTab'), 'feel'); ok(a.w.document.getElementById('feel-fit'), 'Anker zur Stufe');
  a.$('S.coach.fit = iso(0); S.coach.well = iso(0); save()'); const raw = JSON.parse(a.store()[a.$('K')]); ['fit', 'well'].forEach(k => delete raw.coach[k]);
  const b = await boot({now:coThu, store:{...a.store(), [a.$('K')]:JSON.stringify(raw)}}); b.page(null); eq(b.$('coWellAt()'), null); eq(b.$('coFitHeute()'), false); b.noErrors(); a.noErrors();
});

test('F60: Puls-Hinweis öffnet die minimierte Karte einmal; minimiert bleiben Kernsatz und Pflichtsatz sichtbar (DE und EN)', async () => {
  const exp = a => a.$("(() => { const b = document.getElementById('fx-comin'); return b ? b.getAttribute('aria-expanded') : null; })()");
  const card = a => a.$("(document.getElementById('fx-cocard') || {innerText:''}).innerText");
  const a = await coApp({min:1}); a.$(coF50Vo2(10, 0)); eq(coF50R(a).id, 'R4p'); a.page(null);
  eq(exp(a), 'true', 'Puls-Hinweis öffnet'); ok(a.$("S.coach.minAuf.some(k => /^r:/.test(k) && /R4p/.test(k))"), 'Kennung gemerkt');
  a.$("document.getElementById('fx-comin').click()"); await a.tick(20); eq(exp(a), 'false');
  const t = card(a); ok(/Dein Puls war zuletzt höher als üblich/.test(t) && /Kein Ersatz für ärztlichen Rat/.test(t), 'minimiert sichtbar: ' + t);
  ok(!/Heute lockerer/.test(t) && !a.$("!!document.querySelector('#fx-cocard .cokach')"), 'minimiert keine Kacheln');
  a.page(null); eq(exp(a), 'false', 'bleibt minimiert');
  await a.en(); a.page(null); ok(/Not a substitute for medical advice/.test(card(a)), 'EN-Pflichtsatz: ' + card(a));
  /* ohne Puls-Hinweis bleibt sie zu */
  const b = await coApp({min:1}); b.$(coF50Vo2(2, 0)); b.page(null); eq(exp(b), 'false', 'ohne Hinweis minimiert');
  a.noErrors(); b.noErrors();
});

/* Fix 21.12.2026: Ruhetag mit leicht sinkender Grundfitness (d ≈ −2) und Frische +2 → morgen +4,5 (Fall des Nutzers) */
test('Ruhetag: Trend „0“ ohne Lob, Morgen-Satz nur bei spürbarem Anstieg und ohne Übertreibung', async () => {
  const a = await coApp({ton:'kumpel'});
  const rt = (mo, ton) => coRun(a, `pk => { pk.datentage = 160; pk.form = {fitness:26, fitnessVor28Tagen:28, fitnessVor56Tagen:30, ermuedung:24, frische:2, frischeMorgen:${mo}, formAmEvent:5}; pk.plan.formAmEvent = 5; pk.plan.eventInTagen = 286; pk.einheit = null; pk.tagesart = 'ruhetag'; S.coach.ton = '${ton}'; }`).rep.insight;
  for (const ton of ['kumpel', 'antreiber', 'sachlich']) {
    const t = rt(4.5, ton);
    ok(!/Stabil ist auch|Leistung|gutes Stück|Fundament steht|\bGut\b/.test(t), ton + ': ' + t);
    ok(/vier Wochen|vor einem Monat/.test(t), ton + ' Trend fehlt: ' + t);
    ok(/etwas frischer|leicht zurück/.test(t), ton + ' Morgen-Satz fehlt: ' + t);
    const t2 = rt(3, ton);
    ok(!/frischer|Ermüdung leicht zurück/.test(t2), ton + ' Morgen-Satz trotz Anstieg unter 2: ' + t2);
  }
});

/* Fix 21.12.2026: Trend „0“ über 4 Wochen, aber Rückgang über 8 Wochen (CTL 38 → 26) wird genannt, nicht in Erholungs-/Taperwochen */
test('Fitness-Trend: deutlicher Rückgang über zwei Monate wird bei „0“ genannt', async () => {
  const a = await coApp({ton:'kumpel'});
  const run = (v56, ton, quiet) => coRun(a, `pk => { pk.datentage = 160; pk.form = {fitness:26, fitnessVor28Tagen:28, fitnessVor56Tagen:${v56}, ermuedung:24, frische:2, frischeMorgen:2, formAmEvent:5}; pk.plan.formAmEvent = 5; pk.plan.eventInTagen = 286; pk._i.rec = ${quiet}; pk._i.taper = false; pk._i.noData = false; S.coach.ton = '${ton}'; S.coach.r01 = null; }`).rep.insight;
  for (const ton of ['kumpel', 'antreiber', 'sachlich']) {
    const t = run(38, ton, false);
    ok(/zwei Monate/.test(t) && /wieder auf|zurück/.test(t), ton + ' Rückgang fehlt: ' + t);
    ok(!/etwa auf dem Stand|etwa da, wo|etwa gleich|etwa wie vor vier/.test(t), ton + ' widersprüchlich: ' + t);
    ok(!/zwei Monate/.test(run(38, ton, true)), ton + ': in der Erholungswoche kein Rückgangssatz');
    ok(!/zwei Monate/.test(run(31, ton, false)), ton + ': −5 löst nicht aus');
    ok(!/zwei Monate/.test(run(33, ton, false)), ton + ': −7 (21 %) löst nicht aus');
  }
  /* kleine Zahlen: 18 → 10 (−44 %) unter der Mindest-CTL 20 */
  ok(!/zwei Monate/.test(coRun(a, `pk => { pk.datentage = 160; pk.form = {fitness:10, fitnessVor28Tagen:11, fitnessVor56Tagen:18, ermuedung:10, frische:1, frischeMorgen:1, formAmEvent:5}; pk._i.rec = false; pk._i.taper = false; }`).rep.insight), 'Mindest-CTL');
});

/* ---------- F73: Coach Caden ---------- */
test('F73: Kopf nur „Coach Caden“ ohne Symbol außer dem Pfeil, 23 px offen, 19 px minimiert; Name für Screenreader; Knopf „Frag Caden“ mit stehenden Balken', async () => {
  const a = await coApp({team:'Rot-Weiss-2027'}); a.$('coDataDays = () => 160; siMikro = () => ""'); a.page(null); await a.tick(30);
  const kopf = JSON.parse(a.$(`(() => { const n = document.querySelector('#fx-cocard .co-name'), c = getComputedStyle(n), z = n.closest('div'); return JSON.stringify({t:n.textContent, fs:c.fontSize, fw:c.fontWeight, tt:c.textTransform, svg:z.querySelectorAll('svg').length, svgB:z.querySelectorAll('#fx-comin svg').length}); })()`));
  eq(kopf, {t:'Coach Caden', fs:'23px', fw:'900', tt:'uppercase', svg:1, svgB:1}); eq(a.$("document.querySelector('#fx-cocard .co-name').closest('div').textContent.trim()"), 'Coach Caden', 'nur der Name im Kopf');
  const b = a.w.document.getElementById('coWuBtn'); ok(b && b.textContent.trim() === 'Frag Caden' && b.offsetHeight >= 44, 'Knopf'); eq(b.querySelectorAll('.siw').length, 5, 'fünf Balken');
  eq([...b.querySelectorAll('.siw')].map(x => a.w.getComputedStyle(x).animationName), ['none', 'none', 'none', 'none', 'none'], 'Balken stehen');
  a.w.coWuAuf(); await a.tick(30); const l = a.$("document.querySelector('#fx-cowu label[for=coWuIn]').parentNode.innerHTML"); ok(/Frag Caden/.test(l) && !/siw|M4 5h16/.test(l), 'offenes Feld: Überschrift ohne Symbol'); ok(a.$("!!document.querySelector('[aria-label=\"An Caden senden\"]')"), 'Senden');
  a.w.coWuDrop(1); a.w.coMinSet(true); await a.tick(30); eq(a.$("getComputedStyle(document.querySelector('#fx-comin .co-name')).fontSize"), '19px'); eq(a.$("document.querySelectorAll('#fx-comin svg').length"), 1, 'minimiert: nur der Pfeil'); eq(a.$("document.getElementById('fx-comin').textContent.trim()"), 'Coach Caden', 'Name des Knopfs');
  ok(!a.$("document.getElementById('fx-comin').hasAttribute('aria-label')"), 'Name des Knopfs aus dem Text');
  a.w.__iMiss = new Map(); await a.en(); a.page(null); await a.tick(30); a.w.coMinSet(false); await a.tick(30); ok(/Ask Caden/.test(a.$("document.getElementById('fx-cowu').textContent")), 'EN'); eq([...a.w.__iMiss.keys()], [], 'englisch vollständig'); a.noErrors();
});

test('F73: Kopfzeile bei 320 und 375 pt, Deutsch und Englisch: Name nie umgebrochen oder abgeschnitten, Zusatz als Ganzes, kein Punkt am Zeilenanfang', async () => {
  const a = await coApp(); a.page(null);
  const mess = () => JSON.parse(a.$(`(() => { const q = document.createElement('div'); q.id = 'coKz'; q.className = 'px-4'; q.innerHTML = ['neu', 'vor'].map(h => coMinZeile(h, '')).join('') + coMinZeile('', '', 1); document.body.prepend(q); i18nDom(q);
    const R = [...q.querySelectorAll('.co-zeile')].map(z => { const r = e => e.getBoundingClientRect(), Z = r(z), n = r(z.querySelector('.co-name')), u = z.querySelector('.co-zusatz'), t = r(u.lastElementChild), p = r(u.querySelector('.co-punkt')), unten = t.top >= n.bottom - 4;
      return {t:z.textContent.replace(/\\s+/g, ' ').trim(), unten, name:n.height < 24 && n.left >= Z.left && n.right <= Z.right, zusatz:t.height < 26 && t.left >= Z.left && t.right <= Z.right, punkt:unten ? p.right <= Z.left : p.left >= n.right - 4 && p.right <= t.left, mitte:unten || Math.abs((n.top + n.bottom) / 2 - (t.top + t.bottom) / 2) < 1}; }); q.remove(); return JSON.stringify(R); })()`));
  for (const L of ['de', 'en']) { if (L === 'en') await a.en();
    for (const w of [320, 375]) { a.f.style.width = w + 'px'; await a.tick(60); const R = mess(); eq(R.length, 3); eq(R[0].t, L === 'en' ? 'Coach Caden · Ride reviewed' : 'Coach Caden · Fahrt ausgewertet');
      R.forEach(x => ok(x.name && x.zusatz && x.punkt && x.mitte, `${L} ${w}: ${JSON.stringify(x)}`)); if (w === 375 && L === 'de') eq(R[0].unten, false, '„Fahrt ausgewertet“ in einer Zeile'); } }
  a.f.style.width = ''; a.noErrors();
});

/* ---------- F73: Einheit von heute erledigt ---------- */
test('F73, 5 und 7: nur abgehakt bei Kälte, Hitze, Gewitter, locker und hart: keine Empfehlung für heute, auch nicht unter „Mehr“; krank und Schmerzen gehen vor', async () => {
  const bad = [];
  for (const hart of [0, 1]) for (const [k, T, C] of [['kalt', 0, 1], ['heiß', 36, 1], ['Gewitter', 18, 95]]) {
    const a = await pdApp({ohne:1}); a.$(pdWx(T, C)); a.$(`S.plan[3] = ${hart ? "{...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}" : "D('base', 'Grundlage Z2', 75, 56, 72, '90 U/min', 'x', 'y')"}; save(); render()`);
    const r0 = a.$('coRule(coPack()).id'); if (r0 === 'OK') bad.push(k + hart + ': Lage nicht erreicht'); a.$('S.done[3] = true; save(); render()'); const r1 = a.$('coRule(coPack()).id'), t = pdKarte(a);
    if (r1 !== 'OK') bad.push(k + hart + ': ' + r1); if (/Rolle|°C|Gewitter|Hitze|Heute „|drinnen/.test(t) || !/Erledigt für heute/.test(t)) bad.push(k + hart + ': ' + t); a.noErrors();
  }
  eq(bad, [], 'erledigt');
  const a = await pdApp(); a.$(PD_AUS(60)); a.$("S.plan[3].feel = 'sick'; save(); render()"); ok(/^R0/.test(a.$('coRule(coPack()).id')), 'krank trotz Haken: ' + a.$('coRule(coPack()).id')); ok(!/fehlt noch/.test(pdKarte(a)));
  a.$("S.plan[3].feel = 'inj'; save(); render()"); ok(/^R0/.test(a.$('coRule(coPack()).id')), 'Schmerzen trotz Haken: ' + a.$('coRule(coPack()).id')); a.noErrors();
});

test('F73: Sätze zum ausgeschalteten Pendeln (CO_FAHRT_T) ohne verbotene Wörter, höchstens 15 Wörter, DE und EN', async () => {
  const a = await pdApp({ohne:1}); eq(pdJ(a, "Object.entries(CO_FAHRT_T).flatMap(([k, A]) => A.flatMap(s => [0, 1].map(L => { const t = coFill(s[L], {x:exeTeilDau(60, L)}); return t && !coBanHits(t, L ? 'en' : 'de', {health:true}).length && coWords(t) <= CO_KERN_MAX ? null : k + ': ' + t; }))).filter(Boolean)"), [], 'Sätze'); a.noErrors();
});

test('F73: Hinweis und Neuigkeit zum Vornamen führen zum Feld #coName; Hinweis nur mit Coach und ohne Vornamen; DE und EN', async () => {
  const a = await pdApp({ohne:1}), da = () => a.$("dykList().some(t => t[0] === 'coname')"); ok(!da(), 'mit Vornamen kein Hinweis'); a.$("S.coach.name = ' '; save()"); ok(da(), 'ohne Vornamen'); a.$('S.coach.on = false'); ok(!da(), 'Coach aus'); a.$("S.coach.on = true; S.coach.name = ''; save()");
  const im = () => { const f = a.w.document.activeElement; return [a.$('pg'), f && f.id]; };
  a.page('settings'); a.$("dykGo(DYK.find(t => t[0] === 'coname')[3])"); await a.tick(150); eq(im(), ['set-coach', 'coName'], 'Hinweis');
  a.w.navGo(null); a.$('wnShow = {from:276, auto:false}'); const L = pdJ(a, "wnItems(276, 277, null, 99).items"); eq(L.length, 1, 'ein Eintrag für 277'); const wnK = a.$("wnItems(276, APP_VERSION, null, 99).items.findIndex(x => x.v === 277)"); ok(L[0].de && L[0].en && !/Pendel|commut/i.test(L[0].de + L[0].en)); a.w.wnJump(wnK); await a.tick(150); eq(im(), ['set-coach', 'coName'], 'Neuigkeit');
  await a.en(); eq(pdJ(a, "(t => [t[1], t[2]].filter(x => trText(x) === x || /[äöüß]/.test(trText(x))))(DYK.find(t => t[0] === 'coname'))"), [], 'englisch'); a.noErrors();
});
