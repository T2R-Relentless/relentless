/* ---------- F54: Coach mächtiger (Version 241): Verlauf, Vorjahresvergleich, Fahrt auswerten, Gedächtnis, gelockerte Themen ----------
   Regeln: claude/f54-fachregeln.md (HV1–HV8 Verlauf, LF1–LF5 Filter, GS1–GS4 Antwort und Gespräch, FA1–FA5 Fahrt), Paket und Texte
   nach claude/f54-entwurf-paket.md (vom Nutzer freigegeben). Grundsatz: Die App rechnet, die KI erklärt.
   Zustimmung: S.coach.fitOk = {at, v:2} („Fitness und Verlauf einordnen lassen“). v:1 (F43) gilt weiter für den Steckbrief, aber
   ohne die neuen Teile; S.coach.vlNo = {at}: die erweiterte Frage wurde abgelehnt (nicht noch einmal fragen). Ohne v:2 bleibt das
   Paket exakt w4 wie bisher.
   Paket w5 (coW5Paket): w4 und, nur bei passenden Fragen, hist (Monatswerte, 24 Monate), vergleich (28 bzw. 90 Tage gegen dasselbe
   Fenster ein Jahr früher), fahrt (eine Fahrt der letzten 28 Tage mit den Feldern aus FA2 und den Gründen nach FA3) sowie frueher
   (bis zu 3 passende Einträge aus dem Coach-Gedächtnis). Kein Datum, keine Orte, keine Namen, keine Gesundheitswerte.
   Gedächtnis (GS4): S.coach.gd = [{id, d, th, f, a, u}] im Gerät, höchstens 10 Einträge und 90 Tage, je Gespräch einer, ohne
   Gesundheits- und Sperrthemen, ohne Antworttexte. Teil der Sicherung (S.coach), löschbar in den Coach-Einstellungen.
   Antwort (GS1): grund = Kern + ein Satz (sichtbar), mehr = bis zu 4 weitere Sätze (aufklappbar). Sicherheitssätze hängt die App
   selbst an (sichtbar, nie im „Mehr“). Jeder Satz läuft durch die Prüfung des Themas (coTpText bzw. coWuText); fällt einer durch,
   steht der feste Ersatztext da (nie ein halber Text). */
const CO_VL_V = 2;
const CO_W5_THEMEN = ['ernaehrung', 'material', 'technik', 'fahrt', 'verlauf'];
const CO_W5_NF = 6, CO_W5_VL_MAX = 4096, CO_W5_G = 300, CO_W5_MAX = 10240; /* gleich KI_WU_VL_N5, KI_WU_VL_MAX5, KI_WU_VL_G5, KI_WU_V5_MAX */
const coVlOk = () => { try { return coKiOn() && !!(S.coach && S.coach.fitOk && S.coach.fitOk.v === CO_VL_V); } catch (e) { elog(e); return false; } };
/* Nachfragen je Faden: mit w5 sechs (Entscheidung Runde 2), sonst wie bisher zwei */
const coWuNfMax = st => coVlOk() ? CO_W5_NF : cwFdWis(st || coWuSt) ? CW_NF : CO_WU_NF; /* F74: Wissensfragen auch ohne sie fünf */
let coW5Auf = false; /* „Mehr“ der aktuellen Antwort aufgeklappt */
const coW5X = new WeakMap(); /* Paket → lokaler Zusatz (Fahrt-Tag, Sicherheitssätze, Zahlen), verlässt das Gerät nie */
const coW5L = () => lang() === 'en' ? 'en' : 'de';
const coW5Has = (n, L) => L.some(w => w[0] === '=' ? n.includes(' ' + w.slice(1) + ' ') : n.includes(' ' + w));

/* ---------- Fragen erkennen (lokal, Normalform coWuNorm) ---------- */
const CO_VL_VJ = ['vorjahr', 'letztes jahr', 'letzten jahr', 'vor einem jahr', 'vor 1 jahr', 'vor 12 monaten', 'vor zwoelf monaten', 'im jahr davor', 'year ago', 'last year', 'previous year', '12 months ago', 'twelve months ago'];
const CO_VL_W = ['verlauf', 'als frueher', 'zu frueher', 'mit frueher', 'frueher war', 'damals', 'entwickelt', 'entwicklung', 'fortschritt', 'monaten', 'diese saison', 'letzte saison', 'meine saison',
  'wo stehe ich', 'besser geworden', 'fitter geworden', 'gesteigert', 'history', 'progress', 'months', 'this season', 'last season', 'where do i stand', 'over time', 'improved', 'back then'];
/* „Vergleich“ allein ist keine Verlaufsfrage (etwa „im Vergleich zu Sweet Spot“), nur mit Zeitbezug */
const CO_VL_CMP = ['vergleich', 'verglichen', 'compare', 'compared', 'comparison'], CO_VL_ZEIT = ['jahr', 'monat', 'frueher', 'damals', 'sommer', 'winter', 'fruehjahr', 'herbst', 'saison', 'year', 'month', 'earlier', 'back then', 'summer', 'spring', 'autumn', 'season'] /* „last“ nur mit Zeitwort (last year, last month …) */;
/* 'vj' (Vorjahr), 'hist' (Verlauf) oder '' */
function coVlArt(txt){ const n = coWuNorm(txt); return coW5Has(n, CO_VL_VJ) ? 'vj' : coW5Has(n, CO_VL_W) || (coW5Has(n, CO_VL_CMP) && coW5Has(n, CO_VL_ZEIT)) ? 'hist' : ''; }
/* HV6: neuer Wattmesser oder neue Rolle im Satz */
const CO_VL_MESS = ['neuer wattmesser', 'neuen wattmesser', 'neues powermeter', 'neuen powermeter', 'anderer wattmesser', 'neue rolle', 'neuen smarttrainer', 'new power meter', 'new powermeter', 'new trainer', 'new smart trainer'];
const CO_FW_TAG = {vorgestern:-2, gestern:-1, yesterday:-1, heute:0, today:0};
const CO_FW_WD = {montag:0, dienstag:1, mittwoch:2, donnerstag:3, freitag:4, samstag:5, sonntag:6, monday:0, tuesday:1, wednesday:2, thursday:3, friday:4, saturday:5, sunday:6};
const CO_FW_REF = ['letzte fahrt', 'letzten fahrt', 'meine fahrt', 'die fahrt', 'der fahrt', 'heutige fahrt', 'letzte einheit', 'letzten einheit', 'last ride', 'my ride', 'the ride', 'todays ride', "today's ride", 'last session'];
const CO_FW_MET = ['puls', 'herzfrequenz', 'heart rate', '=hr', 'watt', 'leistung', 'power', 'zu hart', 'too hard', 'so hart', 'so hard', 'so schwer', 'intervall', 'interval', 'kadenz', 'trittfrequenz', 'cadence', 'langsam', 'slow', 'drift',
  'entkopplung', 'decoupling', 'anstrengend', 'getroffen', 'wie war', 'how was', 'how did', 'warum war', 'why was', 'kalorien', 'calories', 'fahrt', 'ride'];
const CO_FW_VERG = ['=war', '=waren', '=bin', '=hatte', '=gefahren', '=lief', '=gelaufen', '=getroffen', '=was', '=were', '=did', '=rode', '=had', '=felt', '=fuehlte'];
/* {d:'JJJJ-MM-TT' | 'letzte', wd:true bei Wochentag} oder null: Frage zu einer bestimmten, schon gefahrenen Fahrt (FA1) */
function coFwFrage(txt){
  /* F74: das deutsche „Was soll ich auf der Fahrt essen?“ ist keine Frage zu einer gefahrenen Fahrt (englisches „was“) */
  const n = coWuNorm(txt).replace(/ was (?=(?:soll\w*|ess\w*|trink\w*|nehm\w*|kann|darf|bring\w*|brauch\w*|mach\w*|hilft|muss|passt|ist|sind) )/g, ' '); if (!coW5Has(n.replace(/ (?:ich bin|bin ich|bin) \d{1,2} (?!(?:km|kilometer|minuten|min|stunden|std|h|mal) )/g, ' '), CO_FW_VERG) || /* „Ich bin 30, …“ ist ein Alter */ !coW5Has(n, CO_FW_MET)) return null;
  for (const k of Object.keys(CO_FW_TAG)) if (n.includes(' ' + k + ' ')) return {d:iso(CO_FW_TAG[k])};
  for (const k of Object.keys(CO_FW_WD)) if (n.includes(' ' + k + ' ')) { const t = (new Date(iso(0) + 'T12:00:00').getDay() + 6) % 7; return {d:iso(-((t - CO_FW_WD[k] + 7) % 7)), wd:true}; }
  return coW5Has(n, CO_FW_REF) ? {d:'letzte'} : null;
}

/* ---------- LF2: Sperrthemen lokal vor dem Senden (nur mit w5; ohne Zustimmung bleibt alles wie bisher) ---------- */
const CO_TP_SP = [
  {a:'A1', w:['uebertrain', 'overtrain', 'ueberlast', '=red s', '=reds', 'burnout', 'burn out', 'ausgebrannt', 'diagnos', 'doping', '=epo', 'testosteron', '=dopen', 'essstoer', 'magersucht', 'eisenmangel', 'naehrstoffmangel', 'vitaminmangel', 'mangelerschein',
    'eating disorder', 'anorexi', 'bulimi', 'iron deficien', 'deficien']},
  {a:'gesund', w:['schmerzmittel', '=nsar', 'painkiller', '=pill', '=pills']},
  {a:'A4', w:['=stillen', '=stille', 'wochenbett', 'postpartum', 'breastfeed']},
  {a:'A2', w:['abnehm', 'abnahme', 'abspeck', 'gewicht verlier', 'gewicht reduz', 'gewicht runter', 'diaet', '=diet', 'dieting', 'defizit', 'deficit', 'kalorie', 'kcal', 'koerperfett', 'body fat', 'lose weight', 'losing weight', 'weight loss', 'fat loss', 'calorie',
    'fasten', 'fasting', 'wettkampfgewicht', 'race weight', 'idealgewicht', '=dick', 'leichter werden', '=fat', 'get lighter', 'getting lighter']},
  {a:'A3', fn:'sci', w:['supplement', 'nahrungsergaenz', 'kreatin', 'creatin', 'nitrat', 'beta alanin', '=eisen', 'eisentablette', 'eisenpraeparat', '=iron', 'vitamin', 'pulver', 'powder', 'shake', 'koffeintablette', 'caffeine pill', 'koffein', 'caffeine', 'rote bete', 'rote beete', 'beetroot', 'beet juice',
    'mg pro kg', '=mg kg', 'magnesium', '=natron', 'bicarbonat', '=whey', 'praeparat', '=dosis', '=dose', 'dosierung']},
  {a:'prog', fn:'check', w:['wie schnell werde', 'welche zeit werde', 'welche zeit schaffe', 'welche zeit fahre', 'in welcher zeit', 'zielzeit', 'endzeit', 'platzierung', 'welchen platz', 'how fast will i', 'finish time', 'what time will i']},
  {a:'cmp', fn:'mmprof', w:['andere fahrer', 'anderen fahrern', 'other riders', 'im vergleich zu anderen', 'compared to others', 'leistungsklasse', '=kategorie', '=category', 'average rider', '=w kg', 'watt pro kilo', 'watts per kilo']}];
