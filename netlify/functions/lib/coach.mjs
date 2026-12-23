/* Kern von /api/coach (Teil 18c, Variante B): Spruch des Tages von der KI (Claude Opus 5.5; Entscheidung des Nutzers nach dem Modellvergleich vom 28.11.2026).
   Regeln: claude/coach-ki-regeln.md §0 (Paket v3), §1 (Systemprompt), claude/coach-konzept-technik.md §3 (Budget), §4
   (Datenschutz, Missbrauchsschutz, Protokolle aus). Alles hier ist mit austauschbarem fetch und Speicher gebaut, damit es
   im Browser testbar ist (tests/coach-ki.test.js). Nur Web-Standard-Objekte, keine node:-Importe, keine console-Ausgaben.
   An den KI-Anbieter geht nur Systemprompt + bereinigtes Paket v3, ohne IP, Geräte-Kennung und Team-Code.
   Die KI schreibt nur den Spruch; Einschätzung, Einheit und Teaser bleiben in der App (18b). Die maßgebliche Prüfung des
   Spruchs läuft in der App; hier wird nur die Form der Antwort geprüft. Ältere Pakete (v2) werden abgelehnt. */
import {gmJson, gmErr, gmSameOrigin, gmTeamOk, gmHash, gmIdOk, gmLies, gmText, gmRate, gmIp, GmFehler} from './gemeinsam.mjs';
import {KI_PROMPT} from './coach-prompt.mjs';
import {kiDaNotizen, kiDaHat, KI_DA_PROMPT} from './coach-daten.mjs';

export const KI_URL = 'https://api.anthropic.com/v1/messages';
export const KI_MODELL = 'claude-opus-5-5';
export const KI_VERSION = '2026-10-21';
export const KI_MAX_TOKENS = 4000; /* Denken (adaptiv) zählt mit; ein Spruch braucht wenig, bezahlt wird nur, was genutzt wird (Messung: tools/coach-probe.py) */
export const KI_FRIST = 20e3;
/* Monatsbudget nach Preis, gemeinsam für Spruch (F40) und Fragen an den Coach (F41). Einheit ist ein Eingabe-Token von Opus 5.5 zu
   4 $ je 1 Mio.; kiTokens rechnet alles andere nach seinem Preis um: Ausgabe ×5 (20 $), Schreiben in den Zwischenspeicher ×1,25 (5 $),
   Lesen ×0,05 (0,20 $), Fast Mode alles ×2. 4,75 Mio. Einheiten sind 19 $ und stoppen knapp vor dem
   Ausgabenlimit in der Anthropic-Console (20 $ im Monat, Entscheidung des Nutzers), das die harte Grenze bleibt: Der Zähler ist bestmöglich (kein
   gesperrtes Lesen und Schreiben). Ein Spruch mit 3.200 Tokens Eingabe und 400 Ausgabe zählt 5.200 Einheiten (2,1 Cent).
   COACH_BUDGET_TOKENS gilt in derselben Einheit (250.000 = 1 $). */
export const KI_BUDGET_STD = 4.75e6;
/* Bricht eine abgeschickte Anfrage ab (Zeitlimit, Netzfehler), kommt keine Verbrauchsangabe zurück, Anthropic rechnet sie
   aber womöglich ab: pauschal buchen, damit das Budget nicht unbemerkt überzogen wird: 6.000 Einheiten (2,4 Cent), etwas mehr als ein Spruch. */
export const KI_PAUSCHAL = 6000;
/* F74: Der Prompt von „Frag Caden“ ist viel länger als der des Spruchs. Mit Fast Mode darum aus der wirklichen Länge: gemessen etwa 1,8 Zeichen je
   Token (23.12.2026: 31.400 Tokens), alles neu in den Zwischenspeicher (1,25), dazu 1.000 Tokens Ausgabe (×5), alles doppelt wie in kiTokens. */
export const kiPauschal = (paket, prompt, schnell) => schnell ? Math.max(KI_PAUSCHAL, Math.round(2 * (1.25 * ([].concat(prompt).join('').length + JSON.stringify(paket).length) / 1.8 + 5 * 1000))) : KI_PAUSCHAL;
export const KI_ANTWORT_SCHEMA = {type:'object', properties:{spruch:{type:'string'}}, required:['spruch'], additionalProperties:false};
export const KI_FELDER = ['spruch'];
export const KI_EFFORT = 'medium';

