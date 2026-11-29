/* ---------- Teil 18d: Morgen-Push des Coachs (App-Seite) ----------
   Nur nach ausdrücklichem Einschalten in Einstellungen → Persönlicher Coach. Dann gehen an /api/push (Netlify):
   Push-Adresse dieses Geräts, Wunschstunde, Zeitzone, Sprache und bis zu 7 kurze Sätze zum Plan (copuTeasers).
   Kein Name, kein Befinden, keine weiteren Trainingsdaten. Ohne Coach oder ohne Push geht wie bisher nichts raus.
   Speicher: S.coach.push = {on, stunde} und S.coach.team (Team-Code) gehören zur Sicherung. Gerätegebunden und nicht
   in der Sicherung: die zufällige Geräte-Kennung und der Stand der letzten Aktualisierung (COPU_K). Eine Sicherung auf
   einem anderen Gerät schaltet die Push dort deshalb nicht ein, sie muss dort neu eingeschaltet werden.
   Aktualisiert wird beim Start und nach jeder Planänderung (PU-7: über render, nach 1,5 s gebündelt; feelDay, easyDay,
   mvDo, addRecW, reentGo, Rückgängig und Import rufen alle render auf), sonst höchstens alle 6 Std. Klappt das Senden
   nicht, holt der nächste Anlass es nach. Sätze und Grenzen: claude/coach-ki-regeln.md §3 und §4. */
const COPU_K = 'relentless.coach.push';
/* Feste Push-Sätze nach claude/coach-ki-regeln.md §3 (nie KI-Text). {dauer}: unter 120 Min. „{m} Minuten“ (auf 5),
   ab 120 Min. „{h} Stunden“ (auf 0,5, DE mit Komma). Varianten reihum nach Datum, dadurch nie dieselbe an zwei Folgetagen.
   leer = Fallback und neutraler Satz (PU-2: wortgleich, auch auf dem Server in lib/push.mjs). */
const COPU_TXT = {
  de:{leer:'Guten Morgen, dein Bericht wartet.', min:'{0} Minuten', std:'{0} Stunden',
    rest:['Heute ist Ruhetag. Dein Bericht wartet.', 'Heute steht nichts im Plan. Dein Bericht wartet.', 'Ruhetag heute. Mehr dazu in deinem Bericht.'],
    easy:['Heute {dauer} locker. Dein Bericht wartet.', 'Heute steht eine lockere Runde an, {dauer}.', 'Heute Grundlage, {dauer} ruhig rollen.'],
    long:['Laut Plan heute die lange Runde, {dauer}. Dein Bericht wartet.', 'Heute ist die lange Ausfahrt geplant, {dauer}.', 'Lange Runde laut Plan, {dauer}. Ruhig einteilen.'],
    hard:['Laut Plan heute Intervalle, {dauer}. Dein Bericht wartet.', 'Heute ist eine intensive Einheit geplant, {dauer}.', 'Intervalle laut Plan, {dauer}. Erst in den Bericht schauen.'],
    str:['Heute steht Krafttraining im Plan. Dein Bericht wartet.', 'Heute Kraft statt Rad. Mehr dazu in deinem Bericht.'],
    mob:['Heute steht Mobilität im Plan.'], stab:['Heute steht Stabilität im Plan.'],
    race:['Heute ist dein Event. Viel Freude unterwegs.', 'Heute ist es so weit. Dein Bericht hat die letzten Hinweise.', 'Event-Tag. Ruhig starten und genießen.'],
    recw:['Erholungswoche: heute {dauer} entspannt.', 'Diese Woche steht Erholung im Plan. Dein Bericht wartet.', 'Erholungswoche, heute {dauer} laut Plan.'],
    test:['Laut Plan heute Fitness-Check. Dein Bericht wartet.', 'Heute ist der Fitness-Check geplant. Erst in den Bericht schauen.', 'Fitness-Check laut Plan. Gleichmäßig einteilen.'],
    other:['Heute stehen {dauer} im Plan. Dein Bericht wartet.', 'Dein Plan für heute steht. Mehr dazu in deinem Bericht.']},
  en:{leer:'Good morning, your report is ready.', min:'{0} minutes', std:'{0} hours',
    rest:['Rest day today. Your report is ready.', 'Nothing on the plan today. Your report is ready.', 'Rest day. More in your report.'],
    easy:['Today: {dauer} easy. Your report is ready.', 'An easy ride is on the plan today, {dauer}.', 'Base ride today, {dauer} at an easy pace.'],
    long:['Long ride on the plan today, {dauer}. Your report is ready.', 'The long ride is planned for today, {dauer}.', 'Long ride planned, {dauer}. Pace it calmly.'],
    hard:['Intervals on the plan today, {dauer}. Your report is ready.', 'A harder session is planned today, {dauer}.', 'Intervals planned, {dauer}. Check your report first.'],
    str:['Strength training is on the plan today. Your report is ready.', 'Strength instead of the bike today. More in your report.'],
    mob:['Mobility is on the plan today.'], stab:['Stability is on the plan today.'],
    race:['Event day today. Enjoy the ride.', 'Today is the day. Your report has the final tips.', 'Event day. Start calmly and enjoy it.'],
    recw:['Recovery week: {dauer} relaxed today.', 'Recovery is on the plan this week. Your report is ready.', 'Recovery week, {dauer} on the plan today.'],
    test:['Fitness check on the plan today. Your report is ready.', 'Your fitness check is planned today. Check your report first.', 'Fitness check planned. Pace it evenly.'],
    other:['{dauer} on the plan today. Your report is ready.', "Today's plan is set. More in your report."]}
};
const COPU_IC = '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>';
let copuMsg = '', copuGut = false, copuBusy = false, copuTm = null, copuPre = null;

