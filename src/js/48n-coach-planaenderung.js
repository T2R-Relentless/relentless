/* ---------- F54 Teil 2 (Version 242): Coach-Planänderungen ----------
   Regeln: claude/f54-fachregeln.md PU0–PU6 und LF3. Die KI wählt nur die Aktion und ihre Teile, die App prüft und rechnet mit den
   vorhandenen Wegen (coWuPruef mit W1 bis W12, coWuGrenz, Event-Prüfstrecke evPropCalc/evWarns/evWeekDiff, phases/recWk) und zeigt
   einen Vorschlag mit Vorher/Nachher. Erst „Übernehmen“ ändert den Plan, alles oder nichts, mit Schnappschuss (coRun bzw. evSnap).
   - woche_umbau (PU1): bis zu 4 vorhandene Einzelaktionen (schritte) in einer Woche, nacheinander simuliert; danach die ganze Woche
     gegen den Plan geprüft (Minuten und harte Einheiten höchstens gleich, keine neuen harten Paare, keine höhere Zone, Fitness-Check bleibt).
   - Tausch über die Wochengrenze (PU2, coPuX): tauschen bzw. verschieben zwischen dieser und nächster Woche; je Woche harte Einheiten
     ≤ Plan, Minuten ±10 %, keine harte Einheit in eine Erholungs- oder Taperwoche, W3/W4 über die Grenze.
   - termin_verschieben (PU3): Event per Kennung (haupt, z1 …), neues Datum als MM-TT oder ±Tage; Vorschlag und Warnungen aus der
     Event-Prüfstrecke; nach vorn in eine laufende Taperwoche oder unter 14 Tage nur mit ausdrücklicher Bestätigung.
   - ziel_aendern (PU4): nur ein Satz und der Verweis evedit bzw. plans (Katalog aus F53).
   - erholung_schieben (PU5): vorziehen jederzeit, nach hinten höchstens 1 Woche und nur, wenn danach höchstens 4 (Masters 3)
     Belastungswochen am Stück stehen. Gespeichert als S.p.recMv = [{von, nach}] (recWk und rampOf in 05-alter-rhythmus.js).
   - PU6: Verbote als harte Prüfung der App (nicht nur im Prompt). Unter 18 (LF3), im Krankheitsfenster und im ruhigen Modus nur Entlastung.
   Rückgängig (PU0): S.coach.pu = {d, k (Schnappschuss im Gerät), t (Art), h (Prüfsumme danach)} – die Coach-Karte zeigt „Rückgängig“ bis
   Tagesende, solange sich danach nichts am Plan, an den Events oder an den Fahrten geändert hat. Teil der Sicherung (S.coach);
   ältere Stände ohne pu laden wie bisher. */
const CO_PU_AKT = ['woche_umbau', 'termin_verschieben', 'ziel_aendern', 'erholung_schieben'];
const CO_PU_SCHRITT = ['kuerzen', 'tauschen', 'verschieben', 'locker', 'leichter', 'tag_frei', 'check_verschieben'], CO_PU_N = 4;
/* PU2 (Korrektur F3): je Woche höchstens +20 % gegen Plan (Masters +10 %), nach unten keine Grenze, beide Wochen zusammen höchstens
   die geplante Summe, in Erholungs- und Taperwochen gar kein Plus */
const CO_PU_PLUS = 1.2, CO_PU_PLUS_M = 1.1;
/* Masters (Korrektur F6): eigener Erholungsabstand oder Alter ab AGE_M */
function coPuMasters(){ try { const p = S.p; return !!gapOf(p) || ageRef(p) >= AGE_M; } catch (e) { elog(e); return false; } }
let coPuSim = null, coPuConf = false;
/* simulierte Woche (nur während einer Prüfung von „Woche umbauen“ bzw. des Tauschs über die Wochengrenze) */
const coPuWk = w => coPuSim && coPuSim[w] ? coPuSim[w] : null;
const coPuCl = P => (P || []).map(x => ({...x}));
const CO_PU_TXT = {
  nie:'Beim Umbau einer Woche ordnet der Coach nur vorhandene Einheiten um, kürzt, lockert oder streicht sie. Mehr oder härter plant er nicht.',
  ganz:'Den Umbau übernehme ich nur ganz oder gar nicht, und ein Teil davon geht nicht.',
  eine:'Ein Umbau gilt für eine Woche. Nenn die Tage bitte für diese oder für die nächste Woche.',
  tage:'Welche Tage sollen sich ändern? Nenn sie bitte in deiner Frage.',
  viele:'Mehr als vier Änderungen auf einmal übernimmt der Coach nicht. Größere Umbauten machst du selbst in der Woche: Tage halten und ziehen.',
  check:'Den Fitness-Check streicht der Coach nicht. Verschieben geht.',
  zone:'Damit würde eine Einheit härter als geplant. Der Coach plant nie höhere Zonen.',
  checkWeg:'Damit fiele der Fitness-Check weg. Der Coach streicht ihn nicht.',
  jung:'Unter 18 verlängert der Coach keine Einheit und plant keine zusätzliche Fahrt. Kürzer, lockerer, frei oder anders verteilt geht.',
  ruhe:'Gerade steht Erholung im Vordergrund. Der Coach schlägt deshalb nur Entlastungen vor: kürzer, locker, leichter oder frei.',
  jungX:'Unter 18 bleiben Einheiten in ihrer Woche. Innerhalb der Woche tauschen oder verschieben geht.',
  jungErh:'Unter 18 schiebt der Coach die Erholungswoche nicht nach hinten. Vorziehen geht.',
  evJung:'Termine von Events änderst du selbst in der Event-Liste.',
  ziel:'Ein anderes Ziel baut den ganzen Plan neu auf. Das passt nicht in einen Vorschlag hier, du änderst es selbst.'};
