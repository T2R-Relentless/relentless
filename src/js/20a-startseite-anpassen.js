/* ---------- F61: Personalisierte Startseite (Präfix hs) ----------
   Feste Karten auf „Heute“ (HS_KARTEN in 20-startseite-mehr.js) lassen sich mit Pfeilen ordnen und mit dem Auge ausblenden; Warnkarten
   (Hitze, Krankheit, offene Fahrt, Plan-Check-Warnung …) stehen immer oben und sind nicht verschiebbar. Kein Ziehen mit dem Finger.
   Die Werte-Reihe (hsWidgets) ist frei belegbar: 2 bis 8 Plätze in Reihen zu 4, Werte nach claude/… f61-widget-fachregeln (Trainingswissenschaftler):
   dieselben Rechnungen wie auf den übrigen Seiten (hgRingK, vzRows, vo2Pick/vo2Adj, wsZahl, efList/endOf), Farbe je Wert, nie nach Wert, kein Ziel.
   Speicher S.hs = {ord, aus, wg} im Zustand (nicht in PLAN_KEYS): gilt für alle Pläne und steht über bkRaw in der Sicherungsdatei. Beim Lesen
   fallen unbekannte Kennungen weg, neue Karten erscheinen an ihrer Standardstelle (hsOrd). wg leer heißt: nie angepasst, die Vorbelegung
   folgt dann dem Zustand (mit Uhr die Ringe der Gesundheitsdaten, ohne Uhr Trainingswerte, hsWgStd). Ältere Stände ohne S.hs laden wie bisher. */
const HS_ORD0 = ['coach', 'einsch', 'widgets', 'heute', 'woche', 'rueckblick', 'tipp', 'dyk', 'ziel', 'planlinks'];
const HS_NAME = {coach:'Dein Coach', einsch:'Einschätzung aus Gesundheitsdaten', widgets:'Werte', heute:'Einheit des Tages', woche:'Diese Woche', rueckblick:'Wochenrückblick', tipp:'Tipp zu heute', dyk:'Wusstest du schon?', ziel:'Dein Ziel', planlinks:'Plan-Check und Gesamtplan'};
const HS_WG_MIN = 2, HS_WG_MAX = 8;
/* Werte: [Kurzname im Ring, Name in der Auswahl (ausgeschrieben, auch für Vorleseprogramme), Gruppe t Training / g Garmin-Uhr, 1 = Schätzung von Garmin (Stern)] */
const HS_WG = {
  wo:['Woche', 'Woche (erledigt)', 't'], tsb:['Form', 'Form (Frische)', 't'], ctl:['Fitness', 'Fitness', 't'],
  ev:['bis Event', 'Tage bis Event/Planende', 't'], ftp:['FTP', 'FTP', 't'], wkg:['FTP pro kg', 'FTP pro kg', 't'], vo:['VO2max', 'VO2max', 't'],
  sl:['Schlaf', 'Schlaf', 'g'], hv:['HFV · 7 Tage', 'HFV (7 Tage)', 'g'], rh:['Ruhepuls', 'Ruhepuls', 'g'], bb:['Body Battery*', 'Body Battery (morgens)*', 'g', 1],
  st:['Stress*', 'Stress*', 'g', 1], sp:['Schritte', 'Schritte', 'g'], it:['Intensität', 'Intensitätsminuten', 'g'], ox:['SpO2*', 'SpO2*', 'g', 1],
  re:['Atmung*', 'Atmung*', 'g', 1], kg:['Gewicht', 'Gewicht (Garmin)', 'g']
};
const hsHat = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(HS_WG, k);
const HS_IC = {up:'<path d="M6 15l6-6 6 6"/>', dn:'<path d="M6 9l6 6 6-6"/>', an:'<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  aus:'<path d="M2 12s3.6-6.5 10-6.5c1.9 0 3.5.6 4.9 1.4M22 12s-3.6 6.5-10 6.5c-1.9 0-3.5-.6-4.9-1.4"/><path d="M4 20L20 4"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', reg:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'};
let hsEdit = false, hsVzMemo, hsFokus = null, hsMsg = '';

