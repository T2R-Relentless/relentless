/* Kern von /api/coach-wunsch (F41 „Coach versteht Wünsche als Satz“), Regeln: claude/f41-fachregeln.md (Paket und
   Schnittstelle). Nutzt Team-Code, Budget, Grenzen und den KI-Aufruf aus lib/coach.mjs (kiAnfrageMit) mit eigenem
   Prompt, eigenem Antwortschema, eigener Formprüfung und eigener Gerätegrenze (KI_WU_MAXN je Gerät und Kalenderwoche, UTC). Das Monatsbudget
   teilt sich der Wunsch mit dem Spruch (gleicher Zähler). An die KI geht nur Systemprompt + bereinigtes Paket w1, ohne IP,
   Geräte-Kennung und Team-Code. Die KI liefert nur {aktion, tag, nach, minuten, thema, grund}; ob die Aktion gilt, prüft und
   rechnet die App (W1 bis W12, bei verlaengern und zusatz V1 bis V12 mit den Obergrenzen). Gesundheitswörter fängt die App vor dem Senden ab.
   Fragen (Abschnitt „Antworten auf Fragen“, F1–F7): aktion 'antwort' mit thema (plan, wissen, verpflegung, ablehnen) und
   der Antwort in grund. Bei allen anderen Aktionen ist thema 'plan' und zählt nicht. Die App prüft die Antwort selbst
   (coWuAntwort), zeigt bei verpflegung immer ihren festen Text und ändert auf eine Antwort hin nie den Plan. */
import {gmText, gmRate, GmFehler, GM_MAX} from './gemeinsam.mjs';
import {kiAnfrageMit, KI_FS_TREND, KI_FS_FORM, KI_FS_PHASE} from './coach.mjs';
import {KI_WU_PROMPT, KI_WU_PROMPT_W5, KI_WU_PROMPT_A2, KI_WU_PROMPT_WIS, KI_F1_PROMPT} from './coach-wunsch-prompt.mjs';
import {KI_FAKTEN_TXT, KI_FAKTEN_TXT_U18} from './coach-fakten.mjs';
import {KI_WU_FN_IDS} from './coach-funktionen.mjs';
import {kiDaWerte, kiDaFahrten, kiDaNotizen, kiDaText, kiDaHat, KI_DA_PROMPT, KI_DA_NOTIZEN_N} from './coach-daten.mjs';

const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const KI_WU_AKTIONEN = ['kuerzen', 'tauschen', 'verschieben', 'locker', 'leichter', 'tag_frei', 'reise', 'check_verschieben', 'erholungswoche', 'verlaengern', 'zusatz', 'nicht_pendeln', 'doch_pendeln', 'tag_wieder', 'rueckfrage', 'antwort', 'keine'];
/* F44: Kandidaten einer Rückfrage sind nur Plan-Aktionen (keine Antwort, keine weitere Rückfrage) */
export const KI_WU_OPT_AKT = KI_WU_AKTIONEN.filter(a => !['rueckfrage', 'antwort', 'keine'].includes(a));
export const KI_WU_OPT_N = 3;
export const KI_WU_THEMEN = ['plan', 'wissen', 'verpflegung', 'ablehnen', 'fitness'];
export const KI_WU_TAGE = ['keiner', ...WD.map(d => 'diese:' + d), ...WD.map(d => 'naechste:' + d)];
/* F53: höchstens ein Verweis auf eine App-Funktion (Katalog lib/coach-funktionen.mjs), sonst 'keine' */
export const KI_WU_FN_ENUM = ['keine', ...KI_WU_FN_IDS];
/* F44: optionen ist immer Pflicht (sonst leeres Array); 2 bis 3 Kandidaten nur bei aktion rueckfrage */
export const KI_WU_SCHEMA = {type:'object', properties:{aktion:{type:'string', enum:KI_WU_AKTIONEN}, tag:{type:'string', enum:KI_WU_TAGE}, nach:{type:'string', enum:KI_WU_TAGE},
  minuten:{type:'integer'}, thema:{type:'string', enum:KI_WU_THEMEN}, grund:{type:'string'}, funktion:{type:'string', enum:KI_WU_FN_ENUM},
  optionen:{type:'array', items:{type:'object', properties:{aktion:{type:'string', enum:KI_WU_OPT_AKT}, tag:{type:'string', enum:KI_WU_TAGE}, nach:{type:'string', enum:KI_WU_TAGE}, minuten:{type:'integer'}},
    required:['aktion', 'tag', 'nach', 'minuten'], additionalProperties:false}}}, required:['aktion', 'tag', 'nach', 'minuten', 'thema', 'grund', 'funktion', 'optionen'], additionalProperties:false};
/* F54: Schema für Paket w5: neue Themen und mehr (Pflichtfeld, leer außer bei aktion antwort) */
export const KI_WU_SCHEMA5 = {...KI_WU_SCHEMA, properties:{...KI_WU_SCHEMA.properties, thema:{type:'string', enum:['plan', 'wissen', 'verpflegung', 'ablehnen', 'fitness', 'ernaehrung', 'material', 'technik', 'fahrt', 'verlauf']}, mehr:{type:'string'}},
  required:[...KI_WU_SCHEMA.required, 'mehr']};
/* F74: Schema für Paket w4 mit wis (Wissensantworten): wie w4, dazu thema ernaehrung und mehr. w5 hat beides schon. */
export const KI_WU_THEMEN_WIS = [...KI_WU_THEMEN, 'ernaehrung'];
export const KI_WU_SCHEMA_WIS = {...KI_WU_SCHEMA, properties:{...KI_WU_SCHEMA.properties, thema:{type:'string', enum:KI_WU_THEMEN_WIS}, mehr:{type:'string'}}, required:[...KI_WU_SCHEMA.required, 'mehr']};
/* F54 Teil 2 (Version 242, Fachregeln PU0–PU6): Planänderungen. Nur, wenn die App sie mit akt2:true im Paket w4 oder w5 ankündigt;
   ältere Apps schicken das Feld nie und bekommen Schema, Prompt und Antwort exakt wie bisher. Neue Aktionen: woche_umbau (bis zu 4
   vorhandene Einzelaktionen in schritte, eine Woche), termin_verschieben (event aus events und datum: MM-TT oder Verschiebung +N/-N
   Tage), ziel_aendern (nur Verweis) und erholung_schieben (richtung vor oder zurueck). Ob etwas gilt, prüft und rechnet die App. */
