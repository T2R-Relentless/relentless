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
  /* F60: Diese Tests prüfen die Fahrt-Rückmeldung der Karte (coFahrtRm/coFahrtUi). Sie steht nur, wenn keine Auswertung „Deine Fahrt“
     da ist (z. B. Fahrt unter 20 Minuten); die Auswertung in der Karte prüft fahrt-auswertung.test.js. */
  if (!o.dfx) a.$('dfxAkt = () => null');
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
      Object.entries(CO_FAHRT).forEach(([k, A]) => A.forEach(s => chk(coFill(s[L], {n:2, N:3, k:1}), L, {health:true})));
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
  eq(f('Vorschlag: „Sweet Spot 3×12“ am Samstag kürzen.'), 'Zu dieser Fahrt gibt es einen Vorschlag. Du entscheidest.'); eq(f('Der Plan läuft wie vorgesehen weiter.'), 'Fühlst du dich morgen noch so, wähle in der Coach-Karte „Heute anpassen“.');
  eq(a.$("coFahrtFolge({adj:'', x:{t:'base'}, acts:[['x', 'mfSoften(5)', 0]]}, {u:'U11'}, {naechste:null}, 1)"), "There's a suggestion for this ride. Your call.");
  a.$(CA_EXE); a.page(null); ok(!a.w.document.getElementById('fx-corpeh'), 'keine Hilfszeile mehr bei Intervallen'); ok(/Wie anstrengend war’s\?\s+Leicht\s+Passend\s+Hart/.test(caCard(a)), caCard(a));
  await a.en(); ok(!/Compared with what the session asks for\./.test(caCard(a)) && /As planned/.test(caCard(a)) && !/Right/.test(caCard(a)), caCard(a)); a.noErrors();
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
  eq(caJ(a, "[!!S.p.exe[S.wk + '-3'], !!S.done[3], S.plan[3].feel, !!S.plan[3].orig, S.plan[3].n, S.plan[3].m]"), [true, true, 'sick', false, 'Sweet Spot 3×12', 75], 'Fahrt bleibt, die gefahrene Einheit wird nicht umgeschrieben (Teil 6)');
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
  ok(/„Heute anpassen“/.test(a.$("JSON.stringify(DYK.find(q => q[0] === 'coantw'))")) && /„Heute anpassen“/.test(a.$("WN_DATA['239'][0].de")) && /“Adjust today”/.test(a.$("WN_DATA['239'][0].en")), 'Hinweis und Neuigkeiten');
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

/* ---------- Ergänzungen zu Teil 1 bis 4 (Kernsatz, Kacheln, Antworten mit Rückgängig, Krankheits-Frage, Fahrt-Rückmeldung,
   Gedächtnis, Häufung „Keine Lust“, positive Zeile in der Karte). CO_SC, coApp, coRun kommen aus coach.test.js, fpApp, fpBase,
   fpVo2 aus fit-puls.test.js (beide werden in index.html vorher geladen). ---------- */
const caFri = at(2026, 11, 13);
const CA_LONG = "D('long', 'Long Ride', 180, 56, 75, '85 U/min', 'x', 'y')";
const CA_REC = "D('rec', 'Rekom', 40, 45, 55, '90 U/min', 'x', 'y')";
const CA_TEST = "{...D('test', 'Fitness-Check', 60, 95, 105, '90 U/min', 'x', 'y'), test:true}";
const caIv = (t, n, reps, work, lo, hi) => `{...D('${t}', '${n} ${reps}×${work}', ${15 + reps * work + (reps - 1) * 4 + 10}, ${lo}, ${hi}, '90 U/min', 'x', 'y'), iv:{wu:15, reps:${reps}, work:${work}, rest:4, lo:${lo}, hi:${hi}, cd:10}}`;
/* Wörter eines Satzes: durch Leerraum getrennte Teile mit Buchstabe oder Ziffer (eigene Zählung, nicht die der App) */
const caWords = s => String(s || '').trim().split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;
const caW375 = async a => { a.f.style.width = '375px'; a.f.parentNode.style.width = '375px'; await a.tick(60); };
/* Planstand für den Vergleich vor und nach „Rückgängig“ (Schlüssel sortiert) */
const caN = v => JSON.parse(stable(v));
/* F90: S.p.pp (Plan-Abgleich) rechnet ppRun('start') bei jedem Start neu: Urteil, Wochenstände und Merker sind abgeleitet und gehören nicht zur
   Planänderung. Verglichen werden davon weiter der Vorschlag (v) und die Liste für „Zurücknehmen“ (aus): Sie müssen ein Rückgängig überstehen. */
const caOhnePp = s => { if (s && s.p) { const q = s.p.pp; delete s.p.pp; s.ppV = (q && q.v) || null; s.ppAus = (q && q.aus) || []; } return s; };
const caSt = a => stable(caOhnePp(JSON.parse(a.$('JSON.stringify({plan:S.plan, p:S.p, ov:S.ov || null, blocked:S.blocked || null, done:S.done || null})'))));
/* Schnappschuss der letzten Planänderung zurückspielen (wie „Rückgängig“ in der Leiste) und neu starten */
async function caBack(a, now){ const v = await a.$('bkGet(bkUndo.k)'); ok(v && v.state, 'Schnappschuss im Gerät'); a.w.bkWriteRaw(v); return boot({now:now || caThu, store:a.store()}); }
/* Paket der App für diesen Test verändern (mod: Funktionstext pk => {…}) */
const caMod = (a, m) => a.$(`coPack = (f => () => { const pk = f(); (${m})(pk); return pk; })(coPack)`);
/* Bewertung einer Fahrt von heute mit Abweichungen o (Objekt-Text) */
const caExe = o => `(() => { S.p.exe = S.p.exe || {}; const i = todayIdx(), x = S.plan[i]; S.p.exe[S.wk + '-' + i] = Object.assign({n:'Feierabendrunde', day:iso(0), km:38.2, sec:x.m * 60, tss:60, np:180, hasP:true, dr:1, iv:null, score:92, grade:'Sehr gut umgesetzt', verdict:'ok', msgs:[], acts:[], plan:x.n, pm:x.m, at:Date.now(), rid:'car', hrAvg:140, a:{n:'Feierabendrunde', day:iso(0), km:38.2, sec:x.m * 60, tss:60, np:180}, x:{t:x.t, n:x.n, m:x.m, lo:x.lo, hi:x.hi, iv:x.iv || null}}, ${o || '{}'}); S.done[i] = true; save(); })()`;
const caExtra = (id, cls, n) => `(() => { S.p.extra = S.p.extra || {}; S.p.extra['${id}'] = {id:'${id}', n:'Abendrunde', day:iso(0), w:S.wk, i:todayIdx(), cls:'${cls}', sec:3600, tss:40, at:Date.now() + ${n || 0}, msgs:[]}; save(); })()`;
const caKern = a => a.$("(document.getElementById('fx-cokern') || {innerText:''}).innerText.trim()");
const caRm = a => caJ(a, "(S.p.exe || {})[S.wk + '-' + todayIdx()].rm");
/* Kacheln und übrige Tippflächen der Karte mit Maßen */
const caDom = a => caJ(a, `(() => { const c = document.getElementById('fx-cocard'), cr = c.getBoundingClientRect(), r = b => { const q = b.getBoundingClientRect(); return {t:b.innerText.trim().replace(/\\s+/g, ' ').slice(0, 30), w:Math.round(q.width * 10) / 10, h:Math.round(q.height * 10) / 10, in:q.left >= cr.left - .5 && q.right <= cr.right + .5, main:b.classList.contains('btn')}; };
  return {G:[...c.querySelectorAll('.cokach')].map(g => [...g.querySelectorAll('button')].map(r)), alle:[...c.querySelectorAll('button, summary, a[href], input, select')].filter(b => b.getClientRects().length).map(r), txt:c.innerText}; })()`);
/* Lagen der Karte: [Name, erwartete Regel oder null, Aufbau] */
const caSick1 = async lv => { const a = await caApp(); a.setNow(at(2026, 11, 11)); a.$(`feelDay(todayIdx(), '${lv}')`); a.setNow(caThu); a.page(null); return a; };
const CA_LAGEN = {
  normal:['R5a', () => caApp()], grundlage:['R5a', () => caApp({unit:CA_BASE})], ruhetag:['RT', () => caApp({unit:'{...REST}'})], check:['R5a', () => caApp({unit:CA_TEST})],
  krank0:['R0k', async () => { const a = await caApp(); a.$("feelDay(3, 'sick')"); return a; }], krank1:['R0k', () => caSick1('sick')],
  erkaeltet:['R0e', async () => { const a = await caApp(); a.$("feelDay(3, 'neck')"); return a; }], erkaeltet1:['R0e', () => caSick1('neck')],
  schmerzen:['R0v', async () => { const a = await caApp(); a.$("feelDay(3, 'inj')"); return a; }],
  muede:['R5', async () => { const a = await caApp(); a.$("feelDay(3, 'tired')"); return a; }],
  ueberlastung:['R2', async () => { const a = await caApp(); caMod(a, "pk => { pk._i.ovl = ['a', 'b']; }"); return a; }],
  pause:['R1', async () => { const a = await caApp(); caMod(a, "pk => { pk._i.gap = {g:9, L:'2026-11-02'}; }"); return a; }],
  morgen1:['R4a', async () => { const a = await caApp(); caMod(a, CO_SC.r4a); return a; }],
  morgen2:['R4b', async () => { const a = await caApp(); a.$('S.coach.auto = false'); caMod(a, CO_SC.r4b); return a; }],
  frische:['R6', async () => { const a = await caApp(); a.$('S.coach.auto = false'); caMod(a, CO_SC.r6); return a; }],
  gestern:['R7', async () => { const a = await caApp(); a.$('S.coach.auto = false'); caMod(a, CO_SC.r7); return a; }],
  sturm:['R3', async () => { const a = await caApp(); caMod(a, CO_SC.r3); return a; }], hitze:['R8', async () => { const a = await caApp(); caMod(a, CO_SC.r8); return a; }],
  kalt:['R9', async () => { const a = await caApp(); caMod(a, CO_SC.r9.replace("pk.befinden = 'tired';", '')); return a; }],
  tapering:['TP', async () => { const a = await caApp(); caMod(a, 'pk => { pk._i.taper = true; }'); return a; }],
  puls:['R4p', async () => { const a = await fpApp({unit:fpBase(90)}); a.$(fpVo2(9)); a.$('S.hlthOk = true; save()'); return a; }],
  fahrt:[null, async () => { const a = await caApp(); a.$(caExe('{iv:[{st:"in"}, {st:"in"}, {st:"in"}]}')); return a; }], haken:[null, async () => { const a = await caApp(); a.$('S.done[3] = true; save()'); return a; }],
  bereit:['R5f', async () => { const a = await caApp(); a.w.coAwTip('bereit'); return a; }], bock:['R5f', async () => { const a = await caApp(); a.w.coAwTip('bock'); return a; }],
  plus:['R5f', async () => { const a = await caApp({unit:CA_BASE, morgen:'{...REST}'}); a.w.coAwTip('bock'); return a; }],
  gekuerzt:[null, async () => { const a = await caApp(); a.w.coAwTip('anders'); a.w.coAwTip('zeit'); a.w.coAwZeit(45); a.w.coAwZeitJa(); return a; }],
  frei:[null, async () => { const a = await caApp(); a.w.coAwTip('anders'); a.w.coAwTip('geht'); a.w.coAwGehtFrei(); a.w.coAwGehtJa(); return a; }]};

test('4, 4.3: Kernsatz höchstens 15 Wörter für alle Regeln aus CO_SC, alle Töne, Deutsch und Englisch; ohne unerklärte Abkürzung; lange Titel', async () => {
  const bad = [], abk = /\b(TSS|IF|NP|TSB|HRV|CTL|ATL)\b/;
  for (const lg of ['de', 'en']) {
    const a = await coApp(); if (lg === 'en') await a.en();
    for (const ton of ['kumpel', 'antreiber', 'sachlich']) { a.$(`S.coach.ton = '${ton}'`);
      for (const [k, mod] of Object.entries(CO_SC)) { const {rep} = coRun(a, mod), n = caWords(rep.kern);
        if (!rep.kern || n > 15) bad.push(`${lg}/${ton}/${k}: ${n} Wörter: ${rep.kern}`); if (abk.test(rep.kern)) bad.push(`${lg}/${ton}/${k}: Abkürzung: ${rep.kern}`); } }
    /* weitere Lagen: krank, erkältet, Schmerzen, Pause, Überlastung, Tapering, „Fit“, lange Titel */
    for (const [k, pre, mod] of [['krank', "feelDay(3, 'sick')"], ['erkältet', "feelDay(3, 'neck')"], ['Schmerzen', "feelDay(3, 'inj')"], ['müde', "feelDay(3, 'tired')"], ['Pause', '', "pk => { pk._i.gap = {g:9, L:'2026-11-02'}; }"],
      ['Überlastung', '', "pk => { pk._i.ovl = ['a', 'b']; }"], ['Tapering', '', 'pk => { pk._i.taper = true; }'], ['fit', "coFitMark(3, '')"], ['bereit', "coFitMark(3, 'bereit')"], ['erledigt', 'S.done[3] = true; save()'],
      ['langer Titel', "S.plan[3] = {...S.plan[3], n:'Schwelle über und unter der Schwelle 4×8 mit Antritten (reduziert)'}; S.plan[4] = {...S.plan[4], n:'Grundlage mit Trittfrequenz-Pyramide und drei Sprints'}; save()"],
      ['langer Titel, Ruhetag', "S.plan[4] = {...S.plan[4], n:'Grundlage mit Trittfrequenz-Pyramide und drei kurzen Sprints am Ende'}; S.plan[3] = {...REST}; save()"]]) {
      const b = await coApp(); if (lg === 'en') await b.en(); if (pre) b.$(pre); const {rep} = coRun(b, mod), n = caWords(rep.kern);
      if (!rep.kern || n > 15) bad.push(`${lg}/${k}: ${n} Wörter: ${rep.kern}`); if (abk.test(rep.kern)) bad.push(`${lg}/${k}: Abkürzung: ${rep.kern}`); b.noErrors();
    }
    a.noErrors();
  }
  eq(bad, [], 'Kernsatz');
});

