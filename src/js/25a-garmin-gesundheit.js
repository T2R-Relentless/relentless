/* ---------- F55: Gesundheitswerte aus Garmin Connect, Teil 1: Daten und Regeln (Präfix hg) ----------
   Grundlagen: claude/plan-garmin-gesundheit.md (Speicher, Festlegungen), claude/garmin-gesundheit-fachregeln.md (Grenzen, Stufen),
   claude/garmin-gesundheit-datenvertrag.md (Felder). Die Ansicht folgt in 25b.
   Speicher, Teil des Zustands und damit der Sicherungsdatei (ältere Sicherungen ohne diese Felder laden wie bisher):
   S.hgOk = {at, v:1}  Zustimmung. Ohne sie gibt es nie einen Abruf und nie eine Einschätzung.
   S.hg = {v:1, last, tryAt, lu, fa, fz, d:{'JJJJ-MM-TT':{sl, hv, rh, rm, st, bx, bn, re, ox, sp, kg, vo}}}, höchstens 365 Tage
     sl Schlaf (Min.), hv HFV-Nachtwert (ms), rh Ruhepuls, rm:1 Ruhepuls gleich Tagesminimum (gilt als fehlend), st Stress im Mittel,
     bx/bn Body Battery höchster/niedrigster Wert, re Atemzüge, ox SpO2 (beide Tagesmittel), sp Schritte, kg Gewicht, vo VO2max Rad,
     fa Fitnessalter. Nachtwerte stehen am Tag des Aufwachens. Fehlendes fehlt, es steht nie 0 da (Ausnahme F57: Dauern und Zähler, hgGruppe).
     F57, nur zur Ansicht (HG_ANS, Kürzel bei HG_GR): bw, bs am Tag des Aufwachens, bc/bd und Stressdauern xr…xu, Intensitätsminuten im/iv
     am Kalendertag, Schlafphasen pt/pl/pr/pw, aw, ss, sb an der Nacht wie sl. Die Tageskurve der Body Battery steht nie im Speicher (hgKurve).
     last letzter gelungener Abruf, tryAt letzter Versuch (ms), lu: ab diesem Tag fehlte zuletzt ein Teil der Nachtwerte,
     fz Einschätzung von heute, bevor die Einheit erledigt war (danach eingefroren), act und kq siehe 25b,
     lz {d, n}: Abrufe von heute, nach denen noch Nachtwerte fehlten (Abstand 1, 2, 4 Std.), ln: Abrufe in Folge mit fehlendem Teil
     (nach 3 wird der Zeitraum nicht mehr nachgefordert).
   S.hgKi = {at, v:1}  eigene Zustimmung: Wörter zur Einschätzung an den KI-Coach (25c). Standard: keine.
   Schnappschüsse im Gerät (29), eine Regel: Wiederherstellen übernimmt hg, hgOk, hgKi und gmBed immer vom Stand von jetzt
   (hgSnapFuer); ein Schnappschuss fasst Gesundheitswerte und Zustimmungen nie an. Einzige Ausnahme: S.hg.act wird dabei gelöscht,
   weil es den Plan beschreibt (nach „Rückgängig“ erscheint der Vorschlag wieder). hgWeg löscht die Felder zusätzlich aus den
   Schnappschüssen in IndexedDB (hgSnapWeg), auch bei „Alles zurücksetzen“. Eine selbst geladene Sicherungsdatei bringt alles mit.
   Garmin-Werte stehen nie in S.mo. Die Automatik (aeRun) rechnet in hgOhne() und sieht sie nicht. */
const HG_TAGE = 365, HG_ERST = 90, HG_MINN = 14, HG_STD = 36e5;
/* Abstand der Abrufe tagsüber mit Uhr, wenn die Nacht schon vollständig ist (nur Tageswerte; Rückstufung für leere Versuche gilt hier nicht) */
const HG_TAG_MS = 15 * 60e3; /* Nutzerentscheidung: 15 Minuten */
const HG_GR = {sl:[120, 840], hv:[5, 250], rh:[30, 120], st:[1, 100], bx:[1, 100], bn:[1, 100], re:[4, 40], ox:[50, 100], sp:[1, 200000], kg:[30, 250], vo:[10, 100], fa:[5, 120],
  /* F57, nur zur Ansicht (claude/garmin-gesundheit-fachregeln.md, Abschnitt F57): Body Battery Aufwachwert, Laden im Schlaf (mit Vorzeichen),
     geladen/entladen am Tag; Schlafphasen tief/leicht/REM/wach (Min.), Aufwachen, Schlafwert (Garmin), Schlafbedarf (Min.);
     Stressdauer je Stufe Ruhe/niedrig/mittel/hoch/Aktivität/keine Messung (Min.); Intensitätsminuten mäßig/intensiv */
  bw:[5, 100], bs:[-100, 100], bc:[0, 200], bd:[0, 200], pt:[0, 840], pl:[0, 840], pr:[0, 840], pw:[0, 840], aw:[0, 60], ss:[1, 100], sb:[240, 720],
  xr:[0, 1500], xl:[0, 1500], xm:[0, 1500], xh:[0, 1500], xa:[0, 1500], xu:[0, 1500], im:[0, 1440], iv:[0, 1440]};
