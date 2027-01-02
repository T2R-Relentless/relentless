/* ---------- F53: Coach kennt die Funktionen der App (Fachregeln claude/f53-fachregeln.md, K0–K3, Z1–Z4, V1–V7) ----------
   Unter einer Antwort von „Frag den Coach“ steht höchstens ein Verweis: ein fester Satz, was die Funktion leistet, und ein
   Knopf, der direkt zum Feld springt. Die KI wählt nur die Kennung (Feld funktion, Paket w4), Satz, Knopf und Sprungziel kommen
   von hier bzw. aus „Wusstest du schon?“ (DYK: Knopftext t[2], Aktion t[3], ausgeführt über dykRun, also nur die dort
   erlaubten Aufrufe). Gleiche Kennungen wie KI_WU_FN in netlify/functions/lib/coach-funktionen.mjs (Test).
   Verfügbarkeit (K0): ok() sagt, ob die Funktion beim Nutzer da ist; sonst führt alt zum Ersatz (z. B. Wetter an: Kleidung)
   oder es gibt keinen Knopf. Die Bedingung des DYK-Hinweises t[4] heißt nur „Hinweis zeigen“ und zählt hier nicht.
   Lokal ohne KI (V7): wenige Themen ohne Plan-Aktion (Reifendruck, Kleidung, Sicherung, Export) erkennt die App selbst; die
   Frage geht nicht an den Server und zählt nicht als Frage. Nichts davon wird gespeichert. */
