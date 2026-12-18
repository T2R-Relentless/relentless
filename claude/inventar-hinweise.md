# Inventar der Texthinweise mit Vorschlag

Stand: Worktree `Relentless-garmin`, Branch `feature/f56-verlauf-vo2` (Version 247), 18.12.2026. Nur Vorschlag, nichts umgesetzt.

## 1. Zusammenfassung

Von den 581 grauen Absätzen sind **353 echte Hinweise** (Rest: Untertitel, Werte, Einheiten, Legenden, Leerzustände, Tipp-Katalog). Vorschlag:

| Kategorie | Anzahl |
|---|---|
| (a) bleibt sichtbar | 103 |
| (b) hinter Info-Knopf | 108 (davon 23 schon heute aufklappbar) |
| (c) Sternchen-Fußnote | 78 |
| (d) entfernen | 64 |

| Bildschirm | a | b | c | d |
|---|---|---|---|---|
| Heute | 34 | 14 | 4 | 13 |
| Woche | 2 | 8 | 4 | 1 |
| Logbuch | 0 | 0 | 7 | 2 |
| Fortschritt (FTP, Leistung, Plan-Check, Saison) | 2 | 19 | 13 | 7 |
| Fortschritt: Leistungsprofil | 1 | 3 | 5 | 2 |
| Fortschritt: VO2max | 3 | 10 | 4 | 0 |
| Fortschritt: Nachtwerte | 9 | 3 | 2 | 0 |
| Einstellungen: Garmin | 8 | 3 | 0 | 4 |
| Einstellungen: Coach | 9 | 5 | 0 | 0 |
| Einstellungen: Pläne und Sicherung | 3 | 3 | 0 | 3 |
| Einstellungen: Datenschutz, Gesundheitshinweis | 4 | 1 | 0 | 1 |
| Einstellungen: Allgemein (Puls, Alter, Zeit, Wetter, Kraft) | 3 | 11 | 7 | 8 |
| Mehr: Export und Extras | 0 | 5 | 3 | 3 |
| Onboarding / Plan anpassen | 5 | 21 | 18 | 16 |
| Reise | 5 | 2 | 5 | 3 |
| Wissen / Ernährung | 2 | 0 | 5 | 1 |
| Dialoge | 13 | 0 | 1 | 0 |

Gezählt sind Fundstellen im Code. Viele erscheinen nur in bestimmten Zuständen, nie alle gleichzeitig.

### Die 10 wichtigsten Streichungen

1. „Geändert wird erst, wenn du zustimmst“ steht an 8 Stellen. Bleibt nur direkt am Vorschlag (`paUi`, `rzPropUi`, `evPropUi`, `impInfoUi`); weg in `rzForm`, `xrCard`, `ppPage` (und in `perfPage` nur noch als Fußnote).
2. „Die Angabe bleibt nur auf deinem Gerät“ und Verwandte (`ageUi`, `cyclePage`, `bkCloudUi`, `rzForm`): weg, einmal als Sternchen bei der Zyklus-Eingabe.
3. Technik in Nutzertexten: „Vermittler dieser App bei Netlify (/api/garmin)“ nach der Verbindung (`gmCard` 25:192), „netlify/functions … Kommandozeile“ (`gmHelp` 25:162), „Hier (in Claude oder lokal) zählt die App nie“ (26:48), „Nur die Zusammenfassung je Fahrt wird geladen“ (43f:202).
4. Anleitung „Lade deine Fahrt hoch (FIT, GPX, TCX, aus Strava …)“ an 4 Stellen (12:157, 13:262, 13:482, 14:146): ein Info-Knopf am Hochladen-Knopf.
5. „Tippe auf eine Übung für Erklärung und Grafik“ dreimal (03:69, 03:120, 30:314) und weitere Tipp-Anweisungen („Tippe die Tage an“, „Tippe auf eine Dauer“, „Tippe auf einen Schritt“).
6. Onboarding: 16 Sätze ohne Information („Daraus baut die App deinen Plan“, „Der Plan richtet sich nach deiner Woche“, „Lässt sich später ändern“, doppelte Pendel-Rechnung, doppelter Test-Hinweis).
7. Einstellungen-Hauptseite: Erklärsätze zu selbsterklärenden Schaltern (Begriffe erklären, Garmin-Tipp, Wusstest du schon, Darstellung).
8. Zweite Fassung von `hgHinweisBox` unter „Deine Daten“ auf der Nachtwerte-Seite (nach Zustimmung): hinter Info-Knopf; doppelter Satz zur Sicherungsdatei mit Gesundheitswerten auf der Sicherungsseite: einmal.
9. Wortgleiche Doppel: Pacing-Grundlage (30:365 = 32:152), „Form ist aus geplanten Einheiten gerechnet“ (32:223 = 11-saison:83), „Ergebnis kannst du am Testtag eintragen“ (06:268 = 24:47), Standard-Pendeltage (16:176 = 16a:389).
10. Heute-Karten: Cloud-Zusatz in der Sicherungserinnerung, „Müde nach der Fahrt? …“, „Dein Empfinden sagt oft mehr …“, „Ein freier Tag ist genauso wertvoll“, „Wieder einschalten: Fortschritt → …“.

### Heikle Fälle (80 Fundstellen, hier nach Thema gebündelt)

Grundsatz: nichts Heikles wird entfernt, außer reine Wiederholungen. Empfehlung je Fall:

- **Zustimmung Nachtwerte (`hgHinweisBox` vor Zustimmung, 25b:263/264):** (a), wortgleich lassen, alle vier Punkte samt Widerrufshinweis.
- **Dieselbe Box nach Zustimmung („Deine Daten“, 25b:280):** (b) Info-Knopf „Was passiert mit meinen Werten?“. Der Knopf „Zustimmung widerrufen“ bleibt sichtbar.
- **Haken „Nachtwerte an den KI-Coach“ (`hgKiSchalter`, 25c:23, zwei Fundstellen):** (a), unverändert. Der Satz „Netlify und Anthropic verarbeiten das in den USA“ ist Teil der Einwilligung und darf nicht als „Technik“ gestrichen werden.
- **Fitness und Verlauf (`coFsKarte`/`coVlKarteTxt`, 48m:437–447; `coVlSetUi`; `coFsSchalter`):** (a), unverändert; „Was genau?“ bleibt Aufklapper und wird technisch auf `infoK` umgestellt.
- **„Was verlässt dabei das Gerät?“ (Pro 48f:318, Push 48e:251):** (b), bleibt vollständig und vor der Zustimmung erreichbar. Beim Push wird tatsächlich auf dem Server gespeichert, Empfänger bleiben genannt.
- **Coach-Seite: „Daten gehen nur mit Pro-Code oder Push raus“ (48d:108), „Pro nutzt eine KI (Anthropic)“ (48f:313):** (a), je ein Satz; stehen vor Eingabe des Codes.
- **Coach-Gedächtnis (48m:462):** (b); Liste und „Löschen“ bleiben sichtbar.
- **Garmin vor dem Verbinden (`gmCard` 25:185, `gtModal` 25:283/289):** (a), aber kürzen: ein Satz „Schlüssel bleibt im Gerät, der Abruf läuft über den Dienst der App an Garmin, dort wird nichts gespeichert“; Netlify, /api/garmin und Sicherungsdatei hinter Info-Knopf. Offene Frage 1.
- **Garmins Bedingungen (`gmBedBox`, `gmBedKarte`, 25c:37/48):** (a), unverändert mit Haken.
- **Garmin nach dem Verbinden (25:192):** (b); (d) wäre vertretbar, weil es in der Datenschutzerklärung steht. Im Zweifel (b).
- **Löschen/Widerruf/Zurücksetzen (`gmWipeUi` 25:156, `hgWiderrufUi` 25b:257, Gefahrenzone 46:305):** (a), unverändert.
- **Sicherungsdatei mit Gesundheitswerten bzw. Garmin-Schlüssel (29:184, 29:187):** (a), einmal je Seite; zweite Fundstelle im Cloud-Abschnitt (29:248) weg.
- **Statistik (`trAskModal` 26:38/39, `privSettings` 26:46/48):** (a), unverändert. Der Einleitungsabsatz 26:45 (doppelt zur Datenschutzerklärung): ein Satz plus Link sichtbar, Rest (b).
- **Wetter: „Wetter von Open-Meteo“ (23:121):** (a) für die Nennung des Empfängers; es ist die einzige Stelle vor „Meinen Standort verwenden“. Rechenweg (b). Offene Frage 2.
- **„Frag den Coach“: „Gesundheitliches bitte über Wie geht es dir heute?“ (48g:1188):** (a), kurz lassen; hält Gesundheitsangaben von der KI fern.
- **Zyklus: „Angaben bleiben nur auf deinem Gerät“ (15:314, 15:331):** einmal (c) bei der Eingabe, die Wiederholung (d). Bei Alter (05:129) (d).
- **Gesundheitswarnungen (Gesundheitshinweis, Hitze, Überlastung, Neck Check, „Wieder gesund“, Maximaltest, Betablocker, REDs, Melatonin, „Kein Ersatz für ärztlichen Rat“, Schmerzen bei Kraft, Sicherheitssätze des Coachs):** alle (a), unverändert. Nur Quellenangaben daran (DGSP/ESC, IOC) nach (b).
- **„Kein Medizinprodukt, keine Entwarnung“ bei Atmung/SpO2 (25b:278):** (a); Sternchen am Wert wäre zulässig, entfernen nicht.
- **Plan-Check: „Gewicht nur reduzieren, wenn gesundheitlich sinnvoll“ (11:330):** (a) für diesen Satz, „Prognosen sind Schätzungen“ nach (c).
- **Automatische Entlastung (`aeWas` 48i:170, Schalter 48d:105):** (a): einzige Planänderung ohne vorherige Zustimmung (F42), Grund und „Rückgängig“ müssen sichtbar bleiben.
- **„Plan ändert die App nur auf deinen Wunsch“ (19:242, 30:233):** einmal als Fußnote (c), Doppel (d). Ist eine Zusage, kein Einwilligungstext.

### Die 5 Bildschirme mit den meisten dauernd sichtbaren Hinweisen

„Dauernd sichtbar“ = nicht hinter einem Aufklapper. Nach dem Vorschlag bleiben nur die (a)-Texte sichtbar; Fußnoten stehen klein am Ende der Karte.

