/* Gemeinsame Grundlage für die Coach-Funktionen (/api/push, /api/coach).
   Konzept: claude/coach-konzept-technik.md §4 (Origin-Prüfung, Team-Code, Größenprüfung, Protokolle aus).
   Nur WebCrypto und Web-Standard-Objekte (Request, Response, TextEncoder), keine node:-Importe: läuft in Node 22 und
   im Browser (Testseite). Keine console-Ausgaben; Antworten enthalten nie Inhalte aus der Anfrage. */

const te = new TextEncoder();
export const GM_MAX = 8192;

export class GmFehler extends Error { constructor(status, code){ super(code); this.status = status; this.code = code; } }

/* JSON-Antwort ohne Zwischenspeicher. Fehler nur als Code mit festem Text, nie mit Inhalten. */
export function gmJson(status, body, extra){
  return new Response(JSON.stringify(body), {status, headers:{'content-type':'application/json; charset=utf-8', 'cache-control':'no-store', 'x-content-type-options':'nosniff', ...(extra || {})}});
}
const GM_TXT = {method:'Nicht erlaubt.', origin:'Nicht erlaubt.', team:'Team-Code fehlt oder stimmt nicht.', input:'Ungültige Anfrage.', size:'Anfrage zu groß.', rate:'Zu viele Anfragen. Bitte später noch einmal.', 'rate-ip':'Gerade zu viele Anfragen. Bitte in einer Stunde noch einmal.', none:'Kein Eintrag vorhanden.', config:'Der Dienst ist noch nicht eingerichtet.', push:'Die Benachrichtigung konnte nicht zugestellt werden.', gone:'Dieses Gerät ist beim Push-Dienst nicht mehr angemeldet.', budget:'Das Monatsbudget ist erreicht.', ki:'Der Bericht konnte nicht erzeugt werden.', server:'Interner Fehler.'};
/* extra: zusätzliche Kopfzeilen (etwa Retry-After) */
export const gmErr = (status, code, extra) => gmJson(status, {error:code, message:GM_TXT[code] || GM_TXT.server}, extra);

/* Aufrufe nur aus der App selbst (wie garmin.mjs): Origin derselben Adresse oder Sec-Fetch-Site same-origin */
export function gmSameOrigin(req){
  const origin = req.headers.get('origin'), site = req.headers.get('sec-fetch-site');
  if (origin) { try { return new URL(origin).host === new URL(req.url).host; } catch (e) { return false; } }
  return site === 'same-origin';
}

/* Team-Code in konstanter Zeit vergleichen: beide Seiten erst hashen (gleiche Länge), dann ohne frühen Abbruch */
export async function gmTeamOk(given, expected){
  const e = String(expected || ''); if (!e) return false;
  const g = String(given || '').slice(0, 200);
  const [a, b] = await Promise.all([g, e].map(s => globalThis.crypto.subtle.digest('SHA-256', te.encode(s))));
  const A = new Uint8Array(a), B = new Uint8Array(b); let d = 0;
  for (let i = 0; i < A.length; i++) d |= A[i] ^ B[i];
  return d === 0 && g.length > 0;
}
export async function gmHash(s){
  const h = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', te.encode(String(s))));
  return [...h].map(x => x.toString(16).padStart(2, '0')).join('');
}
/* Geräte-Kennung: zufällig vom Gerät, nur Zeichen aus base64url */
export const gmIdOk = id => typeof id === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(id);

/* Anfrage lesen: höchstens max Byte, ein JSON-Objekt */
export async function gmLies(req, max){
  const m = max || GM_MAX;
  if (+(req.headers.get('content-length') || 0) > m) throw new GmFehler(413, 'size');
  let txt; try { txt = await req.text(); } catch (e) { throw new GmFehler(400, 'input'); }
  if (te.encode(txt).length > m) throw new GmFehler(413, 'size');
  let o; try { o = JSON.parse(txt); } catch (e) { throw new GmFehler(400, 'input'); }
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new GmFehler(400, 'input');
  return o;
}
/* Nur feste Felder übernehmen, unbekannte verwerfen. schema: {feld: prüf(v) → Wert | undefined} */
export function gmFelder(o, schema){
  const out = {};
  for (const k of Object.keys(schema)) { if (!Object.prototype.hasOwnProperty.call(o, k)) continue; const v = schema[k](o[k]); if (v !== undefined) out[k] = v; }
  return out;
}
/* Text säubern: Steuerzeichen raus, Leerraum zusammenfassen, kürzen */
export const gmText = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : undefined;
export const gmDatumOk = s => { if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; const d = new Date(s + 'T12:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s; };
export function gmZoneOk(z){
  if (typeof z !== 'string' || z.length > 64 || !/^[A-Za-z0-9_+\-/]+$/.test(z)) return false;
  try { new Intl.DateTimeFormat('en-US', {timeZone:z}); return true; } catch (e) { return false; }
}

/* Ratenbegrenzung pro Schlüssel (bestmöglich, im Arbeitsspeicher der Funktionsinstanz).
   Ergebnis: false (frei) oder die Wartezeit in ms bis zum Ende des Fensters (mindestens 1, also wahr). */
export function gmRate(n, win){
  const hits = new Map();
  return (key, now) => { const t = now != null ? now : Date.now(), e = hits.get(key);
    if (!e || t - e.t0 > win) { if (hits.size > 5000) hits.clear(); hits.set(key, {n:1, t0:t}); return false; }
    e.n++; return e.n > n ? Math.max(1, e.t0 + win - t) : false; };
}
export const gmIp = (req, context) => (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || 'unbekannt';
/* Umgebungsvariablen: Netlify.env (Functions v2) oder process.env, im Browser leer */
export function gmEnv(k){
  try { if (globalThis.Netlify && globalThis.Netlify.env) { const v = globalThis.Netlify.env.get(k); if (v != null) return v; } } catch (e) {}
  try { return (globalThis.process && globalThis.process.env && globalThis.process.env[k]) || ''; } catch (e) { return ''; }
}
