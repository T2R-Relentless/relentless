/* ---------- F90 „Passt der Plan noch?“: Abgleich von Plan und tatsächlichem Training ----------
   Nach jeder Fahrt, nach jedem Ausfall und beim Wochenwechsel prüft die App, ob der Plan noch passt (Fachregeln P-1 bis P-30).
   Ergebnis ist immer eines von dreien: passt, beobachten, Vorschlag. Diese Datei hält Schwellen, Speicher und (ab Teil B) die Rechnung;
   die Anzeige steht in 46d-plan-abgleich-ansicht.js und liest nur den gespeicherten Stand, gerechnet wird nie in render().
   Die Dateien stehen bewusst vor 49-start.js: Dort läuft das erste render() beim Laden, Konstanten aus später geladenen Dateien
   wären dann noch nicht angelegt (im Bauweg hießen sie 50 und 50a).

   Speicher S.p.pp (optional, wandert mit dem Plan und der Sicherungsdatei; fehlt er, sieht die App aus wie vorher):
     sig  Text   Kennung des Datenstands, für den zuletzt gerechnet wurde (ohne Anführungszeichen, secTxt-fest)
     wk   Zahl   Planwoche der letzten Prüfung (Wochenwechsel: pp.wk !== S.wk)
     u    Urteil {d, an, st, gr, pw, ti, dm, pm, zp, bp, fa, sk:[erledigt, fällig], typ, j, nk}
            d   Tag der Prüfung (JJJJ-MM-TT)            an  Anlass: 'fahrt' | 'ausfall' | 'start' | 'woche'
            st  'passt' | 'beob' | 'vor' | 'aus' (Zeile zu einem Ausfall) | 'ausn' (Ausnahme, kein Urteil) | 'daten' (zu wenig Daten)
            gr  Grund, siehe PP_GR                       pw, ti  Planwoche und Tag (0 = Montag) der auslösenden Fahrt
            dm, pm  gefahrene und fällige Minuten seit Montag (P-3), zp  Erfüllung Zeit in %, bp  Erfüllung Belastung in %
            fa  Fitness-Anstieg über 7 Tage              typ  Art der betroffenen Einheit ('vo2' …), j  ihr Tag (0 = Montag)
            nk  1 = nur Text, kein Knopf (P-25)
     v    Vorschlag {d, bis, art, st, j, typ, statt, von, auf, n, wl:[{pw, von, auf}], bw, ziel, zd, at}   (höchstens einer, P-24)
            art 'entl' (nächste harte Einheit locker) | 'ersatz' (verpasste Schlüsseleinheit ersetzt eine harte der Folgewoche)
                | 'woche' (Folgewoche auf Ist-Niveau) | 'block' (Folgewochen anpassen) | 'ftp' (FTP prüfen) | 'plus' (+10 % Umfang)
            st  'offen' | 'ja' | 'nein' | 'zurueck' | 'alt' (verfallen)
            d   Tag des Vorschlags, bis  letzter Tag der Gültigkeit, zd  Tag des Zurücknehmens, at  Zeit der Annahme
            j   Tag der betroffenen Einheit, typ/statt  neue und ersetzte Art, von/auf  Minuten bisher und neu
            n   Zahl der Wochen, wl  Wochen mit Minuten bisher und neu, bw  Woche der zugehörigen Blockbilanz, ziel  1 = „Ziel prüfen“
     w    Wochenstände {[Planwoche]: {pw, von, bis, dm, pm, dt, pt, sk:[erledigt, geplant], gu, ausn, amp, az:[erste, letzte Woche], zp}}
            gu  1 = gültige Woche (P-17, P-29), ausn  Grund einer Ausnahmewoche, dt/pt  Belastung Ist und Soll
            amp Wochenampel 'plan' | 'beob' | 'ab' ('' = keine, P-29/P-30), az  Zeitraum der Ampel, zp  Belastung Ist ÷ Soll in %
     b    Blockbilanzen {[Planwoche der Erholungswoche]: {pw, d, von, bis, erg, tr, z:{z1 … z6:{n, a, b, r}}}}
            erg 'plan' | 'hinter' | 'voraus' | 'beob' | 'daten'      tr  Fitness-Trend 'steigt' | 'stabil' | 'faellt' (P-16)
            z   Zeichen Z1–Z6 (P-17, P-18): n  Wert, a/b  Zähler und Nenner, r  Richtung −1 hinter, 0 im Plan, 1 voraus; fehlt r, entfällt das Zeichen
     aus  Liste angewandter Änderungen für „Zurücknehmen“ [{art, vat (Zeit der Annahme), pw, i, vor (Einheit vorher), sn (Kennung danach)}]
     Teil B, zusätzlich: am/amv  zuletzt gemeldeter Ausfall der laufenden Woche bzw. der Vorwoche („Woche-Tag“), en  abgelehnte Entlastung („Woche-Tag“),
            bw/cw  Woche, in der Ersatz (P-8) bzw. „mehrere Ausfälle“ (P-12) schon geprüft und angeboten wurden
       u  zusätzlich: am (nur während der Rechnung)
       v  zusätzlich: pw  Woche, für die der Vorschlag gilt, sb/sn  Kennung der Einheit vor und nach der Änderung (aeSig, Zahl),
            ps  paSig der ersetzten Einheit (Ersatz, P-11), neu  Einheit, die eingesetzt wird (Ersatz), ai  Tag des Ausfalls in der Vorwoche, zm  Zielminuten (P-14), tw  Woche des eingeplanten Fitness-Checks
       w  zusätzlich: ad  Ausnahmetage, nf  Tage mit Fahrt, ak  ausgefallene Schlüsseleinheiten [[Tag, Art]], wh  1 = aus dem Wochenrückblick nachgetragen
       b  zusätzlich: hin  'ovl' (Verweis auf die Überlastungskarte, P-23) | 'mued' (ein Ermüdungszeichen: beobachten), vg  1 = Vorschlag dazu schon gemacht
     Teil C (Stufe 3): Änderungen kommender Wochen liegen als S.ov[w].ops mit src:'pp' (op 'len' bei gleicher Art, sonst 'set'; vat = Zeit der Annahme,
            vn = Name der Einheit vorher), die laufende Woche wird direkt in S.plan geändert (aus). Geänderte Einheiten tragen ppK (gekürzt) bzw.
            ppP (verlängert, +10 %), ppVon (Minuten vorher) und ppO (Einheit vorher): Für Wochenbilanz und „Auswirkungen“ sind sie das neue Soll (ppOhne).
       v  zusätzlich: fw  Folgewoche, wenn „mehrere Ausfälle“ erst die nächste Woche kürzt (P-14), ag  beim Annehmen entfernte Ausgleichs-Änderungen
            [{pw, k, o}] (P-26; „Zurücknehmen“ stellt sie wieder her)
     Korrekturrunde 1: u.hl  1 = über 120 % Belastung in Tapering, Eventwoche, Regeneration (nur Text, P-30), u.pz  1 = nach angenommenem „+10 %“
            Verweis auf „Zurücknehmen“; v.lk  1 = Entlastung „locker in Zone 2“ (über 135 % Belastung, nur sst/thr/vo2), v.gz  Grenze, die das Ziel der
            Woche bestimmt ('u60' 60 % des Plans, 'mit' Deckel aus dem Mittel, '' Ist × 1,10), v.ist  Ist-Niveau in Minuten
   Schlüsselnamen meiden die Zahlen- und ID-Felder aus 33-sicherheit.js (id, hi, lo, min, rest, at nur als Zahl). ---------- */
const PP_K = {
  /* P-2 Erledigt und Ausfall */
  erlAnt:.75,            /* Fahrt mit mindestens 75 % der Solldauer gilt als erledigt (Grenze aus exeEval) */
  pauseTage:7,           /* Pause ab 7 Tagen ist kein Ausfall */
  /* P-4 Unter-Schwellen erst ab 120 fälligen Sollminuten oder am Wochenende */
  faelligMin:120,
  /* P-5 Urteil nach Fahrt oder Ausfall */
  passtVon:.85, passtBis:1.15,   /* 85–115 %: passt */
  beobVon:.70,                   /* 70–85 %: beobachten */
  lastHoch:1.20,                 /* über 120 % Belastung: Entlastungsvorschlag; 115–120 %: beobachten */
  ueberAnt:.10, ueberPkt:30,     /* Mindestsoll für 115 % und 120 %: mindestens 120 fällige Sollminuten (faelligMin) und ein Überschuss von mindestens 10 % der geplanten Wochenbelastung und mindestens 30 Punkten */
  lockerAb:1.35,                 /* Stärke der Entlastung: bis 135 % Belastung mild (weniger Intervalle bzw. ein Viertel kürzer), darüber locker in Zone 2 */
  fitAnst:7, fitAnstVorsicht:5,  /* Fitness-Anstieg über 7 Tage; +5 bei rdMinShould(p) === 2 */
  entlStd:48, entlTage:2,        /* nächste harte Einheit innerhalb 48 Stunden: heute, morgen, übermorgen */
  /* P-8 Rangfolge der Schlüsseleinheiten über die Wochengrenze */
  rangAufbau:['vo2', 'thr', 'sst'], rangBasis:['sst', 'thr', 'vo2'],
  /* P-10 kein Ersatz-Vorschlag */
  ersatzEvWochen:2,      /* letzte 2 Wochen vor dem A-Event (dazu die Eventwoche selbst) */
  ersatzOvl:2,           /* ab 2 Überlastungszeichen (ovlSignals) */
  ersatzAbstStd:48,      /* weniger als 48 Stunden zur nächsten harten Einheit */
  /* P-12 Auslöser für mehrere Ausfälle */
  mehrAusf:2, mehrTage:14,       /* 2 ausgefallene Schlüsseleinheiten in 14 Tagen */
  mehrZeit:.70, mehrWochen:2,    /* oder unter 70 % Zeit in beiden letzten vollen Wochen */
  /* P-13 Ist-Niveau: letzte volle Woche mit Fahrt, höchstens 3 Wochen zurück */
  istWochen:3,
  /* P-14 Ziel der Folgewoche = min(Plan; max(Ist × 1,10; 0,6 × Plan)), nie über 1,3 × Mittel der letzten 4 Wochen */
  istPlus:1.10, planUnten:.60, mittelMax:1.3, mittelWochen:4,
  /* P-15 Kürzen */
  baseMin:45, longMin:90, longAnt:.60,   /* Grundlage bis 45 Min., Long Ride bis 90 Min. oder 60 % */
  eineHart:.75,                          /* Ziel unter 75 % des Plans: nur die vorrangige harte Einheit bleibt */
  raster:15,                             /* Minuten-Raster der Einheiten */
  /* P-16 Fitness-Trend: ±2 in 28 Tagen */
  trend:2, trendTage:28,
  /* P-17 Hauptzeichen über die letzten 4 vollen Planwochen, mindestens 3 gültige */
  zWochen:4, zGueltig:3,
  z1Unten:.85, z1Oben:1.15,      /* Z1 Ist-Belastung ÷ Soll */
  z2Unten:.75,                   /* Z2 erledigte ÷ geplante Schlüsseleinheiten */
  z3Min:3, z3Unter:2, z3Teil:3,  /* Z3 mindestens 3 bewertete harte Einheiten; hinter erst ab 2 und mindestens einem Drittel unter Ziel */
  z4Plus:3, z4Minus:-5,          /* Z4 FTP aus Fahrten in % */
  /* P-18 Nebenzeichen. Die Regeln nennen keine Schwellen; übernommen sind die vorhandenen Grenzen der App (19a: „kaum verändert“ unter 5 %, Hinweis ab 10 % Entkopplung) */
  z5:5, z6:10,
  /* P-19 Ergebnis nur bei mindestens 2 gleichgerichteten Zeichen */
  zGleich:2,
  /* P-21 Folgewochen anpassen */
  blockWochen:3,                 /* höchstens 3 Belastungswochen */
  blockUnten:.60, blockOben:1,   /* Woche 1 begrenzt auf 60–100 % des Plans */
  steig:1.08, steigVorsicht:1.05,/* je Woche × 1,08, bei rdMinShould === 2 × 1,05 */
  erholAnt:.65,                  /* Erholungswoche höchstens 65 % der letzten angepassten Woche */
  vorEventWochen:3,              /* die 3 Wochen vor dem A-Event bleiben */
  zielWochen:8,                  /* unter 8 Wochen bis zum Rennen: Verweis „Ziel prüfen“ */
  /* P-23 Voraus */
  ftpAltWochen:4, checkFreiWochen:2,     /* FTP mindestens 4 Wochen alt, kein Fitness-Check in 2 Wochen */
  plusAnt:1.10, plusZ2:.90, plusFit:5,   /* +10 % Umfang nur bei Z2 ab 90 % und Fitness-Anstieg höchstens +5 */
  /* P-24 höchstens ein Vorschlag pro Tag, in dieser Rangfolge */
  proTag:1, rang:['entl', 'woche', 'block', 'ersatz', 'ftp', 'plus'],
  /* P-29 zu wenig Daten */
  datenTage:28, datenWochen:3, startWochen:2,
  /* Speichergrenzen */
  maxW:12, maxB:6, maxAus:40
};
/* Erlaubte Werte, damit Altdaten und beschädigte Sicherungen nie zu einer falschen Anzeige führen */
const PP_ST = ['passt', 'beob', 'vor', 'aus', 'ausn', 'daten'], PP_ART = ['entl', 'ersatz', 'woche', 'block', 'ftp', 'plus'], PP_VST = ['offen', 'ja', 'nein', 'zurueck', 'alt'];
const PP_AMP = ['plan', 'beob', 'ab'], PP_ERG = ['plan', 'hinter', 'voraus', 'beob', 'daten'];
const ppObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
/* Schwelle aus PP_K als ganze Prozentzahl (1,15 × 100 ergäbe sonst 114,99999999999999: genau 115 % gälte als „darüber“) */
const ppPz = f => Math.round(f * 100);
/* Vorschlag mit allen Pflichtfeldern seiner Art? Beschädigte Vorschläge (Tag außerhalb 0–6, ohne Ablauf) werden verworfen und nie gezeigt. */
function ppVOk(v){
  if (!ppObj(v) || !PP_ART.includes(v.art) || !PP_VST.includes(v.st) || typeof v.d !== 'string' || typeof v.bis !== 'string') return false;
  if (v.st !== 'offen' && v.st !== 'ja') return true; /* erledigte Vorschläge zeigen keinen Knopf mehr */
  if (v.art === 'entl' || v.art === 'ersatz') { if (!(Number.isInteger(v.j) && v.j >= 0 && v.j <= 6) || typeof v.typ !== 'string') return false; }
  if (v.art === 'ersatz' && v.st === 'offen' && !(ppObj(v.neu) && v.neu.m > 0)) return false;
  if (v.art === 'woche' && !(v.von > 0 && v.auf > 0)) return false;
  if (v.art === 'block' && !(Array.isArray(v.wl) && v.wl.length && v.wl.every(x => ppObj(x) && x.pw > 0))) return false;
  if (v.art === 'plus' && !(Array.isArray(v.wl) ? v.wl.length && v.wl.every(x => ppObj(x) && x.pw > 0) : v.von > 0 && v.auf > 0)) return false;
  return true;
}
/* Speicher lesen. Ohne Parameter wird nichts angelegt und nichts verändert (für render): null, wenn es keinen Stand gibt.
   ppSt(true) legt den Stand an, bringt alte Formen in Ordnung und begrenzt die Listen (nur beim Schreiben aufrufen). */
