/* F75: Analysen aus deinen Fahrten als Werte auf „Heute“ – pef Entkopplung, pdu Ermüdungsresistenz, psw Empfinden (Prüffälle: f75-fachregeln).
   Kachel, Listenzeile unter „FTP und Leistung“ und Auswertungsseite zeigen denselben Stand, auch nach jeder Änderung. Vorbelegung und Plan bleiben unberührt.
   Heute ist Donnerstag, 12.11.2026 (aeThu), der Plan beginnt am Montag, 19.10.2026: heute läuft Woche 4, Woche 3 ist die letzte abgeschlossene.
   Nutzt aeApp (auto-entlastung.test.js) und hsT… (startseite.test.js). */
R.file = 'analyse-widgets';
const AW_KL = ['pef', 'pdu', {k:'psw', f:'z', g:1}];
const awWg = (a, w = AW_KL) => a.$(`hsSave({wg:${JSON.stringify(w)}})`);
async function awApp(o = {}){
  const a = await aeApp({on:false}); a.$(`Object.assign(S.p, {start:'2026-10-19', startDate:'2026-10-19', weight:89, exe:{}}, ${JSON.stringify(o)}); S.wk = 4; S.man = []; S.hist = []; S.arch = []; S.allOut = {}; save()`);
  eq(a.$('curWeek(S.p)'), 4, 'Ausgangslage: Woche 4 läuft'); awWg(a); return a;
}
/* Fahrten: vor = Tage vor heute. Alles in S.hist, damit auch 8 Wochen zurück etwas liegt */
const awFahrt = (a, id, vor, x, wo = 'hist') => a.$(`S.${wo}.push({id:${JSON.stringify(id)}, n:'Runde ${id}', day:iso(${-vor}), ts:iso(${-vor}) + 'T08:00:00.000Z', km:50, sec:5400, hm:300, ...${JSON.stringify(x)}}); save()`);
/* Effizienz: Werte ef nacheinander, Fahrten an den Tagen vor (älteste zuerst) */
const awEf = (a, werte, vor, dec) => { a.$('S.hist = []'); werte.forEach((ef, i) => awFahrt(a, 'e' + i, vor[i], {ef, ...(dec && dec[i] != null ? {dec:dec[i]} : {})})); };
/* Entkopplung: Werte dec nacheinander, wie awEf */
const awEk = (a, dec, vor) => awEf(a, dec.map(() => 2), vor, dec);
const AW_VOR7 = [49, 42, 35, 28, 21, 14, 7];
/* Empfinden: Woche w mit [[Tag, Minuten, Empfinden], …]; Empfinden 0 = gefahren, nicht bewertet. Zu jeder Einheit gehört die Fahrt des Tages */
const awWo = (a, w, L) => L.forEach(([i, m, rpe]) => a.$(`(() => { const day = wkDay(${w}, ${i}), id = 'w${w}t${i}'; S.hist.push({id, n:'Runde ' + id, day, ts:day + 'T08:00:00.000Z', km:30, sec:${m * 60}, hm:200});
  S.p.exe['${w}-${i}'] = {day, rid:id, lbl:'Runde', at:new Date(day + 'T12:00:00').getTime(), x:{t:'base', n:'Grundlage Z2', m:${m}, lo:56, hi:70}, sec:${m * 60}, tss:${m}, pct:100, verdict:'ok', facts:[], acts:[], ${rpe ? `rpe:${rpe}` : ''}}; save(); })()`));
const awGl = (a, w, rpe, m = 60) => awWo(a, w, [[0, m, rpe], [2, m, rpe]]); /* gleichmäßig bewertete Woche */
const awK = (a, k) => { const q = hsTR(a, k); return [q.zahl, q.zus]; };
const awSr = (a, k) => { hsTRinge(a); return hsTTx([...a.w.document.querySelectorAll(`#hg-wz .hg-k-${k} .sr-only`)].pop()); };
const awZeile = (a, k) => { a.page('sperf'); return hsTTx([...a.w.document.querySelectorAll('#app .mrow')].find(b => (b.getAttribute('onclick') || '').includes(`'${k}'`))); };
const awSeite = (a, k) => { a.page(k); return a.voll().replace(/\s+/g, ' '); };
const awBalk = w => [...w.querySelectorAll('svg rect')].map(r => ({h:+r.getAttribute('height'), y:+r.getAttribute('y'), pl:r.classList.contains('hs-gpl'), blass:r.classList.contains('hs-gbl2')}));

test('Entkopplung: Schnitt der letzten 3 gleichmäßigen Fahrten mit einer Nachkommastelle und echtem Minus; 2 Fahrten „unsicher“, darunter und zu lange her „–“ mit Grund', async () => {
  const a = await awApp(), k = () => awK(a, 'pef');
  awEk(a, [], []); eq(k(), ['–', '0 von 2 Fahrten'], 'keine Fahrt'); awEk(a, [5], [7]); eq(k(), ['–', '1 von 2 Fahrten']); awEk(a, [5], [40]); eq(k(), ['–', '1 von 2 Fahrten'], 'auch wenn sie alt ist');
  awEk(a, [1, 1, 12, 15.4, 17], [35, 28, 21, 14, 7]); eq(k(), ['14,8 %', 'Ø 3 Fahrten']); ok(/Sicherheit: mittel/.test(awSr(a, 'pef')), awSr(a, 'pef'));
  awEk(a, [4, 6], [14, 7]); eq(k(), ['5,0 %', 'unsicher']); ok(/Sicherheit: gering/.test(awSr(a, 'pef')), awSr(a, 'pef'));
  awEk(a, [-2, -1, -.6], [21, 14, 7]); eq(k()[0], '−1,2 %', 'negativ, nicht auf 0 gekappt'); awEk(a, [-.1, -.1, .1], [21, 14, 7]); eq(k()[0], '0,0 %', 'nie „−0,0“');
  awEk(a, [5, 5, 5], [42, 35, 28]); eq(k()[0], '5,0 %', 'vor genau 28 Tagen zählt noch'); awEk(a, [5, 5, 5], [43, 36, 29]); eq(k(), ['–', 'zu lange her']);
  /* Intervallfahrten, Hitze, kurze und zu alte Fahrten zählen nicht */
  const plus = x => { awEk(a, [4, 6], [21, 14]); awFahrt(a, 'x', 3, {ef:2, dec:20, ...x}); return k()[0]; }, bew = (t, feld = 'exe') => a.$(`S.p.${feld} = {'3-1':${feld === 'exe' ? '' : '['}{rid:'x', x:{t:'${t}'}, sec:5400}${feld === 'exe' ? '' : ']'}}; save()`);
  eq(plus({}), '10,0 %', 'Ausgangslage: freie Fahrt zählt'); eq(plus({hb:'600,600'}), '5,0 %', 'zwei harte Blöcke'); eq(plus({hb:'180'}), '10,0 %', 'ein Block'); eq(plus({tAvg:30}), '5,0 %', 'Hitze'); eq(plus({sec:3000}), '5,0 %', 'unter 60 Min.');
  bew('sst'); eq(plus({}), '5,0 %', 'Sweet Spot'); bew('long'); eq(plus({}), '10,0 %', 'Long Ride'); a.$(`S.p.exe = {'3-1':{rid:'g1', grp:['x', 'y'], x:{t:'sst'}, sec:5400}}; save()`); eq(plus({}), '5,0 %', 'Sweet Spot aus zwei Dateien'); a.$('S.p.exe = {}'); bew('vo2', 'exeP'); eq(plus({}), '5,0 %', 'Teilfahrt'); a.$('delete S.p.exeP');
  a.noErrors();
});