/* ---------- Paket v3 prüfen: nur feste Felder, Aufzählungen, Zahlenbereiche, Texte gekürzt ---------- */
const E = {
  ton:['kumpel', 'antreiber', 'sachlich'], wd:['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], tag:['training', 'ruhetag'],
  art:['hart', 'locker', 'lang', 'check', 'event'],
  lage:['VOR', 'WETTER', 'RT', 'NEU', 'VERP', 'ERF', 'HART', 'LOCKER', 'CHECK', 'EVENT'],
  anrede:['Rakete', 'Maschine', 'Granate', 'rocket', 'machine', 'legend'],
  wetter:['Regen', 'Gewitter', 'kalt', 'heiß', 'Wind', 'rain', 'thunderstorm', 'cold', 'hot', 'wind']
};
/* F43: Fitness-Wörter (Steckbrief, nur mit Zustimmung in der App); gleich CO_FS_TREND, CO_FS_FORM und CO_FS_PH in 48a-coach-paket.js */
export const KI_FS_TREND = ['steigt deutlich', 'steigt leicht', 'hält', 'sinkt', 'sinkt gewollt', 'sinkt nach Pause'];
export const KI_FS_FORM = ['sehr frisch', 'frisch', 'ausgewogen', 'müde', 'sehr müde', 'fordernd, noch unsicher', 'noch offen'];
export const KI_FS_PHASE = ['Allgemeine Vorbereitung', 'Basis', 'Aufbau', 'Spitze', 'Tapering', 'Test und Entlastung', 'Abschluss', 'Form halten', 'Regeneration', 'Wiederaufbau',
  'General preparation', 'Base', 'Build', 'Peak', 'Test and recovery', 'Finish', 'Maintain form', 'Rebuild'];
/* F55: Einschätzung aus den Garmin-Nachtwerten (nur mit eigener Zustimmung in der App); gleich HG_KI_STUFE und HG_KI_WERT in 25c. Nie Zahlen. */
export const KI_NACHT_STUFE = ['Bereit', 'Eher ruhig', 'Erholung zuerst'];
export const KI_NACHT_WERT = ['Schlaf', 'HFV', 'Ruhepuls'];
const en = (v, L) => L.includes(v) ? v : null;
const zahl = (v, lo, hi, ganz) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi && (!ganz || Number.isInteger(v)) ? v : null;
const txt = (v, n) => { const t = gmText(v, n); return t ? t : null; };
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
/* F43: Wörter für den Spruch: genau die Felder trend, form, phase, eventInTagen (je null erlaubt); sonst ungültig (false) */
const nl = (v, f) => v === null ? null : f(v);
function kiFitSpruch(f){
  if (f === undefined) return null;
  f = obj(f); if (!f) return false;
  const k = Object.keys(f); if (k.length !== 4 || !['trend', 'form', 'phase', 'eventInTagen'].every(x => k.includes(x))) return false;
  const o = {trend:nl(f.trend, v => en(v, KI_FS_TREND)), form:nl(f.form, v => en(v, KI_FS_FORM)), phase:nl(f.phase, v => en(v, KI_FS_PHASE)), eventInTagen:nl(f.eventInTagen, v => zahl(v, 0, 730, true))};
  return k.every(x => f[x] === null || o[x] !== null) ? o : false;
}
/* F55: genau die Felder stufe (festes Wort) und auffaellig (höchstens drei verschiedene feste Wörter, in fester Reihenfolge); sonst ungültig (false) */
function kiNacht(n){
  if (n === undefined) return null;
  n = obj(n); if (!n) return false;
  const k = Object.keys(n); if (k.length !== 2 || !k.includes('stufe') || !k.includes('auffaellig')) return false;
  if (typeof n.stufe !== 'string' || !KI_NACHT_STUFE.includes(n.stufe) || !Array.isArray(n.auffaellig) || n.auffaellig.length > KI_NACHT_WERT.length) return false;
  if (!n.auffaellig.every(w => typeof w === 'string' && KI_NACHT_WERT.includes(w)) || new Set(n.auffaellig).size !== n.auffaellig.length) return false;
  return {stufe:n.stufe, auffaellig:KI_NACHT_WERT.filter(w => n.auffaellig.includes(w))};
}
/* Ohne Lage gibt es keinen Spruch, also keine Anfrage. Unbekannte Felder (Name, Form, Plan, Regel …) fallen weg; ein ungültiges Feld fit (F43) weist das Paket ab. */
export function kiPaket(o){
  o = obj(o); if (!o || o.v !== 3) return undefined;
  const sprache = o.sprache === 'en' ? 'en' : o.sprache === 'de' ? 'de' : null, ton = en(o.ton, E.ton), wt = en(o.wochentag, E.wd), ta = en(o.tagesart, E.tag);
  const sp = obj(o.spruch), lage = sp ? en(sp.lage, E.lage) : null;
  if (!sprache || !ton || !wt || !ta || !lage) return undefined;
  const ei = obj(o.einheit), st = obj(o.stil), fit = kiFitSpruch(o.fit); if (fit === false) return undefined;
  const nacht = kiNacht(o.nacht); if (nacht === false) return undefined;
  /* F63 (AU-20): Notizen von heute und gestern, nur mit eigener Zustimmung in der App; ungültig weist das Paket ab */
  let notizen; if ('notizen' in o) { notizen = kiDaNotizen(o.notizen, 2, 1); if (!notizen) return undefined; }
  return {v:3, sprache, ton, wochentag:wt, tagesart:ta,
    spruch:{lage, anrede:en(sp.anrede, E.anrede), erf7:typeof sp.erf7 === 'string' && /^\d{1,2} (von|of) \d{1,2}$/.test(sp.erf7) ? sp.erf7 : null, datentag:lage === 'NEU' ? zahl(sp.datentag, 0, 9999, true) : null},
    einheit:ei ? {titel:txt(ei.titel, 60), art:en(ei.art, E.art)} : null,
    wetter:lage === 'WETTER' ? en(o.wetter, E.wetter) : null,
    ruhig:o.ruhig === true,
    stil:st ? {spruch:txt(st.spruch, 160)} : null,
    verlauf:(Array.isArray(o.verlauf) ? o.verlauf : []).slice(-7).map(x => txt(x, 120)).filter(Boolean), ...(fit ? {fit} : {}), ...(nacht ? {nacht} : {}), ...(notizen ? {notizen} : {})};
}

/* ---------- Aufruf der KI (reine Funktion, fetch austauschbar) ---------- */
/* F41: Schema der Antwort als Parameter (Wunsch-Weg); ohne Angabe gilt das Spruch-Schema (F40 unverändert).
   F54 (Prompt-Caching, Anthropic Messages API): Der feste Systemprompt steht als Liste von Text-Blöcken, jeder mit
   cache_control {type:'ephemeral'} (höchstens 4 Haltepunkte; hier 1 bzw. 2). Folgeanfragen mit demselben Prompt lesen den
   Teil aus dem Zwischenspeicher (günstigere Eingabe-Tokens); das Paket (messages) bleibt außerhalb des Zwischenspeichers.
   prompt: Text oder Liste von Texten (Wunsch-Weg w5: Grundprompt + Ergänzung). Der Zwischenspeicher gilt je Schema getrennt
   (das Antwortschema in output_config gehört zum festen Teil): w1–w4 und w5 haben je einen eigenen Eintrag, ebenso der Spruch. */
export const KI_CACHE = {type:'ephemeral'};
export function kiSystem(prompt){
  return (Array.isArray(prompt) ? prompt : [prompt || KI_PROMPT]).filter(t => typeof t === 'string' && t).map(t => ({type:'text', text:t, cache_control:KI_CACHE}));
}
export function kiBody(paket, prompt, schema, schnell){
  const b = {model:KI_MODELL, max_tokens:KI_MAX_TOKENS, system:kiSystem(prompt), messages:[{role:'user', content:JSON.stringify(paket)}],
    output_config:{effort:KI_EFFORT, format:{type:'json_schema', schema:schema || KI_ANTWORT_SCHEMA}}};
  /* Wunsch „Coach deutlich schneller ohne Qualitätseinbußen“ (21.12.2026): Fast Mode = dasselbe Modell mit derselben Denktiefe,
     nur schnellere Ausgabe (bis 2,5×), doppelter Preis. Nur für „Frag den Coach“ (KI_WU_CFG.schnell). */
  if (schnell) b.speed = 'fast';
  return b;
}
/* Form der Antwort: genau das Feld spruch als Text, gekürzt. Inhalt prüft die App. */
export function kiAntwort(a){
  if (!obj(a)) return undefined;
  const k = Object.keys(a); if (k.length !== 1 || !KI_FELDER.every(f => typeof a[f] === 'string')) return undefined;
  return {spruch:a.spruch.slice(0, 200)};
}
/* F54: Mit Prompt-Caching zählt Anthropic den zwischengespeicherten Teil getrennt (input_tokens enthält ihn dann nicht). Damit das
   Monatsbudget nicht unbemerkt überzogen wird, zählt jede Art mit ihrem Preisfaktor gegenüber normaler Eingabe:
   Ausgabe 5, Schreiben in den Zwischenspeicher 1,25, Lesen 0,05, gerundet. */
/* Fast Mode kostet das Doppelte: zählt doppelt, damit das Monatsbudget in Dollar stimmt */
const kiTokens = j => { const u = j && obj(j.usage); if (!u) return 0; const n = Math.round(((+u.input_tokens || 0) + 5 * (+u.output_tokens || 0) + 1.25 * (+u.cache_creation_input_tokens || 0) + .05 * (+u.cache_read_input_tokens || 0)) * (u.speed === 'fast' ? 2 : 1)); return isFinite(n) && n > 0 ? n : 0; };
/* Ergebnis: {ok:true, antwort, tokens} oder {ok:false, code, tokens}. code: http, ki-rate, ki-server, refusal, max_tokens, format, zeit, netz.
   Bei zeit und netz ist tokens die Pauschale: bei zeit kiPauschal (die Anfrage lief und wird berechnet), bei netz KI_PAUSCHAL. F41: o.schema und o.antwort (Formprüfung) als Parameter,
   ohne Angabe Spruch-Schema und kiAntwort. */
export async function kiAufruf(paket, o){
  o = o || {}; const f = o.fetch || globalThis.fetch, ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), o.frist || KI_FRIST); let pr;
  try {
    /* F54: Prompt und Schema dürfen vom Paket abhängen (Wunsch-Weg: w5 mit Ergänzung und eigenem Schema) */
    pr = typeof o.prompt === 'function' ? o.prompt(paket) : o.prompt; const sc = typeof o.schema === 'function' ? o.schema(paket) : o.schema;
    const ruf = schnell => f(KI_URL, {method:'POST', headers:{'content-type':'application/json', 'x-api-key':String(o.key || ''), 'anthropic-version':KI_VERSION}, body:JSON.stringify(kiBody(paket, pr, sc, schnell)), signal:ctl.signal});
    let r = await ruf(!!o.schnell);
    /* Fast Mode ausgelastet (429/529): sofort einmal in normaler Geschwindigkeit, statt zu warten oder zu scheitern */
    if (o.schnell && (r.status === 429 || r.status === 529)) { try { await r.body?.cancel?.(); } catch (e) { /* egal */ } r = await ruf(false); }
    let j = null; try { j = await r.json(); } catch (e) { j = null; }
    const tokens = kiTokens(j);
    if (!r.ok) return {ok:false, code:r.status === 429 ? 'ki-rate' : r.status >= 500 ? 'ki-server' : 'http', tokens};
    /* Antwort nicht lesbar (Abbruch beim Lesen): Anthropic rechnet sie trotzdem ab, darum die Pauschale buchen */
    if (!j) return {ok:false, code:ctl.signal.aborted ? 'zeit' : 'format', tokens:kiPauschal(paket, pr || KI_PROMPT, !!o.schnell)};
    if (j.stop_reason === 'refusal') return {ok:false, code:'refusal', tokens};
    if (j.stop_reason === 'max_tokens') return {ok:false, code:'max_tokens', tokens};
    /* Denk-Blöcke überspringen, der erste Text-Block ist die Antwort */
    const b = (Array.isArray(j.content) ? j.content : []).find(c => c && c.type === 'text' && typeof c.text === 'string');
    if (!b) return {ok:false, code:'format', tokens};
    let a; try { a = JSON.parse(b.text); } catch (e) { return {ok:false, code:'format', tokens}; }
    const antwort = (o.antwort || kiAntwort)(a, paket); if (!antwort) return {ok:false, code:'format', tokens};
    return {ok:true, antwort, tokens};
  } catch (e) { const zeit = !!e && e.name === 'AbortError'; return {ok:false, code:zeit ? 'zeit' : 'netz', tokens:zeit ? kiPauschal(paket, pr || KI_PROMPT, !!o.schnell) : KI_PAUSCHAL}; }
  finally { clearTimeout(tm); }
}