function ppSt(neu){
  const p = S && S.p; if (!p) return null;
  if (!ppObj(p.pp)) { if (!neu) return null; p.pp = {}; }
  const q = p.pp; if (!neu) return q;
  if (typeof q.sig !== 'string') q.sig = '';
  if (!(q.wk > 0)) q.wk = 0;
  if (!ppObj(q.u) || !PP_ST.includes(q.u.st)) q.u = null;
  if (!ppVOk(q.v)) q.v = null;
  ['w', 'b'].forEach(k => {
    if (!ppObj(q[k])) q[k] = {};
    const max = k === 'w' ? PP_K.maxW : PP_K.maxB, ks = Object.keys(q[k]).filter(x => ppObj(q[k][x]) && +x > 0).sort((a, b) => a - b), out = {};
    ks.slice(-max).forEach(x => { out[x] = q[k][x]; }); q[k] = out;
  });
  if (!Array.isArray(q.aus)) q.aus = [];
  if (q.aus.length > PP_K.maxAus) q.aus = q.aus.slice(-PP_K.maxAus);
  return q;
}
/* Gültiges Urteil, gültiger Vorschlag, Wochenstand, Blockbilanz aus dem Speicher (nur lesen) */
function ppU(){ const q = ppSt(), u = q && q.u; return ppObj(u) && PP_ST.includes(u.st) ? u : null; }
function ppV(){ const q = ppSt(), v = q && q.v; return ppVOk(v) ? v : null; }
function ppW(w){ const q = ppSt(), r = q && ppObj(q.w) ? q.w[w] : null; return ppObj(r) ? r : null; }
function ppB(w){
  const q = ppSt(); if (!q || !ppObj(q.b)) return null;
  const k = w != null ? w : Object.keys(q.b).filter(x => ppObj(q.b[x]) && +x > 0).sort((a, b) => a - b).pop(), r = k != null ? q.b[k] : null;
  return ppObj(r) && PP_ERG.includes(r.erg) ? r : null;
}

/* ---------- Teil B: Rechnung (Stufe 1 und 2). Alles hier läuft über ppRun, nie in render(). ---------- */
const ppSum = L => (L || []).reduce((a, x) => a + (x && x.m > 0 && x.t !== 'rest' ? x.m : 0), 0);
/* P-1: Schlüsseleinheit (sst, thr, vo2, long, race, test) */
const ppSchl = x => !!x && x.m > 0 && (paHard(x) || x.t === 'test');
const ppPhaseVon = w => { try { return phases(S.p).find(z => w >= z.from && w <= z.to) || null; } catch (e) { elog(e); return null; } };
const ppRecW = (p, w) => { try { return !!(recWk(p, w) || (p.recW || []).includes(w) || ((p.wh || {})[w] || {}).rec); } catch (e) { elog(e); return false; } };
/* P-29: Die angebrochene Startwoche zählt nicht (wie psAusfall) */
const ppErstW = p => p.startDate && p.startDate > p.start ? 2 : 1;
/* Formkurve und Tagesbelastung je Lauf höchstens einmal rechnen */
function ppCtx(){
  const X = {};
  return {get D(){ if (!X.D) { try { X.D = vzDaily() || {}; } catch (e) { elog(e); X.D = {}; } } return X.D; },
    get R(){ if (X.R === undefined) { try { X.R = vzRows(); } catch (e) { elog(e); X.R = null; } } return X.R; }};
}
/* Fitness heute gegen vor n Tagen (tatsächliche Kurve, P-16: nur als Anstieg bzw. Trend) */
function ppFitDiff(X, n){ const R = X.R; if (!R || !Array.isArray(R.rows)) return null; const a = R.rows.find(r => r.day === iso(0)), b = R.rows.find(r => r.day === iso(-n)); return a && b ? a.ctl - b.ctl : null; }
/* Fahrten eines Tages, jede einmal (wie hsTagIst) */
function ppFahrtenTag(day){
  const ids = new Set(), gids = new Set(), out = [];
  [...(S.man || []), ...(S.hist || []), ...(S.arch || []).filter(r => r && r.imp)].forEach(r => {
    if (!r || (r.id && ids.has(r.id)) || (r.gid && gids.has(String(r.gid)))) return; if (r.id) ids.add(r.id); if (r.gid) gids.add(String(r.gid));
    if ((r.day || r.d || (r.ts || '').slice(0, 10)) === day && +r.sec > 0) out.push(r); });
  return out;
}
/* P-2: Minuten, die eine Einheit erfüllen können. Pendelfahrten und Zusatzfahrten (zugeordnet, aber ohne Einheit) zählen nicht. */
function ppErlMin(day){
  const m = (S.p && S.p.mf) || {}, R = m.r || {}, G = m.g || {};
  return ppFahrtenTag(day).reduce((a, r) => { let z = R[r.id]; try { const g = mfGid(r.id); if (g && G[g]) z = G[g]; if (zwfIst(r.id) && (S.p.extra || {})[g || r.id]) return a; /* F95 */ } catch (e) { elog(e); } return z && (z.role === 'commute' || !z.sid) ? a : a + r.sec / 60; }, 0);
}
/* P-2: Ausnahmetag (krank, Urlaub, gesperrt) */
function ppAusnTag(c, w, i){
  if (!c) return '';
  if (SICK_LV.includes(c.feel) || c.sickC) return 'krank';
  try { if (c.vac || vacDay(S.p, w, i)) return 'urlaub'; } catch (e) { elog(e); }
  if (c.blocked || (w === S.wk && (S.blocked || {})[i])) return 'gesperrt';
  return '';
}
/* P-5 Nr. 1, P-30: Ausnahmewoche (Tapering, Regeneration nach dem Event, Eventwoche, Wiedereinstieg) */
function ppAusnWoche(w, plan){
  try {
    const P = ppPhaseVon(w) || {};
    if (P.key === 'taper') return 'taper';
    if (P.rec && P.name === 'Regeneration') return 'regen';
    if ((plan || []).some(x => x && x.m > 0 && ((x.t === 'race' && !x.zw) || /^(Eventtag|A-Event|Deine Zieltour)/.test(x.n || '')))) return 'event'; /* F91: Ein Zwift-Rennen (C, ersetzt eine harte Einheit) macht die Woche nicht zur Eventwoche */
    if (reentOf(S.p, w)) return 'einstieg';
  } catch (e) { elog(e); }
  return '';
}
/* P-5 Nr. 1: Ausnahme heute. Reihenfolge: Pause ab 7 Tagen, Krankheit (Meldung heute oder an den zwei Tagen davor, Schontage), Urlaub, Woche */
function ppAusnJetzt(){
  const p = S.p, h = iso(0);
  try { if (gapInfo()) return 'pause'; } catch (e) { elog(e); }
  try { if (sickReps().some(r => r && r.d <= h && r.d >= iso(-2))) return 'krank'; const c = p.sickNext; if (c && c.w === S.wk && c.lv !== 'heavy' && (c.d || []).some(i => i >= todayIdx())) return 'krank'; } catch (e) { elog(e); }
  try { if (vacOn(p, h)) return 'urlaub'; } catch (e) { elog(e); }
  return ppAusnWoche(S.wk, S.plan);
}
/* Tage einer Planwoche: x Einheit im Ursprungsstand (pOrig; eine mit Zustimmung gekürzte Einheit ist das neue Soll), m Sollminuten,
   gm gefahrene Minuten (alle Fahrten des Tages, sonst bei Haken die geplanten), ld Belastung (vzDaily: Leistung, sonst Puls, sonst Empfinden; P-28),
   erl erledigt (P-2), ausn Ausnahmetag, schl Schlüsseleinheit, fahrt Fahrt vorhanden */
function ppTage(plan, done, w, X){
  done = done || {}; const er = zwfErsetzt(w, plan, done); /* F95: ausgefallen, aber durch ein Rennen ersetzt */
  return [0, 1, 2, 3, 4, 5, 6].map(i => {
    const c = (plan && plan[i]) || null, x = c && c.ppK ? c : pOrig(plan, i), m = x && x.m > 0 && x.t !== 'rest' ? x.m : 0, day = wkDay(w, i);
    let a = null; try { a = hsTagIst(i, w); } catch (e) { elog(e); }
    const fm = a && a.sec > 0 ? Math.round(a.sec / 60) : 0, dn = !!done[i], gm = fm || (dn ? (c && c.m > 0 ? c.m : m) : 0);
    let ld = X.D[day] > 0 ? X.D[day] : 0; if (!ld && dn && !fm) { try { ld = tss(c && c.m > 0 ? c : x); } catch (e) { elog(e); } }
    return {i, day, c, x, m, gm, ld, dn, ausn:ppAusnTag(c, w, i), erl:m > 0 && (dn || er[i] != null || ppErlMin(day) >= m * PP_K.erlAnt), schl:m > 0 && ppSchl(x), fahrt:fm > 0};
  });
}
/* P-29: Tage seit der ersten Fahrt im Plan */
function ppDatenTage(X){
  const p = S.p, s = p.startDate && p.startDate > p.start ? p.startDate : p.start, h = iso(0), L = Object.keys(X.D).filter(d => d >= s && d <= h && X.D[d] > 0).sort();
  return L.length ? ddiff(L[0], h) + 1 : 0;
}
/* Kennzahlen der laufenden Woche (P-2 bis P-4). Fällig sind die Tage bis gestern, der heutige erst mit Fahrt oder Haken. */
function ppKenn(X){
  const p = S.p, t = wkTag(), T = ppTage(S.plan, S.done, S.wk, X), bis = T[t].fahrt || T[t].dn ? t : t - 1, aus = [];
  let dm = 0, pm = 0, dt = 0, pt = 0, wt = 0, se = 0, sf = 0, ti = null;
  T.forEach(d => {
    if (d.m && !d.ausn) { try { wt += tss(d.x); } catch (e) { elog(e); } } /* geplante Belastung der ganzen Woche (Mindestsoll für 115 % und 120 %) */
    if (d.i <= t) { dm += d.gm; dt += d.ld; if (d.fahrt || (p.exe || {})[S.wk + '-' + d.i]) ti = d.i; }
    if (d.i > bis || d.ausn || !d.m) return;
    pm += d.m; try { pt += tss(d.x); } catch (e) { elog(e); }
    if (d.schl) { sf++; if (d.erl) se++; }
    if (d.i < t && !d.erl) aus.push({i:d.i, typ:d.x.t, schl:d.schl});
  });
  const under = T.some(d => d.i <= t && d.x && HARD.includes(d.x.t) && ((p.exe || {})[S.wk + '-' + d.i] || {}).verdict === 'under');
  return {t, T, dm, pm, dt, pt, wt, zp:pm > 0 ? dm / pm * 100 : null, bp:pt > 0 ? dt / pt * 100 : null, sk:[se, sf], aus, under, ti, fa:ppFitDiff(X, 7), tage:ppDatenTage(X)};
}
/* P-5 Nr. 3: nächste harte Einheit innerhalb 48 Stunden (heute, morgen, übermorgen; Long Ride zählt hier mit, Prüffall 2).
   {j, typ, sb, lk (1 = locker in Zone 2)} | {f42:1} (F42 hat schon entlastet, P-25) | null (keine oder nicht entlastbar: nur beobachten) */
