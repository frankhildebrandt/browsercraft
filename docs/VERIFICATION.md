# Abnahme

## Start, Klang und Spielgefühl

Am 22. Dezember 2026 liefen alter und neuer Web-Build abwechselnd in Microsoft Edge ohne Fenster auf einem Apple M5 Pro, 1600 × 900 Pixel, jeweils mit leerem Browserprofil. Die ersten vier Zeilen sind Mittelwerte aus je drei Läufen, die letzte je ein Lauf. Dafür erhielt jeder Shader eine einmalige Konstante, damit der Treiber ihn neu übersetzen musste.

| Messung | Vorher | Nachher |
| --- | --- | --- |
| Seitenaufruf bis Startansicht | 4,15 s | 2,13 s |
| Längste Blockade beim Start | 2.405 ms | 104 ms |
| Übertragenes JavaScript bis zur Startansicht | 8,2 MiB | 2,5 MiB |
| Beitritt bis spielbereit | 3,82 s | 2,33 s |
| Beitritt mit unbekannten Shadern | 10,35 s | 2,23 s |

Beim Laufen erreichten beide Builds 60 Bilder pro Sekunde, solange kein anderes Programm die GPU belegte. Die mittlere Bildzeit hat sich nicht messbar geändert. Der längste Hänger beim Auftauchen neuer Mobs lag vor der Umstellung auf vorbereitete Shader bei 222 bis 433 ms, danach bei 100 bis 180 ms. Es bleiben Schattenshader, die Three.js erst beim Zeichnen übersetzt.

Für die Frage nach einer Weltgenerierung auf der GPU wurde die Erzeugung auf sechs Seeds in Node.js gemessen. Die Inselplanung mit Wegen, U-Bahn und Fundorten dauerte 63 bis 1.021 ms, im Mittel 546 ms. Das Füllen einer Geländespalte brauchte 0,44 ms, für 81 Spalten zusammen rund 36 ms. Nur dieser kleine Teil ließe sich auf die GPU verlagern. Außerdem muss der Server exakt dieselben Blöcke erzeugen, und Gleitkommaergebnisse unterscheiden sich je nach Grafikkarte.

## Start mit gespeicherten Inseln

Am 18. Dezember 2026 dauerte es bei elf lokalen Inseln mit Generator 92 und 93 rund 118 Sekunden, bis der eingebettete Server erreichbar war. Der Start mit leerem Datenverzeichnis hatte diese Verzögerung verdeckt. Mit der gleichen Kopie der Inseln und der neuen Prüfung lieferte `/api/online` nach 184 ms Protokoll 92 und die Inselliste nach 186 ms alle elf Einträge. Die Bestätigung des Beitritts zur 6.144 × 7.680 Blöcke großen Insel lag nach 3,83 Sekunden vor. Die Zeiten sind Einzelmessungen auf demselben Mac.

Für den zweiten Test durchlief ein separates Electron-Profil mit einer Kopie der Inseln das Spielmenü der installierten App. Zwischen **Lokal spielen** und dem Laden des Spielfensters lagen 267 ms. Anschließend wurden die Lobby, **Beitreten**, das Laden der Landschaft und der Shader und **Mit Ziehen spielen** geprüft. Die Spielanzeigen erschienen nach gut 14 Sekunden. Die Signatur, 135 Clientdateien, das Serverpaket und die 336 Musikstücke wurden zusätzlich kontrolliert.

Die [Tests für gespeicherte Kisten](../tests/generated-chest-save.test.ts) prüfen, dass das Desktop-Inselverzeichnis ohne Geländespalten auskommt, beim Laden des Raums nur die passenden Kisten erhalten bleiben und mehrere verschobene Kisten in derselben Spalte keine weitere Erzeugung auslösen.

## Mondfundorte mit Generator 97

Am 19. Dezember 2026 wurden die Monde `Selene-0` bis `Selene-39` in allen fünf Biomen geplant, für die Rostplateaus zusätzlich `Probe-0` bis `Probe-149`. Auf allen 350 Monden standen alle sechs Fundorte. Im Kratermeer, in den Eisnadeln, den Glutgräben und im Prismenhain war jeder Eingang von der Raumstation aus zu Fuß erreichbar, mit Stufen von höchstens zwei Blöcken und auch auf dem Rückweg. Auf den 190 Rostplateaus galt das für 1.131 von 1.140 Fundorten und für jedes Wahrzeichen. Die Planung dauerte je Biom im Mittel 128 bis 156 ms je Mond, im langsamsten Fall 247 ms. Zwischen den Fundorten eines Mondes lagen mindestens 15 Blöcke, im Median über 40.

Die [Fundorttests](../tests/moon-prefabs.test.ts) prüfen auf acht Monden je Biom Platz, Abstand und Erreichbarkeit, auf drei davon auch Truheninhalte, Kopffreiheit am Eingang und den Abgleich von Fernansicht und Geländespalten. Für jeden der 20 Entwürfe laufen auf drei Monden acht Sekunden lang Blockschwerkraft und Wasser. Danach darf sich keine Zelle verändert haben. Vor der Überarbeitung fielen bei 15 Entwürfen noch Teile herunter, oder Wasser lief aus. Eigene Tests je Biom führen die Spielfigur mit Mondschwerkraft und ohne Sprung zu den Truhen und Aussichtsplätzen.

Die [Schwerkrafttests](../tests/moon-gravity.test.ts) vergleichen Sprunghöhe, Flugzeit, Weite und freien Fall mit der Insel. Ein Sprung auf eine drei Blöcke hohe Mauer gelingt nur auf dem Mond. Sand fällt in einer Sekunde fünf statt zehn Blöcke. Die Figur behält die Sprunghaltung während der ganzen Flugzeit. Der Gleitschirm öffnet sich über einer Insel, über einem Mond bleibt er geschlossen. Die [Erfolgstests](../tests/achievements.test.ts) prüfen, dass die Inselerfolge fürs Gleiten auf Monden nicht in der Liste stehen. Im laufenden Spiel wurden Schwerkraft und Gleitschirmsperre noch nicht ausprobiert.

```sh
npx vitest run tests/moon- tests/player.test.ts tests/block-gravity.test.ts --testTimeout=120000
npm run scene -- mondfundorte --set biom=eisnadeln --set seed=3 --set fundort=0 --view fern
```

## Mondreisen mit Generator 96

Der [Streamingtest](../tests/chunk-streaming.test.ts) schickt die Aufträge des Spiels an den echten Gelände-Worker. Beim Seed `Meerestrasse~wild~liner` trägt die Spalte (7, 2) auf der Vulkaninsel Rumpfplatten der Titanic. Mit demselben Seed prüft der Test für jedes der fünf Mondbiome, dass die Spalte frei von Rumpfplatten und Wasser ist und Boden und Kopffreiheit zur Kartenhöhe passen. Die [Geländetests](../tests/moon-terrain.test.ts) prüfen zusätzlich die Übersicht mit erzwungenem Dampferhafen und dichter Bebauung sowie Insel-Seeds mit Mondbiomnamen.

Bei der Prüfung am 18. Dezember 2026 starteten die bisherige und die korrigierte macOS-App mit getrennten Kopien desselben Spielstands und derselben Blickrichtung. Am früheren Kai im Biom Glutgräben waren nach der Korrektur Basalt und Glutgestein zu sehen. Im Spiel führte ein vollständiger Hin- und Rückflug von der Raketenstation im Dämmerhain über die Raumstation zurück zur selben Insel.

Am 18. Dezember 2026 wurde für jedes der 56 Inselbiome einschließlich `temperate` jede der 15 Inselformen mit einer Raketenstation erzeugt. Die Stichprobe umfasste 840 Inseln von 256 × 256 bis 1.024 × 2.048 Blöcken, davon 76 mit zusätzlichem Dampferhafen. Auf 390 Inseln lag die Rakete westlich, auf 450 östlich des Anlegers. An allen 16.800 geprüften Positionen zwischen Boot und Rakete hatte die Figur Boden und Kopffreiheit. An der Rakete selbst griff die Kollision. Unter den 10.000 Seeds `Mondhafen0` bis `Mondhafen9999` ohne Zusatz erhielten 2.845 eine Station.

Die [Stationstests](../tests/rocket-station.test.ts) prüfen begehbare Übergänge über Chunkgrenzen, freie Landeplätze, geschützte Bauten und den wiederholbaren Aufbau aus dem Seed. Die [Geländetests](../tests/moon-terrain.test.ts) vergleichen das Gelände mit den Kartendaten in allen fünf Biomen. Für die [Startkamera](../tests/rocket-flight.test.ts) wurden zusätzlich 2.898 Ausgangsplätze auf jeweils sieben Insel- und Mondplattformen abgetastet. Nach der Korrektur berührte die Kamera dort keinen Stationsblock.

In einer isolierten Sitzung mit dem gebauten Rust-Server und zwei WebSocket-Clients führte ein gleichzeitiger Erstflug zum selben Mond und zu zwei freien Standplätzen. Abflug vom Bootssteg, eine unbekannte Rückroute und die Bootsfahrt vom Mond wurden abgelehnt. Nach dem Neustart blieben der Zielcode, der Seed und das Biom erhalten. Mit einer zweiten gespeicherten Verbindung gelang der Flug vom Mond zu beiden Inseln und von der zweiten Insel wieder zum selben Mond. Die Tests für [Reiseziele](../tests/moon-routes.test.ts) und [Spielräume](../tests/rocket-travel.test.ts) decken auch volle Ziele und das Zurücksetzen einer verbundenen Insel ab.

Im gebauten Webclient öffnete **T** am Boot die Seekarte und am Seitensteg den Flugplan. Beim Erstflug blieben die Anzeigen neben der Rakete. Nach der Landung auf **Elys** im Biom **Eisnadeln** zeigte die Mondkarte die Raumstation im Zentrum. Die **Leertaste** übersprang die Animation des Rückflugs zur **Kometenbucht**. Dort nannte der Flugplan wieder Elys. Die [Szenenwerkstatt](werkstatt.md#szenenwerkstatt) stellt die [Bildsammlung der Mondreise](inselwelt.md#mit-der-rakete-zum-mond) unabhängig von diesem zufällig entdeckten Ziel nach.

```sh
npm test -- tests/moon-*.test.ts tests/rocket-*.test.ts tests/minimap.test.ts tests/online-client.test.ts tests/mesher.test.ts tests/weather-mix.test.ts --testTimeout=60000 --maxWorkers=4
npm run scene -- mondreise --set biom=temperate --view start
npm run scene -- mondreise --set biom=prismenhain --set seed=13 --view ankunft
npm run scene -- mondreise --set biom=kratermeer --set seed=7 --view basis --webgpu
```

## Umsteigen an U-Bahn-Kreuzungen mit Generator 95

Auf der Stadtinsel `urban:Kiesel` (3.072 × 3.072, organische Küste) halten U1 und U3 am **Nordrücken** und am **Südkamm**. Die [Kreuzungstests](../tests/metro-crossings.test.ts) prüfen beide Umlaufrichtungen, die Gleisschilder und den Weg von jeder Bahnsteigkante zur Treppe. Der [Fahrgasttest](../tests/metro-passengers.test.ts) fährt mit der U1 bis Nordrücken, steigt aus, läuft vier Treppenläufe hinunter und steigt in den Gegenumlauf der U3. Auf der Kreideinsel `Wechsel 61~wild` (4.096 × 4.096, oval) dreht sich der Fahrgast im Wagen um und wechselt von der U3 über den gemeinsamen Bahnsteig zur U2. Beide Fälle verwenden den Spielraum mit Fahrplan, Kollision und Sitzplatzvergabe.

Die [Prüfszene am Nordrücken](../scenes/ubahn-kreuzung.ts) zeigt den Abgang, den Durchgang am Fuß der Treppe und den Anschlusszug. Die [Szene im Smaragdtal](../scenes/ubahn-abzweig.ts) prüft die Reihenfolge der Pfeile aus zwei Blickrichtungen. [Bilder und Wegbeschreibung](inselwelt.md#an-einer-linienkreuzung-umsteigen)

```sh
npm test -- tests/metro*.test.ts tests/online-client.test.ts --testTimeout=90000 --maxWorkers=4
npm run scene -- ubahn-kreuzung --size 1280x720
npm run scene -- ubahn-verbindung --size 1280x720
npm run scene -- ubahn-abzweig --size 1280x720
npm run scene -- ubahn-umstieg --size 960x540
```

Beim Zusammenführen mit slop3.js 0.30.0 bestanden die vier U-Bahn-Szenen sowie beide Varianten von [Säulen am Ufer](../scenes/saeulen-am-ufer.ts) und alle drei Varianten der [Sporenlichtung](../scenes/sporenlichtung.ts) mit `--check`. Die fünf Inselvarianten prüfen die Fundorte und die begehbaren Wege mit dem aktuellen Generator.

### Netze, Bahnsteige und Zugänge

Am 17. Dezember 2026 wurden 1.790 Inseln mit bis zu 10.000 Blöcken Kantenlänge erzeugt. Ein Bahnhof zählt einmal, auch wenn sich an ihm vier Richtungsgleise schneiden oder drei Linien halten. Die Zahl der Bahnsteige zählt die Halte der beteiligten Linien, jeweils für Hin- und Rückfahrt zusammen.

| Auswahl | Inseln | Mit Kreuzung | Mit Umstieg | Umsteigebahnhöfe | Davon mit direkter Treppe | Bahnsteige am Umstieg |
|---|---:|---:|---:|---:|---:|---:|
| Vergleichsinseln und wechselnde Seeds | 950 | 906 | 914 | 3.464 | 1.069 | 7.271 |
| 56 Biome × 15 Inselformen | 840 | 832 | 833 | 3.950 | 1.500 | 8.128 |
| Gesamt | 1.790 | 1.738 | 1.747 | 7.414 | 2.569 | 15.399 |

An jedem Schnittpunkt quer verlaufender Gleise gab es einen gemeinsamen Bahnhof der beiden Linien. Der größte Abstand vom Schnittpunkt zur weiter entfernten Bahnsteigmitte betrug 103,6 Blöcke im Grundriss. Die Länge des Fußwegs hängt von Treppen und Gängen ab. Auch parallele Linien können einen Bahnsteig teilen. Deshalb gibt es mehr Inseln mit Umstieg als mit Kreuzung.

Auf allen 15.399 Umsteigebahnsteigen wurden die Türen beider Richtungen, die Schienen unter jedem Wagen, die Wege zu beiden Bahnsteigkanten und der Zugang zu den Partnerlinien im erzeugten Gelände geprüft. Die Spielfigur durchlief die Treppen in beiden Richtungen. Auf 30 ausgewählten Inseln stimmten an 309 Bahnsteigen die Anzeigen für den nächsten Halt mit dem Fahrplan überein. Alle 1.938 geprüften Türpositionen führten zur richtigen Linie und Seite, davon 84 auf der Seite des gemeinsamen Bahnsteigs.

An 51 Treppenabsätzen fehlte zunächst ein Ziel auf dem ersten Schild, wenn zwei Abzweige dicht hintereinander lagen. Nach der Korrektur nannten alle 10.261 Schilder an den Treppen zu den Verbindungsgängen die passenden Linien. Geprüft wurden auch die letzten acht Blöcke des Messingstreifens an jedem Absatz und der freie Platz für 24.274 Wegweiser an Biegungen und Abzweigen. Die [Tests zu den Verbindungsgängen](../tests/metro-passages.test.ts) prüfen zusätzlich die Pfeile aus beiden Richtungen und den Gang in Nordhöhe mit der Spielfigur.

Die erste Stichprobe enthielt 15 feste Vergleichsinseln sowie `Wechsel 15` bis `Wechsel 949` mit wechselnden Größen, Biomen, Dichten und drei Inselformen. Die zweite kombinierte jedes Biom einschließlich `temperate` mit jeder [Inselform](../src/world/island-outlines.ts) und wechselnden [Inselgrößen](../src/world/island-size.ts). Die [Tests zu Wasser und Höhenprofilen](../tests/metro-water.test.ts) halten besonders enge Fälle fest. Bei der erneuten [Prüfung der 94 Kataloginseln](../tests/prefab-atlas.test.ts) stimmten auch mit Generator 95 alle 501 Fundorte.

## Insel-Prefabs mit Generator 94

Am 17. Dezember 2026 wurden alle 501 Baupläne in 128 Bauarten geprüft. Das [Fundortverzeichnis](prefab-katalog.md) enthält zu jedem Entwurf ein Beispiel im fertig erzeugten Gelände. Die [Bildsammlung](prefab-katalog.md#feldstudie) zeigt eine Auswahl der Orte.

Mit `npm test -- --maxWorkers=4 --testTimeout=90000` bestanden alle 2.689 Tests in 541 Dateien. Der zusätzliche Kataloglauf mit allen Inseln bestand 95 Prüfungen. Auch `npm run typecheck`, `npm run build`, `npm run build:server` und `git diff --check` liefen erfolgreich. Beim Client-Build wies Vite auf JavaScript-Dateien über 500 kB nach der Minifizierung hin.

### Verteilung

Die Stichprobe vergleicht den Stand `4c6a4629` mit Generator 94. Für jedes der 56 Biome wurden je Dichte zwei Inseln erzeugt. Die erste hat den Seed `<Biom>:Feldstudie 0` und die Form Oval. Die zweite hat den Seed `<Biom>:Feldstudie 1` und die Form Organische Küste. Die Dichte steht am Ende des Seeds. Der Vergleich berücksichtigt alle Entwürfe aus dem Inselkatalog einschließlich der Tauchplätze. Für Wiederholungen und den Wasseranteil zählen nur verstreute Fundorte außerhalb der Stadt, ohne regionale Sonderbauten und Wahrzeichen.

| Stichprobe mit 112 Inseln je Zeile | Generator 93 | Generator 94 |
| --- | ---: | ---: |
| Verschiedene Entwürfe bei `~reich`, 512 × 512 | 429 | 447 |
| Inseln mit wiederholtem Entwurf bei `~reich` | 10 | 0 |
| Höchste Zahl von Außenposten auf einer Insel bei `~reich` | 6 | 2 |
| Plätze in Flachwasser und Riff bei `~reich` | 684 von 1.126 | 578 von 1.326 |
| Verschiedene Entwürfe bei `~normal`, 768 × 768 | 391 | 397 |
| Inseln mit wiederholtem Entwurf bei `~normal` | 4 | 0 |
| Inseln mit genau einem Fundort bei `~vereinzelt`, 512 × 512 | 103 | 112 |

Die Zahlen gelten für diese Inseln. Größere Inseln können mehr Außenposten aufnehmen. Die [Verteilungstests](../tests/prefab-distribution.test.ts) prüfen unter anderem die Wahl der Bauart, die Mindesttiefe am Riff und das Zusammenspiel mit Städten und Höhenwegen.

### Wegplanung

Ein zweiter Vergleich misst die Geländesuche innerhalb von Generator 94 auf den 112 Inseln mit `~reich`. Dazu wurden die Aufrufe von `Terrain.surface` beim ersten Abruf von `surfacePrefabs` gezählt. Mit getrennt gespeicherten Werten für Gehfläche und Untergrund sank die Zahl von 27.711.889 auf 5.394.874. Der Speicher bleibt auf 65.536 Einträge pro Insel begrenzt und wird am Ende der Planung geleert.

Vor und nach der Änderung stimmten auf jeder Insel die Prüfsummen über alle Wegzellen sowie ID, Position, Drehung und Oberkante aller platzierten Bauwerke überein. Das sind 309.487 Wegzellen und 1.787 Bauwerke einschließlich der Objekte außerhalb des Katalogs.

### Baupläne und Gelände

Der [Formvergleich](../tests/prefab-shapes.test.ts) nimmt die Drehung zurück und vergleicht belegte Zellen über dem Boden ohne Materialfarben. Der [Bauteiltest](../tests/prefab-support.test.ts) prüft in acht Aufbauten pro Entwurf, ob Bauteile Halt haben, Leitern verankert sind und Truhen erreichbar bleiben. Für ausgewählte Steigungen, Leitern und Tauchwege läuft die Spielsteuerung die Route ab.

Der [Katalogtest](../tests/prefab-atlas.test.ts) erzeugt auf Wunsch alle 94 dokumentierten Inseln und liest die Blöcke nach dem Bau von Wegen, Vegetation und Bahn. Dabei stimmten alle 501 Namen, Biome und Koordinaten. Die Prüfung umfasst 506 Zugangspunkte, 353 Truhen und 263 Arbeitsplätze. Sie ersetzt keinen Lauf vom Bootssteg bis zu jedem Bauwerk.

```sh
PREFAB_ATLAS=all npm test -- tests/prefab-atlas.test.ts
PREFAB_ATLAS=outpost-15 npm test -- tests/prefab-atlas.test.ts
npm run scene -- feldstudie --set ort=warte
```

In der Szenenwerkstatt liefen 296 Szenen mit Standardwerten und 446 ausgewählte Varianten ohne Abweichung im Prüfbericht. Zusätzlich wurden 112 regionale Entwürfe über `biom-fundorte` und alle 14 Ansichten von `feldstudie` geprüft. Die Berichte prüfen Spielzustände und Messwerte. Für die Bildsammlungen wurden ausgewählte Ansichten gerendert und einzeln angesehen.

## Spielsysteme und Grafikadapter

Am 17. Dezember 2026 wurde [Browsercraft vor der Auslagerung](https://github.com/frankhildebrandt/browsercraft/commit/4c6a46295abeb5383050aa1ffc604047b346c0ad) mit der Umstellung auf [slop3.js 0.30.0](https://github.com/frankhildebrandt/slop3.js/commit/9232d0d4b647d0448609a05cc07fdc2133c33d82) verglichen. Die [Modulübersicht](slop3.md) verknüpft die 121 neuen Einstiegspunkte mit den Aufrufern im Spiel.

### Paket und Tests

Das aus dem öffentlichen Git-Commit bezogene Paket und das lokal geprüfte Archiv hatten dieselbe SHA-512-Prüfsumme. Ein frisches `npm ci` in Browsercraft installierte denselben Inhalt. Alle 400 öffentlichen Importe und ihre Beispiele ließen sich aus dem separat installierten Paket auflösen. Das Paket enthält die Quelltexte für die portable Kernprüfung, die Galerie bleibt auf der Website.

Im Framework liefen `npm run check` mit 1.600 Tests in 297 Dateien und den Größenprüfungen, `npm run check:site` mit 405 Seiten und `npm run test:site` auf einer Apple-GPU. Der Browser prüfte alle 79 Szenen mit WebGPU und WebGL 2, die 400 eingebetteten Beispiele, den Ersatzpfad bei fehlendem WebGPU, Geräteverlust, reduzierte Bewegung, Tastatur und Ziehen. Weitere Prüfungen umfassten 38 numerische WebGPU-Proben und 297 WebGL-Proben. Die [Hörproben](werkstatt.md#spielsysteme-in-slop3js-ausprobieren) der elf Audio-Beispiele starten erst nach einer Eingabe.

In Browsercraft liefen unter Node.js 24 die folgenden Befehle. Der Typcheck schließt die [Grenzen der Simulation](slop3.md#grenzen-der-simulation) ein. Alle 2.442 Tests in 532 Dateien bestanden.

```sh
npm ci
npm run typecheck
npm test -- --maxWorkers=4 --testTimeout=60000 --hookTimeout=60000
npm run build
npm run build:desktop
```

### Gleiche Eingaben in beiden Spielständen

Separate Messläufe speisten beide Stände mit denselben Startwerten und Eingaben. Die Prüfsummen der Ergebnisse stimmten zeilenweise überein. Diese Stichproben ergänzen die Regressionstests im Repository.

| Bereich | Geprüfte Daten |
| --- | --- |
| Bewegung | 48.000 Schritte mit wechselnden Zeitschritten, darunter 959 im Gleitflug und 16.262 im Wasser. Verglichen wurden Position, Blickrichtung, Fortbewegungszustand und interpolierte Pose. |
| Wegsuche | 1.280 Paare aus Zielsuche und freiem Umhergehen sowie 640 Suchen nach geneigten Wegen mit unterschiedlichem Restbudget. Auch unerreichbare Ziele gingen in den Vergleich ein. |
| Inventar | 24.000 Vorgänge mit zwei Behältern, einschließlich Tauschen, Stapeln, Herstellen und fehlgeschlagener Änderungen. |
| Gelände | 15 Inselformen mit 245.760 Abfragen zu Höhe, Wasserlinie und Oberflächenblock. Hinzu kamen die Bauwerkslisten sowie 120 generierte Spalten mit Meeresboden und 41 zusätzlichen Abschnitten. |
| Wetter und Flug | 229.376 Wetterproben aus 56 Biomprofilen und 81.664 Windproben mit Hangwind, Lee, Thermik und Wolkenstraßen. |
| Figuren | 960 Animationsclips, 17.280 Spuren und 3.072.951 Zahlenwerte. |
| Audio | 96 erzeugte Signale bei 22.050, 44.100, 48.000 und 96.000 Hz. Verglichen wurden die Sampledaten vor der Ausgabe. |

### Bildvergleich

In WebKit liefen 28 Szenenvarianten mit je zwei Engines und den Profilen Normal und Ultra bei einer Ansichtsgröße von 1.280 × 720 Pixeln. Normal lieferte 1.280 × 720 und Ultra 1.792 × 1.007 Bildpunkte. Eine Variante des Messflugs verwendete HiRes-Texturen mit 512 Pixeln. Nach je 32 Aufwärm- und 32 Beruhigungsbildern wurden pro Kombination 32 Bilder erfasst. Der Test fixierte Zeit, Zufallsfolge und das Zeitbudget der Spiegelung in beiden Messfassungen und synchronisierte das Auslesen der Himmelsprobe. Er prüft Bildinhalt, Zeichenbefehle und Dreiecke. Daraus lässt sich keine Aussage zur Bildrate ableiten.

Den bisherigen Testinseln für [Sporenlichtung](../scenes/sporenlichtung.ts) und [Säulen am Ufer](../scenes/saeulen-am-ufer.ts) fehlten die gesuchten Bauwerke bereits im Ausgangsstand. Außerdem scheiterte der WebGPU-Profilwechsel in der Tiefsee an einer veralteten Texturbindung. Für vergleichbare Aufnahmen erhielten beide Messfassungen dieselben vier korrigierten Szenenschlüssel und die Freigabe der Spiegeltextur bei Größenänderungen. Der [Spiegeltest](../tests/webgpu-reflection.test.ts) deckt den Fall ab, dass nach dem Umschalten kein Spiegelbild gezeichnet wird. Der [Wassertest](../tests/ice-water.test.ts) sichert die Reihenfolge aller acht Nachbarzellen an der Oberfläche ab.

Von 3.584 Bildpaaren hatten 3.581 dieselbe Prüfsumme. Alle Zähler für Zeichenbefehle und Dreiecke stimmten überein. Drei abweichende Prüfsummen entfielen auf [LOD am Meer](../scenes/lod-meer.ts). In zusätzlichen Durchläufen wurden die betreffenden Bilder direkt als Farbwerte ausgelesen. Unter WebGL 2 variierte im Profil Normal ein Pixel um höchstens zwei von 255 Stufen. Unter WebGPU war eines der beiden Ultra-Bilder in allen neun Wiederholungen identisch. Beim anderen zeigten schon die sechs Kontrollläufe des Ausgangsstands untereinander bis zu zehn abweichende Pixel. Beim Vergleich mit den drei Wiederholungen des neuen Stands waren es bis zu acht. Die stärkste Abweichung war jeweils eine Farbstufe. Die Werte beziehen sich auf die Wiederholungen, da der vollständige Lauf nur Prüfsummen und Zeichenstatistiken speicherte.

### Auslieferung

Beide Web-Builds enthalten 17 JavaScript-Dateien. Die Summe der mit Node.js `gzipSync` einzeln komprimierten Dateien aus `client-release.json` wuchs von 4.309.660 auf 4.318.183 Bytes (+0,20 %). Das umfasst auch Worker und später geladene Module. Die Medienkennung blieb gleich. Vite weist weiterhin auf große Ausgabedateien hin.

In einem leeren Verzeichnis installierte `npm ci --offline --omit=dev --ignore-scripts` nur die Produktionspakete. Der Inselserver startete ohne separat installiertes slop3.js. Startseite, Zustandsprüfung, Online-API, Lizenzdatei, JavaScript-Einstieg und Versionsliste waren erreichbar. Alle 135 Listeneinträge waren vorhanden. Einstieg, Lizenzen und Versionsliste stimmten bytegenau mit dem Build überein. Das Protokoll war 90. Der Server beendete sich nach dem Trennen des IPC-Kanals regulär.

Auch der öffentliche Server bestand die sechs Tests aus `cargo test --locked --manifest-path server-rust/Cargo.toml`. Für den Integrationstest lief das Rust-Programm auf der Loopback-Adresse mit einem leeren Datenverzeichnis und derselben gebündelten TypeScript-Simulation. Zwei WebSocket-Clients betraten gemeinsam eine neue Sammelinsel und empfingen jeweils beide Figuren. Nach dem Speichern, Beenden und erneuten Starten lieferte der Server beim Wiederbeitritt dieselbe Insel mit unveränderten Generatorangaben, Geld und Inventar.

Der [Desktop-Pakettest](../tools/check-desktop.mjs) lief mit der lokal signierten macOS-App für Apple Silicon und dem Soundtrack-Commit aus dem [Workflow](../.github/workflows/desktop.yml). Ohne Node im Suchpfad startete der lokale Server und lieferte das Spiel, sechs Alpentitel im Katalog und den angeforderten 64-Byte-Ausschnitt einer MP3-Datei aus. `actionlint` prüfte den Desktop-Workflow. Die separate Entpackzeile verwendet die jeweilige Standardshell des Runners, damit Windows sein mitgeliefertes `tar` für ZIP-Dateien aufruft. Das Entpacken wurde lokal mit je einem ZIP- und tar.gz-Testarchiv geprüft.

## Gemeinsame Prüfung von Grafik und Biom-Bauwerken

Am 15. Dezember 2026 wurden die [Grafikänderungen](ARCHITECTURE.md#slop3js) mit slop3.js 0.29.0 und die vierzehn [Biom-Bauwerke](inselwelt.md#glockenturm-im-lavastrom) von `main` zusammen geprüft. Mit Node.js 24.22.3 bestanden `npm run typecheck`, 2.433 Tests in 531 Dateien sowie `npm run build` und `npm run build:desktop` einschließlich des Inselservers. Vite meldete erneut JavaScript-Dateien über 500 kB.

In einem getrennten Verzeichnis installierte `npm ci --offline --omit=dev` ausschließlich die Produktionsabhängigkeiten. Der gebündelte Inselserver startete dort ohne installiertes slop3.js. Die Startseite, ihr JavaScript-Einstieg, `/healthz` und `/api/online` antworteten mit HTTP 200. Das ausgelieferte JavaScript war bytegleich mit der Build-Datei.

## Wetter, Meer und Licht in slop3.js

Am 15. Dezember 2026 übernahm [slop3.js 0.29.0](https://github.com/frankhildebrandt/slop3.js/commit/daa1a26a537871e15835e465636cfca35023a598) 20 Module für Niederschlag, Wolken, Meer, Lichtquellen und den Austausch von Lichtfeldern. Die Vergleichsbasis ist derselbe Browsercraft-Arbeitsstand mit [0.28.0](https://github.com/frankhildebrandt/slop3.js/commit/cf40905f32c6964e0f817b8a39f562ea04ffdff3). Beide Versionen nutzen die gleichen Spielregeln und Grafikprofile. Browsercraft importiert nun 266 der 279 öffentlichen Module direkt.

### Rechenzeit für Wetter, Meer und Beleuchtung

Auf dem gleichen Apple-Silicon-Rechner liefen für jede Laufzeit acht Paare aus frischen Prozessen. Die Startreihenfolge wechselte nach jedem Paar. Ein minifizierter Vite-Build verwendete die Renderklassen aus Browsercraft. Jeder Prozess wärmte jede Aufgabe siebenmal auf und ermittelte dann den Median aus 21 Messblöcken. Angegeben ist der Median der acht Prozessmediane in Mikrosekunden pro Aufruf, zuerst für 0.28.0 und dann für 0.29.0. Die Prozentangabe vergleicht diese beiden Mediane. Die nächste Spalte zählt die schnelleren Messpaare in Electron. Nach der Anpassung der Bereichsprüfung wurden die drei Lichtfeldmessungen für beide Versionen mit längeren Blöcken wiederholt. Die Tabelle enthält diese abschließenden Werte. Bei einem weiteren Durchlauf mit der letzten Version stimmten die Rückgabesummen aller 14 Aufgaben mit der ersten Messreihe überein.

| Arbeit pro Aufruf | Electron in µs | Änderung | Schneller | WebKit in µs | Node.js in µs |
| --- | ---: | ---: | ---: | ---: | ---: |
| Regen, feste Kamera bei 60 Hz | 7,62 → 0,25 | -96,7 % | 8/8 | 8,75 → 0,24 | 7,11 → 0,21 |
| Regen, Sprung um 3 Zellen | 115,6 → 13,3 | -88,5 % | 8/8 | 134,8 → 37,1 | 108,7 → 11,5 |
| Glühwürmchen, Sprung um 3 Zellen | 166,6 → 27,0 | -83,8 % | 8/8 | 201,2 → 43,0 | 153,5 → 22,6 |
| Regen, Sprung um 24 Zellen | 103,1 → 67,6 | -34,5 % | 8/8 | 117,2 → 93,8 | 98,3 → 61,3 |
| Meeresrand bei 1.089 festen Spalten | 8,07 → 0,26 | -96,8 % | 8/8 | 3,60 → 0,33 | 6,73 → 0,25 |
| Meeresrand mit neuer Grenzbestimmung | 8,06 → 8,13 | +0,9 % | 4/8 | 3,42 → 3,42 | 6,74 → 6,93 |
| Auswahl unter 128 Wolkenstraßen | 7,56 → 2,16 | -71,4 % | 8/8 | 8,30 → 1,95 | 7,23 → 1,94 |
| Auswahl aus 512 Lichtquellen | 207,8 → 99,6 | -52,1 % | 8/8 | 550,8 → 109,4 | 247,0 → 97,1 |
| 512 Quellen mit erneuter Übergabe | 204,7 → 160,9 | -21,4 % | 8/8 | 546,9 → 203,1 | 245,5 → 169,7 |
| Lichtfeld mit 144 unveränderten Quellen prüfen | 15,5 → 9,91 | -36,0 % | 8/8 | 17,1 → 10,7 | 15,7 → 8,62 |
| 4.096 Blockabfragen im Lichtfeld | 17,4 → 18,0 | +3,7 % | 0/8 | 62,5 → 61,8 | 18,4 → 16,8 |
| 128 Lichtplätze für WebGPU unverändert packen | 5,82 → 0,73 | -87,5 % | 8/8 | 1,56 → 0,67 | 6,11 → 0,62 |
| 128 Lichtplätze für WebGPU, ein Licht wechselt | 5,61 → 0,52 | -90,8 % | 8/8 | 1,40 → 0,49 | 5,92 → 0,42 |
| 64³ Lichtzellen mit 143 und 144 Fackeln neu berechnen | 2.740,0 → 2.380,0 | -13,1 % | 8/8 | 3.350,0 → 3.200,0 | 2.294,0 → 2.124,4 |

Bei ruhender Kamera lief der Regen mit 60 simulierten Schritten pro Sekunde. In den anderen Wetterfällen wechselte die Kamera alle 0,31 Sekunden zwischen zwei festen Positionen. Die Messung umfasst den Nebelboden und das Wetterprofil *Ultra*. Für die kürzesten Aufgaben enthielt ein Messblock 24.576 Aufrufe, damit die Zeitauflösung von WebKit auch im Stand ausreicht. Bei den Wolken wechselte der Blickpunkt zwischen zwei Positionen, während 128 Wolkenstraßen zur Auswahl standen. Beim Meer lagen dieselben 1.089 Spalten vor. Für die zweite Messung wurden die Grenzen bei jedem Aufruf neu bestimmt.

Der Lampentest verglich die Auswahl aus 512 Quellen bei Kamerabewegung und bei vollständiger Erneuerung der Quellenliste. Für das WebGPU-Datenformat liefen 128 Lichtplätze mit 85 aktiven Lichtern. Die zweite Variante änderte die Intensität eines Lichts pro Schritt. Beim vollständigen Neuaufbau wechselte die Szene zwischen 143 und 144 Fackeln. Der Test prüfte für alle Berechnungen den Versionswechsel der 3D-Textur. Diese CPU-Zeiten enthalten weder die Übertragung auf die GPU noch das Zeichnen oder das Warten auf Worker.

Die isolierten 4.096 Blockabfragen dauerten in Electron 18,0 statt 17,4 µs. Liegt das ganze Lichtfeld innerhalb der Welt, genügen beim Einrichten des Fensters zwei Grenzprüfungen. Beim synchronen Neuaufbau des gesamten Lichtfelds sank der Median in Electron um 13 % und in WebKit um 4 %. In jeder der drei Laufzeiten war der Neuaufbau in allen acht Messpaaren schneller. Beim Neuberechnen der Meeresgrenzen gab es in Electron keinen klaren Vorteil. Die Ersparnis entsteht vor allem dann, wenn der Renderer die zuletzt ermittelten Grenzen weiterverwenden kann.

### Spielbilder und Übertragungen

Für 28 Szenenvarianten liefen in WebKit auf der Apple-GPU jeweils zwei Grafikprofile mit 64 Aufwärmbildern und 48 Messbildern in 1.920 × 1.080. Der Test verglich innerhalb jeder Engine denselben Spielstand mit 0.28.0 und einer frischen Installation von 0.29.0. Er fixierte Zufallsfolgen, Zeit und das Budget der Spiegelungen, wartete auf asynchrone Ressourcen und zeichnete die Bilder einzeln auf. Bei *Grünes Dach* diente in beiden Durchläufen dieselbe Insel mit dem Seed `temperate:Dach 24~reich` als Motiv. Die 5.376 Referenzbilder enthielten 5.282 verschiedene RGBA-Prüfsummen. Der Stollen blieb auf beiden Grafikpfaden im Normalprofil für 48 Bilder unverändert. Aus den einzeln aufgezeichneten Bildern lässt sich keine Bildrate ableiten.

| Pfad | Bilder | Pixelgleich | Abweichende Pixel | Zeichenbefehle | Uniform-Schreibvorgänge |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 2.688 | 2.688 | 0 | 224.550 | 785.893 |
| WebGPU mit nativem Gelände | 2.688 | 2.687 | 1 | 103.346 | 55.039 |

Alle 768 Aufnahmen mit 512er-Texturen, Parallaxe und Umgebungslicht stimmten überein. Auch die protokollierten Zeichenbefehle, Uniformdaten, GPU-Pufferinhalte und 241 unterschiedlichen WGSL-Quellen stimmten überein. Der Vergleich beruht auf den SHA-256-Werten der unkomprimierten RGBA-Bilder. Bei jeder Abweichung wurden die betroffenen Pixel einzeln ausgelesen.

Bei [LOD am Meer](../scenes/lod-meer.ts) mit niedriger Detailstufe im Normalprofil wich Bild 33 auf WebGPU am Pixel (1.646, 656) ab. Rot ging von 102 auf 101, Grün von 129 auf 128. Die ganze Folge von 96 Bildern stimmte mit beiden Wiederholungen des Endstands und mit 10 von 16 Läufen der Version 0.28.0 überein. Zwischen den Läufen der Vorversion schwankten einzelne Pixel. In einem Kontrolllauf vor der letzten Optimierung des Lichtfelds wechselte in Bild 39 das Pixel (1.441, 744) um bis zu elf Stufen. Beide Prüfsummen dieses Bildes wurden bereits in der vorherigen Messreihe aufgezeichnet. Die genaue Ursache ist offen. Die Wiederholungen gehen nicht in die Zahl der pixelgleichen Messbilder ein.

In 18 der 28 WebGPU-Fälle entfielen zusammen 82 erneute Schreibvorgänge für unveränderte 40 × 40 große Texturen. In diesen Fällen sank die Zahl der Wetterübertragungen von 1.118 auf 1.036. Die 748 Übertragungen mit geändertem Inhalt blieben in derselben Reihenfolge erhalten. Über alle 28 Fälle änderte sich die Gesamtzahl der Texturübertragungen während der Messbilder von 1.498 auf 1.416. Die Nutzdaten sanken um 1.100.800 B. Außerhalb der Messbilder entfielen weitere 203 Übertragungen mit 2.700.800 B.

### Übergabe des Lichtfelds und bewegte Effekte

Ein eigener Vergleich unter Electron 45.5.0 lud den kompilierten Licht-Worker aus der Desktop-Ausgabe. Für gemäßigte Inseln, Südsee, Nadelwald, Winterlande, Alpen und Mondseen wurden erst 0.28.0 und dann 0.29.0 ausgeführt. Im zweiten Durchgang kehrte sich die Reihenfolge um. Geprüft wurden Kamerabewegung, umsortierte Lichtquellen, Blockänderungen, das Entfernen und erneute Laden von Spalten, Dunkelheit und die erneute Beleuchtung. Während laufender Aufträge wechselten Größe und Welt.

In allen 66 Zuständen pro Durchlauf stimmten die RGBA-Daten mit der synchronen Berechnung und der Vorversion überein. Auch Ursprung, Aktivierung und alle 66 Aufträge pro Version waren gleich. Bei 888 benötigten Spalten übertrug der Sender 306 vollständige Datensätze. Der Worker erhielt bei 48 Anfragen den vorherigen Anzeigepuffer als Arbeitspuffer. Sämtliche übertragenen Puffer waren beim Absender freigegeben. Die angezeigte Textur blieb verfügbar. [Weitere Tests](../tests/light-field-worker.test.ts) prüfen verspätete Antworten, fehlerhafte Puffer und den Wechsel zur synchronen Berechnung, wenn der Versand scheitert.

Ein zweiter Vergleich durchlief 384 wechselnde Kamerapositionen und Effekte mit den vier Wetterprofilen und allen 93 Lichtprofilen. Die zehn Partikelgeometrien, aktive Partikeldaten, Wolkenvolumen, Meeresränder, Lampen und die gepackten WebGPU-Werte stimmten überein. Separat wurden 10.404 Rasterverschiebungen mit vollständigen Neuberechnungen verglichen. Nur 8.826.228 von 11.477.097 Zellen verlangten eine Höhenabfrage. Dazu kamen 12.000 Prüfungen der Flächenaufteilung und 238.145 Spaltenabfragen innerhalb und außerhalb der Fenster.

### Paket und Spielausgabe

Die [Modulübersicht](ARCHITECTURE.md#slop3js) ordnet alle 20 Importe den Verwendungsstellen im Renderer und im Worker zu. Alle 21 benannten Exporte wurden mit einem kleinen Vite-Einstieg einzeln gebündelt. Die Zeilen zeigen jeweils das minifizierte Beispiel mit allen Laufzeitexporten des Moduls. Three.js bleibt bei den vier Adaptern extern. Die Einzelgrößen enthalten gemeinsam genutzten Code und lassen sich deshalb nicht zur Größenänderung des Spiels addieren.

| Unterpfad von `slop3.js` | Minifiziert | gzip | Interaktives Beispiel |
| --- | ---: | ---: | --- |
| `animation/drift` | 289 B | 224 B | [Drift](https://frankhildebrandt.github.io/slop3.js/snippets/animation/drift/) |
| `render/sample-window` | 662 B | 398 B | [SampleWindow](https://frankhildebrandt.github.io/slop3.js/snippets/render/sample-window/) |
| `terrain/weather-grid` | 824 B | 538 B | [WeatherGrid](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/weather-grid/) |
| `three/particle-quads` | 606 B | 386 B | [particleQuads](https://frankhildebrandt.github.io/slop3.js/snippets/three/particle-quads/) |
| `animation/cloud-decks` | 551 B | 347 B | [CloudDecks](https://frankhildebrandt.github.io/slop3.js/snippets/animation/cloud-decks/) |
| `geometry/strip-distance` | 164 B | 139 B | [stripDistance](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/strip-distance/) |
| `render/nearest` | 454 B | 325 B | [Nearest](https://frankhildebrandt.github.io/slop3.js/snippets/render/nearest/) |
| `three/volume-box` | 410 B | 286 B | [VolumeBox](https://frankhildebrandt.github.io/slop3.js/snippets/three/volume-box/) |
| `animation/sea-state` | 369 B | 298 B | [seaState](https://frankhildebrandt.github.io/slop3.js/snippets/animation/sea-state/) |
| `voxel/submersion` | 257 B | 211 B | [liquidSurface](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/submersion/) |
| `terrain/border-strips` | 1.073 B | 561 B | [BorderStrips](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/border-strips/) |
| `three/ocean-plane` | 565 B | 327 B | [oceanPlane](https://frankhildebrandt.github.io/slop3.js/snippets/three/ocean-plane/) |
| `lighting/emitters` | 814 B | 468 B | [EmitterList](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/emitters/) |
| `geometry/fire-motes` | 937 B | 559 B | [FireMotes](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/fire-motes/) |
| `three/point-sprites` | 1.336 B | 677 B | [PointSprites](https://frankhildebrandt.github.io/slop3.js/snippets/three/point-sprites/) |
| `lighting/packed-lights` | 964 B | 503 B | [PackedLights](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/packed-lights/) |
| `voxel/column-window` | 495 B | 334 B | [columnWindow](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/column-window/) |
| `render/residency` | 515 B | 324 B | [Residency, applyResidency](https://frankhildebrandt.github.io/slop3.js/snippets/render/residency/) |
| `render/exchange` | 696 B | 369 B | [Exchange](https://frankhildebrandt.github.io/slop3.js/snippets/render/exchange/) |
| `lighting/field-plan` | 1.207 B | 634 B | [FieldPlan](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/field-plan/) |

Bei `render/residency` blieben beim Einzelimport von `Residency` 270 B gzip und beim Import von `applyResidency` 126 B gzip. Getrennte Testprojekte führten 16 Beispiele ohne Three.js und vier mit Three.js r183 aus. Alle Beispiele bestanden auch die strenge TypeScript-Prüfung.

| Summe der 17 JavaScript-Dateien | 0.28.0 gzip | 0.29.0 gzip | Änderung |
| --- | ---: | ---: | ---: |
| Web | 4.156.982 B | 4.159.453 B | +2.471 B |
| Desktop | 4.156.980 B | 4.159.445 B | +2.465 B |

Vite meldet bei beiden Versionen JavaScript-Dateien über 500 kB nach der Minifizierung. Die zufällige Build-ID beeinflusst die Kompression geringfügig. Mit fester ID wuchs der Web-Build um 2.463 B und der Desktop-Build um 2.473 B. Die neuen Importe sind jeweils in den vorgesehenen Anwendungsdateien und im Licht-Worker enthalten. Galerie, Beispielprogramme und Shader-Compiler fehlen in beiden Spielausgaben. Eine zweite saubere Installation reproduzierte alle Nutzdaten. Unterschiede beschränkten sich auf die Build-ID und davon abhängige Dateinamen. Der gebündelte Inselserver war bytegleich und beantwortete `/healthz` und `/api/online` nach einer Installation ohne Entwicklungsabhängigkeiten.

Das Paket umfasst 964 Dateien. Das lokal gepackte Archiv und das aus dem Git-Commit heruntergeladene Archiv stimmten byteweise überein. Weil npm bei Git-Abhängigkeiten die Integritätsprüfung überspringen kann, wurde SHA-512 unabhängig mit [package-lock.json](../package-lock.json) verglichen. Zusätzlich wurden Inhalt und Ausführungsrechte aller installierten Paketdateien geprüft. npm wies auf das bisher unbestätigte Installationsskript von `fsevents` 2.3.3 hin. Die Skriptfreigaben blieben unverändert.

### Galerie und Geräteprüfung

Die [Werkstatt](werkstatt.md#wetter-meer-und-licht-ausprobieren) zeigt fünf Szenen für die 20 Module. Ein Chromium-Test auf der Apple-GPU prüfte alle 67 Szenen mit WebGPU und WebGL 2, einschließlich Scrollsteuerung, Pause, reduzierter Bewegung und Wiederherstellung nach Geräteverlust. Dazu kamen 38 numerische WebGPU-Prüfungen, 297 WebGL-2-Prüfungen und alle 279 Beispiele mit Quelltext und Fallback. Bei den neuen Beispielen lösten alle 39 Regler eine sichtbare Änderung aus.

Bei den fünf neuen Szenen wurden beide Engines in sieben Kombinationen aus Bildformat und Scrollposition verglichen. Die 210 Bildpaare umfassten die Ausgangsansicht, die vier Regler und einen weiteren Animationszustand. Pro Paar betrug die mittlere absolute Abweichung maximal 0,00485 von 255 je Farbkanal. Einzelne Bildpunkte wichen stärker ab. Im ungünstigsten Bildpaar lagen 0,0231 % aller RGB-Kanalwerte um mehr als acht Stufen auseinander. Der größte einzelne Kanalunterschied betrug 242 und trat in *Amethyst Express* auf. Für die Veröffentlichung auf [GitHub Pages](https://github.com/frankhildebrandt/slop3.js/actions/runs/49518780106) wurden 116 Seiten und Dateien per HTTPS mit der lokalen Ausgabe verglichen. Alle stimmten byteweise überein.

In Browsercraft bestanden `npm run typecheck`, 196 gezielt ausgewählte Tests, die gesamte Suite mit 2.377 Tests sowie `npm run build` und `npm run build:desktop`. Im Framework bestanden 1.226 Tests in zwei Installationen, die Paketgrößenprüfung, `npm pack --dry-run`, der Demobuild und die Prüfung aller 284 erzeugten Seiten.

## Chunk-Streaming und Voxelnetze in slop3.js

Am 15. Dezember 2026 übernahm [slop3.js 0.28.0](https://github.com/frankhildebrandt/slop3.js/commit/cf40905f32c6964e0f817b8a39f562ea04ffdff3) 20 weitere Module aus Browsercraft. Das Spiel importiert jetzt [246 der 259 Module](ARCHITECTURE.md#slop3js) direkt. Die Basisklasse `SurfaceGeometry` kommt über `TerrainGeometry` ins Spiel. Daher wächst die Zahl der direkten Importe um 19. Als Referenz diente derselbe Browsercraft-Arbeitsstand vor diesem Schritt mit slop3.js 0.27.0.

### Rechenzeit im Gelände

Die Desktop-Worker benötigten für 36 Spalten im Median 76,30 ms statt 136,15 ms. Das sind 44,0 % weniger Zeit. Für den ersten Durchgang mit Oberfläche und Höhenband der Kamera betrug die Ersparnis 33,8 %. Der Vergleich misst die Bearbeitungszeit der Aufträge. Die Bildrate hängt zusätzlich von der Parallelität der Worker und der Grafiklast ab.

Electron 45.5.0 auf einem Apple-Silicon-Mac verwendete die unveränderten Worker-Dateien der beiden Desktop-Builds. Gemessen wurde vom Vorbereiten der Nachricht bis zur Rückgabe der Netze. Pro Biom waren die Spalten mitsamt ihren acht Nachbarn bereits erzeugt. Für jede der 36 Spalten forderte der Test zuerst die Oberfläche an und bei Bedarf danach die tieferen Schichten. Zusammen waren das 66 seriell verarbeitete Nachrichten. Die Welterzeugung und das Zeichnen liegen außerhalb des Messfensters.

Vier Programmstarts mit je vier Aufwärmrunden und 14 Messpaaren ergaben 56 Vergleiche. Die Reihenfolge der Versionen wechselte. Jede Zeile zeigt den Median der jeweiligen Zeit über alle Paare. Die Zeiten der Untergruppen lassen sich daher nur näherungsweise addieren. Pro Biom wurden sechs Spalten gemessen.

| Strecke | 0.27.0 | 0.28.0 | Zeitersparnis | 0.28.0 schneller |
| --- | ---: | ---: | ---: | ---: |
| Alle 36 Spalten | 136,15 ms | 76,30 ms | 44,0 % | 56 / 56 |
| Davon erster Durchgang | 68,90 ms | 45,60 ms | 33,8 % | 56 / 56 |
| 24 Spalten im Inselinneren | 61,80 ms | 40,00 ms | 35,3 % | 56 / 56 |
| 12 Spalten am Rand | 74,40 ms | 36,05 ms | 51,5 % | 56 / 56 |
| Gemäßigt | 32,50 ms | 15,60 ms | 52,0 % | 56 / 56 |
| Südsee | 30,60 ms | 14,95 ms | 51,1 % | 56 / 56 |
| Nadelwald | 17,75 ms | 10,80 ms | 39,2 % | 56 / 56 |
| Winterlande | 20,95 ms | 12,40 ms | 40,8 % | 56 / 56 |
| Alpen | 12,30 ms | 8,10 ms | 34,1 % | 56 / 56 |
| Mondseen | 20,90 ms | 13,55 ms | 35,2 % | 55 / 56 |

Der Test verglich in der ersten und letzten Runde jedes Programmstarts die Ergebnisse beider Worker. Die 1.046 typisierten Arrays mit zusammen 9.936.419 Bytes stimmten pro Durchgang überein. Im Wasserobjekt steht `skylight` jetzt hinter den Wasserattributen. Der Vergleich ordnete die Felder nach Namen und behielt die Reihenfolge aller Werte in den Puffern bei.

Ein getrennter CPU-Test führte dieselben Funktionen ohne Worker-Transport in acht wechselnden Prozesspaaren aus. Je Prozess folgten auf sieben Aufwärmrunden 21 Messungen. Die Tabelle zeigt den Median der acht Prozessmediane in Electron. Beim Verschieben des Ladefensters blieben Größe, relative Kameraposition und Bewegungsrichtung konstant. Das ist der Fall, in dem `TileOrder` die Reihenfolge wiederverwenden kann.

| Aufgabe | 0.27.0 in µs | 0.28.0 in µs | 0.28.0 schneller |
| --- | ---: | ---: | ---: |
| Sechs vollständige Spalten | 33.900,0 | 15.800,0 | 8 / 8 |
| Wasser | 1.300,0 | 712,5 | 8 / 8 |
| Stollen | 750,0 | 400,0 | 8 / 8 |
| Eis, Wiese und Wasser | 887,5 | 550,0 | 8 / 8 |
| Tiefer Meeresboden | 2.033,3 | 1.066,7 | 8 / 8 |
| 4.096 Zellen unter einer künstlichen Baumkrone | 587,5 | 512,5 | 8 / 8 |
| Schichten priorisieren | 14,75 | 5,00 | 8 / 8 |
| 1.089 Spalten neu einordnen | 102,1 | 7,25 | 8 / 8 |
| Spalte aus dem Cache laden | 18,75 | 16,88 | 8 / 8 |
| Neun bekannte Revisionen | 0,204 | 0,208 | 0 / 8 |
| 1.764 Schichten auf Sichtbarkeit prüfen | 8,98 | 9,18 | 3 / 8 |

Die größte relative Ersparnis ergab sich beim wiederholten Verschieben des Ladefensters. Das Erstellen der Netze für sechs vollständige Spalten sparte in Electron 53,4 % der Rechenzeit. Zwei kleine Aufgaben dauerten im Median etwas länger. Die Vorbereitung von neun bekannten Revisionen kostete rund 4 ns zusätzlich, die Sichtbarkeitsprüfung aller 1.764 Schichten rund 0,20 µs zusätzlich.

Der CPU-Test mit sechs vollständigen Spalten lief zusätzlich unter Node.js 24.22.3 und WebKit. Unter Node sank die Zeit von 42,97 ms auf 17,12 ms, bei WebKit von 168,00 ms auf 36,00 ms. Die Tests erlauben einen Vergleich innerhalb derselben Laufzeitumgebung.

Ein erster Test unter einer künstlichen Baumkrone zeigte einen kleinen Mehraufwand beim Nebel. Deshalb verwendet der Adapter jetzt die Spalte der unmittelbar vorhergehenden Niederschlagsabfrage. Beim Entladen verwirft `World` den Verweis. Der [Regressionstest](../tests/ground-mist.test.ts) prüft beide Fälle. Die folgenden Zeiten umfassen das Niederschlagsdach und den Nebelboden für 4.096 Zellen auf der erzeugten Insel Morgenbucht. Die drei Varianten liefen in allen sechs möglichen Reihenfolgen unter Electron.

| Wetterraster | 0.27.0 | 0.28.0 | Zeitersparnis |
| --- | ---: | ---: | ---: |
| Bodennebel | 0,238 ms | 0,141 ms | 40,8 % |
| Volumennebel | 0,363 ms | 0,263 ms | 27,6 % |
| Glühwürmchen | 0,481 ms | 0,388 ms | 19,5 % |

### Gleiche Daten im Spiel

Die Referenzprüfung verglich 119 Spalten aus sechs Biomen und gezielt aufgebauten Grenzfällen, darunter Inselränder, Hohlräume, tiefe Meeresböden und nachträgliche Änderungen. Reihenfolge, lokale Grenzen und die typisierten Arrays aller 577 Abschnitte stimmten überein. Enthalten waren 595.044 Dreiecke, 109.346 Wassereckpunkte, 1.152 Glaseckpunkte, 1.190.034 Lichtwerte und 26.681 Grashalme. Auch 83 gespeicherte Spalten und 108 übertragene Puffer in 100 Worker-Nachrichten ergaben dieselben Werte.

Eine unabhängige Prüfung verglich 2.160.000 Flächenmasken mit sechs einzelnen Nachbarabfragen und die Reihenfolge von 1.159.014 Kacheln in 2.400 Ladefenstern mit der bisherigen Distanzfunktion. Weitere Stichproben prüften 720 Kompressionsrundläufe, 5.000 Worker-Nachrichten mit wechselnden Speichergrenzen und 5.000 Cachezugriffe.

### Spielbilder und GPU-Daten

WebKit zeichnete auf der Apple-GPU 20 Fälle pro Grafikpfad mit je zwei Profilen und 48 Bildern zu 1.920 × 1.080 Pixeln. Jeder Vergleich verwendet denselben Renderer vor und nach der Änderung. Alle 672 Bilder mit 512-Pixel-Texturen waren pixelgleich.

| Grafikpfad | Bilder | Pixelgleich | Abweichende Pixel gesamt | Zeichenaufrufe | Uniform-Schreibvorgänge |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 1.920 | 1.920 | 0 | 186.936 | 640.101 |
| WebGPU mit nativem Gelände | 1.920 | 1.918 | 35 | 81.006 | 41.341 |

Im vollständigen Vergleich mit der fest eingebundenen Git-Version waren 3.838 von 3.840 Bildern pixelgleich. Beim Regenflug im Normalprofil wichen 34 Pixel um höchstens 7 von 255 Stufen ab, an der Küste ein Pixel um höchstens 11 Stufen. Bei drei Wiederholungen mit 0.27.0 entstanden für beide Szenen exakt die Bildfolgen aus dem vollständigen Lauf mit 0.28.0. Damit traten diese Unterschiede auch bei unverändertem Code auf.

In einem zusätzlichen Kontrolllauf mit 0.28.0 änderte sich in der Küstenszene im 35. Bild der Rotwert eines weiteren Pixels von 165 auf 166. Bei zwei weiteren Durchläufen pro Version blieb er bei 165. Die Ursache dieser einmaligen Abweichung ist offen. Diese Kontrollläufe zählen getrennt von den 3.840 Vergleichsbildern.

Die erfassten Zeichenbefehle und Uniformdaten stimmten in allen Bildern überein. Bei WebGPU waren auch die 216 verschiedenen WGSL-Quellen und die Daten der 162.847 erfassten Puffer- und Texturschreibvorgänge vor und während der Aufnahmen gleich. Die Messung mit Bildrücklesung dient der Qualitätsprüfung und erlaubt keine Aussage zur Bildrate.

### Paketgrößen und Einzelimporte

Vite bündelte beide Versionen mit derselben Build-ID. Die Zahlen summieren die einzeln komprimierten JavaScript-Dateien einschließlich der Worker. Beide Zielplattformen behalten je 17 Dateien. Die Galerie, die Beispiele und der Shader-Compiler bleiben außerhalb des Spiels.

| Build | 0.27.0 gzip | 0.28.0 gzip | Änderung |
| --- | ---: | ---: | ---: |
| Web | 4.154.923 B | 4.156.983 B | +2.060 B |
| Desktop | 4.154.925 B | 4.156.977 B | +2.052 B |

Der [Größentest](https://github.com/frankhildebrandt/slop3.js/blob/cf40905f32c6964e0f817b8a39f562ea04ffdff3/tools/check-bundles.mjs) misst jedes Modul mit allen Laufzeitexporten in einem eigenen kleinen Programm. Three.js bleibt als optionale Abhängigkeit extern. Die 20 Importe liegen zwischen 347 und 753 B gzip. Alle 24 benannten Exporte wurden auch einzeln gebündelt. Bei `render/snapshots` kann Vite Sender und Empfänger getrennt entfernen.

| Modul unter `slop3.js/` | Minifiziert | gzip | Interaktives Beispiel |
| --- | ---: | ---: | --- |
| `render/tile-order` | 589 B | 409 B | [Spalten nach Entfernung und Bewegungsrichtung sortieren](https://frankhildebrandt.github.io/slop3.js/snippets/render/tile-order/) |
| `render/publication` | 803 B | 371 B | [Angrenzende Meshes gemeinsam einblenden](https://frankhildebrandt.github.io/slop3.js/snippets/render/publication/) |
| `render/snapshots` | 1.356 B | 663 B | [Bekannte Revisionen für einen Worker wiederverwenden](https://frankhildebrandt.github.io/slop3.js/snippets/render/snapshots/) |
| `render/cache` | 805 B | 378 B | [Einträge nach Zugriff und Bytezahl verdrängen](https://frankhildebrandt.github.io/slop3.js/snippets/render/cache/) |
| `voxel/packing` | 866 B | 454 B | [Folgen gleicher Blockwerte komprimieren](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/packing/) |
| `voxel/layers` | 868 B | 480 B | [Dichte und bearbeitete Schichten zusammenführen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/layers/) |
| `voxel/skyline` | 689 B | 444 B | [Höhenprofil und Kameraband zuerst bearbeiten](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/skyline/) |
| `voxel/neighborhood` | 595 B | 385 B | [Zellen in der Spalte und den acht Nachbarspalten lesen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/neighborhood/) |
| `voxel/occlusion` | 760 B | 460 B | [Leere und vollständig verdeckte Abschnitte überspringen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/occlusion/) |
| `voxel/face-mask` | 523 B | 347 B | [Verdeckte Würfelseiten vor dem Flächenaufbau filtern](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/face-mask/) |
| `voxel/block-faces` | 1.307 B | 702 B | [Blockflächen mit Höhen und Atlaspositionen erzeugen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/block-faces/) |
| `voxel/water-vertices` | 1.560 B | 753 B | [Höhe, Strömung und Tiefe an Wasserecken teilen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/water-vertices/) |
| `voxel/water-mesh` | 1.332 B | 660 B | [Wasserflächen und ihre Attribute gemeinsam aufbauen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/water-mesh/) |
| `lighting/mesh` | 659 B | 394 B | [Himmelslicht als Byte je Eckpunkt ausgeben](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/mesh/) |
| `lighting/sky-cache` | 1.241 B | 584 B | [Lichtprofile und gemeinsam genutzte Wasserecken speichern](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/sky-cache/) |
| `terrain/mist-floor` | 1.017 B | 558 B | [Bodennebel unter Baumkronen platzieren](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/mist-floor/) |
| `three/column` | 788 B | 424 B | [Geländeschichten nach Sichtweite einblenden](https://frankhildebrandt.github.io/slop3.js/snippets/three/column/) |
| `three/section-view` | 1.256 B | 544 B | [Abschnitte zwischen Three.js und nativem Gelände wechseln](https://frankhildebrandt.github.io/slop3.js/snippets/three/section-view/) |
| `three/terrain-geometry` | 1.298 B | 571 B | [Gepackte Flächen für Three.js und WebGPU aufbereiten](https://frankhildebrandt.github.io/slop3.js/snippets/three/terrain-geometry/) |
| `three/instance-storage` | 1.092 B | 523 B | [Feste Instanzdaten bis zum letzten Modell teilen](https://frankhildebrandt.github.io/slop3.js/snippets/three/instance-storage/) |

### Build, Geräte und Veröffentlichung

Browsercraft bestand `npm run typecheck`, 293 gezielte Tests und alle 2.369 Tests. `npm run build` und `npm run build:desktop` erzeugten Web-, Desktop- und Serverdateien. Zwei unabhängige Installationen mit `npm ci` lieferten dasselbe Git-Paket. Von den 135 im Manifest aufgeführten Dateien stimmten für Web und Desktop jeweils 132 byteweise mit dem lokalen Build überein. In drei Skripten sowie in `index.html` und `client-release.json` unterschieden sich nur die Build-ID und die davon abhängigen Dateinamen. Der Lizenztext war bytegleich. Das Server-Bundle war identisch. Mit `npm ci --omit=dev` startete die Simulation ohne installiertes slop3.js und antwortete auf `/healthz` und `/api/online` mit HTTP 200.

Im Framework bestanden `npm run check` mit 1.145 Tests, `npm run build:demo`, `npm run art:site`, `npm run check:site` und `npm run test:site`. Das mit `npm pack` erzeugte Archiv enthielt 902 Dateien und war bytegleich zum neu gepackten Git-Paket. 16 CPU-Beispiele liefen ohne Three.js und Shader-Compiler, vier Adapter mit Three.js r183. Die isolierte Prüfung der Pufferfreigabe verwendete ein simuliertes Backend.

Chromium auf Apple Metal prüfte 62 Szenen unter WebGPU und WebGL 2 sowie 259 eingebettete Beispiele. Getestet wurden auch Geräteverlust, Zurückschalten, reduzierte Bewegung und statische Vorschaubilder. Alle 37 Regler der 20 neuen Beispiele veränderten das Bild.

Die [Werkstatt](werkstatt.md#chunk-streaming-und-voxelnetze-ausprobieren) führt durch [Pocket Orbit](https://frankhildebrandt.github.io/slop3.js/#scene-orbiter), [Opal Springs](https://frankhildebrandt.github.io/slop3.js/#scene-cenote), [Gilded Current](https://frankhildebrandt.github.io/slop3.js/#scene-koi), [Path of Fireflies](https://frankhildebrandt.github.io/slop3.js/#scene-cypress) und [Pulse Array](https://frankhildebrandt.github.io/slop3.js/#scene-prism). Über fünf Bildschirmformate und 150 Bildpaare betrug die mittlere absolute Abweichung zwischen den Grafikpfaden 0,00015 von 255 Stufen. 452 von 248.853.150 Farbkanälen wichen um mehr als acht Stufen ab, der höchste Einzelwert war 249. Nach der [Veröffentlichung](https://github.com/frankhildebrandt/slop3.js/actions/runs/49496900767) stimmten alle 116 geprüften Seiten, Skripte, Vorschaubilder, Beispiele und Agentenrezepte byteweise mit dem lokalen Build überein.

## Vegetation und Voxelbauten in slop3.js

Am 15. Dezember 2026 übernahm [slop3.js 0.27.0](https://github.com/frankhildebrandt/slop3.js/commit/5ef02ed0491b2d77e82e8bef394c5a629c9efae6) zehn bisher im Spiel implementierte Aufgaben. Browsercraft importiert jetzt 227 der 239 Module direkt. Die [Architektur](ARCHITECTURE.md#slop3js) ordnet jedem Import seine Aufrufer zu. Die [Werkstatt](werkstatt.md#vegetation-und-voxelbauten-ausprobieren) führt durch die zehn Beispiele.

### Bäume, Gräser und Gebäude

Als Referenz diente der lokale Browsercraft-Stand vor der Auslagerung mit slop3.js 0.26.0. Der Vergleich umfasste alle fünf Detailstufen auf Morgenbucht, einer Südseeinsel, einem Nadelwald, einer Winterinsel und der 10.000 × 6.144 Blöcke großen Alpeninsel Hochgrat. Für 26.546 Bäume in 211 Gruppen stimmten Instanzdaten, Matrizen, Farbtöne, Sichtbarkeitskugeln sowie Positionen, Normalen und Farben der Modelle bytegenau überein. Auf 25.600 Bodenflächen lieferten die vier Grasarten dieselben 135.108 Halme. Alle 16.384 Sichtbarkeitsentscheidungen stimmten überein. Der [Test für die vier Grasarten](../tests/webgl-landscape.test.ts) prüft zudem Dichte, Höhe und Shader-Typ für Wiese, Steppe, Dschungel und Alpenrasen.

Bei 7.840 Blockänderungen in vier Gebieten mit positiven und negativen Koordinaten waren 256 Worker-Pakete mit 122.062 Einträgen und alle sechs Ausgabepuffer für 290.644 Dreiecke identisch. Der [Worker-Test](../tests/distant-constructions.test.ts) führt den Code des Gebäude-Workers aus und überträgt die `ArrayBuffer` über einen simulierten Nachrichtenkanal. Auf dem alten Stand führte eine doppelte, inzwischen veraltete Antwort dazu, dass das aktuelle Netz fehlte. Die Warteschlange verwirft die doppelte Antwort. Der Renderer zeigt anschließend das aktuelle Netz an.

Eine unabhängige Referenzprüfung zerlegte die zusammengefassten Rechtecke von 384 Kacheln wieder in 183.180 Einzelflächen. Jede Fläche erschien genau einmal mit passender Ausrichtung und Materialnummer, einschließlich der Atlasnummer 65.535. Bei 11.200 weiteren Änderungen stimmten 349 Randbereiche mit einer direkten Abstandsprüfung überein. Bei 480 Baumformen lagen alle 433.296 geprüften Punkte innerhalb der Sichtbarkeitskugeln.

### Spielbilder bei 1.920 × 1.080 Pixeln

WebKit auf der Apple-GPU zeichnete pro Grafikpfad 15 Fälle in je zwei Profilen mit je 48 Bildern. Die Fälle umfassten Palmen, Waldarbeit, begrünte Dächer, fünf Detailstufen, Küsten und Alpen. Je nach Fall kamen HiRes-Texturen, Parallaxe, Regen, Schnee, Schatten, indirektes Licht oder zeitliche Effekte hinzu. In der Testkopie hatte die Waldszene den Startwert 19. Mit dem Startwert 24 lag das begrünte Dach im Sichtfeld der Kamera. Zufall, Zeit, Reflexionsbudget und das Laden der Modelle waren für die Vergleiche festgelegt.

| Grafikpfad | Bilder | Pixelgleich | Abweichende Pixel gesamt | Zeichenaufrufe | Uniform-Schreibvorgänge |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 1.440 | 1.440 | 0 | 157.116 | 530.129 |
| WebGPU mit nativem Gelände | 1.440 | 1.439 | 4 | 70.963 | 34.037 |

Im ersten vollständigen Vergleich der Git-Installation waren 2.879 von 2.880 Bildern pixelgleich. Im WebGPU-Küstenflug mit dem Profil „normal“ wichen im 27. Bild vier benachbarte Pixel um höchstens eine Farbstufe ab. Auf jedem Grafikpfad stimmten die aufgezeichneten Zeichenbefehle und Uniformdaten vor und nach der Auslagerung überein. Auch die WebGPU-Shader waren identisch.

Bei vier Wiederholungen der Küstenszene mit 0.27.0 passte ein Lauf zur aktuellen Referenz und drei passten vollständig zur archivierten 0.26.0-Messung. Die beiden Referenzen unterschieden sich an einem Pixel im 39. Bild. Eine zusätzliche Messung verglich die Daten von `writeBuffer`, `writeTexture` und den in JavaScript beschriebenen GPU-Speicherbereichen. Alle 7.563 Schreibvorgänge mit insgesamt 124.474.811 Byte waren in beiden Versionen identisch. Dabei wich 0.26.0 selbst in zwei Bildern von der Referenz ab, 0.27.0 in keinem. Die Ursache der vereinzelten Unterschiede ist offen.

### CPU-Zeit für den Datenaufbau

Auf dem Entwicklungsrechner liefen acht Messpaare unter Node.js 24 in wechselnder Reihenfolge. Jeder Prozess durchlief sieben Aufwärmrunden und 21 Messrunden. Die Tabelle nennt den Median der acht Prozessmediane in Mikrosekunden je Aufbau. Die rechte Spalte zählt die Paare mit kürzerer Laufzeit für die neue Fassung. Die Messung umfasst weder GPU-Zeit noch vollständige Spielbilder.

| Aufgabe | 0.26.0 in µs | 0.27.0 in µs | Kürzer mit 0.27.0 |
| --- | ---: | ---: | ---: |
| Gras auf 256 Bodenflächen | 59,5 | 61,7 | 0 von 8 |
| Dichte Mauerstruktur | 2.279,4 | 1.773,5 | 8 von 8 |
| 256 einzelne Blöcke | 2.434,2 | 709,8 | 8 von 8 |
| 1.024 Palmen mit vorhandenem Modell | 55,7 | 51,2 | 8 von 8 |
| 1.024 Palmen mit neuem Modell | 76,3 | 70,2 | 8 von 8 |

Die Bauminstanzen und beide Gebäudenetze waren in allen acht Messpaaren schneller aufgebaut. Für 256 gemischt bewachsene Bodenflächen benötigte die Grasberechnung im Median 2,2 µs mehr. Zwei Varianten, die Flächen ohne Halme vor dem Aufruf von `grassPatch` aussortieren, brachten in getrennten Testprozessen nur auf reinem Steppenboden einen verlässlichen Vorteil. Browsercraft verwendet deshalb den direkten Aufruf.

### Einzelimporte und Anwendungspakete

Der [Größentest](https://github.com/frankhildebrandt/slop3.js/blob/5ef02ed0491b2d77e82e8bef394c5a629c9efae6/tools/check-bundles.mjs) bündelte jedes Modul einzeln mit Vite und ließ Three.js als externe Abhängigkeit stehen. Zwei frische Testprojekte prüften die Beispiele mit und ohne Three.js r183. Wer nur `treeStride` oder `grassStride` importiert, erhält die Konstante ohne den zugehörigen Generator.

| Import unter `slop3.js/` | Minifiziert | gzip | Beispiel mit Quelltext |
| --- | ---: | ---: | --- |
| `terrain/anchors` | 979 B | 605 B | [Baumstandorte je Rasterzelle auswählen](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/anchors/) |
| `terrain/grove` | 603 B | 388 B | [Bauminstanzen nach Gebiet und Modell gruppieren](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/grove/) |
| `geometry/canopy` | 1.395 B | 754 B | [Stämme, Kronen und Palmwedel triangulieren](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/canopy/) |
| `three/trees` | 1.242 B | 658 B | [Bäume mit gemeinsamem Modell am Boden verankern](https://frankhildebrandt.github.io/slop3.js/snippets/three/trees/) |
| `terrain/grass` | 605 B | 406 B | [Halme paarweise auf einer Bodenfläche verteilen](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/grass/) |
| `three/blades` | 918 B | 533 B | [Halmgeometrie mit dem Instanzpuffer verbinden](https://frankhildebrandt.github.io/slop3.js/snippets/three/blades/) |
| `voxel/edits` | 1.409 B | 709 B | [Blockänderungen und Nachbarschichten sammeln](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/edits/) |
| `voxel/greedy` | 1.247 B | 722 B | [Benachbarte Blockflächen zu Rechtecken verbinden](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/greedy/) |
| `voxel/atlas-mesh` | 1.577 B | 745 B | [Flächen und Detailformen mit Atlasfarben zusammenführen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/atlas-mesh/) |
| `render/jobs` | 892 B | 456 B | [Geänderte Abschnitte nach Entfernung einplanen](https://frankhildebrandt.github.io/slop3.js/snippets/render/jobs/) |

Die folgenden Werte umfassen je 17 JavaScript-Dateien einschließlich der sieben Worker bei identischer Build-Kennung. Standortwahl und Baumgruppen liegen im Gelände-Worker, die Grashalme im Chunk-Worker und beide Verfahren für die Netzerzeugung im Gebäude-Worker. Der übrige Code verteilt sich auf die Anwendung und die Renderstufen. Die Beispiele und Galerieszenen bleiben außerhalb der Spielpakete.

| Build | Vorher | Nachher | gzip vorher | gzip nachher | Differenz gzip |
| --- | ---: | ---: | ---: | ---: | ---: |
| Web | 13.674.898 B | 13.680.954 B | 4.153.145 B | 4.154.923 B | +1.778 B |
| Desktop | 13.674.894 B | 13.680.950 B | 4.153.146 B | 4.154.925 B | +1.779 B |

### Galerie und Freigabe

Bei [Amber Atoll](https://frankhildebrandt.github.io/slop3.js/#scene-atoll), [Monarch Meadow](https://frankhildebrandt.github.io/slop3.js/#scene-monarch) und [Skybound Citadel](https://frankhildebrandt.github.io/slop3.js/#scene-citadel) wurden je sechs Zustände in fünf Formaten unter WebGPU und WebGL 2 verglichen. In 90 Bildpaaren wichen 3.873 von 129.316.014 Farbkanalwerten ab. Der mittlere absolute Unterschied lag bei 0,00034 von 255, das Maximum bei 199. Die beiden APIs liefern in der Galerie daher keine durchgehend pixelgleichen Bilder.

Chromium auf Apple Metal prüfte alle 57 Szenen mit beiden Grafikpfaden und alle 239 eingebetteten Beispiele. Abgedeckt waren manuelle Umschaltung und automatischer Rückfall, reduzierte Bewegung, Scrollsteuerung, Geräteverlust und mobile Ersatzbilder. Die 23 Bedienelemente der zehn neuen Beispiele veränderten jeweils die Vorschau.

Browsercraft bestand `npm run typecheck`, 69 gezielte und alle 2.367 Vitest-Tests sowie die Builds für Web, Desktop und Node-Server. Mit ausschließlich produktiven Abhängigkeiten antworteten `/healthz` und `/api/online` erfolgreich. Der Server läuft ohne separat installiertes Framework.

Im Framework bestanden alle 1.048 Tests und die Prüfungen für die Paketgröße, die Demos und die Website auch nach einer Neuinstallation. Zwei unabhängige npm-Caches lieferten die gleiche SHA-512-Prüfsumme und alle 840 Dateien des lokalen Pakets. Nach der [Veröffentlichung](https://github.com/frankhildebrandt/slop3.js/actions/runs/49417302882) waren alle 1.760 öffentlichen Dateien bytegleich mit dem lokalen Build.

## Gelände und Detailstufen in slop3.js

Am 14. Dezember 2026 übernahm [slop3.js 0.26.0](https://github.com/frankhildebrandt/slop3.js/commit/7f46953e24bd20718cdded477ad60c82b5f89c93) die Berechnung der Geländeübersicht, die Übergänge zwischen den Detailstufen und zwei Three.js-Adapter. [Browsercraft](ARCHITECTURE.md#slop3js) importiert 217 der 229 Module direkt. Die [Werkstatt](werkstatt.md#gelände-und-detailstufen-ausprobieren) verknüpft die zehn neuen Beispiele mit den zugehörigen Szenen.

### Geländedaten und Sichtbarkeit

Als Referenz diente der lokale Quellcode vor dieser Auslagerung mit slop3.js 0.25.0. Die Prüfung erstellte für Morgenbucht (256 × 256), die Mondseen (512 × 512) und Hochgrat (10.000 × 6.144) je eine Übersicht auf den fünf Stufen von `low` bis `cinematic`. Alle zehn übertragenen Puffer, die Reihenfolge der Indizes, die Bereichsgrenzen und die Hüllkugeln stimmten für alle 15 Übersichten überein. Das waren 607.484 Vertices, 1.204.622 Dreiecke und 171 Zeichenbereiche.

Auf 20 weiteren Rastern lieferten 500 Aktualisierungen der Abdeckung dieselben Übergangsflächen mit insgesamt 3.968 Teilflächen und 966.946 Dreiecken. Auch die Masken, die Farben und 50.000 Abfragen der Sichtgrenzen stimmten überein. Der [Integrationstest](../tests/lod-transition.test.ts) prüft den Transfer an den Hauptthread, geteilte Puffer und eine zunächst wegen Zeitmangels vertagte Aktualisierung. Geometrie und Maske erscheinen zusammen. Entladen entfernt beide.

Eine unabhängige Prüfung untersuchte 800 rechteckige Raster mit wechselnder Auflösung. Alle 398.460 Dreiecke hatten eine nach oben gerichtete Vorderseite. Jede der 576.309 Innenkanten kam genau zweimal mit umgekehrter Richtung vor. Alle 1.265.598 Höhenproben entlang der Kanten passten zur linearen Interpolation. Ein [Regressionstest](https://github.com/frankhildebrandt/slop3.js/blob/7f46953e24bd20718cdded477ad60c82b5f89c93/tests/terrain-mesh.test.ts) deckt die Float32-Rundung an gebrochenen Ursprüngen ab.

Bei Hochgrat dauerte die erste Höhenabfrage einschließlich der [Wegeplanung](../src/world/terrain.ts) in je zwei Messungen pro Version 4,18 bis 4,85 Sekunden. Nach Abzug der 241.395 Höhenabfragen und der Waldbedeckung blieben für alle übrigen Arbeiten an der Übersicht rund 57 bis 63 ms mit 0.25.0 und 52 bis 61 ms mit 0.26.0. Diese vier Läufe dienen der Eingrenzung des Testzeitlimits. Sie belegen keinen Geschwindigkeitsgewinn.

### Spielbilder bei 1.920 × 1.080 Pixeln

WebKit auf der Apple-GPU zeichnete pro Grafikpfad zwölf Fälle in je zwei Profilen mit je 48 Bildern. Die Fälle decken alle fünf Detailstufen, den Übergang am Wald und am Meer, Start und Hochgebirge ab. Neben dem Normalprofil kamen je nach Fall unter anderem Regen, Schnee, HiRes 512, Spiegelungen, dynamisches Licht oder zeitliche Kantenglättung zum Einsatz. Verglichen wurde jeweils dieselbe Grafik-API vor und nach dem Wechsel.

| Grafikpfad | Bilder | Pixelgleich | Abweichende Pixel gesamt | Zeichenaufrufe | Uniform-Schreibvorgänge |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 1.152 | 1.152 | 0 | 118.080 | 410.003 |
| WebGPU mit nativem Gelände | 1.152 | 1.151 | 1 | 60.575 | 28.684 |

Gegenüber dem ersten Referenzlauf waren 2.303 von 2.304 Bildern der frischen Git-Installation pixelgleich. Die aufgezeichneten Zeichenbefehle, die Uniform-Daten und alle 188 unterschiedlichen WGSL-Quelltexte stimmten überein. Die Prüfung las alle 2.308 unterschiedlichen RGBA-Puffer erneut ein und bestätigte ihre SHA-256-Werte. Der Vergleich nutzt einen festen Zufallsstart, eine kontrollierte Animationsuhr und eine konstante gemeldete Dauer der Spiegelung von 1 ms. Die Aufzeichnung synchronisiert jedes Bild mit der GPU. Daraus lässt sich keine Bildrate ableiten.

Im ersten Vergleich des lokalen Entwurfs mit 0.25.0 wich beim WebGPU-Küstenflug im Normalprofil in zwei Bildern je ein Pixel ab. Der größte Unterschied betrug 11 von 255 pro Farbkanal. Mit unverändertem 0.25.0 lieferte der zweite Kontrolllauf über alle 96 Bilder genau dieselben Werte wie der Entwurf und zwei Wiederholungen mit den neuen Modulen. Bei der frischen Git-Installation und zwei Wiederholungen fiel auf dem Küstenflug nur der Grünwert des Pixels (302, 708) von 156 auf 155. Jedes dieser Einzelbilder kam an derselben Stelle in mindestens einem der fünf Läufe mit 0.25.0 vor. Keiner der fünf Läufe entsprach der gesamten Folge der frischen Git-Installation. Die Tabelle verwendet durchgehend den ersten Referenzlauf.

### Einzelimporte und Anwendungspakete

Der [Größentest](https://github.com/frankhildebrandt/slop3.js/blob/7f46953e24bd20718cdded477ad60c82b5f89c93/tools/check-bundles.mjs) bündelte die öffentlichen Exporte jedes Moduls mit Vite für ES2022 und behandelte Three.js als externe Abhängigkeit. Alle acht `terrain/`-Rezepte bestanden Typprüfung und Laufzeittest in einem Projekt ohne Three.js oder Shader-Compiler. Die beiden Adapter wurden mit Three.js r183 geprüft. Bei den 13 einzeln importierten Funktionen und Klassen blieben die ungenutzten Nachbarexporte aus dem jeweiligen Paket.

| Import unter `slop3.js/` | Minifiziert | gzip | Beispiel mit Quelltext |
| --- | ---: | ---: | --- |
| `terrain/mesh` | 2.416 B | 1.233 B | [Gelände als adaptives Dreiecksnetz aufbauen](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/mesh/) |
| `terrain/edges` | 1.492 B | 785 B | [Höhe an der gezeichneten Außenkante bestimmen](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/edges/) |
| `terrain/surface-map` | 1.735 B | 861 B | [Höhen und Farben im selben Raster speichern](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/surface-map/) |
| `terrain/ring` | 1.687 B | 729 B | [Übergangszellen um geladene Abschnitte bestimmen](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/ring/) |
| `terrain/blend` | 581 B | 379 B | [Nahe und ferne Höhen gewichten](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/blend/) |
| `terrain/skirts` | 810 B | 468 B | [Höhenlücken mit senkrechten Flächen schließen](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/skirts/) |
| `terrain/tiles` | 1.424 B | 629 B | [Geänderte Kacheln über mehrere Bilder verteilen](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/tiles/) |
| `terrain/detail` | 1.320 B | 589 B | [Detailbereiche anhand der Kamera auswählen](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/detail/) |
| `three/regions` | 856 B | 553 B | [Bereiche mit gemeinsamen Vertexdaten zeichnen](https://frankhildebrandt.github.io/slop3.js/snippets/three/regions/) |
| `three/coverage` | 1.155 B | 501 B | [Abdeckung und Übergangsband als Texturen aktualisieren](https://frankhildebrandt.github.io/slop3.js/snippets/three/coverage/) |

Die folgende Tabelle erfasst alle 17 JavaScript-Dateien pro Build einschließlich der sieben Worker. Für den Vergleich erhielten beide Versionen dieselbe Build-Kennung. Die komprimierte Größe stieg im Web um 1.945 B und auf dem Desktop um 1.945 B. Nur der Gelände-Worker benötigt `terrain/mesh`. `terrain/edges` und `terrain/surface-map` haben getrennte Ein- und Ausgabefunktionen für Worker und Hauptprogramm. Die übrigen sieben Module befinden sich ausschließlich im Hauptprogramm. Der Code der Galerie bleibt außerhalb der Spielpakete.

| Build | Vorher | Nachher | gzip vorher | gzip nachher | Differenz gzip |
| --- | ---: | ---: | ---: | ---: | ---: |
| Web | 13.669.443 B | 13.674.898 B | 4.151.200 B | 4.153.145 B | +1.945 B |
| Desktop | 13.669.439 B | 13.674.894 B | 4.151.201 B | 4.153.146 B | +1.945 B |

### Galerie und Freigabe

Für [Petals on the Peak](https://frankhildebrandt.github.io/slop3.js/#scene-sakura), [The Silk Falls](https://frankhildebrandt.github.io/slop3.js/#scene-ravine) und [Abyss Survey](https://frankhildebrandt.github.io/slop3.js/#scene-sonar) wurden je sechs Zustände in fünf Formaten mit beiden Grafik-APIs verglichen. In 90 Bildpaaren wichen 4.806 von 129.316.014 RGB-Kanalwerten ab. Der mittlere absolute Fehler betrug 0,0000603 von 255. Bei 43 Werten lag der Unterschied über 8, der höchste Einzelwert war 199. In allen zehn neuen Vorschauen änderten die insgesamt 22 Bedienelemente das Bild.

Chromium auf Apple Metal prüfte alle 54 Szenen unter WebGPU und WebGL 2, alle 229 eingebetteten Beispiele, manuelle Umschaltung, Geräteverlust, Tastatur, Scrollen, reduzierte Bewegung und mobile Ansichten. Die [Pages-Veröffentlichung](https://github.com/frankhildebrandt/slop3.js/actions/runs/49404690738) war erfolgreich. Alle 1.670 öffentlich abgerufenen Dateien waren bytegleich zum lokalen Build.

Browsercraft bestand `npm run typecheck`, 58 gezielte und alle 2.364 Vitest-Tests sowie die Builds für Web, Desktop und Inselserver. Während mehrerer paralleler Builds überschritt ein Test für die große Insel das Fünf-Sekunden-Limit. Alle 58 gezielten Tests bestanden bei der Wiederholung mit drei Prozessen und unverändertem Limit. Der [Hochgrat-Test](../tests/regional-islands.test.ts) prüft jetzt zusätzlich, ob Kanten und Oberflächenkarten auf beiden Achsen gleich weit reichen und die Maske beide Inselmaße übernimmt. Er hat wie andere Alpentests ein Zeitlimit von zehn Sekunden. Für die vollständige Suite liefen fünf Prozesse mit je 60 Sekunden Zeitlimit pro Test. Eine zweite Installation lieferte bis auf Build-Kennungen und abhängige Dateinamen identische Clients. Der Server war bytegleich und beantwortete mit reinen Produktionsabhängigkeiten `/healthz` und `/api/online` mit HTTP 200.

Im Framework bestanden alle 997 Tests, die Größenprüfung sowie Demo- und Website-Build auch aus einem frischen Commit-Archiv. Da npm die Integritätsprüfung für Git-Abhängigkeiten überspringt, prüfte ein separater Vergleich den SHA-512-Wert der Git-Archive aus zwei frischen npm-Installationen gegen die Lockdatei und die SHA-256-Werte aller 810 Paketdateien gegen das lokale Archiv. Die Lockdatei änderte ausschließlich slop3.js.

## Licht und Sichtbarkeit in slop3.js

Am 14. Dezember 2026 übernahm [slop3.js 0.25.0](https://github.com/frankhildebrandt/slop3.js/commit/f7b57046129eb6af9300b08b3ed77acb4dd47b3c) zehn weitere Verfahren aus Browsercraft. [Browsercraft](ARCHITECTURE.md#slop3js) importiert jetzt 207 der 219 öffentlichen Pfade. Acht neue Module arbeiten auf der CPU ohne Three.js oder Grafikgerät. Zwei Adapter bedienen die Sonnenkamera und die Wasserspiegelung. WebGPU und WebGL 2 verwenden dieselben Entscheidungen.

### Lichtquellen und Sichtprüfung

Der vorherige [Katalog](../src/blocks/catalog.ts) erfasste nur die Grundtypen. Bei 66 Blockzuständen fehlte deshalb mindestens eine Zuordnung, unter anderem beim aktiven Sporenweiser. Der Lichtauftrag brach im [Lichterhain](../scenes/lichterhain.ts) mit `Unknown light palette` ab. Der Katalog berücksichtigt jetzt alle registrierten Zustände. Die Zahl der eingetragenen Lichtprofile steigt von 38 auf 93. Die größte Reichweite bleibt bei 25 Blöcken.

Der [Palettentest](../tests/terrain-light-field.test.ts) prüft jede Zuordnung und die Farbkanäle aller vier aktiven Sporenweiser. Bei [null Lichtplätzen](../tests/light-rendering.test.ts) entfallen auch bei räumlicher Verteilung alle Sichtprüfungen. Die [Spiegelung](../tests/webgpu-reflection.test.ts) behält bei einer auf null geschrumpften Zeichenfläche mindestens ein Pixel je Achse.

Gegenüber dem lokalen Stand mit slop3.js 0.24.0 blieben 20.480 Sichtentscheidungen, 80 Lichtfelder, 1.792 Lampenauswahlen, neun Gruppen ferner Lichter, 512 Schwarmtexturen, 21.600 Schattenzustände und 512 Spiegelgrößen unverändert. Zusätzlich stimmen 30.000 Strahlen mit der bisherigen Blocksuche, 36.000 Erreichbarkeitsabfragen mit einer unabhängigen Breitensuche und 10.000 zufällige Lichtfelder mit einem vollständigen Spaltendurchlauf überein. Bei 50.000 Kameraentscheidungen mit wechselnden Kosten entstanden genau dieselben 5.361 Aufnahmen.

### Spielbilder bei 1.920 × 1.080 Pixeln

WebKit auf der Apple-GPU zeichnete je Grafikpfad elf Fälle mit zwei Profilen und je 48 Bildern. Ein Profil war jeweils „Normal“. Das zweite ergänzte je nach Szene die Beleuchtung, die Kameraeffekte, zeitliche Kantenglättung oder hochauflösende Oberflächen mit Spiegelungen. Die Prüfung umfasst [Lichtspalt](../scenes/lichtspalt.ts) mit offenem und geschlossenem Durchgang, [Fackelgang](../scenes/fackelgang.ts), [Glühwürmchen](../scenes/wetterqualitaet.ts), Lichterhain mit und ohne Spur, [Mondbrunnen](../scenes/mondbrunnen.ts), [Gipfelseilbahn](../scenes/gipfelseilbahn.ts), [Gratoberlicht](../scenes/gratoberlicht.ts), [Wasserlicht](../scenes/wasserlicht.ts) und [Küstentor](../scenes/kuestentor.ts).

Für 1.728 Bilder diente der unveränderte Renderer mit 0.24.0 als Referenz. Für die 384 Bilder im Lichterhain erhielt dieser Renderer ausschließlich die Korrektur im Blockkatalog. Sie ist in `palette-reference.patch` festgehalten. Jede Zeile vergleicht den neuen Client mit demselben Grafikpfad vor der Auslagerung.

| Grafikpfad | Bilder | Pixelgleich | Abweichende Pixel gesamt | Zeichenaufrufe | Uniform-Schreibvorgänge |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 1.056 | 1.056 | 0 | 137.556 | 420.526 |
| WebGPU mit nativem Gelände | 1.056 | 1.056 | 0 | 30.529 | 22.023 |

Für alle Bilder stimmen die SHA-256-Werte der RGBA-Daten, die aufgezeichneten Zeichenbefehle und die Uniform-Daten überein. Die Prüfung las alle 2.026 unterschiedlichen Bildpuffer erneut ein. Die 118 verschiedenen WGSL-Quelltexte blieben gleich. Für den Bildvergleich waren Zufallsfolgen, Fackelzeit und eine angenommene Spiegelungsdauer von 1 ms festgelegt. Die Tabelle belegt die Bildausgabe. Aussagen über die Bildrate erfordern einen eigenen Zeitvergleich.

### Einzelimporte und Anwendungspakete

Der [Größentest](https://github.com/frankhildebrandt/slop3.js/blob/f7b57046129eb6af9300b08b3ed77acb4dd47b3c/tools/check-bundles.mjs) bündelte die Exporte jedes Pfads einzeln mit Vite für ES2022. Three.js blieb extern. Alle elf benannten Exporte wurden mit dem installierten Paket zusätzlich einzeln geprüft. `captureSize` allein belegt 218 B gzip und lädt weder `CaptureSchedule` noch Three.js.

| Import unter `slop3.js/` | Minifiziert | gzip | Beispiel mit Quelltext |
| --- | ---: | ---: | --- |
| `voxel/ray` | 636 B | 420 B | [Erste undurchsichtige Zelle finden](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/ray/) |
| `voxel/reach` | 1.235 B | 633 B | [Erreichbare Zellen und Wandflächen suchen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/reach/) |
| `lighting/visibility` | 974 B | 521 B | [Sichtbare Nachbarzellen einer verdeckten Lampe finden](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/visibility/) |
| `lighting/budget` | 545 B | 343 B | [Lampen auf begrenzte Plätze verteilen](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/budget/) |
| `lighting/clusters` | 721 B | 416 B | [Ferne Lichter zusammenfassen](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/clusters/) |
| `lighting/palette` | 501 B | 352 B | [Lichtfarben nach Entfernung als RGBA8 verpacken](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/palette/) |
| `lighting/columns` | 920 B | 509 B | [Betroffene Geländespalten bestimmen](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/columns/) |
| `voxel/scatter` | 947 B | 604 B | [Schwarmstandorte im Höhenfeld verteilen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/scatter/) |
| `three/shadow-focus` | 869 B | 482 B | [Schattenkarte ausrichten und Aktualisierung auslösen](https://frankhildebrandt.github.io/slop3.js/snippets/three/shadow-focus/) |
| `three/capture` | 1.126 B | 564 B | [Bildgröße und Zeitpunkt der nächsten Aufnahme bestimmen](https://frankhildebrandt.github.io/slop3.js/snippets/three/capture/) |

Die folgende Tabelle enthält die JavaScript-Dateien aus den Release-Listen. Die Build-Kennungen sind dabei unterschiedlich. In einem zweiten Vite-Lauf mit identischer Kennung beträgt der Zuwachs 1.820 B gzip im Web und 1.817 B gzip auf dem Desktop. Jeder neue Import steckt genau einmal im jeweiligen Modulgraphen. Galerie, Beispiele und Shader-Compiler bleiben außerhalb der Spielpakete.

| Build | Vorher | Nachher | gzip vorher | gzip nachher | Differenz gzip |
| --- | ---: | ---: | ---: | ---: | ---: |
| Web | 13.664.439 B | 13.669.443 B | 4.149.253 B | 4.151.194 B | +1.941 B |
| Desktop | 13.664.435 B | 13.669.439 B | 4.149.257 B | 4.151.194 B | +1.937 B |

### Galerie und Freigabe

Die [Werkstatt](werkstatt.md#licht-und-sichtbarkeit-ausprobieren) zeigt die Bedienung von [The Astral Vault](https://frankhildebrandt.github.io/slop3.js/#scene-orrery), [Mooncap Grove](https://frankhildebrandt.github.io/slop3.js/#scene-mooncap) und [Electric Harbor](https://frankhildebrandt.github.io/slop3.js/#scene-neonport). Die drei Szenen verwenden acht neue CPU-Module. Alle 51 Szenen laufen mit WebGPU und WebGL 2. Chromium prüfte alle 219 eingebetteten Beispiele, die 22 Regler der neuen Vorschauen, Scrollen, Standbilder, Geräteverlust und den Betrieb ohne WebGPU.

Für die drei neuen Szenen verglich die Prüfung die beiden Grafikpfade direkt. Die 90 Bildpaare enthalten je sechs Zustände in fünf Formaten vom Hochformat bis zum Breitbild. Von 137.520.558 RGB-Kanalwerten unterscheiden sich 10.931. Der mittlere absolute Abstand beträgt 0,000115 von 255 Stufen. Bei 194 Werten liegt er über acht Stufen, im Extremfall bei 226.

Browsercraft bestand `npm run typecheck`, alle 2.362 Vitest-Tests und die Builds für Web, Desktop und Inselserver. Eine frische Installation aus dem Lockfile bestätigte die Builds. Der Inselserver beantwortete `/healthz` und `/api/online` auch ohne Entwicklungsabhängigkeiten. Vite weist weiterhin auf JavaScript-Dateien über 500 kB hin.

Im Framework bestanden alle 948 Tests, die Größenprüfung sowie Demo- und Website-Build. npm meldete, dass es die Integritätsprüfung der Git-Abhängigkeit überspringt. Die Archive aus zwei frischen npm-Caches wurden deshalb separat gegen die SHA-512-Prüfsumme im Lockfile geprüft. Die 778 Paketdateien stimmen zwischen lokalem Archiv, Git-Installation und Spiel byteweise überein. Nach der [Veröffentlichung](https://github.com/frankhildebrandt/slop3.js/actions/runs/49394686433) stimmten alle 1.577 geprüften Dateien auf GitHub Pages mit dem lokalen Website-Build überein. Messdaten und Prüfprogramme liegen lokal unter `artifacts/bench/slop3-0.25.0-2026-12-14/`.

## Fahrpläne, Modelle und Partikel in slop3.js

Am 14. Dezember 2026 hat [slop3.js 0.24.0](https://github.com/frankhildebrandt/slop3.js/commit/6014c4f876ca8325db6961fc3218d9a3a397e946) zehn Verfahren aus Browsercraft übernommen. Das [Spiel](ARCHITECTURE.md#slop3js) importiert damit 197 von 209 Modulen direkt. Alle zehn neuen Pfade kommen im Web- und Desktop-Build jeweils einmal vor. Die Galerie und ihr Shader-Compiler bleiben außerhalb des Spiels.

### Fahrplan und Modellvergleich

Der Vergleich mit dem vorherigen Stand umfasst 1.370 Geometrien und ihre Matrizen, 4.132 Seilbahnzustände und 600 Partikelschritte. Die Daten stimmen überein. Bei 50.232 Wagenpositionen blieben auch Ausrichtung und Sitzplätze exakt gleich.

Für 16.744 Zeitpunkte auf drei Netzen wurden beide Fahrpläne verglichen. Zehn Mikrosekunden vor und nach jedem Zeitpunkt lieferten beide Versionen dieselben Türzustände. Genau am Phasenwechsel ordnete der alte Fahrplan 285 Ankünfte und 294 Abfahrten noch der vorigen Phase zu. Bei 196 Abfragen verschob sich die nächste Ankunft dadurch um einen vollen Umlauf.

Der [Fahrplantest](../tests/metro.test.ts) prüft jetzt auch gebrochene Umlaufzeiten. Ankunft, Türstatus und Wagenanzeige wechseln gleichzeitig. Weitere Tests prüfen die [Wiederverwendung der Partikelpuffer](../tests/mining-effects.test.ts) und die [vier Ecken jeder Rauchwolke](../tests/webgpu-motes.test.ts).

Eine ergänzende Stichprobe mit festem Startwert prüfte 10.000 zufällige Fahrprofile mit 390.000 Wegpunkten, je 60.363 Ankünfte und Streckenecken auf positiven und negativen Umläufen sowie 10.000 Partikelschritte mit begrenzter Kapazität. Alle geprüften Bewegungen hielten die vorgegebene Mindestdauer und Höchstgeschwindigkeit ein.

### Bildvergleich bei der Abfahrt

WebKit zeichnete auf der Apple-GPU neun Szenen mit je zwei Grafikprofilen in 1.920 × 1.080 Pixeln. Der Vergleich umfasst zwei Seilbahnstrecken, Bahnsteig, Umstieg, Viadukt, Meerenge, einen Dampfer und zwei Partikelfolgen. Der Test hält Kamera, Uhr, Wetter und Zufallsfolgen je Grafikpfad konstant. Die Spiegelungen laufen in einem festen Takt, die WebGL-Umgebungsverdeckung verwendet einen festen Startwert. Die Bildspalten vergleichen das veröffentlichte Paket mit dem alten Stand. Die Aufrufe und Schreibvorgänge stammen aus dem neuen Stand.

| Grafikpfad | Bilder | Pixelgleich | Abweichende Pixel gesamt | Zeichenaufrufe | Uniform-Schreibvorgänge |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 872 | 871 | 439.501 | 215.050 | 612.493 |
| WebGPU mit nativem Gelände | 872 | 871 | 396.304 | 70.005 | 28.509 |

In beiden Grafikpfaden weicht genau das fünfte Bild im zweiten Profil der [Umsteigeszene](../scenes/ubahn-umstieg.ts) ab. Die Türen schließen jetzt genau fünf Sekunden nach der Ankunft. Die Zahl der Zeichenaufrufe bleibt gleich. In diesem Bild erfasst der WebGPU-Test elf zusätzliche Schreibvorgänge mit zusammen 704 B.

Zwei Kontrollläufe grenzen die Ursache ein. Mit der bisherigen Zeitberechnung waren nach der Auslagerung alle 1.744 Bilder unverändert. Für den zweiten Vergleich bekam nur die Abfrage des Haltezustands im alten Fahrplan eine Rundungstoleranz von 10⁻¹⁰ Sekunden. Zusammen mit den unveränderten Szenen stimmen alle 1.744 Bilder, Zeichenparameter und Uniform-Daten mit der neuen Version überein. Die Messung erlaubt keine Aussage über die Bildrate.

### Zehn Einzelimporte

Der [Größentest](https://github.com/frankhildebrandt/slop3.js/blob/6014c4f876ca8325db6961fc3218d9a3a397e946/tools/check-bundles.mjs) bündelt je Pfad alle Exporte für ES2022 samt Zuweisung im Testprogramm. Three.js bleibt bei den drei Adaptern extern. Die übrigen sieben Beispiele liefen in einem eigenen Projekt ohne Three.js und ohne Shader-Compiler. Die Adapter liefen mit Three.js r183. Der Test prüfte auch die Freigabe der Geometrien.

| Import ab `slop3.js/` | Minifiziert | gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `animation/travel` | 843 B | 440 B | [Beschleunigen, gleichmäßig fahren und bremsen](https://frankhildebrandt.github.io/slop3.js/snippets/animation/travel/) |
| `animation/stop-cycle` | 1.085 B | 606 B | [Haltezeiten, nächste Ziele und Ankünfte auf einem Umlauf berechnen](https://frankhildebrandt.github.io/slop3.js/snippets/animation/stop-cycle/) |
| `geometry/path` | 831 B | 522 B | [Entlang eines Linienzugs nach Weglänge interpolieren](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/path/) |
| `geometry/offset-curve` | 579 B | 392 B | [Kurven seitlich und in der Höhe versetzen](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/offset-curve/) |
| `geometry/chamfer` | 576 B | 388 B | [Geschlossene Prismen mit abgeschrägten Ecken und verjüngtem Boden bauen](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/chamfer/) |
| `geometry/billboards` | 553 B | 381 B | [Indizierte Vierecke mit versetzten Animationsphasen anlegen](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/billboards/) |
| `animation/particles` | 865 B | 443 B | [Partikel begrenzen, bewegen und nach Ablauf entfernen](https://frankhildebrandt.github.io/slop3.js/snippets/animation/particles/) |
| `three/spans` | 888 B | 480 B | [Rundstäbe und Balken zwischen zwei Punkten ausrichten](https://frankhildebrandt.github.io/slop3.js/snippets/three/spans/) |
| `three/assembly` | 947 B | 509 B | [Einzelteile verbinden und nach Material gruppieren](https://frankhildebrandt.github.io/slop3.js/snippets/three/assembly/) |
| `three/particle-instances` | 975 B | 552 B | [Matrizen und Farben in bestehende Instanzpuffer schreiben](https://frankhildebrandt.github.io/slop3.js/snippets/three/particle-instances/) |

Alle 14 Klassen und Funktionen wurden zusätzlich einzeln gebündelt. Der Seilbahnimport `cruiseSeconds` benötigt mit gzip 195 B und zieht die Klasse `Travel` nicht mit. Die zehn lokalen Aufrufe von `slop3 show` liefern die gleichen Verträge und Beispiele wie die Agentendateien auf GitHub Pages.

### Installation und Builds

Die [Abhängigkeit](../package.json) und die [Lockdatei](../package-lock.json) verweisen auf denselben HTTPS-Commit. Ein frisches `npm install` und ein separates `npm ci` mit leeren Caches lieferten dieselbe SHA-512-Prüfsumme und dieselben 746 Dateien wie das lokal gepackte Archiv. Nach `npm ci --omit=dev --ignore-scripts` startete der [gebündelte Inselserver](../vite.config.ts) ohne installiertes slop3.js. `/healthz` und `/api/online` antworteten mit HTTP 200.

Die Tabelle summiert die 17 JavaScript-Dateien pro Auslieferung einschließlich der sieben Worker. Jede Datei wurde einzeln komprimiert.

| Build | Vorher | Nachher | gzip vorher | gzip nachher | Änderung gzip |
| --- | ---: | ---: | ---: | ---: | ---: |
| Web | 13.660.040 B | 13.664.439 B | 4.147.015 B | 4.149.250 B | +2.235 B |
| Desktop | 13.660.036 B | 13.664.435 B | 4.147.020 B | 4.149.252 B | +2.232 B |

Im separaten Vergleich der zehn Chunks ohne Worker und mit fester Build-ID wächst das komprimierte JavaScript im Web um 2.233 B und auf dem Desktop um 2.232 B. Beim zweiten Build mit frischer Installation ändern sich nur die Build-ID und davon abhängige Dateinamen. Das Server-Bundle ist bytegleich. Vite meldet weiterhin einzelne Chunks über 500 kB.

### Galerie und Abnahme

Die [Werkstatt](werkstatt.md#fahrpläne-modelle-und-partikel-ausprobieren) beschreibt die Regler für [Glacier Express](https://frankhildebrandt.github.io/slop3.js/#scene-viaduct), [The Cloud Clipper](https://frankhildebrandt.github.io/slop3.js/#scene-aether) und [Phoenix Rising](https://frankhildebrandt.github.io/slop3.js/#scene-firebird). Auf der Apple-GPU liefen in Chromium alle 48 Szenen mit WebGPU und WebGL 2. Die Website-Prüfung umfasste alle 209 Codebeispiele, Scrollen, Pause, reduzierte Bewegung, Geräteverlust und den Wechsel auf WebGL 2. Bei den zehn neuen Beispielen änderten alle 29 Regler das Bild.

Für die drei neuen Szenen entstanden 90 Bildpaare aus fünf Formaten und sechs Reglerstellungen. Beim direkten Bildvergleich zwischen WebGPU und WebGL 2 wichen 8.227 der 137.520.558 RGB-Kanalwerte ab. 54 Abweichungen lagen über 8 von 255, die größte bei 53. Nach der [Veröffentlichung](https://github.com/frankhildebrandt/slop3.js/actions/runs/49379988940) stimmten alle 1.485 ausgelieferten Dateien mit dem lokalen Build überein.

Erfolgreich waren `npm run typecheck`, 2.357 Browsercraft-Tests, Web-, Desktop- und Server-Build sowie im Framework `npm run check` mit 900 Tests, `npm run build:demo`, `npm run check:site`, `npm run test:site` und die Paketprüfung.

## Zuschnitt und Bewegung in slop3.js

Am 14. Dezember 2026 hat [slop3.js 0.23.0](https://github.com/frankhildebrandt/slop3.js/commit/39b8bf906a53aaa40729cdf85ab24c2ffcda33fb) zehn Verfahren für Geometrie, Bewegung und Skelettanimation aus Browsercraft übernommen. [Der Renderer](ARCHITECTURE.md#slop3js) importiert 187 der 199 öffentlichen Module direkt. Modellformen, Texturatlas, Ausrüstung und die Bewegungsparameter des Spiels bleiben in Browsercraft.

### Einzelimporte für Zuschnitt und Bewegung

Der [Größentest](https://github.com/frankhildebrandt/slop3.js/blob/39b8bf906a53aaa40729cdf85ab24c2ffcda33fb/tools/check-bundles.mjs) bündelt jeweils alle Exporte eines Pfads mit Vite für ES2022. Die Werte enthalten die Zuweisung der Exporte im Testprogramm. Three.js bleibt eine externe Abhängigkeit der vier Adapter. Die sechs übrigen Module bestanden die Typ- und Laufzeitprüfung mit ihren Beispielen in einem Projekt ohne Three.js und ohne Shadercompiler. Die Adapter wurden einschließlich der Ressourcenfreigabe mit Three.js r183 geprüft.

| Import ab `slop3.js/` | Minifiziert | gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `geometry/clip` | 706 B | 439 B | [Öffnungen ausschneiden](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/clip/) |
| `geometry/subdivide` | 670 B | 446 B | [Lange Kanten teilen](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/subdivide/) |
| `geometry/silhouette` | 441 B | 327 B | [Kontur mit Freiraum](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/silhouette/) |
| `geometry/tube` | 1.354 B | 766 B | [Röhre mit UV-Naht](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/tube/) |
| `animation/quadruped` | 505 B | 331 B | [Schritt, Trab und Galopp](https://frankhildebrandt.github.io/slop3.js/snippets/animation/quadruped/) |
| `animation/rowing` | 386 B | 293 B | [Ruderpaar](https://frankhildebrandt.github.io/slop3.js/snippets/animation/rowing/) |
| `three/reshape` | 1.523 B | 754 B | [Flächen mit Materialgruppen](https://frankhildebrandt.github.io/slop3.js/snippets/three/reshape/) |
| `three/bind-bounds` | 1.448 B | 774 B | [Kontur in Bindepose](https://frankhildebrandt.github.io/slop3.js/snippets/three/bind-bounds/) |
| `three/skin-geometry` | 1.394 B | 698 B | [Weiche Naht](https://frankhildebrandt.github.io/slop3.js/snippets/three/skin-geometry/) |
| `three/skeleton` | 589 B | 393 B | [Gelenkkette](https://frankhildebrandt.github.io/slop3.js/snippets/three/skeleton/) |

Alle zwölf Funktionen und Klassen wurden auch einzeln gebündelt. Bei `splitPolygon` bleiben 371 B mit gzip, bei `bindSkeleton` 362 B und bei `refreshSkeleton` 105 B. Eine Kontrollmessung ersetzte die jeweils ungenutzte Funktion im selben Modul durch eine Funktion, die beim Aufruf einen Fehler auslöst. Das erzeugte Bundle blieb in allen drei Fällen bytegleich.

Die Agentenrezepte lassen sich mit `npx --no-install slop3 show geometry/clip` und den übrigen Pfaden offline abrufen. Für alle zehn Pfade entsprechen die installierten Verträge und Beispiele den veröffentlichten JSON-Dateien.

### Paket und Größe der Spielclients

[Abhängigkeit](../package.json) und [Lockdatei](../package-lock.json) binden denselben HTTPS-Commit ein. Ein frisches `npm install` und ein unabhängiges `npm ci` mit getrennten leeren Caches lieferten dasselbe Archiv. Die separat geprüfte SHA-512-Summe entspricht der Lockdatei. Alle 714 Dateien aus `npm pack` stimmen in beiden Installationen und in der Arbeitskopie einzeln per SHA-256 überein.

Die folgenden Werte umfassen die 17 JavaScript-Dateien jedes Builds einschließlich der sieben Worker. Die Kompression erfolgt pro Datei. Alle zehn Module erscheinen im jeweiligen Anwendungspaket genau einmal. Die Galerie, die Beispiele und der Shadercompiler bleiben außerhalb der Spielclients.

| Build | Vorher | Nachher | gzip vorher | gzip nachher | Änderung gzip |
| --- | ---: | ---: | ---: | ---: | ---: |
| Web | 13.656.359 B | 13.660.040 B | 4.144.431 B | 4.147.010 B | +2.579 B |
| Desktop | 13.656.355 B | 13.660.036 B | 4.144.435 B | 4.147.011 B | +2.576 B |

Mit fester Build-ID beträgt die Änderung minifiziert je 3.681 B, mit gzip im Web +2.585 B und auf dem Desktop +2.593 B. Gegenüber dem jeweiligen frischen Build stimmen 132 der 135 ausgelieferten Dateien direkt überein. Die drei übrigen Dateien sowie `index.html` und `client-release.json` stimmen nach Ersetzen der zufälligen Build-ID und der davon abhängigen Dateinamen überein. Der Server-Build ist bytegleich. Vite meldet weiter vorhandene Pakete über 500 kB.

### Vergleich von Modellen und Bewegungen

Die Prüfreihe umfasst sechs Einhornvarianten, alle 19 Arten des Bestiariums und 77 Ausstattungen der Heldinnen und Helden. Geprüft wurden 9.840 Attributpuffer von 1.963 Meshes mit 2.666.872 Vertices, ihre Indizes und Materialgruppen. Die Prüfsummen stimmen vor und nach der Auslagerung überein. Auch die Knochenmatrizen von 5.504 Posen, die erneute Verwendung der Einhörner und 12.300 Messungen der Ruderwinkel liefern dieselben Werte.

Eine zweite Prüfung verglich 628 Ausstattungen an allen fünf zusammenhängenden Figurenmodellen. Sie umfasst alle acht Körperformen pro Modell. Beim Auerochsenvolk kamen pro Modell alle 54 Kombinationen aus Mähne und Hörnern mit dem Kammhelm hinzu. Die Prüfsummen aller 15.790 Ausrüstungsmeshes mit 22.115.244 Vertices stimmen überein.

Der [Nahttest](../tests/unicorn-model.test.ts) prüft am alpinen Einhorn die Texturkoordinaten, Positionen, Normalen, Gelenkindizes und Gewichte an beiden Rändern der Atlasflächen. [Weitere Tests](../tests/island-unicorns.test.ts) decken die Freigabe und Wiederverwendung der Skelette ab. In 10.000 reproduzierbaren Zufallsfällen blieben die geprüften Abweichungen bei Flächen, linearen Attributen, Röhren und Bewegungen unter 3 × 10⁻¹⁵.

### Bildvergleich im Spiel

WebKit auf der Apple-GPU zeichnete je Grafikpfad 18 Fälle mit zwei Profilen in 1.920 × 1.080 Pixeln. Dazu gehören die sechs Einhornvarianten, das Bestiarium, Laufbewegungen und unterschiedliche Ausrüstungen. Der zweite Durchlauf pro Fall verwendet je nach Szene hochauflösende Texturen und Reflexionen, verändertes Licht oder zeitliche Effekte. Simulationszeit, Zufallsfolge und die Regelung der Reflexionskosten waren für den Vergleich festgelegt. Aus diesem Vergleich lässt sich keine Aussage über die Bildrate ableiten.

| Grafikpfad | Bilder | Pixelgleich | Abweichende Pixel gesamt | Erfasste Zeichenaufrufe | Uniform-Schreibvorgänge |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 1.168 | 1.168 | 0 | 98.939 | 428.105 |
| WebGPU mit nativem Gelände | 1.168 | 1.167 | 34 | 77.488 | 41.961 |

Von 2.336 Full-HD-Bildern waren 2.335 pixelgleich. Das WebGPU-Bild mit Plattenrüstung wich in 34 Pixeln ab und entsprach exakt der zweiten Referenzaufnahme des alten Stands. Zwei Durchläufe des unveränderten Ausgangsstands unterschieden sich in 3 WebGPU-Bildern mit insgesamt 91 Pixeln. Die maximale Differenz zur ersten Referenz betrug 3 von 255 Stufen in einem Farbkanal. Der Alphakanal blieb unverändert.

Jedes Bild des neuen Stands entspricht mindestens einer der beiden alten Aufnahmen desselben Bildzeitpunkts. Eine Wiederholung mit dem veröffentlichten Paket ergab beim Gehen sowie in der Reise- und Plattenausrüstung 192 von 192 identischen WebGPU-Bildern gegenüber dem ersten Durchlauf des neuen Stands.

Die protokollierten Uniform-Daten und Parameter der Zeichenaufrufe stimmen Bild für Bild überein. Bei den 1.423 erzeugten WGSL-Modulen stimmen die Quelltexte und ihre Häufigkeiten nach Vereinheitlichung der automatisch vergebenen `NodeBuffer_`-Nummern überein. Die Erstellungsreihenfolge blieb beim Vergleich unberücksichtigt. Für einen Shader aus der ersten Bestiariumsaufnahme lag nur der SHA-256-Wert vor. Durch Ersetzen der automatisch vergebenen Puffernummer im Kontrolllauf ließ sich der Quelltext mit genau dieser Prüfsumme rekonstruieren.

### Galerie und Beispiele

In der [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) steuert der Bildlauf die Gangart bei [Crown of Dawn](https://frankhildebrandt.github.io/slop3.js/#scene-sunstag), den Ruderschlag bei [Jade Passage](https://frankhildebrandt.github.io/slop3.js/#scene-skiff) und den Drehwinkel bei [Star Lantern](https://frankhildebrandt.github.io/slop3.js/#scene-filigree). Die [Werkstatt](werkstatt.md#zuschnitt-und-bewegung-ausprobieren) beschreibt die Bedienung. Alle 29 Regler der zehn neuen Einzelbeispiele änderten die jeweilige Vorschau.

Auf der Apple-GPU liefen in Chromium alle 45 Szenen mit WebGPU und WebGL 2. Geprüft wurden auch Scrollen, Pause, reduzierte Bewegung, Geräteverlust und Ersatzbilder. Bei den drei neuen Szenen ergaben fünf Bildformate mit je sechs Einstellungen 90 Bildpaare. Von 137.520.558 verglichenen RGB-Kanälen wichen 4.393 ab. Bei 70 davon lag der Abstand über acht von 255 Stufen. Der größte Einzelunterschied lag bei 200 Stufen an der Sternlaterne.

Die 199 eingebetteten Beispiele wurden mit Quelltext und Bedienelementen geprüft, die Grafikbeispiele auch auf das Verhalten ohne WebGPU. Nach der [Veröffentlichung](https://github.com/frankhildebrandt/slop3.js/actions/runs/49366495282) stimmten alle 1.396 Dateien auf GitHub Pages mit dem lokalen Build überein.

Die Typprüfung und alle 2.354 Browsercraft-Tests in 512 Dateien liefen erfolgreich. Die Prüfung von slop3.js umfasst 847 Tests in 83 Dateien, den Paket-Build und den Bau der 204 Seiten. Web-, Desktop- und Server-Build von Browsercraft liefen sowohl lokal als auch in der Neuinstallation durch.

## Figuren und Stoff in slop3.js

Am 14. Dezember 2026 hat [slop3.js 0.22.0](https://github.com/frankhildebrandt/slop3.js/commit/2859b412b7a80c949a6dbaf98c23954caa422aad) zehn Verfahren für Figurengitter, Materialoberflächen und Bewegung aus Browsercraft übernommen. [Der Renderer](ARCHITECTURE.md#slop3js) nutzt jetzt 177 der 189 öffentlichen Module direkt. Die Spielmodelle, Farbpaletten und Bewegungsparameter sind weiterhin Teil von Browsercraft.

### Einzelimporte für Figuren

Der [Größentest](https://github.com/frankhildebrandt/slop3.js/blob/2859b412b7a80c949a6dbaf98c23954caa422aad/tools/check-bundles.mjs) bündelt mit Vite jeweils die angegebenen Exporte für ES2022 und lässt die optionale Three.js-Abhängigkeit extern. Die Tabelle zeigt je Importpfad die Größe aller Exporte zusammen. Die vier CPU- und vier GLSL-Beispiele bestanden außerdem die Typ- und Laufzeitprüfung in einem leeren Projekt ohne Three.js und ohne Shadercompiler. Die beiden Three.js-Beispiele bestanden mit r183 die Typ- und Laufzeitprüfung einschließlich der Freigabe von Texturen und Materialien.

| Import ab `slop3.js/` | Minifiziert | gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `geometry/cavity` | 974 B | 547 B | [Relief der Sonnenscheibe](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/cavity/) |
| `geometry/sculpt` | 1.853 B | 948 B | [Facettenschliff](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/sculpt/) |
| `materials/finishes` | 4.849 B | 1.987 B | [Gewebe, Holz und fünf weitere Oberflächen](https://frankhildebrandt.github.io/slop3.js/snippets/materials/finishes/) |
| `animation/drape` | 964 B | 551 B | [Schwingender Stoff](https://frankhildebrandt.github.io/slop3.js/snippets/animation/drape/) |
| `three/detail-textures` | 664 B | 431 B | [Maserung und Normalenkarte](https://frankhildebrandt.github.io/slop3.js/snippets/three/detail-textures/) |
| `three/morph-targets` | 783 B | 482 B | [Faltvogel](https://frankhildebrandt.github.io/slop3.js/snippets/three/morph-targets/) |
| `webgl/color-remap` | 428 B | 251 B | [Fellfarbe](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/color-remap/) |
| `webgl/face-markings` | 1.170 B | 456 B | [Gesichtsbemalung](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/face-markings/) |
| `webgl/cavity-paint` | 324 B | 204 B | [Farben in den Federfalten](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/cavity-paint/) |
| `webgl/strand-sheen` | 708 B | 354 B | [Gerichteter Glanz](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/strand-sheen/) |

Ein einzelnes `clothFinish` benötigt mit seinen Abhängigkeiten 3.637 B minifiziert und 1.682 B mit gzip. Alle sieben Einzelimporte benötigen je 1.611 bis 1.682 B mit gzip. Eine Kontrollmessung ersetzte für jeden Einzelimport die sechs anderen Rezeptfunktionen durch Fehlerausgaben. Das jeweilige Bundle blieb bytegleich und lieferte die ursprünglichen Texturen. Die Ausgabe von `npx --no-install slop3 show materials/finishes` enthält die Bedingungen für den Einsatz und den Beispielcode. Für alle zehn Module stimmen der lokale CLI-Aufruf und die öffentliche JSON-Datei überein.

### Paket und Spielgröße

[Abhängigkeit](../package.json) und [Lockdatei](../package-lock.json) nennen denselben HTTPS-Commit. Ein frisches `npm install` und ein separates `npm ci` mit je leerem Cache lieferten dasselbe Git-Archiv. Die SHA-512-Prüfsumme entspricht der Lockdatei. Alle 682 Dateien aus `npm pack` stimmen in der Arbeitskopie und beiden frischen Installationen einzeln per SHA-256 überein.

Die folgenden Summen umfassen jeweils 17 separat komprimierte JavaScript-Dateien. Jedes neue GLSL-Fragment kommt genau einmal vor. Die Beispiele aus der Galerie und der Shadercompiler bleiben außerhalb der Spiel-Builds.

| Build | Vorher | Nachher | gzip vorher | gzip nachher | Änderung gzip |
| --- | ---: | ---: | ---: | ---: | ---: |
| Web | 13.653.334 B | 13.656.359 B | 4.142.164 B | 4.144.436 B | +2.272 B |
| Desktop | 13.653.330 B | 13.656.355 B | 4.142.162 B | 4.144.429 B | +2.267 B |

Beide frischen Client-Builds stimmen jeweils in 132 von 135 Dateien direkt mit der Arbeitskopie überein. Die übrigen drei Dateien sowie die Verweise in `index.html` und `client-release.json` stimmen nach Ersetzung der zufälligen Build-ID und der davon abhängigen Dateinamen überein. Der Server-Build ist bytegleich. Die Build-ID erklärt auch geringe Schwankungen der komprimierten Größe bei Wiederholungen.

### Geometrie, Texturen und Bewegung

Für 96 Figurenausstattungen vor und nach der Auslagerung waren 8.482 geprüfte Attributpuffer von 1.682 Meshes mit 6.665.715 Eckpunkten gleich. Die sieben Paare aus Farb- und Normalenkarte, ihre Materialparameter, sechs Referenzgitter für Gesichtsverformungen und 3.456 Messungen der 36 Mäntel stimmen ebenfalls überein. Die [Integrationstests](../tests/character-surfaces.test.ts) prüfen die Zuordnung der Vertiefungen, die Gesichtsbemalung und die Materialdaten.

Der Standort der [Schnee-Einhorn-Szene](../scenes/einhoerner.ts) lag schon vor der Auslagerung außerhalb der geprüften Weide. Der Bildvergleich verwendet auf beiden Seiten den Standort `[-36.5, 33, -41.5]` aus dem [Habitat-Test](../tests/unicorn-habitats.test.ts) und dieselbe Kamera. Für alle vier untersuchten Einhornvarianten prüft die Messung freie Sicht.

### Bildvergleich in WebKit

WebKit zeichnete auf derselben Apple-GPU je Grafikpfad 24 Folgen mit insgesamt 42 Profilen bei 1.920 × 1.080 Pixeln. Zu sehen waren unter anderem die bisherigen und neuen Figuren beim Gehen und Laufen, Gesichtsmuster, Frisuren, Ausrüstung, Hände und Einhörner. Der Test wartete auf die Figuren und Hände, verwendete feste Kameras und Szenenzeiten, hielt die Taktung für Spiegelungen konstant und legte die Zufallsfolge für die WebGL-Umgebungsverdeckung fest.

| Vergleich | Bilder | Bytegleich | Abweichende Bilder | Abweichende Pixel | Größte Kanaldifferenz |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2, alter gegen neuen Stand | 1.408 | 1.408 | 0 | 0 | 0 |
| WebGPU, Kontrolllauf des alten Stands gegen neuen Stand | 1.408 | 1.405 | 3 | 73 | 8 |

Die WebGPU-Differenzen verteilen sich auf zwei Laufbilder mit je vier Pixeln und ein Gehbild mit 65 Pixeln. Die größte Abweichung betrifft einen Farbkanal auf der Skala von 0 bis 255. Der Alphakanal blieb gleich. Beide Versionen nutzen hier den nativen Geländepfad.

Auch gegenüber der ersten Aufnahme von 0.21.0 wichen drei Prüfsummen des neuen Stands ab. Beim zweiten Lauf von 0.21.0 selbst wichen zwei von der ersten Aufnahme ab. Für ein Bild der Reiseausrüstung aus der ersten Aufnahme lag nur die Prüfsumme vor. Die Pixelzahlen in der Tabelle beziehen sich deshalb auf den vollständig auswertbaren Vergleich mit dem zweiten Lauf. Die Prüfungen belegen keine durchgängige Pixelgleichheit unter WebGPU.

In einer gesonderten WebGPU-Messung mit Synchronisation nach jedem Bild stimmten alle 328 verschiedenen Shadertexte, die Parameter der 41.070 Zeichenaufrufe und die 28.786 Uniform-Schreibvorgänge über 544 Bilder überein. Die erste Aufnahme ergab zehn abweichende Bildprüfsummen für das veröffentlichte Paket und zwei bei Wiederholung des alten Stands. Bei der gezielten Wiederholung mit vollständigen RGBA-Puffern stimmten alle zehn betroffenen Bildpositionen der beiden Versionen pixelgenau überein. Die ursprünglichen Abweichungen ließen sich dabei nicht reproduzieren.

### Galerie und Paketprüfung

Die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) kombiniert 145 Module in 42 Szenen. Die WebGPU-Fassung von [Foxfire](https://frankhildebrandt.github.io/slop3.js/#scene-emberfox) und [Sapphire fan](https://frankhildebrandt.github.io/slop3.js/#scene-peacock) entsteht aus GLSL. Beim [Sonnenbanner](https://frankhildebrandt.github.io/slop3.js/#scene-standard) übersetzt der Website-Build die WGSL-Komposition nach GLSL. Die Spiel-Builds brauchen diese Übersetzung nicht.

Im Chromium-Test auf der Apple-GPU reagierten alle 40 Eingabefelder der zehn neuen Beispiele bei pausierter Animation. Für jede neue Galerieszene wurden die Ausgangsansicht, alle vier Regler einzeln und ein weiterer Animationsschritt bei fünf Bildgrößen auf beiden APIs verglichen. Von 137.520.558 RGB-Kanalwerten der 90 Bildpaare unterschieden sich 3.050. Drei wichen um mehr als acht Stufen ab, der größte Unterschied betrug 14 von 255.

- Browsercraft bestand `npm run typecheck`, die vollständige Vitest-Suite mit **2.353 Tests in 512 Dateien**, `npm run build` und `npm run build:desktop` inklusive Server.
- `npm run check` im Framework bestand mit **798 Tests in 72 Dateien** und den Größenprüfungen. Die frische Installation und die lokale Arbeitskopie lieferten dasselbe Paket. Hinzu kamen der Demobuild, die Erzeugung der Vorschaubilder und die Prüfung aller 194 Seiten.
- Der Chromium-Test prüfte 38 numerische WebGPU- und 297 WebGL-2-Fälle, alle 189 Codebeispiele, die Bedienung, reduzierte Bewegung, Geräteverlust und den Ersatzpfad ohne WebGPU. Die 1.308 Dateien der [veröffentlichten Website](https://github.com/frankhildebrandt/slop3.js/actions/runs/49335453729) stimmten nach der Bereitstellung per SHA-256 mit dem lokalen Build überein.

## Wolken und WebGL in slop3.js

Am 14. Dezember 2026 übernahm [slop3.js 0.21.0](https://github.com/frankhildebrandt/slop3.js/commit/aeb3529beb5fc68279c0bf2072d599fd0d4d18c1) sieben WebGL-2-Module und drei Three.js-Helfer aus Browsercraft. Der Client importiert 167 der 179 öffentlichen Module direkt. Die [Zuordnung](ARCHITECTURE.md#slop3js) nennt die Aufrufer und die Aufgaben, die im Spiel bleiben.

### Einzelimporte für Wetter, Gelände und Nachbearbeitung

Jede Zeile zeigt einen eigenen minifizierten Vite-Build mit allen Exporten des Moduls. Three.js bleibt dabei eine externe Abhängigkeit. Wegen gemeinsam genutzter Funktionen lassen sich die Größen mehrerer Zeilen nicht einfach addieren.

| Modul | Minifiziert | gzip | Beispiel mit Code |
| --- | ---: | ---: | --- |
| `webgl/volumetric-clouds` | 5.962 B | 2.140 B | [Wolkenbank](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/volumetric-clouds/) |
| `webgl/sky-veils` | 5.568 B | 1.732 B | [Perlmutt am Himmel](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/sky-veils/) |
| `webgl/weather-particles` | 6.958 B | 2.180 B | [Schneefall](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/weather-particles/) |
| `webgl/ocean-grid` | 506 B | 281 B | [Dünung](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/ocean-grid/) |
| `webgl/emissive-tiles` | 826 B | 360 B | [Fließende Glut](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/emissive-tiles/) |
| `webgl/terrain-blend` | 920 B | 410 B | [Felsübergang](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/terrain-blend/) |
| `webgl/light-volume` | 791 B | 394 B | [Laternenlicht](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/light-volume/) |
| `three/shader-feature` | 813 B | 459 B | [Schaltbare Streifen](https://frankhildebrandt.github.io/slop3.js/snippets/three/shader-feature/) |
| `three/screen-pass` | 729 B | 470 B | [Farbsäume](https://frankhildebrandt.github.io/slop3.js/snippets/three/screen-pass/) |
| `three/temporal-value` | 2.171 B | 997 B | [Belichtungsmesser](https://frankhildebrandt.github.io/slop3.js/snippets/three/temporal-value/) |

Der lokale Befehl `npx --no-install slop3 show webgl/volumetric-clouds` gibt Voraussetzungen, Exporte und Beispielcode aus. Die zehn installierten Rezepte und Beispiele stimmen mit dem jeweiligen JSON-Dokument der Website überein. In einem leeren Projekt bestanden alle sieben GLSL-Beispiele die strenge TypeScript-Prüfung und ließen sich ohne Three.js und ohne `naga-wasm` laden. Die drei Adapter verwenden Three.js als optionale Abhängigkeit des Pakets.

### Installation und Größe des Spiels

[package.json](../package.json) und [Lockdatei](../package-lock.json) verweisen per HTTPS auf denselben Git-Commit. Ein frisches `npm install` und ein unabhängiges `npm ci` mit jeweils leerem Cache lieferten dasselbe Git-Archiv. Die SHA-512-Prüfsumme entspricht der Lockdatei. Alle 650 entpackten Dateien stimmen in beiden Installationen und im Arbeitsverzeichnis mit dem lokalen Release-Paket überein.

Der Vergleich summiert die 17 JavaScript-Dateien der jeweiligen Auslieferung. Jede Datei wurde separat mit gzip komprimiert. In beiden Builds kommt jeder der 22 neuen GLSL-Quelltexte genau einmal vor. Galerieszenen und Shadercompiler bleiben außerhalb des Spiels.

| Build | Vorher | Nachher | gzip vorher | gzip nachher | Änderung gzip |
| --- | ---: | ---: | ---: | ---: | ---: |
| Web | 13.646.572 B | 13.653.334 B | 4.139.276 B | 4.142.164 B | +2.888 B |
| Desktop | 13.646.568 B | 13.653.330 B | 4.139.277 B | 4.142.162 B | +2.885 B |

Der Build aus der frischen Installation lieferte für Web und Desktop jeweils 132 der 135 im Manifest genannten Dateien bytegleich. Die anderen drei JavaScript-Dateien sowie die Verweise in `index.html` und `client-release.json` unterscheiden sich ausschließlich durch die [zufällige Build-ID](../tools/client-build.ts) und die davon abhängigen Dateinamen. Die Serverdatei ist bytegleich. Die Größen in der Tabelle sind die Messwerte der jeweiligen lokalen Builds.

### Vergleich der Spielbilder

WebKit zeichnete auf derselben Apple-GPU mit WebGL 2 und WebGPU. Die Prüfszenen verwenden feste Kameras, Zeiten und Wetterlagen. Der Test setzt die Zufallsfolge für die Umgebungsverdeckung, bindet den Fackeltakt an die Szenenuhr, wartet auf die Himmelslichtmessung und hält die Kostenannahme für Spiegelungen konstant. Diese Eingriffe betreffen nur den Prüflauf. Die Bildausgabe misst 1.920 × 1.080 Pixel, in den reduzierten Profilen 1.190 × 669 Pixel.

Eine erste Referenzaufnahme mit 0.20.0 hielt die Prüfsummen fest. Anschließend haben wir beide Versionen mit denselben Einstellungen gerendert und zu den abweichenden Bildern die RGBA-Daten erfasst. Der Vergleich mit der ersten Referenz ergab 52 abweichende Bilder für 0.21.0 und 42 bei unverändertem Code für 0.20.0. Bei 19 der abweichenden Bilder ließ sich die exakte erste Aufnahme später nicht wiederherstellen. Die Tabelle vergleicht deshalb die vollständige zweite Aufnahme von 0.20.0 mit derselben Aufnahme von 0.21.0. Für alle Unterschiede liegen die Rohdaten mit passender SHA-256-Prüfsumme vor.

| Grafik-API | Folgen | Profile | Bilder | Bytegleich | Abweichend | Abweichende Pixel | Größte Kanaldifferenz |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 67 | 142 | 5.824 | 5.814 | 10 | 47 | 4 |
| WebGPU | 46 | 104 | 4.512 | 4.479 | 33 | 102 | 7 |
| Gesamt | 113 | 246 | 10.336 | 10.293 | 43 | 149 | 7 |

Die letzte Spalte zählt Stufen von 0 bis 255. Der Alphakanal blieb identisch. Die Zahl abweichender Pixel ist über alle Bilder summiert. Insgesamt sind 243 einzelne RGB-Kanalwerte verschieden.

Für sieben WebGL- und sechs WebGPU-Folgen gab es drei Durchgänge pro Version. Bei WebGL 2 schwankten 15 von 1.056 Bildpositionen im alten und 18 im neuen Stand. Für jede Position gab es mindestens eine bytegleiche Aufnahme auf beiden Seiten.

Bei WebGPU schwankten 36 von 768 Positionen im alten und 35 im neuen Stand. Für zwei Positionen fehlte in den ersten drei Durchgängen ein gemeinsames Bild. Beim Sandsturm unterschieden sich zwei Pixel, beim Monsun drei, jeweils um eine Farbstufe. Ein vierter Durchgang pro Version über alle 384 WebGPU-Sturmbilder lieferte auch für diese Positionen übereinstimmende Aufnahmen. Die Tabelle enthält weiterhin die ursprünglichen Messwerte.

Ein eigener Durchgang erfasste pro Grafik-API insgesamt 18 Bildfolgen, 47 Profile und 1.664 Frames. Die Aufrufe zum Zeichnen und die an den Shader übergebenen Uniform-Daten stimmen in allen 3.328 Frames überein. Das umfasst 120.460 Aufrufe zum Zeichnen und 361.309 Schreibzugriffe. 35 Bildprüfsummen wichen ab. Diese Stichprobe arbeitet mit einer Synchronisation pro Bild und zählt getrennt vom großen Vergleich. Ein weiterer Vergleich protokollierte die tatsächlich erzeugten WGSL-Programme von sechs Wetter- und Wasserszenen. Alle 190 Quellen, darunter 67 unterschiedliche Programme, stimmten bytegenau überein. In den 768 Frames blieben auch Spiegelungs- und Schattenpass, Anzahl der Zeichenaufrufe und Dreiecke gleich. Bei 21 Bildern wichen die Prüfsummen ab. Die Messungen prüfen die Ausgabe und die Ansteuerung der GPU. Aus ihnen lässt sich keine Bildrate ableiten.

### Nachbearbeitung und Galerie

[TemporalValue](https://github.com/frankhildebrandt/slop3.js/blob/aeb3529beb5fc68279c0bf2072d599fd0d4d18c1/src/three/temporal-value.ts) glättet die Messwerte für Belichtung und Fokus. Ein GPU-Test prüfte zehn Werte gegen die berechnete Reaktion bei unterschiedlichen Geschwindigkeiten, ungültiger Messung, Pause, Zeitsprung und Neustart. Der erste gültige Wert nach einem Neustart gilt sofort. Das gilt auch bei einem Zeitsprung von mehr als einer halben Sekunde.

Die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) verbindet 137 Module in 39 Szenen. Für [Wind carp](https://frankhildebrandt.github.io/slop3.js/#scene-windfish), [Icebreaker](https://frankhildebrandt.github.io/slop3.js/#scene-icebreaker) und [Ember shrine](https://frankhildebrandt.github.io/slop3.js/#scene-pagoda) wurden Standbilder, Änderungen der vier Regler und Bewegung in fünf Bildgrößen verglichen. In 90 Bildpaaren wichen 488 von 202.744.674 RGB-Kanalwerten um genau eine Stufe ab. Alle übrigen Werte stimmten überein. WebKit prüfte alle 39 Szenen in zwei Bildgrößen mit 310 Regleränderungen pro Grafik-API. Die Referenzbilder der 36 bisherigen Szenen einschließlich der geänderten und zurückgesetzten Regler stimmen auf beiden Grafikpfaden mit 0.20.0 überein.

Die Seite bietet 179 eingebettete Codebeispiele. 135 Grafikbeispiele können zwischen WebGPU und WebGL 2 wechseln. Vier Beispiele verwenden direkt WebGL-Ressourcen und die drei neuen Three.js-Beispiele setzen den `WebGLRenderer` voraus. Diese sieben Vorschauen bleiben in beiden Modi bei WebGL 2. Die [Werkstatt](werkstatt.md#webgl-effekte-in-slop3js-prüfen) erklärt, wie sich die Effekte gezielt prüfen lassen.

### Automatische Prüfungen für 0.21.0

- Browsercraft bestand die Typprüfung, 2.349 Tests in 511 Dateien und die Builds für Web, Desktop und Server.
- slop3.js bestand 760 Tests in 66 Dateien und 267 Prüfungen der Importgrößen. Der Website-Build erzeugte 184 Seiten. Der Browsertest prüfte die 179 Beispiele, beide Grafikpfade, Geräteverlust, reduzierte Bewegung und mobile Darstellung.
- Die Shaderprüfung umfasste 69 eigenständige GLSL-Kombinationen, 283 numerische WebGL-2-Proben und 38 WebGPU-Proben sowie je 1.024 Wellenhöhen und verschobene Gitterpunkte.
- Nach dem [Pages-Build](https://github.com/frankhildebrandt/slop3.js/actions/runs/49300957793) stimmten alle 1.232 geprüften öffentlichen Dateien bytegenau mit dem lokalen Build überein.

## Gelände, Materialien und Glühwürmchen in slop3.js

Am 14. Dezember 2026 übernahm [slop3.js 0.20.0](https://github.com/frankhildebrandt/slop3.js/commit/28be5f552d7f2c8ce80b6c77047d86d4cca55cce) zehn weitere WebGL-2-Module aus Browsercraft. Das Spiel importiert 157 der 169 öffentlichen Module direkt. Die [Zuordnung](ARCHITECTURE.md#slop3js) nennt für jeden Baustein die aufrufende Stelle. Den Code und die Voraussetzungen liefert zum Beispiel `npx --no-install slop3 show webgl/terrain-shadows` auch offline.

### Größe der einzelnen Importe

Jede Zeile zeigt einen eigenen minifizierten Vite-Build mit allen Exporten des Moduls. Mehrere Module teilen sich Funktionen, etwa die Abfrage der Höhenkarte oder die Lichtimpulse der Glühwürmchen. Die Größen sind deshalb nicht additiv.

| Import unter `slop3.js/` | Minifiziert | Gzip | Code mit Vorschau |
| --- | ---: | ---: | --- |
| `webgl/heightfield` | 776 B | 332 B | [Höhenkarte und Normalen](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/heightfield/) |
| `webgl/terrain-shadows` | 1.613 B | 664 B | [Geländeschatten](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/terrain-shadows/) |
| `webgl/ground-snow` | 1.831 B | 776 B | [Schneedecke](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/ground-snow/) |
| `webgl/atlas-tiles` | 1.014 B | 491 B | [Kachelwiederholung](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/atlas-tiles/) |
| `webgl/tangent-normal` | 759 B | 356 B | [Normalen im Tangentenraum](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/tangent-normal/) |
| `webgl/parallax` | 1.936 B | 766 B | [Relief](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/parallax/) |
| `webgl/surface-detail` | 2.890 B | 1.239 B | [HiRes-Details](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/surface-detail/) |
| `webgl/ground-mist` | 1.329 B | 605 B | [Bodennebel](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/ground-mist/) |
| `webgl/firefly-motion` | 1.586 B | 705 B | [Flugbahn](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/firefly-motion/) |
| `webgl/firefly-light` | 2.457 B | 881 B | [Licht der Schwärme](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/firefly-light/) |

In beiden Spiel-Builds kommt jeder der 17 verwendeten GLSL-Texte genau einmal vor, ebenso die für den Atlas erzeugte Detailfunktion. Die ungenutzte Funktion `s3HeightNormal` fehlt in beiden Builds. Browsercraft nutzt `s3HeightSlope` und wendet die Kameramatrix selbst an. Weder die Galerieszenen noch der Shadercompiler gelangen in die Ausgabe.

### Installation und Spiel-Builds

Der HTTPS-Pin in [package.json](../package.json) und [package-lock.json](../package-lock.json) ließ sich mit `npm ci` aus einem leeren Cache installieren. Die SHA-512-Prüfsumme des Git-Archivs stimmte mit dem Lockfile überein. Alle 618 entpackten Dateien stimmten in fünf Installationen mit dem lokal gebauten Paket überein. In einem leeren Testprojekt lieferten alle 169 CLI-Rezepte den passenden Quellcode. Alle 155 Module außerhalb der Three.js-Adapter ließen sich ohne Three.js, WebGPU-Gerät oder Naga importieren.

Die Typprüfung, 182 gezielt ausgewählte Tests in 41 Dateien, `npm run build` und `npm run build:desktop` einschließlich Server-Build bestanden mit Node 24. Der vollständige Lauf mit `npm test -- --maxWorkers=5 --testTimeout=60000 --hookTimeout=60000` bestand mit 2.346 Tests in 510 Dateien. Der erste Lauf mit Standardparallelität hatte unter gleichzeitiger Grafiklast Zeitüberschreitungen. Für den Soundtrack-Test benötigte der lokale HTTP-Server außerdem Zugriff auf die Loopback-Adresse. Die Testkonfiguration im Projekt blieb unverändert.

Beide Client-Builds enthalten weiterhin 17 JavaScript-Dateien. Die Größen sind Summen über diese Dateien, jede für sich komprimiert.

| Ausgabe | Vorher | Mit 0.20.0 | Änderung |
| --- | ---: | ---: | ---: |
| Web, minifiziert | 13.641.513 B | 13.646.572 B | +5.059 B |
| Web, Gzip | 4.137.514 B | 4.139.276 B | +1.762 B |
| Desktop, minifiziert | 13.641.509 B | 13.646.568 B | +5.059 B |
| Desktop, Gzip | 4.137.513 B | 4.139.277 B | +1.764 B |

### Bildvergleich im Spiel

WebKit auf einer Apple-GPU zeichnete dieselben Kamerafahrten vor und nach der Umstellung von slop3.js 0.18.0 auf 0.20.0. Für jede Grafik-API verglich der Test die SHA-256-Prüfsummen der RGBA-Daten mit der eigenen Referenz. Von 8.928 Bildpaaren in 101 Sequenzen und 202 Profilvarianten hatten 8.736 eine Auflösung von 1.920 × 1.080 und 192 eine Auflösung von 1.190 × 669 Pixeln.

Für die Aufnahmen verwendete der Test die Simulationszeit der [Messfahrt](../tools/bench/measure.ts) auch für die Fackel. Er fixierte den Zufallswert für die Umgebungsverdeckung und die Kostenannahme für die Spiegelungen. Bei aktiver WebGL-Umgebungsbeleuchtung wartete er vor dem nächsten Bild auf das Auslesen der Lichtsonde. Diese Vorgaben galten nur für den Bildvergleich. Die Messung erlaubt keinen Rückschluss auf die Bildrate.

| Grafikpfad | Bildpaare | Bytegleich | Abweichende Pixel | Größte Differenz pro Farbkanal |
| --- | ---: | ---: | ---: | ---: |
| WebGL 2 | 5.120 | 5.118 | 16 | 1 von 255 |
| WebGPU | 3.808 | 3.805 | 4 | 1 von 255 |
| Gesamt | 8.928 | 8.923 | 20 | 1 von 255 |

Die fünf Abweichungen im Hauptlauf lagen an der Küste oder auf dem Meer. Für die betroffenen vier Sequenzen wiederholte der Test alle 480 Bilder je zweimal mit beiden Versionen. Innerhalb der alten Version schwankten fünf Bilder, innerhalb der neuen acht. Für jedes der 480 Bilder gab es mindestens eine bytegleiche Aufnahme auf beiden Ständen. Die Tabelle zählt ausschließlich den Hauptlauf.

In den 40 Profilvarianten zu Schneefall, Geländekanten, Relief, Glühwürmchen, Bodennebel und Inselflug waren alle 1.376 Bildpaare bytegleich. Ein zweiter Lauf mit Synchronisation nach jedem Bild bestätigte hier auch die Argumente von 84.490 Zeichenbefehlen und die Werte von 203.400 Uniform-Übertragungen. Bei den WebGPU-Messflügen mit nativem Gelände und mit Vertex Pulling stimmten zusätzlich alle 960 Bildpaare aus je fünf Grafikprofilen überein.

Über alle 51 Profilvarianten des zweiten Laufs hinweg stimmten die Argumente aller 111.712 erfassten Zeichenbefehle überein. An der Küste entfielen 98 Übertragungen von `fireflyOrigin` an das Partikelmaterial. In der Beleuchtung tauschten `fireflyOrigin` und `fireflyClock` 99-mal die Reihenfolge. Die übrigen Uniform-Übertragungen und alle weiterverwendeten Werte blieben gleich. In diesem Lauf unterschieden sich acht von 2.032 Bildpaaren bei Wasser und Küste.

### Beide Grafikpfade der Galerie

[Alpenglow](https://frankhildebrandt.github.io/slop3.js/#scene-ridge), [True north](https://frankhildebrandt.github.io/slop3.js/#scene-compass) und [Night bloom](https://frankhildebrandt.github.io/slop3.js/#scene-lotus) koppeln Schneedecke, Gravur und Flugbahn an den Bildlauf. Alle 36 Szenen bieten WebGPU und WebGL 2. Die [Werkstatt](werkstatt.md#webgl-effekte-in-slop3js-prüfen) beschreibt den Vergleich im Standbild. Das Framework liefert für die zehn neuen Importe GLSL. Der Galerie-Build erzeugt die vollständigen WGSL-Pässe für die drei Szenen.

Chromium zeichnete je Szene das Startbild, vier Regleränderungen und einen Animationsschritt mit identischen Eingaben auf beiden APIs. Die fünf Formate waren 896 × 504, 1.280 × 720, 390 × 660, 1.600 × 900 und 1.067 × 641 Pixel. In 90 Bildpaaren unterschieden sich 4.960 von 202.744.674 RGB-Kanalwerten. Der mittlere absolute Abstand lag bei 0,000025 von 255 Stufen, das Maximum bei drei. WebKit prüfte alle 36 Szenen im Hoch- und Querformat mit je 286 Regleränderungen pro API. Bei den 33 bisherigen Szenen stimmten alle Bildprüfsummen mit der vorigen Veröffentlichung überein.

Mit gesperrtem WebGL liefen alle 36 Szenen und 60 GLSL-Effektvorschauen auf WebGPU. Die 60 WGSL-Downloads entsprachen den erzeugten Pässen. Bei den 17 GLSL-Szenen lud jede Einzelvorschau nur das Shaderpaket für die gewählte API. Der Fallback forderte keinen WebGPU-Adapter an.

`npm run check`, `npm run build:demo`, `npm run check:site` und `npm run test:site` bestanden. Dazu gehörten 734 Tests in 63 Dateien, 242 Bundle-Prüfungen, 229 numerische GLSL-Prüfungen, die beiden Materialtests für ungültige Atlas-Koordinaten, alle 169 Beispiele sowie Geräte- und Kontextverlust. Der [Pages-Lauf](https://github.com/frankhildebrandt/slop3.js/actions/runs/49284726350) veröffentlichte 174 Seiten. Alle 1.162 veröffentlichten Dateien stimmten bytegenau mit dem lokalen Build überein.

## Alle 33 Szenen auf WebGPU und WebGL 2

Am 14. Dezember 2026 erhielten die 14 bisher auf WebGL 2 beschränkten Szenen und ihre 50 Effektbeispiele einen [WebGPU-Pfad](https://github.com/frankhildebrandt/slop3.js/commit/2b9c5cc07dee380ea4f40cf91ac7dbd85f36ac93). In **Performance** teilen alle 33 Szenen ein WebGPU-Gerät mit dem Hintergrund, dem Würfel und den sechs Modulgruppen. Bei Geräteverlust und im Modus **Fallback** zeichnen alle Szenen mit WebGL 2. Die [Moduswahl](werkstatt.md#grafikmodus-in-slop3js-wählen) gilt für die Website und die Galerie. Browsercraft bleibt bei slop3.js 0.18.0.

Der [Build](https://github.com/frankhildebrandt/slop3.js/blob/2b9c5cc07dee380ea4f40cf91ac7dbd85f36ac93/tools/build-shaders.mjs) erzeugt aus den 14 GLSL-Szenen 25 WGSL-Programme. Drei Szenen zeichnen direkt auf das Canvas. Elf verarbeiten ein Zwischenbild mit acht Bit pro Kanal. [Photon run](https://frankhildebrandt.github.io/slop3.js/#scene-rush) zeichnet zusätzlich eine Probe 1/60 Sekunde vor dem aktuellen Zeitpunkt. Beide Proben nutzen dieselbe Pipeline. Die [WebGPU-Wiedergabe](https://github.com/frankhildebrandt/slop3.js/blob/2b9c5cc07dee380ea4f40cf91ac7dbd85f36ac93/demo/gpu/effects/translated.ts) lädt die Programme pro Szene und gibt die großen Texturen außerhalb des sichtbaren Bereichs frei. Der Compiler bleibt im Build.

### Bildvergleich der 14 portierten Szenen

Chromium 160 auf Apple Metal zeichnete pro Szene das Ausgangsbild, vier einzelne Regleränderungen und einen Animationsschritt mit identischen Eingaben auf beiden APIs. Die Auflösungen betrugen 896 × 504, 1.280 × 720, 390 × 660, 1.600 × 900 und 1.067 × 641 Pixel. Alle Regler und Animationsschritte änderten das Bild auf beiden Pfaden.

Von 420 Bildpaaren waren 134 pixelgleich. Über 946.141.812 RGB-Kanalwerte betrug der mittlere absolute Abstand 0,000123 von 255 Stufen. 412 Kanalwerte wichen um mehr als acht Stufen ab. Das Maximum von 69 trat in [Sun vault](https://frankhildebrandt.github.io/slop3.js/#scene-vault) an einer Tiefenkante auf. Bei ungerader Bildhöhe unterschieden sich außerdem einzelne Regenringe in [Midnight tram](https://frankhildebrandt.github.io/slop3.js/#scene-metro). Bei 1.280 × 720 Pixeln betrug die größte Abweichung über alle 14 Szenen zwei Stufen. Die [Website-Tests](https://github.com/frankhildebrandt/slop3.js/blob/2b9c5cc07dee380ea4f40cf91ac7dbd85f36ac93/site/tools/test-landscapes.mjs) vergleichen künftig auch die verkleinerten Ausgangsbilder aller 33 Szenen.

WebKit zeichnete alle 33 Szenen auf beiden APIs mit 896 × 504 und 384 × 576 Pixeln. Pro API änderten alle 262 Reglereingaben die Bildprüfsumme. Nach dem Freigeben und erneuten Anlegen der Renderziele stimmten alle 66 Ausgangsbilder je API exakt überein. Alle 394 WebGL-Prüfsummen entsprachen dem bisherigen Stand. WebKit meldete für die WebGPU-Shader keine Warnungen oder Fehler.

### Vorschauen und Ausfalltests

Mit gesperrtem WebGL liefen alle 33 Szenen und 50 GLSL-Effektvorschauen auf WebGPU ohne WebGL-Anfrage. Die 50 Downloads stimmten mit den WGSL-Programmen des Builds überein. Zusammen mit den 68 bisherigen WebGPU-Beispielen bieten damit 118 Vorschauen eine [Moduswahl](werkstatt.md#grafikmodus-in-slop3js-wählen). Vier Beispiele behandeln direkt WebGL-Programme, Mehrfachabtastung, Meshes und Voxelabschnitte. Sie verwenden weiterhin WebGL 2. Ohne beide APIs zeigt die Website Standbilder mit der Kennzeichnung **Still**.

Im Netzwerktest lud jede der 14 Einzelvorschauen in jedem Modus nur das Shaderpaket ihrer Szene und der aktiven API. **Fallback** forderte keinen WebGPU-Adapter an. Der größte der 14 WGSL-Datensätze belegte mit gzip 16.495 B. Die pausierte Rennszene lieferte nach Geräteverlust, WebGL-Kontextverlust und Rückkehr zu WebGPU dieselben Bilddaten. Auch der direkte Wechsel in der Codevorschau erhielt Zeit und Reglerwerte.

Mit Node 24 und frisch installierten Abhängigkeiten bestanden `npm run check`, `npm run check:site` und `npm run test:site`. Die Prüfungen umfassten 712 Tests, 220 Bundles, alle 159 eingebetteten Beispiele und 132 zusätzliche Prüfungen ohne WebGPU. `npm run art:site` aktualisierte 26 Standbilder. Das gepackte Archiv enthielt 588 Dateien bei 282.114 B. In einem separaten Projekt ohne Three.js und Naga lieferten alle 159 CLI-Rezepte den Originalcode. Die 145 von Three.js unabhängigen Module ließen sich ohne Grafikgerät importieren.

Der [Pages-Lauf](https://github.com/frankhildebrandt/slop3.js/actions/runs/49265667318) veröffentlichte 164 generierte Seiten und die eigenständige Galerie. Die SHA-256-Prüfsummen aller 1.104 veröffentlichten Dateien stimmten mit dem lokalen Build überein.

## Performance und Fallback in slop3.js

[slop3.js 0.19.0](https://github.com/frankhildebrandt/slop3.js/commit/1a448c4e757dce6e3b3972f4cb4adb341f6d6c33) führte am 14. Dezember 2026 auf der [Website](https://frankhildebrandt.github.io/slop3.js/) die automatische Umschaltung ein. Die [Moduswahl](werkstatt.md#grafikmodus-in-slop3js-wählen) betrifft das Framework, die Galerie und die eingebetteten Beispiele. Browsercraft verwendet weiterhin [0.18.0](#kamera-und-licht-in-slop3js). An Client, Spielsimulation und Grafikeinstellungen hat sich bei diesem Schritt nichts geändert.

### Fünf einzeln importierbare Module

Die [Bundleprüfung](https://github.com/frankhildebrandt/slop3.js/blob/1a448c4e757dce6e3b3972f4cb4adb341f6d6c33/tools/check-bundles.mjs) erstellte 220 getrennte Bundles. Jede Zeile enthält alle für den Import benötigten Laufzeitmodule. Die Voxelvariante enthält beispielsweise bereits die Meshverwaltung. Der optionale Shader-Compiler ist in keinem der Browser-Bundles enthalten.

| Import ab `slop3.js/` | Minifiziert | Mit gzip | Beispiel |
| --- | ---: | ---: | --- |
| `render/backend` | 619 B | 327 B | [Renderer wechseln und Ressourcen freigeben](https://frankhildebrandt.github.io/slop3.js/snippets/render/backend/) |
| `webgl/program` | 1.887 B | 942 B | [Programme binden](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/program/) |
| `webgl/multisample` | 1.588 B | 722 B | [Mehrfachabtastung](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/multisample/) |
| `webgl/batches` | 3.773 B | 1.494 B | [Meshes bündeln](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/batches/) |
| `voxel/webgl-sections` | 7.876 B | 3.008 B | [Geländeabschnitte zeichnen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/webgl-sections/) |

`npm run check` bestand mit 712 Tests in 62 Dateien. Das gepackte Archiv umfasste 588 Dateien und 281.416 B. In einem separaten Projekt ohne Three.js oder Naga lieferten alle 159 Rezepte den passenden Beispielcode. Die 145 von Three.js unabhängigen Module ließen sich ohne Grafikgerät importieren. Ein TypeScript-Projekt nutzte alle fünf neuen Einstiegspunkte. Mit dem optionalen `naga-wasm` übersetzte der Befehl `slop3 glsl` einen eigenen WGSL-Shader in GLSL ES 3.00.

### Prüfung beider Grafikpfade

Der [Build](https://github.com/frankhildebrandt/slop3.js/blob/1a448c4e757dce6e3b3972f4cb4adb341f6d6c33/tools/build-glsl.mjs) erzeugte 53 GLSL-Programmpaare aus den gemeinsamen WGSL-Quellen. Bei den 19 zuvor auf WebGPU beschränkten Szenen teilen beide Renderer die Simulation, Kamerawerte, Regler und Abfolge der Zeichenbefehle. Die übrigen 14 Szenen verwendeten in diesem Stand ausschließlich WebGL 2. [Sie unterstützen inzwischen beide APIs](#alle-33-szenen-auf-webgpu-und-webgl-2).

Die 68 WebGPU-Beispiele haben eine interaktive WebGL-2-Vorschau. Spezielle Funktionen wie WebGPU-Renderpässe oder die Zähler für direkte Schreibvorgänge in die GPU-Warteschlange bleiben API-spezifisch. Die WebGL-Vorschau zeichnet die entsprechende Szene mit den dort verfügbaren Mitteln. Fehlen Gleitkomma-Farbpuffer, können bei der Umstellung auf RGBA8 helle Bereiche ausbrennen. Der [Lichttunnel](https://github.com/frankhildebrandt/slop3.js/blob/1a448c4e757dce6e3b3972f4cb4adb341f6d6c33/demo/gpu/effects/velocity.ts) speichert auf diesen Geräten die linearen RGB-Werte mit dem Faktor 1/8 und die Belichtung mit 1/2 in `RGB10_A2`. Dadurch funktionieren Hitzeflimmern und Belichtungsmessung weiterhin.

Auf Apple Metal prüfte Chromium 160 alle 159 eingebetteten Beispiele. Die Website-Tests durchliefen die 33 Szenen mit und ohne WebGPU. Sie prüften außerdem die gespeicherte Auswahl, verweigerten Speicherzugriff, den erneuten Start nach fehlendem Adapter, Geräteverlust im pausierten Zustand und einen WebGL-Kontextverlust direkt nach einer Eingabe. Bei erzwungenem Fallback gab es keine WebGPU-Adapteranfrage. Bei gesperrten Grafik-APIs blieben Standbilder und Code sichtbar. Acht Three.js-Beispiele reagierten auch ohne Gleitkomma-Farbpuffer und Multi-Draw auf Eingaben.

WebKit zeichnete mit WebGL 2 alle 33 Szenen bei 896 × 504 und 384 × 576 Pixeln. Alle 262 Regleränderungen führten zu einem anderen Bild. Nach Freigabe und Neuaufbau der Puffer stimmten alle 66 Ausgangsbilder exakt überein. Mit gesperrten HDR- und Multi-Draw-Erweiterungen bestand die gleiche Prüfung bei 920 × 540 und 320 × 448 Pixeln. Im Performance-Modus entsprachen die 394 Bildprüfsummen einschließlich Regleränderungen und Wiederaufbau exakt den Referenzdaten aus 0.18.0.

Bei 1.280 × 720 Pixeln verglich Chromium je 19 Ausgangsbilder und Animationsschritte sowie 75 Regleränderungen. In den 113 Bildpaaren lag der mittlere absolute Abstand bei 0,0024 von 255 Stufen je RGB-Kanal. 16 Bildpaare waren pixelgleich. In 0,00836 % der Kanalwerte überstieg die Differenz acht Stufen, das Maximum lag bei 203. Ohne Gleitkomma-Farbpuffer stieg der mittlere Abstand über die 113 Bildpaare auf 0,465 Stufen. Bei ausgeblendeter Moduswahl betrug die mittlere Abweichung im Kopfbereich auf dem Desktop 0,069 und im Mobilformat 0,158 Stufen.

### Bildzeiten der gemeinsamen Szenen

Auf dem Apple M5 Pro lagen die Mittelwerte im ausgelieferten Stand bei **1,077 ms mit WebGPU und 1,288 ms mit WebGL 2**. WebGPU benötigte im Mittel 16,4 % weniger Zeit pro Bild und war in 15 der 19 gemeinsamen Szenen schneller. WebGL 2 lag in [Totality](https://frankhildebrandt.github.io/slop3.js/#scene-solstice), [Glow meadow](https://frankhildebrandt.github.io/slop3.js/#scene-meadow), [Side B](https://frankhildebrandt.github.io/slop3.js/#scene-vinyl) und [Living atlas](https://frankhildebrandt.github.io/slop3.js/#scene-terraces) vorn.

Der Durchsatztest verwendete Chromium 160 ohne VSync mit 1.280 × 720 Pixeln und identischen Szenenparametern auf beiden Pfaden. Nach zwölf Aufwärmbildern liefen je sechs abwechselnde Blöcke mit 24 Bildern pro API. Sechs Durchläufe ergaben zusammen 16.416 Bilder je API. Nach jedem Bild folgte eine vollständige Kopie, nach jedem Block das Warten auf die GPU. Der Vergleich mittelt die 19 Szenenmediane aus je 36 Blöcken. Er misst den Durchsatz der Website-Szenen einschließlich Übergabe, Kopie und Synchronisation. Die Bildrate des Spiels und die reine GPU-Zeit lassen sich daraus nicht ableiten.

Die absoluten Zeiten schwankten zwischen Messblöcken erheblich. In einer vorangegangenen Messung lagen sie bei 0,742 und 0,872 ms je Bild. Um die Änderung für Geräte ohne HDR-Puffer zu isolieren, liefen die [erste Fassung](https://github.com/frankhildebrandt/slop3.js/commit/b0df8ea22d786bcfc658f0c48c81290cb6a9ca16) und die [Korrektur](https://github.com/frankhildebrandt/slop3.js/commit/1a448c4e757dce6e3b3972f4cb4adb341f6d6c33) im selben Browser abwechselnd mit voller Präzision. In 32 Paaren zu je 48 Bildern pro Stand betrug der Median der relativen Zeitänderungen im Lichttunnel +2,0 % für WebGPU und +0,4 % für WebGL 2. Die unveränderte Meeresszene lag bei +0,2 % und +1,1 %. Die Unterschiede in den einzelnen Messpaaren gingen in beide Richtungen. Der große Abstand zwischen den getrennten Messblöcken ließ sich im direkten Vergleich nicht reproduzieren.

Die neu erzeugten Vorschaubilder aus `npm run art:site` stimmten mit den eingecheckten Bildern überein. `npm run check:site` und `npm run test:site` liefen erfolgreich durch. Der [Pages-Lauf](https://github.com/frankhildebrandt/slop3.js/actions/runs/49249784234) veröffentlichte 164 generierte Seiten und die eigenständige Galerie. Die SHA-256-Werte aller 1.076 ausgelieferten Dateien entsprachen dem lokalen Build.

## Kamera und Licht in slop3.js

Seit dem 14. Dezember 2026 verwendet Browsercraft [slop3.js 0.18.0](https://github.com/frankhildebrandt/slop3.js/commit/e68a18dd0f4b22b3180e2b1c2d8439fd34b5e376). Der Client importiert [147 von 154 Modulen](ARCHITECTURE.md#slop3js) direkt, darunter alle 50 WebGL-2-Module. Die zehn geänderten Dateien unter [render/post](../src/render/post/) schrumpften von 933 auf 801 Zeilen. Die Spielwelt, der Lebenszyklus der Texturen und die Qualitätsstufen bleiben im Client.

### Größe der zehn Module

Die [Bundleprüfung](https://github.com/frankhildebrandt/slop3.js/blob/e68a18dd0f4b22b3180e2b1c2d8439fd34b5e376/tools/check-bundles.mjs) erzeugte 215 unabhängige Vite-Bundles. Die Tabelle zeigt jeweils alle öffentlichen Exporte eines einzelnen Moduls. Gemeinsame Quellen wie `viewDepthGlsl` sind deshalb in mehreren Zeilen enthalten.

| Import ab `slop3.js/` | Minifiziert | Mit gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `webgl/view-depth` | 875 B | 402 B | [Kameratiefe und Rückprojektion](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/view-depth/) |
| `webgl/motion-blur` | 547 B | 309 B | [Bewegungsunschärfe](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/motion-blur/) |
| `webgl/temporal-resolve` | 1.204 B | 572 B | [Zeitliche Kantenglättung](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/temporal-resolve/) |
| `webgl/autofocus` | 1.267 B | 559 B | [Autofokus](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/autofocus/) |
| `webgl/depth-of-field` | 2.357 B | 886 B | [Tiefenschärfe](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/depth-of-field/) |
| `webgl/auto-exposure` | 835 B | 417 B | [Automatische Belichtung](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/auto-exposure/) |
| `webgl/depth-normals` | 1.854 B | 670 B | [Oberflächennormalen](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/depth-normals/) |
| `webgl/contact-shadows` | 1.898 B | 840 B | [Kontaktschatten](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/contact-shadows/) |
| `webgl/indirect-light` | 2.282 B | 933 B | [Indirektes Licht](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/indirect-light/) |
| `webgl/volumetric-light` | 675 B | 351 B | [Volumetrisches Licht](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/volumetric-light/) |

Zwölf weitere Messungen prüfen einzelne Exporte dieser Module. Beispielsweise belegt `reprojectionGlsl` allein 169 B mit gzip, die Phasenfunktion `volumePhaseGlsl` 146 B. Zusätzlich wurde jeder der 23 benannten Importe im Spielprojekt einzeln gebündelt. Pro Bundle blieb genau eine GLSL-Quelle übrig, ohne externe Importe. Die [Anleitung](https://github.com/frankhildebrandt/slop3.js/blob/e68a18dd0f4b22b3180e2b1c2d8439fd34b5e376/AGENTS.md#compose-webgl-2-effects) erklärt die Reihenfolge und die Eingaben. `npx --no-install slop3 show webgl/volumetric-light` liefert nach der Installation das Rezept mit Beispiel auch offline.

### Paket und Spiel

Mit Node 24 bestanden die Typprüfung, 681 Tests in 55 Dateien, die Bundleprüfung und die Builds von Demos und Website. Alle 144 bisherigen Rezepte und Beispiele sowie die 386 Dateien unter `dist/` aus [Version 0.17.0](https://github.com/frankhildebrandt/slop3.js/commit/504f9ac3542f3be05c70654c78ff46270bf32ab3) blieben unverändert. Die 50 WebGL-Beispiele ließen sich ohne Three.js, DOM oder GPU typprüfen und importieren. Zum Ausführen der Shader ist WebGL 2 erforderlich.

Die beiden vom Git-Commit bezogenen Archive waren bytegleich und entsprachen dem SHA-512-Wert im Lockfile. Der Vergleich per SHA-256 bestätigte alle 568 entpackten Dateien des lokalen npm-Pakets in vier Installationen. Dazu gehörten das Spiel, eine Neuinstallation mit leerem Cache, ein isoliertes Projekt mit dem Paketarchiv und eine Installation vom öffentlichen HTTPS-Commit mit deaktiviertem SSH. Der Spielclient liefert die [MIT-Lizenz](../public/THIRD-PARTY-LICENSES.txt) in beiden Builds mit.

Browsercraft bestand `npm run typecheck`, 224 gezielte Tests in 43 Dateien und die vollständige Suite mit 2.341 Tests in 509 Dateien. Sechs neue Tests zeichnen die gebundenen Uniforms und Texturen mit einem simulierten Renderer auf. Sie prüfen [Rückprojektion und Größenwechsel](../tests/webgl-camera.test.ts), [Linsenparameter, Messwerte und Zeitsprünge](../tests/webgl-lens.test.ts) sowie [Schatten, Lichtpuffer und Freigabe der Schattenkarte](../tests/webgl-lighting.test.ts).

| JavaScript aus je 17 Dateien | 0.17.0 | 0.18.0 | Zuwachs |
| --- | ---: | ---: | ---: |
| Web, minifiziert | 13.637.982 B | 13.641.513 B | 3.531 B |
| Web, gzip | 4.144.185 B | 4.144.939 B | 754 B |
| Desktop, minifiziert | 13.637.978 B | 13.641.509 B | 3.531 B |
| Desktop, gzip | 4.144.186 B | 4.144.943 B | 757 B |

`npm run build` und `npm run build:desktop` erstellten beide Clients und das Server-Bundle der Spielsimulation. Die Auslieferungslisten umfassen je 135 Dateien. In jedem Client kommt jede der 18 verschiedenen GLSL-Quellen genau einmal vor. Die Galerie bleibt außerhalb der Spiel-Bundles. Die Größen enthalten Worker und dynamische Importe, einzeln komprimiert mit Node 26.15.0 und zlib 1.2.12. Vite meldete weiterhin Dateien über 500 kB. Die Prüfung umfasste weder ein natives App-Paket noch eine Messung der Bildrate.

### Interaktive Beispiele

Der [Pages-Build](https://github.com/frankhildebrandt/slop3.js/actions/runs/49229066666) erstellte 159 Seiten. Alle 976 ausgelieferten Dateien stimmten mit dem lokalen Build überein. Die 154 Einträge im [Agentenkatalog](https://frankhildebrandt.github.io/slop3.js/llms.txt), ihre Rezepte und Beispiele passten zum installierten Paket. Die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) verbindet 120 Module in 14 WebGL-2- und 19 WebGPU-Szenen. Die [Werkstatt](werkstatt.md#webgl-effekte-in-slop3js-prüfen) erklärt, wie sich die Werte von Hand und beim Scrollen prüfen lassen.

Die zwölf anfänglich geladenen JavaScript-Dateien wuchsen mit gzip von 22.077 B auf 22.501 B. Die Szenen werden bei Bedarf geladen. [Blue morpho](https://frankhildebrandt.github.io/slop3.js/#scene-morpho) benötigt bei einzelnem Aufruf 6.140 B, [Photon run](https://frankhildebrandt.github.io/slop3.js/#scene-rush) 6.952 B und [Sun vault](https://frankhildebrandt.github.io/slop3.js/#scene-vault) 7.589 B. Zusammen sind es 18.189 B mit gzip, wenn jeder gemeinsame Import nur einmal zählt. Die Angaben beziehen sich auf JavaScript ohne Vorschaubilder.

Chromium auf Apple Metal prüfte alle 154 eingebetteten Beispiele samt Quelltext und Bedienung, die Darstellung ohne WebGPU, reduzierte Bewegung, Bildlauf, Pausen und Geräteverlust. 52 GLSL-Quelllisten und 184 numerische WebGL-2-Proben bestanden in Chromium und WebKit. Für WebGPU liefen 46 Beispiele, 38 numerische Proben sowie Vergleiche von 1.024 Höhenwerten und 1.024 versetzten Wasserpunkten. In WebKit änderten alle 262 Reglerprüfungen in 66 Hoch- und Querformatansichten das Bild. Nach der Freigabe und dem erneuten Laden stimmten die Ausgangsbilder exakt überein. Die 60 Ansichten der 30 bisherigen Szenen blieben einschließlich der Bilder nach jeder Regleränderung unverändert.

### WebGPU-Hintergrund der Startseite

Der [Hintergrund](https://github.com/frankhildebrandt/slop3.js/blob/3f8f37dc25f1b962b3727d302ef02f80825898a7/site/src/showcase/backdrop.ts) kam nach der Modulfreigabe hinzu. Der [zweite Pages-Build](https://github.com/frankhildebrandt/slop3.js/actions/runs/49235610824) lieferte 978 Dateien aus. Alle SHA-256-Werte entsprachen dem lokalen Build. Der Spielclient verwendet weiterhin den oben angegebenen Commit mit den zehn Modulen.

Mit gzip stieg die Größe der zwölf direkt geladenen Skripte von 22.501 B auf 22.762 B. Nach erfolgreicher Geräteauswahl lädt der Hintergrund drei weitere Skripte mit zusammen 4.124 B. Das WebP-Standbild misst 67.934 B bei 1.600 × 760 Pixeln. Ohne WebGPU wurde das Skript für die Welle im Test nicht angefordert.

Auf Apple Metal belegte der Hintergrund gemeinsam mit dem Würfel ein WebGPU-Gerät. Chromium protokollierte pro Hintergrundbild einen Zeichenbefehl mit 72 Dreiecksstreifen und je 386 Eckpunkten. Bildlauf und Wiedergabe änderten die Wellenphase. Beim Pausieren und außerhalb des sichtbaren Bereichs blieb der Zähler stehen, beim Zurückscrollen lief er weiter. Ohne JavaScript, ohne WebGPU und nach Geräteverlust blieb das Standbild sichtbar. Fiel nur der Kontext des Hintergrunds aus, blieb der Würfel bedienbar.

Die Layoutprüfung umfasste neun Breiten von 320 bis 2.560 Pixeln ohne horizontalen Überlauf sowie je vier Wellenphasen bei 390, 780, 1.360 und 2.048 Pixeln Breite. Die lange Kante der Zeichenfläche ist auf 1.600 Pixel begrenzt.

### Bildvergleich vor und nach dem Wechsel

Eine Kopie des lokalen Arbeitsstands mit slop3.js 0.17.0 diente als Referenz. WebKit zeichnete pro Durchlauf 7.552 RGBA-Bilder mit 1.920 × 1.080 Pixeln auf der Apple-GPU. Davon entfielen 4.432 Bilder in 100 Profilen auf 55 WebGL-Fälle und 3.120 Bilder in 62 Profilen auf 34 WebGPU-Fälle. Die [Messung](../tools/bench/measure.ts) verglich jeweils den SHA-256-Wert des vollständigen Bilds. Die Testumgebung fixierte den Zufallsstartwert der WebGL-Umgebungsverdeckung, die Fackeluhr und die Kostenangabe für Spiegelungen. Vor dem nächsten Bild wartete sie bei WebGL-Umgebungslicht auf die Himmelsmessung.

Ein früher Entwurf veränderte in sechs Kamerafahrten und Lichtstudien 492 von 864 Bildern. Nach den ersten Korrekturen blieben im erweiterten Test mit Mauer und Messflug noch zehn Abweichungen in 416 Bildern. Die Rückprojektion verwendet nun die Matrix `previousViewProjection * cameraWorld`. Die Bewegungsunschärfe gibt neben der Verschiebung deren Länge in Einheiten der Bildhöhe zurück. Dadurch kann das Spiel dieselben Grenzen wie bisher anwenden. Die Tiefenschärfe liest die Linsenwerte über `S3_FOCUS_LENS` direkt aus den bisherigen Uniforms. Mit diesen Anpassungen stimmten in beiden Git-Läufen alle 1.280 Bilder aus diesen Tests mit der Referenz überein. Separat verglich Chromium mit dem Software-Renderer SwiftShader für die sechs Studien je acht Bilder aus 18 Profilen bei 512 × 288 Pixeln. Alle 144 Bildpaare waren identisch.

Die Tabelle zählt identische Bilder. Für beide Git-Läufe diente jeweils die erste Aufnahme von 0.17.0 als Referenz. Die erste und die letzte Zeile zeigen die Schwankungen innerhalb desselben Stands.

| Vergleich | WebGL 2 von 4.432 | WebGPU von 3.120 | Gesamt von 7.552 | Abweichungen |
| --- | ---: | ---: | ---: | ---: |
| 0.17.0 gegen sich selbst | 4.427 | 3.116 | 7.543 | 9 |
| 0.17.0 gegen ersten Git-Lauf | 4.429 | 3.116 | 7.545 | 7 |
| 0.17.0 gegen zweiten Git-Lauf | 4.429 | 3.116 | 7.545 | 7 |
| Beide Git-Läufe untereinander | 4.428 | 3.115 | 7.543 | 9 |

Die Abweichungen betrafen Meer, Küste und Gewitter. Zusätzliche Kontrollaufnahmen verändern die Trefferzahlen nicht.

In vier separaten Läufen mit je 2.800 Bildern in 46 Profilen stimmten sämtliche erfassten Uniform-Werte, Zeichenaufrufe und Bild-Hashes überein. Jeder Lauf umfasste 626.377 Schreibvorgänge und 219.822 Zeichenaufrufe. Bei einer weiteren WebGPU-Prüfung stimmten die Reihenfolge und die Inhalte aller 1.201 Shader-Übermittlungen mit 250 unterschiedlichen WGSL-Quellen überein. Auch die Statistiken zu Spiegelungen, Schatten, Zeichenaufrufen und Dreiecken waren über 3.120 Bilder identisch. Bei zwei Bildern unterschieden sich die Hashes der Farbausgabe am Meer.

Für sechs Wasser- und Wetterszenen gab es zusätzlich vier Durchläufe mit je 656 Bildern. Auch hier waren die aufgezeichneten Uniforms und Zeichenargumente bei 102.086 Schreibvorgängen und 27.222 Zeichenaufrufen pro Durchlauf gleich. Die beiden Bildvergleiche zwischen 0.17.0 und 0.18.0 ergaben vier und sechs abweichende Bilder.

### Unterschiede auf Pixelebene

Zwei separate Messreihen verglichen die unkomprimierten Farbwerte der Wasser- und Wetterbilder. Innerhalb einer Reihe liefen alte und neue Version immer abwechselnd. Die Bildpaare aus diesen Reihen sind unabhängig von den vollständigen Durchläufen.

| Vergleich mit 0.17.0 | Laufpaare | Bildpaare | Abweichende Bilder | Abweichende Pixel insgesamt | Größte Kanaldifferenz |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lokaler Stand von 0.18.0 | 24 | 1.408 | 17 | 49 | 1 von 255 |
| Öffentlicher Git-Commit | 35 | 1.984 | 26 | 83 | 19 von 255 |

Beim Git-Vergleich wichen pro Bild höchstens 13 Pixel ab. In 24 der 26 betroffenen Bilder betrug der Unterschied höchstens eine Farbstufe pro Kanal. Bei einem Gewitterbild waren es bis zu zwei Stufen an fünf Pixeln. Der größte Unterschied trat im WebGPU-Seegang an vier Pixeln auf. Die Prüfsumme des vollständigen Bilds stimmt mit einer Aufnahme aus der vorigen Abnahme überein. Auch innerhalb derselben Version traten Unterschiede auf. In je 1.632 aufeinanderfolgenden Bildvergleichen waren 17 Bilder mit 0.17.0 und 24 Bilder mit 0.18.0 betroffen. Die Pixelmessungen beschreiben die beiden separaten Reihen. Aus den Hashes der vollständigen Durchläufe allein lässt sich die Größe einer Abweichung nicht ableiten.

## Wasser und Regen in slop3.js

Am 14. Dezember 2026 hat Browsercraft [slop3.js 0.17.0](https://github.com/frankhildebrandt/slop3.js/commit/504f9ac3542f3be05c70654c78ff46270bf32ab3) über den öffentlichen Git-Commit eingebunden. Der Client importiert [137 von 144 Modulen](ARCHITECTURE.md#slop3js) direkt, darunter alle 40 Module für WebGL 2. Der Umfang der sechs betroffenen Renderdateien sank von 941 auf 825 Zeilen. Der WebGPU-Pfad blieb unverändert.

### Zehn Importe für die Wasseroberfläche und nasse Materialien

Jede Zeile zeigt die Größe eines minifizierten Vite-Bundles mit allen öffentlichen Exporten des jeweiligen Moduls. Die Vorschau steht neben dem zugehörigen TypeScript-Beispiel. Alle 40 WebGL-Beispiele ließen sich in einem separaten Projekt ohne Three.js, DOM oder GPU typprüfen und importieren. Zum Zeichnen brauchen die Shader einen WebGL-2-Kontext.

| Import ab `slop3.js/` | Minifiziert | Mit gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `webgl/coast-depth` | 387 B | 250 B | [Küstentiefe](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/coast-depth/) |
| `webgl/shore-foam` | 840 B | 417 B | [Brandung und Wasserfälle](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/shore-foam/) |
| `webgl/water-absorption` | 802 B | 380 B | [Wasserfarbe und Deckkraft](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/water-absorption/) |
| `webgl/water-glint` | 655 B | 357 B | [Fresnel-Effekt und Sonnenreflexe](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/water-glint/) |
| `webgl/refraction-window` | 507 B | 271 B | [Snelliussches Fenster](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/refraction-window/) |
| `webgl/ocean-waves` | 1.089 B | 457 B | [Seegang](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/ocean-waves/) |
| `webgl/planar-reflection` | 474 B | 298 B | [Spiegelbild auf Wasser](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/planar-reflection/) |
| `webgl/wet-ground` | 1.959 B | 777 B | [Nasser Boden](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/wet-ground/) |
| `webgl/rain-impacts` | 2.510 B | 887 B | [Tropfeneinschläge](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/rain-impacts/) |
| `webgl/screen-reflections` | 1.829 B | 760 B | [Spiegelungen im Bildraum](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/screen-reflections/) |

Die [Bundleprüfung](https://github.com/frankhildebrandt/slop3.js/blob/504f9ac3542f3be05c70654c78ff46270bf32ab3/tools/check-bundles.mjs) misst zusätzlich zwölf Einzelimporte. Wer nur die Wellenphasen und die Höhe übernimmt, lädt mit `seaPhasesGlsl` 323 B statt 457 B mit gzip. Der Filter für die Wellenneigung entfällt dabei. `waterFresnelGlsl` allein belegt 156 B mit gzip. Die [Anleitung](https://github.com/frankhildebrandt/slop3.js/blob/504f9ac3542f3be05c70654c78ff46270bf32ab3/AGENTS.md#compose-webgl-2-effects) erläutert die Reihenfolge beim Zusammenfügen der Shader. `npx --no-install slop3 show webgl/ocean-waves` gibt nach der Installation auch offline das passende Rezept aus.

### Paket, Integration und Größe

Mit Node 24 bestanden die Typprüfung, 661 Tests in 55 Dateien, die Bundleprüfung und die Builds der Demos und der Website. Gegenüber [slop3.js 0.16.0](https://github.com/frankhildebrandt/slop3.js/commit/73b7d7c8d65511254cb411c0c5e22c33a5f214b3) blieben alle 134 bisherigen Rezepte unverändert. Ihre 134 Beispiele und die 366 bisherigen Dateien unter `dist/` waren bytegleich. npm überspringt bei Git-Abhängigkeiten die Integritätsprüfung. Deshalb wurden alle 538 Dateien im lokalen npm-Paket per SHA-256 mit vier Installationen verglichen. Die Installation im Spiel, eine Neuinstallation mit leerem npm-Cache, die Spielkopie für die Bildprüfung und das isolierte Beispielprojekt stimmten vollständig überein.

In Browsercraft bestanden `npm run typecheck`, 218 gezielte Tests in 40 Dateien und die vollständige Suite mit 2.335 Tests in 506 Dateien. Der [Wassertest](../tests/webgl-water.test.ts) prüft den gemeinsamen Tiefenwert für Himmel und Meer sowie die Verteilung der Shader auf Vertex- und Fragmentstufe. Der [Regentest](../tests/webgl-rain.test.ts) prüft beim Umschalten der Spiegelungen die gemeinsamen Funktionen, die Matrix und die Textur des vorherigen Bilds.

| JavaScript aus je 17 Dateien | 0.16.0 | 0.17.0 | Zuwachs |
| --- | ---: | ---: | ---: |
| Web, minifiziert | 13.635.331 B | 13.637.982 B | 2.651 B |
| Web, gzip | 4.143.612 B | 4.144.185 B | 573 B |
| Desktop, minifiziert | 13.635.327 B | 13.637.978 B | 2.651 B |
| Desktop, gzip | 4.143.606 B | 4.144.186 B | 580 B |

`npm run build` und `npm run build:desktop` erstellten die beiden Clients und das Server-Bundle der Spielsimulation. Die Auslieferungslisten enthalten je 135 Dateien. Beide Clients enthalten die 17 verschiedenen GLSL-Quelltexte aus den neuen Modulen jeweils genau einmal. Das schließt das gemeinsame Rauschen für Bodennässe und Regentropfen ein. Die Tabelle umfasst alle JavaScript-Dateien einschließlich Worker und nachgeladener Module, einzeln komprimiert unter Node 26.15.0 mit zlib 1.2.12. Vite meldete bei beiden Clients weiterhin Dateien über 500 kB. Es wurde kein App-Paket erstellt und keine Bildrate gemessen.

### Galerie und Shaderprüfungen

Der [Pages-Build](https://github.com/frankhildebrandt/slop3.js/actions/runs/49218603843) erzeugte 149 Seiten. Alle 922 ausgelieferten Dateien entsprachen bytegenau dem lokalen Build. Die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) verknüpft 110 Module in elf WebGL-2- und 19 WebGPU-Szenen. Beim Scrollen ändern sich die Tauchtiefe in [Manta passage](https://frankhildebrandt.github.io/slop3.js/#scene-mantas), die Entfernung zur Bahn in [Midnight tram](https://frankhildebrandt.github.io/slop3.js/#scene-metro) und der Wasserstand in [Jade atoll](https://frankhildebrandt.github.io/slop3.js/#scene-tides). Die [Werkstatt](werkstatt.md#webgl-effekte-in-slop3js-prüfen) beschreibt den Vergleich im Standbild.

Die zwölf statisch eingebundenen JavaScript-Dateien der Startseite wuchsen von 21.741 B auf 22.077 B mit gzip. Alle drei neuen Szenen werden dynamisch importiert. Wer sie ohne zuvor geladene Szenen öffnet, lädt zusammen weitere 16.114 B JavaScript mit gzip. Gemeinsam genutzte Dateien zählen dabei nur einmal. HTML, CSS, Bilder und Schriften sind in diesen Werten nicht enthalten.

Chromium prüfte die 144 eingebetteten Beispiele, Maus- und Tastatureingaben, Pausen, Scrollsteuerung, reduzierte Bewegung, Mobilansicht und die Darstellung bei fehlender Grafik-API. Chromium und WebKit kompilierten 42 eigenständige GLSL-Quelllisten und bestanden jeweils 141 numerische WebGL-Proben. In Chromium bestanden außerdem 38 numerische WebGPU-Proben. In WebKit veränderte jede der 238 Regleränderungen das Bild. Bei 920 × 540 und 320 × 448 Pixeln erschien in allen 60 Ansichten nach Freigabe und Neuaufbau wieder das Ausgangsbild.

### Bildvergleich mit 0.16.0

Die erste Referenz war eine Kopie des lokalen Browsercraft-Arbeitsstands unmittelbar vor der Auslagerung. WebKit zeichnete auf der Apple-GPU pro Lauf 6.688 RGBA-Bilder mit 1.920 × 1.080 Pixeln. Die Prüfung verglich die SHA-256-Werte der vollständigen Bilder. WebGL 2 umfasste 49 Fälle mit 82 Profilen und 3.568 Bildern. WebGPU umfasste 34 Fälle mit 62 Profilen und 3.120 Bildern. Für den [Bildvergleich](../tools/bench/measure.ts) fixierte die Testumgebung den Zufallsstartwert der WebGL-Umgebungsverdeckung, die Fackeluhr und die Kostenangabe für die adaptive Spiegelung. Bei WebGL-Umgebungslicht wartete sie vor dem nächsten Bild auf die ausstehende Himmelsmessung.

Im ersten Entwurf änderte sich bei zwei Tauchfahrten in Bild 31 an der Position (700, 522) jeweils ein Blauwert von 103 auf 104. Die [Spiegelung im Spiel](https://github.com/frankhildebrandt/browsercraft/blob/4c6a46295abeb5383050aa1ffc604047b346c0ad/src/render/screen-reflections.ts) verwendet jetzt über `S3_REFLECTION_MATRIX` direkt die vorhandene Uniform `reflectionReproject`. Nach dieser Änderung entsprachen beide Tauchprofile mit zusammen 128 Bildern wieder der ersten Referenz.

Die Tabelle zählt exakte Treffer gegen die erste Aufnahme mit 0.16.0. Weitere Kontrollaufnahmen ändern die Zähler nicht. Für die beiden Git-Läufe wurde der veröffentlichte Commit mit einer frischen Installation des Spiels geprüft.

| Stand | WebGL 2 von 3.568 | WebGPU von 3.120 | Gesamt von 6.688 |
| --- | ---: | ---: | ---: |
| Wiederholung mit 0.16.0 | 3.565 | 3.114 | 6.679 |
| Lokale Vorabfassung mit korrigierter Matrix | 3.565 | 3.116 | 6.681 |
| 0.17.0 aus Git | 3.567 | 3.115 | 6.682 |
| 0.17.0 aus Git, Wiederholung | 3.566 | 3.117 | 6.683 |

Für alle sechs Abweichungen im ersten Git-Lauf und vier der fünf Abweichungen im zweiten liegen pixelgleiche Aufnahmen mit 0.16.0 vor. Die Kontrollläufe verwendeten dieselbe Szene, dasselbe Grafikprofil und dieselbe Bildnummer. In der lokalen Vorabfassung gab es zwei weitere Bildvarianten an der Küste und auf See. Beide traten in den zwei Läufen mit der Git-Installation nicht erneut auf.

In der Wiederholung mit 0.17.0 trat für das Gewitter in Bild 23 eine neue Prüfsumme auf. In 20 weiteren Aufnahmen dieser Szene, zehn mit jeder Version, entsprach Bild 23 jedes Mal der ersten Referenz. Die vier Läufe mit Eingabeprotokoll zeigten jeweils dieselben 1.101 Zeichenbefehle und 7.697 Uniform-Schreibvorgänge. Für die einmalige Abweichung liegen nur Prüfsummen vor. Ihre Ursache und die Zahl der abweichenden Pixel sind offen.

Bei sieben ausgewählten Profilen und einer zusätzlichen Gewitterserie wurden abweichende Pixel aus den RGBA-Werten rekonstruiert. Die 36 Laufpaare umfassen 1.728 Bildpaare der ersten Auswahl und 384 weitere Bildpaare im Gewitter. Jedes direkte Paar vergleicht denselben Zeitpunkt in 0.16.0 und 0.17.0. Für die beiden Kontrollzeilen werden aufeinanderfolgende Aufnahmen derselben Version verglichen.

| Vergleich | Bildpaare | Davon verschieden | Abweichende Pixel insgesamt | Größte Kanalabweichung |
| --- | ---: | ---: | ---: | ---: |
| 0.16.0 gegen 0.17.0 | 2.112 | 17 | 48 | 1 von 255 |
| Wiederholungen in 0.16.0 | 1.632 | 19 | 56 | 1 von 255 |
| Wiederholungen in 0.17.0 | 1.632 | 9 | 34 | 1 von 255 |

Von den 48 abweichenden Pixeln entfielen 27 auf WebGL und 21 auf WebGPU. Kein direkt verglichenes Bildpaar enthielt mehr als zehn abweichende Pixel. Diese Messung gilt für die acht untersuchten Profile. Aus den Prüfsummen der vollständigen Läufe lässt sich die Pixelzahl nicht ableiten.

In einer getrennten Messung mit zwölf Fällen und 29 Profilen wurden je zwei Durchläufe beider Versionen verglichen. Die 1.648 Bilder je Lauf ergaben dieselben Argumente für 146.478 Zeichenbefehle und dieselben Werte bei 479.564 Uniform-Schreibvorgängen mit 45.172.548 B Prüfdaten. Die Messung erfasste WebGL-Uniforms und Schreibvorgänge in WebGPU-Uniform-Puffer. Die acht Profile für den Blick durch die Wasseroberfläche, die Tauchfahrt und den Regenfilm lieferten in allen vier Läufen dieselben 416 Bilder.

Für WebGPU stimmten in allen 34 Fällen die Reihenfolge und die Prüfsummen der 1.201 übergebenen WGSL-Quellen aus 250 verschiedenen Shadertexten überein. Auch die Zeichenstatistiken für alle 3.120 Bilder stimmten überein. In diesem separaten Lauf wichen vier Küstenbilder und ein Bild des nativen Geländeflugs von ihrem Gegenstück ab.

In einer zweiten Umgebung verglich die Chromium Headless Shell mit SwiftShader sieben WebGL-Fälle in 14 Profilen. Bei 512 × 288 Pixeln stimmten alle 152 Bilder zwischen 0.16.0 und 0.17.0 exakt überein. Dieser Softwaretest ergänzt die Messung auf der Apple-GPU.

## Sonne, Nebel und Feuer in slop3.js

Am 14. Dezember 2026 hat Browsercraft [slop3.js 0.16.0](https://github.com/frankhildebrandt/slop3.js/commit/73b7d7c8d65511254cb411c0c5e22c33a5f214b3) über den öffentlichen Git-Commit eingebunden. Der Client importiert [127 von 134 Modulen](ARCHITECTURE.md#slop3js) direkt, darunter alle 30 GLSL-Module. In den acht betroffenen Dateien unter `src/render/` sank der Umfang von 1.154 auf 996 Zeilen. Das Spiel steuert weiterhin die Sichtweite, die Unterwasseransicht, die Partikelquellen und die Reihenfolge der Renderpässe.

### Zehn neue Importe für WebGL 2

Die Größen gelten für jeweils ein Vite-Testbundle mit allen öffentlichen Exporten des angegebenen Moduls. Ein leeres Projekt konnte alle 30 WebGL-Beispiele aus dem gepackten Framework ohne Three.js, DOM oder GPU typprüfen und importieren.

| Import ab `slop3.js/` | Minifiziert | Mit gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `webgl/solar-disc` | 392 B | 246 B | [Sonnenscheibe](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/solar-disc/) |
| `webgl/solar-eclipse` | 595 B | 330 B | [Sonnenfinsternis](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/solar-eclipse/) |
| `webgl/lens-ghosts` | 1.289 B | 558 B | [Linsenreflexe](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/lens-ghosts/) |
| `webgl/anamorphic-streak` | 294 B | 208 B | [Lichtstreifen](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/anamorphic-streak/) |
| `webgl/aerial-perspective` | 1.292 B | 582 B | [Luftperspektive](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/aerial-perspective/) |
| `webgl/wind-grass` | 832 B | 396 B | [Gras im Wind](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/wind-grass/) |
| `webgl/light-shafts` | 713 B | 381 B | [Lichtstrahlen](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/light-shafts/) |
| `webgl/torch-flame` | 1.510 B | 626 B | [Fackelflamme](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/torch-flame/) |
| `webgl/fire-particles` | 3.071 B | 977 B | [Funken und Rauch](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/fire-particles/) |
| `webgl/heat-haze` | 915 B | 461 B | [Hitzeflimmern](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/heat-haze/) |

Die [Bundleprüfung](https://github.com/frankhildebrandt/slop3.js/blob/73b7d7c8d65511254cb411c0c5e22c33a5f214b3/tools/check-bundles.mjs) prüft bei fünf Modulen zusätzlich beide Exporte einzeln. Zum Beispiel zieht `fireColorGlsl` die Berechnung der Flugbahn nicht mit ins Bundle. Der Farbteil belegt 448 B mit gzip. Nur die Bewegung mit `fireParticleGlsl` belegt 661 B.

### Paket und Spiel

Unter Node 24 bestanden die Typprüfung, 641 Tests in 55 Dateien, die Größenprüfung und die Builds für die Demos und die Website. Alle 124 bisherigen Katalogeinträge, ihre Beispiele und die 346 bestehenden Dateien unter `dist/` blieben gegenüber 0.15.0 unverändert. Der Offline-Befehl `npx --no-install slop3 show webgl/solar-disc` gibt nach der Installation die Anleitung mit dem getesteten Beispiel aus.

npm überspringt bei der Git-Abhängigkeit die Integritätsprüfung. Deshalb wurden alle 508 Dateien der Installation im Spiel, einer Neuinstallation mit leerem npm-Cache, der Kopie für die Bildprüfung und des isolierten Beispielprojekts mit den Dateien im lokalen npm-Paket verglichen. Die SHA-256-Werte stimmen überein. Das Git-Paket baut seine JavaScript-Dateien im Schritt `prepare`.

In Browsercraft bestanden `npm run typecheck`, 141 gezielte Tests in 27 Dateien und die volle Suite mit 2.333 Tests in 504 Dateien. Die Tests für [Himmel und Wolken](../tests/webgl-effects.test.ts), [Gras, Nebel und Feuer](../tests/webgl-landscape.test.ts) sowie [Licht- und Hitzepässe](../tests/webgl-passes.test.ts) prüfen auch, wo die Shader eingebunden sind und welche Texturen und Uniforms sie verwenden.

| JavaScript aus je 17 Dateien | 0.15.0 | 0.16.0 | Zuwachs |
| --- | ---: | ---: | ---: |
| Web, minifiziert | 13.632.789 B | 13.635.331 B | 2.542 B |
| Web, gzip | 4.142.676 B | 4.143.612 B | 936 B |
| Desktop, minifiziert | 13.632.785 B | 13.635.327 B | 2.542 B |
| Desktop, gzip | 4.142.678 B | 4.143.606 B | 928 B |

Die Web-, Desktop- und Server-Builds liefen durch. In beiden Client-Builds enthält die Auslieferungsliste 135 Dateien. Die Summen beziehen alle JavaScript-Dateien einschließlich Worker und nachgeladener Module ein. Jede Datei wurde separat unter Node 26.15.0 mit zlib 1.2.12 komprimiert. Vite weist bei beiden Client-Builds weiter auf Ausgabedateien über 500 kB hin. Hier wurde keine Bildrate gemessen.

### Website und Shader

Der [Pages-Build](https://github.com/frankhildebrandt/slop3.js/actions/runs/49211126653) lieferte 139 Seiten aus. Alle 868 öffentlich abgerufenen Dateien waren bytegleich mit dem lokalen Build. Die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) umfasst acht WebGL-2- und 19 WebGPU-Szenen mit 100 verknüpften Modulen. [Ring shadow](https://frankhildebrandt.github.io/slop3.js/#scene-orbit), [Tulip valley](https://frankhildebrandt.github.io/slop3.js/#scene-windmill) und [River lights](https://frankhildebrandt.github.io/slop3.js/#scene-lanterns) reagieren auf die Scrollposition und bieten manuelle Regler.

Die zwölf statisch importierten JavaScript-Dateien der Startseite wachsen von 21.403 auf 21.741 B mit gzip. Die drei neuen Szenen werden dynamisch geladen. Wer sie alle öffnet, benötigt dafür weitere 14.594 B JavaScript mit gzip, wenn gemeinsame Dateien nur einmal gezählt werden und vorher noch keine andere Szene geladen wurde. Für diese Messung wurden die Importpfade der beiden veröffentlichten Builds ausgewertet. HTML, Stylesheets, Bilder und Schriftarten sind in diesen Summen nicht enthalten.

Chromium prüfte 134 eingebettete Beispiele, Tastatur und Maus, Scrollsteuerung, reduzierte Bewegung, Mobilansicht und den Ausfall der Grafik-API. In Chromium und WebKit kompilierten die 32 getrennten Shader-Quelllisten der 30 WebGL-Beispiele. Alle 100 numerischen GLSL-Proben bestanden. Die Messung liest die Gleitkommawerte vor der Umwandlung in 8-Bit-Farben aus. WebKit prüfte alle 27 Szenen bei 920 × 540 und 320 × 448 Pixeln. Die 214 Regleränderungen veränderten jeweils die Ausgabe. In allen 54 Ansichten erschien nach Freigabe und Neuaufbau wieder das ursprüngliche Bild.

### Bildvergleich mit 0.15.0

Pro Durchlauf wurden auf der Apple-GPU in WebKit 6.304 RGBA-Bilder mit 1.920 × 1.080 Pixeln einzeln per SHA-256 verglichen. WebGL 2 deckte 46 Fälle mit 74 Profilen und 3.184 Bildern ab. WebGPU deckte 34 Fälle mit 62 Profilen und 3.120 Bildern ab. Die Messungen liefen in getrennten Spielkopien. Als Referenz diente der lokale Browsercraft-Arbeitsstand unmittelbar vor dieser Änderung mit [slop3.js 0.15.0](https://github.com/frankhildebrandt/slop3.js/commit/331bea5ca88cb42f949edeae4cc2b9d6235bc010).

Für die [Bildmessung](../tools/bench/measure.ts) wurden nur in der Testumgebung der Zufallsstartwert der WebGL-Umgebungsverdeckung, die Uhr der Handfackel und der Zeitwert für die adaptive Spiegelung festgelegt. Bei WebGL-Umgebungslicht wartete die Aufnahme vor dem nächsten Bild auf das ausstehende Ergebnis der Lichtmessung.

In einem frühen Entwurf berechnete der allgemeine Shader auch die Entfernungstrübung und den Abbruch für Unterwasseransichten. Bei [Seegang](../scenes/seegang.ts) wichen zehn der 128 WebGL-Bilder reproduzierbar ab. Seit [Browsercraft](../src/render/aerial-fog.ts) diese beiden Schritte vor dem Aufruf von `s3AerialFog` übernimmt, ist diese Serie nicht mehr aufgetreten.

| Vergleich mit der ersten Referenz | Identisch | Abweichungen WebGL 2 | Abweichungen WebGPU |
| --- | ---: | ---: | ---: |
| Zweite Referenz mit 0.15.0 | 6.302 | 0 | 2 |
| Lokaler Paketbuild von 0.16.0 | 6.299 | 3 | 2 |
| Git-Installation von 0.16.0 | 6.299 | 1 | 4 |
| Wiederholung der Git-Installation | 6.303 | 0 | 1 |

In beiden Git-Läufen betrafen die Abweichungen nur [Küste](../scenes/lod-meer.ts) und [Seegang](../scenes/seegang.ts). Beim ersten Lauf entsprachen drei der fünf abweichenden Bilder einer Aufnahme aus den zusätzlichen Kontrollen mit 0.15.0. Die beiden WebGPU-Bilder 41 an der Küste und 15 bei Seegang mit Linsenwetter hatten in dieser Reihe keinen exakten Treffer im alten Stand. In der Wiederholung stimmten beide mit der ersten Referenz überein. Alle 3.184 WebGL-Bilder waren identisch. Das einzige abweichende WebGPU-Bild der Wiederholung, Bild 54 an der Küste, entsprach der zweiten Referenz.

In der lokalen Vorabfassung ließen sich Bild 47 der WebGL-Küste und Bild 7 des WebGL-Messflugs mit HiRes-Texturen in den Kontrollen nicht exakt reproduzieren. Beide Git-Läufe stimmten an diesen Stellen mit der ersten Referenz überein. Die Suche nach Varianten umfasste unter anderem zwölf zusätzliche Fahrten pro Küstenpfad, acht WebGL-Messflüge und zwölf WebGPU-Fahrten mit Seegang auf dem alten Stand. Die Prüfsummen der Hauptläufe belegen Gleichheit oder Ungleichheit. Sie enthalten keine Information über die Zahl der betroffenen Pixel.

Für die Größe der Abweichungen wurden in einer eigenen Messreihe Bilddaten gespeichert und paarweise verglichen. Die 18 Paare bestanden aus fünf WebGL-Küstenfahrten, vier WebGL-Messflügen und je drei Fahrten für WebGL-Seegang, WebGPU-Seegang und WebGPU-Küste. Von 1.152 Bildpaaren waren 1.140 identisch. In den zwölf übrigen unterschieden sich zusammen 33 Pixel, höchstens vier je Bild und höchstens zwei Stufen pro 8-Bit-Kanal. Diese Grenzen gelten nur für diese Messreihe.

In einem weiteren Test mit Synchronisation nach jedem Bild waren die erfassten Uniform-Updates und die Argumente der Zeichenaufrufe auf beiden Ständen jeweils zweimal exakt gleich. Jeder dieser vier Läufe umfasste 832 Bilder, 246.099 Uniform-Updates und 68.646 Zeichenaufrufe. Im separaten WebGPU-Test stimmten außerdem für alle 3.120 Bilder die Dreieckszahlen, die Anzahl der Zeichenaufrufe, Schatten und Spiegelungen überein. Alle 1.201 übergebenen Shader mit 250 unterschiedlichen WGSL-Quellen waren in Inhalt und Reihenfolge gleich. Die WebGPU-Küstenbilder 39 und 45 hatten in diesem Test unterschiedliche Prüfsummen. Eine Ursache für die vereinzelten Schwankungen ist nicht belegt.

Skripte, Prüfsummen, Buildprotokolle und die beiden Diffs liegen lokal unter `artifacts/bench/slop3-0.16.0-2026-12-14/`.

## WebGL 2 in slop3.js

Am 14. Dezember 2026 bestand [slop3.js 0.15.0](https://github.com/frankhildebrandt/slop3.js/commit/331bea5ca88cb42f949edeae4cc2b9d6235bc010) unter Node 24 die Typprüfung, 621 Tests in 55 Dateien, die Größenprüfung und die Builds für die Demos und die Website. Browsercraft importiert [117 der 124 Module](ARCHITECTURE.md#slop3js) direkt, darunter alle 20 GLSL-Module. Ein separates TypeScript-Projekt ohne Three.js konnte die 20 Beispiele übersetzen und ihre Shaderquellen ohne DOM und Grafikgerät zusammensetzen.

### Einzelimporte für WebGL 2

Die Größen umfassen alle Laufzeitexporte eines Moduls in einem eigenen minifizierten Bundle. Wer nur `analogFilmGlsl` importierte, brauchte mit gzip 228 Byte. Bei `sheetGlowGlsl` waren es 284 Byte und bei `lensHashGlsl` 130 Byte.

| Import ab `slop3.js/` | Minifiziert | Mit gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `webgl/starfield` | 1.612 B | 686 B | [Sternfeld](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/starfield/) |
| `webgl/aurora` | 2.448 B | 938 B | [Polarlicht](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/aurora/) |
| `webgl/meteors` | 1.796 B | 755 B | [Meteore](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/meteors/) |
| `webgl/moon` | 2.396 B | 982 B | [Mond](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/moon/) |
| `webgl/sky-noise` | 801 B | 385 B | [Himmelsrauschen](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/sky-noise/) |
| `webgl/cloud-density` | 528 B | 301 B | [Wolkendichte](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/cloud-density/) |
| `webgl/rainbow` | 1.359 B | 602 B | [Doppelregenbogen](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/rainbow/) |
| `webgl/lightning` | 2.431 B | 937 B | [Gewitter](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/lightning/) |
| `webgl/water-waves` | 1.122 B | 492 B | [Wellen](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/water-waves/) |
| `webgl/rain-rings` | 1.838 B | 739 B | [Regenringe](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/rain-rings/) |
| `webgl/wind-foam` | 1.022 B | 452 B | [Schaum](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/wind-foam/) |
| `webgl/caustics` | 740 B | 363 B | [Kaustiken](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/caustics/) |
| `webgl/film-stock` | 1.262 B | 429 B | [Filmlook](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/film-stock/) |
| `webgl/color-balance` | 935 B | 393 B | [Farbabgleich](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/color-balance/) |
| `webgl/sharpen` | 496 B | 270 B | [Schärfe](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/sharpen/) |
| `webgl/film-grain` | 382 B | 257 B | [Körnung](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/film-grain/) |
| `webgl/lens-drops` | 1.025 B | 491 B | [Tropfen](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/lens-drops/) |
| `webgl/lens-frost` | 748 B | 381 B | [Frost](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/lens-frost/) |
| `webgl/radial-lens` | 494 B | 268 B | [Linsenrand](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/radial-lens/) |
| `webgl/sun-halo` | 691 B | 366 B | [Sonnenhalo](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/sun-halo/) |

### Einbau und Auslieferung

Die zwölf betroffenen Dateien unter `src/render/` wurden zusammen um 269 Zeilen kürzer. Die [acht neuen Tests](../tests/webgl-effects.test.ts) prüfen, wie der Client die GLSL-Quellen zusammensetzt. In Browsercraft bestanden `npm run typecheck`, 167 gezielte Tests in 26 Dateien, die gesamte Suite mit 2.327 Tests in 502 Dateien und die Builds für Web, Desktop und Spielserver.

Die [Git-Abhängigkeit](../package.json) ist auf den vollständigen Commit festgelegt. npm überspringt bei dieser Installation die Integritätsprüfung des Git-Pakets. Alle 478 Dateien im Spiel, in einer frischen Installation mit `npm ci`, in der Spielkopie für die Bildprüfung und im separaten Beispielprojekt waren bytegenau identisch mit den Dateien aus `npm pack`. Die Git-Installation benötigt den Build im `prepare`-Schritt.

| JavaScript aus je 17 Dateien | 0.14.0 | 0.15.0 | Zuwachs |
| --- | ---: | ---: | ---: |
| Web, minifiziert | 13.629.252 B | 13.632.789 B | 3.537 B |
| Web, gzip | 4.141.735 B | 4.142.676 B | 941 B |
| Desktop, minifiziert | 13.629.248 B | 13.632.785 B | 3.537 B |
| Desktop, gzip | 4.141.732 B | 4.142.678 B | 946 B |

Die Summen umfassen alle JavaScript-Dateien einschließlich der nachgeladenen Teile und Worker. Für den Vergleich wurde jede Datei separat mit Node 26.15.0 und zlib 1.2.12 komprimiert. Beide Client-Builds enthielten jeweils 135 Dateien laut Auslieferungsliste.

### Galerie und Codebeispiele

Der [Pages-Build](https://github.com/frankhildebrandt/slop3.js/actions/runs/49198473761) veröffentlichte die Website mit 129 Seiten. Die 814 öffentlich abgerufenen Dateien stimmten mit dem lokalen Build überein. Chromium prüfte alle 124 eingebetteten Beispiele, 20 eigenständige GLSL-Programme mit 52 numerischen Proben und die [24 Szenen](https://frankhildebrandt.github.io/slop3.js/#scenes). Getestet wurden auch Scrollsteuerung, reduzierte Bewegung, Pausieren außerhalb des Sichtbereichs, Geräteverlust und der Betrieb ohne WebGPU.

In WebKit liefen die fünf WebGL- und 19 WebGPU-Szenen bei 920 × 540 und 320 × 448 Pixeln. Alle 190 Regleränderungen veränderten das jeweilige Bild. Nach der erneuten Initialisierung stimmte das Bild in allen 48 Fällen mit der Ausgangsansicht überein.

### Bildvergleich mit 0.14.0

Je Durchlauf wurden in WebKit auf der Apple-GPU 5.664 RGBA-Bilder mit 1.920 × 1.080 Pixeln über SHA-256 verglichen. WebGL 2 deckte 37 Fälle mit 59 Profilen und 2.544 Bildern ab. WebGPU ergänzte 34 Fälle mit 62 Profilen und 3.120 Bildern.

Die [Bildprüfung](../tools/bench/measure.ts) lief für beide Versionen in getrennten Testkopien. Nur der Messaufbau fixierte den Zufallsstartwert der WebGL-Umgebungsverdeckung, die Zeit der Handfackel und die Kosten für die adaptive Spiegelung. Für WebGL-Profile mit Umgebungslicht wartete der Messaufbau vor dem nächsten Bild auf das ausstehende Ergebnis der Lichtmessung. In der Schneeansicht verursachte ein anderer Zeitpunkt allein 38 abweichende Bilder. Mit gleichem Zeitpunkt lieferten beide Versionen dieselben Lichtkoeffizienten und Bildwerte.

| Durchlauf gegen die erste Referenz | Identische Bilder | Abweichungen WebGL 2 | Abweichungen WebGPU |
| --- | ---: | ---: | ---: |
| Zweite Referenz mit 0.14.0 | 5.656 | 2 | 6 |
| Lokaler Paketbuild von 0.15.0 | 5.661 | 0 | 3 |
| Git-Installation von 0.15.0 | 5.661 | 0 | 3 |
| Wiederholung der Git-Installation | 5.658 | 1 | 5 |

Nur [Küste](../scenes/lod-meer.ts) und [Seegang](../scenes/seegang.ts) wichen ab. Die drei abweichenden Bilder des ersten Git-Laufs waren mit der zweiten Referenz identisch. Bei der Wiederholung traf das auf vier der sechs Bilder zu. Die zwei weiteren Bilder, WebGPU-Küste 45 und 47, ließen sich an derselben Stelle der Kamerafahrt mit 0.14.0 reproduzieren. Die Suche nach Vergleichswerten lief gezielt auf dem alten Stand. Pro Grafikpfad und Szene gab es zehn weitere Referenzfahrten und sechs Paarläufe. Zur Kontrolle einzelner Varianten folgten auf dem alten Stand 36 Fahrten entlang der WebGPU-Küste und je 22 Fahrten mit Seegang unter WebGL 2 und WebGPU.

In den sechs separaten Paarläufen blieben zwei Varianten des Seegangs mit `normal+weatherQuality=ultra+lensWeather=on` ohne exakten Treffer im alten Stand. Bei WebGL 2 wichen in Bild 58 acht von 2.073.600 Pixeln um höchstens eine Stufe pro Farbkanal ab. Bei WebGPU betraf es in Bild 61 dreizehn Pixel mit bis zu 14 Stufen. Beide Varianten traten in dieser Serie je einmal auf.

Ein eigener Durchlauf erfasste in allen 34 WebGPU-Fällen 1.201 an WebGPU übergebene Shader mit 250 unterschiedlichen WGSL-Quellen. Inhalt und Reihenfolge stimmten ebenso überein wie die Anzahl der Zeichenaufrufe, die Dreieckszahl und der Einsatz von Spiegelungen und Schatten in allen 3.120 Bildern. Bei drei Bildern unterschieden sich die Prüfsummen.

Beim Seegang haben wir außerdem zweimal pro Version nach jedem Bild auf die GPU gewartet. Die 34.675 erfassten Uniform-Updates und die Argumente der 13.741 Zeichenaufrufe über jeweils 256 Bilder waren in allen vier Läufen identisch. Mit der Linsenoption schwankten einzelne Bilder auch innerhalb derselben Version. Die genaue Ursache der zwei offenen Varianten ist damit weiterhin unklar.

Die Ergebnisse gelten für die geprüften Szenen und die verwendete GPU. Eine Änderung der Bildrate wurde hier nicht gemessen. Die Messdaten, Skripte, Paketdateien und Diffs liegen lokal unter `artifacts/bench/slop3-0.15.0-2026-12-14/`.

## Kamera, Animation und Optik in slop3.js

Am 14. Dezember 2026 bestand [slop3.js 0.14.0](https://github.com/frankhildebrandt/slop3.js/commit/99b45f53b60729e6163b79ed605169df4d3d9230) unter Node 24 die Typprüfung, 581 Tests in 55 Dateien, die Prüfung der Importgrenzen und die Builds für die Demos und die Website. Browsercraft importiert jetzt [97 der 104 Module](ARCHITECTURE.md#slop3js) direkt. Alle 20 neuen Beispiele ließen sich in einem eigenen TypeScript-Projekt ohne Three.js mit strenger Typprüfung und Deklarationsausgabe übersetzen und ausführen. Die acht Bewegungsbeispiele lieferten wiederholbare Werte. Die zwölf Shader-Beispiele erzeugten ihren WGSL-Code ohne GPU.

### Größen der 20 neuen Einzelimporte

Die Größen gelten jeweils für alle Laufzeitexporte einer Zeile im minifizierten Test-Bundle. Wer nur eine Funktion importiert, kann weiter sparen. Mit gzip brauchten `analogFilmWgsl` allein 230 Byte, `lensRippleWgsl` 162 Byte und `skyGradientWgsl` 145 Byte.

| Import ab `slop3.js/` | Minifiziert | Mit gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `camera/tracking` | 749 B | 430 B | [Blickführung](https://frankhildebrandt.github.io/slop3.js/snippets/camera/tracking/) |
| `camera/boom` | 954 B | 515 B | [Verfolgerkamera](https://frankhildebrandt.github.io/slop3.js/snippets/camera/boom/) |
| `camera/shake` | 1.031 B | 492 B | [Erschütterung](https://frankhildebrandt.github.io/slop3.js/snippets/camera/shake/) |
| `camera/landmark` | 582 B | 408 B | [Gipfelsuche](https://frankhildebrandt.github.io/slop3.js/snippets/camera/landmark/) |
| `animation/stride` | 446 B | 336 B | [Schritt](https://frankhildebrandt.github.io/slop3.js/snippets/animation/stride/) |
| `animation/two-bone` | 460 B | 315 B | [Kniegelenk](https://frankhildebrandt.github.io/slop3.js/snippets/animation/two-bone/) |
| `animation/blink` | 676 B | 424 B | [Lidschlag](https://frankhildebrandt.github.io/slop3.js/snippets/animation/blink/) |
| `animation/slider-crank` | 285 B | 231 B | [Kurbeltrieb](https://frankhildebrandt.github.io/slop3.js/snippets/animation/slider-crank/) |
| `webgpu/film-stock` | 1.258 B | 440 B | [Filmlooks](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/film-stock/) |
| `webgpu/color-balance` | 802 B | 378 B | [Farbabgleich](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/color-balance/) |
| `webgpu/sharpen` | 471 B | 258 B | [Schärfung](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/sharpen/) |
| `webgpu/film-grain` | 380 B | 255 B | [Filmkorn](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/film-grain/) |
| `webgpu/lens-drops` | 886 B | 442 B | [Regentropfen](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/lens-drops/) |
| `webgpu/lens-frost` | 376 B | 250 B | [Frost](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/lens-frost/) |
| `webgpu/radial-lens` | 321 B | 203 B | [Linsenrand](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/radial-lens/) |
| `webgpu/solar-disc` | 467 B | 289 B | [Sonnenscheibe](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/solar-disc/) |
| `webgpu/water-absorption` | 710 B | 367 B | [Wassertiefe](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/water-absorption/) |
| `webgpu/water-glint` | 451 B | 266 B | [Glanzlichter](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/water-glint/) |
| `webgpu/shore-foam` | 702 B | 367 B | [Gischt](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/shore-foam/) |
| `webgpu/refraction-window` | 540 B | 309 B | [Lichtbrechung](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/refraction-window/) |

### Spiel und Website

Die Installation in Browsercraft, ein frisches `npm ci` mit leerem Cache, die Spielkopie für den Bildvergleich und das eigenständige Beispielprojekt enthielten dieselben 418 Dateien wie `npm pack`. npm übersprang die Integritätsprüfung des Git-Pakets. Deshalb haben wir die entpackten Dateien einzeln mit dem Archiv verglichen und den vollständigen Commit im Lockfile geprüft.

Der [Pages-Build](https://github.com/frankhildebrandt/slop3.js/actions/runs/49189726399) erzeugte 109 Seiten. Alle 709 öffentlich abgerufenen Dateien stimmten bytegenau mit dem lokalen Build überein. Chromium mit Apple Metal 3 prüfte die 104 eingebetteten Beispiele und die [19 Szenen](https://frankhildebrandt.github.io/slop3.js/#scenes) einschließlich Scrollsteuerung, Tastatur, Pausieren, reduzierter Bewegung und Geräteverlust. 46 Shader-Beispiele ließen sich zusammen mit den eingebetteten Objektiveffekten kompilieren. 38 numerische GPU-Proben prüften Farben, Linsen, Himmel und Wasser. WebKit lieferte bei 920 × 540 und 320 × 448 Pixeln insgesamt 226 Aufnahmen. Jeder der 70 Regler änderte das Bild in beiden Formaten. Nach Freigabe und erneutem Zeichnen entsprach die Ansicht wieder dem Ausgangsbild.

In Browsercraft bestanden `npm run typecheck` einschließlich der Prüfung des Simulationskerns, 102 gezielte Tests in 15 Dateien und alle 2.319 Tests in 501 Dateien. Der Test für den Soundtrack-Speicher benötigt einen lokalen HTTP-Port. Mit freigegebenem Loopback bestand er ohne Codeänderung. Web-, Desktop- und Server-Build liefen durch. Die Warnung von Vite für einzelne Dateien über 500 kB blieb bestehen.

| JavaScript aus je 17 Dateien | 0.13.0 | 0.14.0 | Zuwachs |
| --- | ---: | ---: | ---: |
| Web, minifiziert | 13.621.212 B | 13.629.252 B | 8.040 B |
| Web, gzip | 4.138.952 B | 4.141.735 B | 2.783 B |
| Desktop, minifiziert | 13.621.208 B | 13.629.248 B | 8.040 B |
| Desktop, gzip | 4.138.952 B | 4.141.732 B | 2.780 B |

Die Summen erfassen das gesamte JavaScript der jeweiligen Veröffentlichung einschließlich nachgeladener Teile. Jede Datei wurde separat mit Node 26.15.0 und zlib 1.2.12 komprimiert. Die 20 betroffenen Quelldateien unter `src/` enthalten zusammen 107 Zeilen weniger.

### Bewegungen und Bildvergleich mit 0.13.0

Ein Lauf mit festem Zufallsstartwert prüfte 49.760 Zustände in beiden Versionen. Blickführung, Winkelübergänge, Erschütterung und Kameraführung ergaben jeweils 4.096 identische Ergebnisse. Dazu kamen 512 Gipfelsuchen, jeweils 4.128 Körperhaltungen im Stand, beim Gehen und beim Laufen, 16.384 Zeitpunkte des Lidschlags und 4.096 Stellungen der Kurbel. Die größte absolute Abweichung war null.

WebKit auf der Apple-GPU zeichnete pro Durchlauf 35 Testfälle mit 64 Profilen in 1.920 × 1.080 Pixeln auf. Davon entfielen 3.120 Bilder auf WebGPU und 128 auf WebGL. Verglichen wurden die SHA-256-Werte der RGBA-Puffer an derselben Stelle der Fahrt mit demselben Profil und Geländepfad. Die [Figurenschau](../scenes/figurenschau.ts) nutzte in der Messseite dieselbe Zeit für Fackel und Szenenablauf. Mit der Echtzeituhr unterschieden sich bereits zwei Läufe von 0.13.0 in allen 48 Bildern. Die Kosten der Wasserreflexion lagen nur in dieser Messreihe fest bei einer Millisekunde. Das Spiel behält die adaptive Steuerung.

| Vergleich | Exakt gleich | Abweichende Bildnummern ab 1 |
| --- | ---: | --- |
| Erster gegen zweiten Lauf mit 0.13.0 | 3.245 von 3.248 | Küste 46, 47 und 60 |
| Zweiter Lauf mit 0.13.0 gegen installiertes 0.14.0 | 3.246 von 3.248 | Küste 47 und 60 |
| Dieselbe Referenz gegen Wiederholung mit 0.14.0 | 3.246 von 3.248 | Küste 47 und Seegang 44 |

Alle vier abweichenden Prüfsummen der beiden vollständigen Läufe mit 0.14.0 kamen an derselben Stelle auch mit 0.13.0 vor. Für die [Küste](../scenes/lod-meer.ts) mit Profil `normal` haben wir pro Version 20 zusätzliche Fahrten geprüft. Alle 40 lieferten in Bild 47 dieselbe Prüfsumme wie der erste Lauf mit 0.13.0. Der Ausreißer des zweiten Referenzlaufs ließ sich hier nicht erneut erzeugen.

Beim [Seegang](../scenes/seegang.ts) mit `normal+weatherQuality=ultra+lensWeather=on` kamen elf Fahrten pro Version hinzu. Die in der Wiederholung beobachtete Variante von Bild 44 trat in vier der elf Fahrten mit 0.13.0 auf. Bei diesem Bild und bei Küstenbild 60 ließ sich die Differenz zum zweiten Referenzlauf im RGBA-Puffer nachmessen. An Position (577, 522) bzw. (1652, 894) änderte sich jeweils nur der Blauwert eines Pixels um eine Stufe. Diese Angabe gilt für die betreffenden Bildpaare. Die Wasserbilder schwanken auch bei wiederholter Ausführung desselben Codes.

In einem separaten Test mit Regen, Mauer, Wasserlicht, nasser und vereister Linse sowie Seegang spielten wir 222 gemessene Reflexionskosten mit den ursprünglichen Zeitpunkten nach. Alle 624 Bilder stimmten exakt überein. Der [direkte Vergleich der Geländepfade](werkstatt.md#webgpu-effekte-in-slop3js-prüfen) mit der regulären Adaptivsteuerung ergab bei Gegenlicht, Glut, Regen und dem analogen Filmlook am Laternenweg 176 von 176 identischen Bildern zwischen Vertex Pulling und der WebGPU-Referenzausgabe.

Die Messungen prüfen Bildausgabe, Bewegungen und Paketgrößen. Aus ihnen lässt sich keine Änderung der Bildrate ableiten. Die lokalen Prüfdaten, Skripte und Diffs liegen unter `artifacts/bench/slop3-0.14.0-2026-12-14/`.

## Weitere zwanzig Module in slop3.js

Am 14. Dezember 2026 bestand [slop3.js 0.13.0](https://github.com/frankhildebrandt/slop3.js/commit/71e4d96f0aaea6ce35aec4dd20e9d05ab5d73094) unter Node 24 die Typprüfung, 525 Tests in 53 Dateien, die Prüfung der Importgrenzen und die Builds für Demos und Website. Die Installation über den in Browsercraft festgelegten HTTPS-Commit und die Installation mit `npm ci` lieferten denselben Paketinhalt wie `npm pack`. In einem leeren Projekt ohne Three.js ließen sich alle 20 neuen Beispiele mit strenger TypeScript-Prüfung und Deklarationsausgabe übersetzen. Die sechs CPU-Beispiele lieferten bei Wiederholung dieselben Ergebnisse. Die 14 weiteren Beispiele erzeugten ihre WGSL-Quelltexte ohne GPU.

**Einzelimporte.** Jede Zeile enthält alle öffentlichen Laufzeitfunktionen eines Moduls. Beim gemeinsamen Bündeln können sich die Importe Hilfsfunktionen teilen. Der Zuwachs im Spiel ist deshalb separat gemessen.

| Import ab `slop3.js/` | Minifiziert | Mit gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `webgpu/solar-eclipse` | 531 Byte | 307 Byte | [Sonnenfinsternis](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/solar-eclipse/) |
| `webgpu/sun-dogs` | 450 Byte | 290 Byte | [Nebensonnen](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/sun-dogs/) |
| `webgpu/sky-veils` | 4.037 Byte | 1.382 Byte | [Leuchtende Wolkenbänder](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/sky-veils/) |
| `webgpu/horizon-haze` | 652 Byte | 343 Byte | [Horizontdunst](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/horizon-haze/) |
| `animation/wind-frame` | 1.106 Byte | 561 Byte | [Winddrehung](https://frankhildebrandt.github.io/slop3.js/snippets/animation/wind-frame/) |
| `animation/buoyancy` | 1.119 Byte | 618 Byte | [Auftrieb und Neigung](https://frankhildebrandt.github.io/slop3.js/snippets/animation/buoyancy/) |
| `webgpu/coast-depth` | 834 Byte | 482 Byte | [Küstentiefe](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/coast-depth/) |
| `webgpu/ocean-grid` | 1.984 Byte | 937 Byte | [Wassergitter](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/ocean-grid/) |
| `lighting/voxel-field` | 2.239 Byte | 1.097 Byte | [Voxellicht](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/voxel-field/) |
| `webgpu/point-lights` | 1.605 Byte | 761 Byte | [Punktlichter](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/point-lights/) |
| `webgpu/light-volume` | 650 Byte | 356 Byte | [Indirektes Licht](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/light-volume/) |
| `webgpu/shadow-filter` | 840 Byte | 348 Byte | [Schattenfilter](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/shadow-filter/) |
| `voxel/coverage` | 2.520 Byte | 1.114 Byte | [Geländeabdeckung](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/coverage/) |
| `webgpu/terrain-blend` | 2.312 Byte | 1.010 Byte | [Detailübergang](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/terrain-blend/) |
| `materials/tile-noise` | 967 Byte | 570 Byte | [Kachelrauschen](https://frankhildebrandt.github.io/slop3.js/snippets/materials/tile-noise/) |
| `webgpu/tangent-normal` | 843 Byte | 415 Byte | [Reliefnormalen](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/tangent-normal/) |
| `materials/stroke-mask` | 769 Byte | 478 Byte | [Rissmasken](https://frankhildebrandt.github.io/slop3.js/snippets/materials/stroke-mask/) |
| `webgpu/color-remap` | 420 Byte | 247 Byte | [Farbwechsel](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/color-remap/) |
| `webgpu/face-markings` | 1.158 Byte | 467 Byte | [Gesichtsmuster](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/face-markings/) |
| `webgpu/probe-gloss` | 501 Byte | 300 Byte | [Glanz aus der Umgebung](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/probe-gloss/) |

**Website und Geräte.** Der [Pages-Build](https://github.com/frankhildebrandt/slop3.js/actions/runs/49182234970) erzeugte 89 Seiten. Alle 579 öffentlich abgerufenen Dateien entsprachen bytegenau dem lokalen Build. Chromium mit Apple Metal 3 prüfte die [14 Szenen](https://frankhildebrandt.github.io/slop3.js/#scenes), 84 eingebettete Beispiele, Scrollsteuerung, manuelle Eingriffe, Pause, reduzierte Bewegung, Geräteverlust und die Darstellung ohne WebGPU. WebKit zeichnete die Szenen auf der Apple-GPU mit 920 × 540 und 320 × 448 Pixeln. In allen 28 Durchläufen änderte jeder Regler das Bild. Nach dem Freigeben und Wiederaufbau entsprach es jeweils wieder der Ausgangsansicht. Insgesamt wurden 166 Bilder geprüft.

**CPU-Vergleich mit dem bisherigen Spielcode.** In einem Durchlauf mit festem Zufallsstartwert stimmten 16.384 Windzustände, 49.152 Abfragen von Wasserhöhe und Neigung sowie ebenso viele Abfragen der Wellenstärke exakt überein. 16.320 Spaltenoperationen ergaben in 960 Aktualisierungen identische Gelände-, Rand- und Wassermasken. Bei 400 Lichtfeldern mit zusammen 2.364.700 Voxeln stimmten die Farbwerte auch nach der Übergabe des Puffers und dem Neuaufbau mit Palettenindizes überein. Die 4.096 Byte der Nebelkachel, die 9.216 Byte der Rissmaske und die Zuordnung von 8.195 Fortschrittswerten zu Rissstufen blieben gleich.

**Shader und Wasser.** 34 Beispiele ließen sich mit den eingebetteten Objektiveffekten zusammen kompilieren. Ein Compute-Shader verglich die Wasserbewegung mit der CPU-Berechnung. Für 1.024 Wellenhöhen betrug die größte absolute Abweichung weniger als 0,00000204. Bei 1.024 verschobenen Gitterpunkten einschließlich gespiegeltem Wellenfeld und Dämpfung am Ufer lag sie unter 0,00000070.

**Bildvergleich im Spiel.** Pro Stand zeichneten wir in WebKit 29 Fälle mit 52 Profilen und 1.920 × 1.080 Pixeln auf. 2.656 Bilder entstanden mit WebGPU und 128 mit WebGL. Kamera, Aufwärmphase und Geländepfad waren paarweise gleich. Nur in der temporären Messseite erhielt die Spiegelungssteuerung feste Kosten von einer Millisekunde. Die endgültige Fassung übernimmt die projizierten Himmelskoordinaten vom Spiel und behält die ursprüngliche Reihenfolge der Normalenberechnung bei. Diese beiden Anpassungen beseitigten die in einer Zwischenfassung gemessenen Unterschiede bei Wolkenbändern und Oberflächendetails.

| Vergleich der SHA-256-Werte | Identische Bilder | Abweichende Bilder in `lod-meer` mit Profil `normal` |
| --- | ---: | --- |
| Zwei Läufe mit 0.12.0 | 2.783 von 2.784 | 40 |
| Zweiter Lauf 0.12.0 gegen installiertes 0.13.0 | 2.782 von 2.784 | 46 und 60 |
| Gleiche Referenz gegen Wiederholung mit 0.13.0 | 2.783 von 2.784 | 60 |

In der [Küstenszene](../scenes/lod-meer.ts) liefen zusätzlich je 16 Fahrten pro Version mit dem Profil `normal`. Gegen denselben 0.12.0-Referenzlauf wichen in beiden Gruppen jeweils 15 von 1.024 Bildern ab, teils an unterschiedlichen Stellen der Fahrt. Die alte Version lieferte dabei auch die beiden abweichenden Prüfsummen aus dem vollständigen Versionsvergleich. In Bild 46 wechselte an Position (186, 675) der Grünwert von 143 auf 144. In Bild 60 wechselte an Position (1652, 894) der Blauwert von 180 auf 179. Alle anderen Pixel dieser beiden Bilder stimmten überein. Damit ist jedes der 2.784 Bilder aus dem ersten vollständigen Lauf mit 0.13.0 auch mit 0.12.0 belegt. Die Küstenfahrt ist über mehrere Läufe hinweg nicht vollständig deterministisch.

Bei Regen, Mauer und Wasserlicht wiederholten wir mit 0.13.0 die 126 tatsächlich gemessenen Spiegelungszeiten von 0.12.0. Alle 368 Bilder stimmten überein. Im regulären [Vergleich mit Vertex Pulling](werkstatt.md#webgpu-effekte-in-slop3js-prüfen) stimmten bei Glut, Regen und Gegenlicht jeweils alle 48 Bilder mit der direkten WebGPU-Ausgabe überein. Die Prüfungen messen Bildtreue. Eine Aussage zur Bildrate lässt sich daraus nicht ableiten.

**Integration und Größe.** Browsercraft importiert 77 der 84 [Module](ARCHITECTURE.md#slop3js) direkt. Die Typprüfung, 2.315 Tests in 499 Dateien und die Builds für Web, Desktop und den TypeScript-Server bestanden. Der [Test des Lichtfelds](../tests/terrain-light-field.test.ts) überträgt den Puffer mit `structuredClone` und prüft die Verarbeitung der Palettenindizes. Die 17 JavaScript-Dateien pro Client-Manifest wurden jeweils einzeln mit derselben gzip-Version komprimiert. Ihre Summe wächst im Web von 4.136.336 auf 4.138.952 Byte (+2.616) und auf dem Desktop von 4.136.339 auf 4.138.952 Byte (+2.613). Das sind jeweils rund 0,063 Prozent. Die Website und ihre Bilder sind im 185.597 Byte großen Paketarchiv nicht enthalten.

## Zwanzig WebGPU-Effekte in slop3.js

Am 14. Dezember 2026 bestand [slop3.js 0.12.0](https://github.com/frankhildebrandt/slop3.js/commit/dbfb28f374ae37cba229763a6fa7d5ee282660d1) unter Node 24 die Typprüfung, 463 Tests in 48 Dateien, die Prüfungen der Importgrenzen, den Demo- und Website-Build sowie die Paketprüfung. Die Installation aus dem öffentlichen HTTPS-Commit entsprach dem lokal erzeugten Paket. In einem zweiten Projekt ohne Three.js ließen sich alle 20 neuen Beispiele mit strenger TypeScript-Prüfung übersetzen, Deklarationen ausgeben und die Shadertexte ohne GPU erzeugen.

Die Tabelle zeigt den Platzbedarf je einzeln gebündeltem Import mit allen öffentlichen Funktionen des Moduls. Gemeinsame Hilfsfunktionen können sich beim Bündeln mehrerer Importe den Code teilen. Der reine Fragmentshader `weatherShapeWgsl` benötigt separat 1.019 Byte gzip, die Palettenfunktion `tileTintWgsl` 249 Byte.

| Import ab `slop3.js/` | Minifiziert | Mit gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `webgpu/wind-grass` | 1.331 Byte | 688 Byte | [Gras im Wind](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/wind-grass/) |
| `webgpu/firefly-light` | 1.959 Byte | 954 Byte | [Glühwürmchen](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/firefly-light/) |
| `webgpu/weather-particles` | 10.559 Byte | 3.440 Byte | [Wetterpartikel](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/weather-particles/) |
| `webgpu/ground-mist` | 3.670 Byte | 1.543 Byte | [Bodennebel](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/ground-mist/) |
| `webgpu/terrain-shadows` | 1.631 Byte | 770 Byte | [Geländeschatten](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/terrain-shadows/) |
| `webgpu/aerial-perspective` | 1.672 Byte | 811 Byte | [Luftperspektive](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/aerial-perspective/) |
| `webgpu/emissive-tiles` | 1.178 Byte | 583 Byte | [Leuchtende Kacheln](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/emissive-tiles/) |
| `webgpu/fire-particles` | 2.642 Byte | 938 Byte | [Feuerpartikel](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/fire-particles/) |
| `webgpu/surface-weather` | 2.749 Byte | 1.238 Byte | [Nasse Oberflächen](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/surface-weather/) |
| `webgpu/screen-reflections` | 1.415 Byte | 681 Byte | [Spiegelungen](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/screen-reflections/) |
| `webgpu/volumetric-light` | 1.103 Byte | 590 Byte | [Licht im Nebel](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/volumetric-light/) |
| `webgpu/depth-of-field` | 1.128 Byte | 592 Byte | [Tiefenschärfe](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/depth-of-field/) |
| `webgpu/atlas-tiles` | 1.592 Byte | 801 Byte | [Texturatlas](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/atlas-tiles/) |
| `webgpu/surface-detail` | 2.329 Byte | 1.024 Byte | [Materialdetails](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/surface-detail/) |
| `webgpu/screen-light` | 2.788 Byte | 1.219 Byte | [Indirektes Licht](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/screen-light/) |
| `webgpu/bilateral-upsample` | 1.164 Byte | 517 Byte | [Kantentreue Hochskalierung](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/bilateral-upsample/) |
| `webgpu/temporal-resolve` | 1.226 Byte | 577 Byte | [Temporale Kantenglättung](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/temporal-resolve/) |
| `webgpu/auto-exposure` | 734 Byte | 432 Byte | [Automatische Belichtung](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/auto-exposure/) |
| `webgpu/heat-haze` | 932 Byte | 526 Byte | [Hitzeflimmern](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/heat-haze/) |
| `webgpu/motion-blur` | 900 Byte | 486 Byte | [Bewegungsunschärfe](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/motion-blur/) |

**Website und Geräte.** Der [Pages-Build](https://github.com/frankhildebrandt/slop3.js/actions/runs/49176712536) veröffentlichte 69 Seiten. Alle 445 Dateien auf GitHub Pages stimmten bytegenau mit der lokalen Ausgabe überein. Chromium prüfte auf der Apple-GPU mit Metal 3 die [neun Szenen](https://frankhildebrandt.github.io/slop3.js/#scenes), alle 64 eingebetteten Beispiele, die Regler der 30 Effekte, das Scrollen, manuelle Eingriffe, reduzierte Bewegung und den Geräteverlust. Alle 20 neuen Beispiele kompilierten auch als gemeinsames WGSL-Modul mit dem kombinierten Objektivpass. WebKit zeichnete alle neun Szenen mit 920 × 540 und 320 × 448 Pixeln. Für jeden Regler änderten sich die Pixel. Nach Freigabe und Neuaufbau der Renderziele wiederholte sich jeweils das Ausgangsbild.

**Bildvergleich im Spiel.** In WebKit auf der Apple-GPU haben wir slop3.js 0.11.1 und 0.12.0 in 18 Fällen mit 39 Profilen verglichen. Jede Version zeichnete 2.192 WebGPU- und 128 WebGL-Bilder mit 1.920 × 1.080 Pixeln. Beide Durchläufe verwendeten pro Profil denselben Geländepfad, dieselbe Aufwärmphase und dieselbe Kamera. Nur in der temporären Testseite erhielt die adaptive Spiegelungssteuerung feste Kosten von einer Millisekunde. Alle 2.320 SHA-256-Werte der RGBA-Bilder stimmten überein. Der Test misst Bildtreue, keine Bildrate.

Eine frühere Variante mit drei separaten WGSL-Aufrufen veränderte in der Glutszene Bild 6 und 13. Der [Objektivpass](https://github.com/frankhildebrandt/browsercraft/blob/4c6a46295abeb5383050aa1ffc604047b346c0ad/src/render/webgpu/post/lens.ts) verwendet deshalb die Module in der gemeinsamen Funktion mit unveränderter Reihenfolge. Die [drei zusätzlichen Prüfungen](werkstatt.md#webgpu-effekte-in-slop3js-prüfen) mit `--check-pixels` verglichen die direkte WebGPU-Ausgabe und Vertex Pulling in der Grafikschau. Bei Glut, Regen und Gegenlicht stimmten je 48 von 48 Bildern überein.

Mit der regulären Zeitmessung unterschieden sich in einem separaten Vergleich drei Bilder. Betroffen waren die ersten beiden Bilder des WebGL-Messflugs und Bild 13 im Blütensturm. Beim Wiedergeben der 138 aufgezeichneten Spiegelungsaktualisierungen in der jeweils anderen Version stimmten alle 320 Bilder überein. Sechs verschiedene Zeitpunkte für die letzte Spiegelung der Aufwärmphase ergaben weitere 18 gleiche Bilder. Der Unterschied von 2/60 Sekunden zwischen den Schritten 90 und 92 reproduzierte die beiden beobachteten Flugsequenzen.

**Integration und Größe.** Browsercraft importiert 57 der 64 [Module](ARCHITECTURE.md#slop3js). Die Typprüfung, 2.315 Tests in 499 Dateien und die Builds für Web, Desktop und Server bestanden. Die 17 JavaScript-Dateien der beiden Client-Manifeste wurden jeweils einzeln mit derselben gzip-Version komprimiert und die Größen addiert. Gegenüber 0.11.1 wächst der Webclient von 4.135.132 auf 4.136.336 Byte und die Desktop-Ausgabe von 4.135.123 auf 4.136.339 Byte. Beide Zuwächse liegen bei rund 0,03 Prozent. Das npm-Paket enthält weder die Szenen noch die Bilder der Website.

## Zehn WebGPU-Effekte in slop3.js

Am 13. Dezember 2026 bestand [slop3.js 0.11.1](https://github.com/frankhildebrandt/slop3.js/commit/3c6de01f156a7ee5ca6256b8302c7b0529c71f8f) unter Node 24 die Typprüfung, 410 Tests in 45 Dateien und die Prüfung der Einzelimporte. Alle zehn TypeScript-Beispiele kompilierten und liefen nach einer frischen Installation ohne Three.js und ohne Browser. Sie erzeugen Shaderquellen und CPU-Daten. Zum Zeichnen benötigen die Beispiele ein WebGPU-Gerät.

Die Tabelle zeigt die Größe eines separat gebündelten Imports mit allen öffentlichen Funktionen des Moduls. Wer nur `swellSampler` für die Wellenhöhe oder nur `cloudNoise` für das Rauschfeld braucht, lädt mit gzip 502 bzw. 159 Byte. Gemeinsame Funktionen wie das Rauschen am Nachthimmel gehen bei mehreren Importen nur einmal ins Paket ein.

| Import ab `slop3.js/` | Minifiziert | Mit gzip | Code und Vorschau |
| --- | ---: | ---: | --- |
| `webgpu/aurora` | 2.373 Byte | 907 Byte | [Polarlicht](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/aurora/) |
| `webgpu/starfield` | 2.738 Byte | 1.067 Byte | [Sternenhimmel](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/starfield/) |
| `webgpu/moon` | 2.594 Byte | 1.037 Byte | [Mond](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/moon/) |
| `webgpu/sky-optics` | 2.919 Byte | 1.234 Byte | [Regenbogen, Halo und Blitz](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/sky-optics/) |
| `webgpu/volumetric-clouds` | 4.986 Byte | 1.921 Byte | [Volumenwolken](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/volumetric-clouds/) |
| `webgpu/ocean-waves` | 4.759 Byte | 1.877 Byte | [Seegang und Schaumkronen](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/ocean-waves/) |
| `webgpu/caustics` | 1.082 Byte | 587 Byte | [Lichtmuster unter Wasser](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/caustics/) |
| `webgpu/parallax` | 1.607 Byte | 778 Byte | [Steinrelief](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/parallax/) |
| `webgpu/flame-smoke` | 2.677 Byte | 1.018 Byte | [Feuer und Rauch](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/flame-smoke/) |
| `webgpu/sun-shafts` | 1.483 Byte | 663 Byte | [Sonnenstrahlen und Linsenreflexe](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/sun-shafts/) |

**Website und Gerätetest.** Der Website-Build erzeugte 49 Seiten. Chromium prüfte auf der Apple-GPU mit Metal 3 alle 44 eingebetteten Beispiele und die [vier Szenen](https://frankhildebrandt.github.io/slop3.js/#scenes), darunter Scrollposition, manuelle Steuerung, Zurücksetzen, reduzierte Bewegung, Geräteverlust und schmale Ansichten. In WebKit änderten alle 15 Regler das Bild sowohl im Quer- als auch im Hochformat. Bei 1.024 Wellenhöhen wich der WebGPU-Compute-Shader maximal um 0,00000204 vom CPU-Ergebnis ab. Alle 181 geprüften Dateien auf GitHub Pages stimmten bytegenau mit dem lokalen Build überein.

**Browsercraft.** Typprüfung, 2.315 Tests in 499 Dateien und die Builds für Web, Desktop und Server bestanden. Für den Bildvergleich liefen die [Messprofile](werkstatt.md#webgpu-effekte-in-slop3js-prüfen) in WebKit auf der Apple-GPU. Jede Version zeichnete in 19 Profilen 1.152 WebGPU- und 128 WebGL-Bilder mit 1.920 × 1.080 Pixeln. Nur in den Messkopien erhielt die adaptive Spiegelung für ihre letzte Aufnahme einen festen Kostenwert von 1 ms. So verglichen wir dieselben Aufnahmezeitpunkte. Alle 1.280 SHA-256-Prüfsummen der Pixel stimmten zwischen 0.9.0 und 0.11.1 überein.

Mit der normalen Zeitmessung unterschieden sich beim ersten Vergleich von 0.9.0 und 0.11.0 zwei Bilder im Messflug und elf am Nachthimmel. Beide Versionen reproduzierten beide Bildfolgen, wenn sie die Spiegelungen zu den gleichen Zeitpunkten erneuerten. Beim Flug genügte eine Verschiebung um 1/60 Sekunde am Ende des Vorlaufs. Beim wechselseitigen Abspielen der gemessenen Aufnahmezeiten stimmten alle 768 Bilder überein. Das Spiel passt die Spiegelungsrate weiterhin an die gemessene Rechenzeit an.

**Paketgröße.** In 0.11.1 ist der CPU-Generator für Wolkenrauschen vom WGSL-Code getrennt. Gegenüber 0.11.0 spart das im gemeinsam geladenen `post-stages`-Paket 4.991 Byte vor und 1.820 Byte nach gzip. Rauschdaten und Shaderquellen blieben identisch. Für beide Vergleiche haben wir die 17 JavaScript-Dateien des jeweiligen Release-Manifests einzeln mit `gzipSync` aus Node 26.15.0 (zlib 1.2.12) komprimiert. In Summe wuchs der komprimierte JavaScript-Code gegenüber 0.9.0 um 1.448 Byte im Web und 1.431 Byte auf dem Desktop.

## Schatten, Himmelsreflexionen und Vollbildpässe in slop3.js

Am 13. Dezember 2026 bestand [slop3.js 0.9.0](https://github.com/frankhildebrandt/slop3.js/commit/cbe9f51ff5c1f59d5f72972f2a080aa854f50161) unter Node 24 die Typprüfung, 360 Tests in 42 Dateien und die Prüfung der Einzelimporte. `npm run check:site` prüfte alle 32 Module. Der Demo-Build und `npm pack --dry-run` mit 188 Dateien liefen erfolgreich. Das Paket aus einer Installation mit leerem Cache und ohne SSH-Zugriff war inhaltlich identisch mit dem lokalen Paket. Ein leeres Testprojekt installierte das Framework ohne Three.js.

Die Größen gelten für einen einzelnen minifizierten Import mit externem `three/webgpu` und `three/tsl`. Die drei Module ziehen einander beim Bündeln nicht mit.

| Import | Minifiziert | Mit gzip | Demo |
| --- | ---: | ---: | --- |
| `three/directional-shadows` | 3.012 Byte | 1.337 Byte | [Schattenkarte](https://frankhildebrandt.github.io/slop3.js/demos/index.html#three/directional-shadows) |
| `three/sky-probe` | 1.958 Byte | 949 Byte | [Himmelswürfel](https://frankhildebrandt.github.io/slop3.js/demos/index.html#three/sky-probe) |
| `three/fullscreen-passes` | 1.818 Byte | 883 Byte | [Vollbildpässe](https://frankhildebrandt.github.io/slop3.js/demos/index.html#three/fullscreen-passes) |

Die Vitest-Tests verwenden simulierte Renderer. In WebKit auf der Apple-GPU änderten sich die Bildprüfsummen beim Verstellen von Licht, Filterradius, Rauheit, Farbversatz und Kontrast. Bei Wiederverwendung der Schattenkarte, eingefrorenem Himmel und angehaltener Animation blieben sie gleich. Alle drei Ansichten wechselten vom Quer- ins Hochformat und gaben ihre Ressourcen beim Schließen frei. Electron prüfte die gebaute Seite bei 1.320 und 390 Pixeln Fensterbreite, die Verlinkung, Beispieltexte und den Wechsel in die vergrößerte Ansicht. Nach der [Veröffentlichung](https://github.com/frankhildebrandt/slop3.js/actions/runs/49161807468) stimmten die SHA-256-Werte von 19 öffentlich abgerufenen Dateien mit dem lokalen Build überein.

### Vergleich mit dem bisherigen Spiel

Als Ausgangspunkt diente der lokale Browsercraft-Stand mit slop3.js 0.8.1. Die [Messschleife](../tools/bench/measure.ts) verglich in WebKit je Profil und Engine die SHA-256-Werte der vollständigen RGBA-Bilder mit 1.920 × 1.080 Pixeln. Nur in den lokalen Testkopien durfte die Messschleife auch WebGL 2 auslesen.

| Szene | Grafikpfad | Profile | Bilder je Stand |
| --- | --- | --- | ---: |
| Messflug | Natives WebGPU und Vertex Pulling | Jeweils Normal, Schattenkarte 1.024 mit Himmelslicht, TAA mit Bewegungsunschärfe, HiRes 512 mit MSAA 4× und hoher Umgebungsverdeckung | 768 |
| Wasserlicht | Natives WebGPU | Himmelslicht und Bildraumspiegelung, klassisch ohne Schatten, MSAA 4× mit Bewegungsunschärfe | 144 |
| Wasserlicht | WebGL 2 | Normal und TAA | 96 |
| Grafikschau an der Mauer | Natives WebGPU | Starkes Überstrahlen mit FXAA, automatische Belichtung mit SMAA und analogem Filmlook, hohe Umgebungsverdeckung ohne Schatten | 144 |

Bei gleicher Taktung der Wasserspiegelung stimmten alle 1.152 Bildpaare überein. Dazu setzten die Testkopien ausschließlich für die Taktentscheidung die Dauer des vorherigen Spiegelpasses auf 1 ms. Mit der unveränderten adaptiven Spiegelung und dem frisch installierten Git-Commit stimmten ebenfalls alle 1.152 Bildpaare überein. Im normalen Messflug änderte die Taktung selbst auf beiden WebGPU-Pfaden jeweils zwei Bilder. Dieser Unterschied war vor und nach der Auslagerung gleich.

In Wasserlicht wechselten 25 Zustände zwischen nativem WebGPU, WebGL 2 und Vertex Pulling, zwischen 800 × 450 und 640 × 360 Pixeln sowie zwischen Übersicht, Oberfläche und vollständigem Gelände. Bilder, Zeichenbefehle, Dreiecke, aktive Bildeffekte und die Zähler für Geometrien und Texturen stimmten in allen Zuständen überein. Die WebGPU-Validierung meldete keine Fehler.

### Leistung mit den ausgelagerten WebGPU-Modulen

Der [Messflug](werkstatt.md#schatten-himmelsreflexionen-und-vollbildpässe-prüfen) lief mit nativem WebGPU-Gelände unter Electron 45.5.0, Chromium 156.0.8078.109 und Apple Metal. Sechs Messpaare wechselten die Reihenfolge der beiden Stände und die Position jedes Profils. Jeder Durchlauf umfasste 480 Messbilder pro Profil, insgesamt 17.280 Bilder. Angegeben ist der Median der sechs Laufmittelwerte in Millisekunden pro Bild. Die CPU-Zeit umfasst die Übergabe der Zeichenbefehle. Die Bildzeit berücksichtigt zusätzlich das Leeren der GPU-Warteschlange nach je 16 Bildern.

| Profil mit Himmelslicht | CPU 0.8.1 | CPU 0.9.0 | Bildzeit 0.8.1 | Bildzeit 0.9.0 |
| --- | ---: | ---: | ---: | ---: |
| Schattenkarte 1.024 × 1.024 | 0,449 | 0,441 | 1,227 | 1,222 |
| TAA und Bewegungsunschärfe | 0,584 | 0,505 | 1,450 | 1,437 |
| HiRes 512, MSAA 4× und hohe Umgebungsverdeckung | 0,581 | 0,582 | 1,577 | 1,572 |

Die Zähler für Zeichenbefehle und Dreiecke einschließlich Spiegelung sowie die Häufigkeiten der Schatten- und Spiegeldurchgänge stimmten in allen 18 Profilpaaren überein. Bei TAA sank die CPU-Zeit in allen sechs Paaren. Die Bildzeit schwankte bei jedem Profil in beide Richtungen. Ein allgemeiner Geschwindigkeitsgewinn lässt sich daraus nicht ableiten.

### Integration und Paketgröße

Ein frisches `npm ci`, die Prüfung der drei installierten CLI-Rezepte, `npm run typecheck`, 2.315 Tests in 499 Dateien und beide Builds mit `npm run build` und `npm run build:desktop` einschließlich Server bestanden. Eine separate Testkopie mit dem [neuen Biom-Stand](https://github.com/frankhildebrandt/browsercraft/commit/e02406cc1668b052834dc0dd63229ae016544bdb) und beiden Änderungen an den Spielstandtests bestand die Typprüfung und 243 gezielte Tests in 45 Dateien.

Die beiden Auslieferungsmanifeste verweisen auf jeweils 135 vorhandene Dateien, darunter 17 JavaScript-Dateien. Die WebGPU-Ansicht wuchs im Web-Build von 80.106 auf 80.776 Byte mit gzip. Die Summe des einzeln komprimierten JavaScripts stieg von 4.133.008 auf 4.133.677 Byte. Web- und Desktop-Build enthalten die aktualisierten MIT-Hinweise. Vite meldete weiterhin Chunks über 500 kB.

## WebGPU-Pipelines und Kameras in slop3.js

Am 13. Dezember 2026 bestand [slop3.js 0.8.1](https://github.com/frankhildebrandt/slop3.js/commit/5f848cc7b5878ee66c6a0b2d60494ae8e03d437d) den Paketcheck mit Typprüfung, 342 Tests in 39 Dateien und der Prüfung der Einzelimporte. Der Demo-Build und `npm pack --dry-run` mit 179 Dateien waren erfolgreich. Die [drei neuen Rezepte](werkstatt.md#pipelines-und-kameras-prüfen) enthalten die Voraussetzungen, Hinweise zur Lebensdauer und typgeprüfte Beispiele. Der installierte Katalog umfasst 29 Module.

| Einzelimport | Minifiziert | Mit gzip | Externe Laufzeitabhängigkeit |
| --- | ---: | ---: | --- |
| `webgpu/render-pipelines` | 872 Byte | 478 Byte | keine |
| `three/planar-reflection` | 1.442 Byte | 675 Byte | `three` |
| `three/temporal-camera` | 1.046 Byte | 518 Byte | `three` |

Die Pipeline-Tests in Vitest nutzen ein simuliertes Gerät. In WebKit auf der Apple-GPU erzeugte die Demo mit zwei Farbpaletten und wahlweise einer oder vier Abtastungen genau vier Pipelines. Nach dem Größenwechsel griff sie auf eine vorhandene Variante zurück. Die Wiederholung mit einem neuen Gerät lieferte dieselben Zähler. Die beiden Kamerademos rechnen mit Three.js auf der CPU. Die Spiegelhöhe folgte der Augenhöhe mit umgekehrtem Vorzeichen. Die Rückprojektion reduzierte den Versatz beider geprüften Ansichten auf weniger als 0,000001 Pixel.

Bei einer Farbpipeline mit angehängtem Tiefenpuffer ohne expliziten Tiefentest meldeten WebKit und Electron zunächst ein fehlendes `depthWriteEnabled`. [Die Korrektur](https://github.com/frankhildebrandt/slop3.js/blob/5f848cc7b5878ee66c6a0b2d60494ae8e03d437d/src/webgpu/render-pipelines.ts) verwendet standardmäßig `false` und als Vergleich `always`. Die WebGPU-Prüfung zeichnete danach zuerst die Farbgeometrie und dann eine durchgehende Testfläche dahinter. Beide Laufzeiten lieferten die erwartete zweite Farbe an allen 65.536 Pixeln ohne Validierungsfehler. [Browsercraft](../src/render/native-terrain/program.ts) aktiviert für sein Gelände weiterhin ausdrücklich das Schreiben der Tiefe und den Vergleich `less-equal`.

Mit leerem npm-Cache und deaktiviertem SSH ließ sich das öffentliche Paket ohne Three.js installieren und das Pipeline-Modul laden. Die SHA-512-Prüfsumme des lokal gepackten Archivs stimmte mit dem Eintrag der frischen Git-Installation überein. Auch `npm ci` mit den beiden Browsercraft-Paketdateien in einem leeren Verzeichnis lieferte dieselben Framework-Dateien. Ein zusätzlicher Test des installierten Pakets prüfte die CLI-Rezepte gegen die veröffentlichten Beispiele und die Kameramatrizen über 480 Ansichten einschließlich eines Neustarts der Bildhistorie.

### Bildvergleich vor und nach der Auslagerung

Die Referenz ist der lokale Browsercraft-Stand mit slop3.js 0.7.0 nach der [Korrektur der 13 Tests](#wasserstellen-metro-und-inseltests). Für jeden Vergleich blieben Engine und Geländeausgabe auf beiden Seiten gleich. Die [Messschleife](../tools/bench/measure.ts) erfasste in der lokalen WebKit-Prüfung zusätzlich WebGL 2. Die SHA-256-Prüfsumme bezieht sich jeweils auf alle RGBA-Bytes eines Bilds in 1920 × 1080 Pixeln.

| Szene | Geländeausgabe | Profile | Bilder je Stand |
| --- | --- | --- | ---: |
| Messflug | Natives WebGPU | Hoch, TAA mit Bewegungsunschärfe, vierfaches MSAA mit HiRes 512 | 480 |
| Messflug | WebGPU mit Vertex Pulling und WebGL 2 | Jeweils Hoch und TAA mit Bewegungsunschärfe | 384 |
| Wasserlicht | Natives WebGPU und WebGL 2 | Jeweils TAA und klassischer Shader | 192 |
| Grafikschau an der Mauer | Natives WebGPU | Klassisch, Nahdetails 256 und HiRes 512 ohne Schatten | 144 |

Mit der adaptiven Aktualisierung der Wasserspiegelung stimmten im abschließenden Lauf 1.195 von 1.200 Bildern überein. Im Profil „Hoch“ des Messflugs wichen mit Vertex Pulling die Bilder 1 und 2 und mit WebGL 2 die Bilder 1, 2 und 95 ab. Die ersten beiden WebGL-Bilder unterschieden sich auch zwischen zwei Läufen des unveränderten Ausgangsstands. Im nativen WebGPU-Pfad stimmten alle 720 Bilder überein. Die Spiegelung berücksichtigt die gemessene Dauer der vorherigen Aufnahme. In zwei isolierten Testkopien mit einem festen Wert von 1 ms für diese Entscheidung stimmten **alle 1.200 Bilder** überein. Die adaptive Steuerung im Spiel blieb erhalten.

In der Szene Wasserlicht stimmten außerdem alle 18 Zustände bei Bildprüfsumme, Zeichenbefehlen und Dreieckszahl überein. Der Test wechselte zwischen WebGL 2, WebGPU mit Vertex Pulling und nativem Gelände, änderte die Auflösung zwischen 800 × 450 und 960 × 540 Pixeln und entlud und ergänzte zweimal das Gelände. Die Prüfung erfasste keine WebGPU-Validierungsfehler.

### Messflug mit nativem WebGPU-Gelände

In Electron 45.5.0 mit Chromium 156.0.8078.109 und Apple Metal liefen sechs Messpaare mit den [drei Profilen](werkstatt.md#pipelines-und-kameras-prüfen). Die Reihenfolge der Stände wechselte. Jedes Profil stand zweimal an jeder der drei Positionen. Pro Profil und Stand wurden nach der Aufwärmphase 480 Bilder in 1920 × 1080 gemessen, insgesamt 17.280 Bilder. Die Tabelle zeigt die Mediane der sechs ungerundeten Laufmittelwerte. Die CPU-Zeit endet bei der Übergabe der Befehle. Die Bildzeit enthält den GPU-Abgleich alle 16 Bilder.

| Profil | CPU 0.7.0 | CPU 0.8.1 | Bildzeit 0.7.0 | Bildzeit 0.8.1 |
| --- | ---: | ---: | ---: | ---: |
| Hoch | 0,446 ms | 0,393 ms | 1,179 ms | 1,166 ms |
| TAA und Bewegungsunschärfe | 0,513 ms | 0,486 ms | 1,371 ms | 1,367 ms |
| HiRes 512 und vierfaches MSAA | 0,435 ms | 0,431 ms | 1,346 ms | 1,347 ms |

Die mittleren Zeichenbefehle und Dreieckszahlen von Hauptbild und Spiegelung sowie die Häufigkeit der Schatten- und Spiegelpässe blieben in allen 18 Profilpaaren gleich. Die CPU-Differenzen einzelner Paare lagen über die drei Profile hinweg zwischen −0,207 und +0,090 ms pro Bild. In jedem Profil kamen Abweichungen in beide Richtungen vor. Aus dieser Streuung lässt sich kein stabiler Geschwindigkeitsvorteil ableiten.

### Paketgröße und Browsercraft-Tests

`npm run typecheck`, alle 2.315 Tests in 499 Dateien und beide Builds mit `npm run build` und `npm run build:desktop` einschließlich des Servers liefen erfolgreich. Die beiden Auslieferungsmanifeste verwiesen auf jeweils 135 vorhandene Dateien. Web- und Desktop-Build enthalten die aktualisierten MIT-Lizenzhinweise. Im Web-Build wuchs die Summe der 17 JavaScript-Dateien um 1.349 Byte minifiziert und um 221 Byte bei getrennter Kompression mit Node.js `gzipSync`. Die Aufteilung der Nachbearbeitung auf die Dateien hat sich verschoben. Vite meldete weiterhin Ausgabedateien über 500 kB.

## Wasserstellen, Metro und Inseltests

Am 13. Dezember 2026 ließen sich die 13 Fehler aus dem [WebGPU-Vergleich](#webgpu-module-in-slop3js) in sieben Dateien reproduzieren. Mit den aktualisierten Tests auf dem alten Spielcode entfielen elf der ursprünglichen Fehler. Die Abweichungen am Wanderertrog und am Windmesser blieben reproduzierbar. Mit den Korrekturen am Generator bestanden alle 123 Tests dieser Dateien.

Der vollständige Lauf mit `npm test -- --maxWorkers=5 --testTimeout=60000 --hookTimeout=60000` bestand mit 2.315 Tests in 499 Dateien. Die lokalen HTTP-Ports für den Soundtrack-Test waren freigegeben. `npm run typecheck`, `npm run build`, `npm run build:desktop` einschließlich Server-Build und `git diff --check` bestanden. Vite wies bei beiden Client-Builds auf Dateien über 500 kB nach der Minifizierung hin.

- Die [Wasserstellen](../tests/roadside-wells.test.ts) durchlaufen je 32 Baupläne in vier Drehungen. Die Spielfigur klettert vom Wasser bis zum Brunnenrand. Beim Wanderertrog prüft der Test die vollständige Wasserreihe, den Boden, die Seiten und beide Enden.
- Auf `windnadeln:Expedition 0~reich` stand am Punkt `(-129, 84, 114)` im alten Stand ein Quarzblock der Metro statt der untersten Steinstufe. Der [neue Test](../tests/metro-trails.test.ts) reproduzierte den Fehler am alten Stand. Jetzt bleibt die Stufe erhalten und die Spielfigur erreicht den Bahnsteig. Der [Expeditionstest](../tests/expeditions.test.ts) vergleicht weiterhin die gebauten Blöcke mit den Bauplänen.
- Die [Wegtests](../tests/trail-network.test.ts) prüfen die Zugänge zu den Waldruinen, den Steinbelag und die Brüstung einer Brücke, die Kopffreiheit und beide Laufrichtungen im Tunnel sowie beide Seiten der Hängebrücke am Gletscherkai. Die [Schneeweide](../tests/unicorn-habitats.test.ts) liegt abseits des befestigten Wegs. In [Nebelkrone](../tests/nebelkrone.test.ts) zählen die vier Bauwerke aus dem Biomkatalog. Die beiden Rettungsfahrten am [Rochenhaus](../tests/ray-house.test.ts) verwenden die aktuelle Generatorversion.
- Bei der [Wiederherstellung](../tests/s3-save.test.ts) aus einer Datei und aus dem S3-Testobjektspeicher stimmen die Truhen einschließlich Inhalt mit einer frischen Insel desselben Seeds überein. Der zweite Start erhält die Truhen und die Inselrevision.

### Vergleich der Metrozugänge

Für den Vergleich entstanden vor und nach der Korrektur jeweils 40 ovale Inseln mit 1.024 × 1.024 Blöcken. Verwendet wurden die Seeds `<biom>:Expedition 0~reich` bis `<biom>:Expedition 3~reich` für `windnadeln`, `nadelwald`, `birkenhain`, `urban`, `grauweite`, `winterlande`, `steppe`, `kelpkueste`, `nebelkrone` und `frostfjord`.

Vorher schnitten 21 von 79 verlängerten Zuwegen zwischen Pavillon und Wanderweg einen Gebäudegrundriss. Nach der Standortprüfung blieben alle 62 verlängerten Zuwege auf ihren insgesamt 924 Bodenfeldern frei von solchen Überschneidungen. Die Zahl der Halte sank von 287 auf 285. Auf `grauweite:Expedition 3~reich` und `steppe:Expedition 1~reich` entstand je ein Halt weniger. Beide Inseln behielten ihre beiden Linien.

Alle 251 öffentlichen Eingänge hatten eine Route mit passendem Namen und Endpunkt. An schmalen Ufern im Birkenhain und Nadelwald sowie am Hang der Kelpküste prüft der [Bewegungstest](../tests/metro-trails.test.ts) zusätzlich die Schilder und den gesamten örtlichen Fußweg bis zum Eingang.

## WebGPU-Module in slop3.js

Am 13. Dezember 2026 bestand [slop3.js 0.7.0](https://github.com/frankhildebrandt/slop3.js/commit/e28dbff14bedbd06e5ebd011df8c273aed08cba2) `npm run check` mit Typprüfung, 258 Tests in 31 Dateien und der Bundle-Prüfung. Der Demo-Build und `npm pack --dry-run` bestanden ebenfalls. Die GPU-Tests in Vitest verwenden Testdoubles. Die drei neuen Demos liefen zusätzlich in WebKit. Die Kamera- und Farbwerte veränderten die CPU-Vorschau. Auf dem WebGPU-Gerät erzeugten ein Textur- und ein Filterwechsel je eine neue Bindungsgruppe. Die Insel mit 186 Abschnitten wechselte beim Schwenk aus dem Sichtfeld von einem Zeichenbefehl auf null und zurück.

| Einzelimport | Minifiziert | Mit gzip |
| --- | ---: | ---: |
| `webgpu/uniform-block` | 1.055 Byte | 647 Byte |
| `webgpu/texture-bindings` | 2.285 Byte | 1.125 Byte |
| `voxel/sections` mit Sichtprüfung, Vertexformat und Batching | 9.248 Byte | 3.509 Byte |

Keiner der drei Einzelimporte zog Three.js ins Bundle. Der neue Stand ließ sich mit leerem npm-Cache, deaktiviertem SSH und ohne Three.js aus dem öffentlichen Repository installieren. Der Vergleich der gebauten Module mit dem geprüften Paket ergab keine Abweichungen. `npm ci` in einem leeren Verzeichnis mit beiden Browsercraft-Paketdateien lieferte ebenfalls denselben Stand. Der in Browsercraft festgeschriebene CLI-Katalog enthält 25 Einträge und alle drei [neuen Rezepte](werkstatt.md#natives-webgpu-gelände-testen).

Der [nachfolgende Merge des Texture Studios](https://github.com/frankhildebrandt/slop3.js/commit/58ec420e3fe9326bd488cbc68fd52a60ef172b1b) ergänzte ein weiteres Modul. In einer separaten Kopie dieses Stands bestanden 318 Tests in 36 Dateien, Typprüfung, Bundle-Prüfung und Demo-Build. Die drei neuen Ausgabemodule waren bytegleich mit dem in Browsercraft verwendeten Commit.

Die Einzelgrößen lassen sich für Browsercraft nicht addieren, da unter anderem Sichtprüfung und Batching bereits enthalten waren. Im Web-Build wuchs die bei Bedarf geladene Datei `native-world` von 27.496 auf 29.690 Byte. Mit Node.js `gzipSync` betrug der Zuwachs 836 Byte. Die übrigen 16 JavaScript-Dateien im aktuellen Auslieferungsmanifest behielten ihre unkomprimierte Größe.

### Bildvergleich und Lebensdauer

Als Referenz diente der Browsercraft-Arbeitsstand vor der [Auslagerung](ARCHITECTURE.md#natives-webgpu-gelände) mit slop3.js 0.6.0. Beide Fassungen verwendeten natives WebGPU-Gelände. Der [Vergleich zwischen dem nativen Pfad und Three.js](#natives-webgpu-gelände) prüft eine andere Frage.

In WebKit stimmten die SHA-256-Werte aller 1.344 RGBA-Bilder bei 1920 × 1080 Pixeln überein. Die [Messschleife](../tools/bench/measure.ts) verglich zweimal 480 Flugbilder mit Standardtexturen und HiRes 512. Hinzu kamen je 48 Bilder für sechs Einstellungen an der Mauer sowie zwei Regenprofile. Darunter waren der klassische Shader, Körnung, alle drei HiRes-Stufen, Parallax, Umgebungslicht, deaktivierte Schatten und Raytracing. Im Bildtest war die Echtzeituhr der Fackelflamme auf 1,5 Sekunden fixiert.

Am Torbogen mit 800 × 450 Pixeln wurde zuerst eine einzelne Spalte entfernt und wiederhergestellt, danach sechsmal das gesamte Gelände. Hinzu kamen zwei Wechsel über WebGL 2 zurück zu WebGPU. Alle 17 verglichenen Zustände stimmten bei Bildprüfsumme, Zeichenbefehlen und Dreieckszahl überein. Kein Aufruf von `copyBufferToBuffer` und kein unbehandelter WebGPU-Fehler wurden registriert.

### Zeitmessung der Auslagerung

In Electron 45.5.0 mit Chromium 156.0.8078.109 und Apple Metal liefen zwölf Messpaare im [Messflug](werkstatt.md#hires-texturen-vergleichen). Die Reihenfolge der Fassungen wechselte. Jedes Fenster durchlief die Profile „Hoch“ und „HiRes 512“. Über alle Messpaare stand jede Stufe gleich häufig an erster und zweiter Stelle. Pro Profil wurden nach der Aufwärmphase 480 Bilder in 1920 × 1080 gemessen, insgesamt 23.040 Bilder. Der GPU-Abgleich erfolgte alle 16 Bilder. Die Tabelle zeigt den Median der zwölf ungerundeten Laufmittelwerte für die CPU bis zur Übergabe und für die Bildzeit inklusive GPU-Abgleich.

| Profil | CPU vorher | CPU danach | Bildzeit vorher | Bildzeit danach |
| --- | ---: | ---: | ---: | ---: |
| Hoch | 0,472 ms | 0,493 ms | 1,244 ms | 1,237 ms |
| HiRes 512 | 0,511 ms | 0,498 ms | 1,273 ms | 1,262 ms |

Die CPU-Differenzen einzelner Paare reichten bei „Hoch“ von −0,114 bis +0,160 ms und bei HiRes 512 von −0,137 bis +0,115 ms. Die Messreihe belegt keinen eindeutigen Geschwindigkeitsvorteil. Die pro Lauf erfassten Mittelwerte für Zeichenbefehle und Dreiecke im Hauptbild und in der Spiegelung sowie die Taktung der Schatten und Spiegelungen blieben paarweise gleich.

### Browsercraft-Tests

Kern- und Typprüfung sowie 179 betroffene Tests in 34 Dateien bestanden. Web-, Desktop- und Server-Build liefen durch. Die beiden Client-Builds enthalten die aktualisierten Lizenzhinweise. Alle je 135 Dateien ihrer Auslieferungsmanifeste waren vorhanden.

Im Gesamtlauf mit vier Vitest-Workern bestanden 2.297 von 2.311 Tests. Im vollständigen Gegenlauf auf dem gesicherten Stand mit 0.6.0 bestanden 2.296 von 2.310 Tests. In beiden Läufen scheiterten dieselben 14 Tests mit denselben Fehlermeldungen. Der zusätzliche Test zur Wiederverwendung von Atlasansichten bestand.

Der [Soundtrack-Test](../tests/soundtrack-s3.test.ts) durfte in der Sandbox keinen lokalen HTTP-Port öffnen. Außerhalb der Sandbox bestanden alle drei Tests dieser Datei. Die [später behobenen 13 Fehler](#wasserstellen-metro-und-inseltests) verteilten sich auf [Wege](../tests/trail-network.test.ts), [Expeditionen](../tests/expeditions.test.ts), [Nebelkrone](../tests/nebelkrone.test.ts), [Einhornhabitate](../tests/unicorn-habitats.test.ts), [Spielstandreparatur](../tests/s3-save.test.ts), [Rochenhaus](../tests/ray-house.test.ts) und [Brunnen](../tests/roadside-wells.test.ts).

## WebGL und WebGPU mit HiRes-Texturen

Am 13. Dezember 2026 lief der [HiRes-Vergleich](werkstatt.md#hires-texturen-vergleichen) auf dem Apple M5 Pro mit Hardwarebeschleunigung in Electron 45.5.0 und Chromium 156.0.8078.109. Die Testfenster verwendeten den aktuellen Spielrenderer, die Medien des Desktop-Builds und das Profil „Realistisch“ mit PBR, 1920 × 1080 Pixeln und vierfacher anisotroper Filterung. WebGPU verwendete standardmäßig Vertex Pulling. Das experimentelle native Gelände ist getrennt ausgewiesen.

Der Messflug führt über Morgenbucht mit Wolken, 64 Metern Detailsicht, Standard-LOD und 418 vorgeladenen Spalten. In der Grafikschau bleibt die Kamera vor der Mauer stehen. So bedecken die Details viel mehr Bildfläche. Bei beiden Szenen war Parallax ausgeschaltet. Für jedes Profil prüfte der Test die tatsächliche Auflösung, den HiRes-Status und den Abschluss des Texturladens.

Pro Szene gab es vier Durchgänge mit je einem frischen Fenster pro Renderpfad. Die Startreihenfolge der Engines wechselte. Jedes Fenster durchlief „Hoch“ und die drei HiRes-Stufen. Die Uhr lief zwischen den Stufen weiter. Innerhalb eines Durchgangs war die Reihenfolge für alle Engines gleich. Über vier Durchgänge erschien jede Stufe einmal an jeder Position. Für jede Stufe gab es einen Aufwärmlauf und anschließend 480 Messbilder mit GPU-Abgleich alle 16 Bilder. Insgesamt wurden 46.080 Bilder gemessen.

Die Werte in Millisekunden sind Mediane der vier ungerundeten Laufmittel. Die Prozente geben die Ersparnis an Bildzeit des regulären WebGPU-Pfads gegenüber WebGL 2 an. Die Spalte „Nativ“ verwendet WebGPU mit nativem Gelände.

| Szene | Textur | WebGL 2 | WebGPU | Nativ | Ersparnis WebGPU | CPU WebGL 2 | CPU WebGPU | CPU nativ |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Flug | Hoch | 1,930 | 1,225 | 1,250 | 36,5 % | 0,435 | 0,519 | 0,524 |
| Flug | HiRes 256 | 1,935 | 1,280 | 1,258 | 33,9 % | 0,413 | 0,537 | 0,504 |
| Flug | HiRes 512 | 1,936 | 1,279 | 1,246 | 34,0 % | 0,437 | 0,528 | 0,457 |
| Flug | HiRes 1024 | 1,946 | 1,280 | 1,255 | 34,2 % | 0,438 | 0,511 | 0,460 |
| Mauer | Hoch | 1,661 | 0,701 | 0,671 | 57,8 % | 0,120 | 0,151 | 0,130 |
| Mauer | HiRes 256 | 1,767 | 0,813 | 0,733 | 54,0 % | 0,121 | 0,160 | 0,127 |
| Mauer | HiRes 512 | 1,731 | 0,810 | 0,752 | 53,2 % | 0,125 | 0,156 | 0,138 |
| Mauer | HiRes 1024 | 1,717 | 0,815 | 0,746 | 52,5 % | 0,122 | 0,152 | 0,130 |

Im Flug brauchte WebGPU mit HiRes 512 rund 34 Prozent weniger Zeit pro Bild als WebGL 2. Das entspricht einem um 51 Prozent höheren Renderdurchsatz. Das 95. Perzentil der Blockmittel lag im Median bei 1,44 ms mit WebGPU und 2,72 ms mit WebGL 2. Im Hauptbild waren es durchschnittlich 55 gegenüber 92 Zeichenbefehlen, bei nativem Gelände 42. WebGPU sortiert zusätzliche Geländeabschnitte außerhalb des Sichtfelds aus und fasst Zeichenbefehle zusammen. Die Engines verwenden bei gleichen Einstellungen unterschiedliche Grafikverfahren.

Die CPU benötigte bei HiRes 512 im Flug mit WebGPU 0,091 ms mehr pro Bild als mit WebGL 2. Über die drei HiRes-Stufen blieben im Flug 9 von 12 regulären WebGPU-Läufen, 10 von 12 nativen WebGPU-Läufen und alle 12 WebGL-Läufe im Mittel unter 0,6 ms. Beim nativen Gelände fiel die Bildzeit in 9 von 12 Flugpaaren kürzer aus als beim regulären WebGPU. Die Spannen der Laufmittel überlappen.

WebGPU hatte in allen 24 HiRes-Vergleichspaaren mit WebGL 2 die kürzere Bildzeit. Die gemeldete Taktung von Schatten und Spiegelungen stimmte je Paar überein. Bei der Nahaufnahme mit HiRes 512 sank die Bildzeit um 53,2 Prozent. Natives Gelände sparte gegenüber regulärem WebGPU in allen zwölf HiRes-Paaren der Nahaufnahme Zeit, bei 512 px im Vergleich der Mediane rund 7 Prozent.

Im regulären WebGPU-Pfad kostete der Wechsel von „Hoch“ auf HiRes 512 im Flug 4,4 Prozent und vor der Mauer 15,5 Prozent zusätzliche Bildzeit. Dabei wird auch der [erweiterte Shader](../src/render/webgpu/surface.ts) aktiv. Zwischen den drei HiRes-Stufen unterschieden sich die WebGPU-Mediane in beiden Szenen um weniger als 1 Prozent. Der [Speicherbedarf](#hires-texturen-in-browsercraft) steigt von 512 auf 1024 px von etwa 24 auf 96 MiB auf der GPU.

Die CPU-Zeit misst den Aufruf bis zur Übergabe der Zeichenbefehle. Sie ist Teil der Bildzeit. Für den GPU-Abgleich liest WebGL 2 einen Pixel und WebGPU wartet auf die Warteschlange. Dieser Aufwand unterscheidet sich zwischen den APIs. Die Bildzeit erlaubt deshalb keine isolierte Aussage zur GPU-Rechenzeit. Spielsimulation, Nachladen der Welt, Präsentation und die [einmalige Texturerzeugung](#hires-texturen-in-browsercraft) sind nicht enthalten. Der Durchsatz lässt sich nicht direkt in Spiel-FPS umrechnen.

## HiRes-Texturen in Browsercraft

Am 13. Dezember 2026 bestanden `npm run typecheck`, 163 Tests in 30 betroffenen Vitest-Dateien, `npm run build` und `npm run build:desktop`. Die Tests prüfen unter anderem die gespeicherte Auswahl, die Größenlimits, die Materialzuordnung je Blockseite, die Ränder und Normalen der Kacheln, den Wechsel bei gleicher Pixelzahl, verspätete Worker-Antworten und einen fehlenden oder beschädigten Cache. Die Zuordnung nutzt 15 Materialien auf 518 von 784 Atlasplätzen einschließlich unterschiedlicher Seiten und Deckflächen.

Die [Grafikschau](werkstatt.md#szenenwerkstatt) lief in System-WebKit mit WebGL 2, WebGPU und nativem WebGPU-Gelände. Für den Vergleich der Mauer bei 1280 × 720 Pixeln war die Flammenzeit in beiden Testkopien festgesetzt. „Hoch“ und „Nahdetails · 1024 px“ blieben gegenüber dem Stand vor der Änderung je Renderpfad pixelgleich. Die Bilder von [Hoch](szenenbilder/grafikschau/texturen/high.png) und [HiRes mit 512 px](szenenbilder/grafikschau/texturen/hires512.png) zeigen den Unterschied am Steinboden und an der Wand.

Ein zweiter Durchlauf lud die Texturen mit dem echten Worker, der für die isolierte Testseite direkt eingebunden war. Nach der ersten Zeichnung und dem Eintreffen der Pixel stimmten die fünf PBR-Aufnahmen je Renderpfad exakt mit der synchronen Szenenwerkstatt überein. Auch mit dem klassischen Shader war HiRes bei 512 px sichtbar und die Rückkehr auf „Hoch“ pixelgleich mit der Ausgangsaufnahme. Die Vergleiche gelten jeweils innerhalb eines Renderpfads.

Für den anschließenden Spieltest wurde die macOS-App mit `npm run desktop:mac` neu gebaut. Die lokale Signatur war gültig. Alle 135 Dateien der Clientliste und das Serverpaket stimmten bytegenau mit dem Desktop-Build überein. Der [Pakettest](../tools/check-desktop.mjs) prüfte die lokale Simulation, die Startseite und den Zugriff auf die Musik mit einem temporären Datenverzeichnis. Danach wurde die App gestartet.

Im gebauten Webclient wechselte der Test über das Auswahlfeld rasch von HiRes mit 1024 px über Nahdetails mit 512 px zu HiRes mit 512 px. Das Menü meldete die tatsächlich aktive Stufe. Sie blieb nach dem Neuladen erhalten. Die Rückkehr auf „Hoch“ löschte die Statusmeldung und wurde gespeichert.

| Kantenlänge je Material | Erstaufbau einschließlich Speichern | Aus IndexedDB | Bilddaten im RAM | GPU mit Mipmaps, geschätzt |
| --- | ---: | ---: | ---: | ---: |
| 256 px | 257 ms | 5 ms | 4,52 MiB | 6 MiB |
| 512 px | 653 ms | 8 ms | 18,06 MiB | 24 MiB |
| 1024 px | 2457 ms | 24 ms | 72,25 MiB | 96 MiB |

Pro Stufe gab es eine kalte und eine warme Messung in System-WebKit, jeweils vom Start eines neuen Workers bis zum Empfang des Pixelpuffers. Die SHA-256-Prüfsummen des ersten und des aus dem Cache gelesenen Bildes stimmten auf allen drei Stufen überein. Die Zeiten umfassen weder den GPU-Upload noch das Zeichnen eines Frames. Die Speicherangaben beziehen sich auf den zusätzlichen HiRes-Atlas.

## Prozedurale Materialien und Bildcache

Am 13. Dezember 2026 bestand [slop3.js 0.6.0](https://github.com/frankhildebrandt/slop3.js/commit/fcb8f4c53b164a360345b017b51908d6f50304d6) die Typprüfung, 241 Tests in 28 Dateien, die Bundle-Prüfung und den Demo-Build. Bei Einzelimporten belegten `bakeMaterial` 974 Byte, `marble` 850 Byte und `TextureCache` 536 Byte mit gzip. Für die 20 Vorlagen prüften die Tests unter anderem Wiederholung an beiden Achsen, negative UVs, Kanalwerte und unterschiedliche Startwerte. Der streifenweise Export wurde gegen die komplette Berechnung einschließlich Randnormalen geprüft. Vier PNG-Karten für Marmor mit 4096² Pixeln und Eiche mit 8192² Pixeln ließen sich unabhängig vom Encoder lesen. In System-WebKit reagierten die vier Demos auf alle 15 Bedienelemente und den Wechsel ins Hochformat.

Die Gegenprobe mit den bisherigen Browsercraft-Rezepten verglich die Bytes aller 783 Kacheln, der drei Atlaskarten, der Palette, der Nahdetails in 256, 512 und 1024 Pixeln und der Farb- und Normalenkarten für sieben Figurenmaterialien. Alle Ergebnisse stimmten überein. In zwei Testkopien lief `grafikschau` mit Kamera `mauer`, Relief, `textureQuality: 'detail1024'`, 1280 × 720 Pixeln und fester Flammenzeit von 1,5 Sekunden. Unter WebGL und WebGPU war die PNG-Datei jeweils bytegleich mit der Referenz derselben Engine.

Im separaten System-WebKit-Test dauerte der Atlasaufbau einschließlich Canvas-Übernahme und Übergabe an den Worker bei leerem Cache 3351 ms. Der Worker speicherte die drei Karten und die Palette mit gzip in IndexedDB. Aus rund 186 MiB wurden 29,18 MiB. Erneutes Lesen, Entpacken und Übernehmen in die Canvas-Bilder dauerte in derselben WebKit-Sitzung 149, 159 und 148 ms. Die SHA-256-Prüfsummen der ausgelesenen Pixel und der Palette blieben gleich. Gemessen wurde ausschließlich die Atlasphase. Die Szenenwerkstatt nutzt einen flüchtigen WebKit-Datenspeicher. Ein Neustart des Browsers war nicht Teil der Messung.

Der gebaute Webclient erreichte beim ersten Laden und nach einem Neuladen das Hauptmenü. Beim ersten Start speicherte der ausgelieferte Worker einen Eintrag für die Build-ID. Nach dem Neuladen blieb genau ein passender Eintrag erhalten und der Client startete keinen weiteren Atlas-Worker. Für diesen Funktionstest simulierte der Testaufbau im unsichtbaren WebKit-Fenster ein sichtbares Dokument und lieferte die Frame-Callbacks per `MessageChannel`. Ohne diese Anpassung pausierte die Startvorschau. Die Zeitmessung der Atlasphase lief separat.

`npm ci` mit leerem Cache, ausgeschaltetem SSH und ohne Electron-Binärdownload lieferte identische Module, CLI-Dateien und Beispiele. Alle vier Materialrezepte ließen sich ohne Three.js, DOM- und WebGPU-Typen kompilieren und unter Node ausführen. Web-, Desktop- und Server-Build bestanden. Vite meldete bei beiden Clients und der Demo Chunks über 500 kB. `npm audit` meldete keine Schwachstellen.

In Browsercraft bestanden Kern- und Typprüfung sowie 621 von 622 Tests in 53 Dateien. Der [Test zur Bauwerksauswahl in Nebelkrone](../tests/nebelkrone.test.ts#L66) scheiterte auch mit den gesicherten Quellen vor der Umstellung und slop3.js 0.5.0 an derselben Prüfung. Der Materialtest in derselben Datei bestand. Die Auswahl der Bauwerke blieb unverändert.

## Prozedurale Geometrie in slop3.js

Am 13. Dezember 2026 bestand [slop3.js 0.5.0](https://github.com/frankhildebrandt/slop3.js/commit/94140d5b4e1e5e0b5698977393de9c925094bac9) `npm run check` mit 172 Tests in 23 Dateien. Die einzeln gebündelten Funktionen belegten mit gzip 478 Byte für `loft`, 387 Byte für `loftContours`, 656 Byte für `sweep` und 314 Byte für `boxUvs`. Der Bundle-Test prüft, dass die Importe ohne Three.js und ohne die übrigen Geometriefunktionen auskommen. Die beiden neuen Demos reagierten in System-WebKit auf alle acht Bedienelemente und einen Wechsel ins Hochformat. `npm pack --dry-run` enthielt die Module, Typen und Beispiele. Die Demo-App bleibt außerhalb des Pakets.

Ein direkter Vergleich mit dem bisherigen Browsercraft-Code prüfte jeweils 1.000 Formen aus Ringen, Pfaden und Konturen. Bei Ringen und Pfaden stimmten Punkte, Dreiecksindizes und Palettenplätze exakt überein. Bei den Platten waren Positionen, Normalen, Farben und UVs identisch. Auch für 10.000 weitere Dreiecke in `number[]`, `Float32Array` und `Float64Array` lieferte die UV-Projektion exakt dieselben Werte.

Für den Bildvergleich lief `npm run scene -- figurenschau --size 1280x720` in System-WebKit jeweils mit WebGL und mit `--webgpu`. Im ersten Durchlauf änderten sich Bildbereiche an der animierten Fackelflamme. Für den kontrollierten Vergleich erhielt die [Flammenuhr](../src/render/torch-flame.ts) in beiden separaten Testkopien bei jedem Zeichnen den Wert 1,5 Sekunden. Alle elf PNGs pro Engine waren vor und nach der Auslagerung bytegleich. Im Spiel läuft die Animation unverändert weiter.

Eine frische Installation per HTTPS mit leerem npm-Cache, deaktiviertem SSH und ohne Electron-Binärdownload lieferte dieselben Module und Beispiele wie der lokale Framework-Build. Die drei Rezepte aus `slop3 show` für `geometry`, `geometry/loft` und `geometry/sweep` ließen sich ohne Three.js, DOM- oder WebGPU-Typen kompilieren und unter Node ausführen. Die Kern- und Typprüfung, 323 Browsercraft-Tests in 32 Dateien sowie Web-, Desktop- und Server-Build bestanden. Vite meldete bei den Client-Builds und der Demo-App Chunks über 500 kB. `npm audit` meldete keine Schwachstellen.

## Geometrieansichten und Himmelslicht in slop3.js

Am 13. Dezember 2026 bestand [slop3.js 0.4.0](https://github.com/frankhildebrandt/slop3.js/commit/fdf5a3a2035312e7a6c9875126256de124172c8d) `npm run check` mit 161 Tests in 21 Dateien. Für `three/surface-geometry`, `three/geometry-views` und `three/sky-harmonics` prüft der Bundle-Test, dass jeder Einzelimport nur das eigene Modul und den externen Import aus `three` enthält. `npm pack --dry-run` enthielt die drei Module, Deklarationen und Rezepte. Die separat gebaute Demo-App blieb außerhalb des Pakets. In System-WebKit reagierten alle acht Regler und Schalter der neuen Canvas-Demos auf Änderungen. Auch nach einem Wechsel vom Quer- ins Hochformat zeichneten alle drei Demos.

Bei einer frischen Browsercraft-Installation mit leerem npm-Cache, deaktiviertem SSH und ohne Electron-Binärdownload stimmten Module und Beispiele bytegenau mit dem Framework-Build überein. Die drei über `slop3 show` abgerufenen Rezepte ließen sich kompilieren und unter Node ausführen. Das Beispiel der Lichtsonde nutzte eine simulierte Cubemap-Auslesung. Die Geometrie der Stufe teilte ihre Positionen, UVs und Indizes mit der WebGPU-Ansicht. Das Freigeben der Quelle räumte die Ansicht genau einmal auf.

Es bestanden 208 Browsercraft-Tests in 36 betroffenen Dateien, Kern- und Typprüfung, Web-, Desktop- und Server-Build. Vite meldete bei den Client-Builds und der Demo-App Chunks über 500 kB. `npm audit` meldete keine Schwachstellen.

Für den [Messflug über Morgenbucht](werkstatt.md#webgpu-bilder-pixelgenau-vergleichen) in System-WebKit waren „Realistisch“, 1920 × 1080 Pixel, 480 Bilder und GPU-Abgleich alle 16 Bilder festgelegt. Vertex Pulling entsprach in allen drei Läufen nach der Auslagerung der ursprünglichen Ausgabe. Beim direkten WebGPU-Pfad wich im ersten Lauf nur Bild 95 ab. In der Wiederholung und im abschließenden Lauf mit dem fertigen Paket stimmten beide Pfade in allen 480 Bildern mit der ursprünglichen Referenz überein. Die Ursache der einmaligen Abweichung ist offen.

Für WebGL 2 wurde die Himmelsbeleuchtung mit `npm run scene -- grafikschau --set varianten=ibl --size 1920x1080` geprüft. Beide Aufnahmen nach der Auslagerung waren bytegleich mit der ursprünglichen PNG-Datei. Deren SHA-256-Prüfsumme ist `5f5a440cff3883d2ace91305d10a6d5d5a06f5c5c220f0a47b8c1ee2ea387f22`.

## Three.js-Adapter in slop3.js

Am 13. Dezember 2026 bestand [slop3.js 0.3.0](https://github.com/frankhildebrandt/slop3.js/commit/70ef7354e98554bd7f70861ada11f332688191f3) `npm run check` mit 117 Tests in 17 Dateien, Typprüfung der Beispiele und Bundle-Prüfung. Die Tests für Backend-Zugriffe verwenden simulierte GPU-Objekte. Der Einzelimport von `three/box-culling` und `three/volume-uploads` enthält jeweils nur die eigene Implementierung. `three/static-draws` enthält zusätzlich die interne Verwaltung der Bindungen. Three.js bleibt bei der Messung extern. `npm pack --dry-run` enthielt für alle drei Module JavaScript, Typdeklarationen und Beispiele.

Eine frische Browsercraft-Installation mit leerem npm-Cache, deaktiviertem SSH und ohne Electron-Binärdownload lieferte bytegleiche Module und Beispiele. Die drei Rezepte ließen sich über `slop3 show` aus dem installierten Paket abrufen. `npm audit` meldete keine Schwachstellen. Es bestanden 164 Tests in 29 betroffenen Dateien, darunter der Wechsel der Lichtfeldgröße, die Sichtprüfung flacher Abschnitte und der Rückfall auf Three.js bei noch nicht vorbereiteten Seiten. Die Web-, Desktop- und Server-Builds einschließlich Typ- und Kernprüfung liefen in der frischen Installation durch. Vite meldete bei den beiden Client-Builds Chunks über 500 kB.

Der [Messflug über Morgenbucht](werkstatt.md#webgpu-bilder-pixelgenau-vergleichen) lief in System-WebKit mit WebGPU, Profil „Realistisch“, 1920 × 1080 Pixeln und GPU-Abgleich alle 16 Bilder. Vor und nach der Auslagerung stimmten alle 480 SHA-256-Prüfsummen der RGBA-Bilder für direkte Ausgabe und Vertex Pulling überein. Auch der vollständige Flug mit `--direct-terrain --bundles` nach der Auslagerung entsprach in allen 480 Bildern der ursprünglichen direkten Ausgabe.

Im separaten Kurzlauf mit 96 Bildern unterschieden sich direkte Ausgabe und experimentelle Render-Bundles vor und nach der Auslagerung in Bild 1 und 2. Die beiden Varianten tauschten dabei die jeweiligen Prüfsummen. Ab Bild 3 stimmten alle vier Bildfolgen überein. Die Ursache der Abweichung beim Start des Kurzflugs ist offen.

## Sicherheitsupdates für Vite, Vitest und WebSocket

Am 13. Dezember 2026 meldete Dependabot für [slop3.js](https://github.com/frankhildebrandt/slop3.js/security/dependabot) und [Browsercraft](https://github.com/frankhildebrandt/browsercraft/security/dependabot) jeweils die Warnungen Nr. 1 bis 8 zu Vite, Vitest und `@vitest/mocker`. Beide Projekte verwenden jetzt Vite 8.1.6 und Vitest 4.1.12 mit `@vitest/mocker` 4.1.12. GitHub bestätigte alle acht Korrekturen auf [slop3.js main](https://github.com/frankhildebrandt/slop3.js/commit/90d7199c717fd308c2572db75e456eae779996c4). Die Paketversion des Frameworks bleibt bei 0.2.0. Die kompilierten Module und Typdeklarationen waren bytegleich.

In Browsercraft betrafen die Warnungen Nr. 9 und 12 die indirekten Abhängigkeiten `minimatch` und `cross-spawn` des Desktop-Packagers. Das Lockfile löst sie auf 11.0.13 und 7.1.2 auf. Nr. 10 und 11 betrafen die direkte Abhängigkeit `ws` in Manifest und Lockfile. Der [WebSocket-Transport](../server/websocket-transport.ts) verwendet jetzt 8.23.2. Bei der lokalen Prüfung lagen alle installierten Kopien außerhalb der gemeldeten Versionsbereiche. Der Status auf GitHub hängt vom Stand des jeweiligen Hauptzweigs ab.

Geprüft wurden die Lockfiles und die tatsächlich installierten Pakete mit `npm ls`, den von GitHub gemeldeten Versionsbereichen und `npm audit`. Beide Audits meldeten null Schwachstellen. In Browsercraft bestand zusätzlich `npm audit --omit=dev`. Die frische Installation mit leerem Cache, gesperrtem SSH und ohne Electron-Binärdownload lieferte die geprüften Framework-Dateien. Unter Node 26 bestanden in isolierten Kopien folgende Prüfungen.

- In slop3.js liefen `npm run check` mit 88 Tests und den Einzelimport-Bundles sowie `npm pack --dry-run` erfolgreich.
- In Browsercraft bestanden `npm run build`, `npm run build:server`, `npm run build:desktop` und 231 Tests in 44 Dateien. Die Builds umfassen die Typ- und Kernprüfung. Für die Desktop-Ausgabe wurden keine Installationsarchive erstellt.
- Der lokale WebSocket-Test an `/live` prüfte Textübertragung, Ping/Pong und das reguläre Schließen vor und nach dem Wechsel. Der Desktop-Packager ließ sich importieren. Prozessstart und Dateimuster funktionierten. Vite lieferte Startseite und Einstiegsmodul mit HTTP 200, lud das Benchmark-Modul und bündelte die Torbogen-Szene.

Die SHA-256-Prüfsummen beziehen sich jeweils auf `package-lock.json`. Der lokale Browsercraft-Stand enthielt bereits den Git-Verweis auf slop3.js.

| Projekt und Stand | SHA-256 |
| --- | --- |
| [slop3.js vor dem Update](https://github.com/frankhildebrandt/slop3.js/blob/0031224581d367459227eeb7694e3e5e0377a631/package-lock.json) | `e2e4490e38a8c927c634573b0d0bf7625fc7b649ff3e3d74bb01884d891508c1` |
| [slop3.js nach dem Update](https://github.com/frankhildebrandt/slop3.js/blob/90d7199c717fd308c2572db75e456eae779996c4/package-lock.json) | `0a26513efd11ef4b8986d14e30a01652a2889fbff84da5d179883138657a8edd` |
| Browsercraft lokal vor dem Update auf Basis von `32c2d2ad` | `10a6d0ae81793c42ea44ccca38791281a08c2fe3fd6a6c7fc7f56b43938de1dc` |
| [Browsercraft lokal nach dem Update](../package-lock.json) | `7a068224d7dafa4e9e69ced70edfeb3d5b0c5362eaa8f3b2b73b367b580b0098` |

## Geometrie und Licht in slop3.js

Am 13. Dezember 2026 bestand [slop3.js 0.2.0](https://github.com/frankhildebrandt/slop3.js/commit/0031224581d367459227eeb7694e3e5e0377a631) den Paketcheck mit 88 Tests in 14 Dateien, der Typprüfung aller Beispiele und den Bundle-Tests. `npm pack --dry-run` enthielt die neuen Module, Deklarationen und Beispiele. In einem isolierten Projekt mit dem installierten Paket ließen sich die drei CPU-Beispiele mit ES2022 ohne Three.js, DOM- oder WebGPU-Typen kompilieren und unter Node ausführen. Die Stufe mit verdeckter Unterseite lieferte im simulierten WebGPU-Pass zehn Dreiecke mit einem Zeichenaufruf.

Die minifizierten Einzelimporte im Vite-Test belegten mit gzip 999 Byte für `SurfaceBuffer` mit eigenen Würfelflächen, 679 Byte für die Lichtverwaltung und 515 Byte für beide Geometriefunktionen zusammen. Beim Import des Browsercraft-Adapters blieben aus dem Framework nur der Oberflächenpuffer und die Berechnung der Begrenzungsbox im Bundle. Die Größen sind Messwerte für separate Testanwendungen.

Der Vergleich mit dem Stand vor der Auslagerung verwendete für jede der 784 Atlaspositionen einen Quader und ein Dreieck mit eigenen UVs. Positionen, Begrenzungsboxen, Normalen, Farben, UVs, Indizes und die für WebGPU gepackten Vertices waren identisch. Auch die Normalen von 1.000 deterministisch erzeugten Dreiecksnetzen und die Rangfolge, Belegung und Gewichte bei 1.000 Lichtwechseln stimmten überein. Der Vergleich prüfte CPU-Daten. Es gab für diesen Schritt keinen neuen Bildvergleich auf der GPU.

Das Browsercraft-Lockfile ließ sich mit leerem npm-Cache und gesperrtem SSH-Zugriff installieren. Der installierte Agentenkatalog enthält zehn Module. Die drei neuen Beispiele stimmen mit der Ausgabe von `slop3 show` überein.

In Browsercraft bestanden die Kern- und Typprüfung, Client- und Server-Build und `git diff --check`. Die Auswahl zu Meshing, Fernansicht, Licht und WebGPU bestand mit `--maxWorkers=1` alle 454 Tests in 53 Dateien. Bei paralleler Ausführung überschritt die regionale Kartenübersicht zweimal das Zeitlimit von fünf Sekunden. Einzeln und seriell bestand sie mit unverändertem Zeitlimit. Acht Prüfungen der Holzvarianten erwarten jetzt das bereits verwendete Lichtprofil der Papierlaterne mit Licht im Glas. Die Blockdefinitionen blieben unverändert.

## slop3.js-Auslagerung

Am 13. Dezember 2026 wurde [slop3.js 0.1.0](https://github.com/frankhildebrandt/slop3.js/commit/db118c998a25fba65e91901c277eb9d50c098a53) in einem frischen Klon mit `npm ci` und `npm run check` geprüft. Die 66 Tests decken die öffentlichen Importpfade, die Beispiele des Agentenkatalogs, Sichtprüfung, Speicherverwaltung, Vertexformat und Three.js-Adapter ab. Ein leeres Projekt konnte das Git-Paket ohne Three.js installieren und die JSON-Rezepte lokal abrufen. Eine Installation aus dem Browsercraft-Lockfile mit leerem Cache und deaktiviertem SSH funktionierte ebenfalls.

Der Bundle-Test erzeugte pro Import eine eigene minifizierte Vite-Anwendung. Die gzip-Größen betrugen 378 Byte für `Frustum`, 454 Byte für `RangePool`, 802 Byte für `VoxelVertices` und 2.340 Byte für `MeshBatches`. Der Test prüft die enthaltenen Module. Der Einzelimport von `RangePool` schloss die beiden anderen Bereichshelfer aus. Die Three.js-Adapter messen nur ihren eigenen Anteil mit externem Three.js. Der [native Geländepfad](ARCHITECTURE.md#natives-webgpu-gelände) wurde im Client-Build als separates Modul von 10,01 kB gzip ausgegeben.

Das installierte [WebGPU-Beispiel](https://github.com/frankhildebrandt/slop3.js/blob/db118c998a25fba65e91901c277eb9d50c098a53/examples/webgpu-batches.ts) zeichnete in WebKit ohne Three.js zwei Dreiecke mit einem Aufruf. Ein GPU-Readback bestätigte die beiden farbigen Flächen und den schwarzen Zwischenraum. Es gab keine WebGPU-Validierungsfehler.

Für den Messflug über Morgenbucht wurden die SHA-256-Werte jeder Variante vor und nach der Auslagerung verglichen. Im ersten Lauf stimmten 480 von 480 Bildern des Standardpfads und 479 von 480 Bildern des nativen Pfads überein. Die Abweichung im 95. Bild trat in zwei Wiederholungen und im abschließenden Lauf mit separatem Modul nicht mehr auf. Zuletzt stimmten bei 1920 × 1080 Pixeln und „Realistisch“ alle 960 Bilder mit ihrer jeweiligen Referenz überein. Die bekannten [Unterschiede zwischen den beiden Renderern](#bildvergleich-und-wechsel-der-engine) bestehen weiterhin.

In Browsercraft bestanden 156 Tests in 32 Dateien sowie `npm run build` mit TypeScript und Kernprüfung, `npm run build:server` und `git diff --check`.

## Natives WebGPU-Gelände

Am 13. Dezember 2026 lief der [Geländetest](werkstatt.md#natives-webgpu-gelände-testen) in Electron 45.5.0 auf dem Apple M5 Pro. Der Messflug über Morgenbucht verwendete „Realistisch“, 1920 × 1080 Pixel, bewölkten Himmel, 64 Meter Detailsicht, Standard-LOD und 418 vorgeladene Spalten. In sechs Paaren wechselte die Startreihenfolge. Pro Lauf folgten auf den Aufwärmflug 480 Messbilder mit GPU-Abgleich nach jeweils 16 Bildern. Beide Varianten verwendeten das reguläre Lichtfeld und Vertex Pulling.

| WebGPU-Pfad | CPU bis zur Übergabe | Spanne der Laufmittel | CPU P95 | Bildzeit inkl. GPU-Abgleich | Aufrufe Hauptbild / Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| Three.js r183 | 0,556 ms | 0,493–0,773 ms | 1,55 ms | 1,231 ms | 55 / 24 |
| [Natives Gelände](ARCHITECTURE.md#natives-webgpu-gelände) | 0,463 ms | 0,419–0,585 ms | 1,60 ms | 1,222 ms | 42 / 17 |

CPU- und Bildzeit sind die Mediane der ungerundeten Laufmittel. Der Median der CPU-Zeit sank um 16,8 Prozent. Vier von sechs Paaren zeigten einen CPU-Vorteil, alle sechs nativen Laufmittel blieben unter 0,6 ms. Der Median der sechs CPU-Perzentile P95 stieg leicht. Die Bildzeiten überlappten deutlich. Die Differenz von 0,8 Prozent belegt keinen stabilen Durchsatzgewinn. Die Bildzeit umfasst CPU und GPU einschließlich Wartezeiten und ist keine isolierte GPU-Messung.

Alle zwölf Läufe zeichneten im Mittel 214.425 Dreiecke im Hauptbild und 106.540 in der Spiegelung. Pro simulierter Sekunde wurden die Schatten 13,8-mal und die Spiegelung 14,8-mal aktualisiert.

### Bildvergleich und Wechsel der Engine

In Electron wurden getrennt von der Zeitmessung jedes zwanzigste Bild der Route und damit 24 Bildpaare in voller Auflösung verglichen. Von 49.766.400 Pixeln stimmten 99,576 Prozent in allen vier Kanälen exakt überein. Bei 1.275 Pixeln wich mindestens ein Kanal um mehr als eine Stufe ab, bei 479 um mehr als fünf Stufen. Einzelne Unterschiede an Kanten waren deutlich größer. Schwarze Flächen am Übergang zur Fernsicht ließen sich durch die Reihenfolge der Texturabfragen beheben.

Im System-WebKit meldete der strenge SHA-256-Vergleich mit `--webgpu --native-terrain --check-pixels` für alle 480 Bilder Unterschiede und lieferte wie vorgesehen Status 1. Hinzu kamen 36 Ansichten aus Grafikschau, Wasserlicht, Seegang, Messflug und Fackelgang. Insbesondere bei Kino mit MSAA sind noch Unterschiede sichtbar. Der native Pfad bleibt optional.

Am Torbogen wurden eine Spalte ersetzt, die gesamte Szene sechsmal entladen und neu bestückt und zweimal zu WebGL 2 und zurück gewechselt. In allen 17 Zuständen je Variante stimmten die Dreieckszahlen überein. In beiden WebGPU-Pfaden gab es keinen Aufruf von `copyBufferToBuffer`.

## WebGPU unter 0,6 ms CPU-Zeit im Messflug

Am 13. Dezember 2026 lief der [Messflug über Morgenbucht](werkstatt.md#webgl-2-und-webgpu-vergleichen) auf dem Apple M5 Pro in Electron 45.5.0 mit Hardwarebeschleunigung. Jeder der sechs Durchgänge enthielt die drei Varianten in einer anderen Reihenfolge. Pro Variante und Durchgang gab es ein frisches Fenster, einen Aufwärmflug und 480 Messbilder. GPU-Abgleich nach jeweils 16 Bildern, „Realistisch“, 1920 × 1080 Pixel, Standard-LOD, 64 Meter Detailsicht, 418 Spalten, Wolken, Vertex Pulling und keine Render-Bundles.

| Variante | CPU bis zur Übergabe | Spanne der Laufmittel | Läufe unter 0,6 ms | CPU P95 | Bildzeit inkl. GPU-Abgleich |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ausgangsstand | 0,722 ms | 0,601–0,793 ms | 0/6 | 1,85 ms | 1,276 ms |
| [Optimierter Renderer](ARCHITECTURE.md#grafikprofile-und-bildeffekte) | 0,598 ms | 0,581–0,693 ms | 5/6 | 1,70 ms | 1,222 ms |
| Optimiert mit experimentellem Wasm-Lichtfeld | 0,509 ms | 0,474–0,563 ms | 6/6 | 1,10 ms | 1,217 ms |

CPU- und Bildzeit sind die Mediane der ungerundeten Laufmittel. P95 ist der Median der sechs 95. Perzentile der CPU-Einzelwerte. Die CPU-Zeit umfasst den Aufruf der Szene bis zur Übergabe der Befehle, einschließlich Lichtberechnung und aller Spitzen. Sie sank im Spielcode um 17,2 Prozent, die Bildzeit um 4,3 Prozent. Über alle 2.880 Messbilder je Variante betrug das arithmetische Mittel 0,707 ms vor dem Umbau, 0,611 ms im optimierten Spiel und 0,517 ms im Wasm-Versuch. Der höchste CPU-Einzelwert sank von 16,4 auf 3,4 ms. Beim [vorherigen Desktop-Vergleich](#webgl-2-und-webgpu-nach-dem-desktop-build) lag der Ausgangsstand noch bei 0,95 ms. Für die Einsparung zählt die zeitnah abwechselnd gemessene Referenz. Der Messflug erfasst keine vollständige Spielschleife und keine Bildschirmausgabe.

In allen 18 Läufen waren es pro Hauptbild durchschnittlich 55 Zeichenbefehle und 214.425 Dreiecke. Pro simulierter Sekunde gab es 13,8 Schatten- und 14,8 Spiegelaktualisierungen. In einer getrennten Zählung sank die Zahl der Aufrufe von `RenderObjects.get` von 21.880 auf 15.190. Für die Texturen fielen 161 statt 2.431 Schreibvorgänge an, für Puffer 15.654 statt 18.048. Die unveränderlichen Baumtransformationen allein ersparten 2.392 Pufferuploads. Die Zahl der nativen Zeichenbefehle blieb bei 32.893. Die Tabelle zeigt die abschließende Serie mit expliziter Freigabe der Baumpuffer beim Modellwechsel. In der vorherigen Serie mit demselben Messaufbau lagen die CPU-Mediane bei 0,789, 0,573 und 0,513 ms. Über beide Serien blieb das optimierte Spiel in 10 von zwölf Läufen unter 0,6 ms.

### WebAssembly für das Lichtfeld

Der getrennte Prototyp beschleunigt die Ausbreitung des Lichts in einem 64³-Volumen. Er kopiert die dichten Teile der Blockspalten in den Wasm-Speicher. Bei anderen Zellen fragt er den vorhandenen Blockleser ab. Die Laufzeit der Lichtphase in Electron sank im Median von 0,110 auf 0,060 ms pro Bild. Die gesamte Bildzeit unterschied sich vom optimierten TypeScript-Stand um 0,004 ms. Die Laufmittel überlappen.

Ein separater CPU-Test in Node 26.15.0 wiederholte alle 37 Lichtfelder des Flugs. In sieben warmen Runden brauchte der Spielcode im Median 26,50 ms pro Flug. Die auf 64³ spezialisierte TypeScript-Variante mit kopierten Spalten brauchte 20,13 ms und der Wasm-Kern mit diesem Datenlayout 8,21 ms. Die Zeiten enthalten Quellübergabe, Spaltenkopien und bei Wasm die Rückkopie der Ergebnisse. Erstinitialisierung und GPU-Upload liegen außerhalb dieses Tests. Alle 38.797.312 RGBA-Bytes je Variante stimmten überein.

Der Messflug berechnet das Licht synchron. Im Spiel übernimmt das üblicherweise ein Worker. Der Versuch reserviert 32 MiB und unterstützt nur 64³, während das Spiel auch 128 × 64 × 128 und 192 × 64 × 192 anbietet. Deshalb bleibt der Wasm-Kern außerhalb des Spielcodes. Der Renderer nutzt weiterhin Three.js und TypeScript.

### Bildvergleich nach der CPU-Optimierung

Die erste Variante zum Wiederverwenden von Tiermodellen veränderte in System-WebKit 273 Bilder. Three.js hatte die Pose je Skelett und Animationsframe zwischengespeichert. Mit einer neuen Skelettinstanz beim Wechsel stimmten alle 480 Full-HD-Bilder mit der vor der Optimierung gespeicherten Referenz überein, auch im separaten Wasm-Versuch. In Electron stimmten vor der Ergänzung zur Speicherfreigabe 480 Bilder überein. Bei der letzten Auslesung waren im optimierten Spiel 479 von 480 Bildern und im Wasm-Versuch 480 von 480 Bildern identisch zur Referenz. Das abweichende Bild 95 lieferte auch bei einer Wiederholung des unveränderten Ausgangsstands einen anderen Hash. Ein separater Electron-Bildvergleich wartete vor jedem Aufruf auf `requestAnimationFrame`. Damit waren beim optimierten Spiel und beim Wasm-Versuch jeweils alle 480 Bilder bytegenau gleich zum ebenso getakteten Ausgangsstand. Die Zeitmessungen liefen unverändert ohne diese Wartezeiten.

Alle 36 weiteren Referenzbilder aus Grafikschau, Wasserlicht, Seegang, Messflug und Fackelgang waren pixelgleich. Am Torbogen stimmten für die direkte Ausgabe und Vertex Pulling jeweils alle 17 Aufnahmen mit dem früheren Stand überein. Der Test umfasst den Austausch einzelner Spalten, das vollständige Entladen und Wiederaufbauen sowie zwei Enginewechsel.

## WebGL 2 und WebGPU nach dem Desktop-Build

Am 13. Dezember 2026 haben wir nach dem Neubau der macOS-App auf dem Apple M5 Pro den [Messflug über Morgenbucht](werkstatt.md#webgl-2-und-webgpu-vergleichen) in zwei Laufzeiten wiederholt. Die Electron-Messung verwendete die Version 45.5.0 der App mit Chromium 156.0.8078.109. Ein separates Testfenster pro Flug lud die gebündelte Werkstattszene und die Medien aus dem neuen App-Paket. Der Test bestätigte Hardwarebeschleunigung für WebGL 2 über ANGLE Metal und für WebGPU über den Apple-Adapter. Für den Vergleich mit [früheren Messungen](#webgl-2-und-webgpu-nach-der-pipeline-optimierung) lief dieselbe Szene zusätzlich in System-WebKit.

Pro Laufzeit wechselte in fünf Paaren die Startreihenfolge der Engines. „Realistisch“, 1920 × 1080 Pixel, bewölkter Himmel, 64 Meter Detailsicht, Standard-LOD und 418 vorgeladene Spalten waren fest vorgegeben. Auf den Aufwärmflug folgten jeweils 480 Messbilder mit GPU-Abgleich alle 16 Bilder. WebGPU verwendete [Vertex Pulling](#vertex-pulling-für-gelände) ohne Render-Bundles.

| Laufzeit | Engine | Bildzeit | Spanne der Laufmittel | CPU bis zur Übergabe | davon Zeichnen inkl. Schatten | P95 der Blockmittel |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Electron 45.5.0 | WebGL 2 | 2,00 ms | 1,96–2,25 ms | 0,60 ms | 0,32 ms | 2,99 ms |
| Electron 45.5.0 | WebGPU | 1,40 ms | 1,33–1,44 ms | 0,95 ms | 0,58 ms | 1,65 ms |
| System-WebKit | WebGL 2 | 2,66 ms | 2,61–2,77 ms | 0,85 ms | 0,40 ms | 3,75 ms |
| System-WebKit | WebGPU | 1,78 ms | 1,76–1,87 ms | 1,31 ms | 0,74 ms | 2,50 ms |

Bild- und CPU-Zeiten sind Mediane der fünf Laufmittel. Für das 95. Perzentil haben wir pro Lauf die 30 Blockmittel ausgewertet und aus den fünf Perzentilen den Median gebildet. WebGPU brauchte in allen zehn Paaren weniger Zeit pro Bild. In Electron sank die Bildzeit um 30,0 Prozent, in System-WebKit um 33,1 Prozent. Das entspricht 42,9 beziehungsweise 49,4 Prozent mehr Renderdurchsatz. Die CPU benötigte pro Bild bis zur Übergabe jedoch 0,35 beziehungsweise 0,46 ms länger.

Im Hauptbild zeichnete WebGL 2 im Mittel 219.656 Dreiecke mit 92 Zeichenbefehlen und WebGPU 214.425 mit 55. WebGPU prüft die Begrenzungsquader der Geländeabschnitte zusätzlich gegen das Sichtfeld und fasst passende Abschnitte zusammen. Beide Engines erneuerten Sonnenschatten 13,8-mal und Spiegelungen 14,8-mal pro simulierter Sekunde. Die grafischen Verfahren der Engines unterscheiden sich trotz gleicher Einstellungen.

Die Bildzeit enthält den Abgleich mit der GPU. WebGL 2 liest dafür ein Pixel aus, WebGPU wartet auf den Abschluss der Warteschlange. Die CPU-Zeit bis zur Übergabe ist bereits in der Bildzeit enthalten. Die Messung erfasst den Renderer ohne laufende Spielsimulation, Nachladen von Spalten und Bildschirmausgabe. Sie erlaubt keine direkte Vorhersage der Spiel-FPS.

## Vertex Pulling für Gelände

Am 13. Dezember 2026 haben wir den direkten WebGPU-Pfad, die Geländebatches mit Indexcache und [Vertex Pulling](werkstatt.md#vertex-pulling-testen) in System-WebKit auf dem Apple M5 Pro verglichen. Fünf Durchgänge mit wechselnder Reihenfolge enthielten je einen Flug pro Variante. Morgenbucht lief mit „Realistisch“, 1920 × 1080 Pixeln, 418 vorgeladenen Spalten, 64 Metern Detailsicht, Standard-LOD und bewölktem Himmel. Nach dem Aufwärmen folgten jeweils 480 Messbilder mit GPU-Abgleich alle 16 Bilder. Render-Bundles waren aus.

| WebGPU | Bildzeit | Spanne | CPU bis zur Übergabe | Zeichnen inkl. Schatten | Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direkte Ausgabe | 1,90 ms | 1,81–2,08 ms | 1,62 ms | 0,98 ms | 0,14 ms |
| Batches mit Cache | 1,88 ms | 1,83–1,89 ms | 1,32 ms | 0,77 ms | 0,12 ms |
| Vertex Pulling | 1,78 ms | 1,77–1,82 ms | 1,24 ms | 0,74 ms | 0,11 ms |

Die Tabelle zeigt die Mediane der Laufmittel. Vertex Pulling erzielte in allen fünf Durchgängen die kürzeste Bildzeit. Im Median lag sie 5,3 Prozent unter den Batches mit Cache und 6,3 Prozent unter der direkten Ausgabe. Die CPU-Zeit bis zur Übergabe sank gegenüber dem Cache in drei der fünf Durchgänge, im Median um 6,1 Prozent. Die Bildzeit enthält den GPU-Abgleich und erlaubt keine Aussage über die isolierte GPU-Zeit.

### GPU-Befehle und Schreibvorgänge

Separat von den Zeitmessungen haben wir `copyBufferToBuffer`, `queue.submit`, die Schreibvorgänge für die [Bereichstabelle](ARCHITECTURE.md#vertex-pulling) und die nativen Zeichenbefehle gezählt. Die 41.005 sichtbaren Abschnitte folgten in allen 708 Kameradurchgängen derselben Reihenfolge wie beim bisherigen Batching. Die 137.279.238 Dreiecke stimmen auch mit dem direkten Pfad überein.

| Messflug | Zeichenbefehle | GPU-Kopien | GPU-intern kopiert | Übergaben an die GPU | CPU-Schreibvorgänge für die Tabelle |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direkte Ausgabe | 62.687 | 0 | 0 | 1.190 | 0 |
| Batches mit Cache | 32.901 | 14.538 | 269,19 MB | 1.876 | 0 |
| Vertex Pulling | 32.901 | 0 | 0 | 1.190 | 1.263 mit 3,09 MB |

Die zwei Aufrufe von `queue.writeBuffer` für Indexdaten im Messflug entsprachen exakt den beiden neu eingefügten Abschnitten mit 1.140 und 3.912 Indizes. Zusammen waren das 20.208 Byte. Für bereits vorhandene Abschnitte wurden keine Indizes erneut hochgeladen. Die Tabelle enthält die zusätzlichen Schreibvorgänge für die Bereichslisten separat.

Bei ruhender Kamera am Steg mit 81 vorgeladenen Spalten entfielen die letzten 53 GPU-Kopien. Vertex Pulling schrieb dabei 541 Bereichstabellen mit zusammen 2,16 MB. Die Tabellen entstehen auch dann, wenn die Kamera stillsteht. Im Vertexshader entfällt die gemeinsame Nutzung von Vertices durch benachbarte Dreiecke. Für ein Viereck verarbeitet er sechs Dreiecksecken.

Die Indizes benötigen je Seite 3 MiB und die Tabelle 140 KiB, jeweils auf CPU und GPU. Gegenüber den drei Zielbereichen des Cache-Verfahrens entfallen bei drei Seiten rund 44,2 MiB reservierte Pufferkapazität. Den physischen Speicherverbrauch haben wir nicht gemessen.

### Bildtreue beim Vertex Pulling

Beim ersten Versuch wichen in 24 gleichmäßig verteilten Full-HD-Bildern 39.187 von 49.766.400 Pixeln von der Cache-Variante ab (0,079 Prozent). Seit der Vertexshader [beide Matrizen lokal bindet](ARCHITECTURE.md#vertex-pulling), sind auch diese 24 Bilder pixelgleich. Die Zeitmessungen oben stammen aus dem ersten Versuch.

Am 13. Dezember 2026 prüften wir die Korrektur auf demselben M5 Pro in System-WebKit. Der [Bildvergleich](werkstatt.md#webgpu-bilder-pixelgenau-vergleichen) erfasste direkt nach dem Zeichnen die RGBA-Bytes jedes Bildes ohne Toleranz. Alle 480 SHA-256-Werte des Messflugs stimmten mit der frischen direkten WebGPU-Ausgabe und der vor der Änderung gespeicherten Referenz überein. Mit zusätzlichen Render-Bundles stimmten ebenfalls alle 480 Bilder. Die separate Befehlszählung bestätigte 32.901 Zeichenbefehle, 137.279.238 Dreiecke und keinen Aufruf von `copyBufferToBuffer`. Die Reihenfolge der Abschnitte blieb in allen 708 Kameradurchgängen erhalten.

Ein weiterer Lauf mit 960 × 540 Pixeln als Basisgröße verglich nacheinander alle fünf Grafikprofile von `reduced` bis `insane`. Bei den jeweiligen internen Auflösungen von 595 × 334 bis 2880 × 1620 Pixeln stimmten pro Profil alle 64 Bilder exakt überein.

Alle 36 weiteren Ansichten aus Grafikschau, Wasserlicht, Seegang, Messflug und Fackelgang waren pixelgleich. Am Torbogen stimmten alle sieben Aufnahmen einschließlich Spaltentausch, vollständigem Entladen und Wiederaufbau sowie zwei Enginewechseln überein. Hier muss die Aufnahme vor dem Warten auf die GPU-Warteschlange erfolgen. Im ursprünglichen Prüfskript lieferte das spätere Auslesen gelegentlich eine schwarze Fläche oder ein früheres Bild.

In drei zusätzlichen Messpaaren ohne Bildauslese lag die Bildzeit im Median der Laufmittel vor der Korrektur bei 1,90 ms (1,77–1,92 ms) und danach bei 1,91 ms (1,81–1,95 ms). Für die CPU bis zur Übergabe waren es 1,50 ms (1,27–1,52 ms) und 1,58 ms (1,37–1,66 ms). Aus diesen drei Paaren lässt sich angesichts der Streuung keine belastbare Änderung der Bildzeit ableiten.

### WebGPU-Standard im Spiel und in der Werkstatt

Am 13. Dezember 2026 haben wir auf dem M5 Pro in System-WebKit den [Messflug mit `--webgpu --check-pixels`](werkstatt.md#webgpu-bilder-pixelgenau-vergleichen) ohne Angabe eines Geländepfads wiederholt. Alle 480 Full-HD-Bilder stimmten mit der direkten WebGPU-Referenz und dem vorherigen Lauf mit ausdrücklich gewähltem Vertex Pulling überein. Vier Kurzläufe am Torbogen bestätigten die Zuordnung der Optionen. Der Standard und `--vertex-pulling` meldeten jeweils `"pull"`, `--direct-terrain` meldete `false` und `--terrain-batches` meldete `true`.

Den Aufruf des Spiels ohne Optionen prüften wir mit 17 Aufnahmen am Torbogen. Nach dem Entfernen und Wiedereinsetzen der mittleren Spalte folgten sechs vollständige Entlade- und Aufbauzyklen sowie zwei Wechsel über WebGL 2 zurück zu WebGPU. Alle Bilder und Dreieckszahlen entsprachen der direkten Referenz. Im Standardlauf gab es keinen Aufruf von `copyBufferToBuffer`.

## Weniger GPU-Kopien beim Gelände

Am 13. Dezember 2026 haben wir die [WebGPU-Geländebatches](werkstatt.md#geländeabschnitte-zusammen-zeichnen) vor und nach der [Wiederverwendung der Indexdaten](ARCHITECTURE.md#statische-geometrie-gemeinsam-zeichnen) verglichen. System-WebKit auf dem Apple M5 Pro zeichnete Morgenbucht mit „Realistisch“, 1920 × 1080 Pixeln, 64 Metern Detailsicht, Standard-LOD und bewölktem Himmel. Der Flug lud 418 Spalten vor, die feste Ansicht am Steg 81. Jeder Lauf umfasste nach dem Aufwärmen 480 Messbilder mit GPU-Abgleich alle 16 Bilder. Render-Bundles waren bei den Messungen aus.

### Kopierbefehle und Datenmenge

In separaten Durchläufen zählten wir die Aufrufe von `GPUCommandEncoder.copyBufferToBuffer` und summierten ihre Größen. Die Werte beschreiben Kopien innerhalb der GPU. Der direkte WebGPU-Pfad benötigte im Flug keine solchen Kopien.

| Ansicht | Kopien vorher | Kopien jetzt | Rückgang | Daten vorher | Daten jetzt |
| --- | ---: | ---: | ---: | ---: | ---: |
| Messflug | 41.005 | 14.538 | 64,5 % | 707,56 MB | 269,19 MB |
| Steg | 24.232 | 53 | 99,8 % | 503,76 MB | 1,37 MB |

Im Flug sank die kopierte Datenmenge um 62,0 Prozent. Die Zahl der zusätzlichen Aufrufe von `GPUQueue.submit` für die Kopien fiel von 708 auf 686, am Steg von 541 auf einen. Die drei Kamerabereiche kosten je Seite gegenüber dem vorigen Versuch zusätzlich 4 MiB GPU-Puffer und 5 MiB CPU-Array. Bei den drei Seiten des Flugs sind das zusammen 27 MiB zusätzliche Pufferkapazität. Der tatsächliche physische Speicherverbrauch wurde nicht gemessen.

### Bildzeit und Bildtreue

Für die Zeitmessung liefen fünf Messpaare ohne Befehlszähler mit wechselnder Startreihenfolge. Die Tabelle zeigt die Mediane der Laufmittel im Flug. Die Bildzeit umfasst den GPU-Abgleich.

| Geländebatches | Bildzeit | Spanne | CPU bis zur Übergabe | Zeichnen inkl. Schatten | Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| Vorher | 1,90 ms | 1,81–1,96 ms | 1,46 ms | 0,85 ms | 0,14 ms |
| Mit Wiederverwendung | 1,84 ms | 1,81–1,85 ms | 1,25 ms | 0,71 ms | 0,13 ms |

Vier der fünf Paare waren mit Wiederverwendung schneller. Im Median sank die Bildzeit um 3,2 Prozent, die CPU-Zeit bis zur Übergabe um 14,4 Prozent. Die Streuung der Laufmittel ist größer als der Unterschied bei der Bildzeit.

Eine zweite Reihe mit fünf neuen Messpaaren unter denselben Bedingungen verglich den direkten WebGPU-Pfad mit den optimierten Batches. Die Mediane beziehen sich jeweils auf diese zweite Reihe.

| WebGPU | Bildzeit | Spanne | CPU bis zur Übergabe | Zeichnen inkl. Schatten | Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| Einzeln | 1,78 ms | 1,65–1,89 ms | 1,39 ms | 0,85 ms | 0,12 ms |
| Optimierte Batches | 1,86 ms | 1,78–1,89 ms | 1,35 ms | 0,75 ms | 0,13 ms |

Die CPU-Zeit fürs Zeichnen sank um 11,8 Prozent. Die gesamte Bildzeit lag mit Batches viermal höher und einmal gleichauf. Im Median stieg sie um 4,5 Prozent. Deshalb blieb damals der direkte Pfad im Spiel voreingestellt. Später übernahm [Vertex Pulling](#webgpu-standard-im-spiel-und-in-der-werkstatt) diese Rolle.

Die Reihenfolge der Geländeabschnitte und die 32.901 nativen Zeichenbefehle mit 137.279.238 Dreiecken blieben über alle 708 Kameradurchgänge erhalten. Die RGBA-Prüfsummen aller 480 Bilder stimmten mit der direkten Ausgabe überein, auch bei gleichzeitiger Verwendung von Render-Bundles. Weitere 36 Vergleichsbilder sowie sieben Kontrollen beim Spaltentausch, beim Neuladen der Landschaft und beim Enginewechsel waren pixelgleich.

## Gemeinsame Zeichenbefehle für Gelände

Am 12. Dezember 2026 haben wir die [WebGPU-Batches](werkstatt.md#geländeabschnitte-zusammen-zeichnen) mit dem direkten WebGPU-Pfad verglichen. In System-WebKit auf dem Apple M5 Pro flogen beide durch Morgenbucht mit „Realistisch“, 1920 × 1080 Pixeln, 418 vorgeladenen Spalten, 64 Metern Detailsicht, Standard-LOD und bewölktem Himmel. Die Startreihenfolge wechselte zwischen fünf Messpaaren. Pro Lauf folgten auf den Aufwärmflug 480 Bilder mit GPU-Abgleich alle 16 Bilder. Render-Bundles waren in beiden Varianten aus.

| WebGPU | Bildzeit | Spanne | CPU bis zur Übergabe | Zeichnen inkl. Schatten | Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| Einzeln | 1,66 ms | 1,62–1,78 ms | 1,36 ms | 0,81 ms | 0,13 ms |
| Zusammen | 1,75 ms | 1,65–1,78 ms | 1,26 ms | 0,71 ms | 0,10 ms |

Die CPU benötigte in allen fünf Paaren weniger Zeit. Im Median der Laufmittel sank die CPU-Zeit bis zur Übergabe um 7,4 Prozent und die Zeit fürs Zeichnen um 12,3 Prozent. Die gesamte Bildzeit einschließlich GPU-Abgleich stieg im Median um 5,4 Prozent. Nur ein Paar war mit Batches insgesamt schneller. Der Versuch bleibt deshalb gezielt einschaltbar. Der Benchmark misst weder die isolierte GPU-Zeit noch die Bildrate des laufenden Spiels.

### Zeichenbefehle und Sichtbarkeit

Eine separate Zählung der nativen Befehle über alle 480 Bilder ergab 47,5 Prozent weniger Draws. Die Zahl der Dreiecke stimmte in jedem einzelnen Kameradurchgang überein. Alle 480 Full-HD-Bilder waren im SHA-256-Vergleich der RGBA-Daten pixelgleich.

| Durchgang | Einzeln | Zusammen | Dreiecke in beiden Varianten |
| --- | ---: | ---: | ---: |
| Hauptbild inkl. Ausgabe | 42.438 | 26.490 | 102.924.226 |
| Spiegelung | 5.792 | 2.797 | 12.571.720 |
| Schatten | 14.457 | 3.614 | 21.783.292 |
| Gesamt | 62.687 | 32.901 | 137.279.238 |

Das [Speichermodell](ARCHITECTURE.md#statische-geometrie-gemeinsam-zeichnen) verwendet mehrere Seiten. Der erste Prototyp mit einem einzigen großen Vertexpuffer kam im Hauptbild auf 48 Zeichenbefehle. Die integrierte Fassung mit getrennt freigebbaren Seiten benötigt im Mittel 55 statt 88. Beim Torbogen entfernten und ersetzten wir zuerst die mittlere Spalte, dann die gesamte Landschaft und wechselten zweimal zwischen WebGL und WebGPU. Die sieben geprüften Ansichten blieben pixelgleich. Dasselbe galt für 36 zusätzliche Vergleichsbilder aus der Grafikschau, den Wasserszenen, dem Fackelgang und dem Messflug mit Panorama-LOD. Auch beim gemeinsamen Einsatz mit `--bundles` stimmten alle 480 Bilder des Messflugs überein. Die gemeinsamen Geländezeichenbefehle selbst werden wegen ihrer wechselnden Indexbereiche nicht als Bundles gespeichert.

### WebAssembly für die Indexdaten

Für den Kopiertest haben wir die Reihenfolge und Längen von 41.005 sichtbaren Abschnitten in 4.366 zusammenhängenden Folgen aus dem Messflug aufgezeichnet. Die Indexwerte selbst wurden für den Test deterministisch erzeugt. Drei Varianten lieferten über 480 Bilder alle 176.888.982 Indexwerte in der erwarteten Reihenfolge. In neun rotierenden Messreihen mit je sechs Flügen brauchte das Kopieren pro Bild im Median in System-WebKit 27,08 µs mit neu angelegten Teilansichten, 25,35 µs mit WebAssembly und 24,65 µs mit vorbereiteten TypedArray-Ansichten.

Der Kopiertest enthält die Übergabe der Bereiche an WebAssembly. Er enthält keine GPU-Übertragung. Der integrierte Pfad lässt WebGPU die sichtbaren Indexbereiche aus einem bereits befüllten GPU-Puffer kopieren. So entfällt die erneute Übertragung von durchschnittlich 1,47 MB Indexdaten je Messbild. WebAssembly ist keine Laufzeitabhängigkeit.

## Native WebGPU-Render-Bundles

Am 12. Dezember 2026 verglichen wir in System-WebKit auf dem Apple M5 Pro den direkten WebGPU-Pfad mit dem [Bundle-Versuch der Werkstatt](werkstatt.md#native-webgpu-render-bundles-testen). In fünf Messpaaren wechselte die Startreihenfolge. Jeder Lauf über Morgenbucht verwendete „Realistisch“, 1920 × 1080 Pixel, 418 vorgeladene Spalten, 64 Meter Detailsicht, Standard-LOD und bewölkten Himmel. Auf einen Aufwärmflug folgten 480 Messbilder mit GPU-Abgleich alle 16 Bilder. Die Tabelle zeigt Mediane der Laufmittel aus derselben Messreihe.

| WebGPU | Bildzeit | Spanne | CPU bis zur Übergabe | Zeichnen inkl. Schatten | Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direkt | 1,76 ms | 1,70–1,80 ms | 1,48 ms | 0,89 ms | 0,13 ms |
| Render-Bundles | 1,72 ms | 1,63–1,78 ms | 1,39 ms | 0,81 ms | 0,12 ms |

Die CPU benötigte im Median 9,0 Prozent weniger Zeit fürs Zeichnen und 6,1 Prozent weniger Zeit bis zur Übergabe. Die gesamte Bildzeit sank um 2,3 Prozent. In vier von fünf Paaren liefen die Bundles schneller. Die Spannen überlappen sich. Aus dem Messflug lässt sich kein verlässlicher FPS-Gewinn im Spiel ableiten.

Für eine Gegenprobe wechselten wir in einem Prozess sechsmal paarweise zwischen beiden Pfaden. Im Flug sank die CPU-Zeit fürs Zeichnen im Median von 0,79 auf 0,74 ms. Mit ruhender Kamera am Steg stieg sie von 0,47 auf 0,48 ms. Dort war die gesamte Bildzeit mit Bundles in allen sechs Paaren höher, im Median 1,65 statt 1,61 ms. Die Spieluhr lief in diesen Gegenproben weiter, daher unterschieden sich die gezeichneten Dreieckszahlen leicht. Wegen der unterschiedlichen Ergebnisse je nach Kamerabewegung bleibt der Versuch auf die Werkstatt beschränkt.

### Wiederverwendung und Bildtreue

Der [Versuch](../tools/bench/render-bundles.ts) speichert einen Zeichenbefehl pro vorbereitetem Renderobjekt. Die Reihenfolge entsteht in jedem Kameradurchgang neu. Vor dem nächsten regulären Zeichenbefehl und am Ende des Durchgangs spielt WebGPU die gesammelten Bundles gemeinsam ab. Ein Wechsel von Pipeline, Bindungen, Puffern oder Zeichenbereich löst eine neue Aufzeichnung aus.

Über 480 Bilder liefen 41.565 der 62.687 Szenenbefehle über 2.477 Aufrufe von `executeBundles`. Nur zwölf Aufzeichnungen entstanden nach dem Aufwärmen neu. Eine getrennte Prüfung verglich die Reihenfolge und Parameter der Zeichenbefehle für Hauptbild, Spiegelung und Schatten. Alle stimmten überein. Die separaten Durchgänge zur Berechnung der Mipmaps zählen nicht zu den Szenenbefehlen.

Der erste Versuch mit transparentem Wasser ergab bei 279 Bildern abweichende Prüfsummen. Mit direkter Ausgabe von Wasser und Glas waren die RGBA-Daten aller 480 Full-HD-Bilder laut SHA-256 identisch. Die Anzahl der Dreiecke und die Aktualisierungsraten für Schatten und Spiegelungen blieben ebenfalls gleich.

Von 36 zusätzlichen Aufnahmen der Grafikschau, des Fackelgangs, der Wasserszenen und des Messflugs mit Panorama-LOD stimmten 35 sofort pixelgenau überein. In der Ansicht „Starkregen“ der Szene `seegang` lag der Blauwert eines Pixels um eine Stufe höher. Bei der Wiederholung mit beiden Pfaden stimmten alle sechs geprüften Seegangsbilder überein. Beim Profilwechsel zwischen „Realistisch“, reduzierter Grafik und vierfachem MSAA traten keine WebGPU-Fehler auf.

## CPU-Aufwand der WebGPU-Zeichenbefehle

Am 12. Dezember 2026 verglichen wir in System-WebKit auf dem Apple M5 Pro zwei Fassungen von WebGPU mit und ohne [Wiederverwendung vorbereiteter Renderobjekte](ARCHITECTURE.md#grafikprofile-und-bildeffekte). Beide flogen über [Morgenbucht](werkstatt.md#webgl-2-und-webgpu-vergleichen) mit „Realistisch“, 1920 × 1080 Pixeln, 418 vorgeladenen Spalten, 64 Metern Detailsicht, Standard-LOD und bewölktem Himmel. Die Startreihenfolge wechselte zwischen fünf Paaren. Nach einem Aufwärmflug folgten jeweils 480 Bilder mit GPU-Abgleich alle 16 Bilder. Die Tabelle zeigt die Mediane der Laufmittel.

| WebGPU | Bildzeit | Spanne | CPU bis zur Übergabe | Zeichnen inkl. Schatten | Spiegelung | Licht |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Vorher | 1,65 ms | 1,59–1,74 ms | 1,25 ms | 0,75 ms | 0,12 ms | 0,20 ms |
| Optimiert | 1,62 ms | 1,61–1,64 ms | 1,22 ms | 0,69 ms | 0,10 ms | 0,21 ms |

Das Zeichnen brauchte im Median 8 Prozent weniger CPU-Zeit, die Spiegelung 16,7 Prozent weniger. Die CPU-Zeit bis zur Übergabe sank um 2,4 Prozent und die Bildzeit um 1,8 Prozent. Die neue Fassung war in drei der fünf Paare insgesamt schneller. Die Spannen überschneiden sich. Aus diesem Vergleich lässt sich kein gesicherter FPS-Gewinn im Spiel ableiten. Die vorherige Fassung wurde in derselben Messreihe erneut gemessen, da ihre Laufzeiten zwischen den Sitzungen schwankten.

In einem separaten Versuch mit zwölf Flügen im selben Prozess haben wir nur die direkte Übergabe vorbereiteter Renderobjekte abwechselnd ein- und ausgeschaltet. Die CPU benötigte mit direkter Übergabe in allen sechs Paaren weniger Zeit bis zur Übergabe. Der Median sank von 1,21 auf 1,01 ms. In dieser Gegenprobe lief die Spieluhr fort, weshalb sich die Zahl der Spiegelungen und Schattenaktualisierungen zwischen den Flügen leicht unterschied.

### Zeichenbefehle und Bildtreue

Die folgenden Prüfungen liefen getrennt von der Zeitmessung. Über 480 Bilder sank die Zahl der Aufrufe von `RenderObjects.get` und `Pipelines.updateForRender` jeweils von 63.167 auf 16.604. Three.js aktualisierte die Shader-Knoten 15.729 statt 22.435 Mal. Auf der GPU blieben alle 62.687 Aufrufe von `draw` und `drawIndexed` in Reihenfolge und Parametern gleich. Davon entfielen 42.438 auf das Hauptbild einschließlich Ausgabe, 5.792 auf Spiegelungen und 14.457 auf Schatten.

Eine Zwischenfassung übersprang bei transparentem Glas 28 Befehle für die Rückseiten. Die endgültige Fassung lässt Three.js beide Seiten zeichnen. Beim Vergleich der SHA-256-Werte aller 480 Full-HD-Bilder stimmten die RGBA-Daten vor und nach der Optimierung vollständig überein.

Zusätzlich waren 36 Aufnahmen aus der Grafikschau, dem Fackelgang, den Wasserszenen und dem Messflug mit Panorama-LOD pixelgleich. Die 38 Regenvarianten der Grafikschau sowie der zweimalige Wechsel der Engine am Torbogen liefen ohne gemeldete WebGPU-Fehler.

### WebAssembly für Sichtbarkeitstests

Ein lokaler WebAssembly-Versuch verwendete 49.584 aufgezeichnete Quaderprüfungen aus 708 Kameradurchgängen. Der aus C kompilierte Wasm-Code und JavaScript verwendeten dieselben 64-Bit-Gleitkommazahlen und lieferten identische Sichtbarkeitsentscheidungen. In fünf abwechselnden Reihen kostete der gepackte Test einschließlich Kopieren der bereits transformierten Quader und der Frustumebenen sowie Auslesen der Ergebnisse im Median 1,107 µs pro Bild in JavaScript und 0,651 µs in WebAssembly. Die Ersparnis von 0,456 µs liegt unter 0,001 ms pro Bild.

Der Test umfasst weder die Vorbereitung in Three.js noch das Ausführen der WebGPU-Befehle. Das Spiel verwendet weiterhin TypeScript und berechnet die Weltkoordinaten eines unveränderten Begrenzungsquaders nur einmal. Im isolierten Wiedergabetest sank der Aufwand des bestehenden Sichtbarkeitstests damit von 9,90 auf 4,43 µs pro Bild.

## WebGL 2 und WebGPU nach der Pipeline-Optimierung

Am 12. Dezember 2026 liefen beide Engines mit demselben Entwicklungsstand auf dem Apple M5 Pro in System-WebKit. Der [Messflug über Morgenbucht](werkstatt.md#webgl-2-und-webgpu-vergleichen) verwendete „Realistisch“ bei 1920 × 1080 Pixeln, bewölktem Himmel, Standard-LOD und 64 Metern Detailsicht. Nach einem Aufwärmflug folgten pro Lauf 480 Bilder mit GPU-Abgleich alle 16 Bilder. In fünf Paaren wechselte die Startreihenfolge. Die Tabelle zeigt die Mediane der fünf Laufmittel.

| Engine | Zeit pro Bild | Spanne | CPU bis zur Übergabe | davon Zeichnen inkl. Schatten | davon Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 2,60 ms | 2,58–2,78 ms | 0,84 ms | 0,38 ms | 0,11 ms |
| WebGPU | 1,86 ms | 1,75–2,11 ms | 1,62 ms | 0,98 ms | 0,13 ms |

WebGPU brauchte in allen fünf Paaren weniger Zeit pro Bild. Im Median sank die Bildzeit gegenüber WebGL 2 um 28,5 Prozent. Das entspricht 39,8 Prozent mehr Renderdurchsatz. Die CPU benötigte unter WebGPU 0,78 ms mehr pro Bild bis zur Übergabe. Die größte Differenz entfiel mit 0,60 ms auf das Zeichnen einschließlich Schatten.

Beide Engines erneuerten Sonnenschatten 13,8-mal und Spiegelungen 14,8-mal pro simulierter Sekunde. Im Hauptbild zeichnete WebGL 2 im Mittel 219.656 Dreiecke mit 92 Zeichenbefehlen, WebGPU 214.425 mit 88. WebGPU prüft beim Gelände zusätzlich die [Begrenzungsquader](https://github.com/frankhildebrandt/slop3.js/blob/70ef7354e98554bd7f70861ada11f332688191f3/src/three/box-culling.ts) gegen das Sichtfeld. Das Profil und die Kamerafahrt sind gleich, die Zeichenbefehle unterscheiden sich.

WebGL 2 wartet beim GPU-Abgleich auf das Auslesen eines Pixels, WebGPU auf den Abschluss der Warteschlange. Die Zeiten enthalten diesen Aufwand. Die Szene lädt alle 418 Chunkspalten vorab. Simulation, Streaming und Bildschirmausgabe kommen im Spiel hinzu.

## WebGPU-Pipelines und Lichtfeld

Am 12. Dezember 2026 haben wir die vorherige WebGPU-Fassung und die optimierte Fassung in System-WebKit auf einem Apple M5 Pro verglichen. Der [Messflug über Morgenbucht](werkstatt.md#webgl-2-und-webgpu-vergleichen) nutzte das Profil „Realistisch“, 1920 × 1080 Pixel, 418 vorgeladene Chunkspalten, 64 Meter Detailsicht und Standard-LOD bei bewölktem Himmel. Auf einen Aufwärmflug folgten je 480 Messbilder mit GPU-Abgleich alle 16 Bilder. In fünf Paaren wechselte die Startreihenfolge. Die Tabelle zeigt die Mediane der fünf Laufmittel je Fassung.

| WebGPU | Zeit pro Bild | Spanne | CPU bis zur Übergabe | Zeichnen inkl. Schatten | Spiegelung | Licht |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Vorher | 3,89 ms | 3,52–4,30 ms | 2,16 ms | 1,26 ms | 0,19 ms | 0,41 ms |
| Optimiert | 1,78 ms | 1,71–1,85 ms | 1,52 ms | 0,95 ms | 0,12 ms | 0,21 ms |

Die Bildzeit sank im Median um 54,2 Prozent, die CPU-Zeit bis zur Übergabe um 29,6 Prozent. Die fünf Laufmittel betrugen vorher 3,53 / 3,98 / 4,30 / 3,89 / 3,52 ms und danach 1,78 / 1,71 / 1,78 / 1,77 / 1,85 ms. In drei von fünf Paaren halbierte sich die Bildzeit mindestens. In den übrigen beiden lag die Ersparnis bei 49,6 und 47,4 Prozent. Im Spiel kommen unter anderem Simulation, Streaming und Bildschirmausgabe hinzu.

Hauptbild und Spiegel behielten ihre durchschnittlich 88 bzw. 49 Zeichenbefehle und 214.425 bzw. 106.540 Dreiecke. Die Sonnenschatten wurden 13,8-mal und das Spiegelbild 14,8-mal pro simulierter Sekunde erneuert. Die Zeitmessung lief ohne zusätzliche Zähler.

### Ursache und Gegenproben

- In den ersten 192 Bildern mit 47 Spiegelungen sank die Zahl der Aufrufe von `createRenderPipeline` von 594 auf 1. Allein die einheitliche Farbraumangabe am [Spiegelziel](../src/render/webgpu/reflection.ts) bewirkte diesen Rückgang. Eine zusätzliche Messung der drei häufigsten Geländematerialien ergab für Boden, Wasser und Gras zusammen 4.006 statt 16.276 Aktualisierungen durch Three.js.
- In einem separaten Lauf pro Fassung erfassten WebGPU-Zeitstempel die Renderdurchgänge. Der Abstand zwischen dem Ende der Spiegelung und dem Beginn des Hauptbilds sank bei 118 Wechseln im Median von 4,38 auf 0,32 ms. Die von Renderdurchgängen belegten Zeitintervalle betrugen je Bild im Mittel 1,56 bzw. 1,46 ms. Überlappende Intervalle zählten nur einmal. Der größte Gewinn entstand durch kürzere Pausen zwischen den Durchgängen. Die Zeitstempel messen keine isolierte Shader-Rechenzeit.
- Für das [Lichtfeld](../src/render/terrain-light-field.ts) prüften wir 117 Aufbauten im Messflug mit „Realistisch“, „Kino“ und „Wahnsinn“. Sowohl der direkte Zugriff als auch die verkleinerten Spaltenkopien für den Worker ergaben bytegleiche Lichtdaten. In „Realistisch“ sank die Zahl der übertragenen Spalten über die Route von 200 auf 103. Dieser Vergleich lief in Node mit simuliertem Worker ohne Thread-Kommunikation.

### Bildvergleich

Für jedes zwanzigste Bild verglichen wir den SHA-256-Wert der RGBA-Daten. Alle 24 Full-HD-Bilder unter WebGPU stimmten überein. Die 29 Vergleichsaufnahmen umfassten die sieben Profile im Schnee, die Rückkehr zu „Realistisch“, einzelne Grafikeffekte, Gegenlicht mit Ego-Hand und MSAA, Seegang sowie Ansichten am und unter Wasser. In der Sturmaufnahme wich ein Pixel um maximal zwei von 255 Farbstufen ab. Bei der Wiederholung waren alle 29 Bilder pixelgleich.

Die Grafikschau zeichnete alle 38 Regenvarianten ohne gemeldete Shader- oder WebGPU-Fehler. Geprüft wurden außerdem der Fackelgang, fünf Panoramablicke, der zweimalige Enginewechsel am Torbogen und ein F2-Foto mit zweifacher Auflösung.

Unter WebGL 2 stimmten 23 von 24 Messbildern überein. Beim ersten Bild schlug sich die laufzeitabhängige Taktung der Wasserspiegelung im Ergebnis nieder. In einer separaten Gegenprobe mit identischer Zeitvorgabe für die Spiegelung war auch dieses Bild pixelgleich. Die regulären Messungen und das Spiel behalten die dynamische Taktung.

## WebGPU-Shader und Uniforms

Am 12. Dezember 2026 lief der [Messflug über Morgenbucht](werkstatt.md#webgl-2-und-webgpu-vergleichen) in System-WebKit auf dem Apple M5 Pro. Verglichen wurden zwei lokal gebündelte WebGPU-Fassungen mit demselben Effektumfang und dem Profil „Realistisch“. Je Fassung gab es fünf Läufe zu 480 Bildern nach einem Aufwärmflug. Die Startreihenfolge wechselte je Paar. Bei 1920 × 1080 Pixeln wartete der Test alle 16 Bilder auf die GPU. Die Tabelle zeigt die Mediane der fünf Laufmittel.

| WebGPU | Zeit pro Bild | Spanne | CPU bis zur Übergabe | davon Zeichnen inkl. Schatten | davon Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| Vorher | 3,95 ms | 3,79–4,28 ms | 2,22 ms | 1,32 ms | 0,21 ms |
| Optimiert | 3,83 ms | 3,34–4,63 ms | 2,11 ms | 1,20 ms | 0,19 ms |

Die optimierte Fassung war in drei von fünf Laufpaaren schneller. Die Unterschiede der Mediane von rund 5 Prozent bei der CPU und 3 Prozent bei der Bildzeit liegen innerhalb der Streuung der Einzelläufe. Daraus lässt sich kein gesicherter FPS-Gewinn im Spiel ableiten.

Beide Fassungen benötigten im Mittel 88 Zeichenbefehle für 214.425 Dreiecke im Hauptbild und 49 für 106.540 Dreiecke im Spiegel. Sonnenschatten wurden 13,8-mal und Spiegelungen 14,8-mal pro simulierter Sekunde erneuert. Die Bildzeit erfasst den Durchsatz einschließlich CPU und GPU. Sie ist keine isolierte GPU-Messung.

Die Zeitmessung lief ohne zusätzliche Zähler. In separaten Diagnoseläufen erfassten wir die von Three.js erzeugten Shader und die Befehle auf der WebGPU-Warteschlange. Pro Zeichenbefehl sank die Zahl der von Three geprüften Update-Knoten beim Gelände von 60 auf 8, bei Wasser von 46 auf 7, auf dem offenen Meer von 70 auf 10 und beim Gras von 35 auf 7. Über 480 Bilder sank die Zahl der `writeBuffer`-Aufrufe von 82.638 auf 16.781. Die vollständigen Uploads kleiner Gruppen erhöhten die insgesamt geschriebenen Daten von 48,7 auf 51,3 MB. Die Zahl der Zeichenbefehle über alle Durchgänge blieb mit 62.687 gleich.

Ein eigener Durchlauf verglich die RGBA-Ausgabe jedes zwanzigsten Bildes. In den 24 Full-HD-Bildern unterschieden sich 127 von 49.766.400 Pixeln um höchstens eine Stufe je 8-Bit-Kanal. Die [Grafikschau](../scenes/grafikschau.ts) lief mit allen 38 Regenvarianten, den sieben Vorgaben im Schnee und den einzelnen Oberflächeneffekten ohne gemeldete Shader- oder WebGPU-Fehler. Außerdem geprüft wurden die fünf Panoramablicke mit Bergschatten, die Unterwasseransicht, Seegang, Fackellicht und der zweimalige Wechsel der Grafik-Engine am Torbogen.

Die Grafikschau mit der Kamera „Gegenlicht“ prüfte zusätzlich die Ausrüstung mit und ohne vierfache MSAA. Eine Zwischenfassung veränderte unter „Kino“ mit MSAA die Glanzstellen auf dem Boden. Mit der ursprünglichen Abtastung von Relief und Umgebungslicht sank die Zahl abweichender Pixel bei 1280 × 720 von 14.968 auf 1.465. Abweichungen über einer Farbstufe lagen im Bereich des Wasserbeckens. Dort betrug die größte Differenz 19 von 255 Stufen je Kanal. Die erste und die wiederholte Aufnahme von „Realistisch“ im Schnee waren pixelgleich.

## WebGPU mit Wetter und Bildeffekten

Am 12. Dezember 2026 lief die [Grafikschau](../scenes/grafikschau.ts) in System-WebKit auf einem Apple M5 Pro mit WebGPU. Bei Regen zeichneten alle 38 Varianten ohne gemeldete WebGPU- oder Shaderfehler. Geprüft wurden auch die sieben Grafikstufen bei Regen und Schnee sowie die Rückkehr zu „Realistisch“. Für diese Durchgänge blieb die Renderauflösung auf 100 Prozent. Beim Schnee waren die Aufnahmen vor und nach dem Stufenwechsel zurück zu „Realistisch“ bytegleich. Die drei Gegenlichtaufnahmen mit Ego-Hand nutzten die jeweilige Profilauflösung, einschließlich vierfacher Kantenglättung mit MSAA in „Kino“.

Die Sichtprüfung umfasste Höhlenlicht im `fackelgang`, Ufer und Tauchgang in `wasserlicht`, Seegang, Wetterereignisse, Polarlicht, Figurenfarben und Gesichtsmuster. Separate Gerätetests prüften die 17 Himmelsvarianten, die beiden Flammenebenen der Handfackel und den Rauch des Dampfers. Der Messflug mit LOD „Panorama“ prüfte fünf Kameras mit Geländestrahlen, Nahdetails und Himmelslicht. Die gesonderte Szene `lod-kante` mit LOD „Hoch“ war nicht Teil der Bildprüfung.

Am Torbogen wechselte der Grafikdialog zweimal von WebGL 2 zu WebGPU und zurück. Der Test änderte Schattenauflösung, Profil, Wetter, Bloom, SMAA, Lichtausbreitung und Nahdetails. Er prüfte auch den Messweg der Grafikautomatik, Abbaurisse, Nacht, ein F2-Foto mit zweifacher Auflösung und das Entfernen des WebGPU-Canvas nach dem Wechsel.

Für die [Laufzeitmessung](werkstatt.md#webgl-2-und-webgpu-vergleichen) flogen beide Engines je dreimal über Morgenbucht. Die Reihenfolge wechselte zwischen den Paaren. Nach einem Aufwärmflug folgten je 480 Bilder bei 1920 × 1080 Pixeln mit GPU-Abgleich alle 16 Bilder. Die Szene verwendete „Realistisch“, 418 vorgeladene Chunkspalten, bewölkten Himmel, 64 Meter Detailsicht und Standard-LOD. Die Tabelle zeigt den Median der drei Laufmittel je Engine und die Spanne der Bildzeiten.

| Engine | Zeit pro Bild | Spanne | CPU bis zur Übergabe | davon Zeichnen inkl. Schatten | davon Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 2,55 ms | 2,52–2,57 ms | 0,95 ms | 0,40 ms | 0,11 ms |
| WebGPU | 3,60 ms | 3,55–4,19 ms | 1,97 ms | 1,19 ms | 0,18 ms |

Beide Engines aktualisierten den Sonnenschatten 13,8-mal und die Wasserspiegelung 14,8-mal pro simulierter Sekunde. WebGPU brauchte rund 41 Prozent mehr Zeit je Bild. Die größte Differenz der CPU-Phasen entfiel auf das Zeichnen einschließlich Schatten. Das Profil „Realistisch“ nutzt die neuen Welt- und Wettereffekte, lässt die optionalen Kinodurchgänge aber ausgeschaltet. Die Messung erfasst den Renderdurchsatz ohne Streaming, Spielsimulation und Bildschirmausgabe. Die [Unterschiede der Renderer](ARCHITECTURE.md#grafikprofile-und-bildeffekte) bleiben beim Vergleich relevant.

## WebGPU-Zeichenbefehle im Messflug

Am 12. Dezember 2026 zeichnete System-WebKit auf dem Apple M5 Pro die [Route über Morgenbucht](../scenes/messflug.ts) mit 418 vorgeladenen Chunkspalten, bewölktem Himmel, 64 Metern Detailsicht und Standard-LOD. Die neun Läufe wechselten die Reihenfolge der drei Varianten. Alle nutzten „Realistisch“, 1920 × 1080 Pixel, einen Aufwärmflug und 480 Messbilder mit GPU-Abgleich nach je 16 Bildern. Die Tabelle zeigt je Variante den Median der drei Laufmittel und die Spanne der Bildzeiten.

| Renderer | Zeit pro Bild | Spanne | CPU bis zur Übergabe | davon Zeichnen inkl. Schatten | davon Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGPU vor der Optimierung | 3,08 ms | 2,89–3,31 ms | 2,56 ms | 1,87 ms | 0,37 ms |
| WebGPU optimiert | 2,31 ms | 2,15–2,37 ms | 1,22 ms | 0,82 ms | 0,12 ms |
| WebGL 2 mit festen Geländematrizen | 2,59 ms | 2,46–2,63 ms | 0,98 ms | 0,40 ms | 0,10 ms |

WebGPU brauchte rund 25 Prozent weniger Zeit pro Bild und 52 Prozent weniger CPU-Zeit bis zur Übergabe. Alle Varianten aktualisierten pro simulierter Sekunde 13,8-mal den Sonnenschatten und 14,8-mal die Wasserspiegelung. Die Messung erfasst den [Renderdurchsatz](werkstatt.md#webgl-2-und-webgpu-vergleichen) ohne Weltladen und Bildschirmausgabe. Zum Zeitpunkt dieser Messung fehlten unter WebGPU noch Wetterpartikel, Lichtfeld und Nachbearbeitung. Die [erneute Messung](#webgpu-mit-wetter-und-bildeffekten) berücksichtigt den erweiterten Renderer.

Separate Läufe erfassten die Aufrufe an `GPUQueue` und `GPURenderPassEncoder` über alle Durchgänge einschließlich Schatten und Spiegelungen. Die Werte sind Mittel pro Bild.

| WebGPU-Aufruf | Vorher | Optimiert |
| --- | ---: | ---: |
| `writeBuffer` | 635,1 | 76,3 |
| `setVertexBuffer` | 522,1 | 336,8 |
| `setBindGroup` | 143,5 | 157,1 |
| `draw` und `drawIndexed` | 130,9 | 124,4 |

Der getrennte Puffer für lokale Lichter erfordert zusätzliche Gruppenbindungen. Insgesamt sank die über `writeBuffer` übertragene Menge von 104.160 auf 95.969 Byte pro Bild. Die Zahl der Zeichenaufrufe sank im Hauptdurchgang im Mittel von 88 auf 83 und pro Spiegelung von 51 auf 46.

Die zusätzlichen ArrayBuffer der WebGPU-Geometrieansichten belegten am Ende des Flugs 39,8 statt 41,1 MiB. Eine getestete Variante mit vollständig kopierten Vertexdaten belegte 68,1 MiB. Diese Werte umfassen nur die zusätzlichen CPU-Kopien.

Für den Bildvergleich wurde im Abstand von 20 Bildern der SHA-256-Wert aller RGBA-Pixel des WebGPU-Canvas ermittelt. Alle 24 verschiedenen Bilder stimmten vor und nach der Optimierung exakt überein. Beim zweifachen Wechsel von WebGL 2 zu WebGPU und zurück in `torbogen` blieben alle 13 Aufnahmen bytegleich. Die Szenenwerkstatt zeichnete außerdem die drei Ladestufen von `inselstart` und die Räder der `zweiradmuehle`.

## WebGPU mit Sonnenschatten und Wasserspiegelungen

Am 12. Dezember 2026 liefen nach dem [Ausbau des WebGPU-Renderers](ARCHITECTURE.md#grafikprofile-und-bildeffekte) sechs weitere [Messflüge](werkstatt.md#webgl-2-und-webgpu-vergleichen) in System-WebKit auf dem Apple M5 Pro. Beide Engines zeichneten Morgenbucht im Profil „Realistisch“ bei 1920 × 1080 Pixeln. Insel, 418 vorgeladene Chunkspalten, Wetter, Sichtweite, LOD und Flugroute stimmten mit der ersten Messreihe überein. Nach einem Aufwärmflug folgten jeweils 480 Bilder mit GPU-Abgleich alle 16 Bilder. Angegeben sind die Mediane der drei Laufmittel je Engine und die Spanne der Bildzeiten.

| Engine | Zeit pro Bild | Spanne | CPU bis zur Übergabe | davon Zeichnen inkl. Schatten | davon Spiegelung |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 2,77 ms | 2,62–2,79 ms | 1,76 ms | 0,98 ms | 0,25 ms |
| WebGPU | 3,03 ms | 3,00–3,05 ms | 2,50 ms | 1,86 ms | 0,36 ms |

Beide Engines aktualisierten pro simulierter Sekunde im Mittel 13,8-mal den Sonnenschatten und 14,8-mal die Spiegelung. WebGPU brauchte rund 9 Prozent länger pro Bild. Die größte Differenz der gemessenen CPU-Phasen lag beim Zeichnen der Szene einschließlich Schatten. CPU- und GPU-Arbeit überlappen sich. Die Bildzeiten messen den Durchsatz des Renderers ohne Weltladen und Bildschirmausgabe. Die Unterschiede bei Materialien, Licht und Wetter lassen keinen isolierten Rückschluss auf die Grafik-API zu.

In den Szenen `torbogen` und `messflug` wechselte der Grafikdialog jeweils zweimal von WebGL 2 zu WebGPU und zurück. Geprüft wurden Schatten mit automatischer und fester Auflösung, ausgeschaltete Schatten, der Wechsel zu „Reduziert“ und zurück, F2 sowie die erneute Nutzung der Wasserspiegelung. Die Sichtprüfung umfasste außerdem Abbaurisse und Nachthimmel am Torbogen, die Figuren auf dem Steg in `hafenvolk` und das lokale Licht im `fackelgang`.

## WebGL 2 und WebGPU auf Morgenbucht

Vor dem Port der Schatten und Spiegelungen lief der [Messflug](../scenes/messflug.ts) am 12. Dezember 2026 in System-WebKit unter macOS 26.6.2 auf einem Apple M5 Pro. Alle zwölf Läufe verwendeten dieselbe bewölkte Insel, 418 vorgeladene Chunkspalten, 64 Meter Detailsicht, Standard-LOD und 1920 × 1080 Renderpixel. Nach einem ungemessenen Aufwärmflug folgten jeweils 480 Bilder. Für den Durchsatz liefen die Varianten dreimal in wechselnder Reihenfolge mit einem GPU-Abgleich nach jeweils 16 Bildern. Die Tabelle zeigt den Median der drei Laufmittelwerte und ihre Spanne. P95 und Maximum stammen aus je einem separaten Lauf, der nach jedem Bild auf die GPU wartete.

| Variante | Zeit pro Bild | Spanne | CPU bis zur Übergabe | Einzelbild P95 | Einzelbild max. |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 · Realistisch | 2,76 ms | 2,63–2,90 ms | 1,71 ms | 8 ms | 18 ms |
| WebGL 2 · vereinfacht | 2,15 ms | 2,00–2,21 ms | 1,48 ms | 6 ms | 16 ms |
| WebGPU · Prototyp | 1,93 ms | 1,90–2,07 ms | 1,80 ms | 4 ms | 23 ms |

Gegenüber „Realistisch“ brauchte der Prototyp rund 30 Prozent weniger Zeit je Bild. Der klassische WebGL-Shader mit vier lokalen Lichtquellen ohne dynamische Schatten und Landschaftsspiegelung verkleinerte den Abstand auf rund 10 Prozent. Bei diesem Vergleich überschnitten sich die Messbereiche. Auch die einfachere WebGL-Variante zeichnet noch andere Materialien und Wettereffekte. Der reine Einfluss der Grafik-API bleibt damit offen. Der Test erfasst weder das Nachladen der Welt noch die Bildausgabe am Monitor. [Messverfahren und Befehle](werkstatt.md#webgl-2-und-webgpu-vergleichen)

## Lokale Szenenwerkstatt

Unter macOS 26.6.2 auf ARM64 zeichnete das System-WebKit zwei Torbogenansichten und drei Ansichten der Frostfjord-Eisrinne mit 960 × 540 Pixeln. Der reine Node-Lauf und die Aufnahmen lieferten dieselben Messwerte. Nach dem Abbau von 36 Eisblöcken lag der Wasserspiegel nach 150 Schritten auf beiden Seiten der Chunkgrenze bei Y=30. Die einzeln aufgenommene Wasserlinie war bytegleich mit dem PNG aus der Serie.

Ein gemessener Aufruf mit Node.js 26.12.0 benötigte für die Frostfjord-Prüfung 0,55 Sekunden. Die einzelne Wasserlinienaufnahme benötigte mit bereits kompiliertem WebKit-Helfer 3,23 Sekunden einschließlich Programmstart und PNG-Ausgabe. Chromium Headless mit SwiftShader zeichnete auf demselben Mac eine 640 × 360 Pixel große Variante des elf Blöcke weiten Basalttors. Die strenge Typprüfung, 335 Tests sowie Client- und Serverbuild bestanden.

## Objektorientierte Blockdefinitionen

- Node.js 26.12.0 bestand die strenge Typprüfung, 320 Tests in 42 Dateien und beide Produktionsbuilds. Vite meldete für das Three.js-Bundle 569 kB nach Minifizierung und 144 kB mit gzip.
- Vor und nach dem Umbau wurden die materialbezogenen Eigenschaften aller 729 Blockzustände verglichen. Dazu gehörten unter anderem Werkzeugstufe, Drops, Texturfelder, Kollisionsformen und gespeicherte Blockwerte. Auch die 542 Gegenstandszuordnungen, die 443 Rezeptplätze und die Geländedaten von je vier Chunkspalten pro Biom stimmten überein. Die Geländeprobe umfasste alle 31 Biome.
- Chromium Headless mit SwiftShader prüfte den Produktionsclient über einen lokalen Spielserver. Eine neue Insel im freien Bauen ließ sich betreten. Ego- und Drittpersonkamera und die Leistungsanzeige funktionierten. Der Katalog zeigte 488 Materialien und Werkzeuge. Ein zugewiesenes Birkenfenster lag nach bestätigter IndexedDB-Speicherung, Seitenreload und Fortsetzen wieder im ausgewählten Werkzeugleistenplatz.
- Ein isolierter WatchYT-Test mit lokalem Kontodienst und WebSocket prüfte den gebauten Mehrspielerserver. Er lud einen zuvor gespeicherten Generator-13-Inselstand samt Blockänderung und Kartenposition. Der Charakter trat mit Protokoll 30, seiner gespeicherten Figur und 14 Eichenbrettern bei.

Nach der automatischen Einbindung der Blockmodule und der Auslagerung der Bauformen ergab der Vorher-Nachher-Vergleich identische Prüfsummen für die 444 Definitionen, die Eigenschaften, Formen und Texturzuordnungen der 1.546 Zustände, die 391 Creative-Block-IDs und alle 449 Rezepte in ihrer Reihenfolge. Typprüfung, 430 Tests, beide Produktionsbuilds und die Szenenprüfung für den Torbogendurchgang bestanden. [Blockdefinitionen](../src/blocks/definitions) · [Bauformen](../src/blocks/definitions/architecture)

Beim Zusammenlegen der Geometrie mit den Basisblöcken ergab der Vergleich für alle 1.546 Zustände dieselben Eigenschaften, Auswahl- und Kollisionsformen sowie Texturzuordnungen. Typprüfung, 432 Tests, beide Produktionsbuilds und die Szenenprüfungen für Wandfackel und Torbogen bestanden. [Blockgeometrie](../src/blocks/geometry.ts) · [Wandfackeltests](../tests/torches.test.ts)

Nach dem Umstellen der restlichen Geometriezugriffe und der Lichtprofile stimmten die Prüfsummen für Blockzustände, Formen, Texturzuordnungen und Rezepte weiterhin überein. Die Lichttests prüfen Farbe und Stärke der nahen Leuchten sowie die Übernahme der Fernfarben. System-WebKit renderte die Wandfackel und den leuchtenden See bei 640 × 360 Pixeln. [Lichttests](../tests/light-rendering.test.ts)

## Umgebung

- Lokaler statischer Produktionsbuild über `npm run preview`.
- macOS 26.6.2 auf ARM64. Microsoft Edge 158.0.4370.33 mit ANGLE Metal und Apple M5 Pro.
- Playwright 1.65.1 steuerte ein temporäres Browserprofil. Startansicht, HUD und Werkbank wurden anhand von Screenshots geprüft.
- `npm ci` aus dem Lockfile, `npm run typecheck`, `npm test` und `npm run build` liefen erfolgreich unter Node.js 26.12.0 und npm 11.20.0.

## Leistung des ursprünglichen Builds

Gemessen wurde im Seed **Morgenbucht** am Spawn bei Sichtweite vier, Geräte-Pixelverhältnis 1 und 81 geladenen Chunkspalten. Beim Sampling waren alle Chunkaufträge abgeschlossen und die Kamera stand still. Jede FPS-Stichprobe umfasst ungefähr eine Sekunde.

| Profil | Renderauflösung | FPS | Dreiecke | Draw Calls |
| --- | ---: | ---: | ---: | ---: |
| Normal | 1920 × 1080 | 60 in acht Stichproben | 58.480 | 86 |
| Reduziert | 1190 × 669 | 60 in vier Stichproben | 58.480 | 86 |

Das erste Messfenster des abschließenden Smoke-Tests mit Weltaufbau lag bei 54 FPS.

Nach Flugstrecken nach Westen, Osten, Norden und Süden meldete das Debugpanel an den vier Messpunkten 49–63 geladene Spalten, 84–129 GPU-Geometrien und null ausstehende Aufträge. Die an den Messpunkten erfasste Rate lag bei jeweils 60 FPS. Die Werte gelten für die beobachtete Strecke und Hardware. Dauerlast über mehrere Stunden und andere Geräteklassen sind offen.

## Shader-Abnahme

Der lokale Produktionsbuild wurde im gleichen Edge-Profil auf dem Apple M5 Pro erneut geprüft. Bei Tageslicht, Sichtweite vier und stillstehender Kamera am Spawn von **Morgenbucht** lieferte **Realistisch** vier Stichproben mit jeweils 60 FPS bei 1920 × 1080. **Reduziert** lieferte drei Stichproben mit jeweils 60 FPS bei 1190 × 669. Die 86 Draw Calls und 58.480 Dreiecke im Debugpanel beziehen sich auf den Hauptpass. Schatten und Spiegelungen nutzen zusätzliche Renderpässe.

Die Startansicht, sichtbare Sonnenschatten, Wasserspiegelungen, der Wechsel zwischen beiden Grafikprofilen und ein geladener Nachtspielstand wurden in Edge geprüft. Dabei traten keine Shader- oder WebGL-Fehler in der Browserkonsole auf.

## Textur-Abnahme

Die 15 prozeduralen Materialflächen wurden als Atlasübersicht und in der Welt aus der Nähe und am Horizont geprüft. Bei der Sichtprüfung fielen keine Überläufe zwischen Atlasfeldern auf. Edge meldete keine Grafikfehler. Eine Stichprobe am Spawn von **Morgenbucht** ergab 60 FPS bei 1920 × 1080 in **Realistisch**. In **Reduziert** ergab sie dort 60 FPS bei 1190 × 669.

## Wind und fließendes Wasser

In Edge wurde dieselbe Wiesenfläche in zwei Windphasen geprüft. Der realistische Modus erreichte am Spawn in einer Stichprobe 60 FPS bei 1920 × 1080 und rund 128.300 Dreiecken im Hauptpass. Die aktuelle Flüssigkeitsprüfung ist unter Schwerkraft und Wasserausgleich dokumentiert.

## Küste und offenes Meer

In Edge wurden der Flug über die Baugrenze, das Meer bei X über 2400 ohne geladene Inselchunks und das Hinüberschwimmen im Sammelmodus geprüft. Auf die Küstenwarnung nach dem Grenzübertritt folgte Lebensverlust nach der Schonfrist. Bei null Lebenspunkten lud das Spiel den Startpunkt. Automatisierte Tests prüfen die Sandstrände an allen vier Seiten, die Erholung auf der Insel und die Übernahme älterer Blockänderungen beim Wechsel auf den Küstengenerator.

## Werkzeuge, Feuer und Baumformen

Der Produktionsbuild lief in einem temporären, über DevTools gesteuerten Edge-Profil mit Ziehsteuerung. In einer vorbereiteten Testwelt wurde ein Lagerfeuer gesetzt, mit dem sichtbaren Feueranzünder entzündet, in IndexedDB gespeichert und nach dem Neuladen gelöscht. Beide Grafikmodi zeigten das entzündete Lagerfeuer ohne gemeldete WebGL-Fehler. Der Katalog enthielt alle sechs Werkzeuge sowie das Lagerfeuer. Three.js konnte alle sechs GLB-Modelle aus dem Produktionsbuild laden. Die dazugehörigen transparenten PNGs haben 128 × 128 Pixel.

Eine Momentaufnahme im reduzierten Headless-Modus zeigte bei 709 × 416 Pixeln und Sichtweite zwei 47 FPS, 25 geladene Spalten und null ausstehende Aufträge. Die künstliche Testszene bestand aus vier platzierten Blöcken und einem Lagerfeuer auf Höhe 87. Ein vergleichbarer Desktop-Benchmark am Spawn wurde für diese Erweiterung nicht durchgeführt.

Die Tests prüfen zusätzlich die Abbauvorteile der Werkzeuge, Werkbankrezepte, Ackerboden, Feuer über Chunkgrenzen, Löschung mit Wasser und die Wiederherstellung eines entzündeten Lagerfeuers. Für Baumformen werden die neuen Kronen und die unveränderte Verteilung im früheren Generator geprüft.

In Edge wurden nachts zwei Fackeln aus einem Holzstab und einem Brett hergestellt. Nach dem Platzieren zeigte die Szene den beleuchteten Untergrund und die animierte Flamme. Ein Neuladen stellte die Fackel und die verbleibende Stückzahl wieder her. Die automatisierten Tests prüfen zusätzlich die getrennte Speicherung von Fackeln und historischen Flüssigkeitsdeltas.

## Geprüfte Spielabläufe

| Ablauf | Beobachtung |
| --- | --- |
| Neue Welt, Bewegung, Einführung | Welt mit eingegebenem Seed erstellt. Die Einführungsstufen reagierten auf Bewegung, Abbau, Platzierung und Öffnen des Katalogs. |
| Chunkgrenzen und Streaming | In beiden horizontalen Achsen mehrfach Grenzen überquert. Nach dem Flug aus der Sichtweite war die Änderung bei X = −1 auf der Rückkehr sichtbar und anvisierbar. |
| Treppe, Tunnel und Randänderungen | Dreistufige Treppe aus Brettern gesetzt. Sechs echte Blöcke aus einem Hang bei X = −13 bis −15 entfernt und in den überdachten Tunnel gelaufen. Einen Block in der Randzelle X = −1 gesetzt, entfernt und erneut gesetzt. Die gespeicherten Deltas stimmten mit den Aktionen überein. |
| Sammelkette | Mit leerem Inventar vier Stämme gesammelt, Bretter, Stäbe und eine Werkbank gebaut. Die Werkbank aufgestellt und benutzt, beide Spitzhacken sowie einen Leuchtblock hergestellt. Die Rohstoffe stammten aus der generierten Welt. |
| Volles Inventar | Im Browser einen vorbereiteten Spielstand mit 24 belegten Plätzen geladen. Der Abbau ließ den Zielblock und das Inventar unverändert. Ein einzelner Herstellungsschritt war gesperrt. Zwei Herstellungsschritte verbrauchten den letzten Stammstapel und legten sechs Bretter in den freigewordenen Platz. |
| Speichern und Neu laden | Nach manuellem Speichern die Seite neu geladen und die Welt fortgesetzt. Der zugewiesene Leuchtblock war wieder ausgewählt. Ein separater IndexedDB-Test prüft Luft-Deltas, Inventar, Blickrichtung und Einführung im selben Datensatz. |
| Maussteuerung | Pointer Lock aktiviert, freigegeben und erneut aktiviert. Im Ziehmodus Blickrichtung verändert und mit J und K gebaut und abgebaut. |
| Fokusverlust | Bei gehaltenem W ein kontrolliertes `visibilitychange` ausgelöst. Die Welt pausierte und der Spieler stand nach dem Fortsetzen horizontal still. Die Tabauswahl der Automatisierung ließ den vorherigen Tab als sichtbar und fokussiert gemeldet. Ein nativer Tabwechsel mit gehaltener Taste bleibt offen. |
| Weltwechsel | Nach Vergrößerung der Sichtweite aus der Tunnelwelt zur Übersicht gewechselt und eine leere Sammelwelt mit eigener ID angelegt. Anschließend die Tunnelwelt mit identischen Deltas und gespeicherter Spielerposition fortgesetzt. |
| Fehlerwege | Einen WebGL-Kontextverlust über `WEBGL_lose_context` ausgelöst. Nach Wiederherstellung erschien die Pause und das Spiel konnte fortgesetzt werden. Bei testweise blockierter IndexedDB blieb eine Welt über die Startansicht im selben Tab verfügbar. |

Die 247 automatisierten Tests decken unter anderem Koordinaten, Welterzeugung, alle 30 Inselbiome, Rohstoffadern, Lava, Nahrungspflanzen, Bauhöhe und Tiefe, Küste, Chunkflächen, Wasser, Blockschwerkraft, Gras, Wetter, Nachthimmel, Worker-Revisionen, DDA, Spielerphysik, Kamerakollision, Abbau, Inventar, Schmelzen, Werkzeuge, Feuer, Fackeln, Figuren, Bootskurs, Kartenprojektion, Erkundungen, Inselnamen, Mehrspieler, Updates, WatchYT-Anmeldung, versionierte Speicherung und S3-Sicherung ab.

### Wetter und Himmel

Automatisierte Tests prüfen die 14 Wetterlagen, die Häufigkeit pro Klima, Phasenübergänge, Blitz und verzögerten Donner, Schutz unter Voxel-Dächern, Sternenhelligkeit, Polarlicht und wechselnde Abendfarben. Einzelspieler- und Mehrspielertests bestätigen die gespeicherte Wetterzeit sowie ihren Fortgang beim Tageswechsel.

Edge 158.0.4370.33 Headless zeigte sieben lokale Spielszenen mit klarem Himmel, dichter Bewölkung, Nebel, Monsungewitter, Schneesturm, Polarlicht mit Sternen und violett-orangefarbenem Sonnenuntergang. Beide Grafikprofile waren ohne gemeldete WebGL-Fehler sichtbar. Zwei Browserinstanzen erhielten dieselbe Wetterzeit und Wetteranzeige. Gefilterte Regengeräusche, Wind und ein Donnerereignis wurden nach Nutzerinteraktion erzeugt. Beim Stoppen des Spielservers wurden die fortgeschrittenen Wetterzeiten gesichert. Eine Momentaufnahme im Monsun zeigte 60 FPS bei 744 × 508 Renderauflösung und Sichtweite drei. Eine vergleichende Leistungsmessung über alle Wetterlagen steht aus.

## Figuren und Mehrspieler

Three.js lädt die drei ausgelieferten GLB-Modelle mit je acht Clips. Der Test spielt den Laufclip pro Modell ab und prüft die Bewegung des Beingelenks. Er prüft auch die Sitzhaltung und Armbewegung beim Rudern sowie die eingebetteten Farben und kantigen Flächennormalen der Köpfe. Raumtests prüfen gemeinsame Edits, die Abweisung veralteter Ziele, das Freihalten eines mitspielenden Körpers, synchronisiertes Feuer und Edits in entladenen Chunks.

Zwei getrennte Headless-Profile von Edge 158.0.4370.33 auf demselben Mac haben einen Raum erstellt und per Code betreten. Beide geladenen Figuren waren im Raum verfügbar. Das zweite Profil erhielt die Laufbewegung sowie das Setzen, Abbauen und erneute Setzen desselben Blocks. Nach Beenden und Neustart des Node-Servers konnte eine neue Verbindung dem Raum mit demselben Code beitreten. Der letzte Block wurde aus dem gespeicherten Raum rekonstruiert. Es gab keinen Lasttest mit acht Spielern oder über das Internet.

Der Test wurde auch im Survival-Modus ausgeführt. Zwei Profile traten mit leeren Inventaren bei. In einer vorbereiteten Raumwelt baute ein Spieler einen Stamm ab, stellte drei Bretter her und setzte eines davon. Der andere Spieler erhielt die Blockänderungen und keine Beute. Nach einem Serverneustart stellte der Wiederbeitritt im ursprünglichen Browserprofil sowohl den gesetzten Block als auch die zwei übrigen Bretter wieder her. Die automatisierten Raumtests prüfen zusätzlich gleichzeitigen Abbau, Werkbankzugriff und den Erhalt von Gegenständen nach dem Ertrinken.

## Drittpersonkamera

Im Edge-Mehrspielertest wurde die eigene Figur über die Schulter sichtbar. Setzen und Abbauen funktionierten mit dem projizierten Fadenkreuz. Im Einzelspieler wurden die Kameraeinstellung im Pausenmenü und der Rückwechsel mit **V** geprüft. Automatisierte Tests decken den freien Kamerapfad, das Ausweichen bei Wänden und den Rückfall in die Ego-Ansicht bei zu engem Raum ab.

## Schwerkraft und Wasserausgleich

Zwei lokale Edge-Headless-Profile erhielten dieselbe Bewegung eines Brettblocks, als dessen Stütze abgebaut wurde. Ein in der Testwelt vier Zellen über dem Becken gesetzter voller Wasserblock fiel herunter und verteilte sich auf drei Zellen. Der nach dem Beenden des Servers gelesene Raumspielstand enthielt die gelandeten Bretter, die entleerte Ausgangszelle und genau 64 Volumeneinheiten im Becken. Automatisierte Tests prüfen den Erhalt des Volumens beim Fließen über Chunkgrenzen, beim Verdrängen durch fallende oder gesetzte Blöcke, beim Ausgleich über untergetauchte Durchlässe sowie beim erneuten Laden und späteren Beitritt. Sie prüfen auch das Ablaufen natürlich erzeugten Wassers und die Trennung vom äußeren Ozean.

## Inselreisen

Vor der Einführung der Erkundung legten zwei getrennte Edge-Headless-Profile **Birkenhafen** im Kreativmodus und **Silberbucht** im Survival-Modus mit unterschiedlichen Seeds an. Der Spieler erreichte den Südsteg über die Spielsteuerung. Der Abbauversuch zeigte den Schutz des Stegs und die Inselkarte listete das Ziel nach Namen. Auf den Aufnahmen waren nacheinander Abfahrt, offenes Meer ohne sichtbares Land und Anfahrt zum Zielsteg zu sehen. Die eigene Figur saß im Boot und ruderte. Der Server übernahm dieselbe Verbindung, landete den Spieler am Zielsteg im Survival-Modus und speicherte beide Räume getrennt. Die Rückreise führte wieder in den Kreativmodus.

In einer weiteren Fahrt füllte sich der Zielraum nach dem Ablegen. Der Server wies den Wechsel ab. Boot und Spieler kehrten zum Ausgangssteg zurück, und die Verbindung blieb im ursprünglichen Raum.

Automatisierte Tests prüfen die Wiederherstellung der höchsten Charakterrevision bei älteren Inselspielständen und einem Serverneustart. Sie prüfen auch die einmalige Übernahme von Inselinventaren und den Erhalt des Altbestands bei Platzmangel oder einem fehlgeschlagenen Schreibvorgang.

Zwei Edge-Headless-Profile prüften das Charakterinventar. Ein Spieler übernahm einen Stamm aus einem älteren Inselspielstand und gründete am Bootssteg eine Survival-Insel mit eigenem Namen und Seed. Dort stellte er aus dem Stamm drei Bretter her, verschob sie auf Platz 9 und nahm sie bei der Rückfahrt mit. Nach einem Neustart und einem direkten Beitritt zur alten Insel lagen die Bretter im selben Platz. Ein zweiter Spieler behielt sein eigenes Inventar. Eine gleichzeitige zweite Verbindung mit demselben Charakter wurde abgewiesen.

Die Tests vergleichen die Stegvarianten zweier Seeds und die Geometrie bei geänderter Chunk-Ladereihenfolge. Geprüft wurden auch der freie Landepunkt, der Schutz der Stegfackeln und die Beibehaltung des alten Stegprofils für Spielstände mit Generatorversion 3.

Zwei Edge-Profile prüften den verbreiterten Steg mit neu angelegten Kreativ- und Survival-Inseln. Der Steg war begehbar und geschützt, die Inselkarte öffnete sich am Anleger, und Hin- und Rückfahrt klappten auf derselben Verbindung. Als die Zielinsel während einer Fahrt voll wurde, kehrte das Boot zum Ausgangssteg zurück.

Mit Generatorversion 5 und Protokoll 8 prüfte Edge auf einer lokalen Instanz die erfolglose Erkundung und die Rückkehr, eine erfolgreiche Survival-Entdeckung sowie die Fahrt über die so entstandene Rückroute. Ein direkter WebSocket-Versuch zu einer Insel ohne bekannte Route wurde abgewiesen. Tests prüfen die gespeicherten Routen nach Serverneustart, trockene Landepunkte und unterschiedliche Landflächen bei sieben Seeds sowie den Ruderzug bei abgesenkten Blättern.

Edge prüfte den Klick auf eine bekannte Insel nach einer Größenänderung des Fensters und die Erkundung über die goldene Markierung mit der Eingabetaste. Die Markierung einer vollen Insel war deaktiviert. Die bisherigen Schaltflächen unter der Karte blieben verfügbar.

Für die große Weltkarte prüfte Edge Headless drei Fensterbreiten zwischen 460 und 1280 Pixeln. Die beschrifteten Markierungen blieben innerhalb der Karte. Die Karte zeigte alle direkten Ziele und blendete sowohl eine unverbundene Nachbarinsel als auch ein Ziel mit zwei Überfahrten aus. In zwei tatsächlichen Überfahrten begann die Steuerung direkt am Zielsteg. Die erste Fahrt behielt den Mausfang, die zweite setzte nach absichtlich abgelehntem Mausfang auf Ziehsteuerung. In beiden Fällen erreichte die erste Gehbewegung den Spielserver ohne Pausenmenü.

Für die erweiterte Karte prüfte Edge die Darstellung einer Insel zwei Überfahrten entfernt samt gezeichneter Verbindung. Die zugehörige Markierung erlaubte keine direkte Abfahrt. Abgedeckt sind außerdem Verschieben per Maus und Tastatur, Mausrad-Zoom, die Übersicht des gesamten verbundenen Netzes, die Rückkehr zur aktuellen Insel und zwei vollständige Überfahrten mit direkter Spielsteuerung bei Ankunft.

GitOps-Revision `7119f89` veröffentlichte Client `e9375ec7-0ee5-4ea8-97bf-ef579f276097` mit Protokoll 8. Die drei Produktionsinseln wurden vor dem genehmigten Neustart gesichert und die Migration an Kopien geprüft. Nach dem Neustart stimmten alle drei Kartenpositionen mit den privaten S3-Spielständen überein. Argo CD meldete `Synced` und `Healthy`. Die WatchYT-Anmeldung und die Sperren für anonyme Spielinhalte, WebSocket und direkte Portzugriffe wurden erneut geprüft.

GitOps-Revision `9215369` veröffentlichte Client `1577dcb3-1783-4470-94d9-3eb696bce441` mit großer Weltkarte und direkter Steuerung nach dem Anlegen. Die Live-Prüfung bestätigte `Synced` und `Healthy`, die sieben Kartenpositionen im privaten S3-Bucket sowie den Zugriff ausschließlich über WatchYT.

GitOps-Revision `06cc273` veröffentlichte Client `2b387ba0-4471-4ecb-9ab8-e4259b86aac9` mit verschiebbarer Weltkarte und Folgerouten. In der Produktion lagen acht Inselspielstände mit fünf entdeckten Verbindungen vor. Die Inselpositionen stimmten mit S3 überein. Die anonyme Kartenabfrage erhielt HTTP 401 und der direkte Spielport blieb extern gesperrt. Argo CD meldete `Synced` und `Healthy`.

### Biome und Bootsreichweite

Für alle 13 Biome wurde je eine vollständige Insel auf Materialien, trockenen Start, freien Anleger, Wasser und Ressourcen für die Survival-Werkzeuge geprüft. Ein zusätzlicher Test kontrolliert die Anlegestelle für 208 Seeds. Er fand eine trockenfallende Sandbank auf einer Schlamm-Insel. Generatorversion 6 verlängert dort den Steg bis zum offenen Wasser. Die Tests prüfen auch die vollständige Atlasbelegung und die Speicherung der neuen Block-IDs im bestehenden Deltaformat.

Der äußerste Kartenring entspricht 660 Metern im Koordinatensystem des Servers. Tests prüfen die Reichweite an verschiedenen Kartenpositionen, die Erreichbarkeit von Inseln ohne gemeinsame Entdeckungsgeschichte und den Anschlusspfad zu weiter entfernten Inseln. Generatorversionen 2 bis 5 bleiben durch Regressionstests für bestehende Landschaften abgedeckt.

Edge Headless zeigte Urban, Wüste, Winterlande, Vulkan und Südsee. Im Materialkatalog erschienen unterschiedliche Symbole für Glutgestein und Korallensand. Platzieren, Speichern und Wiederladen eines Glutgesteinblocks über IndexedDB funktionierten. Am Anleger markierte die Karte eine zuvor unverknüpfte Südsee-Insel als direkt erreichbar und führte die Überfahrt aus. Ein Ziel außerhalb des Rings blieb als weitere Etappe sichtbar. Der Test lief lokal mit isolierten Spielständen und einem Fenster von 1220 × 800 Pixeln bei 756 × 496 Renderauflösung. Das Debugpanel zeigte in diesen Stichproben 50 FPS in Urban und 60 FPS in Vulkan.

Beim isolierten Wechsel des Spielservers von Protokoll 8 auf 9 lud ein bereits geöffnetes WatchYT-iframe den neuen Client automatisch. Der Test bestätigte dieselbe Insel, Position und Werkzeugleiste. Im Produktionsimage prüfte eine getrennte Spielinstanz zudem den Beitritt zu einer älteren Insel und die Direktfahrt auf eine Südsee-Insel mit Generatorversion 6.

GitOps-Revision `d16102b` veröffentlichte Client `0ae00ad1-4761-4abf-a742-dbe1a571e394` mit Protokoll 9. Argo CD meldete `Synced` und `Healthy`. Alle zehn vorhandenen Inseln behielten Generatorversion und Kartenposition. Der Abgleich mit dem privaten S3-Speicher bestätigte alle zehn Positionen. Anonyme Anfragen für Spiel-APIs, Versionsdatei, Inhalte und WebSocket blieben gesperrt. Der direkte Spielport war extern unerreichbar.

### Alpen und Bauhöhe

In drei Alpen-Seeds lag der höchste geprüfte Schneegipfel über der früheren Baugrenze und ließ mindestens 21 Blöcke bis Y=159 frei. Die Tests prüfen die alten Delta-Bytes, die neue Kodierung beiderseits von Y=128 sowie den IndexedDB-Abgleich von Spielerposition, Granit und Wasser in der obersten Ebene einer bestehenden Insel.

Edge Headless zeigte eine neu generierte Alpeninsel und einen Kreativflug über Y=130. In einer bestehenden Insel mit Generatorversion 6 konnte der Spieler Granit auf Y=159 setzen. Der Server bestätigte die Platzierung, und der Block erschien nach einem Neustart und erneutem Beitritt. Typprüfung und Client- und Serverbuild waren erfolgreich.

Für den erweiterten Bereich prüften die Tests getrennte Voxelabschnitte, unveränderte Delta-Bytes der alten Speicherbereiche, Wasser und Fackeln unter Y=0 sowie Meshflächen am Rand eines unterirdischen Chunks. In Edge wurde im Mehrspieler ein Block auf Y=1023 gesetzt und auf Y=−298 ein Block abgebaut. Der Server speicherte beide Änderungen und stellte sie nach einem Neustart wieder her.

### Wahl des Erkundungskurses

Die Tests prüfen alle 360 Kurse, beide Seiten des Suchstreifens, Mindestabstände, die gespeicherte Fundposition nach einem Neustart und Verbindungen über tatsächliche Entfernung. Bereits gespeicherte Inseln mit Rasterzellen behalten ihre Positionen.

### Schmelzofen und Metallwerkzeuge

Der automatisierte Mehrspielertest prüft, dass nur der benutzte Schmelzofen Erz und Kohle gegen Barren tauscht. Die Herstellung eines Werkzeugs erfordert danach die Werkbank. Gespeicherte Inventare behalten die fertigen Werkzeuge. Ein Abbauvergleich bestätigt die zunehmende Geschwindigkeit von Stein, Kupfer, Eisen und Titan. Typprüfung, Tests, Clientbuild und Serverbuild waren erfolgreich.

Edge 158.0.4370.33 baute und platzierte im lokalen Mehrspieler einen Schmelzofen, schmolz drei Eisenbarren und stellte eine Eisenspitzhacke her. Ein Klick aufs Meer wählte 110 Grad und zeigte den Suchstreifen. Bei im Test erzwungenem Fund landete die Figur mit ihrer Spitzhacke auf der neuen Survival-Insel. Spielstand und Karten-API enthielten dieselbe Position innerhalb des Streifens.

### Lebensmittel und Inselnamen

Die Tests prüfen erreichbare Fundstücke für alle 13 Biome sowie gemäßigte Altinseln. Sie decken eigene Atlasflächen, breite Blockdeltas, Stapelbildung und die Ernte bei vollem Inventar ab. Edge Headless erntete im lokalen Mehrspieler mit **J** Oliven von einem natürlich erzeugten Strauch. Das HUD zeigte das Inventarsymbol und die Erntemeldung. Nach einem Serverneustart und Browser-Reload war die Olive noch im Rucksack und der Strauch blieb entfernt.

Die Namensvergabe erzeugte in einem Test 1.000 unterschiedliche Kurznamen trotz identischer vorgeschlagener Startkombination. Weitere Tests decken Kollisionen bis zum vollständigen 128-Bit-Zusatz, Unicode und die dauerhafte Korrektur von Altnamen ab. Edge legte über das Mehrspielerformular drei Survival-Inseln an. Ein bereits vorhandener Name erhielt einen Zusatz. Zwei Inseln mit identischem Seed erhielten verschiedene Kurznamen. Nach dem Neustart bestätigte die Karten-API alle drei Namen. Typprüfung, Tests und beide Produktionsbuilds waren erfolgreich. Für diese Änderungen wurde kein neuer FPS-Benchmark erhoben.

### 17 weitere Biome und gemeinsame Geologie

Die Tests prüfen die vollständige mineralische Verteilung über alle 30 Biome, die acht Holzarten, den trockenen Start mit erreichbarem Holz, die unveränderte Biomwahl älterer Generatoren, die Werkzeuganforderungen und ein tiefes Diamantvorkommen an einer Chunkgrenze. Drei vulkanische Biome erzeugten im Test je eine ebene Lavaoberfläche.

Edge 158.0.4370.33 Headless baute im lokalen Mehrspieler eine natürlich erzeugte Diamantader auf Y = −123 mit der Steinspitzhacke ab. Nach dem Serverneustart wurden Luftdelta und Diamant wiederhergestellt. Ein Einstieg ins natürliche Lavabecken der Basaltwüste löste Schaden und Rückkehr zum Startpunkt mit Inventar aus. Beide Grafikprofile liefen im Test ohne gemeldete WebGL-Fehler. Eine Stichprobe am Becken in **Realistisch** bei 1024 × 768 und Sichtweite zwei zeigte 60 FPS, 25 Chunkspalten und 49 Draw Calls bei stillstehender Kamera. Typprüfung, Tests und beide Produktionsbuilds waren erfolgreich.

## Updates während des Spiels

Tests prüfen das Übernehmen neuer Welt-Deltas bei sichtbaren alten Meshes, einschließlich Luft, Wasser, Wiederherstellung von Ausgangsblöcken und nachzuladender Chunks. Geprüft sind auch die Positionsübernahme bei Wiederverbindung, der Ausweichpunkt bei einer Kollision sowie die erwarteten lokalen Dateipfade eines Client-Builds.

In Edge Headless blieb die Figur während eines kontrollierten Serverneustarts steuerbar. Im Test folgte die Wiederverbindung rund 2,4 Sekunden nach dem Start des Ersatzprozesses. Der Browser behielt die Position und zeigte eine zwischen den Prozessläufen ergänzte Leuchtblockwand. Eine während der Unterbrechung gehaltene Bauaktion wurde nach der Wiederverbindung verworfen.

Zwei getrennte Browserprofile übernahmen einen neuen Client-Build automatisch. Der Einzelspieler fand seine Welt und den gewählten Leistenplatz wieder. Der Mehrspieler-Client wartete bei abweichendem Serverprotokoll und öffnete danach dieselbe Insel an der bisherigen Position mit dem gewählten Leistenplatz. Die bisherige Hauptdatei blieb erreichbar. Vor dem Update prüfte derselbe Test die Wiederverbindung nach einem Serverneustart ohne Seitenwechsel.

GitOps-Revision `1f17def` veröffentlichte Client `e165f8cf-05ea-4dd6-98dc-74ef7c9e0eb6` mit automatischen Client-Updates und Mehrspielerprotokoll 8. Argo CD meldete `Synced` und `Healthy`. Der direkte Spielport blieb extern gesperrt. Die privaten S3-Kopien und die lokalen Spielstände enthielten dieselben sieben Inselpositionen.

## WatchYT-Anbindung

Der Browsercraft-Server wurde mit dem WatchYT-Proxy aus dem Integrations-Worktree auf getrennten lokalen Ports geprüft. Verwendet wurden lokal signierte Testsitzungen. Sowohl der HTTP-Aufruf `/wuerfelwild/api/account?v=1` als auch ein WebSocket-Beitritt mit Query-Parameter erreichten den Game-Dienst. Eine ungültige Sitzung erhielt keinen Kontofortschritt. Ein bestätigtes Konto stellte Bretter aus seinem gespeicherten Survival-Inventar her.

Der gemeinsame Abnahmelauf im WatchYT-Worktree prüfte denselben Charakter nach Neustart des Game-Dienstes im iframe und im separat geöffneten Spiel. Ein zweites Konto erhielt getrennten Fortschritt. Der Spiel-Einstieg blieb bei einem Raumzugang per Gastlink ausgeblendet.

In Edge wurde der Beitritt zusätzlich über das eingebettete Formular mit `allow-forms` geprüft. Nach dem Neustart zeigte derselbe Charakter unter einem geänderten Anzeigenamen seine Figur, die letzte Insel und die drei hergestellten Bretter. Ein zweites Browserprofil trat direkt am eigenständigen Game-Dienst als Gast bei und erhielt ein eigenes Inventar.

Der eigenständige Node-Build läuft lokal auf Port 4180. Ein weiterer Integrationslauf mit `WUERFELWILD_WATCHYT_ONLY=1` prüfte die Login-Weiterleitung, die Sperre für anonyme Spielinhalte und WebSockets sowie die Ablehnung ungültiger Sitzungen. Ein lokal signiertes Discord-Testkonto trat per WebSocket bei und behielt seinen Charakterfortschritt. Beim Ausfall von WatchYT blieb der Zugang gesperrt.

Auf dem k3s-Produktionscluster meldete Argo CD nach dem Rollout `Synced` und `Healthy`. Browsercraft nutzt einen internen ClusterIP-Dienst und einen beschreibbaren, dauerhaften Datenträger. Die [öffentliche Spielseite über WatchYT](https://watchyt.hildebrandt.io/wuerfelwild/) leitet ohne Sitzung zur Anmeldung weiter. Der iframe bietet einen Login-Link im Hauptfenster an. Anonyme Inhaltsanfragen und WebSocket-Verbindungen erhalten HTTP 401. Ein externer Zugriff auf den Game-Port 4180 erreichte keinen HTTP-Dienst.

Die Produktions-NetworkPolicy für den WatchYT-Sitzungsdienst ist seit GitOps-Revision `3acc83f` aktiv. Die WatchYT-Seite hat eine echte Discord-Anmeldung und eine produktive WebSocket-Verbindung im iframe bestätigt.

Edge prüfte den automatischen Beitritt mit lokal signierten WatchYT-Sitzungen über den echten Proxy. Der automatische Versuch nutzte die gespeicherte Figur, blieb bei der Rückkehr in die Lobby einmalig und löste keinen Mausfang aus. Der Erstbesuch blieb angemeldet in der offenen Lobby. Eine ausdrückliche Einladung sowie die eigenständige Ansicht warteten auf den manuellen Beitritt. Ein veralteter Inselcode ließ sich durch die manuelle Wahl einer anderen Insel korrigieren.

Ein weiterer Edge-Lauf mit isoliertem WatchYT-Proxy und Testkonten prüfte das Neuladen des übergeordneten Tabs und einen Neustart des Spielservers. Die Figur trat automatisch der letzten Insel bei und erhielt auf beiden Wegen genau die zuvor übermittelte Position und Blickrichtung. Beim Neuladen ohne gültige letzte Insel wählte der Client die vorhandene Insel am Kartenursprung. Der erste Seitenaufruf ohne Profilfortschritt, ausdrückliche Einladungen und die eigenständige Spielansicht behielten die manuelle Auswahl. Tests prüfen außerdem die getrennten Kontopositionen, freie Spawnpunkte bei versperrtem Standort und die Wiederherstellung aus der S3-Sicherung.

GitOps-Revision `11f944b` veröffentlichte den Positionsspeicher und den automatischen Reload-Beitritt als Client `65d7d3c4-4b2e-4e21-ad4d-db9d3bd6143f`. Die Live-Prüfung bestätigte die Startinsel am Kartenursprung, acht mit S3 abgeglichene Inselpositionen und den Zugriff ausschließlich über WatchYT.

GitOps-Revision `47c775b` veröffentlichte Client `a596d20a-bbe1-4adc-b973-2bda47c5639f` mit Mehrspielerprotokoll 7. Vor dem Wechsel wurde das Spielstandverzeichnis gesichert. Das Build-Image enthält die 22 Dateien des vorherigen Client-Manifests, damit offene Tabs ältere Assets weiterhin laden können.

GitOps-Revision `b0f7910` veröffentlichte Client `9861f522-63a3-4ae7-8b13-3ba415beceee` mit Protokoll 13. Während der Umschaltung wurden 14 alte Inseln privat gesichert und durch die gemeinsame Survival-Startinsel **Neuland** am Kartenursprung ersetzt. Beide gespeicherten Figuren und Inventare wurden übernommen. Die Startinsel und die beiden Profile stimmten mit den drei aktiven S3-Dateien überein. Argo CD meldete `Synced` und `Healthy`. Ein separater Test mit zwei lokalen WatchYT-Testprofilen prüfte den gemeinsamen Beitritt einschließlich automatischer Rückkehr nach einem Client-Update mit altem Inselcode.

GitOps-Revision `7fa2470` veröffentlichte Schmelzofen und freie Erkundung als Client `c2258f54-8f94-4c32-aec2-9b91951e2ac1` mit Protokoll 14. Der Image-Build bestand 240 Tests und behielt 22 Dateien des vorherigen Client-Manifests. Vor dem Neustart wurden sieben aktive Inseln und zwei Profile gesichert. Nach dem Neustart blieben Neuland, alle sieben Inselpositionen und beide Profile erhalten. Alle neun aktiven Dateien stimmten bytegenau mit S3 überein. Argo CD meldete `Synced` und `Healthy`. Die Live-Prüfung bestätigte die Anmeldung über WatchYT, HTTP 401 für anonyme Spiel-APIs und WebSocket-Upgrades sowie die externe Unerreichbarkeit des direkten Spielports.

GitOps-Revision `aac9a6c` veröffentlichte Wetter und Nachthimmel als Client `64d05c9f-a0f9-4da5-9477-0def79b977ca` mit Protokoll 15. Alle 247 Tests und der isolierte WatchYT-Beitritt mit fortgesetzter Wetterzeit waren erfolgreich. Acht Inseln einschließlich Neuland und zwei Spielerprofile blieben beim Wechsel erhalten. Alle zehn aktiven Dateien stimmten bytegenau mit dem privaten S3-Speicher überein. Argo CD meldete `Synced` und `Healthy`. Der WatchYT-Login blieb vorgeschaltet, anonyme Spiel-APIs und WebSocket-Upgrades lieferten HTTP 401 und der direkte Spielport war von außen unerreichbar.

## S3-Sicherung

Vier automatisierte Tests prüfen die Wiederherstellung von Weltdeltas, Survival-Inventar und WatchYT-Profil, das erneute Sichern nach einem Upload-Ausfall und Neustart, neuere Änderungen während eines laufenden Uploads sowie den Schutz widersprüchlicher lokaler und entfernter Daten.

Der Produktionsbuild wurde unter Node.js 24.22.3 gegen einen lokalen S3rver 3.7.1 gestartet. Er übernahm eine vorhandene Insel mit Luft-Delta. Eine per WebSocket neu angelegte Insel wurde beim Stoppen des Servers nach S3 übertragen. Ein zweiter Prozess mit leerem lokalen Datenverzeichnis stellte beide Inseln her und zeigte sie in der Inselübersicht.

Für Protokoll 8 wurde der Test mit einer Insel ohne bisherige Kartenposition wiederholt. Der Server ergänzte deren Position bei der Übernahme. Ein weiterer Prozess stellte die neue Survival-Insel samt identischer Kartenposition aus S3 wieder her.

Im k3s-Cluster richtete der RustFS-Operator den privaten Bucket und ein eigenes Dienstkonto ein. Vor dem Rollout wurde das lokale Browsercraft-Datenverzeichnis gesichert. Der Browsercraft-Pod startete mit konfiguriertem Bucket nach erfolgreichem S3-Listenzugriff. Argo CD meldete `Synced` und `Healthy`. Beim damaligen S3-Rollout stand die WatchYT-Netzwerkfreigabe noch aus.

## Lichtreichweite

Typprüfung, 251 Tests sowie Client- und Serverbuild waren erfolgreich. Neue Tests prüfen Lichtquellen aus weiter entfernten Chunkspalten, Wiederherstellung und Entfernen von Leuchtblöcken sowie die Auswahl der Punktlichter in beiden Grafikmodi.

Edge Headless 158.0.4370.33 zeigte bei klarer Nacht und Sichtweite vier ein Lagerfeuer und eine Fackel aus rund 75 Blöcken. Ein Bildvergleich mit derselben Szene ohne Lichtquellen bestätigte die Beleuchtung einer Steinfläche neun Blöcke von der Fackel entfernt. Das Laub vor einer zweiten entfernten Fackel verdeckte ihren Lichtpunkt. Nach dem Laden aller 81 Chunkspalten zeigte das Debugpanel bei stehender Kamera 60 FPS in beiden Grafikmodi bei 1200 × 820 bzw. 744 × 508 Renderpixeln. Der Lauf meldete keine Shader- oder WebGL-Fehler.

GitOps-Revision `5d96e75` veröffentlichte die größere Lichtreichweite als Client `14249bb9-d91c-4247-894a-913121ba8acb` mit Protokoll 15. Das neue Image behielt die 22 Dateien des vorherigen Client-Manifests. Argo CD meldete `Synced` und `Healthy`. Neun Inseln einschließlich Neuland und zwei Spielerprofile blieben erhalten. Alle elf aktiven Dateien stimmten bytegenau mit S3 überein. Die öffentliche Prüfung bestätigte den WatchYT-Login, HTTP 401 für anonyme Spielinhalte und WebSocket-Verbindungen sowie die externe Unerreichbarkeit von Port 4180.

## Kisten, Türen und Dekoblöcke

Typprüfung, 260 Tests sowie Client- und Serverbuild waren erfolgreich. Die Tests prüfen die Kodierung der neuen Block-IDs oben und unten in der Welt, das gemeinsame Fallen und Abbrennen der Türhälften, das Verschieben von Kistenstapeln, das Wiederherstellen einer gefallenen Kiste und den Zugriff durch jeweils einen Spieler im Mehrspieler.

Edge Headless 158.0.4370.33 legte im lokalen Survival-Mehrspieler einen Stapel in eine Kiste und holte ihn nach einem Serverneustart wieder heraus. Im freien Bauen wurden Kistenplätze befüllt und geleert. Eine geschlossene Tür stoppte die Bewegung. Nach dem Öffnen passierte die Figur den Durchgang. Gehaltenes K löste nur einen Türwechsel aus. Die Szenen mit den neuen Blockflächen meldeten keine Shader- oder WebGL-Fehler.

## Erweiterter Dekokatalog

Typprüfung, 263 Tests sowie Client- und Serverbuild waren erfolgreich. Die Tests prüfen alle 60 Werkbankrezepte, eindeutige Atlasplätze, flache Teppichgeometrie, Gitteröffnungen und die Wiederherstellung einer Laterne als Lichtquelle.

Edge Headless 158.0.4370.33 zeigte 60 Dekoblöcke im Katalog und drei in der Kategorie Laternen. Material- und Rezeptsuche wurden im lokalen Mehrspieler geprüft. Eine Quarzlaterne ließ sich im freien Bauen platzieren und beleuchtete die Umgebung. Im Sammelmodus entstanden zwei Quarzlaternen an der Werkbank und blieben im gespeicherten Inventar. Nach dem Laden aller 25 Chunkspalten zeigte die Nachtgalerie bei stehender Kamera 60 FPS bei 1280 × 800 Renderpixeln und 31 Draw Calls. In diesem Lauf traten keine Shader- oder WebGL-Fehler auf.

GitOps-Revision `fbf9816` veröffentlichte Kisten, Türen und alle 60 Dekoblöcke als Client `90a33810-9b4a-4727-bb3b-8a116d239dd9` mit Protokoll 17. Das Server-Image bestand 263 Tests und enthielt die 22 vorherigen Client-Dateien. Argo CD meldete `Synced` und `Healthy`. Alle 20 Inseln einschließlich Neuland und beide Spielerprofile blieben erhalten. Die 22 aktiven Dateien stimmten bytegenau mit S3 überein. WatchYT verlangt weiterhin eine Anmeldung für Spielinhalte und WebSockets. Der direkte Spielport war von außen unerreichbar.

## Fenster, Treppen, Zäune und Mehrspielerwetter

Typprüfung, 268 Tests und beide Produktionsbuilds waren erfolgreich. Die Tests decken die 19 Bauteilrezepte, speicherbare Ausrichtungen, die Glaskollision, Zaunverbindungen über Chunkgrenzen, Aufstieg und Kopffreiraum an Treppen sowie die gemeinsame und gespeicherte Inseluhr ab.

Zwei zeitversetzt beigetretene Edge-Headless-Clients (158.0.4370.33) empfingen für denselben Takt exakt dieselbe Tageszeit und Windbewegung. Beide zeigten dasselbe Gewitter und beim Auslesen der WebGL-Parameter nahezu identische Sonnenrichtung und Wolkenbewegung. Im lokalen Mehrspieler platzierte die Spielfigur eine ausgerichtete Natursteintreppe und lief hinauf. Im Sammelmodus schmolz sie Sand zu Glas und stellte daraus zwei Eichenfenster her, die im Spielstand erhalten blieben. Die Bauhofszene zeigte Fenster und gemischte Zaunmaterialien bei 60 FPS, 1200 × 800 Renderpixeln und 52 Draw Calls mit stehender Kamera und 25 geladenen Chunkspalten. Der Browser meldete keine WebGL-Fehler.

## Springen und Klettern

Typprüfung, 273 Tests sowie Client- und Serverbuild waren erfolgreich. Die Tests prüfen Sprunghöhe, Anlaufen und Hochziehen, drei Block hohe Wände, niedrige Decken, ungeladene Zellen und das Abbrechen eines Aufstiegs bei einer neuen Blockade. Edge Headless 158.0.4370.33 bestätigte im lokalen Sammelmodus die Landung auf einer Blockstufe bei einem gemessenen Sprungmaximum von 1,057 Blöcken. An einer zwei Block hohen Kante zog sich die Spielfigur hoch. Eine drei Block hohe Wand und eine Kante unter einer niedrigen Decke blieben gesperrt.

GitOps-Revision `e495f64` veröffentlichte Springen und Klettern gemeinsam mit Fenstern, Treppen, Zäunen und synchronisierter Inselzeit als Client `5a9dd23e-3c75-4c8a-97ea-77cf1c615d2f` mit Protokoll 18. Der Server-Build bestand alle 273 Tests und behielt die 22 vorherigen Client-Dateien. Argo CD meldete `Synced` und `Healthy`. Alle 26 Inseln und zwei WatchYT-Spielerprofile blieben erhalten. Die 28 aktiven Dateien stimmten bytegenau mit S3 überein. Die Prüfungen bestätigten den vorgeschalteten WatchYT-Login, die Sperre anonymer Spiel- und WebSocket-Zugriffe und den von außen unerreichbaren direkten Spielport.

## Leitern und Zauntore

Typprüfung, 277 Tests sowie Client- und Serverbuild waren erfolgreich. Die Tests prüfen alle 32 Bauteilrezepte, die Ausrichtung und Wandbefestigung der Leitern, den Wechsel auf die obere Plattform, das Absteigen sowie offene und geschlossene Torzustände mit Zaunanschluss und blockiertem Durchgang.

Edge Headless 158.0.4370.33 öffnete im lokalen Mehrspieler ein Eichenzauntor zwischen einem Kupfer- und einem Birkenzaun und ging hindurch. Ein Kupfersegment ergänzte eine Leiter an der Wand. Die Figur stieg bis auf die Plattform hinauf und mit Q wieder hinunter. Der Spielstand enthielt das offene Tor und das neue Leitersegment. Der Browser meldete keine WebGL-Fehler.

GitOps-Revision `8c693d0` veröffentlichte Leitern und Zauntore als Client `a57e751f-78e6-4a59-ac0f-05a6f119f8d0` mit Protokoll 19. Der Server-Build bestand alle 277 Tests und behielt die 22 vorherigen Client-Dateien. Argo CD meldete `Synced` und `Healthy`. Alle 31 Inseln einschließlich Neuland und beide WatchYT-Spielerprofile blieben erhalten. Die 33 aktiven Dateien stimmten bytegenau mit S3 überein. Die Prüfung bestätigte den WatchYT-Login, HTTP 401 für anonyme Spiel- und WebSocket-Zugriffe und den von außen unerreichbaren direkten Spielport.

## Dachblöcke und Halbblöcke

Typprüfung, 286 Tests, Client- und Server-Produktionsbuild sowie `git diff --check` waren erfolgreich. Die Tests prüfen Werkbankrezepte, die vier Dachrichtungen mit Zielstrahl und Kollision, das Hinauflaufen, Flächen an Chunkgrenzen und das Speichern der Voxelzustände. Im Sammelmodus bleibt ein kombinierter Halbblock bei Platz für nur einen Gegenstand erhalten. Mit ausreichend Platz liefert der Abbau beide Hälften.

Zwei lokale Clients in Edge Headless 158.0.4370.33 prüften die Materialkategorien, das Platzieren und Begehen eines Tonziegeldachs sowie das Zusammenfügen von zwei Eichenhalbblöcken. Beide Clients empfingen dieselben Blockzustände. Nach dem Neustart stellte der isolierte Server die Dachrichtung und den kombinierten Halbblock wieder her. Der Browser meldete keine WebGL-Fehler. Die Stichproben mit stehender Kamera zeigten 55 bis 58 FPS bei 1152 × 800 Renderpixeln, 25 geladenen Chunkspalten und 44 Draw Calls.

## Inselreisen im Einzelspieler

Die Tests prüfen das gemeinsame Routennetz, die unveränderte Fundchance, die Migration einer IndexedDB-Datenbank der Version 1 sowie atomare Inselwechsel bei konkurrierenden Schreibversuchen. Edge Headless 158.0.4370.33 prüfte am lokalen Vite-Server bei 1152 × 800 Pixeln die Kurswahl per Kartenklick, eine erfolglose Suche mit Rückfahrt, die Entdeckung einer Survival-Insel und das unmittelbare Weiterspielen an beiden Anlegestellen. Der Reload stellte die letzte Insel und Position wieder her. Beim Klick auf das alte Ziel blieben Inventar und der ursprüngliche abgebaute Block erhalten. Die Testfahrt verwendete keine Mehrspieler-API und keine Spiel-WebSocket-Verbindung.

## Pixeldialoge

Typprüfung, 289 Tests sowie Client- und Server-Build bestanden. Edge Headless 158.0.4370.33 prüfte den Produktionsbuild bei 1280 × 900 und 430 × 830 Pixeln. Geprüft wurden Pause, Inventar, Weltkarte und Überfahrt sowie die sichtbare Tastaturfokussierung und die Kurswahl auf der schmalen Karte. Die Schrift wurde lokal geladen. Der Build enthielt das versionierte Schriftasset und den Lizenztext. Der lokale Server lieferte die Schrift als `font/ttf` aus.

Dieselbe Edge-Version prüfte die Startansicht mit Pixelstil bei 1280, 768, 430 und 320 Pixeln Breite. Der Titel blieb einzeilig und die Seite passte ohne horizontales Scrollen. Geprüft wurden außerdem Tastaturfokus, Moduswahl, das Erstellen und Fortsetzen einer Einzelspielerwelt sowie das Öffnen der Mehrspieler-Lobby und die Figurenwahl.

## Abbau und fallendes Laub

Typprüfung, 295 Tests sowie Client- und Server-Build bestanden. Edge Headless 158.0.4370.33 prüfte Hand und Axt in der Ego-Ansicht, mehrstufige Risse, den Abbruch beim Loslassen, das unmittelbare Ausblenden des gebrochenen Blocks und die animierten Splitter. Der Bruch im freien Bauen blieb sofortig.

In einem isolierten Mehrspielerraum erhielt der Client den Abbaufortschritt und den Holzgewinn vom Server. Der Testbaum blieb vor dem Abbau des untersten Stammblocks stabil. Beim Absacken meldete der Server neun seitliche Bewegungen von Olivenlaub. Die Tests prüfen reproduzierbare Bewegungen, erhaltene Blöcke nach dem Laden und das Verhalten an Chunkgrenzen, Hindernissen und Wasser.

## Symbolraster für Material und Herstellung

Typprüfung, 295 Tests und Client-Build bestanden. Edge Headless 158.0.4370.33 prüfte reine Symbolkacheln, den Mauswechsel vom Rezept zur Zutat, Namen und Mengen, Einzel- und Stapelherstellung sowie die Tastaturbedienung bei einem Rezept mit fehlender Werkbank. Im Materialkatalog wurden Auswahl und Zuweisung an die Werkzeugleiste geprüft. Bei 320 Pixeln Breite blieben Raster und Materialhinweis im Fenster.

## Holzvarianten, Mausfang und Sichtweite

Typprüfung, 299 Tests, Client- und Server-Build sowie `git diff --check` bestanden. Die Tests prüfen die Werkzeugkette aller neun Holzarten, sieben Bauteilformen je Holzart, atomare Zutatenprüfung und gespeicherte Holzkisten. Der Raumtest verifiziert, dass der Server ein neues Rezept oberhalb von Index 255 erst an der benutzten Werkbank ausführt und die Variante nach dem Laden erhält.

Edge Headless 158.0.4370.33 prüfte am lokalen Vite-Server die unterschiedlichen Symbole für Birken- und Ebenholzbretter, Einzel- und Stapelherstellung und eine Birkenholzspitzhacke an einer Birkenwerkbank. Der Browser bestätigte Keyboard Lock für Escape. Beim Pausieren und Fortsetzen blieb der Pointer Lock bestehen. Gedrückthalten löste nur einen Zustandswechsel aus. Mit Tab und Enter ließ sich die Maus im Pausenmenü freigeben. Escape funktionierte auch im Ziehmodus. Die maximale Sichtweite blieb nach dem Neuladen gespeichert.

Bei stehender Kamera und reduzierter Grafik mit 719 × 496 Renderpixeln meldete das Debugpanel nach dem Laden jeweils 60 FPS. Radius 4 lud 81 Spalten und ergab 80 Draw Calls. Radius 10 lud alle 256 Inselspalten und ergab 213 Draw Calls. Die Messung gilt für diese Szene und Grafikeinstellung.

## Erneuter Mausfang nach Escape

Typprüfung, 301 Tests und der Client-Build bestanden. Edge Headless 158.0.4370.33 prüfte zusätzlich eine gleichoriginige WatchYT-ähnliche Einbettung. Das oberste Dokument erhielt den Keyboard Lock für Escape. Der Canvas im iframe behielt den Pointer Lock beim Öffnen und Schließen der Pause. Im Fenstermodus blieb der zuvor gewählte Mausmodus bei simuliertem Mausfangverlust und abgelehnter Wiederherstellung erhalten. Enter fing die Maus mit einem echten Browseraufruf erneut.

## WatchYT-Rollout für Inselreisen und Wasser

GitOps-Revision `a90f150` veröffentlichte den aktuellen Spielstand der Anwendung mit Client `f2a74c7c-d6a7-41dd-9b86-7de287d65cb8` und Mehrspielerprotokoll 29. Der Container-Build bestand 309 Tests und behielt die 22 Dateien des vorherigen Client-Manifests. Ein isolierter Test mit Kopien aller 32 Inseln und beider Spielerprofile bestätigte den authentifizierten Beitritt zu Neuland mit einer Testsitzung.

Argo CD meldete `Synced` und `Healthy`. Alle 32 Inseln und beide Spielerprofile blieben erhalten. Die 34 aktiven Dateien stimmten bytegenau mit dem privaten S3-Speicher überein. Die öffentliche Spielseite leitet zur WatchYT-Anmeldung weiter. Anonyme Spielinhalte und WebSocket-Upgrades liefern HTTP 401. Der direkte Spielport ist von außen unerreichbar.

## Insel-Prefabs und Bergseen

Typprüfung, 358 Tests, Client- und Serverbuild sowie `git diff --check` bestanden. Die Tests prüfen alle 200 Layouts, die Platzierung über negative Chunkgrenzen, leere Inseln, den freien Hafenbereich und die Wiederherstellung bearbeiteter Prefabs einschließlich ihrer Fernlichter. Ein Bergseetest bestätigt die geschlossene Uferlinie, Schwimmen am tatsächlichen Pegel und konstantes Volumen beim Öffnen des Seebodens. Weitere Tests prüfen die Migration lokaler Spielstände aus IndexedDB-Version 2 und 3 sowie Rezeptverfügbarkeit, Geometrie und Wasserdarstellung der neuen Dekoblöcke.

Die Szenenwerkstatt renderte Bergsee, Hochsitz, Pfahlhaus und Riff mit System-WebKit bei 960 × 540 Pixeln und prüfte die Bauwerke nach einer simulierten Sekunde. Der Alpenprobesee hatte eine Oberfläche auf Y=87. Das Riff wurde unter Wasser aufgenommen. Die Aufnahmen meldeten 83.898 bis 141.198 Dreiecke und 105 bis 203 Draw Calls. Die bestehende Eisrinnenprüfung im Frostfjord bestand ebenfalls.

Bei 960 Planungen auf macOS ARM64 mit Node.js 26.12.0, je 32 Seeds für die 30 benannten Biome und 2.048 Blöcken Inselbreite, erschienen alle 200 Entwürfe. Die Messung für Standortsuche und Aufbau der Bauliste lag bei 0,41 ms im Median und 0,97 ms am 95. Perzentil. Sie umfasst die Seenplanung und misst weder Chunk-Meshing noch FPS.

## Leuchtflora und Unterwasserbauten

Typprüfung, 370 Tests und beide Produktionsbuilds bestanden. Die Tests prüfen die neuen Block- und Gegenstands-IDs, die Emissionsfarben, die Beleuchtung im und über dem Wasser, Voxel-Deltas für gesammelte Pflanzen und den einmaligen Reset älterer Inseln einschließlich Generator 14. Browser- und S3-Migration wurden mit isolierten Spielständen ausgeführt.

System-WebKit renderte die Szene `wasserlicht` bei 960 × 540 Pixeln mit 81 geladenen Chunkspalten. Nach einer simulierten Sekunde enthielt der geprüfte Mondsee 144 leuchtende Pflanzen und ein vollständig versunkenes Quellheiligtum. Drei Aufnahmen zeigen den See vom Ufer, den Tauchgang und die Mondkelche. Je nach Ansicht wurden 119.914 bis 188.108 Dreiecke und 89 bis 139 Draw Calls erfasst. [Nachtszene](../scenes/wasserlicht.ts)

## Regionale Inseln und Alpenrelief

Typprüfung, 418 Tests sowie Client- und Serverbuild bestanden. Die Tests prüfen die 26 Formate, die getrennten Weltgrenzen, gespeicherte Block- und Wasserdeltas an äußeren Koordinaten sowie die Wiederherstellung von Generator-17-Spielständen. Die Prüfszene `regionalalpen` zeigte beim Seed `alpen:Hochgrat` auf 10.000 × 6.144 und 10.000 × 10.000 Blöcken Gipfel auf etwa Y=798 und Y=836. System-WebKit zeichnete die Panorama- und Gipfelansichten mit Standard-LOD bei 1.024 × 576 Pixeln in 15 bis 37 Draw Calls. In der Nahaufnahme sind an einzelnen steilen Gipfelflanken dunkle LOD-Kanten sichtbar. [Prüfszene](../scenes/regionalalpen.ts)

Ein separater Aufruf des Übersicht-Workers für 10.000 × 6.144 Blöcke auf macOS ARM64 mit Node.js 26.12.0 lieferte Höhenraster und Baumdaten in rund 190 ms. Der Aufruf testete die Nachrichten des Workers im selben Node-Prozess. Damit ist die Rechenzeit dieses Aufrufs gemessen. Laufzeit-FPS und Browser-Worker-Transfer sind separate Messgrößen.

## Schnee, Rohstoffe und Prefab-Dateien

Die WebKit-Szene `schneefall` bei 960 × 540 Pixeln zeigte Kohärenz zwischen Schneefall, Auflage auf Stein, Gras und Dach sowie schneefreiem Boden darunter. Die regionale Alpenszene zeigte die Schneeauflage auch aus der Ferne bei 840 × 472 Pixeln. Tests prüfen Braunkohle als Brennstoff, den Feuerstarter aus Feuerstein, Schneegranit an der Schneegrenze, Abtauen nach einem Wetterwechsel und die einmalige Neugenerierung älterer Rechteckinseln in IndexedDB und S3. [Schneeszene](../scenes/schneefall.ts) · [Alpenszene](../scenes/regionalalpen.ts)

Für alle 224 Prefabs wurden IDs, Namen und Reihenfolge sowie die bei drei Seeds und Positionen erzeugten Voxel vor und nach dem Aufteilen verglichen. Die Prüfsummen stimmten überein. [Prefab-Katalog](../src/world/prefabs/island/catalog.ts)

Nach dem Verschieben der konkreten Bauanweisungen und dem Verschachteln der Bauteile ergab derselbe Vergleich erneut identische Prüfsummen. Typprüfung, 422 Tests und beide Produktionsbuilds bestanden. Ein gezielter Test prüft verschachtelte Versätze und Drehungen sowie Geländeanschlüsse in Weltkoordinaten. [Prefab-Tests](../tests/island-prefabs.test.ts)

Mit Generator 20 erzeugen sechs Entwürfe je drei unterschiedliche Voxel-Geometrien auch bei gleichen Maßen und gleicher Drehung. Die Tests prüfen die Wiederholbarkeit und den einmaligen Reset von Generator 19 für aktive und besuchte Browserinseln sowie für Mehrspieler-Spielstände in S3. Typprüfung, 430 Tests und beide Produktionsbuilds bestanden. [Prefab-Tests](../tests/island-prefabs.test.ts) · [Browser-Speichertests](../tests/save.test.ts) · [S3-Speichertests](../tests/s3-save.test.ts)

## Druckausgleich durch tiefe Durchlässe

Ein 20 Block tiefes Reservoir füllt durch eine einen Block hohe Öffnung an einer Chunkgrenze ein zweites Becken. Der Test prüft das Volumen vor und nach dem Transfer, die Fortsetzung nach dem Laden und die Höhe des berechneten Wassermeshes. Die Frostfjord-Eisrinne ergab weiterhin auf beiden Seiten Y=30. Typprüfung, 431 Tests und beide Produktionsbuilds bestanden. [Wassertests](../tests/water-flow.test.ts)

Ein Dammbruchtest vergleicht bei gleichem Anfangspegel Öffnungen von 1 × 1, 6 × 1 und 6 × 6 Blöcken. Nach fünf simulierten Sekunden hat die größte Öffnung am meisten Wasser übertragen. Das Gesamtvolumen bleibt in allen drei Fällen exakt erhalten. Typprüfung, 432 Tests, beide Produktionsbuilds und die Frostfjord-Szenenprüfung bestanden. [Dammbruchtest](../tests/water-flow.test.ts)

## Stadtquartiere, Landbauten und Baumaterialien

Generator 22 registriert 250 Inselentwürfe. Die Tests prüfen die reproduzierbare Platzierung und Variantenwahl, Bauteile über negative Chunkgrenzen, Wohnhäuser auf kleinen Atollen und Archipelen sowie Eingänge und Treppen aller zehn Stadthäuser und Funktionsbauten in vier Ausrichtungen mit der Spielerphysik. Weitere Tests prüfen die sechs Materialserien auf passende Atlasflächen, Rezepte und das Verbinden der Halbblöcke. IndexedDB und der Mehrspielerspeicher wurden beim einmaligen Wechsel von Generator 21 auf 22 geprüft. [Gebäudetests](../tests/architecture-prefabs.test.ts) · [Materialtests](../tests/architecture-blocks.test.ts)

Die Szenenwerkstatt prüfte das Stadtviertel und die fünf Beispiele für Bauernhof, Scheune, Zeltlager, Denkmal und Gipfelwarte nach je 120 Simulationsschritten. System-WebKit auf macOS zeichnete Straßenansicht, Fassade und Innenraum in 980 × 580 Pixeln sowie die fünf Fundorte in 940 × 560 Pixeln. Die Stadtprobe enthält neun Grundstücke einschließlich Gartenhof und Brunnenplatz. Typprüfung, 539 Tests, beide Produktionsbuilds und `git diff --check` bestanden. [Stadtviertel](../scenes/stadtviertel.ts) · [Ländliche Fundorte](../scenes/laendliche-fundorte.ts)

## Hafenlandschaften und verbundene Städte

Generator 23 wurde mit 549 Tests, Typprüfung und beiden Produktionsbuilds geprüft. Die Tests vergleichen das Küstenrelief über 20 Alpen-Seeds, prüfen den Straßenanschluss an die Stadtviertel und validieren echte Asphaltvoxel, begehbare Höhenstufen und die Reihenfolgeunabhängigkeit der Chunks. IndexedDB und S3 wurden beim Wechsel von Generator 22 auf 23 geprüft. [Siedlungstests](../tests/settlements.test.ts)

System-WebKit renderte zwei Alpenhäfen mit flacher Küste beziehungsweise Felsbucht bei 920 × 540 Pixeln. Die Urban-Probe bei 960 × 560 Pixeln zeigte zwei Orte mit 26 Gebäuden und einer gemeinsamen Landstraße. Die Übersicht benötigte 853.897 Dreiecke und 1.106 Draw Calls, die Straßenansicht 282.180 Dreiecke und 260 Draw Calls. Die Szenenwerkstatt erfasst dabei keine Laufzeit-FPS. [Hafenszene](../scenes/hafenrelief.ts) · [Stadtnetz](../scenes/stadtnetz.ts)

## Expeditionsbiome und Fundortdichte

Generator 24 bestand Typprüfung, 581 Tests und beide Produktionsbuilds. Die Tests prüfen die Seed-Auswahl, alle 13 regionalen Baupläne als echte Voxel, den unberührten Hafen, die versunkenen Perlenfunde und die Werkbankkette von der geborgenen Sonnenlinse zum neuen Leuchtblock. IndexedDB und S3 wurden beim Wechsel von Generator 23 auf 24 geprüft. [Expeditionstests](../tests/expeditions.test.ts) · [Interaktionen](../tests/interaction.test.ts)

Die Szenenwerkstatt renderte Bogenmarkt, Perlenhof, Lichterhain, Sonnenlinsengalerie und Wurzelsteigen mit System-WebKit bei 960 × 540 Pixeln. Je Szene waren 81 Chunkspalten geladen und 60 Simulationsschritte ausgeführt. Die Aufnahmen benötigten 108.710 bis 208.056 Dreiecke und 106 bis 128 Draw Calls. [Szenenparameter](../scenes/expeditionsfund.ts)

Auf macOS ARM64 mit Node.js 26.12.0 wurden 624 Planungen gemessen, je zwölf Seeds pro neuem Biom und Einstellung auf ovalen Inseln mit 1.024 × 1.024 Blöcken. Der Median lag bei null, einem, elf und 22 Fundorten. Die dichte Einstellung erreichte in dieser Probe 32 Fundorte. Ihre Planungszeit lag bei 1,92 ms im Median und 3,02 ms am 95. Perzentil. Die Zeitmessung erfasst die erste Abfrage der Fundorte samt nötiger Seen- und Flussplanung. Laufzeit-FPS wurden für diese Änderung nicht gemessen.

## Windklamm

Typprüfung, 594 Tests und beide Produktionsbuilds bestanden. Die Fjordtests prüfen den durchgehenden Meeresspiegel vom Fjordkopf bis zur Mündung in fünf Inselformen, Gneis, Hochweiden und Nadelwald in den Worldgen-Daten, die Fundortdichte, die Unterwasserlage des Kettenkais und die Werkbankrezepte. Die Speicherprüfungen decken den Wechsel von Generator 24 auf 25 in IndexedDB und S3 ab. [Fjordtests](../tests/fjord.test.ts)

System-WebKit renderte auf macOS ARM64 vier Ansichten bei 1.120 × 630 Pixeln. Das Panorama mit 529 geladenen Chunkspalten und LOD-Qualität „Hoch“ zeigte einen 194 Meter langen Meeresarm. Es umfasste rund 1,22 Millionen Dreiecke und 667 Draw Calls. Die drei Nahaufnahmen mit 121 Chunkspalten und Standard-LOD lagen bei 193.592 bis 553.974 Dreiecken und 119 bis 186 Draw Calls. Die Szene verifizierte alle vier regionalen Fundorte und den Tauchgang. Laufzeit-FPS wurden dabei nicht erfasst. [Prüfszene](../scenes/windklamm.ts)

## Rotbruch und Inselatmosphäre

Die Rotbruch-Szene bestätigte fünf regionale Fundorte, Lava in der Brandschlucht und eine 69 Block lange Glutbrücke. Die Tests prüfen begehbare Landungen, lokal auffindbare Rohstoffe und den Funkenflug über offener Lava. IndexedDB und S3 wurden beim Wechsel von Generator 25 auf 26 geprüft. [Rotbruchtests](../tests/rotbruch.test.ts) · [Prüfszene](../scenes/rotbruch.ts)

Die Atmosphärentests prüfen die automatische Auswahl für alle Biome, die unabhängige Speicherung der drei Einstellungen in IndexedDB und das Laden der Optionen beim Mehrspieler-Beitritt. Zwei lokale WebSocket-Clients prüften den Sync mit dem gebauten Server. Nach einem Serverneustart kamen alle drei gespeicherten Werte zurück. Das Zurückstellen des Umgebungseffekts auf Automatisch ließ die Wetter- und Himmelsauswahl erhalten. [Atmosphärentests](../tests/island-atmosphere.test.ts)

System-WebKit zeichnete auf macOS ARM64 elf Ansichten bei 1.120 × 630 Pixeln, darunter Sternennebel und Leuchtsporen über den Mondseen, Perlmuttwolken in der Südsee und Asche mit Funkenflug in Rotbruch. Mit 81 Chunkspalten lagen die zehn Automatik- und Vergleichsaufnahmen bei 73.139 bis 218.866 Dreiecken und 66 bis 117 Draw Calls. Die Rotbruch-Nahaufnahme mit 121 Spalten benötigte 170.732 Dreiecke und 154 Draw Calls. Die Werkstatt erfasst keine Laufzeit-FPS. Typprüfung, 607 Tests, beide Produktionsbuilds und `git diff --check` bestanden. [Atmosphärenszene](../scenes/insel-atmosphaere.ts)

## Nebelkrone

Generator 27 bestand die Typprüfung, 615 Tests und beide Produktionsbuilds. Die Tests prüfen die Seed-Auswahl, Fundorte auf kleinen Inseln, die Startressourcen, die Rezepte sowie den synchronisierten Grabdunst, Irrlichter und beide neuen Himmelsereignisse. Die Spielerphysik läuft von der Treppe bis in die erhöhte Abtei und hinab in die trockene Gruft. Die Abtei hält nach 120 Simulationsschritten. Die Speicherprüfungen decken den einmaligen Wechsel von Generator 26 auf 27 in IndexedDB und S3 ab. [Biomtests](../tests/nebelkrone.test.ts)

System-WebKit zeichnete auf macOS ARM64 fünf Ansichten mit je 81 geladenen Chunkspalten bei 1.120 × 630 Pixeln. Sichtbar waren die Abtei mit Grablichthimmel und Irrlichtern, die grün beleuchtete Gruft sowie die Korona über der Abtei. Die Aufnahmen lagen bei 69.170 bis 151.086 Dreiecken und 75 bis 130 Draw Calls. Laufzeit-FPS wurden dabei nicht erhoben. [Prüfszene](../scenes/nebelkrone.ts)

## Grauweite

Typprüfung, 623 Tests und beide Produktionsbuilds bestanden. Die Tests prüfen trockene Steppenflächen und grüne Quellufer, begehbare Rippenbögen nach 120 Simulationsschritten, den Aufstieg auf die Kalkgratwarte, den über Wasser stehenden Pfahlbau, den vollständig versunkenen Wellenhof, die Materialrezepte und den einmaligen Wechsel von Generator 27 auf 28 in IndexedDB und S3. [Biomtests](../tests/grauweite.test.ts)

System-WebKit auf macOS ARM64 zeichnete alle fünf Fundorte des Seeds `grauweite:Windbecken 0~reich` bei 1.120 × 630 Pixeln. Mit 72 bis 81 geladenen Chunkspalten umfassten die Ansichten 108.791 bis 154.101 Dreiecke und 123 bis 142 Draw Calls. Laufzeit-FPS wurden dabei nicht gemessen. [Prüfszene](../scenes/grauweite.ts)

## Kronenfall

Typprüfung, 632 Tests und beide Produktionsbuilds bestanden. Die Tests prüfen die Seed-Auswahl, Startressourcen, Flussmündung und Hafen, sechs regionale Fundorte, den Aufstieg vom Gelände bis in den Burghof und den Abstieg zur Zisterne. Im Test bleiben die Wasserbecken, die Kapellenfenster und die Gerstenreihen nach 120 Simulationsschritten intakt. Weitere Tests prüfen Texturen, Rezepte und die einmalige Neugenerierung von Generator 28 auf 29 in IndexedDB und im S3-Speicherpfad. [Biomtests](../tests/kronenfall.test.ts)

System-WebKit zeichnete auf macOS ARM64 sieben Ansichten bei 1.120 × 630 Pixeln mit jeweils 81 geladenen Chunkspalten. Die Ansichten umfassten 84.707 bis 152.763 Dreiecke und 74 bis 119 Draw Calls. Laufzeit-FPS wurden dabei nicht gemessen. [Prüfszene](../scenes/kronenfall.ts)

## Grenzen der Abnahme

Chrome, Firefox und Safari sowie die Wiedergabe über physische Lautsprecher bleiben offen. Die ursprüngliche Browserabnahme wechselte nach zwei Zeitüberschreitungen des T3-Snapshots zu Edge. Vite meldet für das größte minifizierte JS-Bundle seine 500-kB-Größenwarnung. Das Bundle liegt bei rund 875 kB beziehungsweise 253 kB gzip-komprimiert.

## Regionale Fundorte in Generator 30

Die Generatorprüfung fand alle 112 Entwürfe auf Inseln der jeweils zugehörigen 56 Biome. Sie prüft die drei Bauvarianten je Entwurf, die 56 Werkbankrezepte, die Übereinstimmung von Fernansicht und Blockdaten an repräsentativen Stellen und freie Durchgänge in den Riffbögen. Im Mondsee liegt der geprüfte Bau vollständig unter dem Wasserspiegel eines höher gelegenen Süßwassersees. Die Speicherprüfungen decken die einmalige Neugenerierung von Generator 29 auf 30 in IndexedDB und im S3-Speicherpfad ab. [Regionale Tests](../tests/regional-biomes.test.ts)

Acht Ansichten wurden mit System-WebKit auf macOS ARM64 bei 1.120 × 630 Pixeln gerendert und gesichtet. Jede Szene lädt 49 Chunkspalten einer 768 × 768 großen Insel und berechnet vor der Aufnahme 120 Simulationsschritte. Die Einzelbilder enthielten 40.368 bis 228.180 Dreiecke sowie 66 bis 133 Draw Calls. Die Szene lässt sich etwa mit `npm run scene -- biom-fundorte --set biom=mondseen --set ort=reef` reproduzieren. Für Laufzeit-FPS ist ein interaktiver Benchmark erforderlich. [Prüfszene](../scenes/biom-fundorte.ts)

Typprüfung, 640 Tests, beide Produktionsbuilds und `git diff --check` bestanden. Vite weist weiterhin auf zwei Client-Bundles mit mehr als 500 kB vor gzip hin.

## Lavafluss und Abkühlung

Die neun neuen Tests prüfen die langsamere Abwärtsbewegung, den Durchfluss über Chunkgrenzen, die endliche Lavamenge nach dem Laden, die drei Gesteinsprodukte, den Erhalt angrenzenden und verdrängten Wassers, die Platzierung im Kreativmodus, Server-Blockereignisse auf einem Client mit noch ungeladener Chunkspalte und übereinstimmende Eckhöhen an Meshgrenzen. Typprüfung, 649 Tests, beide Produktionsbuilds und `git diff --check` bestanden.

Die Szenenwerkstatt prüfte den Lavakanal nach 55 Simulationsschritten. Alle drei Gesteinsprodukte erschienen und die vom Wasser getrennte Lavaprobe behielt ihre 24 Volumeneinheiten. System-WebKit zeichnete auf macOS ARM64 ein Einzelbild mit 1.120 × 630 Pixeln, 24.656 Dreiecken und 19 Draw Calls. Die Rotbruch-Szene bestätigte außerdem ihren generierten Lavastreifen und die Glutbrücke. [Lavakanal](../scenes/lavakanal.ts) · [Lavatests](../tests/lava-flow.test.ts)

## Nebel über Detailblöcken und Fern-LOD

Die Sichtprüfung in System-WebKit auf macOS ARM64 deckte Kronenfall, Nebelkrone bei Nacht, Frostfjord bei Schneesturm, Südsee bei Nebelregen, Aschelande und Alpen ab. Die Kronenfall-Szene zeigt dieselbe Kameraposition bei klarer Sicht, Wetternebel und reinem Bodennebel. Drei gesetzte Leuchtblöcke verteilen sich auf unterschiedliche Entfernungen. Die Höhlenprobe zeigt die beleuchtete Innenwand und den Nebel auf der gegenüberliegenden Felswand. Die 1.120 × 630 großen Einzelbilder umfassten 14 bis 149 Draw Calls und rund 44.000 bis 138.100 Dreiecke. In der Alpenprobe ist an derselben steilen LOD-Kante sowohl im Nebel als auch bei klarer Sicht ein schmaler Geometriespalt sichtbar. [Biomnebel](../scenes/biom-nebel.ts) · [Höhlenöffnung](../scenes/nebelkante.ts)

Typprüfung, 652 Tests, Client- und Serverbuild sowie `git diff --check` bestanden. Die gezielten Tests prüfen den klimabhängigen Sichtbereich, gemeinsame Nebelwerte für Feuer und Fernlichter und den Bodennebel unter Baumkronen und Gebäudedächern. [Nebeltests](../tests/ground-mist.test.ts)

## Leistungsmessung und Frame-Kosten

Der neue Benchmark `npm run bench` verglich den Stand vor den Performance-Änderungen mit dem Branch `t3/browsergame-performance-fixes`. Gemessen wurde mit System-WebKit auf einem Apple M5 Pro bei 1600 × 900 Fensterpixeln mit 480 Frames pro Profil. Die Werte sind Mediane aus je drei abwechselnden Läufen und enthalten das Warten auf die GPU.

| Route | Profil | Frame vorher | Frame nachher | CPU vorher | CPU nachher | Schattenpässe/s |
| --- | --- | --- | --- | --- | --- | --- |
| Stand | Reduziert | 1,32 ms | 1,27 ms | 0,26 ms | 0,25 ms | 0 → 0 |
| Stand | Realistisch | 2,50 ms | 2,38 ms | 0,44 ms | 0,37 ms | 3,3 → 0,1 |
| Stand | Ultra | 3,89 ms | 3,56 ms | 0,52 ms | 0,39 ms | 3,3 → 0,1 |
| Flug | Reduziert | 1,65 ms | 1,53 ms | 0,67 ms | 0,56 ms | 0 → 0 |
| Flug | Realistisch | 2,99 ms | 2,93 ms | 0,77 ms | 0,81 ms | 15 → 15 |
| Flug | Ultra | 4,61 ms | 4,69 ms | 0,94 ms | 1,09 ms | 15 → 15 |

Bei stehender Kamera und Tageslicht entfällt fast jede Neuberechnung der Schattenkarte. Beim Flug liegen die Unterschiede innerhalb der Schwankung von bis zu 15 Prozent zwischen zwei Läufen. Dort erneuern Bewegung und Spiegelung beide Zusatzpässe jeweils rund 15-mal pro Sekunde. Der Himmel ohne Überzeichnung bringt auf dieser GPU keinen messbaren Gewinn, vermutlich weil Apple-GPUs verdeckte undurchsichtige Flächen ohnehin vor dem Shading verwerfen. Auf schwächerer Hardware und klassischen Desktop-GPUs steht die Messung aus. Dreizehn Vergleichsbilder der Szenenwerkstatt blieben nach den Renderänderungen pixelgleich. [Messflug](../scenes/messflug.ts)

### Spiegelpass

Der Spiegelpass überspringt jetzt Detailabschnitte, die vollständig unter der Wasserlinie liegen, sowie die Grashalme. Entlang des Messflugs sank er je Erneuerung von 67 auf 53 Draw Calls und von rund 167.000 auf 115.000 Dreiecke. Die 32 geprüften Ansichten aus Seegang, Wasserstellen, Steg-Wanderweg, Inselatmosphäre, Versunkener Gruft und Messflug blieben pixelgleich. Auf dem Apple M5 Pro änderte sich die Framezeit dadurch nicht messbar. Selbst ganz ohne Spiegelpass lag sie dort nur 0,3 bis 0,4 ms niedriger. Ein Lauf ohne Wechsel der globalen Clipping-Ebene zeigte keine geringere CPU-Zeit. Die Programmauswahl beim Wechsel kostet also kaum etwas.
