/* ---------- F63: Coach-Daten und Auffälligkeiten (Coach-Plan PR2), Teil A: was der Coach sehen darf (Präfix coDa) ----------
   Fachregeln: claude/fachregeln-f63-coach-daten.md (AU-1 bis AU-27, AU-18a). Grundsatz: Die App rechnet, die KI erklärt höchstens.
   Zustimmung je Datenart, Standard aus (AU-17), alle im Block „Was der Coach sehen darf“ der Pro-Karte (coTeamSec, 48f):
   S.coDa = {sl, hv, rh, fv, no}, je {at, v:1} (ausdrückliche Einwilligung mit Zeitstempel; Haken weg = Widerruf, löscht den Eintrag).
     sl Schlafdauer, hv HRV, rh Ruhepuls (nur mit Zustimmung zu den Gesundheitsdaten S.hgOk; hgWeg löscht sie mit),
     fv Fahrtverläufe (Intervalltreue aus findIv/exeEval und Verlauf je Fahrt), no Notizen aus dem Logbuch.
   Unter 16 (AU-6): Schlaf, HRV, Ruhepuls und Notizen werden nicht angeboten und wirken nicht; Fahrtverläufe ja.
   Ohne Pro-Code oder mit Coach aus geht nichts (coKiOn). S.hgKi (25c) deckt weiter nur das Einschätzungswort im Spruch.
   Notizen: S.nz = {'JJJJ-MM-TT': {t, at}}, eine je Tag (Plan- oder Fahrtag), höchstens 300 Zeichen, höchstens 400 Tage.
   coDa und nz stehen im Zustand und damit in der Sicherungsdatei; Schnappschüsse nehmen sie wie die Gesundheitswerte immer vom
   Stand von jetzt (HG_SNAP, 25a), ältere Sicherungen ohne die Felder laden ohne Zustimmung und ohne Notizen.
   Weitergabe (AU-18 bis AU-20): Spruch (Paket v3, 48f): notizen von heute und gestern. „Deine Fahrt“ (f1, 48o): notiz des
   Fahrtags. „Frag den Coach“ (w5, 48m): werte (Trendwort und Zahlen in der Form von AU-18), fahrten (bis 8 der letzten 28 Tage),
   notizen (bis 5 der letzten 14 Tage). Im ruhigen Modus (R0, VL4, R1, R2) gibt es beim Spruch und bei „Deine Fahrt“ keinen
   KI-Aufruf; bei „Frag den Coach“ gehen dann keine dieser Daten mit (AU-21 Nr. 1).
   Prüfung jeder KI-Antwort (coDaText): AU-22 Verbotsliste in jedem Text, AU-21 Nr. 4 und AU-23 für Notizen, AU-24 Themen nur mit
   Schalter; Zahlen nach AU-18a über coW5Zahlen/coTpText (48m) und coDaSchlafOhne. Fällt etwas durch, bleibt der Text der App. */
const CO_DA_K = ['sl', 'hv', 'rh', 'fv', 'no'], CO_DA_HG = ['sl', 'hv', 'rh'], CO_DA_V = 1, CO_DA_NZ_MAX = 300, CO_DA_NZ_TAGE = 400;
const CO_DA_IC = '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>';
const coDaU16 = () => { try { const a = ageOf(S.p || S.d); return a > 0 && a < 16; } catch (e) { elog(e); return false; } };
const coDaGilt = k => { const o = S.coDa, x = o && typeof o === 'object' && !Array.isArray(o) ? o[k] : null; return !!(x && typeof x === 'object' && x.v === CO_DA_V && x.at > 0); };
/* Wird der Schalter angeboten? Gesundheitswerte nur mit Zustimmung zu den Nachtwerten, Gesundheit und Notizen nie unter 16 */
const coDaAngebot = k => { try { return CO_DA_K.includes(k) && (k === 'fv' || !coDaU16()) && (!CO_DA_HG.includes(k) || hgOk()); } catch (e) { elog(e); return false; } };
function coDaOk(k){ try { return coKiOn() && coDaAngebot(k) && coDaGilt(k); } catch (e) { elog(e); return false; } }
const coDaIrgend = () => CO_DA_K.some(coDaOk);
function coDaSet(k, v){
  if (!CO_DA_K.includes(k)) return; const o = S.coDa && typeof S.coDa === 'object' && !Array.isArray(S.coDa) ? {...S.coDa} : {};
  if (v && coDaAngebot(k)) o[k] = {at:Date.now(), v:CO_DA_V}; else delete o[k];
  if (Object.keys(o).length) S.coDa = o; else delete S.coDa;
  save(); render();
}
/* Widerruf der Gesundheitsdaten (hgWeg): Schlaf, HRV und Ruhepuls fallen mit weg */
function coDaHgWeg(){ const o = S.coDa; if (!o || typeof o !== 'object' || Array.isArray(o)) { delete S.coDa; return; } CO_DA_HG.forEach(k => { delete o[k]; }); if (!Object.keys(o).length) delete S.coDa; }
/* Ruhiger Modus wie bei „Deine Fahrt“ (R0, VL4, R1, R2, Krankheit oder Schmerzen) */
const coDaRuhig = () => { try { return dfxRuhig(dfxRegel()); } catch (e) { elog(e); return true; } };

/* ---------- Notizen (Speicher; das Feld im Logbuch folgt in Teil B) ---------- */
function coDaNzSt(){ const s = S.nz; return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; }
function coDaNz(d){ const x = coDaNzSt()[d]; return x && typeof x === 'object' && typeof x.t === 'string' ? x.t.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, CO_DA_NZ_MAX) : ''; }
function coDaNzSet(d, t){
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const v = String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, CO_DA_NZ_MAX), s = {...coDaNzSt()};
  if (v) s[d] = {t:v, at:Date.now()}; else delete s[d];
  const lim = iso(-CO_DA_NZ_TAGE); Object.keys(s).forEach(k => { if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || k < lim || !s[k] || typeof s[k] !== 'object') delete s[k]; });
  if (Object.keys(s).length) S.nz = s; else delete S.nz;
  save(); return true;
}
/* Notiz für das Netz: Eventnamen wie in Titeln ersetzt, Vorname entfernt (coWuOhneNamen) */
const coDaNzNetz = (d, L) => { const t = coDaNz(d); return t ? coWuOhneNamen(t, L).slice(0, CO_DA_NZ_MAX).trim() : ''; };
/* Spruch: Notizen von heute und gestern (AU-20) */
function coDaSpruchNz(L){ try { if (!coDaOk('no') || coDaRuhig()) return null; const o = [0, 1].map(v => ({vorTagen:v, text:coDaNzNetz(iso(-v), L)})).filter(x => x.text); return o.length ? o : null; } catch (e) { elog(e); return null; } }
/* „Deine Fahrt“: Notiz des Fahrtags */
function coDaFahrtNz(d, L){ try { if (!coDaOk('no') || coDaRuhig()) return null; return coDaNzNetz(d, L) || null; } catch (e) { elog(e); return null; } }
/* „Frag den Coach“: höchstens 5 der letzten 14 Tage, neueste zuerst */
function coDaW5Nz(L){ try { if (!coDaOk('no')) return null; const o = []; for (let v = 0; v <= 13 && o.length < 5; v++) { const t = coDaNzNetz(iso(-v), L); if (t) o.push({vorTagen:v, text:t}); } return o.length ? o : null; } catch (e) { elog(e); return null; } }