| Bildschirm | heute sichtbar | danach sichtbar (a) | dazu Fußnoten (c) |
|---|---|---|---|
| Heute | 61 | 33 | 4 |
| Onboarding / Plan anpassen | 59 | 5 | 18 |
| Fortschritt (FTP, Leistung, Plan-Check, Saison) | 35 | 2 | 13 |
| Einstellungen: Allgemein (Puls, Alter, Zeit, Wetter, Kraft) | 29 | 3 | 7 |
| Einstellungen: Garmin | 15 | 8 | 0 |

Gesamt: heute 329 sichtbare Hinweis-Fundstellen, danach 102 sichtbar und 78 Fußnoten. Auf „Heute“ sind die meisten (a)-Texte zustandsabhängige Warnungen und Rückgängig-Zeilen; im Normalfall steht dort danach kein Dauerhinweis.

### Offene Fragen (nicht geraten)

1. Darf der Garmin-Text vor dem Verbinden (25:185, 25:283) gekürzt werden, wenn der volle Datenweg hinter einem Info-Knopf direkt daneben steht? Er ist Teil der Information vor der Verbindung; die Kürzung braucht ein ausdrückliches Ja.
2. Standort für das Wetter: Vor „Meinen Standort verwenden“ steht nur „Wetter von Open-Meteo“ im Fließtext. Soll das so bleiben oder ein eigener kurzer Satz werden? Das wäre ein neuer Text, kein Streichen.
3. Gilt „Sternchen-Fußnote“ auch für medizinische Vorbehalte (SpO2, „ersetzt keine ärztliche Untersuchung“ in der Fahrten-Analyse), oder bleiben diese in normaler Größe?
4. `bkHintV1` (22:5) sieht nach einer abgelösten Fassung von `bkHint` aus; vor der Umsetzung prüfen, ob sie noch erreichbar ist.

## 2. Vollständige Tabelle je Bildschirm

Spalte „klappt“: steht schon heute in einem `<details>`. Spalte „heikel“: G = Gesundheit, Z = Zustimmung, D = Datenschutz.

### Heute (a 34, b 14, c 4, d 13)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `06-sicherheit-belastung.js:9` | `hlthCard` | Bevor du loslegst: ersetzt keine ärztliche Beratung, Warnzeichen, Fieber | a | G |  | einmalig bis „Verstanden“; unverändert |
| `06-sicherheit-belastung.js:8` | `hlthBody` | Grundlage: DGSP-Empfehlung und ESC-Leitlinie Sportkardiologie 2020 | b |  |  | Quelle hinter Info-Knopf |
| `25c-gesundheit-ki-bedingungen.js:48` | `gmBedKarte` | Garmin sieht den Schlüssel nur für eigenen Gebrauch vor, kann sperren | a | Z |  | Bestätigung offen; unverändert |
| `25c-gesundheit-ki-bedingungen.js:49` | `gmBedKarte` | Bis du bestätigst, holt die App keine Fahrten und Werte | a | Z |  | Folge der fehlenden Bestätigung |
| `06-hitze.js:12` | `heatCard` | Heute wird es heiß: früh fahren, trinken, bei Schwindel abbrechen | a | G |  | Warnung; unverändert |
| `06-sicherheit-belastung.js:29` | `ovlCard` | Viel Belastung, wenig Erholung … sprich mit Ärztin oder Arzt | a | G |  | Warnung; unverändert |
| `06-fitness-checks.js:179` | `(Testschritt)` | Vor erstem Maximaltest: Vorerkrankungen ärztlich abklären, Abbruch bei Brustschmerz | a | G |  | steht im Ablauf der Testeinheit |
| `38-gewicht-ftp.js:61` | `hkHomeCard` | App rechnet mit Schätz-FTP, Intervalle bis zum Check nach Gefühl | c |  |  | auf einen Satz mit Stern am Wert kürzen |
| `38-gewicht-ftp.js:61` | `hkHomeCard` | Auch dein Gewicht ist ein Standardwert, Prognose hängt davon ab | c |  |  | mit dem Satz davor zu einer Fußnote |
| `29-datensicherung.js:212` | `bkHint` | Sicherung ist N Tage alt, speichere eine Sicherungsdatei | a |  |  | Speicherwarnung |
| `29-datensicherung.js:212` | `bkHint` | Liegt die Datei in eigener Cloud, lädst du sie woanders | d |  |  | steht ausführlich unter Pläne und Sicherung |
| `22-einstellungen-befinden-pendeln.js:5` | `bkHintV1` | Deine Pläne liegen nur in diesem Browser, speichere Sicherung | a |  |  | ältere Fassung von bkHint; bei Umsetzung prüfen, ob noch erreichbar |
| `30-seitenstruktur.js:192` | `zxNoteHtml` | Plan seit Zwift-Export geändert, alte Workouts ersetzen | a |  |  | Folgewarnung |
| `12-fahrten-hochladen.js:9` | `startNow` | Bis zum Start ist alles Vorschau, abhaken geht noch nicht | b |  |  | Titel „Plan startet am“ genügt sichtbar |
| `48i-auto-entlastung.js:170` | `aeWas` | Kleine Entlastungen übernimmt die App selbst; abschaltbar unter Einstellungen | a | Z |  | Grund der automatischen Änderung mit Rückgängig (F42) |
| `48n-coach-planaenderung.js:306` | `coPuUndoUi` | Heute vom Coach geändert. Rückgängig geht bis heute Abend | a |  |  | Rückgängig |
| `48k-coach-antwort.js:724` | `coAwUndoZeile` | Rückgängig geht noch unter Einstellungen → Pläne und Sicherung | a |  |  | Rückgängig |
| `48k-coach-antwort.js:779` | `coIllUi` | „Wieder gesund“: nur wenn du 24 Stunden fieberfrei bist | a | G |  |  |
| `48k-coach-antwort.js:825` | `coRpeUi` | Gemessen an dem, was die Einheit verlangt | d |  |  | selbstverständlich |
| `48g-coach-wunsch.js:1188` | `coWuUi` | Gesundheitliches bitte über „Wie geht es dir heute?“. Noch N Fragen | a | D |  | hält Gesundheitsangaben von der KI fern; kurz lassen |
| `48g-coach-wunsch.js:1189` | `coWuUi` | Frag nach Übungsfolge; Fragen zum Plan brauchen den Pro-Code | b |  |  |  |
| `48m-coach-verlauf.js:437` | `coVlKarteTxt / coFsKarte` | Neu: Coach vergleicht mit früher; schickt Monatswerte, Fahrt-Kennzahlen an KI | a | Z |  | Text vor Zustimmung; unverändert |
| `48m-coach-verlauf.js:439` | `coVlKarteTxt` | Nicht dabei: Datum, Ort, Namen, Ruhepuls, HRV, Schlaf, Gewicht | a | Z |  | Teil des Zustimmungstexts |
| `48m-coach-verlauf.js:440` | `coVlKarteTxt` | Aufklapper „Was genau?“: Felder, Empfänger, Fristen, Widerruf | a | Z | ja | bleibt als Aufklapper am Zustimmungstext; künftig infoK |
| `48m-coach-verlauf.js:447` | `coVlKarteTxt` | Ohne Zustimmung bleibt alles wie bisher | a | Z |  |  |
| `48j-coach-fit-puls.js:226` | `coHrInfo` | Aufklapper „Wie rechnet die App das?“ (Puls-Einordnung) | b |  | ja | vorhanden; auf infoK umstellen |
| `48j-coach-fit-puls.js:228` | `coHrInfo` | Kein Ersatz für ärztlichen Rat. Bei Brustschmerz … aufhören | a | G |  | unverändert sichtbar |
| `48m-coach-verlauf.js:408` | `coW5MehrUi` | Sicherheitssätze der Coach-Antwort (immer sichtbar) | a | G |  | bewusst nie im Aufklapper |
| `48m-coach-verlauf.js:407` | `coW5MehrUi` | Aufklapper „Ausführlicher“ zur Coach-Antwort | b |  | ja | vorhanden |
| `22-einstellungen-befinden-pendeln.js:242` | `feelBox` | Einheit von heute bleibt / App passt an, jederzeit zurücknehmbar | a |  |  | Folge und Rückgängig |
| `22-einstellungen-befinden-pendeln.js:246` | `feelBox` | Dann passt die App genauer an. Du warst vor Kurzem krank | a | G |  | Satz 1 kann entfallen |
| `22-einstellungen-befinden-pendeln.js:246` | `feelBox` | Müde nach der Fahrt? Sag es dem Coach unter „Wie war’s?“ | d |  |  | Querverweis |
| `22-einstellungen-befinden-pendeln.js:247` | `feelBox` | Faustregel bei Erkältung (Neck Check) … ärztlich abklären lassen | a | G |  | Warnsätze sichtbar; Quelle IOC 2016 hinter Info-Knopf |
| `19-leistungsanalyse.js:199` | `morCard` | Am besten direkt nach dem Aufwachen, liegend, jeden Tag gleich | b |  |  | Messhinweis |
| `19-leistungsanalyse.js:199` | `morCard` | Wieder einschalten: Fortschritt → FTP und Leistung → Morgenwerte | d |  |  |  |
| `13-fahrt-bewertung.js:456` | `exeBody` | Dein Empfinden sagt oft mehr als die Messwerte | d |  |  |  |
| `13-fahrt-bewertung.js:482` | `exeBlock` | Lade deine Fahrt hoch (FIT, GPX, TCX, z. B. Strava …) | b |  |  | Knopf „Fahrt hochladen“ genügt; vierte Fundstelle derselben Anleitung |
| `13-fahrt-bewertung.js:474` | `exeBlock` | An Pendeltagen zwei Fahrten: Hin- und Rückweg einzeln hochladen | b |  |  |  |
| `13-fahrt-bewertung.js:415` | `exeHrKurz` | Aufklapper „Wie bewertet die App den Puls?“ | b |  | ja | vorhanden |
| `17-export-garmin-fit.js:105` | `saveFile` | Zwift: .zwo in Dokumente/Zwift/Workouts kopieren, Leistung in Prozent | b |  |  | erscheint nach Export |
| `17-export-garmin-fit.js:105` | `saveFile` | Garmin-Leistungsziele sind absolute Watt zum Exportzeitpunkt, neu exportieren | b |  |  |  |
| `17-export-garmin-fit.js:153` | `dayCard` | Fahr heute wenn möglich mit Bahn oder Auto zur Arbeit | a |  |  | Teil der Tagesempfehlung nach Planänderung |
| `17-export-garmin-fit.js:167` | `dayCard` | An diesem Tag zwei Teile. Tippe auf einen Teil | d |  |  | Reiter sind erkennbar |
| `23-wetter-kleidung.js:102` | `cloBox` | Mit deinem Ort zeigt die App die Kleidung zur Vorhersage | b |  |  |  |
| `23-wetter-kleidung.js:110` | `cloBox` | Kleidungstipps nach dem Radklamotten-Guide von pedalieri.de | b |  |  | Quelle; steht auch in den Einstellungen |
| `46-wissen-ernaehrung.js:214` | `fuelTip` | Mengen grob für X kg. Mehr dazu unter Wissen | c |  |  |  |
| `03-mobilitaet-kraft.js:121` | `strBlock` | Bewegung vor Gewicht, bei Schmerzen abbrechen | a | G |  | Satz 2 (Radeinheit bleibt unverändert) entfällt |
| `03-mobilitaet-kraft.js:69` | `mobBlock` | Tippe auf eine Übung für Erklärung und Grafik | d |  |  | derselbe Satz dreimal (auch :120, 30-seitenstruktur.js:314) |
| `03-mobilitaet-kraft.js:120` | `strBlock` | Tippe auf eine Übung für Erklärung und Grafik | d |  |  | Wiederholung |
| `02-uebungen-lexikon.js:152` | `exBText` | Tippe auf einen Schritt, um das Bild anzuhalten | d |  |  |  |
| `02-uebungen-lexikon.js:171` | `exModal` | Die Animation zeigt den Ablauf vereinfacht. Technik vor Gewicht | d |  |  |  |
| `42-uebungssequenz.js:584` | `sqCfgUi` | Der Takt ist eine Orientierung, mach im eigenen Tempo | d |  |  |  |
| `42-uebungssequenz.js:609` | `sqView` | Gerät hält Bildschirm nicht an, automatische Sperre verlängern | a |  |  | nur wenn die Funktion fehlt; handlungsrelevant |
| `42-uebungssequenz.js:595` | `sqLater` | Sequenz lässt sich in der Woche der Einheit starten | c |  |  | Grund für gesperrten Knopf |
| `43d-mehrere-fahrten.js:406` | `mfMenuUi` | Die Fahrt bleibt unverändert. Jede Änderung lässt sich rückgängig machen | a |  |  | Rückgängig |
| `43d-mehrere-fahrten.js:435` | `mfDayCard` | Mehrere Fahrten passen ähnlich; Wahl der App gilt vorläufig | a |  |  | offene Entscheidung |
| `43d-mehrere-fahrten.js:439` | `mfDayCard` | Belastung zählt für alle Fahrten, Zuordnung entscheidet nur Erfüllung | b |  |  |  |
| `43d-mehrere-fahrten.js:413` | `mfRideBlock` | Neu bewertet nach Änderung der Zuordnung (vorher …) | a |  |  | Grund einer Änderung |
| `43-kommende-wochen.js:58` | `woCtl` | Deine Variante passt nicht mehr zur Einheit, neue wählen | a |  |  | Grund |
| `43-kommende-wochen.js:59` | `woCtl` | Deine Variante wurde an die geänderte Einheit angepasst | a |  |  | Grund |
| `40-anpassung-zustimmung.js:73` | `paUi` | Geändert wird erst, wenn du zustimmst. 10 Minuten rückgängig | a | Z |  | Leitsatz am Vorschlag; hier bleibt er |
| `40-anpassung-zustimmung.js:67` | `paUi` | Vorschlag nicht mehr aktuell: Plan hat sich geändert | a |  |  | Fehlermeldung |
| `40-anpassung-zustimmung.js:105` | `rdExtraUi` | Ein freier Tag ist genauso wertvoll | d |  |  |  |
| `40-anpassung-zustimmung.js:152` | `rdToggleUi` | Gilt ab nächster Woche, die laufende Woche bleibt | a |  |  | Folge |
| `39-varianten.js:179` | `vaModal` | Alle Profile auf derselben Zeitachse, Farben nach Zone | d |  |  |  |

