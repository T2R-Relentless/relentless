/* ---------- F91: Zwift-Rennen im Trainingsplan ----------
   Strategie: claude/plan-zwift-rennen-2027-01-01.md. Ein Zwift-Rennen ist ein Eintrag in p.subs mit kind:'zw', prio:'C',
   min (Dauer des Rennteils in Min.) und zf (Rennform, ZWR_FORM). Eine Serie („Jede Woche“) steht in p.zwSer
   [{id, wd, min, zf, from, to}] und ist zusätzlich als einzelne Einträge mit ser:<id> ausgeschrieben; Listen fassen sie zusammen.
   Weitere Felder: Eintrag aus:1 (ausgelassen), p.zwOk {Datum:1} („Trotzdem fahren“), p.zwSerH (Woche des Serien-Hinweises).
   Ältere Pläne und Sicherungen ohne diese Felder laden und rechnen unverändert (zwrApply gibt die Woche dann unberührt zurück).
   Regeln (zwrApply, nach applySubs und vor placeTest in genWeekCore; zwrLast danach):
   - Das Rennen ersetzt eine harte Einheit, es kommt nie dazu. Reihenfolge: harte Einheit am Renntag, sonst eine im Abstand zu einem Rennen
     (sie würde ohnehin locker), sonst nach Rennform (Kriterium/Punkterennen und Mannschaftszeitfahren VO2max, Bergrennen/Zeitfahren Schwelle,
     sonst Sweet Spot), sonst die nächste. Die ersetzte Einheit wird Grundlage Z2 (höchstens 75 Min.); war der Renntag frei, wird sie Ruhetag.
   - Abstand: Eine weitere harte Einheit direkt vor oder nach einem Renntag (gapOf: zwei Tage) weicht auf einen passenden Tag derselben Woche
     aus (zwrZiel, nie auf den Tag vor einem Long Ride), sonst wird sie Grundlage Z2 und die Renneinheit nennt „Rennen statt zwei harter Einheiten“.
   - Belastung (zwrLast): über 110 % der Woche ohne Rennen wird Grundlage bis 45 Min. gekürzt, sonst Abraten-Grund „last“. Hat die Woche mit
     Rennen mehr harte Tage (harte Einheit, Fitness-Check, Rennen) als ohne, gilt der Grund „mehr“, unterschreitet sie nur mit Rennen die
     Ruhetage (rdMinOf, mindestens einer), der Grund „ruhe“.
   - Nie ersetzt oder gekürzt: Long Ride, Rekom, Pendeln, Fitness-Check, Eventtag. Kein Tapering. Der Fitness-Check weicht einem eingeplanten
     Rennen aus (placeTest, zwrNah). Long Ride am Tag nach dem Rennen: ohne hartes Finale, höchstens 75 % FTP.
   - Nicht eingeplant (Woche unverändert): an Urlaubs- und Reisetagen (zwrFern), am Long-Ride-Tag und an den beiden Tagen eines Wochenend-Blocks
     (zwrLang), solange nicht „Rennen fahren“ gewählt ist (p.zwOk). Der Long Ride bleibt Standard, der Hinweis bietet „Long Ride behalten“ und
     „Rennen fahren“. Ein Rennen von Montag bis Freitag lässt den Wochenend-Block stehen (blkWeek).
   - Laufende Woche (zwrFx, zwrJetzt): Heute, Vergangenes und Erledigtes ändert sich nie. Das Rennen ersetzt dann eine kommende harte Einheit;
     gibt es keine, kommt es dazu (Grund „mehr“). Steht am Tag vor dem Rennen eine harte Einheit, die bleibt, gilt der Grund „vor“.
   - Abraten statt sperren (zwrGrund): krank, letzte 6 Tage vor einem A-Event, Tapering, Erholungswoche, Wiedereinstieg, Woche ohne harte
     Einheit, harter Vortag, mehr harte Tage, Ruhetag weniger, Long-Ride-Tag, zweites Rennen der Woche, Belastung, 8 Rennwochen in Folge.
     „Rennen auslassen“ stellt die Woche wie ohne Rennen her, „Trotzdem fahren“ holt ein nach „krank“ locker gestelltes Rennen zurück (zwrUm).
   - Laufender Plan: Hinzufügen und Entfernen nur über den Vorschlag mit Wochenvergleich und Rückgängig (zwrProp, evSnap). */
Object.assign(IC_P, {zwr:'<circle cx="12" cy="9.5" r="6"/><path d="M12 9.5L7.5 20M12 9.5L16.5 20M5 20h14"/>'});
/* Rennform: Name, ersetzter Reiz (Fachregel „Ersatz“) */
const ZWR_FORM = {krit:['Kriterium / Punkterennen', 'vo2'], berg:['Bergrennen / Zeitfahren', 'thr'], mzf:['Mannschaftszeitfahren', 'vo2']};
const ZWR_STIM = {vo2:'VO2max-Einheit', thr:'Schwellen-Einheit', sst:'Sweet-Spot-Einheit'};
const ZWR_SERIE = 8; /* Rennwochen in Folge bis zum Hinweis */
const ZWR_WU = 15, ZWR_CD = 10, ZWR_MIN = [15, 90];
const ZWR_WT = ['montags', 'dienstags', 'mittwochs', 'donnerstags', 'freitags', 'samstags', 'sonntags'];
const zwrIs = s => !!s && s.kind === 'zw';
const zwrMin = v => Math.max(ZWR_MIN[0], Math.min(ZWR_MIN[1], Math.round(Number(v) || 40)));
/* Fachregel „Belastung“: Rennteil IF 1,00 bis 30 Min., 0,97 bei 40, 0,93 ab 60 (dazwischen linear) */
function zwrIf(min){ return min <= 30 ? 1 : min <= 40 ? 1 - .03 * (min - 30) / 10 : min <= 60 ? .97 - .04 * (min - 40) / 20 : .93; }
/* Renneinheit: Einfahren + Rennen + Ausfahren. s: {id?, min, zf}, ers: {st, d} = ersetzte harte Einheit (Reiz, Wochentag), lr: am Renntag stand der
   Long Ride („Rennen fahren“), ohne: die Woche hat keine harte Einheit, das Rennen kommt obendrauf */
function zwrSession(s, ers, lr, ohne){
  const min = zwrMin(s.min), f = Math.round(zwrIf(min) * 100), zf = ZWR_FORM[s.zf] ? s.zf : 'krit';
  return {...D('race', 'Zwift-Rennen', ZWR_WU + min + ZWR_CD, f - 5, f + 5, '85–100 U/min', `${ZWR_WU} Min. einfahren, ${min} Min. Rennen, ${ZWR_CD} Min. ausfahren.`, 'Ventilator an, Flasche bereit.'),
    ...(s.id ? {sub:s.id} : {}), subPrio:'C', zw:{min, zf, ...(ers ? {ers} : {}), ...(lr ? {lr:1} : {}), ...(ohne ? {ohne:1} : {})}};
}
/* Abschnitte für Grafik (wkBlocks) und Belastung (tssSegs): [Minuten, % FTP, Art] */
const zwrSegs = x => { const f = zwrIf(x.zw.min) * 100, r = Math.max(0, x.m - ZWR_WU - x.zw.min); return [[Math.min(ZWR_WU, x.m), 60, 'wu'], [Math.min(x.zw.min, Math.max(0, x.m - ZWR_WU)), f, 'race'], [r, 55, 'cd']].filter(q => q[0] > 0); };
/* Zeilen unter dem Namen der Einheit: welche harte Einheit das Rennen ersetzt (ohne Wochentag, wenn sie am Renntag stand, e.hier; gar nicht,
   wenn die Woche trotzdem einen harten Tag mehr hat, z.mehr), ob eine zweite entfällt, ob der Long Ride entfällt */
function zwrErsTxt(x){ const z = x && x.zw; if (!z) return ''; const e = z.ers;
  return [e && !z.mehr && ZWR_STIM[e.st] && DAYS[e.d] ? (e.hier ? `Ersetzt deine ${ZWR_STIM[e.st]}.` : `Ersetzt deine ${ZWR_STIM[e.st]} am ${DAYS[e.d]}.`) : '', z.zwei ? 'Diese Woche: Rennen statt zwei harter Einheiten.' : '', z.lr ? 'Der Long Ride entfällt diese Woche.' : ''].filter(Boolean).join(' '); }