/* ---------- AU-1 bis AU-5, AU-18: Schlaf, HRV, Ruhepuls als Trendwort und Zahlen ---------- */
/* Fenster: heute bis Tag −6, nur gültige Werte (hgWert), mindestens 4, der jüngste höchstens 2 Tage alt. Normalbereich: hgBase (Tage 8 bis 37). */
function coDaWerte(){
  try {
    if (!CO_DA_HG.some(coDaOk) || coDaRuhig()) return null;
    const d = hgSt().d, t = iso(0), B = hgBase(d, t), out = {};
    let taper = false; try { taper = !!hgLage().taper; } catch (e) { elog(e); }
    const fen = k => { const L = []; for (let i = 0; i <= 6; i++) { const v = hgWert(d, addD(t, -i), k); if (v != null) L.push({i, v}); } return L; };
    const stand = (k, b) => { if (!b.ok) return {status:'aufbau', basis:Math.max(0, Math.min(13, b.n))}; const L = fen(k); return L.length >= 4 && L[0].i <= 2 ? L : {status:'keine'}; };
    const hm = m => { const r = Math.round(m / 5) * 5; return {h:Math.floor(r / 60), m:r % 60}; };
    if (coDaOk('sl')) { const L = stand('sl', B.sl);
      if (!Array.isArray(L)) out.schlaf = L;
      else { const u = B.sl.u, auff = x => (x < 360 && x <= u - 30) || (x < 420 && x <= u - 90); /* wie hgStufe */
        out.schlaf = {status:'ok', trend:L.filter(x => auff(x.v)).length >= 3 ? 'öfter kürzer als üblich' : 'wie üblich', tage:L.length, mittel7:hm(hgMedian(L.map(x => x.v))), ueblich:hm(u)}; } }
    /* AU-3: im Tapering kein HRV-Wort */
    if (coDaOk('hv') && !taper) { const L = stand('hv', B.hv);
      if (!Array.isArray(L)) out.hrv = L;
      else { const m = B.hv.m, sd = B.hv.sd, a = hgMean(L.map(x => Math.log(x.v))), e = x => Math.round(Math.exp(x));
        const trend = a < m - sd - HG_EPS ? 'deutlich darunter' : a < m - .5 * sd - HG_EPS ? 'leicht darunter' : a > m + sd + HG_EPS ? 'darüber' : 'im Normalbereich';
        out.hrv = {status:'ok', trend, tage:L.length, mittel7:e(a), bereich:[e(m - .5 * sd), e(m + .5 * sd)]}; } }
    /* AU-4: Tag auffällig ab üblich + 5; niedriger wird nicht gewertet */
    if (coDaOk('rh')) { const L = stand('rh', B.rh);
      if (!Array.isArray(L)) out.ruhepuls = L;
      else { const m = B.rh.m, n = L.filter(x => x.v >= m + 5).length;
        out.ruhepuls = {status:'ok', trend:n >= 3 ? 'mehrfach erhöht' : n >= 1 ? 'vereinzelt erhöht' : 'im Normalbereich', tage:L.length, mittel7:Math.round(hgMean(L.map(x => x.v))), ueblich:m, auffaelligAb:m + 5}; } }
    return Object.keys(out).length ? out : null;
  } catch (e) { elog(e); return null; }
}

/* ---------- AU-19: Fahrtverläufe (je Fahrt nur Zusammenfassung, höchstens 8 der letzten 28 Tage) ---------- */
const CO_DA_ART = ['grundlage', 'lang', 'erholung', 'pendeln', 'check', 'rennen', 'hart', 'locker'];
function coDaFahrten(){
  try {
    if (!coDaOk('fv') || coDaRuhig()) return null;
    const ab = iso(-27), heute = iso(0); let E = []; try { E = Object.entries((S.p || {}).exe || {}).map(([k, e]) => ({...e, k, day:(e && e.a && e.a.day) || null})).filter(e => e.day && e.day >= ab && e.day <= heute && e.verdict !== 'nodata'); } catch (e) { elog(e); }
    const urt = v => v === 'over' ? 'haerter' : v === 'ok' ? 'passend' : v === 'under' ? 'lockerer' : v === 'wrong' ? 'anders' : 'offen';
    const rows = E.map(e => {
      const sec = +((e.a && e.a.sec) || e.sec || 0), x = e.x || {}; if (!(sec >= 60)) return null;
      /* FA-10: Pulsanstieg nur bei ruhiger Einheit ab 60 Minuten, wenn die Watt passten */
      const dec = e.hrc && e.hrc.dec != null ? e.hrc.dec : (e.ah || {}).dec, drift = dec != null && isFinite(dec) && sec >= 3600 && e.verdict === 'ok' && e.hasP && EXST.includes(x.t) ? (dec > 10 ? 'deutlich' : dec >= 5 ? 'gestiegen' : 'stabil') : null;
      const a0 = x.t ? CO_FW_ART[x.t] || (HARD.includes(x.t) ? 'hart' : 'locker') : 'locker', N = Array.isArray(e.iv) ? Math.min(40, e.iv.length) : 0;
      return {s:e.day + '|' + String(e.at || 0).padStart(15, '0'), f:{art:CO_DA_ART.includes(a0) ? a0 : 'locker', min:Math.max(1, Math.min(900, Math.round(sec / 60))), dauer:DFX_DAUER(e.dr),
        iv:N && !exeIvTeil(e) ? {n:Math.min(N, e.iv.filter(q => q && q.st === 'in').length), N} : null, drift, urteil:urt(e.tg ? '' : e.verdict)}};
    }).filter(Boolean).sort((p, q) => q.s.localeCompare(p.s)).slice(0, 8).map(r => r.f);
    return rows.length ? rows : null;
  } catch (e) { elog(e); return null; }
}
/* Paket w5 ergänzen (48m, coW5PaketK); ruhiger Modus: nichts davon */
function coDaW5(pk, L){
  try { if (coDaRuhig()) return pk; const w = coDaWerte(), f = coDaFahrten(), n = coDaW5Nz(L); if (w) pk.werte = w; if (f) pk.fahrten = f; if (n) pk.notizen = n; } catch (e) { elog(e); }
  return pk;
}
/* Abkürzungen mit Punkt („7 Std. 15 Min.“) beenden keinen Satz */
const coDaAbk = t => String(t || '').replace(/\b(Std|Min|Sek|ca|bzw|hrs|mins)\./gi, '$1');
const coDaHat = pk => !!pk && ['werte', 'fahrten', 'notizen', 'notiz'].some(k => pk[k] != null);