export const KI_WU_AKT2 = ['woche_umbau', 'termin_verschieben', 'ziel_aendern', 'erholung_schieben'];
export const KI_WU_AKTIONEN2 = [...KI_WU_AKTIONEN.filter(a => !['rueckfrage', 'antwort', 'keine'].includes(a)), ...KI_WU_AKT2, 'rueckfrage', 'antwort', 'keine'];
export const KI_WU_SCHRITT = ['kuerzen', 'tauschen', 'verschieben', 'locker', 'leichter', 'tag_frei', 'check_verschieben'], KI_WU_SCHRITT_N = 4;
export const KI_WU_EV = ['keins', 'haupt', 'z1', 'z2', 'z3', 'z4', 'z5', 'z6'], KI_WU_RICHTUNG = ['keine', 'vor', 'zurueck'];
const KI_WU_DATUM = /^(?:(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])|[+-](\d{1,3}))$/;
export const kiWuDatumOk = d => { if (d === '') return true; const m = KI_WU_DATUM.exec(String(d)); return !!m && (m[3] == null || (+m[3] >= 1 && +m[3] <= 365)); };
const KI_WU_SCHRITT_SCHEMA = {type:'object', properties:{aktion:{type:'string', enum:KI_WU_SCHRITT}, tag:{type:'string', enum:KI_WU_TAGE}, nach:{type:'string', enum:KI_WU_TAGE}, minuten:{type:'integer'}},
  required:['aktion', 'tag', 'nach', 'minuten'], additionalProperties:false};
/* Schema mit akt2: dieselben Felder wie bisher (w4 bzw. w5), dazu schritte, event, datum und richtung (immer da, leer bzw. keins/keine) */
const kiWuSchema2 = b => ({...b, properties:{...b.properties, aktion:{type:'string', enum:KI_WU_AKTIONEN2}, schritte:{type:'array', items:KI_WU_SCHRITT_SCHEMA}, event:{type:'string', enum:KI_WU_EV}, datum:{type:'string'}, richtung:{type:'string', enum:KI_WU_RICHTUNG}},
  required:[...b.required, 'schritte', 'event', 'datum', 'richtung']});
export const KI_WU_FELDER = ['aktion', 'tag', 'nach', 'minuten', 'thema', 'grund'];
export const KI_WU_ART = ['ruhetag', 'locker', 'hart', 'lang', 'check', 'event', 'pendeln', 'frei']; /* pendeln: Pendeltag; frei: selbst gesperrter Tag (Korrektur 30.11.2026) */
export const KI_WU_MAX = 300; /* F65: vorher 140; gesprochene Sätze sind länger (gleich CO_WU_TXT in der App) */

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
/* ---------- F43: Fitness-Steckbrief fit (nur in w2, nur mit Zustimmung in der App), Fachregeln FS1–FS14 ----------
   Streng: genau die bekannten Felder, Aufzählungen, Zahlenbereiche, höchstens 1 KB. Ein unbekanntes Feld (etwa Ruhepuls,
   HRV, Schlaf, Gewicht, Befinden) oder ein Wert außerhalb der Grenzen weist das ganze Paket ab. */
export const KI_FS_MAX = 1024;
const KI_FS_KEYS = ['v', 'stufe', 'pause', 'trend', 'form', 'ftp', 'umfang', 'erfuellung', 'bestwerte', 'plan'];
const genau = (o, k) => { const x = Object.keys(o); return x.length === k.length && k.every(f => x.includes(f)); };
const ganz = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const fsPlan = p => { p = obj(p); if (!p || !genau(p, ['phase', 'woche', 'wochenGesamt', 'eventInTagen', 'eventArt', 'startForm'])) return null;
  const ok = (p.phase === null || KI_FS_PHASE.includes(p.phase)) && (p.woche === null || ganz(p.woche, 1, 104)) && (p.wochenGesamt === null || ganz(p.wochenGesamt, 1, 104))
    && (p.eventInTagen === null || ganz(p.eventInTagen, 0, 730)) && ['rennen', 'event', 'keins'].includes(p.eventArt) && (p.startForm === null || ['frisch', 'ausgeruht'].includes(p.startForm));
  return ok ? {phase:p.phase, woche:p.woche, wochenGesamt:p.wochenGesamt, eventInTagen:p.eventInTagen, eventArt:p.eventArt, startForm:p.startForm} : null; };
const fsFtp = f => { if (f === null) return null; f = obj(f); if (!f || !genau(f, ['watt', 'alterWochen', 'quelle', 'alt'])) return undefined;
  return ganz(f.watt, 50, 600) && f.watt % 5 === 0 && ganz(f.alterWochen, 0, 520) && ['check', 'eingabe', 'geschaetzt'].includes(f.quelle) && typeof f.alt === 'boolean' ? {watt:f.watt, alterWochen:f.alterWochen, quelle:f.quelle, alt:f.alt} : undefined; };
const fsUmfang = u => { if (u === null) return null; u = obj(u); if (!u || !genau(u, ['stdWoche', 'trend', 'geschaetzt']) || !Array.isArray(u.stdWoche) || u.stdWoche.length < 1 || u.stdWoche.length > 4) return undefined;
  const ok = u.stdWoche.every(h => typeof h === 'number' && h >= 0 && h <= 60 && Number.isInteger(h * 2)) && (u.trend === null || ['mehr', 'gleich', 'weniger'].includes(u.trend)) && typeof u.geschaetzt === 'boolean';
  return ok ? {stdWoche:[...u.stdWoche], trend:u.trend, geschaetzt:u.geschaetzt} : undefined; };
const fsErf = e => { if (e === null) return null; e = obj(e); if (!e || !genau(e, ['erledigt', 'geplant'])) return undefined;
  return ganz(e.geplant, 4, 200) && ganz(e.erledigt, 0, e.geplant) ? {erledigt:e.erledigt, geplant:e.geplant} : undefined; };
const fsBest = b => { if (b === null) return null; b = obj(b); if (!b) return undefined; const k = Object.keys(b); if (!k.length || k.some(x => !['s5', 'm1', 'm5', 'm20'].includes(x))) return undefined;
  const out = {}; for (const x of k) { const v = obj(b[x]); if (!v || !genau(v, ['watt', 'neu28']) || !ganz(v.watt, 50, 2500) || v.watt % 5 !== 0 || typeof v.neu28 !== 'boolean') return undefined; out[x] = {watt:v.watt, neu28:v.neu28}; }
  return out; };
