/* Kern des Morgen-Push (Teil 18d): Anfragen an /api/push und der stündliche Lauf, beide mit austauschbarem Speicher,
   damit sie im Browser testbar sind (Speicher im Arbeitsspeicher, Versand als Attrappe).
   Gespeichert wird je Gerät unter sha256(Geräte-Kennung): Push-Adresse mit Schlüsseln, Wunschstunde, Zeitzone, Sprache,
   bis zu 7 kurze Sätze {datum, text} bzw. {datum, aus:true}, Zeitpunkt der letzten Aktualisierung (seen) und Datum der letzten Push (last).
   Kein Name, kein Befinden, keine Trainingsdaten außer den Sätzen. Keine console-Ausgaben. */
import {gmJson, gmErr, gmSameOrigin, gmTeamOk, gmHash, gmIdOk, gmLies, gmFelder, gmText, gmDatumOk, gmZoneOk, gmRate, gmIp, GmFehler} from './gemeinsam.mjs';
import {b64uDec, wpEndpointOk, wpSend} from './webpush.mjs';

export const PU_TITEL = 'Relentless Coach';
export const PU_TXT = {
  de:{morgen:'Guten Morgen, dein Bericht wartet.', test:'Test: So kommt deine Morgen-Nachricht an.', fahrt:'Deine Auswertung wartet.'},
  en:{morgen:'Good morning, your report is ready.', test:'Test: this is how your morning message arrives.', fahrt:'Your ride review is waiting.'}
};
const TAG = 864e5, STILL = 7 * TAG, WEG = 30 * TAG;

/* ---------- Eingaben prüfen ---------- */
function puAbo(v){
  if (!v || typeof v !== 'object') return undefined;
  const ep = typeof v.endpoint === 'string' ? v.endpoint : '', k = v.keys && typeof v.keys === 'object' ? v.keys : {};
  if (!wpEndpointOk(ep)) return undefined;
  try { const p = b64uDec(k.p256dh), a = b64uDec(k.auth); if (p.length !== 65 || p[0] !== 4 || a.length !== 16) return undefined; } catch (e) { return undefined; }
  return {endpoint:ep, p256dh:String(k.p256dh), auth:String(k.auth)};
}
function puTeaser(v){
  if (!Array.isArray(v)) return undefined;
  const out = [], seen = new Set();
  for (const t of v.slice(0, 14)) {
    if (!t || typeof t !== 'object' || !gmDatumOk(t.datum) || seen.has(t.datum)) continue;
    /* aus: an diesem Tag keine Push (Urlaub, gesperrt, vor Planstart, nach Planende; coach-ki-regeln.md PU-8) */
    if (t.aus === true) { seen.add(t.datum); out.push({datum:t.datum, aus:true}); if (out.length >= 7) break; continue; }
    const text = gmText(t.text, 90); if (!text) continue;
    seen.add(t.datum); out.push({datum:t.datum, text});
    if (out.length >= 7) break;
  }
  return out;
}
export const PU_SCHEMA = {
  aktion:v => ['an', 'aktualisieren', 'ab', 'test'].includes(v) ? v : undefined,
  subscription:puAbo,
  stunde:v => Number.isInteger(v) && v >= 0 && v <= 23 ? v : undefined,
  zone:v => gmZoneOk(v) ? v : undefined,
  sprache:v => v === 'de' || v === 'en' ? v : undefined,
  teaser:puTeaser
};