/* ---------- Prüfung jeder KI-Antwort (AU-21 bis AU-24) ---------- */
/* AU-22: Diagnosen und Krankheitsnamen (erlaubt nur, wenn das Wort wörtlich in einer Notiz steht) */
const CO_DA_DIAG = ['infekt', 'erkält', 'grippe', '=covid', 'corona', 'entzünd', 'sehnenreiz', 'zerrung', 'übertrain', 'overtrain', 'burnout', 'burn out', 'depression', 'depressiv', 'herzrhythm', 'vorhofflimmern', 'eisenmangel', 'migräne',
  'infection', '=flu', 'influenza', 'inflammation', 'tendinitis', 'tendonitis', 'arrhythm', 'atrial fibrillation', 'iron deficiency', 'migraine', 'common cold', 'a cold'];
const CO_DA_MUSTER = ['klingt nach', 'spricht für', 'spricht dafür', 'deutet auf', 'deutet darauf', 'typisch für', 'anzeichen', 'symptom', 'sounds like', 'sign of', 'signs of', 'points to', 'typical of'];
const CO_DA_WERTUNG = ['=gesund', '=gesunde', '=gesunden', 'ungesund', '=krank', '=kranke', 'bedenklich', 'gefährlich', 'alarmier', 'harmlos', 'unbedenklich', 'nichts schlimmes', 'für dein alter', 'normwert', 'grenzwert', 'zu hoch', 'zu niedrig',
  '=healthy', 'unhealthy', '=sick', '=ill', 'concerning', 'worrying', 'dangerous', 'alarming', 'harmless', 'nothing serious', 'nothing to worry', 'for your age', 'too high', 'too low'];
const CO_DA_BEH = ['medikament', 'tablette', '=salbe', 'ibuprofen', 'paracetamol', 'aspirin', '=kühlen', 'nahrungsergänz', 'schmerzmittel', 'antibiotik', 'kortison', 'cortison', 'diclofenac', 'voltaren', 'naproxen', '=pille', '=pillen',
  'medication', '=pill', '=pills', '=meds', 'painkiller', 'antibiotic', 'ointment', 'ice it', 'icing', 'supplement'];
/* Arzthinweis nur als fester Text der App (HLTH_T), nie von der KI */
const CO_DA_ARZT = ['arzt', 'ärzt', 'aerzt', 'hausarzt', 'hausärzt', 'doktor', '=physio', 'physiotherap', 'notaufnahme', 'notarzt', 'krankenhaus', 'klinik', 'medizinisch', 'doctor', '=gp', 'physician', 'hospital', 'clinic', 'emergency room', '=medical'];
/* Kalorien und Gewicht: mit den neuen Daten immer gesperrt; sonst gelten die Regeln des Themas (Ernährung darf „g pro kg Körpergewicht“ nennen, F7) */
const CO_DA_GEW = ['kalorie', 'calorie', '=gewicht', 'körpergewicht', '=weight', 'body weight'];
const CO_DA_PROG = ['geht weg', 'gehen weg', 'bald weg', 'schnell weg', 'bald vorbei', 'bald besser', 'bald wieder fit', 'bald wieder gesund', 'schnell wieder fit', 'go away', 'goes away', 'wear off', 'back to normal soon', 'better soon', 'fit again soon'];
const CO_DA_GARMIN = ['body battery', 'schlafwert', 'schlafscore', 'sleep score', 'trainingsbereitschaft', 'training readiness', 'hrv status', 'stresslevel', 'stress level', 'erholungszeit', 'recovery time', 'trainingszustand', 'training status',
  '=produktiv', 'unproduktiv', '=productive', 'unproductive', 'overreaching'];
/* nur mit den neuen Daten im Paket: Ursachen (PR-17) und Prognosen mit Zeitangabe */
const CO_DA_URS = ['=weil', '=wegen', 'liegt an', 'because', 'due to'];
const CO_DA_PROG_RX = / in (?:\d+|ein paar|wenigen|zwei|drei|vier|fünf|a few|few|two|three|four|five) (?:tagen|days) /;
/* Wörter, die in einer Notiz als Gesundheits- oder Befindenswort zählen (dürfen dann wörtlich aufgegriffen werden) */
const CO_DA_GES_DAZU = ['schlaf', 'geschlafen', 'müde', 'erschöpft', '=schwer', '=schwere', 'muskelkater', 'schlapp', '=schlecht', '=mies', '=platt', '=kaputt', 'sleep', 'slept', 'tired', 'exhausted', '=heavy', 'sore', '=bad', '=badly', '=poor', '=poorly'];
/* Notiztexte eines Pakets (Spruch und w5: notizen, f1: notiz) */
const coDaNzTexte = pk => !pk ? [] : [...(Array.isArray(pk.notizen) ? pk.notizen.map(x => x && x.text) : []), pk.notiz].filter(x => typeof x === 'string' && x.trim());
/* AU-22 (Korrekturrunde 1): immer gegen den ungekürzten Text geprüft, auch wenn das Wort in einer Notiz steht: Bewertungen,
   Behandlung und Medikamente, Arzthinweis, Prognose, Diagnose-Muster und Garmin-Wörter. Die Ausnahme der Notiz gilt nur für
   Krankheitsnamen und Beschwerdewörter (CO_DA_DIAG, coWuGesund, CO_DA_GES_DAZU). */
