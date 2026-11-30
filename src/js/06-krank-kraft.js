/* ---------- F48: Kraft und Mobilität nach einer Krankmeldung (Fachregeln claude/f48-fachregeln.md, R1–R15, E1, E2) ----------
   Eine Quelle für alle Anzeigen (R1): sickStrPause(Datum) entscheidet, ob Kraft und Mobilität an einem Tag pausieren, sickMaps()
   wendet das auf die Kraft- und Mobilitätstage einer Woche an (Heute-Karte, Wochenplan, Coach-Paket, Push, Kalender, Wochenrückblick).
   Gezählt wird nach Kalenderdatum, auch über die Wochengrenze (R4). Tag 0 = letzter gemeldeter Tag.
   - krank: keine Kraft an Tag 0 bis +2, Mobilität Tag 0 keine, Tag +1/+2 sanft und freiwillig (R2, R3)
   - leicht erkältet: keine Kraft an Tag 0 und +1, Mobilität Tag 0 freiwillig (R5)
   - Schmerzen oder verletzt: keine Kraft und keine Mobilität, solange die Meldung aktiv ist, höchstens 14 Tage (R6, E1, wie coIll)
   - richtig platt und etwas müde lösen nichts aus (R7)
   Erste Krafteinheit nach der Pause mit je einem Satz weniger (R11–R13, E2). Nichts wird gespeichert (R8, R14): Rücknahme der
   Meldung stellt alles sofort wieder her, bereits erledigte Kraft und Mobilität bleiben stehen. */
const SICK_LV = ['sick', 'neck', 'inj'];
const sickIdx = ds => (dOnly(ds).getDay() + 6) % 7;
/* Meldungen mit Datum: laufende Woche, Vorwoche, p.sickNext (nur wenn die Vorwoche fehlt), Verletzung aus dem Coach-Speicher */
function sickReps(){
  const p = S.p, out = []; if (!p || !p.start || !S.plan) return out;
  const add = (P, w) => (P || []).forEach((x, i) => { if (x && SICK_LV.includes(x.feel)) out.push({d:addD(wkStart(p, w), i), lv:x.feel, warn:x.n === 'Ruhetag (Warnzeichen)'}); });
  add(S.plan, S.wk); const pp = S.prevPlan; if (pp && pp.w === S.wk - 1) add(pp.plan, pp.w);
  const c = p.sickNext; /* richtig platt (heavy) ist keine Krankheit (R7) */
  if (c && c.w === S.wk && (c.lv === 'sick' || c.lv === 'neck') && Array.isArray(c.d) && c.d.length) { const d0 = addD(wkStart(p, c.w), c.lv === 'sick' ? c.d[c.d.length - 1] - 2 : c.d[0] - 1); if (!coAt(d0)) out.push({d:d0, lv:c.lv}); }
  const j = (S.coach && S.coach.inj) || {}; /* zurückgenommene Meldung (Tag noch im Plan, aber ohne „Schmerzen“) zählt nicht */
  if (j.last) { const a = coAt(j.last); if (!a || (a.x && a.x.feel === 'inj')) out.push({d:j.last, lv:'inj', warn:!!(a && a.x && a.x.n === 'Ruhetag (Warnzeichen)')}); }
  return out;
}
/* Ende der Verletzungspause zu einer Meldung: „Heute geht es wieder“ (ab diesem Tag frei) oder nach 14 Tagen (R6: nie länger) */
function sickInjEnd(d){ const ok = ((S.coach && S.coach.inj) || {}).ok, e = addD(d, 15); return ok && ok >= d && ok < e ? ok : e; }
/* Pause an einem Tag: null oder {lv, k (Tag seit Meldung), mob:'off' | 'gentle' | 'opt' | null, bis (erster freier Tag)}, bei
   Schmerzen zusätzlich warn, wenn vor diesem Tag in derselben Pause ein „Ruhetag (Warnzeichen)“ (48g) liegt (Befund W2) */
