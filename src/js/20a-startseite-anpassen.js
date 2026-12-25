/* ---------- F61: Personalisierte Startseite (Präfix hs) ----------
   Feste Karten auf „Heute“ (HS_KARTEN in 20-startseite-mehr.js) lassen sich mit Pfeilen ordnen und mit dem Auge ausblenden; Warnkarten
   (Hitze, Krankheit, offene Fahrt, Plan-Check-Warnung …) stehen immer oben und sind nicht verschiebbar. Kein Ziehen mit dem Finger.
   Die Werte-Reihe (hsWidgets) ist frei belegbar: 2 bis 8 Plätze in Reihen zu 4, Werte nach claude/… f61-widget-fachregeln (Trainingswissenschaftler):
   dieselben Rechnungen wie auf den übrigen Seiten (hgRingK, vzRows, vo2Pick/vo2Adj, wsZahl, efList/endOf), Farbe je Wert, nie nach Wert, kein Ziel.
   Speicher S.hs = {ord, aus, wg} im Zustand (nicht in PLAN_KEYS): gilt für alle Pläne und steht über bkRaw in der Sicherungsdatei. Beim Lesen
   fallen unbekannte Kennungen weg, neue Karten erscheinen an ihrer Standardstelle (hsOrd). wg leer heißt: nie angepasst, die Vorbelegung
   folgt dann dem Zustand (mit Uhr die Ringe der Gesundheitsdaten, ohne Uhr Trainingswerte, hsWgStd). Ältere Stände ohne S.hs laden wie bisher. */
const HS_ORD0 = ['coach', 'einsch', 'widgets', 'heute', 'woche', 'rueckblick', 'tipp', 'dyk', 'ziel', 'planlinks'];
const HS_NAME = {coach:'Coach Caden', einsch:'Einschätzung aus Gesundheitsdaten', widgets:'Werte', heute:'Einheit des Tages', woche:'Diese Woche', rueckblick:'Wochenrückblick', tipp:'Tipp zu heute', dyk:'Wusstest du schon?', ziel:'Dein Ziel', planlinks:'Plan-Check und Gesamtplan'};
/* F66: Platzbedarf statt Anzahl: höchstens 12 Einheiten (klein 1, mittel 2, groß 4), mindestens 2 Plätze */
const HS_WG_MIN = 2, HS_WG_MAX = 12;
/* Werte: [Kurzname im Ring, Name in der Auswahl (ausgeschrieben, auch für Vorleseprogramme), Gruppe t Training / g Garmin-Uhr, 1 = Schätzung von Garmin (Stern)] */
const HS_WG = {
  wo:['Woche', 'Woche (erledigt)', 't'], tsb:['Form', 'Form (Frische)', 't'], ctl:['Fitness', 'Fitness', 't'],
  ev:['bis Event', 'Tage bis Event/Planende', 't'], ftp:['FTP', 'FTP', 't'], wkg:['FTP pro kg', 'FTP pro kg', 't'], vo:['VO2max', 'VO2max', 't'],
  sl:['Schlaf', 'Schlaf', 'g'], hv:['HFV · 7 Tage', 'HFV (7 Tage)', 'g'], rh:['Ruhepuls', 'Ruhepuls', 'g'], bb:['Body Battery*', 'Body Battery (morgens)*', 'g', 1],
  st:['Stress*', 'Stress*', 'g', 1], sp:['Schritte', 'Schritte', 'g'], it:['Intensität', 'Intensitätsminuten', 'g'], ox:['SpO2*', 'SpO2*', 'g', 1],
  re:['Atmung*', 'Atmung*', 'g', 1], kg:['Gewicht', 'Gewicht (Garmin)', 'g'],
  /* F66: Trainingszeit der Planwoche, Form-Kurve (Fitness, Ermüdung, Form) und Bereitschaft heute (nur groß) */
  tz:['Trainingszeit', 'Trainingszeit (diese Woche)', 't'], fk:['Form-Kurve', 'Form-Kurve (Fitness, Ermüdung, Form)', 't'], be:['Bereitschaft heute', 'Bereitschaft heute (Einschätzung)', 'g'],
  /* F75: Analysen aus deinen Fahrten; Kennung = Zielseite (30-seitenstruktur) */
  pef:['Entkopplung', 'Entkopplung', 't'], pdu:['Ermüdungsresistenz', 'Ermüdungsresistenz', 't'], psw:['Empfinden', 'Empfinden (Skala 1–10)', 't']
};
/* F66: erlaubte Darstellungen je Wert (f66-fachregeln, Trainingswissenschaftler), die erste ist der Standard und entspricht F61/F62.
   z Zahl, r Ring, s 7-Tage-Linie, v Verlauf 7/28 Tage mit Normalbereich, b Wochenbalken, k Form-Kurve, e Bereitschaft. Kein Ring ohne Füllwert,
   kein Verlauf für Schätzwerte, Gewicht nur als Zahl (Entscheidung A). a Verlauf der Entkopplung: jede Fahrt ein Punkt, Zeitraum der vorhandenen Fahrten, höchstens 8 Wochen (F75, F76). HS_WG_G: erlaubte Größen je Darstellung (Einheiten) */
