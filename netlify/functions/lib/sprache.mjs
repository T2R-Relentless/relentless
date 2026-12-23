/* Kern von /api/sprache (F65 Spracheingabe und -steuerung, claude/konzept-spracheingabe-2026-12-20.md).
   Zwei Wege, beide nur aus der App selbst (Same-Origin), mit Pro-Code (x-coach-team) und Geräte-Kennung (x-coach-geraet):
   - POST /api/sprache/text: Körper ist die Aufnahme selbst (audio/webm oder audio/mp4, höchstens SP_AUDIO_MAX Byte), Sprache in
     x-sprache-sprache (de oder en). Die Aufnahme geht an Groq (whisper-large-v3-turbo, USA) und liegt nur im Arbeitsspeicher;
     sie wird nirgends gespeichert und in kein Protokoll geschrieben. Antwort: {text, sek, heute}.
   - POST /api/sprache/stimme: JSON {text, sprache}, höchstens SP_TEXT_MAX Zeichen. Der Text geht an Google Cloud Text-to-Speech
     (Chirp 3 HD, EU-Endpunkt). Antwort: MP3 (audio/mpeg), nichts wird gespeichert.
   Grenzen bestmöglich im Arbeitsspeicher der Funktionsinstanz: je Gerät und Kalendertag (UTC) SP_TAG_SEK Sekunden Aufnahme und
   SP_STIMME_N Vorlesungen, 60 Anfragen je IP und Stunde. Harte Grenze: Monatsbudget in Cent (SPRACHE_BUDGET_CENT), ein Zähler je
   Monat ohne Personenbezug im selben Speicher wie das Token-Budget des Coachs.
   fetch, Speicher, Uhr und Frist sind austauschbar (Tests). Nur Web-Standard-Objekte, keine node:-Importe, keine console-Ausgaben. */
import {gmJson, gmErr, gmSameOrigin, gmTeamOk, gmHash, gmIdOk, gmLies, gmText, gmRate, gmIp, GmFehler} from './gemeinsam.mjs';

export const SP_STT_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
export const SP_STT_MODELL = 'whisper-large-v3-turbo';
export const SP_TTS_URL = 'https://eu-texttospeech.googleapis.com/v1/text:synthesize';
/* Eine ruhige, neutrale Stimme je Sprache (Chirp 3 HD „Charon“); die Sprache folgt der App */
export const SP_STIMME = {de:{languageCode:'de-DE', name:'de-DE-Chirp3-HD-Charon'}, en:{languageCode:'en-US', name:'en-US-Chirp3-HD-Charon'}};
export const SP_AUDIO_MAX = 2 * 1024 * 1024, SP_AUDIO_MIN = 200;
export const SP_SEK_MAX = 60, SP_TAG_SEK = 900, SP_TEXT_MAX = 1000, SP_STIMME_N = 40;
export const SP_FRIST = 25e3;
/* Monatsbudget in Cent (US-Dollar-Cent der Anbieterpreise), Standard 5 $ */
export const SP_BUDGET_STD = 500;
/* Preise (Stand 20.12.2026): Groq 0,04 $ je Stunde, mindestens 10 s je Anfrage; Google Chirp 3 HD 30 $ je 1 Mio. Zeichen
   (das Gratiskontingent von Google ist nicht abgezogen, der Zähler liegt also eher zu hoch) */
export const spCentText = sek => Math.max(10, +sek || 0) * 4 / 3600;
export const spCentStimme = n => (+n || 0) * 30 * 100 / 1e6;
/* WAV: Ersatzaufnahme der App (16 kHz, mono), wenn der Rekorder nichts Brauchbares geliefert hat (siWav in 48q).
   Formate der Aufnahme: Chrome und neuere iPhones nehmen WebM/Opus auf, ältere iPhones MP4 (AAC). Die Endung hilft Groq beim Erkennen. */
