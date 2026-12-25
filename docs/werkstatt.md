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

Für einen Vergleich rendert `npm run scene -- torbogen --webgpu --out artifacts/scenes/torbogen-webgpu` dieselben Kameras mit dem Prototyp. Die Aufnahme bricht ab, wenn WebGPU nicht verfügbar ist. Im Feld `engine` jeder Weltaufnahme in `scene.json` steht die verwendete Engine. Der Figureneditor verwendet weiterhin WebGL 2.

Mit `npm run scene -- grafikschau --webgpu --set kamera=regen --set varianten=profile` vergleichst du „Realistisch“, „Ultra“ und „Kino“ bei gleichem Wetter. Mit `varianten=alle` zeichnet die [Grafikschau](../scenes/grafikschau.ts) auch die Einzeleffekte, mit `varianten=hand` die drei Ansichten mit Ego-Hand. Für einen Vergleich mit WebGL 2 lass `--webgpu` weg und gib je Engine ein eigenes Ausgabeverzeichnis mit `--out` an.

Mit `npm run scene -- grafikschau --set kamera=mauer --set varianten=texturen --size 1280x720` zeichnest du dieselbe Mauer mit „Hoch“, „Nahdetails · 1024 px“ und allen drei HiRes-Stufen. Für die [Beispielbilder](szenenbilder/grafikschau/texturen/) wurde `--webgpu` verwendet. Mit `--view hires512` erhältst du nur diese Stufe. Die Werkstatt erzeugt die Texturen vor der Aufnahme synchron und verwendet den Bildcache des Spiels nicht.

