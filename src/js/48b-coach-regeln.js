/* ---------- F39 (18b): Persönlicher Coach, Teil 2: Regeln → Knopf (coach-bausteine §1) ----------
   coRule(pack) wählt die erste zutreffende Regel nach Rang (V-1) und höchstens einen Vorschlag (V-2). Knöpfe rufen nur
   vorhandene Funktionen auf: feelDay, easyDay, addRecW, reentGo, mvAskGo (aus dem Coach ohne „beide an einem Tag“, V4).
   Ruhetag: nur R0, R1, R2 (V-3), Ausnahme R10b („heute frei“ steht ausdrücklich in R10b). Eventtag, Aktivierung,
   Tapering: nur R0 und R3, R3 dort ohne Knopf (V-4). Ab welchem Datentag R2, R4, R6 gelten: §2 mit Entscheidung C. */
const CO_KN = {
  rest:'Heute Ruhetag', ok:'Heute geht es wieder', ack:'Verstanden', reent:'Wiedereinstieg einplanen', recw:'Erholungswoche einlegen',
  mv:'Auf einen anderen Tag legen', light:'Heute etwas leichter', easy:'Heute locker statt hart', mvtest:'Fitness-Check verschieben',
  mvmiss:'Verpasste Einheit verlegen', feel:'Wie fühlst du dich heute?', keep:'Plan so lassen', neck:'An Erkältung anpassen',
  /* F50: Gesundmeldung nach Krank/Erkältet und ihre Rücknahme, Puls-Hinweis, Plus-Angebot bei „Fit und motiviert“ (Text aus coFitPlusLbl) */
  well:'Heute geht es wieder', unwell:'Rückgängig', calmer:'Heute lockerer', hrok:'Verstanden', plus:'Länger fahren'};
