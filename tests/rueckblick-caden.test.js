/* F86: Cadens Feedback im Wochenrückblick (src/js/31b-rueckblick-caden.js). Geprüft wird das Soll der Fachregeln (f86-fachregeln,
   f86-befunde): Lagen 1–13 mit Rangfolge, Zeilen zur Ausführung (A1–A11), Muster über mehrere Wochen (B1–B6, Stärken), genau ein
   nächster Schritt, höchstens 6 Sätze, verbotene Wörter, Coach aus, Speicher S.p.rccW, Sicherung, Hinweis, 375 pt.
   Der Plan des Szenarios hat je Woche vier Einheiten: Dienstag hart (Sweet Spot, in Woche 4 VO2max, in Woche 5 Fitness-Check),
   Mittwoch und Donnerstag Grundlage, Sonntag Long Ride. Woche 4 ist Erholungswoche. Planstart Montag, 9.11.2026. */
R.file = 'rueckblick-caden';
const RK_D = {goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false,
  commute:[false, false, false, false, false, false, false]};
const RK_ALLE = [1, 2, 3, 6];
/* Tag i (0 = Montag) der Planwoche w */
const rkTag = (w, i) => at(2026, 11, 9 + (w - 1) * 7 + i);
const rkHak = (a, L) => a.$(`${JSON.stringify(L)}.forEach(i => { S.done[i] = true; }); save()`);
/* App am Sonntag der Woche w. Jede Woche davor wird einzeln durchlaufen (wie im echten Gebrauch, die App hält sie dabei fest);
   vor(a, v) trägt den Stand der Woche v ein, ohne vor ist dort alles abgehakt. */
async function rkApp(w, vor, d, subs){
  const a = await boot({now:rkTag(1, 0)}); makePlan(a, d || RK_D, subs);
  for (let v = 1; v < w; v++) { a.setNow(rkTag(v, 6)); a.page(null); if (vor) vor(a, v); else rkHak(a, RK_ALLE); }
  a.setNow(rkTag(w, 6)); a.page(null); return a;
}
/* Bewertete Fahrt am Tag i der laufenden Woche. o: t, n, m, lo, hi, xiv (geplante Einheit), sec, hak (false = ohne Haken), e (Felder der Bewertung).
   hrK: Die App zieht Pulswerte gespeicherter Bewertungen sonst einmal nach und überschriebe die hier gesetzten.
   Eine harte Einheit behält ihre Intervalle im Plan: Ohne sie baut die App die Woche beim nächsten Aufbau neu. */
