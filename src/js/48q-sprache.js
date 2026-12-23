/* ---------- F65: Spracheingabe und -steuerung (Präfix si) ----------
   Konzept: claude/konzept-spracheingabe-2026-12-20.md, Fachregeln „Spracheingabe“ (A1–A6, B1–B14, Z, V, M; Entscheidungen E1 b, E2 a).
   Sprachassistent (großes Symbol auf Heute, mit Vorlesen): ohne Feld und ohne Antworttext, Satz direkt durch coWuSend (siSv, siSvUi).
   Leitsatz für die übrigen Mikrofone: Sprache ist nur ein anderer Weg zum vorhandenen Textfeld. Die Umschrift landet korrigierbar im Feld und wird nie von
   selbst abgeschickt oder ausgeführt (A1); gesendet wird erst mit dem Knopf, dann genau wie getippter Text (coWuSend:
   coWuGesund → coFoErk/coFnLokal → coWuPruef bzw. coPuPruef). Planänderungen, Verschieben, Löschen und Einstellungen laufen
   damit über die vorhandenen Bestätigungsknöpfe (A4, V1); einen eigenen Sprach-Sonderweg an den Prüfungen vorbei gibt es nicht.
   Mikrofon (siMikro): Antippen startet, erneut Antippen beendet; sonst beendet eine Pause von 1,1 s (SI_STILLE) bzw. 1 Minute die
   Aufnahme. Format per MediaRecorder.isTypeSupported: WebM/Opus, sonst MP4 (ältere iPhones). Danach werden die Spuren gestoppt.
   Die Aufnahme geht nur im Arbeitsspeicher an /api/sprache/text (Groq, USA); der Vermittler speichert sie nicht, Groq ist ohne
   Aufbewahrung eingerichtet (Zero Data Retention). In der App bleibt nur der Text.
   Orte: „Frag den Coach“ (cowu) und „Nachfragen“ (cownf), großes Mikrofon auf der Coach-Karte von Heute (heute: Sprachassistent, ohne Vorlesen Text ins Feld,
   nicht senden), Befinden heute (feel), Notiz im Logbuch (lbnz), Logbuch-Suche (lbfq).
   Zustimmung: eigene, einmalige ausdrückliche Einwilligung (Art. 9: Audio kann Gesundheitsangaben enthalten), nur mit Pro-Code
   (der Vermittler prüft ihn) und nie unter 16 (coDaU16). Widerruf unter Einstellungen → Persönlicher Coach → Spracheingabe.
   Vorlesen: Wer per Sprache fragt, bekommt die Antwort des Coachs vorgelesen (abschaltbar), mit der Google-Stimme über
   /api/sprache/stimme, abgespielt über den AudioContext der Pieptöne (vcDecode, keine CSP-Änderung); Rückfall Systemstimme
   (sqSpeak). Bei Warnzeichen wird nur der feste Warntext vorgelesen, nie eine Antwort der KI (B13).
   Befinden per Sprache (E1 b, B12): müde mit Ursache Schlaf oder Stress direkt mit Rückgängig („Anpassung zurücknehmen“),
   müde ohne Ursache und platt über die vorhandene Ursachenfrage (ein Tipp); krank, erkältet, Schmerzen und Warnzeichen setzt die
   Sprache nie selbst, sie zeigt die passenden Knöpfe. Nur für heute (A6).
   Notiz speichern (neue Coach-Aktion): „Notiz: …“, „Notiere …“, „Merk dir …“ im Feld „Frag den Coach“ speichert den eigenen Satz
   direkt als Notiz von heute (an eine vorhandene angehängt), mit Rückgängig; nichts geht dafür an die KI.
   Speicher (gehört über S zur Sicherungsdatei): S.si = {ok:{at, v:3} (Zustimmung; v2 seit dem Sprachassistenten ohne Feld, v3 seit F73: der vorgelesene Text enthält den Vornamen; ältere Zustimmungen fragen einmal neu), vor:0 (Vorlesen aus; fehlt = an),
   d (Tag), s (Sekunden Aufnahme an diesem Tag)}. Ältere Sicherungen ohne S.si laden ohne Zustimmung. */
const SI_V = 3, SI_TAG = 900, SI_MAX = 60, SI_STILLE = 1100, SI_WARTE = 8000, SI_MIN_MS = 600, SI_PEGEL = .02, SI_STIMME_MAX = 1000, SI_AUDIO_MAX = 2 * 1024 * 1024, SI_BYTE_MIN = 1000;
/* Symbol: Schallwelle aus fünf Balken (Sprachassistent), runde Enden; beim Aufnehmen bewegen sich die Balken (.siw1–5 in app.css) */
const SI_IC = [[4, 10, 14], [8, 7, 17], [12, 4, 20], [16, 7, 17], [20, 10, 14]].map((b, i) => `<path class="siw siw${i + 1}" stroke-linecap="round" stroke-width="2.2" d="M${b[0]} ${b[1]}V${b[2]}"/>`).join('');
/* Tastatur: „Lieber schreiben“ neben dem großen Sprachknopf */
const SI_IC_TAST = '<rect x="2.5" y="6.5" width="19" height="11" rx="1.5"/><path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1M6 13.5h1M16.5 13.5h1M9 14h6"/>';
const SI_IC_STOP = '<rect x="7" y="7" width="10" height="10" fill="currentColor" stroke="none"/>';
const SI_T = {
  nichts:'Ich habe nichts verstanden. Tippe noch einmal aufs Mikrofon und sprich etwas näher am Gerät.',
  erlaubnis:'Die App darf das Mikrofon nicht nutzen. Erlaube es in den Einstellungen deines Geräts bzw. Browsers. Auf dem iPhone fragt das System bei jedem Start der App neu.',
  mikro:'Das Mikrofon ließ sich nicht starten.',
  lang:'Die Aufnahme ist zu groß. Sprich bitte kürzer.',
  offline:'Du bist offline. Die Spracheingabe geht nur mit Internet.',
  leer:'Von der Aufnahme ist kein Ton angekommen. Tippe noch einmal aufs Mikrofon.',
  tag:'Für heute ist die Spracheingabe aufgebraucht. Morgen geht es wieder.',
  tipp:'Zum Übernehmen tippe bitte auf einen der Knöpfe.',
  ip:'Gerade zu viele Anfragen, versuch es in einer Stunde wieder.',
  budget:'Die Spracheingabe ist gerade nicht verfügbar. Versuch es später noch einmal.',
  team:'Der Pro-Code stimmt nicht. Du kannst ihn in den Einstellungen unter „Coach Caden“ ändern.',
  config:'Die Spracheingabe ist noch nicht eingerichtet.',
  netz:'Das hat gerade nicht geklappt. Versuch es später noch einmal.',
  fehler:'Das hat gerade nicht geklappt. Versuch es später noch einmal.'};
let siRec = null, siBusy = null, siMsg = null, siAsk = null, siLetzt = 0, siBef = null, siNzUndo = null, siPlaySrc = null, siPlayGen = 0;
/* F65 Sprachassistent (Wunsch „alles direkt per Sprache“): siSv = Gespräch über das große Wellen-Symbol ohne Textfeld und ohne
   Antworttext (Regeln S/T/G/N/W, Notizordner sprache-ohne-feld-regeln.md); siSpr = Antwort wird gerade vorgelesen */
let siSv = false, siSpr = 0, siSprTm = null, siSprT0 = 0, siSprLad = -1;

