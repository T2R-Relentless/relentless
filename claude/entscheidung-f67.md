# F67 – Logbuch-Filter erweitert · Version 263

**Ergebnis:** Im Logbuch filterst du jetzt zusätzlich nach Distanz, Dauer, Höhenmetern, Belastung (TSS), Trainingsart und Bewertung (auch „nur Bestwerte“). Kompakt als 8 Auswahllisten in 4 Zeilen (338 pt hoch, aktive mit türkisem Rahmen). Mit „Sortieren“ stehen die weitesten, längsten oder höhenmeterreichsten Fahrten oben. Mehrere Filter wirken zusammen („und“). Dazu ist der Logbuch-Kopf neu (Vorschlag A, eckig wie die App): vier Kacheln km · Zeit · Höhenmeter · TSS steuern die Grafik, die gewählte zeigt „±x % zum Schnitt“; Woche/Monat/Alles als Segmentleiste, Blättern mit Datum unter der Grafik.
**Ansehen:** Netlify-Vorschau nach dem Hochladen · **Prüfungen:** CI offen (erst nach Push) · 1095 Tests lokal ✓ · Code ✓ · Design ✓ (Kopf nachgeprüft) · Fachlich ✓ (Trainingswissenschaftler)

Bilder (375 pt, je hell/dunkel, DE/EN): `claude/bilder/f67-*.png`. Am wichtigsten sind `f67-a-filter-hell.png` (Filter offen, 4 Filter aktiv) und `f67-b-sortiert-hell.png` (nach Distanz sortiert), für den Kopf `f67-g-oben-hell.png`, `f67-h-tss-hell.png` und `f67-i-vorjahr-hell.png`.

## Deine Entscheidungen
Alle vier sind schon so gebaut, wie empfohlen.
1. **Höhenmeter:** A: je 10 km (flach < 50, wellig 50–99, hügelig 100–149, bergig ab 150 hm) · B: feste Grenzen (< 300, bis 1000, > 1000 hm) → **Empfehlung A**, weil 300 hm auf 20 km hügelig sind, auf 150 km aber flach.
2. **Harte Zusatzfahrten:** A: mindestens 5 min in Leistungszone 5 zählen als „Intervalle“, sonst als „Schwelle“ · B: eigener Chip „Hart“ → **Empfehlung A**, weil das genau ist. Fahrten nur mit Puls zählen als Schwelle, weil der Puls bei kurzen Intervallen zu träge ist.
3. **Rennen:** A: eigener Chip „Rennen“ · B: unter „Intervalle“ → **Empfehlung A**.
4. **Übungseinheiten (Kraft/Mobilität):** Sobald ein Wertefilter oder eine Sortierung aktiv ist, werden sie ausgeblendet, weil sie weder km noch hm noch TSS haben. → **Empfehlung: so lassen.**

## Worauf du in der Vorschau achten kannst
- Logbuch → „Filter“ öffnen und z. B. „60–100 km“ und „hügelig“ wählen. Der Zähler „x von y“ steht oben und bleibt sichtbar.
- „Sortieren: Distanz“ macht eine Liste ohne Wochenköpfe, mit Jahr an jeder Fahrt.
- Je Liste gibt es nur eine Auswahl (z. B. nicht „30–60 oder 60–100 km“ zugleich), dafür ist der Bereich halb so hoch.

## Risiken
- Der Kopf hat keine eigene Leiste km/Zeit/Hm/TSS mehr: Wer die Grafik umschalten will, tippt jetzt auf die Kachel.
- Fahrten ohne einen Wert, z. B. Garmin-Importe ohne Leistung und Puls, fallen bei diesem Filter heraus. Die Liste sagt das dann.
- Ältere Zusatzfahrten werden aus den gespeicherten Rohdaten eingeordnet. Fehlen diese Rohdaten, bleibt die alte Einordnung.
- Der Coach-Fix ist schon mit Version 262 auf main. F67 wird deshalb beim Hochladen auf main gesetzt und bekommt Version 263 (mit neuer Build-ID und Neuigkeiten-Eintrag).

**Freigeben:** „Ja, hochladen“ → ein Pull Request, danach „Squash and merge“ · **Ändern:** sag, was anders sein soll
