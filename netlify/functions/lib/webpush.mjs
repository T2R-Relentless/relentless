/* Web Push ohne Bibliothek (Teil 18d, Morgen-Push des Coachs).
   - VAPID nach RFC 8292: ES256-JWT (P-256, SHA-256), aud = Ursprung des Push-Dienstes, exp unter 24 Std., sub aus
     VAPID_SUBJECT (mailto: oder https:). Kopfzeile "Authorization: vapid t=<JWT>, k=<öffentlicher Schlüssel>".
   - Verschlüsselung der Nachricht nach RFC 8291 mit Inhaltskodierung aes128gcm (RFC 8188): ein Datensatz, Trenner 0x02.
   Nur WebCrypto (crypto.subtle), fetch und TextEncoder, keine node:-Importe: dieselbe Datei läuft in Node 22 auf
   Netlify und im Browser (Testseite, RFC-8291-Prüfwert). Keine console-Ausgaben. */

const te = new TextEncoder();
const sub = () => globalThis.crypto.subtle;

export function b64uEnc(buf){
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64uDec(str){
  const s = String(str || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*=*$/.test(s)) throw new Error('base64url');
  const bin = atob(s + '==='.slice((s.length + 3) % 4)), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export function wpCat(...parts){
  const n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
async function hmac(key, data){
  const k = await sub().importKey('raw', key, {name:'HMAC', hash:'SHA-256'}, false, ['sign']);
  return new Uint8Array(await sub().sign('HMAC', k, data));
}
/* Öffentlicher Schlüssel unkomprimiert (65 Byte, 0x04 ‖ x ‖ y) → JWK-Teile */
function pubXY(pub){
  if (!(pub instanceof Uint8Array) || pub.length !== 65 || pub[0] !== 4) throw new Error('p256-public');
  return {x:b64uEnc(pub.subarray(1, 33)), y:b64uEnc(pub.subarray(33, 65))};
}
/* Privater Schlüssel als rohe 32 Byte (base64url) plus öffentlicher Schlüssel → CryptoKey */
export async function wpPrivKey(privB64u, pubB64u, alg){
  const d = b64uDec(privB64u), pub = b64uDec(pubB64u);
  if (d.length !== 32) throw new Error('p256-private');
  const jwk = {kty:'EC', crv:'P-256', ...pubXY(pub), d:b64uEnc(d), ext:true};
  return alg === 'ECDH' ? sub().importKey('jwk', jwk, {name:'ECDH', namedCurve:'P-256'}, false, ['deriveBits'])
    : sub().importKey('jwk', jwk, {name:'ECDSA', namedCurve:'P-256'}, false, ['sign']);
}

/* ---------- RFC 8291: Nachricht verschlüsseln ----------
   opt.salt (16 Byte) und opt.asKeys ({priv, pub} base64url) nur für den Prüfwert; sonst zufällig bzw. neu erzeugt. */
export async function wpEncrypt(payload, uaPubB64u, authB64u, opt){
  const o = opt || {}, ua = b64uDec(uaPubB64u), auth = b64uDec(authB64u);
  pubXY(ua); if (auth.length !== 16) throw new Error('auth-secret');
  const plain = typeof payload === 'string' ? te.encode(payload) : payload;
  const rs = 4096; if (plain.length + 17 + 86 > rs) throw new Error('payload-size');
  let asPriv, asPub;
  if (o.asKeys) { asPriv = await wpPrivKey(o.asKeys.priv, o.asKeys.pub, 'ECDH'); asPub = b64uDec(o.asKeys.pub); }
  else { const kp = await sub().generateKey({name:'ECDH', namedCurve:'P-256'}, true, ['deriveBits']); asPriv = kp.privateKey; asPub = new Uint8Array(await sub().exportKey('raw', kp.publicKey)); }
  const uaKey = await sub().importKey('raw', ua, {name:'ECDH', namedCurve:'P-256'}, false, []);
  const ecdh = new Uint8Array(await sub().deriveBits({name:'ECDH', public:uaKey}, asPriv, 256));
  const salt = o.salt ? b64uDec(o.salt) : globalThis.crypto.getRandomValues(new Uint8Array(16));
  if (salt.length !== 16) throw new Error('salt');
  /* HKDF in Einzelschritten, wie in RFC 8291 Abschnitt 3.4 und Anhang A */
  const prkKey = await hmac(auth, ecdh);
  const ikm = await hmac(prkKey, wpCat(te.encode('WebPush: info\0'), ua, asPub, new Uint8Array([1])));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, wpCat(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, wpCat(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const key = await sub().importKey('raw', cek, {name:'AES-GCM'}, false, ['encrypt']);
  const ct = new Uint8Array(await sub().encrypt({name:'AES-GCM', iv:nonce, tagLength:128}, key, wpCat(plain, new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, rs); head[20] = asPub.length;
  return {body:wpCat(head, asPub, ct), dbg:o.salt ? {ecdh:b64uEnc(ecdh), prkKey:b64uEnc(prkKey), ikm:b64uEnc(ikm), prk:b64uEnc(prk), cek:b64uEnc(cek), nonce:b64uEnc(nonce)} : null};
}

/* ---------- RFC 8292: VAPID ---------- */
export async function wpVapidJwt(endpoint, vapid, nowSec){
  const aud = new URL(endpoint).origin, now = nowSec != null ? nowSec : Math.floor(Date.now() / 1000);
  const subj = String(vapid.subject || '');
  if (!/^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/.test(subj)) throw new Error('vapid-subject');
  const h = b64uEnc(te.encode(JSON.stringify({typ:'JWT', alg:'ES256'})));
  const c = b64uEnc(te.encode(JSON.stringify({aud, exp:now + 12 * 3600, sub:subj})));
  const k = await wpPrivKey(vapid.privateKey, vapid.publicKey, 'ECDSA');
  const sig = new Uint8Array(await sub().sign({name:'ECDSA', hash:'SHA-256'}, k, te.encode(h + '.' + c))); /* WebCrypto liefert r ‖ s (64 Byte), wie JWS es verlangt */
  return h + '.' + c + '.' + b64uEnc(sig);
}

/* Bekannte Push-Dienste. Andere Adressen nimmt der Server nicht an, damit er nicht beliebige Adressen aufruft. */
const WP_HOSTS = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
export function wpEndpointOk(ep){
  try { const u = new URL(ep); return u.protocol === 'https:' && !u.port && String(ep).length <= 1024 && WP_HOSTS.some(r => r.test(u.hostname)); } catch (e) { return false; }
}

/* Eine Nachricht senden. sub = {endpoint, p256dh, auth}. Ergebnis {status}; wirft nie (Fehler → status 0). */
export async function wpSend(subn, payload, vapid, opt){
  const o = opt || {}, f = o.fetch || globalThis.fetch;
  try {
    if (!wpEndpointOk(subn.endpoint)) return {status:0, code:'endpoint'};
    const {body} = await wpEncrypt(payload, subn.p256dh, subn.auth);
    const jwt = await wpVapidJwt(subn.endpoint, vapid);
    const res = await f(subn.endpoint, {method:'POST', body, signal:AbortSignal.timeout(o.timeout || 8000), headers:{
      'Authorization':'vapid t=' + jwt + ', k=' + vapid.publicKey, 'Content-Encoding':'aes128gcm', 'Content-Type':'application/octet-stream',
      'TTL':String(o.ttl != null ? o.ttl : 4 * 3600), 'Urgency':'normal'}});
    return {status:res.status};
  } catch (e) { return {status:0, code:'send'}; }
}
