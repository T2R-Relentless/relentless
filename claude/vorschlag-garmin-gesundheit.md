# Konzept: Gesundheitsseite mit Garmin-Werten

Stand: 17.12.2026, Grundlage `origin/main` (Version 242). Es ist nichts umgesetzt. Wartet auf die Entscheidung des Nutzers.

## 1. Entscheidungen aus der Fragerunde

| Thema | Entscheidung |
|---|---|
| Zugang | Alle Nutzer mit eigenem Garmin-Schlüssel, Risiko bewusst (siehe 6) |
| Hinweis | Vor dem Verbinden mit Bestätigung; für schon Verbundene einmalig |
| Hauptzweck | „Heute hart oder locker?“ |
| Einschätzung | Drei Stufen mit Grund, keine Zahl |
| Plan | Nur Vorschlag mit Knopf, keine Automatik aus Garmin-Werten |
| Speicherort | Im Gerät und immer in der Sicherungsdatei |
| KI-Coach | Nur mit eigener Zustimmung, Standard aus, nur Abweichungen, keine Rohwerte |
| Morgenwerte | Garmin ersetzt die Eingabe. Fehlt eine Nacht, erscheint das Eingabefeld wieder. Getrennte Normalbereiche |
| Platz | Karte auf „Heute“, ganze Seite dahinter und unter „Fortschritt“ |
| Zeitraum | 90 Tage beim ersten Laden, gespeichert wird bis 1 Jahr |
| Ohne Wearable | Keine Karte auf „Heute“, kurze Erklärung auf der Seite |
| Nacht fehlt | „Keine Werte von heute“, keine Garmin-Einschätzung |

## 2. Datenquelle

Garmins Personal API über den vorhandenen Vermittler `/api/garmin`, mit festen zusätzlichen Adressen und nur lesend.