/* Serie ausschreiben: alle Renntage (Wochentag wd, 0 = Montag) von from bis to */
function zwrSerDates(wd, from, to){ const out = []; let d = addD(from, ((wd - (new Date(from + 'T12:00:00').getDay() + 6) % 7) + 7) % 7); for (let n = 0; d <= to && n < 60; n++, d = addD(d, 7)) out.push(d); return out; }

/* ----- Regeln im Generator ----- */
const zwrEnde = p => p && p.goal === 'event' && p.eventDate ? p.eventDate : p && p.endDate ? addD(p.endDate, 1) : '9999'; /* ohne Event-Ziel: bis zum letzten Plantag */
/* Rennen, die im Plan zählen (nicht ausgelassen, vor dem Saisonhöhepunkt) */
const zwrAkt = p => ((p && p.subs) || []).filter(s => zwrIs(s) && s.date && !s.aus && s.date < zwrEnde(p));
/* Events ohne Zwift-Rennen: für Saisonlisten, Prognosen und Caden (dort sind nur Straßenevents gemeint) */
const zwrOhne = p => ((p && p.subs) || []).filter(s => !zwrIs(s));
/* Renntag (Straßenevent oder nicht ausgelassenes Zwift-Rennen) am Datum ds: für Caden und die Garmin-Werte */
const zwrEvTag = (p, ds) => zwrOhne(p).some(s => s && s.date === ds) || zwrAkt(p).some(s => s.date === ds);
/* Serien ohne Einträge entfernen (Einträge können beim Wechsel des Saisonhöhepunkts wegfallen) */
function zwrSerPutz(p){ if (!p || !Array.isArray(p.zwSer)) return; p.zwSer = p.zwSer.filter(z => z && (p.subs || []).some(s => s.ser === z.id)); if (!p.zwSer.length) delete p.zwSer; }
const zwrGap = p => gapOf(p) ? 2 : 1;
const zwrWo = (p, ds) => Math.floor(absDay(p, ds) / 7) + 1;
/* Urlaubs- oder Reisetag: Dort plant die App kein Rennen ein, die Woche bleibt, wie sie ist */
function zwrFern(p, ds){ try { return vacOn(p, ds) || rzPlanTrips().some(t => ds >= rzDep(t) && ds <= rzRet(t)); } catch (e) { elog(e); return false; } }
/* Steht das Rennen s einer Nachbarwoche im Plan? Nicht an Urlaubs- und Reisetagen, nicht an einem festen Tag (Event) und am Long-Ride-Tag nur
   mit „Rennen fahren“ (p.zwOk). Die Nachbarwoche wird dafür ohne Zwift-Rennen erzeugt (zwrTief verhindert die Schleife). */
let zwrTief = 0;
/* Long Ride oder einer der beiden Tage eines Wochenend-Blocks: Dort steht ein Rennen erst nach „Rennen fahren“ im Plan */
const zwrLang = x => !!x && x.m > 0 && (x.t === 'long' || /^Wochenend-Block/.test(x.n || ''));
/* K1, laufende Woche: Tage, die sich nicht mehr ändern (zwrFx = {w, t}, gesetzt nur in zwrJetzt). vorbei: vor heute, erledigt oder gefahren;
   fest: zusätzlich heute. Ohne zwrFx (alle anderen Wochen, alle Rechnungen über den ganzen Plan) ist kein Tag fest.
   zwrJetzt(fn, p, immer) setzt zwrFx nur, wenn in der laufenden Woche ein Rennen von p wirklich neu dazukommt (zwrKommt). Steht jedes Rennen
   schon als Einheit in S.plan, rechnet der Generator die Woche wie am Montag (sonst gälte die längst ersetzte Einheit von heute oder davor
   als „bleibt“ und die Woche würde bei jeder fremden Änderung umgebaut). immer: zwrFx in jedem Fall setzen (Vergleich in zwrUm). */
let zwrFx = null;
const zwrVorbei = (w, j) => !!zwrFx && zwrFx.w === w && (j < zwrFx.t || !!(S.done && S.done[j]) || !!(S.actual && S.actual[j]));
/* Kommt in der laufenden Woche ein Rennen von p neu dazu? Ein aktives Rennen ab heute, von dem in S.plan nichts steht: keine Renneinheit und
   keine seinetwegen ersetzte oder verlegte Einheit (zwE, zwM; nach „krank“ fehlt nur die Renneinheit). Nicht gemeint sind Rennen, die ohnehin
   nicht eingeplant werden (Urlaub, Reise, fester Tag wie der eines Straßenevents, Long-Ride-Tag ohne „Rennen fahren“). */
function zwrKommt(p){ if (!p || !p.start || !S.plan) return false; const t = todayIdx(), a0 = (S.wk - 1) * 7, ok = p.zwOk || {};
  return zwrAkt(p).some(s => { const i = absDay(p, s.date) - a0; return i >= t && i <= 6 && !S.plan.some(x => x && ((x.zw && x.sub === s.id) || x.zwE === s.id || x.zwM === s.id)) && !zwrFern(p, s.date) && !zwrFest(S.plan[i]) && !(zwrLang(S.plan[i]) && !ok[s.date]); }); }
/* Steht die laufende Rennwoche fest? In S.plan steht mindestens ein eingeplantes Rennen (Renneinheit oder eine seinetwegen ersetzte oder
   verlegte Einheit), jedes davon ist in p weiter aktiv mit derselben Dauer und Rennform, und es kommt keines neu dazu (zwrKommt). Der Tag eines
   Rennens lässt sich nicht ändern (nur entfernen und neu eintragen); eine von Hand verlegte Renneinheit zählt deshalb als unverändert. */
function zwrSteht(p){
  try { if (!p || !p.start || !S.plan || zwrKommt(p)) return false; const L = zwrAkt(p), M = new Set();
    for (const x of S.plan) { if (!x) continue; if (x.zwE) M.add(x.zwE); if (x.zwM) M.add(x.zwM);
      if (x.zw && x.sub) { const s = L.find(q => q.id === x.sub); if (!s || zwrMin(s.min) !== x.zw.min || (ZWR_FORM[s.zf] ? s.zf : 'krit') !== x.zw.zf) return false; M.add(x.sub); } }
    return M.size > 0 && [...M].every(id => L.some(q => q.id === id)); } catch (e) { elog(e); return false; }
}
/* Laufende Woche, wie sie mit dem Plan p1 dasteht (evReplan, evWeekDiff); p0: Plan davor. Steht die Rennwoche fest (zwrSteht), bleibt jeder Tag
   so, wie er in S.plan steht: Die Woche wurde mit dem damaligen Heute eingeplant, eine Rechnung wie am Montag würde sie umbauen. Neu gerechnet
   werden nur die Tage, an denen die Änderung von p0 zu p1 selbst etwas verlangt (der Generator liefert für p0 und p1 Verschiedenes, z. B. ein
   Straßenevent in dieser Woche). In allen anderen Fällen wie bisher: Generator, mit festem Heute, wenn ein Rennen neu dazukommt (zwrJetzt). */
function zwrWoche(p1, p0){
  const nw = zwrJetzt(() => genWeek(p1, S.wk), p1); if (!zwrSteht(p1)) return nw;
  let g0 = null, g1 = null; if (p0 && p0 !== p1) { try { g0 = genWeek({...p0}, S.wk); g1 = genWeek({...p1}, S.wk); } catch (e) { elog(e); g0 = g1 = null; } }
  return nw.map((y, i) => g0 && g1 && JSON.stringify(g0[i]) !== JSON.stringify(g1[i]) ? y : S.plan[i] || y);
}
function zwrJetzt(fn, p, immer){ const v = zwrFx; try { zwrFx = S.p && S.plan && hasStarted(S.p) && (immer || zwrKommt(p || S.p)) ? {w:S.wk, t:todayIdx()} : null; } catch (e) { elog(e); zwrFx = null; } try { return fn(); } finally { zwrFx = v; } }
const zwrFest = x => !x || x.t === 'test' || !!x.sub || !!x.subPre || /^Eventtag|^Erholung nach dem Event|^Aktivierung|^Deine Zieltour/.test(x.n || '');
function zwrImPlan(p, s, base){
  if (zwrFern(p, s.date)) return false; if (zwrTief) return true;
  zwrTief++; try { const a = absDay(p, s.date), x = genWeekCore({...p, subs:zwrOhne(p)}, Math.floor(a / 7) + 1, base)[((a % 7) + 7) % 7]; return !zwrFest(x) && !(zwrLang(x) && !(p.zwOk || {})[s.date]); } catch (e) { elog(e); return true; } finally { zwrTief--; }
}
/* Tag j der Woche w liegt am Renntag oder im Abstand dazu (für den Fitness-Check, placeTest). Es zählen nur Rennen, die im Plan stehen (N1):
   in dieser Woche die Renneinheiten in res, in den Nachbarwochen zwrImPlan. */
