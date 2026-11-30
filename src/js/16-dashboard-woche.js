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
const bdg = x => [x.blocked && 'gesperrt', x.moved && 'verschoben', x.cut && 'gekürzt', x.soft && !x.cut && 'sanfter Einstieg'].filter(Boolean).map(t => `<b class="rounded-full px-2 text-xs" style="background:#ffd45c;color:#3b2a00">${t}</b>`).join('');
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
  const t = todayIdx(), old = S.plan || [], fresh = genWeek(S.p, S.wk), bl = {};
  /* Wurde eine Einheit schon auf einen vergangenen Tag vorgezogen, bleibt ihr ursprünglicher Tag frei */
  const pulled = new Set(old.map((x, i) => keepDay(i, t) && x && x.moved && x.from >= t ? x.from : -1));
  S.plan = fresh.map((x, i) => keepDay(i, t) ? old[i] || x : pulled.has(i) && !keepDay(i, t) ? {...REST} : x);
  Object.keys(S.blocked || {}).forEach(k => { if (keepDay(+k, t)) bl[k] = S.blocked[k]; }); S.blocked = bl;
  S.log = (S.log || []).filter(l => !l.user || (l.d >= 0 && keepDay(l.d, t)));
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
  if (x.noCom && x.orig && !S.done[i]) return b(`toggleCom(${ja(i)})`, 'Doch pendeln') + b(`cutDay(${ja(i)})`, 'Kürzen (−30 %)') + b(`toggleBlock(${ja(i)})`, 'Tag nicht möglich');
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
function clearOv(w){ if (S.ov) delete S.ov[w]; save(); render(); }
/* Ohne Pendeln: Die Fahrt am Stück bleibt mindestens 15 Min. kürzer als der Long Ride der Woche (geplante Dauer), mindestens 45 Min.;
   ohne Long Ride oder bei einem Long Ride unter 60 Min. höchstens 60 Min. Die fehlende Zeit verfällt (Fachregeln R6, R7). */
