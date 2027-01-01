/* F90 „Passt der Plan noch?“ (Plan-Abgleich, 46c/46d): Fachregeln P-1 bis P-30 mit den acht Prüffällen, Grenzen der Schwellen,
   Rangfolge und Tagesgrenze, Ausnahmen, Annehmen und Zurücknehmen jeder Vorschlagsart (Plan und S.ov exakt wie vorher), Verfall,
   Wochenbilanz nach einer Senkung, Sicherung, Altdaten, Anzeige (Caden-Karte, Grafiken, Englisch, 375 pt, Tippflächen), Hinweis.
   Uhr: Der Plan startet am Montag, 9.11.2026 (Planwoche 1); jede Lage setzt die Uhr auf einen festen Tag einer Planwoche.
   Plan des Szenarios: Basis Woche 1–12, Aufbau 13–24, Spitze 25–27, Tapering 28–29, Erholungswochen 4, 8, 12, 16. */
R.file = 'plan-abgleich';
const PPT_D = {goal:'event', eventName:'Radmarathon', eventDate:'2027-05-30', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:8, tests:false, commuter:false, commute:[false, false, false, false, false, false, false]};
/* Tag i (0 = Montag) der Planwoche k, 9:30 Uhr */
const pptZeit = (k, i) => at(2026, 11, 9 + 7 * (k - 1) + (i || 0));
/* Helfer im Rahmen der App: Einheiten aus dem Plan, Fahrten, Wochenstände, Knöpfe und Text einer Karte, Plan und Wochen-Änderungen als Text */
const PPT_HELFER = `S.hlthOk = iso(0);
  window.tU = t => { for (let w = 1; w < 30; w++) { const x = genWeek(S.p, w, true).find(y => y.t === t && !y.parts); if (x) return JSON.parse(JSON.stringify(x)); } return null; };
  window.tB = m => ({...tU('base'), m}); window.tL = m => ({...tU('long'), m}); window.tR = () => JSON.parse(JSON.stringify(REST));
  window.tFahrt = (i, min, np) => { const day = dstr(i); S.man = (S.man || []).filter(r => r.day !== day); S.man.push({id:'t' + day, n:'Testfahrt', day, ts:day + 'T08:00:00.000Z', sec:Math.round(min * 60), np:Math.round(np), km:30, tss:1}); };
  /* Fahrt am Tag i mit der Intensität der geplanten Einheit */
  window.tRide = (i, min) => tFahrt(i, min, S.p.ftp * tssIF(S.plan[i]));
  /* Fahrt am Tag i, deren Leistung die Belastung der Woche möglichst genau auf ziel Prozent des Plans bringt (Suche über die Leistung) */
  window.tBp = (i, min, ziel) => { let lo = 40, hi = 600; for (let g = 0; g < 24; g++) { const m = (lo + hi) / 2; tFahrt(i, min, m); if (ppKenn(ppCtx()).bp < ziel) lo = m; else hi = m; } const f = w => { tFahrt(i, min, w); return ppKenn(ppCtx()).bp; }, a = Math.floor(hi), b = Math.ceil(hi); return Math.abs(f(a) - ziel) <= Math.abs(f(b) - ziel) ? f(a) : f(b); };
  window.tNeu = () => { if (S.p.pp) S.p.pp.sig = ''; };
  window.tSt = (k, dm, pm, dt, pt, sk) => ({pw:k, von:wkDay(k, 0), bis:wkDay(k, 6), dm, pm, dt, pt, sk, gu:1, ausn:'', ad:0, nf:4, ak:[]});
  window.tKn = id => { const k = document.getElementById(id || 'fx-ppk'); return k ? [...k.querySelectorAll('button')].map(b => b.textContent.trim()) : null; };
  window.tTx = id => (document.getElementById(id || 'fx-ppk') || {innerText:''}).innerText.replace(/\\s+/g, ' ').trim();
  window.tPO = () => JSON.stringify([S.plan, S.ov || {}]);
  window.tHart = P => P.filter(x => x && x.m > 0 && HARD.includes(x.t)).map(x => x.t);
  window.tW = w => (w === S.wk ? S.plan : genWeek(S.p, w)).map(x => x.t + (x.m || ''));
  window.tOps = () => Object.keys(S.ov || {}).flatMap(w => woOps(+w).map(o => w + ':' + o.op + '/' + (o.src || '') + '/' + o.i + '/' + (o.u.m || 0)));
  window.tBil = () => { const r = impact(), B = impBal(); return {lost:r ? Math.round(r.lost) : 0, fehlt:B ? B.lost : 0, cut:B ? B.cut : 0, soll:B ? B.soll : 0, ausgleich:!!impCmpPlan(r)}; };`;
function pptHelfer(a, coach){ a.$(PPT_HELFER); a.$(`S.coach = {...(S.coach || {}), on:${!!coach}}; save()`); }
/* Eine Woche weiter: alles abhaken, prüfen, Montag der nächsten Woche, Startseite neu (render wechselt die Woche), prüfen */
function pptWeiter(a){ a.$("S.plan.forEach((x, i) => { if (x && x.m > 0) S.done[i] = true; }); save(); ppRun('tag')"); a.ppWo++; a.setNow(pptZeit(a.ppWo)); a.page(null); a.$("ppRun('start')"); }
function pptTag(a, k, i){ a.ppWo = k; a.setNow(pptZeit(k, i)); a.page(null); }
/* App am Montag der Planwoche wo, alle Wochen davor vollständig gefahren. Coach aus, außer coach ist gesetzt (sonst spricht seine Karte mit) */
async function pptApp(wo, coach){
  const a = await boot({now:pptZeit(1)}); makePlan(a, PPT_D); pptHelfer(a, coach); a.ppWo = 1;
  for (let k = 1; k < (wo || 1); k++) pptWeiter(a);
  eq(a.$('S.wk'), wo || 1, 'Planwoche'); return a;
}
const pptPp = a => JSON.parse(a.$('JSON.stringify(S.p.pp || null)'));
const pptKnopf = (a, txt, id) => { const b = [...a.w.document.querySelectorAll(`#${id || 'fx-ppk'} button`)].find(x => x.textContent.trim() === txt); ok(b, `Knopf „${txt}“ vorhanden: ${a.$(`JSON.stringify(tKn('${id || 'fx-ppk'}'))`)}`); b.click(); };
/* Keine Laufzeitfehler, auch keine abgefangenen (die F90-Funktionen fangen Fehler ab und schreiben sie ins Fehlerprotokoll) */
const pptOk = (a, m) => { a.noErrors(m); eq(a.$('elogRead().map(e => String(e.m || e.msg || e.message || JSON.stringify(e)).slice(0, 160))'), [], (m || '') + ' Fehlerprotokoll leer'); };
/* Läuft fn, ohne dass sich Plan oder Änderungen kommender Wochen ändern? (Planänderung nur nach Tipp) */
function pptOhneTipp(a, code, m){ const v = a.$('tPO()'); const r = a.$(code); eq(a.$('tPO()'), v, (m || code) + ': Plan und S.ov unverändert'); return r; }
const pptBlockbilanz = a => { a.$('rcSel.w = S.wk - 1'); a.page('rc'); a.$("goPg('rc-w')"); };

/* Urteil für gegebene Kennzahlen (exakte Grenzen): Kennzahlen der Woche, darüber die Abweichungen o */
const pptUrteil = (a, o) => a.$(`(() => { const r = ppUrteil({...ppKenn(ppCtx()), ...${JSON.stringify(o)}}, ppSt(true), 'fahrt'); return [r.u.st, r.u.gr, r.kand ? r.kand.art + r.kand.j : null]; })()`);

/* ---------- Prüffall 1 ---------- */
test('Prüffall 1: Woche 6, Mittwoch, 3:00 von 3:10 Std., VO2max gefahren → „passt“, ruhige Zeile, keine Karte, kein Knopf; zweiter Lauf und Neustart ändern nichts', async () => {
  const a = await pptApp(6); pptTag(a, 6, 2);
  a.$(`S.plan = [tR(), tB(100), {...tU('vo2'), m:90}, tR(), tU('sst'), tB(60), tL(150)]; S.done = {1:true, 2:true}; S.man = []; tRide(1, 95); tRide(2, 85); save(); render()`);
  pptOhneTipp(a, "ppNach('fahrt')", 'Prüfung nach der Fahrt');
  const u = a.$('S.p.pp.u'); eq([u.st, u.an, u.pw, u.ti, u.dm, u.pm, u.zp, u.sk], ['passt', 'fahrt', 6, 2, 180, 190, 95, [1, 1]], 'Urteil');
  eq(a.$('S.p.pp.v'), null, 'kein Vorschlag'); a.page(null); eq(a.$('tKn()'), null, 'keine Karte auf Heute'); eq(a.w.document.querySelectorAll('[onclick^="ppJa"]').length, 0, 'kein Knopf');
  const z = a.$('ppZeile({}, 6, 2)'); ok(/^Plan passt\. Diese Woche 3:00 von 3:10 Std\., 95 %\./.test(z), 'Zeile mit ausgeschriebenen Zahlen: ' + z); ok(/Schlüsseleinheiten: 1 von 1 gefahren\./.test(z), z);
  eq(a.$("ppAdj({adj:'Der Plan läuft wie vorgesehen weiter.'}, 6, 2)"), z, 'Zeile ersetzt den neutralen Satz der Fahrtbewertung'); eq(a.$("ppAdj({adj:'Der Plan läuft wie vorgesehen weiter.'}, 6, 1)"), 'Der Plan läuft wie vorgesehen weiter.', 'nur bei der Fahrt, zu der das Urteil gehört');
  ok(/role="img"/.test(a.$('ppZeileG({}, 6, 2)')) && /aria-label="Diese Woche 3:00 von 3:10 Std\. gefahren, 95 %"/.test(a.$('ppZeileG({}, 6, 2)')), 'Fortschritt als Grafik mit Beschriftung');
  /* Idempotenz */
  const s1 = stable(pptPp(a)); for (const an of ['fahrt', 'start', 'tag', 'spaet']) eq(a.$(`ppRun('${an}')`), false, 'zweiter Lauf (' + an + ') meldet keine Änderung'); eq(stable(pptPp(a)), s1, 'Stand unverändert');
  const b = await boot({now:pptZeit(6, 2), store:a.store()}); eq(stable(pptPp(b)), s1, 'Neustart: Stand bleibt'); eq(b.$("ppRun('start')"), false); eq(b.$('S.p.pp.u.st'), 'passt'); pptOk(a); pptOk(b);
});

/* ---------- Prüffall 2 ---------- */
test('Prüffall 2: Samstag, Belastung 128 %, Sonntag Long Ride → Vorschlag „Sonntag kürzer“; erst der Tipp ändert, „Zurücknehmen“ stellt exakt wieder her; hat F42 schon entlastet → nur Text', async () => {
  const a = await pptApp(6); pptTag(a, 6, 5);
  a.$(`S.man = []; S.plan = [tR(), tB(60), {...tU('vo2'), m:90}, tR(), tB(60), {...tU('sst'), m:75}, tL(180)]; S.done = {1:true, 2:true, 4:true, 5:true}; S.ov = {}; save()`);
  const bp = a.$('tBp(5, 75, 128)'); near(bp, 128, 1, 'Belastung der Woche in % des Plans');
  /* F42 hat den Sonntag schon entlastet: nur Text, kein Vorschlag */
  a.$(`S.ae = {L:[{d:iso(0), k:'x', r:'R7', src:'co', pid:S.pid || null, w:S.wk, i:6, day:dstr(6), hard:true, vor:{6:S.plan[6]}, nach:{6:aeSig(S.plan[6])}, st:'on', at:Date.now()}], no:[], un:[]}; save(); render()`);
  pptOhneTipp(a, "ppNach('fahrt')"); let u = a.$('S.p.pp.u'); eq([u.st, u.gr, u.nk], ['beob', 'f42', 1], 'F42: nur Text'); eq(a.$('S.p.pp.v'), null, 'F42: kein Vorschlag'); a.page(null); eq(a.w.document.querySelectorAll('[onclick^="ppJa"]').length, 0);
  ok(/bereits entlastet/.test(a.$('ppZeile({}, 6, 5)')), 'Zeile sagt „bereits entlastet“: ' + a.$('ppZeile({}, 6, 5)'));
  /* ohne F42: Vorschlag */
  a.$("S.ae = {L:[], no:[], un:[]}; tNeu(); save(); render()"); const vor = a.$('tPO()'); pptOhneTipp(a, "ppNach('fahrt')");
  u = a.$('S.p.pp.u'); const v = a.$('S.p.pp.v'); eq([u.st, u.gr], ['vor', 'last'], 'Urteil'); near(u.bp, 128, 1, 'Belastung im Urteil'); eq([v.art, v.st, v.j, v.typ, v.d], ['entl', 'offen', 6, 'long', '2026-12-19'], 'Vorschlag für den Sonntag');
  a.page(null); eq(a.$('tKn()'), ['Einheit entlasten', 'Plan so lassen'], 'genau ein Knopf und „Plan so lassen“'); const t = a.$('tTx()');
  ok(new RegExp(`Deine Belastung liegt diese Woche bei ${u.bp} % des Plans\\.`).test(t) && /Long Ride am Sonntag etwa ein Viertel kürzer/.test(t) && /Ohne deine Zustimmung bleibt der Plan, wie er ist\./.test(t), t);
  eq(a.$('tPO()'), vor, 'Anzeige ändert nichts');
  pptKnopf(a, 'Einheit entlasten'); const x = a.$('S.plan[6]'); eq(x.t, 'long'); ok(x.m < 180 && x.m >= 120, 'kürzer: ' + x.m); eq(a.$('S.p.pp.v.st'), 'ja');
  eq(a.$('JSON.stringify(S.plan.slice(0, 6))'), JSON.stringify(JSON.parse(vor)[0].slice(0, 6)), 'übrige Tage unverändert'); ok(/Plan-Abgleich/.test(a.$('S.log[0].title')), 'Logbuch: ' + a.$('S.log[0].title'));
  a.page(null); eq(a.$('tKn()'), ['Zurücknehmen']); pptKnopf(a, 'Zurücknehmen'); eq(a.$('tPO()'), vor, '„Zurücknehmen“ stellt Plan und S.ov exakt wieder her'); eq(a.$('S.p.pp.v.st'), 'zurueck');
  a.page(null); eq(a.$('tKn()'), [], 'danach nur eine Zeile'); ok(/zurückgenommen/.test(a.$('tTx()')));
  a.$("tNeu(); ppRun('fahrt')"); ok(a.$('S.p.pp.v.st') !== 'offen', 'am selben Tag kein neuer Vorschlag'); pptOk(a);
});

/* ---------- Grenzen der Schwellen (P-2, P-4, P-5) ---------- */
test('Schwellen Zeit: 85 % passt, knapp darunter und 70 % beobachten, darunter „deutlich“; unter 120 fälligen Minuten kein Urteil über zu wenig Zeit; nie ein Vorschlag', async () => {
  const a = await pptApp(6); pptTag(a, 6, 2);
  const lauf = (di, mi) => { a.$(`S.plan = [tR(), tB(110), {...tU('vo2'), m:90}, tR(), tU('sst'), tB(60), tL(150)]; S.done = {1:true, 2:true}; S.man = []; tRide(1, ${di}); tRide(2, ${mi}); S.p.pp.v = null; tNeu(); save(); render()`); pptOhneTipp(a, "ppRun('fahrt')"); const u = a.$('S.p.pp.u'); eq(a.$('S.p.pp.v'), null, 'kein Vorschlag'); return [u.st, u.gr, u.dm, u.pm]; };
  eq(lauf(85, 85), ['passt', 'passt', 170, 200], '170 von 200 Min. = 85 %: passt');
  eq(lauf(84, 85), ['beob', 'zeit', 169, 200], '169 von 200 Min.: beobachten');
  eq(lauf(55, 85), ['beob', 'zeit', 140, 200], '140 von 200 Min. = 70 %: beobachten');
  eq(lauf(54, 85), ['beob', 'zeit2', 139, 200], '139 von 200 Min.: deutlich darunter, weiter nur beobachten');
  a.page(null); eq(a.$('tKn()'), null, '„beobachten“ zeigt keine Karte auf Heute'); ok(/^Beobachten\. Du liegst deutlich unter dem geplanten Umfang\./.test(a.$('ppZeile({}, 6, 2)')), a.$('ppZeile({}, 6, 2)'));
  /* P-4: Dienstag, erst 100 bzw. 120 Minuten fällig */
  pptTag(a, 6, 1); const di = m => { a.$(`S.plan = [tR(), tB(${m}), {...tU('vo2'), m:90}, tR(), tU('sst'), tB(60), tL(150)]; S.done = {1:true}; S.man = []; tRide(1, ${m / 2}); tNeu(); save(); render(); ppRun('fahrt')`); const u = a.$('S.p.pp.u'); return [u.st, u.gr, u.zp]; };
  eq(di(100), ['passt', 'passt', 50], '50 % bei 100 fälligen Minuten: noch kein Urteil über die Zeit'); eq(di(120), ['beob', 'zeit2', 50], '50 % bei 120 fälligen Minuten: beobachten'); pptOk(a);
});