test('Entkopplung als Verlauf: Punkte nach Datum mit Strich zur Null, nie verbunden, ältere blass, Achse 0 bis 15 % und bei Bedarf weiter; 5-%-Marke und Dauer nur groß', async () => {
  const a = await awApp(), P = w => [...w.querySelectorAll('circle.hg-spd')].map(c => ({x:+c.getAttribute('cx'), y:+c.getAttribute('cy'), b:c.classList.contains('hs-ekb')})), nul = w => +w.querySelector('path.hs-gbl').getAttribute('d').match(/^M\S+ ([\d.]+)H/)[1], g = n => hsTGr(a, {k:'pef', f:'a', g:n});
  awEk(a, [3, 6, 5, 7.5], [55, 15, 5, 0]); let w = g(4), Q = P(w); eq(hsTZl(w), '6,2 %'); eq(Q.map(q => q.b), [true, false, false, false], 'die 3 Fahrten der Zahl kräftig'); eq(w.querySelectorAll('.hs-gl, .hg-spl').length, 0, 'keine Verbindungslinie'); eq(w.querySelectorAll('path.hs-eks').length, 4);
  const tag = (Q[3].x - Q[0].x) / 55; near((Q[1].x - Q[0].x) / tag, 40, .3, 'Abstand nach Tagen'); const e = (nul(w) - Q[1].y) / 6; near((nul(w) - Q[3].y) / e, 7.5, .1, 'maßstäblich ab 0'); near((nul(w) - 4) / e, 15, .2, 'Grundbereich bis 15 %');
  ok(/Ø letzte 3 Fahrten/.test(hsTTx(w)) && /Sicherheit: mittel/.test(hsTTx(w)) && /Dauer im Schnitt 1:30 Std\./.test(hsTTx(w)) && /5 %: Erfahrungswert, keine Grenze/.test(hsTTx(w)), hsTTx(w)); ok(w.querySelector('path.hs-ek5')); ok(!/gut|stabil|deutlich|steigt|sinkt|Ziel/i.test(hsTTx(w)), 'keine Wertung');
  w = g(2); eq(hsTZl(w), '6,2 %'); ok(!w.querySelector('path.hs-ek5') && !/Erfahrungswert|Dauer/.test(hsTTx(w)) && /Sicherheit: mittel/.test(hsTTx(w)), hsTTx(w)); eq([...w.querySelectorAll('svg text')].map(t => t.textContent)[0], '0', 'Null beschriftet');
  awEk(a, [-6, 22], [14, 7]); w = g(4); Q = P(w); ok(Q[0].y > nul(w) && Q[1].y >= 4 && Q[0].y < +w.querySelector('svg').getAttribute('viewBox').split(' ')[3] - 12, 'negativ unter der Null, nichts abgeschnitten: ' + JSON.stringify(Q));
  awEk(a, [4, 5, 6], [44, 37, 30]); w = g(4); eq(hsTZl(w), '–'); eq(P(w).map(q => q.b), [true, true, true], 'Punkte bleiben, alle blass'); ok(/zu lange her/.test(hsTTx(w)) && !/Sicherheit|Dauer/.test(hsTTx(w)), hsTTx(w));
  awEk(a, [5], [7]); w = g(4); ok(w.classList.contains('leer') && /1 von 2 Fahrten/.test(hsTTx(w)) && !P(w).length, hsTTx(w)); a.noErrors();
});

/* m5 frisch 400 W, lange Fahrt mit m5L; best = Fahrt „lang“ vor 5 Tagen */
const awDu = (a, m5L, n = 1, m5 = 400) => { a.$('S.hist = []; S.p.exe = {}; S.allOut = {}'); awFahrt(a, 'frisch', 20, {m5}); awFahrt(a, 'lang', 5, {m5:Math.max(m5L, 200), m5L, sec:14400}); for (let i = 1; i < n; i++) awFahrt(a, 'l' + i, 5 + i, {m5:200, m5L:150, sec:14400}); };
const awBew = (a, rpe, x) => a.$(`S.p.exe['3-5'] = {day:iso(-5), rid:'lang', at:Date.now(), x:${JSON.stringify(x || {t:'long', n:'Long Ride', m:240, lo:56, hi:70})}, sec:14400, tss:200, pct:100, verdict:'ok', facts:[], acts:[], rpe:${rpe}}; save()`);

test('Ermüdungsresistenz: 62 % ohne Beleg „evtl. nicht voll“, mit Beleg „nach 1.335 kJ“, wenige Fahrten „unsicher“, „frisch fehlt“ und „keine passende Fahrt“', async () => {
  const a = await awApp();
  eq(awK(a, 'pdu'), ['–', 'keine passende Fahrt'], 'ohne Fahrten'); awFahrt(a, 'x', 3, {m5:300}); eq(awK(a, 'pdu'), ['–', 'keine passende Fahrt'], 'nur frische Werte');
  awDu(a, 248, 3); eq(awK(a, 'pdu'), ['62 %', 'evtl. nicht voll'], '62 % ohne Beleg'); const D = a.$('fmt(iso(-5))'), sr = awSr(a, 'pdu'); ok(sr.includes('248 von 400 W') && sr.includes('nach 1.335 kJ') && sr.includes('Fahrt vom ' + D) && sr.includes('Sicherheit: gering') /* F77: ohne Hinweis auf volle Anstrengung nie „mittel“ */, 'Vorlesetext vollständig: ' + sr);
  awBew(a, 7); eq(awK(a, 'pdu')[1], 'evtl. nicht voll', 'Empfinden 7 ist kein Beleg'); awBew(a, 8); eq(awK(a, 'pdu')[1], 'nach 1.335 kJ', 'Empfinden 8'); awBew(a, 9); eq(awK(a, 'pdu'), ['62 %', 'nach 1.335 kJ'], 'Empfinden 9, n = 3');
  awBew(a, 3, {t:'race', n:'Rennen', m:240}); eq(awK(a, 'pdu')[1], 'nach 1.335 kJ', 'Rennen ist ein Beleg');
  awDu(a, 248, 1); eq(awK(a, 'pdu')[1], 'evtl. nicht voll', 'geht „unsicher“ vor'); a.$("S.allOut = {lang:1}; save()"); eq(awK(a, 'pdu')[1], 'unsicher', 'Vollgas markiert, aber nur eine Fahrt');
  awDu(a, 368, 1); eq(awK(a, 'pdu'), ['92 %', 'unsicher'], '92 %, n = 1'); awDu(a, 368, 2); eq(awK(a, 'pdu')[1], 'unsicher', 'n = 2'); awDu(a, 368, 3); eq(awK(a, 'pdu'), ['92 %', 'nach 1.335 kJ'], 'n = 3');
  awDu(a, 352, 3); eq(awK(a, 'pdu'), ['88 %', 'nach 1.335 kJ'], 'genau 88 %: keine Einschränkung'); awDu(a, 351, 3); eq(awK(a, 'pdu')[1], 'evtl. nicht voll', '87,75 %');
  awDu(a, 400, 3); eq(awK(a, 'pdu'), ['–', 'frisch fehlt'], 'nie scheinbar perfekte 100 %'); ok(!/100 %|Sehr gut/.test(awSeite(a, 'pdu').replace(/Wie wird das[\s\S]*/, '')), 'auch auf der Seite'); ok(/fehlt/.test(awZeile(a, 'pdu')) && !/100 %/.test(awZeile(a, 'pdu')), awZeile(a, 'pdu'));
  /* 42 Tage */
  awDu(a, 368, 1); a.$("S.hist.forEach(r => { if (r.id === 'lang') { r.day = iso(-43); r.ts = r.day + 'T08:00:00.000Z'; } }); save()"); eq(awK(a, 'pdu'), ['–', 'keine passende Fahrt'], 'nach 43 Tagen vorbei');
  a.noErrors();
});

