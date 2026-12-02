/* F52: Wochen- und Monatsrückblick loben nur tatsächlich gefahrene Einheiten („Stärkste Einheit“, „Beste Umsetzung“),
   Fachregeln claude/f53-fachregeln.md R1–R6. Zonen und Bestwerte bleiben unverändert. */
R.file = 'rueckblick';
const RB_D = {goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false,
  commute:[false, false, false, false, false, false, false]};
/* Woche 2 beginnt am Montag, 16.11.2026; „heute“ ist Freitag, 20.11. */
async function rbApp(){
  const a = await boot({now:at(2026, 11, 9)}); makePlan(a, RB_D); a.setNow(at(2026, 11, 20)); a.page(null); return a;
}
const RB_VO2 = "{t:'vo2', n:'VO2max Auffrischung 3×3', m:60, lo:106, hi:118, iv:{wu:15, reps:3, work:3, rest:3, lo:106, hi:118, cd:10}}";
const RB_BASE = "{t:'base', n:'Grundlage Z2', m:60, lo:56, hi:72}";
/* Bewertete Fahrt an Tag i der laufenden Woche; o: score, verdict, sec, dr, x (geplante Einheit) */
function rbExe(a, i, o){
  o = {score:100, verdict:'ok', sec:3600, dr:1, x:RB_VO2, ...(o || {})};
  a.$(`(() => { const x = ${o.x}; S.plan[${i}] = {...S.plan[${i}], ...x}; S.p.exe = S.p.exe || {}; const d = dstr(${i});
    S.p.exe[S.wk + '-${i}'] = {n:'Abendrunde', day:d, km:30, sec:${o.sec}, tss:70, np:210, hasP:true, dr:${o.dr}, iv:null, score:${o.score}, grade:'Sehr gut umgesetzt', verdict:'${o.verdict}', msgs:[], acts:[],
      plan:x.n, pm:x.m, at:1, rid:'rb${i}', a:{n:'Abendrunde', day:d, km:30, sec:${o.sec}, tss:70, np:210}, x:{t:x.t, n:x.n, m:x.m, lo:x.lo, hi:x.hi, iv:x.iv || null}};
    S.arch = S.arch || []; S.arch.push({id:'rb${i}', d, n:'Abendrunde', km:30, hm:100, sec:${o.sec}, tss:70, np:210}); S.done[${i}] = true; save(); })()`);
}
const rbWoche = a => a.$('rcWeekLines(rcWeeks().find(r => r.w === S.wk)).join(" | ")').replace(/<[^>]+>/g, '');
const rbMonat = a => a.$('rcMonth(iso(0).slice(0, 7))');
const rbStark = a => /Stärkste Einheit/.test(rbWoche(a));
const rbBeste = a => /Beste Umsetzung/.test(rbMonat(a));

test('F52: Gegenprobe – gefahrene Einheit mit 100/100 ist „Stärkste Einheit“ und „Beste Umsetzung“', async () => {
  const a = await rbApp(); rbExe(a, 1);
  ok(rbStark(a), 'Woche: ' + rbWoche(a)); ok(/„VO2max Auffrischung 3×3“ mit 100\/100/.test(rbWoche(a)), 'Name und Punkte');
  ok(rbBeste(a), 'Monat mit „Beste Umsetzung“'); a.noErrors();
});

test('F52 (i): Nutzerfall – „VO2max Auffrischung 3×3“ mit 100/100, Tag danach krank gemeldet: keine Lobzeile', async () => {
  const a = await rbApp(); rbExe(a, 1); a.$("feelDay(1, 'sick')"); eq(a.$('S.plan[1].feel'), 'sick', 'Tag krank gemeldet');
  ok(!rbStark(a), 'Woche: ' + rbWoche(a)); ok(!rbBeste(a), 'Monat ohne „Beste Umsetzung“');
  /* R5: die Lobzeile darf eine Einheit von einem anderen, nicht kranken Tag nennen */
  rbExe(a, 3, {score:88, x:RB_BASE}); ok(/Stärkste Einheit: „Grundlage Z2“ mit 88\/100/.test(rbWoche(a)), 'anderer Tag: ' + rbWoche(a));
  const b = await rbApp(); rbExe(b, 2); b.$("feelDay(2, 'inj')"); ok(!rbStark(b), 'verletzt: ' + rbWoche(b)); ok(!rbBeste(b));
  a.noErrors(); b.noErrors();
});