/* Ergebnis: bereinigter Steckbrief oder undefined (ungültig) */
export function kiWuFit(f){
  f = obj(f); if (!f || f.v !== 1 || JSON.stringify(f).length > KI_FS_MAX) return undefined;
  const plan = fsPlan(f.plan); if (!plan) return undefined;
  if (f.stufe === 'neu') return genau(f, ['v', 'stufe', 'plan']) ? {v:1, stufe:'neu', plan} : undefined; /* FS11: nur der Plan-Block */
  if (!genau(f, KI_FS_KEYS) || !['kurz', 'erste', 'voll'].includes(f.stufe) || typeof f.pause !== 'boolean') return undefined;
  if (!(f.trend === null || KI_FS_TREND.includes(f.trend)) || !(f.form === null || KI_FS_FORM.includes(f.form))) return undefined;
  const ftp = fsFtp(f.ftp), umfang = fsUmfang(f.umfang), erfuellung = fsErf(f.erfuellung), bestwerte = fsBest(f.bestwerte);
  if ([ftp, umfang, erfuellung, bestwerte].includes(undefined)) return undefined;
  return {v:1, stufe:f.stufe, pause:f.pause, trend:f.trend, form:f.form, ftp, umfang, erfuellung, bestwerte, plan};
}
/* ---------- F43: Nachfragen, Verlauf verlauf (nur in w2) ----------
   Höchstens KI_WU_VL_N frühere Runden desselben Fadens: {f (Satz, 1 bis 140 Zeichen), aktion, tag, nach, minuten, thema
   (Aufzählungen wie das Schema), g (angezeigter Text, höchstens 200 Zeichen)}, zusammen höchstens KI_WU_VL_MAX Bytes.
   Genau diese Schlüssel; ein fremder Schlüssel, ein zu langer Text, ein falscher Typ oder zu viele Einträge weisen das ganze
   Paket ab (nichts wird gekürzt). Eine Fitness-Antwort mit Text nur zusammen mit dem Steckbrief fit. */
export const KI_WU_VL_N = 2, KI_WU_VL_MAX = 2048;
/* F54: Paket w5 (nur mit der erweiterten Zustimmung in der App): bis zu 6 frühere Runden je Faden, angezeigter Text bis 300 Zeichen
   (Kernaussage und ein Satz), zusammen höchstens 4 KB; Themen auch ernaehrung, material, technik, fahrt, verlauf. w2–w4 unverändert. */
export const KI_WU_VL_N5 = 6, KI_WU_VL_MAX5 = 4096, KI_WU_VL_G5 = 300;
const KI_WU_VL_KEYS = ['f', 'aktion', 'tag', 'nach', 'minuten', 'thema', 'g'];
const vlTxt = (v, lo, hi) => typeof v === 'string' && v.length <= hi && gmText(v, hi).length >= lo;
/* F74: mit wis bis zu KI_WU_VL_N5 Runden auch ohne die erweiterte Zustimmung (Nachfragen zu Wissensfragen), gleiche Größe wie w5 */
export function kiWuVerlauf(vl, fit, w5, akt2, wis){
  const w5n = w5; w5 = w5 || wis;
  const N = w5 ? KI_WU_VL_N5 : KI_WU_VL_N, MX = w5 ? KI_WU_VL_MAX5 : KI_WU_VL_MAX, G = w5 ? KI_WU_VL_G5 : 200, TH = w5n ? KI_WU_THEMEN5 : wis ? KI_WU_THEMEN_WIS : KI_WU_THEMEN;
  if (!Array.isArray(vl) || vl.length < 1 || vl.length > N) return undefined;
  try { if (new TextEncoder().encode(JSON.stringify(vl)).length > MX) return undefined; } catch (e) { return undefined; }
  const out = [];
  for (const x0 of vl) {
    const x = obj(x0); if (!x || !genau(x, KI_WU_VL_KEYS)) return undefined;
    if (!vlTxt(x.f, 1, KI_WU_MAX) || !vlTxt(x.g, 0, G) || !(akt2 ? KI_WU_AKTIONEN2 : KI_WU_AKTIONEN).includes(x.aktion) || !KI_WU_TAGE.includes(x.tag) || !KI_WU_TAGE.includes(x.nach)
      || !ganz(x.minuten, 0, 600) || !TH.includes(x.thema) || (x.thema !== 'plan' && x.aktion !== 'antwort')) return undefined;
    const g = gmText(x.g, G); if (x.thema === 'fitness' && g && !fit) return undefined;
    out.push({f:gmText(x.f, KI_WU_MAX), aktion:x.aktion, tag:x.tag, nach:x.nach, minuten:x.minuten, thema:x.thema, g});
  }
  return out;
}
/* ---------- F54: Paket w5 (claude/f54-entwurf-paket.md, Fachregeln HV1–HV8, FA2, GS4) ----------
   Streng wie kiWuFit: genau die bekannten Schlüssel je Block, Aufzählungen, Zahlenbereiche; ein unbekannter Schlüssel (etwa Datum,
   GPS, Strecke, Name, Ruhepuls, HRV, Schlaf, Gewicht, Krankheit), ein falscher Typ oder ein Wert außerhalb der Grenzen weist das
   ganze Paket ab. Kein Feld trägt ein Datum; Texte gibt es nur in frueher.frage (ohne Datumsangabe). Größe höchstens 10 KB. */