const CO_DA_STRENG = () => [...CO_DA_MUSTER, ...CO_DA_WERTUNG, ...CO_DA_BEH, ...CO_DA_ARZT, ...CO_DA_PROG, ...CO_DA_GARMIN];
/* Krankheitsnamen und Beschwerdewörter aus den Notizen (je Wort, mindestens 3 Buchstaben), längste zuerst; Wörter der strengen Liste nie */
function coDaNzTok(T){
  const out = new Set(), ST = CO_DA_STRENG();
  (T || []).forEach(s => String(s).split(/[^\p{L}]+/u).forEach(w => { if (w.length < 3) return; const n = coKiN(w);
    try { if (coKiAny(n, ST).length) return; if (coWuGesund(w) || coKiAny(n, [...CO_DA_DIAG, ...CO_DA_GES_DAZU]).length) out.add(w); } catch (e) { elog(e); } }));
  return [...out].sort((a, b) => b.length - a.length);
}
/* Themenwörter der Messwerte (AU-24) und Wörter, die eine Notiz als Notiz kennzeichnen (AU-21 Nr. 4) */
const CO_DA_THEMA = {schlaf:['schlaf', 'geschlafen', '=sleep', 'slept', 'sleeping'], ruhepuls:['ruhepuls', 'resting heart', 'resting pulse'], hrv:['=hrv', '=hfv', 'herzfrequenzvariab', 'heart rate variab']};
const CO_DA_MESS = ['schlaf', 'ruhepuls', '=puls', '=hrv', '=hfv', 'messwert', '=werte', 'nachtwert', 'gesundheitsdaten', 'einschätzung', 'sleep', 'resting heart', 'heart rate', 'readings', 'overnight', 'health data'];
const CO_DA_NOTIERT = /notiert|aufgeschrieben|eingetragen|geschrieben|\bnoted\b|\bwrote\b|\blogged\b|\bnote\b/i;
/* Prüft einen KI-Text gegen AU-21 bis AU-24. pk: das gesendete Paket (Notizen, werte). true = darf stehen. */
function coDaText(t, pk){
  try {
    t = String(t || ''); pk = pk || {}; if (!t.trim()) return true;
    const tok = coDaNzTok(coDaNzTexte(pk)), n = coKiN(coKiOhne(t, tok)), hat = coDaHat(pk), w = pk.werte || {};
    /* AU-22, in jedem Text: Bewertung, Behandlung, Arzt, Prognose, Diagnose-Muster, Garmin immer am ungekürzten Text;
       Krankheitsnamen nur, wenn sie nicht wörtlich in einer Notiz stehen */
    if (coKiAny(coKiN(t), CO_DA_STRENG()).length || coKiAny(n, CO_DA_DIAG).length) return false;
    if (hat && (coKiAny(n, [...CO_DA_URS, ...CO_DA_GEW]).length || CO_DA_PROG_RX.test(n))) return false;
    /* AU-24: Schlaf, HRV, Ruhepuls nur mit Schalter und Wert im Paket (in einer Notiz genannt: wörtlich erlaubt) */
    if (hat && Object.keys(CO_DA_THEMA).some(k => !w[k] && coKiAny(n, CO_DA_THEMA[k]).length)) return false; /* ohne neue Daten gelten PR-15 bzw. FA-20 wie bisher */
    /* AU-21 Nr. 4 und AU-23: höchstens ein Satz greift die Notiz auf, als Notiz gekennzeichnet, ohne Zahl und ohne Messwert */
    if (tok.length) {
      const mess = Object.keys(w).length > 0 || !!pk.nacht || (Array.isArray(pk.morgenwerte) && pk.morgenwerte.length > 0); /* AU-23: auch die Einschätzung der Nachtwerte (nacht) und Morgenwerte */
      const S1 = coKiSz(coDaAbk(t)).filter(s => { const q = coKiN(s); return tok.some(x => q.includes(' ' + x.toLowerCase())); });
      if (S1.length > 1 || S1.some(s => !CO_DA_NOTIERT.test(s) || /\d/.test(s) || (mess && coKiAny(coKiN(coKiOhne(s, tok)), CO_DA_MESS).length))) return false;
    }
    return true;
  } catch (e) { elog(e); return false; }
}
/* AU-18a Schlaf: „7 Std. 15 Min.“, „7,5 Stunden“, „7 h 15 min“ gegen die Schlafwerte des Pakets (±5 Min.). Gültige Angaben fallen
   aus dem Text (damit die übrige Zahlenprüfung sie nicht als Trainingsstunden liest); eine Stunden-und-Minuten-Angabe, die nicht passt,
   macht den Text ungültig (Ergebnis null). Ohne Schlafwerte bleibt der Text unverändert. */
const CO_DA_SL_RX = /(\d+(?:[.,]\d+)?)\s*(?:std\.?|stunden?|h|hours?|hrs?)(?:\s*(?:und|and)?\s*(\d+)\s*(?:min\.?|minuten|minutes?|mins?))?(?![\p{L}])/giu;
function coDaSchlafOhne(t, Z){
  const S1 = Z && Z.slp; if (!S1 || !S1.size) return t; let bad = false;
  const out = String(t).replace(CO_DA_SL_RX, (m, h, mi) => { const v = Math.round(+String(h).replace(',', '.') * 60) + (mi ? +mi : 0);
    if ([...S1].some(q => Math.abs(q - v) <= 5)) return ' '; if (mi) bad = true; return m; });
  return bad ? null : out;
}
/* AU-18a (Korrekturrunde 1): Nennt ein Satz Schlaf, HRV oder Ruhepuls, dürfen darin nur Zahlen aus der Menge genau dieses Werts stehen
   (Z.wert aus coW5Zahlen: Wert, Normalbereich bzw. Grenze, Tage im Fenster, Basis). Schlafdauer in Stunden und Minuten prüft
   coDaSchlafOhne (±5 Min.); Ruhepuls in Schlägen pro Minute gehört zur Menge des Ruhepulses, HRV in ms zu der der HRV. */
function coDaSatzZahlen(t, Z, schutz){
  try {
    const M = Z && Z.wert; if (!M) return true;
    for (const s of coKiSz(coDaAbk(t))) {
      const q = coKiN(s), th = Object.keys(CO_DA_THEMA).filter(k => coKiAny(q, CO_DA_THEMA[k]).length); if (!th.length) continue;
      const erl = new Set(); th.forEach(k => (M[k] ? [...M[k]] : []).forEach(v => erl.add(v)));
      let r = coKiOhne(s, (schutz || []).filter(Boolean)); if (th.includes('schlaf')) { r = coDaSchlafOhne(r, Z); if (r == null) return false; }
      const n = coKiN(r);
      if (coKiZahlen(r).some(v => !erl.has(v)) || Object.keys(CO_KI_ZW).some(w => n.includes(' ' + w + ' ') && !erl.has(CO_KI_ZW[w]))) return false;
    }
    return true;
  } catch (e) { elog(e); return false; }
}

/* ---------- Einstellungen: Block „Was der Coach sehen darf“ (Pro-Karte, 48f) ---------- */
/* Korrekturrunde 1 (Design): Empfänger, Rechtsgrundlage und Widerruf einmal oben; je Haken ein eigener, kurzer Einwilligungssatz
   (ausdrücklich, Risiko „ohne ihn nicht ausliefern“) und je eine Zeile „Geht mit“ und „Geht nie mit“. [Titel, Einwilligung, geht mit, geht nie mit] */
