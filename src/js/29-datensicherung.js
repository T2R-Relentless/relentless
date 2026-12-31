/* ---------- Datensicherung ----------
   1 Vollständige Sicherungsdatei (v2): Zustand, alle Pläne, Einstellungen, Fahrten, Bestwerte, Hinweis-Einstellungen;
     Garmin-Schlüssel nur auf Wunsch. Laden: „Alles wiederherstellen“ oder „Nur Pläne hinzufügen“. v1-Dateien bleiben lesbar.
   2 Zweite Kopie im Gerät: Spiegel in IndexedDB, dauerhafter Speicher angefordert. Fehlt der normale Speicher, wird automatisch
     aus dem Spiegel wiederhergestellt.
   3 Tägliche Schnappschüsse (die letzten 7) in IndexedDB, wiederherstellbar unter Mehr → Datensicherung.
   4 Vor Zurücksetzen, Plan löschen und Sicherung laden: automatischer Schnappschuss und „Rückgängig“.
   5 Erinnerung nach wichtigen Änderungen (neuer oder angepasster Plan, 5 neue Bewertungen) oder spätestens nach 14 Tagen.
   F59: Karte „Deine Fahrt“ (S.coach.df, höchstens 14 Fahrtage mit KI-Text, gesehen, Daumen, Entscheidung) und lokale Kennzahlen
   (S.coach.kz) stehen in S.coach und damit in der Sicherung; ältere Sicherungen ohne diese Felder laden wie bisher (dfxSt, dfxKzSt bereinigen).
   F60: Coach-Karte minimiert (S.coach.min: 1 minimiert, 0 offen) und die Kennungen der schon gemerkten Fälle (S.coach.minAuf; je Fall öffnet
   sich die Karte höchstens einmal von selbst) stehen ebenfalls in S.coach. Beim Laden wird nichts umgeschrieben: Ältere Sicherungen ohne
   die Felder (und jeder andere Wert als 1) zeigen die Karte offen (coMinAn), coMinSt räumt min und minAuf erst beim nächsten Fall auf.
   F87: Befunde von Caden (S.coach.bef = {d, k, l}, Tag und Stand der letzten Anzeige je Befund) stehen ebenfalls in S.coach. Beim Lesen prüft
   cbfSt (48s) sie; ältere Sicherungen ohne das Feld laden wie bisher (noch nichts gezeigt).
   F42: Die automatischen Entlastungen (S.ae, mit vorheriger Einheit für „Rückgängig“) und der Schalter S.coach.auto stehen im
   Zustand und damit in der Sicherungsdatei; Sicherungen ohne S.ae laden unverändert (aeSt legt den Speicher bei Bedarf an).
   F43: Zustimmung zum Fitness-Steckbrief (S.coach.fitOk = {at, v:1}) und Ablehnung (S.coach.fitNo) stehen ebenfalls in S.coach;
   ältere Sicherungen ohne diese Felder laden ohne Zustimmung, es geht dann kein Steckbrief raus.
   F50: Gesund- und Fit-Meldung und Puls-Hinweis (S.coach.well, wellVor, wellFit, fit, fitNoP, fitPlus, hr) stehen ebenfalls in
   S.coach; ältere Sicherungen ohne diese Felder laden wie bisher (keine Gesundmeldung, kein gesehener Hinweis).
   F51: Art der positiven Antwort (S.coach.fitArt) und das Gedächtnis für Positives vom Coach (S.coach.pos = {d, a, l, w}; w ist
   der Zähler des Wochenfortschritts je Planwoche) stehen ebenfalls in S.coach; ältere Sicherungen ohne diese Felder (auch pos
   ohne w) laden wie bisher (keine Antwort, noch nichts gezeigt).
   F51: Das Gedächtnis des Coachs (S.coach.ged = [{d, r, k, a}], höchstens 14 Tage: Regel, Kennung des Kernsatzes, Antworten) und der
   Tag des letzten Hinweises bei gehäuftem „Keine Lust“ (S.coach.lustH = {a, b}) stehen ebenfalls in S.coach. Beim Lesen wird ged
   geprüft und gekürzt (coGed, 48k); ältere Sicherungen ohne diese Felder laden wie bisher (kein Bezug auf gestern, keine Zähler).
   F54: Erweiterte Zustimmung (S.coach.fitOk = {at, v:2}), Ablehnung der Verlaufsfrage (S.coach.vlNo = {at}) und das Coach-Gedächtnis
   (S.coach.gd = [{id, d, th, f, a, u}], höchstens 10 Einträge und 90 Tage) stehen ebenfalls in S.coach. Beim Lesen wird gd geprüft und
   gekürzt (coGd, 48m); ältere Sicherungen ohne diese Felder laden wie bisher (v:1 behält den Steckbrief, kein Gedächtnis).
   F55: Gesundheitswerte aus Garmin (S.hg) und die Zustimmung dazu (S.hgOk = {at, v:1}) stehen im Zustand, nicht in den Plänen. Beim
   ersten Lesen prüft und kürzt hgNorm (25a) sie; ältere Sicherungen ohne diese Felder laden ohne Werte und ohne Zustimmung.
   Die Sicherungsdatei enthält sie (mit Hinweis beim Sichern), Schnappschüsse im Gerät fassen sie nie an: Wiederherstellen nimmt sie vom Stand von jetzt (hgSnapFuer, hgSnapWeg).
   F61: Anordnung der Startseite (S.hs = {ord, aus, wg}: Reihenfolge, ausgeblendete Karten, Werte der Reihe) steht im Zustand, gilt für alle
   Pläne und kommt mit in die Sicherung. hsSt (20a) prüft beim Lesen: unbekannte Kennungen fallen weg; ältere Sicherungen ohne S.hs zeigen die Standardanordnung.
   F63: Zustimmungen je Datenart für den KI-Coach (S.coDa = {sl, hv, rh, fv, no}, je {at, v:1}) und Notizen (S.nz = {Tag: {t, at}}) stehen im
   Zustand und damit in der Sicherung; Schnappschüsse im Gerät nehmen sie wie die Gesundheitswerte vom Stand von jetzt (HG_SNAP).
   Ältere Sicherungen ohne diese Felder laden ohne Zustimmung und ohne Notizen (coDaGilt, coDaNzSt prüfen beim Lesen).
   F65: Spracheingabe (S.si = {ok:{at, v:1}, vor, d, s}: Zustimmung, Vorlesen aus, Sekunden des Tages) steht im Zustand und damit in der
   Sicherung; Schnappschüsse im Gerät nehmen S.si vom Stand von jetzt (HG_SNAP), ein Widerruf bleibt also bestehen. Ältere Sicherungen
   ohne S.si laden ohne Zustimmung (siOk prüft beim Lesen). Aufnahmen speichert die App nie.
   F80: Beim Kohlenhydrat-Laden Gezähltes (S.kl = {Tag: {m, x, g}}, S.klAus = ausgeblendet) steht im Zustand und damit in der Sicherung;
   Schnappschüsse enthalten S.kl nicht (bkOhneKl), Wiederherstellen nimmt es vom Stand von jetzt (HG_SNAP). egKlSt (32b) prüft beim Lesen, ältere Sicherungen ohne S.kl: nichts gezählt. */
