/* ---------- F95: gefahrene Zwift-Rennen erkennen, Vorschlag für die Woche ----------
   Fachregeln: claude/fachvorgaben-f95-zwift-erkennung.md (0 bis 10), Plan: claude/plan-f95-zwift-erkennung-2027-01-02.md.
   Eindeutiger Name bei einer Rollenfahrt: markieren. Unklarer Name oder Verdacht aus dem Verlauf: fragen, nie still markieren.
   Gerechnet wird beim Einlesen (zwfErkenne, vor exeAuto), der Plan ändert sich nie ohne Tipp.
   Speicher S.p.zwf = {[Fahrt-ID]: {d Tag, st:'ja'|'frage'|'nein'|'alt', q:'name'|'verlauf'|'user', min, pv:'ja'|'nein' (Antwort auf den Vorschlag
   zu diesem Rennen), pz (Einheit, für die die Antwort gilt: Woche-Tag)}}. Teil des Plans und damit der Sicherung; fehlt er, ist alles wie vorher. */
const ZWF = {
  nMin:10, nMax:150,                 /* Name: Dauer in Minuten */
  vMin:20, vMax:100, ifAb:.85,       /* Verdacht: Dauer, Intensität der ganzen Datei */
  m20Ab:.95, m20Bis:1.3,             /* beste 20 Minuten als Anteil der FTP */
  c20Bis:15, spitze:1.25, blockBis:900, hmAb:.8,
  lastMin:15, lastOhne:20,           /* Mindestdauer für einen Vorschlag, ohne Leistung und Puls */
  baseAb:.6, max:200
};
/* ----- Namensregel (Fachregel 0), rein rechnerisch ----- */
const ZWF_WELT = '(?:Watopia|London|New York|Innsbruck|Richmond|Yorkshire|Harrogate|France|Paris|Makuri Islands|Scotland|Crit City|Bologna|Gravel Mountain)';
const zwfWort = s => new RegExp('(?:^|[^\\p{L}\\p{N}])(?:' + s + ')(?![\\p{L}\\p{N}])', 'iu');
const ZWF_R = {
  eigen:/^(?:W\d{1,2}\s+(?:Mo|Di|Mi|Do|Fr|Sa|So|Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?![\p{L}])|relentless[-_ ])/iu,
  race:/^race\s*:/i, gruppe:/^(?:group ride\s*:|group workout\s*:|pace partner ride\s*:|robopacer)/i,
  aus:zwfWort(['pre[\\s-]?race', 'post[\\s-]?race', 'after[\\s-]race', 'race[\\s-]+(?:prep|preparation|simulation|day|pace|openers?|warm[\\s-]?up)', 'recon', 'practice', 'workouts?', 'test', 'ramp', 'group ride', 'pace partner', 'racing 101',
    'robopacer', 'pacer', 'meetup', 'fondo', 'warm[\\s-]?up', 'cool[\\s-]?down', 'openers', 'intervals', 'training', 'vor dem rennen', 'nach (?:dem )?rennen', 'rennsimulation', 'einfahren', 'ausfahren', '(?:renn)?vorbereitung', 'recovery'].join('|')),
  ja:zwfWort('races?|rennen|zrl|wtrl|ttt|zracing|zwift racing league|team time trial|crit club|epic club|tt club'),
  frage:zwfWort('crit(?![\\s-]+(?:city|circuit|course|cross)(?![\\p{L}\\p{N}]))|criterium|time trial|zeitfahren|racing')
};
/* Vorspann „Zwift - “ und angehängte Strecke („ on [Strecke] in [Welt]“, „ in [Welt]“) abtrennen. Gespeicherte Namen sind auf 60 Zeichen
   gekürzt: Dann kann das Ende der Strecke fehlen, abgetrennt wird ab dem letzten „ on “ */
function zwfRein(n){
  const roh = String(n || '').trim(); let s = roh.replace(/^zwift\s*[-–—:]\s*/i, '').trim();
  const m = /^(.+)\s+on\s+.+?\s+in\s+.+$/i.exec(s) || (roh.length >= 58 ? /^(.+)\s+on\s+.+$/i.exec(s) : null);
  s = m ? m[1] : s.replace(new RegExp('\\s+in\\s+' + ZWF_WELT + '$', 'i'), ''); return s.trim();
}
/* 'eigen' | 'ja' | 'gruppe' | 'aus' | 'frage' | '' (weiter mit dem Verlauf). eigene: Namen geplanter Einheiten */
function zwfName(n, eigene){
  const s = zwfRein(n), k = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), ks = k(s); if (!ks) return '';
  if (ZWF_R.eigen.test(s) || (eigene || []).some(e => { const q = k(e); return q.length > 3 && (ks === q || ks.startsWith(q + ' ')); })) return 'eigen';
  if (ZWF_R.race.test(s)) return 'ja';
  if (ZWF_R.gruppe.test(s)) return 'gruppe';
  if (ZWF_R.aus.test(s)) return 'aus';
  return ZWF_R.ja.test(s) ? 'ja' : ZWF_R.frage.test(s) ? 'frage' : '';
}
/* ----- Verdacht aus dem Verlauf (Fachregeln 1 bis 3): alle Bedingungen müssen gelten. o: {ftp, noP (ohne Leistungsmesser), hm (maximaler Puls)} */
function zwfVerdacht(a, o){
  const min = (a.sec || 0) / 60, f = o.ftp; if (!a.in || !(a.np > 0) || a.est || o.noP || !(f > 0) || min < ZWF.vMin || min > ZWF.vMax) return false;
  if (a.np / f < ZWF.ifAb || !(a.m20 >= ZWF.m20Ab * f) || a.m20 > ZWF.m20Bis * f) return false;
  if (a.c20 == null || a.c20 > ZWF.c20Bis || !(a.m1 >= ZWF.spitze * a.m20) || Math.max(0, ...hbList(a)) >= ZWF.blockBis || a.rmp > 0) return false;
  const h = a.m20h || a.h20; return !(h > 0 && o.hm > 0 && h < ZWF.hmAb * o.hm);
}
/* Ergebnis für eine Fahrt: {st:'ja'|'frage'|'', q:'name'|'verlauf'}. o zusätzlich: eigene, tag (am Tag steht schon ein markiertes Rennen), passt()
   (die Fahrt erfüllt die geplante Einheit, erst bei Bedarf gerechnet) */
