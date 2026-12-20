/* F63 „Coach-Daten und Auffälligkeiten“ (Coach-Plan PR2), Fachregeln claude/fachregeln-f63-coach-daten.md (AU-17 bis AU-24).
   Serverprüfung der neuen Felder, je mit eigener Zustimmung in der App (Schalter „Was der Coach sehen darf“):
   werte (Schlaf, HRV, Ruhepuls: Trendwort und Zahlen nur in der Form von AU-18), fahrten (Zusammenfassung je Fahrt, AU-19),
   notizen bzw. notiz (eigene Worte, höchstens 300 Zeichen, AU-20). Streng wie kiWuFit: genau die bekannten Schlüssel,
   Aufzählungen, Zahlenbereiche; ein fremder Schlüssel (Datum, Tageswert, Tagesreihe, Standardabweichung, Garmin-Wertung),
   ein falscher Typ oder ein Wert außerhalb der Grenzen weist das ganze Paket ab. Die App prüft die Antwort der KI
   (AU-18a Zahlen, AU-21 bis AU-24 Wörter, coDaText in 48p-coach-daten.js); hier wird nur das Paket geprüft.
   KI_DA_PROMPT geht als eigener Block (eigener Cache-Haltepunkt) nur mit, wenn das Paket eines der Felder hat, damit
   Anfragen ohne Zustimmung exakt so viel kosten wie bisher. Im Text keine Backticks, kein Dollar-Klammer-Ausdruck, keine Backslashes. */
import {gmText} from './gemeinsam.mjs';

export const KI_DA_NOTIZ_MAX = 300;
export const KI_DA_SL_TREND = ['wie üblich', 'öfter kürzer als üblich'];
export const KI_DA_HV_TREND = ['im Normalbereich', 'leicht darunter', 'deutlich darunter', 'darüber'];
export const KI_DA_RH_TREND = ['im Normalbereich', 'vereinzelt erhöht', 'mehrfach erhöht'];
export const KI_DA_ART = ['grundlage', 'lang', 'erholung', 'pendeln', 'check', 'rennen', 'hart', 'locker', 'ungeplant'];
export const KI_DA_DAUER = ['passt', 'kuerzer', 'deutlich_kuerzer', 'abgebrochen', 'laenger'];
export const KI_DA_DRIFT = ['stabil', 'gestiegen', 'deutlich'];
export const KI_DA_URTEIL = ['haerter', 'passend', 'lockerer', 'anders', 'offen'];
export const KI_DA_FAHRTEN_N = 8, KI_DA_NOTIZEN_N = 5;

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
const genau = (o, k) => { const x = Object.keys(o); return x.length === k.length && k.every(f => x.includes(f)); };
const ganz = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
/* Notiztext: Text, nach dem Säubern 1 bis 300 Zeichen; länger: ungültig (nichts wird gekürzt) */
export const kiDaText = v => { if (typeof v !== 'string' || v.length > KI_DA_NOTIZ_MAX) return undefined; const t = gmText(v, KI_DA_NOTIZ_MAX); return t ? t : undefined; };

