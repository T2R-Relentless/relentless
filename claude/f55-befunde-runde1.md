# F55: Befunde Code-Prüfung Paket 1 (Stand 629af82), für P3 zu beheben

1. **Wichtig:** „Rückgängig“ und die Schnappschüsse im Gerät (`bkPre`, bis zu 7 Tages- und 8 Vorher-Stände, `29-datensicherung.js:81-92`)
   bringen nach Widerruf oder Trennen `S.hg` und `S.hgOk` zurück; die App ruft dann ohne neue Zustimmung ab. Lösung: `hgWeg` entfernt
   `hg`/`hgOk` aus allen Schnappschüssen im Gerät, und beim Wiederherstellen eines Schnappschusses wird eine widerrufene Zustimmung nie
   wiederhergestellt. Mit Test. Eine vom Nutzer selbst geladene Sicherungsdatei darf die Werte dagegen zurückbringen.
2. Hinweis: `25a:39, 40, 107` Objekt als Datum oder in `fehlt` wirft TypeError, `tryAt` bleibt ungesetzt, Stundengrenze entfällt.
   `typeof … === 'string'` prüfen, `hgLies` in `hgSync` in try/catch, `tryAt` immer setzen.
3. Hinweis: `lib/garmin-gesundheit.mjs:65-67` HFV, VO2max, Gewicht nur bei 400 gestückelt. HFV von vornherein in Stücken zu 28 Tagen.
4. Hinweis: `25a:89-96, 109` dauerhafte stündliche Abrufe ohne Nachtwerte bzw. bei dauerhaft gesperrtem Teil. Abstand nach wiederholten
   leeren Versuchen am selben Tag vergrößern (z. B. 1, 2, 4 Std.), dauerhaft fehlende Teile nicht jedes Mal über 90 Tage nachfordern.
   Ein einzelnes 401/403 auf einer Teiladresse darf nicht den ganzen Abruf als Anmeldefehler beenden.
5. Hinweis: `tools/test.py:237-241` Profilordner bleiben bei Abbruch liegen; SIGTERM/SIGHUP behandeln, beim Start nichts Fremdes löschen.