/* ---------- Sätze für die nächsten 7 Tage (coach-ki-regeln.md §3, §4 PU-1 bis PU-9) ---------- */
function copuDauer(m, T, L){
  const v = Math.round(m / 5) * 5;
  if (v < 120) return T.min.replace('{0}', v);
  const h = Math.round(v / 30) / 2; return T.std.replace('{0}', L === 'en' ? String(h) : String(h).replace('.', ','));
}
/* Art eines Tages, erste zutreffende: Event, Check, kein Rad (Kraft, Mobilität/Stabilität, Ruhetag), hart, Erholungswoche, lang, locker, unbekannt */
function copuArt(x, kr, recw){
  if (!x) return 'other';
  if (x.t === 'race' || /^Eventtag/.test(x.n || '')) return 'race';
  if (x.t === 'test') return 'test';
  if (x.t === 'rest' || !(x.m > 0)) return kr || 'rest';
  if (HARD.includes(x.t)) return 'hard';
  if (recw) return 'recw';
  if (x.t === 'long' || x.m >= 150) return 'long';
  if (x.t === 'rec' || x.t === 'base' || /^Aktivierung/.test(x.n || '')) return 'easy';
  return 'other';
}
function copuSatz(art, x, datum, T, L){
  const V = T[art] || T.other, n = Math.floor(Date.parse(datum + 'T12:00:00Z') / 864e5) || 0;
  const tpl = V[((n % V.length) + V.length) % V.length];
  return tpl.includes('{dauer}') ? (x && x.m > 0 ? tpl.replace('{dauer}', copuDauer(x.m, T, L)) : T.leer) : tpl;
}
/* PU-9: Satz muss nach dem Einsetzen genau einer aus der Liste sein */
function copuOk(text, L){
  const T = COPU_TXT[L === 'en' ? 'en' : 'de'], rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const d = L === 'en' ? '(?:\\d{1,3} minutes|\\d+(?:\\.5)? hours)' : '(?:\\d{1,3} Minuten|\\d+(?:,5)? Stunden)';
  if (text === T.leer) return true;
  return Object.keys(T).some(k => Array.isArray(T[k]) && T[k].some(t => new RegExp('^' + rx(t).replace(rx('{dauer}'), d) + '$').test(text)));
}
/* Tage der laufenden und der nächsten Woche: Einheit, Kraft/Mobilität, Erholungswoche, gesperrt */
function copuWoche(p, w, plan){
  const sw = typeof strWeek !== 'undefined' ? strWeek : null; let sm = {}, mb = {};
  try { sm = strOf(p, w, plan) || {}; mb = mobOf(p, w, plan, sm) || {}; } catch (e) { elog(e); }
  try { if (sw !== null) strWeek = sw; } catch (e) { elog(e); }
  let recw = false; try { const P = phases(p).find(q => w >= q.from && w <= q.to) || {}; recw = !!((p.recW || []).includes(w) || recWk(p, w) || P.rec); } catch (e) { elog(e); }
  return {plan, recw, kr:i => sm[i] ? 'str' : mb[i] ? (mb[i].n === 'Mobilität' ? 'mob' : 'stab') : ''};
}
/* Während der Einrichtung (S.step !== 0): null. Dann wird nichts gesendet, damit die auf dem Server
   gespeicherten Sätze nicht mit einer leeren Liste überschrieben werden. */
