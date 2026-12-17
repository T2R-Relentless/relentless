# Bericht – Coach-Karte im hellen Design

## Eckdaten
- Branch `feature/coach-hell` (auf Version 243, `feature/uebungsvideos-4`), Version 244, Build-ID unverändert (kein Pop-up)

## Umsetzung
- Bisher war die Coach-Karte in beiden Designs dunkel-lila (F48). Jetzt folgt sie der Hell/Dunkel-Einstellung, ohne eigenen Schalter.
- Hell: weiße Karte, lila Rand (`--coachLine`), innere Kästen zart lila (`--coachTint`), Hauptknopf in Coach-Lila. Wunsch des Nutzers nach dem ersten Entwurf: Hintergrund weiß, Rand weiterhin lila.
- Dunkel: unverändert (9 Ansichten vorher/nachher bytegleich).
- Nur `src/css/app.css` (`.panel.cocard`), keine Änderung an Texten oder Logik.
- Nur im hellen Design zusätzlich: Platzhalter „Nachfragen“ kräftiger, gewählte Kachel beim Überfahren lesbar, kräftigerer Warnrand.

## Tests
- `tests/krank-kraft.test.js`: Fläche, Rand und Kontrast je Design; neuer Test für Antwort, Laden, Fehler, Gesundheitshinweis, Übernommen und Platzhalter (≥ 4,5:1).

## Offen, schon vorher vorhanden
- Dunkles Design: Die gewählte Kachel ist beim Überfahren mit der Maus kaum lesbar (etwa 1,1:1). Nicht geändert, weil das dunkle Design unverändert bleiben soll.