/* ---------- Speicher ---------- */
function siSt(){ const s = S.si; return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; }
const siOk = () => { const o = siSt().ok; return !!(o && typeof o === 'object' && o.v === SI_V && o.at > 0); };
const siVor = () => siSt().vor !== 0;
function siSet(k, v){ const s = {...siSt()}; if (v === undefined) delete s[k]; else s[k] = v; if (Object.keys(s).length) S.si = s; else delete S.si; }
const siHeute = () => { const s = siSt(); return s.d === iso(0) && isFinite(+s.s) ? Math.max(0, Math.min(SI_TAG, +s.s)) : 0; };
function siBuch(sek){ const h = siHeute(); siSet('d', iso(0)); siSet('s', Math.min(SI_TAG, Math.round(h + Math.max(0, +sek || 0)))); }
const siMinTxt = s => String(Math.min(15, Math.ceil(s / 60)));
const siHeuteTxt = () => `heute ${siMinTxt(siHeute())} von 15 Min.`;
const siUhr = ms => { const s = Math.max(0, Math.floor(ms / 1e3)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ---------- Voraussetzungen ---------- */
const siTech = () => { try { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); } catch (e) { elog(e); return false; } };
/* Mikrofon nur mit Pro-Code und Coach an, nie unter 16, nur auf Geräten mit Aufnahme */
const siAn = () => { try { return coKiOn() && !coDaU16() && siTech(); } catch (e) { elog(e); return false; } };
function siTyp(){ try { const T = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']; return T.find(t => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(t)) || ''; } catch (e) { elog(e); return ''; } }
const siK = (z, a) => String(z || '') + (a != null && a !== '' ? '-' + String(a).replace(/[^\w-]/g, '') : '');

/* ---------- Mikrofon-Knopf ---------- */
/* gross: das große Mikrofon auf der Coach-Karte (Heute) */
function siMikro(z, a, gross){
  try { if (!siAn()) return '';
    /* F65 Korrektur (Wunsch): „on“ erst, wenn die Aufnahme wirklich läuft (t0); davor „lad“ = Mikrofon startet, dezent ohne Leuchtrand */
    const k = siK(z, a), mein = !!siRec && siRec.k === k, on = mein && !!siRec.t0, lad = mein && !siRec.t0, bz = !!siBusy && siBusy.k === k, n = gross ? 56 : 20;
    const spr = !!gross && !mein && !bz && !!siSpr; /* Sprachassistent: Antwort wird vorgelesen, Antippen beendet nur das Vorlesen */
    /* Design: Tagesgrenze erreicht → gedämpft mit eigener Beschriftung (Antippen zeigt den Hinweis); der Name wechselt, daher kein aria-pressed */
    const voll = !mein && !bz && SI_TAG - siHeute() < 3;
    const lbl = spr ? 'Vorlesen beenden' : on ? 'Aufnahme beenden' : lad ? 'Mikrofon startet, antippen bricht ab' : bz ? 'Aufnahme wird umgeschrieben' : voll ? 'Spracheingabe für heute aufgebraucht' : gross ? 'Mit Caden sprechen' : 'Spracheingabe';
    return `<button type="button" class="simk${gross ? ' simk-g' : ''}${on ? ' on' : ''}${lad ? ' simk-lad' : ''}${spr ? ' simk-spr' : ''}${voll ? ' simk-voll' : ''}" id="si-${esc(k)}" style="min-width:44px;min-height:44px${gross ? ";width:76px;height:76px" : ""}" aria-label="${lbl}"${voll ? ` title="${lbl}"` : ''}${bz ? ' disabled' : ''} onclick="siTipp('${ja(z)}', '${ja(a == null ? '' : String(a))}')">${bz ? `<span class="spin" style="display:flex">${svgI('<path d="M12 3a9 9 0 1 0 9 9"/>', n)}</span>` : (on ? `<span class="si-wv" style="display:flex">${svgI(SI_IC, n)}</span><span class="si-st" style="display:none">${svgI(SI_IC_STOP, n)}</span>` : svgI(SI_IC, n))}</button>`;
  } catch (e) { elog(e); return ''; }
}
/* Antippen: läuft schon eine Aufnahme, beendet jedes Mikrofon sie (dasselbe Mikrofon startet dann keine neue) */
function siTipp(z, a){
  try {
    a = a === '' || a == null ? null : String(a);
    if (siRec) { siStop(); return; }
    if (siBusy) return;
    if (siSpr && z === 'heute') { siHush(); return render(); } /* Sprachassistent: erst nur das Vorlesen beenden */
    siHush();
    if (!siAn()) return;
    if (!siOk()) return siAskAuf(z, a);
    siStart(z, a);
  } catch (e) { elog(e); }
}
function siMeld(k, t, err){
  const m = {k, t, err:!!err}; siMsg = m; render();
  if (siSv && k === 'heute' && siVor()) { try { sqSpeak([t, trTxt(t)]); } catch (e) { elog(e); } } /* Sprachassistent: Hinweis auch hören (Gerätestimme) */
  if (!err) setTimeout(() => { if (siMsg === m) { siMsg = null; try { const el = document.getElementById('fx-sibar'); if (el) el.remove(); } catch (e) { elog(e); } } }, 6000);
}
const siSpuren = st => { try { if (st) st.getTracks().forEach(t => t.stop()); } catch (e) { elog(e); } };
function siSession(t){ try { if (navigator.audioSession) navigator.audioSession.type = t || 'auto'; } catch (e) { elog(e); } }
/* Aufnahme starten: getUserMedia läuft noch im Antippen (iOS), der Audio-Kontext wird für die spätere Antwortstimme freigegeben */
async function siStart(z, a){
  const k = siK(z, a), rest = SI_TAG - siHeute();
  if (z === 'heute') { siSv = siVor(); siStumm = false; } /* Sprachassistent nur mit Vorlesen (E2), Hinweise dann auch gesprochen */
  if (rest < 3) return siMeld(k, SI_T.tag, 1);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return siMeld(k, SI_T.offline, 1);
  /* F65 Korrektur (Latenz): das Mikrofon zuerst anfragen; Freigabe des Audio-Kontexts, Systemstimme und Neuzeichnen laufen,
     während das System das Mikrofon startet (vorher kam die Anfrage erst nach dem Neuzeichnen der ganzen App) */
  /* Reihenfolge (Korrektur): sqAudio setzt die Audio-Sitzung auf „ambient“ (folgt dem Stummschalter), darum zuerst den Kontext
     freigeben, dann „play-and-record“ setzen und das Mikrofon anfragen */
  try { const c = sqAudio(); if (c) { const b = c.createBuffer(1, 1, c.sampleRate), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } } catch (e) { elog(e); }
  siSession('play-and-record');
  siWarm(z);
  let gum;
  try { gum = navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true, autoGainControl:true, channelCount:1}}); } catch (e) { gum = Promise.reject(e); }
  try { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) { elog(e); }
  const tok = {k, z, a, t0:0, chunks:[], sprach:false, maxRms:0};
  siRec = tok; siMsg = null; render();
  let stream = null;
  try { stream = await gum; }
  catch (e) { if (siRec === tok) siRec = null; siSession(); return siMeld(k, e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? SI_T.erlaubnis : SI_T.mikro, 1); }
  if (siRec !== tok) { siSpuren(stream); siSession(); return; } /* inzwischen beendet */
  tok.stream = stream;
  /* Angehaltenen Audio-Kontext erst fortsetzen (höchstens 0,8 s), dann „hört zu“ zeigen: sonst fehlte der Satzanfang in Pegel und Ersatzaufnahme */
  if (sqAC && sqAC.state !== 'running' && typeof sqAC.resume === 'function') { try { await siFrist(sqAC.resume(), 800); } catch (e) { /* läuft ohne weiter, siWeiter versucht es erneut */ } if (siRec !== tok) { siAufraeumen(tok); return; } }
  const typ = siTyp(); let mr = null;
  try { mr = new MediaRecorder(stream, typ ? {mimeType:typ, audioBitsPerSecond:32000} : {audioBitsPerSecond:32000}); }
  catch (e) { try { mr = new MediaRecorder(stream); } catch (e2) { elog(e2); } }
  if (!mr) { siRec = null; siAufraeumen(tok); return siMeld(k, SI_T.mikro, 1); }
  tok.mr = mr; tok.max = Math.min(SI_MAX, rest) * 1e3;
  mr.ondataavailable = ev => { if (ev.data && ev.data.size) tok.chunks.push(ev.data); };
  mr.onstop = () => { siFertig(tok); };
  try { mr.start(250); } catch (e) { elog(e); siRec = null; siAufraeumen(tok); return siMeld(k, SI_T.mikro, 1); }
  tok.t0 = Date.now();
  /* Pegel für die Pause: über den vorhandenen Audio-Kontext (sqAC aus 42), ohne den Typ der Audio-Sitzung zurückzusetzen */
  try { const c = sqAC; if (c) { siWeiter(c); const src = c.createMediaStreamSource(stream), an = c.createAnalyser(); an.fftSize = 1024; src.connect(an); tok.src = src; tok.an = an; tok.pegel = true; tok.buf = new Float32Array(an.fftSize); tok.leise = Date.now(); siPcmAn(tok, c, src); } } catch (e) { elog(e); }
  tok.tm = setInterval(() => siTick(tok), 100);
  render();
}
/* Nach der Mikrofon-Frage hält iOS den Audio-Kontext gern an: fortsetzen, sonst fehlen Pegel (Pause) und Ersatzaufnahme */
const siWeiter = c => { try { if (c && c.state !== 'running' && typeof c.resume === 'function') Promise.resolve(c.resume()).catch(() => {}); } catch (e) { elog(e); } };
function siTick(tok){
  if (siRec !== tok) return;
  if (tok.an && sqAC && sqAC.state !== 'running') { tok.luecke = true; siWeiter(sqAC); } /* Lücke: „keine Sprache“ ist dann nicht sicher */
  const t = Date.now() - tok.t0;
  if (tok.an) { try { tok.an.getFloatTimeDomainData(tok.buf); let q = 0; for (let i = 0; i < tok.buf.length; i++) q += tok.buf[i] * tok.buf[i]; const rms = Math.sqrt(q / tok.buf.length);
    if (rms > tok.maxRms) tok.maxRms = rms;
    if (rms > SI_PEGEL) { tok.sprach = true; tok.leise = Date.now(); }
    if (tok.sprach && Date.now() - tok.leise > SI_STILLE) return siStop();
    /* ohne Sprache nach SI_WARTE beenden; liefert der Pegel gar nichts (Kontext angehalten), entscheidet nur Tippen bzw. die Höchstdauer */
    if (!tok.sprach && tok.maxRms > 0 && t > SI_WARTE) return siStop(); } catch (e) { elog(e); tok.an = null; } }
  if (t >= tok.max) return siStop();
  const el = document.getElementById('si-zeit'); if (el) el.textContent = siUhr(t);
}
function siStop(){
  const tok = siRec; if (!tok) return; siRec = null; clearInterval(tok.tm); tok.dauer = tok.t0 ? Date.now() - tok.t0 : 0;
  try { if (tok.mr && tok.mr.state !== 'inactive') tok.mr.stop(); else siFertig(tok); } catch (e) { elog(e); siFertig(tok); }
  render();
}
/* Korrektur „erste Frage schlägt fehl“ (23.12.2026): Auf dem iPhone kam von der ersten Aufnahme nach dem Öffnen am Server so gut wie
   nichts an (Protokoll: 400 input = unter 200 Byte). Darum läuft über den Audio-Kontext des Pegels eine Ersatzaufnahme mit
   (16 kHz, mono, nur im Arbeitsspeicher, höchstens 60 s). Gesendet wird sie nur, wenn die Aufnahme des Rekorders unbrauchbar ist. */
