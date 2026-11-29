/* Kern von /api/coach-wunsch (F41 „Coach versteht Wünsche als Satz“), Regeln: claude/f41-fachregeln.md (Paket und
   Schnittstelle). Nutzt Team-Code, Budget, Grenzen und den KI-Aufruf aus lib/coach.mjs (kiAnfrageMit) mit eigenem
   Prompt, eigenem Antwortschema, eigener Formprüfung und eigener Gerätegrenze (KI_WU_N je Gerät und UTC-Tag). Das Monatsbudget
   teilt sich der Wunsch mit dem Spruch (gleicher Zähler). An die KI geht nur Systemprompt + bereinigtes Paket w1, ohne IP,
   Geräte-Kennung und Team-Code. Die KI liefert nur {aktion, tag, nach, minuten, thema, grund}; ob die Aktion gilt, prüft und
   rechnet die App (W1 bis W12, bei verlaengern und zusatz V1 bis V12 mit den Obergrenzen). Gesundheitswörter fängt die App vor dem Senden ab.
   Fragen (Abschnitt „Antworten auf Fragen“, F1–F7): aktion 'antwort' mit thema (plan, wissen, verpflegung, ablehnen) und
   der Antwort in grund. Bei allen anderen Aktionen ist thema 'plan' und zählt nicht. Die App prüft die Antwort selbst
   (coWuAntwort), zeigt bei verpflegung immer ihren festen Text und ändert auf eine Antwort hin nie den Plan. */
import {gmText, gmRate} from './gemeinsam.mjs';
import {kiAnfrageMit} from './coach.mjs';
import {KI_WU_PROMPT} from './coach-wunsch-prompt.mjs';

const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const KI_WU_AKTIONEN = ['kuerzen', 'tauschen', 'verschieben', 'locker', 'leichter', 'tag_frei', 'reise', 'check_verschieben', 'erholungswoche', 'verlaengern', 'zusatz', 'antwort', 'keine'];
export const KI_WU_THEMEN = ['plan', 'wissen', 'verpflegung', 'ablehnen'];
export const KI_WU_TAGE = ['keiner', ...WD.map(d => 'diese:' + d), ...WD.map(d => 'naechste:' + d)];
export const KI_WU_SCHEMA = {type:'object', properties:{aktion:{type:'string', enum:KI_WU_AKTIONEN}, tag:{type:'string', enum:KI_WU_TAGE}, nach:{type:'string', enum:KI_WU_TAGE},
  minuten:{type:'integer'}, thema:{type:'string', enum:KI_WU_THEMEN}, grund:{type:'string'}}, required:['aktion', 'tag', 'nach', 'minuten', 'thema', 'grund'], additionalProperties:false};
export const KI_WU_FELDER = ['aktion', 'tag', 'nach', 'minuten', 'thema', 'grund'];
export const KI_WU_ART = ['ruhetag', 'locker', 'hart', 'lang', 'check', 'event'];
export const KI_WU_MAX = 140;

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
/* Paket w1: nur feste Felder. Kein Datum, keine Form- oder FTP-Werte, kein Name, kein Befinden (die App schickt keine). */
export function kiWuPaket(o){
  o = obj(o); if (!o || o.v !== 'w1') return undefined;
  const sprache = o.sprache === 'en' ? 'en' : o.sprache === 'de' ? 'de' : null, heute = WD.includes(o.heute) ? o.heute : null, wunsch = gmText(o.wunsch, KI_WU_MAX);
  if (!sprache || !heute || !wunsch || !Array.isArray(o.tage) || !o.tage.length || o.tage.length > 14) return undefined;
  const tage = [];
  for (const x0 of o.tage) {
    const x = obj(x0); if (!x) return undefined;
    if (!WD.includes(x.wd) || !['diese', 'naechste'].includes(x.woche) || !KI_WU_ART.includes(x.art) || !Number.isInteger(x.min) || x.min < 0 || x.min > 600) return undefined;
    tage.push({wd:x.wd, woche:x.woche, art:x.art, min:x.min, titel:gmText(x.titel, 60) || '', erledigt:x.erledigt === true, gesperrt:x.gesperrt === true});
  }
  return {v:'w1', sprache, heute, wunsch, tage};
}
/* Form der Antwort: genau die sechs Felder, Aufzählungen, ganze Minuten 0 bis 600, Grund gekürzt. Inhalt prüft die App. */
export function kiWuAntwort(a){
  if (!obj(a)) return undefined;
  const k = Object.keys(a); if (k.length !== KI_WU_FELDER.length || !KI_WU_FELDER.every(f => k.includes(f))) return undefined;
  if (!KI_WU_AKTIONEN.includes(a.aktion) || !KI_WU_TAGE.includes(a.tag) || !KI_WU_TAGE.includes(a.nach) || !Number.isInteger(a.minuten) || a.minuten < 0 || a.minuten > 600 || !KI_WU_THEMEN.includes(a.thema) || typeof a.grund !== 'string') return undefined;
  return {aktion:a.aktion, tag:a.tag, nach:a.nach, minuten:a.minuten, thema:a.thema, grund:a.grund.slice(0, 300)};
}
/* Fragen je Gerät und Tag: zu Beginn 8 (Entscheidung des Nutzers, 29.11.2026), gleich CO_WU_N in der App */
export const KI_WU_N = 8;
/* Grenzen bestmöglich im Arbeitsspeicher: KI_WU_N Wünsche je Gerät und Kalendertag (UTC, wie der Spruch), 20 je IP und Stunde */
const kiWuIpRate = gmRate(20, 36e5), kiWuGerRate = gmRate(KI_WU_N, 864e5);
export const KI_WU_CFG = {paket:kiWuPaket, antwort:kiWuAntwort, schema:KI_WU_SCHEMA, prompt:KI_WU_PROMPT, ipRate:kiWuIpRate, gerRate:kiWuGerRate, tag:'coach-wu'};
export async function kiWuAnfrage(req, context, deps){ return kiAnfrageMit(req, context, deps, KI_WU_CFG); }