function copuTeasers(){
  const p = S.p; if (S.step !== 0) return null; if (!p || !S.plan) return []; /* ohne Plan leere Liste: der Server schickt dann den neutralen Satz statt alter Plansätze */
  const L = lang(), T = COPU_TXT[L], t0 = todayIdx(), out = [];
  /* PU-1, PU-3: ruhiger Modus (R0 krank/erkältet/verletzt, R1 Pause, R2 Überlastung) → alle 7 Tage der neutrale Satz */
  let ruhig = false;
  try { const i = coIll(); ruhig = !!(i.lv || i.inj); } catch (e) { elog(e); }
  try { if (!ruhig && hasStarted(p)) { const r = coRule(coPack()); ruhig = !!(r && /^R[012]/.test(r.id)); } } catch (e) { elog(e); }
  let last = S.wk; try { const ph = phases(p); if (ph.length) last = ph[ph.length - 1].to; } catch (e) { elog(e); }
  const wxOk = !!(S.wxData && Date.now() - S.wxData.at <= 3 * 36e5), W0 = copuWoche(p, S.wk, S.plan);
  let W1 = null;
  for (let k = 0; k < 7; k++) {
    const i = t0 + k, datum = iso(k);
    try {
      /* PU-8: vor Planstart, nach Planende, Urlaub, gesperrt → keine Push an diesem Tag */
      if (!hasStarted(p) || (p.startDate && datum < p.startDate)) { out.push({datum, aus:true}); continue; }
      let W = W0, j = i;
      if (i >= 7) { if (S.wk + 1 > last) { out.push({datum, aus:true}); continue; } if (!W1) W1 = copuWoche(p, S.wk + 1, genWeek(p, S.wk + 1) || []); W = W1; j = i - 7; }
      const x = W.plan[j] || null;
      if (vacOn(p, datum) || (j === i && S.blocked && S.blocked[i])) { out.push({datum, aus:true}); continue; }
      let text;
      if (ruhig || (x && ['sick', 'neck', 'inj'].includes(x.feel))) text = T.leer;
      else {
        const art = copuArt(x, W.kr(j), W.recw);
        /* PU-4: frische Vorhersage mit Gewitter oder Böen ab 60 km/h an einem Tag draußen → neutraler Satz */
        let r3 = false; if (x && x.m > 0 && x.t !== 'rest' && wxOk && !/indoor/.test(x.vk || '') && !/Rolle/.test(x.n || '')) { try { const w = wxDay(datum, j, x); r3 = !!(w && w.src === 'api' && ((w.gust != null && w.gust >= 60) || w.storm === true)); } catch (e) { elog(e); } }
        text = r3 ? T.leer : copuSatz(art, x, datum, T, L);
      }
      out.push({datum, text:copuOk(text, L) ? text : T.leer});
    } catch (e) { elog(e); out.push({datum, text:T.leer}); }
  }
  return out;
}

