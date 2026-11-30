/* ---------- Dashboard ---------- */
function goalCard(full = true){
  const p = S.p, kg = kgOf(p);
  if (p.goal === 'event') {
    const days = Math.max(0, Math.round((new Date(p.eventDate + 'T12:00:00') - new Date(lstr(new Date()) + 'T12:00:00')) / 864e5));
    /* F17: In der kompakten Karte das nächste Event der Saison (A, B, C oder Hauptevent) */
    const nx = !full ? (() => { try { return efList(p).find(x => x.date >= iso(0)); } catch (e) { elog(e); return null; } })() : null;
    if (nx && !nx.main) { const dn = Math.max(0, Math.round((dOnly(nx.date) - dOnly(iso(0))) / 864e5)); return `<div class="flex items-end gap-3"><span class="hd text-5xl font-bold leading-none">${dn}</span><span class="pb-0.5 text-sm leading-tight" style="color:var(--mute)">Tage bis<br><b class="text-base" style="color:var(--ink)"><span data-noi18n>${esc(nx.name)}</span></b> ${prioBadge(nx.prio)}</span></div><p class="mt-2 text-sm" style="color:var(--mute)">Danach: <span data-noi18n>${esc(p.eventName || 'Hauptevent')}</span> in ${days} Tagen · Alle Events in der Saisonübersicht</p>`; }
    const ph = phases(p).find(x => S.wk >= x.from && S.wk <= x.to).name + '-Phase';
    return `${full ? `<h2 class="hd text-2xl font-semibold">${p.eventName ? '<span data-noi18n>' + esc(p.eventName) + '</span>' : 'Dein Event'}</h2><p class="mt-1 text-sm" style="color:var(--mute)">${fmt(p.eventDate)} · noch ${days} Tage</p>` : `<div class="flex items-end gap-3"><span class="hd text-5xl font-bold leading-none">${days}</span><span class="pb-0.5 text-sm leading-tight" style="color:var(--mute)">Tage bis<br><b class="text-base" style="color:var(--ink)">${p.eventName ? '<span data-noi18n>' + esc(p.eventName) + '</span>' : 'zum Event'}</b></span></div>`}${p.evDateEst ? `<p class="mt-2 text-sm" style="color:#9a6a00">${icWarn()}Eventdatum ${fmt(p.eventDate)} ist vorläufig (Vorjahrestermin bzw. bekanntes Eventwochenende, noch nicht offiziell bestätigt). Trag ihn ein, sobald er feststeht.</p><button class="ghost mt-2 !py-1.5 text-sm" onclick="editOnly(4)">Termin ändern</button>` : ''}
      <p class="mt-2 text-sm" style="color:var(--mute)">${p.targetTime ? `Ziel: unter ${esc(p.targetTime)} Std.${spdOf(p) ? ' (Ø ' + f1(spdOf(p)) + ' km/h)' : ''}` : 'Ziel: gut vorbereitet ins Ziel kommen'} · aktuell ${ph} · ${p.ftp} W, ${f1(p.ftp / kg)} W/kg</p>${full ? `<div class="mt-3">${evHtml(p)}</div>` : ''}`;
  }
  if (p.goal === 'ftp') {
    const pr = Math.min(100, Math.max(0, 100 * (p.ftp - 150) / Math.max(1, p.ftpTarget - 150)));
    return `<div class="hd text-5xl font-bold leading-none">${p.ftp}<span class="mx-2 text-xl font-medium" style="color:var(--mute)">W →</span>${p.ftpTarget}<span class="ml-1 text-xl font-medium" style="color:var(--mute)">W</span></div>
      <div class="mt-3 h-2 overflow-hidden rounded-full" style="background:var(--line)"><div class="h-full rounded-full" style="width:${esc(pr)}%;background:var(--ice)"></div></div>
      <p class="mt-2 text-sm" style="color:var(--mute)">Ziel-FTP · ${f1(p.ftp / kg)} → ${f1(p.ftpTarget / kg)} W/kg bei ${f1(kg)} kg</p>`;
  }
  return `<div class="hd text-5xl font-bold leading-none">${hStd(S.wk ? tbWkH(p, S.wk) : p.hours)}<span class="ml-2 text-xl font-medium" style="color:var(--mute)">Std. pro Woche, überwiegend Zone 2</span></div>
    <p class="mt-2 text-sm" style="color:var(--mute)">${fitGoalText(p)} · FTP ${p.ftp} W, ${f1(p.ftp / kg)} W/kg</p>`;
}
function logCardV1(){
  if (!S.log.length) return '';
  return fold('log', 'Anpassungen der App (' + S.log.length + ')', '<div class="space-y-3">' + S.log.map(l => `<div class="rounded-2xl p-4" style="background:#e3f6f0;border:1px solid #0a8f6a"><div class="mb-1 flex items-center gap-2"><span class="rounded-full px-2 py-0.5 text-xs font-semibold" style="background:#34d399;color:#04231a">${l.user ? 'Deine Anpassung' : 'KI-Logik'}</span><h3 class="hd text-xl font-semibold">${l.title}</h3></div><p class="text-sm leading-relaxed" style="color:#064e3b">${l.text}</p></div>`).join('') + '</div>', false);
}
/* ---------- Anpassungen innerhalb der Woche ---------- */
const freeDay = j => S.plan[j].t === 'rest' && !S.plan[j].blocked && !S.blocked[j];
const bdgL = x => [x.blocked && 'gesperrt', x.moved && 'verschoben', x.cut && 'gekürzt', x.soft && !x.cut && 'sanfter Einstieg'].filter(Boolean).map(t => `<b class="rounded-full px-2 text-xs" style="background:#ffd45c;color:#3b2a00">${t}</b>`);
const bdg = x => bdgL(x).join('');
const unsplit = x => { if (!x.parts) return {...x}; const u = {...(x.unsplit || x)}; delete u.parts; delete u.unsplit; return u; };
const note = (title, text, d) => { S.log.unshift({user:1, title, text, day:-2, d}); if (S.log.length > 20) S.log.length = 20; };
function target(i){
  const x = S.plan[i], t = todayIdx(), key = ['long','sst','thr','vo2'].includes(x.t), nk = j => j !== i && ['long','sst','thr','vo2'].includes(S.plan[j]?.t);
  const c = [0,1,2,3,4,5,6].filter(j => j >= t && j !== i && freeDay(j)), good = c.filter(j => !key || (!nk(j-1) && !nk(j+1)));
  return (good.length ? good : c).sort((a, b) => Math.abs(a - i) - Math.abs(b - i))[0];
}
/* F41: drop = die Einheit entfällt, statt verlegt zu werden (Wunsch „Tag geht nicht“, wenn der freie Tag zwei harte Tage hintereinander ergäbe) */
function blockDay(i, drop){
  S.blocked[i] = true; const x0 = S.plan[i], v = x0.m > 0 && x0.t !== 'com' ? x0.vid || uid() : '' /* F45: vorhandene Kennung behalten (sonst doppelte Einheit nach Planer-Sperre) */, x = v ? {...x0, vid:v} : x0; /* vid: dieselbe Einheit an zurückgehaltener und verlegter Stelle (P3) */
  S.plan[i] = {...REST, n:'Tag gesperrt', st:'Du hast diesen Tag für diese Woche gesperrt.', tip:'Du kannst ihn jederzeit wieder freigeben.', blocked:true, held: x.m > 0 ? x : null};
  if (x.t === 'com') note(`${DAYS[i]} gesperrt`, `Das Pendeln am ${DAYS[i]} entfällt, weil der Tag gesperrt ist.`, i);
  else if (x.m > 0) {
    const j = drop ? undefined : target(i);
    if (j !== undefined) { S.plan[j] = {...unsplit(x), moved:true, from:i, vid:v}; note(`${DAYS[i]} gesperrt`, `„${x.n}“ wurde von ${DAYS[i]} auf ${DAYS[j]} verschoben. Der Plan achtet dabei darauf, harte Einheiten nicht direkt hintereinander zu legen.`, i); }
    else if (drop) note(`${DAYS[i]} gesperrt`, `„${x.n}“ entfällt diese Woche, weil sie an keinem freien Tag ohne zwei harte Tage hintereinander passt. Nachholen ist nicht nötig, eine einzelne Einheit fällt im Gesamtplan kaum ins Gewicht.`, i);
    else note(`${DAYS[i]} gesperrt`, `Für „${x.n}“ gibt es diese Woche keinen freien Tag mehr, die Einheit entfällt. Kein Problem: Eine einzelne Einheit fällt im Gesamtplan kaum ins Gewicht, nachholen ist nicht nötig.`, i);
  }
}
/* Rechenteil von unblockDay (ändert S nicht; auch für „Frag den Coach“, coWuPruef): Wochenplan nach dem Freigeben von Tag i.
   Ergebnis {P, j (Tag, von dem die verlegte Einheit zurückkommt, sonst -1), weg (P3: die Einheit liegt inzwischen auf einem anderen Tag)} */