const CO_PU_FIX = {woche_umbau:'Die Woche wird umgebaut, mehr Training kommt nicht dazu.', xw:'Die Einheiten wechseln die Woche, harte Einheiten und Umfang bleiben im Rahmen.',
  termin_verschieben:'Die App passt den Aufbau an das neue Datum an.', erholung_schieben:'Die Erholungswoche wandert, sie fällt nicht weg.'};

/* PU6: im Krankheitsfenster (krank oder erkältet in den letzten 14 Tagen, Schmerzen gemeldet) und im ruhigen Modus nur Entlastung ('ruhe').
   LF3 (Korrektur F1): unter 18 ('jung') kein Verlängern, keine Zusatzfahrt, kein Tausch über die Wochengrenze, Erholungswoche nicht nach
   hinten, kein Event verschieben; Umordnen innerhalb der Woche, Rücknahmen und Reise gehen. 'ruhe' geht vor 'jung'. */
function coPuEntl(){
  try { if (coWuCalm() || coWuKrank()) return 'ruhe'; const I = coIll() || {}; if (I.inj && !I.injOk) return 'ruhe'; } catch (e) { elog(e); }
  try { if (coTpJung()) return 'jung'; } catch (e) { elog(e); }
  return '';
}
const coPuJung = () => { try { return coTpJung(); } catch (e) { elog(e); return false; } };
/* Kommende Events (ohne Namen ins Paket): Saisonhöhepunkt haupt, weitere z1 … z6 in zeitlicher Reihenfolge */
function coPuEvs(){
  const p = S.p; if (!p || p.goal !== 'event') return [];
  const t = iso(0), out = [];
  if (p.eventDate && p.eventDate >= t) out.push({id:'haupt', ev:'main', prio:'A', date:p.eventDate});
  (p.subs || []).filter(s => s && s.id && s.date && s.date >= t && !(s.pend && s.pend.del)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6)
    .forEach((s, k) => out.push({id:'z' + (k + 1), ev:s.id, prio:['A', 'B', 'C'].includes(s.prio) ? s.prio : 'C', date:s.date}));
  return out;
}
/* Datensparsam (Korrektur C2): events nur, wenn die Frage lokal als Termin- oder Event-Frage erkannt wird (auch im Gespräch) */
const CO_PU_EVW = ['event', 'rennen', 'termin', 'wettkampf', 'marathon', 'zeitfahren', 'rtf', 'jedermann', 'datum', 'saisonhoehepunkt', 'race', 'reschedule', 'sportive', 'gran fondo', 'time trial', '=date'];
function coPuEvFrage(txt, faden){
  const t = n => coW5Has(coWuNorm(coWuOhneNamen(String(n || ''), 'de')), CO_PU_EVW);
  return t(txt) || (Array.isArray(faden) && faden.some(r => r && (t(r.f) || (r.res && r.res.aktion === 'termin_verschieben'))));
}
/* Wochensumme für die Anzeige (PU0) */
const coPuSum = (lbl, B, P) => ({lbl, min:[coWuMin(B), coWuMin(P)], hart:[B.filter(coWuH2).length, P.filter(coWuH2).length]});
const coPuHi = P => Math.max(0, ...P.filter(paRide).map(x => x.hi || 0));
const coPuTests = P => P.filter(x => x && x.m > 0 && x.t === 'test').length;
const coPuUniq = L => [...new Set((L || []).filter(Boolean))];
function coPuRec(w){ try { const p = S.p; return (p.recW || []).includes(w) || recWk(p, w) || !!coWuPh(w).rec; } catch (e) { elog(e); return false; } }

/* Einstieg aus coWuPruefK */
function coPuPruef(a, o){
  o = o || {}; const A = a.aktion;
  if (A === 'woche_umbau') return coPuWoche(a, o);
  if (A === 'termin_verschieben') return coPuTermin(a, o);
  if (A === 'erholung_schieben') return coPuErh(a, o);
  return coPuZiel(a, o);
}
const coPuNo = (a, grund, x) => ({ok:false, typ:'keine', aktion:a ? a.aktion : 'keine', grund, zeilen:[], hin:[], ant:a, ...(x || {})});

/* ---------- PU4: Ziel ändern, nur Verweis ---------- */
function coPuZiel(a){
  let fn = ['evedit', 'plans'].includes(a.funktion) ? a.funktion : S.p && S.p.goal === 'event' ? 'evedit' : 'plans';
  try { if (!coFnZiel(fn)) fn = coFnZiel('plans') ? 'plans' : null; } catch (e) { elog(e); fn = null; }
  /* D4: Satz passend zum Ziel statt des allgemeinen Katalogsatzes */
  return coPuNo(a, CO_PU_TXT.ziel, {fn, fnFest:1, ki:true, fnZ:fn === 'evedit' ? 'Ziel, Strecke oder Priorität deines Events änderst du in der Event-Liste.' : fn === 'plans' ? 'Ein ganz anderes Ziel legst du unter „Meine Pläne“ als neuen Plan an.' : null});
}