/* Felder je Tag in S.hg.d; HG_ANS: nur Ansicht, nie in Einschätzung, Plan oder Coach-Paket */
const HG_ANS = ['bw', 'bs', 'bc', 'bd', 'pt', 'pl', 'pr', 'pw', 'aw', 'ss', 'sb', 'xr', 'xl', 'xm', 'xh', 'xa', 'xu', 'im', 'iv'];
const HG_FELD = ['sl', 'hv', 'rh', 'st', 'bx', 'bn', 're', 'ox', 'sp', 'kg', 'vo', ...HG_ANS];
const HG_PH = ['pt', 'pl', 'pr', 'pw'], HG_SX = ['xr', 'xl', 'xm', 'xh', 'xa', 'xu'];
/* Gruppen eines Tages prüfen (Fachregel F57): Dauern und Zähler dürfen 0 sein, aber nur, wenn derselbe Tag einen anderen Wert der Gruppe
   größer 0 hat; Stressdauern nur mit Stress-Tagesmittel (st) und zusammen höchstens 1500 Min.; Intensitätsminuten zusammen höchstens 1440;
   Schlafphasen und Aufwachen nur mit Schlafdauer. Was nicht passt, fällt als Gruppe weg. Ändert e. */
function hgGruppe(e){
  const weg = L => L.forEach(k => { delete e[k]; }), da = L => L.filter(k => e[k] != null), sum = L => da(L).reduce((a, k) => a + e[k], 0);
  /* Ruhepuls nur, wenn es wirklich einer ist: am selben Tag gültiger Schlaf und nicht das Tagesminimum (rm), gleich ob aus restingValue
     oder restingHeartRate (rr). Sonst setzt Garmin den kleinsten Puls des Tages ein, ohne Uhr den einer Fahrt: weg, überall. */
  /* Merker rx (Fehlerkorrektur nach F62): Ruhepuls verworfen, an einem Tag mit Uhr-Wert. Nur fürs Wort „ohne Schlaf“ auf Heute, nie ein Wert. */
  if (e.rh != null && (e.sl == null || e.rm)) { if (e.sl != null || e.st != null || e.hv != null) e.rx = 1; weg(['rh', 'rm', 'rr']); }
  if (e.rh == null) weg(['rm', 'rr']); else delete e.rx;
  if (e.st == null && e.sl == null && e.hv == null) delete e.rx;
  /* Werte, die ohne Uhr entstehen können (aus Fahrten oder Garmins Schätzung), nur an Tagen mit Uhr-Wert (Stress-Tagesmittel, Schlaf oder HFV) */
  if (e.st == null && e.sl == null && e.hv == null) weg(['bx', 'bn', 'bc', 'bd', 'bw', 'bs', 're', 'ox', 'sp', 'im', 'iv']);
  if (e.st == null || sum(HG_SX) > 1500 || !da(HG_SX).some(k => e[k] > 0)) weg(HG_SX);
  if (sum(['im', 'iv']) > 1440) weg(['im', 'iv']);
  if (e.sl == null || !da(HG_PH).some(k => e[k] > 0)) weg(HG_PH);
  if (e.sl == null) weg(['aw']);
  if (da(['bc', 'bd']).length && !da(['bc', 'bd']).some(k => e[k] > 0)) weg(['bc', 'bd']);
  return e;
}
const HG_KERN = ['sl', 'hv', 'rh'];
const HG_ST = ['bereit', 'ruhig', 'erholung'];
let hgBusy = false, hgMsg = null, hgGen = 0, hgRein = null, hgAus = 0, hgKurve = null; /* hgKurve: Body Battery der letzten 24 Std. aus dem letzten Abruf, nur im Arbeitsspeicher */