/* ---------- Speicher ---------- */
function hsSt(){
  const h = S.hs && typeof S.hs === 'object' && !Array.isArray(S.hs) ? S.hs : {};
  const L = (a, ok) => Array.isArray(a) ? a.filter((x, i) => typeof x === 'string' && ok(x) && a.indexOf(x) === i) : [];
  return {ord:L(h.ord, x => HS_ORD0.includes(x)), aus:L(h.aus, x => HS_ORD0.includes(x)), wg:L(h.wg, hsHat).slice(0, HS_WG_MAX)};
}
function hsSave(o){ S.hs = {...hsSt(), ...o}; save(); }
/* Reihenfolge: gespeicherte, bekannte Karten; fehlende (z. B. neu hinzugekommene) hinter der nächsten in der Standardreihenfolge davor stehenden */
function hsOrd(){
  const o = hsSt().ord.slice();
  HS_ORD0.forEach((id, i) => { if (o.includes(id)) return; let j = -1; for (let k = i - 1; k >= 0 && j < 0; k--) j = o.indexOf(HS_ORD0[k]); o.splice(j + 1, 0, id); });
  return o;
}
const hsAusL = () => hsSt().aus;
/* Vorbelegung (Fachregel): mit Uhr (Zustimmung und in 14 Tagen mindestens eine Nacht mit Schlaf, HFV oder Ruhepuls) die vier Ringe wie F58,
   Body Battery nur, wenn Garmin sie liefert, sonst „Woche“; ohne Uhr Woche, Form, Fitness, Tage bis Event bzw. Planende */
function hsWgStd(){
  try { if (hgOk() && !hgAus) { const d = hgSt().d, t = iso(0); let uhr = false; for (let i = 0; i < 14 && !uhr; i++) uhr = ['sl', 'hv', 'rh'].some(k => hgWert(d, addD(t, -i), k) != null);
    if (uhr) return ['sl', 'hv', 'rh', hgBbDa(t) ? 'bb' : 'wo']; } } catch (e) { elog(e); }
  return ['wo', 'tsb', 'ctl', 'ev'];
}
function hsWgL(){ const w = hsSt().wg; return w.length >= HS_WG_MIN ? w : hsWgStd(); }