test('F52 (ii), (iii): nodata, wrong, Dauer 0 und unter 60 % der geplanten Dauer zählen nicht', async () => {
  for (const [o, was] of [[{verdict:'nodata'}, 'nodata'], [{verdict:'wrong'}, 'wrong'], [{sec:0}, 'Dauer 0'], [{dr:.55, sec:1980}, 'dr 0,55']]) {
    const a = await rbApp(); rbExe(a, 1, o); ok(!rbStark(a), was + ': ' + rbWoche(a)); ok(!rbBeste(a), was + ' im Monat'); a.noErrors();
  }
  const b = await rbApp(); rbExe(b, 1, {dr:.6, sec:2160}); ok(rbStark(b), 'genau 60 % zählt'); b.noErrors();
});

test('F52 (iv), (v): leicht erkältet – harte Einheit nicht hervorgehoben, lockere schon; richtig platt zählt normal', async () => {
  const a = await rbApp(); rbExe(a, 1); a.$("feelDay(1, 'neck')"); ok(!rbStark(a), 'neck + VO2max: ' + rbWoche(a)); ok(!rbBeste(a));
  const b = await rbApp(); rbExe(b, 1, {x:RB_BASE, score:90}); b.$("feelDay(1, 'neck')"); ok(rbStark(b), 'neck + locker: ' + rbWoche(b)); ok(rbBeste(b));
  const c = await rbApp(); rbExe(c, 1); c.$("feelDay(1, 'heavy')"); ok(rbStark(c), 'heavy: ' + rbWoche(c)); ok(rbBeste(c));
  const d = await rbApp(); rbExe(d, 1); d.$("feelDay(1, 'tired')"); ok(rbStark(d), 'tired: ' + rbWoche(d));
  a.noErrors(); b.noErrors(); c.noErrors(); d.noErrors();
});

test('F52 (vi): Fahrt inzwischen Zusatzfahrt, Pendeln oder andere Einheit – alte Bewertung zählt nicht; Teilfahrt auch nicht', async () => {
  const a = await rbApp(); rbExe(a, 1); a.$("S.p.extra = {rb1:{day:dstr(1), sec:3600, n:'Abendrunde'}}; save()"); ok(!rbStark(a), 'Zusatzfahrt: ' + rbWoche(a)); ok(!rbBeste(a));
  const b = await rbApp(); rbExe(b, 1); b.$("S.p.mf = {r:{rb1:{role:'training', src:'user', sid:S.wk + '-3'}}}; save()"); ok(!rbStark(b), 'andere Einheit'); ok(!rbBeste(b));
  const c = await rbApp(); rbExe(c, 1); c.$("S.p.mf = {r:{rb1:{role:'commute', src:'user', sid:null}}}; save()"); ok(!rbStark(c), 'Pendeln');
  const d = await rbApp(); rbExe(d, 1); d.$("S.p.mf = {r:{rb1:{role:'training', src:'user', sid:S.wk + '-1'}}}; save()"); ok(rbStark(d), 'noch dieser Einheit zugeordnet');
  const e = await rbApp(); rbExe(e, 1); e.$("S.p.exe[S.wk + '-1'].partial = true; save()"); ok(!rbStark(e), 'Teilfahrt');
  [a, b, c, d, e].forEach(x => x.noErrors());
});