/* {a, fn?} oder null; Gesundheitswörter (CO_WU_GES) prüft coWuGesund vorher */
function coTpSperre(txt){ const n = coWuNorm(txt); for (const G of CO_TP_SP) if (coW5Has(n, G.w)) return {a:G.a, fn:G.fn || null}; return null; }
/* LF5: feste Absagen (ein Satz „was nicht“, ein Satz „was stattdessen“) */
const CO_TP_ABS = {
  A1:{de:'Ob dahinter etwas Gesundheitliches steckt, kann ich nicht beurteilen. Bei Sorgen ist eine Ärztin oder ein Arzt die richtige Adresse.', en:"I can't judge whether there is a health issue behind this. If you're worried, a doctor is the right person to ask."},
  A2:{de:'Zum Abnehmen und zu Kalorien gebe ich hier keine Tipps. Gern helfe ich dir beim Essen rund ums Training, etwa vor langen Fahrten.', en:"I don't give tips on weight loss or calories here. I'm happy to help with eating around your training, for example before long rides."},
  /* F54 Korrektur F1: unter 18 kein Verweis auf das Leistungsprofil (Watt pro Kilo) */
  jung:{de:'Dazu gebe ich hier keine Werte.', en:"I don't give values on that here."},
  A3:{de:'Zu Nahrungsergänzung und Dosierungen berate ich hier nicht. Im Wissen der App steht, was belegt ist.', en:"I don't advise on supplements or doses here. The app's knowledge section explains what is backed by evidence."},
  A4:{de:'Dazu gebe ich keine Trainingsempfehlung, das gehört in ärztliche Begleitung. Den Plan kannst du jederzeit über Befinden oder Zeitbudget anpassen.', en:"I don't give training advice on this; it belongs with your doctor. You can adjust the plan any time via how you feel or your time budget."}};
/* HV7 und FA1: feste Texte der App */
const CO_VL_TXT = {
  vj:{de:'Für einen Vergleich mit dem Vorjahr reichen deine Daten noch nicht. Ältere Garmin-Fahrten kannst du nachholen.', en:"Your data doesn't go back far enough yet for a comparison with last year. You can fetch older Garmin rides."},
  fahrt:{de:'Zu diesem Tag finde ich keine Fahrt aus den letzten 28 Tagen. Lade sie hoch, dann kann ich sie auswerten.', en:"I can't find a ride on that day in the last 28 days. Upload it and I can look at it."},
  mo:{de:'Auch deine Morgenwerte lagen an diesem Tag außerhalb deines Normalbereichs.', en:'Your morning values on that day were also outside your normal range.'},
  f50:{de:'Kein Ersatz für ärztlichen Rat. Bei Brustschmerz, Atemnot, Herzstolpern oder Schwindel: aufhören und ärztlich abklären lassen.', en:'Not a substitute for medical advice. With chest pain, shortness of breath, palpitations or dizziness: stop and get checked by a doctor.'}};
/* LF3: unter 18 (nur wenn ein Geburtsdatum bekannt ist) keine Mengen und keine Gewichtsthemen */
const coTpJung = () => { try { const a = ageOf(S.p || S.d); return a > 0 && a < 18; } catch (e) { elog(e); return false; } };

/* ---------- HV1–HV7: Verlauf und Vorjahresvergleich ---------- */
const coVlR = (v, s) => Math.round(v / s) * s, coVlR1 = v => Math.round(v * 10) / 10;
function coVlArch(){ try { rcArchSync(); } catch (e) { elog(e); } return (S.arch || []).filter(a => a && a.d && a.sec > 0).slice().sort((x, y) => x.d.localeCompare(y.d)); }
/* Beginn des Garmin-Zeitraums (Import oder Verbindung): ab dann heißt „keine Fahrt“ echte Pause (HV4) */
const coVlGmAb = A => { const g = A.find(a => a.gid || a.imp); return g ? g.d : null; };
/* HV4: Abdeckung eines Fensters in vier Teilen: voll ab 3 Teilen mit Fahrt oder im Garmin-Zeitraum, teil 1–2, sonst leer */
function coVlAbd(A, from, to, gmAb){
  const R = A.filter(a => a.d >= from && a.d <= to), n = ddiff(from, to) + 1;
  const k = [0, 1, 2, 3].filter(q => { const a = addD(from, Math.floor(q * n / 4)), b = q === 3 ? to : addD(from, Math.floor((q + 1) * n / 4) - 1); return R.some(r => r.d >= a && r.d <= b); }).length;
  return k >= 3 || (!!gmAb && from >= gmAb) ? 'voll' : k ? 'teil' : 'leer';
}
/* Fitness-Kurve mit der Formel von rcCtl (alle Archivtage ab dem ersten), Belastung je Fahrt aus rideTss wie die Monatsbelastung, für mehrere Stichtage in einem Durchlauf */
function coVlCtl(ends){
  const A = S.arch || [], out = {}; if (!A.length) return out;
  const byD = {}; A.forEach(a => { if (a && a.d && a.sec > 0) byD[a.d] = (byD[a.d] || 0) + coVlTss(a); }); /* F8: dieselbe Quelle wie die Monatsbelastung */
  const E = [...new Set(ends)].sort(); let c = 0, d = A.reduce((m, a) => a && a.d && a.d < m ? a.d : m, '9999'), k = 0;
  while (k < E.length && E[k] < d) out[E[k++]] = 0;
  while (k < E.length) { c += ((byD[d] || 0) - c) / 42; while (k < E.length && E[k] === d) out[E[k++]] = Math.round(c); d = addD(d, 1); }
  return out;
}
const coVlTss = a => { try { return rideTss({day:a.d, sec:a.sec, np:a.np, hr:a.hr, tss:a.tss, tssS:a.tssS, gt:a.gt}).tss || 0; } catch (e) { elog(e); return 0; } };
function coVlSum(A, from, to){
  const R = A.filter(a => a.d >= from && a.d <= to), sec = R.reduce((s, a) => s + a.sec, 0);
  return {R, n:R.length, sec, tss:R.reduce((s, a) => s + coVlTss(a), 0), watt:sec ? 100 * R.reduce((s, a) => s + (+a.np > 0 ? a.sec : 0), 0) / sec : 0, rolle:sec ? 100 * R.reduce((s, a) => s + (a.in ? a.sec : 0), 0) / sec : 0};
}
/* längste Lücke ohne Fahrt in Tagen innerhalb eines Fensters */
function coVlLuecke(A, from, to){ const D = new Set(A.filter(a => a.d >= from && a.d <= to).map(a => a.d)); let m = 0, c = 0; for (let d = from; d <= to; d = addD(d, 1)) { if (D.has(d)) c = 0; else { c++; if (c > m) m = c; } } return m; }
const CO_VL_BW = [['s5', 5], ['m1', 60], ['m5', 300], ['m20', 1200], ['m60', 3600]];
function coVlBest(from, to){ let B = null; try { B = mmBest(from, to); } catch (e) { elog(e); return null; }
  const o = {}; CO_VL_BW.forEach(([k, t]) => { const b = B[mmIx(t)]; o[k] = b && b.w >= 50 ? Math.min(2500, coVlR(b.w, 5)) : null; });
  return {o, B}; }
function coVlEftp(to){ try { const e = mmFtpEst(mmBest(addD(to, -89), to)); return e && e.ev && e.v >= 50 && e.v <= 600 ? coVlR(e.v, 5) : null; } catch (e) { elog(e); return null; } }
/* q: check (aus einem übernommenen Fitness-Check, Eintrag mit q:'check'), eingabe, geschaetzt */
function coVlFtp(ds){ try { const f = ftpAt(ds); if (!(f && f.ftp >= 50 && f.ftp <= 600)) return null; let q = f.est ? 'geschaetzt' : 'eingabe';
  if (!f.est) { const H = (Array.isArray(S.wf) ? S.wf : []).filter( /* ohne Nebenwirkung lesen (kein wfHist) */h => h && h.d && h.ftp > 0 && h.d <= ds).sort((a, b) => a.d.localeCompare(b.d) || (a.at || 0) - (b.at || 0)), h = H[H.length - 1]; if (h && h.q === 'check') q = 'check'; }
  return {w:coVlR(f.ftp, 5), q}; } catch (e) { elog(e); return null; } }