/* ---------- Gerät, Unterstützung, Server ---------- */
const copuB64u = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function copuKey(s){ const t = String(s).replace(/-/g, '+').replace(/_/g, '/'), bin = atob(t + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(bin, c => c.charCodeAt(0)); }
function copuDev(make){
  try { const o = JSON.parse(localStorage.getItem(COPU_K) || 'null'); if (o && typeof o.id === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(o.id)) return o; } catch (e) { elog(e); }
  if (!make) return null;
  const o = {id:copuB64u(crypto.getRandomValues(new Uint8Array(18))), h:'', at:0}; copuDevSet(o); return o;
}
function copuDevSet(o){ try { if (o) localStorage.setItem(COPU_K, JSON.stringify(o)); else localStorage.removeItem(COPU_K); } catch (e) { elog(e); } }
/* at > 0: auf diesem Gerät angemeldet. Die Kennung allein reicht nicht, KI-Spruch und Fragen legen sie auch an (Sicherung auf neuem Gerät: Push dort aus) */
const copuOn = () => { try { const d = copuDev(false); return coOn() && !!(S.coach && S.coach.push && S.coach.push.on) && !!d && d.at > 0; } catch (e) { elog(e); return false; } };
const copuStd = () => { const h = S.coach && S.coach.push ? S.coach.push.stunde : null; return Number.isInteger(h) && h >= 0 && h <= 23 ? h : 7; };
const copuZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { elog(e); return 'UTC'; } };
const copuIos = () => { try { return /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); } catch (e) { elog(e); return false; } };
const copuAlone = () => { try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (e) { elog(e); return false; } };
/* 'ok', 'ios' (iPhone/iPad im Browser: erst zum Home-Bildschirm hinzufügen), 'none' (Browser kann keine Push) */
function copuSupport(){
  try { if (copuIos() && !copuAlone()) return 'ios'; if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'none'; return 'ok'; } catch (e) { elog(e); return 'none'; }
}
/* Registrierung des Service Workers (Tests ersetzen diese Funktion) */
function copuReg(){
  try { if (!('serviceWorker' in navigator)) return Promise.resolve(null);
    return Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 8000))]); } catch (e) { elog(e); return Promise.resolve(null); }
}
async function copuApi(aktion, extra){
  const d = copuDev(aktion === 'an'); if (!d) return {status:0, j:null};
  try {
    const r = await fetch('/api/push', {method:'POST', headers:{'content-type':'application/json', 'x-coach-team':String((S.coach && S.coach.team) || ''), 'x-coach-geraet':d.id}, body:JSON.stringify({aktion, ...(extra || {})})});
    let j = null; try { j = await r.json(); } catch (e) { j = null; }
    return {status:r.status, j};
  } catch (e) { return {status:0, j:null}; }
}
/* Öffentlichen Schlüssel und Registrierung vorab holen, damit subscribe() direkt im Antippen läuft (Safari) */
function copuPrep(){
  if (copuPre || copuSupport() !== 'ok' || !coOn()) return copuPre;
  copuPre = Promise.all([fetch('/api/push', {method:'GET'}).then(r => r.ok ? r.json() : null).catch(() => null), copuReg()])
    .then(([j, reg]) => ({key:j && typeof j.key === 'string' ? j.key : '', reg})).catch(() => ({key:'', reg:null}));
  copuPre.then(v => { if (!v.key || !v.reg) copuPre = null; }); /* beim nächsten Mal neu versuchen */
  return copuPre;
}
const copuHash = () => JSON.stringify([copuTeasers(), copuZone(), lang()]);
function copuMerk(){ const d = copuDev(false); if (d) copuDevSet({...d, h:copuHash(), at:Date.now()}); }