test('F52: Zonen und Bestwerte zählen weiter jede echte Fahrt, alte Bewertungen bleiben gespeichert', async () => {
  const a = await rbApp(); rbExe(a, 1); a.$("S.p.exe[S.wk + '-1'].zp = [600, 1200, 300, 300, 600, 300, 300]; S.p.exe[S.wk + '-1'].pr = [{k:'m5', l:'5 min', w:320, was:300}]; save()"); a.$("feelDay(1, 'sick')");
  ok(a.$('!!rcZones(iso(-6), iso(0))'), 'Zonen'); eq(a.$('rcPrs(iso(-6), iso(0)).length'), 1, 'Bestwert'); ok(/Neue Bestleistung: 5 min 320 W/.test(rbWoche(a)), rbWoche(a));
  eq(a.$("S.p.exe[S.wk + '-1'].score"), 100, 'Bewertung bleibt gespeichert'); a.noErrors();
});

const rbKachel = (a, l) => { const m = a.$('whBody(rcWeeks().find(r => r.w === S.wk))').match(new RegExp('<b>((?:(?!</b>).)*)</b><span>' + l + '</span>')); return m ? m[1] : null; };
const rbSchnitt = a => { const v = rbKachel(a, 'Ø Bewertung'); return v == null ? null : /keine Bewertung/.test(v) ? '–' : v; };
test('F52: „Ø Bewertung“ nur aus gefahrenen Einheiten, sonst „–“; ohne Bewertungen wie bisher TSS', async () => {
  const a = await rbApp(); eq(rbSchnitt(a), null, 'ohne Bewertungen keine Kachel Ø Bewertung'); ok(/<span>TSS<\/span>/.test(a.$('whBody(rcWeeks().find(r => r.w === S.wk))')), 'TSS-Kachel');
  rbExe(a, 1); rbExe(a, 3, {score:80, x:RB_BASE}); eq(rbSchnitt(a), '90', 'Gegenprobe: Schnitt aus beiden');
  /* feelDay bewertet die Fahrten der Woche neu, darum die Punkte danach setzen */
  a.$("feelDay(1, 'sick'); S.p.exe[S.wk + '-1'].score = 100; S.p.exe[S.wk + '-3'].score = 80; save()"); eq(rbSchnitt(a), '80', 'Krankheitstag zählt nicht');
  a.$("S.p.exe[S.wk + '-3'].verdict = 'nodata'; save()"); eq(rbSchnitt(a), '–', 'keine gültige Bewertung: –');
  const b = await rbApp(); rbExe(b, 2, {dr:.5, sec:1800}); rbExe(b, 4, {score:70, x:RB_BASE}); b.$("S.p.exe[S.wk + '-4'].partial = true; save()"); eq(rbSchnitt(b), '–', 'zu kurz und Teilfahrt');
  const c = await rbApp(); rbExe(c, 2); c.$("feelDay(2, 'inj')"); eq(rbSchnitt(c), '–', 'Schmerzen');
  a.noErrors(); b.noErrors(); c.noErrors();
});

test('F52: Seitentitel der Rückblicke trennen an der Wortfuge statt mitten im Wort (DE), Englisch unverändert', async () => {
  const a = await rbApp(); rbExe(a, 1); const h = () => a.$("document.querySelector('#app h1').innerHTML");
  for (const [k, t] of [['rc-w', 'Wochen­rückblick'], ['rc-m', 'Monats­rückblick'], ['rc-y', 'Jahres­rückblick']]) { a.$(`goPg('${k}')`); ok(h().includes(t), k + ': ' + h()); }
  a.$("goPg('rc')"); ok(/Rückblicke/.test(h()) && !h().includes('­'), 'Übersicht unverändert');
  await a.en(); a.$("goPg('rc-w')"); ok(/Weekly review/.test(h()) && !h().includes('­'), 'EN: ' + h()); a.noErrors();
});