function wkFreiNeu(i){
  const P = S.plan.slice(), x = S.plan[i], h = x && x.held, j = S.plan.findIndex(y => y.moved && y.from === i);
  if (j >= 0 && x.blocked) { const y = {...S.plan[j]}; delete y.moved; delete y.from; P[i] = wkOhneVid(h || y); delete P[i].wpRep; P[j] = y.wpRep ? {...y.wpRep} : {...REST}; /* F45: ersetzte Einheit kommt zurück */ return {P, j, weg:false}; }
  const weg = !!(x && x.blocked) && wkFreiWeg(i, h);
  P[i] = h && !weg ? wkOhneVid(h) : {...REST}; return {P, j:-1, weg};
}
const wkOhneVid = y => { const z = {...y}; delete z.vid; return z; };
/* P3 (Fachregel 30.11.2026): Wurde die verlegte Einheit danach noch einmal verschoben (anderes from) oder steht sie ohne
   Verweis auf einem anderen Tag, käme sie beim Freigeben doppelt. Erkennung über die Kennung vid, die blockDay der
   zurückgehaltenen und der verlegten Einheit gibt (auch in orig, vOrig bzw. unsplit, wenn die Einheit danach umgewandelt wurde).
   Ältere Speicherstände ohne vid: nie „verlegt“ (wie früher). Pendeln wird beim Sperren nie verlegt. */
const wkVidVon = y => !y ? '' : y.vid || (y.orig && y.orig.vid) || (y.vOrig && y.vOrig.vid) || (y.unsplit && y.unsplit.vid) || '';
function wkFreiWeg(i, h){
  if (!h || !(h.m > 0) || h.t === 'com' || !h.vid) return false;
  return S.plan.some((y, k) => k !== i && wkVidVon(y) === h.vid) || wkVidGehalten(i, h.vid);
}
/* F45: dieselbe Einheit wird von einem anderen gesperrten Tag zurückgehalten (z. B. Planer-Sperre, danach Coach-Sperre auf dem Zieltag) */
const wkVidGehalten = (i, v) => !!v && (S.plan || []).some((y, k) => k !== i && y && y.blocked && y.held && y.held.vid === v);
function unblockDay(i){
  const h = S.plan[i] && S.plan[i].held, r = wkFreiNeu(i); delete S.blocked[i]; r.P.forEach((y, k) => { S.plan[k] = y; });
  S.log = S.log.filter(l => !(l.user && l.d === i));
  if (r.weg) note(`${DAYS[i]} freigegeben`, `„${h.n}“ liegt inzwischen auf einem anderen Tag. Der ${DAYS[i]} bleibt deshalb ein Ruhetag.`, -1);
}
/* F45 (T18): mehrere gesperrte Tage werden gemeinsam berechnet (wpBlockGo in 16a-woche-planen.js); ältere Sperren wie bisher */
function toggleBlock(i){ wpBlockGo(i); save(); render(); }
function moveDay(i, j){
  j = parseInt(j); if (isNaN(j)) return; const x = S.plan[i];
  S.plan[j] = {...unsplit(x), moved:true, from:i}; S.plan[i] = {...REST};
  note(`${DAYS[i]} verschoben`, `„${x.n}“ wurde von ${DAYS[i]} auf ${DAYS[j]} verschoben.`, -1); save(); render();
}
function cutDay(i){
  const x = S.plan[i], h = HARD.includes(x.t), m = Math.max(h ? 45 : 30, Math.round(x.m * .7 / 5) * 5);
  S.plan[i] = {...x, m, cut:true, st: x.st + (h ? ' Kürzung: nur Einfahren und Ausfahren verkürzen, die Intervalle bleiben.' : ' Auf die gekürzte Dauer angepasst.')};
  note(`${DAYS[i]} gekürzt`, `„${x.n}“ wurde von ${mm(x.m)} auf ${mm(m)} gekürzt. Nachholen ist nicht nötig, lieber frisch weitertrainieren als Umfang stapeln.`, -1); save(); render();
}
/* Zurücksetzen betrifft nur heute und die kommenden Tage: Vergangene und erledigte Tage bleiben, wie sie sind */
const keepDay = (i, t = todayIdx()) => i < t || !!(S.done && S.done[i]);
function resetWeek(){
  try { if (typeof wpShown === 'function' && wpShown()) wpPre('Wochenplan zurückgesetzt'); else bkPre('Wochenplan zurückgesetzt'); } catch (e) { elog(e); } /* F46: Rückgängig */
  /* F46: eigene Vormerkung des Fitness-Checks aus „Woche planen“ (wp:1) gilt nur, solange der Check in der Woche fehlt */
  const td = S.p && S.p.testDue, mine = !!(td && td.wp && td.w === S.wk); if (mine) { delete S.p.testDue; if (S.d) delete S.d.testDue; }
  const t = todayIdx(), old = S.plan || [], fresh = genWeek(S.p, S.wk), bl = {};
  /* Wurde eine Einheit schon auf einen vergangenen Tag vorgezogen, bleibt ihr ursprünglicher Tag frei */
  const pulled = new Set(old.map((x, i) => keepDay(i, t) && x && x.moved && x.from >= t ? x.from : -1));
  S.plan = fresh.map((x, i) => keepDay(i, t) ? old[i] || x : pulled.has(i) && !keepDay(i, t) ? {...REST} : x);
  Object.keys(S.blocked || {}).forEach(k => { if (keepDay(+k, t)) bl[k] = S.blocked[k]; }); S.blocked = bl;
  S.log = (S.log || []).filter(l => !l.user || (l.d >= 0 && keepDay(l.d, t)));
  if (mine && !S.plan.some(x => x && x.t === 'test')) { S.p.testDue = td; if (S.d) S.d.testDue = td; }
  save(); render();
}
const ctl = (x, i, cur) => ctl0(x, i, cur) + feelCtl(x, i, cur);
const ctl0 = (x, i, cur) => {
  if (!cur) return woCtl(x, i);
  if (i < todayIdx()) return '';
  const b = (fn, l) => `<button onclick="${fn}" class="ghost !py-2 text-sm">${l}</button>`;
  if (x.blocked) return b(`toggleBlock(${ja(i)})`, 'Tag wieder freigeben');
  if (x.comAdd && x.orig && !S.done[i]) return b(`toggleCom(${ja(i)})`, 'Doch nicht pendeln') + b(`toggleBlock(${ja(i)})`, 'Tag nicht möglich');
  if (x.t === 'com' || (x.parts && !S.done[i])) return b(`toggleCom(${ja(i)})`, 'Heute nicht pendeln') + b(`toggleBlock(${ja(i)})`, 'Tag nicht möglich');
  if (x.noCom && x.orig && !S.done[i]) return (comWe(i) ? '' : b(`toggleCom(${ja(i)})`, 'Doch pendeln')) /* F46: am Wochenende kein Pendeln */ + b(`cutDay(${ja(i)})`, 'Kürzen (−30 %)') + b(`toggleBlock(${ja(i)})`, 'Tag nicht möglich');
  if (!x.m) return x.feel === 'sick' || x.feel === 'inj' ? '' : b(`toggleBlock(${ja(i)})`, 'Tag sperren');
  if (S.done[i]) return '';
  const fr = [0,1,2,3,4,5,6].filter(j => j >= todayIdx() && j !== i && freeDay(j));
  return (comAble(x, i) ? b(`toggleCom(${ja(i)})`, 'Pendeln') : '') + (x.cut || x.parts ? '' : b(`cutDay(${ja(i)})`, 'Kürzen (−30 %)')) + (mvTargets(i).length ? b(`mvAskGo(${ja(i)})`, 'Verschieben') : '') + (vaStim(x) ? b(`vaOpen(${ja(i)})`, 'Andere Variante') : '') + b(`toggleBlock(${ja(i)})`, 'Tag nicht möglich');
};
/* Trainingstag, der sich in einen Pendeltag umwandeln lässt (nicht Event, nicht schon geteilt) */
const comAble = (x, i) => !comWe(i) /* F45/F46: am Wochenende kein Pendeln */ && !!x && x.m > 0 && !x.parts && !x.noCom && !x.blocked && x.t !== 'com' && x.t !== 'race' && x.t !== 'test' /* F45: kein Pendeln am Fitness-Check */ && !/^Eventtag|^Deine Zieltour|^Aktivierung/.test(x.n || '') && isComm(S.p) && legOf(S.p, 0) > 0;
const ovw = w => { S.ov = S.ov || {}; return S.ov[w] = S.ov[w] || {off:{}, com:{}}; };
function cleanOv(w){ const o = S.ov[w]; if (!Object.keys(o.off).length && !Object.keys(o.com).length && !(o.ops && o.ops.length)) delete S.ov[w]; } /* F45: gespeicherte Änderungen (ops) bleiben */
function toggleOff(w, i){ const o = ovw(w); if (o.off[i]) delete o.off[i]; else o.off[i] = true; cleanOv(w); save(); render(); }
function toggleComF(w, i){ if (comWe(i)) { const q = ovw(w); delete q.com[i]; cleanOv(w); save(); render(); return; } /* F45/F46: am Wochenende kein Pendeln */ const o = ovw(w), b = S.p.commute[i], nv = !(o.com[i] === undefined ? b : o.com[i]); if (nv === b) delete o.com[i]; else o.com[i] = nv; cleanOv(w); save(); render(); }
/* F46: mit Schnappschuss; ein eingeplanter Ausgleich (src:'imp') bleibt, er wird über die Karte „Auswirkungen auf deinen Plan“ zurückgenommen */
const ovHasOwn = w => { const o = S.ov && S.ov[w]; return !!o && (Object.keys(o.off || {}).length > 0 || Object.keys(o.com || {}).length > 0 || woOps(w).some(q => !impIsOp(q))); };
function clearOv(w){
  try { const m = `Angaben für Woche ${w} gelöscht`; if (typeof wpShown === 'function' && wpShown()) wpPre(m); else bkPre(m); } catch (e) { elog(e); }
  if (S.ov && S.ov[w]) { const k = woOps(w).filter(impIsOp); if (k.length) S.ov[w] = {off:{}, com:{}, ops:k}; else delete S.ov[w]; }
  if (w !== S.wk) try { wpTestSync(null, w); } catch (e) { elog(e); } /* eigene Vormerkung des Fitness-Checks zurücknehmen, wenn er wieder in der Woche liegt */
  save(); render();
}
/* Ohne Pendeln: Die Fahrt am Stück bleibt mindestens 15 Min. kürzer als der Long Ride der Woche (geplante Dauer), mindestens 45 Min.;
   ohne Long Ride oder bei einem Long Ride unter 60 Min. höchstens 60 Min. Die fehlende Zeit verfällt (Fachregeln R6, R7). */
