/* F76: Seite „Effizienz und Entkopplung“ nachvollziehbar – exakte Hälften (eh), Näherung aus der Strecke, Gründe für nicht gezählte Fahrten,
   dieselben Fahrten für beide Werte, jede sichtbare Rechnung geht auf. Prüffälle: f76-fachregeln.
   Nutzt awApp, awFahrt, awEk, awK, awZeile, awSeite (analyse-widgets.test.js), hsTTx (startseite.test.js). */
R.file = 'entkopplung';
/* Rohfahrt mit 1 Hz: W(i), H(i) je Fahrsekunde (null = nicht aufgezeichnet), pausen {Fahrsekunde: Dauer}. vor = Tage vor heute (12.11.2026) */
const ekRoh = ({vor = 7, sec = 7200, W = () => 180, H = () => 135, pausen = {}, dist = true, tc = 12, name = 'Runde'} = {}) => {
  const pts = [], t0 = Math.floor(new Date(2026, 10, 12 - vor, 8).getTime() / 1000); let t = t0; for (let i = 0; i <= sec; i++) { if (pausen[i]) t += pausen[i]; pts.push({t:t + i, d:dist ? i * 8 : null, a:dist ? 300 : null, p:W(i), h:H(i), tc, lat:null, lon:null}); } return {pts, ses:[], name}; };
const ekHalbF = (sec, a, b, warm = a) => i => i < 600 ? warm : i < 600 + (sec - 600) / 2 ? a : b;
/* einlesen wie beim Hochladen; alt: wie vor F76, ohne die gespeicherten Hälften */
const ekEin = (a, r, {alt = false, wo = 'man', id} = {}) => { a.w.__r = r; return a.$(`(() => { const x = summarize(__r, 'f.fit'); ${alt ? 'delete x.eh; delete x.hd;' : ''} ${id ? `trkC['${id}'] = trkC[x.id]; x.id = '${id}';` : ''} (S.${wo} = S.${wo} || []).push(x); save(); return x.id; })()`); };
const ekFinde = (a, id) => a.$(`[...(S.man || []), ...(S.hist || [])].find(r => r.id === '${id}')`);
const ekAn = (a, k) => { const b = a.w.document.getElementById('ek-' + k); ok(b, 'Zeile ' + k); b.click(); return a.voll().replace(/\s+/g, ' '); };
const EK_ABC = [['A', 14, 171, 159, 128, 138, 15.9], ['B', 10, 168, 164, 129, 143, 13.6], ['C', 7, 175, 151, 131, 130, 15.0]];
const ekAbc = (a, alt) => EK_ABC.forEach(([n, vor, w1, w2, h1, h2]) => ekEin(a, ekRoh({vor, W:ekHalbF(7200, w1, w2), H:ekHalbF(7200, h1, h2), name:'Fahrt ' + n}), {alt, id:n}));
const ekZahl1 = s => +String(s).replace(',', '.').replace('−', '-');

test('Exakte Hälften: eh sind die vier Zahlen hinter dec, als Text; hd nur bei lückenhaftem Puls; beides übersteht S.hist und die Sicherung und geht nicht an den Coach', async () => {
  const a = await awApp(); ekAbc(a);
  EK_ABC.forEach(([n, , w1, w2, h1, h2, d]) => { const r = ekFinde(a, n); eq(typeof r.eh, 'string'); const x = r.eh.split(',').map(Number); eq(x.length, 4); near(x[0], w1, .2); near(x[1], h1, .2); near(x[2], w2, .2); near(x[3], h2, .2); eq(r.dec, d, 'Rechenbeispiel ' + n); near(((x[0] / x[1]) / (x[2] / x[3]) - 1) * 100, r.dec, .15, 'eh ergibt dec'); eq(r.hd, undefined, 'Puls vollständig'); });
  const l = ekEin(a, ekRoh({vor:3, H:i => i % 10 < 6 ? 130 : null})), v = ekEin(a, ekRoh({vor:4, H:() => null})), k = ekEin(a, ekRoh({vor:5, W:() => null, H:i => i % 10 < 6 ? 130 : null})); eq([ekFinde(a, l).hd, ekFinde(a, l).dec, ekFinde(a, l).eh], [70, undefined, undefined], 'Lücken im Puls (nach einer Lücke gilt der Wert davor noch 1 s)'); eq(ekFinde(a, v).hd, undefined, 'ganz ohne Puls'); eq(ekFinde(a, k).hd, undefined, 'ohne Watt keine Angabe');
  /* S.hist nimmt nur einfache Werte auf (uploadHist, Garmin) */
  eq(a.$("Object.entries(S.man.find(r => r.id === 'A')).filter(([k, v]) => v == null || typeof v !== 'object').some(([k]) => k === 'eh')"), true);
  const eh = ekFinde(a, 'A').eh; await a.w.exportPlans(); await a.tick(30); const txt = await a.w.__downloads.find(x => /\.json$/.test(x.name)).blob.text(), p = a.w.bkParse(txt); ok(p.state.man.some(r => r.eh === eh), 'Sicherung hin und zurück');
  const ohne = p.state.man.map(r => { const q = {...r}; delete q.eh; delete q.hd; return q; }); a.$(`S.man = ${JSON.stringify(ohne)}; save()`); ok(/14,8 %/.test(awSeite(a, 'pef')), 'Altdaten ohne die Felder: Seite geht'); a.noErrors();
});