function zwfPruef(a, o){
  o = o || {}; const min = ((a && a.sec) || 0) / 60, n0 = {st:'', q:''}; if (!a || !a.in) return n0;
  const nm = zwfName(a.n, o.eigene); if (['eigen', 'gruppe', 'aus'].includes(nm)) return n0;
  const nOk = min >= ZWF.nMin && min <= ZWF.nMax; if (nm === 'ja') return nOk ? {st:'ja', q:'name'} : n0;
  const lst = a.np > 0 && !a.est && !o.noP && o.ftp > 0, q = nm === 'frage' ? (nOk && (!lst || a.np / o.ftp >= ZWF.ifAb) ? 'name' : '') : zwfVerdacht(a, o) ? 'verlauf' : '';
  return q && !o.tag && !(o.passt && o.passt()) ? {st:'frage', q} : n0;
}

/* ----- Speicher und Stand einer Fahrt ----- */
const zwfAlle = () => { const z = S.p && S.p.zwf; return z && typeof z === 'object' && !Array.isArray(z) ? z : {}; };
function zwfSp(){ const p = S.p; if (!p.zwf || typeof p.zwf !== 'object' || Array.isArray(p.zwf)) p.zwf = {}; return p.zwf; }
/* Stand eines Eintrags: Eine unbeantwortete Frage verfällt am Ende des Folgetags */
const zwfStE = z => !z || typeof z !== 'object' ? '' : z.st === 'frage' && !(z.d >= iso(-1)) ? 'alt' : ['ja', 'frage', 'nein', 'alt'].includes(z.st) ? z.st : '';
/* Stand einer Fahrt oder einer zusammengeführten Gruppe (43d): 'ja' | 'frage' | 'nein' | 'alt' | '' */
function zwfSt(id){
  const Z = zwfAlle(); if (!id) return ''; const g = (mfMf().g || {})[id], L = (g ? g.ids || [] : [id]).map(k => zwfStE(Z[k]));
  return ['ja', 'frage', 'nein', 'alt'].find(s => L.includes(s)) || '';
}
const zwfIst = id => zwfSt(id) === 'ja';
/* Rennen, auch ein geplantes Zwift-Rennen (F91): belegt nur einen höheren FTP (maxEvid, 19) */
const zwfFtp = id => zwfIst(id) || Object.values((S.p && S.p.exe) || {}).some(e => e && e.rid === id && e.x && e.x.zw);
/* Rennen oder offene Frage: Wegen dieser Fahrt ändert keine Automatik den Plan, es gibt auch keinen anderen Vorschlag */
const zwfSperrt = id => ['ja', 'frage'].includes(zwfSt(id));
/* Dasselbe für den ganzen Tag: Auch aus einer zweiten Aufzeichnung oder einer weiteren Fahrt dieses Tages entsteht kein eigener Vorschlag.
   Offene Vorschläge ruhen damit (paLive, 40) und gelten nach „Kein Rennen“ wieder */
const zwfTagSperrt = d => Object.entries(zwfAlle()).some(([id, z]) => z && z.d === d && ['ja', 'frage'].includes(zwfStE(z)) && !!mfRide(id));
/* Ruht der Vorschlag dieser Zusatzfahrt? An einem Tag mit Renneintrag gibt es auch nach „Kein Rennen“ höchstens einen: den der neuesten Fahrt, keinen nach einer Antwort */
const zwfPropRuht = e => !!e && (zwfVOffen() /* ein offener Rennvorschlag geht allen vor, gleich von welchem Tag */ || zwfTagSperrt(e.day) || (zwfTag(e.day) && Object.values(S.p.extra || {}).some(q => q && q.id !== e.id && q.day === e.day && q.prop && (q.prop.st !== 'open' || (q.at || 0) > (e.at || 0) || (q.at === e.at && String(q.id) > String(e.id))))));
/* Teilfahrten zur Bewertung eines ganzen Pendeltags (sie selbst trägt keine Fahrt) */
const zwfTeile = e => { const p = S.p || {}, k = e.k || Object.keys(p.exe || {}).find(q => p.exe[q] === e); return (k && (p.exeP || {})[k]) || e.parts; };
/* Bewertung zu einer Fahrt mit offener Frage: Punktzahl und Urteil warten auf die Antwort */
const zwfOffenE = e => !!e && (zwfSt(e.rid || e.id) === 'frage' || (Array.isArray(e.parts) && zwfTeile(e).some(q => q && zwfSt(q.rid) === 'frage')));
/* Fahrt mit Eintrag am Tag d, gleich mit welcher Antwort (keine Automatik am Folgetag) */
const zwfTag = d => Object.values(zwfAlle()).some(z => z && z.d === d);
const zwfFragen = () => Object.entries(zwfAlle()).filter(([id, z]) => zwfStE(z) === 'frage' && !!mfRide(id)).sort((a, b) => b[1].d.localeCompare(a[1].d));

/* ----- Was das Rennen für die Einheit des Tages bedeutet (Fachregel 4) ----- */
/* Harte Einheit, Grundlage und Rekom: Das Rennen ist die Einheit des Tages. Long Ride, Wochenend-Block, Fitness-Check, Pendeln: bleibt offen, das Rennen ist Zusatzfahrt */
const zwfPasst = x => !!x && x.m > 0 && !x.parts && !zwrLang(x) && !/^(Eventtag|Aktivierung|Eventsimulation)/.test(x.n || '') && (HARD.includes(x.t) || x.t === 'base' || x.t === 'rec');
const zwfExtra = (x, a) => !!x && x.m > 0 && x.t !== 'rest' && x.t !== 'race' && !!a && zwfIst(a.id) && !zwfPasst(x);
/* Einheit, gegen die die Fahrt bewertet wird: das gefahrene Rennen in seiner Länge, sonst unverändert */
function zwfX(x, a){
  if (!x || !a || x.t === 'race' || !zwfIst(a.id) || !zwfPasst(x)) return x;
  const am = Math.max(1, Math.round((a.sec || 0) / 60)); return {...zwrSession({min:am}), m:am, st:'', tip:'', zw:{min:zwrMin(am), zf:'krit', gf:1}};
}
/* wie exeEval, mit der geplanten Einheit in zwo (damit sich die Markierung auch in der Vorwoche zurücknehmen lässt) */
function zwfEval(x, a, st, ftp, hr){
  const y = zwfX(x, a), e = exeEval(y, a, st, ftp, hr); if (y !== x) { e.zwo = {t:x.t, n:x.n, m:x.m, lo:x.lo, hi:x.hi, iv:x.iv || null}; e.zwg = 1; if (x.feel === 'sick') e.msgs = (e.msgs || []).filter(m => !/^Rennen geschafft/.test(m)); /* kein Lob trotz Krankheit */ } return e;
}
/* Gilt die Einheit mit diesem Rennen als erledigt? Hart ja, Grundlage und Rekom ab 60 % der Minuten aller Rollenfahrten des Tages */
function zwfErl(x, a){
  if (!x || zwfX(x, a) === x || HARD.includes(x.t)) return true; const ids = (mfMf().g || {})[a.id] ? mfMf().g[a.id].ids : [a.id];
  const s = mfDayRides(a.day).filter(r => r.in && !ids.includes(r.id) && !mfIsCommute(r.id)).reduce((q, r) => q + (r.sec || 0), a.sec || 0); return s / 60 >= ZWF.baseAb * x.m;
}
/* Satz zur Zusatzfahrt. Am Tag eines noch offenen Long Rides ohne Erholungssatz; den Satz zum offenen Fitness-Check hat nur die Karte auf Heute (zwfSatz) */
const zwfExtraTxt = (x, offen) => offen && zwrLang(x) ? 'Rennen gewertet.' : 'Rennen gewertet. Gönn dir jetzt Erholung.';