export const KI_WU_V5_MAX = 10240;
export const KI_WU_THEMEN5 = [...KI_WU_THEMEN, 'ernaehrung', 'material', 'technik', 'fahrt', 'verlauf'];
const W5_WORT = ['hoeher', 'niedriger', 'etwa gleich'];
const W5_FTPQ = ['check', 'eingabe', 'geschaetzt'];
const W5_BEST = ['s5', 'm1', 'm5', 'm20', 'm60'];
const W5_HIST = ['vor', 'mon', 'std', 'n', 'tss', 'watt', 'rolle', 'ctl', 'ctlOk', 'ftp', 'eftp', 'best', 'vo2', 'pause', 'ev', 'abd'];
const W5_VJ = ['tage', 'tageBest', 'ok', 'grund', 'tssOk', 'messung', 'umfang', 'ctl', 'ftp', 'eftp', 'best', 'phaseDamals', 'phaseJetzt'];
const W5_PHASE = ['rennen', 'pause', 'rolle', 'erholung', 'aufbau', 'basis', 'spitze', 'tapering', 'form'];
const W5_FAHRT = ['vorTagen', 'geplant', 'urteil', 'min', 'hm', 'np', 'if', 'ftp', 'pulsMittel', 'pulsMax', 'pulsMaxPct', 'drift', 'anteile', 'temp', 'tempMax', 'rolle', 'kadenz', 'f50', 'flag', 'pulsGrenze', 'rpe', 'vortage', 'form', 'gruende'];
export const KI_WU_GRUENDE = ['haerter', 'hitze', 'drift', 'ermuedung', 'messfehler', 'keiner'];
const W5_ART = ['ruhe', 'grundlage', 'locker', 'lang', 'hart', 'check', 'rennen', 'pendeln', 'erholung'];
const W5_URTEIL = ['haerter', 'passend', 'lockerer', 'anders', 'offen'];
const W5_FORM = ['sehr frisch', 'frisch', 'ausgewogen', 'müde', 'sehr müde', 'fordernd, noch unsicher', 'noch offen'];
/* Hilfen: Zahl in Grenzen (null erlaubt, wenn nl), Vielfaches (Rundung wie in der App) */
const zahlIn = (v, lo, hi, step, nl) => (nl && v === null) || (typeof v === 'number' && isFinite(v) && v >= lo && v <= hi && (!step || Math.abs(v / step - Math.round(v / step)) < 1e-6));
const istBool = v => typeof v === 'boolean';
const w5Kz = (k, x) => { x = obj(x); if (!x || !genau(x, k)) return false;
  return zahlIn(x.jetzt, 0, 20000, 0, 1) && zahlIn(x.damals, 0, 20000, 0, 1) && zahlIn(x.diff, -20000, 20000, 0, 1) && (x.wort === null || W5_WORT.includes(x.wort)); };
const w5Best = (b, maxAnstr) => { if (b === null) return true; b = obj(b); if (!b || !genau(b, W5_BEST)) return false;
  return W5_BEST.every(k => maxAnstr ? (b[k] === null || (w5Kz(['jetzt', 'damals', 'diff', 'wort', 'maxAnstr'], b[k]) && istBool(b[k].maxAnstr))) : zahlIn(b[k], 50, 2500, 5, 1)); };
function w5Monat(m){
  m = obj(m); if (!m || !genau(m, W5_HIST)) return false;
  const ftp = m.ftp === null || (obj(m.ftp) && genau(m.ftp, ['w', 'q']) && zahlIn(m.ftp.w, 50, 600, 5) && W5_FTPQ.includes(m.ftp.q));
  const vo2 = m.vo2 === null || (obj(m.vo2) && genau(m.vo2, ['w', 'sp', 'n']) && zahlIn(m.vo2.w, 20, 95, .1) && Array.isArray(m.vo2.sp) && m.vo2.sp.length === 2 && m.vo2.sp.every(v => zahlIn(v, 10, 110, .1)) && ganz(m.vo2.n, 2, 400));
  const ev = Array.isArray(m.ev) && m.ev.length <= 6 && m.ev.every(e => obj(e) && genau(e, ['prio', 'gefahren']) && ['A', 'B', 'C'].includes(e.prio) && istBool(e.gefahren));
  return ganz(m.vor, 1, 24) && ganz(m.mon, 1, 12) && zahlIn(m.std, 0, 400, .5) && ganz(m.n, 0, 200) && zahlIn(m.tss, 0, 30000, 10, 1) && zahlIn(m.watt, 0, 100, 10) && zahlIn(m.rolle, 0, 100, 10)
    && zahlIn(m.ctl, 0, 250, 1, 1) && istBool(m.ctlOk) && (m.ctlOk || m.ctl === null) && ftp && zahlIn(m.eftp, 50, 600, 5, 1) && w5Best(m.best) && vo2 && (m.pause === null || ganz(m.pause, 7, 31)) && ev && ['voll', 'teil'].includes(m.abd);
}
function w5Hist(h){ return Array.isArray(h) && h.length >= 1 && h.length <= 24 && h.every(w5Monat) && h.every((m, i) => i === 0 || m.vor < h[i - 1].vor); }
function w5Vj(v){
  v = obj(v); if (!v || !genau(v, W5_VJ) || v.tage !== 28 || v.tageBest !== 90 || !istBool(v.ok) || !istBool(v.tssOk)) return false;
  const ph = a => Array.isArray(a) && a.length <= 4 && a.every(x => W5_PHASE.includes(x));
  if (!ph(v.phaseDamals) || !ph(v.phaseJetzt)) return false;
  if (!v.ok) return v.grund === 'daten' && !v.tssOk && v.messung === null && [v.umfang, v.ctl, v.ftp, v.eftp, v.best].every(x => x === null);
  if (v.grund !== null || !['ok', 'unsicher'].includes(v.messung)) return false;
  const kz = ['jetzt', 'damals', 'diff', 'wort'], u = obj(v.umfang);
  if (!u || !genau(u, ['std', 'tss']) || !w5Kz(kz, u.std) || !(u.tss === null || w5Kz(kz, u.tss)) || (u.tss !== null && !v.tssOk)) return false;
  const f = v.ftp === null || (w5Kz([...kz, 'pct', 'hinweisCtl'], v.ftp) && zahlIn(v.ftp.pct, -100, 300, 1) && istBool(v.ftp.hinweisCtl));
  return (v.ctl === null || w5Kz(kz, v.ctl)) && f && (v.eftp === null || w5Kz(kz, v.eftp)) && w5Best(v.best, true);
}
/* F59 (FA-19): iv = Intervalle im Zielbereich als n von N; optional, damit ältere Apps ohne das Feld weiter gültig sind */
const w5Iv = v => v === null || (obj(v) && genau(v, ['n', 'N']) && ganz(v.N, 1, 40) && ganz(v.n, 0, v.N));
export function w5Fahrt(x){
  x = obj(x); if (!x || !(genau(x, W5_FAHRT) || genau(x, [...W5_FAHRT, 'iv'])) || ('iv' in x && !w5Iv(x.iv))) return false;
  const g = x.geplant === null || (obj(x.geplant) && genau(x.geplant, ['art', 'min', 'ifMax']) && W5_ART.includes(x.geplant.art) && ganz(x.geplant.min, 0, 600) && zahlIn(x.geplant.ifMax, .3, 1.5, .01, 1));
  const dr = x.drift === null || (obj(x.drift) && genau(x.drift, ['pct', 'wort']) && zahlIn(x.drift.pct, -50, 100, 1) && ['stabil', 'gestiegen', 'deutlich'].includes(x.drift.wort));
  const an = x.anteile === null || (obj(x.anteile) && genau(x.anteile, ['locker', 'mittel', 'hart', 'q']) && ['locker', 'mittel', 'hart'].every(k => zahlIn(x.anteile[k], 0, 100, 5)) && ['watt', 'puls'].includes(x.anteile.q));
  const f50 = x.f50 === null || (obj(x.f50) && genau(x.f50, ['bpm', 'pct', 'hit']) && zahlIn(x.f50.bpm, -60, 80, 1) && zahlIn(x.f50.pct, -50, 80, 1) && istBool(x.f50.hit));
  const gr = Array.isArray(x.gruende) && x.gruende.length >= 1 && x.gruende.length <= 5 && x.gruende.every(k => KI_WU_GRUENDE.includes(k)) && new Set(x.gruende).size === x.gruende.length;
  return ganz(x.vorTagen, 0, 28) && g && W5_URTEIL.includes(x.urteil) && ganz(x.min, 1, 900) && zahlIn(x.hm, 0, 10000, 10, 1) && zahlIn(x.np, 30, 800, 5, 1) && zahlIn(x.if, .2, 1.6, .01, 1) && zahlIn(x.ftp, 50, 600, 5, 1)
    && zahlIn(x.pulsMittel, 50, 230, 1, 1) && zahlIn(x.pulsMax, 50, 250, 1, 1) && zahlIn(x.pulsMaxPct, 30, 130, 1, 1) && dr && an && zahlIn(x.temp, -30, 50, 1, 1) && zahlIn(x.tempMax, -30, 50, 1, 1) && istBool(x.rolle)
    && zahlIn(x.kadenz, 20, 200, 1, 1) && f50 && (x.flag === null || istBool(x.flag)) && zahlIn(x.pulsGrenze, 60, 230, 1, 1) && zahlIn(x.rpe, 1, 10, 1, 1)
    && (x.vortage === null || ['locker', 'normal', 'hoch'].includes(x.vortage)) && (x.form === null || W5_FORM.includes(x.form)) && gr;
}
/* frueher: höchstens 3 Einträge aus dem Coach-Gedächtnis, Frage ohne Datum (Ziffernfolgen wie 2026-11-09 oder 9.11. abgewiesen) */
const W5_DATUM = /\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\.\d{1,2}\.(?:\d{2,4})?(?!\d)|\d{1,2}\/\d{1,2}\/\d{2,4}/;
function w5Frueher(a, akt2){
  return Array.isArray(a) && a.length >= 1 && a.length <= 3 && a.every(e => { e = obj(e); if (!e || !genau(e, ['vorTagen', 'thema', 'frage', 'ergebnis'])) return false;
    const r = obj(e.ergebnis);
    return ganz(e.vorTagen, 0, 90) && KI_WU_THEMEN5.includes(e.thema) && vlTxt(e.frage, 1, KI_WU_MAX) && !W5_DATUM.test(e.frage) && !!r && genau(r, ['aktion', 'uebernommen'])
      && (r.aktion === null || (akt2 ? KI_WU_AKTIONEN2 : KI_WU_AKTIONEN).includes(r.aktion)) && istBool(r.uebernommen); });
}
/* u18: nur true (Fachregel LF3, Person unter 18: keine Mengen, keine Gewichtsthemen); fehlt sonst */
/* F63: werte, fahrten, notizen nur mit eigener Zustimmung je Datenart (lib/coach-daten.mjs) */
const W5_KEYS = ['v', 'sprache', 'heute', 'wunsch', 'tage', 'fit', 'verlauf', 'hist', 'vergleich', 'fahrt', 'frueher', 'u18', 'akt2', 'events', 'werte', 'fahrten', 'notizen', 'wis'];
/* F54 Teil 2: events (nur mit akt2): kommende Events ohne Namen und ohne Datum, je {id (haupt, z1 … z6), prio, inTagen} */
const kiWuEvents = e => Array.isArray(e) && e.length <= 7 && e.every(x => obj(x) && genau(x, ['id', 'prio', 'inTagen']) && KI_WU_EV.includes(x.id) && x.id !== 'keins' && ['A', 'B', 'C'].includes(x.prio) && ganz(x.inTagen, 0, 730))
  && new Set(e.map(x => x.id)).size === e.length;