function ppEntlKand(k, q, lk){
  const t = k.t;
  try { const L = S.ae && Array.isArray(S.ae.L) ? S.ae.L : []; if (L.some(e => e && e.st === 'on' && e.w === S.wk && (e.pid || null) === (S.pid || null) && (e.i === t || e.i === t + 1) && e.d >= iso(-1))) return {f42:1}; } catch (e) { elog(e); }
  for (let j = t; j <= Math.min(6, t + PP_K.entlTage); j++) {
    const x = S.plan[j]; if (!x || !paHard(x) || x.t === 'race' || mvLocked(x) || S.done[j] || k.T[j].fahrt) continue;
    if (x.aeSrc) return {f42:1};
    const lo = !!lk && HARD.includes(x.t); /* über 135 %: harte Einheit locker in Zone 2; der Long Ride wird immer nur kürzer */
    if (x.adapted || q.en === S.wk + '-' + j || (!lo && !exeSoftOf(x))) return null;
    return {j, typ:x.t, sb:aeSig(x), ...(lo ? {lk:1} : {})};
  }
  return null;
}
/* Urteil nach Fahrt oder Ausfall (P-5, erste zutreffende Zeile gewinnt). {u, kand, wenig (zu wenig Daten, P-29)} */
function ppUrteil(k, q, anlass){
  const p = S.p, K = PP_K, r0 = v => Math.round(v);
  const u = {d:iso(0), an:anlass === 'fahrt' && k.ti != null ? 'fahrt' : 'start', st:'passt', gr:'passt', pw:S.wk, ti:k.ti != null ? k.ti : k.t, dm:r0(k.dm), pm:r0(k.pm), sk:k.sk.slice()};
  if (k.zp != null) u.zp = r0(k.zp); if (k.bp != null) u.bp = r0(k.bp); if (k.fa != null) u.fa = Math.round(k.fa * 10) / 10;
  /* 1. Ausnahme: kein Urteil, eine erklärende Zeile */
  /* Mindestsoll für 115 % und 120 %: mindestens 120 fällige Sollminuten und ein Überschuss von mindestens 10 % der geplanten Wochenbelastung und 30 Punkten.
     Sonst ergäbe eine kurze Zusatzfahrt am Wochenanfang schon einen Entlastungsvorschlag. */
  const ue = (k.dt || 0) - (k.pt || 0), ueOk = k.bp != null && k.pm >= K.faelligMin && ue >= K.ueberAnt * (k.wt || 0) && ue >= K.ueberPkt;
  const last = ueOk && k.bp > ppPz(K.lastHoch);
  /* P-30: in Tapering, Eventwoche und Regeneration bei über 120 % nur Text (hl), nie ein Vorschlag */
  const ausn = ppAusnJetzt(); if (ausn) { u.st = 'ausn'; u.gr = ausn; if (last && ['taper', 'event', 'regen'].includes(ausn)) u.hl = 1; return {u}; }
  /* 2. zu wenig Daten (P-29); die Entlastung bei zu viel Belastung bleibt möglich, der Fitness-Anstieg braucht die 28 Tage */
  const wenig = k.tage < K.datenTage || S.wk < ppErstW(p), lim = rdMinShould(p) === 2 ? K.fitAnstVorsicht : K.fitAnst;
  /* 3. Belastung über 120 % oder Fitness-Anstieg über +7 (+5) */
  const fit = !wenig && k.fa != null && k.fa > lim;
  if (last || fit) {
    u.gr = last ? 'last' : 'fit'; const e = ppEntlKand(k, q, last && k.bp > ppPz(K.lockerAb));
    if (e && e.f42) { u.st = 'beob'; u.gr = 'f42'; u.nk = 1; return {u, wenig}; }
    u.st = e ? 'vor' : 'beob'; if (e) { u.typ = e.typ; u.j = e.j; }
    return {u, wenig, kand:e ? {art:'entl', j:e.j, typ:e.typ, bis:wkDay(S.wk, e.j), pw:S.wk, sb:e.sb, ...(e.lk ? {lk:1} : {})} : null};
  }
  if (wenig) { u.st = 'daten'; u.gr = 'daten'; return {u, wenig}; }
  /* 4. Ausfall, der noch nicht gemeldet ist: lockere Einheit und Long Ride entfallen (P-6), sonst Schlüsseleinheit */
  const neu = k.aus.length ? k.aus[k.aus.length - 1] : null;
  if (neu && q.am !== S.wk + '-' + neu.i) { u.an = 'ausfall'; u.st = 'aus'; u.ti = neu.i; u.typ = neu.typ; u.gr = !neu.schl ? 'locker' : neu.typ === 'long' ? 'long' : 'schl'; u.am = S.wk + '-' + neu.i; return {u}; }
  /* 5. beobachten, 6. passt. Unter-Schwellen erst ab 120 fälligen Minuten oder am Wochenende (P-4) */
  const unterOk = k.pm >= K.faelligMin || k.t >= 5, z = k.zp, b = k.bp;
  if (z != null && unterOk && z < ppPz(K.beobVon)) { u.st = 'beob'; u.gr = 'zeit2'; }
  else if (z != null && unterOk && z < ppPz(K.passtVon)) { u.st = 'beob'; u.gr = 'zeit'; }
  else if (ueOk && b > ppPz(K.passtBis)) { u.st = 'beob'; u.gr = 'mehr'; }
  else if (k.under) { u.st = 'beob'; u.gr = 'unter'; }
  else if (k.sk[0] < k.sk[1]) { u.st = 'beob'; u.gr = 'schl'; }
  return {u};
}

/* ---------- Wochenstand, Wochenampel, Blockbilanz (P-16 bis P-20, P-23) ---------- */
function ppWocheStand(w, plan, done, X){
  const p = S.p, T = ppTage(plan, done, w, X), r = {pw:w, von:wkDay(w, 0), bis:wkDay(w, 6), dm:0, pm:0, dt:0, pt:0, sk:[0, 0], gu:0, ausn:'', ad:0, nf:0, ak:[]};
  T.forEach(d => {
    r.dm += d.gm; r.dt += d.ld; if (d.fahrt) r.nf++;
    if (d.ausn) { r.ad++; return; } if (!d.m) return;
    r.pm += d.m; try { r.pt += tss(d.x); } catch (e) { elog(e); }
    if (d.schl) { r.sk[1]++; if (d.erl) r.sk[0]++; else r.ak.push([d.i, d.x.t]); }
  });
  r.dm = Math.round(r.dm); r.dt = Math.round(r.dt); r.pt = Math.round(r.pt);
  r.ausn = ppAusnWoche(w, plan) || (T.some(d => d.ausn === 'krank') ? 'krank' : T.some(d => d.ausn === 'urlaub') ? 'urlaub' : '');
  r.gu = !r.ausn && w >= ppErstW(p) ? 1 : 0;
  return r;
}
/* Ältere Woche ohne eigenen Stand: aus dem Wochenrückblick (p.wh) nachtragen; Schlüsseleinheiten sind dort nicht bekannt */
function ppWhStand(w){
  const p = S.p, r = (p.wh || {})[w]; if (!ppObj(r)) return null;
  const ausn = ppAusnWoche(w, null) || (r.sick > 0 ? 'krank' : '');
  return {pw:w, von:wkDay(w, 0), bis:wkDay(w, 6), dm:Math.round(+(r.ak ? r.ak.dm : r.dm) || 0), pm:Math.round(+r.pm || 0), dt:Math.round(+r.dt || 0), pt:Math.round(+r.pt || 0), sk:[0, 0], gu:!ausn && w >= ppErstW(p) ? 1 : 0, ausn, ad:+r.sick || 0, nf:r.nd > 0 ? 1 : 0, ak:[], wh:1};
}
/* Woche ohne Wochenrückblick (App nicht geöffnet): nur mit Fahrt bekannt, sonst unbekannt und nicht 0 % (P-29) */
function ppOhneStand(w, X){
  try { let n = 0; for (let i = 0; i < 7; i++) if (ppFahrtenTag(wkDay(w, i)).length) n++; if (!n) return null; return ppWocheStand(w, genWeek(S.p, w), {}, X); } catch (e) { elog(e); return null; }
}
/* P-19: Ergebnis nur bei mindestens 2 gleichgerichteten Zeichen, davon ein Hauptzeichen (Z1–Z4), ohne widersprechendes Hauptzeichen */
function ppErgebnis(z){
  const H = ['z1', 'z2', 'z3', 'z4'], A = [...H, 'z5', 'z6'], n = (L, r) => L.filter(k => z[k] && z[k].r === r).length;
  if (n(A, -1) >= PP_K.zGleich && n(H, -1) >= 1 && n(H, 1) === 0) return 'hinter';
  if (n(A, 1) >= PP_K.zGleich && n(H, 1) >= 1 && n(H, -1) === 0) return 'voraus';
  /* P-18: Ein Nebenzeichen allein ist noch „im Plan“; beobachten erst mit einem Hauptzeichen oder zwei Zeichen */
  return n(H, -1) + n(H, 1) > 0 || n(A, -1) + n(A, 1) >= PP_K.zGleich ? 'beob' : 'plan';
}
/* Zeichen Z1–Z6 über die letzten 4 vollen Planwochen bis Woche w (P-17, P-18, P-28). {von, bis, ng, z, erg} */
function ppZeichenR(q, w, X){
  const p = S.p, K = PP_K, L = []; for (let k = Math.max(ppErstW(p), w - K.zWochen + 1); k <= w; k++) { const r = q.w[k]; if (ppObj(r) && r.gu) L.push(r); }
  const out = {von:L.length ? L[0].pw : w, bis:w, ng:L.length, z:{}, erg:'daten'}; if (L.length < K.zGueltig) return out;
  const sm = f => L.reduce((a, r) => a + (+f(r) || 0), 0), z = out.z, W = new Set(L.map(r => String(r.pw))), np = noPwr(), hi = e => (RPEX[e.x.t] || [0, 10])[1];
  /* Z1 Belastung Ist ÷ Soll über dieselben Wochen (P-16: keine Fitness-Punkte vergleichen) */
  const pt = sm(r => r.pt), dt = sm(r => r.dt); if (pt > 0) { const n = Math.round(dt / pt * 100); z.z1 = {n, a:Math.round(dt), b:Math.round(pt), r:n < ppPz(K.z1Unten) ? -1 : n > ppPz(K.z1Oben) ? 1 : 0}; }
  /* Z2 erledigte ÷ geplante Schlüsseleinheiten */
  const s1 = sm(r => r.sk && r.sk[1]), s0 = sm(r => r.sk && r.sk[0]); if (s1 > 0) z.z2 = {n:Math.round(s0 / s1 * 100), a:s0, b:s1, r:s0 / s1 < K.z2Unten ? -1 : 0};
  /* Z3 harte Einheiten: mit Leistungsmesser nach dem Urteil der Fahrtbewertung ('ok', 'over' im Ziel; 'under' darunter; 'wrong' und 'nodata' zählen nicht),
     ohne Leistungsmesser über das Empfinden (P-28): härter als für die Einheit vorgesehen (RPEX) */
  try {
    const E = Object.entries(p.exe || {}).filter(([k, e]) => e && e.x && HARD.includes(e.x.t) && W.has(String(k).split('-')[0])).map(([, e]) => e);
    if (!np) { const B = E.filter(e => ['ok', 'under', 'over'].includes(e.verdict)), un = B.filter(e => e.verdict === 'under').length; if (B.length >= K.z3Min) z.z3 = {a:B.length - un, b:B.length, r:un >= K.z3Unter && un * K.z3Teil >= B.length ? -1 : un === 0 && B.every(e => !(e.rpe > hi(e))) ? 1 : 0}; }
    else { const B = E.filter(e => e.rpe > 0), ha = B.filter(e => e.rpe > hi(e)).length; if (B.length >= K.z3Min) z.z3 = {a:B.length - ha, b:B.length, r:ha >= K.z3Unter && ha * K.z3Teil >= B.length ? -1 : 0}; }
  } catch (e) { elog(e); }
  if (!np) {
    /* Z4 FTP aus den Fahrten dieser Wochen (ftpCalc: v, conf 'gering' | 'mittel' | 'hoch') */
    try { const d0 = wkDay(L[0].pw, 0), d1 = wkDay(w, 6), fe = p.ftp > 0 ? ftpCalc(perfRides(Math.max(0, daysAgo(d0))).filter(r => r.day >= d0 && r.day <= d1)) : null;
      if (fe && fe.v > 0 && (fe.conf === 'mittel' || fe.conf === 'hoch')) { const n = Math.round((fe.v / p.ftp - 1) * 1000) / 10; z.z4 = {n, a:fe.v, b:p.ftp, r:n >= K.z4Plus ? 1 : n <= K.z4Minus && fe.conf === 'hoch' ? -1 : 0}; } } catch (e) { elog(e); }
    /* Z5 Puls zu Leistung (efTrend: n, ch in %, conf), Z6 Entkopplung (ekFahrten: v in %): nur Nebenzeichen */
    try { const ek = ekFahrten(), ef = efTrend(ek);
      if (ef && ef.n >= 4 && ef.conf === 'mittel' && typeof ef.ch === 'number' && isFinite(ef.ch)) z.z5 = {n:ef.ch, r:ef.ch >= K.z5 ? 1 : ef.ch <= -K.z5 ? -1 : 0};
      if (ek && ek.v != null) z.z6 = {n:ek.v, r:ek.v > K.z6 ? -1 : 0}; } catch (e) { elog(e); }
  }
  out.erg = ppErgebnis(z); return out;
}
/* Vorwoche: Wochenstand (höchstens 12), Ampel, nach einer Erholungswoche die Blockbilanz. Wird bei jedem Lauf der Folgewoche neu gerechnet,
   weil Fahrten der Vorwoche auch später noch ankommen (Garmin). */