function sickStrPause(ds, R){
  try {
    R = R || sickReps(); if (!ds || !R.length) return null;
    const last = lv => R.filter(r => r.lv === lv && r.d <= ds).reduce((a, r) => !a || r.d > a ? r.d : a, null);
    const inj = last('inj'); if (inj && ds < sickInjEnd(inj)) { const z = {lv:'inj', k:ddiff(inj, ds), mob:'off', bis:sickInjEnd(inj)};
      if (R.some(r => r.lv === 'inj' && r.warn && r.d < ds && ds < sickInjEnd(r.d))) z.warn = true; return z; }
    const sk = last('sick'), nk = last('neck'), a = sk && ddiff(sk, ds) <= 2 ? ddiff(sk, ds) : null, b = nk && ddiff(nk, ds) <= 1 ? ddiff(nk, ds) : null;
    if (a == null && b == null) return null;
    const bis = [a != null ? addD(sk, 3) : null, b != null ? addD(nk, 2) : null].filter(Boolean).sort().pop();
    if (a != null) return {lv:'sick', k:a, mob:a === 0 ? 'off' : 'gentle', bis};
    return {lv:'neck', k:b, mob:b === 0 ? 'opt' : null, bis};
  } catch (e) { elog(e); return null; }
}
/* Letztes Pausenende am oder vor ds (R11) */
function sickEnd(ds, R){
  let E = null; (R || sickReps()).forEach(r => { if (r.d > ds) return; const e = r.lv === 'sick' ? addD(r.d, 3) : r.lv === 'neck' ? addD(r.d, 2) : sickInjEnd(r.d); if (e <= ds && (!E || e > E)) E = e; });
  return E;
}
const sickKey = (p, ds) => { const n = ddiff(p.start, ds); return `${p.start}|${Math.floor(n / 7) + 1}|${n % 7}`; };
/* Geplante Krafteinheit an einem Tag der laufenden oder einer späteren Woche (ohne Pausentage), mit Zwischenspeicher je Woche */
function sickPlanned(p, ds, C){
  const n = ddiff(p.start, ds), w = Math.floor(n / 7) + 1, i = n % 7; if (n < 0 || w < S.wk) return false;
  if (!(w in C)) { const sw = strWeek; try { C[w] = strOf(p, w, w === S.wk ? S.plan : genWeek(p, w)) || {}; } catch (e) { elog(e); C[w] = {}; } strWeek = sw; }
  return !!C[w][i];
}
/* R11: Die erste Krafteinheit am oder nach dem Pausenende bekommt weniger Sätze. Erledigt (auch teilweise) ist die Reduktion
   verbraucht; verstreicht der Tag ohne Haken, erbt sie die nächste Einheit, höchstens 10 Tage nach dem Pausenende. */
function sickRedAt(p, ds, R, C){
  try {
    const E = sickEnd(ds, R); if (!E || ddiff(E, ds) > 9) return false;
    const D = S.strDone || {}, t = iso(0);
    for (let d = E; d < ds; d = addD(d, 1)) { if (D[sickKey(p, d)]) return false; if (d >= t && sickPlanned(p, d, C || {})) return false; }
    return true;
  } catch (e) { elog(e); return false; }
}
/* R12, R13: Hauptübungen je ein Satz weniger (untere Grenze 2), Wiederholungen gleich, 4 Wdh. in Reserve. Dauer wie bei strSession
   aus der reduzierten Sequenz (sqMin, mit den 10 Min. Aufwärmen wie sonst), mindestens 25 Min., nie mehr als die volle Einheit:
   Karte, Übungsansicht und Ablaufgrafik rechnen so mit derselben Grundlage (Befund K3). Rumpf, Auswahl und Reihenfolge bleiben. */
