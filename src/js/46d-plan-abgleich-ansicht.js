/* ---------- F90 „Passt der Plan noch?“: Anzeige ----------
   Alle Funktionen lesen nur den gespeicherten Stand (ppSt, 46c) und geben ohne Stand '' zurück: Karte auf „Heute“ (ppKarte),
   Zeile im Kasten „Plan:“ der Fahrtbewertung (ppZeile), Wochenampel (ppAmpel) und Blockbilanz (ppBlockHtml).
   Wortlaut nach P-7: Zahlen ausgeschrieben, „Belastung“, „Fitness“, „Form“. Die Bedeutung steht immer im Wort, Farbe und
   Strichsymbol kommen nur dazu (Türkis, Blau, Navy; kein Gelb, kein Rot). ---------- */
const ppHm = m => { const n = Math.max(0, Math.round(+m || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const ppN = (x, d) => (typeof x === 'number' && isFinite(x) ? Math.round(x) : d);
const ppTag = j => DAYS[j >= 0 && j <= 6 ? Math.floor(j) : 0];
const PP_TYP = {sst:'Sweet Spot', thr:'Schwelle', vo2:'VO2max', long:'Long Ride', test:'Fitness-Check', race:'Rennen'};
/* Strichsymbole im eckigen Rahmen: ok (Haken), auge (beobachten), ab (Linie knickt weg), vor (Pfeil), aus (Strich) */
const PP_SYM = {
  ok:'<path d="M6.5 12.5l3.5 3.5 7.5-8"/>',
  auge:'<path d="M4.5 12c2-3.3 4.5-5 7.5-5s5.5 1.7 7.5 5c-2 3.3-4.5 5-7.5 5s-5.5-1.7-7.5-5z"/><circle cx="12" cy="12" r="2"/>',
  ab:'<path d="M5 9h6l6 7"/><path d="M17 11.5V16h-4.5"/><path d="M12.5 9H19" stroke-dasharray="1.5 2"/>',
  vor:'<path d="M6 12h11M13 8l4 4-4 4"/>',
  aus:'<path d="M7 12h10"/>'
};
const ppIco = k => `<svg class="pp-i" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><rect x=".75" y=".75" width="22.5" height="22.5"/>${PP_SYM[k] || PP_SYM.aus}</svg>`;
/* Richtung eines Zeichens: Pfeil nach unten (hinter), Strich (im Plan), Pfeil nach oben (voraus) – immer mit Wort */
const ppPfeil = r => `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="square" aria-hidden="true">${r < 0 ? '<path d="M8 3v10M4 9l4 4 4-4"/>' : r > 0 ? '<path d="M8 13V3M4 7l4-4 4 4"/>' : '<path d="M3 8h10"/>'}</svg>`;

/* Grund eines Urteils als Satz (u.gr). Unbekannte Gründe ergeben keinen Satz. */
function ppGrund(u){
  const j = u.j, G = {
    passt:'Zeit und Schlüsseleinheiten liegen im Plan.',
    zeit:'Du liegst etwas unter dem geplanten Umfang. Die App schaut weiter hin, zu tun ist nichts.',
    zeit2:'Du liegst deutlich unter dem geplanten Umfang. Die App schaut weiter hin, zu tun ist nichts.',
    mehr:'Du fährst etwas mehr als geplant. Die App schaut weiter hin, zu tun ist nichts.',
    unter:'Eine harte Einheit lag unter dem Ziel. Das kann ein einzelner Tag sein, die App schaut weiter hin.',
    last:'Deine Belastung liegt deutlich über dem Plan.',
    fit:'Deine Fitness steigt gerade schneller, als der Plan vorsieht.',
    locker:'Die lockere Einheit entfällt. Der Plan läuft unverändert weiter.',
    long:'Der Long Ride entfällt. Der Plan läuft unverändert weiter.',
    schl:'Eine Schlüsseleinheit ist ausgefallen.',
    wieder:j != null ? `Die Einheit ist ausgefallen. Der Reiz kommt am ${ppTag(j)} wieder, zu tun ist nichts.` : 'Die Einheit ist ausgefallen. Der Reiz kommt nächste Woche wieder, zu tun ist nichts.',
    mehrf:'In den letzten Wochen sind mehrere Einheiten ausgefallen.',
    block:'Die Blockbilanz zeigt: Training und Plan laufen auseinander.',
    f42:'Die App hat die nächste Einheit bereits entlastet. Mehr ist nicht nötig.',
    krank:'Du warst krank. Ausgefallene Einheiten zählen nicht, der Plan wird gerade nicht bewertet.',
    pause:'Nach einer längeren Pause gilt der Wiedereinstieg. Der Plan wird gerade nicht bewertet.',
    urlaub:'Im Urlaub zählen ausgefallene Einheiten nicht. Der Plan wird gerade nicht bewertet.',
    einstieg:'Im Wiedereinstieg wird der Plan nicht bewertet.',
    taper:'Im Tapering wird der Plan nicht bewertet. Jetzt zählt Erholung.',
    event:'In der Eventwoche wird der Plan nicht bewertet.',
    regen:'In der Regeneration nach dem Event wird der Plan nicht bewertet.',
    daten:'Noch zu wenig Daten für ein Urteil. Ab 28 Tagen mit Fahrten prüft die App, ob der Plan noch passt.'
  };
  return G[u.gr] || (u.st === 'daten' ? G.daten : u.st === 'passt' ? G.passt : '');
}
/* Zahlen zum Urteil als Paare [Bezeichnung, Wert]. Es erscheint nur, was gespeichert ist. */
function ppFakten(u){
  const out = [];
  if (u.pm > 0 && u.dm >= 0) out.push(['Zeit diese Woche', `${ppHm(u.dm)} von ${ppHm(u.pm)} Std., ${ppN(u.zp, Math.round(u.dm / u.pm * 100))} %`]);
  if (u.bp > 0) out.push(['Belastung diese Woche', `${ppN(u.bp, 0)} % des Plans`]);
  if (Array.isArray(u.sk) && u.sk[1] > 0) out.push(['Schlüsseleinheiten', `${ppN(u.sk[0], 0)} von ${ppN(u.sk[1], 0)} gefahren`]);
  if (typeof u.fa === 'number' && isFinite(u.fa) && (u.gr === 'fit' || u.gr === 'last')) out.push(['Fitness in 7 Tagen', `${u.fa > 0 ? '+' : u.fa < 0 ? '−' : ''}${Math.abs(Math.round(u.fa))} Punkte`]);
  return out;
}
const ppFaktenHtml = L => L.length ? `<ul class="pp-f">${L.map(([a, b]) => `<li><span>${esc(a)}</span><b>${esc(b)}</b></li>`).join('')}</ul>` : '';
/* Vorschlag: Sätze, Zeilen je Woche und Beschriftung des einen Knopfs */
function ppVorTxt(v){
  const T = PP_TYP, h = ppHm;
  if (v.art === 'entl') return v.typ === 'long' ? `Fahr den Long Ride am ${ppTag(v.j)} etwa ein Viertel kürzer. Danach läuft der Plan normal weiter.` : `Fahr die Einheit am ${ppTag(v.j)} mit weniger Intervallen. Danach läuft der Plan normal weiter.`;
  if (v.art === 'ersatz') return T[v.typ] && T[v.statt] ? `${T[v.typ]} statt ${T[v.statt]} am ${ppTag(v.j)}. Die Zahl der harten Einheiten bleibt gleich.` : '';
  if (v.art === 'woche') return v.von > 0 && v.auf > 0 ? `${v.pw > 0 && v.pw === S.wk ? 'Diese Woche' : 'Nächste Woche'} ${h(v.auf)} statt ${h(v.von)} Std. Das entspricht dem, was du zuletzt gefahren bist, plus höchstens 10 %. Harte Einheiten bleiben, lockere werden kürzer oder entfallen.` : '';
  if (v.art === 'block') return (v.n > 1 ? `Die nächsten ${ppN(v.n, 2)} Wochen richten sich nach dem, was du zuletzt gefahren bist, und steigen dann Woche für Woche wieder an.` : 'Die nächste Woche richtet sich nach dem, was du zuletzt gefahren bist.') + (v.ziel ? ' Bis zum Rennen sind es weniger als 8 Wochen. Prüf im Plan-Check auch dein Ziel.' : '');
  if (v.art === 'ftp') return v.st === 'ja' ? (v.tw > 0 ? `In Woche ${ppN(v.tw, 0)} ist ein Fitness-Check eingeplant. Danach stimmen die Vorgaben wieder.` : 'Ein Fitness-Check ist eingeplant. Danach stimmen die Vorgaben wieder.') : 'Deine Leistung liegt über dem Plan. Prüf deinen FTP, damit die Vorgaben wieder stimmen. Der Knopf plant für nächste Woche einen Fitness-Check ein.';
  if (v.art === 'plus') return v.von > 0 && v.auf > 0 ? `Nächste Woche ${h(v.auf)} statt ${h(v.von)} Std., nur mehr Grundlage. Es kommt keine harte Einheit dazu.` : '';
  return '';
}
const ppVorWl = v => Array.isArray(v.wl) ? v.wl.filter(x => ppObj(x) && x.pw > 0 && x.von > 0 && x.auf > 0).slice(0, 4).map(x => [`Woche ${ppN(x.pw, 0)}`, `${ppHm(x.auf)} statt ${ppHm(x.von)} Std.`]) : [];
const PP_KN = {entl:'Einheit entlasten', ersatz:'Einheit tauschen', woche:'Folgewoche anpassen', block:'Folgewochen anpassen', ftp:'FTP prüfen', plus:'Umfang erhöhen'};
const ppKnTxt = v => v.art === 'woche' && v.pw > 0 && v.pw === S.wk ? 'Woche anpassen' : PP_KN[v.art];
const ppKnopf = (cls, fn, l) => `<button class="${cls} !w-auto !px-3" style="min-height:44px" onclick="${fn}()">${esc(l)}</button>`;
/* Vorschlag mit genau einem Knopf und „Plan so lassen“; nach der Annahme „Zurücknehmen“. nurText: kein Knopf (P-25). */
function ppVorHtml(v, nurText){
  const t = ppVorTxt(v); if (!t) return '';
  const wl = ppFaktenHtml(ppVorWl(v));
  if (v.st === 'ja') return `<p class="pp-v"><b>Übernommen:</b> ${esc(t)}</p>${wl}<div class="pp-kn">${ppKnopf('ghost', 'ppZurueck', 'Zurücknehmen')}</div>`;
  if (v.st !== 'offen') return '';
  return `<p class="pp-v"><b>Vorschlag:</b> ${esc(t)}</p>${wl}${nurText ? '<p class="pp-s">Dazu gibt es heute schon einen anderen Hinweis. Deshalb steht hier kein Knopf.</p>' : `<div class="pp-kn">${ppKnopf('btn', 'ppJa', ppKnTxt(v))}${ppKnopf('ghost', 'ppNein', 'Plan so lassen')}</div>`}`;
}
const ppVLive = v => !!v && (typeof v.bis !== 'string' || v.bis >= iso(0));
/* Abstimmung mit den anderen Hinweisen (P-25), alles von außen gelesen: 2 = ganz still, 1 = nur Text, 0 = frei */
function ppStill(){
  try {
    if (gapInfo()) return 2;
    if (S.pending) return 1;
    /* Coach (von außen gelesen, nur während des Aufbaus der Seite gefüllt): R1 ganz still; R2, R10a, R10b und jeder Knopf des Coachs: nur Text */
    const cr = typeof coMemo !== 'undefined' && coMemo && coMemo.r && !hsAusL().includes('coach') ? coMemo.r : null;
    if (cr && cr.id === 'R1') return 2;
    if (cr && (cr.kn || ['R2', 'R10a', 'R10b'].includes(cr.id))) return 1;
    const today = iso(0); if (S.ae && Array.isArray(S.ae.L) && S.ae.L.some(e => e && e.d === today && e.st === 'on')) return 1;
    if (ovlCard()) return 1;
  } catch (e) { elog(e); }
  return 0;
}
/* Karte auf „Heute“: Urteil mit Grund in Zahlen. Bei „passt“, Ausnahmen und zu wenig Daten bleibt die Startseite ruhig
   (Entscheidung: ruhige Zeile nach der Fahrt plus Wochenampel). */
function ppKarte(){
  try {
    if (!ppSt() || !S.plan || !hasStarted(S.p)) return '';
    const today = iso(0), u0 = ppU(), v0 = ppV(), v = ppVLive(v0) ? v0 : null;
    const vo = !!v && v.st === 'offen', vj = !!v && v.st === 'ja', vz = !!v0 && v0.st === 'zurueck' && v0.zd === today;
    const u = u0 && u0.d === today ? u0 : null, uZeigt = !!u && (u.st === 'beob' || u.st === 'aus');
    if (!vo && !vj && !vz && !uZeigt) return '';
    const still = ppStill(); if (still === 2) return '';
    /* Zahlen: das Urteil vom Tag des Vorschlags, bei der Blockbilanz deren Hauptzeichen */
    const uv = (vo || vj) && u0 && u0.d === v.d ? u0 : u;
    let fakten = uv ? ppFakten(uv) : [], grund = uv ? ppGrund(uv) : '';
    if ((vo || vj) && v.bw > 0) { const b = ppB(v.bw); if (b) { fakten = ppZeichen(b).filter(z => z.haupt).slice(0, 2).map(z => [z.l, z.w]); grund = `Blockbilanz Woche ${ppN(b.von, 0)} bis ${ppN(b.bis, 0)}: ${PP_ERGW[b.erg]}.`; } }
    const kopf = vj ? ['ok', 'plan', 'Plan angepasst'] : vz ? ['aus', 'beob', 'Änderung zurückgenommen'] : vo ? ['vor', 'ab', 'Vorschlag'] : u.st === 'aus' ? ['aus', 'beob', 'Einheit ausgefallen'] : ['auge', 'beob', 'Beobachten'];
    const inhalt = vz ? '<p class="pp-g">Der Plan ist wieder wie vorher.</p>' : `${grund ? `<p class="pp-g">${esc(grund)}</p>` : ''}${ppFaktenHtml(fakten)}${vo || vj ? ppVorHtml(v, still === 1) : ''}`;
    if (!vz && !grund && !fakten.length && !(vo || vj)) return '';
    return `<section class="panel pp-k pp-${kopf[1]} p-4" id="fx-ppk"><p class="eyebrow">Passt der Plan noch?</p><div class="pp-h">${ppIco(kopf[0])}<p class="pp-t">${kopf[2]}</p></div>${inhalt}</section>`;
  } catch (e) { elog(e); return ''; }
}
/* Ruhige Zeile für den Kasten „Plan:“ der Fahrtbewertung. Nur für die Fahrt, zu der das letzte Urteil gehört (Planwoche w, Tag i). */
function ppZeile(e, w, i){
  try {
    const u = ppU(); if (!u || u.an !== 'fahrt' || !e || u.pw !== w || u.ti !== i) return '';
    const z = ppFakten(u).filter(f => f[0] !== 'Fitness in 7 Tagen'), zahl = [];
    z.forEach(([a, b]) => { zahl.push(a === 'Zeit diese Woche' ? `Diese Woche ${b}.` : a === 'Belastung diese Woche' ? `Belastung ${b}.` : `${a}: ${b}.`); });
    const kopf = u.st === 'passt' ? 'Plan passt.' : u.st === 'beob' ? 'Beobachten.' : u.st === 'vor' ? 'Dazu gibt es einen Vorschlag auf der Startseite.' : '';
    const g = u.st === 'passt' || u.st === 'vor' ? (u.st === 'vor' ? ppGrund(u) : '') : ppGrund(u);
    return [kopf, g, u.st === 'ausn' || u.st === 'daten' ? '' : zahl.join(' ')].filter(Boolean).join(' ');
  } catch (er) { elog(er); return ''; }
}
/* Neutrale Sätze der Fahrtbewertung, die die Zeile in der Anzeige ersetzt; e.adj selbst bleibt unverändert (Logbuch, Coach) */
const PP_NEUTRAL = ['Der Plan läuft wie vorgesehen weiter.', 'Nachholen musst du nichts, der Plan läuft normal weiter.', 'Der Plan bleibt vorerst, wie er ist.'];
function ppAdj(e, w, i){
  const adj = e && e.adj ? String(e.adj) : ''; let z = '';
  try { z = ppZeile(e, w, i); } catch (er) { elog(er); }
  if (!z) return adj;
  let rest = adj; PP_NEUTRAL.forEach(n => { if (rest.startsWith(n)) rest = rest.slice(n.length).trim(); });
  return rest ? z + ' ' + rest : z;
}
/* Wochenampel im Wochenrückblick: Strichsymbol, Wort und Zeitraum, nie ein Knopf (P-20) */
const PP_AMPW = {plan:['ok', 'im Plan'], beob:['auge', 'beobachten'], ab:['ab', 'weicht ab']};
function ppAmpel(w){
  try {
    const r = ppW(w); if (!r || !PP_AMP.includes(r.amp)) return '';
    const a = PP_AMPW[r.amp], az = Array.isArray(r.az) && r.az[0] > 0 && r.az[1] >= r.az[0] ? r.az : null, n = az ? az[1] - az[0] + 1 : PP_K.zWochen;
    const sub = [az ? `Woche ${ppN(az[0], 0)} bis ${ppN(az[1], 0)}` : '', r.zp > 0 ? `Belastung ${ppN(r.zp, 0)} % des Plans` : ''].filter(Boolean).join(' · ');
    return `<div class="pp-a pp-${r.amp}">${ppIco(a[0])}<div class="min-w-0"><p class="pp-al"><span>Letzte ${n} Wochen:</span> <b>${a[1]}</b></p>${sub ? `<p class="pp-s">${esc(sub)}</p>` : ''}</div></div>`;
  } catch (e) { elog(e); return ''; }
}
/* Zeichen Z1–Z6 einer Blockbilanz als Zeilen {l, w, r, haupt}. Zeichen ohne Richtung entfallen (P-28). */
const PP_ERGW = {plan:'im Plan', hinter:'hinter dem Plan', voraus:'vor dem Plan', beob:'beobachten', daten:'zu wenig Daten'};
function ppZeichen(b){
  const z = ppObj(b.z) ? b.z : {}, out = [], ok = k => ppObj(z[k]) && [-1, 0, 1].includes(z[k].r), vz = n => (n > 0 ? '+' : n < 0 ? '−' : '') + String(Math.abs(Math.round(n * 10) / 10)).replace('.', ',');
  if (ok('z1')) out.push({l:'Belastung', w:`${ppN(z.z1.n, 0)} % des Plans`, r:z.z1.r, haupt:1});
  if (ok('z2')) out.push({l:'Schlüsseleinheiten', w:`${ppN(z.z2.a, 0)} von ${ppN(z.z2.b, 0)} gefahren`, r:z.z2.r, haupt:1});
  if (ok('z3')) out.push({l:'Harte Einheiten', w:`${ppN(z.z3.a, 0)} von ${ppN(z.z3.b, 0)} im Ziel`, r:z.z3.r, haupt:1});
  if (ok('z4')) out.push({l:'FTP aus Fahrten', w:`${vz(+z.z4.n || 0)} %`, r:z.z4.r, haupt:1});
  if (ok('z5')) out.push({l:'Puls zu Leistung', w:typeof z.z5.n === 'number' ? `${vz(z.z5.n)} %` : '', r:z.z5.r, haupt:0});
  if (ok('z6')) out.push({l:'Entkopplung', w:typeof z.z6.n === 'number' ? `${String(Math.abs(Math.round(z.z6.n * 10) / 10)).replace('.', ',')} %` : '', r:z.z6.r, haupt:0});
  return out;
}
/* Blockbilanz: Zeichen mit Wert und Richtung, Ergebnis, höchstens ein Vorschlag. w: Woche der Bilanz (ohne: die letzte);
   o.id: Anker, o.karte: als eigene Karte (Plan-Check) statt als Abschnitt (Wochenrückblick). */
function ppBlockHtml(w, o){
  try {
    o = o || {}; const b = ppB(w); if (!b) return '';
    const Z = ppZeichen(b), R = {'-1':'hinter', 0:'im Plan', 1:'voraus'}, neben = Z.some(z => !z.haupt);
    const E = {plan:'Training und Plan passen zusammen.', hinter:'Mindestens zwei Zeichen zeigen in dieselbe Richtung. Du liegst hinter dem Plan.', voraus:'Mindestens zwei Zeichen zeigen in dieselbe Richtung. Du liegst vor dem Plan.', beob:'Die Zeichen zeigen nicht in dieselbe Richtung. Die App schaut weiter hin, ein Vorschlag folgt daraus nicht.', daten:'Noch zu wenig gültige Wochen für eine Bilanz.'};
    const ico = b.erg === 'plan' ? 'ok' : b.erg === 'hinter' || b.erg === 'voraus' ? 'ab' : b.erg === 'beob' ? 'auge' : 'aus', cl = b.erg === 'plan' ? 'plan' : b.erg === 'hinter' || b.erg === 'voraus' ? 'ab' : 'beob';
    const zr = b.von > 0 && b.bis >= b.von ? `Woche ${ppN(b.von, 0)} bis ${ppN(b.bis, 0)}` : '';
    const TR = {steigt:'steigt', stabil:'stabil', faellt:'fällt'}, v = ppV(), vor = v && ppVLive(v) && v.bw === b.pw && (v.st === 'offen' || v.st === 'ja') ? ppVorHtml(v, v.st === 'offen' && ppStill() > 0) : '';
    const inner = `<p class="eyebrow">Blockbilanz${zr ? ` · ${zr}` : ''}</p><div class="pp-h">${ppIco(ico)}<p class="pp-t">${PP_ERGW[b.erg].charAt(0).toUpperCase() + PP_ERGW[b.erg].slice(1)}</p></div>
      ${Z.length ? `<ul class="pp-zl">${Z.map(z => `<li class="${z.haupt ? '' : 'pp-zn'}"><span class="pp-z1">${z.l}</span><span class="pp-z2">${esc(z.w)}</span><span class="pp-z3 pp-r${z.r < 0 ? 'm' : z.r > 0 ? 'p' : '0'}">${ppPfeil(z.r)}<span>${R[z.r]}</span></span></li>`).join('')}</ul>` : ''}
      ${TR[b.tr] ? `<p class="pp-s">Fitness in den letzten 28 Tagen: ${TR[b.tr]}.</p>` : ''}${neben ? '<p class="pp-s">Puls zu Leistung und Entkopplung zählen nur zusammen mit einem anderen Zeichen.</p>' : ''}
      <p class="pp-g"><b>Ergebnis:</b> ${E[b.erg]}</p>${b.erg === 'voraus' && b.hin === 'ovl' ? '<p class="pp-s">Gleichzeitig zeigen mehrere Zeichen viel Belastung und wenig Erholung. Dazu steht ein Hinweis auf der Startseite, einen weiteren Vorschlag gibt es hier nicht.</p>' : b.erg === 'voraus' && b.hin === 'mued' ? '<p class="pp-s">Ein Zeichen spricht gerade für Müdigkeit. Die App schaut weiter hin, ein Vorschlag folgt daraus nicht.</p>' : ''}${vor}`;
    const id = o.id ? ` id="${esc(o.id)}"` : '';
    return o.karte ? `<section class="panel pp-k pp-b pp-${cl} mt-3 p-4"${id}>${inner}</section>` : `<div class="pp-b pp-bs pp-${cl}"${id}>${inner}</div>`;
  } catch (e) { elog(e); return ''; }
}
/* P-27: Der Kasten zum ausgefallenen Training im Plan-Check bleibt und verweist auf den Vorschlag */
function ppVerweis(){
  try { const v = ppV(); return v && v.st === 'offen' && ppVLive(v) && (v.art === 'woche' || v.art === 'block') ? '<p class="mt-2 text-sm">Zum ausgefallenen Training gibt es einen Vorschlag auf der Startseite.</p>' : ''; } catch (e) { elog(e); return ''; }
}
/* Knöpfe. Jede Planänderung geschieht nur hier, nach dem Tipp (ppTuJa, ppTuZurueck in 46c: Schnappschuss, Logbuch, Rückgängig). */
function ppJa(){
  try {
    const q = ppSt(true), v = ppV(); if (!q || !v || v.st !== 'offen') return render();
    if (!ppVLive(v) || !ppTuJa(q, v)) { v.st = 'alt'; save(); return render(); } /* nicht mehr aktuell: nichts ändern */
    v.st = 'ja'; if (!v.at) v.at = Date.now(); save(); render();
  } catch (e) { elog(e); render(); }
}
function ppNein(){
  try {
    const q = ppSt(true), v = ppV(); if (!q || !v || v.st !== 'offen') return render();
    v.st = 'nein'; if (v.art === 'entl') q.en = S.wk + '-' + v.j; /* dieselbe Entlastung nicht erneut anbieten; Ersatz und Woche sind über bw/cw gesperrt (P-11) */
    save(); render();
  } catch (e) { elog(e); render(); }
}
function ppZurueck(){
  try {
    const q = ppSt(true), v = ppV(); if (!q || !v || v.st !== 'ja') return render();
    if (!ppTuZurueck(q, v)) { v.st = 'alt'; save(); return render(); } /* seitdem geändert oder erledigt: bleibt, wie es ist */
    v.st = 'zurueck'; v.zd = iso(0); save(); render();
  } catch (e) { elog(e); render(); }
}