/* F36: Die Statistik-Wahl (relentless.stats.off, relentless.stats.consent) gilt nur für dieses Gerät. Sie steht nicht mehr in
   BK_SIDE: Sicherungen und Schnappschüsse nehmen sie nicht auf, und Wiederherstellen (auch alter Dateien, die stats.off noch
   enthalten) lässt die Wahl auf diesem Gerät unverändert. */
const BK_SIDE = ['relentless.dyk', 'relentless.gmtip', 'relentless.inst.hide'], BK_GK = 'relentless.garmin.key';
let bkMute = false, bkImp = null, bkUndo = null, bkList = null, bkAsk = null, bkMsg = '', bkTimer = null, bkReady = false;
/* Beim Laden der Seite festhalten, ob der normale Speicher leer war (bevor die App etwas hineinschreibt) */
const bkEmpty0 = (() => { try { return !localStorage.getItem(K) && !localStorage.getItem(LIBK); } catch (e) { elog(e); return false; } })();
const bkLS = k => { try { return localStorage.getItem(k); } catch (e) { elog(e); return null; } };
/* Rohdaten aus dem Speicher (Zeichenketten, unverändert) */
function bkRaw(withKey){
  const side = {}; BK_SIDE.forEach(k => { const v = bkLS(k); if (v != null) side[k] = v; });
  if (withKey) { const g = bkLS(BK_GK); if (g) side[BK_GK] = g; }
  return {state:bkLS(K), lib:bkLS(LIBK), side};
}
/* Wiederherstellen schreibt mehrere Schlüssel. Scheitert einer (z. B. Speicher voll), werden alle auf den alten Stand
   zurückgesetzt, damit nie ein Mischstand entsteht (F-12). */
function bkWriteRaw(r){
  const keys = [K, LIBK, REVK, BK_GK, ...BK_SIDE], old = {}; keys.forEach(k => { old[k] = bkLS(k); });
  try {
    if (r.state != null) localStorage.setItem(K, r.state); else localStorage.removeItem(K);
    if (r.lib != null) localStorage.setItem(LIBK, r.lib); else localStorage.removeItem(LIBK);
    BK_SIDE.forEach(k => localStorage.removeItem(k));
    Object.entries(r.side || {}).forEach(([k, v]) => { if (BK_SIDE.includes(k) || k === BK_GK) localStorage.setItem(k, v); });
    localStorage.setItem(REVK, String(+(old[REVK] || 0) + 1));
  } catch (e) {
    keys.forEach(k => { try { localStorage.removeItem(k); } catch (x) { elog(x); } });
    keys.forEach(k => { try { if (old[k] != null) localStorage.setItem(k, old[k]); } catch (x) { elog(x); } });
    throw e;
  }
}
const bkPlansOf = lib => { try { const o = typeof lib === 'string' ? JSON.parse(lib) : lib; return o && o.plans ? Object.keys(o.plans).length : 0; } catch (e) { elog(e); return 0; } };