const HS_WG_F = {wo:['r', 'z'], tsb:['s', 'v'], ctl:['z', 's', 'v'], ev:['z'], ftp:['z'], wkg:['z'], vo:['z'], sl:['r', 'z', 's', 'b'], hv:['s', 'z', 'v'], rh:['s', 'z', 'v'],
  bb:['r', 'z', 's'], st:['z', 's'], sp:['z', 'b'], it:['z', 'b'], ox:['z', 's'], re:['z', 's'], kg:['z'], tz:['b', 'z'], fk:['k'], be:['e'],
  pef:['z', 'a'], pdu:['z'], psw:['b', 'z']};
const HS_WG_G = {z:[1], r:[1], s:[1], v:[2, 4], b:[2, 4], a:[2, 4], k:[4], e:[4]};
const HS_WG_FN = {z:'Zahl', r:'Ring', s:'7-Tage-Linie', v:'Verlauf', b:'Wochenbalken', a:'Verlauf', k:'Form-Kurve', e:'Bereitschaft'}, HS_WG_GN = {1:'klein', 2:'mittel', 4:'groß'};
/* Warum eine Form fehlt (eine Zeile im Editor, nur wo sie naheliegt) */
const HS_WG_WARUM = {hv:'Kein Ring: Für die HFV gibt es kein Ziel zum Auffüllen.', rh:'Kein Ring: Für den Ruhepuls gibt es kein Ziel zum Auffüllen.', kg:'Gewicht nur als Zahl, den Verlauf zeigt die Seite Gesundheitsdaten.',
  bb:'Kein Verlauf: Body Battery ist eine Schätzung von Garmin.', ctl:'Fitness ohne Normalbereich, Verlauf nur über 28 Tage.', tsb:'Form ohne Bereiche, nur mit Nulllinie.',
  pef:'Puls im Verhältnis zur Leistung, Schnitt der letzten bis zu 3 gleichmäßigen Fahrten. Kein Ring: Weniger ist hier ruhiger, voll wäre kein Ziel. Keine 7-Tage-Linie: Dafür gibt es zu wenige passende Fahrten.', pdu:'Beste 5 Minuten nach langer Arbeit, verglichen mit deinem frischen Bestwert. Kein Ring: 100 % ist kein Ziel. Kein Verlauf: Der Wert kommt aus einer einzigen Fahrt.',
  psw:'Durchschnitt deiner Angaben von 1 bis 10, längere Fahrten zählen mehr. Kein Ring: Mehr Anstrengung ist kein Ziel. Keine Tageslinie: Aussagekräftig ist erst die ganze Woche.'};
const hsHat = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(HS_WG, k);
const HS_IC = {up:'<path d="M6 15l6-6 6 6"/>', dn:'<path d="M6 9l6 6 6-6"/>', an:'<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  aus:'<path d="M2 12s3.6-6.5 10-6.5c1.9 0 3.5.6 4.9 1.4M22 12s-3.6 6.5-10 6.5c-1.9 0-3.5-.6-4.9-1.4"/><path d="M4 20L20 4"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', reg:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'};
let hsEdit = false, hsVzMemo, hsFokus = null, hsMsg = '', hsWgOffen = -1, hsFoAkt = null;