test('Coach: Hälften und Pulsabdeckung stehen in keinem Paket (Spruch, Deine Fahrt, Frag Caden), auch mit allen Haken', async () => {
  const a = await cdApp(); a.$("S.man = [['g1', -1], ['g2', -2]].map(([id, t]) => ({id, n:'Runde', day:iso(t), ts:iso(t) + 'T08:00:00.000Z', km:50, sec:5400, hm:200, np:170, hrAvg:130, vi:1.03, ef:1.31, dec:7.7, eh:'171.2,128.4,159.1,138.7', hd:77})); S.hist = S.man.map(r => ({...r, id:r.id + 'h'})); save()");
  const P = cdJ(a, "[coWuPaket('Wie war meine Woche?', []), (() => { const P = coPack(), r = coRule(P), x = coKiPrep(P, r); return x && x.paket || null; })(), (() => { const f = dfxAkt(); return f ? dfxPaket(f) : null; })()]"), t = JSON.stringify(P);
  ok(P[0] && P[2] && P[0].fahrten.length === 2, 'Pakete mit Fahrten gebaut'); ok(!/171\.2|128\.4|138\.7|"eh"|"hd"/.test(t), 'neue Felder nicht dabei'); a.noErrors();
});

test('Schon bekannte Fahrt erneut eingelesen: nur eh und hd kommen dazu, nur bei gleicher Rechnung; keine zweite Fahrt', async () => {
  const a = await awApp(), pts = i => { const s = new Date(Date.UTC(2026, 10, 5, 8, 0, i * 20)).toISOString(); return `<Trackpoint><Time>${s}</Time><DistanceMeters>${i * 160}</DistanceMeters><AltitudeMeters>300</AltitudeMeters><HeartRateBpm><Value>${i < 195 ? 128 : 138}</Value></HeartRateBpm><Extensions><TPX><Watts>${i < 195 ? 171 : 159}</Watts></TPX></Extensions></Trackpoint>`; };
  const xml = `<?xml version="1.0"?><TrainingCenterDatabase><Activities><Activity Sport="Biking"><Id>x</Id><Lap><Track>${[...Array(361)].map((x, i) => pts(i)).join('')}</Track></Lap></Activity></Activities></TrainingCenterDatabase>`, datei = () => ({files:[new a.w.File([xml], 'runde.tcx')], value:''});
  for (const [fn, wo] of [['uploadRides', 'man'], ['uploadHist', 'hist']]) { a.$('S.man = []; S.hist = []'); await a.w[fn](datei()); eq(a.$(`S.${wo}.length`), 1, fn); const eh = a.$(`S.${wo}[0].eh`); ok(/^[\d.]+(,[\d.]+){3}$/.test(eh), 'eh: ' + eh);
    a.$(`delete S.${wo}[0].eh; S.${wo}[0].n = 'Mein Name'; save()`); await a.w[fn](datei()); eq(a.$(`S.${wo}.length`), 1, 'keine zweite'); eq([a.$(`S.${wo}[0].eh`), a.$(`S.${wo}[0].n`)], [eh, 'Mein Name'], 'nur ergänzt');
    a.$(`delete S.${wo}[0].eh; S.${wo}[0].dec = 1.1; save()`); await a.w[fn](datei()); eq(a.$(`S.${wo}[0].eh`), undefined, 'andere Rechnung: nichts übernommen'); }
  const n = a.w.ekNach, o = {dec:null}; n(o, {hd:60}); eq(o.hd, 60); n(null, {}); a.noErrors();
});