const CO_FN = {
  tire:{z:'Der Reifendruckrechner schlägt einen Startwert für vorn und hinten vor.'},
  /* Wissen, Ernährung: eigenes Ziel (kein DYK-Hinweis), Abschnitt aufgeklappt und hervorgehoben */
  wvor:{z:'Was und wann du vor dem Training essen solltest, steht unter Wissen, auch für den Renntag.', k:'Vor dem Training', a:"coFnWissen('w-vor')"},
  wnach:{z:'Was und wie viel du nach dem Training essen solltest, steht unter Wissen – mit Mengen pro Kilogramm Körpergewicht.', k:'Nach dem Training', a:"coFnWissen('w-nach')"},
  clo:{z:'Unter „Kleidung“ steht, was du heute bei diesem Wetter anziehst.', tab:'clo'},
  wx:{z:'Mit eingeschaltetem Wetter richtet sich der Kleidungstipp nach der Vorhersage.', ok:() => !S.wx, alt:'clo'},
  fuel:{z:'Unter „Essen“ steht, was vor, während und nach der Einheit passt.', tab:'fuel'},
  feel:{z:'Unter „Befinden“ passt die App den Plan an deinen Zustand an.', tab:'feel'},
  hr:{z:'Mit deinem Puls prüft die App, ob lockere Fahrten locker waren.'},
  age:{z:'Mit deinem Geburtsdatum stimmt die App die Erholung auf dein Alter ab.'},
  hk:{z:'Hier trägst du FTP und Gewicht ein, statt sie schätzen zu lassen.'},
  tb:{z:'Mit dem Zeitbudget planst du je Jahreszeit unterschiedlich viel Training.'},
  vac:{z:'Trag Urlaub ohne Rad ein, dann plant die App die Pause ein.'},
  rz:{z:'Der Reisemodus passt den Plan an Reisen mit oder ohne Rad an.', ok:() => !rzOn(), alt:'rzwp'},
  shift:{z:'Hier verschiebst du den Planstart nach Pause oder Krankheit.'},
  day:{z:'Ist ein Tag nicht möglich, markierst du ihn in der Woche.'},
  move:{z:'Eine Einheit legst du in der Woche auf einen anderen Tag.'},
  variant:{z:'„Andere Variante“ tauscht eine Einheit gegen eine gleichwertige.'},
  woplan:{z:'In der Woche tauschst du Tage durch Halten und Ziehen, gesperrt wird in den Details des Tages.'},
  rd:{z:'An freien Tagen planst du eine freiwillige lockere Zusatzfahrt ein.'},
  commute:{z:'Pendelfahrten zur Arbeit trägst du in der Woche ein.', ok:() => isComm(S.p)},
  impcmp:{z:'Die Wochenbilanz zeigt, wie verpasste Einheiten ausgeglichen werden.', ok:() => impDykOk()},
  ms:{z:'Fitness-Checks messen deinen Stand, danach passt die App die Werte an.'},
  check:{z:'Der Plan-Check zeigt, ob der Plan zu deinem Ziel passt.'},
  subs:{z:'Hier trägst du alle Rennen der Saison mit Priorität ein.', ok:() => S.p.goal === 'event'},
  evedit:{z:'In der Event-Liste änderst du Datum oder Strecke eines Rennens.', ok:() => S.p.goal === 'event'},
  lim:{z:'Mit dem Zeitlimit des Events prüft der Plan-Check, ob du es schaffst.', ok:() => S.p.goal === 'event', alt:'check'},
  evall:{z:'Für jedes Rennen zeigt die App eine eigene Einschätzung.', ok:() => S.p.goal === 'event' && zwrOhne(S.p).length > 0},
  tpshort:{z:'Bei zwei wichtigen Rennen kurz nacheinander zeigt die Formkurve einen Vorschlag.', ok:() => !!tpShortEv(S.p)},
  form:{z:'Die Formkurve zeigt Fitness, Ermüdung und Form im Verlauf.'},
  pb:{z:'Unter Bestwerte siehst du deine besten Leistungen über kurze und lange Zeiten.'},
  mmprof:{z:'Das Leistungsprofil zeigt Stärken und Schwächen über alle Dauern.'},
  vo2:{z:'Unter VO2max schätzt die App deine Ausdauerobergrenze mit Spanne und Verlauf.'},
  tsslb:{z:'Im Logbuch siehst du die Trainingsbelastung je Woche im Vergleich zum Plan.'},
  logbook:{z:'Im Logbuch stehen alle Fahrten und Übungen mit Bewertung.'},
  up:{z:'Lade deine Fahrt hoch, dann bewertet die App die Umsetzung.'},
  trace:{z:'Die Fahrtbewertung zeigt den Verlauf mit dem Zielbereich der Einheit.', ok:() => !!lbLatestRated()},
  route:{z:'Jede GPS-Fahrt hat im Logbuch ein Höhenprofil mit Anstiegen.'},
  mfday:{z:'Bei zwei Fahrten an einem Tag wählst du, welche gewertet wird.', ok:() => (S.man || []).some(a => a && (a.day === iso(0) || a.day === iso(-1))), alt:'logbook'},
  ex:{z:'Kraftübungen sind mit Grafik und Ablauf erklärt.'},
  mob:{z:'Mobilitätsroutinen gibt es für vor und nach der Fahrt und fürs Büro.'},
  seq:{z:'Übungen laufen als Ablauf mit Tönen und Ansagen.'},
  sci:{z:'Unter Wissen erklärt die App Training, Ernährung und Erholung kurz.'},
  exp:{z:'Exportiere Einheiten in den Kalender oder zu Garmin und Zwift.'},
  fw:{z:'Das Wochenpaket lädt alle Einheiten der Woche aufs Garmin-Gerät.'},
  garmin:{z:'Mit Garmin Connect holt die App deine Fahrten selbst.', ok:() => !(S.gm && S.gm.mode)},
  imp:{z:'Ältere Garmin-Fahrten holst du für Formkurve und Bestwerte nach.', ok:() => !!gmMode()},
  backup:{z:'Speichere eine Sicherung, deine Daten liegen nur auf diesem Gerät.'},
  bkcloud:{z:'Die Sicherung in deiner Cloud bringt die Pläne auf ein anderes Gerät.'},
  plans:{z:'Unter „Meine Pläne“ legst du mehrere Pläne an und wechselst.'},
  coauto:{z:'Hier stellst du ein, ob der Coach kleine Entlastungen selbst übernimmt.', ok:() => coOn()},
  copu:{z:'Der Coach meldet sich auf Wunsch morgens mit einer Nachricht.', ok:() => coOn()},
  zwfr:{z:'Ein gefahrenes Zwift-Rennen kannst du an der Fahrt markieren oder die Markierung zurücknehmen.'}, /* F95 */
  zwr:{z:'Zwift-Rennen trägst du unter „Saison und Events“ ein, einmalig oder als Serie.'} /* F91: in jedem Plan */
};
/* Ziel eines Verweises: {id (gewählte Kennung), z (Satz), k (Knopftext), a (Aktion aus DYK)} oder null. Ersatz höchstens eine Stufe:
   ein Katalog-Eintrag mit eigenem Satz (wx → clo) bzw. nur das Sprungziel eines anderen Hinweises (rz → rzwp, Satz bleibt). */
