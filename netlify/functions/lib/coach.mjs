/* Kern von /api/coach (Teil 18c): Coach-Bericht von der KI (Claude Haiku 5.5).
   Regeln: claude/coach-ki-regeln.md §0 (Paket v2), §1 (Systemprompt), claude/coach-konzept-technik.md §3 (Budget), §4
   (Datenschutz, Missbrauchsschutz, Protokolle aus). Alles hier ist mit austauschbarem fetch und Speicher gebaut, damit es
   im Browser testbar ist (tests/coach-ki.test.js). Nur Web-Standard-Objekte, keine node:-Importe, keine console-Ausgaben.
   An den KI-Anbieter geht nur Systemprompt + bereinigtes Paket, ohne IP, Geräte-Kennung und Team-Code.
   Die maßgebliche Prüfung des Textes (PR-1 bis PR-20) läuft in der App; hier wird nur die Form der Antwort geprüft. */
import {gmJson, gmErr, gmSameOrigin, gmTeamOk, gmHash, gmIdOk, gmLies, gmText, gmRate, gmIp, GmFehler} from './gemeinsam.mjs';
import {KI_PROMPT} from './coach-prompt.mjs';

export const KI_URL = 'https://api.anthropic.com/v1/messages';
export const KI_MODELL = 'claude-haiku-5-5';
export const KI_VERSION = '2026-10-21';
export const KI_MAX_TOKENS = 8000; /* Denken (adaptiv) zählt mit; bei effort medium mehr Spielraum, bezahlt wird nur, was genutzt wird */
export const KI_FRIST = 20e3;
/* Monatsbudget in Tokens (Eingabe + Ausgabe). 5 $ bei Haiku 5.5 (0,10 $ Eingabe, 0,50 $ Ausgabe je 1 Mio.):
   10 Mio. Tokens kosten höchstens 5 $, selbst wenn alles Ausgabe wäre (üblich sind etwa 1,5 $). */
export const KI_BUDGET_STD = 10e6;
export const KI_ANTWORT_SCHEMA = {type:'object', properties:{insight:{type:'string'}, einheit:{type:'string'}, spruch:{type:'string'}, teaser:{type:'string'}}, required:['insight', 'einheit', 'spruch', 'teaser'], additionalProperties:false};
export const KI_FELDER = ['insight', 'einheit', 'spruch', 'teaser'];