test('Näherung: trifft die exakten Hälften mit und ohne Pausen; Rolle ohne Distanz, fehlender Puls, kurze Fahrt, falsche Fahrzeit: keine', async () => {
  const a = await awApp(), nah = (o, g = 1.5) => { const r = ekRoh(o); a.w.__r = r; const x = a.$("(() => { const x = summarize(__r, 'f.fit'); return {eh:x.eh, dec:x.dec, sec:x.sec, h:ekHaelften(trkC[x.id], x.sec, x.dec)}; })()"); ok(x.h, 'Näherung da: ' + JSON.stringify(o).slice(0, 60)); const e = x.eh.split(',').map(Number); [x.h.w1, x.h.h1, x.h.w2, x.h.h2].forEach((v, i) => near(v, e[i], g)); ok(Math.abs(((x.h.w1 / x.h.h1) / (x.h.w2 / x.h.h2) - 1) * 100 - x.dec) <= 1); return x; };
  const W = ekHalbF(7200, 171, 159), H = ekHalbF(7200, 128, 138); nah({W, H}, .6); nah({W, H, pausen:{3000:900}}, 1); nah({W, H, pausen:Object.fromEntries([...Array(35)].map((x, i) => [150 + i * 197, 45 + i * 7]))});
  const wild = i => Math.round(W(i) + 60 * Math.sin(i / 37)), puls = i => Math.round(H(i) + 8 * Math.sin(i / 150)); nah({W:wild, H:puls, pausen:Object.fromEntries([...Array(30)].map((x, i) => [77 + i * 229, 33 + i * 13]))}, 2);
  const k = nah({W, H}).h.K; eq(k.length, 24, '5-Min.-Mittel über 2 Std.'); near(k[0].w, 171, 1); near(k[23].w, 159, 1); near(k[23].h, 138, 1);
  const f = (o, sek, dec) => { a.w.__r = ekRoh(o); return a.$(`(() => { const x = summarize(__r, 'f.fit'), t = trkMake(__r); return ekHaelften(t, ${sek || 'x.sec'}, ${dec == null ? 'x.dec' : dec}); })()`); };
  eq(f({W, H, dist:false}), null, 'Rolle ohne Distanz'); eq(f({W, H:() => null}, 7200, 5), null, 'Spur ohne Puls'); eq(f({W, H, sec:3000}, 3000, 5), null, 'zu kurz'); ok(f({W, H}, 7200 * 1.029)); eq(f({W, H}, 7200 * 1.035), null, 'Fahrzeit über 3 % daneben'); eq(a.$('ekHaelften(null, 7200, 5)'), null);
  /* B2: höchstens 1,0 Punkte neben dem gespeicherten Wert, knapp drin und draußen */
  const x = a.$("(() => { const t = trkMake(__r), h = ekHaelften(t, 7200, 15.9); return ((h.w1 / h.h1) / (h.w2 / h.h2) - 1) * 100; })()"); for (const [d, soll] of [[.98, true], [-.98, true], [1.02, false], [-1.02, false]]) eq(a.$(`!!ekHaelften(trkMake(__r), 7200, ${x + d})`), soll, 'Abweichung ' + d);
  /* 80 % Puls je Hälfte: in der zweiten Hälfte fällt der Gurt aus */
  const aus = q => f({W, H:i => i >= 3900 && i < 3900 + 3300 * q ? null : H(i)}, 7200, 15.9); ok(aus(.15), '15 % fehlen'); eq(aus(.25), null, '25 % fehlen'); a.noErrors();
});