/* ---------- Werte der Reihe ---------- */
/* Formkurve einmal je Aufbau der Startseite (homePage setzt hsVzMemo im finally zurück) */
function hsVz(){ if (hsVzMemo === undefined) { try { hsVzMemo = vzRows(); } catch (e) { elog(e); hsVzMemo = null; } } return hsVzMemo; }
const hsEn = () => lang() === 'en';
const hsZ1 = v => Number(v).toLocaleString(hsEn() ? 'en-US' : 'de-DE', {minimumFractionDigits:1, maximumFractionDigits:1});
function hsWgRing(k, ctx){
  const W = HS_WG[k], nm = W[0], p = S.p, leer = zus => hgRing(k, {nm, zahl:'–', zus});
  if (W[2] === 'g') {
    /* ohne Zustimmung oder nach Widerruf: Platz bleibt, mit „–“ (Fachregel 5) */
    if (!hgOk() || hgAus) return leer('nicht verbunden');
    if (['sl', 'hv', 'rh', 'bb'].includes(k)) { const r = ctx.r(); return r ? hgRingK(k, r, r.z === 2, ctx.B(r)) : leer(''); }
    if (k === 'it') { const d = hgSt().d, t = iso(0); let s = 0, n = 0; for (let i = 1; i <= 7; i++) { const x = d[addD(t, -i)], v = x ? hgWk(x, 'it') : null; if (v == null) continue; n++; s += v; }
      return n < 4 ? leer('zu wenige Werte') : hgRing(k, {nm, zahl:hgZahl(s, 0), einh:hgEinh('it'), zus:n === 7 ? '7 Tage' : `${n} von 7 Tagen`}); }
    if (k === 'kg') { const x = hgLetzt('kg', 30); return x ? hgRing(k, {nm, zahl:hgFmt('kg', x.v), einh:'kg', zus:x.day === iso(0) ? '' : hgTagT(x.day)}) : leer('kein Wert'); }
    /* Tageswerte: nur vollständige Tage, höchstens 7 zurück, mit Tag (F57) */
    const x = hgLetzt(k, 7, 1); if (!x) return leer('kein Wert');
    const v = x.v, gross = k === 'sp' && v >= 10000;
    return hgRing(k, {nm, zahl:k === 'sp' ? (gross ? hgZahl(v / 1000, 1) : hgZahl(v, 0)) : k === 're' ? hgZahl(v, 1) : String(Math.round(v)), einh:k === 'sp' ? (gross ? (hsEn() ? 'k' : 'Tsd.') : '') : k === 'ox' ? '%' : k === 're' ? '/min' : '', zus:hgTagT(x.day)});
  }
  if (k === 'ftp') return hgRing(k, {nm, zahl:String(p.ftp), einh:'W', zus:hkEst(p) || noPwr() ? 'geschätzt' : ''});
  /* W/kg mit dem eingetragenen Gewicht (nicht kgOf, das 75 kg einsetzt), ohne Einordnung */
  if (k === 'wkg') return hkKgEst(p) || !(p.weight > 0) ? leer('ohne Gewicht') : hgRing(k, {nm, zahl:hsZ1(p.ftp / p.weight), einh:'W/kg', zus:hkEst(p) ? 'geschätzt' : ''});
  if (k === 'vo') { const pk = vo2Pick(); if (!pk) return leer('kein Wert'); const a = vo2Adj(pk.e); return hgRing(k, {nm, zahl:vo2N(a.v), zus:pk.old ? 'älter als 12 Wo.' : hgTagT(String(pk.e.date).slice(0, 10))}); }
  if (k === 'ctl' || k === 'tsb') {
    const R = hsVz(), c = R && R.rows.find(x => x.day === R.today); if (!c) return leer('zu wenige Daten');
    const bau = R.rows[0].day > addD(R.today, -28); /* erster Tag mit Belastung jünger als 28 Tage */
    if (k === 'ctl') { const a = R.rows.find(x => x.day === addD(R.today, -28)), dv = a ? Math.round(c.ctl) - Math.round(a.ctl) : null;
      return hgRing(k, {nm, zahl:String(Math.round(c.ctl)), zus:bau || dv == null ? 'im Aufbau' : `${vzSgn(dv)} in 4 Wo.`}); }
    /* Form (F62): 7-Tage-Linie mit Nulllinie, Grundfenster −20 bis +20, dehnt sich höchstens bis −40/+35; keine Bereichsgrenzen, kein Zielband */
    const v = Math.round(c.tsb), P = hgReihe7('tsb', null, R.today);
    return hgRing(k, {nm, zahl:vzSgn(v), spark:hgSpark(P, {lo:-20, hi:20, nul:0, cap:[-40, 35]}), sr:hgSparkSr(P, x => vzSgn(Math.round(x))), zus:bau ? 'im Aufbau' : vzWord(v), zusNo:!bau});
  }
  if (k === 'wo') { const z = wsZahl(); return !z.started ? leer('ab Planstart') : !z.n ? leer('nichts geplant') : hgRing(k, {nm, zahl:`${z.nd}/${z.n}`, f:z.nd / z.n, zus:'erledigt'}); }
  if (k === 'ev') {
    const t = iso(0), nx = p.goal === 'event' ? (() => { try { return efList(p).find(x => x.date >= t); } catch (e) { elog(e); return null; } })() : null;
    /* wie goalCard: nächstes Event der Saison, ohne Liste das Hauptevent */
    const day = p.goal === 'event' ? (nx ? nx.date : p.eventDate) : endOf(p), nm2 = p.goal === 'event' ? nm : 'bis Planende';
    if (!day || day < t) return hgRing(k, {nm:nm2, zahl:'–', zus:p.goal === 'event' ? 'kein Event mehr' : 'Plan beendet'});
    const n = Math.max(0, Math.round((dOnly(day) - dOnly(t)) / 864e5)), name = p.goal === 'event' ? String((nx && !nx.main && nx.name) || p.eventName || '').trim() : '';
    return hgRing(k, {nm:nm2, zahl:String(n), einh:hsEn() ? (n === 1 ? 'day' : 'days') : n === 1 ? 'Tag' : 'Tage', zus:n === 0 ? 'heute' : name ? esc(name.length > 12 ? name.slice(0, 11) + '…' : name) : '', zusNo:n !== 0 && !!name});
  }
  return '';
}
/* Ziel beim Antippen eines Werts: die Seite, auf der derselbe Wert ausführlich steht */
function hsWgZiel(k){
  const p = S.p; if (HS_WG[k][2] === 'g') return "goPg('shg')";
  return k === 'vo' ? "goPg('svo2')" : k === 'ctl' || k === 'tsb' ? "goPg('sform')" : k === 'ftp' || k === 'wkg' ? "goPg('sperf')" : k === 'wo' ? "navGo('week')"
    : `goPg('${p.goal === 'event' ? ((() => { try { return efList(p).length; } catch (e) { elog(e); return 0; } })() > 1 ? 'ev-saison' : 'event') : 'check'}')`;
}
/* Werte-Reihe auf „Heute“ (behält #hg-wz und die Ringe aus F58); erst ab Planstart, wie bisher die Ringe */
function hsWidgets(){
  try {
    const p = S.p; if (!p || !hasStarted(p)) return '';
    let r0, B0; const ctx = {r:() => (r0 === undefined ? (r0 = hgHeute()) : r0), B:r => B0 || (B0 = hgBase(hgSt().d, r.tag))};
    const K = hsWgL(), st = K.some(k => HS_WG[k][3]);
    const zei = !hgWzAnim ? hgZeich('hg-wz') : ''; hgWzAnim = true;
    const W = K.map(k => { let h = ''; try { h = hsWgRing(k, ctx); } catch (e) { elog(e); h = hgRing(k, {nm:HS_WG[k][0], zahl:'–'}); } return `<button class="hs-wb" onclick="${hsWgZiel(k)}">${h}</button>`; }).join('');
    return `<section class="panel hs-wgk p-4" id="fx-hswg" aria-label="Werte"><div class="hg-wz hg-rgr hs-wz hs-n${Math.min(K.length, 4)}${zei}" id="hg-wz" style="--hsn:${Math.min(K.length, 4)}">${W}</div>${st ? '<p class="hg-fn text-xs">* Schätzung von Garmin, zählt nicht in die Einschätzung.</p>' : ''}</section>`;
  } catch (e) { elog(e); return ''; }
}