/* ---------- Paket v2 prüfen: nur feste Felder, Aufzählungen, Zahlenbereiche, Texte gekürzt ---------- */
const E = {
  ton:['kumpel', 'antreiber', 'sachlich'], wd:['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], tag:['training', 'ruhetag'],
  regel:['OK', 'RT', 'TP', 'EV', 'R3', 'R4a', 'R4b', 'R4c', 'R5', 'R5a', 'R6', 'R7', 'R7p', 'R8', 'R9', 'R10a', 'R10b', 'VL4'],
  trend:['steigt deutlich', 'steigt leicht', 'hält', 'sinkt', 'sinkt gewollt', 'sinkt nach Pause'],
  form:['sehr frisch', 'frisch', 'ausgewogen', 'müde', 'sehr müde', 'fordernd, noch unsicher', 'noch offen'],
  morgen:['frischer', 'weiter erholt'], start:['frisch', 'ausgeruht'], art:['hart', 'locker', 'lang', 'check', 'event'],
  kraft:['Krafttraining', 'Mobilität', 'Stabilität'], bef:['etwas müde', 'richtig platt'], warum:['Schlaf', 'Stress', 'Training'],
  mw:['Ruhepuls', 'HRV', 'Schlaf'], hart:['über Plan', 'Zusatzfahrt', 'hart'],
  lage:['VOR', 'WETTER', 'RT', 'NEU', 'VERP', 'ERF', 'HART', 'LOCKER', 'CHECK', 'EVENT'],
  anrede:['Rakete', 'Maschine', 'Granate', 'rocket', 'machine', 'legend']
};
const en = (v, L) => L.includes(v) ? v : null;
const zahl = (v, lo, hi, ganz) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi && (!ganz || Number.isInteger(v)) ? v : null;
const txt = (v, n) => { const t = gmText(v, n); return t ? t : null; };
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
const ja = v => v === true;
export function kiPaket(o){
  o = obj(o); if (!o || o.v !== 2) return undefined;
  const sprache = o.sprache === 'en' ? 'en' : o.sprache === 'de' ? 'de' : null, ton = en(o.ton, E.ton), wt = en(o.wochentag, E.wd), ta = en(o.tagesart, E.tag);
  const rg = obj(o.regel), id = rg ? en(rg.id, E.regel) : null;
  if (!sprache || !ton || !wt || !ta || !id) return undefined;
  const wb = Array.isArray(rg.wortBudget) && rg.wortBudget.length === 2 ? rg.wortBudget.map(x => zahl(x, 10, 100, true)) : [60, 80];
  const ins = obj(o.insight) || {}, st = obj(ins.stunden), pl = obj(o.plan) || {}, ei = obj(o.einheit), mo = obj(o.morgen), wx = obj(o.wetter), ge = obj(o.gestern) || {}, sp = obj(o.spruch) || {};
  const vn = typeof o.vorname === 'string' ? o.vorname.replace(/[^\p{L}\p{M} .’'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 30) : '';
  return {v:2, sprache, vorname:vn || null, ton, wochentag:wt, tagesart:ta,
    regel:{id, vorschlag:ja(rg.vorschlag), statt:txt(rg.statt, 60), neu:txt(rg.neu, 60), neuDauer:zahl(rg.neuDauer, 0, 300, true), grund:(Array.isArray(rg.grund) ? rg.grund : []).slice(0, 4).map(x => txt(x, 40)).filter(Boolean), wortBudget:wb[0] && wb[1] && wb[0] <= wb[1] ? wb : [60, 80]},
    insight:{trend:en(ins.trend, E.trend), form:en(ins.form, E.form), formZusatz:ins.formZusatz === 'erste Einschätzung' ? 'erste Einschätzung' : null, morgen:en(ins.morgen, E.morgen),
      stunden:st ? {diese:zahl(st.diese, 0, 80), letzte:zahl(st.letzte, 0, 80)} : null, neuling:ja(ins.neuling), luecke:ja(ins.luecke)},
    plan:{phase:txt(pl.phase, 30), woche:zahl(pl.woche, 0, 200, true), wochenGesamt:zahl(pl.wochenGesamt, 0, 200, true), event:txt(pl.event, 30), eventInTagen:zahl(pl.eventInTagen, 0, 1000, true),
      startForm:en(pl.startForm, E.start), erholungswoche:ja(pl.erholungswoche), tapering:ja(pl.tapering)},
    einheit:ei ? {titel:txt(ei.titel, 60), art:en(ei.art, E.art), kern:txt(ei.kern, 140), dauerMin:zahl(ei.dauerMin, 0, 1000, true), draussen:ja(ei.draussen)} : null,
    morgen:mo ? {titel:txt(mo.titel, 60), dauerMin:zahl(mo.dauerMin, 0, 1000, true)} : null,
    kraft:en(o.kraft, E.kraft),
    wetter:wx ? {tempC:zahl(wx.tempC, -40, 55), regenProzent:zahl(wx.regenProzent, 0, 100, true), boeen:zahl(wx.boeen, 0, 250, true), gewitter:ja(wx.gewitter), von:zahl(wx.von, 0, 24, true), bis:zahl(wx.bis, 0, 24, true)} : null,
    befinden:en(o.befinden, E.bef), befindenWarum:en(o.befindenWarum, E.warum),
    morgenwerte:(Array.isArray(o.morgenwerte) ? o.morgenwerte : []).filter((x, i, a) => E.mw.includes(x) && a.indexOf(x) === i),
    gestern:{verpasst:txt(ge.verpasst, 60), hart:en(ge.hart, E.hart)},
    spruch:{erlaubt:ja(sp.erlaubt), lage:en(sp.lage, E.lage), anrede:en(sp.anrede, E.anrede), erf7:typeof sp.erf7 === 'string' && /^\d{1,2} (von|of) \d{1,2}$/.test(sp.erf7) ? sp.erf7 : null, datentag:zahl(sp.datentag, 0, 9999, true)},
    stil:obj(o.stil) ? {insight:txt(o.stil.insight, 400), einheit:txt(o.stil.einheit, 400), spruch:txt(o.stil.spruch, 160)} : null,
    verlauf:(Array.isArray(o.verlauf) ? o.verlauf : []).slice(-7).map(x => txt(x, 120)).filter(Boolean)};
}

/* ---------- Aufruf der KI (reine Funktion, fetch austauschbar) ---------- */
export function kiBody(paket, prompt){
  return {model:KI_MODELL, max_tokens:KI_MAX_TOKENS, system:prompt || KI_PROMPT, messages:[{role:'user', content:JSON.stringify(paket)}],
    output_config:{effort:'medium', format:{type:'json_schema', schema:KI_ANTWORT_SCHEMA}}};
}
/* Form der Antwort: genau die 4 Felder als Text, Steuerzeichen raus, gekürzt. Inhalt prüft die App. */
export function kiAntwort(a){
  if (!obj(a)) return undefined;
  const k = Object.keys(a); if (k.length !== 4 || !KI_FELDER.every(f => typeof a[f] === 'string')) return undefined;
  return {insight:a.insight.slice(0, 700), einheit:a.einheit.slice(0, 700), spruch:a.spruch.slice(0, 200), teaser:a.teaser.slice(0, 120)};
}
const kiTokens = j => { const u = j && obj(j.usage); if (!u) return 0; const n = (+u.input_tokens || 0) + (+u.output_tokens || 0); return isFinite(n) && n > 0 ? n : 0; };
/* Ergebnis: {ok:true, antwort, tokens} oder {ok:false, code, tokens}. code: http, ki-rate, ki-server, refusal, max_tokens, format, zeit, netz */
export async function kiAufruf(paket, o){
  o = o || {}; const f = o.fetch || globalThis.fetch, ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), o.frist || KI_FRIST);
  try {
    const r = await f(KI_URL, {method:'POST', headers:{'content-type':'application/json', 'x-api-key':String(o.key || ''), 'anthropic-version':KI_VERSION}, body:JSON.stringify(kiBody(paket, o.prompt)), signal:ctl.signal});
    let j = null; try { j = await r.json(); } catch (e) { j = null; }
    const tokens = kiTokens(j);
    if (!r.ok) return {ok:false, code:r.status === 429 ? 'ki-rate' : r.status >= 500 ? 'ki-server' : 'http', tokens};
    if (!j) return {ok:false, code:'format', tokens};
    if (j.stop_reason === 'refusal') return {ok:false, code:'refusal', tokens};
    if (j.stop_reason === 'max_tokens') return {ok:false, code:'max_tokens', tokens};
    /* Denk-Blöcke überspringen, der erste Text-Block ist die Antwort */
    const b = (Array.isArray(j.content) ? j.content : []).find(c => c && c.type === 'text' && typeof c.text === 'string');
    if (!b) return {ok:false, code:'format', tokens};
    let a; try { a = JSON.parse(b.text); } catch (e) { return {ok:false, code:'format', tokens}; }
    const antwort = kiAntwort(a); if (!antwort) return {ok:false, code:'format', tokens};
    return {ok:true, antwort, tokens};
  } catch (e) { return {ok:false, code:e && e.name === 'AbortError' ? 'zeit' : 'netz', tokens:0}; }
  finally { clearTimeout(tm); }
}

/* ---------- Budget: ein Zähler je Monat (UTC), ohne Personenbezug ---------- */
export const kiMonat = now => 'tokens-' + new Date(now).toISOString().slice(0, 7);
export function kiBudget(v){ const n = Math.floor(+v); return isFinite(n) && n > 0 ? n : KI_BUDGET_STD; }

/* ---------- Anfragen an /api/coach ----------
   deps: {store:{get, set} (Budget), env:{team, key, budget}, fetch?, now?}
   Kopfzeilen: x-coach-team (Team-Code), x-coach-geraet (zufällige Geräte-Kennung). Körper: Paket v2, höchstens 8 KB.
   Grenzen bestmöglich im Arbeitsspeicher: 2 Aufrufe je Gerät und Tag, 20 je IP und Stunde. Harte Grenze: Monatsbudget. */
const kiIpRate = gmRate(20, 36e5), kiGerRate = gmRate(2, 864e5);
export async function kiAnfrage(req, context, deps){
  try { return await kiHandle(req, context, deps || {}); }
  catch (e) { return e instanceof GmFehler ? gmErr(e.status, e.code) : gmErr(500, 'server'); }
}
async function kiHandle(req, context, deps){
  const env = deps.env || {}, now = deps.now != null ? deps.now : Date.now(), st = deps.store;
  if (!gmSameOrigin(req)) return gmErr(403, 'origin');
  if (req.method !== 'POST') return gmErr(405, 'method');
  if (kiIpRate(gmIp(req, context), now)) return gmErr(429, 'rate');
  if (!env.team || !env.key || !st) return gmErr(503, 'config');
  if (!(await gmTeamOk(req.headers.get('x-coach-team'), env.team))) return gmErr(403, 'team');
  const id = req.headers.get('x-coach-geraet'); if (!gmIdOk(id)) return gmErr(400, 'input');
  const paket = kiPaket(await gmLies(req));
  if (!paket) return gmErr(400, 'input');
  if (kiGerRate(await gmHash('coach-ki:' + id), now)) return gmErr(429, 'rate');
  const k = kiMonat(now), max = kiBudget(env.budget);
  let used = 0; try { const v = await st.get(k); used = v && isFinite(+v.tokens) ? +v.tokens : 0; } catch (e) { return gmErr(503, 'budget'); }
  if (used >= max) return gmErr(503, 'budget');
  const r = await kiAufruf(paket, {key:env.key, fetch:deps.fetch, frist:deps.frist});
  if (r.tokens > 0) { try { const v = await st.get(k); await st.set(k, {tokens:(v && isFinite(+v.tokens) ? +v.tokens : used) + r.tokens}); } catch (e) { /* Zähler bestmöglich */ } }
  if (!r.ok) return gmJson(502, {error:'ki', grund:r.code});
  return gmJson(200, r.antwort);
}