test('Schwellen exakt: Zeit 85/70 %, Belastung 115/120 %, Fitness-Anstieg +7 (vorsichtig +5), harte Einheit unter Ziel; Entlastung nur mit harter Einheit in 48 Stunden', async () => {
  const a = await pptApp(6); pptTag(a, 6, 2);
  a.$(`S.plan = [tR(), tB(110), {...tU('vo2'), m:90}, tR(), tU('sst'), tB(60), tL(150)]; S.done = {1:true, 2:true}; S.man = []; tRide(1, 100); tRide(2, 90); save(); render()`);
  const U = o => pptUrteil(a, o);
  /* Belastung bp % bei 300 fälligen Punkten und 400 Punkten Wochenplan: Der Überschuss erfüllt das Mindestsoll (mindestens 10 % der Woche und 30 Punkte) */
  const B = bp => ({bp, pt:300, dt:3 * bp, wt:400});
  eq(U({}).slice(0, 2), ['passt', 'passt'], 'Ausgangslage passt');
  eq(U({zp:85})[0], 'passt', '85 %'); eq(U({zp:84.99}).slice(0, 2), ['beob', 'zeit'], 'knapp unter 85 %'); eq(U({zp:70}).slice(0, 2), ['beob', 'zeit'], '70 %'); eq(U({zp:69.99}).slice(0, 2), ['beob', 'zeit2'], 'knapp unter 70 %');
  eq(U(B(114.99))[0], 'passt', 'knapp unter 115 % Belastung (genau 115 %: eigener Test)'); eq(U(B(115.01)), ['beob', 'mehr', null], 'knapp über 115 %'); eq(U(B(120)), ['beob', 'mehr', null], '120 %: noch kein Vorschlag');
  eq(U(B(120.01)), ['vor', 'last', 'entl4'], 'über 120 %: nächste harte Einheit (Freitag, innerhalb 48 Stunden) entlasten');
  /* Mindestsoll (F1): 115 % und 120 % greifen erst ab 120 fälligen Sollminuten und einem Überschuss von mindestens 10 % der Wochenbelastung und 30 Punkten */
  eq(U({...B(138), pm:119}).slice(0, 2), ['passt', 'passt'], '138 % bei 119 fälligen Minuten: kein Urteil über zu viel'); eq(U({...B(138), pm:120})[1], 'last', '138 % bei 120 fälligen Minuten');
  eq(U({bp:138, pt:78, dt:107.6, wt:200}).slice(0, 2), ['passt', 'passt'], 'Überschuss 29,6 Punkte: unter 30'); eq(U({bp:138, pt:79, dt:109, wt:200})[1], 'last', 'Überschuss 30 Punkte');
  eq(U({bp:125, pt:150, dt:187.5, wt:380}).slice(0, 2), ['passt', 'passt'], 'Überschuss 37,5 Punkte bei 380 Punkten Wochenplan: unter 10 %'); eq(U({bp:125, pt:150, dt:187.5, wt:375})[1], 'last', 'Überschuss genau 10 % der Woche');
  /* Stärke der Entlastung (F15): bis 135 % mild, darüber locker in Zone 2 */
  eq(a.$(`(() => { const k = ppKenn(ppCtx()), f = bp => ppUrteil({...k, bp, pt:300, dt:3 * bp, wt:400}, ppSt(true), 'fahrt').kand.lk || 0; return [f(135), f(135.01)]; })()`), [0, 1], 'bis 135 % mild, darüber locker');
  eq(U({fa:7})[0], 'passt', 'Fitness-Anstieg +7'); eq(U({fa:7.01}), ['vor', 'fit', 'entl4'], 'über +7');
  eq(a.$("(() => { const l = S.p.lvl; S.p.lvl = 'new'; const r = rdMinShould(S.p); S.p.lvl = l; return r; })()"), 2, 'Voraussetzung: vorsichtiges Profil');
  eq(a.$(`(() => { const l = S.p.lvl; S.p.lvl = 'new'; const k = ppKenn(ppCtx()), f = v => ppUrteil({...k, fa:v}, ppSt(true), 'fahrt').u.st; const r = [f(5), f(5.01)]; S.p.lvl = l; return r; })()`), ['passt', 'vor'], 'vorsichtig: Grenze +5');
  eq(U({under:true}).slice(0, 2), ['beob', 'unter'], 'harte Einheit unter Ziel: beobachten');
  /* ohne harte Einheit in 48 Stunden: nur beobachten */
  a.$(`S.plan = [tR(), tB(110), {...tU('vo2'), m:90}, tR(), tB(60), {...tU('sst'), m:75}, tL(150)]; save()`); eq(U(B(130)), ['beob', 'last', null], 'harte Einheit erst am Samstag: kein Vorschlag');
  /* Wirkliche Fahrten knapp unter und über 120 % */
  a.$(`S.plan = [tR(), tB(180), {...tU('vo2'), m:90}, tR(), tU('sst'), tR(), tR()]; tRide(1, 180); save()`); /* viel fällig, wenig Rest der Woche: Der Überschuss erfüllt das Mindestsoll (F1) */
  const echt = z => { a.$('S.p.pp.v = null; S.p.pp.en = ""'); const bp = a.$(`tBp(2, 90, ${z})`); a.$("tNeu(); save(); render()"); pptOhneTipp(a, "ppRun('fahrt')"); const u = a.$('S.p.pp.u'), v = a.$('S.p.pp.v'); near(bp, z, .6, 'Belastung'); return [u.st, u.gr, v ? v.art + v.j : null]; };
  eq(echt(119), ['beob', 'mehr', null], '119 %: beobachten'); eq(echt(121), ['vor', 'last', 'entl4'], '121 %: Vorschlag'); pptOk(a);
});

test('Grenze genau: 115 % Belastung gehört noch zu „passt“ (P-5: 85–115 %) und ist in der Blockbilanz noch nicht „voraus“ (P-17: über 115 %)', async () => {
  const a = await pptApp(6); pptTag(a, 6, 2);
  a.$(`S.plan = [tR(), tB(110), {...tU('vo2'), m:90}, tR(), tU('sst'), tB(60), tL(150)]; S.done = {1:true, 2:true}; S.man = []; tRide(1, 100); tRide(2, 90); save(); render()`);
  eq(pptUrteil(a, {}).slice(0, 2), ['passt', 'passt'], 'Ausgangslage'); const u = pptUrteil(a, {bp:115, pt:300, dt:345, wt:400}).slice(0, 2);
  /* Blockbilanz: vier Wochen mit Belastung 115 von 100 */
  const z1 = a.$("(() => { const q = {w:{}, b:{}}; [2, 3, 4, 5].forEach(k => { q.w[k] = tSt(k, 400, 400, 115, 100, [2, 2]); }); return ppZeichenR(q, 5, ppCtx()).z.z1; })()");
  eq([u, z1.n, z1.r], [['passt', 'passt'], 115, 0], 'genau 115 %: Urteil nach der Fahrt „passt“, Zeichen Belastung „im Plan“'); pptOk(a);
});

test('Erledigt ab 75 % der Solldauer; Zusatzfahrt erledigt nie eine Schlüsseleinheit', async () => {
  const a = await pptApp(6); pptTag(a, 6, 2);
  const lauf = (min, extra) => { a.$(`S.plan = [tR(), tB(100), {...tU('vo2'), m:80}, tR(), tU('sst'), tB(60), tL(150)]; S.done = {1:true}; S.man = []; S.p.mf = {r:{}, g:{}}; tRide(2, ${min}); ${extra || ''}; tNeu(); save(); render(); ppRun('fahrt')`); const u = a.$('S.p.pp.u'); return [u.st, u.sk]; };
  eq(lauf(60), ['passt', [1, 1]], '60 von 80 Min. = 75 %: erledigt'); eq(lauf(59)[1], [0, 1], '59 von 80 Min.: nicht erledigt'); ok(lauf(59)[0] !== 'passt', 'dann nicht „passt“');
  eq(lauf(80, "S.p.mf.r[S.man[S.man.length - 1].id] = {role:'extra'}")[1], [0, 1], 'Zusatzfahrt über die volle Dauer erledigt die Einheit nicht'); pptOk(a);
});

/* ---------- Prüffall 3, P-6 ---------- */
test('Prüffall 3: Long Ride am Sonntag ausgefallen, Montag neue Woche → Zeile „entfällt“, kein Vorschlag; lockere Einheit ausgefallen → Zeile, nie ein Vorschlag', async () => {
  const a = await pptApp(6); pptTag(a, 6, 6);
  a.$(`S.man = []; S.plan = [tR(), tB(60), {...tU('vo2'), m:90}, tR(), tB(60), {...tU('sst'), m:75}, tL(180)]; S.done = {1:true, 2:true, 4:true, 5:true}; tNeu(); save(); ppRun('tag')`);
  pptTag(a, 7, 0); pptOhneTipp(a, "ppNach('start')"); let u = a.$('S.p.pp.u'); eq([u.an, u.st, u.gr, u.pw, u.ti, u.typ], ['ausfall', 'aus', 'long', 6, 6, 'long'], 'Urteil');
  ok(!a.$('S.p.pp.v') || a.$('S.p.pp.v.st') !== 'offen', 'kein Vorschlag'); a.page(null); eq(a.$('tKn()'), [], 'Zeile ohne Knopf'); ok(/Der Long Ride entfällt\. Der Plan läuft unverändert weiter\./.test(a.$('tTx()')), a.$('tTx()'));
  eq(a.$('S.p.pp.w[6].ak'), [[6, 'long']], 'Wochenstand merkt den Ausfall'); eq(a.$("ppRun('start')"), false, 'kein zweites Mal');
  /* lockere Einheit am Dienstag ausgefallen, Mittwoch */
  pptTag(a, 7, 2); a.$(`S.plan = [tR(), tB(60), tB(60), {...tU('vo2'), m:60}, tR(), tB(90), tL(180)]; S.done = {}; S.man = []; tNeu(); save(); render()`); pptOhneTipp(a, "ppNach('tag')");
  u = a.$('S.p.pp.u'); eq([u.an, u.st, u.gr, u.ti, u.typ], ['ausfall', 'aus', 'locker', 1, 'base'], 'lockere Einheit'); ok(!a.$('S.p.pp.v') || a.$('S.p.pp.v.st') !== 'offen', 'kein Vorschlag');
  a.page(null); eq(a.$('tKn()'), []); ok(/Die lockere Einheit entfällt\. Der Plan läuft unverändert weiter\./.test(a.$('tTx()')), a.$('tTx()')); pptOk(a);
});

/* ---------- Prüffall 4, P-8 bis P-11 ---------- */
test('Prüffall 4: Aufbau, VO2max am Samstag ausgefallen, Folgewoche Sweet Spot und Schwelle → VO2max statt Sweet Spot; Erholungswoche → keiner; derselbe Reiz → nur Zeile; Tausch und Zurücknehmen exakt; Verfall', async () => {
  const a = await pptApp(13); eq(a.$("[13, 14].map(w => (phases(S.p).find(z => w >= z.from && w <= z.to) || {}).key)"), ['build', 'build'], 'Voraussetzung: Aufbau'); eq(a.$('[recWk(S.p, 14), testWeeks(S.p).includes(14)]'), [false, false]);
  a.$(`S.man = []; S.plan = [tR(), {...tU('sst'), m:75}, tB(60), tR(), tB(60), {...tU('vo2'), m:90}, tL(180)]; S.done = {1:true, 2:true, 4:true, 6:true}; S.p.pp.v = null; tNeu(); save()`);
  pptTag(a, 14, 0); const neu = "[tR(), {...tU('sst'), m:75}, tR(), {...tU('thr'), m:75}, tR(), tB(60), tL(180)]", offen = `S.plan = ${neu}; S.done = {}; S.ov = {}; delete S.p.pp.amv; S.p.pp.bw = 0; S.p.pp.v = null; tNeu(); save(); render()`;
  /* a) Folgewoche ist Erholungswoche */
  a.$(`S.plan = ${neu}; S.done = {}; S.ov = {}; S.p.recW = [...(S.p.recW || []), S.wk]; save()`); pptOhneTipp(a, "ppNach('start')");
  eq(a.$('S.p.pp.v'), null, 'Erholungswoche: kein Vorschlag'); eq(a.$('[S.p.pp.u.st, S.p.pp.u.gr, S.p.pp.u.typ]'), ['aus', 'schl', 'vo2'], 'nur die Zeile zum Ausfall'); a.page(null); eq(a.$('tKn()'), []);
  /* b) normale Aufbauwoche */
  a.$(`S.p.recW = (S.p.recW || []).filter(w => w !== S.wk); ${offen}`); const vor = a.$('tPO()'); pptOhneTipp(a, "ppNach('start')");
  let v = a.$('S.p.pp.v'); eq([v.art, v.st, v.typ, v.statt, v.j], ['ersatz', 'offen', 'vo2', 'sst', 1], 'VO2max statt Sweet Spot am Dienstag'); ok(v.auf <= v.von && v.auf > 0, `Dauer höchstens die der ersetzten Einheit: ${v.auf} von ${v.von}`);
  a.page(null); eq(a.$('tKn()'), ['Einheit tauschen', 'Plan so lassen']); ok(/VO2max statt Sweet Spot am Dienstag\. Die Zahl der harten Einheiten bleibt gleich\./.test(a.$('tTx()')), a.$('tTx()'));
  const h0 = a.$('tHart(S.plan)'); pptKnopf(a, 'Einheit tauschen'); eq(a.$('S.plan[1].t'), 'vo2'); ok(a.$('S.plan[1].m') <= 75); eq(a.$('tHart(S.plan).length'), h0.length, 'Zahl harter Einheiten gleich'); eq(a.$('tHart(S.plan)'), ['vo2', 'thr']);
  ok(a.$('!!bkUndo'), 'Schnappschuss vor dem Tausch'); ok(/Plan-Abgleich: Einheit getauscht/.test(a.$('S.log[0].title')));
  a.page(null); pptKnopf(a, 'Zurücknehmen'); eq(a.$('tPO()'), vor, '„Zurücknehmen“ stellt Plan und S.ov exakt wieder her');
  /* P-11: nach Ablehnen kein erneutes Anbieten */
  a.$(offen); a.$("ppNach('start')"); a.page(null); pptKnopf(a, 'Plan so lassen'); eq(a.$('S.p.pp.v.st'), 'nein'); eq(a.$('tPO()'), vor, 'Ablehnen ändert nichts'); a.$("tNeu(); ppNach('start')"); eq(a.$('S.p.pp.v.st'), 'nein', 'kein erneutes Anbieten'); a.page(null); eq(a.$('tKn()'), null);
  /* P-11: geänderte Einheit → verfallen, Annehmen ändert nichts mehr */
  a.$(offen); a.$("ppNach('start')"); eq(a.$('S.p.pp.v.st'), 'offen'); a.$("S.plan[1] = {...S.plan[1], m:60}; save(); render(); ppNach('tag')"); eq(a.$('S.p.pp.v.st'), 'alt', 'geänderte Einheit: Vorschlag verfällt');
  /* P-10: kein Tausch bei zwei Überlastungszeichen, mit einem Fitness-Check in der Woche, bei weniger als 48 Stunden zur nächsten harten Einheit */
  a.$(offen); a.$("window.tOvl = ovlSignals; ovlSignals = () => ['eins', 'zwei']; ppNach('start'); ovlSignals = tOvl"); eq(a.$('S.p.pp.v'), null, 'zwei Überlastungszeichen: kein Tausch');
  a.$(offen); a.$("S.plan[5] = {...D('test', 'Fitness-Check', 60, 95, 105, '90 U/min', 'x', 'y'), test:true}; save(); ppNach('start')"); eq(a.$('S.p.pp.v'), null, 'Fitness-Check in der Folgewoche: kein Tausch');
  a.$(offen); a.$("S.plan[2] = {...tU('thr'), m:75}; S.plan[3] = tR(); save(); ppNach('start')"); eq(a.$('S.p.pp.v'), null, 'harte Einheit am Tag danach: kein Tausch');
  /* c) derselbe Reiz steht in der Folgewoche */
  a.$(`S.plan = [tR(), {...tU('vo2'), m:90}, tR(), {...tU('thr'), m:75}, tR(), tB(60), tL(180)]; delete S.p.pp.amv; S.p.pp.bw = 0; S.p.pp.v = null; tNeu(); save(); render()`); pptOhneTipp(a, "ppNach('start')");
  eq(a.$('[S.p.pp.u.st, S.p.pp.u.gr, S.p.pp.u.j]'), ['aus', 'wieder', 1]); eq(a.$('S.p.pp.v'), null, 'derselbe Typ: kein Vorschlag'); a.page(null); eq(a.$('tKn()'), []); ok(/Der Reiz kommt am Dienstag wieder/.test(a.$('tTx()')), a.$('tTx()'));
  /* P-11: verfällt mit Beginn des Tages der ersetzten Einheit */
  a.$(offen); a.$("ppNach('start')"); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['ersatz', 'offen']); a.setNow(pptZeit(14, 1)); a.page(null); a.$("ppNach('tag')");
  eq(a.$('S.p.pp.v.st'), 'alt', 'Dienstag: verfallen'); a.page(null); eq(a.w.document.querySelectorAll('[onclick^="ppJa"]').length, 0); eq(a.$('tPO()'), vor, 'Plan unverändert');
  /* P-9 (F4): Ersatz nur, wenn die verpasste Einheit Vorrang vor der ersetzten hat. Aufbau: Sweet Spot verdrängt weder Schwelle noch VO2max → nur die Zeile */
  a.setNow(pptZeit(14, 0)); a.page(null); a.$(`S.prevPlan.plan[1] = {...tU('vo2'), m:90}; S.prevPlan.plan[5] = {...tU('sst'), m:75}; S.plan = [tR(), {...tU('vo2'), m:75}, tR(), {...tU('thr'), m:75}, tR(), tB(60), tL(180)]; S.done = {}; S.ov = {}; delete S.p.pp.amv; S.p.pp.bw = 0; S.p.pp.v = null; tNeu(); save(); render()`);
  pptOhneTipp(a, "ppNach('start')"); eq(a.$('S.p.pp.v'), null, 'Sweet Spot ausgefallen, Folgewoche Schwelle und VO2max: kein Tausch'); eq(a.$('[S.p.pp.u.st, S.p.pp.u.gr, S.p.pp.u.typ]'), ['aus', 'schl', 'sst'], 'nur die Zeile zum Ausfall'); pptOk(a);
});

/* ---------- Prüffall 5, P-12 bis P-15, P-24, P-26 ---------- */
/* Woche 6, Montag: die letzten Wochen mit 60 % und 65 % der Zeit (w2: Wochen 1–4, w1: Woche 5), zuletzt 240 Min. gefahren, diese Woche 480 Min. geplant.
   Die Fahrten der Wochen 1–5 bleiben (sonst gälte „zu wenig Daten“), nur die Wochenstände sind gesetzt. */
const pptFall5 = (a, w1, w2, ak, extra) => a.$(`(() => { const w = S.wk, q = ppSt(true); S.prevPlan = null;
  q.w = {[w - 1]:{...tSt(w - 1, ${(w1 || [240, 370])[0]}, ${(w1 || [240, 370])[1]}, 200, 330, [2, 2]), ak:${JSON.stringify(ak || [])}}}; [1, 2, 3, 4].forEach(k => { q.w[k] = tSt(k, ${(w2 || [240, 400])[0]}, ${(w2 || [240, 400])[1]}, 200, 330, [2, 2]); }); q.b = {}; q.v = null; q.cw = 0; q.bw = w; q.en = '';
  S.man = []; S.done = {}; S.plan = [tR(), {...tU('sst'), m:60}, tB(60), {...tU('vo2'), m:60}, tR(), tB(90), tL(210)]; S.ov = {}; S.ae = {L:[], no:[], un:[]}; ${extra || ''}; tNeu(); save(); render(); })()`);
