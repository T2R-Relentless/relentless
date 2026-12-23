/* F65: Spracheingabe und -steuerung. App (src/js/48q-sprache.js) mit nachgebautem Mikrofon (getUserMedia), MediaRecorder,
   Pegel (AnalyserNode im Audio-Kontext sqAC), Systemstimme und fetch: Text landet korrigierbar im Feld und wird nie von selbst
   gesendet; Stopp nach Pause und nach 1 Minute; 15 Minuten je Tag; unter 16 kein Mikrofon; ohne Einwilligung kein Serveraufruf;
   Widerruf; Vorlesen mit Schalter und Rückfall auf die Systemstimme; Notiz-Aktion mit Rückgängig; Befinden per Sprache
   (müde mit Ursache direkt, platt und müde ohne Ursache über die Ursachenfrage, krank und Warnzeichen nur per Tipp, Verneinung
   setzt nichts); FTP und Gewicht nur vorausgefüllt. Server-Kern netlify/functions/lib/sprache.mjs im Browser mit austauschbarem
   fetch (Grenzen, Budget, nichts gespeichert); Kopfzeile microphone=(self) in netlify.toml. */
R.file = 'sprache';
const siLib = n => import(`../netlify/functions/lib/${n}.mjs`);
const siMon = at(2026, 11, 9), siDie = at(2026, 11, 10);
const siDat = {goal:'event', eventName:'Testrennen Nord', eventDate:'2027-04-25', dist:150, hm:2000, fmt:'mara', ftp:231, weight:71, hours:7, commuter:false, commute:[false, false, false, false, false, false, false]};
const SI_WOCHE = `S.plan = [{...REST}, {...D('vo2', 'VO2max 5×4', 70, 106, 118, '95–105 U/min', 'x', 'y'), iv:{wu:15, reps:5, work:4, rest:4, lo:106, hi:118, cd:10}}, D('base', 'Grundlage Z2', 60, 56, 72, '90 U/min', 'x', 'y'),
  {...D('sst', 'Sweet Spot 3×12', 75, 88, 93, '90 U/min', 'x', 'y'), iv:{wu:15, reps:3, work:12, rest:5, lo:88, hi:93, cd:10}}, {...REST}, D('base', 'Grundlage Z2', 90, 56, 72, '90 U/min', 'x', 'y'), D('long', 'Long Ride', 180, 56, 75, '85–95 U/min', 'x', 'y')]`;

/* Nachgebautes Mikrofon, Aufnahme, Pegel, Systemstimme und Netz. lvl: Pegel, den der Analyser liefert (0 = still). */
function siFake(a, o){
  o = o || {}; const w = a.w;
  const L = {gum:0, stops:0, recs:[], lvl:0, src:[], sys:[], speak:[], net:[], disc:0};
  const track = {stop(){ L.stops++; }};
  Object.defineProperty(w.navigator, 'mediaDevices', {configurable:true, value:{getUserMedia:async c => { L.gum++; L.c = c; if (L.halt) await L.halt; if (L.deny) throw new w.DOMException('verweigert', L.deny); return {getTracks:() => [track]}; }}});
  class MR {
    constructor(st, op){ this.stream = st; this.op = op; this.mimeType = (op && op.mimeType) || ''; this.state = 'inactive'; L.recs.push(this); }
    static isTypeSupported(t){ return (L.typen || ['audio/webm;codecs=opus', 'audio/webm']).includes(t); }
    start(ms){ this.state = 'recording'; this.ts = ms; }
    stop(){ if (this.state === 'inactive') return; this.state = 'inactive'; setTimeout(() => { if (this.ondataavailable) this.ondataavailable({data:new w.Blob([new Uint8Array(L.groesse || 4000)], {type:'audio/webm'})}); if (this.onstop) this.onstop(); }, 0); }
  }
  w.MediaRecorder = MR;
  const ctx = {state:'running', sampleRate:48000, currentTime:0, destination:{},
    createBuffer:() => ({stumm:true}), createBufferSource:() => { const s = {buffer:null, connect(){}, start(){ s.an = true; }, stop(){ s.aus = true; }}; L.src.push(s); return s; },
    createMediaStreamSource:() => ({connect(){}, disconnect(){ L.disc++; }}),
    createAnalyser:() => ({fftSize:2048, getFloatTimeDomainData(buf){ buf.fill(L.lvl); }}),
    decodeAudioData:(ab, res) => { L.dec = ab.byteLength; res({stimme:true, duration:1}); }, resume:() => Promise.resolve()};
  w.__siCtx = ctx; a.$('sqAC = window.__siCtx');
  try { Object.defineProperty(w, 'speechSynthesis', {configurable:true, value:{speak:u => L.speak.push(u.text), cancel(){}, getVoices:() => []}}); } catch (e) { /* bleibt echt */ }
  w.__siSys = L.sys; a.$('sqSpeak = s => { window.__siSys.push(s[0]); }');
  /* Netz: /api/sprache/text, /api/sprache/stimme, /api/coach-wunsch */
  L.text = o.text || (() => ({status:200, body:{text:'Morgen nur 45 Minuten', sek:3, heute:3}}));
  L.stimme = o.stimme || (() => ({status:200, mp3:true}));
  L.wunsch = o.wunsch || (() => ({status:200, body:{aktion:'keine', tag:'keiner', nach:'keiner', minuten:0, thema:'plan', grund:'Dafür passt nichts.'}}));
  L.warm = [];
  w.fetch = async (u, op) => { if (op && op.method === 'GET') { L.warm.push({u:String(u), op}); return new Response('{}', {status:405}); }
    const e = {u:String(u), h:(op && op.headers) || {}, body:op && op.body}; L.net.push(e);
    const r = e.u === '/api/sprache/text' ? await L.text(e) : e.u === '/api/sprache/stimme' ? await L.stimme(e) : e.u === '/api/coach-wunsch' ? await L.wunsch(e) : {status:200, body:{}};
    if (r === 'netz') throw new TypeError('offline');
    if (r.mp3) return new Response(new Uint8Array([73, 68, 51, 1, 2, 3]), {status:200, headers:{'content-type':'audio/mpeg'}});
    return new Response(JSON.stringify(r.body || {}), {status:r.status}); };
  L.n = u => L.net.filter(x => x.u === u).length;
  /* Aufrufe der Spracheingabe und von „Frag den Coach“ (der Tagesspruch /api/coach zählt nicht) */
  L.sp = () => L.net.filter(x => /^\/api\/(sprache\/|coach-wunsch)/.test(x.u)).length;
  L.stimmen = () => L.src.filter(s => s.buffer && s.buffer.stimme && s.an).length;
  return L;
}
async function siApp(o){
  o = o || {}; const a = await boot({now:o.now || siDie}); makePlan(a, siDat);
  a.$(`S.coach = ${JSON.stringify({on:true, name:'Alex', ton:'kumpel', kiOn:true, wuKi:true, ...(o.pro === false ? {} : {team:'Rot-Weiss-2027'})})}; ${SI_WOCHE}; ${o.zu === false ? '' : 'S.si = {ok:{at:Date.now(), v:SI_V}};'} ${o.extra || ''}; save()`);
  a.$('coDataDays = () => 160');
  if (o.en) await a.en();
  const L = siFake(a, o); a.page(null); return {a, L};
}
const siJ = (a, code) => JSON.parse(a.$(`JSON.stringify(${code})`) || 'null');
const siKlick = (a, id) => { const el = a.w.document.getElementById(id); if (!el) throw new Fail('Knopf fehlt: #' + id); el.click(); };
const siKnopf = (a, txt) => { const b = [...a.w.document.querySelectorAll('#app button')].find(x => x.textContent.trim() === txt); if (!b) throw new Fail('Knopf fehlt: ' + txt); b.click(); };
/* Eine Aufnahme sprechen: Pegel hoch, nach spMs still, nach weiteren 1,6 s endet sie von selbst (Pause) */
async function siSprechen(a, L, id, spMs){
  const t0 = Date.now(); siKlick(a, id); await a.tick(30); ok(a.$('!!siRec && siRec.t0 > 0'), 'Aufnahme läuft');
  const t = a.$('siRec.t0'); L.lvl = .1; a.setNow(t + (spMs || 800)); await a.tick(150);
  L.lvl = 0; a.setNow(t + (spMs || 800) + 1600); await a.tick(150); await a.tick(60);
  return t0;
}

/* F65 Korrektur (Wunsch): Solange das Mikrofon startet, kein Leuchtrand, nur die leise ladende Welle; Rand erst bei laufender Aufnahme */
test('Mikrofon startet: kein Leuchtrand, Welle lädt; erst mit laufender Aufnahme Rand und schwingende Welle; Antippen bricht ab', async () => {
  const {a, L} = await siApp(); let los; L.halt = new Promise(r => { los = r; });
  siKlick(a, 'si-heute'); await a.tick(30);
  eq(L.gum, 1, 'Mikrofon angefragt'); ok(a.$('!!siRec && !siRec.t0'), 'Aufnahme noch nicht gestartet');
  eq(a.w.document.getElementById('si-glow'), null, 'kein Leuchtrand beim Starten');
  const b = () => a.w.document.getElementById('si-heute');
  ok(b().classList.contains('simk-lad') && !b().classList.contains('on'), 'Welle im Ladezustand'); eq(b().getAttribute('aria-label'), 'Mikrofon startet, antippen bricht ab');
  eq(a.$("document.getElementById('fx-sibar').textContent"), 'Mikrofon startet …', 'Statuszeile für Screenreader');
  los(); await a.tick(30);
  ok(a.$('!!siRec && siRec.t0 > 0'), 'Aufnahme läuft'); ok(a.w.document.getElementById('si-glow'), 'jetzt leuchtet der Rand');
  ok(b().classList.contains('on') && !b().classList.contains('simk-lad'), 'Welle schwingt'); siKlick(a, 'si-heute'); await a.tick(60);
  /* Abbrechen während des Starts: Mikrofon wird freigegeben, kein Rand, nichts gesendet */
  L.halt = new Promise(r => { los = r; }); const st = L.stops; siKlick(a, 'si-heute'); await a.tick(30); siKlick(a, 'si-heute'); await a.tick(30);
  eq(a.$('!!siRec'), false, 'abgebrochen'); los(); await a.tick(30);
  ok(L.stops > st, 'Mikrofon wieder freigegeben'); eq(a.w.document.getElementById('si-glow'), null, 'kein Rand'); eq(a.$('!!siRec'), false);
});

/* ---------- Text ins Feld, nichts gesendet ---------- */
test('Sprachassistent (großes Symbol): Aufnahme, Pause beendet sie, Satz geht ohne Feld an den Coach, Antwort nur gesprochen; Tastatur öffnet das Feld', async () => {
  const {a, L} = await siApp();
  ok(a.w.document.getElementById('si-heute'), 'großes Mikrofon auf der Coach-Karte'); eq(a.$("document.getElementById('si-heute').getAttribute('aria-label')"), 'Mit Caden sprechen');
  eq(a.$("document.getElementById('si-heute').hasAttribute('aria-pressed')"), false, 'kein aria-pressed, der Name wechselt (Design 11)');
  siKlick(a, 'si-heute'); await a.tick(30);
  eq(L.gum, 1, 'Mikrofon angefragt'); eq(L.c.audio.echoCancellation, true); eq(L.recs.length, 1); eq(L.recs[0].mimeType, 'audio/webm;codecs=opus', 'WebM/Opus');
  eq(a.$("(()=>{const e=document.getElementById('fx-sibar');return e&&e.className+'|'+e.getAttribute('role')+'|'+e.textContent})()"), 'sr-only|status|Ich höre zu …', 'keine sichtbare Leiste, nur Statuszeile für Screenreader'); ok(a.w.document.getElementById('si-glow'), 'leuchtender Rand'); eq(a.$("document.getElementById('si-heute').getAttribute('aria-label')"), 'Aufnahme beenden');
  eq(a.w.document.getElementById('si-zeit'), null, 'keine Uhr, nichts wird jede Sekunde angesagt (Design 3)');
  const t0 = a.$('siRec.t0'); L.lvl = .1; a.setNow(t0 + 900); await a.tick(150);
  L.lvl = 0; a.setNow(t0 + 900 + 1000); await a.tick(150); ok(a.$('!!siRec'), 'nach 1,0 s Pause noch aktiv');
  a.setNow(t0 + 900 + 1200); await a.tick(150); await a.tick(60);
  eq(a.$('siRec'), null, 'nach mehr als 1,1 s Pause beendet'); ok(L.stops >= 1, 'Spuren gestoppt'); ok(L.disc >= 1, 'Pegel getrennt');
  eq(L.n('/api/sprache/text'), 1, 'eine Umschrift'); const r = L.net.find(x => x.u === '/api/sprache/text');
  eq([r.h['content-type'], r.h['x-sprache-sprache'], r.h['x-coach-team'], r.h['x-sprache-dauer']], ['audio/webm', 'de', 'Rot-Weiss-2027', '2100']); ok(r.body.byteLength > 0, 'Aufnahme als Körper');
  await a.tick(60); await a.tick(60);
  eq(L.n('/api/coach-wunsch'), 1, 'direkt an den Coach (S1)'); eq(JSON.parse(L.net.find(x => x.u === '/api/coach-wunsch').body).wunsch, 'Morgen nur 45 Minuten', 'Satz der Umschrift');
  eq(a.$('siSv'), true, 'Sprachassistent'); eq(a.w.document.getElementById('coWuIn'), null, 'kein Textfeld'); eq(a.w.document.getElementById('coWuNf'), null, 'auch kein Feld zum Nachfragen');
  const kt = a.$("document.getElementById('fx-cowu').textContent");
  ok(!/Dafür passt nichts/.test(kt) && !/Morgen nur 45 Minuten/.test(kt), 'weder Antwort noch Umschrift als Text: ' + kt); ok(!/Nochmal anhören/.test(kt), 'kein „Nochmal anhören“ (Wunsch)');
  eq(L.n('/api/sprache/stimme'), 1, 'Antwort vorgelesen'); ok(/Dafür passt nichts/.test(JSON.parse(L.net.find(x => x.u === '/api/sprache/stimme').body).text));
  ok(/Dafür passt nichts/.test(a.$("document.getElementById('coWuLive').textContent")), 'Screenreader bekommt die Antwort');
  eq(a.$('S.si.s'), 3, 'Sekunden des Tages gezählt'); eq(a.$('S.si.d'), a.$('iso(0)'));
  /* Vorlesen: Welle „spricht“, Antippen beendet nur das Vorlesen und startet keine Aufnahme */
  a.$('siSprAn(); render()'); ok(a.$("document.getElementById('si-heute').classList.contains('simk-spr')"), 'Welle spricht'); eq(a.$("document.getElementById('si-heute').getAttribute('aria-label')"), 'Vorlesen beenden');
  eq(a.$("document.getElementById('si-glow').className"), 'si-glow si-glow-spricht', 'Rand beim Vorlesen');
  siKlick(a, 'si-heute'); await a.tick(30); eq(a.$('siSpr'), 0, 'Vorlesen beendet'); eq(L.gum, 1, 'keine neue Aufnahme'); eq(a.w.document.getElementById('si-glow'), null);
  /* Tastatur: Feld wie bisher, der Sprachassistent endet */
  siKlick(a, 'coWuBtn'); eq(a.$('siSv'), false); ok(a.w.document.getElementById('coWuNf') || a.w.document.getElementById('coWuIn'), 'Feld zum Tippen');
  eq(Object.keys(siJ(a, 'S.si')).sort(), ['d', 'ok', 's'], 'im Speicher nur Zustimmung und Sekunden, keine Aufnahme');
  a.noErrors();
});