function coFnZiel(id, tief){
  const f = Object.prototype.hasOwnProperty.call(CO_FN, id) ? CO_FN[id] : null; if (!f || !S.p) return null;
  let da = false; try { da = !f.ok || !!f.ok(); } catch (e) { elog(e); da = false; }
  const dyk = k => (typeof DYK !== 'undefined' ? DYK : []).find(t => t && t[0] === k && t[2] && t[3]) || null;
  if (!da) { if (!f.alt || tief) return null; if (CO_FN[f.alt]) return coFnZiel(f.alt, 1); const t = dyk(f.alt); return t ? {id, z:f.z, k:t[2], a:t[3]} : null; }
  if (f.a) return {id, z:f.z, k:f.k, a:f.a, tab:null};
  const t = dyk(id); return t ? {id, z:f.z, k:t[2], a:t[3], tab:f.tab || null} : null;
}
/* Z3, Z4: bei Abnehmen, Diät, Kalorien und Nahrungsergänzung nie ein Verweis (auch nicht auf FTP und Gewicht) */
const CO_FN_NIE = ['abnehm', 'abnahme', 'diät', 'kalorie', 'gewicht verlier', 'gewicht reduzier', 'abspeck', 'fasten', 'körperfett', '=wiegen', 'idealgewicht', 'wettkampfgewicht', 'lose weight', 'losing weight', 'weight loss', '=diet', '=dieting', 'calorie', 'fasting', 'body fat', '=weigh', 'race weight'];
/* frei: Wörter, die hier nicht als Nahrungsergänzung zählen (Eiweiß aus Mahlzeiten nach dem Training) */
const coFnNie = (frage, frei) => { try { const n = coKiN(frage), F = frei || []; return !!(coKiAny(n, CO_FN_NIE).length || coKiAny(n, CO_FN_PRAEP).length || coKiAny(n, CO_WU_SUPP.filter(w => !F.includes(w)).map(w => w.replace(/-/g, ' '))).length || coWuGesund(frage)); } catch (e) { elog(e); return true; } };
/* Wahl der App aus der Antwort der KI: Kennung aus dem Katalog und verfügbar; nie bei Vorschlag zum Übernehmen (V3), Rückfrage (V4),
   Absage aus Gesundheit oder Gewicht (Z3, Z4), Fitness ohne Zustimmung (dort steht schon „Einschalten“), schon im Gespräch (V1) und
   nicht auf die gerade offene Ansicht (V5) */
function coFnWahl(j, res, frage, faden){
  try {
    const id = j && typeof j.funktion === 'string' ? j.funktion : ''; if (!id || id === 'keine' || !res) return null;
    if (res.ok || res.gegen || res.typ === 'rueckfrage' || res.quelle === 'fitOhne' || coFnNie(frage, id === 'wnach' || id === 'wvor' ? ['protein', 'eiweiß'] : null)) return null; /* Gegenvorschlag hat schon „Übernehmen“ */
    if (['hk', 'wnach', 'mmprof'].includes(id) && coTpJung()) return null; /* F54, LF3: unter 18 keine Gewichts- und Mengenthemen (auch Watt pro Kilo im Leistungsprofil), auch nicht als Verweis */
    const z = coFnZiel(id); if (!z) return null;
    if ((faden || []).some(r => r && r.res && r.res.fn && (r.res.fn === id || r.res.fn === z.id))) return null;
    if (z.tab && heroTab === z.tab && !vw) return null;
    return id;
  } catch (e) { elog(e); return null; }
}
/* V7: lokale Erkennung für Themen ohne Plan-Aktion (Wortlisten DE und EN, Form wie coKiN). Ein Satz mit Plan-Wunsch, einem
   Absage-Thema (Z4) oder einem Gesundheitswort geht den normalen Weg. */
const CO_FN_LOKAL = [
  ['tire', ['reifendruck', 'luftdruck', 'reifen druck', 'tyre pressure', 'tire pressure', 'tyre pressures', '=psi']],
  ['clo', ['kleidung', 'was ziehe', 'was zieh ich', 'was soll ich anziehen', 'was anziehen', 'ziehe ich an', 'zieh ich an', '=anziehen', 'what to wear', 'what should i wear', 'what do i wear', 'clothing', '=clothes']],
  ['backup', ['datensicherung', '=sicherung', '=sicherungen', 'daten sichern', 'backup', '=back up']],
  ['exp', ['export']]]; /* Zwift und Kalender wählt die KI selbst (exp), lokal nur das eindeutige Wort */
