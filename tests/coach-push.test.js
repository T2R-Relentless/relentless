/* Teil 18d: Morgen-Push des Coachs. Server-Kern (netlify/functions/lib/*.mjs) läuft hier im Browser, weil er nur
   WebCrypto, fetch und TextEncoder nutzt. Prüft RFC 8291 (Prüfwert aus Anhang A), RFC 8292 (VAPID-JWT), die Auswahl
   der stündlichen Funktion, die Aktionen von /api/push mit Speicher im Arbeitsspeicher und die Einstellungen in der App. */
R.file = 'coach-push';
const cpLib = n => import(`../netlify/functions/lib/${n}.mjs`);

/* RFC 8291, Anhang A */
const CP_RFC = {
  plain:'When I grow up, I want to be a watermelon',
  asPriv:'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  asPub:'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  uaPub:'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  salt:'DGv6ra1nlYgDCS1FRnbzlw',
  auth:'BTBZMqHH6r4Tts7J_aSIgg',
  ecdh:'kyrL1jIIOHEzg3sM2ZWRHDRB62YACZhhSlknJ672kSs',
  prkKey:'Snr3JMxaHVDXHWJn5wdC52WjpCtd2EIEGBykDcZW32k',
  ikm:'S4lYMb_L0FxCeq0WhDx813KgSYqU26kOyzWUdsXYyrg',
  prk:'09_eUZGrsvxChDCGRCdkLiDXrReGOEVeSCdCcPBSJSc',
  cek:'oIhVW04MRdy2XN9CiKLxTg',
  nonce:'4h_95klXJ5E_qnoN',
  body:'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN'
};

test('RFC 8291 Anhang A: Zwischenwerte und Ciphertext stimmen', async () => {
  const W = await cpLib('webpush'), C = CP_RFC;
  const r = await W.wpEncrypt(C.plain, C.uaPub, C.auth, {salt:C.salt, asKeys:{priv:C.asPriv, pub:C.asPub}});
  for (const k of ['ecdh', 'prkKey', 'ikm', 'prk', 'cek', 'nonce']) eq(r.dbg[k], C[k], k);
  eq(W.b64uEnc(r.body), C.body, 'verschlüsselte Nachricht');
});