/* ---------- PU1: Woche umbauen ---------- */
function coPuWoche(a, o){
  const no = (g, x) => coPuNo(a, g, x), L0 = Array.isArray(a.schritte) ? a.schritte : [];
  if (!L0.length) return no(CO_PU_TXT.tage);
  if (L0.length > CO_PU_N) return no(CO_PU_TXT.viele, {fn:'woplan', fnFest:1});
  if (L0.some(s => !s || typeof s !== 'object' || !CO_PU_SCHRITT.includes(s.aktion))) return no(CO_PU_TXT.nie);
  const WS = coWuWochen(), wo = new Set();
  L0.forEach(s => [s.tag, s.nach].forEach(t => { if (CO_WU_TAGE.includes(t) && t !== 'keiner') wo.add(t.split(':')[0]); }));
  if (wo.size !== 1) return no(wo.size ? CO_PU_TXT.eine : CO_PU_TXT.tage);
  const W = WS.find(x => x.woche === [...wo][0]); if (!W) return no('Nach dieser Woche endet dein Plan.');
  const e = coPuEntl(); if (e === 'ruhe' && L0.some(s => !CO_WU_ENTL.includes(s.aktion))) return no(CO_PU_TXT.ruhe); /* unter 18: alle Schritte bleiben in der Woche */
  /* R1: ein Umbau je Tag (enthält der Umbau nur Entlastungen, ist er frei) */
  const umb = L0.some(s => coWuUmbau(s.aktion)), zd = [];
  L0.forEach(s => [s.tag, s.nach].forEach(t => { const d = coWuDay(t, WS); if (d) zd.push(coWuDs(d.W, d.i)); }));
  const w11 = coWuW11(zd, umb ? 'woche_umbau' : 'leichter', {W, P:W.P}); if (w11.block) return no(w11.block);
  const B0 = coPuCl(W.P), plan0 = S.plan, bl0 = S.blocked; let P = coPuCl(B0), blk = {...(S.blocked || {})}; const R = [], hin = [];
  try {
    for (let k = 0; k < L0.length; k++) {
      const s = L0[k], ant = {aktion:s.aktion, tag:CO_WU_TAGE.includes(s.tag) ? s.tag : 'keiner', nach:CO_WU_TAGE.includes(s.nach) ? s.nach : 'keiner', minuten:Number.isInteger(s.minuten) && s.minuten >= 0 && s.minuten <= 600 ? s.minuten : 0, thema:'plan', grund:''};
      if (W.cur) { S.plan = coPuCl(P); S.blocked = {...blk}; } else coPuSim = {[W.w]:coPuCl(P)};
      /* PU6: den Fitness-Check nie streichen (auch nicht über „Tag frei“) */
      const d = coWuDay(ant.tag, coWuWochen()); if (ant.aktion === 'tag_frei' && d && d.W.P[d.i] && d.W.P[d.i].t === 'test') return no(CO_PU_TXT.check);
      const r = coWuPruef(ant, {pu:1, ohneGegen:true, frage:o.frage});
      if (!r.ok || !r.sim) return no(`${CO_PU_TXT.ganz} ${r.grund || ''}`.trim());
      P = coPuCl(r.sim.P); if (r.ex && r.ex.k === 'block') blk[r.ex.i] = true;
      R.push({ant, sig:r.sig}); hin.push(...(r.hin || []));
    }
  } finally { S.plan = plan0; S.blocked = bl0; coPuSim = null; }
  /* ganze Woche gegen den Plan (PU1, PU6) */
  const g = coWuGrenz(W, P, B0); if (g) return no(g);
  if (coPuHi(P) > coPuHi(B0)) return no(CO_PU_TXT.zone);
  if (coPuTests(P) < coPuTests(B0)) return no(CO_PU_TXT.checkWeg);
  const zl = coWuZeilen(W, P, B0); if (!zl.length) return no('Damit ändert sich am Plan nichts.');
  const erl = [...B0, ...P].filter(paRide).map(x => Math.round(x.m)), hw = Math.max(0, B0.filter(coWuH2).length - P.filter(coWuH2).length);
  return {ok:true, typ:'plan', aktion:'woche_umbau', titel:W.cur ? 'Diese Woche umbauen' : 'Nächste Woche umbauen', grund:coWuGrund(a.grund, erl) || CO_PU_FIX.woche_umbau, zeilen:zl,
    sum:[coPuSum(W.cur ? 'Diese Woche' : 'Nächste Woche', B0, P)], hin:coPuUniq([...coWuHin(W, P, B0), ...hin, ...w11.hin]), ex:{k:'pu', w:W.w, s:R.map(q => q.ant), sg:R.map(q => q.sig)}, ant:a,
    hw, r6:w11.r6, zt:zl.map(z => coWuDs(W, z.i)), umb, sig:JSON.stringify(['woche_umbau', W.w, S.wk, B0.map(paSig), P.map(paSig), R.map(q => q.sig)])};
}
/* Ausführung: jeder Schritt neu geprüft (W12) und gleich der Simulation, sonst nichts (alles oder nichts) */
function coPuWocheEx(r){
  const S0 = JSON.stringify(S);
  try {
    r.ex.s.forEach((ant, k) => { const q = coWuPruef(ant, {pu:1, ohneGegen:true}); if (!q.ok || q.sig !== r.ex.sg[k]) throw new Error('coPu'); coWuEx(q.ex); });
    return true;
  } catch (e) { if (!e || e.message !== 'coPu') elog(e); const o = JSON.parse(S0), rev = S.rev; Object.keys(S).forEach(k => { delete S[k]; }); Object.assign(S, o); if (rev != null) S.rev = rev; /* Zähler behalten, sonst hält save() den Zwischenstand für einen anderen Tab */ save(); return false; }
}
/* nächste Woche im Umbau: „Tag frei“ heißt, die Einheit entfällt (verlegt wird nur ausdrücklich über einen eigenen Schritt) */
function coPuFreiNw(W, B, i, x, ds, res, no){
  if (!paRide(x)) return no(`Am ${DAYS[i]} ist schon frei.`);
  if (x.t === 'test') return no(CO_PU_TXT.check);
  const P = coPuCl(B); P[i] = {...REST};
  const g = coWuGrenz(W, P, B); if (g) return no(g);
  return res(W, P, B, {k:'set', w:W.w, i, y:P[i]}, {ziel:[ds], hw:coWuH2(x) ? 1 : 0, titel:`${DAYS[i]} freigeben`, zeilen:[`${DAYS[i]} nächste Woche: „${x.n}“ entfällt. Nachholen ist nicht nötig.`]});
}
/* Änderung einer Einheit der nächsten Woche (woApply, op set mit Signatur) */
function coPuSetNw(w, i, y){
  woAdd(w, {op:'set', i, base:coWuPreSig(w, i), u:{...y}});
  note(`Woche ${w}: ${DAYS[i]} angepasst`, y && y.m > 0 ? `Auf deine Frage hin steht am ${DAYS[i]} jetzt „${y.n}“. Nachholen ist nicht nötig.` : `Auf deine Frage hin ist der ${DAYS[i]} jetzt frei. Nachholen ist nicht nötig.`, -1);
  save();
}