test('Jede Fahrt der 8 Wochen steht genau einmal: zählbar, nicht gezählt mit einem Grund in fester Reihenfolge, oder nur als kürzere Fahrt', async () => {
  const a = await awApp(), g = {np:170, vi:1.05, hrAvg:130, ef:1.31, dec:5}; a.$('S.hist = []'); const F = (id, vor, x) => awFahrt(a, id, vor, x);
  F('ok1', 3, g); F('ok2', 10, {...g, hb:'600', tAvg:24}); F('kurz', 4, {...g, sec:3599}); F('kurz2', 5, {sec:1200}); F('alt', 57, g); F('rand', 56, g);
  const soll = {watt:[{}, 'Ohne Wattaufzeichnung'], wluecke:[{np:170, tAvg:30}, 'Wattaufzeichnung mit Lücken'], ohnepuls:[{np:170, vi:1.05, tAvg:30}, 'Ohne Pulsaufzeichnung'], pluecke:[{np:170, vi:1.05, hd:60, hrAvg:130, tAvg:30}, 'Pulsaufzeichnung mit Lücken'],
    heiss:[{...g, tAvg:25}, 'Im Schnitt 25 °C, ab 25 °C zählt eine Fahrt nicht'], iv:[{...g, hb:'600,600'}, 'Intervalleinheit'], test:[g, 'Fitness-Check'], race:[{...g, vi:1.3}, 'Rennen'], teil:[g, 'Intervalleinheit'], bloecke:[{...g, hb:'600,600,300', vi:1.3}, '3 harte Abschnitte'], vi:[{np:170, vi:1.16, hrAvg:130}, 'Tempo zu wechselhaft'], rest:[{np:170, vi:1.15, hrAvg:130}, 'Nicht auswertbar']};
  Object.entries(soll).forEach(([id, [x]], i) => F(id, 12 + i, x)); a.$("S.p.exe = {'1-1':{rid:'iv', x:{t:'sst'}, sec:5400}, '1-2':{rid:'test', x:{t:'test'}, sec:5400}, '1-3':{rid:'race', x:{t:'race'}, sec:5400}, '1-4':{rid:'gr', grp:['teil', 'xy'], x:{t:'vo2'}, sec:5400}, '1-5':{rid:'ok1', x:{t:'long'}, sec:5400}}; save()");
  const o = a.$("(() => { const o = ekAlle(); return {L:o.L.map(r => r.id), weg:o.weg.map(([r, g]) => [r.id, g]), kurz:o.kurz}; })()"); eq(o.L, ['rand', 'ok2', 'ok1']); eq(o.kurz, 2); Object.entries(soll).forEach(([k, v]) => eq(o.weg.filter(q => q[0] === k).map(q => q[1]), [v[1]], k)); eq(o.weg.length, 12, 'keine doppelt');
  const t = awSeite(a, 'pef'); ok(/Nicht gezählt ?12 Fahrten ab 1 Stunde, 2 kürzere/.test(t), t.slice(0, 1500)); let q = ekAn(a, 'weg'); eq(a.w.document.querySelectorAll('.ek-weg').length, 5, 'höchstens 5'); ok(/Alle 12 anzeigen/.test(q)); q = ekAn(a, 'wegalle'); eq(a.w.document.querySelectorAll('.ek-weg').length, 12); Object.values(soll).forEach(([, g]) => ok(q.includes(g), g)); ok(!/EXST|\bVI\b|\bhb\b/.test(q), 'keine Kürzel'); a.noErrors();
});

/* Alles, was als Rechnung auf der Seite steht, mit den sichtbaren Zahlen nachrechnen */
const ekRechne = t => { let n = 0; for (const m of t.matchAll(/\(([\d,.]+) ÷ ([\d,.]+)\) ÷ \(([\d,.]+) ÷ ([\d,.]+)\) − 1 (=|≈) (?:etwa |about )?(−?[\d,.]+) ?%/g)) { const [w1, h1, w2, h2] = m.slice(1, 5).map(ekZahl1), d = ((w1 / h1) / (w2 / h2) - 1) * 100; near(ekZahl1(m[6]), d, m[5] === '=' ? .051 : .3, m[0]); n++; } return n; };