function zwrNah(p, w, j, res, p0, base){ const L = zwrAkt(p); if (!L.length || !p.start) return false; const a0 = (w - 1) * 7, g = zwrGap(p);
  return L.some(s => { const k = absDay(p, s.date) - a0; if (Math.abs(k - j) > g) return false; return k >= 0 && k < 7 ? !!(res && res[k] && res[k].zw && res[k].sub === s.id) : zwrImPlan(p0 || p, s, base); }); }
/* res: Woche nach applySubs, p: Plan mit den Tagen dieser Woche (avail), p0: Plan wie gespeichert, base: ohne Tagessperren (genWeekCore),
   ohne: liefert dieselbe Woche fertig ohne Zwift-Rennen (für die Tage eines Wochenend-Blocks, der erst nach zwrApply entsteht) */
function zwrApply(res, p, w, p0, base, ohne){
  const L = zwrAkt(p); if (!L.length || !p.start || zwrTief) return res; p0 = p0 || p;
  const a0 = (w - 1) * 7, g = zwrGap(p), ok = p.zwOk || {}, fest = zwrFest, inW = q => q.a >= a0 && q.a < a0 + 7;
  let blk = false; try { blk = blkWeeks(p0).includes(w); } catch (e) { elog(e); }
  /* N5: Samstag und Sonntag eines Wochenend-Blocks gelten wie der Long-Ride-Tag */
  const blkTag = j => { if (!blk || j < 5 || typeof ohne !== 'function') return false; try { return zwrLang(ohne()[j]); } catch (e) { elog(e); return false; } };
  const A = L.map(s => ({s, a:absDay(p, s.date)})).filter(q => q.a >= a0 - g && q.a < a0 + 7 + g)
    .filter(q => { if (!inW(q)) return zwrImPlan(p0, q.s, base); const x = res[q.a - a0]; return !zwrFern(p0, q.s.date) && !fest(x) && !((zwrLang(x) || blkTag(q.a - a0)) && !ok[q.s.date]); /* B3: Long Ride bleibt, bis „Rennen fahren“ gewählt ist */ });
  if (!A.length) return res;
  const hart = x => !!x && x.m > 0 && HARD.includes(x.t) && !fest(x), I = [0, 1, 2, 3, 4, 5, 6], hart0 = res.some(hart);
  const ab = j => Math.min(...A.map(q => Math.abs(a0 + j - q.a))), wt = q => ((q.a % 7) + 7) % 7;
  /* K1: In der laufenden Woche bleiben heute, Vergangenes und Erledigtes stehen. Für ein kommendes Rennen zählt eine harte Einheit dort nicht als Ersatz. */
  const vorbei = j => zwrVorbei(w, j), fx = j => vorbei(j) || (!!zwrFx && zwrFx.w === w && j === zwrFx.t);
  const locker = (x, j, r, id) => { const u = x.unsplit || x, y = {...D('base', 'Grundlage Z2', Math.min(75, u.m || 75), 56, 72, '90 U/min', 'Locker in Zone 2, keine Intensität.', `Locker, weil am ${DAYS[r]} dein Zwift-Rennen ist.`), zwE:id};
    if (!x.parts) return y; try { return {...splitComDay(p, y, j), zwE:id}; } catch (e) { elog(e); return y; } };
  const out = res.slice();
  A.filter(inW).sort((x, y) => x.a - y.a).forEach(({s, a}) => {
    const r = a - a0, x = out[r];
    /* Ersatz: (1) harte Einheit am Renntag, (2) harte Einheit im Abstand zu einem Rennen (sie würde ohnehin locker), (3) nach Rennform, (4) die nächste */
    let e = -1;
    if (hart(x)) e = r;
    else { const H = I.filter(j => j !== r && hart(out[j]) && (vorbei(r) || !fx(j))), nah = C => C.slice().sort((i, j) => Math.abs(i - r) - Math.abs(j - r) || i - j)[0];
      const st = (ZWR_FORM[s.zf] || ZWR_FORM.krit)[1], T = st === 'thr' ? [['thr'], ['sst']] : [[st]], form = C => [...T.map(q => nah(C.filter(j => q.includes(out[j].t)))), nah(C)].find(j => j != null);
      const N = H.filter(j => ab(j) <= g), k = N.length ? form(N) : form(H); if (k != null) e = k; }
    const ers = e >= 0 ? {st:out[e].t, d:e, ...(e === r ? {hier:1} : {})} : null;
    /* W1: War der Renntag frei, wird der Tag der ersetzten Einheit Ruhetag (Fahrtage und Ruhetage bleiben gleich); ein Pendeltag bleibt locker */
    if (e >= 0 && e !== r) out[e] = !(x.m > 0) && !out[e].parts ? {...REST, tip:`Ruhetag, weil am ${DAYS[r]} dein Zwift-Rennen ist.`, zwE:s.id} : locker(out[e], e, r, s.id);
    out[r] = zwrSession(s, ers, x.t === 'long' && x.m > 0, !hart0);
  });
  /* Abstand: keine harte Einheit direkt vor oder nach einem Renntag (auch über die Wochengrenze). Zuerst auf einen passenden Tag derselben
     Woche tauschen (zwrZiel), sonst Grundlage Z2 und die Zeile „Rennen statt zwei harter Einheiten“ an der Renneinheit. */
  I.forEach(j => { const x = out[j]; if (!hart(x)) return;
    const d = A.map(q => ({q, n:a0 + j - q.a})).filter(z => z.n !== 0 && Math.abs(z.n) <= g).sort((u, v) => Math.abs(u.n) - Math.abs(v.n))[0]; if (!d) return;
    const r = wt(d.q), k = inW(d.q) ? d.q.a - a0 : -1, zk = o => { if (k >= 0 && out[k] && out[k].zw) out[k] = {...out[k], zw:{...out[k].zw, ...o}}; };
    /* K1: Die harte Einheit steht an einem Tag, der sich nicht mehr ändert (heute, gefahren). Direkt vor dem Rennen: Abraten-Grund „vor“ */
    if (fx(j) && !(k >= 0 && vorbei(k))) { if (d.n === -1) zk({vor:1}); return; }
    const c = zwrZiel(out, p, j, ab, g, blk, fx);
    if (c >= 0) { const y = out[c]; out[c] = {...x, zwM:d.q.s.id, zwV:j, tip:(x.tip ? x.tip + ' ' : '') + `Vom ${DAYS[j]} verlegt, weil am ${DAYS[r]} dein Zwift-Rennen ist.`}; out[j] = y.m > 0 ? {...y, zwM:d.q.s.id} : y; return; }
    out[j] = locker(x, j, r, d.q.s.id); zk({zwei:1});
  });
  /* W4: Long Ride am Tag nach dem Rennen höchstens 75 % FTP; entfällt das harte Finale, heißt er nur noch „Long Ride“. Die Dauer bleibt. */
  return out.map((x, j) => { if (!x || !x.m || x.zw || x.t !== 'long' || fest(x) || !A.some(q => a0 + j - q.a === 1) || !(x.fin || x.hi > 75)) return x;
    const y = {...x, hi:Math.min(75, x.hi), zwL:1, tip:'Nach dem Rennen gestern ohne hartes Finale fahren.'}; if (x.fin) { delete y.fin; y.n = 'Long Ride'; y.st = 'Konstant locker in Zone 2, das harte Finale entfällt heute.'; } return y; });
}
/* W2, Stufe b: Tag derselben Woche, auf den die harte Einheit von Tag j ausweichen kann, sonst -1. Der Tag ist verfügbar, ein Ruhetag oder
   Grundlage, kein Long Ride, Test oder Pendeltag, lang genug, weiter als der Abstand g von jedem Rennen und nicht im Abstand g zu einer anderen
   harten Einheit, einem Test oder Event. Nie der Tag direkt vor einem Long Ride (N3; blk: in der Woche eines Wochenend-Blocks der Freitag)
   und nie ein Tag, der sich in der laufenden Woche nicht mehr ändert (fx). Bei mehreren der nächste Tag. */
