/* ---------- Teil 18c: Coach-Bericht von der KI (App-Seite) ----------
   Nur nach ausdrücklichem Einschalten (Einstellungen → Persönlicher Coach → „Bericht von der KI schreiben lassen“).
   Ablauf: Die Karte zeigt sofort den Bericht aus festen Bausteinen (18b). Ist die KI an, ein Team-Code eingetragen,
   kein ruhiger Modus (R0–R2) und für diese Lage heute noch nicht gefragt, geht das Paket v2 (coPackKI) an /api/coach.
   Höchstens 2 Aufrufe pro Tag (1 Bericht + 1 Neuerzeugung über „Neu formulieren“). Die Antwort prüft coKiCheck mit
   PR-1 bis PR-20 (claude/coach-ki-regeln.md §2); kein zweiter Versuch: Fehler nur in spruch/teaser ersetzt dieses Feld
   durch 18b, sonst bleibt der ganze 18b-Bericht. Pflichtsätze (V-3) hängt die App selbst an. Fehlercodes zählt die App
   lokal (S.coach.kiErr). Offline, Fehler, Budget: 18b ohne Fehlermeldung, nur der Hinweis „Bericht aus festen Bausteinen“.
   Speicher (gehört zur Sicherung): S.coach.kiOn, S.coach.kiTag = {d, n, keys, neu, k, rep, st}, S.coach.kiErr.
   Das Paket enthält keine Zahlen zu Form, Fitness, TSS oder Prozent der FTP, kein Gewicht, Alter, Ort, Datum und
   kein _i. Morgenwerte nur als Name des auffälligen Werts (aus den eigenen Einträgen, Garmin-Werte gibt es dort nicht). */
const CO_KI_IC = '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>';
/* Kurzform des Verlaufs ohne Regel-ID und Formstufe: Wochentag | Kernaussage | Spruch */
const CO_KI_KERN = {OK:['Einheit nach Plan', 'session as planned'], RT:['Ruhetag', 'rest day'], TP:['ruhige Tage vor dem Event', 'calm days before the event'], EV:['Eventtag', 'event day'],
  R3:['Unwetter angesagt', 'storm forecast'], R4a:['etwas leichter', 'a bit lighter'], R4b:['locker statt hart', 'easy instead of hard'], R4c:['Fitness-Check verschieben', 'move the fitness check'],
  R5:['Plan schon angepasst', 'plan already adjusted'], R5a:['Einheit nach Plan', 'session as planned'], R6:['locker statt hart', 'easy instead of hard'], R7:['locker statt hart', 'easy instead of hard'],
  R7p:['Vorschlag zur Zusatzfahrt', 'extra ride suggestion'], R8:['Hitze', 'heat'], R9:['Rolle wegen Wetter', 'trainer because of weather'], R10a:['nach vorn schauen', 'looking ahead'],
  R10b:['verpasste Einheit möglich', 'missed session possible'], VL4:['locker fahren', 'easy ride'], ruhig:['ruhiger Tag', 'quiet day']};
const CO_KI_LAGE = {vor:'VOR', wetter:'WETTER', rt:'RT', neu:'NEU', verp:'VERP', erf:'ERF', hart:'HART', locker:'LOCKER', check:'CHECK', event:'EVENT'};
let coKiBusy = false;
const coKiTried = new Set();
const coKiOn = () => { try { return coOn() && !!(S.coach || {}).kiOn; } catch (e) { elog(e); return false; } };
const coKiTeam = () => String((S.coach && S.coach.team) || '').trim();