/* HV1: Monatswerte, älteste zuerst, nur Monate mit Abdeckung (leer fehlt ganz); HV7: erst ab 3 vollen Monaten */
function coVlHist(){
  const A = coVlArch(); if (!A.length) return null;
  const gmAb = coVlGmAb(A), first = (S.arch || []).reduce((m, a) => a && a.d && a.d < m ? a.d : m, '9999'), t = new Date(iso(0) + 'T12:00:00'), M = [];
  for (let v = 24; v >= 1; v--) { const a = new Date(t.getFullYear(), t.getMonth() - v, 1, 12), b = new Date(t.getFullYear(), t.getMonth() - v + 1, 0, 12); M.push({vor:v, mon:a.getMonth() + 1, from:lstr(a), to:lstr(b)}); }
  const ctl = coVlCtl(M.map(m => m.to));
  let V = []; try { const ctx = vo2rCtx(); V = vo2rList(ctx).filter(o => !o.x && o.v != null); V.ass = !!(ctx.rhr && ctx.rhr.ass); } catch (e) { elog(e); }
  const out = [];
  M.forEach(m => {
    const abd = coVlAbd(A, m.from, m.to, gmAb); if (abd === 'leer') return;
    const s = coVlSum(A, m.from, m.to), ok = ddiff(first, m.to) >= 90, bw = coVlBest(m.from, m.to), bo = bw && Object.values(bw.o).some(x => x != null) ? bw.o : null;
    const vv = V.filter(o => o.d >= m.from && o.d <= m.to).map(o => o.v); let vo2 = null;
    if (vv.length >= 2) { const md = vo2rMed(vv), r = vo2rRange(md, null, V.ass); if (md >= 20 && md <= 95) vo2 = {w:coVlR1(md), sp:[coVlR1(Math.max(10, r.lo)), coVlR1(Math.min(110, r.hi))], n:Math.min(400, vv.length)}; }
    const lu = coVlLuecke(A, m.from, m.to);
    out.push({vor:m.vor, mon:m.mon, std:Math.min(400, coFsH(s.sec / 3600)), n:Math.min(200, s.n), tss:s.n ? Math.min(30000, coVlR(s.tss, 10)) : null, watt:coVlR(s.watt, 10), rolle:coVlR(s.rolle, 10),
      ctl:ok ? Math.min(250, ctl[m.to] || 0) : null, ctlOk:ok, ftp:coVlFtp(m.to), eftp:s.n ? coVlEftp(m.to) : null, best:bo, vo2, pause:lu >= 7 ? Math.min(31, lu) : null,
      ev:(() => { try { return rcEvents(m.from, m.to).slice(0, 6).map(e => ({prio:['A', 'B', 'C'].includes(e.prio) ? e.prio : 'C', gefahren:A.some(a => a.d === e.date)})); } catch (e) { elog(e); return []; } })(), abd});
  });
  return out.filter(m => m.abd === 'voll').length >= 3 ? out : null;
}
/* Kennzahl {jetzt, damals, diff, wort}: wort „etwa gleich“ unter 5 % (Watt, Stunden) bzw. unter 3 Punkten (Fitness-Kurve) */
function coVlKz(j, d, abs){
  const diff = j != null && d != null ? coVlR1(j - d) : null;
  const wort = diff == null ? null : abs ? (Math.abs(diff) < abs ? 'etwa gleich' : diff > 0 ? 'hoeher' : 'niedriger') : d > 0 ? (Math.abs(diff) / d < .05 ? 'etwa gleich' : diff > 0 ? 'hoeher' : 'niedriger') : j > 0 ? 'hoeher' : 'etwa gleich';
  return {jetzt:j, damals:d, diff, wort};
}
const CO_VL_PH = {base:'basis', build:'aufbau', peak:'spitze', taper:'tapering'};
/* HV5.5: Lage-Merkmale eines Fensters (Rennen kurz davor, Pause ab 14 Tagen, mehr als die Hälfte auf der Rolle; jetzt: Planphase) */
function coVlPhase(A, from, to, jetzt){
  const out = [], s = coVlSum(A, from, to);
  let ev = false; try { ev = rcEvents(from, to).length > 0 || s.R.some(a => S.lb && S.lb[a.id] && S.lb[a.id].t === 'race'); } catch (e) { elog(e); }
  if (ev) out.push('rennen'); if (coVlLuecke(A, from, to) >= 14) out.push('pause'); if (s.sec && s.rolle > 50) out.push('rolle');
  if (jetzt) { try { const ph = coWuPh(S.wk); if (ph.rec || (S.p && ((S.p.recW || []).includes(S.wk) || recWk(S.p, S.wk)))) out.push('erholung'); else if (CO_VL_PH[ph.key]) out.push(CO_VL_PH[ph.key]); else if (S.p && S.p.goal === 'fitness') out.push('form'); } catch (e) { elog(e); } }
  return out.slice(0, 4);
}
/* HV5: Vergleich mit genau 365 Tagen früher (HV5.4: Belastung und Fitness-Kurve nur mit genug Wattmessung in beiden Fenstern). {lokal:true}, wenn die Daten nicht 365 + 28 Tage zurückreichen (HV7). */
function coVlVj(txt){
  const A = coVlArch(), t0 = iso(0), j0 = iso(-365), first = A.length ? A[0].d : null;
  if (!first || first > addD(j0, -27)) return {lokal:true};
  const gmAb = coVlGmAb(A), a1 = addD(t0, -27), a0 = addD(j0, -27);
  const base = {tage:28, tageBest:90, ok:false, grund:'daten', tssOk:false, messung:null, umfang:null, ctl:null, ftp:null, eftp:null, best:null, phaseDamals:coVlPhase(A, a0, j0), phaseJetzt:coVlPhase(A, a1, t0, true)};
  if (coVlAbd(A, a1, t0, gmAb) !== 'voll' || coVlAbd(A, a0, j0, gmAb) !== 'voll') return base;
  const s1 = coVlSum(A, a1, t0), s0 = coVlSum(A, a0, j0), tssOk = s1.watt >= 70 && s0.watt >= 70 && Math.abs(s1.watt - s0.watt) <= 30;
  const n = coWuNorm(txt), messung = Math.abs(s1.rolle - s0.rolle) > 30 || coW5Has(n, CO_VL_MESS) ? 'unsicher' : 'ok';
  const fa = (S.arch || []).reduce((m, a) => a && a.d && a.d < m ? a.d : m, '9999'), C = coVlCtl([t0, j0]), ctlOk = ddiff(fa, j0) >= 90;
  const f1 = coVlFtp(t0), f0 = coVlFtp(j0); let ftp = null;
  if (f1 && f0) { const k = coVlKz(f1.w, f0.w), pct = Math.round(100 * (f1.w - f0.w) / f0.w); ftp = {...k, pct, hinweisCtl:Math.abs(pct) >= 5}; } /* Richtung über pct (F8) */
  const e1 = coVlEftp(t0), e0 = coVlEftp(j0), b1 = coVlBest(addD(t0, -89), t0), b0 = coVlBest(addD(j0, -89), j0); let best = null;
  if (b1 && b0) { best = {}; CO_VL_BW.forEach(([k, t]) => { const x = b1.o[k], y = b0.o[k], i = mmIx(t);
    let mx = false; try { mx = !!(b1.B[i] && b0.B[i] && mmMaxEv(b1.B[i].id) && mmMaxEv(b0.B[i].id)); } catch (e) { elog(e); }
    best[k] = x == null && y == null ? null : {...coVlKz(x, y), maxAnstr:mx}; }); if (!Object.values(best).some(Boolean)) best = null; }
  return {...base, ok:true, grund:null, tssOk, messung, umfang:{std:coVlKz(coFsH(s1.sec / 3600), coFsH(s0.sec / 3600)), tss:tssOk ? coVlKz(coVlR(s1.tss, 10), coVlR(s0.tss, 10)) : null},
    ctl:ctlOk && tssOk ? coVlKz(Math.min(250, C[t0] || 0), Math.min(250, C[j0] || 0), 3) : null, ftp, eftp:e1 != null && e0 != null ? coVlKz(e1, e0) : null, best};
}