/* ---------- IndexedDB ---------- */
function bkDb(){ return new Promise((res, rej) => { try { const r = indexedDB.open('relentless-backup', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('kv'); } catch (e) { elog(e); } }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); }
async function bkTx(mode, fn){ const db = await bkDb(); return new Promise((res, rej) => { const t = db.transaction('kv', mode), st = t.objectStore('kv'); let out; try { out = fn(st); } catch (e) { rej(e); } t.oncomplete = () => { db.close(); res(out && 'result' in out ? out.result : out); }; t.onerror = () => { db.close(); rej(t.error); }; }); }
const bkPut = (k, v) => bkTx('readwrite', st => st.put(v, k));
const bkGet = k => bkTx('readonly', st => st.get(k));
const bkDel = k => bkTx('readwrite', st => st.delete(k));
async function bkAll(){ const db = await bkDb(); return new Promise((res, rej) => { const out = [], t = db.transaction('kv', 'readonly'), c = t.objectStore('kv').openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out.push([cur.key, cur.value]); cur.continue(); } }; t.oncomplete = () => { db.close(); res(out); }; t.onerror = () => { db.close(); rej(t.error); }; }); }

/* Spiegel nach jedem Speichern (gebündelt) und ein Schnappschuss pro Tag */
function bkMirrorSoon(){ clearTimeout(bkTimer); bkTimer = setTimeout(bkMirror, 1500); }
/* F80: gezählte Kohlenhydrate stehen in keinem Schnappschuss (die bleiben länger als 30 Tage liegen); Wiederherstellen nimmt sie vom Stand von jetzt */
function bkOhneKl(r){ try { const o = JSON.parse(r.state); if (!o || !('kl' in o)) return r; delete o.kl; return {...r, state:JSON.stringify(o)}; } catch (e) { return r; } }
async function bkMirror(){
  if (!bkReady) return;
  try {
    const r = bkRaw(false); if (!r.state) return; await bkPut('mirror', {at:Date.now(), ...r});
    const day = iso(0), k = 'snap:d:' + day;
    if (bkPlansOf(r.lib) && !(await bkGet(k))) { await bkPut(k, {at:Date.now(), kind:'day', why:'Tägliche Sicherung', ...bkOhneKl(r)}); await bkPrune(); }
  } catch (e) { elog(e); }
}
async function bkPrune(){
  try { const all = (await bkAll()).filter(([k]) => String(k).startsWith('snap:')), keep = (kind, n) => all.filter(([, v]) => v.kind === kind).sort((a, b) => b[1].at - a[1].at).slice(n).forEach(([k]) => bkDel(k));
    keep('day', 7); keep('pre', 8); } catch (e) { elog(e); }
}
/* Schnappschuss vor einer riskanten Aktion: Daten jetzt (synchron) erfassen, dann ablegen */
function bkPre(why){
  if (bkMute) return Promise.resolve(); /* F39: im Coach-Pfad gilt nur der Schnappschuss des Coachs */
  const r = bkRaw(false), k = 'snap:p:' + Date.now(); bkUndo = {k, why, at:Date.now()};
  const pr = bkPut(k, {at:Date.now(), kind:'pre', why, ...bkOhneKl(r)}).then(bkPrune).catch(() => {}); bkList = null;
  return pr;
}
async function bkRestore(k){
  try { const v = await bkGet(k); if (!v) { bkMsg = 'Diese Sicherung gibt es nicht mehr.'; return render(); }
    const keep = bkLS(BK_GK); await bkPre('Vor dem Wiederherstellen');
    /* F55: Gesundheitswerte und Zustimmungen (hg, hgOk, hgKi, gmBed) immer vom Stand von jetzt, nur S.hg.act entfällt (hgSnapFuer) */
    const st = hgSnapFuer(v);
    bkWriteRaw({...v, state:st, side:{...(v.side || {}), ...(keep ? {[BK_GK]:keep} : {})}});
    try { track('sicherung-wiederhergestellt'); } catch (e) { elog(e); } location.reload();
  } catch (e) { elog(e); bkMsg = 'Wiederherstellen ist nicht möglich.'; render(); }
}
function bkUndoGo(){ if (bkUndo && !bkUndo.zu) bkRestore(bkUndo.k); } /* zu: F44, R13 (Befinden nach einer Coach-Änderung eingetragen) */