/* Paket w1 (ältere App), w2 (F43), w3 (F44, gleiche Felder wie w2, versteht die Rückfrage) und w4 (F53, gleiche Felder wie w3,
   versteht den Verweis funktion): nur feste Felder. Kein Datum, kein Name, kein Befinden (die App schickt keine). w1 enthält
   keine Form- oder FTP-Werte; w2 hat dieselben Felder und höchstens den Steckbrief fit, sonst nichts (unbekannte Felder: abgewiesen). */
/* F54: w5 = w4 und, nur mit der erweiterten Zustimmung, hist, vergleich (nur bei Verlaufs- bzw. Vergleichsfragen), fahrt (nur bei
   einer Frage zu einer Fahrt) und frueher (Gedächtnis); höchstens 10 KB (größer: 413 size). w1–w4 bleiben bei 8 KB. */
/* ---------- F59: Anfrageart f1 („Deine Fahrt“, claude/fachregeln-f59-fahrt-auswertung.md) ----------
   Dieselben Fahrtdaten wie w5.fahrt (nur mit der erweiterten Zustimmung in der App), ohne die Zahlen, die nie in den Text dürfen
   (FTP, Anteil an der FTP, Puls-Maximum, Trittfrequenz, Zeitanteile, Puls-Vergleich, Anstrengung als Zahl, Obergrenze der Einheit:
   je null, FA-19) und ohne vortage, form, tempMax (stecken als ermuedung bzw. hitze in gruende; Korrekturrunde 2). Dazu nur Wörter: dauer (FA-7), ungeplant (xrClass), rpe (FA-11), zusatz (Zahl weiterer Fahrten am Tag), u18 nur true.
   Kein Datum, kein Name, keine Strecke. Antwort {was, einordnung, spruch} (Ton wie beim Tagesspruch); Zahlen und Wortwahl prüft die App (dfxPruef). */