### Woche (a 2, b 8, c 4, d 1)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `16-dashboard-woche.js:173` | `(Tage sperren)` | Sperre Tage: Einheit rutscht auf freien Tag, Pendeln schaltbar | b |  |  |  |
| `16-dashboard-woche.js:176` | `(Tage sperren)` | Standard-Pendeltage: … Ein Stern markiert Abweichungen | c |  |  | ist schon eine Stern-Legende |
| `16a-woche-planen.js:389` | `wpTail` | Standard-Pendeltage: … Am Wochenende kein Pendeln | d |  |  | Wiederholung von 16:176 |
| `16a-woche-planen.js:407` | `wpCard` | Vorschau: nächste Woche wird noch aktualisiert, Änderungen bleiben | b |  |  |  |
| `43d-mehrere-fahrten.js:474` | `mfOldCard` | Seit diesem Update sucht die App die passendste Fahrt; ältere Tage nur mit Zustimmung | a | Z |  | auf den Zustimmungssatz kürzen, Update-Geschichte weg |
| `30-seitenstruktur.js:462` | `xrCard` | Fahrten ohne geplante Einheit; Vorschlag nur mit Zustimmung | b |  |  | Zustimmungssatz steht am Vorschlag selbst |
| `13-fahrt-bewertung.js:262` | `exeList` | Lade zu jeder Einheit die gefahrene Fahrt hoch (Strava …) | b |  |  | Export-Anleitung steht viermal in der App |
| `12-fahrten-hochladen.js:157` | `uploadCard` | Lade Fahrten als Datei hoch, App gleicht mit Plan ab | b |  |  | mit :160 zu einem Info-Knopf |
| `12-fahrten-hochladen.js:160` | `uploadCard` | Aufklapper „Woher bekomme ich die Dateien?“ | b |  | ja | vorhanden |
| `08-zwischenevents.js:109` | `subsCard` | A-Event: Tapering davor … B-Rennen … C-Rennen … | b |  |  |  |
| `11-plan-check-ziel.js:330` | `checkCard` | Prognosen sind Schätzungen. Gewicht nur reduzieren, wenn gesundheitlich sinnvoll | a | G |  | Satz 1 als Sternchen, Gewichtssatz bleibt sichtbar |
| `11-plan-check-ziel.js:324` | `checkCard` | Grobe Schätzung: mit Fitness-Check und Gewicht genauer | c |  |  |  |
| `11-plan-check-ziel.js:297` | `levHtml` | Annahme: +x % Dauerleistung (je Renntag-Hebel) | c |  |  |  |
| `11-plan-check-ziel.js:298` | `levHtml` | Aufklapper „Woher die Annahmen kommen“ | b |  | ja | vorhanden |
| `11-saison-check.js:83` | `seasonCheckHtml` | Dieselben Werte wie Saisonübersicht; Form aus geplanten Einheiten gerechnet | c |  |  | Satz 1 entfällt |

### Logbuch (a 0, b 0, c 7, d 2)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `36-logbuch.js:98` | `lbPage` | Alle Fahrten, neueste zuerst. Bewertungen bleiben nach Planwechsel | d |  |  |  |
| `36-logbuch.js:97` | `lbPage` | TSS (geschätzt) | c |  |  | schon kurz; als Stern |
| `36-logbuch.js:118` | `lbRidePage` | FTP verwendet: geschätzt (vor deinem FTP-Verlauf) | c |  |  |  |
| `36-logbuch.js:128` | `lbRidePage` | Für diese Fahrt gibt es keine Bewertung (vor Planstart) | c |  |  |  |
| `27c-leistungsprofil.js:440` | `mmRideBlock` | Diese Fahrt zählt nicht für deine Bestwerte | c |  |  |  |
| `27c-leistungsprofil.js:440` | `mmRideBlock` | Aus älteren Daten, nur einzelne Dauern | c |  |  |  |
| `27-grafiken.js:131` | `vzZones` | Puls-Zonen (grob, aus der maximalen Herzfrequenz) | c |  |  |  |
| `27-grafiken.js:149` | `vzPbCard` | Höchste Durchschnittsleistung aus hochgeladenen Fahrten … | d |  |  |  |
| `27b-strecke.js:177` | `trkBlock` | Höhenmeter „laut Gerät“ | c |  |  |  |