const CO_FN_PLAN = ['kürz', 'verschieb', 'verleg', 'tausch', 'absag', 'ausfall', 'fällt aus', '=länger', '=leichter', '=frei', '=nicht', 'shorter', 'move', 'swap', '=skip', 'longer', 'easier', 'cancel', '=instead', 'statt'];
/* Essen vor bzw. nach dem Training → Wissen (unterwegs bleibt beim Verpflegungstext bzw. fuel) */
const CO_FN_ESS = ['essen', 'esse ', 'iss ', 'ernährung', 'eiweiß', 'protein', 'kohlenhydrat', 'mahlzeit', 'frühstück', '=eat', 'eating', 'food', 'nutrition', 'refuel', '=meal', 'breakfast'];
/* Präparate (Pulver, Shakes) sind Nahrungsergänzung: kein Verweis, normale Absage nach Z4 */
const CO_FN_PRAEP = ['*pulver', '*powder', '*whey', '*shake', '*isolat'];
const CO_FN_NACH = ['nach dem training', 'nach der fahrt', 'nach der einheit', 'nach dem fahren', 'nach dem radfahren', '=danach', 'after the ride', 'after training', 'after a ride', 'after riding', 'after the session', 'after my ride', 'post ride'];
const CO_FN_VOR = ['vor dem training', 'vor der fahrt', 'vor der einheit', 'vor dem rennen', 'before the ride', 'before training', 'before a ride', 'before riding', 'before the session', 'before my ride', 'before the race', 'pre ride'];
const CO_FN_UNTERWEGS = ['unterwegs', 'während', 'auf der fahrt', 'auf dem rad', 'during', 'on the bike', 'mid ride'];
function coFnEssen(frage){
  const n = coKiN(frage); if (!coKiAny(n, CO_FN_ESS).length || coKiAny(n, CO_FN_PRAEP).length || coKiAny(n, CO_FN_UNTERWEGS).length || coFnNie(frage, ['protein', 'eiweiß']) || coKiAny(n, CO_FN_PLAN).length) return null;
  return coKiAny(n, CO_FN_NACH).length ? 'wnach' : coKiAny(n, CO_FN_VOR).length ? 'wvor' : null;
}
/* Ersatz statt verworfenem KI-Text: lokal erkennbares Thema, nicht schon im Gespräch verwiesen */
function coFnErsatz(frage, faden){
  try { const id = coFnLokal(frage); return id && !(faden || []).some(r => r && r.res && r.res.fn === id) ? id : null; } catch (e) { elog(e); return null; }
}
/* F54: ohneEssen (Paket w5): Essen vor und nach dem Training beantwortet die KI selbst (Thema ernaehrung) */
function coFnLokal(frage, ohneEssen){
  try {
    const es = ohneEssen ? null : coFnEssen(frage); if (es) return coFnZiel(es) && !(es === 'wnach' && coTpJung()) ? es : null; if (ohneEssen && coFnEssen(frage)) return null;
    const n = coKiN(frage); if (coFnNie(frage) || coKiAny(n, CO_FN_PLAN).length) return null;
    const hit = CO_FN_LOKAL.find(([, W]) => coKiAny(n, W).length); if (!hit) return null;
    return coFnZiel(hit[0]) ? hit[0] : null;
  } catch (e) { elog(e); return null; }
}
/* Satz und Knopf unter Antwort bzw. Absage (Nebenknopf in Coach-Lila, höchstens einer) */
/* satz (F54 Teil 2, D4): eigener Satz statt des Katalogsatzes, '' = nur der Knopf */
function coFnUi(id, satz){
  const z = id ? coFnZiel(id) : null; if (!z) return ''; const t = satz == null ? z.z : satz;
  return `<div class="mt-3" id="fx-cofn">${t ? `<p class="text-sm">${esc(t)}</p>` : ''}<div class="${t ? 'mt-2' : ''}"><button class="ghost cofn text-sm" onclick="coWuFn('${ja(id)}')"><span>${esc(z.k)}</span><span aria-hidden="true" style="display:flex">${svgI('<path d="M9 6l6 6-6 6"/>', 16)}</span></button></div></div>`;
}
/* Sprung in „Wissen“: Gruppe wählen, Abschnitt aufklappen, hinscrollen und hervorheben */
function coFnWissen(id){ if (!/^w-[a-z]+$/.test(String(id || ''))) return; wOpen(id); dykFocus(id); }
DYK_FN.coFnWissen = a => coFnWissen(a);
/* Tipp auf den Knopf: Kennung erneut gegen Katalog und Verfügbarkeit prüfen, Feld schließen, zum Ziel springen (nur erlaubte Aufrufe) */
function coWuFn(id){
  const z = coFnZiel(String(id || '')); if (!z) return;
  coWuSt = {st:'leer', txt:'', open:false};
  coFnGo(z);
}
/* F64: Sprung zu einem geprüften Ziel aus coFnZiel (gemeinsam für Coach und App-Suche auf „Mehr“) */
function coFnGo(z){
  if (!z) return;
  try { String(z.a).split(';').map(x => x.trim()).filter(Boolean).forEach(dykRun); } catch (e) { elog(e); }
  if (z.tab) { vw = null; render(); dykFocus('fx-hp-' + z.tab); } /* Kleidung, Essen, Befinden: genau dieser Abschnitt der Heute-Karte (eigene ID) */
}