/* ---------- Beim Start ---------- */
async function bkInit(){
  try { if (navigator.storage && navigator.storage.persist) { const p = await navigator.storage.persisted(); if (!p) navigator.storage.persist().catch(() => {}); } } catch (e) { elog(e); }
  try {
    /* Normaler Speicher leer, Spiegel vorhanden: automatisch wiederherstellen (einmal pro Sitzung) */
    if (bkEmpty0 && !sessionStorage.getItem('relentless.bk.auto')) {
      const m = await bkGet('mirror');
      if (m && m.state && bkPlansOf(m.lib)) { sessionStorage.setItem('relentless.bk.auto', '1'); bkWriteRaw({...m, side:{...(m.side || {}), ...(bkLS(BK_GK) ? {[BK_GK]:bkLS(BK_GK)} : {})}}); try { track('sicherung-automatisch'); } catch (e) { elog(e); } location.reload(); return; }
    }
  } catch (e) { elog(e); }
  bkReady = true; bkMirrorSoon();
}

/* ---------- Sicherungsdatei ---------- */
async function exportPlans(cloud){
  save(); const raw = bkRaw(!!S.bkKey); if (storeErr || !raw.state) raw.state = JSON.stringify(S); if (!bkPlansOf(raw.lib) && !S.p) return;
  const body = {app:'relentless', v:4, exported:new Date().toISOString(), active:(readLib().active || null), state:JSON.parse(raw.state || 'null'), lib:JSON.parse(raw.lib || 'null'), side:raw.side, plans:Object.values(readLib().plans)};
  /* F25 (v4): Streckendaten aus IndexedDB, abschaltbar (S.bkTrk === false). Ältere Sicherungen (v1–v3) haben kein trk und laden wie bisher. */
  if (S.bkTrk !== false && typeof trkAll === 'function') { try { const t = await trkAll(); Object.keys(t).forEach(k => { if (t[k] && !t[k].n && t[k].x === 2) delete t[k]; }); /* Merker „hier nicht ladbar“ gilt nur für dieses Gerät */ if (Object.keys(t).length) body.trk = t; } catch (e) { elog(e); } }
  const data = new TextEncoder().encode(JSON.stringify(body));
  try { await bkSave('relentless-sicherung-' + iso(0) + '.json', data, cloud); track('sicherung-gespeichert'); impMsg = 'Sicherung gespeichert: Pläne, Einstellungen und Fahrten' + (S.bkKey ? ', mit Garmin-Schlüssel' : '') + '.' + (bkHgHat() ? ' Die Datei enthält deine Gesundheitswerte aus Garmin.' : '') + (S.nz && typeof S.nz === 'object' && Object.keys(S.nz).length ? ' Sie enthält auch deine Notizen aus dem Logbuch.' : ''); S.bkAt = Date.parse(body.exported) || Date.now(); /* gleich dem Zeitstempel der Datei, damit bkAgeNote sie nicht als älter einstuft */ S.bkChg = 0; S.bkEx = bkExeN(); try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { elog(e); } }
  catch (e) { impMsg = e && e.code === 'declined' ? '' : 'Sicherung nicht möglich.'; }
  render();
}
function importPlans(inp){
  const f = inp.files && inp.files[0]; if (!f) return; if (f.size > BK_MAX) { impMsg = 'Die Datei ist zu groß für eine Relentless-Sicherung.'; inp.value = ''; return render(); } const r = new FileReader();
  r.onload = () => { try {
    const o = bkParse(r.result);
    bkImp = {o, name:f.name, full:o.v >= 2 && !!o.state, n:o.plans.filter(e => e && e.snap && e.snap.p && e.snap.p.goal).length, date:o.exported ? fmt(String(o.exported).slice(0, 10)) : ''};
  } catch (e) { impMsg = (e && e.message) || 'Die Datei ist keine gültige Relentless-Sicherung.'; } inp.value = ''; render(); };
  r.readAsText(f);
}
/* F25: Streckendaten aus einer Sicherung (v4) ablegen. Ein Satz ohne Strecke (n 0: Merker oder nur Leistungslinie) überschreibt keine
   vorhandene Strecke; der Merker x 2 („auf jenem Gerät nicht ladbar“) wird nicht übernommen */