/* Wie pptFall5, aber mit der wirklich erzeugten Woche (für das Neuerzeugen der laufenden Woche) */
const pptFall5Echt = a => a.$(`(() => { const w = S.wk, q = ppSt(true); S.prevPlan = null; q.w = {}; [1, 2, 3, 4].filter(k => k < w).forEach(k => { q.w[k] = tSt(k, 200, 400, 200, 330, [2, 2]); }); q.b = {}; q.v = null; q.cw = 0; q.bw = w; q.en = '';
  S.done = {0:true}; S.plan = genWeek(S.p, w, true); S.ov = {}; S.ae = {L:[], no:[], un:[]}; tNeu(); save(); render(); })()`);
test('Prüffall 5: zwei Wochen mit 60 % und 65 %, Ist 240, Plan 480 Min. → Ziel 288 Min., eine harte Einheit, kein Ausgleich; Grenze 70 %; zwei ausgefallene Schlüsseleinheiten; Zurücknehmen exakt', async () => {
  const a = await pptApp(6); eq(a.$("(phases(S.p).find(z => 6 >= z.from && 6 <= z.to) || {}).key"), 'base', 'Voraussetzung: Basis (Rangfolge Sweet Spot vor VO2max)');
  /* Grenze: genau 70 % in der letzten Woche löst nicht aus */
  pptFall5(a, [280, 400]); pptOhneTipp(a, "ppNach('start')"); eq(a.$('S.p.pp.v'), null, '70 % in einer der beiden Wochen: kein Vorschlag'); eq(a.$('S.p.pp.u.st'), 'passt', 'Voraussetzung: genug Daten, kein anderer Grund');
  pptFall5(a, [279, 400]); a.$("ppNach('start')"); eq(a.$('S.p.pp.v.art'), 'woche', 'knapp unter 70 % in beiden Wochen: Vorschlag');
  /* zweiter Auslöser: zwei ausgefallene Schlüsseleinheiten in 14 Tagen, Zeit ausreichend */
  pptFall5(a, [380, 400], [390, 400]); a.$("ppNach('start')"); eq(a.$('S.p.pp.v'), null, 'ohne Ausfälle und mit genug Zeit: kein Vorschlag');
    pptFall5(a, [300, 400], [390, 400], [[1, 'sst'], [3, 'vo2']]); a.$("ppNach('start')"); eq(a.$('[S.p.pp.v.art, S.p.pp.v.zm]'), ['woche', 330], 'zwei Ausfälle: Ziel = Ist × 1,10');
  /* P-13: Ist-Niveau aus der letzten vollen Woche mit Fahrt und ohne Ausnahmetage, höchstens 3 Wochen zurück; gibt es keine, kein Vorschlag */
  pptFall5(a, [200, 400], [270, 400], [], 'q.w[5].ad = 2'); a.$("ppNach('start')"); eq(a.$('[S.p.pp.v.art, S.p.pp.v.zm]'), ['woche', 297], 'Woche mit Ausnahmetagen zählt nicht: Ist aus der Woche davor (270 Min. × 1,10 = 297; aus der letzten Woche wären es 288)');
  pptFall5(a, [100, 400], [200, 400], [], '[3, 4, 5].forEach(k => { q.w[k].ad = 1; })'); a.$("ppNach('start')"); eq(a.$('S.p.pp.v'), null, 'keine Woche ohne Ausnahmetage in den letzten 3: kein Vorschlag');
  pptFall5(a, [100, 400], [200, 400], [], '[3, 4, 5].forEach(k => { q.w[k].nf = 0; })'); a.$("ppNach('start')"); eq(a.$('S.p.pp.v'), null, 'keine Woche mit Fahrt: kein Vorschlag');
  /* P-14: nie über 1,3 × Mittel der letzten 4 Wochen */
  pptFall5(a, [400, 700], [100, 400]); a.$("ppNach('start')"); eq(a.$('[S.p.pp.v.art, S.p.pp.v.zm]'), ['woche', Math.round(1.3 * (400 + 100 + 100 + 100) / 4)], 'Deckel 1,3 × Mittel (175 Min.) = 228 Min.');
  /* der Prüffall */
  pptFall5(a); eq(a.$('ppSum(S.plan)'), 480, 'Plan 480 Min.'); const vor = a.$('tPO()'), bil0 = a.$('tBil()'); pptOhneTipp(a, "ppNach('start')");
  const v = a.$('S.p.pp.v'), u = a.$('S.p.pp.u'); eq([v.art, v.st, v.von, v.zm], ['woche', 'offen', 480, 288], 'Ziel = max(240 × 1,10; 0,6 × 480) = 288 Min.'); eq([u.st, u.gr], ['vor', 'mehrf']);
  eq(v.auf, 285, 'gekürzte Woche im 15-Minuten-Raster: nie über das Ziel gerundet, wenn eine Stufe darunter möglich ist (285 statt 300 Min.)');
  eq(a.$('impWkOk(S.p, S.wk + 1, phases(S.p))'), false, 'P-26: offener Senkungsvorschlag → kein Ausgleich');
  a.page(null); eq(a.$('tKn()'), ['Woche anpassen', 'Plan so lassen']); ok(/Diese Woche \d:\d\d statt 8:00 Std\./.test(a.$('tTx()')) && /Harte Einheiten bleiben, lockere werden kürzer oder entfallen\./.test(a.$('tTx()')), a.$('tTx()'));
  const p0 = JSON.parse(vor)[0]; pptKnopf(a, 'Woche anpassen'); const P = a.$('S.plan');
  eq(a.$('tHart(S.plan)'), ['sst'], 'Ziel unter 75 % des Plans: nur die vorrangige harte Einheit bleibt'); eq(a.$('ppSum(S.plan)'), v.auf, 'Summe wie vorgeschlagen');
  ok(P.every((x, i) => (x.m || 0) <= (p0[i].m || 0)), 'nie etwas hinzugefügt'); eq(P[1].m, 60, 'harte Einheit unverändert'); eq(P[3].t, 'base', 'die andere wird Grundlage');
  ok(P.filter(x => x.t === 'base').every(x => x.m >= 45), 'Grundlage nicht unter 45 Min.'); ok(P[6].t === 'long' && P[6].m >= Math.max(90, 210 * .6) && P[6].m >= Math.max(...P.filter(x => x.t === 'base').map(x => x.m)), 'Long Ride mindestens 60 % und nie kürzer als die längste Grundlage: ' + P[6].m);
  ok(/an das Gefahrene angepasst/.test(a.$('S.log[0].title')), a.$('S.log[0].title')); ok(a.$('!!bkUndo'));
  /* Wochenbilanz: gesenkte Einheiten sind das neue Soll */
  const bil = a.$('tBil()'); eq([bil.fehlt, bil.cut, bil.ausgleich], [0, 0, false], 'Wochenbilanz ohne „fehlt“ und ohne Ausgleich'); eq([bil.lost, bil.soll], [bil0.lost, bil0.soll - (480 - v.auf)], 'die Senkung zählt nicht als Verlust: Soll sinkt um genau die gekürzten Minuten');
  a.page('week'); eq(a.w.document.querySelectorAll('button[onclick^="impCmpGo"]').length, 0, 'kein Ausgleich-Knopf'); ok(!/fehl/i.test(a.$("tTx('fx-imp')")), 'Wochenseite ohne „fehlt“: ' + a.$("tTx('fx-imp')")); eq(a.$('impWkOk(S.p, S.wk + 1, phases(S.p))'), false);
  a.page(null); pptKnopf(a, 'Zurücknehmen'); eq(a.$('tPO()'), vor, '„Zurücknehmen“ stellt Plan und S.ov exakt wieder her'); eq(a.$('ppSum(S.plan)'), 480); pptOk(a);
});

test('C2: Ein angenommener, noch gültiger Vorschlag wird nie überschrieben: Nach „Woche anpassen“ wartet eine spätere Entlastung, „Zurücknehmen“ bleibt erreichbar', async () => {
  const a = await pptApp(6); pptFall5(a); a.$("ppNach('start')"); const p0 = JSON.parse(a.$('tPO()'))[0]; a.page(null); pptKnopf(a, 'Woche anpassen'); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['woche', 'ja']);
  /* Freitag: Dienstag bis Donnerstag gefahren, Belastung weit über dem Plan, Long Ride am Sonntag → für sich allein ein Entlastungsvorschlag mit Vorrang */
  pptTag(a, 6, 4); a.$(`S.done = {1:true, 2:true, 3:true}; S.man = []; S.ae = {L:[], no:[], un:[]}; tBp(3, 45, 200); tNeu(); save(); render()`);
  const k = a.$("(() => { const r = ppUrteil(ppKenn(ppCtx()), ppSt(true), 'fahrt'); return [r.u.gr, r.kand && r.kand.art, r.kand && r.kand.j]; })()"); eq(k, ['last', 'entl', 6], 'Voraussetzung: die Lage ergäbe eine Entlastung am Sonntag');
  pptOhneTipp(a, "ppNach('fahrt')"); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['woche', 'ja'], 'der angenommene Vorschlag bleibt stehen'); eq(a.$('[S.p.pp.u.st, S.p.pp.u.gr]'), ['beob', 'last'], 'die Entlastung wartet: nur Text');
  a.page(null); eq(a.$('tKn()'), ['Zurücknehmen'], '„Zurücknehmen“ bleibt erreichbar'); pptKnopf(a, 'Zurücknehmen'); eq(a.$('S.p.pp.v.st'), 'zurueck');
  eq(a.$('JSON.stringify([S.plan[5], S.plan[6]])'), JSON.stringify([p0[5], p0[6]]), 'offene Tage exakt wie vor der Annahme'); eq(a.$('S.plan.slice(4).some(x => x && x.ppK)'), false, 'an den offenen Tagen bleibt keine gekürzte Einheit zurück'); pptOk(a);
});

test('C1: Wird die laufende Woche neu erzeugt (FTP, Fitness-Checks, Zyklus, Ziel, „Plan anpassen“), bleiben die mit Zustimmung angepassten Tage; ist nichts mehr davon da, zeigt die Karte nicht weiter „übernommen“', async () => {
  const a = await pptApp(5); pptBlock(a, 300, 240, PPT_SK60); const vor = a.$('tPO()'); a.$("ppNach('start')"); a.page(null); pptKnopf(a, 'Folgewochen anpassen');
  const nach = a.$('tPO()'), n = a.$('S.plan.filter(x => x && x.ppK).length'); ok(n >= 1, 'Voraussetzung: die laufende Woche ist direkt geändert (' + n + ' Tage)'); ok(nach !== vor);
  /* Vergleich ohne die Marke „kept“, die das Neuerzeugen dem heutigen Tag gibt: Art, Dauer, Name und Kürzung je Tag, dazu die Änderungen kommender Wochen */
  const kern = t => { const [P, ov] = JSON.parse(t); return JSON.stringify([P.map(x => [x.t, x.m || 0, x.n, x.ppK || 0, x.ppVon || 0]), ov]); };
  const gleich = m => { eq(kern(a.$('tPO()')), kern(nach), m + ': laufende Woche und kommende Wochen bleiben angepasst'); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['block', 'ja'], m + ': Vorschlag bleibt angenommen'); };
  a.$('replanCyc(); save(); render()'); gleich('replanCyc');
  a.$('setTests(S.p.tests); applyGoal("weight", S.p.weight); setCyc("cycAdapt", S.p.cycAdapt)'); gleich('setTests, applyGoal, setCyc');
  a.$('S.plan = keepT(genWeek(S.p, S.wk)); ppJaPruef(); save(); render()'); gleich('Plan-Check übernommen (keepT)');
  a.page(null); eq(a.$('tKn()'), ['Zurücknehmen'], 'Karte mit „Zurücknehmen“'); pptKnopf(a, 'Zurücknehmen'); eq(kern(a.$('tPO()')), kern(vor), '„Zurücknehmen“ stellt Plan und S.ov wieder her');
  /* Der Nutzer ändert den Plan so, dass an den Tagen andere Einheiten stehen: die neue Woche gilt, nichts bleibt „übernommen“ */
  pptFall5Echt(a); a.$("ppNach('start')"); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['woche', 'offen'], 'Voraussetzung: „Woche anpassen“ für die echte Woche'); a.page(null); pptKnopf(a, 'Woche anpassen'); ok(a.$('S.plan.some(x => x && x.ppK)'));
  a.$('S.plan.forEach(x => { if (x && x.ppK && x.ppO) x.ppO = {...x.ppO, m:(x.ppO.m || 0) + 5}; }); S.plan = keepT(genWeek(S.p, S.wk)); ppJaPruef(); save(); render()');
  eq(a.$('S.plan.some(x => x && x.ppK)'), false, 'geänderter Plan: die neu erzeugten Einheiten gelten'); eq(a.$('S.p.pp.v.st'), 'alt', 'der Vorschlag gilt nicht weiter als übernommen'); a.page(null); eq(a.$('tKn()'), null, 'keine Karte mit „übernommen“'); pptOk(a);
});

test('Höchstens ein Vorschlag pro Tag: nach „Plan so lassen“ am selben Tag kein weiterer, am Folgetag neu geprüft; Entlastung geht vor „Woche anpassen“', async () => {
  const a = await pptApp(6); pptFall5(a); a.$("ppNach('start')"); a.page(null); pptKnopf(a, 'Plan so lassen'); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['woche', 'nein']);
  /* derselbe Tag: auch ein anderer Anlass (Entlastung) führt zu keinem zweiten Vorschlag */
  a.$(`S.p.pp.cw = 0; S.done = {0:true}; S.plan[0] = tB(120); tBp(0, 120, 200); tNeu(); save(); render()`); pptOhneTipp(a, "ppNach('fahrt')");
  eq(a.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['woche', 'nein'], 'am selben Tag kein zweiter Vorschlag'); eq(a.$('S.p.pp.u.st'), 'beob', 'nur Text'); a.page(null); eq(a.w.document.querySelectorAll('[onclick^="ppJa"]').length, 0);
  /* Folgetag: neu geprüft, Entlastung (P-5) vor „mehrere Ausfälle“ (C) */
  a.setNow(pptZeit(6, 1)); a.page(null); a.$("S.p.pp.cw = 0; tNeu(); ppNach('tag')"); const v = a.$('S.p.pp.v'); eq([v.art, v.st, v.j, v.d], ['entl', 'offen', 1, '2026-12-15'], 'am Folgetag: Entlastung zuerst');
  eq(a.w.document.querySelectorAll('[onclick^="ppJa"]').length, 1, 'genau ein Knopf zum Annehmen'); pptOk(a);
});

/* ---------- Prüffall 6, P-16 bis P-22 ---------- */
/* Woche 5, Montag nach der Erholungswoche 4: Wochen 1–3 mit dm von 450 Min. und Belastung dt von 330, Schlüsseleinheiten sk je Woche */
const pptBlock = (a, dm, dt, sk) => a.$(`(() => { const q = ppSt(true), sk = ${JSON.stringify(sk)}; [1, 2, 3].forEach(k => { q.w[k] = tSt(k, ${dm}, 450, ${dt}, 330, sk[k - 1]); }); q.b = {}; q.v = null; q.cw = S.wk; q.bw = S.wk; q.amv = ''; q.am = ''; S.ov = {}; S.done = {}; S.ae = {L:[], no:[], un:[]}; S.man = (S.man || []).filter(r => r.day < wkDay(S.wk, 0)); tNeu(); save(); render(); })()`);
const PPT_SK60 = [[2, 4], [1, 2], [1, 2]];
test('Prüffall 6: Ende der Erholungswoche, Belastung 78 %, Schlüsseleinheiten 60 % → „hinter dem Plan“, Folgewochen auf Ist × 1,08; nur ein Zeichen → „beobachten“ ohne Vorschlag; Wochenampel ohne Knopf', async () => {
  const a = await pptApp(5); eq(a.$('[ppRecW(S.p, 4), ppRecW(S.p, 5), ppRecW(S.p, 8)]'), [true, false, true], 'Voraussetzung: Erholungswochen 4 und 8');
  /* nur Z1 hinter: beobachten */
  pptBlock(a, 300, 240, [[2, 2], [2, 2], [2, 2]]); pptOhneTipp(a, "ppNach('start')"); let b = a.$('S.p.pp.b[4]'); eq([b.erg, b.z.z1.r, b.z.z2.r], ['beob', -1, 0], 'nur die Belastung liegt darunter'); eq(a.$('S.p.pp.v'), null, 'kein Vorschlag');
  eq(a.$('S.p.pp.w[4].amp'), 'beob', 'Ampel: beobachten');
  /* der Prüffall */
  pptBlock(a, 300, 240, PPT_SK60); pptOhneTipp(a, "ppNach('start')"); b = a.$('S.p.pp.b[4]');
  eq([b.erg, b.z.z1.n, b.z.z1.r, b.z.z2.n, b.z.z2.r, b.von, b.bis], ['hinter', 78, -1, 60, -1, 1, 4], 'Blockbilanz'); ok(['steigt', 'stabil', 'faellt'].includes(b.tr), 'Fitness nur als Trend');
  const v = a.$('S.p.pp.v'); eq([v.art, v.st, v.bw, v.pw], ['block', 'offen', 4, 5], 'ein Vorschlag für die Folgewochen');
  const L = a.$("ppBlockPlan(S.p.pp, S.p.pp.b[4]).map(e => ({pw:e.pw, von:e.von, zm:e.zm, auf:e.auf, rec:e.rec || 0, h:tHart(e.P), h0:tHart(e.P0), mehr:e.P.some((x, i) => (x.m || 0) > (e.P0[i].m || 0))}))");
  eq(L.map(e => e.pw), [5, 6, 7, 8], 'Belastungswochen bis zur Erholungswoche (höchstens 3) und die Erholungswoche'); eq(L.map(e => e.rec), [0, 0, 0, 1]);
  eq(L.slice(0, 3).map(e => e.zm), [300, 324, 350], 'Woche 1 = Ist (300 Min.), danach je Woche × 1,08'); ok(L[3].zm <= Math.round(.65 * 350) && L[3].zm <= L[3].von, 'Erholungswoche höchstens 65 % der letzten angepassten Woche: ' + L[3].zm);
  L.forEach(e => { ok(e.auf <= e.von, `Woche ${e.pw}: nie über Plan`); ok(e.zm >= Math.round(.6 * e.von) - 1, `Woche ${e.pw}: nicht unter 60 % des Plans`); ok(Math.abs(e.auf - e.zm) <= 15, `Woche ${e.pw}: im Raster am Ziel (${e.auf} zu ${e.zm})`); eq(e.h, e.h0, `Woche ${e.pw}: harte Einheiten bleiben`); eq(e.mehr, false, `Woche ${e.pw}: nichts wird länger`); });
  eq(v.wl, L.map(e => ({pw:e.pw, von:e.von, auf:e.auf})), 'Vorschlag nennt dieselben Wochen und Zeiten');
  a.page(null); eq(a.$('tKn()'), ['Folgewochen anpassen', 'Plan so lassen']); ok(/Du bist in den letzten 4 Wochen unter dem Plan geblieben\./.test(a.$('tTx()')) && /Belastung: 78 % des Plans\./.test(a.$('tTx()')) && /Schlüsseleinheiten: 6 von 10 gefahren\./.test(a.$('tTx()')), a.$('tTx()'));
  /* Wochenampel und Blockbilanz im Wochenrückblick der Woche 4 */
  eq(a.$('[S.p.pp.w[4].amp, S.p.pp.w[4].az]'), ['ab', [1, 4]]); pptBlockbilanz(a); const amp = a.$("tTx('fx-ppa')"); ok(/Letzte 4 Wochen: weicht ab/.test(amp) && /Woche 1 bis 4/.test(amp), 'Ampel mit Wort und Zeitraum: ' + amp); eq(a.$("tKn('fx-ppa')"), [], 'Ampel nie mit Knopf');
  const bb = a.$("tTx('fx-ppb')"); ok(/Hinter dem Plan/.test(bb) && /Woche 1 bis 4/.test(bb) && /78 %/.test(bb) && /6 von 10 gefahren/.test(bb), bb); eq(a.$("tKn('fx-ppb')"), ['Folgewochen anpassen', 'Plan so lassen'], 'genau ein Vorschlag in der Blockbilanz');
  a.page('check'); ok(/Hinter dem Plan/.test(a.$("tTx('fx-pp')")), 'Blockbilanz auch im Plan-Check');
  /* Ist über dem Plan: nichts zu senken; Untergrenze 60 %; vorsichtig × 1,05; unter 8 Wochen bis zum Rennen „Ziel prüfen“ */
  pptBlock(a, 600, 240, PPT_SK60); a.$("ppNach('start')"); eq([a.$('S.p.pp.b[4].erg'), a.$('S.p.pp.v')], ['hinter', null], 'Ist erreicht den Plan: kein Vorschlag');
  pptBlock(a, 100, 240, PPT_SK60); a.$("ppNach('start')"); ok(a.$("ppBlockPlan(S.p.pp, S.p.pp.b[4]).every(e => e.rec || e.zm >= Math.round(.6 * e.von))"), 'Untergrenze 60 % des Plans');
  pptBlock(a, 300, 240, PPT_SK60); a.$("ppNach('start')"); eq(a.$("(() => { const l = S.p.lvl; S.p.lvl = 'new'; const r = ppBlockPlan(S.p.pp, S.p.pp.b[4]).slice(0, 3).map(e => e.zm); S.p.lvl = l; return r; })()"), [300, 315, 331], 'vorsichtig: × 1,05');
  eq(a.$("(() => { const e = S.p.eventDate, f = d => { S.p.eventDate = iso(d); const r = ppBlockHinter(S.p.pp, {...S.p.pp.b[4], vg:0}); return r ? !!r.ziel : null; }; const r = [f(55), f(56)]; S.p.eventDate = e; return r; })()"), [true, false], 'unter 8 Wochen bis zum Rennen: Verweis „Ziel prüfen“');
  pptOk(a);
});