### Fortschritt (FTP, Leistung, Plan-Check, Saison) (a 2, b 19, c 13, d 7)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `30-seitenstruktur.js:221` | `ppPage` | Nach diesem Wert richten sich alle Wattbereiche; Check am genauesten | b |  |  |  |
| `30-seitenstruktur.js:233` | `ppPage` | Analysen nutzen alle Fahrten. Plan ändert sich nur auf Wunsch | d |  |  | wortgleich mit 19:242 |
| `19-leistungsanalyse.js:242` | `perfPage` | Aus allen Fahrten … Plan ändert die App nur auf Wunsch | c | Z |  | einmal als Fußnote lassen (Zusage, keine Zustimmung) |
| `19-leistungsanalyse.js:139` | `ftpAoList` | Markiere Fahrten am Limit, dann wird der FTP genauer | b |  |  |  |
| `19-leistungsanalyse.js:146` | `ftpText` | Aufklapper „Warum nicht einfach die Bestwerte?“ | b |  | ja | vorhanden |
| `19-leistungsanalyse.js:150` | `ftpText` | Aufklapper „Wie wird hochgerechnet?“ | b |  | ja | vorhanden |
| `19-leistungsanalyse.js:152` | `ftpText` | Sicher erreicht …; echter FTP liegt wahrscheinlich höher | c |  |  |  |
| `19-leistungsanalyse.js:156` | `ftpText` | Tipp: Fitnesstest wählen oder Fahrt als Vollgas markieren | d |  |  |  |
| `19-leistungsanalyse.js:201` | `morCard` | Trag morgens Ruhepuls und HRV ein; nach zwei Wochen Normalbereich | b |  |  |  |
| `19-leistungsanalyse.js:204` | `morCard` | Grundlage: HRV-gesteuertes Training (Int J Sports Med 2023) | b |  |  | Quelle |
| `19-leistungsanalyse.js:221` | `perfPage` | Für einen Vorschlag ist die Schätzung noch zu unsicher | c |  |  |  |
| `19-leistungsanalyse.js:224` | `perfPage` | x Min.: nicht ausgefahren, nicht berücksichtigt | c |  |  |  |
| `19-leistungsanalyse.js:226` | `perfPage` | Aufklapper „Wie wird das berechnet?“ (Critical Power) | b |  | ja | vorhanden |
| `19-leistungsanalyse.js:227` | `perfPage` | Dafür braucht die App mindestens 4 lockere Fahrten ab 60 Min. | b |  |  |  |
| `19-leistungsanalyse.js:230` | `perfPage` | N Fahrten über 25 °C nicht berücksichtigt (Hitze) | c |  |  |  |
| `19-leistungsanalyse.js:231` | `perfPage` | Aufklapper „Wie wird das berechnet?“ (Effizienz) | b |  | ja | vorhanden |
| `19-leistungsanalyse.js:232` | `perfPage` | Dafür braucht es lange Fahrten mit etwa 15 kJ pro kg | b |  |  |  |
| `19-leistungsanalyse.js:235` | `perfPage` | Aufklapper „Warum ist das wichtig?“ (Durability) | b |  | ja | vorhanden |
| `19-leistungsanalyse.js:236` | `perfPage` | Bewerte Einheiten mit 1 bis 10; ab zwei Wochen Vergleich | b |  |  |  |
| `19-leistungsanalyse.js:240` | `perfPage` | Aufklapper „Wie wird das berechnet?“ (Session-RPE) | b |  | ja | vorhanden |
| `20-startseite-mehr.js:181` | `progCard` | Der Korridor zeigt, wo dein FTP liegen sollte | b |  |  |  |
| `06-fitness-checks.js:300` | `msPage` | Korridor aus FTP-Prognose (Faustmodell) plus ±2 % Messtoleranz | c |  |  |  |
| `06-fitness-checks.js:249` | `testRes` | Übernehmen heißt: alle Wattvorgaben passen sich um x % an | a |  |  | Folge vor Übernahme |
| `06-fitness-checks.js:268` | `testBox` | Das Ergebnis kannst du am Testtag hier eintragen | d |  |  | auch 24-ohne-leistungsmesser.js:47 |
| `24-ohne-leistungsmesser.js:47` | `npTestBox` | Das Ergebnis kannst du am Testtag hier eintragen | d |  |  | Wiederholung |
| `24-ohne-leistungsmesser.js:40` | `npTestBox` | Niedrigerer Schwellenpuls ist nicht automatisch ein Rückschritt | b |  |  |  |
| `38-gewicht-ftp.js:139` | `wfPage` | Neue FTP rechnet kommende Einheiten neu, vergangene behalten Wert | a |  |  | Folge vor Änderung |
| `27-grafiken.js:427` | `vzForm` | Fitness (CTL) … Ermüdung (ATL) … Form (TSB) … | b |  |  | überlange Legende |
| `27-grafiken.js:428` | `vzForm` | Geschätzt aus TSS; fehlen Fahrten, liegt Fitness höher | c |  |  |  |
| `11-plan-check-ziel.js:363` | `tgtSugHtml` | Grundlage: FTP … W bei … kg | c |  |  |  |
| `32-uebersicht-saison.js:106` | `epPage` | Die Balken zeigen Ausdauer, lange Anstiege, Sprint … | b |  |  | überlange Legende |
| `32-uebersicht-saison.js:120` | `epPage` | Ohne Höhenmeter geschätzt, beim Event eintragen | c |  |  |  |
| `32-uebersicht-saison.js:138` | `efOverview` | Jedes Event bekommt eine eigene Strategie … | d |  |  |  |
| `32-uebersicht-saison.js:152` | `efPacePage` | Grundlage: haltbarer Anteil der FTP (IF ≈ 1 − 0,10 · ln Std.) | b |  |  |  |
| `30-seitenstruktur.js:365` | `evFuelPage` | Steht auch am Eventtag … Grundlage: haltbarer Anteil der FTP | d |  |  | wortgleich mit 32:152 |
| `32-uebersicht-saison.js:220` | `evSeasonPage` | Für Zielzeit braucht die App Distanz/Höhenmeter, schätzt sie nicht | c |  |  |  |
| `32-uebersicht-saison.js:223` | `evSeasonPage` | Form ist aus geplanten Einheiten gerechnet (Formkurve) | d |  |  | Wiederholung von 11-saison-check.js:83 |
| `32-uebersicht-saison.js:224` | `evSeasonPage` | Zielzeit und Pacing rechnen mit erwarteter FTP; Windschatten je Art | b |  |  |  |
| `32-uebersicht-saison.js:225` | `evSeasonPage` | Modell: Martin et al. 1998, etwa ±10 %; Faustmodell | c |  |  |  |
| `43e-events-bearbeiten.js:325` | `evCard` | Prognose aus deiner FTP und dem Planverlauf bis dahin | c |  |  |  |
| `43e-events-bearbeiten.js:326` | `evCard` | Richtwerte, abhängig von Feld, Strecke und Tagesform | c |  |  |  |

### Fortschritt: Leistungsprofil (a 1, b 3, c 5, d 2)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `27c-leistungsprofil.js:346` | `mmPage` | Mit Garmin verbunden lädt die App die Fahrten vollständig nach | d |  |  |  |
| `27c-leistungsprofil.js:348` | `mmPage` | Ohne Wert in diesem Zeitraum (graue Achse): … | c |  |  |  |
| `27c-leistungsprofil.js:356` | `mmDetail` | Tippe auf eine Dauer für Wert, Datum und Fahrt | d |  |  |  |
| `27c-leistungsprofil.js:362` | `mmDetail` | Abgeleitet: mindestens so viel; genauer Wert fehlt | c |  |  |  |
| `27c-leistungsprofil.js:367` | `mmCatsUi` | Braucht eine Fahrt über 90 Minuten mit Leistungsdaten | c |  |  |  |
| `27c-leistungsprofil.js:373` | `mmCatsUi` | Stufen 1–6 nach W/kg, Vergleichsgruppe …; Ausdauer: Anteil … | b |  |  | in mmInfo aufnehmen |
| `27c-leistungsprofil.js:384` | `mmFtpUi` | Übernehmen speichert Schnappschuss (10 Min. Rückgängig), neue Werte ab jetzt | a |  |  | Folge und Rückgängig |
| `27c-leistungsprofil.js:386` | `mmFtpUi` | Aus Bestwerten der letzten 8 Wochen. App ändert FTP nie selbst | c |  |  |  |
| `27c-leistungsprofil.js:389` | `mmInfo` | Aufklapper „Wie wird das berechnet?“ | b |  | ja | vorhanden |
| `27c-leistungsprofil.js:415` | `mmFillUi` | N Garmin-Fahrten ohne vollständige Kurve; App lädt einzeln nach | b |  |  | Knopf mit Zahl genügt |
| `27c-leistungsprofil.js:416` | `mmFillUi` | N ältere Fahrten haben nur einzelne Bestwerte | c |  |  |  |

### Fortschritt: VO2max (a 3, b 10, c 4, d 0)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `27d-vo2max.js:322` | `vo2Page` | Vergleich: FRIEND-Register (Kaminsky 2017); Radsport: Jurov 2023 | b |  |  | Quelle |
| `27d-vo2max.js:324` | `vo2Page` | Letzter gültiger Test vor mehr als 8 Wochen | c |  |  |  |
| `27d-vo2max.js:326` | `vo2Page` | Aufklapper „So läuft der Test“ | b |  | ja | vorhanden |
| `27d-vo2max.js:330` | `vo2Page` | ml/kg/min hängt vom Gewicht ab; l/min unabhängig | b |  |  |  |
| `27d-vo2max.js:330` | `vo2Page` | Kreuze: Garmins Schätzung; solche Schätzungen weichen ab | c |  |  |  |
| `27d-vo2max.js:347` | `vo2Coach` | Richtwerte der App (85 %/75 %), keine belegten Grenzen | c |  |  |  |
| `27d-vo2max.js:352` | `vo2CalUi` | Feldwert neben Laborwert: App korrigiert 12 Monate | b |  |  |  |
| `27d-vo2max.js:357` | `vo2FormUi` | Wert in Garmin Connect unter Leistungswerte; stimmt nur mit HFmax | b |  |  |  |
| `27d-vo2max.js:364` | `vo2Info` | Aufklapper „Wie genau ist das?“ | b |  | ja | vorhanden |
| `27e-vo2-fahrten.js:310` | `vo2rFillUi` | Garmin bremst gerade. Die App wartet … Sek. | a |  |  | Statusmeldung |
| `27e-vo2-fahrten.js:317` | `vo2rFillUi` | N Fahrten der letzten 6 Monate noch nicht geprüft | b |  |  | Knopf mit Zahl genügt |
| `27e-vo2-fahrten.js:318` | `vo2rFillUi` | App lädt gerade andere Fahrten von Garmin, danach hier | a |  |  | Statusmeldung |
| `27e-vo2-fahrten.js:328` | `vo2rUi` | Betablocker: Trend aus; Fragen zu Medikamenten an Ärztin/Arzt | a | G |  | unverändert |
| `27e-vo2-fahrten.js:329` | `vo2rUi` | Aufklapper „Wie wird das berechnet?“ (Trend aus Fahrten) | b |  | ja | vorhanden |
| `27e-vo2-fahrten.js:337` | `vo2rUi` | So bestimmst du die HFmax: höchster Puls aus Rampentest … | b |  |  |  |
| `27e-vo2-fahrten.js:343` | `vo2rUi` | Trend aus N gleichmäßigen Fahrten der letzten 6 Wochen · Schätzung | c |  |  |  |
| `43f-tss-historie.js:169` | `vo2HistUi` | N ältere Fahrten kommen in Frage; App lädt nur diese | b |  |  |  |