function lrcComLim(i){
  const L = (S.plan || []).filter((x, j) => j !== i && x && x.t === 'long' && !x.blocked && !(S.blocked && S.blocked[j]) && !/^Eventtag|^Deine Zieltour/.test(x.n || '')).sort((a, b) => b.m - a.m)[0];
  return L && L.m >= 60 ? Math.max(45, L.m - 15) : 60;
}
/* Rechenteil von toggleCom (ändert S nicht; auch für „Frag den Coach“, coWuPruef und coWuDo): neuer Tag i mit Logbucheintrag {y, t, x} oder null */
function wkComNeu(i){
  const x = S.plan[i];
  if (!x || x.feel === 'sick' || x.feel === 'inj') return null; /* F49, R1: krank oder Schmerzen: kein Rad-Pendeln */
  /* F49: Schontag (R2–R4): pendeln = genau zwei Arbeitswege sehr locker, nicht pendeln = zurück zur Schontag-Form */
  if (x.schon && x.parts && x.orig) return {y:x.orig, t:`${DAYS[i]}: ${x.comAdd ? 'doch nicht pendeln' : 'kein Pendeln'}`, x:`Du pendelst am ${DAYS[i]} nicht. Es bleibt beim Schontag: ${mm(x.orig.m)} locker.`};
  if (x.schon && !x.parts && !comWe(i) && isComm(S.p) && legOf(S.p, i) > 0 && (x.noCom || comAble(x, i))) { const y = schtgRide(S.p, i, x); return {y, t:`${DAYS[i]}: ${x.noCom ? 'doch pendeln' : 'Pendeltag'}`, x:`Du pendelst am ${DAYS[i]} trotz Schontag mit dem Rad: Hin- und Rückweg je ${mm(y.parts[0].m)}, sehr locker, nichts darauf.`}; }
  if (x.comAdd && x.orig) return {y:x.orig, t:`${DAYS[i]}: doch nicht pendeln`, x:`„${x.orig.n}“ fährst du am ${DAYS[i]} wieder am Stück, wie ursprünglich geplant.`};
  if (comWe(i) && !(x.t === 'com' || x.parts)) return null; /* F45/F46: am Wochenende kein Pendeln, ausschalten geht */
  if (comAble(x, i)) { const y = splitComDay(S.p, x, i); return {y:{...y, comAdd:true, orig:x}, t:`${DAYS[i]}: Pendeltag`, x:`Du pendelst am ${DAYS[i]} mit dem Rad. „${x.n}“ fährst du deshalb auf Hin- und Rückweg verteilt (${mm(y.parts[0].m)} und ${mm(y.parts[1].m)}).`}; }
  if (x.noCom && x.orig) return {y:x.orig, t:`${DAYS[i]}: doch pendeln`, x:`Du fährst am ${DAYS[i]} wieder mit dem Rad zur Arbeit, wie ursprünglich geplant.`};
  if (x.t === 'com') { const M = Math.min(x.m, lrcComLim(i)), d = x.m - M; return {y:{...D('base', 'Grundlage Z2', M, 56, 72, '90 U/min', `Statt Hin- und Rückweg eine Fahrt am Stück: ${mm(M)} konstant in Zone 2, Gespräch muss möglich sein.`, d > 0 ? 'Etwas kürzer als das Pendeln, damit dein Long Ride die längste Fahrt der Woche bleibt.' : 'Gleicher Umfang wie das Pendeln, nur in einer Fahrt. Wenn die Zeit heute nicht reicht, nimm „Kürzen“ oder „Tag nicht möglich“.'), noCom:true, orig:x},
    t:`${DAYS[i]}: kein Pendeln`, x:d > 0 ? `Du pendelst am ${DAYS[i]} nicht. Statt Hin- und Rückweg fährst du ${mm(M)} am Stück locker in Zone 2. Das ist ${d} Min. kürzer als das Pendeln, damit dein Long Ride die längste Fahrt der Woche bleibt.` : `Du pendelst am ${DAYS[i]} nicht. Die ${mm(x.m)} fährst du stattdessen am Stück als lockere Grundlage, der Wochenumfang bleibt gleich.`}; }
  if (x.parts) { let u = unsplit(x); const M = x.t === 'long' ? x.m : Math.max(u.m, Math.min(x.m, lrcComLim(i))), ex = M - u.m, f0 = x.m - u.m >= 10 ? x.m : u.m, d = f0 - (ex >= 10 ? M : u.m); /* d > 0 nur, wenn die Grenze gekürzt hat */ if (ex >= 10) u = u.iv ? {...u, m:M, iv:{...u.iv, cd:u.iv.cd + ex}, st:ivTxt(u.iv) + ` · danach ${ex} Min. locker in Zone 2 (statt des Rückwegs)`} : {...u, m:M, st:u.st + (d > 0 ? ` Insgesamt ${mm(M)}.` : ` Insgesamt ${mm(M)}, so bleibt der Umfang des Pendelns erhalten.`)}; return {y:{...u, noCom:true, orig:x},
    t:`${DAYS[i]}: kein Pendeln`, x:d > 0 ? `Du pendelst am ${DAYS[i]} nicht. „${u.n}“ fährst du deshalb am Stück statt auf Hin- und Rückweg verteilt (${mm(u.m)}). Das ist ${d} Min. kürzer als geplant, damit dein Long Ride die längste Fahrt der Woche bleibt.` : `Du pendelst am ${DAYS[i]} nicht. „${u.n}“ fährst du deshalb am Stück statt auf Hin- und Rückweg verteilt, gleich lang wie geplant (${mm(u.m)}).`}; }
  if (x.t === 'rest' && !x.blocked) return {y:comSes(S.p, i), t:`${DAYS[i]}: zusätzlich pendeln`, x:`Du pendelst am ${DAYS[i]} außerplanmäßig mit dem Rad. Die lockere Einheit zählt zum Wochenumfang.`};
  return null;
}
function toggleCom(i){ const r = wkComNeu(i); if (r) { S.plan[i] = r.y; note(r.t, r.x, -3); } save(); render(); }
function applyGoal(k, v){ S.p[k] = v; S.d[k] = v; if (k === 'targetTime') S.d.tgtMan = S.p.tgtMan = true; if (k === 'ftpTarget') S.d.ftpTargetManual = true; replanCyc(); save(); render(); }
const dis = x => `<span class="rounded-xl px-3.5 py-2.5 text-sm" style="opacity:.3;border:1px solid var(--line);color:var(--mute)">${x}</span>`;
/* F46: Für diese und die nächste Woche (nach Planstart) ersetzt „Woche planen“ (wpCard) den Abschnitt „Diese Woche nicht alles machbar?“;
   Zurücksetzen, Löschen und die Standard-Pendeltage stehen dort am Ende der Liste (wpTail). Für spätere Wochen und vor dem
   Planstart bleibt der Abschnitt der einzige Weg. */