/* ---------- Speicher ---------- */
/* F66: Ein Platz ist {k, f, g, t} (Wert, Darstellung, Größe in Einheiten, Zeitraum 7/28 nur beim Verlauf). Gespeichert wird kurz: ein Platz
   in der Standardform bleibt die Kennung als Text wie in F61 (ältere Stände und Sicherungen laden unverändert), sonst das Objekt.
   Unbekannte Werte fallen weg, unbekannte Form, Größe oder Zeitraum auf den Standard; derselbe Wert zweimal nur in anderer Form. */
function hsWgN(x){
  const o = typeof x === 'string' ? {k:x} : x && typeof x === 'object' && !Array.isArray(x) ? x : null; if (!o || !hsHat(o.k)) return null;
  const F = HS_WG_F[o.k], f = F.includes(o.f) ? o.f : F[0], G = HS_WG_G[f], g = G.includes(o.g) ? o.g : G[0];
  return {k:o.k, f, g, t:f === 'v' ? (o.t === 7 && o.k !== 'ctl' ? 7 : 28) : 7};
}
const hsWgStdF = o => o.f === HS_WG_F[o.k][0] && o.g === HS_WG_G[o.f][0] && o.t === (o.f === 'v' ? 28 : 7);
const hsWgEnc = o => hsWgStdF(o) ? o.k : {k:o.k, f:o.f, g:o.g, t:o.t};
const hsWgSum = w => w.reduce((a, o) => a + o.g, 0);
function hsSt(){
  const h = S.hs && typeof S.hs === 'object' && !Array.isArray(S.hs) ? S.hs : {};
  const L = (a, ok) => Array.isArray(a) ? a.filter((x, i) => typeof x === 'string' && ok(x) && a.indexOf(x) === i) : [];
  /* Plätze in der gespeicherten Reihenfolge, bis die 12 Einheiten voll sind (Überlauf hinten abgeschnitten) */
  const W = []; let u = 0, voll = false;
  (Array.isArray(h.wg) ? h.wg : []).forEach(x => { const o = voll ? null : hsWgN(x); if (!o || W.some(q => q.k === o.k && q.f === o.f)) return; if (u + o.g > HS_WG_MAX) { voll = true; return; } W.push(o); u += o.g; });
  return {ord:L(h.ord, x => HS_ORD0.includes(x)), aus:L(h.aus, x => HS_ORD0.includes(x)), wg:W.map(hsWgEnc)};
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
/* Plätze als Objekte (hsWgO) bzw. nur die Kennungen (hsWgL, wie F61) */
function hsWgO(){ const w = hsSt().wg.map(hsWgN); return w.length >= HS_WG_MIN ? w : hsWgStd().map(hsWgN); }
function hsWgL(){ return hsWgO().map(o => o.k); }
const hsWgPut = w => hsSave({wg:w.map(hsWgEnc)});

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
  if (k === 'pef' || k === 'pdu' || k === 'psw') return hsAnKlein(k, nm);
  if (k === 'tz') { const z = hsTz(); return !z ? leer('ab Planstart') : hgRing(k, {nm, zahl:hgH(z.sum), einh:hsEn() ? 'h' : 'Std.', zus:'diese Woche'}); }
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
  const p = S.p; if (k === 'be') return 'hsWgBeGo()'; if (HS_WG[k][2] === 'g') return "goPg('shg')";
  if (k === 'pef' || k === 'pdu' || k === 'psw') return `goPg('${k}')`;
  return k === 'vo' ? "goPg('svo2')" : k === 'ctl' || k === 'tsb' || k === 'fk' ? "goPg('sform')" : k === 'ftp' || k === 'wkg' ? "goPg('sperf')" : k === 'wo' || k === 'tz' ? "vw=null;goPg('week',true)"
    : `goPg('${p.goal === 'event' ? ((() => { try { return efList(p).length; } catch (e) { elog(e); return 0; } })() > 1 ? 'ev-saison' : 'event') : 'check'}')`;
}
/* Werte-Reihe auf „Heute“ (behält #hg-wz und die Ringe aus F58); erst ab Planstart, wie bisher die Ringe */
function hsWidgets(){
  try {
    const p = S.p; if (!p || !hasStarted(p)) return '';
    let r0, B0; const ctx = {r:() => (r0 === undefined ? (r0 = hgHeute()) : r0), B:r => B0 || (B0 = hgBase(hgSt().d, r.tag))};
    /* F66: Plätze mit Darstellung und Größe; nur kleine Plätze: Reihen wie F61/F62 (2 bis 4 Spalten), sonst Raster mit 4 Spalten, Lücken füllt das Raster */
    const O = hsWgO(), gx = O.some(o => o.g > 1), n = Math.min(O.length, 4), an = hsAnimAb('hg-wz');
    /* Fußnote nur, wenn ein Schätzwert mit Stern zu sehen ist (Bereitschaft nur mit Werten) */
    const st = O.some(o => HS_WG[o.k][3] || (o.k === 'be' && hgOk() && !hgAus && (() => { try { const r = ctx.r(); return !!r && hgHat2(hgSt().d, r.tag); } catch (e) { return false; } })()));
    const W = O.map((o, i) => { let h = ''; try { h = hsWgEin(o, ctx); } catch (e) { elog(e); h = hgRing(o.k, {nm:HS_WG[o.k][0], zahl:'–'}); } finally { hsFoAkt = null; }
      return `<div class="hs-wp hs-g${o.g}${HS_INFO[o.k] ? ' hs-mi' : ''}"><button class="hs-wb" style="--d:${Math.min(i, 9) * 90}ms" onclick="${hsWgZiel(o.k)}">${h}</button>${hsInfoKn(o.k, i)}</div>`; }).join('');
    if (!document.getElementById('hg-wz')) hsInfo = null; /* Seite neu betreten: kein altes Fenster */
    if (an >= 0) setTimeout(hsAnimZahl, 0);
    /* Aufbau läuft schon (zweites render() innerhalb der 1,8 s): mit negativer Verzögerung an derselben Stelle weiter */
    const sty = [gx ? '' : `--hsn:${n}`, an > 0 ? `--hsv:-${Math.round(an)}ms` : ''].filter(Boolean).join(';');
    return `<section class="panel hs-wgk p-4" id="fx-hswg" aria-label="Werte"><div class="hg-wz hg-rgr hs-wz ${gx ? 'hs-gx' : 'hs-n' + n}${an >= 0 ? ' hs-anim' : ''}" id="hg-wz"${sty ? ` style="${sty}"` : ''}>${W}</div>${st ? '<p class="hg-fn text-xs">* Schätzung von Garmin, zählt nicht in die Einschätzung.</p>' : ''}</section>`;
  } catch (e) { elog(e); return ''; }
}