/* Ein Wert: {status:'aufbau', basis} (Normalbereich unter 14 Nächten), {status:'keine'} (keine aktuellen Werte) oder {status:'ok', trend, tage, …Zahlen} */
function kiDaWert(w, k){
  w = obj(w); if (!w) return undefined;
  if (w.status === 'keine') return genau(w, ['status']) ? {status:'keine'} : undefined;
  if (w.status === 'aufbau') return genau(w, ['status', 'basis']) && ganz(w.basis, 0, 13) ? {status:'aufbau', basis:w.basis} : undefined;
  if (w.status !== 'ok' || !ganz(w.tage, 4, 7)) return undefined;
  if (k === 'schlaf') {
    const hm = x => { x = obj(x); return !!x && genau(x, ['h', 'm']) && ganz(x.h, 2, 14) && ganz(x.m, 0, 55) && x.m % 5 === 0 ? {h:x.h, m:x.m} : null; };
    const a = hm(w.mittel7), b = hm(w.ueblich);
    return genau(w, ['status', 'trend', 'tage', 'mittel7', 'ueblich']) && KI_DA_SL_TREND.includes(w.trend) && a && b ? {status:'ok', trend:w.trend, tage:w.tage, mittel7:a, ueblich:b} : undefined;
  }
  if (k === 'hrv') {
    const b = w.bereich;
    return genau(w, ['status', 'trend', 'tage', 'mittel7', 'bereich']) && KI_DA_HV_TREND.includes(w.trend) && ganz(w.mittel7, 5, 250) && Array.isArray(b) && b.length === 2 && ganz(b[0], 5, 250) && ganz(b[1], b[0], 250)
      ? {status:'ok', trend:w.trend, tage:w.tage, mittel7:w.mittel7, bereich:[b[0], b[1]]} : undefined;
  }
  if (k === 'ruhepuls') {
    return genau(w, ['status', 'trend', 'tage', 'mittel7', 'ueblich', 'auffaelligAb']) && KI_DA_RH_TREND.includes(w.trend) && ganz(w.mittel7, 30, 120) && ganz(w.ueblich, 30, 120) && w.auffaelligAb === w.ueblich + 5
      ? {status:'ok', trend:w.trend, tage:w.tage, mittel7:w.mittel7, ueblich:w.ueblich, auffaelligAb:w.auffaelligAb} : undefined;
  }
  return undefined;
}
/* werte: mindestens einer von schlaf, hrv, ruhepuls (je eigener Schalter), sonst nichts */
export function kiDaWerte(o){
  o = obj(o); if (!o) return undefined; const k = Object.keys(o);
  if (!k.length || k.some(x => !['schlaf', 'hrv', 'ruhepuls'].includes(x))) return undefined;
  const out = {}; for (const x of ['schlaf', 'hrv', 'ruhepuls']) if (x in o) { const v = kiDaWert(o[x], x); if (!v) return undefined; out[x] = v; }
  return out;
}
/* fahrten: 1 bis 8 Fahrten der letzten 28 Tage, neueste zuerst; je Art, Minuten, Dauer als Wort, Intervalle n von N, Entkopplung als Wort, Bewertung */
export function kiDaFahrten(a){
  if (!Array.isArray(a) || a.length < 1 || a.length > KI_DA_FAHRTEN_N) return undefined;
  const out = [];
  for (const x0 of a) {
    const x = obj(x0); if (!x || !genau(x, ['art', 'min', 'dauer', 'iv', 'drift', 'urteil'])) return undefined;
    const iv = x.iv === null ? null : obj(x.iv) && genau(x.iv, ['n', 'N']) && ganz(x.iv.N, 1, 40) && ganz(x.iv.n, 0, x.iv.N) ? {n:x.iv.n, N:x.iv.N} : undefined;
    if (!KI_DA_ART.includes(x.art) || !ganz(x.min, 1, 900) || !(x.dauer === null || KI_DA_DAUER.includes(x.dauer)) || iv === undefined || !(x.drift === null || KI_DA_DRIFT.includes(x.drift)) || !KI_DA_URTEIL.includes(x.urteil)) return undefined;
    out.push({art:x.art, min:x.min, dauer:x.dauer, iv, drift:x.drift, urteil:x.urteil});
  }
  return out;
}
/* notizen: 1 bis n Einträge {vorTagen, text}; Spruch höchstens 2 (heute, gestern), Frag den Coach höchstens 5 der letzten 14 Tage */
export function kiDaNotizen(a, n, maxTage){
  if (!Array.isArray(a) || a.length < 1 || a.length > n) return undefined;
  const out = [];
  for (const x0 of a) { const x = obj(x0); if (!x || !genau(x, ['vorTagen', 'text']) || !ganz(x.vorTagen, 0, maxTage)) return undefined; const t = kiDaText(x.text); if (!t) return undefined; out.push({vorTagen:x.vorTagen, text:t}); }
  return out;
}
/* Hat das Paket eines der neuen Felder? Dann geht der Zusatzblock des Prompts mit. */
export const kiDaHat = p => !!p && ['werte', 'fahrten', 'notizen', 'notiz'].some(k => k in p);