/* ---------- Säubern ---------- */
/* Wert k prüfen: Zahl (auch als Text) in den Grenzen, sonst null */
function hgV(k, v){ const n = secNum(v), g = HG_GR[k]; return typeof n === 'number' && g && n >= g[0] && n <= g[1] ? Math.round(n * 10) / 10 : null; }
const hgTagOk = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && addD(d, 0) === d;
/* Tag des Aufwachens aus dem Schlafende: ms (Garmin verschlüsselt dort die Ortszeit als UTC) oder ISO-Text in Ortszeit */
function hgEndeTag(e){
  const t = typeof e === 'number' ? String(e) : typeof e === 'string' ? e.trim() : '';
  const d = /^\d{13}$/.test(t) ? new Date(+t).toISOString().slice(0, 10) : /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(t) ? t.slice(0, 10) : ''; return hgTagOk(d) ? d : null;
}
/* Antwort des Vermittlers → {d:{Tag:{…}}, fa, ohne}. ohne: Nächte ohne lesbares Schlafende; sie zählen nicht, weil der Tag unsicher ist */
function hgLies(j, von, bis){
  const out = {d:{}, fa:null, ohne:0}, L = k => (j && typeof j === 'object' && Array.isArray(j[k]) ? j[k] : []).filter(x => x && typeof x === 'object' && !Array.isArray(x) && (k === 'alter' || typeof x.d === 'string'));
  const setz = (d, k, v) => { if (v == null || !hgTagOk(d) || d < von || d > bis) return false; (out.d[d] = out.d[d] || {})[k] = v; return true; };
  const nacht = {};
  L('schlaf').forEach(x => {
    const s = secNum(x.s), v = typeof s === 'number' && s <= HG_GR.sl[1] * 60 ? hgV('sl', Math.floor(s / 60)) : null; if (v == null || !hgTagOk(x.d)) return;
    const w = hgEndeTag(x.e); if (!w) { out.ohne++; return; } if (Math.abs(ddiff(x.d, w)) > 1) return;
    nacht[x.d] = w; if (!(out.d[w] && out.d[w].sl >= v) && setz(w, 'sl', v)) {
      /* F57: Phasen und Aufwachen gehören zur selben (längsten) Nacht */
      const o = out.d[w]; HG_PH.concat('aw').forEach(k => delete o[k]); [['pt', x.pt], ['pl', x.pl], ['pr', x.pr], ['pw', x.pw]].forEach(([k, q]) => { const n = secNum(q); if (typeof n === 'number') setz(w, k, hgV(k, Math.round(n / 60))); });
      ['aw', 'ss'].forEach(k => setz(w, k, hgV(k, x[k]))); const sb = secNum(x.sb); if (typeof sb === 'number') setz(w, 'sb', hgV('sb', sb)); }
  });
  /* HFV gehört zur selben Nacht wie der Schlaf mit demselben Garmin-Datum */
  const hv = L('hfv'); [false, true].forEach(m => hv.forEach(x => { if (!!nacht[x.d] === m) setz(nacht[x.d] || x.d, 'hv', hgV('hv', x.v)); }));
  L('tage').forEach(x => { ['rh', 'st', 'bx', 'bn', 're', 'ox', 'sp', 'bc', 'bd', 'im', 'iv', ...HG_SX].forEach(k => setz(x.d, k, hgV(k, x[k]))); if (x.rm && out.d[x.d] && out.d[x.d].rh != null) out.d[x.d].rm = 1; });
  /* F57: Einzeltag (heute, gestern); ein ausdrücklicher Ruhepuls (rr) geht dem Wert der Tagesübersicht vor */
  /* restingHeartRate (rr) hebt das Kennzeichen „Tagesminimum“ nur auf, wenn er sich vom minHeartRate derselben Antwort unterscheidet;
     sonst bleibt der Wert der Tagesübersicht. Ob er zählt, entscheidet wie immer der Schlaf am selben Tag (hgGruppe). */
  L('tag').forEach(x => { ['bw', 'bs'].forEach(k => setz(x.d, k, hgV(k, x[k]))); const rr = hgV('rh', x.rr), rn = secNum(x.rn), o = out.d[x.d];
    if (rr == null || typeof rn !== 'number' || rr === rn || (o && o.rh != null && !o.rm)) return; if (setz(x.d, 'rh', rr)) { out.d[x.d].rr = 1; delete out.d[x.d].rm; } });
  /* Body-Battery-Kurve: nur [ms, Wert], höchstens 100 Punkte; bleibt im Arbeitsspeicher */
  const ku = (j && Array.isArray(j.kurve) ? j.kurve : []).filter(q => Array.isArray(q) && typeof q[0] === 'number' && q[0] > 1e12 && q[0] < 1e13 && typeof q[1] === 'number' && q[1] >= 0 && q[1] <= 100).slice(-100).map(q => [q[0], Math.round(q[1])]); if (ku.length) out.kurve = ku;
  L('vo2').forEach(x => setz(x.d, 'vo', hgV('vo', x.v)));
  L('gewicht').forEach(x => { const n = secNum(x.v); setz(x.d, 'kg', hgV('kg', n > 1000 ? n / 1000 : n)); }); /* über 1000: Gramm */
  const a = L('alter')[0]; if (a) out.fa = hgV('fa', a.v);
  return out;
}
/* Neue Werte über die alten legen. Was Garmin gerade nicht liefert, bleibt stehen. */
function hgMisch(alt, neu){
  const d = {...alt}; Object.keys(neu).forEach(k => { const a = {...(d[k] || {})}; if (neu[k].rh != null) { delete a.rm; delete a.rr; delete a.rx; } if (neu[k].sl != null) HG_PH.concat('aw', 'rx').forEach(f => delete a[f]); d[k] = {...a, ...neu[k]}; }); return d;
}
/* Fachregel (Fehlerkorrektur Abruf tagsüber): Nachtwerte von heute vollständig? Schlaf, HFV und Ruhepuls gültig (Ruhepuls ohne Tagesminimum);
   ohne HFV-Gerät (keine HFV in 14 Tagen) zählt HFV nicht. Dann bleiben sie für den Tag fest (nicht, solange ein gescheiterter Teil
   nachgefordert wird, lu). */