function siPcmAn(tok, c, src){
  try { if (typeof c.createScriptProcessor !== 'function' || !(c.sampleRate > 0)) return;
    const n = c.createScriptProcessor(4096, 1, 1), q = c.sampleRate / 16000; tok.pcm = []; tok.pn = n;
    n.onaudioprocess = ev => { if (siRec !== tok || !tok.pcm) return; const x = ev.inputBuffer.getChannelData(0), y = new Int16Array(Math.floor(x.length / q));
      for (let i = 0; i < y.length; i++) { const v = Math.floor(i * q), b = Math.min(x.length, Math.max(v + 1, Math.floor((i + 1) * q))); let s = 0; for (let k = v; k < b; k++) s += x[k];
        y[i] = Math.round(Math.max(-1, Math.min(1, s / (b - v))) * 32767); }
      tok.pcm.push(y); };
    src.connect(n); n.connect(c.destination); /* ohne Ziel läuft der Knoten nicht; er gibt nur Stille aus */
  } catch (e) { elog(e); tok.pcm = null; }
}
/* Ersatzaufnahme als WAV; null, wenn sie zu kurz (unter 0,4 s), ganz still oder unvollständig ist (über 0,7 s kürzer als die
   Aufnahme): ein halber Satz geht nie hinaus, ihm könnte das „nicht“ fehlen */
function siWav(tok, ms){
  const L = tok.pcm || []; tok.pcm = null; const n = Math.min(SI_MAX * 16000, L.reduce((s, y) => s + y.length, 0));
  if (n < 6400 || n / 16 < (ms || 0) - 700 || !L.some(y => y.some(v => v !== 0))) return null;
  const u = new Uint8Array(44 + 2 * n), d = new DataView(u.buffer), t = (o, s) => { for (let i = 0; i < s.length; i++) u[o + i] = s.charCodeAt(i); };
  t(0, 'RIFF'); d.setUint32(4, 36 + 2 * n, true); t(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, 16000, true); d.setUint32(28, 32000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); t(36, 'data'); d.setUint32(40, 2 * n, true);
  let o = 0; for (const y of L) for (let i = 0; i < y.length && o < n; i++, o++) d.setInt16(44 + 2 * o, y[i], true);
  return u;
}
function siAufraeumen(tok){ try { if (tok.pn) { tok.pn.onaudioprocess = null; tok.pn.disconnect(); } } catch (e) { elog(e); } tok.pn = null; try { if (tok.src) tok.src.disconnect(); } catch (e) { elog(e); } tok.src = null; tok.an = null; siSpuren(tok.stream); tok.stream = null; siSession(); }
/* Kurze Störung (Netz weg, Server oder Anbieter gerade nicht erreichbar): einmal wiederholen, aber nur, wenn sie schnell kam.
   Abgelehnte Anfragen (Code, Grenzen, Budget, Eingabe) und Zeitüberschreitungen werden nie wiederholt. */
const siGrund = j => j && typeof j.grund === 'string' ? j.grund : '';
const siWieder = (s, j, t0) => Date.now() - t0 < 12e3 && !(typeof navigator !== 'undefined' && navigator.onLine === false)
  && (s === 0 || s === 500 || s === 504 || (s === 502 && ['', 'netz', 'stt-server', 'ki-server'].includes(siGrund(j))));
const siPause = () => new Promise(r => setTimeout(r, 400));
/* Fehler mit Stelle, Grund und Dauer ins Fehlerprotokoll (nur auf diesem Gerät, ohne Satz oder Aufnahme) */
function siProt(wo, s, j, t0, zus){ if (s === 200) return; const g = siGrund(j) || (j && typeof j.error === 'string' ? j.error : ''); elog(`${wo}: ${s || 'keine Verbindung'}${g ? ' ' + g.slice(0, 24) : ''}, nach ${Math.round((Date.now() - t0) / 1e3)} s${zus ? ', ' + zus : ''}`, 'Anfrage'); }
/* Aufnahme fertig: Spuren stoppen, an den Vermittler, Text ins Feld. Die Aufnahme bleibt nur in dieser Funktion im Speicher. */
async function siFertig(tok){
  if (tok.fertig) return; tok.fertig = true;
  siAufraeumen(tok);
  const k = tok.k, ms = tok.dauer || 0;
  if (!tok.mr) return render();
  const typ = String(tok.mr.mimeType || siTyp() || 'audio/webm').split(';')[0];
  let blob = new Blob(tok.chunks, {type:typ}); tok.chunks = [];
  const wav = siWav(tok, ms);
  if (ms < SI_MIN_MS || (tok.pegel && tok.maxRms > 0 && !tok.sprach && !tok.luecke)) return siMeld(k, SI_T.nichts);
  if (blob.size > SI_AUDIO_MAX) return siMeld(k, SI_T.lang, 1);
  const dev = copuDev(true); if (!dev) return siMeld(k, SI_T.fehler, 1);
  siBusy = {k}; render();
  /* Als Bytes aus dem Arbeitsspeicher senden, nicht als Blob: Safari kann einen Blob mit leerem Inhalt verschicken */
  let roh = null; try { roh = new Uint8Array(await siFrist(blob.arrayBuffer(), 3e3)); } catch (e) { elog(e, 'Aufnahme'); }
  const nR = roh ? roh.length : 0, gut = nR >= SI_BYTE_MIN, Q = [];
  if (gut || (!wav && nR)) Q.push({typ, b:roh}); if (wav) Q.push({typ:'audio/wav', b:wav});
  if (!gut) elog(`Umschrift: Rekorder lieferte nur ${nR} von ${blob.size} Byte in ${Math.round(ms / 1e3)} s${wav ? ', Ersatzaufnahme gesendet' : ''}`, 'Anfrage');
  blob = null; roh = null;
  if (!Q.length) { siBusy = null; return siMeld(k, SI_T.leer, 1); }
  /* Zustimmung inzwischen widerrufen: nichts (mehr) senden und nichts übernehmen */
  const ende = () => { if (siOk()) return false; siBusy = null; render(); return true; };
  if (ende()) return;
  let q = Q[0], s = 0, j = null;
  const ruf = async () => { s = 0; j = null; try { const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = setTimeout(() => { try { if (ctl) ctl.abort(); } catch (e) { elog(e); } }, 30e3);
    try { const r = await fetch('/api/sprache/text', {method:'POST', headers:{'content-type':q.typ, 'x-coach-team':coKiTeam(), 'x-coach-geraet':dev.id, 'x-sprache-sprache':lang() === 'en' ? 'en' : 'de', 'x-sprache-dauer':String(Math.round(ms))}, body:q.b, signal:ctl ? ctl.signal : undefined});
      s = r.status; try { j = await r.json(); } catch (e) { j = null; } }
    finally { clearTimeout(tm); }
  } catch (e) { s = 0; } };
  const t0 = Date.now(), zus = () => `${q.b.length} Byte ${q.typ.replace('audio/', '')}`; await ruf(); if (siWieder(s, j, t0)) { await siPause(); if (ende()) return; await ruf(); }
  if (ende()) return;
  siProt('Umschrift', s, j, t0, zus());
  /* Aufnahme nicht angekommen oder für den Dienst nicht lesbar: einmal mit der Ersatzaufnahme, die Person muss nicht neu sprechen */
  if (Q[1] && (s === 400 || s === 415 || (s === 502 && ['http', 'format'].includes(siGrund(j))))) { q = Q[1]; const t1 = Date.now(); await ruf(); siProt('Umschrift Ersatz', s, j, t1, zus()); if (ende()) return; }
  siBusy = null;
  if (s === 200 && j && typeof j.text === 'string') {
    siBuch(Math.max(ms / 1e3, isFinite(+j.sek) ? +j.sek : 0)); try { save(); } catch (e) { elog(e); }
    const t = j.text.replace(/\s+/g, ' ').trim();
    if (!t) return siMeld(k, SI_T.nichts);
    return siEin(tok.z, tok.a, t);
  }
  const e = j && typeof j.error === 'string' ? j.error : '';
  /* 429 „rate“: nur Hinweis, der eigene Zähler bleibt (der Server zählt nach UTC-Tag, die App nach dem Tag im Gerät).
     413 „size“: zu lange Aufnahme, verworfen; die vom Server gebuchten Sekunden zählen auch hier */
  if (s === 413 && j && isFinite(+j.sek) && +j.sek > 0) { siBuch(+j.sek); try { save(); } catch (er) { elog(er); } }
  try { coKiErr(e ? 'si-' + e : 'si-http-' + s); } catch (er) { elog(er); }
  siMeld(k, s === 0 ? SI_T.netz : e === 'rate' ? SI_T.tag : e === 'rate-ip' ? SI_T.ip : e === 'budget' ? SI_T.budget : e === 'team' ? SI_T.team : e === 'config' ? SI_T.config : e === 'size' || s === 413 ? SI_T.lang : s === 400 ? SI_T.leer : SI_T.fehler, 1);
}
/* Erkannten Text in das Feld des Mikrofons setzen (an vorhandenen Text angehängt). Nichts wird gesendet oder ausgeführt (A1). */
function siFokus(id){ setTimeout(() => { try { const el = document.getElementById(id); if (el && !el.disabled) { if (el.tagName === 'TEXTAREA') siWachs(el); el.focus({preventScroll:false}); const n = (el.value || '').length; if (typeof el.setSelectionRange === 'function') el.setSelectionRange(n, n); } } catch (e) { elog(e); } }, 0); }
/* Design: nach einer Spracheingabe ist das Feld ein mitwachsendes Textfeld (2–4 Zeilen), damit die Umschrift ganz prüfbar ist.
   Getippt bleibt es das einzeilige Feld. Enter sendet wie bisher, Umschalt+Enter macht eine neue Zeile. */