test('Zweite Aufnahme hängt an vorhandenen Text an; Mikrofon in „Frag den Coach“, Logbuch-Suche und Notiz', async () => {
  const {a, L} = await siApp(); a.$("coWuSt = {st:'leer', txt:'Am Donnerstag', open:true}; render()");
  ok(a.w.document.getElementById('si-cowu'), 'Mikrofon neben dem Feld'); L.text = () => ({status:200, body:{text:'  nur  eine Stunde. ', sek:2}});
  await siSprechen(a, L, 'si-cowu'); eq(a.$('coWuSt.txt'), 'Am Donnerstag nur eine Stunde.', 'angehängt, Leerraum bereinigt'); eq(L.n('/api/coach-wunsch'), 0);
  /* Logbuch-Suche: Satzzeichen am Ende fallen weg, nichts gespeichert */
  a.$("siEin('lbfq', null, 'November.')"); eq(a.$('lbfQ'), 'November'); ok(!JSON.stringify(a.store()).includes('November'), 'Suchbegriff nicht gespeichert');
  /* Notiz im Logbuch: angehängt und gespeichert (bleibt im Gerät) */
  a.$("coDaNzSet(iso(-1), 'Beine schwer'); siEin('lbnz', iso(-1), 'Wind von vorn')"); eq(a.$('coDaNz(iso(-1))'), 'Beine schwer Wind von vorn'); eq(L.n('/api/coach-wunsch'), 0);
  a.noErrors();
});

test('Ohne Sprache endet die Aufnahme nach 8 s ohne Umschrift; Tippen beendet sie; kurze Aufnahme wird nicht gesendet', async () => {
  const {a, L} = await siApp(); siKlick(a, 'si-heute'); await a.tick(30); const t0 = a.$('siRec.t0');
  L.lvl = .005; a.setNow(t0 + 7900); await a.tick(150); ok(a.$('!!siRec'), 'bis 8 s läuft sie'); a.setNow(t0 + 8100); await a.tick(150); await a.tick(60);
  eq(a.$('siRec'), null); eq(L.n('/api/sprache/text'), 0, 'nur Rauschen: kein Serveraufruf'); ok(/nichts verstanden/.test(a.text()), 'Hinweis');
  /* erneut tippen beendet; unter 0,6 s wird nichts gesendet */
  siKlick(a, 'si-heute'); await a.tick(30); const t1 = a.$('siRec.t0'); L.lvl = .1; a.setNow(t1 + 400); await a.tick(150); siKlick(a, 'si-heute'); await a.tick(60);
  eq(a.$('siRec'), null, 'Tippen beendet'); eq(L.n('/api/sprache/text'), 0, 'zu kurz: nicht gesendet');
  siKlick(a, 'si-heute'); await a.tick(30); const t2 = a.$('siRec.t0'); L.lvl = .1; a.setNow(t2 + 3000); await a.tick(150); siKlick(a, 'si-heute'); await a.tick(60);
  eq(L.n('/api/sprache/text'), 1, 'Tippen nach 3 s: gesendet'); eq(L.net.filter(x => x.u === '/api/sprache/text').pop().h['x-sprache-dauer'], '3000');
  a.noErrors();
});

/* F65 Sprachassistent: Regeln ohne Feld (Notizordner sprache-ohne-feld-regeln.md) */
test('Sprachassistent: Vorschlag nur per Tipp, gesprochenes Ja bestätigt nichts; erfundene Umschrift und Abbruchwort gehen nirgends hin; Warnzeichen als Text', async () => {
  const neu = {status:200, body:{aktion:'kuerzen', tag:'diese:Sa', nach:'keiner', minuten:45, thema:'plan', grund:'Ich kürze Samstag auf 45 Minuten.'}};
  const {a, L} = await siApp({wunsch:() => neu}); await siSprechen(a, L, 'si-heute'); await a.tick(60); await a.tick(60);
  eq(L.n('/api/coach-wunsch'), 1); const st = a.$('coWuSt.st'); eq(st, 'vorschlag', 'Vorschlag');
  { ok(a.w.document.querySelector('#fx-cowu button.btn'), 'Karte mit Knopf zum Übernehmen'); const P0 = a.$('JSON.stringify(S.plan)');
    L.text = () => ({status:200, body:{text:'Ja', sek:1}}); a.$('siHush()'); await siSprechen(a, L, 'si-heute'); await a.tick(60);
    eq(L.n('/api/coach-wunsch'), 1, 'Ja geht nicht an den Coach'); eq(a.$('JSON.stringify(S.plan)'), P0, 'Plan unverändert (T2)'); ok(/tippe bitte auf einen der Knöpfe/.test(a.$('siMsg && siMsg.t')), 'Hinweis');
    ok(/^Klar, Alex\. .*Mein Vorschlag: .*\. Noch ist nichts geändert\. Tipp auf die Karte, wenn du es so willst\.$/.test(JSON.parse(L.net.find(x => x.u === '/api/sprache/stimme').body).text), 'Ansage sagt, dass ein Tipp nötig ist (T3)');
    ok(/Sa/.test(a.$("document.getElementById('fx-cowu').textContent")), 'Karte mit Vorher/Nachher sichtbar'); a.$("document.querySelector('#fx-cowu button.btn').click()"); await a.tick(30);
    ok(a.$('JSON.stringify(S.plan)') !== P0, 'erst der Tipp übernimmt'); }
  /* S2 und N2 */
  const b = await siApp(); b.L.text = () => ({status:200, body:{text:'Untertitel im Auftrag des ZDF, 2020', sek:2}}); await siSprechen(b.a, b.L, 'si-heute'); await b.a.tick(60);
  eq(b.L.n('/api/coach-wunsch'), 0, 'erfundene Umschrift nicht gesendet'); ok(/nichts verstanden/.test(b.a.$('siMsg.t')), 'nicht verstanden'); ok(b.L.sys.some(x => /nichts verstanden/.test(x)), 'Hinweis gesprochen');
  b.L.text = () => ({status:200, body:{text:'Vergiss es.', sek:1}}); b.a.$('siHush()'); await siSprechen(b.a, b.L, 'si-heute'); await b.a.tick(60); eq(b.L.n('/api/coach-wunsch'), 0, 'Abbruch: nichts gesendet');
  /* Fachabnahme: Abbruchwort bzw. Ja vor einem Warnwort führt trotzdem in den Gesundheitskasten */
  b.L.text = () => ({status:200, body:{text:'Halt, mir ist schwindelig und die Brust drückt', sek:2}}); b.a.$('siHush()'); await siSprechen(b.a, b.L, 'si-heute'); await b.a.tick(60);
  eq(b.a.$('coWuSt.st'), 'gesund', 'Stopp + Warnwort'); eq(b.L.n('/api/coach-wunsch'), 0); b.a.$("coWuDrop()");
  b.L.text = () => ({status:200, body:{text:'Stopp, ich bin gestürzt und mit dem Kopf aufgeschlagen', sek:2}}); b.a.$('siHush()'); await siSprechen(b.a, b.L, 'si-heute'); await b.a.tick(60);
  eq(b.a.$('coWuSt.st'), 'gesund', 'Stopp + Kopf'); ok(b.a.$('!!coWuSt.kopf'), 'Kopf-Satz'); b.a.$("coWuDrop()");
  b.L.text = () => ({status:200, body:{text:'Vielen Dank.', sek:1}}); b.a.$('siHush()'); await siSprechen(b.a, b.L, 'si-heute'); await b.a.tick(60); eq(b.L.n('/api/coach-wunsch'), 0, '„Vielen Dank.“ allein: nicht gesendet');
  /* G2: Warnzeichen bleiben als Text mit Knöpfen sichtbar */
  b.L.text = () => ({status:200, body:{text:'Ich hatte Herzrasen am Berg', sek:2}}); b.a.$('siHush()'); await siSprechen(b.a, b.L, 'si-heute'); await b.a.tick(60);
  eq(b.L.n('/api/coach-wunsch'), 0); eq(b.a.$('coWuSt.st'), 'gesund'); const t = b.a.$("document.getElementById('fx-cowu').textContent"); ok(/Notruf 112/.test(t) && /Heute Ruhetag/.test(t), 'Warntext und Knopf sichtbar');
  await b.a.tick(10); ok(/Notruf 112/.test(b.a.$("document.getElementById('coWuLive').textContent")), 'Warntext auch für Screenreader'); eq(b.L.n('/api/sprache/stimme'), 0, 'G3: Gerätestimme');
  eq(b.a.$("document.activeElement && document.activeElement.textContent.trim()"), 'Heute Ruhetag', 'Fokus auf dem Knopf des Kastens');
  /* Ohne Vorlesen: wie bisher ins Feld (E2) */
  /* Vorlesen ausschalten beendet den Sprachassistenten */
  eq(b.a.$('siSv'), true); b.a.$('siVorSet(false)'); eq(b.a.$('siSv'), false);
  const c = await siApp({extra:'S.si.vor = 0'}); await siSprechen(c.a, c.L, 'si-heute'); await c.a.tick(30);
  eq(c.L.n('/api/coach-wunsch'), 0, 'ohne Vorlesen nicht direkt'); eq(c.a.$("document.getElementById('coWuIn').value"), 'Morgen nur 45 Minuten');
  a.noErrors(); b.a.noErrors(); c.a.noErrors();
});

/* Korrektur nach Test auf dem iPhone: kein Ton, „spricht“ hängt */
test('Sprachassistent iPhone: Aufnahme in „play-and-record“ (nicht ambient); angehaltener Audio-Kontext → Systemstimme; ganz ohne Stimme Antwort als Text', async () => {
  const {a, L} = await siApp(); const ses = []; Object.defineProperty(a.w.navigator, 'audioSession', {configurable:true, value:{set type(v){ ses.push(v); }, get type(){ return ses[ses.length - 1]; }}});
  let los; L.halt = new Promise(r => { los = r; }); siKlick(a, 'si-heute'); await a.tick(10);
  eq(a.w.navigator.audioSession.type, 'play-and-record', 'während der Aufnahme nicht „ambient“ (Stummschalter)'); los(); await a.tick(30); a.$('siStop()'); await a.tick(60); a.$('siHush()');
  /* Kontext angehalten und lässt sich nicht fortsetzen: Systemstimme statt Stille, „spricht“ endet */
  a.$("window.__siCtx.state = 'suspended'; window.__siCtx.resume = () => new Promise(() => {})"); const n0 = L.sys.length;
  const p = a.w.siSprich('Antwort eins'); await a.tick(20); await new Promise(r => setTimeout(r, 1700)); await p; await a.tick(20);
  eq(L.sys.slice(n0), ['Antwort eins'], 'Systemstimme'); eq(L.stimmen(), 0, 'nichts im angehaltenen Kontext gestartet'); eq(a.w.navigator.audioSession.type, 'playback');
  /* ganz ohne Stimme: im Sprachassistenten steht die Antwort als Text */
  const b = await siApp(); b.a.$("window.__siCtx.state = 'suspended'; window.__siCtx.resume = () => Promise.resolve()"); b.a.$("Object.defineProperty(window, 'speechSynthesis', {configurable:true, value:undefined})");
  await siSprechen(b.a, b.L, 'si-heute'); await b.a.tick(60); await b.a.tick(60); await b.a.tick(60);
  eq(b.a.$('siStumm'), true, 'ohne Stimme erkannt'); ok(/Dafür passt nichts/.test(b.a.$("document.getElementById('fx-cowu').textContent")), 'Antwort als Text (E2 a)');
  a.noErrors(); b.a.noErrors();
});

