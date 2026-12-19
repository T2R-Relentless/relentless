/* ---------- F39 (18b): Persönlicher Coach, Teil 4: Karte auf Heute und Einstellungen ----------
   Standardmäßig an (aus nur bei S.coach.on === false, also nach bewusstem Ausschalten). Der Bericht entsteht bei jedem
   Aufbau der Startseite neu (V-5); „Neu formulieren“ gibt es nicht mehr (Entscheidung des Nutzers, 29.11.2026). Höchstens ein Vorschlag pro
   Tag, nur per Knopf, mit Schnappschuss und „Rückgängig“ (coTake). Verlauf: höchstens 7 Kurzformen zu je 120 Zeichen.
   Speicher S.coach = {on, auto (F42, kleine Entlastungen automatisch, Standard an), name, ton, hist, lv (letzte Variante je Tabelle), alt (Neu formulieren), act (Knopf heute),
   inj {last, ok}, r01 (letzter Tag im ruhigen Modus wegen R0/R1), r10w, fitOk/fitNo (F43, Zustimmung zum Fitness-Steckbrief, 48f),
   F50: well, wellVor, wellFit, fit, fitNoP, fitPlus, hr (48j), F51: fitArt ('bereit' | 'erholt', 48j), pos {d, a, l, w} (Positives des Tages, 48k),
   ged [{d, r, k, a}] (Gedächtnis der letzten 14 Tage: Regel, Kennung des Kernsatzes, Antworten; 48k), lustH {a, b} (Tag des letzten
   Hinweises bei gehäuftem „Keine Lust“, 48k)}. Kein Server, keine Daten nach außen: hist geht als Kurzform in das KI-Paket,
   ged und lustH nie (auch nicht in eine Push-Nachricht oder die Statistik). */