/* ---------- Bearbeiten-Modus ---------- */
const hsKnopf = () => `<div class="hs-kn"><button class="ghost w-full text-sm font-semibold" id="fx-hs" style="min-height:44px" onclick="hsAuf(true)"><span aria-hidden="true" style="display:inline-flex;vertical-align:-5px;margin-right:6px">${svgI(HS_IC.reg, 20)}</span>Startseite anpassen</button></div>`;
function hsAuf(on){ hsEdit = !!on; hsWgOffen = -1; hsMsg = ''; hsFokus = on ? 'hs-t' : 'fx-hs'; render(); try { scrollTop0(); } catch (e) { elog(e); } hsFok(); }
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
/* Anderer Wert auf Platz i: Darstellung und Größe bleiben, wenn der neue Wert sie erlaubt, sonst sein Standard (passt der nicht in die
   12 Einheiten, die kleinste Größe bzw. eine kleine Form). Hat ein anderer Platz denselben Wert in derselben Form, tauschen die Plätze. */
function hsWgSet(i, k){
  const w = hsWgO(); if (!hsHat(k) || !(i >= 0 && i < w.length)) return;
  const a = w[i], F = HS_WG_F[k], rest = hsWgSum(w) - a.g;
  /* Kandidat c: Tauschplatz j (gleicher Wert in gleicher Form) und Summe danach; erst die Wunschform, sonst die kleinste passende Form */
  const pr = c => { const j = w.findIndex((q, x) => x !== i && q.k === c.k && q.f === c.f); return {c, j, sum:j >= 0 ? rest - w[j].g + a.g + c.g : rest + c.g}; };
  let v = pr(hsWgN({k, f:F.includes(a.f) ? a.f : F[0], g:a.g, t:a.t}));
  if (v.sum > HS_WG_MAX) v = F.flatMap(f => HS_WG_G[f].map(g => pr(hsWgN({k, f, g, t:a.t})))).sort((p, q) => p.c.g - q.c.g).find(x => x.sum <= HS_WG_MAX);
  if (!v) { hsMsg = 'Passt nicht mehr: höchstens 12 Einheiten.'; hsFokus = 'hs-wg-' + i; render(); hsFok(); return; }
  const o = v.c;
  if (v.j >= 0) w[v.j] = a; /* schon belegt: die beiden Plätze tauschen */
  w[i] = o; hsMsg = ''; hsWgOffen = i; hsWgPut(w); hsFokus = 'hs-wg-' + i; render(); hsFok();
}
/* Neuer Platz: der erste noch nicht gewählte Wert in einer Form, die noch in die 12 Einheiten passt (Standard zuerst) */
function hsWgAdd(){
  const w = hsWgO(), frei = HS_WG_MAX - hsWgSum(w); if (frei < 1) return;
  const k = Object.keys(HS_WG).find(x => !w.some(q => q.k === x) && HS_WG_F[x].some(f => HS_WG_G[f][0] <= frei)); if (!k) return;
  const f = HS_WG_F[k].find(x => HS_WG_G[x][0] <= frei);
  w.push(hsWgN({k, f})); hsMsg = ''; hsWgOffen = w.length - 1; hsWgPut(w); hsFokus = 'hs-wg-' + (w.length - 1); render(); hsFok();
}
function hsWgDel(i){
  const w = hsWgO(); if (w.length <= HS_WG_MIN || !(i >= 0 && i < w.length)) return;
  w.splice(i, 1); hsMsg = ''; hsWgOffen = -1; hsWgPut(w); hsFokus = 'hs-wt-' + Math.min(i, w.length - 1); render(); hsFok();
}
/* F66: Platz verschieben (Pfeile statt Ziehen); der aufgeklappte Platz wandert mit */
function hsWgMv(i, d){
  const w = hsWgO(), j = i + d; if (!(i >= 0 && i < w.length) || j < 0 || j >= w.length) return;
  [w[i], w[j]] = [w[j], w[i]]; if (hsWgOffen === i) hsWgOffen = j; else if (hsWgOffen === j) hsWgOffen = i;
  hsMsg = ''; hsWgPut(w); hsFokus = `hs-w${d < 0 ? 'up' : 'dn'}-${j}`; render(); hsFok();
}
/* Darstellung und Größe wählen; nur erlaubte Formen, nicht über 12 Einheiten, dieselbe Form eines Werts nur einmal */
function hsWgDar(i, f, g){
  const w = hsWgO(); if (!(i >= 0 && i < w.length)) return; const a = w[i];
  if (!HS_WG_F[a.k].includes(f) || !HS_WG_G[f].includes(g) || hsWgSum(w) - a.g + g > HS_WG_MAX || w.some((q, x) => x !== i && q.k === a.k && q.f === f)) return;
  w[i] = hsWgN({k:a.k, f, g, t:a.t}); hsMsg = ''; hsWgPut(w); hsFokus = `hs-wf-${i}-${f}${g}`; render(); hsFok();
}
function hsWgZr(i, t){
  const w = hsWgO(); if (!(i >= 0 && i < w.length) || w[i].f !== 'v' || ![7, 28].includes(t)) return;
  w[i] = hsWgN({...w[i], t}); hsMsg = ''; hsWgPut(w); hsFokus = `hs-wz-${i}-${t}`; render(); hsFok();
}
function hsWgAuf(i){ hsWgOffen = hsWgOffen === i ? -1 : i; hsMsg = ''; hsFokus = 'hs-wt-' + i; render(); hsFok(); }
function hsReset(){ hsWgOffen = -1; S.hs = {ord:[], aus:[], wg:[]}; save(); hsMsg = 'Standard wiederhergestellt.'; hsFokus = 'hs-reset'; render(); hsFok(); }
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
  /* F66: je Platz eine Zeile mit Name, Darstellung und Pfeilen; aufgeklappt Wert, Darstellung (Form · Größe) und Zeitraum als Knöpfe */
  const O = hsWgO(), sum = hsWgSum(O);
  const chip = (id, fn, t, on, dis) => `<button class="hs-chip" id="${id}" onclick="${fn}" aria-pressed="${on}"${dis ? ' disabled' : ''}>${t}</button>`;
  const sl = O.map((o, i) => { const auf = hsWgOffen === i, nm = HS_WG[o.k][0].replace(/\*$/, '');
    const voll = HS_WG_F[o.k].some(f => HS_WG_G[f].some(g => sum - o.g + g > HS_WG_MAX));
    const dar = HS_WG_F[o.k].flatMap(f => HS_WG_G[f].map(g => { const on = o.f === f && o.g === g, dis = !on && (sum - o.g + g > HS_WG_MAX || O.some((q, x) => x !== i && q.k === o.k && q.f === f));
      return chip(`hs-wf-${i}-${f}${g}`, `hsWgDar(${i},'${f}',${g})`, `<span>${HS_WG_FN[f]} · ${HS_WG_GN[g]}</span>`, on, dis); })).join('');
    const zr = o.f === 'v' ? `<p class="hs-lab">Zeitraum</p><div class="hs-chips" role="group" aria-label="Zeitraum">${(o.k === 'ctl' ? [28] : [7, 28]).map(t => chip(`hs-wz-${i}-${t}`, `hsWgZr(${i},${t})`, `${t} Tage`, o.t === t, false)).join('')}</div>` : '';
    return `<li class="hs-w hs-wx"><div class="hs-wr"><button class="hs-wt" id="hs-wt-${i}" aria-expanded="${auf}" aria-controls="hs-wd-${i}" onclick="hsWgAuf(${i})"><span class="hs-wlb text-sm font-semibold" aria-hidden="true">${i + 1}</span><span class="min-w-0 flex-1"><span class="block font-semibold">${o.k === 'pdu' ? `<span data-noi18n>${wkL('Ermüdungs&shy;resistenz', 'Durability')}</span>` : nm}</span><span class="block text-xs" style="color:var(--mute)"><span>${HS_WG_FN[o.f]} · ${HS_WG_GN[o.g]}</span>${o.f === 'v' ? ` · <span>${o.t} Tage</span>` : ''}</span></span><span class="hs-wch" aria-hidden="true">${svgI(auf ? HS_IC.up : HS_IC.dn, 18)}</span></button>`
      + ib('hs-wup-' + i, `hsWgMv(${i},-1)`, HS_IC.up, `„${nm}“ nach vorn`, i === 0) + ib('hs-wdn-' + i, `hsWgMv(${i},1)`, HS_IC.dn, `„${nm}“ nach hinten`, i === O.length - 1)
      + ib('hs-del-' + i, `hsWgDel(${i})`, HS_IC.x, `Platz ${i + 1} entfernen`, O.length <= HS_WG_MIN) + `</div>`
      + `<div class="hs-wd" id="hs-wd-${i}"${auf ? '' : ' hidden'}><label class="hs-lab block" for="hs-wg-${i}">Wert</label><select class="inp hs-sel w-full" id="hs-wg-${i}" onchange="hsWgSet(${i},this.value)"><optgroup label="${esc(wkL('Training und Leistung', 'Training and performance'))}">${opt('t', i)}</optgroup><optgroup label="${esc(wkL('Garmin-Uhr', 'Garmin watch'))}">${opt('g', i)}</optgroup></select>`
      + `<p class="hs-lab">Darstellung</p><div class="hs-chips" role="group" aria-label="Darstellung" id="fx-hswgd${i ? '-' + i : ''}">${dar}</div>${voll ? `<p class="hs-lab">Größer geht nicht: frei sind ${HS_WG_MAX - sum + o.g} von ${HS_WG_MAX} Einheiten, mittel braucht 2, groß 4.</p>` : ''}${zr}${HS_WG_WARUM[o.k] ? `<p class="hs-lab">${HS_WG_WARUM[o.k]}</p>` : ''}</div></li>`; }).join('');
  const gm = !hgOk() ? '<p class="mt-2 text-xs" style="color:var(--mute)">Werte der Garmin-Uhr brauchen die Freigabe der Gesundheitsdaten unter Fortschritt, sonst steht dort „–“.</p>' : '';
  return `<section class="panel p-4" id="fx-hsed"><p class="eyebrow">Heute</p><h2 class="hd text-2xl font-semibold" id="hs-t" tabindex="-1">Startseite anpassen</h2>
    <p class="mt-1 text-sm" style="color:var(--mute)">Die Pfeile ändern die Reihenfolge, das Auge blendet eine Karte aus. Hinweise wie Hitze, Krankheit oder eine offene Fahrt stehen immer oben.</p>
    <ul class="hs-l mt-3">${rows}</ul></section>
    <section class="panel p-4" id="fx-hswgw"><h3 class="font-semibold">Werte in der Reihe</h3><p class="mt-1 text-sm" style="color:var(--mute)">Klein, mittel oder groß, je Wert in einer passenden Darstellung. Ein Tipp auf einen Platz zeigt die Auswahl, ein Tipp auf einen Wert der Startseite öffnet die passende Seite.</p>
    <p class="hs-meter mt-2 text-sm" id="hs-meter" aria-live="polite"><span>Belegt:</span> <b>${sum} von ${HS_WG_MAX} Einheiten</b><span class="block text-xs">klein 1 · mittel 2 · groß 4</span></p>
    <ol class="hs-wl mt-2">${sl}</ol>${sum < HS_WG_MAX ? `<button class="ghost mt-2 w-full text-sm font-semibold" id="hs-add" style="min-height:44px" onclick="hsWgAdd()"><span aria-hidden="true" style="display:inline-flex;vertical-align:-5px;margin-right:6px">${svgI(HS_IC.plus, 20)}</span>Platz hinzufügen</button>` : ''}
    <p class="mt-3 text-xs" style="color:var(--mute)">Woche: erledigt von geplant. Form: Frische aus Fitness minus Ermüdung. Fitness: mit Änderung in 4 Wochen. VO2max in ml/kg/min aus Test, Labor oder Garmin.</p><p class="mt-1 text-xs" style="color:var(--mute)">Linien zeigen die letzten 7 Tage. HFV: 7-Tage-Schnitt je Tag, Band = dein Normalbereich. Ruhepuls: Tageswerte, Band = dein Normalbereich. Form: Tageswerte, Strich = Form 0. Schlaf: voller Ring = 8 Std., kein Ziel.</p><p class="mt-1 text-xs" style="color:var(--mute)">Verlauf: 7 oder 28 Tage. Wochenbalken: 7 Tage, beim Schlaf mit deinem üblichen Wert als Linie, bei der Trainingszeit mit der geplanten Zeit als Umriss. Form-Kurve: 4 Wochen und 2 Wochen Prognose. Bereitschaft: das Wort deiner Einschätzung mit Schlaf, HFV, Ruhepuls und Body Battery.</p><p class="mt-1 text-xs" style="color:var(--mute)">Entkopplung: wie stark dein Puls auf gleichmäßigen Fahrten im Verhältnis zur Leistung steigt. Ermüdungsresistenz: beste 5 Minuten nach langer Arbeit, verglichen mit deinem frischen Bestwert. Empfinden: wie anstrengend die letzte abgeschlossene Woche im Schnitt war, ein Balken je Woche von 0 bis 10.</p><p class="mt-1 text-xs" style="color:var(--mute)">FTP pro kg rechnet mit dem Gewicht aus den Einstellungen.</p><p class="mt-1 text-xs" style="color:var(--mute)">* Schätzung von Garmin, zählt nicht in die Einschätzung.</p><p class="mt-1 text-xs" style="color:var(--mute)">Atmung und SpO2: kein Medizinprodukt, keine Grenze, keine Entwarnung.</p>${gm}</section>
    <div class="flex gap-2"><button class="ghost flex-1" id="hs-reset" style="min-height:44px" onclick="hsReset()">Zurücksetzen</button><button class="btn flex-1" id="hs-fertig" style="min-height:44px" onclick="hsAuf(false)">Fertig</button></div>${hsMsg ? `<p class="text-sm" role="status" style="color:var(--ok)">${esc(hsMsg)}</p>` : ''}`;
}
/* Hinweis „Wusstest du schon?“ und „Was ist neu“: zum Knopf „Startseite anpassen“ */
function hsDyk(){ hsEdit = false; navGo(null); dykFocus('fx-hs', '#fx-hs'); }
/* F62: Hinweis und „Was ist neu“ zur 7-Tage-Linie: zur Werte-Reihe, Fokus auf den ersten Wert */
function hsDykWz(){ hsEdit = false; navGo(null); dykFocus('fx-hswg', '#fx-hswg .hs-wb'); }
/* F66: Hinweis und „Was ist neu“ zu Darstellung und Größe: Bearbeiten-Modus, erster Platz aufgeklappt, Fokus auf seiner gewählten Darstellung */
function hsDykDar(){ navGo(null); hsEdit = true; hsWgOffen = 0; hsMsg = ''; render(); dykFocus('fx-hswgd', ['#fx-hswgd .hs-chip[aria-pressed=true]', '#fx-hswgd .hs-chip']); }
/* F75: Hinweis und „Was ist neu“ zu den Auswertungen: Bearbeiten-Modus, erster Platz aufgeklappt, Fokus auf der Auswahl „Wert“; ändert nichts */
function hsDykAna(){ navGo(null); hsEdit = true; hsWgOffen = 0; hsMsg = ''; render(); dykFocus('fx-hswgw', '#hs-wg-0'); }
/* Einheit des Tages ausgeblendet: schmale Pflichtzeile oben mit den Bausteinen der Heute-Karte (heroDay): Krankheitspause (sickHero,
   sickRedLine), „Als erledigt markieren“ (tick) und Befinden (heroTab 'feel', feelBox mit .feelb – Ziel der Sprünge aus hgKf, Coach und 48g/48k).
   Nach dem Planende steht wie dort seasonOver. */
