/* F85: Jahres- und Monatsrückblick mit Grafiken und Vergleichen (src/js/31a-rueckblick-grafiken.js, rcYear und rcMonth in 31).
   Geprüft wird das Soll aus f85-fachregeln und f85-befunde: Stufen an den Grenzen, Bergzeit, Wochen-Grafik (Zähler, Nenner, Serie,
   Klammer, Krankheitspause), Vorjahr bis zum selben Kalendertag, Gewicht am Tag der Fahrt, Jahre vor dem ersten FTP-Eintrag,
   sauber entfallende Abschnitte, Englisch, keine Platzhalter, 375 pt. Die Tabelle der Stufen selbst prüft leistungsprofil.test.js. */
R.file = 'rueckblick-grafiken';
const RG_D = {goal:'event', eventName:'Gran Fondo', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:245, weight:75, hours:7, sex:'m', commuter:false,
  commute:[false, false, false, false, false, false, false]};
/* Planstart verlegen (Montag) und Wochenbilanzen setzen. W: {Woche:[geplant, gemacht, Krankheitstage]}. Erst der Wochenwechsel, dann die Bilanzen:
   Der Wechsel schreibt sonst die Bilanz der alten laufenden Woche darüber. */
function rgPlan(a, W, start){
  a.$(`S.p.start = S.d.start = ${JSON.stringify(start || '2026-01-05')}; save()`); a.page(null);
  a.$(`(() => { S.p.wh = {}; Object.entries(${JSON.stringify(W)}).forEach(([w, q]) => { S.p.wh[w] = {w:+w, n:q[0], nd:q[1], pm:q[0] * 90, dm:q[1] * 90, pt:q[0] * 60, dt:q[1] * 60, s:0, sd:0, mo:0, md:0, sc:null, ne:0, hard:0, rec:false, sick:q[2] || 0}; }); save(); })()`);
}
/* Fahrten ins Archiv: [Tag, km, Stunden, Höhenmeter (sonst 10 je km), NP (sonst 180), Trittfrequenz, TSS (sonst 50 je Stunde)] */
const rgRides = (a, L) => a.$(`(() => { S.arch = S.arch || []; ${JSON.stringify(L)}.forEach(r => S.arch.push({id:'f' + S.arch.length, d:r[0], h:9, n:'Fahrt', km:r[1], hm:r[3] == null ? Math.round(r[1] * 10) : r[3], sec:Math.round(r[2] * 3600),
  tss:r[6] == null ? Math.round(r[2] * 50) : r[6], np:r[4] == null ? 180 : r[4], ...(r[5] ? {cad:r[5]} : {})})); S.arch.sort((x, y) => x.d.localeCompare(y.d)); save(); })()`);
const rgIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/* je eine Fahrt an den Wochentagen T (0 = Montag) zwischen von und bis */
function rgJe(von, bis, T, km, h, mehr){ const L = [], d = new Date(von + 'T12:00:00'), e = new Date(bis + 'T12:00:00'); for (; d <= e; d.setDate(d.getDate() + 1)) if (T.includes((d.getDay() + 6) % 7)) L.push([rgIso(d), km, h, ...(mehr || [])]); return L; }
const rgMm = (a, id, day, vals) => a.$('mmPut')(id, {v:a.$('MM_D').map(t => vals[t] || 0), o:null, s:'f'}, {day, n:'Fahrt ' + id});
/* Text einer Seite ohne Grafiken */
const rgTxt = h => String(h).replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const rgJahr = (a, y) => a.$(`rcYear(${y})`), rgMonat = (a, mk) => a.$(`rcMonth('${mk}')`);
/* Abschnitt mit der Überschrift t (bis zum nächsten Abschnitt), '' wenn es ihn nicht gibt */
const rgAbschn = (h, t) => { const L = String(h).split(/(?=<section )/).filter(s => rgTxt(s).startsWith(t) || new RegExp('<p class="eyebrow[^"]*">(<span[^>]*>)?' + t).test(s)); return L[0] || ''; };
const RG_W = (() => { const W = {}; for (let w = 1; w <= 44; w++) W[w] = w === 10 || w === 11 ? [4, 1, 2] : w === 20 ? [4, 2, 0] : w === 30 ? [0, 0, 0] : [4, 4, 0]; return W; })();
/* o.ohneGewicht: Gewicht nie eingetragen (die Planung setzt sonst 75 kg ein).
   Zwei Jahre. 2025: samstags 60 km. 2026: dienstags und samstags 50 km, zwei Wochen Pause im März. Plan ab Montag, 5.1.2026: 44 abgeschlossene
   Wochen, Woche 10 und 11 krank (1 von 4), Woche 20 nur 2 von 4, Woche 30 ohne Plan, sonst alles gemacht; Woche 45 läuft. FTP 215 (3/2025), 230, 245 W. */