test('Rechenbeispiel A, B, C: 14,8 %; Schnitt, Sätze und „2 von 3 Fahrten“ stimmen; genau und genähert; beim Öffnen alles zu', async () => {
  for (const alt of [false, true]) { const a = await awApp(), D = a.w.document; ekAbc(a, alt); let t = awSeite(a, 'pef'); const e = alt ? ' etwa' : '';
    eq(D.querySelectorAll('#app [aria-expanded=true]').length, 0, 'alles zu'); ok(/So viel mehr Puls hast du in der zweiten Hälfte je Watt gebraucht, im Schnitt deiner letzten 3 gleichmäßigen Fahrten\./.test(t)); ok(t.includes('Schnitt: (15,0 + 13,6 + 15,9) ÷ 3 = 14,8 %'), t); ok(t.includes('Bei 2 von 3 Fahrten bist du in der 2. Hälfte mindestens 5 % weniger Watt gefahren.'), t);
    eq((t.match(/2\. Hälfte( etwa)?: Watt −/g) || []).length, 3); ok(t.includes(`2. Hälfte${e}: Watt −`) && (alt || t.includes('Watt −13,7 %, Puls −0,8 %')), t); eq([awK(a, 'pef')[0], /Entkopplung 14,8 %/.test(awZeile(a, 'pef'))], ['14,8 %', true], 'Kachel und Zeile'); a.page('pef');
    t = ekAn(a, 'r-A'); ok(/Das Tempo allein erklärt das nicht/.test(t), 'A: Satz 3'); eq(/Aus der gespeicherten Strecke genähert/.test(t), alt); eq(ekRechne(t), 1); eq(D.querySelectorAll('.ek-tr').length, 1, 'Kurve mit Trennlinie'); ok(/Gerader Strich: Durchschnitt der Hälfte/.test(t) && !/dunkler Strich/i.test(t));
    t = ekAn(a, 'r-B'); ok(/Der Wert zeigt hier vor allem den Puls/.test(t), 'B: Satz 1'); t = ekAn(a, 'r-C'); eq(ekRechne(t), 3); eq((t.match(/Das Tempo allein erklärt das nicht/g) || []).length, 2, 'C: Satz 3');
    ok(!/Mehr lange, ruhige Fahrten/.test(t), 'nur eine Fahrt mit gleicher Leistung: kein Rat'); ok(!/gut|schlecht(?!er)|Grundlage|dunkel/i.test(t.split('Aerobe Effizienz')[0]), 'keine Wertung'); a.noErrors(); }
});

test('Sätze an den Grenzen: 5 % Watt, 3 % Puls; genähert mit 4 bis 6 % kein Satz und nicht mitgezählt; Rat nur ab zwei Fahrten mit gleicher Leistung und über 10 %', async () => {
  const a = await awApp(), w = (x, ex) => a.$(`ekWerte(${JSON.stringify(x)}, ${ex})`), S = (dw, dh, ex) => w([200, 1000, 200 * (1 + dw / 100), 1000 * (1 + dh / 100)], ex).satz;
  eq([S(-5, 4, true), S(-5.5, -3, true), S(-5.5, -2.9, true), S(-5.5, 4, true), S(5, 0, true), S(5.5, 0, true)], [1, 2, 3, 3, 1, 4]); eq([S(-3.5, 0, false), S(-4, 0, false), S(-6, 0, false), S(-6.5, 0, false), S(4.5, 0, false), S(6.5, 0, false)], [1, 0, 0, 3, 0, 4], 'genähert');
  eq(a.$("(() => { const h = (x, ex) => ekWerte(x, ex); return ekZahl([h([200, 130, 189, 130], false), h([200, 130, 180, 130], true), {st:'reicht'}]); })()"), {n:1, von:3, w:1, gl:0, laden:false}, 'unsichere und fehlende zählen nicht');
  /* „mit Aufzeichnung“: eine der beiden Fahrten hat nur das Ergebnis */
  a.$('S.hist = []; S.man = []'); ekEin(a, ekRoh({vor:5, W:ekHalbF(7200, 180, 160), H:() => 130}), {id:'eine'}); awFahrt(a, 'nur', 3, {np:170, hrAvg:130, ef:1.3, dec:4}); a.page('pef'); await a.tick(120); let t = a.voll().replace(/\s+/g, ' '); ok(/Bei 1 von 1 Fahrt mit Aufzeichnung/.test(t), t); t = ekAn(a, 'r-nur'); ok(/Für diese Fahrt ist nur das Ergebnis gespeichert\./.test(t)); ok(!/Rechnung:/.test(t));
  /* Rat */
  a.$('S.hist = []; S.man = []'); [9, 6, 3].forEach((v, i) => ekEin(a, ekRoh({vor:v, W:() => 180, H:ekHalbF(7200, 125, i ? 140 : 141)}), {id:'g' + i})); t = awSeite(a, 'pef'); ok(/Mehr lange, ruhige Fahrten können helfen/.test(t), t); ok(/Bei 0 von 3 Fahrten/.test(t));
  /* Aufzeichnung reicht nicht: gespeicherter Wert passt nicht zur Spur */
  a.$("const r = S.man.find(r => r.id === 'g0'); delete r.eh; r.dec = 3; save()"); a.page('pef'); t = ekAn(a, 'r-g0'); ok(/Die Aufzeichnung reicht zum Nachrechnen nicht aus\./.test(t) && !/genähert/.test(t), t); eq(a.w.document.querySelectorAll('.ek-tr').length, 0, 'keine Kurve'); a.noErrors();
});