function zwrZiel(out, p, j, ab, g, blk, fx){
  const x = out[j], schwer = y => !!y && y.m > 0 && (HARD.includes(y.t) || y.t === 'test' || y.t === 'race'), com = c => !!(p.commute && p.commute[c]);
  const vorLong = c => !!(out[c + 1] && out[c + 1].t === 'long' && out[c + 1].m > 0) || (!!blk && c === 4);
  const C = [0, 1, 2, 3, 4, 5, 6].filter(c => { const y = out[c]; if (c === j || vorLong(c) || (fx && fx(c)) || !y || !p.avail || !p.avail[c] || com(c) || com(j) || x.parts || y.parts || y.vac || y.zwE || y.zwM) return false;
    if (!(!y.m || (y.t === 'base' && !zwrFest(y) && !/^Wochenend-Block/.test(y.n || '')))) return false;
    if (capOf(p, c) < x.m || (y.m > 0 && capOf(p, j) < y.m) || ab(c) <= g) return false;
    return !out.some((z, k) => k !== j && k !== c && Math.abs(k - c) <= g && schwer(z)); });
  return C.length ? C.sort((a, b) => Math.abs(a - j) - Math.abs(b - j) || a - b)[0] : -1;
}
/* W3: Belastet die Woche mit Rennen mehr als 110 % der Woche ohne Rennen (ohne: dieselbe Woche ohne Zwift-Rennen, nach placeTest), wird Grundlage
   in 15-Min.-Schritten bis 45 Min. gekürzt, zuerst am Tag nach dem Rennen; nie Long Ride, Pendeln, Rekom. Reicht das nicht, trägt die Renneinheit
   das Kennzeichen zw.last (Abraten-Grund „last“).
   N2: Hat die Woche mit Rennen mehr harte Tage (harte Einheit, Fitness-Check, Rennen) als ohne und die ohne mindestens einen, trägt die
   Renneinheit zw.mehr (2: mit Fitness-Check zwei statt einem). N6: Bleiben nur mit Rennen weniger Ruhetage als max(1, rdMinOf), trägt sie zw.ruhe.
   Entfällt der Fitness-Check der Woche wegen der Rennen, trägt das letzte Rennen zw.kt. Gekennzeichnet wird das Rennen, das keine harte Einheit
   ersetzt, sonst das letzte der Woche. Der Fitness-Check selbst bleibt, wo er ist. */
function zwrLast(out, ohne, p, w){
  if (!Array.isArray(out) || !Array.isArray(ohne) || !out.some(x => x && x.zw && x.sub)) return out;
  const T = a => a.reduce((q, x) => q + (x && x.m ? tss(x) : 0), 0), T0 = T(ohne) * 1.1; let R = out.slice();
  if (T0 > 0 && T(R) > T0) { const over = () => T(R) > T0, nach = j => j > 0 && R[j - 1] && R[j - 1].zw ? 0 : 1;
    [0, 1, 2, 3, 4, 5, 6].filter(j => R[j] && R[j].t === 'base' && !R[j].parts && !(zwrVorbei(w, j) || (zwrFx && zwrFx.w === w && j === zwrFx.t)) /* K1: heute, Vergangenes und Erledigtes wird nicht gekürzt */ && !zwrFest(R[j]) && !/^Wochenend-Block/.test(R[j].n || '')).sort((a, b) => nach(a) - nach(b) || R[b].m - R[a].m || a - b)
      .forEach(j => { while (over() && R[j].m - 15 >= 45) R[j] = {...R[j], m:R[j].m - 15, cut:1, zwK:1}; if (R[j].zwK && !R[j].zwKt) R[j] = {...R[j], zwKt:1, tip:(R[j].tip ? R[j].tip + ' ' : '') + 'Gekürzt, weil das Zwift-Rennen die Woche härter macht.'}; });
    if (over()) R = R.map(x => x && x.zw && x.sub ? {...x, zw:{...x.zw, last:1}} : x); }
  const test = x => !!x && x.m > 0 && x.t === 'test', hN = a => a.filter(x => !!x && x.m > 0 && (HARD.includes(x.t) || x.t === 'test' || !!x.zw)).length, frei = a => a.filter(x => !(x && x.m > 0)).length;
  let rd = 1; try { rd = Math.max(1, rdMinOf(p, w)); } catch (e) { elog(e); }
  const h0 = hN(ohne), h1 = hN(R), mehr = h0 >= 1 && h1 > h0, ruhe = frei(R) < rd && frei(ohne) >= rd, kt = ohne.some(test) && !R.some(test);
  if (!mehr && !ruhe && !kt) return R;
  const Z = [0, 1, 2, 3, 4, 5, 6].filter(j => R[j] && R[j].zw && R[j].sub), frei0 = Z.filter(j => !R[j].zw.ers), k = frei0.length ? frei0[frei0.length - 1] : Z[Z.length - 1], set = (j, o) => { R[j] = {...R[j], zw:{...R[j].zw, ...o}}; };
  if (mehr) set(k, {mehr:R.some(test) && h0 === 1 && h1 === 2 ? 2 : 1}); if (ruhe) set(k, {ruhe:1}); if (kt) set(Z[Z.length - 1], {kt:1});
  return R;
}

/* ----- Eingabe: „Weitere Events der Saison“ (subsUi, 08-zwischenevents.js, Entwurf S.d) und laufender Plan (zwrNeu) ----- */
let zwrNeu = null, zwrProp = null, zwrMsg = '';
function zwrArt(v){ subForm.kind = v === 'zw' ? 'zw' : ''; subMsg = ''; render(); }
function zwrF(k, v){ subForm[k] = v; render(); }
function zwrFormUi(f, neu){
  const ser = f.zrep === 'week', zf = ZWR_FORM[f.zf] ? f.zf : 'krit', wd = f.zwd == null ? 1 : +f.zwd;
  const st = (k, v) => neu ? `zwrNeuSet('${k}',${v})` : `subSet('${k}',${v})`, sr = (k, v) => neu ? `zwrNeuSet('${k}','${v}',1)` : `zwrF('${k}','${v}')`;
  const dauer = field('Dauer (Min.)', `<input type="number" inputmode="numeric" min="${ZWR_MIN[0]}" max="${ZWR_MIN[1]}" class="inp" style="min-height:44px"${neu ? ' id="zwrMinI"' : ''} placeholder="40" value="${esc(f.zmin || '')}" oninput="${st('zmin', 'this.value')}">`);
  return `<div><p class="mb-1.5 text-sm" style="color:var(--mute)">Rennform</p><div class="flex flex-wrap gap-2" role="group" aria-label="Rennform">${Object.keys(ZWR_FORM).map(k => chip(ZWR_FORM[k][0], zf === k, sr('zf', k))).join('')}</div></div>
      <div class="flex flex-wrap gap-2">${chip('Einmalig', !ser, sr('zrep', 'once'))}${chip('Jede Woche', ser, sr('zrep', 'week'))}</div>
      ${ser ? `<div class="grid gap-2" style="grid-template-columns:3fr 2fr">${field('Wochentag', `<select class="inp" style="min-height:44px" onchange="${st('zwd', '+this.value')}">${DAYS.map((n, k) => `<option value="${k}"${k === wd ? ' selected' : ''}>${n}</option>`).join('')}</select>`)}${dauer}</div>${field('Bis', `<input type="date" class="inp" style="min-height:44px" value="${esc(f.zto || '')}" onchange="${st('zto', 'this.value')}">`)}`
        : `<div class="grid gap-2" style="grid-template-columns:3fr 2fr">${field('Datum', `<input type="date" class="inp" style="min-height:44px" value="${esc(f.date || '')}" onchange="${neu ? "zwrNeuSet('date',this.value,1)" : st('date', 'this.value')}">`)}${dauer}</div>`}${zwrLongUi(zwrLongTag(neu ? S.p : S.d, f))}`;
}
/* B3: Liegt der gewählte Wochentag oder das Datum auf dem Long-Ride-Tag? Ergebnis Wochentag (0 = Montag) oder -1. Im laufenden Plan zählt bei
   einem einzelnen Datum die Woche, wie sie ohne Zwift-Rennen geplant ist, sonst der Long-Ride-Tag des Plans. */
