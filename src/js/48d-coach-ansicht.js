/* ---------- F39 (18b): Persönlicher Coach, Teil 4: Karte auf Heute und Einstellungen ----------
   Standardmäßig an (aus nur bei S.coach.on === false, also nach bewusstem Ausschalten). Der Bericht entsteht bei jedem
   Aufbau der Startseite neu (V-5); „Neu formulieren“ gibt es nicht mehr (Entscheidung des Nutzers, 29.11.2026). Höchstens ein Vorschlag pro
   Tag, nur per Knopf, mit Schnappschuss und „Rückgängig“ (coTake). Verlauf: höchstens 7 Kurzformen zu je 120 Zeichen.
   Speicher S.coach = {on, auto (F42, kleine Entlastungen automatisch, Standard an), name, ton, hist, lv (letzte Variante je Tabelle), alt (Neu formulieren), act (Knopf heute),
   inj {last, ok}, r01 (letzter Tag im ruhigen Modus wegen R0/R1), r10w, fitOk/fitNo (F43, Zustimmung zum Fitness-Steckbrief, 48f),
   F50: well, wellVor, wellFit, fit, fitNoP, fitPlus, hr (48j), F51: fitArt ('bereit' | 'erholt', 48j), pos {d, a, l, w} (Positives des Tages, 48k),
   ged [{d, r, k, a}] (Gedächtnis der letzten 14 Tage: Regel, Kennung des Kernsatzes, Antworten; 48k), lustH {a, b} (Tag des letzten
   Hinweises bei gehäuftem „Keine Lust“, 48k)}. Kein Server, keine Daten nach außen: hist geht als Kurzform in das KI-Paket,
   ged und lustH nie (auch nicht in eine Push-Nachricht oder die Statistik).
   F87: bef {d, k, l} (Befunde des Tages und Stand der letzten Anzeige, 48s) bleibt ebenfalls im Gerät: nie im KI-Paket, in hist oder einer Push-Nachricht.
   F60: min (Karte auf Heute minimiert: 1, offen: 0; als Zahl, weil secClean „min“ nur als Zahl durchlässt) und minAuf (Kennungen der Fälle, bei denen sich die Karte schon einmal von selbst
   geöffnet hat, höchstens CO_MIN_N) stehen ebenfalls in S.coach und damit in der Sicherung; ältere Stände ohne die Felder laden offen. */
const CO_TONL = {kumpel:['Kumpel mit trockenem Humor', 'Locker, mit einem Augenzwinkern'], antreiber:['Klare Ansage', 'Direkt und fordernd, nie bei Krankheit oder Schmerzen'], sachlich:['Sachlicher Trainer', 'Kurz und nüchtern, mit Begründung']};
const CO_IC = '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>';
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
/* F61: zw = 1, wenn die Karte auf „Heute“ ausgeblendet ist: dann nur an Tagen mit Sicherheitsregel eine schmale Zeile oben (coMinZeile mit zw),
   ohne KI-Spruch und ohne „Fälle“ (die Karte öffnet sich nicht von selbst) */