function ppWochen(q, X){
  const p = S.p, K = PP_K, w = S.wk - 1; if (w < 1) return null;
  for (let k = Math.max(1, w - K.zWochen - 1); k <= w; k++) {
    const pv = S.prevPlan && S.prevPlan.w === k && Array.isArray(S.prevPlan.plan) && (!S.prevPlan.pid || S.prevPlan.pid === S.pid) ? S.prevPlan : null;
    if (pv) q.w[k] = ppWocheStand(k, pv.plan, pv.done, X);
    else if (!ppObj(q.w[k])) { const r = ppWhStand(k) || ppOhneStand(k, X); if (r) q.w[k] = r; }
  }
  const rec = q.w[w]; if (!ppObj(rec)) return null;
  const zz = ppZeichenR(q, w, X), still = ['taper', 'event', 'regen'].includes(rec.ausn) || ['taper', 'event', 'regen'].includes(ppAusnWoche(S.wk, S.plan));
  /* P-20, P-29, P-30: Ampel mit Wort und Zeitraum; ohne genug gültige Wochen und in Tapering, Eventwoche, Regeneration keine */
  rec.amp = still || zz.erg === 'daten' ? '' : zz.erg === 'plan' ? 'plan' : zz.erg === 'beob' ? 'beob' : 'ab';
  rec.az = [zz.von, zz.bis]; rec.zp = zz.z.z1 ? zz.z.z1.n : 0;
  if (!ppRecW(p, w) || still) return null;
  const alt = ppObj(q.b[w]) ? q.b[w] : null, d = ppFitDiff(X, K.trendTage), b = {pw:w, d:(alt && alt.d) || iso(0), von:zz.von, bis:w, erg:zz.erg, tr:d == null ? '' : d > K.trend ? 'steigt' : d < -K.trend ? 'faellt' : 'stabil', z:zz.z};
  if (alt && alt.vg) b.vg = alt.vg;
  /* P-23: voraus mit mindestens 2 Überlastungszeichen: nur Verweis auf die Überlastungskarte; mit einem: beobachten */
  if (b.erg === 'voraus') { let n = 0; try { n = ovlSignals().length; } catch (e) { elog(e); } if (n >= K.ersatzOvl) b.hin = 'ovl'; else if (n === 1) b.hin = 'mued'; }
  q.b[w] = b; return b;
}
/* P-23: „FTP prüfen“ (nur mit Leistungsmesser, Z3 oder Z4 voraus, FTP mindestens 4 Wochen alt, kein Fitness-Check in den nächsten 2 Wochen) */
function ppFtpKand(q, b){
  try {
    const p = S.p, K = PP_K; if (!b || b.erg !== 'voraus' || b.hin || b.vg || b.pw !== S.wk - 1 || noPwr()) return null;
    const z = b.z || {}; if (!((z.z3 && z.z3.r === 1) || (z.z4 && z.z4.r === 1))) return null;
    const ds = (p.ftpH || []).filter(x => x && x.d && x.v > 0).map(x => x.d).concat(Object.values(p.res || {}).filter(r => r && r.adopted && r.date).map(r => r.date)).filter(x => x <= iso(0)).sort().pop() || p.startDate || p.start;
    if (ds > iso(-K.ftpAltWochen * 7)) return null;
    if (testWeeks(p).some(x => x >= S.wk && x < S.wk + K.checkFreiWochen)) return null;
    /* retest legt den Check in die nächste Woche: nie in Tapering, Regeneration, Eventwoche oder Wiedereinstieg, nie in die laufende (letzte) Woche */
    const tw = Math.min(ppPlanEnde(), S.wk + 1); if (tw <= S.wk || ppAusnWoche(tw, genWeek(p, tw))) return null;
    return {art:'ftp', bw:b.pw, pw:S.wk, bis:wkDay(S.wk, 6)};
  } catch (e) { elog(e); return null; }
}
/* ---------- Teil C, Stufe 3: Folgewochen an das Gefahrene anpassen (P-21, P-22, P-23, P-26) ----------
   Gerechnet wird ohne Änderung am Zustand (ppBlockPlan, ppPlusPlan); geändert wird erst nach dem Tipp (ppTuJa → ppWocheTu). */
const ppIstOp = o => !!o && o.src === 'pp';
/* Gespeicherte Änderungen des Plan-Abgleichs ab der laufenden Woche [{w, k, o}] */
function ppOps(){ const out = []; try { Object.keys(S.ov || {}).forEach(k => { const w = +k; if (!(w >= S.wk)) return; woOps(w).forEach((o, j) => { if (ppIstOp(o)) out.push({w, k:j, o}); }); }); } catch (e) { elog(e); } return out; }
/* Einheit vor der Anpassung. Für Wochenbilanz und „Auswirkungen auf deinen Plan“ ist die angepasste Einheit das neue Soll (analog impOhne, 16) */
const ppOhne = x => x && (x.ppK || x.ppP) ? (ppObj(x.ppO) ? x.ppO : x.ppVon > 0 && x.m > 0 ? {...x, m:x.ppVon} : x) : x;
/* Angenommene Senkung steht im Plan (P-27: „nach dem angepassten Plan“) */
function ppGesenkt(){ try { return (S.plan || []).some(x => x && x.ppK) || ppOps().some(o => o.o.u && o.o.u.ppK); } catch (e) { elog(e); return false; } }
/* Angenommene Anpassung über mehrere Wochen wirkt noch (Änderungen kommender Wochen oder geänderte Einheiten der laufenden Woche) */
function ppAktiv(){ try { return ppOps().length > 0 || (S.plan || []).some(x => x && (x.ppK || x.ppP)); } catch (e) { elog(e); return false; } }
const ppMehrWo = v => !!v && (v.art === 'block' || v.art === 'plus' || (v.art === 'woche' && v.fw > 0));
/* Nächstes A-Event (Ziel-Event oder Zwischenevent mit Priorität A) */
function ppEvTag(){ try { const p = S.p; return [p.goal === 'event' ? p.eventDate : null, ...(p.subs || []).filter(s => s && s.prio === 'A').map(s => s.date)].filter(d => d && d >= iso(0)).sort()[0] || null; } catch (e) { elog(e); return null; } }
const ppPlanEnde = () => { try { return phases(S.p).slice(-1)[0].to; } catch (e) { elog(e); return S.wk; } };
const PP_FEST = /^(Eventtag|Aktivierung|A-Event|Zwischenevent|Deine Zieltour)/;
/* P-21: Diese Woche darf angepasst werden: kein Tapering, keine Regeneration, keine Eventwoche, kein Wiedereinstieg, keine Krankheitsfolge,
   nicht in den 3 Wochen vor dem A-Event */
function ppWocheFrei(w, P, ev){
  try {
    const p = S.p; if (ppAusnWoche(w, P) || (p.sickNext && p.sickNext.w === w)) return false;
    return !(ev && ddiff(wkDay(w, 0), ev) < (PP_K.vorEventWochen + 1) * 7);
  } catch (e) { elog(e); return false; }
}
/* Tage, die bleiben: in der laufenden Woche vergangen, erledigt, gefahren oder Ausnahmetag; in kommenden Wochen Urlaub, Reise, Krankheitsfolge,
   gesperrt, Ausgleich oder eine Einheit, deren Kennung nicht zum gespeicherten Stand passt (dann griffe die Änderung später nicht) */
function ppWocheFest(w, P0){
  if (w === S.wk) { const t = todayIdx(), T = ppTage(S.plan, S.done, w, ppCtx()); return i => i < t || !!S.done[i] || T[i].fahrt || T[i].ausn !== ''; }
  const off = (S.ov && S.ov[w] && S.ov[w].off) || {};
  return i => { const x = P0[i]; try { return !x || !!(x.vac || x.rz || x.sickC || x.feel || x.adapted || x.imp || x.wuLen || x.wuAdd || x.blocked || off[i]) || coWuPreSig(w, i) !== paSig(x); } catch (e) { elog(e); return true; } };
}
/* P-21: Wochen bis zur nächsten Erholungswoche (höchstens 3) auf das Ist-Niveau des beendeten Blocks, danach je Woche × 1,08 (1,05), nie über Plan
   und nie unter 60 % des Plans; die Erholungswoche danach höchstens 65 % der letzten angepassten Woche. [{pw, von, auf, zm, P0, P, ch, rec}] oder null */
function ppBlockPlan(q, b){
  const p = S.p, K = PP_K, tot = ppPlanEnde(), ev = ppEvTag(), L = [], out = [];
  const von = Math.max(1, Math.floor(+b.von) || 1), bis = Math.min(Math.floor(+b.bis) || 0, von + 2 * K.zWochen); /* Schleife begrenzt (beschädigte Sicherung) */
  for (let k = von; k <= bis; k++) { const r = q.w[k]; if (ppObj(r) && r.gu && !ppRecW(p, k) && r.dm >= 0) L.push(+r.dm); }
  if (!L.length) return null;
  const ist = L.reduce((a, m) => a + m, 0) / L.length, f = rdMinShould(p) === 2 ? K.steigVorsicht : K.steig;
  let z = null, letzte = 0, n = 0;
  for (let w = S.wk; w <= tot; w++) {
    const P0 = w === S.wk ? S.plan : genWeek(p, w), plan = ppSum(P0), rec = ppRecW(p, w);
    if (!ppWocheFrei(w, P0, ev) || (rec && !letzte) || (!rec && n >= K.blockWochen)) break;
    if (!rec) n++;
    z = rec ? K.erholAnt * letzte : z == null ? ist : z * f;
    const zm = Math.round(Math.min(plan * K.blockOben, Math.max(z, K.blockUnten * plan)));
    if (!rec) { z = zm; letzte = 0; }
    if (zm > plan - K.raster / 2) break; /* die Woche erreicht den Plan: ab dort gilt der Plan */
    const r = ppKuerze(P0, zm, p, w, {ab:w === S.wk ? todayIdx() : 0, fest:ppWocheFest(w, P0)});
    if (r && r.auf < r.von) { out.push({pw:w, von:r.von, auf:r.auf, zm, P0, P:r.P, ch:r.ch, ...(rec ? {rec:1} : {})}); letzte = zm; }
    if (rec) break;
  }
  return out.length ? out : null;
}
/* Blockbilanz „hinter Plan“ → Vorschlag für die Folgewochen (P-21). Unter 8 Wochen bis zum Rennen zusätzlich der Verweis „Ziel prüfen“. */
function ppBlockHinter(q, b){
  try {
    if (!b || b.erg !== 'hinter' || b.vg || b.pw !== S.wk - 1 || ppAusnJetzt()) return null;
    const L = ppBlockPlan(q, b); if (!L) return null;
    const ev = ppEvTag(), v = {art:'block', bw:b.pw, pw:S.wk, n:L.length, wl:L.map(e => ({pw:e.pw, von:e.von, auf:e.auf})), bis:wkDay(S.wk, 6)};
    if (ev && ddiff(iso(0), ev) < PP_K.zielWochen * 7) v.ziel = 1;
    return v;
  } catch (e) { elog(e); return null; }
}
/* Tag des letzten FTP-Werts (Verlauf, übernommener Fitness-Check, sonst Planstart) */
function ppFtpTag(){ const p = S.p; return (p.ftpH || []).filter(x => x && x.d && x.v > 0).map(x => x.d).concat(Object.values(p.res || {}).filter(r => r && r.adopted && r.date).map(r => r.date)).filter(x => x <= iso(0)).sort().pop() || p.startDate || p.start; }
/* Verlängert eine Woche um add Minuten (P-23): nur Grundlage, dann Long Ride, in 15-Minuten-Schritten; je Einheit höchstens ein Viertel ihrer Dauer
   (mindestens 15 Min.), die Grundlage bleibt kürzer als der Long Ride. Es kommt nie eine Einheit dazu. {P, von, auf, ch} oder null */