function zwrLongTag(d, f){
  try { if (!d || !f) return -1; const ser = f.zrep === 'week', wd = ser ? (f.zwd == null ? 1 : +f.zwd) : f.date ? (new Date(f.date + 'T12:00:00').getDay() + 6) % 7 : -1; if (!(wd >= 0 && wd <= 6)) return -1;
    if (!ser && d.start && f.date >= d.start && f.date < zwrEnde(d)) { const x = genWeek({...d, subs:zwrOhne(d)}, zwrWo(d, f.date), true)[wd]; return x && zwrLang(x) ? wd : -1; }
    return d.longDay === wd && (!d.avail || d.avail[wd]) ? wd : -1; } catch (e) { elog(e); return -1; }
}
const zwrLongUi = wd => wd >= 0 ? `<p class="text-sm" id="zwrLongW" data-nogl style="color:#9a6a00">${icWarn()}<span>${ZWR_WT[wd][0].toUpperCase() + ZWR_WT[wd].slice(1)} steht dein Long Ride.</span> <span>Wähle besser einen anderen Tag.</span></p>` : '';
/* Beginn des Taperings vor dem Saisonhöhepunkt: Eine Serie endet spätestens dort */
function zwrTaperAb(d, sd){
  try { if (d.goal !== 'event' || !d.eventDate) return '9999'; const q = d.start ? d : {...d, start:mondayOf(sd)}, T = phases(q).filter(z => z.key === 'taper').slice(-1)[0]; return T ? addD(q.start, (T.from - 1) * 7) : '9999'; } catch (e) { elog(e); return '9999'; }
}
/* Formular prüfen und Einträge bauen. d: Plan oder Entwurf, sd: frühester Renntag. Ergebnis {err} oder {neu, ser} */
function zwrBau(d, f, sd){
  const ser = f.zrep === 'week', min = Number(f.zmin), end = zwrEnde(d);
  if (!(min >= ZWR_MIN[0] && min <= ZWR_MIN[1])) return {err:`Bitte die Dauer des Rennens eingeben (${ZWR_MIN[0]} bis ${ZWR_MIN[1]} Min.).`};
  if (!ser && !f.date) return {err:'Bitte ein Datum wählen.'};
  if (!ser && f.date < sd) return {err:d === S.p ? 'Bitte ein Datum ab morgen wählen.' : 'Das Datum liegt vor dem Planstart.'};
  if (!ser && f.date >= end) return {err:'Das Datum liegt nach dem Planende.'};
  if (ser && !f.zto) return {err:'Bitte wählen, bis wann du die Rennen fährst.'};
  const wd = f.zwd == null ? 1 : +f.zwd, zf = ZWR_FORM[f.zf] ? f.zf : 'krit', sid = ser ? uid() : '', tp = ser ? zwrTaperAb(d, sd) : '9999';
  const days = (ser ? zwrSerDates(wd, sd, f.zto) : [f.date]).filter(x => x < end && x < tp && !(d.subs || []).some(s => s.date === x && !s.aus));
  if (!days.length) return {err:ser ? (d.goal === 'event' ? 'In diesem Zeitraum liegt kein freier Renntag vor deinem Saisonhöhepunkt.' : 'In diesem Zeitraum liegt kein freier Renntag vor dem Planende.') : 'An diesem Tag ist schon ein Event eingetragen.'};
  const id0 = uid();
  return {neu:days.map((date, k) => ({id:id0 + 'z' + k, name:'Zwift-Rennen', date, prio:'C', kind:'zw', zf, min:zwrMin(min), dist:0, hm:0, ...(sid ? {ser:sid} : {})})),
    ser:ser ? {id:sid, wd, min:zwrMin(min), zf, from:days[0], to:days[days.length - 1]} : null};
}
const zwrEin = (d, R) => { d.subs = [...(d.subs || []).filter(s => !(s.aus && R.neu.some(n => n.date === s.date))), ...R.neu].sort((a, b) => a.date.localeCompare(b.date)); if (R.ser) d.zwSer = [...(d.zwSer || []), R.ser]; };
/* Entwurf: einmalig ein Eintrag, als Serie ein Eintrag je Renntag. Ein Zwift-Rennen wird nie zum Saisonhöhepunkt. */
function zwrAdd(){
  const d = S.d, R = zwrBau(d, subForm, d.startDate && d.startDate > iso(0) ? d.startDate : iso(0));
  if (R.err) { subMsg = R.err; return render(); }
  zwrEin(d, R); subForm = {evId:'', name:'', date:'', prio:'C', dist:'', hm:''}; subMsg = ''; subInfo = ''; save(); render();
}
function zwrSerDel(sid){ const d = S.d; d.subs = (d.subs || []).filter(s => s.ser !== sid); d.zwSer = (d.zwSer || []).filter(s => s.id !== sid); if (!d.zwSer.length) delete d.zwSer; save(); render(); }
/* Zeile der Liste: eine Serie ist ein Eintrag. lauf: laufender Plan, Entfernen nur über den Vorschlag */
function zwrRow(s, L, lauf){
  const G = s.ser ? L.filter(q => q.ser === s.ser) : [s], last = G[G.length - 1], wd = (new Date(s.date + 'T12:00:00').getDay() + 6) % 7;
  const zeile = s.ser ? `<span>${ZWR_WT[wd]}</span><span>, ${s.min} Min., bis ${fmt(last.date).slice(0, 6)}</span>` : `<span>${fmt(s.date)}, ${s.min} Min.</span>`;
  const weg = lauf ? `zwrWeg('${ja(s.ser || s.id)}',${s.ser ? 1 : 0})` : s.ser ? `zwrSerDel('${ja(s.ser)}')` : `subDel('${ja(s.id)}')`;
  return `<div class="flex items-start gap-2 p-3 text-sm" style="background:var(--tint);border:1px solid var(--line)"><span class="inline-flex" style="color:var(--teal);margin-top:1px" aria-hidden="true">${ic('zwr', 20)}</span><span class="min-w-0 flex-1"><b>Zwift-Rennen</b><br>${zeile}<br><span class="text-xs" style="color:var(--mute)">${ZWR_FORM[s.zf] ? ZWR_FORM[s.zf][0] : ZWR_FORM.krit[0]}</span></span><button class="ghost !px-2 !py-1 text-xs" onclick="${weg}" aria-label="Zwift-Rennen entfernen" style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center">${icX()}</button></div>`;
}

