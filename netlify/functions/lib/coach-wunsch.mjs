/* Kern von /api/coach-wunsch (F41 „Coach versteht Wünsche als Satz“), Regeln: claude/f41-fachregeln.md (Paket und
   Schnittstelle). Nutzt Team-Code, Budget, Grenzen und den KI-Aufruf aus lib/coach.mjs (kiAnfrageMit) mit eigenem
   Prompt, eigenem Antwortschema, eigener Formprüfung und eigener Gerätegrenze (KI_WU_MAXN je Gerät und UTC-Tag). Das Monatsbudget
   teilt sich der Wunsch mit dem Spruch (gleicher Zähler). An die KI geht nur Systemprompt + bereinigtes Paket w1, ohne IP,
   Geräte-Kennung und Team-Code. Die KI liefert nur {aktion, tag, nach, minuten, thema, grund}; ob die Aktion gilt, prüft und
   rechnet die App (W1 bis W12, bei verlaengern und zusatz V1 bis V12 mit den Obergrenzen). Gesundheitswörter fängt die App vor dem Senden ab.
   Fragen (Abschnitt „Antworten auf Fragen“, F1–F7): aktion 'antwort' mit thema (plan, wissen, verpflegung, ablehnen) und
   der Antwort in grund. Bei allen anderen Aktionen ist thema 'plan' und zählt nicht. Die App prüft die Antwort selbst
   (coWuAntwort), zeigt bei verpflegung immer ihren festen Text und ändert auf eine Antwort hin nie den Plan. */
import {gmText, gmRate} from './gemeinsam.mjs';
import {kiAnfrageMit, KI_FS_TREND, KI_FS_FORM, KI_FS_PHASE} from './coach.mjs';
import {KI_WU_PROMPT} from './coach-wunsch-prompt.mjs';
import {KI_WU_FN_IDS} from './coach-funktionen.mjs';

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
export const KI_WU_FELDER = ['aktion', 'tag', 'nach', 'minuten', 'thema', 'grund'];
export const KI_WU_ART = ['ruhetag', 'locker', 'hart', 'lang', 'check', 'event', 'pendeln', 'frei']; /* pendeln: Pendeltag; frei: selbst gesperrter Tag (Korrektur 30.11.2026) */
export const KI_WU_MAX = 140;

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
const KI_WU_VL_KEYS = ['f', 'aktion', 'tag', 'nach', 'minuten', 'thema', 'g'];
const vlTxt = (v, lo, hi) => typeof v === 'string' && v.length <= hi && gmText(v, hi).length >= lo;
export function kiWuVerlauf(vl, fit){
  if (!Array.isArray(vl) || vl.length < 1 || vl.length > KI_WU_VL_N) return undefined;
  try { if (new TextEncoder().encode(JSON.stringify(vl)).length > KI_WU_VL_MAX) return undefined; } catch (e) { return undefined; }
  const out = [];
  for (const x0 of vl) {
    const x = obj(x0); if (!x || !genau(x, KI_WU_VL_KEYS)) return undefined;
    if (!vlTxt(x.f, 1, KI_WU_MAX) || !vlTxt(x.g, 0, 200) || !KI_WU_AKTIONEN.includes(x.aktion) || !KI_WU_TAGE.includes(x.tag) || !KI_WU_TAGE.includes(x.nach)
      || !ganz(x.minuten, 0, 600) || !KI_WU_THEMEN.includes(x.thema) || (x.thema !== 'plan' && x.aktion !== 'antwort')) return undefined;
    const g = gmText(x.g, 200); if (x.thema === 'fitness' && g && !fit) return undefined;
    out.push({f:gmText(x.f, KI_WU_MAX), aktion:x.aktion, tag:x.tag, nach:x.nach, minuten:x.minuten, thema:x.thema, g});
  }
  return out;
}
/* Paket w1 (ältere App), w2 (F43), w3 (F44, gleiche Felder wie w2, versteht die Rückfrage) und w4 (F53, gleiche Felder wie w3,
   versteht den Verweis funktion): nur feste Felder. Kein Datum, kein Name, kein Befinden (die App schickt keine). w1 enthält
   keine Form- oder FTP-Werte; w2 hat dieselben Felder und höchstens den Steckbrief fit, sonst nichts (unbekannte Felder: abgewiesen). */