export const SP_TYPEN = {'audio/webm':'aufnahme.webm', 'audio/mp4':'aufnahme.m4a', 'audio/x-m4a':'aufnahme.m4a', 'audio/ogg':'aufnahme.ogg', 'audio/wav':'aufnahme.wav'};
export const spTyp = ct => { const t = String(ct || '').split(';')[0].trim().toLowerCase(); return SP_TYPEN[t] ? t : ''; };
export const spMonat = now => 'sprache-cent-' + new Date(now).toISOString().slice(0, 7);
export function spBudget(v){ const n = Math.floor(+v); return isFinite(n) && n > 0 ? n : SP_BUDGET_STD; }
/* Typische Füllsätze von Whisper bei Stille oder Rauschen: kein echter Inhalt */
const SP_LEER = /^(?:untertitel (?:der amara\.org-community|im auftrag des zdf.*|von stephanie geiges)|vielen dank(?: fürs zuschauen)?|thank you(?: for watching)?|thanks for watching|\.+|…)[.!]?$/i;

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
/* Base64 → Bytes (atob gibt es in Node ab 16 und im Browser) */
function spBytes(b64){ const s = globalThis.atob(String(b64 || '')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }

/* ---------- Umschrift (Groq) ----------
   Ergebnis {ok:true, text, sek} oder {ok:false, code, sek}. sek ist die abgerechnete Dauer (bei Abbruch pauschal SP_SEK_MAX). */
export async function spUmschrift(audio, typ, sprache, o){
  o = o || {}; const f = o.fetch || globalThis.fetch, ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), o.frist || SP_FRIST);
  try {
    const fd = new FormData();
    fd.append('file', new Blob([audio], {type:typ}), SP_TYPEN[typ] || 'aufnahme.webm');
    fd.append('model', SP_STT_MODELL); fd.append('language', sprache === 'en' ? 'en' : 'de');
    fd.append('response_format', 'verbose_json'); fd.append('temperature', '0');
    const r = await f(SP_STT_URL, {method:'POST', headers:{authorization:'Bearer ' + String(o.key || '')}, body:fd, signal:ctl.signal});
    let j = null; try { j = await r.json(); } catch (e) { j = null; }
    const d = j && isFinite(+j.duration) && +j.duration > 0 ? +j.duration : (o.dauer || SP_SEK_MAX);
    if (!r.ok) return {ok:false, code:r.status === 429 ? 'stt-rate' : r.status >= 500 ? 'stt-server' : 'http', sek:r.status >= 500 || r.status === 429 ? 0 : d};
    if (!obj(j) || typeof j.text !== 'string') return {ok:false, code:'format', sek:d};
    /* Abschnitte, die Whisper selbst für Stille hält, fallen weg; bleibt nichts, gab es nichts zu verstehen */
    const seg = Array.isArray(j.segments) ? j.segments.filter(s => obj(s) && typeof s.text === 'string') : null;
    let text = seg && seg.length ? seg.filter(s => !(+s.no_speech_prob > .6 && +s.avg_logprob < -.7)).map(s => s.text).join(' ') : j.text;
    text = gmText(text, SP_TEXT_MAX) || ''; if (SP_LEER.test(text)) text = '';
    return {ok:true, text, sek:d};
  } catch (e) { return {ok:false, code:e && e.name === 'AbortError' ? 'zeit' : 'netz', sek:SP_SEK_MAX}; }
  finally { clearTimeout(tm); }
}

/* ---------- Stimme (Google Cloud Text-to-Speech, EU-Endpunkt) ----------
   Ergebnis {ok:true, mp3:Uint8Array} oder {ok:false, code}. Der Schlüssel geht als Kopfzeile, nie in der Adresse. */
export async function spStimme(text, sprache, o){
  o = o || {}; const f = o.fetch || globalThis.fetch, ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), o.frist || SP_FRIST);
  try {
    const body = {input:{text}, voice:SP_STIMME[sprache === 'en' ? 'en' : 'de'], audioConfig:{audioEncoding:'MP3'}};
    const r = await f(SP_TTS_URL, {method:'POST', headers:{'content-type':'application/json', 'x-goog-api-key':String(o.key || '')}, body:JSON.stringify(body), signal:ctl.signal});
    let j = null; try { j = await r.json(); } catch (e) { j = null; }
    if (!r.ok) return {ok:false, code:r.status === 429 ? 'tts-rate' : r.status >= 500 ? 'tts-server' : 'http'};
    if (!obj(j) || typeof j.audioContent !== 'string' || !j.audioContent) return {ok:false, code:'format'};
    let mp3; try { mp3 = spBytes(j.audioContent); } catch (e) { return {ok:false, code:'format'}; }
    return mp3.length ? {ok:true, mp3} : {ok:false, code:'format'};
  } catch (e) { return {ok:false, code:e && e.name === 'AbortError' ? 'zeit' : 'netz'}; }
  finally { clearTimeout(tm); }
}

/* ---------- Grenzen ---------- */
const spIpRate = gmRate(60, 36e5), spStimmeRate = gmRate(SP_STIMME_N, 864e5);
/* Sekunden je Gerät und Tag (Schlüssel: Prüfwert aus Kennung und Datum, kein Klartext) */
const spSek = new Map();
const spSekLies = k => spSek.get(k) || 0;
function spSekBuch(k, s){ if (spSek.size > 5000) spSek.clear(); spSek.set(k, spSekLies(k) + s); return spSekLies(k); }
async function spCentLies(st, k){ const v = await st.get(k); return v && isFinite(+v.cent) ? +v.cent : 0; }
async function spCentBuch(st, k, c){ if (!(c > 0)) return; try { await st.set(k, {cent:Math.round((await spCentLies(st, k) + c) * 1e4) / 1e4}); } catch (e) { /* Zähler bestmöglich */ } }

/* ---------- Anfragen an /api/sprache/… ----------
   deps: {store:{get, set} (Budget), env:{team, groq, google, budget}, fetch?, now?, frist?} */
