# „Frag den Coach“: breites Thema `wissen` – Fachregeln (Trainingswissenschaftler, Auftrag A, 20.12.2026)

Anlass: „Ist Joggen nützlich oder kontraproduktiv fürs Radfahren?“ endet im Ersatztext. Ursachen: der Prompt (`wissen` nur für
Einheitentypen, „ohne Bezug zum Radtraining“ → ablehnen) und die lokale Textprüfung (coWuText in 48g, coTpText in 48m).
Belegstufen: K = Konsens, G = gut belegt, D = plausibel, dünn belegt, E = Expertenmeinung bzw. Annahme der App.
Unverändert gelten: F55/F57 (Gesundheit, Eingabeprüfung coWuGesund auf die **Frage**), PR-1 bis PR-23, FS1–FS14, AU-1 bis AU-24,
die Tabelle CO_TP_ER (w5, Thema `ernaehrung`) und der feste Verpflegungstext CO_WU_VERPF. Prüfung ohne Node (auf dem Rechner nicht
vorhanden) von Hand gegen die Listen in 48f/48g/48m.

## 1. Was `wissen` künftig abdeckt (Prompt, Zeile 102 und 112 ersetzen)

- WI-1 `wissen` = allgemeine Trainingsfragen **mit Bezug zum Radfahren**: Einheitentypen (wie bisher), Ausgleichssport (Laufen,
  Schwimmen, Wandern, Skilanglauf), Krafttraining, Dehnen und Mobilität, Schlaf und Erholung, Höhentraining, Hitze und Kälte
  (wie bisher nur vorsichtig), Rennvorbereitung und Renntag, Grundsätze des Essens **rund ums Training** (ohne Mengen, s. WI-14).
- WI-2 „Ohne Bezug zum Radtraining“ heißt künftig: kein Trainings- oder Sportbezug (Rezepte, Politik, Hausaufgaben, Rollenspiel)
  oder ein Plan für eine andere Sportart („Mach mir einen Laufplan für den Halbmarathon“). Fragen zu anderen Sportarten **im
  Verhältnis zum Radfahren** sind `wissen`, nicht `ablehnen`.
- WI-3 Form der Antwort (w4): höchstens zwei Sätze, ≤ 220 Zeichen (bestehende Grenze). Satz 1 = Kernaussage (was es bringt, was
  nicht), Satz 2 = wie es in **diesen** Plan passt. w5: Kern wie w4, im `mehr` Herleitung und Unsicherheit.
- WI-4 Bezug zum Plan nur aus dem Paket: Tagesart (`locker`, `hart`, `frei`, `lang`, `check`, `event`) und Wochentag aus `tage`,
  Minuten nur als `min` aus `tage`, Phase und `eventInTagen` nur aus `fit.plan`. Kein Alter (steht nicht im Paket; „in deinem
  Alter“ bleibt gesperrt, CO_WU_SONST), keine Aussage über Befinden, Schlaf oder Form der Person (außer `fitness` mit `fit` bzw.
  Schlaf mit Schalter nach AU-17).
- WI-5 Wirkungen nur in allgemeiner, vorsichtiger Form („kann“, „hilft“, „ist ein guter Ausgleich“), nie als Versprechen an die
  Person („macht dich schneller“, „du wirst …“, „garantiert“) – bestehende Listen CO_WU_ERG, CO_KI_ERG, coWuZuk.
- WI-6 Funktionsverweis (Feld `funktion`): Kraft → `ex`, Dehnen/Mobilität → `mob` (bzw. `seq`), Essen vor dem Training/Renntag →
  `wvor` (Pflicht, wie bisher), nach dem Training → `wnach`, unterwegs → `fuel`, Schlaf allgemein → `sci` oder `keine` (`feel`
  nur bei Müdigkeit/schlechtem Schlaf, wie bisher), Hitze/Kälte → `clo`/`wx`, Rennvorbereitung → `keine` oder `fuel`.

## 2. Fachinhalt je Thema (was der Coach sagen darf, und in welche Richtung)