async function bkTrkIn(o){ if (!o || !o.trk || typeof trkPut !== 'function') return 0; let n = 0; for (const [id, r] of Object.entries(o.trk)) { if (r && typeof r === 'object' && r.v === 1) { try { if (!r.n) { if (r.x === 2) continue; const alt = await trkGetDb(id); if (alt && alt.n) continue; } await trkPut(id, r); trkC[id] = r; n++; } catch (e) { elog(e); } } } return n; }
function bkAddPlans(){
  const o = bkImp.o; bkImp = null; bkPre('Vor dem Laden einer Sicherung'); bkTrkIn(o).catch(e => elog(e));
  const lib = readLib(); let n = 0; o.plans.forEach(e => { if (e && e.snap && e.snap.p && e.snap.p.goal) { hkMigP(e.snap.p); const id = uid(); lib.plans[id] = {id, name:String(e.name || planName(e.snap.p)).slice(0, 60), created:e.created || Date.now(), updated:Date.now(), snap:e.snap}; n++; } });
  try { localStorage.setItem(LIBK, JSON.stringify(lib)); } catch (e) { elog(e); storeErr = true; }
  impMsg = n ? n + (n === 1 ? ' Plan' : ' Pläne') + ' aus der Sicherung hinzugefügt.' : 'Keine Pläne in der Datei gefunden.'; try { track('sicherung-geladen'); } catch (e) { elog(e); } render();
}
async function bkReplaceAll(){
  const o = bkImp.o; bkImp = null; const keep = bkLS(BK_GK); await bkPre('Vor dem Wiederherstellen einer Sicherung');
  const side = {...(o.side || {})}; if (!side[BK_GK] && keep) side[BK_GK] = keep;
  try { bkWriteRaw({state:JSON.stringify(o.state), lib:JSON.stringify(o.lib || {v:1, active:o.active || null, plans:Object.fromEntries(o.plans.map(e => [e.id, e]))}), side}); try { track('sicherung-geladen'); } catch (e) { elog(e); } try { await bkTrkIn(o); } catch (e) { elog(e); } location.reload(); }
  catch (e) { elog(e); impMsg = 'Wiederherstellen ist nicht möglich (Speicher voll oder blockiert).'; render(); }
}
function bkModal(){
  if (bkImp) {
    const i = bkImp;
    return `<div class="exov" onclick="if(event.target===this){bkImp=null;render()}" role="dialog" aria-modal="true" aria-label="Sicherung laden"><div class="exbox" style="max-width:440px">
      <p class="eyebrow mb-2">Sicherung laden</p><h3 class="hd text-2xl font-semibold">Was soll passieren?</h3>
      <p class="mt-2 text-sm" style="color:var(--mute)"><span data-noi18n>${esc(i.name)}</span>${i.date ? ' · ' + i.date : ''} · ${i.n} ${i.n === 1 ? 'Plan' : 'Pläne'}${i.full ? ' mit Einstellungen und Fahrten' : ''}</p>${i.full ? bkAgeNote(i.o) : ''}
      <div class="mt-4 space-y-2">
        ${i.full ? `<button class="btn w-full text-left" onclick="bkReplaceAll()">Alles wiederherstellen<span class="block text-xs font-normal" style="opacity:.85">Ersetzt Pläne, Einstellungen und Fahrten auf diesem Gerät durch den Stand der Sicherung.</span></button>` : ''}
        <button class="${esc(i.full ? 'ghost' : 'btn')} w-full text-left" onclick="bkAddPlans()">Nur Pläne hinzufügen<span class="block text-xs font-normal" style="opacity:.85">Deine jetzigen Pläne und Einstellungen bleiben, die Pläne aus der Datei kommen dazu.</span></button>
        <button class="ghost w-full" onclick="bkImp=null;render()">Abbrechen</button></div>
      <p class="mt-3 text-xs" style="color:var(--mute)">Vorher speichert die App den jetzigen Stand im Gerät. Du kannst es also rückgängig machen.</p></div></div>`;
  }
  if (bkAsk) return `<div class="exov" onclick="if(event.target===this){bkAsk=null;render()}" role="dialog" aria-modal="true" aria-label="Früheren Stand wiederherstellen"><div class="exbox" style="max-width:420px">
      <h3 class="hd text-2xl font-semibold">Früheren Stand wiederherstellen?</h3>
      <p class="mt-2 text-sm">Die App kehrt zum Stand vom <b>${bkWhen(bkAsk.at)}</b> zurück. Alles, was du danach geändert hast, ersetzt sie. Den jetzigen Stand sichert sie vorher, du kannst also zurück.</p>
      <div class="mt-4 flex flex-wrap gap-2"><button class="btn !w-auto" onclick="bkRestore('${ja(bkAsk.k)}')">Wiederherstellen</button><button class="ghost" onclick="bkAsk=null;render()">Abbrechen</button></div></div></div>`;
  return '';
}
const bkWhen = t => { const d = new Date(t); return fmt(lstr(d)) + ', ' + d.toTimeString().slice(0, 5) + ' Uhr'; };
/* F51: Die Leiste schwebt unten über der Navigation (.wp-undo, Sammelleiste .ubars in render()). bkUndoKarte setzt die
   Coach-Karte beim Aufbau, wenn sie für genau diesen Schnappschuss schon ihre eigene Kachel „Rückgängig“ zeigt (48k coAwUi):
   dann keine zweite Leiste. render() baut deshalb die Seite vor den Leisten auf. */