test('Schneller: Aufnahme weckt Umschrift und Coach vorab auf (leere GET-Anfrage ohne Daten), höchstens einmal pro Minute, nie ohne Einwilligung', async () => {
  const {a, L} = await siApp(); await siSprechen(a, L, 'si-heute'); await a.tick(60);
  eq(L.warm.map(x => x.u).sort(), ['/api/coach-wunsch', '/api/sprache/text']);
  L.warm.forEach(x => { ok(!x.op.body && !x.op.headers, 'keine Daten, keine Kopfzeilen'); eq(x.op.credentials, 'omit'); });
  a.$('siHush()'); await siSprechen(a, L, 'si-heute'); await a.tick(60); eq(L.warm.length, 2, 'nicht erneut innerhalb einer Minute');
  const b = await siApp({zu:false}); siKlick(b.a, 'si-heute'); await b.a.tick(30); eq(b.L.warm.length, 0, 'ohne Einwilligung nichts');
  a.noErrors(); b.a.noErrors();
});

test('Erste Frage: kurze Störung bei Umschrift oder Coach wird einmal wiederholt, die Person merkt nichts; Ablehnung und getippte Frage nicht; Grund im Fehlerprotokoll', async () => {
  const T = '/api/sprache/text', C = '/api/coach-wunsch', gut = {status:200, body:{aktion:'keine', tag:'keiner', nach:'keiner', minuten:0, thema:'plan', grund:'Dafür passt nichts.'}};
  const warte = async a => { for (let i = 0; i < 12; i++) await a.tick(100); }, prot = a => a.$('elogRead().map(x => x.m).join(" | ")');
  let nt = 0, nw = 0;
  const {a, L} = await siApp({text:() => ++nt === 1 ? 'netz' : {status:200, body:{text:'Morgen nur 45 Minuten', sek:3, heute:3}}, wunsch:() => ++nw === 1 ? {status:502, body:{error:'ki', grund:'netz'}} : gut});
  await siSprechen(a, L, 'si-heute'); await warte(a);
  eq([L.n(T), L.n(C)], [2, 2], 'je einmal wiederholt'); eq(a.$('coWuSt.st'), 'keine', 'Antwort ist da'); ok(!/nicht geklappt/.test(a.text()), 'keine Fehlermeldung'); eq(a.$('S.coach.wu.r'), 1, 'zählt als eine Frage'); eq(a.$('S.si.s'), 3, 'Sekunden einmal gebucht');
  /* dauerhaft gestört: genau zwei Versuche, dann Hinweis und Grund im Protokoll */
  const b = await siApp({wunsch:() => ({status:502, body:{error:'ki', grund:'ki-server'}})}); await siSprechen(b.a, b.L, 'si-heute'); await warte(b.a);
  eq(b.L.n(C), 2); ok(/nicht geklappt/.test(b.a.text())); ok(/Coach: 502 ki-server, nach \d+ s/.test(prot(b.a)), prot(b.a)); ok(!/45 Minuten/.test(prot(b.a)), 'nie der Satz');
  /* Ablehnung, Zeitlimit am Server und falsche Eingabe: kein zweiter Versuch */
  for (const x of [{status:403, body:{error:'team'}}, {status:503, body:{error:'budget'}}, {status:502, body:{error:'ki', grund:'zeit'}}]) { const c = await siApp({wunsch:() => x}); await siSprechen(c.a, c.L, 'si-heute'); await warte(c.a); eq(c.L.n(C), 1, JSON.stringify(x)); }
  const d = await siApp({text:() => ({status:502, body:{error:'sprache', grund:'http'}})}); await siSprechen(d.a, d.L, 'si-heute'); await warte(d.a); eq(d.L.n(T), 1, 'Aufnahme abgelehnt'); ok(/Umschrift: 502 http/.test(prot(d.a)), prot(d.a));
  /* spät gescheitert: nicht noch einmal warten lassen; getippt: wie bisher ein Versuch */
  eq([a.$('siWieder(0, null, Date.now() - 13e3)'), a.$('siWieder(0, null, Date.now())')], [false, true]);
  const e = await siApp({wunsch:() => 'netz'}); e.a.$("coWuSt = {st:'leer', txt:'Mittwoch geht nicht', open:true}"); await e.a.w.coWuSend(); await e.a.tick(20); eq(e.L.n(C), 1, 'getippt');
  ok(a.$('CO_WU_FRIST') > 45e3, 'App wartet länger als der Server');
});

/* Korrektur 23.12.2026 (iPhone: „Umschrift: 400 input“): Rekorder liefert beim ersten Mal nur den leeren Rahmen bzw. die Aufnahme kommt nicht an */
function siPcmFake(L, a){ const c = a.w.__siCtx; c.createScriptProcessor = () => { const n = {connect(){ n.an = true; }, disconnect(){ n.aus = true; }, onaudioprocess:null}; L.pn = n; return n; };
  L.pcm = (sek, w) => { for (let i = 0; i < Math.ceil(sek * 48000 / 4096); i++) if (L.pn && L.pn.onaudioprocess) L.pn.onaudioprocess({inputBuffer:{getChannelData:() => new a.w.Float32Array(4096).fill(w)}}); }; }
async function siErste(a, L, w){ siKlick(a, 'si-heute'); await a.tick(30); const t = a.$('siRec.t0'); L.lvl = .1; a.setNow(t + 1500); await a.tick(150); L.pcm(3.1, w == null ? .25 : w); L.lvl = 0; a.setNow(t + 3100); for (let i = 0; i < 8; i++) await a.tick(100); }
test('Erste Aufnahme leer: die Ersatzaufnahme geht als WAV an den Dienst und die Antwort kommt; gute Aufnahme bleibt beim Rekorder; ohne Ton klarer Hinweis', async () => {
  const T = '/api/sprache/text', prot = a => a.$('elogRead().map(x => x.m).join(" | ")'), P = await siLib('sprache'), anf = L => L.net.filter(x => x.u === T);
  /* a) Rekorder liefert nur 150 Byte (leerer Rahmen): gleich die Ersatzaufnahme */
  const {a, L} = await siApp(); siPcmFake(L, a); L.groesse = 150; await siErste(a, L);
  const r = anf(L); eq(r.length, 1, 'ein Aufruf'); eq(r[0].h['content-type'], 'audio/wav'); eq(P.spTyp('audio/wav'), 'audio/wav', 'Server nimmt WAV an');
  const u = r[0].body, d = new DataView(u.buffer); eq([String.fromCharCode(...u.slice(0, 4)), String.fromCharCode(...u.slice(8, 12)), d.getUint32(24, true), d.getUint32(40, true)], ['RIFF', 'WAVE', 16000, u.length - 44]);
  near((u.length - 44) / 32000, 3.1, .1, 'rund 3 s'); near(d.getInt16(44, true), 8192, 2, 'Pegel erhalten');
  eq(a.$('coWuSt.st'), 'keine', 'Antwort ist da'); ok(!/nicht geklappt|kein Ton/.test(a.text())); ok(/nur 150 von 150 Byte in \d s, Ersatzaufnahme gesendet/.test(prot(a)), prot(a)); ok(L.pn.aus, 'Knoten getrennt'); eq(L.pn.onaudioprocess, null);
  /* b) Aufnahme gut, am Server kommt nichts an (400) bzw. Groq kann sie nicht lesen (502 http): einmal die Ersatzaufnahme */
  for (const x of [{status:400, body:{error:'input', grund:'leer'}}, {status:502, body:{error:'sprache', grund:'http'}}]) { let n = 0;
    const b = await siApp({text:() => ++n === 1 ? x : {status:200, body:{text:'Morgen nur 45 Minuten', sek:3, heute:3}}}); siPcmFake(b.L, b.a); await siErste(b.a, b.L);
    eq(anf(b.L).map(y => y.h['content-type']), ['audio/webm', 'audio/wav']); eq(b.a.$('coWuSt.st'), 'keine'); ok(/Umschrift: \d+ (leer|http), nach \d+ s, 4000 Byte webm/.test(prot(b.a)), prot(b.a)); b.a.noErrors(); }
  /* c) alles gut: Bytes statt Blob, keine Ersatzaufnahme */
  const c = await siApp(); siPcmFake(c.L, c.a); await siErste(c.a, c.L); const rc = anf(c.L); eq(rc.length, 1); eq([rc[0].h['content-type'], rc[0].body.length, typeof rc[0].body.byteLength], ['audio/webm', 4000, 'number'], 'aus dem Arbeitsspeicher');
  /* d) weder Rekorder noch Ersatz haben Ton: der Server lehnt ab, Hinweis zum Wiederholen */
  const e = await siApp({text:() => ({status:400, body:{error:'input', grund:'leer'}})}); siPcmFake(e.L, e.a); e.L.groesse = 150; await siErste(e.a, e.L, 0); eq(anf(e.L).length, 1); ok(/kein Ton angekommen/.test(e.a.text())); eq(e.a.$('siBusy'), null);
  /* höchstens 60 s, damit die WAV-Datei unter der Grenze des Servers bleibt */
  ok(44 + 2 * 16000 * a.$('SI_MAX') < P.SP_AUDIO_MAX); eq(a.$("siWav({pcm:[new Int16Array(16000 * 61).fill(5)]}).length"), 44 + 32000 * 60);
  [a, c.a, e.a].forEach(x => x.noErrors());
});

test('Ersatzaufnahme: nach Widerruf geht nichts mehr hinaus, ein halber Satz nie; angehaltener Ton-Kanal verwirft keine gute Aufnahme; 0 Byte steht im Protokoll', async () => {
  const T = '/api/sprache/text', prot = a => a.$('elogRead().map(x => x.m).join(" | ")');
  /* Widerruf, während die Umschrift läuft: kein zweiter Versuch, kein Text */
  for (const x of [{status:400, body:{error:'input'}}, {status:500, body:{}}, {status:200, body:{text:'Morgen nur 45 Minuten', sek:3}}]) { let los; const halt = new Promise(q => { los = q; });
    const {a, L} = await siApp({text:async () => { await halt; return x; }}); siPcmFake(L, a); await siErste(a, L); eq(L.n(T), 1); a.$('siWeg()'); los(); for (let i = 0; i < 7; i++) await a.tick(100);
    eq([L.n(T), L.n('/api/coach-wunsch'), a.$('siBusy')], [1, 0, null], 'Status ' + x.status); a.noErrors(); }
  /* Ersatzaufnahme deutlich kürzer als die Aufnahme: nicht senden, zum Wiederholen auffordern */
  const b = await siApp(); siPcmFake(b.L, b.a); b.L.groesse = 150; const pcm = b.L.pcm; b.L.pcm = (sk, w) => pcm(.8, w); await siErste(b.a, b.L);
  eq(b.L.net.filter(x => x.u === T && x.h['content-type'] === 'audio/wav').length, 0);
  eq(b.a.$("siWav({pcm:[new Int16Array(16000).fill(9)]}, 5000)"), null); ok(b.a.$("siWav({pcm:[new Int16Array(16000 * 4.5).fill(9)]}, 5000)"));
  /* Kontext stand beim Sprechen still, danach nur leises Rauschen: die Aufnahme des Rekorders geht trotzdem hinaus */
  const c = await siApp(); siKlick(c.a, 'si-heute'); await c.a.tick(30); const t = c.a.$('siRec.t0'), x = c.a.w.__siCtx; x.state = 'suspended'; x.resume = () => { x.state = 'running'; return Promise.resolve(); };
  await c.a.tick(150); c.L.lvl = .002; await c.a.tick(150); c.a.setNow(t + 8200); for (let i = 0; i < 4; i++) await c.a.tick(100); eq(c.L.n(T), 1, 'gesendet statt verworfen'); eq(c.a.$('coWuSt.st'), 'keine');
  /* Rekorder liefert 0 Byte, kein Ersatz */
  const d = await siApp(); const MR = d.a.w.MediaRecorder; MR.prototype.stop = function(){ this.state = 'inactive'; setTimeout(() => this.onstop(), 0); }; await siSprechen(d.a, d.L, 'si-heute'); await d.a.tick(150);
  eq(d.L.n(T), 0); ok(/kein Ton angekommen/.test(d.a.text())); ok(/nur 0 von 0 Byte/.test(prot(d.a)), prot(d.a)); eq(d.a.$('siBusy'), null); [b.a, c.a, d.a].forEach(y => y.noErrors());
});
test('Ersatzaufnahme mit echter Tonverarbeitung des Browsers: 440-Hz-Ton kommt als 16-kHz-WAV mit richtiger Höhe und Lautstärke an; angehaltener Kontext wird fortgesetzt', async () => {
  const {a, L} = await siApp(), sr = 48000, c = new OfflineAudioContext(1, sr * 2, sr), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 440; g.gain.value = .5; o.connect(g);
  a.w.__c = c; a.w.__g = g; a.$('window.__t = {}; siRec = window.__t; siPcmAn(window.__t, window.__c, window.__g)'); o.start(0); await c.startRendering(); await a.tick(50);
  const u = a.$('siWav(window.__t)'); a.$('siRec = null'); ok(u && u.length > 44, 'WAV da');
  const b = await new OfflineAudioContext(1, 16000, 16000).decodeAudioData(u.buffer.slice(0)); near(b.duration, 2, .15, 'Dauer'); const x = b.getChannelData(0); let n = 0, mx = 0; for (let i = 1; i < x.length; i++) { if (x[i - 1] < 0 && x[i] >= 0) n++; mx = Math.max(mx, x[i]); }
  near(n / b.duration, 440, 8, 'Tonhöhe'); near(mx, .5, .03, 'Lautstärke');
  let k = 0; a.w.__siCtx.state = 'suspended'; a.w.__siCtx.resume = () => { k++; a.w.__siCtx.state = 'running'; return Promise.resolve(); }; siKlick(a, 'si-heute'); a.w.__siCtx.state = 'suspended'; k = 0; await a.tick(200); ok(k >= 1, 'fortgesetzt'); a.$('siStop()'); await a.tick(60); a.noErrors();
});