function hgNachtFest(d, t){
  const x = d && d[t]; if (!x || hgV('sl', x.sl) == null || hgWert(d, t, 'rh') == null) return false;
  if (hgStufe(d, t).w.rh.lv === 2) return false; /* deutlich auffälliger Ruhepuls: noch nicht fest, Garmin korrigiert ihn manchmal (wie hgOffen) */
  return hgV('hv', x.hv) != null || !Object.keys(d).some(k => k >= addD(t, -14) && k <= t && d[k] && d[k].hv != null);
}
/* Nachtwerte eines Tages (mit Merkern und Schlafphasen) aus dem alten Stand in den neuen übernehmen; Tageswerte bleiben neu */
function hgNachtBehalt(alt, d, t){
  const a = alt[t] || {}, e = {...(d[t] || {})}; ['sl', 'hv', 'rh', 'rm', 'rr', 'rx', 'aw', 'ss', 'sb'].concat(HG_PH).forEach(f => { if (a[f] != null) e[f] = a[f]; else delete e[f]; }); return {...d, [t]:e};
}
/* Uhr-Wert heute oder gestern (Stress-Tagesmittel, Schlaf oder HFV): ohne ihn keine Body-Battery-Kurve, sie kann ohne Uhr entstehen */
const hgUhrTag = (d, tag) => [tag, addD(tag, -1)].some(k => { const x = d && d[k]; return !!x && (x.st != null || x.sl != null || x.hv != null); });
/* F57, Regel Ruhepuls: alle Tage säubern (hgGruppe), damit nie ein unechter Ruhepuls oder ein Fahrtwert gespeichert bleibt */
function hgPutz(d){ const o = {}; Object.keys(d).forEach(k => { const e = hgGruppe({...d[k]}); if (Object.keys(e).length) o[k] = e; }); return o;
}
/* Auf 365 Tage kürzen (heute eingeschlossen; ein Tag voraus bleibt, etwa nach einer Reise nach Westen) */
function hgKurz(d, tag){ const a = addD(tag, 1 - HG_TAGE), b = addD(tag, 1), o = {}; Object.keys(d).sort().forEach(k => { if (k >= a && k <= b) o[k] = d[k]; }); return o; }
/* Gespeicherten Stand prüfen (Sicherungsdatei, älterer oder beschädigter Speicher): nur bekannte Felder in ihren Grenzen */
function hgNorm(o){
  const r = {v:1, d:{}}; if (!o || typeof o !== 'object' || Array.isArray(o)) return r;
  ['last', 'tryAt'].forEach(k => { const n = secNum(o[k]); if (typeof n === 'number' && n > 0 && n < 8e15) r[k] = n; });
  if (hgTagOk(o.lu)) r.lu = o.lu;
  if (o.lz && typeof o.lz === 'object' && hgTagOk(o.lz.d) && o.lz.n >= 1 && o.lz.n <= 99) r.lz = {d:o.lz.d, n:Math.round(o.lz.n)};
  if (o.ln >= 1 && o.ln <= 99) r.ln = Math.round(o.ln);
  const fa = hgV('fa', o.fa); if (fa != null) r.fa = fa;
  const f = o.fz; if (f && typeof f === 'object' && hgTagOk(f.d) && HG_ST.includes(f.st) && typeof f.g === 'string' && /^[a-zA-Z]{1,20}$/.test(f.g) && f.z >= 4 && f.z <= 8) {
    const auf = (Array.isArray(f.auf) ? f.auf : []).filter(k => HG_KERN.includes(k)); r.fz = {d:f.d, st:f.st, g:f.g, z:Math.round(f.z), wert:HG_KERN.includes(f.wert) ? f.wert : null, n:auf.length, auf, kf:!!f.kf, hoch:!!f.hoch}; }
  if (o.act && typeof o.act === 'object' && hgTagOk(o.act.d) && /^[a-z]{1,10}$/.test(o.act.k)) r.act = {d:o.act.d, k:o.act.k};
  if (hgTagOk(o.kq)) r.kq = o.kq;
  const d = o.d && typeof o.d === 'object' && !Array.isArray(o.d) ? o.d : {}, q = {};
  Object.keys(d).forEach(k => { const x = d[k]; if (!hgTagOk(k) || !x || typeof x !== 'object') return; const e = {};
    HG_FELD.forEach(f => { const v = hgV(f, x[f]); if (v != null) e[f] = v; });
    if (x.rm && e.rh != null) e.rm = 1; if (x.rr && e.rh != null) e.rr = 1; if (x.rx === 1 && e.rh == null) e.rx = 1; hgGruppe(e); if (Object.keys(e).length) q[k] = e; });
  r.d = hgKurz(q, iso(0)); return r;
}