const wkStdCom = p => p.commute.map((v, i) => v && !comWe(i) ? SD[i] : null).filter(Boolean).join(', ') || 'keine';
const weekPanel = (w, cur) => {
  const wc = wpCard(w);
  if (wc) return `<div class="mb-3" id="fx-wp">${wc}</div>`;
  const o = (S.ov && S.ov[w]) || {off:{}, com:{}}, t = todayIdx(), p = S.p, has = !cur && ovHasOwn(w);
  const offRow = SD.map((x, i) => cur ? (i < t ? dis(x) : chip(x, S.blocked[i], `toggleBlock(${ja(i)})`)) : chip(rzWpMark(wpDate(w, i)) + x + (o.off[i] ? '*' : ''), o.off[i], `toggleOff(${ja(w)},${ja(i)})`)).join(''); /* F49: Reisetage mit Koffer */
  const comRow = SD.map((x, i) => {
    if (comWe(i) && !(cur ? S.plan[i] && (S.plan[i].t === 'com' || S.plan[i].parts) : (S.ov && S.ov[w] && S.ov[w].com && S.ov[w].com[i]))) return dis(x);
    if (cur) { const y = S.plan[i]; return i < t || S.blocked[i] || S.done[i] || !(y.t === 'com' || y.t === 'rest' || y.parts || y.noCom || comAble(y, i)) ? dis(x) : chip(x, y.t === 'com' || !!y.parts, `toggleCom(${ja(i)})`); }
    if (o.off[i]) return dis(x);
    return chip(x + (o.com[i] !== undefined ? '*' : ''), o.com[i] === undefined ? p.commute[i] : o.com[i], `toggleComF(${ja(w)},${ja(i)})`);
  }).join('');
  const showCom = isComm(p), std = wkStdCom(p);
  return `<div class="mb-3" id="fx-wp">${fold('wp', cur ? 'Diese Woche nicht alles machbar?' : `Woche ${w} im Voraus planen`, `
  <p class="mb-3 mt-1 text-sm" style="color:var(--mute)">${cur ? 'Sperre Tage, an denen du nicht trainieren kannst: Die Einheit rutscht auf einen freien Tag. Pendeln kannst du zusätzlich ein- oder ausschalten. Einzelne Einheiten lassen sich in der Karte kürzen oder verschieben.' : 'Trage ein, wann du in dieser Woche nicht fahren kannst oder anders pendelst als sonst. Der Plan wird sofort neu verteilt.'}</p>
  <p class="mb-1.5 text-sm font-semibold">Kein Training möglich</p><div class="chips mb-3">${offRow}</div>
  ${showCom ? `<p class="mb-1.5 text-sm font-semibold">Mit dem Rad zur Arbeit</p><div class="chips">${comRow}</div>
  <p class="mt-2 text-xs" style="color:var(--mute)"><span>Standard-Pendeltage: ${std}.</span>${cur ? '' : ' <span>Ein Stern markiert Abweichungen vom Standard.</span>'} <span>Am Wochenende kein Pendeln.</span></p>` : ''}
  ${cur ? '<button onclick="resetWeek()" class="ghost mt-3 !py-2 text-sm">Wochenplan zurücksetzen</button>' : has ? `<button onclick="clearOv(${ja(w)})" class="ghost mt-3 !py-2 text-sm">Angaben für diese Woche löschen</button>` : ''}${rzWpSec(w)}`, false)}</div>`;
};
/* ---------- Auswirkungen auf den Gesamtplan ----------
   F46: Ausgleich (Fachregeln A1–A12, Trainingswissenschaftler 30.11.2026). Der Knopf verlängert in Woche cw2 höchstens zwei lockere
   Einheiten (Grundlage, dann Long Ride) als Änderung der Woche (woAdd, op 'len' mit src:'imp'); die Einheit trägt imp:1 und wuLen
   (alte Dauer). impact() vergleicht jede Woche ohne Ausgleich mit dem Plan, sonst würde die Ausgleichswoche zur „geänderten Woche“
   und cw2 wanderte weiter; die Mehrminuten zählen als Gewinn gegen lost (A8). Krankheitsausfälle zählen nicht für den Ausgleich (A9). */