const CO_TONL = {kumpel:['Kumpel mit trockenem Humor', 'Locker, mit einem Augenzwinkern'], antreiber:['Klare Ansage', 'Direkt und fordernd, nie bei Krankheit oder Schmerzen'], sachlich:['Sachlicher Trainer', 'Kurz und nüchtern, mit Begründung']};
const CO_IC = '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>';
/* F48: „Frag den Coach“ – Sprechblase mit Fragezeichen (Senden behält den Papierflieger CO_WU_IC) */
const CO_FRAGE_IC = '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M9.8 8.9a2.3 2.3 0 1 1 3 2.2c-.5.2-.8.6-.8 1.1v.4"/><path d="M12 14.6v.1"/>';
/* Verlauf und Variantenstand für heute festhalten (nur bei Änderung speichern) */
function coCommit(pk, r, rep){
  const c = S.coach || (S.coach = {}); const today = iso(0), before = JSON.stringify([c.hist, c.lv, c.r01]);
  const kurz = `${pk.wochentag} | ${r.id}${pk.form && pk.form.frische != null ? ' F' + coFS(pk.form.frische) : ''}${rep.anr ? ' A:' + rep.anr : ''} | Spruch: ${rep.spruch || '–'}`.slice(0, 120);
  const H = (Array.isArray(c.hist) ? c.hist : []).filter(h => !String(h).startsWith(pk.wochentag + ' |')); c.hist = [...H, kurz].slice(-7);
  c.lv = {...(c.lv || {}), ...rep.used};
  if (/^R0|^R1/.test(r.id)) c.r01 = today;
  if (JSON.stringify([c.hist, c.lv, c.r01]) !== before) { try { save(); } catch (e) { elog(e); } }
}
/* F51: Knöpfe der Regel als Kacheln im Raster der Karte (coKa, 48k); {kn, main}, der Knopf entsteht erst in coCard */
function coBtn(kn, main, r){ return coKaBtn(`coTake('${ja(kn)}')`, esc(kn === 'plus' ? coFitPlusLbl(r) : CO_KN[kn]), main); }
function coCard(){
  if (!coOn() || !coMemo || !coMemo.r) return '';
  const {pk, r, rep} = coMemo; if (!rep) return '';
  try { coCommit(pk, r, rep); } catch (e) { elog(e); }
  const today = iso(0), c = S.coach || {}, done = pk._i.act && !/^R0/.test(r.id), L = pk.sprache;
  let btns = []; coKaL = [];
  const ackR0 = !!(pk._i.act && pk._i.act.k === 'ack' && /^R0[keg]/.test(r.id));
  const B = (kn, main) => ({kn, main:!!main});
  if (ackR0) btns = [];
  else if (r.kn === 'feel') btns = []; /* F51: die Antwort-Kacheln („Bin bereit“, „Richtig Bock“, „Heute anpassen“) ersetzen den Umweg über die Frage */
  else if (r.kn === 'ack') btns = done || (pk._i.act && pk._i.act.k === 'ack') ? [] : [B('ack', false)];
  else if (r.kn && !(done && CO_PLAN.includes(r.kn))) btns = [B(r.kn, !r.ghost), ...(r.kn2 ? [] : [B('keep', false)])];
  if (r.kn2 && !(r.kn2 !== 'hrok' && c.inj && c.inj.ok === today) && !ackR0) { const b2 = B(r.kn2, !r.kn || r.ghost || (done && CO_PLAN.includes(r.kn))); btns = r.ghost ? [b2, ...btns] : [...btns, b2]; } /* F50: Hauptknopf zuerst */
  /* F50: „Heute geht es wieder“ bzw. „Rückgängig“ bleibt auch nach „Verstanden“ */
  if (r.kn3) btns.push(B(r.kn3, r.kn3 === 'well' && (ackR0 || !btns.length)));
  /* höchstens ein Hauptknopf je Karte: der erste bleibt, weitere werden Nebenknöpfe */
  let hk = false; btns.forEach(q => { if (q.main && hk) q.main = false; hk = hk || q.main; });
  /* Bildstand-Korrektur 2: nach Krankheit und bei Erkältung ersetzt eine Frage mit drei Kacheln die Knöpfe der Regel (coIllUi, 48k) */
  let illQ = ''; try { illQ = coIllUi(pk, r); } catch (e) { elog(e); }
  if (illQ) btns = [];
  if (r.hs) try { coHrSeen(r.hs); } catch (e) { elog(e); } /* F50: auch wenn der Fahrt-Satz an R4b oder eine automatische Entlastung angehängt ist */
  const p = (t, st) => t ? `<p class="mt-2 text-sm" style="${st || ''}">${esc(t)}</p>` : '';
  /* F59 (FA-21): Gibt es eine noch nicht bewertete Auswertung von heute oder gestern, steht im Spruch-Platz nur ein Verweis darauf, ohne KI-Aufruf */
  let dfV = ''; try { dfV = dfxVerweis(pk, r); } catch (e) { elog(e); }
  if (dfV) dfxVerweisMerk();
  if (!dfV && !dfxSpruchAus()) { try { coKiStart(coMemo); } catch (e) { elog(e); } } /* F59 (FA-21 neu, Nutzerentscheid Budget): an einem Tag mit Auswertung kein KI-Tagesspruch */ /* 18c: KI-Spruch im Hintergrund holen, die Karte zeigt bis dahin 18b */
  /* F51 (D2): Nennt der Kernsatz die automatische Anpassung von heute schon („Plan angepasst: heute …“), steht sie nicht noch
     einmal als Kasten darüber: Grund, „Rückgängig“ und „Warum?“ folgen als Kachelgruppe unter dem Kernsatz (aeKarte, 48i) */
  let aeH = null; try { aeH = r.auto && !rep.calm && rep.kern ? aeHeute() : null; } catch (e) { elog(e); }
  const aeK = rep.calm ? '' : aeBox(1, aeH ? aeH.k : null); /* F50: steht „Plan angepasst“ mit „Warum?“ in der Karte, entfällt die Puls-Erklärung (Pflichtsatz bleibt) */
  let aeT = ''; try { aeT = aeH ? aeKarte(aeH) : ''; } catch (e) { elog(e); }
  /* F51: oben der Kernsatz, darunter immer sichtbar Sicherheitssätze und Knöpfe, der bisherige Bericht unter „Mehr“ (4.1, 4.2).
     Am Tag einer hochgeladenen Fahrt ersetzt die Rückmeldung (Urteil, Folge für morgen) die Nachricht, außer bei R0, R1, R2
     und dem Puls-Hinweis: dort steht sie sachlich darunter (1.6). */
  let fr = null; try { fr = coFahrtRm(pk, r); } catch (e) { elog(e); }
  const ers = !!(fr && fr.ersetzt), kern = ers ? fr.kern : rep.kern || '';
  /* F51 (3.1): Regel und Kennung des Kernsatzes von heute im Gedächtnis festhalten (lokal, nie im KI-Paket oder in einer Push-Nachricht) */
  coGedMerk(r, ers && fr.key ? 'F:' + fr.key.u + ':' + (fr.key.v || 0) : rep.kernId || '');
  const sicher = (rep.sicher || []).filter(s => s && !kern.includes(s)).map(s => p(s)).join('');
  const frZ = !fr ? '' : ers ? p(fr.folge) : p([fr.kern, fr.folge].filter(Boolean).join(' '));
  const mehrCalm = ['R0g', 'R1', 'R2'].includes(r.id) || (r.id === 'R0k' && r.k >= 1);
  /* Sätze, die schon im Kernsatz stehen, nicht unter „Mehr“ wiederholen (z. B. „Heute lieber ruhiger.“ beim Puls-Hinweis) */
  const oK = t => coMehrOhne(t, kern), mE = oK(rep.mehrE != null ? rep.mehrE : rep.einheit);
  /* D6: Die Erklärung zum Puls-Hinweis steht unter „Mehr“ (ein Aufklapper je Karte), der Pflichtsatz bleibt sichtbar */
  const hrE = r.hs && kern && !(aeK + aeT).includes('aeWhy') ? coHrErkl(L) : '';
  const mehr = (rep.calm ? (mehrCalm ? p(rep.insight) + p(oK(rep.mehrE)) : '') : ers ? p(rep.insight) : p(rep.insight) + p(mE) + p(dfV || rep.spruch, 'font-style:italic;color:var(--mute)')) + hrE;
  const kernH = kern ? `<p class="cokern mt-2 font-semibold" id="fx-cokern" aria-live="polite">${esc(kern)}</p>` : p(rep.insight) + p(rep.einheit);
  const zus = r.hs ? coHrInfo(!!kern || (aeK + aeT).includes('aeWhy')) : ''; coW5HrKarte = !!zus; /* F54 C4: Pflichtsatz nicht doppelt */
  const knH = aeT && !ers ? aeT : illQ && !ers ? illQ : btns.length && !ers ? coKa(btns.map(q => coBtn(q.kn, q.main, r))) : '';
  /* Teil 5, 5.7: nach „Noch krank“ steht, was geändert ist, und der Weg zurück */
  let illK = ''; try { illK = coIllKrUi(pk, r); } catch (e) { elog(e); }
  /* Bildstand-Korrektur 3: eine positive Zeile unter dem Kernsatz (Antwort auf „Bin bereit“ oder Positives des Tages, coPosUi) */
  let posH = ''; try { posH = kern ? coPosUi(pk, r, fr) : ''; } catch (e) { elog(e); }
  /* je Karte höchstens eine Kachelgruppe: mit eigenen Knöpfen (Regel, Frage, „Plan angepasst“) entfällt die Zeile der Antworten */
  const eigen = !!knH || !!aeT || aeK.includes('<button');
  /* Zusatzfahrt bei noch offener Einheit (fr.offen): Die Antworten bleiben, darunter der Weg zur Fahrt-Bewertung */
  let awH = ''; try { awH = fr && !fr.offen ? coFahrtUi(pk, r, fr, eigen) : illQ ? '' : coAwUi(pk, r, null, eigen, !/\?\s*$/.test(kern) && (r.id !== 'R5a' || !!posH)) + (fr ? coFahrtUi(pk, r, fr, true) : ''); } catch (e) { elog(e); }
  return `<section class="panel cocard p-4" id="fx-cocard" style="--cokn:${illQ && !ers ? 3 : coKaCols(coKaL)}"><div class="flex items-center gap-2"><span aria-hidden="true" style="color:var(--coach);display:flex">${svgI(CO_IC, 22)}</span><p class="min-w-0 flex-1 font-semibold">Dein Coach</p></div>${aeK}
    <div data-noi18n lang="${esc(L)}">${kernH}${posH}${ers ? frZ : ''}${ers ? '' : sicher}${ers ? '' : frZ}</div>
    ${illK}${knH}${aeT && ers ? aeT : ''}${zus}${awH}${kern ? coMehrUi(mehr, L) : ''}${coFitAnkBox()}${coMsg ? `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">${esc(coMsg)}</p>` : ''}${rep.calm ? '' : coFsKarte()}${coWuKarte()}</section>`;
}
/* Teile eines Textes weglassen, die wörtlich im Kernsatz stehen (ganze Sätze ab 12 Zeichen) */
function coMehrOhne(txt, kern){
  try { const P = String(txt || '').match(/[^.!?]+(?:[.!?]+[“”"’]?|$)\s*/g) || []; if (!kern) return String(txt || '');
    return P.filter(q => { const t = q.trim(); return !(t.length >= 12 && kern.includes(t)); }).join('').trim(); } catch (e) { elog(e); return String(txt || ''); }
}
/* ---------- Einstellungen ---------- */
function coSet(k, v){
  S.coach = S.coach || {};
  if (k === 'on') { S.coach.on = !!v; if (!v) delete S.coach.fitOk; /* F43: Coach aus widerruft die Zustimmung (ohne fitNo) */ if (!v && S.coach.push && S.coach.push.on) { try { copuAb(true); } catch (e) { elog(e); } } } /* 18d: Coach aus → Push-Eintrag sofort löschen */
  else if (k === 'name') S.coach.name = String(v || '').replace(/[^\p{L}\p{M} .’'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 30);
  else if (k === 'ton' && CO_TON.includes(v)) S.coach.ton = v;
  else if (k === 'auto') S.coach.auto = !!v; /* F42: kleine Entlastungen automatisch, Standard an */
  if (k === 'on' && v && !S.coach.ton) S.coach.ton = 'kumpel';
  save(); render();
}
function coSetRow(){ const c = S.coach || {}; return iaRow('set-coach', 'coach', 'Persönlicher Coach', coOn() ? `An · ${CO_TONL[CO_TON.includes(c.ton) ? c.ton : 'kumpel'][0]}` : 'Aus'); }
function coSetPage(){
  const c = S.coach || {}, on = coOn(), ton = CO_TON.includes(c.ton) ? c.ton : 'kumpel';
  return `<section class="panel p-4" id="fx-coach">${infoK('Was macht der Coach?', 'Der Coach schreibt dir jeden Tag auf Heute, was sich bei dir tut und was heute ansteht. Spricht etwas gegen die Einheit, schlägt er eine Änderung vor. Kleine Entlastungen übernimmt die App selbst, mit Hinweis und „Rückgängig“. Alles andere ändert sie nur, wenn du auf den Knopf tippst.')}
    <label class="mt-3 flex items-center gap-3 font-semibold" style="min-height:44px"><input id="coOn" type="checkbox" style="width:22px;height:22px" ${on ? 'checked' : ''} onchange="coSet('on', this.checked)"> Coach auf Heute zeigen</label>
    ${on ? `<label class="mt-2 flex items-center gap-3 font-semibold" style="min-height:44px"><input id="coAuto" type="checkbox" style="width:22px;height:22px" ${aeOn() ? 'checked' : ''} onchange="coSet('auto', this.checked)"> Kleine Anpassungen automatisch</label>
    <p class="mt-1 text-xs" style="color:var(--mute)">Z. B. locker statt hart bei auffälligem Ruhepuls und Schlaf. Rückgängig bis Tagesende. Mehr oder härter nur als Vorschlag.</p>` : ''}
    <div class="mt-3">${field('Vorname (optional)', `<input id="coName" class="inp" maxlength="30" autocomplete="given-name" value="${esc(c.name || '')}" placeholder="z. B. Alex" onchange="coSet('name', this.value)">`)}</div>
    <p class="mt-4 text-sm font-semibold">Ton</p><div class="mt-2 grid gap-2">${CO_TON.map(k => `<button class="feelo${esc(ton === k ? ' on' : '')}" style="min-height:44px" aria-pressed="${ton === k}" onclick="coSet('ton', '${ja(k)}')"><b>${CO_TONL[k][0]}</b><span>${CO_TONL[k][1]}</span></button>`).join('')}</div>
    ${dfxKzUi()}
    <p class="mt-3 text-xs" style="color:var(--mute)">Der Coach rechnet auf deinem Gerät. Daten gehen nur mit Pro-Code oder Morgen-Benachrichtigung raus.</p></section>${coTeamSec()}${copuSec()}`;
}
SET_PAGES['set-coach'] = () => coSetPage();
SET_T['set-coach'] = '<span class="co-tt">Persön&shy;licher Coach</span>'; /* bricht bei 320 pt sauber um */
IA_PAR['set-coach'] = 'settings';
IA_ICO.coach = CO_IC;
DYK_AT.coach = ['set-coach', 'fx-coach', '#coOn'];