/* ---------- Zugriff ---------- */
const hgOk = () => !!(S.hgOk && typeof S.hgOk === 'object' && S.hgOk.v === 1);
/* Gespeicherter Stand, einmal je geladenem Zustand geprüft. Ohne Daten ein leerer Stand, der nicht gespeichert wird. */
function hgSt(){ if (!S.hg) return {v:1, d:{}}; if (S.hg !== hgRein) { S.hg = hgNorm(S.hg); hgRein = S.hg; } return S.hg; }
/* Während fn gibt es keine Garmin-Gesundheitswerte (hgHeute liefert null). Schirmt die Automatik ab (48i, aeRun). */
function hgOhne(fn){ hgAus++; try { return fn(); } finally { hgAus--; } }
/* Nur Werte und Zustimmung löschen, gespeichert wird beim Aufrufer. Ein laufender Abruf schreibt danach nichts mehr. */
function hgWeg(){ delete S.hg; delete S.hgOk; delete S.hgKi; delete S.hgHw; try { coDaHgWeg(); } catch (e) { elog(e); } /* F63: Schlaf, HRV, Ruhepuls an die KI */ hgRein = null; hgKurve = null; hgMsg = null; hgBusy = false; hgGen++; hgSnapWeg().catch(e => elog(e)); }
/* ---------- Schnappschüsse im Gerät ---------- */
/* F63: Zustimmungen je Datenart (coDa) und Notizen (nz) ebenso immer vom Stand von jetzt */
const HG_SNAP = ['hg', 'hgOk', 'hgKi', 'gmBed', 'coDa', 'nz', 'si', 'kl', 'klAus']; /* F65: Zustimmung zur Spracheingabe ebenso; F80: gezählte Kohlenhydrate (32b), Gelöschtes kommt nicht zurück */
/* Zustand eines Schnappschusses v für das Wiederherstellen: Gesundheitswerte und Zustimmungen immer vom Stand von jetzt, ohne act */
function hgSnapFuer(v){
  if (typeof v.state !== 'string') return v.state; const mit = {}; HG_SNAP.forEach(k => { if (S[k] != null) mit[k] = S[k]; });
  if (mit.hg && mit.hg.act) { mit.hg = {...mit.hg}; delete mit.hg.act; } return hgSnapState(v.state, mit);
}
/* Zustand eines Schnappschusses (Text) ohne Gesundheitswerte und Zustimmungen; mit: stattdessen diese Felder aus diesem Zustand */
function hgSnapState(txt, mit){
  try { const o = JSON.parse(txt); if (!o || typeof o !== 'object' || Array.isArray(o)) return txt; let ch = false;
    HG_SNAP.forEach(k => { if (k in o) { delete o[k]; ch = true; } if (mit && mit[k] != null) { o[k] = mit[k]; ch = true; } }); return ch ? JSON.stringify(o) : txt; } catch (e) { elog(e); return txt; }
}
/* Nach Widerruf oder Trennen: Werte und Zustimmungen aus allen Schnappschüssen im Gerät entfernen, den Spiegel sofort erneuern */
async function hgSnapWeg(){
  try { if (typeof indexedDB === 'undefined') return 0; let n = 0; const all = await bkAll();
    for (const [k, v] of all) { if (!String(k).startsWith('snap:') || !v || typeof v.state !== 'string') continue; const st = hgSnapState(v.state); if (st !== v.state) { await bkPut(k, {...v, state:st}); n++; } }
    if (!hgOk()) await bkMirror(); return n; } catch (e) { elog(e); return 0; }
}
/* Der Text vor der Zustimmung nennt Garmins Bedingungen, deshalb gilt der Hinweis damit als bestätigt (S.gmBed, 25c) */
function hgZustimmen(){ S.hgOk = {at:Date.now(), v:1}; S.hgHw = {at:Date.now()}; /* F57: der Text vor der Zustimmung nennt die weiteren Werte schon */ if (!gmBedOk()) S.gmBed = {at:Date.now(), v:1}; save(); return hgSync(); }
function hgWiderruf(){ hgWeg(); save(); render(); }

/* ---------- Abruf ---------- */
const hgKann = () => hgOk() && gmMode() === 'web' && !gmInClaude() && !!gmKey() && gmBedOk(); /* gmBedOk: Hinweis zu Garmins Bedingungen bestätigt (25c) */
/* Erster Tag des nächsten Abrufs: beim ersten Mal 90 Tage, danach ab dem letzten Abruf, mindestens der Vortag (heutige Werte
   waren da noch unvollständig), dazu fehlende Nächte der letzten 7 Tage (Uhr später abgeglichen) und zuletzt gescheiterte Teile */
function hgVon(){
  const h = hgSt(), ab = iso(1 - HG_ERST); if (!h.last) return ab;
  let v = iso(-1); const l = lstr(new Date(h.last)); if (l < v) v = l; if (h.lu && h.lu < v) v = h.lu;
  for (let k = 2; k <= 7; k++) if (!h.d[iso(-k)] || h.d[iso(-k)].sl == null) v = v < iso(-k) ? v : iso(-k);
  return v < ab ? ab : v;
}
/* Letzter Punkt der Body-Battery-Kurve, wenn er von heute und höchstens 3 Std. alt ist: {ms, v}; sonst null */
function hgKurveFrisch(){
  const k = hgKurve, z = k && Array.isArray(k.p) && k.p.length ? k.p[k.p.length - 1] : null, n = Date.now();
  return z && typeof z[0] === 'number' && typeof z[1] === 'number' && lstr(new Date(z[0])) === iso(0) && n - z[0] <= 3 * 36e5 && z[0] - n <= 6e5 ? {ms:z[0], v:z[1]} : null;
}
let hgKurveVers = false; /* in diesem App-Lauf schon abgerufen: der Sonderabruf für die fehlende Kurve kommt höchstens einmal (keine Schleife ohne Kurve) */
/* Beim Öffnen neu holen? Bis die Nachtwerte von heute da sind und der Ruhepuls unauffällig ist (höchstens stündlich, nach wiederholt leeren
   Versuchen am selben Tag 2 und dann 4 Std.), und mit Uhr auch danach im Abstand HG_TAG_MS (Tageswerte wie Schritte, Stress, Body Battery,
   Intensitätsminuten und die Kurve der Body Battery, die nur im Arbeitsspeicher liegt und nach einem Neustart fehlt) */