function siWachs(el){
  try { if (!el) return; el.style.height = 'auto'; const cs = getComputedStyle(el), lh = parseFloat(cs.lineHeight) || 22, rand = el.offsetHeight - el.clientHeight;
    const max = Math.round(lh * 4 + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) + rand), h = el.scrollHeight + rand;
    el.style.height = Math.max(44, Math.min(h, max)) + 'px'; el.style.overflowY = h > max ? 'auto' : 'hidden'; } catch (e) { elog(e); }
}
const siZeilen = t => Math.max(2, Math.min(4, Math.ceil(String(t || '').length / 24)));
/* Textfeld nach Spracheingabe: gleiche id und Handler wie das einzeilige Feld (oin: oninput, sende: Ausdruck bei Enter) */
const siTa = (id, cls, max, val, oin, sende, extra) => `<textarea id="${id}" class="inp sita ${cls}" rows="${siZeilen(val)}" maxlength="${max}" autocomplete="off" ${extra || ''} oninput="${oin};siWachs(this)" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();${sende}}">${esc(val || '')}</textarea>`;
function siEin(z, a, t){
  const dazu = (alt, max) => { alt = String(alt || '').trim(); return (alt ? alt + ' ' + t : t).slice(0, max); };
  try {
    if (z === 'cowu' || z === 'cownf' || z === 'heute') {
      if (!coWuOn()) return render();
      try { if (coMinAn()) { S.coach.min = 0; save(); } } catch (e) { elog(e); } /* F60: minimierte Karte öffnen, sonst fehlt das Feld */
      coWuFdTag();
      const nf = z === 'cownf' || (z === 'heute' && coWuNfKann(coWuSt));
      if (coWuSt.busy || coWuSt.st === 'sendet') return render();
      /* Sprachassistent: über das große Symbol und mit Vorlesen geht der Satz ohne Feld direkt durch dieselbe Kette wie Senden (S1);
         erfundene Umschriften (S2) und Abbruchwörter (N2) gehen nirgends hin. Ohne Vorlesen wie bisher ins Feld (E2). */
      if (z === 'heute' && siVor()) {
        siSv = true;
        /* Fachabnahme (G1, G2, G5): Gesundheitswörter gehen vor allem anderen in die Kette (coWuSend → Gesundheitskasten),
           auch mit „Stopp, …“ oder „Ja, aber …“ davor */
        let ges = false; try { ges = !!coWuGesund(t, false) || siKopfSchwach(t); } catch (e) { elog(e); }
        if (!ges) {
          /* T2: ein gesprochenes Ja oder Nein bestätigt nie etwas, übernommen wird nur per Tipp */
          if (['vorschlag', 'rueckfrage'].includes(coWuSt.st) && /^(ja|jo|yes|yep|okay|ok|nein|no|nö)(?![a-zäöüß])/i.test(t.trim())) return siMeld('heute', SI_T.tipp);
          if (siHallu(t)) return siMeld('heute', SI_T.nichts);
          if (siAbbruch(t)) return siMeld('heute', 'Gut, ich lasse alles, wie es ist.');
        }
        const tx = t.slice(0, CO_WU_TXT);
        if (nf && coWuNfKann(coWuSt)) { coWuSt = {...coWuSt, txt:tx, si:1, nfErr:'', open:true}; return coWuSend(1); }
        coWuSt = {st:'leer', txt:tx, si:1, open:true}; return coWuSend();
      }
      siSv = false;
      if (nf && coWuNfKann(coWuSt)) { coWuSt = {...coWuSt, txt:dazu(coWuSt.txt, CO_WU_TXT), si:1, nfErr:'', open:true}; render(); return siFokus('coWuNf'); }
      coWuSt = {st:'leer', txt:dazu(coWuSt.st === 'leer' ? coWuSt.txt : '', CO_WU_TXT), si:1, open:true}; render(); return siFokus('coWuIn');
    }
    if (z === 'lbnz' && a) { coDaNzSpeichern(a, dazu(coDaNz(a), CO_DA_NZ_MAX)); return siFokus('lbNz'); }
    if (z === 'lbfq') { lbfQ = t.replace(/[.!?…]+$/, '').slice(0, 60); render(); return siFokus('lbf-q'); }
    if (z === 'feel' && a != null) { siBef = {i:+a, txt:t.slice(0, 300), res:null}; render(); return siFokus('siBefIn'); }
  } catch (e) { elog(e); }
  render();
}

/* ---------- Leiste unten: Aufnahme, Umschrift, Hinweise ---------- */
/* Leuchtender App-Rand (wie ein Sprachassistent): solange zugehört bzw. umgeschrieben wird, liegt ein farbiger, sich drehender
   Verlauf um den ganzen Bildschirm. Eigene Ebene über allem, nimmt keine Tipps an; bei weniger Bewegung steht er still (app.css). */
function siGlowSet(){
  /* F65 Korrektur (Wunsch): der Rand leuchtet erst, wenn die Aufnahme läuft (t0), nicht schon beim Starten des Mikrofons */
  try { const z = siRec && siRec.t0 ? 'hoert' : siBusy || (siSv && (coWuSt.st === 'sendet' || !!coWuSt.busy)) ? 'denkt' : siSv && siSpr ? 'spricht' : '';
    let el = document.getElementById('si-glow');
    if (!z) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'si-glow'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="si-ring"></div><div class="si-schein"></div>'; document.body.appendChild(el); }
    el.className = 'si-glow si-glow-' + z;
  } catch (e) { elog(e); }
}
function siLeiste(){
  try { siGlowSet();
    /* F65 (Wunsch): keine sichtbare Leiste beim Zuhören und Umschreiben, das zeigen die schwingende Welle und der leuchtende Rand.
       Für Screenreader bleibt eine unsichtbare Statuszeile. Beenden: Welle erneut antippen oder nach 1,5 s Pause. */
    if (siRec) return `<div class="sr-only" role="status" id="fx-sibar">${siRec.t0 ? 'Ich höre zu …' : 'Mikrofon startet …'}</div>`;
    if (siBusy) return `<div class="sr-only" role="status" id="fx-sibar">Wird umgeschrieben …</div>`;
    if (siSv && (coWuSt.st === 'sendet' || coWuSt.busy)) return `<div class="sr-only" role="status" id="fx-sibar">Ich denke kurz nach …</div>`;
    if (siMsg) return `<div class="wp-undo ubar sibar" role="${siMsg.err ? 'alert' : 'status'}" id="fx-sibar"><span class="min-w-0 flex-1 ubar-t">${esc(siMsg.t)}</span><button class="ubar-x" aria-label="Hinweis schließen" onclick="siMsg=null;render()">${icX()}</button></div>`;
  } catch (e) { elog(e); }
  return '';
}

/* ---------- Sprachassistent ohne Feld (F65 Wunsch) ---------- */
/* Vorlesen läuft: Welle und Rand „spricht“, bis weder Stimme noch Systemstimme zu hören ist (mindestens 1,5 s, höchstens 2 Min.) */
function siSprAn(){ siSpr = 1; siSprT0 = Date.now(); clearInterval(siSprTm); siSprTm = setInterval(siSprPruef, 300); siSprZeig(); }
function siSprPruef(){ let an = !!siPlaySrc || (siSprLad === siPlayGen && Date.now() - siSprT0 < 25e3); try { an = an || !!(window.speechSynthesis && speechSynthesis.speaking); } catch (e) { elog(e); }
  const t = Date.now() - siSprT0; if ((an || t < 1500) && t < 120e3) return; siSprAus(); siSprZeig(); }
/* Schneller (Wunsch „Antwort träge“): Während gesprochen wird, die Server-Funktionen für Umschrift, Coach und Stimme aufwecken
   (Kaltstart). Leere GET-Anfrage ohne Daten und Kopfzeilen, der Server lehnt sie sofort ab (405), nichts wird gezählt oder gesendet. */
let siWarmT = 0;
function siWarm(z){ try { if (!siOk() || typeof fetch !== 'function' || Date.now() - siWarmT < 60e3) return; siWarmT = Date.now();
  const u = ['/api/sprache/text']; if (z === 'heute' && coKiOn()) u.push('/api/coach-wunsch');
  u.forEach(x => { try { fetch(x, {method:'GET', cache:'no-store', credentials:'omit'}).catch(() => {}); } catch (e) { elog(e); } }); } catch (e) { elog(e); } }
const siFrist = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('Frist')), ms))]);
/* E2 a: keine Stimme verfügbar – im Sprachassistenten die Antwort ausnahmsweise als Text zeigen */
let siStumm = false;
function siSvStumm(){ if (!siSv) return; siStumm = true; render(); }
function siSprAus(){ clearInterval(siSprTm); siSprTm = null; siSpr = 0; }
function siSprZeig(){ try { if (document.getElementById('si-heute')) render(); else siGlowSet(); } catch (e) { elog(e); } }
/* S2: Whisper erfindet bei Stille gern Abspann-Sätze; solche Umschriften und reine Füllwörter gelten als „nicht verstanden“ */
const SI_HALLU = ['untertitel', 'vielen dank fürs zuschauen', 'vielen dank für ihre aufmerksamkeit', 'danke fürs zuschauen', 'bis zum nächsten mal', 'thanks for watching', 'thank you for watching', 'subtitles by', 'copyright', 'swr 20', 'amara.org'];
function siHallu(t){ const x = String(t || '').toLowerCase().replace(/[.!?…,]+/g, ' ').replace(/\s+/g, ' ').trim();
  return x.replace(/[^a-zäöüß0-9]/g, '').length < 3 || SI_HALLU.some(h => x.includes(h)) || /^(äh+m?|ähm|hm+|mhm|ok(ay)?|ja|nein|danke|danke schön|vielen dank|thank you|thanks|yes|no)$/.test(x); }
/* N2: Abbruchwörter führen zu nichts */
const siAbbruch = t => /^(stopp?|stop|halt|abbrechen|vergiss es|nein,? lass (es|das|mal)|nein,? danke|doch nicht|nevermind|never mind|cancel|forget it)(?![a-zäöüß])/i.test(String(t || '').trim());
/* Ansicht ohne Feld: großes Symbol und Tastatur, darunter nur, was getippt werden muss (W): Karte mit Vorher/Nachher, Knöpfe der
   Rückfrage, Gesundheitskasten mit festem Text (G2), Fehler. Reine Antworten stehen nicht da (nur Verweis-Knöpfe).
   Für Screenreader liest #coWuLive die Antwort (coWuNachSend). */