test('Folgewochen anpassen: Änderung erst nach dem Tipp, als Änderungen der Wochen (src pp); Wochenbilanz ohne „fehlt“ und ohne Ausgleich; zweiter Lauf ändert nichts; Verfall einer Änderung; „Zurücknehmen“ exakt', async () => {
  const a = await pptApp(5); pptBlock(a, 300, 240, PPT_SK60); const vor = a.$('tPO()'), w0 = a.$('[5, 6, 7, 8].map(w => ppSum(w === S.wk ? S.plan : genWeek(S.p, w)))'), h0 = a.$('[5, 6, 7, 8].map(w => tHart(w === S.wk ? S.plan : genWeek(S.p, w)))');
  pptOhneTipp(a, "ppNach('start')"); const wl = a.$('S.p.pp.v.wl'); eq(wl.map(x => x.von), w0, 'Vorschlag nennt den Plan richtig'); a.page(null); eq(a.$('tPO()'), vor, 'Anzeige ändert nichts');
  pptKnopf(a, 'Folgewochen anpassen'); const v = a.$('S.p.pp.v'); eq([v.art, v.st, v.n], ['block', 'ja', 4]);
  eq(a.$('[5, 6, 7, 8].map(w => ppSum(w === S.wk ? S.plan : genWeek(S.p, w)))'), wl.map(x => x.auf), 'alle vier Wochen wie vorgeschlagen'); eq(a.$('[5, 6, 7, 8].map(w => tHart(w === S.wk ? S.plan : genWeek(S.p, w)))'), h0, 'harte Einheiten bleiben');
  const ops = a.$('tOps()'); ok(ops.length >= 3 && ops.every(o => /^[678]:(len|set)\/pp\//.test(o)), 'kommende Wochen als Änderungen mit eigener Quelle: ' + ops.join(' '));
  ok(/Vor dem Anpassen der Folgewochen/.test(a.$('bkUndo && bkUndo.why')), 'Schnappschuss'); ok(/Woche 5 bis 8: an das Gefahrene angepasst/.test(a.$('S.log[0].title')) && /nach Zustimmung/.test(a.$('S.log[0].text')), 'Logbuch: ' + a.$('S.log[0].title'));
  /* Wochenbilanz: neues Soll */
  const bil = a.$('tBil()'); eq([bil.lost, bil.fehlt, bil.cut, bil.ausgleich, bil.soll], [0, 0, 0, false, wl[0].auf], 'Wochenbilanz ohne „fehlt“ und ohne Ausgleich'); eq(a.$('impWkOk(S.p, 6, phases(S.p))'), false, 'P-26');
  a.page('week'); eq(a.w.document.querySelectorAll('button[onclick^="impCmpGo"]').length, 0); ok(!/fehl/i.test(a.$("tTx('fx-imp')")), a.$("tTx('fx-imp')"));
  ok(/nach dem angepassten Plan/.test(a.$("psSpaeterT('aus')")), 'P-27: Satz im Plan-Check');
  a.page(null); eq(a.$('tKn()'), ['Zurücknehmen']);
  /* zweiter Lauf */
  const s1 = a.$('tPO()'); a.$("tNeu(); ppRun('start'); ppRun('tag')"); eq(a.$('tPO()'), s1); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['block', 'ja'], 'kein neuer Vorschlag');
  /* Verfall einer einzelnen Änderung: passt die Kennung der Einheit nicht mehr, bleibt der Tag wie geplant, mit Hinweis */
  const vf = a.$(`(() => { const w = 6, o = woOps(w)[0], alt = o.base, plan = genWeek(S.p, w, true)[o.i]; o.base = paSig({...plan, m:999}); const P = genWeek(S.p, w), r = {wu:(P.woLost || []).map(x => x.wu), m:P[o.i].m, planM:plan.m, text:woNote(P, w).replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ')}; o.base = alt; return r; })()`);
  eq(vf.wu, ['pp'], 'eigener Verfallshinweis'); eq(vf.m, vf.planM, 'Einheit bleibt, wie sie geplant ist'); ok(/Die Anpassung an dein Training/.test(vf.text) && !/Coach/.test(vf.text), vf.text);
  /* Zurücknehmen */
  pptKnopf(a, 'Zurücknehmen'); eq(a.$('tPO()'), vor, '„Zurücknehmen“ stellt Plan und S.ov exakt wieder her'); eq(a.$('[S.p.pp.v.st, ppOps().length, S.p.pp.aus.length]'), ['zurueck', 0, 0]);
  eq(a.$('tBil().soll'), w0[0]); a.$("tNeu(); ppRun('start')"); eq(a.$('S.p.pp.v.st'), 'zurueck', 'danach kein neuer Vorschlag'); pptOk(a);
});

test('Folgewochen angepasst, dann Wochenwechsel: die gekürzte Woche läuft, Wochenbilanz ohne „fehlt“, Heute ohne Karte, „Zurücknehmen“ in der Blockbilanz, Neustart', async () => {
  let a = await pptApp(5); pptBlock(a, 300, 240, PPT_SK60); a.$("ppNach('start')"); a.page(null); pptKnopf(a, 'Folgewochen anpassen');
  const soll6 = a.$('ppSum(genWeek(S.p, 6))'), plan6 = a.$('genWeek(S.p, 6, true).map(x => [x.t, x.m || 0])'), soll7 = a.$('ppSum(genWeek(S.p, 7))'), plan7 = a.$('ppSum(genWeek(S.p, 7, true))'); pptWeiter(a);
  eq(a.$('[S.wk, ppSum(S.plan)]'), [6, soll6], 'Woche 6 läuft gekürzt'); const bil = a.$('tBil()'); eq([bil.lost, bil.fehlt, bil.cut, bil.ausgleich, bil.soll], [0, 0, 0, false, soll6], 'Wochenbilanz');
  a.page('week'); eq(a.w.document.querySelectorAll('button[onclick^="impCmpGo"]').length, 0); ok(!/fehl/i.test(a.$("tTx('fx-imp')")));
  a.page(null); eq(a.$('tKn()'), null, 'nach der Woche der Annahme keine Karte mehr auf Heute'); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['block', 'ja']); ok(a.$('S.p.pp.v.st') !== 'offen');
  a.$('rcSel.w = 4'); a.page('rc'); a.$("goPg('rc-w')"); eq(a.$("tKn('fx-ppb')"), ['Zurücknehmen'], '„Zurücknehmen“ bleibt in der Blockbilanz');
  const b = await boot({now:pptZeit(6), store:a.store()}); eq(b.$('[S.p.pp.v.st, ppSum(S.plan), ppSum(genWeek(S.p, 7)), (genWeek(S.p, 7).woLost || []).length]'), ['ja', soll6, soll7, 0], 'Neustart: alles bleibt'); pptOk(b, 'Neustart');
  a = b; pptHelfer(a); a.$('rcSel.w = 4'); a.page('rc'); a.$("goPg('rc-w')"); pptKnopf(a, 'Zurücknehmen', 'fx-ppb');
  eq(a.$('S.plan.map(x => [x.t, x.m || 0])'), plan6, 'laufende Woche wieder wie im Plan'); eq(a.$('[ppSum(genWeek(S.p, 7)), ppOps().length, S.p.pp.v.st]'), [plan7, 0, 'zurueck'], 'kommende Wochen wieder wie im Plan'); pptOk(a);
});