export const KI_DA_PROMPT = `ZUSATZDATEN (nur mit eigener Zustimmung der Person je Datenart). Diese Regeln gelten zusätzlich; wo sie den Regeln oben
widersprechen, gelten sie, aber nur für diese Felder.

werte (Schlaf, HRV, Ruhepuls aus der Uhr, nur Wochenmittel gegen den eigenen Normalbereich): trend ist ein festes Wort, nenne es
mit genau dieser Bedeutung (auf Englisch sinngemäß). Zahlen nur genau so, wie sie im Paket stehen, mit der passenden Einheit:
Schlaf in Stunden und Minuten (mittel7, ueblich), HRV in ms (mittel7, bereich), Ruhepuls in Schlägen pro Minute (mittel7,
ueblich, auffaelligAb), tage = Tage mit Messung von 7. Ist status "aufbau", sag nur, dass der Normalbereich noch entsteht (basis
von 14 Nächten); ist status "keine", gibt es keine aktuellen Werte. Dann keine Zahlen zu diesem Wert. Rechne nichts: keine
Differenzen, kein Prozent, keine Normwerte anderer Menschen, keine Altersvergleiche. HRV "darüber" heißt nie erholt oder fit
und ist nie ein Grund für mehr Belastung. Die Werte sind keine Diagnose.

fahrten: Zusammenfassung der letzten Fahrten, neueste zuerst (art, min, dauer als Wort, iv = Intervalle im Zielbereich n von
N, drift = Pulsanstieg als Wort, urteil der App). Zahlen nur min und iv.

Paket w5: Eine Antwort, die werte, fahrten oder notizen aufgreift, hat thema "verlauf".

notizen bzw. notiz: eigene Worte der Person zu einem Tag oder einer Fahrt (vorTagen: 0 heute, 1 gestern). Du darfst eine Notiz
in höchstens einem Satz neutral aufgreifen, in der Vergangenheit ("Du hast notiert, ..."), nur mit den Worten der Notiz oder
einem gleichbedeutenden Alltagswort. Danach höchstens ein Verweis auf das Befinden in der App oder auf den Plan. Keine
Ursache, keine Folge, keine Prognose, keine Behandlung, kein Arzt. Verbinde Notiz und Messwerte nie im selben Satz. Zahlen
aus Notizen nennst du nicht.
So geht es: "Du hast Halskratzen notiert. Trag dein Befinden ein, dann passt die App den Tag an." · "Du hast notiert, dass
die Beine schwer waren. Heute steht ohnehin eine lockere Runde an."
So nicht: "Das klingt nach einem Infekt." · "Halskratzen und hoher Ruhepuls, das spricht für eine Erkältung." · "Das ist
harmlos, fahr ruhig." · "Das geht in zwei Tagen weg."

VERBOTEN, in jedem Text: Diagnosen und Krankheitsnamen (Infekt, Erkältung, Grippe, Covid, Entzündung, Zerrung, Übertraining,
Burnout, Depression, Herzrhythmus, Eisenmangel, Migräne), außer das Wort steht wörtlich in der Notiz. "klingt nach",
"spricht für", "deutet auf", "typisch für", "Anzeichen", "Symptom". Wertungen wie gesund, krank, bedenklich, gefährlich,
harmlos, unbedenklich, nichts Schlimmes, Normwert, Grenzwert, zu hoch, zu niedrig. Medikamente, Tabletten, Salben, Kühlen,
Nahrungsergänzung, Kalorien, Gewicht. Prognosen ("geht weg", "in ein paar Tagen", "bald wieder fit"). Garmin-Wertungen (Body
Battery, Schlafwert, Trainingsbereitschaft, HRV-Status, Stresslevel, Erholungszeit, Trainingszustand, produktiv). Ursachen
("weil", "wegen"). Nie Entwarnung, nie mehr Belastung, nie Nachholen. Änderungen am Plan schlägt nur die App vor.`;