const impIsOp = o => !!o && o.src === 'imp';
const impOhne = x => x && x.imp && x.wuLen > 0 ? {...x, m:x.wuLen} : x;
const impKrankX = x => !!x && (!!x.sickC || x.feel === 'sick' || x.feel === 'neck');
/* A7: Woche, in der ein Ausgleich passt (keine Erholung, kein Taper, kein Event, Rennen, Fitness-Check, Wiedereinstieg, Krankheitsfolge) */
function impWkOk(p, w, ph){
  try {
    const P = ph.find(x => w >= x.from && w <= x.to) || {};
    if (P.key === 'taper' || P.rec || recWk(p, w) || (p.recW || []).includes(w) || subsInWeek(p, w).length || reentOf(p, w) || (p.sickNext && p.sickNext.w === w)) return false;
    return !genWeek(p, w).some(x => x && x.m > 0 && (x.t === 'race' || x.t === 'test' || /^(Eventtag|Aktivierung|A-Event|Zwischenevent|Deine Zieltour)/.test(x.n || '')));
  } catch (e) { elog(e); return false; }
}
function impact(){
  const p = S.p, ph = phases(p), tot = ph[ph.length-1].to, KEY = ['long','sst','thr','vo2'], sm = (a, f) => a.reduce((q, x) => q + f(x), 0);
  let rem = 0, lost = 0, lostMin = 0, lostC = 0, gain = 0, gainM = 0, W = [], keys = [], crit = false, cmp = null;
  for (let w = S.wk; w <= tot; w++) {
    const a1 = w === S.wk ? S.plan : genWeek(p, w), a = a1.map(impOhne), b = (g => w === S.wk && hasStarted(p) ? g.map((x, i) => i < todayIdx() || (i === todayIdx() && a[i] && a[i].kept) ? a[i] : x) : g)(genWeek(p, w, true)), P = ph.find(x => w >= x.from && w <= x.to);
    const bt = sm(b, tss), at = sm(a, tss), bk = b.filter(x => KEY.includes(x.t)).length, ak = a.filter(x => KEY.includes(x.t)).length, f = P.key === 'peak' ? 1.5 : 1;
    rem += bt;
    if (bt !== at || bk !== ak) { lost += (bt - at) * f; lostMin += sm(b, x => x.m) - sm(a, x => x.m); lostC += (bt - sm(a.map((x, i) => impKrankX(x) ? b[i] : x), tss)) * f; W.push(w); if (bk > ak) { keys.push({w, c: bk - ak, lr: b.filter(x => x.t === 'long').length > a.filter(x => x.t === 'long').length}); /* lr: nur für die Anzeige (F47) */ if (P.key === 'peak' || P.key === 'taper') crit = true; } }
    const g = a1.map((x, i) => x && x.imp && x.wuLen > 0 ? {i, from:x.wuLen, to:x.m} : null).filter(Boolean);
    if (g.length) { gain += (sm(a1, tss) - at) * f; gainM += sm(a1, x => x.m) - sm(a, x => x.m); if (w > S.wk && !cmp) cmp = {w, rows:g, min:g.reduce((q, y) => q + y.to - y.from, 0)}; }
  }
  if (!W.length) return null;
  lost -= gain; lostMin -= gainM; lostC -= gain;
  const pct = rem ? lost / rem * 100 : 0, kc = keys.reduce((q, k) => q + k.c, 0), first = W[0];
  const lvl = pct <= 1 && kc === 0 ? 'ok' : pct > 8 || (crit && pct > 3) || (kc >= 3 && pct > 5) ? 'high' : pct > 3 || kc > 0 ? 'mid' : 'ok';
  let cw2 = null; for (let w = first + 1; w < tot && w <= first + 3; w++) { if (W.includes(w) || !impWkOk(p, w, ph)) continue; cw2 = w; break; } /* F46, B3: höchstens 3 Wochen später */
  return {pct, lost, lostC, lostMin:Math.round(lostMin), lvl, W, keys, kc, cw2, tot, cmp, avg: rem / (tot - S.wk + 1), comp: Math.min(120, Math.max(30, Math.round(Math.max(0, lostC) / 40 * 60 / 15) * 15))};
}
/* Gespeicherte Ausgleichs-Änderungen kommender Wochen [{w, k, o}] (auch solche, deren Einheit sich inzwischen geändert hat) */
function impOps(){ const out = []; try { Object.keys(S.ov || {}).forEach(k => { const w = +k; if (!(w > S.wk)) return; woOps(w).forEach((o, j) => { if (impIsOp(o)) out.push({w, k:j, o}); }); }); } catch (e) { elog(e); } return out; }
/* A10: krank, leicht erkältet oder richtig platt in den letzten 7 Tagen, Schmerzen in den letzten 14 Tagen (coIll) oder Krankheitsfolge in der nächsten Woche offen */
function impKrank7(){ try { if (S.p && S.p.sickNext && S.p.sickNext.w >= S.wk) return true; if ((coIll() || {}).inj) return true; for (let k = 0; k < 7; k++) if (['sick', 'neck', 'heavy'].includes(coFeelAt(iso(-k)))) return true; } catch (e) { elog(e); } return false; }
const impRows = L => L.map(q => `${SD[q.i]} ${q.from}→${q.to} Min.`).join(', ');
/* A1–A5: Ausgleich für Woche cw2 berechnen (ändert nichts). {w, rows:[{i, from, to, base, u}], P0, P, min, part, room} oder null */
function impCmpPlan(r){
  try {
    impWhy = ''; const p = S.p; if (!r || r.lvl === 'ok' || !(r.lostC > 0) || !r.cw2 || !p || !S.wk || !hasStarted(p) || r.cw2 <= S.wk || impOps().length || impKrank7()) return null;
    const w = r.cw2, P0 = genWeek(p, w), P = P0.slice(), o = (S.ov && S.ov[w] && S.ov[w].off) || {}, c = coWuMehrCtx(), rows = [];
    const ok = (x, i) => !!x && x.m > 0 && (x.t === 'base' || (x.t === 'long' && !/^Eventsimulation/.test(x.n || ''))) && !x.parts && !x.adapted && !x.sickC && !x.feel && !x.wuLen && !x.wuAdd && !x.varOf && !x.vOrig && !x.imp && !x.vac && !x.rz && !o[i]
      && !mvLocked(x) && !/^(Eventtag|Aktivierung|Deine Zieltour|Wochenend-Block)/.test(x.n || '') && coWuPreSig(w, i) === paSig(x);
    const K = P0.map((x, i) => ok(x, i) ? i : -1).filter(i => i >= 0).sort((i, j) => (P0[i].t === 'long') - (P0[j].t === 'long') || P0[j].m - P0[i].m);
    let need = r.comp, sp = 0;
    for (const i of K) {
      if (rows.length >= 2 || need < 15) break;
      const x = P[i], ds = addD(p.start, (w - 1) * 7 + i), W2 = {P, w, cur:false};
      if (coWuMehrSperre(W2, i, ds, false, c)) { sp++; continue; } /* B2: Schmerzen, Ruhe-Modus, vor dem Event, Hitze usw. wie beim Wunsch nach mehr */
      const mx = coWuMehrMax(W2, i, false, c, ds), add = Math.floor(Math.min(mx.max - x.m, need) / 15) * 15;
      if (add < 15) continue;
      const u = {...x, m:x.m + add, st:(x.st ? x.st + ' ' : '') + `Als Ausgleich ${add} Min. länger, die zusätzliche Zeit locker in Zone 2.`, wuLen:x.m, imp:1};
      rows.push({i, from:x.m, to:u.m, base:coWuPreSig(w, i), u}); P[i] = u; need -= add;
    }
    const min = rows.reduce((q, y) => q + y.to - y.from, 0); if (min < 15) { if (K.length && sp === K.length) impWhy = 'ctx'; return null; } /* ctx: alle Kandidaten durch Ruhe-Modus, Hitze, Schmerzen, Event o. Ä. gesperrt (Mengengrenzen sind vorher ausgefiltert) */
    return {w, rows, P0, P, min, part:min < r.comp, room:Math.floor(coWuBasis(P) * CO_WU_V.woche) - coWuMin(P) < 15};
  } catch (e) { elog(e); return null; }
}
let impAsk = null, impWhy = '';
/* A11: Knopf = Zustimmung. Erst prüfen (paCheck für cw2), Hinweise zeigen statt still übernehmen; dann Schnappschuss, Logbuch, Rückgängig */
function impCmpGo(force){
  const pl = impCmpPlan(impact()); impAsk = null; if (!pl) return render();
  if (!force) {
    let bud = 0; try { const b = Math.round(tbWkH(S.p, pl.w) * 60); if (b > 0 && coWuMin(pl.P0) <= b * 1.1) bud = b; } catch (e) { elog(e); }
    const c = paCheck(pl.P, pl.P0, {w:pl.w, budget:bud}); if (c.warns.length) { impAsk = {w:pl.w, warns:c.warns}; return render(); }
  }
  bkPre(`Ausgleich in Woche ${pl.w} eingeplant`);
  pl.rows.forEach(q => woAdd(pl.w, {op:'len', i:q.i, base:q.base, u:q.u, src:'imp'}));
  note(`Woche ${pl.w}: Ausgleich eingeplant`, `Als Ausgleich werden in Woche ${pl.w} lockere Einheiten länger (${impRows(pl.rows)}), zusammen ${pl.min} Min. mehr, locker in Zone 2.`, -1);
  save(); render();
}
function impCmpAbbr(){ impAsk = null; render(); }
/* A12: Ausgleich zurücknehmen (alle Ausgleichs-Änderungen, von hinten, damit die Stellen stimmen) */
function impCmpUndo(){
  const L = impOps(); impAsk = null; if (!L.length) return render();
  bkPre('Ausgleich zurückgenommen');
  L.sort((a, b) => b.w - a.w || b.k - a.k).forEach(q => woDel(q.w, q.k));
  note(`Woche ${L[0].w}: Ausgleich zurückgenommen`, 'Die Woche ist wieder so geplant wie vorher.', -1);
  save(); render();
}
/* „Wusstest du schon?“: Woche öffnen, Karte aufklappen, hinspringen */
function impDyk(){ vw = null; S.fold = S.fold || {}; S.fold.imp = true; S.fold.impA = true; save(); navGo('week'); dykFocus(document.getElementById('fx-imp') ? 'fx-imp' : 'fx-wkd'); }
const impDykOk = () => { try { return !!S.p && !!S.plan && hasStarted(S.p) && (Object.keys(S.blocked || {}).length > 0 || S.plan.some(x => x && (x.cut || x.blocked))); } catch (e) { return false; } };
/* Zielzeit bzw. Ziel-FTP oder Zeitraum bei größerer Auswirkung (unverändert aus der Karte) */
function impGoal(r, li){
  const p = S.p; let btn = '';
  if (p.goal === 'event') {
    const m = /^(\d+):(\d{1,2})$/.exec(String(p.targetTime).trim());
    if (m) { const b = +m[1] * 60 + +m[2], pc = (() => { try { const t = planCheck(p, true).sc[0].t; return t ? Math.ceil(t / 5) * 5 : 0; } catch (e) { elog(e); return 0; } })(), n = Math.max(pc, b + Math.max(5, Math.round(b * r.pct / 100 * .25 / 5) * 5)), nt = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; li.push(`Zielzeit: ${p.targetTime} Std. ist jetzt sehr ehrgeizig. Gut erreichbar sind etwa ${nt} Std., das wäre ein starkes Ergebnis.`); btn = `<button onclick="applyGoal('targetTime','${ja(nt)}')" class="ghost mt-3 !py-2 text-sm">Zielzeit auf ${nt} setzen</button>`; }
    else li.push('Zielzeit: Deine Zielzeit ist jetzt sehr ehrgeizig. Ein kleiner Puffer nimmt Druck raus.');
  } else if (p.goal === 'ftp' && p.ftpTarget > p.ftp) {
    const nt = Math.min((() => { try { return planCheck(p, true).base.mid; } catch (e) { elog(e); return 9999; } })(), p.ftp + Math.round((p.ftpTarget - p.ftp) * (1 - r.pct / 100 * .8))); li.push(`Ziel-FTP: ${p.ftpTarget} W sind jetzt sehr ehrgeizig. Gut erreichbar sind etwa ${nt} W, auch das ist ein klarer Fortschritt.`); btn = `<button onclick="applyGoal('ftpTarget',${ja(nt)})" class="ghost mt-3 !py-2 text-sm">Ziel-FTP auf ${nt} W setzen</button>`;
  } else li.push(`Zeitraum: Verlängere ihn um etwa ${Math.max(1, Math.ceil(r.lost / r.avg))} Woche(n) unter Mehr bei deinen Plänen mit „Plan anpassen“, damit die Grundlage reicht.`);
  return btn;
}
/* ---------- F47: Wochenbilanz ----------
   Kopf (auch zugeklappt): Soll-Ist-Balken der laufenden Woche (gefahren / offen / fehlt), rechts die Abweichung, darunter eine Zeile
   zu Ausgleich und Ziel. Aufgeklappt zwei Punkte (was fehlt, Ausgleich), Faustwert-Hinweis, die freiwillige Zusatzfahrt. */