function ppLaenger(L, add, o){
  o = o || {}; const K = PP_K, r15 = K.raster, ab = o.ab || 0, fest = typeof o.fest === 'function' ? o.fest : () => false, P = (L || []).slice(), idx = [0, 1, 2, 3, 4, 5, 6];
  const frei = i => i >= ab && !fest(i) && !!L[i] && L[i].m > 0 && !L[i].parts && !L[i].ppK && !L[i].ppP && !mvLocked(L[i]) && !/^(Eventtag|Aktivierung|A-Event|Zwischenevent|Deine Zieltour|Pendeln|Eventsimulation|Wochenend-Block)/.test(L[i].n || '');
  const cap = i => Math.max(r15, Math.floor(L[i].m * .25 / r15) * r15), plus = {}, lang = Math.max(0, ...L.filter(x => x && x.m > 0 && x.t === 'long').map(x => x.m));
  const B = idx.filter(i => frei(i) && L[i].t === 'base').sort((a, c) => L[c].m - L[a].m || a - c), G = idx.filter(i => frei(i) && L[i].t === 'long');
  let rest = Math.floor(add / r15) * r15, g = 0, zug = true;
  while (rest >= r15 && zug && g++ < 40) { zug = false; for (const i of B) { const a = plus[i] || 0; if (rest < r15 || a + r15 > cap(i) || (lang > 0 && L[i].m + a + r15 >= lang)) continue; plus[i] = a + r15; rest -= r15; zug = true; } }
  G.forEach(i => { const a = Math.floor(Math.min(rest, cap(i)) / r15) * r15; if (a >= r15) { plus[i] = a; rest -= a; } });
  const ch = idx.filter(i => plus[i] > 0).map(i => { const x = L[i]; P[i] = {...x, m:x.m + plus[i], st:`${x.st ? x.st + ' ' : ''}Verlängert: Du liegst über dem Plan, die zusätzliche Zeit fährst du locker in Zone 2.`, ppP:1, ppVon:x.m, ppO:x}; return {i, von:x.m, auf:P[i].m}; });
  return ch.length ? {P, von:ppSum(L), auf:ppSum(P), ch} : null;
}
/* P-23: +10 % Umfang für die Belastungswochen bis zur nächsten Erholungswoche, höchstens 3. Wochen mit Fitness-Check, Rennen oder Zwischenevent
   bleiben; das Zeitbudget und die Prüfung der Woche (paCheck) müssen passen. [{pw, von, auf, P0, P, ch}] oder null */
function ppPlusPlan(){
  const p = S.p, K = PP_K, tot = ppPlanEnde(), ev = ppEvTag(), out = []; let n = 0;
  for (let w = S.wk; w <= tot && n < K.blockWochen; w++) {
    const P0 = w === S.wk ? S.plan : genWeek(p, w);
    if (ppRecW(p, w) || !ppWocheFrei(w, P0, ev)) break;
    n++;
    if (P0.some(x => x && x.m > 0 && (x.t === 'race' || x.t === 'test' || PP_FEST.test(x.n || ''))) || subsInWeek(p, w).length) continue;
    const plan = ppSum(P0), r = ppLaenger(P0, plan * (K.plusAnt - 1), {ab:w === S.wk ? todayIdx() : 0, fest:ppWocheFest(w, P0)}); if (!r) continue;
    let bud = 0; try { bud = Math.round(tbWkH(p, w) * 60); } catch (e) { elog(e); }
    if (!(bud > 0) || r.auf > plan * K.plusAnt + .5 || paCheck(r.P, P0, {w, budget:bud}).warns.length) continue; /* Zeitbudget reicht nicht oder Hinweis: diese Woche bleibt */
    out.push({pw:w, von:r.von, auf:r.auf, P0, P:r.P, ch:r.ch});
  }
  return out.length ? out : null;
}
/* Blockbilanz „voraus“ → „+10 % Umfang“ (P-23, zweiter Punkt): nur bei Z1 voraus, Z2 ab 90 %, ohne Überlastungs- oder Ermüdungszeichen, mit
   aktuellem FTP (jünger als 4 Wochen; ohne Leistungsmesser entfällt das), Fitness-Anstieg höchstens +5 in 7 Tagen, Zeitbudget reicht. Immer nur Vorschlag. */
function ppPlusKand(q, b){
  try {
    const K = PP_K; if (!b || b.erg !== 'voraus' || b.hin || b.vg || b.pw !== S.wk - 1 || ppAusnJetzt()) return null;
    const z = b.z || {}; if (!(z.z1 && z.z1.r === 1) || !(z.z2 && z.z2.b > 0 && z.z2.a * 100 >= z.z2.b * ppPz(K.plusZ2))) return null;
    if (ovlSignals().length) return null;
    if (!noPwr() && !(ppFtpTag() > iso(-K.ftpAltWochen * 7))) return null;
    const fa = ppFitDiff(ppCtx(), 7); if (fa == null || fa > K.plusFit) return null;
    const L = ppPlusPlan(); if (!L) return null;
    return {art:'plus', bw:b.pw, pw:S.wk, n:L.length, wl:L.map(e => ({pw:e.pw, von:e.von, auf:e.auf})), von:L[0].von, auf:L[0].auf, bis:wkDay(S.wk, 6)};
  } catch (e) { elog(e); return null; }
}
/* Eine berechnete Woche übernehmen (nur aus ppTuJa, nach dem Tipp). Laufende Woche: direkt in S.plan, mit Eintrag für „Zurücknehmen“.
   Kommende Woche: signaturgebundene Änderungen (woAdd, src:'pp'); danach die Summe prüfen – weicht sie ab, bleibt die Woche unverändert. */
function ppWocheTu(q, e, at, art){
  if (e.pw === S.wk) { e.ch.forEach(c => { q.aus.push({art, vat:at, pw:S.wk, i:c.i, vor:S.plan[c.i], sn:aeSig(e.P[c.i])}); S.plan[c.i] = e.P[c.i]; }); return true; }
  e.ch.forEach(c => { const x = e.P0[c.i], u = e.P[c.i]; woAdd(e.pw, {op:u.m > 0 && u.t === x.t ? 'len' : 'set', src:'pp', i:c.i, base:paSig(x), u, vn:x.n || '', vat:at}); });
  let sum = -1; try { sum = ppSum(genWeek(S.p, e.pw)); } catch (er) { elog(er); }
  if (sum === e.auf && (art === 'plus' || sum <= e.von)) return true;
  ppOps().filter(o => o.w === e.pw && o.o.vat === at).sort((a, c) => c.k - a.k).forEach(o => woDel(o.w, o.k));
  return false;
}
/* P-26: vorhandene Ausgleichs-Änderungen entfallen beim Annehmen einer Senkung; v.ag merkt sie für „Zurücknehmen“ */
function ppAgWeg(v){
  let L = []; try { L = impOps(); } catch (e) { elog(e); }
  if (!L.length) return 0;
  v.ag = L.map(o => ({pw:o.w, k:o.k, o:o.o})); L.sort((a, c) => c.w - a.w || c.k - a.k).forEach(o => woDel(o.w, o.k)); return L.length;
}
function ppAgHin(v){
  try { (Array.isArray(v.ag) ? v.ag : []).filter(e => ppObj(e) && e.pw > S.wk && ppObj(e.o)).sort((a, c) => a.pw - c.pw || a.k - c.k).forEach(e => { const o = ovw(e.pw), ops = woOps(e.pw).slice(); ops.splice(Math.min(e.k >= 0 ? e.k : ops.length, ops.length), 0, e.o); o.ops = ops; }); } catch (e) { elog(e); }
  delete v.ag;
}
/* Ein „Zurücknehmen“ für alles (P-22): entfernt die Änderungen kommender Wochen (src:'pp'), stellt die laufende Woche wieder her (nur offene,
   seitdem unveränderte Einheiten) und plant einen zuvor entfernten Ausgleich wieder ein. true, wenn etwas zurückgestellt wurde. */
function ppAllesZurueck(q, v){
  const t = todayIdx(), ops = ppOps(), A = q.aus.filter(e => ppObj(e) && e.vat === v.at && e.pw === S.wk && ppObj(e.vor)), Z = [];
  (S.plan || []).forEach((x, i) => {
    if (!x || !(x.ppK || x.ppP) || i < t || S.done[i]) return; let f = null; try { f = hsTagIst(i, S.wk); } catch (e) { elog(e); } if (f && f.sec > 0) return;
    const e = A.find(y => y.i === i && aeSig(x) === y.sn); if (e) Z.push([i, e.vor]); else if (ppObj(x.ppO) && !x.adapted && !x.moved) Z.push([i, x.ppO]);
  });
  q.aus = q.aus.filter(e => !(ppObj(e) && e.vat === v.at));
  if (!ops.length && !Z.length) return false;
  try { bkPre('Vor dem Zurücknehmen der Anpassung'); } catch (e) { elog(e); }
  Z.forEach(([i, x]) => { S.plan[i] = x; });
  ops.sort((a, c) => c.w - a.w || c.k - a.k).forEach(o => woDel(o.w, o.k));
  ppAgHin(v);
  note('Plan-Abgleich: Anpassung zurückgenommen', 'Die Wochen sind wieder so geplant wie vorher.', -1); return true;
}

/* ---------- Ausfall über die Wochengrenze (P-8 bis P-11) ---------- */
/* Einheit ohne die Spuren der alten Woche */
function ppRein(x){
  const r = {...x}; ['adapted', 'orig', 'moved', 'from', 'feel', 'feelWhy', 'feelVor', 'feelNur', 'kept', 'cut', 'blocked', 'held', 'coSrc', 'aeSrc', 'wpRep', 'sickC', 'fu', 'schon', 'schonM', 'varOf', 'vOrig', 'both', 'ppK', 'ppE', 'ppVon', 'ppP', 'ppO'].forEach(k => { delete r[k]; });
  return r;
}
/* P-9: Dauer höchstens max. Mit Intervallen Wiederholungen weglassen (wie exeSoftOf, mindestens 2 bleiben), sonst kürzen; geht es nicht: null */
function ppKappe(x, max){
  if (!(x.m > max)) return {...x};
  if (x.parts) return null;
  if (!x.iv) return {...x, m:max};
  const v = {...x.iv}; let m = x.m, g = 0;
  if (Array.isArray(v.seq)) { v.seq = v.seq.slice(); while (m > max && v.seq.length > 2 && g++ < 12) { v.seq.pop(); m = Math.round(v.wu + ivCore(v) + v.cd); } }
  else while (m > max && v.reps > 2 && g++ < 12) { v.reps--; m = Math.round(v.wu + ivCore(v) + v.cd); }
  if (m > max) return null;
  return {...x, iv:v, m, n:v.seq ? x.n : String(x.n || '').replace(/(\d+)×(\d+)/, v.reps + '×$2'), st:ivTxt(v)};
}
const ppRang = w => ((ppPhaseVon(w) || {}).key === 'base' ? PP_K.rangBasis : PP_K.rangAufbau);
/* Verpasste Einheit der Vorwoche (nur sst, thr, vo2; höchstens eine, nach Rangfolge). Rückgabe: Kandidat {art:'ersatz', …},
   {wieder:Tag, typ, i} (derselbe Reiz steht in dieser Woche: nur eine Zeile) oder null */
