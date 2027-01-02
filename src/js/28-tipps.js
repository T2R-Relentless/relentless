/* ---------- „Wusstest du schon?“: täglich ein Tipp zu einer Funktion der App ----------
   Pro Tag ein neuer Tipp (zuerst die noch nicht gesehenen), passend zum Plan: Tipps zu Funktionen, die schon genutzt werden,
   fallen weg. „Weiter“ zeigt den nächsten, ✕ blendet ihn bis morgen aus. In Einstellungen → Sprache und Darstellung abschaltbar. */
const DYK_KEY = 'relentless.dyk';
const dykGet = () => { try { return JSON.parse(localStorage.getItem(DYK_KEY) || '{}') || {}; } catch (e) { elog(e); return {}; } };
const dykPut = o => { try { localStorage.setItem(DYK_KEY, JSON.stringify({...dykGet(), ...o})); } catch (e) { elog(e); } };
const dykWeb = () => { try { return /^https?:$/.test(location.protocol) && !(window.claude && window.claude.use); } catch (e) { elog(e); return false; } };
const dykAlone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { elog(e); return false; } };
/* [id, Text, Knopf, Aktion, Bedingung] */
const DYK = [
  ['up', 'Lade nach jeder Einheit deine Fahrt hoch (FIT, GPX oder TCX). Die App ordnet sie dem Tag zu, gibt Punkte, lobt, was gut lief, und sagt, was du beim nächsten Mal besser machen kannst.', 'Fahrt hochladen', "goPg('rides')", () => !Object.keys((S.p && S.p.exe) || {}).length],
  /* Neue Funktionen (Versionen 172 bis 188) */
  ['wkprof', 'Jede Rad-Einheit zeigt ihren Ablauf als Grafik: Blöcke nach Dauer und Intensität, Farben nach Zone. Tippe oder wische über die Grafik, dann siehst du Dauer, Watt und Trittfrequenz jedes Abschnitts.', 'Grafik ansehen', "dykProf()", () => !!S.p],
  ['vo2', 'Unter Fortschritt → VO2max schätzt die App deine maximale Sauerstoffaufnahme aus einem Rampentest, einem 5-Minuten-Test, einem Laborwert oder deiner Garmin-Uhr, mit Spanne, Quelle und Verlauf.', 'VO2max ansehen', "dykVo2()", () => true],
  ['mmprof', 'Unter Fortschritt → Leistungsprofil siehst du deine Bestwerte von 15 Sekunden bis 60 Minuten als Netz und als Kurve, dazu deinen Fahrertyp, deine Stärken mit Trainingshinweisen und eine FTP-Schätzung.', 'Leistungsprofil ansehen', "dykMm()", () => true],
  ['tpshort', 'Zwei A-Rennen innerhalb von drei Wochen? Unter Fortschritt → Formkurve zeigt die App, wie viel Fitness das doppelte Tapering kostet, und bietet an, den Plan anzupassen.', 'Vorschlag ansehen', "dykTp()", () => { try { return !!tpShortEv(S.p); } catch (e) { return false; } }],
  ['route', 'Im Logbuch hat jede Fahrt mit GPS ein Höhenprofil mit Steigungen, den längsten Anstieg und die Streckenlinie. Das wird im Gerät berechnet. Nur die Kartenbilder kommen von OpenStreetMap.', 'Höhenprofil ansehen', "dykTrack()", () => true],
  ['logbook', 'Im Logbuch stehen alle deine Fahrten und Übungseinheiten mit Bewertung an einem Ort. Die Verlaufsgrafik darüber zeigt Kilometer, Zeit und Höhenmeter je Woche und Monat.', 'Logbuch öffnen', "navGo('logbook')", () => true],
  ['commute', 'Fährst du an einem Trainingstag doch mit dem Rad zur Arbeit? Tippe in der Woche in der Zeile „Pendeln“ auf den Tag, ein zweiter Tipp schaltet es wieder aus. Die Einheit wird auf Hin- und Rückweg verteilt, die Intervalle liegen auf dem Hinweg.', 'Zum Pendeln', "wpDyk('com')", () => hasStarted(S.p) && isComm(S.p)],
  ['move', 'Passt eine Einheit an einem anderen Tag besser? Halte sie in der Woche gedrückt und zieh sie auf den anderen Tag, oder tippe in den Details auf „Verschieben“. Die App achtet darauf, dass harte Einheiten nicht direkt hintereinander liegen.', 'Woche ansehen', "wtDykAkt('mvAskGo')", () => hasStarted(S.p)],
  ['variant', 'Lust auf Abwechslung? Mit „Andere Variante“ tauschst du eine Einheit gegen eine gleichwertige mit demselben Trainingsreiz, auch in kommenden Wochen.', 'Woche ansehen', "wtDykAkt('vaOpen')", () => true],
  ['seasonchk', 'Der Plan-Check bewertet deine ganze Saison: Jedes Event bekommt eine Ampel, und bei jeder Maßnahme siehst du, wie viele Minuten sie dir bei welchem Rennen bringt.', 'Plan-Check öffnen', "psSaiDyk()", () => S.p && S.p.goal === 'event' && zwrOhne(S.p).length > 0],
  ['evall', 'Nicht nur für dein Hauptevent: Für jedes Rennen der Saison zeigt die App Zielzeit, Form am Renntag und eine Empfehlung zum Pacing.', 'Saison ansehen', "navGo('event')", () => S.p && S.p.goal === 'event' && zwrOhne(S.p).length > 0],
  ['vac', 'Urlaub oder Reise ohne Rad? Trag den Zeitraum unter Einstellungen → Trainingstage und Zeit ein. Die App plant drumherum und danach einen sanften Wiedereinstieg.', 'Urlaub eintragen', "dykSet('settings','vac')", () => hasStarted(S.p)],
  ['tb', 'Im Winter weniger Zeit als im Sommer? Unter Einstellungen → Trainingstage und Zeit legst du ein Zeitbudget je Jahreszeit fest. Der Plan richtet seinen Umfang danach.', 'Zeitbudget festlegen', "dykSet('settings','tb')", () => true],
  ['age', 'Mit deinem Geburtsdatum stimmt die App die Erholung auf dein Alter ab: Ab 50 schlägt sie jede dritte Woche eine Entlastungswoche und mehr Abstand zwischen harten Einheiten vor. Ob du das übernimmst, entscheidest du.', 'Alter und Erholung', "dykSet('settings','age')", () => !(S.p && ageOf(S.p))],
  ['seq', 'Kraft- und Mobilitätsübungen laufen als Ablauf mit Tönen und Ansagen. Du musst nicht aufs Handy sehen: Die App sagt dir, wann die nächste Übung oder Satzpause beginnt.', 'Ablauf einstellen', "dykSet('settings','sq')", () => true],
  ['sqk', 'Bei Übungen mit Wiederholungen gibt die Sequenz den Takt vor: Töne und kurze Worte wie „runter“ und „hoch“ zeigen das Tempo, dazu zählt sie mit und sagt die letzten drei an. Abschalten lässt sich das in den Einstellungen der Sequenz.', 'Takt einstellen', "dykSet('settings','sqk')", () => true],
  ['sqt', 'Die Übungssequenz läuft ganz auf Zeit: Wiederholungen im passenden Tempo, ein kurzer Übergang beim Seitenwechsel und wechselnde Ausführungshinweise während der Übung. Mit „Fertig – weiter“ geht es früher weiter.', 'Hinweise einstellen', "dykSet('settings','sqh')", () => true],
  ['mob', 'Unter Mehr → Übungen findest du Mobilitätsroutinen für vor und nach der Fahrt, für Ruhetage und für den Schreibtisch.', 'Übungen ansehen', "goPg('ex')", () => true],
  ['tire', 'Unter Mehr → Reifendruck berechnet die App einen Startwert für vorn und hinten, passend zu Gewicht, Reifenbreite, Felge und Untergrund.', 'Reifendruck berechnen', "navGo('more');goPg('tool-tire')", () => true],
  ['trace', 'In jeder Fahrtbewertung siehst du den Verlauf deiner Fahrt mit dem Zielbereich der Intervalle und darunter, wie viel Zeit du in welcher Zone warst.', 'Fahrten ansehen', "dykRides()", () => true],
  ['garmin', 'Mit einem persönlichen API-Schlüssel von Garmin holt die App deine Fahrten selbst ab und bewertet sie. Kein Exportieren mehr.', 'Einrichten', "dykGarmin()", () => !(S.gm && S.gm.mode) && typeof gmWebOk !== 'undefined' && (gmWebOk === true || !!(window.claude && window.claude.use))],
  ['rpe', 'Nach jeder bewerteten Fahrt fragt die App, wie anstrengend es war und wie du dich fühlst. Dein Empfinden fließt in die Anpassung ein: Fühlt sich eine leichte Einheit hart an, nimmt die App Tempo raus.', '', '', () => true],
  ['feel', 'Schlecht geschlafen oder Beine schwer? Tippe heute bei deiner Einheit auf „Befinden“. Die App passt die Einheit an deinen Zustand an.', 'Befinden öffnen', "heroTab='feel';goPg(null)", () => hasStarted(S.p)],
  ['clo', 'Unter „Kleidung“ bei der heutigen Einheit siehst du, was du bei dem Wetter anziehen solltest, von kurz-kurz bis Winterjacke.', 'Kleidung ansehen', "heroTab='clo';goPg(null)", () => hasStarted(S.p)],
  ['fuel', 'Unter „Essen“ bei der heutigen Einheit steht, was du vorher, währenddessen und danach essen solltest, abgestimmt auf Dauer und Intensität.', 'Essen ansehen', "heroTab='fuel';goPg(null)", () => hasStarted(S.p)],
  ['wx', 'Schalte das Wetter ein: Dann richtet sich der Kleidungstipp nach der Vorhersage an deinem Ort.', 'Wetter einschalten', "dykSet('settings','wx')", () => !S.wx],
  ['hr', 'Trag deine maximale Herzfrequenz oder deinen Schwellenpuls ein. Dann prüft die App bei lockeren Fahrten, ob du wirklich in Zone 2 geblieben bist.', 'Puls eintragen', "dykSet('settings','hr')", () => !(S.p && (S.p.hrMax || S.p.lthr))],
  ['ms', 'Alle paar Wochen steht ein Fitness-Check im Plan. Danach passt die App deine Wattbereiche an, so trainierst du immer im richtigen Bereich.', 'Fitness-Checks', "goPg('ms')", () => true],
  ['form', 'Unter Fortschritt → Formkurve siehst du Fitness, Ermüdung und Form, von 8 Wochen bis zur ganzen Saison. Wische über die Grafik, dann stehen die Werte jedes Tages darüber, auch für den Renntag.', 'Formkurve ansehen', "goPg('sform')", () => true],
  ['pb', 'Fährst du eine neue Bestleistung über 1, 5 oder 20 Minuten, zeigt die App sie in der Bewertung an. Alle Bestwerte findest du unter Fortschritt.', 'Bestwerte ansehen', "goPg('spb')", () => true],
  ['day', 'Kein Training möglich an einem Tag? Öffne in der Woche seine Details und tippe auf „Tag sperren“. Die App verlegt die Einheit auf einen passenden anderen Tag.', 'Woche ansehen', "dykWeek()", () => true],
  ['shift', 'Urlaub, Krankheit oder Pause? Unter Einstellungen kannst du den Planstart verschieben, dann beginnt der Plan später neu.', 'Planstart verschieben', "dykSet('settings','shift')", () => true],
  ['ex', 'Kraft- und Mobilitätsübungen sind mit Grafik erklärt. Du findest sie bei der Einheit und unter Mehr → Übungen.', 'Übungen ansehen', "goPg('ex')", () => true],
  ['sci', 'Unter Mehr → Wissen erklärt die App kurz Training, Ernährung und Gesundheit, mit Quellen.', 'Wissen öffnen', "goPg('science')", () => true],
  ['exp', 'Exportiere deine Einheiten in den Kalender oder als Workout für Garmin und Zwift. Dann fährst du die Intervalle direkt vom Radcomputer oder auf der Rolle.', 'Training übertragen', "goPg('export')", () => true],
  ['check', 'Der Plan-Check zeigt, ob du dein Ziel mit dem aktuellen Plan erreichst, und schlägt Anpassungen vor, falls nicht.', 'Plan-Check öffnen', "goPg('check')", () => true],
  ['subs', 'Plane deine ganze Saison: Trag alle Rennen ein, beliebig viele. A-Events bekommen einen eigenen Formhöhepunkt, B- und C-Rennen sind Bausteine auf dem Weg zum Hauptevent.', 'Event öffnen', "goPg('event')", () => S.p && S.p.goal === 'event'],
  ['backup', 'Deine Pläne liegen nur auf diesem Gerät. Speichere ab und zu eine Sicherung, dann kannst du sie auf einem neuen Handy wieder laden.', 'Sicherung speichern', "goPg('backup')", () => true],
  ['plans', 'Du kannst mehrere Pläne anlegen, z. B. für zwei Rennen, und zwischen ihnen wechseln. Den aktiven Plan passt du unter Mehr bei deinen Plänen an.', 'Meine Pläne', "goPg('plans')", () => true],
  ['vo2h', 'Ältere Garmin-Fahrten importiert? Lass die App Bestwerte und VO2max aus der Historie nachrechnen, dann siehst du deine Entwicklung über das letzte Jahr.', 'Nachrechnen', "dykImp()", () => { try { return gmMode() && S.imp && S.imp.st === 'done' && !S.imp.vo2At; } catch (e) { return false; } }],
  ['imp', 'Garmin verbunden, aber die Formkurve beginnt erst mit dem Plan? Importiere ältere Fahrten, etwa die letzten 3 Monate. Dann stimmt deine Fitness von Anfang an.', 'Fahrten importieren', "dykImp()", () => { try { return gmMode() && !(S.imp && S.imp.st === 'done'); } catch (e) { return false; } }],
  ['tsslb', 'Im Logbuch zeigt die Verlaufsgrafik jetzt auch TSS je Woche, mit dem geplanten Wert als Umriss.', 'TSS ansehen', "dykTss()", () => true],
  ['evedit', 'Ein Rennen verschoben oder die Strecke geändert? Tippe in der Event-Liste auf den Stift. Die App zeigt dir vorher, wie sich dein Plan ändert.', 'Events ansehen', "dykEv()", () => { try { return !!S.p && S.p.goal === 'event'; } catch (e) { return false; } }],
  ['mfday', 'Zwei Fahrten an einem Tag, etwa Anfahrt und Training? Die App wertet die Fahrt, die zur Einheit passt. Unter „Zuordnung“ am Tag markierst du die Anfahrt als Pendeln oder führst beide zusammen.', 'Zur Zuordnung', "dykMf()", () => { try { return !!S.p && (S.man || []).some(a => a.day === iso(0) || a.day === iso(-1)); } catch (e) { return false; } }],
  ['rzday', 'Auf Reisen entscheidest du jeden Tag selbst: Unter der Einheit wählst du zwischen dem, was vor Ort geht, zum Beispiel Lauf draußen, Hotel-Ergometer, Kraft im Zimmer oder Pause.', 'Zur Tageswahl', "dykRzDay()", () => { try { const d = iso(0), t = rzOn() && rzAt(d); return !!(t && t.status === 'applied' && d > rzDep(t) && d < rzRet(t)); } catch (e) { return false; } }],
  ['rz', 'Oft auf Dienstreise oder im Urlaub ohne Rad? Der Reisemodus passt deinen Plan an Reisen und Zeitzonen an, mit Übungen fürs Hotelzimmer.', 'Reisemodus ansehen', "dykRz()", () => { try { return !rzOn(); } catch (e) { return false; } }],
  ['gloss', 'Fachbegriffe wie FTP oder TSS sind gepunktet unterstrichen. Tippe darauf, dann erscheint eine kurze Erklärung.', '', '', () => S.gloss !== false],
  /* Paket C (F35) */
  ['hk', 'Ist dein FTP oder dein Gewicht nur geschätzt, sagt die App das jetzt offen. Unter Einstellungen → Gewicht und FTP siehst du, welche Werte geschätzt sind, und kannst sie eintragen oder bestätigen.', 'Gewicht und FTP', "dykSet('settings','wf')", () => !!S.p && (hkEst(S.p) || hkKgEst(S.p))],
  ['pcp', 'Der Plan-Check urteilt nur über eine Zielzeit, die du selbst festgelegt hast: Auf Kurs, Knapp oder Ziel gefährdet. Ohne eigene Zielzeit zeigt er eine Prognose mit Spanne und sagt, woher sie kommt.', 'Plan-Check öffnen', "dykSet('check','pc')", () => !!S.p && S.p.goal === 'event'],
  ['lim', 'Hat dein Event ein Zeitlimit? Trag es beim Event ein. Dann zeigt der Plan-Check, wie viel Puffer du mit Pausen hast.', 'Zeitlimit eintragen', "dykLim()", () => !!S.p && S.p.goal === 'event' && !S.p.evLim],
  ['rd', 'An freien Tagen kannst du eine lockere Zusatzfahrt einplanen, freiwillig und mit Prüfung, ob sie in deine Woche passt. Ein freier Tag ist genauso wertvoll.', 'Zur Woche', "dykRd()", () => !!S.p && hasStarted(S.p)],
  ['fw', 'Die ganze Woche aufs Garmin-Gerät: Unter Mehr → Training übertragen → Garmin-Gerät lädst du alle Einheiten der Woche als ein .fit-Paket.', 'Wochenpaket', "dykSet('exp-fit','fw')", () => !!S.p],
  ['dark', 'Die App gibt es auch im dunklen Design, angenehm am Abend.', 'Darstellung', "dykSet('settings','theme')", () => S.theme !== 'dark'],
  ['en', 'Die App spricht auch Englisch: Tippe oben auf „EN“.', '', '', () => true],
  ['inst', 'Leg die App auf deinen Home-Bildschirm. Dann startet sie wie eine echte App, ohne Browserleiste und auch offline.', 'So geht’s', "dykInst()", () => dykWeb() && !dykAlone() && typeof instOs === 'function' && !!instOs()],
  /* F37: neues Mehr-Menü */
  ['f37', 'Plan-Check und Gesamtplan findest du jetzt unter Fortschritt im Abschnitt „Plan“. Auf Heute führen zwei Knöpfe unter deinem Ziel direkt hin.', 'Zu Fortschritt', "dykSt()", () => !!S.p],
  /* F38: VO2max-Trend aus Fahrten */
  ['v2r', 'Unter Fortschritt → VO2max schätzt die App deine VO2max jetzt auch aus gleichmäßigen Fahrten mit Wattmesser und Puls, als Trend mit Spanne über mehrere Wochen. Ältere Garmin-Fahrten der letzten 6 Monate rechnet sie auf Wunsch nach.', 'Trend ansehen', "dykSet('svo2','v2r')", () => { try { return vo2rAny() || vo2rTodo().length > 0; } catch (e) { return false; } }],
  /* F36 (Version 223) */
  ['priv', 'Du entscheidest, ob die App anonym zählen darf. Unter Einstellungen → Datenschutz änderst du das jederzeit' + (RL_LEGAL_ON ? ', dort findest du auch Impressum und Datenschutzerklärung.' : '.'), 'Datenschutz öffnen', "dykSet('settings','priv')", () => true],
  ['gmdel', 'Garmin nicht mehr nutzen? Unter Mehr → Garmin Connect trennst du die Verbindung und löschst den Schlüssel von diesem Gerät.', 'Zu Garmin Connect', "dykSet('settings','gm')", () => { try { return gmHasData(); } catch (e) { return false; } }],
  ['team', 'Neuigkeiten, Ausfahrten und Termine des Teams findest du auf teamrelentlessriders.de, verlinkt unter Mehr → Team Relentless Riders.', 'Zur Homepage', "dykTeam()", () => true],
  /* F45/F70: Woche umplanen (Ziehen, Pendeln, Tage sperren); der Knopf führt zu „Tag sperren“ in den Details des nächsten Tages */
  /* F50: „Fit und motiviert“ bzw. „Heute geht es wieder“ (Anker: Stufe im Befinden auf Heute) und Puls-Hinweis (Anker: Schalter Medikamente beim VO2max-Trend) */
  ['fitmeld', 'Geht es dir nach einer Krankheit wieder gut oder fühlst du dich fit und motiviert? Trag es unter „Befinden“ auf Heute ein. Der Coach beendet dann den Krank-Hinweis, die lockeren Tage danach bleiben. An einem lockeren Grundlagetag bietet er dir bis zu 30 Min. mehr an.', 'Befinden öffnen', "coFitDyk()", () => { try { return !!S.p && !!S.plan && hasStarted(S.p) && coOn(); } catch (e) { elog(e); return false; } }],
  /* F51: Antworten in der Coach-Karte (Anker: die Antwort-Kacheln auf Heute) und Rückmeldung nach der Fahrt (Anker: neueste bewertete Fahrt im Logbuch, dort steht die Zeile „Coach:“) */
  ['coantw', 'Du kannst dem Coach antworten: Unter seiner Nachricht auf Heute tippst du „Bin bereit“, „Richtig Bock“ oder „Heute anpassen“. Fehlt dir Zeit oder Lust oder geht es heute nicht, macht er einen Vorschlag. Geändert wird erst, wenn du auf „Übernehmen“ tippst.', 'Zu den Antworten', "coAwDyk()", () => { try { return !!S.p && !!S.plan && hasStarted(S.p) && coOn(); } catch (e) { elog(e); return false; } }],
  ['cofahrt', 'Nach einer hochgeladenen Fahrt sagt dir der Coach in einem Satz, ob sie zum Plan gepasst hat und was morgen ansteht. Mit „Leicht“, „Passend“ oder „Hart“ sagst du ihm, wie es war. Die Zeile bleibt im Logbuch an der Fahrt.', 'Fahrten ansehen', "dykRides()", () => { try { return !!S.p && coOn() && !!lbLatestRated(); } catch (e) { elog(e); return false; } }],
  ['pulshin', 'Liegt dein Puls bei einer Fahrt bei gleicher Leistung deutlich über deinem Üblichen, sagt dir der Coach Bescheid und bietet „Heute lockerer“ an. Nimmst du Medikamente, die den Puls senken, schalte den Vergleich beim VO2max-Trend aus.', 'Zur Einstellung', "coHrDyk()", () => { try { return !!S.p && coOn() && vo2rAny(); } catch (e) { elog(e); return false; } }],
  /* F49/F70: Reisen in „Details zur Woche“ (Bereich „Unterwegs“, Anker fx-wprz) */
  ['rzwp', 'Reisen trägst du direkt in der Woche unter „Details zur Woche“ ein. Dort siehst du die Reisen der Woche, bearbeitest oder löschst sie und trägst neue ein.', 'Zu den Reisen der Woche', "rzWpDyk()", () => { try { return !!S.p && !!S.plan && hasStarted(S.p) && rzOn(); } catch (e) { return false; } }],
  ['woplan', 'In der Woche hältst du eine Tageszeile gedrückt und ziehst sie auf einen anderen Tag, dann verschiebt oder tauscht die App die Einheiten. Pendelst du mit dem Rad, schaltest du das in der Zeile unter den Tagen ein und aus. „Tag sperren“ steht in den Details des Tages. Mit Hinweisen und Rückgängig, auch für kommende Wochen.', 'Zu den Details', "wpDyk()", () => !!S.p && !!S.plan && hasStarted(S.p)],
  /* F46: Ausgleich aus „Auswirkungen auf deinen Plan“; der Knopf klappt die Karte in der Wochenansicht auf */
  ['impcmp', 'Fällt in einer Woche einiges aus, zeigt die Wochenansicht unter „Wochenbilanz“, was das für dein Ziel bedeutet. Mit einem Tipp plant die App einen Ausgleich ein: ein oder zwei lockere Einheiten in einer der nächsten Wochen werden etwas länger, nie mehr als 10 % über dem Plan.', 'Wochenbilanz ansehen', "impDyk()", () => impDykOk()],
  /* F39: persönlicher Coach ohne Server */
  ['coach', 'Dein Coach Caden schreibt dir jeden Tag auf Heute, was sich bei dir tut und was heute ansteht. Spricht etwas gegen die Einheit, schlägt er eine Änderung vor. Kleine Entlastungen übernimmt die App selbst, mit Rückgängig. Einschalten unter Einstellungen → Coach Caden.', 'Coach einschalten', "dykSet('settings','coach')", () => !!S.p && !coOn()],
  /* Teil 18d: Morgen-Benachrichtigung des Coachs */
  ['copu', 'Der Coach meldet sich auf Wunsch morgens mit einer kurzen Nachricht zur Einheit des Tages, auch wenn die App geschlossen ist. Du wählst die Uhrzeit, ausschalten löscht alles sofort.', 'Benachrichtigung einrichten', "dykSet('settings','copu')", () => !!S.p && coOn() && !copuOn()],
  /* Teil 18c: Pro-Version (Pro-Code) */
  ['coki', 'Hol dir die Pro-Version: Sag deinem Coach in einem Satz, was du brauchst, und er passt deinen Plan an. Dazu Antworten auf deine Trainingsfragen und Übungen gegen Verspannung.', 'Pro freischalten', "dykSet('settings','coki')", () => !!S.p && coOn() && !coKiTeam()],
  /* F41: Frag den Coach (Knopf auf der Coach-Karte, nur mit Pro-Code) */
  ['cowu', 'Frag Caden unter deinem Bericht auf Heute: Fragen zum Plan, Änderungswünsche oder eine Übungsfolge bei Verspannung. Was übernommen wird, entscheidest du.', 'Frag Caden', "dykCoWu()", () => !!S.p && coWuOn()],
  /* F41: Wunsch nach mehr Zeit (verlaengern, zusatz), Knopf öffnet „Frag den Coach“ mit dem Cursor im Feld */
  ['coauto', 'Kleine Entlastungen übernimmt die App jetzt selbst: Sind etwa Ruhepuls und Schlaf auffällig, fährst du heute locker statt hart. Du siehst einen Hinweis mit „Rückgängig“. Mehr oder härter bleibt immer ein Vorschlag. Abschalten unter Einstellungen → Coach Caden.', 'Zur Einstellung', "dykSet('settings','coauto')", () => !!S.p && coOn()],
  ['cowumehr', 'Mehr Zeit an einem freien Tag? Sag es dem Coach, er verlängert deine lockere Einheit im sicheren Rahmen. Was übernommen wird, entscheidest du.', 'Frag Caden', "dykCoWu()", () => !!S.p && coWuOn()],
  ['cofit', 'Mit Pro kann der Coach deine Fitness einordnen: Trend, Form, FTP und Bestwerte, erklärt in Alltagssprache. Dafür gehen Trainingswerte mit, nur wenn du zustimmst.', 'Zur Einstellung', "dykSet('settings','cofit')", () => !!S.p && coKiOn()],
  /* F43: Nachfragen in „Frag den Coach“ (Feld unter der Antwort); der Knopf öffnet „Frag den Coach“ mit dem Cursor im Feld */
  ['cowunach', 'Reicht dir die erste Antwort nicht? Frag unter der Antwort einfach nach, etwa „Und warum?“. Der Coach kennt dabei deine vorigen Fragen.', 'Frag Caden', "dykCoWu()", () => !!S.p && coWuOn()],
  /* F54: Verlauf, Fahrt und Gedächtnis; der Knopf führt mit Zustimmung ins Feld „Frag den Coach“, sonst zum Schalter */
  ['covl', 'Dein Coach vergleicht mit früher: Frag etwa „Wo stehe ich im Vergleich zu vor einem Jahr?“ oder „Warum war mein Puls gestern so hoch?“. Dafür gehen Monatswerte und bei Fahrtfragen auch Pulswerte mit, nur wenn du zustimmst.', 'Ausprobieren', "dykCoVl()", () => !!S.p && coKiOn()],
  /* F54 Teil 2: Planänderungen (Woche umbauen, Tausch über die Wochengrenze, Event und Erholungswoche verschieben); Anker: Feld „Frag den Coach“ */
  ['copla', 'Der Coach baut auf Wunsch deine Woche um: Sag etwa „Mittwoch habe ich nur eine Stunde, Freitag gar keine Zeit“. Er zeigt Vorher und Nachher, du entscheidest, und bis zum Abend kannst du alles rückgängig machen.', 'Frag Caden', "dykCoWu()", () => !!S.p && coWuOn()],
  /* F44: Rückfrage statt Raten; der Knopf öffnet „Frag den Coach“ mit dem Cursor im Feld */
  /* F53: Coach verweist auf Funktionen der App (Anker: Feld „Frag den Coach“ mit dem Cursor im Feld) */
  ['cofn', '„Frag Caden“ kennt die Funktionen der App: Unter der Antwort steht, wo du mehr findest, etwa der Reifendruckrechner oder die Kleidung für heute. Ein Tipp auf den Knopf führt direkt hin.', 'Frag Caden', "dykCoWu()", () => !!S.p && coWuOn()],
  /* F74: allgemeine Fragen zu Training und Ernährung, Sprung ins Fragefeld */
  ['cowis', 'Caden beantwortet auch allgemeine Fragen zu Training und Ernährung, etwa „Wie viel Eiweiß brauche ich?“ oder „Was bringt mir Schlaf?“. Unter „Mehr erfahren“ steht der Hintergrund.', 'Frag Caden', "dykCoWu()", () => !!S.p && coWuOn()],
  /* F74: Wochengrenze statt Tageslimit, Sprung ins Fragefeld */
  ['cowuwo', 'Du kannst Caden bis zu 100 Fragen in der Woche stellen, solange das gemeinsame Monatsbudget reicht. Ein Tageslimit gibt es nicht, ab Montag zählt es neu.', 'Frag Caden', "dykCoWu()", () => !!S.p && coWuOn()],
  ['cowurf', 'Ist dein Satz nicht eindeutig, fragt der Coach kurz nach und bietet dir passende Knöpfe an. Ein Tipp darauf zeigt den Vorschlag, übernommen wird erst mit „Übernehmen“.', 'Frag Caden', "dykCoWu()", () => !!S.p && coWuOn()],
  ['hg', 'Trägst du nachts eine Garmin-Uhr? Unter Fortschritt → Gesundheitsdaten vergleicht die App Schlaf, HFV und Ruhepuls mit deinem eigenen Normalbereich und sagt dir, ob heute etwas gegen die Einheit spricht. Nur mit deiner Zustimmung, der Plan ändert sich nur, wenn du es willst.', 'Gesundheitsdaten ansehen', "dykHg()", () => { try { return !gmInClaude(); } catch (e) { return false; } }],
  ['mover', 'Ruhepuls, HFV und Schlaf kannst du auch ohne Garmin eintragen. Unter Fortschritt → Gesundheitsdaten → Morgenwerte siehst du den Verlauf über 7, 30 oder 90 Tage.', 'Morgenwerte ansehen', "dykMor()", () => true],
  /* F57: weitere Werte von Garmin in aufklappbaren Abschnitten; der Knopf öffnet „Body Battery und Stress“ */
  ['hgab', 'Unter Fortschritt → Gesundheitsdaten zeigt die App jetzt auch Body Battery, Stressdauer, Schlafphasen und Intensitätsminuten von Garmin. Nur zur Ansicht, die Einschätzung für heute bleibt gleich.', 'Body Battery ansehen', "dykHgAb()", () => { try { return !gmInClaude() && hgOk(); } catch (e) { return false; } }],
  ['vo2g', 'Garmins VO2max steht jetzt in derselben Grafik wie die Werte der App: unter Fortschritt → VO2max als eigene Reihe mit Kreuzen. Nur zum Vergleich, deine Einstufung ändert sich dadurch nicht.', 'Grafik ansehen', "dykVo2g()", () => { try { return vo2gAny(); } catch (e) { return false; } }],
  ['bkcloud', 'Deine Pläne auch auf Tablet oder neuem Handy: Speichere die Sicherung in deiner eigenen Cloud, etwa iCloud Drive, Google Drive oder OneDrive, und lade sie auf dem anderen Gerät. Die App schickt dabei nichts an einen Server.', 'So geht’s', "bkCloudGo()", () => !!S.p],
  /* F59, F60: Auswertung nach jeder eingelesenen Fahrt in „Dein Coach“; der Knopf öffnet die Karte und führt zu den Daumen (sonst zu den Coach-Kennzahlen) */
  ['dfx', 'Nach jeder eingelesenen Fahrt steht in „Coach Caden“ auf „Heute“ deine Auswertung: was du gefahren bist, wie die App es einordnet und wie es weitergeht. Mit Daumen hoch oder runter sagst du, ob es hilfreich war; das zählt nur auf deinem Gerät.', 'Zur Auswertung', "dykDfx()", () => !!S.p && coOn()],
  /* F87: Befunde von Caden; der Knopf führt zum ersten Satz in der Karte und klappt ihn auf */
  ['cbf', 'Caden sagt dir auf „Heute“ jetzt mit Zahlen, was sich bei dir tut: in deinen letzten Fahrten, auf dem Weg zum Event und bei der Erholung. Tippe auf einen Satz, dann siehst du, woher die Zahl kommt.', 'Zu Cadens Analyse', "dykCbf()", () => !!S.p && coOn() && !hsAusL().includes('coach')],
  /* F60: Coach-Karte minimieren; der Knopf führt zum Pfeil in der Kopfzeile der Karte */
  ['comin', 'Brauchst du den Coach auf „Heute“ gerade nicht, verkleinere die Karte mit dem Pfeil oben rechts auf eine Zeile. Gibt es einen Vorschlag oder einen wichtigen Hinweis, öffnet sie sich von selbst.', 'Zum Pfeil', "dykCoMin()", () => !!S.p && coOn() && !hsAusL().includes('coach')],
  /* F61: Startseite anpassen; der Knopf führt zum Knopf „Startseite anpassen“ unten auf „Heute“ */
  ['hs', 'Ordne „Heute“ nach deinem Geschmack: Unten auf der Startseite verschiebst du unter „Startseite anpassen“ die Karten mit Pfeilen, blendest welche aus und wählst, welche Werte in der Reihe stehen.', 'Startseite anpassen', "hsDyk()", () => !!S.p],
  /* F62: 7-Tage-Linien in der Werte-Reihe; der Knopf führt zur Werte-Reihe auf „Heute“ */
  ['hsl', 'Die Werte auf „Heute“ zeigen dir mehr als eine Zahl: HFV, Ruhepuls und Form haben eine feine Linie der letzten 7 Tage, HFV und Ruhepuls mit deinem Normalbereich als Band. Ein hohler Punkt heißt: heute auffällig.', 'Zu den Werten', "hsDykWz()", () => !!S.p && hasStarted(S.p) && !hsAusL().includes('widgets')],
  /* F66: große Widgets und Darstellung je Wert; der Knopf öffnet „Startseite anpassen“ beim ersten Platz mit der Auswahl „Darstellung“ */
  ['hswg', 'Die Werte auf „Heute“ gibt es jetzt auch mittel und groß: als Verlauf über 7 oder 28 Tage, als Wochenbalken, als Form-Kurve mit Prognose oder als Bereitschaft heute. Unter „Startseite anpassen“ wählst du je Wert Darstellung und Größe.', 'Zur Darstellung', "hsDykDar()", () => !!S.p && hasStarted(S.p) && !hsAusL().includes('widgets')],
  /* F75: Auswertungen als Werte; der Knopf öffnet „Startseite anpassen“ beim ersten Platz mit der Auswahl „Wert“ */
  ['hsana', 'Drei Auswertungen deiner Fahrten gibt es auch als Wert auf „Heute“: Entkopplung, Ermüdungsresistenz und Empfinden. Unter „Startseite anpassen“ wählst du sie bei einem Platz unter „Wert“ aus. Ein kleines i bei diesen drei und bei Fitness erklärt den Wert kurz.', 'Zur Auswahl', "hsDykAna()", () => !!S.p && hasStarted(S.p) && !hsAusL().includes('widgets')],
  /* F76: Rechnung hinter Entkopplung und Effizienz; der Knopf öffnet die Seite mit Fokus auf der ersten Fahrt. Nur wenn eine Fahrt zählt */
  ['ekweg', 'Unter „FTP und Leistung“ siehst du jetzt, welche Fahrten in Entkopplung und Effizienz stecken. Tippe auf eine Fahrt: Du siehst Watt und Puls beider Hälften und die ganze Rechnung.', 'Rechnung ansehen', "ekDyk()", () => !!S.p && ekGibt()],
  /* F77: Kurve hinter der Ermüdungsresistenz; der Knopf öffnet die Seite mit Fokus auf der ersten Fahrt. Nur mit einer langen Fahrt */
  ['erweg', 'Unter „FTP und Leistung“ zeigt „Ermüdungsresistenz“ jetzt eine Kurve: wie viel Watt du im Lauf deiner langen Fahrt über 5 Minuten gefahren bist und wie weit das unter deinem Bestwert liegt. Auf ruhigen Fahrten ist ein großer Abstand normal. Tippe auf eine Fahrt, um sie im Einzelnen zu sehen.', 'Kurve ansehen', "erDyk()", () => !!S.p && erGibt()],
  /* F78: Gesamtplan als Zeitstrahl; der Knopf öffnet die Seite mit Fokus auf dem Knopf der aktuellen Phase */
  ['gz', 'Der Gesamtplan zeigt deinen Weg jetzt als Zeitstrahl. Tippe auf eine Phase, um ihre Wochen zu sehen, und auf eine Woche, um sie zu öffnen.', 'Zum Zeitstrahl', "gzDyk()", () => !!S.p],
  ['ga', 'Alle Grafiken bauen sich beim Öffnen einer Seite kurz auf. Tippst du auf eine Kurve, steht sie sofort fertig da. Das ruht, wenn auf deinem Gerät „Bewegung reduzieren“ an ist.', 'Grafiken ansehen', "gaDyk()", () => !!S.p],
  /* F80: Event-Seiten; die Knöpfe führen zur Skala im Zielzeit-Check und zur Lade-Karte in der Vorbereitung */
  ['egz', 'Der Zielzeit-Check zeigt auf einer Skala deine FTP heute, die Prognose am Eventtag und was deine Zielzeit verlangt. Darunter steht, was dir noch hilft.', 'Zum Zielzeit-Check', "dykSet('ev-goal', 'egz')", () => !!S.p && S.p.goal === 'event' && egTage(S.p.eventDate) >= 0 && !!evProfile(S.p)],
  ['kl', 'An den zwei Tagen vor einem langen Event kannst du antippen, was du gegessen hast. Die App zählt die Kohlenhydrate mit, nur auf deinem Gerät. Ausblenden geht jederzeit.', 'Zum Kohlenhydrat-Laden', "egDyk()", () => !!egLadeEv() && !kofJung(S.p) && !S.klAus],
  /* F81: Grafiken im Plan-Check und auf „Saison und Events“; die Knöpfe führen direkt zur Kurve bzw. zum Zeitstrahl */
  ['psk', 'Der Plan-Check zeigt jetzt als Kurve, wie sich deine FTP bis zum Ziel entwickeln dürfte. Darunter siehst du, welche Änderung wie viel bringt.', 'Zur Kurve', "dykSet('check', 'pc')", () => !!S.p && ['event', 'ftp'].includes(S.p.goal) && psEnde(S.p) >= iso(0)],
  ['pss', 'Unter „Saison und Events“ siehst du alle Phasen und Rennen auf einem Zeitstrahl, mit deiner Fitness heute und am Start des Hauptevents.', 'Zum Zeitstrahl', "dykSet('ev-subs', 'subs')", () => !!S.p && S.p.goal === 'event' && psEnde(S.p) >= iso(0)],
  /* F64: Logbuch-Filter; der Knopf öffnet das Logbuch mit dem Cursor im Suchfeld über der Liste */
  ['lbf', 'Eine ältere Fahrt gesucht? Im Logbuch tippst du über der Liste einen Namen, ein Datum wie 12.03. oder einen Monat wie März ein. Unter „Filter“ wählst du Jahr und Monat.', 'Zum Suchfeld', "lbfDyk()", () => !!S.p && ((S.arch || []).length + (S.man || []).length) >= 5],
  /* F67: weitere Logbuch-Filter; der Knopf klappt „Filter“ im Logbuch auf, Fokus auf der Auswahlliste „Distanz“ */
  ['lbfx', 'Im Logbuch filterst du unter „Filter“ jetzt auch nach Distanz, Dauer, Höhenmetern je 10 km, Belastung, Trainingsart und Bewertung, etwa alle hügeligen Fahrten über 2 Stunden. Sortieren kannst du über der Liste nach Distanz, Dauer oder Höhenmetern.', 'Zu den Filtern', "lbfxDyk()", () => !!S.p && ((S.arch || []).length + (S.man || []).length) >= 5],
  /* F64: Suche auf „Mehr“; der Knopf öffnet „Mehr“ mit dem Cursor im Suchfeld */
  ['srch', 'Du suchst eine Funktion oder Einstellung? Oben auf „Mehr“ findest du sie über das Suchfeld, etwa mit Puls, Sicherung oder Urlaub. Ein Tipp auf den Treffer führt direkt hin.', 'Zur Suche', "srDyk()", () => !!S.p],
  /* F63: Was der Coach sehen darf (je Datenart ein Haken), Notiz im Logbuch, Auffälligkeiten in der Coach-Karte; der Knopf öffnet den Abschnitt und führt zum ersten Haken */
  ['coda', 'Unter Einstellungen → Coach Caden legst du je Datenart fest, was der Coach sehen darf: Schlaf, HRV, Ruhepuls, Fahrtverläufe und Notizen. Alle starten aus, und du kannst jeden Haken jederzeit wieder entfernen. Notizen schreibst du im Logbuch zu jeder Fahrt.', 'Zu den Haken', "dykCoDa()", () => !!S.p && coKiOn()],
  /* F65: Spracheingabe; der Knopf öffnet die Coach-Karte auf „Heute“ und führt zum großen Mikrofon (ohne Pro-Code zum Pro-Code-Feld) */
  ['si', 'Sprich mit deinem Coach: Tippe auf Heute auf das Wellen-Symbol in der Coach-Karte und sag deine Frage. Die Antwort hörst du, Änderungen am Plan übernimmst du mit einem Tipp. Das Mikrofon gibt es auch im Befinden, bei der Notiz und in der Suche im Logbuch.', 'Zum Mikrofon', "siDyk()", () => !!S.p && siAn()],
  /* F68: Fortschritt neu; der Knopf führt zur Saison-Karte oben auf „Fortschritt“ */
  ['fos', 'Unter Fortschritt siehst du jetzt deine ganze Saison auf einen Blick: Tage bis zum Event, alle Wochen als Balken, Prognose für Zielzeit und FTP, Watt pro Kilo, VO2max und deine nächsten Meilensteine.', 'Zur Saison', "dykSet('state', 'fos')", () => !!S.p],
  /* F70: Wochenseite neu; der Knopf führt zum gewählten Tag in der Fläche der Woche (fx-wkd) */
  ['wotag', 'In der Woche siehst du alle sieben Tage mit ihrem Belastungsprofil: Je höher, desto härter. Die Dauer steht rechts. Tippe auf einen Tag, dann steht er darunter mit Grafik und Details.', 'Zur Woche', "wtDyk()", () => !!S.p && !!S.plan],
  ['ivstopp', 'Intervalle draußen: Kurze Stopps an der Ampel rechnet die App heraus, etwas verkürzte Intervalle zählen anteilig. Die Grenzen für die Leistung bleiben gleich.', 'Letzte Bewertung ansehen', "dykRides()", () => !!S.p],
  /* F71: Knopf führt zum ersten Tag mit solchen Abschnitten, Fokus auf der Grafik; nur wenn es so einen Tag gibt */
  ['wkabl', 'Sprints und schnelles oder langsames Treten siehst du in der Grafik der Einheit: Rote Striche sind Sprints, Streifen zeigen die vorgegebene Trittfrequenz. Beim Export für Garmin und Zwift sind dieselben Abschnitte dabei.', 'Grafik ansehen', "wtDykAbl()", () => { try { return !!wtAblTag(); } catch (e) { elog(e); return false; } }],
  ['karte', 'Im Logbuch liegen deine Fahrten auf einer Karte von OpenStreetMap. Abschalten kannst du sie unter Einstellungen → Datenschutz.', 'Karte ansehen', 'mapDyk()', () => { try { return mapOk() && mapDykDa(); } catch (e) { elog(e); return false; } }],
  ['zwr', 'Du fährst Zwift-Rennen? Trag sie unter „Saison und Events“ ein, einmalig oder als Serie. Jedes Rennen ersetzt eine harte Einheit der Woche.', 'Zwift-Rennen eintragen', 'dykZwr()', () => { try { return !!S.p && hasStarted(S.p) && !zwrAkt(S.p).length && zwrHartPlan(S.p); } catch (e) { elog(e); return false; } }],
  ['zwro', 'Du fährst Zwift-Rennen? Trag sie unter „Saison und Events“ ein, einmalig oder als Serie. In den nächsten Wochen ist keine harte Einheit geplant. Ein Rennen kommt obendrauf.', 'Zwift-Rennen eintragen', 'dykZwr()', () => { try { return !!S.p && hasStarted(S.p) && !zwrAkt(S.p).length && !zwrHartPlan(S.p); } catch (e) { elog(e); return false; } }],
  /* F95: gefahrene Zwift-Rennen; der Knopf führt zur offenen Frage, sonst zur letzten Rollenfahrt, Fokus auf dem Knopf */
  ['zwfr', 'Bist du ein Zwift-Rennen gefahren, erkennt die App das oder fragt nach. Danach schlägt sie vor, die nächste harte Einheit locker zu fahren.', 'Fahrt ansehen', 'zwfDyk()', () => { try { return !!S.p && !!S.plan && hasStarted(S.p) && !!zwfDykZiel(); } catch (e) { elog(e); return false; } }],
  ['ezweck', 'Caden erklärt dir zu jeder Einheit, was sie bringt und warum sie so aufgebaut ist. Frag ihn auch direkt: Warum heute 30/15?', 'Erklärung ansehen', 'ezDyk()', () => { try { return !!ezZiel(); } catch (e) { elog(e); return false; } }],
  ['wkstg', 'Vor Schwellen- und VO2max-Intervallen enthält das Einfahren kurze Steigerungen. Du siehst sie in der Grafik der Einheit, sie sind auch in den Dateien für Garmin und Zwift.', 'Grafik ansehen', "wtDykAbl('stg')", () => { try { return !!wtAblTag(1); } catch (e) { elog(e); return false; } }],
  /* F82: „Zurück“ und antippbare Karten; der Knopf führt zu den Tagen in „Diese Woche“. Die Karte gibt es erst ab dem Planstart */
  ['nvk', 'Der Zurück-Knopf ‹ führt dich jetzt den Weg zurück, den du gegangen bist. Viele Karten öffnen direkt die passende Seite: Tippe zum Beispiel unter Fortschritt in der Wochenkarte auf einen Tag.', 'Zu den Tagen', "nvDyk()", () => !!S.p && !!S.plan && hasStarted(S.p)],
  /* F83: Wischen vom linken Rand, nur auf iPhone und iPad (installierte App oder Safari); der Knopf öffnet „Leistung“, Fokus auf dem Zurück-Knopf */
  ['nvw', 'Wische vom linken Bildschirmrand nach rechts, um eine Seite zurückzugehen. Der Zurück-Knopf ‹ oben auf der Seite macht dasselbe.', 'Ausprobieren', "nvwDyk()", () => !!S.p && (zwAn || (nvhAn && 'standalone' in navigator && navigator.maxTouchPoints > 1))],
  /* F84: „Mehr“ nach Themen; der Knopf hebt die neue Zeile „Datensicherung“ hervor */
  ['mehr', 'Das Menü „Mehr“ ist neu nach Themen geordnet. Die Datensicherung hat dort einen eigenen Punkt.', 'Mehr öffnen', "dykSet('more', 'mr-backup')", () => !!S.p],
  /* F85: Jahres- und Monatsrückblick als Grafik; der Knopf öffnet den Jahresrückblick, Fokus auf dem Kopf mit den Jahreszahlen. Erst mit einigen Fahrten */
  ['rgjahr', 'Dein Jahresrückblick zeigt dein Jahr jetzt in Grafiken: jede Woche als Strich, deine Strecke als Route, deine Höhenmeter als Berge und deine Bestwerte auf einer Skala bis zur Weltklasse.', 'Jahresrückblick ansehen', "rgDyk()", () => !!S.p && (S.arch || []).length >= 5],
  /* F89: Hinweis auf einen fertigen Rückblick ganz oben auf der Startseite; der Knopf führt zum Hinweis, ohne offenen Hinweis zur Liste der Rückblicke */
  ['rchinweis', 'Ist ein Rückblick fertig, steht das jetzt ganz oben auf der Startseite. Der Hinweis bleibt, bis du ihn wegtippst. Alle Rückblicke findest du jederzeit unter Status.', 'Rückblicke ansehen', "rcHinweisDyk()", () => !!S.p && (S.arch || []).length >= 2],
  /* F86: Cadens Feedback im Wochenrückblick; der Knopf öffnet den letzten Wochenrückblick, Fokus auf Cadens Karte. Nur mit Coach und einer Planwoche */
  ['rccwoche', 'Im Wochenrückblick sagt dir Coach Caden jetzt, wie deine Woche lief: was bei einzelnen Einheiten gut war, woran du arbeiten kannst und was dein nächster Schritt ist.', 'Wochenrückblick ansehen', "rccDyk()", () => !!S.p && coOn() && rcWeeks().length > 0],
  /* F90: Plan-Abgleich. Der Knopf führt zur Blockbilanz im Wochenrückblick, sonst zur Wochenampel bzw. zum Plan-Check (ppDyk, 46d) */
  ['ppabgl', 'Passt der Plan noch? Nach jeder Fahrt und jedem Ausfall prüft die App das. Nach jedem Block zieht Caden im Wochenrückblick Bilanz und schlägt vor, die nächsten Wochen anzupassen. Geändert wird erst, wenn du zustimmst.', 'Bilanz ansehen', 'ppDyk()', () => ppDykOk()],
  /* F73: Anrede mit dem Vornamen; der Knopf führt zum Feld „Vorname“ in den Einstellungen des Coachs */
  ['coname', 'Coach Caden spricht dich mit deinem Vornamen an, wenn du ihn einträgst. An die KI, die deine Fragen beantwortet, geht der Name nicht. Liest dir die KI-Stimme von Google eine Antwort vor, bekommt sie ihn mit.', 'Vornamen eintragen', "dykSet('settings','coname')", () => !!S.p && coOn() && !String((S.coach || {}).name || '').trim()],
];
/* Ziel eines Hinweises: [Unterseite, Abschnitt, Eingabefeld]. Der Knopf landet direkt am Feld, nicht nur oben auf der Seite. */
const DYK_AT = {priv:['set-priv', 'fx-priv', '#trChips button'], gm:['set-gm', null, '#gmWipeB'], wx:['set-wx', 'fx-wx', '#wxQ'], hr:['set-hr', 'fx-hr', '#hrMaxI'], wf:['set-wf', null, '#wfKg'], shift:['set-ali', 'fx-shift'], ali:['set-ali', 'fx-ali'],
  tb:['set-ali', 'fx-tb', '#fx-tb input'], vac:['set-ali', 'fx-vac', '#fx-vac input[type=date]'], age:['set-age', 'fx-age', '#bdD'], sq:['set-sq', null], sqh:['set-sq', null, ['#sqT-hints', '#sqT-voice']], sqk:['set-sq', null, ['#sqT-takt']], gmc:['set-gm', 'fx-gmc', '[data-gmbed]'] /* F64: Suche → Anfang der Garmin-Karte bzw. „Verbinden“, nie Trennen oder Löschen */, theme:['set-lang', 'fx-theme'], lang:['set-lang', 'fx-lang']};