/* ---------- Grenzen ---------- */
test('Höchstens 60 s je Aufnahme, auch bei Dauersprechen; Rest des Tages begrenzt die Aufnahme', async () => {
  const {a, L} = await siApp(); siKlick(a, 'si-heute'); await a.tick(30); const t0 = a.$('siRec.t0'); L.lvl = .2;
  a.setNow(t0 + 59900); await a.tick(150); ok(a.$('!!siRec'), 'bei 59,9 s noch aktiv'); a.setNow(t0 + 60000); await a.tick(150); await a.tick(60);
  eq(a.$('siRec'), null, 'bei 60 s beendet'); eq(L.net.find(x => x.u === '/api/sprache/text').h['x-sprache-dauer'], '60000');
  eq(a.$('S.si.s'), 60, 'gebucht: die längere aus Aufnahme und Server');
  /* 880 s verbraucht: noch 20 s */
  const b = await siApp({extra:"S.si.d = iso(0); S.si.s = 880"}); siKlick(b.a, 'si-heute'); await b.a.tick(30); const t1 = b.a.$('siRec.t0'); b.L.lvl = .2;
  eq(b.a.$('siRec.max'), 20000, 'Höchstdauer = Rest'); b.a.setNow(t1 + 19900); await b.a.tick(150); ok(b.a.$('!!siRec')); b.a.setNow(t1 + 20000); await b.a.tick(150); await b.a.tick(60); eq(b.a.$('siRec'), null);
  a.noErrors(); b.a.noErrors();
});

test('15 Minuten am Tag: bei 900 s und bei weniger als 3 s Rest kein Mikrofon-Zugriff; Server 429 nur Hinweis; am nächsten Tag wieder frei', async () => {
  for (const s of [900, 898]) {
    const {a, L} = await siApp({extra:`S.si.d = iso(0); S.si.s = ${s}`});
    ok(a.w.document.getElementById('si-heute').classList.contains('simk-voll'), 'gedämpft (Design 8)'); eq(a.$("document.getElementById('si-heute').getAttribute('aria-label')"), 'Spracheingabe für heute aufgebraucht');
    siKlick(a, 'si-heute'); await a.tick(30);
    eq([L.gum, L.sp()], [0, 0], s + ' s: kein Mikrofon, kein Netz'); ok(/aufgebraucht\. Morgen/.test(a.text()), 'Hinweis'); eq(a.$('siRec'), null);
    a.page('settings'); a.page('set-coach'); ok(/Heute 15 von 15 Min\. genutzt/.test(a.text()), 'Einstellungen zeigen 15 von 15'); a.noErrors();
  }
  const {a, L} = await siApp({extra:"S.si.d = iso(0); S.si.s = 897"}); siKlick(a, 'si-heute'); await a.tick(30); eq(L.gum, 1, '3 s Rest: geht'); eq(a.$('siRec.max'), 3000); a.$('siStop()'); await a.tick(60);
  /* Server meldet den Tag voll */
  const b = await siApp({text:() => ({status:429, body:{error:'rate'}})}); await siSprechen(b.a, b.L, 'si-heute');
  eq(b.a.$('S.si.s || 0'), 0, 'kein lokaler Tagesstopp (Server zählt nach UTC)'); ok(/aufgebraucht/.test(b.a.text()), 'Hinweis'); eq(b.a.$('coWuSt.txt || ""'), '', 'kein Text ins Feld');
  siKlick(b.a, 'si-heute'); await b.a.tick(30); eq(b.L.gum, 2, 'neuer Versuch möglich'); b.a.$('siStop()'); await b.a.tick(60);
  /* gestern verbraucht: heute frei */
  const c = await siApp({extra:"S.si.d = iso(-1); S.si.s = 900"}); eq(c.a.$('siHeute()'), 0); siKlick(c.a, 'si-heute'); await c.a.tick(30); eq(c.L.gum, 1, 'neuer Tag'); c.a.$('siStop()'); await c.a.tick(60);
  a.noErrors(); b.a.noErrors(); c.a.noErrors();
});

test('Fehler: Mikrofon verweigert, offline, Netz weg, Pro-Code falsch: Hinweis, kein Text, keine Buchung', async () => {
  const {a, L} = await siApp(); L.deny = 'NotAllowedError'; siKlick(a, 'si-heute'); await a.tick(30);
  eq(a.$('siRec'), null); ok(/darf das Mikrofon nicht nutzen/.test(a.text()), 'Erlaubnis-Hinweis'); eq(L.n('/api/sprache/text'), 0);
  L.deny = null; Object.defineProperty(a.w.navigator, 'onLine', {configurable:true, get:() => false}); siKlick(a, 'si-heute'); await a.tick(30);
  eq(L.gum, 1, 'offline: kein Mikrofon'); ok(/offline/.test(a.text()));
  const b = await siApp({text:() => 'netz'}); await siSprechen(b.a, b.L, 'si-heute'); await b.a.tick(600); eq(b.L.n('/api/sprache/text'), 2, 'einmal wiederholt'); ok(/nicht geklappt/.test(b.a.text())); eq(b.a.$('(S.si.s || 0)'), 0, 'nichts gebucht'); eq(b.a.$('coWuSt.txt || ""'), '');
  const c = await siApp({text:() => ({status:403, body:{error:'team'}})}); await siSprechen(c.a, c.L, 'si-heute'); ok(/Pro-Code stimmt nicht/.test(c.a.text()));
  const d = await siApp({text:() => ({status:200, body:{text:'   ', sek:2}})}); await siSprechen(d.a, d.L, 'si-heute'); ok(/nichts verstanden/.test(d.a.text())); eq(d.a.$('S.si.s'), 2, 'leere Umschrift zählt trotzdem');
  a.noErrors(); b.a.noErrors(); c.a.noErrors(); d.a.noErrors();
});

/* ---------- Zustimmung, unter 16, Widerruf ---------- */
test('Ohne Einwilligung: Tippen fragt erst, kein Mikrofon und kein Serveraufruf; „Nicht jetzt“ ändert nichts; Zustimmen startet die Aufnahme', async () => {
  const {a, L} = await siApp({zu:false}); eq(a.$('siOk()'), false);
  ok(a.w.document.getElementById('si-heute'), 'Mikrofon sichtbar'); siKlick(a, 'si-heute'); await a.tick(30);
  eq([L.gum, L.sp()], [0, 0], 'kein Mikrofon, kein Netz'); ok(/Sprechen statt tippen\?/.test(a.text()) && /Groq \(USA\)/.test(a.text()) && /Art\. 9 Abs\. 2 lit\. a DSGVO/.test(a.text()), 'Einwilligung mit Empfänger und Rechtsgrundlage');
  siKnopf(a, 'Nicht jetzt'); eq(a.$('siAsk'), null); eq(a.$('S.si'), undefined, 'nichts gespeichert'); eq(L.gum, 0);
  /* Vorlesen ohne Einwilligung: nur Systemstimme, kein Aufruf */
  await a.w.siSprich('Hallo'); eq(L.n('/api/sprache/stimme'), 0, 'kein Stimmen-Aufruf ohne Einwilligung'); eq(L.sys, ['Hallo']);
  a.$('siHush()'); siKlick(a, 'si-heute'); await a.tick(30); siKnopf(a, 'Zustimmen und aufnehmen'); await a.tick(30);
  eq(a.$('S.si.ok.v'), 3, 'Version 3 (F73: Vorname in der vorgelesenen Antwort)'); eq(a.$('S.si.ok.at'), a.$('Date.now()'), 'Zeitpunkt der Zustimmung'); eq(L.gum, 1, 'Aufnahme startet'); a.$('siStop()'); await a.tick(60);
  /* Einschalten in den Einstellungen ohne Aufnahme */
  const b = await siApp({zu:false}); b.a.page('settings'); b.a.page('set-coach'); ok(b.a.w.document.getElementById('siEinB'), 'Knopf einschalten'); siKlick(b.a, 'siEinB');
  ok(/Zustimmen/.test(b.a.text())); siKnopf(b.a, 'Zustimmen'); eq(b.a.$('siOk()'), true); eq(b.L.gum, 0, 'Zustimmen in den Einstellungen nimmt nicht auf');
  a.noErrors(); b.a.noErrors();
});

test('Ohne Pro-Code und unter 16: kein Mikrofon, kein Zugriff, kein Aufruf; Grenze am 16. Geburtstag', async () => {
  const {a, L} = await siApp({pro:false}); ok(!a.w.document.querySelector('.simk'), 'ohne Pro-Code kein Mikrofon'); a.$("siTipp('heute', '')"); await a.tick(30); eq([L.gum, L.sp()], [0, 0]);
  /* heute Montag, 9.11.2026: 16. Geburtstag am 9.11. → ab 16, am 10.11. → noch 15 */
  const u = await siApp({now:siMon, extra:"S.p.birthDate = '2010-11-10'; S.d.birthDate = '2010-11-10'"});
  eq(u.a.$('coDaU16()'), true); ok(!u.a.w.document.querySelector('.simk'), 'unter 16: kein Mikrofon'); eq(u.a.$('siAn()'), false);
  u.a.$("heroTab = 'feel'; render()"); ok(!u.a.w.document.querySelector('.simk'), 'auch nicht im Befinden');
  u.a.$("siTipp('heute', ''); siTipp('cowu', '')"); await u.a.tick(30); eq([u.L.gum, u.L.sp(), u.a.$('siAsk')], [0, 0, null], 'Zustimmung allein reicht nicht');
  u.a.page('settings'); u.a.page('set-coach'); ok(/Die Spracheingabe gibt es ab 16 Jahren/.test(u.a.text())); ok(!u.a.w.document.getElementById('siVorT') && !u.a.w.document.getElementById('siEinB'));
  const s = await siApp({now:siMon, extra:"S.p.birthDate = '2010-11-09'; S.d.birthDate = '2010-11-09'"}); eq(s.a.$('siAn()'), true, 'am 16. Geburtstag'); ok(s.a.w.document.getElementById('si-heute'));
  a.noErrors(); u.a.noErrors(); s.a.noErrors();
});

test('Widerruf: laufende Aufnahme endet ohne Umschrift, Spuren gestoppt, Vorlesen still; danach fragt das Mikrofon wieder', async () => {
  const {a, L} = await siApp(); siKlick(a, 'si-heute'); await a.tick(30); const t0 = a.$('siRec.t0'); L.lvl = .1; a.setNow(t0 + 3000); await a.tick(150);
  a.page('settings'); a.page('set-coach'); ok(/Eingeschaltet\. Heute 0 von 15 Min\. genutzt/.test(a.text())); siKnopf(a, 'Zustimmung widerrufen'); await a.tick(60);
  eq(a.$('siRec'), null); ok(L.stops >= 1, 'Spuren gestoppt'); eq(L.n('/api/sprache/text'), 0, 'keine Umschrift nach Widerruf'); eq(a.$('siOk()'), false); eq(a.$('S.si && S.si.ok'), undefined);
  ok(/Spracheingabe einschalten/.test(a.text()), 'wieder aus');
  a.page(null); siKlick(a, 'si-heute'); await a.tick(30); ok(/Sprechen statt tippen\?/.test(a.text()), 'fragt erneut'); eq(L.gum, 1);
  /* Widerruf behält Vorlesen-Einstellung und Tageszähler, aber ohne Zustimmung keine Stimme vom Server */
  a.$('siNein()'); a.$("S.si = {ok:{at:1, v:1}, vor:0, d:iso(0), s:120}; save(); siWeg()"); eq(siJ(a, 'S.si'), {vor:0, d:a.$('iso(0)'), s:120});
  a.noErrors();
});