test('P-26: Ein vorhandener Ausgleich entfällt beim Annehmen der Senkung mit Hinweis und kommt beim Zurücknehmen exakt wieder', async () => {
  const a = await pptApp(5); pptBlock(a, 300, 240, PPT_SK60);
  a.$(`(() => { const w = 6, P = genWeek(S.p, w), i = P.findIndex(x => x.t === 'base' && !x.parts), x = P[i]; woAdd(w, {op:'len', i, base:coWuPreSig(w, i), u:{...x, m:x.m + 15, wuLen:x.m, imp:1}, src:'imp'}); save(); })()`);
  eq(a.$('impOps().length'), 1, 'Voraussetzung: ein Ausgleich eingeplant'); const vor = a.$('tPO()'); pptOhneTipp(a, "ppNach('start')"); a.page(null); pptKnopf(a, 'Folgewochen anpassen');
  eq(a.$('impOps().length'), 0, 'Ausgleich entfernt'); ok(/Der eingeplante Ausgleich entfällt damit\./.test(a.$('S.log[0].text')), 'mit Hinweis: ' + a.$('S.log[0].text')); ok(a.$('tOps()').every(o => /\/pp\//.test(o)));
  a.page(null); pptKnopf(a, 'Zurücknehmen'); eq(a.$('tPO()'), vor, 'Plan und S.ov exakt wie vorher, der Ausgleich steht wieder'); eq(a.$('impOps().length'), 1); pptOk(a);
});

test('Blockbilanz: Grenzen der Zeichen (Belastung 85/115 %, Schlüsseleinheiten 75 %, harte Einheiten, FTP +3/−5 %), Ergebnis nur bei zwei gleichgerichteten Zeichen mit einem Hauptzeichen, mindestens 3 gültige Wochen, Trend ±2', async () => {
  const a = await pptApp(6), ftp = a.$('S.p.ftp');
  /* Wochen 2–5 mit Soll-Belastung 100 je Woche; dt und sk je Woche oder für alle; exe: bewertete harte Einheiten [Woche, Urteil, Empfinden] */
  a.$(`window.tZ = (dt, sk, o) => { o = o || {}; const q = {w:{}, b:{}}; [2, 3, 4, 5].forEach((k, n) => { q.w[k] = tSt(k, 400, 400, Array.isArray(dt) ? dt[n] : dt, 100, Array.isArray(sk[0]) ? sk[n] : sk); if ((o.ausn || []).includes(k)) { q.w[k].gu = 0; q.w[k].ausn = 'krank'; } });
    S.p.exe = {}; (o.exe || []).forEach(([k, verdict, rpe], n) => { S.p.exe[k + '-' + (1 + n)] = {x:{t:'sst', n:'Sweet Spot', m:75}, verdict, rpe:rpe || 6, day:wkDay(k, 1), a:{day:wkDay(k, 1)}}; });
    ftpCalc = () => o.ftp || null; ekFahrten = () => o.ek || null; efTrend = () => o.ef || null; const r = ppZeichenR(q, 5, ppCtx()); return [r.erg, r.ng, Object.fromEntries(Object.entries(r.z).map(([k, v]) => [k, v.r]))]; };`);
  const Z = (dt, sk, o) => a.$(`tZ(${JSON.stringify(dt)}, ${JSON.stringify(sk)}, ${JSON.stringify(o || {})})`), z = (...x) => Z(...x)[2];
  eq([z(85, [2, 2]).z1, z(84, [2, 2]).z1, z(114, [2, 2]).z1, z(116, [2, 2]).z1], [0, -1, 0, 1], 'Belastung: unter 85 % hinter, über 115 % voraus (genau 115 %: eigener Test)');
  eq([z(100, [3, 4]).z2, z(100, [[2, 4], [3, 4], [3, 4], [3, 4]]).z2], [0, -1], 'Schlüsseleinheiten: 75 % im Plan, darunter hinter');
  const ok3 = [[2, 'ok'], [3, 'ok'], [4, 'ok']];
  eq([z(100, [2, 2], {exe:ok3}).z3, z(100, [2, 2], {exe:[[2, 'ok'], [3, 'under'], [4, 'under']]}).z3, z(100, [2, 2], {exe:[[2, 'ok'], [3, 'ok'], [4, 'under']]}).z3, z(100, [2, 2], {exe:[[2, 'ok'], [3, 'ok'], [4, 'ok', 10]]}).z3, z(100, [2, 2], {exe:[[2, 'ok'], [3, 'ok']]}).z3 === undefined],
    [1, -1, 0, 0, true], 'harte Einheiten: alle im Ziel voraus, ab zwei unter Ziel hinter, Empfinden über dem Rahmen nicht voraus, unter drei bewerteten kein Zeichen');
  const F = (f, conf) => z(100, [2, 2], {ftp:{v:Math.round(ftp * f), conf, mode:'v20'}}).z4;
  eq([F(1.031, 'mittel'), F(1.026, 'hoch'), F(.948, 'hoch'), F(.948, 'mittel'), F(.952, 'hoch'), F(1.1, 'gering') === undefined], [1, 0, -1, 0, 0, true], 'FTP aus Fahrten: ab +3 % voraus, ab −5 % nur bei hohem Vertrauen hinter, geringes Vertrauen zählt nicht');
  /* Ergebnis (P-18, P-19) */
  const neben = {ef:{n:5, conf:'mittel', ch:-6}, ek:{v:12}};
  eq(Z(100, [2, 2])[0], 'plan', 'alles im Plan'); eq(Z(80, [2, 2])[0], 'beob', 'ein Zeichen: beobachten'); eq(Z(80, [1, 2])[0], 'hinter', 'zwei Hauptzeichen hinter');
  eq(Z(80, [1, 2], {ftp:{v:Math.round(ftp * 1.05), conf:'hoch'}})[0], 'beob', 'widersprechendes Hauptzeichen: beobachten');
  eq(Z(100, [2, 2], neben), ['beob', 4, {z1:0, z2:0, z5:-1, z6:-1}], 'zwei Nebenzeichen allein ergeben kein Ergebnis'); eq(Z(80, [2, 2], {ek:{v:12}})[0], 'hinter', 'Hauptzeichen und ein Nebenzeichen');
  eq(Z(120, [2, 2], {exe:ok3})[0], 'voraus', 'zwei Hauptzeichen voraus');
  eq(Z(80, [1, 2], {ausn:[3]}).slice(0, 2), ['hinter', 3], 'drei gültige Wochen reichen'); eq(Z(80, [1, 2], {ausn:[3, 4]}).slice(0, 2), ['daten', 2], 'zwei gültige Wochen: zu wenig Daten');
  /* P-16: Fitness nur als Trend, ±2 in 28 Tagen */
  const tr = d => a.$(`(() => { const f = ppFitDiff; ppFitDiff = (X, n) => n === 28 ? ${d} : 0; S.p.pp.b = {}; S.p.recW = [...new Set([...(S.p.recW || []), S.wk - 1])]; tNeu(); ppRun('start'); ppFitDiff = f; return (S.p.pp.b[S.wk - 1] || {}).tr; })()`);
  eq([tr(2.1), tr(2), tr(-2), tr(-2.1)], ['steigt', 'stabil', 'stabil', 'faellt'], 'Trend'); ok(!/ctl|Fitness-Punkte/i.test(JSON.stringify(a.$('S.p.pp.b'))), 'keine Fitness-Punkte in der Bilanz'); pptOk(a);
});

/* ---------- P-23: voraus ---------- */
test('+10 % Umfang: nur bei Belastung voraus, Schlüsseleinheiten ab 90 %, aktuellem FTP, Fitness-Anstieg höchstens +5; nur Grundlage und Long Ride; Annahme und „Zurücknehmen“ exakt', async () => {
  const a = await pptApp(5);
  a.$(`ovlSignals = () => []; ppFitDiff = () => 3; ftpCalc = () => null; S.p.ftpH = [{d:iso(-7), v:S.p.ftp}];
    window.tVoraus = (dt, sk) => { const q = ppSt(true); [1, 2, 3].forEach(k => { q.w[k] = tSt(k, 460, 450, dt, 330, sk); }); q.b = {}; q.v = null; q.cw = S.wk; q.bw = S.wk; S.ov = {}; S.done = {}; tNeu(); save(); render(); ppNach('start'); return S.p.pp.b[4]; };`);
  const vor0 = a.$('(S.ov = {}, tPO())'); const b = a.$('tVoraus(420, [2, 2])'); eq([b.erg, b.z.z1.r, b.z.z2.n], ['beob', 1, 100], 'nur die Belastung liegt darüber: ein Zeichen reicht nicht für „voraus“ (P-19)'); eq(a.$('S.p.pp.v'), null, 'kein Vorschlag aus einem Zeichen'); eq(a.$('tPO()'), vor0);
  /* zwei Zeichen voraus: Belastung und FTP aus Fahrten */
  a.$("ftpCalc = () => ({v:Math.round(S.p.ftp * 1.05), conf:'mittel', mode:'v20'})"); const b2 = a.$('tVoraus(420, [2, 2])'); eq([b2.erg, b2.z.z1.r, b2.z.z4.r], ['voraus', 1, 1], 'Blockbilanz voraus');
  const v = a.$('S.p.pp.v'); eq([v.art, v.st, v.bw], ['plus', 'offen', 4], 'FTP ist aktuell: „Umfang erhöhen“'); eq(a.$('tPO()'), vor0, 'ohne Tipp keine Änderung');
  const L = a.$("ppPlusPlan().map(e => ({pw:e.pw, von:e.von, auf:e.auf, h:tHart(e.P), h0:tHart(e.P0), ruhe:[e.P0, e.P].map(P => P.filter(x => !(x.m > 0)).length), arten:e.ch.map(c => e.P0[c.i].t), kuerzer:e.P.some((x, i) => (x.m || 0) < (e.P0[i].m || 0))}))");
  ok(L.length >= 1 && L.length <= 3, 'höchstens 3 Belastungswochen'); L.forEach(e => { ok(e.auf > e.von && e.auf <= e.von * 1.1 + .5, `Woche ${e.pw}: höchstens +10 % (${e.von} → ${e.auf})`); eq(e.h, e.h0, 'keine zusätzliche harte Einheit'); eq(e.ruhe[0], e.ruhe[1], 'kein Ruhetag wird belegt'); ok(e.arten.every(t => t === 'base' || t === 'long'), 'nur Grundlage und Long Ride: ' + e.arten); eq(e.kuerzer, false); });
  ok(L.every(e => !a.$(`ppRecW(S.p, ${e.pw})`)), 'keine Erholungswoche');
  /* Bedingungen einzeln */
  const kand = mod => a.$(`(() => { ${mod || ''}; const r = ppPlusKand(S.p.pp, {...S.p.pp.b[4], vg:0, ...(window.tB4 || {})}); window.tB4 = null; return r ? r.art : null; })()`);
  eq(kand(), 'plus', 'alle Bedingungen erfüllt'); eq(kand("tB4 = {z:{...S.p.pp.b[4].z, z1:{n:110, r:0}}}"), null, 'Belastung nicht voraus');
  eq(kand("tB4 = {z:{...S.p.pp.b[4].z, z2:{n:89, a:8, b:9, r:0}}}"), null, 'Schlüsseleinheiten unter 90 %'); eq(kand("tB4 = {z:{...S.p.pp.b[4].z, z2:{n:90, a:9, b:10, r:0}}}"), 'plus', 'Schlüsseleinheiten genau 90 %');
  eq([kand('ppFitDiff = () => 5'), kand('ppFitDiff = () => 5.1'), kand('ppFitDiff = () => null')], ['plus', null, null], 'Fitness-Anstieg höchstens +5'); a.$('ppFitDiff = () => 3');
  eq(kand("ovlSignals = () => ['eins']"), null, 'ein Ermüdungszeichen'); a.$('ovlSignals = () => []');
  eq(kand("S.p.ftpH = [{d:iso(-42), v:S.p.ftp}]"), null, 'FTP älter als 4 Wochen'); eq(kand('npOver = true'), 'plus', 'ohne Leistungsmesser entfällt die FTP-Bedingung'); a.$('npOver = null; S.p.ftpH = [{d:iso(-7), v:S.p.ftp}]');
  /* Annahme und Zurücknehmen */
  a.page(null); eq(a.$('tKn()'), ['Umfang erhöhen', 'Plan so lassen']); ok(/Es kommt keine harte Einheit dazu\./.test(a.$('tTx()')), a.$('tTx()')); pptKnopf(a, 'Umfang erhöhen');
  eq(a.$('S.p.pp.v.wl.map(x => ppSum(x.pw === S.wk ? S.plan : genWeek(S.p, x.pw)))'), a.$('S.p.pp.v.wl.map(x => x.auf)'), 'Wochen wie vorgeschlagen'); ok(/Umfang erhöht/.test(a.$('S.log[0].title')));
  eq(a.$('tBil().ausgleich'), false); eq(a.$('ppSenkt()'), false, 'eine Erhöhung sperrt den Ausgleich nicht');
  a.page(null); pptKnopf(a, 'Zurücknehmen'); eq(a.$('tPO()'), vor0, '„Zurücknehmen“ stellt Plan und S.ov exakt wieder her'); pptOk(a);
});

test('Prüffall 7: harte Einheiten und FTP voraus, FTP 6 Wochen alt, 2 Überlastungszeichen → kein FTP-Vorschlag, Verweis auf die Überlastungskarte; ohne Zeichen „FTP prüfen“ (FTP bleibt), Grenze 4 Wochen; ohne Leistungsmesser nie', async () => {
  const a = await pptApp(5);
  a.$(`ftpCalc = () => ({v:Math.round(S.p.ftp * 1.05), conf:'mittel', mode:'v20'}); testWeeks = () => []; S.p.exe = {}; [1, 2, 3].forEach(k => { S.p.exe[k + '-1'] = {x:{t:'sst', n:'Sweet Spot', m:75}, verdict:'ok', rpe:6, at:Date.now(), day:wkDay(k, 1), a:{day:wkDay(k, 1)}}; });
    window.tLage = (alt, ovl) => { const q = ppSt(true); [1, 2, 3].forEach(k => { q.w[k] = tSt(k, 440, 450, 330, 330, [2, 2]); }); q.b = {}; q.v = null; q.cw = S.wk; q.bw = S.wk; S.ov = {}; S.done = {}; S.p.xTests = []; S.p.ftpH = [{d:iso(-alt), v:S.p.ftp}]; ovlSignals = () => ovl; tNeu(); save(); render(); ppNach('start'); return S.p.pp.b[4]; };`);
  const vor = a.$('(S.ov = {}, S.p.xTests = [], tPO())'), ftp = a.$('S.p.ftp');
  let b = a.$("tLage(42, ['Zeichen eins', 'Zeichen zwei'])"); eq([b.erg, b.z.z3.r, b.z.z4.r, b.hin], ['voraus', 1, 1, 'ovl'], 'Blockbilanz voraus mit Verweis'); eq(a.$('S.p.pp.v'), null, 'kein Vorschlag'); eq(a.$('tPO()'), vor);
  pptBlockbilanz(a); const t = a.$("tTx('fx-ppb')"); ok(/Vor dem Plan/.test(t) && /Dazu steht ein Hinweis auf der Startseite, einen weiteren Vorschlag gibt es hier nicht\./.test(t), t); eq(a.$("tKn('fx-ppb')"), [], 'kein Knopf');
  b = a.$("tLage(42, ['eins'])"); eq([b.erg, b.hin], ['voraus', 'mued'], 'ein Ermüdungszeichen: beobachten'); eq(a.$('S.p.pp.v'), null);
  /* Gegenprobe ohne Zeichen; Grenze: FTP 27 Tage alt → kein „FTP prüfen“, 28 Tage → Vorschlag */
  b = a.$('tLage(27, [])'); ok(!a.$('S.p.pp.v') || a.$('S.p.pp.v.art') !== 'ftp', 'FTP jünger als 4 Wochen: kein „FTP prüfen“');
  b = a.$('tLage(28, [])'); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['ftp', 'offen'], 'FTP genau 4 Wochen alt');
  b = a.$('tLage(42, [])'); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st, S.p.pp.u.st]'), ['ftp', 'offen', 'vor']); eq(a.$('tPO()'), vor, 'ohne Tipp keine Änderung'); eq(a.$('(S.p.xTests || []).length'), 0);
  a.page(null); eq(a.$('tKn()'), ['FTP prüfen', 'Plan so lassen']); pptKnopf(a, 'FTP prüfen'); eq(a.$('S.p.ftp'), ftp, 'FTP ändert sich nie ohne Zustimmung'); eq(a.$('S.p.xTests'), [6], 'Fitness-Check für nächste Woche eingeplant'); eq(a.$('S.p.pp.v.tw'), 6);
  a.page(null); ok(/In Woche 6 ist ein Fitness-Check eingeplant/.test(a.$('tTx()')), a.$('tTx()')); pptKnopf(a, 'Zurücknehmen'); eq(a.$('S.p.xTests'), [], 'Check wieder gestrichen'); eq(a.$('tPO()'), vor, 'Plan und S.ov exakt wie vorher'); eq(a.$('S.p.ftp'), ftp);
  /* steht in den nächsten 2 Wochen ein Fitness-Check, entfällt der Vorschlag */
  a.$('testWeeks = () => [6]'); a.$('tLage(42, [])'); ok(!a.$('S.p.pp.v') || a.$('S.p.pp.v.art') !== 'ftp', 'Fitness-Check steht schon an'); a.$('testWeeks = () => []');
  /* ohne Leistungsmesser: Z4 und Z5 entfallen, kein FTP-Vorschlag */
  a.$('S.p.noPwr = true; save()'); eq(a.$('noPwr()'), true); b = a.$('tLage(42, [])'); eq([b.z.z4 || null, b.z.z5 || null], [null, null], 'ohne Leistungsmesser kein FTP-Zeichen'); ok(!a.$('S.p.pp.v') || a.$('S.p.pp.v.art') !== 'ftp', 'ohne Leistungsmesser kein FTP-Vorschlag');
  eq(a.$('ppFtpKand(S.p.pp, {pw:S.wk - 1, erg:"voraus", z:{z3:{r:1}, z4:{r:1}}})'), null, 'auch bei „voraus“ nicht'); a.page(null); ok(!/FTP prüfen/.test(a.text()), 'kein Knopf „FTP prüfen“'); pptOk(a);
});

test('Ohne Leistungsmesser: Urteil nach der Fahrt aus Zeit und Empfinden, harte Einheiten über das Empfinden, keine Laufzeitfehler', async () => {
  const a = await pptApp(6); a.$('S.p.noPwr = true; save()'); eq(a.$('noPwr()'), true); pptTag(a, 6, 2);
  a.$(`S.plan = [tR(), tB(100), {...tU('vo2'), m:90}, tR(), tU('sst'), tB(60), tL(150)]; S.done = {1:true, 2:true}; S.man = []; [1, 2].forEach(i => { const day = dstr(i); S.man.push({id:'n' + day, n:'Ohne Watt', day, ts:day + 'T08:00:00.000Z', sec:i === 1 ? 5700 : 5100, km:30}); }); save(); render()`);
  pptOhneTipp(a, "ppNach('fahrt')"); const u = a.$('S.p.pp.u'); eq([u.st, u.dm, u.pm, u.zp, u.sk], ['passt', 180, 190, 95, [1, 1]], 'Urteil aus der Zeit'); eq(a.$('S.p.pp.v'), null);
  ok(/^Plan passt\. Diese Woche 3:00 von 3:10 Std\., 95 %\./.test(a.$('ppZeile({}, 6, 2)')), a.$('ppZeile({}, 6, 2)'));
  /* Z3 über das Empfinden: zwei von drei harten Einheiten härter als vorgesehen → hinter; Z4, Z5, Z6 entfallen */
  const z = a.$(`(() => { const q = ppSt(true); [3, 4, 5].forEach(k => { q.w[k] = tSt(k, 440, 450, 330, 330, [2, 2]); }); S.p.exe = {}; [[3, 10], [4, 10], [5, 5]].forEach(([k, rpe]) => { S.p.exe[k + '-1'] = {x:{t:'sst', n:'Sweet Spot', m:75}, verdict:'nodata', rpe, day:wkDay(k, 1), a:{day:wkDay(k, 1)}}; }); return ppZeichenR(q, 5, ppCtx()).z; })()`);
  eq([z.z3 && z.z3.r, z.z3 && z.z3.b, z.z4 || null, z.z5 || null, z.z6 || null], [-1, 3, null, null, null], 'Zeichen ohne Leistungsmesser'); pptOk(a);
});