test('Empfinden: nach Minuten gewichtet „4,0 von 10“, immer eine Nachkommastelle, laufende Woche nie Hauptzahl, Mindestdaten, 75 % lückenhaft und 83 % voll', async () => {
  const a = await awApp(), neu = () => a.$('S.hist = []; S.arch = []; S.p.exe = {}; save()');
  eq(awK(a, 'psw'), ['–', 'ab 2 Wochen'], 'ohne Bewertung'); awGl(a, 4, 5); awGl(a, 3, 5); eq(awK(a, 'psw'), ['–', 'ab 2 Wochen'], 'nur Woche 4 (läuft) und 3');
  neu(); awGl(a, 2, 5); awWo(a, 3, [[1, 270, 3], [4, 90, 7]]); awGl(a, 4, 9);
  let z = awK(a, 'psw'); eq(z[0], '4,0 von 10', '270 Min. mit 3, 90 Min. mit 7: gewichtet, Woche 3 statt der laufenden'); eq(z[1].replace(/\s/g, ''), 'Anstrengungletzte Woche'.replace(/\s/g, '')); ok(awSr(a, 'psw').includes('Durchschnitt nach Fahrzeit gewichtet') && !/4,0|letzte Woche/.test(awSr(a, 'psw')), 'nennt nichts doppelt: ' + awSr(a, 'psw')); ok(awSr(a, 'psw').includes('Sicherheit: mittel'));
  neu(); awGl(a, 2, 5); awGl(a, 3, 5); eq(awK(a, 'psw')[0], '5,0 von 10', 'nur Fünfen');
  /* Abdeckung: 6:00 gefahren */
  neu(); awGl(a, 2, 5); awWo(a, 3, [[1, 120, 5], [2, 150, 5], [4, 90, 0]]); eq(awK(a, 'psw'), ['5,0 von 10', 'lückenhaft'], '4:30 von 6:00 = 75 %'); ok(/Anstrengung, letzte Woche, Durchschnitt/.test(awSr(a, 'psw')), 'verdrängter Zusatz wird vorgelesen: ' + awSr(a, 'psw'));
  neu(); awGl(a, 2, 5); awWo(a, 3, [[1, 150, 5], [2, 150, 5], [4, 60, 0]]); ok(!/lückenhaft/.test(awK(a, 'psw')[1]), '5:00 von 6:00 = 83 %');
  neu(); awGl(a, 2, 5); awWo(a, 3, [[1, 120, 5], [2, 120, 5], [4, 60, 0]]); ok(!/lückenhaft/.test(awK(a, 'psw')[1]), 'genau 80 % ist nicht „unter 80 %“');
  /* Fahrt ohne geplante Einheit zählt in die gefahrene Zeit */
  neu(); awGl(a, 2, 5); awGl(a, 3, 5); a.$("S.hist.push({id:'zus', n:'Zusatz', day:wkDay(3, 5), ts:wkDay(3, 5) + 'T08:00:00.000Z', km:30, sec:3600}); save()"); eq(awK(a, 'psw')[1], 'lückenhaft', '120 von 180 Min.');
  /* letzte Woche ungültig (nur eine Bewertung) */
  neu(); awGl(a, 1, 4); awGl(a, 2, 5); awWo(a, 3, [[1, 60, 5]]); eq(awK(a, 'psw'), ['–', 'zu wenig bewertet']);
  /* nur eine gültige abgeschlossene Woche */
  neu(); awGl(a, 3, 5); awWo(a, 2, [[1, 60, 5]]); eq(awK(a, 'psw'), ['–', 'ab 2 Wochen']);
  ok(!/leicht|hart|locker|Belastung|Ziel/i.test(hsTTx(a.w.document.querySelector('#hg-wz .hg-k-psw'))), 'keine Wörter zum Durchschnitt'); a.noErrors();
});

test('Empfinden als Wochenbalken: feste Skala 0 bis 10, laufende Woche nur Umriss, lückenhafte blass, ungültige Woche beschriftete Lücke, höchstens 8 Wochen', async () => {
  const a = await awApp(), skala = w => { const L = [...w.querySelectorAll('path.hs-gbl')].map(p => +p.getAttribute('d').match(/^M\S+ ([\d.]+)H/)[1]); eq(L.length, 2, 'Grundlinie und Linie „10“'); return Math.abs(L[0] - L[1]); };
  [1, 2, 3].forEach(w => awGl(a, w, 4)); let w = hsTGr(a, {k:'psw', f:'b', g:4}), B = awBalk(w); eq(B.length, 3); B.forEach(b => near(b.h / skala(w), .4, .005, 'Balken 4,0 = 40 % der Skala, obwohl alle Wochen gleich sind'));
  eq(hsTZl(w), '4,0 von 10'); ok(/Anstrengung je Woche/.test(hsTTx(w)) && /1 = sehr leicht · 10 = maximal/.test(hsTTx(w)) && /letzte Woche/.test(hsTTx(w)) && /Sicherheit: mittel/.test(hsTTx(w)), hsTTx(w)); ok(!/Ziel/.test(hsTTx(w)), 'kein Ziel');
  w = hsTGr(a, {k:'psw', f:'b', g:2}); eq(hsTZl(w), '4,0 von 10'); ok(/Anstrengung/.test(hsTTx(w)) && /Sicherheit: mittel/.test(hsTTx(w))); eq(awBalk(w).length, 3);
  /* Woche 1 hoch, 2 ungültig, 3 lückenhaft, 4 läuft */
  a.$('S.hist = []; S.p.exe = {}'); awGl(a, 1, 10); awWo(a, 2, [[1, 60, 5]]); awWo(a, 3, [[1, 60, 4], [2, 60, 4], [4, 120, 0]]); awGl(a, 4, 8);
  w = hsTGr(a, {k:'psw', f:'b', g:4}); eq(hsTZl(w), '4,0 von 10', 'Zahl von Woche 3, nie die laufende (8,0)') ; B = awBalk(w); eq(B.map(b => [b.pl, b.blass]), [[false, false], [false, true], [true, false]], 'voll, blass, Umriss; Woche 2 ohne Balken');
  near(B[0].h / skala(w), 1, .005, '10 = ganze Skala'); near(B[1].h / skala(w), .4, .005, 'unverändert 40 % neben einer 10'); ok(/lückenhaft/.test(hsTTx(w)) && /läuft noch/.test(hsTTx(w)), hsTTx(w)); eq([...w.querySelectorAll('svg text')].map(t => t.textContent).filter(t => /^W/.test(t)), ['W1', 'W2', 'W3', 'W4'], 'auch die Lücke ist beschriftet');
  ok(a.w.getComputedStyle(w.querySelector('rect.hs-gpl')).fill === 'none', 'Umriss ohne Füllung');
  /* letzte Woche ungültig: Balken bleiben, Zahl „–“ */
  a.$('S.hist = []; S.p.exe = {}'); awGl(a, 1, 4); awGl(a, 2, 5); w = hsTGr(a, {k:'psw', f:'b', g:4}); eq(hsTZl(w), '–'); ok(/zu wenig bewertet/.test(hsTTx(w))); eq(awBalk(w).length, 2);
  a.$('S.hist = []; S.p.exe = {}'); awGl(a, 3, 4); awGl(a, 4, 4); w = hsTGr(a, {k:'psw', f:'b', g:4}); ok(w.classList.contains('leer') && /ab 2 Wochen/.test(hsTTx(w)) && !awBalk(w).length, hsTTx(w));
  /* 12 Wochen Plan: nur die letzten 8 samt laufender; gültige Wochen davor reichen nicht */
  a.$("S.p.start = '2026-08-24'; S.p.startDate = '2026-08-24'; S.wk = 12; S.hist = []; S.p.exe = {}"); eq(a.$('curWeek(S.p)'), 12); for (let k = 1; k <= 11; k++) awGl(a, k, 4); w = hsTGr(a, {k:'psw', f:'b', g:4}); eq(awBalk(w).length, 7, 'Wochen 5 bis 11, 12 noch ohne Angabe');
  a.$("S.hist = []; S.p.exe = {}"); [1, 2, 3, 11].forEach(k => awGl(a, k, 4)); w = hsTGr(a, {k:'psw', f:'b', g:4}); ok(/ab 2 Wochen/.test(hsTTx(w)), 'alte Wochen zählen nicht: ' + hsTTx(w));
  a.noErrors();
});

