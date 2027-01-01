# Konzept F90: „Passt der Plan noch?“

Stand 01.01.2027. Nur Vorschlag, es ist nichts gebaut. Grundlage: Fachregeln des Trainingswissenschaftlers und Weg des Planers, beide am Code gelesen, nichts gemessen.

## Ziel

Nach jeder Fahrt und nach jedem Ausfall prüft die App, ob der Plan noch passt. Zusätzlich prüft sie regelmäßig, ob der Trainingsstand zum Plan passt. Das Ergebnis ist immer eines von dreien: **passt**, **beobachten**, **Vorschlag**.

## Was heute fehlt

1. Unauffällige Fahrten und Ausfälle über die Wochengrenze lösen keine Prüfung aus (ein verpasster Sonntag bleibt ohne Folge).
2. Ohne Fitness-Check gibt es keine regelmäßige Standortprüfung.
3. Kommende Wochen entstehen aus den Einstellungen, nicht aus dem tatsächlich Gefahrenen.

## Die Prüfung

| Auslöser | Kennzahlen | Ergebnis |
|---|---|---|
| Nach jeder Fahrt | Wochen-Erfüllung (Zeit und Belastung), Schlüsseleinheiten erledigt, Fitness-Anstieg über 7 Tage, Form, Empfinden | Erfüllung 85–115 % und Schlüsseleinheiten erledigt: „Plan passt“. 70–85 %: beobachten. Über 120 % oder Fitness-Anstieg über +7 pro Woche: Vorschlag, die nächste Einheit zu entlasten |
| Lockere Einheit ausgefallen | – | Streichen, nie nachholen |
| Schlüsseleinheit ausgefallen | Art der Einheit, Abstand zur nächsten harten | In derselben Woche einmal verlegen (wie heute). Über die Wochengrenze: Vorschlag, eine harte Einheit der Folgewoche durch die verpasste Art zu ersetzen. Nie eine dritte harte Einheit, 48 Stunden Abstand |
| Mehrere Ausfälle (2 Schlüsseleinheiten in 14 Tagen oder unter 70 % über 2 Wochen) | Zuletzt wirklich gefahrene Woche | Vorschlag: Folgewoche auf Ist-Niveau plus höchstens 10 %. Kein Aufholen |
| Wöchentlich (kurz) | Erfüllung über 28 Tage, Fitness tatsächlich gegen geplant | Ampel im Wochenrückblick |
| Ende jeder Erholungswoche (ausführlich) | Dazu: Leistung in harten Einheiten, Puls zu Leistung bei Grundlage, Entkopplung, Bestwerte 5 und 20 Min. | Blockbilanz. Ein Vorschlag nur bei mindestens zwei übereinstimmenden Zeichen |

Vorschläge der Blockbilanz:
- **Hinter Plan:** Folgewochen auf Ist-Niveau, dann plus 5–10 % pro Woche. Unter 8 Wochen bis zum Rennen zusätzlich „Ziel prüfen“.
- **Voraus, ohne Ermüdung:** zuerst „FTP prüfen“ oder Fitness-Check. Mehr Umfang höchstens +10 %, nur als Vorschlag.
- **Voraus, mit Ermüdung:** Erholungswoche.

## Grenzen

- Automatisch bleibt nur die kleine Entlastung einer einzelnen Einheit (wie heute). Alles andere ist Vorschlag mit Schnappschuss und Rückgängig.
- Nie: automatisch mehr oder härter, Ausfälle aufaddieren, Krankheitsausfälle nachholen, Erholungswoche oder Tapering kürzen, FTP ohne Zustimmung ändern, mehr als ein Vorschlag pro Tag.
- Krankheit, Urlaub und Pausen ab 7 Tagen zählen nicht als Ausfall, die bestehenden Wege gelten.
- Belastbar ab 28 Tagen Fahrtdaten und 3 harten Einheiten in 28 Tagen. Darunter „zu wenig Daten“ statt Urteil.
- Ohne Leistungsmesser: Erfüllung nach Zeit, Puls und Empfinden. Kein FTP-Vorschlag.
- Nicht im Tapering.

## Drei Ausbaustufen

1. **Prüfung nach Fahrt und Ausfall** (klein bis mittel, geringes Risiko). Urteil mit Grund, Ausfall über die Wochengrenze, Vorschläge nur über vorhandene Knöpfe. Schließt Lücke 1.
2. **Standortprüfung** (mittel). Wochenampel und Blockbilanz. Schließt Lücke 2.
3. **Folgewochen an das Gefahrene anpassen** (groß, hohes Risiko). Ändert den Plan über mehrere Wochen, immer als Vorschlag. Schließt Lücke 3.

Technisch: ein gemeinsamer Einstieg, eingehängt nach dem Fahrten-Import, beim App-Start und beim Wochenwechsel. Die Kennzahlen gibt es schon (Wochenbilanz, Formkurve, Überlastungszeichen, FTP aus Fahrten, Korridor der Fitness-Checks). Keine neue Seite: Karte auf Heute, Ergebnis im Wochenrückblick, Details im Plan-Check. Der Plan-Generator bleibt unverändert.

## Entscheidungen

1. **Folgewochen an das Gefahrene koppeln:** (a) Vorschlag je Blockbilanz, empfohlen. (b) Wöchentlicher Vorschlag, genauer, aber viele Karten. (c) Senken automatisch, Anheben als Vorschlag: bequem, weitet aber die Ausnahme für automatische Änderungen auf ganze Wochen aus.
2. **Sichtbarkeit bei „passt“:** (a) Eine ruhige Zeile nach der Fahrt plus Wochenampel, empfohlen. (b) Nur bei Abweichung melden.
3. **Schlüsseleinheit über die Wochengrenze:** (a) Ersatz für eine harte Einheit der Folgewoche, empfohlen. (b) Ersatzlos streichen.
4. **Umfang:** alle drei Stufen nacheinander in einem Pull Request (empfohlen wegen Netlify-Kontingent) oder zuerst nur Stufe 1 und 2.

## Risiken

- Geplante und tatsächliche Fitness werden heute unterschiedlich gerechnet (Abweichung bis 3 Punkte pro Woche laut Audit 12.11.2026). Vor dem Bau auf eine Rechenart bringen, sonst gibt es Fehlalarme.
- Die Schwellen 85/115 %, +5/+7 und ±10 % sind Praxisrichtwerte ohne Studienbeleg. Vor der Festlegung an den fünf Testprofilen auf Fehlalarme prüfen.
- Puls-Kennzahlen schwanken mit Hitze, Schlaf und Rolle, deshalb nur als Nebenzeichen.
- Doppelte Hinweise neben Caden, Überlastungskarte und Wochenbilanz: Rangfolge festlegen, höchstens ein Vorschlag pro Tag.
- Der Coach-Code (`src/js/48*`) ist tabu. Die neue Karte muss sich deshalb von außen mit Caden abstimmen.
- War die App wochenlang zu, fehlen Wochenstände. Dann „zu wenig Daten“.
- Laufzeit beim Start nicht gemessen.

## Quellen

Seiler 2010 (Intensitätsverteilung), Mujika und Padilla 2000 (Formverlust), Meeusen 2013 (mehrere Zeichen statt eines Werts), Impellizzeri 2020 (Belastungsquotienten nur als Hinweis), Vermeire 2021 und Passfield 2022 (Fitness-Kurve ist keine Leistungsprognose), Foster 1998/2001 (Belastung aus Empfinden), Allen, Coggan und McGregor 2019 sowie Friel (Praxisrichtwerte).