export async function spAnfrage(req, context, deps){
  try { return await spHandle(req, context, deps || {}); }
  catch (e) { return e instanceof GmFehler ? gmErr(e.status, e.code) : gmErr(500, 'server'); }
}
async function spHandle(req, context, deps){
  const env = deps.env || {}, now = deps.now != null ? deps.now : Date.now(), st = deps.store;
  if (!gmSameOrigin(req)) return gmErr(403, 'origin');
  if (req.method !== 'POST') return gmErr(405, 'method');
  let weg = ''; try { weg = new URL(req.url).pathname.replace(/\/+$/, ''); } catch (e) { return gmErr(400, 'input'); }
  const art = weg.endsWith('/sprache/text') ? 'text' : weg.endsWith('/sprache/stimme') ? 'stimme' : '';
  if (!art) return gmErr(404, 'input');
  const ipw = spIpRate(gmIp(req, context), now); if (ipw) return gmErr(429, 'rate-ip', {'retry-after':String(Math.ceil(ipw / 1e3))});
  if (!env.team || !st || !(art === 'text' ? env.groq : env.google)) return gmErr(503, 'config');
  if (!(await gmTeamOk(req.headers.get('x-coach-team'), env.team))) return gmErr(403, 'team');
  const id = req.headers.get('x-coach-geraet'); if (!gmIdOk(id)) return gmErr(400, 'input');
  const tag = new Date(now).toISOString().slice(0, 10), mk = spMonat(now), max = spBudget(env.budget);
  const budgetVoll = async () => { try { return (await spCentLies(st, mk)) >= max; } catch (e) { return true; } };
  if (art === 'text') {
    const sprache = req.headers.get('x-sprache-sprache'), typ = spTyp(req.headers.get('content-type'));
    if (sprache !== 'de' && sprache !== 'en') return gmErr(400, 'input');
    if (!typ) return gmErr(415, 'input');
    if (+(req.headers.get('content-length') || 0) > SP_AUDIO_MAX) return gmErr(413, 'size');
    const hk = await gmHash('sprache:' + id + ':' + tag);
    if (spSekLies(hk) >= SP_TAG_SEK) return gmErr(429, 'rate');
    if (await budgetVoll()) return gmErr(503, 'budget');
    let audio; try { audio = await req.arrayBuffer(); } catch (e) { return gmErr(400, 'input'); }
    if (audio.byteLength > SP_AUDIO_MAX) return gmErr(413, 'size');
    if (audio.byteLength < SP_AUDIO_MIN) return gmJson(400, {error:'input', grund:'leer'});
    const dc = Math.min(SP_SEK_MAX, Math.max(1, Math.round((+req.headers.get('x-sprache-dauer') || 0) / 1e3) || SP_SEK_MAX));
    const r = await spUmschrift(audio, typ, sprache, {key:env.groq, fetch:deps.fetch, frist:deps.frist, dauer:dc});
    audio = null; /* nur im Arbeitsspeicher, sofort freigeben */
    /* Die echte Dauer zählt auf den Tageszähler (abgerechnet wird sie ohnehin). Länger als 1 Minute (mit 5 s Spielraum für das
       Ende der Aufnahme): Die App hätte vorher beenden müssen, der Text wird verworfen. */
    const sek = Math.ceil(r.sek || 0), heute = sek > 0 ? spSekBuch(hk, sek) : spSekLies(hk);
    if (r.sek > 0) await spCentBuch(st, mk, spCentText(r.sek));
    if (r.ok && r.sek > SP_SEK_MAX + 5) return gmJson(413, {error:'size', sek, heute:Math.min(SP_TAG_SEK, heute)});
    if (!r.ok) return gmJson(502, {error:'sprache', grund:r.code});
    return gmJson(200, {text:r.text, sek, heute:Math.min(SP_TAG_SEK, heute)});
  }
  const o = await gmLies(req, 4096), sprache = o.sprache === 'en' ? 'en' : o.sprache === 'de' ? 'de' : null;
  if (!sprache || typeof o.text !== 'string' || o.text.length > SP_TEXT_MAX) return gmErr(400, 'input');
  const text = gmText(o.text, SP_TEXT_MAX); if (!text) return gmErr(400, 'input');
  if (spStimmeRate(await gmHash('sprache-stimme:' + id + ':' + tag), now)) return gmErr(429, 'rate');
  if (await budgetVoll()) return gmErr(503, 'budget');
  const r = await spStimme(text, sprache, {key:env.google, fetch:deps.fetch, frist:deps.frist});
  if (r.ok || r.code === 'zeit' || r.code === 'netz') await spCentBuch(st, mk, spCentStimme(text.length));
  if (!r.ok) return gmJson(502, {error:'sprache', grund:r.code});
  return new Response(r.mp3, {status:200, headers:{'content-type':'audio/mpeg', 'cache-control':'no-store', 'x-content-type-options':'nosniff'}});
}
