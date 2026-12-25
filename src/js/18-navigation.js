/* ---------- Trainingszustand ---------- */
/* Ursprünglich geplante Einheit eines Tages: Anpassungen (Befinden, Krankheit, Kürzen, Pendeln) zurückverfolgen.
   Ein gesperrter Tag zählt mit seiner Einheit, wenn sie auf keinen anderen Tag verschoben werden konnte. */
function pOrig(plan, i){
  let y = plan && plan[i], g = 0; while (y && y.orig && g++ < 6) y = y.orig;
  if (y && y.blocked && y.held && !plan.some(z => z && z.moved && z.from === i)) y = y.held;
  return y;
}
function stateCard(){
  const p = S.p, ph = phases(p), tot = ph[ph.length - 1].to, cw = S.wk, P = ph.find(x => cw >= x.from && cw <= x.to), t = wkTag(), z = wdZahl(), state = WD_ST[z.st], satz = wdSatz(z), ist = wtIst(cw, true);
  const bar = (v, mx, c) => `<div class="ga-b mt-1 h-2 overflow-hidden rounded-full" style="background:var(--line)"><div class="h-full rounded-full" style="width:${esc(mx ? Math.min(100, Math.round(100 * v / mx)) : 0)}%;background:${esc(c || 'var(--ice)')}"></div></div>`;
  const tile = (v, l, sub) => `<div class="rounded-lg p-2" style="background:var(--tint)"><div class="hd text-lg font-semibold">${v}</div><div class="text-xs" style="color:var(--mute)">${l}</div>${sub || ''}</div>`;
  const pr = Math.round(100 * (cw - 1 + (t + 1) / 7) / tot);
  const acts = allActs().filter(a => Date.now() - new Date(a.ts) < 7 * 864e5), s7 = acts.reduce((a, x) => ({n:a.n + 1, sec:a.sec + x.sec, tss:a.tss + x.tss, km:a.km + x.km}), {n:0, sec:0, tss:0, km:0});
  const last = S.log && S.log[0];
  return fold('state', foldFlat ? 'Diese Woche' : 'Trainingszustand', `    <div class="grid grid-cols-3 gap-2">${tile(z.nd + '/' + z.n, 'Einheiten')}${tile(mm(z.dm), 'von ' + mm(z.pm))}${tile(ist ? ist.tss : 0, 'TSS von ' + (S.plan || []).reduce((q, x) => q + (x && x.m > 0 ? tss(x) : 0), 0))}</div>
    ${bar(z.dm, z.pm)}
    <p class="mt-2 text-sm" style="color:var(--mute)">${satz}</p>
    <div class="mt-4"><div class="flex items-baseline justify-between text-sm"><span class="font-semibold">Plan-Fortschritt</span><span style="color:var(--mute)">Woche ${cw} von ${tot}, ${P.name}-Phase</span></div>${bar(pr, 100, P.color)}</div>
    <div class="mt-4 text-sm" style="color:var(--mute)"><b style="color:var(--ink)">Fahrten, letzte 7 Tage:</b> ${(S.man || []).length ? (s7.n ? `${s7.n} ${s7.n === 1 ? 'Fahrt' : 'Fahrten'}, ${mm(Math.round(s7.sec / 60))}, ${Math.round(s7.km)} km, TSS ${s7.tss}` : 'keine Fahrten') : 'keine. Lade Fahrten als Datei hoch, damit die App sie mit dem Plan abgleicht.'}</div>
    ${last ? `<div class="mt-2 text-sm" style="color:var(--mute)"><b style="color:var(--ink)">Letzte Anpassung:</b> ${last.title}</div>` : ''}`, true, `<b style="color:${esc(state[1])}">${state[0]}</b>`);
}
/* ---------- Navigation: Startseite mit Kacheln, Unterseiten je Thema ---------- */
let pg = null, foldFlat = false;
/* B8: In der installierten App scrollt #sc statt der Seite (siehe app.css). scrollTop0 ersetzt window.scrollTo(0, 0). */
const scEl = () => document.documentElement.classList.contains('sa-wrap') ? document.getElementById('sc') : null;
function scrollTop0(){ const e = scEl(); if (e) e.scrollTop = 0; else window.scrollTo(0, 0); }
try { if ((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true) document.documentElement.classList.add('sa-wrap'); } catch (e) { elog(e); }
/* F82: Verlauf. NV ist der gegangene Weg (Stapel, nur im Speicher, höchstens 30 Orte), „Zurück“ nimmt immer den obersten Ort.
   Alle Navigationsaufrufe derselben Aktion (z. B. goPg('settings');goPg('set-gm')) sind EIN Schritt: Es zählt der Ort vor dem ersten
   Aufruf (nvZug). Der Schritt endet nach der Aktion (Microtask), beim nächsten Klick und in goBack. Wer vor dem Sprung Zustand aus nvOrt
   ändert (lbSel, efSel, Woche), ruft vorher nvMerk(). nvMerk(true): gezielter Sprung (Hinweis, Suche, Karte), auch navGo merkt dann den Ort.
   Sonst leeren die untere Leiste (navGo) und das Logo den Verlauf. */
let NV = [], nvZug = null, nvEdit = null, nvLauf = 0;
const nvIstTab = k => k == null || TABS.includes(k);
function nvOrt(){ const e = scEl(); return {tag:iso(0), pg, vw, open, wtSel:wtSel && {...wtSel}, lbSel, rcSel:{...rcSel}, efSel, epSel, evFT, wGrp, y:e ? e.scrollTop : window.scrollY}; }
function nvEnde(){ nvZug = null; }
document.addEventListener('click', nvEnde, true);
function nvMerk(ziel){ if (!nvZug) { nvZug = {ort:nvOrt(), nv:NV, ziel:false}; nvLauf++; queueMicrotask(nvEnde); } if (ziel) nvZug.ziel = true; return nvZug; }
function nvPush(k, karte){
  const z = nvMerk(), o = z.ort; k = k || null;
  if ((k === null && !z.ziel) || (nvIstTab(k) && nvIstTab(o.pg) && !karte && !z.ziel)) { NV = []; return; }
  if ((o.pg || null) === k && (k !== 'lb-ride' || o.lbSel === lbSel)) { NV = z.nv; return; } /* dieselbe Seite: kein neuer Ort */
  NV = [...z.nv, o].slice(-30);
}
/* Nachlaufendes Scrollen und Fokussieren: entfällt, sobald inzwischen weiter- oder zurückgegangen wurde */
function nvSpaeter(fn, ms){ const n = nvLauf; setTimeout(() => { if (n === nvLauf) fn(); }, ms); }
/* gemerkten Ort wieder herstellen; eine Woche, die es nach einer Planänderung nicht mehr gibt, wird zur laufenden Woche */
function nvSetz(o){
  ({pg, vw, open, wtSel, lbSel, efSel, epSel, evFT, wGrp} = o); rcSel = {...o.rcSel}; if (o.tag !== iso(0)) { open = null; wtSel = null; } /* über Nacht offen: der Tag von gestern gilt nicht mehr */
  if (vw != null) { const tot = S.p ? phases(S.p).slice(-1)[0].to : 0; if (vw > tot) { vw = null; open = null; wtSel = null; } else if (vw === S.wk) vw = null; }
  render(); const e = scEl(); if (e) e.scrollTop = o.y; else window.scrollTo(0, o.y);
}
/* Ziel von „Zurück“, für Knopf und Sprung dasselbe. Ohne Verlauf (z. B. nach dem Neuladen) die übergeordnete Seite, sonst „Heute“ */
const nvZiel = () => NV.length ? NV[NV.length - 1].pg : PG_PAR[pg] || IA_PAR[pg] || null;
function nvKnopf(T){
  const z = nvZiel(), d = nvIstTab(z) ? TABL[z] : T[z] || 'Zurück', t = wkL(d, trTxt(d)); /* fertig in der gewählten Sprache (data-noi18n), auch der Vorlesetext */
  return `<button class="ghost nv-z shrink-0 !px-3 !py-1.5 text-sm" data-noi18n onclick="goBack()" aria-label="${esc(wkL('Zurück zu ', 'Back to ') + t)}">${svgI(ZW_IC, 20)}<span>${t}</span></button>`;
}
/* Deutsche Titel mit langen Wörtern: weiche Trennstellen erst beim Anzeigen (wie rcTitelHy), T bleibt Schlüssel für Übersetzung und Suche.
   Vorgelesen wird der Titel ohne Trennzeichen (aria-label). Liefert die ganze Überschrift */
const NV_HY = /(Ernährungs(?=strategie)|Anforderungs(?=profil)|Saison(?=übersicht)|Leistungs(?=profil)|Morgen(?=werte)|Gesundheits(?=hinweis)|Übungs(?=ablauf)|Daten(?=schutz)|Darstel(?=lung))/g;
function nvTitel(t){
  const s = lang() === 'de' ? t.replace(NV_HY, '$1\u00ad') : t, hy = s !== t;
  return `<h1 class="hd ml-1 min-w-0 text-xl font-semibold sm:text-2xl"${hy ? ` data-noi18n aria-label="${esc(t)}"` : ''}>${hy ? esc(s) : t}</h1>`;
}
/* F83: haftende Zeile mit Knopf und Titel (.nv-kopf). titel: fertiges HTML der Überschrift oder leer */
const nvKopf = (T, titel) => `<div class="nv-kopf">${nvKnopf(T)}${titel || ''}</div>`;
/* Höhe der Zeile messen und an app.css geben: --nvh (Zeile) und --nvb (haftender Update-Hinweis darüber). Davon hängen Sprungziele (scroll-padding-top)
   und die Summenleiste .eg-lei ab. Der Titel bekommt höchstens zwei Zeilen, sonst kleinere Schrift, nie unter 14 px. Aufruf in render() und bei jeder Größenänderung */
let nvRO = null, nvMass = '';
function nvMess(){
  const k = document.querySelector('#app .nv-kopf'), st = document.documentElement.style; let h = 0, b = 0;
  if (k) {
    const t = k.querySelector('h1'), B = document.querySelector('#app>.topb'); if (B && getComputedStyle(B).position === 'sticky') b = B.offsetHeight;
    if (t) { t.style.overflowWrap = ''; for (const g of ['', '1.125rem', '1rem', '.875rem']) { t.style.fontSize = g; t.style.lineHeight = g && '1.25'; if (t.scrollWidth <= t.clientWidth + 1 && Math.round(t.offsetHeight / (parseFloat(getComputedStyle(t).lineHeight) || 28)) <= 2) break; }
      if (t.scrollWidth > t.clientWidth + 1) t.style.overflowWrap = 'anywhere'; } /* nur bei sehr großer Schrift: lieber im Wort umbrechen als hinausragen */
    h = k.offsetHeight;
  }
  const m = h + '/' + b; if (m === nvMass) return false; nvMass = m; st.setProperty('--nvh', h + 'px'); st.setProperty('--nvb', b + 'px'); return true;
}
const nvNeu = () => { if (nvMess()) egLeiste(); }; /* neue Höhe: auch der Beobachter der Summenleiste (32b) */
function nvKopfAn(){
  nvMess(); if (nvRO) nvRO.disconnect(); const k = document.querySelector('#app .nv-kopf'); if (!k || !window.ResizeObserver) return;
  nvRO = nvRO || new ResizeObserver(() => requestAnimationFrame(nvNeu)); /* im nächsten Bild: nvMess ändert selbst die Größe */ nvRO.observe(k);
}
window.addEventListener('resize', nvNeu); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', nvNeu);
/* Unterkante der haftenden Zeile im Fenster, 0 ohne Zeile: für Beobachter, die auf Sichtbarkeit reagieren, und das Scrollen beim Verschieben */
function nvOben(){ const k = document.querySelector('#app .nv-kopf'), e = scEl(); return k ? Math.round((e ? e.getBoundingClientRect().top : 0) + (parseFloat(getComputedStyle(k).top) || 0) + k.offsetHeight) : 0; }
/* Planung aus einer Seite heraus geöffnet (edit): danach zurück an denselben Ort mit demselben Verlauf */
function nvEditZu(z, sonst){
  nvEnde(); nvLauf++; nvEdit = null; if (z) { NV = z.nv; nvSetz(z.ort); return; }
  NV = sonst === 'settings' ? [{...nvOrt(), pg:'more', vw:null, open:null, wtSel:null, y:0}] : []; pg = sonst; open = null; render(); scrollTop0();
}
/* F82: Renntag-Knöpfe: gezielt zu Pacing bzw. Ernährung des Events an diesem Tag. nvRenntag: dieses Event, wenn beide Seiten es zeigen
   können (mit Strecke; bei nur einem Event zeigen sie immer das Hauptevent), sonst null */
function nvRenntag(p, x, tag){ if (!/^Eventtag/.test(x.n || '') && !x.sub) return null; const L = efList(p), e = L.find(q => q.date === tag && (!x.sub || q.id === x.sub)); return e && (e.main || L.length > 1) ? e : null; }
/* Knopf-Teile zum Pacing-Plan des Rennens an diesem Tag, '' ohne Ziel (kein Renntag, krank, ohne Strecke) */
function nvPace(x, tag){ const e = S.p && x.feel !== 'sick' ? nvRenntag(S.p, x, tag) : null; return e ? `title="Pacing-Plan öffnen" onclick="nvEvent('ev-pace','${ja(e.date)}','${ja(e.id)}')"` : ''; }
function nvEvent(k, tag, id){ nvMerk(); const e = efList(S.p).find(q => q.date === tag && (!id || q.id === id)); if (e) efSel = e.id; evFT = null; goPg(k); }
/* Weiteres Event in der Saisonübersicht: zu seiner Karte scrollen und sie kurz hervorheben */
function nvEvKarte(id){ goPg('ev-saison'); nvSpaeter(() => { const e = [...document.querySelectorAll('[data-ev]')].find(q => q.dataset.ev === id); if (!e) return; e.scrollIntoView({block:'start'}); e.classList.add('dyk-hit'); setTimeout(() => e.classList.remove('dyk-hit'), 1800); }, 80); }
/* Hinweis F82: Tagesknöpfe in „Diese Woche“, Fokus auf heute; vor dem Planstart gibt es sie nicht, dann die Saisonkarte */
function nvDyk(){ navGo('state'); if (S.p && hasStarted(S.p)) dykFocus('fx-fow', ['#fx-fow .fo-dt button', '#fx-fow .fo-dy button']); else dykFocus('fx-fos', ['#fx-fos .fo-cd']); }
/* ---------- F83: Wischen vom linken Rand geht einen Schritt zurück, wie der Zurück-Knopf (goBack) ----------
   Nur in der installierten iPhone-App (navigator.standalone gibt es nur bei Apple). In Safari und auf Android gehört der Rand der
   Systemgeste, dort wird nichts angemeldet; „Zurück“ läuft über den Browser-Verlauf (nvh…). In der installierten iPhone-App bleibt der Verlauf leer, sonst
   käme dort die Systemgeste dazu.
   touchmove ist von Anfang an nicht passiv angemeldet: WebKit beachtet preventDefault bei erst während der Berührung angemeldeten Listenern
   nicht verlässlich. Ohne laufende Randgeste kehrt zwMove sofort zurück. Alles hängt an document, weil render() den Inhalt von #app ersetzt. */
let zwAn = false, zwDa = false, zwG = null, zwKlickBis = 0;
const ZW_RAND = 30, ZW_RICHT = 10, ZW_WINKEL = 1.5, ZW_WEG = 80, ZW_KURZ = 40, ZW_TEMPO = .35, ZW_LANG = 1200, ZW_KLICK = 400; /* px, px/ms, ms */
const ZW_NIE = '.pchart, svg[onpointermove], svg[ontouchstart], .overflow-x-auto, .bnav, .eg-lei, input, textarea, select, [contenteditable]';
/* Felder mit eigenem „Speichern“, deren Eingabe beim Verlassen der Seite verloren ginge: Gewicht und FTP, VO2max-Wert, „FTP damals“.
   Nur diese sperren den Wisch, und nur solange der Wert vom angezeigten Stand abweicht */
const ZW_ROH = '#wfKg, #wfFtp, #v2Date, #v2Val, #v2Unit, #v2Kg, #v2Po, #v2Note, #impFtpD, #impFtpV, #hrMaxI, #lthrI, #moHr, #moHrv, #egKlGi, input[id^="tv"], input[id^="npv"]';
const zwOffen = () => [...document.querySelectorAll(ZW_ROH)].some(e => e.options ? e.selectedIndex > 0 : e.value !== e.defaultValue);
const ZW_IC = '<path d="M15 5l-7 7 7 7"/>'; /* auch in den Neuigkeiten (WN_IC.back) */
/* Darf hier gewischt werden? Nicht in der Planung (Eingaben gingen verloren), ohne Ziel, bei offenem Fenster, Verschieben, Bearbeiten, (ungespeicherter) Eingabe, Markierung, Vergrößerung */
function zwOk(e){
  if (!zwAn || !S.p || S.step !== 0 || !(NV.length || !nvIstTab(pg)) || mvZiehAn || hsEdit || wnBusy() || document.querySelector('.si-glow') || zwOffen()) return false;
  if (window.visualViewport && visualViewport.scale > 1.01) return false;
  const f = document.activeElement, m = window.getSelection && getSelection(); if (f && (/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) || f.isContentEditable) || m && !m.isCollapsed) return false;
  return !(e && e.closest && e.closest(ZW_NIE));
}
/* Würde Loslassen jetzt zurückgehen? Weit genug oder kurz und schnell, weiterhin waagerecht */
const zwReicht = (g, ms) => g.an && ms < ZW_LANG && g.dx >= g.dy * ZW_WINKEL && (g.dx >= ZW_WEG || (g.dx >= ZW_KURZ && g.dx / Math.max(1, ms) >= ZW_TEMPO));
function zwAus(){ if (!zwG) return; clearTimeout(zwG.uhr); clearTimeout(zwG.matt); if (zwG.ind) zwG.ind.remove(); zwG = null; }
function zwStart(e){
  zwKlickBis = 0; if (zwG) return zwAus(); /* zweiter Finger */
  const t = e.touches[0]; if (e.touches.length !== 1 || t.clientX > ZW_RAND || !zwOk(e.target)) return;
  zwG = {x:t.clientX, y:t.clientY, t:e.timeStamp, an:false, dx:0, dy:0, pg, n:nvLauf, ind:null, uhr:setTimeout(zwAus, ZW_LANG), matt:0};
}
function zwMove(e){
  const g = zwG; if (!g) return; if (e.touches.length !== 1 || mvZiehAn) return zwAus();
  const t = e.touches[0]; g.dx = t.clientX - g.x; g.dy = Math.abs(t.clientY - g.y);
  if (!g.an) {
    if (Math.hypot(g.dx, g.dy) < ZW_RICHT) return; if (g.dx < g.dy * ZW_WINKEL) return zwAus();
    g.an = true; g.ind = document.createElement('div'); g.ind.className = 'zw-ind'; g.ind.setAttribute('aria-hidden', 'true');
    g.ind.innerHTML = svgI(ZW_IC, 24); document.body.appendChild(g.ind);
  }
  if (e.cancelable) e.preventDefault();
  const ms = e.timeStamp - g.t, v = zwReicht(g, ms); g.ind.classList.toggle('voll', v); clearTimeout(g.matt);
  if (v && g.dx < ZW_WEG) g.matt = setTimeout(() => g.ind.classList.remove('voll'), Math.max(0, g.dx / ZW_TEMPO - ms)); /* kurz und schnell: bleibt der Finger liegen, zählt es nicht mehr */
}
function zwEnde(e){
  const g = zwG; if (!g) return; const los = zwReicht(g, e.timeStamp - g.t) && g.pg === pg && g.n === nvLauf && zwOk(null);
  if (g.an) zwKlickBis = e.timeStamp + ZW_KLICK; zwAus(); if (los) { glHide(); goBack(); } /* offene Glossar-Erklärung schließt sonst erst der nächste Klick */
}
/* an: installierte iPhone-App. Angemeldet wird höchstens einmal; mit zwAn = false tun die Listener nichts */
function zwBoot(an){
  zwAn = an; if (!an || zwDa) return; zwDa = true; const p = {passive:true, capture:true};
  document.addEventListener('touchstart', zwStart, p); document.addEventListener('touchmove', zwMove, {passive:false, capture:true}); document.addEventListener('touchend', zwEnde, p); document.addEventListener('touchcancel', zwAus, p);
  window.addEventListener('blur', zwAus); document.addEventListener('visibilitychange', zwAus);
  document.addEventListener('click', e => { if (e.timeStamp < zwKlickBis) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
zwBoot(navigator.standalone === true);
/* ---------- F83: Unterseiten im Browser-Verlauf ----------
   Im Browser (Randwisch in Safari, Zurück-Taste auf Android) gehört „Zurück“ dem System. Ohne eigene Einträge verließe es die App und zeigte
   eine leere oder fremde Seite. Deshalb liegt je Schritt ein Eintrag im Verlauf: state {rl:1, d:Tiefe}, ohne eigene Adresse. Der Verlauf hält
   nur die Tiefe; den Weg kennt weiterhin allein NV, und „Zurück“ macht immer goBack().
   nvhSync gleicht nach jedem render() die Ist-Tiefe (history.state) an die Soll-Tiefe (nvhSoll) an: pushState oder history.go(-n).
   Nach einem Schritt zurück bleibt im Browser immer ein Vorwärts-Eintrag, löschen lässt er sich nicht; „Vorwärts“ weist nvhPop ab.
   Aus (nvhAn = false) in der installierten iPhone-App, dort wischt die App selbst (zw…), und in eingebetteten Seiten. */
let nvhAn = false, nvhDa = false, nvhH = null, nvhT = 0, nvhZiel = null, nvhUhr = 0, nvhBald = false, nvhKlick = false, nvhWeg = 0;
const nvhTiefe = () => { const s = nvhH.state; return s && s.rl === 1 && s.d > 0 ? s.d : 0; };
/* Schritte bis zur Hauptseite: der gegangene Weg, dazu die übergeordneten Seiten des untersten Orts (wie nvZiel) */
function nvhKette(k, L){ let n = L.length; if (n) k = L[0].pg; while (!nvIstTab(k)) { n++; k = PG_PAR[k] || IA_PAR[k] || null; } return n; }
/* Planung: ein Schritt mehr als der Ort, an dem sie geöffnet wurde; beim ersten Einrichten 0, davor gibt es nichts */
function nvhSoll(){ if (S.step !== 0) return nvEdit ? nvhKette(nvEdit.ort.pg, nvEdit.nv) + 1 : S.p || S.newFrom ? 1 : 0; return S.p ? nvhKette(pg, NV) : 0; }
/* go() wirkt erst mit dem nächsten popstate. Bis dahin legt nvhSync nichts an; bleibt es aus, geht es nach 1 s weiter */
function nvhGeh(n){ clearTimeout(nvhUhr); nvhZiel = nvhT + n; nvhUhr = setTimeout(() => { nvhZiel = null; nvhT = nvhTiefe(); }, 1000); nvhH.go(n); }
function nvhSync(){
  nvhBald = false; if (!nvhAn || nvhZiel !== null) return;
  try {
    const z = nvhSoll(); nvhT = nvhTiefe(); if (z < nvhT) return nvhGeh(z - nvhT);
    if (z === nvhT || !nvhKlick) return; /* Einträge ohne vorheriges Antippen überspringt Chrome beim Zurückgehen */
    if (nvhH.scrollRestoration) nvhH.scrollRestoration = 'manual'; /* den Scrollstand stellt nvSetz her */
    while (nvhT < z) { nvhH.pushState({rl:1, d:nvhT + 1}, ''); nvhT++; }
  } catch (e) { elog(e); } /* Safari begrenzt pushState: der nächste Schritt holt fehlende Einträge nach */
}
function nvhSoon(){ if (!nvhAn || nvhBald) return; nvhBald = true; queueMicrotask(nvhSync); }
/* Was gerade gegen „Zurück“ spricht: [Deutsch, Englisch] für den Hinweis, [] still, null frei */
function nvhSperre(){
  if (S.step !== 0) return ['Deine Eingaben sind noch offen. Nutze ‚Zurück‘ oder ‚Abbrechen‘ auf der Seite.', 'Your entries are still open. Use ‘Back’ or ‘Cancel’ on the page.'];
  if (mvZiehAn) return [];
  if (document.querySelector('.si-glow-hoert')) return ['Beende zuerst die Aufnahme.', 'Stop the recording first.'];
  if (siBusy) return ['Einen Moment, die Aufnahme wird noch verarbeitet.', 'One moment, your recording is still being processed.']; /* Denkt oder spricht der Coach, sperrt nichts */
  if (wnBusy()) return ['Schließe zuerst das offene Fenster.', 'Close the open window first.'];
  if (zwOffen() || [...document.querySelectorAll('#app textarea')].some(e => e.value !== e.defaultValue)) return ['Noch nicht gespeichert. Speichere zuerst; der Zurück-Knopf oben verwirft die Eingabe.', 'Not saved yet. Save first; the back button at the top discards your entry.'];
  return null;
}
/* Kurzer Hinweis, warum „Zurück“ gerade nichts tut; hängt an body, damit render() ihn stehen lässt. Das leere Element steht ab dem Start da,
   sonst lesen Vorleseprogramme den Text oft nicht vor */
function nvhFeld(){ let e = document.querySelector('.nvh-h'); if (!e) { e = document.createElement('div'); e.className = 'nvh-h'; e.setAttribute('role', 'status'); document.body.appendChild(e); } return e; }
function nvhHinweis(t){ if (!t.length) return; const e = nvhFeld(); e.textContent = wkL(t[0], t[1]); clearTimeout(nvhWeg); nvhWeg = setTimeout(() => { e.textContent = ''; }, 5000); }
function nvhPop(){
  if (!nvhAn) return; const von = nvhT, d = nvhTiefe(), ziel = nvhZiel; nvhT = d;
  try {
    if (ziel !== null) { clearTimeout(nvhUhr); nvhZiel = null; if (ziel === d) return nvhSync(); } /* unser eigenes go() */
    if (d > von) return nvhGeh(von - d); /* Vorwärts gibt es in der App nicht */
    const n = Math.min(von, nvhSoll()) - d; if (n <= 0) return nvhSync(); /* der Zurück-Knopf war schon da: seinen Schritt nicht doppelt zählen */
    const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); /* onchange speichert */
    const s = nvhSperre(); if (s) { nvhGeh(n); return nvhHinweis(s); }
    if (n > 1) NV = NV.slice(0, Math.max(0, NV.length - n + 1)); /* mehrere Schritte auf einmal (Verlaufsliste des Browsers) */
    glHide(); goBack(); nvhSoon();
  } catch (e) { elog(e); }
}
/* h: Verlauf, für Tests austauschbar. Nach dem Neuladen steht die App auf „Heute“, der erste render() baut alte Einträge ab */
function nvhStart(an, h){
  clearTimeout(nvhUhr); nvhZiel = null; nvhAn = an; nvhH = h; if (!an) return; nvhT = nvhTiefe(); if (nvhDa) return; nvhDa = true; nvhFeld();
  window.addEventListener('popstate', nvhPop); window.addEventListener('pageshow', e => { if (e.persisted) nvhSync(); });
  document.addEventListener('click', () => { if (!nvhKlick) { nvhKlick = true; nvhSoon(); } }, true);
}
try { nvhStart(navigator.standalone !== true && window === window.top, window.history); } catch (e) { elog(e); }
/* Hinweis F83: eine Unterseite zum Ausprobieren öffnen, Fokus auf dem Zurück-Knopf */
function nvwDyk(){ nvMerk(true); goPg('sperf'); dykFocus(null, '.nv-z'); }
function goPg(k, karte){ nvPush(k, karte); mrTlOpen = false; if (k !== 'logbook') lbHint = ''; pg = k || null; open = null; if (k === 'week') wtSel = null; /* F70 */ if (k === 'overview') { gzAuf = {}; gzMon = false; } /* F78 */ if (k === 'pef' || k === 'pdu') ekAuf = {}; /* F76, F77: beim Öffnen alles zu; „Zurück“ aus dem Logbuch (goBack) lässt Aufgeklapptes offen */ render(); scrollTop0(); }
const ICO = {
  'tool-tire':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3v4.5M12 16.5V21M3 12h4.5M16.5 12H21"/>',
  week:'<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  state:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  check:'<path d="M4 12l5 5L20 6"/>',
  event:'<path d="M5 21V4h11l-2 4 2 4H5"/>',
  overview:'<path d="M4 3v18"/><path d="M4 6h7M8 11h8M12 16h8"/>', /* F37: Phasen als Balken über die Zeit, eigenes Symbol (nicht wie „Verlauf und Wochenumfang“) */
  rides:'<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l5-8h4l3 8M9 8h4"/>',
  ex:'<path d="M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12"/>',
  export:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  plans:'<path d="M4 6h16M4 12h16M4 18h10"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  science:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>',
  ms:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  cycle:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 7.4 5"/><circle cx="12" cy="4" r="1.6" fill="currentColor"/>'
};
const tile = (k, t, sub, warn) => `<button class="tile" onclick="goPg('${ja(k)}')"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" style="color:var(--teal)">${ICO[k]}</svg><span class="hd text-lg font-semibold leading-tight">${t}</span><span class="text-xs" style="color:${esc(warn ? warn : 'var(--mute)')}">${sub}</span></button>`;
function chkHead(p){ try { return chkHeadC(p, planCheck(p, true)); } catch (e) { elog(e); return ['öffnen', null]; } }
/* Marke zu einem schon berechneten Plan-Check (F80: Seite „Zielzeit-Check“) */
function chkHeadC(p, c){ if (c.noDist) return ['Strecke eintragen', 'var(--mute)']; if (c.verdict) return c.ack ? ['Ziel bewusst gewählt', '#9a6a00'] : c.verdict === 'ok' ? ['Auf Kurs', 'var(--ok)'] : c.verdict === 'mid' ? [p.goal === 'event' ? 'Knapp' : 'Ziel in Reichweite', '#9a6a00'] : [p.goal === 'event' ? 'Ziel gefährdet' : 'Ziel braucht Anpassung', '#c2410c']; if (c.prog) return ['Prognose', 'var(--mute)']; return c.notes.some(n => n.lv === 2) ? ['Luft nach oben', '#c2410c'] : c.notes.filter(n => !n.hk).length ? ['Feinschliff möglich', '#9a6a00'] : ['Plan passt', 'var(--ok)']; }
const EXGROUPS = [['Kraft', ['squat', 'rdl', 'bss', 'thrust', 'calf', 'stepup', 'slrdl', 'bridge']], ['Rumpf und Stabilität', ['deadbug', 'pallof', 'sidep', 'plank', 'birddog', 'clam']], ['Mobilität: Hüfte und Beine', ['catcow', 'hipflex', 'ham', 'fig4', 'hip9090', 'couch', 'pigeon', 'addrock', 'squathold', 'hipcar', 'wgs', 'hamfloss', 'calfwall', 'anklecar', 'legswing', 'lungetw']], ['Mobilität: Rücken, Schultern, Nacken', ['tspine', 'openbook', 'thread', 'sphinx', 'child', 'doorpec', 'dislocate', 'neck', 'chintuck', 'wrist', 'seatfig4']]];
const exLibrary = () => EXGROUPS.map(([g, ids]) => `<section class="panel p-4"><h2 class="hd text-xl font-semibold">${g}</h2><div class="tgrid mt-3">${ids.filter(id => EXI[id]).map(id => `<button class="tile !p-2" onclick="openEx('${ja(id)}')"><span class="exf">${exStill(id)}</span><span class="text-sm font-semibold leading-tight">${esc(EXI[id].t)}</span></button>`).join('')}</div></section>`).join('');

/* ---------- Übersicht: anstehende Einheit groß darstellen ---------- */
function openDay(i){ nvPush('week', true); wtZeig(i, true); pg = 'week'; render(); nvSpaeter(() => { const el = document.getElementById('fx-wkt'); if (el) el.scrollIntoView({behavior:'smooth', block:'start'}); }, 30); }

let heroTab = null, heroIdx = -1;
function heroOpen(k){ heroTab = heroTab === k ? null : k; render(); }

/* Aktiver Plan oben auf der Übersicht, mit direktem Wechsel */
function planBar(){
  const lib = readLib(), ids = Object.keys(lib.plans), nm = S.pname || planName(S.p);
  const sel = ids.length > 1 ? `<div class="mt-2 flex items-center gap-2"><select class="inp !py-2 text-sm" style="flex:1;min-width:0" aria-label="Plan wechseln" onchange="switchTo(this.value)" data-noi18n>${ids.map(id => `<option value="${esc(id)}"${id === S.pid ? ' selected' : ''}>${esc(lib.plans[id].name)}</option>`).join('')}</select><button class="ghost shrink-0 !px-3 !py-2 text-sm" onclick="goPg('plans')">Verwalten</button></div>` : '';
  return `<div class="p-3" style="background:#fff;border:1px solid var(--line);border-left:4px solid var(--ice)"><div class="flex items-center gap-2"><span class="min-w-0 flex-1"><span class="block text-xs font-semibold" style="color:var(--mute);letter-spacing:.08em;text-transform:uppercase">${ids.length > 1 ? 'Aktiver Plan · ' + ids.length + ' gespeichert' : 'Dein Plan'}</span><span class="block font-semibold" data-noi18n>${esc(nm)}</span></span>${ids.length > 1 ? '' : `<button class="ghost shrink-0 !px-3 !py-1.5 text-sm" onclick="goPg('plans')">Pläne</button>`}</div>${sel}</div>`;
}
function openTab(i, k){ open = i; wtSel = {w:wtW(), i}; dtab[strWeek + '-' + i] = k; render(); }

/* Planname im Kopfbereich, antippen öffnet die Planliste */
let planMenu = false;
function planLine(){
  const lib = readLib(), ids = Object.keys(lib.plans), nm = S.pname || planName(S.p);
  const menu = planMenu ? `<div style="width:100%;margin-top:8px;background:#0f2160;border:1px solid rgba(255,255,255,.18)">${ids.map(id => `<button onclick="planMenu=false;${id === S.pid ? 'render()' : `switchTo('${ja(id)}')`}" style="display:flex;width:100%;align-items:center;gap:8px;padding:10px 12px;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.1);color:#fff;text-align:left;font-size:.9rem"><span style="width:16px;color:var(--ice);font-weight:800">${id === S.pid ? '✓' : ''}</span><span data-noi18n style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${esc(id === S.pid ? 'font-weight:700' : '')}">${esc(lib.plans[id].name)}</span></button>`).join('')}
    <div style="display:flex;gap:16px;padding:10px 12px"><button onclick="planMenu=false;goPg('plans')" style="background:none;border:0;padding:0;color:var(--ice);font-weight:700;font-size:.85rem">Pläne verwalten</button><button onclick="planMenu=false;newPlan()" style="background:none;border:0;padding:0;color:var(--ice);font-weight:700;font-size:.85rem">+ Neuer Plan</button></div></div>` : '';
  return `<div style="width:100%;margin-top:4px"><button onclick="planMenu=!planMenu;render()" aria-expanded="${planMenu}" aria-haspopup="true" style="background:none;border:0;padding:2px 0;min-height:44px;color:#9fe3df;font-weight:600;font-size:.85rem;text-align:left;max-width:100%"><span data-noi18n>${esc(nm)}</span> ${planMenu ? '▴' : '▾'}<span style="color:#9fb4c8;font-weight:400"> · ${ids.length} ${ids.length === 1 ? 'Plan' : 'Pläne'}</span></button>${menu}</div>`;
}
/* Kraft- und Mobilitätsübungen als Fenster */
let wkShow = null;
function wkOpen(i, k){ wkShow = {i, k}; render(); }
function wkClose(){ wkShow = null; render(); }
function wkDone(t, i){ const was = t === 'Str' ? (S.strDone || {})[strKey(i)] : (S.mobDone || {})[mobKey(i)]; if (!was) wkShow = null; t === 'Str' ? togStr(i) : togMob(i); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && wkShow && !exOpen) wkClose(); });
function wkModal(){
  if (!wkShow || !S.p) return ''; const {i, k} = wkShow, cur = hasStarted(S.p), inner = k === 'str' ? strBlock(i, cur, true) : mobBlock(i, cur, true);
  if (!inner) { wkShow = null; return ''; }
  const inner2 = inner.replace(/onclick="tog(Str|Mob)\((\d+)\)"/g, (m, t, n) => `onclick="wkDone('${ja(t)}',${ja(n)})"`);
  return `<div class="exov" onclick="if(event.target===this)wkClose()" role="dialog" aria-modal="true"><div class="exbox"><div style="display:flex;justify-content:flex-end;margin-bottom:4px"><button class="ghost !px-3 !py-1.5" onclick="wkClose()">Schließen</button></div><div class="space-y-2 text-sm">${inner2}</div></div></div>`;
}
function wkHero(i, x, sm, mb){
  const ks = [sm ? 'str' : null, mb ? 'mob' : null].filter(Boolean); if (!ks.length) return '';
  if (x.m) return `<div class="mt-3 flex flex-wrap items-center gap-2 text-sm"><span style="opacity:.75">Dazu:</span>${ks.map(k => { const w = wkInfo(i, k); return `<button class="hchip" onclick="wkOpen(${ja(i)},'${ja(k)}')">${mini(k === 'str' ? 'str' : (mb.n === 'Mobilität' ? 'mob' : 'stab'), '#fff')}<span>${esc(w.n)} ${w.m} Min. · Übungen${w.dn ? ' ✓' : ' ›'}</span></button>`; }).join('')}</div>`;
  return `<p class="mt-2 text-sm" style="opacity:.85">${ks.map(k => { const w = wkInfo(i, k); return `${w.c} Übungen · etwa ${w.m} Min.${w.eq}${w.dn ? ' · ✓ erledigt' : ''}`; }).join('<br>')}</p><div class="mt-3 flex flex-wrap gap-2">${ks.map((k, n) => `<button class="hbtn${esc(n ? ' hbtn2' : '')}" onclick="wkOpen(${ja(i)},'${ja(k)}')">${ks.length > 1 ? (k === 'str' ? 'Kraftübungen starten' : esc(mb.n) + ' starten') : 'Übungen starten'}</button>`).join('')}</div>`;
}
const wkInfo = (i, k) => { if (k === 'str') { const s = strMap[i]; return s ? {n:'Kraft', m:s.m, c:s.lines.length + s.core.length, eq:'', dn:(S.strDone || {})[strKey(i)]} : null; } const b = mobMap[i]; return b ? {n:b.n, m:b.m, c:b.ex.length, eq:' · ohne Geräte', dn:(S.mobDone || {})[mobKey(i)]} : null; };