/* ---------- Budget: ein Zähler je Monat (UTC), ohne Personenbezug ---------- */
export const kiMonat = now => 'tokens-' + new Date(now).toISOString().slice(0, 7);
export function kiBudget(v){ const n = Math.floor(+v); return isFinite(n) && n > 0 ? n : KI_BUDGET_STD; }

/* ---------- Anfragen an /api/coach ----------
   deps: {store:{get, set} (Budget), env:{team, key, budget}, fetch?, now?}
   Kopfzeilen: x-coach-team (Team-Code), x-coach-geraet (zufällige Geräte-Kennung). Körper: Paket v3, höchstens 8 KB.
   Grenzen bestmöglich im Arbeitsspeicher: 2 Aufrufe je Gerät und Kalendertag (UTC, wie der Tageszähler der App nach
   Datum und nicht als gleitende 24 Stunden), 20 je IP und Stunde. Harte Grenze: Monatsbudget. */
const kiIpRate = gmRate(20, 36e5), kiGerRate = gmRate(2, 864e5);
/* Montag der laufenden Woche (UTC) als Datum, Schlüssel der Wochengrenze (cfg.woche) */
export const kiMontag = now => { const d = new Date(now); return new Date(now - (d.getUTCDay() + 6) % 7 * 864e5).toISOString().slice(0, 10); };
/* Einstellungen eines Wegs: Spruch (F40) oder Wunsch (F41, lib/coach-wunsch.mjs). Budget und Zähler sind gemeinsam. */
/* F63: mit Notizen der Zusatzblock KI_DA_PROMPT (eigener Cache-Haltepunkt); ohne bleibt der Prompt wie bisher */
export const kiSpruchPrompt = p => kiDaHat(p) ? [KI_PROMPT, KI_DA_PROMPT] : KI_PROMPT;
const KI_SPRUCH = {paket:kiPaket, ipRate:kiIpRate, gerRate:kiGerRate, tag:'coach-ki', prompt:kiSpruchPrompt};
export async function kiAnfrage(req, context, deps){ return kiAnfrageMit(req, context, deps, KI_SPRUCH); }
/* cfg: {paket (Whitelist), ipRate, gerRate, tag (Schlüssel der Gerätegrenze), woche? (Gerätegrenze je Kalenderwoche statt je Tag), ipCode? (Fehlercode der IP-Grenze, Standard 'rate'), prompt?, schema?, antwort? (Formprüfung),
   max? (F54: höchste Größe der Anfrage in Byte, Standard GM_MAX = 8 KB)} */