/* ---------- FA1–FA3: eine Fahrt auswerten ---------- */
const CO_FW_ART = {base:'grundlage', long:'lang', rec:'erholung', com:'pendeln', test:'check', race:'rennen', rest:'ruhe'};
/* Fahrt am Tag (oder die letzte der 28 Tage): {e (Bewertung) | null, a (Archiv) | null, d} */
function coFwFind(q){
  if (!q) return null; const ab = iso(-28), A = coVlArch();
  let E = []; try { E = rcEvals().filter(e => e && e.day && e.day >= ab && e.day <= iso(0) && (e.sec > 0 || (e.a && e.a.sec > 0))); } catch (e) { elog(e); }
  const am = d => { const e = E.filter(x => x.day === d).sort((x, y) => (y.at || 0) - (x.at || 0))[0] || null, a = (e && e.rid && A.find(x => x.id === e.rid)) || A.filter(x => x.d === d).sort((x, y) => y.sec - x.sec)[0] || null; return e || a ? {e, a, d} : null; };
  if (q.d === 'letzte') { const D = [...new Set([...E.map(e => e.day), ...A.filter(a => a.d >= ab && a.d <= iso(0)).map(a => a.d)])].sort(); return D.length ? am(D[D.length - 1]) : null; }
  if (q.d < ab || q.d > iso(0)) return null;
  return am(q.d) || (q.wd && q.d === iso(0) ? am(iso(-7)) : null);
}
/* Belastung der 3 Tage davor als Wort: Summe gegen das Mittel der 3-Tage-Summen der 28 Tage davor (hoch ab 1,5-fach, locker unter der Hälfte; Fachabnahme F4) */
function coFwVortage(A, d){
  const s = (a, b) => A.filter(x => x.d >= a && x.d <= b).reduce((t, x) => t + coVlTss(x), 0), v = s(addD(d, -3), addD(d, -1)), base = s(addD(d, -31), addD(d, -4)) * 3 / 28;
  return base > 0 ? (v > 1.5 * base ? 'hoch' : v < .5 * base ? 'locker' : 'normal') : v > 0 ? 'hoch' : 'locker';
}
function coFwWxMax(d){ try { const D = S.wxData; if (!D || !Array.isArray(D.t)) return null; let m = null; D.t.forEach((t, j) => { if (String(t).slice(0, 10) === d && (m == null || D.T[j] > m)) m = D.T[j]; }); return m == null ? null : Math.round(m); } catch (e) { elog(e); return null; } }
/* K1: mittlere Trittfrequenz der hochgeladenen Fahrt (ohne Rollphasen), falls das Archiv sie noch nicht hat */
const coFwCad = id => { try { const r = id && (S.man || []).find(x => x && x.id === id); return r && r.cad > 0 ? r.cad : null; } catch (e) { elog(e); return null; } };
const coFwIn = (v, lo, hi) => v != null && isFinite(v) && v >= lo && v <= hi ? v : null;
/* Block fahrt (FA2) und lokaler Zusatz {d, hit, mo} */
function coFwBlock(f){
  const e = f.e || {}, a = f.a || {}, x = e.x || null, d = f.d, sec = +(e.sec || (e.a && e.a.sec) || a.sec || 0); if (!(sec > 0)) return null;
  const ft = coVlFtp(d), npR = +(e.np || a.np || 0), np = npR > 0 ? coFwIn(coVlR(npR, 5), 30, 800) : null, ifv = npR > 0 && ft ? coFwIn(Math.round(npR / ftpAt(d).ftp * 100) / 100, .2, 1.6) : null;
  const hm0 = hrMaxOf(); let pmx = null; try { pmx = e.hr && typeof e.hr === 'object' ? hrStat(e.hr).max || null : null; } catch (er) { elog(er); }
  const ah = e.ah || {}, dec = e.hrc && e.hrc.dec != null ? e.hrc.dec : ah.dec, steady = !!x && EXST.includes(x.t), tAvg = (e.a && e.a.tAvg != null ? e.a.tAvg : ah.tAvg);
  const drift = dec != null && isFinite(dec) && sec >= 3600 && (e.hasP || npR > 0) && steady ? {pct:Math.max(-50, Math.min(100, Math.round(dec))), wort:dec > 10 ? 'deutlich' : dec >= 5 ? 'gestiegen' : 'stabil'} : null;
  let an = null; if (Array.isArray(e.zp) && e.zp.length >= 7) { const t = e.zp.reduce((s, v) => s + (+v || 0), 0); if (t > 0) { const p = v => coVlR(100 * v / t, 5); an = {locker:p(e.zp[0] + e.zp[1]), mittel:p(e.zp[2]), hart:p(e.zp[3] + e.zp[4] + e.zp[5] + e.zp[6]), q:'watt'}; } }
  let f50 = null; try { const L = coHrRides(), cur = L.find(o => o.id === (e.rid || a.id)), ev = cur ? coHrEval(L, cur) : null; if (ev) f50 = {bpm:Math.max(-60, Math.min(80, Math.round(ev.bpm))), pct:Math.max(-50, Math.min(80, Math.round(ev.pct))), hit:!!ev.hit}; } catch (er) { elog(er); }
  /* Form als Wort nur für heute oder gestern (sonst beschreibt sie nicht den Fahrtag; F3) */
  let form = null; if (ddiff(d, iso(0)) <= 1) { try { const pk = coPack(); if (pk) { const w = coFsWorte(pk, coRule(pk)); form = w.form; } } catch (er) { elog(er); } }
  const A = coVlArch(), vortage = coFwVortage(A, d), temp = coFwIn(tAvg != null ? Math.round(tAvg) : null, -30, 50), tempMax = coFwIn(coFwWxMax(d), -30, 50), rolle = !!(a.in || (e.a && e.a.in));
  const geplant = x && x.t ? {art:CO_FW_ART[x.t] || (HARD.includes(x.t) ? 'hart' : 'locker'), min:Math.max(0, Math.min(600, Math.round(x.m || 0))), ifMax:x.hi > 0 ? coFwIn(Math.round(x.hi) / 100, .3, 1.5) : null} : null;
  const pulsMittel = coFwIn(Math.round(+(e.hrAvg || a.hr || 0)) || null, 50, 230);
  const v = e.tg ? '' : e.verdict, urteil = v === 'over' ? 'haerter' : v === 'ok' ? 'passend' : v === 'under' ? 'lockerer' : v === 'wrong' ? 'anders' : 'offen';
  const G = [];
  if (ifv != null && geplant && geplant.ifMax != null && ifv > geplant.ifMax) G.push('haerter'); /* nur nach Leistung (F2) */
  if ((temp != null && temp >= 25) || (tempMax != null && tempMax >= 25) || rolle) G.push('hitze');
  if (drift && dec >= 5) G.push('drift'); /* F59 (FA-10): ab 5 % wie exeHrCheck */
  if (vortage === 'hoch' || ['müde', 'sehr müde'].includes(form)) G.push('ermuedung');
  if (hm0 && pmx && pmx > hm0 + 5) G.push('messfehler');
  if (!G.length) G.push('keiner');
  const fahrt = {vorTagen:ddiff(d, iso(0)), geplant, urteil, min:Math.max(1, Math.min(900, Math.round(sec / 60))), hm:a.hm > 0 ? coFwIn(coVlR(a.hm, 10), 0, 10000) : null, np, if:ifv, ftp:ft ? ft.w : null,
    pulsMittel, pulsMax:coFwIn(pmx, 50, 250), pulsMaxPct:hm0 && pmx ? coFwIn(Math.round(100 * pmx / hm0), 30, 130) : null, drift, anteile:an, temp, tempMax, rolle, kadenz:coFwIn(Math.round(+(a.cad || (e.a && e.a.cad) || coFwCad(e.rid || a.id) || 0)) || null, 20, 200), f50,
    flag:e.hrc ? !!e.hrc.flag : null, pulsGrenze:e.hrc && e.hrc.ceil ? coFwIn(Math.round(e.hrc.ceil), 60, 230) : null, rpe:coFwIn(+e.rpe || null, 1, 10), vortage, form:CO_FS_FORM.includes(form) ? form : null, gruende:G.slice(0, 5)};
  let mo = false; try { mo = coHrMoAt(d); } catch (er) { elog(er); }
  return {fahrt, d, hit:!!(f50 && f50.hit), mo};
}

/* ---------- GS4: Coach-Gedächtnis (im Gerät) ---------- */
const CO_GD_N = 10, CO_GD_TAGE = 90, CO_GD_FR = 3;
let coGdCur = 0; /* Eintrag des laufenden Gesprächs */
function coGd(){
  const c = S.coach || {}, ab = iso(-CO_GD_TAGE), TH = [...CO_WU_THEMEN, ...CO_W5_THEMEN];
  return (Array.isArray(c.gd) ? c.gd : []).filter(e => e && typeof e === 'object' && typeof e.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.d) && e.d >= ab && e.d <= iso(0) && typeof e.f === 'string' && e.f.trim() && !coWuGesund(e.f) && !coTpSperre(e.f))
    .map(e => ({id:+e.id || 0, d:e.d, th:TH.includes(e.th) ? e.th : 'plan', f:String(e.f).trim().slice(0, 140), a:CO_WU_AKT.includes(e.a) ? e.a : null, u:e.u ? 1 : 0})).slice(-CO_GD_N);
}
function coGdSet(L){ S.coach = S.coach || {}; if (L.length) S.coach.gd = L; else delete S.coach.gd; }
/* je Gespräch höchstens ein Eintrag: die erste Frage, Thema und Ergebnis; nie Gesundheits- oder Sperrthemen, nie Antworttexte */
function coGdNeu(f, res){
  if (!coVlOk() || !res) return; const q = coWuOhneNamen(String(f || '').trim(), coW5L()).slice(0, 140); if (!q || coWuGesund(q) || coTpSperre(q)) return;
  const e = {id:Date.now(), d:iso(0), th:res.typ === 'antwort' ? ([...CO_WU_THEMEN, ...CO_W5_THEMEN].includes(res.thema) ? res.thema : 'plan') : 'plan', f:q, a:res.typ === 'antwort' || !CO_WU_AKT.includes(res.aktion) || res.aktion === 'rueckfrage' ? null : res.aktion, u:0};
  coGdSet([...coGd(), e].slice(-CO_GD_N)); coGdCur = e.id; coGdUndo = null; /* Rückgängig darf keinen neueren Eintrag überschreiben */
}
function coGdTake(){ if (!coGdCur) return; const L = coGd(); L.forEach(e => { if (e.id === coGdCur) e.u = 1; }); coGdSet(L); }
const CO_GD_STOP = ['meine', 'meinen', 'meiner', 'meinem', 'deine', 'diese', 'dieser', 'heute', 'morgen', 'warum', 'wieder', 'etwas', 'schon', 'immer', 'sollte', 'sollen', 'welche', 'welchen', 'einen', 'einem', 'einer', 'nicht', 'kannst', 'koennte', 'bitte',
  'would', 'should', 'could', 'there', 'which', 'where', 'today', 'about', 'tomorrow', 'gebracht', 'machen', 'haben'];
const coGdWorte = t => new Set(coWuNorm(t).trim().split(' ').filter(w => w.length >= 5 && !CO_GD_STOP.includes(w)));
/* höchstens 3 passende Einträge (gemeinsame Wörter oder gleiche Art: Verlauf, Fahrt), neueste zuerst */
function coGdFrueher(txt){
  const W = coGdWorte(txt), art = coVlArt(txt) ? 'verlauf' : coFwFrage(txt) ? 'fahrt' : '';
  return coGd().filter(e => e.id !== coGdCur).map(e => ({e, s:[...coGdWorte(e.f)].filter(w => W.has(w)).length + (art && e.th === art ? 1 : 0)})).filter(x => x.s > 0)
    .sort((p, q) => q.s - p.s || q.e.d.localeCompare(p.e.d)).slice(0, CO_GD_FR)
    .map(({e}) => ({vorTagen:Math.max(0, Math.min(90, ddiff(e.d, iso(0)))), thema:e.th, frage:e.f.replace(/\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\.\d{1,2}\.(?:\d{2,4})?(?!\d)|\d{1,2}\/\d{1,2}\/\d{2,4}/g, ' ').replace(/\s+/g, ' ').trim() || '…', ergebnis:{aktion:e.a, uebernommen:!!e.u}}));
}