test('Kachel = Listenzeile = Seite: nach geändertem Empfinden, Gewicht ohne passende Fahrt, Sprachwechsel, gelöschter und dafür neuer Fahrt', async () => {
  const a = await awApp(); awEf(a, [2, 2, 2, 1.5, 1.916, 1.916, 1.916], AW_VOR7, [1, 1, 1, 1, 12, 15.4, 17]);
  const pef = (soll, ef = '−4,0') => { eq(awK(a, 'pef')[0], soll + ' %', 'Kachel'); ok(awZeile(a, 'pef').includes(`Entkopplung ${soll} % · ${ef} % Watt pro Herzschlag`), 'Zeile: ' + awZeile(a, 'pef')); /* F76: eigene Seite, Zahl und Schnitt */ const s = awSeite(a, 'pef').replace(/\u00a0/g, ' '); ok(s.replace(/% ?So/g, '% So').includes(soll + ' % So viel mehr Puls') && s.includes(`÷ 3 = ${soll} %`) && s.replace(/% ?Von/g, '% Von').includes(ef + ' % Von '), 'Seite: ' + s.slice(0, 400)); }; pef('14,8');
  awEk(a, [4, 6, 8], [21, 14, 7]); ok(/6,0 % ?So viel mehr Puls/.test(awSeite(a, 'pef')), 'Zahl auch bei weniger als 4 Fahrten'); ok(/Entkopplung 6,0 %/.test(awZeile(a, 'pef')) && !/Watt pro/.test(awZeile(a, 'pef')), awZeile(a, 'pef')); for (const [d, t] of [[-5.1, /zweiten Hälfte niedriger/], [-5, /So viel weniger Puls(?!.*zweiten Hälfte niedriger)/], [5, /So viel mehr Puls/], [10.1, /So viel mehr Puls/]] /* F76: keine Stufen mehr, 5 % ist keine Grenze (f76-fachregeln, Abschnitt e) */) { awEk(a, [d, d, d], [21, 14, 7]); ok(t.test(awSeite(a, 'pef')), d + ' %: ' + t); }
  { const z = v => { awEk(a, v.map(() => 5), v); return awZeile(a, 'pef'); }; let t = z([44, 37, 30]); ok(/Letzte gleichmäßige Fahrt mehr als 28 Tage her/.test(t) && !/Braucht/.test(t), t); t = z([51, 44, 37, 30]); ok(/mehr als 28 Tage her · .*Watt pro Herzschlag/.test(t), t); ok(/Braucht 2 gleichmäßige/.test(z([30])), 'eine alte Fahrt: zu wenige'); }
  awEf(a, [2, 2, 2, 1.5, 1.916, 1.916, 1.916], AW_VOR7, [1, 1, 1, 1, 12, 15.4, 17]);
  /* Empfinden */
  awGl(a, 2, 5); awWo(a, 3, [[1, 270, 3], [4, 90, 7]]); const psw = (soll) => { eq(awK(a, 'psw')[0], soll + ' von 10', 'Kachel'); eq(hsTZl(hsTGr(a, {k:'psw', f:'b', g:4})), soll + ' von 10', 'groß'); awWg(a); ok(awZeile(a, 'psw').includes(`Zuletzt ${soll} von 10 · 2 Wochen mit Angaben`), awZeile(a, 'psw')); ok(awSeite(a, 'psw').includes(`Letzte Woche im Schnitt ${soll} von 10, längere Fahrten zählen mehr.`), 'Satz auf der Seite'); }; psw('4,0');
  a.w.exeFeel(3, 1, 'rpe', 5); psw('5,5'); a.w.exeFeel(3, 1, 'rpe', 3); psw('4,0');
  /* „lückenhaft“ steht auch auf der Seite; nach dem Löschen der unbewerteten Fahrt nicht mehr, obwohl das Archiv sie behält */
  a.$("(() => { const day = wkDay(3, 5); S.man.push({id:'loesch', n:'Runde', day, ts:day + 'T08:00:00.000Z', km:60, sec:7200}); S.arch.push({id:'loesch', n:'Runde', d:day, ts:day + 'T08:00:00.000Z', km:60, sec:7200}); save(); })()"); eq(awK(a, 'psw'), ['4,0 von 10', 'lückenhaft'], '360 von 480 Min.'); ok(/lückenhaft/.test(awSeite(a, 'psw')), 'Seite');
  a.w.delMan('loesch'); ok(!/lückenhaft/.test(awK(a, 'psw')[1]), 'nach dem Löschen: ' + awK(a, 'psw')[1]); ok(!/lückenhaft/.test(awSeite(a, 'psw')), 'Seite ebenso'); psw('4,0');
  /* gelöschte und dafür neue Fahrt: gleiche Anzahl, andere Werte */
  a.$("S.man = S.hist.filter(r => r.id === 'e6'); S.hist = S.hist.filter(r => r.id !== 'e6'); save()"); pef('14,8'); a.$('navGo(null)'); /* gelöscht und ersetzt, ohne dass die Seite dazwischen neu rechnet */ a.w.delMan('e6'); awFahrt(a, 'neu', 6, {ef:2.5, dec:2.6}, 'man'); pef('10,0', '+5,5') /* 2,11 gegen 2,00, aus den gezeigten Werten */;
  /* Ermüdungsresistenz mit Fahrt */
  awDu(a, 368, 3); const pdu = (soll, kj) => { eq(awK(a, 'pdu')[0], soll + ' %'); eq(awK(a, 'pdu')[1], `nach ${kj} kJ`);  ok(awZeile(a, 'pdu').includes(`${soll} % der 5-Min.-Leistung nach ${kj} kJ`), awZeile(a, 'pdu')); const s = awSeite(a, 'pdu'); ok(s.includes(`nach ${kj} kJ noch gefahren`) && s.includes(soll + ' %'), 'Seite'); }; pdu('92', '1.335');
  a.$('S.p.weight = 80; save()'); pdu('92', '1.200') /* ohne kj und kjkg gilt das heutige Gewicht */; a.w.delMan('gibtsnicht');
  /* Gewicht geändert, keine passende lange Fahrt: der Hinweis nennt die neue Arbeit */
  a.$("S.hist = S.hist.filter(r => !r.m5L); save()"); eq(awK(a, 'pdu'), ['–', 'keine passende Fahrt']); ok(/etwa 1\.200 kJ/.test(awSeite(a, 'pdu')), 'Seite mit 80 kg'); a.$('S.p.weight = 70; save()'); ok(/etwa 1\.050 kJ/.test(awSeite(a, 'pdu')), 'Seite mit 70 kg'); ok(/Braucht eine lange Fahrt/.test(awZeile(a, 'pdu')));
  a.noErrors();
});

test('Kachel = Zeile = Seite: einzige Bewertung einer Woche geändert wirkt auf Beleg und FTP-Schätzung', async () => {
  const a = await awApp(); awDu(a, 248, 3); awBew(a, 5); a.$("S.hist.forEach(r => { if (r.id === 'lang') r.m20 = 240; }); save()"); eq(a.$('srpeWeeks().length'), 0, 'eine Bewertung: keine gültige Woche');
  eq(awK(a, 'pdu')[1], 'evtl. nicht voll'); ok(/evtl\. nicht voll gefahren/.test(awZeile(a, 'pdu')), awZeile(a, 'pdu')); ok(/Wahrscheinlich bist du dort nicht voll gefahren/.test(awSeite(a, 'pdu')) && !/Potenzial/.test(awSeite(a, 'pdu')), 'Seite wertet nicht'); a.page('sperf'); ok(!/Belegt durch: ?Empfinden/.test(a.voll().replace(/\s+/g, ' ')), 'FTP unbelegt');
  a.w.exeFeel(3, 5, 'rpe', 9); eq(awK(a, 'pdu')[1], 'nach 1.335 kJ', 'Beleg da'); ok(!/evtl\. nicht voll/.test(awZeile(a, 'pdu')), awZeile(a, 'pdu')); ok(!/Wahrscheinlich bist du dort nicht voll gefahren/.test(awSeite(a, 'pdu')), 'Seite neu gerechnet');
  a.page('sperf'); ok(/Belegt durch: ?Empfinden 9\/10/.test(a.voll().replace(/\s+/g, ' ')), 'FTP-Schätzung sofort belegt'); eq(a.$('ppParts().ftpSug'), a.$("perfPage('parts').ftpSug"));
  a.w.exeFeel(3, 5, 'rpe', 5); eq(awK(a, 'pdu')[1], 'evtl. nicht voll', 'zurückgenommen'); ok(/Wahrscheinlich bist du dort nicht voll gefahren/.test(awSeite(a, 'pdu')));
  a.noErrors();
});