function lrcComLim(i){
  const L = (S.plan || []).filter((x, j) => j !== i && x && x.t === 'long' && !x.blocked && !(S.blocked && S.blocked[j]) && !/^Eventtag|^Deine Zieltour/.test(x.n || '')).sort((a, b) => b.m - a.m)[0];
  return L && L.m >= 60 ? Math.max(45, L.m - 15) : 60;
}
/* Rechenteil von toggleCom (ändert S nicht; auch für „Frag den Coach“, coWuPruef und coWuDo): neuer Tag i mit Logbucheintrag {y, t, x} oder null */
function wkComNeu(i){
  const x = S.plan[i];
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
  const wc = wpCard(w), rz = rzWeekBtn(w) ? `<div class="mb-2 flex justify-end">${rzWeekBtn(w)}</div>` : '';
  if (wc) return `<div class="mb-3" id="fx-wp">${wc}${rz}</div>`;
  const o = (S.ov && S.ov[w]) || {off:{}, com:{}}, t = todayIdx(), p = S.p, has = !cur && S.ov && S.ov[w];
  const offRow = SD.map((x, i) => cur ? (i < t ? dis(x) : chip(x, S.blocked[i], `toggleBlock(${ja(i)})`)) : chip(x + (o.off[i] ? '*' : ''), o.off[i], `toggleOff(${ja(w)},${ja(i)})`)).join('');
  const comRow = SD.map((x, i) => {
    if (comWe(i) && !(cur ? S.plan[i] && (S.plan[i].t === 'com' || S.plan[i].parts) : (S.ov && S.ov[w] && S.ov[w].com && S.ov[w].com[i]))) return dis(x);
    if (cur) { const y = S.plan[i]; return i < t || S.blocked[i] || S.done[i] || !(y.t === 'com' || y.t === 'rest' || y.parts || y.noCom || comAble(y, i)) ? dis(x) : chip(x, y.t === 'com' || !!y.parts, `toggleCom(${ja(i)})`); }
    if (o.off[i]) return dis(x);
    return chip(x + (o.com[i] !== undefined ? '*' : ''), o.com[i] === undefined ? p.commute[i] : o.com[i], `toggleComF(${ja(w)},${ja(i)})`);
  }).join('');
  const showCom = isComm(p), std = wkStdCom(p);
  return `<div class="mb-3" id="fx-wp">${rz}${fold('wp', cur ? 'Diese Woche nicht alles machbar?' : `Woche ${w} im Voraus planen`, `
  <p class="mb-3 mt-1 text-sm" style="color:var(--mute)">${cur ? 'Sperre Tage, an denen du nicht trainieren kannst: Die Einheit rutscht auf einen freien Tag. Pendeln kannst du zusätzlich ein- oder ausschalten. Einzelne Einheiten lassen sich in der Karte kürzen oder verschieben.' : 'Trage ein, wann du in dieser Woche nicht fahren kannst oder anders pendelst als sonst. Der Plan wird sofort neu verteilt.'}</p>
  <p class="mb-1.5 text-sm font-semibold">Kein Training möglich</p><div class="chips mb-3">${offRow}</div>
  ${showCom ? `<p class="mb-1.5 text-sm font-semibold">Mit dem Rad zur Arbeit</p><div class="chips">${comRow}</div>
  <p class="mt-2 text-xs" style="color:var(--mute)"><span>Standard-Pendeltage: ${std}.</span>${cur ? '' : ' <span>Ein Stern markiert Abweichungen vom Standard.</span>'} <span>Am Wochenende kein Pendeln.</span></p>` : ''}
  ${cur ? '<button onclick="resetWeek()" class="ghost mt-3 !py-2 text-sm">Wochenplan zurücksetzen</button>' : has ? `<button onclick="clearOv(${ja(w)})" class="ghost mt-3 !py-2 text-sm">Angaben für diese Woche löschen</button>` : ''}`, false)}</div>`;
};
/* ---------- Auswirkungen auf den Gesamtplan ---------- */
function impact(){
  const p = S.p, ph = phases(p), tot = ph[ph.length-1].to, KEY = ['long','sst','thr','vo2'], sm = (a, f) => a.reduce((q, x) => q + f(x), 0);
  let rem = 0, lost = 0, lostMin = 0, W = [], keys = [], crit = false;
  for (let w = S.wk; w <= tot; w++) {
    const a = w === S.wk ? S.plan : genWeek(p, w), b = (g => w === S.wk && hasStarted(p) ? g.map((x, i) => i < todayIdx() || (i === todayIdx() && a[i] && a[i].kept) ? a[i] : x) : g)(genWeek(p, w, true)), P = ph.find(x => w >= x.from && w <= x.to);
    const bt = sm(b, tss), at = sm(a, tss), bk = b.filter(x => KEY.includes(x.t)).length, ak = a.filter(x => KEY.includes(x.t)).length;
    rem += bt;
    if (bt !== at || bk !== ak) { lost += (bt - at) * (P.key === 'peak' ? 1.5 : 1); lostMin += sm(b, x => x.m) - sm(a, x => x.m); W.push(w); if (bk > ak) { keys.push({w, c: bk - ak}); if (P.key === 'peak' || P.key === 'taper') crit = true; } }
  }
  if (!W.length) return null;
  const pct = rem ? lost / rem * 100 : 0, kc = keys.reduce((q, k) => q + k.c, 0), first = W[0];
  const lvl = pct <= 1 && kc === 0 ? 'ok' : pct > 8 || (crit && pct > 3) || (kc >= 3 && pct > 5) ? 'high' : pct > 3 || kc > 0 ? 'mid' : 'ok';
  let cw2 = null; for (let w = first + 1; w < tot; w++) { if (W.includes(w) || recWk(S.p, w) || ph.find(x => w >= x.from && w <= x.to).key === 'taper') continue; cw2 = w; break; }
  return {pct, lost, lvl, W, keys, kc, cw2, tot, avg: rem / (tot - S.wk + 1), comp: Math.min(120, Math.max(30, Math.round(Math.max(0, lost) / 40 * 60 / 15) * 15))};
}
function impactCard(){
  const r = impact(); if (!r) return '';
  const p = S.p, C = {ok:['#e3f6f0','#0a8f6a','#064e3b','Geringe Auswirkung'], mid:['#fff6dc','#d9a400','#6b4e00','Spürbare Auswirkung'], high:['#fff1e6','#c2410c','#7c2d12','Größere Auswirkung']}[r.lvl];
  const li = [`Belastung: ${r.lost >= 0 ? '−' : '+'}${Math.abs(Math.round(r.lost))} TSS (${Math.abs(r.pct).toFixed(1).replace('.', ',')} % der Restplanung) in Woche ${r.W.join(', ')}.`];
  if (r.kc) li.push(`${r.kc} Schlüsseleinheit${r.kc > 1 ? 'en' : ''} (Long Ride oder Intervalle) betroffen, Woche ${r.keys.map(k => k.w).join(', ')}.`);
  let btn = '';
  if (r.lost <= 0) li.push('Mehr Umfang als geplant. Das hilft, solange Schlaf und Erholung stimmen. Der Plan bleibt unverändert.');
  else if (r.lvl === 'ok') li.push('Das lässt sich ohne Ausgleich verkraften. Dein Ziel bleibt realistisch.');
  else {
    li.push(r.cw2 ? `Ausgleich: Plane in Woche ${r.cw2} (ab ${wd(p, r.cw2)}) rund ${r.comp} Min. zusätzlichen Grundlagenumfang ein, z. B. als längere Ausfahrt.${r.kc ? ' Eine ausgefallene harte Einheit holst du dort nach, indem du eine Grundlageneinheit ersetzt.' : ''}` : 'Ausgleich: Bis zum Zieltermin bleibt kein Wochenfenster mehr, das nicht Erholung oder Entlastung ist.');
    if (r.lvl === 'mid') li.push('Mit diesem Ausgleich bleibt dein Ziel erreichbar.');
    else if (p.goal === 'event') {
      const m = /^(\d+):(\d{1,2})$/.exec(String(p.targetTime).trim());
      if (m) { const b = +m[1] * 60 + +m[2], pc = (() => { try { const t = planCheck(p, true).sc[0].t; return t ? Math.ceil(t / 5) * 5 : 0; } catch (e) { elog(e); return 0; } })(), n = Math.max(pc, b + Math.max(5, Math.round(b * r.pct / 100 * .25 / 5) * 5)), nt = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; li.push(`Zielzeit: ${p.targetTime} Std. ist jetzt sehr ehrgeizig. Gut erreichbar sind etwa ${nt} Std., das wäre ein starkes Ergebnis.`); btn = `<button onclick="applyGoal('targetTime','${ja(nt)}')" class="ghost mt-3 !py-2 text-sm">Zielzeit auf ${nt} setzen</button>`; }
      else li.push('Zielzeit: Deine Zielzeit ist jetzt sehr ehrgeizig. Ein kleiner Puffer nimmt Druck raus.');
    } else if (p.goal === 'ftp' && p.ftpTarget > p.ftp) {
      const nt = Math.min((() => { try { return planCheck(p, true).base.mid; } catch (e) { elog(e); return 9999; } })(), p.ftp + Math.round((p.ftpTarget - p.ftp) * (1 - r.pct / 100 * .8))); li.push(`Ziel-FTP: ${p.ftpTarget} W sind jetzt sehr ehrgeizig. Gut erreichbar sind etwa ${nt} W, auch das ist ein klarer Fortschritt.`); btn = `<button onclick="applyGoal('ftpTarget',${ja(nt)})" class="ghost mt-3 !py-2 text-sm">Ziel-FTP auf ${nt} W setzen</button>`;
    } else li.push(`Zeitraum: Verlängere ihn um etwa ${Math.max(1, Math.ceil(r.lost / r.avg))} Woche(n) unter Mehr bei deinen Plänen mit „Plan anpassen“, damit die Grundlage reicht.`);
  }
  /* F46: aufklappbar (Start zu), Stufe in der Kopfzeile, Farbfläche im Inhalt; Anker fx-imp */
  const inner = `<div class="rounded-2xl p-4" style="background:${esc(C[0])};border:1px solid ${esc(C[1])}">
    <ul class="list-disc space-y-1 pl-5 text-sm leading-relaxed" style="color:${esc(C[2])}">${li.map(x => `<li>${x}</li>`).join('')}</ul><p class="mt-2 text-xs" style="opacity:.75;color:${esc(C[2])}">Faustwerte zur Orientierung, kein validiertes Prognosemodell.</p>${btn}</div>`;
  return `<div class="mb-3" id="fx-imp">${fold('imp', 'Auswirkungen auf deinen Plan', inner, false, C[3])}</div>`;
}