export async function kiAnfrageMit(req, context, deps, cfg){
  try { return await kiHandle(req, context, deps || {}, cfg || KI_SPRUCH); }
  catch (e) { return e instanceof GmFehler ? gmErr(e.status, e.code) : gmErr(500, 'server'); }
}
async function kiHandle(req, context, deps, cfg){
  const env = deps.env || {}, now = deps.now != null ? deps.now : Date.now(), st = deps.store;
  if (!gmSameOrigin(req)) return gmErr(403, 'origin');
  if (req.method !== 'POST') return gmErr(405, 'method');
  /* F44: eigene Grenze je IP; cfg.ipCode unterscheidet sie für den Wunsch ('rate-ip') von der Gerätegrenze ('rate'), mit Retry-After */
  const ipw = cfg.ipRate(gmIp(req, context), now); if (ipw) return gmErr(429, cfg.ipCode || 'rate', cfg.ipCode ? {'retry-after':String(Math.ceil(ipw / 1e3))} : undefined);
  if (!env.team || !env.key || !st) return gmErr(503, 'config');
  if (!(await gmTeamOk(req.headers.get('x-coach-team'), env.team))) return gmErr(403, 'team');
  const id = req.headers.get('x-coach-geraet'); if (!gmIdOk(id)) return gmErr(400, 'input');
  const paket = cfg.paket(await gmLies(req, cfg.max));
  if (!paket) return gmErr(400, 'input');
  if (cfg.gerRate(await gmHash(cfg.tag + ':' + id + ':' + (cfg.woche ? kiMontag(now) : new Date(now).toISOString().slice(0, 10))), now)) return gmErr(429, 'rate');
  const k = kiMonat(now), max = kiBudget(env.budget);
  let used = 0; try { const v = await st.get(k); used = v && isFinite(+v.tokens) ? +v.tokens : 0; } catch (e) { return gmErr(503, 'server'); } /* Zähler nicht lesbar: keine KI-Anfrage, aber nicht „Monatsbudget aufgebraucht“ melden */
  if (used >= max) return gmErr(503, 'budget');
  const r = await kiAufruf(paket, {key:env.key, fetch:deps.fetch, frist:deps.frist || cfg.frist, prompt:cfg.prompt, schema:cfg.schema, antwort:cfg.antwort, schnell:!!cfg.schnell});
  if (r.tokens > 0) { try { const v = await st.get(k); await st.set(k, {tokens:(v && isFinite(+v.tokens) ? +v.tokens : used) + r.tokens}); } catch (e) { /* Zähler bestmöglich */ } }
  if (!r.ok) return gmJson(502, {error:'ki', grund:r.code});
  return gmJson(200, r.antwort);
}