test('Englisch: Zahlen, Einheiten und Gründe übersetzt, Sprachwechsel wirkt sofort auf Kachel, Zeile und Seite, auch zurück', async () => {
  const a = await awApp(), DE = /Fahrt|Woche|Empfinden|Anstrengung|Ermüdung|Entkopplung|unsicher|gleich|lücken|bewertet|voll\b|Sicherheit|frisch|läuft|letzte|von \d/; awEf(a, [2, 2, 2, 1.5, 1.916, 1.916, 1.916], AW_VOR7, [5, 5, 5, 5, 5, 5, 5]) /* F76: ohne Entkopplung zählt eine Fahrt auch für die Effizienz nicht */; awFahrt(a, 'frisch', 20, {m5:400}); [1, 2, 3].forEach(i => awFahrt(a, 'l' + i, 2 + i, {m5:200, m5L:367 + i % 2, sec:14400}));
  awGl(a, 2, 5); awWo(a, 3, [[1, 270, 3], [4, 90, 7]]); a.$("S.hist = S.hist.filter(r => !/^l/.test(r.id) || r.day < wkDay(3, 0) || r.day > wkDay(3, 6)); ['l1', 'l2', 'l3'].forEach((id, i) => { S.hist = S.hist.filter(r => r.id !== id); const day = iso(-25 - i); S.hist.push({id, n:'Runde', day, ts:day + 'T09:00:00.000Z', sec:14400, m5:200, m5L:368 - i}); }); save()");
  eq(awK(a, 'psw')[0], '4,0 von 10'); ok(/4,0 von 10/.test(awSeite(a, 'psw')), 'deutsch vorher gerechnet'); await a.en();
  eq(awK(a, 'pef'), ['5.0 %', 'avg. of 3 rides']); eq(awK(a, 'pdu'), ['92 %', 'after 1,335 kJ']); eq(awK(a, 'psw')[0], '4.0 of 10');
  hsTRinge(a); eq(['pef', 'pdu', 'psw'].map(k => hsTR(a, k).nm), ['Decoupling', 'Durability', 'Effort']);
  const pruef = t => ok(!DE.test(t), 'deutscher Rest: ' + t); ['pef', 'pdu', 'psw'].forEach(k => { hsTRinge(a); pruef(hsTTx(a.w.document.querySelector('#hg-wz .hg-k-' + k))); });
  ok(/Latest 4\.0 of 10/.test(awZeile(a, 'psw')), awZeile(a, 'psw')); ok(/average: ?4\.0 of 10/.test(awSeite(a, 'psw')) && !/4,0/.test(awSeite(a, 'psw')), 'Seite mit englischem Zahlformat'); ok(/Decoupling 5\.0 ?% · −4\.0% watts per heartbeat/.test(awZeile(a, 'pef')), awZeile(a, 'pef')); pruef(awZeile(a, 'pdu'));
  for (const o of [{k:'pef', f:'a', g:4}, {k:'pef', f:'a', g:2}, {k:'psw', f:'b', g:4}, {k:'psw', f:'b', g:2}]) pruef(hsTTx(hsTGr(a, o))); awWg(a);
  /* Gründe und Einschränkungen */
  const grund = (k, soll) => { eq(awK(a, k)[1], soll); pruef(hsTTx(a.w.document.querySelector('#hg-wz .hg-k-' + k))); };
  awEk(a, [5], [7]); grund('pef', '1 of 2 rides'); awEk(a, [5, 5], [14, 7]); grund('pef', 'uncertain'); awEk(a, [5, 5, 5], [44, 37, 30]); grund('pef', 'too long ago');
  grund('pdu', 'no suitable ride'); awDu(a, 248, 3); grund('pdu', 'maybe not max'); awDu(a, 400, 3); grund('pdu', 'no fresh value'); grund('psw', 'needs 2 weeks');
  awGl(a, 1, 4); awGl(a, 2, 4); grund('psw', 'too few ratings'); awWo(a, 3, [[1, 60, 4], [2, 60, 4], [4, 90, 0]]); grund('psw', 'incomplete');
  ok(/4\.0 of 10/.test(awSeite(a, 'psw')), 'Seite auf Englisch gerechnet'); a.w.setLang('de'); eq(awK(a, 'psw'), ['4,0 von 10', 'lückenhaft'], 'zurück auf Deutsch'); ok(/Schnitt 4,0 von 10/.test(awSeite(a, 'psw')), 'Seite wieder deutsch'); a.noErrors();
});

test('Empfinden nach dem Planende: bis Tag 7 noch die letzte Planwoche, ab Tag 8 „–“ mit „zu lange her“, Satz auf der Seite entfällt', async () => {
  const v = await aeApp({on:false}), N = v.$('phases(S.p).slice(-1)[0].to'), ende = v.$(`wkDay(${N}, 6)`); eq(ende, '2027-04-25', 'Planende Sonntag'); awWg(v);
  v.$('S.hist = []; S.man = []; S.arch = []; S.p.exe = {}'); awGl(v, N - 2, 5); awGl(v, N - 1, 6); awGl(v, N, 4); const st = v.store(); v.noErrors();
  const lauf = async (now, soll) => { const a = await boot({now, store:st}); eq(a.$('S.wk'), N, 'letzte Planwoche'); eq(awK(a, 'psw').map(t => t.replace(/\s/g, '')), soll.map(t => t.replace(/\s/g, ''))); return a; };
  let a = await lauf(at(2027, 4, 25, 23, 55), ['6,0 von 10', 'Anstrengungletzte Woche']); a.noErrors(); /* Sonntag: läuft noch, Vorwoche */
  a = await lauf(at(2027, 4, 26, 0, 5), ['4,0 von 10', 'Anstrengungletzte Woche']); a.noErrors(); /* Tag 1 */
  a = await lauf(at(2027, 5, 2, 23, 55), ['4,0 von 10', 'Anstrengungletzte Woche']); ok(/Letzte Woche im Schnitt 4,0 von 10/.test(awSeite(a, 'psw')), 'Tag 7: Satz da'); a.noErrors();
  a = await lauf(at(2027, 5, 3, 0, 5), ['–', 'zu lange her']); ok(!/Letzte Woche im Schnitt/.test(awSeite(a, 'psw')), 'Tag 8: Satz weg'); ok(/3 Wochen mit Angaben/.test(awZeile(a, 'psw')) && !/Zuletzt/.test(awZeile(a, 'psw')), awZeile(a, 'psw'));
  const w = hsTGr(a, {k:'psw', f:'b', g:4}); eq(hsTZl(w), '–'); ok(/zu lange her/.test(hsTTx(w)) && !/letzte Woche/.test(hsTTx(w)), hsTTx(w)); eq(awBalk(w).map(b => b.pl), [false, false, false], 'Balken bleiben, keine Woche läuft mehr'); a.noErrors();
});

test('Startseite rechnet die drei Auswertungen nur, wenn sie gewählt sind, und nie die ganze Leistungsanalyse', async () => {
  const a = await awApp(); awEf(a, [2, 2, 2, 2], [28, 21, 14, 7]); awGl(a, 2, 4); awGl(a, 3, 4);
  a.$("window.__z = {}; ['ekFahrten', 'durab', 'srpeWeeks', 'perfPage', 'ppParts'].forEach(n => { const f = window[n]; __z[n] = 0; window[n] = function(){ __z[n]++; return f.apply(this, arguments); }; })"); const zaehl = w => { a.$(`hsSave({wg:${JSON.stringify(w)}}); for (const k in __z) __z[k] = 0`); a.$('hsEdit = false; navGo(null)'); return a.$('JSON.parse(JSON.stringify(__z))'); };
  a.page('sperf'); ok(a.$('__z.perfPage') > 0 || a.$('__z.ppParts') > 0, 'der Zähler greift wirklich');
  eq(zaehl(['wo', 'tsb', 'ctl', 'ev']), {ekFahrten:0, durab:0, srpeWeeks:0, perfPage:0, ppParts:0}, 'keine gewählt');
  let z = zaehl(['pef', 'wo']); ok(z.ekFahrten >= 1); eq([z.durab, z.srpeWeeks, z.perfPage, z.ppParts], [0, 0, 0, 0], 'nur Effizienz'); z = zaehl(['pdu', 'wo']); ok(z.durab >= 1); eq([z.ekFahrten, z.srpeWeeks, z.perfPage, z.ppParts], [0, 0, 0, 0], 'nur Ermüdungsresistenz');
  z = zaehl(['psw', 'wo']); ok(z.srpeWeeks >= 1); eq([z.ekFahrten, z.durab, z.perfPage, z.ppParts], [0, 0, 0, 0], 'nur Empfinden'); z = zaehl(AW_KL); eq([z.perfPage, z.ppParts], [0, 0], 'alle drei: perfPage nie'); a.noErrors();
});