let bkUndoKarte = 0;
function bkUndoBar(){
  if (!bkUndo || bkUndo.zu || Date.now() - bkUndo.at > 10 * 60e3) return '';
  if (bkUndoKarte) return '';
  return `<div class="wp-undo ubar" role="status" id="fx-bkundo"><span class="min-w-0 flex-1">${bkUndo.wp ? `<span class="ubar-t block">${esc(bkUndo.why)}</span>` /* F70: Umplanen der Woche nennt nur die Änderung */ : `<span class="ubar-t block">Vorheriger Stand gesichert.</span><span class="ubar-w block text-xs">${esc(bkUndo.why)}</span>`}</span><button onclick="bkUndoGo()">Rückgängig</button><button class="ubar-x" aria-label="Hinweis schließen" onclick="bkUndo=null;render()">${icX()}</button></div>`;
}

/* ---------- F84: Seite „Datensicherung“ (Mehr → App), früher Teil von „Pläne und Sicherung“ ----------
   frage: Rückfrage zu „Alles zurücksetzen“ (resetBox aus 46), solange sie offen ist */
function bkPage(frage){
  const inner = `<div class="flex flex-wrap gap-2"><button class="btn !w-auto" style="min-height:44px" onclick="exportPlans()">Sicherung speichern</button><label class="ghost cursor-pointer" style="min-height:44px;display:inline-flex;align-items:center">Sicherung laden<input type="file" accept=".json,application/json" class="hidden" style="display:none" onchange="importPlans(this)"></label></div><label class="mt-2 flex items-center gap-3 text-sm" id="fx-bktrk" style="min-height:44px;cursor:pointer"><input type="checkbox" style="width:24px;height:24px;margin:10px;flex:none" ${S.bkTrk === false ? '' : 'checked'} onchange="S.bkTrk=this.checked;save()"><span data-noi18n>${wkL('Streckendaten (Höhenprofil, GPS-Spur) in die Sicherung aufnehmen', 'Include route data (elevation, GPS track) in the backup')}</span></label>
    ${impMsg ? `<p class="mt-2 text-sm" style="color:var(--ok)">${esc(impMsg)}</p>` : ''}
    ${storeErr ? '<p class="mt-2 text-sm" style="color:#c0392b">Speichern im Browser ist nicht möglich (privater Modus oder blockierte Daten). Speichere eine Sicherung.</p>' : ''}
    <p class="mt-3 text-xs" style="color:var(--mute)">Deine Daten liegen nur auf diesem Gerät. Die Sicherungsdatei (.json) enthält alles: Pläne, Einstellungen, Fahrten und Bestwerte. <button class="underline" style="display:inline-flex;align-items:center;min-height:44px;padding:0 4px;background:none;border:0;color:inherit" onclick="reset()">Alles zurücksetzen</button></p>${frage || ''}${bkKeyUi()}${bkCloudUi()}${bkLocalUi()}`;
  return fold('backup', '', inner, true);
}

/* ---------- Automatische Sicherungen im Gerät (Liste unter Mehr → Datensicherung) ---------- */
async function bkLoadList(){ try { bkList = (await bkAll()).filter(([k]) => String(k).startsWith('snap:')).map(([k, v]) => ({k, at:v.at, kind:v.kind, why:v.why, n:bkPlansOf(v.lib)})).sort((a, b) => b.at - a.at); } catch (e) { elog(e); bkList = []; } render(); }
function bkLocalUi(){
  if (bkList === null) { bkList = []; bkLoadList(); }
  const rows = bkList.slice(0, 12).map(s => `<div class="flex items-center gap-2 py-1.5 text-sm" style="border-top:1px solid var(--line)"><span class="min-w-0 flex-1"><span class="block">${bkWhen(s.at)}</span><span class="block text-xs" style="color:var(--mute)">${esc(s.why || '')} · ${s.n} ${s.n === 1 ? 'Plan' : 'Pläne'}</span></span><button class="ghost !px-3 !py-1 text-sm" onclick='bkAsk=${JSON.stringify({k:s.k, at:s.at})};render()'>Wiederherstellen</button></div>`).join('');
  return `<div class="mt-4"><p class="font-semibold">Automatische Sicherungen im Gerät</p><p class="mt-1 text-xs" style="color:var(--mute)">Schützt nicht, wenn du die App löschst oder das Handy wechselst: Dafür brauchst du die Sicherungsdatei.</p>${infoK('Wann sichert die App?', 'Die App legt jeden Tag und vor riskanten Aktionen (Zurücksetzen, Plan löschen, Sicherung laden) einen Stand im Gerät ab. Damit kannst du Fehler rückgängig machen.')}${rows ? `<div class="mt-2">${rows}</div>` : '<p class="mt-2 text-xs" style="color:var(--mute)">Noch keine. Die erste entsteht heute automatisch.</p>'}${bkMsg ? `<p class="mt-2 text-sm" style="color:#c0392b">${esc(bkMsg)}</p>` : ''}</div>`;
}
/* F55: Hinweis, dass die Sicherungsdatei Gesundheitswerte enthält, sobald es welche gibt */
const bkHgHat = () => { try { return !!(S.hg && S.hg.d && Object.keys(S.hg.d).length); } catch (e) { elog(e); return false; } };
const bkHgNote = () => bkHgHat() ? '<p class="mt-2 text-xs" id="bkHgNote" style="color:#9a6a00">Die Sicherungsdatei enthält deine Gesundheitswerte aus Garmin (Schlaf, HFV, Ruhepuls und weitere). Bewahre sie sicher auf und gib sie nicht weiter.</p>' : '';
function bkKeyUi(){
  if (!bkLS(BK_GK)) return bkHgNote();
  return bkHgNote() + `<div class="mt-3 flex flex-wrap items-center gap-2 text-sm"><span style="color:var(--mute)">Garmin-Schlüssel in die Sicherungsdatei aufnehmen?</span>${chip('Nein', !S.bkKey, 'S.bkKey=false;save();render()')}${chip('Ja', !!S.bkKey, 'S.bkKey=true;save();render()')}</div>${S.bkKey ? '<p class="mt-1 text-xs" style="color:#9a6a00">Mit Schlüssel kann jeder, der die Datei hat, deine Garmin-Aktivitäten lesen. Bewahre sie sicher auf.</p>' : ''}`;
}