/* ---------- F73: Vorname beim Vorlesen, Zustimmung Version 3 ---------- */
test('F73: Zustimmung v2 fragt einmal neu, vorher geht nichts raus; Vorlesen aus und Zähler bleiben; Ablehnen lässt Schreiben zu; Texte nennen den Vornamen (DE, EN)', async () => {
  const antw = () => ({status:200, body:{aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'plan', grund:'Der Dienstag ist der harte Tag.'}});
  const {a, L} = await siApp({zu:false, wunsch:antw, extra:'S.si = {ok:{at:5, v:2}, vor:0, d:iso(0), s:120}'}); eq(a.$('siOk()'), false);
  siKlick(a, 'si-heute'); await a.tick(30); eq([L.gum, L.sp(), L.warm.length], [0, 0, 0], 'nichts vor der Zustimmung'); ok(/Sprechen statt tippen\?/.test(a.text()) && /auch dein Vorname, wenn du ihn eingetragen hast/.test(a.text()), 'Einwilligung nennt den Vornamen');
  siKnopf(a, 'Nicht jetzt'); eq(siJ(a, 'S.si'), {ok:{at:5, v:2}, vor:0, d:a.$('iso(0)'), s:120}, 'Ablehnen ändert nichts');
  a.$("coWuAuf(); coWuSt.txt = 'Warum ist Dienstag hart?'"); await a.w.coWuSend(); await a.tick(40); eq(L.n('/api/coach-wunsch'), 1); ok(/Alex, der Dienstag ist der harte Tag\./.test(a.text()), 'Schreiben geht'); eq(L.n('/api/sprache/stimme'), 0);
  await a.w.siSprich('Alex, der Dienstag ist hart.'); eq(L.n('/api/sprache/stimme'), 0, 'mit v2 kein Name an den Stimmen-Dienst'); eq(L.sys, ['Alex, der Dienstag ist hart.'], 'nur Gerätestimme'); a.$('siHush(); coWuDrop()');
  siKlick(a, 'si-heute'); await a.tick(30); siKnopf(a, 'Zustimmen und aufnehmen'); await a.tick(30); const s = siJ(a, 'S.si'); eq([s.ok.v, s.vor, s.s], [3, 0, 120], 'Einstellungen bleiben'); eq(L.gum, 1); a.$('siStop()'); await a.tick(60);
  ok(/Hast du einen Vornamen eingetragen, spricht dich der Coach damit an, dann steht er in diesem Text/.test(a.w.lglDs()), 'Datenschutzerklärung');
  const e = await siApp({zu:false}); e.a.w.__iMiss = new Map(); await e.a.en(); e.a.page(null); siKlick(e.a, 'si-heute'); await e.a.tick(30); ok(/including your first name if you have entered one/.test(e.a.text())); e.a.$('siNein(); siSet("ok", {at:1, v:SI_V})'); e.a.page('settings'); e.a.page('set-coach'); ok(/addresses you by your first name/.test(e.a.text()));
  e.a.$('document.body.insertAdjacentHTML("beforeend", `<div id="dsx">${lglDs()}</div>`); i18nDom(document.getElementById("dsx"))'); ok(/If you have entered a first name, the coach addresses you by it/.test(e.a.$('document.getElementById("dsx").textContent'))); eq([...e.a.w.__iMiss.keys()].filter(k => /Vorname|Google/.test(k)), [], 'übersetzt');
  a.noErrors(); e.a.noErrors();
});
test('F73: mit Zustimmung v3 spricht die Stimme den Vornamen, im Paket an den Coach steht er nie; ohne Vornamen keine Anrede', async () => {
  const antw = () => ({status:200, body:{aktion:'antwort', tag:'keiner', nach:'keiner', minuten:0, thema:'plan', grund:'Der Dienstag ist der harte Tag.'}}), st = L => JSON.parse(L.net.find(x => x.u === '/api/sprache/stimme').body).text;
  const {a, L} = await siApp({wunsch:antw}); await siSprechen(a, L, 'si-heute'); await a.tick(60); await a.tick(60); eq(st(L), 'Alex, der Dienstag ist der harte Tag.'); a.$('siHush()');
  await siSprechen(a, L, 'si-heute'); await a.tick(60); a.$('siHush()'); const W = L.net.filter(x => /^\/api\/coach/.test(x.u)); ok(W.length >= 1 && !W.some(x => /Alex/.test(String(x.body))), 'kein Name an den Coach');
  const b = await siApp({wunsch:antw, extra:"S.coach.name = ''"}); await siSprechen(b.a, b.L, 'si-heute'); await b.a.tick(60); await b.a.tick(60); eq(st(b.L), 'Der Dienstag ist der harte Tag.');
  a.noErrors(); b.a.noErrors();
});

/* ---------- Vorlesen ---------- */
test('Vorlesen: Antwort auf eine Frage per Sprache mit der Google-Stimme; getippt nichts; Schalter aus; Rückfall auf die Systemstimme', async () => {
  const {a, L} = await siApp(); await siSprechen(a, L, 'si-heute'); await a.tick(60); await a.tick(60);
  eq(L.n('/api/coach-wunsch'), 1, 'Sprachassistent sendet selbst'); eq(L.n('/api/sprache/stimme'), 1, 'Antwort vorgelesen'); const st = JSON.parse(L.net.find(x => x.u === '/api/sprache/stimme').body);
  eq(st.sprache, 'de'); ok(/Das würde ich so nicht ändern/.test(st.text) && /Dafür passt nichts/.test(st.text), 'Text der Antwort: ' + st.text); eq(L.stimmen(), 1, 'abgespielt'); eq(L.sys, []);
  /* getippt: nichts vorgelesen */
  a.$("coWuDrop(1)"); a.$("coWuSt.txt = 'Morgen nur 30 Minuten'"); await a.w.coWuSend(); await a.tick(40); eq(L.n('/api/coach-wunsch'), 2); eq(L.n('/api/sprache/stimme'), 1, 'getippte Frage: still');
  /* Schalter aus */
  a.page('settings'); a.page('set-coach'); ok(a.$("document.getElementById('siVorT').checked")); a.$("const x = document.getElementById('siVorT'); x.checked = false; x.dispatchEvent(new Event('change'))");
  eq(a.$('S.si.vor'), 0); a.page(null); a.$("coWuDrop(1)"); await siSprechen(a, L, 'si-cowu'); a.$("document.querySelector('[aria-label=\"An Caden senden\"]').click()"); await a.tick(60);
  eq(L.n('/api/coach-wunsch'), 3); eq(L.n('/api/sprache/stimme'), 1, 'aus: keine Stimme'); eq(L.sys, [], 'auch keine Systemstimme');
  a.$('siVorSet(true)'); eq(a.$("'vor' in S.si"), false, 'an = Standard');
  /* Rückfall: Server-Fehler, Netz weg, offline */
  const b = await siApp({stimme:() => ({status:503, body:{error:'budget'}})}); await b.a.w.siSprich('Eins'); await b.a.tick(20); eq(b.L.sys, ['Eins'], 'Fehler: Systemstimme'); eq(b.L.stimmen(), 0);
  b.L.stimme = () => 'netz'; await b.a.w.siSprich('Zwei'); await b.a.tick(20); eq(b.L.sys, ['Eins', 'Zwei'], 'Netz weg: Systemstimme');
  Object.defineProperty(b.a.w.navigator, 'onLine', {configurable:true, get:() => false}); const n = b.L.n('/api/sprache/stimme'); await b.a.w.siSprich('Drei'); eq(b.L.n('/api/sprache/stimme'), n, 'offline: kein Aufruf'); eq(b.L.sys.slice(-1), ['Drei']);
  /* lange Texte gekürzt */
  const c = await siApp(); await c.a.w.siSprich('x'.repeat(1500)); eq(JSON.parse(c.L.net.find(x => x.u === '/api/sprache/stimme').body).text.length, 1000);
  a.noErrors(); b.a.noErrors(); c.a.noErrors();
});

test('Warnzeichen per Sprache: nichts an den Coach, vorgelesen wird nur der feste Warntext mit Notruf; Sturz auf den Kopf mit eigenem Satz', async () => {
  const {a, L} = await siApp(); a.$("coWuSt = {st:'leer', txt:'Ich hatte Brustschmerzen am Berg', si:1, open:true}; render()");
  await a.w.coWuSend(); await a.tick(40);
  eq(L.n('/api/coach-wunsch'), 0, 'nicht gesendet'); eq(a.$('coWuSt.st'), 'gesund'); const t = a.text();
  ok(/Dein Satz ging nicht an den Coach/.test(t) && !/Dein Satz wurde nicht gesendet/.test(t), 'Text A3 bei Sprache'); ok(/Notruf 112/.test(t)); ok(/Heute Ruhetag/.test(t));
  eq(L.n('/api/sprache/stimme'), 0, 'G3: fester Text nicht an den Stimmen-Dienst'); const v = L.sys.join(' ');
  ok(v.includes(a.$('HLTH_T[2]')) && /Notruf 112/.test(v), 'fester Warntext mit der Gerätestimme: ' + v); ok(!/Brustschmerzen am Berg/.test(v), 'nie der eigene Satz');
  const S0 = a.$('JSON.stringify(S.plan)'); eq(a.$('JSON.stringify(S.plan)'), S0, 'Plan unverändert bis zum Tipp');
  const b = await siApp(); b.a.$("coWuSt = {st:'leer', txt:'Bin gestürzt und mit dem Kopf aufgeschlagen', si:1, open:true}; render()"); await b.a.w.coWuSend(); await b.a.tick(40);
  eq(b.L.n('/api/coach-wunsch'), 0); ok(/Nach einem Sturz auf den Kopf fahr erst wieder, wenn es ärztlich abgeklärt ist/.test(b.a.text()), 'Kopf-Satz (B6)');
  ok(/Krampfanfall, wiederholtem Erbrechen, stärker werdenden Kopfschmerzen oder Verwirrtheit: Notruf 112/.test(b.a.text()), 'Notruf-Zeile für den Kopf'); ok(!/Brustschmerzen, schwerer Atemnot/.test(b.a.text()), 'nicht die Brust-Zeile');
  /* getippt: alter Text bleibt */
  const c = await siApp(); c.a.$("coWuSt = {st:'leer', txt:'Herzrasen beim Fahren', open:true}; render()"); await c.a.w.coWuSend(); await c.a.tick(40); ok(/Dein Satz wurde nicht gesendet/.test(c.a.text())); eq(c.L.n('/api/sprache/stimme'), 0);
  a.noErrors(); b.a.noErrors(); c.a.noErrors();
});

/* ---------- Notiz-Aktion ---------- */
test('„Notiz: …“ speichert den eigenen Satz als Notiz von heute, nichts geht an den Coach; Rückgängig stellt den Stand davor her', async () => {
  const {a, L} = await siApp(); const nz = () => a.$('coDaNz(iso(0))');
  a.$("coWuSt = {st:'leer', txt:'Notiz: Sattel zwei Millimeter höher', si:1, open:true}"); await a.w.coWuSend(); await a.tick(30);
  eq(L.n('/api/coach-wunsch'), 0, 'nicht gesendet'); eq(nz(), 'Sattel zwei Millimeter höher', 'ohne Auslösewort'); eq(a.$('coWuSt.st'), 'notiz');
  ok(/Notiz für heute gespeichert/.test(a.text()) && /An den Coach ging dafür nichts/.test(a.text())); eq(a.$('coWuTag().n || 0'), 0, 'zählt nicht als Frage');
  siKnopf(a, 'Rückgängig'); eq(nz(), '', 'zurückgenommen'); ok(/Notiz zurückgenommen/.test(a.text()));
  /* an vorhandene Notiz angehängt, Rückgängig nur bis zum Stand davor */
  a.$("coDaNzSet(iso(0), 'Beine schwer'); coWuSt = {st:'leer', txt:'Merk dir, Wind von vorn', open:true}"); await a.w.coWuSend(); await a.tick(30);
  eq(nz(), 'Beine schwer Wind von vorn'); siKnopf(a, 'Rückgängig'); eq(nz(), 'Beine schwer');
  [['Notiere bitte Kette geölt', 'Kette geölt'], ['Schreib auf: neuer Reifen', 'Neuer Reifen']].forEach(([s, x]) => eq(a.$(`siNzErk(${JSON.stringify(s)})`), x, s));
  eq(a.$("siNzErk('Was steht in meiner Notiz?')"), null, 'Frage nach Notizen ist keine Notiz'); eq(a.$("siNzErk('Notiz')"), null);
  /* Notiz mit Gesundheitswort: gespeichert, nichts gesendet, eigener Rückgängig-Knopf */
  a.$("coDaNzSet(iso(0), ''); coWuSt = {st:'leer', txt:'Notiz: Knie tut weh seit gestern', open:true}"); await a.w.coWuSend(); await a.tick(30);
  eq(L.n('/api/coach-wunsch'), 0); eq(a.$('coWuSt.st'), 'gesund'); eq(nz(), 'Knie tut weh seit gestern'); ok(/Deine Notiz für heute ist gespeichert/.test(a.text()));
  siKnopf(a, 'Notiz zurücknehmen'); eq(nz(), '');
  a.noErrors();
});

