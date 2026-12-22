/* ---------- F73: Pendeln nach einer bewerteten Fahrt ausgeschaltet ----------
   exeP[w-i] (Hin- und Rückweg) bleibt immer unverändert gesichert, exe[w-i] wird daraus abgeleitet. Steht das Pendeln nicht mehr im Plan,
   trägt exe[w-i] teilAus:1, partial ist false, dazu ta (Kennung des Plantags, aus dem gerechnet wurde), dn (1 = Haken von hier gesetzt) und
   ohne Note tg: 'kurz' (locker, unter 75 % der neuen Dauer), 'iv' (Intervalltag ohne Intervalle gefahren), 'i' (Intervalle lagen im gefahrenen
   Teil), 'ohne' (Sekundenreihe fehlt). Schwellen: App-Konventionen. Ein Pendeltag, dessen beide Teile gefahren sind, behält seinen Tageswert (parts bleibt).
   exeTeilSync läuft am Anfang von render() und rechnet nur, wenn Plan und Bewertung nicht mehr zusammenpassen. */
const EXE_TEIL_V = .75;
const EXE_TEIL_U = {kurz:'T1', iv:'T2', i:'T3', ohne:'T3'};
const exeTeilDau = (m, L) => { m = Math.round(m); return m <= 90 ? m + (L ? (m === 1 ? ' minute' : ' minutes') : m === 1 ? ' Minute' : ' Minuten') : L ? mm(m).replace('Std.', 'h') : mm(m); };
/* Vorwoche nur, wenn sie zum offenen Plan gehört; ältere Stände ohne pid gelten als unbekannt */
const exeTeilVor = w => { const q = S.prevPlan; return q && q.w === w && q.pid && q.pid === S.pid ? q : null; };
const exeTeilPlan = (w, i) => w === S.wk ? (S.plan || [])[i] || null : ((exeTeilVor(w) || {}).plan || [])[i] || null;
const exeTeilDone = w => { if (w === S.wk) return (S.done = S.done || {}); const q = exeTeilVor(w); return q ? (q.done = q.done || {}) : null; };
/* Pendeln aus, obwohl ein Teil bewertet ist? Ist der Plantag nicht mehr bekannt (ältere Woche), zählt die gespeicherte Bewertung */
function exeTeilIst(w, i){
  if (!exePArr(w, i).some(Boolean)) return false; const x = exeTeilPlan(w, i);
  return x ? !x.parts : !!((S.p.exe || {})[w + '-' + i] || {}).teilAus;
}
const exeTeilRid = (w, i, id) => !!id && exeTeilIst(w, i) && exePArr(w, i).some(e => e && e.rid === id);
/* a: Einheit am Stück, r: wieder Ruhetag, n: gesperrt, krank, verschoben, Check, Event (dann entfällt nur „fehlt noch“) */
function exeTeilArt(x){
  if (x.blocked || x.held || x.moved || (!x.feelNur && ['sick', 'neck', 'inj'].includes(x.feel)) || x.t === 'test' || x.t === 'race') return 'n';
  return x.m > 0 && x.t !== 'rest' ? 'a' : 'r';
}
const exeTeilSig = (w, i, x) => [exeTeilArt(x), x.t, x.m, x.lo, x.hi, x.n, x.iv ? 1 : 0, ...exePArr(w, i).map(e => e ? (e.rid || '') + '/' + (e.sec || 0) : '-')].join('|');
/* Folge aus dem Empfinden (Kürzen der nächsten harten Einheit) in beide Richtungen mitnehmen */
const exeTeilAdj = o => o && o.soft && /^(Deshalb|Vorschlag:)/.test(o.adj || '') ? o.adj : '';
const exeTeilActs = o => ((o && o.acts) || []).filter(a => a && /^mfSoften\(/.test(a[1] || ''));
/* Tag am Stück aus einer gefahrenen Teilstrecke: Note nur bei lockerer Einheit ab 75 % der neuen Dauer */
function exeTeilGanz(x, pe, old){
  const s = mfStream(pe.rid), a = {...(pe.a || {}), ...(pe.ah || {}), ...(mfRide(pe.rid) || {}), id:pe.rid, n:pe.n, day:pe.day || (pe.a && pe.a.day), sec:pe.sec, km:pe.km || 0, tss:pe.tss, np:pe.np};
  const P = pe.hasP && s ? s.p : null, lock = EXST.includes(x.t) && !x.iv, dr = pe.sec / 60 / Math.max(1, x.m);
  const tg = !lock ? (pe.x && pe.x.iv ? 'i' : 'iv') : dr < EXE_TEIL_V ? 'kurz' : pe.hasP && !P ? 'ohne' : '';
  const e = {...exeEval(x, a, P, S.p.ftp, pe.hr), ...vzCarry(pe)}, D = exeTeilDau(pe.sec / 60, 0);
  if (!tg) { if (!e.adj) e.adj = e.verdict === 'over' ? 'Der Plan bleibt unverändert. Fahr die nächste lockere Einheit bewusst ruhig.' : 'Der Plan läuft wie vorgesehen weiter.'; }
  else {
    ['ivz', 'ivh', 'avS', 'hm'].forEach(k => { delete e[k]; });
    const zu = lock && pe.verdict === 'over'; /* zu schnell gefahren: dieser Hinweis bleibt */
    Object.assign(e, {tg, score:null, grade:'Erledigt', verdict:zu ? 'over' : 'ok', hasP:!!pe.hasP, iv:null, ivT:null, f:{}, ftpEst:null, hrk:zu ? pe.hrk || null : null, hrc:zu ? pe.hrc || null : null, hrNeed:false, rm:{u:EXE_TEIL_U[tg], v:0, lob:0},
      msgs:[D + (tg === 'kurz' ? ' gefahren, kürzer als geplant.' : tg === 'iv' ? ' gefahren, ohne die Intervalle.' : ' gefahren.'), ...(zu ? (pe.msgs || []).filter(m => /zu schnell unterwegs|^Locker heißt locker|^Geplant war eine lockere|^Dein Puls lag/.test(m)) : [])],
      adj:tg === 'ohne' ? 'Der Plan läuft wie vorgesehen weiter.' : 'Nachholen musst du nichts.'});
  }
  const k = exeTeilAdj(old); if (k) e.adj = k; e.acts = exeTeilActs(old);
  return e;
}
/* Bewertung eines Tages ohne Pendeln ableiten und speichern */
function exeTeilAus(w, i, neu){
  const k = w + '-' + i, arr = exePArr(w, i), have = arr.filter(Boolean), old = S.p.exe[k], x = exeTeilPlan(w, i);
  /* eine spätere Fahrt erfüllt die Einheit, oder die Bewertung wurde entfernt: alte Teile nicht wieder hervorholen */
  if (!old ? !neu : !old.parts && !old.teilAus) return old || null;
  if (!x && old && !old.parts && old.rid === have[0].rid && have.length === 1) return old;
  const ta = x ? exeTeilSig(w, i, x) : (old || {}).ta, art = x ? exeTeilArt(x) : 'n', beide = arr.length > 1 && have.length === arr.length, dn = exeTeilDone(w);
  let c = null;
  if (art === 'a' && !beide) {
    if (!(have[0].sec >= MF_MIN)) { exeTeilHakenWeg(w, i, old); delete S.p.exe[k]; return null; } /* unter 10 Minuten: keine Einheit, der Tag bleibt offen */
    /* Pulsgrenzen geändert, die Reihe ist aber inzwischen gelöscht: vorhandene Note behalten */
    if (old && old.teilAus && old.ta === ta && old.score != null && have[0].hasP && !mfStream(have[0].rid)) return old;
    c = exeTeilGanz(x, have[0], old);
  } else {
    /* wieder Ruhetag: Die Fahrt ist eine Zusatzfahrt */
    if (art === 'r' && w === S.wk) { let n = 0; have.forEach(pe => { const q = mfRide(pe.rid), s = q && mfCand([q.id]); if (!q) return; if (!(S.p.extra || {})[q.id] && s) exeExtra(mfAttach({...q}, s), s.P, s.hist); if ((S.p.extra || {})[q.id]) n++; });
      if (n === have.length) { exeTeilHakenWeg(w, i, old); delete S.p.exe[k]; return null; } }
    c = exeTeilTag(w, i, {x:art === 'a' ? x : null});
  }
  c.teilAus = 1; c.partial = false; c.ta = ta; c.at = Math.max(...have.map(e => e.at || 0)) || Date.now();
  ['rpe', 'feel', 'soft', 'aeK'].forEach(q => { if (old && old[q] != null) c[q] = old[q]; });
  if (old && old.teilAus && old.dn != null) c.dn = old.dn;
  else if (art === 'a' && dn && hasStarted(S.p)) { c.dn = dn[i] ? 0 : 1; dn[i] = true; }
  S.p.exe[k] = c; return c;
}
/* Haken: nur der hier gesetzte wird zurückgenommen. exeTeilAuto: Haken von heute stammt von hier (Pendeln bleibt umschaltbar) */
function exeTeilHakenWeg(w, i, e){ const d = e && e.teilAus && e.dn === 1 ? exeTeilDone(w) : null; if (d && d[i]) d[i] = false; }
const exeTeilAuto = i => { const e = ((S.p && S.p.exe) || {})[S.wk + '-' + i]; return !!(e && e.teilAus && e.dn === 1); };
function exeTeilTick(i){ const e = ((S.p && S.p.exe) || {})[S.wk + '-' + i]; if (e && e.teilAus) e.dn = 0; }
/* Zuordnung der Fahrten (mf) auf den Tag bzw. zurück auf den Teil umschreiben */
function exeTeilSid(w, i, aus){
  const r = (S.p.mf && S.p.mf.r) || {}, k = w + '-' + i;
  exePArr(w, i).forEach((e, p) => { const q = e && e.rid ? r[e.rid] : null; if (!q) return; if (aus && q.sid === k + '-' + p) q.sid = k; else if (!aus && q.sid === k) q.sid = k + '-' + p; });
}
/* Plan und Bewertung abgleichen. true, wenn sich etwas geändert hat (dann ist gespeichert) */
function exeTeilSync(){
  let ch = false;
  try {
    const p = S.p; if (!p || !p.exeP || !S.plan || S.step !== 0 || !hasStarted(p)) return false; p.exe = p.exe || {};
    Object.keys(p.exeP).forEach(k => {
      const [w, i] = k.split('-').map(Number), x = exeTeilPlan(w, i), have = exePArr(w, i).filter(Boolean), e = p.exe[k]; if (!x || !have.length) return;
      if (!x.parts) {
        if (!e || (!e.parts && !e.teilAus) || (e.teilAus && e.ta === exeTeilSig(w, i, x))) return;
        exeTeilSid(w, i, true); exeCombine(w, i);
      } else {
        if (e ? e.parts && !e.teilAus : !have.every(q => q.grade && Array.isArray(q.msgs))) return;
        exeTeilHakenWeg(w, i, e); exeTeilSid(w, i, false); have.forEach(q => { if (q.rid) mfExtraOff(q.rid); });
        const c = exeTeilTag(w, i, null); c.at = Math.max(...have.map(q => q.at || 0)) || c.at;
        /* inzwischen erfüllte eine andere Fahrt die Einheit: neu zuordnen */
        if (e && !e.teilAus && e.rid && !have.some(q => q.rid === e.rid)) mfResolve(dstr(i), {force:1, re:1});
      }
      ch = true; const day = have[0].day || (have[0].a && have[0].a.day); if (day) mfLbFix(day);
    });
    if (ch) save();
  } catch (e) { elog(e); }
  return ch;
}