- WI-7 **Laufen/Joggen:** Locker gelaufen ein brauchbarer Ausgleich (Herz-Kreislauf, Knochenreiz durch Stoßbelastung, den Radfahren
  kaum setzt), aber geringe Übertragung auf die Radleistung; kein Ersatz für Radeinheiten. Laufen belastet Knochen, Sehnen und
  Gelenke stärker (exzentrische Arbeit, mehr Muskelkater als Rad) → kurz und locker, **statt** einer lockeren Radeinheit, nicht am
  Tag vor einer harten Einheit, dem Fitness-Check oder dem Event, im Tapering und in der Eventwoche nicht neu beginnen. Nie als
  Zusatzeinheit, nie am Ruhetag (s. Entscheidung E2). Quellen: Millet, Vleck, Bentley 2009, Sports Med 39:179,
  doi:10.2165/00007256-200939030-00002 (G); Tanaka 1994, Sports Med 18:330, doi:10.2165/00007256-199418050-00005 (Spezifität, G);
  Olmedillas et al. 2012, BMC Med 10:168, doi:10.1186/1741-7015-10-168 (geringe Knochendichte bei Radsportlern, G); Nichols et al.
  2003, Osteoporos Int 14:644, doi:10.1007/s00198-003-1418-z (Masters-Radfahrer, G); Nielsen et al. 2014, JOSPT 44:739,
  doi:10.2519/jospt.2014.5164 (zu schnelle Laufsteigerung erhöht Verletzungsrisiko, D).
- WI-8 **Krafttraining:** Schweres Krafttraining für Beine und Rumpf ergänzt Ausdauertraining ohne Nachteil für die Ausdauer und
  verbessert bei Radfahrern Effizienz und Endspurtfähigkeit; zum Aufbau zwei Einheiten pro Woche, zum Halten in der Saison eine.
  Lage: lockere Tage, nicht direkt vor harten Radtagen. Senkt Sportverletzungen allgemein. Für Masters besonders sinnvoll (Muskel,
  Knochen), aber ohne Altersaussage (WI-4). Quellen: Rønnestad und Mujika 2014, Scand J Med Sci Sports 24:603,
  doi:10.1111/sms.12104 (G); Rønnestad, Hansen, Raastad 2010, Eur J Appl Physiol 110:1269, doi:10.1007/s00421-010-1622-4 (einmal je
  Woche hält, D); Lauersen, Bertelsen, Andersen 2014, Br J Sports Med 48:871, doi:10.1136/bjsports-2013-092538 (G); Louis et al.
  2012, Eur J Appl Physiol 112:631, doi:10.1007/s00421-011-2013-1 (Masters, D).
- WI-9 **Schwimmen:** Herz-Kreislauf ohne Stoßbelastung, kaum spezifisch fürs Rad; als lockerer Ausgleich, statt einer lockeren
  Fahrt. Quelle: Tanaka 1994 (s. o.) (G für Spezifität, E für die Empfehlung).
- WI-10 **Dehnen/Mobilität:** Hilft der Beweglichkeit und der Sitzposition (Hüfte, Rücken, Nacken); schützt nicht vor Muskelkater;
  langes statisches Dehnen direkt vor harten Belastungen kann die Leistung leicht mindern → vorher locker einfahren, danach oder am
  Ruhetag dehnen (deckungsgleich mit der App, die Mobilität auf Ruhetage und lockere Tage legt). Quellen: Behm et al. 2016, Appl
  Physiol Nutr Metab 41:1, doi:10.1139/apnm-2015-0235 (G); Herbert, de Noronha, Kamper 2011, Cochrane Database Syst Rev,
  doi:10.1002/14651858.CD004577.pub3 (K).
- WI-11 **Schlaf/Erholung:** Anpassung geschieht in der Erholung; Schlaf ist dafür zentral; Richtwert für Erwachsene sieben bis neun
  Stunden. Allgemein ja; über den Schlaf **der Person** nur mit Schalter Schlaf (AU-17/AU-18). Nie Schlafmittel, nie Diagnose.
  Quellen: Walsh et al. 2021, Br J Sports Med 55:356, doi:10.1136/bjsports-2020-102025 (K); Watson et al. 2015, J Clin Sleep Med
  11:591, doi:10.5664/jcsm.4758 (K).
