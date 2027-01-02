# F95: Gefahrene Zwift-Rennen erkennen (Schritt 2), Plan vom 02.01.2027

Grundlage: Version 306, Planer. Zeilenangaben beziehen sich auf diesen Stand.

## Vorgaben des Besitzers
- Eindeutiger Name bei Rollenfahrt: direkt markieren. Sonst nur fragen, nie still markieren. Immer zurücknehmbar.
- Planänderung nur mit Zustimmung. Vorschlag: nächste offene harte Einheit wird Zone 2. Ein Rennen ersetzt, es kommt nie dazu.
- Gewicht, W/kg, Zwift-Kategorie und Fahrtname nie ins KI-Paket. Daten bleiben im Gerät. Kein überflüssiger Text.

## Ist-Verhalten bei ungeplantem Rennen
| Renntag | Heute | Stelle |
|---|---|---|
| Harte Einheit geplant | als Intervalle bewertet; nächste harte Einheit evtl. automatisch gekürzt | `13:171, 254-257, 290` → `aeSoft` (`48i`) |
| Grundlage | „Zu schnell gefahren“ | `13:171` |
| Ruhetag, Zusatzfahrt | Vorschlag nur, wenn hart am Folgetag | `30:416-461` `paProp` |
| Folgetag hart | Caden R7 stellt evtl. automatisch locker | `48b:70`, `48i` `aeCand` |
| Woche über 120 % | F90-Entlastung innerhalb 48 Std. | `46c` `ppUrteil`, `ppEntlKand` |
| Geplantes Rennen | richtig bewertet | `13:215` |

## Weg
Neue Datei `src/js/43h-zwift-erkennung.js`, Präfix `zwf` (vorher auf freie Namen prüfen).
Speicher `S.p.zwf = {[Fahrt-ID]: {d, st:'ja'|'frage'|'nein', q:'name'|'verlauf'|'user', min}}`, in `MF_PK` (`43d`), gegen `33-sicherheit.js` prüfen.

1. Erkennung **vor** `exeAuto` (Datei `12`, Garmin `25`, Upload an der Einheit `13:275`).
2. `st:'ja'`: `exeEval` gegen `zwrSession({min})`, damit gelten die vorhandenen Rennregeln (Logbuch, `vo2rRace`, `coHrRides`, `maxEvid`).
3. Zusatzfahrt: im Logbuch `t:'race'` statt `null` (`36:25`).
4. Vorschlag nur über den F90-Platz `S.p.pp.v`, Art `entl`, `lk:1`, Kennzeichen `gr:'rennen'`. Suche bis Sonntag, nur `HARD`, kein Long Ride. Texte in `ppTuJa`/`ppVorAnlass` anpassen, Markierung in `ppSigNow`.
5. Frage „War das ein Rennen?“ (Ja, Nein) im Stil der F30-Rückfrage, eigener Platz.
6. „Kein Rennen“ / „Als Rennen werten“ in der Fahrtansicht, mit `mfSnap`/`mfUndoBar`. `mfApply` bewertet bei gleicher Zuordnung nicht neu: `mfCand` + `mfEvalStore` bzw. `mfExtraOff` + `exeExtra` direkt. Angenommenen Vorschlag mit `ppTuZurueck` zurückstellen. Muss auch ohne Sekundenreihen gehen.

Kein Vorschlag: Rennen am Tag einer harten Einheit, geplantes Rennen am selben Tag, keine harte Einheit offen, F90-Ausnahme (krank, Tapering, Urlaub).

## Nie zwei Vorschläge: `zwfSperrt()` bei Rennen oder offener Frage
- `30` `exeExtra`: kein `paProp` (`:449`, `:461`)
- `48i` `aeSoft`, `aeCand`: keine Automatik wegen dieser Fahrt, auch nicht nach Ablehnung; ebenso `13:376`
- Caden R7: `yd.prop` (`48a:48`) auch bei offenem Rennvorschlag, dann `R7p` ohne Knopf
- F90: bei offener Frage keine neue Entlastung. Der Rennvorschlag ersetzt einen offenen F90-Vorschlag, auch vom selben Tag (`ppFrei`). Ein angenommener bleibt, dann nur Text.
- Unbeantwortete Frage verfällt am Ende des Folgetags.

## Alte Fahrten
| Fahrt | Name eindeutig | Verdacht |
|---|---|---|
| Heute, gestern | markieren, Vorschlag | fragen |
| Laufende Woche, älter | markieren, Vorschlag | nichts |
| Vorwoche | markieren | nichts |
| Älter, Einstiegsimport | nichts | nichts |

Höchstens eine Frage je Import, nie erneut nach „Nein“.

## Namensregel (nur `a.in`, Vorspann „Zwift - “ abtrennen), Reihenfolge
1. Eigene Einheit (`W09 Di …`, `relentless-…`, Name einer geplanten Einheit): weder Rennen noch Verdacht.
2. Ausschluss: Pre-Race, Race Prep/Simulation/Day/Pace/Opener/Warm-up, Recon, Practice, Workout, Test, Ramp, Group Ride, Pace Partner.
3. Ganzes Wort: Race, Rennen, ZRL, WTRL, TTT, Crit.

Belegte Namensformen (keine Rennen): „Zwift - Pre-Race“, „Zwift - Hammie Hammer“, „Zwift - Steady Zone 2 Block“, „Zwift - FTP Ramp Test“, „Zwift - Norwegian Method Endurance“, „Zwift - W09 Di 29.12. VO2max 30/15“. Die Form echter Rennnamen ist nicht belegt.

## Testfälle
Alle Namensformen; Rennen auf hartem Tag, Grundlage, Ruhetag, Long Ride, Check, Pendeltag; geplantes Rennen am selben Tag und später; zwei Fahrten, Gruppe, doppelter Import; Ja, Nein, Zurücknehmen vor und nach Annahme; alte Sicherung ohne `zwf`; KI-Paket ohne Fahrtname, Gewicht, W/kg, Kategorie. Nach jedem Fall höchstens ein Knopf zur Planänderung, `S.plan` ohne Zustimmung unverändert, auch am Folgetag.

## Blockierend
Änderung ohne Zustimmung, zwei Vorschläge, stille Markierung bei Verdacht, nicht zurücknehmbare Markierung, Datenabfluss.

## Nicht bauen
intervals.icu, Zwift-Anbindung, Platzierung, Kategorie, Nachmarkieren alter Fahrten, FTP-Automatik, neue Statistik, Umbau von F90.

## Fachliche Regeln
Siehe `claude/fachvorgaben-f95-zwift-erkennung.md`. Bei Widerspruch gelten die Fachregeln, solange sie die Vorgaben des Besitzers einhalten.