/* ---------- VAPID und Versand ---------- */
async function cpKeys(){
  const kp = await crypto.subtle.generateKey({name:'ECDSA', namedCurve:'P-256'}, true, ['sign', 'verify']), W = await cpLib('webpush');
  const pub = W.b64uEnc(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))), jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  return {publicKey:pub, privateKey:jwk.d, subject:'mailto:team@example.org', kp};
}
/* Gegenstück des Browsers: aes128gcm entschlüsseln (RFC 8291), um den Versand mit zufälligen Schlüsseln zu prüfen */
async function cpDecrypt(body, uaKp, uaPub, auth){
  const W = await cpLib('webpush'), te = new TextEncoder(), S2 = crypto.subtle;
  const hm = async (k, d) => new Uint8Array(await S2.sign('HMAC', await S2.importKey('raw', k, {name:'HMAC', hash:'SHA-256'}, false, ['sign']), d));
  const salt = body.slice(0, 16), idlen = body[20], asPub = body.slice(21, 21 + idlen), ct = body.slice(21 + idlen);
  const asKey = await S2.importKey('raw', asPub, {name:'ECDH', namedCurve:'P-256'}, false, []);
  const ecdh = new Uint8Array(await S2.deriveBits({name:'ECDH', public:asKey}, uaKp.privateKey, 256));
  const ikm = await hm(await hm(auth, ecdh), W.wpCat(te.encode('WebPush: info\0'), uaPub, asPub, new Uint8Array([1]))), prk = await hm(salt, ikm);
  const cek = (await hm(prk, W.wpCat(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16), nonce = (await hm(prk, W.wpCat(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const pt = new Uint8Array(await S2.decrypt({name:'AES-GCM', iv:nonce}, await S2.importKey('raw', cek, {name:'AES-GCM'}, false, ['decrypt']), ct));
  ok(pt[pt.length - 1] === 2, 'Trenner 0x02 am Ende'); return new TextDecoder().decode(pt.slice(0, -1));
}

test('VAPID: ES256-JWT ist mit dem öffentlichen Schlüssel prüfbar, aud, exp unter 24 Std., sub', async () => {
  const W = await cpLib('webpush'), v = await cpKeys(), now = 1795000000;
  const jwt = await W.wpVapidJwt('https://fcm.googleapis.com/fcm/send/abc:def', v, now), [h, c, s] = jwt.split('.');
  const dec = x => JSON.parse(new TextDecoder().decode(W.b64uDec(x)));
  eq(dec(h), {typ:'JWT', alg:'ES256'}, 'Kopf'); const cl = dec(c);
  eq(cl.aud, 'https://fcm.googleapis.com', 'aud = Ursprung des Push-Dienstes'); eq(cl.sub, 'mailto:team@example.org');
  ok(cl.exp > now && cl.exp - now < 24 * 3600, 'exp unter 24 Std.');
  const sig = W.b64uDec(s); eq(sig.length, 64, 'Signatur r ‖ s');
  ok(await crypto.subtle.verify({name:'ECDSA', hash:'SHA-256'}, v.kp.publicKey, sig, new TextEncoder().encode(h + '.' + c)), 'Signatur gültig');
  await throws(() => W.wpVapidJwt('https://fcm.googleapis.com/x', {...v, subject:'localhost'}, now), /vapid-subject/, 'sub ohne mailto/https');
});

test('Versand: Kopfzeilen nach RFC 8292/8188, Nachricht mit Zufallsschlüsseln entschlüsselbar, fremde Adressen gesperrt', async () => {
  const W = await cpLib('webpush'), v = await cpKeys();
  const ua = await crypto.subtle.generateKey({name:'ECDH', namedCurve:'P-256'}, true, ['deriveBits']), uaPub = new Uint8Array(await crypto.subtle.exportKey('raw', ua.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16));
  const sub = {endpoint:'https://web.push.apple.com/QGuM1', p256dh:W.b64uEnc(uaPub), auth:W.b64uEnc(auth)}; let got = null;
  const r = await W.wpSend(sub, '{"title":"Relentless Coach","body":"Hallo"}', v, {fetch:async (u, o) => { got = {u, o}; return new Response('', {status:201}); }});
  eq(r.status, 201); eq(got.u, sub.endpoint); const H = got.o.headers;
  ok(new RegExp('^vapid t=[\\w-]+\\.[\\w-]+\\.[\\w-]+, k=' + v.publicKey + '$').test(H.Authorization), 'Authorization: vapid t=…, k=…');
  eq(H['Content-Encoding'], 'aes128gcm'); eq(H.TTL, '14400'); eq(H.Urgency, 'normal');
  eq(await cpDecrypt(got.o.body, ua, uaPub, auth), '{"title":"Relentless Coach","body":"Hallo"}', 'Inhalt nach Entschlüsseln');
  for (const ep of ['http://fcm.googleapis.com/x', 'https://evil.example/x', 'https://fcm.googleapis.com.evil.example/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com:8443/x']) ok(!W.wpEndpointOk(ep), 'gesperrt: ' + ep);
  for (const ep of ['https://fcm.googleapis.com/fcm/send/x', 'https://web.push.apple.com/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-par02p.notify.windows.com/w/?token=x']) ok(W.wpEndpointOk(ep), 'erlaubt: ' + ep);
  eq((await W.wpSend({...sub, endpoint:'https://evil.example/x'}, 'x', v, {fetch:async () => { throw new Error('darf nicht'); }})).status, 0, 'fremde Adresse wird nicht aufgerufen');
});

/* ---------- Auswahl der stündlichen Funktion ---------- */
const cpU = s => Date.parse(s);
const cpE = o => ({v:1, sub:{endpoint:'https://fcm.googleapis.com/fcm/send/x', p256dh:'x', auth:'y'}, stunde:7, zone:'Europe/Berlin', sprache:'de', teaser:[{datum:'2026-11-27', text:'Heute ist Ruhetag. Dein Bericht wartet.'}], seen:cpU('2026-11-26T18:00:00Z'), last:'', ...o});

test('Auswahl: Wunschstunde in Ortszeit, Satz des Tages, Ersatzstunde, keine Doppelten, nicht über Mitternacht', async () => {
  const P = await cpLib('push'), A = P.puAuswahl;
  eq(A(cpE(), cpU('2026-11-27T05:00:00Z')).grund, 'stunde', '6 Uhr Berlin: noch nicht');
  eq(A(cpE(), cpU('2026-11-27T06:00:00Z')), {aktion:'senden', datum:'2026-11-27', text:'Heute ist Ruhetag. Dein Bericht wartet.', ersatz:false}, '7 Uhr MEZ = 6 Uhr UTC');
  eq(A(cpE(), cpU('2026-11-27T07:00:00Z')).aktion, 'senden', 'Ersatzstunde, falls der Lauf um 7 Uhr ausfiel');
  eq(A(cpE({last:'2026-11-27'}), cpU('2026-11-27T07:00:00Z')).grund, 'schon', 'höchstens einmal je Tag');
  eq(A(cpE(), cpU('2026-11-27T08:00:00Z')).grund, 'stunde', '9 Uhr: vorbei');
  eq(A(cpE({stunde:23}), cpU('2026-11-27T22:00:00Z')).datum, '2026-11-27', '23 Uhr');
  eq(A(cpE({stunde:23, last:'2026-11-27'}), cpU('2026-11-27T23:00:00Z')).grund, 'stunde', '0 Uhr am Folgetag ist keine Ersatzstunde für 23 Uhr');
  eq(A(cpE({stunde:22, zone:'America/New_York'}), cpU('2026-11-27T03:00:00Z')).datum, '2026-11-26', 'Ortsdatum in New York');
  const f = A(cpE({teaser:[]}), cpU('2026-11-27T06:00:00Z')); eq([f.text, f.ersatz], ['Guten Morgen, dein Bericht wartet.', true], 'Fallback DE');
  eq(A(cpE({teaser:[], sprache:'en'}), cpU('2026-11-27T06:00:00Z')).text, 'Good morning, your report is ready.', 'Fallback EN');
  eq(A(cpE({teaser:[{datum:'2026-11-27', aus:true}]}), cpU('2026-11-27T06:00:00Z')).grund, 'aus', 'Markierung „aus“ (Urlaub, gesperrt)');
});

test('Auswahl: Zeitumstellung in Europe/Berlin (Sommerzeit, Frühjahr ohne 2 Uhr, Herbst mit doppelter 2 Uhr)', async () => {
  const P = await cpLib('push'), A = P.puAuswahl, s = cpU('2027-06-09T18:00:00Z');
  eq(A(cpE({seen:s}), cpU('2027-06-10T05:00:00Z')).datum, '2027-06-10', '7 Uhr MESZ = 5 Uhr UTC');
  eq(A(cpE({seen:s}), cpU('2027-06-10T04:00:00Z')).grund, 'stunde', '6 Uhr MESZ');
  const fr = cpU('2027-03-27T18:00:00Z');
  eq(A(cpE({seen:fr, stunde:2}), cpU('2027-03-28T00:00:00Z')).grund, 'stunde', '28.3.: 1 Uhr');
  eq(A(cpE({seen:fr, stunde:2}), cpU('2027-03-28T01:00:00Z')).datum, '2027-03-28', '2 Uhr fällt aus, 3 Uhr springt ein');
  eq(A(cpE({seen:fr}), cpU('2027-03-28T05:00:00Z')).datum, '2027-03-28', '7 Uhr nach der Umstellung');
  eq(A(cpE({seen:fr}), cpU('2027-03-28T06:00:00Z')).aktion, 'senden', '8 Uhr MESZ: Ersatzstunde');
  const he = cpU('2026-10-24T18:00:00Z');
  eq(A(cpE({seen:he, stunde:2}), cpU('2026-10-25T00:00:00Z')).datum, '2026-10-25', 'erste 2 Uhr (MESZ)');
  eq(A(cpE({seen:he, stunde:2, last:'2026-10-25'}), cpU('2026-10-25T01:00:00Z')).grund, 'schon', 'zweite 2 Uhr (MEZ): keine zweite Push');
  eq(A(cpE({seen:he}), cpU('2026-10-25T06:00:00Z')).datum, '2026-10-25', '7 Uhr MEZ nach der Umstellung');
});

test('Auswahl: nach 7 Tagen ohne Aktualisieren still, nach 30 Tagen löschen, kaputte Einträge löschen', async () => {
  const P = await cpLib('push'), A = P.puAuswahl, now = cpU('2026-11-27T06:00:00Z'), d = 864e5, m = 60e3;
  eq(A(cpE({seen:now - 7 * d + m}), now).aktion, 'senden', 'knapp unter 7 Tagen');
  eq(A(cpE({seen:now - 7 * d - m}), now), {aktion:'nichts', grund:'7tage'}, 'über 7 Tage');
  eq(A(cpE({seen:now - 30 * d + m}), now).grund, '7tage', 'knapp unter 30 Tagen');
  eq(A(cpE({seen:now - 30 * d - m}), now), {aktion:'loeschen', grund:'30tage'}, 'über 30 Tage');
  for (const bad of [null, {}, cpE({sub:{endpoint:'https://evil.example/x'}}), cpE({stunde:'7'}), cpE({seen:'gestern'})]) eq(A(bad, now).aktion, 'loeschen', 'ungültig: ' + JSON.stringify(bad));
});

/* ---------- /api/push mit Speicher im Arbeitsspeicher ---------- */
let cpIp = 0;
function cpStore(){ const m = new Map(); return {m, get:async k => m.has(k) ? JSON.parse(m.get(k)) : null, set:async (k, v) => { m.set(k, JSON.stringify(v)); }, del:async k => { m.delete(k); }, keys:async () => [...m.keys()]}; }
const CP_ENV = {team:'Rot-Weiss-2027', pub:'BPUB', priv:'PRIV', subject:'mailto:team@example.org'};
const CP_SUB = {endpoint:'https://fcm.googleapis.com/fcm/send/abc', keys:{p256dh:'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth:'BTBZMqHH6r4Tts7J_aSIgg'}};
function cpReq(o){
  const h = new Headers({origin:'https://app.example', 'content-type':'application/json', ...(o.h || {})}); /* eigenständige Headers dürfen Origin setzen */
  if (o.team !== null) h.set('x-coach-team', o.team || CP_ENV.team); if (o.id !== null) h.set('x-coach-geraet', o.id || 'geraet-0123456789abcdef');
  const body = typeof o.body === 'string' ? o.body : JSON.stringify(o.body || {});
  return {method:o.method || 'POST', url:'https://app.example/api/push', headers:h, text:async () => body};
}
async function cpCall(P, deps, o){ const r = await P.puAnfrage(cpReq(o), {ip:'10.0.0.' + (++cpIp % 250)}, deps); return {s:r.status, j:await r.json()}; }

test('/api/push: Herkunft, Pro-Code, Einrichtung, Größe, feste Felder; Antworten ohne Inhalte', async () => {
  const P = await cpLib('push'), st = cpStore(), deps = {store:st, env:CP_ENV, now:cpU('2026-11-27T05:30:00Z')};
  eq(await cpCall(P, deps, {method:'GET'}), {s:200, j:{key:'BPUB'}}, 'GET liefert den öffentlichen Schlüssel');
  eq((await cpCall(P, {...deps, env:{...CP_ENV, pub:''}}, {method:'GET'})).s, 503);
  eq((await cpCall(P, deps, {h:{origin:'https://evil.example'}, body:{aktion:'ab'}})).s, 403, 'fremde Herkunft');
  const an = {aktion:'an', subscription:CP_SUB, stunde:7, zone:'Europe/Berlin', sprache:'de', teaser:[{datum:'2026-11-27', text:'Heute ist Ruhetag. Dein Bericht wartet.'}], vorname:'Alex', befinden:'krank'};
  let r = await cpCall(P, deps, {team:'falsch', body:an}); eq(r.s, 403, 'falscher Pro-Code'); ok(!JSON.stringify(r.j).includes('falsch'), 'Antwort ohne Eingabe');
  eq((await cpCall(P, deps, {team:null, body:an})).s, 403, 'ohne Pro-Code');
  eq((await cpCall(P, {...deps, env:{...CP_ENV, team:''}}, {body:an})).s, 503, 'Pro-Code nicht eingerichtet');
  eq((await cpCall(P, deps, {id:'kurz', body:an})).s, 400, 'Geräte-Kennung ungültig');
  eq((await cpCall(P, deps, {body:'{"aktion":"an","x":"' + 'a'.repeat(8200) + '"}'})).s, 413, 'über 8 KB');
  eq((await cpCall(P, deps, {body:'kein json'})).s, 400);
  eq((await cpCall(P, deps, {body:{...an, subscription:{...CP_SUB, endpoint:'https://evil.example/x'}}})).s, 400, 'fremder Push-Dienst');
  r = await cpCall(P, deps, {body:an}); eq(r, {s:200, j:{ok:true}}, 'an');
  eq(st.m.size, 1); const [k, raw] = [...st.m][0], e = JSON.parse(raw);
  ok(/^[0-9a-f]{64}$/.test(k) && !raw.includes('geraet-0123456789abcdef'), 'Schlüssel ist ein Hash, Kennung nicht gespeichert');
  eq(Object.keys(e).sort(), ['last', 'seen', 'sprache', 'stunde', 'sub', 'teaser', 'v', 'zone'], 'nur feste Felder');
  ok(!/Alex|krank/.test(raw), 'unbekannte Felder verworfen'); eq(e.last, '', '6:30 Uhr eingeschaltet: heute um 7 Uhr noch Push');
  await cpCall(P, {...deps, now:cpU('2026-11-27T09:00:00Z')}, {body:{...an, stunde:8}}); eq(JSON.parse([...st.m.values()][0]).last, '2026-11-27', 'um 10 Uhr auf 8 Uhr gestellt: heute keine Push mehr');
});

test('/api/push: aktualisieren, Sätze prüfen, ab, test (410 löscht)', async () => {
  const P = await cpLib('push'), st = cpStore(), now = cpU('2026-11-27T05:30:00Z'), deps = {store:st, env:CP_ENV, now};
  eq((await cpCall(P, deps, {body:{aktion:'aktualisieren', teaser:[]}})).s, 404, 'ohne Eintrag');
  await cpCall(P, deps, {body:{aktion:'an', subscription:CP_SUB, stunde:6, zone:'Europe/Berlin', sprache:'en', teaser:[]}});
  const T = [...Array(9)].map((_, i) => ({datum:'2026-11-' + (27 + i > 30 ? '0' + (i - 3) : 27 + i), text:'X'.repeat(120)}));
  T[1] = {datum:'2026-11-28', aus:true}; T[2] = {datum:'kaputt', text:'a'}; T[3] = {datum:'2026-11-30', text:'Zeile\u0000\nzwei'};
  await cpCall(P, {...deps, now:now + 36e5}, {body:{aktion:'aktualisieren', teaser:T, zone:'Europe/Lisbon', stunde:3}});
  const e = JSON.parse([...st.m.values()][0]);
  eq(e.stunde, 6, 'aktualisieren ändert die Stunde nicht'); eq(e.zone, 'Europe/Lisbon'); eq(e.seen, now + 36e5, 'seen erneuert'); eq(e.sprache, 'en');
  eq(e.teaser.length, 7, 'höchstens 7 Sätze'); eq(e.teaser[0].text.length, 90, 'auf 90 Zeichen gekürzt'); eq(e.teaser[1], {datum:'2026-11-28', aus:true});
  ok(!e.teaser.some(t => t.datum === 'kaputt'), 'ungültiges Datum verworfen'); eq(e.teaser[2].text, 'Zeile zwei', 'Steuerzeichen entfernt');
  let sent = []; const send = async (s, p) => { sent.push(JSON.parse(p)); return {status:201}; };
  eq((await cpCall(P, {...deps, send}, {body:{aktion:'test'}})).s, 200); eq(sent[0], {title:'Coach Caden', body:'Test: this is how your morning message arrives.', tag:'coach', url:'/'});
  eq((await cpCall(P, {...deps, send:async () => ({status:500})}, {body:{aktion:'test'}})).s, 502);
  eq((await cpCall(P, {...deps, send:async () => ({status:410})}, {body:{aktion:'test'}})).s, 410, 'Abo abgelaufen');
  eq(st.m.size, 0, '410 löscht den Eintrag');
  await cpCall(P, deps, {body:{aktion:'an', subscription:CP_SUB, stunde:6, zone:'Europe/Berlin', teaser:[]}}); eq(st.m.size, 1);
  eq((await cpCall(P, deps, {team:'alter-code', body:{aktion:'ab'}})).s, 200, 'ab geht auch mit altem Pro-Code'); eq(st.m.size, 0, 'ab löscht sofort');
});

test('Stündlicher Lauf: sendet in der Wunschstunde, merkt das Datum, löscht bei 404/410 und nach 30 Tagen', async () => {
  const P = await cpLib('push'), st = cpStore(), now = cpU('2026-11-27T06:00:00Z');
  await st.set('a', cpE()); await st.set('b', cpE({sub:{endpoint:'https://web.push.apple.com/b', p256dh:'x', auth:'y'}}));
  await st.set('c', cpE({seen:now - 31 * 864e5})); await st.set('d', cpE({stunde:9})); await st.set('e', cpE({sub:{endpoint:'https://fcm.googleapis.com/e', p256dh:'x', auth:'y'}}));
  const got = [], send = async (s, p) => { got.push([s.endpoint, JSON.parse(p).body]); return {status:s.endpoint.includes('apple') ? 410 : s.endpoint.endsWith('/e') ? 503 : 201}; };
  eq(await P.puLauf({store:st, send, now}), {gesendet:1, geloescht:2, fehler:1, ersatz:0});
  eq(got.length, 3); eq(got[0], ['https://fcm.googleapis.com/fcm/send/x', 'Heute ist Ruhetag. Dein Bericht wartet.']);
  eq((await st.get('a')).last, '2026-11-27'); eq(await st.get('b'), null, '410 gelöscht'); eq(await st.get('c'), null, '30 Tage gelöscht'); eq((await st.get('e')).last, '', 'Fehler: nichts gemerkt');
  got.length = 0; const z = await P.puLauf({store:st, send, now:now + 36e5}); eq(got.map(g => g[0]), ['https://fcm.googleapis.com/e'], 'zweiter Lauf: nur der Fehlschlag wird nachgeholt, keine Doppelte');
  ok(!JSON.stringify(z).includes('Ruhetag'), 'Ergebnis ohne Inhalte');
});

/* ---------- App: Sätze, Einstellungen, Anmelden, Abgleich ---------- */
const cpThu = at(2026, 11, 12);
const cpDat = {goal:'event', eventName:'Radmarathon', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:230, weight:75, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
async function cpApp(push){
  const a = await boot({now:cpThu}); makePlan(a, cpDat);
  a.$(`S.coach = ${JSON.stringify({on:true, ton:'kumpel', ...(push || {})})}; save()`);
  return a;
}
/* Attrappen für Service Worker, Push-Abo und Server */
function cpFake(a, srv){
  const log = [], sub = {endpoint:CP_SUB.endpoint, toJSON:() => CP_SUB, unsubscribe:async () => { log.push('unsubscribe'); return true; }};
  let has = false;
  const reg = {pushManager:{getSubscription:async () => has ? sub : null, subscribe:async o => { log.push(['subscribe', o.userVisibleOnly, o.applicationServerKey.length]); has = true; return sub; }}};
  a.w.copuReg = () => Promise.resolve(reg); a.w.copuSupport = () => 'ok';
  a.w.fetch = async (u, o) => { const b = o && o.body ? JSON.parse(o.body) : null; log.push({u:String(u), m:(o && o.method) || 'GET', h:o && o.headers, b});
    const st = srv ? srv(b) : 200; return new Response(JSON.stringify(b ? {ok:st === 200} : {key:'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4'}), {status:st}); };
  return {log, api:() => log.filter(x => x && x.u === '/api/push' && x.m === 'POST').map(x => x.b.aktion)};
}

test('Push-Sätze: Liste aus coach-ki-regeln §3, Dauer, Varianten reihum, Prüfung gegen die Liste (PU-5, PU-9)', async () => {
  const a = await cpApp(), T = a.$('COPU_TXT');
  eq(a.w.copuDauer(88, T.de, 'de'), '90 Minuten'); eq(a.w.copuDauer(150, T.de, 'de'), '2,5 Stunden'); eq(a.w.copuDauer(150, T.en, 'en'), '2.5 hours'); eq(a.w.copuDauer(120, T.de, 'de'), '2 Stunden');
  const L = a.w.copuTeasers(); eq(L.map(x => x.datum), [0, 1, 2, 3, 4, 5, 6].map(k => a.$(`iso(${k})`)), '7 Tage ab heute');
  for (const x of L) { ok(x.text && x.text.length <= 90 && a.w.copuOk(x.text, 'de'), 'Satz aus der Liste: ' + x.text); ok(!/\d/.test(x.text.replace(/\d+(,5)? (Minuten|Stunden)/, '')), 'keine Zahl außer der Dauer: ' + x.text); }
  const titles = a.$('S.plan.map(x => x.n)').filter(n => n && n.length > 6); ok(!L.some(x => titles.some(n => x.text.includes(n))), 'keine Titel aus dem Plan');
  for (const art of ['rest', 'easy', 'hard', 'long', 'race', 'recw', 'test']) { const s = d => a.w.copuSatz(art, {m:90}, d, T.de, 'de'); ok(s('2026-11-12') !== s('2026-11-13') && s('2026-11-13') !== s('2026-11-14'), 'nie dieselbe Variante an Folgetagen: ' + art); }
  eq(a.w.copuArt({t:'rest', m:0}, 'str', false), 'str'); eq(a.w.copuArt({t:'rest', m:0}, '', false), 'rest'); eq(a.w.copuArt({t:'base', m:90}, '', true), 'recw'); eq(a.w.copuArt({t:'vo2', m:60}, '', true), 'hard', 'hart vor Erholungswoche');
  eq(a.w.copuArt({t:'base', m:160}, '', false), 'long'); eq(a.w.copuArt({t:'com', m:40}, '', false), 'other'); eq(a.w.copuArt({t:'race', m:200, n:'Eventtag'}, '', false), 'race');
  ok(!a.w.copuOk('Heute Sweet Spot 3×12. Dein Bericht wartet.', 'de'), 'fremder Satz fällt durch'); ok(!a.w.copuOk('Heute 90 Minuten locker. Dein Bericht wartet. Alex', 'de'));
  ok(a.w.copuOk('Heute 90 Minuten locker. Dein Bericht wartet.', 'de') && a.w.copuOk('Long ride planned, 3.5 hours. Pace it calmly.', 'en'));
  a.$("S.lang = 'en'"); ok(a.w.copuTeasers().every(x => a.w.copuOk(x.text, 'en')), 'englische Sätze');
  a.noErrors();
});

test('Push-Sätze: krank/verletzt → alle 7 Tage neutral (PU-1, PU-2), Urlaub → „aus“ (PU-8), Gewitter → neutral (PU-4)', async () => {
  let a = await cpApp(); const F = 'Guten Morgen, dein Bericht wartet.';
  a.$("S.plan[todayIdx()].feel = 'inj'; save()"); let L = a.w.copuTeasers(); eq(L.map(x => x.text), Array(7).fill(F), 'verletzt: wortgleich der Fallback');
  a = await cpApp(); a.$("S.plan[todayIdx()].feel = 'sick'; save()"); eq(a.w.copuTeasers().map(x => x.text), Array(7).fill(F), 'krank');
  a = await cpApp(); a.$(`S.p.vac = [{from:iso(2), to:iso(3)}]; save()`);
  L = a.w.copuTeasers(); ok(a.$('vacOn(S.p, iso(2))'), 'Urlaub eingetragen'); { eq([L[2], L[3]], [{datum:a.$('iso(2)'), aus:true}, {datum:a.$('iso(3)'), aus:true}], 'Urlaubstage aus'); ok(L[1].text && L[4].text); }
  a = await cpApp(); const i = a.$('S.plan.findIndex((x, k) => k >= todayIdx() && x.m > 0 && x.t !== "rest")');
  ok(i >= 0, 'Trainingstag vorhanden'); { a.$(`S.blocked = {...(S.blocked || {}), ${i}:true}`); eq(a.w.copuTeasers()[i - a.$('todayIdx()')].aus, true, 'gesperrter Tag aus'); }
  a = await cpApp(); const j = a.$('S.plan.findIndex((x, k) => k >= todayIdx() && x.m > 0 && x.t !== "rest" && x.t !== "com")'), k = j - a.$('todayIdx()');
  a.$(`S.wx = true; S.wxData = {at:Date.now(), t:[], T:[], P:[], R:[], W:[], G:[], C:[]}; wxDay = (d, i, x) => d === iso(${k}) ? {src:'api', gust:72, storm:false} : null;`);
  ok(j >= 0, 'Fahrt vorhanden'); eq(a.w.copuTeasers()[k].text, F, 'Sturmböen an diesem Tag');
  a.$('wxDay = () => null'); ok(a.w.copuTeasers()[k].text !== F, 'ohne Sturm der Satz zur Einheit');
  a.noErrors();
});

test('Einstellungen: Abschnitt mit Schalter #copuOn, Uhrzeit, Pro-Code, Erklärung; ohne Coach gesperrt; Hinweis springt zum Schalter', async () => {
  const a = await boot({now:cpThu}); makePlan(a, cpDat); a.$('S.coach = {on:false}; save()');
  let t = a.page('set-coach'); ok(/Morgen-Benachrichtigung/.test(t) && /Morgens benachrichtigen/.test(t) && /Zuerst oben den Coach einschalten/.test(t));
  ok(a.w.document.getElementById('copuOn').disabled, 'ohne Coach gesperrt');
  a.w.coSet('on', true); t = a.page('set-coach'); const d = a.w.document;
  ok(!d.getElementById('copuOn').disabled && d.getElementById('copuH').value === '7' && d.getElementById('copuTeam'), 'Schalter, Uhrzeit 7:00, Pro-Code');
  ok(/Was verlässt bei der Benachrichtigung das Gerät\?/.test(t) && d.querySelectorAll('#fx-copu details.infok').length === 1 && !!(d.querySelector('#fx-copu details.infok').compareDocumentPosition(d.getElementById('copuOn')) & 4) && /USA/.test(d.getElementById('fx-copu').textContent) && /Push-Adresse/.test(d.getElementById('fx-copu').textContent), 'Erklärung');
  ok(!/Test-Benachrichtigung/.test(t), 'Test erst nach dem Einschalten');
  for (const el of d.querySelectorAll('#fx-copu input, #fx-copu select, #fx-copu summary')) ok(el.getBoundingClientRect().height >= 22, 'Bedienelement sichtbar');
  ok(d.querySelector('#fx-copu label').getBoundingClientRect().height >= 44, '44 pt Tippfläche'); ok(d.querySelector('#fx-copu summary').getBoundingClientRect().height >= 44, '44 pt Aufklapper');
  a.w.copuSupport = () => 'ios'; t = a.page('set-coach'); ok(/zum Home-Bildschirm hinzugefügt/.test(t), 'iPhone-Hinweis');
  a.w.copuSupport = () => 'ok'; a.w.navGo(null); a.w.dykSet('settings', 'copu'); eq(a.$('pg'), 'set-coach', 'Hinweis öffnet die Coach-Seite');
  ok(a.$('DYK').some(x => x[0] === 'copu'), 'DYK-Eintrag');
  await a.en(); t = a.page('set-coach'); ok(/Morning notification/.test(t) && /Notify me in the morning/.test(t) && /What leaves your device for the notification\?/.test(t), 'Englisch');
  a.noErrors();
});

test('Anmelden: erst nach Einschalten, Pro-Code Pflicht, nur feste Felder; Geräte-Kennung nicht in der Sicherung', async () => {
  const a = await cpApp(), f = cpFake(a);
  await a.tick(1700); eq(f.log.length, 0, 'Coach an, Push aus: keine Anfrage');
  await a.w.copuSchalter(true); eq(f.log.length, 0, 'ohne Pro-Code nichts'); ok(/Pro-Code eingeben/.test(a.page('set-coach')));
  a.w.copuTeam('  Rot-Weiss-2027 '); eq(a.$('S.coach.team'), 'Rot-Weiss-2027');
  await a.w.copuSchalter(true);
  eq(f.log[0].m, 'GET', 'zuerst öffentlicher Schlüssel'); eq(f.log[1][0], 'subscribe'); eq(f.log[1][2], 65, 'applicationServerKey 65 Byte');
  const an = f.log[2]; eq(an.b.aktion, 'an'); eq(Object.keys(an.b).sort(), ['aktion', 'sprache', 'stunde', 'subscription', 'teaser', 'zone']);
  eq(an.h['x-coach-team'], 'Rot-Weiss-2027'); ok(/^[A-Za-z0-9_-]{24}$/.test(an.h['x-coach-geraet']), 'zufällige Kennung'); eq(an.b.stunde, 7);
  ok(!/Alex|Radmarathon|230|75/.test(JSON.stringify(an.b.teaser)), 'kein Name, Event, FTP oder Gewicht');
  eq(a.$('S.coach.push.on'), true); ok(a.$('copuOn()'));
  const st = JSON.parse(a.store()[a.$('K')]); ok(st.coach.push.on && !JSON.stringify(st).includes(an.h['x-coach-geraet']), 'Kennung nicht im gesicherten Zustand');
  ok(/Test-Benachrichtigung/.test(a.page('set-coach')));
  const s2 = {...a.store()}; delete s2[a.$('COPU_K')]; const b = await boot({now:cpThu, store:s2}); eq(b.$('copuOn()'), false, 'Sicherung auf neuem Gerät: Push dort aus'); b.noErrors();
  const s3 = {...a.store()}; s3[a.$('COPU_K')] = JSON.stringify({id:'abcdefghijklmnopqrstuvwx', h:'', at:0}); const c3 = await boot({now:cpThu, store:s3}); eq(c3.$('copuOn()'), false, 'nur Kennung aus dem KI-Aufruf (at 0): Push dort aus'); c3.noErrors();
  a.noErrors();
});

test('Abgleich: nach Planänderung sofort, sonst höchstens alle 6 Std.; 404 meldet neu an; Fehler werden nachgeholt', async () => {
  const a = await cpApp({team:'Rot-Weiss-2027'}); let code = 200; const f = cpFake(a, () => code);
  await a.w.copuSchalter(true); f.log.length = 0;
  eq(await a.w.copuSync(), null, 'unverändert: keine Anfrage');
  a.$("S.plan[todayIdx()].feel = 'inj'; save()"); await a.w.copuSync(); eq(f.api(), ['aktualisieren'], 'Planänderung: sofort');
  eq(Object.keys(f.log[0].b).sort(), ['aktion', 'teaser', 'zone'], 'aktualisieren: nur Sätze und Zeitzone');
  ok(f.log[0].b.teaser.every(x => x.text === 'Guten Morgen, dein Bericht wartet.'), 'neutrale Sätze nach „verletzt“');
  f.log.length = 0; await a.w.copuSync(); eq(f.api(), [], 'kein zweites Mal');
  a.setNow(cpThu + 5 * 36e5); await a.w.copuSync(); eq(f.api(), [], 'nach 5 Std. noch nicht');
  a.setNow(cpThu + 6.1 * 36e5); await a.w.copuSync(); eq(f.api(), ['aktualisieren'], 'nach 6 Std. ohne Änderung');
  f.log.length = 0; code = 404; a.$("S.plan[todayIdx()].feel = null; save()"); await a.w.copuSync(); eq(f.api(), ['aktualisieren', 'an'], 'Eintrag weg: mit vorhandenem Abo neu anmelden');
  f.log.length = 0; code = 500; a.$("S.plan[todayIdx()].feel = 'sick'; save()"); await a.w.copuSync(); code = 200; await a.w.copuSync(); eq(f.api(), ['aktualisieren', 'aktualisieren'], 'Fehlschlag wird beim nächsten Anlass nachgeholt');
  f.log.length = 0; a.w.render(); await a.tick(1700); eq(f.api(), [], 'render ohne Änderung: nichts');
  a.$("S.plan[todayIdx()].feel = null; save()"); a.w.render(); await a.tick(1700); eq(f.api(), ['aktualisieren'], 'render nach Änderung: gebündelt gesendet');
  a.noErrors();
});

test('Ausschalten, Coach aus, Stunde ändern, Test-Push', async () => {
  const a = await cpApp({team:'Rot-Weiss-2027'}); let code = 200; const f = cpFake(a, b => b && b.aktion === 'test' ? code : 200);
  await a.w.copuSchalter(true); f.log.length = 0;
  await a.w.copuStunde('6'); eq(f.api(), ['an'], 'neue Stunde: neu anmelden'); eq(f.log.find(x => x.b).b.stunde, 6); eq(a.$('S.coach.push.stunde'), 6);
  f.log.length = 0; await a.w.copuTest(); eq(f.api(), ['test']); ok(/ist unterwegs/.test(a.page('set-coach')));
  code = 410; await a.w.copuTest(); eq(a.$('S.coach.push.on'), false, '410: auf dem Gerät aus');
  code = 200; await a.w.copuSchalter(true); f.log.length = 0;
  await a.w.copuSchalter(false); eq(f.api(), ['ab']); ok(f.log.includes('unsubscribe'), 'Abo im Browser beendet'); eq(a.$('S.coach.push.on'), false); eq(a.store()[a.$('COPU_K')], undefined, 'Kennung gelöscht');
  await a.w.copuSchalter(true); f.log.length = 0;
  a.w.coSet('on', false); await a.tick(50); eq(f.api(), ['ab'], 'Coach aus: Eintrag sofort löschen'); eq(a.$('S.coach.push.on'), false);
  a.noErrors();
});

test('Ältere Daten ohne S.coach.push laden; Sicherung behält Einstellung und Pro-Code', async () => {
  const a = await cpApp({name:'Kim'}); a.$('delete S.coach.push; save()');
  const b = await boot({now:cpThu, store:a.store()}); eq(b.$('copuOn()'), false); ok(/Morgen-Benachrichtigung/.test(b.page('set-coach'))); b.noErrors();
  const c = await cpApp({team:'Rot-Weiss-2027', push:{on:true, stunde:6}}); const raw = JSON.parse(c.store()[c.$('K')]);
  const o = c.w.bkParse(JSON.stringify({app:'relentless', v:4, state:raw, plans:[]})); eq(o.state.coach.push, {on:true, stunde:6}); eq(o.state.coach.team, 'Rot-Weiss-2027');
  c.noErrors();
});

/* ---------- Korrekturrunde 1 ---------- */
test('C6: ohne Plan oder während der Einrichtung werden die gespeicherten Sätze nicht überschrieben (App und Server)', async () => {
  const a = await cpApp({team:'Rot-Weiss-2027'}), f = cpFake(a); await a.w.copuSchalter(true); f.log.length = 0;
  ok(Array.isArray(a.w.copuTeasers()) && a.w.copuTeasers().length === 7, 'mit Plan: 7 Sätze');
  a.$('S.step = 1'); eq(a.w.copuTeasers(), null, 'während der Einrichtung: keine Liste'); eq(await a.w.copuSync(), null); eq(f.api(), [], 'Einrichtung: kein Abgleich');
  a.setNow(cpThu + 7 * 36e5); eq(await a.w.copuSync(), null); eq(f.api(), [], 'auch nach 6 Std. nichts');
  await a.w.copuStunde('5'); eq(f.api(), ['an'], 'Stunde ändern meldet neu an'); ok(!('teaser' in f.log.find(x => x.b).b), 'ohne Feld teaser, damit der Server die Sätze behält');
  f.log.length = 0; a.$('S.step = 0; window.cpP = S.p; S.p = null'); eq(a.w.copuTeasers(), [], 'ohne Plan: leere Liste'); await a.w.copuSync(); eq(f.api(), ['aktualisieren'], 'ohne Plan werden die alten Sätze geleert'); eq(f.log[0].b.teaser, []); f.log.length = 0;
  a.$('S.p = cpP'); await a.w.copuSync(); eq(f.api(), ['aktualisieren'], 'mit Plan wieder Abgleich'); ok(f.log[0].b.teaser.length === 7);
  /* Server: fehlt das Feld teaser, bleiben die gespeicherten Sätze */
  const P = await cpLib('push'), st = cpStore(), now = cpU('2026-11-27T05:30:00Z'), deps = {store:st, env:CP_ENV, now}, T = [{datum:'2026-11-27', text:'Heute ist Ruhetag. Dein Bericht wartet.'}];
  await cpCall(P, deps, {body:{aktion:'an', subscription:CP_SUB, stunde:6, zone:'Europe/Berlin', sprache:'de', teaser:T}});
  await cpCall(P, deps, {body:{aktion:'aktualisieren', zone:'Europe/Berlin'}}); eq(JSON.parse([...st.m.values()][0]).teaser, T, 'aktualisieren ohne teaser: Sätze bleiben');
  await cpCall(P, deps, {body:{aktion:'an', subscription:CP_SUB, stunde:5, zone:'Europe/Berlin', sprache:'de'}}); const e = JSON.parse([...st.m.values()][0]); eq([e.stunde, e.teaser], [5, T], 'an ohne teaser: neue Stunde, Sätze bleiben');
  await cpCall(P, deps, {body:{aktion:'aktualisieren', teaser:[]}}); eq(JSON.parse([...st.m.values()][0]).teaser, [], 'ausdrücklich leere Liste gilt weiter');
  a.noErrors();
});

test('C2: „Alles zurücksetzen“ meldet den Morgen-Push ab; offline blockiert das Zurücksetzen nicht', async () => {
  const a = await cpApp({team:'Rot-Weiss-2027'}), f = cpFake(a); await a.w.copuSchalter(true); f.log.length = 0; ok(a.$('copuOn()'));
  a.w.doReset(); await a.tick(60);
  eq(f.api(), ['ab'], 'Eintrag auf dem Server gelöscht'); ok(f.log.includes('unsubscribe'), 'Abo im Browser beendet'); eq(a.store()[a.$('COPU_K')], undefined, 'Geräte-Kennung entfernt');
  eq([a.$('S.p'), a.$('S.step'), a.$('copuOn()')], [null, 1, false], 'zurückgesetzt'); a.noErrors();
  /* Server nicht erreichbar: Reset läuft trotzdem durch, kein Fehler */
  const b = await cpApp({team:'Rot-Weiss-2027'}), g = cpFake(b); await b.w.copuSchalter(true);
  b.w.fetch = async () => { throw new TypeError('offline'); };
  b.w.doReset(); eq([b.$('S.p'), b.$('S.step')], [null, 1], 'offline: sofort zurückgesetzt'); await b.tick(60); eq(b.$('copuOn()'), false); b.noErrors();
  /* ohne Push: keine Anfrage, eine vorhandene Kennung (vom KI-Spruch) verschwindet */
  const c = await cpApp({team:'x'}), h = cpFake(c); c.$('copuDev(true)'); ok(c.store()[c.$('COPU_K')]); c.w.doReset(); await c.tick(60); eq(h.api(), [], 'ohne Push keine Anfrage'); eq(c.store()[c.$('COPU_K')], undefined); c.noErrors();
});

test('D4, D5: Erfolgsmeldung in Türkis, Hinweise und Fehler in Bernstein; „Zuerst oben den Coach einschalten.“ mit Übersetzung', async () => {
  const a = await cpApp({team:'Rot-Weiss-2027'}); let code = 200; const f = cpFake(a, b => b && b.aktion === 'test' ? code : 200);
  await a.w.copuSchalter(true); await a.w.copuTest(); a.page('set-coach');
  let m = a.w.document.querySelector('#fx-copu [role=status]'); ok(/ist unterwegs/.test(m.textContent) && /var\(--teal\)/.test(m.getAttribute('style')) && !/9a6a00/.test(m.getAttribute('style')), 'Erfolg in Türkis: ' + m.getAttribute('style'));
  code = 429; await a.w.copuTest(); a.page('set-coach'); m = a.w.document.querySelector('#fx-copu [role=status]'); ok(/Minuten warten/.test(m.textContent) && /#(9a6a00|e0b54a)/i.test(m.getAttribute('style')) && !/teal/.test(m.getAttribute('style')), 'Hinweis in Bernstein (hell #9a6a00, dunkel #e0b54a): ' + m.textContent + ' | ' + m.getAttribute('style'));
  const b = await boot({now:cpThu}); makePlan(b, cpDat); b.$('S.coach = {on:false}; save()'); cpFake(b); await b.w.copuAn(); eq(b.$('copuMsg'), 'Zuerst oben den Coach einschalten.');
  const en = await (await fetch('../src/i18n/en.json', {cache:'no-store'})).json(); eq(en['Zuerst oben den Coach einschalten.'], 'Switch on the coach above first.');
  a.noErrors(); b.noErrors();
});

test('F73: heute erledigt: Push-Satz für heute neutral, der für morgen bleibt', async () => {
  const a = await cpApp(), i = a.$('todayIdx()'); a.$(`S.plan[${i}] = D('base', 'Grundlage Z2', 90, 56, 72, '90 U/min', 'x', 'y'); S.done[${i}] = false; save()`); const v = a.w.copuTeasers(); a.$(`S.done[${i}] = true; save()`); const L = a.w.copuTeasers();
  ok(v[0].text !== L[0].text, 'vorher Satz zur Einheit: ' + v[0].text); eq(L[0].text, 'Guten Morgen, dein Bericht wartet.'); eq(L[1], v[1], 'morgen unverändert'); a.noErrors();
});