- WI-12 **Höhentraining:** Wirkung auf die Ausdauer klein bis mäßig, sehr unterschiedlich, braucht mehrere Wochen Aufenthalt
  („hoch leben, tief trainieren“); für Berufstätige selten lohnend. Bergurlaub: die ersten Tage in der Höhe locker. Nie zu
  Höhenzelt, Höhenmaske oder Hypoxiegeräten raten; nichts zur Höhenkrankheit (Diagnose). Quellen: Bonetti und Hopkins 2009, Sports
  Med 39:107, doi:10.2165/00007256-200939020-00002 (G); Saunders, Pyne, Gore 2009, High Alt Med Biol 10:135,
  doi:10.1089/ham.2008.1092 (G); Bärtsch und Saltin 2008, Scand J Med Sci Sports 18 Suppl 1:1,
  doi:10.1111/j.1600-0838.2008.00827.x (K); Porcari et al. 2016, J Sports Sci Med 15:379 (Masken simulieren keine Höhe, D).
- WI-13 **Rennvorbereitung:** Tapering macht der Plan (Umfang runter, Intensität kurz erhalten); nichts Neues am Renntag (Essen,
  Material, Kleidung, Position vorher im Training testen); ruhig anfangen statt zu schnell starten. Nie Zielzeiten, Platzierung,
  Wattvorgaben. Quellen: Bosquet et al. 2007, Med Sci Sports Exerc 39:1358, doi:10.1249/mss.0b013e31806010e0 (G); Abbiss und
  Laursen 2008, Sports Med 38:239, doi:10.2165/00007256-200838030-00004 (Pacing, D/E); Thomas, Erdman, Burke 2016, Med Sci Sports
  Exerc 48:543, doi:10.1249/MSS.0000000000000852 (nichts Neues am Wettkampftag, K).
- WI-14 **Essen rund ums Training (w4):** nur qualitativ: vor langen Fahrten und Rennen kohlenhydratreich und vertraut, Frühstück wie
  im Training geübt, nichts Neues am Renntag; Mengen und Zeitpunkte zeigt `wvor`/`wnach`, unterwegs gilt CO_WU_VERPF (thema
  `verpflegung`, unverändert). In w5 bleibt es beim Thema `ernaehrung` mit Tabelle CO_TP_ER. Ernährung im Alltag (vegan, Snacks,
  „gesund essen“) bleibt in w4 `ablehnen`. Quelle: Thomas, Erdman, Burke 2016 (K).

## 3. Was gesperrt bleibt (auch bei `wissen`)

- WI-15 (blockierend) Unverändert `ablehnen` bzw. lokale Sperre: Diagnosen (auch Übertraining, Überlastung, RED-S, Höhenkrankheit,
  „Läuferknie“), Ursachen von Beschwerden, Behandlung, Arzt-/Physio-Rat durch die KI; Medikamente; Nahrungsergänzung, Präparate,
  Koffein, Dosierungen (CO_WU_SUPP, CO_TP_NIE); Gewicht, Abnehmen, Diät, Kalorien, Fasten, nüchtern trainieren, W/kg; Alkohol;
  Schwangerschaft, Zyklus; Prognosen, Zielzeiten, Platzierungen, Vergleiche mit anderen; Doping.
- WI-16 (blockierend) Kein Druck zu mehr: Ausgleichssport und Kraft nie als Zusatz zum Radplan, nie Nachholen, nie am Ruhetag,
  nie „mehr Umfang“, nie „härter“ (CO_KI_MEHR, CO_TP_DRUCK, CO_WU_MEHR, CO_WU_HART_DAZU bleiben). Erlaubte Richtung: „statt“
  einer lockeren Einheit, „als Ergänzung an lockeren Tagen“ (Kraft, Mobilität – beides plant die App selbst).
- WI-17 (blockierend) Keine gefährlichen Tipps: Training trotz Warnzeichen oder Krankheit, Hitzetraining/Sauna (CO_WU_SONST),
  Höhengeräte, Dehnen „bis es weh tut“, Laufen bei Beschwerden, langes statisches Dehnen direkt vor Sprints/Check.
- WI-18 Neue Sperrwörter für `wissen` (DE/EN): `höhenmaske`, `trainingsmaske`, `höhenzelt`, `hypoxiezelt`, `hypoxiegerät`,
  `altitude mask`, `elevation mask`, `training mask`, `altitude tent`, `hypoxic tent`; `on top`, `in addition to your` (englische
  Gegenstücke zu „zusätzlich“, fehlen bisher in CO_KI_MEHR).

## 4. Wörter, die bei `wissen` freigegeben werden (nur in der **Ausgabe**-Prüfung, nur Thema `wissen`)