function hgFaellig(){
  const h = hgSt(), n = Date.now(), lz = h.lz && h.lz.d === iso(0) ? h.lz.n : 0, seit = h.tryAt && n >= h.tryAt ? n - h.tryAt : Infinity;
  /* Nach einem Neustart fehlt die Kurve (nur im Arbeitsspeicher): mit Uhr einmal sofort holen, auch innerhalb des Abstands */
  if (!hgKurveVers && !hgKurveFrisch() && hgTagOffen(h)) return true;
  if (hgOffen(h)) return seit >= HG_STD * Math.min(4, 2 ** Math.max(0, lz - 1));
  return hgTagOffen(h) && seit >= HG_TAG_MS;
}
/* Tagsüber weiter holen, nur mit Uhr: Uhr-Tage (Stress, Schlaf oder HFV) in den letzten 14 Tagen. Das schließt den Fall „Kurve fehlt nach
   einem Neustart“ ein (die Kurve gibt es nur mit einem Uhr-Tag heute oder gestern, hgUhrTag). */
function hgTagOffen(h){
  const t = iso(0), d = h.d || {};
  return Object.keys(d).some(k => k >= iso(-14) && k <= t && d[k] && (d[k].st != null || d[k].sl != null || d[k].hv != null));
}
/* Fehlt für heute noch etwas, das ein weiterer Abruf bringen könnte? */
function hgOffen(h){
  const t = iso(0), x = h.d[t] || {};
  if (!h.last || lstr(new Date(h.last)) !== t || h.lu) return true;
  if (x.sl == null || x.rh == null || x.rm) return true;
  if (x.hv == null && Object.keys(h.d).some(d => d >= iso(-14) && h.d[d].hv != null)) return true; /* ohne HFV vom Gerät nicht darauf warten */
  return hgStufe(h.d, t).w.rh.lv === 2;
}
/* Werte holen und ablegen. Ergebnis auch in hgMsg: {ok:true, ohne, fehlt:[Teil]} oder {ok:false, code} (Codes wie GmErr, dazu
   'voll': Speicher voll, der alte Stand bleibt). null: kein Abruf (keine Zustimmung, nicht verbunden, läuft schon, inzwischen gelöscht) */