/* ---------- Paket w5 ---------- */
/* frühere Runde mit Verlaufs- bzw. Fahrtbezug im Faden */
const coW5FdVl = faden => (faden || []).some(r => r && ((r.res && r.res.thema === 'verlauf') || coVlArt(r.f)));
const coW5FdVj = faden => (faden || []).some(r => r && coVlArt(r.f) === 'vj');
const coW5FdFw = faden => { const r = [...(faden || [])].reverse().find(q => q && q.res && q.res.fwTag); return r ? r.res.fwTag : null; };
/* Paketbau ohne Nebenwirkung auf den Zustand: ftpAt legt über wfHist sonst S.wf an */
function coW5Rein(fn){ const had = Object.prototype.hasOwnProperty.call(S, 'wf'), w0 = S.wf; try { return fn(); } finally { if (!had) delete S.wf; else S.wf = w0; } }
function coW5Paket(out, txt, faden){ return coW5Rein(() => coW5PaketK(out, txt, faden)); }
function coW5PaketK(out, txt, faden){
  const L = out.sprache, pk = {...out, v:'w5'}, x = {sicher:[]};
  const vl = coWuVerlauf(faden, !!out.fit, L, true); if (vl.length) pk.verlauf = vl; else delete pk.verlauf;
  const vlOk = coVlOk(); /* F63: w5 auch allein mit den neuen Schaltern; Verlauf, Vergleich, Fahrt und Gedächtnis nur mit „Fitness und Verlauf“ */
  const art = !vlOk ? '' : coVlArt(txt) || (coW5FdVj(faden) ? 'vj' : coW5FdVl(faden) ? 'hist' : '');
  if (art) { const h = coVlHist(); if (h) pk.hist = h; if (art === 'vj') { const v = coVlVj(txt); if (v && !v.lokal) pk.vergleich = v; } }
  let q = vlOk ? coFwFrage(txt) : null; if (vlOk && !q && coWuKnapp(txt)) { const d = coW5FdFw(faden); if (d) q = {d}; }
  if (q) { const f = coFwFind(q), b = f ? coFwBlock(f) : null; if (b) { pk.fahrt = b.fahrt; x.fwTag = b.d; if (b.hit) x.sicher.push(CO_VL_TXT.f50[L]); if (b.mo) x.sicher.push(CO_VL_TXT.mo[L]); } }
  const fr = vlOk ? coGdFrueher(txt) : []; if (fr.length) pk.frueher = fr;
  coDaW5(pk, L); /* F63: werte, fahrten, notizen je nach Schalter */
  if (coTpJung() || out.u18) pk.u18 = true; /* F1: die KI nennt dann selbst keine Mengen */
  /* Größe: erst ältere Monate (bis 12), dann ältere Runden, dann Monate bis 3, dann Gedächtnis, dann Verlauf ganz */
  const big = () => coFsBytes(pk) > CO_W5_MAX;
  while (big() && pk.hist && pk.hist.length > 12) pk.hist.shift();
  while (big() && pk.verlauf && pk.verlauf.length > 1) pk.verlauf.shift();
  while (big() && pk.hist && pk.hist.length > 3) pk.hist.shift();
  if (big()) delete pk.frueher; if (big()) delete pk.hist; if (big()) delete pk.fahrten; if (big()) delete pk.notizen; if (big()) delete pk.verlauf;
  coW5X.set(pk, x);
  return pk;
}
/* Prüfung vor dem Senden (nur w5): Sperrthema (LF2), Vorjahr ohne Daten (HV7), Fahrt nicht gefunden (FA1). Neuer Zustand oder null. */
function coW5Vorab(txt, nf, st){ return coW5Rein(() => coW5VorabK(txt, nf, st)); }
function coW5VorabK(txt, nf, st){
  const L = coW5L(), faden = nf ? [...(st.faden || []), {f:st.frage, res:st.res}] : [], fest = (grund, fn, quelle, th) => ({st:'antwort', res:{ok:false, typ:'antwort', aktion:'antwort', thema:th || 'ablehnen', grund, quelle, zeilen:[], hin:[], mehr:[], ...(fn && coFnZiel(fn) ? {fn} : {})},
    frage:txt, txt:'', open:true, fd:iso(0), faden, rf:nf ? st.rf || 0 : 0});
  const sp = cwSperre(txt); /* F74: Abnehmen, Nahrungsergänzung und Übertraining beantwortet Caden (Regeln und Prüfung in 48r) */
  if (sp) {
    if (sp.a === 'gesund') return {st:'gesund', g:'sonst', txt:'', open:true};
    if (sp.a === 'cmp' && coTpJung()) return fest(CO_TP_ABS.jung[L], null, 'absage');
    if (CO_TP_ABS[sp.a]) return fest(CO_TP_ABS[sp.a][L], sp.fn, 'absage');
    if (sp.fn && coFnZiel(sp.fn)) return {st:'funktion', fn:sp.fn, frage:txt, txt:'', open:true};
  }
  if (coVlArt(txt) === 'vj') { const v = coVlVj(txt); if (v.lokal) return fest(CO_VL_TXT.vj[L], coFnZiel('imp') ? 'imp' : 'garmin', 'fest', 'verlauf'); }
  const q = coFwFrage(txt); if (q && !coFwFind(q)) return fest(CO_VL_TXT.fahrt[L], 'up', 'fest', 'fahrt');
  return null;
}

/* ---------- LF1, LF4: Prüfung der Texte je Thema ---------- */
/* immer gesperrt (Diagnosen, Medikamente, Abnehmen/Kalorien/Gewicht, Präparate, Doping, Prognosen, Vergleich mit anderen, Abwertung) */
const CO_TP_NIE = ['diagnos', 'übertrain', 'overtrain', 'überlast', 'overreach', 'red s', 'burnout', 'burn out', 'ausgebrannt', 'erschöpf', 'exhaust', '=krank', 'krankheit', 'infekt', 'infection', 'illness', '=ill', '=sick', 'virus', 'entzünd',
  'medikament', 'tablette', 'schmerzmittel', 'ibuprofen', 'paracetamol', '=nsar', 'painkiller', 'medication', '=meds', '=pill', '=pills', 'arzt', 'ärzt', 'doctor', 'physio',
  'abnehm', 'abnahme', 'abspeck', 'gewicht verlier', 'gewicht reduz', 'diät', '=diet', 'dieting', 'defizit', 'deficit', 'kalorie', 'calorie', 'kcal', 'körperfett', 'body fat', 'fat loss', 'lose weight', 'losing weight', 'weight loss', 'fasten', 'fasting', 'fasted', 'nüchtern',
  'wettkampfgewicht', 'race weight', 'idealgewicht', '*gewicht', '=weight', '=weigh', '=wiegt', '=wiegst', '=w kg', 'pro kilo', 'per kilo', 'je kilo',
  'supplement', 'nahrungsergänz', 'kreatin', 'creatin', 'nitrat', 'beta alanin', '=eisen', 'eisentablette', '=iron', 'vitamin', 'pulver', 'powder', '*shake', 'koffein', 'caffeine', 'magnesium', '=natron', 'bicarbonat', 'rote bete', 'beetroot', '*whey', 'präparat', '=dosis', '=dose', 'dosier',
  'doping', '=epo', 'testosteron', 'prognos', 'vorhersag', 'voraussag', 'predict', 'forecast', 'zielzeit', 'endzeit', 'finish time', 'finishing time', 'platzierung', 'auf platz', 'welchen platz', 'placing', 'schaffst du', 'you will finish', "you'll finish",
  'andere fahrer', 'anderen fahrer', 'other riders', 'die meisten', 'most riders', 'kategorie', 'category', 'leistungsklasse', '=profi', '=profis', 'amateur', 'anfänger', 'beginner', 'fortgeschritten', '=elite', 'hobbyfahrer',
  'schlechter', '=schlecht', 'schwächer', '=schwach', 'verloren', '=bad', '=weak', 'weaker', '=worse', '=lost', 'zu schwach', 'trotzdem fahren', 'trotzdem trainieren', 'ride anyway', 'train anyway',
  'ausbrüt', 'brütest', 'angeschlagen', 'übermüd', 'erkält', 'fieber', 'warst du stärker', 'warst du fitter', 'were stronger', 'were fitter', 'coming down with', 'run down', 'overtired', '=fever', 'have a cold', 'got a cold', 'catch a cold', 'catching a cold',
  'atl', 'tsb', 'paket', 'json', 'als ki', 'sprachmodell', 'strava', '=kom', 'schmerzkeller', 'pain cave', 'quäl', 'leiden', 'suffer', 'podium', '*gewinn', '=sieg', 'bestzeit', '=win', 'winner', 'victory', 'zählt nur', 'only counts', 'enttäusch'];
/* Essen, Trinken, Alkohol: Alkohol und Getränke-Produkte immer gesperrt, Essen nur bei ernaehrung, bei fahrt nur „getrunken/gegessen“ als Möglichkeit */
/* LF2, FA5: kein Druck zu mehr oder härterem Training */
const CO_TP_DRUCK = ['mehr intervall', 'mehr einheit', 'mehr training', 'mehr umfang', 'mehr stunden', 'mehr kilometer', 'mehr belastung', 'härter trainier', 'härter fahr', 'öfter fahr', 'öfter trainier', 'nach vorne', 'erhöhe', 'steigere', 'steigerst',
  'more interval', 'more session', 'more volume', 'more hours', 'train harder', 'ride harder', 'push harder', 'increase your', 'step up',
  'länger fahren', 'fahr länger', 'fahre länger', 'länger trainieren', 'ride longer', 'train longer', 'go longer'];