/* Knöpfe, die den Plan ändern (bzw. den Verschiebe-Dialog öffnen): höchstens einer pro Tag */
const CO_PLAN = ['rest', 'reent', 'recw', 'mv', 'light', 'easy', 'mvtest', 'mvmiss', 'neck', 'calmer', 'plus'];
function coRule(pk){
  if (!pk) return null;
  const I = pk._i, e = pk.einheit, dt = pk.datentage, w = pk.wetter, ill = I.ill, t = I.t, x = S.plan[t] || {};
  const R = (id, kn, o) => ({id, kn:kn || null, calm:false, ...(o || {})});
  /* R0: krank, erkältet, verletzt (ruhiger Modus). F50: „Heute geht es wieder“ bei krank erst ab Tag +1 (24 h fieberfrei), bei erkältet ab Tag 0 */
  if (ill.lv === 'sick') return R('R0k', 'ack', {calm:true, k:ill.k || 0, kn3:ill.k >= 1 ? 'well' : null});
  if (ill.inj || (x.feel === 'inj' && !ill.injOk)) return R('R0v', e && !I.xAd && !I.done ? 'rest' : null, /* F51 (Teil 6): nach der Fahrt kein „Ruhetag“-Knopf, die Einheit bleibt */ {calm:true, kn2:'ok', wann:ill.inj ? ill.wann : 0});
  /* C-ERK: Eintrag gestern/vorgestern, heute nicht angepasst → „An Erkältung anpassen“ (§6.8) */
  if (ill.lv === 'neck') { const adj = !e || I.xAd || I.done || x.feel === 'neck' || e.eventTag; return R('R0e', adj ? 'ack' : 'neck', {calm:true, kn2:adj ? null : 'ack', erkNeu:!adj, kn3:'well'}); }
  /* F50, R0g: gesund gemeldet, lockere Tage laufen noch (bis Tag +2): kurz erklären, warum es locker bleibt */
  if (ill.wellOk && ddiff(ill.wellOk.last, iso(0)) <= 2) return R('R0g', 'ack', {calm:true, lv:ill.wellOk.lv, last:ill.wellOk.last, kn3:S.coach && S.coach.well === iso(0) ? 'unwell' : null});
  /* VL-4: erste Fahrt nach „Heute geht es wieder“ besser locker */
  if (ill.injOk && !I.fertig && e && e.hart && !e.test && !e.eventTag && !I.xAd) return R('VL4', 'easy');
  const lim = I.evDay || I.taper;
  /* R1: Pause ab 7 Tagen (gapInfo prüft Planlaufzeit, Urlaub, bereits beantwortet) */
  if (!lim && I.gap) return R('R1', 'reent', {calm:true, lage:I.gap.g});
  /* R2: mindestens zwei Überlastungszeichen, ab Tag 14, nächste Woche noch keine Erholungswoche */
  if (!lim && dt >= 14 && (I.ovl.length >= 2 || (aeN14() >= 2 && !I.rec)) && !((S.p.recW || []).includes(S.wk + 1)) && !(S.ovlSeen && S.ovlSeen > iso(-7))) return R('R2', 'recw', {calm:true});
  const yd = I.yd;
  if (!e) {
    /* R10b auch am freien Tag (E-R10b: „heute ist frei geplant“), nicht im Tapering und nicht am Eventtag */
    /* F50: Puls-Hinweis am Ruhetag nur als Text */
    if (I.hs && !I.evDay) return coR4p(pk, pk.morgen.k.filter(k => k === 'hr' || k === 'hrv'));
    const r10 = !lim ? coR10(pk) : null; if (r10 && r10.id === 'R10b') return r10;
    if (I.fit && !I.evDay) return R('R5f', null, {fv:'rest'});
    return R('RT', null);
  }
  /* F73: Einheit von heute erledigt: keine Empfehlung für heute mehr (R3 bis R10, Befindensfrage), nur der Befund zum Puls bleibt */
  if (I.fertig) return I.hs && !I.evDay ? coR4p(pk, pk.morgen.k.filter(k => k === 'hr' || k === 'hrv')) : R('OK', null);
  /* R3: Gewitter oder Sturmböen, nur draußen, nur mit frischer Vorhersage (W-6) */
  if (e.draussen && w && w.src === 'api' && I.wxOk && ((w.boeen != null && w.boeen >= 60) || w.gewitter === true)) return R('R3', I.evDay ? null : 'mv', {wx:true});
  /* F42: heute schon automatisch entlastet (aeApply) → dieselbe Regel ohne Knopf und ohne Vorschlags-Satz; Pause, Überlastung und
     Gewitter (R1–R3) gehen vor */
  /* F50: mit Puls-Signal hängt die Karte den Fahrt-Satz an (hs), die Automatik selbst entscheidet ohne das Signal (aeRun) */
  const ae = typeof aeHeute === 'function' ? aeHeute() : null; if (ae) return R(ae.r, null, {auto:true, mk:pk.morgen.k, why:aeYdWhy(ae.g), hs:I.hs || null});
  /* R4: auffällige Morgenwerte vor harter oder langer Einheit (Tag 0–6: nur Schlaf) */
  const mk = dt < 7 ? pk.morgen.k.filter(k => k === 'sleep') : pk.morgen.k;
  /* F50, R4p: Puls bei gleicher Leistung höher als sonst (nach R0–R3 und automatischer Entlastung, vor R4/R5; im Tapering mit
     Knopf, E2, nicht am Eventtag und nicht bei der Aktivierung). Morgenwerte (Ruhepuls, HRV) heben auf Stufe 2. Greift R4b mit
     mindestens zwei Morgenzeichen, bleibt R4b (samt Automatik und Schlaf im Text) und bekommt den Fahrt-Satz (3.8). */
  if (I.hs && !I.evDay) {
    if (!lim && (e.hart || e.lang) && !e.test && !I.xAd && mk.length >= 2) return R('R4b', 'easy', {mk, hs:I.hs});
    return coR4p(pk, pk.morgen.k.filter(k => k === 'hr' || k === 'hrv'));
  }
  /* F95: Fitness-Check so kurz nach einem gefahrenen Zwift-Rennen: verschieben; ist der Vorschlag zum Rennen offen, nur der Satz */
  if (!lim && e.test && !I.xAd && !I.done) { const z = zwfCheckHeute(); if (z) return R('R4c', zwfVOffen() ? null : 'mvtest', {zwf:z, mk}); }
  if (lim) return I.fit && !I.evDay ? R('R5f', null, {fv:'taper'}) : R(I.evDay ? 'EV' : 'TP', null);
  if ((e.hart || e.lang) && !I.xAd && mk.length) {
    if (e.test) return R('R4c', 'mvtest', {mk});
    if (mk.length >= 2 || ['tired', 'heavy'].includes(pk.befinden)) return R('R4b', 'easy', {mk});
    return R('R4a', 'light', {mk});
  }
  /* R5: Befinden schon eingetragen und angepasst */
  if (['tired', 'heavy'].includes(pk.befinden) && I.xAd) return R('R5', null);
  /* R6: Form sehr niedrig (Zahl nur intern), ab Tag 84 (Entscheidung C), ohne Datenlücke, nicht in der Erholungswoche */
  const f = pk.form;
  if (f && f.frische != null && dt >= 84 && !I.lucke && !I.rec && HARD.includes(e.t) && !I.xAd && (f.frische < -30 || (f.frische < -25 && (pk.morgen.n > 0 || pk.befinden === 'tired' || I.lastUnder)))) return R('R6', 'easy');
  /* R7: harter Vortag, heute hart */
  if (yd.hard && HARD.includes(e.t) && !I.xAd) return yd.prop ? R('R7p', null, {why:yd.hard, ...(yd.zwf ? {zwf:yd.zwf} : {})}) : R('R7', 'easy', {why:yd.hard});
  /* R8: Hitze ab 28 °C vor harter/langer Einheit oder Check */
  if (w && w.src === 'api' && I.wxOk && w.tmax >= HEAT_T && (e.hart || e.lang || e.test)) return R('R8', 'mv', {wx:true});
  /* R9: Kälte oder Nässe bei Kälte, draußen: nur Hinweis */
  if (e.draussen && w && w.src === 'api' && w.gefuehlt != null && (w.gefuehlt < 3 || (w.nass && w.gefuehlt < 5))) return R('R9', null, {wx:true});
  /* F50, R5f: „Fit und motiviert“: am harten Tag wie geplant, in der Erholungswoche beim Plan bleiben, an lockeren Grundlagetagen
     das Angebot „+15–30 Min.“ (Fachregeln Teil 2) */
  if (I.fit) { const fa = coFitArt(pk); if (fa) return R('R5f', fa.kn || null, fa); }
  /* R10: gestern verpasst */
  const r10 = coR10(pk); if (r10) return r10;
  /* R5a: kein Befinden eingetragen (nur Frage, kein Vorschlag) */
  if (!pk.befinden && !S.done[t] && !I.xAd && !(I.act && CO_PLAN.includes(I.act.k))) return R('R5a', 'feel'); /* nach angenommenem Vorschlag keine Frage mehr */
  return R('OK', null);
}
function coR10(pk){
  const I = pk._i, yd = I.yd, t = I.t, e = pk.einheit; if (I.done || !yd.miss || /* F73: heute schon gefahren (auch mit offenem Rückweg oder als Zusatzfahrt am Ruhetag): kein Nachholen heute */ !yd.sameWeek || t < 1) return null;
  if (!yd.missHard) return e ? {id:'R10a', kn:null, calm:false} : null;
  if (yd.test || yd.miss2 || I.r10w === S.wk || I.ill.injOk || (e && (paHard(S.plan[t]) || e.test || e.lang))) return null;
  /* freier Tag nur, wenn er verfügbar ist und die Zeit reicht */
  if (!e && (!(S.p.avail || [])[t] || capOf(S.p, t) < (yd.m || 0))) return null;
  try { if (mvCheck(t - 1, t, 'swap').warns.length) return null; } catch (er) { elog(er); return null; }
  return {id:'R10b', kn:'mvmiss', calm:false, frei:!e};
}
/* Karten mit derselben Regel ausblenden (Entscheidung D) */
let coMemo = null;
const coOn = () => !(S.coach && S.coach.on === false); /* Coach ist standardmäßig an, aus nur nach bewusstem Ausschalten */
function coPrep(){ coMemo = null; if (!coOn() || !S.p || !hasStarted(S.p)) return null; try { const pk = coPack(), r = coRule(pk);
  /* 18c: mit eingeschalteter KI dasselbe 18b-Ergebnis plus Paket v3; ein für diese Lage gespeicherter KI-Spruch ersetzt nur den Spruch (coKiZeigen) */
  const kiOn = r && coKiOn(), ki = kiOn && !r.calm ? coKiPrep(pk, r) : null, rep = ki ? ki.rep : r ? coReport(pk, r) : null;
  if (rep && (rep.insight || rep.einheit)) { coMemo = {pk, r, rep, ki:ki || (kiOn ? {st:'ruhig'} : null)}; if (ki) coKiZeigen(coMemo); } } catch (e) { elog(e); coMemo = null; } return coMemo; } /* nur mit fertigem Bericht blenden andere Karten sich aus */