/* ---------- PU2: Tausch über die Wochengrenze ---------- */
function coPuX(a, o, d, z, okTag, no){
  const A = a.aktion, e = coPuEntl(); if (e) return no(e === 'jung' ? CO_PU_TXT.jungX : CO_PU_TXT[e]);
  if (A === 'check_verschieben') return no('Den Fitness-Check verschiebe ich nur innerhalb der Woche.');
  const e2 = okTag(z, true); if (e2) return no(e2);
  const C = d.W.cur ? d : z, N = d.W.cur ? z : d, Bc = coPuCl(C.W.P), Bn = coPuCl(N.W.P), x = d.W.P[d.i], y = z.W.P[z.i];
  if (!paRide(x) && !(A === 'tauschen' && paRide(y))) return no(`Am ${DAYS[d.i]} ist keine Einheit geplant.`);
  const mode = A === 'tauschen' || paRide(y) ? 'swap' : 'move', Pc = coPuCl(Bc), Pn = coPuCl(Bn), clean = u => { const q = {...unsplit(u), moved:true}; delete q.from; delete q.wpRep; return q; };
  const ziel = (Q, i, u) => { Q[i] = u; }, src = d.W.cur ? Pc : Pn, dst = d.W.cur ? Pn : Pc;
  ziel(dst, z.i, clean(x)); ziel(src, d.i, mode === 'swap' ? clean(y) : {...REST});
  /* keine harte Einheit in eine Erholungs- oder Taperwoche (PU2); Long Ride und Fitness-Check zählen dort als hart (F3) */
  const ruhig = Wx => coWuPh(Wx.w).key === 'taper' || coPuRec(Wx.w), hart = q => coWuHart(q) || coWuH2(q);
  const hartIn = (Wx, P0, P1) => P1.some((q, k) => hart(q) && !hart(P0[k])) && ruhig(Wx);
  if (hartIn(C.W, Bc, Pc) || hartIn(N.W, Bn, Pn)) return no('In eine Erholungs- oder Taperwoche legt der Coach keine harte Einheit.');
  /* kein zweiter Long Ride in einer Woche */
  const lr = P => P.filter(q => q && q.m > 0 && q.t === 'long').length;
  if (lr(Pc) > Math.max(1, lr(Bc)) || lr(Pn) > Math.max(1, lr(Bn))) return no('Damit hätte eine Woche zwei Long Rides. Der Coach legt nur einen Long Ride in eine Woche.');
  if (coWuMin(Pc) + coWuMin(Pn) > coWuMin(Bc) + coWuMin(Bn)) return no('Damit hätten beide Wochen zusammen mehr Trainingszeit als geplant.');
  const plus = coPuMasters() ? CO_PU_PLUS_M : CO_PU_PLUS, plan0 = S.plan; let g = '';
  try {
    coPuSim = {[N.W.w]:Pn}; S.plan = Pc;
    const lbl = Wx => Wx.cur ? 'Für diese Woche geht das nicht. ' : 'Für die nächste Woche geht das nicht. ';
    for (const [Wx, P, B] of [[C.W, Pc, Bc], [N.W, Pn, Bn]]) {
      const g1 = coWuGrenz(Wx, P, B, ruhig(Wx) ? undefined : {plus, basis:coWuMin(B)}); if (g1) { g = lbl(Wx) + g1; break; }
    }
  } finally { coPuSim = null; S.plan = plan0; }
  if (g) return no(g);
  const ds = coWuDs(d.W, d.i), dz = coWuDs(z.W, z.i), w11 = coWuW11([ds, dz], A, {W:C.W, P:Pc}); if (w11.block) return no(w11.block);
  const tg = q => DAYS[q.i] + (q.W.cur ? '' : ' nächste Woche');
  const ex = {k:'xw', wn:N.W.w, ic:C.i, jn:N.i, uc:Pc[C.i], un:Pn[N.i]};
  return {ok:true, typ:'plan', aktion:A, titel:mode === 'swap' ? `${tg(d)} und ${tg(z)} tauschen` : `${x.t === 'long' ? 'Long Ride' : 'Einheit'} auf ${tg(z)} legen`, grund:coWuGrund(a.grund) || CO_PU_FIX.xw,
    zeilen:[...coWuZeilen(C.W, Pc, Bc), ...coWuZeilen(N.W, Pn, Bn)], sum:[coPuSum('Diese Woche', Bc, Pc), coPuSum('Nächste Woche', Bn, Pn)],
    hin:coPuUniq([...coWuHin(C.W, Pc, Bc), ...coWuHin(N.W, Pn, Bn), ...w11.hin]), ex, ant:a, hw:0, r6:w11.r6, zt:[ds, dz], sig:JSON.stringify([A, 'xw', S.wk, Bc.map(paSig), Bn.map(paSig), Pc.map(paSig), Pn.map(paSig)])};
}
function coPuXEx(ex){
  S.plan[ex.ic] = {...ex.uc}; try { woClearCur(); } catch (e) { elog(e); }
  woAdd(ex.wn, {op:'set', i:ex.jn, base:coWuPreSig(ex.wn, ex.jn), u:{...ex.un}});
  note(`${DAYS[ex.ic]} und Woche ${ex.wn} getauscht`, 'Auf deine Frage hin wurden Einheiten zwischen dieser und der nächsten Woche getauscht. Nachholen ist nicht nötig.', -1);
  save();
}