/* ---------- Ortszeit und Auswahl (reine Funktionen) ---------- */
export function puLokal(now, zone){
  let z = gmZoneOk(zone) ? zone : 'UTC';
  const f = new Intl.DateTimeFormat('en-US', {timeZone:z, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', hourCycle:'h23'});
  const p = Object.fromEntries(f.formatToParts(new Date(now)).map(x => [x.type, x.value]));
  return {datum:`${p.year}-${p.month}-${p.day}`, stunde:(+p.hour) % 24};
}
const puGueltig = e => !!(e && typeof e === 'object' && e.sub && wpEndpointOk(e.sub.endpoint) && Number.isInteger(e.stunde) && typeof e.seen === 'number');
/* Was der stündliche Lauf mit einem Eintrag macht: senden (mit Datum und Text), nichts oder löschen.
   Gesendet wird in der Wunschstunde, ersatzweise in der Stunde danach (Zeitumstellung, ausgefallener Lauf), nie am
   nächsten Tag und höchstens einmal je Ortsdatum. */
export function puAuswahl(e, now){
  if (!puGueltig(e)) return {aktion:'loeschen', grund:'ungueltig'};
  const alter = now - e.seen;
  if (alter > WEG) return {aktion:'loeschen', grund:'30tage'};
  if (alter > STILL) return {aktion:'nichts', grund:'7tage'};
  const L = puLokal(now, e.zone);
  if (L.stunde < e.stunde || L.stunde > e.stunde + 1) return {aktion:'nichts', grund:'stunde'};
  if (e.last === L.datum) return {aktion:'nichts', grund:'schon'};
  const t = (Array.isArray(e.teaser) ? e.teaser : []).find(x => x && x.datum === L.datum);
  if (t && t.aus === true) return {aktion:'nichts', grund:'aus'};
  const sp = e.sprache === 'en' ? 'en' : 'de';
  return {aktion:'senden', datum:L.datum, text:t && t.text ? t.text : PU_TXT[sp].morgen, ersatz:!t};
}
export const puNachricht = text => JSON.stringify({title:PU_TITEL, body:text, tag:'coach', url:'/'});

/* ---------- Anfragen an /api/push ----------
   deps: {store:{get, set, del}, env:{team, pub, priv, subject}, send?(sub, payload) → {status}, now?} */
const puIpRate = gmRate(60, 60e3), puTestRate = gmRate(3, 10 * 60e3);
export async function puAnfrage(req, context, deps){
  try { return await puHandle(req, context, deps); }
  catch (e) { return e instanceof GmFehler ? gmErr(e.status, e.code) : gmErr(500, 'server'); }
}
async function puHandle(req, context, deps){
  const env = deps.env || {}, now = deps.now != null ? deps.now : Date.now();
  if (!gmSameOrigin(req)) return gmErr(403, 'origin');
  if (req.method === 'GET') return env.pub ? gmJson(200, {key:env.pub}) : gmErr(503, 'config');
  if (req.method !== 'POST') return gmErr(405, 'method');
  if (puIpRate(gmIp(req, context), now)) return gmErr(429, 'rate');
  if (!env.team || !env.pub || !env.priv || !env.subject) return gmErr(503, 'config');
  const a = gmFelder(await gmLies(req), PU_SCHEMA);
  const id = req.headers.get('x-coach-geraet');
  if (!gmIdOk(id) || !a.aktion) return gmErr(400, 'input');
  const key = await gmHash('coach-push:' + id), st = deps.store;
  /* Abmelden geht immer, auch mit altem Team-Code: Löschen darf nie an einer Prüfung scheitern */
  if (a.aktion === 'ab') { await st.del(key); return gmJson(200, {ok:true}); }
  if (!(await gmTeamOk(req.headers.get('x-coach-team'), env.team))) return gmErr(403, 'team');
  const prev = await st.get(key);
  if (a.aktion === 'an') {
    if (!a.subscription || a.stunde == null || !a.zone) return gmErr(400, 'input');
    const L = puLokal(now, a.zone), last = (prev && prev.last === L.datum) || L.stunde >= a.stunde ? L.datum : '';
    await st.set(key, {v:1, sub:a.subscription, stunde:a.stunde, zone:a.zone, sprache:a.sprache || 'de', teaser:a.teaser || (prev && Array.isArray(prev.teaser) ? prev.teaser : []), seen:now, last}); /* ohne Feld teaser bleiben die gespeicherten Sätze */
    return gmJson(200, {ok:true});
  }
  if (!puGueltig(prev)) return gmErr(404, 'none');
  if (a.aktion === 'aktualisieren') {
    await st.set(key, {...prev, teaser:a.teaser || (Array.isArray(prev.teaser) ? prev.teaser : []), zone:a.zone || prev.zone, seen:now});
    return gmJson(200, {ok:true});
  }
  /* test: sofort eine Nachricht an dieses Gerät, höchstens 3 in 10 Minuten */
  if (puTestRate(key, now)) return gmErr(429, 'rate');
  const sp = prev.sprache === 'en' ? 'en' : 'de', send = deps.send || ((s, p) => wpSend(s, p, {publicKey:env.pub, privateKey:env.priv, subject:env.subject}));
  const r = await send(prev.sub, puNachricht(PU_TXT[sp].test));
  if (r.status === 404 || r.status === 410) { await st.del(key); return gmErr(410, 'gone'); }
  if (!(r.status >= 200 && r.status < 300)) return gmErr(502, 'push');
  return gmJson(200, {ok:true});
}

/* ---------- Stündlicher Lauf ----------
   deps: {store:{keys, get, set, del}, send(sub, payload) → {status}, now?, frist? (ms bis Abbruch)}
   Ergebnis nur als Zähler, ohne Inhalte. */
export async function puLauf(deps){
  const now = deps.now != null ? deps.now : Date.now(), ende = Date.now() + (deps.frist || 25e3), st = deps.store;
  const z = {gesendet:0, geloescht:0, fehler:0, ersatz:0};
  let keys = []; try { keys = await st.keys(); } catch (e) { z.fehler++; return z; }
  const eins = async key => {
    try {
      const e = await st.get(key), w = puAuswahl(e, now);
      if (w.aktion === 'loeschen') { await st.del(key); z.geloescht++; return; }
      if (w.aktion !== 'senden') return;
      const r = await deps.send(e.sub, puNachricht(w.text));
      if (r.status >= 200 && r.status < 300) { await st.set(key, {...e, last:w.datum}); z.gesendet++; if (w.ersatz) z.ersatz++; }
      else if (r.status === 404 || r.status === 410) { await st.del(key); z.geloescht++; }
      else z.fehler++;
    } catch (er) { z.fehler++; }
  };
  for (let i = 0; i < keys.length; i += 8) {
    if (Date.now() > ende) break;
    await Promise.all(keys.slice(i, i + 8).map(eins));
  }
  return z;
}
