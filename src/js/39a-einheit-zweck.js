/* ---------- Wozu diese Einheit? Caden erklärt Zweck und Form jeder Einheit ----------
   Feste Texte (kein Netz, keine Kosten), fachlich vorgegeben und abgenommen: z = was die Einheit bringt, f = warum genau diese Form,
   jeweils [Deutsch, Englisch]. Gezeigt in den Tagesdetails (ezUi, 17-export-garmin-fit.js) und als Antwort auf Fragen wie
   „Warum heute 30/15 und keine langen Intervalle?“ (ezFrage, vor der KI in coWuSend, 48g).
   Regeln: Die Erklärung folgt der tatsächlichen Einheit (Struktur vor Name), nie dem Original eines entschärften Tages. Unbekannte
   Einheit = kein Text. Ein Grund aus dem Plan (ezJetzt) steht nur da, wenn er sicher gilt. 30/15 und lange Intervalle werden nie als
   Rangfolge dargestellt: Studien mit kleinen Gruppen sahen 30/15 vorn (Rønnestad 2015, 2020), Übersichten sehen lange Intervalle
   gleichauf oder vorn (Wen 2019, Held 2026). */
const EZ_TXT = {
  "vo2-3015":{z:["Das trainiert, wie viel Sauerstoff dein Körper aufnehmen und nutzen kann. Davon profitierst du überall, wo es richtig hart wird.", "This trains how much oxygen your body can take in and use. That helps you wherever it gets really hard."],
    f:["In 15 Sekunden erholst du dich kaum, die Atmung bleibt oben. So sammelst du viel harte Zeit in kleinen Häppchen statt minutenlang am Stück. Lange Intervalle wirken auch, hier übst du dazu das Antreten.", "You barely recover in 15 seconds, so your breathing stays high. You collect plenty of hard time in small bites instead of minutes at a stretch. Long intervals work too, here you also practise accelerating."]},
  "vo2-4020":{z:["Das trainiert, wie viel Sauerstoff dein Körper aufnehmen und nutzen kann, verpackt in viele kurze Tempowechsel.", "This trains how much oxygen your body can take in and use, packed into many short changes of pace."],
    f:["Wie 30/15, nur mit etwas längeren harten Stücken. Die Pausen sind so kurz, dass die Atmung oben bleibt. Gut, wenn dir minutenlange Intervalle schwerfallen oder du Antritte üben willst.", "Like 30/15, just with slightly longer hard parts. The breaks are so short that your breathing stays high. Good if minutes-long intervals are tough for you or you want to practise accelerating."]},
  "vo2-1m":{z:["Das bringt Atmung und Kreislauf auf Touren und gewöhnt dich an kurze, harte Stücke.", "This gets your breathing and circulation going and gets you used to short, hard efforts."],
    f:["Eine Minute ist überschaubar, die Pause gleich lang. Das macht die Einheit gut einteilbar. Dafür brauchst du mehr Wiederholungen, denn jedes Mal dauert es etwas, bis die Atmung oben ist.", "One minute is manageable and the break is just as long, so the session is easy to pace. You need more repeats though, because it takes a while each time until your breathing is up."]},
  "vo2-2m":{z:["Das trainiert, wie viel Sauerstoff dein Körper aufnehmen und nutzen kann, in gut machbaren Stücken.", "This trains how much oxygen your body can take in and use, in manageable chunks."],
    f:["Zwei Minuten sind der Mittelweg: lang genug, dass die Atmung richtig hochkommt, kurz genug, dass du das Tempo bis zum letzten Intervall hältst.", "Two minutes are the middle way: long enough for your breathing to really come up, short enough to hold the pace until the last interval."]},
  "vo2-3m":{z:["Das trainiert, wie viel Sauerstoff dein Körper aufnehmen und nutzen kann. Davon profitierst du an kurzen, harten Anstiegen.", "This trains how much oxygen your body can take in and use. That helps you on short, hard climbs."],
    f:["Am Anfang braucht dein Körper etwas zum Hochfahren, danach zählt es. Drei Minuten lassen dafür genug Zeit und sind leichter gleichmäßig zu fahren als fünf.", "At the start your body needs a moment to get going, after that it counts. Three minutes leave enough time for this and are easier to ride evenly than five."]},
  "vo2-45m":{z:["Das trainiert, wie viel Sauerstoff dein Körper aufnehmen und nutzen kann. Davon profitierst du an Anstiegen von einigen Minuten.", "This trains how much oxygen your body can take in and use. That helps you on climbs of a few minutes."],
    f:["Am Stück statt 30/15, weil du hier übst, hartes Tempo ohne Unterbrechung zu halten, wie am Berg. Beide Formen wirken. Geh ruhig los: Wer zu schnell startet, bricht hinten ein.", "In one piece instead of 30/15, because here you practise holding a hard pace without a break, like on a climb. Both forms work. Start calmly: go out too fast and you fade at the end."]},
  "vo2-6m":{z:["Lange, harte Intervalle: Sie trainieren deine Sauerstoffaufnahme und das Durchhalten.", "Long, hard intervals: they train your oxygen uptake and your staying power."],
    f:["Länger heißt hier: etwas weniger hart. Du sammelst mehr Zeit, ohne ans Limit zu gehen. Kürzere Intervalle wären intensiver, dafür mit weniger Minuten.", "Longer here means a little less hard. You collect more time without going to the limit. Shorter intervals would be more intense, but with fewer minutes."]},
  "vo2-8m":{z:["Viel Zeit knapp über der Schwelle: Das trainiert Sauerstoffaufnahme und Dauertempo zugleich.", "Plenty of time just above threshold: this trains oxygen uptake and sustained pace at once."],
    f:["Acht Minuten zwingen dich, etwas ruhiger zu fahren als bei kurzen Intervallen. Dafür kommt mehr harte Zeit zusammen. Wähl das Tempo so, dass auch das letzte Intervall noch gelingt.", "Eight minutes force you to ride a bit calmer than in short intervals. In return you collect more hard time. Pick a pace that still lets you finish the last interval."]},
  "vo2-pyr":{z:["Das trainiert, wie viel Sauerstoff dein Körper aufnehmen und nutzen kann, mit wechselnder Länge.", "This trains how much oxygen your body can take in and use, with changing lengths."],
    f:["Erst kürzer, dann länger, dann wieder kürzer: So kommst du gut rein und hast das längste Stück nicht am Schluss. Der Reiz ist ähnlich wie bei gleich langen Intervallen, nur abwechslungsreicher.", "Shorter first, then longer, then shorter again: you get into it well and the longest part is not at the end. The stimulus is similar to intervals of equal length, just more varied."]},
  "vo2-auf":{z:["Das hält deine Form wach, ohne dich müde zu machen.", "This keeps your form awake without tiring you out."],
    f:["Wenige kurze Intervalle mit langen Pausen: genug für einen harten Reiz, zu wenig für große Ermüdung. Mehr davon wäre in dieser Woche nur zusätzliche Belastung.", "A few short intervals with long breaks: enough for a hard stimulus, too little for much fatigue. More of them this week would only add load."]},
  "rampen":{z:["Das übt kurze, steile Anstiege: zügig rein und oben noch mal drüberdrücken.", "This practises short, steep climbs: into them briskly and one more push over the top."],
    f:["Eine Minute wie an einer echten Rampe, härter als bei längeren Intervallen. Die lange Pause ist Absicht: So kannst du jede Wiederholung kräftig fahren, statt nur müde zu werden.", "One minute like on a real ramp, harder than in longer intervals. The long break is on purpose: you can ride every repeat strongly instead of just getting tired."]},
  "antritt":{z:["Das trainiert kräftiges Antreten, etwa um eine Lücke zu schließen oder einer Attacke zu folgen.", "This trains strong accelerations, for example to close a gap or follow an attack."],
    f:["Kurz und voll, dann lange locker. Anders als bei 30/15 geht es um Kraft im Antritt und nicht um Dauerbelastung. Mit kurzen Pausen würde jeder Antritt schwächer.", "Short and all out, then easy for a long time. Unlike 30/15 this is about the punch in your acceleration, not sustained load. With short breaks every acceleration would get weaker."]},
  "sprint":{z:["Das trainiert deine Spritzigkeit: Muskeln und Nerven üben, schnell viel Kraft aufs Pedal zu bringen.", "This trains your snap: muscles and nerves practise putting a lot of force on the pedals quickly."],
    f:["Nur wenige Sekunden, weil du volles Tempo nicht länger halten kannst. Die langen Pausen gehören dazu: Nur erholt sprintest du wirklich schnell. Bei müden Beinen lass sie weg.", "Only a few seconds, because you cannot hold full speed any longer. The long breaks are part of it: you only sprint really fast when recovered. Skip them if your legs are tired."]},
  "ou-lang":{z:["Das trainiert, nach einer Tempospitze zügig weiterzufahren, statt locker lassen zu müssen.", "This trains riding on briskly after a surge instead of having to ease off."],
    f:["Du wechselst knapp über und knapp unter die Schwelle, also dein Tempo für etwa 30 bis 60 Minuten. Gleichmäßig wäre einfacher, aber am Berg und in der Gruppe wechselt das Tempo ständig.", "You switch between just above and just below threshold, the pace you can hold for about 30 to 60 minutes. Steady would be easier, but on climbs and in a group the pace changes all the time."]},
  "ou-leicht":{z:["Das gewöhnt dich an Tempowechsel, ohne dass es richtig hart wird.", "This gets you used to changes of pace without it getting really hard."],
    f:["Die sanfte Variante: Die schnellen Stücke gehen höchstens knapp über deine Schwelle, dazwischen bleibst du zügig. So übst du den Wechsel in einer milden Form.", "The gentle version: the fast parts go just above your threshold at most, in between you stay brisk. You practise the change in a mild form."]},
  "ou-att":{z:["Das übt, kräftig anzutreten und danach zügig weiterzufahren, wie hinter einer Kuppe oder Kurve.", "This practises accelerating hard and then riding on briskly, like after a crest or a corner."],
    f:["Bei reinen Sprints erholst du dich voll. Hier fährst du nach dem Antritt zügig weiter, das kommt dem Fahren in der Gruppe oder im Rennen näher.", "In pure sprints you recover fully. Here you keep riding briskly after the acceleration, which is closer to riding in a group or a race."]},
  "thr-lang":{z:["Das hebt das Tempo, das du lange halten kannst. Davon profitierst du an langen Anstiegen und beim Zeitfahren.", "This raises the pace you can hold for a long time. That helps on long climbs and in time trials."],
    f:["Lange Blöcke üben, gleichmäßig zu fahren und dranzubleiben. Noch härter ginge nur kürzer. Hier zählt die Zeit im zügigen Bereich, darum lieber etwas ruhiger starten.", "Long blocks practise riding evenly and staying with it. Any harder would have to be shorter. What counts here is time at a brisk pace, so start a little calmer."]},
  "thr-kurz":{z:["Das hebt das Tempo, das du lange halten kannst, in gut machbaren Blöcken.", "This raises the pace you can hold for a long time, in manageable blocks."],
    f:["Die Pausen teilen die Belastung auf, so bleibt jeder Block gleichmäßig. Längere Blöcke wären näher am echten Dauertempo, fallen aber vielen schwerer. Beides hat seinen Platz.", "The breaks split up the load, so every block stays even. Longer blocks would be closer to your real sustained pace, but many find them harder. Both have their place."]},
  "thr-berg":{z:["Das übt gleichmäßiges, kräftiges Fahren an langen Anstiegen.", "This practises steady, strong riding on long climbs."],
    f:["Bergauf trittst du meist langsamer, darum üben wir das hier so. Mehr Fortschritt als mit normaler Trittfrequenz ist nicht belegt. Melden sich die Knie, schalte leichter.", "You usually pedal more slowly uphill, so that is how we practise it here. More progress than with a normal cadence is not proven. If your knees complain, shift to an easier gear."]},
  "thr-lth":{z:["Das trainiert, an langen Anstiegen zügig und gleichmäßig zu fahren.", "This trains riding long climbs briskly and evenly."],
    f:["Knapp unter der Schwelle statt genau darauf: So hältst du die Blöcke sauber durch. Im Event fährst du lange Anstiege meist noch etwas ruhiger, damit am Ende Kraft übrig ist.", "Just below threshold instead of right on it: you finish the blocks cleanly. In the event you usually ride long climbs a little calmer still, so you have energy left at the end."]},
  "thr-pyr":{z:["Das hebt das Tempo, das du lange halten kannst, mit wechselnder Blocklänge.", "This raises the pace you can hold for a long time, with changing block lengths."],
    f:["Der längste Block liegt in der Mitte, zum Ende wird es wieder kürzer. Das ist vor allem Abwechslung und leichter für den Kopf. Der Reiz ist ähnlich wie bei gleich langen Blöcken.", "The longest block is in the middle, towards the end it gets shorter again. That is mainly variety and easier on the mind. The stimulus is similar to blocks of equal length."]},
  "sst":{z:["Zügig, aber kontrolliert: Das trainiert, ein ordentliches Tempo lange zu halten.", "Brisk but controlled: this trains holding a decent pace for a long time."],
    f:["Sweet Spot heißt knapp unter der Schwelle. Du schaffst davon mehr Zeit am Stück als bei harten Intervallen und bist meist schneller wieder fit. Es ersetzt die harten Einheiten aber nicht.", "Sweet spot means just below threshold. You can do more of it at a stretch than of hard intervals and usually feel fresh again sooner. It does not replace the hard sessions though."]},
  "sst-lang":{z:["Das trainiert, zügiges Tempo über lange Blöcke zu halten, wie an einem langen Anstieg.", "This trains holding a brisk pace over long blocks, like on a long climb."],
    f:["Lange Blöcke statt vieler kurzer: Du übst Einteilung, Sitzposition und Trinken unter Belastung. Härter soll es nicht werden, sonst hältst du die Länge nicht durch.", "Long blocks instead of many short ones: you practise pacing, your position and drinking under load. It should not get harder, or you will not last the distance."]},
  "sst-kraft":{z:["Das gewöhnt dich an schweres, langsames Treten, etwa für steile Anstiege.", "This gets you used to heavy, slow pedalling, for example on steep climbs."],
    f:["Das ist Abwechslung und Übung. Mehr Fortschritt als mit normaler Trittfrequenz ist nicht belegt, und Krafttraining ersetzt es nicht. Melden sich die Knie, tritt einfach normal.", "This is variety and practice. More progress than with a normal cadence is not proven, and it does not replace strength training. If your knees complain, just pedal normally."]},
  "sst-tritt":{z:["Zügiges Tempo mit wechselnder Trittfrequenz: Du lernst, dich ans Gelände anzupassen.", "Brisk pace with changing cadence: you learn to adapt to the terrain."],
    f:["Die Anstrengung bleibt gleich, nur das Treten ändert sich. So merkst du, was dir wann liegt. Eine Trittfrequenz, die für alle die beste ist, gibt es nicht.", "The effort stays the same, only the pedalling changes. You notice what suits you when. There is no single cadence that is best for everyone."]},
  "tempo":{z:["Das trainiert gleichmäßiges, flottes Fahren über lange Zeit.", "This trains steady, lively riding over a long time."],
    f:["Eine Stufe unter Sweet Spot: Du kannst noch kurze Sätze sprechen. Dafür bleibt es lange machbar, und du kannst Essen und Trinken in Bewegung üben.", "One step below sweet spot: you can still speak in short sentences. In return it stays doable for a long time, and you can practise eating and drinking on the move."]},
  "base":{z:["Das stärkt deine Ausdauer und ermüdet dich weniger als harte Einheiten. Darauf baut alles andere auf.", "This builds your endurance and tires you less than hard sessions. Everything else builds on it."],
    f:["Locker ist Absicht: Schneller fahren macht vor allem müder und bringt nicht automatisch mehr. So sammelst du Zeit im Sattel und bist an den harten Tagen frisch.", "Easy is on purpose: riding faster mostly makes you more tired and does not automatically bring more. You collect time in the saddle and are fresh for the hard days."]},
  "base-cad":{z:["Lockere Ausdauer, dazu übst du schnelles, ruhiges Treten.", "Easy endurance, plus practice in fast, smooth pedalling."],
    f:["Nur das Treten wird schneller, die Anstrengung bleibt locker. Es geht um Gefühl und Abwechslung. Ein direkter Leistungsvorteil ist nicht belegt.", "Only the pedalling gets faster, the effort stays easy. It is about feel and variety. A direct performance benefit is not proven."]},
  "base-tech":{z:["Lockere Ausdauer, dazu mehr Sicherheit in Kurven, beim Schalten und beim Trinken.", "Easy endurance, plus more confidence in corners, when shifting and when drinking."],
    f:["Technik übst du am besten, wenn du nicht müde und nicht am Limit bist. Darum passt sie in die lockere Fahrt und nicht in die Intervalle.", "You practise skills best when you are not tired and not at your limit. That is why they belong in the easy ride and not in the intervals."]},
  "base-split":{z:["Lockere Ausdauer und ein Gefühl dafür, dir die Kraft einzuteilen.", "Easy endurance and a feel for spreading your energy."],
    f:["Erst sehr ruhig, dann etwas flotter, aber immer noch locker. Viele starten zu schnell. Hier übst du das Gegenteil, ohne dass die Fahrt hart wird.", "Very calm first, then a little livelier, but still easy. Many start too fast. Here you practise the opposite without the ride getting hard."]},
  "base-spr":{z:["Lockere Ausdauer plus ein paar kurze Sprints, damit du spritzig bleibst.", "Easy endurance plus a few short sprints to keep you snappy."],
    f:["Ein paar Sekunden schnell, dann lange locker: Das weckt die Beine, und die Fahrt bleibt insgesamt ruhig. Eine eigene Sprinteinheit wäre deutlich anstrengender.", "A few seconds fast, then easy for a long time: it wakes up the legs and the ride stays calm overall. A separate sprint session would be much more demanding."]},
  "base-new":{z:["Lockere Ausdauer mit frischem Blick: Abwechslung hält die Lust am Fahren hoch.", "Easy endurance with fresh eyes: variety keeps riding fun."],
    f:["Körperlich ist es dasselbe wie jede ruhige Fahrt. Neu ist nur die Runde. Bleib auch in der Gruppe locker, sonst wird aus Grundlage heimlich ein hartes Training.", "For your body it is the same as any calm ride. Only the route is new. Stay easy in a group too, or your endurance ride secretly turns into hard training."]},
  "long":{z:["Das trainiert, lange im Sattel zu bleiben, mit Beinen, Kopf, Sitzfleisch und Verpflegung.", "This trains staying in the saddle for a long time: legs, head, sitting and fuelling."],
    f:["Eine lange Fahrt statt zweier kurzer, weil manches erst nach Stunden dazukommt: müde Beine, Hunger, Sitzen. Darum ruhig fahren, die Länge ist heute der Reiz.", "One long ride instead of two short ones, because some things only show up after hours: tired legs, hunger, sitting. So ride calmly, the length is the stimulus today."]},
  "long-split":{z:["Lange Ausdauer, und du übst, dir für hinten noch etwas aufzuheben.", "Long endurance, and you practise saving something for the end."],
    f:["Negativer Split heißt: zweite Hälfte etwas flotter als die erste. Locker bleibt es trotzdem. Der umgekehrte Weg, schnell los und hinten leer, passiert von allein.", "Negative split means the second half is a little livelier than the first. It still stays easy. The other way round, off fast and empty at the end, happens all by itself."]},
  "long-berg":{z:["Lange Ausdauer, dazu Anstiege in einem Tempo, das du immer wieder schaffst.", "Long endurance, plus climbs at a pace you can manage again and again."],
    f:["Die Anstiege machen die Fahrt ähnlicher zu deinem Ziel. Fahr sie zügig, aber nicht am Limit, damit am letzten Berg noch etwas übrig ist.", "The climbs make the ride more like your goal. Ride them briskly but not at the limit, so there is something left for the last climb."]},
  "long-ramp":{z:["Lange Ausdauer mit kurzen, kräftigen Anstiegen, wie sie auf welligen Strecken kommen.", "Long endurance with short, punchy climbs like the ones on hilly courses."],
    f:["Verteilt über die Fahrt statt am Stück: So übst du, nach jedem kurzen Anstieg wieder ruhig zu werden, auch wenn die Beine schon länger unterwegs sind.", "Spread over the ride instead of in one go: you practise settling down again after every short climb, even when your legs have been working for a while."]},
  "long-grp":{z:["Lange Ausdauer, dazu zügige Abschnitte wie im schnellen Feld.", "Long endurance, plus brisk sections like in a fast bunch."],
    f:["Flache, schnelle Strecken verlangen langes gleichmäßiges Drücken. In der Gruppe übst du auch Windschatten und Ablösen. Allein geht es genauso, dann ohne diesen Teil.", "Flat, fast courses demand long, steady pushing. In a group you also practise drafting and taking turns. It works just as well alone, only without that part."]},
  "long-ultra":{z:["Das gewöhnt dich an sehr lange Tage: ruhig fahren, regelmäßig essen, Pausen einteilen.", "This gets you used to very long days: ride calmly, eat regularly, plan your breaks."],
    f:["Gleichmäßig und ruhig, weil auf sehr langen Strecken jede Tempospitze später Kraft kostet. Hier zählen Ausdauer und Routine mehr als Tempo.", "Steady and calm, because on very long courses every surge costs you energy later. Endurance and routine count more than speed here."]},
  "long-fin":{z:["Das übt, auch mit müden Beinen noch Druck zu machen, wie am Ende deines Events.", "This practises pushing on with tired legs, like at the end of your event."],
    f:["Das Harte kommt absichtlich zum Schluss. Frisch wäre es leichter, aber dann übst du das Fahren mit müden Beinen nicht. Die Forschung dazu ist noch dünn, darum gibt es das nur ab und zu.", "The hard part comes last on purpose. Fresh would be easier, but then you do not practise riding with tired legs. Research on this is still thin, so it only comes up now and then."]},
  "long-ess":{z:["Lange Ausdauer, und du übst, unterwegs regelmäßig zu essen und zu trinken.", "Long endurance, and you practise eating and drinking regularly on the way."],
    f:["Essen in Bewegung ist Übungssache. Probier im Training aus, was du verträgst, damit es am Eventtag keine Überraschung gibt. Darum bleibt das Tempo ruhig.", "Eating on the move takes practice. Find out in training what you tolerate, so there are no surprises on event day. That is why the pace stays calm."]},
  "long-kurz":{z:["Das hält deine Ausdauer, ohne dich zusätzlich müde zu machen.", "This maintains your endurance without tiring you further."],
    f:["Heute bewusst kürzer und locker, weil in diesen Tagen etwas anderes zählt. Eine volle lange Fahrt würde dir dafür nur Kraft nehmen.", "Deliberately shorter and easy today, because something else counts these days. A full long ride would only take energy away from it."]},
  "long-sim":{z:["Generalprobe: Tempo, Verpflegung und Material wie an deinem Eventtag.", "Dress rehearsal: pace, fuelling and gear like on your event day."],
    f:["So nah am Event wie möglich, aber nicht als Rennen gegen dich selbst. Du findest heraus, was funktioniert, solange du noch etwas ändern kannst.", "As close to the event as possible, but not as a race against yourself. You find out what works while you can still change something."]},
  "block":{z:["Das gewöhnt dich an lange Tage hintereinander.", "This gets you used to long days back to back."],
    f:["Zwei ruhige lange Tage statt einer riesigen Fahrt: So übst du müde Beine, ohne einen einzelnen Tag zu überziehen. Tempo ist an beiden Tagen Nebensache.", "Two calm long days instead of one giant ride: you practise tired legs without overdoing a single day. Pace is secondary on both days."]},
  "rec":{z:["Locker bewegen und abschalten. Trainingsreiz soll das heute keiner sein.", "Move easily and switch off. This is not meant to be a training stimulus today."],
    f:["Vielen tut lockeres Rollen gut. Dass du dich dadurch schneller erholst, ist nicht belegt. Ein freier Tag ist also genauso in Ordnung. Nur zügig sollte es heute nicht werden.", "Easy spinning feels good to many. It is not proven that you recover faster because of it, so a day off is just as fine. It just should not get brisk today."]},
  "rest":{z:["In der Pause verarbeitet dein Körper das Training. Sie gehört fest zum Plan.", "During the break your body processes the training. It is a fixed part of the plan."],
    f:["Eine Fahrt mehr bringt nicht automatisch mehr. Ohne Erholung kommst du müde in die nächste Einheit. Spazieren oder etwas Beweglichkeit ist völlig in Ordnung.", "One more ride does not automatically bring more. Without recovery you start the next session tired. A walk or some mobility work is perfectly fine."]},
  "com":{z:["Das sammelt ruhige Zeit im Sattel, ohne dass du extra losfahren musst.", "This collects calm time in the saddle without an extra ride."],
    f:["Locker, damit du an den harten Tagen frisch bist. Zwei kurze Wege ersetzen keine lange Fahrt, zählen aber als Bewegung und Grundlage mit.", "Easy, so that you are fresh on the hard days. Two short trips do not replace a long ride, but they do count as movement and endurance."]},
  "test-20":{z:["Der Test zeigt, wo du gerade stehst, damit deine Trainingsbereiche zu dir passen.", "The test shows where you stand right now, so that your training zones fit you."],
    f:["20 Minuten sind lang genug, um dein Dauertempo zu schätzen, und kürzer als eine volle Stunde am Limit. Es bleibt eine Schätzung: Tagesform und Einteilung spielen mit.", "20 minutes are long enough to estimate your sustained power, and shorter than a full hour at the limit. It remains an estimate: form on the day and pacing play a part."]},
  "test-ramp":{z:["Der Test zeigt, wo du gerade stehst, damit deine Trainingsbereiche zu dir passen.", "The test shows where you stand right now, so that your training zones fit you."],
    f:["Es wird Minute für Minute schwerer, du musst dir nichts einteilen und bist nur kurz am Limit. Dafür ist die Schätzung gröber: Wer kurz sehr stark ist, wird leicht überschätzt.", "It gets harder minute by minute, you do not have to pace anything and are only briefly at your limit. The estimate is rougher though: riders who are very strong over short efforts tend to be overestimated."]},
  "test-puls":{z:["Der Test findet den Puls, den du lange halten kannst. Damit passen deine Bereiche auch ohne Wattmesser.", "The test finds the heart rate you can hold for a long time, so your zones fit without a power meter too."],
    f:["30 Minuten gleichmäßig, gezählt werden die letzten 20. Am Anfang steigt der Puls noch und würde das Ergebnis verfälschen. Auch Hitze oder wenig Schlaf verändern ihn.", "30 minutes evenly, the last 20 count. At the start your heart rate is still rising and would distort the result. Heat or little sleep change it too."]},
  "test-vo2":{z:["Der Test schätzt, wie viel Sauerstoff du bei voller Anstrengung nutzen kannst.", "The test estimates how much oxygen you can use at full effort."],
    f:["Eine Schätzung vom Rad ersetzt keine Messung mit Atemmaske. Sie taugt vor allem zum Vergleich mit dir selbst, wenn du unter ähnlichen Bedingungen testest.", "An estimate from the bike does not replace a test with a breathing mask. It is mainly good for comparing yourself with yourself, if you test under similar conditions."]},
  "akt":{z:["Das macht die Beine wach für morgen. Fitter wirst du heute nicht mehr, nur frischer.", "This wakes up your legs for tomorrow. You will not get fitter today, only fresher."],
    f:["Kurz locker mit wenigen zügigen Minuten. Viele starten damit mit einem guten Gefühl, belegt ist der Nutzen kaum. Tut dir ein freier Tag gut, ist das auch in Ordnung.", "Short and easy with a few brisk minutes. Many start with a good feeling this way, but the benefit is barely proven. If a day off does you good, that is fine too."]},
  "tpo":{z:["Das ruft dir das zügige Tempo in Erinnerung, ohne dich zu ermüden.", "This reminds you of the brisk pace without tiring you."],
    f:["Nur zwei Blöcke: genug fürs Gefühl, zu wenig für schwere Beine. Mehr würde so kurz vor dem Event kaum noch helfen, aber Frische kosten.", "Only two blocks: enough for the feel, too little for heavy legs. More would hardly help this close to the event, but it would cost freshness."]},
  "vor-ev":{z:["Das hält die Beine frisch für dein Event in den nächsten Tagen.", "This keeps your legs fresh for your event in the next few days."],
    f:["Heute zählt Frische. Was du jetzt noch hart trainierst, hilft dir bis dahin kaum, macht aber müde.", "Freshness counts today. Hard training now will hardly help you by then, but it will make you tired."]},
  "nach-ev":{z:["Das gibt deinem Körper Zeit, das Event zu verarbeiten.", "This gives your body time to process the event."],
    f:["Locker oder frei statt gleich weiter mit Intervallen. Nach einem harten Tag steckt die Müdigkeit oft länger in den Beinen, als es sich anfühlt.", "Easy or off instead of going straight back to intervals. After a hard day, fatigue often stays in the legs longer than it feels."]},
  "race-b":{z:["Ernstfall üben: Tempo, Verpflegung und Material vor deinem Hauptevent testen.", "Practise the real thing: test pace, fuelling and gear before your main event."],
    f:["Ein echtes Rennen lässt sich im Training schwer nachstellen. Darum fährst du ernsthaft, aber der Plan nimmt nur kurz Umfang raus. Dein Hauptevent geht vor.", "A real race is hard to recreate in training. So you ride it seriously, but the plan only reduces volume briefly. Your main event comes first."]},
  "race-c":{z:["Rennluft schnuppern: Gruppe, Tempowechsel und Abläufe üben.", "Get a taste of racing: practise group riding, changes of pace and routines."],
    f:["Es zählt als harte Trainingseinheit, darum gibt es keine extra Schonung davor. Fahr mit, lerne, und heb dir die ganz tiefe Erschöpfung für dein Hauptevent auf.", "It counts as a hard training session, so there is no extra rest before it. Join in, learn, and save the really deep exhaustion for your main event."]},
  "zwr":{z:["Rennhärte auf der Rolle: hart und mit Tempowechseln.", "Race toughness on the trainer: hard and with changes of pace."],
    f:["Das Rennen ersetzt eine harte Einheit der Woche, es kommt nichts dazu. Einfahren und Ausfahren gehören fest dazu.", "The race replaces one hard session of the week, nothing is added. Warm-up and cool-down are a fixed part of it."]},
  "zwr0":{z:["Rennhärte auf der Rolle: hart und mit Tempowechseln.", "Race toughness on the trainer: hard and with changes of pace."],
    f:["Einfahren und Ausfahren gehören fest dazu.", "Warm-up and cool-down are a fixed part of it."]},
  "reise-hart":{z:["Das hält deine Form unterwegs mit wenig Zeit.", "This keeps your form while travelling with little time."],
    f:["Kurz und hart reicht, um über ein paar Tage wenig zu verlieren. Fahr oder geh nach Gefühl, denn die Anzeige an Hotelgeräten ist oft ungenau.", "Short and hard is enough to lose little over a few days. Go by feel, because the display on hotel machines is often inaccurate."]},
  "reise-zug":{z:["Das hält dein Dauertempo unterwegs mit wenig Zeit.", "This keeps your sustained pace while travelling with little time."],
    f:["Wenige zügige Abschnitte statt einer langen Fahrt, die auf Reisen selten passt. Zu Fuß geht es bergauf, weil das die Beine weniger stößt als schnelles Laufen in der Ebene.", "A few brisk sections instead of a long ride, which rarely fits when travelling. On foot you go uphill, because it jolts the legs less than running fast on the flat."]},
  "reise-lock":{z:["Das hält dich in Bewegung und lockert nach dem Sitzen.", "This keeps you moving and loosens you up after sitting."],
    f:["Bewusst leicht und kurz. Gerade Laufen ist für Radfahrer ungewohnt, zu viel davon gibt schnell schwere Beine.", "Deliberately easy and short. Running in particular is unfamiliar for cyclists, and too much of it quickly makes your legs heavy."]},
  "reise-ohne":{z:["Das hält dich unterwegs beweglich und kräftig, ganz ohne Rad.", "This keeps you mobile and strong while travelling, without a bike."],
    f:["Ein paar Tage ohne Radfahren kosten wenig. Darum lieber eine kurze Runde im Zimmer, als eine Fahrt in den Tag zu quetschen.", "A few days without riding cost little. So a short routine in your room is better than squeezing a ride into the day."]},
  "intro":{z:["Ankommen: Rad, Rolle und Technik prüfen, damit beim Test alles klappt.", "Settling in: check bike, trainer and technique so that everything works for the test."],
    f:["Locker, weil du ausgeruht in den Test gehen sollst. Heute gewinnst du nichts mit Tempo.", "Easy, because you should go into the test rested. Pace wins you nothing today."]},
  "long-well":{z:["Lange Ausdauer auf welligem Gelände, mit ruhigen Anstiegen.", "Long endurance on rolling terrain, with calm climbs."],
    f:["Bergauf legst du nur leicht zu, bergab lässt du rollen: So übst du, dir eine lange Fahrt einzuteilen. Das Wellige ist vor allem Abwechslung, der Reiz bleibt die Länge.", "Uphill you push only slightly more, downhill you let it roll: you practise pacing a long ride. The hills are mainly variety, the stimulus is still the length."]},
  "long-zwei":{z:["Lange Ausdauer, dazu am Ende etwas zügiges Tempo.", "Long endurance, plus some brisk riding at the end."],
    f:["Bei zwei Fahrten pro Woche kommt hier beides zusammen: erst ruhig und lang, dann bei guten Beinen 20 bis 30 Minuten knapp unter der Schwelle. Fühlst du dich müde, lass den zügigen Teil weg.", "With two rides a week, this one combines both: calm and long first, then 20 to 30 minutes just below threshold if your legs feel good. If you feel tired, skip the brisk part."]}
};
/* Warum jetzt: je Phase ein Satz. Entlastungswoche hat Vorrang, außer im Tapering */
const EZ_PH = {
  prepZ:['Bis zu deinem Ziel ist noch viel Zeit. Jetzt zählen Regelmäßigkeit und ruhige Kilometer, das Gezielte kommt später.', 'There is still plenty of time until your goal. Regularity and calm kilometres count now, the specific work comes later.'],
  prep:['Bis zu deinem Event ist noch viel Zeit. Jetzt zählen Regelmäßigkeit und ruhige Kilometer, das Gezielte kommt später.', 'There is still plenty of time until your event. Regularity and calm kilometres count now, the specific work comes later.'],
  base:['Jetzt entsteht das Fundament: überwiegend ruhiges Fahren. Darauf bauen die nächsten Wochen auf.', 'This is where the foundation is built: mostly calm riding. The coming weeks build on it.'],
  baseH:['Jetzt entsteht das Fundament: überwiegend ruhiges Fahren, dazu wenige fordernde Einheiten wie diese.', 'This is where the foundation is built: mostly calm riding, plus a few demanding sessions like this one.'],
  prepH:['Bis zu deinem Ziel ist noch viel Zeit. Jetzt zählt vor allem ruhiges Fahren, dazu kommen wenige fordernde Einheiten wie diese.', 'There is still plenty of time until your goal. Calm riding matters most now, plus a few demanding sessions like this one.'],
  build:['Jetzt wird es gezielter: Auf die Grundlage kommen die Einheiten, die zu deinem Ziel passen.', 'It gets more specific now: on top of the foundation come the sessions that suit your goal.'],
  peakEv:['Dein Event rückt näher. Jetzt ähnelt das Training dem, was dich dort erwartet.', 'Your event is getting closer. Training now resembles what awaits you there.'],
  peakH:['Dein Event rückt näher. Jetzt kommen die anspruchsvollsten Wochen, bevor der Umfang wieder sinkt.', 'Your event is getting closer. These are the most demanding weeks before the volume drops again.'],
  peak:['Jetzt kommen die anspruchsvollsten Wochen, bevor der Umfang wieder sinkt.', 'These are the most demanding weeks before the volume drops again.'],
  taper:['Weniger Umfang, aber noch kurze zügige Reize: So wirst du frischer und hältst deine Form weitgehend.', 'Less volume, but still short brisk efforts: you get fresher and largely keep your form.'],
  ende:['Der Plan läuft aus: weniger Umfang, damit du frisch ankommst.', 'The plan is winding down: less volume so that you finish fresh.'],
  leicht:['Diese Woche ist bewusst leichter, damit du dich von den letzten Wochen erholst.', 'This week is deliberately easier so that you recover from the past weeks.'],
  leichtSim:['Diese Woche ist bewusst leichter. Darum fällt die Generalprobe kürzer aus.', 'This week is deliberately easier. That is why the dress rehearsal is shorter.'],
  reg:['Nach deinem Event geht es erst mal locker weiter. Neue Reize kommen, wenn du erholt bist.', 'After your event you carry on easily for now. New stimuli come once you have recovered.'],
  halt:['Für einen neuen Aufbau ist die Zeit zu kurz. Darum hältst du jetzt, was du hast.', 'There is not enough time for a new build-up. So for now you keep what you have.'],
  wahl:['Diese Form hast du statt der geplanten gewählt.', 'You chose this form instead of the planned one.']
};
/* Streckentyp statt Phase: [passende Einheiten, Satz mit hinterlegter oder gewählter Strecke, Satz ohne] */
const EZ_TY = {
  alpin:[['thr-lang', 'thr-kurz', 'thr-berg', 'thr-lth'], ['Dein Event hat lange Anstiege. Eine höhere Schwelle hilft dir dort, auch wenn du im Event selbst ruhiger fährst.', 'Your event has long climbs. A higher threshold helps you there, even though you ride more calmly in the event itself.'], ['Dein Event hat wahrscheinlich lange Anstiege. Eine höhere Schwelle hilft dir dort, auch wenn du im Event selbst ruhiger fährst.', 'Your event probably has long climbs. A higher threshold helps you there, even though you ride more calmly in the event itself.']],
  huegel:[['vo2-3m', 'vo2-45m', 'vo2-6m', 'vo2-8m'], ['Dein Event hat Anstiege von einigen Minuten. Darum hartes Tempo am Stück.', 'Your event has climbs of a few minutes. Hence a hard pace in one piece.'], ['Dein Event hat wahrscheinlich Anstiege von einigen Minuten. Darum hartes Tempo am Stück.', 'Your event probably has climbs of a few minutes. Hence a hard pace in one piece.']],
  punch:[['vo2-3015', 'rampen', 'ou-att'], ['Dein Event hat viele kurze Anstiege. Darum übst du häufiges Antreten.', 'Your event has many short climbs. That is why you practise accelerating often.'], ['Dein Event hat wahrscheinlich viele kurze Anstiege. Darum übst du häufiges Antreten.', 'Your event probably has many short climbs. That is why you practise accelerating often.']],
  flach:[['vo2-3015', 'antritt', 'sprint', 'ou-att'], ['Im schnellen Feld wechselt das Tempo oft. Darum übst du häufiges Antreten.', 'In a fast bunch the pace changes often. That is why you practise accelerating often.']],
  ultra:[['sst-lang', 'tempo'], ['Dein Event ist sehr lang. Darum zählt gleichmäßiges Tempo mehr als kurze Härte.', 'Your event is very long. So a steady pace counts more than short, hard efforts.']]
};
/* „Mehr wissen“ zu 30/15 gegen lange Intervalle: je Eintrag ein Gedanke, ab dem vierten im zweiten Absatz */
const EZ_MEHR = [
  ['Dein Körper braucht am Anfang jedes Intervalls etwas, bis die Atmung oben ist.', 'At the start of every interval your body needs a moment until your breathing is up.'],
  ['Bei 30/15 sind die Pausen so kurz, dass sie kaum absinkt.', 'With 30/15 the breaks are so short that it barely drops.'],
  ['In kleinen Studien mit gut trainierten Radfahrern stieg die Leistung damit bei gleich empfundener Anstrengung stärker als mit 5-Minuten-Intervallen. Bei der VO2max war das Ergebnis uneinheitlich.', 'In small studies with well-trained cyclists, performance improved more this way than with 5-minute intervals at the same perceived effort. For VO2max the results were mixed.'],
  ['Andere Auswertungen sehen lange Intervalle gleichauf oder vorn.', 'Other reviews see long intervals level or ahead.'],
  ['Mein Fazit: Beides wirkt. Entscheidend ist, dass du viel harte Zeit sauber schaffst.', 'My conclusion: both work. What matters is that you complete plenty of hard time cleanly.']
];
const EZ_MEHR_K = ['vo2-3015', 'vo2-4020', 'vo2-3m', 'vo2-45m', 'vo2-6m', 'vo2-8m'];
/* Vergleich ohne passende Einheit („Warum keine langen Intervalle?“) */
const EZ_VGL = ['Beide Formen wirken. Kurze Intervalle wie 30/15 üben zusätzlich das Antreten, lange das Halten am Stück. Welche in deinem Plan steht, richtet sich vor allem nach deinem Ziel.', 'Both forms work. Short intervals like 30/15 also practise accelerating, long ones practise holding the pace. Which one is in your plan depends mainly on your goal.'];
const ezL = L => (L || (lang() === 'en' ? 'en' : 'de')) === 'en' ? 1 : 0;