function sickRed(s){
  const dec = t => String(t).replace(/\d+/g, n => String(Math.max(2, +n - 1))), avg = t => { const a = String(t).match(/\d+/g) || []; return a.length ? a.reduce((x, y) => x + +y, 0) / a.length : 0; };
  const set0 = ((/^(\S+) × /.exec((s.lines[0] || {}).r || '') || [])[1]) || '', set1 = dec(set0), f = avg(set0) ? avg(set1) / avg(set0) : 1;
  const lines = s.lines.map(l => { const q = /^(\S+) × (.*)$/.exec(l.r); return q ? {...l, r:dec(q[1]) + ' × ' + q[2]} : l; });
  const o = {...s, lines, rir:/^4 /.test(s.rir) ? s.rir : '4 Wdh. in Reserve', red:{less:set1 !== set0}};
  if (f < 1) Object.defineProperty(o, 'm', {enumerable:true, configurable:true, get(){ const m0 = s.m; return Math.min(m0, Math.max(25, sqMin(this, m0))); }});
  return o;
}
/* R3: sanfte Mobilität nach Krankheit, freiwillig, höchstens etwa 15 Min., ohne Stabilitäts- und Halteübungen */
function sickGentle(){ return {...MOB.mob, m:Math.min(15, MOB.mob.m), intro:'Freiwillig und sanft: nur wenn du seit 24 Stunden fieberfrei bist. Ruhig dehnen und die Gelenke bewegen, höchstens 15 Min.', opt:1, sanft:1}; }
/* Kraft- und Mobilitätstage einer Woche nach den Regeln oben (Ersatz für strOf + mobOf in allen Anzeigen) */
function sickMaps(p, w, plan){
  const sm = strOf(p, w, plan) || {}, mb = mobOf(p, w, plan, sm) || {};
  try {
    if (!p || !p.start || !S.p || p !== S.p) return {sm, mb};
    const R = sickReps(); if (!R.length) return {sm, mb};
    const C = {[w]:{...sm}}, sd = i => (S.strDone || {})[`${p.start}|${w}|${i}`], md = i => (S.mobDone || {})[`${p.start}|${w}|${i}`];
    for (let i = 0; i < 7; i++) {
      const ds = addD(wkStart(p, w), i), z = sickStrPause(ds, R);
      if (z) {
        if (sm[i] && !sd(i)) delete sm[i];
        if (mb[i] && !md(i)) { if (z.mob === 'off') delete mb[i]; else if (z.mob === 'gentle') mb[i] = sickGentle(); else if (z.mob === 'opt') mb[i] = {...mb[i], opt:1}; }
      } else if (sm[i] && sickRedAt(p, ds, R, C)) sm[i] = sickRed(sm[i]);
    }
  } catch (e) { elog(e); }
  return {sm, mb};
}
/* Heute-Karte: Titel und Zeile während der Pause (Text aus den Fachregeln) */
/* x: Planeintrag des Tages. Am Meldetag steht darunter der bisherige Text des Tages (x.st, Befund W1), auch ohne Coach. */
function sickHero(z, ride, x){
  if (!z) return null; const wt = DAYS[sickIdx(z.bis)], st = lv => z.k === 0 && x && x.feel === lv && x.n === (lv === 'sick' ? 'Ruhetag (krank)' : 'Ruhetag (Schmerzen)') && x.st ? x.st : null;
  if (z.lv === 'sick' && z.k === 0) return {t:'Ruhetag · krank gemeldet', l:st('sick') || 'Heute kein Rad, keine Kraft, keine Mobilität. Schlafen, trinken, auskurieren.'};
  if (z.lv === 'sick') return ride ? {l:`Kraft pausiert nach der Krankheit bis ${wt}.`} : {t:'Radfrei · Erholung nach Krankheit', l:`Kraft pausiert bis ${wt}. Wenn du seit 24 Stunden fieberfrei bist, tun bis zu 15 Min. sanfte Mobilität gut.`};
  if (z.lv === 'neck') return {t:ride ? null : 'Radfrei · leicht erkältet', l:z.k === 0 ? 'Kraft fällt heute aus. Sanfte Mobilität ist erlaubt, wenn du dich danach fühlst.' : 'Kraft fällt heute noch aus. Mobilität wie geplant.'};
  /* W2: nach einem Ruhetag wegen Warnzeichen kein „wenn der Alltag schmerzfrei geht“, sondern ärztliche Abklärung */
  if (z.warn) return {t:ride ? null : 'Radfrei · Ruhe', l:'Kraft und Mobilität pausieren. Bei Brustschmerz, Atemnot oder Herzstolpern erst nach ärztlicher Abklärung wieder trainieren.'};
  return {t:ride ? null : 'Radfrei · Schmerzen', l:st('inj') || 'Kraft und Mobilität pausieren, bis der Alltag schmerzfrei geht. Dann „Heute geht es wieder“ tippen.'};
}
const sickRedLine = s => s && s.red ? (s.red.less ? 'Erste Kraft nach der Pause: je Übung ein Satz weniger, 4 Wiederholungen in Reserve.' : 'Erste Kraft nach der Pause: 4 Wiederholungen in Reserve.') : '';