test('F52 (Korrektur): Fahrt am Kranktag zählt in den Kacheln nicht als erledigte Einheit, die Zeit bleibt; „–“ mit Text für Screenreader', async () => {
  const a = await rbApp(); rbExe(a, 1); const n0 = rbKachel(a, 'Einheiten'); ok(/^1\//.test(n0), 'vorher erledigt: ' + n0);
  a.$("feelDay(1, 'sick')"); ok(/^0\//.test(rbKachel(a, 'Einheiten')), 'Kranktag: ' + rbKachel(a, 'Einheiten')); eq(rbSchnitt(a), '–');
  ok(/<span class="sr-only">keine Bewertung<\/span>/.test(rbKachel(a, 'Ø Bewertung')) && /aria-hidden="true">–/.test(rbKachel(a, 'Ø Bewertung')), 'Screenreader-Text');
  eq(a.$('rcWeeks().find(r => r.w === S.wk).nd'), 1, 'Wochenbilanz selbst unverändert');
  ok(/Std\. von/.test(a.$('whBody(rcWeeks().find(r => r.w === S.wk))')) && rbKachel(a, 'Std\\. von \\d+') !== '0', 'Stunden bleiben');
  await a.en(); a.page(null); a.$("rcSel.w = S.wk; goPg('rc-w')"); ok(/no rating/.test(a.$("document.querySelector('.sr-only') ? [...document.querySelectorAll('.rvt .sr-only')].map(e => e.textContent).join() : ''")), 'EN: no rating');
  a.noErrors();
  /* nur zusammengefasster Pendeltag ohne Fahrtdaten: wie bisher TSS statt „–“ */
  const b = await rbApp(); b.$("S.p.exe = {[S.wk + '-2']:{score:80, verdict:'ok', parts:[{score:80}], partial:false, sec:3600, dr:1}}; save()"); eq(rbSchnitt(b), null); ok(/<span>TSS<\/span>/.test(b.$('whBody(rcWeeks().find(r => r.w === S.wk))')));
  b.noErrors();
});

test('F52 (Korrektur 2): abgeschlossene Woche – Kachel, Liste der Rückblicke, Kurzzeile und aufgeklappter Eintrag zeigen dieselbe Zahl', async () => {
  const a = await rbApp(); rbExe(a, 1); a.$("feelDay(1, 'sick')");
  a.setNow(at(2026, 11, 23)); a.page(null); eq(a.$('S.wk'), 3, 'neue Woche'); eq(a.$('(S.prevPlan || {}).w'), 2); const n = a.$('S.p.wh[2].n');
  eq(a.$('S.p.wh[2].nd'), 1, 'Wochenbilanz unverändert');
  const soll = '0/' + n, txt = h => String(h).replace(/<[^>]+>/g, ' ');
  ok(txt(a.$('whBody(S.p.wh[2])')).includes(soll), 'Kachel'); ok(txt(a.$('rcPage()')).includes(soll + ' Einheiten'), 'Liste der Rückblicke: ' + txt(a.$('rcPage()')).slice(0, 300));
  ok(a.$('rcSub()').includes('Woche 2: ' + soll), 'Kurzzeile: ' + a.$('rcSub()')); ok(txt(a.$('progCard()')).includes(soll + ' Einheiten'), 'aufgeklappter Eintrag');
  ok(!/Ø \d+\/100/.test(txt(a.$('progCard()'))), 'Zusammenfassung ohne Ø aus der Fahrt am Kranktag (wie Kachel „–“)'); eq(a.$('S.p.wh[2].sc'), 100, 'gespeicherter Schnitt unverändert');
  a.$("S.p.exe['2-1'].score = 90; S.p.exe['2-3'] = {...S.p.exe['2-1'], rid:'rb3', score:80, a:{...S.p.exe['2-1'].a, day:addD(S.p.start, 7 + 3)}}; save()"); ok(/Ø 80\/100/.test(txt(a.$('progCard()'))), 'gültige Einheit: Ø wie Kachel ' + txt(a.$('whBody(S.p.wh[2])')).replace(/\s+/g, ' ').slice(0, 80));
  a.noErrors();
});