test('Vorbelegung unverändert, Anordnung alt und neu, Neustart, Sicherung hin und zurück, unbekannte Kennung fällt weg, Zurücksetzen', async () => {
  const a = await aeApp({on:false}); eq(hsTRinge(a).map(q => q.k), ['wo', 'tsb', 'ctl', 'ev'], 'ohne Uhr'); htSetz(a); a.$('S.hg.d[iso(0)].bw = 81; save()'); eq(hsTRinge(a).map(q => q.k), ['sl', 'hv', 'rh', 'bb'], 'mit Uhr');
  hsTEdit(a); for (let i = 0; i < 8; i++) await hsTKlick(a, 'hs-add'); const h = a.$('hsWgL()'); eq(h.length, 12); ok(!h.some(k => ['pef', 'pdu', 'psw'].includes(k)), '„Platz hinzufügen“ wählt sie nie von selbst: ' + h);
  /* alte Anordnung bleibt, Kennungen dieser und einer späteren Version */
  a.$("S.hs = {ord:[], aus:[], wg:['wo', 'ftp']}; save()"); eq(hsTRinge(a).map(q => q.k), ['wo', 'ftp'], 'alte Anordnung');
  a.$("S.hs = {ord:[], aus:[], wg:['pef', 'pzz', {k:'pneu', f:'a', g:4}, 'psw', {k:'pdu', f:'a', g:4}, {k:'pef', f:'a', g:3}]}; save()"); eq(a.$('hsWgO().map(o => o.k + o.f + o.g)'), ['pefz1', 'pswb2', 'pduz1', 'pefa2'], 'unbekannte Werte fallen weg, unerlaubte Form und Größe auf den Standard'); a.w.hsWgDar(0, 'r', 1);  eq(a.$('hsWgO()[0].f'), 'z', 'kein Ring');
  const W = ['pef', {k:'pef', f:'a', g:4}, 'pdu', {k:'psw', f:'b', g:4}, {k:'psw', f:'z', g:1}]; awEf(a, [2, 2, 2, 1.9], [28, 21, 14, 7]); awWg(a, W); const hs0 = a.$('JSON.stringify(S.hs)'), html = hsTWzHtml(a), O = a.$('hsWgO().map(o => o.k + o.f + o.g)'); eq(O, ['pefz1', 'pefa4', 'pduz1', 'pswb4', 'pswz1']);
  const f = await hsTSicher(a); const st = a.store(); a.noErrors(); const b = await boot({now:aeThu, store:st}); eq(b.$('hsWgO().map(o => o.k + o.f + o.g)'), O, 'Neustart'); eq(hsTWzHtml(b), html); b.noErrors();
  const c = await hsTLaden(f, f.txt); eq(c.$('JSON.stringify(S.hs)'), hs0, 'Sicherung'); eq(hsTWzHtml(c), html, 'gleiche Anzeige'); c.noErrors();
  const alt = JSON.parse(f.txt); alt.state.hs = {ord:[], aus:[], wg:['sl', 'hv']}; const d = await hsTLaden(f, JSON.stringify(alt)); eq(d.$('hsWgL()'), ['sl', 'hv'], 'alte Sicherung unverändert');
  awWg(d, W); hsTEdit(d); await hsTKlick(d, 'hs-reset'); ok(!d.$('hsWgL()').some(k => /^p/.test(k)), 'Zurücksetzen: Vorbelegung ohne die drei'); d.noErrors();
});

test('Altdaten und Nutzer ohne Leistungsmesser: Gründe statt Zahlen, Empfinden geht trotzdem; ohne Bewertungen und Fahrten kein Fehler', async () => {
  const a = await awApp(); awGl(a, 2, 6); awGl(a, 3, 5); eq(awK(a, 'pef'), ['–', '0 von 2 Fahrten']); eq(awK(a, 'pdu'), ['–', 'keine passende Fahrt']); eq(awK(a, 'psw')[0], '5,0 von 10', 'Empfinden braucht keine Watt'); ['sperf', 'pef', 'pdu', 'psw'].forEach(k => ok(a.page(k).length > 50, k));
  a.$('delete S.p.exe; delete S.hist; delete S.arch; delete S.man; delete S.allOut; save()'); eq(['pef', 'pdu', 'psw'].map(k => awK(a, k)[0]), ['–', '–', '–'], 'Altdaten ohne die Felder'); for (const o of [{k:'pef', f:'a', g:4}, {k:'psw', f:'b', g:2}]) ok(hsTGr(a, o).classList.contains('leer')); ['sperf', 'pef', 'pdu', 'psw'].forEach(k => a.page(k)); a.noErrors();
  /* Plan ohne Start (beginnt erst später) */
  a.$("S.p.start = '2026-11-16'; S.p.startDate = '2026-11-16'; S.wk = 1; save()"); awWg(a); a.$('navGo(null)'); a.noErrors('Plan noch nicht begonnen');
});

test('Tippen öffnet pef, pdu und psw, in jeder Größe', async () => {
  const a = await awApp(); awEf(a, [2, 2, 2, 2], [28, 21, 14, 7]); awGl(a, 2, 4); awGl(a, 3, 4); const tipp = (o, k) => { awWg(a, [o, 'wo']); a.$('navGo(null)'); const b = a.w.document.querySelector(`#fx-hswg .hg-k-${k}`).closest('button'); ok(b.getBoundingClientRect().height >= 44, 'Tippfläche'); b.click(); return a.$('pg'); };
  for (const [o, k] of [['pef', 'pef'], ['pdu', 'pdu'], ['psw', 'psw'], [{k:'psw', f:'z', g:1}, 'psw'], [{k:'pef', f:'a', g:2}, 'pef'], [{k:'pef', f:'a', g:4}, 'pef'], [{k:'psw', f:'b', g:4}, 'psw']]) eq(tipp(o, k), k, JSON.stringify(o)); a.noErrors();
});

test('Hinweis „hsana“ öffnet den Editor mit Fokus auf „Wert“ und ändert weder Anordnung noch Plan; Suche findet die drei Begriffe (DE und EN)', async () => {
  const a = await awApp(), D = a.w.document; const T = a.$("DYK.map(t => t.slice(0, 4)).find(t => t[0] === 'hsana')"); ok(T, 'Hinweis da'); ok(/Entkopplung/.test(T[1]) && /Ermüdungsresistenz/.test(T[1]) && /Empfinden/.test(T[1])); ok(a.$("dykList().some(x => x[0] === 'hsana')"), 'wird angezeigt');
  const stand = () => a.$("JSON.stringify([S.hs === undefined ? 0 : S.hs, S.plan, S.p, S.done, S.blocked])"), offen = async () => { await a.tick(400); eq(a.$('hsEdit'), true); ok(!D.getElementById('hs-wd-0').hidden, 'Platz 1 aufgeklappt'); eq(a.$('document.activeElement && document.activeElement.id'), 'hs-wg-0', 'Fokus auf der Auswahl „Wert“'); ok(['pef', 'pdu', 'psw'].every(k => D.querySelector(`#hs-wg-0 option[value=${k}]`)), 'die drei stehen zur Wahl'); };
  for (const hs of ['delete S.hs', "S.hs = {ord:['ziel'], aus:['tipp'], wg:['ftp', 'wo']}"]) { a.$(`${hs}; save(); hsEdit = false; navGo(null); navGo('more')`) /* „Heute“ einmal aufbauen: Das merkt sich hrK im Plan, unabhängig vom Hinweis */; const v = stand(); a.w.dykRun(T[3]); await offen(); eq(stand(), v, 'nichts geändert'); await hsTKlick(a, 'hs-fertig'); eq(stand(), v, 'auch nach „Fertig“ nicht'); }
  a.$("hsSave({aus:['widgets']})"); ok(!a.$("dykList().some(x => x[0] === 'hsana')"), 'Werte ausgeblendet: kein Hinweis'); a.$('hsSave({aus:[]})');
  const treffer = q => a.$(`srFind(${JSON.stringify(q)}).map(h => h.k)`); for (const q of ['Entkopplung', 'Effizienz', 'Ermüdungsresistenz', 'ermuedungsresistenz', 'Empfinden']) ok(treffer(q).includes('hsana'), q + ': ' + treffer(q));
  a.$("hsEdit = false; navGo('more'); srFind('Effizienz').find(h => h.k === 'hsana').go()"); await offen();
  await a.en(); for (const q of ['decoupling', 'efficiency', 'durability', 'effort']) ok(treffer(q).includes('hsana'), q + ': ' + treffer(q));
  a.noErrors();
});