### Fortschritt: Nachtwerte (a 9, b 3, c 2, d 0)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `25b-gesundheit-ansicht.js:261` | `hgSeite` | Schlaf, HFV, Ruhepuls aus Garmin, verglichen mit deinem Normalbereich | b |  |  | vor Zustimmung sichtbar lassen, danach Info-Knopf |
| `25b-gesundheit-ansicht.js:263` | `hgSeite / hgHinweisBox` | „Bevor du zustimmst“: Schlüssel-Bedingungen, Datenweg, Speicherort, Wirkung auf Plan | a | Z |  | Text vor Zustimmung; unverändert, alle vier Punkte |
| `25b-gesundheit-ansicht.js:264` | `hgSeite` | Garmin-Uhr nötig; App liest nur; Zustimmung jederzeit widerrufbar | a | Z |  | Widerrufshinweis vor Zustimmung |
| `25b-gesundheit-ansicht.js:265` | `hgSeite` | Garmin ist noch nicht verbunden; danach unter Einstellungen verbinden | a |  |  |  |
| `25b-gesundheit-ansicht.js:280` | `hgSeite / hgHinweisBox` | „Deine Daten“: dieselben vier Punkte nach erteilter Zustimmung | b | D |  | Datenweg nach Zustimmung hinter Info-Knopf; Widerruf-Knopf bleibt sichtbar |
| `25b-gesundheit-ansicht.js:257` | `hgWiderrufUi` | Widerrufen? App löscht alle Werte; alte Sicherungsdateien enthalten sie weiter | a | D |  | Folgen vor Löschen; unverändert |
| `25c-gesundheit-ki-bedingungen.js:23` | `hgKiSchalter` | Einschätzung als Wort an KI-Coach; Netlify und Anthropic in USA | a | Z |  | Einwilligungstext am Haken; unverändert, Empfänger müssen genannt bleiben |
| `25b-gesundheit-ansicht.js:242` | `hgErkl` | Aufklapper „Wie wird das berechnet?“ inkl. „keine Diagnose, kein Medizinprodukt“ | b | G | ja | vorhanden; medizinischer Vorbehalt steht nur dort |
| `25b-gesundheit-ansicht.js:271` | `hgSeite` | Stress und Body Battery schätzt Garmin; zählen nicht mit | c |  |  |  |
| `25b-gesundheit-ansicht.js:278` | `hgSeite` | Nur zur Ansicht … Atmung und SpO2: kein Medizinprodukt, keine Entwarnung | a | G |  | als Sternchen möglich, aber nicht entfernen |
| `25b-gesundheit-ansicht.js:267` | `hgSeite` | Deine Werte weichen heute deutlich ab: Fühlst du dich krank? | a | G |  |  |
| `25b-gesundheit-ansicht.js:268` | `hgSeite` | Garmin liefert weder Schlaf noch HFV; Uhr nachts tragen | a |  |  | Fehlermeldung |
| `25b-gesundheit-ansicht.js:262` | `hgSeite` | Gesundheitswerte gibt es nur in der Web-App | a |  |  | Fehlermeldung |
| `25b-gesundheit-ansicht.js:222` | `hgZeile` | Normalbereich im Aufbau: n von 14 Nächten | c |  |  |  |

### Einstellungen: Garmin (a 8, b 3, c 0, d 4)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `25-garmin-connect.js:185` | `gmCard` | Schlüssel nur auf diesem Gerät; Abruf über Vermittler bei Netlify (/api/garmin) … | a | D |  | steht vor dem Verbinden: ein Satz sichtbar, Technik (Netlify, /api/garmin, Sicherungsdatei) hinter Info-Knopf |
| `25c-gesundheit-ki-bedingungen.js:37` | `gmBedBox` | Hinweis zu Garmins Bedingungen mit Haken „Gelesen“ | a | Z |  | unverändert (auch im Dialog 25:290 und in der Claude-Fassung 25:199) |
| `25-garmin-connect.js:192` | `gmCard` | Schlüssel liegt nur auf diesem Gerät; Abruf über Vermittler (/api/garmin) | b | D |  | Datenweg nach Verbindung; steht in der Datenschutzerklärung, daher auch (d) vertretbar |
| `25-garmin-connect.js:191` | `gmCard` | Neue Radfahrten werden beim Öffnen automatisch übernommen und bewertet | d |  |  | „Zuletzt abgeglichen“ bleibt |
| `25-garmin-connect.js:156` | `gmWipeUi` | Trennen? Gelöscht werden Schlüssel, Stand, Gesundheitswerte; bei Garmin widerrufen | a | D |  | Folgen vor Löschen; unverändert |
| `25c-gesundheit-ki-bedingungen.js:48` | `gmBedKarte(inSet)` | Garmins Bedingungen (ganzer Text) bei offener Bestätigung | a | Z |  | unverändert |
| `25-garmin-connect.js:177` | `gmCard` | Lade Fahrten als Datei hoch: connect.garmin.com öffnen … | b |  |  |  |
| `25-garmin-connect.js:194` | `gmCard` | Garmin sperrt Zugriffe aus Webseiten, deshalb Erweiterung in Claude-Desktop | d |  |  | Technik; nur Claude-Fassung |
| `25-garmin-connect.js:199` | `gmCard` | Die Erweiterung liest nur, schreibt nichts in dein Garmin-Konto | a | D |  | vor dem Verbinden |
| `25-garmin-connect.js:162` | `gmHelp` | Web-App muss mit Ordner „netlify/functions“ veröffentlicht werden | d |  |  | Entwicklertext in einer Nutzer-Fehlermeldung; Meldung 25:38 genügt |
| `43f-tss-historie.js:211` | `impCard` | Damit Fitness und Formkurve stimmen; Fahrten erscheinen als „importiert“ | b |  |  |  |
| `43f-tss-historie.js:202` | `impCard` | Läuft weiter, während du die App nutzt. Nur Zusammenfassung geladen | d |  |  | Technik |
| `43f-tss-historie.js:199` | `impCard` | Garmin bremst gerade. Die App wartet … Sek. | a |  |  | Statusmeldung |
| `43f-tss-historie.js:215` | `impFtpUi` | N importierte Fahrten liegen vor Beginn deines FTP-Verlaufs | a |  |  | Grundlage einer Entscheidung |
| `43f-tss-historie.js:224` | `impInfoUi` | Geändert wird erst, wenn du zustimmst; Schnappschuss, rückgängig | a | Z |  | am Vorschlag |

### Einstellungen: Coach (a 9, b 5, c 0, d 0)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `48d-coach-ansicht.js:102` | `coSetPage` | Coach schreibt täglich; kleine Entlastungen automatisch, sonst nur per Knopf | b |  |  | Kernaussage steht am Schalter darunter |
| `48d-coach-ansicht.js:105` | `coSetPage` | Z. B. locker statt hart …; Rückgängig bis Tagesende; mehr nur als Vorschlag | a | Z |  | erklärt die einzige Änderung ohne Zustimmung (F42) |
| `48d-coach-ansicht.js:108` | `coSetPage` | Coach rechnet auf deinem Gerät; Daten nur mit Pro-Code oder Push raus | a | D |  | steht vor Eingabe des Pro-Codes; Satz 3 (keine Sprüche bei Krankheit) entfällt |
| `48f-coach-ki.js:313` | `coTeamSec` | Pro nutzt eine KI (Claude von Anthropic); App prüft, du entscheidest | a | D |  | vor Eingabe des Codes |
| `48f-coach-ki.js:318` | `coTeamSec` | Aufklapper „Was verlässt dabei das Gerät?“ (7 Punkte) | b | D | ja | bleibt vollständig, auch vor Zustimmung erreichbar; auf infoK umstellen |
| `48f-coach-ki.js:356` | `coFsSchalter` | Coach erklärt Trend, Form, FTP, Bestwerte, vergleicht mit früher | a | Z |  | Beschriftung am Zustimmungsschalter |
| `48f-coach-ki.js:358` | `coFsSchalter` | Bisher nur „Fitness einordnen“ zugestimmt: Verlauf geht nicht mit | a | Z |  |  |
| `48m-coach-verlauf.js:430` | `coVlSetUi` | Voller Zustimmungstext beim Einschalten des Schalters | a | Z |  | unverändert |
| `25c-gesundheit-ki-bedingungen.js:23` | `hgKiSchalter (Pro-Karte)` | Nachtwerte-Einschätzung an KI-Coach; Netlify und Anthropic in USA | a | Z |  | zweite Fundstelle desselben Hakens; unverändert |
| `48m-coach-verlauf.js:462` | `coGdUi` | Im Gerät merkt sich der Coach 10 Fragen für 90 Tage | b | D |  | steht auch unter „Was genau?“; Liste und Löschen bleiben sichtbar |
| `48e-coach-push.js:244` | `copuSec` | Jeden Morgen eine Nachricht; Absender „Relentless Coach“, ohne Namen | b |  |  |  |
| `48e-coach-push.js:241` | `copuSec` | iPhone: Benachrichtigungen nur vom Home-Bildschirm aus | a |  |  | Voraussetzung, sonst geht es nicht |
| `48e-coach-push.js:246` | `copuSec` | Zuerst Coach einschalten / Braucht den Pro-Code oben | a |  |  | Grund für gesperrten Schalter (zwei kurze Zeilen) |
| `48e-coach-push.js:251` | `copuSec` | Aufklapper „Was verlässt dabei das Gerät?“: Server speichert Push-Adresse … | b | D | ja | bleibt; hier wird wirklich auf dem Server gespeichert, Empfänger bleiben genannt |

### Einstellungen: Pläne und Sicherung (a 3, b 3, c 0, d 3)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `04-plaene-speichern.js:67` | `plansCard` | Daten liegen nur auf diesem Gerät; Sicherungsdatei enthält alles | a |  |  | Speicherwarnung; auf einen Satz kürzen |
| `04-plaene-speichern.js:68` | `plansCard` | Ziel, Termin ändern: beim Plan auf „Plan anpassen“ tippen | d |  |  |  |
| `29-datensicherung.js:180` | `bkLocalUi` | App legt täglich und vor riskanten Aktionen einen Stand ab | b |  |  |  |
| `29-datensicherung.js:184` | `bkHgNote` | Sicherungsdatei enthält Gesundheitswerte aus Garmin; sicher aufbewahren | a | D |  | einmal je Seite |
| `29-datensicherung.js:248` | `bkCloudUi` | (derselbe Satz ein zweites Mal im Cloud-Abschnitt) | d | D |  | Wiederholung auf derselben Seite |
| `29-datensicherung.js:187` | `bkKeyUi` | Mit Schlüssel kann jeder mit der Datei deine Aktivitäten lesen | a | D |  | Warnung an der Wahl |
| `29-datensicherung.js:246` | `bkCloudUi` | Leg die Datei in eigener Cloud ab | b |  |  |  |
| `29-datensicherung.js:246` | `bkCloudUi` | Die App schickt nichts an einen Server, gleicht nichts ab | d | D |  | Technik |
| `29-datensicherung.js:247` | `bkCloudUi` | Anleitung Teilen-Menü; es gilt immer der Stand der Datei | b |  |  |  |