export const KI_F1_KEYS = ['v', 'sprache', 'ton', 'fahrt', 'dauer', 'ungeplant', 'zusatz', 'rpe'];
export const KI_F1_DAUER = ['passt', 'kuerzer', 'deutlich_kuerzer', 'abgebrochen', 'laenger'];
export const KI_F1_UNGEPLANT = ['hart', 'zuegig', 'locker', 'erholung'];
export const KI_F1_MAX = 600;
export const KI_F1_SCHEMA = {type:'object', properties:{was:{type:'string'}, einordnung:{type:'string'}, spruch:{type:'string'}}, required:['was', 'einordnung', 'spruch'], additionalProperties:false};
export function kiF1Paket(o){
  o = obj(o); if (!o || o.v !== 'f1') return undefined;
  let n = 0; try { n = new TextEncoder().encode(JSON.stringify(o)).length; } catch (e) { return undefined; }
  if (n > GM_MAX) throw new GmFehler(413, 'size');
  /* F63 (AU-20): notiz (Notiz zum Fahrtag, nur mit eigener Zustimmung in der App) ist optional, u18 nur als true */
  const extra = Object.keys(o).filter(k => !KI_F1_KEYS.includes(k));
  if (!KI_F1_KEYS.every(k => k in o) || extra.some(k => !['u18', 'notiz'].includes(k)) || ('u18' in o && o.u18 !== true)) return undefined;
  const notiz = 'notiz' in o ? kiDaText(o.notiz) : null; if (notiz === undefined) return undefined;
  const f = obj(o.fahrt);
  if (!['de', 'en'].includes(o.sprache) || !['kumpel', 'antreiber', 'sachlich'].includes(o.ton) || !f || !w5Fahrt(f) || !('iv' in f)) return undefined;
  if ([f.ftp, f.if, f.pulsMax, f.pulsMaxPct, f.kadenz, f.rpe, f.anteile, f.f50, f.vortage, f.form, f.tempMax].some(v => v !== null) || (f.geplant && f.geplant.ifMax !== null)) return undefined;
  if (!(o.dauer === null || KI_F1_DAUER.includes(o.dauer)) || !(o.ungeplant === null || KI_F1_UNGEPLANT.includes(o.ungeplant)) || !ganz(o.zusatz, 0, 5) || !(o.rpe === null || ['passt', 'haerter'].includes(o.rpe))) return undefined;
  return {v:'f1', sprache:o.sprache, ton:o.ton, fahrt:JSON.parse(JSON.stringify(f)), dauer:o.dauer, ungeplant:o.ungeplant, zusatz:o.zusatz, rpe:o.rpe, ...(o.u18 === true ? {u18:true} : {}), ...(notiz ? {notiz} : {})};
}
export function kiF1Antwort(a){
  a = obj(a); if (!a || !genau(a, ['was', 'einordnung', 'spruch']) || ['was', 'einordnung', 'spruch'].some(k => typeof a[k] !== 'string')) return undefined;
  return {was:a.was.slice(0, KI_F1_MAX), einordnung:a.einordnung.slice(0, KI_F1_MAX), spruch:a.spruch.slice(0, 200)};
}
export function kiWuPaket(o){
  if (obj(o) && o.v === 'f1') return kiF1Paket(o); /* F59 */
  o = obj(o); if (!o || !['w1', 'w2', 'w3', 'w4', 'w5'].includes(o.v)) return undefined;
  let n = 0; try { n = new TextEncoder().encode(JSON.stringify(o)).length; } catch (e) { return undefined; }
  if (n > (o.v === 'w5' ? KI_WU_V5_MAX : GM_MAX)) throw new GmFehler(413, 'size');
  const w5 = o.v === 'w5', K = w5 ? W5_KEYS : o.v === 'w4' ? ['v', 'sprache', 'heute', 'wunsch', 'tage', 'fit', 'verlauf', 'akt2', 'events', 'wis', 'u18'] : ['v', 'sprache', 'heute', 'wunsch', 'tage', 'fit', 'verlauf'];
  /* F54 Teil 2: akt2 nur als true, events nur zusammen mit akt2 (w1–w3 kennen beides nicht und weisen es ab) */
  const akt2 = o.akt2 === true; if (('akt2' in o && !akt2) || ('events' in o && (!akt2 || !kiWuEvents(o.events)))) return undefined;
  /* F74: wis (App kennt Wissensantworten mit Fakten-Marken) und u18 nur als true, nur in w4 und w5; ältere Apps schicken beides nicht */
  const wis = o.wis === true; if (o.v !== 'w1' && (('wis' in o && !wis) || ('u18' in o && o.u18 !== true))) return undefined;
  let fit, verlauf; if (o.v !== 'w1') { if (Object.keys(o).some(k => !K.includes(k))) return undefined; if ('fit' in o) { fit = kiWuFit(o.fit); if (!fit) return undefined; }
    if ('verlauf' in o) { verlauf = kiWuVerlauf(o.verlauf, fit, w5, akt2, wis); if (!verlauf) return undefined; } }
  if (w5 && (('hist' in o && !w5Hist(o.hist)) || ('vergleich' in o && !w5Vj(o.vergleich)) || ('fahrt' in o && !w5Fahrt(o.fahrt)) || ('frueher' in o && !w5Frueher(o.frueher, akt2)) || ('u18' in o && o.u18 !== true))) return undefined;
  const da = {}; if (w5) { if ('werte' in o && !(da.werte = kiDaWerte(o.werte))) return undefined; if ('fahrten' in o && !(da.fahrten = kiDaFahrten(o.fahrten))) return undefined;
    if ('notizen' in o && !(da.notizen = kiDaNotizen(o.notizen, KI_DA_NOTIZEN_N, 13))) return undefined; }
  const sprache = o.sprache === 'en' ? 'en' : o.sprache === 'de' ? 'de' : null, heute = WD.includes(o.heute) ? o.heute : null, wunsch = gmText(o.wunsch, KI_WU_MAX);
  if (!sprache || !heute || !wunsch || !Array.isArray(o.tage) || !o.tage.length || o.tage.length > 14) return undefined;
  const tage = [];
  for (const x0 of o.tage) {
    const x = obj(x0); if (!x) return undefined;
    if (!WD.includes(x.wd) || !['diese', 'naechste'].includes(x.woche) || !KI_WU_ART.includes(x.art) || !Number.isInteger(x.min) || x.min < 0 || x.min > 600) return undefined;
    tage.push({wd:x.wd, woche:x.woche, art:x.art, min:x.min, titel:gmText(x.titel, 60) || '', erledigt:x.erledigt === true, gesperrt:x.gesperrt === true});
  }
  const a2 = akt2 ? {akt2:true, ...('events' in o ? {events:o.events.map(x => ({id:x.id, prio:x.prio, inTagen:x.inTagen}))} : {})} : {};
  const wi = wis ? {wis:true} : {};
  if (w5) { const out = {v:'w5', sprache, heute, wunsch, tage, ...(fit ? {fit} : {}), ...(verlauf ? {verlauf} : {}), ...a2, ...wi};
    /* geprüfte Blöcke unverändert (tiefe Kopie über JSON: nur Zahlen, Wahrheitswerte, Aufzählungen und der geprüfte Fragetext) */
    ['hist', 'vergleich', 'fahrt'].forEach(k => { if (k in o) out[k] = JSON.parse(JSON.stringify(o[k])); });
    if (o.u18 === true) out.u18 = true;
    if ('frueher' in o) out.frueher = o.frueher.map(e => ({vorTagen:e.vorTagen, thema:e.thema, frage:gmText(e.frage, KI_WU_MAX), ergebnis:{aktion:e.ergebnis.aktion, uebernommen:e.ergebnis.uebernommen}}));
    Object.assign(out, da); /* F63: geprüfte und neu aufgebaute Blöcke */
    return out; }
  return o.v !== 'w1' ? {v:o.v, sprache, heute, wunsch, tage, ...(fit ? {fit} : {}), ...(verlauf ? {verlauf} : {}), ...a2, ...wi, ...(o.u18 === true ? {u18:true} : {})} : {v:'w1', sprache, heute, wunsch, tage};
}
/* Form der Antwort: genau die sechs Felder, Aufzählungen, ganze Minuten 0 bis 600, Grund gekürzt. Inhalt prüft die App. */
/* F43: Eine ältere App (Paket w1) kennt das Thema fitness nicht; dort wird es zu ablehnen.
   F44: optionen (Kandidaten der Rückfrage) gehen nur an eine App mit Paket w3, und nur bei aktion rueckfrage (höchstens 3,
   ungültige Einträge fallen weg). Für w1 und w2 wird aus rueckfrage ein keine, optionen entfällt (alte Apps kennen beides nicht).
   F53: funktion geht nur an eine App mit Paket w4 (Kennung aus dem Katalog, sonst 'keine'; bei Rückfrage und bei abgelehntem
   Gewicht nie hk, Fachregeln V4, Z4). Ältere Apps zählen die Felder genau und bekommen die Antwort unverändert ohne funktion. */