test('Negativ, null, zu alt, zu wenige: Kopf ehrlich, keine „8 Wochen“ behauptet, gleiche Werte wie Kachel und Zeile', async () => {
  const a = await awApp(), t = (d, v) => { awEk(a, d, v); return awSeite(a, 'pef'); }; let s = t([-6, -6.2, -5.5], [21, 14, 7]);
  ok(/−5,9 %/.test(s) && /So viel weniger Puls/.test(s) && /zweiten Hälfte niedriger/.test(s), s); ok(s.includes('Schnitt: (−5,5 − 6,2 − 6,0) ÷ 3 = −5,9 %'), s); s = t([-5, -5, -5], [21, 14, 7]); ok(!/zweiten Hälfte niedriger/.test(s), '−5,0 kein Zusatz'); s = t([1, -1], [14, 7]); ok(/In beiden Hälften hast du gleich viel Puls/.test(s) && !/−0,0/.test(s), s);
  s = t([5, 5, 5], [44, 37, 30]); ok(/mehr als 28 Tage her/.test(s) && !/Diese Fahrten zählen/.test(s) && /Früher, nicht im Schnitt ?3 Fahrten/.test(s), s); s = t([5], [7]); ok(/mindestens 2 gleichmäßige Fahrten ab 60 Minuten mit Watt und Puls \(bisher 1\)/.test(s) && /Gleichmäßige Fahrten bisher/.test(s) && !/Schnitt:/.test(s), s); s = t([], []); ok(/bisher 0/.test(s) && !/Nicht gezählt/.test(s));
  s = t([5, 5, 5, 5], [40, 21, 14, 7]); ok(!/aus 8 Wochen/.test(s)); const x = [...a.w.document.querySelectorAll('#fx-ek svg text')].map(e => e.textContent); ok(x.includes('03.10.') && x.includes('heute'), 'Achse beginnt bei der ersten Fahrt: ' + x); a.noErrors();
});

test('Aerobe Effizienz: dieselben Fahrten, 2 gegen 2 bei 4 Fahrten, Änderung aus den gezeigten Werten, vier Sätze in fester Reihenfolge, kein Erholungsrat', async () => {
  const a = await awApp(), R = (L, x = {}) => { a.$('S.hist = []'); L.forEach(([vor, np, hr], i) => awFahrt(a, 'f' + i, vor, {np, hrAvg:hr, vi:1.04, ef:Math.round(np / hr * 100) / 100, dec:4, ...x})); return awSeite(a, 'pef').split('Aerobe Effizienz').pop(); };
  let s = R([[40, 179, 130], [33, 182, 131], [27, 184, 132], [20, 181, 133], [9, 177, 133], [6, 178, 136], [3, 176, 131]]); ok(s.includes('−4,3 %') && s.includes('Von 1,39 auf 1,33 Watt pro Herzschlag: deine ersten 3 gegen deine letzten 3 gleichmäßigen Fahrten vom 03.10. bis 09.11.'), s); ok(/Kaum verändert/.test(s)); ok(awZeile(a, 'pef').includes('−4,3 % Watt pro Herzschlag'), 'Zeile mit derselben Zahl'); a.page('pef'); s = ekAn(a, 'wieB'); ok(/\(1,38 \+ 1,39 \+ 1,39\) ÷ 3 = 1,39/.test(s) && /1,33 ÷ 1,39 − 1 = −4,3 %/.test(s), s); s = ekAn(a, 'alle'); ok(/176 ÷ 131/.test(s) && /Alle 7 Fahrten/.test(s));
  s = R([[40, 180, 130], [30, 180, 130], [10, 180, 130], [5, 180, 130]]); ok(/ersten 2 gegen deine letzten 2/.test(s) && !/ersten 3/.test(s), s); s = R([[30, 180, 130], [20, 180, 130], [10, 180, 130]]); ok(/mindestens 4 gleichmäßige Fahrten.*bisher 3/.test(s) && /Alle 3 Fahrten/.test(s), s);
  const v = (np2, hr2) => R([[40, 180, 130], [30, 180, 130], [10, np2, hr2], [5, np2, hr2]]); ok(/auch mit weniger Watt/.test(v(160, 130))); ok(/auch mit mehr Watt/.test(v(200, 130))); s = v(180, 140); ok(/dein Puls zuletzt höher\. Mögliche Gründe/.test(s) && !/Achte auf Erholung/.test(s), s); ok(/kein Beweis/.test(v(180, 120)));
  /* Intervallfahrt zählt auch hier nicht; gerundete Watt: ≈ statt einer Rechnung, die nicht aufgeht */
  R([[40, 180, 130], [30, 180, 130], [20, 250, 130], [10, 180, 130], [5, 180, 130]]); a.$("S.hist.find(r => r.id === 'f2').hb = '600,600'; save()"); s = awSeite(a, 'pef'); ok(/Alle 4 Fahrten/.test(s) && !/1,92/.test(s), s); a.$("S.hist.find(r => r.id === 'f0').ef = 1.39; save()"); a.page('pef'); ok(/≈ 1,39/.test(ekAn(a, 'alle')) && /ungerundeten Watt/.test(a.voll())); a.noErrors();
});