/* ---------- Bearbeiten-Modus ---------- */
const hsKnopf = () => `<div class="hs-kn"><button class="ghost w-full text-sm font-semibold" id="fx-hs" style="min-height:44px" onclick="hsAuf(true)"><span aria-hidden="true" style="display:inline-flex;vertical-align:-5px;margin-right:6px">${svgI(HS_IC.reg, 20)}</span>Startseite anpassen</button></div>`;
function hsAuf(on){ hsEdit = !!on; hsMsg = ''; hsFokus = on ? 'hs-t' : 'fx-hs'; render(); try { scrollTop0(); } catch (e) { elog(e); } hsFok(); }
/* Fokus nach dem Neuaufbau zurück auf den Knopf (Vorleseprogramme verlieren sonst die Stelle); gesperrter Pfeil: auf das Auge der Zeile */
function hsFok(){
  const id = hsFokus; hsFokus = null; if (!id) return;
  setTimeout(() => { try { let el = document.getElementById(id); if (el && el.disabled) el = document.getElementById(id.replace(/^hs-(up|dn)-/, 'hs-eye-')); if (el) el.focus({preventScroll:id !== 'fx-hs'}); } catch (e) { elog(e); } }, 30);
}
function hsMove(id, d){
  const o = hsOrd(), i = o.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= o.length) return;
  [o[i], o[j]] = [o[j], o[i]]; hsMsg = ''; hsSave({ord:o}); hsFokus = `hs-${d < 0 ? 'up' : 'dn'}-${id}`; render(); hsFok();
}
function hsEye(id){
  if (!HS_ORD0.includes(id)) return; const a = hsAusL(); hsMsg = '';
  hsSave({aus:a.includes(id) ? a.filter(x => x !== id) : [...a, id]}); hsFokus = 'hs-eye-' + id; render(); hsFok();
}
function hsWgSet(i, k){
  const w = hsWgL().slice(); if (!hsHat(k) || !(i >= 0 && i < w.length)) return;
  const j = w.indexOf(k); if (j >= 0 && j !== i) w[j] = w[i]; /* schon belegt: die beiden Plätze tauschen */
  w[i] = k; hsMsg = ''; hsSave({wg:w}); hsFokus = 'hs-wg-' + i; render(); hsFok();
}
function hsWgAdd(){
  const w = hsWgL().slice(); if (w.length >= HS_WG_MAX) return; const k = Object.keys(HS_WG).find(x => !w.includes(x)); if (!k) return;
  w.push(k); hsMsg = ''; hsSave({wg:w}); hsFokus = 'hs-wg-' + (w.length - 1); render(); hsFok();
}
function hsWgDel(i){
  const w = hsWgL().slice(); if (w.length <= HS_WG_MIN || !(i >= 0 && i < w.length)) return;
  w.splice(i, 1); hsMsg = ''; hsSave({wg:w}); hsFokus = 'hs-wg-' + Math.min(i, w.length - 1); render(); hsFok();
}
function hsReset(){ S.hs = {ord:[], aus:[], wg:[]}; save(); hsMsg = 'Standard wiederhergestellt.'; hsFokus = 'hs-reset'; render(); hsFok(); }
/* Karten, die gerade nicht auf der Seite stehen: wann sie erscheinen (nur im Bearbeiten-Modus gerechnet) */
function hsWann(){
  const p = S.p, o = {}, st = !!(p && hasStarted(p));
  try { if (!coOn()) o.coach = 'Coach ist ausgeschaltet'; } catch (e) { elog(e); }
  try { if (!(st && hgOk() && hgHat2(hgSt().d, iso(0)))) o.einsch = 'erscheint mit Gesundheitsdaten'; } catch (e) { elog(e); }
  if (!st) { o.widgets = 'erscheint ab Planstart'; o.tipp = 'erscheint ab Planstart'; }
  try { if (!(reviewCard() + rcHome())) o.rueckblick = 'erscheint nach Abschluss einer Woche'; } catch (e) { elog(e); }
  return o;
}
function hsEditUi(){
  const o = hsOrd(), aus = hsAusL(), w = hsWgL();
  const ib = (id, fn, ic, lbl, dis, extra) => `<button class="hs-ib" id="${id}" onclick="${fn}" aria-label="${lbl}"${dis ? ' disabled' : ''}${extra || ''}>${svgI(ic, 22)}</button>`;
  const wann = hsWann(), PF = {coach:'Wichtige Hinweise erscheinen trotzdem.', heute:'Befinden und Erledigt bleiben oben.'};
  const rows = o.map((id, i) => { const a = aus.includes(id), n = HS_NAME[id], z2 = [a ? 'ausgeblendet' : '', a && PF[id] ? PF[id] : '', !a && wann[id] ? wann[id] : ''].filter(Boolean);
    return `<li class="hs-z${a ? ' aus' : ''}"><span class="hs-zn min-w-0 flex-1"><span class="block font-semibold">${n}</span>${z2.map(t => `<span class="block text-xs">${t}</span>`).join('')}</span>`
      + ib('hs-up-' + id, `hsMove('${ja(id)}',-1)`, HS_IC.up, `„${n}“ nach oben`, i === 0) + ib('hs-dn-' + id, `hsMove('${ja(id)}',1)`, HS_IC.dn, `„${n}“ nach unten`, i === o.length - 1)
      + ib('hs-eye-' + id, `hsEye('${ja(id)}')`, a ? HS_IC.aus : HS_IC.an, `„${n}“ anzeigen`, false, ` aria-pressed="${!a}"`) + '</li>'; }).join('');
  const opt = (g, i) => Object.keys(HS_WG).filter(k => HS_WG[k][2] === g).map(k => `<option value="${k}"${w[i] === k ? ' selected' : ''}>${HS_WG[k][1]}</option>`).join('');
  const sl = w.map((k, i) => `<li class="hs-w"><label class="hs-wlb text-sm font-semibold" for="hs-wg-${i}"><span class="sr-only">Platz </span>${i + 1}</label><select class="inp hs-sel" id="hs-wg-${i}" onchange="hsWgSet(${i},this.value)"><optgroup label="${esc(wkL('Training und Leistung', 'Training and performance'))}">${opt('t', i)}</optgroup><optgroup label="${esc(wkL('Garmin-Uhr', 'Garmin watch'))}">${opt('g', i)}</optgroup></select>`
    + ib('hs-del-' + i, `hsWgDel(${i})`, HS_IC.x, `Platz ${i + 1} entfernen`, w.length <= HS_WG_MIN) + '</li>').join('');
  const gm = !hgOk() ? '<p class="mt-2 text-xs" style="color:var(--mute)">Werte der Garmin-Uhr brauchen die Freigabe der Gesundheitsdaten unter Fortschritt, sonst steht dort „–“.</p>' : '';
  return `<section class="panel p-4" id="fx-hsed"><p class="eyebrow">Heute</p><h2 class="hd text-2xl font-semibold" id="hs-t" tabindex="-1">Startseite anpassen</h2>
    <p class="mt-1 text-sm" style="color:var(--mute)">Die Pfeile ändern die Reihenfolge, das Auge blendet eine Karte aus. Hinweise wie Hitze, Krankheit oder eine offene Fahrt stehen immer oben.</p>
    <ul class="hs-l mt-3">${rows}</ul></section>
    <section class="panel p-4" id="fx-hswgw"><h3 class="font-semibold">Werte in der Reihe</h3><p class="mt-1 text-sm" style="color:var(--mute)">2 bis 8 Plätze, je Reihe 4. Ein Tipp auf einen Wert öffnet die passende Seite.</p>
    <ol class="hs-wl mt-3">${sl}</ol>${w.length < HS_WG_MAX ? `<button class="ghost mt-2 w-full text-sm font-semibold" id="hs-add" style="min-height:44px" onclick="hsWgAdd()"><span aria-hidden="true" style="display:inline-flex;vertical-align:-5px;margin-right:6px">${svgI(HS_IC.plus, 20)}</span>Platz hinzufügen</button>` : ''}
    <p class="mt-3 text-xs" style="color:var(--mute)">Woche: erledigt von geplant. Form: Frische aus Fitness minus Ermüdung. Fitness: mit Änderung in 4 Wochen. VO2max in ml/kg/min aus Test, Labor oder Garmin.</p><p class="mt-1 text-xs" style="color:var(--mute)">Linien zeigen die letzten 7 Tage. HFV: 7-Tage-Schnitt je Tag, Band = dein Normalbereich. Ruhepuls: Tageswerte, Band = dein Normalbereich. Form: Tageswerte, Strich = Form 0. Schlaf: voller Ring = 8 Std., kein Ziel.</p><p class="mt-1 text-xs" style="color:var(--mute)">FTP pro kg rechnet mit dem Gewicht aus den Einstellungen.</p><p class="mt-1 text-xs" style="color:var(--mute)">* Schätzung von Garmin, zählt nicht in die Einschätzung.</p><p class="mt-1 text-xs" style="color:var(--mute)">Atmung und SpO2: kein Medizinprodukt, keine Grenze, keine Entwarnung.</p>${gm}</section>
    <div class="flex gap-2"><button class="ghost flex-1" id="hs-reset" style="min-height:44px" onclick="hsReset()">Zurücksetzen</button><button class="btn flex-1" id="hs-fertig" style="min-height:44px" onclick="hsAuf(false)">Fertig</button></div>${hsMsg ? `<p class="text-sm" role="status" style="color:var(--ok)">${esc(hsMsg)}</p>` : ''}`;
}
/* Hinweis „Wusstest du schon?“ und „Was ist neu“: zum Knopf „Startseite anpassen“ */
function hsDyk(){ hsEdit = false; navGo(null); dykFocus('fx-hs', '#fx-hs'); }
/* F62: Hinweis und „Was ist neu“ zur 7-Tage-Linie: zur Werte-Reihe, Fokus auf den ersten Wert */
function hsDykWz(){ hsEdit = false; navGo(null); dykFocus('fx-hswg', '#fx-hswg .hs-wb'); }
/* Einheit des Tages ausgeblendet: schmale Pflichtzeile oben mit den Bausteinen der Heute-Karte (heroDay): Krankheitspause (sickHero,
   sickRedLine), „Als erledigt markieren“ (tick) und Befinden (heroTab 'feel', feelBox mit .feelb – Ziel der Sprünge aus hgKf, Coach und 48g/48k).
   Nach dem Planende steht wie dort seasonOver. */