### Einstellungen: Datenschutz, Gesundheitshinweis (a 4, b 1, c 0, d 1)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `26-statistik-update.js:45` | `privSettings` | Daten nur auf diesem Gerät; kein Konto, kein Server; Wetter, Garmin-Vermittler | b | D |  | doppelt zur Datenschutzerklärung; ein Satz plus Link sichtbar, Rest Info-Knopf |
| `26-statistik-update.js:46` | `privSettings` | Wenn du erlaubst, zählt die App anonym mit GoatCounter; IP-Adresse | a | Z |  | Text an der Wahl; unverändert |
| `26-statistik-update.js:48` | `privSettings` | Noch nicht entschieden: bis dahin zählt die App nichts | a | Z |  |  |
| `26-statistik-update.js:48` | `privSettings` | Hier (in Claude oder lokal) zählt die App nie | d |  |  | Technik |
| `06-sicherheit-belastung.js:10` | `hlthPage` | Gesundheitshinweis (ganze Seite, vier Punkte) | a | G |  | feste Fundstelle; unverändert |
| `46-wissen-ernaehrung.js:305` | `dashboard (Gefahrenzone)` | Löscht alle Pläne, Einstellungen und Garmin-Schlüssel in diesem Browser | a | D |  | Folgen vor Zurücksetzen; unverändert |

### Einstellungen: Allgemein (Puls, Alter, Zeit, Wetter, Kraft) (a 3, b 11, c 7, d 8)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `46-wissen-ernaehrung.js:305` | `dashboard` | Fachbegriffe sind gepunktet unterstrichen; Maus oder Tippen | d |  |  | Schalter „Begriffe erklären“ genügt |
| `46-wissen-ernaehrung.js:305` | `dashboard` | Ab und zu ein Hinweis, wie du Fahrten aus Garmin holst | d |  |  |  |
| `46-wissen-ernaehrung.js:305` | `dashboard` | „Wusstest du schon?“: jeden Tag ein Tipp auf der Startseite | d |  |  |  |
| `46-wissen-ernaehrung.js:305` | `dashboard` | Trainingstage, Zeit … ändern. Dein Fortschritt bleibt erhalten | c |  |  |  |
| `46-wissen-ernaehrung.js:305` | `dashboard` | Automatisch folgt der Einstellung deines Geräts | d |  |  |  |
| `30-seitenstruktur.js:280` | `iaSetParts` | Gilt für alle Übungseinheiten, die du als Sequenz ablaufen lässt | d |  |  |  |
| `22-einstellungen-befinden-pendeln.js:89` | `hrBox` | Damit erkennt die App ausgefahrene Bestwerte: über 88 % HFmax | b |  |  |  |
| `22-einstellungen-befinden-pendeln.js:99` | `hrSettings` | Geschätzt aus höchstem 20-Minuten-Puls × 0,95 | c |  |  |  |
| `22-einstellungen-befinden-pendeln.js:102` | `hrSettings` | Einheiten zeigen Pulsbereiche und Empfinden statt Watt | b |  |  |  |
| `22-einstellungen-befinden-pendeln.js:104` | `hrSettings` | Pulsbereiche nach Coggan; Puls reagiert verzögert | b |  |  |  |
| `05-alter-rhythmus.js:120` | `ageUi` | Du bist 50 oder älter; Plan bleibt beim Rhythmus, nichts ungefragt | a | Z |  |  |
| `05-alter-rhythmus.js:123` | `ageUi` | Bisher ist nur das Geburtsjahr gespeichert | c |  |  |  |
| `05-alter-rhythmus.js:129` | `ageUi` | Mit den Jahren braucht der Körper länger; Studienlage nicht eindeutig | b |  |  |  |
| `05-alter-rhythmus.js:129` | `ageUi` | Die Angabe bleibt nur auf deinem Gerät | d | D |  | gilt für alle Angaben, steht in der Datenschutzerklärung |
| `41-zeit-jahreszeit.js:88` | `tbCard` | Zwei Profile für Winter und Sommer; Wochenplanung hält Budget | b |  |  |  |
| `41-zeit-jahreszeit.js:90` | `tbCard` | Antippen wechselt Winter/Sommer. * = eigener Wert | c |  |  | ist schon Stern-Legende |
| `41-zeit-jahreszeit.js:86` | `tbCard` | Leer lassen = Wert des Profils | c |  |  |  |
| `41-zeit-jahreszeit.js:91` | `tbCard` | Gilt ab nächster Woche; für laufende Woche Vorschlag | a | Z |  | Folge |
| `41-zeit-jahreszeit.js:92` | `tbCard` | Gilt für den neuen Plan; Vorschau rechnet schon damit | c |  |  |  |
| `28-vergleich.js:64` | `cmpUi` | Für Vergleiche in „Wusstest du schon?“. Freiwillig | b |  |  |  |
| `23-wetter-kleidung.js:116` | `wxSettings` | Für jeden Trainingstag zeigt die App, was du anziehen solltest | d |  |  | Titel sagt es |
| `23-wetter-kleidung.js:121` | `wxSettings` | App nimmt Temperatur der Fahrzeit …; pedalieri.de, Wetter von Open-Meteo | a | D |  | einzige Nennung von Open-Meteo vor „Standort verwenden“: Empfänger sichtbar lassen, Rechenweg hinter Info-Knopf |
| `06-pausen-urlaub.js:133` | `vacCard` | Trag Urlaub ein; nach einer Woche sanfter Wiedereinstieg | b |  |  |  |
| `06-pausen-urlaub.js:142` | `vo2BlkUi` | Eine Woche mit drei VO2max-Einheiten; Studienlage | b |  |  |  |
| `03-mobilitaet-kraft.js:76` | `mobUi` | Abwechselnd Mobilitäts- und Stabilitätsroutine; Dauer je Tag | b |  |  |  |
| `03-mobilitaet-kraft.js:130` | `strUi` | Gut zu wissen: Krafttraining stärkt Knochen (Osteoporose) | b |  |  |  |
| `03-mobilitaet-kraft.js:133` | `strUi` | Wunschtage optional; ohne Auswahl wählt die App | c |  |  |  |
| `03-mobilitaet-kraft.js:134` | `strUi` | Aufbauphase 2 Einheiten, Spitzenphase eine, vor Ziel keine | b |  |  |  |
| `03-mobilitaet-routinen.js:89` | `rtCards` | Geführt mit Tönen und Ansagen. Jedes Mal andere Variante | d |  |  |  |

### Mehr: Export und Extras (a 0, b 5, c 3, d 3)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `30-seitenstruktur.js:307` | `expPage` | Einzelne Einheiten exportierst du direkt bei der Einheit | d |  |  |  |
| `21-kalender-export.js:63` | `icsCard` | Jede Einheit erscheint als ganztägiger Termin mit Dauer, Watt | b |  |  |  |
| `21-kalender-export.js:71` | `icsCard` | Aufklapper „So kommen die Termine in deinen Kalender“ | b |  | ja | vorhanden |
| `21-kalender-export.js:75` | `icsCard` | Kalender aktualisiert sich nicht automatisch, neu exportieren | c |  |  |  |
| `30-seitenstruktur.js:140` | `fwCard` | ZIP mit Workouts; per USB nach GARMIN/NewFiles kopieren | b |  |  |  |
| `30-seitenstruktur.js:155` | `zxCard` | Statt jede Einheit einzeln: eine ZIP mit allen Workouts | d |  |  |  |
| `30-seitenstruktur.js:161` | `zxCard` | Aufklapper „So kommen die Workouts in Zwift“ | b |  | ja | vorhanden |
| `30-seitenstruktur.js:165` | `zxCard` | Leistung in Prozent FTP; Plan kann sich noch ändern | c |  |  |  |
| `30-seitenstruktur.js:314` | `exPage` | Alle Übungen …; tippe auf eine Übung für Erklärung | d |  |  | dritte Fundstelle des Satzes |
| `38-reifendruck.js:75` | `tpPage` | Fahrergewicht kommt aus „Gewicht und FTP“; Breite auf Flanke | c |  |  |  |
| `38-reifendruck.js:76` | `tpPage` | Aufklapper „So rechnet der Rechner“ | b |  | ja | vorhanden |