test('Aufklappen übersteht render und den Weg ins Logbuch und zurück, Fokus bleibt; Spur wird einmal geladen, kein Dauer-Neuzeichnen; neu geöffnet ist alles zu', async () => {
  const a = await awApp(), D = a.w.document; ekAbc(a, true); await a.tick(150); a.$("['A', 'B', 'C'].forEach(id => trkPut(id, trkC[id]))"); await a.tick(150); a.$("['A', 'B', 'C'].forEach(id => delete trkC[id]); window.__n = 0; const f = render; render = function(){ __n++; return f.apply(this, arguments); }");
  a.page('pef'); ok(/Strecke wird geladen/.test(a.voll())); ok(!/Bei \d von/.test(a.voll()), 'beim Laden noch keine Zählung'); await a.tick(400); const n = a.$('__n'); ok(n <= 6, 'Neuaufbauten: ' + n); await a.tick(300); eq(a.$('__n'), n, 'keine Schleife'); ok(/Bei 2 von 3 Fahrten/.test(a.voll()) && !/wird geladen/.test(a.voll()));
  const b = D.getElementById('ek-r-A'); b.focus(); b.click(); a.$('render()'); eq(D.activeElement.id, 'ek-r-A', 'Fokus'); eq(D.getElementById('ek-r-A').getAttribute('aria-expanded'), 'true'); eq(D.getElementById('ek-r-A-i').hidden, false);
  [...D.querySelectorAll('.ek-l')].find(x => /Logbuch/.test(x.textContent)).click(); eq([a.$('pg'), a.$('lbSel')], ['lb-ride', 'A']); ok(/Fahrt A/.test(a.voll())); ok(/Effizienz und Entkopplung/.test(D.querySelector('#app button[onclick="goBack()"]').textContent), 'zurück zur Seite'); a.f.style.width = '375px'; await a.tick(30); ok(D.documentElement.scrollWidth <= 375, 'Fahrt-Seite nicht verschiebbar');
  a.$('goBack()'); eq(a.$('pg'), 'pef'); eq(D.getElementById('ek-r-A').getAttribute('aria-expanded'), 'true', 'noch offen'); a.$('goBack()'); eq(a.$('pg'), 'sperf'); a.page('pef'); eq(D.querySelectorAll('#app [aria-expanded=true]').length, 0, 'neu geöffnet: alles zu'); a.noErrors();
});