const ezZu = x => !!x && !!(x.blocked || x.feel === 'sick' || x.feel === 'inj' || /krank|schmerz|warnzeichen|gesperrt/i.test(x.n || ''));
/* Schlüssel der Erklärung zu einer Einheit oder null */
function ezArt(x){
  if (!x) return null; const n = String(x.n || ''), v = ((x.parts || []).find(q => q && q.iv) || x).iv, z = x.rz && x.rz.sub; /* Pendeltag: die Intervalle auf dem Hinweg, dort evtl. gekürzt */
  /* krank, Schmerzen, Warnzeichen, selbst gesperrt (ezZu): dort steht schon, was gilt, der Ruhetag-Text würde widersprechen */
  if (ezZu(x) || (x.t === 'rest' && (x.adapted || x.feel || x.schon || x.sickC || x.fu != null))) return null;
  if (x.vac || /^(Eventtag|A-Event|Deine Zieltour|Urlaub)/.test(n)) return null;
  if (z === 'ergo' || z === 'run') return x.t === 'vo2' ? 'reise-hart' : x.t === 'thr' || x.t === 'sst' ? 'reise-zug' : 'reise-lock';
  if (x.rzSeq || z === 'seq' || z === 'travel') return 'reise-ohne';
  if (/^VO2max-Check/.test(n)) return 'test-vo2';
  if (x.t === 'test') return x.ramp || /Rampentest/.test(n) ? 'test-ramp' : /Schwellenpuls/.test(n) ? 'test-puls' : 'test-20';
  if (x.zw) return x.zw.ers && !x.zw.mehr ? 'zwr' : 'zwr0'; /* F91: ohne ersetzte harte Einheit oder mit einem harten Tag mehr kein „es kommt nichts dazu“ */
  if (x.t === 'race') return x.subPrio === 'C' || /\(C\)/.test(n) ? 'race-c' : 'race-b';
  if (/^Aktivierung/.test(n)) return 'akt';
  if (/^(Erholung nach|Locker nach|Ausrollen nach)/.test(n)) return 'nach-ev';
  if (/^(Mini-Tapering|Locker vor) /.test(n)) return 'vor-ev';
  if (x.t === 'rest' || !(x.m > 0)) return x.t === 'rest' ? 'rest' : null;
  if (x.t === 'com') return 'com';
  if (x.t === 'rec' || /^Locker (statt|rollen|am)|^Lockere Zusatzfahrt/.test(n)) return 'rec';
  if (/^Wochenend-Block/.test(n)) return 'block';
  if (x.t === 'long') return ezLong(x, n);
  if (x.t === 'base') return n === 'Einführungsfahrt' ? 'intro' : /Trittfrequenz/.test(n) ? 'base-cad' : /Fahrtechnik/.test(n) ? 'base-tech' : /ruhiger Einstieg|Einteilung/.test(n) ? 'base-split' : /mit Sprints/.test(n) ? 'base-spr' : /neue (Strecke|Runde)/.test(n) ? 'base-new' : 'base';
  if (!v || !(v.work > 0)) return null;
  const w = v.seq ? Math.max(...v.seq) : v.work;
  if (x.t === 'vo2') {
    if (/Auffrischung|^Spritzig/.test(n)) return 'vo2-auf';
    if (v.lo >= 140) return w <= .25 ? 'sprint' : 'antritt';
    if (/^Rampen/.test(n)) return 'rampen';
    if (v.seq) return 'vo2-pyr';
    if (w < 1) return v.rest > w ? null : w <= .55 ? 'vo2-3015' : 'vo2-4020';
    return w < 1.5 ? 'vo2-1m' : w < 2.5 ? 'vo2-2m' : w < 3.5 ? 'vo2-3m' : w < 5.5 ? 'vo2-45m' : w < 7 ? 'vo2-6m' : 'vo2-8m';
  }
  if (x.t !== 'thr' && x.t !== 'sst') return null;
  if (v.rlo) return x.t === 'sst' ? 'ou-leicht' : w < 1 ? 'ou-att' : 'ou-lang';
  if (v.seq) return 'thr-pyr';
  if (x.t === 'thr') return /^Wettkampftempo/.test(n) ? 'tpo' : /Bergtempo/.test(n) ? 'thr-berg' : /^Lange Schwelle/.test(n) ? 'thr-lth' : w >= 12 ? 'thr-lang' : 'thr-kurz';
  return /^Tempo/.test(n) ? 'tempo' : /Kraftausdauer/.test(n) ? 'sst-kraft' : /Trittwechsel/.test(n) ? 'sst-tritt' : w >= 20 ? 'sst-lang' : 'sst';
}
/* „Long Ride, wellig“ gibt es im Aufbau für hügelige Events (Anstiege zügig) und sonst als Abwechslung (Anstiege ruhig, hi 75) */
function ezLong(x, n){
  if (x.parts) return null; /* auf Hin- und Rückweg verteilt: „eine lange Fahrt statt zweier kurzer“ träfe nicht zu */
  if (/^Eventsimulation/.test(n)) return 'long-sim'; if (x.fin || /hartem Finale/.test(n)) return 'long-fin';
  if (/VO2max-Woche|gekürzt|reduziert/.test(n)) return 'long-kurz';
  if (/^Bei zwei Trainingstagen/.test(x.st || '')) return 'long-zwei';
  return /negativer Split/.test(n) ? 'long-split' : /mit Anstiegen/.test(n) ? 'long-berg' : /wellig/.test(n) ? (x.hi > 75 ? 'long-berg' : 'long-well') : /mit Rampen/.test(n) ? 'long-ramp' : /Gruppentempo/.test(n) ? 'long-grp' : /Ultra/.test(n) ? 'long-ultra' : /Verpflegungstraining/.test(n) ? 'long-ess' : 'long';
}
/* Warum jetzt: Satz [de, en] oder null. Kein Satz bei geänderten, entschärften und Reisetagen, in Wiedereinstiegswochen und bei Einheiten, die für sich stehen */
function ezJetzt(x, w, k){
  try {
    const p = S.p; if (!p || !(w > 0) || !k || /^(rec|rest|com|akt|tpo|vor-ev|nach-ev|race|reise|test|intro|long-kurz|block)/.test(k)) return null;
    if (x.adapted || x.feel || x.cut || x.schon || x.sickC || x.fu != null || x.rz || /\((reduziert|gekürzt)\)/.test(x.n || '')) return null;
    if (x.vk) return EZ_PH.wahl;
    if (reentOf(p, w)) return null;
    const P = phases(p).find(q => w >= q.from && w <= q.to); if (!P) return null; const ev = p.goal === 'event';
    if (P.rec) return EZ_PH.reg; if (P.key === 'taper') return /^(base|long)/.test(k) ? null : P.keep ? EZ_PH.halt : ev ? EZ_PH.taper : EZ_PH.ende;
    if (recWk(p, w) || (p.recW || []).includes(w)) return k === 'long-sim' ? EZ_PH.leichtSim : EZ_PH.leicht;
    if (P.keep) return EZ_PH.halt;
    /* Vor einem früheren A-Event nur mit dessen eigener Strecke und nicht, wenn der Streckentyp vom Hauptevent geerbt ist (segP) */
    if (ev && (P.key === 'build' || P.key === 'peak')) { const vor = P.ev && !P.ev.main, e = vor ? (p.evTy ? null : evProfile(segP(p, P.ev))) : evProfile(p), T = e && EZ_TY[e.ty], sicher = !vor && (p.evTy || (p.course && p.course.seg && p.course.seg.length));
      if (T && T[0].includes(k) && !(e.ty === 'flach' && p.draft === 'solo')) /* allein gibt es kein Feld */ return T[2] && !sicher ? T[2] : T[1]; }
    const ruhig = /^base/.test(k) || ['long', 'long-split', 'long-well', 'long-ess'].includes(k);
    if (ruhig && P.key !== 'base') return null; /* lockere Fahrten gibt es in jeder Phase gleich: kein Phasensatz */
    return P.prep ? (!/^(base|long)/.test(k) ? EZ_PH.prepH : ev ? EZ_PH.prep : EZ_PH.prepZ) : P.key === 'base' ? (/^(base|long)/.test(k) ? EZ_PH.base : EZ_PH.baseH) : P.key === 'build' ? EZ_PH.build : ev ? (k === 'long-sim' ? EZ_PH.peakEv : EZ_PH.peakH) : EZ_PH.peak;
  } catch (e) { elog(e); return null; }
}
/* Tapering und Entlastungswoche: Der Long Ride ist dort gekürzt, die Länge also nicht der Reiz */
const ezKurz = w => { if (!S.p || !(w > 0)) return false; const P = phases(S.p).find(q => w >= q.from && w <= q.to); return !!P && (P.key === 'taper' || P.rec || recWk(S.p, w) || (S.p.recW || []).includes(w)); };
/* {k, z, f, j, mehr} in der Sprache der App oder null. w fehlt: ohne Plangrund */
function ezText(x, w, L){
  let k = ezArt(x); if (!k || !EZ_TXT[k]) return null; const i = ezL(L), j = ezJetzt(x, w, k);
  if (k === 'long' && ezKurz(w)) k = 'long-kurz'; const T = EZ_TXT[k];
  return {k, z:T.z[i], f:T.f[i], j:j ? j[i] : '', fest:!!j && (j === EZ_PH.wahl || !Object.values(EZ_PH).includes(j)), /* fest: Strecke oder eigene Wahl, kein Phasensatz */
    mehr:EZ_MEHR_K.includes(k) ? EZ_MEHR.map(m => m[i]) : []};
}
/* Aufklappbar in den Tagesdetails; bei ausgeschaltetem Coach ohne seinen Namen */
let ezAuf = '';
function ezUi(x, i, w){
  const t = ezText(x, w); if (!t) return ''; const id = w + '-' + i;
  return `<details class="evfuel ez" data-noi18n${ezAuf === id ? ' open' : ''} ontoggle="ezTog('${id}',this.open)"><summary>${coOn() ? wkL('Caden erklärt: Wozu diese Einheit?', 'Caden explains: why this session?') : wkL('Wozu diese Einheit?', 'Why this session?')}</summary><div class="mt-2 space-y-2"><p>${esc(t.z)}</p><p>${esc(t.f)}</p>${t.j ? `<p>${esc(t.j)}</p>` : ''}${t.mehr.length ? `<details class="evfuel ez-in"><summary>${wkL('Kurz oder lang: Was sagt die Forschung?', 'Short or long: what does research say?')}</summary><div class="mt-2 space-y-2"><p>${esc(t.mehr.slice(0, 3).join(' '))}</p><p>${esc(t.mehr.slice(3).join(' '))}</p></div></details>` : ''}</div></details>`;
}
function ezTog(id, o){ if (o) ezAuf = id; else if (ezAuf === id) ezAuf = ''; }