/* ---------- Einschalten, Ausschalten, Stunde, Team-Code, Test ---------- */
/* gut: Erfolgsmeldung in Türkis; Bernstein bleibt Hinweisen und Fehlern vorbehalten */
function copuSay(m, gut){ copuMsg = m; copuGut = !!gut && !!m; copuBusy = false; render(); }
async function copuAn(){
  if (copuBusy) return; S.coach = S.coach || {};
  if (!coOn()) return copuSay('Zuerst oben den Coach einschalten.');
  if (!String(S.coach.team || '').trim()) return copuSay('Bitte zuerst den Team-Code eingeben.');
  const su = copuSupport();
  if (su === 'ios') return copuSay('Auf dem iPhone kommen Benachrichtigungen nur, wenn Relentless zum Home-Bildschirm hinzugefügt ist. Öffne die App von dort und schalte die Benachrichtigung dann ein.');
  if (su === 'none') return copuSay('Dieser Browser kann keine Benachrichtigungen empfangen.');
  copuBusy = true; copuMsg = '';
  let sub = null;
  try {
    const pre = await (copuPrep() || Promise.resolve({key:'', reg:null}));
    if (!pre.key) return copuSay('Der Dienst ist noch nicht eingerichtet oder gerade nicht erreichbar.');
    if (!pre.reg) return copuSay('Benachrichtigungen gehen nur in der installierten App bzw. auf der Website, nicht in dieser Ansicht.');
    try { sub = await pre.reg.pushManager.getSubscription(); } catch (e) { sub = null; }
    if (!sub) sub = await pre.reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:copuKey(pre.key)});
  } catch (e) {
    let den = false; try { den = typeof Notification !== 'undefined' && Notification.permission === 'denied'; } catch (x) { elog(x); }
    return copuSay(den ? 'Benachrichtigungen sind für Relentless blockiert. Erlaube sie in den Einstellungen des Geräts und versuche es dann noch einmal.' : 'Die Anmeldung beim Push-Dienst hat nicht geklappt. Bitte später noch einmal.');
  }
  const r = await copuApi('an', {subscription:sub.toJSON(), stunde:copuStd(), zone:copuZone(), sprache:lang(), teaser:copuTeasers() || []});
  if (r.status === 200) { S.coach.push = {...(S.coach.push || {}), on:true, stunde:copuStd()}; save(); copuMerk(); return copuSay(''); }
  try { await sub.unsubscribe(); } catch (e) { elog(e); }
  copuSay(r.status === 403 ? 'Der Team-Code stimmt nicht.' : r.status === 503 ? 'Der Dienst ist noch nicht eingerichtet.' : r.status === 429 ? 'Zu viele Versuche. Bitte in einer Minute noch einmal.' : 'Das hat nicht geklappt. Bitte später noch einmal.');
}
/* Ausschalten (auch beim Ausschalten des Coachs): Eintrag auf dem Server sofort löschen, Abo im Browser beenden */
async function copuAb(quiet){
  S.coach = S.coach || {}; const was = !!(S.coach.push && S.coach.push.on);
  S.coach.push = {...(S.coach.push || {}), on:false}; save();
  if (!copuDev(false)) { if (!quiet) copuSay(''); return; }
  const r = await copuApi('ab');
  try { const reg = await copuReg(), sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null; if (sub) await sub.unsubscribe(); } catch (e) { elog(e); }
  if (r.status === 200) copuDevSet(null); /* neue Kennung beim nächsten Einschalten */
  if (!quiet) copuSay(r.status === 200 || !was ? '' : 'Ausgeschaltet. Der Server war nicht erreichbar; dein Eintrag dort läuft nach 30 Tagen von selbst ab.');
}
function copuSchalter(on){ return on ? copuAn() : copuAb(false); }
async function copuStunde(v){
  const h = +v; if (!Number.isInteger(h) || h < 0 || h > 23) return;
  S.coach = S.coach || {}; S.coach.push = {...(S.coach.push || {}), stunde:h}; save(); render();
  if (copuOn()) await copuNeuAn();
}
function copuTeam(v){ S.coach = S.coach || {}; S.coach.team = String(v || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 64); if (!S.coach.team && S.coach.kiTag) { S.coach.kiTag.rep = null; S.coach.kiTag.k = null; } copuMsg = ''; copuGut = false; save(); render(); }
/* Bestehendes Abo erneut melden (Stunde geändert, Eintrag auf dem Server abgelaufen) */
async function copuNeuAn(){
  try { const reg = await copuReg(), sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
    if (!sub) { S.coach.push = {...(S.coach.push || {}), on:false}; save(); return copuSay('Die Benachrichtigung ist auf diesem Gerät nicht mehr angemeldet. Bitte neu einschalten.'); }
    const ts = copuTeasers(); /* ohne Plan kein Feld teaser: der Server behält dann die gespeicherten Sätze */
    const r = await copuApi('an', {subscription:sub.toJSON(), stunde:copuStd(), zone:copuZone(), sprache:lang(), ...(ts ? {teaser:ts} : {})});
    if (r.status === 200) { copuMerk(); return r; }
    if (r.status === 403) copuSay('Der Team-Code stimmt nicht.');
    return r;
  } catch (e) { elog(e); return {status:0}; }
}
async function copuTest(){
  if (copuBusy || !copuOn()) return; copuBusy = true; copuMsg = ''; render();
  let r = await copuApi('test');
  if (r.status === 404) { const a = await copuNeuAn(); if (a && a.status === 200) r = await copuApi('test'); }
  if (r.status === 410) { S.coach.push = {...(S.coach.push || {}), on:false}; save(); }
  if (r.status === 200) return copuSay('Test-Benachrichtigung ist unterwegs.', true);
  copuSay(r.status === 410 ? 'Dieses Gerät ist beim Push-Dienst nicht mehr angemeldet. Bitte neu einschalten.' : r.status === 429 ? 'Bitte ein paar Minuten warten, dann noch einmal testen.' : r.status === 403 ? 'Der Team-Code stimmt nicht.' : 'Das hat nicht geklappt. Bitte später noch einmal.');
}
/* Sätze und Zeitzone abgleichen: bei Änderung sofort, sonst höchstens alle 6 Std. (hält den Eintrag am Leben) */
async function copuSync(){
  if (!copuOn()) return null; const d = copuDev(false), ts = copuTeasers(); if (!ts) return null;
  const h = copuHash();
  if (d.h === h && Date.now() - (d.at || 0) < 6 * 36e5) return null;
  copuDevSet({...d, h, at:Date.now()}); /* auch bei Fehlern erst beim nächsten Anlass erneut */
  const r = await copuApi('aktualisieren', {teaser:ts, zone:copuZone()});
  if (r.status === 404) return copuNeuAn();
  if (r.status !== 200) copuDevSet({...copuDev(false), h:'', at:Date.now()}); /* Änderung beim nächsten Anlass nachholen, aber nicht in Schleife */
  return r;
}
function copuSoon(){ if (!copuOn()) return; clearTimeout(copuTm); copuTm = setTimeout(() => { copuSync().catch(e => elog(e)); }, 1500); }
/* Antippen der Benachrichtigung bei offener App: Heute zeigen */
try { if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.typ === 'coach-heute') navGo(null); }); } catch (e) { elog(e); }

