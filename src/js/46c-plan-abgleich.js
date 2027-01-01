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
     aus  Liste angewandter Änderungen für „Zurücknehmen“ (Teil B/C)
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
  fitAnst:7, fitAnstVorsicht:5,  /* Fitness-Anstieg über 7 Tage; +5 bei rdMinShould(p) === 2 */
  entlStd:48,                    /* nächste harte Einheit innerhalb 48 Stunden */
  /* P-8 Rangfolge der Schlüsseleinheiten über die Wochengrenze */
  rangAufbau:['vo2', 'thr', 'sst'], rangBasis:['sst', 'thr', 'vo2'],
  /* P-10 kein Ersatz-Vorschlag */
  ersatzEvWochen:2,      /* letzte 2 Wochen vor dem A-Event */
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
  z3Min:3, z3Unter:2,            /* Z3 mindestens 3 bewertete harte Einheiten, ab 2 unter Ziel: hinter */
  z4Plus:3, z4Minus:-5,          /* Z4 FTP aus Fahrten in % */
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
/* Speicher lesen. Ohne Parameter wird nichts angelegt und nichts verändert (für render): null, wenn es keinen Stand gibt.
   ppSt(true) legt den Stand an, bringt alte Formen in Ordnung und begrenzt die Listen (nur beim Schreiben aufrufen). */
function ppSt(neu){
  const p = S && S.p; if (!p) return null;
  if (!ppObj(p.pp)) { if (!neu) return null; p.pp = {}; }
  const q = p.pp; if (!neu) return q;
  if (typeof q.sig !== 'string') q.sig = '';
  if (!(q.wk > 0)) q.wk = 0;
  if (!ppObj(q.u) || !PP_ST.includes(q.u.st)) q.u = null;
  if (!ppObj(q.v) || !PP_ART.includes(q.v.art) || !PP_VST.includes(q.v.st)) q.v = null;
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
function ppV(){ const q = ppSt(), v = q && q.v; return ppObj(v) && PP_ART.includes(v.art) && PP_VST.includes(v.st) ? v : null; }
function ppW(w){ const q = ppSt(), r = q && ppObj(q.w) ? q.w[w] : null; return ppObj(r) ? r : null; }
function ppB(w){
  const q = ppSt(); if (!q || !ppObj(q.b)) return null;
  const k = w != null ? w : Object.keys(q.b).filter(x => ppObj(q.b[x]) && +x > 0).sort((a, b) => a - b).pop(), r = k != null ? q.b[k] : null;
  return ppObj(r) && PP_ERG.includes(r.erg) ? r : null;
}
/* Gemeinsamer Einstieg (Teil B): anlass 'start' | 'fahrt' | 'tag'. In Teil A nur das Gerüst, es ändert nichts. */
function ppRun(anlass){
  try { if (!S.p || !S.plan || !hasStarted(S.p)) return null; return ppSt(); } catch (e) { elog(e); return null; }
}