/* Läuft ein Text über? Jede sichtbare Textzeile liegt in ihrer Kachel, nichts ist abgeschnitten, Texte überdecken sich nicht */
const awPasst = (a, was) => { const D = a.w.document, br = e => e.getBoundingClientRect(); const B = [...D.querySelectorAll('#hg-wz .hs-wb')]; ok(B.length > 1, 'Plätze gefunden'); B.forEach(b => { const K = br(b.parentElement), Z = [], wk = D.createTreeWalker(b, 4); for (let n; (n = wk.nextNode());) { if (!n.textContent.trim() || n.parentElement.closest('.sr-only')) continue; const r = D.createRange(); r.selectNodeContents(n); const L = [...r.getClientRects()].filter(q => q.width > .5); L.forEach(q => { const t = `${was}: „${n.textContent.trim()}“ in „${hsTTx(b).slice(0, 40)}“`; ok(q.left >= K.left - .5 && q.right <= K.right + .5 && q.top >= K.top - .5 && q.bottom <= K.bottom + .5, `${t} ragt heraus (${Math.round(q.left - K.left)} bis ${Math.round(q.right - K.left)} von ${Math.round(K.width)})`);
    Z.forEach(([p, e, pt]) => { if (e !== n) ok(Math.min(p.right, q.right) - Math.max(p.left, q.left) <= 1 || Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) <= Math.min(p.height, q.height) * .35, `${t} überdeckt „${pt}“`); }); }); L.forEach(q => Z.push([q, n, n.textContent.trim()])); }
    const ic = b.parentElement.querySelector('.hs-i svg'); if (ic) { const q = br(ic), W = br(b.parentElement); ok(q.right <= W.right + .5 && q.top >= W.top - .5, was + ': Info-Zeichen in der Kachel'); Z.forEach(([p, , pt]) => ok(p.right <= q.left + .5 || p.left >= q.right - .5 || p.bottom <= q.top + 2 || p.top >= q.bottom - 2, `${was}: Info-Zeichen über „${pt}“`)); }
    b.querySelectorAll('.hg-rgn, .hg-rgz, .hg-rgx, .hs-gn, .hs-gr, .hs-gzl, .hs-gzs, .hs-le').forEach(e => { if (a.w.getComputedStyle(e).overflowX !== 'visible') ok(e.scrollWidth <= e.clientWidth + 1, `${was}: abgeschnitten „${hsTTx(e)}“`); }); });
  ok(D.documentElement.scrollWidth <= 375, was + ': Seite nicht verschiebbar'); };
test('375 pt, Deutsch und Englisch: kein Text der drei Kacheln läuft über, in allen Größen und Zuständen', async () => {
  const a = await awApp(); a.f.style.width = '375px'; await a.tick(30);
  const leer = () => a.$('S.hist = []; S.man = []; S.arch = []; S.p.exe = {}; save()');
  const L = {leer, voll:() => { leer(); awEf(a, [2, 2, 2, 2, 1.7, 1.7, 1.7], AW_VOR7, [9, 9, 9, 9, 14, 15, 15]); const h = a.$('JSON.stringify(S.hist)'); awDu(a, 368, 3); a.$(`S.hist = S.hist.concat(${h}); S.p.weight = 110; save()`); [1, 2, 3].forEach(w => awGl(a, w, 10)); awGl(a, 4, 5); },
    unklar:() => { leer(); awEk(a, [-12.4, -12.4], [14, 7]); const h = a.$('JSON.stringify(S.hist)'); awDu(a, 248, 1); a.$(`S.hist = S.hist.concat(${h}); save()`); awGl(a, 2, 4); awWo(a, 3, [[1, 60, 4], [2, 60, 4], [4, 200, 0]]); awGl(a, 4, 5); },
    alt:() => { leer(); awEk(a, [5, 5, 5, 5], [51, 44, 37, 30]); const h = a.$('JSON.stringify(S.hist)'); awDu(a, 400, 1); a.$(`S.hist = S.hist.concat(${h}); save()`); awGl(a, 1, 4); awGl(a, 2, 4); }};
  /* Name „Ermüdungs-/resistenz“: Trennung genau dort, sonst nirgends im Wort */
  L.voll(); awWg(a, ['wo', ...AW_KL]); a.$('navGo(null)'); const t = a.w.document.createTreeWalker(a.w.document.querySelector('#hg-wz .hg-k-pdu .hg-rgn'), 4).nextNode(), n = t.textContent.indexOf('resistenz'), zl = (x, y) => { const r = a.w.document.createRange(); r.setStart(t, x); r.setEnd(t, y); return [...new Set([...r.getClientRects()].filter(q => q.width > 1).map(q => Math.round(q.top)))]; };
  const z1 = zl(0, 9), z2 = zl(n + 1, n + 9) /* ohne den ersten Buchstaben: Dort zählt der Browser den Trennstrich mit */; eq([z1.length, z2.length], [1, 1], 'beide Wortteile auf je einer Zeile'); ok(z2[0] > z1[0], 'Trennung nach „Ermüdungs“');
  for (const en of [false, true]) { if (en) await a.en(); for (const [n, fn] of Object.entries(L)) { fn(); for (const [i, w] of [['wo', ...AW_KL], [{k:'pef', f:'a', g:2}, {k:'psw', f:'b', g:2}], [{k:'pef', f:'a', g:4}, {k:'psw', f:'b', g:4}]].entries()) { awWg(a, w); a.$('hsEdit = false; navGo(null)'); await a.tick(20); a.w.document.getElementById('hg-wz').classList.remove('hs-anim'); awPasst(a, `${en ? 'EN' : 'DE'} ${n} ${['klein', 'mittel', 'groß'][i]}`); } } }
  a.noErrors();
});

test('Seite Empfinden: Schlusssatz nur zur laufenden oder letzten abgeschlossenen Woche, „zuletzt“ statt „diese Woche“, Grenze 20 %; englische Tabelle mit Punkt', async () => {
  const a = await awApp(), SATZ = /fühlten sich zuletzt deutlich härter an|fühlt sich leichter an als zuletzt|gemessene Belastung passen zusammen/, neu = L => { a.$('S.hist = []; S.p.exe = {}; save()'); L.forEach(([w, r]) => awGl(a, w, r)); return awSeite(a, 'psw'); };
  let t = neu([[1, 5], [2, 5], [3, 6.1]]); ok(/fühlten sich zuletzt deutlich härter an/.test(t) && !/diese Woche/.test(t), 'letzte abgeschlossene, +22 %: ' + t); ok(/passen zusammen/.test(neu([[1, 5], [2, 5], [3, 5.9]])), '+18 %'); ok(/leichter an als zuletzt/.test(neu([[1, 5], [2, 5], [3, 3.9]])), '−22 %');
  ok(/deutlich härter/.test(neu([[2, 5], [4, 7]])), 'laufende Woche'); t = neu([[1, 5], [2, 7]]); ok(!SATZ.test(t) && /Verhältnis/.test(t), 'jüngste bewertete Woche liegt weiter zurück: nur Tabelle: ' + t);
  neu([[1, 5], [2, 5], [3, 6.5]]); await a.en(); t = awSeite(a, 'psw'); ok(/recently felt clearly harder/.test(t) && !/this week/i.test(t), t); const z = [...a.w.document.querySelectorAll('#app table.wtab td:last-child')].map(hsTTx); ok(z.includes('6.5') && !z.some(q => q.includes(',')), 'Tabelle: ' + z); a.noErrors();
});

test('„lückenhaft“ mit Kontur und Legende auch mittel; ohne Hauptzahl keine Sicherheit; Vorlesetexte mit Einheit und Zusatz', async () => {
  const a = await awApp(), cs = (e, p) => a.w.getComputedStyle(e, p), lgd = w => w.querySelector('i.hs-lgbl2'); [1, 3].forEach(w => awGl(a, w, 4)); awWo(a, 2, [[1, 60, 6], [2, 60, 6], [4, 120, 0]]);
  for (const g of [2, 4]) { const w = hsTGr(a, {k:'psw', f:'b', g}), r = w.querySelector('rect.hs-gbl2'); ok(cs(r).stroke !== 'none' && cs(r).strokeWidth === '1px' && +cs(r).opacity === 1 && +cs(r).fillOpacity < .5, g + ': Kontur voll, Fläche blass'); ok(lgd(w) && cs(lgd(w)).borderTopWidth === '1px' && cs(lgd(w)).borderTopStyle === 'solid', g + ': Legendenfeld'); ok(/lückenhaft/.test(hsTTx(w.querySelector('.hs-glg'))) && /Sicherheit: mittel/.test(hsTTx(w)), hsTTx(w)); ok(/Woche 2: 6,0, lückenhaft bewertet/.test(hsTTx(w)), 'Vorlesetext der Vorwoche: ' + hsTTx(w)); eq((hsTTx(w).match(/4,0/g) || []).length, 1, 'Wert nur einmal'); }
  a.$('S.hist = []; S.p.exe = {}'); [1, 2, 3].forEach(w => awGl(a, w, 4)); ok(!lgd(hsTGr(a, {k:'psw', f:'b', g:2})), 'ohne Lücke keine Legende');
  a.$('S.hist = []; S.p.exe = {}'); [1, 2].forEach(w => awGl(a, w, 4)); for (const g of [2, 4]) { const w = hsTGr(a, {k:'psw', f:'b', g}); eq(hsTZl(w), '–'); ok(!/Sicherheit/.test(hsTTx(w)), 'zu wenig bewertet: ' + hsTTx(w)); }
  awEk(a, [4, 5], [14, 7]); const w = hsTGr(a, {k:'pef', f:'a', g:2}); ok(/erste: vor 14 Tagen 4,0 %/.test(hsTTx(w)), 'Entkopplung mit Einheit: ' + hsTTx(w)); a.noErrors();
});