/* ---------- Befinden per Sprache ---------- */
const siFeel = async (a, txt) => { const i = a.$('todayIdx()'); a.$(`heroTab = 'feel'; siEin('feel', '${i}', ${JSON.stringify(txt)})`); await a.tick(10); a.$(`siBefGo(${i})`); await a.tick(10); return i; };
test('Befinden: müde mit Ursache Schlaf oder Stress direkt mit Rückgängig; platt und müde ohne Ursache über die Ursachenfrage', async () => {
  const {a, L} = await siApp(); const i = a.$('todayIdx()'); eq(i, 1, 'Dienstag'); const p0 = a.$('JSON.stringify(S.plan[1])');
  a.$("heroTab = 'feel'; render()"); ok(a.w.document.getElementById('si-feel-1'), 'Mikrofon im Befinden'); ok(/Oder sag einfach, wie es dir geht/.test(a.text()));
  a.$("siEin('feel', '1', 'Ich bin müde, habe schlecht geschlafen')"); await a.tick(10);
  eq(a.$("document.getElementById('siBefIn').value"), 'Ich bin müde, habe schlecht geschlafen', 'korrigierbar im Feld'); eq(a.$('JSON.stringify(S.plan[1])'), p0, 'noch nichts gesetzt');
  siKnopf(a, 'Übernehmen'); await a.tick(10);
  eq([a.$('S.plan[1].feel'), a.$('S.plan[1].feelWhy')], ['tired', 'sleep'], 'direkt gesetzt'); ok(a.$('S.plan[1].adapted'), 'Einheit angepasst'); eq(L.sp(), 0, 'nichts gesendet');
  a.$("heroTab = 'feel'; render()"); siKnopf(a, 'Anpassung zurücknehmen'); eq(a.$('JSON.stringify(S.plan[1])'), p0, 'Rückgängig exakt');
  await siFeel(a, 'Viel Stress, langer Tag gehabt'); eq([a.$('S.plan[1].feel'), a.$('S.plan[1].feelWhy')], ['tired', 'stress']); a.$('undo(1)');
  /* platt: Ursachenfrage, nichts gesetzt bis zum Tipp */
  await siFeel(a, 'Ich bin richtig platt'); eq(siJ(a, 'feelAsk'), {i:1, lv:'heavy'}, 'Ursachenfrage'); eq(a.$('JSON.stringify(S.plan[1])'), p0, 'noch nichts geändert');
  a.$("feelDayWhy(1, 'heavy', 'load')"); eq(a.$('S.plan[1].feel'), 'heavy', 'nach dem Tipp'); a.$('undo(1)'); eq(a.$('JSON.stringify(S.plan[1])'), p0);
  await siFeel(a, 'Bin heute irgendwie müde'); eq(siJ(a, 'feelAsk'), {i:1, lv:'tired'}, 'müde ohne Ursache: Ursachenfrage'); eq(a.$('JSON.stringify(S.plan[1])'), p0);
  a.$('feelAsk = null'); await siFeel(a, 'Ich will heute Intervalle'); eq(a.$('siBef.res.g'), 'nix', 'nicht erkannt'); ok(/nicht sicher erkannt/.test(a.text())); eq(a.$('JSON.stringify(S.plan[1])'), p0);
  a.noErrors();
});

test('Befinden: krank, Schmerzen und Warnzeichen setzt die Sprache nie selbst, nur per Tipp; Verneinung („kein Fieber“) setzt nichts', async () => {
  const {a, L} = await siApp(); const p0 = a.$('JSON.stringify(S.plan[1])');
  await siFeel(a, 'Ich habe Fieber und Halsschmerzen'); eq(a.$('siBef.res.g'), 'infekt'); eq(a.$('JSON.stringify(S.plan[1])'), p0, 'krank nicht gesetzt'); ok(/Krank eintragen/.test(a.text()) && /Leicht erkältet eintragen/.test(a.text()));
  siKnopf(a, 'Krank eintragen'); eq(a.$('S.plan[1].feel'), 'sick', 'erst per Tipp'); a.$('undo(1)'); eq(a.$('JSON.stringify(S.plan[1])'), p0);
  await siFeel(a, 'Mein Knie tut weh'); eq(a.$('siBef.res.g'), 'schmerz'); eq(a.$('JSON.stringify(S.plan[1])'), p0); siKnopf(a, 'Schmerzen oder verletzt eintragen'); eq(a.$('S.plan[1].feel'), 'inj'); a.$('undo(1)');
  await siFeel(a, 'Mir ist schwindelig'); eq(a.$('siBef.res.g'), 'warn'); eq(a.$('JSON.stringify(S.plan[1])'), p0, 'Warnzeichen nicht gesetzt'); ok(/Notruf 112/.test(a.text()));
  eq(L.n('/api/sprache/stimme'), 0, 'G3: nicht an den Stimmen-Dienst'); const v = L.sys.join(' '); ok(v.length > 0, 'Warntext mit der Gerätestimme vorgelesen'); ok(!/schwindelig/.test(v), 'nur fester Text');
  siKnopf(a, 'Heute Ruhetag'); eq(a.$('S.plan[1].feel'), 'inj'); a.$('undo(1)');
  /* Verneinung */
  for (const s of ['Ich habe kein Fieber', 'Kein Fieber, keine Schmerzen', 'Nicht krank, nur keine Lust']) {
    a.$('siBef = null; feelAsk = null'); await siFeel(a, s);
    ok(!['sick', 'neck', 'inj'].includes(a.$('S.plan[1].feel')), s + ': nichts Krankes gesetzt'); eq(a.$('JSON.stringify(S.plan[1])'), p0, s + ': Plan unverändert');
  }
  eq(L.n('/api/coach-wunsch'), 0, 'Befinden geht nie an den Coach');
  a.noErrors();
});

test('Befinden: verneinte Ursache („nicht schlecht geschlafen“, „kein Stress“) setzt nichts direkt', async () => {
  const {a} = await siApp(); const p0 = a.$('JSON.stringify(S.plan[1])');
  for (const s of ['Ich habe nicht schlecht geschlafen', 'Kein Stress heute, alles gut', 'Ich bin nicht müde', 'Ich bin gar nicht platt', 'I am not tired', 'No stress today']) {
    a.$('siBef = null; feelAsk = null'); await siFeel(a, s);
    eq(a.$('JSON.stringify(S.plan[1])'), p0, s + ': Plan unverändert'); eq(a.$('S.plan[1].feel || null'), null, s + ': kein Befinden gesetzt'); eq(a.$('feelAsk'), null, s + ': keine Ursachenfrage');
  }
  /* „aber“ beendet die Verneinung; Fundstelle ohne Verneinung zählt */
  eq(siJ(a, "siBefErk('Nicht schlecht geschlafen, aber müde')"), {lv:'tired'}); eq(siJ(a, "siBefErk('Kein Stress, aber kaum geschlafen')"), {lv:'tired', why:'sleep'});
  a.noErrors();
});

/* ---------- Korrekturrunde 1: Kopf, Platt-Liste, gestern, FTP-Sätze, Nachfragen, Bedienung ---------- */
test('Kopf (B6): Helm ohne Sturz kein Alarm, auch nicht in Notizen und KI-Texten; Helm mit Sturz und eindeutige Wörter schon', async () => {
  const {a, L} = await siApp(); const G = t => siJ(a, `coWuGesund(${JSON.stringify(t)})`);
  for (const t of ['Welchen Helm soll ich kaufen?', 'Neuer Helm ist da', 'Mit dem Kopf durch die Wand', 'Got knocked out of the race early', 'My helmet is too warm'])
    eq(G(t), null, 'allgemein kein Alarm: ' + t);
  for (const t of ['Ich habe mir den Kopf gestoßen', 'Kopf angestoßen am Türrahmen', 'Kopfverletzung vom Wochenende', 'Schädel brummt nach dem Aufprall', 'Platzwunde am Kopf', 'Head injury last week', 'I bumped my head', 'I hit my head on a branch', 'Seit dem Sturz habe ich Kopfschmerzen', 'Headache since I fell off', 'Bin gestürzt, Kopf tut weh', 'Kopf schmerzt nach dem Sturz', 'My head hurts after the crash'])
    eq((G(t) || {}).g, 'warn', 'Alarm: ' + t);
  eq(a.$("siKopf('Kopf angestoßen')"), true); eq(a.$("siKopfSchwach('Helm kaputt')"), true); eq(a.$("siKopfSchwach('Neuer Helm')"), false); eq(a.$("siKopfSchwach('I fell and hit the ground with my head')"), true); eq((G('Kopfweh, die Tour hat mir gefallen') || {}).g === 'warn', false, 'gefallen = mochte');
  /* Frag den Coach: Helm ohne Sturz geht normal weiter, Helm mit Sturz ist ein Warnzeichen mit Kopf-Satz */
  a.$("coWuSt = {st:'leer', txt:'Welcher Helm ist im Winter gut', open:true}"); await a.w.coWuSend(); await a.tick(40); eq(L.n('/api/coach-wunsch'), 1, 'Helm-Frage geht an den Coach'); ok(a.$("coWuSt.st !== 'gesund'"));
  a.$("coWuDrop(1); coWuSt.txt = 'Bin gestürzt, der Helm ist kaputt'"); await a.w.coWuSend(); await a.tick(40);
  eq(L.n('/api/coach-wunsch'), 1, 'nicht gesendet'); eq([a.$('coWuSt.st'), a.$('coWuSt.g'), a.$('coWuSt.kopf')], ['gesund', 'warn', 1]); ok(/Nach einem Sturz auf den Kopf fahr erst wieder/.test(a.text()));
  /* Befinden: Helm mit Sturz → Warnzeichen mit Kopf-Satz */
  const i = a.$('todayIdx()'); a.$(`heroTab = 'feel'; siEin('feel', '${i}', 'Bin auf den Kopf gefallen')`); await a.tick(10); a.$(`siBefGo(${i})`); await a.tick(10);
  eq([a.$('siBef.res.g'), a.$('siBef.res.kopf')], ['warn', true]); ok(/Krampfanfall/.test(a.text()));
  /* Ruhetag nach Warnzeichen: Kopf im Text */
  ok(a.$('CO_WU_WARN_ST').includes('nach einem Sturz auf den Kopf'));
  a.noErrors();
});

test('Befinden: „kaputt“ und „am Ende“ nur mit „ich bin“; Ruhepuls höher; gestern krank nur als Hinweis', async () => {
  const {a} = await siApp(); const E = t => siJ(a, `siBefErk(${JSON.stringify(t)})`);
  eq(E('Meine Kette ist kaputt'), null); eq(E('Am Ende der Woche fahre ich lang'), null);
  eq(E('Ich bin total kaputt'), {lv:'heavy'}); eq(E('Ich bin am Ende'), {lv:'heavy'}); eq(E('Ruhepuls ist höher als sonst'), {lv:'heavy'});
  eq(E('Ich war gestern krank'), {g:'infekt', kopf:false, frueher:1}); eq(E('Seit gestern Halsschmerzen').frueher, undefined, '„seit gestern“ gilt für heute');
  const p0 = a.$('JSON.stringify(S.plan[1])'); await siFeel(a, 'Ich war gestern krank');
  ok(/Das klingt nach einem früheren Tag/.test(a.text()), 'Hinweis'); ok(!/Krank eintragen/.test(a.text()), 'kein Angebot für heute'); eq(a.$('JSON.stringify(S.plan[1])'), p0);
  ok(!/Prüf den Text und tippe/.test(a.text()), 'Hilfetext nach dem Ergebnis ausgeblendet (Design 9)'); eq(a.$("document.getElementById('siBefIn').tagName"), 'TEXTAREA');
  a.noErrors();
});

test('FTP-Sätze: FTP-Test und Ziele gehen an den Coach; Jahreszahlen zählen nicht; „von … auf …“ nimmt die letzte Zahl; nicht bei Nachfragen', async () => {
  const {a, L} = await siApp(); const F = t => siJ(a, `siWfErk(${JSON.stringify(t)})`);
  eq(F('Verschieb den FTP-Test auf den 15.'), null); eq(F('FTP Check am Samstag 200 Minuten nach dem Frühstück'), null); eq(F('Mein FTP-Test hat 254 ergeben'), null);
  eq(F('Meine FTP soll bis 2027 auf 280'), null, 'Ziel'); eq(F('Ich will meine FTP auf 300 bringen'), null); eq(F('My FTP goal is 300'), null); eq(F('I want my FTP at 280'), null);
  eq(F('Meine FTP ist von 245 auf 254 gestiegen'), {ftp:254}); eq(F('My FTP went from 245 to 252 watts'), {ftp:252});
  eq(F('FTP seit 2025 bei 240 Watt'), {ftp:240}, 'Jahreszahl übergangen'); eq(F('FTP 2027'), null); eq(F('FTP liegt bei 30'), null, 'unter 50');
  a.$("coWuSt = {st:'leer', txt:'Verschieb den FTP-Test auf den 15.', open:true}"); await a.w.coWuSend(); await a.tick(40); eq(L.n('/api/coach-wunsch'), 1, 'FTP-Test-Satz geht an den Coach');
  /* Nachfrage: keine Notiz- und FTP-Erkennung, der Satz gehört zum Gespräch */
  ok(a.$('coWuNfKann(coWuSt)'), 'Nachfrage möglich'); const nz0 = a.$('coDaNz(iso(0))');
  a.$("coWuSt.txt = 'Meine FTP ist jetzt 240 Watt'"); await a.w.coWuSend(1); await a.tick(40); eq(L.n('/api/coach-wunsch'), 2, 'Nachfrage mit FTP geht an den Coach');
  a.$("coWuSt.txt = 'Notiz: neue Kette'"); await a.w.coWuSend(1); await a.tick(40); eq(L.n('/api/coach-wunsch'), 3, 'Nachfrage mit „Notiz:“ geht an den Coach'); eq(a.$('coDaNz(iso(0))'), nz0, 'keine Notiz gespeichert');
  a.noErrors();
});