/* ---------- Abschnitt in Einstellungen → Persönlicher Coach ---------- */
function copuSec(){
  const c = S.coach || {}, co = coOn(), on = copuOn(), h = copuStd(), su = copuSupport();
  if (co && su === 'ok' && c.team) copuPrep();
  const opts = Array.from({length:24}, (_, k) => `<option value="${esc(k)}"${k === h ? ' selected' : ''}>${esc(k)}:00</option>`).join('');
  const hint = su === 'ios' ? `<p class="mt-2 text-sm" style="color:#9a6a00">Auf dem iPhone kommen Benachrichtigungen nur, wenn Relentless zum Home-Bildschirm hinzugefügt ist (Teilen → Zum Home-Bildschirm). Öffne die App dann von dort.</p>`
    : su === 'none' ? `<p class="mt-2 text-sm" style="color:#9a6a00">Dieser Browser kann keine Benachrichtigungen empfangen.</p>` : '';
  return `<section class="panel mt-3 p-4" id="fx-copu"><div class="flex items-center gap-2"><span aria-hidden="true" style="color:var(--teal);display:flex">${svgI(COPU_IC, 22)}</span><p class="min-w-0 flex-1 font-semibold">Morgen-Benachrichtigung</p></div>
    <p class="mt-1 text-sm" style="color:var(--mute)">Jeden Morgen zur gewählten Uhrzeit eine kurze Nachricht zur Einheit des Tages, auch wenn die App geschlossen ist. Absender ist „Relentless Coach“, ohne deinen Namen.</p>${hint}
    <label class="mt-3 flex items-center gap-3 font-semibold" style="min-height:44px${co ? '' : ';opacity:.55'}"><input id="copuOn" type="checkbox" style="width:22px;height:22px" ${on ? 'checked' : ''} ${co && !copuBusy ? '' : 'disabled'} onchange="copuSchalter(this.checked)"> Morgens benachrichtigen</label>
    ${co ? '' : '<p class="text-sm" style="color:var(--mute)">Zuerst oben den Coach einschalten.</p>'}
    <div class="mt-3">${field('Uhrzeit', `<select id="copuH" class="inp" style="min-height:44px" onchange="copuStunde(this.value)">${opts}</select>`)}</div>
    <p class="mt-1 text-xs" style="color:var(--mute)">Den Team-Code trägst du oben ein.</p>
    ${on ? `<button class="ghost mt-3 w-full text-sm" style="min-height:44px" ${copuBusy ? 'disabled' : ''} onclick="copuTest()">Test-Benachrichtigung</button>` : ''}
    ${copuMsg ? `<p class="mt-2 text-sm${copuGut ? ' font-semibold' : ''}" role="status" style="color:${copuGut ? 'var(--teal)' : '#9a6a00'}">${esc(copuMsg)}</p>` : ''}
    <details class="mt-3"><summary class="text-sm font-semibold" style="min-height:44px;display:flex;align-items:center;gap:6px;cursor:pointer;list-style:none"><span>Was verlässt dabei das Gerät?</span><span aria-hidden="true" style="display:flex;color:var(--mute)">${svgI('<path d="M7 10l5 5 5-5"/>', 16)}</span></summary>
      <p class="mt-1 text-xs" style="color:var(--mute)">Nur wenn du die Benachrichtigung einschaltest, speichert der Server der App (Netlify, Rechenzentrum in Frankfurt): die Push-Adresse dieses Geräts, die Uhrzeit, deine Zeitzone, die Sprache und bis zu 7 kurze Sätze zu deinem Plan, etwa „Heute 90 Minuten locker. Dein Bericht wartet.“ Kein Name, kein Befinden, keine weiteren Trainingsdaten.</p>
      <p class="mt-1 text-xs" style="color:var(--mute)">Zugestellt wird über den Push-Dienst deines Geräts (Apple, Google oder Mozilla). Netlify und diese Dienste verarbeiten Daten auch in den USA.</p>
      <p class="mt-1 text-xs" style="color:var(--mute)">Ausschalten löscht den Eintrag sofort. Öffnest du die App 7 Tage nicht, kommt keine Nachricht mehr, nach 30 Tagen löscht der Server den Eintrag.</p></details></section>`;
}
DYK_AT.copu = ['set-coach', 'fx-copu', '#copuOn'];
WN_IC.copu = COPU_IC;