function hsHeuteZeile(p){
  if (!p || !hasStarted(p) || !S.plan) return '';
  if (endOf(p) && iso(0) > endOf(p)) return seasonOver(p);
  const t = todayIdx(), x = S.plan[t]; if (!x) return '';
  const dn = !!(S.done[t] || (S.actual && S.actual[t])), sm = strMap[t];
  const zH = x.feelNur && x.feel ? {l:`Eingetragen: ${FEELT[x.feel]}.`} : !(x.feel === 'inj' && x.n !== 'Ruhetag (Schmerzen)') && !dn ? sickHero(sickStrPause(iso(0)), !!x.m, x) : null;
  const zL = [zH && zH.l, sickRedLine(sm)].filter(Boolean).map(l => `<p class="mt-1 text-sm">${esc(l)}</p>`).join('');
  const offen = heroTab === 'feel' || heroTab === 'feel0', kr = x.feel === 'sick' || x.feel === 'inj'; /* wie heroDay: Ruhetag wegen Krankheit, Schmerzen oder Warnzeichen (48g) mit Name und Text des Tages */
  return `<section class="panel p-4" id="fx-hshe"><p class="eyebrow">Heute</p><p class="mt-0.5 font-semibold${dn && x.m ? ' line-through' : ''}">${zH && zH.t ? esc(zH.t) : kr ? esc(x.n) : x.m ? `<span>${esc(x.n)}</span> · <span>${mm(x.m)}</span>` : 'Radfrei'}</p>${zL}${kr && !zH && x.st ? `<p class="mt-1 text-sm">${esc(x.st)}</p>` : ''}
    <div class="mt-2 flex flex-wrap gap-2">${x.m ? `<button class="${dn ? 'ghost' : 'btn'} !w-auto !px-3 text-sm" style="min-height:44px" onclick="tick(${ja(t)})">${dn ? '✓ Erledigt' : 'Als erledigt markieren'}</button>` : ''}<button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" aria-expanded="${offen}" onclick="heroOpen('feel')">Befinden</button></div>${offen ? `<div class="mt-3">${feelBox(t)}</div>` : ''}</section>`;
}