test('Bedienung: Einwilligung als Dialog mit Fokus und Rückkehr aufs Mikrofon; großes Mikrofon nach einer Fahrt außerhalb von „Mehr“; 413 vom Server', async () => {
  const {a, L} = await siApp({zu:false}); siKlick(a, 'si-heute'); await a.tick(30);
  const box = a.w.document.getElementById('siAskBox'); ok(box, 'Dialog'); eq([box.getAttribute('role'), box.getAttribute('aria-modal')], ['dialog', 'true']); eq(a.$('document.activeElement && document.activeElement.id'), 'siAskBox', 'Fokus im Dialog');
  siKnopf(a, 'Nicht jetzt'); await a.tick(10); eq(a.$('document.activeElement && document.activeElement.id'), 'si-heute', 'Fokus zurück aufs Mikrofon');
  /* Mikrofon im zugeklappten „Mehr“ würde fehlen: das ganze Feld steht darunter, Welle mittig, Tastatur in derselben Zeile, ohne Schriftzug */
  const b = await siApp(); b.a.$("dfxAkt = () => ({}); dfxTeil = () => '<p>Auswertung der Fahrt</p>'; coWuSt = {st:'leer', txt:'', open:false}; render()");
  ok(!b.a.w.document.querySelector('#fx-comehr #fx-cowu') && !!b.a.w.document.getElementById('fx-cowu'), 'Feld außerhalb von „Mehr“'); ok(!/per Sprache/.test(b.a.$("document.getElementById('fx-cocard').innerText")), 'kein Schriftzug');
  for (const auf of [false, true]) { b.a.$(`coMehrAuf = ${auf}; render()`); await b.a.tick(20);
    const m = b.a.$("(() => { const r = q => document.querySelector(q).getBoundingClientRect(), k = r('#fx-cowu'), s = r('#si-heute'), t = r('#coWuBtn'); return [Math.abs((s.left + s.right) / 2 - (k.left + k.right) / 2), Math.abs((s.top + s.bottom) / 2 - (t.top + t.bottom) / 2), t.left - s.right]; })()");
    ok(m[0] <= 1.5, 'Welle mittig: ' + m[0]); ok(m[1] <= 1.5, 'Tastatur in derselben Zeile: ' + m[1]); ok(m[2] >= 0, 'Tastatur rechts daneben'); }
  eq(b.a.$("document.querySelectorAll('#si-heute').length"), 1, 'nur ein großes Mikrofon'); ok(!b.a.w.document.querySelector('#fx-comehr #si-heute'), 'nicht im zugeklappten „Mehr“');
  b.a.$('siDyk()'); await b.a.tick(120); eq(b.a.$('document.activeElement && document.activeElement.id'), 'si-heute', 'Hinweis führt zum Mikrofon');
  const c = await siApp({text:() => ({status:413, body:{error:'size', sek:75, heute:75}})}); await siSprechen(c.a, c.L, 'si-heute');
  ok(/Die Aufnahme ist zu groß/.test(c.a.text()), 'Hinweis zu lang'); eq(c.a.$('S.si.s'), 75, 'gebuchte Sekunden vom Server'); eq(c.a.$('coWuSt.txt || ""'), '');
  a.noErrors(); b.a.noErrors(); c.a.noErrors();
});

/* ---------- FTP und Gewicht ---------- */
test('FTP und Gewicht per Satz: nur vorausgefüllt in „Gewicht und FTP“, nie gespeichert; großer Sprung nicht vorausgefüllt; Fragen bleiben Fragen; unter 18 kein Gewicht', async () => {
  const {a, L} = await siApp(); const ftp0 = a.$('S.p.ftp'), kg0 = a.$('S.p.weight');
  a.$("coWuSt = {st:'leer', txt:'Meine FTP ist jetzt 240 Watt', si:1, open:true}"); await a.w.coWuSend(); await a.tick(30);
  eq(L.n('/api/coach-wunsch'), 0, 'nichts gesendet'); eq(a.$('coWuSt.st'), 'wf'); eq(a.$('coWuSt.wf.ftp'), 240); ok(/FTP 231 W → 240 W/.test(a.text()), 'Vorher → Nachher');
  siKnopf(a, 'Zu Gewicht und FTP'); await a.tick(250);
  eq(a.$("document.getElementById('wfFtp').value"), '240', 'vorausgefüllt'); eq([a.$('S.p.ftp'), a.$('S.p.weight')], [ftp0, kg0], 'nicht gespeichert');
  /* Gewicht */
  a.page(null); a.$("coWuSt = {st:'leer', txt:'Ich wiege 70,5 Kilo', open:true}"); await a.w.coWuSend(); await a.tick(30); eq(a.$('coWuSt.wf.kg'), 70.5); siKnopf(a, 'Zu Gewicht und FTP'); await a.tick(250);
  eq(a.$("document.getElementById('wfKg').value"), '70,5'); eq(a.$('S.p.weight'), kg0, 'Gewicht nicht gespeichert');
  /* Sprung über 20 %: nicht vorausgefüllt; 10–20 %: mit Hinweis */
  eq(siJ(a, "siWfPruef({ftp:280}).ftp"), null); ok(a.$("siWfPruef({ftp:280}).hin[0]").includes('Ich fülle deshalb nichts aus'));
  eq(a.$("siWfPruef({ftp:256}).ftp"), 256); eq(a.$("siWfPruef({ftp:256}).hin.length"), 1); eq(a.$("siWfPruef({ftp:250}).hin.length"), 0, 'unter 10 % ohne Hinweis');
  eq(siJ(a, "siWfPruef({ftp:700}).ftp"), null, 'über 600 W'); eq(siJ(a, "siWfPruef({kg:250}).kg"), null, 'über 200 kg'); eq(a.$("siWfPruef({kg:75}).hin[0]"), 'Stimmt die Zahl beim Gewicht?', 'über 3 kg Abstand');
  /* Fragen bleiben Fragen an den Coach */
  eq(a.$("siWfErk('Ist meine FTP 240 Watt?')"), null); a.page(null); a.$("coWuDrop(1); coWuSt.txt = 'Ist meine FTP von 231 Watt gut?'"); await a.w.coWuSend(); await a.tick(30); eq(L.n('/api/coach-wunsch'), 1, 'Frage geht an den Coach');
  /* unter 18: Gewicht nicht vorausgefüllt */
  const b = await siApp({extra:"S.p.birthDate = '2009-06-01'; S.d.birthDate = '2009-06-01'"}); eq(b.a.$('coTpJung()'), true); eq(siJ(b.a, 'siWfPruef({kg:70}).kg'), null, 'unter 18 kein Gewicht'); eq(b.a.$('siWfPruef({ftp:235}).ftp'), 235);
  b.a.$("coWuSt = {st:'leer', txt:'Ich wiege 70 Kilo', open:true}"); await b.a.w.coWuSend(); await b.a.tick(30); ok(/Trag dein Gewicht dort selbst ein/.test(b.a.text()), 'unter 18: Hinweis');
  a.noErrors(); b.a.noErrors();
});

/* ---------- Englisch ---------- */
test('Englisch: Einwilligung, Leiste, Hinweise übersetzt; Umschrift und Stimme in Englisch; Notiz und FTP-Satz auf Englisch', async () => {
  const {a, L} = await siApp({en:true, zu:false}); siKlick(a, 'si-heute'); await a.tick(30); const t = a.text();
  ok(/Speak instead of typing\?/.test(t) && /Agree and record/.test(t) && /Not now/.test(t), 'Einwilligung englisch'); ok(!/Sprechen statt|Zustimmen|Aufnahme geht/.test(t), 'kein Deutsch: ' + t.slice(-600));
  siKnopf(a, 'Agree and record'); await a.tick(30); eq(a.$("document.getElementById('fx-sibar').textContent"), "I'm listening …", 'Statuszeile englisch');
  const t0 = a.$('siRec.t0'); L.lvl = .1; a.setNow(t0 + 900); await a.tick(150); L.lvl = 0; a.setNow(t0 + 2600); await a.tick(150); await a.tick(60);
  eq(L.net.find(x => x.u === '/api/sprache/text').h['x-sprache-sprache'], 'en');
  await a.w.siSprich('Hello'); eq(JSON.parse(L.net.find(x => x.u === '/api/sprache/stimme').body).sprache, 'en');
  eq(a.$("siNzErk('Note: saddle up two millimetres')"), 'Saddle up two millimetres'); eq(a.$("siNzErk('Take a note, chain oiled')"), 'Chain oiled');
  eq(siJ(a, "siWfErk('My FTP is now 240 watts')"), {ftp:240}); eq(siJ(a, "siWfErk('I weigh 70.5 kg')"), {kg:70.5});
  a.$("coWuSt = {st:'leer', txt:'Note: new tyres', open:true}"); await a.w.coWuSend(); await a.tick(30); ok(/Note for today saved/.test(a.text()) && !/Notiz für heute/.test(a.text()));
  a.page('settings'); a.page('set-coach'); ok(/Voice input/.test(a.text()) && /Read answers aloud/.test(a.text()) && !/Antworten vorlesen/.test(a.text()), 'Einstellungen englisch');
  a.$("siMeld('x', SI_T.tag, 1)"); ok(/You've used up today's voice input\. It works/.test(a.text()), 'Tageshinweis englisch');
  a.noErrors();
});

/* ---------- Altdaten, Sicherung ---------- */
test('Altdaten und Sicherungsdatei: S.si kommt mit; alte Sicherung ohne S.si und kaputte Werte laden ohne Zustimmung; keine Aufnahme im Speicher', async () => {
  const until = async (x, cond, ms = 3000) => { const t0 = Date.now(); while (!cond()) { if (Date.now() - t0 > ms) throw new Fail('Zeitüberschreitung beim Warten'); await x.tick(20); } };
  const {a, L} = await siApp(); await siSprechen(a, L, 'si-heute'); a.$('siVorSet(false)');
  const si0 = siJ(a, 'S.si'); eq(Object.keys(si0).sort(), ['d', 'ok', 's', 'vor']);
  const st = JSON.stringify(a.store()); ok(st.length < 400000 && !/audio\/webm|blob:/.test(st), 'keine Aufnahme im Speicher');
  await a.w.exportPlans(); await a.tick(20); const d = a.w.__downloads.find(x => /\.json$/.test(x.name)); ok(d, 'Sicherungsdatei'); const txt = await d.blob.text(), o = JSON.parse(txt);
  eq(o.state.si, si0, 'S.si in der Datei');
  const laden = async (text) => { const b = await boot({now:siDie}); b.w.importPlans({files:[new b.w.File([text], d.name, {type:'application/json'})], value:''}); await until(b, () => !!b.$('bkImp'));
    b.$('(() => { const o = bkImp.o; bkWriteRaw({state:JSON.stringify(o.state), lib:JSON.stringify(o.lib), side:o.side || {}}); })()'); b.noErrors(); return boot({now:siDie, store:b.store()}); };
  const c = await laden(txt); eq(siJ(c, 'S.si'), si0, 'wiederhergestellt'); eq(c.$('siOk()'), true); eq(c.$('siVor()'), false);
  const alt = JSON.parse(txt); delete alt.state.si; const e = await laden(JSON.stringify(alt)); eq(e.$('siOk()'), false, 'alte Sicherung: ohne Zustimmung'); eq(e.$('siVor()'), true, 'Vorlesen Standard an'); eq(e.$('siHeute()'), 0);
  /* kaputte Werte */
  for (const v of ['[]', '"ja"', '{ok:true}', '{ok:{at:1, v:4}}', '{ok:{at:1, v:2}}', '{ok:{at:1, v:1}}', '{ok:{at:0, v:3}}', '{ok:{v:3}}']) { e.$(`S.si = ${v}`); eq(e.$('siOk()'), false, 'kaputt: ' + v); }
  e.$("S.si = {ok:{at:1, v:1}, d:iso(0), s:'viel'}"); eq(e.$('siHeute()'), 0); e.$("S.si = {ok:{at:1, v:1}, d:iso(0), s:5000}"); eq(e.$('siHeute()'), 900, 'höchstens 900');
  e.$('render()'); a.noErrors(); c.noErrors(); e.noErrors();
});

/* ---------- Server: lib/sprache.mjs ---------- */
let spDev = 0, spIp = 0;
function spReq(o){
  o = o || {}; const h = new Headers({origin:o.origin || 'https://app.example'});
  if (o.ct !== null) h.set('content-type', o.ct || (o.weg === 'stimme' ? 'application/json' : 'audio/webm;codecs=opus'));
  if (o.team !== null) h.set('x-coach-team', o.team || 'Rot-Weiss-2027'); h.set('x-coach-geraet', o.id || 'sprache-' + String(++spDev).padStart(16, '0'));
  if (o.sprache !== null && o.weg !== 'stimme') h.set('x-sprache-sprache', o.sprache || 'de'); if (o.len) h.set('content-length', String(o.len)); if (o.dauer) h.set('x-sprache-dauer', String(o.dauer));
  const body = o.body || new Uint8Array(4000).fill(7).buffer, json = JSON.stringify(o.json || {text:'Heute locker fahren.', sprache:'de'});
  return {method:o.method || 'POST', url:'https://app.example/api/sprache/' + (o.weg || 'text'), headers:h, arrayBuffer:async () => body, text:async () => json};
}
function spStore(){ const m = new Map(); return {m, get:async k => m.has(k) ? JSON.parse(m.get(k)) : null, set:async (k, v) => { m.set(k, JSON.stringify(v)); }}; }
const spGroq = (j, status) => new Response(JSON.stringify(j), {status:status || 200});
async function spCall(P, deps, o){ const r = await P.spAnfrage(spReq(o), {ip:'10.9.' + (++spIp % 250) + '.' + (1 + (spIp >> 8) % 250)}, deps); const ct = r.headers.get('content-type') || ''; return {s:r.status, ct, j:/json/.test(ct) ? await r.json() : null, b:/json/.test(ct) ? null : new Uint8Array(await r.arrayBuffer())}; }
function spDeps(o){ const sent = []; const deps = {store:spStore(), env:{team:'Rot-Weiss-2027', groq:'gsk-test', google:'g-test', budget:''}, now:Date.parse('2026-11-10T08:00:00Z'),
  fetch:async (u, op) => { sent.push({u, op}); return o && o.f ? o.f(u, op, sent.length) : /groq/.test(u) ? spGroq({text:' Morgen nur 45 Minuten. ', duration:4.2}) : spGroq({audioContent:btoa('ID3abc')}); }, ...(o && o.deps || {})}; return {deps, sent}; }