/* ---------- PU5: Erholungswoche verschieben ---------- */
/* nächste Erholungswoche des Rhythmus ab der kommenden Woche (ohne Tapering, ohne selbst eingelegte) */
function coPuRecNext(p){ try { const ph = phases(p), tot = ph[ph.length - 1].to; for (let w = S.wk + 1; w <= tot; w++) { const P = ph.find(x => w >= x.from && w <= x.to); if (P && P.key !== 'taper' && recWk(p, w) && !(p.recW || []).includes(w)) return w; } } catch (e) { elog(e); } return 0; }
/* längste Folge von Belastungswochen bis Planende (Erholungs- und Taperwochen unterbrechen) */
function coPuLauf(p){
  try { const ph = phases(p), tot = ph[ph.length - 1].to; let m = 0, c = 0;
    for (let w = 1; w <= tot; w++) { const P = ph.find(x => w >= x.from && w <= x.to) || {}; const last = P.key === 'taper' || !!P.rec || recWk(p, w) || (p.recW || []).includes(w); if (last) c = 0; else { c++; if (w >= S.wk && c > m) m = c; } }
    return m; } catch (e) { elog(e); return 99; }
}
function coPuErh(a){
  const no = g => coPuNo(a, g), p = S.p, r = a.richtung; if (!p) return no('Ohne Plan kann ich nichts ändern.');
  if (!['vor', 'zurueck'].includes(r)) return no('Soll die Erholungswoche früher oder später kommen? Sag es bitte genauer.');
  const e = coPuEntl(); if (e && r !== 'vor') return no(e === 'jung' ? CO_PU_TXT.jungErh : CO_PU_TXT[e]);
  const R = coPuRecNext(p); if (!R) return no('Bis zum Tapering steht keine Erholungswoche mehr im Plan, die sich verschieben lässt.');
  const L = Array.isArray(p.recMv) ? p.recMv.filter(m => m && Number.isInteger(m.von) && Number.isInteger(m.nach)) : [], alt = L.find(m => m.nach === R), von = alt ? alt.von : R;
  const T = r === 'vor' ? S.wk + 1 : R + 1, tot = coWuTot(), ph = coWuPh(T);
  if (r === 'vor' && T >= R) return no('Die nächste Woche ist schon eine Erholungswoche.');
  if (T > tot || ph.key === 'taper') return no('Danach beginnt das Tapering. Die Erholungswoche kann nicht später kommen.');
  if (r === 'zurueck' && T - von > 1) return no('Die Erholungswoche liegt schon eine Woche später. Weiter nach hinten schiebt der Coach sie nicht.');
  if ((p.recW || []).includes(T) || recWk(p, T) || ph.rec) return no('In dieser Woche ist schon Erholung geplant.');
  const L2 = [...L.filter(m => m !== alt), ...(T === von ? [] : [{von, nach:T}])], p2 = {...p, recMv:L2};
  const lim = coPuMasters() ? 3 : 4, n = coPuLauf(p2);
  if (r === 'zurueck' && n > lim) return no(`Dann stünden ${n} Belastungswochen am Stück. Mehr als ${lim} plant der Coach nicht ohne Erholung.`);
  /* Korrektur F2: auch beim Vorziehen höchstens lim Belastungswochen am Stück; sonst eine zusätzliche Erholungswoche (die geplante bleibt) */
  /* nur ablehnen, wenn das Vorziehen die längste Folge tatsächlich verlängert (nicht bei einer schon zu langen Folge im Grundplan) */
  if (n > lim && n > coPuLauf(p)) { let gegen = null; try { const q = coWuPruef({aktion:'erholungswoche', tag:'keiner', nach:'keiner', minuten:0, thema:'plan', grund:''}, {ohneGegen:true}); gegen = q.ok ? q : null; } catch (er) { elog(er); }
    return coPuNo(a, gegen ? `Wird die Erholungswoche vorgezogen, stünden danach ${n} Belastungswochen am Stück. Ich lege dir stattdessen eine zusätzliche Erholungswoche ein, die geplante bleibt.` : `Wird die Erholungswoche vorgezogen, stünden danach ${n} Belastungswochen am Stück. Mehr als ${lim} plant der Coach nicht ohne Erholung.`, {gegen}); }
  const wk = w => { try { return genWeek({...p}, w); } catch (er) { elog(er); return []; } }, wk2 = w => { try { return genWeek(p2, w); } catch (er) { elog(er); return []; } };
  const lbl = w => w === S.wk + 1 ? 'Nächste Woche' : `Woche ${w}`, [w1, w2] = [Math.min(R, T), Math.max(R, T)];
  return {ok:true, typ:'plan', aktion:'erholung_schieben', titel:r === 'vor' ? 'Erholungswoche vorziehen' : 'Erholungswoche eine Woche später', grund:coWuGrund(a.grund) || CO_PU_FIX.erholung_schieben,
    zeilen:[`Woche ${T} wird die Erholungswoche mit etwa einem Drittel weniger Umfang, Woche ${R} eine normale Trainingswoche.`],
    sum:[coPuSum(lbl(w1), wk(w1), wk2(w1)), coPuSum(lbl(w2), wk(w2), wk2(w2))], hin:[], ex:{k:'recmv', L:L2, R, T}, ant:a, hw:0, zt:[], sig:JSON.stringify(['erholung_schieben', R, T, p.recMv || [], p.recW || []])};
}
function coPuErhEx(ex){
  S.p.recMv = ex.L.map(m => ({von:m.von, nach:m.nach})); if (!S.p.recMv.length) delete S.p.recMv;
  if (S.d) { if (S.p.recMv) S.d.recMv = S.p.recMv; else delete S.d.recMv; }
  try { _psC.clear(); _fpC.clear(); } catch (e) { elog(e); }
  note('Erholungswoche verschoben', `Woche ${ex.T} ist jetzt die Erholungswoche, Woche ${ex.R} eine normale Trainingswoche.`, -2); save();
}