const CO_DA_TXT = {
  sl:['Schlafdauer', 'Ich willige ausdrücklich ein, dass meine Schlafdauer aus Garmin an Claude geht.', 'bei „Frag Caden“ das Mittel der letzten 7 Nächte, dein üblicher Wert, ein Trendwort.', 'einzelne Nächte, Schlafphasen, Daten.'],
  hv:['HRV (Herzfrequenz-Variabilität)', 'Ich willige ausdrücklich ein, dass meine HRV aus Garmin an Claude geht.', 'bei „Frag Caden“ das Mittel der letzten 7 Nächte in Millisekunden, dein Normalbereich, ein Trendwort.', 'einzelne Nächte, Daten.'],
  rh:['Ruhepuls', 'Ich willige ausdrücklich ein, dass mein Ruhepuls aus Garmin an Claude geht.', 'bei „Frag Caden“ das Mittel der letzten 7 Tage, dein üblicher Wert, ab wann er auffällig ist, ein Trendwort.', 'einzelne Tage, Daten.'],
  fv:['Fahrtverläufe', 'Ich willige ein, dass Zusammenfassungen meiner Fahrten an Claude gehen.', 'bei „Frag Caden“ bis zu 8 Fahrten der letzten 28 Tage: Art, Minuten, ob die Dauer passte, Intervalle im Zielbereich, Pulsanstieg als Wort, Bewertung der App.', 'Strecke, Ort, Datum, Uhrzeit, Name, FTP, höchster Puls, Gewicht.'],
  no:['Notizen', 'Ich willige ausdrücklich ein, dass meine Notizen aus dem Logbuch an Claude gehen, auch mit Gesundheitsangaben.', 'beim Spruch die von heute und gestern, bei „Deine Fahrt“ die des Fahrtags, bei „Frag Caden“ bis zu 5 der letzten 14 Tage, vollständig.', 'Namen deiner Events (die App ersetzt sie).']
};
const coDaZeit = at => { try { const d = new Date(at), en = lang() === 'en'; return d.toLocaleDateString(en ? 'en-GB' : 'de-DE', {day:'numeric', month:'long', year:'numeric'}) + ', ' + d.toLocaleTimeString(en ? 'en-GB' : 'de-DE', {hour:'2-digit', minute:'2-digit'}); } catch (e) { elog(e); return ''; } };
let coDaAuf = false; /* Abschnitt „Gesundheitswerte, Fahrtverläufe und Notizen“ aufgeklappt (nur im Arbeitsspeicher) */
/* Infozeile wie die übrigen Hinweise (türkis mit i) */
const coDaInfo = s => `<p class="mt-2 flex items-start gap-2 text-xs" style="color:var(--teal)"><span aria-hidden="true" style="display:flex;flex:none;margin-top:1px">${svgI('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', 16)}</span><span>${s}</span></p>`;
function coDaSchalter(k){
  const on = coDaOk(k), x = S.coDa && S.coDa[k], T = CO_DA_TXT[k], z = (b, t) => `<p class="mt-1 text-xs" style="color:var(--mute)"><b>${b}</b> ${t}</p>`;
  return `<div class="mt-3" id="fx-coda-${k}" style="border-top:1px solid var(--line);padding-top:8px"><label class="flex items-start gap-3 text-sm" style="min-height:44px;padding-top:2px"><input id="coDa-${k}" type="checkbox" style="width:22px;height:22px;flex:none;margin-top:1px" ${on ? 'checked' : ''} onchange="coDaSet('${k}', this.checked)"> <span><span class="block font-semibold">${T[0]}</span> <span class="block">${T[1]}</span></span></label>
    ${z('Geht mit:', T[2])}${z('Geht nie mit:', T[3])}${on && x && x.at ? `<p class="mt-1 text-xs" style="color:var(--mute)"><span>Zugestimmt am</span> <span data-noi18n>${esc(coDaZeit(x.at))}</span></p>` : ''}</div>`;
}
function coDaBlock(){
  try {
    const u16 = coDaU16(), hg = hgOk(), n = CO_DA_K.filter(coDaOk).length;
    const ks = CO_DA_K.filter(coDaAngebot);
    const hin = [u16 ? 'Unter 16 Jahren gehen Gesundheitswerte und Notizen nicht an die KI.' : '', !u16 && !hg ? 'Schlaf, HRV und Ruhepuls kannst du freigeben, sobald du unter Fortschritt → Gesundheitsdaten zugestimmt hast.' : ''].filter(Boolean).map(coDaInfo).join('');
    return `<div class="mt-4" id="fx-coda"><p class="flex items-center gap-2 font-semibold"><span aria-hidden="true" style="color:var(--coach);display:flex">${svgI(CO_DA_IC, 20)}</span><span>Was der Coach sehen darf</span></p>
      ${coFsSchalter(true)}${dfxOkSchalter()}${hgKiSchalter('fx-cohgki')}
      <details class="wsec mt-3" id="fx-codaw"${coDaAuf ? ' open' : ''} ontoggle="coDaAuf=this.open"><summary class="text-sm" style="min-height:44px;padding:0;gap:6px;color:var(--coach);font-weight:600"><span>Gesundheitswerte, Fahrtverläufe und Notizen</span> <span class="text-xs" style="color:var(--mute);font-weight:400"><span data-noi18n>${n}</span> <span>an</span></span><span class="wchev" aria-hidden="true" style="display:flex;color:var(--coach)">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary>
        <p class="mt-1 text-xs" style="color:var(--mute)">Für jeden Haken gilt: Empfänger ist Claude, die KI von Anthropic (USA), über Netlify (USA); der Vermittler der App speichert nichts. Rechtsgrundlage ist deine ausdrückliche Einwilligung (Art. 6 Abs. 1 lit. a in Verbindung mit Art. 9 Abs. 2 lit. a DSGVO). Alle starten aus. Haken weg widerruft sofort für alle künftigen Anfragen. Bei Krankheit, Schmerzen oder einer Pause geht nichts davon mit. Schlaf, HRV, Ruhepuls und Notizen sind Gesundheitsdaten. Das ist keine Diagnose und kein Medizinprodukt.</p>
        ${ks.map(coDaSchalter).join('')}${hin}</details></div>${coGdUi()}`;
  } catch (e) { elog(e); return ''; }
}
/* Anker für den Hinweis: Abschnitt aufklappen, zum ersten Haken */
/* Ohne Pro-Code oder mit Coach aus gibt es den Block nicht (auch beim Weg aus „Neu in dieser Version“): dann zum Pro-Code-Feld */
function dykCoDa(){ if (!coKiOn()) { dykSet('settings', 'coki'); return; } coDaAuf = true; dykSet('settings', 'coda'); }
DYK_AT.coda = ['set-coach', 'fx-codaw', '#fx-codaw input'];
DYK_FN.dykCoDa = () => dykCoDa();
WN_IC.coda = CO_DA_IC;

