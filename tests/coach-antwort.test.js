/* F51, Teil 5 der Fachregeln (claude/f51-fachregeln.md, 5.0 bis 5.8): positive Zeile, „Wie war’s?“, „Richtig Bock“,
   Krank-Erreichbarkeit, „Bin bereit“, Kachel „Heute anpassen“ */
R.file = 'coach-antwort';
const caThu = at(2026, 11, 12);
const caDat = {goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
const CA_SST = "{...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}";
const CA_BASE = "D('base', 'Grundlage Z2', 75, 56, 72, '90 U/min', 'x', 'y')";
async function caApp(o){
  o = o || {}; const a = await boot({now:o.start || caThu}); makePlan(a, caDat);
  if (o.start) { a.setNow(caThu); a.page(null); }
  a.$(`S.coach = {on:true, name:'Alex', ton:'kumpel'}; S.plan[3] = ${o.unit || CA_SST}; S.plan[4] = ${o.morgen || CA_BASE}; S.hlthOk = true; save()`); a.$('coDataDays = () => 160');
  a.page(null); return a;
}
/* Bewertung einer Fahrt von heute (wie nach dem Hochladen), getroffen */
const CA_EXE = "(() => { S.p.exe = S.p.exe || {}; const x = S.plan[3]; S.p.exe[S.wk + '-3'] = {n:'Feierabendrunde', day:iso(0), km:38.2, sec:x.m * 60, tss:60, np:180, hasP:true, dr:1, iv:null, score:92, grade:'Sehr gut umgesetzt', verdict:'ok', msgs:[], acts:[], plan:x.n, pm:x.m, at:Date.now(), rid:'car', hrAvg:140, a:{n:'Feierabendrunde', day:iso(0), km:38.2, sec:x.m * 60, tss:60, np:180}, x:{t:x.t, n:x.n, m:x.m, lo:x.lo, hi:x.hi, iv:x.iv || null}}; S.done[3] = true; save(); })()";
const caCard = a => a.$("(document.getElementById('fx-cocard') || {innerText:''}).innerText");
const caJ = (a, code) => JSON.parse(a.$(`JSON.stringify(${code})`));

test('5.5: coRpeStufe(coRpeWert(k)) === k für alle Einheitstypen; Kachelwerte je Typ verschieden', async () => {
  const a = await caApp();
  eq(caJ(a, "[...Object.keys(RPEX), 'unbekannt'].flatMap(t => ['l', 'p', 'h'].map(k => { const e = {x:{t}}; e.rpe = coRpeWert(e, k); return coRpeStufe(e) === k ? null : t + ':' + k + ':' + e.rpe; })).filter(Boolean)"), [], 'getippte Kachel wird angezeigt');
  eq(caJ(a, "[coRpeStufe({x:{t:'rec'}, rpe:1}), coRpeStufe({x:{t:'test'}, rpe:10}), coRpeStufe({x:{t:'race'}, rpe:10}), coRpeStufe({x:{t:'base'}, rpe:3}), coRpeStufe({x:{t:'sst'}, rpe:4}), coRpeStufe({x:{t:'sst'}, rpe:8}), coRpeStufe({x:{t:'sst'}})]"), ['l', 'h', 'h', 'p', 'l', 'h', ''], 'Rand der Erwartung und Werte aus der Fahrt-Bewertung');
  a.noErrors();
});

test('5.0, 5.5, 5.6, 5.8: alle neuen Sätze ohne verbotene Wörter, DE und EN; Längen; keine Verweise auf alte Kacheln', async () => {
  const a = await caApp();
  const hits = caJ(a, `(() => { const out = [], chk = (t, L, o) => { const h = coBanHits(t, L ? 'en' : 'de', o); if (h.length || !t) out.push(t + ' → ' + h.join(',')); };
    [0, 1].forEach(L => {
      for (let n = 2; n <= 7; n++) for (let d = 2; d <= n; d++) chk(coFill(CO_POS[d === n ? 'wocheAlle' : 'woche'][L], {d, n}), L);
      CO_POS_ZW.forEach(z => chk(coFill(CO_POS.konst[L], {wo:z[L]}), L)); chk(CO_POS.form[L], L);
      for (let wo = 2; wo <= 40; wo++) Object.values(CO_TXT.evArt).forEach(ev => chk(coFill(CO_POS.ziel[L], {wo, ev:ev[L]}), L));
      Object.values(CO_BEREIT).flat().forEach(s => chk(s[L], L));
      Object.entries(CO_FAHRT).forEach(([k, A]) => A.forEach(s => chk(coFill(s[L], {n:2, N:3}), L, {health:true})));
      ['fHard', 'fPlan', 'fTest', 'fVor', 'fRec', 'fTaper'].forEach(k => CO_KERN[k].forEach(s => chk(coFill(s[L], {titel:'x', dauer:60, next:'y'}), L)));
      chk(coFill(CO_RPE_KZ[L], {t:'x'}), L); chk(CO_FOLGE.hart[L], L); chk(coFill(CO_FOLGE.mhm[L], {t:'x'}), L);
    }); return out; })()`);
  eq(hits, [], 'coBanHits');
  eq(caJ(a, "Object.values(CO_BEREIT).flat().flatMap(s => s.filter(t => coWords(t) > CO_BEREIT_MAX))"), [], 'Bin bereit: höchstens 20 Wörter');
  eq(caJ(a, "['fHard', 'fPlan', 'fTest'].flatMap(k => CO_KERN[k].flatMap(s => s.filter(t => / mehr | extra |drauflegen|trotzdem| aber |Vollgas| more | extra | but /i.test(' ' + t + ' '))))"), [], 'Richtig Bock: Textregel');
  eq(caJ(a, "[CO_POS_ZW.length, /Serie|in Folge|Seit |schon|weiter so/i.test(CO_POS.konst[0]), /streak|in a row/i.test(CO_POS.konst[1]), /Müde|Tired/.test(JSON.stringify([CO_FOLGE.mhm, CO_FOLGE.hart]))]"), [3, false, false, false]);
  eq(caJ(a, "Object.entries(CO_FAHRT).filter(([k, A]) => A.length < 2 && !['U0', 'U14', 'U8', 'U8w'].includes(k)).map(q => q[0])"), [], 'Urteile mit zweiter Variante');
  eq(caJ(a, "Object.entries(CO_FAHRT).flatMap(([k, A]) => A.flatMap(s => s.filter(t => coWords(coFill(t, {n:2, N:3})) > CO_KERN_MAX)))"), [], 'Urteil höchstens 15 Wörter');
  /* an Folgetagen nie derselbe Satz (Schlüssel v zählt 0 bis 5) */
  eq(caJ(a, "['U9', 'U12', 'U5', 'U13'].flatMap(u => [0, 1, 2, 3, 4, 5].filter(v => coFahrtSatz({x:{t:'base'}}, {u, v, lob:1}, 0) === coFahrtSatz({x:{t:'base'}}, {u, v:(v + 1) % 6, lob:1}, 0)).map(v => u + v))"), []);
  a.noErrors();
});

test('5.1: Konstanz mit festem Fenster (zwei bis vier Wochen), nie darüber, kein Hinweis beim Abreißen', async () => {
  const a = await caApp({start:at(2026, 9, 1)}); const wk = a.$('S.wk'); ok(wk >= 8, 'Woche ' + wk);
  a.$("S.p.wh = {}; for (let w = 1; w < S.wk; w++) S.p.wh[w] = {w, n:4, nd:4, pm:300, dm:300, pt:200}; S.plan.forEach((x, i) => { if (i < 3 && x && x.m > 0) S.done[i] = true; }); save()");
  eq(caJ(a, 'coPosKonst()'), {k:'konst', v:{wo:4}}, 'höchstens vier');
  const pk = "(() => { const pk = coPack(); return coPosKand('konst', pk, 0); })()";
  eq(caJ(a, pk).v.wo, 'vier');
  a.$('S.p.wh[S.wk - 3] = {w:S.wk - 3, n:4, nd:1, pm:300, dm:60}; coPosWocheVoll = (f => w => w === S.wk - 3 ? false : f(w))(coPosWocheVoll)'); eq(caJ(a, 'coPosKonst()').v.wo, 2, 'zwei volle Wochen direkt davor');
  a.$('S.p.wh[S.wk - 1] = {w:S.wk - 1, n:4, nd:1, pm:300, dm:60}; coPosWocheVoll = (f => w => w === S.wk - 1 ? false : f(w))(coPosWocheVoll)'); eq(caJ(a, 'coPosKonst()'), null, 'abgerissen: keine Zeile');
  a.$("S.coach.pos = {d:iso(-8), a:'konst', l:{konst:iso(-8)}}; save(); render()");
  ok(!/Regelmäßigkeit|unterbrochen|Schlüsseleinheiten/.test(caCard(a)), 'kein Hinweis beim Abreißen: ' + caCard(a));
  a.noErrors();
});

test('5.0: Höchsthäufigkeit je Art (Woche 2 × je Planwoche, Konstanz 7, Fitness und Ziel 14 Tage), alter Stand ohne Zähler', async () => {
  const a = await caApp();
  a.$("coPosFrei = () => true; window.caArt = 'konst'; coPosKand = k => k !== window.caArt ? null : k === 'woche' ? {k:'woche', v:{d:2, n:4}} : k === 'konst' ? {k:'konst', v:{wo:'zwei'}} : k === 'form' ? {k:'form', v:{}} : {k:'ziel', v:{wo:5, ev:'Event'}}");
  const wahl = (pos, merk) => { a.$(`S.coach.pos = ${pos}`); return caJ(a, `(() => { const pk = coPack(); return coPosWahl(pk, coRule(pk), ${!!merk}); })()`); };
  ok(!wahl("{d:iso(-3), a:'konst', l:{konst:iso(-3)}}"), 'Konstanz vor 3 Tagen: nicht wieder'); ok(!wahl("{d:iso(-6), a:'konst', l:{konst:iso(-6)}}"), '6 Tage');
  eq(wahl("{d:iso(-7), a:'konst', l:{konst:iso(-7)}}").a, 'konst', 'nach 7 Tagen wieder'); ok(/In den letzten zwei Wochen hast du alle Schlüsseleinheiten gefahren\./.test(wahl("{}").t));
  a.$("window.caArt = 'form'"); ok(!wahl("{d:iso(-13), a:'form', l:{form:iso(-13)}}"), 'Fitness 13 Tage'); eq(wahl("{d:iso(-14), a:'form', l:{form:iso(-14)}}").t, 'Deine Fitness-Kurve steigt seit zwei Wochen. Du baust gleichmäßig auf.');
  a.$("window.caArt = 'ziel'"); ok(!wahl("{d:iso(-13), a:'ziel', l:{ziel:iso(-13)}}"), 'Ziel 13 Tage'); eq(wahl("{d:iso(-14), a:'ziel', l:{ziel:iso(-14)}}").t, 'Noch 5 Wochen bis zum Event. Bisher bist du im Plan.');
  a.$("window.caArt = 'woche'"); ok(!wahl("{d:iso(-2), a:'woche', l:{woche:iso(-2)}, w:{k:dstr(0), n:2}}"), 'Woche schon zweimal'); ok(!wahl("{d:iso(-1), a:'woche', l:{woche:iso(-1)}, w:{k:dstr(0), n:1}}"), 'nicht an zwei Tagen hintereinander');
  eq(wahl("{d:iso(-2), a:'woche', l:{woche:iso(-2)}, w:{k:dstr(0), n:1}}", true).a, 'woche'); eq(caJ(a, 'S.coach.pos.w'), {k:a.$('dstr(0)'), n:2}, 'Zähler');
  eq(wahl("{d:iso(-2), a:'woche', l:{woche:iso(-2)}, w:{k:'2026-11-02', n:2}}", true).a, 'woche', 'neue Planwoche zählt neu'); eq(a.$('S.coach.pos.w.n'), 1);
  eq(wahl("{d:iso(-2), a:'woche', l:{woche:iso(-2)}}", true).a, 'woche', 'alter Stand ohne Zähler lädt'); eq(a.$('S.coach.pos.w.n'), 1);
  eq(wahl("{d:iso(0), a:'woche', l:{woche:iso(0)}, w:{k:dstr(0), n:2}}").a, 'woche', 'heute gewählt bleibt');
  /* verbotenes Wort im Text: Zeile entfällt */
  a.$("coPosKand = k => k === 'woche' ? {k:'woche', v:{d:'Serie 2', n:4}} : null"); ok(!wahl('{}'), 'coBanHits sperrt');
  a.noErrors();
});

test('5.0, 5.2, 5.3, 5.4: Bedingungen für Fitness, Ziel, Wochenfortschritt; krank oder Schmerzen in 14 Tagen sperren', async () => {
  const a = await caApp();
  a.$("window.caC = [50, 47, 44]; vzRows = () => ({rows:[0, 7, 14].map((d, i) => ({day:iso(-d), ctl:window.caC[i]}))}); window.caT = {planned:100, act:90}; xrWeekTss = () => window.caT");
  const form = fr => caJ(a, `coPosForm({datentage:60, _i:{}, form:{frische:${fr}}})`);
  eq(form(-5), {k:'form', v:{}}, 'steigt um 6'); eq(form(-20), {k:'form', v:{}}); eq(form(-21), null, 'Frische unter −20');
  a.$('window.caC = [56, 50, 45]'); eq(form(-5), null, 'mehr als 10 Punkte in 14 Tagen'); a.$('window.caC = [55, 50, 45]'); eq(form(-5), {k:'form', v:{}}, 'genau 10');
  a.$('window.caT = {planned:100, act:111}'); eq(form(-5), null, 'laufende Woche über 110 %'); a.$('window.caT = {planned:100, act:110}'); eq(form(-5), {k:'form', v:{}});
  a.$('window.caW = S.wk; S.wk = 3; S.p.wh = {2:{w:2, n:4, nd:4, pt:200}}; S.man = [{id:"m1", ts:"2026-11-01T10:00:00", day:addD(wkStart(S.p, 2), 2), tss:230}]');
  eq(a.$('coPosUeber(true)'), true); eq(form(-5), null, 'Vorwoche über 110 %'); a.$('S.man[0].tss = 220'); eq(a.$('coPosUeber(true)'), false); eq(form(-5), {k:'form', v:{}});
  a.$('S.p.wh = {}'); eq(a.$('coPosUeber(true)'), null); eq(form(-5), null, 'Vorwoche unbekannt: nichts'); a.$('S.wk = window.caW; S.man = []; S.p.wh = {}');
  /* Wochenfortschritt */
  a.$('impBal = () => ({lost:0}); S.done = {0:true, 1:true}; S.plan[0] = ' + CA_BASE + '; S.plan[1] = ' + CA_BASE);
  eq(caJ(a, 'coPosWoche()').k, 'woche'); a.$('window.caT = {planned:100, act:115}'); eq(caJ(a, 'coPosWoche()'), null, 'über 110 % des Plans: kein Lob'); a.$('window.caT = {planned:100, act:90}');
  /* Ziel */
  a.$("window.caE = {n7:3, d7:3, n28:10, d28:8}; coErf = () => window.caE; impact = () => null; window.caN = [{lv:1}]; planCheck = () => ({notes:window.caN})");
  const ziel = () => caJ(a, "coPosZiel({plan:{eventArt:'event', eventInTagen:36}, erfuellung:{n7:3, d7:3}}, 0)");
  eq(ziel(), {k:'ziel', v:{wo:5, ev:'Event'}}); a.$('window.caE.d28 = 7'); eq(ziel(), null, 'unter 80 %'); a.$('window.caE = {n7:3, d7:3, n28:5, d28:5}'); eq(ziel(), null, 'weniger als 6 geplant');
  a.$('window.caE = {n7:3, d7:3, n28:10, d28:10}; window.caN = [{lv:2}]'); eq(ziel(), null, 'Ziel-Check Stufe 2');
  /* krank, Schmerzen */
  const frei = () => a.$("coPosFrei({_i:{ovl:[], yd:{}, ill:{}}, morgen:{n:0}}, {id:'OK'})");
  a.$('window.caS = []; sickReps = () => window.caS'); eq(frei(), true);
  a.$("window.caS = [{d:iso(-10), lv:'sick'}]"); eq(frei(), false, 'krank vor 10 Tagen'); a.$("window.caS = [{d:iso(-14), lv:'inj'}]"); eq(frei(), false, 'Schmerzen vor 14 Tagen');
  a.$("window.caS = [{d:iso(-15), lv:'sick'}, {d:iso(-10), lv:'neck'}]"); eq(frei(), true, 'älter als 14 Tage, erkältet nur 3 Tage');
  a.noErrors();
});

test('5.5: Folgesatz bei „Hart“ nach Planstand; Hilfszeile an Intervall- und Long-Ride-Tagen; EN „As planned“', async () => {
  const a = await caApp(); const f = adj => a.$(`coFahrtFolge({adj:${JSON.stringify(adj)}, x:{t:'base'}, acts:[]}, {u:'U11'}, {naechste:null}, 0)`);
  eq(f('Deshalb hat die App „Sweet Spot 3×12“ am Freitag angepasst: ein Intervall weniger. Rückgängig auf Heute.'), 'Die nächste harte Einheit ist etwas gekürzt. Rückgängig ist möglich.');
  eq(f('Vorschlag: „Sweet Spot 3×12“ am Samstag kürzen.'), 'Zu dieser Fahrt gibt es einen Vorschlag. Du entscheidest.'); eq(f('Der Plan läuft wie vorgesehen weiter.'), 'Fühlst du dich morgen noch so, wähle „Heute anpassen“.');
  eq(a.$("coFahrtFolge({adj:'', x:{t:'base'}, acts:[['x', 'mfSoften(5)', 0]]}, {u:'U11'}, {naechste:null}, 1)"), "There's a suggestion for this ride. Your call.");
  a.$(CA_EXE); a.page(null); ok(a.w.document.getElementById('fx-corpeh'), 'Hilfszeile bei Intervallen'); ok(/Wie war’s\?\s+Gemessen an dem, was die Einheit verlangt\.\s+Leicht\s+Passend\s+Hart/.test(caCard(a)), caCard(a));
  await a.en(); ok(/Compared with what the session asks for\./.test(caCard(a)) && /As planned/.test(caCard(a)) && !/Right/.test(caCard(a)), caCard(a)); a.noErrors();
  const b = await caApp({unit:CA_BASE}); b.$(CA_EXE); b.page(null); ok(b.w.document.getElementById('fx-corpe') && !b.w.document.getElementById('fx-corpeh'), 'lockere Einheit: keine Hilfszeile'); b.noErrors();
});

test('5.5: „Hart“ kürzt die nächste harte Einheit einmal; Wechsel auf „Passend“ lässt die Kürzung stehen und nennt den Weg zurück', async () => {
  const a = await caApp({unit:CA_BASE, morgen:CA_SST}); a.$(CA_EXE); a.page(null);
  a.w.coRpeSet('h'); await a.tick(30); const e = () => caJ(a, "(() => { const e = S.p.exe[S.wk + '-3']; return {rpe:e.rpe, adj:e.adj || '', soft:e.soft || 0, k:coRpeStufe(e)}; })()");
  eq(e().k, 'h'); const cut = caJ(a, '[S.plan[4].adapted || false, S.plan[4].n, S.plan[4].m]');
  if (/^Deshalb/.test(e().adj)) {
    ok(cut[0] && /reduziert/.test(cut[1]), 'gekürzt: ' + cut); ok(/Die nächste harte Einheit ist etwas gekürzt\. Rückgängig ist möglich\./.test(caCard(a)) && /Plan angepasst/.test(caCard(a)) && !a.w.document.getElementById('fx-corpek'), caCard(a));
    a.w.coRpeSet('p'); await a.tick(30); eq(e().k, 'p'); eq(caJ(a, '[S.plan[4].adapted || false, S.plan[4].n, S.plan[4].m]'), cut, 'Kürzung bleibt');
    eq(a.$("document.getElementById('fx-corpek').innerText"), 'Die Kürzung von „Sweet Spot 3 × 12“ bleibt. Rückgängig ist möglich.');
    a.w.coRpeSet('h'); await a.tick(30); eq(caJ(a, '[S.plan[4].adapted || false, S.plan[4].n, S.plan[4].m]'), cut, 'kein zweites Kürzen');
    a.w.coRpeSet('l'); await a.tick(30); await a.en(); eq(a.$("document.getElementById('fx-corpek').innerText"), '“Sweet Spot 3 × 12” stays shortened. You can undo this.');
  } else ok(/^Vorschlag:/.test(e().adj) && /Zu dieser Fahrt gibt es einen Vorschlag\. Du entscheidest\./.test(caCard(a)), 'Vorschlag statt Kürzung: ' + e().adj + ' | ' + caCard(a));
  a.noErrors();
});

test('5.6: „Richtig Bock“: kein Plus nach einem Ausfall gestern; Texte am harten Tag, lockeren Tag und vor dem Fitness-Check', async () => {
  const a = await caApp({unit:CA_BASE, morgen:'{...REST}'}); a.w.coAwTip('bock'); await a.tick(30);
  ok(caJ(a, 'coFitPlus(coPack())'), 'Grundlage, alles erfüllt: Plus'); ok(/Min\. länger fahren/.test(caCard(a)), caCard(a));
  a.$('coPack = (f => () => { const p = f(); if (p) p._i.yd = {...p._i.yd, miss:true}; return p; })(coPack); render()');
  eq(caJ(a, 'coFitPlus(coPack())'), null, 'gestern ausgefallen: kein Plus'); ok(!/länger fahren/.test(caCard(a)), caCard(a)); a.noErrors();
  const b = await caApp(); ok(/Richtig Bock/.test(caCard(b)), 'Kachel am harten Tag'); b.w.coAwTip('bock'); await b.tick(30);
  ok(/Gute Voraussetzung\. Fahr (die Einheit|„Sweet Spot 3 × 12“) genau nach Vorgabe/.test(caCard(b)) && !/länger fahren/.test(caCard(b)), caCard(b)); b.noErrors();
  const c = await caApp({unit:CA_BASE, morgen:CA_SST}); c.w.coAwTip('bock'); await c.tick(30); c.w.coTake('keep'); await c.tick(30); ok(/Schön\./.test(caCard(c)) && !/länger fahren|reicht der Plan/.test(caCard(c)), caCard(c)); c.noErrors();
  const d = await caApp({unit:"D('base', 'Grundlage Z2', 75, 56, 72, '90 U/min', 'x', 'y')", morgen:'{...REST}'}); d.w.coAwTip('bock'); await d.tick(30); d.w.coTake('keep'); await d.tick(30);
  ok(/Schön\. Nimm den Schwung mit in „Grundlage Z2“, 75 Minuten\./.test(caCard(d)), caCard(d)); d.noErrors();
  eq(a.$("coKernLage({_i:{fit:true}, einheit:{test:true, t:'test'}}, {id:'R5f', fv:'hard'})"), 'fTest'); eq(a.$("coKernLage({_i:{fit:true}, einheit:{t:'sst'}}, {id:'R5f', fv:'hard'})"), 'fHard');
  /* Ruhetag und krank: keine Kachel */
  const r = await caApp({unit:'{...REST}'}); ok(!/Richtig Bock/.test(caCard(r)) && /Gut erholt/.test(caCard(r)), caCard(r)); r.$("feelDay(3, 'sick')"); ok(!/Richtig Bock|Bin bereit/.test(caCard(r)), caCard(r)); r.noErrors();
});

test('5.7: „Befinden“ an jedem Tag erreichbar (nach der Fahrt, am Ruhetag); „krank“ nach der Fahrt löscht die Fahrt nicht', async () => {
  const hero = a => a.$("document.querySelector('section.hero').innerText");
  const a = await caApp(); ok(!a.w.document.getElementById('hero-feel0') && /Befinden/.test(hero(a)), 'offener Tag: der normale Knopf');
  a.$(CA_EXE); a.page(null); const b0 = a.w.document.getElementById('hero-feel0'); ok(b0 && b0.offsetHeight >= 44, 'nach der Fahrt: Befinden heute, Tippfläche'); ok(/Befinden heute/.test(hero(a)), hero(a));
  b0.click(); ok(/Wie geht es dir heute\?/.test(a.$("document.querySelector('.hpane .feelb').innerText")), 'Abfrage für heute');
  a.$("feelMsg=null;feelDay(3, 'sick')"); await a.tick(30);
  eq(caJ(a, "[!!S.p.exe[S.wk + '-3'], !!S.done[3], S.plan[3].feel, !!S.plan[3].orig]"), [true, true, 'sick', true], 'Fahrt bleibt');
  ok(/Fahrt gespeichert\./.test(caCard(a)), 'U0: ' + caCard(a)); ok(/Wieder fit\?/.test(hero(a)), 'Weg zurück: ' + hero(a)); ok(/Sweet Spot|Grundlage/.test(a.$("JSON.stringify(S.plan[4])")), 'Folgetag bleibt Einheit');
  a.noErrors();
  const r = await caApp({unit:'{...REST}'}); ok(r.w.document.getElementById('hero-feel0'), 'reiner Ruhetag'); r.w.document.getElementById('hero-feel0').click();
  ok(/Wie geht es dir heute\?/.test(r.$("document.querySelector('.hpane .feelb').innerText"))); r.$("feelMsg=null;feelDay(3, 'sick')"); await r.tick(30); eq(r.$('S.plan[3].feel'), 'sick'); ok(/Wieder fit\?/.test(hero(r)), hero(r));
  await r.en(); ok(/Fit again\?/.test(hero(r)), hero(r)); r.noErrors();
  const w = await caApp(); w.$('S.plan.forEach((x, i) => { if (x && x.m > 0) S.done[i] = true; }); strMap = {}; mobMap = {}; save(); render()');
  if (/Alles erledigt/.test(hero(w))) { ok(w.w.document.getElementById('hero-feel0'), 'Woche erledigt'); w.w.document.getElementById('hero-feel0').click(); ok(w.w.document.querySelector('.hpane .feelb'), 'Abfrage'); }
  w.noErrors();
});

test('5.7: nach „Noch krank“ nennt die Karte die Änderung und den Weg zurück; Sicherheitssätze bleiben', async () => {
  const a = await caApp(); a.setNow(at(2026, 11, 11)); a.$("feelDay(todayIdx(), 'sick')"); a.setNow(caThu); a.page(null);
  ok(/Wie geht es dir heute\?/.test(caCard(a)) && /Nur wenn du seit 24 Stunden fieberfrei bist\./.test(caCard(a)), caCard(a)); ok(!a.w.document.getElementById('fx-coillk'));
  a.w.coIllTip('sick'); await a.tick(30); eq(a.$('S.plan[3].feel'), 'sick');
  eq(a.$("document.getElementById('fx-coillk').innerText"), 'Krank eingetragen: Heute ist Ruhetag. Versehen? „Wieder fit?“ auf der Heute-Karte nimmt es zurück.');
  ok(/Du bist krank gemeldet\. Heute ist Ruhetag\./.test(caCard(a)), caCard(a)); ok(/Wieder fit\?/.test(a.$("document.querySelector('section.hero').innerText")));
  await a.en(); eq(a.$("document.getElementById('fx-coillk').innerText"), 'Logged as ill: today is a rest day. By mistake? “Fit again?” on the Today card undoes it.'); a.noErrors();
  const b = await caApp(); b.$("feelDay(3, 'sick')"); ok(!b.w.document.getElementById('fx-coillk'), 'krank über das Befinden: keine Zeile'); b.noErrors();
});

test('5.8: Antwort auf „Bin bereit“ nach Einheit: Tapering und Erholungswoche locker oder mit Intervallen, Fitness-Check nach Testart', async () => {
  const a = await caApp(); a.$("S.coach.fit = iso(0); S.coach.fitArt = 'bereit'");
  const satz = (i, e, L) => a.$(`coBereitSatz({_i:{fit:true, ...${i}}, einheit:${e}, sprache:'${L ? 'en' : 'de'}'}, {id:'OK'})`), inn = (k, s, L) => a.$(`CO_BEREIT.${k}.map(q => q[${L ? 1 : 0}]).includes(${JSON.stringify(s)})`);
  for (const L of [0, 1]) {
    ok(inn('taper', satz('{taper:true}', "{t:'base'}", L), L), 'Tapering locker'); ok(inn('taperIv', satz('{taper:true}', "{t:'vo2'}", L), L), 'Tapering Intervalle');
    ok(inn('recw', satz('{rec:true}', "{t:'base'}", L), L), 'Erholungswoche locker'); ok(inn('recwIv', satz('{rec:true}', "{t:'sst'}", L), L), 'Erholungswoche Intervalle');
    a.$("S.p.testArt = '20'"); ok(inn('test', satz('{rec:true}', "{t:'test', test:true}", L), L), '20-Min-Test'); a.$("S.p.testArt = 'ramp'"); ok(inn('ramp', satz('{taper:true}', "{t:'test', test:true}", L), L), 'Rampentest');
    ok(inn('sst', satz('{}', "{t:'sst'}", L), L)); eq(satz('{xAd:true}', "{t:'sst'}", L), '', 'angepasste harte Einheit: kein Satz');
  }
  ok(!/locker bleiben|stay easy/.test(a.$('JSON.stringify([CO_BEREIT.taper, CO_BEREIT.taperIv])')) && !/Heute bewusst locker/.test(a.$('JSON.stringify(CO_BEREIT.recwIv)')) && !/hilft der Erholung|atme ruhig|zum Ende hin steigern/.test(a.$('JSON.stringify(CO_BEREIT)')));
  a.noErrors();
});

test('E4 und Tag frei: Kachel „Heute anpassen“ (EN „Adjust today“); nach übernommenem freien Tag keine Ruhetag-Kacheln, nur „Rückgängig“', async () => {
  const a = await caApp(); const p0 = a.$('JSON.stringify(S.plan)');
  ok(/Bin bereit\s+Richtig Bock\s+Heute anpassen/.test(caCard(a)) && !/Plan anpassen/.test(caCard(a)), caCard(a));
  ok(/„Heute anpassen“/.test(a.$("JSON.stringify(DYK.find(q => q[0] === 'coantw'))")) && /„Heute anpassen“/.test(a.$('WN_DATA[APP_VERSION][0].de')) && /“Adjust today”/.test(a.$('WN_DATA[APP_VERSION][0].en')), 'Hinweis und Neuigkeiten');
  a.w.coAwTip('anders'); await a.tick(30); ok(/Was passt heute nicht\?\s+Bin müde\s+Bin krank/.test(caCard(a)), 'müde und krank zuerst: ' + caCard(a));
  a.w.coAwTip('geht'); await a.tick(30); a.w.coAwGehtFrei(); await a.tick(30); a.w.coAwGehtJa(); await a.tick(60);
  ok(a.$('JSON.stringify(S.plan)') !== p0 && !(a.$('S.plan[3].m') > 0), 'heute frei');
  ok(/Heute (ist )?frei/.test(caCard(a)) && !/Gut erholt|Noch müde|Bin bereit/.test(caCard(a)), caCard(a));
  eq(a.$("[...document.querySelectorAll('#fx-cocard .cokach button')].map(b => b.innerText.trim()).join('|')"), 'Rückgängig'); ok(a.$("document.querySelector('#fx-coawu button').offsetHeight") >= 44);
  ok(a.$('coAwUndoOk()') && /^Antwort an den Coach: /.test(a.$('bkUndo.why')), 'Schnappschuss der Antwort');
  a.$('window.caU = 0; bkUndoGo = () => { window.caU++; }'); a.w.document.querySelector('#fx-coawu button').click(); eq(a.$('window.caU'), 1, 'Knopf nimmt den Schnappschuss');
  const v = await a.$('bkGet(bkUndo.k)');
  /* ohne Schnappschuss (z. B. nach einem Neustart): kein Knopf, die Bestätigung bleibt, keine Ruhetag-Kacheln */
  a.$('bkUndo = null; render()'); ok(!a.w.document.getElementById('fx-coawu') && !/Gut erholt/.test(caCard(a)), caCard(a)); a.noErrors();
  a.w.bkWriteRaw(v); const b = await boot({now:caThu, store:a.store()}); eq(b.$('JSON.stringify(S.plan)'), p0, 'Rückgängig stellt den Plan her'); b.$('S.hlthOk = true; save()'); b.page(null);
  ok(/Heute anpassen/.test(caCard(b)), caCard(b)); await b.en(); ok(/Ready\s+Fired up\s+Adjust today/.test(caCard(b)), caCard(b)); b.noErrors();
});