Die [Szene Mondreise](../scenes/mondreise.ts) stellt die [Stationen und Flugbilder](inselwelt.md#mit-der-rakete-zum-mond) nach. Für `temperate` steht die Rakete am Seitensteg von `Himmelsbrücke~rakete`. Bei einem Mond erzeugt `seed=13` den Seed `Selene-13`. Wähle `kratermeer` (7), `eisnadeln` (52), `glutgraeben` (22), `prismenhain` (13) oder `rostplateaus` (18) für die abgebildeten Varianten. Die Kameras heißen `station`, `basis`, `umgebung`, `ankunft`, `orbit` sowie `start` auf der Insel und `landung` auf dem Mond.

```sh
npm run scene -- mondreise --set biom=temperate --view start --size 1280x720
npm run scene -- mondreise --set biom=eisnadeln --set seed=52 --view landung --size 1280x720
npm run scene -- mondreise --set biom=prismenhain --set seed=13 --view ankunft --webgpu
```

Die [Szene Mondfundorte](../scenes/mondfundorte.ts) zeigt einen einzelnen [Fundort auf einem Mond](inselwelt.md#fundorte-auf-den-monden). `biom` und `seed` wählen den Mond wie bei der Mondreise, `fundort` zählt die sechs Bauten von 0 bis 5 durch. Die 0 ist immer das Wahrzeichen, 3 bis 5 sind die drei Exemplare des kleinsten Entwurfs. Die Ausgabe nennt Anker, Ausrichtung und gewählte Varianten. Jeder Fundort hat die Ansichten `schraeg`, `front` und `rueckseite`, dazu kommen [eigene Kameras je Entwurf](../scenes/moon-views/). Steht ein Pfeiler im Bild, hebt die Szene die Kamera an oder rückt sie näher heran.

```sh
npm run scene -- mondfundorte --set biom=kratermeer --set seed=5 --set fundort=0 --view erde --size 1280x720
npm run scene -- mondfundorte --set biom=prismenhain --set seed=2 --set fundort=0 --view ankunft --size 1280x720
npm run scene -- mondfundorte --set biom=rostplateaus --set seed=3 --set fundort=2 --view abgrund --size 1280x720
```

Weitere Beispiele für die Szenenwerkstatt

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
npm run scene -- hoehlennetz --set ort=lavasee
npm run scene -- unterwelt --set zone=kristall
npm run scene -- geheimgang --set gang=2
npm run scene -- tempel --set tempel=felsentempel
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

Der Benchmark fliegt die Ansichten einer Szene als Kamerafahrt ab und misst jedes Grafikprofil im Spielrenderer der Szenenwerkstatt. Die Standardszene `messflug` führt über Morgenbucht vom Steg über das Ufer und den Purpurgarten den Hang hinauf auf einen Kamm mit Blick aufs Meer. Mit `route=stand` bleibt die Kamera am Steg stehen.

```sh
npm run bench
npm run bench -- --set route=stand --profile normal,ultra
npm run bench -- --frames 960 --compare artifacts/bench/<früherer-lauf>.json
```

Vor der Messung fliegt der Benchmark die Route einmal ungemessen ab und wartet am Start, bis die Fernlandschaft installiert ist. Wetteruhr und Tageszeit laufen mit 60 Hz weiter. Der Benchmark erfasst die CPU-Zeit bis zur Übergabe der Zeichenbefehle und die Gesamtzeit bis zum Abschluss der GPU-Arbeit. Dafür liest WebGL 2 ein Pixel, während WebGPU mit `queue.onSubmittedWorkDone()` auf das aktive Gerät wartet. Die Tabelle zeigt Mittelwert, p50, p95, p99 und Maximum, dazu Draw Calls, Dreiecke sowie Schatten- und Spiegelungspässe pro Sekunde. Darunter folgen Draw Calls und Dreiecke je Spiegelpass und die CPU-Zeit jeder Renderphase. Jeder Lauf landet mit Engine, Blockgröße, Commit und Einzelwerten unter `artifacts/bench/`. `--compare` zeigt die Änderung gegenüber einem früheren Lauf mit derselben Blockgröße in Prozent.

### WebGL 2 und WebGPU vergleichen

Der Benchmark verwendet auf dem Mac standardmäßig System-WebKit. Die [Messung nach dem Desktop-Build](VERIFICATION.md#webgl-2-und-webgpu-nach-dem-desktop-build) enthält zusätzlich Ergebnisse aus der Electron-Laufzeit der App. Verwende für beide Engines ausdrücklich `--profile normal`, damit WebGL 2 und WebGPU jeweils genau das Profil „Realistisch“ durchlaufen.

Die ersten beiden Läufe messen „Realistisch“ mit je 480 Bildern. Beide Engines zeichnen Sonnenschatten und Landschaftsspiegelungen mit derselben Kamera und Taktung. Prüfe die gemeldete Renderauflösung und die Zahl der Aktualisierungen beider Effekte. Die letzten beiden Läufe schalten Schatten und Spiegelungen ab und verwenden den klassischen Materialmodus. So bleibt die Auflösung gleich. Das Profil „Reduziert“ würde die Kantenlänge automatisch auf 62 Prozent senken. [Messung mit Wetter und Bildeffekten](VERIFICATION.md#webgpu-mit-wetter-und-bildeffekten) · [WebGPU vor und nach der Shader-Optimierung](VERIFICATION.md#webgpu-shader-und-uniforms) · [WebGPU nach der Korrektur der HDR-Ziele](VERIFICATION.md#webgpu-pipelines-und-lichtfeld)

```sh
npm run bench -- messflug --size 1920x1080 --batch 16 --profile normal
npm run bench -- messflug --size 1920x1080 --batch 16 --profile normal --webgpu
npm run bench -- messflug --size 1920x1080 --batch 16 --profile normal+shader=classic+shadowResolution=off+lightSources=4
npm run bench -- messflug --size 1920x1080 --batch 16 --profile normal+shader=classic+shadowResolution=off+lightSources=4 --webgpu
```

Standardmäßig wartet der Benchmark nach jedem Bild auf die GPU. Das erfasst langsame Einzelbilder, schränkt aber die Überlappung von CPU- und GPU-Arbeit ein. Mit `--batch 16` wartet er nach jeweils 16 Bildern. Die Gesamtzeit pro Bild ergibt sich dann aus der Blockdauer geteilt durch 16. Die Perzentile beziehen sich auf diese Blockmittel. Die CPU-Werte werden weiterhin je Bild erfasst. Die Blockgröße muss die Anzahl der Bilder ohne Rest teilen.

WebKit rundet Zeitstempel auf eine Millisekunde. Die Wartezeiten der beiden Grafik-APIs verursachen unterschiedlichen Aufwand. Vergleiche daher mehrere abwechselnde Läufe und beurteile den Durchsatz über größere Blöcke. Die Szene lädt alle Spalten vorab. Chunk-Streaming, Spielsimulation und Bildschirmausgabe kommen im laufenden Spiel hinzu. Aus diesen Messungen lassen sich keine Spiel-FPS ableiten. Der Chromium-Weg nutzt für WebGL SwiftShader und misst damit Software-Rendering. [Messflug](../scenes/messflug.ts) · [Messschleife](../tools/bench/measure.ts)

### HiRes-Texturen vergleichen

Der [HiRes-Vergleich](VERIFICATION.md#webgl-und-webgpu-mit-hires-texturen) kombiniert den Messflug mit einer Nahaufnahme. Im Flug blenden die Materialdetails mit der Entfernung aus. Vor der Mauer füllen sie einen großen Teil des Bildes. Verwende für die Nahaufnahme `varianten=realistisch`, damit beide Szenen dieselben Grafikeinstellungen nutzen. Die Bildreihe `varianten=texturen` schaltet zusätzlich Parallax ein.

```sh
profile=normal+textureQuality=high,normal+textureQuality=hires256,normal+textureQuality=hires1024,normal+textureQuality=hires512
npm run bench -- messflug --profile "$profile" --size 1920x1080 --frames 480 --batch 16
npm run bench -- messflug --profile "$profile" --size 1920x1080 --frames 480 --batch 16 --webgpu
npm run bench -- grafikschau --set kamera=mauer --set varianten=realistisch --profile "$profile" --size 1920x1080 --frames 480 --batch 16
npm run bench -- grafikschau --set kamera=mauer --set varianten=realistisch --profile "$profile" --size 1920x1080 --frames 480 --batch 16 --webgpu
```

Für natives Gelände ergänze bei WebGPU `--native-terrain`. Die Befehle verwenden auf dem Mac System-WebKit. Die dokumentierte Desktop-Messung nutzt dieselbe [Messschleife](../tools/bench/measure.ts) in Electron. Da die Simulationsuhr zwischen Profilen weiterläuft, sollte jede Stufe einmal an jeder Position stehen. Verwende in einem Durchgang bei allen Engines dieselbe Reihenfolge und wechsle zwischen Durchgängen die Start-Engine. Bildaufbau und Upload der Texturen erfolgen vor der Zeitmessung.

### Geländeabschnitte zusammen zeichnen

Bei ausgewählter WebGPU-Engine zeichnet das Spiel geeignetes Gelände mit [Vertex Pulling](#vertex-pulling-testen). Szenenexport und Benchmark verwenden mit `--webgpu` denselben Standard. Mit `--direct-terrain` zeichnet der Benchmark die Abschnitte einzeln. Mit `--terrain-batches` zeichnet er mehrere sichtbare Abschnitte über einen gemeinsamen indizierten Zeichenbefehl mit Indexcache. Das gilt für undurchsichtiges Gelände im Hauptbild, in der Spiegelung und im Schattenpass. Gras, Glas und Wasser behalten ihre eigenen Zeichenbefehle. Der [Aufbau der Puffer](ARCHITECTURE.md#statische-geometrie-gemeinsam-zeichnen) lässt sich unabhängig vom Spiel wiederverwenden.

```sh
npm run bench -- messflug --webgpu --direct-terrain --size 1920x1080 --batch 16 --out artifacts/bench/einzeln.json
npm run bench -- messflug --webgpu --terrain-batches --size 1920x1080 --batch 16 --compare artifacts/bench/einzeln.json
```

Bei den Three.js-Varianten steht im JSON-Feld `batchTerrain` `false` für die direkte Ausgabe, `true` für den Indexcache und `"pull"` für Vertex Pulling. Vergleiche `calls` und `mirror.calls` bei gleichen Dreieckszahlen sowie `phases.draw`, `cpu.mean` und `frame.mean`. Die Option `--batch 16` bestimmt unabhängig davon die Häufigkeit des GPU-Abgleichs. Für eine isolierte Messung der gemeinsamen Zeichenbefehle `--bundles` weglassen.

Beim Indexcache behält jede der drei Kameras ihre Indexdaten auf der GPU. Um die [Wiederverwendung bei ruhender Kamera](VERIFICATION.md#weniger-gpu-kopien-beim-gelände) zu prüfen, beide Befehle zusätzlich mit `--set route=stand` am Steg ausführen. `calls` zählt Zeichenbefehle. Die Kopierbefehle haben wir für die Abnahme separat gezählt.

### Vertex Pulling testen

Mit `--webgpu` fasst der Benchmark die gleichen Abschnitte zusammen und lässt den [Vertexshader die Indexdaten lesen](ARCHITECTURE.md#vertex-pulling). Der bisherige Schalter `--vertex-pulling` wählt diesen Standard ausdrücklich aus. Für einen direkten Vergleich der beiden Verfahren genügt dieselbe Route mit gleichem Profil und GPU-Abgleich.

```sh
npm run bench -- messflug --webgpu --terrain-batches --size 1920x1080 --batch 16 --out artifacts/bench/batches.json
npm run bench -- messflug --webgpu --size 1920x1080 --batch 16 --compare artifacts/bench/batches.json
```

Für die Kontrolle mit ruhender Kamera in beiden Läufen `--set route=stand` ergänzen.

### Natives WebGPU-Gelände testen

Rufe das Spiel mit `?nativeTerrain=1` auf und wähle unter **Esc → Grafik → Grafik-Engine** die WebGPU-Engine. **F3** zeigt „WebGPU (natives Gelände)“ und „WGSL + TSL“. Entferne den Parameter und lade die Seite neu, um wieder den regulären WebGPU-Pfad zu verwenden. Der Schalter gilt nur für die aktuelle URL.

```sh
npm run scene -- torbogen --webgpu --native-terrain
npm run bench -- messflug --webgpu --size 1920x1080 --frames 480 --batch 16 --out artifacts/bench/three.json
npm run bench -- messflug --webgpu --native-terrain --size 1920x1080 --frames 480 --batch 16 --compare artifacts/bench/three.json
```

Bei `nativeTerrain: true` erzeugt der [native Renderer](ARCHITECTURE.md#natives-webgpu-gelände) eigene WebGPU-Befehle und liest die Indizes per Vertex Pulling. `batchTerrain: false` bezieht sich dann auf das abgeschaltete Three.js-Batching. Der Schalter lässt sich nur mit WebGPU und ohne weitere Geländeoptionen oder Render-Bundles verwenden. Fällt die Ausgabe auf WebGL zurück, bricht die Werkstatt den nativen Lauf ab.

Mit `--webgpu --native-terrain --check-pixels` dient der reguläre WebGPU-Pfad mit Vertex Pulling als Referenz. Schon ein abweichender Farbkanal führt zum Fehlerstatus. Der [bisherige Bildvergleich](VERIFICATION.md#natives-webgpu-gelände) zeigt noch Unterschiede.

Für einen [Vergleich der Framework-Versionen](VERIFICATION.md#webgpu-module-in-slop3js) müssen beide Stände den nativen Pfad verwenden. Führe denselben Messflug vor und nach der Änderung mit denselben Einstellungen aus. Vergleiche die Werte für Hauptbild, Spiegelung und Schatten. Die typgeprüften Integrationsbeispiele sind nach `npm ci` offline abrufbar.

```sh
npx --no-install slop3 show webgpu/uniform-block
npx --no-install slop3 show webgpu/texture-bindings
npx --no-install slop3 show voxel/sections
```

### Pipelines und Kameras prüfen

Die [drei Module](ARCHITECTURE.md#slop3js) lassen sich einzeln abfragen. Der Messflug darunter verwendet die drei Profile der [Abnahme](VERIFICATION.md#webgpu-pipelines-und-kameras-in-slop3js). Für den Versionsvergleich auf beiden Ständen dieselbe Laufzeit und Profilreihenfolge verwenden.

```sh
npx --no-install slop3 show webgpu/render-pipelines
npx --no-install slop3 show three/planar-reflection
npx --no-install slop3 show three/temporal-camera
npm run bench -- messflug --webgpu --native-terrain --size 1920x1080 --frames 480 --batch 16 \
  --profile normal+textureQuality=high,normal+antialiasing=taa+motionBlur=cinematic,normal+antialiasing=msaa4+textureQuality=hires512
```

Bei einem Bildvergleich ist auch der Zeitpunkt des letzten Spiegelbilds relevant. Bei adaptiver Taktung kann er schon zwischen zwei unveränderten Läufen schwanken. Die zusätzliche WebGL-Bildprüfung der Abnahme lief in einer lokalen Testkopie. Der reguläre Schalter `--check-pixels` ist für WebGPU vorgesehen.

### Grafikmodus in slop3.js wählen

Auf der [Startseite von slop3.js](https://frankhildebrandt.github.io/slop3.js/) steht der Schalter unter dem Installationsbefehl. **Performance** bevorzugt WebGPU mit voller Qualität. Fehlt das Gerät oder geht es verloren, erscheint **WebGL 2 · Auto**. Klicke erneut auf **Performance**, um WebGPU noch einmal anzufordern. **Fallback** startet direkt mit WebGL 2. Die Website merkt sich deine Wahl, sofern der Browser lokalen Speicher erlaubt. Browsercraft behält seine eigenen Grafikeinstellungen.

Öffne das [Polarlicht](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/aurora/), pausiere die Vorschau und verschiebe den ersten Regler. Wechsle den Modus. Pause und Wert bleiben erhalten. Unter **Download GLSL passes** findest du im WebGL-Modus die GLSL-Programme der Szene samt Bindungen. Der TypeScript-Code daneben zeigt weiterhin das WebGPU-Rezept. Das [Beispiel zum Rendererwechsel](https://frankhildebrandt.github.io/slop3.js/snippets/render/backend/) zeigt, wie du die [Umschaltung](VERIFICATION.md#performance-und-fallback-in-slop3js) im eigenen Projekt einsetzt.

Öffne für den umgekehrten Weg [Temporal Resolve](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/temporal-resolve/). Wähle **Performance**. Sobald die Anzeige **WebGPU** meldet, liefert **Download WGSL passes** die Programme für die Szene und die Nachbearbeitung als JSON. Unter **Fallback** läuft das ursprüngliche GLSL-Beispiel. Pausiere mitten im Rennen und wechsle die Grafik-API. Vergleiche die Position des Renners und die Reglerwerte. Der Zeitpunkt bleibt beim Wechsel erhalten.

Einige Three.js-Beispiele verwenden direkt den `WebGLRenderer`. Schalte beim [Material](https://frankhildebrandt.github.io/slop3.js/snippets/three/shader-feature/) die Streifen ein und aus. Beobachte beim [Vollbildpass](https://frankhildebrandt.github.io/slop3.js/snippets/three/screen-pass/) mit `RGB separation` die Kanten. Verändere für die [Belichtungsmessung](https://frankhildebrandt.github.io/slop3.js/snippets/three/temporal-value/) bei laufender Animation die Lampenstärke und vergleiche die Reaktion mit verschiedenen Werten für `Eye adaptation`. Diese drei Vorschauen bleiben auch im Modus **Performance** bei WebGL 2.

### Spielsysteme in slop3.js ausprobieren

Die [neuen Module](slop3.md) lassen sich einzeln auf der Website testen. Auf der Startseite steuert die Scrollposition den ersten Regler einer Szene. Ein manueller Eingriff übernimmt die Steuerung. Mit dem Rücksetzpfeil folgt der Regler wieder der Seite. Die Links in der letzten Spalte führen zur Einzelansicht mit dem passenden Code.

| Szene | Versuch | Erste Steuerung und Modul |
| --- | --- | --- |
| [Ridge Rider](https://frankhildebrandt.github.io/slop3.js/#scene-uplift) | Neige den Adler und verändere die Stärke der Thermik. | [Bank](https://frankhildebrandt.github.io/slop3.js/snippets/physics/glider/) |
| [Glass Harmonics](https://frankhildebrandt.github.io/slop3.js/#scene-resonator) | Verändere die Tonhöhe der Orgel und öffne das Beispiel zu den Obertönen für eine Hörprobe. | [Pitch](https://frankhildebrandt.github.io/slop3.js/snippets/audio/partials/) |
| [Last Cabin](https://frankhildebrandt.github.io/slop3.js/#scene-funicular) | Fahre mit der Gondel über den winterlichen Hang. | [Crossing](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/cable/) |
| [Lost Bearings](https://frankhildebrandt.github.io/slop3.js/#scene-cartographer) | Drehe das Segelschiff auf der Seekarte und verändere den Maßstab. | [Heading](https://frankhildebrandt.github.io/slop3.js/snippets/navigation/course/) |
| [Waterworks](https://frankhildebrandt.github.io/slop3.js/#scene-sluice) | Öffne das Ventil und beobachte den Ausgleich zwischen den Becken. | [Valve](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/liquid/) |
| [Clover Crossing](https://frankhildebrandt.github.io/slop3.js/#scene-hare) | Begleite den Hasen über die Trittsteine. | [Hop](https://frankhildebrandt.github.io/slop3.js/snippets/navigation/walk/) |
| [Midnight Express](https://frankhildebrandt.github.io/slop3.js/#scene-boxcar) | Fahre mit dem Triebwagen durch die Hochbahnkurve. | [Rail position](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/grid-track/) |
| [Into the Abyss](https://frankhildebrandt.github.io/slop3.js/#scene-angler) | Verschiebe das Ziel des Anglerfischs. | [Target](https://frankhildebrandt.github.io/slop3.js/snippets/simulation/threat/) |
| [One Small Step](https://frankhildebrandt.github.io/slop3.js/#scene-moonwalk) | Verändere den Schritt des Astronauten und die Reichweite seiner Arme. | [Stride](https://frankhildebrandt.github.io/slop3.js/snippets/three/stride-leg/) |
| [Stormwatch](https://frankhildebrandt.github.io/slop3.js/#scene-headland) | Lass den Sturm am Leuchtturm aufziehen. | [Weather](https://frankhildebrandt.github.io/slop3.js/snippets/simulation/precipitation/) |
| [The Last Seal](https://frankhildebrandt.github.io/slop3.js/#scene-tumbler) | Verlängere mit **Charge** die simulierte Tastendauer, bis sich die Ringe öffnen. | [Charge](https://frankhildebrandt.github.io/slop3.js/snippets/input/hold/) |
| [Crystal Vault](https://frankhildebrandt.github.io/slop3.js/#scene-hollow) | Hebe das Höhlendach über den Kristallen an. | [Vault](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/caves/) |

Für die [Maussteuerung](https://frankhildebrandt.github.io/slop3.js/snippets/input/canvas/) ziehe den Blick zur Seite und drücke bei fokussierter Zeichenfläche die Pos1-Taste. Sie setzt die Kamera zurück. In den [Klangbeispielen](https://frankhildebrandt.github.io/slop3.js/snippets/audio/partials/) startet **Listen** einen kurzen Ton und **Stop** beendet die Wiedergabe. Bei der [HDR-Korrektur](https://frankhildebrandt.github.io/slop3.js/snippets/post/hdr-repair/) zeigt der Schalter **Effect**, wie sich ungültige Pixel im Bild auswirken.

Im Projekt liefert `npx --no-install slop3 show navigation/weighted-path` den Import, die Voraussetzungen, die Beschreibung und das TypeScript-Beispiel für die gewichtete Wegsuche. Die [Prüfergebnisse](VERIFICATION.md#spielsysteme-und-grafikadapter) beziehen sich auf die in Browsercraft festgeschriebene Version.

### Wetter, Meer und Licht ausprobieren

Diese fünf Szenen der [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) verknüpfen je vier Module. Scrolle langsam durch eine Szene. Der erste Regler folgt deiner Position, bis du ihn selbst bewegst. Mit *Follow scrolling again* aktivierst du die Kopplung erneut. Die Modulnamen führen zu den interaktiven Beispielen neben dem TypeScript-Code.

1. In [Cloud Courier](https://frankhildebrandt.github.io/slop3.js/#scene-courier) kippt der Doppeldecker mit *Bank* in die Kurve. Drehe im Beispiel für das [Wolkenvolumen](https://frankhildebrandt.github.io/slop3.js/snippets/three/volume-box/) den Regler *Heading* und verändere mit *Thickness* die Dicke der Wolkenschicht.

2. In [Rain Check](https://frankhildebrandt.github.io/slop3.js/#scene-puddles) treibt *Wind* den Regen am Schirm des Entenkükens vorbei. Verschiebe im [Wetterraster](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/weather-grid/) die Abtastfläche mit *Sample origin*. Prüfe mit *Snow line*, welche Zellen oberhalb der Schneegrenze liegen.

3. In [Whale Song](https://frankhildebrandt.github.io/slop3.js/#scene-breach) folgst du mit *Leap* dem Sprung des Buckelwals. Stelle beim [Seegang](https://frankhildebrandt.github.io/slop3.js/snippets/animation/sea-state/) *Rain* zunächst auf null. Erhöhe *Wind* und vergleiche die Wellen dann mit und ohne Starkregen.

4. In [Mothlight](https://frankhildebrandt.github.io/slop3.js/#scene-lamplight) bewegen sich die Falter mit *Orbit* um das Licht. Verändere bei der [Auswahl der Lichtquellen](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/emitters/) den *Particle radius*. Nur die Auswahl unten reagiert auf den Partikelradius.

5. In [Amethyst Express](https://frankhildebrandt.github.io/slop3.js/#scene-driftmine) fährt der Maulwurf mit *Journey* durch die Mine. Setze in der [Spaltenübersicht](https://frankhildebrandt.github.io/slop3.js/snippets/render/residency/) *Shift* auf zwei und *Edited key* auf sechs. Der Worker bekommt drei Spalten. Die zwei neuen und die bearbeitete leuchten in Bernstein, die fünf übrigen bleiben mintgrün.

Nach `npm ci` zeigt `npx --no-install slop3 show render/exchange` den Pufferwechsel mit Beispielcode auch offline. Die [Abnahme](VERIFICATION.md#wetter-meer-und-licht-in-slop3js) enthält die zugehörigen Messungen.

### Chunk-Streaming und Voxelnetze ausprobieren

Im oberen Teil der [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) nutzt jede der folgenden fünf Szenen vier Module. Beim Scrollen bewegt sich der erste Regler. Sobald du ihn selbst verschiebst, bleibt dein Wert erhalten. Mit *Follow scrolling again* koppelst du ihn wieder an die Seite. Ein Klick auf den Modulnamen öffnet das Beispiel mit dem TypeScript-Code.

1. In [Pocket Orbit](https://frankhildebrandt.github.io/slop3.js/#scene-orbiter) setzt *Assembly* den Raumanzug aus einzelnen Blöcken zusammen. Öffne die [Flächenmaske](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/face-mask/) und schiebe *Layer* von der Mitte zur Außenseite. Im Querschnitt verschwinden die sichtbaren Innenwände, sobald du den Hohlraum verlässt.

2. In [Opal Springs](https://frankhildebrandt.github.io/slop3.js/#scene-cenote) veränderst du mit *Cascade* den Wasserfall. Senke bei den [Wasserecken](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/water-vertices/) den Pegel *Downstream* und beobachte die Strömung an der gemeinsamen Ecke.

3. In [Gilded Current](https://frankhildebrandt.github.io/slop3.js/#scene-koi) löst du mit *Assembly* das Mosaik der beiden Koi auf. Im Beispiel für [Worker-Nachrichten](https://frankhildebrandt.github.io/slop3.js/snippets/render/snapshots/) verschiebt *Window shift* den Ausschnitt. Gold markiert die Daten, die der Sender übertragen muss. Vergleiche die Zahl bei vier und sechzehn Speicherplätzen.

4. In [Path of Fireflies](https://frankhildebrandt.github.io/slop3.js/#scene-cypress) zieht mit *Mist* Nebel über den Waldpfad. Ändere beim [Nebelboden](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/mist-floor/) die Höhe der Baumkrone. Die Anzeige unterscheidet den Boden unter dem Baum vom geschützten Bereich.

5. In [Pulse Array](https://frankhildebrandt.github.io/slop3.js/#scene-prism) verdreht *Twist* die Prismen und ihr Spiegelbild. Im Beispiel für [sichtbare Schichten](https://frankhildebrandt.github.io/slop3.js/snippets/three/section-view/) änderst du die Zahl registrierter Schichten. Die Spirale verwendet die Instanzdaten für beide Ansichten.

Nach `npm ci` liefert `npx --no-install slop3 show render/snapshots` den Vertrag und das Beispiel auch offline. Die [Abnahme](VERIFICATION.md#chunk-streaming-und-voxelnetze-in-slop3js) vergleicht die CPU-Zeiten, die erzeugten Netze und die Spielbilder vor und nach der Umstellung.

### Vegetation und Voxelbauten ausprobieren

Öffne die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) und springe zu den drei Szenen für Vegetation und Bauten. In jeder Szene folgt der erste Regler deiner Scrollposition, bis du ihn selbst verschiebst. Mit *Follow scrolling again* koppelt er sich wieder an die Seite. Über die Modulnamen öffnest du jeweils Vorschau und Code nebeneinander.

1. In [Amber Atoll](https://frankhildebrandt.github.io/slop3.js/#scene-atoll) neigen sich die Palmen mit *Lean* zur Lagune. Erhöhe bei der [Standortauswahl](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/anchors/) den Abstand mit *Spacing*. Ändere anschließend bei den [Baumgruppen](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/grove/) mit *Region size* die Größe der Abschnitte und beobachte die Zahl der Zeichenaufrufe unter *Draws*. Verbreitere eine [Krone](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/canopy/) mit *Spread*. Im [Instanzbeispiel](https://frankhildebrandt.github.io/slop3.js/snippets/three/trees/) verschiebt *Crown offset* die Kronenmitte. *Root X* bleibt dabei auf null.

2. In [Monarch Meadow](https://frankhildebrandt.github.io/slop3.js/#scene-monarch) bestimmt *Breeze*, wie stark der Wind die Halme unter dem Schmetterling biegt. Wähle bei den [Grasbüscheln](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/grass/) eine ungerade Halmzahl pro Feld. Bei der [Halmgeometrie](https://frankhildebrandt.github.io/slop3.js/snippets/three/blades/) kannst du mit *Segments* den Halm feiner unterteilen. Beobachte, wie sich dabei die Zahl der Dreiecke verändert.

3. In [Skybound Citadel](https://frankhildebrandt.github.io/slop3.js/#scene-citadel) lässt *Assembly* die Mauerstücke an ihren Platz schweben. Schiebe bei den [Blockänderungen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/edits/) mit *Remove row* eine Lücke auf eine Kachelgrenze. Prüfe bei der [Mauer](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/greedy/), wie viele Rechtecke nach dem Zusammenfassen bleiben. Beleuchte die [Stufen](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/atlas-mesh/) mit *Light*. Verschiebe bei den [Arbeitsaufträgen](https://frankhildebrandt.github.io/slop3.js/snippets/render/jobs/) mit *Camera X* den Startpunkt für den Aufbau.

Nach `npm ci` zeigt `npx --no-install slop3 show voxel/greedy` das Beispiel auch offline. Die [Abnahme](VERIFICATION.md#vegetation-und-voxelbauten-in-slop3js) vergleicht Spielbilder, Paketgrößen und beide Grafikpfade.

### Gelände und Detailstufen ausprobieren

Pausiere die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) und springe in der Übersicht zu den folgenden drei Szenen. Wenn du den Regler selbst bewegst, übernimmt er die Steuerung. Mit *Follow scrolling again* folgt er wieder dem Bildlauf. Wähle *Fallback*, um dieselben Szenen mit WebGL 2 zu sehen.

1. Hebe in [Petals on the Peak](https://frankhildebrandt.github.io/slop3.js/#scene-sakura) den Gipfel aus dem Wasser. Verringere im [Dreiecksnetz](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/mesh/) mit *Refine above* die Schwelle für feinere Flächen. Beobachte am Rand, wie grobe und feine Dreiecke eine gemeinsame Kante behalten. Die [Höhenkarte](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/surface-map/) zeigt, wie eine größere Schrittweite die Farbflächen verändert.
2. Verlängere in [The Silk Falls](https://frankhildebrandt.github.io/slop3.js/#scene-ravine) die Wasserfälle. Folge mit *Crossing* der [gespeicherten Kante](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/edges/). Wechsle bei der [Überblendung](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/blend/) zu *Corner only*. Mit *Open cell* verschiebst du die Lücke in der [senkrechten Verbindung](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/skirts/).
3. Fahre in [Abyss Survey](https://frankhildebrandt.github.io/slop3.js/#scene-sonar) mit dem U-Boot über den Meeresboden. Ändere den [Sichtradius](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/detail/) und beobachte die [Übergangszellen](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/ring/). Verringere im [Kachelbeispiel](https://frankhildebrandt.github.io/slop3.js/snippets/terrain/tiles/) die Zahl der *Operations* und bewege *Frame* vor und zurück. Die Schritte zum Bauen und Anzeigen teilen sich das Budget.

Vergleiche bei den [Three.js-Bereichen](https://frankhildebrandt.github.io/slop3.js/snippets/three/regions/) die Zahl der Zeichenaufrufe mit der Zahl gemeinsamer Vertices. Vergrößere in der [Abdeckungsmaske](https://frankhildebrandt.github.io/slop3.js/snippets/three/coverage/) das *Edge band*. Nur die mittlere Maske bekommt einen breiteren Übergang.

Nach `npm ci` zeigt `npx --no-install slop3 show terrain/mesh` das erste Rezept auch offline. In der [Abnahme](VERIFICATION.md#gelände-und-detailstufen-in-slop3js) stehen Größen, Ergebnisse des Bildvergleichs und Messverfahren.

### Licht und Sichtbarkeit ausprobieren

Pausiere die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) und scrolle durch die drei Szenen. So ändert sich nur der Regler, der mit dem Bildlauf verbunden ist. Wenn du ihn von Hand bewegst, löst er sich vom Scrollen. Der Rücksetzpfeil verbindet ihn wieder.

1. Lenke in [The Astral Vault](https://frankhildebrandt.github.io/slop3.js/#scene-orrery) den Strahl durch den Gang. Im [Strahlbeispiel](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/ray/) endet das Licht an der ersten Wand. Die gestrichelte Strecke zeigt, wie weit es ohne die Wand käme. Vergleiche das mit der [Ausbreitung um Ecken](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/reach/).
2. Wecke in [Mooncap Grove](https://frankhildebrandt.github.io/slop3.js/#scene-mooncap) die Glühwürmchen. Im [Höhenfeld](https://frankhildebrandt.github.io/slop3.js/snippets/voxel/scatter/) ändert `Jitter` die Position der Schwärme. Im [Beleuchtungsbeispiel](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/budget/) verteilt `Block size` die knappen Lichtplätze auf verschiedene Bereiche. Stelle den Wert auf null, um nur die nächsten Lampen zu wählen.
3. Fahre in [Electric Harbor](https://frankhildebrandt.github.io/slop3.js/#scene-neonport) mit dem Zug durch die Stadt. Im [Spaltenraster](https://frankhildebrandt.github.io/slop3.js/snippets/lighting/columns/) markiert Türkis die Geländespalten, die eine Lampe erreichen kann. Schiebe die Lampe über den linken Rand und verkleinere ihre Reichweite.

Für die [Wasserspiegelung](https://frankhildebrandt.github.io/slop3.js/snippets/three/capture/) zeigt jeder hohe Balken eine neue Aufnahme. Erhöhe `Cost ms` und vergleiche die Zahl der Aufnahmen bei gleichem Kamerapfad. Beim [Sonnenschatten](https://frankhildebrandt.github.io/slop3.js/snippets/three/shadow-focus/) markieren die goldenen Punkte die neu berechneten Positionen.

Nach `npm ci` liefert `npx --no-install slop3 show lighting/visibility` das Rezept mit TypeScript-Code auch ohne Netz. Die [Abnahme](VERIFICATION.md#licht-und-sichtbarkeit-in-slop3js) enthält die Messwerte und die Links zu allen zehn Beispielen.

### Fahrpläne, Modelle und Partikel ausprobieren

Pausiere die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) und scrolle langsam durch die drei Szenen. Damit steuerst du eine Größe, während die Uhr der Szene steht. Ziehst du einen Regler selbst, behält er seinen Wert. Der Rücksetzpfeil koppelt ihn wieder an den Bildlauf.

- Beim [Glacier Express](https://frankhildebrandt.github.io/slop3.js/#scene-viaduct) verschiebt `Journey` den Zug entlang seiner Strecke. Erhöhe `Grade` und verfolge, wie sich die Wagen einzeln nach dem Gleis ausrichten. Lass die Uhr wieder laufen und verlängere mit `Dwell` den Halt.
- Drehe das Luftschiff in [The Cloud Clipper](https://frankhildebrandt.github.io/slop3.js/#scene-aether) mit `Turn`. Achte auf die gebogenen Streben und verändere mit `Cabin` den Umriss der Kabine.
- Öffne in [Phoenix Rising](https://frankhildebrandt.github.io/slop3.js/#scene-firebird) die Flügel mit `Wings`. Vergleiche `Embers` und `Flares`, während der Vogel vor der verdunkelten Sonne steht.

Am [Pavillon](https://frankhildebrandt.github.io/slop3.js/snippets/three/assembly/) kannst du den Effekt der Materialwahl messen. Stell `Slabs` auf 20 und `Materials` auf 1. Alle Platten bilden zusammen ein Mesh. Erhöhe dann die Zahl der Materialien auf 4 und beobachte die Anzeige `Meshes`.

Die [Abnahme](VERIFICATION.md#fahrpläne-modelle-und-partikel-in-slop3js) verlinkt alle zehn Einzelbeispiele. Mit `npx --no-install slop3 show animation/stop-cycle` bekommst du den Code für die Haltestellen auch offline.

### Zuschnitt und Bewegung ausprobieren

Pausiere die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes), um die Regler unabhängig von der Uhr zu testen. Wähle für den zweiten Durchgang *Fallback*. Die Gitter und Gelenkwinkel stammen in beiden Modi aus den gleichen TypeScript-Modulen.

- [Crown of Dawn](https://frankhildebrandt.github.io/slop3.js/#scene-sunstag) zeigt einen Hirsch mit einem aus Röhren aufgebauten Geweih. Stelle im [Gelenkbeispiel](https://frankhildebrandt.github.io/slop3.js/snippets/animation/quadruped/) die Gangart auf 0, 1 und 2. Mit `Stride` kannst du die Schritte einzeln durchgehen. Im Trab bewegen sich diagonal gegenüberliegende Beine gleichzeitig.
- Bei [Jade Passage](https://frankhildebrandt.github.io/slop3.js/#scene-skiff) verändert das Scrollen die Stärke des Ruderschlags. Im [Ruderbeispiel](https://frankhildebrandt.github.io/slop3.js/snippets/animation/rowing/) steuert `Power` die Auslenkung. Bei null bleiben beide Ruder in ihrer Ruhelage.
- [Star Lantern](https://frankhildebrandt.github.io/slop3.js/#scene-filigree) dreht die ausgestanzten Metallflächen vor dem leuchtenden Glas. Vergleiche die [Öffnung](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/clip/), die [Dreiecksteilung](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/subdivide/) und die [gemessenen Konturen](https://frankhildebrandt.github.io/slop3.js/snippets/geometry/silhouette/) einzeln.
- Im [Passformbeispiel](https://frankhildebrandt.github.io/slop3.js/snippets/three/bind-bounds/) verändert `Pose` rechts das bewegte Modell. Links bleibt die markierte Messung in der Bindepose stehen. Mit `Band center` verschiebst du den Messbereich.

Nach der Installation zeigt dir `npx --no-install slop3 show geometry/tube` den Vertrag und ein kurzes Beispiel ohne Internetverbindung. Die [Abnahme](VERIFICATION.md#zuschnitt-und-bewegung-in-slop3js) enthält alle zehn Importpfade.

### Figuren und Stoff ausprobieren

Pausiere die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes), um nur die Wirkung eines Reglers zu sehen. Über den Modulnamen öffnest du die Vorschau mit dem zugehörigen TypeScript-Beispiel.

- [Foxfire](https://frankhildebrandt.github.io/slop3.js/#scene-emberfox) wechselt beim Scrollen die Fellfarbe. Ändere `Marking` und achte bei den sieben Mustern auf die beiden Wangen. Im [Farbbeispiel](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/color-remap/) kannst du mit `Camera` den Kopf neigen.
- In [Sapphire fan](https://frankhildebrandt.github.io/slop3.js/#scene-peacock) öffnet sich das Rad. Stell erst `Relief` und dann `Silk` auf null. So kannst du die Schattierung in den Falten vom Glanz der einzelnen Fasern unterscheiden. Mit `Sun` wechselst du die Lichtrichtung.
- Beim [Sonnenbanner](https://frankhildebrandt.github.io/slop3.js/#scene-standard) steuerst du den Wind. Vergleiche die Rillen und Vertiefungen auf der Scheibe mit `Fluting` und `Patina`. `Weave` verändert das Gewebe. Starte im [Stoffbeispiel](https://frankhildebrandt.github.io/slop3.js/snippets/animation/drape/) die Bewegung und aktiviere `Release`. Der Saum schwingt aus, die obere Kante bleibt fest.
- Im [Faltvogel](https://frankhildebrandt.github.io/slop3.js/snippets/three/morph-targets/) lassen sich die beiden Flügel unabhängig bewegen. Die [Holzprobe](https://frankhildebrandt.github.io/slop3.js/snippets/three/detail-textures/) zeigt Farb- und Normalenkarte bei gleicher UV-Wiederholung. Beide Vorschauen lesen die Daten des Three.js-Adapters direkt aus.

Die [Messwerte und Einzelbeispiele](VERIFICATION.md#figuren-und-stoff-in-slop3js) zeigen, welche Importe Three.js benötigen. Offline liefert etwa `npx --no-install slop3 show animation/drape` auch den Beispielcode.

### WebGL-Effekte in slop3.js prüfen

Alle [79 Szenen](https://frankhildebrandt.github.io/slop3.js/#scenes) laufen mit WebGPU und WebGL 2. Die 22 GLSL-Szenen zeigen 71 interaktive Effektbeispiele. Die Beschriftung an der Szene nennt den aktiven Renderer. Das Modulabzeichen im Beispiel nennt die API des Quellcodes. Beim Scrollen steuerst du jeweils einen Regler. Sobald du ihn selbst bewegst, bleibt dein Wert erhalten. Der Rücksetzpfeil koppelt ihn wieder an die Seite.

- Bei [Wind carp](https://frankhildebrandt.github.io/slop3.js/#scene-windfish) steuert der Bildlauf die Wolkendecke. Pausiere die Szene und ziehe `Cloud cover` von null bis zum Anschlag. Öffne dann das [Himmelsbeispiel](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/sky-veils/) und verändere nur `Pearl sky`. So siehst du den farbigen Schleier hinter den Karpfenfahnen.
- Beim [Eisbrecher](https://frankhildebrandt.github.io/slop3.js/#scene-icebreaker) steuerst du beim Scrollen den Schneefall. Verfolge die Flocken im Scheinwerferlicht. Öffne das [Wellenraster](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/ocean-grid/), setze `Snowfall` auf null und ändere `Swell`. Beobachte die Wasserlinie am Bug.
- In [Ember shrine](https://frankhildebrandt.github.io/slop3.js/#scene-pagoda) regelt der Bildlauf das Laternenlicht. Vergleiche die beleuchteten Stufen mit den glühenden Fenstern. Im [Beispiel zur Beleuchtung](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/light-volume/) kannst du `Lantern glow`, `Embers` und `Rock detail` getrennt einstellen.

- In [Alpenglow](https://frankhildebrandt.github.io/slop3.js/#scene-ridge) breitet sich beim Scrollen Schnee über die Hänge aus. Pausiere die Szene und ziehe `Sun angle` nach unten. Die Schatten reichen weiter ins Tal. Mit `Ridge height` änderst du die Höhenkarte, aus der auch die Schatten entstehen.
- Bei [True north](https://frankhildebrandt.github.io/slop3.js/#scene-compass) steuert der Bildlauf die Gravur. Vergleiche `Engraving` bei null und am Anschlag. Stell danach nur `Bevel` oder `Patina` zurück. So siehst du den Unterschied zwischen der Verschiebung des Musters, dem Licht an den Kanten und den feinen Kratzern.
- In [Night bloom](https://frankhildebrandt.github.io/slop3.js/#scene-lotus) steuerst du mit `Flight` den Schwarm. Setze `Glow` auf null und beobachte die Wasserfläche. Der Nebel lässt sich unabhängig davon über `Mist` ausblenden.

- In [Blue morpho](https://frankhildebrandt.github.io/slop3.js/#scene-morpho) verlagert `Focus point` die Schärfe vom Hintergrund über die Flügel zur Blüte. Halte die Wiedergabe an und drehe `Aperture` auf null. So erkennst du, welche Bildteile die [Tiefenschärfe](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/depth-of-field/) verändert.
- In [Photon run](https://frankhildebrandt.github.io/slop3.js/#scene-rush) steuerst du beim Scrollen den Schub. Setze im Standbild `Shutter` auf null und ändere `History`. Die [zeitliche Kantenglättung](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/temporal-resolve/) nutzt dafür ein zweites Bild derselben Fahrt, das die Szene 1/60 Sekunde früher zeigt. Erhöhe danach die Verschlusszeit und beobachte die Lichtspuren.
- In [Sun vault](https://frankhildebrandt.github.io/slop3.js/#scene-vault) fällt das Licht durch die Fensterrose. Ziehe `Sunbeams` auf null und vergleiche die [Kontaktschatten](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/contact-shadows/) und das [indirekte Licht](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/indirect-light/) am Fuß der Armillarsphäre. Erhöhe anschließend `Sunbeams`, um die Strahlen im Gewölbe zu sehen.

In den drei Wasserszenen kannst du die Spiegelungen über und unter der Oberfläche vergleichen.

- In [Jade atoll](https://frankhildebrandt.github.io/slop3.js/#scene-tides) verschiebt die Flut die Brandung an der Sandbank. Halte die Animation an und ändere `Tide`. Öffne [Coast Depth](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/coast-depth/), um die Abtastung der Tiefenkarte nachzuvollziehen.
- In [Manta passage](https://frankhildebrandt.github.io/slop3.js/#scene-mantas) tauchst du unter die Rochen. Verändere die Tiefe mit `Dive depth` und beobachte den hellen Kreis über dir. Öffne dann das Beispiel zum [Snelliusschen Fenster](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/refraction-window/). In der Vorschau neben dem Code kannst du mit `Reef mirror` die [Spiegelung des Riffs](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/planar-reflection/) ausblenden.
- In [Midnight tram](https://frankhildebrandt.github.io/slop3.js/#scene-metro) fährt die Bahn beim Scrollen auf dich zu. Öffne [Screen Reflections](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/screen-reflections/) und pausiere die Vorschau neben dem Code. Drehe `Raindrops` herunter und ändere `Reflections`, um die Spiegelung auf der Straße getrennt von den Tropfen zu beurteilen. Mit `npx --no-install slop3 show webgl/screen-reflections` erhältst du das Rezept und den Beispielcode auch offline.

Beim Scrollen schiebt sich in [Ring shadow](https://frankhildebrandt.github.io/slop3.js/#scene-orbit) der Mond vor die Sonne. In [Tulip valley](https://frankhildebrandt.github.io/slop3.js/#scene-windmill) nimmt der Wind zu. In [River lights](https://frankhildebrandt.github.io/slop3.js/#scene-lanterns) steigen die Papierlaternen auf.

Öffne unter der Windmühle [Light Shafts](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/light-shafts/). Halte die Wiedergabe an und ändere nur die Stärke der Lichtstrahlen. Beobachte, wie die Flügel das Sonnenlicht abschatten. Mit `npx --no-install slop3 show webgl/light-shafts` erhältst du die beiden Shaderteile für die Maske und die Abtastung auch offline.

Scrolle in der [Sternwarte](https://frankhildebrandt.github.io/slop3.js/#scene-observatory) durch das Polarlicht und am [Leuchtturm](https://frankhildebrandt.github.io/slop3.js/#scene-breakwater) durch den Doppelregenbogen. Beim [Papierboot](https://frankhildebrandt.github.io/slop3.js/#scene-paperboat) steuerst du die Regenstärke. Wähle [Rain Rings](https://frankhildebrandt.github.io/slop3.js/snippets/webgl/rain-rings/), um die Tropfenringe direkt neben dem GLSL-Code auszuprobieren.

Am [Kaugummiautomaten](https://frankhildebrandt.github.io/slop3.js/#scene-sugar) kannst du die Filmlooks bei gleichem Motiv vergleichen. Bei der [Ballonfahrt](https://frankhildebrandt.github.io/slop3.js/#scene-aerostat) wächst der Frost vom Fensterrand nach innen. Halte die Animation an und verändere einen Regler, um seine Wirkung im Standbild zu sehen.

Die Tabellen für [Kamera und Licht](VERIFICATION.md#kamera-und-licht-in-slop3js), [Wasser und Regen](VERIFICATION.md#wasser-und-regen-in-slop3js), [Sonne, Nebel und Feuer](VERIFICATION.md#sonne-nebel-und-feuer-in-slop3js) und die [ersten 20 GLSL-Module](VERIFICATION.md#webgl-2-in-slop3js) verlinken die ersten 50 Beispiele. Weitere Beispiele findest du unter [Wolken und Wetter](VERIFICATION.md#wolken-und-webgl-in-slop3js) sowie [Figuren und Stoff](VERIFICATION.md#figuren-und-stoff-in-slop3js). Den Code für den Autofokus liest du nach der Installation auch offline mit `npx --no-install slop3 show webgl/autofocus`.

### WebGPU-Effekte in slop3.js prüfen

Auf der [Startseite](https://frankhildebrandt.github.io/slop3.js/) verschiebt der Bildlauf das Wellenraster hinter dem Würfel. Pausiere die Animation oben rechts am Würfel und scrolle ein Stück zurück. Die Welle behält ihre Form, während du den Würfel weiter drehen kannst. Bei reduzierter Bewegung startet die Ansicht pausiert. Ohne WebGPU zeichnet WebGL 2 dieselbe Welle. Erst wenn beide Grafikpfade ausfallen, bleibt das Standbild. Das [Beispiel zum Seegang](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/ocean-waves/) zeigt die Wellenfunktion mit einstellbaren Parametern.

Über die [Szenenübersicht](https://frankhildebrandt.github.io/slop3.js/#scenes) springst du direkt zu einer der 79 Szenen. Die Nummer in der Szene führt zurück. Beim Scrollen wandert in der [Caldera](https://frankhildebrandt.github.io/slop3.js/#scene-caldera) die Sonne über das Lavagestein. Über dem Meer schwenkt der Blick vom Sonnenhalo zum doppelten Regenbogen und taucht danach durch die Bogenhalle. Im [Lichttunnel](https://frankhildebrandt.github.io/slop3.js/#scene-velocity) verändern sich Kamerarolle und Verschlusszeit. Wer einen gekoppelten Regler selbst bewegt, übernimmt die Steuerung. Der Rücksetzpfeil koppelt ihn wieder an die Seite. Bei reduzierter Bewegung starten die Szenen pausiert.

Die Effektnamen führen direkt zum Code mit Vorschau. Bei [Polarlicht](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/aurora/) ändert der erste Regler die Färbung. Bei [Unterwasserlicht](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/caustics/) bestimmt er den Kontrast der Lichtbänder. Bei [Steinrelief](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/parallax/) werden die Fugen am Boden bei flachem Blickwinkel sichtbar. Sind beide Grafik-APIs gesperrt, bleibt die gerenderte Ausgangsansicht neben dem Code erhalten.

Auf der [Wiese](https://frankhildebrandt.github.io/slop3.js/#scene-meadow) senkst du den Regler für die Glühwürmchen, um die Beleuchtung der Halme zu vergleichen. In der [Nachtstraße](https://frankhildebrandt.github.io/slop3.js/#scene-district) machst du mit dem Regenregler die Fahrbahn nass und öffnest über [Screen Reflections](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/screen-reflections/) den Spiegelungspass. Im [Atrium](https://frankhildebrandt.github.io/slop3.js/#scene-atrium) zeigt [Bilateral Upsample](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/bilateral-upsample/), wie die reduzierte Lichtauflösung an den Kanten des Knotens und der Bögen rekonstruiert wird. Der erste Regler am Code steuert jeweils den gewählten Effekt.

Bei der [Sonnenfinsternis](https://frankhildebrandt.github.io/slop3.js/#scene-solstice) steuerst du die Verdeckung beim Scrollen. Dreh bei der [Regatta](https://frankhildebrandt.github.io/slop3.js/#scene-regatta) den Wind und beobachte, wie sich die Boote mit den Wellen neigen. In der [Kristallhöhle](https://frankhildebrandt.github.io/slop3.js/#scene-geode) kannst du die Reichweite des Voxellichts und das indirekte Licht einzeln absenken. Auf der [Terrasseninsel](https://frankhildebrandt.github.io/slop3.js/#scene-terraces) verändert „Survey radius“ den Übergang von der Karte zum Detailgelände. Beim Scrollen über die [Porzellanmaske](https://frankhildebrandt.github.io/slop3.js/#scene-porcelain) füllen sich die Risse mit Gold.

Unter den [20 weiteren Modulen](VERIFICATION.md#weitere-zwanzig-module-in-slop3js) findest du sechs CPU-Beispiele. Diese laufen auch ohne WebGPU. Vergleiche etwa die [Wellenneigung am Boot](https://frankhildebrandt.github.io/slop3.js/snippets/animation/buoyancy/) mit dem [Wassergitter](https://frankhildebrandt.github.io/slop3.js/snippets/webgpu/ocean-grid/) oder die [Rissmaske](https://frankhildebrandt.github.io/slop3.js/snippets/materials/stroke-mask/) mit der Vergoldung der Maske. Die Rezepte kannst du nach der Installation auch offline aufrufen.

```sh
npx --no-install slop3 show animation/buoyancy
npx --no-install slop3 show webgpu/ocean-grid
npx --no-install slop3 show lighting/voxel-field
npx --no-install slop3 show materials/stroke-mask
```

In der [Seilbahn](https://frankhildebrandt.github.io/slop3.js/#scene-highpass) verschiebst du beim Scrollen den Fokus. Stell „Gusts“ auf null, um die Kamerafahrt ohne Windstöße zu sehen. Beim [Roboter](https://frankhildebrandt.github.io/slop3.js/#scene-clockwork) steuerst du den Kniehub. Vergleiche seine Bewegung mit der [Gelenkberechnung neben dem Code](https://frankhildebrandt.github.io/slop3.js/snippets/animation/two-bone/). Alle acht neuen Beispiele für Kamera und Animation laufen dort auch ohne WebGPU.

Beim [Plattenspieler](https://frankhildebrandt.github.io/slop3.js/#scene-vinyl) wechselst du mit dem Scrollrad zwischen vier Filmlooks. Im [Flugzeug](https://frankhildebrandt.github.io/slop3.js/#scene-jetstream) geht die Sonne auf. Senke „Frost“ und „Rain“, um den Blick durch die Scheibe freizugeben. Im [Koiteich](https://frankhildebrandt.github.io/slop3.js/#scene-tidepool) bestimmt die Scrollposition die Lichtbrechung. Dreh „Refraction“ von Hand zurück und beobachte die Konturen der Fische. Mit dem Rücksetzpfeil übernimmt wieder die Scrollposition.

Die [Abnahme zu Kamera, Animation und Optik](VERIFICATION.md#kamera-animation-und-optik-in-slop3js) verlinkt alle 20 Beispiele. So liest du die Rezepte für Kameraarm, Kniegelenk und Filmlooks aus dem installierten Paket und vergleichst die beiden WebGPU-Geländepfade auf dem Laternenweg.

```sh
npx --no-install slop3 show camera/boom
npx --no-install slop3 show animation/two-bone
npx --no-install slop3 show webgpu/film-stock
npm run bench -- grafikschau --webgpu --vertex-pulling --check-pixels --size 1920x1080 --frames 32 --batch 16 \
  --set kamera=laternenweg --set varianten=realistisch \
  --profile 'normal+filmLook=analog+whiteBalance=0.4+filmGrain=on+sharpening=light'
```

Mit diesen Befehlen prüfst du unter anderem die [Himmels- und Wassereffekte](VERIFICATION.md#zehn-webgpu-effekte-in-slop3js) im Messflug.

```sh
npx --no-install slop3 show webgpu/ocean-waves
npx --no-install slop3 show webgpu/volumetric-clouds
npm run bench -- messflug --webgpu --native-terrain --size 1920x1080 --frames 96 --batch 16 \
  --profile normal,normal+parallax=on+textureQuality=hires512+environmentLighting=on+lightShafts=on+lensFlare=on,normal+antialiasing=msaa4+weatherQuality=high
```

Für die [20 weiteren Effekte](VERIFICATION.md#zwanzig-webgpu-effekte-in-slop3js) kannst du in der Grafikschau die direkte WebGPU-Ausgabe und Vertex Pulling mit denselben Profilen vergleichen. Die folgenden drei Aufrufe prüfen die Objektiveffekte, die nassen HiRes-Oberflächen und die Lichtberechnung. Für einen Versionsvergleich bleibt der Geländepfad auf beiden Ständen gleich. Achte dabei auch auf die Zeitpunkte der Wasserreflexionen.

```sh
npx --no-install slop3 show webgpu/ground-mist
npx --no-install slop3 show webgpu/temporal-resolve
npm run bench -- grafikschau --webgpu --vertex-pulling --check-pixels --size 1920x1080 --frames 48 --batch 16 \
  --set kamera=glut --set varianten=realistisch --profile 'normal+depthOfField=cinematic+autoExposure=on+motionBlur=cinematic+heatHaze=on'
npm run bench -- grafikschau --webgpu --vertex-pulling --check-pixels --size 1920x1080 --frames 48 --batch 16 \
  --set kamera=regen --set varianten=realistisch --profile 'normal+weatherQuality=ultra+parallax=on+textureQuality=hires512+environmentLighting=on+lightShafts=on+screenReflections=on'
npm run bench -- grafikschau --webgpu --vertex-pulling --check-pixels --size 1920x1080 --frames 48 --batch 16 \
  --set kamera=gegenlicht --set varianten=realistisch --profile 'normal+ambientOcclusion=ultra+contactShadows=on+indirectLight=strong+volumetricLight=dense'
```

### Schatten, Himmelsreflexionen und Vollbildpässe prüfen

Im [Three.js-Katalog](https://frankhildebrandt.github.io/slop3.js/modules/#three) zeigen drei WebGPU-Demos die Bausteine einzeln. Bei [Directional Shadows](https://frankhildebrandt.github.io/slop3.js/demos/index.html#three/directional-shadows) ändert der Filterradius die Schattenkante ohne erneuten Schattenpass. Bei [Sky Probe](https://frankhildebrandt.github.io/slop3.js/demos/index.html#three/sky-probe) hält **Freeze capture** die Himmelsaufnahme fest. Die Rauheit des mittleren Körpers bleibt veränderbar. Bei [Fullscreen Passes](https://frankhildebrandt.github.io/slop3.js/demos/index.html#three/fullscreen-passes) lässt sich die Bewegung für den Vergleich der Farbkanäle anhalten.

Die Beispiele und Regeln zum Freigeben der Ressourcen liefert auch die lokale CLI. Der Messflug nutzt die drei Profile der [Abnahme](VERIFICATION.md#schatten-himmelsreflexionen-und-vollbildpässe-in-slop3js).

```sh
npx --no-install slop3 show three/directional-shadows
npx --no-install slop3 show three/sky-probe
npx --no-install slop3 show three/fullscreen-passes
npm run bench -- messflug --webgpu --native-terrain --size 1920x1080 --frames 480 --batch 16 \
  --profile normal+environmentLighting=on+shadowResolution=1024,normal+antialiasing=taa+motionBlur=cinematic+environmentLighting=on,normal+antialiasing=msaa4+textureQuality=hires512+ambientOcclusion=high+environmentLighting=on
```

Für den zweiten WebGPU-Pfad denselben Befehl ohne `--native-terrain` ausführen. Die Szene `wasserlicht` eignet sich zum Prüfen von Spiegelungen über und unter Wasser. Nach dem Wechsel zum klassischen Shader muss die Himmelsaufnahme aussetzen.

### WebGPU-Bilder pixelgenau vergleichen

```sh
npm run bench -- messflug --webgpu --check-pixels --size 1920x1080 --frames 480 --batch 16
```

Für die Three.js-Varianten startet `--check-pixels` die direkte WebGPU-Ausgabe und die gewählte Variante jeweils auf einer frischen Seite. Beide durchlaufen dieselbe Aufwärmphase und dieselben Kamerapositionen. Für jedes Messbild vergleicht die Werkstatt den SHA-256-Wert aller vier Farbkanäle des Canvas. Bei der ersten Abweichung meldet sie die Bildnummer und beendet den Lauf nach der Auswertung mit Fehlerstatus. Die JSON-Datei enthält die Prüfsummen unter `reference` und `profiles` sowie alle abweichenden Bildnummern ab 1 unter `differences`.

Der [Bildvergleich](VERIFICATION.md#bildtreue-beim-vertex-pulling) funktioniert auch mit `--terrain-batches` oder `--bundles`. Für Zeitmessungen und `--compare` den Schalter `--check-pixels` weglassen, da das Auslesen jedes Bildes den Durchsatz verändert.

### Native WebGPU-Render-Bundles testen

Mit `--webgpu --direct-terrain --bundles` zeichnet die Werkstatt vorbereitete Geländeabschnitte, Gras und Geländeschatten als native Render-Bundles auf. Sie spielt nur die aktuell sichtbaren Abschnitte in der Reihenfolge des Renderers ab. Transparentes Wasser und Glas bleiben auf dem direkten Pfad. Der Versuch läuft nur im Benchmark mit Three.js r183. Bei `--webgpu --bundles` bleibt Vertex Pulling aktiv. Die zusammengefassten Geländeabschnitte haben wechselnde Zeichenbereiche und werden daher bei der Bundle-Aufzeichnung ausgelassen.

```sh
npm run bench -- messflug --webgpu --direct-terrain --size 1920x1080 --batch 16 --out artifacts/bench/direkt.json
npm run bench -- messflug --webgpu --direct-terrain --bundles --size 1920x1080 --batch 16 --compare artifacts/bench/direkt.json
```

Beide Befehle nutzen das Profil „Realistisch“. Für einen Vergleich mit ruhender Kamera ergänze bei beiden `--set route=stand`. Wechsle für mehrere Messpaare die Reihenfolge. Vergleiche besonders `phases.draw` für die CPU-Zeit des Zeichnens einschließlich Schatten sowie `cpu.mean` und `frame.mean` für den gesamten Durchlauf.

Die JSON-Datei enthält für jedes Profil die Zahl der gebündelten Zeichenbefehle (`bundles.draws`), neuen Aufzeichnungen (`bundles.recorded`) und Aufrufe von `executeBundles` (`bundles.calls`). Das sind Summen über alle Messbilder einschließlich Schatten und Spiegelungen. Der Aufwärmflug füllt den Cache, seine Zähler gehen nicht in die Messung ein. Das reguläre Feld `calls` zählt dagegen die mittleren Zeichenbefehle pro Hauptbild.

## Assets mit Blender erstellen

Mit `npm run blender -- tools/blender/smoke.py` erzeugst du eine editierbare Szene, ein GLB-Modell, eine Holztextur und ein Vorschaubild. Die [Blender-Anleitung](../tools/blender/README.md) beschreibt den lokalen Workflow für weitere Assets. Für Heldenfiguren gilt die [Figurenanleitung](figuren/ANLEITUNG.md).