/* Unterseiten, die ein Hinweis über ihre Hauptseite öffnet. „Zurück“ führt seit F82 nicht dorthin, sondern an den Ausgangsort des Hinweises */
const DYK_UP = {svo2:'state', shg:'state', 'ev-goal':'event'};
function dykSet(p, k){ const at = p === 'settings' && DYK_AT[k]; if (at) { goPg('settings'); goPg(at[0]); dykFocus(at[1], at[2]); return; } if (DYK_UP[p]) goPg(DYK_UP[p]); goPg(p); dykFocus('fx-' + k); }
/* Zum Abschnitt scrollen, Feld fokussieren und den Abschnitt kurz hervorheben */
function dykFocus(id, sel){ nvSpaeter(() => { try { const el = id ? document.getElementById(id) : null, f = sel ? [].concat(sel).map(q => document.querySelector(q)).find(Boolean) || null : null, tg = el || (f && f.closest('section')) || f;
  if (tg) tg.scrollIntoView({block:'start'}); if (f) try { f.focus({preventScroll:true}); } catch (e) { elog(e); }
  if (tg) { tg.classList.add('dyk-hit'); setTimeout(() => tg.classList.remove('dyk-hit'), 1800); } } catch (e) { elog(e); } }, 80); }
function dykLim(){ if (typeof evOpen !== 'function') return; goPg('event'); evOpen('main'); dykFocus(null, '#evLim'); }
/* F47: Die Zusatzfahrt steht in der Wochenbilanz (fx-imp), solange die Karte sichtbar ist; dann die Karte aufklappen, aber nur, wenn es eine Zusatzfahrt gibt. fx-wkd: Fläche mit den Tageszeilen, gibt es immer */
function dykRd(){ vw = null; navGo('week'); if (!document.getElementById('fx-rd') && document.getElementById('fx-imp') && (() => { try { return !!rdExtraUi(S.p, S.wk, S.plan, true); } catch (e) { elog(e); return false; } })()) { S.fold = S.fold || {}; S.fold.imp = true; S.fold.impA = true; save(); render(); } dykFocus(document.getElementById('fx-rd') ? 'fx-rd' : 'fx-wkd'); }
/* Tag sperren: Details des nächsten passenden Tages, Fokus auf dem Knopf (16a) */
function dykWeek(){ wpDyk(); }
function dykGarmin(){ try { if (typeof gtOpen !== 'undefined') { gtOpen = true; gtStep = 1; render(); return; } } catch (e) { elog(e); } goPg('rides'); }
const dykList = () => DYK.filter(t => { try { return t[4](); } catch (e) { elog(e); return false; } }).concat(typeof cmpDyk === 'function' ? cmpDyk() : []); /* F21: Vergleiche */
function dykPick(force){
  const st = dykGet(), list = dykList(); if (!list.length) return null;
  const today = iso(0); let cur = list.find(t => t[0] === st.cur);
  if (!cur || force || st.day !== today) {
    const seen = st.seen || [], fresh = list.filter(t => !seen.includes(t[0]) && t[0] !== st.cur), pool = fresh.length ? fresh : list.filter(t => t[0] !== st.cur);
    cur = pool[0] || list[0]; dykPut({cur:cur[0], day:today, seen:[...seen.filter(k => k !== cur[0]), cur[0]].slice(-40)});
  }
  if (cur && cur.fact) cmpShown(cur[0]);
  return cur;
}
function dykNext(){ dykPick(true); try { track('tipp-weiter'); } catch (e) { elog(e); } render(); }
function dykClose(){ dykPut({hide:iso(0)}); render(); }
function dykOff(on){ dykPut({off:!on}); render(); }
const dykIsOff = () => !!dykGet().off;
function dykInst(){ instHide = false; instHelp = true; instForce = true; render(); try { scrollTop0(); } catch (e) { elog(e); } } /* F36: nur für diesen Besuch, „×“ bleibt gültig */
/* F37: Fortschritt öffnen und zum Abschnitt „Plan“ (Plan-Check, Gesamtplan) springen */
function dykSt(){ navGo('state'); dykFocus('fx-stplan'); }
function dykTeam(){ window.open('https://teamrelentlessriders.de', '_blank', 'noopener'); }
/* Aktionen der Tipps ohne eval/new Function: Die Sicherheitsregeln der Website (CSP ohne 'unsafe-eval') blockieren sonst jeden Knopf.
   Erlaubt sind nur die hier genannten Aufrufe mit Text-Argumenten und heroTab='…'. */