### Onboarding / Plan anpassen (a 5, b 21, c 18, d 16)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `15-onboarding.js:46` | `lightMoreUi` | Ohne Angabe plant die App mit Standardwerten | c |  |  |  |
| `15-onboarding.js:76` | `startUi` | Bis zum Start siehst du den Plan als Vorschau | b |  |  |  |
| `15-onboarding.js:95` | `shiftUi` | Eventdatum bleibt, Trainingszeit davor wird kürzer | a |  |  | Folge vor Verschieben |
| `15-onboarding.js:137` | `lightPage` | Kennst du deinen FTP, trag ihn ein; sonst Schätzung | c |  |  |  |
| `15-onboarding.js:138` | `lightPage` | Sonst misst ihn der Fitnesstest: 30 Minuten gleichmäßig hart | b |  |  |  |
| `15-onboarding.js:146` | `lightPage` | Tippe die Tage an. Gewählt: n Tage | d |  |  | Zähler bleibt |
| `15-onboarding.js:156` | `lightPage` | App plant Long Ride ans Wochenende, lässt Pendeln weg | b |  |  |  |
| `15-onboarding.js:181` | `modePage` | Beide Wege führen zum Plan; später alles änderbar | d |  |  |  |
| `15-onboarding.js:186` | `modePage` | Schnellplanung stellt Details automatisch ein; jederzeit wechselbar | d |  |  | Wiederholung von :181 |
| `15-onboarding.js:202` | `ftpTgtUi` | Wert passt sich an, bis du ihn überschreibst | c |  |  |  |
| `15-onboarding.js:217` | `fitFocusUi` | Grob: 2 Std. etwa 50 km, 4 Std. etwa 100 km | c |  |  |  |
| `15-onboarding.js:288` | `cycWeek` | Ließ sich nicht verlegen; fühlst du dich schlapp, fahr locker | a | G |  | Grund |
| `15-onboarding.js:288` | `cycWeek` | Anpassung ausgeschaltet: Zyklus wird nur angezeigt | c |  |  |  |
| `15-onboarding.js:314` | `cyclePage` | Bleibt die Periode aus … REDs … ärztlich abklären | a | G |  | unverändert |
| `15-onboarding.js:314` | `cyclePage` | Deine Angaben bleiben nur auf deinem Gerät | d | D |  | steht bei der Eingabe (:331) als Fußnote, hier Wiederholung |
| `15-onboarding.js:327` | `sexUi` | Damit ordnet die App Leistung ein, Hinweise zu Ernährung | b |  |  |  |
| `15-onboarding.js:331` | `sexUi` | Mit Anpassung legt die App harte Intervalle auf andere Tage | b |  |  |  |
| `15-onboarding.js:331` | `sexUi` | Die Angaben (Zyklus) bleiben nur auf deinem Gerät | c | D |  | Gesundheitsangabe: einmal als Sternchen bei der Eingabe lassen |
| `15-onboarding.js:389` | `onboarding` | Daraus baut die App deinen Plan bis zum Zieltermin | d |  |  |  |
| `15-onboarding.js:407` | `onboarding` | Beide Felder hängen zusammen: Geschwindigkeit und Zielzeit | b |  |  |  |
| `15-onboarding.js:418` | `onboarding` | Von hier aus rechnet die App: Leistung und Gewicht | d |  |  |  |
| `15-onboarding.js:432` | `onboarding` | An Pendeltagen mindestens x Min. auf dem Rad | b |  |  |  |
| `15-onboarding.js:434` | `onboarding` | Wochenzeit ist die Summe deiner Tage; keine Einheit länger | c |  |  |  |
| `15-onboarding.js:435` | `onboarding` | Davon ist x dein Arbeitsweg, Rest verteilt sich | d |  |  | Wiederholung von :432/:434 |
| `15-onboarding.js:437` | `onboarding` | Der Plan richtet sich nach deiner Woche, nicht umgekehrt | d |  |  |  |
| `15-onboarding.js:443` | `onboarding` | Long-Ride-Tag ist Pendeltag: Long Ride wird aufgeteilt | a |  |  | Folgewarnung |
| `22-einstellungen-befinden-pendeln.js:305` | `weekPrev` | Zusammen pro Woche …; davon Arbeitsweg … | d |  |  | dritte Fassung derselben Rechnung |
| `14-ftp-wattmesser.js:42` | `snT0Ui` | Alle späteren Fitness-Checks nutzen dieselbe Testart | c |  |  |  |
| `14-ftp-wattmesser.js:60` | `pwAsk` | Lässt sich später unter Einstellungen ändern | d |  |  |  |
| `14-ftp-wattmesser.js:64` | `pwMixHr` | Dann zeigt die App deinen Pulsbereich; sonst Schätzung | b |  |  |  |
| `14-ftp-wattmesser.js:76` | `ftpSrcUi` | Aus FTP-Test, Zwift, Garmin; ab Woche 5 Fitness-Checks | c |  |  |  |
| `14-ftp-wattmesser.js:77` | `ftpSrcUi` | Critical Power aus Bestwerten der letzten 90 Tage | c |  |  |  |
| `14-ftp-wattmesser.js:77` | `ftpSrcUi` | Sicherheit gering, weil Bestwerte evtl. nicht ausgefahren | c |  |  |  |
| `14-ftp-wattmesser.js:78` | `ftpSrcUi` | Test ist der genaueste Weg; 20 Minuten gleichmäßig einteilen | b |  |  |  |
| `14-ftp-wattmesser.js:85` | `ftpSrcUi` | Wichtig beim Test: 20 Minuten gleichmäßig einteilen | d |  |  | Wiederholung von :78 |
| `14-ftp-wattmesser.js:84` | `ftpSrcUi` | Der FTP ist die Leistung, die du eine Stunde hältst | b |  |  | Glossar vorhanden |
| `14-ftp-wattmesser.js:129` | `anaWhy` | Aufklapper „So ist die App zu diesem Ergebnis gekommen“ | b |  | ja | vorhanden |
| `14-ftp-wattmesser.js:140` | `anaBody` | Analyse ersetzt keinen Leistungstest und keine ärztliche Untersuchung | a | G |  | als Sternchen am Ergebnis möglich |
| `14-ftp-wattmesser.js:146` | `anaBody` | Lade Fahrten der letzten Monate hoch (FIT, GPX, TCX) | b |  |  |  |
| `24-ohne-leistungsmesser.js:21` | `climbRes` | Rechnung nutzt das Modell von Martin et al. 1998 | b |  |  | Quelle |
| `24-ohne-leistungsmesser.js:27` | `npUi` | So geht der Test nach Joe Friel: 30 Minuten allein | b |  |  |  |
| `24-ohne-leistungsmesser.js:30` | `npUi` | Für die Prognose rechnet die App intern mit einem FTP | b |  |  |  |
| `24-ohne-leistungsmesser.js:32` | `npUi` | Dein Körpergewicht kommt von oben | d |  |  |  |
| `24-ohne-leistungsmesser.js:36` | `npUi` | Ohne Bergzeitfahren nimmt die App einen Schätzwert | c |  |  |  |
| `10-streckenprofil.js:65` | `coursePick` | Profil ist rekonstruiert, einzelne Abschnitte können abweichen | c |  |  |  |
| `10-streckenprofil.js:67` | `coursePick` | Für dieses Event ist kein Streckenprofil hinterlegt; GPX laden | b |  |  |  |
| `10-streckenprofil.js:69` | `coursePick` | Rennen auf einer Runde, Profil zeigt eine Runde | c |  |  |  |
| `10-streckenprofil.js:131` | `evHtml` | Trage Zielzeit, Distanz, Höhenmeter ein, dann prüft die App | d |  |  |  |
| `05-plan-generator.js:161` | `(Streckencharakter)` | Kennst du die Strecke besser, wähle den Charakter | b |  |  |  |
| `05-plan-generator.js:179` | `evProfCard` | Ohne Streckenprofil geschätzt aus Höhenmetern pro Kilometer | c |  |  |  |
| `05-plan-generator.js:182` | `evProfCard` | Von dir festgelegt. Ändern unter „Plan anpassen“ | d |  |  |  |
| `05-plan-generator.js:188` | `evProfCard` | Grundlage: Prinzip der Spezifität; 30/15-Intervalle (Studie) | b |  |  | Quelle |
| `08-zwischenevents.js:83` | `subListUi` | Tippe bei jedem Rennen auf +A, +B oder +C | b |  |  |  |
| `08-zwischenevents.js:92` | `subsUi` | Trag alle Rennen ein; spätestes wird Saisonhöhepunkt | b |  |  |  |
| `09-aktionen.js:82` | `evPick` | Stand Oktober 2026. Termine beim Veranstalter prüfen | c |  |  |  |
| `09-aktionen.js:80` | `evPick` | Vorläufig übernommen: (Datum) | c |  |  |  |
| `23-wetter-kleidung.js:17` | `importStart` | Plan schon gesichert? Datei hochladen und weitermachen | b |  |  |  |
| `23-wetter-kleidung.js:19` | `importStart` | Sicherung erstellst du unter Mehr › Meine Pläne | d |  |  |  |
| `43b-reise-ansicht.js:193` | `rzWizard` | Dienstreisen und Urlaube ohne Rad; alles optional | d |  |  |  |
| `43b-reise-ansicht.js:189` | `rzWizard` | Reisemodus ist aus – in den Einstellungen änderbar | c |  |  |  |

### Reise (a 5, b 2, c 5, d 3)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `43b-reise-ansicht.js:42` | `rzForm` | Ohne Ziel rechnet die App ohne Zeitverschiebung | c |  |  |  |
| `43b-reise-ansicht.js:42` | `rzForm` | Liste ist in der App gespeichert, nichts wird im Netz gesucht | d | D |  | Technik |
| `43b-reise-ansicht.js:50` | `rzForm` | Nach dem Speichern Vorschlag; geändert erst mit Zustimmung | d | Z |  | Wiederholung; derselbe Satz steht am Vorschlag (:72) |
| `43b-reise-ansicht.js:58` | `rzCard` | Diese Reise gehört zu keinem deiner Pläne mehr | a |  |  | Statusmeldung |
| `43b-reise-ansicht.js:60` | `rzCard` | Plan passt sich an Reisen an. Aus = du siehst nichts | c |  |  |  |
| `43b-reise-ansicht.js:70` | `rzPropUi` | Radzeit an diesen Tagen: a → b, Zeitbudget nicht überschritten | a |  |  | Grund der Änderung |
| `43b-reise-ansicht.js:72` | `rzPropUi` | Geändert wird erst, wenn du zustimmst; Stand gesichert, rückgängig | a | Z |  | am Vorschlag |
| `43b-reise-ansicht.js:85` | `rzJetUi` | Melatonin oder Schlafmittel nur nach ärztlicher Abklärung | a | G |  | unverändert |
| `43b-reise-ansicht.js:93` | `rzJetUi` | Faustregel nach Janse van Rensburg 2021; individuell | b |  |  | Quelle |
| `43b-reise-ansicht.js:106` | `rzEvUi` | Aufklapper „Anreise und Zeitzone“ | b |  | ja | vorhanden |
| `43b-reise-ansicht.js:119` | `rzSeqBtn` | Starten kannst du die Übungen am Tag selbst | c |  |  |  |
| `43b-reise-ansicht.js:133` | `rzDayUi` | Auf dem Laufband keine Wattwerte; nach Gefühl und Puls | c |  |  |  |
| `43b-reise-ansicht.js:134` | `rzDayUi` | Wattwerte nur Orientierung: Hotel-Geräte messen ungenau | c |  |  |  |
| `43b-reise-ansicht.js:137` | `rzDayUi` | Laufen nur lockere Alternative; steig vorsichtig ein | a | G |  | Verletzungsschutz |
| `43b-reise-ansicht.js:145` | `rzPickUi` | Zur Wahl steht, was du angegeben hast | d |  |  |  |

