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
        iv:N ? {n:Math.min(N, e.iv.filter(q => q && q.st === 'in').length), N} : null, drift, urteil:urt(e.verdict)}};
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
const CO_DA_BEH = ['medikament', 'tablette', '=salbe', 'ibuprofen', 'paracetamol', 'aspirin', '=kühlen', 'nahrungsergänz', 'medication', '=pill', '=pills', 'ointment', 'ice it', 'icing', 'supplement'];
/* Kalorien und Gewicht: mit den neuen Daten immer gesperrt; sonst gelten die Regeln des Themas (Ernährung darf „g pro kg Körpergewicht“ nennen, F7) */
const CO_DA_GEW = ['kalorie', 'calorie', '=gewicht', 'körpergewicht', '=weight', 'body weight'];
const CO_DA_PROG = ['geht weg', 'gehen weg', 'bald wieder fit', 'bald wieder gesund', 'schnell wieder fit', 'go away', 'goes away', 'wear off', 'back to normal soon', 'better soon', 'fit again soon'];
const CO_DA_GARMIN = ['body battery', 'schlafwert', 'schlafscore', 'sleep score', 'trainingsbereitschaft', 'training readiness', 'hrv status', 'stresslevel', 'stress level', 'erholungszeit', 'recovery time', 'trainingszustand', 'training status',
  '=produktiv', 'unproduktiv', '=productive', 'unproductive', 'overreaching'];