async function rgApp(d, o){
  o = o || {}; const a = await boot(o.now ? {now:o.now} : {}); makePlan(a, {...RG_D, ...(d || {})}); if (o.ohneGewicht) a.$('S.p.weight = S.d.weight = 0; S.wf = null; save()'); rgPlan(a, o.W || RG_W);
  if (!o.ohneFahrten) rgRides(a, [...(o.ohneVorjahr ? [] : rgJe('2025-01-04', '2025-12-27', [5], 60, 2)), ...rgJe('2026-01-05', '2026-11-08', [1, 5], 50, 2).filter(r => !(r[0] >= '2026-03-09' && r[0] <= '2026-03-22'))].map(r => [...r, null, o.np == null ? 180 : o.np, o.cad == null ? 85 : o.cad]));
  a.$(`S.p.ftpH = ${JSON.stringify(o.ftpH || [{d:'2025-03-01', v:215}, {d:'2026-01-05', v:230}, {d:'2026-06-01', v:245}])}; S.d.ftpH = S.p.ftpH; S.wf = null; save()`);
  if (!o.ohneMm) { if (!o.ohneVorjahr) rgMm(a, 'm25', '2025-07-12', {5:820, 60:480, 300:300, 1200:250}); rgMm(a, 'm26', '2026-08-15', {5:900, 60:520, 300:330, 1200:262}); }
  a.page(null); return a;
}
const rgSeite = (a, k, sel) => { a.$(`${sel}; goPg('${k}')`); return a.w.document.getElementById('app'); };
/* Platzhalter im HTML; Aufrufe wie goPg(null) in Knöpfen zählen nicht */
const rgSauber = (h, was) => { const x = String(h).replace(/ onclick="[^"]*"/g, ''); ok(!/NaN|undefined|Infinity|\bnull\b|\[object/.test(x), was + ': Platzhalter im HTML: ' + (x.match(/.{0,60}(NaN|undefined|Infinity|\bnull\b|\[object).{0,40}/) || [''])[0]); };

test('F85 Stufen: Zuordnung genau auf der Grenze und knapp darunter, alle Dauern, Männer, Frauen und ohne Angabe', async () => {
  const a = await boot(); makePlan(a, RG_D); const st = (v, t, g) => a.$('rgStufe')(v, t, g).i;
  /* F88: 5 s und 1 min neu geeicht */
  const TAB = {m:{5:[7.7, 12.1, 17.1, 23.2], 60:[4.5, 6.5, 8.7, 10.7], 300:[3.2, 4.4, 5.6, 6.9], 1200:[2.7, 3.8, 4.9, 6.1], 3600:[2.6, 3.6, 4.7, 5.8]},
    f:{5:[6.0, 9.5, 13.3, 18.1], 60:[3.5, 5.3, 7.0, 8.7], 300:[2.6, 3.7, 4.8, 6.1], 1200:[2.2, 3.3, 4.3, 5.5], 3600:[2.1, 3.1, 4.1, 5.2]}};
  for (const g of ['m', 'f']) for (const t of [5, 60, 300, 1200, 3600]) TAB[g][t].forEach((v, i) => {
    eq(st(v, t, g), i + 1, `${g}, ${t} s: genau ${v} W/kg ist Stufe ${i + 1}`); eq(st(v - .01, t, g), i, `${g}, ${t} s: ${v} − 0,01 W/kg ist Stufe ${i}`); });
  /* ohne Angabe: Mittel beider Tabellen */
  for (const t of [5, 60, 300, 1200, 3600]) TAB.m[t].forEach((v, i) => { const m = (v + TAB.f[t][i]) / 2; eq(st(m + .001, t, ''), i + 1, `ohne Angabe, ${t} s, ${m}`); eq(st(m - .01, t, ''), i, `ohne Angabe, ${t} s, knapp unter ${m}`); });
  eq(st(3.6, 3600, 'm'), 2, '3,6 W/kg an der Schwelle (Männer) ist „Ambitioniert“'); eq(st(0.5, 60, 'm'), 0); eq(st(30, 5, 'm'), 4, 'über dem Skalenende bleibt Weltklasse');
  /* Lage auf der Skala bleibt im Bild und wächst mit dem Wert */
  let vor = 0; for (let v = 1; v <= 12; v += .25) { const f = a.$('rgStufe')(v, 60, 'm').f; ok(f >= .02 && f <= .98, 'Lage 0–1: ' + f); ok(f >= vor, `Lage wächst (${v} W/kg)`); vor = f; }
  a.noErrors();
});

test('F85/F88 Stufen: unterste Stufe heißt immer „Einstieg“ (Entry), nie „Untrainiert“; in Skala und Zeile, Deutsch und Englisch', async () => {
  const a = await rgApp(); const N = () => [0, 1, 2, 3, 4].map(i => a.$('rgStufeN')(i));
  eq(N(), ['Einstieg', 'Hobby', 'Ambitioniert', 'Elite', 'Weltklasse']); eq(a.$('typeof RG_EINSTIEG'), 'undefined', 'Sonderregel entfällt');
  /* F88: 5 s: 900 W / 75 kg = 12,0 W/kg liegt knapp unter 12,1 → Hobby; 1 min 6,9 ≥ 6,5 → Ambitioniert; 5 min: 330 / 75 = 4,4 → genau die Grenze zu „Ambitioniert“ */
  let b = rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich'), t = rgTxt(b); ok(b, 'Abschnitt da');
  ok(/5 Sekunden \(Sprint\) 900 W 12,0 W\/kg Stufe Hobby/.test(t), t); ok(/1 Minute 520 W 6,9 W\/kg Stufe Ambitioniert/.test(t), t); ok(/5 Minuten 330 W 4,4 W\/kg Stufe Ambitioniert/.test(t), t);
  ok(/20 Minuten 262 W 3,5 W\/kg Stufe Hobby/.test(t), t); ok(/Schwelle \(FTP\) 245 W 3,3 W\/kg Stufe Hobby/.test(t), t);
  ok(/Einstieg Hobby Ambitioniert Elite Weltklasse/.test(t) && !/Untrainiert/.test(t), 'kein Wert in der untersten Stufe: Skala beginnt trotzdem mit „Einstieg“: ' + t);
  a.$("delete S.mm.m26; delete S.mm.m25; save()"); rgMm(a, 'x26', '2026-08-15', {60:520, 300:330, 1200:262}); t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich'));
  ok(/Einstieg Hobby Ambitioniert Elite Weltklasse/.test(t) && !/Untrainiert/.test(t), t); ok(!/5 Sekunden/.test(t), 'ohne echten 5-s-Wert keine Sprint-Zeile (nie abgeleitet): ' + t);
  /* eigener Wert in der untersten Stufe: 570 W / 75 kg = 7,6 W/kg liegt unter 7,7 */
  rgMm(a, 'y26', '2026-08-16', {5:570, 60:520, 300:330, 1200:262}); t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich')); ok(/5 Sekunden \(Sprint\) 570 W 7,6 W\/kg Stufe Einstieg/.test(t), t); await a.en();
  eq(N(), ['Entry', 'Recreational', 'Trained', 'Elite', 'World class']); b = rgSeite(a, 'rc-y', 'rcSel.y = 2026'); t = [...b.querySelectorAll('section')].map(s => s.innerText.replace(/\s+/g, ' ')).find(s => /Threshold \(FTP\)/.test(s)) || '';
  ok(/Level Entry/.test(t) && /Level Recreational/.test(t) && /Level Trained/.test(t), 'EN: ' + t); ok(/Entry\s*Recreational\s*Trained\s*Elite\s*World class/.test(t), 'EN Skala: ' + t); ok(!/Stufe|Einstieg|Hobby|Ambitioniert|Weltklasse|Untrained/.test(t), 'EN ohne deutsche Stufen: ' + t);
  a.noErrors();
});

test('F85 Bergzeit Alpe d’Huez: Prüfwerte der Fachabnahme, über 2 Std., nur mit Gewicht und gemessener Schwelle', async () => {
  const a = await rgApp(), s = (ftp, kg) => a.$('rgBergSek')(ftp, kg);
  near(s(6.08 * 65, 65), 40 * 60 + 17, 4, '6,08 W/kg bei 65 kg → 40:17'); near(s(271, 75), 63 * 60 + 12, 4, '271 W bei 75 kg → 63:12'); near(s(262, 75), 65 * 60 + 29, 4, '262 W bei 75 kg → 65:29');
  ok(s(300, 75) < s(271, 75) && s(271, 80) > s(271, 75), 'mehr Leistung schneller, mehr Gewicht langsamer');
  /* über 60 Min. sinkt die haltbare Leistung: 262 W braucht mehr als im Verhältnis der Leistung */
  ok(s(120, 90) > 7200, '120 W bei 90 kg: über 2 Std.'); eq([a.$('rgMinTxt')(121), a.$('rgMinTxt')(63), a.$('rgMinTxt')(110)], ['über 2:00', '1:03', '1:50']); /* Runde 2: Zeiten einheitlich als Std.:Min. */
  /* Block: 245 W, 75 kg */
  const hm = mi => Math.floor(mi / 60) + ':' + String(mi % 60).padStart(2, '0'), soll = Math.round(s(245, 75) / 60); let t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Alpe d’Huez'));
  /* Runde 2 (Design): alle Zeiten als Std.:Min., „etwa“ steht im Satz darunter statt in einer eigenen Zeile */
  ok(new RegExp(`Zeiten in Std\\.:Min\\. ${hm(soll)} Std\\.`).test(t), 'große Zahl auf volle Minuten: ' + t); ok(/wärst du etwa \d+ Min\. schneller oben|etwa \d+ Min\. schneller oben/.test(t), '„etwa“ im Satz: ' + t);
  ok(/Tour-Spitze 2022 0:39/.test(t), t); ok(new RegExp(`Du 2026 ${hm(soll)} `).test(t), t); ok(/Untrainiert, gerechnet 1:50 /.test(t), t);
  ok(/Geschätzt aus deiner Schwellenleistung und deinem Gewicht, mit 9 kg Rad und Ausrüstung, ohne Wind\./.test(t), 'Pflichtzeile'); ok(!/Tour-Sieger|Profis/.test(t), 'kein „Tour-Sieger“');
  ok(new RegExp(`Du 2025 ${hm(Math.round(s(215, 75) / 60))} `).test(t), 'Vorjahr mit der Schwelle von Ende 2025 (215 W): ' + t);
  /* über 2 Std. */
  a.$("S.p.ftpH = [{d:'2025-03-01', v:110}]; S.p.ftp = 110; S.p.weight = 95; S.wf = null; save()"); t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Alpe d’Huez')); ok(/über 2:00 Std\./.test(t) && !/etwa \d+ Min/.test(t), 'über 2 Std.: ' + t); rgSauber(rgJahr(a, 2026), 'über 2 Std.');
  /* Frauen: gerechnete Weltklasse statt Tour-Spitze */
  const f = await rgApp({sex:'f'}); t = rgTxt(rgAbschn(rgJahr(f, 2026), 'Alpe d’Huez')); ok(/Alpe d’Huez: du und die Weltklasse/.test(t) && /Weltklasse Frauen, gerechnet 0:43 /.test(t) && !/Tour-Spitze/.test(t), 'Frauen: ' + t); ok(/Untrainiert, gerechnet über 2:00/.test(t), t);
  a.noErrors(); f.noErrors();
});

test('F85 Wochen-Grafik: „X von Y Wochen im Plan“ ohne Krankheitswochen und Wochen ohne Plan, Woche ohne Plan grau, längste Serie wie rcStreak', async () => {
  const a = await rgApp(), D = () => a.$('rgWochenD(2026, iso(0))'), kopf = () => rgTxt(rgAbschn(rgJahr(a, 2026), 'Dein Jahr Woche für Woche'));
  /* 44 abgeschlossene Planwochen: 2 krank, 1 ohne Plan → Nenner 41; davon 1 unter 80 % → Zähler 40. Die laufende Woche zählt nicht */
  let d = D(); eq([d.okN, d.plan], [40, 41]); ok(/^Dein Jahr Woche für Woche 40 von 41 Wochen im Plan/.test(kopf()), kopf());
  const st = w => d.L[w].st; /* L[0] ist die Woche vom 29.12.2025, L[w] also Planwoche w */
  eq([st(0), st(1), st(10), st(11), st(20), st(30), st(44), st(45), st(46)], ['none', 'ok', 'sick', 'sick', 'low', 'none', 'ok', 'live', 'zu']);
  eq(d.K, [[10, 11]], 'eine Krankheitspause über zwei Wochen');
  /* Serie wie auf der Fortschritt-Seite: 21–44 (Woche 30 ohne Einheiten wird übersprungen) */
  eq([d.best, d.a, d.e], [23, 21, 44]); eq(d.best, a.$('rcStreak().best'), 'gleich rcStreak'); ok(/längste Serie: 23 Wochen/.test(rgAbschn(rgJahr(a, 2026), 'Dein Jahr Woche für Woche')), 'Beschriftung');
  /* Farben: Woche ohne Plan grau gefüllt (rg-fn), krank rot (rg-fr), erfüllt türkis (rg-ft), weniger als Umriss (rg-ol), größte Woche dunkelblau (rg-fg) */
  const svg = rgAbschn(rgJahr(a, 2026), 'Dein Jahr Woche für Woche'), R = [...svg.matchAll(/<rect class="rg-y ([a-z-]+)" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(m => ({c:m[1], x:+m[2], y:+m[3], w:+m[4], h:+m[5]}));
  const N = d.L.length, wo = x => Math.round((x - 3) / (314 / N)), kl = w => (R.find(r => wo(r.x) === w) || {}).c;
  eq([kl(30), kl(10), kl(11), kl(20), kl(5)], ['rg-fn', 'rg-fr', 'rg-fr', 'rg-ol', 'rg-ft']); eq(R.filter(r => r.c === 'rg-fg').length, 1, 'genau eine größte Woche');
  ok(R.every(r => wo(r.x) <= 45), 'kein Strich in der Zukunft'); ok(/Plan erfüllt/.test(kopf()) && /weniger als geplant/.test(kopf()) && /krank/.test(kopf()) && /ohne Plan/.test(kopf()), 'Legende: ' + kopf());
  /* Krankheitswoche mit vollem Haken: zählt trotzdem weder oben noch unten; Serie bleibt gleich rcStreak */
  a.$('S.p.wh[5] = {...S.p.wh[5], sick:1}; save()'); d = D(); eq([d.okN, d.plan], [39, 40], 'voll erfüllte Krankheitswoche'); eq(d.best, a.$('rcStreak().best'));
  a.$('S.p.wh[25] = {...S.p.wh[25], nd:3}; S.p.wh[26] = {...S.p.wh[26], nd:1}; save()'); d = D(); eq([d.okN, d.plan], [37, 40], '3 von 4 sind 75 %: nicht erfüllt'); eq(d.best, a.$('rcStreak().best'), 'Serie nach Unterbrechung'); eq([d.best, d.a, d.e], [17, 27, 44], 'Wochen 27 bis 44 ohne die Woche 30');
  /* genau 80 %: 4 von 5 */
  a.$('S.p.wh[26] = {...S.p.wh[26], n:5, nd:4}; save()'); eq(D().okN, 38, '4 von 5 zählt');
  /* ohne Plan: Wochen mit Fahrt */
  t25: { const k = rgTxt(rgAbschn(rgJahr(a, 2025), 'Dein Jahr Woche für Woche')); ok(/52 von 53 Wochen gefahren/.test(k), '2025 ohne Plan: ' + k); ok(!/im Plan/.test(k)); }
  a.noErrors();
});

test('F85 Wochen-Grafik: Klammer liegt genau unter der längsten Serie, „Krankheitspause“ überdeckt weder Strich noch Stundenzahl', async () => {
  /* Lagen: Standard; größte Woche direkt neben der Krankheitspause; Krankheitspause am Jahresanfang und am Ende; zwei Pausen dicht beieinander */
  const lagen = [['Standard', RG_W, []], ['größte Woche neben der Pause', RG_W, [['2026-03-28', 300, 14], ['2026-03-03', 200, 9]]],
    ['Pause am Jahresanfang', {...RG_W, 1:[4, 0, 3], 2:[4, 1, 2], 10:[4, 4, 0], 11:[4, 4, 0]}, [['2026-01-08', 200, 12], ['2026-01-20', 250, 13]]],
    ['zwei Pausen', {...RG_W, 13:[4, 2, 1], 14:[4, 0, 4]}, [['2026-04-02', 100, 6]]], ['Pause in den letzten Wochen', {...RG_W, 43:[4, 1, 3], 44:[4, 0, 5]}, [['2026-10-31', 220, 11]]]];
  for (const [was, W, extra] of lagen) {
    const a = await rgApp({}, {W}); if (extra.length) rgRides(a, extra); a.f.style.width = '375px'; a.f.parentNode.style.width = '375px';
    try { const app = rgSeite(a, 'rc-y', 'rcSel.y = 2026'); await a.tick(40);
      const sec = [...app.querySelectorAll('section')].find(s => /Woche für Woche/i.test(s.querySelector('.eyebrow') ? s.querySelector('.eyebrow').textContent : '')), svg = sec.querySelector('svg.rg-g'); ok(svg, was + ': Grafik da');
      const d = a.$('rgWochenD(2026, iso(0))'), N = d.L.length, stp = 314 / N, wo = x => Math.round((x - 3) / stp);
      const B = [...svg.querySelectorAll('rect.rg-y')].map(r => ({x:+r.getAttribute('x'), y:+r.getAttribute('y'), w:+r.getAttribute('width'), h:+r.getAttribute('height')})).map(r => ({...r, i:wo(r.x)}));
      /* Klammer: Pfad „M x0 y v4 H x1 v-4“ */
      const kl = svg.querySelector('path.rg-kl'); ok(kl, was + ': Klammer da (Serie ' + d.best + ')'); const m = /^M([\d.]+) ([\d.]+)v4H([\d.]+)v-4$/.exec(kl.getAttribute('d')); ok(m, was + ': Form der Klammer ' + kl.getAttribute('d'));
      const x0 = +m[1], x1 = +m[3], ba = B.find(r => r.i === d.a), be = B.find(r => r.i === d.e); ok(ba && be, was + ': Striche der Serie');
      near(x0, ba.x, .5, was + ': Klammer beginnt am ersten Strich der Serie'); near(x1, be.x + be.w, .5, was + ': Klammer endet am letzten Strich der Serie');
      B.forEach(r => { const mit = r.x + r.w / 2; if (r.i >= d.a && r.i <= d.e) ok(mit > x0 && mit < x1, `${was}: Strich der Woche ${r.i} über der Klammer`); else ok(mit < x0 || mit > x1, `${was}: Strich der Woche ${r.i} außerhalb der Klammer`); });
      ok(+m[2] > Math.max(...B.map(r => r.y + r.h)), was + ': Klammer unter der Grundlinie'); eq(d.best, a.$('rcStreak().best'), was + ': Serie wie rcStreak');
      /* Krankheitspause: Schrift (gemessen) schneidet keinen Strich und nicht die Stundenzahl der größten Woche */
      const T = [...svg.querySelectorAll('text.rg-tr')]; ok(T.length >= 1, was + ': Markierung da'); ok(T.every(t => t.textContent === 'Krankheitspause'), 'heißt Krankheitspause, nie Erkältung');
      const box = e => { const q = e.getBBox(); return {l:q.x, r:q.x + q.width, o:q.y, u:q.y + q.height}; }, vb = svg.viewBox.baseVal, std = svg.querySelector('text.rg-ti.rg-fw');
      T.forEach(t => { const q = box(t); ok(q.r - q.l > 20, was + ': Schrift gemessen'); ok(q.l >= -.5 && q.r <= vb.width + .5 && q.o >= -.5, `${was}: Markierung im Bild (${q.l.toFixed(1)}–${q.r.toFixed(1)}, oben ${q.o.toFixed(1)})`);
        B.forEach(r => { if (r.x + r.w > q.l && r.x < q.r) ok(r.y >= q.u - 1.5, `${was}: „Krankheitspause“ überdeckt den Strich der Woche ${r.i} (Strich oben ${r.y}, Schrift unten ${q.u.toFixed(1)})`); });
        if (std) { const s = box(std); ok(!(s.r > q.l && s.l < q.r && s.u > q.o + 1 && s.o < q.u - 1), `${was}: „Krankheitspause“ überdeckt die Stundenzahl`); } });
      for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const p = box(T[i]), q = box(T[j]); ok(p.r <= q.l || q.r <= p.l, was + ': zwei Markierungen überdecken sich'); }
      if (std) { const s = box(std); B.forEach(r => { if (r.x + r.w > s.l && r.x < s.r) ok(r.y >= s.u - 1.5, `${was}: Stundenzahl überdeckt den Strich der Woche ${r.i}`); }); }
    } finally { a.f.style.width = ''; a.f.parentNode.style.width = ''; }
    a.noErrors(was);
  }
});

test('F85 Vorjahresvergleich: bis zum selben Kalendertag, auch im und nach dem Schaltjahr um den 29. Februar', async () => {
  const a = await boot({now:at(2025, 3, 1)}); makePlan(a, {...RG_D, eventDate:'2025-09-21'});
  rgRides(a, [['2023-01-10', 100, 4], ['2023-02-28', 30, 1], ['2023-03-01', 70, 3], ['2023-06-15', 500, 20], ['2024-01-10', 100, 4], ['2024-02-28', 30, 1], ['2024-02-29', 50, 2], ['2024-03-01', 70, 3], ['2024-06-15', 500, 20], ['2025-01-10', 110, 4], ['2025-02-28', 110, 4]]);
  const V = (y, to) => { const d = a.$('rgVorjahrD')(y, to); return d && [d.cur, d.vt, d.pct, d.ganz]; };
  /* 2025 gegen das Schaltjahr 2024: am 28.2. zählt 2024 bis zum 28.2. (130 km), am 1.3. bis zum 1.3. (250 km, mit dem 29.2.) */
  eq(V(2025, '2025-02-28'), [220, 130, 69, false]); eq(V(2025, '2025-03-01'), [220, 250, -12, false], 'der 29.2. und der 1.3.2024 zählen mit'); eq(V(2025, '2025-03-02'), [220, 250, -12, false]);
  eq(V(2025, '2025-12-31'), [220, 750, -71, true], 'abgeschlossenes Jahr: ganzes Vorjahr');
  /* Schaltjahr 2024 gegen 2023: am 29.2. gilt der 28.2.2023, am 1.3. der 1.3.2023 */
  eq(V(2024, '2024-02-28'), [130, 130, 0, false]); eq(V(2024, '2024-02-29'), [180, 130, 38, false], '29.2. gegen den 28.2. des Vorjahrs'); eq(V(2024, '2024-03-01'), [250, 200, 25, false], '1.3. gegen den 1.3.');
  eq(V(2024, '2024-12-31'), [750, 700, 7, true]); eq(V(2023, '2023-12-31'), null, 'ohne Vorjahr kein Vergleich');
  /* auf der Seite am 1.3.2025 */
  const h = rgJahr(a, 2025), t = rgTxt(rgAbschn(h, 'Gegen dein Vorjahr')); ok(/−12 % km bis heute/.test(t), t); ok(/2024 warst du an diesem Tag 30 km weiter\./.test(t), t);
  ok(/12 % weniger Kilometer als 2024 bis zu diesem Tag\./.test(rgTxt(h)), 'Kopf: ' + rgTxt(h).slice(0, 200)); rgSauber(h, 'Vorjahr');
  /* Vorjahr mit weniger als 3 Fahrten: kein Abschnitt */
  a.$("S.arch = S.arch.filter(x => !(x.d >= '2024-02-01' && x.d <= '2024-12-31')); save()"); ok(!rgAbschn(rgJahr(a, 2025), 'Gegen dein Vorjahr'), 'eine Fahrt im Vorjahr reicht nicht'); a.noErrors();
});

test('F85 Gewicht: W/kg nach dem Gewicht am Tag der Fahrt (mmKgAt), nicht nach den gespeicherten 75 kg', async () => {
  /* Fahrt eingelesen, als kein Gewicht eingetragen war: das Leistungsprofil speichert 75 kg. Später 60 kg eingetragen */
  const a = await boot(); makePlan(a, RG_D); a.$('S.p.weight = S.d.weight = 0; S.wf = null; save()'); rgPlan(a, {}); ok(!(a.$('S.p.weight') > 0), 'Voraussetzung: kein Gewicht');
  rgRides(a, rgJe('2026-05-02', '2026-10-31', [5], 60, 2)); rgMm(a, 'g1', '2026-06-20', {60:480, 300:300, 1200:246}); eq(a.$('S.mm.g1.kg'), 75, 'Voraussetzung: gespeichert sind 75 kg');
  let t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich')); ok(/5 Minuten 300 W/.test(t) && !/W\/kg/.test(t) && !/Stufe /.test(t), 'ohne Gewicht nur Watt: ' + t);
  a.$("S.p.weight = S.d.weight = 60; S.wf = [{d:'2026-10-01', at:0, ftp:245, kg:60}]; save()");
  const R = a.$("rgBestD(2026, '2026-01-01', iso(0)).R"); eq(R.find(r => r.t === 300).kg, 60, '5 min'); eq(R.find(r => r.ftp).kg, 60, 'Schwelle');
  t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich')); ok(/5 Minuten 300 W 5,0 W\/kg/.test(t), '300 W / 60 kg = 5,0 W/kg: ' + t); ok(/1 Minute 480 W 8,0 W\/kg Stufe Ambitioniert/.test(t), t); ok(!/4,0 W\/kg/.test(t), 'nicht mit 75 kg gerechnet');
  /* Monat: derselbe Bestwert als neue Bestleistung */
  a.$("S.p.exe = {'1-1':{score:90, verdict:'ok', a:{day:'2026-06-20', sec:7200}, pr:[{k:'m5', l:'5 min', w:300, was:280}]}}; save()");
  t = rgTxt(rgAbschn(rgMonat(a, '2026-06'), 'Dein Bestwert des Monats')); ok(/5,0 W\/kg/.test(t) && /20 W mehr als dein alter Bestwert\./.test(t), 'Monat: ' + t);
  /* Verlauf: im Juni 80 kg, seit Oktober 70 kg → Bestwert vom Juni mit 80 kg, Schwelle am Stichtag mit 70 kg */
  a.$("S.p.weight = S.d.weight = 70; S.wf = [{d:'2026-01-01', at:0, ftp:230, kg:80}, {d:'2026-10-01', at:0, ftp:245, kg:70}]; save()");
  t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich')); ok(/1 Minute 480 W 6,0 W\/kg/.test(t), 'Juni mit 80 kg: ' + t); ok(/Schwelle \(FTP\) 245 W 3,5 W\/kg/.test(t), 'Stichtag mit 70 kg: ' + t); a.noErrors();
});

test('F85 Jahr vor dem ersten FTP-Eintrag (importierte Fahrten): keine FTP-Zeile, kein Alpe-Block, kein Satz zur Leistung', async () => {
  const a = await rgApp({}, {ftpH:[{d:'2026-01-05', v:230}, {d:'2026-06-01', v:245}]});
  let h = rgJahr(a, 2025), t = rgTxt(h); ok(/Deine Bestwerte im Vergleich/.test(t), 'Bestwerte aus den Fahrten bleiben'); ok(!/Schwelle \(FTP\)/.test(t), 'keine FTP-Zeile: ' + rgTxt(rgAbschn(h, 'Deine Bestwerte')));
  ok(!/Alpe d’Huez/.test(t), 'kein Alpe-Block'); ok(!/Schwellenleistung/.test(t), 'keine Schwellenleistung im Kopf der Bestwerte'); ok(!/FTP \d+ W/.test(rgTxt(rgAbschn(h, 'Monat für Monat'))), 'keine FTP-Marke in den Monaten');
  ok(!/stärker geworden|Leistung gehalten|nachgegeben/.test(t), 'Jahressatz ohne Leistung: ' + t.slice(-260)); rgSauber(h, '2025');
  /* Gegenprobe 2026: Schwelle bekannt */
  h = rgJahr(a, 2026); t = rgTxt(h); ok(/Schwelle \(FTP\) 245 W/.test(t) && /Alpe d’Huez/.test(t), '2026 mit beidem');
  ok(!/Du 2025/.test(rgTxt(rgAbschn(h, 'Alpe d’Huez'))), 'Alpe 2026 ohne Zeile für 2025: ' + rgTxt(rgAbschn(h, 'Alpe d’Huez'))); ok(!/2025: \d+ W/.test(rgTxt(rgAbschn(h, 'Deine Bestwerte')).replace(/.*Schwelle \(FTP\)/, '')), 'Schwelle ohne Vorjahreswert'); a.noErrors();
});

test('F85 FTP im Jahresverlauf: erster Eintrag mitten im Jahr – keine Aussage gegen einen Jahresbeginn, zu dem nichts bekannt war', async () => {
  const satz = h => (rgTxt(h).match(/Dein Jahr in einem Satz: (.*?\.)/) || [])[1] || '', bad = [];
  /* erster FTP-Eintrag am 1.3.2025 mit 215 W, heute 245 W. Für den 1.1.2025 gibt es keinen Wert: Ein Vergleich mit der heutigen FTP wäre erfunden */
  const a = await rgApp(); let h = rgJahr(a, 2025); if (/nachgegeben|stärker geworden|gehalten/.test(satz(h))) bad.push('heute 245 W, 2025 ab März 215 W: „' + satz(h) + '“'); a.noErrors();
  /* heute 200 W, 2025 ab März 215 W, ohne Vergleichsgruppe (dann steht der eigene Zuwachs im Kopf der Bestwerte) */
  const b = await rgApp({sex:'', ftp:200}, {ftpH:[{d:'2025-03-01', v:215}, {d:'2026-01-05', v:200}]}); h = rgJahr(b, 2025); eq(b.$("rgFtpDa('2025-01-01')"), false, 'Voraussetzung: zum Jahresbeginn 2025 ist keine Schwelle bekannt');
  if (/nachgegeben|stärker geworden|gehalten/.test(satz(h))) bad.push('heute 200 W, 2025 ab März 215 W: „' + satz(h) + '“');
  const k = rgTxt(rgAbschn(h, 'Deine Bestwerte im Vergleich')); if (/Schwellenleistung seit Jahresbeginn/.test(k)) bad.push('Kopf der Bestwerte: „' + k.slice(28, 75) + '“'); b.noErrors();
  eq(bad, [], 'Aussagen über die Leistung seit Jahresbeginn ohne Wert zum Jahresbeginn');
});

test('F85 Abschnitte entfallen sauber: ohne Wattmesser, ohne Gewicht, ohne Geschlecht, ohne Vorjahr', async () => {
  const alle = ['Dein Jahr Woche für Woche', 'So weit bist du gefahren', 'So hoch bist du geklettert', 'Deine Fitness übers Jahr', 'Gegen dein Vorjahr', 'Deine Bestwerte im Vergleich', 'Alpe d’Huez', 'Monat für Monat', 'Das steckt dahinter', 'Ausblick auf 2027'];
  const da = h => alle.filter(t => rgAbschn(h, t));
  const v = await rgApp(); let h = rgJahr(v, 2026); eq(da(h), alle, 'vollständiger Datensatz: alle Abschnitte in der Reihenfolge des Entwurfs');
  ok(alle.every((t, i) => !i || h.indexOf(t) > h.indexOf(alle[i - 1])), 'Reihenfolge'); rgSauber(h, 'voll'); v.noErrors();
  /* ohne Wattmesser: keine Bestwerte, kein Alpe, keine Arbeit am Pedal, kein Satz zur Leistung */
  const w = await rgApp({noPwr:true}, {ohneMm:true, np:0}); h = rgJahr(w, 2026); eq(da(h), alle.filter(t => !/Bestwerte|Alpe/.test(t)), 'ohne Wattmesser');
  let t = rgTxt(h); ok(!/W\/kg|\d W\b|kWh|Waschg|Pizz|FTP|Schwelle|stärker geworden|Leistung/.test(t), 'ohne Watt keine Leistungsangaben: ' + (t.match(/.{40}(W\/kg|\d W\b|kWh|Waschg|Pizz|FTP|Schwelle|stärker geworden|Leistung).{20}/) || [''])[0]);
  ok(/Tage am Stück im Sattel/.test(t) && /Kurbelumdrehungen/.test(t), 'Alltag ohne Watt: Zeit und Kurbelumdrehungen bleiben'); rgSauber(h, 'ohne Watt'); rgSauber(rgMonat(w, '2026-10'), 'ohne Watt, Monat'); w.noErrors();
  /* ohne Gewicht: nur Watt und Vorjahr, kein Alpe */
  const g = await rgApp({}, {ohneGewicht:true}); ok(!(g.$('S.p.weight') > 0), 'Voraussetzung: kein Gewicht'); h = rgJahr(g, 2026); eq(da(h), alle.filter(t => !/Alpe/.test(t)), 'ohne Gewicht'); t = rgTxt(rgAbschn(h, 'Deine Bestwerte im Vergleich'));
  ok(/1 Minute 520 W 2025: 480 W/.test(t), 'Watt und Vorjahr: ' + t); ok(!/W\/kg|Stufe |Weltklasse|Untrainiert|Einstieg|%/.test(t), 'keine W/kg, keine Stufe: ' + t);
  ok(/Mit deinem Gewicht ordnet die App deine Werte in Stufen ein/.test(t), 'Hinweis auf das Gewicht'); ok(/Schwellenleistung/.test(t), 'Kopf mit dem eigenen Fortschritt: ' + t); rgSauber(h, 'ohne Gewicht'); g.noErrors();
  /* ohne Geschlecht: Erwachsene allgemein, keine Prozentzahl */
  const o = await rgApp({sex:''}); eq(o.$('cmpGroup(S.p)'), '', 'Voraussetzung: keine Vergleichsgruppe'); h = rgJahr(o, 2026); eq(da(h), alle, 'ohne Geschlecht'); t = rgTxt(rgAbschn(h, 'Deine Bestwerte im Vergleich'));
  ok(/Stufen für Erwachsene allgemein/.test(t), t); ok(!/%/.test(t) && !/Weltklasse-Werts/.test(t), 'keine Prozent-Aussage: ' + t); ok(!/Männer|Frauen/.test(t), t);
  /* Mittel der Tabellen (F88): 1 min 520 W / 75 kg = 6,93 W/kg, Grenzen 5,9 und 7,85 → Ambitioniert; 5 s 12,0 W/kg, Grenzen 10,8 und 15,2 → Ambitioniert */
  ok(/1 Minute 520 W 6,9 W\/kg Stufe Ambitioniert/.test(t), t); ok(/5 Sekunden \(Sprint\) 900 W 12,0 W\/kg Stufe Ambitioniert/.test(t), t); t = rgTxt(rgAbschn(h, 'Alpe d’Huez')); ok(/Untrainiert, gerechnet über 2:00/.test(t), 'allgemein: untrainiert über 2 Std.: ' + t); rgSauber(h, 'ohne Geschlecht'); o.noErrors();
  /* ohne Vorjahr */
  const n = await rgApp({}, {ohneVorjahr:true, ftpH:[{d:'2026-01-05', v:230}, {d:'2026-06-01', v:245}]}); h = rgJahr(n, 2026); eq(da(h), alle.filter(t => !/Vorjahr/.test(t)), 'ohne Vorjahr'); t = rgTxt(h);
  ok(!/2025/.test(t.replace(/01\.01\.2026/g, '')), 'kein Bezug auf 2025: ' + (t.match(/.{50}2025.{30}/) || [''])[0]); ok(/Im Schnitt \d+:\d\d Std\. pro Woche\./.test(t), 'Kopf ohne Vergleich'); rgSauber(h, 'ohne Vorjahr'); n.noErrors();
});

test('F85 wenig Daten: eine einzige Fahrt, leeres Jahr, leerer Monat', async () => {
  const a = await boot(); makePlan(a, RG_D); rgRides(a, [['2026-08-15', 42, 1.5, 380, 170, 0]]);
  let h = rgJahr(a, 2026), t = rgTxt(h); rgSauber(h, 'eine Fahrt'); ok(/42 km 1:30 Stunden 380 Höhenmeter 1 Fahrt /.test(t), 'Kopf mit Einzahl: ' + t.slice(0, 200)); ok(!/1 Fahrten/.test(t));
  ok(!rgAbschn(h, 'Deine Fitness übers Jahr') && !rgAbschn(h, 'Gegen dein Vorjahr') && !rgAbschn(h, 'Dein Jahr in Wochen'), 'Kurve und Vorjahr entfallen bei einer Fahrt');
  /* 170 W × 5.400 s × 0,92 = 845 kJ = 0,23 kWh → 16 Smartphone-Ladungen (0,015 kWh); für Tage, Arbeitstage und Pizzen reicht es nicht */
  eq(rgTxt(rgAbschn(h, 'Das steckt dahinter')), 'Das steckt dahinter 16 Smartphone-Ladungen etwa, gerechnet aus deiner Arbeit am Pedal (0,2 kWh)', 'Alltag: nur was die Daten hergeben');
  ok(rgAbschn(h, 'So weit bist du gefahren') && rgAbschn(h, 'So hoch bist du geklettert') && rgAbschn(h, 'Monat für Monat'), 'Strecke, Höhe und Monate bleiben'); ok(/Dein stärkster Monat war der August mit 1:30 Std\./.test(t), t);
  h = rgMonat(a, '2026-08'); t = rgTxt(h); rgSauber(h, 'eine Fahrt, Monat'); ok(/42 km/.test(t) && /1 Fahrt /.test(t) && /An 1 Tag warst du auf dem Rad\./.test(t), t.slice(0, 220)); ok(!rgAbschn(h, 'Deine Fitness'), 'keine Kurve aus einer Fahrt');
  /* sehr kurze Fahrt: unter 10 km keine Route, unter 300 Hm keine Berge */
  a.$("S.arch = [{id:'k', d:'2026-08-15', n:'Kurz', km:6, hm:40, sec:1200, tss:10, np:0}]; save()"); h = rgJahr(a, 2026); rgSauber(h, 'kurze Fahrt'); ok(!rgAbschn(h, 'So weit bist du gefahren') && !rgAbschn(h, 'So hoch bist du geklettert'), 'ohne Route und Berge');
  /* leeres Jahr, leerer Monat */
  h = rgJahr(a, 2024); t = rgTxt(h); ok(/bis 31\. Dez\. 2024 Der Anfang/.test(t) && /noch kaum Fahrten gespeichert/.test(t), t); eq((h.match(/<section/g) || []).length, 1, 'nur der Kopf'); ok(/id="fx-rgk"/.test(h), 'Anker für den Hinweis bleibt'); rgSauber(h, 'leeres Jahr');
  h = rgMonat(a, '2026-02'); t = rgTxt(h); ok(/Februar 2026 Ein ruhiger Monat/.test(t) && /keine Fahrten gespeichert/.test(t), t); rgSauber(h, 'leerer Monat');
  a.$('S.arch = []; save()'); rgSauber(rgJahr(a, 2026), 'ohne Archiv'); rgSauber(rgMonat(a, '2026-11'), 'ohne Archiv, Monat'); eq(a.$('elogRead().length'), 0, 'Fehlerprotokoll leer'); a.noErrors();
});

test('F85 Monat: vor dem 7. kein „In 0 von 0 Abschnitten“; Einschwingphase ohne „+x seit Monatsbeginn“ und ohne „fitter gemacht“', async () => {
  /* 5.11.: noch kein Abschnitt des Monats abgeschlossen */
  const a = await boot({now:at(2026, 11, 5)}); makePlan(a, RG_D); rgRides(a, [...rgJe('2026-06-06', '2026-10-31', [5], 60, 2), ['2026-11-01', 40, 1.5], ['2026-11-03', 40, 1.5], ['2026-11-04', 40, 1.5]]);
  let h = rgMonat(a, '2026-11'), t = rgTxt(rgAbschn(h, 'Woche für Woche')); eq(t, 'Woche für Woche Deine Stunden je Abschnitt des Monats.', 'vor dem 7.'); ok(!/\d von \d+ Abschnitt/.test(rgTxt(h))); rgSauber(h, 'vor dem 7.');
  a.setNow(at(2026, 11, 7)); t = rgTxt(rgAbschn(rgMonat(a, '2026-11'), 'Woche für Woche')); ok(/In 1 von 1 Abschnitten warst du länger unterwegs als im Oktober \(Umriss\)\./.test(t), 'am 7.: ' + t);
  /* abgeschlossener Monat: alle Abschnitte zählen */
  t = rgTxt(rgAbschn(rgMonat(a, '2026-10'), 'Woche für Woche')); ok(/In \d von 5 Abschnitten|In jedem Abschnitt|Deine Stunden je Abschnitt/.test(t), t); a.noErrors();
  /* Einschwingphase: erste Fahrt überhaupt am 20.10., der November beginnt keine sechs Wochen danach. Oktober hat mehr Stunden (kein „stärkster Monat“) */
  const rides = [...rgJe('2026-10-20', '2026-10-31', [0, 1, 2, 3, 4, 5, 6], 60, 3, [null, 150, 0, 10]), ...rgJe('2026-11-01', '2026-11-28', [0, 1, 2, 3, 4, 5, 6], 30, 1, [null, 200, 0, 100])];
  const start = async vor => { const x = await boot({now:at(2026, 11, 9)}); makePlan(x, RG_D); x.$('[1, 2, 3, 6].forEach(i => { S.done[i] = true; }); save()'); x.setNow(at(2026, 11, 28)); x.page(null); x.$('[1, 2, 3].forEach(i => { S.done[i] = true; }); save()'); rgRides(x, [...vor, ...rides]); return x; };
  const e = await start([]); h = rgMonat(e, '2026-11'); t = rgTxt(h); const f = rgTxt(rgAbschn(h, 'Deine Fitness'));
  ok(e.$("rcCtl('2026-11-28') > rcCtl('2026-10-31') + 3"), 'Voraussetzung: Wert ist im Monat deutlich gestiegen'); ok(f, 'Abschnitt Fitness da');
  ok(/^Deine Fitness \d+ am 28\. November /.test(f), 'nur der Wert mit Datum: ' + f); ok(!/seit Monatsbeginn|[+−]\d/.test(f), 'keine Differenz: ' + f); ok(/erste sechs Wochen: Wert schwingt sich ein/.test(f), 'Legende: ' + f);
  ok(!/fitter gemacht/.test(t), 'Überschrift: ' + t.slice(0, 120)); ok(/November 2026 Dein Monat im Überblick/.test(t), t.slice(0, 120)); ok(/Fitness ist deine Belastung der letzten sechs Wochen\./.test(f)); rgSauber(h, 'Einschwingen'); e.noErrors();
  /* Gegenprobe: erste Fahrt schon im Juni → Differenz und Überschrift */
  const g = await start([['2026-06-01', 50, 2]]); h = rgMonat(g, '2026-11'); t = rgTxt(h); const d = g.$("rcCtl('2026-11-28') - rcCtl('2026-10-31')");
  ok(new RegExp(`^Deine Fitness \\d+ \\+${d} seit Monatsbeginn`).test(rgTxt(rgAbschn(h, 'Deine Fitness'))), 'Differenz +' + d + ': ' + rgTxt(rgAbschn(h, 'Deine Fitness'))); ok(/Ein Monat, der dich fitter gemacht hat/.test(t), t.slice(0, 120)); g.noErrors();
});

test('F85 Fachregeln im Text: „Fitness“ statt „Form“, kein „Tour-Sieger“, Everest mit Höhe, Stilfser Joch, FTP-Hinweis, Alter ab 40, Weltklasse-Anteil', async () => {
  const a = await rgApp(); let h = rgJahr(a, 2026), t = rgTxt(h);
  ok(/Deine Fitness übers Jahr/.test(t) && !/Deine Form/.test(t), 'Begriff Fitness'); ok(/Fitness ist deine Belastung der letzten sechs Wochen; höchster Wert: \d+ am \d+\. \w+\./.test(t), 'nur Beschreibung');
  ok(!/Tour-Sieger|pünktlich zum Rennen|Erkältung|verbrannt|verdient|abtrainiert/.test(t), 'verbotene Wendungen: ' + (t.match(/.{30}(Tour-Sieger|pünktlich zum Rennen|Erkältung|verbrannt|verdient|abtrainiert).{20}/) || [''])[0]);
  /* 42.000 Hm: 42000 / 8849 = 4,7; 42000 / 1850 = 22 */
  ok(/4,7 × Mount Everest 42\.000 Höhenmeter/.test(t), t.slice(300, 700)); ok(/Das ist 4,7-mal die Höhe des Mount Everest \(8\.849 m über dem Meer\), oder 22-mal das Stilfser Joch von Prad aus\./.test(t));
  ok(/Luftlinie/.test(rgTxt(rgAbschn(h, 'So weit bist du gefahren'))), 'Strecke als Luftlinie benannt');
  /* 245 W / 75 kg = 3,27 W/kg; 3,27 / 6,4 = 51 % */
  ok(/etwa 51 % eines Weltklasse-Werts pro Kilogramm \(6,4 W\/kg\)/.test(t), 'Anteil mit „etwa“ und ganzen Prozent'); ok(/Stufen für Männer nach der Erfahrungstabelle von Allen, Coggan und McGregor; Sprint und 1 Minute an Fahrdaten von Fahrern mit Wattmesser angepasst\./.test(t));
  ok(/beeindruckend konsequent/.test(t), 'bei belegter Planerfüllung'); ok(!/FTP womöglich veraltet/.test(t) && !/Die Skala kennt kein Alter/.test(t), 'ohne Anlass keine Hinweise');
  /* FTP womöglich veraltet: 0,95 × 280 W = 266 W liegt mehr als 3 % über 245 W; nur aus den letzten 90 Tagen */
  rgMm(a, 'neu', '2026-10-10', {1200:280}); t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich')); ok(/FTP womöglich veraltet/.test(t), '20-min-Wert vom 10.10.: ' + t); ok(/Schwelle \(FTP\) 245 W/.test(t), 'FTP bleibt die eingestellte, nie der 20-min-Wert');
  a.$("delete S.mm.neu; save()"); rgMm(a, 'alt', '2026-05-10', {1200:280}); ok(!/FTP womöglich veraltet/.test(rgTxt(rgJahr(a, 2026))), 'Wert älter als 90 Tage: kein Hinweis');
  rgMm(a, 'knapp', '2026-10-10', {1200:265}); ok(!/FTP womöglich veraltet/.test(rgTxt(rgJahr(a, 2026))), '0,95 × 265 = 252 W liegt keine 3 % über 245 W');
  /* Alter */
  a.$('S.p.birthYear = S.d.birthYear = 1986; save()'); ok(/Die Skala kennt kein Alter\. Spitzenwerte sinken auch bei Trainierten um etwa 5 bis 10 % pro Jahrzehnt\./.test(rgTxt(rgJahr(a, 2026))), '40 Jahre');
  a.$('S.p.birthYear = S.d.birthYear = 1987; save()'); ok(!/Die Skala kennt kein Alter/.test(rgTxt(rgJahr(a, 2026))), '39 Jahre'); a.noErrors();
  /* Frauen: 5,7 W/kg; „beeindruckend konsequent“ nur bei mindestens 85 % */
  const W = {}; for (let w = 1; w <= 44; w++) W[w] = [4, 3, 0]; const f = await rgApp({sex:'f'}, {W}); t = rgTxt(rgJahr(f, 2026));
  ok(/eines Weltklasse-Werts pro Kilogramm \(5,7 W\/kg\)/.test(t) && /Stufen für Frauen/.test(t), 'Frauen'); ok(!/beeindruckend konsequent/.test(t) && /meistens drangeblieben/.test(t), '75 % erfüllt: ' + t.slice(-260)); f.noErrors();
});

test('F85 Alltag „Das steckt dahinter“: von Hand gerechnet, Zusatz unter 80 % Abdeckung, Kurbelumdrehungen nur mit Trittfrequenz, nicht im Monat', async () => {
  /* 10 Fahrten zu je 4 Std. mit 200 W: 40 Std. = 1,7 Tage = 5 Arbeitstage. Arbeit 200 × 144.000 s × 0,92 = 26.496 kJ = 7,4 kWh → 10,5 Waschgänge (0,7 kWh), 31 Pizzen (850 kcal) */
  const a = await boot(); makePlan(a, RG_D); rgRides(a, rgJe('2026-05-02', '2026-07-04', [5], 100, 4, [null, 200, 0]));
  let t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Das steckt dahinter'));
  ok(/1,7 Tage am Stück im Sattel \(40 Std\.\)/.test(t), t); ok(/5 Arbeitstage zu je 8 Stunden/.test(t), t); ok(/11 Waschgänge etwa, gerechnet aus deiner Arbeit am Pedal \(7,4 kWh\)/.test(t), t);
  ok(/31 Pizzen Energie von etwa 31 Pizzen Margherita \(26\.000 kcal\)/.test(t), t); ok(!/Kurbelumdrehungen/.test(t), 'ohne Trittfrequenz keine Kurbelumdrehungen'); ok(!/Wattmesser/.test(t), 'volle Abdeckung ohne Zusatz');
  /* Trittfrequenz 90 auf allen Fahrten: 90 × 2.400 Min. = 216.000 → zwei gültige Stellen */
  a.$('S.arch.forEach(x => { x.cad = 90; }); save()'); t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Das steckt dahinter')); ok(/220\.000 Kurbelumdrehungen$/.test(t), t);
  /* nur 5 von 10 Fahrten mit Watt und Trittfrequenz (50 %): Zusatz */
  a.$('S.arch.forEach((x, i) => { if (i % 2) { x.np = 0; delete x.cad; } }); save()'); t = rgTxt(rgAbschn(rgJahr(a, 2026), 'Das steckt dahinter'));
  ok(/gerechnet aus deiner Arbeit am Pedal \(3,7 kWh\), in deinen Fahrten mit Wattmesser/.test(t), t); ok(/Kurbelumdrehungen, in deinen Fahrten mit Trittfrequenz/.test(t), t); ok(/\d+ Liter Wasser gekocht/.test(t), '3,7 kWh: kleinere Einheit: ' + t);
  /* Monat: keine Pizza, kein Alltag-Abschnitt */
  const m = rgTxt(rgMonat(a, '2026-06')); ok(!/Pizz|Waschg|Das steckt dahinter|kcal/.test(m), 'Monat ohne Pizza'); ok(!/verbrannt|verdient|abtrainiert|Gewicht/.test(t + m)); a.noErrors();
});

test('F85 Englisch: Jahr und Monat ohne deutsche Reste, „Prato allo Stelvio“', async () => {
  const DE = /[äöüÄÖÜß]|\b(und|der|die|das|den|dem|von|bis|mit|ohne|im|am|auf|für|ist|bist|warst|du|dein|deine|deinem|deiner|dich|Jahr|Woche|Wochen|Monat|Stunden|Std|Fahrt|Fahrten|gefahren|geklettert|krank|weniger|mehr|als|geplant|Strich|Schwelle|Stufe|Sekunden|Minute|Minuten|Bestwerte|Bestwert|Vergleich|Vorjahr|Luftlinie|etwa|gerechnet|Untrainiert|Einstieg|Ambitioniert|Weltklasse|Rekord|Ausblick|Satz|Tage|Tag|Arbeitstage|Pizzen|Umriss|Abschnitt|Abschnitten|Okt|Dez|Mai|Januar|Februar|Juni|Juli|Oktober|Dezember|Saison|planen|heute|Kilometer|noch|fehlen|Richtung|hinaus|Ziel|steht)\b/;
  const pruef = (app, was) => { const t = app.innerText.replace(/\s+/g, ' '), svg = [...app.querySelectorAll('svg text, svg[aria-label]')].map(e => e.tagName === 'text' ? e.textContent : e.getAttribute('aria-label')).join(' | ');
    for (const [wo, x] of [['Text', t], ['Grafik', svg]]) { const m = x.match(DE); ok(!m, `${was}, ${wo}: deutscher Rest „${m && m[0]}“ in „${m ? x.slice(Math.max(0, m.index - 50), m.index + 50) : ''}“`); } return t; };
  const a = await rgApp(); a.$("S.p.exe = {'1-1':{score:90, verdict:'ok', plan:'Grundlage Z2', dr:1, rid:'q', sec:7200, a:{day:'2026-10-13', sec:7200}, pr:[{k:'m5', l:'5 min', w:340, was:330}]}}; save()"); await a.en();
  let t = pruef(rgSeite(a, 'rc-y', 'rcSel.y = 2026'), 'Jahr 2026');
  ok(/from Prato allo Stelvio/.test(t), 'Stilfser Joch: ' + (t.match(/.{60}Stelvio.{30}/) || [''])[0]); ok(/Your year in one sentence|year in one sentence/i.test(t), 'Jahressatz übersetzt'); ok(/You got 14% stronger and were impressively consistent\./.test(t), t.slice(-300));
  ok(/of a world-class value per kilogram \(6\.4 W\/kg\)/.test(t), 'Dezimalpunkt'); ok(/4,200|4\.200/.test(t), 'Kilometer'); ok(/Tour leaders 2022/.test(t) && /Sick break/.test(t), 'Bezug und Krankheitspause');
  pruef(rgSeite(a, 'rc-y', 'rcSel.y = 2025'), 'Jahr 2025'); t = pruef(rgSeite(a, 'rc-m', "rcSel.m = '2026-10'"), 'Oktober'); ok(/Mon\s*Tue\s*Wed\s*Thu\s*Fri\s*Sat\s*Sun/.test(t), 'Wochentage'); ok(/Best execution/.test(t) && /Record 5 min|best value of the month/i.test(t), 'Beste Umsetzung und Bestwert: ' + t.slice(0, 400));
  pruef(rgSeite(a, 'rc-m', "rcSel.m = '2026-11'"), 'November'); pruef(rgSeite(a, 'rc-m', "rcSel.m = '2026-03'"), 'März'); pruef(rgSeite(a, 'rc-y', 'rcSel.y = 2024'), 'leeres Jahr'); pruef(rgSeite(a, 'rc-m', "rcSel.m = '2024-05'"), 'leerer Monat');
  eq(a.$('elogRead().length'), 0, 'Fehlerprotokoll leer'); a.noErrors();
  /* ohne Geschlecht, Frauen, ohne Gewicht, ohne Wattmesser */
  for (const [d, o, was] of [[{sex:''}, {}, 'ohne Geschlecht'], [{sex:'f'}, {}, 'Frauen'], [{}, {ohneGewicht:true}, 'ohne Gewicht'], [{noPwr:true}, {ohneMm:true, np:0}, 'ohne Wattmesser']]) { const b = await rgApp(d, o); await b.en(); pruef(rgSeite(b, 'rc-y', 'rcSel.y = 2026'), was); pruef(rgSeite(b, 'rc-m', "rcSel.m = '2026-10'"), was + ', Monat'); b.noErrors(was); }
});

test('F85 „Dein Jahr in einem Satz“: Bausteine in Deutsch und Englisch (Leistung, Planerfüllung, Rennen)', async () => {
  const satz = a => { const h = rgJahr(a, 2026), m = /Dein Jahr in einem Satz:<\/b>\s*<span data-noi18n>(.*?)<\/span>/.exec(h); return m ? m[1] : 'FEHLT: ' + rgTxt(h).slice(-200); };
  const W = (nd, sick) => { const o = {}; for (let w = 1; w <= 44; w++) o[w] = [4, nd, sick && w < 8 ? 2 : 0]; return o; };
  const RENNEN = n => `S.p.subs = ${JSON.stringify([{id:'r1', name:'Kriterium', date:'2026-05-10', prio:'B'}, {id:'r2', name:'Bergrennen', date:'2026-07-12', prio:'B'}].slice(0, n))}; S.d.subs = S.p.subs; save()`;
  const F = {plus:[{d:'2025-03-01', v:215}, {d:'2026-06-01', v:245}], gleich:[{d:'2025-03-01', v:243}, {d:'2026-06-01', v:245}], minus:[{d:'2025-03-01', v:260}, {d:'2026-06-01', v:245}]};
  const lagen = [[F.plus, W(4), 0, {}, 'Du bist 14 % stärker geworden und warst dabei beeindruckend konsequent.', 'You got 14% stronger and were impressively consistent.'],
    [F.plus, W(3), 1, {}, 'Du bist 14 % stärker geworden und bist meistens drangeblieben, mit einem Rennen als Höhepunkt.', 'You got 14% stronger and mostly stuck with it, with one race as the highlight.'],
    [F.gleich, W(2), 2, {}, 'Du hast deine Leistung gehalten, auch wenn nicht jede Woche lief, mit 2 Rennen als Höhepunkten.', 'You held your performance, even if not every week went to plan, with 2 races as highlights.'],
    [F.minus, W(2), 0, {}, 'Deine Leistung hat etwas nachgegeben und nicht jede Woche lief nach Plan.', 'Your performance dropped slightly and not every week went to plan.'],
    [F.plus, W(4), 1, {noPwr:true}, 'Du warst beeindruckend konsequent, mit einem Rennen als Höhepunkt.', 'You were impressively consistent, with one race as the highlight.'],
    [F.plus, W(2), 0, {noPwr:true}, 'Nicht jede Woche lief nach Plan.', 'Not every week went to plan.']];
  for (const [ftpH, w, n, d, de, en] of lagen) { const a = await rgApp(d, {ftpH, W:w}); a.$(RENNEN(n)); const s = satz(a);
    eq(s, de, 'Deutsch'); await a.en(); eq(satz(a), en, 'Englisch'); ok(!/[äöüß]| und | mit | du /i.test(satz(a)), 'kein Deutsch im englischen Satz'); a.noErrors(); }
  /* ohne Plan und ohne Wattmesser: Zahlen statt Wertung */
  const z = await boot(); makePlan(z, {...RG_D, noPwr:true}); z.$('S.p.wh = {}; save()'); rgRides(z, rgJe('2025-05-03', '2025-08-30', [5], 60, 2)); const h = z.$('rcYear(2025)'), m = /Dein Jahr in einem Satz:<\/b>\s*<span data-noi18n>(.*?)<\/span>/.exec(h);
  eq(m && m[1].replace(/\u00a0/g, ' '), '1.080 km und 36:00 Std. im Sattel.', 'ohne Plan im Jahr'); await z.en(); eq((/<span data-noi18n>([^<]*in the saddle\.)<\/span>/.exec(z.$('rcYear(2025)')) || [])[1], '1,080 km and 36:00 h in the saddle.'); z.noErrors();
});

test('F85 „Dein Jahr in einem Satz“: Leistung gesunken und Plan gut erfüllt – der Satz bleibt grammatisch (Deutsch und Englisch)', async () => {
  const satz = a => { const m = /Dein Jahr in einem Satz:<\/b>\s*<span data-noi18n>(.*?)<\/span>/.exec(rgJahr(a, 2026)); return m ? m[1] : 'FEHLT'; }, bad = [];
  for (const nd of [4, 3]) { const W = {}; for (let w = 1; w <= 44; w++) W[w] = [4, nd, 0]; const a = await rgApp({}, {ftpH:[{d:'2025-03-01', v:260}, {d:'2026-06-01', v:245}], W});
    const de = satz(a); ok(/nachgegeben/.test(de), 'Voraussetzung: Leistung gesunken: ' + de);
    /* „Deine Leistung hat … nachgegeben und warst / bist …“: dem zweiten Teil fehlt das „du“ */
    if (/nachgegeben und (warst|bist)\b/.test(de)) bad.push(de); await a.en(); const en = satz(a); if (/dropped slightly and (were|mostly)\b/.test(en)) bad.push(en); a.noErrors(); }
  eq(bad, [], 'Sätze ohne Satzgegenstand im zweiten Teil');
});

test('F85 Seiten: kein NaN oder undefined, kein Eintrag im Fehlerprotokoll, 375 pt ohne waagerechtes Überlaufen (hell, dunkel, Englisch)', async () => {
  const lagen = [[{}, {}, 'voll'], [{sex:''}, {}, 'ohne Geschlecht'], [{}, {ohneGewicht:true}, 'ohne Gewicht'], [{noPwr:true}, {ohneMm:true, np:0}, 'ohne Wattmesser'], [{eventName:'Internationaler Alpen-Radmarathon Dreiländergiro'}, {ohneVorjahr:true}, 'langer Eventname']];
  for (const [d, o, was] of lagen) { const a = await rgApp(d, o); a.$("S.p.exe = {'1-1':{score:90, verdict:'ok', plan:'Grundlage Z2', dr:1, rid:'q', sec:7200, a:{day:'2026-10-13', sec:7200}, pr:[{k:'m5', l:'5 min', w:340, was:330}]}}; save()");
    a.f.style.width = '375px'; a.f.parentNode.style.width = '375px';
    try { const D = a.w.document, seiten = [['rc-y', 'rcSel.y = 2026'], ['rc-y', 'rcSel.y = 2025'], ['rc-m', "rcSel.m = '2026-10'"], ['rc-m', "rcSel.m = '2026-11'"], ['rc-m', "rcSel.m = '2026-03'"]];
      const passt = wo => { const W = D.documentElement.clientWidth; ok(W <= 375, 'Breite 375'); ok(D.documentElement.scrollWidth <= W, `${wo}: Seite waagerecht verschiebbar (${D.documentElement.scrollWidth} > ${W})`);
        D.querySelectorAll('#app section').forEach(s => { const r = s.getBoundingClientRect(); ok(r.left >= -.5 && r.right <= W + .5, `${wo}: Abschnitt ragt hinaus (${Math.round(r.left)}–${Math.round(r.right)}): ${s.textContent.slice(0, 40)}`);
          s.querySelectorAll('p, b, span, svg.rg-g, .rg-lt, .rg-rn > div, .rg-kal > div, .rg-mo > div, .rg-al').forEach(e => { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 1 || q.left < r.left - 1)) throw new Fail(`${wo}: Inhalt ragt aus dem Abschnitt (${Math.round(q.left)}–${Math.round(q.right)} von ${Math.round(r.left)}–${Math.round(r.right)}): ${(e.textContent || e.getAttribute('aria-label') || '').slice(0, 50)}`); }); });
        const html = D.getElementById('app').innerHTML; rgSauber(html, wo); ok(!/="[^"]*(NaN|undefined)[^"]*"/.test(html), wo + ': Platzhalter in einem Attribut'); };
      for (const [k, sel] of seiten) { rgSeite(a, k, sel); await a.tick(20); passt(`${was}, ${sel}`); }
      a.$("document.documentElement.classList.add('dark')"); rgSeite(a, 'rc-y', 'rcSel.y = 2026'); await a.tick(20); passt(was + ', dunkel'); a.$("document.documentElement.classList.remove('dark')");
      await a.en(); for (const [k, sel] of seiten.slice(0, 3)) { rgSeite(a, k, sel); await a.tick(20); passt(`${was}, englisch, ${sel}`); }
    } finally { a.f.style.width = ''; a.f.parentNode.style.width = ''; }
    eq(a.$('elogRead().map(x => x.m + " @ " + x.at)'), [], was + ': Fehlerprotokoll'); a.noErrors(was); }
});