const kiWuOpt = o => { o = obj(o); return o && genau(o, ['aktion', 'tag', 'nach', 'minuten']) && KI_WU_OPT_AKT.includes(o.aktion) && KI_WU_TAGE.includes(o.tag) && KI_WU_TAGE.includes(o.nach) && ganz(o.minuten, 0, 600)
  ? {aktion:o.aktion, tag:o.tag, nach:o.nach, minuten:o.minuten} : null; };
/* F44: fester Satz für ältere Apps, wenn aus der Rückfrage ein keine wird (die Frage der KI passt dann nicht mehr) */
export const KI_WU_RF_ALT = {de:'Das habe ich nicht eindeutig verstanden. Sag bitte genauer, welcher Tag und was.', en:"I didn't understand that clearly. Please say more precisely which day and what."};
/* F54: Paket w5 bekommt dazu mehr (bis zu vier weitere Sätze, aufklappbar; höchstens KI_WU_MEHR_MAX Zeichen) und die neuen Themen
   (KI_WU_THEMEN5). Ältere Pakete kennen beides nicht: mehr entfällt, ein neues Thema wird zu ablehnen. */
export const KI_WU_MEHR_MAX = 600, KI_WU_MEHR_WIS = 2000; /* F74: mit wis ist mehr der lange Teil einer Wissensantwort; die App prüft Satz für Satz */
const KI_WU_F2 = ['schritte', 'event', 'datum', 'richtung'];
const kiWuSchritt = o => { o = obj(o); return o && genau(o, ['aktion', 'tag', 'nach', 'minuten']) && KI_WU_SCHRITT.includes(o.aktion) && KI_WU_TAGE.includes(o.tag) && KI_WU_TAGE.includes(o.nach) && ganz(o.minuten, 0, 600)
  ? {aktion:o.aktion, tag:o.tag, nach:o.nach, minuten:o.minuten} : null; };
const kiWuWis = p => !!p && p.wis === true && (p.v === 'w4' || p.v === 'w5');
export function kiWuAntwort(a, paket){
  if (paket && paket.v === 'f1') return kiF1Antwort(a); /* F59 */
  if (!obj(a)) return undefined;
  const v = paket && paket.v, w5 = v === 'w5', akt2 = !!paket && paket.akt2 === true && (v === 'w4' || w5), wis = kiWuWis(paket), mehrOk = w5 || wis;
  const k = Object.keys(a).filter(f => f !== 'optionen' && f !== 'funktion' && !(mehrOk && f === 'mehr') && !(akt2 && KI_WU_F2.includes(f))); if (k.length !== KI_WU_FELDER.length || !KI_WU_FELDER.every(f => k.includes(f))) return undefined;
  /* F54 Teil 2: Felder der neuen Aktionen nur mit akt2; ein ungültiger Schritt, ein unbekanntes Event oder ein falsches Datum → Format */
  if (akt2 && (('schritte' in a && (!Array.isArray(a.schritte) || a.schritte.length > KI_WU_SCHRITT_N || !a.schritte.every(kiWuSchritt))) || ('event' in a && !KI_WU_EV.includes(a.event))
    || ('datum' in a && (typeof a.datum !== 'string' || !kiWuDatumOk(a.datum))) || ('richtung' in a && !KI_WU_RICHTUNG.includes(a.richtung)))) return undefined;
  if (!(akt2 ? KI_WU_AKTIONEN2 : KI_WU_AKTIONEN).includes(a.aktion) || !KI_WU_TAGE.includes(a.tag) || !KI_WU_TAGE.includes(a.nach) || !Number.isInteger(a.minuten) || a.minuten < 0 || a.minuten > 600 || !KI_WU_THEMEN5.includes(a.thema) || typeof a.grund !== 'string') return undefined;
  if ('optionen' in a && !Array.isArray(a.optionen)) return undefined;
  if ((mehrOk && 'mehr' in a && typeof a.mehr !== 'string') || (!w5 && !(wis ? KI_WU_THEMEN_WIS : KI_WU_THEMEN).includes(a.thema))) return undefined;
  const thema = a.thema === 'fitness' && !(v === 'w2' || v === 'w3' || v === 'w4' || w5) ? 'ablehnen' : a.thema;
  const out = {aktion:a.aktion, tag:a.tag, nach:a.nach, minuten:a.minuten, thema, grund:a.grund.slice(0, wis ? 500 : 300)};
  if (v !== 'w3' && v !== 'w4' && !w5) { if (out.aktion === 'rueckfrage') { out.aktion = 'keine'; out.thema = 'plan'; out.grund = KI_WU_RF_ALT[paket && paket.sprache === 'en' ? 'en' : 'de']; } return out; }
  out.optionen = out.aktion === 'rueckfrage' ? (a.optionen || []).map(kiWuOpt).filter(Boolean).slice(0, KI_WU_OPT_N) : [];
  if (v === 'w4' || w5) { const f = KI_WU_FN_IDS.includes(a.funktion) ? a.funktion : 'keine'; out.funktion = out.aktion === 'rueckfrage' || (f === 'hk' && thema === 'ablehnen') ? 'keine' : f; }
  if (mehrOk) out.mehr = out.aktion === 'antwort' && typeof a.mehr === 'string' ? a.mehr.slice(0, wis ? KI_WU_MEHR_WIS : KI_WU_MEHR_MAX) : '';
  if (akt2) { const A = out.aktion;
    out.schritte = A === 'woche_umbau' ? (a.schritte || []).map(kiWuSchritt) : [];
    out.event = A === 'termin_verschieben' && a.event ? a.event : 'keins';
    out.datum = A === 'termin_verschieben' && typeof a.datum === 'string' ? a.datum : '';
    out.richtung = A === 'erholung_schieben' && a.richtung ? a.richtung : 'keine'; }
  return out;
}
/* Fragen je Gerät und Kalenderwoche ab Montag: 100, kein Tageslimit (Entscheidung des Nutzers, 23.12.2026; vorher 8 je Tag), gleich
   CO_WU_N in der App. Die App zählt seit F44 nur verwertbare Antworten gegen die 100; die harte Grenze am Server für alle Anfragen ist KI_WU_MAXN (gleich CO_WU_R). */