/* Kernsatz als HTML: „45 Minuten“ bleibt zusammen in einer Zeile. Ohne Umbruch statt geschütztem Leerzeichen, so bleibt der Text beim Kopieren und Vorlesen gleich */
const coKernH = t => esc(t).replace(/\d+ (?:Minuten|Min\.|minutes|min)(?![a-zäöü])/g, m => `<span style="white-space:nowrap">${m}</span>`);
function coCard(zw){
  if (!coOn() || !coMemo || !coMemo.r) return '';
  const {pk, r, rep} = coMemo; if (!rep) return '';
  try { coCommit(pk, r, rep); } catch (e) { elog(e); }
  const today = iso(0), c = S.coach || {}, done = pk._i.act && !/^R0/.test(r.id), L = pk.sprache;
  /* F60: Auswertung der letzten Fahrt (48o) als Teil der Karte (Inhalt weiter unten, dfxTeil) */
  let dfDa = false; try { dfDa = !!dfxAkt(); } catch (e) { elog(e); }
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
  /* F59 (FA-21): Gibt es eine noch nicht bewertete Auswertung von heute oder gestern, kein KI-Tagesspruch (F60: ohne Verweis im Spruch-Platz) */
  let dfT = false; try { dfT = dfxSpruchTag(pk, r); } catch (e) { elog(e); }
  if (dfT) dfxVerweisMerk();
  if (!zw && !dfT && !dfxSpruchAus()) { try { coKiStart(coMemo); } catch (e) { elog(e); } } /* F59 (FA-21 neu, Nutzerentscheid Budget): an einem Tag mit Auswertung kein KI-Tagesspruch */ /* 18c: KI-Spruch im Hintergrund holen, die Karte zeigt bis dahin 18b */
  /* F51 (D2): Nennt der Kernsatz die automatische Anpassung von heute schon („Plan angepasst: heute …“), steht sie nicht noch
     einmal als Kasten darüber: Grund, „Rückgängig“ und „Warum?“ folgen als Kachelgruppe unter dem Kernsatz (aeKarte, 48i) */
  let aeH = null; try { aeH = r.auto && !rep.calm && rep.kern ? aeHeute() : null; } catch (e) { elog(e); }
  const aeK = rep.calm ? '' : aeBox(1, aeH ? aeH.k : null); /* F50: steht „Plan angepasst“ mit „Warum?“ in der Karte, entfällt die Puls-Erklärung (Pflichtsatz bleibt) */
  let aeT = ''; try { aeT = aeH ? aeKarte(aeH) : ''; } catch (e) { elog(e); }
  /* F51: oben der Kernsatz, darunter immer sichtbar Sicherheitssätze und Knöpfe, der bisherige Bericht unter „Mehr“ (4.1, 4.2).
     Am Tag einer hochgeladenen Fahrt ersetzt die Rückmeldung (Urteil, Folge für morgen) die Nachricht, außer bei R0, R1, R2
     und dem Puls-Hinweis: dort steht sie sachlich darunter (1.6). */
  let fr = null; try { fr = coFahrtRm(pk, r); } catch (e) { elog(e); }
  /* F60: Steht die Auswertung in der Karte, ersetzt sie die Rückmeldung (Satz, Folge, „Wie war’s?“, „Zur Fahrt-Bewertung“); coFahrtRm
     läuft trotzdem (Schlüssel e.rm für das Logbuch). Die Sicherheitssätze der Regel bleiben. */
  const fr0 = fr; if (dfDa) fr = null;
  /* je Karte eine Kachelgruppe: Hat die Regel eigene Knöpfe (Vorschlag, Frage, „Plan angepasst“), wartet ein Vorschlag der Auswertung,
     bis dort entschieden ist. Die Kacheln der Auswertung haben eigene Spalten (coKaL bleibt unberührt). */
  let dfH = ''; { const kl = coKaL; coKaL = []; try { dfH = dfDa ? dfxTeil({warte:!!aeT || !!illQ || btns.length > 0}) : ''; } catch (e) { elog(e); } coKaL = kl; }
  const dfI = dfH ? dfxLz || {} : {};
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
  const mI = rep.mehrI != null ? rep.mehrI : rep.insight; /* F87: ohne Trend- und Formsatz */
  const mehr = (rep.calm ? (mehrCalm ? p(mI) + p(oK(rep.mehrE)) : '') : ers ? p(mI) : p(mI) + p(mE) + p(dfI.spr ? '' : rep.spruch, 'font-style:italic;color:var(--mute)')) + hrE; /* F60: mit Schlusssatz der Auswertung kein zweiter Spruch */
  /* Korrekturrunde 1: Mit Auswertung entfällt die Begrüßung „Heute …, Wie geht es dir?“ (R5a), damit die Einheit des Tages im ersten Bildschirm beginnt */
  const grussAus = !!dfH && !dfI.zu && r.id === 'R5a'; /* steht die Auswertung unter „Mehr“, bleibt die Begrüßung */
  let kernH = grussAus ? '' : kern ? `<p class="cokern mt-2 font-semibold" id="fx-cokern" aria-live="polite">${coKernH(kern)}</p>` : p(mI) + p(rep.einheit);
  const zus = r.hs ? coHrInfo(!!kern || (aeK + aeT).includes('aeWhy')) : ''; coW5HrKarte = !!zus; /* F54 C4: Pflichtsatz nicht doppelt */
  const knH = aeT && !ers ? aeT : illQ && !ers ? illQ : btns.length && !ers ? coKa(btns.map(q => coBtn(q.kn, q.main, r))) : '';
  /* Teil 5, 5.7: nach „Noch krank“ steht, was geändert ist, und der Weg zurück */
  let illK = ''; try { illK = coIllKrUi(pk, r); } catch (e) { elog(e); }
  /* je Karte höchstens eine Kachelgruppe: mit eigenen Knöpfen (Regel, Frage, „Plan angepasst“) entfällt die Zeile der Antworten */
  const eigen = !!knH || !!aeT || aeK.includes('<button') || !!dfI.ka; /* F60: auch Vorschlag oder Frage der Auswertung */
  /* F60: Minimieren. Einmal je Fall öffnet sich die Karte von selbst (Vorschlag, automatische Anpassung, Zustimmungsfrage, R0/R1, Puls-Hinweis) */
  const sich = /^R0/.test(r.id) || r.id === 'R1' || r.id === 'VL4' || !!r.hs; /* VL4: erste Fahrt nach Krankheit besser locker */
  let fall = []; try { fall = [dfI.vor ? 'dv:' + dfI.d + ':' + dfI.vor : '', dfI.frag ? 'df:frag' : '', r.kn && CO_PLAN.includes(r.kn) && !done && btns.length ? 'rv:' + today + ':' + r.id + ':' + r.kn : '',
    ...(S.ae ? aeSt().L.filter(aeLive).map(e => 'ae:' + e.k) : []), aeAskNow() ? 'ae:ask:' + today : '', sich ? 'r:' + today + ':' + r.id + (r.hs && r.hs.id ? ':' + r.hs.id : '') : '']; } catch (e) { elog(e); }
  const vorW = !!dfI.vor || fall.some(k => /^rv:/.test(k));
  /* F61 (Fachentscheid A): ausgeblendet erscheint die Karte nur bei Krankheit, Erkältung, Schmerzen (R0), erster Fahrt nach Krankheit (VL4), Gewitter (R3),
     Puls-Hinweis oder eigenen Sicherheitssätzen: Kernsatz, Sicherheitssätze, Pflichtsatz zum Puls, bei Schmerzen der Knopf „Heute Ruhetag“ */
  if (zw) { if (!(/^R0/.test(r.id) || r.id === 'VL4' || r.id === 'R3' || !!r.hs || !!sicher)) return '';
    /* R0k, R0e: die Frage nach der Krankheit (coIllUi) bzw. „Heute geht es wieder“ wie in der Karte (kn3), damit man sich auch ohne sichtbaren Coach gesund melden kann */
    return coMinZeile('', `<div class="pb-4"><div data-noi18n lang="${esc(L)}">${p(kern)}${sicher}</div>${zus}${r.id === 'R0v' ? knH : /^R0[ke]$/.test(r.id) ? illQ || (r.kn3 ? coKa([coBtn(r.kn3, true, r)]) : '') : ''}</div>`, illQ && /^R0[ke]$/.test(r.id) ? 3 : 1); }
  coMinFall(fall);
  /* minimiert: eine Zeile; Sicherheitssätze (R0/R1, Pflichtsatz beim Puls-Hinweis, Sicherheitssätze der Regel) bleiben darunter sichtbar */
  if (coMinAn()) return coMinZeile(vorW ? 'vor' : dfI.neu ? 'neu' : '', (sich || sicher) ? `<div class="pb-3"><div data-noi18n lang="${esc(L)}">${sich ? p(kern) : ''}${sicher}</div>${r.hs ? zus : ''}</div>` : '');
  /* F87: Befunde oder Tipp des Tages (48s), nur in der offenen Karte gewählt und gemerkt. Sie stehen über der Frage „Wie fühlst du dich?“ (cbFr:
     Frage im letzten Satz des Kernsatzes), damit Frage und Antwort-Kacheln zusammenbleiben. Steht ein Befund da, entfällt die positive Zeile (coPosUi). */
  let cbW = null, cbH = ''; try { cbW = cbfWahl({pk, r}); cbH = cbfHtml(cbW); if (cbH) cbfMerk(cbW); } catch (e) { elog(e); cbW = null; cbH = ''; }
  const cbSz = cbH && kern && !grussAus && !knH && !aeT ? coKiSz(kern) : [], cbFr = /\?\s*$/.test(kern) ? cbSz.length > 0 : cbSz.length > 1 && r.id === 'R5a';
  /* Bildstand-Korrektur 3: eine positive Zeile unter dem Kernsatz (Antwort auf „Bin bereit“ oder Positives des Tages, coPosUi) */
  let posH = ''; try { posH = kern && !(cbW && cbW.L.length) ? coPosUi(pk, r, fr || (dfH ? fr0 || {} : null)) : ''; } catch (e) { elog(e); }
  /* Zusatzfahrt bei noch offener Einheit (fr.offen): Die Antworten bleiben, darunter der Weg zur Fahrt-Bewertung */
  let awH = ''; try { awH = fr && !fr.offen ? coFahrtUi(pk, r, fr, eigen) : illQ ? '' : coAwUi(pk, r, null, eigen, (grussAus || (!cbFr && !/\?\s*$/.test(kern) && (r.id !== 'R5a' || !!posH))) && (cbH && (grussAus || cbW.L.length) ? 2 : true)) + (fr ? coFahrtUi(pk, r, fr, true) : ''); } catch (e) { elog(e); }
  /* F63 (AU-13 bis AU-16): höchstens eine Auffälligkeit (nur in der offenen Karte). Ruhepuls und Notiz: ein kurzer Satz über der Frage
     „Wie geht es dir?“, die Gründe unter „Mehr“; verpasst und FTP: unter den Antworten, mit offenem Planvorschlag ohne Knopf */
  const kFrage = !!kern && !grussAus && /\?\s*$/.test(kern), awFrage = /id="fx-coawz"/.test(awH);
  let au = {vor:'', nach:'', mehr:''}; try { au = coDaAuTeile(pk, r, !vorW && !eigen, kFrage || awFrage); } catch (e) { elog(e); }
  if (au.vor && !cbH) { const sz = kFrage ? coKiSz(kern) : []; /* die Frage (letzter Satz) bleibt unter dem Satz der Auffälligkeit */
    kernH = sz.length > 1 ? `<p class="cokern mt-2 font-semibold" id="fx-cokern" aria-live="polite">${coKernH(sz.slice(0, -1).join(' '))}</p></div>${au.vor}<div data-noi18n lang="${esc(L)}"><p class="cokern mt-2 font-semibold">${esc(sz[sz.length - 1])}</p>`
      : kFrage ? `</div>${au.vor}<div data-noi18n lang="${esc(L)}">${kernH}` : `${kernH}</div>${au.vor}<div data-noi18n lang="${esc(L)}">`; }
  /* F87: mit Befund oder Tipp zuerst Kernsatz, Sicherheitssätze, Hinweise und Knöpfe der Regel, dann die Befunde, zuletzt die Frage vor den Antworten */
  const cbK = cbFr && cbSz.length < 2 ? '' : cbFr ? `<p class="cokern mt-2 font-semibold" id="fx-cokern" aria-live="polite">${coKernH(cbSz.slice(0, -1).join(' '))}</p>` : kernH;
  const cbOben = !cbH ? '' : `<div data-noi18n lang="${esc(L)}">${cbK}${ers ? frZ : sicher + frZ}</div>${illK}${knH}${aeT && ers ? aeT : ''}${zus}${au.vor}${posH ? `<div data-noi18n lang="${esc(L)}">${posH}</div>` : ''}`;
  const cbUnten = cbFr ? `<div data-noi18n lang="${esc(L)}"><p class="cokern mt-2 font-semibold" id="fx-cofrage">${esc(cbSz[cbSz.length - 1])}</p></div>` : '';
  const auH = au.nach, auMehr = au.mehr || '';
  const dfIn = dfH && !dfI.zu ? dfH : '', dfMehr = dfH ? (dfI.zu ? dfH : dfI.mehr || '') : '';
  /* Korrekturrunde 1: Mit Auswertung steht „Frag den Coach“ unter „Mehr“, solange das Feld zu ist und kein „Rückgängig“ daran hängt */
  const wuH = coWuKarte(); let wuMehr = false; try { wuMehr = !!dfH && !!wuH && !(coWuSt && coWuSt.open) && !/id="fx-copuu"/.test(wuH); } catch (e) { elog(e); }
  /* F65 (Design 1): Mit Spracheingabe bleibt das ganze Feld außerhalb von „Mehr“, wie an Tagen ohne Auswertung: Welle mittig, Tastatur rechts, ohne Schriftzug (Wunsch) */
  if (wuMehr) { try { if (/id="si-heute"/.test(wuH)) wuMehr = false; } catch (e) { elog(e); } }
  return `<section class="panel cocard p-4" id="fx-cocard" style="--cokn:${illQ && !ers ? 3 : coKaCols(coKaL)}">${coMinKopf()}${aeK}
    ${cbH ? cbOben + cbH + cbUnten : `<div data-noi18n lang="${esc(L)}">${kernH}${posH}${ers ? frZ : ''}${ers ? '' : sicher}${ers ? '' : frZ}</div>
    ${illK}${knH}${aeT && ers ? aeT : ''}${zus}`}${awH}${dfIn}${auH}${kern || dfMehr || wuMehr || auMehr ? coMehrUi((kern ? mehr : '') + auMehr, L, dfMehr, wuMehr ? wuH : '') : ''}${coFitAnkBox()}${coMsg ? `<p class="mt-2 text-sm" role="status" style="color:var(--coWarn)">${esc(coMsg)}</p>` : ''}${rep.calm ? '' : coFsKarte()}${wuMehr ? '' : wuH}</section>`;
}
/* Teile eines Textes weglassen, die wörtlich im Kernsatz stehen (ganze Sätze ab 12 Zeichen) */
function coMehrOhne(txt, kern){
  try { const P = String(txt || '').match(/[^.!?]+(?:[.!?]+[“”"’]?|$)\s*/g) || []; if (!kern) return String(txt || '');
    return P.filter(q => { const t = q.trim(); return !(t.length >= 12 && kern.includes(t)); }).join('').trim(); } catch (e) { elog(e); return String(txt || ''); }
}
/* ---------- F60: Coach-Karte auf Heute minimieren ----------
   S.coach.min = 1: Karte auf eine Zeile verkleinert (0 oder fehlt: offen) (Titel plus Kurzhinweis bei Neuem, die ganze Zeile öffnet sie). S.coach.minAuf: Kennungen
   der Fälle, bei denen die Karte schon einmal offen war oder sich von selbst geöffnet hat (je Fall einmal, nicht bei jedem Aufbau). */
const CO_MIN_N = 30;
const CO_CHEV_AUF = '<path d="M6 15l6-6 6 6"/>', CO_CHEV_ZU = '<path d="M6 9l6 6 6-6"/>';
function coMinSt(){
  S.coach = S.coach || {}; const c = S.coach;
  if ('min' in c && c.min !== 0 && c.min !== 1) delete c.min;
  if ('minAuf' in c) { if (!Array.isArray(c.minAuf)) delete c.minAuf; else c.minAuf = c.minAuf.filter(k => typeof k === 'string' && k && k.length <= 120).slice(-CO_MIN_N); }
  return c;
}
const coMinAn = () => { try { return !!(S.coach && S.coach.min === 1); } catch (e) { elog(e); return false; } };
function coMinSet(v){
  const c = coMinSt(); c.min = v ? 1 : 0; save(); render();
  try { setTimeout(() => { try { const b = document.getElementById('fx-comin'); if (b) b.focus({preventScroll:true}); } catch (e) { elog(e); } }, 0); } catch (e) { elog(e); }
}
/* Fälle von heute: neue Kennung → Karte öffnet sich (einmal), alle Kennungen werden gemerkt */
function coMinFall(K){
  try {
    const c = coMinSt(); K = (K || []).filter(Boolean); if (!K.length) return; const A = c.minAuf || [], neu = K.filter(k => !A.includes(k)); if (!neu.length) return;
    c.minAuf = [...A, ...neu].slice(-CO_MIN_N); if (c.min === 1) c.min = 0;
    setTimeout(() => { try { save(); } catch (e) { elog(e); } }, 0);
  } catch (e) { elog(e); }
}
/* Kopfzeile der offenen Karte mit Knopf „Minimieren“ (44 pt, aria-expanded, Chevron) */
function coMinKopf(){
  return `<div class="flex items-center gap-2" style="margin:-10px -8px -10px 0"><p class="flex min-w-0 flex-1 items-center"><span class="co-name co-name-g">Coach Caden</span></p><button id="fx-comin" aria-expanded="true" aria-label="Coach minimieren" title="Coach minimieren" onclick="coMinSet(true)" style="min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;background:none;border:0;padding:0;color:var(--mute)"><span aria-hidden="true" style="display:flex">${svgI(CO_CHEV_AUF, 20)}</span></button></div>`;
}
/* F73: Schriftzug „Coach Caden“ (Großbuchstaben nur per CSS) mit Zusatz; der Zusatz rutscht als Ganzes in die zweite Zeile, sein Punkt ist dort abgeschnitten (.co-zeile) */
function coNameZeile(t){ return `<span class="co-zeile min-w-0 flex-1 text-sm"><span class="co-zeile-i"><span class="co-name">Coach Caden</span>${t ? ` <span class="co-zusatz"><span class="co-punkt" data-noi18n aria-hidden="true">·</span> <span>${t}</span></span>` : ''}</span></span>`; }
/* minimierte Karte: eine Zeile (die ganze Zeile öffnet sie); h: 'neu' | 'vor' | ''; unten: Sicherheitssätze, die nie verborgen sind */
function coMinZeile(h, unten, zw){
  const t = h === 'vor' ? 'Vorschlag wartet' : h === 'neu' ? 'Fahrt ausgewertet' : '';
  /* F61: Coach auf „Heute“ ausgeblendet (zw: 1, bzw. 3 mit der Krankheitsfrage in drei Spalten wie in der Karte): Kopfzeile ohne Aufklappen (es gibt keine Karte dahinter), eigene Kennung */
  if (zw) return `<section class="panel cocard px-4" id="fx-cohs" style="--cokn:${zw === 3 ? 3 : coKaCols(coKaL)}"><div class="flex w-full items-center gap-2" style="min-height:52px">${coNameZeile('Wichtiger Hinweis')}</div>${unten || ''}</section>`;
  return `<section class="panel cocard px-4" id="fx-cocard"><button id="fx-comin" class="flex w-full items-center gap-2 text-left" style="min-height:52px;background:none;border:0;padding:0;color:inherit" aria-expanded="false" onclick="coMinSet(false)">${coNameZeile(t)}<span aria-hidden="true" style="display:flex;color:var(--mute)">${svgI(CO_CHEV_ZU, 20)}</span></button>${unten || ''}</section>`;
}
/* Hinweis „Wusstest du schon?“: zum Knopf „Minimieren“ der Coach-Karte */
function dykCoMin(){ navGo(null); dykFocus('fx-cocard', ['#fx-comin']); }
DYK_FN.dykCoMin = () => dykCoMin();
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
function coSetRow(){ const c = S.coach || {}; return iaRow('set-coach', 'coach', 'Coach Caden', coOn() ? `An · ${CO_TONL[CO_TON.includes(c.ton) ? c.ton : 'kumpel'][0]}` : 'Aus'); }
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
SET_T['set-coach'] = 'Coach Caden';
IA_PAR['set-coach'] = 'settings';
IA_ICO.coach = CO_IC;
DYK_AT.coach = ['set-coach', 'fx-coach', '#coOn']; DYK_AT.coname = ['set-coach', 'fx-coach', '#coName']; /* F73 */