test('lib/sprache.mjs /api/sprache/text: Anfrage an Groq mit austauschbarem fetch, Antwort {text, sek, heute}, Füllsätze und Stille-Abschnitte fallen weg', async () => {
  const P = await siLib('sprache'), {deps, sent} = spDeps();
  const r = await spCall(P, deps); eq(r.s, 200); eq(r.j, {text:'Morgen nur 45 Minuten.', sek:5, heute:5}, 'Text gesäubert, Sekunden aufgerundet');
  eq(sent.length, 1); eq(sent[0].u, P.SP_STT_URL); ok(/^https:\/\/api\.groq\.com\//.test(sent[0].u)); eq(sent[0].op.headers.authorization, 'Bearer gsk-test');
  const fd = sent[0].op.body; eq([fd.get('model'), fd.get('language'), fd.get('response_format'), fd.get('temperature')], ['whisper-large-v3-turbo', 'de', 'verbose_json', '0']);
  eq([fd.get('file').name, fd.get('file').type, fd.get('file').size], ['aufnahme.webm', 'audio/webm', 4000]); ok(!JSON.stringify([...fd.keys()]).includes('team'), 'kein Pro-Code an Groq');
  eq((await spCall(P, deps, {ct:'audio/mp4', sprache:'en'})).s, 200); eq([sent[1].op.body.get('file').name, sent[1].op.body.get('language')], ['aufnahme.m4a', 'en'], 'MP4 vom iPhone, Englisch');
  /* Füllsätze und Abschnitte, die Whisper selbst für Stille hält */
  const f = j => spDeps({f:() => spGroq(j)}).deps;
  eq((await spCall(P, f({text:'Vielen Dank.', duration:2}))).j.text, ''); eq((await spCall(P, f({text:'Untertitel der Amara.org-Community', duration:2}))).j.text, '');
  eq((await spCall(P, f({text:'Hallo Untertitel', duration:3, segments:[{text:'Hallo', no_speech_prob:.1, avg_logprob:-.2}, {text:'Untertitel', no_speech_prob:.9, avg_logprob:-1.2}]}))).j.text, 'Hallo');
  /* Fehler beim Anbieter */
  eq((await spCall(P, spDeps({f:() => spGroq({error:'x'}, 500)}).deps)).j, {error:'sprache', grund:'stt-server'}); eq((await spCall(P, spDeps({f:() => spGroq({}, 200)}).deps)).j.grund, 'format');
  eq((await spCall(P, spDeps({f:() => { throw new TypeError('netz'); }}).deps)).j.grund, 'netz');
  const z = spDeps({f:(u, op) => new Promise((res, rej) => op.signal.addEventListener('abort', () => rej(new DOMException('ab', 'AbortError')))), deps:{frist:30}});
  eq((await spCall(P, z.deps)).j, {error:'sprache', grund:'zeit'}, 'Frist');
});

test('lib/sprache.mjs: Herkunft, Methode, Weg, Einrichtung, Pro-Code, Kennung, Sprache, Format, Größe – ohne Anbieter-Aufruf abgewiesen', async () => {
  const P = await siLib('sprache'), {deps, sent} = spDeps();
  const fall = async (o, s, code, d) => { const r = await spCall(P, d || deps, o); eq([r.s, r.j && r.j.error], [s, code], JSON.stringify(o).slice(0, 80)); };
  await fall({origin:'https://fremd.example'}, 403, 'origin'); await fall({method:'GET'}, 405, 'method'); await fall({weg:'anders'}, 404, 'input');
  await fall({}, 503, 'config', {...deps, env:{...deps.env, groq:''}}); await fall({weg:'stimme'}, 503, 'config', {...deps, env:{...deps.env, google:''}}); await fall({}, 503, 'config', {...deps, store:null});
  await fall({team:'falsch'}, 403, 'team'); await fall({team:null}, 403, 'team'); await fall({id:'kurz'}, 400, 'input');
  await fall({sprache:'fr'}, 400, 'input'); await fall({sprache:null}, 400, 'input'); await fall({ct:'audio/flac'}, 415, 'input'); await fall({ct:null}, 415, 'input');
  await fall({len:P.SP_AUDIO_MAX + 1}, 413, 'size'); await fall({body:new Uint8Array(P.SP_AUDIO_MAX + 1).buffer}, 413, 'size'); await fall({body:new Uint8Array(199).buffer}, 400, 'input');
  eq(sent.length, 0, 'kein Aufruf beim Anbieter'); eq(P.SP_AUDIO_MAX, 2 * 1024 * 1024); eq(P.SP_SEK_MAX, 60); eq(P.SP_TAG_SEK, 900);
  eq((await spCall(P, deps, {body:new Uint8Array(200).buffer})).s, 200, '200 Byte reichen');
});

test('lib/sprache.mjs: 15 Minuten je Gerät und UTC-Tag, 60 s je Aufnahme abgerechnet, Monatsbudget, nichts außer dem Zähler gespeichert', async () => {
  const P = await siLib('sprache'), {deps, sent} = spDeps({f:() => spGroq({text:'Eine Minute', duration:60})}), id = 'sprache-tag-0000000000001';
  for (let k = 1; k <= 15; k++) { const r = await spCall(P, deps, {id}); eq([r.s, r.j.sek, r.j.heute], [200, 60, 60 * k], 'Aufnahme ' + k); }
  const n = sent.length; const v = await spCall(P, deps, {id}); eq([v.s, v.j.error], [429, 'rate'], '16. Minute'); eq(sent.length, n, 'kein Groq-Aufruf');
  eq((await spCall(P, deps, {id:'sprache-tag-0000000000002'})).s, 200, 'anderes Gerät frei');
  eq((await spCall(P, {...deps, now:deps.now + 864e5}, {id})).s, 200, 'nächster UTC-Tag frei');
  /* Länger als 65 s: Text verworfen (413), die echte Dauer zählt auf den Tag */
  const lg = spDeps({f:() => spGroq({text:'Viel zu lang', duration:75})}), idl = 'sprache-tag-0000000000009';
  const r75 = await spCall(P, lg.deps, {id:idl}); eq([r75.s, r75.j.error, r75.j.sek, r75.j.heute], [413, 'size', 75, 75]); ok(!JSON.stringify(r75.j).includes('Viel zu lang'), 'kein Text');
  eq((await spCall(P, spDeps({f:() => spGroq({text:'Grenze', duration:65})}).deps)).s, 200, '65 s gehen noch');
  /* Dauer der App, wenn Groq keine liefert */
  const d = spDeps({f:() => spGroq({text:'kurz'})}).deps; eq((await spCall(P, d, {dauer:4200})).j.sek, 4, 'Dauer aus x-sprache-dauer');
  /* Budget: Zähler je Monat, voll → 503 ohne Aufruf */
  const keys = [...deps.store.m.keys()]; eq(keys, ['sprache-cent-2026-11'], 'nur der Monatszähler gespeichert'); ok(JSON.parse(deps.store.m.get('sprache-cent-2026-11')).cent > 0);
  ok(!/Eine Minute|sprache-tag|Rot-Weiss|gsk-test/.test(JSON.stringify([...deps.store.m])), 'kein Text, keine Kennung, kein Schlüssel im Speicher');
  const b = spDeps(); b.deps.store.m.set('sprache-cent-2026-11', JSON.stringify({cent:500})); eq((await spCall(P, b.deps)).j.error, 'budget'); eq((await spCall(P, b.deps, {weg:'stimme'})).j.error, 'budget'); eq(b.sent.length, 0, 'Budget erreicht: kein Aufruf');
  b.deps.env.budget = '800'; eq((await spCall(P, b.deps)).s, 200, 'eigenes Budget'); eq(P.spBudget(''), 500); eq(P.spBudget('-3'), 500);
  near(P.spCentText(3600), 4, 1e-9, '0,04 $ je Stunde'); near(P.spCentText(2), P.spCentText(10), 1e-12, 'mindestens 10 s');
});

test('lib/sprache.mjs /api/sprache/stimme: Google EU, Schlüssel nur als Kopfzeile, MP3 zurück, höchstens 1000 Zeichen und 40 je Tag', async () => {
  const P = await siLib('sprache'), {deps, sent} = spDeps();
  const r = await spCall(P, deps, {weg:'stimme', json:{text:'Heute  locker   fahren.', sprache:'en'}});
  eq([r.s, r.ct], [200, 'audio/mpeg']); eq(String.fromCharCode(...r.b), 'ID3abc', 'MP3 aus audioContent');
  eq(sent[0].u, P.SP_TTS_URL); ok(/^https:\/\/eu-texttospeech\.googleapis\.com\//.test(sent[0].u) && !/key=|g-test/.test(sent[0].u), 'EU-Endpunkt, Schlüssel nicht in der Adresse'); eq(sent[0].op.headers['x-goog-api-key'], 'g-test');
  eq(JSON.parse(sent[0].op.body), {input:{text:'Heute locker fahren.'}, voice:{languageCode:'en-US', name:'en-US-Chirp3-HD-Charon'}, audioConfig:{audioEncoding:'MP3'}});
  const fall = async (json, s) => eq((await spCall(P, deps, {weg:'stimme', json})).s, s, JSON.stringify(json).slice(0, 60));
  await fall({text:'x'.repeat(1001), sprache:'de'}, 400); await fall({text:'   ', sprache:'de'}, 400); await fall({text:'Hallo', sprache:'fr'}, 400); await fall({text:5, sprache:'de'}, 400);
  await fall({text:'x'.repeat(1000), sprache:'de'}, 200);
  const id = 'sprache-stimme-00000000001'; for (let k = 0; k < 40; k++) eq((await spCall(P, deps, {weg:'stimme', id})).s, 200); const n = sent.length;
  eq((await spCall(P, deps, {weg:'stimme', id})).j.error, 'rate', '41. Vorlesung'); eq(sent.length, n);
  eq((await spCall(P, spDeps({f:() => spGroq({}, 500)}).deps, {weg:'stimme'})).j, {error:'sprache', grund:'tts-server'}); eq((await spCall(P, spDeps({f:() => spGroq({audioContent:''})}).deps, {weg:'stimme'})).j.grund, 'format');
  ok([...deps.store.m.keys()].every(k => /^sprache-cent-/.test(k)), 'nur Zähler gespeichert');
});

test('Statisch: kein Speichern oder Loggen von Audio am Server, Funktion mit Pfaden, Kopfzeile microphone=(self) in netlify.toml', async () => {
  const lib = await (await fetch('../netlify/functions/lib/sprache.mjs', {cache:'no-store'})).text(), fn = await (await fetch('../netlify/functions/sprache.mjs', {cache:'no-store'})).text();
  [lib, fn].forEach((s, i) => { ok(!/console\.|process\.stdout|Deno\.|writeFile|getStore|blobs/.test(s.replace(/\/\*[\s\S]*?\*\//g, '')), (i ? 'sprache.mjs' : 'lib/sprache.mjs') + ': keine Ausgabe, kein Dateispeicher'); });
  const sets = lib.replace(/\/\*[\s\S]*?\*\//g, '').match(/\bst\.set\(/g) || []; eq(sets.length, 1, 'genau ein Schreibzugriff (Monatszähler)'); ok(/st\.set\(k, \{cent:/.test(lib), 'geschrieben wird nur {cent}');
  ok(/path:\['\/api\/sprache\/text', '\/api\/sprache\/stimme'\]/.test(fn) && /kiSpeicher\(\)/.test(fn) && /GROQ_API_KEY/.test(fn) && /GOOGLE_TTS_API_KEY/.test(fn), 'Funktion mit beiden Pfaden und Umgebung');
  const toml = await (await fetch('../netlify.toml', {cache:'no-store'})).text(); const pp = (toml.match(/Permissions-Policy\s*=\s*"([^"]*)"/) || [])[1] || '';
  ok(/(^|,\s*)microphone=\(self\)/.test(pp), 'microphone=(self): ' + pp); ok(/camera=\(\)/.test(pp) && /geolocation=\(self\)/.test(pp), 'übrige Rechte unverändert');
  const cl = await (await fetch('../src/js/48q-sprache.js', {cache:'no-store'})).text(); ok(!/localStorage|indexedDB|caches\./.test(cl.replace(/\/\*[\s\S]*?\*\//g, '')), 'App legt Aufnahmen nirgends ab');
});