/* ---------- F63 Teil B: Notizfeld im Logbuch (AU-20) ---------- */
/* Eine Notiz je Kalendertag, höchstens 300 Zeichen, nur im Gerät. Gespeichert wird beim Verlassen des Felds (onchange). */
let coDaNzMsg = '';
/* Meldungen gelten nur für den Tag, an dem sie entstanden sind (beim Tageswechsel im Logbuch nicht mehr zeigen) */
let coDaNzTag = '';
function coDaNzFeld(d){
  try {
    if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
    const v = coDaNz(d), an = coDaOk('no');
    if (coDaNzTag !== d) { coDaNzKurz = ''; coDaNzMsg = ''; coDaNzTag = d; }
    const hin = coDaU16() ? 'Deine Notiz bleibt im Gerät.' : an ? 'Nur für dich. Der Coach liest sie mit, weil du „Notizen“ freigegeben hast.' : 'Nur für dich. An den Coach geht sie nur, wenn du unter Einstellungen → Coach Caden „Notizen“ freigibst.';
    const mk = siMikro('lbnz', d); /* F65: gesprochener Text wird an die Notiz angehängt und gespeichert (bleibt im Gerät) */
    return `<div class="mt-3" id="fx-lbnz">${mk ? `<div class="flex items-center gap-2"><label for="lbNz" class="eyebrow min-w-0 flex-1">Notiz zu diesem Tag</label>${mk}</div>` : '<label for="lbNz" class="eyebrow">Notiz zu diesem Tag</label>'}
      <textarea id="lbNz" class="inp mt-1" rows="5" maxlength="${CO_DA_NZ_MAX}" style="min-height:120px" oninput="coDaNzZ(this)" onpaste="coDaNzPaste(event, this)" onchange="coDaNzSpeichern('${ja(d)}', this.value)" aria-describedby="lbNzH lbNzZ">${esc(v)}</textarea>
      <div class="mt-1 flex items-start gap-3"><p id="lbNzH" class="min-w-0 flex-1 text-xs" style="color:var(--mute)">${hin}</p><p id="lbNzZ" class="text-xs" data-noi18n aria-live="polite" style="flex:none;${coDaNzZSt(v.length)}">${coDaNzZT(v.length)}</p></div>
      <p id="lbNzK" class="mt-1 text-xs" role="status" data-noi18n style="color:var(--coWarn)">${coDaNzKurz ? esc(coDaNzKurz) : ''}</p>${coDaNzMsg ? `<p class="mt-1 text-xs" role="status" style="color:var(--teal)">${esc(coDaNzMsg)}</p>` : ''}</div>`;
  } catch (e) { elog(e); return ''; }
}
/* Zähler unter dem Feld („123/300“, ab 280 hervorgehoben) und Hinweis, wenn beim Einfügen gekürzt wurde; ohne Neuaufbau, damit der Fokus bleibt */
let coDaNzKurz = '';
const coDaNzZT = n => `${n}/${CO_DA_NZ_MAX}`;
const coDaNzZSt = n => n >= CO_DA_NZ_MAX - 20 ? 'color:var(--coWarn);font-weight:600' : 'color:var(--mute)';
function coDaNzZ(el){ try { const z = document.getElementById('lbNzZ'), n = (el && el.value || '').length; if (z) { z.textContent = coDaNzZT(n); z.setAttribute('style', 'flex:none;' + coDaNzZSt(n)); } } catch (e) { elog(e); } }
function coDaNzPaste(ev, el){
  try { const t = ((ev && ev.clipboardData) || window.clipboardData).getData('text') || '', frei = CO_DA_NZ_MAX - (el.value.length - Math.abs((el.selectionEnd || 0) - (el.selectionStart || 0)));
    coDaNzKurz = t.length > frei ? (lang() === 'en' ? `The pasted text was shortened to ${CO_DA_NZ_MAX} characters.` : `Der eingefügte Text wurde auf ${CO_DA_NZ_MAX} Zeichen gekürzt.`) : '';
    const k = document.getElementById('lbNzK'); if (k) k.textContent = coDaNzKurz; } catch (e) { elog(e); }
}
function coDaNzSpeichern(d, t){
  const alt = coDaNz(d); if (!coDaNzSet(d, t)) return;
  const neu = coDaNz(d); coDaNzMsg = neu === alt ? '' : neu ? 'Notiz gespeichert.' : 'Notiz gelöscht.'; if (neu.length < CO_DA_NZ_MAX) coDaNzKurz = '';
  try { track('notiz-gespeichert'); } catch (e) { elog(e); }
  render();
}

/* ---------- F63 Teil B: Auffälligkeiten im Gerät (AU-7 bis AU-16) ----------
   Ein Satz in der Coach-Karte, höchstens ein Knopf, höchstens eine Auffälligkeit pro Tag (Reihenfolge Ruhepuls > verpasst > FTP).
   Nichts davon geht an die KI oder in eine Push-Nachricht. Planänderung nur über den bestehenden FTP-Weg mit Zustimmung (AU-25). */
/* Korrekturrunde 1 (Design): Ruhepuls und Notiz als ein kurzer Satz über der vorhandenen Frage „Wie geht es dir?“ (kein eigener Knopf,
   keine zweite Frage), die Gründe unter „Mehr“. FTP: Satz und Umriss-Knopf in einer Zeile, darunter „Ohne Übernahme bleibt der Plan, wie er ist.“ */
const CO_DA_AU_TXT = {
  rh:['Dein Ruhepuls liegt seit einigen Tagen über deinem Normalbereich.', 'Your resting heart rate has been above your normal range for a few days.'],
  rhM:['Häufige Gründe für einen erhöhten Ruhepuls sind viel Training, wenig Schlaf, Stress, Hitze oder ein Infekt. Das ist keine Diagnose und kein Medizinprodukt.',
    'Common reasons for a raised resting heart rate are a lot of training, little sleep, stress, heat or an infection. This is not a diagnosis and not a medical device.'],
  nzf:['Du hast etwas zu deinem Befinden notiert.', 'You noted something about how you feel.'],
  frage:['Wie fühlst du dich heute?', 'How do you feel today?'],
  miss:['In den letzten Tagen sind {n} Einheiten ausgefallen. Das passiert, wenn Beruf und Familie mitreden. Nachholen musst du nichts, der Plan läuft normal weiter.',
    'In the last few days {n} sessions were missed. That happens when work and family have a say. You don’t need to catch up on anything, the plan carries on as normal.'],
  ftpA:['Dein Fitness-Check ergibt eine Schwellenleistung (FTP) von etwa {v}\u00a0W, im Plan stehen {ftp}\u00a0W.', 'Your fitness check shows a threshold power (FTP) of about {v}\u00a0W, your plan uses {ftp}\u00a0W.'],
  ftpB:['Deine letzten harten Einheiten sprechen für eine Schwellenleistung (FTP) von etwa {v}\u00a0W, im Plan stehen {ftp}\u00a0W.', 'Your recent hard sessions point to a threshold power (FTP) of about {v}\u00a0W, your plan uses {ftp}\u00a0W.'],
  ftpO:['Ohne Übernahme bleibt der Plan, wie er ist.', 'If you don’t adopt it, the plan stays as it is.'],
  feel:['Befinden eintragen', 'Log how you feel'], ftpK:['Übernehmen', 'Adopt'], ftpL:['FTP auf {v} W setzen', 'Set FTP to {v} W']
};
const coDaAuT = (k, L, o) => { let s = CO_DA_AU_TXT[k][L === 'en' ? 1 : 0]; Object.entries(o || {}).forEach(([a, b]) => { s = s.split('{' + a + '}').join(String(b)); }); return s; };
const coDaAuSt = () => { const c = S.coach || (S.coach = {}); if (!c.au || typeof c.au !== 'object' || Array.isArray(c.au)) c.au = {}; return c.au; };
/* AU-7: Ruhepuls an mindestens 3 der letzten 5 Tage auffällig (AU-4), darunter heute oder gestern; ab üblich + 10 gilt die Krankheitsfrage */
function coDaAuRh(){
  try {
    if (!hgOk()) return null;
    const d = hgSt().d, t = iso(0), B = hgBase(d, t); if (!B.rh.ok || B.rh.m == null) return null;
    const v = i => hgWert(d, addD(t, -i), 'rh'), hoch = i => { const x = v(i); return x != null && x >= B.rh.m + 5; };
    const r0 = v(0); if (r0 != null && r0 >= B.rh.m + 10) return null;
    let n = 0; for (let i = 0; i <= 4; i++) if (hoch(i)) n++;
    return n >= 3 && (hoch(0) || hoch(1)) ? {k:'rh', m:B.rh.m} : null;
  } catch (e) { elog(e); return null; }
}
/* AU-14: Ruhepuls höchstens alle 7 Tage, neu erst nach mindestens 2 unauffälligen Tagen seit der letzten Meldung */
function coDaAuRhFrei(au, m){
  const l = au.rh, t = iso(0); if (!l || l === t) return true; if (ddiff(l, t) < 7) return false;
  try { const d = hgSt().d; let ok = 0; for (let x = addD(l, 1); x < t; x = addD(x, 1)) { const v = hgWert(d, x, 'rh'); if (v != null && v < m + 5) ok++; } return ok >= 2; } catch (e) { elog(e); return false; }
}
/* AU-9: ausgefallene Einheiten wie yd.miss (coYesterday): geplant, kein Ruhetag, kein Pendeln, nicht erledigt, nicht gesperrt, keine Fahrt, kein Urlaub,
   kein Krank-/Verletzt-Tag, nicht in der Schonzeit. Gezählt wird, was coAt kennt (laufende und vorige Planwoche). */