const impHm = m => { const a = Math.round(Math.abs(m)); return `${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`; };
/* Soll-Ist der laufenden Woche. Soll = Plan ohne Änderungen (vergangene Tage wie geplant, wie in impact()).
   fehlt = gestrichene Minuten (Soll − Ist-Plan) + Lücke kürzer gefahrener erledigter Tage + vergangene Tage ohne Fahrt;
   gefahren = erledigte Minuten (je Tag höchstens die geplanten); offen = nur heute und kommende Tage.
   Zusammen ergeben die drei Teile das Soll (ist mehr geplant als vorher, den Ist-Plan); der Balken nie über 100 %. */
function impBal(){
  try {
    const p = S.p; if (!p || !Array.isArray(S.plan) || !hasStarted(p)) return null;
    const t = todayIdx(), a = S.plan.map(impOhne), b = genWeek(p, S.wk, true).map((x, i) => i < t || (i === t && a[i] && a[i].kept) ? a[i] : x), sm = L => L.reduce((q, x) => q + (x && x.m > 0 ? x.m : 0), 0);
    const soll = sm(b), ist = sm(a), cut = Math.max(0, soll - ist), untD = []; let done = 0, gap = 0, open = 0, unt = 0;
    a.forEach((x, i) => {
      if (!(x && x.m > 0)) return; const ac = S.actual && S.actual[i], dn = (S.done || {})[i];
      /* heute (oder später) nur eine Teilfahrt ohne Haken, z. B. Pendeln nur Hinweg: der Rest ist noch offen, nicht verpasst */
      if (dn || ac) { const d = Math.min(x.m, ac ? Math.round((ac.sec || 0) / 60) : x.m); done += d; if (!dn && i >= t) open += x.m - d; else gap += x.m - d; }
      else if (i < t) { gap += x.m; unt += x.m; untD.push(i); } /* vergangen, ohne Fahrt und ohne Haken: nur Anzeige (F47, N1), nie für den Ausgleich */
      else open += x.m;
    });
    const lost = cut + gap, tot = done + open + lost;
    return tot > 0 ? {soll, ist, done, open, lost, cut, gap, unt, untD, tot, diff:lost > 0 ? -lost : ist - soll} : null;
  } catch (e) { elog(e); return null; }
}
/* Balken mit Legende (nur Teile über 0); Bedeutung nicht nur über Farbe (Legende mit Zeiten, aria-label mit allen drei Werten) */
function impBar(B){
  const pc = v => (v / B.tot * 100).toFixed(2), seg = (v, c) => v > 0 ? `<span class="${c}" style="width:${pc(v)}%"></span>` : '';
  const lg = (c, l, v) => `<span class="wb-lg"><i class="${c}" aria-hidden="true"></i><span>${l} ${impHm(v)}</span></span>`;
  return `<div class="wb-bar" role="img" aria-label="Gefahren ${impHm(B.done)} Std., offen ${impHm(B.open)} Std., fehlt ${impHm(B.lost)} Std.">${seg(B.done, 'wb-d')}${seg(B.open, 'wb-o')}${seg(B.lost, 'wb-x')}</div>
    <div class="wb-lgs" aria-hidden="true">${B.done > 0 ? lg('wb-d', 'Gefahren', B.done) : ''}${B.open > 0 ? lg('wb-o', 'Offen', B.open) : ''}${B.lost > 0 ? lg('wb-x', 'Fehlt', B.lost) : ''}</div>`;
}
/* Gerüst der Karte: Kopf zum Auf- und Zuklappen, Balken und Zeile immer sichtbar, Inhalt nur aufgeklappt (Anker fx-imp bleibt) */
function impShell(k, def, right, top, inner){
  const o = isOpenF(k, def);
  return `<div class="mb-3" id="fx-imp"><section class="panel"><button onclick="foldTog('${ja(k)}',${ja(def)})" aria-expanded="${o}" class="flex w-full items-center gap-3 p-4 pb-2 text-left"><span class="hd min-w-0 flex-1 text-xl font-semibold">Wochenbilanz</span>${right}${chev(o)}</button>
    <div class="px-4 ${o ? 'pb-2' : 'pb-4'}">${top}</div>${o ? `<div class="px-4 pb-4 pt-2">${inner}</div>` : ''}</section></div>`;
}
/* Freiwillige Zusatzfahrt (früher eigener Kasten fx-rd) im aufgeklappten Teil */
const impRdBlock = rdx => rdx ? `<div class="mt-3 border-t pt-3" style="border-color:var(--line)" id="fx-rd">${rdx}</div>` : '';
/* Ausgleichstage kurz: „Sa 45→75, So 120→135 Min.“ */
const impRk = L => L.map(q => `${SD[q.i]} ${q.from}→${q.to}`).join(', ') + ' Min.';
/* Ausgleich eingeplant, aber keine Auswirkung mehr (Tag wieder freigegeben, Woche zurückgesetzt): Zeile und Zurücknehmen bleiben */
function impOnlyCard(L, rdx){
  const g = [...new Set(L.map(q => q.w))].sort((a, b) => a - b)[0], R = L.filter(q => q.w === g && q.o.u && q.o.u.wuLen > 0).map(q => ({i:q.o.i, from:q.o.u.wuLen, to:q.o.u.m})).sort((a, b) => a.i - b.i), min = R.reduce((q, y) => q + y.to - y.from, 0);
  const inner = `<div class="rounded-2xl p-4" style="background:#e3f6f0;border:1px solid #0a8f6a"><ul class="list-disc space-y-1 pl-5 text-sm leading-relaxed" style="color:#064e3b"><li>${R.length ? `Ausgleich eingeplant: Woche ${g}, +${min} Min. (${impRk(R)}).` : `Ausgleich eingeplant: Woche ${g}.`}</li></ul>
    <div class="flex flex-wrap gap-2"><button onclick="impCmpUndo()" class="ghost mt-3 !w-auto !px-3 text-sm" style="min-height:44px">Ausgleich zurücknehmen</button></div></div>${impRdBlock(rdx)}`;
  return impShell('imp', false, '', `<p class="text-sm" style="color:var(--mute)">${R.length ? `Ausgleich eingeplant: Woche ${g}, +${min} Min.` : `Ausgleich eingeplant: Woche ${g}.`}</p>`, inner);
}
/* Zeile unter dem Balken: Ziel je Zielart (W3, Fachabnahme F47) */
function impZiel(r, sick){
  const p = S.p; if (r.lvl !== 'high' || r.lost <= 0) return 'Ziel bleibt erreichbar';
  if (sick) return 'Ziel später prüfen';
  return p.goal === 'event' && String(p.targetTime || '').trim() ? 'Zielzeit jetzt sehr ehrgeizig' : p.goal === 'ftp' && p.ftpTarget > p.ftp ? 'Ziel-FTP jetzt sehr ehrgeizig' : 'Zeitraum eher knapp';
}
/* rdx: HTML der freiwilligen Zusatzfahrt (nur laufende Woche), wird in der aufgeklappten Karte gezeigt */
function impactCard(rdx = ''){
  const r = impact(); if (!r) { const L = impOps(); return L.length ? impOnlyCard(L, rdx) : ''; }
  const ops0 = impOps(); if (r.lvl === 'ok' && !r.cmp && !ops0.length) return ''; /* F47: nur sichtbar, wenn etwas fehlt oder ein Ausgleich eingeplant ist */
  const p = S.p, C = {ok:['#e3f6f0','#0a8f6a','#064e3b'], mid:['#fff6dc','#d9a400','#6b4e00'], high:['#fff1e6','#c2410c','#7c2d12']}[r.lvl];
  const B = (fn, l, main) => `<button onclick="${fn}" class="${main ? 'btn' : 'ghost'} mt-3 !w-auto !px-3 text-sm" style="min-height:44px">${l}</button>`, ops = ops0, sp = L => L.map(t => `<span class="block">${t}</span>`).join('');
  /* Balken nur, wenn die laufende Woche selbst abweicht; sonst steht der Befund als Text im Kopf */
  const Bl = impBal(), bar = Bl && r.W.includes(S.wk) && (Bl.lost > 0 || Bl.ist !== Bl.soll) ? Bl : null, sick = !(r.lostC > 0) || impKrank7();
  /* Punkt 1: was fehlt (Zeit wie im Kopf, Schlüsseleinheit); bei mehr Umfang bleibt nur die Schlüsseleinheit */
  const kcT = r.kc === 1 ? (r.keys.some(k => k.lr) ? 'der Long Ride (Schlüsseleinheit)' : 'eine Intervalleinheit (Schlüsseleinheit)') : r.kc > 1 ? `${r.kc} Schlüsseleinheiten` : '';
  const fm = bar ? Math.max(0, bar.lost) : r.lost > 0 ? Math.max(0, r.lostMin) : 0;
  /* N1: Anteil ohne Haken (vergangene Tage ohne Fahrt) getrennt nennen; Schlüsseleinheit nur, wenn sie wirklich gestrichen wurde (r.kc) */
  const un = bar && fm > 0 && bar.unt > 0 ? `${impHm(bar.unt)} ohne Haken (${bar.untD.map(i => SD[i]).join(', ')})` : '', dv = [kcT, un].filter(Boolean).join(' und ');
  const miss = fm > 0 ? [dv ? `Fehlt: ${impHm(fm)} Std., davon ${dv}.` : `Fehlt: ${impHm(fm)} Std.`] : kcT ? [r.kc > 1 ? `Es fehlen ${kcT}.` : `Es fehlt ${kcT}.`] : [];
  if (un) miss.push('Doch gefahren? In der Tageskarte abhaken.');
  if (r.kc) miss.push('Harte Einheiten holst du nicht nach.');
  let cmpL = [], cmpB = '', goalL = [], goalB = '', line = '', pl = null;
  if (r.cmp || ops.length) {
    cmpL.push(r.cmp ? `Ausgleich eingeplant: Woche ${r.cmp.w}, +${r.cmp.min} Min. (${impRk(r.cmp.rows)}).` : `Dein Ausgleich in Woche ${ops[0].w} passt nach einer Änderung nicht mehr zum Plan.`);
    line = r.cmp ? `Ausgleich in Woche ${r.cmp.w} eingeplant` : 'Ausgleich passt nicht mehr';
    cmpB = B('impCmpUndo()', 'Ausgleich zurücknehmen');
    if (r.lvl === 'high' && r.lost > 0 && !sick) goalB = impGoal(r, goalL);
  }
  else if (r.lost <= 0) { cmpL.push('Mehr Umfang als geplant. Das hilft, solange Schlaf und Erholung stimmen. Der Plan bleibt unverändert.'); line = r.kc && bar ? (r.kc > 1 ? `${r.kc} Schlüsseleinheiten fehlen` : '1 Schlüsseleinheit fehlt') : 'Kein Ausgleich nötig'; } /* W4: Schlüsseleinheit bleibt sichtbar */
  else if (r.lvl === 'ok') { cmpL.push('Das lässt sich ohne Ausgleich verkraften. Dein Ziel bleibt realistisch.'); line = 'Kein Ausgleich nötig'; }
  else {
    pl = r.cw2 ? impCmpPlan(r) : null; const rest = ' Den Rest holst du nicht nach.';
    line = pl ? `Ausgleich in Woche ${pl.w}` : !(r.lostC > 0) ? 'Kein Nachholen nach Krankheit' : impKrank7() ? 'Erst wieder fit werden' : !r.cw2 ? 'Kein Ausgleich in den nächsten 3 Wochen' : impWhy === 'ctx' ? 'Heute erst erholen – Ausgleich später' : `Kein Platz in Woche ${r.cw2}`;
    /* Nur ein Teil passt wegen der 110-%-Grenze: kurzer Zusatz */
    if (pl) cmpL.push(`Ausgleich Woche ${pl.w}: +${pl.min} Min. locker (${impRk(pl.rows)})${pl.part && pl.room ? ', max. 110 % des Plans' : ''}.`);
    else cmpL.push(!(r.lostC > 0) ? 'Ausfälle wegen Krankheit holst du nicht nach. Der Plan läuft normal weiter.' : impKrank7() ? 'Nach Krankheit, Schmerzen oder großer Müdigkeit plant die App keinen Ausgleich ein. Erst wieder fit werden, ein Ausgleich ist kein Muss.'
      : !r.cw2 ? 'In den nächsten drei Wochen passt kein Ausgleich (Erholung, Entlastung, Event oder Fitness-Check).' + rest : impWhy === 'ctx' ? `In Woche ${r.cw2} plant die App gerade keinen Ausgleich ein.` : `In Woche ${r.cw2} passt kein Ausgleich, ohne einzelne Einheiten zu stark zu verlängern.${rest}`); /* F46, B1: nie mehr „rund … Min.“ ohne Knopf */
    if (r.lvl === 'high' && !sick) goalB = impGoal(r, goalL);
    if (pl) cmpB = impAsk && impAsk.w === pl.w ? `<div class="wp-warn wp-ask mt-3" role="alert"><p class="wp-q">Ausgleich in Woche ${pl.w} trotzdem einplanen?</p>${impAsk.warns.map(t => `<p>${wpI('warn', 16)}<span>${esc(t)}</span></p>`).join('')}<div class="mt-2 flex flex-wrap items-center gap-2">${B('impCmpGo(true)', 'Trotzdem einplanen', true).replace(' mt-3', '')}<button class="wp-txt" onclick="impCmpAbbr()">Abbrechen</button></div></div>` : B('impCmpGo()', 'Ausgleich einplanen', true);
  }
  /* Zwei Punkte: was fehlt; Ausgleich (mit Knopf) bzw. kurzer Grund. Das Ziel steht im Kopf; nur bei größerer Auswirkung der Vorschlag zum Ziel im zweiten Punkt */
  const li = [miss.length ? `<li>${miss.map(t => `<span>${t}</span>`).join(' ')}</li>` : '',
    `<li>${sp(cmpL)}${cmpB ? `<div class="flex flex-wrap gap-2">${cmpB}</div>` : ''}${goalL.length ? `<span class="mt-2 block">${goalL.join(' ')}</span>` : ''}${goalB ? `<div class="flex flex-wrap gap-2">${goalB}</div>` : ''}</li>`].filter(Boolean);
  const inner = `<div class="rounded-2xl p-4" style="background:${esc(C[0])};border:1px solid ${esc(C[1])}">
    <ul class="list-disc space-y-2 pl-5 text-sm leading-relaxed" style="color:${esc(C[2])}">${li.join('')}</ul><p class="mt-2 text-xs" style="color:${esc(C[2])}">Faustwerte, keine Prognose.</p></div>${impRdBlock(rdx)}`;
  const right = bar ? `<span class="hd shrink-0 text-lg font-semibold ${bar.diff < 0 ? 'wb-neg' : ''}" style="${bar.diff < 0 ? '' : 'color:var(--ok)'}">${bar.diff < 0 ? '−' : '+'}${impHm(bar.diff)} Std.</span>` : '';
  const kcH = r.kc > 1 ? `${r.kc} Schlüsseleinheiten fehlen` : '1 Schlüsseleinheit fehlt';
  /* ohne Balken: Befund als Text; Schlüsseleinheit vor „mehr Umfang“ (W4) */
  const nb = r.kc && r.lost <= 0 ? `<span>${kcH}</span> · <span>mehr Umfang als geplant</span>` : r.lostMin > 0 ? `${r.lostMin} Min. weniger in Woche ${r.W.join(', ')}` : r.lost <= 0 ? 'Mehr Umfang als geplant' : r.kc ? kcH : 'Etwas weniger Belastung als geplant';
  const top = `${bar ? impBar(bar) : `<p class="text-sm" style="color:var(--mute)">${nb}</p>`}
    <p class="${bar ? 'mt-2 ' : 'mt-1 '}text-sm font-semibold" style="color:var(--ink)"><span>${line}</span> · <span>${impZiel(r, sick)}</span></p>`;
  /* Ist ein Ausgleich möglich (Knopf), startet die Karte offen: eigener Schlüssel, damit ein früher zugeklapptes S.fold.imp nicht gewinnt */
  const ask = !!pl && !r.cmp && !ops.length;
  return impShell(ask ? 'impA' : 'imp', ask, right, top, inner);
}