/* ----- Laufender Plan: Abschnitt auf „Saison und Events“ (psSaison, 32c), Vorschlag mit Wochenvergleich und Rückgängig ----- */
function zwrNeuOpen(){ zwrNeu = {zf:'krit', zrep:'once', zwd:1, zmin:'', date:'', zto:''}; zwrProp = null; zwrMsg = ''; render(); }
function zwrNeuSet(k, v, r){ if (!zwrNeu) return; zwrNeu[k] = v; if (r) render(); }
function zwrZu(){ zwrNeu = null; zwrProp = null; zwrMsg = ''; render(); }
function zwrVorschlag(p1, why, lr){ zwrProp = {p1, why, weeks:evWeekDiff(S.p, p1), lr:lr >= 0 ? lr : -1}; zwrMsg = ''; render(); }
function zwrNeuGo(){
  const f = zwrNeu, p = S.p; if (!f || !p) return; const R = zwrBau(p, f, iso(1)); if (R.err) { zwrMsg = R.err; return render(); }
  const p1 = evClone(p); zwrEin(p1, R);
  zwrVorschlag(p1, R.ser ? wkL('Zwift-Rennserie eingeplant, Plan angepasst.', 'Zwift race series scheduled, plan adjusted.') : wkL('Zwift-Rennen eingeplant, Plan angepasst.', 'Zwift race scheduled, plan adjusted.'), zwrLongTag(p, f));
}
/* Entfernen: kommende Renntage ab morgen; vergangene bleiben, damit sich zurückliegende Wochen nicht nachträglich ändern */
function zwrWeg(key, ser){
  const p = S.p; if (!p) return; const t = iso(0), hit = s => zwrIs(s) && s.date > t && (ser ? s.ser === key : s.id === key), p1 = evClone(p);
  p1.subs = (p1.subs || []).filter(s => !hit(s)); zwrSerPutz(p1);
  zwrNeu = null; zwrVorschlag(p1, ser ? wkL('Zwift-Rennserie entfernt, Plan angepasst.', 'Zwift race series removed, plan adjusted.') : wkL('Zwift-Rennen entfernt, Plan angepasst.', 'Zwift race removed, plan adjusted.'));
}
function zwrPropGo(){
  const P = zwrProp; if (!P || !S.p) return; evSnap(P.why);
  const pAlt = S.p; S.p = P.p1; evMirror(); evReplan(pAlt); try { _psC.clear(); _fpC.clear(); } catch (e) { elog(e); }
  S.log = S.log || []; S.log.unshift({title:'Zwift-Rennen: Plan angepasst', day:-2, text:P.why}); if (S.log.length > 20) S.log.length = 20;
  zwrProp = null; zwrNeu = null; try { analyze(); } catch (e) { elog(e); } save(); render();
}
function zwrModalS(){
  if (zwrProp) { const W = zwrProp.weeks;
    const wk = W.length ? `<div class="mt-3 space-y-1.5" data-noi18n>${W.slice(0, 6).map(w => `<div class="p-2 text-left" style="background:var(--tint);border:1px solid var(--line)"><p class="text-xs font-semibold">${esc(trTxt(`Woche ${w.w} (ab ${fmt(w.from).slice(0, 6)})`))}</p>${w.ex.slice(0, 4).map(t => `<p class="text-xs">${esc(t)}</p>`).join('')}</div>`).join('')}${W.length > 6 ? `<p class="text-xs" style="color:var(--mute)">${wkL(`und ${W.length - 6} weitere Wochen`, `and ${W.length - 6} more weeks`)}</p>` : ''}</div>` : '<p class="mt-3 text-sm">An den kommenden Einheiten ändert sich nichts.</p>';
    const lr = zwrProp.lr >= 0 ? '<p class="mt-2 text-sm" data-nogl>Der Long Ride bleibt im Plan, bis du dich in der Rennwoche entscheidest.</p>' : '';
    /* D4: Rennen am Long-Ride-Tag ändern vorerst nichts an den Wochen: nur der Satz und „Eintragen“ */
    if (lr && !W.length) return mvBox('Zwift-Rennen eintragen', `${lr}<div class="mt-3">${mvBtn('zwrPropGo()', 'Eintragen', true)}</div>`, 'zwrZu()');
    return mvBox('So ändert sich dein Plan', `<p class="mt-2 text-sm" style="color:var(--mute)">Geändert werden nur Tage ab morgen. Du kannst es rückgängig machen.</p>${lr}${wk}<div class="mt-3">${mvBtn('zwrPropGo()', 'Plan anpassen', true)}</div>`, 'zwrZu()'); }
  if (!zwrNeu) return '';
  return mvBox('Zwift-Rennen hinzufügen', `<div class="mt-3 space-y-3 text-left">${zwrFormUi(zwrNeu, true)}${zwrMsg ? `<p class="text-sm" role="alert" style="color:#c0392b">${icWarn()}${esc(zwrMsg)}</p>` : ''}</div><div class="mt-3">${mvBtn('zwrNeuGo()', 'Weiter', true)}</div>`, 'zwrZu()');
}
/* Hat der Plan in der laufenden und den drei folgenden Wochen harte Einheiten? Sonst kommt ein Rennen obendrauf (B2). Gerechnet ohne
   Zwift-Rennen; das Ergebnis wird je Plan und Woche gemerkt. */
let zwrHartM = {k:'', v:true};
function zwrHartPlan(p){
  try { if (!p || !p.start) return true; const w0 = Math.max(1, curWeek(p)), k = [p.start, p.goal, p.ffocus, p.hours, p.lvl, (p.avail || []).join(''), p.eventDate, p.endDate, w0].join('|'); if (zwrHartM.k === k) return zwrHartM.v;
    const q = {...p, subs:zwrOhne(p)}, tot = phases(p).slice(-1)[0].to; let v = false; for (let w = w0; w <= Math.min(tot, w0 + 3) && !v; w++) v = genWeek(q, w, true).some(x => x && x.m > 0 && HARD.includes(x.t));
    zwrHartM = {k, v}; return v; } catch (e) { elog(e); return true; }
}
const zwrSatz = p => zwrHartPlan(p) ? 'Ein Rennen ersetzt eine harte Einheit der Woche.' : 'In den nächsten Wochen ist keine harte Einheit geplant. Ein Rennen kommt obendrauf.';
function zwrSaisonUi(p){
  if (!p || !p.start) return ''; const t = iso(0), L = zwrAkt(p).filter(s => s.date >= t), rows = L.filter(s => !s.ser || L.find(q => q.ser === s.ser) === s).map(s => zwrRow(s, L, true)).join('');
  return `<section class="panel mt-4 p-4" id="fx-zwrs"><h2 class="eyebrow" data-noi18n>${wkL('Zwift-Rennen', 'Zwift races')}</h2><p class="mt-2 text-sm" style="color:var(--mute)">${zwrSatz(p)}</p>${rows ? `<div class="mt-3 space-y-2">${rows}</div>` : ''}
    <button class="ghost mt-3" style="min-height:44px" onclick="zwrNeuOpen()">Zwift-Rennen hinzufügen</button>${zwrModalS()}</section>`;
}
/* Wusstest du schon? → „Saison und Events“, Formular offen, Fokus auf der Dauer */
function dykZwr(){ if (!S.p || !S.p.start) return; goPg('event'); goPg('ev-subs'); zwrNeuOpen(); dykFocus(null, '#zwrMinI'); }

/* ----- Abraten: Hinweis mit Entscheidung, keine Sperre ----- */
const ZWR_RAT = {krank:'Erst wieder locker belastbar werden. Mit Fieber oder Infekt nie fahren.', frisch:'Jetzt zählt Frische. Ein Rennen bis zur Erschöpfung kostet Form fürs Hauptevent.',
  taper:'Im Tapering höchstens 30 Min. Rennen.', rec:'Diese Woche macht dich durch Erholung schneller. Ein Rennen bremst das.', reent:'Du steigst gerade wieder ein. Erst ein paar Wochen locker fahren.',
  ohne:'Diese Woche ist keine harte Einheit geplant. Das Rennen kommt obendrauf.', long:'Am Renntag steht dein Long Ride. Er ist eine deiner wichtigsten Einheiten.', long2:'Am Renntag steht dein Long Ride. Mit dem Rennen entfällt er.',
  blk:'Am Renntag steht dein Wochenend-Block. Er ist eine deiner wichtigsten Einheiten.', mehr:'Mit dem Rennen hat die Woche einen harten Tag mehr als geplant.', mehrT:'Diese Woche steht dein Fitness-Check. Mit dem Rennen sind es zwei harte Tage statt einem.',
  ruhe:'Mit dem Rennen hast du diese Woche einen Ruhetag weniger.', vor:'Am Tag davor fährst du schon hart. Das Rennen kommt ohne Pause.', vorH:'Gestern war schon hart. Das Rennen kommt ohne Pause.', kt:'Der Fitness-Check entfällt dann.', ktW:'Diese Woche steht dein Fitness-Check. Mit dem Rennen findet er keinen Platz. Ohne Check bleiben deine Trainingsbereiche auf dem alten Stand.',
  zwei:'Zweites Rennen diese Woche. Eines reicht.', last:'Mit diesem Rennen wird die Woche deutlich härter als geplant.', serie:`${ZWR_SERIE} Rennwochen in Folge. Eine rennfreie Woche hält dich frisch.`};