test('Mehrere Ausfälle spät in der Woche: Vorschlag für die Folgewoche als Änderung der Woche; Annahme und „Zurücknehmen“ exakt; Folgewoche Erholung → keiner', async () => {
  const a = await pptApp(6); pptTag(a, 6, 6);
  const lage = extra => a.$(`(() => { const w = S.wk, q = ppSt(true); S.prevPlan = null; q.w = {[w - 1]:tSt(w - 1, 240, 370, 200, 330, [1, 2])}; [1, 2, 3, 4].forEach(k => { q.w[k] = tSt(k, 240, 400, 200, 330, [1, 2]); }); q.b = {}; q.v = null; q.cw = 0; q.bw = w;
    S.man = []; S.done = {1:true, 2:true, 6:true}; S.plan = [tR(), {...tU('sst'), m:60}, tB(60), {...tU('vo2'), m:60}, tR(), tB(90), tL(210)]; S.ov = {}; ${extra || ''}; tNeu(); save(); render(); })()`);
  lage('S.p.recW = [...(S.p.recW || []), S.wk + 1]'); a.$("ppNach('start')"); ok(!a.$('S.p.pp.v') || a.$('S.p.pp.v.st') !== 'offen', 'Folgewoche ist Erholungswoche: kein Vorschlag'); ok(!['daten', 'ausn'].includes(a.$('S.p.pp.u.st')), 'Voraussetzung: genug Daten, keine Ausnahme'); a.$('S.p.recW = S.p.recW.filter(w => w !== S.wk + 1)');
  lage(); const vor = a.$('tPO()'), plan7 = a.$('genWeek(S.p, 7)'); pptOhneTipp(a, "ppNach('start')"); const v = a.$('S.p.pp.v'); eq([v.art, v.st, v.pw, v.fw, v.von], ['woche', 'offen', 6, 7, a.$('ppSum(genWeek(S.p, 7))')], 'Vorschlag für Woche 7');
  eq(v.zm, Math.round(Math.min(v.von, Math.max(240 * 1.1, .6 * v.von))), 'Ziel = min(Plan; max(Ist × 1,10; 0,6 × Plan))');
  a.page(null); eq(a.$('tKn()'), ['Folgewoche anpassen', 'Plan so lassen']); ok(/Nächste Woche \d:\d\d statt \d:\d\d Std\./.test(a.$('tTx()')), a.$('tTx()')); pptKnopf(a, 'Folgewoche anpassen');
  const n7 = a.$('genWeek(S.p, 7)'); eq(a.$('ppSum(genWeek(S.p, 7))'), v.auf); ok(n7.every((x, i) => (x.m || 0) <= (plan7[i].m || 0)), 'nichts hinzugefügt'); ok(a.$('tHart(genWeek(S.p, 7))').length <= 1 + (v.zm >= .75 * v.von ? 1 : 0), 'harte Einheiten: ' + a.$('tHart(genWeek(S.p, 7))'));
  eq(a.$('JSON.stringify(S.plan)'), JSON.stringify(JSON.parse(vor)[0]), 'laufende Woche unverändert'); ok(a.$('tOps()').every(o => /^7:(len|set)\/pp\//.test(o)), a.$('tOps()').join(' ')); eq(a.$('ppSenkt()'), true);
  a.page(null); pptKnopf(a, 'Zurücknehmen'); eq(a.$('tPO()'), vor, '„Zurücknehmen“ stellt Plan und S.ov exakt wieder her'); pptOk(a);
});

/* ---------- Prüffall 8, P-5 Nr. 1, P-25, P-30 ---------- */
test('Prüffall 8: 9 Krankheitstage oder Tapering → kein Urteil, kein Ausfall, kein Vorschlag, keine Ampel; ebenso Urlaub und längere Pause (ganz still)', async () => {
  const a = await pptApp(6); pptTag(a, 6, 2);
  /* krank: die ganze Vorwoche ab Dienstag und diese Woche bis Mittwoch = 9 Tage; dazu die Lage, die sonst „Woche anpassen“ auslöst */
  a.$(`(() => { const w = S.wk, sick = x => ({...tR(), n:'Ruhetag (krank)', feel:'sick', orig:x});
    S.prevPlan = {w:w - 1, plan:[tR(), sick(tU('sst')), sick(tB(60)), sick(tU('vo2')), sick(tB(60)), sick(tB(90)), sick(tL(180))], done:{}, pid:S.pid};
    S.plan = [sick(tB(60)), sick(tU('sst')), sick(tB(60)), {...tU('vo2'), m:60}, tR(), tB(90), tL(180)]; S.done = {}; S.man = []; S.p.exe = {}; S.ov = {};
    const q = ppSt(true); q.v = null; q.cw = 0; q.bw = 0; q.amv = ''; q.am = ''; q.w = {[w - 3]:tSt(w - 3, 240, 400, 200, 330, [0, 2]), [w - 2]:tSt(w - 2, 240, 400, 200, 330, [0, 2])}; q.b = {}; tNeu(); save(); render(); })()`);
  pptOhneTipp(a, "ppNach('start')"); let u = a.$('S.p.pp.u'); eq([u.st, u.gr], ['ausn', 'krank'], 'krank: kein Urteil'); eq(a.$('S.p.pp.v'), null, 'krank: kein Vorschlag');
  const r = a.$('S.p.pp.w[S.wk - 1]'); eq([r.ausn, r.gu, r.ak, r.sk], ['krank', 0, [], [0, 0]], 'Krankheitswoche: kein Ausfall, zählt nicht als gültige Woche'); a.page(null); eq(a.$('tKn()'), null, 'keine Karte');
  ok(/Du warst krank\. Ausgefallene Einheiten zählen nicht/.test(a.$("ppGrund(S.p.pp.u)")), 'erklärende Zeile');
  /* Urlaub heute */
  a.$(`S.plan = [tR(), tB(60), tB(60), {...tU('vo2'), m:60}, tR(), tB(90), tL(180)]; S.prevPlan = null; S.p.vac = [{from:iso(-1), to:iso(3)}]; S.p.pp.v = null; S.p.pp.cw = 0; tNeu(); save(); render()`); pptOhneTipp(a, "ppNach('start')");
  u = a.$('S.p.pp.u'); eq([u.st, u.gr], ['ausn', 'urlaub'], 'Urlaub: kein Urteil'); eq(a.$('S.p.pp.v'), null, 'Urlaub: kein Vorschlag'); a.$('S.p.vac = []');
  /* Tapering */
  const tp = a.$("phases(S.p).find(z => z.key === 'taper').from"); eq(tp, 28); pptTag(a, tp, 3);
  /* Sprung ohne Fahrten: längere Pause, ganz still */
  a.$("S.p.pp.v = {d:iso(-1), bis:iso(3), art:'woche', st:'offen', pw:S.wk, von:480, auf:300, zm:288}; tNeu(); ppNach('start')"); eq(a.$('[S.p.pp.u.st, S.p.pp.u.gr]'), ['ausn', 'pause'], 'Pause ab 7 Tagen: kein Urteil'); ok(!!a.$('gapInfo()'), 'Voraussetzung: Pause erkannt');
  a.page(null); eq(a.$('tKn()'), null, 'bei einer Pause bleibt die Karte ganz still, auch mit offenem Vorschlag');
  a.$(`S.gapSeen = lastAct(); S.p.pp.v = null; S.p.pp.cw = 0; S.p.pp.bw = 0; (() => { const q = S.p.pp, w = S.wk; q.w = {[w - 2]:tSt(w - 2, 240, 400, 200, 330, [0, 2]), [w - 1]:tSt(w - 1, 240, 400, 200, 330, [0, 2])}; q.b = {[w - 1]:{pw:w - 1, d:iso(0), von:w - 4, bis:w - 1, erg:'hinter', z:{z1:{n:70, r:-1}, z2:{n:50, a:1, b:2, r:-1}}}}; })(); tNeu(); save(); render()`);
  pptOhneTipp(a, "ppNach('start')"); u = a.$('S.p.pp.u'); eq([u.st, u.gr, a.$('S.wk')], ['ausn', 'taper', 28], 'Tapering: kein Urteil'); eq(a.$('S.p.pp.v'), null, 'Tapering: kein Vorschlag'); a.page(null); eq(a.$('tKn()'), null);
  eq(a.$("ppBlockHinter(S.p.pp, {...S.p.pp.b[S.wk - 1], vg:0})"), null, 'Tapering: Folgewochen nie anfassen');
  /* über 120 % im Tapering: nur Text */
  a.$(`S.done = {}; S.man = []; S.plan.forEach((x, i) => { if (i < 3 && x.m > 0) S.done[i] = true; }); S.plan[3] = {...tU('sst'), m:60}; S.plan[4] = {...tU('vo2'), m:60}; S.done[3] = true; tBp(3, 60, 140); tNeu(); save(); render()`); pptOhneTipp(a, "ppNach('fahrt')");
  eq(a.$('[S.p.pp.u.st, S.p.pp.v]'), ['ausn', null], 'Tapering mit 140 % Belastung: kein Vorschlag'); eq(a.w.document.querySelectorAll('[onclick^="ppJa"]').length, 0); pptOk(a);
});

test('3 Wochen vor dem A-Event bleiben unangetastet; in der Erholungswoche kein „Woche anpassen“', async () => {
  const a = await pptApp(5); const ende = a.$('ppPlanEnde()'); eq(ende, 29);
  const probe = w => a.$(`(() => { const alt = [S.wk, S.plan]; S.wk = ${w}; S.plan = genWeek(S.p, ${w}); const q = {w:{}, b:{}, aus:[]}; [1, 2, 3].forEach(k => { q.w[${w} - 1 - k] = tSt(${w} - 1 - k, 300, 450, 250, 330, [1, 2]); });
    const b = {pw:${w} - 1, von:${w} - 4, bis:${w} - 1, erg:'hinter', z:{}}, L = ppBlockPlan(q, b); S.wk = alt[0]; S.plan = alt[1]; return L ? L.map(e => e.pw) : null; })()`);
  eq(probe(ende - 3), null, '3 Wochen vor dem Event: kein Vorschlag'); ok((probe(ende - 7) || []).every(w => w < ende - 3), 'weiter vorn: nur Wochen vor den letzten 3: ' + probe(ende - 7)); ok((probe(ende - 7) || []).length >= 1, 'Gegenprobe: dort gibt es Wochen');
  pptOk(a);
});

/* ---------- P-29 ---------- */
test('Zu wenig Daten: in den ersten Wochen nur die Zeile, ab 28 Tagen mit Fahrten ein Urteil; Ampel erst mit 3 gültigen Wochen; Entlastung bleibt möglich', async () => {
  const a = await pptApp(1); pptTag(a, 1, 2); a.$("S.plan.forEach((x, i) => { if (i <= 2 && x && x.m > 0) S.done[i] = true; }); save(); ppNach('tag')");
  eq(a.$('[S.p.pp.u.st, S.p.pp.u.gr]'), ['daten', 'daten'], 'Woche 1'); eq(a.$('S.p.pp.v'), null); a.page(null); eq(a.$('tKn()'), null, 'keine Karte');
  ok(/Noch zu wenig Daten für ein Urteil\. Ab 28 Tagen mit Fahrten/.test(a.$('ppGrund(S.p.pp.u)')), a.$('ppGrund(S.p.pp.u)'));
  pptWeiter(a); pptWeiter(a); eq(a.$('S.wk'), 3); eq(a.$('[(S.p.pp.w[1] || {}).amp || "", (S.p.pp.w[2] || {}).amp || ""]'), ['', ''], 'Ampel: noch keine 3 gültigen Wochen');
  pptWeiter(a); eq(a.$('S.p.pp.w[3].amp'), 'plan', 'Ampel ab 3 gültigen Wochen'); eq(a.$('S.p.pp.u.st'), 'daten', 'Tag 22: noch zu wenig Daten');
  /* Grenze 28 Tage seit der ersten Fahrt im Plan */
  const erster = a.$("Object.keys(vzDaily()).filter(d => d >= S.p.start && vzDaily()[d] > 0).sort()[0]"); ok(/^2026-11-(09|1\d)$/.test(erster), 'erste Fahrt in Woche 1: ' + erster);
  const tag = n => { const d = new Date(erster + 'T09:30:00'); d.setDate(d.getDate() + n - 1); a.setNow(d.getTime()); a.page(null); a.$("S.plan.forEach((x, i) => { if (i <= todayIdx() && x && x.m > 0) S.done[i] = true; }); tNeu(); save(); ppNach('tag')"); return a.$('S.p.pp.u.st'); };
  eq(tag(27), 'daten', 'Tag 27'); ok(tag(28) !== 'daten', 'Tag 28: Urteil'); ok(['passt', 'beob', 'aus'].includes(a.$('S.p.pp.u.st')), a.$('S.p.pp.u.st'));
  /* Entlastung bei über 120 % bleibt auch mit wenig Daten möglich (P-29: „nur Urteilzeile und Entlastung“) */
  const c = await pptApp(2); pptTag(c, 2, 2); c.$(`S.plan = [tR(), tB(100), {...tU('vo2'), m:90}, tR(), {...tU('sst'), m:75}, tB(60), tL(150)]; S.done = {1:true, 2:true}; S.man = []; S.ae = {L:[], no:[], un:[]}; tRide(1, 100); save()`);
  near(c.$('tBp(2, 90, 135)'), 135, 1); c.$("render()"); pptOhneTipp(c, "ppNach('fahrt')"); eq(c.$('[S.p.pp.u.st, S.p.pp.v && S.p.pp.v.art, S.p.pp.v && S.p.pp.v.j]'), ['vor', 'entl', 4], 'Woche 2: Entlastung'); pptOk(a); pptOk(c);
});

/* ---------- Verfall ---------- */
test('Verfall: offener Vorschlag verfällt mit Ablauf, in der nächsten Woche und bei erledigter Einheit; ein verfallener lässt sich nicht mehr annehmen', async () => {
  const a = await pptApp(6); pptTag(a, 6, 5);
  const offen = () => { a.$(`S.man = []; S.plan = [tR(), tB(60), {...tU('vo2'), m:90}, tR(), tB(60), {...tU('sst'), m:75}, tL(180)]; S.done = {1:true, 2:true, 4:true, 5:true}; S.ov = {}; S.ae = {L:[], no:[], un:[]}; S.p.pp.v = null; S.p.pp.en = ''; tBp(5, 75, 130); tNeu(); save(); render(); ppNach('fahrt')`); eq(a.$('[S.p.pp.v.art, S.p.pp.v.st, S.p.pp.v.bis]'), ['entl', 'offen', '2026-12-20'], 'offener Vorschlag bis Sonntag'); };
  /* Einheit inzwischen gefahren */
  offen(); a.$("S.done[6] = true; save(); ppNach('tag')"); eq(a.$('S.p.pp.v.st'), 'alt', 'Einheit erledigt: verfallen'); a.page(null); eq(a.$('tKn()'), null);
  /* Anzeige zeigt einen abgelaufenen Vorschlag nie, und ein Tipp auf einen veralteten Stand ändert nichts */
  offen(); const vor = a.$('tPO()'); a.$("S.plan[6] = {...S.plan[6], m:150}; save()"); const p1 = a.$('tPO()'); a.$('ppJa()'); eq(a.$('tPO()'), p1, 'Annehmen eines veralteten Vorschlags ändert nichts'); eq(a.$('S.p.pp.v.st'), 'alt'); ok(vor !== p1);
  /* neue Woche */
  offen(); pptTag(a, 7, 0); eq(a.$('ppVLive(S.p.pp.v)'), false, 'abgelaufen'); eq(a.$('tKn()'), null, 'abgelaufener Vorschlag wird nicht gezeigt'); a.$("ppNach('start')"); eq(a.$('S.p.pp.v.st'), 'alt', 'neue Woche: verfallen');
  a.$('ppJa()'); eq(a.$('S.p.pp.v.st'), 'alt'); pptOk(a);
});

test('Rückgängig über die Leiste (Schnappschuss) nach dem Annehmen: Plan und S.ov exakt wie vorher, der Vorschlag steht wieder offen', async () => {
  for (const art of ['block', 'woche']) {
    const a = await pptApp(art === 'block' ? 5 : 6); if (art === 'block') pptBlock(a, 300, 240, PPT_SK60); else pptFall5(a);
    a.$("ppNach('start')"); const vor = a.$('tPO()'); a.page(null); pptKnopf(a, art === 'block' ? 'Folgewochen anpassen' : 'Woche anpassen'); ok(a.$('tPO()') !== vor, art + ': Plan geändert'); eq(a.$('S.p.pp.v.st'), 'ja');
    ok(/^Vor dem Anpassen/.test(a.$('bkUndo && bkUndo.why')), art + ': Schnappschuss mit Grund'); let v = null; for (let g = 0; g < 200 && !(v && v.state); g++) { v = await a.$('bkGet(bkUndo.k)'); if (!(v && v.state)) await a.tick(25); } ok(v && v.state, 'Schnappschuss im Gerät');
    pptOk(a); a.w.bkWriteRaw(v); const b = await boot({now:pptZeit(art === 'block' ? 5 : 6), store:a.store()}); pptHelfer(b);
    eq(b.$('tPO()'), vor, art + ': Rückgängig stellt Plan und S.ov exakt wieder her'); eq(b.$('[S.p.pp.v.art, S.p.pp.v.st, ppOps().length, S.p.pp.aus.length]'), [art, 'offen', 0, 0], art + ': Vorschlag wieder offen, nichts bleibt zurück');
    b.page(null); eq(b.$('tKn()')[1], 'Plan so lassen', art + ': Karte wieder mit beiden Knöpfen'); pptOk(b);
  }
});

test('Auslöser: Start der App, Tageswechsel, Rückkehr in die App und hochgeladene Fahrten prüfen von selbst; der Seitenaufbau rechnet nie', async () => {
  /* hochgeladene Fahrt zur Einheit und allgemeiner Upload (Datei vom Mittwoch, 11.11.2026, Planwoche 1) */
  for (const weg of ['exeUpload', 'uploadRides']) {
    const a = await pptApp(1); pptTag(a, 1, 2); a.$('delete S.p.pp; save(); render()'); eq(a.$('S.p.pp'), undefined, 'Seitenaufbau legt keinen Stand an');
    if (weg === 'exeUpload') await a.w.exeUpload({files:[tcxFile(a, 3600)], value:''}, 2); else await a.w.uploadRides({files:[tcxFile(a, 3600)], value:''}); await a.wenn(() => !!a.$('S.p.pp && S.p.pp.u'), 4000);
    const u = a.$('S.p.pp.u'); ok(u, weg + ': nach der Fahrt geprüft'); eq([u.d, u.pw], ['2026-11-11', 1], weg); if (weg === 'exeUpload') eq([u.an, u.ti], ['fahrt', 2], 'Urteil gehört zur Fahrt'); pptOk(a, weg);
  }
  /* Start, Tageswechsel, Rückkehr */
  const a = await pptApp(6); pptTag(a, 6, 2); a.$("ppRun('tag')"); eq(a.$('S.p.pp.u.d'), '2026-12-16');
  const b = await boot({now:pptZeit(6, 3), store:a.store()}); eq(b.$('S.p.pp.u.d'), '2026-12-17', 'Start der App prüft');
  b.setNow(pptZeit(6, 4)); b.w.dayTick(); eq(b.$('S.p.pp.u.d'), '2026-12-18', 'Tageswechsel prüft');
  b.setNow(pptZeit(6, 5)); b.page(null); b.page('week'); b.$('render()'); eq(b.$('S.p.pp.u.d'), '2026-12-18', 'Seitenaufbau allein rechnet nicht');
  b.w.document.dispatchEvent(new b.w.Event('visibilitychange')); eq(b.$('S.p.pp.u.d'), '2026-12-19', 'Rückkehr in die App prüft'); pptOk(b);
});

/* ---------- Sicherung, Altdaten ---------- */
const pptBis = async (a, f, ms = 6000) => { const t0 = performance.now(); while (!f()) { if (performance.now() - t0 > ms) throw new Fail('Zeitüberschreitung'); await a.tick(25); } };
test('Sicherung hin und zurück: der Stand des Plan-Abgleichs wandert mit, die angepassten Wochen gelten weiter und lassen sich zurücknehmen; eine alte Sicherung ohne ihn lädt ohne Fehler, ohne Anzeige und ohne Vorschlag', async () => {
  const a = await pptApp(5); pptBlock(a, 300, 240, PPT_SK60); a.$("ppNach('start')"); a.page(null); pptKnopf(a, 'Folgewochen anpassen'); a.$('save()');
  const pp0 = pptPp(a), summen = a.$('[5, 6, 7, 8].map(w => ppSum(w === S.wk ? S.plan : genWeek(S.p, w)))'), plan = a.$('[5, 6, 7, 8].map(w => ppSum(genWeek(S.p, w, true)))'), nOps = a.$('ppOps().length'); eq([pp0.v.art, pp0.v.st, pp0.b[4].erg], ['block', 'ja', 'hinter']); ok(nOps >= 3);
  eq(stable(a.$('secC({p:{pp:S.p.pp}}).p.pp')), stable(pp0), 'Schutz gegen beschädigte Daten (secC) lässt S.p.pp unverändert durch'); pptOk(a);
  await a.w.exportPlans(); await a.tick(30); const d = a.w.__downloads.find(x => /\.json$/.test(x.name)); ok(d, 'Sicherungsdatei'); const txt = await d.blob.text(); ok(/"pp":\{/.test(txt), 'Stand steht in der Datei');
  /* „neues Gerät“: Datei laden, Plan hinzufügen und öffnen */
  const laden = async t => { const b = await boot({now:pptZeit(5)}); b.w.importPlans({files:[new b.w.File([t], d.name, {type:'application/json'})], value:''}); await pptBis(b, () => !!b.$('bkImp')); b.w.bkAddPlans(); await pptBis(b, () => Object.keys(b.$('readLib()').plans).length > 0); b.$('switchTo(Object.keys(readLib().plans)[0])'); pptHelfer(b); return b; };
  const b = await laden(txt); eq(b.$('S.wk'), 5); eq(stable(pptPp(b)), stable(pp0), 'Stand nach dem Laden gleich (Urteil, Vorschlag, Wochenstände, Blockbilanz, Liste für „Zurücknehmen“)');
  eq(b.$('[5, 6, 7, 8].map(w => ppSum(w === S.wk ? S.plan : genWeek(S.p, w)))'), summen, 'angepasste Wochen gelten weiter'); eq(b.$('[ppOps().length, [6, 7, 8].map(w => (genWeek(S.p, w).woLost || []).length)]'), [nOps, [0, 0, 0]], 'keine Änderung geht verloren');
  b.$("ppRun('start')"); eq(b.$('[S.p.pp.v.art, S.p.pp.v.st]'), ['block', 'ja'], 'Lauf nach dem Laden: kein neuer Vorschlag'); b.page(null); eq(b.$('tKn()'), ['Zurücknehmen']); pptKnopf(b, 'Zurücknehmen');
  eq(b.$('[5, 6, 7, 8].map(w => ppSum(w === S.wk ? S.plan : genWeek(S.p, w)))'), plan, '„Zurücknehmen“ nach dem Laden: Wochen wieder wie im Plan'); eq(b.$('ppOps().length'), 0); pptOk(b, 'Laden');
  /* alte Sicherung: ohne pp und ohne die Änderungen des Plan-Abgleichs */
  const o = JSON.parse(txt), weg = x => { if (Array.isArray(x)) x.forEach(weg); else if (x && typeof x === 'object') { delete x.pp; if (Array.isArray(x.ops)) x.ops = x.ops.filter(q => !(q && q.src === 'pp')); Object.values(x).forEach(weg); } }; weg(o);
  (function kz(x){ if (Array.isArray(x)) x.forEach((y, i) => { if (y && y.ppK && y.ppO) x[i] = y.ppO; else kz(y); }); else if (x && typeof x === 'object') Object.values(x).forEach(kz); })(o); const alt = JSON.stringify(o); ok(!/"pp":|"ppK"|"src":"pp"/.test(alt), 'Datei wie vor F90');
  const c = await laden(alt); eq(c.$('S.p.pp'), undefined, 'alte Sicherung: kein Stand'); for (const pg of [null, 'week', 'check']) { c.page(pg); eq(c.w.document.querySelectorAll('[class*="pp-"], #fx-ppk, #fx-pp').length, 0, 'keine F90-Anzeige auf ' + (pg || 'Heute')); }
  eq(c.$('[5, 6, 7, 8].map(w => ppSum(w === S.wk ? S.plan : genWeek(S.p, w)))'), plan, 'Plan wie vor F90'); const po = c.$('tPO()'); c.$("ppRun('start')");
  ok(c.$('!!S.p.pp.u'), 'erster Lauf legt den Stand an'); eq(c.$('S.p.pp.v'), null, 'erster Lauf nach dem Update: kein Vorschlag aus der Vorwoche'); eq(c.$('tPO()'), po, 'und keine Planänderung'); c.page(null); eq(c.$('tKn()'), null); pptOk(c, 'alte Sicherung');
});

test('Ohne Stand sieht die App aus wie vorher; beschädigte oder fremde Stände führen zu keiner Anzeige und keinem Fehler', async () => {
  const a = await pptApp(5); a.$('delete S.p.pp; save()');
  const frei = () => { for (const pg of [null, 'week', 'check', 'state']) { a.page(pg); eq(a.w.document.querySelectorAll('[class*="pp-"], #fx-ppk, #fx-ppa, #fx-ppb, #fx-pp').length, 0, 'keine F90-Anzeige auf ' + (pg || 'Heute')); } a.$('rcSel.w = 4'); a.page('rc'); a.$("goPg('rc-w')"); eq(a.w.document.querySelectorAll('[class*="pp-"], #fx-ppa, #fx-ppb').length, 0, 'keine F90-Anzeige im Wochenrückblick'); };
  frei(); eq(a.$("[ppKarte(), ppAmpel(4), ppBlockHtml(4), ppBlockHtml(), ppZeile({}, 5, 0), ppZeileG({}, 5, 0), ppVerweis()]"), ['', '', '', '', '', '', ''], 'alle Ansichten leer');
  eq(a.$("ppAdj({adj:'Der Plan läuft wie vorgesehen weiter.'}, 5, 0)"), 'Der Plan läuft wie vorgesehen weiter.', 'Satz der Fahrtbewertung unverändert'); eq(a.$('S.p.pp'), undefined, 'Anzeige legt keinen Stand an');
  eq(a.$('[ppSenkt(), ppGesenkt(), ppAktiv(), impWkOk(S.p, 6, phases(S.p))]'), [false, false, false, true], 'ohne Stand kein Einfluss auf den Ausgleich');
  for (const bad of ["'text'", '[1, 2]', '{u:{st:"quatsch"}, v:{art:"x", st:"offen"}, w:"w", b:[1], aus:"x"}', '{u:{st:"vor"}, v:{art:"block", st:"offen", wl:"x", bw:4}, w:{4:{amp:"rot"}, x:{amp:"ab"}}, b:{4:{erg:"super"}, 0:{erg:"plan"}}}', '{v:{art:"entl", st:"offen", j:99}, b:{4:{erg:"hinter", z:{z1:"x", z2:{r:7}}, von:"a"}}, w:{4:{amp:"ab", az:"x"}}}']) {
    a.$(`S.p.pp = ${bad}; save()`); for (const pg of [null, 'check']) a.page(pg); a.$('rcSel.w = 4'); a.page('rc'); a.$("goPg('rc-w')"); eq(a.w.document.querySelectorAll('[onclick^="ppJa"], [onclick^="ppZurueck"]').length, 0, 'kein Knopf bei ' + bad); eq(a.$("document.getElementById('fx-ppk')"), null, 'keine Karte bei ' + bad); const po = a.$('tPO()'); a.$('ppJa(); ppZurueck(); ppNein()'); eq(a.$('tPO()'), po, 'Tippen ändert den Plan nicht: ' + bad); pptOk(a, bad);
    a.$("ppRun('start')"); pptOk(a, 'Lauf mit ' + bad); ok(a.$('S.p.pp && typeof S.p.pp === "object" && !Array.isArray(S.p.pp) && Array.isArray(S.p.pp.aus)'), 'Lauf bringt den Stand in Ordnung: ' + bad);
  }
  /* Speichergrenzen */
  a.$("(() => { const q = ppSt(true); for (let k = 1; k <= 30; k++) { q.w[k] = {pw:k}; q.b[k] = {pw:k, erg:'plan'}; } for (let k = 0; k < 90; k++) q.aus.push({art:'woche', vat:k}); ppSt(true); })()");
  eq(a.$('[Object.keys(S.p.pp.w).length, Object.keys(S.p.pp.b).length, S.p.pp.aus.length, Object.keys(S.p.pp.w)[0]]'), [12, 6, 40, '19'], 'höchstens 12 Wochenstände, 6 Blockbilanzen, 40 Einträge; die neuesten bleiben'); pptOk(a);
});

/* ---------- Anzeige ---------- */
/* Stand für die Anzeige in Woche 5: vier Wochenstände, Blockbilanz der Woche 4 mit allen sechs Zeichen */
const PPT_BW = "w:Object.fromEntries([1, 2, 3, 4].map(k => [k, {pw:k, von:wkDay(k, 0), bis:wkDay(k, 6), pm:450, dm:300 + k * 20, pt:330, dt:230 + k * 15, sk:[1, 2], gu:1, ausn:'', amp:k === 4 ? 'ab' : 'plan', az:[1, 4], zp:80}])), b:{4:{pw:4, d:iso(0), von:1, bis:4, erg:'hinter', tr:'faellt', z:{z1:{n:80, a:987, b:1227, r:-1}, z2:{n:50, a:4, b:8, r:-1}, z3:{a:2, b:3, r:0}, z4:{n:4.2, a:240, b:230, r:1}, z5:{n:-6, r:-1}, z6:{n:12.4, r:-1}}}}, aus:[], sig:'x', wk:5";
const PPT_U = "u:{d:iso(0), an:'start', st:'vor', gr:'block', pw:S.wk, ti:0, dm:300, pm:190, zp:150, bp:128, sk:[1, 1]}";
/* Lagen der Karte auf „Heute“: [Name, Vorschlag] */
const PPT_LAGEN = [
  ['Entlastung Long Ride', "{art:'entl', st:'offen', j:6, typ:'long', pw:S.wk}"], ['Entlastung Intervalle', "{art:'entl', st:'offen', j:1, typ:'sst', pw:S.wk}"],
  ['Tausch', "{art:'ersatz', st:'offen', j:1, typ:'vo2', statt:'sst', von:75, auf:45, pw:S.wk, neu:{...tU('vo2'), m:45}}"],
  ['Woche', "{art:'woche', st:'offen', pw:S.wk, von:480, auf:300, zm:288}"], ['Woche angenommen', "{art:'woche', st:'ja', pw:S.wk, von:480, auf:300, zm:288}"], ['Folgewoche', "{art:'woche', st:'offen', pw:S.wk, fw:S.wk + 1, von:480, auf:300, zm:288}"],
  ['Folgewochen', "{art:'block', st:'offen', pw:S.wk, bw:4, n:4, ziel:1, wl:[{pw:5, von:416, auf:296}, {pw:6, von:476, auf:326}, {pw:7, von:467, auf:347}, {pw:8, von:315, auf:225}]}"],
  ['Folgewochen angenommen', "{art:'block', st:'ja', pw:S.wk, bw:4, n:2, wl:[{pw:5, von:416, auf:296}, {pw:6, von:476, auf:326}]}"], ['eine Folgewoche', "{art:'block', st:'offen', pw:S.wk, bw:4, n:1, wl:[{pw:5, von:480, auf:300}]}"],
  ['FTP', "{art:'ftp', st:'offen', pw:S.wk, bw:4}"], ['FTP angenommen', "{art:'ftp', st:'ja', pw:S.wk, bw:4, tw:6}"],
  ['Umfang', "{art:'plus', st:'offen', pw:S.wk, bw:4, n:3, wl:[{pw:5, von:480, auf:525}, {pw:6, von:480, auf:525}, {pw:7, von:500, auf:545}], von:480, auf:525}"], ['Umfang angenommen', "{art:'plus', st:'ja', pw:S.wk, bw:4, n:1, wl:[{pw:5, von:480, auf:525}], von:480, auf:525}"]
];
const pptLage = (a, v) => a.$(`S.plan = [tR(), {...tU('sst'), m:75}, tB(60), tR(), tB(60), tB(90), tL(180)]; S.done = {}; S.ae = {L:[], no:[], un:[]}; S.p.pp = {${PPT_BW}, ${PPT_U}, v:${v ? `{d:iso(0), bis:iso(6), ...${v}}` : 'null'}}; save(); render()`);
/* Gründe eines Urteils, die als Satz erscheinen */
const PPT_GR = ['passt', 'zeit', 'zeit2', 'mehr', 'unter', 'last', 'fit', 'locker', 'long', 'schl', 'wieder', 'mehrf', 'block', 'f42', 'krank', 'pause', 'urlaub', 'einstieg', 'taper', 'event', 'regen', 'daten'];

test('Karte von Caden mit Kopf; Coach aus → neutrale Karte mit demselben Inhalt; genau ein Knopf zum Annehmen; Grafiken mit role="img" und aria-label; andere Hinweise des Tages → nur Text', async () => {
  const a = await pptApp(5, true), D = a.w.document;
  for (const [n, v] of PPT_LAGEN) {
    pptLage(a, v); a.page(null); const k = D.getElementById('fx-ppk'); ok(k, n + ': Karte auf Heute'); ok(k.classList.contains('cocard') && /Coach Caden/.test(k.querySelector('.co-name').textContent), n + ': Karte von Caden mit Kopfzeile'); ok(/Dein Plan/.test(k.textContent), n);
    const ja = /ja'/.test(v), kn = a.$('tKn()'); eq(k.querySelectorAll('[onclick^="ppJa"]').length, ja ? 0 : 1, n + ': genau ein Knopf zum Annehmen'); ok(ja ? kn[0] === 'Zurücknehmen' : kn[1] === 'Plan so lassen', n + ': Knöpfe ' + kn);
    ok(ja ? /Ich habe das übernommen:/.test(k.textContent) : /Ich schlage vor:/.test(k.textContent), n + ': Caden spricht in der Ich-Form');
    const G = [...k.querySelectorAll('svg.pp-g')]; if (!/ftp/.test(v)) ok(G.length >= 1, n + ': mit Grafik'); G.forEach(g => { eq(g.getAttribute('role'), 'img', n + ': role'); ok((g.getAttribute('aria-label') || '').trim().length >= 10, n + ': aria-label „' + g.getAttribute('aria-label') + '“'); });
    k.querySelectorAll('svg:not(.pp-g)').forEach(s => ok(s.getAttribute('aria-hidden') === 'true' || s.closest('[aria-hidden="true"]') || s.getAttribute('role') === 'img', n + ': Schmuckgrafik ist für Vorleser ausgeblendet'));
  }
  /* Blockbilanz und Ampel im Wochenrückblick, Blockbilanz im Plan-Check */
  pptLage(a, PPT_LAGEN[6][1]); a.$('rcSel.w = 4'); a.page('rc'); a.$("goPg('rc-w')"); const b = D.getElementById('fx-ppb'); ok(b && b.classList.contains('cocard') && /Coach Caden/.test(b.textContent) && /Blockbilanz/.test(b.textContent), 'Blockbilanz als Karte von Caden');
  const G = [...D.querySelectorAll('#fx-ppb svg.pp-g, #fx-ppa svg.pp-g')]; ok(G.length >= 6, 'Grafiken in Blockbilanz und Ampel: ' + G.length); G.forEach(g => { eq(g.getAttribute('role'), 'img'); ok((g.getAttribute('aria-label') || '').trim().length >= 10, 'aria-label „' + g.getAttribute('aria-label') + '“'); });
  ok(/Belastung je Woche, gefahren gegen Plan: Woche 1 \d+ %, Woche 2 \d+ %/.test(D.querySelector('#fx-ppb svg.pp-g').getAttribute('aria-label')), 'Beschriftung nennt die Werte'); ok(/Fitness in den letzten 28 Tagen: fällt\./.test(b.textContent), 'Fitness als Trend');
  ok(/Letzte 4 Wochen: weicht ab/.test(a.$("tTx('fx-ppa')")), a.$("tTx('fx-ppa')")); eq(a.$("tKn('fx-ppa')"), []); ok(D.querySelector('#fx-ppa svg.pp-i').getAttribute('aria-hidden') === 'true', 'Ampel: Bedeutung steht im Wort, Symbol nur Schmuck');
  a.page('check'); ok(D.getElementById('fx-pp') && D.getElementById('fx-pp').classList.contains('cocard'), 'Blockbilanz im Plan-Check'); ok(D.getElementById('fx-pp').compareDocumentPosition(D.getElementById('fx-pc')) & 4, 'Cadens Karte steht im Plan-Check über der Prognose');
  /* Coach aus */
  a.$('S.coach = {...S.coach, on:false}; save()');
  for (const [n, v] of PPT_LAGEN) { pptLage(a, v); a.page(null); const k = D.getElementById('fx-ppk'); ok(k && !k.classList.contains('cocard') && !k.querySelector('.co-name') && !/Caden/.test(k.textContent), n + ': neutrale Karte ohne Caden'); ok(/Dein Plan/.test(k.textContent) && !/\bIch\b/.test(k.textContent), n + ': ohne Ich-Form: ' + k.textContent.slice(0, 200)); ok(/Vorschlag:|Übernommen:/.test(k.textContent), n); eq(k.querySelectorAll('[onclick^="ppJa"]').length, /ja'/.test(v) ? 0 : 1, n); }
  pptLage(a, PPT_LAGEN[6][1]); a.$('rcSel.w = 4'); a.page('rc'); a.$("goPg('rc-w')"); const nb = D.getElementById('fx-ppb'); ok(nb && !nb.classList.contains('cocard') && !/Caden|\bIch\b/.test(nb.textContent) && /Blockbilanz/.test(nb.textContent), 'Blockbilanz neutral');
  /* P-25: F42 hat heute entlastet → Vorschlag nur als Text, ohne Knopf */
  pptLage(a, PPT_LAGEN[3][1]); a.$("S.ae = {L:[{d:iso(0), k:'x', r:'R7', src:'co', pid:S.pid || null, w:S.wk, i:1, day:dstr(1), hard:true, vor:{1:S.plan[1]}, nach:{1:aeSig(S.plan[1])}, st:'on', at:Date.now()}], no:[], un:[]}; save()"); a.page(null);
  eq(a.$('tKn()'), [], 'anderer Hinweis heute: kein Knopf'); ok(/Dazu gibt es heute schon einen anderen Hinweis\. Deshalb steht hier kein Knopf\./.test(a.$('tTx()')), a.$('tTx()'));
  /* P-25: Überlastungskarte steht → ebenfalls nur Text */
  pptLage(a, PPT_LAGEN[3][1]); a.page(null); eq(a.$('tKn()').length, 2, 'ohne anderen Hinweis: Knöpfe'); a.$("ovlCard = () => '<section class=\"panel p-4\">Viel Belastung</section>'; render()"); eq(a.$('tKn()'), [], 'Überlastungskarte: kein Knopf'); pptOk(a);
});

test('Coach zeigt heute selbst einen Knopf → F90 nur als Text; Coach auf „Heute“ ausgeblendet → die Abstimmung greift nicht, der Knopf steht', async () => {
  const a = await pptApp(5, true); pptLage(a, PPT_LAGEN[3][1]); a.page(null); eq(a.$('tKn()'), ['Woche anpassen', 'Plan so lassen'], 'Ausgangslage: Knopf');
  a.$("window.tStill = (r, aus) => { const m = coMemo, h = S.hs; coMemo = {r}; S.hs = {...(S.hs || {}), aus:aus ? ['coach'] : []}; const s = ppStill(); coMemo = m; S.hs = h; return s; }");
  eq(a.$("[tStill({id:'R1'}), tStill({id:'R2'}), tStill({id:'R10a'}), tStill({id:'R10b'}), tStill({id:'R7', kn:{t:'x'}}), tStill({id:'OK'})]"), [2, 1, 1, 1, 1, 0], 'R1 ganz still; R2, R10a, R10b und jeder Knopf des Coachs: nur Text');
  eq(a.$("[tStill({id:'R1'}, true), tStill({id:'R7', kn:{t:'x'}}, true)]"), [0, 0], 'Coach auf Heute ausgeblendet: keine Abstimmung'); pptOk(a);
});

test('375 pt: nichts läuft waagerecht über, Tippflächen mindestens 44 pt hoch und breit, hell und dunkel, Deutsch und Englisch', async () => {
  const a = await pptApp(5, true), D = a.w.document; a.f.style.width = '375px'; a.f.parentNode.style.width = '375px'; a.f.style.height = '2400px'; await a.tick(60);
  const pruef = wo => { const r = a.$(`(() => { const bad = [], W = document.documentElement.clientWidth; if (document.documentElement.scrollWidth > W + 1) bad.push('Seite ' + document.documentElement.scrollWidth + ' > ' + W);
    document.querySelectorAll('.pp-k, .pp-a').forEach(k => { const kr = k.getBoundingClientRect(); if (kr.right > W + .5 || kr.left < -.5) bad.push('Karte ' + Math.round(kr.left) + '–' + Math.round(kr.right));
      k.querySelectorAll('svg, p, li, button, ul, div, span, b').forEach(e => { const q = e.getBoundingClientRect(); if (q.width && (q.right > kr.right + .5 || q.left < kr.left - .5)) bad.push((e.getAttribute('class') || e.tagName) + ' ' + Math.round(q.left) + '–' + Math.round(q.right) + ' außerhalb ' + Math.round(kr.left) + '–' + Math.round(kr.right)); });
      k.querySelectorAll('button').forEach(e => { const q = e.getBoundingClientRect(); if (q.height < 44 || q.width < 44) bad.push('Knopf „' + e.textContent.trim() + '“ ' + Math.round(q.width) + '×' + Math.round(q.height)); }); });
    return [W, bad.slice(0, 6)]; })()`); eq(r, [375, []], wo); };
  for (const sprache of ['de', 'en']) {
    if (sprache === 'en') { await a.en(); await a.tick(150); }
    for (const dunkel of [false, true]) {
      D.documentElement.classList.toggle('dark', dunkel);
      for (const [n, v] of PPT_LAGEN) { pptLage(a, v); a.page(null); await a.tick(sprache === 'en' ? 120 : 0); ok(D.getElementById('fx-ppk'), n); pruef(`${n} (${sprache}${dunkel ? ', dunkel' : ''})`); }
      pptLage(a, PPT_LAGEN[6][1]); a.$('rcSel.w = 4'); a.page('rc'); a.$("goPg('rc-w')"); await a.tick(sprache === 'en' ? 150 : 0); ok(D.getElementById('fx-ppb') && D.getElementById('fx-ppa'), 'Blockbilanz und Ampel'); pruef(`Wochenrückblick (${sprache}${dunkel ? ', dunkel' : ''})`);
      a.page('check'); await a.tick(sprache === 'en' ? 150 : 0); ok(D.getElementById('fx-pp')); pruef(`Plan-Check (${sprache}${dunkel ? ', dunkel' : ''})`);
    }
  }
  pptOk(a);
});

/* Deutsche Wörter, die in einer englischen Ansicht nicht stehen dürfen (Einheitennamen und „Long Ride“ ausgenommen) */
const PPT_DE = /\b(Wochen?|Vorschl[aä]g\w*|lassen|Zurücknehmen|zurückgenommen|gefahren|Belastung|Schlüsseleinheit\w*|Einheit\w*|hinter|voraus|beobachten|Std|und|nicht|oder|Ich|Dein\w*|Du|bist|Letzte|weicht|Zeiten|Bisher|Jetzt|Vorher|prüfen|anpassen|erhöhen|tauschen|entlasten|Umfang|Blockbilanz|Plans|Ziel|Zustimmung|Übernommen|statt|kürzer|entfällt|Puls|Leistung|Entkopplung|Harte|Planbereich|Wert|steigt|fällt|stabil|zwischen|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)\b/;
test('Englisch: Karte, Blockbilanz, Ampel, Zeilen, Beschriftungen der Grafiken, Logbuch und Hinweis ohne deutsche Reste', async () => {
  const a = await pptApp(5, true), D = a.w.document; a.w.__iMiss = new Map(); await a.en(); await a.tick(200);
  const rest = (el, wo) => { const t = el.innerText.replace(/\s+/g, ' '), m = t.replace(/Sweet Spot|Long Ride|Coach Caden/g, '').match(PPT_DE); ok(!m, `${wo}: deutscher Rest „${m && m[0]}“ in: ${t.slice(0, 300)}`);
    el.querySelectorAll('svg.pp-g').forEach(g => { const l = g.getAttribute('aria-label') || '', q = l.replace(/Sweet Spot|Long Ride/g, '').match(PPT_DE); ok(!q && l.length >= 10, `${wo}: Beschriftung „${l}“`); [...g.querySelectorAll('text')].forEach(x => ok(!PPT_DE.test(x.textContent) && !/^(Mo|Di|Mi|Do|Fr|Sa|So)$/.test(x.textContent.trim()), `${wo}: Text in der Grafik „${x.textContent}“`)); }); return t; };
  for (const [n, v] of PPT_LAGEN) { pptLage(a, v); a.page(null); await a.tick(150); const t = rest(D.getElementById('fx-ppk'), n); ok(/Your plan/i.test(t), n + ': Überschrift englisch: ' + t.slice(0, 80)); }
  ok(/I suggest:/.test(rest(D.getElementById('fx-ppk'), 'Umfang')) || /I have applied|I applied|I’ve applied|I've applied/.test(D.getElementById('fx-ppk').innerText), 'Ich-Form englisch: ' + D.getElementById('fx-ppk').innerText.slice(0, 200));
  /* Zeile ohne Karte */
  for (const gr of ['long', 'locker', 'schl', 'wieder']) { a.$(`S.p.pp = {${PPT_BW}, u:{d:iso(0), an:'ausfall', st:'aus', gr:'${gr}', pw:4, ti:6, typ:'long', j:1}, v:null}; save(); render()`); a.page(null); await a.tick(120); rest(D.getElementById('fx-ppk'), 'Zeile ' + gr); }
  a.$(`S.p.pp = {${PPT_BW}, u:null, v:{d:iso(0), bis:iso(6), art:'woche', st:'zurueck', zd:iso(0), pw:S.wk}}; save(); render()`); a.page(null); await a.tick(120); rest(D.getElementById('fx-ppk'), 'zurückgenommen');
  /* Blockbilanz in allen Ergebnissen, Ampel in allen Stufen */
  for (const [erg, hin, amp] of [['hinter', '', 'ab'], ['voraus', 'ovl', 'ab'], ['voraus', 'mued', 'beob'], ['beob', '', 'beob'], ['plan', '', 'plan'], ['daten', '', 'plan']]) {
    pptLage(a, erg === 'hinter' ? PPT_LAGEN[6][1] : null); a.$(`S.p.pp.b[4].erg = '${erg}'; S.p.pp.b[4].hin = '${hin}'; S.p.pp.b[4].tr = '${erg === 'plan' ? 'steigt' : erg === 'beob' ? 'stabil' : 'faellt'}'; S.p.pp.w[4].amp = '${amp}'; save(); rcSel.w = 4`); a.page('rc'); a.$("goPg('rc-w')"); await a.tick(180);
    rest(D.getElementById('fx-ppb'), 'Blockbilanz ' + erg + ' ' + hin); rest(D.getElementById('fx-ppa'), 'Ampel ' + amp); }
  a.page('check'); await a.tick(180); rest(D.getElementById('fx-pp'), 'Plan-Check');
  /* Zeile nach der Fahrt (erscheint im Kasten „Plan:“ der Fahrtbewertung) und alle Gründe */
  a.$(`document.body.insertAdjacentHTML('beforeend', '<div id="ppx">' + ${JSON.stringify(PPT_GR)}.map(gr => { S.p.pp.u = {d:iso(0), an:'fahrt', st:['passt'].includes(gr) ? 'passt' : ['krank', 'pause', 'urlaub', 'einstieg', 'taper', 'event', 'regen'].includes(gr) ? 'ausn' : gr === 'daten' ? 'daten' : ['last', 'fit', 'mehrf', 'block'].includes(gr) ? 'vor' : 'beob', gr, pw:5, ti:0, dm:180, pm:190, zp:95, bp:95, sk:[1, 1], j:1}; return '<p>' + esc(ppZeile({}, 5, 0)) + '</p><p>' + esc(ppGrund(S.p.pp.u)) + '</p>' + ppZeileG({}, 5, 0); }).join('') + '<p>' + psSpaeterT('aus') + '</p></div>'); i18nDom(document.getElementById('ppx'))`);
  await a.tick(150); const z = rest(D.getElementById('ppx'), 'Zeilen und Gründe'); ok(/Plan fits|fits the plan|on plan|Plan is on track/i.test(z), 'Zeile „Plan passt“ englisch: ' + z.slice(0, 160));
  /* Logbuch-Einträge und Schnappschuss-Leiste */
  a.$(`S.log = [{title:'Plan-Abgleich: Einheit gekürzt', day:6, text:'„Long Ride“ am Sonntag gekürzt, nach Zustimmung. Deine Belastung lag deutlich über dem Plan.'}, {title:'Plan-Abgleich: Einheit getauscht', day:1, text:'„VO2max 5×4“ ersetzt „Sweet Spot 3×10“ am Dienstag, nach Zustimmung. Die Einheit aus der Vorwoche war ausgefallen, die Zahl der harten Einheiten bleibt gleich.'},
    {title:'Plan-Abgleich: Änderung zurückgenommen', day:1, text:'Am Dienstag steht wieder „Sweet Spot 3×10“.'}, {user:1, title:'Woche 5 bis 8: an das Gefahrene angepasst', text:'Woche 5 bis 8: zusammen 19:54 statt 27:54 Std., nach Zustimmung. Harte Einheiten bleiben, lockere werden kürzer oder entfallen. Der eingeplante Ausgleich entfällt damit.', day:-2, d:-1},
    {user:1, title:'Woche 5 bis 7: Umfang erhöht', text:'Woche 5 bis 7: zusammen 24:45 statt 22:30 Std., nach Zustimmung. Nur Grundlage und Long Ride werden länger, es kommt keine harte Einheit dazu.', day:-2, d:-1}, {user:1, title:'Plan-Abgleich: Anpassung zurückgenommen', text:'Die Wochen sind wieder so geplant wie vorher.', day:-2, d:-1},
    {user:1, title:'Woche 6: Anpassung zurückgenommen', text:'Die Woche ist wieder so geplant wie vorher.', day:-2, d:-1}, {user:1, title:'Fitness-Check', text:'Der zusätzliche Check in Woche 8 ist wieder gestrichen.', day:-2, d:-2}]; S.fold = {...(S.fold || {}), log:true}; save()`);
  const lg = a.page('slog'); await a.tick(250); const lt = a.text(); ok(!/Plan-Abgleich|an das Gefahrene|Umfang erhöht|zurückgenommen|nach Zustimmung|wieder gestrichen|Harte Einheiten bleiben/.test(lt), 'Logbuch englisch: ' + (lt.match(/.{0,60}(Plan-Abgleich|an das Gefahrene|Umfang erhöht|zurückgenommen|nach Zustimmung|wieder gestrichen|Harte Einheiten bleiben).{0,60}/) || [''])[0]);
  /* Hinweis, Suche, Neuigkeiten */
  a.$("document.body.insertAdjacentHTML('beforeend', `<div id='dykx'><p>${esc(DYK.find(t => t[0] === 'ppabgl')[1])}</p><button>${esc(DYK.find(t => t[0] === 'ppabgl')[2])}</button><p>${esc(SR_T.ppabgl)}</p></div>`); i18nDom(document.getElementById('dykx'))"); await a.tick(120);
  const dk = rest(D.getElementById('dykx'), 'Hinweis'); ok(/Does the plan still fit\?/.test(dk) && /Nothing changes until you agree/i.test(dk), dk);
  const wn = a.$('WN_DATA["304"].find(x => x.go === "fn:ppDyk")'); ok(wn && wn.en && !PPT_DE.test(wn.en) && /plan/i.test(wn.en), 'Neuigkeiten englisch: ' + (wn && wn.en));
  /* keine fehlende Übersetzung, deren Text in einer F90-Ansicht steht */
  const miss = [...a.w.__iMiss.entries()].filter(([k, t]) => /Plan-Abgleich|Blockbilanz|Gefahrene|zuletzt gefahren|unter dem Plan|über dem Plan|Folgewoche|Umfang erhöh|Ich schlage|Ich habe das|schaue weiter|Zeichen zeig|Ausgleich entfällt|Anpassung an dein Training|angepassten Plan|Vorschlag auf der Startseite/.test(k + ' ' + t)).map(([k]) => k);
  eq(miss, [], 'fehlende Übersetzungen'); pptOk(a);
});

/* ---------- Wortlaut (P-7) ---------- */
const PPT_VERBOTEN = /aufhol|aufzuhol|nachhol|nachzuhol|Rückstand|Übertraining|übertrainier|catch(ing)? up|caught up|make up for|backlog|overtrain/i, PPT_KUERZEL = /\b(TSS|CTL|ATL|TSB)\b/;
test('Wortlaut: keine verbotenen Wörter (aufholen, nachholen, Rückstand, Übertraining) und keine unkommentierten Kürzel in allen F90-Texten, Deutsch und Englisch; Zahlen ausgeschrieben', async () => {
  const a = await pptApp(5, true), D = a.w.document, T = [];
  const sammeln = async spr => {
    for (const [n, v] of PPT_LAGEN) { pptLage(a, v); a.page(null); await a.tick(spr === 'en' ? 120 : 0); T.push([`${spr} Karte ${n}`, D.getElementById('fx-ppk').textContent + ' ' + [...D.querySelectorAll('#fx-ppk svg.pp-g')].map(g => g.getAttribute('aria-label')).join(' ')]); }
    for (const [erg, hin] of [['hinter', ''], ['voraus', 'ovl'], ['voraus', 'mued'], ['beob', ''], ['plan', ''], ['daten', '']]) for (const co of [true, false]) {
      pptLage(a, null); a.$(`S.coach = {...S.coach, on:${co}}; S.p.pp.b[4].erg = '${erg}'; S.p.pp.b[4].hin = '${hin}'; S.p.pp.w[4].amp = '${erg === 'plan' ? 'plan' : erg === 'beob' ? 'beob' : 'ab'}'; save(); rcSel.w = 4`); a.page('rc'); a.$("goPg('rc-w')"); await a.tick(spr === 'en' ? 150 : 0);
      T.push([`${spr} Blockbilanz ${erg} ${hin}`, D.getElementById('fx-ppb').textContent + ' ' + D.getElementById('fx-ppa').textContent + ' ' + [...D.querySelectorAll('#fx-ppb svg.pp-g, #fx-ppa svg.pp-g')].map(g => g.getAttribute('aria-label')).join(' ')]); }
    a.$('S.coach = {...S.coach, on:true}; save()');
    a.$(`(() => { const old = document.getElementById('ppx'); if (old) old.remove(); document.body.insertAdjacentHTML('beforeend', '<div id="ppx">' + ${JSON.stringify(PPT_GR)}.map(gr => { const u = {d:iso(0), an:'fahrt', st:gr === 'passt' ? 'passt' : gr === 'daten' ? 'daten' : 'beob', gr, pw:5, ti:0, dm:180, pm:190, zp:95, bp:95, sk:[1, 1], j:1}; S.p.pp.u = u; return '<p>' + esc(ppGrund(u)) + '</p><p>' + esc(ppZeile({}, 5, 0)) + '</p>'; }).join('') + '<p>' + esc(DYK.find(t => t[0] === 'ppabgl')[1]) + '</p><p>' + esc(WN_DATA['304'].map(x => x.de + ' ' + x.en).join(' ')) + '</p><p>' + psSpaeterT('aus') + '</p><p>' + ppVerweis() + '</p><p>' + esc([...Object.values(PP_KN), ...Object.values(PP_ERGW), ...Object.values(PP_AMPW).map(x => x[1])].join(' · ')) + '</p></div>'); i18nDom(document.getElementById('ppx')); })()`);
    await a.tick(150); T.push([spr + ' Zeilen, Gründe, Hinweis, Neuigkeiten', D.getElementById('ppx').textContent]);
  };
  await sammeln('de'); await a.en(); await a.tick(200); await sammeln('en');
  ok(T.length >= 50 && T.every(([, t]) => t.trim().length > 20), 'Texte gesammelt: ' + T.length);
  const bad = T.filter(([, t]) => PPT_VERBOTEN.test(t) || PPT_KUERZEL.test(t)).map(([n, t]) => n + ': „' + (t.match(PPT_VERBOTEN) || t.match(PPT_KUERZEL))[0] + '“'); eq(bad, [], 'verbotene Wörter');
  /* Notizen im Logbuch, Sätze an den Einheiten und im Verfallshinweis: Textbausteine der beiden Dateien (ohne Kommentare und ohne die Liste der ersetzten Fremdsätze PP_NEUTRAL) */
  for (const f of ['46c-plan-abgleich.js', '46d-plan-abgleich-ansicht.js']) {
    const r = await fetch('../src/js/' + f, {cache:'no-store'}); ok(r.ok, f + ' lesbar'); const s = (await r.text()).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => !/^const PP_NEUTRAL/.test(l)).join('\n');
    const lit = (s.match(/'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g) || []).filter(x => / /.test(x)); ok(lit.length > 10, f + ': Textbausteine gefunden');
    eq(lit.filter(x => PPT_VERBOTEN.test(x) || PPT_KUERZEL.test(x)).map(x => x.slice(0, 90)), [], f + ': verbotene Wörter in Textbausteinen');
  }
  /* Zahlen ausgeschrieben */
  a.$("setLang('de')"); eq(a.$("ppFakten({dm:250, pm:300, zp:83, bp:104, sk:[2, 3]})"), [['Zeit diese Woche', '4:10 von 5:00 Std., 83 %'], ['Belastung diese Woche', '104 % des Plans'], ['Schlüsseleinheiten', '2 von 3 gefahren']], 'Zahlen wie in P-7'); pptOk(a);
});

/* ---------- Hinweis „Wusstest du schon?“ ---------- */
test('Hinweis ppabgl: vorhanden mit englischem Text, Knopf führt zur Blockbilanz im Wochenrückblick, sonst zur Wochenampel, sonst zum Plan-Check; Neuigkeiten und Suche', async () => {
  const a = await pptApp(5), D = a.w.document, t = a.$("DYK.find(x => x[0] === 'ppabgl')"); ok(t && t[1].length > 40 && t[2] && t[3], 'Hinweis vorhanden'); ok(a.$("dykList().some(x => x[0] === 'ppabgl')"), 'wird bei laufendem Plan angeboten');
  ok(/^Passt der Plan noch\?/.test(t[1]) && /Geändert wird erst, wenn du zustimmst\./.test(t[1]), t[1]); ok(!PPT_VERBOTEN.test(t[1]));
  const sichtbar = id => { const e = D.getElementById(id); return !!e && e.getClientRects().length > 0; };
  /* mit Blockbilanz */
  pptLage(a, null); a.page(null); a.$(`dykGo(${JSON.stringify(t[3])})`); await a.wenn(() => a.$('pg') === 'rc-w' && sichtbar('fx-ppb')); eq(a.$('[pg, rcSel.w]'), ['rc-w', 4], 'Wochenrückblick der Woche mit Blockbilanz'); ok(sichtbar('fx-ppb'), 'Anker Blockbilanz'); await a.tick(500);
  /* nur Wochenampel */
  a.$('S.p.pp.b = {}; save()'); a.page(null); a.$(`dykGo(${JSON.stringify(t[3])})`); await a.wenn(() => a.$('pg') === 'rc-w' && sichtbar('fx-ppa')); eq(a.$('pg'), 'rc-w'); ok(sichtbar('fx-ppa') && !D.getElementById('fx-ppb'), 'Anker Wochenampel'); await a.tick(500);
  /* ohne Stand: Plan-Check */
  a.$('delete S.p.pp; save()'); a.page(null); a.$(`dykGo(${JSON.stringify(t[3])})`); await a.wenn(() => a.$('pg') === 'check'); eq(a.$('pg'), 'check', 'ohne Stand zum Plan-Check'); ok(sichtbar('fx-pc'), 'Anker Plan-Check'); await a.tick(500);
  /* ohne gestarteten Plan wird der Hinweis nicht angeboten */
  const wn = a.$('WN_DATA["304"]'); ok(wn.some(x => x.go === 'fn:ppDyk' && x.de && x.en), 'Neuigkeiten-Eintrag mit Ziel'); ok(a.$("typeof DYK_FN.ppDyk") === 'function'); ok(a.$("typeof SR_T.ppabgl === 'string' && SR_T.ppabgl.length > 5"), 'Suche kennt den Hinweis');
  pptOk(a); const b = await boot({now:pptZeit(1)}); eq(b.$("DYK.find(x => x[0] === 'ppabgl')[4]()"), false, 'ohne Plan kein Hinweis'); b.noErrors();
});
