# F55: Befunde Runde 3 (Stand 475fa9d), letzte Korrekturrunde

## Schnappschüsse: eine Regel (Planer)
`bkRestore` übernimmt `hg`, `hgOk`, `hgKi` und `gmBed` immer vom Stand von jetzt. Ein Schnappschuss fasst Gesundheitswerte und Zustimmungen
nie an. Einzige Ausnahme: `S.hg.act` wird beim Wiederherstellen gelöscht (es beschreibt den Plan). Sicherungsdatei (`bkReplaceAll`) bringt
alles mit, Spiegel unverändert.
- `hgSnapFuer` wird zu „immer `hgSnapState(v.state, S)`“, mit `gmBed` in der Feldliste und ohne `act`. `HG_WEGK`, `hgWegAt` und die Marke
  `relentless.hg.weg` entfallen. `hgSnapWeg` bleibt nur zum Löschen aus IndexedDB. `hgKiSet` braucht keine Marke.
- `doReset` (14-ftp-wattmesser.js:253) ruft `hgWeg()` vor `bkPre` auf: „Alles zurücksetzen“ löscht die Gesundheitswerte auch aus den
  Schnappschüssen; Rückgängig bringt sie nicht zurück (wie beim Garmin-Schlüssel). Rückfrage-Text nennt das, deutsch und englisch.
- Tests über `bkRestore`: Matrix 4 Felder × {im Schnappschuss ja/nein} × {jetzt ja/nein} → immer Stand von jetzt; KI aus, dann Rückgängig:
  bleibt aus; Vorschlag angenommen, dann Rückgängig: Plan zurück, `act` weg, Werte samt neuerer Tage bleiben; Zurücksetzen, dann
  Rückgängig: keine Werte, kein Schnappschuss in IndexedDB enthält `hg`; Sicherungsdatei bringt alle vier Felder mit. Überholte Tests aus
  Runde 2 (C2) entsprechend ersetzen.

## Design-Nachprüfung
Wichtig:
N1. Ruhepuls-Legende mit Zusatz „Hohle Punkte: nur Tagesminimum, zählt nicht.“ bleibt auf Englisch deutsch (25b Z. 170, 173): Zusatz als
    eigenes span bzw. Schlüssel ergänzen; Englisch-Test dafür.
Hinweise:
N2. Englische Legende: „limit“ statt „threshold“ (Glossar greift sonst).
N3. Blasse HFV-Punkte auf 55–60 % Deckung (`.hg-pale`, app.css Z. 723).
N4. Fokus nach „Abbrechen“ der Widerruf-Rückfrage zurück auf `#hgWB` (25b Z. 224); nach „Ganzen Hinweis in den Einstellungen lesen“
    Fokus auf den Hinweis (`gmBedMehr`, 25c Z. 44).
N5. Wettkampftag: Überschrift „Eventtag“ statt „Nachtwerte“ (`hgTitel`, 25b Z. 106), englisch „Event day“.
N6. Vorschlagsknöpfe: Text zentrieren (`.hg-kn > button`, app.css Z. 713).
N7. Widerspruch mit auffälligem Wert, Überschrift bleibt „Heute lieber locker“, Satz ohne Doppelung (`hgText`, 25b Z. 115, r.n > 0):
    Schlaf: „Grund: {Grund}. Außerdem war dein Schlaf kürzer als üblich.“ · HFV: „Grund: {Grund}. Außerdem liegt deine HFV etwas unter
    deinem Normalbereich.“ · sonst „Grund: {Grund}.“ Englisch: „Reason: {reason}. Your sleep was also shorter than usual.“ /
    „… Your HRV is also slightly below your normal range.“

## Code-Nachprüfung
N8. Testname und Zusage genau fassen: „ohne Zustimmung geht nichts aus den Nachtwerten ins KI-Paket“ (nicht „in jeder Lage identisch“).
    `hgErsetzt` im Coach-Paket bleibt, wie es ist.