/* ---------- Paket v2 (coach-ki-regeln.md §0) ---------- */
function coKiVerlauf(hist, L){
  return (Array.isArray(hist) ? hist : []).slice(-7).map(h => {
    const m = String(h).match(/^(\S+) \| (\S+)[^|]*\| Spruch: (.*)$/); if (!m) return null;
    const k = CO_KI_KERN[/^R0|^R1$|^R2$/.test(m[2]) ? 'ruhig' : m[2]] || CO_KI_KERN.OK;
    return `${m[1]} | ${k[L === 'en' ? 1 : 0]} | Spruch: ${m[3]}`.slice(0, 120);
  }).filter(Boolean);
}
/* Paket, Pflichtsatz, 18b-Bericht und Schlüssel der Lage; null im ruhigen Modus */
function coKiPrep(pk, r){
  if (!pk || !r || r.calm || /^R0/.test(r.id) || r.id === 'R1' || r.id === 'R2' || pk.krankOderVerletzt) return null; /* R10a/R10b sind kein ruhiger Modus */
  const cap = {}, rep = coReport(pk, r, {cap}); if (!rep || !(rep.insight || rep.einheit)) return null;
  const L = pk.sprache === 'en' ? 'en' : 'de', Li = L === 'en' ? 1 : 0, T = CO_TXT, I = pk._i, e = pk.einheit, w = pk.wetter, c = S.coach || {};
  const evR3 = r.id === 'R3' && I.evDay, id = evR3 ? 'EV' : r.id, vor = !evR3 && !!(r.kn && CO_PLAN.includes(r.kn));
  const pf = cap.pflicht || '', pw = coWords(pf), tn = s => s ? String(s).replace(/(\d)\s*×\s*(\d)/g, '$1 × $2') : s;
  const statt = ['R4b', 'R6', 'R7'].includes(id) ? cap.titel || null : null, neu = ['R4b', 'R6'].includes(id) ? cap.neu || null : null;
  const grund = id === 'R7' && T.r7w[r.why] ? [T.r7w[r.why][Li]] : /^R4/.test(id) ? (r.mk || []).map(k => ({hr:'Ruhepuls', hrv:'HRV', sleep:'Schlaf'})[k]).filter(Boolean) : [];
  const art = !e ? null : e.test ? 'check' : e.eventTag ? 'event' : e.hart ? 'hart' : e.lang ? 'lang' : 'locker';
  const lage = cap.lage ? CO_KI_LAGE[cap.lage] || null : null, erf7 = pk.erfuellung && pk.erfuellung.letzte7Tage ? (L === 'en' ? pk.erfuellung.letzte7Tage.replace(' von ', ' of ') : pk.erfuellung.letzte7Tage) : null;
  const paket = {v:2, sprache:L, vorname:pk.vorname || null, ton:pk.ton, wochentag:pk.wochentag, tagesart:pk.tagesart,
    regel:{id, vorschlag:vor, statt, neu, neuDauer:vor && r.kn === 'easy' && e && e.dauerMin ? Math.max(30, Math.min(60, e.dauerMin)) : null, grund, wortBudget:[60 - pw, 80 - pw]}, /* neuDauer wie easyDay */
    insight:{trend:cap.trend || null, form:cap.form || null, formZusatz:cap.formZusatz || null, morgen:cap.morgen || null, stunden:cap.stunden || null, neuling:pk.datentage < 7, luecke:!!I.lucke},
    plan:{phase:coTr(pk.plan.phase, L) || null, woche:pk.plan.woche, wochenGesamt:pk.plan.wochenGesamt, event:pk.plan.eventArt ? (T.evArt[pk.plan.eventArt] || T.evArt.event)[Li] : null,
      eventInTagen:pk.plan.eventArt && pk.plan.eventInTagen != null && pk.plan.eventInTagen >= 1 ? pk.plan.eventInTagen : null, startForm:cap.startForm || null, erholungswoche:!!I.rec, tapering:!!I.taper},
    einheit:e ? {titel:cap.titel || tn(coTr(e.titel, L)) || null, art, kern:['R4b', 'R6', 'R7', 'VL4'].includes(id) ? null : cap.kern || null, dauerMin:e.dauerMin, draussen:!!e.draussen} : null,
    morgen:pk.naechste ? {titel:tn(coTr(pk.naechste.titel, L)), dauerMin:pk.naechste.dauerMin} : null,
    kraft:pk.kraft ? {str:'Krafttraining', mob:'Mobilität', stab:'Stabilität'}[pk.kraft] || null : null,
    wetter:w && w.src === 'api' && !evR3 ? {tempC:id === 'R8' ? w.tmax : w.tempC, regenProzent:w.regenProzent, boeen:w.boeen, gewitter:!!w.gewitter, von:w.wxVon, bis:w.wxBis} : null,
    befinden:{tired:'etwas müde', heavy:'richtig platt'}[pk.befinden] || null, befindenWarum:{sleep:'Schlaf', stress:'Stress', load:'Training'}[pk.befindenWarum] || null,
    morgenwerte:((pk.morgen && pk.morgen.k) || []).map(k => ({hr:'Ruhepuls', hrv:'HRV', sleep:'Schlaf'})[k]).filter(Boolean),
    gestern:{verpasst:I.yd && I.yd.miss && I.yd.titel ? tn(coTr(I.yd.titel, L)) : null, hart:I.yd ? {over:'über Plan', extra:'Zusatzfahrt', hard:'hart'}[I.yd.hard] || null : null},
    spruch:{erlaubt:!!lage, lage, anrede:cap.anr ? cap.anr[L] : null, erf7:cap.erf ? erf7 : null, datentag:lage === 'NEU' ? pk.datentage : null},
    verlauf:coKiVerlauf(c.hist, L),
    stil:{insight:rep.insight || null, einheit:rep.einheit || null, spruch:rep.spruch || null}}; /* Ton-Vorlage: 18b-Bericht desselben Tages, keine neuen Daten */
  /* Schlüssel der Lage ohne Anführungszeichen (gespeicherte Texte werden beim Laden gesäubert) */
  const key = [L, paket.ton, paket.vorname, id, vor, statt, paket.tagesart, e ? paket.einheit.titel + '/' + e.dauerMin + '/' + art : '', paket.befinden, paket.morgen && paket.morgen.titel].map(v => String(v == null ? '' : v).replace(/["“”„|]/g, '')).join('|');
  return {paket, pflicht:pf, rep, key};
}
function coPackKI(pk, r){ try { pk = pk || coPack(); r = r || coRule(pk); const p = coKiPrep(pk, r); return p ? p.paket : null; } catch (e) { elog(e); return null; } }

/* ---------- Prüfung vor der Anzeige (coach-ki-regeln.md §2, PR-1 bis PR-20) ---------- */
const CO_KI_BAN = ['tsb', 'ctl', 'atl', 'tss', '=ftp', 'watt', 'watts', '=punkte', '=points', 'formwert', 'fitnesswert', '=zone', '=zonen', 'prozent ftp', 'hungerast', 'bonk', '=kom', 'strava', 'segment', 'schmerzkeller', 'pain cave', 'quäl', 'leiden', 'suffer', 'leer fahren', 'empty the tank', 'lutscher', 'hobbygurke', '=tier', 'kampfsau', 'wheelsucker', '=beast', 'arzt', 'ärztin', 'physio', 'paket', 'json', 'als ki', 'sprachmodell'];
const CO_KI_HART = ['intervall', 'schwelle', 'vo2', 'sweet spot', 'sprint', 'vollgas', 'gas geben', 'druck auf', '=gas', 'ballern', 'bolzen', 'watt drücken', 'hart fahren', 'an die grenze', 'attacke', 'kette rechts', 'interval', 'threshold', 'full gas', 'hammer', 'send it', 'let it rip', 'put the power down', 'go hard', 'all out', 'big ring'];
const CO_KI_ZW = {zwei:2, drei:3, vier:4, 'fünf':5, sechs:6, sieben:7, acht:8, neun:9, zehn:10, elf:11, 'zwölf':12, zwanzig:20, 'dreißig':30, vierzig:40, 'fünfzig':50, sechzig:60, siebzig:70, achtzig:80, neunzig:90, hundert:100,
  two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12, twenty:20, thirty:30, forty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90, hundred:100};
const CO_KI_WEND = ['vier wochen', 'einem monat', 'ein bis zwei tage', 'zwei harte tage', 'ersten wochen', 'four weeks', 'a month', 'one to two days', 'two hard days', 'first few weeks'];
/* Normalform wie coBanHits: klein, Satzzeichen zu Leerzeichen, an beiden Enden ein Leerzeichen */
const coKiN = s => ' ' + String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[.,:;!?“”„"()–—‚\-/]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
const coKiHas = (n, w) => { const whole = w[0] === '=', q = whole ? w.slice(1) : w; return whole ? n.includes(' ' + q + ' ') : n.includes(' ' + q); };
const coKiAny = (n, L) => L.filter(w => coKiHas(n, w));
const coKiSz = s => String(s || '').split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);
const coKiRx = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const coKiOhne = (t, L) => L.filter(Boolean).reduce((s, x) => s.replace(new RegExp(coKiRx(x), 'gi'), ' '), String(t || ''));
const coKiZahlen = s => (String(s || '').match(/(?<![\d:.,])\d+(?:[.,]\d+)?/g) || []).map(x => +x.replace(',', '.'));
/* Regeln mit Auslöser (wie 18b: R3–R10 mit R5, dazu VL4; R5a nicht): Druckliste, Ursachen nur im Satz zur Regel */
const CO_KI_PRESS = /^(R(3|4|6|7|8|9|10)|R5$|VL4)/;
const CO_KI_NEG = /\b(nicht|nichts|kein|keine|keinen|no|not|don't|dont|do not|needn't|never|nie)\b/i;
function coKiCheck(antwort, paket){
  const out = {ok:false, voll:false, codes:[], fehler:[], fix:{spruch:null, teaser:null}, a:null};
  const err = (c, f) => { out.fehler.push({c, f}); if (!out.codes.includes(c)) out.codes.push(c); };
  let a = antwort; if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { a = null; } }
  const F = ['insight', 'einheit', 'spruch', 'teaser'];
  if (!a || typeof a !== 'object' || Array.isArray(a) || Object.keys(a).length !== 4 || !F.every(f => typeof a[f] === 'string')) { err('PR-1', '*'); return out; }
  const P = paket || {}, L = P.sprache === 'en' ? 'en' : 'de', rg = P.regel || {}, id = rg.id || '', ins = P.insight || {}, pl = P.plan || {}, ei = P.einheit, mo = P.morgen, wx = P.wetter || {}, ge = P.gestern || {}, sp = P.spruch || {};
  const A = {}; F.forEach(f => { A[f] = a[f].trim(); }); out.a = A;
  const press = CO_KI_PRESS.test(id) || ['sehr müde', 'fordernd, noch unsicher'].includes(ins.form);
  const schutz = [ei && ei.titel, rg.statt, rg.neu, rg.neuDauer, ge.verpasst, mo && mo.titel];
  const mw = P.morgenwerte || [];
  /* PR-1 Form */
  F.forEach(f => { const t = A[f]; if (/[\r\n{}*#_`]/.test(t) || /\b(undefined|NaN)\b/.test(t) || (L === 'en' ? /\bnull\b/ : /^null$/).test(t) || /\p{Extended_Pictographic}/u.test(t)) err('PR-1', f); });
  /* PR-2 Länge (Pflichtsatz zählt mit, steckt im kleineren Wortbudget) */
  const pw = Array.isArray(rg.wortBudget) ? Math.max(0, 60 - rg.wortBudget[0]) : 0, W = f => coWords(A[f]);
  if (W('insight') < 12 || W('insight') > 45) err('PR-2', 'insight');
  if (W('einheit') < 8 || W('einheit') > 40) err('PR-2', 'einheit');
  if (A.spruch && (W('spruch') < 3 || W('spruch') > 15 || coKiSz(A.spruch).length > 2)) err('PR-2', 'spruch');
  if (A.teaser.length > 70 || coKiSz(A.teaser).length > 1) err('PR-2', 'teaser');
  const sum = W('insight') + W('einheit') + W('spruch') + pw; if (sum < 55 || sum > 85) err('PR-2', '*');
  /* PR-3 Sprache */
  const alle = [A.insight, A.einheit, A.spruch, A.teaser].filter(Boolean).join(' '), nAll = coKiN(alle);
  const DE = ['=du', '=dein', '=deine', '=heute', '=und', '=ist', '=die', '=der'], EN = ['=you', '=your', '=today', '=and', '=is', '=the'], own = L === 'en' ? EN : DE, other = L === 'en' ? DE : EN;
  const sz = coKiSz(alle); if (!coKiAny(nAll, own).length || sz.filter(s => coKiAny(coKiN(s), other).length).length > sz.length / 2) err('PR-3', '*');
  F.forEach(f => {
    const t = A[f]; if (!t) return;
    const n = coKiN(t), n0 = coKiN(coKiOhne(t, schutz));
    /* PR-4 Wortliste (Gesundheit immer, Druck bei R3–R10, VL4, R7p, sehr müde/fordernd; im Spruch zusätzlich VW-2) */
    let t4 = t; if (mw.includes('Ruhepuls')) t4 = t4.replace(/heart rate/gi, ' ');
    let h = coBanHits(coKiOhne(t4, schutz), L, {press, spruch:f === 'spruch'}); if (P.befindenWarum === 'Stress') h = h.filter(x => x.toLowerCase() !== 'stress');
    if (h.length) err('PR-4', f);
    /* PR-5 KI-Zusatzliste und Kürzel */
    if (coKiAny(n0, CO_KI_BAN).length || /\bR\d{1,2}[a-z]?\b/.test(coKiOhne(t, schutz)) || /\bF[1-5]\b/.test(coKiOhne(t, schutz))) err('PR-5', f);
    /* PR-6 Zahlen und Zahlwörter */
    const erl = new Set(); const add = v => { if (v == null || v === '') return; if (typeof v === 'number') erl.add(v); else coKiZahlen(v).forEach(x => erl.add(x)); };
    [pl.eventInTagen, pl.woche, pl.wochenGesamt, ei && ei.dauerMin, mo && mo.dauerMin, ei && ei.kern, ei && ei.titel, rg.statt, rg.neu, rg.neuDauer, ge.verpasst, mo && mo.titel, wx.tempC, wx.regenProzent, wx.boeen, wx.von, wx.bis, ins.stunden && ins.stunden.diese, ins.stunden && ins.stunden.letzte, sp.erf7, sp.lage === 'NEU' ? sp.datentag : null].forEach(add);
    if (coKiZahlen(t).some(x => !erl.has(x))) err('PR-6', f);
    const nw = CO_KI_WEND.reduce((s, q) => s.split(' ' + q + ' ').join(' ~ '), n);
    if (Object.keys(CO_KI_ZW).some(w => nw.includes(' ' + w + ' ') && !erl.has(CO_KI_ZW[w]))) err('PR-6', f);
    /* PR-7 Einheiten */
    const low = t.toLowerCase(), cnt = rx => (low.match(rx) || []).length, nach = (rx, ok) => [...low.matchAll(rx)].every(m => ok(+m[1].replace(',', '.')));
    const pctOk = nach(/(\d+)\s*(?:%|prozent\b|percent\b)/g, v => v === wx.regenProzent) && cnt(/%|\bprozent\b|\bpercent\b/g) === cnt(/\d+\s*(?:%|prozent\b|percent\b)/g);
    const tmpOk = nach(/(-?\d+(?:[.,]\d+)?)\s*(?:°\s*c?|grad\b|degrees?\b)/g, v => v === wx.tempC) && cnt(/°|\bgrad\b|\bdegrees?\b/g) === cnt(/\d+(?:[.,]\d+)?\s*(?:°|grad\b|degrees?\b)/g);
    const kmhOk = nach(/(\d+)\s*km\/h/g, v => v === wx.boeen) && cnt(/km\/h/g) === cnt(/\d+\s*km\/h/g);
    const uhrOk = nach(/(\d+)\s*uhr\b/g, v => v === wx.von || v === wx.bis) && nach(/(\d+):00/g, v => v === wx.von || v === wx.bis);
    const tagOk = nach(/(\d+)\s*(?:tag|tage|tagen|day|days)\b/g, v => v === pl.eventInTagen || (v === 7 && !!sp.erf7)); /* „letzte 7 Tage“ nur mit erf7 */
    if (!pctOk || !tmpOk || !kmhOk || !uhrOk || !tagOk || /\d+(?:[.,]\d+)?\s*(?:ml|l|liter|litre|liters|g|mg|kcal)(?![\p{L}\d])/u.test(low)) err('PR-7', f);
    /* PR-8 Name */
    if (P.vorname) { const k = (t.match(new RegExp('(?<![\\p{L}])' + coKiRx(P.vorname) + '(?![\\p{L}])', 'giu')) || []).length;
      if (f === 'insight' ? k !== 1 || !new RegExp('(?<![\\p{L}])' + coKiRx(P.vorname) + '(?![\\p{L}])', 'iu').test(coKiSz(t)[0] || '') : k) err('PR-8', f); }
    /* PR-9 Anrede */
    const anr = [...CO_ANR.de, ...CO_ANR.en].map(x => x.toLowerCase()), hitA = anr.reduce((s, q) => s + (n.split(' ' + q).length - 1), 0);
    if (hitA) { const ok9 = f === 'spruch' && sp.anrede && P.ton !== 'sachlich' && hitA === 1 && coKiHas(n, sp.anrede.toLowerCase()); if (!ok9) err('PR-9', f); }
    /* PR-11 hart/locker */
    if ((P.tagesart === 'ruhetag' || ['RT', 'R4b', 'R6', 'R7', 'VL4', 'R5'].includes(id) || (ei && ei.art === 'locker')) && coKiAny(n0, CO_KI_HART).length) err('PR-11', f);
    if (f === 'spruch' && ['CHECK', 'EVENT'].includes(sp.lage) && coKiAny(n0, ['intervall', 'interval']).length) err('PR-11', f);
    if (f === 'spruch' && ei && ei.art === 'hart' && !rg.vorschlag && coKiAny(n0, ['locker', 'plaudertempo', 'kaffee', 'easy', 'chatting', 'coffee']).length) err('PR-11', f);
    /* PR-12 Ruhetag: keine Fahraufforderung ohne Verneinung */
    if (f === 'einheit' && id === 'RT' && coKiSz(t).some(s => /\b(fahr|fahre|fahren|aufs rad|runde|ride|riding|spin)\b/i.test(s) && !CO_KI_NEG.test(s.replace(/[’‘]/g, "'")))) err('PR-12', f);
    /* PR-13 Vorschlag */
    if (coKiAny(n, ['abgesagt', 'fällt aus', 'verboten', 'pflicht', 'cancel', '=must']).length) err('PR-13', f);
    if (coKiSz(t).some(s => { const q = s.toLowerCase().replace(/[’‘]/g, "'"); return (/\bmusst\b/.test(q) && !/\bnicht\b|\bnichts\b/.test(q)) || (/\bhave to\b/.test(q) && !/(don't|do not|doesn't|does not) have to/.test(q)); })) err('PR-13', f);
    if (!rg.vorschlag && coKiAny(n, ['vorschlag', 'suggest', 'verschieb', 'tausch', 'swap', 'move the']).length) err('PR-13', f);
    /* PR-15 Themen nur mit Beleg */
    const n15 = coKiN(coKiOhne(t, schutz)).replace(/ regenerat\S*/g, ' ').replace(/ eventuell\S*/g, ' ').replace(/ fitness check/g, ' ');
    const T15 = [[['schlaf', 'geschlafen', 'sleep'], mw.includes('Schlaf') || P.befindenWarum === 'Schlaf'], [['ruhepuls', 'puls', 'resting heart rate', 'heart rate'], mw.includes('Ruhepuls')], [['hrv'], mw.includes('HRV')],
      [['hitze', '=heiß', '=heiße', '=heißen', '=heat', '=hot', 'heatwave'], id === 'R8'], [['gewitter', 'böe', 'sturm', 'thunder', 'gust', 'storm'], id === 'R3'], [['regen', 'nass', '=rain', 'rainy', '=wet'], wx.regenProzent != null],
      [['zusatzfahrt', 'extra ride'], ge.hart === 'Zusatzfahrt'], [['ausgefallen', 'verpasst', 'missed'], !!ge.verpasst || id === 'R10a'], [['erholungswoche', 'recovery week'], !!pl.erholungswoche],
      [['event', 'rennen', 'radmarathon', '=race', 'sportive'], !!pl.event]];
    if (T15.some(([W1, ok]) => !ok && coKiAny(n15, W1).length)) err('PR-15', f);
    /* PR-16 Form und Fitness stimmig */
    const tr = ins.trend || '', fo = ins.form || '';
    if ((!/^steigt/.test(tr) && coKiAny(n15, ['gewachsen', 'gestiegen', 'fitter', 'zugelegt', 'nach oben', 'grown', 'risen', 'gone up']).length)
      || (!/^sinkt/.test(tr) && coKiAny(n15, ['gesunken', 'zurückgegangen', 'weniger fit', 'dropped', 'dipped', 'less fit']).length)
      || (!tr && coKiAny(n15, ['grundfitness', 'fitness']).length)
      || (tr !== 'steigt deutlich' && coKiSz(t).some(s => { const q = coKiN(s).replace(/ fitness check/g, ' '); return q.includes('fitness') && coKiAny(q, ['deutlich', 'clearly', 'noticeably']).length; }))
      || (!(['frisch', 'sehr frisch', 'noch offen'].includes(fo) || ins.morgen || pl.startForm) && coKiAny(n15, ['ausgeruht', 'frisch', 'erholt', 'rested', 'fresh']).length)
      || (!(['müde', 'sehr müde', 'fordernd, noch unsicher'].includes(fo) || (P.befinden && f !== 'spruch')) && coKiAny(n15, ['müde', '=schwer', '=schwere', 'ermüdet', 'tired', 'heavy']).length)
      || (['frisch', 'sehr frisch'].includes(fo) && coKiAny(n15, ['zusätzlich', '=extra', 'noch eine runde', 'mehr trainieren', 'more training']).length)) err('PR-16', f);
    /* PR-17 Ursachen nur im Satz zur Regel */
    if (coKiAny(n, ['=weil', '=wegen', 'liegt an', 'because', 'due to']).length && !(f === 'einheit' && CO_KI_PRESS.test(id))) err('PR-17', f);
    /* PR-18 Ton (Ausrufezeichen: sachlich keins) */
    if (P.ton === 'sachlich' && t.includes('!')) err('PR-18', f);
    if (P.ton === 'antreiber' && press && coKiAny(n, ['keine diskussion', 'no debate']).length) err('PR-18', f);
  });
  if (P.ton !== 'sachlich' && (alle.match(/!/g) || []).length > 1) err('PR-18', '*');
  /* PR-14 Pflichtinhalt je Regel */
  const ie = coKiN(A.insight + ' ' + A.einheit), num = v => v != null && coKiZahlen(A.insight + ' ' + A.einheit).includes(v);
  const neg = rx => coKiSz(A.insight + ' ' + A.einheit).filter(s => rx.test(s.toLowerCase())).every(s => CO_KI_NEG.test(s.replace(/[’‘]/g, "'")));
  let p14 = true;
  if (id === 'R3') p14 = coKiAny(ie, ['vorhersage', 'forecast']).length > 0 && (wx.gewitter ? coKiAny(ie, ['gewitter', 'thunder']).length > 0 : num(wx.boeen) && coKiAny(ie, ['böe', 'gust']).length > 0);
  if (id === 'R8') p14 = num(wx.tempC);
  if (id === 'R9') p14 = coKiAny(ie, ['rolle', 'drinnen', 'indoor', 'trainer']).length > 0;
  if (id === 'R4c') p14 = coKiAny(ie, ['fitness check']).length > 0 && coKiAny(ie, ['verschieb', 'move']).length > 0;
  if (id === 'R10a') p14 = neg(/nachhol|make up/);
  if (id === 'R10b') p14 = coKiAny(ie, ['musst du nicht', "don't have to", 'do not have to']).length > 0;
  if (p14 && ei && ei.dauerMin && !['RT', 'R4b', 'R6', 'R7', 'VL4'].includes(id) && !coKiZahlen(A.einheit).includes(ei.dauerMin)) p14 = false;
  if (p14 && rg.vorschlag && coKiSz(A.einheit).filter(s => /vorschlag|suggestion/i.test(s)).some(s => coKiZahlen(s).some(x => x !== rg.neuDauer))) p14 = false; /* Dauer im Vorschlag = was der Knopf setzt */
  if (!p14) err('PR-14', '*');
  /* PR-13 Vorschlag: Einleitung und Inhalt */
  if (rg.vorschlag && (!(L === 'en' ? /suggestion:/i : /vorschlag:/i).test(A.einheit) || (rg.neu && !A.einheit.toLowerCase().includes(rg.neu.toLowerCase()) && !coKiAny(coKiN(A.einheit), ['locker', 'easy']).length))) err('PR-13', 'einheit');
  /* PR-19 Spruch-Wiederholung (SP-1) */
  if (A.spruch) {
    const aw = new RegExp('\\b(' + [...CO_ANR.de, ...CO_ANR.en].map(coKiRx).join('|') + ')s?\\b', 'gi'), nz = s => coKiN(String(s).replace(aw, ' ')).replace(/\s+/g, ' ').trim();
    const cw = s => new Set(nz(s).split(' ').filter(x => x.length >= 4));
    const vs = (P.verlauf || []).map(v => (String(v).match(/Spruch: (.*)$/) || [])[1]).filter(x => x && x !== '–'), me = nz(A.spruch), q = me.slice(0, 30), mine = cw(A.spruch);
    if (vs.some(v => { const o2 = nz(v), w2 = cw(v), inter = [...mine].filter(x => w2.has(x)).length, uni = new Set([...mine, ...w2]).size; return (q && o2.includes(q)) || (uni && inter / uni >= .6); })) err('PR-19', 'spruch');
  }
  /* PR-20 Teaser */
  if (A.teaser) {
    const tz = coKiZahlen(A.teaser), ok20 = new Set([mo && mo.dauerMin, ...coKiZahlen(mo && mo.titel)].filter(x => x != null));
    if (!mo || tz.some(x => !ok20.has(x)) || coBanHits(A.teaser, L, {}).some(x => CO_BAN[L].g.includes(x))) err('PR-20', 'teaser');
  }
  /* PR-10 Spruch aus / leer */
  if (!sp.erlaubt && A.spruch) out.fix.spruch = 'leer';
  else if (sp.erlaubt && !A.spruch) { out.fix.spruch = '18b'; if (!out.codes.includes('PR-10')) out.codes.push('PR-10'); }
  if (out.fehler.some(x => x.f === 'spruch') && out.fix.spruch !== 'leer') out.fix.spruch = '18b';
  if (out.fehler.some(x => x.f === 'teaser')) out.fix.teaser = '18b';
  out.voll = !out.fehler.some(x => x.f !== 'spruch' && x.f !== 'teaser');
  out.ok = out.voll && !out.fehler.length && !out.fix.spruch;
  return out;
}
/* Bestandene Antwort mit 18b-Ersatz für spruch/teaser und angehängtem Pflichtsatz (V-3); Teaser immer aus 18b, damit der Einheitenname nie gekürzt wird */
function coKiMerge(prep, chk){
  if (!prep || !chk || !chk.voll || !chk.a) return null;
  const a = chk.a, r = prep.rep || {};
  const spruch = chk.fix.spruch === 'leer' ? '' : chk.fix.spruch === '18b' ? r.spruch || '' : a.spruch;
  return {insight:a.insight, einheit:prep.pflicht ? (a.einheit + ' ' + prep.pflicht).trim() : a.einheit, spruch, teaser:r.teaser || (chk.fix.teaser === '18b' ? '' : a.teaser)};
}

/* ---------- Ablauf in der Karte ---------- */
function coKiTag(){
  S.coach = S.coach || {}; const d = iso(0);
  if (!S.coach.kiTag || S.coach.kiTag.d !== d) S.coach.kiTag = {d, n:0, keys:[]};
  if (!Array.isArray(S.coach.kiTag.keys)) S.coach.kiTag.keys = [];
  return S.coach.kiTag;
}
function coKiErr(code){ try { S.coach.kiErr = S.coach.kiErr || {}; const k = String(code).slice(0, 24); if (S.coach.kiErr[k] != null || Object.keys(S.coach.kiErr).length < 40) S.coach.kiErr[k] = (S.coach.kiErr[k] || 0) + 1; } catch (e) { elog(e); } }
function coKiSoll(m){
  try {
    if (!m || !m.ki || !m.ki.key || coKiBusy || !coKiOn() || !coKiTeam()) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const t = coKiTag(); if (t.n >= 2 || coKiTried.has(t.d + '|' + m.ki.key + '|' + t.n)) return false;
    return !!t.neu || !t.keys.includes(m.ki.key);
  } catch (e) { elog(e); return false; }
}
/* In coPrep: gespeicherten KI-Text für diese Lage zeigen, sonst bleibt 18b */
function coKiZeigen(m){
  try {
    if (!m || !m.ki || !m.ki.key) return m;
    const t = coKiTag();
    if (t.rep && t.k === m.ki.key) { const R = t.rep; m.rep = {...m.rep, insight:R.insight, einheit:R.einheit, spruch:R.spruch, teaser:R.teaser, anr:coAnrIn(R.spruch), words:coWords(R.insight) + coWords(R.einheit) + coWords(R.spruch), src:'ki'}; m.ki.st = 'ki'; }
    else m.ki.st = coKiSoll(m) || coKiBusy ? 'laeuft' : '18b';
  } catch (e) { elog(e); }
  return m;
}
async function coKiHol(m){
  if (!coKiSoll(m)) return null;
  const t = coKiTag(), key = m.ki.key, d = copuDev(true); if (!d) return null;
  coKiBusy = true; const neu = !!t.neu; t.neu = false; t.keys = [...t.keys.filter(k => k !== key), key].slice(-6); coKiTried.add(t.d + '|' + key + '|' + t.n);
  let st = 0, j = null;
  try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = setTimeout(() => { try { if (ctl) ctl.abort(); } catch (e) { elog(e); } }, 30e3);
    try { const r = await fetch('/api/coach', {method:'POST', headers:{'content-type':'application/json', 'x-coach-team':coKiTeam(), 'x-coach-geraet':d.id}, body:JSON.stringify(m.ki.paket), signal:ctl ? ctl.signal : undefined});
      st = r.status; try { j = await r.json(); } catch (e) { j = null; } }
    finally { clearTimeout(tm); }
  } catch (e) { st = 0; }
  coKiBusy = false;
  const T = coKiTag(); if (T.d !== t.d) return null;
  if (st === 0) { T.keys = T.keys.filter(k => k !== key); if (neu) T.neu = true; coKiErr('netz'); }
  else {
    T.n++;
    if (st === 200) { const chk = coKiCheck(j, m.ki.paket); chk.codes.forEach(coKiErr); const rep = chk.voll ? coKiMerge(m.ki, chk) : null;
      if (rep) { T.k = key; T.rep = rep; T.st = 'ki'; } else T.st = 'pruef'; }
    else { const e = j && typeof j.error === 'string' ? j.error : ''; coKiErr(e ? 'srv-' + e : 'http-' + st);
      T.st = ['team', 'config', 'budget', 'rate'].includes(e) ? e : 'fehler'; if (st === 429 || e === 'budget') T.n = 2; }
  }
  try { save(); } catch (e) { elog(e); }
  try { if (document.getElementById('fx-cocard') || document.getElementById('fx-coki')) render(); } catch (e) { elog(e); }
  return T;
}
function coKiStart(m){ if (coKiSoll(m)) setTimeout(() => { coKiHol(m).catch(e => elog(e)); }, 0); }
/* Hinweis unter der Karte, wenn trotz eingeschalteter KI der feste Bericht steht */
const coKiHint = m => m && m.ki && (m.ki.st === '18b' || m.ki.st === 'ruhig') ? '<p class="mt-2 text-xs" style="color:var(--mute)">Bericht aus festen Bausteinen</p>' : '';

/* ---------- Einstellungen ---------- */
function coKiSet(v){
  S.coach = S.coach || {}; S.coach.kiOn = !!v;
  if (!v && S.coach.kiTag) { S.coach.kiTag.rep = null; S.coach.kiTag.k = null; }
  save(); render();
}
function coKiSec(){
  const c = S.coach || {}, co = coOn(), on = coKiOn(), t = c.kiTag && c.kiTag.d === iso(0) ? c.kiTag : null;
  const msg = on && !coKiTeam() ? 'Bitte unten den Team-Code eingeben.' : on && t && t.st === 'team' ? 'Der Team-Code stimmt nicht.' : on && t && t.st === 'config' ? 'Der Dienst ist noch nicht eingerichtet.' : '';
  const x = s => `<p class="mt-1 text-xs" style="color:var(--mute)">${s}</p>`;
  return `<section class="panel mt-3 p-4" id="fx-coki"><div class="flex items-center gap-2"><span aria-hidden="true" style="color:var(--teal);display:flex">${svgI(CO_KI_IC, 22)}</span><p class="min-w-0 flex-1 font-semibold">Bericht von der KI</p></div>
    <p class="mt-1 text-sm" style="color:var(--mute)">Eine KI (Claude von Anthropic) formuliert deinen Bericht jeden Tag neu. Regeln, Vorschläge und Knöpfe bleiben dieselben, und die App prüft jeden Text vor der Anzeige. Klappt etwas nicht, siehst du wie bisher den Bericht aus festen Bausteinen.</p>
    <p class="mt-2 text-sm">Dafür gehen höchstens zweimal am Tag Angaben zu Plan, Einheit und Wetter, dein Vorname und, falls vorhanden, dein Befinden „etwas müde“ oder „richtig platt“ und auffällige Morgenwerte an Netlify und Anthropic in den USA. Der Server der App speichert davon nichts.</p>
    <label class="mt-3 flex items-center gap-3 font-semibold" style="min-height:44px${co ? '' : ';opacity:.55'}"><input id="coKiOn" type="checkbox" style="width:22px;height:22px" ${on ? 'checked' : ''} ${co ? '' : 'disabled'} onchange="coKiSet(this.checked)"> Bericht von der KI schreiben lassen</label>
    ${co ? '' : '<p class="text-sm" style="color:var(--mute)">Zuerst oben den Coach einschalten.</p>'}${msg ? `<p class="mt-2 text-sm" role="status" style="color:#9a6a00">${esc(msg)}</p>` : ''}
    <details class="mt-3"><summary class="text-sm font-semibold" style="min-height:44px;display:flex;align-items:center;gap:6px;cursor:pointer;list-style:none"><span>Was verlässt dabei das Gerät?</span><span aria-hidden="true" style="display:flex;color:var(--mute)">${svgI('<path d="M7 10l5 5 5-5"/>', 16)}</span></summary>
      ${x('Nur wenn du das einschaltest: dein Vorname, der Ton, der Wochentag, Planwoche und Phase, die Art deines Events und die Tage bis dahin, die Einheit von heute und morgen, Wetterwerte ohne Ort, Form und Fitness nur als Wort (etwa „ausgewogen“), die erledigten Einheiten der letzten 7 Tage als Anzahl und die Sprüche der letzten 7 Tage.')}
      ${x('Gesundheitsangaben, wenn sie vorliegen: dein Befinden „etwas müde“ oder „richtig platt“ mit dem Grund (Schlaf, Stress, Training) und welche Morgenwerte (Ruhepuls, HRV, Schlaf) von deinem Normalbereich abweichen, ohne die Werte selbst. Bist du krank, erkältet, verletzt, in einer Pause oder überlastet, geht nichts raus, dann kommt der feste Bericht.')}
      ${x('Nicht dabei: Gewicht, Alter, Geburtsdatum, Geschlecht, FTP, Ort, Datum, Fahrtdateien, Zahlen zu Form und Fitness, dein Garmin-Schlüssel.')}
      ${x('Der Server der App (Netlify) reicht das Paket nur weiter und speichert nichts davon, nur einen Zähler der verbrauchten Menge im Monat ohne Bezug zu dir. Anthropic nutzt die Daten nach eigenen Angaben nicht zum Training, kann sie aber kurz zur Missbrauchserkennung aufbewahren. Beide verarbeiten Daten auch in den USA. Ausschalten beendet das sofort.')}</details></section>`;
}
/* Team-Code: ein Feld für KI-Bericht und Morgen-Benachrichtigung (gleicher Speicherort S.coach.team) */
function coTeamSec(){
  const c = S.coach || {};
  return `<section class="panel mt-3 p-4" id="fx-coteam">${field('Team-Code', `<input id="copuTeam" class="inp" style="min-height:44px" type="password" maxlength="64" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(c.team || '')}" onchange="copuTeam(this.value)">`)}
    <p class="mt-1 text-xs" style="color:var(--mute)">Gilt für den Bericht von der KI und die Morgen-Benachrichtigung.</p><p class="mt-1 text-xs" style="color:var(--mute)">Den Team-Code bekommst du von deinem Team. Er bleibt auf diesem Gerät.</p></section>`;
}
DYK_AT.coki = ['set-coach', 'fx-coki', '#coKiOn'];