/* nur mit den neuen Daten im Paket: Ursachen (PR-17) und Prognosen mit Zeitangabe */
const CO_DA_URS = ['=weil', '=wegen', 'liegt an', 'because', 'due to'];
const CO_DA_PROG_RX = / in (?:\d+|ein paar|wenigen|zwei|drei|vier|fünf|a few|few|two|three|four|five) (?:tagen|days) /;
/* Wörter, die in einer Notiz als Gesundheits- oder Befindenswort zählen (dürfen dann wörtlich aufgegriffen werden) */
const CO_DA_GES_DAZU = ['schlaf', 'geschlafen', 'müde', 'erschöpft', '=schwer', '=schwere', 'muskelkater', 'schlapp', '=schlecht', '=mies', '=platt', '=kaputt', 'sleep', 'slept', 'tired', 'exhausted', '=heavy', 'sore', '=bad', '=badly', '=poor', '=poorly'];
/* Notiztexte eines Pakets (Spruch und w5: notizen, f1: notiz) */
const coDaNzTexte = pk => !pk ? [] : [...(Array.isArray(pk.notizen) ? pk.notizen.map(x => x && x.text) : []), pk.notiz].filter(x => typeof x === 'string' && x.trim());
/* Gesundheits- und Befindenswörter aus den Notizen (je Wort, mindestens 3 Buchstaben), längste zuerst */
function coDaNzTok(T){
  const out = new Set();
  (T || []).forEach(s => String(s).split(/[^\p{L}]+/u).forEach(w => { if (w.length < 3) return; const n = coKiN(w);
    try { if (coWuGesund(w) || coKiAny(n, [...CO_DA_DIAG, ...CO_DA_GES_DAZU, ...CO_DA_WERTUNG]).length) out.add(w); } catch (e) { elog(e); } }));
  return [...out].sort((a, b) => b.length - a.length);
}
/* Themenwörter der Messwerte (AU-24) und Wörter, die eine Notiz als Notiz kennzeichnen (AU-21 Nr. 4) */
const CO_DA_THEMA = {schlaf:['schlaf', 'geschlafen', '=sleep', 'slept', 'sleeping'], ruhepuls:['ruhepuls', 'resting heart', 'resting pulse'], hrv:['=hrv', '=hfv', 'herzfrequenzvariab', 'heart rate variab']};
const CO_DA_MESS = ['schlaf', 'ruhepuls', '=puls', '=hrv', '=hfv', 'messwert', '=werte', 'sleep', 'resting heart', 'heart rate', 'readings'];
const CO_DA_NOTIERT = /notiert|aufgeschrieben|eingetragen|geschrieben|\bnoted\b|\bwrote\b|\blogged\b|\bnote\b/i;
/* Prüft einen KI-Text gegen AU-21 bis AU-24. pk: das gesendete Paket (Notizen, werte). true = darf stehen. */
function coDaText(t, pk){
  try {
    t = String(t || ''); pk = pk || {}; if (!t.trim()) return true;
    const tok = coDaNzTok(coDaNzTexte(pk)), n = coKiN(coKiOhne(t, tok)), hat = coDaHat(pk), w = pk.werte || {};
    /* AU-22, in jedem Text (Wörter aus einer Notiz ausgenommen) */
    if (coKiAny(n, [...CO_DA_DIAG, ...CO_DA_MUSTER, ...CO_DA_WERTUNG, ...CO_DA_BEH, ...CO_DA_PROG, ...CO_DA_GARMIN]).length) return false;
    if (hat && (coKiAny(n, [...CO_DA_URS, ...CO_DA_GEW]).length || CO_DA_PROG_RX.test(n))) return false;
    /* AU-24: Schlaf, HRV, Ruhepuls nur mit Schalter und Wert im Paket (in einer Notiz genannt: wörtlich erlaubt) */
    if (hat && Object.keys(CO_DA_THEMA).some(k => !w[k] && coKiAny(n, CO_DA_THEMA[k]).length)) return false; /* ohne neue Daten gelten PR-15 bzw. FA-20 wie bisher */
    /* AU-21 Nr. 4 und AU-23: höchstens ein Satz greift die Notiz auf, als Notiz gekennzeichnet, ohne Zahl und ohne Messwert */
    if (tok.length) {
      const S1 = coKiSz(coDaAbk(t)).filter(s => { const q = coKiN(s); return tok.some(x => q.includes(' ' + x.toLowerCase())); });
      if (S1.length > 1 || S1.some(s => !CO_DA_NOTIERT.test(s) || /\d/.test(s) || (Object.keys(w).length && coKiAny(coKiN(coKiOhne(s, tok)), CO_DA_MESS).length))) return false;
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

/* ---------- Einstellungen: Block „Was der Coach sehen darf“ (Pro-Karte, 48f) ---------- */
/* Je Schalter eigener, ausdrücklicher Einwilligungstext: welche Daten, an wen, wofür; widerrufbar (Risiko „ohne ihn nicht ausliefern“) */
const CO_DA_TXT = {
  sl:['Schlafdauer an den KI-Coach geben', 'Ich willige ausdrücklich ein, dass die App bei „Frag den Coach“ meine Schlafdauer aus Garmin an die KI Claude (Anthropic, USA) schickt: das Mittel der letzten 7 Nächte, meinen üblichen Wert und ein Trendwort. Einzelne Nächte, Schlafphasen und Daten gehen nie mit. Das sind Gesundheitsdaten.'],
  hv:['HRV an den KI-Coach geben', 'Ich willige ausdrücklich ein, dass die App bei „Frag den Coach“ meine Herzfrequenz-Variabilität (HRV) aus Garmin an die KI Claude (Anthropic, USA) schickt: das Mittel der letzten 7 Nächte in Millisekunden, meinen Normalbereich und ein Trendwort. Einzelne Nächte und Daten gehen nie mit. Das sind Gesundheitsdaten.'],
  rh:['Ruhepuls an den KI-Coach geben', 'Ich willige ausdrücklich ein, dass die App bei „Frag den Coach“ meinen Ruhepuls aus Garmin an die KI Claude (Anthropic, USA) schickt: das Mittel der letzten 7 Tage, meinen üblichen Wert, ab wann er auffällig ist, und ein Trendwort. Einzelne Tage und Daten gehen nie mit. Das sind Gesundheitsdaten.'],
  fv:['Fahrtverläufe an den KI-Coach geben', 'Ich willige ein, dass die App bei „Frag den Coach“ eine Zusammenfassung von bis zu 8 Fahrten der letzten 28 Tage an die KI Claude (Anthropic, USA) schickt: Art, Minuten, ob die Dauer passte, Intervalle im Zielbereich, Pulsanstieg als Wort und die Bewertung der App. Nie Strecke, Ort, Datum, Uhrzeit, Name, FTP, höchster Puls oder Gewicht.'],
  no:['Notizen an den KI-Coach geben', 'Ich willige ausdrücklich ein, dass die App meine Notizen aus dem Logbuch an die KI Claude (Anthropic, USA) schickt: beim täglichen Spruch die von heute und gestern, bei „Deine Fahrt“ die des Fahrtags, bei „Frag den Coach“ bis zu 5 der letzten 14 Tage. Notizen können Gesundheitsangaben enthalten und gehen vollständig mit, nur Namen von Events ersetzt die App.']
};
const coDaZeit = at => { try { const d = new Date(at), en = lang() === 'en'; return d.toLocaleDateString(en ? 'en-GB' : 'de-DE', {day:'numeric', month:'long', year:'numeric'}) + ', ' + d.toLocaleTimeString(en ? 'en-GB' : 'de-DE', {hour:'2-digit', minute:'2-digit'}); } catch (e) { elog(e); return ''; } };
let coDaAuf = false; /* Abschnitt „Gesundheitswerte, Fahrtverläufe und Notizen“ aufgeklappt (nur im Arbeitsspeicher) */
function coDaSchalter(k){
  const on = coDaOk(k), x = S.coDa && S.coDa[k], T = CO_DA_TXT[k];
  return `<div class="mt-3" id="fx-coda-${k}"><label class="flex items-center gap-3 text-sm font-semibold" style="min-height:44px"><input id="coDa-${k}" type="checkbox" style="width:22px;height:22px;flex:none" ${on ? 'checked' : ''} onchange="coDaSet('${k}', this.checked)"> ${T[0]}</label>
    <p class="mt-1 text-xs" style="color:var(--mute)">${T[1]}</p>${on && x && x.at ? `<p class="mt-1 text-xs" style="color:var(--mute)"><span>Zugestimmt am</span> <span data-noi18n>${esc(coDaZeit(x.at))}</span></p>` : ''}</div>`;
}
function coDaBlock(){
  try {
    const u16 = coDaU16(), hg = hgOk(), n = CO_DA_K.filter(coDaOk).length;
    const ks = CO_DA_K.filter(coDaAngebot);
    const hin = [u16 ? 'Unter 16 Jahren gehen Gesundheitswerte und Notizen nicht an die KI.' : '', !u16 && !hg ? 'Schlaf, HRV und Ruhepuls kannst du freigeben, sobald du unter Fortschritt → Gesundheitsdaten zugestimmt hast.' : ''].filter(Boolean)
      .map(s => `<p class="mt-2 text-xs" style="color:var(--mute)">${s}</p>`).join('');
    return `<div class="mt-4" id="fx-coda"><p class="flex items-center gap-2 font-semibold"><span aria-hidden="true" style="color:var(--coach);display:flex">${svgI(CO_DA_IC, 20)}</span><span>Was der Coach sehen darf</span></p>
      ${coFsSchalter()}${dfxOkSchalter()}${hgKiSchalter('fx-cohgki')}
      <details class="wsec mt-3" id="fx-codaw"${coDaAuf ? ' open' : ''} ontoggle="coDaAuf=this.open"><summary style="min-height:44px;padding:0;gap:6px;color:var(--coach);font-weight:600"><span>Gesundheitswerte, Fahrtverläufe und Notizen</span> <span class="text-xs" style="color:var(--mute);font-weight:400"><span data-noi18n>${n}</span> <span>an</span></span><span class="wchev" aria-hidden="true" style="display:flex;color:var(--coach)">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary>
        <p class="mt-1 text-xs" style="color:var(--mute)">Jede Datenart hat einen eigenen Haken, alle starten aus. Netlify und Anthropic verarbeiten die Daten in den USA, der Vermittler der App speichert nichts. Haken weg widerruft sofort für alle künftigen Anfragen. Bei Krankheit, Schmerzen oder einer Pause geht nichts davon mit. Das ist keine Diagnose und kein Medizinprodukt.</p>
        ${ks.map(coDaSchalter).join('')}${hin}</details></div>`;
  } catch (e) { elog(e); return ''; }
}
/* Anker für den Hinweis: Abschnitt aufklappen, zum ersten Haken */
function dykCoDa(){ coDaAuf = true; dykSet('settings', 'coda'); }
DYK_AT.coda = ['set-coach', 'fx-codaw', '#fx-codaw input'];
DYK_FN.dykCoDa = () => dykCoDa();
WN_IC.coda = CO_DA_IC;