/* ----- Erkennen beim Einlesen, vor exeAuto (12, 25, 13) ----- */
const zwfPlanAm = day => { const q = mfWeekOf(day), v = S.prevPlan; if (!q) return null; return q.w === S.wk ? (S.plan || [])[q.i] || null : v && v.w === q.w && Array.isArray(v.plan) && (!v.pid || v.pid === S.pid) ? v.plan[q.i] || null : null; };
/* Strenger als a.in, nur für die Erkennung: Eine Fahrt ohne Positionsdaten kann auch draußen gefahren sein. r: eingelesene Fahrt (12, 25).
   2 = Garmin-Typ oder FIT-Untertyp bekannt und weder Rolle noch virtuell: nie markieren, nie fragen. 1 = kein Typ bekannt, und der Weg
   liefert keine Positionsdaten: nur mit Namen „Zwift - …“. 0 = wie a.in */
function zwfAussen(r){
  const subs = (r.ses || []).map(s => s && s.sub).filter(v => v > 0 && v < 254); /* 0 und ab 254: im FIT-Format ohne Aussage */
  if (rideIndoorTy(r.ty) || subs.some(v => [5, 6, 58].includes(v))) return 0;
  return r.ty || subs.length ? 2 : r.ohnePos ? 1 : 0;
}
function zwfErkenne(a, st, hr, aus){
  try {
    const p = S.p; if (!p || !p.start || !S.plan || S.step !== 0 || !a || !a.id || !a.in || !a.day || a.day < p.start || a.day > iso(0)) return '';
    const wo = aus == null ? a.zwfAus : aus; if (wo === 2 || (wo === 1 && !/^zwift - /i.test(a.n || ''))) return '';
    const q = mfWeekOf(a.day), alt = daysAgo(a.day); if (!q || q.w < S.wk - 1) return ''; /* ältere Fahrten: nie nachträglich */
    { const z = zwfAlle()[a.id]; if (z) { if (z.d !== a.day) z.d = a.day; return zwfSt(a.id); } } /* an einem anderen Tag neu zugeordnet: Der Tag zieht mit */
    const x = zwfPlanAm(a.day), eig = [...(S.plan || []), ...((S.prevPlan && S.prevPlan.plan) || [])].filter(u => u && u.m > 0 && u.t !== 'race').map(u => u.n);
    const passt = () => { if (!x || !(x.m > 0)) return false; if (x.t === 'race') return !!x.zw; if (x.t !== 'test' && !HARD.includes(x.t)) return false;
      const k = x.parts ? x.parts.findIndex(z => z.iv) : -1, v = exeEval(k >= 0 ? partX(x, k) : x, a, st, p.ftp, hr).verdict; return x.t === 'test' ? v !== 'wrong' : v === 'ok'; };
    const tag = Object.entries(zwfAlle()).some(([id, z]) => id !== a.id && z && z.d === a.day && z.st === 'ja');
    const r = zwfPruef(a, {ftp:p.ftp, noP:noPwr(), hm:hrMaxOf(), eigene:eig, tag, passt}); if (!r.st) return '';
    if (r.st === 'frage') { /* nur heute und gestern, höchstens eine offene Frage: die zur neueren Fahrt */
      if (alt > 1) return ''; const F = zwfFragen(); if (F.some(([, z]) => z.d >= a.day)) return ''; F.forEach(([, z]) => { z.st = 'alt'; });
    }
    const Z = zwfSp(); Z[a.id] = {d:a.day, st:r.st, q:r.q, min:Math.round((a.sec || 0) / 60)}; zwfPutz();
    if (r.st === 'ja') { zwfFragen().forEach(([, z]) => { if (z.d === a.day) z.st = 'alt'; }); }
    return r.st;
  } catch (e) { elog(e); return ''; }
}
function zwfPutz(){ const Z = zwfSp(), ks = Object.keys(Z); if (ks.length > ZWF.max) ks.sort((a, b) => String(Z[a] && Z[a].d).localeCompare(String(Z[b] && Z[b].d))).slice(0, ks.length - ZWF.max).forEach(k => { delete Z[k]; }); }

/* ----- Ausgefallene harte Einheit gilt als ersetzt (Fachregel 5). Nur gelesen: Nach dem Zurücknehmen zählt sie wieder ----- */
/* Mindestbelastung: ab 15 Minuten und hart; ohne Leistung und Puls ab 20 Minuten */
function zwfStark(id){
  const a = mfRide(id); if (!a) return false; const min = (a.sec || 0) / 60, g = mfGid(id), ftp = S.p.ftp;
  const e = ((S.p.extra || {})[g || id]) || Object.values(S.p.exe || {}).find(z => z && z.rid === (g || id)) || {}, pw = a.np > 0 && !a.est && ftp > 0, hs = !!e.zh;
  if (!pw && !hs) return min >= ZWF.lastOhne; return min >= ZWF.lastMin && xrClass({ifv:pw ? a.np / ftp : null, zp:pw ? e.zp : null, zh:e.zh}) === 'hard';
}
/* Renntage einer Planwoche, die einen harten Tag mehr bedeuten: [{i, id}] (kein Rennen, keine harte Einheit, kein Fitness-Check geplant; je Tag einer) */
function zwfTage(w, plan){
  const o = {}; Object.entries(zwfAlle()).forEach(([id, z]) => { if (zwfStE(z) !== 'ja') return; const q = mfWeekOf(z.d); if (!q || q.w !== w || o[q.i] || !zwfStark(id)) return;
    const x = plan && plan[q.i]; if (x && x.m > 0 && (HARD.includes(x.t) || x.t === 'test' || x.t === 'race')) return; o[q.i] = {i:q.i, id}; });
  return Object.values(o).sort((a, b) => a.i - b.i);
}
/* {Tag der ausgefallenen Einheit: Renntag} */
function zwfErsetzt(w, plan, done){
  const out = {}; try {
    if (!Array.isArray(plan) || !Object.keys(zwfAlle()).length) return out; const p = S.p;
    /* harte Einheit im Pendelweg des Renntags, nicht gefahren: durch dieses Rennen ersetzt */
    Object.entries(zwfAlle()).forEach(([id, z]) => { const q = zwfStE(z) === 'ja' ? mfWeekOf(z.d) : null, y = q && q.w === w ? plan[q.i] : null, k = y && y.m > 0 && Array.isArray(y.parts) ? y.parts.findIndex(l => l && l.iv) : -1;
      if (k >= 0 && !(done || {})[q.i] && !((p.exeP || {})[w + '-' + q.i] || [])[k] && zwfStark(id) && !ppAusnTag(y, w, q.i)) out[q.i] = q.i; });
    zwfTage(w, plan).forEach(r => { if (out[r.i] != null) return; for (let i = r.i - 1; i >= 0; i--) { const x = plan[i], k = w + '-' + i;
      if (out[i] != null || !x || !(x.m > 0) || !HARD.includes(x.t) || x.adapted || (done || {})[i] || (p.exe || {})[k] || (p.exeP || {})[k] || ppAusnTag(x, w, i)) continue; out[i] = r.i; break; } });
  } catch (e) { elog(e); } return out;
}
/* gespeicherte Vorwoche w dieses Plans */
const zwfVw = w => { const v = S.prevPlan; return v && v.w === w && Array.isArray(v.plan) && (!v.pid || v.pid === S.pid) ? v : null; };
/* Ist die Einheit an diesem Datum durch ein Rennen ersetzt (laufende und vorige Woche)? */
function zwfErsatzTag(day){
  try { const q = mfWeekOf(day), v = S.prevPlan; if (!q || !Object.keys(zwfAlle()).length) return false; if (q.w === S.wk) return zwfErsetzt(q.w, S.plan, S.done)[q.i] != null;
    return !!zwfVw(q.w) && zwfErsetzt(q.w, v.plan, v.done)[q.i] != null; } catch (e) { elog(e); return false; }
}