function siSvUi(st, body, puU){
  const mk = siMikro('heute', null, true), busy = st.st === 'sendet' || !!st.busy;
  /* Knöpfe in einer mittigen Zeile, Verweise ohne Satz (der wird vorgelesen) */
  const fnK = id => id ? coFnUi(id, '').replace('class="mt-3" id="fx-cofn"', 'id="fx-cofn"') : '';
  const zeile = x => x ? `<div class="mt-3 sizeile">${x}</div>` : ''; /* Wunsch: kein „Nochmal anhören“; erneut fragen geht über die Welle */
  let b = '';
  if (busy) b = '';
  else if (st.nfErr) b = `<p class="mt-2 text-center text-sm" role="status" style="color:var(--coWarn)">${esc(st.nfErr === 'offline' ? CO_WU_OFF : CO_WU_ERR[st.nfErr] || CO_WU_ERR.fehler)}</p>${st.st === 'vorschlag' ? body : ''}`;
  else if (siStumm && ['antwort', 'keine', 'rueckfrage'].includes(st.st) && st.res) b = body; /* E2 a: ohne Stimme als Text */
  else if (st.st === 'antwort' && st.res) { const r = st.res; b = zeile(`${r.quelle === 'fitOhne' ? coWuB('coFsEin()', 'Einschalten', true) : ''}${fnK(r.fn)}`); if (r.cw) { const z = cwUiOben(r) + coW5MehrUi(r) + cwUiUnten(r); if (z) b = coWuBox(z) + b; } } /* F74: Hinweise, Umrechnung, langer Teil und Quellen bleiben sichtbar, vorgelesen wird nur der Kern */
  else if (st.st === 'keine' && st.res) b = `${st.res.gegen ? coWuBox(coWuVor(st.res.gegen, true)) : ''}${zeile(fnK(st.res.fn))}`;
  else if (st.st === 'rueckfrage' && st.res) b = `<div class="mt-3 flex flex-wrap justify-center gap-2" id="fx-cowurf">${(st.res.wahl || []).map((w, k) => coWuB(`coWuWahl(${k})`, `<span data-noi18n>${esc(w.lbl)}</span>`, k === 0)).join('')}${coWuB('coWuDrop()', 'Nichts ändern', false)}</div>`;
  else if (st.st === 'funktion') b = zeile(fnK(st.fn));
  else if (st.st !== 'leer') b = body;
  /* Tastatur im Fluss rechts neben der Welle (Design: absolut in der Kartenecke verdeckten sie Knöpfe und Hinweise) */
  const kb = `<button id="coWuBtn" class="sischreib sischreib-f" style="min-width:44px;min-height:44px" aria-label="Lieber schreiben" title="Lieber schreiben" aria-expanded="false" onclick="coWuAuf()">${svgI(SI_IC_TAST, 22)}</button>`;
  return `<div class="mt-3" id="fx-cowu" style="border-top:1px solid var(--line);padding-top:8px">${puU}<div class="sigross-w">${mk}${kb}</div>${b}</div>`;
}

/* ---------- Zustimmung (einmalig, Art. 9) ---------- */
/* Einwilligung öffnen: Fokus in den Dialog; danach zurück auf das Mikrofon bzw. den Knopf in den Einstellungen (Design 4) */
function siAskAuf(z, a){ siAsk = {z:z || '', a:a == null ? null : a}; render(); setTimeout(() => { try { const el = document.getElementById('siAskBox'); if (el) el.focus(); } catch (e) { elog(e); } }, 0); }
function siAskZurueck(a){ setTimeout(() => { try { const el = document.getElementById(a && a.z ? 'si-' + siK(a.z, a.a) : 'siVorT') || document.getElementById('siEinB'); if (el) el.focus({preventScroll:true}); } catch (e) { elog(e); } }, 0); }
function siJa(){ siSet('ok', {at:Date.now(), v:SI_V}); try { save(); } catch (e) { elog(e); } const a = siAsk; siAsk = null; if (a && a.z) siStart(a.z, a.a); else render(); siAskZurueck(a); }
function siNein(){ const a = siAsk; siAsk = null; render(); siAskZurueck(a); }
function siWeg(){ if (siRec) { const t = siRec; siRec = null; clearInterval(t.tm); t.fertig = true; try { if (t.mr && t.mr.state !== 'inactive') t.mr.stop(); } catch (e) { elog(e); } siAufraeumen(t); }
  siHush(); siSet('ok', undefined); siBef = null; try { save(); } catch (e) { elog(e); } render(); }
function siVorSet(v){ siSet('vor', v ? undefined : 0); if (!v) { siHush(); siSv = false; } try { save(); } catch (e) { elog(e); } render(); }
function siModal(){
  try {
    if (!siAsk) return '';
    if (!siAn()) { siAsk = null; return ''; }
    const p = t => `<p class="mt-2 text-sm">${t}</p>`;
    return `<div class="exov" onclick="if(event.target===this)siNein()" onkeydown="if(event.key==='Escape')siNein()"><div class="exbox" id="siAskBox" role="dialog" aria-modal="true" aria-labelledby="siAskH" tabindex="-1" style="max-width:460px;outline:none">
      <p class="eyebrow mb-2">Spracheingabe</p><h3 id="siAskH" class="hd text-2xl font-semibold">Sprechen statt tippen?</h3>
      ${p('Tippe aufs Mikrofon und sprich. Bei einer kurzen Pause hört die App auf, nach höchstens 1 Minute, zusammen höchstens 15 Minuten am Tag. Ist „Antworten vorlesen“ an, geht über das große Wellen-Symbol auf Heute dein Satz direkt an den Coach, und du hörst die Antwort. Änderungen am Plan übernimmst du nur mit einem Tipp. An den anderen Mikrofonen steht der erkannte Text im Feld, du kannst ihn korrigieren und sendest ihn selbst.')}
      ${p('Dafür geht die Aufnahme über den Vermittler dieser App (Netlify, USA) an Groq (USA), das sie in Text umschreibt. Der Vermittler speichert sie nicht, und Groq ist so eingerichtet, dass es Aufnahme und Text nicht aufbewahrt. In der App bleibt nur der Text.')}
      ${p('Was du sagst, kann Gesundheitsangaben enthalten, etwa wenn du von Schmerzen erzählst. Sie gehen dann mit der Aufnahme an Groq. An den Coach schickt die App sie weiterhin nicht.')}
      ${p('Fragst du per Sprache, liest eine KI-Stimme die Antwort des Coachs vor. Dafür geht der Text der Antwort an Google Cloud (Verarbeitung in der EU), auch dein Vorname, wenn du ihn eingetragen hast. Das kannst du abschalten.')}
      <p class="mt-2 text-xs" style="color:var(--mute)">Rechtsgrundlage ist deine ausdrückliche Einwilligung (Art. 6 Abs. 1 lit. a in Verbindung mit Art. 9 Abs. 2 lit. a DSGVO). Du widerrufst sie jederzeit unter Einstellungen → Coach Caden → Spracheingabe. Auf dem iPhone fragt das System bei jedem Start der App neu, ob sie das Mikrofon nutzen darf.</p>
      <div class="mt-4 grid gap-2"><button class="btn w-full" style="min-height:44px" onclick="siJa()">${siAsk.z ? 'Zustimmen und aufnehmen' : 'Zustimmen'}</button><button class="ghost w-full" style="min-height:44px" onclick="siNein()">Nicht jetzt</button></div>
      ${RL_LEGAL_ON ? `<p class="mt-3 text-center text-sm"><button class="underline" style="background:none;border:0;color:var(--mute);min-height:44px" onclick="siAsk=null;lglOpen('ds')">Datenschutzerklärung lesen</button></p>` : ''}</div></div>`;
  } catch (e) { elog(e); return ''; }
}
/* Abschnitt in der Pro-Karte (Einstellungen → Persönlicher Coach): Status, Tageszähler, Vorlesen, Widerruf */
function siBlock(){
  try {
    const x = s => `<p class="mt-1 text-xs" style="color:var(--mute)">${s}</p>`, u16 = coDaU16(), tech = siTech();
    let inner;
    if (u16) inner = `<p class="mt-1 text-sm">Die Spracheingabe gibt es ab 16 Jahren.</p>`;
    else if (!tech) inner = `<p class="mt-1 text-sm">Dieses Gerät bzw. dieser Browser kann keine Aufnahmen machen.</p>`;
    else if (siOk()) inner = `<p class="mt-1 text-sm">Eingeschaltet. Heute ${siMinTxt(siHeute())} von 15 Min. genutzt.</p>
      <label class="mt-2 flex items-center gap-3 text-sm font-semibold" style="min-height:44px"><input id="siVorT" type="checkbox" style="width:22px;height:22px" ${siVor() ? 'checked' : ''} onchange="siVorSet(this.checked)"> Antworten vorlesen</label>
      ${x('Fragst du per Sprache, liest eine KI-Stimme von Google die Antwort des Coachs vor und spricht dich mit deinem Vornamen an, wenn du ihn eingetragen hast. Ohne Internet oder bei einer Störung spricht die Stimme deines Geräts.')}
      <button class="ghost mt-2 !w-auto !px-3 text-sm" style="min-height:44px" onclick="siWeg()">Zustimmung widerrufen</button>`;
    else inner = `<p class="mt-1 text-sm">Sprich statt zu tippen: Das Mikrofon steht bei „Frag Caden“, im Befinden, bei der Notiz und in der Suche im Logbuch.</p><button id="siEinB" class="btn mt-2 !w-auto !px-3 text-sm" style="min-height:44px" onclick="siAskAuf('', null)">Spracheingabe einschalten</button>`;
    return `<div class="mt-3" id="fx-si" style="border-top:1px solid var(--line);padding-top:12px"><p class="flex items-center gap-2 font-semibold"><span aria-hidden="true" style="color:var(--coach);display:flex">${svgI(SI_IC, 18)}</span><span>Spracheingabe</span></p>${inner}${!u16 && tech ? x('Auf dem iPhone fragt das System bei jedem Start der App neu, ob sie das Mikrofon nutzen darf.') : ''}</div>`;
  } catch (e) { elog(e); return ''; }
}
DYK_AT.si = ['set-coach', 'fx-si', ['#siVorT', '#siEinB']];