test('F85 Altdaten und Hinweis: alter Stand ohne neue Felder, „Wusstest du schon?“ springt zum Kopf des Jahresrückblicks', async () => {
  /* Archiv aus alten Versionen: ohne Trittfrequenz, ohne Uhrzeit, ohne NP; Plan ohne Wochenbilanzen und ohne FTP-Verlauf; kein Leistungsprofil */
  const a = await boot(); makePlan(a, RG_D); a.$(`S.arch = ${JSON.stringify(rgJe('2025-03-01', '2026-11-07', [5], 55, 2).map((r, i) => ({id:'o' + i, d:r[0], n:'Alt', km:r[1], hm:400, sec:7200, tss:90})))}; delete S.p.wh; delete S.p.ftpH; delete S.mm; delete S.wf; save()`);
  for (const y of [2025, 2026]) { const h = rgJahr(a, y); rgSauber(h, 'Altdaten ' + y); ok(/So weit bist du gefahren/.test(h) && /Monat für Monat/.test(h), 'Altdaten ' + y); ok(!/Kurbelumdrehungen|Waschg/.test(rgTxt(h)), 'ohne Trittfrequenz und NP keine Vergleiche daraus'); }
  rgSauber(rgMonat(a, '2026-10'), 'Altdaten Monat'); eq(a.$('elogRead().length'), 0, 'Fehlerprotokoll leer');
  /* alter gespeicherter Stand neu geladen */
  const b = await boot({store:a.store()}); b.page(null); const app = rgSeite(b, 'rc-y', 'rcSel.y = 2026'); ok(app.querySelector('#fx-rgk'), 'Kopf da'); rgSauber(app.innerHTML, 'neu geladen'); eq(b.$('elogRead().length'), 0); b.noErrors();
  /* Hinweis */
  ok(b.$("DYK.some(x => x[0] === 'rgjahr' && /rgDyk\\(\\)/.test(x[3]) && x[1] && x[2])"), 'Hinweis mit Knopf'); b.page(null); b.$('DYK_FN.rgDyk()'); await b.tick(200);
  eq([b.$('pg'), b.$('rcSel.y')], ['rc-y', 2026]); const k = b.w.document.getElementById('fx-rgk'); ok(k && k.classList.contains('dyk-hit'), 'Kopf hervorgehoben');
  /* nur Fahrten aus dem Vorjahr: Hinweis öffnet das letzte Jahr mit Fahrten */
  b.$("S.arch = S.arch.filter(x => x.d < '2026-01-01'); save()"); b.page(null); b.$('DYK_FN.rgDyk()'); await b.tick(120); eq(b.$('rcSel.y'), 2025, 'letztes Jahr mit Fahrten'); b.noErrors(); a.noErrors();
});