function ppErsatz(q, X){
  try {
    const p = S.p, K = PP_K, pv = S.prevPlan, w = S.wk - 1, t = todayIdx();
    if (q.bw === S.wk || !pv || pv.w !== w || !Array.isArray(pv.plan) || (pv.pid && pv.pid !== S.pid)) return null;
    const rang = ppRang(w), ri = k => { const n = rang.indexOf(k); return n < 0 ? 9 : n; };
    /* P-10: Ausfallgrund krank, platt oder Schmerzen zählt nicht */
    const aus = ppTage(pv.plan, pv.done, w, X).filter(d => d.m > 0 && !d.ausn && !d.erl && HARD.includes(d.x.t) && !(d.c && (['sick', 'neck', 'inj', 'heavy'].includes(d.c.feel) || d.c.sickC))).sort((a, b) => ri(a.x.t) - ri(b.x.t));
    if (!aus.length) return null;
    const a = aus[0], typ = a.x.t;
    /* P-10: Erholungswoche, Tapering, Eventwoche, Wiedereinstieg, Krankheit, letzte 2 Wochen vor dem A-Event, Test, Rennen oder Zwischenevent */
    if (ppRecW(p, S.wk) || ppAusnJetzt() || (p.sickNext && p.sickNext.w === S.wk)) return null;
    const ev = [p.goal === 'event' ? p.eventDate : null, ...(p.subs || []).filter(s => s && s.prio === 'A').map(s => s.date)].filter(d => d && d >= iso(0)).sort()[0];
    if (ev && ddiff(wkDay(S.wk, 0), ev) < (K.ersatzEvWochen + 1) * 7) return null;
    if (S.plan.some(x => x && x.m > 0 && (x.t === 'test' || x.t === 'race')) || subsInWeek(p, S.wk).length) return null;
    /* P-9: derselbe Typ steht in der Folgewoche */
    const gl = S.plan.findIndex(x => x && x.m > 0 && x.t === typ); if (gl >= 0) return {wieder:gl, typ, i:a.i};
    /* sonst ersetzt sie die nachrangige harte Einheit; die Zahl harter Einheiten bleibt gleich */
    const H = S.plan.map((x, i) => ({x, i})).filter(o => o.x && o.x.m > 0 && HARD.includes(o.x.t)).sort((a1, b1) => ri(b1.x.t) - ri(a1.x.t) || b1.i - a1.i);
    if (!H.length) return null;
    const j = H[0].i, y = H[0].x;
    if (!(ri(typ) < ri(y.t))) return null; /* P-9: nur, wenn die verpasste Einheit Vorrang vor der ersetzten hat; sonst bleibt es bei der Zeile zum Ausfall */
    if (j <= t) return null; /* P-11: verfällt mit Beginn des Tages der ersetzten Einheit */
    if (S.done[j] || y.adapted || y.orig || y.moved || y.parts || y.feel || y.ppK || mvLocked(y) || (S.blocked || {})[j]) return null;
    const neu = ppKappe(ppRein(a.x), y.m); if (!neu) return null;
    if (ovlSignals().length >= K.ersatzOvl) return null;
    const P = S.plan.slice(); P[j] = neu; if (paCheck(P, S.plan, {w:S.wk}).warns.length) return null;
    /* weniger als 48 Stunden zur nächsten harten Einheit: Vortag und Folgetag */
    const davor = j > 0 ? P[j - 1] : null, danach = j < 6 ? P[j + 1] : (() => { try { return genWeek(p, S.wk + 1)[0]; } catch (e) { elog(e); return null; } })();
    if (paHard(davor) || paHard(danach)) return null;
    return {art:'ersatz', j, typ, statt:y.t, von:y.m, auf:neu.m, bis:wkDay(S.wk, j - 1), pw:S.wk, sb:aeSig(y), ps:paSig(y), neu, ai:a.i};
  } catch (e) { elog(e); return null; }
}

/* ---------- Mehrere Ausfälle (P-12 bis P-15) ---------- */
/* Kürzt eine Woche auf Zielminuten (P-15) und ändert dabei nichts am Zustand. L: die 7 Einheiten, Z: Zielminuten der ganzen Woche, w: Planwoche
   (für die Rangfolge der harten Einheiten). o.ab: erster Tag, der geändert werden darf (laufende Woche: heute), o.fest(i): Tag bleibt (erledigt, gefahren).
   Für kommende Wochen (Teil C) ohne o aufrufen. Rückgabe {P, von, auf, ch:[{i, von, auf}]} oder null, wenn nichts zu kürzen ist. Es kommt nie etwas hinzu. */
function ppKuerze(L, Z, p, w, o){
  o = o || {}; const K = PP_K, ab = o.ab || 0, fest = typeof o.fest === 'function' ? o.fest : () => false, P = (L || []).slice(), von = ppSum(L), r15 = K.raster;
  const need = () => ppSum(P) - Z; if (!(need() >= r15 / 2)) return null;
  const frei = i => i >= ab && !fest(i) && !!P[i] && P[i].m > 0 && !P[i].parts && P[i].t !== 'com' && P[i].t !== 'test' && !P[i].ppK && !mvLocked(P[i]) && !/^(Eventtag|Aktivierung|A-Event|Zwischenevent|Deine Zieltour|Pendeln)/.test(P[i].n || '');
  const grund = 'Die Woche richtet sich nach dem, was du zuletzt gefahren bist.', idx = [0, 1, 2, 3, 4, 5, 6];
  /* kurz: eine schon zur Grundlage gewordene harte Einheit (conv) behält ihren Satz und die Einheit vorher (ppO) */
  const ruhe = x => ({...REST, st:`Diese Einheit entfällt. ${grund}`, ppK:1, ppVon:x.m, ppO:x}), kurz = (x, m) => x.ppK ? {...x, m} : {...x, m, st:`${x.st ? x.st + ' ' : ''}Gekürzt: ${grund}`, ppK:1, ppVon:x.m, ppO:x};
  const conv = new Set();
  /* Ziel unter 75 % des Plans: nur die vorrangige harte Einheit bleibt (eine schon gefahrene zählt zuerst), die andere wird Grundlage */
  if (Z < K.eineHart * von) {
    const rang = ppRang(w), ri = k => { const n = rang.indexOf(k); return n < 0 ? 9 : n; };
    const H = idx.filter(i => P[i] && P[i].m > 0 && HARD.includes(P[i].t)).sort((a, b) => (frei(a) ? 1 : 0) - (frei(b) ? 1 : 0) || ri(P[a].t) - ri(P[b].t) || a - b);
    H.slice(1).forEach(i => { if (!frei(i)) return; const x = P[i]; conv.add(i); P[i] = {...mvEasy(x), st:`Locker in Zone 2 statt „${x.n}“. ${grund}`, tip:'Eine harte Einheit in dieser Woche reicht.', ppK:1, ppVon:x.m, ppO:x}; });
  }
  /* 1. Rekom-Fahrten streichen */
  idx.forEach(i => { if (need() >= r15 / 2 && frei(i) && P[i].t === 'rec') P[i] = ruhe(P[i]); });
  /* 2. Grundlage anteilig, nicht unter 45 Min. */
  const B = idx.filter(i => (frei(i) || conv.has(i)) && P[i].t === 'base'), G = idx.filter(i => frei(i) && P[i].t === 'long'), sB = B.reduce((a, i) => a + P[i].m, 0);
  const lb = () => Math.max(0, ...P.filter(y => y && y.m > 0 && y.t === 'base').map(y => y.m)), lgMin = i => Math.max(K.longMin, Math.ceil(L[i].m * K.longAnt / r15) * r15, lb());
  if (need() > 0 && sB > 0) {
    const f = Math.max(0, (sB - need()) / sB), alt = {};
    B.forEach(i => { const x = P[i], m = Math.min(x.m, Math.max(K.baseMin, Math.floor(x.m * f / r15) * r15)); alt[i] = x; if (m < x.m) P[i] = kurz(x, m); });
    /* durch das Raster zu viel gekürzt: in 15-Minuten-Schritten zurückgeben */
    let g = 0; while (need() <= -r15 && g++ < 40) { const i = B.filter(k => P[k].m + r15 <= alt[k].m).sort((a, b) => (alt[b].m - P[b].m) - (alt[a].m - P[a].m))[0]; if (i == null) break; P[i] = P[i].m + r15 >= alt[i].m ? alt[i] : kurz(alt[i], P[i].m + r15); }
  }
  /* 3. Long Ride bis 90 Min. bzw. 60 % seiner Dauer, nie kürzer als die längste Grundlage */
  G.forEach(i => { if (!(need() >= r15 / 2)) return; const x = P[i], m = Math.min(x.m, Math.max(lgMin(i), Math.floor((x.m - need()) / r15) * r15)); if (m < x.m) P[i] = kurz(x, m); });
  /* 4. reicht das nicht: Grundlage an der Untergrenze wird Ruhetag (von hinten, zuerst echte Grundlage), solange mehr als die halbe Einheit fehlt */
  B.slice().reverse().sort((a, b) => (conv.has(a) ? 1 : 0) - (conv.has(b) ? 1 : 0)).forEach(i => { const x = P[i]; if (x.t === 'base' && x.m <= K.baseMin && need() >= x.m * 2 / 3) P[i] = ruhe(L[i]); });
  /* 5. nie über das Ziel runden, wenn eine Rasterstufe darunter möglich ist: noch einen Schritt von der längsten Grundlage, sonst vom Long Ride */
  let g5 = 0; while (need() > 0 && g5++ < 40) {
    const i = B.filter(k => P[k].t === 'base' && P[k].m - r15 >= K.baseMin).sort((a, b) => P[b].m - P[a].m || b - a)[0];
    if (i != null) { P[i] = kurz(P[i].ppK ? P[i] : L[i], P[i].m - r15); continue; }
    const j = G.find(k => P[k].t === 'long' && P[k].m - r15 >= lgMin(k)); if (j == null) break;
    P[j] = kurz(P[j].ppK ? P[j] : L[j], P[j].m - r15);
  }
  const ch = idx.filter(i => P[i] !== L[i]).map(i => ({i, von:L[i].m, auf:P[i].m || 0}));
  return ch.length ? {P, von, auf:ppSum(P), ch} : null;
}
/* Auslöser (P-12), Ist-Niveau (P-13), Ziel (P-14) und gekürzte laufende Woche (P-15). k: Kennzahlen der Woche; jetzt: bei der Annahme neu rechnen */
function ppMehr(q, X, k, jetzt){
  try {
    const p = S.p, K = PP_K, w = S.wk, h = iso(0); if ((!jetzt && q.cw === w) || ppRecW(p, w) || ppAusnJetzt()) return null;
    k = k || ppKenn(X);
    /* P-12: mindestens 2 ausgefallene Schlüsseleinheiten in 14 Tagen oder unter 70 % Zeit in beiden letzten vollen Wochen */
    const lim = addD(h, -K.mehrTage), R = [1, 2, 3].map(n => q.w[w - n]).filter(ppObj);
    let n = k.aus.filter(a => a.schl).length; R.forEach(r => (Array.isArray(r.ak) ? r.ak : []).forEach(a => { if (Array.isArray(a) && wkDay(r.pw, +a[0] || 0) >= lim) n++; }));
    const unter = [q.w[w - 1], q.w[w - 2]].every(r => ppObj(r) && r.gu && r.pm > 0 && r.dm * 100 < r.pm * ppPz(K.mehrZeit));
    if (n < K.mehrAusf && !unter) return null;
    /* P-13: letzte volle Woche mit Fahrt und ohne Ausnahmetage, höchstens 3 Wochen zurück; sonst gilt der Wiedereinstieg */
    const ir = R.slice(0, K.istWochen).find(r => r.nf > 0 && !r.ad && !r.ausn && r.dm > 0); if (!ir) return null;
    /* P-14 */
    const plan = ppSum(S.plan), M = [1, 2, 3, 4].map(m => q.w[w - m]).filter(r => ppObj(r) && r.dm >= 0), mittel = M.length ? M.reduce((a, r) => a + r.dm, 0) / M.length : 0;
    /* gz: welche Grenze das Ziel bestimmt ('u60' die 60 % des Plans, 'mit' der Deckel aus dem Mittel; sonst Ist × 1,10) – für den Satz im Vorschlag */
    const ziel = pl => { let z = Math.min(pl, Math.max(ir.dm * K.istPlus, K.planUnten * pl)); const u60 = K.planUnten * pl > ir.dm * K.istPlus && z < pl; let mit = false; if (mittel > 0 && K.mittelMax * mittel < z) { z = K.mittelMax * mittel; mit = z > ir.dm * K.istPlus + .5; } return {zm:Math.round(z), gz:mit ? 'mit' : u60 && z >= K.planUnten * pl ? 'u60' : ''}; };
    const zz = ziel(plan), zm = zz.zm;
    const t = k.t, r = ppKuerze(S.plan, zm, p, w, {ab:t, fest:i => !!S.done[i] || k.T[i].fahrt || k.T[i].ausn !== ''});
    if (r) return {art:'woche', pw:w, von:r.von, auf:r.auf, zm, ist:ir.dm, gz:zz.gz, bis:wkDay(w, 6), P:r.P, ch:r.ch};
    /* Teil C: Der Auslöser liegt so spät in der Woche, dass hier nichts mehr zu kürzen ist → die Folgewoche (P-14), als Änderung der kommenden Woche */
    const w1 = w + 1; if (!(zm < plan - K.raster / 2) || w1 > ppPlanEnde() || ppRecW(p, w1)) return null;
    const P1 = genWeek(p, w1), plan1 = ppSum(P1); if (!ppWocheFrei(w1, P1, ppEvTag())) return null;
    const zf = ziel(plan1), z1 = zf.zm;
    const r1 = ppKuerze(P1, z1, p, w1, {fest:ppWocheFest(w1, P1)}); if (!r1 || !(r1.auf < r1.von)) return null;
    return {art:'woche', pw:w, fw:w1, von:r1.von, auf:r1.auf, zm:z1, ist:ir.dm, gz:zf.gz, bis:wkDay(w, 6), P0:P1, P:r1.P, ch:r1.ch};
  } catch (e) { elog(e); return null; }
}
/* P-26: Solange ein Senkungsvorschlag offen oder angenommen ist, gibt es keinen Ausgleich (impWkOk, 16-dashboard-woche.js) */
function ppSenkt(){
  try {
    const v = ppV(); if (v && (v.art === 'woche' || v.art === 'block') && ((v.st === 'offen' && ppVLive(v)) || (v.st === 'ja' && (!(v.pw > 0) || v.pw >= S.wk)))) return true;
    return ppGesenkt();
  } catch (e) { elog(e); return false; }
}