/* ---------- Vorlesen ---------- */
function siHush(){ siSprAus(); siPlayGen++; const s = siPlaySrc; siPlaySrc = null; try { if (s) s.stop(); } catch (e) { elog(e); } try { if (window.speechSynthesis && typeof speechSynthesis.cancel === 'function') speechSynthesis.cancel(); } catch (e) { elog(e); } }
async function siSprich(t, nurSys){
  t = String(t || '').replace(/\s+/g, ' ').trim().slice(0, SI_STIMME_MAX); if (!t) return;
  siHush(); const gen = siPlayGen, en = lang() === 'en'; siSprAn();
  /* Systemstimme: Sitzung „playback“ (auch bei Stummschalter hörbar, die Person hat eben selbst gefragt); ohne jede Stimme im
     Sprachassistenten die Antwort als Text zeigen (Fachregel E2 a) */
  const sys = () => { if (gen !== siPlayGen) return; siSprLad = -1; if (!sqCanSpeak()) { siSvStumm(); return; } siSession('playback'); try { sqSpeak([t, t]); } catch (e) { elog(e); } siSession('playback'); };
  siSprLad = gen; /* Abruf und Dekodieren der Stimme zählen als „spricht“ (siSprPruef) */
  if (nurSys) return sys(); /* G3: feste Gesundheitstexte nur mit der Gerätestimme, nichts davon geht an den Stimmen-Dienst */
  if (!siOk() || !coKiOn() || (typeof navigator !== 'undefined' && navigator.onLine === false)) return sys();
  const dev = copuDev(true); if (!dev) return sys();
  try {
    let ab = null; const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = setTimeout(() => { try { if (ctl) ctl.abort(); } catch (e) { elog(e); } }, 20e3);
    try { const r = await fetch('/api/sprache/stimme', {method:'POST', headers:{'content-type':'application/json', 'x-coach-team':coKiTeam(), 'x-coach-geraet':dev.id}, body:JSON.stringify({text:t, sprache:en ? 'en' : 'de'}), signal:ctl ? ctl.signal : undefined});
      if (r.ok) ab = await r.arrayBuffer(); else { let j = null; try { j = await r.json(); } catch (e) { j = null; } try { coKiErr('si-st-' + ((j && typeof j.error === 'string' && j.error) || r.status)); } catch (e) { elog(e); } } }
    finally { clearTimeout(tm); }
    if (gen !== siPlayGen) return;
    if (!ab || !ab.byteLength) return sys();
    const b = await siFrist(vcDecode(ab), 8e3); if (gen !== siPlayGen) return;
    const c = sqAudio(); if (!c) return sys();
    siSession('playback'); /* Antwort auch hörbar, wenn der Stummschalter an ist: Die Person hat eben selbst gefragt */
    /* Ohne frischen Tipp kann iOS den Kontext angehalten lassen: kurz fortsetzen, sonst die Systemstimme */
    if (c.state !== 'running') { try { await siFrist(c.resume(), 1500); } catch (e) { elog(e); } }
    if (gen !== siPlayGen) return; if (c.state !== 'running') return sys();
    const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.onended = () => { if (siPlaySrc === s) siPlaySrc = null; }; siPlaySrc = s; s.start(0);
    /* Sicherung: endet die Wiedergabe ohne onended (unterbrochener Kontext), hängt „spricht“ nicht */
    setTimeout(() => { if (siPlaySrc === s) siPlaySrc = null; }, Math.round(((b && b.duration) || 30) * 1e3) + 2e3);
  } catch (e) { elog(e, 'Stimme'); sys(); }
  finally { if (siSprLad === gen) siSprLad = -1; }
}
/* Nach einer Frage per Sprache (coWuNachSend): Antwort vorlesen, wenn eingeschaltet. Gilt genau einmal je Senden. */
const siFrisch = () => { const t = siLetzt; siLetzt = 0; return t > 0 && Date.now() - t < (siSv ? 90e3 : 45e3); }; /* gilt nur für die eben gesendete Frage */
function siNachAntwort(t, nurSys){ if (!siFrisch()) return; if (siSv && coWuSt.st === 'vorschlag' && t) t += ' ' + trTxt('Noch ist nichts geändert. Tipp auf die Karte, wenn du es so willst.'); /* T3 */
  if (siVor() && t) siSprich(t, nurSys); }
/* Gesundheitskasten nach einer Frage per Sprache: nur dessen fester Text, bei Warnzeichen also nur der Warntext (B13) */
function siNachGesund(){
  const f = siFrisch();
  setTimeout(() => { try { const t = [...document.querySelectorAll('#fx-cowu [data-sige]')].map(el => el.textContent.trim()).filter(Boolean).join(' '); if (!t) return;
    /* Sprachassistent (Design): Warntext auch für Screenreader (#coWuLive), Fokus auf den ersten Knopf des Kastens */
    if (siSv) { try { coWuSag(t); const b = document.querySelector('#fx-cowu .btn'); if (b) b.focus({preventScroll:true}); } catch (e) { elog(e); } }
    if (f && siVor()) siSprich(t, true); } catch (e) { elog(e); } }, 0);
}
/* ---------- Gesundheitskasten: Sätze für Spracheingabe (A3) und Warnzeichen (B1, B6) ---------- */
const SI_112 = 'Bei starken oder anhaltenden Brustschmerzen, schwerer Atemnot oder Bewusstlosigkeit: Notruf 112.';
/* B6 (Fachabnahme F65): eigener Satz und eigene Notruf-Zeile bei einer Kopfverletzung */
const SI_KOPF_T = 'Nach einem Sturz auf den Kopf fahr erst wieder, wenn es ärztlich abgeklärt ist, auch wenn es dir gut geht.';
const SI_112_KOPF = 'Bei Bewusstlosigkeit, Krampfanfall, wiederholtem Erbrechen, stärker werdenden Kopfschmerzen oder Verwirrtheit: Notruf 112.';
/* B6: Eindeutige Wörter (CO_WU_KOPF_W/RX in 48g) gelten überall. Schwache Wörter (Helm, auf/mit dem Kopf, knocked out) lösen nur in
   eigenen Sätzen der Person aus (Frag den Coach, Befinden) und nur zusammen mit einem Sturz; sonst Fehlalarme in Notizen und KI-Texten. */
const SI_KOPF_SCHWACH = ['=helm', 'helmet', 'auf den kopf', 'aufs kopf', 'mit dem kopf', 'knocked out', 'on my head', 'on the head', 'with my head'];
const SI_KOPF_STURZ = ['sturz', 'stuerz', 'gefallen', 'aufgeschlagen', 'kaputt', 'crash', '=fell', 'fall off', 'came off'];
const siWortIn = (n, L) => L.some(w0 => { const ganz = w0[0] === '=', w = coWuNorm(ganz ? w0.slice(1) : w0).trim(); return ganz ? n.includes(' ' + w + ' ') : n.includes(w); });
const siKopfSchwach = t => { const n = coWuNorm(t); return siWortIn(n, SI_KOPF_SCHWACH) && siWortIn(n, SI_KOPF_STURZ); };
const siKopf = t => { const n = coWuNorm(t); return siWortIn(n, CO_WU_KOPF_W) || CO_WU_KOPF_RX.some(r => r.test(n)) || siKopfSchwach(t); };
/* A3: Bei Sprache ging die Aufnahme schon an den Umschrift-Dienst, also nur „nicht an den Coach“ */
const siA3 = t => String(t || '').replace('Dein Satz wurde nicht gesendet.', 'Dein Satz ging nicht an den Coach.').replace('und dein Satz wurde nicht gesendet.', 'und dein Satz ging nicht an den Coach.');
/* Zusätze im Kasten: Notruf (B1), Kopf (B6), gespeicherte Notiz (Notiz und Gesundheitswort in einem Satz) */
function siGesZusatz(st){
  try {
    const z = [];
    if (st.g === 'warn') { if (st.kopf) z.push(`<p class="mt-2 text-sm font-semibold" data-sige>${esc(SI_KOPF_T)}</p>`); z.push(`<p class="mt-2 text-sm font-semibold" data-sige>${esc(st.kopf ? SI_112_KOPF : SI_112)}</p>`); }
    if (st.nz) z.push(`<p class="mt-2 text-sm">Deine Notiz für heute ist gespeichert.</p>`);
    return z.join('');
  } catch (e) { elog(e); return ''; }
}
const siGesKnopf = st => st && st.nz && siNzUndo ? coWuB('siNzZurueck()', 'Notiz zurücknehmen', false) : '';

/* ---------- Neue Coach-Aktion: Notiz speichern ---------- */
const SI_NZ_RE = [/^\s*(?:bitte\s+)?(?:notiz(?:\s+speichern)?|neue\s+notiz|notier(?:e)?(?:\s+(?:mir|bitte))*|schreib(?:e)?\s+(?:mir\s+)?(?:bitte\s+)?auf|merk\s+dir)\s*[:,.\-–]?\s+(.+)$/i,
  /^\s*(?:please\s+)?(?:(?:save|add|make|take)\s+a\s+note|note(?:\s+down)?|write\s+down)\s*[:,.\-–]?\s+(.+)$/i];