/* F88: Stufengrenzen für 5 s und 1 min neu geeicht, neue Hinweise unter dem Block (f88-stufengrenzen-fachregeln). mm: Bestwerte vom 15.7.2026
   (älter als 90 Tage, damit „FTP womöglich veraltet“ nur erscheint, wo es der Fall vorsieht) */
/* F89: Das Gewicht steht seit dem 5.1.2026 mit Zeitstempel im Verlauf (Beleg), es ist am Tag der Bestwerte also bekannt. Ohne Beleg käme die
   Fußnote „Gewicht zu älteren Bestwerten nicht bekannt“ dazu; die prüft gewicht-bestwert.test.js (auch zusammen mit den F88-Hinweisen). */
const rgF88 = async (d, mm, o) => { const a = await rgApp({ftp:296, weight:87, ...(d || {})}, {ohneMm:true, ftpH:[{d:'2026-01-05', v:(d && d.ftp) || 296}], ...(o || {})});
  a.$(`S.wf = [{d:'2026-01-05', at:${at(2026, 1, 5)}, ftp:S.p.ftp, kg:S.p.weight}]; save()`); rgMm(a, 'n26', '2026-07-15', mm || {5:1200, 60:557, 300:374, 1200:331}); return a; };
const rgBw = a => rgAbschn(rgJahr(a, 2026), 'Deine Bestwerte im Vergleich'), rgFn = h => (String(h).match(/<p class="rg-fn2">/g) || []).length;
const RG_KURZ = /Kurze Bestwerte stammen meist nicht aus Vollgas-Versuchen\. Mit einem gezielten Sprint oder einer Minute am Limit liegst du oft höher\./, RG_KG = /Watt pro Kilogramm zählt am Berg\. In der Ebene und im Sprint zählen eher die Watt selbst\./, RG_ZUS = /; Sprint und 1 Minute an Fahrdaten von Fahrern mit Wattmesser angepasst\./;
test('F88 Beispiel des Nutzers (Mann, 87 kg): 5 s Ambitioniert, 1 min Hobby, 5 min Hobby, 20 min Ambitioniert, Schwelle Hobby', async () => {
  const a = await rgF88(); eq(a.$("mmKgAt('2026-07-15')"), 87, 'Voraussetzung: 87 kg'); const h = rgBw(a), t = rgTxt(h);
  /* 1200 / 87 = 13,79; 557 / 87 = 6,40 (unter 6,5); 374 / 87 = 4,30 (unter 4,4); 331 / 87 = 3,805 (ab 3,8); 296 / 87 = 3,40 (unter 3,6) */
  ok(/5 Sekunden \(Sprint\) 1\.200 W 13,8 W\/kg Stufe Ambitioniert/.test(t), t); ok(/1 Minute 557 W 6,4 W\/kg Stufe Hobby/.test(t), t); ok(/5 Minuten 374 W 4,3 W\/kg Stufe Hobby/.test(t), t);
  ok(/20 Minuten 331 W 3,8 W\/kg Stufe Ambitioniert/.test(t), t); ok(/Schwelle \(FTP\) 296 W 3,4 W\/kg Stufe Hobby/.test(t), t); ok(!/Stufe Einstieg|Untrainiert/.test(t), 'keine Zeile in der untersten Stufe: ' + t);
  ok(/Stufen für Männer nach der Erfahrungstabelle von Allen, Coggan und McGregor; Sprint und 1 Minute an Fahrdaten von Fahrern mit Wattmesser angepasst\./.test(t), t); ok(RG_KURZ.test(t) && RG_KG.test(t), 'beide Hinweise: ' + t); eq(rgFn(h), 3, 'drei Fußnoten');
  /* verglichen wird der ungerundete Wert: 328 W / 87 kg = 3,77 steht als „3,8 W/kg“ da und bleibt Hobby */
  a.$('delete S.mm.n26; save()'); rgMm(a, 'r26', '2026-07-15', {5:1200, 60:557, 300:374, 1200:328}); ok(/20 Minuten 328 W 3,8 W\/kg Stufe Hobby/.test(rgTxt(rgBw(a))), rgTxt(rgBw(a)));
  /* 1 min genau auf der Grenze: 565,5 W gibt es nicht, also 6,5 × 86 kg = 559 W */
  const b = await rgF88({weight:86}, {5:1200, 60:559, 300:374, 1200:331}); ok(/1 Minute 559 W 6,5 W\/kg Stufe Ambitioniert/.test(rgTxt(rgBw(b))), rgTxt(rgBw(b))); a.noErrors(); b.noErrors();
});