function rkExe(a, i, o){
  a.$(`(() => { const o = ${JSON.stringify(o || {})}, i = ${i}, x0 = S.plan[i], x = {t:o.t || x0.t, n:o.n || x0.n, m:o.m || x0.m, lo:o.lo || x0.lo || 56, hi:o.hi || x0.hi || 72, iv:o.xiv || (o.t ? null : x0.iv) || null};
    S.plan[i] = {...x0, ...x}; S.p.exe = S.p.exe || {}; const d = dstr(i), sec = o.sec || x.m * 60, id = 'rk' + S.wk + '-' + i;
    S.p.exe[S.wk + '-' + i] = {n:'Fahrt', day:d, km:30, sec, tss:50, np:150, hasP:true, dr:1, iv:null, score:80, verdict:'ok', msgs:[], acts:[], plan:x.n, pm:x.m, at:1, rid:id,
      a:{n:'Fahrt', day:d, km:30, sec, tss:50, np:150}, x, ...(o.e || {})};
    S.arch = S.arch || []; S.arch.push({id, d, n:'Fahrt', km:30, hm:100, sec, tss:50, np:150});
    if (o.hak !== false) S.done[i] = true; S.p.hrK = 'v3|' + hrMaxOf() + '|' + lthrOf(); save(); })()`);
}
/* Gefahrene Minuten je Tag (wie eine zugeordnete Fahrt), {Tag:Minuten} */
const rkAct = (a, o) => a.$(`Object.entries(${JSON.stringify(o)}).forEach(([i, m]) => { S.actual = S.actual || {}; S.actual[i] = {sec:m * 60, tss:60}; S.done[i] = true; }); save()`);
/* Woche w abschließen: Montag der Folgewoche */
const rkZu = (a, w) => { a.setNow(rkTag(w + 1, 0)); a.page(null); };
/* Inhalt der Karte für Woche w als Daten; geschützte Leerzeichen als normale */
const rkI = (a, w) => JSON.parse(a.$(`JSON.stringify(rccInhalt(rcWeeks().find(r => r.w === ${w})) || null)`).replace(/\u00a0/g, ' '));
const rkAlles = I => [...I.s, ...I.z.map(q => q.txt), ...(I.m ? [I.m.kopf + ' ' + I.m.txt] : []), I.schritt];
/* Woche w mit dem Stand aus fn abschließen und den Inhalt liefern */
async function rkFall(w, fn, vor, d, subs){ const a = await rkApp(w, vor, d, subs); if (fn) await fn(a); rkZu(a, w); const I = rkI(a, w); a.noErrors(); return {a, I}; }
/* Karte auf der Seite des Wochenrückblicks */
const rkSeite = (a, w) => { a.$(`rcSel.w = ${w}; goPg('rc-w')`); return a.w.document.getElementById('fx-rcc'); };
const rkTxt = el => el ? el.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim() : '';
const RK_IV = (n, lo, hi) => ({wu:10, reps:n, work:10, rest:4, lo, hi, cd:10});
const rkIn = (...W) => W.map(w => ({st:'in', w, pct:Math.round(w / 2.3)}));
const RK_THR = {t:'thr', n:'Schwelle 2×20', xiv:RK_IV(2, 95, 105)}, RK_SST = {t:'sst', n:'Sweet Spot 3×12', xiv:RK_IV(3, 88, 94)};
const RK_UNTER = {verdict:'under', iv:[{st:'under', w:200, pct:87}, {st:'under', w:198, pct:86}]};
/* Sätze zählen: „Std.“ und „Min.“ mitten im Satz beenden ihn nicht */
const rkSaetze = t => t.split(/[.!?]+(?=\s+[A-ZÄÖÜ„“"]|\s*$)/).filter(q => q.trim()).length;

test('F86 Lage 1: krank und pausiert, Schritt ohne Druck, keine Zeilen und kein Muster; laufende Woche; Verletzung', async () => {
  const {a, I} = await rkFall(3, a => { rkExe(a, 2); rkExe(a, 3); a.$("feelDay(1, 'sick')"); });
  eq(I.l, 1); eq(I.s, ['Du warst krank und hast pausiert.', 'Das war die richtige Entscheidung, ein paar Tage kosten kaum Form.']);
  eq(I.schritt, 'Steig locker wieder ein, nachholen musst du nichts.'); eq([I.z, I.m], [[], null], 'ohne Ausführung und Muster'); eq(I.ton, 's', 'Krankheit immer ruhig');
  ok(!/ärztlich/.test(rkAlles(I).join(' ')), 'ein Tag: kein ärztlicher Satz');
  /* laufende Woche: Gegenwart, kein „pausiert“ als Rückblick */
  const b = await rkApp(2); b.setNow(rkTag(2, 3)); b.page(null); b.$("feelDay(3, 'sick')"); const L = rkI(b, 2);
  eq(L.l, 1); eq(L.s[0], 'Du bist diese Woche krank gemeldet.'); eq(L.schritt, 'Steig erst wieder ein, wenn du dich gesund fühlst, und dann locker.'); b.noErrors();
  /* Schmerzen oder Verletzung */
  const v = await rkFall(2, a => { rkHak(a, [2, 3]); a.$("feelDay(1, 'inj')"); });
  eq(v.I.l, 1); eq(v.I.s[0], 'Du hast Schmerzen oder eine Verletzung gemeldet und pausiert.'); eq(v.I.schritt, 'Steig erst wieder ein, wenn nichts mehr wehtut, und dann locker.');
  ok(!/krank/.test(v.I.s.join(' ')), 'Verletzung heißt nicht krank');
});

test('F86 Lage 1 (Korrektur): Fahrt am Krankheitstag – kein „pausiert“ und kein „richtige Entscheidung“', async () => {
  const {a, I} = await rkFall(2, a => { rkExe(a, 1); rkHak(a, [2]); a.$("feelDay(1, 'sick')"); });
  eq(a.$('rcNdKrank(2, false) > 0 || rcNdKrank(2, true) > 0'), true, 'Voraussetzung: Fahrt am krank gemeldeten Tag');
  eq(I.l, 1); eq(I.s, ['Du warst diese Woche krank gemeldet.', 'Ein paar Tage Pause kosten kaum Form.']);
  ok(!/richtige Entscheidung|pausiert/.test(rkAlles(I).join(' ')), 'kein Lob für eine Pause, die es nicht gab'); eq(I.schritt, 'Steig locker wieder ein, nachholen musst du nichts.');
  /* festgehalten: auch wenn die Tagesdaten später fehlen, bleibt der Satz ohne Lob */
  rkZu(a, 3); const sp = rkI(a, 2); eq(sp.l, 1); ok(!/richtige Entscheidung|pausiert/.test(sp.s.join(' ')), 'eine Woche später: ' + sp.s.join(' ')); a.noErrors();
  const v = await rkFall(2, a => { rkExe(a, 1); rkHak(a, [2]); a.$("feelDay(1, 'inj')"); });
  eq(v.I.s, ['Du hast Schmerzen oder eine Verletzung gemeldet.', 'Ein paar Tage Pause kosten kaum Form.']);
});

test('F86 Lage 1: ärztlicher Satz ab 3 gemeldeten Tagen (krank und verletzt), nicht bei 2', async () => {
  const arzt = 'Bei anhaltenden oder starken Beschwerden lass dich ärztlich beraten.';
  for (const [lv, n, soll] of [['sick', 3, true], ['sick', 2, false], ['inj', 3, true], ['inj', 2, false]]) {
    const {a, I} = await rkFall(2, a => a.$(`[1, 2, 3].slice(0, ${n}).forEach(i => { S.plan[i] = {...S.plan[i], feel:'${lv}'}; }); S.done[6] = true; save()`));
    eq(I.l, 1, lv + ' ' + n); eq(I.s.includes(arzt), soll, `${lv}, ${n} Tage: ${I.s.join(' ')}`); ok(I.s.length <= 3 && rkAlles(I).length <= 6);
  }
});

test('F86 Lage 2: Urlaub ab 4 Tagen und Woche ohne Plan – keine Wertung, nur was gefahren wurde', async () => {
  const u = await rkFall(2, a => { a.$('S.p.vac = [{from:dstr(0), to:dstr(3)}]; save()'); rkHak(a, [6]); });
  eq(u.I.l, 2); eq(u.I.s, ['Diese Woche war Urlaub eingetragen.']); eq(u.I.schritt, 'Weiter geht es mit der ersten Einheit der neuen Woche.'); eq([u.I.z, u.I.m], [[], null]);
  const u3 = await rkFall(2, a => { a.$('S.p.vac = [{from:dstr(0), to:dstr(2)}]; save()'); rkHak(a, RK_ALLE); });
  ok(u3.I.l !== 2, 'drei Urlaubstage sind noch keine Urlaubswoche: Lage ' + u3.I.l);
  const o = await rkFall(2, a => a.$(`S.plan = S.plan.map(() => ({t:'rest', n:'Ruhetag', m:0}));
    S.hist = [...(S.hist || []), {id:'z1', day:dstr(2), n:'Runde', km:40, hm:200, sec:5400, tss:60}, {id:'z2', day:dstr(5), n:'Runde', km:50, hm:300, sec:6000, tss:70}]; save()`));
  eq(o.I.l, 2); eq(o.I.s, ['Diese Woche stand nichts im Plan.', 'Du bist trotzdem 2 Mal gefahren, 3:10 Std.']); eq(o.I.schritt, 'Weiter geht es mit der ersten Einheit der neuen Woche.');
  ok(!/weniger|fehl|verpasst/.test(rkAlles(o.I).join(' ')), 'keine Wertung');
});

test('F86 Lage 3: laufende Woche – nur fällige Tage, offene nie verpasst, nächste Schlüsseleinheit, kein Muster', async () => {
  const a = await rkApp(2); a.setNow(rkTag(2, 0)); a.page(null);
  let I = rkI(a, 2); eq(I.l, 3); eq(I.s, ['Die Woche läuft noch, bisher war keine Einheit fällig.'], 'Montag'); eq(I.schritt, 'Wichtig ist jetzt noch „Over-Under leicht 2×9“ am Dienstag.');
  a.setNow(rkTag(2, 2)); a.page(null); rkHak(a, [1]); I = rkI(a, 2); eq(I.s, ['Zwischenstand: Die erste Einheit der Woche ist drin.'], 'Mittwoch, Dienstag gemacht, Mittwoch offen');
  eq(I.schritt, 'Wichtig ist jetzt noch „Long Ride, negativer Split“ am Sonntag.');
  a.setNow(rkTag(2, 5)); a.page(null); rkHak(a, [2]); I = rkI(a, 2); eq(I.s, ['Zwischenstand: 2 von 3 fälligen Einheiten sind drin.'], 'Samstag'); eq(I.m, null, 'laufende Woche ohne Muster');
  ok(!/verpasst|fehl/.test(rkAlles(I).join(' ')), 'kein „verpasst“');
  /* Sonntag: der Long Ride ist heute dran und offen, zählt also nicht als fällig */
  a.setNow(rkTag(2, 6)); a.page(null); I = rkI(a, 2); eq(I.s, ['Zwischenstand: 2 von 3 fälligen Einheiten sind drin.']); eq(I.schritt, 'Wichtig ist jetzt noch „Long Ride, negativer Split“ heute.');
  rkHak(a, [6]); I = rkI(a, 2); eq(I.s, ['Zwischenstand: 3 von 4 fälligen Einheiten sind drin.']); eq(I.schritt, 'Lass die Woche ruhig ausklingen.');
  /* Zeile nur für gefahrene Einheiten */
  rkExe(a, 3, {e:{verdict:'over', np:198}}); rkExe(a, 2); I = rkI(a, 2); eq(I.z.map(q => q.i), [3], 'nur die gefahrene Einheit mit Beobachtung'); a.noErrors();
});

test('F86 Lage 4: Rennwoche mit Zwischenrennen – neuer Satz, keine Quoten-Wertung, keine Zeilen, kein Muster', async () => {
  const {I} = await rkFall(2, a => rkHak(a, [1]), null, RK_D, [{name:'Kriterium', date:'2026-11-22', prio:'B', dist:60, hm:400}]);
  eq(I.l, 4); eq(I.s, ['Rennwoche: Hier zählt das Rennen, nicht die Zahl der Einheiten.']); eq(I.schritt, 'Gönn dir danach zwei bis drei lockere Tage, bevor es wieder hart wird.');
  eq([I.z, I.m], [[], null]); ok(!/\d von \d|weniger|fehl/.test(rkAlles(I).join(' ')), 'keine Quote');
});

test('F86 Lagen 5 und 6: Erholungswoche nicht eingehalten (mehr Zeit, härter), eingehalten, unter 60 %', async () => {
  const m = await rkFall(4, a => { rkExe(a, 2); rkExe(a, 3); rkAct(a, {1:60, 2:120, 3:60, 6:120}); });
  eq(m.I.l, 5); eq(m.I.s[0], 'Du bist in der Erholungswoche mehr gefahren als vorgesehen.'); eq(m.I.schritt, 'Halte nächste Woche die lockeren Tage wirklich locker.');
  ok(!/stark|super|klasse|toll/i.test(m.I.s.join(' ')), 'die Mehrleistung wird nicht gelobt: ' + m.I.s.join(' ')); ok(m.I.z.every(q => q.pos) && (!m.I.m || m.I.m.kopf !== 'Daran kannst du arbeiten:'), 'nur positive Beobachtung und Stärke');
  const h = await rkFall(4, a => { rkExe(a, 2, {e:{verdict:'over', np:198}}); rkExe(a, 3); rkHak(a, [1, 6]); });
  eq(h.I.l, 5); eq(h.I.s[0], 'Du bist in der Erholungswoche härter gefahren als vorgesehen.'); eq(h.I.z, [], 'kritische Zeile entfällt in der Erholungswoche');
  const e = await rkFall(4, a => rkHak(a, RK_ALLE)); eq(e.I.l, 6); eq(e.I.s[0], 'Erholungswoche eingehalten.'); eq(e.I.schritt, 'Starte frisch in den nächsten Block.');
  for (const L of [[1, 2], [2]]) { const w = await rkFall(4, a => rkHak(a, L));
    eq(w.I.l, 6, L.length + ' von 4'); eq(w.I.s, ['In der Erholungswoche bist du weniger gefahren als geplant.', 'Das ist hier kein Nachteil, in dieser Woche setzt dein Körper das Training um.']); eq(w.I.schritt, 'Starte frisch in den nächsten Block.'); }
});

test('F86 Lage 7: deutlich mehr gefahren (ab 120 % und 60 Min. mehr) – Zeiten genannt, nur der Einsatz anerkannt', async () => {
  const {I} = await rkFall(3, a => { rkExe(a, 2); rkExe(a, 3); rkAct(a, {1:100, 2:150, 3:120, 6:170}); });
  eq(I.l, 7); eq(I.s[0], 'Du bist 9:00 statt 6:56 Std. gefahren.'); eq(I.schritt, 'Bleib nächste Woche nah am Plan.'); ok(!/stark|super|klasse/i.test(I.s.join(' ')), I.s.join(' '));
  /* Grenze: geplant 416 Min. 120 % = 499,2 Min. → 500 Min. ist Lage 7, 498 Min. nicht */
  const g = await rkFall(3, a => { rkExe(a, 2); rkExe(a, 3); rkAct(a, {1:80, 2:140, 3:110, 6:170}); }); eq(g.I.l, 7, '500 von 416 Min.');
  const u = await rkFall(3, a => { rkExe(a, 2); rkExe(a, 3); rkAct(a, {1:80, 2:140, 3:108, 6:170}); }); ok(u.I.l !== 7, '498 von 416 Min. ist unter 120 %: Lage ' + u.I.l);
  /* kaum Daten (weniger als 2 bewertete Fahrten): keine Lage 7 */
  const k = await rkFall(3, a => rkAct(a, {1:100, 2:150, 3:120, 6:170})); ok(k.I.l !== 7, 'ohne bewertete Fahrten: Lage ' + k.I.l);
});

test('F86 Lage 8: zweite schwache Woche – Text passt zur Zahl, Verweis auf die Einstellungen; nicht nach Krankheitswoche', async () => {
  const vor = L => (a, v) => rkHak(a, v === 2 ? L : RK_ALLE);
  const a = await rkFall(3, x => rkHak(x, [2]), vor([2, 3]));
  eq(a.I.l, 8); eq(a.I.s[0], 'Zum zweiten Mal kam deutlich weniger zusammen als geplant.', 'Vorwoche genau die Hälfte'); eq(a.I.schritt, 'Prüf in den Einstellungen, ob Tage und Wochenzeit noch zu deinem Alltag passen.');
  ok(!a.I.m || a.I.m.kopf === 'Deine Stärke:', 'höchstens eine Stärke');
  const b = await rkFall(3, x => rkHak(x, [2]), vor([3])); eq(b.I.l, 8); eq(b.I.s[0], 'Zum zweiten Mal kam weniger als die Hälfte zusammen.', 'beide Wochen 1 von 4');
  /* Grenze 60 %: Vorwoche 3 von 4 ist nicht schwach */
  const c = await rkFall(3, x => rkHak(x, [2]), vor([1, 2, 3])); ok(c.I.l !== 8, 'Vorwoche 75 %: Lage ' + c.I.l);
  const d = await rkFall(3, x => rkHak(x, [2]), (x, v) => { if (v === 2) x.$("feelDay(1, 'sick')"); else rkHak(x, RK_ALLE); }); ok(d.I.l !== 8, 'Vorwoche krank: Lage ' + d.I.l);
});

test('F86 Lagen 9 und 12: Schlüsseleinheit verpasst (Intervalle, lange Fahrt), lockere Fahrt fehlt', async () => {
  const i = await rkFall(2, a => rkHak(a, [2, 3, 6]));
  eq(i.I.l, 9); eq(i.I.s[0], '3 von 4 Einheiten, die Intervalle am Dienstag fehlen.'); eq(i.I.schritt, 'Trag dir nächste Woche zuerst die harte Einheit ein, nachholen musst du nichts.');
  const l = await rkFall(2, a => rkHak(a, [1, 2, 3]));
  eq(l.I.l, 9); eq(l.I.s[0], '3 von 4 Einheiten, die lange Fahrt am Sonntag fehlt.'); eq(l.I.schritt, 'Trag dir nächste Woche zuerst die lange Fahrt ein, nachholen musst du nichts.');
  /* beide Schlüsseleinheiten fehlen: genannt wird die harte */
  const b = await rkFall(2, a => rkHak(a, [2, 3])); eq(b.I.l, 9); ok(/die Intervalle am Dienstag fehlen/.test(b.I.s[0]), b.I.s[0]);
  const e = await rkFall(2, a => rkHak(a, [1, 2, 6]));
  eq(e.I.l, 12); eq(e.I.s[0], 'Die Schlüsseleinheiten sitzen, eine lockere Fahrt fehlt.'); eq(e.I.schritt, 'Nächste Woche reicht schon eine kurze lockere Runde zusätzlich.');
  const z = await rkFall(2, a => rkHak(a, [1, 6])); eq(z.I.l, 12); eq(z.I.s[0], 'Die Schlüsseleinheiten sitzen, zwei lockere Fahrten fehlen.');
});

test('F86 Lage 9 (Korrektur): Erkältung am Schlüsseltag und abgebrochene Fahrt ohne Haken gelten nicht als „fehlt“', async () => {
  const n = await rkFall(2, a => { rkHak(a, [2, 3, 6]); a.$("feelDay(1, 'neck')"); });
  ok(n.I.l !== 9, 'leicht erkältet am Dienstag: Lage ' + n.I.l); ok(!/fehl/.test(rkAlles(n.I).join(' ')), rkAlles(n.I).join(' '));
  eq(n.a.$('S.p.rccW.w[2].d.find(q => q[0] === 1)[2]'), 2, 'Tagesstatus: wie krank, nicht offen');
  /* Dienstag nach 24 von 48 Min. abgebrochen: kein Haken, aber eine Bewertung. Urteil und Zeile dürfen sich nicht widersprechen */
  const ab = await rkFall(3, a => { rkExe(a, 1, {...RK_THR, hak:false, sec:1440, e:{dr:.34, score:30, verdict:'under', iv:[{st:'in', w:230, pct:100}, {st:'miss', w:0, pct:0}]}}); rkExe(a, 2); rkHak(a, [3, 6]); });
  eq(ab.a.$('!!S.prevPlan.done[1]'), false, 'Voraussetzung: kein Haken'); ok(ab.I.l !== 9, 'abgebrochene Fahrt: Lage ' + ab.I.l); ok(!/fehl/.test(ab.I.s.join(' ')), ab.I.s.join(' '));
  ok(ab.I.z.some(q => q.i === 1 && /^Dienstag, Schwelle 2×20: /.test(q.txt)), 'Zeile zur abgebrochenen Fahrt: ' + JSON.stringify(ab.I.z));
  /* Gegenprobe: „anderes Training“ statt der Intervalle bleibt eine verpasste Schlüsseleinheit */
  const w = await rkFall(3, a => { rkExe(a, 1, {...RK_THR, hak:false, e:{verdict:'wrong', iv:[{st:'miss', w:120, pct:52}, {st:'miss', w:118, pct:51}]}}); rkExe(a, 2); rkHak(a, [3, 6]); }); eq(w.I.l, 9);
});

test('F86 Lagen 10, 11 und 13: lockere zu hart (nur aus der Bewertung), alles umgesetzt, teilweise', async () => {
  const z = await rkFall(3, a => { rkExe(a, 2, {e:{verdict:'over', np:190}}); rkExe(a, 3, {e:{verdict:'over', np:198}}); rkHak(a, [1, 6]); });
  eq(z.I.l, 10); eq(z.I.s[0], 'Alles gefahren, aber zwei lockere Einheiten waren härter als geplant.'); ok(!/stark|super/i.test(z.I.s.join(' ')));
  /* nie aus dem Zonenanteil: viel Zeit in hohen Zonen, aber Bewertung „ok“ */
  const zo = await rkFall(3, a => { rkExe(a, 2, {e:{zp:[0, 600, 3000, 3000, 600, 0, 0]}}); rkExe(a, 3, {e:{zp:[0, 600, 3000, 1800, 0, 0, 0]}}); rkHak(a, [1, 6]); }); eq(zo.I.l, 11, 'Zonen allein machen keine Lage 10');
  const eine = await rkFall(3, a => { rkExe(a, 2, {e:{verdict:'over', np:190}}); rkExe(a, 3); rkHak(a, [1, 6]); }); eq(eine.I.l, 11, 'eine zu harte lockere Einheit reicht nicht');
  const a = await rkFall(2, x => rkHak(x, RK_ALLE)); eq(a.I.l, 11); eq(a.I.s, ['Alle 4 Einheiten umgesetzt.', 'Diese Regelmäßigkeit zahlt sich aus.']); eq(a.I.schritt, 'Bleib beim Plan, mehr braucht es nicht.');
  /* 13: nichts gefahren (Vorwoche vollständig) */
  const n = await rkFall(3); eq(n.I.l, 13); eq(n.I.s[0], 'Diese Woche kam kein geplantes Training zusammen.'); ok(!/leider|faul|Disziplin|hättest/.test(rkAlles(n.I).join(' ')));
  /* 13: ältere Woche ohne Tagesdaten und ohne festgehaltene Lage (alter Stand) – Zahl ohne Urteil, statt Lage 9 oder 12 */
  const alt = await rkApp(4, (x, v) => rkHak(x, v === 2 ? [2, 3, 6] : RK_ALLE)); alt.$('delete S.p.rccW; save()'); const I = rkI(alt, 2);
  eq(I.l, 13); eq(I.s[0], '3 von 4 Einheiten, 5:45 Std.'); eq(I.schritt, 'Leg dir für nächste Woche die zwei wichtigsten Einheiten fest.'); eq([I.z, I.m], [[], null]); alt.noErrors();
});

test('F86 Rangfolge: treffen mehrere Lagen zu, gewinnt die erste', async () => {
  const ren = [{name:'Kriterium', date:'2026-11-22', prio:'B', dist:60, hm:400}];
  eq((await rkFall(2, a => { rkHak(a, [2]); a.$("feelDay(1, 'sick')"); }, null, RK_D, ren)).I.l, 1, 'krank vor Rennwoche');
  eq((await rkFall(2, a => a.$('S.p.vac = [{from:dstr(0), to:dstr(4)}]; save()'), null, RK_D, ren)).I.l, 2, 'Urlaub vor Rennwoche');
  eq((await rkFall(4, a => { rkExe(a, 2); rkExe(a, 3); rkAct(a, {1:60, 2:120, 3:60, 6:120}); }, null, RK_D, [{name:'Kriterium', date:'2026-12-06', prio:'B', dist:60, hm:400}])).I.l, 4, 'Rennwoche vor Erholungswoche');
  eq((await rkFall(4, a => { rkExe(a, 2); rkExe(a, 3); rkAct(a, {1:90, 2:150, 3:90, 6:150}); })).I.l, 5, 'Erholungswoche vor „deutlich mehr“');
  eq((await rkFall(3, a => { rkExe(a, 2); rkExe(a, 3); rkAct(a, {2:200, 3:160, 6:200}); })).I.l, 7, '„deutlich mehr“ vor verpasster Schlüsseleinheit');
  eq((await rkFall(3, a => rkHak(a, [2, 6]), (a, v) => rkHak(a, v === 2 ? [2, 3] : RK_ALLE))).I.l, 8, 'zweite schwache Woche vor verpasster Schlüsseleinheit');
  eq((await rkFall(3, a => { rkExe(a, 2, {e:{verdict:'over', np:190}}); rkExe(a, 3, {e:{verdict:'over', np:198}}); rkHak(a, [6]); })).I.l, 9, 'Schlüssel verpasst vor „lockere zu hart“');
  eq((await rkFall(3, a => { rkExe(a, 2, {e:{verdict:'over', np:190}}); rkExe(a, 3, {e:{verdict:'over', np:198}}); rkHak(a, [1, 6]); })).I.l, 10, '„lockere zu hart“ vor „alles umgesetzt“');
});

test('F86 Englisch: Lagen 1, 3, 4, 9, 11 mit Zeile und Schritt, Karte ohne deutsche Reste', async () => {
  const DE = /\b(und|der|die|das|von|nicht|Woche|Wochen|Einheit|Einheiten|Schritt|nächste|nächster|deine|dein|du|ist|im|am|Std|Min|Dienstag|Mittwoch|Donnerstag|Sonntag|Ziel|Intervalle?|Puls|statt|fehlt|fehlen)\b/;
  const en = async (w, fn, subs) => { const a = await rkApp(w, null, RK_D, subs); await fn(a); rkZu(a, w); await a.en(); const I = rkI(a, w), el = rkSeite(a, w), t = rkTxt(el);
    ok(el, 'Karte da'); ok(!DE.test(t), 'deutscher Rest: ' + (t.match(DE) || [])[0] + ' in „' + t + '“'); ok(/^Coach Caden.*Your week/.test(t) && /Next step: /.test(t), t.slice(0, 80)); a.noErrors(); return I; };
  let I = await en(2, a => { rkHak(a, [2, 3]); a.$("feelDay(1, 'sick')"); });
  eq(I.s, ['You were ill and took a break.', 'That was the right call, a few days off cost hardly any fitness.']); eq(I.schritt, 'Ease back in, there is nothing to make up.');
  I = await en(2, a => rkHak(a, [1]), [{name:'Kriterium', date:'2026-11-22', prio:'B', dist:60, hm:400}]);
  eq(I.s, ['Race week: what counts here is the race, not the number of sessions.']); eq(I.schritt, 'Give yourself two or three easy days afterwards before it gets hard again.');
  I = await en(2, a => rkHak(a, [2, 3, 6])); eq(I.s[0], '3 of 4 sessions, the intervals on Tuesday are missing.'); eq(I.schritt, 'Next week, put the hard session in your calendar first, there is nothing to make up.');
  I = await en(3, a => { rkExe(a, 1, {...RK_THR, e:{iv:rkIn(252, 249)}}); rkExe(a, 3, {e:{verdict:'over', np:198}}); rkHak(a, [2, 6]); });
  eq(I.l, 11); eq(I.s, ['All 4 sessions done.'], 'mit kritischer Zeile nur der erste Satz'); ok(I.z.some(q => /^Tuesday, .*: both intervals on target \(252 and 249 W\)\.$/.test(q.txt)), JSON.stringify(I.z));
  ok(I.z.some(q => /^Thursday, .*: 198 W, the target was at most 173 W\.$/.test(q.txt)), JSON.stringify(I.z)); eq(I.schritt, 'Set an alert at 173 W for your next easy ride.');
  /* laufende Woche */
  const a = await rkApp(2); rkHak(a, [1, 2]); await a.en(); I = rkI(a, 2); eq(I.s, ['So far: 2 of 3 sessions due are done.']); ok(/^The one that matters now is “.+” today\.$/.test(I.schritt), I.schritt);
  const t = rkTxt(rkSeite(a, 2)); ok(!DE.test(t.replace(/“.+?”/g, '')), 'laufende Woche: ' + t); a.noErrors();
});

test('F86 Ausführung A1 bis A4: Intervalle getroffen, einzelnes darunter (entfällt bei „Zeit fehlte“), Abfall, zu hart', async () => {
  const fall = async e => (await rkFall(3, a => { rkExe(a, 1, e); rkExe(a, 2); rkHak(a, [3, 6]); })).I, zl = I => I.z.map(q => (q.pos ? '+' : '!') + q.k + ' ' + q.txt);
  let I = await fall({...RK_THR, e:{iv:rkIn(252, 249)}}); eq(zl(I), ['+A1 Dienstag, Schwelle 2×20: beide Intervalle im Ziel (252 und 249 W).']);
  /* A2: Ziel ab 88 %, zweites Intervall bei 81 % → 8 % unter dem Ziel */
  const u2 = {...RK_THR, xiv:RK_IV(2, 88, 94), e:{verdict:'under', iv:[{st:'in', w:205, pct:89}, {st:'under', w:186, pct:81}]}};
  I = await fall(u2); eq(zl(I), ['!A2 Dienstag, Schwelle 2×20: im zweiten Intervall 8 % unter dem Ziel.']); eq(I.schritt, 'Beginne das erste Intervall der nächsten Einheit am unteren Ende des Zielbereichs.');
  /* gw: Leistung passte, nur die Zeit fehlte (Fahrt-Karte sagt „Zeit fehlte“) → keine Zeile „unter dem Ziel“ */
  I = await fall({...u2, e:{verdict:'under', iv:[{st:'in', w:205, pct:89}, {st:'under', w:186, pct:81, gw:206}]}}); ok(!I.z.some(q => /unter dem Ziel|Intervallen im Ziel/.test(q.txt)), 'A2 entfällt bei gw: ' + zl(I));
  for (const k of ['kz', 'sp']) { I = await fall({...u2, e:{verdict:'under', iv:[{st:'in', w:205, pct:89}, {st:'under', w:186, pct:81, [k]:60}]}}); ok(!I.z.some(q => q.k === 'A2'), 'A2 entfällt bei ' + k); }
  /* A3: ab 3 Intervallen, letztes unter 92 % des ersten (262 → 236 W = 90 %) */
  I = await fall({...RK_SST, e:{iv:rkIn(262, 250, 236)}}); ok(zl(I).includes('!A3 Dienstag, Sweet Spot 3×12: vom ersten (262 W) zum letzten Intervall (236 W) abgefallen.'), zl(I).join(' | '));
  I = await fall({...RK_SST, e:{iv:rkIn(262, 250, 242)}}); ok(!I.z.some(q => q.k === 'A3' && !q.pos), '242 von 262 W sind 92,4 %: kein Abfall');
  I = await fall({...RK_SST, t:'vo2', n:'VO2max 3×3', e:{iv:rkIn(262, 250, 236)}}); ok(!I.z.some(q => !q.pos), 'VO2max: Abfall nie als Kritik: ' + zl(I));
  I = await fall({...RK_SST, e:{iv:rkIn(229, 230, 231)}}); eq(zl(I), ['+A1 Dienstag, Sweet Spot 3×12: alle drei Intervalle im Ziel, das letzte (231 W) so stark wie das erste (229 W).']);
  /* A4 */
  const o4 = {verdict:'over', iv:[{st:'over', w:250, pct:109}, {st:'over', w:246, pct:107}]};
  I = await fall({...RK_THR, e:o4}); eq(zl(I), ['!A4 Dienstag, Schwelle 2×20: Intervalle im Schnitt bei 108 % statt 95 bis 105 %.']); eq(I.schritt, 'Bleib bei den nächsten Intervallen im Zielbereich, härter bringt hier nicht mehr.');
  I = await fall({...RK_THR, e:{...o4, ftpEst:245}}); eq(I.schritt, 'Mach einen Fitness-Check, dann passen die Vorgaben wieder zu dir.', 'mit FTP-Vorschlag: Hinweis statt Kritik');
});

test('F86 Ausführung A6 (Watt und Puls), A8, A9, A11', async () => {
  const fall = async fn => (await rkFall(3, fn)).I, zl = I => I.z.map(q => (q.pos ? '+' : '!') + q.k + ' ' + q.txt);
  /* A6 mit Watt: Ziel bis 75 % von 230 W = 173 W */
  let I = await fall(a => { rkExe(a, 3, {hi:75, e:{verdict:'over', np:198}}); rkExe(a, 2); rkHak(a, [1, 6]); });
  eq(zl(I), ['!A6 Donnerstag, Grundlage, ruhiger Einstieg: 198 W, Ziel war höchstens 173 W.']); eq(I.schritt, 'Stell dir für die nächste lockere Fahrt einen Alarm bei 173 W ein.');
  /* A6 ohne Wattmesser: Puls, nicht ab 25 °C */
  const p = {hasP:false, verdict:'over', hrc:{flag:1, ceil:142}};
  I = await fall(a => { rkExe(a, 3, {e:p}); rkExe(a, 2, {e:{hasP:false}}); rkHak(a, [1, 6]); });
  eq(zl(I), ['!A6 Donnerstag, Grundlage, ruhiger Einstieg: Puls häufig über 142, deiner Obergrenze für diese Einheit.']); eq(I.schritt, 'Stell dir für die nächste lockere Fahrt einen Pulsalarm bei 142 ein.');
  I = await fall(a => { rkExe(a, 3, {e:{...p, ah:{tAvg:26}}}); rkExe(a, 2, {e:{hasP:false}}); rkHak(a, [1, 6]); }); eq(zl(I), [], 'ab 25 °C keine Puls-Kritik');
  /* A8: Entkopplung unter 5 % auf einer gleichmäßigen Fahrt ab 60 Min. */
  I = await fall(a => { rkExe(a, 6, {sec:8100, e:{hrc:{dec:3, flag:0}}}); rkExe(a, 2); rkHak(a, [1, 3]); });
  eq(zl(I), ['+A8 Sonntag, Long Ride, wellig: Puls und Leistung blieben stabil (Puls nur 3 % höher).']);
  I = await fall(a => { rkExe(a, 6, {sec:8100, e:{hrc:{dec:6, flag:0}}}); rkExe(a, 2); rkHak(a, [1, 3]); }); ok(!I.z.some(q => q.k === 'A8'), '6 % ist nicht stabil');
  I = await fall(a => { rkExe(a, 6, {sec:8100, e:{hrc:{dec:3, flag:0}, ah:{tAvg:27}}}); rkExe(a, 2); rkHak(a, [1, 3]); }); ok(!I.z.some(q => q.k === 'A8'), 'ab 25 °C zählt die Entkopplung nicht');
  /* A9: 95 von 150 Min. = 63 % */
  I = await fall(a => { rkExe(a, 6, {m:150, sec:5700, e:{dr:.63}}); rkExe(a, 2); rkHak(a, [1, 3]); }); eq(zl(I), ['!A9 Sonntag, Long Ride, wellig: 1:35 statt 2:30 Std.']);
  I = await fall(a => { rkExe(a, 6, {m:150, sec:6840, e:{dr:.76}}); rkExe(a, 2); rkHak(a, [1, 3]); }); eq(zl(I), [], '76 % der Dauer: keine Zeile');
  /* A11 */
  I = await fall(a => { rkExe(a, 1, {...RK_THR, hak:false, e:{verdict:'wrong', iv:[{st:'miss', w:120, pct:52}, {st:'miss', w:118, pct:51}]}}); rkExe(a, 2); rkHak(a, [3, 6]); });
  eq(zl(I), ['!A11 Dienstag, Schwelle 2×20: lockere Fahrt statt der Intervalle.']);
});

test('F86 Auswahl der Zeilen: höchstens zwei, nie zwei kritische bei einer wahren positiven, Wochentag, Einheit und Zahl', async () => {
  const u2 = {...RK_THR, xiv:RK_IV(2, 88, 94), e:{verdict:'under', iv:[{st:'in', w:205, pct:89}, {st:'under', w:186, pct:81}]}}, lang = {m:150, sec:5700, e:{dr:.63}};
  /* drei kritische, keine positive → zwei kritische, die harte Einheit zuerst gewählt */
  let I = (await rkFall(3, a => { rkExe(a, 1, u2); rkExe(a, 3, {e:{verdict:'over', np:198}}); rkExe(a, 6, lang); rkHak(a, [2]); })).I;
  eq(I.z.map(q => [q.i, q.k, q.pos]), [[1, 'A2', false], [6, 'A9', false]], 'harte Einheit vor langer Fahrt vor lockerer');
  /* drei kritische und eine positive → eine kritische und die positive */
  I = (await rkFall(3, a => { rkExe(a, 1, u2); rkExe(a, 3, {e:{verdict:'over', np:198}}); rkExe(a, 6, lang); rkExe(a, 2, {e:{f:{inB:82}}}); })).I;
  eq(I.z.map(q => [q.i, q.k, q.pos]), [[1, 'A2', false], [2, 'A7', true]]); eq(I.z[1].txt, 'Mittwoch, Grundlage mit Fahrtechnik: 82 % der Zeit im Zielbereich.');
  /* vier positive → höchstens zwei */
  I = (await rkFall(3, a => { rkExe(a, 1, {...RK_THR, e:{iv:rkIn(252, 249)}}); rkExe(a, 2, {e:{f:{inB:82}}}); rkExe(a, 3, {e:{f:{inB:90}}}); rkExe(a, 6, {sec:8100, e:{hrc:{dec:2, flag:0}}}); })).I;
  eq(I.z.length, 2); ok(I.z.every(q => q.pos)); ok(new Set(I.z.map(q => q.i)).size === 2, 'zwei verschiedene Einheiten');
  /* kein Füll-Lob: bewertete Fahrten ohne Auffälligkeit ergeben keine Zeile */
  I = (await rkFall(3, a => { rkExe(a, 2); rkExe(a, 3); rkHak(a, [1, 6]); })).I; eq(I.z, []);
  /* Form jeder Zeile */
  const WT = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'], alle = [];
  for (const fn of [a => { rkExe(a, 1, u2); rkExe(a, 3, {e:{verdict:'over', np:198}}); rkExe(a, 6, lang); rkHak(a, [2]); }, a => { rkExe(a, 1, {...RK_SST, e:{iv:rkIn(262, 250, 236)}}); rkExe(a, 6, {sec:8100, e:{hrc:{dec:2, flag:0}}}); rkExe(a, 2, {e:{f:{inB:82}}}); rkHak(a, [3]); },
    a => { rkExe(a, 1, {...RK_THR, e:{verdict:'over', iv:[{st:'over', w:250, pct:109}, {st:'over', w:246, pct:107}]}}); rkExe(a, 3, {e:{hasP:false, verdict:'over', hrc:{flag:1, ceil:142}}}); rkHak(a, [2, 6]); }]) alle.push(...(await rkFall(3, fn)).I.z);
  ok(alle.length >= 6, 'genug Zeilen geprüft: ' + alle.length);
  alle.forEach(q => { const m = /^(\S+), (.+?): (.+)$/.exec(q.txt); ok(m, 'Form „Tag, Einheit: Beobachtung“: ' + q.txt); eq(m[1], WT[q.i], 'Wochentag'); ok(m[2].length >= 4, 'Einheit genannt'); ok(/\d/.test(m[3]), 'Zahl in der Beobachtung: ' + q.txt); });
});

test('F86 Muster B1 und B2: Intervalle fallen ab, lockere Fahrten zu hart – mit Zahl und passendem Schritt', async () => {
  /* B1: vier Sweet-Spot-Einheiten mit je drei Intervallen in den Wochen 2 bis 5, in allen fällt das letzte unter 92 % des ersten */
  const a = await rkApp(6, (x, v) => { if (v >= 2) rkExe(x, 1, {...RK_SST, e:{iv:rkIn(262, 250, 236)}}); else rkHak(x, [1]); rkHak(x, [2, 3, 6]); });
  let I = rkI(a, 5); eq(I.m, {kopf:'Daran kannst du arbeiten:', txt:'In 4 deiner letzten 4 Intervall-Einheiten fiel die Leistung zum letzten Intervall hin ab.', k:'B1'});
  eq(I.schritt, 'Beginne das erste Intervall am unteren Ende des Zielbereichs.', 'Schritt des Musters'); eq(rkI(a, 3).m && rkI(a, 3).m.k !== 'B1', true, 'mit zwei Einheiten noch kein Muster B1'); a.noErrors();
  /* nur 2 von 4 fallen ab (unter 60 %): kein B1 */
  const b = await rkApp(6, (x, v) => { if (v >= 2) rkExe(x, 1, {...RK_SST, e:{iv:v % 2 ? rkIn(262, 250, 236) : rkIn(250, 250, 250)}}); else rkHak(x, [1]); rkHak(x, [2, 3, 6]); });
  ok(![2, 3, 4, 5].some(w => (rkI(b, w).m || {}).k === 'B1'), 'B1 braucht mindestens 60 % und 3 Einheiten'); b.noErrors();
  /* B2: vier lockere Fahrten in vier Wochen, alle über dem Bereich; in der Woche selbst dieselbe Abweichung → Schritt mit der Wattzahl */
  const c = await rkApp(6, (x, v) => { if (v >= 2) rkExe(x, 3, {hi:75, e:{verdict:'over', np:198}}); else rkHak(x, [3]); rkHak(x, [1, 2, 6]); });
  I = rkI(c, 5); eq(I.m, {kopf:'Daran kannst du arbeiten:', txt:'4 deiner letzten 4 lockeren Fahrten lagen über dem Bereich.', k:'B2'});
  eq(I.schritt, 'Stell dir für die nächste lockere Fahrt einen Alarm bei 173 W ein.'); ok(rkAlles(I).length <= 6); c.noErrors();
});

test('F86 Muster B4: Intervalle wiederholt unter dem Ziel → Fitness-Check; entfällt vor einer Erholungswoche und bei Zeichen von Überlastung', async () => {
  const unter = (x, i) => rkExe(x, i, {...RK_THR, e:RK_UNTER});
  /* Wochen 4 und 5 je zwei harte Einheiten unter dem Ziel; Woche 6 ist keine Erholungswoche.
     Runde 2 (Entscheidung Leitung): B4 braucht mindestens 4 harte Einheiten im Fenster, davon 3 unter dem Ziel; „3 deiner letzten 3“ gibt es nicht mehr */
  const a = await rkApp(6, (x, v) => { if (v === 4 || v === 5) { unter(x, 1); unter(x, 3); } rkHak(x, RK_ALLE); });
  eq(a.$('recWk(S.p, 6)'), false); let I = rkI(a, 5);
  eq(I.m, {kopf:'Daran kannst du arbeiten:', txt:'In 4 deiner letzten 4 harten Einheiten lagen die Intervalle unter dem Ziel.', k:'B4'});
  /* nur drei harte Einheiten im Fenster, alle unter dem Ziel → zu wenig für B4 */
  const a3 = await rkApp(6, (x, v) => { if (v === 4) unter(x, 1); if (v === 5) { unter(x, 1); unter(x, 3); } rkHak(x, RK_ALLE); }); ok(!rkI(a3, 5).m || rkI(a3, 5).m.k !== 'B4', 'drei von drei reicht nicht: ' + JSON.stringify(rkI(a3, 5).m)); a3.noErrors(); eq(I.schritt, 'Mach einen Fitness-Check, dann passen die Vorgaben wieder zu dir.'); a.noErrors();
  /* dieselben vier Einheiten in den Wochen 2 und 3, danach folgt die Erholungswoche 4 → kein B4 */
  const b = await rkApp(4, (x, v) => { if (v === 2 || v === 3) { unter(x, 1); unter(x, 3); } rkHak(x, RK_ALLE); });
  eq(b.$('recWk(S.p, 4)'), true); I = rkI(b, 3); ok(!I.m || I.m.k !== 'B4', 'vor der Erholungswoche: ' + JSON.stringify(I.m)); ok(!/Fitness-Check/.test(I.schritt), I.schritt); b.noErrors();
  /* Überlastung: zwei Zeichen (zwei harte Einheiten in 14 Tagen nicht wie geplant, an 4 von 10 Tagen müde oder platt) → kein B4 */
  const c = (await rkFall(5, x => { unter(x, 1); unter(x, 3); rkHak(x, RK_ALLE); x.$("[0, 2, 4, 5].forEach(i => { S.plan[i] = {...S.plan[i], feel:'tired'}; }); Object.values(S.p.exe).forEach(e => { e.at = Date.now(); }); save()"); }, (x, v) => { if (v === 4) { unter(x, 1); unter(x, 3); } rkHak(x, RK_ALLE); })).a;
  ok(c.$('ovlSignals().length') >= 2, 'Voraussetzung: zwei Zeichen von Überlastung, waren ' + c.$('ovlSignals().length')); I = rkI(c, 5);
  ok(!I.m || I.m.k !== 'B4', 'bei Überlastung: ' + JSON.stringify(I.m)); ok(!/Fitness-Check/.test(I.schritt), I.schritt); c.noErrors();
  /* Gegenprobe auf demselben Weg ohne die müden Tage: B4 wird genannt */
  const d = (await rkFall(5, x => { unter(x, 1); unter(x, 3); rkHak(x, RK_ALLE); }, (x, v) => { if (v === 4) { unter(x, 1); unter(x, 3); } rkHak(x, RK_ALLE); })).a; eq((rkI(d, 5).m || {}).k, 'B4', 'ohne Überlastung');
});

test('F86 Muster B5 und B6 für Nutzer, die nur abhaken: ab 4 gespeicherten Wochen, vorher nichts', async () => {
  /* B6: der Donnerstag fällt jede Woche aus, sonst alles gemacht; keine einzige bewertete Fahrt */
  const a = await rkApp(6, x => rkHak(x, [1, 2, 6])); eq(a.$('Object.keys(S.p.exe || {}).length'), 0, 'keine Bewertungen');
  eq(rkI(a, 2).m, null, 'Woche 2: zu wenige Wochen'); eq(rkI(a, 3).m, null, 'Woche 3: zu wenige Wochen');
  let I = rkI(a, 5); eq(I.m, {kopf:'Daran kannst du arbeiten:', txt:'Der Donnerstag fiel in 4 der letzten 4 Wochen aus.', k:'B6'}); eq(I.schritt, 'Prüf in den Einstellungen, ob deine Trainingstage noch passen.'); eq(I.z, [], 'ohne Fahrten keine Zeilen'); a.noErrors();
  /* B5: die harte Einheit am Dienstag fällt jede Woche aus, die lockeren klappen */
  const b = await rkApp(6, x => rkHak(x, [2, 3, 6])); I = rkI(b, 5);
  eq(I.m, {kopf:'Daran kannst du arbeiten:', txt:'Von deinen Schlüsseleinheiten kamen zuletzt 5 von 10 zustande, von den lockeren deutlich mehr.', k:'B5'});
  eq(I.l, 9); eq(I.schritt, 'Trag dir nächste Woche zuerst den Fitness-Check ein, nachholen musst du nichts.', 'Schritt der Lage 9 geht dem Muster vor'); b.noErrors();
  /* Krankheitstage zählen nicht als ausgefallen: Donnerstag zweimal krank, zweimal offen → kein B6 */
  const c = await rkApp(6, (x, v) => { rkHak(x, [1, 2, 6]); if (v === 2 || v === 3) x.$("S.plan[3] = {...S.plan[3], feel:'sick'}; save()"); });
  ok(![2, 3, 4, 5].some(w => (rkI(c, w).m || {}).k === 'B6'), 'krank ist kein Ausfall'); c.noErrors();
});

test('F86 Stärke, Wiederholung und Fortschritt: eine Stärke, dasselbe Muster nicht in der Folgewoche, aufgelöstes Muster unter „Fortschritt:“', async () => {
  /* Stärke S1: fünf Intervall-Einheiten, alle wie geplant; der Donnerstag fehlt jeweils (sonst käme die Wochen-Stärke zuerst) */
  const s = await rkApp(7, (x, v) => { if (v >= 2) rkExe(x, 1, {...RK_THR, e:{iv:rkIn(252, 249)}}); else rkHak(x, [1]); rkHak(x, [2, 6]); });
  const S6 = rkI(s, 6); eq(S6.m, {kopf:'Deine Stärke:', txt:'Alle 5 Intervall-Einheiten der letzten Wochen hast du wie geplant umgesetzt.', k:'S1'}); ok(!/Vorgabe getroffen/.test(S6.m.txt));
  const ms = [2, 3, 4, 5, 6].map(w => rkI(s, w).m).filter(Boolean); ok(ms.every((m, i) => !i || m.k !== ms[i - 1].k), 'kein Muster zweimal hintereinander: ' + ms.map(m => m.k)); s.noErrors();
  /* Wochen-Stärke für Nur-Haken-Nutzer */
  const h = await rkApp(6); eq(rkI(h, 4).m, {kopf:'Deine Stärke:', txt:'Seit 4 Wochen setzt du jeweils den größten Teil deines Plans um.', k:'S3'}); eq(rkI(h, 5).m, null, 'in der Folgewoche nicht erneut'); h.noErrors();
  /* B2 in Woche 5; in Woche 6 unverändert → nicht erneut */
  const gleich = await rkApp(7, (x, v) => { if (v >= 2) rkExe(x, 3, {hi:75, e:{verdict:'over', np:198}}); else rkHak(x, [3]); rkHak(x, [1, 2, 6]); });
  eq(rkI(gleich, 5).m.k, 'B2'); ok(!rkI(gleich, 6).m || rkI(gleich, 6).m.k !== 'B2', 'B2 in der Folgewoche nicht erneut: ' + JSON.stringify(rkI(gleich, 6).m)); gleich.noErrors();
  /* B2 in Woche 5; in Woche 6 vier lockere Fahrten im Bereich → aufgelöst */
  const f = await rkApp(7, (x, v) => { if (v >= 2 && v <= 5) rkExe(x, 3, {hi:75, e:{verdict:'over', np:198}}); else if (v === 6) RK_ALLE.forEach(i => rkExe(x, i, {t:'base', n:'Grundlage Z2'})); rkHak(x, RK_ALLE); });
  eq(rkI(f, 5).m.k, 'B2'); eq(rkI(f, 6).m, {kopf:'Fortschritt:', txt:'Deine lockeren Fahrten liegen inzwischen seltener über dem Bereich.', k:'B2'}); f.noErrors();
});

test('F86 Aufbau: genau ein „Nächster Schritt“, höchstens 6 Sätze, Lob in Lage 11 nur ohne kritische Zeile', async () => {
  const u2 = {...RK_THR, xiv:RK_IV(2, 88, 94), e:{verdict:'under', iv:[{st:'in', w:205, pct:89}, {st:'under', w:186, pct:81}]}};
  const F = [[2, a => rkHak(a, RK_ALLE)], [2, a => { rkHak(a, [2, 3]); a.$("[1, 2, 3].forEach(i => { S.plan[i] = {...S.plan[i], feel:'sick'}; }); save()"); }], [3, a => { rkExe(a, 1, u2); rkExe(a, 3, {e:{verdict:'over', np:198}}); rkExe(a, 6, {m:150, sec:5700, e:{dr:.63}}); rkHak(a, [2]); }],
    [3, a => { rkExe(a, 2, {e:{verdict:'over', np:190}}); rkExe(a, 3, {e:{verdict:'over', np:198}}); rkHak(a, [1, 6]); }], [3, a => { rkExe(a, 1, {...RK_SST, e:{iv:rkIn(262, 250, 236)}}); rkExe(a, 2, {e:{f:{inB:82}}}); rkHak(a, [3]); }], [3, null], [4, a => rkHak(a, [1, 2])]];
  for (const [w, fn] of F) { const {a, I} = await rkFall(w, fn), el = rkSeite(a, w), t = rkTxt(el), n = rkAlles(I).reduce((s, x) => s + rkSaetze(x), 0);
    ok(el, 'Karte da'); eq((t.match(/Nächster Schritt:/g) || []).length, 1, 'genau ein Schritt: ' + t); ok(I.schritt && rkSaetze(I.schritt) === 1, 'Schritt ist ein Satz: ' + I.schritt);
    ok(n <= 6, `höchstens 6 Sätze, waren ${n}: ${rkAlles(I).join(' ')}`); ok(I.s.length >= 1 && I.s.length <= 3 && I.z.length <= 2); ok(rkAlles(I).every(x => t.includes(x)), 'Karte zeigt den Inhalt: ' + t);
    ok(t.indexOf(I.s[0]) < t.indexOf('Nächster Schritt:') && (!I.m || t.indexOf(I.m.kopf) < t.indexOf('Nächster Schritt:')), 'Reihenfolge Urteil, Zeilen, Muster, Schritt'); ok(!/NaN|undefined|null/.test(t), t); a.noErrors(); }
  /* Lage 11: zweiter Satz nur ohne kritische Zeile */
  const lob = 'Diese Regelmäßigkeit zahlt sich aus.';
  let I = (await rkFall(3, a => { rkExe(a, 1, {...RK_THR, e:{iv:rkIn(252, 249)}}); rkExe(a, 2); rkHak(a, [3, 6]); })).I; eq(I.l, 11); eq(I.s, ['Alle 4 Einheiten umgesetzt.', lob], 'nur positive Zeile: Lob bleibt');
  I = (await rkFall(3, a => { rkExe(a, 1, u2); rkExe(a, 2); rkHak(a, [3, 6]); })).I; eq(I.l, 11); eq(I.s, ['Alle 4 Einheiten umgesetzt.'], 'kritische Zeile: nur der erste Satz'); ok(!rkAlles(I).includes(lob));
  /* Hauptevent vorbei oder Planende: kein Schritt für „nächste Woche“ */
  const e = await rkApp(2, null, {...RK_D, eventDate:'2026-11-29'}); rkHak(e, RK_ALLE); rkZu(e, 3); I = rkI(e, 3);
  if (I) ok(!/nächste Woche|Nächste Woche/.test(I.schritt), 'nach dem Hauptevent: ' + I.schritt); e.noErrors();
});

test('F86 Verbote: kein Text einer Lage, Zeile, eines Musters oder Schritts (DE und EN) mit Sperrwort, Gedankenstrich, Emoji, Essen, Gewicht, Nachholen, TSS/CTL/FTP', async () => {
  const a = await rkApp(4, (x, v) => { if (v === 3) { rkExe(x, 1, {...RK_THR, e:{iv:rkIn(252, 249)}}); rkExe(x, 2); } rkHak(x, RK_ALLE); });
  /* Alle Texte unmittelbar aus den Bausteinen: jede Lage in beiden Tönen und allen Abzweigungen, jede Beobachtung, jedes Muster, jeder Schritt */
  const sammle = () => JSON.parse(a.$(`JSON.stringify((() => { const out = [], r0 = rcWeeks().find(r => r.w === 3), F0 = rccFakt(r0), add = (l, L, g) => L.filter(Boolean).forEach(t => out.push({l, t:String(t), g:!!g}));
    const FV = [{}, {kr:1}, {kr:2}, {kr:1, sick:3}, {kr:1, gef:true}, {kr:2, gef:true}, {url:4}, {d:null}, {pc:.3, nd:1, n:4}, {pc:.7, nd:3, n:4}, {nd:0, pc:0}, {nPlan:1, nd:0, pc:0}, {n:1, nd:1, pc:1}, {pm:300, dm:400}, {pm:300, dm:300, pt:200, dt:300}, {over:1, pm:300, dm:300},
      {keyOffen:[[1, 'sst', 0]], lockDa:true}, {keyOffen:[[6, 'long', 0]], lockDa:false}, {keyOffen:[[1, 'test', 0]]}, {lockOffen:1}, {lockOffen:2}, {lockOver:2, pc:1}, {lockOver:3, pc:.75}];
    for (const ton of ['k', 's']) for (let l = 1; l <= 13; l++) for (const fv of FV) for (const live of [0, 1]) { if (live && l !== 1 && l !== 3) continue; try { const U = rccUrteil(l, {...r0, live}, {...F0, ...fv}, ton); if (U) add(l, [...U.s, U.schritt], U.gesund); } catch (e) { out.push({l, t:'FEHLER ' + e.message}); } }
    const X = (t, o) => ({day:'2026-11-24', sec:5400, pm:90, dr:1, hasP:true, verdict:'ok', score:80, x:{t, n:'Einheit', m:90, lo:56, hi:75, iv:o && o.xiv || null}, ...(o && o.e || {})}), iv3 = {wu:10, reps:3, work:10, rest:4, lo:88, hi:94, cd:10}, w3 = (...W) => W.map(w => ({st:'in', w, pct:90}));
    [X('thr', {xiv:iv3, e:{iv:w3(250, 249).slice(0, 2)}}), X('thr', {xiv:iv3, e:{iv:w3(250)}}), X('sst', {xiv:iv3, e:{iv:w3(250, 250, 250)}}), X('sst', {xiv:iv3, e:{iv:w3(262, 250, 236)}}), X('sst', {xiv:iv3, e:{iv:w3(262, 250, 251)}}),
      X('sst', {xiv:iv3, e:{verdict:'under', iv:[{st:'in', w:205, pct:89}, {st:'under', w:186, pct:81}, {st:'in', w:205, pct:89}]}}), X('sst', {xiv:iv3, e:{verdict:'under', iv:[{st:'under', w:186, pct:81}, {st:'miss', w:100, pct:40}, {st:'in', w:205, pct:89}]}}),
      X('sst', {xiv:iv3, e:{verdict:'over', iv:[{st:'over', w:250, pct:109}, {st:'over', w:250, pct:109}, {st:'over', w:250, pct:109}]}}), X('sst', {xiv:iv3, e:{verdict:'under', ivz:{x:24, y:40}, iv:w3(200, 200, 200)}}), X('sst', {xiv:iv3, e:{verdict:'wrong', iv:[{st:'miss', w:100, pct:40}]}}),
      X('sst', {xiv:iv3, e:{verdict:'ok', iv:[...w3(250, 251), {st:'over', w:262, pct:114}, {st:'over', w:262, pct:114}].slice(0, 4)}}), X('base', {e:{verdict:'over', np:198}}), X('base', {e:{verdict:'over', np:150}}), X('base', {e:{f:{inB:82}}}), X('long', {e:{sec:8100, hrc:{dec:3, flag:0}}}), X('long', {e:{sec:8100, hrc:{dec:0, flag:0}}}),
      X('base', {e:{hasP:false, verdict:'over', hrc:{flag:1, ceil:142}}}), X('long', {e:{dr:.6, sec:3240}}), X('long', {e:{dr:1.4, sec:7560}}), X('base', {e:{rpe:9}})].forEach(e => { const b = rccBeob(e); [b.pos, b.krit].filter(Boolean).forEach(q => { add('A', ['Dienstag, Einheit: ' + q.txt]); if (q.st) add('A', [rccAusfSchritt(q.st)]); }); });
    ['A2', 'A3', 'A4', 'A4e', 'A6:180', 'A6p:142'].forEach(st => add('A', [rccAusfSchritt(st)]));
    for (const k of ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'S1', 'S2', 'S3', 'S4']) for (const f of [0, 1, 2]) for (const [a1, b1] of [[3, 5], [5, 5]]) { const M = rccMusterTxt({k, y:k[0] === 'B' ? 'w' : 's', f, a:a1, b:b1, a0:4, b0:5, t:3}); if (M) add('M', [M.kopf + ' ' + M.txt, M.schritt]); }
    add('S', [typeof rccKarte === 'function' ? '' : '']); return out; })())`).replace(/\u00a0/g, ' '));
  const pruef = (L, T) => { const bad = [], emoji = /\p{Extended_Pictographic}/u; ok(T.length > 150, 'genug Texte gesammelt: ' + T.length);
    const essen = L === 'en' ? /\b(eat|eating|food|meal|calorie|kcal|carb|drink|sleep|weight|kilo|kg|diet)\w*/i : /(\bessen\b|ernähr|mahlzeit|kalorie|kcal|kohlenhydrat|\btrink|schlaf|gewicht|\bkilo|\bkg\b|diät)/i;
    const tadel = L === 'en' ? /\b(unfortunately|should have|lazy|discipline|only \d+ of|overtrained|infection|exhaust)/i : /(\bleider\b|\bhättest\b|\bfaul|disziplin|\bnur \d+ von|übertrainiert|infekt|erschöpf)/i;
    const mehr = L === 'en' ? /(catch up|double session|add a bit|more is better)/i : /(doppel|häng .*dran|dranhäng|mehr ist besser|hol .* nach)/i;
    T.forEach(({l, t, g}) => { const frei = t.replace(/[„“][^“”]*[“”]/g, '~');
      if (/^FEHLER/.test(t)) bad.push(t);
      const hits = a.$('coBanHits')(frei, L, {press:1, health:g}); if (hits.length) bad.push(`Sperrwort ${hits.join(', ')}: ${t}`);
      if (/[–—]/.test(t)) bad.push('Gedankenstrich: ' + t); if (emoji.test(t.replace(/[0-9#*]/g, ''))) bad.push('Emoji: ' + t);
      if (/\b(TSS|CTL|ATL|TSB|FTP|Z[1-7])\b/.test(frei)) bad.push('Abkürzung: ' + t); if (essen.test(frei)) bad.push('Essen/Gewicht/Schlaf: ' + t); if (tadel.test(frei)) bad.push('Tadel/Diagnose: ' + t); if (mehr.test(frei)) bad.push('Nachholen/Mehr: ' + t);
      /* „nachholen“ nur in der Verneinung */
      const nh = L === 'en' ? frei.replace(/there is nothing to make up/g, '') : frei.replace(/nachholen musst du nichts/g, ''); if (/nachhol|make up/i.test(nh)) bad.push('Nachholen: ' + t);
      if (/undefined|NaN|\bnull\b/.test(t)) bad.push('Platzhalter: ' + t); if (!g && l !== 1 && (L === 'en' ? /\b(ill|sick|injur)/i : /\b(krank|verletz)/i).test(frei)) bad.push('Krankheit außerhalb von Lage 1: ' + t); });
    eq(bad.slice(0, 8), [], L + ': verbotene Stellen (' + bad.length + ')'); };
  const de = sammle(); pruef('de', de); ok(de.some(x => x.l === 13) && de.some(x => x.l === 'M') && de.some(x => x.l === 'A'), 'Lagen, Muster und Zeilen dabei');
  await a.en(); const en = sammle(); pruef('en', en); eq(en.length, de.length, 'Englisch hat dieselben Bausteine');
  /* keine deutschen Reste in den englischen Bausteinen */
  const rest = en.filter(x => /\b(und|der|die|das|nicht|Woche|Einheit|Einheiten|deine|dein|du|ist|statt|fehlt|Std)\b/.test(x.t.replace(/^Dienstag, Einheit: /, ''))).map(x => x.t); eq(rest.slice(0, 5), [], 'deutsche Reste');
  a.noErrors();
});

test('F86 Coach aus: keine Karte und die bisherigen Sätze; mit Karte nennt der Kopf nur Zahlen', async () => {
  const kopf = a => rkTxt(a.w.document.querySelector('#app section.panel'));
  /* volle Woche */
  const a = await rkApp(2); rkHak(a, RK_ALLE); rkZu(a, 2); ok(rkSeite(a, 2), 'Karte da'); let k = kopf(a);
  /* Runde 2 (Design): mit Karte wiederholt der Kopf die Kachelzahlen nicht mehr als Satz; es bleibt höchstens ein Satz, der Neues sagt */
  ok(/4\/4\s*Einheiten/.test(k) && !/4 von 4 Einheiten/.test(k), 'Zahlen nur in den Kacheln: ' + k); ok(!/Lehrbuch|entsteht Form|stark|Tipp:|Woche in Folge/.test(k), 'Kopf ohne Wertung: ' + k);
  ok(/^Coach Caden/.test(rkTxt(rkSeite(a, 2))) && /Deine Woche/.test(rkTxt(rkSeite(a, 2))), 'Kartenkopf');
  a.$('S.coach = {...(S.coach || {}), on:false}; save()'); eq(rkSeite(a, 2), null, 'Coach aus: keine Karte'); k = kopf(a);
  ok(/Genau so entsteht Form|Eine Woche wie aus dem Lehrbuch/.test(k), 'alter Satz steht wieder: ' + k);
  a.$('S.coach = {...S.coach, on:true}; save()'); ok(rkSeite(a, 2), 'wieder an: Karte da'); a.noErrors();
  /* schwache Woche: Tipp-Satz nur ohne Karte */
  const b = await rkApp(2); rkHak(b, [2]); rkZu(b, 2); ok(rkSeite(b, 2)); k = kopf(b); ok(/1\/4\s*Einheiten/.test(k) && !/1 von 4 Einheiten/.test(k), k); ok(!/Tipp:|Weniger als geplant|jede Einheit zählt/.test(k), 'kein Urteil im Kopf: ' + k);
  b.$('S.coach = {...(S.coach || {}), on:false}; save()'); rkSeite(b, 2); k = kopf(b); ok(/Weniger als geplant, aber jede Einheit zählt für deine Form\./.test(k) && /Tipp: Leg dir für nächste Woche/.test(k), 'alte Sätze: ' + k); b.noErrors();
  /* Krankheitswoche und laufende Woche */
  const c = await rkApp(2); rkHak(c, [2, 3]); c.$("feelDay(1, 'sick')"); k = (rkSeite(c, 2), kopf(c)); ok(!/Du warst diese Woche|Gut, dass du pausiert hast|richtige Entscheidung/.test(k), 'krank, laufend: kein Satz, der Kachel oder Caden wiederholt: ' + k);
  const d = await rkApp(2); rkHak(d, [1]); rkSeite(d, 2); k = kopf(d); ok(/1\/4\s*Einheiten/.test(k) && !/Bisher 1 von 4/.test(k), 'laufend: ' + k); c.noErrors(); d.noErrors();
  /* ausgeschalteter Coach hält kein Muster als genannt fest */
  const e = await rkApp(2); e.$('S.coach = {...(S.coach || {}), on:false}; save()'); for (let w = 2; w <= 5; w++) { e.setNow(rkTag(w, 6)); e.page(null); rkHak(e, RK_ALLE); } rkZu(e, 5);
  ok(Object.values(e.$('S.p.rccW.w')).every(o => !o.m), 'Coach aus: kein Muster gespeichert'); ok(Object.keys(e.$('S.p.rccW.w')).length >= 4, 'Lage und Tagesstatus werden trotzdem festgehalten'); e.noErrors();
});

test('F86 Speicher: höchstens 12 Wochen, alter Stand ohne Feld und kaputtes Feld brechen nichts', async () => {
  const a = await rkApp(15); const W = Object.keys(a.$('S.p.rccW.w')).map(Number).sort((x, y) => x - y);
  ok(W.length <= 12, 'höchstens 12 Wochen: ' + W.length); eq(W[W.length - 1], 14, 'jüngste abgeschlossene Woche dabei'); ok(!W.includes(1) && !W.includes(2), 'älteste entfallen: ' + W); eq(a.$('S.p.rccW.s'), a.$('S.p.start'));
  ok(JSON.stringify(a.$('S.p.rccW')).length < 4000, 'Speicher bleibt klein: ' + JSON.stringify(a.$('S.p.rccW')).length + ' Zeichen'); ok(rkSeite(a, 14), 'Karte da'); ok(rkI(a, 3), 'ältere Woche außerhalb des Speichers: Karte aus der Bilanz'); a.noErrors();
  /* alter Stand ohne Feld: neu laden */
  const st = a.store(), K0 = Object.keys(st).find(k => { try { return JSON.parse(st[k]).p && JSON.parse(st[k]).plan; } catch (e) { return false; } }), o = JSON.parse(st[K0]); delete o.p.rccW;
  const b = await boot({now:rkTag(15, 6), store:{...st, [K0]:JSON.stringify(o)}}); b.page(null); ok(rkSeite(b, 14), 'ohne Feld: Karte da'); ok(rkI(b, 9) && rkI(b, 9).l >= 1, 'ältere Woche ohne Feld'); eq(b.$('elogRead().length'), 0, 'kein Eintrag im Fehlerprotokoll'); b.noErrors();
  /* kaputte Felder */
  for (const kaputt of ['"kaputt"', '42', '[]', '{}', '{"s":"2026-11-09","w":null}', '{"s":"2026-11-09","w":"x"}', '{"s":"2026-11-09","w":{"13":"x","14":null,"12":{"l":99,"d":"zz","m":{"k":"XX","y":"w"}},"11":{"l":9,"d":[[1]],"m":7},"10":{"d":null}}}', '{"s":"1999-01-01","w":{"14":{"l":1,"d":[]}}}']) {
    const c = await boot({now:rkTag(15, 6), store:{...st, [K0]:JSON.stringify({...o, p:{...o.p, rccW:JSON.parse(kaputt)}})}}); c.page(null);
    for (const w of [10, 11, 12, 13, 14, 15]) { const el = rkSeite(c, w), t = rkTxt(el); ok(el, `kaputt ${kaputt}: Karte Woche ${w}`); ok(/Nächster Schritt: \S/.test(t) && !/undefined|NaN|\bnull\b/.test(t), `${kaputt} Woche ${w}: ${t}`); }
    c.page(null); eq(c.$('elogRead().map(x => x.m)'), [], 'kaputt ' + kaputt + ': kein Eintrag im Fehlerprotokoll'); c.noErrors('kaputt ' + kaputt); }
});

test('F86 Speicher: gespeichertes Muster ohne Zahlen (beschädigter Eintrag) zeigt keinen Text mit „undefined“', async () => {
  const a = await rkApp(6), st = a.store(), K0 = Object.keys(st).find(k => { try { return JSON.parse(st[k]).p && JSON.parse(st[k]).plan; } catch (e) { return false; } }), o = JSON.parse(st[K0]);
  const bad = [];
  for (const k of ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'S1', 'S2', 'S3', 'S4']) { o.p.rccW.w[5] = {...o.p.rccW.w[5], m:{k, y:k[0] === 'B' ? 'w' : 's', f:0}};
    const c = await boot({now:rkTag(6, 6), store:{...st, [K0]:JSON.stringify(o)}}); c.page(null); const t = rkTxt(rkSeite(c, 5)); ok(/Nächster Schritt: \S/.test(t), k + ': Karte da'); if (/undefined|NaN|\bnull\b/.test(t)) bad.push(k + ': ' + (t.match(/[^.:]*(undefined|NaN|null)[^.]*\./) || [t])[0].trim()); c.noErrors(); }
  eq(bad, [], 'Karte mit Platzhalter');
});

test('F86 Speicher: Text einer abgeschlossenen Woche bleibt bei zweitem Öffnen, nach Neuladen und in späteren Wochen gleich', async () => {
  const {a} = await rkFall(5, x => { rkExe(x, 3, {hi:75, e:{verdict:'over', np:198}}); rkHak(x, [1, 2, 6]); }, (x, v) => { if (v >= 2) rkExe(x, 3, {hi:75, e:{verdict:'over', np:198}}); else rkHak(x, [3]); rkHak(x, [1, 2, 6]); });
  const t1 = rkTxt(rkSeite(a, 5)); a.page(null); eq(rkTxt(rkSeite(a, 5)), t1, 'zweites Öffnen'); ok(/Daran kannst du arbeiten:/.test(t1) && /Donnerstag, /.test(t1), 'mit Zeile und Muster: ' + t1);
  a.setNow(rkTag(6, 3)); a.page(null); eq(rkTxt(rkSeite(a, 5)), t1, 'drei Tage später'); const I1 = rkI(a, 5); a.noErrors();
  await a.tick(30); const b = await boot({now:rkTag(6, 3), store:a.store()}); b.page(null); eq(rkTxt(rkSeite(b, 5)), t1, 'nach Neuladen');
  /* Lage, Urteil und Muster bleiben auch, wenn die Tagesdaten der Woche nicht mehr da sind */
  b.page(null); rkHak(b, RK_ALLE); rkZu(b, 6); rkZu(b, 7); const I2 = rkI(b, 5); eq([I2.l, I2.s[0], I2.m], [I1.l, I1.s[0], I1.m], 'zwei Wochen später'); b.noErrors();
  /* Urteil mit Tagesbezug (Lage 9) bleibt ebenfalls stehen */
  const c = await rkApp(3, (x, v) => rkHak(x, v === 2 ? [2, 3, 6] : RK_ALLE)); const L1 = rkI(c, 2); eq(L1.l, 9); rkHak(c, RK_ALLE); rkZu(c, 3); rkZu(c, 4); const L2 = rkI(c, 2); eq([L2.l, L2.s[0]], [9, L1.s[0]], 'Lage 9 nach zwei Wochen (der zweite Satz folgt dem Ton des Coachs am Tag des Öffnens)'); c.noErrors();
});

test('F86 Sicherung: Datei enthält S.p.rccW, Wiederherstellen zeigt dieselbe Karte, alte Sicherung ohne das Feld lädt', async () => {
  const a = await rkApp(6, x => rkHak(x, [1, 2, 6])); const t1 = rkTxt(rkSeite(a, 5)); ok(/Der Donnerstag fiel in 4 der letzten 4 Wochen aus\./.test(t1), t1);
  await a.w.exportPlans(); const o = JSON.parse(await a.$('__downloads[0].blob').text());
  eq(o.state.p.rccW, JSON.parse(JSON.stringify(a.$('S.p.rccW'))), 'Feld in der Sicherung'); eq(o.state.p.rccW.w[5].m.k, 'B6'); ok(Array.isArray(o.state.p.rccW.w[5].d), 'Tagesstatus dabei');
  const wieder = async oo => { const z = await boot({now:rkTag(6, 6)}); const p = z.w.bkParse(JSON.stringify(oo)); z.w.bkWriteRaw({state:JSON.stringify(p.state), lib:JSON.stringify(p.lib), side:p.side || {}}); const n = await boot({now:rkTag(6, 6), store:z.store()}); n.page(null); return n; };
  const b = await wieder(o); eq(rkTxt(rkSeite(b, 5)), t1, 'nach dem Wiederherstellen dieselbe Karte'); eq(b.$('S.p.rccW.w[5].m.k'), 'B6'); b.noErrors();
  /* alte Sicherungsdatei: Feld fehlt überall */
  const alt = JSON.parse(JSON.stringify(o)); delete alt.state.p.rccW; Object.values((alt.lib || {}).plans || {}).forEach(e => { if (e.snap && e.snap.p) delete e.snap.p.rccW; }); (alt.plans || []).forEach(e => { if (e.snap && e.snap.p) delete e.snap.p.rccW; });
  const c = await wieder(alt); const el = rkSeite(c, 5); ok(el, 'alte Sicherung: Karte da'); ok(/Nächster Schritt: \S/.test(rkTxt(el)), rkTxt(el)); eq(c.$('elogRead().length'), 0); c.noErrors(); a.noErrors();
});

test('F86 Hinweis „Wusstest du schon?“ springt zur Karte; Seite bei 375 pt ohne Überlauf, hell und dunkel, Deutsch und Englisch', async () => {
  const a = await rkApp(3, null); rkExe(a, 1, {...RK_SST, n:'Sweet Spot 3×12 Kraftausdauer', e:{iv:rkIn(262, 250, 236)}}); rkExe(a, 3, {hi:75, e:{verdict:'over', np:198}}); rkHak(a, [2, 6]); rkZu(a, 3);
  ok(a.$("DYK.some(x => x[0] === 'rccwoche' && /rccDyk\\(\\)/.test(x[3]) && x[1] && x[2])"), 'Hinweis mit Knopf'); ok(a.$("typeof DYK_FN.rccDyk === 'function'"), 'Knopf ohne eval aufrufbar');
  a.page(null); a.$('DYK_FN.rccDyk()'); await a.tick(200); eq(a.$('pg'), 'rc-w'); eq(a.$('rcSel.w'), 3, 'letzte abgeschlossene Woche');
  const el = a.w.document.getElementById('fx-rcc'); ok(el, 'Karte auf der Seite'); ok(el.classList.contains('dyk-hit'), 'Karte hervorgehoben');
  ok(a.$("typeof WN_DATA === 'object' && Object.values(WN_DATA).some(L => L.some(x => /Caden/.test(x.de) && /Caden/.test(x.en)))"), 'Eintrag in den Neuigkeiten, DE und EN');
  const passt = was => { const D = a.w.document, W = D.documentElement.clientWidth; ok(W <= 375, 'Breite 375: ' + W); ok(D.documentElement.scrollWidth <= W, was + ': Seite nicht verschiebbar (' + D.documentElement.scrollWidth + ')');
    const c = D.getElementById('fx-rcc'), r = c.getBoundingClientRect(); ok(r.left >= 0 && r.right <= W + .5, was + ': Karte im Bild'); c.querySelectorAll('p, li, span, b').forEach(e => { const q = e.getBoundingClientRect(); ok(q.right <= r.right + .5 && q.left >= r.left - .5, was + ': Text ragt hinaus: ' + e.textContent.slice(0, 40)); }); };
  a.f.style.width = '375px'; a.f.parentNode.style.width = '375px'; try {
    await a.tick(60); rkSeite(a, 3); passt('hell'); eq(rkI(a, 3).z.length, 2, 'zwei Zeilen im Bild');
    a.$("document.documentElement.classList.add('dark')"); rkSeite(a, 3); passt('dunkel'); a.$("document.documentElement.classList.remove('dark')");
    await a.en(); rkSeite(a, 3); await a.tick(30); passt('englisch');
  } finally { a.f.style.width = ''; a.f.parentNode.style.width = ''; }
  a.noErrors();
});