function siNzErk(t){
  const s = String(t || '').replace(/\s+/g, ' ');
  for (const r of SI_NZ_RE) { const m = r.exec(s); if (m) { const x = m[1].trim(); /* der eigene Satz ohne das Auslösewort */ if (x.length >= 2) return (x.charAt(0).toUpperCase() + x.slice(1)).slice(0, CO_DA_NZ_MAX); } }
  return null;
}
/* Speichert den eigenen Satz als Notiz von heute (an eine vorhandene angehängt); Rückgängig stellt den Stand davor her */
function siNzSpeichern(x){
  const d = iso(0), alt = coDaNz(d), neu = (alt ? alt + ' ' + x : x).slice(0, CO_DA_NZ_MAX);
  if (!coDaNzSet(d, neu)) return '';
  siNzUndo = {d, alt}; try { track('notiz-gespeichert'); } catch (e) { elog(e); }
  return coDaNz(d);
}
function siNzZurueck(){
  const u = siNzUndo; siNzUndo = null; if (u) coDaNzSet(u.d, u.alt);
  coWuSt = {st:'notiz', weg:1, txt:'', open:true}; render(); try { coWuNachSend(); } catch (e) { elog(e); }
}
function siNzUi(st){
  if (st.weg) return `<p class="mt-2 text-sm" role="status" style="color:var(--ok)">Notiz zurückgenommen.</p>`;
  return coWuBox(`<p class="text-sm font-semibold" role="status">Notiz für heute gespeichert</p><p class="mt-1 text-sm" data-noi18n>${lang() === 'en' ? `“${esc(st.nz || '')}”` : `„${esc(st.nz || '')}“`}</p>${coWuP('Du findest sie im Logbuch beim heutigen Tag. An den Coach ging dafür nichts.', 'color:var(--mute)')}
    <div class="mt-3 flex flex-wrap gap-2">${siNzUndo ? coWuB('siNzZurueck()', 'Rückgängig', false) : ''}${coWuB('coWuDrop(1)', 'Neue Frage', false)}</div>`);
}

/* ---------- FTP und Gewicht (Entscheidung E2 a, Fachregeln Z1–Z5) ----------
   Ein Satz wie „Meine FTP ist jetzt 254 Watt“ oder „Ich wiege 71,5 Kilo“ ändert nie selbst etwas: Die App zeigt Vorher → Nachher als
   Ziffer mit Einheit und öffnet auf Tipp „FTP und Gewicht“ mit vorausgefülltem Wert; gespeichert wird dort über wfSave (Grenzen,
   Schnappschuss, Rückgängig). FTP: Sprung über 10 % mit Hinweis, über 20 % ohne Vorausfüllen (Z3). Gewicht: kein Kommentar, unter 18
   nicht vorausgefüllt, über 3 kg Abstand „Stimmt die Zahl?“ (Z4). Fragen (Satz mit „?“) bleiben Fragen an den Coach. Nichts gesendet.
   Fachabnahme/Code-Prüfung 4: Ziele und Wünsche (will, soll, möchte, Ziel, bringen, bis, want, goal, target) gehen an den Coach;
   „FTP-Test“ bzw. „FTP-Check“ ist kein Wert; nur ganze Zahlen 50–600 nach „FTP“ (Jahreszahlen und Datumsteile zählen nicht);
   bei „von … auf …“ gilt die letzte Zahl. */