test('F88 Stufen 5 s und 1 min: genau auf und knapp unter der Grenze (Männer, Frauen), ohne Geschlecht das Mittel', async () => {
  const a = await boot(); makePlan(a, RG_D); const st = (v, t, g) => a.$('rgStufe')(v, t, g).i;
  const G = {m:{5:[7.7, 12.1, 17.1, 23.2], 60:[4.5, 6.5, 8.7, 10.7]}, f:{5:[6.0, 9.5, 13.3, 18.1], 60:[3.5, 5.3, 7.0, 8.7]}};
  for (const g of ['m', 'f']) for (const t of [5, 60]) G[g][t].forEach((v, i) => { eq(st(v, t, g), i + 1, `${g}, ${t} s, genau ${v}`); eq(st(v - .001, t, g), i, `${g}, ${t} s, knapp unter ${v}`); eq(st(v + .001, t, g), i + 1); });
  /* ohne Geschlecht: 5 s 6,85 | 10,8 | 15,2 | 20,65; 1 min 4,0 | 5,9 | 7,85 | 9,7 */
  const M = {5:[6.85, 10.8, 15.2, 20.65], 60:[4.0, 5.9, 7.85, 9.7]};
  for (const t of [5, 60]) M[t].forEach((v, i) => { near(a.$('mmBounds')(t, '').b[1 + 2 * i], v, 1e-9, `Mittel, ${t} s`); eq(st(v + .001, t, ''), i + 1, `ohne Angabe, ${t} s, ${v}`); eq(st(v - .001, t, ''), i, `ohne Angabe, ${t} s, knapp unter ${v}`); });
  /* Skalenende unverändert, Lage wächst mit dem Wert */
  eq([a.$('mmBounds')(5, 'm').top, a.$('mmBounds')(60, 'm').top, a.$('mmBounds')(5, 'f').top, a.$('mmBounds')(60, 'f').top], [25.2, 11.5, 19.4, 9.3]);
  for (const t of [5, 60]) { let vor = 0; for (let v = 2; v <= 26; v += .2) { const f = a.$('rgStufe')(v, t, 'm').f; ok(f >= vor && f >= .02 && f <= .98, `Lage wächst (${t} s, ${v})`); vor = f; } } a.noErrors();
});