test('375 pt, DE und EN: nichts läuft über, auch mit langem Namen und negativen Werten; Tippflächen 44 pt, Titel bricht nach „und“; Englisch vollständig', async () => {
  const a = await awApp(), D = a.w.document; a.f.style.width = '375px'; await a.tick(30);
  const lang = 'Donaudampfschifffahrtsgesellschaftsrundfahrt-mit-Umweg-über-Oberammergau'; [[40, 171, 185, 128, 118], [33, 180, 178, 130, 131], [20, 371, 339, 128, 138], [14, 171, 159, 128, 138], [10, 168, 185, 129, 119], [7, 175, 151, 131, 130]].forEach(([vor, w1, w2, h1, h2], i) => ekEin(a, ekRoh({vor, W:ekHalbF(7200, w1, w2), H:ekHalbF(7200, h1, h2), name:i % 2 ? lang : 'Runde <b>x</b>'}), {alt:i % 2 === 0, id:'n' + i}));
  a.$('S.man[0].in = 1'); awFahrt(a, 'w', 9, {n:lang}); awFahrt(a, 'k', 9, {sec:1800});
  for (const en of [false, true]) { if (en) await a.en(); a.w.__iMiss = new Map(); a.page('pef'); const pruef = was => { ok(D.documentElement.scrollWidth <= 375, was + ': Seite verschiebbar ' + D.documentElement.scrollWidth); D.querySelectorAll('#fx-ek *, #fx-ekef *').forEach(e => { if (e.closest('svg') || e.closest('.sr-only')) return; const r = e.getBoundingClientRect(); ok(r.right <= 360, `${was}: ${e.tagName} „${e.textContent.slice(0, 30)}“ bis ${r.right}`); }); D.querySelectorAll('#fx-ek svg text, #fx-ekef svg text').forEach(e => { const r = e.getBoundingClientRect(), s = e.closest('svg').getBoundingClientRect(); ok(r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 2 && r.bottom <= s.bottom + 2, `${was}: Diagrammtext „${e.textContent}“`); }); D.querySelectorAll('#fx-ek button, #fx-ekef button').forEach(b => ok(b.getBoundingClientRect().height >= 44, was + ': ' + b.textContent.slice(0, 30))); };
    pruef('zu'); let h = D.querySelector('#app h1'), z = [...h.querySelectorAll('span')][0].getClientRects(); eq(hsTTx(h).replace(/\s+/g, ''), en ? 'Efficiency&decoupling' : 'EffizienzundEntkopplung'); near(h.getBoundingClientRect().height / parseFloat(a.w.getComputedStyle(h.querySelector('span')).lineHeight), 2, .4, 'zwei Zeilen'); void z;
    ['frueh', 'weg', 'wieA', 'alle', 'wieB', 'r-n0', 'r-n1', 'r-n2', 'r-n3', 'r-n4', 'r-n5'].forEach(k => D.getElementById('ek-' + k).click()); await a.tick(60); a.$('render()'); pruef('offen'); eq(ekRechne(a.voll().replace(/\s+/g, ' ')), 6, 'alle Rechnungen gehen auf'); ok(!D.querySelector('#fx-ek b > x, .ek-n b'), 'Name maskiert');
    if (en) { eq([...a.w.__iMiss.keys()], [], 'fehlende Übersetzungen'); const t = a.voll(); ok(!/Hälfte|Fahrt(en)? |Schnitt|Puls |Watt −/.test(t.replaceAll(lang, '')), (t.match(/.{30}(Hälfte|Fahrten |Schnitt|Puls ).{20}/) || [''])[0]); ok(!/\d,\d %/.test(t), 'englische Zahlen'); } }
  a.noErrors();
});

test('Hinweis „ekweg“: nur mit zählender Fahrt, öffnet die Seite mit Fokus auf der ersten Fahrt; Suche findet ihn', async () => {
  const a = await awApp(), D = a.w.document, da = () => a.$("dykList().some(t => t[0] === 'ekweg')"); a.$('S.hist = []; S.man = []; save()'); eq(da(), false, 'ohne Fahrt'); awEk(a, [5], [7]); a.$("S.hist[0].hb = '600,600'"); eq(da(), false, 'nur Intervalle'); awEk(a, [5, 6, 7], [21, 14, 7]); eq(da(), true);
  const st = a.$('JSON.stringify([S.plan, S.p])'); a.w.dykRun('ekDyk()'); await a.tick(400); eq(a.$('pg'), 'pef'); eq(D.activeElement.id, 'ek-r-e2', 'Fokus auf der ersten Fahrt'); eq(a.$('JSON.stringify([S.plan, S.p])'), st, 'nichts geändert'); a.$('goBack()'); eq(a.$('pg'), 'sperf');
  for (const q of ['Entkopplung', 'Effizienz', 'Hälften']) ok(a.$(`srFind('${q}').some(h => h.k === 'ekweg')`), q); await a.en(); ok(a.$("srFind('decoupling').some(h => h.k === 'ekweg')")); a.noErrors();
});