/* ---------- Rangfolge, Verfall, Einstieg ---------- */
/* P-24: höchstens ein Vorschlag pro Tag. Ein offener oder angenommener Vorschlag bleibt stehen, außer ein vorrangiger kommt an einem späteren Tag. */
function ppFrei(q, art){
  const v = q.v; if (!ppObj(v)) return true;
  if (v.d === iso(0)) return false;
  /* Ein angenommener, noch gültiger Vorschlag wird nie überschrieben, gleich welcher Art: Sonst verschwände sein „Zurücknehmen“. Der neue Vorschlag
     wartet, bis der alte abgelaufen oder zurückgenommen ist. Über mehrere Wochen (Teil C) heißt das: spätestens die nächste Blockbilanz entscheidet neu (P-21, P-22) */
  if (v.st === 'ja' && ppVLive(v) && ppJaGilt(v)) return false;
  if (v.st === 'offen' && ppVLive(v)) return PP_K.rang.indexOf(art) < PP_K.rang.indexOf(v.art);
  return true;
}
/* Steht die angenommene Änderung noch im Plan (nur lesen, auch für die Anzeige)? Nach „Rückgängig“ über die Leiste, nach einem neu erzeugten
   Plan oder einer von Hand geänderten Einheit gibt es nichts mehr, was sich zurücknehmen ließe. */
function ppJaGilt(v){
  try {
    if (!ppObj(v) || v.st !== 'ja' || !Array.isArray(S.plan)) return false;
    if (v.art === 'entl' || v.art === 'ersatz') { const x = S.plan[v.j]; return v.pw === S.wk && !!x && !!x.orig && typeof v.sn === 'number' && aeSig(x) === v.sn; }
    if (ppMehrWo(v)) return ppAktiv();
    if (v.art === 'woche') return v.pw === S.wk && S.plan.some(x => x && x.ppK);
    if (v.art === 'ftp') return v.tw >= S.wk && ((S.p && S.p.xTests) || []).includes(v.tw);
  } catch (e) { elog(e); }
  return false;
}
/* Nach einer Änderung von außen (Rückgängig-Leiste aus 43d, neu erzeugte Woche): Ein angenommener Vorschlag, von dem nichts mehr im Plan steht,
   gilt sofort als verfallen – die Karte zeigt dann nicht weiter „übernommen“. Ändert nur S.p.pp, gespeichert wird vom Aufrufer. */
function ppJaPruef(){
  try { const q = ppSt(), v = q && q.v; if (ppObj(v) && v.st === 'ja' && ppVLive(v) && !ppJaGilt(v)) { v.st = 'alt'; q.sig = ''; } } catch (e) { elog(e); }
}
/* C1: Wird die laufende Woche neu erzeugt, bleibt eine mit Zustimmung angepasste offene Einheit stehen. Ohne n (replanCyc: FTP übernommen,
   Fitness-Checks, Zyklus, Ziel – der Plan selbst bleibt derselbe) immer, wie eine von Hand angepasste Einheit. Mit n (neu erzeugte Einheit des Tages;
   „Plan anpassen“, Plan-Check übernommen – der Nutzer hat den Plan geändert) nur, solange am Tag noch die Einheit geplant ist, die angepasst wurde. */
function ppBleibt(x, n){
  try { return !!x && !!(x.ppK || x.ppP) && (n === undefined || (ppObj(x.ppO) && !!n && paSigEq(paSig(n), paSig(x.ppO)))); } catch (e) { elog(e); return false; }
}
/* P-11 und allgemein: Vorschlag verfällt mit Ablauf, in einer anderen Woche, bei geänderter Einheit oder wenn der Ausfall keiner mehr ist */
function ppVerfall(q, X){
  const v = q.v; if (!ppObj(v)) return;
  const eine = v.art === 'entl' || v.art === 'ersatz', x = eine && S.plan ? S.plan[v.j] : null;
  if (v.st === 'offen') {
    if (zwfVWeg(v)) v.st = 'alt'; /* F95 */
    else if ((typeof v.bis === 'string' && v.bis < iso(0)) || (v.pw > 0 && v.pw !== S.wk)) v.st = 'alt';
    else if (eine && (!x || S.done[v.j] || aeSig(x) !== v.sb || (typeof v.ps === 'string' && !paSigEq(paSig(x), v.ps)))) v.st = 'alt'; /* P-11: geänderte Signatur (paSig; aeSig erfasst zusätzlich Intervalle und Befinden) */
    else if (v.art === 'ersatz') { const pv = S.prevPlan; if (!pv || pv.w !== S.wk - 1 || !Array.isArray(pv.plan) || (ppTage(pv.plan, pv.done, pv.w, X)[v.ai] || {}).erl) v.st = 'alt'; }
  } else if (v.st === 'ja' && ppVLive(v) && !ppJaGilt(v)) v.st = 'alt'; /* nichts mehr da, was sich zurücknehmen ließe (geändert, über die Leiste rückgängig gemacht) */
}
/* Kennung des Datenstands (ohne Anführungszeichen, secTxt-fest): Tag, Woche, Plan, Haken, Fahrten und Bewertungen dieser und der letzten Woche */
function ppSigNow(){
  const p = S.p, t = [iso(0), S.wk, S.pid || '', wkTag(), p.ftp || 0, (S.man || []).length, (S.hist || []).length, (p.xTests || []).join('+'), (p.vac || []).length, p.sickNext ? p.sickNext.w : 0, S.gapSeen || '', S.ae && Array.isArray(S.ae.L) ? S.ae.L.length : 0, S.prevPlan ? S.prevPlan.w : 0, zwfSigT()];
  for (let i = 0; i < 7; i++) {
    const x = S.plan[i] || {}, a = hsTagIst(i, S.wk), b = S.wk > 1 ? hsTagIst(i, S.wk - 1) : null, e = (p.exe || {})[S.wk + '-' + i];
    t.push([x.t || '', x.m || 0, x.adapted ? 1 : 0, x.feel || '', x.ppK ? 1 : 0, x.sickC ? 1 : 0, (S.done || {})[i] ? 1 : 0, (S.blocked || {})[i] ? 1 : 0, a ? Math.round(a.sec) : 0, a ? Math.round(a.tss || 0) : 0, b ? Math.round(b.sec) : 0, e ? e.verdict || '' : '', e ? e.rpe || 0 : 0].join(','));
  }
  const s = t.join('|'); let hh = 2166136261; for (let k = 0; k < s.length; k++) { hh ^= s.charCodeAt(k); hh = Math.imul(hh, 16777619) >>> 0; }
  return iso(0) + '.' + S.wk + '.' + hh.toString(36);
}
/* Kommt gleich ein Garmin-Abgleich (gmAuto, 25), wartet die Prüfung auf ihn: Sonst fehlten die Fahrten vom Wochenende */
function ppGmKommt(){ try { const g = S.gm || {}; return !!(g.mode && g.ok && gmBedOk() && !(g.last && Date.now() - new Date(g.last) < 20 * 60e3)); } catch (e) { return false; } }
let ppTimer = null;
function ppSpaeter(){ if (ppTimer) return; ppTimer = setTimeout(() => { ppTimer = null; ppNach('spaet'); }, 25000); }
/* Gemeinsamer Einstieg: anlass 'start' | 'tag' | 'fahrt' | 'spaet'. Rechnet nur bei geändertem Datenstand (sig), ändert nie den Plan und
   schreibt nur S.p.pp. Rückgabe true, wenn sich der sichtbare Stand geändert hat (dann baut ppNach die Seite neu auf). */
function ppRun(anlass){
  try {
    const p = S.p; if (!p || S.step !== 0 || !Array.isArray(S.plan) || !p.start || !hasStarted(p) || S.wk !== curWeek(p)) return false;
    if (anlass !== 'fahrt' && anlass !== 'spaet' && ppGmKommt()) { ppSpaeter(); return false; }
    const sig = ppSigNow(), q0 = ppSt(); if (q0 && q0.sig === sig) return false;
    const q = ppSt(true), K = PP_K, X = ppCtx(), h = iso(0), sicht = () => JSON.stringify([q.u, q.v, q.w, q.b]), vor = sicht();
    /* erster Lauf überhaupt (nach dem Update): nur den Stand anlegen, kein Vorschlag – auch keiner aus der Vorwoche oder ihrer Blockbilanz */
    const erst = !(q.wk > 0); if (erst) { q.bw = S.wk; q.cw = S.wk; }
    q.wk = S.wk;
    ppVerfall(q, X);
    const k = ppKenn(X), r = ppUrteil(k, q, anlass); let u = r.u;
    if (u.am) { q.am = u.am; delete u.am; }
    ppWochen(q, X);
    /* P-29: mit zu wenig Daten nur Urteilzeile und Entlastung – auch dann, wenn das Urteil „über 120 %“ lautet */
    const frei = u.st !== 'ausn' && !erst, voll = frei && !r.wenig && u.st !== 'daten', kand = [];
    /* Ausfall am Ende der Vorwoche (Prüffall 3): eine Zeile, nie ein Vorschlag aus einer lockeren Einheit oder dem Long Ride (P-6, P-8) */
    const pv = S.prevPlan && S.prevPlan.w === S.wk - 1 && Array.isArray(S.prevPlan.plan) && (!S.prevPlan.pid || S.prevPlan.pid === S.pid) ? S.prevPlan : null;
    if (erst) { const b0 = q.b[S.wk - 1]; if (ppObj(b0)) b0.vg = 1; if (u.st === 'vor') u.st = 'beob'; }
    if (voll && pv && u.an !== 'ausfall' && u.st !== 'vor') {
      const A = ppTage(pv.plan, pv.done, pv.w, X).filter(d => d.m > 0 && !d.ausn && !d.erl), a = A.length ? A[A.length - 1] : null, key = a ? pv.w + '-' + a.i : '';
      if (a && q.amv !== key) { q.amv = key; u = {d:h, an:'ausfall', st:'aus', gr:!a.schl ? 'locker' : a.x.t === 'long' ? 'long' : 'schl', pw:pv.w, ti:a.i, typ:a.x.t}; }
    }
    /* Kandidaten in der Rangfolge P-24: Entlastung, mehrere Ausfälle, Blockbilanz hinter (Teil C), Ersatz, FTP, +10 % (Teil C) */
    let ers = null;
    if (frei && r.kand && !zwfEntlAus(r.kand)) kand.push(r.kand);
    if (voll) {
      const b = ppObj(q.b[S.wk - 1]) ? q.b[S.wk - 1] : null;
      kand.push(ppMehr(q, X, k), b && b.erg === 'hinter' ? ppBlockHinter(q, b) : null);
      ers = ppErsatz(q, X); if (ers && ers.art) kand.push(ers);
      kand.push(ppFtpKand(q, b), b && b.erg === 'voraus' ? ppPlusKand(q, b) : null);
    }
    /* P-9: derselbe Reiz kommt in dieser Woche wieder: Zeile statt Vorschlag, einmal */
    if (ers && ers.wieder != null && u.st !== 'vor') { q.bw = S.wk; q.amv = (S.wk - 1) + '-' + ers.i; u = {d:h, an:'ausfall', st:'aus', gr:'wieder', pw:S.wk - 1, ti:ers.i, typ:ers.typ, j:ers.wieder}; }
    /* F95: Nach einem gefahrenen Zwift-Rennen geht dessen Vorschlag vor, auch beim ersten Lauf und am selben Tag; ein schon offener bleibt stehen */
    const zk = zwfKand(q), zv = zk && zwfVIst(q.v) && q.v.st === 'offen' && q.v.rid === zk.rid && q.v.j === zk.j;
    const c = zk ? (zv ? null : zk) : kand.filter(Boolean).sort((a, b) => K.rang.indexOf(a.art) - K.rang.indexOf(b.art))[0] || null;
    if (c && (zk || ppFrei(q, c.art))) {
      const v = {...c, d:h, st:'offen'}; delete v.P; delete v.P0; delete v.ch; q.v = v;
      if (c.art === 'woche') q.cw = S.wk;
      if (c.art === 'ersatz') { q.bw = S.wk; q.amv = (S.wk - 1) + '-' + c.ai; }
      if ((c.art === 'ftp' || c.art === 'block' || c.art === 'plus') && ppObj(q.b[c.bw])) q.b[c.bw].vg = 1;
      if (c.art !== 'entl') u = {...u, d:h, st:'vor', gr:c.art === 'woche' ? 'mehrf' : c.art === 'ersatz' ? 'schl' : 'block', ...(c.art === 'ersatz' ? {an:'ausfall', typ:c.typ, j:c.j} : {})};
    } else if (u.st === 'vor') u.st = 'beob'; /* Entlastung heute nicht frei: nur Text, morgen neu prüfen */
    /* Nach angenommenem „+10 %“ und zu viel Belastung oder schnellem Fitness-Anstieg: Hinweis auf „Zurücknehmen“ (nur Text, kein zweiter Vorschlag) */
    if ((u.gr === 'last' || u.gr === 'fit') && ppObj(q.v) && q.v.art === 'plus' && q.v.st === 'ja' && ppVLive(q.v) && ppJaGilt(q.v)) u.pz = 1;
    /* Fachprüfung Runde 2: wartet eine Entlastung hinter einem anderen angenommenen Vorschlag, kommt wenigstens ein Rat (u.wt, nur Text) */
    else if ((u.gr === 'last' || u.gr === 'fit') && u.st === 'beob' && ppObj(q.v) && q.v.st === 'ja' && ppVLive(q.v) && ppJaGilt(q.v)) u.wt = 1;
    q.u = u; q.sig = sig; ppSt(true);
    const neu = sicht() !== vor; save(); return neu;
  } catch (e) { elog(e); return false; }
}
/* Nach Start, Tageswechsel, Rückkehr in die App und Fahrten-Import: prüfen und bei Änderung neu aufbauen */
function ppNach(anlass){ try { if (ppRun(anlass)) render(); } catch (e) { elog(e); } }