test('F88 Hinweise: kurze Bestwerte nur mit Zeile 5 s oder 1 min, Gewichtshinweis ab 85 kg (Männer, ohne Angabe) bzw. 70 kg (Frauen), höchstens drei Fußnoten', async () => {
  const lang = {300:374, 1200:331}, kurz = {60:557, 300:374, 1200:331};
  /* Gewicht 84 / 85 kg, Frau 69 / 70 kg, ohne Angabe 84 / 85 kg */
  for (const [d, soll, was] of [[{weight:84}, false, 'Mann 84 kg'], [{weight:85}, true, 'Mann 85 kg'], [{weight:69, sex:'f'}, false, 'Frau 69 kg'], [{weight:70, sex:'f'}, true, 'Frau 70 kg'], [{weight:84, sex:''}, false, 'ohne Angabe 84 kg'], [{weight:85, sex:''}, true, 'ohne Angabe 85 kg']]) {
    const a = await rgF88(d, kurz), h = rgBw(a), t = rgTxt(h); eq(RG_KG.test(t), soll, was + ': ' + t.slice(-330)); ok(RG_KURZ.test(t) && RG_ZUS.test(t), was + ': kurze Zeile → Hinweis und Zusatz'); eq(rgFn(h), soll ? 3 : 2, was + ': Fußnoten'); a.noErrors(was); }
  /* keine Zeile 5 s oder 1 min: nur die Schwelle (ein 5-Minuten-Wert ergäbe über die Kurve auch eine Zeile für 1 Minute). Kein Zusatz, kein Hinweis auf kurze Bestwerte; Gewichtshinweis bleibt */
  const l = await rgApp({ftp:296, weight:87}, {ohneMm:true, ftpH:[{d:'2026-01-05', v:296}]}); let h = rgBw(l), t = rgTxt(h); ok(/Schwelle \(FTP\) 296 W 3,4 W\/kg Stufe Hobby/.test(t) && !/Minute|Sekunden/.test(t), 'Voraussetzung: nur die Schwelle: ' + t);
  ok(!RG_KURZ.test(t) && !/Fahrdaten/.test(t), 'ohne kurze Zeile: ' + t); ok(/Coggan und McGregor\. Watt pro Kilogramm/.test(t), 'Quelle ohne Zusatz, dann Gewicht: ' + t); eq(rgFn(h), 2); l.noErrors();
  /* aus 5 und 20 min abgeleitete Minute: keine Zeile, keine Stufe, kein Hinweis auf kurze Bestwerte */
  const ab = await rgF88({}, lang); t = rgTxt(rgBw(ab)); ok(!/1 Minute/.test(t) && /5 Minuten 374 W/.test(t) && !RG_KURZ.test(t) && !RG_ZUS.test(t), 'abgeleitete Minute bekommt keine Zeile und keine Stufe: ' + t); ab.noErrors();
  /* nur 5 s zählt auch als kurze Zeile */
  const s5 = await rgF88({weight:75}, {5:1100, 300:374, 1200:331}); t = rgTxt(rgBw(s5)); ok(RG_KURZ.test(t) && RG_ZUS.test(t) && !RG_KG.test(t), 'nur 5 s: ' + t); s5.noErrors();
  /* alles zusammen: 87 kg, 40 Jahre, FTP womöglich veraltet (0,95 × 331 = 314 W liegt über 1,03 × 296 = 305 W, Wert vom 10.10.) → drei Fußnoten, Gewichtshinweis entfällt, Alter steht in der Quellenzeile */
  const v = await rgF88({birthYear:1986}, {5:1200, 60:557, 300:374, 1200:300}); rgMm(v, 'neu', '2026-10-10', {1200:331}); h = rgBw(v); t = rgTxt(h); eq(rgFn(h), 3, 'höchstens drei: ' + t);
  ok(/FTP womöglich veraltet/.test(t) && RG_KURZ.test(t) && RG_ZUS.test(t), t); ok(!RG_KG.test(t), 'Gewichtshinweis hat die niedrigste Priorität: ' + t);
  ok(/angepasst\. Die Skala kennt kein Alter\. Spitzenwerte sinken auch bei Trainierten um etwa 5 bis 10 % pro Jahrzehnt\. Kurze Bestwerte/.test(t), 'Altershinweis in der Quellenzeile: ' + t); ok(/<p class="rg-fn2"><span data-noi18n>Stufen für Männer[^<]*<\/span> Die Skala kennt kein Alter\.[^<]*<\/p>/.test(h), 'ein Absatz');
  /* Englisch: derselbe Stand ohne deutsche Reste */
  await v.en(); let e = [...rgSeite(v, 'rc-y', 'rcSel.y = 2026').querySelectorAll('section')].map(x => x.innerText.replace(/\s+/g, ' ')).find(x => /Threshold \(FTP\)/.test(x)) || '';
  ok(/Levels for men from the experience-based table by Allen, Coggan and McGregor; sprint and 1 minute adjusted to ride data from riders with power meters\. The scale does not account for age\. Peak values drop by about 5 to 10% per decade even in trained riders\./.test(e), 'EN Quelle und Alter: ' + e);
  ok(/Short bests rarely come from all-out efforts\. A deliberate sprint or one minute at your limit often gives a higher value\./.test(e) && /FTP may be out of date/.test(e), 'EN Hinweise: ' + e); ok(!/[äöüß]|Stufe|Kurze|Skala|Watt pro|Fahrdaten|\b(und|der|die|das|mit|oft|am)\b/.test(e), 'EN ohne deutsche Reste: ' + e); v.noErrors();
  /* Englisch mit Gewichtshinweis; Frauen und ohne Angabe im Quellensatz */
  const m = await rgF88(); await m.en(); e = [...rgSeite(m, 'rc-y', 'rcSel.y = 2026').querySelectorAll('section')].map(x => x.innerText.replace(/\s+/g, ' ')).find(x => /Threshold \(FTP\)/.test(x)) || '';
  ok(/Watts per kilogram matter uphill\. On the flat and in sprints, the watts themselves matter more\./.test(e) && /Level Trained/.test(e) && /1 minute 557 W 6\.4 W\/kg Level Recreational/.test(e), 'EN Nutzer: ' + e); ok(!/[äöüß]|Stufe|Watt pro|Ebene/.test(e), e); m.noErrors();
  const f = await rgF88({sex:'f', weight:60}); t = rgTxt(rgBw(f)); ok(/Stufen für Frauen nach der Erfahrungstabelle von Allen, Coggan und McGregor; Sprint und 1 Minute an Fahrdaten von Fahrern mit Wattmesser angepasst\./.test(t), t);
  const o = await rgF88({sex:''}); t = rgTxt(rgBw(o)); ok(/Stufen für Erwachsene allgemein nach der Erfahrungstabelle von Allen, Coggan und McGregor; Sprint und 1 Minute an Fahrdaten/.test(t), t); f.noErrors(); o.noErrors();
  /* ohne Gewicht: keine Stufen, kein Gewichtshinweis, kein Hinweis auf kurze Bestwerte (ohne Stufen sagt er nichts) */
  const g = await rgF88({}, null, {ohneGewicht:true}); h = rgBw(g); t = rgTxt(h); ok(/Mit deinem Gewicht ordnet die App/.test(t) && !RG_KURZ.test(t) && !RG_KG.test(t) && !/Erfahrungstabelle/.test(t), 'ohne Gewicht: ' + t); eq(rgFn(h), 1); g.noErrors();
});