/* ---------- Erinnerung ---------- */
const bkExeN = () => { try { return Object.keys((S.p && S.p.exe) || {}).length; } catch (e) { elog(e); return 0; } };
/* F36 (Sofortmaßnahme zu 8): 14 Tage ohne Sicherungsdatei (seit der letzten bzw. seit dem ersten Start) → einmal sofort
   erinnern, auch während einer 3-Tage-Pause. Nach „Später“ (S.bkRem = Bezugszeitpunkt) gelten wieder die bisherigen
   Anlässe mit 3-Tage-Pause (Planänderung, 5 Bewertungen, Alter der Sicherung), wie vor F36. */
const bkBase = () => S.bkAt || S.bkAt0 || 0;
const bkDue14 = () => !!bkBase() && Date.now() - bkBase() >= 14 * 864e5;
function bkLater(){ if (bkDue14()) S.bkRem = bkBase(); S.bkSnooze = Date.now(); save(); render(); }
function bkReason(){
  if (!S.p) return null; const now = Date.now(), last = S.bkAt || 0, snooze = S.bkSnooze || 0;
  if (bkDue14() && S.bkRem !== bkBase()) { const d = Math.floor((now - bkBase()) / 864e5); return last ? `Deine letzte Sicherung ist ${d} Tage alt.` : `Seit ${d} Tagen gibt es keine Sicherungsdatei deiner Pläne. Sie liegen nur auf diesem Gerät.`; }
  if (now - snooze < 3 * 864e5) return null;
  if (!last) return now - (S.bkAt0 || now) > 2 * 864e5 ? 'Deine Pläne, Einstellungen und Fahrten liegen nur auf diesem Gerät.' : null;
  if ((S.bkChg || 0) > 0) return 'Du hast deinen Plan seit der letzten Sicherung geändert.';
  if (bkExeN() - (S.bkEx || 0) >= 5) return `Seit der letzten Sicherung sind ${bkExeN() - (S.bkEx || 0)} Fahrten bewertet worden.`;
  if (now - last >= 14 * 864e5) return `Deine letzte Sicherung ist ${Math.floor((now - last) / 864e5)} Tage alt.`;
  return null;
}
function bkHint(){
  const now = Date.now(); if (!S.bkAt0) { S.bkAt0 = now; try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { elog(e); } }
  const why = bkReason(); if (!why) return '';
  const ios = typeof instOs === 'function' && instOs() === 'ios';
  return `<section class="panel p-4" style="border-left:4px solid var(--ice)"><p class="font-semibold">Zeit für eine Sicherung</p><p class="mt-1 text-sm" style="color:var(--mute)">${why} Speichere eine Sicherungsdatei, dann geht auch bei einem neuen Handy nichts verloren.${ios ? ' Tipp: Wähle danach „In Dateien sichern“ und dann iCloud Drive.' : ''}</p><div class="mt-3 flex flex-wrap gap-2"><button class="btn !w-auto !py-2" style="min-height:44px" onclick="exportPlans(true)">Jetzt sichern</button><button class="ghost !py-2" style="min-height:44px" onclick="bkLater()">Später</button><button class="ghost !py-2" style="min-height:44px" onclick="bkCloudGo()">Anderes Gerät</button></div></section>`;
}
function bkMarkChange(){ S.bkChg = (S.bkChg || 0) + 1; }