/* F61: Ist der Coach auf „Heute“ ausgeblendet, blendet sich keine andere Karte seinetwegen aus */
const coHide = id => { try { return !!(coMemo && coMemo.r && !hsAusL().includes('coach') && (coMemo.r.id === id || (id === 'R4' && /^R4/.test(coMemo.r.id)))); } catch (e) { elog(e); return false; } };
/* Knopf beim Tipp: Regel neu prüfen (V2), Schnappschuss vorher (V1), Herkunft Coach markieren (B3) */
function coTake(kn){
  const pk = coPack(), r = coRule(pk), t = todayIdx(), today = iso(0);
  S.coach = S.coach || {};
  if (!r || (r.kn !== kn && r.kn2 !== kn && r.kn3 !== kn && kn !== 'keep')) { coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
  const plan = CO_PLAN.includes(kn);
  if (plan && pk._i.act && !/^R0/.test(r.id)) { coMsg = 'Der Vorschlag ist nicht mehr aktuell.'; return render(); }
  coMsg = '';
  /* F50: Gesundmeldung und „Verstanden“ beim Puls-Hinweis ändern den Plan nicht und zählen nicht als Knopf des Tages */
  if (kn === 'well') { coWellSet('kn'); save(); return render(); }
  if (kn === 'unwell') { coWellUndo(); save(); return render(); }
  if (kn === 'hrok') { if (r.hs) S.coach.hr = {...(S.coach.hr || {}), id:r.hs.id, ack:r.hs.id}; save(); return render(); }
  if (kn === 'feel') { heroTab = 'feel'; render(); try { dykFocus(null, '.feelb'); } catch (e) { elog(e); } return; }
  const mvK = kn === 'mv' || kn === 'mvtest' || kn === 'mvmiss';
  if (!mvK) S.coach.act = {d:today, r:r.id, k:kn}; /* Verschieben zählt erst, wenn es im Dialog ausgeführt wird (mvDo) */
  const run = f => coRun('Vom Coach vorgeschlagen: ' + CO_KN[kn], f);
  if (kn === 'keep' || kn === 'ack') { if (r.id === 'R2') S.ovlSeen = iso(0); if (r.id === 'R5f' && kn === 'keep') S.coach.fitNoP = today; save(); return render(); }
  if (kn === 'ok') { S.coach.inj = {...(S.coach.inj || {}), ok:today}; save(); return render(); }
  if (kn === 'rest') { run(() => feelDay(t, 'inj')); render(); return; }
  if (kn === 'neck') { run(() => feelDay(t, 'neck')); render(); return; }
  if (kn === 'light') { run(() => feelDay(t, 'tired')); if (S.plan[t]) { S.plan[t].coSrc = 1; save(); } render(); return; }
  if (kn === 'calmer') { run(() => coHrEase(t, r.st)); render(); return; }
  if (kn === 'plus') { coRun('Vom Coach vorgeschlagen: ' + coFitPlusLbl(r), () => coFitPlusDo(t, r)); render(); return; }
  if (kn === 'easy') { run(() => easyDay(t)); if (S.plan[t]) { S.plan[t].coSrc = 1; save(); } render(); return; }
  if (kn === 'recw') { S.ovlSeen = iso(0); run(() => addRecW()); render(); return; }
  if (kn === 'reent') { run(() => reentGo()); render(); return; }
  if (mvK) { mvAskGo(kn === 'mvmiss' ? t - 1 : t); if (mvAsk) { mvAsk.co = kn; mvAsk.cor = r.id; render(); } return; }
  render();
}
let coMsg = '';
/* Gemeinsamer Ablauf für Coach-Knöpfe (coTake) und Wünsche (F41, coWuDo): ein Schnappschuss mit Herkunft, der innere der
   aufgerufenen Funktion entfällt (bkMute). Schnappschuss nur bei echter Änderung: ändert die Funktion nichts, wird er
   verworfen und die vorige Leiste bleibt. Ergebnis: true, wenn sich etwas geändert hat. */
function coRun(why, f){
  const sig = () => JSON.stringify([S.plan, S.p && S.p.recW, S.p && S.p.reent, S.ov, S.blocked, S.p && S.p.recMv]); /* F54 Teil 2: auch die verschobene Erholungswoche */
  const u0 = bkUndo, s0 = sig(); let pr = null; try { pr = bkPre(why); } catch (e) { elog(e); } const mine = bkUndo; bkMute = true; try { f(); } finally { bkMute = false; }
  const ch = sig() !== s0;
  if (!ch && mine && mine !== u0) { bkUndo = u0; try { Promise.resolve(pr).then(() => bkDel(mine.k)).catch(e => elog(e)); } catch (e) { elog(e); } }
  return ch;
}