test('4.1, 3.3: Sicherheitssätze stehen bei zugeklapptem „Mehr“ sichtbar in der Karte, Deutsch und Englisch', async () => {
  const S0 = {
    krank0:[/Du bist krank gemeldet\. Heute ist Ruhetag\./, /lass dich ärztlich beraten/, /You logged that you're ill\. Today is a rest day\./, /get medical advice/],
    krank1:[/Hast du noch Fieber, ist heute Ruhetag\./, /„Wieder gesund“: Nur wenn du seit 24 Stunden fieberfrei bist\./, /If you still have a fever, today is a rest day\./, /Only if you've been fever-free for 24 hours\./],
    erkaeltet:[/Leicht erkältet: heute nur locker/, /Kommen Fieber oder Beschwerden unterhalb des Halses dazu, stell auf „Krank“ um\./, /Mild cold: easy only today/, /below the neck/],
    schmerzen:[/Heute geht Besserung vor\./, /ärztlich oder physiotherapeutisch abklären/, /Getting better comes first today\./, /doctor or physio/i],
    sturm:[/Heute nicht draußen fahren/, /Böen bis 72 km\/h zwischen 17 und 19 Uhr/, /No riding outside today/, /gusts up to 72 km\/h between/],
    hitze:[/Heute wird es heiß: bis 31 °C\./, /mehr trinken/, /It gets hot today: up to 31 °C\./, /drink more/],
    puls:[/Dein Puls war zuletzt höher als üblich\. Heute lieber ruhiger\./, /Kein Ersatz für ärztlichen Rat\. Bei Brustschmerz, Atemnot, Herzstolpern oder Schwindel: aufhören und ärztlich abklären lassen\./, /Your heart rate was higher than usual lately/, /Not a substitute for medical advice/]};
  for (const [k, R4] of Object.entries(S0)) {
    const a = await CA_LAGEN[k][1](); a.page(null); eq(a.$('coRule(coPack()).id'), CA_LAGEN[k][0], k);
    const zu = () => a.$("(() => { const d = document.getElementById('fx-comehr'); return !d || !d.open; })()"), mehr = () => a.$("(document.getElementById('fx-comehr') || {textContent:''}).textContent");
    ok(zu(), k + ': „Mehr“ zugeklappt'); let c = caCard(a); ok(R4[0].test(c) && R4[1].test(c), `${k}: sichtbar: ${c}`); ok(!R4[1].test(mehr()), k + ': nicht unter „Mehr“');
    await a.en(); await a.tick(30); c = caCard(a); ok(R4[2].test(c) && R4[3].test(c), `${k} EN: ${c}`); ok(zu(), k + ' EN: zugeklappt'); a.noErrors();
  }
  /* nach „Wieder gesund“: Warnsatz und fieberfrei-Zeile bleiben; nach „Noch angeschlagen“ („Verstanden“) ebenso */
  const g = await caSick1('sick'); g.w.coIllTip('well'); await g.tick(30);
  ok(/Kommen Fieber, Brustschmerz, Atemnot oder Herzstolpern dazu, hör auf und lass dich ärztlich beraten\./.test(caCard(g)) && /Nur wenn du seit 24 Stunden fieberfrei bist\./.test(caCard(g)), caCard(g));
  g.w.coIllTip('well'); g.w.coIllTip('ack'); await g.tick(30); ok(/Hast du noch Fieber, ist heute Ruhetag\./.test(caCard(g)) && /Nur wenn du seit 24 Stunden fieberfrei bist\./.test(caCard(g)), 'nach der Antwort: ' + caCard(g)); g.noErrors();
});

test('4.2: „Mehr“ enthält den bisherigen Bericht (Begründung, Einheit, Spruch), ist zugeklappt und bleibt nach dem Aufklappen offen', async () => {
  const a = await caApp(); const rep = caJ(a, '(() => { const pk = coPack(); return coReport(pk, coRule(pk)); })()');
  ok(rep.insight && rep.einheit && rep.spruch, 'Bericht vorhanden'); const d = () => a.w.document.getElementById('fx-comehr');
  ok(d() && !d().open, 'zugeklappt'); ok(rep.mehrI && !caCard(a).includes(rep.mehrI) && !caCard(a).includes(rep.spruch), 'Bericht steht nicht offen in der Karte');
  /* F87: ohne Trend- und Formsatz (rep.mehrI), rep.insight bleibt für Steckbrief und KI-Spruch vollständig */
  ok(rep.insight.length > rep.mehrI.length && !d().textContent.includes(rep.insight), 'Formsatz fehlt in der Karte');
  for (const s of [rep.mehrI, rep.einheit, rep.spruch]) ok(d().textContent.includes(s), 'unter „Mehr“: ' + s);
  eq(a.$("document.querySelector('#fx-comehr summary').innerText.trim()"), 'Mehr'); ok(a.$("document.querySelector('#fx-comehr summary').getBoundingClientRect().height") >= 44, 'Tippfläche');
  d().open = true; d().dispatchEvent(new a.w.Event('toggle')); await a.tick(30); a.w.render(); ok(d().open, 'bleibt nach dem Neuaufbau offen'); ok(caCard(a).includes(rep.mehrI), 'aufgeklappt lesbar');
  /* der Kernsatz steht nur einmal und nicht im „Mehr“ */
  eq(a.$("document.querySelectorAll('#fx-cokern').length"), 1); await a.en(); eq(a.$("document.querySelector('#fx-comehr summary').innerText.trim()"), 'More'); a.noErrors();
  /* ruhiger Modus: kein Spruch, auch nicht unter „Mehr“ */
  const k = await caSick1('sick'); ok(!/Intervalle wissen|Ausreden/.test(k.$("(document.getElementById('fx-comehr') || {textContent:''}).textContent")), 'kein Spruch nach Krankheit'); k.noErrors();
});

test('Bildstand: je Lage höchstens eine Kachelgruppe und ein Hauptknopf, Kacheln gleich groß, mindestens 44 pt, bei 375 pt, Deutsch und Englisch; kein „Doch nicht“', async () => {
  const bad = [];
  for (const [k, [rid, f]] of Object.entries(CA_LAGEN)) {
    const a = await f(); await a.tick(30); a.page(null); if (rid) eq(a.$('coRule(coPack()).id'), rid, 'Lage ' + k);
    for (const lg of ['de', 'en']) {
      if (lg === 'en') { await a.en(); await a.tick(30); } await caW375(a); const d = caDom(a), K = d.G.flat(), nm = `${k}/${lg}`;
      if (d.G.length > 1) bad.push(`${nm}: ${d.G.length} Kachelgruppen`);
      if (d.alle.filter(b => b.main).length > 1) bad.push(`${nm}: mehrere Hauptknöpfe: ${d.alle.filter(b => b.main).map(b => b.t)}`);
      if (K.some(b => Math.abs(b.w - K[0].w) > .6 || Math.abs(b.h - K[0].h) > .6)) bad.push(`${nm}: ungleich groß: ${K.map(b => b.t + ' ' + b.w + '×' + b.h)}`);
      d.alle.forEach(b => { if (b.h < 44 || b.w < 44) bad.push(`${nm}: Tippfläche „${b.t}“ ${b.w}×${b.h}`); if (!b.in) bad.push(`${nm}: „${b.t}“ ragt aus der Karte`); });
      if (/Doch nicht|Never mind|Krank melden|Befinden ändern/.test(d.txt)) bad.push(`${nm}: alte Zeile: ${d.txt}`);
      if (a.$("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")) bad.push(`${nm}: Seite breiter als 375 pt`);
    }
    a.noErrors('Lage ' + k);
  }
  eq(bad, [], 'Kacheln');
});

test('Bildstand: geöffnete Auswahl hat gleich große Kacheln wie die Zeile, höchstens einen Hauptknopf; zweiter Tipp schließt; „Plan so lassen“ ändert nichts', async () => {
  const a = await caApp(); await caW375(a); const s0 = caSt(a), bad = [];
  const pruef = nm => { const d = caDom(a), K = d.G.flat(); if (d.G.length > 2) bad.push(nm + ': mehr als Zeile und Auswahl'); if (d.alle.filter(b => b.main).length > 1) bad.push(nm + ': mehrere Hauptknöpfe');
    if (K.some(b => Math.abs(b.w - K[0].w) > .6 || Math.abs(b.h - K[0].h) > .6)) bad.push(`${nm}: ungleich groß: ${K.map(b => b.t + ' ' + b.w + '×' + b.h)}`); d.alle.forEach(b => { if (b.h < 44 || !b.in) bad.push(`${nm}: „${b.t}“ ${b.w}×${b.h}`); }); if (/Doch nicht|Never mind/.test(d.txt)) bad.push(nm + ': „Doch nicht“'); return d; };
  const zu = () => !a.w.document.getElementById('fx-coaw'), tip = async k => { a.w.document.querySelector(`#fx-cocard [data-aw="${k}"]`).click(); await a.tick(30); };
  ok(zu(), 'anfangs geschlossen'); await tip('anders'); let d = pruef('Heute anpassen');
  eq(d.G[1].map(b => b.t), ['Bin müde', 'Bin krank', 'Wenig Zeit', 'Keine Lust', 'Geht heute nicht'], 'Gründe, Befinden zuerst'); eq(a.$("document.querySelector('#fx-cocard [data-aw=\"anders\"]').getAttribute('aria-expanded')"), 'true');
  await tip('anders'); ok(zu(), 'zweiter Tipp auf „Heute anpassen“ schließt');
  for (const k of ['zeit', 'lust', 'geht', 'krank']) { await tip('anders'); await tip(k); ok(!zu(), k + ' offen'); pruef(k); await tip('anders'); ok(zu(), `zweiter Tipp schließt aus dem Unterschritt „${k}“`); eq(caSt(a), s0, k + ': Plan unverändert'); }
  /* Vorschlag ablehnen */
  await tip('anders'); await tip('zeit'); a.w.coAwZeit(45); await a.tick(30); pruef('Vorschlag Zeit'); ok(/Übernehmen\s+Andere Zeit\s+Plan so lassen/.test(caCard(a)), caCard(a));
  [...a.w.document.querySelectorAll('#fx-coaw button')].find(b => b.innerText.trim() === 'Plan so lassen').click(); await a.tick(30); ok(zu(), '„Plan so lassen“ schließt'); eq(caSt(a), s0, 'nichts geändert'); ok(!a.$('S.coach.act'), 'kein Knopf des Tages verbraucht');
  /* Englisch */
  await a.en(); await tip('anders'); d = pruef('EN'); eq(d.G[1].length, 5, 'EN: fünf Gründe'); ok(!/Bin müde|Wenig Zeit|Keine Lust|Geht heute nicht/.test(d.txt), 'EN ohne deutsche Kacheln: ' + d.txt);
  eq(bad, [], 'Auswahl'); a.noErrors();
});

/* ---------- Teil 2: Antworten ändern den Plan nur nach „Übernehmen“, mit Schnappschuss und „Rückgängig“ ---------- */
/* nach einer übernommenen Antwort: Schnappschuss mit Herkunft, Tageszähler der KI-Anfragen bleiben 0, kein Pro-Code nötig */
function caNach(a, why){
  eq(a.$('bkUndo.why'), why, 'Schnappschuss'); eq(caJ(a, '[coKiOn(), coWuOn(), !!(S.coach.team)]'), [false, false, false], 'läuft ohne Pro-Code');
  eq(caJ(a, '[S.coach.wu.n, S.coach.wu.r]'), [0, 0], 'Tageszähler der Anfragen'); ok(/Rückgängig/.test(a.text()), '„Rückgängig“ sichtbar');
  /* F51: genau ein „Rückgängig“: die Kachel der Coach-Karte oder die Leiste unten, nie beide */
  const n = caJ(a, "[document.querySelectorAll('#fx-cocard [data-aw=undo]').length, document.querySelectorAll('.ubars #fx-bkundo').length]");
  eq(n[0] + n[1], 1, 'genau ein „Rückgängig“: ' + JSON.stringify(n));
}
test('2.6, 2.7, 2.8: „Wenig Zeit“ 30/45/60: Vorschlag zeigt neu statt alt, erst „Übernehmen“ ändert, Leistung und Pausen bleiben, „Rückgängig“ stellt exakt wieder her', async () => {
  for (const m of [30, 45, 60]) {
    const a = await caApp(), s0 = caSt(a), x0 = caJ(a, 'S.plan[3]'); a.w.coAwTip('anders'); await a.tick(20);
    ok(/Wenig Zeit/.test(caCard(a))); a.w.coAwTip('zeit'); await a.tick(20); ok(/Wie viel Zeit hast du heute\?\s+30 Min\.\s+45 Min\.\s+60 Min\./.test(caCard(a)), 'Stufen: ' + caCard(a));
    [...a.w.document.querySelectorAll('#fx-coaw button')].find(b => b.innerText.trim() === m + ' Min.').click(); await a.tick(30);
    const c = caCard(a); ok(/Vorschlag: „Sweet Spot \d × \d+“ \(\d+ Min\.\) statt „Sweet Spot 3 × 12“ \(1:15 Std\.\)\./.test(c), m + ': neu statt alt mit Dauer: ' + c); ok(/Leistung und Pausen bleiben, wie sie sind\. Nachholen musst du nichts\./.test(c), c);
    eq(caSt(a), s0, m + ': vor „Übernehmen“ nichts geändert'); ok(!a.$('S.coach.act'));
    [...a.w.document.querySelectorAll('#fx-coaw button')].find(b => b.innerText.trim() === 'Übernehmen').click(); await a.tick(40);
    const y = caJ(a, 'S.plan[3]'); ok(y.m <= m && y.m >= 20 && y.m < x0.m, `${m}: Dauer ${y.m}`); eq([y.t, y.lo, y.hi, y.iv.lo, y.iv.hi, y.iv.rest], [x0.t, x0.lo, x0.hi, x0.iv.lo, x0.iv.hi, x0.iv.rest], m + ': Intensität und Pausen unverändert');
    ok(y.iv.reps >= 2 && y.iv.reps <= x0.iv.reps && y.iv.work <= x0.iv.work && y.iv.wu >= 10 && y.iv.cd >= 5, m + ': Aufbau ' + JSON.stringify(y.iv));
    eq(caN(caJ(a, 'S.plan.map((q, i) => i === 3 ? null : q)')), JSON.parse(s0).plan.map((q, i) => i === 3 ? null : q), 'übrige Tage unverändert');
    ok(/^Heute kürzer: „Sweet Spot \d × \d+“(, \d+ Minuten)?\. Nachholen musst du nichts\.$/.test(caKern(a)), 'Bestätigung: ' + caKern(a)); caNach(a, 'Antwort an den Coach: Wenig Zeit heute');
    /* 2.14: heute keine weitere Planänderung über die Antworten */
    ok(!/Richtig Bock/.test(caCard(a)), caCard(a)); a.w.coAwTip('anders'); await a.tick(20); ok(/Bin müde\s+Bin krank/.test(caCard(a)) && !/Wenig Zeit|Keine Lust|Geht heute nicht/.test(caCard(a)), 'nur noch Befinden: ' + caCard(a));
    eq(caJ(a, 'coGedAt(iso(0)).a'), ['zeit', 'zeit+'], 'Gedächtnis'); a.noErrors();
    const b = await caBack(a); eq(caSt(b), s0, m + ': Rückgängig stellt exakt wieder her'); b.$('S.hlthOk = true; save()'); b.page(null); ok(/Sweet Spot 3 × 12/.test(caKern(b)), caKern(b)); b.noErrors();
  }
});

test('2.6: Zeitstufen höchstens drei aus 30/45/60/90, mindestens 10 Min. unter der Dauer; Grundlage behält die Zone; Fitness-Check und Pendeln ohne „Wenig Zeit“; Englisch', async () => {
  const a = await caApp({unit:CA_BASE}), z = m => caJ(a, `coAwZeiten({t:'base', m:${m}})`);
  eq(z(75), [30, 45, 60]); eq(z(180), [45, 60, 90]); eq(z(100), [30, 45, 60, 90].filter(q => q <= 90).slice(-3)); eq(z(40), [30]); eq(z(39), []); eq(z(70), [30, 45, 60]); eq(z(69), [30, 45]);
  eq(caJ(a, "[coAwZeiten({t:'test', m:60}), coAwZeiten({t:'com', m:60}), coAwZeiten({t:'base', m:60, parts:[{m:30}, {m:30}]}), coAwZeiten({t:'rest', m:0})]"), [[], [], [], []]);
  const s0 = caSt(a), x0 = caJ(a, 'S.plan[3]'); a.w.coAwTip('anders'); a.w.coAwTip('zeit'); a.w.coAwZeit(45); await a.tick(30);
  ok(/Vorschlag: „Grundlage Z2“ \(45 Min\.\) statt „Grundlage Z2“ \(1:15 Std\.\)\.\s+Die Zone bleibt, wie sie ist\. Nachholen musst du nichts\./.test(caCard(a)), caCard(a));
  await a.en(); await a.tick(30); ok(/Suggestion: “Endurance Z2” \(45 min\) instead of “Endurance Z2” \(75 min\)\./.test(caCard(a)) && /No need to make it up\./.test(caCard(a)), caCard(a)); ok(!/Vorschlag|Nachholen|Übernehmen/.test(caCard(a)), 'EN vollständig: ' + caCard(a));
  a.w.coAwZeitJa(); await a.tick(40); const y = caJ(a, 'S.plan[3]'); eq([y.t, y.m, y.lo, y.hi], ['base', 45, x0.lo, x0.hi], 'Zone bleibt'); eq(caKern(a), 'Shorter today: “Endurance Z2”, 45 minutes. No need to make it up.'); a.noErrors();
  const b = await caBack(a); eq(caSt(b), s0, 'Rückgängig'); b.noErrors();
  /* Fitness-Check: nie kürzen, nur verschieben; veralteter Aufruf ändert nichts */
  const t = await caApp({unit:CA_TEST}), t0 = caSt(t); t.w.coAwTip('anders'); await t.tick(20); ok(!/Wenig Zeit|Keine Lust/.test(caCard(t)) && /Geht heute nicht/.test(caCard(t)), caCard(t));
  t.w.coAwZeit(30); t.w.coAwZeitJa(); await t.tick(30); eq(caSt(t), t0, 'Check nicht kürzbar'); t.noErrors();
});

test('2.7: Long Ride unter 90 Min. gekürzt heißt „Grundlage“', async () => {
  const a = await caApp(); a.setNow(at(2026, 11, 15)); a.$('S.hlthOk = true; [3, 4, 5].forEach(i => { S.done[i] = true; }); save()'); a.page(null);
  eq(caJ(a, '[todayIdx(), S.plan[6].t, S.plan[6].m]'), [6, 'long', 120], 'Sonntag: Long Ride, kein Tag der Woche mehr frei');
  a.w.coAwTip('anders'); a.w.coAwTip('zeit'); a.w.coAwZeit(90); await a.tick(30); ok(/Vorschlag: „Long Ride“ \(1:30 Std\.\) statt „Long Ride“ \(2 Std\.\)\./.test(caCard(a)), '25 % kürzer bleibt Long Ride: ' + caCard(a)); a.w.coAwZu();
  for (const m of [60, 45]) { a.w.coAwTip('anders'); a.w.coAwTip('zeit'); a.w.coAwZeit(m); await a.tick(30); const c = a.$("document.getElementById('fx-coaw').innerText").replace(/\s+/g, ' ');
    ok(/Vorschlag: „Grundlage[^“]*“ \(/.test(c) && !/Vorschlag: „Long Ride“ \((1 Std\.|\d+ Min\.)\)/.test(c), `${m} Min.: unter 90 Min. heißt die Einheit „Grundlage“: ${c}`); a.w.coAwZu(); }
  a.noErrors();
});

test('2.7: Long Ride mehr als 25 % kürzer: zuerst Verlegen oder Tauschen vorschlagen, wenn ein Tag mit genug Zeit frei ist', async () => {
  const a = await caApp({unit:CA_LONG, morgen:'{...REST}'}); a.$('S.plan[6] = ' + CA_BASE + '; save()'); a.page(null);
  /* Gegenprobe: Ein anderer Tag hält alle Grenzen, „Geht heute nicht“ schlägt ihn vor */
  a.w.coAwTip('anders'); a.w.coAwTip('geht'); await a.tick(30); ok(/Vorschlag: „Long Ride“ \(3 Std\.\) am (Freitag|Samstag)/.test(caCard(a)), 'ein anderer Tag passt: ' + caCard(a)); a.w.coAwZu();
  a.w.coAwTip('anders'); a.w.coAwTip('zeit'); a.w.coAwZeit(90); await a.tick(30); const c = a.$("document.getElementById('fx-coaw').innerText").replace(/\s+/g, ' ');
  ok(/Für den Long Ride reicht die Zeit heute nicht\. Vorschlag: auf (Freitag|Samstag|Sonntag) legen\./.test(c), '90 statt 180 Min. (50 % kürzer): erst Verlegen/Tauschen nennen: ' + c);
  ok(/Übernehmen\s+Trotzdem kürzen\s+Plan so lassen/.test(c) && !/statt „Long Ride“/.test(c), 'Kacheln des Verlegen-Vorschlags, noch kein Kürzungs-Vorschlag: ' + c); a.noErrors();
});

test('2.1, 2.2: „Keine Lust“ je Tagestyp: halbe Intervalle mit „Nur locker rollen“, Long Ride, Grundlage, Rekom, Fitness-Check, Pendeln, Erholungswoche; 10-Minuten-Satz', async () => {
  const a = await caApp(), mini = (x, i) => caJ(a, `(() => { const pk = coPack(); Object.assign(pk._i, ${i || '{}'}); const m = coAwMini(${x}, pk); return m && {y:m.y ? {t:m.y.t, n:m.y.n, m:m.y.m, lo:m.y.lo, hi:m.y.hi, iv:m.y.iv || null} : null, rollen:!!m.rollen, frei:!!m.frei, gleich:!!m.gleich, mv:!!m.mv, text:m.text || null}; })()`);
  /* Intervalle: halbe Zahl aufgerundet, mindestens 2; Leistung und Pausen unverändert; Einfahren ≥ 10, Ausfahren ≥ 5 */
  for (const [reps, soll] of [[3, 2], [4, 2], [5, 3], [6, 3], [8, 4]]) { const m = mini(caIv('thr', 'Schwelle', reps, 8, 95, 100)); eq([m.y.iv.reps, m.y.iv.work, m.y.iv.rest, m.y.iv.lo, m.y.iv.hi, m.y.t], [soll, 8, 4, 95, 100, 'thr'], reps + ' Wiederholungen'); ok(m.y.iv.wu >= 10 && m.y.iv.cd >= 5 && m.rollen, 'Ein-/Ausfahren, zweite Wahl'); }
  let m = mini(caIv('vo2', 'VO2max', 2, 4, 106, 120)); eq([m.y, m.rollen], [null, true], '2 Wiederholungen: nicht weiter kürzen, nur locker rollen');
  m = mini("{...D('sst', 'Sweet Spot Folge', 90, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, seq:[10, 12, 15, 12, 10], rest:5, lo:88, hi:93, cd:10}}"); eq(m.y.iv.seq, [10, 12, 15], 'Folge: erste Hälfte, aufgerundet');
  /* Long Ride: halbe Dauer, 60 bis 90 Min., Zone 2, ohne Intervalle */
  for (const [d, soll] of [[180, 90], [240, 90], [150, 75], [120, 60], [100, 60]]) { m = mini(`D('long', 'Long Ride', ${d}, 56, 75, '85 U/min', 'x', 'y')`); eq([m.y.m, m.y.iv, m.y.t], [soll, null, 'base'], 'Long Ride ' + d); ok(m.y.hi <= 75 && /Grundlage/.test(m.y.n)); }
  /* Grundlage: halbe Dauer, 30 bis 60 Min., höchstens 70 % FTP */
  for (const [d, soll] of [[75, 40], [60, 30], [90, 45], [150, 60], [50, 30]]) { m = mini(`D('base', 'Grundlage Z2', ${d}, 56, 72, '90 U/min', 'x', 'y')`); eq([m.y.m, m.y.t], [soll, 'base'], 'Grundlage ' + d); ok(m.y.hi <= 70, 'Obergrenze ' + m.y.hi); }
  m = mini("D('base', 'Grundlage Z2', 30, 56, 72, '90 U/min', 'x', 'y')"); eq([m.y, m.frei], [null, true], 'schon 30 Min.: nur frei');
  /* Rekom: Ruhetag oder 20 Min., gleichwertig */
  m = mini(CA_REC); eq([m.y.m, m.frei, m.gleich], [20, true, true], 'Rekom');
  /* Fitness-Check: nicht verkleinern, verschieben; Pendeln: nur Text */
  m = mini(CA_TEST); eq([m.y, m.rollen, m.frei, m.mv], [null, false, false, true], 'Fitness-Check'); ok(/Verschieb ihn lieber/.test(m.text[0]) && /Better move it/.test(m.text[1]));
  m = mini("D('com', 'Pendeln', 50, 45, 65, '90 U/min', 'x', 'y')"); eq([m.y, m.rollen, m.frei, m.mv], [null, false, false, false], 'Pendeln'); ok(/Fahr den Weg ganz locker/.test(m.text[0]) && /in der Zeile „Pendeln“ aus/.test(m.text[0]));
  /* Erholungswoche: Ruhetag oder 30 Min. locker, gleichwertig; Tapering: nur Text */
  m = mini(CA_BASE, '{rec:true}'); eq([m.y.m, m.y.t, m.frei, m.gleich], [30, 'base', true, true], 'Erholungswoche'); m = mini(caIv('sst', 'Sweet Spot', 2, 10, 88, 93), '{rec:true}'); eq([m.y.m, m.y.iv, m.frei], [30, null, true], 'Erholungswoche, kleine harte Einheit');
  m = mini(CA_BASE, '{taper:true}'); eq([m.y, m.frei, m.text[0]], [null, false, 'Die Einheiten sind schon kurz.'], 'Tapering');
  /* Karte: Vorschlag mit beiden Wahlen und dem 10-Minuten-Satz, Deutsch und Englisch */
  a.w.coAwTip('anders'); a.w.coAwTip('lust'); await a.tick(30); let c = caCard(a);
  ok(/Vorschlag: „Sweet Spot 2 × 12“ \(\d+ Min\.\) statt „Sweet Spot 3 × 12“ \(1:15 Std\.\)\.\s+Fahr los und entscheide nach 10 Minuten\. Hörst du dann auf, ist das in Ordnung\./.test(c) && /Übernehmen\s+Nur locker rollen\s+Plan so lassen/.test(c), c);
  await a.en(); await a.tick(30); c = caCard(a); ok(/Start and decide after 10 minutes\. Stopping then is fine\./.test(c) && !/Fahr los|Übernehmen|Nur locker rollen/.test(c), c); a.noErrors();
  const r = await caApp({unit:CA_REC}); r.w.coAwTip('anders'); r.w.coAwTip('lust'); await r.tick(30); ok(/Ein freier Tag kostet keine Form\./.test(caCard(r)) && /Übernehmen\s+Heute frei\s+Plan so lassen/.test(caCard(r)), caCard(r)); r.noErrors();
});

test('2.1 bis 2.3: „Keine Lust“: Übernehmen, „Nur locker rollen“ und „Heute frei“ ändern erst nach dem Tipp; „Rückgängig“ stellt exakt wieder her', async () => {
  for (const wie of ['mini', 'rollen', 'frei']) {
    const a = await caApp(); if (wie === 'frei') a.$("S.coach.ged = [{d:iso(-2), r:'OK', k:'ok:0', a:['lust']}]; save()"); /* 2.3: zweite Antwort der Woche: ein freier Tag ist ausdrücklich in Ordnung */
    const s0 = caSt(a), x0 = caJ(a, 'S.plan[3]'); a.w.coAwTip('anders'); a.w.coAwTip('lust'); await a.tick(30); eq(caSt(a), s0, 'Vorschlag ändert nichts');
    const lbl = {mini:'Übernehmen', rollen:'Nur locker rollen', frei:'Heute frei'}[wie], btn = [...a.w.document.querySelectorAll('#fx-coaw button')].find(b => b.innerText.trim() === lbl); ok(btn, lbl + ' angeboten: ' + caCard(a));
    if (wie === 'frei') ok(/Ein freier Tag kostet keine Form\./.test(caCard(a)), caCard(a));
    btn.click(); await a.tick(40); const y = caJ(a, 'S.plan[3]');
    if (wie === 'mini') { eq([y.t, y.iv.reps, y.iv.work, y.iv.rest, y.lo, y.hi], ['sst', 2, 12, 5, 88, 93]); ok(y.m < x0.m && y.adapted && y.orig, 'kleiner, Original gemerkt'); ok(/^Heute kürzer: „Sweet Spot 2 × 12“/.test(caKern(a)), caKern(a)); }
    if (wie === 'rollen') { eq([y.t, y.iv || null], ['base', null]); ok(y.m >= 30 && y.m <= 45 && y.hi <= 70, 'locker 30 bis 45 Min.: ' + y.m); }
    if (wie === 'frei') { ok(!(y.m > 0), 'frei'); eq(caKern(a), 'Heute frei. Ein freier Tag kostet keine Form.'); ok(!/Bin bereit|Gut erholt|Keine Lust/.test(caCard(a)), 'keine neue Einheit angeboten: ' + caCard(a)); ok(a.w.document.querySelector('#fx-coawu button'), '„Rückgängig“ in der Karte'); }
    eq(caN(caJ(a, 'S.plan.map((q, i) => i === 3 ? null : q)')), JSON.parse(s0).plan.map((q, i) => i === 3 ? null : q), wie + ': übrige Tage unverändert'); caNach(a, 'Antwort an den Coach: Keine Lust');
    ok(caJ(a, 'coGedAt(iso(0)).a').includes('lust+'), 'Gedächtnis'); ok(/Nachholen ist nicht nötig/.test(a.$('S.log[0].text')), 'Protokoll: ' + a.$('S.log[0].text')); a.noErrors();
    const b = await caBack(a); eq(caSt(b), s0, wie + ': Rückgängig stellt exakt wieder her'); b.noErrors();
  }
});

test('2.9 bis 2.11: „Geht heute nicht“: Tausch, Verlegen, Entfällt – Vorschlag, Übernehmen, Plan geändert, „Rückgängig“ exakt; Englisch', async () => {
  /* Tausch mit dem lockeren Freitag (Ruhetage bleiben erhalten, 2.10) */
  let a = await caApp(), s0 = caSt(a); a.w.coAwTip('anders'); a.w.coAwTip('geht'); await a.tick(30);
  ok(/Vorschlag: „Sweet Spot 3 × 12“ \(1:15 Std\.\) am Freitag statt „Grundlage Z2“\. Heute wird frei\.\s+„Grundlage Z2“ entfällt diese Woche\. Nachholen musst du nichts\./.test(caCard(a)) && /Übernehmen\s+Heute frei\s+Plan so lassen/.test(caCard(a)), caCard(a)); eq(caSt(a), s0);
  a.w.coAwGehtJa(); await a.tick(40); eq(caJ(a, "S.plan.map(x => x.m > 0 ? x.t + ':' + x.m : '-')"), ['-', '-', '-', '-', 'sst:75', 'base:60', 'long:120'], 'getauscht'); eq(caKern(a), 'Heute frei. „Sweet Spot 3 × 12“ steht jetzt am Freitag.');
  eq(caJ(a, "S.plan.filter(x => HARD.includes(x.t) || x.t === 'long').length"), 2, 'nicht mehr harte Einheiten'); caNach(a, 'Antwort an den Coach: Geht heute nicht'); a.noErrors();
  let b = await caBack(a); eq(caSt(b), s0, 'Tausch: Rückgängig exakt'); b.noErrors();
  /* Verlegen auf den freien Freitag */
  a = await caApp({morgen:'{...REST}'}); s0 = caSt(a); a.w.coAwTip('anders'); a.w.coAwTip('geht'); await a.tick(30);
  ok(/Vorschlag: „Sweet Spot 3 × 12“ \(1:15 Std\.\) am Freitag\. Heute wird frei\.\s+Der Rest der Woche bleibt, wie er ist\./.test(caCard(a)), caCard(a));
  await a.en(); await a.tick(30); ok(/Suggestion: “Sweet Spot 3 × 12” \(75 min\) on Friday\. Today becomes a day off\./.test(caCard(a)) && !/Vorschlag|Übernehmen|Heute frei/.test(caCard(a)), caCard(a)); a.w.setLang('de');
  a.w.coAwGehtJa(); await a.tick(40); eq(caJ(a, "[S.plan[3].m > 0, S.plan[4].t, S.plan[4].m, S.plan[5].m, S.plan[6].m]"), [false, 'sst', 75, 60, 120], 'verlegt'); caNach(a, 'Antwort an den Coach: Geht heute nicht'); a.noErrors();
  b = await caBack(a); eq(caSt(b), s0, 'Verlegen: Rückgängig exakt'); b.noErrors();
  /* Entfällt: Grundlage ohne freien Tag; Rekom immer */
  for (const [u, n] of [[CA_BASE, 'Grundlage Z2'], [CA_REC, 'Rekom']]) {
    a = await caApp({unit:u}); s0 = caSt(a); a.w.coAwTip('anders'); a.w.coAwTip('geht'); await a.tick(30);
    ok(new RegExp(`„${n}“ entfällt diese Woche\\. Nachholen ist nicht nötig, eine einzelne Einheit fällt im Gesamtplan kaum ins Gewicht\\.\\s+Ein freier Tag kostet keine Form\\.\\s+Übernehmen\\s+Plan so lassen`).test(caCard(a)), n + ': ' + caCard(a)); eq(caSt(a), s0);
    a.w.coAwGehtJa(); await a.tick(40); ok(!(a.$('S.plan[3].m') > 0), 'frei'); eq(caN(caJ(a, 'S.plan.slice(4)')), JSON.parse(s0).plan.slice(4), 'nichts in andere Tage gedrückt'); eq(caKern(a), 'Heute frei. Ein freier Tag kostet keine Form.');
    eq(a.$('S.log[0].text'), `„${n}“ entfällt diese Woche. Nachholen ist nicht nötig, eine einzelne Einheit fällt im Gesamtplan kaum ins Gewicht.`); caNach(a, 'Antwort an den Coach: Geht heute nicht'); a.noErrors();
    b = await caBack(a); eq(caSt(b), s0, n + ': Rückgängig exakt'); b.noErrors();
  }
  /* 2.11 (4), (5), (6): schon einmal verlegt, ruhiger Modus, Erholungswoche → entfällt statt verlegen */
  a = await caApp({morgen:'{...REST}'}); eq(caJ(a, '(() => { const pk = coPack(); return coAwGeht(pk, coRule(pk)); })()').art, 'verl', 'Gegenprobe');
  eq(caJ(a, "(() => { S.plan[3].moved = true; const pk = coPack(), g = coAwGeht(pk, coRule(pk)); delete S.plan[3].moved; return g; })()"), {art:'frei'}, 'schon verlegt');
  eq(caJ(a, "(() => { const pk = coPack(); pk._i.rec = true; return coAwGeht(pk, coRule(pk)); })()"), {art:'frei'}, 'Erholungswoche');
  eq(caJ(a, "(() => { const pk = coPack(); return coAwGeht(pk, {id:'R2'}); })()"), {art:'frei'}, 'Überlastung'); eq(caJ(a, "(() => { const pk = coPack(); return coAwGeht(pk, {id:'OK', hs:{id:'x'}}); })()"), {art:'frei'}, 'Puls-Hinweis');
  eq(caJ(a, "(() => { const pk = coPack(); pk._i.taper = true; return coAwGeht(pk, coRule(pk)); })()"), {art:'frei'}, 'Tapering: kein Verlegen auf einen freien Tag'); a.noErrors();
});

test('2.11: Fitness-Check entfällt nie stillschweigend: Tausch auf einen Tag nach einem lockeren Tag oder neu eingeplant (testDue); „Rückgängig“ exakt', async () => {
  let a = await caApp({unit:CA_TEST}), s0 = caSt(a); a.w.coAwTip('anders'); a.w.coAwTip('lust'); await a.tick(30);
  ok(/Ein Fitness-Check ohne Antrieb fällt zu niedrig aus\. Verschieb ihn lieber\.\s+Fitness-Check verschieben/.test(caCard(a)) && !/Übernehmen|Heute frei|Nur locker rollen/.test(caCard(a)), '„Keine Lust“: nur verschieben: ' + caCard(a));
  a.w.coAwTip('anders'); a.w.coAwTip('anders'); a.w.coAwTip('geht'); await a.tick(30); ok(/Vorschlag: „Fitness-Check“ \(1 Std\.\) am Freitag statt „Grundlage Z2“\. Heute wird frei\./.test(caCard(a)), caCard(a));
  a.w.coAwGehtJa(); await a.tick(40); eq(caJ(a, '[S.plan[3].m > 0, S.plan[4].t, !!S.plan[4].test]'), [false, 'test', true], 'Check steht am Freitag, heute frei davor'); a.noErrors();
  let b = await caBack(a); eq(caSt(b), s0, 'Rückgängig exakt'); b.noErrors();
  /* „Heute frei“: neu einplanen statt streichen */
  a = await caApp({unit:CA_TEST}); s0 = caSt(a); a.w.coAwTip('anders'); a.w.coAwTip('geht'); a.w.coAwGehtFrei(); await a.tick(30);
  ok(/Der Fitness-Check entfällt diese Woche, die App plant ihn ab 16\.11\.2026 neu ein\./.test(caCard(a)) && /Übernehmen\s+Plan so lassen/.test(caCard(a)), caCard(a)); ok(!a.$('S.p.testDue'), 'vor „Übernehmen“ nichts geändert'); eq(caSt(a), s0);
  a.w.coAwGehtJa(); await a.tick(40); eq(caJ(a, 'S.p.testDue'), {from:'2026-11-16', w:1}, 'neu eingeplant'); ok(!(a.$('S.plan[3].m') > 0)); eq(a.$('S.log[0].text'), 'Der Fitness-Check entfällt diese Woche, die App plant ihn ab 16.11.2026 neu ein.'); caNach(a, 'Antwort an den Coach: Geht heute nicht'); a.noErrors();
  b = await caBack(a); eq(caSt(b), s0, 'Rückgängig exakt'); ok(!b.$('S.p.testDue')); b.noErrors();
  /* jeder Weg, der den Check heute frei macht, liefert „check“ mit Datum, nie ein stilles „frei“ */
  a = await caApp({unit:CA_TEST}); for (const m of ['', 'pk._i.rec = true;', 'pk._i.taper = true;']) for (const nf of [false, true]) { const g = caJ(a, `(() => { const pk = coPack(); ${m} return coAwGeht(pk, coRule(pk), ${nf}); })()`); ok(g.art === 'tausch' || g.art === 'verl' || (g.art === 'check' && /^\d{4}-\d\d-\d\d$/.test(g.due)), `${m} ${nf}: ${JSON.stringify(g)}`); }
  eq(caJ(a, "(() => { const pk = coPack(); return coAwGeht(pk, {id:'R0e'}, true); })()").art, 'check', 'nach Erkältung'); a.noErrors();
});

/* ---------- Frage nach Krankheit (Tag +1) und bei Erkältung: drei Kacheln ---------- */
const caIll = a => caJ(a, "[...document.querySelectorAll('#fx-coill .cokach [data-ill]')].map(b => [b.innerText.trim(), b.getAttribute('aria-pressed')])");
test('Krankheits-Frage an Tag +1: „Wieder gesund“ lässt den Plan, „Noch angeschlagen“ quittiert, „Noch krank“ trägt krank ein; zweiter Tipp nimmt zurück; Englisch', async () => {
  const a = await caSick1('sick'), s0 = caSt(a); eq(caJ(a, '[coRule(coPack()).id, coRule(coPack()).k]'), ['R0k', 1]);
  eq(caIll(a), [['Wieder gesund', 'false'], ['Noch an\u00adgeschlagen', 'false'], ['Noch krank', 'false']], 'Reihenfolge gesund · angeschlagen · krank, nichts gewählt');
  ok(/Wie geht es dir heute\?/.test(caCard(a)) && !/Verstanden|Heute geht es wieder|Bin bereit|Richtig Bock/.test(caCard(a)), 'nur die Frage: ' + caCard(a)); ok(a.$('S.plan[3].m') > 0 && a.$('S.plan[3].m') <= 45, 'heute nur locker');
  /* Wieder gesund: Plan und Schontage bleiben, kein Schnappschuss der Antwort, Rücknahme per zweitem Tipp */
  a.$('bkUndo = null'); a.w.document.querySelector('#fx-coill [data-ill="well"]').click(); await a.tick(30);
  eq(a.$('S.coach.well'), '2026-11-12'); eq(caSt(a), s0, 'Plan unverändert'); ok(!a.$('bkUndo'), 'kein Schnappschuss'); eq(a.$('coRule(coPack()).id'), 'R0g'); eq(caIll(a)[0], ['Wieder gesund', 'true'], 'markiert');
  eq(caKern(a), 'Schön, dass es dir besser geht. Heute und morgen bleibt es locker.'); ok(/Nur wenn du seit 24 Stunden fieberfrei bist\./.test(caCard(a)), 'fieberfrei-Zeile bleibt');
  a.w.document.querySelector('#fx-coill [data-ill="well"]').click(); await a.tick(30); ok(!a.$('S.coach.well'), 'zweiter Tipp nimmt zurück'); eq(a.$('coRule(coPack()).id'), 'R0k'); eq(caIll(a)[0][1], 'false'); eq(caSt(a), s0);
  /* Noch angeschlagen */
  a.w.document.querySelector('#fx-coill [data-ill="ack"]').click(); await a.tick(30); eq(caIll(a)[1], ['Noch an\u00adgeschlagen', 'true']); eq(a.$("document.getElementById('fx-coillb').innerText"), 'Alles klar. Heute bleibt es locker.'); eq(caSt(a), s0, 'Plan unverändert'); ok(!a.$('S.coach.well'));
  ok(/Hast du noch Fieber, ist heute Ruhetag\./.test(caCard(a)), 'Anweisung bleibt nach der Antwort');
  a.w.document.querySelector('#fx-coill [data-ill="ack"]').click(); await a.tick(30); eq(caIll(a)[1][1], 'false', 'zweiter Tipp nimmt zurück'); ok(!a.w.document.getElementById('fx-coillb') && !a.$('S.coach.act'));
  /* Wechsel gesund → angeschlagen hebt die Gesundmeldung auf */
  a.w.coIllTip('well'); a.w.coIllTip('ack'); await a.tick(30); ok(!a.$('S.coach.well'), 'Gesundmeldung aufgehoben'); eq(caIll(a).map(q => q[1]), ['false', 'true', 'false']); a.w.coIllTip('ack'); await a.tick(30);
  /* Noch krank: ein Tipp, heute Ruhetag, Erholung beginnt neu, Schnappschuss, Weg zurück genannt */
  a.w.document.querySelector('#fx-coill [data-ill="sick"]').click(); await a.tick(30);
  eq(caJ(a, '[S.plan[3].feel, S.plan[3].m > 0, coRule(coPack()).id, coRule(coPack()).k || 0]'), ['sick', false, 'R0k', 0]); ok(a.$('S.plan[4].m') <= 45 && a.$('S.plan[5].m') <= 60, 'Folgetage locker'); ok(a.$('bkUndo') && a.$('bkUndo.why'), 'Schnappschuss');
  eq(caKern(a), 'Du bist krank gemeldet. Heute ist Ruhetag.'); ok(a.w.document.getElementById('fx-coillk'), 'Zeile mit dem Weg zurück'); ok(/Wieder fit\?/.test(a.$("document.querySelector('section.hero').innerText")), 'Heute-Karte: Wieder fit?');
  eq(caJ(a, 'coGedAt(iso(0)).a.filter(q => /^ill:/.test(q))'), ['ill:well', 'ill:ack', 'ill:sick'], 'Gedächtnis'); a.noErrors();
  const b = await caBack(a); eq(caSt(b), s0, '„Noch krank“ lässt sich über den Schnappschuss exakt zurücknehmen'); b.noErrors();
  /* Englisch */
  const e = await caSick1('sick'); await e.en(); await e.tick(30); eq(caIll(e).map(q => q[0]), ['Well again', 'Still under the weather', 'Still ill']); ok(/How are you today\?/.test(caCard(e)) && /“Well again”: Only if you've been fever-free for 24 hours\./.test(caCard(e)), caCard(e));
  e.w.coIllTip('ack'); await e.tick(30); ok(!/Alles klar|Wie geht es dir/.test(caCard(e)), 'EN vollständig: ' + caCard(e)); e.noErrors();
});

test('Krankheits-Frage bei Erkältung: ohne fieberfrei-Zeile, „Noch krank“ öffnet erst die Auswahl (zweiter Tipp schließt), „Wieder gesund“ beendet sofort; Ruhetag', async () => {
  for (const tag of [0, 1]) {
    const a = tag ? await caSick1('neck') : await caApp(); if (!tag) { a.$("feelDay(3, 'neck')"); await a.tick(20); }
    const s0 = caSt(a); eq(a.$('coRule(coPack()).id'), 'R0e', 'Tag ' + tag); eq(caIll(a).map(q => q[0]), ['Wieder gesund', 'Noch an\u00adgeschlagen', 'Noch krank']);
    ok(!/fieberfrei/.test(caCard(a)), 'keine fieberfrei-Zeile: ' + caCard(a)); ok(/Kommen Fieber oder Beschwerden unterhalb des Halses dazu, stell auf „Krank“ um\./.test(caCard(a)), 'Abbruchregel sichtbar');
    a.w.document.querySelector('#fx-coill [data-ill="sick"]').click(); await a.tick(30); ok(/Was trifft es am besten\?\s+Leicht erkältet[\s\S]+Krank\s+Fieber, Gliederschmerzen, Husten oder Magen-Darm\s+Schmerzen oder verletzt/.test(caCard(a)), 'Auswahl: ' + caCard(a));
    eq(caSt(a), s0, 'noch nichts eingetragen'); eq(a.$("document.querySelector('#fx-coill [data-ill=\"sick\"]').getAttribute('aria-expanded')"), 'true');
    ok(caJ(a, "[...document.querySelectorAll('#fx-coaw .feelo')].map(b => b.getBoundingClientRect().height)").every(h => h >= 44), 'Tippflächen der Auswahl');
    a.w.document.querySelector('#fx-coill [data-ill="sick"]').click(); await a.tick(30); ok(!/Was trifft es am besten/.test(caCard(a)), 'zweiter Tipp schließt'); eq(caSt(a), s0);
    a.w.coIllTip('sick'); a.w.coAwFeel('sick'); await a.tick(30); eq(caJ(a, '[S.plan[3].feel, S.plan[3].m > 0]'), ['sick', false], 'krank gewählt: heute Ruhetag'); eq(caKern(a), 'Du bist krank gemeldet. Heute ist Ruhetag.'); a.noErrors();
    const b = tag ? await caSick1('neck') : await caApp(); if (!tag) { b.$("feelDay(3, 'neck')"); await b.tick(20); } const p0 = caSt(b);
    b.w.coIllTip('ack'); await b.tick(30); eq(caIll(b)[1][1], 'true'); eq(caSt(b), p0, 'angeschlagen: Plan bleibt'); b.w.coIllTip('ack'); await b.tick(30); eq(caIll(b)[1][1], 'false', 'zurückgenommen');
    b.w.coIllTip('well'); await b.tick(30); eq(b.$('coRule(coPack()).id'), 'R0g', 'gesund gemeldet'); eq(caSt(b), p0, 'Plan bleibt'); eq(caKern(b), 'Schön, dass es dir besser geht. Fahr die ersten Minuten bewusst locker.');
    ok(/Kommen Fieber, Brustschmerz, Atemnot oder Herzstolpern dazu, hör auf und lass dich ärztlich beraten\./.test(caCard(b)), 'Warnsatz');
    b.w.coIllTip('well'); await b.tick(30); eq(b.$('coRule(coPack()).id'), 'R0e', 'zweiter Tipp nimmt zurück'); b.noErrors();
  }
  /* Tag +1 nach Krankheit auf einem Ruhetag: Frage bleibt, Bestätigung passt zum Ruhetag */
  const r = await caApp({unit:'{...REST}'}); r.setNow(at(2026, 11, 11)); r.$("feelDay(todayIdx(), 'sick')"); r.setNow(caThu); r.page(null);
  eq(caKern(r), 'Erholung nach Krankheit: Heute ist ohnehin Ruhetag.'); eq(caIll(r).length, 3); r.w.coIllTip('ack'); await r.tick(30); eq(r.$("document.getElementById('fx-coillb').innerText"), 'Alles klar. Heute bleibt Ruhetag.'); r.noErrors();
});

/* ---------- Teil 1: Rückmeldung nach der Fahrt ---------- */
async function caFriApp(unit, morgen){
  const a = await boot({now:caThu}); makePlan(a, caDat);
  a.$(`S.coach = {on:true, name:'Alex', ton:'kumpel'}; S.plan[4] = ${unit}; S.plan[5] = ${morgen || CA_BASE}; S.done[3] = true; S.hlthOk = true; save()`); a.$('coDataDays = () => 160');
  a.$('dfxAkt = () => null'); /* F60: Rückmeldung ohne Auswertung „Deine Fahrt“ (siehe caApp) */
  a.setNow(caFri); a.page(null); return a;
}
const CA_IN3 = "iv:[{st:'in'}, {st:'in'}, {st:'in'}]";
/* Sätze aus den Fachregeln 1.9 (und Teil 5: „Heute anpassen“ statt „Müde“): [Urteil, Einheit, Bewertung, morgen, Kern DE, Folge DE, Kern EN, Folge EN] */
const CA_URTEIL = [
  ['U13', CA_BASE, '{}', '', 'Dauer und Tempo haben gepasst.', 'Morgen: „Grundlage Z2“, wie geplant.', 'Duration and pace were on target.', 'Tomorrow: “Endurance Z2”, as planned.'],
  ['U13', CA_BASE, '{}', '{...REST}', 'Dauer und Tempo haben gepasst.', 'Morgen ist Ruhetag.', 'Duration and pace were on target.', 'Tomorrow is a rest day.'],
  ['U13', CA_SST, `{${CA_IN3}}`, '', '3 von 3 Intervallen im Ziel. Gut umgesetzt.', 'Morgen: „Grundlage Z2“, wie geplant.', '3 of 3 intervals on target. Well done.', 'Tomorrow: “Endurance Z2”, as planned.'],
  ['U13', CA_LONG, '{}', '', 'Long Ride geschafft, gleichmäßig und im Plan.', 'Heute gut essen und trinken. Morgen: „Grundlage Z2“.', 'Long ride done, steady and on plan.', 'Eat and drink well today. Tomorrow: “Endurance Z2”.'],
  ['U12', CA_BASE, '{dr:.8}', '', 'Etwas kürzer als geplant, der Kern hat gepasst.', 'Nachholen musst du nichts.', 'A bit shorter than planned, the core was right.', 'No need to make it up.'],
  ['U9', CA_BASE, '{dr:.74, score:60}', '', 'Deutlich kürzer als geplant.', 'Nachholen musst du nichts, der Plan läuft normal weiter.', 'Much shorter than planned.', 'No need to make it up, the plan carries on as normal.'],
  ['U10', CA_BASE, '{dr:1.31}', '', 'Länger gefahren als geplant, die Intensität hat gepasst.', 'Der Plan läuft normal weiter.', 'Longer than planned, intensity was right.', 'The plan carries on as normal.'],
  ['U10', CA_BASE, '{dr:1.5}', CA_SST, 'Länger gefahren als geplant, die Intensität hat gepasst.', 'Morgen steht „Sweet Spot 3 × 12“ an: heute gut essen und früh schlafen.', 'Longer than planned, intensity was right.', '“Sweet Spot 3 × 12” is up tomorrow: eat well and sleep early.'],
  ['U6', CA_BASE, "{verdict:'over', score:60}", '', 'Für einen lockeren Tag war das zu schnell.', 'Die nächste lockere Einheit bewusst ruhig fahren.', 'That was too fast for an easy day.', 'Keep the next easy ride deliberately calm.'],
  ['U6', CA_BASE, "{verdict:'over', score:60}", CA_SST, 'Für einen lockeren Tag war das zu schnell.', 'Morgen ist „Sweet Spot 3 × 12“ geplant. Sind die Beine dann schwer, wähle in der Coach-Karte „Heute anpassen“.', 'That was too fast for an easy day.', '“Sweet Spot 3 × 12” is planned tomorrow. If your legs feel heavy then, choose “Adjust today” on the coach card.'],
  ['U4', CA_BASE, "{verdict:'over', score:40, grade:'Anderes Training als geplant'}", '', 'Geplant war locker, gefahren bist du Intervalle.', 'Die nächste lockere Einheit bewusst ruhig fahren.', 'Easy was planned, you rode intervals.', 'Keep the next easy ride deliberately calm.'],
  ['U7', CA_SST, `{verdict:'over', ${CA_IN3}}`, '', 'Intervalle geschafft, aber härter als vorgegeben.', 'Beim nächsten Mal an die Vorgabe halten, das spart Erholung.', 'Intervals done, but harder than prescribed.', 'Stick to the target next time, it saves recovery.'],
  ['U5', CA_SST, `{verdict:'under', score:55, ${CA_IN3}}`, '', 'Die Intervalle lagen heute unter dem Ziel. Das kommt vor.', 'Heute gut essen und schlafen, der Plan bleibt.', "Today's intervals were below target. It happens.", 'Eat and sleep well today, the plan stays.'],
  ['U5', CA_SST, `{verdict:'under', score:55, ${CA_IN3}, adj:'Deshalb hat die App „Schwelle 2×20“ am Dienstag angepasst: ein Intervall weniger.'}`, '', 'Die Intervalle lagen heute unter dem Ziel. Das kommt vor.', 'Die nächste harte Einheit ist etwas gekürzt. Rückgängig ist möglich.', "Today's intervals were below target. It happens.", 'Your next hard session is slightly shortened. You can undo this.'],
  ['U3', CA_SST, "{verdict:'wrong', score:35, grade:'Anderes Training als geplant'}", '', 'Das war eine lockere Fahrt, nicht die geplante Einheit.', 'Nachholen musst du nichts, der Plan läuft normal weiter.', 'That was an easy ride, not the planned session.', 'No need to make it up, the plan carries on as normal.'],
  ['U2', CA_TEST, "{verdict:'wrong', score:35, grade:'Anderes Training als geplant'}", '', 'Als Fitness-Check zählt diese Fahrt nicht.', 'Hol ihn ausgeruht nach einem lockeren Tag nach.', "This ride doesn't count as a fitness check.", 'Repeat it rested, after an easy day.'],
  ['U1', CA_BASE, "{verdict:'nodata', score:null, hasP:false, grade:'Nicht bewertbar'}", '', 'Ohne Watt- und Pulsdaten kann ich die Fahrt nicht bewerten.', 'Der Plan läuft normal weiter.', "Without power and heart rate data I can't assess this ride.", 'The plan carries on as normal.'],
  ['U8', CA_BASE, '{hrc:{flag:true}}', '', 'Die Leistung hat gepasst, dein Puls lag höher als üblich.', 'Morgen ruhiger angehen und auf dein Gefühl achten.', 'Power was right, your heart rate was higher than usual.', 'Take it easier tomorrow and listen to your body.'],
  ['U8', CA_BASE, "{hrc:{flag:true}, a:{n:'Feierabendrunde', day:iso(0), km:38.2, sec:4500, tss:60, np:180, tAvg:25}}", '', 'Leistung im Plan. Der höhere Puls passt zur Wärme.', 'Heute mehr trinken.', 'Power on plan. The higher heart rate fits the heat.', 'Drink more today.'],
  ['U11', CA_BASE, '{rpe:6}', '', 'Die Werte passen, aber es fühlte sich hart an.', 'Fühlst du dich morgen noch so, wähle in der Coach-Karte „Heute anpassen“.', 'The numbers fit, but it felt hard.', 'If you still feel like this tomorrow, choose “Adjust today” on the coach card.'],
  ['U11', CA_BASE, "{feel:'low'}", '', 'Die Werte passen, aber es fühlte sich hart an.', 'Fühlst du dich morgen noch so, wähle in der Coach-Karte „Heute anpassen“.', 'The numbers fit, but it felt hard.', 'If you still feel like this tomorrow, choose “Adjust today” on the coach card.'],
  ['U14', "D('race', 'Rennen', 120, 80, 100, '90 U/min', 'x', 'y')", '{}', '', 'Rennen geschafft.', 'Jetzt zählt Erholung: morgen locker oder frei.', 'Race done.', 'Recovery counts now: easy or off tomorrow.']];
test('1.2, 1.3, 1.9: Fahrt-Rückmeldung je Urteil U1 bis U14: Kernsatz und Folge für morgen aus dem Planstand, Deutsch und Englisch, höchstens eine Zahlenangabe', async () => {
  const bad = [];
  for (const [u, unit, o, morgen, kd, fd, ke, fe] of CA_URTEIL) {
    const a = await caFriApp(unit, morgen), nm = `${u} ${o}`, p0 = caJ(a, 'S.plan'); a.$(caExe(o)); if (/wrong/.test(o)) a.$('S.done[4] = false; save()'); a.page(null);
    const rm = caRm(a); if (!rm || String(rm.u).slice(0, u.length) !== u) bad.push(`${nm}: Urteil ${JSON.stringify(rm)}`);
    if (caKern(a) !== kd) bad.push(`${nm}: Kern „${caKern(a)}“ statt „${kd}“`); if (!caCard(a).includes(fd)) bad.push(`${nm}: Folge fehlt „${fd}“: ${caCard(a).replace(/\s+/g, ' ')}`);
    if (a.$("document.querySelectorAll('#fx-cokern').length") !== 1) bad.push(nm + ': Kernsatz nicht genau einmal'); if (caWords(caKern(a)) > 15) bad.push(nm + ': Kernsatz zu lang');
    if ((caKern(a).match(/\d+/g) || []).length > 2 || /\d\s?(%|W\b|bpm)|TSS/.test(caKern(a))) bad.push(nm + ': Zahlenliste im Kernsatz');
    if (/nachholen|Nachholen/.test(caCard(a)) && !/Nachholen musst du nichts/.test(caCard(a))) bad.push(nm + ': Nachholen als Auftrag');
    if (JSON.stringify(caJ(a, 'S.plan')) !== JSON.stringify(p0)) bad.push(nm + ': Rückmeldung ändert den Plan');
    /* 1.7: nach der Fahrt keine Kacheln zu Zeit, Lust, Verschieben */
    if (/Bin bereit|Richtig Bock|Heute anpassen|Wenig Zeit|Keine Lust|Geht heute nicht/.test(caCard(a).replace(fd, ''))) bad.push(nm + ': Antwort-Kacheln nach der Fahrt');
    if (!/Zur Fahrt-Bewertung/.test(caCard(a))) bad.push(nm + ': Verweis auf die Fahrt-Bewertung fehlt');
    /* Englisch: Bewertung neu einsetzen (der Sprachwechsel zieht die Pulsprüfung der gespeicherten Bewertung nach, die Testdaten haben keine Pulskurve) */
    await a.en(); a.$(caExe(o)); if (/wrong/.test(o)) a.$('S.done[4] = false; save()'); a.page(null); await a.tick(30); if (caKern(a) !== ke) bad.push(`${nm} EN: Kern „${caKern(a)}“ statt „${ke}“`); if (!caCard(a).includes(fe)) bad.push(`${nm} EN: Folge fehlt „${fe}“: ${caCard(a).replace(/\s+/g, ' ')}`);
    a.noErrors(nm);
  }
  eq(bad, [], 'Urteile');
});

test('1.2: Grenzwerte der Urteile (Dauer 0,75 · 0,9 · 1,3; Anstrengung Erwartung + 1; 85 Punkte; Wärme ab 25 °C) und Rangfolge', async () => {
  const a = await caApp(), u = (e, o) => a.$(`coFahrtUrteil(${e}, ${o || '{}'})`), B = (o, t) => `{verdict:'ok', dr:1, score:92, x:{t:'${t || 'base'}'}, ...${o || '{}'}}`;
  eq([u(B('{dr:.74}')), u(B('{dr:.75}')), u(B('{dr:.89}')), u(B('{dr:.9}')), u(B('{dr:1.3}')), u(B('{dr:1.31}'))], ['U9', 'U12', 'U12', 'U13', 'U13', 'U10'], 'Dauer');
  eq([u(B('{rpe:5}')), u(B('{rpe:6}')), u(B('{rpe:8}', 'sst')), u(B('{rpe:9}', 'sst')), u(B('{rpe:10}', 'vo2')), u(B('{rpe:10}', 'test'))], ['U13', 'U11', 'U13', 'U11', 'U13', 'U13'], 'Anstrengung über Erwartung + 1');
  eq([u(B("{hrc:{flag:true}, a:{tAvg:24.9}}")), u(B("{hrc:{flag:true}, a:{tAvg:25}}")), u(B('{}'), "{hs:{id:'x'}}")], ['U8', 'U8w', 'U8'], 'Puls und Wärme');
  /* Rangfolge: erstes zutreffendes gilt */
  eq(u(B("{verdict:'nodata', dr:.5}")), 'U1'); eq(u(B("{verdict:'wrong', dr:.5}", 'test')), 'U2'); eq(u(B("{verdict:'wrong', dr:.5}", 'sst')), 'U3'); eq(u(B("{verdict:'under', dr:.7, iv:[]}", 'sst')), 'U5', 'unter dem Ziel vor „deutlich kürzer“');
  eq(u(B("{verdict:'over', dr:1.5}")), 'U6', 'zu hart vor „länger“'); eq(u(B("{verdict:'over', dr:1.5, iv:[{st:'hi'}]}", 'thr')), 'U7'); eq(u(B("{hrc:{flag:true}, dr:.7}")), 'U8', 'Puls vor Dauer'); eq(u(B('{dr:.5}', 'race')), 'U14', 'Rennen vor Dauer');
  eq(u(B("{dr:.8, feel:'low'}")), 'U11', 'hart angefühlt vor „etwas kürzer“'); eq(u(B('{}'), '{krank:true}'), 'U0'); eq(u(B("{verdict:'nodata'}"), '{krank:true}'), 'U0', 'krank zuerst');
  /* Lob: 85 Punkte */
  const lob = (sc, o, d) => a.$(`coFahrtLob({score:${sc}, x:{t:'base'}, ${d || 'hasP:true'}}, 'U13', ${o || '{}'})`); eq([lob(84), lob(85), lob(100, '{ruhig:true}')], [false, true, false]);
  /* Teil 6 (6.2): Lob nur bei bewerteter Intensität (Wattdaten oder Puls-Prüfung) */
  eq([lob(100, '', 'hasP:false'), lob(100, '', 'hasP:false, hrc:null'), lob(100, '', 'hasP:false, hrc:{flag:false}')], [false, false, true], 'ohne Watt und ohne Puls-Prüfung kein Lob');
  eq(['U12', 'U14', 'U10', 'U7', 'U5', 'U9', 'U11'].map(k => a.$(`coFahrtLob({score:100, x:{t:'base'}}, '${k}', {})`)), Array(7).fill(false), 'kein Lob außerhalb von U13');
  a.noErrors();
});

test('1.2, 1.6: U0: Fahrt am Krank-Tag nur „Fahrt gespeichert“, kein Urteil, keine Abfrage; Z1 und Z2: Zusatzfahrt sachlich mit Folge; voller als geplant', async () => {
  for (const lv of ['sick', 'neck', 'inj']) {
    const a = await caApp({unit:CA_BASE}); a.$(caExe('{}')); a.$(`feelMsg = null; feelDay(3, '${lv}')`); await a.tick(30);
    eq(caRm(a).u, 'U0', lv); ok(/Fahrt gespeichert\./.test(caCard(a)) && !/Locker geblieben|Dauer und Tempo|im Plan\.|Wie anstrengend war’s|Morgen:/.test(caCard(a)), `${lv}: kein Urteil über die Leistung: ${caCard(a)}`);
    ok(!/Fahrt gespeichert/.test(caKern(a)) && caKern(a), 'Anweisung der Regel bleibt der Kernsatz: ' + caKern(a)); ok(a.$("!!S.p.exe[S.wk + '-3']"), 'Fahrt bleibt');
    if (lv === 'sick') { await a.en(); await a.tick(30); ok(/Ride saved\./.test(caCard(a)), caCard(a)); } a.noErrors();
  }
  const Z = [['z2', false, 'Lockere Zusatzfahrt, passt in die Woche.', 'Der Plan läuft normal weiter.', 'Easy extra ride, fits the week.', 'The plan carries on as normal.', 'Z1'], ['rec', false, 'Lockere Zusatzfahrt, passt in die Woche.', 'Der Plan läuft normal weiter.', 'Easy extra ride, fits the week.', 'The plan carries on as normal.', 'Z1'],
    ['z2', true, 'Zusatzfahrt gespeichert. Die Woche ist damit voller als geplant.', 'Der Plan läuft normal weiter.', 'Extra ride saved. Your week is now fuller than planned.', 'The plan carries on as normal.', 'Z1v'],
    ['tempo', false, 'Zusatzfahrt mit harten Abschnitten.', 'Morgen locker bleiben.', 'Extra ride with hard sections.', 'Stay easy tomorrow.', 'Z2'], ['hard', true, 'Zusatzfahrt mit harten Abschnitten.', 'Morgen locker bleiben.', 'Extra ride with hard sections.', 'Stay easy tomorrow.', 'Z2']];
  for (const [cls, voll, kd, fd, ke, fe, u] of Z) {
    const a = await caFriApp('{...REST}'); a.$(caExtra('zx', cls)); a.$(`xrWeekTss = () => ({planned:100, act:${voll ? 111 : 110}})`); a.page(null); const nm = cls + (voll ? ' voll' : '');
    eq(caJ(a, 'S.p.extra.zx.rm'), {u, v:4, lob:0}, nm + ': Schlüssel, nie Lob für mehr als geplant'); eq(caKern(a), kd, nm); ok(caCard(a).includes(fd), nm + ': ' + caCard(a)); ok(!/Wie anstrengend war’s|Bin bereit|Gut erholt/.test(caCard(a)), nm + ': keine Abfrage: ' + caCard(a));
    await a.en(); await a.tick(30); eq(caKern(a), ke, nm + ' EN'); ok(caCard(a).includes(fe), nm + ' EN: ' + caCard(a)); a.noErrors();
  }
});

test('1.5: Lob nur, wenn verdient: nicht unter 85 Punkten, nicht nach müde/platt/krank in den letzten 3 Tagen, nicht im ruhigen Modus, nie für mehr als geplant', async () => {
  const LOB = /Locker geblieben|Ruhig gefahren|Saubere Einheit|Gut umgesetzt|Die Einheit saß|geschafft|Well done|Nailed it|Clean session/;
  const lauf = async (o, pre, mod) => { const a = await caApp({unit:CA_BASE}); if (pre) a.$(pre); if (mod) caMod(a, mod); a.$(caExe(o)); a.page(null); const r = {rm:caRm(a), kern:caKern(a), card:caCard(a)}; a.noErrors(); return r; };
  let r = await lauf('{}'); eq([r.rm.u, r.rm.lob], ['U13', 1], 'Gegenprobe: alles erfüllt'); ok(LOB.test(r.card), r.card);
  r = await lauf('{score:84}'); eq([r.rm.u, r.rm.lob], ['U13', 0], '84 Punkte'); ok(!LOB.test(r.card) && /Morgen: „Grundlage Z2“, wie geplant\./.test(r.card), 'Bestätigung ohne Lob, gleiche Folge: ' + r.card);
  r = await lauf('{score:85}'); eq(r.rm.lob, 1, '85 Punkte');
  for (const [k, lv] of [[2, 'tired'], [1, 'heavy'], [0, 'tired']]) { r = await lauf('{}', `S.plan[${k}] = {...S.plan[${k}], feel:'${lv}'}; save()`); eq(r.rm.lob, 0, `${lv} vor ${3 - k} Tagen`); ok(!LOB.test(r.card), r.card); }
  r = await lauf('{}', "S.plan[2] = {...S.plan[2], feel:'neck'}; save()"); eq(r.rm.lob || 0, 0, 'erkältet gestern'); ok(!LOB.test(r.card), r.card);
  r = await lauf('{}', '', "pk => { pk._i.ovl = ['a', 'b']; }"); eq(r.rm.lob, 0, 'Überlastung'); ok(!LOB.test(r.card), r.card);
  r = await lauf('{}', '', "pk => { pk._i.gap = {g:9, L:'2026-11-02'}; }"); eq(r.rm.lob, 0, 'Pause'); ok(!LOB.test(r.card), r.card);
  for (const o of ['{rpe:6}', "{feel:'low'}", '{dr:1.4}', '{dr:.8}', '{dr:.7}', "{verdict:'over'}", "{verdict:'under', iv:[{st:'low'}]}"]) { r = await lauf(o); eq(r.rm.lob, 0, o); ok(!LOB.test(r.card.replace(/Long Ride/g, '')), `${o}: ${r.card}`); }
  /* „Alle Intervalle …“ nur, wenn wirklich alle im Ziel lagen; kein „aber“ nach einem Lob */
  const a = await caApp(); a.$(caExe("{iv:[{st:'in'}, {st:'in'}, {st:'low'}]}")); a.page(null); ok(!/Alle Intervalle/.test(caCard(a)) && (!/Intervallen im Ziel/.test(caKern(a)) || /^2 von 3 /.test(caKern(a))), caKern(a)); ok(!/ aber /.test(caKern(a))); a.noErrors();
});

test('1.6: Vorrang der Sicherheit: bei Pause, Überlastung, Puls-Hinweis und nach Krankheit bleibt die Nachricht der Regel, die Fahrt steht sachlich darunter, ohne Lob und Folge', async () => {
  const LOB = /Locker geblieben|Ruhig gefahren|Saubere Einheit|Gut umgesetzt|geschafft/;
  for (const [nm, rid, mod, kern, bleibt] of [['Überlastung', 'R2', "pk => { pk._i.ovl = ['a', 'b']; }", 'Mehrere Zeichen deuten auf viel Belastung und wenig Erholung.', /Erholungswoche einlegen\s+Plan so lassen/],
    ['Pause', 'R1', "pk => { pk._i.gap = {g:9, L:'2026-11-02'}; }", 'Seit 9 Tagen keine Fahrt. Ein sanfter Wiedereinstieg ist sinnvoll.', /Wiedereinstieg einplanen\s+Plan so lassen/]]) {
    const a = await caApp({unit:CA_BASE}); caMod(a, mod); a.$(caExe('{}')); a.page(null); eq(a.$('coRule(coPack()).id'), rid); eq(caKern(a), kern, nm + ': Kernsatz der Regel bleibt');
    const c = caCard(a); ok(bleibt.test(c), nm + ': Knöpfe der Regel bleiben: ' + c); ok(/Dauer und Tempo haben gepasst\.|Die Fahrt lag im Plan\./.test(c) && !LOB.test(c), nm + ': Fahrt sachlich: ' + c); ok(!/Morgen: „|Wie anstrengend war’s/.test(c), nm + ': keine Folge, keine zweite Kachelgruppe: ' + c);
    eq(caRm(a).lob, 0); eq(a.$("document.querySelectorAll('#fx-cocard .cokach').length"), 1, 'eine Kachelgruppe'); a.noErrors();
  }
  /* Puls-Hinweis: Pflichtsatz, Knopf und Rang bleiben; die auffällige Fahrt selbst bekommt U8 */
  const p = await fpApp({unit:fpBase(90)}); p.$(fpVo2(9)); p.$('S.hlthOk = true; dfxAkt = () => null; save()'); p.$(caExe('{}')); p.$("S.p.exe[S.wk + '-3'].rid = 'cur'; save()"); p.page(null);
  eq(p.$('coRule(coPack()).id'), 'R4p'); let c = caCard(p); ok(/^Dein Puls war zuletzt höher als üblich\./.test(caKern(p)), caKern(p)); ok(/Kein Ersatz für ärztlichen Rat\. Bei Brustschmerz, Atemnot, Herzstolpern oder Schwindel: aufhören und ärztlich abklären lassen\./.test(c), 'Pflichtsatz: ' + c);
  eq(caRm(p).u, 'U8'); ok(/Die Leistung hat gepasst, dein Puls lag höher als üblich\./.test(c) && !LOB.test(c) && !/Morgen: „/.test(c), c); ok(/Verstanden/.test(c), 'Knopf der Regel'); p.noErrors();
  /* Tag +1 nach Krankheit: Frage bleibt, Fahrt nur gespeichert */
  const k = await caSick1('sick'); k.$(caExe('{}')); k.page(null); c = caCard(k); eq(caKern(k), 'Erholung nach Krankheit: heute nur locker fahren.'); ok(/Fahrt gespeichert\./.test(c) && !LOB.test(c) && /Nur wenn du seit 24 Stunden fieberfrei bist\./.test(c), c); eq(caRm(k).u, 'U0'); k.noErrors();
});

test('Ohne Leistungsmesser: harte Einheit nur mit Pulsdaten bekommt kein Lob „locker geblieben“; ohne Watt und Puls „nicht bewertbar“ (U1)', async () => {
  const fahr = (a, hr) => a.$(`(() => { const x = S.plan[3], f = {id:'car', n:'Runde', day:iso(0), sec:x.m * 60, km:30, tss:50, np:0}, e = exeEval(x, f, null, S.p.ftp, ${hr}); S.p.exe = S.p.exe || {}; S.p.exe[S.wk + '-3'] = {...e, a:f, x:{t:x.t, n:x.n, m:x.m, lo:x.lo, hi:x.hi, iv:x.iv || null}, rid:'car', day:iso(0)}; S.done[3] = true; save(); return JSON.stringify([e.verdict, e.hasP ? 1 : 0, e.iv]); })()`);
  /* weder Watt noch Puls: nicht bewertbar, sachlich, ohne Lob */
  const n = await caApp(); eq(JSON.parse(fahr(n, 'null')), ['nodata', 0, null]); n.page(null); eq(caRm(n).u, 'U1'); eq(caRm(n).lob, 0); ok(/Watt- und Pulsdaten/.test(caKern(n)), caKern(n)); ok(/Der Plan läuft normal weiter\./.test(caCard(n))); n.noErrors();
  /* Sweet Spot nur mit Puls (Verteilung in Schlägen je Sekunde): Die App kann die Intervalle nur grob beurteilen */
  const a = await caApp(); eq(JSON.parse(fahr(a, '{120:2400, 150:900, 165:1200}')).slice(0, 2), ['ok', 0], 'bewertet nur die Dauer'); a.page(null);
  ok(/Ohne Leistungsdaten lassen sich Intervalle nur grob beurteilen/.test(a.$("S.p.exe[S.wk + '-3'].msgs.join(' ')")), 'Hinweis der Fahrt-Bewertung');
  ok(!/Locker geblieben|Ruhig gefahren|Grundlage auf|Tempo haben gepasst|Alle Intervalle/.test(caKern(a)), 'Kernsatz zu einer Sweet-Spot-Einheit ohne Wattdaten: ' + caKern(a));
  await a.en(); await a.tick(30); ok(!/kept it easy|Steady and easy|pace were on target|All intervals/.test(caKern(a)), 'EN: ' + caKern(a)); a.noErrors();
});

/* Erwartete Anstrengung je Einheit (1 bis 10), wie in der Fahrt-Bewertung hinterlegt (Fachregeln 5.5) */
const CA_RPEX = {rec:[1, 3], base:[2, 4], com:[2, 4], long:[3, 5], sst:[5, 7], thr:[6, 8], vo2:[7, 9], test:[8, 10], race:[6, 10]};
const CA_RPE_U = {rec:CA_REC, base:CA_BASE, com:"D('com', 'Pendeln', 50, 45, 65, '90 U/min', 'x', 'y')", long:CA_LONG, sst:CA_SST, thr:caIv('thr', 'Schwelle', 4, 8, 95, 100), vo2:caIv('vo2', 'VO2max', 5, 3, 106, 120), test:CA_TEST, race:"D('race', 'Rennen', 120, 80, 100, '90 U/min', 'x', 'y')"};
test('5.5, 1.7: „Wie war’s?“ für alle Einheitstypen: Leicht, Passend, Hart schreiben die Anstrengung; „Hart“ → Folge (U11) außer bei VO2max, Fitness-Check, Rennen; „Leicht“ löst nie mehr aus', async () => {
  eq(Object.keys(CA_RPEX).sort(), caJ(await caApp(), 'Object.keys(RPEX).sort()'), 'alle Typen der App abgedeckt');
  for (const [t, ex] of Object.entries(CA_RPEX)) {
    const a = await caApp({unit:CA_RPE_U[t], morgen:CA_BASE}); eq(a.$('S.plan[3].t'), t, 'Einheit ' + t); a.$(caExe('{}')); a.page(null);
    const e = () => caJ(a, "S.p.exe[S.wk + '-3']"), p0 = caJ(a, 'S.plan'), u0 = caRm(a).u, tip = async l => { [...a.w.document.querySelectorAll('#fx-corpe .cokach button')].find(b => b.innerText.trim() === l).click(); await a.tick(30); };
    ok(/Wie anstrengend war’s\?[\s\S]*Leicht\s+Passend\s+Hart/.test(caCard(a)), t + ': Abfrage: ' + caCard(a)); eq(caJ(a, "[...document.querySelectorAll('#fx-corpe .cokach button')].map(b => b.getAttribute('aria-pressed'))"), ['false', 'false', 'false'], 'nichts vorgewählt');
    await tip('Passend'); eq(e().rpe, Math.round((ex[0] + ex[1]) / 2), t + ': Passend = Mitte'); eq(caRm(a).u, u0, t + ': Passend ändert das Urteil nicht'); ok(/Anstrengung: Passend/.test(caCard(a)) && /Ändern/.test(caCard(a)), caCard(a));
    a.w.document.querySelector('#fx-corpe .colink').click(); await a.tick(30); eq(caJ(a, "[...document.querySelectorAll('#fx-corpe .cokach button')].map(b => b.getAttribute('aria-pressed'))"), ['false', 'true', 'false'], t + ': „Ändern“ zeigt die getippte Kachel');
    await tip('Leicht'); eq(e().rpe, Math.max(1, ex[0] - 2), t + ': Leicht'); eq(caRm(a).u, u0); eq(caJ(a, 'S.plan'), p0, t + ': „Leicht“ ändert den Plan nicht'); eq(e().acts, [], t + ': „Leicht“ ohne Vorschlag (kein Mehr, kein FTP)'); ok(/Anstrengung: Leicht/.test(caCard(a)));
    ok(!/länger fahren|Mehr-Angebot|FTP auf/.test(caCard(a)), caCard(a));
    a.w.document.querySelector('#fx-corpe .colink').click(); await a.tick(30); await tip('Hart'); eq(e().rpe, Math.min(10, ex[1] + 2), t + ': Hart'); ok(/Anstrengung: Hart/.test(caCard(a)), caCard(a));
    if (['vo2', 'test', 'race'].includes(t)) { eq(caRm(a).u, u0, t + ': „Hart“ ohne Folge'); eq(caJ(a, 'S.plan'), p0); ok(!/fühlte sich hart an|angefühlt hat es sich hart/.test(caCard(a)), caCard(a)); }
    else { eq([caRm(a).u, caRm(a).lob], ['U11', 0], t + ': „Hart“ → U11, Lob entfällt'); ok(/fühlte sich hart an|angefühlt hat es sich hart/.test(caKern(a)), caKern(a));
      ok(/Fühlst du dich morgen noch so, wähle in der Coach-Karte „Heute anpassen“\.|Die nächste harte Einheit ist etwas gekürzt\. Rückgängig ist möglich\.|Zu dieser Fahrt gibt es einen Vorschlag\. Du entscheidest\./.test(caCard(a)), t + ': Folge nach Planstand: ' + caCard(a)); }
    eq(caJ(a, 'coGedAt(iso(0)).a.filter(q => /^rpe:/.test(q))'), ['rpe:p', 'rpe:l', 'rpe:h'], 'Gedächtnis'); a.noErrors('Typ ' + t);
  }
  /* Englisch */
  const b = await caApp({unit:CA_BASE}); b.$(caExe('{}')); await b.en(); b.page(null); ok(/How hard was it\?\s+Easy\s+As planned\s+Hard/.test(caCard(b)), caCard(b)); b.w.coRpeSet('h'); await b.tick(30); ok(/Effort: Hard/.test(caCard(b)) || /Hard \(6\/10\)/.test(caCard(b)), caCard(b)); ok(!/Anstrengung|Ändern/.test(caCard(b)), 'EN vollständig: ' + caCard(b)); b.noErrors();
});

test('1.2: mehrere Fahrten an einem Tag = eine Rückmeldung: geplante Einheit vor Zusatzfahrt, sonst die neueste; Zusatzfahrt bei offener Einheit; Pendeltag mit fehlendem Rückweg', async () => {
  /* geplante Einheit und Zusatzfahrt */
  let a = await caApp({unit:CA_BASE}); a.$(caExe('{}')); a.$(caExtra('zx', 'hard', 5)); a.page(null);
  eq(a.$("document.querySelectorAll('#fx-cokern').length"), 1); eq(caKern(a), 'Locker geblieben, genau wie geplant.'); ok(!/Zusatzfahrt/.test(caCard(a)), 'nur die Rückmeldung der geplanten Einheit: ' + caCard(a));
  eq(a.$("document.querySelectorAll('#fx-cocard .cokach').length"), 1, 'eine Kachelgruppe'); a.noErrors();
  /* zwei Zusatzfahrten am Ruhetag: die neueste */
  a = await caApp({unit:'{...REST}'}); a.$(caExtra('z1', 'z2', 1)); a.$(caExtra('z2', 'hard', 9)); a.page(null);
  ok(/harte[n]? Abschnitte/.test(caKern(a)), 'neueste Zusatzfahrt: ' + caKern(a)); ok(!/passt in die Woche/.test(caCard(a)), 'nicht doppelt: ' + caCard(a)); eq(a.$("document.querySelectorAll('#fx-cokern').length"), 1); a.noErrors();
  /* Zusatzfahrt, geplante Einheit noch offen: Nachricht des Tages und Antworten bleiben, Rückmeldung als Zeile darunter, ohne Folge */
  a = await caApp({unit:CA_BASE}); a.$(caExtra('z1', 'z2', 1)); a.page(null); const c = caCard(a);
  ok(/Grundlage Z2/.test(caKern(a)), caKern(a)); ok(/passt in die Woche\./.test(c) && /Bin bereit\s+Richtig Bock\s+Heute anpassen/.test(c) && !/Der Plan läuft normal weiter|Morgen locker/.test(c), c); eq(a.$("document.querySelectorAll('#fx-cocard .cokach').length"), 1); a.noErrors();
  /* Pendeltag: solange ein Teil fehlt, bleibt die Nachricht des Tages */
  a = await caApp({unit:CA_BASE}); a.$(caExe('{partial:true}')); a.$('S.done[3] = false; save()'); a.page(null);
  ok(/Grundlage Z2/.test(caKern(a)), 'Nachricht des Tages bleibt: ' + caKern(a)); ok(/Hinweg bewertet, Rückweg fehlt noch\./.test(caCard(a)) && !/Wie anstrengend war’s|Locker geblieben|Morgen: „/.test(caCard(a)), caCard(a));
  await a.en(); await a.tick(30); ok(/Outbound leg assessed, return leg still missing\./.test(caCard(a)), caCard(a)); a.noErrors();
});

test('Ort: Die Rückmeldung bleibt im Logbuch an der Fahrt (Urteil ohne Folge), aus dem gespeicherten Schlüssel in Deutsch und Englisch, auch am Folgetag und nach einem Neustart', async () => {
  const a = await caApp({unit:CA_BASE}); a.$(caExe('{}')); a.$("S.arch = [...(S.arch || []), {id:'car', n:'Feierabendrunde', day:iso(0), km:38.2, sec:4500, tss:60, np:180, hm:200}]; save()"); a.page(null);
  eq(caRm(a), {u:'U13', v:3, lob:1}); const zeile = x => (x.text().match(/Caden: [^\n]+/) || [''])[0];
  a.w.lbOpenRide('car'); await a.tick(30); eq(a.$('pg'), 'lb-ride'); eq(zeile(a), 'Caden: Locker geblieben, genau wie geplant.'); ok(!/Morgen: „Grundlage Z2“, wie geplant/.test(a.text()), 'ohne Folge');
  eq(caJ(a, 'S.lb.car.rm'), {u:'U13', v:3, lob:1}, 'Schlüssel im Logbuch-Eintrag, kein Text');
  await a.en(); await a.tick(30); eq(zeile(a), 'Caden: You kept it easy, exactly as planned.'); a.noErrors();
  /* Folgetag, Neustart: derselbe Satz, auch wenn inzwischen „müde“ eingetragen ist und die Bewertung im Plan fehlt */
  /* Der Speicherstand ist englisch: bis die Übersetzung geladen ist, steht #app auf visibility:hidden (i18nwait) und innerText ist leer.
     Darauf warten, statt auf die Zeit zu setzen (in der CI dauerte das Entpacken länger als tick(30)) */
  const b = await boot({now:caFri, store:a.store()}); await b.w.i18nLoad(); b.$("S.lang = 'de'; S.hlthOk = true; save()"); b.page(null); b.w.lbOpenRide('car'); await b.tick(30); eq(zeile(b), 'Caden: Locker geblieben, genau wie geplant.', 'am Folgetag');
  b.$("delete S.p.exe[S.wk + '-3']; save()"); b.w.lbOpenRide('car'); await b.tick(30); eq(zeile(b), 'Caden: Locker geblieben, genau wie geplant.', 'aus dem Logbuch-Eintrag');
  b.$('S.coach.on = false; save()'); b.w.lbOpenRide('car'); await b.tick(30); eq(zeile(b), '', 'Coach aus: keine Zeile'); b.noErrors();
  /* Zusatzfahrt: Schlüssel Z1v bleibt, auch wenn die Woche später nicht mehr „voller als geplant“ ist */
  const z = await caApp({unit:'{...REST}'}); z.$(caExtra('zx', 'z2')); z.$("S.arch = [...(S.arch || []), {id:'zx', n:'Abendrunde', day:iso(0), km:25, sec:3600, tss:40, np:150, hm:100}]; window.caV = {planned:100, act:130}; xrWeekTss = () => window.caV; save()"); z.page(null);
  eq(caJ(z, 'S.p.extra.zx.rm').u, 'Z1v'); z.$('window.caV = {planned:100, act:50}'); z.setNow(caFri); z.page(null); z.w.lbOpenRide('zx'); await z.tick(30);
  ok(/^Caden: (Zusatzfahrt gespeichert\. Die Woche ist damit voller als geplant\.|Mit der Zusatzfahrt ist die Woche voller als geplant\.)$/.test(zeile(z)), zeile(z)); await z.en(); await z.tick(30); ok(/^Caden: (Extra ride saved\. Your week is now fuller than planned\.|With the extra ride your week is fuller than planned\.)$/.test(zeile(z)), zeile(z)); z.noErrors();
  /* alter Logbuch-Eintrag ohne Schlüssel: Urteil aus den gespeicherten Feldern, ohne Lob */
  const o = await caApp(); o.$("S.lb = {alt:{k:'p', day:'2026-10-20', w:1, i:1, n:'Grundlage Z2', t:'base', score:95, grade:'Sehr gut umgesetzt', verdict:'ok', msgs:[], adj:'', sm:60, am:60, at:1}}; S.arch = [{id:'alt', n:'Alt', day:'2026-10-20', km:20, sec:3600, tss:30, np:150}]; save()");
  o.w.lbOpenRide('alt'); await o.tick(30); ok(/^Caden: (Dauer und Tempo haben gepasst\.|Die Fahrt lag im Plan\.)$/.test(zeile(o)), 'alte Fahrt: ' + zeile(o));
  /* Teil 6 (6.2): alte Fahrt ohne Wattdaten: nur die Dauer */
  o.$("S.arch[0].np = 0; save()"); o.w.lbOpenRide('alt'); await o.tick(30); eq(zeile(o), 'Caden: Die Dauer hat gepasst.', 'alte Fahrt ohne Watt'); o.noErrors();
});

/* ---------- Teil 3: Gedächtnis, keine Wiederholung ---------- */
test('3.1: Gedächtnis hält höchstens 14 Tage, verwirft Kaputtes und Zukünftiges, gehört zur Sicherung; alte Sicherung und alter Stand ohne Gedächtnis laden', async () => {
  const a = await caApp();
  a.$("S.coach.ged = Array.from({length:20}, (q, k) => ({d:iso(-k), r:'OK', k:'ok:0', a:['lust', 7, 'x'.repeat(40)]})).concat([{d:'kaputt'}, null, 'x', {d:iso(1), r:'OK', k:'', a:[]}, {d:iso(-2), r:'R5a', k:'doppelt', a:[]}]); save()"); a.page(null);
  const G = caJ(a, 'coGed()'); eq([G.length, G[0].d, G[G.length - 1].d], [14, a.$('iso(-13)'), a.$('iso(0)')], '14 Tage, heute zählt mit'); eq(new Set(G.map(g => g.d)).size, 14, 'je Tag ein Eintrag');
  ok(G.every(g => g.a.every(q => typeof q === 'string' && q.length <= 12)), 'nur kurze Kennungen'); eq(caJ(a, 'S.coach.ged.length'), 14, 'gespeichert wird nur das Fenster');
  eq(caJ(a, "[coGedN('lust', 7), coGedN('lust', 14), coGedN('lust', 1)]"), [7, 14, 1]);
  /* Regel und Kennung des Kernsatzes von heute werden festgehalten, keine Texte */
  const h = caJ(a, 'coGedAt(iso(0))'); eq(h.r, a.$('coRule(coPack()).id')); ok(/^\w+:\d+$/.test(h.k), 'Kennung statt Text: ' + h.k); ok(!/Sweet Spot|Heute/.test(JSON.stringify(caJ(a, 'S.coach.ged'))), 'kein Kernsatz im Speicher');
  /* Teil der Sicherung */
  await a.w.exportPlans(); const txt = await a.$('__downloads[0].blob').text(), o = JSON.parse(txt); ok(Array.isArray(o.state.coach.ged) && o.state.coach.ged.length === 14, 'Sicherung enthält das Gedächtnis'); a.noErrors();
  /* alte Sicherungsdatei ohne ged, lustH, pos: gültig */
  ['ged', 'lustH', 'pos', 'fitArt'].forEach(k => delete o.state.coach[k]); const alt = a.w.bkParse(JSON.stringify(o)); ok(alt && alt.state && alt.state.coach && alt.state.coach.ged === undefined, 'alte Sicherung ist gültig');
  /* alter Speicherstand ohne die neuen Felder (und mit kaputten Werten): Karte, Antworten und Zähler laufen */
  for (const ged of [undefined, null, 'x', {}, [null, 5]]) {
    const raw = JSON.parse(a.store()[a.$('K')]); ['ged', 'lustH', 'pos', 'fitArt'].forEach(k => delete raw.coach[k]); if (ged !== undefined) { raw.coach.ged = ged; raw.coach.lustH = 'x'; raw.coach.pos = 7; }
    const b = await boot({now:caThu, store:{...a.store(), [a.$('K')]:JSON.stringify(raw)}}); b.$('S.hlthOk = true; save()'); b.page(null); const nm = 'ged ' + JSON.stringify(ged);
    ok(/Bin bereit\s+Richtig Bock\s+Heute anpassen/.test(caCard(b)), nm + ': ' + caCard(b)); eq(caJ(b, 'coGed().map(g => g.d)'), ['2026-11-12'], nm + ': Gedächtnis beginnt neu');
    b.w.coAwTip('anders'); b.w.coAwTip('lust'); await b.tick(30); ok(/Vorschlag: „Sweet Spot 2 × 12“/.test(caCard(b)), nm + ': Antwort läuft'); eq(caJ(b, "[coGedN('lust', 14), coLustHin()]"), [1, ''], nm); b.noErrors(nm);
  }
});

test('3.1: Gedächtnis, „Keine Lust“ und Krank-Antworten gehen in kein Paket: Coach-Paket, KI-Paket, Wunsch-Paket, Push-Sätze', async () => {
  const a = await caApp(); a.$("S.coach.team = 'Rot-Weiss-2027'; S.coach.ged = [{d:iso(-1), r:'OK', k:'ok:0', a:['lust', 'lust+', 'ill:sick', 'geht+']}, {d:iso(-3), r:'R0k', k:'R0k1:0', a:['lust', 'muede', 'ill:ack']}]; S.coach.lustH = {a:iso(-1), b:iso(0)}; S.coach.pos = {d:iso(-1), a:'woche', l:{woche:iso(-1)}}; save()");
  a.w.coAwTip('anders'); a.w.coAwTip('lust'); await a.tick(30); ok(caJ(a, 'coGedAt(iso(0)).a').includes('lust'), 'heute getippt');
  const P = caJ(a, `(() => { const pk = coPack(); pk.datentage = 160; const r = coRule(pk), ki = coKiPrep(pk, r); let wu = null; try { wu = coWuPaket('Kann ich morgen kürzer fahren?', []); } catch (e) { wu = 'Fehler: ' + e.message; }
    return {pack:JSON.stringify(pk), ki:JSON.stringify(ki && ki.paket), kiP:JSON.stringify(coPackKI()), wu:JSON.stringify(wu), push:JSON.stringify(copuTeasers()), rep:JSON.stringify(coReport(pk, r))}; })()`);
  ok(P.pack.length > 200 && P.ki.length > 50 && P.push.length > 100 && P.wu.length > 50 && !/^"Fehler/.test(P.wu), 'Pakete vorhanden: ' + P.wu.slice(0, 120));
  for (const [k, s] of Object.entries(P)) { ok(!/"ged"|lustH|ill:(sick|ack|well)|"lust\+?"|lustK|"geht\+"|R0k1:0|"pos"/.test(s), `${k} enthält Gedächtnis: ${(s.match(/.{0,40}("ged"|lustH|ill:|"lust|lustK|"pos").{0,40}/) || [''])[0]}`);
    if (k !== 'rep' && k !== 'pack') ok(!/[Ll]ust|motivation/i.test(s.replace(/Verlust|lustig/g, '')), `${k}: „Keine Lust“ bleibt im Gerät: ${(s.match(/.{0,40}[Ll]ust.{0,40}/) || [''])[0]}`); }
  /* Verlauf der Kurzformen (geht ins KI-Paket) nennt weder Antworten noch die Kennung des Kernsatzes */
  ok(!/lust|ill:|ok:\d|r5a:\d/.test(JSON.stringify(caJ(a, 'S.coach.hist'))), JSON.stringify(caJ(a, 'S.coach.hist'))); a.noErrors();
});

test('3.2, 3.3: über 7 simulierte Tage steht an Folgetagen nie derselbe Kernsatz (Training, Ruhetage, nach Ausfall, im Tapering); Sicherheitssätze wiederholen sich wörtlich', async () => {
  const norm = s => s.replace(/[„“][^“”]*[“”]/g, '„T“').replace(/\d+/g, 'N');
  for (const [nm, unit, mod, done, rid] of [['Training', CA_BASE, '', true, /^(R5a|OK)$/], ['Ruhetag', '{...REST}', '', true, /^RT$/], ['nach Ausfall', CA_BASE, '', false, /^(R10a|R5a|OK)$/], ['Tapering', CA_BASE, 'pk => { pk._i.taper = true; }', true, /^TP$/], ['fit gemeldet', CA_BASE, '', true, /^(R5f|OK)$/]]) {
    const a = await caApp({start:at(2026, 9, 1)}); if (mod) caMod(a, mod); if (done) a.$('S.done[2] = true; save()'); const K = [], IDs = [];
    for (let k = 0; k < 8; k++) { a.setNow(at(2026, 11, 12 + k)); a.page(null); const i = a.$('todayIdx()'); a.$(`S.plan[${i}] = ${unit}; delete S.coach.act; S.hlthOk = true; save()`); if (nm === 'fit gemeldet') a.$(`coFitMark(${i}, 'bereit')`); a.page(null);
      ok(rid.test(a.$('coRule(coPack()).id')), `${nm}, Tag ${k}: Regel ${a.$('coRule(coPack()).id')}`); const s = caKern(a); ok(s && caWords(s) <= 15, `${nm}, Tag ${k}: ${s}`); K.push(norm(s)); IDs.push(caJ(a, 'coGedAt(iso(0))').k);
      if (done) a.$(`S.done[${i}] = true; save()`); }
    const dopp = K.map((s, k) => k && s === K[k - 1] ? `Tag ${k}: ${s}` : null).filter(Boolean); eq(dopp, [], nm + ': gleicher Kernsatz an Folgetagen (' + IDs.join(' ') + ')');
    eq(caJ(a, 'coGed().length'), 8, nm + ': je Tag ein Eintrag'); a.noErrors(nm);
  }
  /* Sicherheitslagen sind ausgenommen: krank an zwei Tagen hintereinander wörtlich gleich, Schmerzen ebenso */
  for (const [lv, satz] of [['sick', 'Du bist krank gemeldet. Heute ist Ruhetag.'], ['inj', 'Du hast Schmerzen eingetragen. Heute geht Besserung vor.']]) {
    const a = await caApp(); a.$(`feelDay(3, '${lv}')`); await a.tick(20); eq(caKern(a), satz); const s1 = caCard(a).split('\n').filter(Boolean)[2];
    a.setNow(caFri); a.page(null); a.$(`feelDay(4, '${lv}')`); await a.tick(20); eq(caKern(a), satz, lv + ': am Folgetag wörtlich gleich'); eq(caCard(a).split('\n').filter(Boolean)[2], s1, lv + ': Sicherheitszeile wörtlich gleich'); a.noErrors();
  }
  /* 3.2: dieselbe Regel am zweiten Tag wird fortgesetzt statt wiederholt, die Anweisung bleibt */
  const k = await caApp(); k.$("feelDay(3, 'sick')"); k.setNow(caFri); k.page(null); const t1 = caKern(k);
  k.setNow(at(2026, 11, 14)); k.page(null); const t2 = caKern(k); ok(/nur locker/.test(t1) && /nur locker/.test(t2) && t1 !== t2, `Tag +1 „${t1}“, Tag +2 „${t2}“`); k.noErrors();
});

test('3.4, 3.5: Bezug auf gestern höchstens ein Halbsatz aus Tatsachen: Ausfall einmal und ohne Vorwurf, kranker oder gesperrter Tag ist kein Ausfall, nach „Keine Lust“ kein Nachhaken', async () => {
  const DRUCK = /schon wieder|leider|eigentlich|versäumt|musst (?!du nichts)|Pflicht|Disziplin|Ausreden|sonst schaffst|hol.* nach|aufholen/i;
  const tag = async pre => { const a = await caApp({start:at(2026, 9, 1)}); a.setNow(at(2026, 11, 11)); a.page(null); a.$(`S.plan[2] = ${CA_BASE}; S.plan[3] = ${CA_BASE}; S.hlthOk = true; save()`); if (pre) a.$(pre); a.setNow(caThu); a.page(null); return a; };
  let a = await tag(''); eq(a.$('coRule(coPack()).id'), 'R10a', 'gestern ausgefallen'); ok(/^(Gestern ausgefallen\. Heute geht es normal weiter, nachholen musst du nichts\.|Gestern war frei statt Fahrt\. Der Plan läuft normal weiter\.|Die Einheit von gestern entfällt\. Nachholen musst du nichts\.)$/.test(caKern(a)), caKern(a));
  ok(!DRUCK.test(caCard(a)), 'kein Druck: ' + caCard(a)); ok(!a.w.document.getElementById('fx-copos'), 'kein Lob neben einem Ausfall');
  await a.en(); await a.tick(30); ok(/^(Yesterday didn't happen\. Today carries on as normal, no need to make it up\.|Yesterday was a day off instead of a ride\. The plan carries on as normal\.|Yesterday's session is dropped\. No need to make it up\.)$/.test(caKern(a)), caKern(a)); a.w.setLang('de');
  /* am übernächsten Tag wird der Ausfall nicht noch einmal erwähnt */
  a.$('S.done[3] = true; save()'); a.setNow(caFri); a.page(null); a.$('S.plan[4] = ' + CA_BASE + '; save()'); a.page(null); ok(!/Gestern|gestern|ausgefallen|entfällt/.test(caKern(a)), 'nur am Folgetag: ' + caKern(a)); a.noErrors();
  /* krank, gesperrt: kein Ausfall */
  a = await tag("feelDay(2, 'sick')"); ok(!/ausgefallen|entfällt|frei statt Fahrt/.test(caCard(a)), 'krank gestern: ' + caCard(a)); a.noErrors();
  a = await tag('blockDay(2, true)'); ok(a.$('coRule(coPack()).id') !== 'R10a' && !/ausgefallen|frei statt Fahrt/.test(caCard(a)), 'gesperrt gestern: ' + caCard(a)); a.noErrors();
  /* gestern „Keine Lust“ getippt, nichts übernommen, gefahren: kein Nachhaken */
  a = await tag("S.done[2] = true; S.coach.ged = [{d:iso(0), r:'OK', k:'ok:0', a:['lust']}]; save()"); ok(!/Lust|motivation/i.test(caCard(a)), 'kein Nachhaken: ' + caCard(a)); a.noErrors();
  /* gestern die kleinere Einheit übernommen und gefahren: einmal „Das zählt.“, in Deutsch und Englisch */
  a = await tag("S.done[2] = true; S.coach.ged = [{d:iso(0), r:'OK', k:'awKurz:0', a:['lust', 'lust+']}]; save()"); ok(/^Gestern trotz wenig Lust gefahren\. Das zählt\./.test(caKern(a)), caKern(a)); ok(caWords(caKern(a)) <= 15);
  await a.en(); await a.tick(30); ok(/^You rode yesterday despite low motivation\. That counts\./.test(caKern(a)), caKern(a)); a.noErrors();
  /* übernommen, aber nicht gefahren: keine Anerkennung */
  a = await tag("S.coach.ged = [{d:iso(0), r:'OK', k:'awKurz:0', a:['lust', 'lust+']}]; save()"); ok(!/Das zählt/.test(caCard(a)), caCard(a)); a.noErrors();
});

/* ---------- 2.4, 2.5: Häufung „Keine Lust“ ---------- */
/* App mit „Keine Lust“ an den Tagen vor heute (tage: Abstände in Tagen), dann heute getippt; Text der Auswahl */
async function caLust(tage, extra){
  const a = await caApp(); a.$(`S.coach.ged = ${JSON.stringify(tage)}.map(k => ({d:iso(-k), r:'OK', k:'ok:0', a:['lust']})); ${extra || ''}; save()`); a.page(null);
  a.w.coAwTip('anders'); a.w.coAwTip('lust'); await a.tick(30); a.caT = a.$("document.getElementById('fx-coaw').innerText"); return a;
}
const CA_L2 = /Zweimal wenig Lust in den letzten sieben Tagen\. Wenn es am Plan liegt: Zeitbudget oder Trainingstage anpassen\./, CA_L3 = /Anhaltend wenig Lust ist oft ein Zeichen für zu viel Belastung oder zu wenig Erholung\. Eine Erholungswoche oder ein kleineres Zeitbudget kann helfen\./, CA_L5 = /Fehlt dir auch im Alltag der Antrieb und hält das an, sprich mit deiner Ärztin oder deinem Arzt\./;
test('2.4, 2.5, E3: Häufung „Keine Lust“: Hinweis ab 2 in 7 Tagen, ab 3 in 14 Tagen, Satz zum Arztgespräch ab 5 in 14 Tagen; je höchstens einmal in 7 Tagen; Englisch', async () => {
  const hat = (a, A) => [CA_L2, CA_L3, CA_L5].map(r => r.test(a.caT) ? 1 : 0).join('') === A;
  let a = await caLust([]); ok(hat(a, '000'), 'erste Antwort ohne Hinweis: ' + a.caT); ok(!/Ein freier Tag kostet keine Form/.test(a.caT), 'beim ersten Mal kein „frei“ am Intervalltag'); a.noErrors();
  a = await caLust([6]); ok(hat(a, '100'), '2 in 7 Tagen: ' + a.caT); ok(/Ein freier Tag kostet keine Form\./.test(a.caT) && /Heute frei/.test(a.caT), '2.3: freier Tag ausdrücklich in Ordnung'); a.noErrors();
  a = await caLust([7]); ok(hat(a, '000'), '2 in 8 Tagen: kein Hinweis: ' + a.caT); a.noErrors();
  a = await caLust([8, 13]); ok(hat(a, '010'), '3 in 14 Tagen: ' + a.caT); a.noErrors();
  a = await caLust([8, 14]); ok(hat(a, '000'), 'dritte Antwort älter als 14 Tage: ' + a.caT); a.noErrors();
  a = await caLust([2, 9]); ok(hat(a, '010'), '3 in 14 Tagen geht vor 2 in 7: nur ein Hinweis: ' + a.caT); a.noErrors();
  a = await caLust([2, 5, 8]); ok(hat(a, '010'), '4 in 14 Tagen: ohne Arzt-Satz: ' + a.caT); a.noErrors();
  a = await caLust([2, 5, 8, 11]); ok(hat(a, '011'), '5 in 14 Tagen: mit Arzt-Satz: ' + a.caT); ok(!/Depression|Burnout|krank|Diagnose|Übertraining/i.test(a.caT), 'ohne Diagnose'); a.noErrors();
  a = await caLust([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]); ok(hat(a, '011'), '14 von 14: ' + a.caT); a.noErrors();
  /* getippt zählt auch ohne Übernahme; mehrfach am selben Tag zählt einmal */
  a = await caLust([6]); a.w.coAwTip('anders'); a.w.coAwTip('anders'); a.w.coAwTip('lust'); await a.tick(30); eq(caJ(a, "[coGedN('lust', 7), coGedAt(iso(0)).a]"), [2, ['lust']], 'ein Tag zählt einmal'); ok(CA_L2.test(a.$("document.getElementById('fx-coaw').innerText")), 'Hinweis bleibt am Tag stehen'); a.noErrors();
  /* höchstens einmal in 7 Tagen */
  a = await caLust([3], 'S.coach.lustH = {a:iso(-3)}'); ok(hat(a, '000'), 'Hinweis 2.4 vor 3 Tagen gezeigt: ' + a.caT); a.noErrors();
  a = await caLust([3], 'S.coach.lustH = {a:iso(-6)}'); ok(hat(a, '000'), 'vor 6 Tagen'); a = await caLust([3], 'S.coach.lustH = {a:iso(-7)}'); ok(hat(a, '100'), 'nach 7 Tagen wieder'); a.noErrors();
  a = await caLust([8, 13], 'S.coach.lustH = {b:iso(-6)}'); ok(hat(a, '000'), 'Hinweis 2.5 vor 6 Tagen gezeigt: ' + a.caT); a = await caLust([8, 13], 'S.coach.lustH = {b:iso(-7)}'); ok(hat(a, '010'), 'nach 7 Tagen wieder'); a.noErrors();
  a = await caLust([2, 5, 8, 11], 'S.coach.lustH = {b:iso(-2)}'); ok(!CA_L3.test(a.caT) && !CA_L5.test(a.caT), 'auch der Arzt-Satz höchstens einmal in 7 Tagen: ' + a.caT); a.noErrors();
  /* Englisch */
  a = await caLust([2, 5, 8, 11]); await a.en(); await a.tick(30); const t = a.$("document.getElementById('fx-coaw').innerText");
  ok(/Lasting low motivation often signals too much load or too little recovery\. A recovery week or a smaller time budget can help\./.test(t) && /If you also lack drive in everyday life and it lasts, talk to your doctor\./.test(t) && !/Anhaltend|Fehlt dir/.test(t), t);
  a = await caLust([6]); await a.en(); await a.tick(30); ok(/Low motivation twice in the last seven days\. If it's the plan: adjust your time budget or training days\./.test(a.$("document.getElementById('fx-coaw').innerText"))); a.noErrors();
});

test('2.5: „Keine Lust“ ist kein Überlastungszeichen: kein R2, keine automatische Entlastung, Plan bleibt; „Erholungswoche einlegen“ nur als Knopf mit Rückgängig', async () => {
  const a = await caLust([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]); a.w.coAwZu(); const s0 = caSt(a);
  eq(caJ(a, 'ovlSignals().length'), 0, 'keine Überlastungszeichen'); ok(!/^R[012]/.test(a.$('coRule(coPack()).id')), 'Regel ' + a.$('coRule(coPack()).id')); eq(caJ(a, 'coPack()._i.ovl'), [], 'Paket ohne Zeichen');
  eq(a.$('!!aeRun()'), false, 'keine automatische Entlastung'); a.w.aeAfter(); a.page(null); eq(caSt(a), s0, 'Plan unverändert'); ok(!/Plan angepasst/.test(caCard(a)), caCard(a));
  /* am Folgetag kein Nachhaken, keine Regel aus der Häufung */
  a.$('S.done[3] = true; save()'); a.setNow(caFri); a.page(null); ok(!/Lust|motivation/i.test(caCard(a)) && !/^R[012]/.test(a.$('coRule(coPack()).id')), 'Folgetag: ' + caCard(a)); a.noErrors();
  /* Knopf „Erholungswoche einlegen“ nur unter den Bedingungen von R2/A10; ändert erst nach dem Tipp, Rückgängig exakt */
  const b = await caLust([8, 13]); const rk = [...b.w.document.querySelectorAll('#fx-coaw button')].find(q => q.innerText.trim() === 'Erholungswoche einlegen');
  ok(rk, 'Knopf angeboten: ' + b.caT); const p0 = caSt(b); ok(!rk.classList.contains('btn'), 'kein Hauptknopf'); rk.click(); await b.tick(40); ok(caSt(b) !== p0 && caJ(b, 'S.p.recW || []').length > 0, 'Erholungswoche eingelegt'); eq(b.$('bkUndo.why'), 'Antwort an den Coach: Keine Lust'); b.noErrors();
  const c = await caBack(b); eq(caSt(c), p0, 'Rückgängig exakt'); c.noErrors();
  const d = await caApp(); eq(d.$('(() => { const pk = coPack(); pk.datentage = 160; return coLustRecwOk(pk); })()'), true, 'Gegenprobe');
  for (const m of ['pk.datentage = 13;', 'pk._i.taper = true;', 'pk._i.rec = true;', "pk._i.ill = {lv:'sick', k:3};", 'pk._i.evDay = true;']) eq(d.$(`(() => { const pk = coPack(); pk.datentage = 160; ${m} return coLustRecwOk(pk); })()`), false, 'kein Knopf: ' + m);
});

/* ---------- Teil 5: positive Zeile (ergänzt die Tests oben um weitere Grenzwerte und die Anzeige in der Karte) ---------- */
test('5.1 bis 5.4: positive Zeile je Art, Bedingung erfüllt und nicht erfüllt: Woche ab 2 erledigten und nur ohne Fehlendes, Konstanz 2 bis 4 Wochen, Fitness-Kurve, Ziel', async () => {
  const a = await caApp({start:at(2026, 9, 1)}); ok(a.$('S.wk') >= 8, 'Woche ' + a.$('S.wk'));
  a.$(`S.plan = [{...REST}, {...REST}, D('com', 'Pendeln', 40, 45, 65, '90 U/min', 'x', 'y'), ${CA_SST}, ${CA_BASE}, ${CA_BASE}, ${CA_LONG}]; S.done = {}; save()`);
  a.$('window.caLost = 0; impBal = () => ({lost:window.caLost}); window.caT = {planned:100, act:100}; xrWeekTss = () => window.caT');
  /* a) Wochenfortschritt */
  const woche = d => { a.$(`S.done = {}; ${JSON.stringify(d)}.forEach(i => { S.done[i] = true; })`); return caJ(a, 'coPosWoche()'); };
  eq(woche([]), null, 'nichts erledigt'); eq(woche([3]), null, 'eine Einheit'); eq(woche([2, 3]), null, 'Pendeln zählt nicht'); eq(woche([3, 4]), {k:'woche', v:{d:2, n:4}}, 'ab 2 erledigten'); eq(woche([2, 3, 4, 5, 6]), {k:'wocheAlle', v:{d:4, n:4}}, 'alle');
  a.$('window.caLost = 1'); eq(woche([3, 4]), null, 'in der Wochenbilanz fehlt etwas'); a.$('window.caLost = 0');
  a.$('window.caT = {planned:100, act:110}'); ok(woche([3, 4]), 'genau 110 %'); a.$('window.caT = {planned:100, act:111}'); eq(woche([3, 4]), null, 'über 110 %: kein Lob für mehr als geplant'); a.$('window.caT = {planned:100, act:100}');
  /* b) Konstanz: volle Wochen direkt vor der laufenden, Fenster 2 bis 4; Erholungswoche zählt nicht und unterbricht nicht */
  const konst = (voll, o) => { a.$(`S.p.wh = {}; ${JSON.stringify(voll)}.forEach((v, k) => { const w = S.wk - 1 - k; S.p.wh[w] = v === 'rec' ? {w, n:3, nd:1, rec:1} : {w, n:4, nd:v ? 4 : 1}; }); S.p.exe = {}; S.prevPlan = null`); return caJ(a, 'coPosKonst()'); };
  eq(caJ(a, '[1, 2, 3, 4].map(k => !!recWk(S.p, S.wk - k))'), [false, false, true, false], 'Szenario: Die Woche drei vor der laufenden ist die Erholungswoche des Plans');
  eq(konst([1]), null, 'eine volle Woche'); eq(konst([1, 1]), {k:'konst', v:{wo:2}}); eq(konst([1, 1, 1]), {k:'konst', v:{wo:3}}); eq(konst([1, 1, 1, 1, 1, 1, 1]), {k:'konst', v:{wo:4}}, 'nie mehr als vier');
  eq(konst([0, 1, 1, 1]), null, 'letzte Woche nicht voll'); eq(konst([1, 0, 1, 1]), null, 'nur eine direkt davor'); eq(konst([1, 1, 1, 0]), {k:'konst', v:{wo:3}}); eq(konst([1, 1, 'rec', 1]), {k:'konst', v:{wo:3}}, 'Erholungswoche ohne volle Bilanz unterbricht nicht und zählt nicht'); eq(konst([1, 1, 'rec']), {k:'konst', v:{wo:2}});
  konst([1, 1, 1]); a.$('window.caLost = 2'); eq(caJ(a, 'coPosKonst()'), null, 'in der laufenden Woche fehlt etwas'); a.$('window.caLost = 0');
  eq(caJ(a, "[0, 1].map(L => { const q = coPosKand('konst', coPack(), L); return coFill(CO_POS.konst[L], q.v); })"), ['In den letzten drei Wochen hast du alle Schlüsseleinheiten gefahren. Diese Regelmäßigkeit baut Form auf.', 'Over the last three weeks you rode every key session. That consistency builds form.']);
  /* c) Fitness-Kurve */
  a.$("window.caC = [47, 45, 44]; vzRows = () => ({rows:[0, 7, 14].map((d, i) => ({day:iso(-d), ctl:window.caC[i]}))}); coPosUeber = () => false");
  const form = (c, o) => { a.$(`window.caC = ${JSON.stringify(c)}`); return caJ(a, `coPosForm({datentage:60, _i:{}, form:{frische:-5}, ...${o || '{}'}})`); };
  eq(form([47, 45, 44]), {k:'form', v:{}}, 'steigt um 3'); eq(form([46, 45, 44]), null, 'nur 2 Punkte'); eq(form([50, 44, 47]), null, 'nicht stetig'); eq(form([50, 50, 44]), null, 'letzte Woche kein Anstieg'); eq(form([44, 45, 47]), null, 'fällt');
  eq(form([47, 45, 44], '{datentage:41}'), null, 'weniger als 42 Datentage'); ok(form([47, 45, 44], '{datentage:42}'), 'ab 42 Datentagen'); eq(form([47, 45, 44], '{_i:{noData:true}}'), null, 'ohne Watt- oder Pulsdaten');
  eq(form([47, 45, 44], '{_i:{rec:true}}'), null, 'Erholungswoche'); eq(form([47, 45, 44], '{_i:{taper:true}}'), null, 'Tapering'); eq(form([47, 45, 44], '{form:null}'), null, 'ohne Formkurve'); a.$('vzRows = () => null'); eq(caJ(a, 'coPosForm({datentage:60, _i:{}, form:{frische:-5}})'), null);
  /* d) Ziel */
  a.$("window.caE = {n7:3, d7:3, n28:10, d28:8}; coErf = () => window.caE; window.caI = null; impact = () => window.caI; planCheck = () => ({notes:[]})");
  const ziel = (tage, erf, art) => caJ(a, `coPosZiel({plan:{eventArt:${art === undefined ? "'event'" : art}, eventInTagen:${tage}}, erfuellung:${erf || '{n7:3, d7:3}'}}, 0)`);
  eq(ziel(13), null, 'Event in weniger als 2 Wochen'); eq(ziel(14), {k:'ziel', v:{wo:2, ev:'Event'}}); eq(ziel(27).v.wo, 3); eq(ziel(60, '{n7:3, d7:2}'), null, 'letzte 7 Tage nicht alles'); eq(ziel(60, '{n7:1, d7:1}'), null, 'zu wenig geplant'); eq(ziel(60, undefined, 'null'), null, 'kein Event');
  a.$('window.caE = {n7:3, d7:3, n28:10, d28:8}'); ok(ziel(60), 'genau 80 %'); a.$('window.caE = {n7:3, d7:3, n28:6, d28:5}'); ok(ziel(60), '5 von 6'); a.$('window.caE = {n7:3, d7:3, n28:6, d28:4}'); eq(ziel(60), null, '4 von 6');
  a.$("window.caE = {n7:3, d7:3, n28:10, d28:10}; window.caI = {lvl:'warn'}"); eq(ziel(60), null, 'Wochenbilanz mit Befund'); a.$("window.caI = {lvl:'ok'}"); ok(ziel(60)); a.$('window.caLost = 1'); eq(ziel(60), null, 'in der Woche fehlt etwas');
  ok(!/schaffst|auf Kurs|bereit fürs|on track for|ready for/i.test(caJ(a, 'CO_POS.ziel').join(' ')), 'kein Ergebnis-Versprechen'); a.noErrors();
});

test('5.0: positive Zeile in der Karte: höchstens eine je Tag, nie dieselbe Art an zwei Tagen hintereinander, Höchsthäufigkeit je Art über 15 simulierte Tage; bleibt am Tag gleich', async () => {
  const a = await caApp({start:at(2026, 9, 1)});
  a.$("coPosFrei = () => true; coPosKand = (k, pk, L) => k === 'woche' ? {k:'woche', v:{d:2, n:4}} : k === 'konst' ? {k:'konst', v:{wo:L ? 'two' : 'zwei'}} : k === 'form' ? {k:'form', v:{}} : {k:'ziel', v:{wo:5, ev:'Event'}}");
  const T = [];
  for (let k = 0; k < 15; k++) { a.setNow(at(2026, 11, 12 + k)); a.page(null); const i = a.$('todayIdx()'); a.$(`S.plan[${i}] = ${CA_BASE}; delete S.coach.act; S.hlthOk = true; if (${i} > 0) S.done[${i - 1}] = true; save()`); a.page(null);
    const z = caJ(a, "[...document.querySelectorAll('#fx-cocard [data-pos]')].map(p => [p.getAttribute('data-pos'), p.innerText.trim()])"); ok(z.length <= 1, `Tag ${k}: mehr als eine Zeile: ${JSON.stringify(z)}`);
    a.w.render(); a.page(null); eq(caJ(a, "[...document.querySelectorAll('#fx-cocard [data-pos]')].map(p => [p.getAttribute('data-pos'), p.innerText.trim()])"), z, `Tag ${k}: bleibt beim Neuaufbau gleich`);
    T.push({k, art:z.length ? z[0][0] : '', txt:z.length ? z[0][1] : '', wk:a.$('dstr(0)')}); if (z.length) ok(caWords(z[0][1]) <= 20 && !/Serie|in Folge|Bestwert|Rekord/.test(z[0][1]), z[0][1]); }
  const arten = T.map(t => t.art || '-').join(' '); ok(T.filter(t => t.art).length >= 6, 'Zeilen erscheinen: ' + arten);
  eq(T.filter((t, k) => k && t.art && t.art === T[k - 1].art).map(t => 'Tag ' + t.k + ' ' + t.art), [], 'dieselbe Art an Folgetagen: ' + arten);
  const tage = art => T.filter(t => t.art === art).map(t => t.k), abst = (art, n) => tage(art).every((d, j, A) => !j || d - A[j - 1] >= n);
  ok(abst('konst', 7), 'Konstanz höchstens einmal in 7 Tagen: ' + arten); ok(abst('form', 14) && abst('ziel', 14), 'Fitness und Ziel höchstens einmal in 14 Tagen: ' + arten);
  const jeWoche = {}; T.filter(t => t.art === 'woche').forEach(t => { jeWoche[t.wk] = (jeWoche[t.wk] || 0) + 1; }); ok(Object.values(jeWoche).every(n => n <= 2), 'Wochenfortschritt höchstens zweimal je Planwoche: ' + JSON.stringify(jeWoche));
  ok(!/geschafft|Wochen|Kurve|Event/.test(JSON.stringify(caJ(a, 'S.coach.pos'))), 'im Speicher stehen nur Art und Datum'); a.noErrors();
});

test('5.0: positive Zeile nie bei krank, erkältet, Schmerzen, Pause, Überlastung, Puls-Hinweis, Morgenwerten, Vorschlag, Ausfall gestern, übernommener Änderung, müde in 3 Tagen, krank in 14 Tagen; Englisch', async () => {
  const K = "coPosKand = k => k === 'woche' ? {k:'woche', v:{d:2, n:4}} : null", pos = a => a.$("(document.getElementById('fx-copos') || {innerText:''}).innerText.trim()");
  /* Gegenprobe: normaler Tag, Zeile steht unter dem Kernsatz, die Frage über den Kacheln */
  const a = await caApp(); a.$(K); a.page(null); eq(pos(a), '2 von 4 Einheiten geschafft, die Woche läuft.'); eq(a.$("document.getElementById('fx-copos').getAttribute('data-pos')"), 'woche');
  ok(/^Heute steht „Sweet Spot 3 × 12“ an(: 75 Minuten)?\.$/.test(caKern(a)), 'Kernsatz ohne Frage: ' + caKern(a)); ok(/Passt das heute für dich\?\s+Bin bereit\s+Richtig Bock\s+Heute anpassen/.test(caCard(a)), caCard(a));
  eq(a.$("document.querySelectorAll('#fx-cocard .cokach').length"), 1); await a.en(); await a.tick(30); eq(pos(a), '2 of 4 sessions done, the week is on track.'); a.noErrors();
  /* Ruhetag: erlaubt */
  const r = await caApp({unit:'{...REST}'}); r.$(K); r.page(null); eq(pos(r), '2 von 4 Einheiten geschafft, die Woche läuft.', 'Ruhetag'); r.noErrors();
  /* Lagen ohne Zeile */
  for (const k of ['krank0', 'krank1', 'erkaeltet', 'erkaeltet1', 'schmerzen', 'muede', 'pause', 'ueberlastung', 'morgen1', 'morgen2', 'frische', 'gestern', 'sturm', 'hitze', 'puls', 'fahrt', 'gekuerzt', 'frei']) {
    const b = await CA_LAGEN[k][1](); await b.tick(20); b.$(K); b.page(null); eq(pos(b), '', 'keine positive Zeile: ' + k + ' (' + b.$('coRule(coPack()).id') + ')'); b.noErrors(k);
  }
  for (const [nm, pre, mod] of [['gestern ausgefallen', '', 'pk => { pk._i.yd = {...pk._i.yd, miss:true}; }'], ['müde vor 3 Tagen', "S.plan[0] = {...S.plan[0], feel:'tired'}; save()"], ['platt vorgestern', "S.plan[1] = {...S.plan[1], feel:'heavy'}; save()"],
    ['krank vor 10 Tagen', "sickReps = () => [{d:iso(-10), lv:'sick'}]"], ['Schmerzen vor 14 Tagen', "sickReps = () => [{d:iso(-14), lv:'inj'}]"], ['Überlastungszeichen', '', "pk => { pk._i.ovl = ['a']; }"], ['Eventtag', '', 'pk => { pk._i.evDay = true; }']]) {
    const b = await caApp(); b.$(K); if (pre) b.$(pre); if (mod) caMod(b, mod); b.page(null); eq(pos(b), '', 'keine positive Zeile: ' + nm); b.noErrors(nm);
  }
  const c = await caApp(); c.$(K); c.$("sickReps = () => [{d:iso(-15), lv:'sick'}]"); c.page(null); eq(pos(c), '2 von 4 Einheiten geschafft, die Woche läuft.', 'krank vor 15 Tagen: wieder erlaubt'); c.noErrors();
  /* „Bin bereit“ nimmt den Platz ein: weiterhin nur eine Zeile */
  const d = await caApp(); d.$(K); d.w.coAwTip('bereit'); await d.tick(30); eq(d.$("document.querySelectorAll('#fx-cocard [data-pos]').length"), 1); eq(d.$("document.getElementById('fx-copos').getAttribute('data-pos')"), 'bereit'); ok(!/Einheiten geschafft/.test(caCard(d)), caCard(d)); d.noErrors();
});

/* ---------- 5.7: Befinden und „krank“ an jedem Tag des Plans ---------- */
test('5.7: „krank“ ist an jedem Tag einer Planwoche mit höchstens zwei Tipps von „Heute“ aus erreichbar (offen, abgehakt, Ruhetag, nach Fahrt), Tippfläche 44 pt, Deutsch und Englisch', async () => {
  /* der Knopf zum Befinden der Heute-Karte; er trägt den Stand als Aufschrift („Befinden“, „Befinden heute“, „Fit“, „Angepasst“) */
  const bef = a => a.w.document.querySelector("section.hero button[onclick^=\"heroOpen('feel\"]");
  const krank = a => [...a.w.document.querySelectorAll('.hpane .feelb button')].find(b => /^(Krank|Ill|Sick)\b/.test(b.innerText.trim()));
  for (const [nm, vor] of [['offen', ''], ['abgehakt', 'S.done[todayIdx()] = true; save()'], ['Ruhetag', 'S.plan[todayIdx()] = {...REST}; save()'], ['nach Fahrt', caExe('{}')], ['nach „Bin bereit“', "coFitMark(todayIdx(), 'bereit')"], ['Tag frei übernommen', "coAwTip('anders'); coAwTip('geht'); coAwGehtFrei(); coAwGehtJa()"]]) {
    for (let k = 0; k < 7; k++) {
      const a = await caApp({start:at(2026, 9, 1)}); a.setNow(at(2026, 11, 12 + k)); a.page(null); const i = a.$('todayIdx()'); a.$(`S.plan[${i}] = ${CA_BASE}; if (${i} > 0) S.done[${i - 1}] = true; S.hlthOk = true; save()`); a.page(null); if (vor) { a.$(vor); await a.tick(30); a.page(null); }
      if (k === 6) { await a.en(); await a.tick(30); } await caW375(a); const tag = `${nm}, ${a.$('iso(0)')}`, b = bef(a); ok(b, tag + ': Knopf „Befinden“ auf der Heute-Karte: ' + a.$("document.querySelector('section.hero .hact').innerText").replace(/\s+/g, ' '));
      ok(b.getBoundingClientRect().height >= 44, tag + ': Tippfläche ' + b.getBoundingClientRect().height); b.click(); await a.tick(30); const kr = krank(a); ok(kr, tag + ': Stufe „Krank“ nach einem Tipp: ' + (a.$("(document.querySelector('.hpane .feelb') || {innerText:''}).innerText").replace(/\s+/g, ' ').slice(0, 200)));
      ok(kr.getBoundingClientRect().height >= 44, tag + ': Tippfläche der Stufe'); const hatte = a.$(`!!((S.p.exe || {})[S.wk + '-' + ${i}])`);
      kr.click(); await a.tick(30); eq(a.$(`S.plan[${i}].feel`), 'sick', tag + ': krank eingetragen'); eq(a.$('coRule(coPack()).id'), 'R0k', tag); eq(a.$(`!!((S.p.exe || {})[S.wk + '-' + ${i}])`), hatte, tag + ': Fahrt bleibt');
      a.noErrors(tag);
    }
  }
});

/* ---------- 2.14, 5.6: Sperrtabelle ---------- */
test('2.14, 5.6: Sperrtabelle: „Richtig Bock“ nur an normalen Trainingstagen; Zeit, Lust und Verschieben nicht bei krank, Schmerzen, Eventtag, Ruhetag, nach der Fahrt, nach übernommener Änderung', async () => {
  const BOCK = ['normal', 'grundlage', 'check', 'kalt', 'tapering', 'bereit', 'bock'], set = a => caJ(a, '(() => { const pk = coPack(), r = coRule(pk); return coAwSet(pk, r, coFahrtRm(pk, r)); })()'), bad = [];
  for (const [k, [rid, f]] of Object.entries(CA_LAGEN)) {
    const a = await f(); await a.tick(20); a.page(null); const c = caCard(a), s = set(a), plan = s.alle.filter(q => ['zeit', 'lust', 'geht'].includes(q));
    if (/Richtig Bock/.test(c) !== BOCK.includes(k)) bad.push(`${k}: „Richtig Bock“ ${/Richtig Bock/.test(c) ? 'sichtbar' : 'fehlt'}`);
    if (['krank0', 'krank1', 'erkaeltet', 'erkaeltet1', 'schmerzen', 'ruhetag', 'fahrt', 'haken', 'gekuerzt', 'frei'].includes(k) && plan.length) bad.push(`${k}: Planänderung angeboten: ${plan}`);
    if (k === 'muede' && (s.alle.includes('lust') || s.alle.includes('muede') || !s.alle.includes('krank') || !s.alle.includes('geht'))) bad.push('müde gemeldet: ' + s.alle);
    if (k === 'check' && (s.alle.includes('zeit') || !s.alle.includes('geht'))) bad.push('Fitness-Check: ' + s.alle);
    if (!['krank0', 'fahrt', 'haken', 'frei', 'ruhetag', 'schmerzen'].includes(k) && !s.alle.includes('krank')) bad.push(`${k}: „Bin krank“ fehlt hinter „Heute anpassen“: ${s.alle}`);
    if (s.k.length > 3) bad.push(`${k}: mehr als drei Kacheln`); if (s.alle.length && s.alle[0] !== 'muede' && s.alle[0] !== 'krank') bad.push(`${k}: Befinden nicht zuerst: ${s.alle}`);
    a.noErrors(k);
  }
  eq(bad, [], 'Sperrtabelle');
  /* Eventtag und Aktivierung: nur Befinden */
  const e = await caApp(); caMod(e, 'pk => { pk._i.evDay = true; }'); e.page(null); eq(set(e).alle.filter(q => ['zeit', 'lust', 'geht', 'frei'].includes(q)), [], 'Eventtag'); ok(!/Richtig Bock/.test(caCard(e)), caCard(e)); e.noErrors();
  /* Erholungswoche: „Richtig Bock“ nur als Text, „Geht heute nicht“ heißt entfällt */
  const r = await caApp({unit:CA_BASE, morgen:'{...REST}'}); caMod(r, 'pk => { pk._i.rec = true; }'); r.page(null); ok(/Richtig Bock/.test(caCard(r))); ok(!set(r).alle.includes('geht') && set(r).alle.includes('frei'), 'Erholungswoche: ' + set(r).alle);
  r.w.coAwTip('bock'); await r.tick(30); ok(!/länger fahren/.test(caCard(r)) && /Erholungswoche/.test(caKern(r)), 'kein Mehr-Angebot: ' + caCard(r)); r.noErrors();
  /* Tapering: „Keine Lust“ nur als Text, „Richtig Bock“ ohne Angebot */
  const t = await caApp({unit:CA_BASE, morgen:'{...REST}'}); caMod(t, 'pk => { pk._i.taper = true; }'); t.page(null); t.w.coAwTip('anders'); t.w.coAwTip('lust'); await t.tick(30);
  ok(/Die Einheiten sind schon kurz\./.test(caCard(t)) && !/Übernehmen|Nur locker rollen/.test(caCard(t)), caCard(t)); t.w.coAwTip('anders'); t.w.coAwTip('bock'); await t.tick(30); ok(!/länger fahren/.test(caCard(t)) && /Tapering/.test(caKern(t)), caCard(t)); t.noErrors();
});

/* ---------- Teil 6 der Fachregeln (Nachträge aus der Abnahme) und Korrekturrunde 1 ---------- */
test('Teil 6 (6.2): nur die Dauer bewertet: „Die Dauer hat gepasst“ ohne Lob; „locker“ und „Tempo“ nur an lockeren Einheiten mit bewerteter Intensität; harte Einheit ohne erkannte Intervalle nur mit Wattdaten; U8w nie mit Puls-Signal', async () => {
  const lauf = async (unit, o) => { const a = await caApp(unit ? {unit} : {}); a.$(caExe(o)); a.page(null); const r = {rm:caRm(a), kern:caKern(a), card:caCard(a)}; await a.en(); await a.tick(30); r.en = caKern(a); a.noErrors(); return r; };
  const D = /^(Die Dauer hat gepasst\.|Die Dauer lag im Plan\.)$/, DE = /^(Duration was on target\.|Duration was on plan\.)$/, LOB = /Locker geblieben|Ruhig gefahren|Tempo haben gepasst|Saubere Einheit|Gut umgesetzt|Die Einheit saß|geschafft|Alle Intervalle/;
  /* Grundlage ganz ohne Watt und ohne Puls-Prüfung: nur die Dauer, kein Lob, auch bei 92 Punkten */
  let r = await lauf(CA_BASE, '{hasP:false, hrc:null}'); eq([r.rm.u, r.rm.lob, r.rm.d], ['U13', 0, 1]); ok(D.test(r.kern) && !LOB.test(r.card), r.card); ok(DE.test(r.en), r.en);
  /* Grundlage mit Puls-Prüfung (ohne Watt): Intensität bewertet, Lob möglich */
  r = await lauf(CA_BASE, '{hasP:false, hrc:{flag:false, ceil:150}}'); eq([r.rm.lob, r.rm.d || 0], [1, 0]); ok(/Locker geblieben|Dauer und Tempo haben gepasst|Ruhig gefahren/.test(r.kern), r.kern);
  /* Long Ride ohne Watt und Puls: kein „Long Ride geschafft“ */
  r = await lauf(CA_LONG, '{hasP:false}'); ok(D.test(r.kern) && !LOB.test(r.card.replace(/„Long Ride“/g, '')), r.card);
  /* harte Einheit ohne erkannte Intervalle: mit Watt „Leistung und Dauer im Plan“, ohne Watt nur die Dauer; nie „locker“ */
  r = await lauf(null, '{hasP:true, iv:null}'); eq(r.kern, 'Leistung und Dauer im Plan.'); eq(r.en, 'Power and duration as planned.');
  r = await lauf(null, '{hasP:false, iv:null}'); eq([r.rm.lob, r.rm.d], [0, 1]); ok(D.test(r.kern) && !LOB.test(r.card), r.card); ok(DE.test(r.en), r.en);
  /* der Schlüssel behält „nur Dauer“ für das Logbuch */
  const a = await caApp({unit:CA_BASE}); a.$(caExe('{hasP:false, hrc:null}')); a.$("S.arch = [...(S.arch || []), {id:'car', n:'Feierabendrunde', day:iso(0), km:38.2, sec:4500, tss:60, np:0, hm:200}]; save()"); a.page(null);
  a.w.lbOpenRide('car'); await a.tick(30); ok(/Caden: (Die Dauer hat gepasst\.|Die Dauer lag im Plan\.)/.test(a.text()), 'Logbuch'); eq(caJ(a, 'S.lb.car.rm').d, 1, 'Schlüssel im Logbuch-Eintrag');
  /* Wärme-Variante nie zusammen mit dem Puls-Signal aus F50 */
  const u = (e, o) => a.$(`coFahrtUrteil(${e}, ${o || '{}'})`), B = "{verdict:'ok', dr:1, score:92, x:{t:'base'}, a:{tAvg:28}, hrc:{flag:true}}";
  eq([u(B), u(B, "{hs:{id:'x'}}"), u("{verdict:'ok', dr:1, score:92, x:{t:'base'}, a:{tAvg:28}}", "{hs:{id:'x'}}")], ['U8w', 'U8', 'U8'], 'mit Signal immer U8'); a.noErrors();
});

test('Teil 6: Befinden nach erledigter Fahrt schreibt die Einheit nicht um (Titel, Dauer, Wochenbilanz bleiben), mildert nur die Folgetage; „Eintrag zurücknehmen“ stellt exakt wieder her', async () => {
  for (const [lv, hart] of [['sick', true], ['neck', true], ['inj', false], ['heavy', true]]) {
    const a = await caApp({morgen:CA_SST}); a.$('S.done[3] = true; save()'); a.page(null);
    const p0 = caJ(a, 'S.plan'), b0 = caJ(a, '(q => ({done:q.done, soll:q.soll, gap:q.gap}))(impBal())');
    a.$(`feelMsg=null;feelDay(3, '${lv}')`); await a.tick(30); const x = caJ(a, 'S.plan[3]');
    eq([x.n, x.m, x.t, x.feel, !!x.adapted, !!x.orig, x.feelNur], [p0[3].n, p0[3].m, p0[3].t, lv, false, false, 1], lv + ': Einheit unverändert, nur der Eintrag');
    eq(caJ(a, '(q => ({done:q.done, soll:q.soll, gap:q.gap}))(impBal())'), b0, lv + ': Wochenbilanz zählt die gefahrene Einheit weiter (gefahren, Soll, keine Lücke am Tag)');
    const y = caJ(a, 'S.plan[4]'); eq([!!y.adapted, y.fu === 3], [hart, hart], lv + ': Folgetag'); if (hart) ok(y.t === 'base' && y.m <= 60, lv + ': Folgetag locker: ' + y.n);
    ok(/Die Einheit von heute bleibt, wie sie ist\./.test(a.$('S.log.map(l => l.text).join(" ")')), 'Protokoll nennt, dass die Einheit bleibt');
    a.$('undo(3)'); await a.tick(30); eq(caN(caJ(a, 'S.plan')), caN(p0), lv + ': zurückgenommen, Plan wie vorher'); a.noErrors();
  }
  /* E5 = a: nach erledigter Fahrt nur erkältet, krank, Schmerzen und der Verweis auf „Wie war’s?“ */
  const a = await caApp(); a.$(CA_EXE); a.page(null); a.w.document.getElementById('hero-feel0').click(); await a.tick(30);
  const stufen = () => caJ(a, "[...document.querySelectorAll('.hpane .feelb .feelo b')].map(b => b.innerText.trim())"), box = () => a.$("document.querySelector('.hpane .feelb').innerText");
  eq(stufen(), ['Leicht erkältet', 'Krank', 'Schmerzen oder verletzt']); ok(!/Müde nach der Fahrt\?/.test(box()) && /Die Einheit von heute bleibt, wie sie ist\. Der Eintrag wirkt nur auf die nächsten Tage\./.test(box()), box());
  ok(a.$("[...document.querySelectorAll('.hpane .feelb .feelo')].every(b => b.offsetHeight >= 44)"), 'Tippflächen');
  a.w.__iMiss = new Map(); await a.en(); await a.tick(30); ok(!/Tired after the ride\?/.test(box()) && /Today's session stays as it is\./.test(box()), box()); eq([...a.w.__iMiss.keys()].filter(k => /Müde nach|bleibt, wie sie ist|Befinden/.test(k)), [], 'Englisch vollständig');
  a.w.setLang('de'); await a.tick(30); a.$("feelMsg=null;feelDay(3, 'neck')"); await a.tick(30); eq(caKern(a), 'Leicht erkältet eingetragen. Morgen nur locker, wenn du dich gut fühlst.', 'Kernsatz am erledigten Tag'); ok(/Wird es schlechter|abbrechen|Fieber|ärztlich/i.test(caCard(a).replace(caKern(a), '')), 'Sicherheitssatz bleibt sichtbar: ' + caCard(a)); ok(!/heute nur locker/.test(caKern(a))); a.noErrors();
  /* D3: „Befinden heute“ und „Befinden morgen“ dürfen bei 375 pt zweizeilig sein, sind aber gleich hoch und mindestens 44 pt */
  const m = await caApp(); m.$(CA_EXE); m.page(null); await caW375(m); const hh = caJ(m, "[...document.querySelectorAll('section.hero .hact .hfe2')].map(b => [b.innerText.trim().replace(/\\s+/g, ' '), Math.round(b.getBoundingClientRect().height * 10) / 10])");
  eq(hh.map(q => q[0]), ['Befinden heute', 'Befinden morgen']); ok(hh[0][1] === hh[1][1] && hh[0][1] >= 44, 'gleich hoch, mindestens 44 pt: ' + JSON.stringify(hh)); m.noErrors();
  /* nur abgehakt (keine Fahrt hochgeladen, also kein „Wie war’s?“): alle Stufen außer „Fit“, ohne den Verweis; auch „müde“ und „platt“
     lassen die gefahrene Einheit stehen und mildern nur die Folgetage */
  const h = await caApp({morgen:CA_SST}); h.$('S.done[3] = true; save()'); h.page(null); h.w.document.getElementById('hero-feel0').click(); await h.tick(30);
  eq(caJ(h, "[...document.querySelectorAll('.hpane .feelb .feelo b')].map(b => b.innerText.trim())"), ['Etwas müde', 'Richtig platt', 'Leicht erkältet', 'Krank', 'Schmerzen oder verletzt']); ok(!/Wie anstrengend war’s/.test(h.$("document.querySelector('.hpane .feelb').innerText")));
  const hx = caJ(h, 'S.plan[3]'); h.$("feelAskWhy(3, 'heavy')"); await h.tick(30); h.$("feelDayWhy(3, 'heavy', 'load')"); await h.tick(30); const hy = caJ(h, 'S.plan');
  eq([hy[3].n, hy[3].m, hy[3].feel, hy[3].feelNur, !!hy[3].orig], [hx.n, hx.m, 'heavy', 1, false], 'platt nach abgehakter Einheit: Einheit bleibt'); ok(hy[4].adapted && hy[4].t === 'base' && hy[4].fu === 3, 'Folgetag locker: ' + hy[4].n);
  h.$('undo(3)'); await h.tick(30); eq(caJ(h, '[S.plan[3].feel || null, S.plan[4].n]'), [null, 'Sweet Spot 3×12'], 'zurückgenommen'); h.noErrors();
  /* offener Tag: alle Stufen wie bisher, die Einheit wird angepasst */
  const o = await caApp(); o.$("heroTab = 'feel'; render()"); eq(o.$("document.querySelectorAll('.hpane .feelb .feelo').length"), 6); o.$("feelMsg=null;feelDay(3, 'sick')"); await o.tick(30); eq(caJ(o, '[S.plan[3].m, !!S.plan[3].orig, S.plan[3].feelNur || 0]'), [0, true, 0]); o.noErrors();
});

test('C1: „Keine Lust“ übernommen: Beschreibung der neuen Einheit ist vollständig englisch (Intervalle halb, locker rollen, Long Ride, Grundlage, Rekom, Erholungswoche)', async () => {
  for (const [nm, unit, wie, mod, soll] of [['halb', null, 'mini', '', /Half the number today, power and breaks as planned\./], ['rollen', null, 'rollen', '', /Spin really easy, just as it feels good\./], ['Long Ride', CA_LONG, 'mini', '', /1:30 h easy in zone 2, without ramps or intervals\./],
    ['Grundlage', CA_BASE, 'mini', '', /40 min easy in zone 2\./], ['Rekom', CA_REC.replace("'Rekom'", "'Rekom-Fahrt'"), 'mini', '', /20 min in a light gear, really easy\./], ['Erholungswoche', CA_BASE, 'mini', 'pk => { pk._i.rec = true; }', /30 min easy in zone 2\./]]) {
    const a = await caApp(unit ? {unit} : {}); if (mod) caMod(a, mod); a.w.coAwTip('anders'); a.w.coAwTip('lust'); a.w.coAwLustJa(wie); await a.tick(30);
    ok(a.$('S.plan[3].adapted && S.plan[3].coSrc === 1'), nm + ': übernommen'); const st = a.$('S.plan[3].st');
    a.w.__iMiss = new Map(); await a.en(); a.page(null); a.w.openDay(3); await a.tick(40); const t = a.text().replace(/\s+/g, ' ');
    ok(soll.test(t), `${nm}: englische Beschreibung (${st}): ` + (t.match(/.{0,80}zone 2.{0,60}|.{0,60}light gear.{0,40}|.{0,60}Half the.{0,40}|.{0,60}Spin really.{0,30}/) || [''])[0]);
    eq([...a.w.__iMiss.keys()].filter(k => !/^[xy]$/.test(k)), [], nm + ': keine fehlende Übersetzung (x, y: Platzhalter der Testeinheit)'); a.noErrors();
  }
});

test('C2: „Wenig Zeit“ übernehmen ist gesperrt, wenn die Einheit inzwischen erledigt ist oder heute schon eine Planänderung übernommen wurde; nichts wird gezählt', async () => {
  for (const [nm, vor] of [['abgehakt', 'S.done[3] = true; save()'], ['Fahrt hochgeladen', "S.actual = {...(S.actual || {}), 3:{sec:3000}}; save()"], ['Planänderung von heute', "S.coach.act = {d:iso(0), r:'R4a', k:'light'}; save()"]]) {
    const a = await caApp(); a.w.coAwTip('anders'); a.w.coAwTip('zeit'); a.w.coAwZeit(45); await a.tick(30); ok(/Übernehmen/.test(caCard(a)), 'Vorschlag steht');
    a.$(vor); const s1 = caSt(a), act1 = a.$('JSON.stringify(S.coach.act || null)'), acc1 = a.$('JSON.stringify(coWuTag().acc)');
    a.w.coAwZeitJa(); await a.tick(30); eq(caSt(a), s1, nm + ': Plan unverändert'); eq(a.$('JSON.stringify(S.coach.act || null)'), act1, nm + ': kein Knopf des Tages'); eq(a.$('JSON.stringify(coWuTag().acc)'), acc1, nm + ': nichts gezählt');
    ok(!caJ(a, '(coGedAt(iso(0)) || {a:[]}).a').includes('zeit+'), nm + ': Gedächtnis ohne Übernahme'); ok(/Der Vorschlag ist nicht mehr aktuell\./.test(caCard(a)), nm + ': Hinweis: ' + caCard(a)); a.noErrors();
  }
  /* Gegenprobe: ohne Sperre wird übernommen und gezählt */
  const g = await caApp(); g.w.coAwTip('anders'); g.w.coAwTip('zeit'); g.w.coAwZeit(45); g.w.coAwZeitJa(); await g.tick(30); eq(caJ(g, '[S.plan[3].m <= 45 && S.plan[3].m >= 40, S.coach.act.aw]'), [true, 'zeit']); ok(caJ(g, 'coGedAt(iso(0)).a').includes('zeit+')); g.noErrors();
});

test('Teil 6: Kernsatz behauptet den Wochenstand nur, wenn er stimmt: „Alles im Plan“ und „Die Woche läuft nach Plan“ nur ohne Fehlendes, sonst neutral („Der Plan läuft normal weiter“)', async () => {
  const kerne = a => caJ(a, "(() => { const pk = coPack(), r = {id:'OK', kn:null, calm:false}; return [0, 1, 2, 3, 4, 5, 6, 7].map(k => coReport(pk, r, {alt:k, lv:{}}).kern); })()");
  const WO = /Alles im Plan|läuft nach Plan/, NE = /Der Plan läuft normal weiter\./;
  const a = await caApp(); a.$('window.caLost = 0; impBal = (f => () => ({...(f() || {}), lost:window.caLost}))(impBal)'); eq(a.$('impBal().lost'), 0, 'nichts fehlt');
  let K = kerne(a); ok(K.some(k => WO.test(k)) && !K.some(k => NE.test(k)), 'ohne Fehlendes: ' + JSON.stringify(K));
  a.$('window.caLost = 41'); ok(a.$('impBal().lost') > 0, 'in der Woche fehlt etwas'); K = kerne(a); ok(!K.some(k => WO.test(k)) && K.some(k => NE.test(k)), 'mit Fehlendem: ' + JSON.stringify(K));
  await a.en(); K = kerne(a); ok(!K.some(k => /All on plan|week is on plan/.test(k)) && K.some(k => /The plan carries on as normal\./.test(k)), 'EN: ' + JSON.stringify(K)); a.noErrors();
});

/* ---------- Korrekturrunde 2 ---------- */
test('Korrektur 2: „krank“ nach erledigter Einheit: Kernsatz ohne „Heute ist Ruhetag“, Sicherheitssatz bleibt; Heute-Karte behält den Titel der gefahrenen Einheit, das Befinden steht als Zeile; erkältet und Schmerzen nennen, dass die Fahrt bleibt', async () => {
  const hero = a => a.$("document.querySelector('section.hero').innerText");
  const a = await caApp(); a.$(CA_EXE); a.page(null); a.$("feelMsg=null;feelDay(3, 'sick')"); await a.tick(30);
  eq(caKern(a), 'Krank eingetragen. Erst wieder trainieren, wenn du 24 Stunden fieberfrei bist.'); ok(!/Heute ist Ruhetag/.test(caCard(a)) && /ärztlich beraten/.test(caCard(a)), 'Sicherheitssatz bleibt: ' + caCard(a));
  ok(/Sweet Spot 3×12/.test(hero(a)) && !/Ruhetag · krank gemeldet|Heute kein Rad/.test(hero(a)) && /Eingetragen: krank\./.test(hero(a)), hero(a)); ok(a.$("!!document.querySelector('section.hero #fx-wk svg')"), 'Grafik der gefahrenen Einheit bleibt');
  a.w.__iMiss = new Map(); await a.en(); await a.tick(30); eq(caKern(a), 'Illness logged. Only train again once you have been fever-free for 24 hours.'); ok(/Logged: ill\./.test(hero(a)), hero(a)); eq([...a.w.__iMiss.keys()].filter(k => /Eingetragen|bleibt/.test(k)), []); a.noErrors();
  const e = await caApp(); e.$(CA_EXE); e.page(null); e.$("feelMsg=null;feelDay(3, 'neck')"); await e.tick(30); let c = caCard(e);
  ok(/Die Fahrt von heute bleibt, wie sie ist\. Kommen Fieber oder Beschwerden unterhalb des Halses dazu, stell auf „Krank“ um\./.test(c) && !/Der Plan ist schon angepasst|heute nur locker/.test(c), c); e.noErrors();
  const v = await caApp(); v.$(CA_EXE); v.page(null); v.$("feelMsg=null;feelDay(3, 'inj')"); await v.tick(30); c = caCard(v);
  ok(/Die Fahrt von heute bleibt\. Tut es morgen noch weh, nimm dir den Tag frei\. Werden die Schmerzen stärker oder halten sie mehrere Tage an, lass sie ärztlich oder physiotherapeutisch abklären\./.test(c) && !/Im Plan steht heute eine harte Einheit|Heute Ruhetag/.test(c), c); v.noErrors();
});

test('Korrektur 2: Nur-Eintrag verschwindet mit dem Haken (samt Folgetag und Verlaufszeile); ohne Haken passt ein neuer Eintrag die Einheit an, ohne Reste des Nur-Eintrags', async () => {
  const a = await caApp({morgen:CA_SST}); const p0 = caJ(a, 'S.plan'); a.w.tick(3); await a.tick(30); a.$("feelMsg=null;feelDay(3, 'heavy')"); await a.tick(30);
  eq(caJ(a, '[S.plan[3].feelNur, S.plan[4].fu]'), [1, 3]); ok(/Freitag: locker statt hart/.test(a.$('S.log.map(l => l.title).join("|")')), 'Verlaufszeile des Folgetags');
  a.w.tick(3); await a.tick(30); eq(caN(caJ(a, 'S.plan')), caN(p0), 'Haken entfernt: Eintrag und Folgetag zurück'); ok(!/locker statt hart|richtig platt/.test(a.$('S.log.map(l => l.title).join("|")')), 'Verlauf ohne die Zeilen: ' + a.$('S.log.map(l => l.title).join("|")')); a.noErrors();
  /* „Eintrag zurücknehmen“ entfernt auch die Verlaufszeile des Folgetags */
  const b = await caApp({morgen:CA_SST}); b.w.tick(3); b.$("feelMsg=null;feelDay(3, 'sick')"); await b.tick(30); b.$('undo(3)'); await b.tick(30); ok(!/locker statt hart|sanfter Wiedereinstieg|krank/.test(b.$('S.log.map(l => l.title).join("|")')), b.$('S.log.map(l => l.title).join("|")')); eq(caN(caJ(b, 'S.plan')), caN(p0)); b.noErrors();
  /* Haken ohne tick() entfernt (z. B. alter Stand): feelDay räumt die Marken selbst auf */
  const c = await caApp(); c.$("S.done[3] = true; feelMsg=null; feelDay(3, 'sick'); S.done[3] = false; S.plan[3].feelWhy = 'x'; save()"); c.$("feelMsg=null;feelDay(3, 'tired')"); await c.tick(30);
  const x = caJ(c, 'S.plan[3]'); eq([x.feel, x.feelNur || 0, !!x.adapted, x.orig.feel || null, x.orig.feelNur || 0, x.orig.feelWhy || null], ['tired', 0, true, null, 0, null]); c.$('undo(3)'); await c.tick(30); eq(caN(caJ(c, 'S.plan[3]')), caN(p0[3]), 'Original ohne Reste'); c.noErrors();
});

test('Korrektur 2: gekürzter Long Ride unter 90 Min. behält die Marken des Tages (verlegt, Original) und trägt ks; Konstanz zählt eine Woche mit umgewandelter Schlüsseleinheit nicht als voll', async () => {
  const a = await caApp({start:at(2026, 10, 15), unit:"{...D('long', 'Long Ride', 180, 56, 75, '85 U/min', 'x', 'y'), moved:true, from:5, adapted:true, orig:D('base', 'Grundlage Z2', 60, 56, 72, '90 U/min', 'x', 'y')}"});
  const y = caJ(a, 'coWuLangKurz(S.plan[3], 60)'); eq([y.t, y.n, y.m, y.ks, y.cut, y.moved, y.from, y.adapted, y.orig.n, y.iv || null], ['base', 'Grundlage Z2', 60, 'long', 1, true, 5, true, 'Grundlage Z2', null]);
  a.w.coAwTip('anders'); a.w.coAwTip('zeit'); a.w.coAwZeit(60); await a.tick(30); ok(/Vorschlag: „Grundlage Z2“ \(1 Std\.\) statt „Long Ride“ \(3 Std\.\)\./.test(caCard(a)), caCard(a)); a.w.coAwZeitJa(); await a.tick(30);
  eq(caJ(a, '[S.plan[3].t, S.plan[3].ks, S.plan[3].moved, S.plan[3].from, !!S.plan[3].orig, S.plan[3].coSrc]'), ['base', 'long', true, 5, true, 1], 'übernommen, Marken bleiben');
  a.w.openDay(3); await a.tick(40); ok(/Originaleinheit wiederherstellen/.test(a.text()), '„Originaleinheit wiederherstellen“ bleibt');
  /* Konstanz: Vorwoche laut Rückblick ganz abgehakt = voll; mit umgewandelter Schlüsseleinheit nicht */
  ok(a.$('S.wk') >= 2, 'Planwoche ' + a.$('S.wk')); a.$("S.p.wh = {...(S.p.wh || {}), [S.wk - 1]:{w:S.wk - 1, n:4, nd:4}}; S.prevPlan = {w:S.wk - 1, plan:genWeek(S.p, S.wk - 1), done:{}}; S.prevPlan.plan.forEach((x, i) => { if (x && x.m > 0) S.prevPlan.done[i] = true; }); save()");
  eq(a.$('coPosWocheVoll(S.wk - 1)'), true, 'abgehakte Vorwoche ist voll');
  a.$("(() => { const P = S.prevPlan.plan; let i = P.findIndex(x => x && x.t === 'long'); if (i < 0) { i = P.findIndex(x => x && x.m > 0); P[i] = D('long', 'Long Ride', 180, 56, 75, '85 U/min', 'x', 'y'); } P[i] = coWuLangKurz(P[i], 60); save(); })()");
  ok(a.$('coPosWocheVoll(S.wk - 1)') !== true, 'umgewandelter Long Ride: Woche nicht voll: ' + a.$('String(coPosWocheVoll(S.wk - 1))')); a.noErrors();
});

test('Korrektur 2: neue Texte aus F50 und F51 (auch mit Namen in Anführungszeichen) kommen vollständig englisch aus der Übersetzung', async () => {
  const a = await caApp(); await a.en(); a.w.__iMiss = new Map();
  const T = ['Du kannst den Eintrag jederzeit unter „Befinden“ zurücknehmen.', 'Rückgängig geht noch unter Einstellungen → Pläne und Sicherung: dort den Stand „Antwort an den Coach“ wiederherstellen.', 'Die Einheit von heute bleibt, wie sie ist. Du kannst den Eintrag jederzeit unter „Befinden“ zurücknehmen.',
    'Die Einheit von heute bleibt, wie sie ist. Erst wieder trainieren, wenn du 24 Stunden fieberfrei bist. Du kannst den Eintrag jederzeit unter „Befinden“ zurücknehmen.', 'Die Einheit von heute bleibt, wie sie ist. Fahr erst wieder, wenn der Alltag schmerzfrei geht, und dann zuerst locker. Du kannst den Eintrag jederzeit unter „Befinden“ zurücknehmen.',
    'Die Einheit von heute bleibt, wie sie ist. Der Eintrag wirkt nur auf die nächsten Tage.', 'Eintrag zurücknehmen', '✓ Eingetragen: krank.', '✓ Eingetragen: leicht erkältet.', '✓ Eingetragen: Schmerzen oder verletzt.', '✓ Eingetragen: etwas müde.', '✓ Eingetragen: richtig platt.',
    'Eingetragen: krank.', 'Eingetragen: leicht erkältet.', 'Eingetragen: Schmerzen oder verletzt.', 'Eingetragen: etwas müde.', 'Eingetragen: richtig platt.', 'Befinden heute', 'Befinden morgen', 'Befinden Sa', 'Trotzdem kürzen', 'Plan angepasst', 'Wie rechnet die App das?',
    'Stress belastet den Körper ähnlich wie Training. Schlaf und ein ruhiger Abend helfen jetzt am meisten.', 'Nach einer Krankheit ist der Körper oft noch einige Tage geschwächt, auch ohne Fieber. Deshalb die nächsten zwei Tage ohne harte Einheit. Kommen Fieber, Husten oder Gliederschmerzen dazu, wechsle auf „Krank“.',
    '45 Min. locker in Zone 2.', '1:30 Std. locker in Zone 2.', '1 Std. locker in Zone 2, ohne Rampen und Intervalle.', '20 Min. im kleinen Gang, ganz locker.', 'Heute die halbe Zahl, Leistung und Pausen wie geplant.', 'Ganz locker rollen, so wie es sich gut anfühlt.',
    '„Sweet Spot 3×12“ entfällt diese Woche. Nachholen ist nicht nötig, eine einzelne Einheit fällt im Gesamtplan kaum ins Gewicht.', 'Antwort an den Coach: Wenig Zeit heute', 'Antwort an den Coach: Keine Lust', 'Antwort an den Coach: Geht heute nicht', 'Antwort an den Coach: Heute frei',
    'Plan angepasst: heute 60 Minuten locker statt „Sweet Spot 3×12“.', 'Grund: Ruhepuls und Schlaf sind heute auffällig.', 'Bin bereit', 'Richtig Bock', 'Heute anpassen', 'Bin müde', 'Bin krank', 'Wenig Zeit', 'Keine Lust', 'Geht heute nicht', 'Heute frei', 'Gut erholt', 'Noch müde', 'Wieder gesund', 'Noch angeschlagen', 'Noch krank', 'Alle Stufen', 'Wie war’s?', 'Leicht', 'Passend', 'Hart', 'Zur Fahrt-Bewertung', 'Rückgängig', 'Warum?', 'Übernehmen', 'Plan so lassen', 'Andere Zeit', 'Nur locker rollen', 'Was passt heute nicht?', 'Was trifft es am besten?', 'Wie viel Zeit hast du heute?', 'Nachholen musst du nichts.', 'Der Vorschlag ist nicht mehr aktuell.', 'Fit und motiviert', 'Kein Ersatz für ärztlichen Rat. Bei Brustschmerz, Atemnot, Herzstolpern oder Schwindel: aufhören und ärztlich abklären lassen.'];
  const R = T.map(t => [t, a.w.trText(t)]), de = R.filter(([t, e]) => e === t || /[äöüß„]|\b(und|der|die|das|nicht|heute|unter)\b/i.test(e)).map(q => q[0] + ' → ' + q[1]);
  eq(de, [], 'unverändert oder noch deutsch'); eq([...a.w.__iMiss.keys()], [], 'fehlende Übersetzungen'); a.noErrors();
});

/* ---------- Letzte Korrekturrunde ---------- */
test('Letzte Runde: Haken weg nach krank, erkältet, Schmerzen: Die Meldung bleibt und wird zur normalen Anpassung (Schnappschuss, Folgetage mild, Regel bleibt); „Originaleinheit wiederherstellen“ danach; müde entfällt wie bisher', async () => {
  for (const [lv, rid] of [['sick', 'R0k'], ['neck', 'R0e'], ['inj', 'R0v']]) {
    const a = await caApp({morgen:CA_SST}), p0 = caJ(a, 'S.plan'); a.w.tick(3); a.$(`feelMsg=null;feelDay(3, '${lv}')`); await a.tick(30); eq(a.$('S.plan[3].feelNur'), 1); a.$('bkUndo = null');
    a.w.tick(3); await a.tick(40); const x = caJ(a, 'S.plan[3]');
    eq([x.feel, x.feelNur || 0, !!x.adapted, x.orig.n, x.orig.feel || null, x.orig.feelNur || 0], [lv, 0, true, p0[3].n, null, 0], lv + ': normale Anpassung mit Original'); if (lv !== 'neck') eq(x.m, 0, lv + ': Ruhetag'); else ok(x.m < p0[3].m, 'erkältet: kürzer');
    eq(a.$('coRule(coPack()).id'), rid, lv + ': Regel bleibt'); eq(a.$('bkUndo && bkUndo.why'), 'Vor dem Anpassen an dein Befinden', lv + ': Schnappschuss');
    const y = caJ(a, 'S.plan[4]'); eq([!!y.adapted, y.fu === 3], lv === 'inj' ? [false, false] : [true, true], lv + ': Folgetag'); ok(new RegExp('Donnerstag: ' + {sick:'krank', neck:'leicht erkältet', inj:'Schmerzen oder verletzt'}[lv]).test(a.$('S.log.map(l => l.title).join("|")')), 'Verlaufszeile');
    a.$("undo(3, 'orig')"); await a.tick(30); eq(caN(caJ(a, 'S.plan')), caN(p0), lv + ': Originaleinheit wiederhergestellt'); if (lv === 'inj') eq(a.$('S.coach.inj.ok'), a.$('iso(0)'), 'wieder schmerzfrei gesetzt'); a.noErrors();
  }
  const m = await caApp({morgen:CA_SST}), q0 = caJ(m, 'S.plan'); m.w.tick(3); m.$("feelMsg=null;feelDay(3, 'tired')"); await m.tick(30); eq(m.$('S.plan[3].feelNur'), 1); m.w.tick(3); await m.tick(30); eq(caN(caJ(m, 'S.plan')), caN(q0), 'müde: Eintrag entfällt'); m.noErrors();
  /* (a) nach dem Kranktag schon „Wieder gesund“ gemeldet: Haken weg hebt die Gesundmeldung nicht auf, der Eintrag entfällt nur */
  const a = await caApp(); a.$('S.plan[2] = ' + CA_BASE + '; save()'); a.setNow(at(2026, 11, 11)); a.page(null); a.$("S.done[2] = true; feelMsg=null; feelDay(2, 'sick')"); await a.tick(30); eq(a.$('S.plan[2].feelNur'), 1);
  a.setNow(caThu); a.page(null); a.$("coWellSet('kn'); save()"); const well = a.$('S.coach.well'); ok(!!well, 'gesund gemeldet'); a.w.tick(2); await a.tick(30);
  eq([a.$('S.coach.well'), a.$('S.plan[2].feel || null'), a.$('S.plan[2].m')], [well, null, 75], 'Gesundmeldung bleibt, Tag unverändert'); a.noErrors();
  /* (b) vergangener Tag: ein Folgetag mit Fahrt, aber ohne Haken, wird nicht umgeschrieben */
  const b = await caApp(); b.$('S.plan[2] = ' + CA_BASE + '; save()'); b.setNow(at(2026, 11, 11)); b.page(null); b.$("S.done[2] = true; feelMsg=null; feelDay(2, 'sick')"); await b.tick(30);
  b.setNow(caThu); b.page(null); b.$('S.actual = {...(S.actual || {}), 3:{sec:3000}}'); const d3 = b.$('JSON.stringify(S.plan[3])'); b.$('S.done[2] = false; feelNurAuf(2)');
  eq(b.$('JSON.stringify(S.plan[3])'), d3, 'gefahrener Folgetag bleibt'); eq(caJ(b, '[S.plan[2].feel, S.plan[2].feelNur || 0, S.plan[2].m]'), ['sick', 0, 0], 'Kranktag ist Ruhetag'); b.noErrors();
});

test('Letzte Runde: „Rückgängig“ als Kachel nach „Bin müde“ (vier Kacheln als 2 × 2); undo mit „orig“ räumt den vorgemerkten Fitness-Check auf; „Keine Lust“ und „Geht heute nicht“ gesperrt bei hochgeladener Fahrt', async () => {
  const a = await caApp(), p0 = caJ(a, 'S.plan[3]'); a.w.coAwTip('anders'); a.w.coAwTip('muede'); a.$("feelDayWhy(3, 'tired', 'sleep')"); await a.tick(40); await caW375(a);
  const K = caJ(a, "[...document.querySelectorAll('#fx-coawz button')].map(b => [b.innerText.trim(), Math.round(b.getBoundingClientRect().left), Math.round(b.getBoundingClientRect().height)])");
  eq(K.map(q => q[0]), ['Bin krank', 'Wenig Zeit', 'Geht heute nicht', 'Rückgängig']); eq(a.$("document.getElementById('fx-cocard').style.getPropertyValue('--cokn')"), '2'); ok(K[0][1] === K[2][1] && K[1][1] === K[3][1] && K.every(q => q[2] >= 44), '2 × 2: ' + JSON.stringify(K));
  a.w.document.querySelector('#fx-coawz [data-aw="undo"]').click(); await a.tick(30); eq(caN(caJ(a, 'S.plan[3]')), caN(p0), 'Anpassung zurückgenommen'); ok(!a.w.document.querySelector('#fx-cocard [data-aw="undo"]'), 'Kachel weg'); a.noErrors();
  /* undo(i, 'orig') mit Fitness-Check als Original */
  const t = await caApp(); t.$(`S.plan[3] = {...${CA_BASE}, adapted:true, orig:${CA_TEST}}; S.p.testDue = {from:iso(3), w:S.wk}; S.d.testDue = S.p.testDue; S.done[3] = true; save()`); t.$("feelMsg=null;feelDay(3, 'neck')"); await t.tick(30); eq(caJ(t, '[S.plan[3].feelNur, !!S.p.testDue]'), [1, true]);
  t.$("undo(3, 'orig')"); await t.tick(30); eq(caJ(t, '[S.plan[3].t, S.plan[3].feel, S.plan[3].feelNur, S.p.testDue || null, S.d.testDue || null]'), ['test', 'neck', 1, null, null]); t.noErrors();
  /* Sperre bei hochgeladener Fahrt (S.actual), auch ohne Haken */
  for (const [k, ja] of [['lust', "coAwLustJa('mini')"], ['geht', 'coAwGehtJa()']]) {
    const s = await caApp(); s.w.coAwTip('anders'); s.w.coAwTip(k); await s.tick(30); ok(/Übernehmen/.test(caCard(s)), k + ': Vorschlag steht'); s.$('S.actual = {...(S.actual || {}), 3:{sec:3000}}'); const s1 = caSt(s);
    s.$(ja); await s.tick(30); eq(caSt(s), s1, k + ': Plan unverändert'); ok(!caJ(s, '(coGedAt(iso(0)) || {a:[]}).a').includes(k + '+'), k + ': nichts übernommen'); s.noErrors();
  }
});

test('Letzte Runde: krank nach der Fahrt ohne doppeltes „24 Stunden fieberfrei“; Befinden-Knopf der Heute-Karte zeigt „Eingetragen“; Kernsatz der automatischen Anpassung mit „3 × 12“', async () => {
  const a = await caApp(); a.$(CA_EXE); a.page(null); a.$("feelMsg=null;feelDay(3, 'sick')"); await a.tick(30); let c = caCard(a);
  eq((c.match(/24 Stunden fieberfrei/g) || []).length, 1, c); ok(/Danach zwei Tage locker\. Bei anhaltenden oder starken Beschwerden lass dich ärztlich beraten\./.test(c), c);
  await a.en(); await a.tick(30); ok(/Then ride easy for two days\. If symptoms are strong or don't go away, get medical advice\./.test(caCard(a)), caCard(a)); a.noErrors();
  const n = await caApp(); n.$(CA_EXE); n.page(null); n.$("feelMsg=null;feelDay(3, 'neck')"); await n.tick(30); const hb = () => n.$("[...document.querySelectorAll('section.hero .hact .hib')].map(b => b.innerText.trim()).join('|')");
  ok(/Eingetragen/.test(hb()) && !/Angepasst/.test(hb()), hb()); await n.en(); await n.tick(30); ok(/Logged/.test(hb()) && !/Adjusted|Eingetragen/.test(hb()), hb()); n.noErrors();
  const o = await caApp(); o.$("S.mo = {}; for (let k = 1; k <= 30; k++) S.mo[iso(-k)] = {hr:50}; S.mo[iso(0)] = {hr:58, sleep:'bad'}; save(); aeRun()"); o.page(null);
  eq(caKern(o), 'Plan angepasst: heute 60 Minuten locker statt „Sweet Spot 3 × 12“.'); await o.en(); await o.tick(30); eq(caKern(o), 'Plan adjusted: today 60 minutes easy instead of “Sweet Spot 3 × 12”.'); o.noErrors();
});

test('Randfälle: Haken weg am abgehakten Fitness-Check mit Krankmeldung: Check gilt nicht mehr als gefahren und wird nachgeholt; „wieder schmerzfrei“ nach dem Tag bleibt, wenn der Haken des Schmerztags entfernt wird', async () => {
  const a = await caApp({unit:CA_TEST}); a.w.tick(3); await a.tick(30); ok(caJ(a, 'S.p.testDone').includes(a.$('S.wk')), 'Check abgehakt'); a.$("feelMsg=null;feelDay(3, 'sick')"); await a.tick(30); eq(caJ(a, '[S.plan[3].t, S.plan[3].feelNur, !!S.p.testDue]'), ['test', 1, false]);
  a.w.tick(3); await a.tick(60); eq(caJ(a, '[S.plan[3].feel, S.plan[3].m, S.plan[3].orig.t, !!S.p.testDue]'), ['sick', 0, 'test', true], 'Ruhetag, Check vorgemerkt'); ok(!caJ(a, 'S.p.testDone').includes(a.$('S.wk')), 'nicht mehr als gefahren gezählt: ' + a.$('JSON.stringify(S.p.testDone)')); a.noErrors();
  /* Gegenprobe: normaler Haken am Fitness-Check wie bisher */
  const g = await caApp({unit:CA_TEST}); g.w.tick(3); ok(caJ(g, 'S.p.testDone').includes(g.$('S.wk'))); g.w.tick(3); ok(!caJ(g, 'S.p.testDone').includes(g.$('S.wk'))); g.noErrors();
  /* Schmerzen nach der Fahrt am Mittwoch, Donnerstag „wieder schmerzfrei“, dann Haken am Mittwoch entfernt */
  const b = await caApp(); b.$('S.plan[2] = ' + CA_BASE + '; save()'); b.setNow(at(2026, 11, 11)); b.page(null); b.$("S.done[2] = true; feelMsg=null; feelDay(2, 'inj')"); await b.tick(30); eq(b.$('S.plan[2].feelNur'), 1);
  b.setNow(caThu); b.page(null); eq(b.$('coRule(coPack()).id'), 'R0v'); b.$("S.coach.inj = {...(S.coach.inj || {}), ok:iso(0)}; save()"); b.page(null); ok(b.$('coRule(coPack()).id') !== 'R0v', 'wieder schmerzfrei');
  b.w.tick(2); await b.tick(30); eq(caJ(b, '[S.plan[2].feel || null, S.plan[2].m, S.coach.inj.ok]'), [null, 75, b.$('iso(0)')], 'Eintrag entfällt, Meldung bleibt'); ok(b.$('coRule(coPack()).id') !== 'R0v', 'R0v kommt nicht zurück'); b.noErrors();
});

/* F51 (Darstellung vor dem Upload): Rückgängig-Leisten schweben unten über der Navigation, überdecken weder den Kopf noch am
   Seitenende Inhalt; nach einer übernommenen Coach-Antwort nur die Kachel der Karte, keine zweite Leiste */
test('F51: Rückgängig-Leiste unten, kein doppeltes „Rückgängig“, Hinweise oben nicht unter dem Kopf', async () => {
  const a = await caApp(); a.f.style.width = '375px'; a.f.parentNode.style.width = '375px'; a.f.style.height = '812px';
  const box = s => caJ(a, `(e => e ? (q => [q.top, q.bottom, q.left, q.right])(e.getBoundingClientRect()) : null)(document.querySelector('${s}'))`);
  a.w.coAwTip('anders'); await a.tick(30); a.w.coAwTip('zeit'); await a.tick(30); a.w.coAwZeit(45); a.w.coAwZeitJa(); await a.tick(60);
  ok(/^Antwort an den Coach: Wenig Zeit heute$/.test(a.$('bkUndo.why')) && a.$('coAwUndoOk()'), 'Schnappschuss der Antwort');
  eq(caJ(a, "document.querySelectorAll('#fx-cocard [data-aw=undo]').length"), 1, 'Kachel in der Karte'); eq(box('.ubars'), null, 'keine zweite Leiste'); eq(a.$('bkUndoBar()'), '', 'Leiste unterdrückt');
  a.$("window.caU2 = 0; window.bu0 = bkUndoGo; bkUndoGo = () => { window.caU2++; }"); a.w.document.querySelector('#fx-cocard [data-aw=undo]').click(); eq(a.$('window.caU2'), 1, 'Kachel nimmt bkUndoGo');
  /* auf einer anderen Seite (Karte nicht sichtbar) erscheint die Leiste */
  a.$("coAw = null; bkUndoGo = window.bu0; bkPre('Antwort an den Coach: Wenig Zeit heute'); goPg('week')"); await a.tick(30); ok(box('.ubars #fx-bkundo'), 'Leiste auf der Wochenseite');
  /* andere Änderung: Leiste unten, über der Navigation, unter dem Kopf, Tippflächen, englisch */
  a.$("goPg(null); bkPre('Vor dem Ändern der FTP'); render()"); await a.tick(30);
  const u = box('.ubars'), br = box('.brand'), nv = box('.bnav'); ok(u && br && nv, 'Leiste, Kopf, Navigation');
  ok(u[0] >= br[1] - 1, 'überdeckt den Kopf nicht: ' + JSON.stringify([u, br])); ok(u[1] <= nv[0] + 1 && u[1] >= nv[0] - 40, 'schwebt über der Navigation: ' + JSON.stringify([u, nv]));
  ok(caJ(a, "[...document.querySelectorAll('.ubars button')].every(b => b.offsetHeight >= 44 && b.offsetWidth >= 44)"), 'Tippflächen ≥ 44');
  eq(caJ(a, "document.querySelector('.ubars [role=status]') ? 1 : 0"), 1, 'role=status');
  /* ganz nach unten gescrollt: verdeckt keinen Inhalt */
  a.$('document.documentElement.scrollTop = 1e6'); await a.tick(30);
  const e = box('.ubars'), last = caJ(a, "Math.max(...[...document.querySelectorAll('#app section, #app .panel')].filter(x => !x.closest('.ubars') && x.getBoundingClientRect().height).map(x => x.getBoundingClientRect().bottom))");
  ok(e[0] >= last - 1, 'am Seitenende frei: ' + JSON.stringify([e, last])); a.$('document.documentElement.scrollTop = 0');
  /* Hinweis oben (anderer Tab) liegt vor dem Kopf, nicht darunter */
  a.$("syncMsg = 'Test'; render()"); await a.tick(30); const t = box('#app > .topb'), b2 = box('.brand'); ok(t && t[1] <= b2[0] + 1, 'Hinweis oben frei: ' + JSON.stringify([t, b2]));
  await a.en(); a.$("syncMsg = ''; render()"); await a.tick(30); ok(/Previous state saved\.[\s\S]*Undo/.test(a.$("document.querySelector('.ubars').innerText")), 'englisch');
  a.noErrors();
});

test('F73: gespeicherter Schnappschuss mit dem alten Text „Antwort an den Coach: …“ bleibt rückgängig machbar', async () => {
  const a = await caApp(); a.$("bkUndo = {k:'x', at:Date.now(), why:'Antwort an den Coach: Wenig Zeit heute'}"); eq(a.$('coAwUndoOk()'), true); a.$("bkUndo.why = 'Etwas anderes'"); eq(a.$('coAwUndoOk()'), false); a.$('bkUndo = null'); a.noErrors();
});