/* ---------- Fragen an Caden ----------
   Positivliste: Die App antwortet nur, wenn nach dem Grund, Zweck oder Nutzen gefragt ist, eine Einheit erkannt wird und jedes übrige Wort
   zu so einer Frage gehört (EZ_WORT). „Warum schaffe ich die 30/15 nicht?“, „Warum fehlt die Einheit?“ oder ein zweiter Satz gehen so
   von selbst den Weg wie bisher. Alles läuft auf dem Satz nach coWuNorm (Kleinschrift, nur Buchstaben, Ziffern und Leerzeichen). */
const EZ_FRAGE = / (?:warum|wieso|weshalb|wozu|wofuer|zweck|sinn|nutzen|erklaere?|why|purpose|benefits?|explain) | was (?:bring|nuetz|bewirk)\w* | was soll\w* .*(?:bringen|nuetzen|bewirken) | what(?: is|'s) the point | what (?:is|are) .*(?:good )?for | what do(?:es)? .+ (?:do|bring) /;
const EZ_WORT = new Set(('warum wieso weshalb wozu wofuer was bringt bringen bringe nuetzt nuetzen bewirkt bewirken soll sollen welchen welchem welcher zweck sinn nutzen dient dienen hat haben habe hab ist sind steht stehen kommt gibt es an ab auf dem plan mein meine meinem meinen mir ich der die das den des von vom fuer und oder nicht kein keine keinen statt anstatt sondern am im in als heute morgen heutige heutigen morgige morgigen naechste naechsten naechster diese dieser dieses diesen einheit einheiten training trainings fahrt intervall intervalle intervallen intervalltraining eigentlich denn genau gerade jetzt nur so stueck ein eine einen mache machen fahre fahren erklaer erklaere mal bitte caden hey hallo gut wichtig lang minuten min sonntag samstag freitag donnerstag mittwoch dienstag montag '
  + "why what what's whats is are the a an do does for me my of i am i'm doing have in on plan today today's tomorrow tomorrow's this these that and not no instead rather than or to point purpose benefit benefits good bring brings help helps session sessions workout workouts ride rides riding training interval intervals at piece one scheduled there it please caden explain hey so just only next long minutes minute sunday saturday friday thursday wednesday tuesday monday").split(' '));
/* [passende Schlüssel, der erste liefert den allgemeinen Text; Erkennung; Rang: 0 genau, 1 VO2max allgemein, 2 nur „Intervalle“] */
const EZ_LANG = ['vo2-45m', 'vo2-8m', 'vo2-6m', 'vo2-3m'], EZ_VO2 = [...EZ_LANG, 'vo2-3015', 'vo2-4020', 'vo2-2m', 'vo2-1m', 'vo2-pyr', 'vo2-auf'], EZ_THR = ['thr-lang', 'thr-kurz', 'thr-berg', 'thr-lth', 'thr-pyr', 'ou-lang'], EZ_SST = ['sst', 'sst-lang', 'sst-kraft', 'sst-tritt'];
const EZ_FORM = [
  [['vo2-3015'], / 30 15(?:er|ers|s)?(?= )/], [['vo2-4020'], / 40 20(?:er|ers|s)?(?= )/],
  [['ou-lang', 'ou-leicht', 'ou-att'], / over ?unders?(?= )/], [EZ_SST, / sweet ?spot(?= )/],
  [['test-20', 'test-ramp', 'test-puls'], / (?:fitness ?(?:check|test)|ftp ?test|rampentest|ramp test)s?(?= )/], [['long-sim'], / event ?simulation(?= )/], [['akt'], / (?:aktivierung|activation)(?= )/],
  [EZ_LANG, / (?:lange?n?|long|longer) (?:vo2 ?max ?)?(?:intervall|interval)\w*(?= )| (?:am|an einem) stueck(?= )| in one piece(?= )/],
  [EZ_THR, / (?:schwelle|schwellen\w*|threshold)(?= )/], [['sprint', 'antritt', 'base-spr'], / (?:sprints?|antritte?n?)(?= )/], [['rampen'], / (?:rampen|ramps)(?= )/],
  [EZ_VO2, / vo2 ?(?:max)?\w*(?= )/, 1],
  [['long', 'long-split', 'long-well', 'long-berg', 'long-ramp', 'long-grp', 'long-ultra', 'long-fin', 'long-ess', 'long-kurz', 'long-zwei'], / long ?rides?(?= )| lange (?:aus)?fahrt(?:en)?(?= )| lange fahren(?= )/],
  [['base', 'base-cad', 'base-tech', 'base-split', 'base-spr', 'base-new', 'rec'], / grundlagen?\w*(?= )| z(?:one)? ?2(?= )| lockere?[nrs]?(?: (?:aus)?fahr\w*| rollen)?(?= )| easy(?: rid\w*)?(?= )| endurance(?: rid\w*)?(?= )/],
  [['rec', 'nach-ev'], / (?:rekom\w*|erholungsfahrt(?:en)?|recovery rides?)(?= )/], [['rest'], / (?:ruhetage?s?|rest days?|frei|days? off)(?= )/], [['com'], / (?:pendeln|commut\w*)(?= )/],
  [[...EZ_VO2, ...EZ_THR, ...EZ_SST, 'ou-leicht', 'ou-att', 'rampen', 'antritt', 'sprint', 'tempo', 'tpo'], / (?:intervall\w*|intervals?)(?= )/, 2]
];
const EZ_NEG = / (?:nicht|kein\w*|statt|anstatt|not|no|instead of|rather than)(?: (?:die|den|der|an|the|any|a|vo2 ?max|von|intervalle|intervals|fuer|for|lange?n?|long))* ?$/;
const EZ_TAG = [/ (?:montag|monday) /, / (?:dienstag|tuesday) /, / (?:mittwoch|wednesday) /, / (?:donnerstag|thursday) /, / (?:freitag|friday) /, / (?:samstag|saturday) /, / (?:sonntag|sunday) /];
/* Tag im Satz: {w, i} ab heute, null ohne Tag */
function ezTag(n){
  const t = todayIdx(); if (/ (?:heute|heutigen?|today|today's) /.test(n)) return {w:S.wk, i:t};
  if (/ (?:morgen|morgigen?|tomorrow|tomorrow's) /.test(n)) return t < 6 ? {w:S.wk, i:t + 1} : {w:S.wk + 1, i:0};
  const i = EZ_TAG.findIndex(r => r.test(n)); if (i < 0) return null;
  return i < t || / (?:naechste[nr]?|next) /.test(n) ? {w:S.wk + 1, i} : {w:S.wk, i};
}
const ezWoche = w => w === S.wk ? S.plan : w <= phases(S.p).slice(-1)[0].to ? genWeek(S.p, w) : [];
/* nächste Einheit ab heute (diese und nächste Woche), für die f gilt: {x, w} oder null */
function ezNaechste(f){ for (const w of [S.wk, S.wk + 1]) { const P = ezWoche(w) || [], x = P.find((y, d) => !(w === S.wk && d < todayIdx()) && y && f(y)); if (x) return {x, w}; } return null; }
/* Antwort {grund, mehr} oder null (dann weiter wie bisher) */
function ezFrage(txt){
  if (!S.p || !S.plan) return null; const n = coWuNorm(String(txt || '').replace(/×/g, 'x')); if (!EZ_FRAGE.test(n)) return null;
  const rm = / (\d{1,2}) ?x ?(\d{1,2})(?= )/.exec(n); let rest = n; if (rm) rest = rest.replace(rm[0], ' ');
  const rn = !!rm && EZ_NEG.test(n.slice(0, rm.index) + ' '), rz = rn ? null : rm; /* „30/15 statt 5x4“: 5x4 ist nur der Vergleich */
  const F = EZ_FORM.map(([k, r, g]) => { const m = r.exec(n); if (!m) return null; rest = rest.replace(new RegExp(r.source, 'g'), ' '); return {k, g:g || 0, at:m.index, neg:EZ_NEG.test(n.slice(0, m.index) + ' ')}; }).filter(Boolean).sort((a, b) => a.g - b.g || a.at - b.at);
  if (rest.split(' ').some(q => q && !EZ_WORT.has(q))) return null;
  /* zwei Tage oder zwei Einheiten auf einmal: nicht halb beantworten */
  if (F.filter(q => !q.neg && !q.g).length > 1 || [/ (?:heute|heutigen?|today|today's) /, / (?:morgen|morgigen?|tomorrow|tomorrow's) /, ...EZ_TAG].filter(q => q.test(n)).length > 1) return null;
  const i = ezL(), da = F.find(q => !q.neg), tag = ezTag(n), nein = / (?:nicht|kein\w*|statt|anstatt|not|no|instead|rather) /.test(n), vgl = q => q.g === 1 || q.k === EZ_LANG || /^vo2/.test(q.k[0]);
  /* Verneinung nur als Vergleich zweier Formen („30/15 und nicht lange“) oder „Warum keine langen Intervalle?“ */
  if (nein && !((da || rz) && (rn || F.some(q => q.neg)))) return F.length && !da && !rz && F.some(q => q.g < 1) && F.every(q => q.g > 1 || vgl(q)) ? {grund:EZ_VGL[i], mehr:EZ_MEHR.map(m => m[i])} : null;
  let z = null; const passt = x => x && (rz ? String(x.n).includes(rz[1] + '×' + rz[2]) : da.k.includes(ezArt(x)));
  if (!da && !rz) { if (!/ (?:einheit|training|trainings|fahrt|session|workout|ride) /.test(n) || / (?:einheiten|sessions|workouts) /.test(n)) return null;
    const q = tag || {w:S.wk, i:todayIdx()}, x = (ezWoche(q.w) || [])[q.i]; if (!x || (!(x.m > 0) && (!tag || / (?:fahrt|ride) /.test(n)))) return null; z = {x, w:q.w}; }
  else if (tag) { const x = (ezWoche(tag.w) || [])[tag.i]; if (!passt(x)) return null; z = {x, w:tag.w}; } /* an dem Tag steht etwas anderes: die falsche Annahme nicht erklären */
  else if (da && da.k[0] === 'rest' && (S.plan || []).some((x, d) => d >= todayIdx() && ezZu(x))) return null; /* krank, Schmerzen, gesperrt: kein Text über normale Ruhetage */
  else z = ezNaechste(passt);
  const name = !da || da.g > 1; if (!z && (!da || da.g > 1)) return null;
  const t = z ? ezText(z.x, z.w) : {z:EZ_TXT[da.k[0]].z[i], f:da.g ? EZ_VGL[i] : EZ_TXT[da.k[0]].f[i], j:'', mehr:EZ_MEHR_K.includes(da.k[0]) ? EZ_MEHR.map(m => m[i]) : []}; if (!t) return null;
  if (nein) { /* Vergleich zweier VO2max-Formen: Grund für die Form, dazu Strecke oder eigene Wahl. Andere Vergleiche („Schwelle statt Sweet Spot“) gehen an die KI */
    if (!(da && da.g < 2 ? vgl(da) : z && /^vo2/.test(ezArt(z.x))) || !F.filter(q => q.neg).every(q => q.g > 1 || vgl(q))) return null;
    return {grund:t.f + (t.fest ? ' ' + t.j : ''), mehr:t.mehr}; }
  return {grund:(name ? (tag || !da ? '' : wkL('Als Nächstes: ', 'Up next: ')) + trTxt(z.x.n) + '. ' : '') + [t.z, t.f, t.j].filter(Boolean).join(' '), mehr:t.mehr};
}
/* Zustand für das Fragefeld, gleiche Form wie eine Antwort der KI: Vorlesen und Nachfragen gehen weiter */
function ezSend(txt){
  const r = ezFrage(txt); if (!r) return null;
  return {st:'antwort', res:{ok:false, typ:'antwort', aktion:'antwort', thema:'wissen', grund:r.grund, quelle:'zweck', zeilen:[], hin:[], mehr:r.mehr}, frage:txt, txt:'', open:true, fd:iso(0), faden:[], rf:0};
}

/* ---------- „Wusstest du schon?“ und Neuigkeiten: Erklärung der nächsten Rad-Einheit öffnen ---------- */
function ezZiel(){
  if (!S.p || !S.plan || !S.wk) return null; const st = hasStarted(S.p);
  for (const w of [S.wk, S.wk + 1]) { const i = (ezWoche(w) || []).findIndex((x, d) => x && x.m > 0 && !(w === S.wk && st && (d < todayIdx() || (S.done && S.done[d]))) && ezArt(x)); if (i >= 0) return {w, i}; }
  return null;
}
function ezDyk(){
  const z = ezZiel(); navGo('week'); if (!z) return dykFocus('fx-wkd', '#wt-l .wt-row[aria-pressed=true]');
  if (z.w !== S.wk) goWeek(z.w); wtSel = z; open = z.i; dtab[z.w + '-' + z.i] = 'ride'; ezAuf = z.w + '-' + z.i; render(); dykFocus(null, '#fx-wkt .ez > summary');
}