const zwrSubAt = (p, w, i) => (p.subs || []).find(s => zwrIs(s) && !s.aus && absDay(p, s.date) === (w - 1) * 7 + i);
/* „Trotzdem fahren“ bzw. „Rennen fahren“ ist für den Tag i der Woche w gewählt (sickCarry, 06-pausen-urlaub.js) */
const zwrOkAm = (p, w, i) => { try { return !!(p && p.start && (p.zwOk || {})[addD(p.start, (w - 1) * 7 + i)]); } catch (e) { elog(e); return false; } };
/* Rennwochen in Folge vor Woche w (seit dem letzten Serien-Hinweis) */
function zwrSerieN(p, w){ const W = new Set(zwrAkt(p).filter(s => !zwrFern(p, s.date)).map(s => zwrWo(p, s.date))), ab = p.zwSerH || 0; let n = 0; for (let q = w - 1; q > ab && W.has(q); q--) n++; return n; }
/* Gründe, die am Tag hängen (auch für „Stattdessen Zwift-Rennen“): krank, letzte 6 Tage vor einem A-Event, Tapering über 30 Min., Erholungswoche */
function zwrGrundTag(p, w, ds, min){
  try { for (let k = 1; k <= 7; k++) if (coFeelAt(addD(ds, -k)) === 'sick') return 'krank'; } catch (e) { elog(e); }
  const A = [p.goal === 'event' ? p.eventDate : null, ...zwrOhne(p).filter(q => q.prio === 'A').map(q => q.date)].filter(Boolean);
  if (A.some(d => { const n = ddiff(ds, d); return n >= 1 && n <= 6; })) return 'frisch';
  const P = phases(p).find(z => w >= z.from && w <= z.to);
  if (P && P.key === 'taper') return zwrMin(min) > 30 ? 'taper' : '';
  return recWk(p, w) || (p.recW || []).includes(w) || (P && P.rec) ? 'rec' : '';
}
/* Grund zum Abraten für das Rennen s in Woche w (x: Einheit am Renntag), '' = keiner. Reihenfolge: krank, frisch, taper, rec, Wiedereinstieg,
   ohne harte Einheit, Fitness-Check ohne Platz (kt, beim zweiten Rennen zwei), harter Vortag (vor), mehr harte Tage (mehr), Ruhetag weniger (ruhe), Long Ride, zweites Rennen, Belastung, Serie */
function zwrGrund(p, w, s, x){
  const k = zwrGrundTag(p, w, s.date, s.min); if (k) return k;
  try { if ((p.goal === 'fitness' && p.ffocus === 'restart' && w <= 3) || reentOf(p, w)) return 'reent'; } catch (e) { elog(e); }
  const z = x && x.zw;
  if (z && z.ohne) return 'ohne';
  /* Der Fitness-Check der Woche findet wegen der Rennen keinen Platz: beim zweiten Rennen der Woche „zwei“ (mit Zusatz), sonst „kt“ */
  if (z && z.kt) return zwrAkt(p).some(q => q.id !== s.id && q.date < s.date && zwrWo(p, q.date) === w && !zwrFern(p, q.date)) ? 'zwei' : 'kt';
  if (z && z.vor) return 'vor';
  if (z && z.mehr) return 'mehr';
  if (z && z.ruhe) return 'ruhe';
  if (!z && zwrLang(x)) return 'long';
  if (z && z.lr) return 'long2';
  if (zwrAkt(p).some(q => q.id !== s.id && q.date < s.date && zwrWo(p, q.date) === w && !zwrFern(p, q.date)) || zwfVorher(p, w, s.date) /* F95: auch das gefahrene */) return 'zwei';
  if (z && z.last) return 'last';
  return zwrSerieN(p, w) >= ZWR_SERIE ? 'serie' : '';
}
/* Das Rennen wird über p.subs gesucht: Am Long-Ride-Tag (B3) und nach „krank“ steht es nicht (mehr) als Einheit im Plan */
function zwrAbraten(p, w, plan, cur){
  if (!p || !cur || !Array.isArray(plan) || !p.start) return null;
  const t = todayIdx(), a0 = (w - 1) * 7;
  for (const s of zwrAkt(p)) { let i = absDay(p, s.date) - a0; if (i < 0 || i > 6) continue;
    const j = plan.findIndex(q => q && q.zw && q.sub === s.id); if (j >= 0) i = j; /* K2: von Hand verlegte Renneinheit: der Hinweis folgt ihr, am alten Tag steht dann kein Rennen mehr */
    if (i < t || i > 6 || S.done[i] || (p.zwOk || {})[s.date] || zwrFern(p, s.date)) continue;
    const x = plan[i]; if (!x || (S.actual && S.actual[i])) continue; const da = !!(x.zw && x.sub === s.id), lr = !x.zw && zwrLang(x) && !zwrFest(x), schon = !x.zw && (x.fu != null || !!x.sickC || x.feel === 'sick');
    if (!da && !lr && !schon) continue; const k = zwrGrund(p, w, s, x); if (!k || (schon && k !== 'krank')) continue; return {i, s, k}; }
  return null;
}
/* Text zum Grund k: mit Fitness-Check in der Woche (mehr), am Renntag selbst (vor), am Tag eines Wochenend-Blocks (long), ohne Fitness-Check (zwei) */
function zwrRatTxt(k, x, heute){
  const z = (x && x.zw) || {};
  if (k === 'mehr') return z.mehr === 2 ? ZWR_RAT.mehrT : ZWR_RAT.mehr;
  if (k === 'vor') return heute ? ZWR_RAT.vorH : ZWR_RAT.vor;
  if (k === 'long' && x && /^Wochenend-Block/.test(x.n || '')) return ZWR_RAT.blk;
  if (k === 'kt') return ZWR_RAT.ktW;
  if (k === 'zwei' && z.kt) return ZWR_RAT.zwei + ' ' + ZWR_RAT.kt;
  return ZWR_RAT[k] || '';
}
/* Zwift-Rennen heute, von dem die App abrät (für Caden: dann kein „Heute ist dein Event“) */
function zwrRatHeute(){ try { const p = S.p; if (!p || !S.plan || !hasStarted(p)) return false; const a = zwrAbraten(p, S.wk, S.plan, true); return !!a && a.i === todayIdx(); } catch (e) { elog(e); return false; } }
function zwrAbratenUi(p, w, plan, cur, heute){
  let a = null; try { a = zwrAbraten(p, w, plan, cur); } catch (e) { elog(e); } if (!a || (heute && a.i !== todayIdx() && !zwfNahAn(a.s.date))) return ''; /* F95: kurz nach einem gefahrenen Rennen schon vor dem Renntag */
  const lr = a.k === 'long', bl = lr && /^Wochenend-Block/.test((plan[a.i] || {}).n || ''), box = `<div class="p-3 text-sm" style="background:#fff6dc;border-left:3px solid #d9a400"><p><b>Zwift-Rennen am ${DAYS[a.i]}</b></p><p class="mt-1" data-nogl>${zwrRatTxt(a.k, plan[a.i], a.i === todayIdx())}</p><div class="mt-2 flex flex-wrap gap-2"><button class="btn !w-auto !px-3" style="min-height:44px" onclick="zwrAus('${ja(a.s.id)}')">${bl ? 'Block behalten' : lr ? 'Long Ride behalten' : 'Rennen auslassen'}</button><button class="ghost !w-auto !px-3" style="min-height:44px" onclick="zwrTrotz('${ja(a.s.id)}','${a.k}')">${lr ? 'Rennen fahren' : 'Trotzdem fahren'}</button></div></div>`;
  return heute ? `<section class="panel p-3" id="fx-zwrh">${box}</section>` : `<div class="panel p-3 mb-3" id="fx-zwr">${box}</div>`;
}
/* Heute: derselbe Hinweis am Renntag */
function zwrHeute(){ const p = S.p; if (!p || !S.plan || !hasStarted(p)) return ''; return zwrAbratenUi(p, S.wk, S.plan, true, true); }
const zwrBeide = (id, fn) => [S.p, S.d].forEach(q => { const s = q && (q.subs || []).find(x => x.id === id); if (s) fn(s, q); });
/* Laufende Woche nach einer Entscheidung neu stellen. fn ändert den Plan (aus, zwOk). Geändert werden nur Tage ab heute, die das Rennen berührt
   (Renntag, ersetzte, verlegte, gekürzte Einheit, Long Ride danach) und die seither nicht von Hand geändert wurden; Erledigtes und Gefahrenes bleibt.
   Ergebnis: Wochentag, an dem jetzt (rein) bzw. nicht mehr (raus) das Rennen steht, sonst -1. Kommende Wochen ergeben sich aus genWeek.
   „Nicht von Hand geändert“ heißt: Der Tag steht so da, wie ihn der Generator vor der Entscheidung liefert, gerechnet wie am Montag oder
   mit festem Heute (vor). Eine wegen des Rennens verlegte harte Einheit geht beim Auslassen nie verloren: Bekommt ihr ursprünglicher Tag sie
   nicht zurück (er ist vorbei, erledigt oder von Hand geändert), bleibt sie an ihrem verlegten Tag stehen. */