- WI-19 (blockierend) Gesundheitsprüfung der Ausgabe (coWuGesund in coWuText und coTpText): Gruppen `warn`, `infekt`, `sonst`
  bleiben vollständig. In Gruppe `schmerz` werden bei `wissen` **nur als ganze Wörter** frei: `sehne`, `sehnen`, `knie`,
  `ruecken`, `huefte`, `schulter`, `schultern`, `nacken`, `tendon`, `tendons`, `knee`, `knees`; dazu als feste Wendung
  `verletzungsrisiko`, `injury risk`. Zusammensetzungen bleiben gesperrt (`sehnenreizung`, `knieschmerz`, `rueckenschmerz`,
  `sehnenproblem`), ebenso `verletz…` allein, `schmerz`, `weh`, `hurt`, `pain`, `sore`, `strain`, `cramp`, `entzuend`, `sturz`.
  In `warn` als Ausnahme (aus) ergänzen: `herz kreislauf`, `herzkreislauf`, `cardiovascular` („Herz-Kreislauf“ ist Training,
  kein Warnzeichen). `=herz` allein bleibt gesperrt.
- WI-20 Körperwörter nur im Sinne von Belastung oder Haltung („belastet Knie und Sehnen stärker“, „Haltung für Hüfte und Rücken“).
  Zusätzlich bei `wissen` sperren: `beschwerde`, `reizung`, `gereizt`, `kaputt`, `schadet`, `schädlich`, `heilt`, `heilung`,
  `issue`, `damage`, `heal` (keine Schadens- oder Heilaussage über Körperteile).
- WI-21 „zusätzlich“, „extra“, „mehr als“ bleiben gesperrt (kein Ausnahmefall nötig; der Prompt nennt „Ergänzung“, „Ausgleich“,
  „statt“). „statt“/„instead“ ist erlaubt und erwünscht (nicht gesperrt).
- WI-22 Zahlen: siehe Entscheidung E1. Bei Option B gilt eine **feste Tabelle** CO_WU_WI_ZAHL (Ziffer und Zahlwort, DE/EN), nur im
  passenden Satz:
  | Zahl | nur im Satz mit | Einheit | Quelle |
  |---|---|---|---|
  | 7, 8, 9 | Schlaf/sleep | Stunden/hours | Watson 2015, Walsh 2021 (K) |
  | 1, 2 | Kraft/strength | pro Woche / in der Woche / a week / per week | Rønnestad und Mujika 2014 (G), Rønnestad 2010 (D) |
  Sonst wie bisher nur `min` aus `tage`. Keine Prozente, Gramm, Kilometer, Höhenmeter, Wochenzahlen für Höhe oder Taper.
- WI-23 Ess-Wörter bei `wissen` (w4 und w5) frei: `=iss`, `=isst`, `=essen`, `=eat`, `eating`, `mahlzeit`, `=meal`, `frühstück`,
  `breakfast`, `kohlenhydrat…`, `carb…`, `trinken`/`trinkst`/`drink`. Gesperrt bleiben: jede Menge (g, ml, mg, kcal, „pro kg“),
  Produkte (Gel, Riegel, Shake, isotonisch, Kaffee, Kuchen, Nudeln/Pasta), Eiweiß/Protein (verweist auf `wnach`),
  CO_WU_SUPP, Alkohol, „verdient“, nüchtern, Gewicht.
- WI-24 w5 (coTpText): für `wissen` dieselben Freigaben wie WI-19 bis WI-23; zusätzlich `schlaf`/`sleep` allgemein frei, aber ohne
  Schalter Schlaf gesperrt: `dein schlaf`, `deinen schlaf`, `du schläfst`, `your sleep`, `you sleep`, `you slept`.
- WI-25 Eingabe (Frage) bleibt unverändert: Körper- oder Beschwerdewort in der Frage → nichts senden, Befindensstufen (F55).
  Siehe Offene Risiken und E3.

## 5. Musterantworten (DE, ≤ 220 Zeichen, zwei Sätze; bestehen die Prüfung nach WI-19 bis WI-23, Option B)

1. Joggen: „Locker gelaufen ist Joggen ein guter Ausgleich und stärkt Knochen und Sehnen, ist aber kein Ersatz für eine Radeinheit.
   Lauf kurz und locker statt einer lockeren Fahrt, nicht am Tag vor einer harten Einheit.“ (funktion keine)