/* ---------- Annehmen und Zurücknehmen (nur nach Tipp; die Knöpfe stehen in 46d) ---------- */
const ppLog = (title, j, text) => { S.log = S.log || []; S.log.unshift({title, day:j, text}); if (S.log.length > 20) S.log.length = 20; };
/* Vorschlag ausführen. true, wenn der Plan geändert wurde. */
function ppTuJa(q, v){
  const p = S.p, j = v.j; if ((v.pw > 0 && v.pw !== S.wk) || zwfVWeg(v)) return false;
  if (v.art === 'entl') {
    const x = S.plan[j], lo = !!v.lk && HARD.includes(x ? x.t : ''); if (!x || S.done[j] || x.adapted || aeSig(x) !== v.sb || (!lo && !exeSoftOf(x))) return false;
    if (lo) { /* über 135 % Belastung: die harte Einheit wird zur lockeren Grundlage; „Zurücknehmen“ setzt die Einheit vorher (orig) exakt wieder ein */
      try { bkPre(`Vor dem Entlasten am ${DAYS[j]}`); } catch (e) { elog(e); }
      S.plan[j] = {...mvEasy(x), st:zwfVIst(v) ? `Locker in Zone 2 statt „${x.n}“, weil du ein Rennen gefahren bist.` : `Locker in Zone 2 statt „${x.n}“. Deine Belastung lag deutlich über dem Plan.`, tip:zwfVIst(v) ? '' : 'Danach läuft der Plan normal weiter.', ppE:1, ...(zwfVIst(v) ? {zwfR:v.rid} : {})}; flashIdx = j;
      ppLog('Plan-Abgleich: Einheit locker', j, zwfVIst(v) ? `„${x.n}“ am ${DAYS[j]} durch eine lockere Fahrt in Zone 2 ersetzt, nach Zustimmung. Du bist ein Rennen gefahren.` : `„${x.n}“ am ${DAYS[j]} durch eine lockere Fahrt in Zone 2 ersetzt, nach Zustimmung. Deine Belastung lag deutlich über dem Plan.`);
    }
    else if (HARD.includes(x.t)) mfSoften(j); /* vorhandener Weg mit eigenem Schnappschuss, Logbuch und Rückgängig (43d) */
    else { mfSnap(mfL('Einheit gekürzt.', 'Session shortened.')); const old = exeSoften(j); if (!old) return false; ppLog('Plan-Abgleich: Einheit gekürzt', j, `„${old.n}“ am ${DAYS[j]} gekürzt, nach Zustimmung. Deine Belastung lag deutlich über dem Plan.`); }
    if (!S.plan[j] || !S.plan[j].adapted) return false;
    v.sn = aeSig(S.plan[j]); v.at = Date.now(); return true;
  }
  if (v.art === 'ersatz') {
    const y = S.plan[j], n = v.neu; if (!y || !ppObj(n) || !(n.m > 0) || S.done[j] || j <= todayIdx() || aeSig(y) !== v.sb || (typeof v.ps === 'string' && !paSigEq(paSig(y), v.ps))) return false;
    const P = S.plan.slice(); P[j] = n; if (paCheck(P, S.plan, {w:S.wk}).warns.length) return false;
    try { bkPre(`Vor dem Tausch am ${DAYS[j]}`); } catch (e) { elog(e); }
    S.plan[j] = {...n, adapted:true, orig:y, ppE:1}; flashIdx = j;
    ppLog('Plan-Abgleich: Einheit getauscht', j, `„${n.n}“ ersetzt „${y.n}“ am ${DAYS[j]}, nach Zustimmung. Die Einheit aus der Vorwoche war ausgefallen, die Zahl der harten Einheiten bleibt gleich.`);
    v.sn = aeSig(S.plan[j]); v.bis = wkDay(S.wk, j); v.at = Date.now(); return true;
  }
  if (v.art === 'woche') {
    let r = ppMehr(q, ppCtx(), null, true); if (!r) return false;
    try { bkPre('Vor dem Anpassen der Woche'); } catch (e) { elog(e); }
    /* P-26: vorhandene Ausgleichs-Änderungen entfallen, mit Hinweis */
    const ag = ppAgWeg(v), at = Date.now();
    if (r.fw > 0) { /* Teil C: die Folgewoche, als Änderung der kommenden Woche */
      if (ag) r = ppMehr(q, ppCtx(), null, true); /* ohne den Ausgleich neu rechnen */
      if (!r || !(r.fw > 0) || !ppWocheTu(q, {pw:r.fw, von:r.von, auf:r.auf, P0:r.P0, P:r.P, ch:r.ch}, at, 'woche')) { ppAgHin(v); return false; }
      v.fw = r.fw; v.von = r.von; v.auf = r.auf; v.zm = r.zm; v.gz = r.gz; v.at = at; v.bis = wkDay(r.fw, 6);
      note(`Woche ${r.fw}: an das Gefahrene angepasst`, `Woche ${r.fw}: ${ppHm(r.auf)} statt ${ppHm(r.von)} Std., nach Zustimmung. Harte Einheiten bleiben, lockere werden kürzer oder entfallen.${ag ? ' Der eingeplante Ausgleich entfällt damit.' : ''}`, -1);
      return true;
    }
    r.ch.forEach(c => { q.aus.push({art:'woche', vat:at, pw:S.wk, i:c.i, vor:S.plan[c.i], sn:aeSig(r.P[c.i])}); S.plan[c.i] = r.P[c.i]; });
    v.von = r.von; v.auf = r.auf; v.zm = r.zm; v.gz = r.gz; v.at = at;
    note(`Woche ${S.wk}: an das Gefahrene angepasst`, `Diese Woche ${ppHm(r.auf)} statt ${ppHm(r.von)} Std., nach Zustimmung. Harte Einheiten bleiben, lockere werden kürzer oder entfallen.${ag ? ' Der eingeplante Ausgleich entfällt damit.' : ''}`, -1);
    return true;
  }
  if (v.art === 'ftp') {
    if (noPwr()) return false;
    const alt = (p.xTests || []).slice(); try { bkPre('Vor dem Einplanen eines Fitness-Checks'); } catch (e) { elog(e); }
    retest(S.wk - 1); /* plant den Check für die nächste Woche ein und schreibt ins Logbuch; der FTP selbst ändert sich nie ohne Zustimmung */
    v.tw = (p.xTests || []).find(x => !alt.includes(x)) || 0; v.at = Date.now(); return true;
  }
  if (v.art === 'block' || v.art === 'plus') {
    const b = ppObj(q.b[v.bw]) ? q.b[v.bw] : null, rechne = () => v.art === 'block' ? ppBlockPlan(q, b) : ppPlusPlan(); if (!b || !rechne()) return false;
    try { bkPre(v.art === 'block' ? 'Vor dem Anpassen der Folgewochen' : 'Vor dem Erhöhen des Umfangs'); } catch (e) { elog(e); }
    const ag = v.art === 'block' ? ppAgWeg(v) : 0, L = rechne() || [], at = Date.now(), wl = []; /* P-26; danach ohne den Ausgleich neu rechnen */
    L.forEach(e => { if (ppWocheTu(q, e, at, v.art)) wl.push({pw:e.pw, von:e.von, auf:e.auf}); });
    if (!wl.length) { ppAgHin(v); return false; }
    v.wl = wl; v.n = wl.length; v.von = wl[0].von; v.auf = wl[0].auf; v.at = at; v.bis = wkDay(wl[wl.length - 1].pw, 6);
    const a = wl[0].pw, z = wl[wl.length - 1].pw, wo = z > a ? `Woche ${a} bis ${z}` : `Woche ${a}`, su = k => ppHm(wl.reduce((m, x) => m + x[k], 0)), zeiten = `${wo}: ${z > a ? 'zusammen ' : ''}${su('auf')} statt ${su('von')} Std., nach Zustimmung.`;
    if (v.art === 'block') note(`${wo}: an das Gefahrene angepasst`, `${zeiten} Harte Einheiten bleiben, lockere werden kürzer oder entfallen.${ag ? ' Der eingeplante Ausgleich entfällt damit.' : ''}`, -1);
    else note(`${wo}: Umfang erhöht`, `${zeiten} Nur Grundlage und Long Ride werden länger, es kommt keine harte Einheit dazu.`, -1);
    return true;
  }
  return false;
}
/* Angenommene Änderung zurücknehmen: nur Einheiten, die seitdem unverändert und nicht erledigt sind. true, wenn etwas zurückgestellt wurde. */
function ppTuZurueck(q, v){
  const p = S.p, j = v.j, ok = x => !!x && typeof v.sn === 'number';
  if (v.art === 'entl' || v.art === 'ersatz') {
    const x = S.plan[j]; if (v.pw !== S.wk || !ok(x) || !x.orig || S.done[j] || aeSig(x) !== v.sn) return false;
    try { bkPre('Vor dem Zurücknehmen der Anpassung'); } catch (e) { elog(e); }
    S.plan[j] = x.orig; flashIdx = j; ppLog('Plan-Abgleich: Änderung zurückgenommen', j, `Am ${DAYS[j]} steht wieder „${x.orig.n}“.`); return true;
  }
  if (ppMehrWo(v)) return ppAllesZurueck(q, v); /* Teil C: Folgewochen, +10 %, Folgewoche nach mehreren Ausfällen */
  if (v.art === 'woche') {
    const L = q.aus.filter(e => ppObj(e) && e.vat === v.at && e.pw === S.wk && ppObj(e.vor) && S.plan[e.i] && !S.done[e.i] && aeSig(S.plan[e.i]) === e.sn);
    q.aus = q.aus.filter(e => !(ppObj(e) && e.vat === v.at)); if (!L.length) return false;
    try { bkPre('Vor dem Zurücknehmen der Anpassung'); } catch (e) { elog(e); }
    L.forEach(e => { S.plan[e.i] = e.vor; }); ppAgHin(v);
    note(`Woche ${S.wk}: Anpassung zurückgenommen`, 'Die Woche ist wieder so geplant wie vorher.', -1); return true;
  }
  if (v.art === 'ftp') {
    if (!(v.tw >= S.wk) || (p.res || {})[v.tw] || !(p.xTests || []).includes(v.tw)) return false;
    try { bkPre('Vor dem Zurücknehmen der Anpassung'); } catch (e) { elog(e); }
    p.xTests = (p.xTests || []).filter(x => x !== v.tw); S.d.xTests = p.xTests;
    note('Fitness-Check', `Der zusätzliche Check in Woche ${v.tw} ist wieder gestrichen.`, -2); return true;
  }
  return false;
}
