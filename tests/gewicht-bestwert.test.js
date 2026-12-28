/* F89 (Teil B): Zu jedem Leistungsbestwert gehört das Körpergewicht seines Tages, damit Watt pro Kilogramm in den Rückblicken zum
   damaligen Zeitpunkt stimmt (wfSyncKg in src/js/38-gewicht-ftp.js; mmKgInfo, mmKgTag, mmMig, mmPut in 27c; S.pb und e.pr in 27; rgBestD,
   rgBestMonat in 31a). Geprüft wird das Soll des Auftrags: Eine Gewichtsänderung aus der Planung steht im Verlauf, alte Bestwerte behalten
   ihr Gewicht in Jahres- und Monatsrückblick, Leistungsprofil und „Deine Bestwerte“, neue rechnen mit dem neuen Gewicht, Altbestand bekommt
   ein Gewicht und ist als geschätzt gekennzeichnet, wenn es keinen Beleg gibt. Nutzt Helfer aus rueckblick-grafiken.test.js (rg…),
   rueckblick-hinweis.test.js (rhLaden), startseite.test.js (hsTSicher) und mehrfahrten.test.js (mfRideR, mfImp, mfT). */
R.file = 'gewicht-bestwert';
/* Fußnote; \s trifft auch das geschützte Leerzeichen (rgTxt und innerText-Helfer machen daraus ein gewöhnliches). Dass im HTML wirklich U+00A0 steht, prüft „F89 Fußnote“. */
const GB_FN = /Gewicht zu einzelnen Bestwerten nicht bekannt, gerechnet mit\s([\d,]+(?:\sbis\s[\d,]+)?)\skg\./, GB_FN_EN = /Weight for some bests unknown, calculated with\s([\d.]+(?:\sto\s[\d.]+)?)\skg\./;
const GB_ALT = /älteren Bestwerten|older bests/; /* Wortlaut vor der Korrekturrunde, darf nirgends mehr stehen */
/* App mit eingegebenem Gewicht; o.ohneVerlauf: Seite „Gewicht und FTP“ nie geöffnet (S.wf noch nicht angelegt) */
async function gbApp(kg, d, o){
  o = o || {}; const a = await boot(o.now ? {now:o.now} : {}); makePlan(a, {...RG_D, weight:kg, ...(d || {})}); if (!o.ohneVerlauf) a.page('set-wf'); a.page(null); return a;
}
/* Gewicht über „Plan anpassen“ ändern, wie im Formular (draft setzt die Herkunft „eingegeben“) */
const gbKg = (a, kg) => { a.w.edit(); a.w.draft('weight', kg); a.w.finish(); a.noErrors('Plan anpassen'); };
const gbWf = a => (a.$('S.wf') || []).map(h => [h.d, h.kg]);
/* zwei Fahrten im Archiv, damit die Rückblicke etwas zeigen */
const gbArch = (a, tage) => rgRides(a, tage.map(d => [d, 50, 2]));
const gbBw = (a, y) => rgTxt(rgAbschn(rgJahr(a, y || 2026), 'Deine Bestwerte im Vergleich'));
const gbMon = (a, mk) => rgTxt(rgAbschn(rgMonat(a, mk), 'Dein Bestwert des Monats'));
/* Kacheln der Seite „Bestwerte“ als {Dauer: Text} */
const gbPb = a => { a.page('spb'); return a.text(); };
const gbProf = a => { a.page('sprof'); const e = a.w.document.getElementById('fx-mmcat'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; };
const gbTag = (a, n) => a.$(`iso(${n || 0})`);

test('F89 Verlauf: Gewichtsänderung über „Plan anpassen“ steht mit heutigem Datum im Verlauf, das alte Gewicht bleibt davor stehen', async () => {
  const a = await gbApp(80); eq(gbWf(a).map(x => x[1]), [80], 'Voraussetzung: Verlauf mit 80 kg');
  a.setNow(at(2026, 11, 21)); a.page(null); gbKg(a, 70); eq(a.$('S.p.weight'), 70);
  const W = gbWf(a); eq(W.length, 2, 'ein neuer Eintrag: ' + JSON.stringify(W)); eq(W[1], ['2026-11-21', 70]); eq(W[0][1], 80, 'das alte Gewicht bleibt');
  ok(a.$('S.wf[1].at') > 0, 'Eintrag mit Zeitstempel (Beleg)'); eq(a.$('S.wf[1].ftp'), a.$('S.p.ftp'), 'FTP im Eintrag wie bisher');
  /* sichtbar auf „Gewicht und FTP“ */
  const t = a.page('set-wf'); ok(/21\.11\.2026[\s\S]{0,40}70,0 kg/.test(t), 'Verlauf zeigt 70 kg am 21.11.: ' + t.slice(-300)); ok(/80,0 kg/.test(t), 'und davor 80 kg');
  const b = await boot({now:at(2026, 11, 22), store:a.store()}); eq(gbWf(b), W, 'Neustart: Verlauf unverändert'); b.noErrors(); a.noErrors();
});

test('F89 Verlauf: Gewichtsänderung landet auch dann im Verlauf, wenn „Gewicht und FTP“ nie geöffnet war; eine später eingelesene frühere Fahrt rechnet mit dem alten Gewicht', async () => {
  const a = await gbApp(80, {}, {ohneVerlauf:true}); a.setNow(at(2026, 11, 21)); a.page(null); gbKg(a, 70);
  /* Fahrt vom 15.11. (da galten 80 kg) kommt erst nach der Änderung ins Gerät, z. B. über den Garmin-Abgleich */
  gbArch(a, ['2026-11-15', '2026-11-21']); rgMm(a, 'spaet', '2026-11-15', {60:500, 300:330}); rgMm(a, 'neu', '2026-11-21', {300:340});
  eq(a.$('S.mm.neu.kg'), 70, 'Fahrt nach der Änderung: 70 kg'); eq(a.$('S.mm.spaet.kg'), 80, 'Fahrt vor der Änderung: 80 kg, nicht das heutige Gewicht');
  const W = gbWf(a); ok(W.some(x => x[0] === '2026-11-21' && x[1] === 70), 'Änderung steht im Verlauf: ' + JSON.stringify(W)); ok(W.some(x => x[1] === 80), 'das alte Gewicht ist nicht verloren: ' + JSON.stringify(W));
  ok(W.filter(x => x[1] === 80).every(x => x[0] < '2026-11-21'), 'das alte Gewicht steht vor der Änderung: ' + JSON.stringify(W)); eq(W[W.length - 1], ['2026-11-21', 70], 'zuletzt gilt das neue');
  /* sichtbar: 1 Minute aus der früheren Fahrt 500 / 80 = 6,3 (mit 70 kg wären es 7,1), 5 Minuten aus der neuen 340 / 70 = 4,9 */
  const t = gbBw(a); ok(/1 Minute 500 W 6,3 W\/kg/.test(t) && /5 Minuten 340 W 4,9 W\/kg/.test(t), 'Jahresrückblick: ' + t); ok(!/7,1 W\/kg/.test(t), 'nicht mit dem heutigen Gewicht');
  /* dasselbe nach einem Neustart und mit einer weiteren früheren Fahrt, die erst dann kommt */
  a.$('save()'); const b = await boot({now:at(2026, 11, 25), store:a.store()}); rgMm(b, 'nochspaeter', '2026-11-12', {1200:260}); eq(b.$('S.mm.nochspaeter.kg'), 80, 'nach Neustart: frühere Fahrt weiter mit 80 kg'); eq(b.$('S.mm.spaet.kg'), 80);
  rgMm(b, 'danach', '2026-11-24', {5:900}); eq(b.$('S.mm.danach.kg'), 70, 'Fahrt nach der Änderung: 70 kg'); b.noErrors(); a.noErrors();
});

test('F89 Verlauf: kein Scheineintrag bei unverändertem Gewicht, beim Speichern, beim Neustart, bei „Plan anpassen“ ohne Änderung und mit Schätzwert', async () => {
  const a = await gbApp(80), W0 = gbWf(a); eq(W0.length, 1);
  for (let i = 0; i < 5; i++) a.$('save()'); ['week', 'state', 'sperf', 'sprof', 'spb', 'set-wf', null].forEach(k => a.page(k)); eq(gbWf(a), W0, 'Speichern und Blättern');
  a.w.edit(); a.w.draft('hours', 8); a.w.finish(); eq(gbWf(a), W0, '„Plan anpassen“ ohne Gewichtsänderung'); a.w.edit(); a.w.draft('weight', 80); a.w.finish(); eq(gbWf(a), W0, 'dasselbe Gewicht erneut eingegeben');
  for (const t of [at(2026, 11, 11, 10), at(2026, 11, 12), at(2026, 12, 20)]) { const b = await boot({now:t, store:a.store()}); b.page(null); b.page('sprof'); b.$('save()'); await b.tick(20); eq(gbWf(b), W0, 'Neustart am ' + rgIso(new Date(t))); b.noErrors(); }
  /* Schätzwert (75 kg nie eingegeben) ist kein Beleg: kein Eintrag aus dem Abgleich */
  const s = await boot(); makePlan(s, RG_D); eq(s.$('hkKgEst(S.p)'), true, 'Voraussetzung: Gewicht geschätzt'); s.page('set-wf'); const S0 = gbWf(s); s.setNow(at(2026, 11, 20)); s.page(null); s.$('save()'); eq(gbWf(s), S0, 'Schätzwert'); s.noErrors();
  /* ohne Verlauf: Speichern legt keinen an */
  const o = await gbApp(80, {}, {ohneVerlauf:true}); o.$('save()'); ok(!(o.$('S.wf') || []).some(h => h.sy), 'kein Abgleich-Eintrag ohne Änderung'); o.noErrors(); a.noErrors();
});

test('F89 Verlauf: zweimal am selben Tag geändert ergibt höchstens einen Eintrag; zurück auf den alten Wert hinterlässt keinen', async () => {
  const a = await gbApp(80), W0 = gbWf(a); a.setNow(at(2026, 11, 21)); a.page(null);
  gbKg(a, 70); gbKg(a, 72); let W = gbWf(a); eq(W.length, 2, JSON.stringify(W)); eq(W[1], ['2026-11-21', 72], 'ein Eintrag mit dem letzten Wert');
  gbKg(a, 80); eq(gbWf(a), W0, 'zurück auf 80 kg: wie vorher');
  /* am nächsten Tag ist es eine neue Änderung */
  gbKg(a, 70); a.setNow(at(2026, 11, 22)); a.page(null); gbKg(a, 69.5); W = gbWf(a); eq(W.slice(1), [['2026-11-21', 70], ['2026-11-22', 69.5]], JSON.stringify(W)); a.noErrors();
  /* außerhalb der Grenzen wird nichts eingetragen */
  const b = await gbApp(80), B0 = gbWf(b); b.$('S.p.weight = S.d.weight = 0; save()'); eq(gbWf(b), B0, 'Gewicht 0'); b.$('S.p.weight = S.d.weight = 900; save()'); eq(gbWf(b), B0, 'Gewicht 900'); b.noErrors();
});

test('F89 Sicherungsdatei und Rückgängig: Einspielen erzeugt keinen Eintrag; „Rückgängig“ nach einer Gewichtsänderung nimmt auch den Eintrag zurück', async () => {
  const a = await gbApp(80); a.setNow(at(2026, 11, 21)); a.page(null); gbKg(a, 70); const W = gbWf(a); eq(W.length, 2);
  const f = await hsTSicher(a), b = await rhLaden(f, f.txt, at(2026, 12, 1)); b.page(null); b.page('sprof'); b.$('save()'); await b.tick(20); eq(gbWf(b), W, 'nach dem Einspielen unverändert'); eq(b.$('S.p.weight'), 70); b.noErrors();
  /* Rückgängig: Gewicht und FTP zusammen geändert (Schnappschuss davor), dann den Schnappschuss zurückspielen */
  const c = await gbApp(80), C0 = gbWf(c); c.setNow(at(2026, 11, 21)); c.page('set-wf'); const D = c.w.document; D.getElementById('wfKg').value = '70'; D.getElementById('wfFtp').value = '260'; c.w.wfSave(); await c.tick(80);
  eq(c.$('S.p.weight'), 70); eq(gbWf(c).slice(-1)[0], ['2026-11-21', 70]); const k = c.$('bkUndo && bkUndo.k'); ok(k, 'Rückgängig steht bereit');
  const v = await c.$(`bkGet(${JSON.stringify(k)})`); ok(v && v.state, 'Schnappschuss im Gerät'); c.w.bkWriteRaw(v); const r = await boot({now:at(2026, 11, 21, 10), store:c.store()});
  eq(r.$('S.p.weight'), 80, 'Gewicht zurück'); r.page(null); r.$('save()'); eq(gbWf(r), C0, 'Verlauf wie vor der Änderung, kein Scheineintrag'); r.noErrors(); c.noErrors(); a.noErrors();
});

test('F89 Kern: Bestwert bei 80 kg, danach 70 kg – W/kg des alten Bestwerts bleibt mit 80 kg gerechnet, überall dieselbe Zahl; ein neuer Bestwert rechnet mit 70 kg', async () => {
  const a = await gbApp(80), d1 = '2026-11-11'; gbArch(a, ['2026-11-10', d1]);
  /* 500 W / 80 kg = 6,25 → 6,3; 330 / 80 = 4,125 → 4,1; 260 / 80 = 3,25 → 3,3. Mit 70 kg wären es 7,1, 4,7 und 3,7 */
  rgMm(a, 'alt', d1, {60:500, 300:330, 1200:260});
  a.$(`S.pb = {m1:{w:500, day:'${d1}', n:'Fahrt alt', id:'alt'}, m5:{w:330, day:'${d1}', n:'Fahrt alt', id:'alt'}, m20:{w:260, day:'${d1}', n:'Fahrt alt', id:'alt'}}; S.p.exe = {'1-2':{score:90, verdict:'ok', a:{day:'${d1}', sec:7200}, pr:[{k:'m5', l:'5 Min.', w:330, was:300}]}}; save()`);
  const pruef = (was, kgFtp) => {
    let t = gbBw(a); ok(/1 Minute 500 W 6,3 W\/kg/.test(t) && /5 Minuten 330 W 4,1 W\/kg/.test(t) && /20 Minuten 260 W 3,3 W\/kg/.test(t), was + ', Jahresrückblick: ' + t); ok(!GB_FN.test(t), was + ': keine Fußnote, das Gewicht ist bekannt');
    ok(new RegExp('Schwelle \\(FTP\\) 245 W ' + (245 / kgFtp).toFixed(1).replace('.', ',') + ' W/kg').test(t), was + ': Schwelle zum Stichtag mit dem heutigen Gewicht: ' + t);
    t = gbMon(a, '2026-11'); ok(/330 W/.test(t) && /4,1 W\/kg/.test(t) && !/4,7 W\/kg/.test(t), was + ', Monatsrückblick: ' + t); ok(!GB_FN.test(t), was + ', Monat: keine Fußnote');
    t = gbProf(a); /* Schwelle im Profil: 95 % von 260 W = 247 W, 247 / 80 = 3,1 (mit 70 kg 3,5) */ ok(/330 W · 4,1 W\/kg/.test(t) && /500 W · 6,3 W\/kg/.test(t) && /247 W · 3,1 W\/kg/.test(t), was + ', Leistungsprofil: ' + t); ok(!/4,7 W\/kg|7,1 W\/kg|3,5 W\/kg/.test(t), was + ', Leistungsprofil ohne Werte mit 70 kg'); ok(!GB_FN.test(t), was + ', Profil: keine Fußnote');
    t = gbPb(a); ok(/1 Min\.\s+500 W\s+6,3 W\/kg/.test(t) && /5 Min\.\s+330 W\s+4,1 W\/kg/.test(t) && /20 Min\.\s+260 W\s+3,3 W\/kg/.test(t), was + ', „Deine Bestwerte“: ' + t.slice(0, 400)); ok(!GB_FN.test(t), was + ', „Deine Bestwerte“: keine Fußnote'); };
  pruef('bei 80 kg', 80);
  a.setNow(at(2026, 11, 21)); a.page(null); gbKg(a, 70); eq(a.$('S.p.weight'), 70); pruef('nach der Änderung auf 70 kg', 70);
  eq(a.$('S.mm.alt.kg'), 80);
  /* Detail im Leistungsprofil (Achse 5 Minuten): 330 / 80 = 4,13 */
  const det = a.$("mmDetail(mmBest('2026-01-01', '2026-12-31'), null)"); if (det) ok(!/4,71 W\/kg/.test(det), 'Detail nicht mit 70 kg');
  /* neuer Bestwert über 5 Minuten am 21.11.: 340 / 70 = 4,857 → 4,9; die 1 Minute vom 11.11. bleibt bei 6,3 */
  gbArch(a, ['2026-11-21']); rgMm(a, 'neu', '2026-11-21', {300:340}); eq(a.$('S.mm.neu.kg'), 70); ok(!a.$('S.mm.neu.ke'), 'bekanntes Gewicht');
  a.$("S.pb.m5 = {w:340, day:'2026-11-21', n:'Fahrt neu', id:'neu'}; S.p.exe['2-5'] = {score:90, verdict:'ok', a:{day:'2026-11-21', sec:7200}, pr:[{k:'m5', l:'5 Min.', w:340, was:330}]}; save()");
  let t = gbBw(a); ok(/5 Minuten 340 W 4,9 W\/kg/.test(t) && /1 Minute 500 W 6,3 W\/kg/.test(t) && /20 Minuten 260 W 3,3 W\/kg/.test(t), 'Jahr: neu mit 70 kg, alt mit 80 kg: ' + t);
  t = gbMon(a, '2026-11'); ok(/340 W/.test(t) && /4,9 W\/kg/.test(t), 'Monat: ' + t); t = gbPb(a); ok(/1 Min\.\s+500 W\s+6,3 W\/kg/.test(t) && /5 Min\.\s+340 W\s+4,9 W\/kg/.test(t), '„Deine Bestwerte“: ' + t.slice(0, 400));
  t = gbProf(a); ok(/340 W · 4,9 W\/kg/.test(t) && /500 W · 6,3 W\/kg/.test(t), 'Profil: ' + t); a.noErrors();
  /* Neustart: gleiche Zahlen; Bestwerte ohne eigenes Gewicht (Stand vor F89) bekommen das Gewicht ihrer Fahrt */
  const b = await boot({now:at(2026, 11, 22), store:a.store()}); eq(b.$('S.mm.alt.kg'), 80, 'Neustart'); t = gbBw(b); ok(/5 Minuten 340 W 4,9 W\/kg/.test(t) && /1 Minute 500 W 6,3 W\/kg/.test(t), 'Neustart: ' + t);
  t = gbPb(b); ok(/1 Min\.\s+500 W\s+6,3 W\/kg/.test(t) && /5 Min\.\s+340 W\s+4,9 W\/kg/.test(t), 'Neustart, „Deine Bestwerte“'); await b.tick(40); eq([b.$('S.pb.m1.kg'), b.$('S.pb.m5.kg'), b.$('S.pb.m20.kg')], [80, 70, 80], 'Gewicht steht am Bestwert'); b.noErrors();
});

test('F89 echte Fahrt über den Einlese-Weg: Bestwert, Leistungsprofil und neue Bestleistung tragen das Gewicht des Fahrtags', async () => {
  const a = await boot(); makePlan(a, {goal:'event', eventName:'Testrennen', eventDate:'2027-06-20', ftp:250, hours:8, weight:80});
  a.$("S.p.start = '2026-11-09'; S.wk = 1; S.plan = genWeek(S.p, 1); S.done = {}; S.p.exe = {}; S.p.exeP = {}; S.p.extra = {}; S.man = []; cheerShow = null; save()"); a.page('set-wf'); a.page(null);
  const A = mfImp(a, mfRideR(mfT(8, 0, 11), [[600, 150, 120], [300, 300, 165], [600, 150, 125]], 'Erste'), 'Erste'); a.$('save()');
  eq(a.$(`S.mm['${A}'].kg`), 80, 'Leistungsprofil: 80 kg'); ok(!a.$(`S.mm['${A}'].ke`), 'Gewicht bekannt'); const pb1 = a.$('S.pb'); ok(pb1 && pb1.m5 && pb1.m5.w > 280, 'Voraussetzung: Bestwert 5 Min. gespeichert: ' + JSON.stringify(pb1));
  Object.entries(pb1).forEach(([k, s]) => eq(s.kg, 80, 'Bestwert ' + k + ': 80 kg'));
  const z = v => (Math.round(v * 10) / 10).toString().replace('.', ','), w1 = pb1.m5.w;
  ok(new RegExp('5 Min\\.\\s+' + w1 + ' W\\s+' + z(w1 / 80).replace(',', '\\,') + ' W/kg').test(gbPb(a)), '„Deine Bestwerte“ mit 80 kg: ' + gbPb(a).slice(0, 300));
  a.setNow(at(2026, 11, 13, 12)); a.page(null); gbKg(a, 70);
  ok(new RegExp('5 Min\\.\\s+' + w1 + ' W\\s+' + z(w1 / 80).replace(',', '\\,') + ' W/kg').test(gbPb(a)), 'nach der Änderung weiter mit 80 kg: ' + gbPb(a).slice(0, 300));
  /* stärkere Fahrt am 13.11.: neue Bestleistung mit 70 kg */
  const B = mfImp(a, mfRideR(mfT(8, 0, 13), [[600, 150, 120], [300, 330, 170], [600, 150, 125]], 'Zweite'), 'Zweite'); a.$('save()');
  eq(a.$(`S.mm['${B}'].kg`), 70, 'Leistungsprofil der neuen Fahrt: 70 kg'); eq(a.$(`S.mm['${A}'].kg`), 80, 'alte Fahrt unverändert');
  const pb2 = a.$('S.pb'); ok(pb2.m5.w > w1, 'neuer Bestwert'); eq(pb2.m5.kg, 70, 'neuer Bestwert: 70 kg');
  const pr = a.$("Object.values(S.p.exe || {}).concat(Object.values(S.p.extra || {})).flatMap(e => (e && e.pr) || [])"); ok(pr.length > 0, 'Voraussetzung: neue Bestleistung vermerkt'); pr.forEach(r => eq(r.kg, 70, 'Bestleistung ' + r.k + ': 70 kg'));
  ok(new RegExp('5 Min\\.\\s+' + pb2.m5.w + ' W\\s+' + z(pb2.m5.w / 70).replace(',', '\\,') + ' W/kg').test(gbPb(a)), '„Deine Bestwerte“ mit 70 kg: ' + gbPb(a).slice(0, 300)); a.noErrors();
});

test('F89 Neuberechnung: derselbe Bestwert (gleiche Fahrt, gleicher Tag) behält sein Gewicht und sein Kennzeichen', async () => {
  const a = await gbApp(80); rgMm(a, 'f1', '2026-11-11', {300:330}); eq(a.$('S.mm.f1.kg'), 80);
  a.setNow(at(2026, 11, 21)); a.page(null); gbKg(a, 70);
  rgMm(a, 'f1', '2026-11-11', {300:331, 1200:250}); eq(a.$('S.mm.f1.kg'), 80, 'neu berechnet: weiter 80 kg'); eq(a.$('S.mm.f1.v[MM_D.indexOf(300)]'), 331, 'die neuen Werte stehen drin'); ok(!a.$('S.mm.f1.ke'));
  /* geschätzt bleibt geschätzt: Fahrt vom Juli, als es noch kein Gewicht im Verlauf gab */
  rgMm(a, 'f0', '2026-07-01', {300:300}); eq(a.$('S.mm.f0.ke'), 1, 'Voraussetzung: geschätzt'); const k0 = a.$('S.mm.f0.kg'); gbKg(a, 68); rgMm(a, 'f0', '2026-07-01', {300:301}); eq(a.$('S.mm.f0.kg'), k0); eq(a.$('S.mm.f0.ke'), 1);
  /* dieselbe Kennung an einem anderen Tag ist ein anderer Bestwert: Gewicht dieses Tages */
  a.setNow(at(2026, 11, 25)); a.page(null); rgMm(a, 'f1', '2026-11-25', {300:340}); eq(a.$('S.mm.f1.kg'), 68, 'anderer Tag: heutiges Gewicht'); a.noErrors();
});

/* Stand wie vor F89: Bestwerte ohne Gewicht bzw. mit dem früheren Stempel, kein Merker */
async function gbAlt(aendern){
  const a = await gbApp(80); gbArch(a, ['2026-02-01', '2026-04-01', '2026-05-01', '2026-01-15']); a.noErrors();
  const st = a.store(), s = JSON.parse(st['kurbelwerk.v2']), v = t => a.$('MM_D').map(x => x === 300 ? t : 0);
  s.wf = [{d:'2026-03-01', at:at(2026, 3, 1), ftp:230, kg:82.5}, {d:'2026-09-01', at:at(2026, 9, 1), ftp:245, kg:80}];
  s.mm = {a:{d:'2026-02-01', n:'vor dem ersten Eintrag', v:v(300), o:null, s:'f'}, b:{d:'2026-04-01', n:'mit Beleg', v:v(310), o:null, s:'f'},
    c:{d:'2026-05-01', n:'alter Stempel mit Beleg', kg:79, v:v(320), o:null, s:'f'}, e:{d:'2026-01-15', n:'alter Stempel ohne Beleg', kg:75, v:v(290), o:null, s:'f', x:1}};
  s.pb = {m5:{w:320, day:'2026-05-01', n:'alter Stempel mit Beleg', id:'c'}, m1:{w:480, day:'2026-04-01', n:'mit Beleg', id:'b'}, m20:{w:240, day:'2026-02-01', n:'vor dem ersten Eintrag', id:'a'}};
  delete s.mmKe; delete s.wfOk; if (aendern) aendern(s); st['kurbelwerk.v2'] = JSON.stringify(s); return {st, s};
}

test('F89 Nachtragen im Altbestand: fehlendes Gewicht kommt aus dem Verlauf, ohne Beleg als geschätzt gekennzeichnet; zweiter Lauf ändert nichts, nichts wird gelöscht', async () => {
  const {st, s} = await gbAlt(), b = await boot({store:st}); b.page('sprof'); await b.tick(40);
  const M = b.$('S.mm'); eq(Object.keys(M).sort(), ['a', 'b', 'c', 'e'], 'kein Bestwert gelöscht'); Object.keys(s.mm).forEach(k => { eq(M[k].v, s.mm[k].v, 'Werte ' + k); eq(M[k].d, s.mm[k].d); eq(M[k].n, s.mm[k].n); }); eq(M.e.x, 1, 'Markierung bleibt');
  eq([M.b.kg, !!M.b.ke], [82.5, false], 'mit Beleg (Eintrag vom 1.3.): 82,5 kg, nicht geschätzt');
  ok(M.a.kg > 0, 'ohne Beleg bekommt ein Gewicht'); eq(M.a.ke, 1, 'ohne Beleg: geschätzt'); eq(M.a.kg, 82.5, 'nächster bekannter Wert');
  eq([M.c.kg, !!M.c.ke], [79, false], 'alter Stempel mit Beleg bleibt wie er ist'); eq([M.e.kg, M.e.ke], [75, 1], 'alter Stempel ohne Beleg: Wert bleibt, als geschätzt gekennzeichnet');
  const P = b.$('S.pb'); eq([P.m5.kg, !!P.m5.ke], [79, false], 'Bestwert der Fahrt c'); eq([P.m1.kg, !!P.m1.ke], [82.5, false], 'Bestwert der Fahrt b'); eq([P.m20.kg, P.m20.ke], [82.5, 1], 'Bestwert der Fahrt a: geschätzt');
  eq([P.m5.w, P.m1.w, P.m20.w, P.m5.day, P.m5.id], [320, 480, 240, '2026-05-01', 'c'], 'Bestwerte unverändert');
  eq(gbWf(b), [['2026-03-01', 82.5], ['2026-09-01', 80]], 'Verlauf unverändert');
  /* zweiter Lauf: erneut aufrufen, speichern, neu starten – gleicher Stand */
  const snap = () => JSON.stringify([b.$('S.mm'), b.$('S.pb')]), s1 = snap(); b.$('mmMig()'); b.$('mmMigRef = null; mmMig()'); b.page('sprof'); b.page('spb'); await b.tick(40); eq(snap(), s1, 'zweiter Lauf im selben Stand');
  const c = await boot({now:at(2026, 11, 30), store:b.store()}); c.page('sprof'); c.page('spb'); rgJahr(c, 2026); await c.tick(40); eq(JSON.stringify([c.$('S.mm'), c.$('S.pb')]), s1, 'nach Neustart unverändert');
  /* kommt später ein Beleg dazu, bleibt ein schon bekannter Bestwert bekannt */
  ok(!c.$('S.mm.b.ke') && !c.$('S.mm.c.ke')); b.noErrors(); c.noErrors();
});

test('F89 Altbestand ohne Gewicht im Profil: nur Watt, keine W/kg und keine Fußnote; kaputte Einträge stören das Nachtragen nicht', async () => {
  const {st} = await gbAlt(s => { s.mm.kaputt = null; s.mm.leer = {}; s.mm.text = 'x'; s.pb.m60 = null; s.wf.push(null, {d:'2026-10-01'}, 'x'); }), b = await boot({store:st});
  b.page('sprof'); b.page('spb'); const t = gbBw(b); await b.tick(40); eq(b.$('S.mm.b.kg'), 82.5, 'gültige Einträge trotzdem nachgetragen'); eq(b.$('S.mm.kaputt'), null, 'kaputter Eintrag bleibt unangetastet'); ok(!/NaN|undefined/.test(t), t); b.noErrors();
  const o = await boot(); makePlan(o, RG_D); o.$('S.p.weight = S.d.weight = 0; S.wf = null; save()'); gbArch(o, ['2026-11-01', '2026-11-08']); rgMm(o, 'x', '2026-11-08', {60:480, 300:300});
  const u = gbBw(o); ok(/5 Minuten 300 W/.test(u) && !/W\/kg/.test(u), 'ohne Gewicht nur Watt: ' + u); ok(!GB_FN.test(u), 'ohne Gewicht keine Fußnote zum Gewicht'); o.noErrors();
});

test('F89 Fußnote: nur wenn ein gezeigter Bestwert mit geschätztem Gewicht gerechnet ist; Deutsch mit Komma, Englisch mit Punkt; im Jahr, im Monat und im Leistungsprofil', async () => {
  /* Gewicht heute eingegeben (82,5 kg), Bestwert vom Oktober: Gewicht damals nicht bekannt */
  const a = await gbApp(82.5); gbArch(a, ['2026-10-10', '2026-10-17', '2026-11-10']); rgMm(a, 'okt', '2026-10-17', {60:480, 300:330}); eq(a.$('S.mm.okt.ke'), 1, 'Voraussetzung: geschätzt');
  a.$("S.p.exe = {'1-2':{score:90, verdict:'ok', a:{day:'2026-10-17', sec:7200}, pr:[{k:'m5', l:'5 Min.', w:330, was:300}]}}; save()");
  let t = gbBw(a), m = GB_FN.exec(t); ok(m, 'Jahr: Fußnote da: ' + t); eq(m[1], '82,5', 'Dezimalkomma'); ok(/5 Minuten 330 W 4,0 W\/kg/.test(t), '330 / 82,5 = 4,0: ' + t);
  const roh = rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich'); eq((roh.match(/Gewicht zu einzelnen Bestwerten/g) || []).length, 1, 'nur einmal'); ok(!GB_ALT.test(roh), 'alter Wortlaut entfällt');
  /* geschützte Leerzeichen (U+00A0) um die Zahl, damit „kg.“ nicht allein umbricht; der übrige Satz mit gewöhnlichen Leerzeichen */
  ok(roh.includes('Gewicht zu einzelnen Bestwerten nicht bekannt, gerechnet mit\u00a082,5\u00a0kg.'), 'U+00A0 vor und nach der Zahl: ' + JSON.stringify((roh.match(/gerechnet mit.{0,12}/) || [''])[0])); ok(!/&nbsp;/.test(roh), 'als Zeichen, nicht als &nbsp;');
  t = gbMon(a, '2026-10'); ok(GB_FN.test(t) && /4,0 W\/kg/.test(t), 'Monat: ' + t); t = gbProf(a); ok(GB_FN.test(t), 'Leistungsprofil: ' + t.slice(-200));
  /* Ein geschätzter Stempel ist nicht eingefroren: Er wird beim Lesen neu aufgelöst (bestes heute bekanntes Gewicht für den Tag). Ein alter
     Stempel 84 kg (geschätzt) vom 5.9. rechnet deshalb mit 82,5 kg, es bleibt bei einer Zahl in der Fußnote. 20 Minuten: 250 W, damit kein
     Hinweis auf eine veraltete FTP dazukommt; 250 / 82,5 = 3,03 → 3,0 (mit 84 wären es auch 3,0, deshalb zusätzlich die Zeilen selbst prüfen) */
  a.$("S.mm.sep = {d:'2026-09-05', n:'Fahrt sep', kg:84, ke:1, v:MM_D.map(t => t === 1200 ? 250 : 0), o:null, s:'f'}; save()"); m = GB_FN.exec(gbBw(a)); ok(m, gbBw(a)); eq(m[1], '82,5', 'geschätzter Stempel 84 kg wird live zu 82,5 kg');
  let Z = a.$("rgBestD(2026, '2026-01-01', iso(0)).R").filter(r => !r.ftp); ok(Z.length >= 3, 'Voraussetzung: drei Bestwerte'); Z.forEach(r => eq([r.kg, !!r.ke], [82.5, true], 'Zeile ' + r.t + ' s'));
  eq(a.$('S.mm.sep.kg'), 84, 'der gespeicherte Stempel selbst bleibt unangetastet');
  /* Spanne: Im Verlauf stehen zwei Gewichte ohne Beleg (ohne Zeitstempel, z. B. aus einem älteren Stand): 84 kg ab 1.9., 82,5 kg ab 1.10.
     Der Bestwert vom 5.9. rechnet dann mit 84, der vom 17.10. mit 82,5 – beide geschätzt */
  a.$("S.wf = [{d:'2026-09-01', at:0, ftp:245, kg:84}, {d:'2026-10-01', at:0, ftp:245, kg:82.5}]; save()"); eq(gbWf(a), [['2026-09-01', 84], ['2026-10-01', 82.5]], 'Voraussetzung: Verlauf ohne Scheineintrag');
  t = gbBw(a); m = GB_FN.exec(t); ok(m, t); eq(m[1], '82,5 bis 84', 'Spanne'); ok(/20 Minuten 250 W 3,0 W\/kg/.test(t) && /5 Minuten 330 W 4,0 W\/kg/.test(t), t);
  Z = a.$("rgBestD(2026, '2026-01-01', iso(0)).R"); eq([Z.find(r => r.t === 1200).kg, Z.find(r => r.t === 300).kg], [84, 82.5], 'je Bestwert das Gewicht seines Tages');
  ok(rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich').includes('gerechnet mit\u00a082,5\u00a0bis\u00a084\u00a0kg.'), 'Spanne mit geschützten Leerzeichen');
  /* die Spanne unmittelbar: kleinster bis größter Wert, nur geschätzte zählen, gleiche Werte einmal */
  eq(a.$("mmKgFn([{kg:84, ke:1}, {kg:80, ke:0}, {kg:82.5, ke:1}, {kg:83, ke:1}, {kg:84, ke:1}])"), 'Gewicht zu einzelnen Bestwerten nicht bekannt, gerechnet mit\u00a082,5\u00a0bis\u00a084\u00a0kg.');
  eq(a.$("mmKgFn([{kg:80, ke:0}, {kg:70}])"), '', 'nur belegte Gewichte: keine Fußnote'); eq(a.$('mmKgFn([])'), ''); eq(a.$('mmKgFn(null)'), '');
  /* Englisch */
  await a.en(); const D = rgSeite(a, 'rc-y', 'rcSel.y = 2026'); await a.tick(40); t = [...D.querySelectorAll('section')].map(s => s.innerText.replace(/\s+/g, ' ')).find(s => /Threshold \(FTP\)/.test(s)) || '';
  m = GB_FN_EN.exec(t); ok(m, 'EN: ' + t.slice(-300)); eq(m[1], '82.5 to 84', 'Dezimalpunkt'); ok(!/Gewicht|gerechnet|bekannt/.test(t), 'EN ohne deutsche Reste: ' + t.slice(-300)); ok(!GB_ALT.test(t), 'EN: alter Wortlaut entfällt');
  ok(D.textContent.includes('Weight for some bests unknown, calculated with\u00a082.5\u00a0to\u00a084\u00a0kg.'), 'EN: geschützte Leerzeichen');
  /* ganzzahliges Gewicht ohne Nachkommastelle */
  const g = await gbApp(80); gbArch(g, ['2026-10-10', '2026-10-17']); rgMm(g, 'okt', '2026-10-17', {300:330}); m = GB_FN.exec(gbBw(g)); ok(m, gbBw(g)); eq(m[1], '80', 'ganze Zahl ohne Komma'); g.noErrors();
  /* Bestwert mit bekanntem Gewicht: keine Fußnote, auch wenn andere (nicht gezeigte) Bestwerte geschätzt sind */
  const b = await gbApp(82.5); gbArch(b, ['2026-11-10', '2026-11-11']); rgMm(b, 'heute', '2026-11-11', {60:480, 300:330}); ok(!b.$('S.mm.heute.ke'), 'Voraussetzung: bekannt');
  t = gbBw(b); ok(/5 Minuten 330 W 4,0 W\/kg/.test(t) && !GB_FN.test(t), 'bekanntes Gewicht: keine Fußnote: ' + t); ok(!GB_FN.test(gbProf(b)), 'Profil ohne Fußnote');
  rgMm(b, 'schwach', '2026-10-01', {60:300, 300:200}); eq(b.$('S.mm.schwach.ke'), 1); t = gbBw(b); ok(!GB_FN.test(t), 'geschätzter Bestwert wird nicht gezeigt: keine Fußnote: ' + t); b.noErrors(); a.noErrors();
});

test('F89 Fußnote und F88: höchstens drei Fußnoten; die Gewichts-Fußnote hat Vorrang – bei vier möglichen weicht „Kurze Bestwerte“, „FTP womöglich veraltet“ bleibt', async () => {
  const fn = h => (String(h).match(/<p class="rg-fn2">/g) || []).length, bw = a => rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich');
  /* Mann, 87 kg, kurze Bestwerte, Gewicht damals unbekannt: Quelle, kurze Bestwerte, Gewicht geschätzt = drei; der Hinweis „Watt pro Kilogramm zählt am Berg“ entfällt */
  const a = await rgApp({ftp:296, weight:87}, {ohneMm:true, ftpH:[{d:'2026-01-05', v:296}]}); rgMm(a, 'n26', '2026-07-15', {5:1200, 60:557, 300:374, 1200:331}); eq(a.$('S.mm.n26.ke'), 1, 'Voraussetzung: geschätzt');
  let h = bw(a), t = rgTxt(h); eq(fn(h), 3, t); ok(GB_FN.test(t) && RG_KURZ.test(t), t); ok(!RG_KG.test(t), 'allgemeiner Gewichtshinweis weicht: ' + t); eq(GB_FN.exec(t)[1], '87');
  /* Reihenfolge: Quelle, dann das geschätzte Gewicht, dann die kurzen Bestwerte */
  ok(t.indexOf('Stufen für') < t.search(GB_FN) && t.search(GB_FN) < t.search(RG_KURZ), 'Reihenfolge: ' + t.slice(-420));
  /* vier mögliche Hinweise (Quelle mit Alter, geschätztes Gewicht, kurze Bestwerte, FTP veraltet): es bleibt bei drei. Die Gewichts-Fußnote
     fällt nie weg (sonst stünde geschätztes W/kg ohne Kennzeichnung), „Kurze Bestwerte“ weicht, „FTP womöglich veraltet“ bleibt */
  const v = await rgApp({ftp:296, weight:87, birthYear:1986}, {ohneMm:true, ftpH:[{d:'2026-01-05', v:296}]}); rgMm(v, 'n26', '2026-07-15', {5:1200, 60:557, 300:374, 1200:300}); rgMm(v, 'neu', '2026-10-10', {1200:331});
  eq(v.$('S.mm.n26.ke'), 1, 'Voraussetzung: geschätzt'); ok(v.$("rgBestD(2026, '2026-01-01', iso(0))").alt, 'Voraussetzung: FTP gilt als veraltet');
  h = bw(v); t = rgTxt(h); eq(fn(h), 3, 'höchstens drei: ' + t); ok(GB_FN.test(t), 'Gewichts-Fußnote bleibt: ' + t.slice(-420)); ok(/FTP womöglich veraltet/.test(t), '„FTP womöglich veraltet“ bleibt: ' + t.slice(-420));
  ok(!RG_KURZ.test(t), '„Kurze Bestwerte“ weicht: ' + t.slice(-420)); ok(!RG_KG.test(t), 'der allgemeine Gewichtshinweis ohnehin'); eq(GB_FN.exec(t)[1], '87');
  /* Gegenprobe: ohne geschätztes Gewicht (Beleg im Verlauf) bleiben bei veralteter FTP die kurzen Bestwerte stehen */
  v.$(`S.wf = [{d:'2026-01-05', at:${at(2026, 1, 5)}, ftp:S.p.ftp, kg:S.p.weight}]; save()`); h = bw(v); t = rgTxt(h); ok(!GB_FN.test(t), 'Gewicht belegt: keine Gewichts-Fußnote: ' + t.slice(-420)); ok(/FTP womöglich veraltet/.test(t) && RG_KURZ.test(t), t.slice(-420)); ok(fn(h) <= 3);
  a.noErrors(); v.noErrors();
});

test('F89 Stufen (F88) rechnen mit dem Gewicht des Bestwerts, nicht mit dem heutigen', async () => {
  /* Mann, 80 kg: 352 W über 5 Minuten = 4,4 W/kg, genau die Grenze zu „Ambitioniert“. Später 90 kg: 3,9 W/kg wäre „Hobby“ */
  const a = await gbApp(80); gbArch(a, ['2026-11-10', '2026-11-11']); rgMm(a, 'f', '2026-11-11', {60:520, 300:352});
  let t = gbBw(a); ok(/5 Minuten 352 W 4,4 W\/kg Stufe Ambitioniert/.test(t), 'bei 80 kg: ' + t); ok(/1 Minute 520 W 6,5 W\/kg Stufe Ambitioniert/.test(t), t);
  a.setNow(at(2026, 12, 1)); a.page(null); gbKg(a, 90); t = gbBw(a);
  ok(/5 Minuten 352 W 4,4 W\/kg Stufe Ambitioniert/.test(t), 'nach 90 kg: Stufe bleibt: ' + t); ok(/1 Minute 520 W 6,5 W\/kg Stufe Ambitioniert/.test(t), t); ok(!/3,9 W\/kg|5,8 W\/kg/.test(t), 'nicht mit 90 kg gerechnet');
  /* die Schwelle gilt zum Stichtag: 245 / 90 = 2,7 */
  ok(/Schwelle \(FTP\) 245 W 2,7 W\/kg/.test(t), 'Schwelle mit dem Gewicht am Stichtag: ' + t);
  a.$("S.p.exe = {'1-2':{score:90, verdict:'ok', a:{day:'2026-11-11', sec:7200}, pr:[{k:'m5', l:'5 Min.', w:352, was:330}]}}; save()"); t = gbMon(a, '2026-11'); ok(/4,4 W\/kg/.test(t) && /Ambitioniert/.test(t), 'Monat: ' + t); a.noErrors();
});

test('F89 ohne Leistungsmesser und Englisch: Gewichtsänderung landet im Verlauf, Rückblicke und Profil ohne Fehler und ohne Platzhalter', async () => {
  const a = await gbApp(80, {noPwr:true, ftp:0}); gbArch(a, ['2026-11-03', '2026-11-10']); a.setNow(at(2026, 11, 21)); a.page(null); gbKg(a, 70);
  eq(gbWf(a).slice(-1)[0], ['2026-11-21', 70], 'Verlauf: ' + JSON.stringify(gbWf(a)));
  const j = rgJahr(a, 2026), m = rgMonat(a, '2026-11'); rgSauber(j, 'Jahr'); rgSauber(m, 'Monat'); ok(!GB_FN.test(rgTxt(j)) && !GB_FN.test(rgTxt(m)), 'ohne Bestwerte keine Fußnote'); ['sprof', 'spb', 'sperf', 'set-wf', null].forEach(k => a.page(k)); a.noErrors('ohne Leistungsmesser');
  const e = await gbApp(80); gbArch(e, ['2026-11-10', '2026-11-11']); rgMm(e, 'f', '2026-11-11', {60:500, 300:330}); e.$("S.pb = {m5:{w:330, day:'2026-11-11', n:'Fahrt f', id:'f'}}; save()"); e.setNow(at(2026, 11, 21)); e.page(null); gbKg(e, 70); await e.en();
  const D = rgSeite(e, 'rc-y', 'rcSel.y = 2026'); await e.tick(40); const t = [...D.querySelectorAll('section')].map(s => s.innerText.replace(/\s+/g, ' ')).find(s => /Threshold \(FTP\)/.test(s)) || '';
  ok(/5 minutes 330 W 4\.1 W\/kg/.test(t), 'EN: 330 / 80 = 4.1: ' + t); ok(!GB_FN_EN.test(t), 'EN: keine Fußnote'); const pb = gbPb(e); ok(/330 W\s+4[.,]1 W\/kg/.test(pb), 'EN „Your bests“: ' + pb.slice(0, 300)); e.noErrors('Englisch');
});

test('F89 alte Sicherungsdatei ohne Gewicht an den Bestwerten lädt fehlerfrei und zeigt dieselben Zahlen', async () => {
  const a = await gbApp(80), d1 = '2026-11-11'; gbArch(a, ['2026-11-10', d1]); rgMm(a, 'alt', d1, {60:500, 300:330});
  /* Bestwert und Bestleistung so, wie sie das Einlesen einer Fahrt seit F89 speichert: mit Gewicht */
  a.$(`S.pb = {m5:{w:330, day:'${d1}', n:'Fahrt alt', id:'alt', kg:80}}; S.p.exe = {'1-2':{score:90, verdict:'ok', a:{day:'${d1}', sec:7200}, pr:[{k:'m5', l:'5 Min.', w:330, was:300, kg:80}]}}; save()`);
  a.setNow(at(2026, 11, 21)); a.page(null); gbKg(a, 70); gbPb(a); await a.tick(40);
  const f = await hsTSicher(a), o = JSON.parse(f.txt); eq(o.state.mm.alt.kg, 80, 'neue Sicherung enthält das Gewicht'); eq(o.state.pb.m5.kg, 80);
  const b = await rhLaden(f, f.txt, at(2026, 12, 1)); ok(/5 Minuten 330 W 4,1 W\/kg/.test(gbBw(b)), 'neue Sicherung: ' + gbBw(b)); ok(/330 W\s+4,1 W\/kg/.test(gbPb(b))); b.noErrors();
  /* Datei wie vor F89: kein Gewicht am Bestwert, kein Merker */
  const alt = JSON.parse(f.txt); delete alt.state.pb.m5.kg; delete alt.state.pb.m5.ke; (function ohne(o){ if (o && typeof o === 'object') { if (Array.isArray(o.pr)) o.pr.forEach(r => { delete r.kg; delete r.ke; }); Object.values(o).forEach(ohne); } })(alt); delete alt.state.mmKe; delete alt.state.wfOk; Object.values(alt.state.mm).forEach(r => { delete r.ke; });
  const c = await rhLaden(f, JSON.stringify(alt), at(2026, 12, 1)); let t = gbBw(c); ok(/5 Minuten 330 W 4,1 W\/kg/.test(t), 'alte Sicherung, Jahr: ' + t); rgSauber(rgJahr(c, 2026), 'Jahr'); rgSauber(rgMonat(c, '2026-11'), 'Monat');
  ok(/4,1 W\/kg/.test(gbMon(c, '2026-11')), 'Monat: ' + gbMon(c, '2026-11')); ok(/330 W\s+4,1 W\/kg/.test(gbPb(c)), '„Deine Bestwerte“'); ok(/330 W · 4,1 W\/kg/.test(gbProf(c)), 'Profil'); await c.tick(40); eq(c.$('S.pb.m5.kg'), 80, 'Gewicht nachgetragen'); c.noErrors('alte Sicherung');
  /* ganz ohne Gewicht im Leistungsprofil (Datei von vor F26/F85): lädt, zeigt W/kg ohne Platzhalter */
  const ur = JSON.parse(JSON.stringify(alt)); Object.values(ur.state.mm).forEach(r => { delete r.kg; }); delete ur.state.wf;
  const u = await rhLaden(f, JSON.stringify(ur), at(2026, 12, 1)); t = gbBw(u); ok(/5 Minuten 330 W \d,\d W\/kg/.test(t), 'ohne jedes Gewicht am Bestwert: ' + t); rgSauber(rgJahr(u, 2026), 'Jahr'); gbPb(u); gbProf(u); await u.tick(40); ok(u.$('S.mm.alt.kg') > 0, 'Gewicht nachgetragen'); u.noErrors('Sicherung ohne Gewicht');
});

/* Zahlen an allen vier Stellen: Jahresrückblick, Monatsrückblick, Leistungsprofil, „Deine Bestwerte“ */
const gbAlle = (a, mk) => ({jahr:gbBw(a), monat:gbMon(a, mk), profil:gbProf(a), pb:gbPb(a)});

/* Bestwerte vom 17.10. einlesen (Gewicht da noch nicht eingetragen) und nach dem Eintragen von 60 kg alle Anzeigen prüfen */
const gbSpaet = {
  /* Bestwerte vom 17.10.: 480 W / 60 = 8,0 (mit 75: 6,4), 300 / 60 = 5,0 (mit 75: 4,0), 246 / 60 = 4,1 (mit 75: 3,3) */
  fahrt:a => { rgRides(a, rgJe('2026-05-02', '2026-10-31', [5], 60, 2)); rgMm(a, 'g1', '2026-10-17', {60:480, 300:300, 1200:246});
    a.$("S.pb = {m1:{w:480, day:'2026-10-17', n:'Fahrt g1', id:'g1'}, m5:{w:300, day:'2026-10-17', n:'Fahrt g1', id:'g1'}}; S.p.exe = {'1-2':{score:90, verdict:'ok', a:{day:'2026-10-17', sec:7200}, pr:[{k:'m5', l:'5 Min.', w:300, was:280}]}}; save()"); },
  pruef:(a, was) => { const z = gbAlle(a, '2026-10');
    ok(/1 Minute 480 W 8,0 W\/kg/.test(z.jahr) && /5 Minuten 300 W 5,0 W\/kg/.test(z.jahr), was + ', Jahr mit 60 kg: ' + z.jahr); ok(!/6,4 W\/kg|4,0 W\/kg/.test(z.jahr.replace(/\(6,4 W\/kg\)/, '')), was + ', Jahr nicht mit 75 kg: ' + z.jahr);
    ok(/300 W/.test(z.monat) && /5,0 W\/kg/.test(z.monat) && !/4,0 W\/kg/.test(z.monat), was + ', Monat: ' + z.monat);
    ok(/300 W · 5,0 W\/kg/.test(z.profil) && /480 W · 8,0 W\/kg/.test(z.profil) && !/300 W · 4,0 W\/kg/.test(z.profil), was + ', Leistungsprofil: ' + z.profil);
    ok(/1 Min\.\s+480 W\s+8(,0)? W\/kg/.test(z.pb) && /5 Min\.\s+300 W\s+5(,0)? W\/kg/.test(z.pb), was + ', „Deine Bestwerte“: ' + z.pb.slice(0, 300));
    /* das Gewicht vom Oktober ist nicht belegt: gekennzeichnet, und zwar mit 60 kg */
    const m = GB_FN.exec(z.jahr); ok(m, was + ': Fußnote, das Gewicht im Oktober war nicht bekannt: ' + z.jahr.slice(-300)); eq(m[1], '60', was + ': Fußnote nennt 60 kg');
    const R = a.$("rgBestD(2026, '2026-01-01', iso(0)).R"); eq(R.find(r => r.t === 300).kg, 60, was + ': 5 min'); eq(R.find(r => r.t === 60).kg, 60, was + ': 1 min'); a.noErrors(was); }
};

test('F89 Gewicht erst nach der Fahrt eingetragen: W/kg rechnet mit den eingetragenen 60 kg, nicht mit dem Standard 75 (über „Plan anpassen“; auch ganz ohne Gewicht und für die Fahrt von heute)', async () => {
  const {fahrt, pruef} = gbSpaet;
  /* 1) Gewicht nie eingegeben (die Planung rechnet mit dem Standard 75 kg), „Gewicht und FTP“ nie geöffnet; dann 60 kg über „Plan anpassen“ */
  const a = await boot(); makePlan(a, RG_D); eq(a.$('hkKgEst(S.p)'), true, 'Voraussetzung: Gewicht geschätzt'); fahrt(a); eq([a.$('S.mm.g1.kg'), a.$('S.mm.g1.ke')], [75, 1], 'Voraussetzung: Stempel 75 kg, geschätzt');
  gbKg(a, 60); eq(a.$('S.p.weight'), 60); eq(a.$('hkKgEst(S.p)'), false, 'Voraussetzung: Gewicht jetzt eingegeben'); pruef(a, 'Standard 75, Plan anpassen');
  const n = await boot({now:at(2026, 11, 20), store:a.store()}); pruef(n, 'nach Neustart');
  /* 2) gar kein Gewicht hinterlegt (0), dann 60 kg über „Plan anpassen“; vorher zeigt der Rückblick nur Watt */
  const d = await boot(); makePlan(d, RG_D); d.$('S.p.weight = S.d.weight = 0; S.wf = null; save()'); fahrt(d); ok(!/W\/kg/.test(gbBw(d)), 'ohne Gewicht nur Watt'); gbKg(d, 60); pruef(d, 'ohne Gewicht, Plan anpassen');
  /* 3) Fahrt von heute vor dem Eintragen eingelesen: rechnet ebenfalls mit 60 kg und gilt als bekannt (heute gewogen) */
  const e = await boot(); makePlan(e, RG_D); gbArch(e, ['2026-11-10', '2026-11-11']); rgMm(e, 'h', '2026-11-11', {60:480, 300:300}); eq(e.$('S.mm.h.kg'), 75, 'Voraussetzung');
  gbKg(e, 60); const t = gbBw(e); ok(/1 Minute 480 W 8,0 W\/kg/.test(t) && /5 Minuten 300 W 5,0 W\/kg/.test(t), 'Fahrt von heute: ' + t); ok(!GB_FN.test(t), 'heute eingetragen, heute gefahren: keine Fußnote: ' + t.slice(-300)); e.noErrors();
});

test('F89 Gewicht erst nach der Fahrt eingetragen, Seite „Gewicht und FTP“ war schon offen: auch dann 60 kg statt des Standards 75 (Eintrag über die Seite selbst und über „Plan anpassen“)', async () => {
  const {fahrt, pruef} = gbSpaet;
  /* 60 kg über „Gewicht und FTP“ eingetragen (FTP unverändert). Das Öffnen der Seite legt den Verlauf an */
  const c = await boot(); makePlan(c, RG_D); eq(c.$('hkKgEst(S.p)'), true, 'Voraussetzung: Gewicht geschätzt'); fahrt(c); c.page('set-wf'); const D = c.w.document; D.getElementById('wfKg').value = '60'; D.getElementById('wfFtp').value = String(c.$('S.p.ftp')); c.w.wfSave(); await c.tick(80); eq(c.$('S.p.weight'), 60, 'gespeichert');
  pruef(c, 'Standard 75, Gewicht und FTP');
  /* Seite früher schon einmal angesehen (der Verlauf ist angelegt), dann 60 kg über „Plan anpassen“ */
  const b = await boot(); makePlan(b, RG_D); b.page('set-wf'); b.page(null); fahrt(b); gbKg(b, 60); pruef(b, 'Standard 75, Verlauf schon angelegt, Plan anpassen');
});

test('F89 Gewicht heute nach dem Einlesen berichtigt: Bestwerte von Fahrten des heutigen Tages rechnen mit dem neuen Wert, Stempel anderer Tage bleiben', async () => {
  const a = await gbApp(80); gbArch(a, ['2026-11-11', '2026-11-13']); rgMm(a, 'v', '2026-11-11', {1200:264}); eq([a.$('S.mm.v.kg'), !!a.$('S.mm.v.ke')], [80, false], 'Voraussetzung: Fahrt vom 11.11. mit belegten 80 kg');
  a.setNow(at(2026, 11, 13)); a.page(null); rgMm(a, 'h', '2026-11-13', {60:500, 300:330}); eq(a.$('S.mm.h.kg'), 80, 'Voraussetzung: Fahrt von heute zunächst mit 80 kg');
  a.$(`S.pb = {m1:{w:500, day:'2026-11-13', n:'Fahrt h', id:'h', kg:80}, m5:{w:330, day:'2026-11-13', n:'Fahrt h', id:'h', kg:80}, m20:{w:264, day:'2026-11-11', n:'Fahrt v', id:'v', kg:80}};
    S.p.exe = {'1-5':{score:90, verdict:'ok', a:{day:'2026-11-13', sec:7200}, pr:[{k:'m5', l:'5 Min.', w:330, was:300, kg:80}]}, '1-3':{score:90, verdict:'ok', a:{day:'2026-11-11', sec:7200}, pr:[{k:'m20', l:'20 Min.', w:264, was:250, kg:80}]}}; save()`);
  const wf = async kg => { a.page('set-wf'); const D = a.w.document; D.getElementById('wfKg').value = String(kg).replace('.', ','); D.getElementById('wfFtp').value = String(a.$('S.p.ftp')); a.w.wfSave(); await a.tick(80); eq(a.$('S.p.weight'), kg, 'gespeichert: ' + kg); };
  const st = () => ({h:a.$('S.mm.h.kg'), hKe:!!a.$('S.mm.h.ke'), v:a.$('S.mm.v.kg'), pb1:a.$('S.pb.m1.kg'), pb5:a.$('S.pb.m5.kg'), pb20:a.$('S.pb.m20.kg'), prH:a.$("S.p.exe['1-5'].pr[0].kg"), prV:a.$("S.p.exe['1-3'].pr[0].kg")});
  /* Tippfehler bemerkt: heute 78 statt 80 kg. 500 / 78 = 6,4 (80: 6,3), 330 / 78 = 4,2 (80: 4,1); 20 Minuten vom 11.11.: 264 / 80 = 3,3 (78 wären 3,4) */
  await wf(78); eq(st(), {h:78, hKe:false, v:80, pb1:78, pb5:78, pb20:80, prH:78, prV:80}, 'heute neu, andere Tage unverändert');
  let z = gbAlle(a, '2026-11'); ok(/1 Minute 500 W 6,4 W\/kg/.test(z.jahr) && /5 Minuten 330 W 4,2 W\/kg/.test(z.jahr) && /20 Minuten 264 W 3,3 W\/kg/.test(z.jahr), 'Jahr: ' + z.jahr); ok(!GB_FN.test(z.jahr), 'belegt: keine Fußnote');
  ok(/4,2 W\/kg/.test(z.monat) && !/4,1 W\/kg/.test(z.monat), 'Monat: ' + z.monat); ok(/330 W · 4,2 W\/kg/.test(z.profil) && /500 W · 6,4 W\/kg/.test(z.profil), 'Profil: ' + z.profil);
  ok(/1 Min\.\s+500 W\s+6,4 W\/kg/.test(z.pb) && /5 Min\.\s+330 W\s+4,2 W\/kg/.test(z.pb) && /20 Min\.\s+264 W\s+3,3 W\/kg/.test(z.pb), '„Deine Bestwerte“: ' + z.pb.slice(0, 300));
  /* noch einmal berichtigt, diesmal über „Plan anpassen“ (Abgleich beim Speichern) */
  gbKg(a, 77.5); eq(st(), {h:77.5, hKe:false, v:80, pb1:77.5, pb5:77.5, pb20:80, prH:77.5, prV:80}, 'Plan anpassen am selben Tag');
  /* zurück auf den alten Wert: wieder 80 kg, wie vor der Berichtigung */
  await wf(80); eq(st(), {h:80, hKe:false, v:80, pb1:80, pb5:80, pb20:80, prH:80, prV:80}, 'zurück auf 80 kg'); z = gbBw(a); ok(/1 Minute 500 W 6,3 W\/kg/.test(z) && /5 Minuten 330 W 4,1 W\/kg/.test(z), 'wie vorher: ' + z);
  await wf(78); a.noErrors();
  /* am nächsten Tag ist die Fahrt vom 13.11. ein anderer Tag: eine neue Änderung fasst sie nicht mehr an; auch nach Neustart */
  const b = await boot({now:at(2026, 11, 14), store:a.store()}); gbKg(b, 75); eq([b.$('S.mm.h.kg'), b.$('S.pb.m5.kg'), b.$("S.p.exe['1-5'].pr[0].kg"), b.$('S.mm.v.kg'), b.$('S.pb.m20.kg')], [78, 78, 78, 80, 80], 'Folgetag: Stempel bleiben');
  const t = gbBw(b); ok(/5 Minuten 330 W 4,2 W\/kg/.test(t) && /20 Minuten 264 W 3,3 W\/kg/.test(t) && !/4,4 W\/kg/.test(t), 'Folgetag, Jahr: ' + t);
  /* kaputte Einträge stören die Berichtigung nicht */
  rgMm(b, 'x', '2026-11-14', {5:900}); b.$("S.mm.kaputt = null; S.mm.text = 'x'; S.pb.m60 = null; S.p.exe['9-8'] = {pr:'x'}; save()"); gbKg(b, 74); eq(b.$('S.mm.x.kg'), 74, 'trotz kaputter Einträge'); eq(b.$('S.mm.h.kg'), 78); b.noErrors();
});

test('F89 „Deine Bestwerte“: Fußnote bei geschätztem Gewicht, keine bei bekanntem, ohne Gewicht kein ungekennzeichnetes W/kg; Deutsch und Englisch', async () => {
  /* Gewicht heute eingegeben (82,5 kg), Bestwert vom Oktober: Gewicht damals nicht bekannt. 330 / 82,5 = 4,0 */
  const a = await gbApp(82.5); gbArch(a, ['2026-10-10', '2026-10-17', '2026-11-10']); rgMm(a, 'okt', '2026-10-17', {60:480, 300:330}); eq(a.$('S.mm.okt.ke'), 1, 'Voraussetzung: geschätzt');
  a.$("S.pb = {m1:{w:480, day:'2026-10-17', n:'Fahrt okt', id:'okt'}, m5:{w:330, day:'2026-10-17', n:'Fahrt okt', id:'okt'}}; save()");
  let t = gbPb(a), m = GB_FN.exec(t); ok(/5 Min\.\s+330 W\s+4(,0)? W\/kg/.test(t), t.slice(0, 300)); ok(m, 'Fußnote in „Deine Bestwerte“: ' + t.slice(0, 500)); eq(m[1], '82,5'); eq((t.match(/Gewicht zu einzelnen Bestwerten/g) || []).length, 1, 'nur einmal');
  const karte = [...a.w.document.querySelectorAll('#app section')].find(e => /330 W/.test(e.textContent)) /* Seite „Bestwerte“: die Karte vzPbCard ohne Kopfzeile */; ok(karte && GB_FN.test(karte.textContent), 'steht in der Karte mit den Bestwerten');
  ok(karte.textContent.includes('gerechnet mit\u00a082,5\u00a0kg.'), 'geschützte Leerzeichen'); a.f.style.width = '375px'; await a.tick(30); ok(a.w.document.documentElement.scrollWidth <= 375, '375 pt: nichts ragt heraus');
  /* ein Bestwert geschätzt, einer bekannt: Fußnote bleibt; alle bekannt: keine */
  gbArch(a, ['2026-11-11']); rgMm(a, 'heute', '2026-11-11', {300:340}); a.$("S.pb.m5 = {w:340, day:'2026-11-11', n:'Fahrt heute', id:'heute'}; save()"); t = gbPb(a); ok(/5 Min\.\s+340 W\s+4,1 W\/kg/.test(t) && GB_FN.test(t), 'gemischt: Fußnote bleibt: ' + t.slice(0, 500));
  a.$("S.pb = {m5:S.pb.m5}; save()"); t = gbPb(a); ok(/5 Min\.\s+340 W\s+4,1 W\/kg/.test(t), t.slice(0, 300)); ok(!GB_FN.test(t), 'nur bekanntes Gewicht: keine Fußnote: ' + t.slice(0, 500));
  /* Englisch */
  a.$("S.pb = {m5:{w:330, day:'2026-10-17', n:'Fahrt okt', id:'okt'}}; save()"); await a.en(); t = gbPb(a); await a.tick(40); t = a.text(); m = GB_FN_EN.exec(t); ok(m, 'EN: ' + t.slice(0, 500)); eq(m[1], '82.5'); ok(!/Gewicht|gerechnet/.test(t), 'EN ohne deutsche Reste'); a.noErrors();
  /* ohne Gewicht: W/kg steht nie ungekennzeichnet da – entweder nur Watt oder (so rechnet die Karte: Standard 75 kg) mit der Fußnote */
  const o = await boot(); makePlan(o, RG_D); o.$('S.p.weight = S.d.weight = 0; S.wf = null; save()'); rgMm(o, 'x', '2026-10-17', {300:300}); o.$("S.pb = {m5:{w:300, day:'2026-10-17', n:'Fahrt x', id:'x'}}; save()");
  t = gbPb(o); ok(/5 Min\.\s+300 W/.test(t), t.slice(0, 300)); ok(!/W\/kg/.test(t) || GB_FN.test(t), 'ohne Gewicht: W/kg nur mit Fußnote: ' + t.slice(0, 400)); ok(!/NaN|undefined|Infinity/.test(t), 'keine Platzhalter'); o.noErrors();
});