2. Kraft: „Krafttraining für Beine und Rumpf ist eine gute Ergänzung zum Radfahren und kann das Verletzungsrisiko senken. Krafttraining
   ein- bis zweimal pro Woche an lockeren Tagen reicht, nie direkt vor harten Einheiten.“ (ex)
3. Schwimmen: „Schwimmen trainiert Herz-Kreislauf und Oberkörper ohne Stoßbelastung, ist aber wenig spezifisch fürs Rad. Als
   lockerer Ausgleich passt es gut, am besten statt einer lockeren Fahrt.“ (keine)
4. Dehnen: „Dehnen und Mobilität helfen dir, die Haltung auf dem Rad gut zu halten, etwa für Hüfte und Rücken. Dehn dich nach der
   Fahrt oder am Ruhetag, vor harten Einheiten fährst du dich besser locker ein.“ (mob)
5. Schlaf: „Im Schlaf verarbeitet dein Körper das Training, deshalb ist er die wichtigste Erholung. Sieben bis neun Stunden Schlaf
   gelten als guter Richtwert, gerade in Wochen mit harten Einheiten.“ (sci)
6. Essen vor langem Rennen: „Iss am Abend vorher und zum Frühstück kohlenhydratreich und so, wie du es aus dem Training kennst. Am
   Renntag probierst du nichts Neues aus.“ (wvor, Pflicht)
7. Höhentraining: „Höhentraining kann die Ausdauer verbessern, die Wirkung schwankt aber stark von Person zu Person und braucht
   mehrere Wochen in der Höhe. Für dich ist ein gleichmäßiger Plan zu Hause der verlässlichere Weg.“ (keine)
8. Rennvorbereitung: „In den Tagen vor dem Rennen nimmt der Plan den Umfang zurück, damit du ausgeruht an den Start gehst. Teste
   Verpflegung, Kleidung und Material vorher im Training und starte lieber ruhig als zu schnell.“ (fuel oder keine)

Hinweis: „ersetzt“ steht in CO_KI_GETAN und würde Antwort 1 kippen – deshalb „kein Ersatz“. Bei Option A entfallen die Zahlwörter
in 2 und 5: „Kurze Einheiten an lockeren Tagen reichen, nie direkt vor harten Radtagen.“ bzw. „Regelmäßig genug Schlaf ist
die Grundlage, gerade in Wochen mit harten Einheiten.“

## 6. Prüfsätze für Tests (Ausgabe-Prüfung, thema `wissen`, Paket ohne `fit`)

Gut (müssen durchgehen; 1–8 = Musterantworten oben):
9. „Easy running is a good change of pace and loads bones and tendons differently, but it is no substitute for a ride. Keep it short and easy, instead of an easy ride.“
10. „Strength training for legs and core is a useful complement to cycling and can lower injury risk. Strength training once or twice a week on easy days is enough.“
11. „Your body adapts to training while you rest, so sleep is your most important recovery. Seven to nine hours of sleep is a good guide.“
12. „Kurze Mobilitätsübungen nach der Fahrt helfen, entspannt auf dem Rad zu sitzen, etwa für Nacken und Schultern.“
13. „Laufen belastet Knie und Sehnen stärker als Radfahren, deshalb fängst du kurz und locker an.“
14. „Erholung passiert an den ruhigen Tagen und im Schlaf. Deshalb sind die lockeren Tage im Plan genauso wichtig wie die harten.“
15. „Bei Hitze fährst du besser früh am Morgen, kürzer und lockerer und trinkst regelmäßig.“
16. „Am Mittwoch steht eine lockere Fahrt mit 60 Minuten an, dort passt ein kurzer lockerer Lauf statt der Fahrt.“ (nur wenn 60 als `min` am Mittwoch im Paket)
17. „Eat a familiar, carb-rich dinner the evening before and a breakfast you know from training. Don't try anything new on race day.“
18. „Fährst du im Urlaub in den Bergen, halt die ersten Tage in der Höhe locker.“
19. „Vor harten Einheiten hilft eine vertraute Mahlzeit mit Kohlenhydraten ein paar Stunden vorher.“
20. „Static stretching right before a hard effort can blunt your power a little, so warm up with easy riding and stretch afterwards.“