export function kiWuPaket(o){
  o = obj(o); if (!o || !['w1', 'w2', 'w3', 'w4'].includes(o.v)) return undefined;
  let fit, verlauf; if (o.v !== 'w1') { if (Object.keys(o).some(k => !['v', 'sprache', 'heute', 'wunsch', 'tage', 'fit', 'verlauf'].includes(k))) return undefined; if ('fit' in o) { fit = kiWuFit(o.fit); if (!fit) return undefined; }
    if ('verlauf' in o) { verlauf = kiWuVerlauf(o.verlauf, fit); if (!verlauf) return undefined; } }
  const sprache = o.sprache === 'en' ? 'en' : o.sprache === 'de' ? 'de' : null, heute = WD.includes(o.heute) ? o.heute : null, wunsch = gmText(o.wunsch, KI_WU_MAX);
  if (!sprache || !heute || !wunsch || !Array.isArray(o.tage) || !o.tage.length || o.tage.length > 14) return undefined;
  const tage = [];
  for (const x0 of o.tage) {
    const x = obj(x0); if (!x) return undefined;
    if (!WD.includes(x.wd) || !['diese', 'naechste'].includes(x.woche) || !KI_WU_ART.includes(x.art) || !Number.isInteger(x.min) || x.min < 0 || x.min > 600) return undefined;
    tage.push({wd:x.wd, woche:x.woche, art:x.art, min:x.min, titel:gmText(x.titel, 60) || '', erledigt:x.erledigt === true, gesperrt:x.gesperrt === true});
  }
  return o.v !== 'w1' ? {v:o.v, sprache, heute, wunsch, tage, ...(fit ? {fit} : {}), ...(verlauf ? {verlauf} : {})} : {v:'w1', sprache, heute, wunsch, tage};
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
export function kiWuAntwort(a, paket){
  if (!obj(a)) return undefined;
  const k = Object.keys(a).filter(f => f !== 'optionen' && f !== 'funktion'); if (k.length !== KI_WU_FELDER.length || !KI_WU_FELDER.every(f => k.includes(f))) return undefined;
  if (!KI_WU_AKTIONEN.includes(a.aktion) || !KI_WU_TAGE.includes(a.tag) || !KI_WU_TAGE.includes(a.nach) || !Number.isInteger(a.minuten) || a.minuten < 0 || a.minuten > 600 || !KI_WU_THEMEN.includes(a.thema) || typeof a.grund !== 'string') return undefined;
  if ('optionen' in a && !Array.isArray(a.optionen)) return undefined;
  const v = paket && paket.v, thema = a.thema === 'fitness' && !(v === 'w2' || v === 'w3' || v === 'w4') ? 'ablehnen' : a.thema;
  const out = {aktion:a.aktion, tag:a.tag, nach:a.nach, minuten:a.minuten, thema, grund:a.grund.slice(0, 300)};
  if (v !== 'w3' && v !== 'w4') { if (out.aktion === 'rueckfrage') { out.aktion = 'keine'; out.thema = 'plan'; out.grund = KI_WU_RF_ALT[paket && paket.sprache === 'en' ? 'en' : 'de']; } return out; }
  out.optionen = out.aktion === 'rueckfrage' ? (a.optionen || []).map(kiWuOpt).filter(Boolean).slice(0, KI_WU_OPT_N) : [];
  if (v === 'w4') { const f = KI_WU_FN_IDS.includes(a.funktion) ? a.funktion : 'keine'; out.funktion = out.aktion === 'rueckfrage' || (f === 'hk' && thema === 'ablehnen') ? 'keine' : f; }
  return out;
}
/* Fragen je Gerät und Tag: zu Beginn 8 (Entscheidung des Nutzers, 29.11.2026), gleich CO_WU_N in der App. Die App zählt
   seit F44 nur verwertbare Antworten gegen die 8; die harte Grenze am Server für alle Anfragen ist KI_WU_MAXN (gleich CO_WU_R). */
export const KI_WU_N = 8, KI_WU_MAXN = 16;
/* Grenzen bestmöglich im Arbeitsspeicher: KI_WU_MAXN Anfragen je Gerät und Kalendertag (UTC, wie der Spruch), 20 je IP und Stunde */
const kiWuIpRate = gmRate(20, 36e5), kiWuGerRate = gmRate(KI_WU_MAXN, 864e5);
/* F44: die IP-Grenze meldet 'rate-ip' (mit Retry-After), die Gerätegrenze 'rate'; nur 'rate' sperrt in der App den Tag */
export const KI_WU_CFG = {paket:kiWuPaket, antwort:kiWuAntwort, schema:KI_WU_SCHEMA, prompt:KI_WU_PROMPT, ipRate:kiWuIpRate, gerRate:kiWuGerRate, tag:'coach-wu', ipCode:'rate-ip'};
export async function kiWuAnfrage(req, context, deps){ return kiAnfrageMit(req, context, deps, KI_WU_CFG); }