test('375 pt, Grenzwerte „10,0 von 10“ und „−12,4 %“: Zusatz und Einheit einzeilig, Nachbarn auf einer Linie, DE und EN; Seitentitel trennt nur nach „Ermüdungs“, Auswahl nennt nur den Namen', async () => {
  const a = await awApp(), D = a.w.document; a.f.style.width = '375px'; await a.tick(30); awEk(a, [5, 5, -12.4, -12.4, -12.4], [35, 28, 21, 14, 7]); [1, 2, 3].forEach(w => awGl(a, w, 10));
  const zl = e => { const r = D.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter(q => q.width > .5).map(q => Math.round(q.bottom / 8))).size; };
  for (const en of [false, true]) { if (en) await a.en(); const n = en ? 'EN ' : 'DE '; awWg(a, ['wo', {k:'psw', f:'z', g:1}, 'pef', 'pdu']); eq(hsTR(a, 'psw').zahl, en ? '10.0 of 10' : '10,0 von 10'); a.$('navGo(null)'); D.getElementById('hg-wz').classList.remove('hs-anim'); const s = D.querySelector('#hg-wz .hg-k-psw .hg-rgz small'); ok(s && zl(s) === 1, n + '„von 10“ einzeilig: ' + (s && [zl(s), s.getBoundingClientRect().height, s.textContent])); awPasst(a, n + 'klein'); const gl = k => { const e = D.querySelector(`#hg-wz .hg-k-${k} .hg-rgz`), m = D.createElement('i'); m.style.cssText = 'display:inline-block;width:0;height:0'; (e.querySelector('.hs-kl') || e.querySelector('small')).append(m); const y = m.getBoundingClientRect().bottom; m.remove(); return y; }; near(gl('psw'), gl('pef'), 1, n + 'Grundlinie wie nebenan');
    awWg(a, [{k:'pef', f:'a', g:2}, {k:'psw', f:'b', g:2}]); a.$('navGo(null)'); D.getElementById('hg-wz').classList.remove('hs-anim'); awPasst(a, n + 'mittel'); D.querySelectorAll('#hg-wz .hs-gzs').forEach(e => { eq(zl(e), 1, n + hsTTx(e)); const p = e.closest('.hs-gw').getBoundingClientRect().right - 4; ok(e.getBoundingClientRect().right <= p + .6 && e.scrollWidth <= e.clientWidth + 1, n + 'Innenrand: ' + hsTTx(e)); }); const y = [...D.querySelectorAll('#hg-wz .hs-gsv')].map(e => e.getBoundingClientRect().top); near(y[0], y[1], .6, n + 'Grafiken auf einer Linie');
    const h = [...D.querySelectorAll('#hg-wz .hs-gh2')].map(e => e.getBoundingClientRect().height); h.forEach(q => near(q, 24, .6, n + 'Wertzeile bleibt so hoch wie bei den vorhandenen Kacheln')); }
  a.w.setLang('de'); a.page('pdu'); ok(D.querySelector('#app h1').textContent.includes('Ermüdungs\u00adresistenz'), 'Seitentitel'); hsTEdit(a); eq(hsTTx(D.querySelector('#hs-wg-0 option[value=pdu]')), 'Ermüdungsresistenz'); a.noErrors();
});

test('Info-Knopf: nur bei den drei Auswertungen und Fitness (jede Form), nicht im Platz-Knopf, 44 pt; Fenster mit Fokus, Escape, „Zur Auswertung“; ändert nichts, Aufbau startet nicht neu', async () => {
  const a = await awApp(), D = a.w.document, dlg = () => D.querySelector('[aria-modal="true"]'), L = [{k:'pef', f:'a', g:4}, {k:'pef', f:'z', g:1}, 'pdu', {k:'psw', f:'b', g:2}, 'wo', 'ctl']; awEk(a, [4, 5, 6], [21, 14, 7]); awGl(a, 2, 4); awGl(a, 3, 4); awWg(a, L); a.$('hsEdit = false; navGo(null)'); await a.tick(1900); a.$('render()');
  const K = [...D.querySelectorAll('#hg-wz .hs-i')]; eq(K.map(b => b.getAttribute('aria-label')), ['Entkopplung erklären', 'Entkopplung erklären', 'Ermüdungsresistenz erklären', 'Empfinden erklären', 'Fitness erklären']); K.forEach(b => { const r = b.getBoundingClientRect(); ok(r.width >= 44 && r.height >= 44, 'Tippfläche'); ok(!b.parentElement.closest('button'), 'kein Knopf im Knopf'); const c = b.parentElement.querySelector('.hs-wb').getBoundingClientRect(), z = D.elementFromPoint(c.left + c.width / 2, c.top + 36); ok(c.top < 0 || c.top + 36 > a.w.innerHeight || (z && z.closest('.hs-wb')), 'Tipp auf die Mitte der Zahl öffnet die Seite'); }); eq(D.querySelectorAll('#hg-wz button button').length, 0);
  const st = a.$('JSON.stringify([S.hs, S.plan, S.p])');
  for (const [i, k, t] of [[0, 'pef', 'in der zweiten Hälfte für deine Watt'], [2, 'pdu', 'besten 5 Minuten nach langer Arbeit'], [3, 'psw', '1 = sehr leicht, 10 = maximal'], [5, 'sform', 'nicht deine Leistung']]) { const id = 'hs-i-' + i; D.getElementById(id).focus(); D.getElementById(id).click(); await a.tick(60); ok(dlg() && hsTTx(dlg()).includes(t), k); eq(dlg().querySelectorAll('[data-noi18n] > p').length, 3, 'drei Absätze'); ok(dlg().contains(D.activeElement), 'Fokus im Fenster'); if (i === 0) ok(!D.getElementById('hg-wz').classList.contains('hs-anim'), 'Aufbau startet nicht neu');
    D.activeElement.dispatchEvent(new a.w.KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true})); await a.tick(60); ok(!dlg(), 'Escape schließt'); eq(D.activeElement.id, id, 'Fokus zurück'); D.getElementById(id).click(); await a.tick(40); [...dlg().querySelectorAll('button')].find(b => (k === 'sform' ? /Zur Formkurve/ : /Zur Auswertung/).test(b.textContent)).click(); await a.tick(40); eq(a.$('pg'), k); a.$('navGo(null)'); ok(!dlg(), 'nach der Rückkehr zu'); }
  a.f.style.width = '375px'; await a.tick(30);
  for (const o of [{k:'ctl', f:'z', g:1}, {k:'ctl', f:'s', g:1}, {k:'ctl', f:'v', g:2, t:28}, {k:'ctl', f:'v', g:4, t:28}]) { awWg(a, [o, 'wo']); a.$('navGo(null)'); ok(D.getElementById('hs-i-0') && !D.getElementById('hs-i-1'), JSON.stringify(o)); D.getElementById('hg-wz').classList.remove('hs-anim'); awPasst(a, 'Fitness ' + JSON.stringify(o)); }
  awWg(a, L); a.$('navGo(null)'); D.getElementById('hs-i-0').click(); a.page('settings'); a.$('navGo(null)'); ok(!dlg(), 'Seite gewechselt: kein altes Fenster'); eq(a.$('JSON.stringify([S.hs, S.plan, S.p])'), st, 'nichts geändert');
  await a.en(); a.$('navGo(null)'); eq(D.getElementById('hs-i-0').getAttribute('aria-label'), 'Explain Decoupling'); D.getElementById('hs-i-0').click(); await a.tick(40); ok(/second half of steady rides/.test(hsTTx(dlg())) && /To the analysis/.test(hsTTx(dlg())) && !/Schließen|Auswertung/.test(hsTTx(dlg())), hsTTx(dlg())); a.noErrors();
});