/* ----- Vorschlag „nächste harte Einheit wird Zone 2“ über den Platz des Plan-Abgleichs (S.p.pp.v, 46c; Fachregeln 6 bis 8, 10) ----- */
const zwfPvTag = d => Object.values(zwfAlle()).map(z => z && z.d === d ? z.pv || '' : '').find(Boolean) || ''; /* schon beantworteter Vorschlag zu diesem Renntag */
/* Die Antwort gilt für die Einheit, auch wenn ein anderes Rennen sie noch einmal treffen würde: nie erneut fragen. Verschoben bleibt sie dieselbe */
const zwfZk = j => { const x = (S.plan || [])[j]; return S.wk + '-' + (x && x.moved && x.from != null ? x.from : j); };
const zwfBeantw = j => { const k = zwfZk(j); return Object.values(zwfAlle()).some(z => z && z.pv && z.pz === k); };
/* Nächste harte Einheit nach dem Renntag ri (laufende Woche; −1, −2 = Sonntag, Samstag davor). Entschärft, gesperrt, erledigt oder verpasst: null, nie zur übernächsten springen */
function zwfZiel(ri){
  const t = todayIdx(), k = j => S.wk + '-' + j;
  for (let j = Math.max(0, ri + 1); j <= 6; j++) {
    const x = S.plan[j]; if (!x || !(x.m > 0)) continue; const o = pOrig(S.plan, j); if (x.t === 'race' || !(HARD.includes(x.t) || (x.adapted && o && HARD.includes(o.t)))) continue;
    return j < t || x.adapted || !HARD.includes(x.t) || zwrLang(x) || mvLocked(x) || (S.done || {})[j] || (S.actual || {})[j] || (S.p.exe || {})[k(j)] || (S.p.exeP || {})[k(j)] || ppAusnTag(x, S.wk, j) ? null : j;
  }
  return null;
}
/* Was ist nach den gefahrenen Rennen fällig? {rid, rd, j} oder null. Auslöser A: ein harter Tag mehr als geplant, bis Sonntag. Auslöser B: Abstand, auch über die Wochengrenze */
function zwfFaellig(){
  try {
    const p = S.p; if (!p || !p.start || !S.plan || S.wk !== curWeek(p) || !Object.keys(zwfAlle()).length || ppAusnJetzt()) return null;
    const t = todayIdx(), g = zwrGap(p), er = Object.values(zwfErsetzt(S.wk, S.plan, S.done)), v = zwfVw(S.wk - 1);
    const L = [...zwfTage(S.wk, S.plan).filter(r => r.i <= t), ...(v ? zwfTage(v.w, v.plan).filter(r => r.i >= 5).map(r => ({...r, i:r.i - 7, vor:1})) : [])].sort((a, b) => b.i - a.i);
    for (const r of L) { const d = addD(wkStart(p, S.wk), r.i); if (zwfPvTag(d)) continue; const j = zwfZiel(r.i); if (j == null || zwfBeantw(j)) continue; if ((r.vor || er.includes(r.i)) && j - r.i > g) continue; return {rid:r.id, rd:d, j}; }
  } catch (e) { elog(e); } return null;
}
/* Kandidat für ppRun. Ein angenommener, noch gültiger Vorschlag bleibt (dann nur Text, zwfSatz); ein offener anderer wird ersetzt, auch vom selben Tag */
function zwfKand(q){
  const f = zwfFaellig(); if (!f) return null; const v = q.v, x = S.plan[f.j]; if (ppObj(v) && v.st === 'ja' && ppVLive(v) && ppJaGilt(v)) return null;
  return {art:'entl', gr:'rennen', rid:f.rid, rd:f.rd, j:f.j, typ:x.t, lk:1, bis:dstr(f.j), pw:S.wk, sb:aeSig(x)};
}
const zwfVIst = v => !!v && v.gr === 'rennen';
const zwfVWeg = v => zwfVIst(v) && (!zwfIst(v.rid) || !mfRide(v.rid) || !!ppAusnJetzt()); /* offener Vorschlag verfällt: Markierung zurückgenommen, Fahrt gelöscht, danach krank */
/* Entlastung wegen hoher Belastung (F90) neben dem Rennen: nicht, solange die Frage offen ist, nicht nach einer Antwort auf den Rennvorschlag dieser Woche und nie zulasten des Long Rides am Tag nach dem Rennen */
function zwfEntlAus(k){
  try { if (!k || !Object.keys(zwfAlle()).length) return false; if (zwfFragen().length) return true; const a = wkStart(S.p, S.wk);
    return Object.values(zwfAlle()).some(z => z && ((z.pv && z.d >= addD(a, -2) && !(S.man || []).some(r => r && r.day > z.d)) /* spätere Fahrten zählen wie bisher */ || (k.typ === 'long' && zwfStE(z) === 'ja' && z.d >= iso(-1)))); } catch (e) { elog(e); return false; }
}
function zwfAntwort(v, st){ if (zwfVIst(v)) { const z = zwfAlle()[v.rid] || Object.values(zwfAlle()).find(q => q && q.d === v.rd); if (z) { z.pv = st; z.pz = zwfZk(v.j); } } }
const zwfSigT = () => Object.entries(zwfAlle()).map(([k, z]) => k + ':' + zwfStE(z) + (z && z.pv ? z.pv : '')).sort().join(',');
/* Caden R7 (gestern hart, heute hart): kein zweiter Knopf bei offener Frage, offenem oder abgelehntem Rennvorschlag. Sonst '' und R7 behält seinen Knopf */
function zwfR7(){
  try { const y = iso(-1); if (zwfFragen().some(([, z]) => z.d === y)) return 'F'; if (zwfVOffen()) return 'R'; if (!zwfTag(y)) return ''; if (zwfPvTag(y) || zwfBeantw(todayIdx())) return 'N'; /* abgelehnt oder zurückgenommen */ const v = ppV(); return zwfVIst(v) && v.st === 'offen' && v.rd === y && ppVLive(v) && !zwfVWeg(v) ? 'R' : ''; } catch (e) { elog(e); return ''; }
}
/* ----- Fitness-Check zu kurz nach einem Rennen (Abstand aus Regel 6): Er fällt zu niedrig aus ----- */
/* Tage seit dem letzten Rennen mit Mindestbelastung vor dem Datum ds, solange der Abstand nicht reicht; sonst 0 */
function zwfNahVor(ds){
  try { const g = zwrGap(S.p), L = Object.entries(zwfAlle()).filter(([id, z]) => zwfStE(z) === 'ja' && z.d < ds && ddiff(z.d, ds) <= g && zwfStark(id)).map(([, z]) => ddiff(z.d, ds)); return L.length ? Math.min(...L) : 0; } catch (e) { elog(e); return 0; }
}
/* Einheit und Haken an einem Datum: laufende Woche, gespeicherte Vorwoche oder die nächste Woche aus dem Plan */
function zwfEinheit(ds){
  const q = mfWeekOf(ds); if (!q) return null; if (q.w === S.wk) return {x:S.plan[q.i], dn:!!((S.done || {})[q.i] || (S.actual || {})[q.i])};
  const v = zwfVw(q.w); if (v) return {x:v.plan[q.i], dn:!!(v.done || {})[q.i]}; if (q.w < S.wk) return null; const ph = phases(S.p); return q.w <= ph[ph.length - 1].to ? {x:genWeek(S.p, q.w)[q.i], dn:false} : null;
}
const zwfCoDa = () => { try { return coOn() && !hsAusL().includes('coach'); } catch (e) { elog(e); return false; } };
const ZWF_CHK = ['', 'Gestern war ein Rennen. Der Fitness-Check fällt heute zu niedrig aus.', 'Vorgestern war ein Rennen. Der Fitness-Check fällt heute zu niedrig aus.'];
/* Satz auf Heute: an den Tagen davor, am Tag des Checks nur, wenn Caden ihn nicht sagt (R4c mit zwf, 48b) */
function zwfCheckTag(){
  for (let k = 0; k <= 2; k++) { const ds = iso(k), n = zwfNahVor(ds); if (!n) continue; const u = zwfEinheit(ds); if (!u || !u.x || u.x.t !== 'test' || !(u.x.m > 0) || u.dn || (u.x.feel && u.x.adapted)) continue;
    return {k, n, q:mfWeekOf(ds)}; }
  return null;
}
function zwfCheckSatz(){
  const c = zwfCheckTag(); return !c ? '' : c.k ? `Verschieb den Fitness-Check am ${DAYS[c.q.i]}. So kurz nach einem Rennen fällt er zu niedrig aus.` : zwfCoDa() ? '' : ZWF_CHK[c.n];
}
const zwfCheckGo = (w, i) => { mvAsk = {i, step:'day', w}; render(); };
/* Caden am Tag des Checks: 'G' gestern, 'V' vorgestern, sonst '' */
const zwfCheckHeute = () => { try { const x = S.plan[todayIdx()]; return x && x.t === 'test' && x.m > 0 && Object.keys(zwfAlle()).length ? ['', 'G', 'V'][zwfNahVor(iso(0))] : ''; } catch (e) { elog(e); return ''; } };
const zwfVOffen = () => { try { const v = ppV(); return zwfVIst(v) && v.st === 'offen' && ppVLive(v) && !zwfVWeg(v); } catch (e) { elog(e); return false; } };
/* Keine automatische Entlastung (aeUnitOk, 48i), auch nicht wegen einer anderen Fahrt: Frage oder Rennvorschlag offen oder fällig, oder diese Einheit schon beantwortet. Liest nur */
const zwfRuhe = i => zwfFragen().length > 0 || zwfVOffen() || !!zwfFaellig() || zwfBeantw(i);
/* Kürzen aus einer Fahrtbewertung: ohne Knopf, solange ein Rennvorschlag offen ist */
const zwfActs = e => (e.acts || []).filter(a => !(/^mfSoften\(/.test(a[1] || '') && zwfVOffen()));
const ZWF_VTUN = ['soft', 'prop', 'recw'];
/* Knopf zur Planänderung in „Deine Fahrt“ (48o)? */
const zwfDfxTut = () => { try { const f = dfxAkt(), v = f && dfxVor(f, dfxRegel()); return !!v && ZWF_VTUN.includes(v.t); } catch (e) { elog(e); return false; } };
const zwfPropLive = () => Object.values((S.p && S.p.extra) || {}).some(e => e && e.prop && paLive(e.prop));
/* Knopf auf der Karte zur Hitze, zum abgeratenen Zwift-Rennen oder zu den Werten der Nacht? */
const zwfKarteTut = () => { const n = hsAusL().includes('einsch') ? null : hgVorschlag(hgHeute()); return /mvAskGo/.test(heatCard()) || !!zwrHeute() || !!(n && n.kn && hgKnopfFrei()); };
/* Steht auf Heute schon ein anderer Knopf, der den Plan ändert? */
function zwfKnopfDa(){
  const v = ppV(), r = zwfCoDa() && coMemo ? coMemo.r : null;
  return !!S.pending || !!gapInfo() || !!ovlCard() || (!!v && v.st === 'offen' && ppVLive(v) && !zwfVWeg(v)) || zwfPropLive() || (!!r && CO_PLAN.includes(r.kn)) || zwfDfxTut() || zwfKarteTut();
}
/* Verschieben des Checks (37) nach einem Rennen: nur freie oder locker belegte Tage nach zwei lockeren Tagen, am Folgetag nichts Hartes
   (ein Long Ride geht). null = Fall liegt nicht vor */
function zwfCheckZiele(w, i, L){
  try {
    const P = mvPlan(w), x = P[i], d0 = wkDay(w, i); if (!x || x.t !== 'test' || !(zwfNahVor(d0) || Object.entries(zwfAlle()).some(([id, z]) => z && z.d === d0 && zwfStE(z) === 'ja' && zwfStark(id)))) return null;
    const hart = y => !!y && y.m > 0 && (paHard(y) || y.t === 'test');
    const voll = y => hart(y) || zwrLang(y);
    return L.filter(j => { if (voll(P[j])) return false; const N = mvSimP(P, i, j, mvRide(P[j]) ? 'swap' : 'move'), na = j < 6 ? N[j + 1] : (zwfEinheit(wkDay(w, 7)) || {}).x; if (na && na.m > 0 && (HARD.includes(na.t) || na.t === 'race')) return false; return [j - 1, j - 2].every(k => { const ds = wkDay(w, k); /* wkDay rechnet auch über die Wochengrenze */
      if (Object.entries(zwfAlle()).some(([id, z]) => z && z.d === ds && zwfStE(z) === 'ja' && zwfStark(id)) || Object.values(S.p.extra || {}).some(e => e && e.day === ds && e.cls === 'hard')) return false;
      if (ds < iso(0) || k < 0) { const u = zwfEinheit(ds); return !u || !voll(u.x) || (ds < iso(0) && !u.dn); } return !voll(N[k]); }); });
  } catch (e) { elog(e); return null; }
}
/* Fahrt, die einen niedrigeren FTP nie belegt: Rennen und Fitness-Check kurz nach einem Rennen. Ausnahme: selbst als Vollgas markiert */
function zwfNurHoch(id){
  if (!id || (S.allOut && S.allOut[id])) return false; if (zwfFtp(id)) return true; if (!Object.keys(zwfAlle()).length) return false; const r = mfRide(id);
  return !!r && !!zwfNahVor(r.day) && (((S.lb || {})[id] || {}).t === 'test' || Object.values((S.p && S.p.exe) || {}).some(e => e && e.rid === id && e.x && e.x.t === 'test'));
}
/* Ergebnis eines Fitness-Checks (p.res, 06), das so kurz nach einem Rennen keinen niedrigeren FTP vorschlägt */
const zwfResTief = r => { try { return !!r && !r.adopted && r.ftp < S.p.ftp && !!zwfNahVor(r.tag || r.date); } catch (e) { elog(e); return false; } };
/* Satz nach einem Rennen von heute oder gestern, wenn es keinen Vorschlag gibt (Fachregeln 4, 6, 10) */
function zwfSatz(){
  try {
    const p = S.p; if (!Object.keys(zwfAlle()).length) return ''; const t = todayIdx(), A = ppAusnJetzt(), F = Object.entries(zwfAlle()).filter(([id, z]) => zwfStE(z) === 'ja' && z.d >= iso(-1) && z.d <= iso(0) && !!mfRide(id)).sort((a, b) => b[1].d.localeCompare(a[1].d))[0]; if (['krank', 'urlaub', 'pause'].includes(A)) return '';
    if ((p.goal === 'event' && p.eventDate === iso(0)) || zwrOhne(p).some(s => s.date === iso(0))) return ''; /* Eventtag */
    const ev = [p.goal === 'event' ? p.eventDate : null, ...zwrOhne(p).filter(s => s.prio === 'A').map(s => s.date)].filter(Boolean).some(e => { const n = ddiff(iso(0), e); return n >= 1 && n <= 6; });
    if (F && ev) return 'Bis zum Event nur noch locker.';
    if (F && A === 'taper') { let h = ''; for (let k = 1; k <= 2 && !h; k++) { const ds = addD(F[1].d, k), u = ds >= iso(0) ? zwfEinheit(ds) : null; if (u && u.x && u.x.m > 0 && HARD.includes(u.x.t) && !u.dn) h = DAYS[mfWeekOf(ds).i]; } return 'Das Rennen zählt als Auffrischung.' + (h ? ` Lass die harte Einheit am ${h} aus.` : ''); }
    const c = zwfCheckSatz(); if (c || !F) return c; const d = F[1].d;
    if (A === 'regen' || A === 'einstieg') return t >= 5 ? 'Fahr den Rest der Woche locker.' : 'Fahr bis zum Wochenende nur locker.'; if (!zwfStark(F[0])) return '';
    const x = zwfPlanAm(d); if (x && x.t === 'test') return 'Der Fitness-Check steht noch aus. Hol ihn frühestens nach zwei lockeren Tagen nach.';
    const q = mfWeekOf(d), l = q && q.w === S.wk && q.i < 6 ? S.plan[q.i + 1] : null; if (l && l.t === 'long' && l.fin && !(S.done || {})[q.i + 1]) return q.i + 1 === t ? 'Fahr den Long Ride heute ohne hartes Finale.' : 'Fahr den Long Ride morgen ohne hartes Finale.';
    const f = zwfFaellig(), v = ppV(); if (f && f.rd === d && v && v.st === 'ja' && !zwfVIst(v)) return 'Fahr die nächste harte Einheit nur, wenn du dich frisch fühlst, sonst locker.';
    if ((recWk(p, S.wk) || (p.recW || []).includes(S.wk)) && !(v && zwfVIst(v) && (v.st === 'ja' || v.st === 'offen')) && !S.plan.some((y, i) => i >= t && y && y.m > 0 && (HARD.includes(y.t) || y.t === 'test' || y.t === 'race') && !(S.done || {})[i])) return 'Fahr den Rest der Woche locker.';
  } catch (e) { elog(e); } return '';
}
/* Gefahrene Rennen für „zweites Rennen diese Woche“ (zwrGrund) und für den Rat schon vor dem Renntag (zwrHeute) */
const zwfVorher = (p, w, ds) => { try { return p === S.p && Object.entries(zwfAlle()).some(([id, z]) => zwfStE(z) === 'ja' && z.d < ds && zwrWo(p, z.d) === w && zwfStark(id)); } catch (e) { elog(e); return false; } };
const zwfNahAn = ds => { try { return Object.entries(zwfAlle()).some(([id, z]) => zwfStE(z) === 'ja' && z.d < ds && ddiff(z.d, ds) <= zwrGap(S.p) && zwfStark(id)); } catch (e) { elog(e); return false; } };

/* ----- Markieren und zurücknehmen: mit Schnappschuss und „Rückgängig“ (43d), auch ohne Sekundenreihen ----- */
function zwfWh(w){ const v = zwfVw(w), p = S.p; if (!v || !p.wh || !p.wh[w]) return; const ist = {}; /* tatsächliche Minuten und Belastung wie am Ende der Woche (S.actual, 14) */
  for (let i = 0; i < 7; i++) { const d = wkDay(w, i), L = allActs().filter(r => r.day === d); if (L.length) ist[i] = {sec:L.reduce((s, r) => s + (r.sec || 0), 0), tss:L.reduce((s, r) => s + (r.tss || 0), 0)}; }
  p.wh[w] = {...whSum(p, w, v.plan, v.done || {}, ist), ...(p.wh[w].ak ? {ak:wdAk(w, v.plan, v.done || {})} : {})}; }
const zwfBewVon = cid => { const p = S.p; return Object.values(p.exe || {}).find(e => e && !e.parts && e.rid === cid) || Object.values(p.exeP || {}).flat().find(e => e && e.rid === cid) || (p.extra || {})[cid] || null; };
/* Fahrt nach geänderter Markierung neu bewerten */
function zwfBew(cid){
  const p = S.p, g = (mfMf().g || {})[cid], c = mfCand(g ? g.ids : [cid], g ? cid : undefined), day = c && c.a.day, q = day && mfWeekOf(day); if (!q || mfIsCommute(cid)) return;
  c.ids.forEach((k, n) => { if (!mfSec[k] && c.st[n]) mfSec[k] = c.st[n]; }); /* die Reihe steckt in der Bewertung, die jetzt ersetzt wird */
  const vor = zwfBewVon(cid), alt = vor ? {...vor} : {}, lauf = q.w === S.wk, sv = exeShow, u = mfUnits(day).find(z => { const e = mfCur(z); return e && e.rid === cid; }), key = q.w + '-' + q.i, neu = () => mfAttach({...c.a}, c);
  if (lauf) { if (u) mfDrop(u, mfCur(u)); mfExtraOff(cid); mfResolve(day, {force:1}); }
  else if (u) { if (zwfExtra(u.x, {id:cid})) mfDrop(u, mfCur(u)); else mfEvalStore(u, c, mfCur(u), true); }
  else { mfExtraOff(cid); gmPrevWeek(neu(), c.P, c.hist); }
  if (!zwfBewVon(cid)) { const e = exeExtra(neu(), c.P, c.hist); if (e && g) e.grp = c.ids.slice(); }
  const e = zwfBewVon(cid); if (e) { let n = 0; ['ser', 'zp', 'zh', 'zhk', 'rpe', 'feel'].forEach(k => { if (e[k] == null && alt[k] != null) { e[k] = alt[k]; n++; } }); if (n && e.cls) { e.cls = xrClass(e); Object.assign(e, xrMarks(e)); } }
  if (lauf) new Set([e, (p.exe || {})[key]]).forEach(x => zwfKuerz(x, day, alt.aeK));
  const v = lauf ? null : zwfVw(q.w), z = (p.exe || {})[key]; if (v && (u || (z && z.rid === cid))) { v.done = {...(v.done || {})}; if (z && z.dr >= .6 && z.verdict !== 'wrong' && zwfErl(v.plan[q.i], c.a)) v.done[q.i] = true; else delete v.done[q.i]; zwfWh(q.w); }
  exeShow = sv; mfLbFix(day);
}
/* Frühere automatische Kürzung wegen einer Fahrt dieses Tages (48i): bleibt beim Markieren und Zurücknehmen stehen. Zurück geht es nur über
   „Rückgängig“ auf Heute; die neue Bewertung schlägt keine zweite Kürzung vor, und die Zuordnung (43d) bietet keinen zweiten Weg an */
function zwfKuerz(e, day, ak){
  const q = e && ((S.ae && S.ae.L) || []).filter(z => z && z.src === 'exe' && (ak ? z.k === ak : z.d === day)).pop(); if (!q) return; const live = aeLive(q);
  e.aeK = q.k; if (zwfSperrt(e.rid || e.id)) return;
  e.acts = (e.acts || []).filter(a => !/^mfSoften\(/.test(a[1] || ''));
  if (/^Vorschlag:/.test(e.adj || '')) e.adj = live ? `Deshalb hat die App „${q.alt}“ am ${DAYS[q.i]} angepasst: ${aeSoftWas(q.vor[q.i])}. Rückgängig auf Heute.` : 'Die Kürzung hast du zurückgenommen. Der Plan läuft wie vorgesehen.';
}
/* Tag mit Renneintrag und die Kürzung aus der Bewertung cur steht noch: „Rückgängig“ auf Heute genügt */
const zwfKurzLive = (cur, day) => !!(cur && cur.aeK && zwfTag(day) && S.ae && (S.ae.L || []).some(z => z && z.k === cur.aeK && aeLive(z)));
/* Vorschlag zu diesem Rennen zurückstellen: offen verfällt, angenommen wird die Einheit wieder eingesetzt (solange sie nicht erledigt oder geändert ist) */
function zwfVorWeg(ids){
  const q = ppSt(), v = q && q.v, Z = zwfAlle(), u0 = bkUndo;
  if (zwfVIst(v) && ids.includes(v.rid)) { if (v.st === 'offen') v.st = 'alt'; else if (v.st === 'ja') { if (ppTuZurueck(q, v)) { v.st = 'zurueck'; v.zd = iso(0); } else v.st = 'alt'; } }
  (S.plan || []).forEach((x, j) => { if (x && ids.includes(x.zwfR) && x.orig && !(S.done || {})[j] && !(S.actual || {})[j]) { S.plan[j] = x.orig; ppLog('Plan-Abgleich: Änderung zurückgenommen', j, `Am ${DAYS[j]} steht wieder „${x.orig.n}“.`); } });
  bkUndo = u0; ids.forEach(k => { if (Z[k] && Z[k].pv === 'ja') { delete Z[k].pv; delete Z[k].pz; } });
}
/* Nach „Kein Rennen“: Zusatzfahrten dieses Tages, die wegen des Rennens ohne Vorschlag blieben, neu bewerten */
function zwfTagFrei(day, ids){ if (!zwfTagSperrt(day)) Object.values(S.p.extra || {}).filter(e => e && e.day === day && e.zws && !ids.includes(e.id)).forEach(e => { const s = e.seen; zwfBew(e.id); const n = (S.p.extra || {})[e.id]; if (n) n.seen = s; }); }
function zwfTun(id, st){
  try {
    const p = S.p, g0 = (mfMf().g || {})[id] ? id : mfGid(id), cid = g0 || id, ids = g0 ? mfMf().g[g0].ids.slice() : [id], rs = ids.map(mfRide).filter(Boolean); if (!p || !S.plan || !rs.length) return render();
    mfSnap(st === 'ja' ? wkL('Als Rennen gewertet.', 'Counted as a race.') : wkL('Nicht als Rennen gewertet.', 'Not counted as a race.'));
    mfUndo.o.P.pp = p.pp === undefined ? null : JSON.stringify(p.pp); mfUndo.o.S.ae = S.ae === undefined ? null : JSON.stringify(S.ae);
    mfUndo.o.S.prevPlan = S.prevPlan === undefined ? null : JSON.stringify(S.prevPlan); mfUndo.o.P.wh = p.wh === undefined ? null : JSON.stringify(p.wh); /* die Vorwoche gehört dazu */
    const Z = zwfSp(), war = zwfIst(cid), ein = (a, s) => { const z = Z[a.id] || {}; Z[a.id] = {...z, d:a.day, st:s, q:s === 'ja' && z.st !== 'frage' ? 'user' : z.q || 'user', min:Math.round((a.sec || 0) / 60)}; };
    if (st === 'ja') { const a = rs.find(r => Z[r.id] && Z[r.id].st === 'frage') || rs.slice().sort((x, y) => (y.np || 0) - (x.np || 0))[0]; ein(a, 'ja'); zwfFragen().forEach(([, z]) => { if (z.d === a.day) z.st = 'alt'; }); }
    else { rs.forEach((a, k) => { if (Z[a.id] || !k) ein(a, 'nein'); }); if (war) zwfVorWeg(ids); }
    zwfPutz(); zwfBew(cid); if (st === 'nein') { zwfTagFrei(rs[0].day, ids.concat(cid)); bkUndo = null; /* keine überholte Leiste neben der neuen; die Sicherung bleibt */ } exeShow = null; try { analyze(); } catch (e) { elog(e); } const q = ppSt(); if (q) q.sig = ''; ppRun('fahrt');
  } catch (e) { elog(e); } save(); render();
}
const zwfJa = id => zwfTun(id, 'ja'), zwfNein = id => zwfTun(id, 'nein');

/* ----- Anzeige ----- */
const zwfFrageUi = (id, r) => `${r ? `<p class="text-sm" data-noi18n><b>${esc(String(r.n || ''))}</b></p><p class="mb-2 text-xs" style="color:var(--mute)">${DAYS[(new Date(r.day + 'T12:00:00').getDay() + 6) % 7]}, ${mm(Math.round((r.sec || 0) / 60))}</p>` : ''}<p class="font-semibold">War das ein Rennen?</p><div class="mt-2 flex gap-2"><button class="btn !w-auto !px-4" style="min-height:44px;min-width:72px" onclick="zwfJa('${ja(id)}')">Ja</button><button class="ghost !w-auto !px-4" style="min-height:44px;min-width:72px" onclick="zwfNein('${ja(id)}')">Nein</button></div>`;
/* r (Name und Dauer) nur auf Heute, an der Fahrt stehen sie schon darüber */
const ZWF_BOX = 'border:1px solid var(--line);border-left:3px solid #d9a400;background:var(--tint)', ZWF_KANTE = 'border-left:4px solid #d9a400';
/* Heute: die offene Frage, sonst höchstens ein Satz zum Rennen von heute oder gestern */
function zwfHeute(){
  try {
    if (!S.p || !S.plan || !hasStarted(S.p)) return ''; const f = zwfFragen()[0], r = f && mfRide(f[0]);
    if (r) return `<section class="panel p-4" id="fx-zwf" style="${ZWF_KANTE}">${zwfFrageUi(mfGid(r.id) || r.id, r)}</section>`;
    const s = zwfSatz(), c = s && s === zwfCheckSatz() && !zwfKnopfDa() ? zwfCheckTag() : null; return s ? `<section class="panel p-4 text-sm" id="fx-zwf" style="${ZWF_KANTE}"><p><b>Nach dem Rennen</b></p><p class="mt-1">${s}</p>${c ? `<button class="btn mt-3 !w-auto !px-3" style="min-height:44px" onclick="zwfCheckGo(${ja(c.q.w)},${ja(c.q.i)})">Fitness-Check verschieben</button>` : ''}</section>` : '';
  } catch (e) { elog(e); return ''; }
}
/* Fahrtansicht: Frage, markiertes Rennen mit „Kein Rennen“ oder „Als Rennen werten“ (Rollenfahrten dieses Plans) */
function zwfRideBlock(id){
  try {
    const p = S.p, g = (mfMf().g || {})[id], rs = (g ? g.ids : [id]).map(mfRide).filter(Boolean), a = rs[0]; if (!p || !p.start || !S.plan || S.step !== 0 || !a || a.day < p.start || !rs.some(r => r.in) || mfIsCommute(id)) return '';
    const st = zwfSt(id), sec = rs.reduce((s, r) => s + (r.sec || 0), 0);
    if (st === 'frage') return `<div class="mt-3 p-3" id="fx-zwfr" style="${ZWF_BOX}">${zwfFrageUi(id)}</div>`;
    if (st === 'ja') return `<div class="mt-3 flex flex-wrap items-center gap-2 p-3" id="fx-zwfr" style="border:1px solid var(--line)"><span class="inline-flex" style="color:var(--teal)" aria-hidden="true">${ic('zwr', 20)}</span><b class="min-w-0 flex-1">Rennen</b><button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" onclick="zwfNein('${ja(id)}')">Kein Rennen</button></div>`;
    const e = zwfBewVon(id); if (sec < ZWF.nMin * 60 || (e && e.x && e.x.t === 'race')) return '';
    return `<div class="mt-3" id="fx-zwfr"><button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" onclick="zwfJa('${ja(id)}')">Als Rennen werten</button></div>`;
  } catch (e) { elog(e); return ''; }
}
/* Frage im Fenster der Bewertung (nach dem Hochladen), statt des Satzes „Anderes Training als geplant“ */
const zwfFrageBew = e => { try { const r = e && zwfSt(e.rid) === 'frage' && mfRide((e.grp || [e.rid])[0]); return r ? `<div class="mt-3 p-3 text-left" style="${ZWF_BOX}">${zwfFrageUi(e.rid)}</div>` : ''; } catch (er) { elog(er); return ''; } };
/* „Wusstest du schon?“, Suche und Neuigkeiten: offene Frage auf Heute, sonst die letzte Rollenfahrt dieses Plans, sonst die Fahrten */
const zwfDykZiel = () => (S.man || []).filter(r => r && r.in && r.day >= S.p.start && !mfIsCommute(r.id) && !mfGid(r.id)).sort((a, b) => String(b.ts).localeCompare(String(a.ts))).find(r => zwfRideBlock(r.id)) || null;
function zwfDyk(){
  try { if (!S.p) return; if (zwfFragen().length) { navGo(); return dykFocus('fx-zwf', '#fx-zwf button'); } const r = S.plan && zwfDykZiel(); if (r) { lbOpenRide(r.id); return dykFocus('fx-zwfr', '#fx-zwfr button'); } dykRides(); } catch (e) { elog(e); }
}