test('F88 Bestwerte-Block bei 375 pt: alle Fußnoten ohne Überlauf, hell, dunkel und Englisch', async () => {
  for (const [d, was] of [[{}, 'Nutzer 87 kg'], [{birthYear:1980, sex:''}, 'ohne Angabe, 46 Jahre']]) { const a = await rgF88(d); a.f.style.width = '375px'; a.f.parentNode.style.width = '375px';
    try { const D = a.w.document, passt = wo => { const W = D.documentElement.clientWidth; ok(W <= 375, 'Breite 375'); ok(D.documentElement.scrollWidth <= W, `${wo}: Seite waagerecht verschiebbar (${D.documentElement.scrollWidth} > ${W})`);
        const s = [...D.querySelectorAll('#app section')].find(x => x.querySelector('.rg-lt')), r = s && s.getBoundingClientRect(); ok(s && r.left >= -.5 && r.right <= W + .5, wo + ': Abschnitt im Bild'); const F = [...s.querySelectorAll('.rg-fn2')]; eq(F.length, 3, wo + ': drei Fußnoten');
        s.querySelectorAll('p, b, span, .rg-lt, .rg-lt-h span').forEach(e => { const q = e.getBoundingClientRect(); ok(!q.width || (q.right <= r.right + 1 && q.left >= r.left - 1), `${wo}: ragt hinaus: ${e.textContent.slice(0, 50)}`); });
        F.forEach(e => ok(parseFloat(D.defaultView.getComputedStyle(e).fontSize) <= 11, wo + ': kleine Schrift')); rgSauber(s.innerHTML, wo); };
      rgSeite(a, 'rc-y', 'rcSel.y = 2026'); await a.tick(20); passt(was + ', hell'); a.$("S.theme = 'dark'; save()"); rgSeite(a, 'rc-y', 'rcSel.y = 2026'); await a.tick(20); eq(D.documentElement.getAttribute('data-theme'), 'dark', 'dunkles Design aktiv'); passt(was + ', dunkel');
      await a.en(); rgSeite(a, 'rc-y', 'rcSel.y = 2026'); await a.tick(20); passt(was + ', englisch');
    } finally { a.f.style.width = ''; a.f.parentNode.style.width = ''; } a.noErrors(was); }
});