/* ---------- PU3: Termin verschieben (Event-Prüfstrecke) ---------- */
/* neues Datum: MM-TT (nächstes Vorkommen ab heute) oder ±Tage zum bisherigen Datum; '' wenn ungültig */
function coPuDatum(d, cur){
  const s = String(d || ''); let m = /^([+-])(\d{1,3})$/.exec(s);
  if (m) { const n = +m[2] * (m[1] === '-' ? -1 : 1); return Math.abs(n) >= 1 && Math.abs(n) <= 365 ? addD(cur, n) : ''; }
  m = /^(\d{2})-(\d{2})$/.exec(s); if (!m) return '';
  const t = iso(0), y = +t.slice(0, 4);
  for (let k = 0; k < 2; k++) { const ds = `${y + k}-${m[1]}-${m[2]}`, dt = new Date(ds + 'T12:00:00'); if (isNaN(dt) || lstr(dt) !== ds) return ''; if (ds >= t) return ds; }
  return '';
}
function coPuTermin(a){
  const no = (g, x) => coPuNo(a, g, x), p = S.p;
  if (!p || p.goal !== 'event') return no('In deinem Plan gibt es kein Event, das sich verschieben lässt.');
  if (coPuEntl()) return no(CO_PU_TXT.evJung, {fn:'evedit', fnFest:1, fnZ:''}); /* D4: kein zweiter, fast gleicher Satz */
  const E = coPuEvs().find(e => e.id === a.event); if (!E) return no('Welches Event meinst du? Nenn es bitte genauer.', {fn:'evedit', fnFest:1});
  const nd = coPuDatum(a.datum, E.date); if (!nd) return no('Auf welchen Tag soll das Event? Nenn bitte das neue Datum.');
  if (nd === E.date) return no('Das Event liegt schon an diesem Tag.');
  const e0 = evGet(E.ev, true); if (!e0) return no('Welches Event meinst du? Nenn es bitte genauer.', {fn:'evedit', fnFest:1});
  const err = evCheckF({id:E.ev, main:E.ev === 'main', name:e0.name || 'Event', date:nd, dist:e0.dist || '', hm:e0.hm || '', prio:e0.prio, myT:'', lim:'', link:''}); if (err) return no(err);
  let P = null; try { P = evPropCalc(E.ev, {date:nd}); } catch (er) { elog(er); } if (!P || !P.p1) return no('Das kann ich gerade nicht berechnen. Ändere das Datum bitte in der Event-Liste.', {fn:'evedit', fnFest:1});
  /* PU3: nach vorn in eine laufende Taperwoche oder unter 14 Tage nur mit ausdrücklicher Bestätigung; Korrektur F5: nach hinten während
     des Taperings ebenso (danach beginnt wieder Training vor dem Tapering) */
  const tpIn = q0 => { try { const q = phases(q0).find(x => S.wk >= x.from && x.to >= S.wk); return !!q && q.key === 'taper'; } catch (er) { elog(er); return false; } };
  const vor = nd < E.date && (ddiff(iso(0), nd) < 14 || tpIn(P.p1)), nach = nd > E.date && tpIn(p), conf = vor || nach;
  /* Warnungen in der Sprache der App; Quellenangaben (etwa Bosquet et al.) unter „Mehr“ (D3) */
  const hin = [], mehr = [];
  P.warns.forEach(w => { const S1 = String(w.t).split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ„“"])/); const q = S1.filter(x => /et al\.|Metaanaly|meta-analys/i.test(x)); hin.push(S1.filter(x => !q.includes(x)).join(' ')); mehr.push(...q); });
  if (vor) hin.push(evL('Das Event rückt so nah, dass die Vorbereitung kürzer wird. Bitte bestätige, dass du das so willst.', 'The event moves so close that your preparation gets shorter. Please confirm that this is what you want.'));
  if (nach) hin.push(evL('Du bist schon im Tapering. Rückt das Event nach hinten, kommt davor wieder normales Training und danach ein neues Tapering. Bitte bestätige, dass du das so willst.', 'You are already tapering. If the event moves later, normal training comes back first and then a new taper. Please confirm that this is what you want.'));
  /* Korrektur F4: Wochenminuten und harte Einheiten vorher/nachher für diese und nächste Woche (aus dem neuen Plan) */
  const t = todayIdx(), sum = [];
  try { const nw = genWeek(P.p1, S.wk), Pc = S.plan.map((x, i) => i > t && !(S.done && S.done[i]) && nw[i] ? nw[i] : x); sum.push(coPuSum('Diese Woche', S.plan, Pc));
    if (S.wk + 1 <= coWuTot()) sum.push(coPuSum('Nächste Woche', genWeek(p, S.wk + 1), genWeek(P.p1, S.wk + 1))); } catch (er) { elog(er); }
  /* D3: Wochen nur zusammengefasst */
  const n = P.weeks.length, zl = [`Datum: ${fmt(E.date)} → ${fmt(nd)}`, n === 1 ? '1 Woche ändert sich' : n ? `${n} Wochen ändern sich` : 'An den kommenden Einheiten ändert sich nichts.'];
  return {ok:true, typ:'plan', aktion:'termin_verschieben', titel:'Event verschieben', evN:e0.name || 'Event', grund:coWuGrund(a.grund) || CO_PU_FIX.termin_verschieben, zeilen:zl, sum, hin, hinL:1, mehrL:mehr, conf,
    ex:{k:'ev', id:E.ev, date:nd}, ant:a, hw:0, zt:[], sig:JSON.stringify(['termin_verschieben', E.ev, E.date, nd, p.eventDate, (p.subs || []).map(s => [s.id, s.date, s.prio]), conf])};
}
const coPuTitel = r => evL(`„${r.evN}“ verschieben`, `Move “${r.evN}”`);
function coPuTerminEx(r){
  const P = (() => { try { return evPropCalc(r.ex.id, {date:r.ex.date}); } catch (e) { elog(e); return null; } })(); if (!P) return render();
  delete P.p1; evProp = P; evCoTag = 1;
  try { evAccept(); } catch (e) { elog(e); } finally { evCoTag = 0; }
  if (evUndo && evUndo.tag) { evUndo.h = coPuHash(); const T = coWuTag(); T.acc = [...T.acc, {d:iso(0), z:[], e:0, h:0, a:r.aktion}].slice(-20); coPuMerk(r, evUndo.k); }
  try { save(); } catch (e) { elog(e); }
  render();
}

/* ---------- PU0: Rückgängig bis Tagesende ---------- */
/* Prüfsumme des Stands nach der Änderung: Plan (Signaturen und Sperren), Wochen-Änderungen, Erholungswochen, Events, Fahrten */
function coPuHash(){
  const p = S.p || {}, t = JSON.stringify([(S.plan || []).map(x => [paSig(x), !!(x && x.blocked)]), S.ov || null, S.blocked || null, p.recW || null, p.recMv || null, p.eventDate || '', (p.subs || []).map(s => [s.id, s.date, s.prio]), S.done || null, S.actual || null, (S.man || []).length]);
  let h = 2166136261; for (let k = 0; k < t.length; k++) { h ^= t.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; } return h;
}
/* neue Planänderung (bekommt die Kachel „Rückgängig“ bis Tagesende) */
const coPuNeu = r => !!r && !!r.ex && ['pu', 'xw', 'recmv', 'ev'].includes(r.ex.k);
const CO_PU_ART = {pu:'Woche umgebaut', xw:'Einheiten über die Wochengrenze getauscht', recmv:'Erholungswoche verschoben', ev:'Event verschoben'};
function coPuMerk(r, k){
  const key = k || (bkUndo && bkUndo.k) || ''; if (!key) return;
  S.coach = S.coach || {}; S.coach.pu = {d:iso(0), k:key, t:r.ex.k, h:coPuHash()};
}
function coPuOk(){
  try { const u = S.coach && S.coach.pu; if (!u || typeof u !== 'object' || u.d !== iso(0) || typeof u.k !== 'string' || !u.k || !CO_PU_ART[u.t]) return null; return u.h === coPuHash() ? u : null; } catch (e) { elog(e); return null; }
}
function coPuUndoUi(){
  const u = coPuOk(); if (!u) return '';
  if (bkUndo && bkUndo.k === u.k) bkUndoKarte = 1; /* keine zweite Leiste */
  if (evUndo && evUndo.k === u.k) evUndoKarte = 1;
  return `<div class="mb-3 p-3" id="fx-copuu" style="background:var(--tint);border:1px solid var(--line)"><p class="text-sm font-semibold">${CO_PU_ART[u.t]}</p><p class="mt-1 text-xs" style="color:var(--mute)">Heute vom Coach geändert. Rückgängig geht bis heute Abend, solange du am Plan nichts anderes änderst.</p><div class="mt-2">${coWuB('coPuUndo()', 'Rückgängig', false)}</div></div>`;
}
function coPuUndo(){
  const u = coPuOk(); if (!u) return render();
  coWuSt = {st:'leer', txt:'', open:false};
  if (evUndo && evUndo.k === u.k && evUndo.pid === S.pid) { delete S.coach.pu; const T = coWuTag(); const k = T.acc.map(q => q && q.a).lastIndexOf('termin_verschieben'); if (k >= 0) T.acc.splice(k, 1); save(); return evUndoGo(); }
  if (bkUndo && bkUndo.k === u.k && !bkUndo.zu) return bkUndoGo();
  bkRestore(u.k);
}

/* ---------- Anzeige ---------- */
function coPuSumUi(r){
  if (!Array.isArray(r.sum) || !r.sum.length) return '';
  const en = lang() === 'en', d = m => { const t = mm(m); return en ? t.replace(/ Std\.$/, '\u00a0h').replace(/ Min\.$/, '\u00a0min') : t; }, nb = en ? '\u00a0' : ' '; /* D5 */
  const lb = l => en ? ({'Diese Woche':'This week', 'Nächste Woche':'Next week'}[l] || String(l).replace(/^Woche /, 'Week ')) : l;
  return `<ul class="mt-2 space-y-0.5 text-sm" id="fx-copusum" data-noi18n>${r.sum.map(q => `<li>${esc(`${lb(q.lbl)}: ${d(q.min[0])} →${nb}${d(q.min[1])} · ${en ? 'hard sessions' : 'harte Einheiten'} ${q.hart[0]} →${nb}${q.hart[1]}`)}</li>`).join('')}</ul>`;
}
function coPuConfUi(r){
  if (!r.conf) return '';
  return `<label class="mt-2 flex items-center gap-2 text-sm" style="min-height:44px"><input type="checkbox" id="coPuConf" style="width:22px;height:22px;flex:none" ${coPuConf ? 'checked' : ''} onchange="coPuConf=this.checked;render()"><span>Ich habe die Warnung gelesen und will trotzdem verschieben.</span></label>`;
}

/* D1: Vorschlag mit zwei gleich großen Kacheln (wie 48k): „Übernehmen“ (Hauptknopf, bei offener Bestätigung gesperrt) und „Plan so lassen“ */
function coPuKa(r, g){
  const zu = r.conf && !coPuConf, l = r.typ === 'reise' ? 'Reise eintragen' : 'Übernehmen';
  const take = zu ? {l, h:`<button class="btn coaw" aria-disabled="true" style="opacity:.55">${esc(l)}</button>`} : coKaBtn(`coWuTake(${g ? 1 : 0})`, l, true);
  return coKa([take, coKaBtn('dfxWuLass()', 'Plan so lassen', false)], {id:g ? 'fx-cowuka-g' : 'fx-cowuka'}).replace('class="cokach', 'style="--cokn:2" class="cokach');
}
/* D3: Quellen der Event-Warnungen aufklappbar */
function coPuMehrUi(r){
  if (!Array.isArray(r.mehrL) || !r.mehrL.length) return '';
  return `<details class="wsec mt-2 text-sm" id="fx-copumehr"><summary style="min-height:44px;padding:0;gap:6px;color:var(--mute)"><span>Mehr</span><span class="wchev" aria-hidden="true" style="display:flex">${svgI('<path d="M6 9l6 6 6-6"/>', 16)}</span></summary><p class="mt-1" data-noi18n>${esc(r.mehrL.join(' '))}</p></details>`;
}
