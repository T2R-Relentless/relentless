/* ---------- F95: gefahrene Zwift-Rennen erkennen, Vorschlag für die Woche ----------
   Fachregeln: claude/fachvorgaben-f95-zwift-erkennung.md (0 bis 10), Plan: claude/plan-f95-zwift-erkennung-2027-01-02.md.
   Eindeutiger Name bei einer Rollenfahrt: markieren. Unklarer Name oder Verdacht aus dem Verlauf: fragen, nie still markieren.
   Gerechnet wird beim Einlesen (zwfErkenne, vor exeAuto), der Plan ändert sich nie ohne Tipp.
   Speicher S.p.zwf = {[Fahrt-ID]: {d Tag, st:'ja'|'frage'|'nein'|'alt', q:'name'|'verlauf'|'user', min, pv:'offen'|'ja'|'nein'|'alt' (Vorschlag
   zu diesem Rennen), v:{key, x} (frühere Einheit der Vorwoche)}}. Teil des Plans und damit der Sicherung; fehlt er, ist alles wie vorher. */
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
    'robopacer', 'pacer', 'meetup', 'fondo', 'warm[\\s-]?up', 'cool[\\s-]?down', 'openers', 'intervals', 'training', 'vor dem rennen', 'nach dem rennen', 'rennsimulation'].join('|')),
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