const SI_WF_ZIEL = / (?:will|willst|wollen|soll|sollte|sollen|moechte|moechten|ziel\w*|\w+ziel|bringen|bis|want|wants|wanna|goal|target|aim|aiming|hope|plan to|would like) /;
/* F74: Fragewort oder Hilfe-Verb ohne Fragezeichen („ich wiege 72 kg wie viel Eiweiß brauche ich“) ist eine Frage an den Coach */
const SI_WF_FRAGE = / (?:wie viel|wieviel|wie viele|wie oft|wie|was|welche\w*|warum|wann|brauch\w*|darf|kann|how|what|which|why|when|should|can|need) /;
function siWfErk(t){
  const s = String(t || '').replace(/\s+/g, ' ').trim(); if (!s || /\?\s*$/.test(s)) return null;
  if (SI_WF_ZIEL.test(coWuNorm(s)) || SI_WF_FRAGE.test(coWuNorm(s))) return null;
  const z = v => { const n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
  const o = {};
  if (!/\bftp[\s-]*(?:test|check)|\bftptest/i.test(s)) {
    const m = /\bftp\b([^?]{0,45})/i.exec(s);
    if (m) { const zahlen = [...m[1].matchAll(/(?<![\d.,])(\d{2,3})(?!\d|[.,]\d)(?!\s*(?:kg|kilo|%|prozent|percent|min|km|tag|tage|woche|week|day|\.\s*\d))/gi)].map(x => +x[1]).filter(v => v >= 50 && v <= 600);
      if (zahlen.length) o.ftp = /\b(?:von|from)\b/i.test(m[1]) && /\b(?:auf|to)\b/i.test(m[1]) ? zahlen[zahlen.length - 1] : zahlen[0]; }
  }
  const k = /\b(?:ich wiege|wiege ich|gewicht|i weigh|weight)\b[^0-9?]{0,25}?(?<!\d)(\d{2,3}(?:[.,]\d)?)(?!\d)\s*(?:kg\b|kilo)/i.exec(s) || /\b(?:ich wiege|wiege ich|i weigh)\b[^0-9?]{0,25}?(?<!\d)(\d{2,3}(?:[.,]\d)?)(?!\d)/i.exec(s);
  if (k) o.kg = Math.round(z(k[1]) * 10) / 10;
  return o.ftp || o.kg ? o : null;
}
function siWfPruef(o){
  const c = wfCur(), r = {ftp:null, kg:null, hin:[], alt:{ftp:Math.round(c.ftp || 0), kg:Math.round((c.kg || 0) * 10) / 10}};
  if (o.ftp) { const ok = o.ftp >= 50 && o.ftp <= 600, d = c.ftp > 0 ? Math.abs(o.ftp - c.ftp) / c.ftp : 0;
    if (!ok) r.hin.push('Die FTP muss zwischen 50 und 600 W liegen. Stimmt die Zahl?');
    else if (d > .2) r.hin.push('Ungewöhnlich großer Sprung. Stimmt die Zahl? Sicherer ist ein Fitness-Check. Ich fülle deshalb nichts aus.');
    else { r.ftp = o.ftp; if (d > .1) r.hin.push('Ungewöhnlich großer Sprung. Stimmt die Zahl? Sicherer ist ein Fitness-Check.'); } }
  if (o.kg) { const ok = o.kg >= 30 && o.kg <= 200;
    if (!ok) r.hin.push('Das Gewicht muss zwischen 30 und 200 kg liegen. Stimmt die Zahl?');
    else if (!coTpJung()) { r.kg = o.kg; if (c.kg > 0 && Math.abs(o.kg - c.kg) > 3) r.hin.push('Stimmt die Zahl beim Gewicht?'); }
    else r.jung = 1; /* unter 18: nicht vorausgefüllt, ohne Kommentar zur Zahl */ }
  r.o = o; return r;
}
function siWfUi(st){
  const r = st.wf || {}, o = r.o || {}, a = r.alt || {}, z = [];
  const kgT = v => String(v).replace('.', lang() === 'en' ? '.' : ',');
  if (o.ftp) z.push(`FTP ${a.ftp ? a.ftp + ' W → ' : ''}${o.ftp} W`);
  if (o.kg) z.push(`${lang() === 'en' ? 'Weight' : 'Gewicht'} ${a.kg ? kgT(a.kg) + ' kg → ' : ''}${kgT(o.kg)} kg`);
  const voll = r.ftp || r.kg;
  return coWuBox(`<p class="text-sm font-semibold">FTP und Gewicht ändern?</p><ul class="mt-1 list-disc pl-5 text-sm" data-noi18n>${z.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    ${r.hin.map(h => `<p class="mt-2 flex gap-2 text-sm">${ic('warn', 18, 'margin-top:2px;color:var(--coWarn)')}<span>${esc(h)}</span></p>`).join('')}
    ${coWuP(voll ? 'Ich öffne „Gewicht und FTP“ mit dem Wert. Gespeichert wird erst, wenn du dort auf „Speichern“ tippst.' : r.jung && !o.ftp ? 'Ich öffne „Gewicht und FTP“.' : 'Ich öffne „Gewicht und FTP“. Trag den Wert dort selbst ein.', 'color:var(--mute)')}${r.jung ? coWuP('Trag dein Gewicht dort selbst ein.', 'color:var(--mute)') : ''}
    <div class="mt-3 flex flex-wrap gap-2">${coWuB('siWfAuf()', 'Zu Gewicht und FTP', true)}${coWuB('coWuDrop()', 'Schließen', false)}</div>`, r.hin.length > 0);
}
function siWfAuf(){
  const r = (coWuSt && coWuSt.wf) || {}; coWuSt = {st:'leer', txt:'', open:false};
  try { navGo('more'); } catch (e) { elog(e); }
  dykSet('settings', 'wf');
  setTimeout(() => { try { const f = document.getElementById('wfFtp'), k = document.getElementById('wfKg');
    if (r.ftp && f) f.value = String(r.ftp); if (r.kg && k) k.value = String(r.kg).replace('.', ',');
    try { wfLive(); } catch (e) { elog(e); } const g = r.ftp ? f : r.kg ? k : null; if (g) g.focus({preventScroll:true}); } catch (e) { elog(e); } }, 160);
}

/* ---------- Befinden per Sprache (nur heute, A6; E1 b, B8–B12) ---------- */
/* Fachabnahme 8: „kaputt“ und „am Ende“ nur mit „ich bin“ (SI_PLATT_RX), sonst zu breit („Kette kaputt“, „am Ende der Woche“) */
const SI_PLATT = ['platt', 'erschoepft', 'ausgelaugt', 'total fertig', 'voellig fertig', 'beine wie blei', 'bleischwer', 'schwere beine',
  'exhausted', 'wiped out', 'knackered', 'shattered', 'dead legs', 'heavy legs', 'drained', 'wrecked'];
const SI_SCHLAF = ['schlecht geschlafen', 'wenig geschlafen', 'kaum geschlafen', 'nicht geschlafen', 'kurz geschlafen', 'wenig schlaf', 'kaum schlaf', 'stunden schlaf', 'schlaflos', 'kurze nacht',
  'slept badly', 'slept poorly', 'bad sleep', 'poor sleep', 'little sleep', 'hardly slept', 'barely slept', "didn't sleep", 'didnt sleep', 'hours of sleep', 'not much sleep', 'short night'];
const SI_STRESS = ['stress', 'langer tag', 'anstrengender tag', 'viel arbeit', 'hektisch', 'long day', 'busy day', 'hectic'];
const SI_PLATT_RX = / (?:ich bin|bin ich|i am|i'm)(?: [a-z]+){0,2} (?:kaputt|am ende) /;
/* Tester-Befund: Verneinung bis drei Wörter davor („nicht schlecht geschlafen“, „kein Stress“, „gar nicht platt“) setzt nichts;
   „aber“ bzw. „but“ beendet die Verneinung („nicht schlecht, aber müde“) */
const SI_NEIN = ['nicht', 'kein', 'keine', 'keinen', 'keiner', 'nie', 'niemals', 'not', 'no', 'never', "don't", 'dont', "isn't", "wasn't", "haven't"];
const SI_NEIN_STOP = ['aber', 'doch', 'jedoch', 'sondern', 'but', 'though', 'however'];
function siTrifft(n, w){
  let i = n.indexOf(w);
  while (i >= 0) {
    let vor = n.slice(0, i).trim().split(' ').filter(Boolean); const st = Math.max(...SI_NEIN_STOP.map(x => vor.lastIndexOf(x)));
    if (st >= 0) vor = vor.slice(st + 1);
    if (!vor.slice(-3).some(x => SI_NEIN.includes(x))) return true; /* eine nicht verneinte Fundstelle reicht */
    i = n.indexOf(w, i + 1);
  }
  return false;
}
const SI_MUEDE = ['muede', 'schlapp', ' k o ', ' ko ', 'nicht fit', 'keine energie', 'energielos', 'tired', 'sleepy', 'fatigued', 'no energy', 'low energy'];
/* Ergebnis: {g, kopf} (Gesundheitsgruppe: nur Knöpfe), {lv, why} (müde/platt) oder null (nicht erkannt) */
function siBefErk(t){
  const n = coWuNorm(t), hat = L => L.some(w => siTrifft(n, w.startsWith(' ') ? w : coWuNorm(w).trim()));
  let g = coWuGesund(t); if ((!g || g.g !== 'warn') && siKopfSchwach(t)) g = {g:'warn', w:'kopf'}; /* B6: eigener Satz mit Sturz */
  /* gestern/vorgestern (nicht „seit gestern“): kein Eintrag für heute anbieten */
  const frueher = / (?:gestern|vorgestern|yesterday)/.test(n) && !/ (?:seit|since) (?:gestern|vorgestern|yesterday)/.test(n);
  if (g && g.g !== 'sonst') return {g:g.g, kopf:g.g === 'warn' && siKopf(t), ...(frueher ? {frueher:1} : {})};
  /* B10: „Ruhepuls erhöht“ ohne weiteres Gesundheitswort → „Richtig platt“ anbieten; sonst kein Rat (B7) */
  if (g) return / ruhepuls/.test(n) && /(hoch|hoeher|erhoeht|high|raised|elevated)/.test(n) && !coWuGesund(n.replace(/ruhepuls\w*/g, ' ')) ? {lv:'heavy'} : {g:'sonst'};
  if (hat(SI_PLATT) || SI_PLATT_RX.test(n)) return {lv:'heavy'};
  if (hat(SI_SCHLAF)) return {lv:'tired', why:'sleep'};
  if (hat(SI_STRESS)) return {lv:'tired', why:'stress'};
  if (hat(SI_MUEDE)) return {lv:'tired'};
  return null;
}
function siBefGo(i){
  const b = siBef; if (!b || b.i !== i) return;
  try { const el = document.getElementById('siBefIn'); if (el) b.txt = el.value; } catch (e) { elog(e); }
  const t = String(b.txt || '').trim(); if (!t) { siBef = null; return render(); }
  const r = siBefErk(t);
  /* müde mit Ursache Schlaf oder Stress: direkt, mit „Anpassung zurücknehmen“ (B8, B9); sonst die vorhandene Ursachenfrage (ein Tipp) */
  if (r && r.lv === 'tired' && r.why) { siBef = null; feelMsg = null; return feelDayWhy(i, 'tired', r.why); }
  if (r && r.lv) { siBef = null; feelMsg = null; return feelAskWhy(i, r.lv); }
  siBef = {...b, txt:t, res:r || {g:'nix'}}; render();
  if (r && r.g === 'warn' && siVor()) { setTimeout(() => { try { const x = [...document.querySelectorAll('#fx-sibef [data-sige]')].map(el => el.textContent.trim()).join(' '); if (x) siSprich(x, true); } catch (e) { elog(e); } }, 0); } /* B13, G3: nur Gerätestimme */
}
function siBefSetze(i, lv){ siBef = null; feelMsg = null; feelDay(i, lv); }
function siBefWarn(){ siBef = null; coWuWarnRuhe(); }
function siBefRes(i, r){
  const B = (fn, l, main) => `<button class="${main ? 'btn' : 'ghost'} !w-auto !px-3 text-sm" style="min-height:44px" onclick="${fn}">${l}</button>`;
  const box = (txt, kn, warn) => `<div class="mt-2 p-3" role="status" style="background:var(--tint);border:1px solid ${warn ? 'var(--coWarnLine)' : 'var(--line)'}">${txt}${kn ? `<div class="mt-3 flex flex-wrap gap-2">${kn}</div>` : ''}</div>`;
  const wp = (t, a) => `<p class="flex gap-2 text-sm">${ic('warn', 18, 'margin-top:2px;color:var(--coWarn)')}<span${a ? ' data-sige' : ''}>${esc(t)}</span></p>`;
  if (r.g === 'warn') return box(wp(HLTH_T[2], 1) + (r.kopf ? `<p class="mt-2 text-sm font-semibold" data-sige>${esc(SI_KOPF_T)}</p>` : '') + `<p class="mt-2 text-sm font-semibold" data-sige>${esc(r.kopf ? SI_112_KOPF : SI_112)}</p>`, B('siBefWarn()', 'Heute Ruhetag', true), true);
  /* Code-Prüfung 7: Satz über gestern oder vorgestern („gestern krank“): nur Hinweis, kein Eintrag für heute anbieten */
  if (r.frueher && (r.g === 'schmerz' || r.g === 'infekt')) return box(wp('Das klingt nach einem früheren Tag. Hier trägst du nur ein, wie es dir heute geht. Geht es dir heute noch so, wähle unten die passende Stufe.'), '', true);
  if (r.g === 'schmerz') return box(wp('Das klingt nach Schmerzen oder einer Verletzung. Stimmt das, trag es mit einem Tipp ein.'), B(`siBefSetze(${ja(i)}, 'inj')`, 'Schmerzen oder verletzt eintragen', true), true);
  if (r.g === 'infekt') return box(wp('Das klingt nach einem Infekt. Bei Fieber oder Beschwerden unterhalb des Halses: „Krank“. Nur Schnupfen oder Halskratzen ohne Fieber: „Leicht erkältet“.'), B(`siBefSetze(${ja(i)}, 'sick')`, 'Krank eintragen', true) + B(`siBefSetze(${ja(i)}, 'neck')`, 'Leicht erkältet eintragen', false), true);
  if (r.g === 'sonst') return box(wp('Zu Medikamenten, Arztbesuchen und anderen Gesundheitsthemen gibt die App keinen Rat. Am Plan ändert sich nichts.'), '', true);
  return box(`<p class="text-sm">Das habe ich nicht sicher erkannt. Wähle unten, wie es dir geht.</p>`, '');
}
/* Im Befinden (feelBox, 22): Mikrofon und, nach der Aufnahme, das korrigierbare Feld mit „Übernehmen“ */
function siBefUi(i){
  try { if (i !== todayIdx() || !siAn()) return '';
    const b = siBef && siBef.i === i ? siBef : null;
    /* Design 9: Hilfetext nur vor dem Ergebnis */
    const hilfe = b ? (b.res ? '' : 'Prüf den Text und tippe auf „Übernehmen“.') : 'Oder sag einfach, wie es dir geht.';
    const kopf = `<div class="mt-2 flex items-center gap-2">${siMikro('feel', String(i))}${hilfe ? `<span class="min-w-0 flex-1 text-sm" style="color:var(--mute)">${hilfe}</span>` : ''}</div>`;
    if (!b) return kopf;
    /* Design 2: mitwachsendes Textfeld (2–4 Zeilen), „Übernehmen“ darunter */
    return `<div id="fx-sibef">${kopf}<div class="mt-2">${siTa('siBefIn', 'w-full', 300, b.txt, 'if(siBef)siBef.txt=this.value', `siBefGo(${ja(i)})`, 'aria-label="Was du gesagt hast"')}<button class="btn mt-2 !w-auto !px-3 text-sm" style="min-height:44px" onclick="siBefGo(${ja(i)})">Übernehmen</button></div>${b.res ? siBefRes(i, b.res) : ''}</div>`;
  } catch (e) { elog(e); return ''; }
}

/* ---------- Hinweis „Wusstest du schon?“ und Neuigkeiten: zum großen Mikrofon auf der Coach-Karte ---------- */
function siDyk(){
  if (!coWuOn() || !siAn()) return dykSet('settings', coKiOn() ? 'si' : 'coki');
  try { if (coMinAn()) { S.coach.min = 0; save(); } } catch (e) { elog(e); }
  coWuFdTag(); if (!coWuNfKann(coWuSt)) coWuSt = {st:'leer', txt:'', open:false};
  navGo(null);
  dykFocus('fx-cowu', ['#si-heute', '#si-cowu', '#coWuBtn']);
}
DYK_FN.siDyk = () => siDyk();
WN_IC.si = SI_IC;