export const KI_WU_N = 100, KI_WU_MAXN = 200;
/* Grenzen bestmöglich im Arbeitsspeicher: KI_WU_MAXN Anfragen je Gerät und Kalenderwoche (Schlüssel mit dem UTC-Montag,
   cfg.woche), 20 je IP und Stunde. Startet Netlify die Funktion neu, beginnt der Zähler von vorn; die harte Grenze bleibt das Monatsbudget. */
const kiWuIpRate = gmRate(20, 36e5), kiWuGerRate = gmRate(KI_WU_MAXN, 7 * 864e5);
/* F44: die IP-Grenze meldet 'rate-ip' (mit Retry-After), die Gerätegrenze 'rate'; die App zeigt dazu nur die Meldung und sperrt nicht */
/* F54: w5 mit Prompt-Ergänzung (eigener Cache-Haltepunkt) und eigenem Schema; w1–w4 wie bisher. Anfragen bis 10 KB lesen. */
/* F54 Teil 2: mit akt2 ein weiterer Prompt-Block (eigener Cache-Haltepunkt, höchstens 3 von 4) und das erweiterte Schema */
const kiWuA2 = p => !!p && p.akt2 === true && (p.v === 'w4' || p.v === 'w5');
export const KI_WU_SCHEMA_A2 = kiWuSchema2(KI_WU_SCHEMA), KI_WU_SCHEMA5_A2 = kiWuSchema2(KI_WU_SCHEMA5), KI_WU_SCHEMA_WIS_A2 = kiWuSchema2(KI_WU_SCHEMA_WIS);
/* F63: mit werte, fahrten oder notizen (w5) bzw. notiz (f1) der Zusatzblock KI_DA_PROMPT (höchstens 4 Haltepunkte: w5 + A2 + Daten) */
/* F74: mit wis hängen Regeln und Faktensammlung am letzten Block (kein eigener Haltepunkt); unter 18 ohne die gesperrten Fakten */
/* Mit wis entfallen überholte Stellen der älteren Teile: Beispiele „ohne wis“ und die Zahlen-Wendungen bei wissen (der Teil WISSEN geht vor) */
const kiWuKurz = t => t.split('\n').filter(z => !/^- (?:en, )?ohne wis, /.test(z)).join('\n').replace(/\n  Zahlen bei wissen \(ohne wis;[\s\S]*?sonst nur min aus tage\./, '');
const kiWuWisTxt = p => KI_WU_PROMPT_WIS + (p.u18 === true ? KI_FAKTEN_TXT_U18 : KI_FAKTEN_TXT);
const kiWuPrompt0 = p => { if (p && p.v === 'f1') return KI_F1_PROMPT;
  const b = [KI_WU_PROMPT, ...(p && p.v === 'w5' ? [KI_WU_PROMPT_W5] : []), ...(kiWuA2(p) ? [KI_WU_PROMPT_A2] : [])];
  if (kiWuWis(p)) { b.forEach((x, i) => { b[i] = kiWuKurz(x); }); const t = kiWuWisTxt(p); if (kiWuA2(p)) b[b.length - 1] += '\n\n' + t; else b.push(t); }
  return b.length === 1 ? b[0] : b; };
export const kiWuPrompt = p => { const b = kiWuPrompt0(p); return kiDaHat(p) && p && (p.v === 'w5' || p.v === 'f1') ? [...(Array.isArray(b) ? b : [b]), KI_DA_PROMPT] : b; };
export const kiWuSchema = p => p && p.v === 'f1' ? KI_F1_SCHEMA : p && p.v === 'w5' ? (kiWuA2(p) ? KI_WU_SCHEMA5_A2 : KI_WU_SCHEMA5) : kiWuWis(p) ? (kiWuA2(p) ? KI_WU_SCHEMA_WIS_A2 : KI_WU_SCHEMA_WIS) : kiWuA2(p) ? KI_WU_SCHEMA_A2 : KI_WU_SCHEMA;
/* Korrektur „erste Frage schlägt fehl“ (22.12.2026): Beim ersten Aufruf nach einer Pause übersetzt Anthropic das Antwortschema neu
   (danach 24 h vorgehalten) und liest den langen Prompt ohne Zwischenspeicher. Mit 20 s brach diese Anfrage ab, die nächste ging.
   45 s liegen unter der Grenze von Netlify (60 s); die App wartet 55 s (CO_WU_FRIST in 48g). */
export const KI_WU_FRIST = 45e3;
export const KI_WU_CFG = {paket:kiWuPaket, antwort:kiWuAntwort, schema:kiWuSchema, prompt:kiWuPrompt, ipRate:kiWuIpRate, gerRate:kiWuGerRate, tag:'coach-wu', woche:true, ipCode:'rate-ip', max:KI_WU_V5_MAX, schnell:true, frist:KI_WU_FRIST};
export async function kiWuAnfrage(req, context, deps){ return kiAnfrageMit(req, context, deps, KI_WU_CFG); }