const DYK_FN = {zwfDyk:() => zwfDyk(), dykZwr:() => dykZwr(), ppDyk:() => ppDyk(), mapDyk:() => mapDyk(), ezDyk:() => ezDyk(), nvDyk:() => nvDyk(), rgDyk:() => rgDyk(), rcHinweisDyk:() => rcHinweisDyk(), nvwDyk:() => nvwDyk(), egDyk:() => egDyk(), psDyk:() => dykSet('check', 'pc'), psSaiDyk:() => { psAuf.sai = true; dykSet('check', 'sai'); }, psSaDyk:() => dykSet('ev-subs', 'subs'), dykEgz:() => dykSet('ev-goal', 'egz'), ekDyk:() => ekDyk(), erDyk:() => erDyk(), gzDyk:() => gzDyk(), gaDyk:() => gaDyk(), dykLim:() => dykLim(), bkCloudGo:() => bkCloudGo(), dykRd:() => dykRd(), goPg:a => goPg(a), navGo:a => navGo(a), dykSet:(a, b) => dykSet(a, b), dykRides:() => dykRides(), dykGarmin:() => dykGarmin(), dykInst:() => dykInst(), dykTeam:() => dykTeam(), dykSt:() => dykSt(), dykWeek:() => dykWeek(), wpDyk:a => wpDyk(a), impDyk:() => impDyk(), dykProf:() => dykProf(), dykTrack:() => dykTrack(), dykMm:() => dykMm(), dykVo2:() => dykVo2(), dykVo2g:() => dykVo2g(), dykHg:() => dykHg(), dykHgAb:() => dykHgAb(), dykMor:() => dykMor(), dykTp:() => dykTp(), dykRz:() => dykRz(), dykRzDay:() => dykRzDay(), rzWpDyk:() => rzWpDyk(), coFitDyk:() => coFitDyk(), coAwDyk:() => coAwDyk(), coHrDyk:() => coHrDyk(), dykMf:() => dykMf(), dykEv:() => dykEv(), dykImp:() => dykImp(), dykTss:() => dykTss(), hsDyk:() => hsDyk(), hsDykWz:() => hsDykWz(), hsDykDar:() => hsDykDar(), hsDykAna:() => hsDykAna(), srDyk:() => srDyk(), render:() => render()};
function dykRun(st){
  nvMerk(true); /* F82: gezielter Sprung, „Zurück“ führt zum Ausgangspunkt */
  let m = st.match(/^heroTab\s*=\s*'(\w+)'$/); if (m) { heroTab = m[1]; return; }
  m = st.match(/^(\w+)\((.*)\)$/); const f = m && Object.prototype.hasOwnProperty.call(DYK_FN, m[1]) ? DYK_FN[m[1]] : null;
  if (!f) throw new Error('Unbekannte Tipp-Aktion: ' + st);
  if (m[2].trim() && !/^\s*(null|'[^']*')(\s*,\s*'[^']*')*\s*$/.test(m[2])) throw new Error('Ungültige Argumente: ' + st);
  f(...[...m[2].matchAll(/'([^']*)'/g)].map(x => x[1]));
}
function dykGo(a){ try { track('tipp-genutzt'); } catch (e) { elog(e); } try { String(a || '').split(';').map(x => x.trim()).filter(Boolean).forEach(dykRun); } catch (e) { elog(e); } }
function dykCard(){
  try {
    const st = dykGet(); if (st.off || st.hide === iso(0) || !S.p || (S.plan && hasStarted(S.p) && ['sick', 'inj'].includes((S.plan[todayIdx()] || {}).feel))) return '';
    const t = dykPick(false); if (!t) return '';
    const ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/></svg>';
    const act = DYK.indexOf(t);
    return `<section class="panel p-4" style="border-left:4px solid var(--ice)"><div class="flex items-start gap-3"><span style="color:var(--teal);margin-top:2px">${ICON}</span><div class="min-w-0 flex-1">
      <div class="flex items-center gap-2"><p class="eyebrow flex-1">Wusstest du schon?</p><button class="text-sm" style="color:var(--mute);background:none;border:0;padding:0 2px;min-width:44px;min-height:44px" aria-label="Tipp für heute ausblenden" onclick="dykClose()">${icX()}</button></div>
      ${t.fact ? `<p class="mt-1 text-sm" data-noi18n>${esc(lang() === 'en' ? t.en : t[1])}</p>` : `<p class="mt-1 text-sm">${t[1]}</p>`}
      <div class="mt-3 flex flex-wrap items-center gap-2">${t.fact ? `<button class="btn !w-auto !px-3 !py-1.5 text-sm" onclick="cmpGo('${ja(t.go)}')">${t[2]}</button>` : t[2] ? `<button class="btn !w-auto !px-3 !py-1.5 text-sm" onclick="dykGo(DYK[${ja(act)}][3])">${t[2]}</button>` : ''}<button class="ghost !px-3 !py-1.5 text-sm" onclick="dykNext()">Nächster Tipp</button></div></div></div></section>`;
  } catch (e) { elog(e); return ''; }
}