/* ---------- F36 (12 B): Sicherung in der eigenen Cloud ----------
   Kein eigener Server und kein automatischer Abgleich: Die Sicherungsdatei geht über das Teilen-Menü bzw. den Dateidialog
   in die Cloud der Nutzerin oder des Nutzers (iCloud Drive, Google Drive, OneDrive). Auf dem zweiten Gerät lädt sie
   „Sicherung laden“ wie jede andere Sicherung (Ersetzen oder Pläne hinzufügen, vorher Schnappschuss mit Rückgängig).
   Die App selbst baut keine Verbindung zu einem Cloud-Dienst auf. Keine neuen gespeicherten Daten. */
const bkCanShare = () => { try { return typeof instOs === 'function' && ['ios', 'android'].includes(instOs()) && typeof File === 'function' && !!navigator.canShare && !(window.claude && window.claude.use) && navigator.canShare({files:[new File(['{}'], 'relentless.json', {type:'application/json'})]}); } catch (e) { elog(e); return false; } };
/* cloud: auf iPhone/iPad und Android zuerst das Teilen-Menü (dort stehen Drive, OneDrive, „In Dateien sichern“), sonst und
   am Desktop wie bisher saveFile (Download in den Cloud-Ordner) */
async function bkSave(name, data, cloud){
  if (cloud && bkCanShare()) {
    try { await navigator.share({files:[new File([data], name, {type:'application/json'})]}); return name; }
    catch (e) { if (e && e.name === 'AbortError') { const er = new Error('declined'); er.code = 'declined'; throw er; } elog(e); }
  }
  return saveFile(name, data);
}
/* Vor „Alles wiederherstellen“: Hinweis, wenn die Datei älter ist als die letzte Sicherung dieses Geräts oder hier
   seitdem etwas geändert wurde (sonst überschreibt man aus Versehen den neueren Stand des anderen Geräts) */
function bkAgeNote(o){
  const ex = Date.parse(o && o.exported || '') || 0, here = S.bkAt || 0;
  const t = ex && here > ex ? `Diese Datei ist älter als deine letzte Sicherung auf diesem Gerät (${bkWhen(here)}).`
    : S.p && ((S.bkChg || 0) > 0 || bkExeN() > (S.bkEx || 0)) ? 'Auf diesem Gerät hast du seit der letzten Sicherung etwas geändert.' : '';
  return t ? `<p role="note" class="bk-warn mt-2 text-sm">${t} „Alles wiederherstellen“ ersetzt diesen Stand. Nimm die Datei mit deinem neuesten Stand.</p>` : '';
}
function bkCloudGo(){ goPg('backup'); dykFocus('fx-bkcloud', '#bkCloudB'); }
function bkCloudUi(){
  const os = typeof instOs === 'function' ? instOs() : '';
  const s1 = os === 'ios' ? 'Tippe auf „In meiner Cloud sichern“, dann im Teilen-Menü auf „In Dateien sichern“ und wähle iCloud Drive. Google Drive und OneDrive erscheinen dort, wenn die App installiert ist.'
    : os === 'android' ? 'Tippe auf „In meiner Cloud sichern“ und wähle im Teilen-Menü Drive oder OneDrive. Erscheint kein Teilen-Menü, liegt die Datei unter Downloads; lade sie von dort in deine Cloud hoch.'
    : 'Klicke auf „In meiner Cloud sichern“ und speichere die Datei in deinem Ordner von iCloud Drive, Google Drive oder OneDrive.';
  return `<div id="fx-bkcloud" class="mt-4 rounded-xl p-3" style="border:1px solid var(--line)"><p class="font-semibold">Auf einem anderen Gerät nutzen</p>
    ${infoK('So geht es', `<p>Leg die Sicherungsdatei in deiner eigenen Cloud ab, zum Beispiel iCloud Drive, Google Drive oder OneDrive.</p>
    <ol class="mt-2 list-decimal space-y-1 pl-5"><li>${s1}</li><li>Auf dem anderen Gerät: Mehr → Datensicherung → „Aus der Cloud laden“, die Datei wählen, dann „Alles wiederherstellen“.</li><li>Es gilt immer der Stand der Datei. Änderst du danach etwas, sichere auf diesem Gerät erneut.</li></ol>`)}
    <div class="mt-1 flex flex-wrap gap-2"><button id="bkCloudB" class="btn !w-auto" style="min-height:44px" onclick="exportPlans(true)">In meiner Cloud sichern</button><label class="ghost cursor-pointer" style="min-height:44px;display:inline-flex;align-items:center">Aus der Cloud laden<input type="file" accept=".json,application/json" class="hidden" style="display:none" onchange="importPlans(this)"></label></div>${bkHgNote().replace('id="bkHgNote"', 'id="bkHgNoteC"')}</div>`;
}