### Wissen / Ernährung (a 2, b 0, c 5, d 1)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `46-wissen-ernaehrung.js:34` | `wissenPage` | Das Wichtigste aus Trainingslehre und Sporternährung, kurz erklärt | d |  |  |  |
| `46-wissen-ernaehrung.js:29` | `fuelCalc` | Richtwerte nach ACSM und Jeukendrup; Verträglichkeit geht vor | c |  |  |  |
| `46-wissen-ernaehrung.js:57` | `wissenPage` | Quellen: Jeukendrup, ACSM | c |  |  | ist schon Kleingedrucktes |
| `46-wissen-ernaehrung.js:67` | `wissenPage` | Quellen: Koffein-Übersicht, IOC | c |  |  | ist schon Kleingedrucktes |
| `46-wissen-ernaehrung.js:78` | `wissenPage` | Grenze: die meisten Studien wurden mit Männern gemacht | c |  |  |  |
| `46-wissen-ernaehrung.js:250` | `eventFuelPlan` | Richtwerte …, gerundet; bei Vorerkrankungen ärztlich abklären | a | G |  | als Sternchen-Fußnote zulässig, Arzt-Satz bleibt |
| `46-wissen-ernaehrung.js:42` | `wissenPage` | Arzt-Hinweise im Fließtext (Eisen, REDs, Schwangerschaft, Essen/Gewicht; Zeilen 42–82) | a | G |  | Inhalt der Wissensseite; unverändert |
| `14-ftp-wattmesser.js:228` | `(Methodik)` | Grenzen: Zonen sind Näherungen …; kein Ersatz für ärztlichen Rat | c | G |  | liegt schon in einem zugeklappten Abschnitt |

### Dialoge (a 13, b 0, c 1, d 0)

| Fundstelle | Funktion | Text (gekürzt) | Kat. | heikel | klappt | Anmerkung |
|---|---|---|---|---|---|---|
| `26-statistik-update.js:38` | `trAskModal` | Darf die App anonym zählen? GoatCounter, ohne Cookies | a | Z |  | Zustimmungsdialog; unverändert |
| `26-statistik-update.js:39` | `trAskModal` | Ohne Zustimmung keine Verbindung; jederzeit änderbar | a | Z |  | unverändert |
| `25-garmin-connect.js:283` | `gtModal` | Schritt 4: Schlüssel nur auf diesem Gerät, Abruf über Vermittler | a | D |  | vor dem Verbinden; „Vermittler“ durch schlichtes Wort ersetzen oder Satz in :289 zusammenziehen |
| `25-garmin-connect.js:289` | `gtModal` | App liest nur; Verbindung jederzeit trennen, Schlüssel widerrufen | a | D |  |  |
| `25-garmin-connect.js:290` | `gtModal / gmBedBox` | Hinweis zu Garmins Bedingungen mit Haken | a | Z |  | unverändert |
| `29-datensicherung.js:155` | `bkModal` | Vorher speichert die App den jetzigen Stand; rückgängig | a |  |  |  |
| `29-datensicherung.js:237` | `bkAgeNote` | Datei ist älter als letzte Sicherung; ersetzt diesen Stand | a |  |  | Warnung vor Überschreiben |
| `11-plan-check-ziel.js:291` | `goalModal` | Du entscheidest. Behältst du dein Ziel, erinnert die App nicht mehr | a |  |  |  |
| `43e-events-bearbeiten.js:244` | `evModal` | Plan endet am Höhepunkt; früheres Event verkürzt den Plan | a |  |  | Folge |
| `43e-events-bearbeiten.js:253` | `evModal` | Änderst du Distanz von Hand, rechnet die App ohne Profil | a |  |  | Folge |
| `43e-events-bearbeiten.js:257` | `evModal` | Zeitlimit nur eintragen, wenn Ausschreibung eins nennt | c |  |  |  |
| `43e-events-bearbeiten.js:282` | `evPropUi` | Geändert werden nur Tage ab morgen; Schnappschuss, rückgängig | a | Z |  | am Vorschlag |
| `43e-events-bearbeiten.js:286` | `evPropUi` | Behältst du den Plan, zeigt die Event-Karte eine Warnung | a |  |  | Folge der Ablehnung |
| `27-grafiken.js:346` | `tpShortUi` | Fitness · Form am Renntag. Laufende Woche bleibt, rückgängig | a |  |  |  |

Nicht im Inventar: Datenschutzerklärung und Impressum (`26a-rechtliches.js`), Tipp-Kataloge (`20-tipps-katalog.js`, `28-tipps.js`, `43c-reise-inhalte.js`), Neuigkeiten (`44-version-neuigkeiten.js`), Coach-Sätze (`48c-coach-texte.js`; ihre Arzt-Sätze sind Inhalt der Antwort und bleiben), Glossar, Fehlerprotokoll, Leerzustände („Noch keine …“), Werte- und Statuszeilen.

## 3. Gemeinsame Bauteile `infoK(titel, text)` und `fnStern`

Heute gibt es 63 `<details>` in 31 Dateien, jeweils mit eigenem Inline-Stil für `<summary>` (meist `min-height:44px`, Pfeil über `.wchev` oder `svgI`). Diese Erklär-Aufklapper würde `infoK` ersetzen:

| Muster | Fundstellen |
|---|---|
| „Wie wird das berechnet?“ (6×) | `19-leistungsanalyse.js:226`, `:231`, `:240`; `25b-gesundheit-ansicht.js:242` (`hgErkl`); `27c-leistungsprofil.js:389` (`mmInfo`); `27e-vo2-fahrten.js:329` |
| verwandte Fragen | `19-leistungsanalyse.js:146` (Warum nicht einfach die Bestwerte?), `:150` (Wie wird hochgerechnet?), `:235` (Warum ist das wichtig?); `27d-vo2max.js:364` (`vo2Info`, Wie genau ist das?); `48j-coach-fit-puls.js:226` (`coHrInfo`, Wie rechnet die App das?); `13-fahrt-bewertung.js:415` (`exeHrKurz`); `14-ftp-wattmesser.js:129` (`anaWhy`); `11-plan-check-ziel.js:298` (Woher die Annahmen kommen); `38-reifendruck.js:76` (So rechnet der Rechner) |
| „Was verlässt dabei das Gerät?“ (2×) | `48e-coach-push.js:251` (`copuSec`), `48f-coach-ki.js:318` (`coTeamSec`) |
| „Was genau?“ (Zustimmung) | `48m-coach-verlauf.js:440` (`coVlKarteTxt`, drei Aufrufer mit eigener ID) |
| Anleitungen | `12-fahrten-hochladen.js:160` (Woher bekomme ich die Dateien?), `21-kalender-export.js:71`, `30-seitenstruktur.js:161`, `27d-vo2max.js:326` (So läuft der Test) |
| „Mehr“/„Ausführlicher“ (Coach) | `48k-coach-antwort.js:1034` (`coMehrUi`), `48m-coach-verlauf.js:407`, `48n-coach-planaenderung.js:337`: gleiche Bauart, aber Inhalt statt Hinweis; nur umstellen, wenn es ohne Verhaltensänderung geht |

Nicht ersetzen: `<details>` als Seitengliederung (`46-wissen-ernaehrung.js:3` `wGo`, `17-export-garmin-fit.js:139/163`, `23-wetter-kleidung.js:109/113`, `30-seitenstruktur.js:23/463`, `11-plan-check-ziel.js:328/329`, `15-onboarding.js:46/74/94/113`, Gefahrenzone).

`infoK` bekäme zusätzlich die 85 heute offenen (b)-Texte. `fnStern` hat ein Vorbild: Stern-Legenden in `16-dashboard-woche.js:176` und `41-zeit-jahreszeit.js:90`; dazu kämen 78 (c)-Texte. Beide Bauteile brauchen englische Texte nur dort, wo Sätze gekürzt oder zusammengezogen werden; reine Verschiebung ändert `src/i18n/en.json` (9382 Zeilen) nicht, Streichungen hinterlassen dort tote Einträge (aufräumen).

### Voraussichtlich betroffene Tests und Vergleichsstände

54 Testdateien, 16 Vergleichsstände in `tests/snapshots/`. Treffer per grep:

| Suchwort | Testdateien / Stellen | Vergleichsstände / Stellen |
|---|---|---|
| `details` / `summary` | 13 / 29 | 5 / 10 |
| „Wie wird das berechnet“ | 1 / 1 | 5 / 15 |
| „Was verlässt“ | 3 / 3 | 0 |
| „Was genau“ | 2 / 6 | 0 |
| „Vermittler“ | 2 / 12 | 0 |
| „Netlify“ | 2 / 2 | 0 |
| „nur auf diesem/deinem Gerät“ | 0 | 6 / 6 |
| „widerruf“ | 4 / 5 | 0 |
| „Medizinprodukt“ | 1 / 2 | 0 |
| „Kein Ersatz“ | 4 / 10 | 0 |
| „ärztlich“ / „Arzt“ | 10 / 38 | 6 / 7 |

- Direkt betroffen (prüfen Wortlaut oder Aufklapper der Datenschutz- und Zustimmungstexte): `datenschutz.test.js`, `garmin-gesundheit.test.js`, `garmin-gesundheit-abnahme.test.js`, `coach-push.test.js`, `coach-verlauf.test.js`, `coach-wunsch.test.js`, `fitness-steckbrief.test.js`; über `details`/`summary` außerdem `coach-antwort.test.js`, `coach-ki.test.js`, `coach-planaenderung.test.js`, `events.test.js`, `fit-puls.test.js`, `mehr-menue.test.js`, `wochenbilanz.test.js`. Schätzung: 12 bis 14 Testdateien anzupassen.
- Vergleichsstände: die sechs `plan-*.json` sicher (fünf enthalten „Wie wird das berechnet“, `details` und gestrichene Onboarding-Sätze, alle sechs „nur auf … Gerät“). Die übrigen zehn enthalten keines der Suchwörter; betroffen sind sie nur, wenn dort ein gestrichener oder gekürzter Satz vorkommt. Schätzung: 6 sicher, bis zu 10 von 16 neu zu schreiben und im Diff zu prüfen.
- Die Arzt-Treffer bleiben unberührt, wenn die (a)-Texte wortgleich bleiben; das ist ein weiterer Grund, sie nicht umzuformulieren.
- `i18n.test.js` prüft die Übersetzungen und meldet gekürzte deutsche Sätze ohne englischen Eintrag.