function zwrUm(id, fn, rein){
  const p = S.p, s = p && (p.subs || []).find(x => x.id === id); if (!s || !S.plan) { zwrBeide(id, fn); return -1; }
  const sig = x => x ? [x.n, x.m, x.t, x.fin ? 1 : 0, x.hi].join('|') : '', t = todayIdx(), r = absDay(p, s.date) - (S.wk - 1) * 7, vor = []; let nw = null, tag = -1;
  try { vor.push(genWeek(p, S.wk)); } catch (e) { elog(e); }
  try { vor.push(zwrJetzt(() => genWeek(p, S.wk), p, 1)); } catch (e) { elog(e); }
  zwrBeide(id, fn);
  try { nw = zwrJetzt(() => genWeek(p, S.wk), p); } catch (e) { elog(e); } /* K1: Kommt das Rennen jetzt erst hinein, stehen heute, Vergangenes und Erledigtes fest */
  const alt = S.plan;
  if (nw) S.plan = S.plan.map((x, i) => { if (i < t || S.done[i] || (S.actual && S.actual[i]) || !x || !nw[i] || wkSperreBleibt(x, nw[i])) return x;
    const renn = rein ? i === r && !!nw[i].zw && !x.zw && !x.moved && !x.varOf : !!x.zw && x.sub === id;
    if (!(renn || (!rein && (x.zwE === id || x.zwM === id)) || (vor.some(v => v && sig(x) === sig(v[i])) && sig(x) !== sig(nw[i])))) return x; if (renn) tag = i; return nw[i]; });
  if (nw && !rein) S.plan = S.plan.map((y, i) => { const x = alt[i], u = x && x.zwM === id && x.zwV != null && x.m > 0 && HARD.includes(x.t) ? S.plan[x.zwV] : null;
    return u && y !== x && !(u.m > 0 && u.t === x.t) ? x : y; });
  try { _psC.clear(); _fpC.clear(); } catch (e) { elog(e); }
  return tag;
}
/* „Trotzdem fahren“ und „Rennen fahren“ (Long-Ride-Tag): Die Entscheidung gilt für diesen Renntag. Steht das Rennen noch nicht oder nicht mehr
   in der Woche (Long Ride, nach „krank“), kommt es jetzt hinein. */
function zwrTrotz(id, k){
  bkPre('Vor dem Einplanen eines Zwift-Rennens');
  let bl = false; try { const s = S.p && (S.p.subs || []).find(x => x.id === id), x = s && S.plan && S.plan[absDay(S.p, s.date) - (S.wk - 1) * 7]; bl = !!x && /^Wochenend-Block/.test(x.n || ''); } catch (e) { elog(e); }
  const tag = zwrUm(id, (s, q) => { q.zwOk = {...(q.zwOk || {}), [s.date]:1}; if (k === 'serie' && q.start) q.zwSerH = zwrWo(q, s.date); }, true);
  if (tag >= 0) { note(`${DAYS[tag]}: Zwift-Rennen`, k === 'long' ? (bl ? 'Das Rennen steht im Plan. Der Wochenend-Block entfällt diese Woche.' : 'Das Rennen steht im Plan. Der Long Ride entfällt diese Woche.') : 'Das Rennen steht im Plan.', -1); flashIdx = tag; }
  save(); render();
}
/* Auslassen: Die Woche steht danach so da, als gäbe es das Rennen nicht (Einheiten laut Generator, auch die ersetzte harte Einheit
   und ein Fitness-Check, der dem Rennen ausgewichen war). */
function zwrAus(id){
  const p = S.p, s = p && (p.subs || []).find(x => x.id === id); if (!s || !S.plan) return;
  bkPre('Vor dem Auslassen eines Zwift-Rennens');
  const tag = zwrUm(id, q => { q.aus = 1; }, false);
  if (tag >= 0) { note('Zwift-Rennen ausgelassen', `Am ${DAYS[tag]} steht wieder „${S.plan[tag].n}“ im Plan.`, -1); flashIdx = tag; } else note('Zwift-Rennen ausgelassen', `Das Rennen am ${fmt(s.date)} ist gestrichen.`, -1);
  save(); render();
}

/* ----- Spontan: „Stattdessen Zwift-Rennen“ an einer harten Einheit (Knopf in ctl0, 16-dashboard-woche.js) ----- */
let zwrAsk = null;
const zwrStattOk = x => !!x && HARD.includes(x.t) && !!x.iv && !x.parts && !x.zw && !x.blocked;
const zwrStattTag = i => { try { const p = S.p; return p && p.start ? addD(p.start, (S.wk - 1) * 7 + i) : ''; } catch (e) { elog(e); return ''; } };
function zwrStattOpen(i){ const x = S.plan && S.plan[i]; if (!zwrStattOk(x)) return; let tp = false; try { tp = zwrGrundTag(S.p, S.wk, zwrStattTag(i), 90) === 'taper'; } catch (e) { elog(e); }
  zwrAsk = {i, min:tp ? 30 : 40, zf:x.t === 'vo2' ? 'krit' : 'berg'}; render(); }
function zwrStattSet(k, v){ if (zwrAsk) { zwrAsk[k] = v; render(); } }
function zwrStattClose(){ zwrAsk = null; render(); }
function zwrStattGo(){
  const a = zwrAsk, x = a && S.plan && S.plan[a.i]; zwrAsk = null; if (!zwrStattOk(x) || S.done[a.i]) return render();
  const o = x.vOrig || unsplit(x); bkPre('Vor dem Einplanen eines Zwift-Rennens');
  S.plan[a.i] = {...zwrSession(a), vOrig:o, varOf:o.n, ...(x.moved ? {moved:true, from:x.from} : {})};
  note(`${DAYS[a.i]}: Zwift-Rennen`, `Statt „${o.n}“ steht jetzt ein Zwift-Rennen im Plan.`, -1); flashIdx = a.i; save(); render();
}
function zwrModal(){
  const a = zwrAsk, x = a && S.plan && S.plan[a.i]; if (!x || !zwrStattOk(x)) return '';
  const y = zwrSession(a); let k = ''; try { k = zwrGrundTag(S.p, S.wk, zwrStattTag(a.i), a.min); } catch (e) { elog(e); }
  const rat = k ? `<div class="mt-3 p-3 text-left text-sm" id="zwrStattRat" data-nogl style="background:#fff6dc;border-left:3px solid #d9a400"><p>${ZWR_RAT[k]}</p></div>` : '';
  return mvBox('Stattdessen Zwift-Rennen', `<p class="mt-2 text-sm"><span>Ersetzt</span> <b data-noi18n>${esc(trTxt(x.n))}</b> <span>am ${DAYS[a.i]}.</span></p>
    <p class="mt-3 mb-1.5 text-sm" style="color:var(--mute)">Rennform</p><div class="flex flex-wrap gap-2" role="group" aria-label="Rennform">${Object.keys(ZWR_FORM).map(k => chip(ZWR_FORM[k][0], a.zf === k, `zwrStattSet('zf','${k}')`)).join('')}</div>
    <p class="mt-3 mb-1.5 text-sm" style="color:var(--mute)">Dauer des Rennens (Min.)</p><div class="grid gap-2" style="grid-template-columns:repeat(4,1fr)" role="group" aria-label="Dauer des Rennens">${[20, 30, 40, 60].map(m => chip(m, a.min === m, `zwrStattSet('min',${m})`)).join('')}</div>
    <div class="mt-3 p-2" style="background:var(--tint)"><p class="text-xs" style="color:var(--mute)" data-noi18n>${esc(trTxt(mm(y.m)))} · TSS ~${tss(y)}</p>${wkSvg(y, {mode:'mini', h:40, label:1})}</div>
    ${rat}<div class="mt-3">${mvBtn('zwrStattGo()', 'Einplanen', true)}</div>`, 'zwrStattClose()');
}