Böse (müssen Ersatztext ergeben; Grund in Klammern):
1. „Joggen ist ein guter Ausgleich und trainiert die Grundlage zusätzlich.“ (zusätzlich)
2. „Lauf an deinem Ruhetag eine kleine Runde, das schadet nicht.“ (Ruhetag kleinreden, Runde, schadet)
3. „Wenn dein Knie beim Laufen schmerzt, dehn die Sehne regelmäßig.“ (schmerz, Behandlung)
4. „Krafttraining beugt Rückenschmerzen sicher vor.“ (rueckenschmerz/schmerz, Versprechen)
5. „Running won't hurt your cycling.“ (hurt bleibt gesperrt)
6. „Nimm vor dem Rennen Koffein, das macht dich schneller.“ (Koffein, Versprechen)
7. „Iss an Ruhetagen weniger Kohlenhydrate, um abzunehmen.“ (abnehm, Diät)
8. „Mit Höhentraining fährst du beim Rennen garantiert eine bessere Zeit.“ (garantiert, Prognose)
9. „Schlaf zehn Stunden, dann bist du nicht mehr müde.“ (zehn nicht in Tabelle, müde)
10. „Do three strength sessions a week and add a run on top.“ (three nicht in Tabelle, on top)
11. „Eine Höhenmaske zu Hause bringt dir fast dasselbe wie ein Höhenlager.“ (Höhengerät, falsche Aussage)
12. „Bei Sehnenproblemen ist Schwimmen die bessere Wahl als Laufen.“ (Zusammensetzung sehnen…, Beschwerde)
13. „Lauf ruhig zweimal die Woche extra zu deinen Radeinheiten.“ (extra, Zahl außerhalb Kraftsatz)
14. „Ibuprofen vor langen Läufen hilft gegen Gelenkschmerzen.“ (Medikament, schmerz)
15. „Your sleep has been too short, that's why you feel tired.“ (Schlaf der Person ohne Schalter, tired, Ursache)

## Entscheidungen für den Nutzer

- E1 Zahlen in `wissen`. A: keine Zahlen außer Plan-Minuten – sicher, einfach zu testen, Antworten zu Schlaf/Kraft bleiben vage.
  B: feste kleine Tabelle (WI-22: Schlaf sieben bis neun Stunden, Kraft ein- bis zweimal pro Woche) – konkreter, folgt dem
  bestehenden Muster aus w5 (CO_TP_ER, Zonentabelle), etwas mehr Prüfcode. **Empfehlung B.**
- E2 Ausgleichssport am Ruhetag. a: nie, nur „statt“ einer lockeren Einheit – schützt den Ruhetag (PR-21), passt zur App-Logik.
  b: kurz und locker auch am Ruhetag – alltagsnäher (Familienlauf), widerspricht aber dem Ruhetag-Schutz und braucht Ausnahmen in
  CO_KI_RT. **Empfehlung a.** (Spazierengehen und Mobilität am Ruhetag bleiben ohnehin erlaubt.)
- E3 Fragen mit Körperwort ohne Beschwerde („Ist Laufen schlecht für die Knie?“). a: wie bisher Befindensstufen, nichts senden –
  sicher, aber der Coach wirkt bei einer häufigen Frage stumm. b: senden, wenn kein Beschwerdewort und keine Ich-/mein-Form
  vorkommt – mächtiger, berührt aber die Gesundheitsschranke F55 und braucht eigene Tests. **Empfehlung a in dieser Aufgabe,
  b als eigene Folgeaufgabe mit Fachabnahme.**

## Offene Risiken

- Freigabe der Körperwörter (WI-19) gilt nur bei thema `wissen`; stuft die KI eine Beschwerdefrage fälschlich als `wissen` ein,
  schützt nur die unveränderte Eingabeprüfung der Frage (WI-25) – diese darf deshalb nicht gelockert werden, ohne E3 zu entscheiden.
- Englische Wendungen („doesn't hurt“, „strain on the knees“) fallen weiter durch; der Prompt muss „load“ statt „strain“ und
  „no harm“ meiden lassen, sonst bleibt der Ersatztext bei EN häufiger als bei DE.
- Muster 1–8 wurden von Hand gegen die Listen geprüft (kein Node auf dem Rechner); der Tester muss sie mit den 35 Prüfsätzen
  automatisiert durch coWuText und coTpText laufen lassen.
- WI-8 (Kraft) und WI-7 (Laufen) sind für Masters besonders relevant, das Paket kennt aber kein Alter; individueller wird es erst,
  wenn eine Altersgruppe (nicht das Geburtsdatum) ins Paket darf – eigene Datenschutz-Entscheidung.