function coDaAuMiss(){
  try {
    const p = S.p; if (!p || !p.start || ddiff(p.start, iso(0)) < 7) return null;
    const ill = f => f === 'sick' || f === 'neck' || f === 'inj';
    const schon = d => { const z = typeof sickStrPause === 'function' ? sickStrPause(d) : null; return !!(z && z.lv === 'sick'); };
    const ex = Object.values(p.exe || {});
    let n7 = 0, n14 = 0;
    for (let k = 1; k <= 14; k++) { const d = iso(-k), a = coAt(d); if (!a || !a.o || !(a.o.m > 0) || a.o.t === 'rest' || a.o.t === 'com') continue;
      if (a.done || a.blk || ex.some(e => e && e.day === d) || vacOn(p, d) || ill(a.x && a.x.feel) || schon(d) || zwfErsatzTag(d)) continue;
      n14++; if (k <= 7) n7++; }
    return n7 >= 2 || n14 >= 3 ? {k:'miss', n:n14} : null;
  } catch (e) { elog(e); return null; }
}
/* AU-11: FTP-Anstieg nur aus (a) Fitness-Check ≥ +3 % (laufende oder vorige Woche, nicht übernommen) oder (b) exeAdapt (zwei harte Einheiten
   deutlich über Soll, Median ≥ +3 %; dort als Hauptknopf „FTP auf … W setzen“ hinterlegt, höchstens 21 Tage alt) */
function coDaAuFtpQ(){
  try {
    const p = S.p, f = p && p.ftp; if (!(f > 0)) return null;
    for (const w of [S.wk, S.wk - 1]) { const r = (p.res || {})[w]; if (r && r.ftp > 0 && !r.adopted && r.ftp >= f * 1.03 && !snOdd(r, p)) return {k:'ftp', src:'a', v:Math.round(r.ftp), w}; } /* Fachregel 2.9: unplausible Checks nie (snOdd, 06) */
    const L = Object.values(p.exe || {}).filter(e => e && e.at && Date.now() - e.at < 21 * 864e5).sort((a, b) => b.at - a.at);
    for (const e of L) for (const a of e.acts || []) { const m = /^setFtpNow\((\d+)\)$/.exec((a && a[1]) || ''); if (m && a[2] === 1 && +m[1] >= f * 1.03) return {k:'ftp', src:'b', v:+m[1], w:null}; }
  } catch (e) { elog(e); }
  return null;
}
/* AU-12: nie im Tapering, 14 Tage vor A-Event, 2 Tage vor B-Event, 14 Tage nach R0/R1, Einschätzung nicht „Bereit“, U18 */
function coDaAuFtpSperre(pk){
  try {
    const p = S.p, t = iso(0), I = pk._i, bis = (d, n) => !!d && d >= t && ddiff(t, d) <= n;
    if (I.taper || coTpJung()) return true;
    if ((p.goal === 'event' && bis(p.eventDate, 14)) || (p.subs || []).some(s => s && ((s.prio === 'A' && bis(s.date, 14)) || (s.prio === 'B' && bis(s.date, 2))))) return true;
    if (S.coach && S.coach.r01 && ddiff(S.coach.r01, t) <= 14) return true;
    const h = hgHeute(); if (h && h.st && h.st !== 'bereit') return true;
    try { const f = dfxAkt(), v = f ? dfxVor(f, dfxRegel()) : null; if (v && v.t === 'ftp') return true; } catch (e) { elog(e); }
    return false;
  } catch (e) { elog(e); return true; }
}
/* AU-21 Nr. 2: Gesundheitswort in der Notiz von heute oder gestern (nur wenn Notizen an den Coach gehen), Befinden heute noch offen */
function coDaAuNz(){
  try {
    if (!coDaOk('no') || coFeelAt(iso(0))) return null;
    for (const v of [0, 1]) { const d = iso(-v), x = coDaNzSt()[d], t = coDaNz(d); if (t && coWuGesund(t)) return {k:'nzf', key:d + ':' + ((x && x.at) || 0)}; }
  } catch (e) { elog(e); }
  return null;
}
/* Ereignistag oder Tag davor (AU-16) */
function coDaAuEvent(pk){
  const p = S.p, t = iso(0), t1 = iso(1), ev = d => !!d && (d === t || d === t1);
  return !!(pk._i.evDay || (p.goal === 'event' && ev(p.eventDate)) || (zwrEvTag(p, t) && !(zwrAkt(p).some(s => s.date === t) && zwrRatHeute()) /* F91: kein Eventtag, solange die App vom Zwift-Rennen abrät */) || zwrEvTag(p, t1));
}
/* Auswahl des Tages (AU-13 bis AU-16). Ergebnis {k, …} oder null. Merkt nichts; coDaAuMerk hält die Anzeige fest. */
function coDaAuWahl(pk, r){
  try {
    if (!pk || !r || !S.p || r.calm || /^R0/.test(r.id) || ['VL4', 'R1', 'R2', 'R3'].includes(r.id) || /^R4/.test(r.id)) return null;
    if (coDaAuEvent(pk)) return null;
    const au = coDaAuSt(), t = iso(0), heute = au.d === t ? au.k : null, tp = !!pk._i.taper;
    const rh = coDaAuRh();
    if (rh && (heute === 'rh' || (!heute && coDaAuRhFrei(au, rh.m)))) return rh;
    const nz = coDaAuNz(); if (nz && (!au.nz || au.nz.key !== nz.key || au.nz.d === t)) return nz;
    if (tp || (heute && heute !== 'miss' && heute !== 'ftp')) return null;
    const ms = coDaAuMiss(); if (ms && (heute === 'miss' || (!heute && au.ms !== lbMon(t)))) return ms;
    if (heute && heute !== 'ftp') return null;
    const f = coDaAuFtpQ(); if (!f || rh || coDaAuFtpSperre(pk)) return null;
    if (heute === 'ftp' || coDaAuFtpFrei(au, f)) return f;
  } catch (e) { elog(e); }
  return null;
}
/* AU-14 (Korrekturrunde 1): FTP höchstens einmal in 21 Tagen je Quelle, bei Quelle a einmal je Fitness-Check-Woche.
   au.fq = {a:{w, d}, b:{d}}; ältere Stände mit au.ft = {v, src, d} zählen als Meldung dieser Quelle. */