| Werte | Beleg |
|---|---|
| Schlaf, HFV, Herzfrequenz, Stress, Body Battery, SpO2, Schritte, Tagesübersichten, Gewicht, VO2max, Fitnessalter | Endpunkte in [Garmins Python-Client](https://github.com/garmin/connect-personal-api-python) |
| Ruhepuls und Atmung in den Tagesübersichten | Nur Drittquellen, muss der Testabruf zeigen |
| Trainingsbereitschaft, Trainingszustand | Laut [Test Dritter](https://watchfacekit.com/guides/garmin-personal-api/) nicht abrufbar |
| Ausdauerwert, Hauttemperatur | Kein Endpunkt gefunden |

Andere Wege: Die offizielle Health API für Apps mit mehreren Nutzern gibt es nur für
[zugelassene Unternehmen](https://developer.garmin.com/gc-developer-program/program-faq). Apple Health kann eine Web-App nicht direkt lesen.

## 3. Seitenaufbau

1. **Karte auf „Heute“:** Stufe, ein Satz Begründung, bei Bedarf ein Knopf für den Vorschlag und „Plan so lassen“.
2. **Seite, oben:** Stufe mit Begründung, dann Schlaf, HFV und Ruhepuls mit eigenem Normalbereich.
3. **Darunter:** Stress und Body Battery, gekennzeichnet als Garmins Schätzung.
4. **Aufklappbar:** Atmung, SpO2, Schritte, Gewicht, VO2max, Fitnessalter. Was das Gerät nicht liefert, fehlt ohne leere Kachel.
5. **Verläufe:** 7, 30 und 90 Tage.
6. **Erklärung:** Wie wird das berechnet, Grenzen, Datenschutz.

Eigenes Relentless-Design, Deutsch und Englisch, hell und dunkel, keine Garmin-Logos oder Grafiken.

## 4. Fachregeln

**Normalbereich:** nur Garmin-Nächte der Tage 8 bis 37 zurück, mindestens 14 gültige.

| Wert | Leicht auffällig | Deutlich auffällig |
|---|---|---|
| HFV, 7-Tage-Mittel (ln), mind. 4 Nächte | unter Mittel − 0,5 SD | unter Mittel − 1 SD (Annahme) |
| Ruhepuls heute | – | ab Mittel + 5 (Praxis, wie bisher in der App) |
| Schlafdauer, verglichen mit dem eigenen Median (Annahme) | unter 6 Std. und mind. 30 Min. unter üblich, oder unter 7 Std. und mind. 90 Min. unter üblich | dazu unter 5 Std. oder auch die Vornacht auffällig |

**Stufen, die erste zutreffende Zeile gilt:**

| Bedingung | Ergebnis |
|---|---|
| Krank, erkältet oder Schmerzen | Erholung zuerst, vorhandene Krankheitsregel führt |
| Wettkampftag | Nur Werte, keine Stufe |
| Nacht fehlt oder weniger als 2 der 3 Werte auswertbar | Keine Einschätzung, mit Grund |
| Mindestens 2 Werte auffällig | Erholung zuerst |
| Selbst „platt“, oder „müde“ und 1 Wert auffällig | Erholung zuerst |
| Selbst „müde“, oder bis 2 Tage nach einer Krankheit | Eher ruhig |
| 1 Wert deutlich auffällig, Befinden nicht „fit“ | Eher ruhig |
| Sonst | Bereit, bei 1 leicht auffälligen Wert mit Hinweis |

**Vorschläge:** „Eher ruhig“ macht eine harte oder lange Einheit etwas leichter, „Erholung zuerst“ macht sie locker. Ein Fitness-Check
wird verschoben. Im Tapering gibt es nur Text, und HFV zählt dort nicht mit. Nie härter, nie mehr, nie nachholen.

**Nicht in der Stufe:** alle übrigen Werte. Stress und Body Battery beruhen vor allem auf der HFV und würden doppelt zählen.

**Medizinische Grenzen:** keine Diagnose, kein „gesund“, keine Grenzwerte für SpO2 oder Atmung. „Bereit“ heißt nur: nichts Auffälliges
in drei Werten. Sind alle drei Werte auffällig oder liegt der Ruhepuls ab 10 Schlägen darüber, fragt die App: „Fühlst du dich krank?“

**Belege:** HFV als 7-Tage-Mittel mit 0,5 SD ([Manresa-Rocamora 2021](https://doi.org/10.3390/ijerph181910299)), einzelne HFV-Nächte nicht
bewerten ([Buchheit 2014](https://doi.org/10.3389/fphys.2014.00073)), Befinden reagiert empfindlich auf Belastung
([Saw 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4789708), nur Auszug gelesen). Annahmen nach 4 bis 6 Wochen an echten Daten prüfen.

## 5. Zusammenspiel mit vorhandenen Regeln

- Eigener Speicher, nie in den Morgenwerten `S.mo`. Sonst würde die vorhandene Automatik sofort auf Garmin-Werte reagieren.
- **Folge:** Sobald Garmin die Morgenwerte ersetzt, entfällt die automatische Entlastung aus Morgenwerten. Die Automatiken aus Form,
  Vortag und Befinden bleiben. Das steht im Zustimmungstext.
- Höchstens ein Vorschlag pro Tag. Sagt eine andere Regel „locker“, steht auf „Heute“ nicht unkommentiert „Bereit“.
- Bei „Viel Belastung, wenig Erholung“ zählen Garmin-Werte statt der Handwerte als höchstens ein Zeichen.
- Pflichttest: Extreme Garmin-Werte dürfen an den automatischen Änderungen nichts ändern.

## 6. Grenzen und Risiken

- **Garmins Bedingungen:** Der Schlüssel gilt laut
  [Zusatzbedingungen](https://connect.garmin.com/web-translations/partner_portal/partner_portal.properties) nur für eigene Anwendungen zum
  eigenen Gebrauch und darf nicht weitergegeben werden. Nach dem Wortlaut ist die Nutzung durch andere nicht gedeckt, auch beim heutigen
  Fahrten-Import. Garmin kann Schlüssel sperren. Das ist keine Rechtsberatung.
- **Gesundheitsdaten:** Sie laufen beim Abruf durch Netlify und werden dort nicht gespeichert. Die Datenschutztexte müssen das nennen.
  Jede Sicherungsdatei enthält künftig Gesundheitsdaten; das steht beim Sichern dabei.
- **Ungetestet:** Feldnamen, Uhrzeit und Datumszuordnung der Nacht, Abrufgrenzen. Ältere Geräte liefern womöglich keine HFV.
- **Netlify:** zusätzliche Abrufe pro Nutzer und Tag. Die App holt nur fehlende Tage und höchstens einmal am Morgen automatisch.

## 7. Schritte nach dem Ja

1. **Testabruf mit deinem Schlüssel**, ohne Veröffentlichung: ein kleines Skript, das du selbst startest. Den Schlüssel gibst nur du ein,
   ausgegeben werden Feldnamen und Lücken, keine Werte. Zeigt der Test, dass ein Kernwert fehlt, kommt das Konzept zurück zu dir.
2. Vermittler erweitern, Speicher, Abruf und Hinweistext.
3. Einschätzung, Karte, Seite und Verläufe.
4. KI-Zustimmung, Sicherung, Datenschutztexte, Hinweis in „Wusstest du schon?“, Neuigkeiten.
5. Tests, Code-, Design- und Fachabnahme, dann Entscheidungsvorlage. Ein einziger Pull Request, aufbauend auf Version 243.

Veröffentlicht wird erst nach „Ja, hochladen“.

## 8. Ergebnis des Testabrufs vom 17.12.2026 (Konto des Nutzers)

Anmeldung und 16 Abrufe liefen ohne Fehlerstatus. In diesem Konto fehlen aber Daten für die Einschätzung:

| Wert | Ergebnis |
|---|---|
| Schlaf | Abruf geht, keine Nacht in 31 Tagen |
| HFV | Status 204 (keine Daten) für 90 Tage, Feldnamen daher unbekannt |
| Ruhepuls | Feld `heartRate.restingValue` in den Tagesübersichten, an 18 von 87 Tagen gefüllt |
| Stress, SpO2, Atmung, Gewicht | keine Werte |
| Body Battery | Einträge vorhanden, `charged` und `drained` leer |
| Schritte | an 4 von 25 Tagen gefüllt |
| VO2max | 23 Einträge Rad, 16 allgemein |
| Fitnessalter | Antwort enthält nur Lebensalter und Bausteine, kein Fitnessalter |

Zeiträume: Tagesübersichten über 90 Tage gehen in einem Abruf.

**Folge:** Mit diesem Konto erscheint nie eine Einschätzung, weil dafür 2 der 3 Kernwerte nötig sind. Aufbau der HFV-Antwort und
Datumszuordnung der Nacht lassen sich nur mit einem Konto prüfen, zu dem ein nachts getragenes Wearable gehört.