function hsHeuteZeile(p){
  if (!p || !hasStarted(p) || !S.plan) return '';
  if (endOf(p) && iso(0) > endOf(p)) return seasonOver(p);
  const t = todayIdx(), x = S.plan[t]; if (!x) return '';
  const ist = !!(S.done[t] || (S.actual && S.actual[t])), dn = x.m ? heroDn(t) : ist, sm = strMap[t];
  const zH = x.feelNur && x.feel ? {l:`Eingetragen: ${FEELT[x.feel]}.`} : !(x.feel === 'inj' && x.n !== 'Ruhetag (Schmerzen)') && !ist ? sickHero(sickStrPause(iso(0)), !!x.m, x) : null;
  const zL = [zH && zH.l, sickRedLine(sm)].filter(Boolean).map(l => `<p class="mt-1 text-sm">${esc(l)}</p>`).join('');
  const offen = heroTab === 'feel' || heroTab === 'feel0', kr = x.feel === 'sick' || x.feel === 'inj'; /* wie heroDay: Ruhetag wegen Krankheit, Schmerzen oder Warnzeichen (48g) mit Name und Text des Tages */
  return `<section class="panel p-4" id="fx-hshe"><p class="eyebrow">Heute</p><p class="mt-0.5 font-semibold${dn && x.m ? ' line-through' : ''}">${zH && zH.t ? esc(zH.t) : kr ? esc(x.n) : x.m ? `<span>${esc(x.n)}</span> · <span>${mm(x.m)}</span>` : 'Radfrei'}</p>${zL}${kr && !zH && x.st ? `<p class="mt-1 text-sm">${esc(x.st)}</p>` : ''}
    <div class="mt-2 flex flex-wrap gap-2">${x.m ? `<button class="${dn ? 'ghost' : 'btn'} !w-auto !px-3 text-sm" style="min-height:44px" onclick="tick(${ja(t)})">${dn ? '✓ Erledigt' : 'Als erledigt markieren'}</button>` : ''}<button class="ghost !w-auto !px-3 text-sm" style="min-height:44px" aria-expanded="${offen}" onclick="heroOpen('feel')">Befinden</button></div>${offen ? `<div class="mt-3">${feelBox(t)}</div>` : ''}</section>`;
}