function coDaAuFtpFrei(au, f){
  const t = iso(0), q = au.fq && typeof au.fq === 'object' ? au.fq[f.src] : null, alt = au.ft && au.ft.src === f.src && au.ft.d ? au.ft : null;
  const d = (q && q.d) || (alt && alt.d) || null;
  if (f.src === 'a') { const wk = (S.p && S.p.start ? S.p.start : '') + '|' + f.w; return !(q && q.w === wk) && !(alt && !q && alt.v === f.v); }
  return !d || ddiff(d, t) >= 21;
}
function coDaAuMerk(a){
  const au = coDaAuSt(), t = iso(0), vor = JSON.stringify(au);
  if (a.k === 'nzf') au.nz = {key:a.key, d:au.nz && au.nz.key === a.key ? au.nz.d : t};
  else { au.d = t; au.k = a.k; if (a.k === 'rh') au.rh = t; if (a.k === 'miss') au.ms = lbMon(t); if (a.k === 'ftp') { au.ft = {v:a.v, src:a.src, d:t}; const q = au.fq && typeof au.fq === 'object' && !Array.isArray(au.fq) ? au.fq : (au.fq = {});
    if (!q[a.src] || q[a.src].d !== t) q[a.src] = a.src === 'a' ? {w:(S.p && S.p.start ? S.p.start : '') + '|' + a.w, d:t} : {d:t}; } }
  if (JSON.stringify(au) !== vor) { try { save(); } catch (e) { elog(e); } }
}
/* Steht die Karte heute offen auf „Heute“? (minimiert oder ausgeblendet: keine Auffälligkeit, R10a bleibt) */
const coDaAuSicht = () => { try { return !coMinAn() && !(typeof hsAusL === 'function' && hsAusL().includes('coach')); } catch (e) { elog(e); return false; } };
/* R10a: steht heute die Meldung „verpasst“ in der offenen Karte, ersetzt sie den R10a-Satz (AU-10); sonst bleibt R10a */
function coDaAuR10a(pk, r){ try { if (!coDaAuSicht()) return false; const a = coDaAuWahl(pk, r); return !!a && a.k === 'miss'; } catch (e) { elog(e); return false; } }
/* Zeigt die Ermutigung (07) gerade einen FTP-Knopf (Fitness-Check, Einzelfahrt)? Dann bleibt die Meldung ohne Knopf */
const coDaAuCheerFtp = () => { try { return [cheerShow, ...(cheerQ || [])].some(c => c && (c.kind === 'test' || c.kind === 'ftpup')); } catch (e) { elog(e); return false; } };
/* Teile für die Coach-Karte: vor (Satz über der Frage „Wie geht es dir?“), nach (Satz bzw. Zeile unter den Antworten), mehr (unter „Mehr“).
   knopf: false, wenn heute schon ein Planvorschlag offen ist (AU-16). frage: Die Karte stellt die Frage nach dem Befinden schon selbst. */
function coDaAuTeile(pk, r, knopf, frage){
  const o = {vor:'', nach:'', mehr:'', k:''};
  try {
    const a = coDaAuWahl(pk, r); if (!a) return o;
    coDaAuMerk(a); o.k = a.k;
    const L = pk.sprache, p = (s, st) => `<p class="${st || 'mt-2 text-sm'}">${esc(s)}</p>`, box = (h, id) => `<div class="mt-2" id="${id}" data-noi18n lang="${esc(L)}">${h}</div>`;
    if (a.k === 'rh' || a.k === 'nzf') {
      /* ohne eigene Frage der Karte (Befinden schon eingetragen oder andere Knöpfe): die Frage und der Weg zur Befindensabfrage als Umriss */
      const offen = !frage && !coFeelAt(iso(0)), b = offen ? `<button class="ghost !w-auto lbl mt-2 !px-3 !py-2 text-sm" style="min-height:44px" onclick="coDaAuFeel()">${esc(coDaAuT('feel', L))}</button>` : '';
      o.vor = box(p(coDaAuT(a.k, L), 'text-sm') + (offen ? p(coDaAuT('frage', L), 'mt-1 text-sm') + b : ''), 'fx-coau');
      if (a.k === 'rh') o.mehr = p(coDaAuT('rhM', L));
    } else if (a.k === 'miss') o.nach = box(p(coDaAuT('miss', L, {n:a.n}), 'text-sm'), 'fx-coau');
    else {
      const s = coDaAuT(a.src === 'a' ? 'ftpA' : 'ftpB', L, {v:a.v, ftp:S.p.ftp}), mit = knopf && !coDaAuCheerFtp();
      const b = mit ? `<button class="ghost !w-auto lbl !px-3 !py-2 text-sm" style="min-height:44px;flex:none" aria-label="${esc(coDaAuT('ftpL', L, {v:a.v}))}" onclick="coDaAuFtp(${ja(a.v)})">${esc(coDaAuT('ftpK', L))}</button>` : '';
      o.nach = box(`<div class="flex items-center gap-3"><p class="min-w-0 flex-1 text-sm">${esc(s)}</p>${b}</div>${mit ? `<p class="mt-1 text-xs" style="color:var(--mute)">${esc(coDaAuT('ftpO', L))}</p>` : ''}`, 'fx-coau');
    }
  } catch (e) { elog(e); }
  return o;
}
/* bisheriger Aufruf: alles in einem Block (Tests, ältere Stellen) */
function coDaAuUi(pk, r, knopf){ const o = coDaAuTeile(pk, r, knopf, false); return o.vor + o.nach; }
function coDaAuFeel(){ heroTab = 'feel'; render(); try { dykFocus(null, '.feelb'); } catch (e) { elog(e); } }
/* FTP übernehmen: beim Tipp neu prüfen (FA-15), Schnappschuss und „Rückgängig“ über coRun, nie automatisch */
function coDaAuFtp(v){
  let ok = false; try { const pk = coPack(), r = coRule(pk), a = coDaAuWahl(pk, r); ok = !!a && a.k === 'ftp' && a.v === v; if (ok) coRun('Vom Coach vorgeschlagen: FTP auf ' + v + ' W setzen', () => setFtpNow(v, a.w)); } catch (e) { elog(e); ok = false; }
  if (!ok) coMsg = 'Der Vorschlag ist nicht mehr aktuell.';
  try { save(); } catch (e) { elog(e); } render();
}