async function hgSync(){
  if (hgBusy || !hgKann()) return null;
  hgBusy = true; hgKurveVers = true; hgMsg = null; const g = hgGen, von = hgVon(), bis = iso(0), t0 = Date.now(), gilt = () => g === hgGen && hgKann();
  try {
    let j = null, err = null; try { j = await gmWeb('health', {von, bis}); } catch (e) { err = e; }
    if (!gilt()) return null;
    const alt = hgSt(), vor = {...alt, tryAt:t0}; let neu = vor, r = null;
    /* Unlesbare Antwort: wie ein Fehler behandeln, der Versuch zählt trotzdem (tryAt), damit die Stundengrenze gilt */
    if (j) { try { r = hgLies(j, von, bis); } catch (e) { elog(e); j = null; err = new GmErr('format'); } }
    if (j) {
      const fehlt = (Array.isArray(j.fehlt) ? j.fehlt : []).filter(k => typeof k === 'string' && /^[a-z0-9]{1,12}$/.test(k));
      const mi = hgMisch(alt.d, r.d); neu = {...vor, last:t0, d:hgPutz(hgKurz(!alt.lu && hgNachtFest(alt.d, bis) ? hgNachtBehalt(alt.d, mi, bis) : mi, bis))}; if (r.fa != null) neu.fa = r.fa; if (r.kurve && r.kurve.length >= 2 && hgUhrTag(neu.d, bis)) hgKurve = {at:t0, p:r.kurve};
      /* Fehlt ein Teil der Nachtwerte, denselben Zeitraum höchstens dreimal nachfordern (ein dauerhaft gesperrter Teil kostet sonst jedes Mal 90 Tage) */
      if (fehlt.some(k => ['tage', 'schlaf', 'hfv'].includes(k))) { neu.ln = Math.min(99, (alt.ln || 0) + 1); if (neu.ln <= 3) neu.lu = von; else delete neu.lu; } else { delete neu.lu; delete neu.ln; }
      hgMsg = {ok:true, ohne:r.ohne, fehlt};
    } else { if (!(err instanceof GmErr)) elog(err); hgMsg = {ok:false, code:(err && err.code) || 'net'}; }
    try { const lz0 = alt.lz && alt.lz.d === bis ? alt.lz.n : 0; if (hgOffen(neu) && !hgNachtFest(neu.d, bis)) neu.lz = {d:bis, n:Math.min(99, lz0 + 1)}; else delete neu.lz; } catch (e) { elog(e); }
    const s = S; s.hg = hgRein = neu; save();
    /* Speicher voll: Gesundheitswerte dürfen Pläne und Fahrten nie am Speichern hindern. Zurück zum alten Stand, erneut speichern */
    if (j && storeErr && storeWhy === 'quota' && S === s) { s.hg = hgRein = vor; hgMsg = {ok:false, code:'voll'}; save(); if (storeErr && S === s) { s.hg = hgRein = alt; save(); } } /* randvoll: auch ohne tryAt */
    if (j) render();
    return hgMsg;
  } finally { if (g === hgGen) hgBusy = false; }
}
/* Beim Start und bei der Rückkehr in die App, nie ohne Zustimmung */
function hgAuto(ms){
  try { if (hgBusy || !hgKann() || navigator.onLine === false || !hgFaellig()) return false; setTimeout(() => { if (hgKann() && hgFaellig()) hgSync().catch(e => elog(e)); }, ms == null ? 2500 : ms); return true; } catch (e) { elog(e); return false; }
}
try { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') hgAuto(500); }); } catch (e) { elog(e); }

/* ---------- Normalbereich und Einschätzung (reine Funktionen) ---------- */
const hgMean = l => l.reduce((a, b) => a + b, 0) / l.length;
function hgMedian(l){ const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
/* Nutzbarer Nachtwert eines Tages oder null. Ruhepuls: nur mit gültigem Schlaf, und nie das Tagesminimum */
function hgWert(d, tag, k){ const x = d && d[tag]; if (!x) return null; if (k === 'rh' && (x.rm || hgV('sl', x.sl) == null)) return null; return hgV(k, x[k]); }
/* Normalbereich aus den Garmin-Nächten der Tage 8 bis 37 vor tag, je Wert getrennt. n: gültige Nächte, ok: mindestens 14.
   {sl:{n, ok, u}, hv:{n, ok, m, sd}, rh:{n, ok, m}}; hv in ln, u Median in Minuten, rh.m gerundetes Mittel; Kennwerte null ohne Nächte */
function hgBase(d, tag){
  const L = k => { const o = []; for (let i = 8; i <= 37; i++) { const v = hgWert(d, addD(tag, -i), k); if (v != null) o.push(v); } return o; };
  const sl = L('sl'), hv = L('hv').map(Math.log), rh = L('rh'), b = l => ({n:l.length, ok:l.length >= HG_MINN});
  const m = hv.length ? hgMean(hv) : null, sd = hv.length > 1 ? Math.sqrt(hv.reduce((a, v) => a + (v - m) ** 2, 0) / (hv.length - 1)) : 0;
  return {sl:{...b(sl), u:sl.length ? hgMedian(sl) : null}, hv:{...b(hv), m, sd:hv.length ? Math.max(.05, sd) : null}, rh:{...b(rh), m:rh.length ? Math.round(hgMean(rh)) : null}};
}
const HG_EPS = 1e-9; /* genau auf der Grenze ist nicht „unter“ der Grenze, auch bei Rundungsfehlern */
/* Einschätzung für den Tag tag. d: S.hg.d. lage (alles optional): {ill:'krank'|'erkaeltet'|'schmerzen', event, taper, feel:'heavy'|'tired'
   (nur selbst gemeldet), kWar (letzter Krankheitstag höchstens 2 Tage her), fit}.
   Ergebnis: st 'bereit' | 'ruhig' | 'erholung' | null (keine Einschätzung), z Zeile der Stufentabelle (1–8), g Grund-Schlüssel:
     1 krank, erkaeltet, schmerzen · 2 event · 3 nacht (nichts von heute), wenige, aufbau (dann nb = gültige Nächte von 14) · 4 mehrere ·
     5 platt, muedeWert · 6 muede, krankWar · 7 wert · 8 ok, schlafLeicht, hfvLeicht, fitWert;
   wert: der auffällige Wert ('sl' | 'hv' | 'rh'), wenn es genau einer ist; auf: alle auffälligen, n: ihre Zahl;
   kf: „Fühlst du dich krank?“ fragen; hoch: Satz „Hohe HFV heißt nicht automatisch erholt.“ ergänzen; ausw: auswertbar;
   w: Werte je {v heute, n gültige Nächte im Normalbereich, ok, lv null (nicht auswertbar) | 0 | 1 leicht | 2 deutlich} und
     sl: u üblich, g gestern · hv: s 7-Tage-Schnitt, ns Nächte darin, m Mitte, lo Mitte − 0,5 SD, hi Mitte + 1 SD (ms), hoch ·
     rh: m üblich, rm heute nur Tagesminimum. */
function hgStufe(d, tag, lage){
  d = d || {}; const l = lage || {}, B = hgBase(d, tag), v = k => hgWert(d, tag, k), w = {};
  /* Schlaf */
  const s = v('sl'), g = hgWert(d, addD(tag, -1), 'sl'), u = B.sl.u, auff = x => x != null && ((x < 360 && x <= u - 30) || (x < 420 && x <= u - 90));
  w.sl = {v:s, g, u, n:B.sl.n, ok:B.sl.ok, lv:s == null || !B.sl.ok ? null : !auff(s) ? 0 : s < 300 || auff(g) ? 2 : 1};
  /* HFV: Schnitt aus heute und den 6 Tagen davor, heute Pflicht, mindestens 4 Nächte; nicht im Tapering */
  const h = v('hv'), L = []; for (let i = 0; i <= 6; i++) { const x = hgWert(d, addD(tag, -i), 'hv'); if (x != null) L.push(Math.log(x)); }
  const h7 = L.length ? hgMean(L) : null, hm = B.hv.m, sd = B.hv.sd, hA = h != null && L.length >= 4 && B.hv.ok && !l.taper, e = x => x == null ? null : Math.round(Math.exp(x));
  w.hv = {v:h, s:e(h7), ns:L.length, m:e(hm), lo:hm == null ? null : e(hm - .5 * sd), hi:hm == null ? null : e(hm + sd), n:B.hv.n, ok:B.hv.ok,
    lv:!hA ? null : h7 < hm - sd - HG_EPS ? 2 : h7 < hm - .5 * sd - HG_EPS ? 1 : 0, hoch:hA && h7 > hm + sd + HG_EPS};
  /* Ruhepuls: auffällig heißt immer deutlich */
  const r = v('rh'), x0 = d[tag] || {}, rA = r != null && B.rh.ok;
  w.rh = {v:r, rm:!!x0.rm, m:B.rh.m, n:B.rh.n, ok:B.rh.ok, lv:!rA ? null : r >= B.rh.m + 5 ? 2 : 0};
  const auf = HG_KERN.filter(k => w[k].lv > 0), n = auf.length, ausw = w.sl.lv != null && (w.hv.lv != null || w.rh.lv != null);
  const R = (z, st, gr, o) => ({st, z, g:gr, wert:n === 1 ? auf[0] : null, n, auf, kf:false, hoch:false, ausw, nb:null, w, ...(o || {})});
  if (l.ill) return R(1, 'erholung', l.ill);
  if (l.event) return R(2, null, 'event');
  if (!ausw) {
    if (s == null && h == null && r == null) return R(3, null, 'nacht');
    if (s != null && !B.sl.ok) return R(3, null, 'aufbau', {nb:B.sl.n});
    const a = s == null ? [] : [h != null && !B.hv.ok && !l.taper ? B.hv.n : null, r != null && !B.rh.ok ? B.rh.n : null].filter(x => x != null);
    return a.length ? R(3, null, 'aufbau', {nb:Math.max(...a)}) : R(3, null, 'wenige');
  }
  const o = {kf:n === 3 || (w.rh.lv != null && r >= B.rh.m + 10), hoch:w.hv.hoch && !!l.feel}, lv = n === 1 ? w[auf[0]].lv : 0;
  if (n >= 2) return R(4, 'erholung', 'mehrere', o);
  if (l.feel === 'heavy') return R(5, 'erholung', 'platt', o);
  if (l.feel === 'tired' && n === 1) return R(5, 'erholung', 'muedeWert', o);
  if (l.feel === 'tired') return R(6, 'ruhig', 'muede', o);
  if (l.kWar) return R(6, 'ruhig', 'krankWar', o);
  if (lv === 2) return l.fit ? R(8, 'bereit', 'fitWert', o) : R(7, 'ruhig', 'wert', o);
  return R(8, 'bereit', !n ? 'ok' : auf[0] === 'sl' ? 'schlafLeicht' : 'hfvLeicht', o);
}
/* Mindestens eine Nacht mit 2 Kernwerten in 14 Tagen: erst dann gibt es die Karte auf „Heute“ */
function hgHat2(d, tag){ for (let i = 0; i < 14; i++) if (HG_KERN.filter(k => hgWert(d, addD(tag, -i), k) != null).length >= 2) return true; return false; }

/* ---------- Heute ---------- */
/* Lage aus dem Zustand für hgStufe: Krankheit und Schmerzen aus coIll, Befinden nur selbst gemeldet (ohne coSrc) */
function hgLage(){
  const p = S.p, t = iso(0), l = {ill:null, event:false, taper:false, feel:null, kWar:false, fit:coFitHeute()}; if (!p || !S.plan) return l;
  try { const i = coIll(); l.ill = i.lv === 'sick' ? 'krank' : i.inj ? 'schmerzen' : i.lv === 'neck' ? 'erkaeltet' : null; l.kWar = !!(i.wellOk && ddiff(i.wellOk.last, t) <= 2); } catch (e) { elog(e); }
  const a = coAt(t), x = a && a.x; if (x && !x.coSrc && (x.feel === 'heavy' || x.feel === 'tired')) l.feel = x.feel;
  l.event = !!(x && (x.t === 'race' || /^Eventtag/.test(x.n || ''))) || (p.goal === 'event' && p.eventDate === t) || (p.subs || []).some(s => s && s.date === t);
  try { const P = hasStarted(p) && phases(p).find(z => S.wk >= z.from && S.wk <= z.to); l.taper = !!P && P.key === 'taper'; } catch (e) { elog(e); }
  return l;
}
/* Einheit von heute begonnen oder erledigt (auch ein Teil davon) */
function hgErledigt(){ const p = S.p, a = p && coAt(iso(0)); if (!a) return false; return !!a.done || ((p.exeP || {})[a.w + '-' + a.i] || []).some(Boolean); }
/* Einschätzung für heute wie hgStufe, dazu tag und fest (eingefroren). null ohne Zustimmung und in hgOhne().
   Ist die Einheit erledigt, bleibt die letzte Stufe von davor stehen; nur krank, erkältet und Schmerzen gehen weiter vor. */
function hgHeute(){
  if (hgAus || !hgOk()) return null;
  const h = hgSt(), tag = iso(0), r = {...hgStufe(h.d, tag, hgLage()), tag, fest:false}, f = h.fz, dn = hgErledigt();
  if (dn && f && f.d === tag) return r.z <= 2 ? r : {...r, st:f.st, z:f.z, g:f.g, wert:f.wert, n:f.n, auf:f.auf, kf:f.kf, hoch:f.hoch, fest:true};
  if (S.hg) { if (r.st && r.z > 2) h.fz = {d:tag, st:r.st, g:r.g, z:r.z, wert:r.wert, n:r.n, auf:r.auf, kf:r.kf, hoch:r.hoch}; else delete h.fz; }
  return r;
}