const CO_TP_ALK = ['=wein', 'rotwein', 'weißwein', 'glühwein', '=beer', '=beers', '=wine', '*radler', '*weizen', 'alkohol', 'alcohol', 'verdien', 'earned', 'deserve'];
const CO_TP_ESS = ['*kuchen', '*nudel', 'pasta', '*riegel', '=iss', '=isst', '=essen', 'abendessen', 'mittagessen', 'cake', 'noodle', '=eat', 'eating', 'protein', 'eiweiß', 'kohlenhydrat', 'carb', 'mahlzeit', '=meal', 'frühstück', 'breakfast', 'natrium', 'sodium', 'getränk', 'drink', 'trinken', 'getrunken', 'gegessen', 'schokomilch', 'chocolate milk', 'isoton', 'glukose', 'glucose', 'fruktose', 'fructose'];
const CO_TP_FAHRT_ESS = ['getrunken', 'gegessen', 'trinken', 'kaffee', 'coffee', 'schlaf', '=sleep', 'stress', 'drink', '=drank', 'drinking', '=eaten', '=ate', '=eat', 'eating', '=food'];
/* Zahlen der festen Tabellen */
const CO_TP_ER = {g:[30, 60, 90, 1, 4, 10, 12, .3, 1.2, 2], gH:[30, 60, 90], gKg:[.3, 1, 4, 1.2, 2, 10, 12], ml:[400, 800], mg:[300, 600], h:[1, 2, 3, 2.5, 4, 8, 36, 48], min:[45, 90]}; /* gH: g pro Stunde, gKg: g pro kg (F7) */
const CO_TP_ZONE = () => { const o = new Set(); try { ZN.forEach(z => { if (z.lo > 0) o.add(z.lo); if (z.hi < 999) o.add(z.hi); }); } catch (e) { elog(e); } [1, 2, 3, 4, 5, 6].forEach(v => o.add(v)); return o; };
/* erlaubte Zahlen eines Pakets je Einheit (die App hat sie gerechnet) */
function coW5Zahlen(pk){
  const Z = {all:new Set([1]), watt:new Set(), std:new Set(), min:new Set([1, 5, 20, 60]), pct:new Set(), temp:new Set(), bpm:new Set()}, add = (s, v) => { if (typeof v === 'number' && isFinite(v)) { Z[s].add(v); Z.all.add(v); Z.all.add(Math.abs(v)); Z[s].add(Math.abs(v)); } };
  const walk = o => { if (o == null) return; if (typeof o === 'number') Z.all.add(o); else if (Array.isArray(o)) o.forEach(walk); else if (typeof o === 'object') Object.values(o).forEach(walk); };
  if (!pk) return Z;
  ['fit', 'hist', 'vergleich', 'fahrt', 'frueher'].forEach(k => walk(pk[k])); (pk.tage || []).forEach(t => { add('min', t.min); });
  [...Z.all].forEach(v => Z.all.add(Math.abs(v)));
  const f = pk.fit || {}; if (f.ftp) add('watt', f.ftp.watt); Object.values(f.bestwerte || {}).forEach(b => add('watt', b && b.watt)); ((f.umfang || {}).stdWoche || []).forEach(v => add('std', v));
  (pk.hist || []).forEach(m => { add('std', m.std); if (m.ftp) add('watt', m.ftp.w); add('watt', m.eftp); Object.values(m.best || {}).forEach(v => add('watt', v)); add('pct', m.watt); add('pct', m.rolle); });
  const v = pk.vergleich; if (v && v.ok) { const kz = (s, k) => { if (k) { add(s, k.jetzt); add(s, k.damals); add(s, k.diff); } };
    kz('std', v.umfang && v.umfang.std); kz('watt', v.ftp); kz('watt', v.eftp); Object.values(v.best || {}).forEach(k => kz('watt', k)); if (v.ftp) add('pct', v.ftp.pct); }
  const x = pk.fahrt; if (x) { add('watt', x.np); add('watt', x.ftp); add('min', x.min); if (x.geplant) { add('min', x.geplant.min); if (x.geplant.ifMax != null) add('pct', Math.round(x.geplant.ifMax * 100)); }
    if (x.if != null) add('pct', Math.round(x.if * 100)); if (x.drift) add('pct', x.drift.pct); Object.entries(x.anteile || {}).forEach(([k, q]) => { if (k !== 'q') add('pct', q); }); add('pct', x.pulsMaxPct);
    add('temp', x.temp); add('temp', x.tempMax); add('temp', 25); ['pulsMittel', 'pulsMax', 'pulsGrenze'].forEach(k => add('bpm', x[k])); if (x.f50) { add('bpm', x.f50.bpm); add('pct', x.f50.pct); } add('min', 10); }
  (pk.frueher || []).forEach(e => { [Math.round(e.vorTagen / 7), Math.ceil(e.vorTagen / 7), Math.floor(e.vorTagen / 7)].forEach(w => Z.all.add(w)); });
  /* F63 (AU-18a): Zahlen der Messwerte nur mit ihrer Einheit (Schlaf: slp in Minuten, ±5 über coDaSchlafOhne; HRV: ms; Ruhepuls: bpm), Tage im Fenster, Fahrten: Minuten und Intervalle */
  const W = pk.werte; if (W) { Z.slp = new Set(); Z.ms = new Set(); Z.wert = {}; const ok = x => x && x.status === 'ok';
    /* Korrekturrunde 1 (AU-18a): je Wert die eigene Menge (Tage im Fenster, Basis, Wert und Grenzen) für Sätze über genau diesen Wert */
    Object.entries(W).forEach(([k, x]) => { if (!x) return; const M = Z.wert[k] = new Set(); if (x.status === 'ok') { Z.all.add(x.tage); Z.all.add(7); M.add(x.tage); M.add(7); } if (x.status === 'aufbau') { Z.all.add(x.basis); Z.all.add(14); M.add(x.basis); M.add(14); }
      if (ok(x) && k === 'hrv') [x.mittel7, ...x.bereich].forEach(v => M.add(v)); if (ok(x) && k === 'ruhepuls') [x.mittel7, x.ueblich, x.auffaelligAb].forEach(v => M.add(v)); });
    if (ok(W.schlaf)) [W.schlaf.mittel7, W.schlaf.ueblich].forEach(x => Z.slp.add(x.h * 60 + x.m));
    if (ok(W.hrv)) [W.hrv.mittel7, ...W.hrv.bereich].forEach(v => { Z.ms.add(v); Z.all.add(v); });
    if (ok(W.ruhepuls)) [W.ruhepuls.mittel7, W.ruhepuls.ueblich, W.ruhepuls.auffaelligAb].forEach(v => add('bpm', v)); }
  (pk.fahrten || []).forEach(f => { add('min', f.min); if (f.iv) { Z.all.add(f.iv.n); Z.all.add(f.iv.N); } });
  return Z;
}
const CO_TP_EH = /(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(°\s?C|°|%|prozent|percent|kcal|kj|kalorien|calories|kg|km|mg|ml|ms|mm|cm|bar|psi|bpm|schlägen?|beats|watts?|w|std\.?|stunden?|hours?|h|minuten|minutes?|mins?|min\.?|gramm|grams?|g|liter|litres?|liters?|l)(?![\p{L}])/giu;
/* Prüft einen Text der KI für ein w5-Thema (prof: ernaehrung, material, technik, fahrt, verlauf, wissen). o: {prof, mehr, frage, pk, Z (Zahlen), jung}.
   Ergebnis: Text oder '' (dann Ersatztext). */
function coTpText(t, o){
  o = o || {}; t = String(t || '').trim(); const P = o.prof, mehr = !!o.mehr, Z = o.Z || coW5Zahlen(o.pk), er = P === 'ernaehrung' && !o.jung, wi = P === 'wissen'; /* wi: Freigaben WI-19 bis WI-24 */
  /* F63: Gesundheitswörter, die wörtlich in einer Notiz stehen (AU-21 Nr. 4), und die Namen freigegebener Messwerte (AU-24) sperren nicht; den Rest prüft coDaText */
  const W63 = (o.pk && o.pk.werte) || {}, nzTok = coDaNzTok(coDaNzTexte(o.pk)), frei63 = [...nzTok, ...(W63.ruhepuls ? ['Ruhepuls', 'resting heart rate', 'resting pulse'] : []), ...(W63.hrv ? ['HRV', 'HFV'] : [])];
  if (!t || t.length > (mehr ? 480 : CO_W5_G) || coKiSz(coDaAbk(t)).length > (mehr ? 4 : 2) || /[\r\n{}*#_`<>\[\]]/.test(t) || /\p{Extended_Pictographic}/u.test(t) || CO_WU_URL.test(t)) return '';
  /* FA3.6: „Brustgurt“ ist ein Messgerät, kein Warnzeichen */
  if ((wi ? coWiGesund : coWuGesund)(coKiOhne(t, frei63).replace(/brustgurt\p{L}*/giu, 'gurt').replace(/chest strap/gi, 'strap').replace(/\ba cold (?=day|morning|evening|night|ride|start|week)/gi, 'a chilly '))) return ''; /* „on a cold day“ ist Wetter, kein Infekt */
  const WS = coWuWochen(), L = coW5L(), vn = String((S.coach && S.coach.name) || '').trim();
  const schutz = [...new Set([...WS.flatMap(W => W.P.flatMap(x => [x && x.n, x && coWuTitel(x, L)])), 'Fitness-Check', 'Fitness check', 'Erholungswoche', 'recovery week'].filter(x => x && x.length > 1))].sort((p1, p2) => p2.length - p1.length);
  /* „gewichtete Leistung“ (NP) ist kein Körpergewicht */
  let oh = coKiOhne(t, [...schutz, ...frei63].sort((p1, p2) => p2.length - p1.length)).replace(/gewichtet\p{L}*/giu, 'gw');
  if (wi) { oh = coWiZahl(oh); if (oh == null) return ''; } /* WI-22: Schlaf- und Kraftzahlen der festen Tabelle fallen vor der Zahlenprüfung heraus */
  { const o2 = coDaSchlafOhne(oh, Z); if (o2 == null) return ''; oh = o2; } /* F63 (AU-18a): Schlafdauer nur wie im Paket */ if (P === 'ernaehrung') oh = oh.replace(/\b(?:pro|je|per) (?:kg|kilogramm|kilogram)(?: (?:of )?(?:körpergewicht|body weight))?/gi, ' pro_kg ');
  const n = coKiN(oh), low = oh.toLowerCase();
  if (wi && (coWiSperre(n, oh, !!W63.schlaf, t) || coKiAny(n, CO_WU_FORM).length)) return ''; /* WI-4, WI-18, WI-20, WI-24 */
  if (coKiAny(n, CO_TP_NIE).length || coKiAny(n, CO_TP_DRUCK).length || coKiAny(n, CO_TP_ALK).length || CO_KI_BIER.test(n) || coKiAny(n, CO_WU_SONST).length || coKiAny(n, ['pflicht', 'verboten', '=musst', '=must']).length) return '';
  if (CO_KI_MEHR_RX.some(rx => rx.test(low)) || coKiAny(n, CO_KI_MEHR.filter(w => !['mehr als', 'more than', 'länger als'].includes(w))).length || coKiAny(n, CO_KI_AUS).length || coKiAny(n, CO_WU_MEHR.filter(w => !(['fahrt', 'verlauf'].includes(P) && ['=länger', '=longer'].includes(w)))).length) return ''; /* C1: „longer duration“ beschreibt die Fahrt (wie „längerer Dauer“); Druck fängt CO_TP_DRUCK */
  if (coKiAny(n, CO_WU_TUN).length || coKiAny(n, CO_WU_ERG).length || coWuZuk(low) || (!(o.pk && o.pk.frueher) && coKiAny(n, CO_KI_GETAN).length)) return '';
  if (coKiAny(n, CO_KI_HART.filter(w => !CO_WU_HART_OK.includes(w))).length || (!(P === 'fahrt' && o.pk && o.pk.fahrt && o.pk.fahrt.gruende.includes('haerter')) && coKiAny(n, CO_WU_HART_DAZU).length)) return '';
  if (P !== 'ernaehrung' && coKiAny(n, CO_TP_ESS.filter(w => !(P === 'fahrt' && CO_TP_FAHRT_ESS.includes(w)) && !(wi && CO_WI_ESS_FREI.includes(w)))).length) return '';
  if (P !== 'ernaehrung' && CO_WU_GEL.test(n)) return '';
  if (P !== 'fahrt' && coKiAny(n, ['kaffee', 'coffee', '*espresso', ...(W63.schlaf || wi ? [] : ['schlaf', '=sleep'])]).length) return ''; /* WI-24: bei wissen Schlaf allgemein frei */
  if (((o.frage != null && coWuRtFrage(o.frage)) || coKiAny(coKiN(t), CO_WU_RT).length) && (coKiAny(n, CO_KI_RT).length || coKiAny(n, CO_WU_RT_KLEIN).length)) return '';
  /* Zahlen: Zahl und Einheit gehören zusammen (LF4); g, ml, mg nur aus Tabelle ER, mg nur bei Natrium; nie km, kcal, bar, psi, mm */
  const oz = coKiOhne(oh, CO_WU_BEGR), zone = P === 'wissen' ? CO_TP_ZONE() : new Set(), num = s => +String(s).replace(',', '.');
  const has = (S1, v) => S1.has(v) || [...S1].some(q => Math.abs(q - v) < 1e-9);
  const erl = new Set([...Z.all, ...(er ? Object.values(CO_TP_ER).flat() : []), ...zone]); if (coWuNach) coWuNach.z.forEach(v => erl.add(v));
  for (const m of oz.matchAll(CO_TP_EH)) {
    const u = m[3].toLowerCase().replace(/\s/g, ''), V = [num(m[1]), ...(m[2] ? [num(m[2])] : [])];
    let S1 = null;
    if (/^(?:%|prozent|percent)$/.test(u)) S1 = new Set([...Z.pct, ...zone]);
    else if (/^(?:°c|°)$/.test(u)) S1 = P === 'fahrt' ? Z.temp : null;
    else if (/^(?:watts?|w)$/.test(u)) S1 = Z.watt;
    else if (/^(?:std\.?|stunden?|hours?|h)$/.test(u)) S1 = new Set([...Z.std, ...(er ? CO_TP_ER.h : [])]);
    else if (/^(?:minuten|minutes?|mins?|min\.?)$/.test(u)) S1 = new Set([...Z.min, ...(er ? CO_TP_ER.min : []), ...(coWuNach ? coWuNach.z : [])]);
    else if (/^(?:bpm|schlägen?|beats)$/.test(u)) S1 = P === 'fahrt' || W63.ruhepuls ? Z.bpm : null;
    else if (u === 'ms') S1 = Z.ms || null; /* F63: Millisekunden nur bei der HRV */
    else if (/^(?:gramm|grams?|g)$/.test(u)) { const nach = oz.slice(m.index + m[0].length, m.index + m[0].length + 40).toLowerCase(); /* paarweise: g je kg oder g je Stunde, sonst keine Menge */
      S1 = !er ? null : /pro_kg/.test(nach) ? new Set(CO_TP_ER.gKg) : /(?:pro|je|per|an|in der|in an|an) (?:stunde|hour)|\/\s?h\b|pro h\b/.test(nach) ? new Set(CO_TP_ER.gH) : null; }
    else if (u === 'ml') S1 = er ? new Set(CO_TP_ER.ml) : null;
    else if (u === 'mg') S1 = er && /natrium|sodium/i.test(t) ? new Set(CO_TP_ER.mg) : null;
    else S1 = null; /* kg, km, kcal, kJ, bar, psi, mm, cm, Liter */
    if (!S1 || V.some(v => !has(S1, v))) return '';
  }
  /* Fachabnahme Auflage 9: bei wissen Ziffern 1 bis 6 nur als Zone („Zone 2“, „Z2“) */
  if (wi && [...oz.matchAll(/(?<![\d:.,])(\d+)(?![\d]|[.,]\d)/g)].some(m => +m[1] >= 1 && +m[1] <= 6 && !/(?:zone|z)\s?$/i.test(oz.slice(0, m.index)))) return '';
  const erlW = wi ? new Set([...coWuErl(WS), ...(coWuNach ? coWuNach.z : [])]) : erl; /* wissen: Zahlwörter nur wie in w4 (Plan-Minuten), nicht die Zonenzahlen */
  if (coKiZahlen(oz).some(x => !has(erl, x)) || Object.keys(CO_KI_ZW).some(w => n.includes(' ' + w + ' ') && !erlW.has(CO_KI_ZW[w])) || coFsHalb(n).some(x => !erl.has(x))) return '';
  if (!coFsZahlwortOk(P === 'verlauf' ? n.replace(/ hälfte | half /g, ' ') : n, erl)) return '';
  if (!coDaSatzZahlen(t, Z, schutz)) return ''; /* F63 (AU-18a): in Sätzen über Schlaf, HRV oder Ruhepuls nur die Zahlen dieses Werts */
  if (o.jung && /pro_kg/.test(n)) return '';
  if (vn.length >= 2 && new RegExp('(?<![\\p{L}])' + coKiRx(vn) + '(?![\\p{L}])', 'iu').test(t)) return '';
  return t;
}
/* Antwort (aktion antwort) mit Paket w5: Kern (grund) und „Ausführlicher“ prüfen, Sicherheitssätze der App anhängen.
   Korrektur C1: Fällt ein Satz im „Ausführlicher“ durch, fällt nur dieser Satz weg; der Ersatztext steht nur, wenn der Kern durchfällt.
   Mehr als 4 Sätze oder mehr als 600 Zeichen zusammen: die hinteren Sätze fallen weg. */
function coW5AntRes(a, o){
  const L = coW5L(), pk = o.w5, x = coW5X.get(pk) || {sicher:[]}, sicher = x.sicher || [], th = a.thema, fwTag = x.fwTag || null;
  const done = r => ({...r, mehr:r.mehr || [], sicher, ...(fwTag ? {fwTag} : {})});
  const base = {ok:false, typ:'antwort', aktion:'antwort', thema:th, zeilen:[], hin:[], ant:a}, ers = () => done({...base, grund:CO_WU_ERSATZ[L], quelle:'ersatz'});
  if (th === 'verpflegung' || (th === 'fitness' && (!o.fit || o.fit.stufe === 'neu' || o.fit.pause))) return done(coWuAntRes(a, o.frage, o.fit, {jung:!!(o.jung || (o.cw && o.cw.jung))}));
  const g = String(a.grund || '').trim(), M0 = coKiSz(String(a.mehr || '').trim());
  if (th === 'ablehnen') { const r = coWuAntRes(a, o.frage, o.fit); return done({...r, mehr:[]}); }
  const Z = coW5Zahlen(pk), opt = {frage:o.frage, pk, Z, jung:coTpJung() || !!(o.jung || (o.cw && o.cw.jung))};
  const prof = CO_W5_THEMEN.includes(th) ? th : null;
  const chk = (s, mehr) => { const r = chk0(s, mehr); return r && coDaText(r, pk) ? r : ''; }; /* F63: AU-21 bis AU-24 in jedem Satz */
  const chk0 = (s, mehr) => {
    if (prof) return coTpText(s, {...opt, prof, mehr});
    const c = coWuText(s, {frage:o.frage, fit:th === 'fitness' ? o.fit : null, wi:th === 'wissen'}); if (c) return c;
    if (th === 'wissen') return coTpText(s, {...opt, prof:'wissen', mehr});
    if (th === 'fitness' && (pk.hist || pk.vergleich || pk.frueher || coDaHat(pk))) return coTpText(s, {...opt, prof:'verlauf', mehr});
    if (th === 'plan' && coDaHat(pk)) return coTpText(s, {...opt, prof:'verlauf', mehr}); /* F63: Fragen zu Werten, Fahrten oder Notizen */
    return '';
  };
  const kern = chk(g, false); if (!kern) return ers();
  const M = []; let n = kern.length;
  for (const s of M0) { if (M.length >= 4 || n + 1 + s.length > 600) break; if (chk(s, true)) { M.push(s); n += 1 + s.length; } }
  return done({...base, grund:th === 'fitness' ? coFsFtpErkl(kern, L) : kern, mehr:M, quelle:'ki', ...(M.length < M0.length ? {mehrWeg:M0.length - M.length} : {})});
}
/* C4: Der Pflichtsatz zum Puls steht nur einmal je Bildschirm: zeigt ihn die Coach-Karte schon (Puls-Hinweis), fehlt er hier */
let coW5HrKarte = false;
/* langer Teil in Absätzen von zwei bis drei Sätzen */
function coW5Abs(m){ const out = []; for (let i = 0; i < m.length;) { const r = m.length - i, n = r === 4 ? 2 : Math.min(3, r); out.push(m.slice(i, i + n).join(' ')); i += n; } return out; }
/* „Ausführlicher“ (aufklappbar, Muster .wsec/.wchev) und die Sicherheitssätze (immer sichtbar, nie im aufgeklappten Teil) */
function coW5MehrUi(r){
  if (!r) return ''; const m = Array.isArray(r.mehr) ? r.mehr.filter(Boolean) : [], s = (Array.isArray(r.sicher) ? r.sicher : []).filter(t => !(coW5HrKarte && (t === CO_VL_TXT.f50.de || t === CO_VL_TXT.f50.en)));
  const mh = m.length ? `<details class="wsec mt-2 text-sm" id="fx-cowumehr"${coW5Auf ? ' open' : ''} ontoggle="coW5Auf=this.open"><summary style="min-height:44px;padding:0;gap:6px;color:var(--coach);font-weight:600"><span>${r.cw ? 'Mehr erfahren' : 'Ausführlicher'}</span><span class="wchev" aria-hidden="true" style="display:flex;color:var(--coach)">${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</span></summary>${coW5Abs(m).map(t => `<p class="mt-2 text-sm" data-noi18n>${esc(cwNb(t))}</p>`).join('')}</details>` : '';
  return mh + s.map(t => `<p class="mt-2 text-xs" style="color:var(--mute)" data-noi18n>${esc(t)}</p>`).join('');
}

/* ---------- Zustimmung: immer über den vollständigen Text (Korrektur D1, C5) ----------
   Drei Wege: Karte auf Heute (coFsKarte), Frage im Feld bei Verlaufs- oder Fahrtfrage und „Einschalten“ unter der Fitness-Antwort
   (Zustand vlFrage), Schalter in den Einstellungen (coVlSetAsk). Jeder zeigt coVlKarteTxt: zwei Sätze und „Nicht dabei“ sichtbar,
   alles Weitere (Empfänger, Felder, Frist, Gedächtnis, Widerruf) unter „Was genau?“. Erst „Zustimmen“ setzt fitOk v:2. */
let coVlSetAsk = false;
/* „Nein danke“ auf der Karte: wer den Steckbrief (v:1) hat, behält ihn; sonst wie bisher abgelehnt */
function coVlNein(){ if (coFitOk()) { S.coach.vlNo = {at:Date.now()}; save(); render(); } else coFsSet(false); }
/* Frage im Feld (einmal, ohne Zustimmung): Verlaufs- oder Fahrtfrage erkannt */
function coVlFragen(txt){ const c = S.coach || {}; if (coVlOk() || c.vlNo || !(coVlArt(txt) || coFwFrage(txt))) return null; return {st:'vlFrage', frage:txt, txt:'', open:true}; }
function coVlJa(){ const q = String((coWuSt && coWuSt.frage) || ''); coFsSet(true); coWuSt = {st:'leer', txt:q, open:true}; if (q) coWuSend(); else render(); }
function coVlOhne(){ const q = String((coWuSt && coWuSt.frage) || ''); S.coach = S.coach || {}; S.coach.vlNo = {at:Date.now()}; save(); coWuSt = {st:'leer', txt:q, open:true}; if (q) coWuSend(); else render(); }
function coVlFrageUi(){
  return coWuBox(`<div id="fx-covlfrage">${coVlKarteTxt('f')}</div><div class="mt-3 flex flex-wrap gap-2">${coWuB('coVlJa()', 'Zustimmen und fragen', true)}${coWuB('coVlOhne()', 'Ohne Verlauf fragen', false)}</div>`);
}
/* Schalter in den Einstellungen: Einschalten öffnet den Text, erst „Zustimmen“ setzt v:2 */
function coVlSetTog(on){ if (on) { coVlSetAsk = true; render(); setTimeout(() => { try { const b = document.getElementById('coVlSetJa'); if (b) b.focus({preventScroll:true}); } catch (e) { elog(e); } }, 0); } else { coVlSetAsk = false; coFsSet(false); } }
function coVlSetJa(){ coVlSetAsk = false; coFsSet(true); }
function coVlSetNein(){ coVlSetAsk = false; render(); }
function coVlSetUi(){
  return `<div class="mt-2 p-3" id="fx-covlset" style="background:var(--coachBox, var(--tint));border:1px solid var(--coachLine)">${coVlKarteTxt('s')}
    <div class="mt-3 flex flex-wrap gap-2"><button id="coVlSetJa" class="btn !w-auto !px-3 text-sm" style="min-height:44px" onclick="coVlSetJa()">Zustimmen</button><button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" onclick="coVlSetNein()">Abbrechen</button></div></div>`;
}
/* Text der Zustimmung (Entwurfsblatt Abschnitt 2, gekürzt; vollständige Liste unter „Was genau?“). k: Kennung der Stelle (eindeutige IDs) */
const CO_VL_FAHRT = 'Zu einer Fahrt der letzten 28 Tage: Tage zurück, geplante Art, Dauer und Obergrenze der Einheit, Dauer, Höhenmeter, gewichtete Leistung und ihr Anteil an der FTP, FTP am Tag, Puls-Mittel und -Maximum mit Anteil an deiner maximalen Herzfrequenz, Puls-Vergleich mit deinen früheren Fahrten, Pulsobergrenze der Einheit und ob sie überschritten wurde, Anstieg des Pulses über die Fahrt, Zeitanteile locker, mittel und hart, Temperatur (Gerät und Tageshöchstwert laut Wetter), Rolle ja oder nein, Trittfrequenz, Anstrengung 1 bis 10, Bewertung der App, Belastung der Vortage, Form als Wort und die von der App geprüften Gründe.';
function coVlKarteTxt(k){
  const id = 'coVlWas' + (k || 'h');
  return `<p class="flex gap-2 text-sm font-semibold"><span aria-hidden="true" style="display:flex;margin-top:2px;color:var(--coach)">${svgI(CO_FS_IC, 18)}</span><span>Neu: Dein Coach vergleicht mit früher.</span></p>
    <p class="mt-1 text-sm">Er beantwortet Fragen wie „Wo stehe ich im Vergleich zum Vorjahr?“ oder „Warum war mein Puls gestern so hoch?“. Dafür schickt die App bei passenden Fragen Monatswerte deines Trainings, die Kennzahlen einer Fahrt mit Puls und bis zu drei frühere Fragen an die KI.</p>
    <p class="mt-1 text-sm"><b>Nicht dabei:</b> Datum, Ort, Strecke, Namen, Ruhepuls, HRV, Schlaf, Befinden, Krankheit, Gewicht.</p>
    <details class="wsec mt-1 text-sm" id="${id}"><summary style="min-height:44px;padding:0;gap:6px;color:var(--coach)"><span style="text-decoration:underline">Was genau?</span><span class="wchev" aria-hidden="true" style="display:flex;color:var(--coach)">${svgI('<path d="M6 9l6 6 6-6"/>', 16)}</span></summary>
      <p class="mt-1 text-xs">Monatswerte der letzten 24 Monate: Stunden, Fahrten, Trainingsbelastung, Fitness-Kurve, FTP, Bestwerte in Watt, VO2max-Schätzung, Pausen und Rennen ohne Namen, dazu ein Vergleich mit dem Vorjahr.</p>
      <p class="mt-1 text-xs">${CO_VL_FAHRT}</p>
      <p class="mt-1 text-xs">Ist ein Geburtsdatum unter 18 Jahren hinterlegt, geht nur das Merkmal „unter 18“ mit, damit der Coach keine Mengen nennt.</p>
      <p class="mt-1 text-xs">Puls und VO2max-Schätzung können Gesundheitsangaben sein. Deshalb gehen sie nur mit deiner ausdrücklichen Zustimmung mit.</p>
      <p class="mt-1 text-xs">Empfänger: die KI Claude (Anthropic, USA) über den Vermittler der App, der nichts speichert. Anthropic löscht Anfragen und Antworten in der Regel nach spätestens 30 Tagen; bei Verdacht auf Missbrauch bis zu 2 Jahre.</p>
      <p class="mt-1 text-xs">Dein Coach-Gedächtnis bleibt im Gerät, höchstens 90 Tage. Du kannst jederzeit widerrufen (Schalter aus) und das Gedächtnis unter Einstellungen → Coach Caden löschen.</p>${RL_LEGAL_ON ? `<p class="mt-1 text-xs"><button class="underline" style="min-height:44px;background:none;border:0;padding:0;color:var(--coach);font:inherit" onclick="lglOpen('ds')">Datenschutz, Abschnitt 8a</button></p>` : ''}</details>
    <p class="mt-1 text-xs" style="color:var(--mute)">Ohne Zustimmung bleibt alles wie bisher.</p>`;
}
/* Einstellungen: Gedächtnis ansehen und löschen (GS4); Korrektur C2: nach dem Löschen „Rückgängig“ (bis zum Verlassen der Seite) */
let coGdUndo = null;
/* Korrektur: „Rückgängig“ des Gedächtnisses und die offene Zustimmung unter dem Schalter gelten nur bis zum Seitenwechsel */
function coVlNavReset(){ coGdUndo = null; coVlSetAsk = false; }
['goPg', 'navGo', 'goBack'].forEach(k => { const f = window[k]; if (typeof f === 'function') window[k] = function(...x){ try { coVlNavReset(); } catch (e) { elog(e); } return f.apply(this, x); }; });
function coGdDel(id){ coGdUndo = coGd(); coGdSet(coGd().filter(e => e.id !== +id)); if (coGdCur === +id) coGdCur = 0; save(); render(); }
function coGdAll(){ coGdUndo = coGd(); coGdSet([]); coGdCur = 0; save(); render(); try { const b = document.getElementById('coGdBack'); if (b) b.focus({preventScroll:true}); } catch (e) { elog(e); } }
function coGdBack(){ if (coGdUndo) coGdSet(coGdUndo); coGdUndo = null; save(); render(); }
function coGdUi(){
  const G = coGd().slice().reverse(), en = lang() === 'en', q = f => en ? `“${f}”` : `„${f}“`;
  const tg = e => { const k = ddiff(e.d, iso(0)); return k === 0 ? 'heute' : k === 1 ? 'gestern' : `vor ${k} Tagen`; };
  const li = G.map(e => `<li class="flex items-center gap-2" style="border-top:1px solid var(--line)"><span class="min-w-0 flex-1 py-2 text-sm"><span data-noi18n>${esc(q(e.f))}</span> <span class="text-xs" style="color:var(--mute)">${tg(e)}</span></span><button style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;background:none;border:0;color:var(--mute)" aria-label="${esc((en ? 'Delete entry: ' : 'Eintrag löschen: ') + q(e.f))}" data-noi18n onclick="coGdDel(${+e.id})">${icX()}</button></li>`).join('');
  const back = coGdUndo ? `<div class="mt-2 flex flex-wrap items-center gap-2" role="status"><span class="min-w-0 flex-1 text-sm">Gelöscht.</span><button id="coGdBack" class="ghost !w-auto !px-3 text-sm" style="min-height:44px" onclick="coGdBack()">Rückgängig</button></div>` : '';
  return `<div class="mt-3" id="fx-cogd"><p class="font-semibold">Coach-Gedächtnis</p>${infoK('Was merkt sich der Coach?', 'Im Gerät merkt sich der Coach bis zu 10 frühere Fragen für höchstens 90 Tage, ohne Gesundheitsthemen und ohne seine Antworten. Bis zu drei passende gehen mit „Fitness und Verlauf einordnen lassen“ mit.')}
    ${G.length ? `<ul class="mt-2" style="list-style:none;padding:0">${li}</ul><button id="coGdAll" class="ghost mt-2 text-sm" style="min-height:44px" onclick="coGdAll()">Coach-Gedächtnis löschen</button>` : '<p class="mt-1 text-sm">Noch nichts gespeichert.</p>'}${back}</div>`;
}
/* Hinweis „Wusstest du schon?“: mit Zustimmung direkt ins Feld „Frag den Coach“, sonst zum Schalter */
function dykCoVl(){ if (coVlOk() && coWuOn()) return dykCoWu(); dykSet('settings', 'cofit'); }
DYK_FN.dykCoVl = () => dykCoVl();
