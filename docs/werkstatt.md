# Entwicklungswerkzeuge

```sh
npm run typecheck
npm test
npm run build
npm run build:server
cargo test --locked --manifest-path server-rust/Cargo.toml
```

## Szenenwerkstatt

Mit einem Befehl baust du einen Torbogen und erhältst zwei PNG-Aufnahmen aus dem Spielrenderer. Die Werkstatt arbeitet lokal in einer eigenen Welt im Arbeitsspeicher.

```sh
npm run scene
npm run scene -- torbogen --set breite=11 --set material=basalt --view gesamt
npm run scene -- frostfjord --set ticks=150 --view wasserlinie
npm run scene -- frostfjord --check
npm run scene -- insel-fundorte --set ort=riff
npm run scene -- insel-fundorte --set ort=galerie
npm run scene -- expeditionsfund --set biom=nordwerk
npm run scene -- expeditionsfund --set biom=wurzelwildnis
npm run scene -- expeditionsfund --set biom=sporendelta
npm run scene -- hangkloster
npm run scene -- lotsenhaus --set signal=an
npm run scene -- stadtbibliothek --set archiv=offen
npm run scene -- sonnenlinsengalerie --set schloss=offen
npm run scene -- windring --set wetter=gewitter
npm run scene -- perlenhof --set muschel=offen
npm run scene -- wegbauernhof --set seed=3
npm run scene -- glaswerk --set ablass=offen
npm run scene -- bogenmarkt
npm run scene -- terrassenherberge --set quellstein=an
npm run scene -- reifgratwarte --set wetter=blizzard
npm run scene -- lichterhain --set spur=an
npm run scene -- mosaikvilla --set mosaik=frei
npm run scene -- salzsiederhof --set zulauf=rechts
npm run scene -- rotkante --set steg=offen
npm run scene -- leinwandstation --set segel=gespannt
npm run scene -- gipfelwarte --set kuppel=offen
npm run scene -- klanghof --set klang=richtig
npm run scene -- wasserstellen --set ort=trog
npm run scene -- waldarbeit --set ort=koehler
npm run scene -- walduebergaenge --set ort=farnsteg
npm run scene -- weggarten --set ort=terrasse
npm run scene -- wanderlager --set feuer=an
npm run scene -- bergschutzhutten --set ort=winterlager
npm run scene -- kuestenarbeit --set ort=netze
npm run scene -- tauchfunde --set ort=wrack
npm run scene -- gezeitenwerk --set ort=kai
npm run scene -- brennhoefe --set ort=ziegelhof
npm run scene -- totholz --set ort=hohlbuche
npm run scene -- wurzelkloster --set variante=0
npm run scene -- waldkapelle --set siegel=versiegelt
npm run scene -- lod-kante --set lod=low
npm run scene -- lod-meer
npm run scene -- inselstart
npm run scene -- detailgrat --set sichtweite=16
npm run scene -- regionalalpen --set format=quadrat
npm run scene -- schneefall
npm run scene -- stadtviertel --set seed=0
npm run scene -- laendliche-fundorte --set ort=zelte
npm run scene -- laendliche-fundorte --set ort=karawanserei
npm run scene -- kampfplatz --view bosskampf
```

Die Bilder liegen unter `artifacts/scenes/<szenenname>/`. Die zugehörige `scene.json` enthält Seed, Chunkbereich, Parameter, Kameras, Messwerte und die tatsächlich aufgenommenen Bilder. `--out <ordner>` hält Varianten getrennt. Mit `--size 1280x720` setzt du die Auflösung. Pro Aufruf teilen sich alle Kameras Texturen und Chunkmeshes.

Auf macOS nutzt die Aufnahme das System-WebKit in einer unsichtbaren Ansicht. Der erste Aufruf kompiliert den kleinen Helfer mit den Xcode Command Line Tools. Als zweiter Aufnahmeweg lässt sich ein vorhandenes Chromium Headless über `WUERFELWILD_CHROMIUM` angeben. `--check` führt die Szene und ihre Sollwertprüfungen direkt in Node.js aus. Eine Abweichung liefert Exitcode 1. Im Aufnahmemodus bleiben die Bilder der Abweichung zur Diagnose erhalten.

Eine neue Datei `scenes/<name>.ts` mit einem Standardexport aus `defineScene` genügt. `npm run scene -- --list` findet sie automatisch. Mit `mobs` stellt eine Szene Mobs auf, wählt einen davon aus und spielt Kampfereignisse wie eine angekündigte Fläche ab. Der Torbogen zeigt die parametrische Bauweise, die Eisrinne einen nachgestellten Abbau mit Wasserphysik. [Torbogen](../scenes/torbogen.ts) · [Prefab des Torbogens](../scenes/prefabs/stone-arch.ts) · [Frostfjord](../scenes/frostfjord.ts)

## Leistungsmessung

Der Benchmark fliegt die Ansichten einer Szene als Kamerafahrt ab und misst jedes Grafikprofil im Spielrenderer der Szenenwerkstatt. Die Standardszene `messflug` führt über Morgenbucht vom Steg über die Stille Wache den Hang hinauf auf einen Kamm mit Blick aufs Meer. Mit `route=stand` bleibt die Kamera am Steg stehen.

```sh
npm run bench
npm run bench -- --set route=stand --profile normal,ultra
npm run bench -- --frames 960 --compare artifacts/bench/<früherer-lauf>.json
```

Vor der Messung fliegt der Benchmark die Route einmal ungemessen ab und wartet am Start, bis die Fernlandschaft installiert ist. Danach misst er jeden Frame zweimal: die CPU-Zeit bis zur Übergabe an WebGL und die Gesamtzeit, bis die GPU fertig ist. Wetteruhr und Tageszeit laufen wie im Spiel mit 60 Hz weiter. Die Tabelle zeigt Mittelwert, p50, p95, p99 und Maximum, dazu Draw Calls, Dreiecke sowie Schatten- und Spiegelungspässe pro Sekunde. Darunter folgen Draw Calls und Dreiecke je Spiegelpass und die CPU-Zeit jeder Renderphase. Jeder Lauf landet mit Commit und Einzelwerten unter `artifacts/bench/`. `--compare` zeigt die Änderung gegenüber einem früheren Lauf in Prozent.

WebKit rundet Zeitstempel auf eine Millisekunde. Der Mittelwert ist deshalb die genaueste Größe. Das Warten auf die GPU reiht CPU- und GPU-Arbeit hintereinander, sodass die Werte über der Framezeit im laufenden Spiel liegen. Für Vergleiche zwischen zwei Ständen bleiben sie aussagekräftig. Chunk-Streaming und Worker misst der Benchmark nicht, denn die Szene lädt alle Spalten vorab. Zwischen zwei Läufen schwanken die Mittelwerte auf einem Apple M5 Pro um bis zu 15 Prozent. Vergleiche daher mehrere abwechselnde Läufe. Der Chromium-Weg nutzt SwiftShader und misst damit Software-Rendering. [Messflug](../scenes/messflug.ts) · [Messschleife](../tools/bench/measure.ts)

## Assets mit Blender erstellen

Mit `npm run blender -- tools/blender/smoke.py` erzeugst du eine editierbare Szene, ein GLB-Modell, eine Holztextur und ein Vorschaubild. Die [Blender-Anleitung](../tools/blender/README.md) beschreibt den lokalen Workflow für weitere Assets. Für Heldenfiguren gilt die [Figurenanleitung](figuren/ANLEITUNG.md).
